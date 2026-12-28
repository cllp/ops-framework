/**
 * Regelprov för en ritning med versioner (cllp/lifehub.app#989, steg 3): skissramverkets spec, `application/vnd.skiss+json`, har samma versioner som ett HTML-dokument.
 *
 * TRE SAKER PROVAS, SOM I htmldokument.test.mjs:
 *
 *   POSTEN       version 2 går att skriva tillsammans med versionsdokumentet, och filen byts inte utan nästa versionsnummer. Typen står still i steget: en ritning blir inte HTML genom en ny version.
 *   VERSIONERNA  versionsdokumentet är exakt posten som den var, och skrivs inte utan att posten går vidare.
 *   LAGRINGEN    ett ritningsobjekt skrivs aldrig över, men en ny version får en ny sökväg. En ritning kräver ingen bilaga (JSON körs inte).
 *
 * En vanlig JSON-fil (och en ritning från före steg 3, med `application/json`) beter sig som förut: den har inga versioner, och dess objekt går att skriva över.
 *
 * GOLV: minst 10 utfall som släpptes igenom och minst 11 som nekades, och provet längst ned är rött annars (varje utfall är ett riktigt anrop mot emulatorn).
 *
 * Reglerna skrivs av `scripts/skriv-provregler.mjs` (`bibliotekregelfragment` med `versioner: "bibliotekversioner"` och `versionsregelfragment`).
 */

import { medlemskapsId } from "../../src/lib/grupp.js";
import { KARTA_MIME, RITNING_MIME } from "../../src/lib/bibliotek.js";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { ref, uploadBytes } from "firebase/storage";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const SKAPARE = "uidSkapareRitning";
const ANNAN = "uidAnnanRitning";
const CPS = "cps-ab";

const räknare = { ok: 0, nej: 0 };
const lyckas = (p) => {
  räknare.ok += 1;
  return assertSucceeds(p);
};
const nekas = (p) => {
  räknare.nej += 1;
  return assertFails(p);
};

const skapare = (uid) => ({ uid, namn: "Kim", typ: "manniska", kalla: "bibliotek" });
const ritningspost = (id, mime = RITNING_MIME) => {
  const nu = Date.now();
  return {
    groupId: CPS,
    typ: "fil",
    rubrik: "Inloggning",
    fil: { sokvag: `grupper/${CPS}/bibliotek/${id}/inloggning.skiss.json`, namn: "inloggning.skiss.json", mime, byte: 40, klar: true },
    skapadAv: skapare(SKAPARE),
    skapad: nu,
    andrad: nu,
  };
};

/** Postens nya tillstånd efter ett versionssteg. */
function steg(post, id, { nr, uid = SKAPARE, fil, andrad = Date.now() } = {}) {
  return {
    ...post,
    fil: fil ?? { ...post.fil, sokvag: `grupper/${CPS}/bibliotek/${id}/v${nr}-inloggning.skiss.json`, byte: 41 },
    version: { nr, av: skapare(uid), tid: andrad },
    andrad,
  };
}
/** Versionsdokumentet för den ersatta versionen: exakt posten som den var. */
function versionsdok(post, id, nr, extra = {}) {
  return { groupId: post.groupId, postId: id, nr, fil: post.fil, av: post.version ? post.version.av : post.skapadAv, tid: post.version ? post.version.tid : post.skapad, ...extra };
}

/** @type {import("@firebase/rules-unit-testing").RulesTestEnvironment} */
let miljo;
const som = (uid) => miljo.authenticatedContext(uid).firestore();
const lagringSom = (uid) => miljo.authenticatedContext(uid).storage();

async function sata(id, post) {
  await miljo.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `bibliotek/${id}`), post);
  });
  return post;
}
async function stegSom(uid, id, efter, dok) {
  const db = som(uid);
  const b = writeBatch(db);
  b.update(doc(db, `bibliotek/${id}`), efter);
  b.set(doc(db, `bibliotekversioner/${dok.postId}|${dok.nr}`), dok);
  return b.commit();
}

