import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";
import { RADER_I_RUTAN, bandIVecka, doldaBand, reserveradeFiler } from "../lib/calendar.js";

/**
 * Dagsrutan ritar högst `RADER_I_RUTAN` rader under siffran, band och piller tillsammans, och "+N" för resten (0.293.0, cllp/lifehub.app#1090).
 *
 * CP 2026-12-05, med en bild där den 11 december hade sex heldagsband och veckoraden blivit dubbelt så hög: "Kan man undvika att cellerna
 * blir såhär stora? Tänker att vi kan ha ett gäng, sedan ett +X som indikerar att vi har fler. Sedan får man klicka i cellen för att se vilka."
 */

const VECKA = ["2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23", "2026-10-24", "2026-10-25"];
const heldag = (/** @type {string} */ id, /** @type {string} */ date) => ({ id, date, allDay: true, title: `Uppgift ${id}` });

describe("taket i lib/calendar.js", () => {
  it("⛔ band under taket reserverar ingen plats, och räknas som dolda på varje dag de täcker", () => {
    const bitar = bandIVecka(VECKA, ["a", "b", "c", "d"].map((id) => heldag(id, "2026-10-21")));
    expect(bitar.map((b) => b.fil)).toEqual([0, 1, 2, 3]);
    expect(RADER_I_RUTAN).toBe(2);
    expect(reserveradeFiler(bitar)).toEqual([0, 0, 2, 0, 0, 0, 0]);
    expect(doldaBand(bitar)).toEqual([0, 0, 2, 0, 0, 0, 0]);
    // Ett flerdagsband i den tredje filen döljs på alla dagar det täcker. De två längre banden får filerna först (SS sorterar på start, sedan längd).
    const lang = (/** @type {string} */ id) => ({ id, date: "2026-10-20", endDate: "2026-10-23", title: id });
    const flera = bandIVecka(VECKA, [lang("a"), lang("b"), { id: "c", date: "2026-10-21", endDate: "2026-10-22", title: "C" }]);
    expect(flera.map((b) => [b.entry.id, b.fil])).toEqual([["a", 0], ["b", 1], ["c", 2]]);
    expect(doldaBand(flera)).toEqual([0, 0, 1, 1, 0, 0, 0]);
    expect(doldaBand([])).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});

/** @param {Record<string, any>[]} entries */
function kal(entries) {
  return render(
    <OpsCalendar
      ariaLabel="Kalender"
      entries={entries}
      today={new Date(2026, 9, 5, 12)}
      monthsBack={0}
      monthsForward={0}
      kalendrar={[]}
      lagring={{ getItem: () => null, setItem: () => {} }}
    />,
  );
}

const ruta = (/** @type {string} */ d) => /** @type {HTMLElement} */ (document.querySelector(`[data-cal-day="${d}"]`));
const piller = (/** @type {string} */ d) => [...ruta(d).querySelectorAll("[data-kalender-piller] > span:not([data-kalender-fler])")].map((s) => s.textContent);
const fler = (/** @type {string} */ d) => ruta(d).querySelector("[data-kalender-fler]")?.textContent ?? null;

describe("OpsCalendar: dagsrutan växer inte med antalet poster", () => {
  it("⛔ sex heldagsposter och en tidsatt: två band, inga piller och +5, och dagpanelen visar alla sju", () => {
    kal([...["a", "b", "c", "d", "e", "f"].map((id) => heldag(id, "2026-10-21")), { id: "m", date: "2026-10-21", title: "Möte" }]);
    // Bara två band ritas i veckans överlägg, och rutan reserverar plats för två.
    expect(document.querySelectorAll("[data-bandbit]").length).toBe(2);
    expect(/** @type {HTMLElement} */ (ruta("2026-10-21").querySelector("[data-bandplats]")).style.height).toBe("46px");
    expect(piller("2026-10-21")).toEqual([]);
    expect(fler("2026-10-21")).toBe("+5");
    // Rutans knappnamn räknar alla, och ett tryck visar alla i dagpanelen.
    const knapp = screen.getByRole("button", { name: "21, 7 poster" });
    fireEvent.click(knapp);
    const panel = screen.getByRole("region", { name: "Poster den 21 oktober" });
    for (const t of ["Uppgift a", "Uppgift f", "Möte"]) expect(within(panel).getByText(t)).toBeInTheDocument();
  });

  it("ett band och två tidsatta: bandet, ett piller och +1", () => {
    kal([heldag("a", "2026-10-22"), { id: "m1", date: "2026-10-22", title: "Möte ett" }, { id: "m2", date: "2026-10-22", title: "Möte två" }]);
    expect(document.querySelectorAll("[data-bandbit]").length).toBe(1);
    expect(piller("2026-10-22")).toEqual(["Möte ett"]);
    expect(fler("2026-10-22")).toBe("+1");
  });

  it("utan band är det som förut: två piller och +N", () => {
    kal(["1", "2", "3"].map((n) => ({ id: `m${n}`, date: "2026-10-23", title: `Möte ${n}` })));
    expect(piller("2026-10-23")).toEqual(["Möte 1", "Möte 2"]);
    expect(fler("2026-10-23")).toBe("+1");
  });

  it("⛔ en dag där allt får plats har inget +N", () => {
    kal([heldag("a", "2026-10-20"), { id: "m", date: "2026-10-20", title: "Möte" }]);
    expect(piller("2026-10-20")).toEqual(["Möte"]);
    expect(fler("2026-10-20")).toBeNull();
  });
});
