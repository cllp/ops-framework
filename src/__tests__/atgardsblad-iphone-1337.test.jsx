import { describe, it, expect, afterEach } from "vitest";
import { render } from "@testing-library/react";
import { OpsAtgardsblad } from "../components/OpsAtgardsblad.jsx";
import { LANGTRYCK_KLASS } from "../components/useLangtryck.js";
import { toppReservPx } from "../lib/menyAnkare.js";

// ⛔ lifehub.app#1337 (CP 2026-12-15, Biblioteket på iPhone). jsdom kör ingen CSS och ingen layout, så proven läser klassen och mäter
// toppradens underkant med en påhittad rektangel. Skärmbilden på riktig telefon tar svepet (#1338).
describe("menyn på ett kort på iPhone (lifehub.app#1337)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("kortets rad har långtryckets klass, så att iPhone inte tar över trycket med markering och utrop", () => {
    render(<OpsAtgardsblad kort namn="CI-processen" poster={[{ id: "a", etikett: "Byt namn", onValj: () => {} }]}>Innehåll</OpsAtgardsblad>);
    const rad = /** @type {HTMLElement} */ (document.querySelector("[data-ops-atgard]"));
    for (const k of LANGTRYCK_KLASS.split(/\s+/)) expect(rad.className.split(/\s+/)).toContain(k);
  });

  it("toppReservPx ger skalets toppradsunderkant, så att en meny som vänds uppåt stannar under den", () => {
    const header = document.createElement("header");
    header.setAttribute("data-ops-topprad", "");
    header.getBoundingClientRect = () => /** @type {DOMRect} */ ({ top: 0, bottom: 128.4, left: 0, right: 390, width: 390, height: 128.4, x: 0, y: 0, toJSON: () => ({}) });
    document.body.appendChild(header);
    expect(toppReservPx()).toBe(128);
    header.style.display = "none";
    expect(toppReservPx()).toBe(0);
  });

  it("är toppraden täckt (ett ark, kalenderns lager) ger den inget utrymme (granskningen av PR 742)", () => {
    const header = document.createElement("header");
    header.setAttribute("data-ops-topprad", "");
    header.getBoundingClientRect = () => /** @type {DOMRect} */ ({ top: 0, bottom: 100, left: 0, right: 390, width: 390, height: 100, x: 0, y: 0, toJSON: () => ({}) });
    const knapp = document.createElement("button");
    header.appendChild(knapp);
    const ark = document.createElement("div");
    document.body.append(header, ark);
    const forut = document.elementFromPoint;
    try {
      document.elementFromPoint = () => knapp;
      expect(toppReservPx()).toBe(100);
      document.elementFromPoint = () => ark;
      expect(toppReservPx()).toBe(0);
    } finally {
      document.elementFromPoint = forut;
      header.remove();
      ark.remove();
    }
  });

  it("utan topprad är reserven 0", () => {
    expect(toppReservPx()).toBe(0);
  });
});
