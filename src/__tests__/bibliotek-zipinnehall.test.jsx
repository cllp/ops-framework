import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ZipForhandsvisning } from "../components/ZipForhandsvisning.jsx";
import { arZipfil } from "../lib/bibliotek.js";

/**
 * Zip-arkivets innehåll i Biblioteket (cllp/lifehub.app#884 punkt 7). Mutation: utan `arZipfil` i detaljen syns bara filnamnet, och provet om vad som
 * är ett arkiv blir rött.
 */

const enc = new TextEncoder();
/** Ett arkiv med lagrade poster, samma form som i `zipfil.test.js`. @param {string[]} namn */
function zip(namn) {
  /** @type {number[]} */
  const ut = [];
  const u16 = (/** @type {number} */ v) => ut.push(v & 0xff, (v >> 8) & 0xff);
  const u32 = (/** @type {number} */ v) => ut.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);
  const start = ut.length;
  for (const n of namn) {
    const b = enc.encode(n);
    u32(0x02014b50); u16(20); u16(20); u16(0x800); u16(0); u16(0); u16(0); u32(0); u32(2048); u32(4096); u16(b.length); u16(0); u16(0); u16(0); u16(0); u32(0); u32(0);
    ut.push(...b);
  }
  const storlek = ut.length - start;
  u32(0x06054b50); u16(0); u16(0); u16(namn.length); u16(namn.length); u32(storlek); u32(start); u16(0);
  return new Blob([new Uint8Array(ut)]);
}

describe("⛔ ett zip-arkiv i Biblioteket visar sitt innehåll", () => {
  it("arZipfil känner typen och ändelsen", () => {
    expect(arZipfil({ fil: { mime: "application/zip" } })).toBe(true);
    expect(arZipfil({ fil: { namn: "Bilder.ZIP", mime: "" } })).toBe(true);
    expect(arZipfil({ fil: { namn: "a.pdf", mime: "application/pdf" } })).toBe(false);
  });

  it("filerna listas med storlek, mappen räknas, och macOS systemfiler döljs", async () => {
    render(<ZipForhandsvisning hamta={async () => zip(["Protokoll/", "Protokoll/Årsmöte.pdf", "Budget.xlsx", "__MACOSX/Budget.xlsx"])} sokvag="g/b/a.zip" namn="Föreningen.zip" />);
    expect(await screen.findByRole("region", { name: "Innehållet i Föreningen.zip" })).toBeTruthy();
    expect(screen.getByText("2 filer i 1 mapp, 16 kB uppackat.")).toBeTruthy();
    expect(screen.getByText("Protokoll/Årsmöte.pdf")).toBeTruthy();
    expect(screen.getByText("Budget.xlsx")).toBeTruthy();
    expect(screen.queryByText("__MACOSX/Budget.xlsx")).toBeNull();
    expect(screen.getByText("1 systemfil från en Mac visas inte.")).toBeTruthy();
  });

  it("en fil som inte är ett arkiv säger det, och felet från hämtningen syns", async () => {
    const { unmount } = render(<ZipForhandsvisning hamta={async () => new Blob(["inte ett arkiv, bara en text som är lång nog att läsas"])} sokvag="x" namn="x.zip" />);
    expect(await screen.findByText("Filen går inte att läsa som ett zip-arkiv. Ladda ned den.")).toBeTruthy();
    unmount();
    render(<ZipForhandsvisning hamta={async () => { throw new Error("nät"); }} sokvag="y" namn="y.zip" />);
    expect((await screen.findByRole("alert")).textContent).toMatch(/^Arkivet gick inte att visa\./);
  });
});
