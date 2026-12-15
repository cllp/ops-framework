import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { OpsButton } from "../components/OpsButton.jsx";
import { OpsDisclosure, OpsMerInstallningar } from "../components/OpsDisclosure.jsx";
import { OpsModal } from "../components/OpsModal.jsx";
import { OpsPanelFot } from "../components/OpsPanelFot.jsx";
import { OpsSkapaPanel } from "../components/OpsSkapaPanel.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

/**
 * Panelmönstret (0.329.0, cllp/lifehub.app#1348, CP 2026-12-15: "Bygg panelmönstret."). Det jsdom kan mäta: ordningen i foten, att Avbryt är
 * tyst och huvudknappen sist, att varken foten eller skapa-panelen bär ett streck, att skapa-panelens huvud är titel och kryss, och att
 * "Mer inställningar" är en tyst rad med ramverkets ord. Hur det ser ut mäts i webbläsaren (`check-skalyta`, avsnitt 15).
 */

describe("OpsPanelFot", () => {
  it("Avbryt är tyst med en tunn kant före huvudknappen, som står sist, och foten har inget streck", () => {
    const avbryt = vi.fn();
    render(
      <OpsPanelFot onAvbryt={avbryt} vanster={<OpsButton variant="ghost">Ta bort</OpsButton>}>
        <OpsButton variant="primary">Spara</OpsButton>
      </OpsPanelFot>,
    );
    const fot = /** @type {HTMLElement} */ (document.querySelector("[data-ops-panel-fot]"));
    const knappar = within(fot).getAllByRole("button").map((b) => b.textContent);
    expect(knappar).toEqual(["Ta bort", "Avbryt", "Spara"]);
    expect(fot.className).not.toMatch(/border-t/);
    fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
    expect(avbryt).toHaveBeenCalledTimes(1);
    // Avbryt och Spara har samma storlek: samma storleksklass, olika variant.
    const [, a, s] = within(fot).getAllByRole("button");
    expect(a.className).toMatch(/min-h-11/);
    expect(s.className).toMatch(/min-h-11/);
    // ⛔ Avbryt är tyst med en tunn kant (`kontur`), som i skissen CP godkände: kant, ingen fyllning.
    expect(a.className).toMatch(/border-line/);
    expect(a.className.split(/\s+/).filter((k) => k.startsWith("bg-"))).toEqual([]);
  });

  it("Avbryt följer appens språk, och utan onAvbryt ritas ingen Avbryt", () => {
    render(
      <OpsSprakProvider sprak="en">
        <OpsPanelFot onAvbryt={() => {}}>
          <OpsButton variant="primary">Save</OpsButton>
        </OpsPanelFot>
      </OpsSprakProvider>,
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
    render(
      <OpsPanelFot>
        <OpsButton variant="primary">Klar</OpsButton>
      </OpsPanelFot>,
    );
    expect(screen.queryByRole("button", { name: "Avbryt" })).toBeNull();
  });

  it("i OpsModal: titel och kryss i huvudet, foten längst ned", () => {
    render(
      <OpsModal open onOpenChange={() => {}} title="Nytt projekt" footer={<OpsPanelFot onAvbryt={() => {}}><OpsButton variant="primary">Skapa projekt</OpsButton></OpsPanelFot>}>
        <p>Formuläret</p>
      </OpsModal>,
    );
    const dialog = screen.getByRole("dialog", { name: "Nytt projekt" });
    expect(within(dialog).getByRole("button", { name: "Stäng" })).toBeTruthy();
    expect(within(dialog).getAllByRole("button").map((b) => b.textContent).slice(-2)).toEqual(["Avbryt", "Skapa projekt"]);
  });
});

describe("OpsSkapaPanel: samma huvud och fot som dialogen", () => {
  it("titeln och ett kryss, ingen Tillbaka, och inga streck under huvudet eller ovanför knappraden", () => {
    const tillbaka = vi.fn();
    render(
      <OpsSkapaPanel titel="Ny händelse" onTillbaka={tillbaka} sparaEtikett="Spara" formId="f">
        <form id="f" />
      </OpsSkapaPanel>,
    );
    const panel = screen.getByRole("region", { name: "Ny händelse" });
    expect(within(panel).queryByRole("button", { name: "Tillbaka" })).toBeNull();
    const huvud = /** @type {HTMLElement} */ (panel.querySelector("[data-skapa-huvud]"));
    expect(within(huvud).getByRole("heading", { name: "Ny händelse" })).toBeTruthy();
    fireEvent.click(within(huvud).getByRole("button", { name: "Stäng" }));
    expect(tillbaka).toHaveBeenCalledTimes(1);
    expect(huvud.className).not.toMatch(/border/);
    const knappar = /** @type {HTMLElement} */ (panel.querySelector("[data-skapa-knappar]"));
    expect(knappar.className).not.toMatch(/border-t/);
    expect(within(knappar).getAllByRole("button").map((b) => b.textContent)).toEqual(["Avbryt", "Spara"]);
  });
});

describe("OpsMerInstallningar", () => {
  it("är en tyst rad med ramverkets ord, hopfälld från början, och fäller ut fälten", () => {
    render(
      <OpsMerInstallningar>
        <label>
          Mapp
          <input />
        </label>
      </OpsMerInstallningar>,
    );
    const rad = /** @type {HTMLElement} */ (screen.getByText("Mer inställningar").closest("summary"));
    const details = /** @type {HTMLDetailsElement} */ (rad.closest("details"));
    expect(details.getAttribute("data-ops-disclosure")).toBe("rad");
    expect(details.open).toBe(false);
    expect(details.className).not.toMatch(/bg-|rounded/);
    // Pilen står före ordet.
    expect(rad.firstElementChild?.querySelector("svg")).not.toBeNull();
    fireEvent.click(rad);
    expect(details.open).toBe(true);
  });

  it("heter More settings på engelska, och kortet (förvalet) är oförändrat", () => {
    render(
      <OpsSprakProvider sprak="en">
        <OpsMerInstallningar>
          <p>x</p>
        </OpsMerInstallningar>
      </OpsSprakProvider>,
    );
    expect(screen.getByText("More settings")).toBeTruthy();
    render(<OpsDisclosure summary="Arkiverade">x</OpsDisclosure>);
    expect(/** @type {HTMLElement} */ (screen.getByText("Arkiverade").closest("details")).className).toMatch(/bg-hover/);
    expect(() => render(<OpsDisclosure summary="x" variant={/** @type {any} */ ("ruta")}>x</OpsDisclosure>)).toThrow(/okänd variant/);
  });
});
