import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { MEDLEMSKAPSFALT, agentId, agentMedlemskap, agentensAgare, arInbjudenAgent, byggMedlemskap } from "../lib/grupp.js";
import { OpsMedlemmar } from "../components/OpsMedlemmar.jsx";
import { OpsMottagare } from "../components/OpsMottagare.jsx";
import { Meddelanderader, OpsMeddelanden } from "../components/OpsMeddelanden.jsx";

/**
 * Agenter som riktiga medlemmar, skiva 4 i ramverket (ADR 0002, cllp/lifehub.app#1415).
 *
 * En person bjuder in sin egen agent till en grupp. Agentens medlemskap `agent_<id>|<grupp>` bär `agentAv`, ägarens uid. Ramverket
 * ska släppa igenom fältet bara på en agent, visa "agent för <ägaren>" med namnet ur ägarens medlemskap, låta ägaren och gruppens
 * ägare och admin ta bort agenten, och aldrig erbjuda den som den agent man startar ett samtal med. Gruppens egen agent
 * (`agent_<grupp>`, utan `agentAv`) är oförändrad.
 */

const G = "g1";
const PERSON = (/** @type {string} */ userId, /** @type {"agare"|"admin"|"medlem"} */ roll, /** @type {Record<string, any>} */ extra = {}) =>
  byggMedlemskap({ userId, groupId: G, roll, typ: "person", ...extra });
const INBJUDEN = (/** @type {Record<string, any>} */ extra = {}) =>
  byggMedlemskap({ userId: "agent_k1", groupId: G, roll: "medlem", typ: "agent", namn: "Kalle", agentAv: "bo", ...extra });

describe("medlemskapet bär agentAv, och bara på en agent", () => {
  it("fältet står i MEDLEMSKAPSFALT, och en inbjuden agent bär ägarens uid", () => {
    expect(MEDLEMSKAPSFALT).toContain("agentAv");
    const m = INBJUDEN({ agentAv: "  bo  " });
    expect(m.agentAv).toBe("bo");
    expect(m.typ).toBe("agent");
  });

  it("utan agentAv finns fältet inte, och gruppens egen agent är som förut", () => {
    expect(Object.keys(agentMedlemskap(G))).not.toContain("agentAv");
    expect(Object.keys(INBJUDEN({ agentAv: "" }))).not.toContain("agentAv");
    expect(Object.keys(INBJUDEN({ agentAv: null }))).not.toContain("agentAv");
  });

  it("⛔ en person med agentAv avvisas", () => {
    expect(() => PERSON("anna", "medlem", { agentAv: "bo" })).toThrow(/agentAv.*bara för en agent/);
  });

  it("⛔ gruppens egen agent har ingen ägare", () => {
    expect(() => byggMedlemskap({ userId: agentId(G), groupId: G, roll: "medlem", typ: "agent", agentAv: "bo" })).toThrow(/gruppens egen agent/);
  });

  it("⛔ agentAv är text, och inte agenten själv", () => {
    expect(() => INBJUDEN({ agentAv: 42 })).toThrow(/agentAv.*som text/);
    expect(() => INBJUDEN({ agentAv: "agent_k1" })).toThrow(/agenten själv/);
  });

  it("arInbjudenAgent och agentensAgare: ägaren ur gruppens medlemmar, och bara en aktiv person", () => {
    const bo = PERSON("bo", "medlem", { namn: "Bo Lind" });
    const kalle = INBJUDEN();
    expect(arInbjudenAgent(kalle)).toBe(true);
    expect(arInbjudenAgent(agentMedlemskap(G))).toBe(false);
    expect(arInbjudenAgent(bo)).toBe(false);
    expect(agentensAgare([bo, kalle], kalle)).toBe(bo);
    expect(agentensAgare([kalle], kalle)).toBeNull();
    expect(agentensAgare([{ ...bo, status: "avslutad" }, kalle], kalle)).toBeNull();
    expect(agentensAgare([{ ...bo, groupId: "annan" }, kalle], kalle)).toBeNull();
    expect(agentensAgare([bo], agentMedlemskap(G))).toBeNull();
  });
});

