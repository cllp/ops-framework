import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { OpsModulSida } from "../components/OpsModulSida.jsx";
import { OpsTabs, OpsTabPanel } from "../components/OpsTabs.jsx";
import { defineModule } from "../lib/modul.js";

/**
 * Den öppna fliken står i bild också när raden växer efter första ritningen (cllp/lifehub.app#1338).
 *
 * Mätt i appen: Ekonomi ritade fyra delar medan områdena lästes och tio efteråt. Raden rullade in den öppna vid fyra och rörde sig sedan inte.
 * ⛔ jsdom har ingen layout, så provet ger varje flik 100 px och raden 300 px.
 */
const FLIK = 100;
const RAD = 300;
const I = () => <svg />;
const rekt = (/** @type {number} */ left, /** @type {number} */ width) => /** @type {DOMRect} */ ({ left, width, right: left + width, top: 0, bottom: 44, height: 44, x: left, y: 0, toJSON: () => ({}) });

/** Flikens post i raden: länken i modulens rad, knappen i flikraden. */
const raden = () => /** @type {HTMLElement} */ (document.querySelector("[data-modulnav] > ul, [role=tablist]"));
const poster = () => [.../** @type {NodeListOf<HTMLElement>} */ (raden().querySelectorAll("a, [role=tab]"))];

beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function () {
    const el = /** @type {HTMLElement} */ (this);
    if (!raden()) return rekt(0, 0);
    if (el === raden()) return rekt(0, RAD);
    const i = poster().indexOf(el);
    return i < 0 ? rekt(0, 0) : rekt(i * FLIK - raden().scrollLeft, FLIK);
  });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(RAD);
});
afterEach(() => vi.restoreAllMocks());

const iBild = (/** @type {string} */ namn) => {
  const p = /** @type {HTMLElement} */ (poster().find((e) => e.textContent?.includes(namn)));
  const r = p.getBoundingClientRect();
  return r.left >= 0 && r.right <= RAD;
};

const modul = (/** @type {string[]} */ namn) =>
  defineModule({
    id: "ekonomi",
    namn: { sv: "Ekonomi", en: "Finance" },
    nav: [],
    routes: [],
    samlingar: [],
    kallor: {},
    skapar: [],
    hubb: { ikon: <I />, rutt: "/ekonomi", startsida: namn[0], delar: namn.map((n) => ({ id: n, namn: { sv: n, en: n }, ikon: <I />, rutt: `/ekonomi/${n}` })) },
  });

describe("flikraden växer efter första ritningen", () => {
  const sida = (/** @type {string[]} */ namn) => (
    <OpsModulSida modul={modul(namn)} activeHref="/ekonomi/datum" hubHref="/hub">
      <p>Innehåll</p>
    </OpsModulSida>
  );

  it("⛔ modulens öppna del rullas in igen när nya delar skjuter ut den", () => {
    const { rerender } = render(sida(["oversikt", "datum"]));
    expect(iBild("datum")).toBe(true);
    rerender(sida(["oversikt", "inkomster", "kostnader", "abonnemang", "forsakringar", "datum", "pension"]));
    expect(iBild("datum")).toBe(true);
    expect(raden().scrollLeft).toBe(400);
  });

  it("samma delar igen: personens egen rullning får stå", () => {
    const alla = ["oversikt", "datum", "kostnader", "abonnemang", "pension"];
    const { rerender } = render(sida(alla));
    raden().scrollLeft = 200;
    rerender(sida([...alla]));
    expect(raden().scrollLeft).toBe(200);
  });

  it("⛔ OpsTabs gör likadant", () => {
    const flikar = (/** @type {string[]} */ namn) => (
      <OpsTabs medOrd ariaLabel="Delar" value="datum" onChange={() => {}} tabs={namn.map((n) => ({ id: n, label: n, icon: <I /> }))}>
        <OpsTabPanel value="datum">Innehåll</OpsTabPanel>
      </OpsTabs>
    );
    const { rerender } = render(flikar(["oversikt", "datum"]));
    rerender(flikar(["oversikt", "inkomster", "kostnader", "abonnemang", "datum"]));
    expect(iBild("datum")).toBe(true);
  });
});
