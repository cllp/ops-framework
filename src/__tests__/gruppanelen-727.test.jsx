import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsBottomNav } from "../components/OpsBottomNav.jsx";
import { OpsIconLink } from "../components/OpsIconLink.jsx";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { computeAccessibleName } from "dom-accessibility-api";

/**
 * ⛔ GRUPPANELEN, HUSET, INGET SVEP OCH TRYCKET PÅ FLIKEN MAN STÅR I (cllp/ops-framework#727).
 *
 * CP 2026-12-10, "Kör på 2", med skisserna `gruppanelen-v1.1.png` och `hemknappen-v1.0.png`. Proven trycker, sveper och rullar och läser
 * vad som hände, inte att namnen finns i källan. Formen (272 px, glas, under toppraden) mäts i webbläsaren, i check-skalyta avsnitt 68.
 *
 * Panelen finns bara under `md`, där arket "Byt grupp" var. jsdom har ingen `matchMedia`, och då är skärmen bred (`useSmalSkarm`): proven
 * som vill åt panelen ger en `matchMedia` som svarar att skärmen är smal, och ett prov visar att arket står kvar på bred skärm.
 */

const fasta = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } };
const FEM = ["Claes", "Dev", "Grok", "Kulturrum", "TAM"].map((namn, i) => ({ id: `g${i + 1}`, namn, roll: /** @type {const} */ (i === 0 ? "agare" : "medlem") }));
const meny = { sektioner: [], onLoggaUt: () => {} };

/** @param {{ lista?: any[], onValj?: (id: string) => void, hem?: any, onSkapa?: () => void }} p */
function Skal({ lista = FEM, onValj = () => {}, hem, onSkapa = () => {} }) {
  const [aktiv, setAktiv] = useState("g2");
  return (
    <OpsAppShell
      brand="Ops"
      fasta={fasta}
      activeHref="/idag"
      anvandare={<OpsIconLink href="/profil" label="Min profil" icon={<i />} />}
      meny={meny}
      grupper={{
        lista,
        aktiv,
        onSkapa,
        onRedigera: () => {},
        onValj: (id) => {
          onValj(id);
          setAktiv(id);
        },
        ...(hem ? { hem } : {}),
      }}
    >
      <p>innehåll</p>
    </OpsAppShell>
  );
}

/** Telefonen: `md` (48rem) svarar smal, allt annat nej. */
function smalSkarm() {
  window.matchMedia = /** @type {any} */ ((/** @type {string} */ q) => ({
    matches: q.includes("47.99rem"),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }));
}

const panelen = () => /** @type {HTMLElement | null} */ (document.querySelector("[data-gruppanel-glas]"));
// ⛔ Ur DOM:en och inte ur tillgänglighetsträdet: medan panelen är öppen döljer Radix huvudet för skärmläsaren (`aria-hidden`).
const huvud = () => /** @type {HTMLElement} */ (document.querySelector("header"));
const gruppikon = () => /** @type {HTMLElement} */ (huvud().querySelector("[data-gruppvaxlare]"));
const bottenrad = () => /** @type {HTMLElement} */ (document.querySelector("nav[data-ops-bottenrad]"));
const menyKnapp = () => /** @type {HTMLElement} */ (within(bottenrad()).getByText("Meny").closest("button"));
const vanta = (/** @type {number} */ ms) => act(() => new Promise((r) => setTimeout(r, ms)));
/** Så länge en stängning får ta: bakåt i jsdom (`popstate`) och Radix fokus tillbaka kommer några varv senare. */
const STANGT = 150;

/** @param {EventTarget} el @param {string} typ */
function peka(el, typ, x = 40, y = 40) {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: "touch" });
  act(() => {
    el.dispatchEvent(ev);
  });
}