describe("OpsMedlemmar: en inbjuden agent säger vems den är och kan tas bort", () => {
  const rader = (/** @type {any[]} */ extra = []) => [
    { medlemskap: PERSON("anna", "agare", { namn: "Anna Ek" }) },
    { medlemskap: PERSON("bo", "medlem", { namn: "Bo Lind" }) },
    { medlemskap: PERSON("cia", "admin", { namn: "Cia Berg" }) },
    { medlemskap: PERSON("dan", "medlem", { namn: "Dan Ek" }) },
    { medlemskap: agentMedlemskap(G) },
    { medlemskap: INBJUDEN() },
    ...extra,
  ];
  const rita = (/** @type {string} */ migUid, /** @type {Record<string, any>} */ p = {}) =>
    render(<OpsMedlemmar medlemmar={rader()} migUid={migUid} onTaBortAgent={vi.fn()} {...p} />);

  it("namnet och raden 'agent för <ägaren>', med ägarens namn ur ägarens medlemskap", () => {
    rita("dan");
    expect(screen.getByText("Kalle")).toBeTruthy();
    const rad = /** @type {HTMLElement} */ (document.querySelector("[data-agent-for='bo']"));
    expect(rad.textContent).toBe("agent för Bo Lind");
    // Gruppens egen agent har ingen sådan rad.
    expect(document.querySelectorAll("[data-agent-for]")).toHaveLength(1);
  });

  it("ägarens nya namn syns direkt: det läses ur ägarens rad och står inte på agentens", () => {
    const lista = rader().map((r) => (r.medlemskap.userId === "bo" ? { medlemskap: PERSON("bo", "medlem", { namn: "Bosse" }) } : r));
    render(<OpsMedlemmar medlemmar={lista} migUid="dan" />);
    expect(document.querySelector("[data-agent-for='bo']")?.textContent).toBe("agent för Bosse");
    expect(Object.keys(INBJUDEN())).not.toContain("agareNamn");
  });

  it("⛔ ägaren saknas i gruppen: ingen rad 'agent för'", () => {
    render(<OpsMedlemmar medlemmar={rader().filter((r) => r.medlemskap.userId !== "bo")} migUid="dan" />);
    expect(screen.getByText("Kalle")).toBeTruthy();
    expect(document.querySelector("[data-agent-for]")).toBeNull();
  });

  it("agentens ägare ser ta bort, och trycket ger agentens userId", async () => {
    const onTaBortAgent = vi.fn(async () => {});
    rita("bo", { onTaBortAgent });
    const knapp = screen.getByRole("button", { name: "Ta bort Kalle" });
    fireEvent.click(knapp);
    expect(onTaBortAgent).toHaveBeenCalledWith({ userId: "agent_k1" });
    await waitFor(() => expect(knapp.getAttribute("aria-busy")).not.toBe("true"));
  });

  it("gruppens ägare och admin ser ta bort, en vanlig medlem som inte äger agenten gör det inte", () => {
    for (const vem of ["anna", "cia"]) {
      const { unmount } = rita(vem);
      expect(screen.getByRole("button", { name: "Ta bort Kalle" })).toBeTruthy();
      unmount();
    }
    rita("dan");
    expect(screen.queryByRole("button", { name: "Ta bort Kalle" })).toBeNull();
  });

  it("⛔ gruppens egen agent får ingen ta bort, och utan onTaBortAgent ritas ingen knapp", () => {
    rita("anna", { kanAndra: true, onTaBort: vi.fn() });
    expect(screen.queryByRole("button", { name: /Ta bort Agent/ })).toBeNull();
    // Ta bort för personerna (kanAndra) plus en för den inbjudna agenten, aldrig för gruppens agent.
    expect(screen.getAllByRole("button", { name: /^Ta bort/ })).toHaveLength(4);
    render(<OpsMedlemmar medlemmar={rader()} migUid="bo" />);
    expect(screen.queryAllByRole("button", { name: "Ta bort Kalle" })).toHaveLength(1);
  });

  it("en inbjuden agent har ingen rollväljare, märket AI står kvar", () => {
    rita("anna", { kanAndra: true, onAndraRoll: vi.fn() });
    expect(screen.queryByLabelText(/Roll, Kalle/)).toBeNull();
    expect(screen.getAllByText("AI")).toHaveLength(2);
  });
});

