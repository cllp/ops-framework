/**
 * KARTANS BESKRIVNING: vad en karta får innehålla, prövningen av det, och vägen till det som ritas (cllp/lifehub.app#1842).
 *
 * ══ ⛔ HÄNDELSEN ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
 * CP 2026-12-29: "Vi skall använda Life hubs kartmotor ... Jag vill ha det bästa av de båda och för helvete inte två uppsättningar."
 * Life Hub hade två kartor: verktyget Kartor ritade med en egen motor i en ram, och Biblioteket och assistenten med `OpsKarta`. Beskrivningen (en JSON med titel
 * och platser) och prövningen av den bodde hos motorn, i `format.mjs`. De bor här nu, så att servern som sparar, assistenten som skriver och kartan som ritar
 * prövar med samma kod. Utgiven i `ops-framework` och i `ops-framework/node`.
 *
 * ⛔ FLYTTAD, INTE OMSKRIVEN. Regler, tak och felmeningar är motorns, ord för ord: en sparad karta prövas och ritas som förut. Det enda nya är det valfria
 * fältet `status` på en plats. Meningarna läses av `lifehub.app` `kartfel.js`, som säger dem på engelska: ändras en mening här ändras den där.
 *
 * ⛔ IMPORTERAS ALDRIG AV STARTFILEN. Bara den lata kartvyn och servern läser den. `check:delbarhet` mäter det.
 *
 * ⛔ SVAREN ÄR SVENSKA MENINGAR, OCH DE ÄR DATA. De är svaret till den som skrev beskrivningen (en person, ett API-anrop eller assistenten), och appen byter språk
 * på dem vid ritningen.
 */

/**
 * @typedef {"klar" | "oppen" | "stangd"} KartStatus
 * @typedef {{ center?: [number, number], zoom?: number, pitch?: number, bearing?: number }} Kartvy
 * @typedef {{ id: string, namn: string, slag: string, lon: number, lat: number, text?: string, lank?: string, kalla?: string, hamtad?: string, matvarden?: { kalla: string, visa: string }, status?: KartStatus }} Kartplats
 * @typedef {{ rubrik: string, nar?: string, text?: string, plats?: string, status?: KartStatus }} Planrad En rad i planen: när, vad och var. `plats` är id på en av kartans platser.
 * @typedef {{ center: [number, number] | null, plats?: string, zoom?: number, pitch?: number, bearing?: number, namn?: string, text?: string, klockan?: string, sekunder?: number }} Turstopp
 * @typedef {{ titel: string, underrubrik?: string, platser: Kartplats[], rundtur: any[], plan?: Planrad[], lager: Record<string, boolean>, egnaslag: Record<string, { namn: string, farg: string, ikon: string }>, utseende: Record<string, string>, vy: "2d" | "3d", grupper: any[] | null, sprak?: "sv" | "en", tidszon?: string, vaderplats?: { namn: string, lon: number, lat: number }, start?: Kartvy, inflygning?: Kartvy, oversikt?: Kartvy }} Kartbeskrivning
 */

/** Ikonerna en karta kan välja bland, med namn. Bilderna står i `kartikoner.js`. */
export const IKONER = ["historia", "natur", "strand", "by", "museum", "fyr", "hamn", "motesplats", "familj", "kyrka", "plats", "boende", "mat", "bad", "buss", "farja", "tag", "flyg", "cykel", "stig", "laddning", "bensin", "parkering", "sjukvard", "apotek", "polis", "raddning", "skola", "bibliotek", "toalett", "myndighet", "atervinning", "lekplats", "idrott", "camping", "utsikt", "vind", "regn", "sol", "namn"];
/**
 * Slagen en plats kan ha: namn för en, namn för flera, engelska för en, engelska för flera, och färgen motorn ritade med. ⛔ Kartan ritar inte med den färgen: den
 * väljer ur temats palett (`SLAGFARG`). Den står kvar för att den hör till formatet.
 * @type {Record<string, [string, string, string, string, string]>}
 */
export const SLAG = {
  historia: ["Historia", "Historia", "History", "History", "#a8623a"],
  natur: ["Natur", "Natur", "Nature", "Nature", "#5c8a4a"],
  strand: ["Strand", "Stränder", "Beach", "Beaches", "#b8861f"],
  by: ["Samhälle", "Samhällen", "Village", "Villages", "#8a7562"],
  museum: ["Museum", "Museer", "Museum", "Museums", "#7d5c9e"],
  fyr: ["Fyr", "Fyrar", "Lighthouse", "Lighthouses", "#c4553f"],
  hamn: ["Hamn", "Hamnar", "Harbour", "Harbours", "#33799c"],
  motesplats: ["Mötesplats", "Mötesplatser", "Meeting place", "Meeting places", "#24806f"],
  familj: ["Familj", "Familj", "Family", "Family", "#c05a86"],
  kyrka: ["Kyrka", "Kyrkor", "Church", "Churches", "#5a6bb0"],
  boende: ["Boende", "Boende", "Accommodation", "Accommodation", "#2f6f86"],
  mat: ["Mat", "Mat", "Food", "Food", "#b5542f"],
  plats: ["Plats", "Platser", "Place", "Places", "#66716a"]
};
/**
 * Lager ur kartrutorna (OpenStreetMap, i OpenMapTiles form). `min` är den zoom där de finns i rutorna. punkt: [klasser, underklasser eller null], linje: [klasser,
 * underklasser], yta: [lager i rutan, klasser]. Ritas av `kartlager.js`.
 * @type {Record<string, any>}
 */
