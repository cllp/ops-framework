import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** cllp/lifehub.app#1840: de tre vakterna, röda för en inplanterad förekomst, i en apps katalog. */
function kor(namn, filer, flaggor = []) {
  const rot = fs.mkdtempSync(path.join(os.tmpdir(), "dubbel-"));
  for (const [n, k] of Object.entries(filer)) fs.writeFileSync(path.join(rot, n), k);
  try {
    return { kod: 0, ut: execFileSync(process.execPath, [path.resolve(`scripts/${namn}.mjs`), ".", ...flaggor], { cwd: rot, encoding: "utf8", stdio: "pipe" }) };
  } catch (e) {
    return { kod: /** @type {any} */ (e).status, ut: String(/** @type {any} */ (e).stderr) };
  } finally {
    fs.rmSync(rot, { recursive: true, force: true });
  }
}

describe("check-hopsatta-delar", () => {
  const fil = { "A.jsx": 'export const A = () => <><input type="file" />{/* <ul> i en kommentar */}</>;\n' };
  it("röd över taket, grön på det, röd under det", () => {
    expect(kor("check-hopsatta-delar", fil).kod).toBe(1);
    expect(kor("check-hopsatta-delar", fil, ["--tak-filfalt=1"]).kod).toBe(0);
    const r = kor("check-hopsatta-delar", fil, ["--tak-filfalt=2"]);
    expect(r.kod).toBe(1);
    expect(r.ut).toContain("sänk det till 1");
  });
  it("tomt underlag är rött", () => {
    expect(kor("check-hopsatta-delar", {}).kod).toBe(1);
  });
});

describe("check-fasta-ord", () => {
  it("hittar ett eget par, ett verktygsord och en egen tid", () => {
    const r = kor("check-fasta-ord", { "a.js": 'export const O = { x: { sv: "Ta bort", en: "Remove" }, y: { sv: "Installera", en: "Install" } };\nexport const klockslag = (d) => d.toLocaleTimeString();\n' });
    expect(r.kod).toBe(1);
    expect(r.ut).toContain("fastaord: 1");
    expect(r.ut).toContain("verktygsord: 1");
    expect(r.ut).toContain("egentid: 2");
  });
});

describe("check-server-provning", () => {
  it("hittar status, nekande, eget nej och andrad", () => {
    const r = kor("check-server-provning", { "a.js": 'function nej() {}\nexport const f = (m) => (m.status !== "aktiv" ? "Logga in först." : { andrad: 1 });\n' });
    expect(r.kod).toBe(1);
    for (const n of ["status: 1", "nekande: 1", "egetnej: 1", "andrad: 1"]) expect(r.ut).toContain(n);
  });
});
