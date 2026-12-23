import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";

import * as api from "../index.js";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { registreraPanel } from "../lib/panellager.js";

/*
 * cllp/lifehub.app#1472: raderna glider undan när man rullar ned i en vy som valt det. jsdom har ingen layout, så här provas bara beslutet (när de går
 * undan och kommer tillbaka). Höjden, remsan och rörelsen mäts i `scripts/check-navigering-skroll.mjs`.
 */

const useOpsNavigeringVidSkroll = api.useOpsNavigeringVidSkroll ?? (() => {});

afterEach(() => vi.unstubAllGlobals());

function Vy({ pa = true }) {
  const ref = useRef(null);
  useOpsNavigeringVidSkroll(ref, pa);
  return (
    <div ref={ref} data-testid="rulle">
      <button>Val</button>
      <input aria-label="Sök" />
    </div>
  );
}

function Skal({ pa = true }) {
  return (
    <OpsAppShell brand="Prov" nav={[]} activeHref="/kalender">
      <Vy pa={pa} />
    </OpsAppShell>
  );
}

/** En telefon (eller dator) enligt `matchMedia`. @param {boolean} telefon */
function skarm(telefon) {
  vi.stubGlobal("matchMedia", (q) => ({ matches: telefon && q.includes("max-width"), addEventListener() {}, removeEventListener() {} }));
}

function rulle(scrollTop = 100) {
  const el = screen.getByTestId("rulle");
  Object.defineProperties(el, {
    scrollHeight: { value: 2000, configurable: true },
    clientHeight: { value: 500, configurable: true },
    scrollTop: { value: scrollTop, writable: true, configurable: true },
  });
  return el;
}

const dold = () => document.querySelector("[data-ops-skroll-dold]") !== null;
const ned = (el) => fireEvent.wheel(el, { deltaY: 40 });
const upp = (el) => fireEvent.wheel(el, { deltaY: -40 });

/** Ett fingerdrag i steg. `dy` över noll rullar nedåt. */
function drag(el, dy, steg = 4) {
  fireEvent.touchStart(el, { touches: [{ clientX: 50, clientY: 600 }] });
  for (let i = 1; i <= steg; i++) fireEvent.touchMove(el, { touches: [{ clientX: 50, clientY: 600 - (dy * i) / steg }] });
  fireEvent.touchEnd(el, { touches: [] });
}

function telefon() {
  skarm(true);
  const { rerender } = render(<Skal />);
  return { el: rulle(), rerender };
}

describe("raderna går undan och kommer tillbaka (#1472)", () => {
  it("hjulet: ned gömmer, upp visar, och en rullning utan gest ändrar inget", () => {
    const { el } = telefon();
    ned(el);
    expect(dold()).toBe(true);
    el.scrollTop = 20;
    fireEvent.scroll(el);
    expect(dold()).toBe(true);
    upp(el);
    expect(dold()).toBe(false);
  });

  it("fingret: ned gömmer, upp visar, och ett darr under tröskeln ändrar inget", () => {
    const { el } = telefon();
    drag(el, 12);
    expect(dold()).toBe(false);
    drag(el, 80);
    expect(dold()).toBe(true);
    drag(el, -12);
    expect(dold()).toBe(true);
    drag(el, -80);
    expect(dold()).toBe(false);
  });

  it("i listans slut finns inget mer att läsa, och då går raderna inte undan", () => {
    skarm(true);
    render(<Skal />);
    const el = rulle(1500);
    ned(el);
    expect(dold()).toBe(false);
  });

  it("nypzoom är ingen rullning", () => {
    const { el } = telefon();
    fireEvent.wheel(el, { deltaY: 40, ctrlKey: true });
    expect(dold()).toBe(false);
  });

  it("dator och en vy som inte valt det ändras inte", () => {
    skarm(false);
    const { rerender } = render(<Skal />);
    ned(rulle());
    expect(dold()).toBe(false);
    skarm(true);
    rerender(<Skal pa={false} />);
    ned(rulle());
    expect(dold()).toBe(false);
  });

  it("raderna kommer tillbaka när vyn slår av valet", () => {
    const { el, rerender } = telefon();
    ned(el);
    expect(dold()).toBe(true);
    rerender(<Skal pa={false} />);
    expect(dold()).toBe(false);
  });
});

describe("det som håller raderna synliga (#1472)", () => {
  it("ett fält i fokus visar raderna och håller dem kvar", () => {
    const { el } = telefon();
    ned(el);
    expect(dold()).toBe(true);
    act(() => screen.getByLabelText("Sök").focus());
    expect(dold()).toBe(false);
    ned(el);
    expect(dold()).toBe(false);
  });

  it("tangentbordet visar raderna", () => {
    const { el } = telefon();
    ned(el);
    expect(dold()).toBe(true);
    fireEvent.keyDown(screen.getByText("Val"), { key: "Tab" });
    expect(dold()).toBe(false);
  });

  it("⛔ fokus från ett tryck flyttar inte vyn under fingret", () => {
    const { el } = telefon();
    ned(el);
    const knapp = screen.getByText("Val");
    // jsdom räknar varje fokus som synligt. En webbläsare gör det inte efter ett tryck.
    knapp.matches = (v) => (v === ":focus-visible" ? false : Element.prototype.matches.call(knapp, v));
    act(() => knapp.focus());
    expect(dold()).toBe(true);
  });

  it("⛔ en knapp i toppraden som har kvar fokus efter en stängd meny låser inte raderna", () => {
    const { el } = telefon();
    const knapp = document.querySelector("[data-ops-topprad] a,[data-ops-topprad] button");
    expect(knapp).not.toBeNull();
    knapp.matches = (v) => (v === ":focus-visible" ? false : Element.prototype.matches.call(knapp, v));
    act(() => knapp.focus());
    expect(document.activeElement).toBe(knapp);
    ned(el);
    expect(dold()).toBe(true);
  });

  for (const [namn, attribut] of /** @type {[string, Record<string, string>][]} */ ([["en öppen meny", { role: "menu" }], ["TALK:s yta", { "data-ops-talk": "" }]])) {
    it(`${namn} i en portal`, async () => {
      const { el } = telefon();
      ned(el);
      expect(dold()).toBe(true);
      const nod = document.createElement("div");
      for (const [k, v] of Object.entries(attribut)) nod.setAttribute(k, v);
      document.body.append(nod);
      try {
        await waitFor(() => expect(dold()).toBe(false));
        ned(el);
        expect(dold()).toBe(false);
      } finally {
        nod.remove();
      }
    });
  }

  it("ett öppet blad", async () => {
    const { el } = telefon();
    ned(el);
    expect(dold()).toBe(true);
    document.documentElement.setAttribute("data-ops-blad-oppet", "");
    try {
      await waitFor(() => expect(dold()).toBe(false));
    } finally {
      document.documentElement.removeAttribute("data-ops-blad-oppet");
    }
  });

  it("en öppen panel, också utan någon ny portal i sidan", () => {
    const { el } = telefon();
    ned(el);
    expect(dold()).toBe(true);
    let stang;
    act(() => {
      stang = registreraPanel();
    });
    try {
      expect(dold()).toBe(false);
      ned(el);
      expect(dold()).toBe(false);
    } finally {
      act(() => stang());
    }
  });
});
