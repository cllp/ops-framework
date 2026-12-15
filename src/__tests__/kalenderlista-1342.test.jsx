import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { OpsKalenderLista } from "../components/OpsKalenderLista.jsx";
import { kalenderSynlighetNyckel } from "../lib/kalendersynlighet.js";
import { useKalenderSynlighet } from "../lib/useKalenderSynlighet.js";
import { LANGTRYCK_MS } from "../lib/apparark.js";

/**
 * Kalendervalet enligt skissen CP godkände 2026-12-15 (cllp/lifehub.app#1342, "Bygg båda", `docs/skiss/kalendervalet/kalendrar.png`).
 *
 * Provet gör det en person gör i filterbladet: läser rubriken och Visa alla, trycker på en rad för att dölja och visa den, håller in en rad för menyn med
 * Visa bara den här och hur kalendern visas, och når samma meny med Shift+F10, högerklick och ⋮.
 *
 * ⛔ SETT FALLA (arbetsreglerna, regel 4): mot 0.322.0 är varje prov här rött. Där fanns raden "Alla kalendrar" i stället för Visa alla, raderna var knappar med `aria-pressed`
 * och inte rutor, sektionerna hette "Gruppens kalendrar" och "Mina kalendrar", långtrycket gjorde raden ensam direkt i stället för att öppna en meny, ingen ⋮ fanns, och raden
 * längst ned saknades. Med grenen är alla gröna.
 */

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const KAL = [
  { id: "ekonomi", namn: "Ekonomikalendern", farg: 4, grupp: true, forvald: true },
  { id: "byten", namn: "Barnveckor · Byten", farg: 1 },
  { id: "pappa", namn: "Barnveckor · Pappa", farg: 5 },
  { id: "apple", namn: "Apple Calendar", farg: 2, sektion: "Från Apple", marke: "Skrivskyddad" },
];

function minne() {
  const varden = new Map();
  return { varden, getItem: (/** @type {string} */ n) => (varden.has(n) ? varden.get(n) : null), setItem: (/** @type {string} */ n, /** @type {string} */ v) => void varden.set(n, v) };
}

/** @param {{ kalendrar?: any[], lagring?: any, sprak?: string, sektioner?: any }} [p] */
function Lista({ kalendrar = KAL, lagring = minne(), sprak, sektioner }) {
  const syn = useKalenderSynlighet({ minne: "p:g", kalendrar, lagring });
  return <OpsKalenderLista kalendrar={kalendrar} syn={syn} sprak={sprak} sektioner={sektioner} />;
}

const ruta = (/** @type {string} */ namn) => screen.getByRole("checkbox", { name: namn });
const rad = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.querySelector(`[data-kalenderrad="${id}"]`));
const yta = (/** @type {string} */ id) => /** @type {HTMLElement} */ (rad(id).querySelector("[data-kalenderrad-yta]"));
const ikryssade = () => screen.getAllByRole("checkbox").filter((r) => r.getAttribute("aria-checked") === "true").map((r) => document.getElementById(/** @type {string} */ (r.getAttribute("aria-labelledby")))?.textContent);

/** jsdom saknar PointerEvent: en MouseEvent med pekartypens namn, som i `atgardsblad-langtryck`. @param {EventTarget} el @param {string} typ */
function peka(el, typ) {
  act(() => {
    el.dispatchEvent(new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: 40, clientY: 100, button: 0 }));
  });
}

/** Håller in en rad och släpper, med klicket webbläsaren skickar när fingret lyfts. @param {string} id */
function langtryck(id) {
  peka(yta(id), "pointerdown");
  act(() => {
    vi.advanceTimersByTime(LANGTRYCK_MS + 50);
  });
  peka(document, "pointerup");
  fireEvent.click(/** @type {HTMLElement} */ (rad(id).querySelector('[role="checkbox"]')));
}

