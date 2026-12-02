/**
 * Regelprov för deltagandet (0.285.0, cllp/lifehub.app#1067 skiva 1), mot Firestore-emulatorn.
 *
 * ══ ⛔ VAD SOM MÄTS ═══════════════════════════════════════════════════════════
 *
 *   RADERNA (handelser/{hid}/deltagande/{pid}), genom ramverkets källa där det går
 *     gruppens admin sparar listan och utfallet (källan, en batch)    ja
 *     gruppens ägare skriver en rad                                   ja
 *     den som skapade händelsen skriver en rad, också som medlem      ja
 *     en vanlig medlem skriver en rad, också sin egen                 nej   <- "bara admin och den som skapade"
 *     en vanlig medlem sparar genom källan: ingenting skrivs          nej   (batchen är allt eller inget)
 *     den som skapade händelsen men inte längre är aktiv medlem       nej
 *     en medlem läser raderna                                         ja    <- "medlemmar läser"
 *     en medlem i en annan grupp läser eller skriver                  nej
 *     utloggad läser                                                  nej
 *     en rad på en händelse som inte finns                            nej
 *     okänt fält, deltog som inte är bool, deltog saknas              nej
 *     nyckel som är en gästs g_-id                                    ja
 *     nyckel längre än 128 tecken                                     nej
 *     radering, också av ägaren                                       nej
 *
 *   UTFALLET på händelsen (appens block kalhandelser, med opsHandelsefaltGiltiga)
 *     den som skapade händelsen sätter det                            ja
 *     gruppens admin sätter det                                       ja
 *     en vanlig medlem sätter det                                     nej
 *     en vanlig medlem ändrar rubriken på en genomförd händelse       ja    <- "prövas bara när det ändras"
 *     sattAv är någon annan, eller bär via                            nej
 *     slut inte efter start, fel form, okänt fält, satt inte ISO      nej
 *     en vanlig medlem tar bort det                                   nej
 *     gruppens admin tar bort det                                     ja
 *     skapa en händelse med utfall, som dess skapare                  ja
 *     skapa en händelse med utfall i någon annans namn                nej
 *
 * ⛔ GÄSTER HAR INGET PROV HÄR. En gäst har ingen inloggning mot databasen (lib/gast.js), samma som för svaren.
 *
 * Kör: npm run test:rules
 */

import { medlemskapsId } from "../../src/lib/grupp.js";
import { createFirestoreSource } from "../../src/data/firestore.js";
import { createDeltagandekalla } from "../../src/data/kalenderkalla.js";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import * as sdk from "firebase/firestore";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { collection, deleteDoc, deleteField, doc, getDoc, getDocs, setDoc, updateDoc } = sdk;
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const AGARE = "uid-dt-agare";
const ADMIN = "uid-dt-admin";
const SKAPAREN = "uid-dt-skaparen";
const MEDLEM = "uid-dt-medlem";
const AVSLUTAD = "uid-dt-avslutad";
const ANNAN = "uid-dt-annan";
const G = "dt-ab";
const H = "dt-hb";
const GAST = `g_${"c".repeat(40)}`;
const NU = "2026-12-01T21:00:00.000Z";
const stampel = (/** @type {string} */ uid) => ({ uid, namn: uid, typ: "manniska", kalla: "prov" });
const utfall = (/** @type {string} */ uid, extra = {}) => ({ start: "2026-12-01T18:00", slut: "2026-12-01T20:00", sattAv: stampel(uid), satt: NU, ...extra });
const TRAFF = { groupId: G, rubrik: "Gitarr nybörjare", datum: "2026-12-01", tid: "18:00", slutTid: "20:00" };

/** @type {import("@firebase/rules-unit-testing").RulesTestEnvironment} */
let miljo;

