import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PersonligaVerktygForm } from "../components/PersonligaVerktyg.jsx";

const poster = [{ href: "/inkorg", label: "Inkorg" }, { href: "/sok", label: "Sök" }];
const val = (onSpara) => ({ omfattning: "u1|g1", poster, valda: ["/inkorg"], ordning: [], onSpara });

it("sparandet visar väntan och släpper inte igenom ett dubbeltryck", async () => {
  let slapp;
  const spara = vi.fn(() => new Promise((klar) => { slapp = klar; }));
  const klar = vi.fn();
  render(<PersonligaVerktygForm val={val(spara)} sprak="sv" onKlar={klar} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Sök" }));
  const knapp = screen.getByRole("button", { name: "Spara", exact: true });
  fireEvent.click(knapp);
  await waitFor(() => expect(knapp).toHaveAttribute("aria-busy", "true"));
  fireEvent.click(knapp);
  expect(spara).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("checkbox", { name: "Sök" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Avbryt", exact: true })).toBeDisabled();
  expect(klar).not.toHaveBeenCalled();
  await act(async () => { slapp(); });
  expect(klar).toHaveBeenCalledTimes(1);
});

describe("val som inte sparades", () => {
  it("Avbryt lämnar personens lagring orörd", () => {
    const spara = vi.fn(); const klar = vi.fn();
    render(<PersonligaVerktygForm val={val(spara)} sprak="sv" onKlar={klar} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Sök" }));
    fireEvent.click(screen.getByRole("button", { name: "Avbryt", exact: true }));
    expect(spara).not.toHaveBeenCalled();
    expect(klar).toHaveBeenCalledTimes(1);
  });

  it("behåller utkastet och visar ett begripligt fel när sparandet nekas", async () => {
    const klar = vi.fn();
    render(<PersonligaVerktygForm val={val(async () => { throw new Error("privat servertext"); })} sprak="sv" onKlar={klar} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Sök" }));
    fireEvent.click(screen.getByRole("button", { name: "Spara", exact: true }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Valet kunde inte sparas. Försök igen.");
    expect(screen.queryByText("privat servertext")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Sök" })).toBeChecked();
    expect(klar).not.toHaveBeenCalled();
  });
});
