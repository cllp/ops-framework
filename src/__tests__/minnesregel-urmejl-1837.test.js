import { describe, it, expect } from "vitest";
import { minnesregelfragment } from "../lib/regler.js";

/** cllp/lifehub.app#1837 punkt 5. Vad regeln nekar mäts i emulatorn (`rules/__tests__/minne.test.mjs`); här att texten utan nyckeln är orörd. */
describe("minnesregelfragment: nekaUrMejl", () => {
  it("utan nyckeln frågar regeln inte efter källmeddelandet", () => {
    const utan = minnesregelfragment("gruppmine");
    expect(utan).not.toContain("urMejl");
    expect(minnesregelfragment("gruppmine", {})).toBe(utan);
  });

  it("med appens samtalsnamn prövas både samtalets och trådens meddelande, och bara när raden skapas", () => {
    const med = minnesregelfragment("gruppmine", { nekaUrMejl: { samtal: "chattar", meddelanden: "rader", tradar: "tradar", last: "last" } });
    expect(med).toContain("documents/chattar/$(k.samtal)/rader/$(k.meddelande)");
    expect(med).toContain("documents/chattar/$(k.samtal)/tradar/$(k.trad)/rader/$(k.meddelande)");
    expect(med.match(/!opsMinneUrMejl\(/g)).toHaveLength(1);
  });

  it("utan trådar finns ingen trådväg, och ett ogiltigt namn kastar", () => {
    expect(minnesregelfragment("gruppmine", { nekaUrMejl: {} })).not.toContain("/tradar");
    expect(() => minnesregelfragment("gruppmine", { nekaUrMejl: { samtal: "a/b" } })).toThrow();
    expect(() => minnesregelfragment("gruppmine", { nekaUrMejl: true })).toThrow(/nekaUrMejl/);
  });
});
