import { describe, it, expect, vi } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";

describe("Kalenderns verktygsrad och hämtgest, del av #1276", () => {
  const kalender = (props = {}) => <OpsCalendar ariaLabel="Provkalender" entries={[]} monthsBack={0} monthsForward={0} today={new Date(2026, 11, 10)} {...props} />;
  const dra = (yta, dx = 0, dy = 90) => {
    fireEvent.touchStart(yta, { touches: [{ clientX: 20, clientY: 20 }] });
    fireEvent.touchEnd(yta, { touches: [], changedTouches: [{ clientX: 20 + dx, clientY: 20 + dy }] });
  };

  it("lägger appens kontroll sist i den befintliga verktygsraden", () => {
    render(kalender({ verktygsradSlut: <button>Inställningar</button> }));
    const rad = screen.getByRole("toolbar", { name: "Kalenderverktyg" });
    expect(within(rad).getAllByRole("button").at(-1).textContent).toBe("Inställningar");
  });

  it("hämtar efter en tydlig lodrät dragning på telefon, inte sidled eller små rörelser", () => {
    vi.stubGlobal("innerWidth", 390);
    try {
      const hamta = vi.fn();
      render(kalender({ onHamtaIgen: hamta }));
      const yta = screen.getByRole("region", { name: "Provkalender" });
      dra(yta, 90, 20);
      dra(yta, 0, 30);
      expect(hamta).not.toHaveBeenCalled();
      dra(yta);
      expect(hamta).toHaveBeenCalledTimes(1);
    } finally { vi.unstubAllGlobals(); }
  });

  it("hämtar inte på dator eller under en pågående hämtning", () => {
    const hamta = vi.fn();
    const { rerender } = render(kalender({ onHamtaIgen: hamta }));
    const yta = screen.getByRole("region", { name: "Provkalender" });
    vi.stubGlobal("innerWidth", 1280);
    try {
      dra(yta);
      vi.stubGlobal("innerWidth", 390);
      rerender(kalender({ onHamtaIgen: hamta, hamtar: true }));
      dra(yta);
      expect(hamta).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
});
