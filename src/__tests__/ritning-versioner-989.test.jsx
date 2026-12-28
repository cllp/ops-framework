import fs from "node:fs";
import path from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createBibliotekskalla } from "../data/bibliotekkalla.js";
import { createHtmlDokumentService } from "../node/htmldokument.js";
import { BILAGAMIME, FILMIME, KARTA_MIME, RITNING_MIME, VERSIONERADMIME, arVersioneratMime, byggPost, filContentTypeMonster, filInmatningsfel, filMimeMonster, lagringsContentDisposition, lagringsContentType, mimeForFil, mimeUrFilnamn, postFel, versioneradContentTypeMonster } from "../lib/bibliotek.js";
import { arHtmlDokument, arVersioneratDokument, byggAterstallning, byggNyVersion, htmlVyAdress, nuvarandeVersion, versionFel } from "../lib/htmldokument.js";
import { arRitning } from "../lib/ritning.js";
import { bibliotekregelfragment, lagringsregelfragment } from "../lib/regler.js";

/*
 * En ritning är ett dokument med versioner, precis som ett HTML-dokument (cllp/lifehub.app#989, steg 3, beslutet i issuecomment-7275271862 punkt 1).
 *
 * RÖTT UTAN ÄNDRINGEN: `RITNING_MIME`, `VERSIONERADMIME` och `arVersioneratDokument` finns inte, så filen kan inte ens laddas. Utan dem fick en `.skiss.json` typen `application/json`, och tjänsten,
 * reglerna och versionsvyn kände bara igen `text/html`. Varje skydd nedan är prövat utan sin rad (se CHANGELOG 0.275.0).
 */

const rot = path.resolve(__dirname, "..", "..");
const tid = 1_700_000_000_000;
const KIM = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const ANNA = { uid: "uid-2", namn: "Anna", typ: "manniska", kalla: "bibliotek" };
const JAG = { uid: "uid-1", roll: "medlem" };
const PLATS = "cps-ab";
const SPEC = JSON.stringify({ profil: "lifehub", title: "Prov", pages: [{ title: "Sida ett", blocks: [] }] });

const ritning = (/** @type {Record<string, any>} */ extra = {}, mime = RITNING_MIME) => ({
  ...byggPost({ groupId: PLATS, typ: "fil", rubrik: "Inloggning", fil: { sokvag: `grupper/${PLATS}/bibliotek/r1/inloggning.skiss.json`, namn: "inloggning.skiss.json", mime, byte: 20, klar: true }, skapadAv: KIM, skapad: tid, andrad: tid, ...extra }),
  id: "r1",
});

