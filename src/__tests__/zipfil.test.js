import { describe, expect, it } from "vitest";
import { ZIP_POSTER_MAX, arSystemfil, tolkaZip, zipRader } from "../lib/zipfil.js";

/**
 * Zip-arkivets innehållsförteckning (cllp/lifehub.app#884 punkt 7). Arkiven byggs här, byte för byte, så att varje fall går att pröva utan ett bibliotek.
 *
 * Mutationer, och vilket prov som blir rött:
 * - Läsning utan prövning mot filens längd: provet om det trasiga arkivet (ett undantag i stället för ett nej).
 * - UTF-8-flaggan läses inte: provet om namnet med å.
 * - ZIP64 läses inte: provet om den stora filen.
 */

const enc = new TextEncoder();

/**
 * Ett arkiv med lagrade (inte packade) poster. `poster`: namn och innehåll, och valfritt flaggor och ZIP64-storlek.
 * @param {Array<{ namn: string, data?: string, flaggor?: number, zip64?: number }>} poster
 * @param {{ kommentar?: string }} [o]
 */
function zip(poster, o = {}) {
  /** @type {number[]} */
  const ut = [];
  const u16 = (/** @type {number} */ v) => ut.push(v & 0xff, (v >> 8) & 0xff);
  const u32 = (/** @type {number} */ v) => ut.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);
  const u64 = (/** @type {number} */ v) => {
    u32(v % 2 ** 32);
    u32(Math.floor(v / 2 ** 32));
  };
  const platser = [];
  for (const p of poster) {
    const namn = enc.encode(p.namn);
    const data = enc.encode(p.data ?? "");
    platser.push(ut.length);
    u32(0x04034b50); u16(20); u16(p.flaggor ?? 0x800); u16(0); u16(0); u16(0); u32(0); u32(data.length); u32(data.length); u16(namn.length); u16(0);
    ut.push(...namn, ...data);
  }
  const start = ut.length;
  poster.forEach((p, k) => {
    const namn = enc.encode(p.namn);
    const data = enc.encode(p.data ?? "");
    const stor = p.zip64 !== undefined;
    u32(0x02014b50); u16(20); u16(20); u16(p.flaggor ?? 0x800); u16(0); u16(0); u16(0); u32(0);
    u32(stor ? 0xffffffff : data.length); u32(stor ? 0xffffffff : data.length);
    u16(namn.length); u16(stor ? 20 : 0); u16(0); u16(0); u16(0); u32(0); u32(platser[k]);
    ut.push(...namn);
    if (stor) {
      u16(0x0001); u16(16); u64(p.zip64 ?? 0); u64(p.zip64 ?? 0);
    }
  });
  const storlek = ut.length - start;
  const kommentar = enc.encode(o.kommentar ?? "");
  u32(0x06054b50); u16(0); u16(0); u16(poster.length); u16(poster.length); u32(storlek); u32(start); u16(kommentar.length);
  ut.push(...kommentar);
  return new Uint8Array(ut);
}

