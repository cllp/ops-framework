import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Tolken i ren Node, som appens API ska använda den (cllp/lifehub.app#884). Provet startar en egen Node-process utan jsdom och utan DOMParser, läser
 * `ops-framework/node` (`src/node/index.js`) och tolkar en faktura. Ingen tolk skickas in: XML-läsaren är `lib/xmlnod.js`, utan beroenden.
 * Röd före den här ändringen: `ops-framework/node` exporterade ingen `tolkaEfaktura`.
 */
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const nod = pathToFileURL(path.join(rot, "src/node/index.js")).href;
const fixtur = pathToFileURL(path.join(rot, "src/__tests__/efaktura-fixtur.js")).href;

describe("e-faktura i ren Node (#884)", () => {
  it("utan DOMParser och utan något inskickat: fälten som JSON", () => {
    const skript = `
      import { tolkaEfaktura } from ${JSON.stringify(nod)};
      import { FAKTURA_TVA_SATSER, KREDITNOTA } from ${JSON.stringify(fixtur)};
      process.stdout.write(JSON.stringify({ domparser: typeof globalThis.DOMParser, faktura: tolkaEfaktura(FAKTURA_TVA_SATSER), kredit: tolkaEfaktura(KREDITNOTA) }));
    `;
    const ut = JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", skript], { encoding: "utf8" }));
    expect(ut.domparser).toBe("undefined");
    expect(ut.faktura).toMatchObject({ ok: true, faktura: { sort: "faktura", nummer: "F-2026-0042", valuta: "SEK", summor: { attBetala: 1276606 }, leverantor: { namn: "Påhittade Konsult AB" }, saknas: [] } });
    expect(ut.faktura.faktura.moms.map((/** @type {{ sats: number }} */ m) => m.sats)).toEqual([25, 6]);
    expect(ut.kredit).toMatchObject({ ok: true, faktura: { sort: "kreditnota", nummer: "K-7", krediterar: ["F-2026-0042"] } });
  });
});
