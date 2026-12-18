import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { MEDLEMSKAPSFALT, agentId, agentMedlemskap, byggMedlemskap, farSkrivaPrivatTillAgent } from "../lib/grupp.js";
import { OpsMottagare } from "../components/OpsMottagare.jsx";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";

/**
 * Privata chattar med en inbjuden agent (cllp/lifehub.app#1430, CP 2026-12-17). Ägaren kan alltid starta och föra ett privat samtal med sin agent. Andra i gruppen bara om växeln
 * `andraFarSkrivaPrivat` på agentens medlemskap är på (av som förval). Gruppens egen agent är som förut. Ett ärende tilldelas aldrig en inbjuden agent.
 */

const G = "g1";
const PERSON = (/** @type {string} */ userId, /** @type {"agare"|"admin"|"medlem"} */ roll, /** @type {Record<string, any>} */ extra = {}) =>
  byggMedlemskap({ userId, groupId: G, roll, typ: "person", ...extra });
const INBJUDEN = (/** @type {Record<string, any>} */ extra = {}) =>
  byggMedlemskap({ userId: "agent_k1", groupId: G, roll: "medlem", typ: "agent", namn: "Kalle", agentAv: "bo", ...extra });

describe("medlemskapet bär växeln, och bara på en inbjuden agent", () => {
  it("fältet är med i listan, och true och false följer med byggaren", () => {
    expect(MEDLEMSKAPSFALT).toContain("andraFarSkrivaPrivat");
    expect(INBJUDEN({ andraFarSkrivaPrivat: true }).andraFarSkrivaPrivat).toBe(true);
    expect(INBJUDEN({ andraFarSkrivaPrivat: false }).andraFarSkrivaPrivat).toBe(false);
  });

  it("utan växel finns fältet inte: av som förval", () => {
    expect(Object.keys(INBJUDEN())).not.toContain("andraFarSkrivaPrivat");
    expect(Object.keys(INBJUDEN({ andraFarSkrivaPrivat: null }))).not.toContain("andraFarSkrivaPrivat");
  });

  it("⛔ bara en riktig boolean, och bara på en inbjuden agent: text, en person och gruppens egen agent avvisas", () => {
    expect(() => INBJUDEN({ andraFarSkrivaPrivat: "true" })).toThrow(/true eller false/);
    expect(() => INBJUDEN({ andraFarSkrivaPrivat: 1 })).toThrow(/true eller false/);
    expect(() => PERSON("anna", "medlem", { andraFarSkrivaPrivat: true })).toThrow(/andraFarSkrivaPrivat.*bara för en inbjuden agent/);
    expect(() => byggMedlemskap({ userId: agentId(G), groupId: G, roll: "medlem", typ: "agent", andraFarSkrivaPrivat: true })).toThrow(/bara för en inbjuden agent/);
  });
});

describe("farSkrivaPrivatTillAgent: ägaren alltid, andra bara med växeln på", () => {
  it("ägaren får, andra får inte, och växeln på släpper in andra", () => {
    expect(farSkrivaPrivatTillAgent(INBJUDEN(), "bo")).toBe(true);
    expect(farSkrivaPrivatTillAgent(INBJUDEN(), "anna")).toBe(false);
    expect(farSkrivaPrivatTillAgent(INBJUDEN({ andraFarSkrivaPrivat: false }), "anna")).toBe(false);
    expect(farSkrivaPrivatTillAgent(INBJUDEN({ andraFarSkrivaPrivat: true }), "anna")).toBe(true);
    expect(farSkrivaPrivatTillAgent(INBJUDEN({ andraFarSkrivaPrivat: true }), "bo")).toBe(true);
  });

  it("⛔ bara ett riktigt true räknas, också på en rad som inte kommit genom byggaren", () => {
    for (const v of ["true", 1, "ja", {}, [], null, undefined]) expect(farSkrivaPrivatTillAgent({ ...INBJUDEN(), andraFarSkrivaPrivat: v }, "anna")).toBe(false);
  });

  it("⛔ en agent som inte är aktiv, en person och en saknad rad ger nej, och en saknad person ger nej för andra", () => {
    expect(farSkrivaPrivatTillAgent(INBJUDEN({ status: "avstangd", andraFarSkrivaPrivat: true }), "bo")).toBe(false);
    expect(farSkrivaPrivatTillAgent(INBJUDEN({ status: "avslutad" }), "bo")).toBe(false);
    expect(farSkrivaPrivatTillAgent(PERSON("anna", "medlem"), "anna")).toBe(false);
    expect(farSkrivaPrivatTillAgent(null, "bo")).toBe(false);
    expect(farSkrivaPrivatTillAgent(INBJUDEN({ andraFarSkrivaPrivat: true }), undefined)).toBe(false);
    expect(farSkrivaPrivatTillAgent(INBJUDEN({ andraFarSkrivaPrivat: true }), "")).toBe(false);
  });

  it("gruppens egen agent går alltid att skriva till, som förut", () => {
    expect(farSkrivaPrivatTillAgent(agentMedlemskap(G), "anna")).toBe(true);
    expect(farSkrivaPrivatTillAgent({ ...agentMedlemskap(G), status: "avstangd" }, "anna")).toBe(false);
  });
});

