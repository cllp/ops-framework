import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { SLAGNAMN, SLAGPLATSER, slagNamn } from "../lib/slag.js";

/** @param {string} hex */
function kulor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

describe("slagpalettens namn, cllp/lifehub.app#1343", () => {
  it("varje plats har ett namn på svenska och engelska, och platserna är fortfarande tre", () => {
    expect(SLAGPLATSER).toEqual([1, 2, 3]);
    expect(Object.keys(SLAGNAMN).map(Number)).toEqual(SLAGPLATSER);
    for (const n of SLAGPLATSER) {
      expect(slagNamn(n, "sv")).toBe(SLAGNAMN[n].sv);
      expect(slagNamn(n, "en")).toBe(SLAGNAMN[n].en);
      expect(slagNamn(n)).not.toMatch(/Plats/);
    }
    expect(() => slagNamn(4)).toThrow(/okänt slag/);
  });

  it("namnet stämmer med kulören i tokens.css, i båda temana", () => {
    const css = fs.readFileSync(path.resolve(__dirname, "../../tokens/tokens.css"), "utf8");
    // Grönt 90 till 170 grader, ockra (mörkt gulorange) 30 till 50, blått 200 till 240.
    const SPANN = { Grön: [90, 170], Ockra: [30, 50], "Blå": [200, 240] };
    for (const n of SLAGPLATSER) {
      for (const namn of [`--color-slag-${n}`, `--dark-slag-${n}`]) {
        const hex = css.match(new RegExp(`${namn}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
        expect(hex, namn).toBeTruthy();
        const [fran, till] = SPANN[/** @type {keyof typeof SPANN} */ (SLAGNAMN[n].sv)];
        const h = kulor(/** @type {string} */ (hex));
        expect(h, `${namn} ${hex}`).toBeGreaterThanOrEqual(fran);
        expect(h, `${namn} ${hex}`).toBeLessThanOrEqual(till);
      }
    }
  });
});
