import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { OpsApparArk } from "../components/OpsApparArk.jsx";
import { OpsGruppHubb } from "../components/OpsHub.jsx";

/*
 * cllp/lifehub.app#1340: håll in en verktygsruta och få Öppna, Inställningar, Visa i huvudmenyn och Flytta, bara det appen kan utföra.
 * ⛔ Bara när appen slår på det (`rutmeny`), och aldrig på en ruta som redan har ett eget långtryck.
 */

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** @param {Element} el @param {string} typ */
function peka(el, typ) {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: 30, clientY: 40, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: "touch" });
  act(() => {
    el.dispatchEvent(ev);
  });
}
function hall(el) {
  vi.useFakeTimers();
  peka(el, "pointerdown");
  act(() => {
    vi.advanceTimersByTime(LANGTRYCK_MS + 10);
  });
  peka(el, "pointerup");
  vi.useRealTimers();
}
const val = async () => (await screen.findAllByRole("menuitem")).map((m) => m.textContent);

const modul = (id, namn) => ({ id, namn: { sv: namn, en: namn }, tillagg: [], hubb: { rutt: `/${id}`, ikon: <svg />, namn: { sv: namn, en: namn }, delar: [] } });
const MODULER = [modul("ekonomi", "Ekonomi"), modul("tavling", "Tävling")];
const grupp = (huvudmeny = []) => ({ id: "g1", namn: "Claes", moduler: ["ekonomi", "tavling"], huvudmeny });
const ruta = () => screen.getByRole("link", { name: "Ekonomi" });

/** Det appen får som klick: något den kan anropa `preventDefault()` på, också när inget klick fanns. */
const KLICK = expect.objectContaining({ preventDefault: expect.any(Function) });
/** Appens vanliga `onNavigate`. */
const appens = (/** @type {any} */ gaTill) => (/** @type {string} */ href, /** @type {any} */ e) => {
  e.preventDefault();
  gaTill(href);
};
const PERSONLIGA = { omfattning: "p", valda: ["/a", "/b", "/c", "/d"], poster: ["a", "b", "c", "d"].map((id) => ({ id, href: `/${id}`, label: id.toUpperCase() })), ordning: ["/a", "/b", "/c", "/d"], onSpara: async () => {} };

