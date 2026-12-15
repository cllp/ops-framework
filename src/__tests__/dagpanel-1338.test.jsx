import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";

// ⛔ lifehub.app#1338, mac2023:s svep 2026-12-15 av kalenderns dagdetalj på iPhone: listan klipptes mitt i en rad utan att något visade
// att den gick att rulla. jsdom räknar ingen layout, så provet ger rullytan sina mått och läser att nederkanten tonas ut när det finns
// rader under kanten, och att tonen försvinner vid slutet.
const STATUSORD = { oppet: "Öppet", pagar: "Pågår", vantar: "Väntar", klart: "Klart", akut: "Akut" };

describe("Dagpanelens postlista visar att det finns mer (lifehub.app#1338)", () => {
  const orig = Object.getOwnPropertyDescriptors(HTMLElement.prototype);
  afterEach(() => {
    for (const k of ["scrollHeight", "clientHeight"]) if (orig[k]) Object.defineProperty(HTMLElement.prototype, k, orig[k]);
  });

  it("tonar ut nederkanten när rader ligger under, och inte vid slutet", () => {
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get() { return this.hasAttribute?.("data-postrulle") ? 400 : 0; } });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get() { return this.hasAttribute?.("data-postrulle") ? 140 : 0; } });
    const entries = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, title: `Post ${i}`, date: "2026-10-12", status: "oppet" }));
    render(<OpsCalendar entries={entries} ariaLabel="Kalender" today={new Date(2026, 9, 5)} statusWords={STATUSORD} />);
    fireEvent.click(screen.getByRole("button", { name: "12, 8 poster" }));
    const rulle = /** @type {HTMLElement} */ (document.querySelector("[data-postrulle]"));
    expect(rulle).not.toBeNull();
    expect(rulle.hasAttribute("data-mer-under")).toBe(true);
    rulle.scrollTop = 260;
    act(() => {
      rulle.dispatchEvent(new Event("scroll"));
    });
    expect(rulle.hasAttribute("data-mer-under")).toBe(false);
  });
});
