/**
 * Kartans väder, räknat (cllp/lifehub.app#1842, steg 2): solens höjd, ljuset på kartan, vad en prognos betyder och vinden mellan mätpunkterna. Ingen hämtning och ingen DOM.
 * Källan står i `data/kartvader.js` och det som ritas i `KartaVader.jsx`.
 */

import { blanda, rgb } from "./karta.js";
import { avstand, latAv, lonAv, mercX, mercY } from "./kartkamera.js";

/** @typedef {import("../data/kartvader.js").Prognossteg} Prognossteg */
const RAD = Math.PI / 180;
/** @param {number} v @param {number} a @param {number} b */
export const klamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Mjuk övergång från 0 vid `a` till 1 vid `b`. @param {number} a @param {number} b @param {number} x */
export const mjuk = (a, b, x) => {
  const t = klamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Solens höjd över horisonten och riktning, i grader. @param {number} ms @param {[number, number]} lngLat */
export function solen(ms, [lon, lat]) {
  const d = ms / 864e5 - 10957.5;
  const M = RAD * (357.5291 + 0.98560028 * d);
  const L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M) + 102.9372 + 180);
  const e = RAD * 23.4397;
  const dek = Math.asin(Math.sin(L) * Math.sin(e));
  const ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
  const H = RAD * (280.16 + 360.9856235 * d + lon) - ra;
  const f = lat * RAD;
  return {
    hojd: Math.asin(Math.sin(f) * Math.sin(dek) + Math.cos(f) * Math.cos(dek) * Math.cos(H)) / RAD,
    rikt: (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(dek) * Math.cos(f)) / RAD + 540) % 360,
  };
}

/** En färg mörkare, med samma ton. @param {string} f @param {number} k */
const dampa = (f, k) => {
  const c = rgb(f);
  return c ? `#${c.map((v) => Math.round(v * k).toString(16).padStart(2, "0")).join("")}` : f;
};

/**
 * Kartans färger när solen står på en viss höjd.
 *
 * ⛔ SAMMA PENSLAR, ANNAN PALETT. Ljuset byter temats kartfärger mot blandningar av dem själva, och `basPensel` målar kartan som vanligt. Ingen egen färg och ingen
 * egen stil för natten: byts en token byts också kvällen. Dagen är exakt temats färger, så att vädret inte ändrar en karta mitt på dagen.
 *
 * @param {Record<string, string>} f Temats kartfärger (`lasKartFarger`).
 * @param {number} hojd Solens höjd i grader.
 * @returns {{ farger: Record<string, string>, natt: number, sol: string, styrka: number, himmel: string, horisont: string }}
 */
