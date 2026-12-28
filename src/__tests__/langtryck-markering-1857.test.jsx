import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { HALLER_SIDAN, useLangtryck } from "../components/useLangtryck.js";
import { LANGTRYCK_MS } from "../lib/apparark.js";

/**
 * Ett långt tryck markerar ingen text på sidan (cllp/lifehub.app#1857).
 *
 * ⛔ CP 2026-12-29, SessionStudio på iPhone: "Långpress på mikrofon markerar i web." Knappen gick inte att markera, så iOS markerade närmaste text som gick.
 */

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** @param {{ pa: () => void }} p */
function Yta({ pa }) {
  const { handelser } = useLangtryck({ onLangtryck: pa });
  return <button type="button" {...handelser}>Mikrofon</button>;
}
/** @param {string} typ @param {{ pekare?: string, x?: number }} [v] */
function peka(typ, { pekare = "touch", x = 40 } = {}) {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: x, clientY: 40, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: pekare });
  act(() => void screen.getByRole("button").dispatchEvent(ev));
}
const halls = () => document.documentElement.hasAttribute(HALLER_SIDAN);

describe("sidan medan ett finger håller", () => {
  it("går inte att markera från att fingret läggs ned tills det lyfts", () => {
    render(<Yta pa={vi.fn()} />);
    expect(halls()).toBe(false);
    peka("pointerdown");
    expect(halls()).toBe(true);
    act(() => void vi.advanceTimersByTime(LANGTRYCK_MS));
    expect(halls()).toBe(true);
    peka("pointerup");
    expect(halls()).toBe(false);
  });

  it("släpper en markering som redan gjorts när långtrycket nås", () => {
    const pa = vi.fn();
    render(<><p>Text bakom</p><Yta pa={pa} /></>);
    window.getSelection()?.selectAllChildren(screen.getByText("Text bakom"));
    expect(String(window.getSelection())).toBe("Text bakom");
    peka("pointerdown");
    act(() => void vi.advanceTimersByTime(LANGTRYCK_MS));
    expect(pa).toHaveBeenCalledTimes(1);
    expect(window.getSelection()?.rangeCount).toBe(0);
  });

  it("går att markera igen när fingret börjar rulla, när trycket avbryts och när ytan försvinner", () => {
    const vy = render(<Yta pa={vi.fn()} />);
    peka("pointerdown");
    peka("pointermove", { x: 90 });
    expect(halls()).toBe(false);
    peka("pointerdown");
    peka("pointercancel");
    expect(halls()).toBe(false);
    peka("pointerdown");
    vy.unmount();
    expect(halls()).toBe(false);
  });

  it("musen berörs inte, den markerar bara när den dras", () => {
    render(<Yta pa={vi.fn()} />);
    peka("pointerdown", { pekare: "mouse" });
    expect(halls()).toBe(false);
    peka("pointerup", { pekare: "mouse" });
  });

  it("temat ritar attributet, och skrivfälten är undantagna", () => {
    const css = readFileSync(resolve(process.cwd(), "tokens/tokens.css"), "utf8");
    const regel = css.slice(css.indexOf(`[${HALLER_SIDAN}]`));
    expect(regel.slice(0, 260)).toMatch(/:not\(input, textarea/);
    expect(regel.slice(0, 260)).toMatch(/-webkit-user-select: none/);
  });
});
