/**
 * Det som rör sig i vädret (cllp/lifehub.app#1842, steg 2): vinden som streck och regnet och snön som faller. Två dukar ovanpå kartan, under nålarna.
 *
 * ⛔ VINDEN BOR PÅ MARKEN, INTE PÅ SKÄRMEN. Varje streck har sin plats i kartans kvadrat, så att det följer med när kartan flyttas, vrids och lutas.
 * ⛔ HINNER SKÄRMEN INTE MED BLIR STRECKEN OCH DROPPARNA FÄRRE. Kartan ska aldrig bli seg av vädret.
 * ⛔ DEN SOM BETT OM MINDRE RÖRELSE FÅR EN STILLA BILD AV VINDEN, och ingen nederbörd.
 */

import { rgb } from "../lib/karta.js";
import { kameran, tillSkarm } from "../lib/kartkamera.js";
import { klamp, mjuk, VINDGRANS } from "../lib/kartvader.js";

const SVANS = 20;

/** Duken i samma storlek som kartan. @param {HTMLCanvasElement} duk @param {any} karta @param {number} tathet */
function matt(duk, karta, tathet) {
  const yta = karta.getContainer();
  const w = yta.clientWidth;
  const h = yta.clientHeight;
  duk.width = Math.round(w * tathet);
  duk.height = Math.round(h * tathet);
  return { w, h };
}

/**
 * @param {HTMLCanvasElement} duk @param {any} karta
 * @param {() => { falt: import("../lib/kartvader.js").Vindfalt | null, farger: string[], mork: boolean, lugn: boolean, nyckel: number }} las Läget just nu.
 * @returns {() => void} Stänger av.
 */
