import { describe, expect, it } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsAgentVaken } from "../components/OpsAgentVaken.jsx";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { OpsMedlemsrad } from "../components/OpsMedlemsrad.jsx";
import { OpsChattinfo, CHATTINFO_TEXTER } from "../components/OpsChattinfo.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { AGENTSTATUS_MAX_ALDER } from "../lib/samtal.js";
import { agentVakenLage, statusDokForAgent } from "../lib/agentvaken.js";
import { levandeKalla } from "./levandeKalla.js";

/**
 * cllp/lifehub.app#1543 skiva a: @-listan kapar inte, och vakenpunkten är mätt ur statusraden.
 *
 * Tre lägen: arbetar (grön punkt och statusrad under namnet), väckt (svagare punkt), vila (ingen punkt).
 */

const NU = 1_700_000_000_000;

describe("agentVakenLage", () => {
  it("arbetar när statusen är yngre än två minuter, med agentens egen text", () => {
    expect(agentVakenLage({ dok: { lage: "tanker", sedan: NU - 1000, text: "Läser Dev" }, nu: NU })).toEqual({
      lage: "arbetar",
      text: "Läser Dev",
      sedan: NU - 1000,
    });
  });
  it("väckt bara när vackt är sant och status saknas, aldrig gissat", () => {
    expect(agentVakenLage({ dok: null, vackt: true, nu: NU })).toEqual({ lage: "vackt", text: "", sedan: null });
    expect(agentVakenLage({ dok: null, nu: NU })).toEqual({ lage: "vila", text: "", sedan: null });
  });
  it("vila när statusen är äldre än två minuter, även om agenten en gång var väckt", () => {
    expect(agentVakenLage({ dok: { lage: "tanker", sedan: NU - AGENTSTATUS_MAX_ALDER - 1 }, vackt: true, nu: NU }).lage).toBe("vila");
  });
  it("inbyggd agent läser dokumentet agent, extern agent läser sin uid", () => {
    const alla = [
      { id: "agent", lage: "tanker", sedan: NU },
      { id: "api_grok", lage: "skriver", sedan: NU, text: "Bygger" },
    ];
    expect(statusDokForAgent("agent_g", { dok: alla[0], alla, groupId: "g" })).toMatchObject({ id: "agent" });
    expect(statusDokForAgent("api_grok", { dok: alla[0], alla, groupId: "g" })).toMatchObject({ id: "api_grok" });
  });
});

describe("OpsAgentVaken: tre lägen", () => {
  it("arbetar: punkt och statusrad under namnet", () => {
    render(<OpsAgentVaken namn="Grok Lead" dok={{ lage: "tanker", sedan: NU, text: "Läser ärendet" }} nu={NU} />);
    const rot = document.querySelector("[data-agent-vaken='arbetar']");
    expect(rot).not.toBeNull();
    expect(rot?.querySelector("[data-agent-vaken-punkt='arbetar']")).not.toBeNull();
    expect(rot?.querySelector("[data-agent-vaken-rad]")?.textContent).toBe("Läser ärendet");
    expect(screen.getByText("Grok Lead")).toBeTruthy();
  });
  it("väckt: svagare punkt och raden Agenten vaknar", () => {
    render(<OpsAgentVaken namn="Grok Lead" vackt nu={NU} />);
    expect(document.querySelector("[data-agent-vaken='vackt']")).not.toBeNull();
    expect(document.querySelector("[data-agent-vaken-punkt='vackt']")).not.toBeNull();
    expect(document.querySelector("[data-agent-vaken-rad]")?.textContent).toBe("Agenten vaknar");
    expect(document.querySelector("[data-agent-vaken='arbetar']")).toBeNull();
  });
  it("vila: ingen punkt, namnet står kvar", () => {
    render(<OpsAgentVaken namn="Grok Lead" nu={NU} />);
    expect(document.querySelector("[data-agent-vaken]")).toBeNull();
    expect(document.querySelector("[data-agent-vaken-punkt]")).toBeNull();
    expect(screen.getByText("Grok Lead")).toBeTruthy();
  });
});

describe("samma komponent i medlemsraden och chattinfon", () => {
  it("OpsMedlemsrad visar arbetar med statusrad", () => {
    render(<OpsMedlemsrad name="Grok Lead" seed="api_grok" agent agentDok={{ lage: "skriver", sedan: Date.now(), text: "Svarar i Dev" }} />);
    expect(document.querySelector("[data-agent-vaken='arbetar']")).not.toBeNull();
    expect(document.querySelector("[data-agent-vaken-rad]")?.textContent).toBe("Svarar i Dev");
  });
  it("OpsChattinfo visar agentens punkt ur samma statuskälla", () => {
    render(
      <OpsChattinfo
        medlemmar={[
          { userId: "bo", namn: "Bo", typ: "person" },
          { userId: "api_grok", namn: "Grok Lead", typ: "agent" },
        ]}
        namnFor={(u) => (u === "api_grok" ? "Grok Lead" : "Bo")}
        onStang={() => {}}
        texter={CHATTINFO_TEXTER}
        agentStatus={{ dok: null, alla: [{ id: "api_grok", lage: "tanker", sedan: Date.now(), text: "Läser" }] }}
        groupId="g"
      />,
    );
    const rad = document.querySelector("[data-chattinfo-medlem='api_grok']");
    expect(rad?.querySelector("[data-agent-vaken='arbetar']")).not.toBeNull();
    expect(rad?.textContent).toContain("Läser");
    expect(document.querySelector("[data-chattinfo-medlem='bo']")?.querySelector("[data-agent-vaken]")).toBeNull();
  });
});