describe("rubriken och Visa alla", () => {
  it("rubriken Kalendrar står med länken Visa alla på samma rad, och raden Alla kalendrar finns inte", () => {
    render(<Lista />);
    const lista = screen.getByRole("region", { name: "Kalendrar" });
    const rubrik = /** @type {HTMLElement} */ (lista.querySelector("[data-kalenderlista-rubrik]"));
    expect(within(rubrik).getByRole("heading", { name: "Kalendrar" })).toBeTruthy();
    expect(within(rubrik).getByRole("button", { name: "Visa alla" })).toBeTruthy();
    expect(screen.queryByText("Alla kalendrar")).toBeNull();
  });

  it("Visa alla gör det raden Alla kalendrar gjorde: tar fram det som är på från start", () => {
    render(<Lista />);
    fireEvent.click(ruta("Apple Calendar"));
    fireEvent.click(ruta("Barnveckor · Byten"));
    expect(ikryssade()).toEqual(["Ekonomikalendern", "Barnveckor · Pappa"]);
    fireEvent.click(screen.getByRole("button", { name: "Visa alla" }));
    expect(ikryssade()).toEqual(["Ekonomikalendern", "Barnveckor · Byten", "Barnveckor · Pappa", "Apple Calendar"]);
  });
});

describe("sektioner och rader", () => {
  it("sektionerna heter Gruppens, Mina och appens eget namn, utan versaler, och appens gamla långa namn hamnar i samma sektion", () => {
    render(<Lista sektioner={[{ namn: "Gruppens kalendrar" }, { namn: "Mina kalendrar", tomText: "Inga egna" }, { namn: "Från Apple" }]} />);
    const sektioner = [...document.querySelectorAll("[data-kalendersektion]")];
    expect(sektioner.map((s) => s.getAttribute("aria-labelledby") && document.getElementById(/** @type {string} */ (s.getAttribute("aria-labelledby")))?.textContent)).toEqual(["Gruppens", "Mina", "Från Apple"]);
    expect(screen.getByRole("group", { name: "Mina" }).querySelectorAll('[role="checkbox"]')).toHaveLength(2);
    // Ingen sektion ritas med versaler.
    for (const s of sektioner) expect(s.querySelector("p")?.className).not.toContain("uppercase");
  });

  it("varje rad är en ruta med kalenderns namn, och undertexten säger hur den visas och appens märke", () => {
    render(<Lista />);
    const ekonomi = ruta("Ekonomikalendern");
    expect(ekonomi).toHaveAttribute("aria-checked", "true");
    expect(ekonomi).toHaveAccessibleDescription("Visas som Händelser");
    expect(ruta("Apple Calendar")).toHaveAccessibleDescription("Skrivskyddad · Visas som Händelser");
    fireEvent.click(ruta("Apple Calendar"));
    // En dold kalender säger inte hur den visas, men märket står kvar.
    expect(ruta("Apple Calendar")).toHaveAccessibleDescription("Skrivskyddad");
  });

  it("ett tryck visar eller döljer kalendern, och inget annat", () => {
    render(<Lista />);
    fireEvent.click(ruta("Barnveckor · Pappa"));
    expect(ruta("Barnveckor · Pappa")).toHaveAttribute("aria-checked", "false");
    expect(ikryssade()).toEqual(["Ekonomikalendern", "Barnveckor · Byten", "Apple Calendar"]);
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(ruta("Barnveckor · Pappa"));
    expect(ruta("Barnveckor · Pappa")).toHaveAttribute("aria-checked", "true");
  });

  it("raden längst ned säger hur det går till, och utan Visa bara säger den bara det som finns", () => {
    const { unmount } = render(<Lista />);
    expect(screen.getByText("Tryck för att visa eller dölja. Håll in en kalender för Visa bara den här och hur den visas.")).toBeTruthy();
    unmount();
    render(<Lista kalendrar={[KAL[0]]} />);
    expect(screen.getByText("Tryck för att visa eller dölja. Håll in kalendern för hur den visas.")).toBeTruthy();
  });
});