export function startaVind(duk, karta, las) {
  const g = duk.getContext("2d");
  if (!g) return () => {};
  let w = 0;
  let h = 0;
  let tathet = 1;
  let N = 0;
  let vikt = 1;
  let huvud = 0;
  let PX = new Float64Array(0);
  let PY = PX;
  let SX = new Float32Array(0);
  let SY = SX;
  let FS = PX;
  let LIV = SX;
  let KL = new Uint8Array(0);
  /** @type {import("../lib/kartkamera.js").Kamera | null} */
  let k = null;
  const mata = () => {
    const smal = karta.getContainer().clientWidth < 768;
    tathet = Math.min(globalThis.devicePixelRatio || 1, smal ? 2 : 1.5);
    ({ w, h } = matt(duk, karta, tathet));
    const n = Math.round(klamp((w * h) / (smal ? 540 : 720), 300, 2200) * vikt);
    if (n === N) return;
    N = n;
    PX = new Float64Array(N * SVANS);
    PY = new Float64Array(N * SVANS);
    SX = new Float32Array(N * SVANS);
    SY = new Float32Array(N * SVANS);
    FS = new Float64Array(N);
    LIV = new Float32Array(N).fill(-1);
    KL = new Uint8Array(N);
  };
  /** Ett nytt streck, jämnt fördelat över skärmen. @param {number} i @param {import("../lib/kartvader.js").Vindfalt} falt */
  const fro = (i, falt) => {
    const kam = /** @type {import("../lib/kartkamera.js").Kamera} */ (k);
    for (let forsok = 0; forsok < 4; forsok++) {
      const sx = Math.random() * w;
      const sy = Math.random() * h;
      const { Hi } = kam;
      const v = Hi[6] * sx + Hi[7] * sy + Hi[8];
      const X = (Hi[0] * sx + Hi[1] * sy + Hi[2]) / v;
      const Y = (Hi[3] * sx + Hi[4] * sy + Hi[5]) / v;
      const d = kam.H[6] * X + kam.H[7] * Y + 1;
      if (!(d > 0.02 && d < 9)) continue;
      const x = kam.cx + X / kam.S;
      const y = kam.cy + Y / kam.S;
      // ⛔ UTANFÖR DET KÄLLAN SVARAT FÖR TUNNAS VINDEN UT OCH TAR SLUT. Den hade annars sett ut som en prognos.
      const utanfor = Math.max(falt.x0 - x, x - falt.x1, falt.y1 - y, y - falt.y0, 0) / (falt.x1 - falt.x0);
      if (utanfor > 0 && Math.random() < utanfor * 2.8) continue;
      PX.fill(x, i * SVANS, (i + 1) * SVANS);
      PY.fill(y, i * SVANS, (i + 1) * SVANS);
      LIV[i] = 1 + Math.random() * 3.5;
      FS[i] = kam.S;
      return true;
    }
    LIV[i] = Math.random() * 0.3;
    return false;
  };
  /** @param {number} dt @param {boolean} nytt @param {import("../lib/kartvader.js").Vindfalt} falt */
  const steg = (dt, nytt, falt) => {
    const S = /** @type {import("../lib/kartkamera.js").Kamera} */ (k).S;
    const fart = (7.2 / S) * dt;
    const fran = huvud;
    if (nytt) huvud = (huvud + 1) % SVANS;
    for (let i = 0; i < N; i++) {
      LIV[i] -= dt;
      if (S < FS[i] * 0.72 || S > FS[i] * 2.2) LIV[i] = 0;
      if (LIV[i] <= 0 && !fro(i, falt)) continue;
      const o = i * SVANS;
      const x = PX[o + fran];
      const y = PY[o + fran];
      const p = falt.prov(x, y);
      const v = Math.hypot(p.u, p.v);
      const f = v > 0 ? (fart * (v + 1.5)) / v : 0;
      let kl = 0;
      while (kl < 5 && v >= VINDGRANS[kl]) kl++;
      KL[i] = kl;
      PX[o + huvud] = x + p.u * f;
      PY[o + huvud] = y - p.v * f;
    }
  };
  const rita = () => {
    g.setTransform(tathet, 0, 0, tathet, 0, 0);
    g.clearRect(0, 0, w, h);
    const { falt, farger, mork } = las();
    if (!falt || !k) return;
    const [a, b, c, d, e, f, i6, i7] = k.H;
    // Nära marken blir strecken färre och svagare, så att gatorna går att läsa.
    const nara = mjuk(12.5, 15.5, karta.getZoom());
    const antal = Math.round(N * (1 - 0.55 * nara));
    for (let i = 0; i < antal; i++) {
      let ute = true;
      for (let j = 0; j < SVANS; j++) {
        const o = i * SVANS + j;
        const X = (PX[o] - k.cx) * k.S;
        const Y = (PY[o] - k.cy) * k.S;
        const v = i6 * X + i7 * Y + 1;
        if (v < 0.02 || v > 11) {
          SX[o] = NaN;
          continue;
        }
        const x = (SX[o] = (a * X + b * Y + c) / v);
        const y = (SY[o] = (d * X + e * Y + f) / v);
        if (x > -60 && x < w + 60 && y > -60 && y < h + 60) ute = false;
      }
      if (ute && LIV[i] > 0.02) LIV[i] = Math.random() * 0.02;
    }
    for (let s = 1; s < SVANS; s++) {
      const p = (huvud + s) % SVANS;
      const q = (huvud + s + 1) % SVANS;
      const al = (s / (SVANS - 1)) ** 1.5;
      for (let kl = 0; kl < 6; kl++) {
        let n = 0;
        g.beginPath();
        for (let i = 0; i < antal; i++) {
          if (KL[i] !== kl) continue;
          const x = SX[i * SVANS + p];
          const x2 = SX[i * SVANS + q];
          if (Number.isNaN(x) || Number.isNaN(x2)) continue;
          g.moveTo(x, SY[i * SVANS + p]);
          g.lineTo(x2, SY[i * SVANS + q]);
          n++;
        }
        if (!n) continue;
        g.globalAlpha = al * 0.85 * (1 - 0.5 * nara);
        g.lineWidth = (0.7 + 1.25 * al) * (mork ? 1 : 1.15);
        g.strokeStyle = farger[kl];
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  };
  mata();
  const omMatt = () => {
    mata();
    stilla = "";
  };
  const vidRitning = () => {
    k = kameran(karta);
    if (karta.isMoving() && !las().lugn) rita();
  };
  karta.on("resize", omMatt);
  karta.on("render", vidRitning);
  k = kameran(karta);
  let ram = 0;
  let t0 = performance.now();
  let spar = 0;
  let snitt = 6;
  let bilder = 0;
  let stilla = "";
  const loop = (/** @type {number} */ t) => {
    ram = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - t0) / 1000);
    t0 = t;
    const { falt, lugn, nyckel } = las();
    if (document.hidden || !falt || !k) return;
    if (lugn) {
      const nu = [k.cx, k.cy, k.S, ...k.H.slice(0, 2), nyckel].join();
      if (nu === stilla) return;
      stilla = nu;
      for (let i = 0; i < N; i++) if (fro(i, falt)) LIV[i] = 99;
      for (let j = 0; j < SVANS; j++) steg(0.05, true, falt);
      rita();
      return;
    }
    const a = performance.now();
    spar += dt;
    const nytt = spar > 0.05;
    if (nytt) spar = 0;
    steg(dt, nytt, falt);
    if (!karta.isMoving()) rita();
    snitt = snitt * 0.97 + (performance.now() - a) * 0.03;
    if (++bilder > 90 && snitt > 9 && vikt > 0.4) {
      bilder = 0;
      vikt *= 0.8;
      snitt = 6;
      mata();
    }
  };
  ram = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(ram);
    karta.off("resize", omMatt);
    karta.off("render", vidRitning);
  };
}

const DROPPAR = 360;

