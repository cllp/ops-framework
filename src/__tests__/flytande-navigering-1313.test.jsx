import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsBottomNav } from "../components/OpsBottomNav.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";

const NAV = [
  { href: "/idag", label: "Idag", icon: <svg aria-hidden="true" /> },
  { href: "/kalender", label: "Kalender", icon: <svg aria-hidden="true" /> },
  { href: "/verktyg", label: "Verktyg", icon: <svg aria-hidden="true" /> },
];

describe("flytande bottenkapsel, CP:s beslut i #1313", () => {
  it("behåller tre destinationer i kapseln och samma mikrofon som en separat knapp", () => {
    const navigera = vi.fn((href, event) => event.preventDefault());
    const tala = vi.fn();
    render(<OpsBottomNav flytande utanMeny nav={NAV} activeHref="/kalender" onNavigate={navigera} primaryAction={{ label: "Fråga agenten", onClick: tala, icon: <svg aria-hidden="true" />, talk: { lage: "vila" } }} />);
    const rad = screen.getByRole("navigation", { name: "Snabbnavigering" });
    const kapsel = rad.querySelector("[data-flytande-kapsel]");
    expect(kapsel).not.toBeNull();
    expect(within(kapsel).getAllByRole("link").map((el) => el.getAttribute("href"))).toEqual(NAV.map((el) => el.href));
    expect(within(kapsel).getByRole("link", { name: "Kalender" })).toHaveAttribute("aria-current", "page");
    const mikrofon = within(rad).getByRole("button", { name: "Fråga agenten" });
    expect(kapsel.contains(mikrofon)).toBe(false);
    fireEvent.click(mikrofon);
    expect(tala).toHaveBeenCalledTimes(1);
    fireEvent.click(within(kapsel).getByRole("link", { name: "Idag" }));
    expect(navigera.mock.calls[0][0]).toBe("/idag");
    expect(within(rad).queryByRole("button", { name: "Meny" })).toBeNull();
  });

  it("behåller befintlig rad och Meny när flytande läge inte valts", () => {
    render(<OpsBottomNav nav={NAV} activeHref="/idag" />);
    expect(screen.getByRole("button", { name: "Meny" })).toBeInTheDocument();
    expect(document.querySelector("[data-flytande-kapsel]")).toBeNull();
  });
});


describe("profilmenyn och toppkapseln i #1313", () => {
  it("öppnar samma meny från profilen utan en andra Meny-knapp i botten", async () => {
    const aktivitet = vi.fn();
    render(<OpsAppShell flytandeNavigering profilInnehall={<span>CP</span>} brand="LifeHub" fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" meny={{ sektioner: [[{ key: "aktivitet", etikett: "Aktivitet", onClick: aktivitet }]], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    const profil = screen.getByRole("button", { name: "Meny", exact: true });
    const kapsel = document.querySelector("[data-ops-toppkapsel]");
    expect(kapsel).not.toBeNull();
    expect(kapsel.contains(profil)).toBe(true);
    expect(within(profil).getByText("CP")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Meny", exact: true })).toHaveLength(1);
    expect(document.querySelector("[data-flytande-kapsel]")).not.toBeNull();
    fireEvent.click(profil);
    const meny = await screen.findByRole("dialog");
    fireEvent.click(within(meny).getByText("Aktivitet"));
    await waitFor(() => expect(aktivitet).toHaveBeenCalledTimes(1));
  });
});