before(async () => {
  const regler = path.join(rot, "rules", "provregler.rules");
  const lagringsregler = path.join(rot, "rules", "provlagring.rules");
  if (!fs.existsSync(regler) || !fs.existsSync(lagringsregler)) throw new Error("Provreglerna saknas. Kör npm run regler:skriv först.");
  miljo = await initializeTestEnvironment({
    projectId: "regelprov",
    firestore: { rules: fs.readFileSync(regler, "utf8"), host: "127.0.0.1", port: 8080 },
    storage: { rules: fs.readFileSync(lagringsregler, "utf8"), host: "127.0.0.1", port: 9199 },
  });
  await miljo.clearFirestore();
  await miljo.clearStorage();
  await miljo.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const medlem = (uid, gid) => setDoc(doc(db, `memberships/${medlemskapsId(uid, gid)}`), { userId: uid, groupId: gid, roll: "medlem", typ: "person", status: "aktiv" });
    await medlem(SKAPARE, CPS);
    await medlem(ANNAN, CPS);
  });
});

after(async () => {
  await miljo?.cleanup();
});

describe("Ritningen: posten", () => {
  it("en medlem lägger in en ritning med typen, utan fältet version", async () => {
    await lyckas(setDoc(doc(som(SKAPARE), "bibliotek/c1"), ritningspost("c1")));
    await nekas(setDoc(doc(som(SKAPARE), "bibliotek/c2"), { ...ritningspost("c2"), version: { nr: 2, av: skapare(SKAPARE), tid: Date.now() } }));
  });
  it("version 2 går att skriva med versionsdokumentet, och version 3 efter den", async () => {
    const fore = await sata("s1", ritningspost("s1"));
    await lyckas(stegSom(SKAPARE, "s1", steg(fore, "s1", { nr: 2 }), versionsdok(fore, "s1", 1)));
    const v2 = (await getDoc(doc(som(SKAPARE), "bibliotek/s1"))).data();
    assert.equal(v2.version.nr, 2);
    assert.equal(v2.fil.mime, RITNING_MIME);
    assert.equal((await getDoc(doc(som(SKAPARE), "bibliotekversioner/s1|1"))).data().fil.mime, RITNING_MIME);
    await lyckas(stegSom(SKAPARE, "s1", steg(v2, "s1", { nr: 3 }), versionsdok(v2, "s1", 2)));
  });
  it("filen går inte att byta utan nästa versionsnummer: sökväg, storlek och typ står stilla", async () => {
    const fore = await sata("b1", ritningspost("b1"));
    await nekas(updateDoc(doc(som(SKAPARE), "bibliotek/b1"), { "fil.sokvag": `grupper/${CPS}/bibliotek/b1/ny.skiss.json`, andrad: Date.now() }));
    await nekas(updateDoc(doc(som(SKAPARE), "bibliotek/b1"), { "fil.byte": 99, andrad: Date.now() }));
    await nekas(updateDoc(doc(som(SKAPARE), "bibliotek/b1"), { "fil.mime": "application/json", andrad: Date.now() }));
    // Utan versionsdokumentet, och med ett nummer som hoppar över ett, nekas steget.
    await nekas(updateDoc(doc(som(SKAPARE), "bibliotek/b1"), steg(fore, "b1", { nr: 2 })));
    await nekas(stegSom(SKAPARE, "b1", steg(fore, "b1", { nr: 3 }), versionsdok(fore, "b1", 1)));
    // Ett versionsdokument som inte är posten som den var nekas.
    await nekas(stegSom(SKAPARE, "b1", steg(fore, "b1", { nr: 2 }), versionsdok(fore, "b1", 1, { fil: { ...fore.fil, byte: 1 } })));
    // Rubriken går fortfarande att ändra.
    await lyckas(updateDoc(doc(som(SKAPARE), "bibliotek/b1"), { rubrik: "Ny rubrik", andrad: Date.now() }));
  });
  it("typen står still i steget: en ritning blir inte HTML genom en ny version", async () => {
    const fore = await sata("t1", ritningspost("t1"));
    const tillHtml = steg(fore, "t1", { nr: 2, fil: { ...fore.fil, sokvag: `grupper/${CPS}/bibliotek/t1/v2-x.html`, namn: "x.html", mime: "text/html" } });
    await nekas(stegSom(SKAPARE, "t1", tillHtml, versionsdok(fore, "t1", 1)));
  });
  it("en annan medlem skriver ingen version av någon annans ritning", async () => {
    const fore = await sata("a1", ritningspost("a1"));
    await nekas(stegSom(ANNAN, "a1", steg(fore, "a1", { nr: 2, uid: ANNAN }), versionsdok(fore, "a1", 1)));
  });
  it("en ritning från före steg 3 (application/json) har inga versioner, och dess fil byts som förut", async () => {
    const fore = await sata("j1", ritningspost("j1", "application/json"));
    await nekas(stegSom(SKAPARE, "j1", steg(fore, "j1", { nr: 2 }), versionsdok(fore, "j1", 1)));
    await lyckas(updateDoc(doc(som(SKAPARE), "bibliotek/j1"), { "fil.sokvag": `grupper/${CPS}/bibliotek/j1/ny.skiss.json`, "fil.byte": 9, andrad: Date.now() }));
  });
});

