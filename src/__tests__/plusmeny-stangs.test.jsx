import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Plusmeny } from "../components/OpsMeddelanden.jsx";

/**
 * Chattens plusmeny är snabbmenyn (cllp/lifehub.app#1412). CP 2026-12-16: "Kan vi få till att denna stängs automatiskt samt att vi har samma typ av lista/meny som
 * resten av appen", och "Ja, bygg plusmenyn som snabbmenyn". Den stod kvar efter ett val och när man tryckte utanför, och var en egen lista.
 */
const T = { bifoga: "Bifoga", bifogaBild: "Bifoga bild", taFoto: "Ta foto", valjFil: "Välj fil", omrostning: "Omröstning", franBiblioteket: "Lägg till från Biblioteket", stangPlus: "Stäng" };
const visa = (props = {}) => render(<Plusmeny onBifoga={vi.fn()} onOmrostning={vi.fn()} texter={/** @type {any} */ (T)} {...props} />);
const oppna = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
  return screen.findByRole("dialog", { name: "Bifoga" });
};

describe("chattens plusmeny är snabbmenyn", () => {
  it("⛔ samma meny som skapa-menyn: snabbmenyns kolumn, vänsterställd, med valen i ordning", async () => {
    visa();
    const meny = await oppna();
    expect(meny.getAttribute("data-ops-snabbmeny")).toBe("skapa");
    expect(meny.querySelector("[data-snabbmeny-sida]")?.getAttribute("data-snabbmeny-sida")).toBe("vanster");
    expect([...meny.querySelectorAll("[data-snabbmeny-post]")].map((b) => b.getAttribute("data-snabbmeny-post"))).toEqual(["bild", "foto", "fil", "omrostning"]);
  });

  it("⛔ Escape stänger menyn", async () => {
    visa();
    const meny = await oppna();
    fireEvent.keyDown(meny, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Bifoga" })).toBeNull());
  });

  it("⛔ Bifoga bild öppnar filväljaren i själva trycket och stänger menyn", async () => {
    const { container } = visa();
    const input = /** @type {HTMLInputElement} */ (container.querySelector("[data-plusval=bild]"));
    const klick = vi.spyOn(input, "click");
    const meny = await oppna();
    fireEvent.click(within(meny).getByRole("button", { name: "Bifoga bild" }));
    // I samma tryck, inte efter att menyn stängts: en filväljare öppnas bara i ett tryck på iOS.
    expect(klick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Bifoga" })).toBeNull());
  });

  it("Omröstning stänger menyn och öppnar formuläret efteråt", async () => {
    const onOmrostning = vi.fn();
    visa({ onOmrostning });
    const meny = await oppna();
    fireEvent.click(within(meny).getByRole("button", { name: "Omröstning" }));
    await waitFor(() => expect(onOmrostning).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Bifoga" })).toBeNull());
  });
});
