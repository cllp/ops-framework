import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsBottomNav } from "../components/OpsBottomNav.jsx";
import { OpsGruppSida } from "../components/OpsGruppSida.jsx";
import { OpsIconLink } from "../components/OpsIconLink.jsx";
import { byggFasta, FASTA_NAMN, FASTA_ORDNING, validateFasta } from "../components/fasta.jsx";

/**
 * ⛔ HEM ÄR FÖRSTA FLIKEN (cllp/lifehub.app#1743). CP sade ja till skissen `hem-v1-mork`: Hem, Idag, Kalender, Verktyg i huvudmenyn, i bottenraden på
 * telefon och i toppraden på dator. `fasta.hem` är frivillig: en app som inte ger den har exakt det den hade. Med den finns Hem på ett enda ställe per
 * skärm, så huset i huvudet ritas inte. Bredderna mäts i `check-skalyta --bara-hem` (jsdom kör ingen CSS).
 */

const TRE = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };
const FYRA = { hem: { href: "/grupp/g2" }, ...TRE };
const lista = [
  { id: "g1", namn: "Mitt", roll: "agare" },
  { id: "g2", namn: "Bandet", roll: "medlem" },
];
const meny = { sektioner: [], onLoggaUt: () => {} };
const talk = { onTalk: () => {} };
const FLYTANDE = { flytandeNavigering: true, profilInnehall: <span>CP</span>, profilNamn: "Claes Philip", onProfil: () => {} };
const KLASSISK = { anvandare: <OpsIconLink href="/profil" label="Min profil" icon={<i />} /> };

/** @param {any} p */
function Skal({ flytande = false, fasta = FYRA, grupper = {}, children, ...rest }) {
  return (
    <OpsAppShell
      brand="Ops"
      fasta={fasta}
      moduler={[{ href: "/chatt", label: "Meddelanden", children: [{ href: "/chatt/ny", label: "Ny" }] }]}
      activeHref="/idag"
      meny={meny}
      talk={talk}
      grupper={{ lista, aktiv: "g2", onValj: () => {}, ...grupper }}
      {...(flytande ? FLYTANDE : KLASSISK)}
      {...rest}
    >
      {children ?? <p>innehåll</p>}
    </OpsAppShell>
  );
}

const topprad = () => screen.getByRole("navigation", { name: "Huvudnavigering" });
const bottenrad = () => /** @type {HTMLElement} */ (document.querySelector("nav[data-ops-bottenrad]"));
/** Flikarna i ordning, utan mikrofonen och Meny. @param {HTMLElement} rad */
const flikar = (rad) => within(rad).getAllByRole("link").map((a) => (a.textContent ?? "").trim());
const valda = (/** @type {HTMLElement} */ rad) => [...rad.querySelectorAll('[aria-current="page"]')].map((a) => (a.textContent ?? "").trim());