describe("verktygsarkets rutor", () => {
  const rita = (/** @type {any} */ extra = {}) =>
    render(<OpsApparArk oppen onOppen={() => {}} moduler={MODULER} grupp={grupp()} farAndra allaHref="/verktyg" onNavigate={() => {}} onOrdning={() => {}} {...extra} />);

  it("⛔ utan rutmeny är allt som förut: långtrycket går rakt till inställningarna", () => {
    const gaTill = vi.fn();
    rita({ onNavigate: gaTill });
    hall(ruta());
    expect(gaTill).toHaveBeenCalledWith("/ekonomi?lage=installningar", KLICK);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("med rutmeny öppnar långtrycket menyn, och inget sker förrän man valt", async () => {
    const gaTill = vi.fn();
    const spara = vi.fn();
    rita({ rutmeny: true, onNavigate: gaTill, onSparaHuvudmeny: spara });
    hall(ruta());
    fireEvent.click(ruta());
    expect(await val()).toEqual(["Öppna", "Inställningar", "Visa i huvudmenyn", "Flytta"]);
    expect(gaTill).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("menuitem", { name: "Visa i huvudmenyn" }));
    expect(spara).toHaveBeenCalledWith(["ekonomi"]);
  });

  it.each([["Öppna", "/ekonomi"], ["Inställningar", "/ekonomi?lage=installningar"]])("⛔ %s når en app som anropar preventDefault", async (namn, vart) => {
    const gaTill = vi.fn();
    rita({ rutmeny: true, onNavigate: appens(gaTill) });
    fireEvent.contextMenu(ruta(), { clientX: 1, clientY: 1 });
    fireEvent.click(await screen.findByRole("menuitem", { name: namn }));
    expect(gaTill).toHaveBeenCalledWith(vart);
  });

  it("⛔ långtrycket utan meny når också en sådan app", () => {
    const gaTill = vi.fn();
    rita({ onNavigate: appens(gaTill) });
    hall(ruta());
    expect(gaTill).toHaveBeenCalledWith("/ekonomi?lage=installningar");
  });

  it("Inställningar går dit långtrycket gick förut, och Flytta öppnar Byt ordning", async () => {
    const gaTill = vi.fn();
    rita({ rutmeny: true, onNavigate: gaTill });
    fireEvent.contextMenu(ruta(), { clientX: 1, clientY: 1 });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Inställningar" }));
    expect(gaTill).toHaveBeenCalledWith("/ekonomi?lage=installningar", KLICK);
    cleanup();
    rita({ rutmeny: true });
    fireEvent.keyDown(ruta(), { key: "F10", shiftKey: true });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Flytta" }));
    expect(screen.getByRole("listbox", { name: "Ordning på verktygen" })).toBeInTheDocument();
  });

  it("⛔ den som inte får ändra får bara Öppna och Inställningar", async () => {
    rita({ rutmeny: true, farAndra: false, onSparaHuvudmeny: () => {} });
    hall(ruta());
    expect(await val()).toEqual(["Öppna", "Inställningar"]);
  });

  it("en full huvudmeny stänger av raden och säger varför", async () => {
    const spara = vi.fn();
    rita({ rutmeny: true, onSparaHuvudmeny: spara, grupp: grupp(["a", "b", "c", "d"]), moduler: [...MODULER, ...["a", "b", "c", "d"].map((id) => modul(id, id))] });
    hall(ruta());
    const rad = await screen.findByRole("menuitem", { name: "Visa i huvudmenyn" });
    expect(rad.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(rad);
    expect(spara).not.toHaveBeenCalled();
  });

  it("⛔ #1853: en app utan inställningar får inget Inställningar, de andra har det kvar", async () => {
    rita({ rutmeny: true, onSparaHuvudmeny: vi.fn(), utanInstallningar: ["ekonomi"] });
    hall(ruta());
    expect(await val()).toEqual(["Öppna", "Visa i huvudmenyn", "Flytta"]);
    cleanup();
    rita({ rutmeny: true, onSparaHuvudmeny: vi.fn(), utanInstallningar: ["tavling"] });
    hall(ruta());
    expect(await val()).toEqual(["Öppna", "Inställningar", "Visa i huvudmenyn", "Flytta"]);
  });

  it("⛔ #1853: utan rutmeny leder långtrycket på en app utan inställningar ingenstans", () => {
    const gaTill = vi.fn();
    rita({ onNavigate: gaTill, utanInstallningar: ["ekonomi"] });
    hall(ruta());
    fireEvent.keyDown(ruta(), { key: "Enter", shiftKey: true });
    expect(gaTill).not.toHaveBeenCalled();
  });

  it("⛔ #1853: samma sak för personens egna verktyg i arket", async () => {
    const personligaVerktyg = { omfattning: "u:g1", poster: [{ href: "/ekonomi", label: "Ekonomi", icon: <svg /> }], valda: [], ordning: ["/ekonomi"], onSpara: () => {} };
    rita({ rutmeny: true, personligaVerktyg, utanInstallningar: ["ekonomi"] });
    hall(ruta());
    expect(await val()).not.toContain("Inställningar");
  });

  it("⛔ ett verktyg med sitt eget långtryck (Ny …) behåller det", () => {
    const nytt = vi.fn();
    rita({
      rutmeny: true,
      personligaVerktyg: {
        omfattning: "u:g1",
        poster: [{ href: "/ekonomi", label: "Ekonomi", icon: <svg />, langtryck: { etikett: "Ny post", onLangtryck: nytt } }],
        valda: [],
        ordning: ["/ekonomi"],
        onSpara: () => {},
      },
    });
    hall(ruta());
    expect(nytt).toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("sidan Verktygs rutor", () => {
  const rita = (/** @type {any} */ extra = {}) => render(<OpsGruppHubb grupp={grupp(["ekonomi"])} moduler={MODULER} ram={false} onNavigate={() => {}} {...extra} />);
  const kort = () => screen.getByRole("link", { name: /^Ekonomi/ });

  it("utan rutmeny har rutan inget långtryck", () => {
    rita();
    expect(kort().getAttribute("aria-keyshortcuts")).toBeNull();
    hall(kort());
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("med rutmeny ger den menyn", async () => {
    const spara = vi.fn();
    const flytta = vi.fn();
    const gaTill = vi.fn();
    rita({ rutmeny: { huvudmeny: ["ekonomi"], onSparaHuvudmeny: spara, onFlytta: flytta }, onNavigate: gaTill });
    hall(kort());
    fireEvent.click(kort());
    expect(await val()).toEqual(["Öppna", "Inställningar", "Ta bort från huvudmenyn", "Flytta"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Ta bort från huvudmenyn" }));
    expect(spara).toHaveBeenCalledWith([]);
  });

  it("⛔ tipset under rutorna säger det som gäller: fler val med menyn, skapa något nytt utan", () => {
    const genvagar = { ekonomi: { langtryck: { etikett: "Ny post", onLangtryck: vi.fn() } } };
    rita({ genvagar });
    expect(screen.getByText("Håll in ett verktyg för att skapa något nytt i det.")).toBeInTheDocument();
    cleanup();
    rita({ genvagar, rutmeny: {} });
    expect(screen.getByText("Håll in ett verktyg för fler val.")).toBeInTheDocument();
  });

  it("ett verktyg utan inställningar har inte det valet", async () => {
    rita({ rutmeny: { onSparaHuvudmeny: vi.fn(), utanInstallningar: ["ekonomi"] } });
    hall(kort());
    expect(await val()).toEqual(["Öppna", "Visa i huvudmenyn"]);
  });

  it("⛔ med personens egna verktyg gäller personens tak (6), annars gruppens (4)", async () => {
    const spara = vi.fn();
    const fyra = ["a", "b", "c", "d"];
    rita({ rutmeny: { huvudmeny: fyra, onSparaHuvudmeny: spara } });
    hall(kort());
    expect(await screen.findByRole("menuitem", { name: /Visa i huvudmenyn/ })).toHaveAttribute("aria-disabled", "true");
    cleanup();
    rita({ rutmeny: { huvudmeny: fyra, onSparaHuvudmeny: spara }, anpassa: { val: PERSONLIGA, oppen: false, onOppen: () => {} } });
    hall(kort());
    fireEvent.click(await screen.findByRole("menuitem", { name: "Visa i huvudmenyn" }));
    expect(spara).toHaveBeenCalledWith([...fyra, "ekonomi"]);
  });

  it("⛔ en ruta med genväg behåller sin genväg", () => {
    const nytt = vi.fn();
    rita({ rutmeny: {}, genvagar: { ekonomi: { langtryck: { etikett: "Ny post", onLangtryck: nytt } } } });
    hall(kort());
    expect(nytt).toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