describe("OpsMottagare: agenten syns som motpart bara när den som startar får", () => {
  const MEDLEMMAR = (/** @type {Record<string, any>} */ extra = {}) => [PERSON("anna", "agare", { namn: "Anna Ek" }), PERSON("bo", "medlem", { namn: "Bo Lind" }), INBJUDEN(extra), agentMedlemskap(G)];
  const rita = (/** @type {string} */ uid, /** @type {Record<string, any>} */ extra = {}, p = {}) =>
    render(<OpsMottagare lage="person" medlemmar={MEDLEMMAR(extra)} uid={uid} value={null} onChange={() => {}} {...p} />);

  it("ägaren ser sin agent, och gruppens agent står kvar", () => {
    rita("bo");
    expect(screen.getByRole("radio", { name: "Kalle" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Agent" })).toBeTruthy();
  });

  it("⛔ en annan ser den inte när växeln är av, och ser den när växeln är på", () => {
    const { unmount } = rita("anna");
    expect(screen.queryByRole("radio", { name: "Kalle" })).toBeNull();
    expect(screen.getByRole("radio", { name: "Agent" })).toBeTruthy();
    unmount();
    rita("anna", { andraFarSkrivaPrivat: true });
    expect(screen.getByRole("radio", { name: "Kalle" })).toBeTruthy();
  });

  it("⛔ en stängd agent och ett ärende: en avstängd agent syns inte, och ett ärende tilldelas aldrig en inbjuden agent", () => {
    const { unmount } = rita("bo", { status: "avstangd" });
    expect(screen.queryByRole("radio", { name: "Kalle" })).toBeNull();
    unmount();
    rita("bo", { andraFarSkrivaPrivat: true }, { lage: "arende", gruppNamn: "Gruppen" });
    expect(screen.queryByRole("radio", { name: "Kalle" })).toBeNull();
    expect(screen.getByRole("radio", { name: "Agent" })).toBeTruthy();
  });

  it("den valda agenten markeras med sitt uid", () => {
    render(<OpsMottagare lage="person" medlemmar={MEDLEMMAR()} uid="bo" value={{ slag: "agent", uid: "agent_k1" }} onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: "Kalle" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "Agent" }).getAttribute("aria-checked")).toBe("false");
  });
});

describe("OpsMeddelanden: agentraden i inkorgen", () => {
  const MEDLEMMAR = (/** @type {Record<string, any>} */ extra = {}) => [PERSON("anna", "agare", { namn: "Anna Ek" }), PERSON("bo", "medlem", { namn: "Bo Lind" }), INBJUDEN(extra), agentMedlemskap(G)];
  beforeEach(() => {
    window.matchMedia ??= /** @type {any} */ ((/** @type {string} */ q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
  });
  async function underlag() {
    const kalla = createMemorySource({});
    let t = new Date(2026, 11, 17, 9, 0).getTime();
    const s = /** @type {any} */ (createSamtalskalla({ kalla, amnen: true, klocka: () => (t += 60000) }));
    const g = await s.oppnaGrupp({ groupId: G, uid: "anna" });
    await s.skicka(g.id, { text: "Hej gruppen", av: "bo" });
    return s;
  }
  const rita = (/** @type {any} */ s, /** @type {string} */ uid, /** @type {Record<string, any>} */ extra = {}) =>
    render(<OpsMeddelanden kalla={s} uid={uid} groupId={G} gruppNamn="Gruppen" medlemmar={MEDLEMMAR(extra)} onValj={() => {}} />);

  it("ägaren får en agentrad för sin agent, en annan inte, och med växeln på får den också en", async () => {
    const s = await underlag();
    const { unmount } = rita(s, "bo");
    await waitFor(() => expect(document.querySelector("[data-agentrad='agent_k1']")).toBeTruthy());
    expect(document.querySelector("[data-agentrad='agent_k1']")?.textContent).toContain("Kalle, agent för Bo Lind");
    unmount();
    const annan = rita(s, "anna");
    await waitFor(() => expect(document.querySelector(`[data-agentrad='${agentId(G)}']`)).toBeTruthy());
    expect(document.querySelector("[data-agentrad='agent_k1']")).toBeNull();
    annan.unmount();
    rita(s, "anna", { andraFarSkrivaPrivat: true });
    await waitFor(() => expect(document.querySelector("[data-agentrad='agent_k1']")).toBeTruthy());
  });
});
