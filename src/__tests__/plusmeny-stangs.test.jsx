import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Plusmeny } from "../components/OpsMeddelanden.jsx";

/**
 * Plusmenyn i chatten stängs av sig själv (CP 2026-12-16: "Kan vi få till att denna stängs automatiskt"). Den stod kvar efter ett val
 * och när man tryckte utanför, tills man tryckte på pluset igen.
 */
const T = { bifoga: "Bifoga", bifogaBild: "Bifoga bild", taFoto: "Ta foto", valjFil: "Välj fil", omrostning: "Omröstning", franBiblioteket: "Lägg till från Biblioteket" };
const visa = () => render(<div><p>Utanför</p><Plusmeny onBifoga={vi.fn()} onOmrostning={vi.fn()} texter={/** @type {any} */ (T)} /></div>);

describe("plusmenyn i chatten stängs av sig själv", () => {
  it("⛔ ett tryck utanför menyn stänger den", () => {
    visa();
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    expect(screen.getByRole("menu")).toBeTruthy();
    fireEvent.pointerDown(screen.getByText("Utanför"));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("⛔ Bifoga bild stänger menyn när filväljaren öppnas", () => {
    visa();
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Bifoga bild" }));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("ett tryck i menyn stänger den inte innan valet är gjort", () => {
    visa();
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.pointerDown(screen.getByRole("menuitem", { name: "Välj fil" }));
    expect(screen.getByRole("menu")).toBeTruthy();
  });
});
