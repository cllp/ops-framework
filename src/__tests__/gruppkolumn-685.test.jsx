import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsIconLink } from "../components/OpsIconLink.jsx";
import { LANGTRYCK_MS } from "../lib/apparark.js";

/**
 * ⛔ GRUPPKOLUMNEN OCH LÅNGTRYCKEN I BOTTENRADEN (cllp/ops-framework#685).
 *
 * CP 2026-12-04 00.10: "fälla ut grupplista från väster som en snabbmeny på väster sida som liksom sticker ut lika bred som bredden på
 * gruppikoner. Och om man trycker någon annan stans på skärmen så fälls den tillbaka." Beslutet 00.30: "Ja svep till höger nånstans, men inte
 * kanten", "långpress på meny kan öppna också", och "alla ikoner får långpress actions. Även idag skall ha en långpress action."
 *
 * Proven mäter beteendet, inte att namnen finns i källan: varje prov trycker, sveper eller drar och läser vad som öppnades.
 * Mått och höjd (topp till botten, en ikon bred) mäts i webbläsaren, i check-skalyta avsnitt 68 (jsdom kör ingen CSS).
 */

const fasta = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } };
const FEM = ["Alfa", "Beta", "Gamma", "Delta", "Epsilon"].map((namn, i) => ({ id: `g${i + 1}`, namn, roll: /** @type {const} */ ("medlem") }));
const meny = { sektioner: [], onLoggaUt: () => {} };

/** @param {{ lista?: any[], onValj?: (id: string) => void, fastaIn?: any }} p */
function Skal({ lista = FEM, onValj = () => {}, fastaIn = fasta }) {
  const [aktiv, setAktiv] = useState("g2");
  return (
    <OpsAppShell
      brand="Ops"
      fasta={fastaIn}
      activeHref="/idag"
      anvandare={<OpsIconLink href="/profil" label="Min profil" icon={<i />} />}
      meny={meny}
      grupper={{
        lista,
        aktiv,
        onValj: (id) => {
          onValj(id);
          setAktiv(id);
        },
      }}
    >
      <p>innehåll</p>
    </OpsAppShell>
  );
}

const kolumn = () => /** @type {HTMLElement | null} */ (document.querySelector("[data-gruppkolumn]"));
const bottenrad = () => /** @type {HTMLElement} */ (document.querySelector("nav[data-ops-bottenrad]"));
// ⛔ Ur DOM:en och inte ur tillgänglighetsträdet: medan ett ark är öppet döljer Radix raden för skärmläsaren (`aria-hidden`), och knappen ska ändå hittas.
const menyKnapp = () => /** @type {HTMLElement} */ (within(bottenrad()).getByText("Meny").closest("button"));
const vanta = (/** @type {number} */ ms) => act(() => new Promise((r) => setTimeout(r, ms)));

/** @param {EventTarget} el @param {string} typ @param {number} x @param {number} y */
function peka(el, typ, x = 40, y = 40) {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: "touch" });
  act(() => {
    el.dispatchEvent(ev);
  });
}

/**
 * Ett finger: `touchstart` på målet, sedan `touchmove` och `touchend` som webbläsaren skickar dem (till samma mål).
 * `rull` är hur mycket sidan har rullat när fingret lyfts, jämnt fördelat på rörelserna: så gör Safari på iPhone, där sidan följer
 * fingrets lodräta del (orsak 2 nedan). `window.scrollY` lämnas där den hamnade; provet som rullar återställer den.
 */
