import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IworkForhandsvisning } from "../components/IworkForhandsvisning.jsx";
import { OpsBibliotek, kortTyp } from "../components/OpsBibliotek.jsx";
import { byggPost } from "../lib/bibliotek.js";
import { NUMBERS_MIME, PAGES_MIME } from "../lib/iworkfil.js";
import { zipAv } from "./hjalp/officezip.js";

/*
 * Pages, Numbers och Keynote i Biblioteket (cllp/lifehub.app#884 punkt 3). Röda före 0.298.0: en iWork-fil nekades ("Formatet ... går inte att lägga in"), och en som
 * ändå låg där visade bara filnamnet och Ladda ned. ⛔ SYNTETISKA ARKIV, byggda av provet.
 *
 * Mutationer: utan `iworkfilSort` i detaljen syns bara filnamnet (provet genom `OpsBibliotek` blir rött). Med ändelsen kapad vid sex tecken (`filandelse`) blir
 * typen "VND.APPLE.NUMBERS" och provet om etiketten rött.
 */

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00]);
const PDF = new TextEncoder().encode("%PDF-1.3\n%%EOF\n");
const tid = 1_700_000_000_000;
const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const JAG = { uid: "uid-1", roll: "medlem" };
const post = (/** @type {string} */ namn, /** @type {string} */ mime) => ({ ...byggPost({ groupId: "cps-ab", typ: "fil", rubrik: "Budget", fil: { sokvag: `g/a/${namn}`, namn, mime, byte: 100, klar: true }, skapadAv: skapare, skapad: tid, andrad: tid }), id: "f1" });

const { createObjectURL } = URL;
const forraBitmap = globalThis.createImageBitmap;
const forraDuk = HTMLCanvasElement.prototype.getContext;
/** @type {string[]} */
let skapade = [];
/** @type {{ typ: string, close: ReturnType<typeof vi.fn> }[]} */
let bitmappar = [];
/** @type {unknown[]} */
let ritade = [];
beforeEach(() => {
  skapade = [];
  bitmappar = [];
  ritade = [];
  // ⛔ INGEN ADRESS (vakten i htmldokument-helfonster.test.jsx): en adress som ändå skapas räknas här, och provet kräver noll.
  URL.createObjectURL = vi.fn((/** @type {Blob} */ b) => {
    const a = `blob:prov/${skapade.length}/${b.type}`;
    skapade.push(a);
    return a;
  });
  // jsdom saknar createImageBitmap och en duk som ritar. Provet räknar bitmapparna, så att en som aldrig släpps syns.
  // @ts-ignore: en enkel ersättare med de fält komponenten läser.
  globalThis.createImageBitmap = vi.fn(async (/** @type {Blob} */ b) => {
    const bm = { typ: b.type, width: 40, height: 30, close: vi.fn() };
    bitmappar.push(bm);
    return bm;
  });
  // @ts-ignore
  HTMLCanvasElement.prototype.getContext = function () {
    return { drawImage: (/** @type {unknown} */ bm) => ritade.push(bm) };
  };
});
afterEach(() => {
  URL.createObjectURL = createObjectURL;
  globalThis.createImageBitmap = forraBitmap;
  HTMLCanvasElement.prototype.getContext = forraDuk;
});

describe("⛔ iWork-dokument i Biblioteket (#884 punkt 3)", () => {
  it("typen i listan är ändelsen, också för .numbers som har sju tecken", () => {
    expect(kortTyp({ typ: "fil", fil: { namn: "Budget.numbers", mime: NUMBERS_MIME } })).toBe("NUMBERS");
    expect(kortTyp({ typ: "fil", fil: { namn: "Brev.pages", mime: PAGES_MIME } })).toBe("PAGES");
    expect(kortTyp({ typ: "fil", fil: { namn: "Årsmöte.key", mime: "application/vnd.apple.keynote" } })).toBe("KEY");
  });

  it("en Numbers-fil i detaljen visar bilden programmet sparade på en duk, utan blob-adress, med Ladda ned under, och bitmappen släpps när detaljen stängs", async () => {
    const p = post("Budget.numbers", NUMBERS_MIME);
    const { container, unmount } = render(<OpsBibliotek poster={[p]} vald={p} jag={JAG} onOppna={() => {}} onStang={() => {}} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" filUrl={() => "https://lagring.example/x"} hamtaFil={vi.fn(async () => new Blob([zipAv({ "Index/Document.iwa": new Uint8Array([0, 1]), "preview.jpg": JPEG })]))} />);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-iwork=bild]")).not.toBeNull(), { timeout: 3000 });
    const bild = screen.getByRole("img", { name: "Förhandsvisning av Budget" });
    expect(bild.tagName).toBe("CANVAS");
    expect(bitmappar.map((b) => b.typ)).toEqual(["image/jpeg"]);
    expect(ritade).toEqual([bitmappar[0]]);
    expect(bild.getAttribute("width")).toBe("40");
    expect(skapade).toEqual([]);
    expect(screen.getByText("Bilden Numbers sparade i dokumentet. Den visar början, ladda ned dokumentet för att se allt.")).toBeInTheDocument();
    expect(container.querySelector("[data-bibliotek-fil]")?.textContent).toMatch(/Ladda ned/);
    unmount();
    expect(bitmappar[0].close).toHaveBeenCalledTimes(1);
  });

  it("en inbäddad PDF ritas i PDF-vyn, utan egen Ladda ned", async () => {
    const { container } = render(<IworkForhandsvisning hamta={async () => new Blob([zipAv({ "QuickLook/Preview.pdf": PDF, "QuickLook/Thumbnail.jpg": JPEG })])} sokvag="g/a/Brev.pages" namn="Brev" sort="pages" />);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-iwork=pdf]")).not.toBeNull(), { timeout: 3000 });
    expect(container.querySelector("[data-pdf-ladda-ned]")).toBeNull();
    expect(skapade).toEqual([]);
  });

  it("utan förhandsvisning, med en fil som inte är ett arkiv och med ett fel från hämtningen sägs det", async () => {
    const a = render(<IworkForhandsvisning hamta={async () => new Blob([zipAv({ "Index/Document.iwa": new Uint8Array([0]) })])} sokvag="a" namn="Brev" sort="pages" />);
    expect(await screen.findByText("Dokumentet har ingen förhandsvisning sparad. Ladda ned det och öppna det i Pages.")).toBeInTheDocument();
    a.unmount();
    const b = render(<IworkForhandsvisning hamta={async () => new Blob(["inte ett arkiv, bara en text som är lång nog att läsas"])} sokvag="b" namn="Tal" sort="keynote" />);
    expect(await screen.findByText("Filen går inte att läsa som ett Keynote-dokument. Ladda ned den.")).toBeInTheDocument();
    b.unmount();
    render(<IworkForhandsvisning hamta={async () => { throw new Error("nät"); }} sokvag="c" namn="c" sort="numbers" />);
    expect((await screen.findByRole("alert")).textContent).toMatch(/^Dokumentet gick inte att visa\./);
  });
});
