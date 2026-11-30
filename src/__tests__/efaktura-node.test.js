import { JSDOM } from "jsdom";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tolkaEfaktura } from "../node/index.js";
import { FAKTURA_TVA_SATSER } from "./efaktura-fixtur.js";

/*
 * Tolken i Node, som appens API ska använda den (cllp/lifehub.app#884). Node har ingen DOMParser: utan en inskickad svarar tolken ingen-tolk, och med jsdoms
 * blir fakturan JSON. Röd före den här ändringen: `ops-framework/node` exporterade ingen `tolkaEfaktura`.
 *
 * Provmiljön är jsdom (provens gemensamma uppsättning kräver den), så webbläsarens DOMParser tas bort under provet: då är läget detsamma som i Node.
 */
describe("e-faktura i Node (#884)", () => {
  const sparad = globalThis.DOMParser;
  beforeAll(() => {
    delete (/** @type {any} */ (globalThis)).DOMParser;
  });
  afterAll(() => {
    globalThis.DOMParser = sparad;
  });

  it("utan DOMParser: ingen-tolk, inget gissat", () => {
    expect(typeof globalThis.DOMParser).toBe("undefined");
    expect(tolkaEfaktura(FAKTURA_TVA_SATSER)).toMatchObject({ ok: false, orsak: "ingen-tolk" });
  });

  it("med jsdoms DOMParser: fälten som JSON", () => {
    const t = tolkaEfaktura(FAKTURA_TVA_SATSER, { DOMParser: new JSDOM().window.DOMParser });
    if (!t.ok) throw new Error(t.skal);
    const json = JSON.parse(JSON.stringify(t.faktura));
    expect(json).toMatchObject({ sort: "faktura", nummer: "F-2026-0042", valuta: "SEK", summor: { attBetala: 1276606 }, leverantor: { namn: "Påhittade Konsult AB" } });
    expect(json.moms.map((/** @type {{ sats: number }} */ m) => m.sats)).toEqual([25, 6]);
  });
});
