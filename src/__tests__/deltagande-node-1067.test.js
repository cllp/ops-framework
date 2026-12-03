import { describe, expect, it } from "vitest";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import * as webb from "../index.js";

/*
 * Ramverkets nodsida bär deltagandet och sammanställningen (0.288.0, cllp/lifehub.app#1067 skiva 3 och 5), och det är SAMMA funktioner som webbens ingång:
 * appens server ska räkna exakt som panelen. Röd före ändringen: `ops-framework/node` exporterade varken `sammanstall` eller `farRapportera`.
 */
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const NAMN = ["farRapportera", "harSlutat", "langdText", "minuterMellan", "planeradTid", "vantarPaDeltagande", "ORD_DELTAGANDE", "sammanstall", "sammanstallningCsv", "csvCell", "CSV_AVGRANSARE", "ORD_SAMMANSTALLNING", "SAMMANSTALLNINGSKOLUMNER", "SAMMANSTALLNINGSSTATUS", "CSV_MIME"];

describe("deltagandet på nodsidan (#1067)", () => {
  it("varje namn finns och är samma som webbens", async () => {
    const nod = await import(pathToFileURL(path.join(rot, "src/node/index.js")).href);
    expect(NAMN.length).toBeGreaterThanOrEqual(15);
    for (const n of NAMN) {
      expect(nod[n], n).toBeDefined();
      expect(nod[n], n).toBe(/** @type {any} */ (webb)[n]);
    }
  });
});