beforeEach(() => {
  window.scrollTo = /** @type {any} */ (vi.fn());
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("fasta.hem: formen", () => {
  it("Hem heter Hem och Home och står först", () => {
    expect(FASTA_NAMN.hem).toEqual({ sv: "Hem", en: "Home" });
    expect([...FASTA_ORDNING]).toEqual(["hem", "idag", "kalender", "hub"]);
    expect(byggFasta(FYRA, [], "sv").map((p) => p.label)).toEqual(["Hem", "Idag", "Kalender", "Verktyg"]);
    expect(byggFasta(FYRA, [], "en").map((p) => p.label)).toEqual(["Home", "Today", "Calendar", "Tools"]);
    expect(byggFasta(FYRA, [], "sv")[0].href).toBe("/grupp/g2");
  });

  it("⛔ utan fasta.hem är det de tre som förut", () => {
    expect(() => validateFasta(TRE, "Prov")).not.toThrow();
    expect(byggFasta(TRE, [], "sv").map((p) => p.href)).toEqual(["/idag", "/kalender", "/verktyg"]);
  });

  it("prövas som de andra: href, badge, langtryck och skapa", () => {
    const med = (/** @type {any} */ hem) => () => validateFasta({ ...TRE, hem }, "Prov");
    expect(med({})).toThrow(/fasta\.hem\.href/);
    expect(med(null)).toThrow(/fasta\.hem/);
    expect(med({ href: "" })).toThrow(/fasta\.hem\.href/);
    expect(med({ href: "/", badge: -1 })).toThrow(/fasta\.hem\.badge/);
    expect(med({ href: "/", badge: 1.5 })).toThrow(/fasta\.hem\.badge/);
    expect(med({ href: "/", langtryck: { etikett: "" } })).toThrow(/fasta\.hem/);
    expect(med({ href: "/", badge: 0 })).not.toThrow();
    expect(med({ href: "/", badge: 3, langtryck: { etikett: "Byt grupp", onLangtryck: () => {} } })).not.toThrow();
    // De tre andra krävs fortfarande.
    expect(() => validateFasta({ hem: { href: "/" }, idag: { href: "/idag" }, kalender: { href: "/k" } }, "Prov")).toThrow(/fasta\.hub\.href/);
  });
});

describe.each([["flytande", true], ["klassisk", false]])("skalet med fasta.hem, %s rad", (_namn, flytande) => {
  it("fyra flikar i samma ordning i bottenraden och i toppraden, och ingen tappas bort", () => {
    render(<Skal flytande={flytande} />);
    expect(flikar(bottenrad())).toEqual(["Hem", "Idag", "Kalender", "Verktyg"]);
    expect(flikar(topprad()).slice(0, 4)).toEqual(["Hem", "Idag", "Kalender", "Verktyg"]);
    expect(bottenrad().querySelector("[data-talk-knapp]")).not.toBeNull();
    expect(within(bottenrad()).queryAllByRole("button", { name: "Meny" })).toHaveLength(flytande ? 0 : 1);
  });

  it("utan fasta.hem är raderna som förut", () => {
    render(<Skal flytande={flytande} fasta={TRE} />);
    expect(flikar(bottenrad())).toEqual(["Idag", "Kalender", "Verktyg"]);
    expect(flikar(topprad()).slice(0, 3)).toEqual(["Idag", "Kalender", "Verktyg"]);
    expect(document.querySelectorAll("[data-hemikon]")).toHaveLength(flytande ? 0 : 1);
  });

  it("⛔ inget hus i huvudet, också när appen ger grupper.hem och grupper.oversikt", () => {
    render(<Skal flytande={flytande} grupper={{ hem: { onValj: () => {} }, oversikt: { aktiv: false, onValj: () => {} } }} />);
    expect(document.querySelector("[data-hemikon]")).toBeNull();
    const huvud = screen.getByRole("banner");
    expect(within(huvud).queryByRole("button", { name: /Översikt|Gruppens start/ })).toBeNull();
  });

  it("Hem är vald på gruppens start, och bara Hem", () => {
    render(<Skal flytande={flytande} activeHref="/grupp/g2" />);
    expect(valda(bottenrad())).toEqual(["Hem"]);
    expect(valda(topprad())).toEqual(["Hem"]);
    cleanup();
    // Den egna gruppens start är "/" i LifeHub.
    render(<Skal flytande={flytande} fasta={{ ...TRE, hem: { href: "/" } }} activeHref="/" grupper={{ aktiv: "g1" }} />);
    expect(valda(bottenrad())).toEqual(["Hem"]);
    expect(valda(topprad())).toEqual(["Hem"]);
  });

  it("⛔ Verktyg är vald på en moduls undersida, inte Kalender (Hub är inte längre den tredje posten)", () => {
    render(<Skal flytande={flytande} activeHref="/chatt/ny" />);
    expect(valda(bottenrad())).toEqual(["Verktyg"]);
  });

  it("adressen följer gruppen", () => {
    const { rerender } = render(<Skal flytande={flytande} />);
    expect(within(bottenrad()).getByRole("link", { name: "Hem" }).getAttribute("href")).toBe("/grupp/g2");
    rerender(<Skal flytande={flytande} fasta={{ ...TRE, hem: { href: "/" } }} grupper={{ aktiv: "g1" }} />);
    expect(within(bottenrad()).getByRole("link", { name: "Hem" }).getAttribute("href")).toBe("/");
    expect(within(topprad()).getByRole("link", { name: "Hem" }).getAttribute("href")).toBe("/");
  });

  it("ett tryck går till starten, och står man där redan rullar det först upp", () => {
    const navigera = vi.fn((_h, e) => e.preventDefault());
    const { rerender } = render(<Skal flytande={flytande} onNavigate={navigera} />);
    fireEvent.click(within(bottenrad()).getByRole("link", { name: "Hem" }));
    expect(navigera).toHaveBeenCalledTimes(1);
    expect(navigera.mock.calls[0][0]).toBe("/grupp/g2");
    rerender(<Skal flytande={flytande} onNavigate={navigera} activeHref="/grupp/g2" />);
    const rullare = document.scrollingElement ?? document.documentElement;
    Object.defineProperty(rullare, "scrollTop", { configurable: true, writable: true, value: 400 });
    Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value: 400 });
    const rulla = vi.fn();
    rullare.scrollTo = /** @type {any} */ (rulla);
    window.scrollTo = /** @type {any} */ (rulla);
    fireEvent.click(within(bottenrad()).getByRole("link", { name: "Hem" }));
    expect(rulla).toHaveBeenCalled();
    expect(navigera).toHaveBeenCalledTimes(1);
    Object.defineProperty(rullare, "scrollTop", { configurable: true, writable: true, value: 0 });
    Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value: 0 });
  });

  it("räknaren och långtrycket, också som egen knapp för skärmläsaren", () => {
    const lang = vi.fn();
    render(<Skal flytande={flytande} fasta={{ ...TRE, hem: { href: "/grupp/g2", badge: 3, langtryck: { etikett: "Visa grupperna", onLangtryck: lang } } }} />);
    expect(within(bottenrad()).getByRole("link", { name: /Hem$/ }).textContent).toMatch(/3/);
    fireEvent.click(screen.getByRole("button", { name: "Visa grupperna" }));
    expect(lang).toHaveBeenCalledTimes(1);
  });

  it("⛔ startsidan är ingen undersida: utan onTillbaka ligger huvudmenyn kvar och ingen pil finns", () => {
    const grupp = { id: "g2", namn: "Bandet", roll: "medlem" };
    render(<Skal flytande={flytande} activeHref="/grupp/g2"><OpsGruppSida grupp={grupp} medlemmar={[]} /></Skal>);
    expect(bottenrad()).not.toBeNull();
    expect(document.querySelector("[data-ops-detaljrad]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Tillbaka" })).toBeNull();
  });
});