before(async () => {
  const regler = path.join(rot, "rules", "provregler.rules");
  if (!fs.existsSync(regler)) throw new Error("rules/provregler.rules saknas. Kör npm run regler:skriv först.");
  miljo = await initializeTestEnvironment({
    projectId: "regelprov",
    firestore: { rules: fs.readFileSync(regler, "utf8"), host: "127.0.0.1", port: 8080 },
  });
  // ⛔ TÖM FÖRST. Raderna står kvar i emulatorn mellan körningar (mutationsproven kör filen många gånger i samma emulator), och en rad från förra
  // körningen hade gjort listans prov rött av fel skäl.
  await miljo.clearFirestore();
  await miljo.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const m = (/** @type {string} */ uid, /** @type {string} */ gid, /** @type {string} */ roll, status = "aktiv") =>
      setDoc(doc(db, `memberships/${medlemskapsId(uid, gid)}`), { userId: uid, groupId: gid, roll, typ: "person", status });
    await m(AGARE, G, "agare");
    await m(ADMIN, G, "admin");
    await m(SKAPAREN, G, "medlem");
    await m(MEDLEM, G, "medlem");
    await m(AVSLUTAD, G, "medlem", "avslutad");
    await m(ANNAN, H, "agare");
    await setDoc(doc(db, "handelser/h1"), { ...TRAFF, skapadAv: stampel(SKAPAREN) });
    await setDoc(doc(db, "handelser/h-avslutad"), { ...TRAFF, skapadAv: stampel(AVSLUTAD) });
    await setDoc(doc(db, "handelser/h-annan"), { ...TRAFF, groupId: H, skapadAv: stampel(ANNAN) });
    await setDoc(doc(db, "handelser/h-medlem"), { ...TRAFF, skapadAv: stampel(SKAPAREN) });
    await setDoc(doc(db, "kalhandelser/k1"), { ...TRAFF, skapadAv: stampel(SKAPAREN) });
    await setDoc(doc(db, "kalhandelser/k-genomford"), { ...TRAFF, skapadAv: stampel(SKAPAREN), utfall: utfall(SKAPAREN) });
  });
});

after(async () => {
  if (miljo) await miljo.cleanup();
});

/** @param {string} uid */
const som = (uid) => miljo.authenticatedContext(uid).firestore();
/** @param {string} uid */
const kalla = (uid) => createDeltagandekalla({ kalla: createFirestoreSource({ db: som(uid), sdk }), deltagande: "deltagande" });
const rad = (/** @type {string} */ uid, /** @type {string} */ hid, /** @type {string} */ pid) => doc(som(uid), `handelser/${hid}/deltagande/${pid}`);

describe("raderna: vem som skriver", () => {
  it("gruppens admin sparar listan och utfallet genom källan, och en medlem läser raderna", async () => {
    await assertSucceeds(kalla(ADMIN).spara("h1", { deltog: new Map([[MEDLEM, true], [SKAPAREN, true], [GAST, false]]), start: "2026-12-01T18:00", slut: "2026-12-01T20:00", skapare: stampel(ADMIN), nu: () => NU }));
    const rader = await assertSucceeds(kalla(MEDLEM).lista("h1"));
    assert.deepEqual(rader, [{ id: GAST, deltog: false }, { id: MEDLEM, deltog: true }, { id: SKAPAREN, deltog: true }]);
  });
  it("gruppens ägare skriver en rad", async () => {
    await assertSucceeds(setDoc(rad(AGARE, "h1", "uid-x1"), { deltog: true }));
  });
  it("den som skapade händelsen skriver en rad, fast hen bara är medlem", async () => {
    await assertSucceeds(setDoc(rad(SKAPAREN, "h1", "uid-x2"), { deltog: false }));
  });
  it("⛔ en vanlig medlem skriver ingen rad, inte heller sin egen", async () => {
    await assertFails(setDoc(rad(MEDLEM, "h1", MEDLEM), { deltog: true }));
    await assertFails(setDoc(rad(MEDLEM, "h1", "uid-x3"), { deltog: true }));
    await assertFails(updateDoc(rad(MEDLEM, "h1", SKAPAREN), { deltog: false }));
  });
  it("⛔ en vanlig medlem som sparar genom källan får nej, och ingenting skrivs", async () => {
    await assertFails(kalla(MEDLEM).spara("h-medlem", { deltog: { [MEDLEM]: true }, start: "2026-12-01T18:00", slut: "2026-12-01T20:00", skapare: stampel(MEDLEM), nu: () => NU }));
    const rader = await kalla(AGARE).lista("h-medlem");
    assert.deepEqual(rader, []);
    const h = await getDoc(doc(som(AGARE), "handelser/h-medlem"));
    assert.equal(h.data()?.utfall, undefined);
  });
  it("⛔ den som skapade händelsen men inte längre är aktiv medlem skriver inget", async () => {
    await assertFails(setDoc(rad(AVSLUTAD, "h-avslutad", "uid-x4"), { deltog: true }));
  });
  it("⛔ ingen rad på en händelse som inte finns", async () => {
    await assertFails(setDoc(rad(AGARE, "finns-inte", "uid-x5"), { deltog: true }));
  });
  it("⛔ ingen radering, inte heller av ägaren", async () => {
    await assertFails(deleteDoc(rad(AGARE, "h1", MEDLEM)));
  });
});

