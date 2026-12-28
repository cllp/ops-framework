import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const skript = path.resolve("scripts/check-komponenter.mjs");

function kor(index, lista) {
  const rot = fs.mkdtempSync(path.join(os.tmpdir(), "komp-"));
  fs.mkdirSync(path.join(rot, "src"));
  fs.writeFileSync(path.join(rot, "src", "index.js"), index);
  fs.writeFileSync(path.join(rot, "KOMPONENTER.md"), lista);
  try {
    return { kod: 0, ut: execFileSync(process.execPath, [skript, `--rot=${rot}`], { encoding: "utf8", stdio: "pipe" }) };
  } catch (e) {
    return { kod: /** @type {any} */ (e).status, ut: String(/** @type {any} */ (e).stderr) };
  } finally {
    fs.rmSync(rot, { recursive: true, force: true });
  }
}

const INDEX = 'export { OpsKnapp, ORD_X } from "./components/a.jsx";\nexport { SkapaPanelArKlarKontext } from "./components/b.jsx";\n';

describe("check-komponenter", () => {
  it("ramverkets egen lista är hel", () => {
    expect(() => execFileSync(process.execPath, [skript], { stdio: "pipe" })).not.toThrow();
  });
  it("grön när delen står i listan", () => {
    expect(kor(INDEX, "| `OpsKnapp` |").kod).toBe(0);
  });
  it("röd när en del saknas", () => {
    const r = kor(INDEX, "Ingenting. OpsKnapp i löptext räknas inte.");
    expect(r.kod).toBe(1);
    expect(r.ut).toContain("OpsKnapp lämnas ut men står inte");
  });
  it("röd när listan namnger något som inte finns", () => {
    const r = kor(INDEX, "`OpsKnapp` och `OpsBorta`");
    expect(r.kod).toBe(1);
    expect(r.ut).toContain("OpsBorta");
  });
});