describe("urvalet av agenter man startar ett samtal med är gruppens egna", () => {
  const MEDLEMMAR = [PERSON("anna", "agare", { namn: "Anna Ek" }), PERSON("bo", "medlem", { namn: "Bo Lind" }), INBJUDEN(), agentMedlemskap(G)];

  it("⛔ OpsMottagare erbjuder gruppens agent, aldrig en inbjuden, också när den inbjudna står först", () => {
    render(<OpsMottagare lage="person" medlemmar={MEDLEMMAR} uid="anna" value={null} onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: "Agent" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: /Kalle/ })).toBeNull();
  });

  it("⛔ utan gruppens agent erbjuds ingen agent alls", () => {
    render(<OpsMottagare lage="person" medlemmar={MEDLEMMAR.slice(0, 3)} uid="anna" value={null} onChange={() => {}} />);
    expect(screen.queryByRole("radio", { name: /Kalle|Agent/ })).toBeNull();
  });

  /** Samtalskällan med ämnen: gruppchatten, och ett äldre samtal med den inbjudna agenten. */
  async function underlag() {
    const kalla = createMemorySource({});
    let t = new Date(2026, 11, 16, 9, 0).getTime();
    const s = /** @type {any} */ (createSamtalskalla({ kalla, amnen: true, klocka: () => (t += 60000) }));
    const g = await s.oppnaGrupp({ groupId: G, uid: "anna" });
    await s.skicka(g.id, { text: "Hej gruppen", av: "bo" });
    return { kalla, s };
  }

  it("⛔ inkorgen listar gruppens agent som agentrad, inte den inbjudna", async () => {
    const { s } = await underlag();
    render(<OpsMeddelanden kalla={s} uid="anna" groupId={G} gruppNamn="Gruppen" medlemmar={MEDLEMMAR} onValj={vi.fn()} />);
    await screen.findByText("Gruppen");
    await waitFor(() => expect(document.querySelector(`[data-agentrad='${agentId(G)}']`)).toBeTruthy());
    expect(document.querySelector("[data-agentrad='agent_k1']")).toBeNull();
    expect(document.querySelector(`[data-agentrad='${agentId(G)}']`)?.textContent).toContain("Agent, gruppens agent");
  });

  it("ett äldre samtal med den inbjudna agenten står kvar, med raden 'agent för <ägaren>'", async () => {
    const { s } = await underlag();
    const k = await s.oppnaPrivat({ groupId: G, uid: "anna", annan: "agent_k1", slag: "agent" });
    await s.skicka(k.id, { text: "Hej Kalle", av: "anna" });
    render(<OpsMeddelanden kalla={s} uid="anna" groupId={G} gruppNamn="Gruppen" medlemmar={MEDLEMMAR} onValj={vi.fn()} />);
    const rad = /** @type {HTMLElement} */ (await waitFor(() => { const el = document.querySelector("[data-agentrad='agent_k1']"); if (!el) throw new Error("raden saknas"); return el; }));
    expect(rad.textContent).toContain("Kalle, agent för Bo Lind");
    expect(rad.textContent).not.toContain("gruppens agent");
    fireEvent.click(rad);
    const panel = /** @type {HTMLElement} */ (await waitFor(() => { const el = document.querySelector("[data-agentens-samtal='agent_k1']"); if (!el) throw new Error("panelen saknas"); return el; }));
    expect(within(panel).getByText("agent för Bo Lind")).toBeTruthy();
  });
});

describe("chatten: avsändaren 'Namn, agent för Ägare'", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
  });
  afterEach(() => vi.unstubAllGlobals());

  const T = Date.UTC(2026, 11, 16, 9, 0);
  const NAMN = /** @type {Record<string, string>} */ ({ anna: "Anna Ek", bo: "Bo Lind", agent_k1: "Kalle", [agentId(G)]: "Agent" });
  const namnFor = (/** @type {string} */ id) => NAMN[id] ?? "Ny medlem";
  const rita = (/** @type {any[]} */ medlemmar) =>
    render(
      <Meddelanderader
        meddelanden={/** @type {any} */ ([
          { id: "m1", av: "agent_k1", text: "Jag tittar på det", tid: T },
          { id: "m2", av: agentId(G), text: "Klart", tid: T + 10 * 60000 },
        ])}
        uid="anna"
        namnFor={namnFor}
        medlemmar={medlemmar}
        locale="sv-SE"
        visaNamn
        sid="s1"
      />,
    );
  const namnrader = () => [...document.querySelectorAll("[data-namnrad='annans']")].map((el) => (el.textContent ?? "").replace(/\d{2}:\d{2}$/, ""));

  it("en inbjuden agents meddelande bär ägaren, gruppens agent gör det inte", () => {
    rita([PERSON("anna", "agare"), PERSON("bo", "medlem", { namn: "Bo Lind" }), INBJUDEN(), agentMedlemskap(G)]);
    expect(namnrader()).toEqual(["Kalle, agent för Bo Lind", "Agent"]);
  });

  it("⛔ ägaren är inte medlem: bara namnet", () => {
    rita([PERSON("anna", "agare"), INBJUDEN(), agentMedlemskap(G)]);
    expect(namnrader()).toEqual(["Kalle", "Agent"]);
  });
});
