/**
 * GeoJSON-läsningen, utan kartans kod (cllp/ops-framework#596, efter 0.228.0).
 *
 * ══ ⛔ VARFÖR EN EGEN FIL ══════════════════════════════════════════════════════════════════════════════════════════
 *
 * Biblioteket frågar om en `.json` är en karta (`arKartfil` i `bibliotek.js`), och svaret är om `lasGeojson` godtar texten. Från 0.228.0 importerade
 * `bibliotek.js` `lasGeojson` ur `karta.js`, och eftersom `bibliotek.js` ligger i appens startfil kom HELA `karta.js` med: stilen, penslarna, popupen,
 * kartlänkarna och krediterna, för en kontroll som bara läser JSON. lifehub.app höjde sitt tak med 2 999 byte gzip för ompinningen till 0.228.0
 * (`check-jsstorlek`, granskningen av cllp/lifehub.app#839) och skrev det som en temporär åtgärd med det här ärendet som spår.
 *
 * Här står bara det läsningen behöver: formen (FeatureCollection, Feature, en geometri), kartans huvud och paletten som huvudets färger prövas mot.
 * `karta.js` importerar härifrån och ger samma namn vidare, så kartans kontrakt har ETT hem (regel 2) och ingen anropare behövde ändras.
 *
 * ⛔ INGEN KARTKOD HÄR. Ingen stil, ingen DOM och inga adresser till kartleverantörerna. Det som läggs till här hamnar i varje apps startfil, och
 * `check:delbarhet` mäter att en startfil som importerar `arKartfil` inte får med sig `karta.js`, också när en lat sida använder kartan (rött om `kartansLager` följer med).
 */

/**
 * @typedef {{ type: "Feature", id?: string | number, geometry: { type: string, coordinates?: unknown, geometries?: unknown[] } | null, properties?: Record<string, unknown> }} KartaFeature
 * @typedef {{ typ: string, etikett: string, farg: string, enskild?: string, ikon?: string }} KartaLagerHuvud `farg` är ett palettnamn. Bara ett eget slag ur en prövad kartbeskrivning (`kartbeskrivning.js`) bär `#rrggbb`, och `enskild` och `ikon` kommer därifrån.
 * @typedef {{ titel: string, beskrivning: string, lager: KartaLagerHuvud[], fel: string[] }} KartaHuvud
 * @typedef {{ type: "FeatureCollection", features: KartaFeature[], karta?: KartaHuvud, vyer?: { oversikt?: import("./kartbeskrivning.js").Kartvy, start?: import("./kartbeskrivning.js").Kartvy }, mer?: Kartmer }} KartaSamling
 * @typedef {{ plan?: import("./kartbeskrivning.js").Planrad[], rundtur?: import("./kartbeskrivning.js").Turstopp[], lager?: Record<string, boolean>, grupper?: any[] | null, vy?: "2d" | "3d", tidszon?: string, vaderplats?: { namn: string, lon: number, lat: number }, tak?: string, vagg?: string }} Kartmer Det en beskrivning bär utöver platserna.
 */

/**
 * Objektens palett, i den ordning lagren får färg (0.258.0, cllp/lifehub.app#950).
 *
 * ⛔ SEX FÄRGER, INTE TRE. Förr valdes färgen ur `typ` med en summa av teckenkoder mot tre färger, så två lager kunde få samma färg
 * redan vid två typer, och Sardinienkartan har sex lager med innehåll (Fables granskning i #950, mätt i v10). Nu får lagren färg i
 * ordning: kartans huvud först, sedan i den ordning typerna först förekommer. Djuphav och oliv kommer ur kartmallen som CP har sett,
 * och lera finns redan som kartans tystare ton. Först efter sex lager börjar paletten om.
 */
export const KARTA_PALETT = Object.freeze(["salvia", "ockra", "terrakotta", "djuphav", "oliv", "lera"]);
export const PUNKTER = new Set(["Point", "MultiPoint"]);
const LINJER = new Set(["LineString", "MultiLineString"]);
export const YTOR = new Set(["Polygon", "MultiPolygon"]);
const KANDA = new Set([...PUNKTER, ...LINJER, ...YTOR]);

/**
 * GeoJSON ur ett objekt eller en JSON-sträng. Svarar en FeatureCollection, eller `ok: false` och ett felord (`json` eller `form`). Kastar inte: en fil en människa lagt in är inte ett programmeringsfel.
 *
 * @param {unknown} data
 * @returns {{ ok: true, samling: KartaSamling } | { ok: false, fel: "json" | "form" }}
 */
export function lasGeojson(data) {
  let varde = data;
  if (typeof data === "string") {
    try {
      varde = JSON.parse(data);
    } catch {
      return { ok: false, fel: "json" };
    }
  }
  const samling = tillSamling(varde);
  if (!samling) return { ok: false, fel: "form" };
  samling.karta = lasHuvud(/** @type {any} */ (varde)?.karta);
  return { ok: true, samling };
}