describe("långtrycket öppnar radens meny", () => {
  it("menyn har Visa bara den här och hur kalendern visas, och klicket efter släppet växlar inte raden", () => {
    render(<Lista />);
    langtryck("apple");
    const meny = screen.getByRole("menu", { name: "Apple Calendar" });
    expect(within(meny).getByRole("menuitem", { name: "Visa bara den här" })).toBeTruthy();
    expect(screen.getByRole("tablist", { name: "Visning för Apple Calendar" })).toBeTruthy();
    expect(ruta("Apple Calendar")).toHaveAttribute("aria-checked", "true");
  });

  it("Visa bara den här gör raden ensam, och samma val igen heter Visa som förut och tar tillbaka", () => {
    render(<Lista />);
    langtryck("apple");
    fireEvent.click(screen.getByRole("menuitem", { name: "Visa bara den här" }));
    expect(ikryssade()).toEqual(["Apple Calendar"]);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    langtryck("apple");
    fireEvent.click(screen.getByRole("menuitem", { name: "Visa som förut" }));
    expect(ikryssade()).toEqual(["Ekonomikalendern", "Barnveckor · Byten", "Barnveckor · Pappa", "Apple Calendar"]);
  });

  it("hur kalendern visas väljs i menyn och står sedan under namnet", () => {
    render(<Lista />);
    langtryck("ekonomi");
    fireEvent.click(screen.getByRole("tab", { name: "Ram" }));
    expect(screen.getByRole("tab", { name: "Ram" })).toHaveAttribute("aria-selected", "true");
    expect(rad("ekonomi")).toHaveAttribute("data-visning", "ram");
    expect(ruta("Ekonomikalendern")).toHaveAccessibleDescription("Visas som Ram");
  });

  it("med en enda kalender har menyn bara hur den visas", () => {
    render(<Lista kalendrar={[KAL[0]]} />);
    langtryck("ekonomi");
    expect(screen.getByRole("tablist", { name: "Visning för Ekonomikalendern" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Visa bara den här" })).toBeNull();
  });
});

describe("⛔ mus, tangentbord och skärmläsare: samma meny utan långtryck", () => {
  it("Shift+F10 på rutan öppnar menyn, och rutan säger tangenten", () => {
    render(<Lista />);
    expect(ruta("Barnveckor · Byten")).toHaveAttribute("aria-keyshortcuts", "Shift+F10");
    fireEvent.keyDown(ruta("Barnveckor · Byten"), { key: "F10", shiftKey: true });
    fireEvent.click(screen.getByRole("menuitem", { name: "Visa bara den här" }));
    expect(ikryssade()).toEqual(["Barnveckor · Byten"]);
  });

  it("högerklick på raden öppnar menyn", () => {
    render(<Lista />);
    fireEvent.contextMenu(yta("pappa"));
    expect(screen.getByRole("menu", { name: "Barnveckor · Pappa" })).toBeTruthy();
  });

  it("⋮ på varje rad öppnar samma meny, med kalenderns namn", () => {
    render(<Lista />);
    const knapp = within(rad("byten")).getByRole("button", { name: "Åtgärder för Barnveckor · Byten" });
    fireEvent.click(knapp);
    const meny = screen.getByRole("menu", { name: "Barnveckor · Byten" });
    expect(within(meny).getByRole("menuitem", { name: "Visa bara den här" })).toBeTruthy();
    expect(screen.getByRole("tablist", { name: "Visning för Barnveckor · Byten" })).toBeTruthy();
  });
});

describe("språket", () => {
  it("listans egna ord på engelska", () => {
    render(<Lista sprak="en" />);
    expect(screen.getByRole("heading", { name: "Calendars" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show all" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Group" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Mine" })).toBeTruthy();
    expect(screen.getByText("Tap to show or hide. Press and hold a calendar for Show only this and how it is shown.")).toBeTruthy();
    expect(ruta("Ekonomikalendern")).toHaveAccessibleDescription("Shown as Events");
  });
});

// Nyckeln används av hooken: provet står på samma minne som appen.
expect(kalenderSynlighetNyckel("p:g")).toBe("ops-kalender-synlighet:p:g");
