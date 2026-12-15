import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { OpsToastProvider } from "../components/OpsToast.jsx";
import { OpsTalkPaminnelse } from "../components/OpsTalkPaminnelse.jsx";

/*
 * ⛔ PÅMINNELSEN SÄGER VAD SOM SAKNAS OCH GER EN VÄG PÅ ETT TRYCK (cllp/lifehub.app#1218). CP 2026-12-08 17.45: "Kunde inte spara en påminnelse.
 * Se gul." Rutan sade att en synlig kalender och en händelsetyp behövs, "Välj dem under Kalender och försök igen", och Spara var avstängd.
 */
afterEach(cleanup);
/** Den flytande varningen (OpsToast), aldrig en ruta i dialogens flöde. */
// (Radix döljer allt utanför en öppen dialog för skärmläsare, därför `hidden: true` i frågorna nedan, och texten ligger också som sr-only i dialogen.)
const varning = () => /** @type {HTMLElement | null} */ (document.querySelector("[data-toast-kvar]"));
const allaVarningar = () => [...document.querySelectorAll("[data-toast-kvar]")].map((v) => v.textContent).join(" | ");
const nu = new Date("2026-12-08T16:45:00Z");
const TEXT = "lunchmöte med kulturum imorgon klockan 11";
function visa(props = {}) {
  return render(<OpsSprakProvider sprak="sv"><OpsToastProvider><OpsTalkPaminnelse text={TEXT} nu={nu} kanSpara={false} onSpara={vi.fn(async () => {})} onStang={vi.fn()} {...props} /></OpsToastProvider></OpsSprakProvider>);
}

describe("påminnelsens hinder, #1218", () => {
  it("hindret är en flytande varning med kryss och inte en gul ruta i flödet: appens text, inte den allmänna", async () => {
    visa({ hinder: { text: "Kalendern Kalender är dold för dig." } });
    await screen.findAllByText("Kalendern Kalender är dold för dig.");
    expect(varning()?.textContent).toContain("Kalendern Kalender är dold för dig.");
    expect(screen.queryByText(/En synlig kalender/)).toBeNull();
    // Inget i dialogens innehåll är en banderoll (den gula rutan), och varningen ligger utanför dialogen.
    const dialog = /** @type {HTMLElement} */ (screen.getByRole("dialog"));
    expect(dialog.contains(varning())).toBe(false);
    expect(dialog.querySelector("[data-ops-banner], [role='alert']")).toBeNull();
    expect(within(/** @type {HTMLElement} */ (varning())).getByRole("button", { name: "Stäng", hidden: true })).toBeTruthy();
  });

  it("varningen går att stänga och kommer inte tillbaka av en ny rendering", async () => {
    const hinder = { text: "Kalendern Kalender är dold för dig." };
    const { rerender } = visa({ hinder });
    await screen.findAllByText(hinder.text);
    fireEvent.click(within(/** @type {HTMLElement} */ (varning())).getByRole("button", { name: "Stäng", hidden: true }));
    await act(async () => {});
    expect(varning()).toBeNull();
    rerender(<OpsSprakProvider sprak="sv"><OpsToastProvider><OpsTalkPaminnelse text={TEXT} nu={nu} kanSpara={false} onSpara={vi.fn(async () => {})} onStang={vi.fn()} hinder={hinder} /></OpsToastProvider></OpsSprakProvider>);
    await act(async () => {});
    expect(varning()).toBeNull();
  });

  it("utan hinder står den allmänna texten kvar i varningen, men utan återvändsgränden Välj dem under Kalender", async () => {
    visa();
    await screen.findAllByText(/En synlig kalender och en händelsetyp behövs/);
    expect(varning()?.textContent).toMatch(/En synlig kalender och en händelsetyp behövs/);
    expect(screen.queryByText(/Välj dem under Kalender/)).toBeNull();
  });

  it("ett läsfel är också en varning och inte en röd ruta i flödet", async () => {
    visa({ lasfel: "Kalendrarna kunde inte läsas." });
    await screen.findAllByText("Kalendrarna kunde inte läsas.");
    expect(varning()?.textContent).toContain("Kalendrarna kunde inte läsas.");
    expect(/** @type {HTMLElement} */ (screen.getByRole("dialog")).contains(varning())).toBe(false);
  });

  it("ett hinder som sparar ersätter Spara: ett tryck sparar med det man ser, och dialogen stängs", async () => {
    const onSpara = vi.fn(async () => {});
    const sparaOchVisa = vi.fn(async () => {});
    const onStang = vi.fn();
    visa({ onSpara, onStang, hinder: { text: "Kalendern Kalender är dold för dig.", atgard: { etikett: "Spara i Kalender och visa den", spara: sparaOchVisa } } });
    expect(screen.queryByRole("button", { name: "Spara", exact: true })).toBeNull();
    const knapp = screen.getByRole("button", { name: "Spara i Kalender och visa den" });
    expect(knapp.hasAttribute("disabled")).toBe(false);
    await act(async () => fireEvent.click(knapp));
    expect(sparaOchVisa).toHaveBeenCalledWith({ rubrik: "lunchmöte med kulturum", datum: "2026-12-09", tid: "11:00" });
    expect(onSpara).not.toHaveBeenCalled();
    expect(onStang).toHaveBeenCalledOnce();
  });

  it("när hindrets sparande avslås står felet i dialogen och den stängs inte", async () => {
    const onStang = vi.fn();
    visa({ onStang, hinder: { text: "Kalendern Kalender är dold för dig.", atgard: { etikett: "Spara i Kalender och visa den", spara: async () => { throw new Error("nekad"); } } } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Spara i Kalender och visa den" })));
    expect(allaVarningar()).toContain("Påminnelsen kunde inte sparas. Försök igen.");
    expect(onStang).not.toHaveBeenCalled();
  });

  it("ett hinder med en väg ger en knapp i varningen, och Spara förblir avstängd", async () => {
    const onClick = vi.fn();
    visa({ hinder: { text: "Gruppen har ingen kalender att spara i.", atgard: { etikett: "Hantera kalendrar", onClick } } });
    await screen.findAllByText("Gruppen har ingen kalender att spara i.");
    await act(async () => fireEvent.click(within(/** @type {HTMLElement} */ (varning())).getByRole("button", { name: "Hantera kalendrar", hidden: true })));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Spara", exact: true }).hasAttribute("disabled")).toBe(true);
  });

  it("medan appen läser visas väntan och inget hinder", async () => {
    visa({ laddar: true, hinder: { text: "Kalendern Kalender är dold för dig.", atgard: { etikett: "Spara i Kalender och visa den", spara: vi.fn() } } });
    await act(async () => {});
    expect(screen.queryByText("Kalendern Kalender är dold för dig.")).toBeNull();
    expect(varning()).toBeNull();
    expect(screen.queryByRole("button", { name: "Spara i Kalender och visa den" })).toBeNull();
  });

  it("ett hinder vars åtgärd varken sparar eller leder någonstans kastar", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => visa({ hinder: { text: "Något saknas.", atgard: { etikett: "Gör något" } } })).toThrow(/precis en av spara/);
    expect(() => visa({ hinder: { text: "" } })).toThrow(/hinder ska ha text/);
    spy.mockRestore();
  });
});
