/**
 * libheif i webbläsaren, för en HEIC som webbläsaren inte kan läsa själv (Chrome, Firefox). Läses in av `heic.js` med en dynamisk import, och
 * bara därifrån (cllp/ops-framework#572).
 *
 * ══ ⛔ VALET AV BIBLIOTEK ════════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * `libheif-js` 1.23.5 (LGPL-3.0, libheif med libde265 byggda till WebAssembly). Samma avkodare och samma version som lifehub.app redan kör på
 * servern (`heic-decode` i `functions/heic.js`), så att en bild läses likadant oavsett var den omvandlas.
 *
 * ⛔ DET FINNS INGEN HEVC-AVKODARE MED EN TILLÅTANDE LICENS. Varje bibliotek för HEIC i en webbläsare bär libde265 (LGPL-3.0), också de som
 * själva säger MIT (`heic2any` och `@saschazar/wasm-heif` packar in libheif). LGPL är inte GPL: biblioteket får användas av program under
 * annan licens så länge det ligger kvar som en egen, utbytbar del. Det gör det här: paketet installeras oförändrat av appen och hämtas som en
 * egen bit, och ramverket buntar aldrig in det (`EXTERNA` i `scripts/build.mjs`). De som säger MIT är dessutom ounderhållna sedan 2022 och 2023,
 * och en avkodare läser filer som kommer utifrån.
 *
 * ⛔ BYGGET MED WASM INBÄDDAT (`libheif-bundle.mjs`, 717 kB gzip), inte det med en separat `.wasm` (512 kB gzip). Det separata är CommonJS och
 * behöver en adress till `.wasm` som appens bundler ska lösa och som Node i proven inte kan hämta. Skillnaden betalas bara av den som väljer en
 * HEIC i en webbläsare som inte kan läsa den, en gång per sidladdning.
 */
// @ts-expect-error Paketet har typer bara för CommonJS-bygget (`libheif.d.ts`), inte för det inbäddade ESM-bygget. Modulen används som `any` nedan.
import libheifFabrik from "libheif-js/libheif-wasm/libheif-bundle.mjs";

/** @type {any} */
let libheif = null;

/**
 * Startar libheif en gång per sidladdning. Kastar när WebAssembly nekas (en Content-Security-Policy utan `'wasm-unsafe-eval'`), och ett
 * misslyckat försök glöms, så att nästa bild prövar igen.
 * @returns {Promise<any>}
 */
export async function startaLibheif() {
  if (!libheif) {
    try {
      const modul = libheifFabrik();
      await modul.ready;
      libheif = modul;
    } catch (e) {
      libheif = null;
      throw e;
    }
  }
  return libheif;
}

/**
 * Bildpunkterna i HEIC-filens huvudbild, som RGBA. `null` när filen inte gick att avkoda. Kastar bara när libheif inte startar (`startaLibheif`).
 *
 * ⛔ HUVUDBILDEN, INTE DEN FÖRSTA. En HEIC kan bära flera bilder, och den som visas är den behållaren pekar ut som huvudbild (`is_primary`).
 * ⛔ ALLT SOM libheif ALLOKERAT SLÄPPS (`free`, `delete`), också när avkodningen kastar: WebAssembly-minnet krymper aldrig, och det som läcker
 * ligger kvar tills sidan laddas om.
 *
 * @param {Uint8Array} bytes
 * @returns {Promise<{ width: number, height: number, data: Uint8ClampedArray<ArrayBuffer> } | null>}
 */
export async function avkodaHeicMedLibheif(bytes) {
  const lib = await startaLibheif();
  const dekoder = new lib.HeifDecoder();
  /** @type {any[]} */
  let bilder = [];
  try {
    bilder = dekoder.decode(bytes);
    if (!bilder.length) return null;
    const bild = bilder.find((b) => b.is_primary?.()) ?? bilder[0];
    const width = bild.get_width();
    const height = bild.get_height();
    if (!(width > 0 && height > 0)) return null;
    const ut = await new Promise((klar) => bild.display({ data: new Uint8ClampedArray(width * height * 4), width, height }, klar));
    if (!ut?.data) return null;
    return { width, height, data: ut.data };
  } catch {
    return null;
  } finally {
    for (const b of bilder) b.free?.();
    dekoder.decoder?.delete?.();
  }
}