describe("raderna: vem som läser", () => {
  it("⛔ en medlem i en annan grupp läser och skriver inte", async () => {
    await assertFails(getDocs(collection(som(ANNAN), "handelser/h1/deltagande")));
    await assertFails(getDoc(rad(ANNAN, "h1", MEDLEM)));
    await assertFails(setDoc(rad(ANNAN, "h1", "uid-x6"), { deltog: true }));
  });
  it("⛔ utloggad läser inte", async () => {
    await assertFails(getDocs(collection(miljo.unauthenticatedContext().firestore(), "handelser/h1/deltagande")));
  });
  it("en medlem i den andra gruppen läser sin egen grupps rader", async () => {
    await miljo.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "handelser/h-annan/deltagande/uid-y"), { deltog: true }));
    await assertSucceeds(getDocs(collection(som(ANNAN), "handelser/h-annan/deltagande")));
  });
});

describe("raderna: formen", () => {
  it("⛔ okänt fält, deltog som inte är bool och deltog som saknas avvisas", async () => {
    await assertFails(setDoc(rad(AGARE, "h1", "uid-f1"), { deltog: true, minuter: 120 }));
    await assertFails(setDoc(rad(AGARE, "h1", "uid-f2"), { deltog: "ja" }));
    await assertFails(setDoc(rad(AGARE, "h1", "uid-f3"), {}));
  });
  it("en gästs g_-id är en giltig nyckel, en nyckel över 128 tecken är det inte", async () => {
    await assertSucceeds(setDoc(rad(AGARE, "h1", `g_${"d".repeat(40)}`), { deltog: true }));
    await assertFails(setDoc(rad(AGARE, "h1", "u".repeat(129)), { deltog: true }));
  });
});

describe("utfallet på händelsen", () => {
  const k1 = (/** @type {string} */ uid) => doc(som(uid), "kalhandelser/k1");
  const kg = (/** @type {string} */ uid) => doc(som(uid), "kalhandelser/k-genomford");
  it("den som skapade händelsen sätter det", async () => {
    await assertSucceeds(updateDoc(k1(SKAPAREN), { utfall: utfall(SKAPAREN) }));
  });
  it("gruppens admin sätter det", async () => {
    await assertSucceeds(updateDoc(k1(ADMIN), { utfall: utfall(ADMIN, { slut: "2026-12-01T19:45" }) }));
  });
  it("⛔ en vanlig medlem sätter det inte", async () => {
    await assertFails(updateDoc(k1(MEDLEM), { utfall: utfall(MEDLEM) }));
  });
  it("en vanlig medlem ändrar rubriken på en genomförd händelse: utfallet är orört", async () => {
    await assertSucceeds(updateDoc(kg(MEDLEM), { rubrik: "Gitarr, nybörjare" }));
  });
  it("⛔ sattAv är den inloggade, och utan via", async () => {
    await assertFails(updateDoc(k1(ADMIN), { utfall: utfall(SKAPAREN) }));
    await assertFails(updateDoc(k1(ADMIN), { utfall: utfall(ADMIN, { sattAv: { ...stampel(ADMIN), via: { nyckelId: "n1", namn: "Nyckel" } } }) }));
  });
  it("⛔ slut efter start, rätt form, exakt fältlista och satt som ISO-tid", async () => {
    await assertFails(updateDoc(k1(ADMIN), { utfall: utfall(ADMIN, { slut: "2026-12-01T18:00" }) }));
    await assertFails(updateDoc(k1(ADMIN), { utfall: utfall(ADMIN, { start: "2026-12-01 18:00" }) }));
    await assertFails(updateDoc(k1(ADMIN), { utfall: utfall(ADMIN, { genomford: true }) }));
    await assertFails(updateDoc(k1(ADMIN), { utfall: utfall(ADMIN, { satt: "igår" }) }));
    const { satt: _s, ...utanSatt } = utfall(ADMIN);
    await assertFails(updateDoc(k1(ADMIN), { utfall: utanSatt }));
    await assertFails(updateDoc(k1(ADMIN), { utfall: true }));
  });
  it("⛔ en vanlig medlem tar inte bort det, gruppens admin gör det", async () => {
    await assertFails(updateDoc(kg(MEDLEM), { utfall: deleteField() }));
    await assertSucceeds(updateDoc(kg(ADMIN), { utfall: deleteField() }));
  });
  it("en händelse som skapas med utfall: ja som dess skapare, nej i någon annans namn", async () => {
    await assertSucceeds(setDoc(doc(som(MEDLEM), "kalhandelser/k-ny"), { ...TRAFF, skapadAv: stampel(MEDLEM), utfall: utfall(MEDLEM) }));
    await assertFails(setDoc(doc(som(MEDLEM), "kalhandelser/k-ny2"), { ...TRAFF, skapadAv: stampel(SKAPAREN), utfall: utfall(MEDLEM) }));
  });
});
