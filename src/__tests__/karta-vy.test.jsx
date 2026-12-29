import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { exempelkarta } from "../../examples/karta/dahab.js";
import { blanda } from "../lib/karta.js";

const FALGER = {
  "--color-karta-papper": "#faf7f1",
  "--color-karta-creme": "#f3eee4",
  "--color-karta-vatten": "#d9e4e7",
  "--color-karta-linje": "#cfc6b6",
  "--color-karta-lera": "#8a8073",
  "--color-karta-text": "#2e2a24",
  "--color-karta-salvia": "#4e7558",
  "--color-karta-ockra": "#bf9522",
  "--color-karta-terrakotta": "#c0683a",
  "--color-karta-djuphav": "#1f4e5f",
  "--color-karta-oliv": "#7a8450",
  "--color-accent": "#8E7A4E",
  "--font-karta-ort": "Georgia, serif",
  "--font-karta-etikett": "sans-serif",
};

vi.mock("maplibre-gl", () => {
  class Map {
    constructor(opts) {
      // ⛔ SOM MAPLIBRE 6.17.0 UTAN WEBGL (map.ts:4242, GPUInitializationError): konstruktorn kastar synkront, före varje lyssnare.
      if (globalThis.__opsKartaUtanWebgl) throw new Error("Failed to initialize WebGL");
      this.opts = opts;
      this._on = {};
      this.paints = [];
      this.data = null;
      this.passning = null;
      this.traff = [];
      this.borttagen = false;
      this._laddad = false;
      (globalThis.__opsKartor ??= []).push(this);
    }
    on(ev, fn) {
      this._on[ev] = fn;
      if (ev === "load") queueMicrotask(() => {
        this._laddad = true;
        fn();
      });
      return this;
    }
    addControl(kontroll) {
      (this.kontroller ??= []).push(kontroll);
      this.kontroll ??= kontroll;
      return this;
    }
    getSource(id) {
      if (id !== "objekt") return undefined;
      return { setData: (data) => { this.data = data; } };
    }
    setPaintProperty(lager, prop, varde) {
      this.paints.push([lager, prop, varde]);
    }
    // (0.258.0) Kartgrund, ortnamn och lagerfilter: anropen sparas, så att proven ser vad vyn satte.
    setLayoutProperty(lager, prop, varde) {
      (this.layouter ??= []).push([lager, prop, varde]);
    }
    getLayoutProperty(lager, prop) {
      return [...(this.layouter ?? [])].reverse().find(([l, p]) => l === lager && p === prop)?.[2];
    }
    setFilter(lager, filter) {
      (this.filter ??= {})[lager] = filter;
    }
    getLayer(id) {
      return (this.tillagda ?? []).includes(id) || !id.startsWith("terrang") ? { id } : undefined;
    }
    addLayer(lager) {
      (this.tillagda ??= []).push(lager.id);
    }
    removeLayer(id) {
      this.tillagda = (this.tillagda ?? []).filter((x) => x !== id);
    }
    addSource(id, kalla) {
      (this.kallor ??= {})[id] = kalla;
    }
    removeSource(id) {
      delete (this.kallor ?? {})[id];
    }
    // (#1842) Märkena är knappar i sidan, och frågar kartan var på ytan en koordinat ligger.
    project([lng, lat]) {
      return { x: lng * 1000, y: -lat * 1000 };
    }
    queryRenderedFeatures() {
      return this.traff;
    }
    isStyleLoaded() {
      return this._laddad;
    }
    fitBounds(ruta, val) {
      this.passning = { ruta, val };
    }
    jumpTo(val) {
      this.passning = val;
    }
    resize() {}
    remove() {
      this.borttagen = true;
    }
  }
  class Popup {
    setLngLat(ll) {
      this.ll = ll;
      return this;
    }
    setDOMContent(el) {
      this.el = el;
      return this;
    }
    addTo(karta) {
      karta.opts.container.append(this.el);
      return this;
    }
  }
  class GeolocateControl {
    constructor(val) {
      this.val = val;
      this._on = {};
      (globalThis.__opsPlatskontroller ??= []).push(this);
    }
    on(ev, fn) {
      this._on[ev] = fn;
      return this;
    }
  }
  class NavigationControl {
    constructor(val) {
      this.val = val;
    }
  }
  return { Map, Popup, NavigationControl, GeolocateControl, setWorkerUrl: vi.fn(), getWorkerUrl: () => "" };
});

