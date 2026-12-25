import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { useOpsDetaljlage } from "../index.js";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * Detaljläget på telefon (cllp/lifehub.app#1468, CP 2026-12-18): en vy som visar en detalj får skalet att byta bottenrad och toppkapsel mot en
 * smal rad med tillbaka, rubrik och högst två åtgärder. På dator, och utan detaljläge, är allt som förut.
 */

/** @param {boolean} smal */
function matchMedia(smal) {
  vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: smal && q.includes("max-width"), media: q, addEventListener() {}, removeEventListener() {} }));
}
afterEach(() => vi.unstubAllGlobals());

const FASTA = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };

/** @param {{ detalj?: any, flytande?: boolean }} p */
function Skal({ detalj, flytande = true }) {
  function Vy() {
    useOpsDetaljlage(detalj);
    return <p>Innehåll</p>;
  }
  return (
    <OpsAppShell flytandeNavigering={flytande} profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} brand="LifeHub" fasta={FASTA} moduler={[]} activeHref="/idag" meny={{ sektioner: [[{ key: "a", etikett: "Aktivitet", onClick: vi.fn() }]], onLoggaUt: vi.fn() }}>
      <Vy />
    </OpsAppShell>
  );
}

const DETALJ = (/** @type {any} */ extra) => ({ titel: "Dev", undertitel: "6 medlemmar", tillbakaEtikett: "Tillbaka", onTillbaka: vi.fn(), ...extra });

describe("detaljläget i skalet", () => {
  it("(a) på telefon ritas varken bottenraden, toppkapseln eller TALK, och den smala raden har tillbaka, rubrik, undertitel och åtgärder", () => {
    matchMedia(true);
    const sok = vi.fn();
    render(<Skal detalj={DETALJ({ atgarder: [{ etikett: "Sök", ikon: <svg data-testid="sok" />, onClick: sok }] })} />);
    expect(document.querySelector("nav[data-ops-bottenrad]")).toBeNull();
    expect(document.querySelector("[data-ops-toppkapsel]")).toBeNull();
    expect(document.querySelector("[data-ops-flytande-talk]")).toBeNull();
    const rad = /** @type {HTMLElement} */ (document.querySelector("[data-ops-detaljrad]"));
    expect(rad).not.toBeNull();
    expect(within(rad).getByText("Dev")).toBeInTheDocument();
    expect(within(rad).getByText("6 medlemmar")).toBeInTheDocument();
    expect(within(rad).getByRole("button", { name: "Tillbaka" })).toBeInTheDocument();
    fireEvent.click(within(rad).getByRole("button", { name: "Sök" }));
    expect(sok).toHaveBeenCalledTimes(1);
    // Inget streck under raden, och innehållet reserverar ingen plats för en bottenrad.
    expect(rad.className).not.toMatch(/border-b/);
    expect(document.querySelector("main")?.className).toContain("pb-[calc(var(--safe-bottom)");
    expect(document.querySelector("[data-ops-detaljlage]")).not.toBeNull();
  });

  it("(b) utan detaljläge är allt som förut, på telefon och på dator", () => {
    matchMedia(true);
    const { unmount } = render(<Skal />);
    expect(document.querySelector("nav[data-ops-bottenrad]")).not.toBeNull();
    expect(document.querySelector("[data-ops-toppkapsel]")).not.toBeNull();
    expect(document.querySelector("[data-ops-detaljrad]")).toBeNull();
    unmount();
    // På dator ändras inget heller när en vy visar en detalj.
    matchMedia(false);
    render(<Skal detalj={DETALJ()} />);
    expect(document.querySelector("nav[data-ops-bottenrad]")).not.toBeNull();
    expect(document.querySelector("[data-ops-toppkapsel]")).not.toBeNull();
    expect(document.querySelector("[data-ops-detaljrad]")).toBeNull();
  });

  it("(c) pilen anropar onTillbaka", () => {
    matchMedia(true);
    const onTillbaka = vi.fn();
    render(<Skal detalj={DETALJ({ onTillbaka })} />);
    fireEvent.click(screen.getByRole("button", { name: "Tillbaka" }));
    expect(onTillbaka).toHaveBeenCalledTimes(1);
  });

  it("när vyn lämnar detaljen kommer bottenraden och toppkapseln tillbaka", () => {
    matchMedia(true);
    const { rerender } = render(<Skal detalj={DETALJ()} />);
    expect(document.querySelector("nav[data-ops-bottenrad]")).toBeNull();
    rerender(<Skal />);
    expect(document.querySelector("nav[data-ops-bottenrad]")).not.toBeNull();
    expect(document.querySelector("[data-ops-detaljrad]")).toBeNull();
  });

  it("⛔ #1736: skalet är omritat i SAMMA svep som detaljen lämnar, så att rullningen återställs på en sida med sin fulla höjd", () => {
    matchMedia(true);
    // Utan `act`: den kör också det som annars väntar till efter bildrutan, och då syns inte skillnaden. `flushSync` är ett tryck.
    const miljo = /** @type {any} */ (globalThis);
    const fore = miljo.IS_REACT_ACT_ENVIRONMENT;
    miljo.IS_REACT_ACT_ENVIRONMENT = false;
    const plats = document.body.appendChild(document.createElement("div"));
    const rot = createRoot(plats);
    try {
      flushSync(() => rot.render(<Skal detalj={DETALJ()} />));
      expect(plats.querySelector("[data-ops-detaljrad]")).not.toBeNull();
      flushSync(() => rot.render(<Skal />));
      expect(plats.querySelector("[data-ops-detaljrad]")).toBeNull();
      expect(plats.querySelector("main")?.className).toContain("var(--bottom-nav-h)");
    } finally {
      flushSync(() => rot.unmount());
      plats.remove();
      miljo.IS_REACT_ACT_ENVIRONMENT = fore;
    }
  });

  it("fel form kastar ett tydligt fel", () => {
    matchMedia(true);
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    // Utan skal: skalets felgräns fångar annars felet och visar en felruta.
    const Vy = (/** @type {{ d: any }} */ { d }) => {
      useOpsDetaljlage(d);
      return null;
    };
    expect(() => render(<Vy d={DETALJ({ titel: "" })} />)).toThrow(/titel/);
    expect(() => render(<Vy d={DETALJ({ onTillbaka: "x" })} />)).toThrow(/onTillbaka/);
    const tre = [1, 2, 3].map((i) => ({ etikett: `A${i}`, ikon: <svg />, onClick() {} }));
    expect(() => render(<Vy d={DETALJ({ atgarder: tre })} />)).toThrow(/högst 2/);
    expect(() => render(<Vy d={DETALJ({ atgarder: [{ etikett: "A", ikon: "x", onClick() {} }] })} />)).toThrow(/ikon/);
    expect(() => render(<Vy d={null} />)).not.toThrow();
    tyst.mockRestore();
  });
});

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
];

