/**
 * Kartans märken: vad som ritas, och var lapparna får plats (cllp/lifehub.app#1842). Ren räkning, utan karta och utan DOM, så att den går att prova för sig.
 *
 * ══ ⛔ HÄNDELSEN ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
 * CP 2026-12-29 pekade på en karta med en ikon i en rund nål och namnet i en papperslapp bredvid, och ville ha det utseendet med Life Hubs karta. I den kartan ligger
 * lapparna på varandra ("Pasai" över "SAMSAM REGGAY Villa", "Lok Moon" över "Island Yoga Thailand"), så att namnen inte går att läsa. Här får en lapp bara stå där den är fri.
 *
 * ⛔ EN LAPP SOM INTE FÅR PLATS RITAS INTE. Nålen står kvar, och namnet kommer när man zoomar in eller trycker. En lapp ovanpå en annan är två namn som inte går att läsa.
 */

import { egenskaperAv, text } from "./geojson.js";
import { objektId, popupTexter } from "./karta.js";

/** @typedef {"klar" | "oppen" | "stangd"} KartStatus */
/** @typedef {[number, number, number, number]} Ruta vänster, topp, höger, botten i pixlar */
/** @typedef {"hoger" | "vanster" | "under" | "over" | "hoger-upp" | "hoger-ned" | "vanster-upp" | "vanster-ned"} Sida */
/**
 * @typedef {object} Marke
 * @property {string} nyckel Unik på kartan. `id` ur filen när det finns, annars objektets ordning.
 * @property {number} nr Objektets ordning i samlingen.
 * @property {any} feature Objektet ur samlingen.
 * @property {string} namn
 * @property {[number, number]} lngLat
 * @property {string} typ
 * @property {KartStatus | ""} status
 * @property {string} farg Nålens färg, läsbar mot papperet.
 * @property {string} [ikon] Ikonens namn i `kartikoner.js`, satt av vyn.
 * @property {number} storlek Nålens bredd i pixlar.
 */
/**
 * @typedef {object} Placering
 * @property {string} nyckel
 * @property {string[]} grupp Nycklarna för alla märken i nålen, det egna först. En ensam nål har en.
 * @property {Sida | null} sida Var lappen står, eller `null` när den inte får plats.
 */

/** Så nära får två nålar stå innan de blir en med antalet i hörnet. Två nålar som överlappar till hälften går fortfarande att se och trycka på. */
export const GRUPPAVSTAND = 17;
/** Lappens höjd med luft, och avståndet från nålens mitt till lappens kant. Samma tal som `KartaMarken` ritar med. */
export const LAPP_HOJD = 22;
export const LAPP_LUFT = 5;

/**
 * En plats status ur objektets egenskaper, eller tom. ⛔ Samma tre värden i en beskrivning och i en GeoJSON-fil: allt annat är ingen status, aldrig en gissning.
 * @param {import("./geojson.js").KartaFeature} feature
 * @returns {KartStatus | ""}
 */
export function statusAv(feature) {
  const s = text(egenskaperAv(feature).status);
  return s === "klar" || s === "oppen" || s === "stangd" ? s : "";
}