function svep(/** @type {Element} */ mal, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ dx, /** @type {number} */ dy = 0, /** @type {number} */ ms = 0, /** @type {number} */ rull = 0) {
  if (ms > 0) vi.useFakeTimers({ toFake: ["Date"] });
  const fran = window.scrollY;
  const skicka = (/** @type {string} */ typ, /** @type {number} */ px, /** @type {number} */ py, /** @type {boolean} */ med = true) => {
    const ev = new Event(typ, { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "touches", { value: med ? [{ clientX: px, clientY: py }] : [] });
    act(() => {
      mal.dispatchEvent(ev);
    });
  };
  skicka("touchstart", x, y);
  for (let i = 1; i <= 4; i += 1) {
    if (ms > 0) vi.setSystemTime(Date.now() + ms / 4);
    if (rull) Object.defineProperty(window, "scrollY", { value: fran + (rull * i) / 4, configurable: true, writable: true });
    skicka("touchmove", x + (dx * i) / 4, y + (dy * i) / 4);
  }
  skicka("touchend", x + dx, y + dy, false);
  if (ms > 0) vi.useRealTimers();
}

afterEach(cleanup);

describe("gruppkolumnen (#685)", () => {
  it("⛔ med två grupper finns ingen kolumn: Meny går inte att hålla in, svepet gör inget och ingen knapp för skärmläsaren ritas", async () => {
    render(<Skal lista={FEM.slice(0, 2)} />);
    expect(menyKnapp().hasAttribute("data-langtryck")).toBe(false);
    peka(menyKnapp(), "pointerdown");
    await vanta(LANGTRYCK_MS + 50);
    peka(document, "pointerup");
    expect(kolumn()).toBeNull();
    svep(screen.getByText("innehåll"), 60, 700, 120);
    expect(kolumn()).toBeNull();
    expect(screen.queryByRole("button", { name: "Snabbval av grupp" })).toBeNull();
  });

  it("⛔ långtryck på Meny öppnar kolumnen, och ett kort tryck öppnar Menyn som förut", async () => {
    render(<Skal />);
    // Kort tryck: ner, upp efter 100 ms, klick.
    peka(menyKnapp(), "pointerdown");
    await vanta(100);
    peka(document, "pointerup");
    fireEvent.click(menyKnapp());
    expect(kolumn()).toBeNull();
    expect(screen.getByRole("dialog", { name: "Meny" })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Meny" }), { key: "Escape" });
    // Långt tryck: kolumnen öppnas medan fingret ligger kvar, och klicket efter släppet öppnar inte Menyn.
    peka(menyKnapp(), "pointerdown");
    await vanta(LANGTRYCK_MS + 50);
    expect(kolumn()).not.toBeNull();
    peka(document, "pointerup");
    fireEvent.click(menyKnapp());
    expect(screen.queryByRole("dialog", { name: "Meny" })).toBeNull();
    const k = /** @type {HTMLElement} */ (kolumn());
    expect(within(k).getAllByRole("button")).toHaveLength(5);
    expect(within(k).getByRole("button", { name: "Beta" }).getAttribute("aria-current")).toBe("true");
  });

  it("⛔ ett svep från kanten öppnar inte, och ett som börjar 24 px in gör det i nedre tredjedelen", () => {
    render(<Skal />);
    const yta = screen.getByText("innehåll");
    const nere = Math.round(window.innerHeight * 0.85);
    // ⛔ Talen står utskrivna och läses inte ur konstanten: ett prov som jämför mot sin egen källa kan inte falla (arbetsreglerna 4, tautologisk lista).
    // Mätt genom mutation: med konstanten importerad överlevde marginalen 0 provet.
    svep(yta, 10, nere, 120);
    expect(kolumn()).toBeNull();
    // Snett, mer lodrätt än vågrätt: en rullning, inget svep.
    svep(yta, 60, nere, 50, -80);
    expect(kolumn()).toBeNull();
    svep(yta, 40, nere, 120);
    expect(kolumn()).not.toBeNull();
  });

  /*
   * ⛔ CP 2026-12-10, i iPhone-appen: "Svep till höger funkar inte." Tre orsaker, ett prov var. Alla tre är röda mot 0.310.0.
   */
  it("⛔ orsak 1: ett svep mitt på och högt upp på skärmen öppnar också (beslutet 00.30: \"svep till höger nånstans, men inte kanten\")", async () => {
    render(<Skal />);
    const yta = screen.getByText("innehåll");
    // Mitt på: där tummen landar när telefonen hålls i en hand och sidan läses. Till 0.310.0 räknades bara nedre tredjedelen.
    svep(yta, 60, Math.round(window.innerHeight * 0.5), 120);
    expect(kolumn()).not.toBeNull();
    await vanta(0);
    fireEvent.pointerDown(document.body);
    await vanta(850);
    expect(kolumn()).toBeNull();
    svep(yta, 60, Math.round(window.innerHeight * 0.2), 120);
    expect(kolumn()).not.toBeNull();
  });

  it("⛔ orsak 2: sidan får rulla några pixlar under svepet, som den gör i Safari när tummen går i en båge, men inte mer än fingret får gå lodrätt", async () => {
    render(<Skal />);
    const yta = screen.getByText("innehåll");
    const nere = Math.round(window.innerHeight * 0.85);
    try {
      // 40 px rullning: en rullning, inget svep (golvet, så att ja:et nedan inte beror på att rullningen aldrig lästs).
      svep(yta, 40, nere, 120, 0, 0, 40);
      expect(kolumn()).toBeNull();
      // 4 px rullning under ett rakt svep: till 0.310.0 räckte en pixel för att släppa svepet.
      svep(yta, 40, nere, 120, 6, 0, 4);
      expect(kolumn()).not.toBeNull();
    } finally {
      Object.defineProperty(window, "scrollY", { value: 0, configurable: true, writable: true });
    }
  });

  it("⛔ orsak 3: en dold dialog som ligger kvar i DOM:en stoppar inte svepet, en som syns gör det", async () => {
    render(<Skal />);
    const yta = screen.getByText("innehåll");
    const nere = Math.round(window.innerHeight * 0.85);
    const synlig = document.createElement("div");
    synlig.setAttribute("role", "dialog");
    document.body.appendChild(synlig);
    const dold = document.createElement("div");
    dold.innerHTML = '<div role="dialog" aria-label="Kvar"></div>';
    dold.hidden = true;
    document.body.appendChild(dold);
    try {
      // Golvet: en dialog som syns stoppar svepet, så att ja:et nedan inte beror på att lagret aldrig lästes.
      svep(yta, 40, nere, 120);
      expect(kolumn()).toBeNull();
      synlig.remove();
      svep(yta, 40, nere, 120);
      expect(kolumn()).not.toBeNull();
    } finally {
      synlig.remove();
      dold.remove();
    }
  });

  it("⛔ beslutet står på <html data-ops-kantsvep> med rörelsens mått, så att det går att läsa i en riktig iPhone", async () => {
    render(<Skal />);
    const yta = screen.getByText("innehåll");
    const nere = Math.round(window.innerHeight * 0.85);
    const beslut = () => document.documentElement.dataset.opsKantsvep;
    svep(yta, 10, nere, 120);
    expect(beslut()).toBe(`nej:kanten x=10 y=${nere}`);
    const lager = document.createElement("div");
    lager.setAttribute("role", "dialog");
    document.body.appendChild(lager);
    svep(yta, 40, nere, 120);
    lager.remove();
    expect(beslut()).toBe("nej:lager");
    svep(yta, 40, nere, 60);
    expect(beslut()).toMatch(/^nej:kort dx=60 dy=0 ms=\d+$/);
    svep(yta, 40, nere, 100, 30);
    expect(beslut()).toMatch(/^nej:lodratt dx=\d+ dy=30 /);
    svep(yta, 40, nere, 120, 0, 1200);
    expect(beslut()).toBe("nej:langsamt dx=120 dy=0 ms=1200");
    // Släpps vid första rörelsen som rullat mer än 24 px: 30 av 40.
    svep(yta, 40, nere, 120, 0, 0, 40);
    expect(beslut()).toMatch(/^nej:rullade dx=90 dy=0 ms=\d+ rull=30$/);
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true, writable: true });
    svep(yta, 40, nere, 120, 4, 300);
    expect(beslut()).toBe("oppnade dx=120 dy=4 ms=300");
    await vanta(0);
    fireEvent.pointerDown(document.body);
    await vanta(0);
    svep(yta, 40, nere, 120);
    expect(beslut()).toBe("nej:sparr");
  });

  /*
   * ⛔ DEN FLADDRAR INTE UPP AV MISSTAG (CP 2026-12-04 08.40: "vi måste se till att den inte fladdrar upp för mkt av misstag"). Talen står
   * utskrivna (arbetsreglerna 4, tautologisk lista). Prototypen öppnade vid 48 px, mitt i rörelsen, och utan spärr: alla fyra delar nedan
   * var röda mot den.
   */
  it("⛔ ett kort, snett, långsamt eller rullande svep öppnar inte, och direkt efter stängningen öppnar inget svep", async () => {
    render(<Skal />);
    const yta = screen.getByText("innehåll");
    const nere = Math.round(window.innerHeight * 0.85);
    // Kort: 60 px räckte för prototypen (Dagens 48), inte nu.
    svep(yta, 40, nere, 60);
    expect(kolumn()).toBeNull();
    // Snett: 100 px vågrätt och 30 px lodrätt är mer än 24 px lodrätt på vägen.
    svep(yta, 40, nere, 100, 30);
    expect(kolumn()).toBeNull();
    // Långsamt: 120 px på 1,2 s är någon som läser, inget svep.
    svep(yta, 40, nere, 120, 0, 1200);
    expect(kolumn()).toBeNull();
    // Golvet: samma svep rappt öppnar, så att nejen ovan inte beror på att svepet aldrig fungerade.
    svep(yta, 40, nere, 120, 0, 300);
    expect(kolumn()).not.toBeNull();
    // Stäng med ett tryck utanför, och svep direkt igen: spärren håller den stängd.
    await vanta(0);
    fireEvent.pointerDown(document.body);
    await vanta(0);
    expect(kolumn()).toBeNull();
    svep(yta, 40, nere, 120);
    expect(kolumn()).toBeNull();
    // Efter spärren öppnar samma svep.
    await vanta(850);
    svep(yta, 40, nere, 120);
    expect(kolumn()).not.toBeNull();
  });

  it("⛔ ett tryck utanför stänger kolumnen, och Escape gör det också med fokus tillbaka på Meny", async () => {
    render(<Skal />);
    svep(screen.getByText("innehåll"), 60, 700, 120);
    expect(kolumn()).not.toBeNull();
    // Golv: slöjan som tar trycket finns. Radix registrerar trycket utanför ett varv efter att ytan monterats, som i appen.
    expect(document.querySelector("[data-gruppkolumn-sloja]")).not.toBeNull();
    await vanta(0);
    fireEvent.pointerDown(document.body);
    await vanta(0);
    expect(kolumn()).toBeNull();
    // Tangentbordet: Shift+F10 på Meny är långtryckets tangent, fokus flyttas in till den aktiva gruppen, och Escape lämnar tillbaka det.
    menyKnapp().focus();
    fireEvent.keyDown(menyKnapp(), { key: "F10", shiftKey: true });
    expect(kolumn()).not.toBeNull();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Beta");
    fireEvent.keyDown(/** @type {HTMLElement} */ (document.activeElement), { key: "Escape" });
    expect(kolumn()).toBeNull();
    // Radix lämnar tillbaka fokus när ytan har tagits bort, ett varv senare.
    await vanta(0);
    expect(document.activeElement).toBe(menyKnapp());
  });

  it("⛔ ett tryck på en grupp byter grupp med samma onValj som arket och stänger kolumnen", () => {
    const onValj = vi.fn();
    render(<Skal onValj={onValj} />);
    svep(screen.getByText("innehåll"), 60, 700, 120);
    fireEvent.click(within(/** @type {HTMLElement} */ (kolumn())).getByRole("button", { name: "Delta" }));
    expect(onValj).toHaveBeenCalledWith("g4");
    expect(kolumn()).toBeNull();
    const gruppknapp = within(screen.getByRole("banner")).getByRole("button", { name: /^Byt grupp, nu:/ });
    expect(gruppknapp.getAttribute("aria-label")).toBe("Byt grupp, nu: Delta");
  });

  it("⛔ draget åt höger på gruppikonen öppnar kolumnen, och ett vanligt tryck öppnar arket Byt grupp som i dag", () => {
    render(<Skal />);
    const knapp = within(screen.getByRole("banner")).getByRole("button", { name: /^Byt grupp, nu:/ });
    fireEvent.click(knapp);
    expect(kolumn()).toBeNull();
    expect(screen.getByRole("dialog", { name: "Byt grupp" })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Byt grupp" }), { key: "Escape" });
    // Ett drag på 40 px öppnade prototypen (32 px), inte nu.
    peka(knapp, "pointerdown", 20, 30);
    peka(document, "pointermove", 60, 32);
    peka(document, "pointerup", 60, 32);
    expect(kolumn()).toBeNull();
    peka(knapp, "pointerdown", 20, 30);
    peka(document, "pointermove", 40, 32);
    peka(document, "pointermove", 70, 33);
    peka(document, "pointerup", 70, 33);
    fireEvent.click(knapp);
    expect(kolumn()).not.toBeNull();
    // Klicket som hör till draget öppnade inte arket ovanpå kolumnen: den enda dialogen är kolumnen.
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });
});

describe("långtrycken i bottenraden (#685)", () => {
  it("⛔ appens långtryck på Idag nås med ett långtryck och som en egen knapp för skärmläsaren, och ett kort tryck navigerar som förut", async () => {
    const snabbval = vi.fn();
    render(<Skal fastaIn={{ ...fasta, idag: { href: "/idag", langtryck: { etikett: "Snabbval för Idag", onLangtryck: snabbval } } }} />);
    const idag = within(bottenrad()).getByRole("link", { name: "Idag" });
    peka(idag, "pointerdown");
    await vanta(100);
    peka(document, "pointerup");
    expect(snabbval).not.toHaveBeenCalled();
    peka(idag, "pointerdown");
    await vanta(LANGTRYCK_MS + 50);
    peka(document, "pointerup");
    expect(snabbval).toHaveBeenCalledTimes(1);
    // Skärmläsarens väg: en egen knapp med långtryckets namn, och Menys långtryck likaså.
    fireEvent.click(screen.getByRole("button", { name: "Snabbval för Idag" }));
    expect(snabbval).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Snabbval av grupp" }));
    expect(kolumn()).not.toBeNull();
  });

  it("⛔ skapa och langtryck på samma post kastar: en ikon har ett långtryck", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Skal fastaIn={{ ...fasta, kalender: { href: "/kalender", skapa: "handelse", langtryck: { etikett: "X", onLangtryck: () => {} } } }} />)).toThrow(/både skapa och langtryck/);
    vi.restoreAllMocks();
  });
});
