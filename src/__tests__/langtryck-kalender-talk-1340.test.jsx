import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";
import { useTalk } from "../components/OpsTalk.jsx";
import { OpsIconLink } from "../components/OpsIconLink.jsx";
import { LANGTRYCK_HALLNING_MS, LANGTRYCK_MS } from "../lib/apparark.js";

/**
 * Långtryck, andra skivan (cllp/lifehub.app#1340): kalenderns dagruta och TALK-knappen går genom `useLangtryck`.
 *
 * ⛔ Kalendern hade en egen timer sammanflätad med svepet, TALK en egen. De hade samma tal men varken synlig hållning eller tangentbord. Svepet är det som inte
 * får gå sönder: ett drag över flera dagar ska fortfarande välja ett intervall, och ett långtryck ska fortfarande öppna snabbtitten, utan att det ena tar det andras gest.
 */

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const tid = (/** @type {number} */ ms) => act(() => void vi.advanceTimersByTime(ms));
const flush = () => act(async () => {});

describe("kalenderns dagruta", () => {
  const ruta = (/** @type {string} */ dag) => /** @type {HTMLElement} */ (document.querySelector(`[data-cal-day="${dag}"]`));
  const rendera = () => render(<OpsCalendar entries={[]} ariaLabel="Kalender" today={new Date(2026, 9, 5)} monthsBack={0} monthsForward={1} />);
  // jsdom saknar PointerEvent, och `fireEvent.pointerDown` tappar då `clientX`: rörelsegränsen provas med riktiga koordinater.
  const ner = (/** @type {HTMLElement} */ el, x = 10) => {
    const ev = new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: x, clientY: 10, button: 0 });
    Object.defineProperty(ev, "pointerId", { value: 1 });
    Object.defineProperty(ev, "pointerType", { value: "touch" });
    act(() => void el.dispatchEvent(ev));
  };

  it("visar att den hålls in efter hållningstiden, och släpper det när fingret lyfts", () => {
    rendera();
    ner(ruta("2026-10-12"));
    tid(LANGTRYCK_HALLNING_MS - 1);
    expect(ruta("2026-10-12").hasAttribute("data-haller")).toBe(false);
    tid(1);
    expect(ruta("2026-10-12").hasAttribute("data-haller")).toBe(true);
    fireEvent.pointerUp(ruta("2026-10-12"), { pointerId: 1 });
    expect(ruta("2026-10-12").hasAttribute("data-haller")).toBe(false);
  });

  it("dagrutan bär långtryckets klass och namnger tangenten", () => {
    rendera();
    expect(ruta("2026-10-12").className).toContain("[-webkit-touch-callout:none]");
    expect(ruta("2026-10-12").className).toContain("data-[haller]:scale-[0.97]");
    expect(ruta("2026-10-12").getAttribute("aria-keyshortcuts")).toBe("Shift+F10");
  });

  it("Shift+F10 på en dag öppnar snabbtitten för just den dagen, utan att välja den", () => {
    rendera();
    ruta("2026-10-14").focus();
    fireEvent.keyDown(ruta("2026-10-14"), { key: "F10", shiftKey: true });
    expect(document.querySelector("[data-snabbtitt]")).not.toBeNull();
    expect(document.querySelector("[data-dagpanel]")).toBeNull();
  });

  it("ett långtryck öppnar snabbtitten, och klicket efter släppet väljer ingen dag", () => {
    rendera();
    ner(ruta("2026-10-12"));
    tid(LANGTRYCK_MS);
    fireEvent.pointerUp(ruta("2026-10-12"), { pointerId: 1 });
    fireEvent.click(ruta("2026-10-12"));
    expect(document.querySelector("[data-snabbtitt]")).not.toBeNull();
    expect(document.querySelector("[data-dagpanel]")).toBeNull();
  });

  it("⛔ klicket efter ett långtryck äter inte nästa riktiga tryck (ingen kvarglömd svälj-flagga)", () => {
    rendera();
    ner(ruta("2026-10-12"));
    tid(LANGTRYCK_MS);
    fireEvent.pointerUp(ruta("2026-10-12"), { pointerId: 1 });
    fireEvent.click(ruta("2026-10-12"));
    // Ett nytt, vanligt tryck på en annan dag väljer den.
    ner(ruta("2026-10-15"));
    fireEvent.pointerUp(ruta("2026-10-15"), { pointerId: 1 });
    fireEvent.click(ruta("2026-10-15"));
    expect(ruta("2026-10-15").getAttribute("aria-pressed")).toBe("true");
  });

  it("⛔ SVEPET: ett drag över flera dagar väljer ett intervall, och långtrycket avbryts av draget", () => {
    rendera();
    const a = ruta("2026-10-12");
    ner(a, 10);
    tid(100);
    // Dragen flyttar sig över 12 px och över på en annan ruta.
    const b = ruta("2026-10-14");
    const sparad = document.elementFromPoint;
    document.elementFromPoint = () => b;
    try {
      const ev = new MouseEvent("pointermove", { bubbles: true, clientX: 60, clientY: 10 });
      Object.defineProperty(ev, "pointerId", { value: 1 });
      act(() => void document.dispatchEvent(ev));
      // Hela hålltiden går: ett avbrutet långtryck öppnar ingen snabbtitt.
      tid(LANGTRYCK_MS * 2);
      expect(document.querySelector("[data-snabbtitt]")).toBeNull();
      expect(a.hasAttribute("data-haller")).toBe(false);
      const upp = new MouseEvent("pointerup", { bubbles: true, clientX: 60, clientY: 10 });
      Object.defineProperty(upp, "pointerId", { value: 1 });
      act(() => void document.dispatchEvent(upp));
    } finally {
      document.elementFromPoint = sparad;
    }
    for (const d of ["2026-10-12", "2026-10-13", "2026-10-14"]) expect(ruta(d).getAttribute("aria-pressed"), d).toBe("true");
  });

  it("ett vanligt tryck väljer dagen som förut", () => {
    rendera();
    ner(ruta("2026-10-12"));
    tid(100);
    fireEvent.pointerUp(ruta("2026-10-12"), { pointerId: 1 });
    fireEvent.click(ruta("2026-10-12"));
    expect(ruta("2026-10-12").getAttribute("aria-pressed")).toBe("true");
    expect(document.querySelector("[data-snabbtitt]")).toBeNull();
  });
});