const MANGA = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "cecilia", namn: "Cecilia Berg", typ: "person", status: "aktiv" },
  { userId: "david", namn: "David Ås", typ: "person", status: "aktiv" },
  { userId: "eva", namn: "Eva Ny", typ: "person", status: "aktiv" },
  { userId: "filip", namn: "Filip Ek", typ: "person", status: "aktiv" },
  { userId: "gustav", namn: "Gustav Holm", typ: "person", status: "aktiv" },
  { userId: "agent_g", namn: "Ops-agenten", typ: "agent", status: "aktiv" },
  { userId: "api_grok", namn: "Grok Lead", typ: "agent", status: "aktiv" },
];

async function gruppchatt(val = {}) {
  const kalla = val.levande ? levandeKalla() : createMemorySource({});
  const s = /** @type {any} */ (createSamtalskalla({ kalla, omnamnanden: true, ...(val.status ? { status: "status" } : {}) }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  await s.skicka(g.id, { text: "Hej", av: "bo" });
  render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={MANGA} valt={g.id} />);
  const ruta = /** @type {HTMLTextAreaElement} */ (await screen.findByRole("textbox", { name: "Skriv ett meddelande" }));
  return { kalla, s, g, ruta };
}

describe("@-listan utan sexraderskapning", () => {
  it("alla medlemmar och agenter syns direkt vid @, också Grok Lead", async () => {
    const { ruta } = await gruppchatt();
    fireEvent.change(ruta, { target: { value: "@", selectionStart: 1 } });
    const lista = await screen.findByRole("listbox", { name: "Nämn någon" });
    const namn = within(lista).getAllByRole("option").map((o) => o.textContent);
    expect(namn.length).toBeGreaterThan(6);
    expect(namn.some((x) => x?.includes("Grok Lead"))).toBe(true);
    expect(namn.some((x) => x?.includes("Gustav Holm"))).toBe(true);
    expect(namn.some((x) => x?.includes("Ops-agenten"))).toBe(true);
    expect(namn.some((x) => x === "alla" || x?.includes("alla"))).toBe(true);
    expect(namn.some((x) => x?.includes("Anna"))).toBe(false);
  });
});

describe("@-listan, medlemslistan och rubriken visar vakenläget", () => {
  it("arbetar: punkt och statusrad i @-listan och i rubriken", async () => {
    const { kalla, g, ruta } = await gruppchatt({ status: true, levande: true });
    await act(async () => {
      await kalla.create(`samtal/${g.id}/status`, { id: "api_grok", lage: "tanker", sedan: Date.now(), text: "Läser Dev" });
    });
    await waitFor(() => expect(document.querySelector("[data-agent-vaken-rubrik] [data-agent-vaken='arbetar']")).not.toBeNull());
    expect(document.querySelector("[data-agent-vaken-rubrik]")?.textContent).toContain("Läser Dev");
    fireEvent.change(ruta, { target: { value: "@", selectionStart: 1 } });
    const lista = await screen.findByRole("listbox", { name: "Nämn någon" });
    const grok = within(lista).getAllByRole("option").find((o) => o.textContent?.includes("Grok Lead"));
    expect(grok?.querySelector("[data-agent-vaken='arbetar']")).not.toBeNull();
    expect(grok?.textContent).toContain("Läser Dev");
    const vila = within(lista).getAllByRole("option").find((o) => o.textContent?.includes("Ops-agenten"));
    expect(vila?.querySelector("[data-agent-vaken]")).toBeNull();
  });

  it("väckt: svagare punkt i @-listan efter att agenten nämnts", async () => {
    const { ruta } = await gruppchatt({ status: true, levande: true });
    fireEvent.change(ruta, { target: { value: "@Grok", selectionStart: 5 } });
    await screen.findByRole("listbox");
    fireEvent.keyDown(ruta, { key: "Enter" });
    await act(async () => {
      fireEvent.keyDown(ruta, { key: "Enter" });
    });
    await waitFor(() => expect(document.querySelector("[data-agentstatus='vaknar']")).not.toBeNull());
    fireEvent.change(ruta, { target: { value: "@", selectionStart: 1 } });
    const lista = await screen.findByRole("listbox", { name: "Nämn någon" });
    const grok = within(lista).getAllByRole("option").find((o) => o.textContent?.includes("Grok Lead"));
    expect(grok?.querySelector("[data-agent-vaken='vackt']")).not.toBeNull();
    expect(document.querySelector("[data-agent-vaken-rubrik] [data-agent-vaken='vackt']")).not.toBeNull();
  });
});
