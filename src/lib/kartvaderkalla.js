/**
 * Kartans väderkälla, på ETT ställe (cllp/lifehub.app#1842, steg 2).
 *
 * ══ ⛔ EN KÄLLA BYTS HÄR OCH INGEN ANNANSTANS ═══════════════════════════════════════════════════════════════════════════════════════════
 * Kartan känner bara `VADERKALLA`: vad den heter, var den gäller, en prognos för en punkt och den närmaste mätningen. Ska kartan få väder utanför Norden är det ett beslut
 * för CP (villkor, kostnad och vem som får veta vad), och det blir en källa till här, aldrig ett `fetch` i en vy.
 *
 * ⛔ UTANFÖR TÄCKNINGEN FRÅGAS INGENTING. SMHI svarar 404 där, och kartan säger rakt ut att vädret inte finns där än.
 *
 * ⛔ KÄLLAN FÅR VETA KARTANS LÄGE, ALDRIG BESÖKARENS: punkterna är beskrivningens väderplats och kartans egna platser, med tre decimaler. Som varje server ser den
 * nätadressen. Inga kakor och ingen hänvisande adress följer med. Data från SMHI är fri att använda med källan angiven (CC BY 4.0).
 */

/**
 * @typedef {{ t: number, u: number, v: number, c: number, mm: number, sikt: number, kod: number }} Prognossteg `u` och `v` är vinden åt öster och norr i m/s, `c` grader, `mm`
 *   nederbörd i timmen, `sikt` i km och `kod` SMHI:s vädersymbol 1 till 27.
 * @typedef {{ namn: string, t: number, vind: number }} Matning
 */

const PROGNOS = "https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point";
const MATNING = "https://opendata-download-metobs.smhi.se/api/version/latest/parameter/4/station-set/all/period/latest-hour/data.json";
/** Området SMHI:s modell täcker, förenklat ur deras egen polygon (`geotype/polygon.json`, hämtad 2026-12-29, 4 033 punkter till 16). */
const NORDEN = [[0.3, 50.3], [8.4, 51.2], [16.7, 51.4], [25, 50.9], [33, 49.8], [37, 57], [41.7, 63], [47.4, 67.7], [54.2, 71.6], [38.1, 74.1], [19.1, 75.2], [-0.6, 74.7], [-18.1, 72.8], [-12.1, 68.8], [-7.1, 64], [-3.1, 57.9]];
const RAD = Math.PI / 180;
const TIMME = 36e5;

/** @param {[number, number]} p */
function iNorden([x, y]) {
  let inne = false;
  for (let i = 0, j = NORDEN.length - 1; i < NORDEN.length; j = i++) {
    const [xi, yi] = NORDEN[i];
    const [xj, yj] = NORDEN[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne;
  }
  return inne;
}

/** @param {string} url @param {number} [ms] */
async function hamta(url, ms = 9000) {
  const stopp = new AbortController();
  const klocka = setTimeout(() => stopp.abort(), ms);
  try {
    const svar = await fetch(url, { signal: stopp.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!svar.ok) throw new Error(String(svar.status));
    return await svar.json();
  } finally {
    clearTimeout(klocka);
  }
}

/** SMHI skriver 9999 för ett värde som saknas. @param {unknown} v */
const tal = (v) => (typeof v === "number" && v < 9000 ? v : NaN);

/** @param {any} svar @returns {Prognossteg[]} */
export function lasPrognos(svar) {
  const serie = Array.isArray(svar?.timeSeries) ? svar.timeSeries.slice(0, 30) : [];
  const ut = serie.map((/** @type {any} */ s) => {
    const d = s.data ?? {};
    const vind = tal(d.wind_speed);
    const fran = tal(d.wind_from_direction) * RAD;
    return { t: Date.parse(s.time), u: -vind * Math.sin(fran), v: -vind * Math.cos(fran), c: tal(d.air_temperature), mm: tal(d.precipitation_amount_mean) || 0, sikt: tal(d.visibility_in_air), kod: tal(d.symbol_code) || 0 };
  }).filter((/** @type {Prognossteg} */ x) => Number.isFinite(x.u + x.v + x.t));
  if (!ut.length) throw new Error("tom");
  return ut;
}

/** @type {Map<string, { t: number, svar: Promise<any> }>} */
const minne = new Map();
/** Samma fråga ställs en gång i timmen, också när vädret slås av och på. Ett svar som föll glöms. @template T @param {string} nyckel @param {() => Promise<T>} gor @returns {Promise<T>} */
function enGang(nyckel, gor) {
  const finns = minne.get(nyckel);
  if (finns && Date.now() - finns.t < TIMME) return finns.svar;
  const svar = gor();
  minne.set(nyckel, { t: Date.now(), svar });
  svar.catch(() => minne.delete(nyckel));
  return svar;
}
/** För proven. */
export const glomVadret = () => minne.clear();

export const VADERKALLA = Object.freeze({
  namn: "SMHI",
  adress: "https://www.smhi.se/data",
  tillhorighet: '<a href="https://www.smhi.se/data" target="_blank" rel="noopener noreferrer">SMHI</a>',
  /** Om källan har väder för punkten. @param {[number, number]} lngLat */
  tacker: iNorden,
  /** Prognosen för de närmaste 30 timmarna. @param {[number, number]} lngLat @returns {Promise<Prognossteg[]>} */
  prognos([lon, lat]) {
    const punkt = `${PROGNOS}/lon/${lon.toFixed(3)}/lat/${lat.toFixed(3)}/data.json`;
    return enGang(punkt, async () => {
      try {
        return lasPrognos(await hamta(`${punkt}?timeseries=30&parameters=wind_speed,wind_from_direction,air_temperature,symbol_code,precipitation_amount_mean,visibility_in_air`));
      } catch (e) {
        // Byter SMHI namn på ett värde svarar frågan 400. Hela svaret är större men går att läsa.
        if (!/^(400|404)$/.test(/** @type {Error} */ (e).message)) throw e;
        return lasPrognos(await hamta(punkt));
      }
    });
  },
  /** Vinden som den mättes senast, ur stationerna. @returns {Promise<{ namn: string, lngLat: [number, number], t: number, vind: number }[]>} */
  matningar() {
    return enGang("matningar", async () => {
      const svar = await hamta(MATNING);
      return (Array.isArray(svar?.station) ? svar.station : []).filter((/** @type {any} */ s) => s.value?.[0]).map((/** @type {any} */ s) => ({
        namn: String(s.name).replace(/ A$/, "").replace("Flygplats", "flygplats"),
        lngLat: /** @type {[number, number]} */ ([s.longitude, s.latitude]),
        t: Number(s.value[0].date),
        vind: Number(s.value[0].value),
      })).filter((/** @type {any} */ s) => Number.isFinite(s.vind + s.t + s.lngLat[0] + s.lngLat[1]));
    });
  },
});