/**
 * Kartan, när den finns. ⛔ Regionen "Karta" ritas innan effekten har skapat kartan, så den syns före `new Map`. Ett prov som läste `__opsKartor` direkt efter regionen
 * föll i CI under last (ops-framework PR 615, 2026-11-17: "Cannot read properties of undefined (reading 'opts')") och gick igenom lokalt. Provets villkor är kartan, inte regionen.
 */
const kartan = () =>
  waitFor(() => {
    const k = globalThis.__opsKartor.at(-1);
    expect(k).toBeTruthy();
    return k;
  });

function sattFarger() {
  for (const [namn, varde] of Object.entries(FALGER)) document.documentElement.style.setProperty(namn, varde);
}

beforeEach(() => {
  globalThis.__opsKartor = [];
  sattFarger();
});

afterEach(() => {
  cleanup();
  for (const namn of Object.keys(FALGER)) document.documentElement.style.removeProperty(namn);
});

describe("OpsKarta ritar exemplet", () => {
  it("visar en punkt, en linje och en yta, och ett tryck ger namn och beskrivning", async () => {
    const { OpsKarta } = await import("../components/OpsKarta.jsx");
    render(<OpsKarta data={exempelkarta} />);
    expect(await screen.findByRole("region", { name: "Karta" })).toBeTruthy();
    const karta = await kartan();
    expect(karta.opts.style.layers.map((l) => l.id)).toEqual(expect.arrayContaining(["objekt-linje", "objekt-yta"]));
    expect(karta.opts.attributionControl).toEqual({ compact: false });
    expect(karta.opts.cooperativeGestures).toBe(true);
    expect(karta.passning.ruta[0][1]).toBeCloseTo(28.4387);
    // (#1842) Punkten är ett märke i sidan, en knapp med platsens namn. Cirkellagret finns inte längre.
    await waitFor(() => expect(document.querySelectorAll("[data-karta-marke]").length).toBe(3));
    fireEvent.click(screen.getByRole("button", { name: "Blue Hole" }));
    expect(screen.getByText("Blue Hole", { selector: "[class*=font-karta-ort]" })).toBeTruthy();
    expect(screen.getByText(/^Dykplatsen norr om fyren\./).className).toContain("font-karta-etikett");
  });

  it("ett namn som ser ut som HTML ritas som text", async () => {
    const { OpsKarta } = await import("../components/OpsKarta.jsx");
    render(<OpsKarta data={{ type: "FeatureCollection", features: [{ type: "Feature", properties: { namn: "<img src=x>", beskrivning: "<img src=y>" }, geometry: { type: "Point", coordinates: [1, 2] } }] }} />);
    await screen.findByRole("region", { name: "Karta" });
    await kartan();
    // Både lappen vid nålen och popupen.
    expect(document.querySelector("[data-karta-lapp]")?.textContent).toBe("<img src=x>");
    fireEvent.click(screen.getByRole("button", { name: "<img src=x>" }));
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText("<img src=y>")).toBeTruthy();
  });

  it("byter färg när temat byter, utan att flytta kartan", async () => {
    const { OpsKarta } = await import("../components/OpsKarta.jsx");
    render(<OpsKarta data={exempelkarta} />);
    await screen.findByRole("region", { name: "Karta" });
    const karta = await kartan();
    const fore = karta.passning;
    karta.paints = [];
    document.documentElement.style.setProperty("--color-karta-papper", "#010101");
    document.documentElement.setAttribute("data-theme", "dark");
    await waitFor(() => expect(karta.paints.some((p) => p[0] === "bakgrund" && p[2] === blanda("#010101", FALGER["--color-karta-ockra"], 0.09))).toBe(true));
    expect(karta.passning).toBe(fore);
    document.documentElement.removeAttribute("data-theme");
  });

  it("engelska ord när språket är engelska", async () => {
    const { OpsKarta } = await import("../components/OpsKarta.jsx");
    render(<OpsSprakProvider sprak="en"><OpsKarta data={exempelkarta} /></OpsSprakProvider>);
    expect(await screen.findByRole("region", { name: "Map" })).toBeTruthy();
    // (0.263.0) Zoomen är ramverkets knappar, inte MapLibres, och bär ordboken.
    await kartan();
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeTruthy();
  });

  it("saknade färger sägs, och ingen karta skapas", async () => {
    for (const namn of Object.keys(FALGER)) document.documentElement.style.removeProperty(namn);
    const { OpsKarta } = await import("../components/OpsKarta.jsx");
    const fore = globalThis.__opsKartor.length;
    render(<OpsKarta data={exempelkarta} />);
    expect((await screen.findByRole("alert")).textContent).toBe("Kartans färger saknas i temat.");
    expect(globalThis.__opsKartor.length).toBe(fore);
  });
});

