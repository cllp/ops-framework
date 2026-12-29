/**
 * MapLibre utan WebGL, för proven av kartans vy (cllp/lifehub.app#1842). `vi.mock("maplibre-gl", async () => (await import("./hjalp/kartmock.js")).maplibre())`.
 *
 * En grad är hundra pixlar från kartans mitt (`globalThis.__kartmitt`), så att ett prov kan räkna ut var en plats ligger. Varje karta ligger i `globalThis.__kartor`.
 */
export function maplibre() {
  class Map {
    constructor(opts) {
      this.opts = opts;
      this._on = {};
      this.kallor = {};
      this.lager = new Set(opts.style.layers.map((l) => l.id));
      this.synlighet = {};
      this.filter = {};
      this.passningar = [];
      this.flyttar = [];
      this.data = {};
      this.traff = [];
      this.lagda = {};
      this.malat = {};
      this.rutdata = [];
      this.bilder = {};
      this.lutning = 0;
      this.riktning = 0;
      this.mitt = { lng: 18.5, lat: 57.5 };
      this.zoom = 8;
      this.hem = document.createElement("div");
      opts.container.append(this.hem);
      globalThis.__kartor.push(this);
    }
    on(ev, fn) {
      (this._on[ev] ??= []).push(fn);
      if (ev === "load") queueMicrotask(() => {
        this.klar = true;
        fn();
      });
      return this;
    }
    off(ev, fn) {
      this._on[ev] = (this._on[ev] ?? []).filter((f) => f !== fn);
    }
    sand(ev, e) {
      for (const f of this._on[ev] ?? []) f(e);
    }
    addControl() {}
    getCanvasContainer() {
      return this.hem;
    }
    getContainer() {
      return this.opts.container;
    }
    project([lng, lat]) {
      const [x, y] = globalThis.__kartmitt ?? [18, 57];
      return { x: (lng - x) * 100, y: (y - lat) * 100 };
    }
    getZoom() {
      return this.zoom;
    }
    getSource(id) {
      if (id in this.opts.style.sources || id in this.kallor) return { setData: (d) => { this.data[id] = d; } };
      return undefined;
    }
    addSource(id, k) {
      this.kallor[id] = k;
    }
    removeSource(id) {
      delete this.kallor[id];
    }
    getLayer(id) {
      return this.lager.has(id) ? { id } : undefined;
    }
    addLayer(l, fore) {
      this.lager.add(l.id);
      this.lagda[l.id] = { ...l, fore };
    }
    removeLayer(id) {
      this.lager.delete(id);
    }
    setLayoutProperty(id, _, v) {
      this.synlighet[id] = v;
    }
    getLayoutProperty(id) {
      return this.synlighet[id];
    }
    setFilter(id, f) {
      this.filter[id] = f;
    }
    setPaintProperty(id, n, v) {
      this.malat[`${id} ${n}`] = v;
    }
    queryRenderedFeatures(_, val) {
      return this.traff.filter((f) => val.layers.includes(f.layer.id));
    }
    isStyleLoaded() {
      return Boolean(this.klar);
    }
    fitBounds(ruta, val) {
      this.passningar.push({ ruta, val });
    }
    jumpTo(val) {
      this.passningar.push(val);
    }
    easeTo(val) {
      this.flyttar.push(val);
      if (val.pitch !== undefined) this.lutning = val.pitch;
      if (val.bearing !== undefined) this.riktning = val.bearing;
    }
    flyTo(val) {
      this.flyttar.push({ flyg: true, ...val });
    }
    stop() {
      this.stoppad = (this.stoppad ?? 0) + 1;
    }
    getPitch() {
      return this.lutning;
    }
    getBearing() {
      return this.riktning;
    }
    getCenter() {
      return this.mitt;
    }
    getBounds() {
      return { getWest: () => 17, getSouth: () => 56, getEast: () => 20, getNorth: () => 59, contains: ([x, y]) => x > 17 && x < 20 && y > 56 && y < 59 };
    }
    unproject([x, y]) {
      const [a, b] = globalThis.__kartmitt ?? [18, 57];
      return { lng: a + x / 100, lat: b - y / 100 };
    }
    querySourceFeatures(_, val) {
      return this.rutdata.filter((f) => f.sourceLayer === val.sourceLayer && (!f.klass || JSON.stringify(val.filter).includes(`"${f.klass}"`)));
    }
    isMoving() {
      return false;
    }
    hasImage(id) {
      return id in this.bilder;
    }
    addImage(id, bild) {
      this.bilder[id] = bild;
    }
    updateImage(id, bild) {
      this.bilder[id] = bild;
    }
    setTerrain(v) {
      this.terrang = v;
    }
    setSky(v) {
      this.himmel = v;
    }
    setLight(v) {
      this.ljus = v;
    }
    setMaxPitch(v) {
      this.hogst = v;
    }
    resize() {}
    remove() {
      this.hem.remove();
    }
  }
  class Popup {
    constructor(opts) {
      this.opts = opts;
    }
    on(_, fn) {
      this.stangd = fn;
      return this;
    }
    remove() {
      this.el?.remove();
      this.stangd?.();
    }
    setLngLat() {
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
    on() {
      return this;
    }
    trigger() {}
  }
  return { Map, Popup, GeolocateControl, setWorkerUrl() {}, getWorkerUrl: () => "" };
}

/** Kartans färger i temat, som vyn läser ur dokumentet. */
const FARGER = { papper: "#faf7f1", creme: "#f3eee4", vatten: "#d9e4e7", linje: "#cfc6b6", lera: "#8a8073", text: "#2e2a24", salvia: "#4e7558", ockra: "#bf9522", terrakotta: "#c0683a", djuphav: "#1c4e63", oliv: "#8a9454" };

export function startaKartmock({ dator = true } = {}) {
  globalThis.__kartor = [];
  globalThis.__kartmitt = [18, 57];
  const rot = document.documentElement.style;
  for (const [n, v] of Object.entries(FARGER)) rot.setProperty(`--color-karta-${n}`, v);
  rot.setProperty("--color-accent", "#4e7558");
  rot.setProperty("--font-karta-ort", "Georgia, serif");
  rot.setProperty("--font-karta-etikett", "sans-serif");
  window.matchMedia = /** @type {any} */ ((q) => ({ matches: dator && q.includes("768"), media: q, addEventListener() {}, removeEventListener() {} }));
  // jsdom har ingen PointerEvent: utan den bär en pekarhändelse ingen koordinat.
  /** @type {any} */ (window).PointerEvent = class extends MouseEvent {
    constructor(typ, init = {}) {
      super(typ, init);
      this.pointerId = init.pointerId ?? 1;
    }
  };
}
