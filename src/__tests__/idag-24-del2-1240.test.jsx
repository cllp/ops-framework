// Idag 2.4 del 2 (0.322.0, lifehub.app#1240): svepet, långtrycket, svaret i raden och rubrikens vikt.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { OpsEventList } from "../components/OpsEventList.jsx";
import { SVEP_GRANS_PX } from "../components/SvepRad.jsx";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { byggRadId } from "../lib/radkallor.js";

/** @param {Element} el @param {string} typ @param {number} x @param {number} y @param {string} [pointerType] */
function peka(el, typ, x, y, pointerType = "touch") {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: pointerType });
  Object.defineProperty(ev, "pointerId", { value: 1 });
  act(() => {
    el.dispatchEvent(ev);
  });
}
/** Ett svep åt höger med ett finger. @param {Element} el @param {number} langd @param {string} [typ] */
function svep(el, langd, typ = "touch") {
  peka(el, "pointerdown", 20, 100, typ);
  peka(el, "pointermove", 20 + langd / 2, 101, typ);
  peka(el, "pointermove", 20 + langd, 101, typ);
  peka(el, "pointerup", 20 + langd, 101, typ);
}
const yta = () => /** @type {HTMLElement} */ (document.querySelector("[data-svep-rad] > div:last-child"));

afterEach(() => vi.useRealTimers());