export function ljuset(f, hojd) {
  const dag = { ...f, sol: blanda(f.papper, f.ockra, 0.08), himmel: blanda(f.vatten, f.djuphav, 0.18), horisont: f.papper, natt: 0, styrka: 0.32 };
  const kvall = {
    ...dag,
    papper: blanda(blanda(f.papper, f.ockra, 0.2), f.terrakotta, 0.12),
    creme: blanda(f.creme, f.terrakotta, 0.16),
    vatten: blanda(blanda(f.vatten, f.djuphav, 0.26), f.terrakotta, 0.1),
    linje: blanda(blanda(f.linje, f.papper, 0.35), f.ockra, 0.2),
    lera: blanda(f.lera, f.terrakotta, 0.25),
    sol: blanda(f.papper, f.terrakotta, 0.5),
    himmel: blanda(f.vatten, f.djuphav, 0.5),
    horisont: blanda(f.papper, f.terrakotta, 0.4),
    natt: 0.12,
    styrka: 0.5,
  };
  const skymning = {
    ...dag,
    papper: blanda(blanda(f.djuphav, f.text, 0.5), f.lera, 0.3),
    creme: blanda(f.djuphav, f.lera, 0.5),
    vatten: blanda(dampa(f.djuphav, 0.72), f.terrakotta, 0.08),
    linje: blanda(f.djuphav, f.lera, 0.75),
    lera: blanda(f.lera, f.terrakotta, 0.3),
    oliv: blanda(f.oliv, f.djuphav, 0.4),
    ockra: blanda(f.ockra, f.djuphav, 0.4),
    djuphav: blanda(f.vatten, f.djuphav, 0.3),
    text: f.papper,
    sol: blanda(f.papper, f.terrakotta, 0.45),
    himmel: dampa(f.djuphav, 0.6),
    horisont: blanda(f.djuphav, f.terrakotta, 0.5),
    natt: 0.75,
    styrka: 0.28,
  };
  const natt = {
    ...skymning,
    papper: blanda(dampa(f.djuphav, 0.9), f.lera, 0.22),
    creme: blanda(dampa(f.djuphav, 0.95), f.lera, 0.36),
    vatten: dampa(f.djuphav, 0.5),
    linje: blanda(dampa(f.djuphav, 0.8), f.lera, 0.5),
    lera: blanda(f.djuphav, f.lera, 0.4),
    oliv: dampa(blanda(f.oliv, f.djuphav, 0.5), 0.7),
    ockra: dampa(f.djuphav, 0.5),
    sol: f.vatten,
    himmel: dampa(f.djuphav, 0.42),
    horisont: dampa(f.djuphav, 0.5),
    natt: 1,
    styrka: 0.22,
  };
  const steg = /** @type {[number, any][]} */ ([[-12, natt], [-5, skymning], [1, kvall], [9, dag]]);
  let i = 0;
  while (i < steg.length - 2 && hojd > steg[i + 1][0]) i++;
  const [ha, a] = steg[i];
  const [hb, b] = steg[i + 1];
  const t = mjuk(ha, hb, hojd);
  /** @type {any} */
  const ut = {};
  for (const k in a) {
    if (typeof a[k] === "number") ut[k] = a[k] + (b[k] - a[k]) * t;
    // Texten byter färg i ett steg. På vägen mellan ljust och mörkt hade den varit oläslig.
    else ut[k] = k === "text" || k === "djuphav" || !rgb(a[k]) ? (t < 0.5 ? a : b)[k] : blanda(a[k], b[k], t);
  }
  const { natt: n, sol, styrka, himmel, horisont, ...farger } = ut;
  return { farger, natt: n, sol, styrka, himmel, horisont };
}

/** Om en karta i de här färgerna är mörk. @param {Record<string, string>} farger */
export const arMork = (farger) => (rgb(farger.papper)?.[1] ?? 255) < 128;

/** Prognosen vid en tidpunkt, räknad mellan de två timmar den ligger mellan. @param {Prognossteg[]} serie @param {number} t @returns {Prognossteg} */
export function vidTid(serie, t) {
  let i = 0;
  while (i < serie.length - 2 && serie[i + 1].t <= t) i++;
  const a = serie[i];
  const b = serie[i + 1] ?? a;
  const k = a === b ? 0 : klamp((t - a.t) / (b.t - a.t), 0, 1);
  const m = (/** @type {"u" | "v" | "c" | "mm" | "sikt"} */ n) => a[n] + (b[n] - a[n]) * k;
  return { t, u: m("u"), v: m("v"), c: m("c"), mm: m("mm"), sikt: m("sikt"), kod: (k < 0.5 ? a : b).kod };
}

/**
 * Vad prognosen betyder på kartan: hur mycket regn, snö och dimma, 0 till 1.
 * SMHI:s vädersymboler: 7 dimma, 8 till 11 och 18 till 21 regn, 12 till 14 och 22 till 24 snöblandat, 15 till 17 och 25 till 27 snö.
 * @param {Prognossteg} p
 */
export function tolka(p) {
  const k = p.kod;
  const sno = (k >= 15 && k <= 17) || (k >= 25 && k <= 27);
  const bland = (k >= 12 && k <= 14) || (k >= 22 && k <= 24);
  const regn = (k >= 8 && k <= 11) || (k >= 18 && k <= 21);
  const har = ((sno || bland || regn) && p.mm > 0.03) || p.mm > 0.2;
  const kallt = sno || (!regn && !bland && p.c < 0.3);
  const styrka = har ? klamp(0.22 + p.mm / (kallt ? 2.2 : 4), 0, 1) : 0;
  return {
    regn: bland ? styrka * 0.6 : kallt ? 0 : styrka,
    sno: bland ? styrka * 0.5 : kallt ? styrka : 0,
    grad: har ? (p.mm < 0.5 ? 1 : p.mm < (kallt ? 1.5 : 4) ? 2 : 3) : 0,
    bland,
    dimma: Math.max(k === 7 ? 0.75 : 0, Number.isFinite(p.sikt) ? 1 - mjuk(0.3, 4, p.sikt) : 0),
  };
}

