// Idag 2.4 del 1 (0.321.0, lifehub.app#1240): tidsrubrikerna i listan, filterbladet och chipsen.
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { OpsEventList } from "../components/OpsEventList.jsx";
import { OpsFilterPanel, OpsFilterChips } from "../components/OpsFilterPanel.jsx";
import { tidsgrupper } from "../lib/events.js";

/** @param {string} id @param {number | null} daysLeft @param {boolean} [pagar] */
const rad = (id, daysLeft, pagar = false) => ({ id, title: `Rad ${id}`, daysLeft, pagar });

describe("tidsgrupper", () => {
  // Onsdag 2026-12-16: torsdag är i morgon, fredag till söndag är denna vecka, måndag är senare.
  const onsdag = new Date(2026, 11, 16, 10, 0);

  it("delar efter daysLeft i fast ordning och hoppar över tomma grupper", () => {
    const g = tidsgrupper([rad("sen", 6), rad("fre", 2), rad("forsenad", -1), rad("nu", 0), rad("tor", 1), rad("utan", null), rad("son", 4)], onsdag);
    expect(g.map((x) => x.nyckel)).toEqual(["forsenat", "idag", "imorgon", "veckan", "senare", "odaterat"]);
    expect(g.find((x) => x.nyckel === "veckan")?.poster.map((p) => p.id)).toEqual(["fre", "son"]);
    expect(g.find((x) => x.nyckel === "senare")?.poster.map((p) => p.id)).toEqual(["sen"]);
  });

  it("ett pågående intervall som började i går står under Idag, inte Försenat", () => {
    expect(tidsgrupper([rad("p", -1, true)], onsdag)[0].nyckel).toBe("idag");
  });

  it("på söndag finns ingen Denna vecka: allt efter i morgon är Senare", () => {
    const sondag = new Date(2026, 11, 20, 10, 0);
    expect(tidsgrupper([rad("a", 2)], sondag)[0].nyckel).toBe("senare");
  });
});

describe("OpsEventList tidsrubriker", () => {
  it("ritar en rubrik och en egen lista per grupp", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 10, 0));
    try {
      render(<OpsEventList tidsrubriker rader ariaLabel="Kommande" events={[rad("a", 0), rad("b", 1), rad("c", 9)]} />);
      expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Idag", "I morgon", "Senare"]);
      expect(within(screen.getByRole("list", { name: "I morgon" })).getByText("Rad b")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("utan propen ritas en lista utan rubriker, som förut", () => {
    render(<OpsEventList ariaLabel="Idag" events={[rad("a", 0), rad("b", 1)]} />);
    expect(screen.queryAllByRole("heading")).toHaveLength(0);
    expect(screen.getAllByRole("list")).toHaveLength(1);
  });

  it("rubrikerna följer språket", () => {
    render(<OpsEventList tidsrubriker sprak="en" ariaLabel="Upcoming" events={[rad("a", -2)]} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Overdue");
  });
});

const grupper = [{ id: "vem", label: "Vem", options: [{ value: "du", label: "Du" }, { value: "andra", label: "Andra" }] }];
const sortering = (value = "narmast", onChange = vi.fn()) => ({ label: "Sortering", value, fallback: "narmast", options: [{ value: "narmast", label: "Närmast först" }, { value: "senast", label: "Senast ändrad" }], onChange });

describe("OpsFilterPanel layout blad", () => {
  it("knappen är släckt i grundläget och öppnar ett blad med grupperna som chips", () => {
    const onChange = vi.fn();
    render(<OpsFilterPanel layout="blad" ariaLabel="Filter och sortering" groups={grupper} value={{ vem: null }} onChange={onChange} sorting={sortering()} />);
    const knapp = screen.getByRole("button", { name: "Filter och sortering" });
    expect(knapp.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(knapp);
    const blad = screen.getByRole("dialog");
    expect(within(blad).getByRole("button", { name: "Alla" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(within(blad).getByRole("button", { name: "Du" }));
    expect(onChange).toHaveBeenCalledWith({ vem: "du" });
  });

  it("ett alternativs `bild` ritas före namnet i bladet, `icon` ritas inte, och namnet är bara namnet (cllp/lifehub.app#1853)", () => {
    const medBild = [{ id: "vem", label: "Vem", options: [{ value: "du", label: "Du", bild: <svg data-bild="du" /> }, { value: "ann", label: "Ann", icon: <svg data-bild="ann" /> }] }];
    render(<OpsFilterPanel layout="blad" ariaLabel="F" groups={medBild} value={{ vem: null }} onChange={() => {}} sorting={sortering()} />);
    fireEvent.click(screen.getByRole("button", { name: "F" }));
    expect(screen.getByRole("button", { name: "Du" }).querySelector('[aria-hidden="true"] [data-bild="du"]')).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ann" }).querySelector("[data-bild]")).toBeNull();
  });

  it("tänds av ett filter, av ändrad sortering och av extraAktiv", () => {
    const { rerender } = render(<OpsFilterPanel layout="blad" ariaLabel="F" groups={grupper} value={{ vem: "du" }} onChange={() => {}} sorting={sortering()} />);
    expect(screen.getByRole("button", { name: "F: Du" }).getAttribute("aria-pressed")).toBe("true");
    rerender(<OpsFilterPanel layout="blad" ariaLabel="F" groups={grupper} value={{ vem: null }} onChange={() => {}} sorting={sortering("senast")} />);
    expect(screen.getByRole("button", { name: "F" }).getAttribute("aria-pressed")).toBe("true");
    rerender(<OpsFilterPanel layout="blad" ariaLabel="F" groups={grupper} value={{ vem: null }} onChange={() => {}} sorting={sortering()} extraAktiv />);
    expect(screen.getByRole("button", { name: "F" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("kastar utan sorting.fallback", () => {
    const s = { ...sortering(), fallback: undefined };
    expect(() => render(<OpsFilterPanel layout="blad" ariaLabel="F" groups={grupper} value={{}} onChange={() => {}} sorting={s} />)).toThrow(/fallback/);
  });
});

describe("OpsFilterChips", () => {
  it("ritar ingenting utan filter", () => {
    const { container } = render(<OpsFilterChips groups={grupper} value={{ vem: null }} onChange={() => {}} />);
    expect(container.innerHTML).toBe("");
  });

  it("ett chip per filter, och krysset tar bort just det", () => {
    const onChange = vi.fn();
    const bort = vi.fn();
    render(<OpsFilterChips groups={grupper} value={{ vem: "du" }} onChange={onChange} extra={[{ key: "kal", text: "Kalendrar: 4 av 5", onRemove: bort }]} />);
    fireEvent.click(screen.getByRole("button", { name: "Ta bort Vem: Du" }));
    expect(onChange).toHaveBeenCalledWith({ vem: null });
    fireEvent.click(screen.getByRole("button", { name: "Ta bort Kalendrar: 4 av 5" }));
    expect(bort).toHaveBeenCalled();
  });
});
