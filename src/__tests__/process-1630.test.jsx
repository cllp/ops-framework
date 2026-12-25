import { useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { OpsProcess } from "../components/OpsProcess.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { pekhandelser } from "./hjalp/greppdragning.js";

/*
 * En process, stegen i ordning (cllp/lifehub.app#1630). jsdom har ingen layout: korten får sina mått av provet. Att processen ligger lodrätt på
 * 390 px och vågrätt på 1280, och att fingret drar steget, mäts i Chromium av `scripts/check-process.mjs`.
 */

beforeAll(pekhandelser);
afterEach(() => {
  vi.restoreAllMocks();
  // @ts-ignore jsdom har ingen, provet sätter den
  delete document.elementFromPoint;
});

const BOKFORING = [
  { id: "a", namn: "Kvitton", text: "Samlar in", vem: "Ekonomiagenten" },
  { id: "b", namn: "Oklart", text: "Svarar på frågorna", vem: "Anna" },
  { id: "c", namn: "Godkänn", text: "Säger ja", vem: "Du" },
];

/** Appens del: utkastet. @param {{ start?: any[], onOppna?: any, lagt?: any }} p */
function Utkast({ start = BOKFORING, onOppna, lagt }) {
  const [steg, setSteg] = useState(start);
  return (
    <OpsProcess
      steg={steg}
      ariaLabel="Månaden"
      onOppna={onOppna}
      andra={{
        onOrdning: (ids) => setSteg(ids.map((id) => /** @type {any} */ (steg.find((s) => s.id === id)))),
        onLaggTill: (i) => {
          lagt?.(i);
          setSteg([...steg.slice(0, i), { id: `ny${steg.length}`, namn: "Nytt" }, ...steg.slice(i)]);
        },
        onTaBort: (id) => setSteg(steg.filter((s) => s.id !== id)),
      }}
    />
  );
}

const ordning = () => [...document.querySelectorAll("[data-process-steg]")].map((el) => el.getAttribute("data-process-steg"));
const menyn = (/** @type {string} */ namn) => {
  fireEvent.click(screen.getByRole("button", { name: `Åtgärder för ${namn}` }));
  return within(screen.getByRole("menu", { name: namn }));
};

/** Drar ett steg till en höjd. Varje rad är 52 px hög och har 32 px under sig. */
function dra(/** @type {string} */ id, /** @type {number} */ y, slapp = true) {
  ordning().forEach((sid, i) => {
    const el = /** @type {HTMLElement} */ (document.querySelector(`[data-drag-kort="${sid}"]`));
    el.getBoundingClientRect = () => /** @type {any} */ ({ top: i * 84, height: 52, left: 0, width: 300, right: 300, bottom: i * 84 + 52 });
  });
  // @ts-ignore jsdom har ingen
  document.elementFromPoint = () => document.querySelector("[data-drag-kolumn]");
  fireEvent.pointerDown(/** @type {Element} */ (document.querySelector(`[data-process-grepp="${id}"]`)), { pointerId: 1, button: 0, clientX: 280, clientY: 10 });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 280, clientY: y });
  if (slapp) fireEvent.pointerUp(window, { pointerId: 1, clientX: 280, clientY: y });
}