describe("Ritningen: lagringen", () => {
  const sok = (id, namn) => ref(lagringSom(SKAPARE), `grupper/${CPS}/bibliotek/${id}/${namn}`);
  const BYTE = new TextEncoder().encode('{"pages":[{}]}');
  before(async () => {
    for (const id of ["l1", "l2", "l3"]) await sata(id, ritningspost(id));
    await sata("l4", ritningspost("l4", "application/json"));
  });
  it("ett ritningsobjekt går in utan bilaga, och med en", async () => {
    await lyckas(uploadBytes(sok("l1", "inloggning.skiss.json"), BYTE, { contentType: RITNING_MIME }));
    await lyckas(uploadBytes(sok("l2", "inloggning.skiss.json"), BYTE, { contentType: RITNING_MIME, contentDisposition: "attachment" }));
  });
  it("objektet går inte att skriva över, men en ny version får en ny sökväg", async () => {
    await lyckas(uploadBytes(sok("l3", "inloggning.skiss.json"), BYTE, { contentType: RITNING_MIME }));
    await nekas(uploadBytes(sok("l3", "inloggning.skiss.json"), new TextEncoder().encode('{"pages":[{},{}]}'), { contentType: RITNING_MIME }));
    await lyckas(uploadBytes(sok("l3", "v2-inloggning.skiss.json"), new TextEncoder().encode('{"pages":[{},{}]}'), { contentType: RITNING_MIME }));
  });
  it("en vanlig JSON-fil går att skriva över som förut", async () => {
    await lyckas(uploadBytes(sok("l4", "data.json"), BYTE, { contentType: "application/json" }));
    await lyckas(uploadBytes(sok("l4", "data.json"), BYTE, { contentType: "application/json" }));
  });
});

// En karta från verktyget Kartor (cllp/lifehub.app#1842) är data med samma versioner. Reglerna är genererade ur samma lista, så två av varje räcker.
describe("Kartan: samma versioner som ritningen", () => {
  const kartpost = (id) => ({ ...ritningspost(id, KARTA_MIME), fil: { sokvag: `grupper/${CPS}/bibliotek/${id}/visby.karta`, namn: "visby.karta", mime: KARTA_MIME, byte: 40, klar: true } });
  it("posten går att lägga in, och version 2 skrivs med versionsdokumentet men aldrig utan", async () => {
    await lyckas(setDoc(doc(som(SKAPARE), "bibliotek/k1"), kartpost("k1")));
    const fore = await sata("k2", kartpost("k2"));
    const efter = steg(fore, "k2", { nr: 2, fil: { ...fore.fil, sokvag: `grupper/${CPS}/bibliotek/k2/v2-visby.karta`, byte: 41 } });
    await nekas(updateDoc(doc(som(SKAPARE), "bibliotek/k2"), efter));
    await lyckas(stegSom(SKAPARE, "k2", efter, versionsdok(fore, "k2", 1)));
  });
  it("objektet laddas upp med typen och skrivs aldrig över", async () => {
    await sata("k3", kartpost("k3"));
    const objekt = ref(lagringSom(SKAPARE), `grupper/${CPS}/bibliotek/k3/visby.karta`);
    await lyckas(uploadBytes(objekt, new Uint8Array([123, 125]), { contentType: KARTA_MIME }));
    await nekas(uploadBytes(objekt, new Uint8Array([123, 32, 125]), { contentType: KARTA_MIME }));
  });
});

describe("Ritningen: golv", () => {
  it("minst 10 utfall släpptes igenom och minst 11 nekades", () => {
    console.log(`# utfall: ${räknare.ok} släpptes igenom, ${räknare.nej} nekades`);
    assert.ok(räknare.ok >= 10, `bara ${räknare.ok} utfall släpptes igenom, golvet är 10`);
    assert.ok(räknare.nej >= 11, `bara ${räknare.nej} utfall nekades, golvet är 11`);
  });
});