export const KARTLAGER = {
  reservat: { g: "natur", sv: ["Naturreservat", "Naturreservat"], en: ["Nature reserve", "Nature reserves"], ikon: "natur", farg: "#4f8a4d", min: 8, yta: ["park", ["nature_reserve", "protected_area", "conservation", "wildlife_refuge", "national_park"]] },
  badplatser: { g: "natur", sv: ["Badplats", "Badplatser"], en: ["Bathing place", "Bathing places"], ikon: "bad", farg: "#1f86a8", min: 14, punkt: [["swimming"], null] },
  stigar: { g: "natur", sv: ["Stig", "Stigar"], en: ["Trail", "Trails"], ikon: "stig", farg: "#8a6a35", min: 13, linje: [["path", "track"], ["path", "footway", "bridleway", "track", ""]] },
  utsikt: { g: "natur", sv: ["Utsiktsplats", "Utsiktsplatser"], en: ["Viewpoint", "Viewpoints"], ikon: "utsikt", farg: "#6f7f35", min: 14, punkt: [["attraction"], ["viewpoint"]] },
  sevardheter: { g: "natur", sv: ["Sevärdhet", "Sevärdheter"], en: ["Sight", "Sights"], ikon: "historia", farg: "#a8623a", min: 14, punkt: [["attraction", "castle", "monument", "museum"], ["attraction", "ruins", "castle", "monument", "museum", "fort"]] },
  camping: { g: "natur", sv: ["Camping", "Campingplatser"], en: ["Campsite", "Campsites"], ikon: "camping", farg: "#3f7d5c", min: 14, punkt: [["campsite"], ["camp_site", "caravan_site"]] },
  lekplatser: { g: "natur", sv: ["Lekplats", "Lekplatser"], en: ["Playground", "Playgrounds"], ikon: "lekplats", farg: "#c05a86", min: 14, punkt: [["playground"], null] },
  idrott: { g: "natur", sv: ["Idrott", "Idrott"], en: ["Sports", "Sports"], ikon: "idrott", farg: "#4a6fb0", min: 14, punkt: [["pitch", "sports_centre", "athletics", "stadium", "golf", "skateboard", "ice_rink"], null] },
  buss: { g: "infrastruktur", sv: ["Busshållplats", "Busshållplatser"], en: ["Bus stop", "Bus stops"], ikon: "buss", farg: "#2f6fa8", min: 14, punkt: [["bus"], null] },
  farjor: { g: "infrastruktur", sv: ["Färjeläge", "Färjor"], en: ["Ferry terminal", "Ferries"], ikon: "farja", farg: "#1f6d8c", min: 7, punktmin: 12, punkt: [["ferry_terminal"], null], linje: [["ferry"], null] },
  jarnvag: { g: "infrastruktur", sv: ["Station", "Järnväg och stationer"], en: ["Station", "Railways and stations"], ikon: "tag", farg: "#7a4f8f", min: 9, punktmin: 13, punkt: [["railway"], ["station", "halt", "tram_stop", "subway"]], linje: [["rail", "transit"], null], omFinns: true },
  cykel: { g: "infrastruktur", sv: ["Cykelväg", "Cykelvägar"], en: ["Cycleway", "Cycleways"], ikon: "cykel", farg: "#2d8a5f", min: 13, linje: [["path"], ["cycleway"]] },
  laddning: { g: "infrastruktur", sv: ["Laddstation", "Laddstationer"], en: ["Charging station", "Charging stations"], ikon: "laddning", farg: "#2f8f6a", min: 14, punkt: [["fuel"], ["charging_station"]] },
  bensin: { g: "infrastruktur", sv: ["Bensinstation", "Bensinstationer"], en: ["Petrol station", "Petrol stations"], ikon: "bensin", farg: "#8a5a3a", min: 14, punkt: [["fuel"], ["fuel"]] },
  parkering: { g: "infrastruktur", sv: ["Parkering", "Parkering"], en: ["Parking", "Parking"], ikon: "parkering", farg: "#4169a8", min: 14, punkt: [["parking"], null] },
  flyg: { g: "infrastruktur", sv: ["Flygplats", "Flygplatser"], en: ["Airport", "Airports"], ikon: "flyg", farg: "#5f6f86", min: 9, punkt: [["international", "public", "regional", "other", "private"], null], ur: "aerodrome_label" },
  sjukvard: { g: "samhalle", sv: ["Sjukvård", "Sjukvård"], en: ["Health care", "Health care"], ikon: "sjukvard", farg: "#c23f4a", min: 14, punkt: [["hospital", "doctors", "clinic"], null] },
  apotek: { g: "samhalle", sv: ["Apotek", "Apotek"], en: ["Pharmacy", "Pharmacies"], ikon: "apotek", farg: "#2f8a55", min: 14, punkt: [["pharmacy"], null] },
  polis: { g: "samhalle", sv: ["Polis", "Polis"], en: ["Police", "Police"], ikon: "polis", farg: "#2d4f91", min: 14, punkt: [["police"], null] },
  raddning: { g: "samhalle", sv: ["Brandstation", "Brandstationer"], en: ["Fire station", "Fire stations"], ikon: "raddning", farg: "#c4532d", min: 14, punkt: [["fire_station"], null] },
  skolor: { g: "samhalle", sv: ["Skola", "Skolor och förskolor"], en: ["School", "Schools"], ikon: "skola", farg: "#9a7420", min: 14, punkt: [["school", "college"], null] },
  bibliotek: { g: "samhalle", sv: ["Bibliotek", "Bibliotek"], en: ["Library", "Libraries"], ikon: "bibliotek", farg: "#7d5c9e", min: 14, punkt: [["library"], ["library"]] },
  myndigheter: { g: "samhalle", sv: ["Samhällshus", "Kommun och domstol"], en: ["Public building", "Public buildings"], ikon: "myndighet", farg: "#5b6470", min: 14, punkt: [["town_hall"], ["townhall", "courthouse", "community_centre"]] },
  toaletter: { g: "samhalle", sv: ["Toalett", "Toaletter"], en: ["Toilet", "Toilets"], ikon: "toalett", farg: "#4f7480", min: 14, punkt: [["toilets"], null] },
  atervinning: { g: "samhalle", sv: ["Återvinning", "Återvinning"], en: ["Recycling", "Recycling"], ikon: "atervinning", farg: "#4f7f3a", min: 14, punkt: [["recycling"], null] }
};
/** Väderlagren. Ritas av `KartaVader.jsx`. @type {Record<string, any>} */
export const VADERLAGER = { vind: { sv: "Vind", en: "Wind", ikon: "vind" }, effekter: { sv: "Regn, snö och dimma", en: "Rain, snow and fog", ikon: "regn" }, ljus: { sv: "Ljus efter klockan", en: "Light by the clock", ikon: "sol" } };
/** Grupperna i panelen Lager: svenska, engelska. @type {Record<string, [string, string]>} */
export const GRUPPER = { platser: ["Platser", "Places"], natur: ["Natur och fritid", "Nature and leisure"], infrastruktur: ["Infrastruktur", "Infrastructure"], samhalle: ["Samhälle och skydd", "Community and safety"], vader: ["Väder", "Weather"] };
export const STANDARD = /* @__PURE__ */ Object.keys(GRUPPER);
const GAMLA = ["platser", "ortnamn", "hus"];
const FALT = ["titel", "underrubrik", "sprak", "tidszon", "vaderplats", "start", "inflygning", "oversikt", "vy", "platser", "plan", "rundtur", "lager", "grupper", "egnaslag", "utseende"];
const PLANFALT = ["nar", "rubrik", "text", "plats", "status"];
const PLATSFALT = ["id", "namn", "slag", "lon", "lat", "text", "lank", "kalla", "hamtad", "matvarden", "status"];

