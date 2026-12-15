import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";

// ⛔ cllp/lifehub.app#1351 (CP:s beslut 2026-12-15): toppraden utan band, glaset, den valda flikens yta och Verktyg-kortet. jsdom kör ingen CSS,
// så här provas strukturen och beteendet. Hur det ser ut och var det står mäts i Chromium (`scripts/check-glas.mjs`).
const FASTA = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };

/** @param {{ navigera?: (href: string, e: any) => void, activeHref?: string, flytande?: boolean }} [p] */
function Skal({ navigera, activeHref = "/idag", flytande = true } = {}) {
  return (
    <OpsAppShell
      flytandeNavigering={flytande}
      profilInnehall={flytande ? <span>CP</span> : undefined}
      // Profilen står överst i menyn sedan cllp/lifehub.app#1343 (0.329.0), och skalet kräver då namnet och vägen dit.
      profilNamn={flytande ? "Claes Philip" : undefined}
      onProfil={flytande ? () => {} : undefined}
      brand="LifeHub"
      fasta={FASTA}
      moduler={[]}
      activeHref={activeHref}
      onNavigate={navigera}
      grupper={{ lista: [{ id: "g", namn: "Alfa", roll: "agare" }, { id: "b", namn: "Bandet", roll: "medlem" }], aktiv: "g", onValj: () => {} }}
      apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false }}
      meny={{ sektioner: [], onLoggaUt: vi.fn() }}
    >
      <p>Innehåll</p>
    </OpsAppShell>
  );
}

describe("toppraden med den flytande raden (lifehub.app#1351)", () => {
  it("är inget band: huvudet är genomskinligt och kapslarna är glas", () => {
    render(<Skal />);
    const huvud = /** @type {HTMLElement} */ (document.querySelector("header[data-ops-topprad]"));
    expect(huvud.className.split(/\s+/)).toContain("bg-transparent");
    expect(huvud.className).not.toMatch(/\bbg-canvas\b|\bbg-surface\b/);
    expect(document.querySelector("[data-ops-toppkapsel]")?.className.split(/\s+/)).toContain("ops-glas");
    expect(document.querySelector("header [data-gruppvaxlare]")?.closest(".ops-glas")).not.toBeNull();
  });

  it("toningen bakom huvudet syns bara när sidan har rullats", () => {
    render(<Skal />);
    const huvud = /** @type {HTMLElement} */ (document.querySelector("header[data-ops-topprad]"));
    expect(huvud.querySelector("[data-ops-toppton]")).not.toBeNull();
    expect(huvud.hasAttribute("data-ops-rullad")).toBe(false);
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 200, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    expect(huvud.hasAttribute("data-ops-rullad")).toBe(true);
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    expect(huvud.hasAttribute("data-ops-rullad")).toBe(false);
  });

  it("utan den flytande raden är huvudet som förut", () => {
    render(<Skal flytande={false} />);
    const huvud = /** @type {HTMLElement} */ (document.querySelector("header[data-ops-topprad]"));
    expect(huvud.className.split(/\s+/)).toContain("bg-surface");
    expect(huvud.querySelector("[data-ops-toppton]")).toBeNull();
  });
});

describe("den valda fliken (lifehub.app#1351)", () => {
  it("har en yta i kapseln", () => {
    render(<Skal />);
    const kapsel = /** @type {HTMLElement} */ (document.querySelector("[data-flytande-kapsel]"));
    expect(kapsel.className.split(/\s+/)).toContain("ops-glas");
    // jsdom mäter inga rutor (bredden är 0), så ytan ritas inte här. Lagret den mäts i finns, och läget mäts i check-glas avsnitt 9.
    expect(kapsel.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("Verktyg-kortet (lifehub.app#1351, CP:s beslut ca 10.05)", () => {
  it("är ett kort med handtag och utan kryss, och raden går att trycka på medan det är öppet", async () => {
    const navigera = vi.fn((/** @type {string} */ _h, /** @type {any} */ e) => e?.preventDefault?.());
    render(<Skal navigera={navigera} />);
    const botten = screen.getByRole("navigation", { name: "Snabbnavigering" });
    fireEvent.click(within(botten).getByRole("button", { name: "Verktyg", exact: true }));
    const kort = await screen.findByRole("dialog", { name: "Verktyg" });
    expect(kort).toHaveAttribute("data-appar-kort");
    expect(kort.querySelector("[data-ark-handtag]")).not.toBeNull();
    expect(within(kort).queryByRole("button", { name: /Stäng/ })).toBeNull();
    // Verktyg står som vald flik medan kortet är öppet. (Radix döljer raden för skärmläsaren medan dialogen är öppen, så den hittas med sitt attribut.)
    expect(botten.querySelector("[data-ops-appar-knapp]")).toHaveAttribute("aria-current", "page");
    // Kalender går dit och stänger kortet.
    fireEvent.click(/** @type {HTMLElement} */ (botten.querySelector('a[href="/kalender"]')));
    expect(navigera.mock.calls.at(-1)?.[0]).toBe("/kalender");
    await waitFor(() => expect(document.querySelector("[data-appar-kort]")).toBeNull());
  });

  it("ett nytt tryck på Verktyg stänger kortet, och Escape gör det också", async () => {
    render(<Skal />);
    const botten = screen.getByRole("navigation", { name: "Snabbnavigering" });
    const verktyg = within(botten).getByRole("button", { name: "Verktyg", exact: true });
    fireEvent.click(verktyg);
    await screen.findByRole("dialog", { name: "Verktyg" });
    fireEvent.click(verktyg);
    await waitFor(() => expect(document.querySelector("[data-appar-kort]")).toBeNull());
    fireEvent.click(verktyg);
    const kort = await screen.findByRole("dialog", { name: "Verktyg" });
    fireEvent.keyDown(kort, { key: "Escape" });
    await waitFor(() => expect(document.querySelector("[data-appar-kort]")).toBeNull());
  });

  it("utan den flytande raden är det arket som förut", async () => {
    render(<Skal flytande={false} />);
    fireEvent.click(/** @type {HTMLElement} */ (document.querySelector("nav[data-ops-bottenrad] [data-ops-appar-knapp]")));
    const ark = await screen.findByRole("dialog", { name: "Verktyg" });
    expect(ark).toHaveAttribute("data-appar-ark");
    expect(ark).not.toHaveAttribute("data-appar-kort");
  });
});

describe("gruppanelen är ett eget glasark (lifehub.app#1351)", () => {
  it("rundat, med luft mot kanten och under gruppknappen", async () => {
    // Telefonen: `md` (48rem) svarar smal, som i gruppanelen-727.test.jsx.
    const fore = window.matchMedia;
    window.matchMedia = /** @type {any} */ ((/** @type {string} */ q) => ({ matches: q.includes("47.99rem"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    try {
    render(<Skal />);
    const knapp = document.querySelector("header [data-gruppvaxlare]");
    expect(knapp?.getAttribute("aria-haspopup")).toBe("dialog");
    fireEvent.click(/** @type {HTMLElement} */ (knapp));
    const ark = await waitFor(() => {
      const el = /** @type {HTMLElement | null} */ (document.querySelector("[data-gruppanel-glas]"));
      expect(el).not.toBeNull();
      return /** @type {HTMLElement} */ (el);
    });
    const k = ark.className.split(/\s+/);
    expect(k).toEqual(expect.arrayContaining(["ops-glas", "rounded-card", "top-[calc(var(--sloja-topp)+var(--gruppark-luft))]"]));
    expect(k).not.toContain("bottom-0");
    } finally {
      window.matchMedia = fore;
    }
  });
});
