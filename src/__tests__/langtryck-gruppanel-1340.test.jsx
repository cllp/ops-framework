import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { OpsGruppanel } from "../components/OpsGruppanel.jsx";
import { OpsGruppanelGlas } from "../components/OpsGruppanelGlas.jsx";

/*
 * cllp/lifehub.app#1340: håll in en gruppraden och få samma val som knapparna på den, när de finns.
 */

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** @param {Element} el @param {string} typ */
function peka(el, typ) {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: 30, clientY: 40, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: "touch" });
  act(() => {
    el.dispatchEvent(ev);
  });
}
function hall(el) {
  vi.useFakeTimers();
  peka(el, "pointerdown");
  act(() => {
    vi.advanceTimersByTime(LANGTRYCK_MS + 10);
  });
  peka(el, "pointerup");
  vi.useRealTimers();
}
const val = async () => (await screen.findAllByRole("menuitem")).map((m) => m.textContent);

const GRUPPER = [
  { id: "g1", namn: "Claes", roll: /** @type {const} */ ("agare") },
  { id: "g2", namn: "Dev", roll: /** @type {const} */ ("medlem") },
];

/** @param {Partial<Parameters<typeof OpsGruppanel>[0]>} [p] */
const rita = (p = {}) => render(<OpsGruppanel grupper={GRUPPER} aktiv="g1" onValj={p.onValj ?? (() => {})} onInfo={p.onInfo} onRedigera={p.onRedigera} {...p} />);
const kort = (id) => /** @type {HTMLElement} */ (document.querySelector(`[data-gruppkort="${id}"]`));

describe("långtryck på gruppkortet", () => {
  it("ger appens åtgärder, info och pennan, och släppet väljer inte gruppen", async () => {
    const onValj = vi.fn();
    const onInfo = vi.fn();
    const fest = vi.fn();
    rita({ onValj, onInfo, onRedigera: () => {}, grupper: [{ ...GRUPPER[0], atgarder: [{ icon: <i />, label: "Publik sida", onClick: fest }] }] });
    const rad = kort("g1");
    hall(rad);
    fireEvent.click(rad);
    expect(await val()).toEqual(["Publik sida", "Visa grupp", "Redigera grupp"]);
    expect(onValj).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("menuitem", { name: "Visa grupp" }));
    expect(onInfo).toHaveBeenCalledWith("g1");
    expect(onValj).not.toHaveBeenCalled();
  });

  it("⛔ ett kort utan knappar har inget långtryck", () => {
    rita();
    hall(kort("g2"));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(kort("g2").hasAttribute("aria-keyshortcuts")).toBe(false);
  });

  it("Shift+F10 på kortet och högerklick ger samma val", async () => {
    rita({ onInfo: () => {} });
    const knapp = /** @type {HTMLElement} */ (kort("g2").querySelector("[data-gruppkort-val]"));
    fireEvent.keyDown(knapp, { key: "F10", shiftKey: true });
    expect(await val()).toEqual(["Visa grupp"]);
    cleanup();
    // En egen ritning: en kontextmeny direkt efter tangenten räknas som webbläsarens eko och sväljs.
    rita({ onInfo: () => {} });
    fireEvent.contextMenu(kort("g2"), { clientX: 10, clientY: 10 });
    expect(await val()).toEqual(["Visa grupp"]);
  });
});

describe("långtryck i gruppanelen på telefon", () => {
  it("raden man står i ger samma val som kugghjulet", async () => {
    window.matchMedia = /** @type {any} */ ((/** @type {string} */ q) => ({ matches: q.includes("47.99rem"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    const onValj = vi.fn();
    render(<OpsGruppanelGlas oppen onOppen={() => {}} grupper={GRUPPER} aktiv="g1" onValj={onValj} onRedigera={() => {}} />);
    const knapp = await screen.findByRole("button", { name: "Claes" });
    hall(knapp);
    fireEvent.click(knapp);
    expect(await val()).toEqual(["Inställningar för Claes"]);
    expect(onValj).not.toHaveBeenCalled();
    delete window.matchMedia;
  });
});