/** Ett finger som sveper: `touchstart`, fyra `touchmove` och `touchend`, rappt. */
function svep(/** @type {Element} */ mal, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ dx) {
  const skicka = (/** @type {string} */ typ, /** @type {number} */ px, /** @type {boolean} */ med = true) => {
    const ev = new Event(typ, { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "touches", { value: med ? [{ clientX: px, clientY: y }] : [] });
    act(() => {
      mal.dispatchEvent(ev);
    });
  };
  skicka("touchstart", x);
  for (let i = 1; i <= 4; i += 1) skicka("touchmove", x + (dx * i) / 4);
  skicka("touchend", x + dx, false);
}

/** @type {any} */
let matchMediaFore;
beforeEach(() => {
  matchMediaFore = window.matchMedia;
});
afterEach(() => {
  cleanup();
  window.matchMedia = matchMediaFore;
  vi.restoreAllMocks();
});

describe("gruppanelen på telefonen (#727, punkt 1)", () => {
  it("⛔ ett tryck på gruppikonen öppnar panelen, inte arket, och ikonen heter \"Byt grupp, <grupp> vald\" med aria-expanded", async () => {
    smalSkarm();
    render(<Skal />);
    await vanta(0);
    const ikon = gruppikon();
    expect(ikon.getAttribute("aria-label")).toBe("Byt grupp, Dev vald");
    expect(ikon.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(ikon);
    await screen.findByRole("dialog", { name: "Byt grupp" });
    expect(panelen()).not.toBeNull();
    expect(gruppikon().getAttribute("aria-expanded")).toBe("true");
    // Den enda dialogen är panelen: inget ark "Byt grupp" bredvid.
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "Byt grupp" })).toBe(panelen());
  });

  it("⛔ en rad är ikon och namn: ingen roll, ingen penna, inget medlemsantal, ingen rad Översikt, den valda markerad och Ny grupp sist", async () => {
    smalSkarm();
    render(<Skal />);
    await vanta(0);
    fireEvent.click(gruppikon());
    await screen.findByRole("dialog", { name: "Byt grupp" });
    const p = /** @type {HTMLElement} */ (panelen());
    const knappar = within(p).getAllByRole("button");
    // Golv: fem grupper och Ny grupp, i appens ordning (hemgruppen först är appens lista). Namnet är det skärmläsaren hör.
    expect(knappar.map((k) => computeAccessibleName(k))).toEqual(["Claes", "Dev", "Grok", "Kulturrum", "TAM", "Ny grupp"]);
    expect(p.textContent).not.toMatch(/Ägare|Admin|Medlem|medlemmar|Översikt/);
    expect(within(p).queryByRole("button", { name: /Redigera/ })).toBeNull();
    expect(knappar.filter((k) => k.getAttribute("aria-current") === "true").map((k) => computeAccessibleName(k))).toEqual(["Dev"]);
    // Fokus flyttas in, till den grupp man står i.
    expect(document.activeElement).toBe(knappar[1]);
  });

  it("⛔ ett tryck på en annan grupp tar dig dit, och ett tryck på den du står i går till gruppens hem", async () => {
    smalSkarm();
    const onValj = vi.fn();
    const onHem = vi.fn();
    render(<Skal onValj={onValj} hem={{ onValj: onHem }} />);
    await vanta(0);
    fireEvent.click(gruppikon());
    await screen.findByRole("dialog", { name: "Byt grupp" });
    fireEvent.click(within(/** @type {HTMLElement} */ (panelen())).getByRole("button", { name: "Dev" }));
    // Valet körs när panelens post i historiken är borta, så att appens navigering inte ångras av ett sent bakåt.
    await vanta(STANGT);
    expect(panelen()).toBeNull();
    expect(onHem).toHaveBeenCalledTimes(1);
    expect(onValj).not.toHaveBeenCalled();
    fireEvent.click(gruppikon());
    await screen.findByRole("dialog", { name: "Byt grupp" });
    fireEvent.click(within(/** @type {HTMLElement} */ (panelen())).getByRole("button", { name: "Kulturrum" }));
    await vanta(STANGT);
    expect(panelen()).toBeNull();
    expect(onValj).toHaveBeenCalledWith("g4");
    expect(gruppikon().getAttribute("aria-label")).toBe("Byt grupp, Kulturrum vald");
  });

  it("⛔ Ny grupp anropar samma väg som gruppanelens Skapa grupp", async () => {
    smalSkarm();
    const onSkapa = vi.fn();
    render(<Skal onSkapa={onSkapa} />);
    await vanta(0);
    fireEvent.click(gruppikon());
    await screen.findByRole("dialog", { name: "Byt grupp" });
    fireEvent.click(within(/** @type {HTMLElement} */ (panelen())).getByRole("button", { name: "Ny grupp" }));
    await vanta(STANGT);
    expect(onSkapa).toHaveBeenCalledTimes(1);
    expect(panelen()).toBeNull();
  });

  it("⛔ stängs med Escape (fokus tillbaka till gruppikonen), med ett tryck utanför, med ett nytt tryck på ikonen och med bakåt", async () => {
    smalSkarm();
    render(<Skal />);
    await vanta(0);
    // Escape.
    fireEvent.click(gruppikon());
    await screen.findByRole("dialog", { name: "Byt grupp" });
    expect(panelen()).not.toBeNull();
    fireEvent.keyDown(/** @type {HTMLElement} */ (document.activeElement), { key: "Escape" });
    await vanta(STANGT);
    expect(panelen()).toBeNull();
    for (let n = 0; n < 20 && document.activeElement !== gruppikon(); n += 1) await vanta(50);
    expect(document.activeElement).toBe(gruppikon());
    // Ett tryck utanför (slöjan finns, och Radix registrerar trycket ett varv efter att ytan monterats).
    fireEvent.click(gruppikon());
    await screen.findByRole("dialog", { name: "Byt grupp" });
    expect(document.querySelector("[data-gruppanel-glas-sloja]")).not.toBeNull();
    await vanta(0);
    fireEvent.pointerDown(document.body);
    await vanta(STANGT);
    expect(panelen()).toBeNull();
    // Ett nytt tryck på ikonen: ikonen ligger utanför panelen.
    fireEvent.click(gruppikon());
    await screen.findByRole("dialog", { name: "Byt grupp" });
    expect(panelen()).not.toBeNull();
    await vanta(0);
    fireEvent.pointerDown(gruppikon());
    fireEvent.click(gruppikon());
    await vanta(STANGT);
    expect(panelen()).toBeNull();
    // Bakåt: panelen har en egen post i historiken.
    fireEvent.click(gruppikon());
    await screen.findByRole("dialog", { name: "Byt grupp" });
    expect(panelen()).not.toBeNull();
    await vanta(0);
    act(() => {
      window.history.back();
    });
    await vanta(STANGT);
    expect(panelen()).toBeNull();
  });

  it("⛔ långtryck på Meny öppnar panelen, också med en enda grupp, och ett kort tryck öppnar Menyn som förut", async () => {
    smalSkarm();
    render(<Skal lista={FEM.slice(1, 2)} />);
    await vanta(0);
    peka(menyKnapp(), "pointerdown");
    await vanta(LANGTRYCK_MS + 50);
    await screen.findByRole("dialog", { name: "Byt grupp" });
    expect(panelen()).not.toBeNull();
    peka(document, "pointerup");
    fireEvent.click(menyKnapp());
    expect(screen.queryByRole("dialog", { name: "Meny" })).toBeNull();
    fireEvent.keyDown(/** @type {HTMLElement} */ (document.activeElement), { key: "Escape" });
    await vanta(STANGT);
    expect(panelen()).toBeNull();
    peka(menyKnapp(), "pointerdown");
    await vanta(100);
    peka(document, "pointerup");
    fireEvent.click(menyKnapp());
    expect(panelen()).toBeNull();
    expect(screen.getByRole("dialog", { name: "Meny" })).toBeTruthy();
  });

  it("på bred skärm (från md) är växlaren rullgardinen som förut, och ingen panel ritas", () => {
    render(<Skal />);
    const knapp = within(huvud()).getByRole("button", { name: "Byt grupp, nu: Dev" });
    fireEvent.click(knapp);
    expect(panelen()).toBeNull();
    expect(screen.getByRole("dialog", { name: "Byt grupp" })).toBeTruthy();
  });
});