/** En plats status (#1842): klar ritas som bock, oppen som frågetecken och stangd som kryss. Fältet är valfritt. */
export const STATUS = /* @__PURE__ */ Object.freeze(["klar", "oppen", "stangd"]);

/** Taken. En karta över dem prövas inte tyst kortare: det står i svaret. */
export const TAK = { platser: 500, perBesked: 200, namn: 120, text: 600, kalla: 160, id: 80, plan: 100, nar: 40 };
/** @param {any} v @returns {boolean} */
const obj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
/** @param {any} v @returns {any[]} */
const lista = (v) => Array.isArray(v) ? v : [];
/** @param {any} o @param {string} k @returns {boolean} */
const egen = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/** @param {any} v @returns {number | null} */
const talet = (v) => {
  if (typeof v === "string" && v.trim()) v = Number(v.replace(",", "."));
  return typeof v === "number" && isFinite(v) ? v : null;
};
/** @param {any} v @returns {string} */
const str = (v) => typeof v === "string" ? v.trim() : typeof v === "number" && isFinite(v) ? String(v) : "";
/** @param {any} v */
const arFarg = (v) => /^#[0-9a-f]{6}$/i.test(str(v));
/** Avståndet i km. @param {number[]} a @param {number[]} b */
const km = (a, b) => Math.hypot((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * Math.PI / 180), b[1] - a[1]) * 111.2;
/**
 * En länk som får bli klickbar: https, utan användarnamn och lösenord. Allt annat ger `null`.
 * @param {any} v
 * @returns {string | null}
 */
