import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OpsMeddelanden, OpsSamtal } from "../components/OpsMeddelanden.jsx";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { AGENTSTATUSTEXT_MAX, AGENTSTATUS_MAX_ALDER, byggAgentstatus, vackerAgenten } from "../lib/samtal.js";
import { levandeKalla } from "./levandeKalla.js";

/**
 * ⛔ HÄNDELSEN (0.234.0, cllp/ops-framework#609). CP 2026-11-16: "När man börjar prata med agenten tar det några sekunder att väcka den.
 * Det vore bra om man kunde ha en progress även där att agenten vaknar..." Mellan att man skickar och att serverns status "tänker"
 * kommer syntes ingenting. Nu står "Agenten vaknar" på samma rad, direkt.
 */

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "agent_g", namn: "Ops-agenten", typ: "agent", status: "aktiv" },
];
const namnFor = (/** @type {string} */ uid) => MEDLEMMAR.find((m) => m.userId === uid)?.namn ?? uid;

/** @param {{ annan?: string, slag?: string }} [val] */
async function rita(val = {}) {
  const kalla = levandeKalla();
  const s = createSamtalskalla({ kalla, status: "status" });
  const samtal = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: val.annan ?? "agent_g", ...(val.slag ? { slag: val.slag } : { slag: "agent" }) });
  render(<OpsSamtal kalla={s} uid="anna" samtal={samtal} rubrik="Ops" namnFor={namnFor} medlemmar={MEDLEMMAR} />);
  return { kalla, s, samtal };
}

async function skicka(text = "Vilka fakturor är obetalda?") {
  fireEvent.change(screen.getByRole("textbox", { name: "Skriv ett meddelande" }), { target: { value: text } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Skicka" }));
  });
}

const rad = () => document.querySelector("[data-agentstatus]:not([data-agentstatus-av])");

afterEach(() => vi.useRealTimers());

describe("⛔ Agenten vaknar (#609)", () => {
  it("raden syns direkt efter att meddelandet skickats, på samma rad som 'tänker'", async () => {
    await rita();
    expect(rad()).toBeNull();
    await skicka();
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
    expect(rad()?.textContent).toContain("Agenten vaknar");
    expect(rad()?.getAttribute("role")).toBe("status");
  });

  it("raden ersätts av 'tänker' när serverns status kommer", async () => {
    const { kalla, samtal } = await rita();
    await skicka();
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
    await act(async () => {
      await kalla.create(`samtal/${samtal.id}/status`, { id: "agent", lage: "tanker", sedan: Date.now() });
    });
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("tanker"));
    // Och när statusen tas bort kommer väckningen inte tillbaka.
    await act(async () => {
      await kalla.remove(`samtal/${samtal.id}/status`, "agent");
    });
    expect(rad()).toBeNull();
  });

  it("raden försvinner när agentens svar kommer", async () => {
    const { s, samtal } = await rita();
    await skicka();
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
    await act(async () => {
      await s.skicka(samtal.id, { text: "Två fakturor.", av: "agent_g" });
    });
    await waitFor(() => expect(rad()).toBeNull());
  });

  it("⛔ raden blir en synlig felrad efter samma tak som 'tänker' (regel 5)", async () => {
    await rita();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await skicka();
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
    await act(async () => {
      vi.advanceTimersByTime(AGENTSTATUS_MAX_ALDER + 10);
    });
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar-fel"));
    expect(rad()?.getAttribute("role")).toBe("alert");
    expect(rad()?.textContent).toContain("Agenten vaknade inte på två minuter");
  });

  it("raden syns inte i ett samtal utan agent, men i agentsamtalet med samma meddelande", async () => {
    // Samma meddelande i agentsamtalet ger raden, så att provet mäter villkoret och inte bara frånvaron.
    await rita();
    await skicka("Hej Bo");
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
    cleanup();
    const { s, samtal } = await rita({ annan: "bo", slag: "personer" });
    await skicka("Hej Bo");
    await waitFor(async () => expect((await s.meddelanden(samtal.id)).length).toBe(1));
    expect(rad()).toBeNull();
  });
});

