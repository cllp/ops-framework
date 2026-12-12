import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";

// Slutbeslutet i lifehub.app#1304 ersätter den sammanslagna fliken.
// Även en äldre appkonfiguration ska ge två egna destinationer under övergången.
const fasta = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" }, meddelanden: { href: "/meddelanden", badge: 3 } };

describe("Separata dagvyer i bottenraden, lifehub.app#1304", () => {
  it.each([["sv", "Snabbnavigering", "Idag", "Kalender"], ["en", "Quick navigation", "Today", "Calendar"]])("%s: Idag och Kalender har egna adresser och Meddelanden tar ingen av platserna", (sprak, namn, idag, kalender) => {
    render(<OpsAppShell brand="Prov" fasta={fasta} moduler={[]} activeHref="/idag" sprak={sprak}>Innehåll</OpsAppShell>);
    const rad = within(screen.getByRole("navigation", { name: namn }));
    expect(rad.getByRole("link", { name: idag }).getAttribute("href")).toBe("/idag");
    expect(rad.getByRole("link", { name: kalender }).getAttribute("href")).toBe("/kalender");
    expect(rad.queryByRole("link", { name: /Meddelanden|Messages/ })).toBeNull();
  });

  it.each(["/idag", "/kalender"])("från %s går ett tryck direkt till den andra dagvyn och tillbaka utan en gömd växling", (adress) => {
    const navigera = vi.fn((_h, e) => e.preventDefault());
    const skal = (href) => <OpsAppShell brand="Prov" fasta={fasta} moduler={[]} activeHref={href} onNavigate={navigera}>Innehåll</OpsAppShell>;
    const { rerender } = render(skal(adress));
    const rad = () => within(screen.getByRole("navigation", { name: "Snabbnavigering" }));
    const mal = adress === "/idag" ? "/kalender" : "/idag";
    const namn = mal === "/idag" ? "Idag" : "Kalender";
    fireEvent.click(rad().getByRole("link", { name: namn }));
    expect(navigera).toHaveBeenLastCalledWith(mal, expect.anything());
    rerender(skal(mal));
    expect(rad().getByRole("link", { name: namn }).getAttribute("aria-current")).toBe("page");
    expect(rad().getByRole("link", { name: adress === "/idag" ? "Idag" : "Kalender" }).getAttribute("href")).toBe(adress);
  });
});