describe("Typen: en .skiss.json är en ritning, vad webbläsaren än säger", () => {
  it("mimeForFil ger RITNING_MIME för application/json, text/plain, octet-stream och ingen typ alls, oavsett skiftläge", () => {
    for (const typ of ["application/json", "text/plain", "application/octet-stream", "", undefined, "application/json; charset=utf-8"]) {
      expect(mimeForFil("inloggning.skiss.json", typ), String(typ)).toBe(RITNING_MIME);
    }
    expect(mimeForFil("Inloggning.SKISS.JSON", "application/json")).toBe(RITNING_MIME);
    expect(mimeUrFilnamn("a.skiss.json")).toBe(RITNING_MIME);
  });
  it("en vanlig .json och en .geojson är det de var", () => {
    expect(mimeForFil("data.json", "application/json")).toBe("application/json");
    expect(mimeForFil("data.json", "")).toBe("application/json");
    expect(mimeForFil("karta.geojson", "application/json")).toBe("application/geo+json");
    expect(mimeForFil("skiss.json", "application/json")).toBe("application/json");
  });
  it("typen tas emot av filregeln och lagringsregeln, med textens tak, och ingen bilaga", () => {
    expect(FILMIME).toContain(RITNING_MIME);
    expect(filInmatningsfel({ namn: "a.skiss.json", mime: RITNING_MIME, byte: 100 })).toBeNull();
    expect(new RegExp(filMimeMonster()).test(RITNING_MIME)).toBe(true);
    expect(new RegExp(filMimeMonster()).test("application/vndxskiss+json")).toBe(false);
    expect(new RegExp(filContentTypeMonster()).test(lagringsContentType(RITNING_MIME))).toBe(true);
    expect(lagringsContentType(RITNING_MIME)).toBe(RITNING_MIME);
    // Ingen bilaga: JSON körs inte, och en bilaga hade bara lagt ett krav på varje uppladdningsväg (skälet står vid BILAGAMIME).
    expect(BILAGAMIME).not.toContain(RITNING_MIME);
    expect(lagringsContentDisposition(RITNING_MIME, "a.skiss.json")).toBeUndefined();
  });
  it("versionerade typer: HTML och ritningen, och mönstret för lagringen känner båda men inte JSON", () => {
    expect([...VERSIONERADMIME]).toEqual(["text/html", RITNING_MIME, KARTA_MIME]);
    expect(arVersioneratMime(RITNING_MIME)).toBe(true);
    expect(arVersioneratMime("text/html; charset=utf-8")).toBe(true);
    expect(arVersioneratMime("application/json")).toBe(false);
    const m = new RegExp(versioneradContentTypeMonster());
    expect(m.test(RITNING_MIME)).toBe(true);
    expect(m.test("text/html; charset=utf-8")).toBe(true);
    expect(m.test("application/json")).toBe(false);
  });
});

describe("arRitning", () => {
  it("känner igen typen och, för en äldre uppladdning, namnet med JSON eller ingen typ", () => {
    expect(arRitning(ritning())).toBe(true);
    expect(arRitning(ritning({ fil: { sokvag: `grupper/${PLATS}/bibliotek/r1/x`, namn: "utan-andelse", mime: RITNING_MIME, byte: 2 } }))).toBe(true);
    expect(arRitning(ritning({}, "application/json"))).toBe(true);
    expect(arRitning(ritning({}, "text/plain"))).toBe(false);
  });
});

describe("Versionsmodellen för en ritning", () => {
  it("är ett dokument med versioner, och det gamla namnet arHtmlDokument släpper in den (appens grind)", () => {
    expect(arVersioneratDokument(ritning())).toBe(true);
    expect(arHtmlDokument(ritning())).toBe(true);
    // En äldre ritning med application/json har inga versioner: reglerna ger versioner efter typen.
    expect(arVersioneratDokument(ritning({}, "application/json"))).toBe(false);
    expect(nuvarandeVersion(ritning()).nr).toBe(1);
  });
  it("en ny version behåller typen, och versionsdokumentet håller", () => {
    const post = ritning();
    const v = byggNyVersion({ post, postId: "r1", sokvag: `grupper/${PLATS}/bibliotek/r1/v2-inloggning.skiss.json`, byte: 30, av: ANNA, nu: tid + 5000 });
    expect(v.post.fil.mime).toBe(RITNING_MIME);
    expect(v.version.fil.mime).toBe(RITNING_MIME);
    expect(versionFel(v.version)).toBeNull();
    expect(postFel({ ...post, fil: v.post.fil, version: v.post.version, andrad: v.post.andrad })).toBeNull();
    const ater = byggAterstallning({ post: { ...post, ...v.post }, postId: "r1", versioner: [v.version], nr: 1, av: KIM, nu: tid + 9000 });
    expect(ater.post.fil.sokvag).toBe(post.fil.sokvag);
    expect(ater.post.fil.mime).toBe(RITNING_MIME);
  });
  it("helfönstervyn för HTML gäller inte en ritning: appens oppnaHtml anropas aldrig för den", () => {
    const oppnaHtml = vi.fn(() => "/vy");
    expect(htmlVyAdress(oppnaHtml, ritning())).toBe("");
    expect(oppnaHtml).not.toHaveBeenCalled();
  });
});

