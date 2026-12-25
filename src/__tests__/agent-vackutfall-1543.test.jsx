import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OpsSamtal } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla, harVackutfall } from "../data/samtalskalla.js";
import { agentId } from "../lib/grupp.js";
import { samtalsregelfragment } from "../lib/regler.js";
import { AGENTSTATUS_MAX_ALDER, VACKUTFALL_ORSAKER } from "../lib/samtal.js";
import { levandeKalla } from "./levandeKalla.js";

/**
 * ⛔ HÄNDELSEN (cllp/lifehub.app#1543, skiva b2). "Agenten vaknar" ritades ur klientens klocka, också när ingen webhook gått: agenten var pausad,
 * taket nått eller väckning för andra av. Nu säger servern utfallet, och vyn visar "vaknar" bara när servern skrivit `vackt`.
 */

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "agent_a", namn: "Claude", typ: "agent", status: "aktiv" },
];
const namnFor = (/** @type {string} */ uid) => MEDLEMMAR.find((m) => m.userId === uid)?.namn ?? uid;

/** @param {{ vackutfall?: boolean, annan?: string }} [val] */
async function rita({ vackutfall = true, annan = "agent_a" } = {}) {
  const kalla = levandeKalla();
  const s = createSamtalskalla({ kalla, status: "status", ...(vackutfall ? { vackutfall: "vackutfall" } : {}) });
  const samtal = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan, slag: "agent" });
  render(<OpsSamtal kalla={s} uid="anna" samtal={samtal} rubrik="Claude" namnFor={namnFor} medlemmar={[...MEDLEMMAR, { userId: agentId("g"), namn: "Gruppens", typ: "agent", status: "aktiv" }]} />);
  return { kalla, s, samtal };
}

async function skicka() {
  fireEvent.change(screen.getByRole("textbox", { name: "Skriv ett meddelande" }), { target: { value: "Hej" } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Skicka" }));
  });
}

/** Serverns skrivning, som appens `agentvack.js`: mid ur det senaste meddelandet. */
async function servern(/** @type {any} */ kalla, /** @type {any} */ s, /** @type {string} */ sid, /** @type {any} */ falt, mid) {
  const m = mid ?? (await s.meddelanden(sid)).at(-1).id;
  await act(async () => {
    const vag = `samtal/${sid}/vackutfall`;
    if (await kalla.read(vag, "agent_a")) await kalla.update(vag, "agent_a", { tid: Date.now(), mid: m, ...falt });
    else await kalla.create(vag, { id: "agent_a", tid: Date.now(), mid: m, ...falt });
  });
}

const rad = () => document.querySelector("[data-agentstatus]");

afterEach(() => vi.useRealTimers());

