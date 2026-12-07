import { arSystemfil, lasZippost, tolkaZip } from "./zipfil.js";

export { KEYNOTE_MIME, NUMBERS_MIME, PAGES_MIME } from "./filtyper.js";

/**
 * Förhandsvisningen som Pages, Numbers och Keynote själva sparar i dokumentet (cllp/lifehub.app#884 punkt 3).
 *
 * ══ ⛔ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-18, "Kör alla i ett svep", med punkten "Apple-dokument (`.pages`, `.numbers`, `.key`): förhandsvisning via den inbäddade PDF:en eller miniatyren i paketet,
 * och nedladdning annars". Ett iWork-dokument är ett zip-arkiv. Innehållet står sedan iWork 2013 i Apples binära IWA-format (protobuf packat med Snappy), som saknar
 * offentlig beskrivning och inte går att läsa i webbläsaren utan ett tungt bibliotek. Men programmen lägger själva en bild av dokumentet i arkivet, och det är den som visas.
 *
 * ══ VAD SOM LETAS EFTER, I DEN HÄR ORDNINGEN ════════════════════════════════════════════════════════════════════
 *
 *   QuickLook/Preview.pdf     iWork '09, när dokumentet sparades med förhandsvisning: hela dokumentet som PDF.
 *   preview.jpg               iWork 2013 och senare: första sidan, bladet eller bilden i full storlek.
 *   preview-web.jpg           samma, mindre.
 *   QuickLook/Thumbnail.jpg   iWork '09: en miniatyr av första sidan.
 *
 * Ett dokument som en Mac har packat som mapp (ett "paket", när det laddas upp som zip) har allt under en mapp med dokumentets namn, och den mappen räknas bort.
 * macOS systemfiler (`__MACOSX/`) räknas aldrig.
 *
 * ══ ⛔ SÄKERHET ════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * - **Bara en post packas upp**, i minnet, med taket `IWORK_FORHANDS_BYTE` hållet under uppackningen (`lasZippost`). En post som växer förbi taket (en zip-bomb) används inte.
 * - **Innehållet prövas, inte namnet.** En PDF ska börja med `%PDF-`, en JPEG med FF D8 FF och en PNG med sin signatur. En post med fel innehåll hoppas över, och nästa prövas.
 *   Typen den visas med kommer ur innehållet, så en fil som heter `preview.jpg` men är något annat ritas aldrig.
 * - **Inget körs och inget hämtas.** Resten av arkivet rörs inte.
 *
 * ⛔ REN LOGIK UTAN BEROENDEN, som `lib/officefil.js`, så att samma läsning går att köra i Node.
 */

/** Så mycket packas förhandsvisningen upp. Samma som Bibliotekets tak för en fil, så att en riktig förhandsvisning aldrig når det. */
export const IWORK_FORHANDS_BYTE = 25 * 1024 * 1024;

/** Posterna som prövas, i ordning, med vilken sort de ska vara. */
export const IWORK_FORHANDS_POSTER = Object.freeze([
  Object.freeze({ namn: "QuickLook/Preview.pdf", sort: /** @type {const} */ ("pdf") }),
  Object.freeze({ namn: "preview.jpg", sort: /** @type {const} */ ("bild") }),
  Object.freeze({ namn: "preview-web.jpg", sort: /** @type {const} */ ("bild") }),
  Object.freeze({ namn: "QuickLook/Thumbnail.jpg", sort: /** @type {const} */ ("bild") }),
]);

/**
 * Typen innehållet har, ur de första byten, eller `null`.
 * @param {Uint8Array} b
 * @returns {"application/pdf" | "image/jpeg" | "image/png" | null}
 */
function typUrInnehall(b) {
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return "application/pdf";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  return null;
}

/**
 * Namnet utan paketets mapp: `Budget.numbers/preview.jpg` blir `preview.jpg`. Ett namn utan mapp, eller vars första mapp inte heter som ett iWork-dokument (`QuickLook/`), står kvar.
 * @param {string} namn
 */
function iPaketet(namn) {
  const delar = namn.split("/");
  return delar.length > 1 && /\.(pages|numbers|key)$/i.test(delar[0]) ? delar.slice(1).join("/") : namn;
}

/**
 * Förhandsvisningen i ett iWork-dokument, eller ett nej med skälet.
 *
 * - `{ ok: true, sort: "pdf" | "bild", mime, data, kalla }`: `mime` är innehållets typ (`application/pdf`, `image/jpeg` eller `image/png`), `kalla` postens namn i arkivet.
 * - `{ ok: false, skal }`: `inte-zip` (filen är inget zip-arkiv, till exempel ett äldre iWork-format eller fel ändelse), `trasig` (arkivet går inte att läsa), eller
 *   `ingen` (arkivet saknar en förhandsvisning som går att visa, till exempel när dokumentet har lösenord eller sparades utan förhandsvisning).
 *
 * @param {Uint8Array} bytes Hela dokumentet.
 * @returns {Promise<{ ok: true, sort: "pdf" | "bild", mime: "application/pdf" | "image/jpeg" | "image/png", data: Uint8Array, kalla: string } | { ok: false, skal: "inte-zip" | "trasig" | "ingen" }>}
 */
export async function iworkForhandsvisning(bytes) {
  const t = tolkaZip(bytes);
  if (!t.ok) return { ok: false, skal: t.skal };
  const poster = t.zip.poster.filter((p) => !p.katalog && !arSystemfil(p.namn));
  for (const mal of IWORK_FORHANDS_POSTER) {
    const post = poster.find((p) => iPaketet(p.namn) === mal.namn);
    if (!post) continue;
    const las = await lasZippost(bytes, post, IWORK_FORHANDS_BYTE);
    if (!las.ok || las.avkortad) continue;
    const mime = typUrInnehall(las.data);
    if (!mime || (mal.sort === "pdf") !== (mime === "application/pdf")) continue;
    return { ok: true, sort: mal.sort, mime, data: las.data, kalla: post.namn };
  }
  return { ok: false, skal: "ingen" };
}
