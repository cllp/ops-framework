import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";
import { OpsDetaljlageKontext } from "../components/detaljlage.js";

/**
 * cllp/lifehub.app#1792: en dag utifrån (`visaDag`), för en länk till en händelse.
 * ⛔ RÖTT MOT 0.359.0: propen fanns inte, ingen dag blev vald.
 */

const IDAG = new Date("2026-12-27T10:00:00Z");
const POSTER = [{ id: "a", date: "2026-12-29", title: "Gitarr nybörjare" }];

const orig = globalThis.ResizeObserver;
afterEach(() => {
  globalThis.ResizeObserver = orig;
  vi.restoreAllMocks();
});

const valda = (c) => [...c.querySelectorAll('[data-cal-day][aria-pressed="true"]')].map((e) => e.getAttribute("data-cal-day"));
const ruta = (c, d) => /** @type {HTMLElement} */ (c.querySelector(`[data-cal-day="${d}"]`));
const kalender = (props) => <OpsCalendar ariaLabel="Kalender" today={IDAG} entries={POSTER} {...props} />;

describe("⛔ visaDag (lifehub.app#1792)", () => {
  it("väljer dagen och dagpanelen visar dagens post", () => {
    const { container } = render(kalender({ visaDag: { datum: "2026-12-29", begaran: "n1" } }));
    expect(valda(container)).toEqual(["2026-12-29"]);
    expect(container.textContent).toContain("Gitarr nybörjare");
  });

  it("väljer dagen när den kommer senare, efter att händelserna lästs", () => {
    const { container, rerender } = render(kalender({}));
    expect(valda(container)).toEqual([]);
    rerender(kalender({ visaDag: { datum: "2026-12-29", begaran: "n1" } }));
    expect(valda(container)).toEqual(["2026-12-29"]);
  });

  it("väljer aldrig tillbaka efter att personen valt en annan dag, också vid nya poster", () => {
    const visa = { datum: "2026-12-29", begaran: "n1" };
    const { container, rerender } = render(kalender({ visaDag: visa }));
    fireEvent.click(ruta(container, "2026-12-29"));
    fireEvent.click(ruta(container, "2026-12-30"));
    rerender(kalender({ visaDag: { ...visa }, entries: [...POSTER] }));
    rerender(kalender({ entries: [...POSTER] }));
    rerender(kalender({ visaDag: { ...visa } }));
    expect(valda(container)).toEqual(["2026-12-30"]);
  });

  it("en ny begäran för samma dag väljer den igen", () => {
    const { container, rerender } = render(kalender({ visaDag: { datum: "2026-12-29", begaran: "n1" } }));
    fireEvent.click(ruta(container, "2026-12-29"));
    expect(valda(container)).toEqual([]);
    rerender(kalender({ visaDag: { datum: "2026-12-29", begaran: "n2" } }));
    expect(valda(container)).toEqual(["2026-12-29"]);
  });

  it("en dag utanför fönstret eller ett värde som inte är ett datum väljer ingenting", () => {
    const { container, rerender } = render(kalender({ monthsBack: 1, monthsForward: 1, visaDag: { datum: "2029-01-01", begaran: "n1" } }));
    expect(valda(container)).toEqual([]);
    rerender(kalender({ monthsBack: 1, monthsForward: 1, visaDag: { datum: 'x"]', begaran: "n2" } }));
    expect(valda(container)).toEqual([]);
  });

  it("rullar fram dagens månad", () => {
    const till = [];
    HTMLElement.prototype.scrollTo = HTMLElement.prototype.scrollTo || function () {};
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function () {
      const m = this.getAttribute?.("data-kalender-manad");
      return m === "2027-03" ? 5000 : m === "2026-12" ? 3000 : 0;
    });
    vi.spyOn(HTMLElement.prototype, "scrollTo").mockImplementation((o) => till.push(o.top));
    render(kalender({ visaDag: { datum: "2027-03-10", begaran: "n1" } }));
    expect(till.at(-1)).toBe(5000);
  });

  it("monterad medan dold: rullar till dagen när ytan får höjd, inte till idag", () => {
    /** @type {Array<() => void>} */
    const svar = [];
    globalThis.ResizeObserver = class {
      constructor(cb) {
        svar.push(() => cb([]));
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    let hojd = 0;
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => hojd);
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function () {
      const m = this.getAttribute?.("data-kalender-manad");
      return m === "2027-03" ? 5000 : m === "2026-12" ? 3000 : 0;
    });
    HTMLElement.prototype.scrollTo = HTMLElement.prototype.scrollTo || function () {};
    const till = [];
    vi.spyOn(HTMLElement.prototype, "scrollTo").mockImplementation((o) => till.push(o.top));
    const { container } = render(kalender({ visaDag: { datum: "2027-03-10", begaran: "n1" } }));
    expect(valda(container)).toEqual(["2027-03-10"]);
    till.length = 0;
    hojd = 600;
    act(() => svar.forEach((f) => f()));
    expect(till).toContain(5000);
    expect(till).not.toContain(3000);
  });

  it("veckoläget byter vecka och väljer dagen", () => {
    const { container } = render(kalender({ lage: "vecka", visaDag: { datum: "2027-03-10", begaran: "n1" } }));
    expect(valda(container)).toEqual(["2027-03-10"]);
  });
});

describe("⛔ en dold kalender tar inte den smala raden på telefon (lifehub.app#1792)", () => {
  it("registrerar ingen detalj medan den är dold, och registrerar när den syns", async () => {
    const registrera = vi.fn(() => () => {});
    const i = (dold) => (
      <OpsDetaljlageKontext.Provider value={{ smal: true, registrera }}>
        <div hidden={dold}>{kalender({ visaDag: { datum: "2026-12-29", begaran: "n1" } })}</div>
      </OpsDetaljlageKontext.Provider>
    );
    const { container, rerender } = render(i(true));
    expect(valda(container)).toEqual(["2026-12-29"]);
    expect(registrera).not.toHaveBeenCalled();
    await act(async () => rerender(i(false)));
    expect(registrera).toHaveBeenCalledTimes(1);
  });
});
