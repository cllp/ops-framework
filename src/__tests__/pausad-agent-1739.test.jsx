import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpsAgentMarke } from "../components/OpsAgentMarke.jsx";
import { OpsIdentity } from "../components/OpsIdentity.jsx";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { OpsMottagare } from "../components/OpsMottagare.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/*
 * cllp/lifehub.app#1739: en pausad agent. I @-listan står den sist, nedtonad och med sin undertext, och går inte att välja. Märket tonas ned
 * och säger "pausad" till skärmläsaren. Mottagarväljaren bär en undertext per rad. Utan `pausad` och `undertext` är allt som förut.
 */

afterEach(() => cleanup());

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "agent_p", namn: "Claude", typ: "agent", status: "aktiv", pausad: true, undertext: "Pausad till kl 9: budgeten är slut", pausBesked: "Claude är pausad till kl 9: budgeten är slut." },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "agent_g", namn: "Grok", typ: "agent", status: "aktiv" },
];

async function rita(/** @type {Record<string, any>} */ extra = {}) {
  const kalla = createMemorySource({});
  const s = /** @type {any} */ (createSamtalskalla({ kalla, omnamnanden: true, amnen: true }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  await s.skicka(g.id, { text: "Hej", av: "bo" });
  render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={MEDLEMMAR} valt={g.id} {...extra} />);
  return /** @type {HTMLTextAreaElement} */ (await screen.findByRole("textbox", { name: "Skriv ett meddelande" }));
}

const skriv = async (/** @type {HTMLTextAreaElement} */ ruta, /** @type {string} */ text) => {
  fireEvent.change(ruta, { target: { value: text, selectionStart: text.length } });
  return within(await screen.findByRole("listbox", { name: "Nämn någon" })).getAllByRole("option");
};

describe("@-listan med en pausad agent", () => {
  it("står sist, med undertexten, och säger att den inte går att välja", async () => {
    const rader = await skriv(await rita(), "@");
    expect(rader.map((r) => r.getAttribute("data-forslag"))).toEqual(["bo", "agent_g", "alla", "agent_p"]);
    const p = rader.at(-1);
    expect(p.getAttribute("aria-disabled")).toBe("true");
    expect(p.textContent).toContain("Claude");
    expect(p.textContent).toContain("Pausad till kl 9: budgeten är slut");
    expect(p.querySelector("[data-agentmarke]")?.hasAttribute("data-agent-pausad")).toBe(true);
    expect(rader[0].getAttribute("aria-disabled")).toBeNull();
  });

  it("utan undertext står ordet pausad", async () => {
    const rader = await skriv(await rita({ medlemmar: MEDLEMMAR.map((m) => (m.userId === "agent_p" ? { ...m, undertext: undefined } : m)) }), "@Cla");
    expect(rader[0].textContent).toContain("pausad");
  });

  it("⛔ tryck, Enter och Tab väljer den inte", async () => {
    const ruta = await rita();
    const rader = await skriv(ruta, "@Cla");
    fireEvent.mouseDown(rader[0]);
    expect(ruta.value).toBe("@Cla");
    fireEvent.keyDown(ruta, { key: "Tab" });
    expect(ruta.value).toBe("@Cla");
    await skriv(ruta, "@Clau");
    fireEvent.keyDown(ruta, { key: "Enter" });
    expect(ruta.value).toBe("@Clau");
    expect(screen.queryByRole("listbox", { name: "Nämn någon" })).toBeNull();
  });

  it("⛔ pilarna går förbi den", async () => {
    const ruta = await rita();
    await skriv(ruta, "@");
    const vald = () => document.querySelector('[role="option"][aria-selected="true"]')?.getAttribute("data-forslag");
    for (let i = 0; i < 3; i += 1) fireEvent.keyDown(ruta, { key: "ArrowDown" });
    expect(vald()).toBe("bo");
    fireEvent.keyDown(ruta, { key: "ArrowUp" });
    expect(vald()).toBe("alla");
  });

  it("en API-agent i flerOmnamnbara kan vara pausad på samma sätt", async () => {
    const rader = await skriv(await rita({ flerOmnamnbara: [{ userId: "k", namn: "Nyckeln", pausad: true, undertext: "Pausad av ägaren" }] }), "@Ny");
    expect(rader[0].getAttribute("aria-disabled")).toBe("true");
    expect(rader[0].textContent).toContain("Pausad av ägaren");
  });
});

describe("samtalslistan, rubriken och nytt meddelande", () => {
  const lista = async (/** @type {Record<string, any>} */ extra = {}) => {
    const kalla = createMemorySource({});
    const s = /** @type {any} */ (createSamtalskalla({ kalla, omnamnanden: true, amnen: true }));
    await s.oppnaGrupp({ groupId: "g", uid: "anna" });
    for (const agent of ["agent_p", "agent_g"]) {
      const samtal = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: agent, slag: "agent" });
      await s.skicka(samtal.id, { text: "Hej", av: "anna" });
    }
    return render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={MEDLEMMAR} {...extra} />);
  };

  it("⛔ agentens rad i listan säger pausen och har ett nedtonat märke, de andra är som förut", async () => {
    const { container } = await lista();
    await waitFor(() => expect(container.querySelector('[data-agentrad="agent_p"]')).not.toBeNull());
    const rad = /** @type {HTMLElement} */ (container.querySelector('[data-agentrad="agent_p"]'));
    expect(rad.textContent).toMatch(/^Claude, pausad till kl 9: budgeten är slut/);
    expect(rad.querySelector("[data-agent-pausad]")).not.toBeNull();
    expect(container.querySelectorAll("[data-agent-pausad]")).toHaveLength(1);
    expect(container.querySelector('[data-agentrad="agent_g"]')?.textContent).toMatch(/^Grok, (?!pausad)/);
  });

  it("⛔ agentens egen sida säger det under namnet", async () => {
    const { container } = await lista({ valtAgent: "agent_p" });
    const rubrik = await screen.findByRole("heading", { name: "Claude" });
    expect(rubrik.parentElement?.textContent).toContain("pausad till kl 9: budgeten är slut");
    expect(container.querySelectorAll("[data-agent-pausad]").length).toBeGreaterThan(0);
  });

  it("⛔ nytt meddelande visar pausen under namnet, och agenten går att välja", async () => {
    await lista({ nytt: true });
    const val = await screen.findByRole("checkbox", { name: "Claude, pausad till kl 9: budgeten är slut" }).catch(() => screen.getByRole("radio", { name: "Claude, pausad till kl 9: budgeten är slut" }));
    expect(val.querySelector("[data-pausrad]")?.textContent).toBe("Pausad till kl 9: budgeten är slut");
    fireEvent.click(val);
    expect(val).toHaveAttribute("aria-checked", "true");
  });

  it("⛔ i samtalet står pausen där det annars står vem som ser det, och utan paus är raden som förut", async () => {
    const kalla = createMemorySource({});
    const s = /** @type {any} */ (createSamtalskalla({ kalla, omnamnanden: true, amnen: true }));
    for (const [agent, vantat] of /** @type {const} */ ([["agent_p", /pausad till kl 9: budgeten är slut/i], ["agent_g", null]])) {
      const samtal = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: agent, slag: "agent" });
      await s.skicka(samtal.id, { text: "Hej", av: "anna" });
      const { container, unmount } = render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={MEDLEMMAR} valt={samtal.id} />);
      await waitFor(() => expect(container.querySelector("[data-ops-samtal] [data-privat-rad]")).not.toBeNull());
      const rad = container.querySelector("[data-ops-samtal] [data-privat-rad]")?.textContent ?? "";
      if (vantat) expect(rad).toMatch(vantat);
      else expect(rad).not.toMatch(/pausad/i);
      unmount();
    }
  });
});