/** En lagring i minnet som vägrar skriva över, som Storage-regeln. */
function minneslagring() {
  /** @type {Map<string, Uint8Array>} */
  const objekt = new Map();
  /** @type {any[]} */
  const skrivna = [];
  return {
    objekt,
    skrivna,
    las: async (/** @type {string} */ sokvag) => {
      const b = objekt.get(sokvag);
      if (!b) throw new Error(`objektet ${sokvag} finns inte`);
      return b;
    },
    skriv: async (/** @type {any} */ i) => {
      if (objekt.has(i.sokvag)) throw new Error(`objektet ${i.sokvag} finns redan och skrivs inte över`);
      objekt.set(i.sokvag, i.bytes);
      skrivna.push(i);
    },
  };
}

async function tjanst(post = ritning()) {
  const source = createMemorySource();
  const lagring = minneslagring();
  let klocka = tid + 1000;
  lagring.objekt.set(post.fil.sokvag, new TextEncoder().encode(SPEC));
  const { id: _id, ...rad } = post;
  await source.create("bibliotek", { ...rad, id: "r1" });
  const service = createHtmlDokumentService({ kalla: source, samlingar: { bibliotek: "bibliotek", versioner: "bibliotekversioner" }, lagring, klocka: () => (klocka += 1000) });
  return { source, lagring, service };
}

describe("Servern: en ritning läses, uppdateras och återställs som ett HTML-dokument", () => {
  it("varje sparning är en ny version, med typen kvar och objektet utan bilaga; samma text skriver ingenting", async () => {
    const { service, source, lagring } = await tjanst();
    expect((await service.las({ plats: PLATS, postId: "r1" })).text).toBe(SPEC);
    const ny = SPEC.replace("Sida ett", "Sida två");
    const svar = await service.uppdatera({ plats: PLATS, postId: "r1", text: ny, av: ANNA, skarpt: true });
    expect(svar).toMatchObject({ ny: true, nr: 2, tidigareNr: 1 });
    const skriven = lagring.skrivna[0];
    expect(skriven.contentType).toBe(RITNING_MIME);
    expect("contentDisposition" in skriven).toBe(false);
    const rad = await source.read("bibliotek", "r1");
    expect(rad.fil.mime).toBe(RITNING_MIME);
    expect(rad.version.nr).toBe(2);
    expect(rad.fil.sokvag).toMatch(/\/v2-[0-9a-f]+-inloggning\.skiss\.json$/);
    expect(await source.read("bibliotekversioner", "r1|1")).toMatchObject({ nr: 1, fil: { mime: RITNING_MIME, sokvag: `grupper/${PLATS}/bibliotek/r1/inloggning.skiss.json` } });
    expect(await service.uppdatera({ plats: PLATS, postId: "r1", text: ny, av: ANNA, skarpt: true })).toMatchObject({ ny: false, orsak: "oforandrad" });
    const lista = await service.versioner({ plats: PLATS, postId: "r1" });
    expect(lista.versioner.map((v) => v.nr)).toEqual([2, 1]);
    expect((await service.lasVersion({ plats: PLATS, postId: "r1", nr: 1 })).text).toBe(SPEC);
    expect(await service.aterstall({ plats: PLATS, postId: "r1", nr: 1, av: KIM, skarpt: true })).toMatchObject({ ny: true, nr: 3, aterstallning: 1 });
    expect((await source.read("bibliotek", "r1")).fil.sokvag).toBe(`grupper/${PLATS}/bibliotek/r1/inloggning.skiss.json`);
  });
  it("en ritning från före steg 3 (application/json) svarar inte-html, koden appen översätter", async () => {
    const { service } = await tjanst(ritning({}, "application/json"));
    await expect(service.uppdatera({ plats: PLATS, postId: "r1", text: SPEC.replace("ett", "två"), av: ANNA, skarpt: true })).rejects.toMatchObject({ kod: "inte-html" });
  });
});

