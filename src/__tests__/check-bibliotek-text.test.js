import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { FILER, GOLV_JSX, TAK, provaFil, rakna } from "../../scripts/check-bibliotek-text.mjs";

/*
 * 0.251.0, cllp/ops-framework#612. CP 2026-11-17, med engelska valt: "Har engelska i systemet men modulen Bibliotek är på svenska".
 * Vakten räknar svensk text som står direkt i koden i stället för i en ordbok. Här provas räknefunktionen mot små snuttar, så att varje
 * undantag är sett i båda riktningarna: samma text räknas när den står fritt och räknas inte när den står där den ska.
 */

const snutt = (kropp) => `export function X() {\n  ${kropp}\n}\n`;

describe("check-bibliotek-text: rakna", () => {
  it("svensk JSX-text räknas", () => {
    expect(rakna(snutt("return <p>Biblioteket är tomt.</p>;")).traffar).toHaveLength(1);
  });

  it("samma text i en ordpost ({ sv, en }) räknas inte", () => {
    expect(rakna(snutt('const ORD = { tom: { sv: "Biblioteket är tomt.", en: "The library is empty." } }; return <p>{ORD.tom.sv}</p>;')).traffar).toHaveLength(0);
  });

  // ⛔ #691: ett fel räknas inte längre bara för att det står i ett throw. "Listan är full" och "Sparandet är inte kopplat" kastades och
  // visades för personen, på svenska med engelska valt. Bara ett fel med utvecklarmärket (ett kodnamn och ett kolon först) hoppas över.
  it("ett fel med utvecklarmärket räknas inte (riktat till en utvecklare, #691)", () => {
    expect(rakna(snutt('throw new Error("OpsBibliotek: biblioteket är tomt.");')).traffar).toHaveLength(0);
    expect(rakna(snutt('const id = "x"; throw new Error(`laggTillPost: "${id}" är inte ett postid.`);')).traffar).toHaveLength(0);
    expect(rakna(snutt('const e = new TypeError("Posten: kunde inte läsas."); return e;')).traffar).toHaveLength(0);
  });

  it("⛔ ett fel utan märket räknas, det kan nå användaren (#691)", () => {
    expect(rakna(snutt('throw new Error("Biblioteket är tomt.");')).traffar).toHaveLength(1);
    expect(rakna(snutt('const max = 200; throw new Error(`Listan är full: högst ${max} poster.`);')).traffar).toHaveLength(1);
    expect(rakna(snutt('const e = new TypeError("Posten kunde inte läsas."); return e;')).traffar).toHaveLength(1);
    expect(rakna(snutt('throw "Sparandet är inte kopplat.";')).traffar).toHaveLength(1);
  });

  it("ett fel vars text kommer ur en ordbok räknas inte", () => {
    expect(rakna(snutt('const O = { full: { sv: "Listan är full.", en: "The list is full." } }; throw new Error(O.full.sv);')).traffar).toHaveLength(0);
  });

  it("en svensk sträng i ett attribut räknas, men inte i data-* eller className", () => {
    expect(rakna(snutt('return <button aria-label="Ny post" />;')).traffar).toHaveLength(1);
    expect(rakna(snutt('return <div data-lage="Ny post" className="text-rubrik text-ink" />;')).traffar).toHaveLength(0);
  });

  it("ett internt värde (gemener, ett ord) räknas inte, men samma ord som etikett gör det", () => {
    expect(rakna(snutt('const flik = "alla"; return flik === "ny";')).traffar).toHaveLength(0);
    expect(rakna(snutt('return <span>{"Ny"}</span>;')).traffar).toHaveLength(1);
  });

  it("en mallsträng med svensk text räknas, ett internt id gör det inte", () => {
    expect(rakna(snutt("const namn = 'x'; return `Flyttad till ${namn}.`;")).traffar).toHaveLength(1);
    expect(rakna(snutt("const id = 'x'; return `anteckning:${id}:1`;")).traffar).toHaveLength(0);
  });

  it("en kommentar och ett konsolmeddelande räknas inte", () => {
    expect(rakna(snutt('// Biblioteket är tomt.\n  console.error("Längden kunde inte sparas.");')).traffar).toHaveLength(0);
  });

  it("OpsBibliotek.jsx ligger på taket och över golvet", () => {
    const kod = fs.readFileSync(path.resolve(__dirname, "../components/OpsBibliotek.jsx"), "utf8");
    const { traffar, jsxNoder } = rakna(kod);
    expect(jsxNoder).toBeGreaterThanOrEqual(GOLV_JSX);
    expect(traffar.length).toBe(TAK);
  });
});

