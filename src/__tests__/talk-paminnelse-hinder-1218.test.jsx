import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { OpsTalkPaminnelse } from "../components/OpsTalkPaminnelse.jsx";

/*
 * ⛔ PÅMINNELSEN SÄGER VAD SOM SAKNAS OCH GER EN VÄG PÅ ETT TRYCK (cllp/lifehub.app#1218). CP 2026-12-08 17.45: "Kunde inte spara en påminnelse.
 * Se gul." Rutan sade att en synlig kalender och en händelsetyp behövs, "Välj dem under Kalender och försök igen", och Spara var avstängd.
 */
afterEach(cleanup);
const nu = new Date("2026-12-08T16:45:00Z");
const TEXT = "lunchmöte med kulturum imorgon klockan 11";
function visa(props = {}) {
  return render(<OpsSprakProvider sprak="sv"><OpsTalkPaminnelse text={TEXT} nu={nu} kanSpara={false} onSpara={vi.fn(async () => {})} onStang={vi.fn()} {...props} /></OpsSprakProvider>);
}

describe("påminnelsens hinder, #1218", () => {
  it("rutan säger appens hinder och inte den allmänna texten", () => {
    visa({ hinder: { text: "Kalendern Kalender är dold för dig." } });
    expect(screen.getByText("Kalendern Kalender är dold för dig.")).toBeTruthy();
    expect(screen.queryByText(/En synlig kalender/)).toBeNull();
  });

  it("utan hinder står den allmänna texten kvar, men utan återvändsgränden Välj dem under Kalender", () => {
    visa();
    expect(screen.getByText(/En synlig kalender och en händelsetyp behövs/)).toBeTruthy();
    expect(screen.queryByText(/Välj dem under Kalender/)).toBeNull();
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
    expect(screen.getByText("Påminnelsen kunde inte sparas. Försök igen.")).toBeTruthy();
    expect(onStang).not.toHaveBeenCalled();
  });

  it("ett hinder med en väg ger en knapp i rutan, och Spara förblir avstängd", () => {
    const onClick = vi.fn();
    visa({ hinder: { text: "Gruppen har ingen kalender att spara i.", atgard: { etikett: "Hantera kalendrar", onClick } } });
    const ruta = screen.getByText("Gruppen har ingen kalender att spara i.").closest("[role]") ?? document.body;
    fireEvent.click(within(/** @type {HTMLElement} */ (ruta)).getByRole("button", { name: "Hantera kalendrar" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Spara", exact: true }).hasAttribute("disabled")).toBe(true);
  });

  it("medan appen läser visas väntan och inget hinder", () => {
    visa({ laddar: true, hinder: { text: "Kalendern Kalender är dold för dig.", atgard: { etikett: "Spara i Kalender och visa den", spara: vi.fn() } } });
    expect(screen.queryByText("Kalendern Kalender är dold för dig.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Spara i Kalender och visa den" })).toBeNull();
  });

  it("ett hinder vars åtgärd varken sparar eller leder någonstans kastar", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => visa({ hinder: { text: "Något saknas.", atgard: { etikett: "Gör något" } } })).toThrow(/precis en av spara/);
    expect(() => visa({ hinder: { text: "" } })).toThrow(/hinder ska ha text/);
    spy.mockRestore();
  });
});
