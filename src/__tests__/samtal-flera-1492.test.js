import { describe, expect, it } from "vitest";
import { agenterSomVaknar, byggSamtal, delaSamtalsnyckel, fleraSamtalsnamn, samtalsnyckel, vackerAgenten } from "../lib/samtal.js";
import { createSamtalskalla, harFlera } from "../data/samtalskalla.js";
import { createMemorySource } from "../data/adapters.js";
import { samtalsregelfragment } from "../lib/regler.js";

describe("samtal med flera (#1492)", () => {
  it("nyckeln är gruppen, flera och de sorterade uid:na", () => {
    expect(samtalsnyckel({ groupId: "g", slag: "flera", deltagare: ["c", "a", "b"] })).toBe("g|flera|a|b|c");
    expect(delaSamtalsnyckel("g|flera|a|b|c")).toEqual({ groupId: "g", slag: "flera", deltagare: ["a", "b", "c"] });
    expect(delaSamtalsnyckel("g|a|b|c")).toBeNull();
  });

  it("byggSamtal kräver tre till sex deltagare och att skaparen är med", () => {
    const s = byggSamtal({ groupId: "g", slag: "flera", deltagare: ["b", "a", "c"], skapadAv: "a", skapad: 1, rubrik: "  Kök  " });
    expect(s).toMatchObject({ id: "g|flera|a|b|c", slag: "flera", deltagare: ["a", "b", "c"], rubrik: "Kök" });
    expect(() => byggSamtal({ groupId: "g", slag: "flera", deltagare: ["a", "b"], skapadAv: "a" })).toThrow(/minst 3/);
    expect(() => byggSamtal({ groupId: "g", slag: "flera", deltagare: ["a", "b", "c"], skapadAv: "d" })).toThrow(/deltagarna/);
  });

  it("utan namn visas de andra deltagarnas namn", () => {
    expect(fleraSamtalsnamn({ slag: "flera", deltagare: ["a", "b", "c"] }, "a", (u) => ({ b: "Bo", c: "Cecilia" })[u] ?? u)).toBe("Bo, Cecilia");
    expect(fleraSamtalsnamn({ slag: "flera", rubrik: "Kök", deltagare: ["a", "b", "c"] }, "a", () => "x")).toBe("Kök");
  });

  it("agenten svarar bland flera människor bara när den nämns, och på varje rad när bara en är människa", () => {
    const medlemmar = [
      { userId: "agent_g", typ: "agent", status: "aktiv" },
      { userId: "agent_h", typ: "agent", status: "aktiv" },
    ];
    const vaknar = (deltagare, meddelande, rader = medlemmar) => vackerAgenten({ samtal: { slag: "flera", deltagare }, meddelande, medlemmar: rader });
    expect(vaknar(["a", "b", "c"], { av: "a" })).toBe(false);
    expect(vaknar(["a", "agent_g", "b"], { av: "a" })).toBe(false);
    expect(vaknar(["a", "agent_g", "b"], { av: "a", namner: ["agent_g"] })).toBe(true);
    // En agent som inte är med i samtalet väcks inte, också när den nämns: servern läser bara deltagarna.
    expect(vaknar(["a", "b", "c"], { av: "a", namner: ["agent_g"] })).toBe(false);
    expect(vaknar(["a", "agent_g", "agent_h"], { av: "a" })).toBe(true);
    expect(vaknar(["a", "agent_g", "agent_h"], { av: "agent_g" })).toBe(false);
    const samtal = { slag: "flera", deltagare: ["a", "agent_g", "agent_h"] };
    expect(agenterSomVaknar({ samtal, meddelande: { av: "a" }, medlemmar })).toEqual(["agent_g", "agent_h"]);
    expect(agenterSomVaknar({ samtal, meddelande: { av: "a", namner: ["agent_h"] }, medlemmar })).toEqual(["agent_h"]);
    expect(vaknar(["a", "agent_g", "agent_h"], { av: "a" }, medlemmar.map((m) => ({ ...m, status: "avslutad" })))).toBe(false);
  });

  it("källan öppnar samma samtal en gång till, och namnet går att byta", async () => {
    const kalla = createSamtalskalla({ kalla: createMemorySource({}), flera: true });
    expect(harFlera(kalla)).toBe(true);
    const a = await kalla.oppnaFlera({ groupId: "g", uid: "a", deltagare: ["b", "c"], rubrik: "Kök" });
    const b = await kalla.oppnaFlera({ groupId: "g", uid: "b", deltagare: ["a", "c"] });
    expect(b.id).toBe(a.id);
    expect(a.rubrik).toBe("Kök");
    await kalla.sattSamtalsnamn(a.id, "  ");
    const igen = (await kalla.lista({ groupId: "g", uid: "a" })).find((s) => s.id === a.id);
    expect(igen?.rubrik).toBeUndefined();
  });

  it("utan flera: true är regeltexten som förut, med den finns grenen", () => {
    expect(samtalsregelfragment()).not.toContain("opsFleraNyckel");
    expect(samtalsregelfragment({ flera: true })).toContain("opsFleraNyckel");
    expect(samtalsregelfragment({ flera: true })).toContain("opsArAktivPersonEllerAgent");
    expect(samtalsregelfragment({ flera: true })).toContain("opsFleraNamnandring");
  });
});
