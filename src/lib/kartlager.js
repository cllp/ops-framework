/**
 * Landmärkena ur kartans rutor, och grupperna i panelen Lager (cllp/lifehub.app#1842, steg 2). Ren räkning: inga hämtningar och ingen DOM.
 *
 * ══ ⛔ LANDMÄRKENA FINNS REDAN I RUTORNA ═══════════════════════════════════════════════════════════════════════════════════════════════
 * Busshållplatser, badplatser, skolor och de andra hämtas inte någonstans ifrån: de ligger i samma vektorrutor som vägarna (`KARTLAGER` i `kartbeskrivning.js` säger vilken
 * klass de har där). Att slå på ett lager ritar det som redan är hämtat. Ingen får veta vad man letar efter.
 *
 * ⛔ LANDMÄRKENA VIKER FÖR KARTANS EGNA PLATSER. De ritas av MapLibre, som aldrig lägger två namn på varandra, och under `MARKESSKYDD`, så att nålarna får plats först.
 */

import { blanda } from "./karta.js";
import { GRUPPER, KARTLAGER, STANDARD, VADERLAGER } from "./kartbeskrivning.js";
import { nalFarg } from "./kartmarken.js";

/**
 * Landmärkets färg ur temats palett. ⛔ BARA PALETTNAMN, av samma skäl som `SLAGFARG`. Lager som ofta är på samtidigt har olika färg, och ikonen skiljer resten.
 * @type {Readonly<Record<string, string>>}
 */
export const LANDMARKESFARG = /* @__PURE__ */ Object.freeze({
  reservat: "salvia",
  badplatser: "djuphav",
  stigar: "terrakotta",
  utsikt: "oliv",
  sevardheter: "terrakotta",
  camping: "salvia",
  lekplatser: "ockra",
  idrott: "oliv",
  buss: "djuphav",
  farjor: "djuphav",
  jarnvag: "lera",
  cykel: "salvia",
  laddning: "oliv",
  bensin: "terrakotta",
  parkering: "djuphav",
  flyg: "lera",
  sjukvard: "terrakotta",
  apotek: "salvia",
  polis: "djuphav",
  raddning: "terrakotta",
  skolor: "ockra",
  bibliotek: "oliv",
  myndigheter: "lera",
  toaletter: "lera",
  atervinning: "salvia",
});

/** Klasserna i rutorna som den som får ändra kartan kan trycka på: mat, boende, bad och parker, med slaget platsen får. @type {Readonly<Record<string, string>>} */
export const ANDRASLAG = /* @__PURE__ */ Object.freeze({ restaurant: "mat", cafe: "mat", fast_food: "mat", bar: "mat", beer: "mat", ice_cream: "mat", lodging: "boende", swimming: "strand", park: "natur" });
/** Slaget en plats får av sin klass i rutorna. @type {Readonly<Record<string, string>>} */
export const SLAG_AV_KLASS = /* @__PURE__ */ Object.freeze({ ...ANDRASLAG, campsite: "boende", museum: "museum", castle: "historia", monument: "historia", attraction: "historia", harbor: "hamn", city: "by", town: "by", village: "by", hamlet: "by", suburb: "by", island: "natur" });

const KALLA = "openmaptiles";
/** @param {string[]} klasser */
const klass = (klasser) => ["match", ["get", "class"], klasser, true, false];
/** @param {[string[], string[] | null | undefined]} d */
const filtret = (d) => ["all", klass(d[0]), ...(d[1] ? [["match", ["coalesce", ["get", "subclass"], ""], d[1], true, false]] : [])];
const PUNKT = ["==", ["geometry-type"], "Point"];
/** @param {string} sprak */
const namnet = (sprak) => ["coalesce", ["get", `name:${sprak}`], ["get", "name:latin"], ["get", "name"]];

/** Namnen på ett landmärke: en och flera. @param {string} id @param {string} sprak @returns {[string, string]} */
export function landmarkesnamn(id, sprak) {
  const s = KARTLAGER[id];
  return sprak === "en" ? s.en : s.sv;
}