describe("OpsProcess, visning", () => {
  it("ritar stegen i ordning med namn, vad som händer och vem, och en linje mellan dem men inte efter det sista", () => {
    render(<OpsProcess steg={BOKFORING} ariaLabel="Månaden" />);
    const rader = within(screen.getByRole("list", { name: "Månaden" })).getAllByRole("listitem");
    expect(rader.map((r) => r.textContent)).toEqual(["KvittonSamlar inEkonomiagenten", "OklartSvarar på frågornaAnna", "GodkännSäger jaDu"]);
    expect(rader.map((r) => r.querySelectorAll("[data-process-linje]").length)).toEqual([1, 1, 0]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("ett tryck öppnar steget, och skärmläsaren får texten, vem och läget som beskrivning", () => {
    const onOppna = vi.fn();
    render(<OpsProcess steg={[{ ...BOKFORING[0], lage: { text: "2 pågår" } }]} ariaLabel="Månaden" onOppna={onOppna} />);
    const knapp = screen.getByRole("button", { name: "Kvitton" });
    expect(knapp).toHaveAccessibleDescription("Samlar in Ekonomiagenten 2 pågår");
    fireEvent.click(knapp);
    expect(onOppna).toHaveBeenCalledWith("a");
  });

  it("innehållet under steget ligger utanför stegets knapp och har sina egna", () => {
    const onOppna = vi.fn();
    const eget = vi.fn();
    render(<OpsProcess steg={[{ ...BOKFORING[0], innehall: <button type="button" onClick={eget}>Hyran</button> }]} ariaLabel="Månaden" onOppna={onOppna} />);
    fireEvent.click(screen.getByRole("button", { name: "Hyran" }));
    expect(eget).toHaveBeenCalledOnce();
    expect(onOppna).not.toHaveBeenCalled();
  });

  it("följer komponentens egen bredd, inte skärmens", () => {
    const { container } = render(<OpsProcess steg={BOKFORING} ariaLabel="Månaden" />);
    expect(container.querySelector("[data-ops-process]")?.className).toContain("@container");
    expect(screen.getByRole("list").className).toContain("@3xl:grid");
    expect(container.innerHTML).not.toMatch(/(?:^|[\s"])(?:sm|md|lg):/);
  });

  it("utan steg ritas inget, och ett fel i stegen sägs", () => {
    const { container } = render(<OpsProcess steg={[]} ariaLabel="Månaden" />);
    expect(container.innerHTML).toBe("");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OpsProcess steg={[BOKFORING[0], BOKFORING[0]]} ariaLabel="Månaden" />)).toThrow(/två steg har id "a"/);
    expect(() => render(<OpsProcess steg={BOKFORING} ariaLabel="" />)).toThrow(/ariaLabel/);
  });
});

describe("OpsProcess, ändra", () => {
  it("menyn flyttar upp och ned och säger det, och första och sista steget har bara den väg som finns", () => {
    render(<Utkast />);
    const forsta = menyn("Kvitton");
    expect(forsta.queryByRole("menuitem", { name: "Flytta upp" })).toBeNull();
    fireEvent.click(forsta.getByRole("menuitem", { name: "Flytta ned" }));
    expect(ordning()).toEqual(["b", "a", "c"]);
    expect(screen.getByRole("status").textContent).toBe("Kvitton är steg 2 av 3");
    const sista = menyn("Godkänn");
    expect(sista.queryByRole("menuitem", { name: "Flytta ned" })).toBeNull();
    fireEvent.click(sista.getByRole("menuitem", { name: "Flytta upp" }));
    expect(ordning()).toEqual(["b", "c", "a"]);
  });

  it("menyn öppnas och används med tangentbordet, och Ta bort lämnar fokus på nästa steg", async () => {
    render(<Utkast />);
    const knapp = screen.getByRole("button", { name: "Åtgärder för Oklart" });
    knapp.focus();
    fireEvent.click(knapp);
    const poster = screen.getAllByRole("menuitem");
    expect(document.activeElement).toBe(poster[0]);
    fireEvent.keyDown(poster[0], { key: "End" });
    expect(document.activeElement?.textContent).toBe("Ta bort");
    await act(async () => {
      fireEvent.click(/** @type {Element} */ (document.activeElement));
    });
    expect(ordning()).toEqual(["a", "c"]);
    expect(screen.getByRole("status").textContent).toBe("Oklart är borttaget");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Åtgärder för Godkänn" }));
  });

  it("greppet drar steget: platsen visas medan man drar och ordningen byts vid släppet", () => {
    render(<Utkast />);
    dra("a", 130, false);
    expect(document.querySelectorAll("[data-process-mal]")).toHaveLength(1);
    expect(document.querySelector('[data-process-steg="b"] [data-process-mal]')).not.toBeNull();
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 280, clientY: 130 });
    expect(ordning()).toEqual(["b", "a", "c"]);
    dra("c", 2);
    expect(ordning()).toEqual(["c", "b", "a"]);
  });

  it("ett släpp på egen plats eller Escape ändrar ingenting", () => {
    render(<Utkast />);
    dra("b", 90);
    expect(ordning()).toEqual(["a", "b", "c"]);
    dra("a", 250, false);
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 280, clientY: 250 });
    expect(ordning()).toEqual(["a", "b", "c"]);
    expect(document.querySelector("[data-drag-skugga]")).toBeNull();
  });

  it("lägger in ett steg mellan två andra, och sist", () => {
    const lagt = vi.fn();
    render(<Utkast lagt={lagt} />);
    fireEvent.click(screen.getByRole("button", { name: "Lägg till ett steg efter Kvitton" }));
    expect(ordning()).toEqual(["a", "ny3", "b", "c"]);
    fireEvent.click(screen.getByRole("button", { name: "Lägg till ett steg" }));
    expect(lagt.mock.calls).toEqual([[1], [4]]);
  });

  it("en tom process går att börja på, och greppet står utanför tabbordningen", () => {
    render(<Utkast start={[]} />);
    expect(ordning()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Lägg till ett steg" }));
    expect(ordning()).toEqual(["ny0"]);
    const grepp = document.querySelector("[data-process-grepp]");
    expect(grepp?.getAttribute("aria-hidden")).toBe("true");
    expect(grepp?.hasAttribute("tabindex")).toBe(false);
  });

  it("orden följer appens språk", () => {
    render(
      <OpsSprakProvider sprak="en">
        <Utkast />
      </OpsSprakProvider>,
    );
    expect(screen.getByRole("button", { name: "Add a step after Kvitton" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Actions for Kvitton" }));
    expect(screen.getByRole("menuitem", { name: "Move down" })).toBeTruthy();
  });
});

/*
 * cllp/lifehub.app#1721: appen får fråga "Ta bort?" innan steget försvinner. Meddelandet och fokusflytten hör till att steget faktiskt
 * lämnat `steg`, inte till trycket i menyn.
 */
describe("OpsProcess, appen frågar innan steget tas bort", () => {
  /** @param {{ fraga: { svara?: (ja: boolean) => void } }} p */
  function Fragande({ fraga }) {
    const [steg, setSteg] = useState(BOKFORING);
    const [, ritaOm] = useState(0);
    return (
      <OpsProcess
        steg={[...steg]}
        ariaLabel="Månaden"
        andra={{
          onOrdning: (ids) => setSteg(ids.map((id) => /** @type {any} */ (steg.find((s) => s.id === id)))),
          onLaggTill: () => {},
          onTaBort: (id) => {
            fraga.svara = (ja) => (ja ? setSteg((nu) => nu.filter((s) => s.id !== id)) : ritaOm((n) => n + 1));
          },
        }}
      />
    );
  }

  const taBort = (/** @type {string} */ namn) => fireEvent.click(menyn(namn).getByRole("menuitem", { name: "Ta bort" }));

  it("säger ingenting och flyttar inte fokus förrän steget är borta, och inte alls efter Avbryt", () => {
    const fraga = /** @type {{ svara?: (ja: boolean) => void }} */ ({});
    render(<Fragande fraga={fraga} />);
    taBort("Oklart");
    expect(screen.getByRole("status").textContent).toBe("");
    const annan = screen.getByRole("button", { name: "Lägg till ett steg" });
    act(() => annan.focus());
    act(() => fraga.svara?.(false));
    expect(screen.getByRole("status").textContent).toBe("");
    expect(document.activeElement).toBe(annan);
    expect(ordning()).toEqual(["a", "b", "c"]);
  });

  it("säger det och flyttar fokus när appen svarat ja", () => {
    const fraga = /** @type {{ svara?: (ja: boolean) => void }} */ ({});
    render(<Fragande fraga={fraga} />);
    taBort("Oklart");
    act(() => fraga.svara?.(true));
    expect(screen.getByRole("status").textContent).toBe("Oklart är borttaget");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Åtgärder för Godkänn" }));
  });

  it("en annan ändring efter Avbryt glömmer det avbrutna borttaget", () => {
    const fraga = /** @type {{ svara?: (ja: boolean) => void }} */ ({});
    render(<Fragande fraga={fraga} />);
    taBort("Oklart");
    act(() => fraga.svara?.(false));
    fireEvent.click(menyn("Kvitton").getByRole("menuitem", { name: "Flytta ned" }));
    act(() => fraga.svara?.(true));
    expect(screen.getByRole("status").textContent).toBe("Kvitton är steg 2 av 3");
  });
});
