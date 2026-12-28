import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { OpsDelad } from "../components/OpsDelad.jsx";
import { OpsHtmlVy } from "../components/OpsHtmlVy.jsx";
import { BibliotekHtmlVersioner } from "../components/BibliotekHtmlVersioner.jsx";
import { createMemorySource } from "../data/adapters.js";
import { DELNINGSSVARSFALT, DELNINGSSVARSFALT_VALFRIA } from "../lib/delning.js";
import { BILAGAMIME, FILMIME, KARTA_MIME, VERSIONERADMIME, byggPost, filInmatningsfel, filMimeMonster, mimeForFil, versioneradContentTypeMonster, versioneradMimeMonster } from "../lib/bibliotek.js";
import { arVersioneratDokument, htmlVyAdress } from "../lib/htmldokument.js";
import { medlemskapsId } from "../lib/grupp.js";
import { validateModuler } from "../lib/modul.js";
import { PLATSER, PLATSYTOR, synsPaText, synsPa } from "../lib/tillagg.js";
import { valjVisare, visareFor } from "../lib/visare.js";
import { createDelningService } from "../node/delning.js";

/*
 * Platsen `bibliotek.visare` (cllp/lifehub.app#1842, del av #1840): ett verktyg ritar sin egen filtyp i Biblioteket, i versionsraden, i helfönstervyn och på sidan för en delad länk, med samma ritare.
 *
 * RÖTT UTAN ÄNDRINGEN: `lib/visare.js` och `KARTA_MIME` finns inte, och platsen avvisas vid uppstart.
 */

const tid = 1_700_000_000_000;
const PLATS = "cps-ab";
const KIM = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const JAG = { uid: "uid-1", roll: "agare" };
const DATA = '{"titel":"Provön"}';
const GAMMAL = "<!doctype html><!-- MOTORN --><p>gammal</p>";
const ANNAN = "<!doctype html><p>ett vanligt dokument</p>";

const Ritaren = vi.fn(({ innehall, namn, fyll }) => <p data-ritaren="" data-fyll={String(fyll)}>{`${namn}: ${innehall}`}</p>);
const exportera = vi.fn(async ({ innehall, namn }) => ({ innehall: `<export>${innehall}`, namn: `${namn}.html` }));
const VISARE = (over = {}) => ({
  plats: "bibliotek.visare",
  id: "karta",
  etikett: { sv: "Karta", en: "Map" },
  filtyper: [KARTA_MIME],
  tolkar: { filtyper: ["text/html"], ar: async (/** @type {string} */ t) => t.includes("MOTORN") },
  komponent: Ritaren,
  exportera,
  ...over,
});
const MODUL = (over = {}) => ({ id: "kartor", namn: { sv: "Kartor", en: "Maps" }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: null, tillagg: [VISARE(over)] });
const moduler = () => validateModuler([MODUL()]);
const pa = () => visareFor({ moduler: moduler(), grupp: { moduler: ["kartor"] } });
const av = () => visareFor({ moduler: moduler(), grupp: { moduler: [] } });

const post = (mime = KARTA_MIME, namn = "provon.karta") => ({
  ...byggPost({ groupId: PLATS, typ: "fil", rubrik: "Provön", fil: { sokvag: `grupper/${PLATS}/bibliotek/k1/${namn}`, namn, mime, byte: 20, klar: true }, skapadAv: KIM, skapad: tid, andrad: tid }),
  id: "k1",
});
const blob = (/** @type {string} */ t) => /** @type {any} */ (new Blob([t]));

/** @type {{ blob: Blob, namn: string }[]} */
let sparat = [];
beforeEach(() => {
  sparat = [];
  Ritaren.mockClear();
  exportera.mockClear();
  let senast = /** @type {any} */ (null);
  URL.createObjectURL = /** @type {any} */ (vi.fn((b) => ((senast = b), "blob:prov")));
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
    sparat.push({ blob: senast, namn: this.download });
  });
});
afterEach(() => vi.restoreAllMocks());
const textUr = (/** @type {Blob} */ b) => new Promise((ja) => { const l = new FileReader(); l.onload = () => ja(l.result); l.readAsText(b); });

