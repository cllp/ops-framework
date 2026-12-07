/**
 * HEIC och HEIF, iPhonens bildformat: känna igen filen och göra den till en JPEG (cllp/ops-framework#572).
 *
 * ══ ⛔ HÄNDELSEN ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * Ur granskningen av cllp/lifehub.app#745 (2026-11-11): samma sak fanns på tre ställen, och de hade redan börjat skilja sig åt (regel 2).
 * `BibliotekAnteckningsbild` hade en egen `arHeic` som bara godtog tom typ, `readAttachment` avkodade med `createImageBitmap` och en duk, och
 * lifehub.app hade `arHeic`, `avkodaTillJpeg` och `forberedFiler` i `web/src/data/bibliotekFiler.js`, som också godtog `application/octet-stream`
 * med ändelsen. Den här filen är det enda hemmet. Appens kopia tas bort när appen pinnar en version med den.
 *
 * ══ ⛔ WEBBLÄSAREN FÖRST, AVKODAREN SEDAN ════════════════════════════════════════════════════════════════════════════════════
 *
 * Safari läser HEIC själv. Chrome och Firefox gör det inte, och där läses bilden av libheif (`libheif-js`, LGPL-3.0) i `heicavkodare.js`.
 * Webbläsaren prövas först: den skickar inte bilden någonstans, är snabbast och hämtar ingenting.
 *
 * ⛔ AVKODAREN LÄSES IN FÖRST NÄR EN HEIC SOM WEBBLÄSAREN INTE KAN LÄSA FAKTISKT VALTS (`import("./heicavkodare.js")`). Den är cirka 2 MB
 * (717 kB gzip, mätt på 1.23.5) och får aldrig ligga i en startfil. `check:delbarhet` mäter det. Den här filen är liten och får importeras
 * statiskt var som helst.
 *
 * ⛔ BARA EN RIKTIG HEIF-BEHÅLLARE NÅR AVKODAREN (`arHeicBehallare`). En fil som bara heter `.heic` hämtar aldrig 2 MB för att få ett nej.
 *
 * ⛔ CSP: libheif är WebAssembly. En app med en `script-src` i sin Content-Security-Policy behöver `'wasm-unsafe-eval'` där, annars
 * nekar webbläsaren avkodaren. Det blir felet `HEIC_AVKODAREN_SAKNAS`, samma som när modulen inte gick att hämta.
 */
import { blobBytes } from "./blobbytes.js";

/** HEIC och HEIF, enkelbild och sekvens. */
export const HEIC_TYPER = Object.freeze(["image/heic", "image/heif", "image/heic-sequence", "image/heif-sequence"]);

/** Ändelsen avgör när webbläsaren inte säger någon typ. */
const HEIC_ANDELSE = /\.(heic|heif)$/i;

/**
 * Är filen en HEIC eller HEIF? Typen avgör när webbläsaren ger en, annars ändelsen.
 *
 * ⛔ TOM TYP OCH `application/octet-stream` ÄR "VET INTE", inte ett svar. Chrome på Windows och Android ger ofta tom typ för en .heic, och
 * telefonens dela-ark ger `application/octet-stream`. Den gamla kopian i `BibliotekAnteckningsbild` godtog bara tom typ, och appens godtog båda:
 * samma fil var en HEIC i appen och inte i ramverket.
 *
 * @param {{ name?: unknown, type?: unknown } | null | undefined} fil
 * @returns {boolean}
 */
export function arHeic(fil) {
  const typ = String(fil?.type ?? "").toLowerCase();
  if (/** @type {readonly string[]} */ (HEIC_TYPER).includes(typ)) return true;
  if (typ && typ !== "application/octet-stream") return false;
  return HEIC_ANDELSE.test(String(fil?.name ?? ""));
}

/**
 * Är byten en HEIF-behållare? Märket står i byte 8 till 12, efter `ftyp`. Samma märken som `heic-decode` och lifehub.app:s `functions/heic.js`.
 * @param {Uint8Array} b
 * @returns {boolean}
 */
