import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ⛔ CP 2026-12-16, skärmbild från iPhone: ett långt tryck på Spara markerade ordet och visade iOS meny (Kopiera, Slå upp). jsdom kör ingen CSS,
// så kontraktet läses i tokens.css: det som trycks markeras inte, och fält och löptext går fortfarande att markera.
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const css = fs.readFileSync(path.join(rot, "tokens", "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const start = css.indexOf(":where(button, a,");
const valjare = start === -1 ? "" : css.slice(start, css.indexOf("{", start));
const kropp = start === -1 ? "" : css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));

describe("ett långt tryck på det som trycks markerar ingen text", () => {
  it("knappar, länkar, flikar och menyval varken markeras eller får iOS meny", () => {
    expect(start).toBeGreaterThan(-1);
    for (const v of ["button", "a", "label", "nav", '[role="button"]', '[role="tab"]', '[role="menuitem"]', '[role="option"]']) expect(valjare).toContain(v);
    expect(kropp).toMatch(/-webkit-user-select:\s*none/);
    expect(kropp).toMatch(/(^|[^-])user-select:\s*none/);
    expect(kropp).toMatch(/-webkit-touch-callout:\s*none/);
  });

  it("fält, textrutor och löptext går fortfarande att markera", () => {
    const delar = valjare.replace(/^:where\(/, "").replace(/\)\s*$/, "").split(",").map((d) => d.trim());
    for (const v of ["input", "textarea", "p", "body", "div", "span"]) expect(delar).not.toContain(v);
    expect(delar.some((d) => d.includes("contenteditable"))).toBe(false);
  });

  it("ligger i basskiktet med :where, så att en komponent kan slå på markering igen", () => {
    expect(valjare.startsWith(":where(")).toBe(true);
  });
});