describe("Datalagret: uppladdningen ger typen, och en ritning ersätts inte på den gamla vägen", () => {
  it("en .skiss.json som webbläsaren kallar application/json läggs in som ritning, utan bilaga, och kan inte ersättas med en ny fil", async () => {
    /** @type {any[]} */
    const uppladdat = [];
    const kalla = createBibliotekskalla({
      source: createMemorySource(),
      collection: "bibliotek",
      groupId: PLATS,
      skapare: () => KIM,
      lagring: { laddaUpp: async (/** @type {any} */ i) => { uppladdat.push(i); return { url: "x", sokvag: i.sokvag }; }, taBort: async () => {} },
      sokvag: ({ groupId, postId, namn }) => `grupper/${groupId}/bibliotek/${postId}/${namn}`,
    });
    const ny = await kalla.laddaUppFil({ rubrik: "Inloggning", fil: { name: "inloggning.skiss.json", type: "application/json", size: 40 } });
    expect(ny.fil.mime).toBe(RITNING_MIME);
    expect(uppladdat[0].contentType).toBe(RITNING_MIME);
    expect("contentDisposition" in uppladdat[0]).toBe(false);
    await expect(kalla.laddaUppFil({ id: ny.id, fil: { name: "inloggning.skiss.json", type: "application/json", size: 41 } })).rejects.toThrow(/En ritning ersätts inte/);
  });
});

describe("Reglerna som genereras", () => {
  it("posten: en ritning är ett dokument med versioner, och typen står still i ett versionssteg", () => {
    const r = bibliotekregelfragment("bibliotek", { versioner: "bibliotekversioner" });
    // matches och inte in [...]: versionssteget ligger på Firestores tak på 1000 uttryck, och in kostade så mycket att skaparens eget steg nekades (mätt 2026-11-30).
    expect(r).toContain("d.fil.mime.matches('^(text/html|application/vnd[.]skiss[+]json|application/vnd[.]lifehub[.]karta[+]json)$')");
    expect(r).not.toContain("d.fil.mime in [");
    // Typen står still: efter prövas mot före, inte en gång till mot listan.
    expect(r).toContain("(opsBibliotekArHtml(fore)\n          && efter.fil.mime == fore.fil.mime\n          && efter.get('version', null) != null");
    expect(r).not.toContain("opsBibliotekArHtml(efter)");
  });
  it("lagringen: ett ritningsobjekt skrivs aldrig över, och ritningen kräver ingen bilaga", () => {
    const r = lagringsregelfragment({ bibliotek: { gruppPrefix: "grupper", postPrefix: "bibliotek", samling: "bibliotek" } });
    expect(r).toContain("!resource.contentType.matches('^(text/html|application/vnd[.]skiss[+]json|application/vnd[.]lifehub[.]karta[+]json).*')");
    expect(r).toContain("!request.resource.contentType.matches('^(text/html|application/zip|message/rfc822|application/xml).*')");
  });
  it("de genererade provreglerna bär samma rader (emulatorproven i rules/__tests__/ritningsversioner.test.mjs kör mot dem)", () => {
    const fil = path.join(rot, "rules", "__fixturer__", "lagringsregelfragment-0.127.0.rules");
    expect(fs.readFileSync(fil, "utf8")).toContain("application/vnd[.]skiss[+]json");
  });
});

const lista2 = () => ({
  nuvarande: 2,
  versioner: [
    { nr: 2, nuvarande: true, fil: { sokvag: "x2" }, av: ANNA, tid: tid + 10_000, saknas: false },
    { nr: 1, nuvarande: false, fil: { sokvag: "x1" }, av: KIM, tid, saknas: false },
  ],
  saknas: [],
});