describe("märket", () => {
  it("pausad tonar ned bild och antenn, och namnet säger det", () => {
    render(<OpsAgentMarke name="Claude" imageUrl="https://exempel.test/a.png" pausad />);
    const m = screen.getByRole("img", { name: "Claude, pausad" });
    expect(m.className).toContain("opacity-50");
    expect(m.querySelector("[data-agentantenn]")).toBeTruthy();
  });

  it("OpsIdentity för vidare pausad, och utan den är märket som förut", () => {
    render(
      <>
        <OpsIdentity agent name="Claude" seed="c" pausad />
        <OpsIdentity agent name="Grok" seed="g" />
      </>,
    );
    expect(screen.getByRole("img", { name: "Claude, pausad" })).toBeTruthy();
    const g = screen.getByRole("img", { name: "Grok" });
    expect(g.className).not.toContain("opacity-50");
    expect(g.hasAttribute("data-agent-pausad")).toBe(false);
  });
});

describe("mottagarväljaren", () => {
  const rader = (/** @type {any} */ lista) => render(<OpsMottagare lage="arende" medlemmar={lista} uid="anna" value={null} onChange={vi.fn()} />);

  it("pausad rad bär undertexten och ett nedtonat märke, och går att välja", () => {
    const onChange = vi.fn();
    render(<OpsMottagare lage="person" medlemmar={MEDLEMMAR} uid="anna" value={null} onChange={onChange} />);
    const rad = screen.getByRole("radio", { name: /Claude/ });
    expect(rad.textContent).toContain("Pausad till kl 9");
    expect(rad.querySelector("[data-agent-pausad]")).toBeTruthy();
    fireEvent.click(rad);
    expect(onChange).toHaveBeenCalledWith({ slag: "agent", uid: "agent_p" });
  });

  it("pausad utan undertext säger Pausad, och en person kan ha en undertext", () => {
    rader([{ userId: "agent_p", namn: "Claude", typ: "agent", pausad: true }, { userId: "bo", namn: "Bo", undertext: "Ledig i dag" }]);
    expect(screen.getByRole("radio", { name: /Claude/ }).textContent).toBe("ClaudePausad");
    expect(screen.getByRole("radio", { name: /Bo/ }).textContent).toContain("Ledig i dag");
  });
});