function bibliotek(p, innehall, visare, extra = {}) {
  const hamtaFil = vi.fn(async () => blob(innehall));
  const ut = render(<OpsBibliotek hubHref="/hub" poster={[p]} jag={JAG} vald={{ id: p.id }} onOppna={() => {}} onStang={() => {}} filUrl={() => "https://lagring.test/fil?token=hemlig"} hamtaFil={hamtaFil} visare={visare} {...extra} />);
  return { hamtaFil, ...ut };
}

describe("platsen i manifestet", () => {
  it("bibliotek.visare är ramverkets, och verktyget syns på Biblioteket", () => {
    expect(PLATSER).toContain("bibliotek.visare");
    expect(PLATSYTOR.bibliotek).toEqual({ sv: "Biblioteket", en: "Library" });
    expect(synsPaText(synsPa(moduler()[0]), { egenYta: "Egen sida", ingenting: "Ingenstans" })).toBe("Biblioteket");
  });
  it("avvisar vid uppstart: ingen filtyp, en okänd filtyp, fel tolkar, fel export, och fälten på en annan plats", () => {
    const med = (/** @type {any} */ over) => () => validateModuler([MODUL(over)]);
    expect(med({ filtyper: undefined })).toThrow(/filtyper/);
    expect(med({ filtyper: [] })).toThrow(/filtyper/);
    expect(() => visareFor({ moduler: validateModuler([MODUL({ filtyper: ["application/x-okand"] })]), grupp: null })).toThrow(/application\/x-okand/);
    expect(med({ tolkar: { filtyper: ["text/html"] } })).toThrow(/tolkar/);
    expect(med({ tolkar: { filtyper: [], ar: () => true } })).toThrow(/tolkar/);
    expect(med({ exportera: "html" })).toThrow(/exportera/);
    expect(med({ komponent: undefined })).toThrow(/komponent/);
    expect(med({ spara: () => {} })).toThrow(/spara/);
    expect(med({ plats: "handelse.sektion" })).toThrow(/filtyper/);
    expect(med({ tolkar: undefined, exportera: undefined })).not.toThrow();
  });
  it("två verktyg kan inte äga samma filtyp", () => {
    expect(() => visareFor({ moduler: validateModuler([MODUL(), { ...MODUL(), id: "andra" }]), grupp: null })).toThrow(/karta/);
  });
});

describe("vem som ritar", () => {
  it("ägaren först, tolkaren sedan, och bara tolkaren försvinner när verktyget är borttaget", () => {
    expect(valjVisare(pa(), KARTA_MIME)).toMatchObject({ egen: true, visare: { modulId: "kartor", borttaget: false } });
    expect(valjVisare(pa(), "text/html; charset=utf-8")).toMatchObject({ egen: false });
    expect(valjVisare(pa(), "application/pdf")).toBeNull();
    expect(valjVisare(av(), KARTA_MIME)).toMatchObject({ egen: true, visare: { borttaget: true, namn: { sv: "Kartor" } } });
    expect(valjVisare(av(), "text/html")).toBeNull();
  });
  it("utan grupp (Mitt bibliotek, en delad länk) är ingenting borttaget, och en grupp som inte lästs ger ingen ritare alls", () => {
    expect(visareFor({ moduler: moduler(), grupp: null })[0].borttaget).toBe(false);
    expect(visareFor({ moduler: moduler(), grupp: undefined })).toEqual([]);
  });
});

describe("filtypen", () => {
  it("tas emot, har versioner och är ingen bilaga", () => {
    expect(FILMIME).toContain(KARTA_MIME);
    expect(VERSIONERADMIME).toContain(KARTA_MIME);
    expect(BILAGAMIME).not.toContain(KARTA_MIME);
    expect(filInmatningsfel({ namn: "a.karta", mime: KARTA_MIME, byte: 10 })).toBeNull();
    for (const m of [filMimeMonster(), versioneradMimeMonster(), versioneradContentTypeMonster()]) {
      expect(new RegExp(m).test(KARTA_MIME)).toBe(true);
      expect(new RegExp(m).test("application/vndxlifehubxkarta+json")).toBe(false);
    }
    expect(mimeForFil("ön.karta", "")).toBe(KARTA_MIME);
    expect(mimeForFil("ön.karta", "application/json")).toBe(KARTA_MIME);
    expect(arVersioneratDokument(post())).toBe(true);
  });
});