/** @param {{ post?: Record<string, any>, extra?: Record<string, any> }} props */
function rita(props = {}) {
  const post = props.post ?? ritning({ version: { nr: 2, av: ANNA, tid: tid + 10_000 } });
  return render(
    <OpsBibliotek
      poster={[post]}
      jag={JAG}
      vald={post}
      onOppna={() => {}}
      onStang={() => {}}
      onSpara={() => {}}
      hubHref="/hub"
      filUrl={() => "https://lagring.example/fil"}
      hamtaFil={async () => new Blob([SPEC], { type: "application/json" })}
      {...props.extra}
    />,
  );
}
const filfalt = () => /** @type {HTMLInputElement} */ (document.querySelector('[data-html-versioner-ny] input[type="file"]'));

describe("Versionsraden för en ritning", () => {
  it("står under ritningen när appen ger htmlVersioner, och ritningen ritas ovanför", async () => {
    rita({ extra: { htmlVersioner: async () => lista2() } });
    expect(await screen.findByText("Versioner")).toBeTruthy();
    expect(screen.getByText("Version 2")).toBeTruthy();
    await waitFor(() => expect(document.querySelector('[data-ritning="klar"]')).not.toBeNull());
  });
  it("en ritning från före steg 3 (application/json) ritas men får ingen versionsrad", async () => {
    rita({ post: ritning({}, "application/json"), extra: { htmlVersioner: async () => lista2() } });
    await waitFor(() => expect(document.querySelector('[data-ritning="klar"]')).not.toBeNull());
    expect(screen.queryByText("Versioner")).toBeNull();
  });
  it("en ny version är en .skiss.json; en HTML-fil nekas med en mening, och appen anropas inte för den", async () => {
    const nyHtmlVersion = vi.fn(async () => ({ ny: true, nr: 3 }));
    rita({ extra: { htmlVersioner: async () => lista2(), nyHtmlVersion } });
    fireEvent.click(await screen.findByText("Versioner"));
    await screen.findByLabelText("Versioner", { selector: "ul" });
    expect(filfalt().getAttribute("accept")).toBe(".json,application/json");
    expect(screen.getByText("En ny ritning (.skiss.json) blir en ny version. Den förra finns kvar.")).toBeTruthy();
    fireEvent.change(filfalt(), { target: { files: [new File(["<p>x</p>"], "rapport.html", { type: "text/html" })] } });
    expect(await screen.findByText("Välj en ritning (en fil som slutar på .skiss.json).")).toBeTruthy();
    fireEvent.change(filfalt(), { target: { files: [new File(["{}"], "data.json", { type: "application/json" })] } });
    expect(nyHtmlVersion).not.toHaveBeenCalled();
    const f = new File([SPEC], "inloggning.skiss.json", { type: "application/json" });
    fireEvent.change(filfalt(), { target: { files: [f] } });
    await waitFor(() => expect(nyHtmlVersion).toHaveBeenCalledWith(expect.objectContaining({ id: "r1" }), f, 2));
    expect(await screen.findByText("Filen är sparad som version 3.")).toBeTruthy();
  });
  it("en äldre version ritas som ritning, inte som HTML", async () => {
    const hamtaHtmlVersion = vi.fn(async () => SPEC.replace("Sida ett", "Gammal sida"));
    rita({ extra: { htmlVersioner: async () => lista2(), hamtaHtmlVersion } });
    fireEvent.click(await screen.findByText("Versioner"));
    await screen.findByLabelText("Versioner", { selector: "ul" });
    fireEvent.click(screen.getByRole("button", { name: "Öppna version 1" }));
    await waitFor(() => expect(document.querySelector('[data-html-versioner-oppen] [data-ritning="klar"]')).not.toBeNull());
    const ruta = /** @type {HTMLIFrameElement} */ (document.querySelector("[data-html-versioner-oppen] iframe"));
    expect(ruta.getAttribute("srcdoc")).toContain("Gammal sida");
    expect(ruta.getAttribute("srcdoc")).not.toContain('"pages"');
  });
});