/*
 * cllp/ops-framework#639. Vakten läste bara OpsBibliotek.jsx, och listorna stod på svenska i två grannfiler: 34 texter i BibliotekLista.jsx och 4 i
 * lib/biblioteklista.js. Nu läser den alla tre, med taket noll och ett golv per fil.
 */
describe("check-bibliotek-text: alla tre filerna (#639)", () => {
  it("läser OpsBibliotek.jsx, BibliotekLista.jsx och lib/biblioteklista.js, med taket noll för var och en, och sedan #691 lib/bibliotek.js", () => {
    expect(FILER.map((f) => f.fil)).toEqual(["src/components/OpsBibliotek.jsx", "src/components/BibliotekLista.jsx", "src/lib/biblioteklista.js", "src/lib/bibliotek.js"]);
    for (const f of FILER.filter((x) => x.fil !== "src/lib/bibliotek.js")) expect(f.tak).toBe(0);
  });

  // ⛔ #691: taket för lib/bibliotek.js är antalet mätt 2026-12-07 (inmatningsfel och postFel är kvar, punkt 4 i #691). Det får bara sjunka.
  it("lib/bibliotek.js har ett tak som bara får sjunka, och en ny svensk text gör filen röd (#691)", () => {
    const f = /** @type {any} */ (FILER.find((x) => x.fil === "src/lib/bibliotek.js"));
    expect(f.tak).toBeLessThanOrEqual(84);
    const kod = fs.readFileSync(path.resolve(__dirname, "../..", f.fil), "utf8");
    expect(provaFil(f, kod).rott).toEqual([]);
    expect(provaFil(f, `${kod}\nexport const T = "Röstinspelning";\n`).rott.join(" ")).toMatch(/taket är/);
  });

  it("varje fil är grön som den står i dag", () => {
    for (const f of FILER) {
      const kod = fs.readFileSync(path.resolve(__dirname, "../..", f.fil), "utf8");
      expect(provaFil(f, kod).rott).toEqual([]);
    }
  });

  it("en svensk text i listfilen är röd, och samma text i en ordpost är grön", () => {
    const lista = /** @type {any} */ (FILER.find((f) => f.fil.endsWith("biblioteklista.js")));
    const ordposter = Array.from({ length: 8 }, (_, i) => `k${i}: { sv: "Text ${i}", en: "Text ${i}" }`).join(", ");
    expect(provaFil(lista, `export const ORD = { ${ordposter} };\nexport const T = "Finns inte längre";`).rott).toHaveLength(1);
    expect(provaFil(lista, `export const ORD = { ${ordposter} };`).rott).toEqual([]);
  });

  it("en fil utan underlag är röd: en tom listfil, och en komponent utan JSX", () => {
    const lista = /** @type {any} */ (FILER.find((f) => f.fil.endsWith("biblioteklista.js")));
    const vy = /** @type {any} */ (FILER.find((f) => f.fil.endsWith("BibliotekLista.jsx")));
    expect(provaFil(lista, "export {};").rott.join(" ")).toMatch(/golvet är/);
    expect(provaFil(vy, "export {};").rott.join(" ")).toMatch(/golvet är/);
  });

  it("strängarna i en ordpost räknas som underlag, och räknas inte som träffar", () => {
    const { traffar, ordStrangar } = rakna('const O = { a: { sv: "Lägg till", en: "Add" } };');
    expect(traffar).toHaveLength(0);
    expect(ordStrangar).toBe(2);
  });
});