describe("Biblioteket frågar platsen först", () => {
  it("ritar filen med verktygets ritare, ur texten och utan att visa adressen", async () => {
    bibliotek(post(), DATA, pa());
    expect(await screen.findByText(`provon.karta: ${DATA}`)).toHaveAttribute("data-fyll", "false");
    expect(document.body.innerHTML).not.toContain("hemlig");
  });
  it("Ladda ned gör filen i stunden med verktygets export", async () => {
    bibliotek(post(), DATA, pa());
    await screen.findByText(/provon\.karta: /);
    fireEvent.click(screen.getByRole("button", { name: "Ladda ned" }));
    await waitFor(() => expect(sparat).toHaveLength(1));
    expect(sparat[0].namn).toBe("provon.karta.html");
    expect(await textUr(sparat[0].blob)).toBe(`<export>${DATA}`);
  });
  it("kan exporten inte göras sparas filen som den ligger", async () => {
    exportera.mockRejectedValueOnce(new Error("biten finns inte"));
    bibliotek(post(), DATA, pa());
    await screen.findByText(/provon\.karta: /);
    fireEvent.click(screen.getByRole("button", { name: "Ladda ned" }));
    await waitFor(() => expect(sparat).toHaveLength(1));
    expect(sparat[0].namn).toBe("provon.karta");
    expect(await textUr(sparat[0].blob)).toBe(DATA);
  });
  it("borttaget verktyg: den gemensamma raden, ritaren anropas inte, och filen går att ladda ned som den är", async () => {
    bibliotek(post(), DATA, av());
    expect(screen.getByText("Kartor är borttaget ur gruppen. Lägg till det igen för att se det här.")).toHaveAttribute("role", "status");
    expect(Ritaren).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ladda ned" }));
    await waitFor(() => expect(sparat).toHaveLength(1));
    expect(sparat[0].namn).toBe("provon.karta");
    expect(exportera).not.toHaveBeenCalled();
  });
  it("en äldre HTML-fil som verktyget känner igen ritas av verktyget, och laddas ned genom det", async () => {
    const { hamtaFil } = bibliotek(post("text/html", "provon.html"), GAMMAL, pa());
    expect(await screen.findByText(`provon.html: ${GAMMAL}`)).toBeInTheDocument();
    expect(document.querySelector("iframe")).toBeNull();
    expect(hamtaFil).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Ladda ned" }));
    await waitFor(() => expect(sparat[0]?.namn).toBe("provon.html.html"));
  });
  it("en annan HTML-fil ritas som förut, med en enda hämtning, och laddas ned oförändrad", async () => {
    const { hamtaFil } = bibliotek(post("text/html", "annan.html"), ANNAN, pa());
    await waitFor(() => expect(document.querySelector("iframe")?.getAttribute("srcdoc")).toContain("ett vanligt dokument"));
    expect(Ritaren).not.toHaveBeenCalled();
    expect(hamtaFil).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Ladda ned" }));
    await waitFor(() => expect(sparat[0]?.namn).toBe("annan.html"));
    expect(await textUr(sparat[0].blob)).toBe(ANNAN);
  });
  it("faller frågan om filen är verktygets ritas den som förut", async () => {
    const trasig = visareFor({ moduler: validateModuler([MODUL({ tolkar: { filtyper: ["text/html"], ar: async () => { throw new Error("nej"); } } })]), grupp: null });
    bibliotek(post("text/html", "annan.html"), GAMMAL, trasig);
    await waitFor(() => expect(document.querySelector("iframe")?.getAttribute("srcdoc")).toContain("gammal"));
  });
  it("borttaget verktyg: en HTML-fil ritas som förut, oavsett vad som står i den", async () => {
    bibliotek(post("text/html", "provon.html"), GAMMAL, av());
    await waitFor(() => expect(document.querySelector("iframe")?.getAttribute("srcdoc")).toContain("gammal"));
  });
  it("faller hämtningen står felet, och en ritare som kastar tar inte med sig sidan", async () => {
    const hamtaFil = vi.fn(async () => { throw new Error("nätet föll"); });
    render(<OpsBibliotek hubHref="/hub" poster={[post()]} jag={JAG} vald={{ id: "k1" }} onOppna={() => {}} onStang={() => {}} filUrl={() => "https://lagring.test/fil"} hamtaFil={hamtaFil} visare={pa()} />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ladda ned" })).toBeInTheDocument();
  });
  it("öppna i eget fönster finns för verktygets fil, men inte när verktyget är borttaget", async () => {
    const oppnaHtml = vi.fn((p) => `/dokument/${p.id}`);
    const { unmount } = bibliotek(post(), DATA, pa(), { oppnaHtml });
    await screen.findByText(/provon\.karta: /);
    expect(document.querySelector("[data-bibliotek-oppna-html]")).toHaveAttribute("href", "/dokument/k1");
    unmount();
    bibliotek(post(), DATA, av(), { oppnaHtml });
    expect(document.querySelector("[data-bibliotek-oppna-html]")).toBeNull();
    // En ritning har fortfarande ingen sådan adress.
    expect(htmlVyAdress(oppnaHtml, post("application/vnd.skiss+json", "a.skiss.json"))).toBe("");
  });
});

describe("versionsraden och helfönstervyn", () => {
  it("en äldre version ritas av verktyget, och en ny version laddas inte upp för hand", async () => {
    const lista = async () => ({ nuvarande: 2, versioner: [{ nr: 2, nuvarande: true, av: KIM, tid }, { nr: 1, av: KIM, tid }] });
    render(<BibliotekHtmlVersioner post={post()} kanAndra lista={lista} hamtaVersion={async () => ({ text: DATA })} aterstall={async () => ({})} nyVersion={async () => ({})} visare={valjVisare(pa(), KARTA_MIME)} />);
    fireEvent.click(await screen.findByText("Versioner"));
    fireEvent.click(await screen.findByRole("button", { name: "Öppna version 1" }));
    expect(await screen.findByText(new RegExp(`${DATA.replace(/[{}"]/g, ".")}`))).toHaveAttribute("data-ritaren");
    expect(document.querySelector("input[type=file]")).toBeNull();
  });
  it("helfönstervyn fyller fönstret med verktygets ritare, med namnet och Stäng", async () => {
    const onStang = vi.fn();
    render(<OpsHtmlVy hamta={async () => blob(DATA)} sokvag="a" namn="provon.karta" onStang={onStang} visare={valjVisare(pa(), KARTA_MIME)} />);
    expect(await screen.findByText(`provon.karta: ${DATA}`)).toHaveAttribute("data-fyll", "true");
    fireEvent.click(screen.getByRole("button", { name: "Stäng" }));
    expect(onStang).toHaveBeenCalled();
  });
  it("helfönstervyn ritar ett vanligt dokument som förut", async () => {
    render(<OpsHtmlVy hamta={async () => blob(ANNAN)} sokvag="a" namn="annan.html" visare={valjVisare(pa(), "text/html")} />);
    await waitFor(() => expect(document.querySelector("iframe")?.getAttribute("srcdoc")).toContain("ett vanligt dokument"));
  });
});

describe("en delad länk frågar samma plats", () => {
  const delning = (extra = {}) => ({ rubrik: "Provön", typ: "dokument", mime: KARTA_MIME, storlek: 20, langd: null, peaks: null, nedladdning: false, url: "https://lagring.test/k1", visaUrl: null, ...extra });
  const svar = (/** @type {string} */ t, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok, status: ok ? 200 : 403, blob: async () => blob(t) })));
  afterEach(() => vi.unstubAllGlobals());
  it("ritar filen, och en gammal HTML-fil, med samma ritare", async () => {
    svar(DATA);
    const { unmount } = render(<OpsDelad delning={delning()} visare={pa()} />);
    expect(await screen.findByText(`Provön: ${DATA}`)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ladda ner/ })).toBeNull();
    unmount();
    svar(GAMMAL);
    render(<OpsDelad delning={delning({ mime: "text/html" })} visare={pa()} />);
    expect(await screen.findByText(`Provön: ${GAMMAL}`)).toBeInTheDocument();
  });
  it("Ladda ner gör filen i stunden när nedladdning är på", async () => {
    svar(DATA);
    render(<OpsDelad delning={delning({ nedladdning: true })} visare={pa()} />);
    await screen.findByText(/Provön: /);
    fireEvent.click(screen.getByRole("button", { name: /Ladda ner/ }));
    await waitFor(() => expect(sparat[0]?.namn).toBe("Provön.html"));
  });
  it("en annan HTML-fil, eller en sida utan visare, ser ut som förut", async () => {
    svar(ANNAN);
    const { unmount } = render(<OpsDelad delning={delning({ mime: "text/html", nedladdning: true })} visare={pa()} />);
    expect(await screen.findByText(/Filen går inte att visa här/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ladda ner/ })).toHaveAttribute("href", "https://lagring.test/k1");
    unmount();
    render(<OpsDelad delning={delning()} />);
    expect(screen.getByText(/Filen går inte att visa här/)).toBeInTheDocument();
  });
  it("borttaget verktyg: raden, och ingen hämtning av filen", async () => {
    svar(DATA);
    render(<OpsDelad delning={delning({ verktygBorttaget: true })} visare={pa()} />);
    expect(screen.getByText(/Filen går inte att visa här längre/)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    expect(Ritaren).not.toHaveBeenCalled();
  });
  it("en adress som gått ut ber om en ny en gång", async () => {
    svar("", false);
    const onNyUrl = vi.fn();
    const { rerender } = render(<OpsDelad delning={delning()} visare={pa()} onNyUrl={onNyUrl} />);
    await waitFor(() => expect(onNyUrl).toHaveBeenCalledTimes(1));
    svar(DATA);
    rerender(<OpsDelad delning={delning({ url: "https://lagring.test/k1?ny" })} visare={pa()} onNyUrl={onNyUrl} />);
    expect(await screen.findByText(`Provön: ${DATA}`)).toBeInTheDocument();
    expect(onNyUrl).toHaveBeenCalledTimes(1);
  });
  it("en fil i en delad lista ritas med samma ritare", async () => {
    svar(DATA);
    render(<OpsDelad delning={{ typ: "lista", rubrik: "Lista", nedladdning: false, ejVisade: 0, poster: [{ id: "a", ...delning() }] }} visare={pa()} />);
    fireEvent.click(await screen.findByText("Provön"));
    expect(await screen.findByText(`Provön: ${DATA}`)).toBeInTheDocument();
  });
});

