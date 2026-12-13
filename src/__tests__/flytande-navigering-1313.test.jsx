import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { OpsBottomNav } from "../components/OpsBottomNav.jsx";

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
