import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HEIC_AVKODAREN_SAKNAS, HEIC_MAX_PUNKTER, arHeic, arHeicBehallare, heicTillJpeg } from "../lib/heic.js";
import { avkodaHeicMedLibheif } from "../lib/heicavkodare.js";
import { readAttachment } from "../lib/file.js";

/*
 * En HEIC-avkodning i ramverket (cllp/ops-framework#572).
 *
 * ⛔ `liten.heic` ÄR EN RIKTIG HEIC (544 byte, 64 x 48, `ftyp heic`, HEVC kodad med x265 via libheif): vänstra halvan röd (230, 30, 30), högra
 * blå (30, 30, 230). Gjord med pillow-heif 0.18.0: `Image.new("RGB", (64, 48))`, punkterna satta per halva, `save(..., format="HEIF", quality=95)`.
 * Färgerna gör att provet ser att libheif verkligen avkodade bilden, inte bara att något kom tillbaka.
 *
 * ⛔ jsdom HAR VARKEN `createImageBitmap`, `ImageData` ELLER EN DUK SOM RITAR. De härmas här som Chrome beter sig: webbläsaren nekar en HEIC
 * (`createImageBitmap(blob)` kastar) och tar emot bildpunkterna (`createImageBitmap(imageData)`). libheif körs på riktigt.
 */

const LITEN = new Uint8Array(fs.readFileSync(path.join(__dirname, "__fixturer__", "liten.heic")));

/** @param {Uint8Array} b @param {string} namn @param {string} typ */
const fil = (b, namn, typ) => new File([b], namn, { type: typ });

/** @type {{ duk: any, toBlob: Blob | null, ritade: any[], bitmappar: any[], bildpunkter: any[], webblasarenKan: boolean, storlek: { width: number, height: number } }} */
let lage;

class FalskImageData {
  /** @param {Uint8ClampedArray} data @param {number} width @param {number} height */
  constructor(data, width, height) {
    this.data = data;
    this.width = width;
    this.height = height;
    lage.bildpunkter.push(this);
  }
}

