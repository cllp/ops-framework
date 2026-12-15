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


describe("Verktyg i det flytande skalet", () => {
  it("öppnar samma verktygsblad även när Skapa använder snabbmenyn", async () => {
    const navigera = vi.fn((_href, event) => event?.preventDefault?.());
    render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} brand="LifeHub" fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" onNavigate={navigera} apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    const botten = screen.getByRole("navigation", { name: "Snabbnavigering" });
    fireEvent.click(within(botten).getByRole("button", { name: "Verktyg", exact: true }));
    const blad = await screen.findByRole("dialog", { name: "Verktyg" });
    expect(blad).toHaveAttribute("data-appar-ark");
    expect(navigera).not.toHaveBeenCalled();
  });
});

describe("personens fästa verktyg", () => {
  it("låter en medlem anpassa sitt eget val utan att skriva gruppens installationer", async () => {
    const spara = vi.fn();
    const gruppOrdning = vi.fn();
    const poster = Array.from({ length: 7 }, (_, i) => ({ href: `/verktyg-${i}`, label: `Verktyg ${i}`, icon: <svg aria-hidden="true" /> }));
    render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} personligaVerktyg={{ omfattning: "u1|g1", poster, valda: [poster[0].href], ordning: [], onSpara: spara }} brand="LifeHub" fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false, onOrdning: gruppOrdning }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    expect(within(document.querySelector("[data-ops-toppkapsel]")).getByRole("link", { name: "Verktyg 0" })).toBeInTheDocument();
    const botten = screen.getByRole("navigation", { name: "Snabbnavigering" });
    fireEvent.click(within(botten).getByRole("button", { name: "Verktyg", exact: true }));
    const blad = await screen.findByRole("dialog", { name: "Verktyg" });
    fireEvent.click(within(blad).getByRole("button", { name: "Anpassa", exact: true }));
    expect(within(blad).queryByRole("button", { name: "Byt ordning" })).toBeNull();
    for (let i = 1; i < 6; i += 1) fireEvent.click(within(blad).getByRole("checkbox", { name: `Verktyg ${i}` }));
    expect(within(blad).getByRole("checkbox", { name: "Verktyg 6" })).toBeDisabled();
    fireEvent.click(within(blad).getByRole("button", { name: "Flytta upp: Verktyg 1" }));
    fireEvent.click(within(blad).getByRole("button", { name: "Spara", exact: true }));
    await waitFor(() => expect(spara).toHaveBeenCalledWith({ valda: ["/verktyg-1", "/verktyg-0", "/verktyg-2", "/verktyg-3", "/verktyg-4", "/verktyg-5"], ordning: ["/verktyg-1", "/verktyg-0", "/verktyg-2", "/verktyg-3", "/verktyg-4", "/verktyg-5", "/verktyg-6"] }));
    expect(gruppOrdning).not.toHaveBeenCalled();
  });
});

describe("rader utan kortyta", () => {
  it("behåller läsning och försenatord när den rundade kortytan tas bort", async () => {
    const { OpsEventList } = await import("../components/OpsEventList.jsx");
    render(<OpsEventList rader events={[{ id: "prov", title: "Betala fakturan", daysLeft: -1, details: <p>Underlaget finns här</p> }]} />);
    expect(screen.getByText("Försenat")).toBeInTheDocument();
    // ⛔ 0.323.0 (lifehub.app#1346): raden är en `OpsListrad`, utan kortyta runt sig, och pilen fäller ut detaljerna på plats.
    const rad = screen.getByText("Betala fakturan").closest("li");
    expect(rad).toHaveAttribute("data-listrad");
    expect(rad.className).not.toMatch(/radius-card|bg-raised/);
    fireEvent.click(within(rad).getByRole("button", { name: "Visa detaljer för Betala fakturan" }));
    expect(screen.getByText("Underlaget finns här")).toBeInTheDocument();
  });
});

it("byter från Verktyg till profilmenyn utan att lämna två blad öppna", async () => {
  render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
  fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg", exact: true }));
  await screen.findByRole("dialog", { name: "Verktyg" });
  fireEvent.click(document.querySelector('[data-ops-toppkapsel] button[aria-label="Meny"]'));
  await waitFor(() => expect(document.querySelector("[data-appar-ark]")).toBeNull());
  expect(await screen.findByRole("button", { name: "Logga ut", exact: true })).toBeInTheDocument();
});

it("stänger Skapa-snabbmenyn när profilen öppnas", async () => {
  const inspelare = { starta: vi.fn(async () => {}), stoppa: vi.fn(async () => ({ blob: new Blob(["a"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 1 })), kasta: vi.fn(), niva: () => 0 };
  render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" flytandeSkapa={["/idag"]} talk={{ onTalk: vi.fn(), inspelare }} skapa={{ arende: () => null, lage: "g" }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
  fireEvent.click(document.querySelector("[data-ops-flytande-skapa]"));
  await screen.findByRole("dialog", { name: "Skapa", exact: true });
  fireEvent.click(document.querySelector('[data-ops-toppkapsel] button[aria-label="Meny"]'));
  await waitFor(() => expect(document.querySelector('[data-ops-snabbmeny="skapa"]')).toBeNull());
  expect(await screen.findByRole("button", { name: "Logga ut", exact: true })).toBeInTheDocument();
});
