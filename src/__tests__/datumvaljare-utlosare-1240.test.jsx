import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OpsDatePicker } from "../components/OpsDatePicker.jsx";
import { OpsList, OpsListRow } from "../components/OpsList.jsx";
import * as paketet from "../index.js";

/**
 * 0.309.0 (cllp/lifehub.app#1240, skiss 1.2 av startsidan): dagens namn i rubriken är själva datumväljaren, och en rad i en lista ljusnar när man trycker.
 * ⛔ Datumen är fasta (juli 2027), aldrig "idag".
 */
const ruta = (/** @type {string} */ d) => document.body.querySelector(`[data-day="${d}"]`);

describe("OpsDatePicker: utlosare", () => {
  it("ritar appens text som knappen, utan fältets datum och pil", () => {
    render(<OpsDatePicker value="2027-07-15" onChange={() => {}} ariaLabel="Torsdag 15 juli. Välj dag" utlosare={<span data-testid="namn">Torsdag 15 juli</span>} />);
    const knapp = screen.getByRole("button", { name: "Torsdag 15 juli. Välj dag" });
    expect(knapp.querySelector('[data-testid="namn"]')).not.toBeNull();
    expect(knapp.textContent).toBe("Torsdag 15 juli");
    expect(knapp.hasAttribute("data-utlosare")).toBe(true);
    // Ingen fältram: fältets ram och höjd kommer ur `faltTriggerKlass`, och utlösaren har ingen kant.
    expect(knapp.className).not.toMatch(/\bborder\b/);
    expect(knapp.querySelector("svg")).toBeNull();
  });

  it("utan ariaLabel är knappens namn texten, och en rubrik runt den heter det som står", () => {
    render(
      <h2>
        <OpsDatePicker value="2027-07-15" onChange={() => {}} utlosare="Idag, torsdag 15 juli" />
      </h2>,
    );
    expect(screen.getByRole("heading", { name: "Idag, torsdag 15 juli" })).toBeTruthy();
    const knapp = screen.getByRole("button", { name: "Idag, torsdag 15 juli" });
    expect(knapp.getAttribute("aria-haspopup")).toBe("dialog");
  });

  it("ett tryck öppnar samma kalender, och ett val anropar onChange", () => {
    const valt = vi.fn();
    render(<OpsDatePicker value="2027-07-15" onChange={valt} ariaLabel="Välj dag" utlosare="Torsdag 15 juli" />);
    fireEvent.click(screen.getByRole("button", { name: "Välj dag" }));
    const dag = /** @type {HTMLButtonElement} */ (ruta("2027-07-20")?.querySelector("button"));
    expect(dag).not.toBeNull();
    fireEvent.click(dag);
    expect(valt).toHaveBeenCalledWith("2027-07-20");
  });

  it("utan utlosare är väljaren som förut: datumet i fältet och pilen nedåt", () => {
    render(<OpsDatePicker value="2027-07-15" onChange={() => {}} ariaLabel="Datum" />);
    const knapp = screen.getByRole("button", { name: "Datum" });
    expect(knapp.hasAttribute("data-utlosare")).toBe(false);
    expect(knapp.querySelector("svg")).not.toBeNull();
  });
});

describe("OpsListRow: ljusnar när man trycker", () => {
  it("en aktiverbar rad har samma bakgrund vid tryck som vid hovring", () => {
    render(
      <OpsList>
        <OpsListRow interactive onClick={() => {}}>
          Ärende 12
        </OpsListRow>
      </OpsList>,
    );
    const knapp = screen.getByRole("button", { name: "Ärende 12" });
    expect(knapp.className).toMatch(/\bhover:bg-accent-faint\b/);
    expect(knapp.className).toMatch(/\bactive:bg-accent-faint\b/);
  });
});

describe("ChevronHogerIkon ur paketets index (0.309.0)", () => {
  it("finns i paketet och ritar en dekorativ chevron", () => {
    const { ChevronHogerIkon } = /** @type {any} */ (paketet);
    expect(typeof ChevronHogerIkon).toBe("function");
    const { container } = render(<ChevronHogerIkon />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });
});