describe("⛔ väckningens utfall (#1543)", () => {
  it("inget 'vaknar' förrän servern sagt vackt", async () => {
    const { kalla, s, samtal } = await rita();
    await skicka();
    expect(rad()).toBeNull();
    await servern(kalla, s, samtal.id, { utfall: "vackt" });
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
  });

  it("statusen från agenten tar över, också före utfallet", async () => {
    const { kalla, samtal } = await rita();
    await skicka();
    await act(async () => {
      await kalla.create(`samtal/${samtal.id}/status`, { id: "agent_a", lage: "tanker", sedan: Date.now() });
    });
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("tanker"));
  });

  const skal = {
    pausad: "Agenten är pausad",
    andra: "Agenten tar inte emot väckningar från andra",
    tak: "Agenten har nått sitt tak för den här timmen",
    upptagen: "Agenten är redan väckt. Den får meddelandet när den har svarat.",
    "ingen-vackning": "Agenten har ingen väckning inkopplad",
    "far-inte-skriva": "Agenten tar inte emot privata meddelanden från dig",
    fel: "Agenten kunde inte väckas",
  };
  for (const orsak of VACKUTFALL_ORSAKER) {
    it(`ej (${orsak}) visar skälet, aldrig 'vaknar'`, async () => {
      const { kalla, s, samtal } = await rita();
      await skicka();
      await servern(kalla, s, samtal.id, { utfall: "ej", orsak });
      await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("ej"));
      expect(rad()?.textContent).toBe(skal[orsak]);
      expect(rad()?.getAttribute("role")).toBe("status");
      expect(document.body.textContent).not.toContain("Agenten vaknar");
    });
  }

  it("ej blir ingen 'vaknade inte'-felrad efter taket, och ett senare utfall för en annan rad skriver inte över skälet", async () => {
    const { kalla, s, samtal } = await rita();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await skicka();
    await servern(kalla, s, samtal.id, { utfall: "ej", orsak: "pausad" });
    await servern(kalla, s, samtal.id, { utfall: "vackt" }, "en-annan-rad");
    await act(async () => {
      vi.advanceTimersByTime(AGENTSTATUS_MAX_ALDER + 10);
    });
    expect(rad()?.getAttribute("data-agentstatus")).toBe("ej");
  });

  it("ett utfall från ett tidigare meddelande räknas inte, och utan utfall kommer felraden efter taket", async () => {
    const { kalla, s, samtal } = await rita();
    await servern(kalla, s, samtal.id, { utfall: "vackt" }, "gammal");
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await skicka();
    expect(rad()).toBeNull();
    await act(async () => {
      vi.advanceTimersByTime(AGENTSTATUS_MAX_ALDER + 10);
    });
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar-fel"));
  });

  it("gruppens egen agent skriver inget utfall: 'vaknar' som förut", async () => {
    await rita({ annan: agentId("g") });
    await skicka();
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
  });

  it("en källa utan vackutfall (äldre app): 'vaknar' direkt, som förut", async () => {
    const { s } = await rita({ vackutfall: false });
    expect(harVackutfall(s)).toBe(false);
    await skicka();
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
  });

  it("en källa utan prenumeration har funktionen men svarar null", async () => {
    const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), vackutfall: "vackutfall" }));
    expect(s.prenumereraVackutfall("g|grupp", { onData: () => {}, onError: () => {} })).toBeNull();
  });
});

describe("reglerna och källan (#1543)", () => {
  it("utan vackutfall är regeltexten oförändrad, med det får samtalets och trådens dokument bara läsas", () => {
    expect(samtalsregelfragment({ status: "status" })).not.toContain("vackutfall");
    const r = samtalsregelfragment({ vackutfall: "vackutfall", tradar: "tradar" });
    expect(r).toContain("match /vackutfall/{dok} {\n        allow read: if opsISamtal(sid);\n        allow write: if false;");
    expect(r).toContain("match /vackutfall/{dok} {\n          allow read: if opsIGruppchatten(sid);\n          allow write: if false;");
  });
  it("ett namn som krockar kastar", () => {
    expect(() => samtalsregelfragment({ status: "status", vackutfall: "status" })).toThrow(/krockar med status/);
    expect(() => createSamtalskalla({ kalla: createMemorySource({}), vackutfall: "last" })).toThrow(/krockar med last/);
  });
});

describe("⛔ en pausad agents egen mening (cllp/lifehub.app#1739)", () => {
  it("visas i stället för den gemensamma texten", async () => {
    const kalla = levandeKalla();
    const s = createSamtalskalla({ kalla, status: "status", vackutfall: "vackutfall" });
    const samtal = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "agent_a", slag: "agent" });
    const medlemmar = MEDLEMMAR.map((m) => (m.userId === "agent_a" ? { ...m, pausad: true, pausBesked: "Claude är pausad till kl 9: budgeten är slut." } : m));
    render(<OpsSamtal kalla={s} uid="anna" samtal={samtal} rubrik="Claude" namnFor={namnFor} medlemmar={medlemmar} />);
    await skicka();
    await servern(kalla, s, samtal.id, { utfall: "ej", orsak: "pausad" });
    await waitFor(() => expect(rad()?.textContent).toBe("Claude är pausad till kl 9: budgeten är slut."));
  });
});
