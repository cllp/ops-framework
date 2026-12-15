import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ⛔ cllp/lifehub.app#1351 (CP 2026-12-15): bottenradens kapslar ligger ovanpå sidan och panelerna, och glaset har ett uttryck. jsdom kör ingen
// CSS, så här läses kontraktet i tokens.css. Hur det ser ut och att kontrasten håller mäts i en riktig webbläsare (check-skalyta avsnitt 70).
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const css = fs.readFileSync(path.join(rot, "tokens", "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Kroppen i första regeln vars väljare är exakt `valjare`. */
function regel(valjare) {
  const i = css.indexOf(`${valjare} {`);
  if (i === -1) return null;
  const start = css.indexOf("{", i) + 1;
  return css.slice(start, css.indexOf("}", start));
}

describe("den flytande raden och panelerna (lifehub.app#1351)", () => {
  it("med kapslarna går panelen till skärmens kant och får radens höjd som luft", () => {
    const kropp = regel(":root[data-ops-med-bottenrad]:has([data-flytande-navigering])");
    expect(kropp).not.toBeNull();
    expect(kropp).toMatch(/--panel-botten:\s*0px/);
    expect(kropp).toMatch(/--panel-lyft:\s*calc\(var\(--bottom-nav-h\) \+ var\(--safe-bottom\)\)/);
  });

  it("utan kapslarna är kanten som förut, och luften är bara den säkra ytan", () => {
    expect(regel(":root[data-ops-med-bottenrad]")).toMatch(/--panel-botten:\s*calc\(var\(--bottom-nav-h\) \+ var\(--safe-bottom\) \+ var\(--bottom-nav-overhang\)\)/);
    expect(css).toMatch(/--panel-lyft:\s*0px/);
    expect(css).toMatch(/--panel-sakerhet:\s*max\(0px, calc\(var\(--safe-bottom\) - var\(--panel-botten\) - var\(--panel-lyft\)\)\)/);
    expect(css).toMatch(/--panel-luft:\s*calc\(var\(--panel-sakerhet\) \+ var\(--panel-lyft\)\)/);
  });
});

describe("glaset (lifehub.app#1351)", () => {
  it("är halvgenomskinligt, suddar det bakom och har en ljus kant innanför, inte en border", () => {
    const gemensam = regel(".ops-glas,\n  .ops-glas-accent");
    expect(gemensam).not.toBeNull();
    expect(gemensam).toMatch(/backdrop-filter:\s*blur\(var\(--glas-oskarpa\)\)/);
    expect(gemensam).toMatch(/box-shadow:\s*inset 0 0 0 1px var\(--glas-kant\)/);
    expect(gemensam).not.toMatch(/border/);
    expect(css).toMatch(/\.ops-glas \{\s*background-color: color-mix\(in oklab, var\(--color-raised\) var\(--glas-alfa\), transparent\);/);
    expect(css).toMatch(/\.ops-glas-accent \{\s*background-color: color-mix\(in oklab, var\(--color-accent\) var\(--glas-accent-alfa\), transparent\);/);
    // Mer genomskinligt än kapseln före #1351 (`bg-raised/90`).
    const alfa = Number(/--glas-alfa:\s*(\d+)%/.exec(css)?.[1]);
    expect(alfa).toBeGreaterThan(40);
    expect(alfa).toBeLessThan(90);
  });

  it("är täckande och utan oskärpa för den som valt mindre genomskinlighet", () => {
    const i = css.indexOf("@media (prefers-reduced-transparency: reduce) {\n    .ops-glas");
    expect(i).toBeGreaterThan(-1);
    const block = css.slice(i, css.indexOf("\n  }\n", i));
    expect(block).toMatch(/backdrop-filter:\s*none/);
    expect(block).toMatch(/background-color:\s*var\(--color-raised\)/);
  });

  it("kanten är ljusare i mörkt tema, ur mörkerpaletten", () => {
    expect(css).toMatch(/--dark-glas-kant:/);
    expect((css.match(/--glas-kant:\s*var\(--dark-glas-kant\)/g) || []).length).toBe(2);
  });
});