/**
 * Kartans huvud (0.258.0, cllp/lifehub.app#950): titel, beskrivning och lagren med etikett och färg, i fältet `karta` på samlingen.
 *
 * ⛔ HUVUDET ÄR VALFRITT. En vanlig GeoJSON utan huvud får ändå lager: varje `typ` blir ett lager med sitt värde som etikett
 * (`kartansLager`). Huvudet behövs bara för att byta etikett, färg eller ordning. Det är Fables ändring 1 i #950: lagret är `typ`,
 * inte ett nytt fält, eftersom två fält för samma sak glider isär (regel 2).
 *
 * ⛔ FÄRGEN ÄR ETT PALETTNAMN, ALDRIG EN HEX. En hex i datan hade varit ett andra original bredvid temat och sett fel ut i mörkt läge.
 * Det som inte går att använda står i `fel`, aldrig tyst (regel 5): ett okänt palettnamn, ett lager utan typ, och samma typ två gånger.
 *
 * @param {unknown} varde
 * @returns {KartaHuvud}
 */
export function lasHuvud(varde) {
  /** @type {KartaHuvud} */
  const huvud = { titel: "", beskrivning: "", lager: [], fel: [] };
  if (varde === undefined || varde === null) return huvud;
  if (typeof varde !== "object" || Array.isArray(varde)) {
    huvud.fel.push("huvud:form");
    return huvud;
  }
  const h = /** @type {Record<string, unknown>} */ (varde);
  huvud.titel = text(h.titel);
  huvud.beskrivning = text(h.beskrivning);
  if (h.lager === undefined) return huvud;
  if (!Array.isArray(h.lager)) {
    huvud.fel.push("lager:form");
    return huvud;
  }
  const sedda = new Set();
  for (const rad of h.lager) {
    const r = rad && typeof rad === "object" ? /** @type {Record<string, unknown>} */ (rad) : {};
    const typ = text(r.typ);
    if (!typ) {
      huvud.fel.push("lager:utan-typ");
      continue;
    }
    if (sedda.has(typ)) {
      huvud.fel.push(`lager:dubblett:${typ}`);
      continue;
    }
    sedda.add(typ);
    let farg = text(r.farg);
    if (farg && !KARTA_PALETT.includes(farg)) {
      huvud.fel.push(`farg:okand:${farg}`);
      farg = "";
    }
    huvud.lager.push({ typ, etikett: text(r.etikett) || typ, farg });
  }
  return huvud;
}

/**
 * @param {unknown} varde
 * @returns {KartaSamling | null}
 */
function tillSamling(varde) {
  if (!varde || typeof varde !== "object") return null;
  const post = /** @type {any} */ (varde);
  if (post.type === "FeatureCollection" && Array.isArray(post.features)) {
    return { type: "FeatureCollection", features: post.features.flatMap((/** @type {any} */ f) => dela(f)) };
  }
  if (post.type === "Feature") return { type: "FeatureCollection", features: dela(post) };
  if (KANDA.has(post.type) || post.type === "GeometryCollection") {
    return { type: "FeatureCollection", features: dela({ type: "Feature", geometry: post, properties: {} }) };
  }
  return null;
}

/**
 * Ett objekt blir en eller flera features. GeometryCollection delas, och en geometri som inte är punkt, linje eller yta släpps.
 *
 * ⛔ EN EGEN STACK, INTE REKURSION: en fil med hundratusen geometrisamlingar inuti varandra tömde anropsstacken och kastade (cllp/lifehub.app#884).
 *
 * @param {any} forsta
 * @returns {KartaFeature[]}
 */
function dela(forsta) {
  /** @type {KartaFeature[]} */
  const ut = [];
  /** @type {any[]} */
  const kvar = [forsta];
  while (kvar.length > 0) {
    const feature = kvar.pop();
    if (!feature || feature.type !== "Feature" || !feature.geometry) continue;
    const geometri = feature.geometry;
    const egenskaper = egenskaperAv(feature);
    if (geometri.type === "GeometryCollection" && Array.isArray(geometri.geometries)) {
      // Baklänges på stacken, så att delarna kommer ut i filens ordning.
      for (let i = geometri.geometries.length - 1; i >= 0; i -= 1) kvar.push({ type: "Feature", geometry: geometri.geometries[i], properties: egenskaper, id: feature.id });
      continue;
    }
    if (!KANDA.has(geometri.type) || !Array.isArray(geometri.coordinates)) continue;
    ut.push({ type: "Feature", id: feature.id, geometry: geometri, properties: egenskaper });
  }
  return ut;
}

/**
 * Ett objekts `properties`, eller ett tomt objekt när de saknas eller inte är ett objekt.
 *
 * @param {any} feature
 */
export function egenskaperAv(feature) {
  const p = feature?.properties;
  return p && typeof p === "object" && !Array.isArray(p) ? p : {};
}

/** En text ur filen, trimmad, eller tom när värdet inte är en text. @param {unknown} varde */
export function text(varde) {
  return typeof varde === "string" ? varde.trim() : "";
}
