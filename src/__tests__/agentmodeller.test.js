import { describe, expect, it } from "vitest";
import { AGENTMODELLER, ERSATTA_AGENTMODELLER, FORVALD_AGENTMODELL, modellKanValjas, modellUrId } from "../lib/agentmodeller.js";

describe("agentens modellista", () => {
  it("har en modell per leverantör som kan chatta, och exakt en utan nyckel", () => {
    expect(AGENTMODELLER.map((m) => m.leverantor)).toEqual(["vertex", "google", "openai", "anthropic", "xai"]);
    expect(new Set(AGENTMODELLER.map((m) => m.id)).size).toBe(AGENTMODELLER.length);
    expect(FORVALD_AGENTMODELL.id).toBe("gemini-3.5-flash-lite");
    expect(FORVALD_AGENTMODELL.nyckel).toBe(false);
    expect(AGENTMODELLER.filter((m) => m.nyckel === false)).toEqual([FORVALD_AGENTMODELL]);
    for (const m of AGENTMODELLER) {
      expect(m.namn.sv).not.toBe(m.id);
      expect(m.beskrivning.sv.length).toBeGreaterThan(10);
    }
  });

  it("ett okänt eller tomt id är null, och visningsnamnet träffar samma modell", () => {
    expect(modellUrId("")).toBeNull();
    expect(modellUrId("  ")).toBeNull();
    expect(modellUrId(null)).toBeNull();
    expect(modellUrId("okand-modell")).toBeNull();
    expect(modellUrId("gemini-3.5-flash-lite")?.namn.sv).toBe("Gemini Flash Lite");
    expect(modellUrId("Gemini Flash Lite")?.id).toBe("gemini-3.5-flash-lite");
  });

  it("en modell med nyckel är valbar bara när leverantören är kopplad", () => {
    const google = modellUrId("gemini-3.5-flash");
    expect(modellKanValjas(FORVALD_AGENTMODELL, [])).toBe(true);
    expect(modellKanValjas(FORVALD_AGENTMODELL, undefined)).toBe(true);
    expect(modellKanValjas(google, [])).toBe(false);
    expect(modellKanValjas(google, undefined)).toBe(false);
    expect(modellKanValjas(google, ["openai"])).toBe(false);
    expect(modellKanValjas(google, ["google"])).toBe(true);
    expect(modellKanValjas(null, ["google"])).toBe(false);
  });

  it("Grok kräver att xai står i kopplade", () => {
    const grok = modellUrId("grok-4.7");
    expect(grok?.namn.sv).toBe("Grok");
    expect(grok?.namn.en).toBe("Grok");
    expect(grok?.leverantor).toBe("xai");
    expect(grok?.nyckel).toBe(true);
    expect(grok?.beskrivning.sv).toBe("xAI. Kräver en xAI-nyckel.");
    expect(modellUrId("Grok")?.id).toBe("grok-4.7");
    expect(modellKanValjas(grok, [])).toBe(false);
    expect(modellKanValjas(grok, undefined)).toBe(false);
    expect(modellKanValjas(grok, ["openai", "anthropic", "google"])).toBe(false);
    expect(modellKanValjas(grok, ["xai"])).toBe(true);
  });

  it("⛔ ett sparat val med ett pensionerat id ger modellen som ersatt det, aldrig null (lifehub.app#786)", () => {
    expect(modellUrId("gemini-2.5-flash-lite")?.id).toBe("gemini-3.5-flash-lite");
    expect(modellUrId("gemini-2.5-flash")?.id).toBe("gemini-3.5-flash");
    expect(modellUrId("gemini-2.5-flash")?.leverantor).toBe("google");
    // Claude Sonnet 4.5 pensionerades 2026-11-30: ett sparat val går till Sonnet 5.5, inte till förvalet.
    expect(modellUrId("claude-sonnet-4-5")?.id).toBe("claude-sonnet-5-5");
    expect(modellUrId("claude-sonnet-4-5")?.leverantor).toBe("anthropic");
    expect(AGENTMODELLER.some((m) => m.id === "claude-sonnet-4-5")).toBe(false);
    // Varje ersättare står i listan, och inget pensionerat id står kvar i den.
    const ids = AGENTMODELLER.map((m) => m.id);
    expect(Object.keys(ERSATTA_AGENTMODELLER).length).toBeGreaterThanOrEqual(2);
    for (const [gammal, ny] of Object.entries(ERSATTA_AGENTMODELLER)) {
      expect(ids).toContain(ny);
      expect(ids).not.toContain(gammal);
    }
  });
});
