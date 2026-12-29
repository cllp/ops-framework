/**
 * Kartan i 3D (cllp/lifehub.app#1842, steg 3): hus med fönster och tak, höjder och himmel. En egen lat bit, som hämtas första gången någon väljer 3D.
 *
 * Prövat i MapLibre 6.17.0 i en riktig webbläsare 2026-12-29: `setTerrain`, `setSky`, `setLight` och `fill-extrusion-pattern` fungerar som i version 5.
 *
 * ⛔ FÄRGERNA ÄR TEMATS. Väggar och tak blandas ur kartans palett. En beskrivning får ge en egen vägg- och takfärg (`utseende`), prövad som `#rrggbb` innan den kommer hit.
 */

import { blanda, rgb, terrangKalla } from "./karta.js";
import { klamp, ljuset, mjuk } from "./kartvader.js";

const HOJD = "hojd-3d";
const HUS = ["hus-3d", "tak-3d"];
export const LUTNING = 58;
export const HOGST_LUTNING = 72;

/** Samma slumptal varje gång, så att husen ser likadana ut varje gång de ritas. @param {number} s */
const slump = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

const FONSTER = /* @__PURE__ */ (() => {
  const r = slump(7);
  return Array.from({ length: 128 }, (_, i) => ({ x: i % 16, y: i >> 4, tand: r(), ton: r() }));
})();

/** @param {number} b @param {number} h */
function duk(b, h) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}

/** Fasaden: rader av fönster, mörka om dagen, och en del av dem tända på natten. @param {string} vagg @param {Record<string, string>} f @param {number} natt */
function fasad(vagg, f, natt) {
  const g = duk(256, 128);
  if (!g) return null;
  g.fillStyle = vagg;
  g.fillRect(0, 0, 256, 128);
  for (const w of FONSTER) {
    g.fillStyle = blanda(vagg, f.text, 0.4);
    g.fillRect(w.x * 16 + 5, w.y * 16 + 5, 6, 7);
    const ljus = w.tand < 0.46 ? mjuk(w.tand * 0.7, w.tand * 0.7 + 0.3, natt) : 0;
    if (!ljus) continue;
    g.globalAlpha = ljus;
    g.fillStyle = blanda(f.ockra, f.papper, 0.3 + w.ton * 0.4);
    g.fillRect(w.x * 16 + 4, w.y * 16 + 4, 8, 9);
    g.globalAlpha = 1;
  }
  return g.getImageData(0, 0, 256, 128);
}

/** Taken skiftar i ton från hus till hus, i mjuka fläckar. @type {Float32Array | null} */
let flackar = null;
function takflackar() {
  if (flackar) return flackar;
  const r = slump(91);
  const n = 13;
  const a = Array.from({ length: n * n }, () => 0.84 + r() * 0.32);
  const ut = new Float32Array(256 * 256);
  const s = (/** @type {number} */ v) => v * v * (3 - 2 * v);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const X = (x / 256) * n;
    const Y = (y / 256) * n;
    const i = X | 0;
    const j = Y | 0;
    const k = (/** @type {number} */ p, /** @type {number} */ q) => a[(q % n) * n + (p % n)];
    const u = s(X - i);
    const v = s(Y - j);
    ut[y * 256 + x] = (k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v;
  }
  return (flackar = ut);
}
/** @param {string} tak */
function takbild(tak) {
  const c = rgb(tak) ?? [180, 140, 120];
  const f = takflackar();
  const d = new Uint8ClampedArray(256 * 256 * 4);
  for (let i = 0; i < f.length; i++) d.set([c[0] * f[i], c[1] * f[i], c[2] * f[i], 255], i * 4);
  return { width: 256, height: 256, data: d };
}

/**
 * @typedef {{ farger: Record<string, string>, ljus?: ReturnType<typeof ljuset>, solvinkel?: { hojd: number, rikt: number }, tak?: string, vagg?: string }} Utseende3d
 */

