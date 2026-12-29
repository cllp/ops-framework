/**
 * Marken till skärmen och tillbaka, i en räkning som vinden och märkena delar (cllp/lifehub.app#1842). Kartans `project` räknar en punkt i taget och går genom terrängen.
 * Vinden behöver tiotusentals punkter per bild, så här räknas kameran om till en matris en gång per bild.
 *
 * ⛔ UR KAMERANS EGNA TAL, INTE UR FYRA PROVPUNKTER. MapLibre 6 har ingen öppen väg till skärmen utan terräng, och fyra punkter på en bergssida ger en sned matris.
 */

const RAD = Math.PI / 180;
/** Longitud och latitud som kartans kvadrat, 0 till 1. @param {number} lon */
export const mercX = (lon) => (lon + 180) / 360;
/** @param {number} lat */
export const mercY = (lat) => (1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2;
/** @param {number} x */
export const lonAv = (x) => x * 360 - 180;
/** @param {number} y */
export const latAv = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / RAD;

/**
 * @typedef {{ S: number, cx: number, cy: number, H: number[], Hi: number[] }} Kamera `H` tar pixlar på marken räknade från kartans mitt till skärmen, `Hi` går tillbaka.
 */

/** @param {any} karta @returns {Kamera | null} */
export function kameran(karta) {
  const yta = karta?.getContainer?.();
  const hojd = yta?.clientHeight ?? 0;
  if (!hojd || !karta.getCenter) return null;
  const c = karta.getCenter();
  const mitt = karta.project([c.lng, c.lat]);
  const b = (karta.getBearing?.() ?? 0) * RAD;
  const p = (karta.getPitch?.() ?? 0) * RAD;
  const D = hojd / 2 / Math.tan(((karta.getVerticalFieldOfView?.() ?? 36.87) * RAD) / 2);
  const [cb, sb, cp, sp] = [Math.cos(b), Math.sin(b), Math.cos(p), Math.sin(p) / D];
  const g = sb * sp;
  const h = -cb * sp;
  const H = [cb + mitt.x * g, sb + mitt.x * h, mitt.x, -sb * cp + mitt.y * g, cb * cp + mitt.y * h, mitt.y, g, h, 1];
  const [a, d, e, f, i, j, k, l, o] = H;
  return {
    S: 512 * 2 ** karta.getZoom(),
    cx: mercX(c.lng),
    cy: mercY(c.lat),
    H,
    Hi: [i * o - j * l, e * l - d * o, d * j - e * i, j * k - f * o, a * o - e * k, e * f - a * j, f * l - i * k, d * k - a * l, a * i - d * f],
  };
}

/** Hur långt bort en punkt ligger, där 1 är kartans mitt. Under noll ligger den bakom kameran. @param {Kamera} k @param {[number, number]} lngLat */
export const djup = (k, lngLat) => k.H[6] * (mercX(lngLat[0]) - k.cx) * k.S + k.H[7] * (mercY(lngLat[1]) - k.cy) * k.S + 1;

/** @param {Kamera} k @param {number} x @param {number} y @returns {[number, number]} */
export function tillSkarm(k, x, y) {
  const X = (x - k.cx) * k.S;
  const Y = (y - k.cy) * k.S;
  const w = k.H[6] * X + k.H[7] * Y + 1;
  return [(k.H[0] * X + k.H[1] * Y + k.H[2]) / w, (k.H[3] * X + k.H[4] * Y + k.H[5]) / w];
}

/** Avståndet i km. @param {[number, number]} a @param {[number, number]} b */
export function avstand(a, b) {
  const dx = (b[0] - a[0]) * RAD * Math.cos(((a[1] + b[1]) / 2) * RAD);
  return Math.hypot(dx, (b[1] - a[1]) * RAD) * 6371;
}

/** Väderstrecket från `a` till `b`, 0 till 7 med norr som 0. @param {[number, number]} a @param {[number, number]} b */
export function vaderstreck(a, b) {
  const g = Math.atan2((b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * RAD), b[1] - a[1]) / RAD;
  return Math.round(((g + 360) % 360) / 45) % 8;
}