describe("en öppen chatt i OpsMeddelanden", () => {
  async function underlag() {
    let t = Date.now() - 60000;
    const samtal = createSamtalskalla({ kalla: createMemorySource({}), klocka: () => (t += 1000) });
    const p = await samtal.oppnaPrivat({ groupId: "g", uid: "bo", annan: "anna" });
    await samtal.skicka(p.id, { text: "Kan du titta på fakturan?", av: "bo" });
    return { samtal, privat: p };
  }
  const chatt = (/** @type {any} */ samtal, /** @type {any} */ p, onValj = vi.fn()) => (
    <OpsAppShell brand="LifeHub" fasta={FASTA} moduler={[]} activeHref="/idag">
      <OpsMeddelanden kalla={samtal} uid="anna" groupId="g" gruppNamn="Alfa AB" medlemmar={MEDLEMMAR} onValj={onValj} {...p} />
    </OpsAppShell>
  );

  it("(d) aktiverar detaljläget på telefon: smal rad med samtalets namn, ingen bottenrad, och pilen går tillbaka till listan", async () => {
    matchMedia(true);
    const { samtal, privat } = await underlag();
    const onValj = vi.fn();
    render(chatt(samtal, { valt: privat.id }, onValj));
    const rad = await waitFor(() => /** @type {HTMLElement} */ (document.querySelector("[data-ops-detaljrad]")));
    expect(within(rad).getByText("Bo Lind")).toBeInTheDocument();
    expect(within(rad).getByRole("button", { name: "Sök i samtalet" })).toBeInTheDocument();
    expect(document.querySelector("nav[data-ops-bottenrad]")).toBeNull();
    // Samtalet ritar inte sin egen rubrikrad eller sin egen "Tillbaka", skalets rad har tagit över.
    expect(document.querySelector("[data-ops-samtal] header")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Tillbaka" })).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Skriv ett meddelande" })).toBeInTheDocument();
    fireEvent.click(within(rad).getByRole("button", { name: "Tillbaka" }));
    expect(onValj).toHaveBeenCalled();
  });

  it("på dator ändras inget: ingen smal rad, samtalets egen rubrikrad och bottenraden finns kvar", async () => {
    matchMedia(false);
    const { samtal, privat } = await underlag();
    render(chatt(samtal, { valt: privat.id }));
    await screen.findByRole("textbox", { name: "Skriv ett meddelande" });
    expect(document.querySelector("[data-ops-detaljrad]")).toBeNull();
    expect(document.querySelector("[data-ops-samtal] header")).not.toBeNull();
    expect(document.querySelector("nav[data-ops-bottenrad]")).not.toBeNull();
  });
});