describe("servern säger bara till när verktyget är borttaget", () => {
  async function tjanst(verktygPa) {
    const kalla = createMemorySource({ memberships: [{ id: medlemskapsId("uid-1", PLATS), userId: "uid-1", groupId: PLATS, roll: "agare", typ: "person", status: "aktiv", namn: "Kim" }], bibliotek: [post()], delningar: [] });
    const lagring = { signeradAdress: async () => "https://lagring.test/k1" };
    const s = createDelningService({ kalla, lagring, samlingar: { delningar: "delningar", bibliotek: "bibliotek" }, klocka: () => tid + 1000, ...(verktygPa ? { verktygPa } : {}) });
    const r = await s.skapa({ uid: "uid-1", groupId: PLATS, postId: "k1", gruppdel: "cps", fildel: "provon", dagar: 7 });
    return s.hamta(r.sokvag.replace(/^\/?g\//, ""));
  }
  it("frågar appen med gruppen och filtypen, och svarar bara när svaret är nej", async () => {
    expect(DELNINGSSVARSFALT).not.toContain("verktygBorttaget");
    expect(DELNINGSSVARSFALT_VALFRIA).toEqual(["verktygBorttaget"]);
    const fraga = vi.fn(async () => false);
    const nej = /** @type {any} */ (await tjanst(fraga));
    expect(fraga).toHaveBeenCalledWith({ groupId: PLATS, mime: KARTA_MIME });
    expect(nej.delning.verktygBorttaget).toBe(true);
    for (const f of [async () => true, undefined]) {
      const ja = /** @type {any} */ (await tjanst(f));
      expect(ja.ok).toBe(true);
      expect(ja.delning).not.toHaveProperty("verktygBorttaget");
    }
  });
});