describe("⛔ raden släcks bara av den agent som väcktes (cllp/lifehub.app#1461)", () => {
  const GRUPP = [
    ...MEDLEMMAR,
    { userId: "api_claude", namn: "Claude", typ: "agent", status: "aktiv" },
    { userId: "api_grok", namn: "Grok", typ: "agent", status: "aktiv" },
    { userId: "agent_abc", namn: "Abc", typ: "agent", status: "aktiv" },
  ];

  /** Gruppchatten, där Anna nämner `agent` (@-listan, söktext) och skickar. */
  async function nämn(sok) {
    const kalla = levandeKalla();
    const s = /** @type {any} */ (createSamtalskalla({ kalla, status: "status", omnamnanden: true }));
    const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
    await s.skicka(g.id, { text: "Hej", av: "bo" });
    render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={GRUPP} valt={g.id} />);
    const ruta = /** @type {HTMLTextAreaElement} */ (await screen.findByRole("textbox", { name: "Skriv ett meddelande" }));
    fireEvent.change(ruta, { target: { value: `@${sok}`, selectionStart: sok.length + 1 } });
    await screen.findByRole("listbox");
    fireEvent.keyDown(ruta, { key: "Enter" });
    await act(async () => {
      fireEvent.keyDown(ruta, { key: "Enter" });
    });
    await waitFor(() => expect(document.querySelector("[data-agentstatus='vaknar']")).not.toBeNull());
    return { kalla, s, g };
  }
  const rader = () => [...document.querySelectorAll("[data-agentstatus]")];

  it("en annan agent som skriver släcker inte raden, den nämnda agenten gör det", async () => {
    const { s, g } = await nämn("claude");
    await act(async () => {
      await s.skicka(g.id, { text: "Jag tittar på något helt annat.", av: "api_grok" });
    });
    await waitFor(async () => expect((await s.meddelanden(g.id)).some((/** @type {any} */ m) => m.av === "api_grok")).toBe(true));
    expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar");
    await act(async () => {
      await s.skicka(g.id, { text: "Klart.", av: "api_claude" });
    });
    await waitFor(() => expect(rad()).toBeNull());
  });

  it("⛔ Claude nämnd, Grok sätter status: Claudes vaknar-rad står kvar, och Groks status ritas med hans namn", async () => {
    const { kalla, g } = await nämn("claude");
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "api_grok", lage: "tanker", sedan: Date.now(), text: "Bygger X" });
    });
    await waitFor(() => expect(document.querySelector("[data-agentstatus-av='api_grok']")).not.toBeNull());
    expect(document.querySelector("[data-agentstatus-av='api_grok']")?.textContent).toContain("Grok: Bygger X");
    expect(document.querySelector("[data-agentstatus='vaknar']")).not.toBeNull();
    // Claudes egen status ersätter hans vaknar-rad, och Groks rad står kvar bredvid.
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "api_claude", lage: "tanker", sedan: Date.now(), text: "Läser Dev" });
    });
    await waitFor(() => expect(document.querySelector("[data-agentstatus='vaknar']")).toBeNull());
    const alla = rader().map((r) => r.textContent);
    expect(alla.some((x) => x?.includes("Claude: Läser Dev"))).toBe(true);
    expect(alla.some((x) => x?.includes("Grok: Bygger X"))).toBe(true);
  });

  it("⛔ en Identity-agent (uid agent_abc) väcks och sätter status/agent_abc: raden ersätts och blir ingen felrad, trots att uid:t börjar på agent_", async () => {
    const { kalla, g } = await nämn("abc");
    // Appens egen agents `agent`-dokument är inte Abcs: raden står kvar.
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "agent", lage: "tanker", sedan: Date.now() });
    });
    expect(document.querySelector("[data-agentstatus='vaknar']")).not.toBeNull();
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "agent_abc", lage: "tanker", sedan: Date.now(), text: "Läser Dev" });
    });
    await waitFor(() => expect(document.querySelector("[data-agentstatus='vaknar']")).toBeNull());
    expect(document.querySelector("[data-agentstatus='vaknar-fel']")).toBeNull();
    expect(document.querySelector("[data-agentstatus-av='agent_abc']")?.textContent).toContain("Abc: Läser Dev");
  });

  it("⛔ appens inbyggda agent (uid agentId(groupId)) släcks av `agent`-dokumentet som förut, och dess uid-dokument gör det inte", async () => {
    const { kalla, g } = await nämn("ops");
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "agent_g", lage: "tanker", sedan: Date.now() });
    });
    expect(document.querySelector("[data-agentstatus='vaknar']")).not.toBeNull();
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "agent", lage: "tanker", sedan: Date.now() });
    });
    await waitFor(() => expect(document.querySelector("[data-agentstatus='vaknar']")).toBeNull());
  });

  it("appens egen agents status släcker inte en extern agents vaknar-rad, och en status äldre än taket blir en felrad per rad", async () => {
    const { kalla, g } = await nämn("claude");
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "agent", lage: "tanker", sedan: Date.now() });
    });
    // Appens egen agent arbetar, men det är Claude som väcktes: hans rad står kvar bredvid.
    await waitFor(() => expect(document.querySelector("[data-agentstatus='tanker']:not([data-agentstatus-av])")).not.toBeNull());
    expect(document.querySelector("[data-agentstatus='vaknar']")).not.toBeNull();
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "api_grok", lage: "tanker", sedan: Date.now() - AGENTSTATUS_MAX_ALDER - 5000, text: "Gammal" });
    });
    await waitFor(() => expect(document.querySelector("[data-agentstatus='fel'][data-agentstatus-av='api_grok']")).not.toBeNull());
    expect(document.querySelector("[data-agentstatus='vaknar']")).not.toBeNull();
  });
});

