import { describe, it, expect, vi } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsCalendar } from "../components/OpsCalendar.jsx";
import { useDagflikSkapa } from "../components/dagflik.js";

const fasta = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" }, meddelanden: { href: "/chatt", badge: 3 } };
const skal = (activeHref, onNavigate, sprak = "sv") => <OpsAppShell brand="Prov" fasta={fasta} moduler={[]} activeHref={activeHref} onNavigate={onNavigate} sprak={sprak}>Innehåll</OpsAppShell>;

describe("Gemensam dagflik, del av lifehub.app#1276", () => {
  it("växlar från Idag till Kalender och behåller den senast besökta vyn på en annan sida", () => {
    const navigera = vi.fn((_href, e) => e.preventDefault());
    const { rerender } = render(skal("/idag", navigera));
    const rad = () => within(screen.getByRole("navigation", { name: "Snabbnavigering" }));
    const idag = rad().getByRole("link", { name: "Byt till Kalender" });
    expect(idag.textContent).toBe("Idag");
    expect(idag.getAttribute("href")).toBe("/kalender");
    expect(idag.getAttribute("aria-current")).toBe("page");
    expect(idag.querySelectorAll("[data-dagprick]")).toHaveLength(2);
    fireEvent.click(idag);
    expect(navigera.mock.calls[0][0]).toBe("/kalender");
    rerender(skal("/kalender", navigera));
    expect(rad().getByRole("link", { name: "Byt till Idag" }).textContent).toBe("Kalender");
    rerender(skal("/chatt", navigera));
    const tillbaka = rad().getByRole("link", { name: "Gå till Kalender" });
    expect(tillbaka.getAttribute("href")).toBe("/kalender");
    expect(tillbaka.getAttribute("aria-current")).toBeNull();
    expect(rad().getByRole("link", { name: /Meddelanden/ }).getAttribute("aria-current")).toBe("page");
  });

  it("ger samma växling och destinationsnamn på engelska", () => {
    render(skal("/kalender", vi.fn(), "en"));
    const rad = within(screen.getByRole("navigation", { name: "Quick navigation" }));
    expect(rad.getByRole("link", { name: "Switch to Today" }).textContent).toBe("Calendar");
    expect(rad.getByRole("link", { name: /Messages/ }).getAttribute("href")).toBe("/chatt");
  });

  it("långtryckets tillgängliga knapp öppnar Verktygs menyform med rätt ordning", async () => {
    render(<OpsAppShell brand="Prov" fasta={fasta} moduler={[]} activeHref="/idag" skapa={{ handelse: () => null }}>Innehåll</OpsAppShell>);
    fireEvent.click(screen.getByRole("button", { name: "Idag och Kalender" }));
    const meny = await screen.findByRole("dialog", { name: "Idag och Kalender" });
    expect(within(meny).getAllByRole("button").map((b) => b.textContent)).toEqual(["Ny händelse", "Kalender", "Idag"]);
    expect(meny.querySelector('[data-snabbmeny="appar"]')).not.toBeNull();
    expect(meny.querySelector('[aria-current="page"]')).toBeNull();
  });

  it("Idag-vyn ger sin visade dag till samma skapa-åtgärd", async () => {
    const skapa = vi.fn();
    function Idag() {
      useDagflikSkapa(() => skapa("2026-12-11"));
      return <p>Fredag 11 december</p>;
    }
    render(<OpsAppShell brand="Prov" fasta={fasta} moduler={[]} activeHref="/idag" skapa={{ handelse: () => null }}><Idag /></OpsAppShell>);
    fireEvent.click(screen.getByRole("button", { name: "Idag och Kalender" }));
    const meny = await screen.findByRole("dialog", { name: "Idag och Kalender" });
    fireEvent.click(within(meny).getByRole("button", { name: "Ny händelse" }));
    await vi.waitFor(() => expect(skapa).toHaveBeenCalledWith("2026-12-11"));
  });
});

describe("Kalenderns verktygsrad och hämtgest, del av #1276", () => {
  const kalender = (props = {}) => <OpsCalendar ariaLabel="Provkalender" entries={[]} monthsBack={0} monthsForward={0} today={new Date(2026, 11, 10)} {...props} />;
  const dra = (yta, dx = 0, dy = 90) => {
    fireEvent.touchStart(yta, { touches: [{ clientX: 20, clientY: 20 }] });
    fireEvent.touchEnd(yta, { touches: [], changedTouches: [{ clientX: 20 + dx, clientY: 20 + dy }] });
  };

  it("lägger appens kontroll sist i den befintliga verktygsraden", () => {
    render(kalender({ verktygsradSlut: <button>Inställningar</button> }));
    const rad = screen.getByRole("toolbar", { name: "Kalenderverktyg" });
    expect(within(rad).getAllByRole("button").at(-1).textContent).toBe("Inställningar");
  });

  it("hämtar efter en tydlig lodrät dragning på telefon, inte sidled eller små rörelser", () => {
    vi.stubGlobal("innerWidth", 390);
    try {
      const hamta = vi.fn();
      render(kalender({ onHamtaIgen: hamta }));
      const yta = screen.getByRole("region", { name: "Provkalender" });
      dra(yta, 90, 20);
      dra(yta, 0, 30);
      expect(hamta).not.toHaveBeenCalled();
      dra(yta);
      expect(hamta).toHaveBeenCalledTimes(1);
    } finally { vi.unstubAllGlobals(); }
  });

  it("hämtar inte på dator eller under en pågående hämtning", () => {
    const hamta = vi.fn();
    const { rerender } = render(kalender({ onHamtaIgen: hamta }));
    const yta = screen.getByRole("region", { name: "Provkalender" });
    vi.stubGlobal("innerWidth", 1280);
    try {
      dra(yta);
      vi.stubGlobal("innerWidth", 390);
      rerender(kalender({ onHamtaIgen: hamta, hamtar: true }));
      dra(yta);
      expect(hamta).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
});
