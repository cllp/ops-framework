import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Agenternas manifest ur vyns fil (0.304.0, cllp/lifehub.app#1151). Manifestet stod i `components/OpsAgenter.jsx`, så en app som läser
 * det vid start fick hela vyn i startbunten (cirka 30 kB minifierat). Nu bor det i `lib/agenterManifest.js`.
 *
 * ⛔ SETT FALLA (regel 4): rött mot 0.303.0 (filen finns inte, och `index.js` tar manifestet ur vyns fil), grönt med grenen. Grafprovet
 * har också setts falla med en import av vyn inplanterad i manifestets fil (se CHANGELOG 0.304.0).
 */

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = path.join(SRC, "lib", "agenterManifest.js");

/**
 * Alla filer i `src` som nås med statiska importer och exporter härifrån, filen själv inräknad. Paket utanför `src` räknas inte.
 * @param {string} start
 * @returns {string[]}
 */
function importgraf(start) {
  /** @type {Set<string>} */
  const sedda = new Set();
  const ko = [start];
  while (ko.length > 0) {
    const fil = /** @type {string} */ (ko.pop());
    if (sedda.has(fil)) continue;
    sedda.add(fil);
    const kalla = readFileSync(fil, "utf8");
    // `import ... from "x"`, `import "x"` och `export ... from "x"`. Lata `import("x")` räknas inte: de hamnar i en egen bit.
    for (const m of kalla.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+["'](\.[^"']+)["']|^\s*import\s+["'](\.[^"']+)["']/gm)) {
      const rel = m[1] ?? m[2];
      const mal = path.resolve(path.dirname(fil), rel);
      if (existsSync(mal)) ko.push(mal);
    }
  }
  return [...sedda].map((f) => path.relative(SRC, f));
}

describe("agenternas manifest ur vyns fil (#1151)", () => {
  it("manifestets fil importerar ingen komponent, och allra minst vyn", () => {
    const graf = importgraf(MANIFEST);
    // Golv: filen själv och lib/agenter.js lästes, så grafen är inte tom.
    expect(graf).toContain(path.join("lib", "agenterManifest.js"));
    expect(graf).toContain(path.join("lib", "agenter.js"));
    expect(graf.filter((f) => f.startsWith(`components${path.sep}`))).toEqual([]);
    expect(graf.filter((f) => f.endsWith(".jsx"))).toEqual([]);
  });

  it("index.js tar manifestet ur manifestets fil, inte ur vyn", () => {
    const index = readFileSync(path.join(SRC, "index.js"), "utf8");
    const rader = index.split("\n").filter((r) => /\bagenterManifest\b/.test(r));
    expect(rader).toEqual(['export { agenterManifest } from "./lib/agenterManifest.js";']);
  });

  it("samma funktion och samma manifest från index, vyns fil och manifestets fil", async () => {
    const [{ agenterManifest: franIndex }, { agenterManifest: franVyn }, { agenterManifest: franLib }] = await Promise.all([
      import("../index.js"),
      import("../components/OpsAgenter.jsx"),
      import("../lib/agenterManifest.js"),
    ]);
    expect(franIndex).toBe(franLib);
    expect(franVyn).toBe(franLib);
    const m = franLib();
    expect(m).toMatchObject({ id: "agenter", namn: { sv: "Agenter", en: "Agents" }, hubb: null, nav: [], routes: [] });
    expect(m.hjalp.avsnitt.map((/** @type {{ id: string }} */ a) => a.id)).toEqual(["vad-ar-agent", "nycklar-vs-agent", "hitta-installningar"]);
  }, 60_000); // Hela index.js läses in, och det tar sekunder i en delad maskin.
});