beforeEach(() => {
  lage = { duk: null, toBlob: new Blob(["jpeg"], { type: "image/jpeg" }), ritade: [], bitmappar: [], bildpunkter: [], webblasarenKan: false, storlek: { width: 64, height: 48 } };
  const bitmapp = (/** @type {number} */ width, /** @type {number} */ height) => {
    const b = { width, height, close: vi.fn() };
    lage.bitmappar.push(b);
    return b;
  };
  vi.stubGlobal("ImageData", FalskImageData);
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async (/** @type {any} */ kalla) => {
      if (kalla instanceof FalskImageData) return bitmapp(kalla.width, kalla.height);
      // Chrome och Firefox: formatet går inte att avkoda. Safari: det går.
      if (!lage.webblasarenKan) throw new DOMException("The source image could not be decoded.", "InvalidStateError");
      return bitmapp(lage.storlek.width, lage.storlek.height);
    }),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(/** @this {any} */ function () {
    lage.duk = this;
    return /** @type {any} */ ({ drawImage: (/** @type {any[]} */ ...a) => lage.ritade.push(a) });
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (/** @type {any} */ klar) {
    klar(lage.toBlob);
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(() => "data:image/jpeg;base64,AAAA");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("arHeic", () => {
  it("känner igen typen, och ändelsen bara när typen är tom eller application/octet-stream", () => {
    expect(arHeic({ name: "IMG_1.jpg", type: "image/heic" })).toBe(true);
    expect(arHeic({ name: "x", type: "image/HEIF" })).toBe(true);
    expect(arHeic({ name: "x", type: "image/heic-sequence" })).toBe(true);
    expect(arHeic({ name: "IMG_1.HEIC", type: "" })).toBe(true);
    // ⛔ Telefonens dela-ark ger `application/octet-stream`. Den gamla kopian i `BibliotekAnteckningsbild` nekade den, appens tog den.
    expect(arHeic({ name: "IMG_1.heic", type: "application/octet-stream" })).toBe(true);
    expect(arHeic({ name: "IMG_1.heic", type: "image/jpeg" })).toBe(false);
    expect(arHeic({ name: "IMG_1.jpg", type: "" })).toBe(false);
    expect(arHeic(null)).toBe(false);
  });

  it("släpper bara en HEIF-behållare till avkodaren", () => {
    expect(arHeicBehallare(LITEN)).toBe(true);
    expect(arHeicBehallare(new TextEncoder().encode("x".repeat(40)))).toBe(false);
    expect(arHeicBehallare(new Uint8Array(8))).toBe(false);
  });
});

describe("libheif läser en riktig HEIC", () => {
  it("ger huvudbilden i rätt storlek och färg", async () => {
    const bild = await avkodaHeicMedLibheif(LITEN);
    expect(bild).not.toBeNull();
    const { width, height, data } = /** @type {NonNullable<typeof bild>} */ (bild);
    expect([width, height]).toEqual([64, 48]);
    const punkt = (/** @type {number} */ x, /** @type {number} */ y) => Array.from(data.slice((y * width + x) * 4, (y * width + x) * 4 + 4));
    const nara = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.every((v, i) => Math.abs(v - b[i]) <= 8);
    expect(nara(punkt(8, 24), [230, 30, 30, 255])).toBe(true);
    expect(nara(punkt(56, 24), [30, 30, 230, 255])).toBe(true);
  });

  it("svarar null, inte ett kast, för byte som inte är en bild", async () => {
    expect(await avkodaHeicMedLibheif(new TextEncoder().encode("x".repeat(64)))).toBeNull();
  });
});

describe("heicTillJpeg", () => {
  it("omvandlar en HEIC som webbläsaren inte kan läsa, med libheif", async () => {
    const jpeg = await heicTillJpeg(fil(LITEN, "IMG_1.HEIC", ""));
    expect(jpeg?.type).toBe("image/jpeg");
    // Bildpunkterna kom från libheif: 64 x 48, röd till vänster.
    expect(lage.bildpunkter).toHaveLength(1);
    expect([lage.bildpunkter[0].width, lage.bildpunkter[0].height]).toEqual([64, 48]);
    expect(lage.bildpunkter[0].data[(24 * 64 + 8) * 4]).toBeGreaterThan(200);
    expect(lage.ritade[0].slice(1)).toEqual([0, 0, 64, 48]);
  });

  it("använder webbläsarens egen avkodning när den finns (Safari), och hämtar då inte libheif", async () => {
    lage.webblasarenKan = true;
    const jpeg = await heicTillJpeg(fil(LITEN, "IMG_1.heic", "image/heic"));
    expect(jpeg?.type).toBe("image/jpeg");
    expect(lage.bildpunkter).toHaveLength(0);
    expect(globalThis.createImageBitmap).toHaveBeenCalledWith(expect.any(Blob), { imageOrientation: "from-image" });
  });

  it("skalar ned en bild över taket till högst 4096 x 4096 bildpunkter, med samma form", async () => {
    // En iPhonebild i 48 megapixel. Utan taket blir duken 8064 x 6048, och iOS Safari ger då en tom fil utan fel.
    lage.webblasarenKan = true;
    lage.storlek = { width: 8064, height: 6048 };
    const ritad = [0, 0];
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(/** @this {any} */ function (/** @type {any} */ klar) {
      ritad[0] = this.width;
      ritad[1] = this.height;
      klar(lage.toBlob);
    });
    expect(await heicTillJpeg(fil(LITEN, "stor.heic", "image/heic"))).not.toBeNull();
    expect(ritad).toEqual([4729, 3547]);
    expect(ritad[0] * ritad[1]).toBeLessThanOrEqual(HEIC_MAX_PUNKTER);
  });

  it("svarar null för en tom fil eller en som inte är JPEG, inte en bild som inte visar något", async () => {
    lage.toBlob = new Blob([], { type: "image/jpeg" });
    expect(await heicTillJpeg(fil(LITEN, "a.heic", "image/heic"))).toBeNull();
    lage.toBlob = new Blob(["png"], { type: "image/png" });
    expect(await heicTillJpeg(fil(LITEN, "a.heic", "image/heic"))).toBeNull();
    lage.toBlob = null;
    expect(await heicTillJpeg(fil(LITEN, "a.heic", "image/heic"))).toBeNull();
  });

  it("släpper bitmappen och duken, också när omvandlingen gav ett nej", async () => {
    lage.toBlob = new Blob([], { type: "image/jpeg" });
    expect(await heicTillJpeg(fil(LITEN, "a.heic", "image/heic"))).toBeNull();
    expect(lage.bitmappar).toHaveLength(1);
    expect(lage.bitmappar[0].close).toHaveBeenCalledTimes(1);
    expect([lage.duk.width, lage.duk.height]).toEqual([0, 0]);
  });

  it("hämtar aldrig avkodaren för en fil som bara heter .heic", async () => {
    const startad = vi.fn(() => Promise.resolve({}));
    vi.resetModules();
    vi.doMock("../lib/heicavkodare.js", () => ({ startaLibheif: startad, avkodaHeicMedLibheif: () => Promise.resolve(null) }));
    try {
      const { heicTillJpeg: omvandla } = await import("../lib/heic.js");
      expect(await omvandla(fil(new TextEncoder().encode("x".repeat(64)), "IMG_1.heic", ""))).toBeNull();
      expect(startad).not.toHaveBeenCalled();
      // Golv: samma väg med en riktig HEIC startar avkodaren, så att "inte anropad" inte är sant av fel skäl.
      await omvandla(fil(LITEN, "IMG_1.heic", ""));
      expect(startad).toHaveBeenCalledTimes(1);
    } finally {
      vi.doUnmock("../lib/heicavkodare.js");
      vi.resetModules();
    }
  });

  it("säger att avkodaren inte gick att starta, inte att bilden är trasig", async () => {
    vi.resetModules();
    vi.doMock("../lib/heicavkodare.js", () => ({
      startaLibheif: () => Promise.reject(new Error("CompileError: WebAssembly.instantiate(): Refused to compile")),
      avkodaHeicMedLibheif: () => Promise.resolve(null),
    }));
    try {
      const { heicTillJpeg: omvandla } = await import("../lib/heic.js");
      await expect(omvandla(fil(LITEN, "IMG_1.heic", ""))).rejects.toMatchObject({ code: HEIC_AVKODAREN_SAKNAS });
    } finally {
      vi.doUnmock("../lib/heicavkodare.js");
      vi.resetModules();
    }
  });
});

describe("readAttachment med en HEIC (chatten, kommentarerna, bilden i en anteckning)", () => {
  it("gör en HEIC utan typ till en JPEG i en webbläsare som inte kan läsa formatet", async () => {
    // Förut: ingen krympning alls för en fil utan bildtyp, och "Filtypen är okänd" när bara JPEG togs emot.
    const bilaga = await readAttachment(fil(LITEN, "IMG_1.HEIC", ""), { maxChars: 1_000_000, typer: ["image/jpeg"] });
    expect(bilaga).toMatchObject({ typ: "image/jpeg", namn: "IMG_1.HEIC", bredd: 64, hojd: 48 });
    expect(lage.bildpunkter).toHaveLength(1);
    expect(lage.bitmappar[0].close).toHaveBeenCalled();
  });

  it("gör en HEIC med sin typ till en JPEG i Chrome, i stället för att bifoga en fil bara Safari kan visa", async () => {
    const bilaga = await readAttachment(fil(LITEN, "IMG_2.heic", "image/heic"), { maxChars: 1_000_000 });
    expect(bilaga.typ).toBe("image/jpeg");
  });
});