describe("utan WebGL", () => {
  // ⛔ CHATGPT:S GRANSKNING AV 587: `new Map` kastar synkront när webbläsaren inte ger någon WebGL-yta, och felet lämnade komponenten
  // som en krasch i React-effekten i stället för kartans egen felrad. Lyssnaren på "error" registreras först efter konstruktionen och når det aldrig.
  it("en karta som inte kan starta visar felraden i kartans ruta, och inget kastas", async () => {
    globalThis.__opsKartaUtanWebgl = true;
    try {
      const { OpsKarta } = await import("../components/OpsKarta.jsx");
      render(<OpsKarta data={exempelkarta} />);
      const fel = await screen.findByRole("alert");
      expect(fel.textContent).toBe("Kartan gick inte att hämta. Kontrollera nätet och försök igen.");
      expect(document.querySelector("[data-karta-fel=lasfel]")).toBeTruthy();
    } finally {
      globalThis.__opsKartaUtanWebgl = false;
    }
  });
});

describe("en yta utan mått", () => {
  // ⛔ CLLP/LIFEHUB.APP#765, CP 2026-11-14: rutan hade höjd, men ytan MapLibre ritar i hade 0 px (MapLibres CSS gav den `position: relative`,
  // så `absolute inset-0` slutade gälla). MapLibre ritade ingenting och sade ingenting. jsdom mäter ingen CSS, så måtten sätts här för hand:
  // rutan 384 px hög, ytan 0. Höjden i en riktig webbläsare mäts i `check-skalyta`.
  it("en platt yta i en hög ruta säger det med en felrad, och tystnar inte", async () => {
    const hojd = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bredd = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get() { return this.hasAttribute("data-karta") ? 384 : 0; } });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get() { return this.hasAttribute("data-karta") || this.hasAttribute("data-karta-yta") ? 544 : 0; } });
    try {
      const { OpsKarta } = await import("../components/OpsKarta.jsx");
      render(<OpsKarta data={exempelkarta} />);
      const fel = await screen.findByRole("alert");
      expect(fel.textContent).toBe("Kartan gick inte att rita här. Ladda om sidan och försök igen.");
      expect(document.querySelector("[data-karta-fel=ytfel]")).toBeTruthy();
    } finally {
      if (hojd) Object.defineProperty(HTMLElement.prototype, "clientHeight", hojd);
      if (bredd) Object.defineProperty(HTMLElement.prototype, "clientWidth", bredd);
    }
  });

  it("en yta med samma mått som rutan ger ingen felrad", async () => {
    const hojd = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get() { return this.hasAttribute("data-karta") || this.hasAttribute("data-karta-yta") ? 384 : 0; } });
    const bredd = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get() { return this.hasAttribute("data-karta") || this.hasAttribute("data-karta-yta") ? 544 : 0; } });
    try {
      const { OpsKarta } = await import("../components/OpsKarta.jsx");
      render(<OpsKarta data={exempelkarta} />);
      await screen.findByRole("region", { name: "Karta" });
      await waitFor(() => expect(globalThis.__opsKartor.at(-1)?.passning).toBeTruthy());
      expect(screen.queryByRole("alert")).toBeNull();
      expect(document.querySelector("[data-karta]").getAttribute("data-karta-fel")).toBeNull();
    } finally {
      if (hojd) Object.defineProperty(HTMLElement.prototype, "clientHeight", hojd);
      if (bredd) Object.defineProperty(HTMLElement.prototype, "clientWidth", bredd);
    }
  });
});

describe("tomt och trasigt är svar", () => {
  it("en tom samling säger det, och en trasig fil säger att den inte går att läsa", async () => {
    const { OpsKarta } = await import("../components/OpsKarta.jsx");
    const { rerender } = render(<OpsKarta data={{ type: "FeatureCollection", features: [] }} />);
    expect(screen.getByRole("status").textContent).toBe("Kartan har inget att visa.");
    rerender(<OpsKarta data="{" />);
    expect(screen.getByRole("alert").textContent).toBe("Kartfilen går inte att läsa.");
  });

  it("utan data kastas det", async () => {
    const { OpsKarta } = await import("../components/OpsKarta.jsx");
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(() => render(<OpsKarta />)).toThrow(/kräver data/);
    } finally {
      tyst.mockRestore();
    }
  });
});
