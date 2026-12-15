import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

/**
 * Kalenderns verktygsrad på personens språk (0.304.0, cllp/lifehub.app#1111). "Alla kalendrar", "Inga kalendrar", "N kalendrar" och
 * "Kalenderverktyg" stod på svenska fast `sprak` skickades in, och listan under knappen var redan på engelska.
 *
 * ⛔ SETT FALLA (regel 4): de engelska proven är röda mot 0.303.0 (raden säger "Alla kalendrar" och "Kalenderverktyg"), grönt med grenen.
 * Det svenska provet är grönt i båda: det vaktar att förvalet inte ändrats.
 */

const IDAG = new Date(2026, 9, 5, 12);
const KALENDRAR = [
  { id: "styrelse", namn: "Styrelsen", farg: /** @type {4} */ (4), grupp: true, forvald: true },
  { id: "resor", namn: "Resor", farg: /** @type {2} */ (2), grupp: true },
  { id: "privat", namn: "Privat", farg: /** @type {5} */ (5) },
];
const kalenderrad = (/** @type {string} */ namn) => new RegExp(`^${namn}(\\s|$)`);

/** @param {Record<string, any>} [extra] */
function kal(extra = {}) {
  return render(
    <OpsCalendar
      ariaLabel="Kalender"
      entries={[{ id: "mote", date: "2026-10-12", title: "Möte", typ: "mote", status: "oppet" }]}
      today={IDAG}
      monthsBack={0}
      monthsForward={0}
      kalendrar={KALENDRAR}
      typer={[{ id: "mote", namn: "Möte" }]}
      statusWords={{ oppet: "Öppet" }}
      lagring={{ getItem: () => null, setItem: () => {} }}
      {...extra}
    />,
  );
}

describe("verktygsraden på personens språk (#1111)", () => {
  it("engelsk locale: raden, väljaren och antalet är på engelska", async () => {
    kal({ locale: "en-US" });
    const rad = screen.getByRole("toolbar", { name: "Calendar tools" });
    expect(within(rad).getByRole("button", { name: "Calendars: All calendars" })).toHaveTextContent("All calendars");
    expect(within(rad).getByRole("button", { name: "Week numbers" })).toBeInTheDocument();
    expect(within(rad).getByRole("button", { name: "Search the calendar" })).toBeInTheDocument();
    expect(within(rad).getByRole("button", { name: "Type and status" })).toBeInTheDocument();
    fireEvent.click(within(rad).getByRole("button", { name: "Calendars: All calendars" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: kalenderrad("Styrelsen") }));
    expect(screen.getByRole("button", { name: "Calendars: 2 calendars" })).toHaveTextContent("2 calendars");
    for (const namn of ["Resor", "Privat"]) fireEvent.click(screen.getByRole("checkbox", { name: kalenderrad(namn) }));
    expect(screen.getByRole("button", { name: "Calendars: No calendars" })).toHaveTextContent("No calendars");
  });

  it("utan engelsk locale följer raden OpsSprakProvider", () => {
    render(
      <OpsSprakProvider sprak="en">
        <OpsCalendar ariaLabel="Kalender" entries={[]} today={IDAG} monthsBack={0} monthsForward={0} kalendrar={KALENDRAR} lagring={{ getItem: () => null, setItem: () => {} }} />
      </OpsSprakProvider>,
    );
    expect(screen.getByRole("toolbar", { name: "Calendar tools" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Calendars: All calendars" })).toBeInTheDocument();
  });

  it("svenska är förvalet och oförändrat", () => {
    kal();
    const rad = screen.getByRole("toolbar", { name: "Kalenderverktyg" });
    expect(within(rad).getByRole("button", { name: "Kalendrar: Alla kalendrar" })).toHaveTextContent("Alla kalendrar");
    expect(within(rad).getByRole("button", { name: "Veckonummer" })).toBeInTheDocument();
    expect(within(rad).getByRole("button", { name: "Typ och status" })).toBeInTheDocument();
  });
});
