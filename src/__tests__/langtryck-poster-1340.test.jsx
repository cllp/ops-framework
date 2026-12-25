import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { byggRadId } from "../lib/radkallor.js";
import { OpsCalendar } from "../components/OpsCalendar.jsx";

/*
 * cllp/lifehub.app#1340: samma åtgärder överallt. Kalenderns dagpanel ger samma poster som Idags rader.
 */

const IDAG = "2026-10-15";
const STATUS = { akut: "Akut", klart: "Klart", oppet: "Öppet" };

/** @param {Element} el @param {string} typ @param {number} x @param {number} y */
function peka(el, typ, x, y) {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: "touch" });
  Object.defineProperty(ev, "pointerId", { value: 1 });
  act(() => {
    el.dispatchEvent(ev);
  });
}
function hall(el) {
  vi.useFakeTimers();
  peka(el, "pointerdown", 40, 100);
  act(() => {
    vi.advanceTimersByTime(LANGTRYCK_MS + 10);
  });
  peka(el, "pointerup", 40, 100);
  vi.useRealTimers();
}
const menyord = async () => (await screen.findAllByRole("menuitem")).map((m) => m.textContent);

afterEach(() => vi.useRealTimers());

const radkallor = {
  paminnelse: {
    etikett: "Påminnelse",
    atgarder: () => [{ id: "klar", etikett: "Bocka av", onClick: () => {} }],
    dela: () => ({ onClick: () => {} }),
  },
};

/** Ritar kalendern och väljer idag, så att dagpanelen öppnas. */
function ritaKalender(entries, extra = {}) {
  render(<OpsCalendar ariaLabel="Kalender" today={new Date(2026, 9, 15)} entries={entries} statusWords={STATUS} radkallor={radkallor} {...extra} />);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^15, ${entries.length} post`) }));
}
const panelrad = (titel) => /** @type {HTMLElement} */ (screen.getAllByText(titel).map((e) => e.closest("[data-postrad]") && e).find(Boolean));

describe("kalenderns dagpanel har samma långtryck som Idags rader", () => {
  it("en rad med en källa ger Öppna, källans åtgärder och Dela", async () => {
    ritaKalender([{ id: byggRadId("paminnelse", "p1"), date: IDAG, title: "Köpa bröd" }]);
    hall(panelrad("Köpa bröd"));
    expect(await menyord()).toEqual(["Öppna", "Bocka av", "Dela"]);
  });

  it("en rad med handelseId ger Öppna, och Öppna öppnar händelsen", async () => {
    const oppna = vi.fn();
    ritaKalender([{ id: "h1", date: IDAG, title: "Styrelsemöte", handelseId: "e1" }], { onOppnaHandelse: oppna });
    hall(panelrad("Styrelsemöte"));
    expect(await menyord()).toEqual(["Öppna"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Öppna" }));
    expect(oppna).toHaveBeenCalledWith("e1");
  });

  it("⛔ en rad utan något att göra har inget långtryck", () => {
    ritaKalender([{ id: "x1", date: IDAG, title: "Lönedag" }]);
    const rad = panelrad("Lönedag");
    expect(rad.closest("[data-ops-radgester]")).toBeNull();
  });

  it("högerklick ger samma poster", async () => {
    ritaKalender([{ id: byggRadId("paminnelse", "p1"), date: IDAG, title: "Köpa bröd" }]);
    fireEvent.contextMenu(panelrad("Köpa bröd"), { clientX: 12, clientY: 34 });
    expect(await menyord()).toEqual(["Öppna", "Bocka av", "Dela"]);
  });
});