describe("TALK-knappen", () => {
  function falskInspelare() {
    return {
      starta: vi.fn(() => Promise.resolve()),
      stoppa: vi.fn(() => Promise.resolve({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 1 })),
      kasta: vi.fn(),
      niva: () => 0.5,
    };
  }
  /** @param {ReturnType<typeof falskInspelare>} insp @param {() => void} onKlick */
  function Knapp({ insp, onKlick }) {
    const t = useTalk({ onTalk: async () => {}, onKlick, inspelare: insp, igenkanning: false });
    return <button type="button" data-testid="mik" data-lage={t.lage} {...t.knapp} />;
  }
  const mik = () => screen.getByTestId("mik");

  it("håller man inne spelar den in efter samma hålltid som allt annat, och visar hållningen medan man håller", async () => {
    const insp = falskInspelare();
    render(<Knapp insp={insp} onKlick={vi.fn()} />);
    fireEvent.pointerDown(mik(), { button: 0 });
    tid(LANGTRYCK_HALLNING_MS);
    expect(mik().hasAttribute("data-haller")).toBe(true);
    tid(LANGTRYCK_MS - LANGTRYCK_HALLNING_MS - 1);
    expect(insp.starta).not.toHaveBeenCalled();
    tid(1);
    await flush();
    expect(insp.starta).toHaveBeenCalledTimes(1);
    expect(mik().getAttribute("data-lage")).toBe("haller");
  });

  it("ett kort tryck är fortfarande ett tryck och spelar inte in", async () => {
    const insp = falskInspelare();
    const onKlick = vi.fn();
    render(<Knapp insp={insp} onKlick={onKlick} />);
    fireEvent.pointerDown(mik(), { button: 0 });
    tid(100);
    fireEvent.pointerUp(mik());
    tid(LANGTRYCK_MS * 2);
    await flush();
    expect(onKlick).toHaveBeenCalledTimes(1);
    expect(insp.starta).not.toHaveBeenCalled();
    expect(mik().hasAttribute("data-haller")).toBe(false);
  });

  it("⛔ en tumme som rullar medan man pratar avbryter inte: den spelar in och släppet är inget tryck", async () => {
    const insp = falskInspelare();
    const onKlick = vi.fn();
    render(<Knapp insp={insp} onKlick={onKlick} />);
    const ner = new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: 10, clientY: 10, button: 0 });
    act(() => void mik().dispatchEvent(ner));
    act(() => void document.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 40, clientY: 30 })));
    tid(LANGTRYCK_MS);
    await flush();
    expect(insp.starta).toHaveBeenCalledTimes(1);
    expect(onKlick).not.toHaveBeenCalled();
  });

  it("Shift+F10 startar inspelningen utan att något hålls, och namnger tangenten", async () => {
    const insp = falskInspelare();
    const onKlick = vi.fn();
    render(<Knapp insp={insp} onKlick={onKlick} />);
    expect(mik().getAttribute("aria-keyshortcuts")).toBe("Shift+F10");
    fireEvent.keyDown(mik(), { key: "F10", shiftKey: true });
    await flush();
    expect(insp.starta).toHaveBeenCalledTimes(1);
    expect(mik().getAttribute("data-lage")).toBe("haller");
    expect(onKlick).not.toHaveBeenCalled();
  });

  it("Enter är fortfarande ett vanligt tryck", async () => {
    const insp = falskInspelare();
    const onKlick = vi.fn();
    render(<Knapp insp={insp} onKlick={onKlick} />);
    fireEvent.click(mik());
    expect(onKlick).toHaveBeenCalledTimes(1);
    expect(insp.starta).not.toHaveBeenCalled();
  });
});

describe("länkar med långtryck", () => {
  it("⛔ en länk med ett långtryck bär klassen som stoppar iOS förhandsvisning, och en utan gör det inte", () => {
    render(
      <>
        <OpsIconLink href="/med" label="Med" icon={<span />} langtryck={{ etikett: "Ny", onLangtryck: () => {} }} />
        <OpsIconLink href="/utan" label="Utan" icon={<span />} />
      </>,
    );
    expect(document.querySelector('a[href="/med"]')?.className).toContain("[-webkit-touch-callout:none]");
    expect(document.querySelector('a[href="/utan"]')?.className ?? "").not.toContain("[-webkit-touch-callout:none]");
  });
});