describe("⛔ agentens egen statustext (cllp/lifehub.app#1461)", () => {
  it("en text i statusdokumentet ritas på raden i stället för etiketten, och ersätter 'vaknar'", async () => {
    const { kalla, samtal } = await rita();
    await skicka();
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("vaknar"));
    await act(async () => {
      await kalla.create(`samtal/${samtal.id}/status`, { id: "agent", lage: "tanker", sedan: Date.now(), text: "Läser ärende 1461", av: "agent_g" });
    });
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("tanker"));
    expect(rad()?.textContent).toContain("Läser ärende 1461");
    expect(rad()?.textContent).not.toContain("Agenten tänker");
    expect(rad()?.textContent).not.toContain("Agenten vaknar");
  });

  it("utan text, eller med en text som inte är en text, står etiketten som förut", async () => {
    const { kalla, samtal } = await rita();
    await act(async () => {
      await kalla.create(`samtal/${samtal.id}/status`, { id: "agent", lage: "tanker", sedan: Date.now(), text: 5 });
    });
    await waitFor(() => expect(rad()?.getAttribute("data-agentstatus")).toBe("tanker"));
    expect(rad()?.textContent).toContain("Agenten tänker");
  });

  it("byggAgentstatus prövar texten: trimmas, tom utelämnas, och för lång kastar", () => {
    expect(byggAgentstatus({ lage: "tanker", sedan: 1, text: "  Läser  " })).toEqual({ lage: "tanker", sedan: 1, text: "Läser" });
    expect(byggAgentstatus({ lage: "tanker", sedan: 1, text: "   " })).toEqual({ lage: "tanker", sedan: 1 });
    expect(() => byggAgentstatus({ lage: "tanker", sedan: 1, text: "x".repeat(AGENTSTATUSTEXT_MAX + 1) })).toThrow(/högst 200/);
    expect(() => byggAgentstatus({ lage: "tanker", sedan: 1, text: /** @type {any} */ (5) })).toThrow(/text är en text/);
  });
});

describe("vackerAgenten: samma villkor som servern", () => {
  const grupp = { slag: "grupp" };
  it("agentsamtalet väcker, ett privat samtal och ett projekts chatt gör det inte", () => {
    expect(vackerAgenten({ samtal: { slag: "agent" }, meddelande: { av: "anna" }, medlemmar: MEDLEMMAR })).toBe(true);
    expect(vackerAgenten({ samtal: { slag: "personer" }, meddelande: { av: "anna", namner: ["agent_g"] }, medlemmar: MEDLEMMAR })).toBe(false);
    expect(vackerAgenten({ samtal: { slag: "projekt" }, meddelande: { av: "anna", namner: ["agent_g"] }, medlemmar: MEDLEMMAR })).toBe(false);
  });
  it("gruppchatten och dess trådar väcker bara när en aktiv agent är nämnd", () => {
    expect(vackerAgenten({ samtal: grupp, meddelande: { av: "anna", namner: ["agent_g"] }, medlemmar: MEDLEMMAR })).toBe(true);
    expect(vackerAgenten({ samtal: grupp, meddelande: { av: "anna" }, medlemmar: MEDLEMMAR })).toBe(false);
    expect(vackerAgenten({ samtal: grupp, meddelande: { av: "anna", namner: ["alla"] }, medlemmar: MEDLEMMAR })).toBe(false);
    const avstangd = MEDLEMMAR.map((m) => (m.typ === "agent" ? { ...m, status: "avstangd" } : m));
    expect(vackerAgenten({ samtal: grupp, meddelande: { av: "anna", namner: ["agent_g"] }, medlemmar: avstangd })).toBe(false);
  });
  it("ett meddelande från agenten väcker aldrig agenten", () => {
    expect(vackerAgenten({ samtal: { slag: "agent" }, meddelande: { av: "agent_g" }, medlemmar: MEDLEMMAR })).toBe(false);
  });
});
