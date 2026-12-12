import { describe, expect, it } from "vitest";

import * as nod from "../node/index.js";

// API:t ska bygga panelens deltagarrader genom den publika nodsidan, utan en
// kopia av modellen eller en import av paketets privata filer (lifehub.app#796).
// Detta provar datan och valideringen, inte att en anropare får rapportera.
describe("deltagandets byggare på nodsidan (#796)", () => {
  it.each([true, false])("bygger en sparbar deltagarrad för deltog=%s", (deltog) => {
    expect(nod.byggDeltagande(deltog)).toEqual({ deltog });
  });

  it("bygger tidsutfallet utan att göra en agent till en människa", () => {
    const skapare = { uid: "api_prov", namn: "Provagent", typ: "agent", kalla: "api" };
    const u = nod.byggUtfall({
      start: "2026-12-12T10:00",
      slut: "2026-12-12T11:30",
      skapare,
      nu: () => "2026-12-12T12:00:00.000Z",
    });
    expect(u).toEqual({
      start: "2026-12-12T10:00",
      slut: "2026-12-12T11:30",
      sattAv: skapare,
      satt: "2026-12-12T12:00:00.000Z",
    });
    expect(nod.minuterMellan(u.start, u.slut)).toBe(90);
  });

  it("avvisar ett otydligt deltagande och ett utfall utan giltig tid eller skapare", () => {
    for (const deltog of [null, undefined, "ja", 1]) {
      expect(() => nod.byggDeltagande(deltog)).toThrow(/deltog ska vara sant eller falskt/);
    }
    const giltigt = {
      start: "2026-12-12T10:00",
      slut: "2026-12-12T11:30",
      skapare: { uid: "uLedare", namn: "Ledaren", typ: "manniska", kalla: "api" },
      nu: () => "2026-12-12T12:00:00.000Z",
    };
    expect(() => nod.byggUtfall({ ...giltigt, slut: giltigt.start })).toThrow(/Slutet måste vara efter början/);
    expect(() => nod.byggUtfall({ ...giltigt, start: "fel tid" })).toThrow(/Början ska vara en tidpunkt/);
    expect(() => nod.byggUtfall({ ...giltigt, skapare: {} })).toThrow(/saknar vem som satte det/);
  });
});