/** "Lätt snöfall, dimma". @param {ReturnType<typeof tolka>} v @param {Record<string, string>} texter @param {boolean} senare */
export function vadertext(v, texter, senare) {
  /** @type {string[]} */
  const ut = [];
  if (v.grad) ut.push(v.bland ? texter.snoblandat : [texter.latt, texter.vanligt, texter.kraftigt][v.grad - 1].replace("{vad}", v.sno ? texter.snofall : texter.regn));
  if (v.dimma > 0.25) ut.push(texter.dimma.toLowerCase());
  const text = ut.join(", ") || (senare ? texter.torrtDa : texter.torrtNu);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Vindstyrkan i m/s. @param {{ u: number, v: number }} p */
export const styrkan = (p) => Math.hypot(p.u, p.v);
/** "Sydväst 6 m/s". Vinden heter efter det håll den kommer ifrån. @param {{ u: number, v: number }} p @param {Record<string, string>} texter */
export function vindtext(p, texter) {
  const v = styrkan(p);
  if (v < 0.5) return texter.vindstilla;
  const fran = Math.round(((Math.atan2(-p.u, -p.v) / RAD + 360) % 360) / 45) % 8;
  return `${texter.vindar.split(" ")[fran]} ${Math.round(v)} m/s`;
}
/** Grader utan minus noll, med riktigt minustecken. @param {number} c */
export const gradtext = (c) => (Number.isFinite(c) ? `${Math.round(c).toString().replace("-", "\u2212").replace(/^\u22120$/, "0")}°` : "");

/** Gränserna mellan vindens sex färger, i m/s. */
export const VINDGRANS = /* @__PURE__ */ Object.freeze([3, 6, 8, 11, 15]);
/** Vindens färger ur kartans palett, från svag till hård. På en mörk karta är de ljusare. @param {Record<string, string>} f @param {boolean} mork */
export function vindfarger(f, mork) {
  const p = [blanda(f.djuphav, f.vatten, 0.35), blanda(f.djuphav, f.salvia, 0.6), f.salvia, f.ockra, f.terrakotta, blanda(f.terrakotta, f.text, 0.3)];
  return mork ? p.map((x, i) => blanda(x, f.papper, 0.62 - i * 0.05)) : p;
}

/**
 * Gatornas och orternas ljus när det är mörkt: varmt ur kartans ockra. Två lager ur samma rutor, under namnen.
 * @param {Record<string, string>} f @param {number} natt 0 till 1
 */
export function nattlager(f, natt) {
  const varm = blanda(f.ockra, f.papper, 0.35);
  return [
    { id: "natt-gator", type: "line", source: "openmaptiles", "source-layer": "transportation", minzoom: 10, filter: ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary", "tertiary", "minor"], true, false], paint: { "line-color": varm, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.8, 16, 7], "line-blur": ["interpolate", ["linear"], ["zoom"], 10, 1, 16, 5], "line-opacity": 0.34 * natt } },
    { id: "natt-orter", type: "circle", source: "openmaptiles", "source-layer": "place", maxzoom: 14, filter: ["match", ["get", "class"], ["city", "town", "village", "hamlet"], true, false], paint: { "circle-color": varm, "circle-blur": 1, "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, ["match", ["get", "class"], "city", 13, "town", 9, 4], 12, ["match", ["get", "class"], "city", 90, "town", 60, 24]], "circle-opacity": 0.6 * natt } },
  ];
}

/**
 * Punkterna vinden hämtas för: ett rutnät som täcker platserna med luft runt om, högst 20 punkter.
 * @param {[[number, number], [number, number]]} granser
 */
export function vindnat([[x0, y0], [x1, y1]]) {
  const k = Math.cos(((y0 + y1) / 2) * RAD);
  const by = Math.max(0.5, (y1 - y0) * 1.35);
  const bx = Math.max(0.5 / k, (x1 - x0) * 1.9);
  const ox = (x0 + x1) / 2 - bx / 2;
  const oy = (y0 + y1) / 2 - by / 2;
  const form = (bx * k) / by;
  const [nx, ny] = form > 1.3 ? [6, 3] : form > 0.5 ? [4, 5] : [3, 6];
  /** @type {[number, number][]} */
  const noder = [];
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) noder.push([ox + (bx * x) / (nx - 1), oy + (by * y) / (ny - 1)]);
  return { nx, ny, noder, x0: mercX(ox), x1: mercX(ox + bx), y0: mercY(oy), y1: mercY(oy + by) };
}

/**
 * Vindfältet: vinden på en godtycklig plats, räknad mellan de fyra närmaste punkterna. En punkt utan svar får sin närmaste grannes värde. Med svar från färre än en
 * tredjedel finns inget fält.
 *
 * @param {ReturnType<typeof vindnat>} nat @param {(Prognossteg[] | null)[]} svar
 */
export function vindfalt(nat, svar) {
  const ok = svar.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  if (ok.length < nat.noder.length / 3) return null;
  const serier = nat.noder.map((n, i) => /** @type {Prognossteg[]} */ (svar[i] ?? svar[ok.reduce((a, b) => (avstand(nat.noder[b], n) < avstand(nat.noder[a], n) ? b : a))]));
  const U = new Float32Array(serier.length);
  const V = new Float32Array(serier.length);
  const { nx, ny, x0, x1, y0, y1 } = nat;
  const ut = { u: 0, v: 0 };
  return {
    x0,
    x1,
    y0,
    y1,
    /** Räknar om fältet till en tidpunkt. @param {number} t */
    satt(t) {
      serier.forEach((s, i) => {
        const w = vidTid(s, t);
        U[i] = w.u;
        V[i] = w.v;
      });
    },
    /** Vinden i en punkt i kartans kvadrat. ⛔ SAMMA OBJEKT VARJE GÅNG: det här körs tiotusentals gånger i sekunden. @param {number} x @param {number} y */
    prov(x, y) {
      const gx = klamp((x - x0) / (x1 - x0), 0, 1) * (nx - 1);
      const gy = klamp((y - y0) / (y1 - y0), 0, 1) * (ny - 1);
      const i = Math.min(gx | 0, nx - 2);
      const j = Math.min(gy | 0, ny - 2);
      const a = gx - i;
      const b = gy - j;
      const k = j * nx + i;
      const l = k + nx;
      ut.u = (U[k] * (1 - a) + U[k + 1] * a) * (1 - b) + (U[l] * (1 - a) + U[l + 1] * a) * b;
      ut.v = (V[k] * (1 - a) + V[k + 1] * a) * (1 - b) + (V[l] * (1 - a) + V[l + 1] * a) * b;
      return ut;
    },
  };
}
/** @typedef {NonNullable<ReturnType<typeof vindfalt>>} Vindfalt */

/** Mitten av en samlings gränser. @param {[[number, number], [number, number]]} g @returns {[number, number]} */
export const mittAv = ([a, b]) => [lonAv((mercX(a[0]) + mercX(b[0])) / 2), latAv((mercY(a[1]) + mercY(b[1])) / 2)];

/** Kalendertider i kartans tidszon. @param {string | undefined} tidszon @param {string} sprak */
export function klockan(tidszon, sprak) {
  const lok = sprak === "en" ? "en-GB" : "sv-SE";
  const kl = new Intl.DateTimeFormat(lok, { timeZone: tidszon, hour: "2-digit", minute: "2-digit", hour12: false });
  const dag = new Intl.DateTimeFormat(lok, { timeZone: tidszon, weekday: "short", day: "numeric", month: "short" });
  const vecka = new Intl.DateTimeFormat(lok, { timeZone: tidszon, weekday: "short" });
  const tid = (/** @type {number} */ ms) => kl.format(ms).replace(".", ":");
  return {
    tid,
    /** @param {number} ms @param {boolean} kort */
    dag: (ms, kort) => (kort ? vecka : dag).format(ms).replace(/\./g, ""),
    /** @param {number} ms */
    minut: (ms) => {
      const [h, m] = tid(ms).split(":").map(Number);
      return (h % 24) * 60 + m;
    },
  };
}