describe("ett enda Hem", () => {
  it("⛔ översiktsläget tillsammans med fasta.hem kastar: det gömmer flikarna, och då finns ingen väg tillbaka", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Skal grupper={{ oversikt: { aktiv: true, onValj: () => {} } }} />)).toThrow(/fasta\.hem/);
  });

  it("⛔ gruppväxlaren har ingen rad Översikt, bara grupperna", () => {
    render(<Skal flytande grupper={{ oversikt: { aktiv: false, onValj: () => {} } }} />);
    fireEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: /^Byt grupp, nu:/ }));
    const ark = screen.getByRole("dialog");
    expect(within(ark).getByRole("button", { name: /Mitt/ })).toBeTruthy();
    expect(within(ark).queryByRole("button", { name: "Översikt" })).toBeNull();
  });

  it("märket på dator leder till samma ställe som Hem", () => {
    const navigera = vi.fn((_h, e) => e.preventDefault());
    render(<Skal onNavigate={navigera} />);
    const marke = /** @type {HTMLElement} */ (screen.getByRole("banner").querySelector("a"));
    expect(marke.getAttribute("href")).toBe("/grupp/g2");
    fireEvent.click(marke);
    expect(navigera.mock.calls[0][0]).toBe("/grupp/g2");
    cleanup();
    render(<Skal fasta={TRE} />);
    expect(screen.getByRole("banner").querySelector("a")?.getAttribute("href")).toBe("/");
  });

  it("utan huset ryms en åtgärd till i telefonens huvud, som när appen inte ger grupper", () => {
    const actions = ["Ett", "Tva", "Tre", "Fyra"].map((n) => <OpsIconLink key={n} href={`/${n}`} label={n} icon={<i />} />);
    render(<Skal actions={<>{actions}</>} />);
    const klass = (/** @type {string} */ n) => /** @type {HTMLElement} */ (screen.getByRole("banner").querySelector(`a[href="/${n}"]`)).parentElement?.className ?? "";
    expect(klass("Tre")).not.toMatch(/(^|\s)hidden(\s|$)/);
    expect(klass("Fyra")).toMatch(/(^|\s)hidden(\s|$)/);
  });
});

describe("OpsBottomNav antalFlikar", () => {
  const nav = ["Hem", "Idag", "Kalender", "Verktyg"].map((label) => ({ href: `/${label}`, label }));
  const atgard = { label: "Prata", onClick: () => {} };

  it("fyra flikar bredvid mittknappen: två före den och två efter", () => {
    render(<OpsBottomNav nav={nav} moreNav={[]} antalFlikar={4} activeHref="/Hem" primaryAction={atgard} />);
    const alla = [...bottenrad().querySelectorAll("a, button")].map((e) => e.getAttribute("aria-label") ?? (e.textContent ?? "").trim());
    expect(alla).toEqual(["Hem", "Idag", "Prata", "Kalender", "Verktyg", "Meny"]);
  });

  it("utelämnad är taket tre med mittknapp, som förut", () => {
    render(<OpsBottomNav nav={nav} activeHref="/Hem" primaryAction={atgard} />);
    expect(flikar(bottenrad())).toEqual(["Hem", "Idag", "Kalender"]);
  });

  it("ett annat tal än ett heltal från 1 till 4 kastar", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const n of [0, 5, 2.5, "4"]) expect(() => render(<OpsBottomNav nav={nav} antalFlikar={/** @type {any} */ (n)} activeHref="/Hem" />)).toThrow(/antalFlikar/);
  });
});

describe("texten som beskriver menyn", () => {
  it("hjälpen nämner Hem på båda språken", () => {
    const kod = readFileSync(path.resolve("src/hjalp/generell.js"), "utf8");
    expect(kod).toMatch(/\*\*Hem\*\* först i raden/);
    expect(kod).toMatch(/\*\*Home\*\* is first in the bar/);
  });
});
