import { describe, expect, it } from "vitest";
import { FILMIME, byggPost, filContentTypeMonster, filInmatningsfel, filMimeMonster, iworkfilSort, mimeForFil, mimeUrFilnamn, normaliseraMime } from "../lib/bibliotek.js";
import { IWORK_FORHANDS_BYTE, KEYNOTE_MIME, NUMBERS_MIME, PAGES_MIME, iworkForhandsvisning } from "../lib/iworkfil.js";
import { zipAv } from "./hjalp/officezip.js";

/**
 * Apples iWork i Biblioteket (cllp/lifehub.app#884 punkt 3, CP 2026-11-18: "Apple-dokument (`.pages`, `.numbers`, `.key`): förhandsvisning via den inbäddade PDF:en eller
 * miniatyren i paketet, och nedladdning annars"). Syntetiska arkiv, inga riktiga dokument i repot. Mutationer som ska ge rött: utan typerna i `FILMIME` nekas filen,
 * utan ändelserna i `mimeUrFilnamn` får en fil utan typ ingen, utan innehållsprovet visas en post med fel innehåll, och med fel ordning vinner miniatyren över PDF:en.
 */

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 1, 2, 3]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const PDF = new TextEncoder().encode("%PDF-1.3\n%åäö\n1 0 obj << >> endobj\n%%EOF\n");
const IWA = new Uint8Array([0x00, 0x2a, 0x00, 0x00, 0x08, 0x01]);
const KIM = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const tid = 1_700_000_000_000;

describe("iWork tas emot", () => {
  it("⛔ Pages, Numbers och Keynote blir en filpost, och båda reglerna släpper in samma tre typer", () => {
    for (const [mime, namn] of [[PAGES_MIME, "Brev.pages"], [NUMBERS_MIME, "Budget.numbers"], [KEYNOTE_MIME, "Årsmöte.key"]]) {
      expect(FILMIME, mime).toContain(mime);
      expect(filInmatningsfel({ namn, mime, byte: 2048 }), mime).toBeNull();
      const post = byggPost({ groupId: "cps-ab", typ: "fil", rubrik: namn, fil: { sokvag: `grupper/cps-ab/bibliotek/p1/${namn}`, namn, mime, byte: 2048, klar: true }, skapadAv: KIM, skapad: tid, andrad: tid });
      expect(post.fil.mime, mime).toBe(mime);
      expect(new RegExp(filMimeMonster()).test(mime), mime).toBe(true);
      expect(new RegExp(filContentTypeMonster()).test(mime), mime).toBe(true);
    }
  });

  it("⛔ ändelsen ger typen när webbläsaren säger ingenting eller octet-stream, och Macens namn blir de registrerade", () => {
    expect(mimeUrFilnamn("Brev.PAGES")).toBe(PAGES_MIME);
    expect(mimeUrFilnamn("Budget.numbers")).toBe(NUMBERS_MIME);
    expect(mimeUrFilnamn("Årsmöte.key")).toBe(KEYNOTE_MIME);
    expect(mimeForFil("Brev.pages", "")).toBe(PAGES_MIME);
    expect(mimeForFil("Budget.numbers", "application/octet-stream")).toBe(NUMBERS_MIME);
    expect(normaliseraMime("application/x-iwork-pages-sffpages")).toBe(PAGES_MIME);
    expect(normaliseraMime("application/x-iwork-numbers-sffnumbers")).toBe(NUMBERS_MIME);
    expect(mimeForFil("Årsmöte.key", "application/x-iwork-keynote-sffkey")).toBe(KEYNOTE_MIME);
  });

  it("iworkfilSort känner typen och ändelsen, och inget annat", () => {
    expect(iworkfilSort({ fil: { mime: PAGES_MIME } })).toBe("pages");
    expect(iworkfilSort({ fil: { namn: "Budget.numbers", mime: "" } })).toBe("numbers");
    expect(iworkfilSort({ fil: { namn: "x", mime: "application/x-iwork-keynote-sffkey" } })).toBe("keynote");
    expect(iworkfilSort({ fil: { namn: "a.zip", mime: "application/zip" } })).toBeNull();
    expect(iworkfilSort({ fil: { namn: "a.docx", mime: "" } })).toBeNull();
  });
});