export const httpsLank = (v) => {
  try {
    const u = new URL(str(v));
    return u.protocol === "https:" && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
};
/** @param {any} v @returns {string} */
const kort = (v) => {
  const s = str(v) || JSON.stringify(v) || String(v);
  return s.length > 40 ? s.slice(0, 40) + "..." : s;
};
/** @param {any} lon @param {any} lat @param {string} vad @param {string[]} fel @returns {[number, number] | null} */
function punkten(lon, lat, vad, fel) {
  if (typeof lon !== "number" || typeof lat !== "number") fel.push(`${vad}: longitud och latitud ska vara två tal, till exempel "lon": 18.29, "lat": 57.64.`);
  lon = talet(lon);
  lat = talet(lat);
  if (lon === null || lat === null) return null;
  if (Math.abs(lat) > 85 || Math.abs(lon) > 180) {
    fel.push(`${vad}: longitud ${lon} och latitud ${lat} ligger utanför kartan.`);
    return null;
  }
  return [lon, lat];
}
/** En plats. Ger tillbaka en ren plats, eller null om den inte går att visa. @param {any} p @param {string} vad @param {Record<string, number>} slagen @param {string[]} fel @param {string[]} tips @param {boolean} strang @returns {Kartplats | null} */
function provaPlats(p, vad, slagen, fel, tips, strang) {
  if (!obj(p)) {
    fel.push(`${vad}: är inte ett objekt.`);
    return null;
  }
  const namn = str(p.namn).slice(0, TAK.namn);
  if (namn) vad += ` (${kort(namn)})`;
  for (const k of Object.keys(p)) if (!PLATSFALT.includes(k)) (strang ? fel : tips).push(`${vad}: "${kort(k)}" är inget en plats kan ha.`);
  if (!namn) fel.push(`${vad}: namnet saknas.`);
  if (str(p.namn).length > TAK.namn) fel.push(`${vad}: namnet är längre än ${TAK.namn} tecken.`);
  const c = punkten(p.lon, p.lat, vad, fel);
  if (egen(p, "text") && typeof p.text !== "string") fel.push(`${vad}: texten ska vara text.`);
  const text = str(p.text);
  if (!text) tips.push(`${vad}: har ingen text.`);
  else if (text.length > TAK.text) fel.push(`${vad}: texten är ${text.length} tecken, högst ${TAK.text} får plats.`);
  else if (text.length > 220) tips.push(`${vad}: texten är ${text.length} tecken. Högst två korta meningar läser bäst.`);
  if (/[\u2013\u2014]/.test(text + namn)) tips.push(`${vad}: texten har ett långt tankstreck. Skriv om med komma eller punkt.`);
  let slag = str(p.slag) || "plats";
  if (!egen(slagen, slag)) {
    (strang ? fel : tips).push(`${vad}: slaget "${kort(slag)}" finns inte. Välj bland ${Object.keys(slagen).join(", ")}, eller lägg till det i egnaslag.`);
    slag = "plats";
  }
  let lank = "";
  if (str(p.lank)) {
    lank = httpsLank(p.lank) || "";
    if (!lank) fel.push(`${vad}: länken ska börja med https://.`);
  }
  const id = str(p.id);
  if (id.length > TAK.id) fel.push(`${vad}: id är längre än ${TAK.id} tecken.`);
  if (str(p.kalla).length > TAK.kalla) fel.push(`${vad}: källan är längre än ${TAK.kalla} tecken.`);
  let hamtad = str(p.hamtad);
  if (hamtad && (!/^\d{4}-\d{2}-\d{2}$/.test(hamtad) || isNaN(Date.parse(hamtad)))) {
    fel.push(`${vad}: hamtad ska vara ett datum, till exempel 2026-12-27.`);
    hamtad = "";
  }
  const mv = p.matvarden;
  if (mv !== undefined && mv !== null && !arMatvarden(mv)) fel.push(`${vad}: matvarden ska vara källans id och mätvärdets nyckel, till exempel {"kalla": "hus1", "visa": "temperature"}.`);
  const status = str(p.status);
  if (status && !STATUS.includes(status)) fel.push(`${vad}: status ska vara klar, oppen eller stangd.`);
  if (!namn || !c) return null;
  /** @type {Kartplats} */
  const r = { id: id.slice(0, TAK.id), namn, slag, lon: c[0], lat: c[1] };
  if (text) r.text = text.slice(0, TAK.text);
  if (lank) r.lank = lank;
  if (str(p.kalla)) r.kalla = str(p.kalla).slice(0, TAK.kalla);
  if (hamtad) r.hamtad = hamtad;
  if (arMatvarden(mv)) r.matvarden = { kalla: mv.kalla, visa: mv.visa };
  if (STATUS.includes(status)) r.status = /** @type {KartStatus} */ (status);
  return r;
}
/* Mätvärden på en plats (cllp/lifehub.app#1834): vilken källa i StreamHub och vilket värde som visas. Själva värdet står aldrig i kartan. Formerna är StreamHubs för
   källans id och värdets nyckel. */
const KALLAID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/, NYCKEL = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/;
/** @param {any} m */
const arMatvarden = (m) => obj(m) && Object.keys(m).every((k) => k === "kalla" || k === "visa") && typeof m.kalla === "string" && KALLAID.test(m.kalla) && typeof m.visa === "string" && NYCKEL.test(m.visa);
/** Longitud och latitud ombytta är det vanligaste felet. @param {Kartplats[]} platser @param {Kartplats[]} mot @param {string[]} fel @param {string[]} tips */
function ombytta(platser, mot, fel, tips) {
  const alla = mot.concat(platser);
  if (alla.length < 3) return;
  const med = (/** @type {(p: Kartplats) => number} */ f) => alla.map(f).sort((a, b) => a - b)[alla.length >> 1], m = [med((p) => p.lon), med((p) => p.lat)];
  const av = alla.map((p) => km(m, [p.lon, p.lat])), typ = [...av].sort((a, b) => a - b)[alla.length >> 1];
  for (const p of platser) {
    const d = km(m, [p.lon, p.lat]);
    if (d <= Math.max(60, typ * 8)) continue;
    if (d > 200 && Math.abs(p.lon) <= 85 && km(m, [p.lat, p.lon]) < d / 4) fel.push(`${p.namn}: ligger ${Math.round(d)} km från de andra platserna. Longitud och latitud ser ut att vara ombytta.`);
    else tips.push(`${p.namn}: ligger ${Math.round(d)} km från de andra platserna. Kontrollera läget.`);
  }
}
/** @param {any} v @param {string} vad @param {string[]} fel @param {boolean} krav @param {string[]} [extra] @returns {any} */
function provaVy(v, vad, fel, krav, extra = []) {
  if (v === undefined || v === null) return null;
  if (!obj(v)) {
    fel.push(`${vad}: ska vara ett objekt med center och zoom.`);
    return null;
  }
  /** @type {any} */
  const r = {};
  if (v.center !== undefined) {
    if (!Array.isArray(v.center) || v.center.length !== 2) fel.push(`${vad}: center ska vara [longitud, latitud].`);
    else {
      const c = punkten(v.center[0], v.center[1], vad, fel);
      if (c) r.center = c;
    }
  } else if (krav) fel.push(`${vad}: center saknas.`);
  for (const [k, a, b] of /** @type {[string, number, number][]} */ ([["zoom", 2, 19], ["pitch", 0, 75], ["bearing", -360, 360]])) if (v[k] !== undefined) {
    const t = talet(v[k]);
    if (typeof v[k] !== "number" || t === null || t < a || t > b) fel.push(`${vad}: ${k} ska vara ett tal mellan ${a} och ${b}.`);
    if (t !== null) r[k] = Math.min(b, Math.max(a, t));
  }
  for (const k of Object.keys(v)) if (!["center", "zoom", "pitch", "bearing", ...extra].includes(k)) fel.push(`${vad}: "${kort(k)}" är inget en vy kan ha.`);
  return r.center || !krav ? r : null;
}
/** Slagen som finns i en karta: de färdiga och de egna. @param {Record<string, any>} [egna] @returns {Record<string, number>} */
export const slagen = (egna) => {
  /** @type {Record<string, number>} */
  const s = {};
  for (const k in SLAG) s[k] = 1;
  for (const k in egna) s[k] = 1;
  return s;
};
/**
 * Prövar hela beskrivningen. `karta` är alltid användbar: det som är fel är borttaget och står i `fel`. `tips` är det som går att visa men som läser bättre annorlunda.
 *
 * @param {any} j
 * @returns {{ fel: string[], tips: string[], karta: Kartbeskrivning }}
 */
export function provaKarta(j) {
  /** @type {string[]} */
  const fel = [];
  /** @type {string[]} */
  const tips = [];
  /** @type {any} */
  const K = { titel: "", platser: [], rundtur: [], lager: {}, egnaslag: {}, utseende: {}, vy: "2d", grupper: null };
  if (!obj(j)) {
    fel.push("Innehållet ska vara ett objekt med titel och platser.");
    return { fel, tips, karta: K };
  }
  for (const k of Object.keys(j)) if (!FALT.includes(k)) tips.push(`"${kort(k)}" är inget kartan känner till och visas inte.`);
  K.titel = str(j.titel).slice(0, TAK.namn);
  if (!K.titel) fel.push("Titeln saknas.");
  if (str(j.titel).length > TAK.namn) fel.push(`Titeln är längre än ${TAK.namn} tecken.`);
  if (str(j.underrubrik)) K.underrubrik = str(j.underrubrik).slice(0, 200);
  if (/[\u2013\u2014]/.test(K.titel + (K.underrubrik || ""))) tips.push("Rubriken har ett långt tankstreck. Skriv om med komma eller punkt.");
  if (j.sprak !== undefined) {
    if (["sv", "en"].includes(j.sprak)) K.sprak = j.sprak;
    else fel.push('sprak ska vara "sv" eller "en".');
  }
  if (j.tidszon !== undefined) try {
    new Intl.DateTimeFormat("sv", { timeZone: str(j.tidszon) || "?" });
    K.tidszon = str(j.tidszon);
  } catch {
    fel.push(`Tidszonen "${kort(j.tidszon)}" finns inte. Skriv till exempel Europe/Stockholm.`);
  }
  if (j.vy !== undefined) {
    if (j.vy === "2d" || j.vy === "3d") K.vy = j.vy;
    else fel.push('vy ska vara "2d" eller "3d".');
  }
  if (j.utseende !== undefined) {
    if (!obj(j.utseende)) fel.push("utseende ska vara ett objekt.");
    else {
      for (const k of ["tak", "vagg"]) if (j.utseende[k] !== undefined) {
        if (arFarg(j.utseende[k])) K.utseende[k] = j.utseende[k];
        else fel.push(`utseende: ${k} ska vara en färg som #b87656.`);
      }
      if (j.utseende.lage !== undefined) {
        if (["ljust", "morkt", "auto"].includes(j.utseende.lage)) K.utseende.lage = j.utseende.lage;
        else fel.push('utseende: lage ska vara "ljust", "morkt" eller "auto".');
      }
    }
  }
  if (j.egnaslag !== undefined) {
    if (!obj(j.egnaslag)) fel.push("egnaslag ska vara ett objekt.");
    else for (const k of Object.keys(j.egnaslag)) {
      const s = j.egnaslag[k], vad = `Det egna slaget "${kort(k)}"`;
      if (!/^[a-z0-9-]{1,40}$/.test(k) || egen(KARTLAGER, k) || egen(VADERLAGER, k) || GAMLA.includes(k)) {
        fel.push(`${vad}: namnet får bara ha små bokstäver a till z, siffror och bindestreck, och får inte vara ett lager som redan finns.`);
        continue;
      }
      if (!obj(s) || !str(s.namn)) {
        fel.push(`${vad}: namn saknas.`);
        continue;
      }
      if (s.farg !== undefined && !arFarg(s.farg)) fel.push(`${vad}: färgen ska skrivas som #b58ac0.`);
      if (s.ikon !== undefined && !IKONER.includes(s.ikon)) fel.push(`${vad}: ikonen finns inte. Välj bland ${IKONER.join(", ")}.`);
      K.egnaslag[k] = { namn: str(s.namn).slice(0, 60), farg: arFarg(s.farg) ? s.farg : SLAG.plats[4], ikon: IKONER.includes(s.ikon) ? s.ikon : "plats" };
    }
  }
  const sl = slagen(K.egnaslag);
  /** @type {Set<string>} */
  const id = new Set();
  if (j.platser !== undefined && !Array.isArray(j.platser)) fel.push("platser ska vara en lista.");
  if (!lista(j.platser).length) fel.push("Det finns inga platser.");
  if (lista(j.platser).length > TAK.platser) fel.push(`Det finns ${j.platser.length} platser, högst ${TAK.platser} får plats.`);
  lista(j.platser).slice(0, TAK.platser).forEach((p, i) => {
    const r = provaPlats(p, `Plats ${i + 1}`, sl, fel, tips, false);
    if (!r) return;
    if (!r.id) {
      tips.push(`Plats ${i + 1} (${kort(r.namn)}): saknar id, så rundturen kan inte peka på den och den går inte att byta ut.`);
      r.id = "plats-" + (i + 1);
    } else if (id.has(r.id)) fel.push(`Plats ${i + 1} (${kort(r.namn)}): id "${kort(r.id)}" används två gånger.`);
    for (let n = 2, bas = r.id.slice(0, TAK.id - 6); id.has(r.id); n++) r.id = bas + "-" + n;
    id.add(r.id);
    K.platser.push(r);
  });
  const utan = K.platser.filter((/** @type {Kartplats} */ p) => !p.kalla).length;
  if (utan) tips.push(`${utan} av ${K.platser.length} platser saknar källa. Kortet säger då att källan inte är angiven.`);
  ombytta(K.platser, [], fel, tips);
  for (const [k, vad] of [["start", "Startvyn"], ["inflygning", "Inflygningen"], ["oversikt", "Översikten"]]) {
    const v = provaVy(j[k], vad, fel, true);
    if (v) K[k] = v;
  }
  if (j.vaderplats !== undefined) {
    if (!obj(j.vaderplats)) fel.push("vaderplats ska vara ett objekt med namn, lon och lat.");
    else {
      const c = punkten(j.vaderplats.lon, j.vaderplats.lat, "Väderplatsen", fel);
      if (c) K.vaderplats = { namn: str(j.vaderplats.namn).slice(0, 60), lon: c[0], lat: c[1] };
    }
  }
  /* planen: raderna bredvid kartan. Valfri, så en gammal karta prövas som förut. */
  if (j.plan !== undefined && !Array.isArray(j.plan)) fel.push("plan ska vara en lista.");
  if (lista(j.plan).length > TAK.plan) fel.push(`Planen har ${j.plan.length} rader, högst ${TAK.plan} får plats.`);
  lista(j.plan).slice(0, TAK.plan).forEach((r, i) => {
    let vad = `Planens rad ${i + 1}`;
    if (!obj(r)) return fel.push(`${vad}: är inte ett objekt.`);
    const rubrik = str(r.rubrik);
    if (rubrik) vad += ` (${kort(rubrik)})`;
    for (const k of Object.keys(r)) if (!PLANFALT.includes(k)) tips.push(`${vad}: "${kort(k)}" är inget en rad i planen kan ha.`);
    if (!rubrik) return fel.push(`${vad}: rubriken saknas.`);
    if (rubrik.length > TAK.namn) fel.push(`${vad}: rubriken är längre än ${TAK.namn} tecken.`);
    /** @type {Planrad} */
    const v = { rubrik: rubrik.slice(0, TAK.namn) };
    const nar = str(r.nar);
    if (nar.length > TAK.nar) fel.push(`${vad}: nar är längre än ${TAK.nar} tecken. Skriv till exempel "23 till 25 jan".`);
    if (nar) v.nar = nar.slice(0, TAK.nar);
    const text = str(r.text);
    if (text.length > TAK.text) fel.push(`${vad}: texten är ${text.length} tecken, högst ${TAK.text} får plats.`);
    if (text) v.text = text.slice(0, TAK.text);
    if (/[\u2013\u2014]/.test(nar + rubrik + text)) tips.push(`${vad}: har ett långt tankstreck. Skriv om med komma, punkt eller "till".`);
    if (str(r.plats)) {
      if (id.has(str(r.plats))) v.plats = str(r.plats);
      else fel.push(`${vad}: platsen "${kort(r.plats)}" finns inte.`);
    }
    if (str(r.status)) {
      if (STATUS.includes(str(r.status))) v.status = /** @type {KartStatus} */ (str(r.status));
      else fel.push(`${vad}: status ska vara klar, oppen eller stangd.`);
    }
    (K.plan ??= []).push(v);
  });
  if (j.rundtur !== undefined && !Array.isArray(j.rundtur)) fel.push("rundtur ska vara en lista.");
  lista(j.rundtur).slice(0, 60).forEach((s, i) => {
    const vad = `Rundturens stopp ${i + 1}`;
    if (!obj(s)) return fel.push(`${vad}: är inte ett objekt.`);
    const v = provaVy(s, vad, fel, false, ["plats", "namn", "text", "klockan", "sekunder"]) || {};
    let ok = true;
    if (s.plats !== undefined) {
      if (id.has(str(s.plats))) v.plats = str(s.plats);
      else {
        fel.push(`${vad}: platsen "${kort(s.plats)}" finns inte.`);
        ok = !!v.center;
      }
    } else if (!v.center) {
      fel.push(`${vad}: saknar både plats och center.`);
      ok = false;
    }
    if (str(s.klockan)) {
      if (s.klockan === "dag" || /^([01]?\d|2[0-3])[:.][0-5]\d$/.test(str(s.klockan))) v.klockan = str(s.klockan);
      else fel.push(`${vad}: klockan "${kort(s.klockan)}" ska skrivas som 17:30, eller dag.`);
    }
    if (s.sekunder !== undefined) {
      const t = talet(s.sekunder);
      if (t === null || t < 2 || t > 60) fel.push(`${vad}: sekunder ska vara ett tal mellan 2 och 60.`);
      else v.sekunder = t;
    }
    if (str(s.namn)) v.namn = str(s.namn).slice(0, TAK.namn);
    if (str(s.text)) v.text = str(s.text).slice(0, TAK.text);
    else if (!v.plats) tips.push(`${vad}: har ingen text.`);
    if (ok) K.rundtur.push(v);
  });
  /* grupperna i lagermenyn */
  const lagerfinns = (/** @type {string} */ k) => egen(KARTLAGER, k) || egen(VADERLAGER, k) || egen(sl, k);
  if (j.grupper !== undefined) {
    if (!Array.isArray(j.grupper)) fel.push("grupper ska vara en lista.");
    else {
      K.grupper = [];
      const gi = new Set(), li = new Set();
      j.grupper.slice(0, 20).forEach((/** @type {any} */ g, /** @type {number} */ i) => {
        const vad = `Grupp ${i + 1}`;
        if (typeof g === "string") {
          if (!STANDARD.includes(g)) return fel.push(`${vad}: "${kort(g)}" finns inte. Välj bland ${STANDARD.join(", ")}, eller skriv en egen grupp.`);
          if (gi.has(g)) return fel.push(`${vad}: "${g}" står två gånger.`);
          gi.add(g);
          return K.grupper.push(g);
        }
        if (!obj(g)) return fel.push(`${vad}: ska vara ett namn på en standardgrupp eller ett objekt.`);
        const gid = str(g.id);
        if (!/^[a-z0-9-]{1,40}$/.test(gid)) return fel.push(`${vad}: id saknas eller har andra tecken än a till z, siffror och bindestreck.`);
        if (gi.has(gid)) return fel.push(`${vad}: "${gid}" står två gånger.`);
        gi.add(gid);
        if (!str(g.namn) && !STANDARD.includes(gid)) fel.push(`${vad} (${gid}): namn saknas.`);
        if (!Array.isArray(g.lager) || !g.lager.length) fel.push(`${vad} (${gid}): lager saknas.`);
        /** @type {any} */
        const r = { id: gid, lager: [] };
        if (str(g.namn)) r.namn = str(g.namn).slice(0, 60);
        if (g.oppen !== undefined) r.oppen = g.oppen === true;
        lista(g.lager).forEach((l) => {
          const o = obj(l), lid = o ? str(l.id) : str(l);
          if (li.has(lid)) return fel.push(`${vad} (${gid}): lagret "${kort(lid)}" står två gånger.`);
          if (!o) {
            if (!lagerfinns(lid)) return fel.push(`${vad} (${gid}): lagret "${kort(lid)}" finns inte.`);
            li.add(lid);
            return r.lager.push(lid);
          }
          if (!/^[a-z0-9-]{1,40}$/.test(lid) || egen(KARTLAGER, lid) || egen(VADERLAGER, lid) || GAMLA.includes(lid)) return fel.push(`${vad} (${gid}): ett eget lager behöver ett eget id med små bokstäver a till z.`);
          const S = lista(l.slag).map(str);
          if (!str(l.namn) || !S.length || S.some((x) => !egen(sl, x))) return fel.push(`${vad} (${gid}): lagret "${lid}" ska ha namn och en lista slag som finns.`);
          li.add(lid);
          /** @type {any} */
          const e = { id: lid, namn: str(l.namn).slice(0, 60), slag: S };
          if (arFarg(l.farg)) e.farg = l.farg;
          if (IKONER.includes(l.ikon)) e.ikon = l.ikon;
          r.lager.push(e);
        });
        if (r.lager.length) K.grupper.push(r);
      });
    }
  }
  const egnaL = new Set((K.grupper || []).flatMap((/** @type {any} */ g) => obj(g) ? g.lager.filter(obj).map((/** @type {any} */ l) => l.id) : []));
  if (j.lager !== undefined) {
    if (!obj(j.lager)) fel.push('lager ska vara ett objekt, till exempel {"vind": true}.');
    else for (const k of Object.keys(j.lager)) {
      if (!GAMLA.includes(k) && !lagerfinns(k) && !egnaL.has(k)) fel.push(`lager: "${kort(k)}" finns inte.`);
      else if (typeof j.lager[k] !== "boolean") fel.push(`lager: ${k} ska vara true eller false.`);
      else K.lager[k] = j.lager[k];
    }
  }
  return { fel, tips, karta: K };
}

/**
 * Slagets färg ur temats palett (#1842). ⛔ BARA PALETTNAMN: motorns hex per slag (`SLAG`) var ett andra original bredvid temat. Tretton slag delar sex färger, och
 * ikonen i märket skiljer dem åt. Slag som ofta står på samma karta har olika färg.
 * @type {Readonly<Record<string, string>>}
 */
export const SLAGFARG = /* @__PURE__ */ Object.freeze({
  historia: "terrakotta",
  natur: "salvia",
  strand: "ockra",
  by: "lera",
  museum: "oliv",
  fyr: "terrakotta",
  hamn: "djuphav",
  motesplats: "oliv",
  familj: "ockra",
  kyrka: "djuphav",
  boende: "djuphav",
  mat: "terrakotta",
  plats: "lera",
});

/**
 * Beskrivningen som en GeoJSON-samling, så att kartan har EN ritare (#1842): en karta ur Kartor, en delad karta, agentens GeoJSON och en rutt går samma väg.
 *
 * ⛔ TAR DET `provaKarta` GAV, aldrig den råa beskrivningen: prövningen står före ritningen. Slaget blir samlingens `typ`, och lagren får slagets namn, ikon och
 * färg. Ett eget slags färg är beskrivningens (`#rrggbb`, prövad), och står som värde, aldrig som stiltext.
 *
 * @param {Kartbeskrivning} karta `karta` ur svaret från `provaKarta`.
 * @param {string} [sprak]
 * @returns {import("./geojson.js").KartaSamling}
 */
export function beskrivningTillSamling(karta, sprak = "sv") {
  const en = sprak === "en" ? 2 : 0;
  const med = new Set(karta.platser.map((p) => p.slag));
  const ordning = [...Object.keys(SLAG), ...Object.keys(karta.egnaslag).filter((k) => !egen(SLAG, k))].filter((k) => med.has(k));
  return {
    type: "FeatureCollection",
    features: karta.platser.map((p) => {
      /** @type {Record<string, unknown>} */
      const properties = { id: p.id, namn: p.namn, typ: p.slag };
      if (p.text) properties.beskrivning = p.text;
      for (const falt of /** @type {const} */ (["lank", "kalla", "hamtad", "status"])) if (p[falt]) properties[falt] = p[falt];
      return { type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties };
    }),
    karta: {
      titel: karta.titel,
      beskrivning: karta.underrubrik ?? "",
      fel: [],
      lager: ordning.map((typ) => {
        const eget = egen(karta.egnaslag, typ) ? karta.egnaslag[typ] : null;
        if (eget) return { typ, etikett: eget.namn, enskild: eget.namn, farg: eget.farg === SLAG.plats[4] ? SLAGFARG.plats : eget.farg, ikon: eget.ikon };
        return { typ, etikett: SLAG[typ][en + 1], enskild: SLAG[typ][en], farg: SLAGFARG[typ], ikon: typ };
      }),
    },
    // Kartans egna vyer (`oversikt`, `start`). Finns de inte räknas vyn ut ur platserna.
    vyer: { ...(karta.oversikt ? { oversikt: karta.oversikt } : {}), ...(karta.start ? { start: karta.start } : {}) },
    // Det som inte är platser: planen, rundturen, vädrets plats och vad som är på från början. Prövat här, ritat av vyn.
    mer: { plan: karta.plan ?? [], rundtur: rundturen(karta), lager: karta.lager, grupper: karta.grupper, vy: karta.vy, tidszon: karta.tidszon, vaderplats: karta.vaderplats, tak: karta.utseende.tak, vagg: karta.utseende.vagg },
  };
}

/**
 * Rundturens stopp med platsens läge, namn och text ifyllda. Ett stopp utan läge finns inte.
 * @param {Kartbeskrivning} karta @returns {Turstopp[]}
 */
function rundturen(karta) {
  const per = new Map(karta.platser.map((p) => [p.id, p]));
  return karta.rundtur.map((s) => {
    const p = per.get(s.plats);
    return { ...s, center: s.center ?? (p ? [p.lon, p.lat] : null), namn: s.namn ?? p?.namn ?? "", text: s.text ?? p?.text ?? "" };
  }).filter((s) => s.center);
}

/**
 * Värdena appen skickar in för platserna (`varden`, cllp/lifehub.app#1834): färdiga texter, formaterade av appen. De står aldrig i kartans innehåll. Det som inte har
 * rätt form hoppas över, så att ett trasigt värde aldrig stoppar kartan.
 *
 * @typedef {{ id: string, varde?: string, tyst?: string, rader: { namn: string, text: string }[], nar?: string }} Kartvarde
 * @param {unknown} varden
 * @returns {Map<string, Kartvarde>}
 */
export function provaVarden(varden) {
  const ord = (/** @type {any} */ v, /** @type {number} */ max) => v === undefined || (typeof v === "string" && v.length <= max);
  const arVarde = (/** @type {any} */ x) =>
    obj(x) &&
    typeof x.id === "string" &&
    ord(x.varde, 40) &&
    ord(x.tyst, 20) &&
    ord(x.nar, 200) &&
    Array.isArray(x.rader) &&
    x.rader.length <= 20 &&
    x.rader.every((/** @type {any} */ r) => obj(r) && typeof r.namn === "string" && r.namn.length <= 60 && typeof r.text === "string" && r.text.length <= 60);
  return new Map(lista(varden).slice(0, TAK.platser).filter(arVarde).map((x) => [x.id, x]));
}
