import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsThemeToggle } from "../components/OpsThemeToggle.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

afterEach(() => {
  globalThis.localStorage?.clear();
  document.documentElement.removeAttribute("data-theme");
});

describe("OpsThemeToggle variant=\"rader\", cllp/lifehub.app#1343", () => {
  it("visar de tre valen direkt som rader, Ljust, Mörkt och Följ systemet, med ikon och utan en knapp som öppnar en popover", () => {
    render(<OpsThemeToggle variant="rader" />);
    const grupp = screen.getByRole("group", { name: "Utseende" });
    const rader = within(grupp).getAllByRole("button");
    expect(rader.map((r) => r.textContent)).toEqual(["Ljust", "Mörkt", "Följ systemet"]);
    for (const r of rader) expect(r.querySelector("svg")).not.toBeNull();
    expect(screen.queryByRole("button", { name: /^Utseende:/ })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    // Följ systemet är förvalet, och bara den raden är vald.
    expect(within(grupp).getByRole("button", { name: "Följ systemet" })).toHaveAttribute("aria-pressed", "true");
    expect(within(grupp).getByRole("button", { name: "Mörkt" })).toHaveAttribute("aria-pressed", "false");
  });

  it("ett tryck skriver läget med setTheme och flyttar bocken", () => {
    render(<OpsThemeToggle variant="rader" />);
    fireEvent.click(screen.getByRole("button", { name: "Mörkt" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(screen.getByRole("button", { name: "Mörkt" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Följ systemet" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "Följ systemet" }));
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });

  it("på engelska", () => {
    render(<OpsSprakProvider sprak="en"><OpsThemeToggle variant="rader" /></OpsSprakProvider>);
    const grupp = screen.getByRole("group", { name: "Appearance" });
    expect(within(grupp).getAllByRole("button").map((r) => r.textContent)).toEqual(["Light", "Dark", "Follow the system"]);
  });

  it("förvalet är fortfarande ikonknappen, och en okänd variant kastar", () => {
    render(<OpsThemeToggle />);
    expect(screen.getByRole("button", { name: "Utseende: Följ systemet" })).toBeInTheDocument();
    const fel = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OpsThemeToggle variant={/** @type {any} */ ("lista")} />)).toThrow(/okänd variant/);
    fel.mockRestore();
  });
});

describe("menyns undervy får sin innehållshöjd, cllp/lifehub.app#1343", () => {
  /** @param {Record<string, unknown>} extra */
  const rita = (extra) => render(<OpsAppShell flytandeNavigering profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" meny={{ sektioner: [[{ key: "utseende", etikett: "Utseende", undervy: <OpsThemeToggle variant="rader" />, ...extra }]], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);

  it("förvalet är menyns höjd också i undervyn, så att en lista som Aktivitet inte hoppar (CP 2026-09-29)", async () => {
    // Rotens höjd följer raderna sedan cllp/lifehub.app#1856, så undervyn får den höjd menyn har när raden trycks. jsdom har ingen layout: höjden ges här.
    const hojd = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(306);
    rita({});
    fireEvent.click(screen.getByRole("button", { name: "Meny", exact: true }));
    const meny = await screen.findByRole("dialog", { name: "Meny" });
    fireEvent.click(within(meny).getByText("Utseende"));
    await waitFor(() => expect(within(meny).getByRole("group", { name: "Utseende" })).toBeInTheDocument());
    expect(meny.style.height).toBe("306px");
    expect(meny.className).toMatch(/(^|\s)max-h-\[min\(32rem/);
    hojd.mockRestore();
  });

  it("en ogiltig undervyHojd kastar", () => {
    const fel = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => rita({ undervyHojd: "kort" })).toThrow(/undervyHojd/);
    fel.mockRestore();
  });

  it("med undervyHojd innehall: undervyn Utseende låses inte vid menyns höjd, bara vid taket, och valen står direkt i den", async () => {
    const hojd = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(306);
    rita({ undervyHojd: "innehall" });
    fireEvent.click(screen.getByRole("button", { name: "Meny", exact: true }));
    const meny = await screen.findByRole("dialog", { name: "Meny" });
    fireEvent.click(within(meny).getByText("Utseende"));
    await waitFor(() => expect(within(meny).getByRole("group", { name: "Utseende" })).toBeInTheDocument());
    expect(meny.style.height).toBe("");
    expect(meny.className).not.toMatch(/(^|\s)h-\[/);
    expect(meny.className).toMatch(/(^|\s)max-h-\[min\(32rem/);
    expect(within(meny).getAllByRole("button", { name: /^(Ljust|Mörkt|Följ systemet)$/ })).toHaveLength(3);
    hojd.mockRestore();
  });
});