/** Id:n på bilden och lagren för ett landmärke. @param {string} id */
export const landmarkesbild = (id) => `landmarke-${id}`;
const lagerId = (/** @type {string} */ id, /** @type {string} */ del) => `landmarke-${id}-${del}`;
/** Lagret landmärket hör till, eller tomt. @param {string} lager */
export const landmarkeAv = (lager) => /^landmarke-(.+)-(?:punkt|yta)$/.exec(lager)?.[1] ?? "";

/** Landmärkets färg, läsbar mot papperet. @param {string} id @param {Record<string, string>} farger */
export const landmarkesfarg = (id, farger) => nalFarg(farger[LANDMARKESFARG[id]] ?? farger.lera, farger);

/**
 * MapLibres lager för ett landmärke. `under` ligger under vägarna, `mitt` under ortnamnen och `over` överst, under nålarna.
 *
 * @param {string} id
 * @param {Record<string, string>} farger
 * @param {string} sprak
 * @returns {{ plats: "under" | "mitt" | "over", lager: any }[]}
 */
export function landmarkeslager(id, farger, sprak) {
  const l = KARTLAGER[id];
  const farg = landmarkesfarg(id, farger);
  /** @type {{ plats: "under" | "mitt" | "over", lager: any }[]} */
  const ut = [];
  const text = { "text-color": blanda(farg, farger.text, 0.35), "text-halo-color": farger.papper, "text-halo-width": 1.4 };
  if (l.yta) {
    const bas = { source: KALLA, "source-layer": l.yta[0], filter: klass(l.yta[1]) };
    ut.push({ plats: "under", lager: { id: lagerId(id, "yta"), type: "fill", ...bas, paint: { "fill-color": farg, "fill-opacity": 0.2 } } });
    ut.push({ plats: "mitt", lager: { id: lagerId(id, "kant"), type: "line", ...bas, paint: { "line-color": farg, "line-width": 1.4, "line-opacity": 0.7 } } });
    ut.push({ plats: "over", lager: { id: lagerId(id, "namn"), type: "symbol", ...bas, minzoom: 10, filter: ["all", bas.filter, PUNKT], layout: { "text-field": namnet(sprak), "text-font": ["Noto Sans Italic"], "text-size": 12.5, "text-max-width": 8 }, paint: text } });
  }
  if (l.linje) {
    ut.push({
      plats: "mitt",
      lager: {
        id: lagerId(id, "linje"),
        type: "line",
        source: KALLA,
        "source-layer": "transportation",
        minzoom: l.min,
        filter: filtret(l.linje),
        // ⛔ BARA STRECKADE LINJER HAR RAKA ÄNDAR: en rund ände fyller mellanrummet.
        layout: id === "farjor" || id === "stigar" ? { "line-join": "round" } : { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": farg, "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.4, 14, 2.4, 18, 5], "line-opacity": 0.9, ...(id === "farjor" || id === "stigar" ? { "line-dasharray": [2, 1.6] } : {}) },
      },
    });
  }
  if (l.punkt) {
    ut.push({
      plats: "over",
      lager: {
        id: lagerId(id, "punkt"),
        type: "symbol",
        source: KALLA,
        "source-layer": l.ur ?? "poi",
        minzoom: l.punktmin ?? l.min,
        filter: ["all", filtret(l.punkt), PUNKT],
        layout: { "icon-image": landmarkesbild(id), "icon-size": ["interpolate", ["linear"], ["zoom"], 13, 0.85, 17, 1], "icon-padding": 1, "text-field": ["step", ["zoom"], "", 15.5, namnet(sprak)], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-anchor": "left", "text-offset": [1.15, 0], "text-max-width": 9, "text-optional": true },
        paint: text,
      },
    });
  }
  return ut;
}