describe("inget svep åt höger (#727, punkt 2)", () => {
  it("⛔ ett svep åt höger i nedre tredjedelen och ett drag på gruppikonen öppnar ingenting", async () => {
    smalSkarm();
    render(<Skal />);
    await vanta(0);
    const nere = Math.round(window.innerHeight * 0.85);
    svep(screen.getByText("innehåll"), 60, nere, 160);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    peka(gruppikon(), "pointerdown", 20, 30);
    peka(document, "pointermove", 50, 31);
    peka(document, "pointermove", 110, 32);
    peka(document, "pointerup", 110, 32);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe("trycket på bottenfliken man står i (#727, punkt 4)", () => {
  const nav = [
    { href: "/idag", label: "Idag", icon: <i /> },
    { href: "/hub", label: "Verktyg", icon: <i />, children: [{ href: "/hub/bibliotek", label: "Bibliotek" }] },
  ];
  /** @param {number} y */
  const rullat = (y) => Object.defineProperty(window, "scrollY", { value: y, configurable: true, writable: true });

  it("⛔ rullad sida: första trycket rullar upp och navigerar inte; överst: trycket går till flikens start", () => {
    const onNavigate = vi.fn((/** @type {string} */ _h, /** @type {any} */ e) => e.preventDefault());
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<OpsBottomNav nav={nav} activeHref="/hub/bibliotek" onNavigate={onNavigate} />);
    const verktyg = within(bottenrad()).getByRole("link", { name: "Verktyg" });
    rullat(400);
    fireEvent.click(verktyg);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo.mock.calls[0][0]).toMatchObject({ top: 0 });
    expect(onNavigate).not.toHaveBeenCalled();
    rullat(0);
    fireEvent.click(verktyg);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate.mock.calls[0][0]).toBe("/hub");
    expect(scrollTo).toHaveBeenCalledTimes(1);
    rullat(0);
  });

  it("⛔ en flik man inte står i navigerar som förut, också på en rullad sida", () => {
    const onNavigate = vi.fn((/** @type {string} */ _h, /** @type {any} */ e) => e.preventDefault());
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<OpsBottomNav nav={nav} activeHref="/hub" onNavigate={onNavigate} />);
    rullat(400);
    fireEvent.click(within(bottenrad()).getByRole("link", { name: "Idag" }));
    expect(onNavigate).toHaveBeenCalledWith("/idag", expect.anything());
    expect(scrollTo).not.toHaveBeenCalled();
    rullat(0);
  });

  it("⛔ Idag/Kalender-fliken (dagvy, lifehub.app#1276) byter vy vid tryck, rullad eller inte", () => {
    const onNavigate = vi.fn((/** @type {string} */ _h, /** @type {any} */ e) => e.preventDefault());
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    // Som fliken i #1276: i Idag pekar den på Kalender, och Idag är ett av dess barn.
    const dagflik = /** @type {any} */ ({ href: "/kalender", label: "Idag", icon: <i />, dagvy: 0, children: [{ href: "/idag", label: "Idag" }, { href: "/kalender", label: "Kalender" }] });
    render(<OpsBottomNav nav={[dagflik, nav[1]]} activeHref="/idag" onNavigate={onNavigate} />);
    rullat(400);
    fireEvent.click(within(bottenrad()).getByRole("link", { name: "Idag" }));
    expect(onNavigate).toHaveBeenCalledWith("/kalender", expect.anything());
    expect(scrollTo).not.toHaveBeenCalled();
    rullat(0);
  });
});