/**
 * Regn som streck och snö som flingor. Ritas bara när det faller något.
 *
 * @param {HTMLCanvasElement} duk @param {any} karta
 * @param {() => { regn: number, sno: number, u: number, v: number, farger: Record<string, string>, mork: boolean }} las
 * @returns {() => void}
 */
export function startaNederbord(duk, karta, las) {
  const g = duk.getContext("2d");
  if (!g) return () => {};
  let { w, h } = matt(duk, karta, 1);
  const omMatt = () => {
    ({ w, h } = matt(duk, karta, 1));
  };
  karta.on("resize", omMatt);
  const X = Float32Array.from({ length: DROPPAR }, Math.random);
  const Y = Float32Array.from({ length: DROPPAR }, Math.random);
  const D = Float32Array.from({ length: DROPPAR }, () => 0.45 + Math.random() * 0.55);
  let flinga = /** @type {HTMLCanvasElement | null} */ (null);
  let flingfarg = "";
  /** Flingan är kartans papper med en mjuk kant i havets djup, så att den syns på både land och snö. @param {Record<string, string>} f */
  const flingan = (f) => {
    if (flinga && flingfarg === f.papper) return flinga;
    flingfarg = f.papper;
    flinga = document.createElement("canvas");
    flinga.width = flinga.height = 16;
    const m = flinga.getContext("2d");
    const r = m?.createRadialGradient(8, 8, 0, 8, 8, 8);
    if (!m || !r) return flinga;
    const [a, b] = [f.papper, f.djuphav].map((c) => (rgb(c) ?? [200, 200, 200]).join(" "));
    r.addColorStop(0, `rgb(${a})`);
    r.addColorStop(0.45, `rgb(${a} / 95%)`);
    r.addColorStop(0.62, `rgb(${b} / 38%)`);
    r.addColorStop(1, `rgb(${b} / 0%)`);
    m.fillStyle = r;
    m.fillRect(0, 0, 16, 16);
    return flinga;
  };
  let ram = 0;
  let t0 = 0;
  let snitt = 2;
  let andel = 1;
  let tom = true;
  const rita = (/** @type {number} */ t) => {
    ram = requestAnimationFrame(rita);
    const a = performance.now();
    const dt = Math.min(0.05, (t - t0) / 1000 || 0.016);
    t0 = t;
    const { regn, sno, u, v, farger: f, mork } = las();
    if (document.hidden || regn + sno < 0.02) {
      if (!tom) g.clearRect(0, 0, w, h);
      tom = true;
      return;
    }
    g.clearRect(0, 0, w, h);
    tom = false;
    const br = (karta.getBearing() * Math.PI) / 180;
    const sida = u * Math.cos(br) - v * Math.sin(br);
    const yta = klamp((w * h) / 1e6, 0.35, 1.3) * andel;
    const nr = Math.min(DROPPAR, Math.round(DROPPAR * 0.75 * regn * yta));
    if (nr) {
      const lut = klamp(sida * 0.035, -0.6, 0.6);
      g.beginPath();
      for (let i = 0; i < nr; i++) {
        const langd = (13 + 16 * regn) * D[i];
        const fall = (900 + 500 * D[i]) * dt;
        Y[i] += fall / h;
        X[i] += (fall * lut) / w;
        if (Y[i] > 1.05) {
          Y[i] = -0.05;
          X[i] = Math.random() * 1.4 - 0.2;
        }
        g.moveTo(X[i] * w, Y[i] * h);
        g.lineTo(X[i] * w - langd * lut, Y[i] * h - langd);
      }
      g.lineWidth = 1.2;
      g.strokeStyle = `rgb(${(rgb(mork ? f.vatten : f.djuphav) ?? [60, 90, 110]).join(" ")} / 45%)`;
      g.stroke();
    }
    const ns = Math.min(DROPPAR - nr, Math.round(DROPPAR * 0.8 * sno * yta));
    const bild = ns ? flingan(f) : null;
    for (let j = 0; bild && j < ns; j++) {
      const i = DROPPAR - 1 - j;
      Y[i] += ((46 + 60 * D[i]) * dt) / h;
      X[i] += ((sida * 5 * D[i] + Math.sin(t / 900 + i) * 14) * dt) / w;
      if (Y[i] > 1.03) {
        Y[i] = -0.03;
        X[i] = Math.random() * 1.2 - 0.1;
      }
      if (X[i] > 1.1) X[i] -= 1.2;
      else if (X[i] < -0.1) X[i] += 1.2;
      const s = 4 + 8 * D[i] * D[i];
      g.drawImage(bild, X[i] * w - s / 2, Y[i] * h - s / 2, s, s);
    }
    snitt = snitt * 0.95 + (performance.now() - a) * 0.05;
    if (snitt > 4 && andel > 0.3) {
      andel *= 0.8;
      snitt = 2;
    }
  };
  ram = requestAnimationFrame(rita);
  return () => {
    cancelAnimationFrame(ram);
    karta.off("resize", omMatt);
  };
}
