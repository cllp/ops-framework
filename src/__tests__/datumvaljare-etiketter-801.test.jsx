import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OpsDatePicker } from "../components/OpsDatePicker.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

/**
 * Datumväljarens namn för skärmläsare på appens språk (cllp/lifehub.app#801).
 * QA-svepet 2026-11-12 hörde "Go to the Previous Month" i en svensk app. Kalendern fick bara `formatters`, så pilarna, dagarna och veckodagarna
 * behöll react-day-pickers engelska namn. Datumen är fasta (oktober 2026), och det valda datumet är 12 oktober.
 */

/** @param {"sv" | "en"} sprak */
function oppna(sprak) {
  render(
    <OpsSprakProvider sprak={sprak}>
      <OpsDatePicker value="2026-10-12" onChange={() => {}} ariaLabel="Datum" />
    </OpsSprakProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Datum" }));
}

describe("OpsDatePicker: namnen på appens språk (#801)", () => {
  it("⛔ på svenska heter pilarna Förra månaden och Nästa månad, och inget namn är engelskt", () => {
    oppna("sv");
    expect(screen.getByRole("button", { name: "Förra månaden" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nästa månad" })).toBeInTheDocument();
    expect(document.body.innerHTML).not.toMatch(/Go to the|Previous Month|Next Month|Today, /);
  });

  it("⛔ dagen heter sitt svenska namn, och den valda dagen säger det", () => {
    oppna("sv");
    const vald = document.body.querySelector('[data-day="2026-10-12"] button');
    expect(vald?.getAttribute("aria-label")).toBe("måndag 12 oktober 2026, vald");
    const annan = document.body.querySelector('[data-day="2026-10-14"] button');
    expect(annan?.getAttribute("aria-label")).toBe("onsdag 14 oktober 2026");
  });

  it("på engelska heter pilarna Previous month och Next month", () => {
    oppna("en");
    expect(screen.getByRole("button", { name: "Previous month" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next month" })).toBeInTheDocument();
    expect(document.body.querySelector('[data-day="2026-10-12"] button')?.getAttribute("aria-label")).toMatch(/, selected$/);
  });
});
