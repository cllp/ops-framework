import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Raderna linjerar (cllp/lifehub.app#1508, #1552). Måttet tas i webbläsaren av
 * `scripts/medlemslista-linje-1552.mjs`, eftersom jsdom inte lägger ut pixlar.
 */
describe("medlemslistans rader linjerar", () => {
  it("vänsterkanten och högerkanten är densamma på en rad med åtgärder och en utan", () => {
    const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
    const kor = spawnSync(process.execPath, [path.join(rot, "scripts", "medlemslista-linje-1552.mjs")], {
      cwd: rot,
      encoding: "utf8",
      env: process.env,
    });
    expect(kor.status, `${kor.stdout}\n${kor.stderr}`).toBe(0);
  }, 60000);
});