describe("svepet bockar av", () => {
  it("ett svep förbi gränsen anropar bockaAv, ett kort svep och ett musdrag gör det inte", async () => {
    const bockaAv = vi.fn();
    render(<OpsEventList rader ariaLabel="Idag" events={[{ id: "a", title: "Köpa bröd", daysLeft: 0, bockaAv }]} />);
    svep(yta(), SVEP_GRANS_PX - 20);
    expect(bockaAv).not.toHaveBeenCalled();
    svep(yta(), SVEP_GRANS_PX + 10, "mouse");
    expect(bockaAv).not.toHaveBeenCalled();
    svep(yta(), SVEP_GRANS_PX + 10);
    expect(bockaAv).toHaveBeenCalledTimes(1);
  });

  it("ett drag som mest går uppåt är en rullning och bockar inte av", () => {
    const bockaAv = vi.fn();
    render(<OpsEventList rader ariaLabel="Idag" events={[{ id: "a", title: "Köpa bröd", daysLeft: 0, bockaAv }]} />);
    peka(yta(), "pointerdown", 20, 100);
    peka(yta(), "pointermove", 25, 160);
    peka(yta(), "pointermove", 140, 170);
    peka(yta(), "pointerup", 140, 170);
    expect(bockaAv).not.toHaveBeenCalled();
  });

  it("kastar bockaAv direkt fjädrar raden ändå tillbaka (mac2023:s granskning av 741)", async () => {
    const bockaAv = vi.fn(() => {
      throw new Error("nätet svarar inte");
    });
    // jsdom rapporterar felet från händelsen till fönstret, och provet tar emot det där i stället för att det skrivs ut.
    const fangad = vi.fn((/** @type {Event} */ e) => e.preventDefault());
    window.addEventListener("error", fangad);
    render(<OpsEventList rader ariaLabel="Idag" events={[{ id: "a", title: "Köpa bröd", daysLeft: 0, bockaAv }]} />);
    svep(yta(), SVEP_GRANS_PX + 10);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    window.removeEventListener("error", fangad);
    expect(bockaAv).toHaveBeenCalledTimes(1);
    expect(fangad).toHaveBeenCalled();
    expect(yta().style.transform || "").not.toMatch(/translateX\((?!0)/);
    expect(document.querySelector("[data-svep-knapp]")).toBeNull();
  });

  it("utan bockaAv går raden inte att svepa, och utan rader ritas inget omslag", () => {
    const { rerender } = render(<OpsEventList rader ariaLabel="Idag" events={[{ id: "a", title: "Möte", daysLeft: 0 }]} />);
    expect(document.querySelector("[data-svep-rad]")).toBeNull();
    rerender(<OpsEventList ariaLabel="Idag" events={[{ id: "a", title: "Möte", daysLeft: 0, bockaAv: () => {} }]} />);
    expect(document.querySelector("[data-svep-rad]")).toBeNull();
  });
});

describe("långtrycket", () => {
  it("visar Öppna, källans egna åtgärder och Dela, och inga andra", async () => {
    vi.useFakeTimers();
    const klar = vi.fn();
    const radkallor = {
      paminnelse: {
        etikett: "Påminnelse",
        atgarder: () => [{ id: "klar", etikett: "Bocka av", onClick: klar }],
        dela: () => ({ onClick: () => {} }),
      },
    };
    render(<OpsEventList rader ariaLabel="Idag" radkallor={radkallor} events={[{ id: byggRadId("paminnelse", "p1"), title: "Köpa bröd", daysLeft: 0 }]} />);
    const rad = /** @type {HTMLElement} */ (document.querySelector("[data-rak-post] > div"));
    peka(rad, "pointerdown", 40, 100);
    act(() => {
      vi.advanceTimersByTime(LANGTRYCK_MS + 10);
    });
    peka(rad, "pointerup", 40, 100);
    vi.useRealTimers();
    const poster = (await screen.findAllByRole("menuitem")).map((m) => m.textContent);
    expect(poster).toEqual(["Öppna", "Bocka av", "Dela"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Bocka av" }));
    expect(klar).toHaveBeenCalled();
  });

  /** Håller ned raden tills menyn öppnas och ger menyns poster. */
  const langtryck = async () => {
    vi.useFakeTimers();
    const rad = /** @type {HTMLElement} */ (document.querySelector("[data-rak-post] > div"));
    peka(rad, "pointerdown", 40, 100);
    act(() => {
      vi.advanceTimersByTime(LANGTRYCK_MS + 10);
    });
    peka(rad, "pointerup", 40, 100);
    vi.useRealTimers();
    return (await screen.findAllByRole("menuitem")).map((m) => m.textContent);
  };

  it("⛔ ett Öppna, inte två: radens eget står kvar och källans likadana tas bort (lifehub.app#1337)", async () => {
    const gaTill = vi.fn();
    const radkallor = {
      inkorg: {
        etikett: "Inkorg",
        // Både svenskt och engelskt namn tas bort: i ett engelskt gränssnitt hade "Open" och "Öppna" annars stått bredvid varandra.
        atgarder: () => [{ id: "klar", etikett: "Klar", onClick: () => {} }, { id: "oppna", etikett: "Öppna", onClick: gaTill }, { id: "x", etikett: " open ", onClick: gaTill }],
      },
    };
    render(<OpsEventList rader ariaLabel="Idag" radkallor={radkallor} events={[{ id: byggRadId("inkorg", "i1"), title: "Meddelande till inkorgen", daysLeft: 0 }]} />);
    expect(await langtryck()).toEqual(["Öppna", "Klar"]);
    // Radens Öppna gör samma sak som ett tryck på raden: panelen med detaljerna öppnas. Källans mål nås därifrån.
    fireEvent.click(screen.getByRole("menuitem", { name: "Öppna" }));
    expect(gaTill).not.toHaveBeenCalled();
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });

  it("en källåtgärd som säger vart den går står kvar, också med id oppna (lifehub.app#1337)", async () => {
    const gaTill = vi.fn();
    const radkallor = { inkorg: { etikett: "Inkorg", atgarder: () => [{ id: "oppna", etikett: "Öppna i Inkorgen", onClick: gaTill }] } };
    render(<OpsEventList rader ariaLabel="Idag" radkallor={radkallor} events={[{ id: byggRadId("inkorg", "i1"), title: "Meddelande till inkorgen", daysLeft: 0 }]} />);
    expect(await langtryck()).toEqual(["Öppna", "Öppna i Inkorgen"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Öppna i Inkorgen" }));
    expect(gaTill).toHaveBeenCalledTimes(1);
  });

  it("öppnar långtrycket menyn bockar ett drag efteråt inte av (mac2023:s granskning av 741)", () => {
    vi.useFakeTimers();
    const bockaAv = vi.fn();
    const radkallor = { paminnelse: { etikett: "Påminnelse", atgarder: () => [], dela: () => ({ onClick: () => {} }) } };
    render(<OpsEventList rader ariaLabel="Idag" radkallor={radkallor} events={[{ id: byggRadId("paminnelse", "p1"), title: "Köpa bröd", daysLeft: 0, bockaAv }]} />);
    // Fingret ligger på radens innehåll, så händelserna bubblar upp genom både långtrycket och svepet, som på en riktig skärm.
    const el = /** @type {HTMLElement} */ (yta().firstElementChild);
    peka(el, "pointerdown", 20, 100);
    act(() => {
      vi.advanceTimersByTime(LANGTRYCK_MS + 10);
    });
    peka(el, "pointermove", 20 + SVEP_GRANS_PX / 2, 101);
    peka(el, "pointermove", 20 + SVEP_GRANS_PX + 20, 101);
    peka(el, "pointerup", 20 + SVEP_GRANS_PX + 20, 101);
    vi.useRealTimers();
    expect(bockaAv).not.toHaveBeenCalled();
  });

  it("en rad utan något att öppna eller göra har inget långtryck", () => {
    render(<OpsEventList rader ariaLabel="Idag" events={[{ id: "a", title: "Möte", daysLeft: 0 }]} />);
    expect(document.querySelector(".select-none")).toBeNull();
  });
});

describe("svaret i raden och rubrikens vikt", () => {
  it("svarsknapparna anropar onSvara med sitt värde", () => {
    const onSvara = vi.fn();
    const svar = { etikett: "Svara på inbjudan", alternativ: [{ varde: "ja", etikett: "Kommer" }, { varde: "kanske", etikett: "Kanske" }, { varde: "nej", etikett: "Kommer inte" }], onSvara };
    render(<OpsEventList rader ariaLabel="Kommande" events={[{ id: "a", title: "Rep", daysLeft: 2, svar }]} />);
    expect(screen.getByRole("group", { name: "Svara på inbjudan" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Kanske" }));
    expect(onSvara).toHaveBeenCalledWith("kanske");
  });

  it("en sedd rad står i normal vikt, en ny som förut", () => {
    render(<OpsEventList rader ariaLabel="Idag" events={[{ id: "a", title: "Sedd", daysLeft: 0, ny: false }, { id: "b", title: "Ny", daysLeft: 0, ny: true }]} />);
    const titel = (t) => /** @type {HTMLElement} */ (screen.getByText(t).closest("[data-titel]"));
    expect(titel("Sedd").className).toContain("font-normal");
    expect(titel("Ny").className).not.toContain("font-normal");
  });
});
