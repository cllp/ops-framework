import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { useLangtryck, LANGTRYCK_SYNS } from "../components/useLangtryck.js";
import { LANGTRYCK_HALLNING_MS, LANGTRYCK_MS } from "../lib/apparark.js";
import { LANGTRYCK_MS as TALK_MS } from "../lib/talk.js";
import * as ramverket from "../index.js";

/**
 * En hålltid och synlig hållning (cllp/lifehub.app#1340, första skivan).
 *
 * ⛔ Appen svalde klicket vid 450 ms men menyn öppnades först vid 500 (två hålltider), och på iPhone, som saknar `navigator.vibrate`, syntes ingenting medan
 * fingret höll. Kroken sätter `data-haller` på ytan efter `LANGTRYCK_HALLNING_MS` och tar bort det när fingret lyfts.
 */

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** @param {{ pa: () => void }} p */
function Yta({ pa }) {
  const { handelser } = useLangtryck({ onLangtryck: pa });
  return <div data-testid="yta" {...handelser}>rad</div>;
}
const yta = () => screen.getByTestId("yta");
/** @param {EventTarget} el @param {string} typ @param {{ x?: number }} [v] */
function peka(el, typ, { x = 40 } = {}) {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: x, clientY: 40, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: "touch" });
  act(() => {
    el.dispatchEvent(ev);
  });
}
const tid = (/** @type {number} */ ms) => act(() => void vi.advanceTimersByTime(ms));

describe("en hålltid", () => {
  it("talk.js och apparark.js har samma tal, och det är det som kroken använder", () => {
    expect(TALK_MS).toBe(LANGTRYCK_MS);
    expect(ramverket.LANGTRYCK_MS).toBe(LANGTRYCK_MS);
    const pa = vi.fn();
    render(<Yta pa={pa} />);
    peka(yta(), "pointerdown");
    tid(LANGTRYCK_MS - 1);
    expect(pa).not.toHaveBeenCalled();
    tid(1);
    expect(pa).toHaveBeenCalledTimes(1);
  });

  it("kroken och dess byggstenar är publika", () => {
    for (const namn of ["useLangtryck", "LANGTRYCK_KLASS", "LANGTRYCK_SYNS", "LANGTRYCK_HALLNING_MS"]) expect(ramverket[namn], namn).toBeDefined();
  });
});

describe("synlig hållning", () => {
  it("syns först efter hållningstiden, och inte på ett tryck som släpps dessförinnan", () => {
    render(<Yta pa={vi.fn()} />);
    peka(yta(), "pointerdown");
    tid(LANGTRYCK_HALLNING_MS - 1);
    expect(yta().hasAttribute("data-haller")).toBe(false);
    tid(1);
    expect(yta().hasAttribute("data-haller")).toBe(true);
  });

  it("ligger kvar när långtrycket nåtts och försvinner när fingret lyfts", () => {
    render(<Yta pa={vi.fn()} />);
    peka(yta(), "pointerdown");
    tid(LANGTRYCK_MS + 50);
    expect(yta().hasAttribute("data-haller")).toBe(true);
    peka(document, "pointerup");
    expect(yta().hasAttribute("data-haller")).toBe(false);
  });

  it("försvinner när fingret rör sig (det rullar) och när trycket avbryts", () => {
    render(<Yta pa={vi.fn()} />);
    peka(yta(), "pointerdown");
    tid(LANGTRYCK_HALLNING_MS);
    peka(document, "pointermove", { x: 80 });
    expect(yta().hasAttribute("data-haller")).toBe(false);
    peka(yta(), "pointerdown");
    tid(LANGTRYCK_HALLNING_MS);
    peka(document, "pointercancel");
    expect(yta().hasAttribute("data-haller")).toBe(false);
  });

  it("ritas av LANGTRYCK_SYNS", () => {
    expect(LANGTRYCK_SYNS).toContain("data-[haller]:scale-");
  });

  it("en yta utan genväg får aldrig attributet", () => {
    render(<Yta pa={/** @type {any} */ (null)} />);
    peka(yta(), "pointerdown");
    tid(LANGTRYCK_MS + 50);
    expect(yta().hasAttribute("data-haller")).toBe(false);
  });
});