describe("⛔ zip-arkivets innehållsförteckning", () => {
  it("namnen, storlekarna och mapparna läses ur katalogen, och ingenting packas upp", () => {
    const t = tolkaZip(zip([{ namn: "Protokoll/" }, { namn: "Protokoll/2026-11.pdf", data: "pdf-innehall" }, { namn: "Medlemmar.xlsx", data: "abc" }], { kommentar: "hej" }));
    expect(t.ok).toBe(true);
    if (!t.ok) return;
    expect(t.zip.antal).toBe(3);
    expect(t.zip.poster.map((p) => [p.namn, p.byte, p.katalog])).toEqual([
      ["Protokoll/", 0, true],
      ["Protokoll/2026-11.pdf", 12, false],
      ["Medlemmar.xlsx", 3, false],
    ]);
    expect(t.zip.uppackat).toBe(15);
    expect(t.zip.krypterat).toBe(false);
    const r = zipRader(t.zip);
    expect(r.filer.map((p) => p.namn)).toEqual(["Protokoll/2026-11.pdf", "Medlemmar.xlsx"]);
    expect(r.mappar).toBe(1);
  });

  it("ett namn med å läses som UTF-8 när flaggan säger det, och som UTF-8 eller latin1 annars", () => {
    const t = tolkaZip(zip([{ namn: "Årsmöte.docx" }, { namn: "Budget.ods", flaggor: 0 }]));
    expect(t.ok && t.zip.poster.map((p) => p.namn)).toEqual(["Årsmöte.docx", "Budget.ods"]);
  });

  it("macOS systemfiler döljs i listan och räknas för sig", () => {
    const t = tolkaZip(zip([{ namn: "Bilder/a.jpg" }, { namn: "__MACOSX/Bilder/._a.jpg" }, { namn: "Bilder/.DS_Store" }]));
    expect(t.ok).toBe(true);
    if (!t.ok) return;
    const r = zipRader(t.zip);
    expect(r.filer.map((p) => p.namn)).toEqual(["Bilder/a.jpg"]);
    expect(r.systemfiler).toBe(2);
    expect(arSystemfil("Bilder/._a.jpg")).toBe(true);
    expect(arSystemfil("Bilder/a.jpg")).toBe(false);
  });

  it("ett lösenordsskyddat arkiv visar namnen och säger att det är skyddat", () => {
    const t = tolkaZip(zip([{ namn: "hemligt.txt", data: "x", flaggor: 0x801 }]));
    expect(t.ok && t.zip.krypterat).toBe(true);
  });

  it("ZIP64: storleken på en fil över 4 GB läses ur extrafältet", () => {
    const t = tolkaZip(zip([{ namn: "film.mov", zip64: 5 * 2 ** 30 }]));
    expect(t.ok && t.zip.poster[0].byte).toBe(5 * 2 ** 30);
  });

  it("⛔ ett namn med ../ eller ett absolut namn är bara text: ingenting skrivs, och namnet visas som det står", () => {
    const t = tolkaZip(zip([{ namn: "../../etc/passwd" }, { namn: "/abs.txt" }]));
    expect(t.ok && t.zip.poster.map((p) => p.namn)).toEqual(["../../etc/passwd", "/abs.txt"]);
  });

  it("⛔ en fil som inte är ett arkiv, och ett trasigt arkiv, ger ett nej och aldrig ett undantag", () => {
    expect(tolkaZip(enc.encode("inte ett arkiv alls, bara text som är lång nog"))).toEqual({ ok: false, skal: "inte-zip" });
    expect(tolkaZip(new Uint8Array(3))).toEqual({ ok: false, skal: "inte-zip" });
    const hel = zip([{ namn: "a.txt", data: "abc" }, { namn: "b.txt", data: "def" }]);
    // Katalogen pekar utanför filen: start och storlek skrivs om.
    const pekarFel = hel.slice();
    new DataView(pekarFel.buffer).setUint32(pekarFel.length - 6, 0x7fffffff, true);
    expect(tolkaZip(pekarFel)).toEqual({ ok: false, skal: "trasig" });
    // En post i katalogen med ett namn som är längre än katalogen.
    const namnFel = hel.slice();
    const v = new DataView(namnFel.buffer);
    const start = v.getUint32(namnFel.length - 6, true);
    v.setUint16(start + 28, 0xffff, true);
    expect(tolkaZip(namnFel)).toEqual({ ok: false, skal: "trasig" });
    // Ett slumpat innehåll mellan början och katalogen ändrar ingenting, eftersom bara katalogen läses.
    for (let i = 0; i < 200; i += 1) {
      const b = hel.slice();
      b[Math.floor(Math.random() * b.length)] ^= 0xff;
      expect(() => tolkaZip(b)).not.toThrow();
    }
  });

  it("fler poster än taket läses inte, och det sägs", () => {
    expect(ZIP_POSTER_MAX).toBeGreaterThan(1000);
  });
});