/** Målar hus, himmel och ljus. Körs igen när temat eller klockan ändras. @param {any} karta @param {Utseende3d} u */
export function mala3d(karta, { farger: f, ljus = ljuset(f, 40), solvinkel = { hojd: 40, rikt: 335 }, tak, vagg }) {
  const morker = (/** @type {string} */ c) => blanda(c, ljus.farger.papper, ljus.natt * 0.72);
  const bilder = { "fasad-3d": fasad(morker(vagg ?? blanda(f.creme, f.lera, 0.12)), f, ljus.natt), "tak-3d": takbild(morker(tak ?? blanda(f.creme, f.terrakotta, 0.5))) };
  for (const [id, bild] of Object.entries(bilder)) {
    if (!bild) continue;
    if (karta.hasImage(id)) karta.updateImage(id, bild);
    else karta.addImage(id, bild, id === "fasad-3d" ? { pixelRatio: 2 } : undefined);
  }
  karta.setLight({ anchor: "map", position: [1.3, solvinkel.rikt, klamp(90 - solvinkel.hojd, 28, 72)], color: ljus.sol, intensity: ljus.styrka });
  karta.setSky({ "sky-color": ljus.himmel, "horizon-color": ljus.horisont, "fog-color": blanda(ljus.horisont, ljus.farger.papper, 0.5), "sky-horizon-blend": 0.75, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.6, "atmosphere-blend": 0 });
}

/**
 * Lägger till höjderna och husen och lutar kartan. Samma plats står kvar i mitten.
 * @param {any} karta @param {Utseende3d} u @param {{ reserv: boolean, fore?: string, lutning?: number, riktning?: number, ms: number }} val
 */
export function pa3d(karta, u, { reserv, fore, lutning = LUTNING, riktning, ms }) {
  karta.setMaxPitch(HOGST_LUTNING);
  mala3d(karta, u);
  if (!karta.getSource(HOJD)) karta.addSource(HOJD, terrangKalla(reserv));
  karta.setTerrain({ source: HOJD, exaggeration: 1.3 });
  const hojd = ["coalesce", ["get", "render_height"], 4];
  const bas = { type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 13.5 };
  const tona = { duration: ms };
  if (!karta.getLayer(HUS[0])) {
    karta.addLayer({ id: HUS[0], ...bas, paint: { "fill-extrusion-pattern": "fasad-3d", "fill-extrusion-height": hojd, "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0], "fill-extrusion-opacity": ms ? 0 : 1, "fill-extrusion-opacity-transition": tona } }, fore);
    karta.addLayer({ id: HUS[1], ...bas, paint: { "fill-extrusion-pattern": "tak-3d", "fill-extrusion-height": ["+", hojd, 0.5], "fill-extrusion-base": hojd, "fill-extrusion-vertical-gradient": false, "fill-extrusion-opacity": ms ? 0 : 1, "fill-extrusion-opacity-transition": tona } }, fore);
  }
  if (ms) for (const id of HUS) if (karta.getLayer(id)) karta.setPaintProperty(id, "fill-extrusion-opacity", 1);
  karta.easeTo({ pitch: lutning, ...(riktning === undefined ? {} : { bearing: riktning }), duration: ms });
}

/** Husen av och på medan kartan är i 3D. @param {any} karta @param {boolean} pa */
export function visaHus(karta, pa) {
  for (const id of HUS) if (karta.getLayer(id)) karta.setLayoutProperty(id, "visibility", pa ? "visible" : "none");
}

/** Tar bort allt igen. Höjderna och husen kostar kraft också när de inte syns. @param {any} karta @param {number} ms @returns {() => void} Avbryter städningen, om 3D väljs igen innan den är klar. */
export function av3d(karta, ms) {
  for (const id of HUS) if (karta.getLayer(id)) karta.setPaintProperty(id, "fill-extrusion-opacity", 0);
  karta.easeTo({ pitch: 0, duration: ms });
  const stada = () => {
    karta.setTerrain(null);
    karta.setSky(undefined);
    for (const id of HUS) if (karta.getLayer(id)) karta.removeLayer(id);
    if (karta.getSource(HOJD)) karta.removeSource(HOJD);
    karta.setMaxPitch(0);
  };
  if (!ms) {
    stada();
    return () => {};
  }
  const klocka = setTimeout(stada, ms + 60);
  return () => clearTimeout(klocka);
}