export function arHeicBehallare(b) {
  if (b.length < 12) return false;
  if (String.fromCharCode(b[4], b[5], b[6], b[7]) !== "ftyp") return false;
  const marke = String.fromCharCode(b[8], b[9], b[10], b[11]);
  return ["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(marke);
}

/**
 * Det största antalet bildpunkter en omvandlad bild får. iOS Safari ritar inte en duk över 4096 x 4096 (16,7 miljoner punkter) och ger då en
 * tom fil utan fel. Taket gäller ytan, inte sidan: en iPhonebild i 12 megapixel (4032 x 3024) ryms, en i 48 (8064 x 6048) skalas ned med samma
 * form till 4729 x 3547. Samma tak som lifehub.app:s server (`functions/heic.js`), så att bilden blir densamma oavsett vem som omvandlade den.
 */
export const HEIC_MAX_PUNKTER = 4096 * 4096;

/** Kvaliteten på JPEG:en. Hög, eftersom bilden ska läsas i Biblioteket och inte bara synas som en tumnagel. */
const JPEG_KVALITET = 0.9;

/** Felkoden när avkodaren inte gick att hämta (nätet, eller en app som byggts utan paketet). */
export const HEIC_AVKODAREN_SAKNAS = "heic-avkodaren-saknas";

/**
 * Bilden som en bitmapp, läst av libheif. `null` när filen inte är en HEIF-behållare, inte gick att avkoda, eller när webbläsaren saknar
 * `createImageBitmap`.
 *
 * ⛔ KASTAR BARA NÄR AVKODAREN INTE GICK ATT HÄMTA ELLER STARTA (`HEIC_AVKODAREN_SAKNAS`). Det är ett annat fel än en trasig bild, och det ska sägas som det
 * är: "bilden går inte att läsa" om en bild som går att läsa hade fått personen att spara om en fil som inte var fel (regel 5).
 *
 * @param {Blob} fil
 * @returns {Promise<ImageBitmap | null>}
 */
export async function heicSomBitmapp(fil) {
  if (typeof createImageBitmap !== "function" || typeof ImageData !== "function") return null;
  const bytes = new Uint8Array(await blobBytes(fil));
  if (!arHeicBehallare(bytes)) return null;
  /** @type {typeof import("./heicavkodare.js")} */
  let avkodare;
  try {
    avkodare = await import("./heicavkodare.js");
    await avkodare.startaLibheif();
  } catch (e) {
    throw Object.assign(new Error("Avkodaren för HEIC-bilder gick inte att starta. Kontrollera anslutningen och försök igen.", { cause: e }), { code: HEIC_AVKODAREN_SAKNAS });
  }
  const punkter = await avkodare.avkodaHeicMedLibheif(bytes);
  if (!punkter) return null;
  try {
    return await createImageBitmap(new ImageData(punkter.data, punkter.width, punkter.height));
  } catch {
    return null;
  }
}

/**
 * Bilden som en bitmapp: webbläsarens egen avkodning först, libheif när webbläsaren svarar nej. `null` när ingen av dem kunde.
 * @param {Blob} fil
 * @returns {Promise<ImageBitmap | null>}
 */
async function avkoda(fil) {
  if (typeof createImageBitmap === "function") {
    try {
      // ⛔ ORIENTERINGEN UTTRYCKLIGEN: ett stående foto bär sin vridning i EXIF, och utan `from-image` kan en webbläsare rita det liggande.
      // libheif vrider själv (`irot` och `imir` i behållaren tillämpas när bilden avkodas).
      return await createImageBitmap(fil, { imageOrientation: "from-image" });
    } catch {
      // Webbläsaren kan inte läsa formatet (Chrome, Firefox). Inget fel: avkodaren nedan prövar.
    }
  }
  return heicSomBitmapp(fil);
}

/**
 * En HEIC som JPEG, i full storlek upp till `HEIC_MAX_PUNKTER`. `null` när bilden inte gick att läsa eller inte gick att skriva som JPEG.
 * Kastar bara när avkodaren inte gick att hämta (`HEIC_AVKODAREN_SAKNAS`).
 *
 * ⛔ DUKEN OCH BITMAPPEN SLÄPPS DIREKT, också när något gick fel. En duk på 16 miljoner punkter håller 64 MB tills den skräpsamlas, och iOS räknar
 * alla dukar mot samma tak: tio bilder i rad hade gett tomma filer från den sjätte.
 *
 * @param {Blob} fil
 * @param {{ kvalitet?: number }} [val] JPEG-kvaliteten, 0 till 1 (förval 0,9).
 * @returns {Promise<Blob | null>}
 */
export async function heicTillJpeg(fil, { kvalitet = JPEG_KVALITET } = {}) {
  const bild = await avkoda(fil);
  if (!bild) return null;
  /** @type {HTMLCanvasElement | null} */
  let duk = null;
  try {
    const skala = Math.min(1, Math.sqrt(HEIC_MAX_PUNKTER / Math.max(1, bild.width * bild.height)));
    const bredd = Math.max(1, Math.floor(bild.width * skala));
    const hojd = Math.max(1, Math.floor(bild.height * skala));
    duk = document.createElement("canvas");
    duk.width = bredd;
    duk.height = hojd;
    const pensel = duk.getContext("2d");
    if (!pensel) return null;
    pensel.drawImage(bild, 0, 0, bredd, hojd);
    const ritad = duk;
    const blob = await new Promise((klar) => ritad.toBlob((b) => klar(b), "image/jpeg", kvalitet));
    // ⛔ EN TOM FIL ELLER FEL TYP ÄR ETT NEJ, INTE EN BILD. En duk som är för stor ger en tom fil utan fel, och en webbläsare som inte kan skriva
    // JPEG ger PNG. Båda hade laddats upp som en bild som inte visar något, eller som en JPEG som inte är det.
    return blob instanceof Blob && blob.size > 0 && blob.type === "image/jpeg" ? blob : null;
  } finally {
    bild.close?.();
    if (duk) {
      duk.width = 0;
      duk.height = 0;
    }
  }
}