/** @param {string} hex @returns {[number, number, number] | null} */
function rgb(hex) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(hex);
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((t) => t + t).join("") : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Två färger blandade: `andel` 0 är den första, 1 den andra. En färg som inte går att läsa ger den första. @param {string} a @param {string} b @param {number} andel */
export function blanda(a, b, andel) {
  const x = rgb(a);
  const y = rgb(b);
  if (!x || !y) return a;
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * andel).toString(16).padStart(2, "0")).join("")}`;
}

/** Kontrasten mellan två färger enligt WCAG, eller 0 när någon inte går att läsa. @param {string} a @param {string} b */
export function kontrast(a, b) {
  const ljus = (/** @type {string} */ f) => {
    const c = rgb(f);
    if (!c) return null;
    const [r, g, bl] = c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const x = ljus(a);
  const y = ljus(b);
  if (x === null || y === null) return 0;
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/**
 * Nålens färg: lagrets, gjord mörkare mot kartans textfärg tills ikonen i papper syns på den med 3,5:1. ⛔ Ockra ligger under 3:1 mot papper (`karta.test.js`), och ett
 * eget slag kan ha vilken färg som helst. En nål där ikonen inte syns är en prick.
 * @param {string} farg @param {Record<string, string>} farger
 */
export function nalFarg(farg, farger) {
  let ut = farg;
  for (let andel = 0.1; andel <= 1 && kontrast(ut, farger.papper) < 3.5 && rgb(ut) && rgb(farger.text); andel += 0.1) ut = blanda(farg, farger.text, andel);
  return ut;
}

/**
 * Statusens färg, ur kartans palett: klart är salvia, öppet är ockra och stängt är brunt (terrakotta mot textfärgen), som på kartan CP pekade på.
 * @param {KartStatus} status @param {Record<string, string>} farger
 */
export function statusFarg(status, farger) {
  if (status === "klar") return nalFarg(blanda(farger.salvia, farger.text, 0.2), farger);
  if (status === "oppen") return nalFarg(farger.ockra, farger);
  return nalFarg(blanda(farger.terrakotta, farger.text, 0.55), farger);
}

/**
 * Märkena ur en samling: ett per punkt, och ett per koordinat i en `MultiPoint`. Linjer och ytor ritas av kartan och har inget märke.
 *
 * @param {import("./geojson.js").KartaFeature[]} features Ur `berika`, så att varje objekt bär sin färg (`_markor`) och sitt lager (`_lager`).
 * @param {Record<string, string>} farger
 * @returns {Marke[]}
 */
export function markenUr(features, farger) {
  /** @type {Marke[]} */
  const ut = [];
  const sedda = new Set();
  /** @type {Map<string, string>} */
  const raknad = new Map();
  features.forEach((feature, i) => {
    const geo = feature.geometry;
    if (!geo || (geo.type !== "Point" && geo.type !== "MultiPoint")) return;
    const p = egenskaperAv(feature);
    const status = statusAv(feature);
    const grund = typeof p._markor === "string" ? p._markor : farger.accent;
    const farg = status ? statusFarg(status, farger) : (raknad.get(grund) ?? nalFarg(grund, farger));
    if (!status) raknad.set(grund, farg);
    const id = objektId(feature) ?? `nr-${i}`;
    const par = geo.type === "Point" ? [geo.coordinates] : Array.isArray(geo.coordinates) ? geo.coordinates : [];
    par.forEach((c, j) => {
      if (!Array.isArray(c) || !Number.isFinite(c[0]) || !Number.isFinite(c[1]) || Math.abs(c[1]) > 90) return;
      let nyckel = par.length > 1 ? `${id}/${j}` : id;
      while (sedda.has(nyckel)) nyckel += `/${i}`;
      sedda.add(nyckel);
      ut.push({
        nr: i,
        nyckel,
        // Trycket gäller punkten man ser, också i en `MultiPoint`: länken till Kartor ska gå dit.
        feature: geo.type === "Point" ? feature : { ...feature, geometry: { type: "Point", coordinates: c } },
        namn: popupTexter(feature).namn,
        lngLat: [c[0], c[1]],
        typ: typeof p._lager === "string" ? p._lager : "",
        status,
        farg,
        storlek: 16 + 2 * (typeof p._radie === "number" ? p._radie : 6),
      });
    });
  });
  return ut;
}

/**
 * @typedef {object} Kartobjekt Ett objekt som går att välja: en plats med sitt märke, eller en linje eller yta.
 * @property {number} nr
 * @property {string} nyckel
 * @property {any} feature
 * @property {string} namn
 * @property {string} typ
 * @property {KartStatus | ""} status
 * @property {string} farg
 * @property {string} [ikon]
 * @property {[number, number] | null} lngLat Platsens läge, eller `null` för en linje eller yta.
 */

/**
 * Allt på kartan i filens ordning, ett per objekt: en plats med sitt (första) märke, eller en linje eller yta. Ur dem kommer raderna i platslistan.
 *
 * @param {import("./geojson.js").KartaFeature[]} features Ur `berika`.
 * @param {Marke[]} marken Ur `markenUr`, för samma objekt.
 * @param {Record<string, string>} farger
 * @returns {Kartobjekt[]}
 */
export function objektUr(features, marken, farger) {
  /** @type {Map<number, Marke>} */
  const perNr = new Map();
  for (const m of marken) if (!perNr.has(m.nr)) perNr.set(m.nr, m);
  /** @type {Kartobjekt[]} */
  const ut = [];
  features.forEach((feature, i) => {
    const m = perNr.get(i);
    if (m) {
      ut.push(m);
      return;
    }
    const typ = feature.geometry?.type;
    if (!typ || typ === "Point" || typ === "MultiPoint") return;
    const { namn } = popupTexter(feature);
    const p = egenskaperAv(feature);
    ut.push({ nr: i, nyckel: `objekt-${i}`, feature, namn, typ: typeof p._lager === "string" ? p._lager : "", status: "", farg: nalFarg(String(p._streck ?? farger.accent), farger), ikon: typ.endsWith("LineString") ? "rutt" : "yta", lngLat: null });
  });
  return ut;
}

/** Text att jämföra i en sökning: gemener utan accenter, så att "Ko Yao" hittar "Kō Yao". @param {string} t */
export function sokform(t) {
  return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

/**
 * Om en plats visas med filtret som det står. ⛔ INGEN VALD STATUS ÄR ALLA: med en vald visas bara platserna som har den, så att "Öppet" svarar på vad som är kvar.
 * Linjer och ytor har ingen status och följer bara sitt lager.
 *
 * @param {{ typ: string, status: string, lngLat: unknown }} o @param {string[]} avslagna Lagren som är av. @param {string[]} statusar De valda statusarna.
 */
export function visas(o, avslagna, statusar) {
  return !avslagna.includes(o.typ) && (!statusar.length || !o.lngLat || statusar.includes(o.status));
}

/** Vem som får plats först: den valda, sedan klart, öppet, utan status och sist stängt. @param {Marke} m @param {string | null} vald */
export function vikt(m, vald) {
  if (m.nyckel === vald) return 0;
  return { klar: 1, oppen: 2, "": 3, stangd: 4 }[m.status];
}

/** @type {Record<Sida, (x: number, y: number, r: number, b: number) => Ruta>} */
const LAGEN = {
  hoger: (x, y, r, b) => [x + r, y - LAPP_HOJD / 2, x + r + b, y + LAPP_HOJD / 2],
  vanster: (x, y, r, b) => [x - r - b, y - LAPP_HOJD / 2, x - r, y + LAPP_HOJD / 2],
  under: (x, y, r, b) => [x - b / 2, y + r, x + b / 2, y + r + LAPP_HOJD],
  over: (x, y, r, b) => [x - b / 2, y - r - LAPP_HOJD, x + b / 2, y - r],
  "hoger-upp": (x, y, r, b) => [x + r - 5, y - r - 9, x + r - 5 + b, y - r - 9 + LAPP_HOJD],
  "hoger-ned": (x, y, r, b) => [x + r - 5, y + r - 13, x + r - 5 + b, y + r - 13 + LAPP_HOJD],
  "vanster-upp": (x, y, r, b) => [x - r + 5 - b, y - r - 9, x - r + 5, y - r - 9 + LAPP_HOJD],
  "vanster-ned": (x, y, r, b) => [x - r + 5 - b, y + r - 13, x - r + 5, y + r - 13 + LAPP_HOJD],
};
const ORDNING = /** @type {Sida[]} */ (["hoger", "vanster", "under", "over", "hoger-ned", "vanster-ned", "hoger-upp", "vanster-upp"]);

/**
 * Lappens ruta för en nål i (x, y). @param {Sida} sida @param {number} x @param {number} y @param {number} storlek @param {number} bredd
 * @returns {Ruta}
 */
export function lappRuta(sida, x, y, storlek, bredd) {
  return LAGEN[sida](x, y, storlek / 2 + LAPP_LUFT, bredd);
}

/** Rutor i ett rutnät, så att en krock bara prövas mot dem som ligger nära: tusen nålar mot varandra blir annars en miljon jämförelser per gång. */
class Rutnat {
  constructor() {
    /** @type {Map<string, { ruta: Ruta, agare: string }[]>} */
    this.celler = new Map();
  }
  /** @param {Ruta} r @param {(nyckel: string) => boolean} vid Sant avbryter. */
  gor(r, vid) {
    for (let x = Math.floor(r[0] / 64); x <= Math.floor(r[2] / 64); x += 1) for (let y = Math.floor(r[1] / 64); y <= Math.floor(r[3] / 64); y += 1) if (vid(`${x},${y}`)) return true;
    return false;
  }
  /** @param {Ruta} ruta @param {string} agare */
  lagg(ruta, agare) {
    this.gor(ruta, (n) => {
      const cell = this.celler.get(n);
      if (cell) cell.push({ ruta, agare });
      else this.celler.set(n, [{ ruta, agare }]);
      return false;
    });
  }
  /** @param {Ruta} ruta @param {string} agare Egna rutor räknas inte. */
  krockar(ruta, agare) {
    return this.gor(ruta, (n) => (this.celler.get(n) ?? []).some((t) => t.agare !== agare && over(t.ruta, ruta)));
  }
}

/** @param {Ruta} a @param {Ruta} b */
const over = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/**
 * Var varje nål och lapp står. Nålar som ligger på varandra blir en, med antalet i hörnet, och varje lapp får den första sidan som är fri: från andra nålar, andra
 * lappar, knapparna och panelerna, och kartans kant.
 *
 * ⛔ SIDAN STÅR KVAR NÄR DEN GÅR. Förra omgångens sida prövas först, så att en lapp inte hoppar mellan höger och vänster medan kartan flyttas.
 *
 * @param {{ marke: Marke, x: number, y: number, bredd: number }[]} lista Märkena som syns, med läget i pixlar och lappens bredd (0 är ingen lapp).
 * @param {object} val
 * @param {number} val.bredd Kartans bredd. 0 (inte mätt än) prövar ingen kant.
 * @param {number} val.hojd
 * @param {Ruta[]} [val.upptaget] Knappar, paneler och tillhörighet.
 * @param {string | null} [val.vald]
 * @param {Map<string, Sida | null>} [val.forra]
 * @returns {Placering[]}
 */
export function glesa(lista, { bredd, hojd, upptaget = [], vald = null, forra }) {
  const i_ordning = [...lista].sort((a, b) => vikt(a.marke, vald) - vikt(b.marke, vald));
  // ⛔ MÅNGA NÅLAR SAMLAS TIDIGARE. En fil kan ha tusentals punkter, och en nål per 17 punkter är ingen karta längre.
  const avstand = GRUPPAVSTAND * (lista.length > 1500 ? 4 : lista.length > 400 ? 2 : 1);
  /** @type {(typeof lista[number] & { grupp: string[] })[]} */
  const ledare = [];
  /** @type {Map<string, (typeof ledare)[number][]>} */
  const nara = new Map();
  for (const post of i_ordning) {
    const cx = Math.floor(post.x / avstand);
    const cy = Math.floor(post.y / avstand);
    let bast = null;
    for (let x = cx - 1; x <= cx + 1; x += 1) for (let y = cy - 1; y <= cy + 1; y += 1) for (const l of nara.get(`${x},${y}`) ?? []) if (!bast && Math.hypot(l.x - post.x, l.y - post.y) < avstand) bast = l;
    if (bast) {
      bast.grupp.push(post.marke.nyckel);
      continue;
    }
    const ny = { ...post, grupp: [post.marke.nyckel] };
    ledare.push(ny);
    const cell = nara.get(`${cx},${cy}`);
    if (cell) cell.push(ny);
    else nara.set(`${cx},${cy}`, [ny]);
  }
  const nat = new Rutnat();
  for (const r of upptaget) nat.lagg(r, "");
  for (const l of ledare) {
    const r = l.marke.storlek / 2 + 1;
    nat.lagg([l.x - r, l.y - r, l.x + r, l.y + r], l.marke.nyckel);
  }
  const inne = (/** @type {Ruta} */ r) => !bredd || !hojd || (r[0] >= 4 && r[1] >= 4 && r[2] <= bredd - 4 && r[3] <= hojd - 4);
  return ledare.map((l) => {
    const { nyckel } = l.marke;
    const forut = forra?.get(nyckel);
    const prova = forut ? [forut, ...ORDNING.filter((s) => s !== forut)] : ORDNING;
    let sida = null;
    if (l.bredd > 0)
      for (const s of prova) {
        const ruta = lappRuta(s, l.x, l.y, l.marke.storlek, l.bredd);
        if (!inne(ruta) || nat.krockar(ruta, nyckel)) continue;
        nat.lagg(ruta, nyckel);
        sida = s;
        break;
      }
    return { nyckel, grupp: l.grupp, sida };
  });
}
