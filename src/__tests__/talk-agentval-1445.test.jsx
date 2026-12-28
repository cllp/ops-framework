import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

/*
 * Agent som delad knapp (cllp/lifehub.app#1445, CP 2026-12-19): knappen bär förvalets namn, med fler än ett val står en chevron i samma knapp som öppnar
 * listan, och ett val där skickar det sagda till just den agenten, bara den gången. Utan `talk.agenter` är det som förut.
 */

function falskInspelare() {
  return {
    starta: vi.fn(() => Promise.resolve()),
    stoppa: vi.fn(() => Promise.resolve({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 2 })),
    kasta: vi.fn(),
    niva: () => 0.5,
  };
}
/** @param {string[]} meningar */
function falskIgenkanning(meningar) {
  const stoppa = vi.fn();
  for (const m of meningar) stoppa.mockResolvedValueOnce(m);
  stoppa.mockResolvedValue("");
  return { starta: vi.fn(), stoppa, kasta: vi.fn() };
}

const fasta = { idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } };
const flush = () => act(async () => {});
const falt = () => screen.queryByRole("dialog", { name: "TALK" });
const huvudMikrofon = () => /** @type {HTMLElement} */ (document.querySelector("[data-talk-huvud]"));
const SAGT = "Boka rep med bandet.";
const AGENTER = [
  { id: "claude", namn: "Claude" },
  { id: "grok", namn: "Grok" },
];

/** @param {{ talk?: any, sprak?: string }} [val] */
function Skal({ talk = {}, sprak } = {}) {
  const t = { onTalk: vi.fn(async () => {}), inspelare: falskInspelare(), igenkanning: falskIgenkanning([SAGT]), ...talk };
  const skal = (
    <OpsAppShell brand="Ops" fasta={fasta} moduler={[]} activeHref="/" talk={t}>
      <p>innehåll</p>
    </OpsAppShell>
  );
  render(sprak ? <OpsSprakProvider sprak={sprak}>{skal}</OpsSprakProvider> : skal);
  return t;
}

async function prata() {
  fireEvent.click(huvudMikrofon());
  await flush();
  fireEvent.click(screen.getByRole("button", { name: /^(Klar|Done)/ }));
  await flush();
}

afterEach(cleanup);

describe("Agent med val (cllp/lifehub.app#1445)", () => {
  it("knappen bär förvalets namn, och ett tryck skickar dit direkt med dess id", async () => {
    const onAgent = vi.fn(async () => {});
    Skal({ talk: { onAgent, agenter: AGENTER, agentForval: "grok" } });
    await prata();
    expect(screen.queryByRole("button", { name: "Agent" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Grok" }));
    await flush();
    expect(onAgent).toHaveBeenCalledTimes(1);
    expect(onAgent).toHaveBeenCalledWith(SAGT, "grok");
  });

  it("saknas agentForval är första valet förval", async () => {
    const onAgent = vi.fn(async () => {});
    Skal({ talk: { onAgent, agenter: AGENTER } });
    await prata();
    fireEvent.click(screen.getByRole("button", { name: "Claude" }));
    await flush();
    expect(onAgent).toHaveBeenCalledWith(SAGT, "claude");
  });

  it("med ett val finns ingen chevron, och knappen skickar dit", async () => {
    const onAgent = vi.fn(async () => {});
    Skal({ talk: { onAgent, agenter: [AGENTER[0]] } });
    await prata();
    expect(document.querySelector("[data-talk-agentlista]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Claude" }));
    await flush();
    expect(onAgent).toHaveBeenCalledWith(SAGT, "claude");
  });

  it("med två val öppnar chevronen listan (aria-haspopup, aria-expanded), och ett val i den skickar dit bara den gången", async () => {
    const onAgent = vi.fn(async () => {});
    Skal({ talk: { onAgent, agenter: AGENTER, agentForval: "claude" } });
    await prata();
    const chevron = screen.getByRole("button", { name: "Välj agent" });
    expect(chevron.getAttribute("aria-haspopup")).toBe("menu");
    expect(chevron.getAttribute("aria-expanded")).toBe("false");
    expect(onAgent).not.toHaveBeenCalled();
    fireEvent.pointerDown(chevron);
    fireEvent.click(chevron);
    await flush();
    expect(chevron.getAttribute("aria-expanded")).toBe("true");
    const lista = screen.getByRole("menu", { name: "Välj agent" });
    expect(within(lista).getAllByRole("menuitem").map((x) => x.textContent)).toEqual(["Claude", "Grok"]);
    fireEvent.click(within(lista).getByRole("menuitem", { name: "Grok" }));
    await flush();
    expect(onAgent).toHaveBeenCalledTimes(1);
    expect(onAgent).toHaveBeenCalledWith(SAGT, "grok");
    expect(falt()).toBeNull();
  });

  it("agentens ikon står före namnet i listan, och namnet är bara namnet (cllp/lifehub.app#1853)", async () => {
    Skal({ talk: { onAgent: vi.fn(), agenter: AGENTER.map((a) => ({ ...a, ikon: <svg data-bild={a.id} /> })) } });
    await prata();
    const knapp = screen.getByRole("button", { name: AGENTER[0].namn });
    expect(knapp.querySelector(`[data-talk-valikon] [data-bild="${AGENTER[0].id}"]`), "knappen bär den valda agentens bild").toBeTruthy();
    const chevron = screen.getByRole("button", { name: "Välj agent" });
    fireEvent.pointerDown(chevron);
    fireEvent.click(chevron);
    await flush();
    for (const a of AGENTER) expect(screen.getByRole("menuitem", { name: a.namn }).querySelector(`[aria-hidden="true"] [data-bild="${a.id}"]`)).toBeTruthy();
  });

  it("chevronen heter Choose agent på engelska", async () => {
    Skal({ sprak: "en", talk: { onAgent: vi.fn(), agenter: AGENTER } });
    await prata();
    expect(screen.getByRole("button", { name: "Choose agent" })).toBeTruthy();
  });

  it("utan agenter är det som förut: knappen heter Agent och onAgent får bara texten", async () => {
    const onAgent = vi.fn(async () => {});
    Skal({ talk: { onAgent } });
    await prata();
    expect(document.querySelector("[data-talk-agentlista]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Agent" }));
    await flush();
    expect(onAgent).toHaveBeenCalledWith(SAGT);
    expect(onAgent.mock.calls[0]).toHaveLength(1);
  });

  it("felformade agenter kastar vid uppstart", () => {
    const konsol = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const bas = { onTalk: vi.fn(), onAgent: vi.fn() };
      const skal = (/** @type {any} */ talk) => render(<OpsAppShell brand="Ops" fasta={fasta} moduler={[]} activeHref="/" talk={talk}><p>x</p></OpsAppShell>);
      expect(() => skal({ ...bas, agenter: [{ id: "a" }] })).toThrow(/agenter/);
      expect(() => skal({ ...bas, agenter: [{ id: "a", namn: "A" }, { id: "a", namn: "B" }] })).toThrow(/unika/);
      expect(() => skal({ ...bas, agenter: AGENTER, agentForval: 3 })).toThrow(/agentForval/);
    } finally {
      konsol.mockRestore();
    }
  });
});