/** Mat, boende, bad och parker att trycka på, för den som får ändra kartan. @param {Record<string, string>} farger @param {string} sprak */
export function andraLager(farger, sprak) {
  return {
    id: ANDRA_LAGER,
    type: "symbol",
    source: KALLA,
    "source-layer": "poi",
    minzoom: 14,
    filter: ["all", klass(Object.keys(ANDRASLAG)), ["has", "name"], PUNKT],
    layout: { "icon-image": ["match", ["get", "class"], ["lodging"], "andra-boende", ["swimming"], "andra-strand", ["park"], "andra-natur", "andra-mat"], "icon-size": 0.8, "icon-padding": 1, "text-field": ["step", ["zoom"], "", 15, namnet(sprak)], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-anchor": "left", "text-offset": [1.15, 0], "text-max-width": 9, "text-optional": true },
    paint: { "text-color": farger.text, "text-halo-color": farger.papper, "text-halo-width": 1.4 },
  };
}
export const ANDRA_LAGER = "andra-poi";

/**
 * Så många av landmärket som syns i kartan just nu. `null` när kartan är för långt ute för att rutorna ska ha dem, och `-1` för linjer, som inte går att räkna.
 *
 * @param {any} karta @param {string} id
 * @returns {number | null}
 */
export function raknaLandmarket(karta, id) {
  const l = KARTLAGER[id];
  const min = l.punkt ? (l.punktmin ?? l.min) : l.min;
  // En yta syns också längre ut än rutornas gräns, eftersom kartan då visar en grövre ruta.
  if (!karta?.querySourceFeatures || (!l.yta && karta.getZoom() < min)) return null;
  if (!l.punkt && !l.yta) return -1;
  const inom = karta.getBounds();
  const val = l.punkt ? { sourceLayer: l.ur ?? "poi", filter: filtret(l.punkt) } : { sourceLayer: l.yta[0], filter: klass(l.yta[1]) };
  const sedda = new Set();
  let ytor = 0;
  for (const f of karta.querySourceFeatures(KALLA, val)) {
    if (l.yta && f.geometry?.type !== "Point") ytor++;
    if (f.geometry?.type !== "Point" || !inom.contains(f.geometry.coordinates)) continue;
    // Samma plats står i flera rutor vid kanten mellan dem.
    const namn = f.properties?.name ?? "";
    if (l.punkt) sedda.add(`${f.geometry.coordinates.map((/** @type {number} */ v) => v.toFixed(4)).join()}${namn}`);
    else if (namn) sedda.add(namn);
  }
  return l.yta && !sedda.size ? (ytor ? -1 : null) : sedda.size;
}

/** Om ett lager som bara visas där det finns (järnvägen) har något i rutorna. @param {any} karta @param {string} id */
export function finnsLandmarket(karta, id) {
  const l = KARTLAGER[id];
  return Boolean(karta?.querySourceFeatures?.(KALLA, { sourceLayer: "transportation", filter: filtret(l.linje) })?.length);
}

/**
 * En plats ur rutorna som sökningen hittat: orter, vatten och det som har ett namn. Söker bara i det som är hämtat, så ingen får veta vad man söker efter.
 *
 * @param {any} karta @param {(s: string) => string} form Sökformen (`sokform`). @param {string} q Redan i sökform. @param {string} sprak @param {Set<string>} finns Namnen på kartans egna platser.
 * @returns {{ namn: string, lngLat: [number, number], slag: string }[]}
 */
export function sokIKartan(karta, form, q, sprak, finns) {
  if (!karta?.querySourceFeatures || q.length < 2) return [];
  /** @type {Map<string, { namn: string, lngLat: [number, number], slag: string, vikt: number }>} */
  const ut = new Map();
  for (const sourceLayer of ["place", "poi", "water_name"]) {
    for (const f of karta.querySourceFeatures(KALLA, { sourceLayer, filter: ["has", "name"] })) {
      const namn = kartnamn(f.properties, sprak);
      if (f.geometry?.type !== "Point" || !namn || ut.has(namn) || finns.has(namn)) continue;
      const enkel = form(namn);
      if (!enkel.includes(q)) continue;
      const [lon, lat] = f.geometry.coordinates;
      ut.set(namn, { namn, lngLat: [lon, lat], slag: slagAvKlass(f.properties?.class), vikt: (enkel.startsWith(q) ? 2 : 0) + (sourceLayer === "place" ? 1 : 0) });
    }
  }
  return [...ut.values()].sort((a, b) => b.vikt - a.vikt || a.namn.length - b.namn.length).slice(0, 6).map(({ namn, lngLat, slag }) => ({ namn, lngLat, slag }));
}

/** Ett namn ur rutorna på rätt språk, i latinska bokstäver när de finns. @param {any} p @param {string} sprak */
export const kartnamn = (p, sprak) => String(p?.[`name:${sprak}`] || p?.["name:latin"] || p?.name || "").trim().slice(0, 120);
/** @param {unknown} k */
export const slagAvKlass = (k) => (typeof k === "string" && Object.prototype.hasOwnProperty.call(SLAG_AV_KLASS, k) ? SLAG_AV_KLASS[k] : "plats");

/**
 * @typedef {{ id: string, sort: "slag" | "landmarke" | "vader", namn: string, ikon: string, farg: string, typer: string[], omFinns: boolean }} Lagerrad `farg` är ett palettnamn eller `#rrggbb`.
 * @typedef {{ id: string, namn: string, oppen: boolean, rader: Lagerrad[] }} Lagergrupp
 */

/**
 * Grupperna i panelen Lager: beskrivningens egna, annars de fem färdiga. Bara grupper med innehåll. ⛔ ALLA KARTANS SLAG HAR EN RAD: de som ingen grupp nämner samlas i
 * Platser, så att inget lager går att tappa bort.
 *
 * @param {any[] | null | undefined} egna `grupper` ur en prövad beskrivning.
 * @param {import("./karta.js").KartaLager[]} lager Kartans egna lager.
 * @param {string} sprak
 * @returns {Lagergrupp[]}
 */
export function lagergrupper(egna, lager, sprak) {
  const en = sprak === "en" ? 1 : 0;
  const lista = egna?.length ? egna : STANDARD;
  const per = new Map(lager.map((l) => [l.typ, l]));
  /** @param {any} l @returns {Lagerrad | null} */
  const rad = (l) => {
    if (typeof l === "object") {
      const typer = l.slag.filter((/** @type {string} */ s) => per.has(s));
      const forst = per.get(typer[0]);
      return forst ? { id: l.id, sort: "slag", namn: l.namn, ikon: l.ikon ?? forst.ikon ?? typer[0], farg: l.farg ?? forst.farg, typer, omFinns: false } : null;
    }
    const slag = per.get(l);
    if (slag) return { id: l, sort: "slag", namn: slag.etikett, ikon: slag.ikon ?? l, farg: slag.farg, typer: [l], omFinns: false };
    if (KARTLAGER[l]) return { id: l, sort: "landmarke", namn: landmarkesnamn(l, sprak)[1], ikon: KARTLAGER[l].ikon, farg: LANDMARKESFARG[l], typer: [], omFinns: KARTLAGER[l].omFinns === true };
    if (VADERLAGER[l]) return { id: l, sort: "vader", namn: en ? VADERLAGER[l].en : VADERLAGER[l].sv, ikon: VADERLAGER[l].ikon, farg: "djuphav", typer: [], omFinns: false };
    return null;
  };
  const standard = (/** @type {string} */ g) => (g === "vader" ? Object.keys(VADERLAGER) : Object.keys(KARTLAGER).filter((k) => KARTLAGER[k].g === g));
  const tagna = new Set(lista.flatMap((g) => (typeof g === "object" ? g.lager.flatMap((/** @type {any} */ l) => (typeof l === "object" ? l.slag : [l])) : [])));
  const kvar = () => lager.filter((l) => !tagna.has(l.typ)).map((l) => ({ id: l.typ || "__utan-typ", sort: /** @type {const} */ ("slag"), namn: l.etikett, ikon: l.ikon ?? l.typ, farg: l.farg, typer: [l.typ], omFinns: false }));
  /** @type {Lagergrupp[]} */
  const ut = [];
  let harPlatser = false;
  for (const g of lista) {
    const id = typeof g === "object" ? g.id : g;
    /** @type {(Lagerrad | null)[]} */
    let rader;
    if (typeof g === "object") rader = g.lager.map(rad);
    else if (id === "platser") {
      rader = kvar();
      harPlatser = true;
    } else rader = standard(id).map(rad);
    const med = /** @type {Lagerrad[]} */ (rader.filter(Boolean));
    if (med.length) ut.push({ id, namn: (typeof g === "object" && g.namn) || GRUPPER[id]?.[en] || id, oppen: (typeof g === "object" ? g.oppen : undefined) ?? (id === "platser" || lista.length < 3), rader: med });
  }
  const over = harPlatser ? [] : kvar();
  if (over.length) ut.push({ id: ut.some((g) => g.id === "platser") ? "fler-platser" : "platser", namn: GRUPPER.platser[en], oppen: true, rader: over });
  return ut;
}