describe("⛔ förhandsvisningen ur paketet", () => {
  it("iWork 2013 och senare: preview.jpg, innehållet läses inte", async () => {
    const f = await iworkForhandsvisning(zipAv({ "Index/Document.iwa": IWA, "preview-micro.jpg": JPEG, "preview.jpg": JPEG, "Metadata/Properties.plist": "x" }));
    expect(f).toMatchObject({ ok: true, sort: "bild", mime: "image/jpeg", kalla: "preview.jpg" });
    expect(f.ok && [...f.data]).toEqual([...JPEG]);
  });

  it("iWork '09: den inbäddade PDF:en vinner över miniatyren, och en lagrad post läses också", async () => {
    const f = await iworkForhandsvisning(zipAv({ "index.xml.gz": IWA, "QuickLook/Thumbnail.jpg": JPEG, "QuickLook/Preview.pdf": PDF }, { lagrad: true }));
    expect(f).toMatchObject({ ok: true, sort: "pdf", mime: "application/pdf", kalla: "QuickLook/Preview.pdf" });
    const bara = await iworkForhandsvisning(zipAv({ "index.apxl.gz": IWA, "QuickLook/Thumbnail.jpg": PNG }));
    expect(bara).toMatchObject({ ok: true, sort: "bild", mime: "image/png", kalla: "QuickLook/Thumbnail.jpg" });
  });

  it("ett paket som laddats upp med sin mapp hittas, och macOS systemfiler räknas inte", async () => {
    const f = await iworkForhandsvisning(zipAv({ "__MACOSX/Budget.numbers/._preview.jpg": JPEG, "Budget.numbers/Index/Tables/Tile.iwa": IWA, "Budget.numbers/preview.jpg": JPEG }));
    expect(f).toMatchObject({ ok: true, kalla: "Budget.numbers/preview.jpg" });
    const fel = await iworkForhandsvisning(zipAv({ "Annat/preview.jpg": JPEG }));
    expect(fel).toEqual({ ok: false, skal: "ingen" });
  });

  it("⛔ innehållet avgör, inte namnet: en preview.jpg som är något annat hoppas över, och nästa prövas", async () => {
    const f = await iworkForhandsvisning(zipAv({ "preview.jpg": "<script>alert(1)</script>", "preview-web.jpg": JPEG }));
    expect(f).toMatchObject({ ok: true, kalla: "preview-web.jpg", mime: "image/jpeg" });
    const pdfSomBild = await iworkForhandsvisning(zipAv({ "QuickLook/Preview.pdf": JPEG }));
    expect(pdfSomBild).toEqual({ ok: false, skal: "ingen" });
  });

  it("utan förhandsvisning, med en fil som inte är ett arkiv, och med ett trasigt arkiv sägs varför", async () => {
    expect(await iworkForhandsvisning(zipAv({ "Index/Document.iwa": IWA }))).toEqual({ ok: false, skal: "ingen" });
    expect(await iworkForhandsvisning(new TextEncoder().encode("det här är ingen zip, bara text som är lång nog"))).toEqual({ ok: false, skal: "inte-zip" });
    const zip = zipAv({ "preview.jpg": JPEG });
    const trasig = zip.slice();
    // Katalogens början pekar förbi filen.
    trasig[trasig.length - 6] = 0xff;
    expect(await iworkForhandsvisning(trasig)).toEqual({ ok: false, skal: "trasig" });
  });

  it("⛔ en förhandsvisning som växer förbi taket uppackad (en zip-bomb) används inte, och nästa prövas", async () => {
    const bomb = new Uint8Array(IWORK_FORHANDS_BYTE + 1);
    bomb.set(JPEG);
    const f = await iworkForhandsvisning(zipAv({ "preview.jpg": bomb, "preview-web.jpg": JPEG }));
    expect(f).toMatchObject({ ok: true, kalla: "preview-web.jpg" });
  });
});
