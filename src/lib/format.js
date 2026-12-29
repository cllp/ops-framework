/**
 * Formatering av tal, pengar och datum.
 *
 * ⛔ Det här hör hemma i ramverket, inte i varje app, av ett skäl som är lätt
 * att underskatta: formatering är en del av utseendet. Två appar som skriver
 * `1 234,50 kr` och `1234.5 SEK` ser inte ut som samma produkt, hur lika deras
 * knappar än är. bolag-ops är dessutom en ekonomiplattform, där nästan varje
 * siffra på skärmen är ett belopp.
 *
 * ⛔ Allt går via `Intl`. Handskriven formatering med `toFixed` och
 * strängersättning ger fel tusentalsavgränsare, fel decimaltecken och fel
 * avrundning för negativa tal, och felen syns bara i vissa värden.
 *
 * Språket är sv-SE som standard och kan bytas per anrop. Det är inte
 * internationalisering av produkten, det är att inte låsa in oss.
 */

const LANGUAGE = "sv-SE";

/**
 * Matchar det mellanslag `Intl` stoppar in i tal, oavsett vilket det är.
 *
 * ⛔ Den här konstanten bär ett fel jag själv gjorde, och felet är mer lärorikt
 * än regeln.
 *
 * Första versionen hette `TUSENTALSAVGRANSARE` och var satt till smalt hårt
 * mellanslag (U+202F), med en kommentar som förklarade att svenska använder
 * det. Det stod med full säkerhet och var **inte uppmätt**. Ramverkets eget
 * test fällde det inom minuten: Node 22 med ICU 78 ger U+00A0, vanligt hårt
 * mellanslag, både mellan tusentalen och före `kr`.
 *
 * Den riktiga lärdomen är därför inte att det är 00A0. Det är att **vilket
 * tecken det är beror på ICU-versionen**, alltså på vilken Node som råkar köra.
 * Ett test som låser tecknet går sönder vid en runtime-uppgradering och ser då
 * ut som att formateringen är trasig.
 *
 * Jämför därför aldrig formaterad utdata tecken för tecken. Formaterade tal är
 * till för att visas. Behöver du ändå jämföra: strippa med den här.
 *
 * ⛔ Negativa tal får dessutom U+2212 MINUSTECKEN, inte bindestreck. Samma
 * fälla, samma lösning: jämför inte på tecknet.
 */
export const NUMBER_SPACE = /[\u00A0\u202F\u2009\u2007\u0020]/g;

/**
 * Vad som visas när ett värde saknas.
 *
 * ⛔ Ett saknat värde får ALDRIG visas som 0. En nolla är ett påstående om
 * datan, och det påståendet syns inte som en gissning. I en kostnadstabell är
 * skillnaden mellan "kostar ingenting" och "vi vet inte" hela poängen.
 *
 * Tecknet är ett vanligt bindestreck, inte tankstreck. Dels för att tankstreck
 * är förbjudet i all vår text, dels för att det inte kan förväxlas med ett
 * negativt tal: `Intl` sätter U+2212 MINUSTECKEN framför negativa belopp, inte
 * bindestreck. Uppmätt, inte antaget.
 */
export const MISSING = "-";

/**
 * Belopp med valuta.
 * `decimals: "auto"` (cllp/lifehub.app#1840) ger hela kronor utan ören ("249 kr") och annars två ("249,50 kr"), så att rader i en lista summerar till talet ovanför.
 *
 * @param {number | null | undefined} value
 * @param {{ currency?: string, decimals?: number | "auto", locale?: string }} [choice]
 * @returns {string}
 */
export function formatCurrency(value, choice = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return MISSING;
  const { currency = "SEK", locale = LANGUAGE } = choice;
  const decimals = choice.decimals === "auto" ? (Math.round(value * 100) % 100 === 0 ? 0 : 2) : choice.decimals ?? 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Tal utan valuta.
 * @param {number | null | undefined} value
 * @param {{ decimals?: number, locale?: string }} [choice]
 * @returns {string}
 */
export function formatNumber(value, choice = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return MISSING;
  const { decimals = 0, locale = LANGUAGE } = choice;
  return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
}

/**
 * Andel. Tar 0,42 och ger "42 %", inte 42.
 *
 * ⛔ Gränssnittet tar ANDEL, inte procenttal, eftersom det är så `Intl` och
 * matematiken fungerar. Tar en funktion emot både 0,42 och 42 utan att kunna
 * skilja dem åt blir felet tyst och hundra gånger för stort.
 * @param {number | null | undefined} share
 * @param {{ decimals?: number, locale?: string }} [choice]
 * @returns {string}
 */
export function formatPercent(share, choice = {}) {
  if (share === null || share === undefined || Number.isNaN(share)) return MISSING;
  const { decimals = 0, locale = LANGUAGE } = choice;
  return new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(share);
}

/**
 * Datum. Tar Date, tidsstämpel eller ISO-sträng.
 *
 * ⛔ `new Date("2026-09-15")` tolkas som midnatt i UTC, medan
 * `new Date("2026-09-15T00:00")` tolkas som lokal tid. I Sverige på sommaren
 * betyder det att ett rent datum kan visas som dagen innan. Därför behandlas
 * en ren datumsträng här som ett kalenderdatum utan tidszon.
 * @param {Date | number | string | null | undefined} value
 * @param {{ style?: "short" | "long" | "month", locale?: string }} [choice]
 * @returns {string}
 */
export function formatDate(value, choice = {}) {
  const d = toDate(value);
  if (!d) return MISSING;
  const { style = "short", locale = LANGUAGE } = choice;
  const pureDateString = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

  // ⛔ Annoteringen är inte kosmetik. Utan den vidgas "numeric" till `string`,
  // och då slutar typkontrollen märka om någon skriver "numerisk" eller
  // "2digit". Felet syns först som fel datumformat på skärmen.
  /** @type {Intl.DateTimeFormatOptions} */
  const options =
    style === "long"
      ? { year: "numeric", month: "long", day: "numeric" }
      : style === "month"
        ? { year: "numeric", month: "long" }
        : { year: "numeric", month: "2-digit", day: "2-digit" };
  if (pureDateString) options.timeZone = "UTC";
  return new Intl.DateTimeFormat(locale, options).format(d);
}

/**
 * Tidszonen en tidsstämpel visas i när inget annat sägs: svensk tid.
 *
 * ⛔ EN SANNING (regel 2). Konstanten bodde i `kalendrar.js` som kalenderns förval, och `kalendrar.js` exporterar den härifrån
 * sedan 0.194.0. Formatfunktionen ska inte behöva dra in kalendermodulen för att veta vilken zon som gäller.
 */
export const STANDARD_TIDSZON = "Europe/Stockholm";

/**
 * Tidszonens förskjutning mot UTC i millisekunder vid en tidpunkt.
 * @param {number} t @param {string} tz
 */
function forskjutning(t, tz) {
  const delar = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(t));
  /** @param {string} typ */
  const v = (typ) => Number((delar.find((p) => p.type === typ) || { value: "0" }).value);
  return Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"), v("second")) - (t - (t % 1000));
}

/**
 * Tidpunkten (ms) för en lokal tid i tidszonen. Två varv, så att en tid nära sommartidsskiftet får skiftets förskjutning och inte
 * gissningens.
 *
 * ⛔ FLYTTAD HIT UR `tillganglighet.js` (0.256.0, cllp/lifehub.app#888). Jobbens schema (`lib/jobb.js`) räknar "06:15 i Stockholm" till en
 * tidpunkt på samma sätt som tillgängligheten räknar en dags början, och sommartidsräkning är precis den sortens kod som glider isär
 * när den finns i två exemplar (regel 2). Månad och dag får gå över (32 januari blir 1 februari), som i `Date.UTC`.
 *
 * Utfallet vid skiftet, mätt i `jobb.test.js`: en tid som inte finns (02:30 när klockan ställs fram) blir tiden en timme senare, och en
 * tid som finns två gånger (02:30 när klockan ställs tillbaka) blir den andra.
 *
 * @param {number} y @param {number} mo @param {number} d @param {number} h @param {number} mi @param {number} s @param {string} tz
 * @returns {number}
 */
export function lokalTidpunkt(y, mo, d, h, mi, s, tz) {
  const naiv = Date.UTC(y, mo - 1, d, h, mi, s);
  let t = naiv - forskjutning(naiv, tz);
  t = naiv - forskjutning(t, tz);
  return t;
}

/** @type {Map<string, Intl.DateTimeFormat>} */
const TIDSSTAMPELFORMAT = new Map();

/** @param {string} tidszon */
function tidsstampelformat(tidszon) {
  let f = TIDSSTAMPELFORMAT.get(tidszon);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", { timeZone: tidszon, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    TIDSSTAMPELFORMAT.set(tidszon, f);
  }
  return f;
}

/**
 * Tidsstämpeln för något som HAR HÄNT, exakt och i samma form på båda språken: "2026-11-06 13:42".
 *
 * ⛔ INTE PÅ EN RAD SOM EN MÄNNISKA LÄSER (cllp/lifehub.app#1840). Där skriver ramverket `formatNar` med `stampel`: "i går 13:42", "6 nov 13:42". Den här
 * formen är för det exakta: `title` på en tid i ord, en export, en logg att jämföra mot.
 *
 * CP 2026-11-06: "Alla uppdateringar av projektinformation i modulen projekt behöver datum/tidsstämpel. Även dokument
 * finns bara datum på. Det räcker inte. Jag vill ha tidsstämpel på allt." Biblioteket visade "31 okt." på kortet och
 * ingen tid alls i detaljen, fast posten bär millisekunden den skapades. Kommentarerna visade "29 sep 09:12" utan år,
 * och kategoriloggen visade UTC-klockan ur en ISO-sträng, en timme fel på vintern och två på sommaren.
 *
 * ⛔ BARA FÖR HÄNDELSER, INTE FÖR PLANERADE DATUM. En deadline, en milstolpe eller en heldag i kalendern är ett datum
 * till sin natur och visas med `formatDate` eller kalenderns egna former. En tidsstämpel på dem hade påstått ett
 * klockslag ingen har satt.
 *
 * ⛔ ÅÅÅÅ-MM-DD OCH KLOCKSLAG MED KOLON, PÅ BÅDA SPRÅKEN. Datumet i ISO-form är det appen redan visar, och det kan inte
 * läsas fel: engelskans "06/11/2026" är 6 november i London och 11 juni i New York. Klockslaget följer den form chatten
 * och aktiviteten redan har (`formatTime`, "13:42", 24 timmar), så att samma ögonblick inte står med kolon i en tråd och
 * med punkt i Biblioteket bredvid. `locale` tas emot för att anropen ska se ut som för de andra formaterarna, men
 * formen är densamma på svenska och engelska, med flit.
 *
 * ⛔ SAMMANSATT UR `formatToParts`, aldrig ur `format()`, av samma skäl som `formatDagOchKlockslag`: vilka skiljetecken
 * `Intl` sätter beror på ICU-versionen. `hourCycle: "h23"` så att midnatt är "00:05" och aldrig "24:05".
 *
 * ⛔ SVENSK TID SOM FÖRVAL (`STANDARD_TIDSZON`), inte enhetens. En telefon med fel zon, eller ett bygge med `TZ=UTC`,
 * ska inte flytta klockslaget på något som hände. Appen ger `tidszon` när den har en egen inställning, samma IANA-namn
 * som kalenderns (`kontrolleraTidszon`). En okänd zon kastar, och ska prövas vid uppstart, inte här.
 *
 * ⛔ ETT RENT DATUM FÖRBLIR ETT DATUM. Äldre data som bara bär "2026-11-06" visas som "2026-11-06", aldrig som
 * "2026-11-06 00:00": en nolla är ett påstående om klockslaget, och det klockslaget finns inte (samma tanke som `MISSING`).
 *
 * Tar `Date`, millisekunder, ISO-sträng eller en Firestore-`Timestamp` (allt med `toMillis()`). Saknat eller ogiltigt
 * värde blir `MISSING`.
 *
 * @param {Date | number | string | { toMillis: () => number } | null | undefined} value
 * @param {{ locale?: string, tidszon?: string }} [choice]
 * @returns {string}
 */
export function formatDateTime(value, choice = {}) {
  const rent = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = toDate(value);
  if (!d) return MISSING;
  const delar = tidsstampelformat(rent ? "UTC" : choice.tidszon ?? STANDARD_TIDSZON).formatToParts(d);
  const del = (/** @type {string} */ typ) => delar.find((p) => p.type === typ)?.value ?? "";
  const datum = `${del("year")}-${del("month")}-${del("day")}`;
  return rent ? datum : `${datum} ${del("hour")}:${del("minute")}`;
}

/**
 * Dag, månad och klockslag i lokal tid: "29 sep 09:12" (sv) eller "29 Sep 09:12" (en).
 *
 * ⛔ SAMMANSATT UR `formatToParts` OCH INTE UR `format()` (0.30.0, #173). Svenska
 * `Intl` skriver "29 sep. 09:12" med punkt efter månaden, engelska "29 Sept" i
 * vissa ICU-versioner, och exakt vilket beror på ICU-versionen, alltså på vilken
 * Node som råkar köra (samma lärdom som `NUMBER_SPACE`). Delarna sätts ihop här
 * så raden ser likadan ut överallt och ett test inte går sönder vid en
 * runtime-uppgradering.
 *
 * ⛔ LOKAL TIDSZON, MED FLIT. Ingen `timeZone` sätts: en händelse som skapades
 * 09:12 hos den som ser den ska stå 09:12 hos den som ser den. Ett värde utan
 * tidszon (`2026-09-29T09:12`) tolkas redan som lokal tid av `Date`.
 * @param {Date | number | string | null | undefined} value
 * @param {{ locale?: string }} [choice]
 * @returns {string}
 */
export function formatDagOchKlockslag(value, choice = {}) {
  const d = toDate(value);
  if (!d) return MISSING;
  const delar = new Intl.DateTimeFormat(choice.locale ?? LANGUAGE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const del = (/** @type {string} */ typ) => (delar.find((p) => p.type === typ)?.value ?? "").replace(/\.$/, "");
  return `${del("day")} ${del("month")} ${del("hour")}:${del("minute")}`;
}

/**
 * Bara klockslaget: "11:57".
 *
 * ⛔ FINNS FÖR ATT SLIPPA SÄGA DAGEN TVÅ GÅNGER. CP 2026-09-25, om
 * aktivitetslistan: «Dubblerad tid. Rubriken "Idag" plus "i dag" på varje rad.»
 * Står raderna redan under en dagsrubrik är dagen sagd, och det raden saknar är
 * NÄR PÅ DAGEN. Med "i dag" på varje rad går två poster samma dag inte att
 * ordna, vilket är just det man vill veta.
 *
 * ⛔ TVÅ SIFFROR I BÅDA FÄLTEN, via `Intl`. "9:5" är inget klockslag, och
 * handskriven nollutfyllnad är precis det fel som syns först före klockan tio.
 *
 * ⛔ `tidszon` (cllp/lifehub.app#1840) för en vy som visar en bestämd zons klocka, som kalendern i svensk tid. Utan den gäller enhetens.
 *
 * @param {Date | number | string | null | undefined} value
 * @param {{ locale?: string, tidszon?: string }} [choice]
 * @returns {string}
 */
export function formatTime(value, choice = {}) {
  const d = toDate(value);
  if (!d) return MISSING;
  return new Intl.DateTimeFormat(choice.locale ?? LANGUAGE, { hour: "2-digit", minute: "2-digit", ...(choice.tidszon ? { timeZone: choice.tidszon } : {}) }).format(d);
}

const ORD_NAR = {
  idag: { sv: "i dag", en: "today" },
  igar: { sv: "i går", en: "yesterday" },
};

/** @param {string} sprak */
const lokalAv = (sprak) => (sprak === "en" ? "en-GB" : LANGUAGE);

/** @type {Map<string, Intl.DateTimeFormat>} */
const STAMPELDAG = new Map();

/** Dag, kort månad och årtal i en bestämd zon. @param {string} locale @param {string} timeZone */
function stampeldag(locale, timeZone) {
  const nyckel = `${locale} ${timeZone}`;
  let f = STAMPELDAG.get(nyckel);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { timeZone, day: "numeric", month: "short", year: "numeric" });
    STAMPELDAG.set(nyckel, f);
  }
  return f;
}

/**
 * När något hände, i en rad: "i dag 14:05", "i går 21:30", annars "8 nov 09:10" (cllp/lifehub.app#1840).
 *
 * ⛔ APPEN HADE FYRA EGNA KLOCKSLAG, med punkt på en skärm och kolon på nästa. Klockslaget är `formatTime`s, med kolon, på båda språken.
 * `utanIdag` skriver bara klockslaget för i dag ("03:17"), som raden bredvid en hämtaknapp. Kalenderdagar räknas på enhetens klocka.
 *
 * ⛔ `stampel` ÄR FORMEN FÖR SKAPAD, ÄNDRAD, KOMMENTERAD OCH LOGGAD, på alla ramverkets rader. Den håller det CP bestämde om tidsstämplar 2026-11-06 ("Jag vill ha
 * tidsstämpel på allt"): klockslaget står alltid med, i svensk tid (`tidszon`, förval `STANDARD_TIDSZON`) och inte enhetens, årtalet står när det inte är i år
 * ("6 nov 2025 13:42"), och ett rent datum får inget klockslag ("6 nov"). Utan `stampel` är formen som förut.
 *
 * @param {Date | number | string | { toMillis: () => number } | null | undefined} value
 * @param {{ sprak?: string, nu?: Date | number | string, utanIdag?: boolean, stampel?: boolean, tidszon?: string }} [choice] `tidszon` gäller med `stampel`.
 * @returns {string}
 */
export function formatNar(value, choice = {}) {
  const d = toDate(value);
  if (!d) return MISSING;
  const sprak = choice.sprak === "en" ? "en" : "sv";
  const nu = toDate(choice.nu ?? Date.now()) ?? new Date();
  const locale = lokalAv(sprak);
  if (choice.stampel) {
    const zon = choice.tidszon ?? STANDARD_TIDSZON;
    const rent = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
    const [datum, klocka] = formatDateTime(/** @type {any} */ (value), { tidszon: zon }).split(" ");
    const idag = formatDateTime(nu, { tidszon: zon }).slice(0, 10);
    const bort = Math.round((Date.parse(datum) - Date.parse(idag)) / 86400000);
    let dag = bort === 0 ? ORD_NAR.idag[sprak] : ORD_NAR.igar[sprak];
    if (bort !== 0 && bort !== -1) {
      const delar = stampeldag(locale, rent ? "UTC" : zon).formatToParts(d);
      const del = (/** @type {string} */ typ) => (delar.find((p) => p.type === typ)?.value ?? "").replace(/\.$/, "");
      dag = `${del("day")} ${del("month")}${datum.slice(0, 4) === idag.slice(0, 4) ? "" : ` ${del("year")}`}`;
    }
    if (!klocka) return dag;
    return bort === 0 && choice.utanIdag ? klocka : `${dag} ${klocka}`;
  }
  const dagar = Math.round((midnight(d) - midnight(nu)) / 86400000);
  if (dagar !== 0 && dagar !== -1) return formatDagOchKlockslag(d, { locale });
  const klocka = formatTime(d, { locale });
  if (dagar === 0) return choice.utanIdag ? klocka : `${ORD_NAR.idag[sprak]} ${klocka}`;
  return `${ORD_NAR.igar[sprak]} ${klocka}`;
}

const ORD_HANDELSENAR = {
  idag: { sv: "Idag", en: "Today" },
  till: { sv: "till", en: "to" },
  heldag: { sv: "Heldag", en: "All day" },
};

/**
 * När en händelse är, i en rad: "Måndag 12 oktober, 18:00-21:00" eller "Måndag 12 oktober till tisdag 13 oktober, Heldag" (cllp/lifehub.app#1840).
 *
 * ⛔ DAGEN LÄSES OCH SKRIVS SOM UTC, som i `formatDate`: annars blir den dagen innan i en zon väster om Greenwich.
 *
 * Med `idag` (ÅÅÅÅ-MM-DD) står "Idag" för dagens datum, och årtalet sätts ut för ett datum i ett annat år. Utan `idag` står varken eller.
 *
 * @param {{ datum?: string, slutDatum?: string, tid?: string, slutTid?: string, heldag?: boolean } | null | undefined} h
 * @param {{ sprak?: string, idag?: string }} [choice]
 * @returns {string} Tom när händelsen inte har något datum.
 */
export function formatNarHandelse(h, choice = {}) {
  if (!h || typeof h.datum !== "string" || !h.datum) return "";
  const sprak = choice.sprak === "en" ? "en" : "sv";
  const { idag } = choice;
  const dag = (/** @type {string} */ datum) => {
    if (idag && datum === idag) return ORD_HANDELSENAR.idag[sprak];
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datum);
    if (!m) return datum;
    const medAr = Boolean(idag) && m[1] !== /** @type {string} */ (idag).slice(0, 4);
    const delar = new Intl.DateTimeFormat(lokalAv(sprak), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).formatToParts(new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))));
    const del = (/** @type {string} */ typ) => delar.find((p) => p.type === typ)?.value ?? "";
    const text = `${del("weekday")} ${del("day")} ${del("month")}${medAr ? ` ${del("year")}` : ""}`;
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
  };
  const forsta = dag(h.datum);
  let dagar = forsta;
  if (h.slutDatum && h.slutDatum > h.datum) {
    const sista = dag(h.slutDatum);
    dagar = `${forsta} ${ORD_HANDELSENAR.till[sprak]} ${sprak === "en" ? sista : sista.toLocaleLowerCase("sv")}`;
  }
  const tid = h.heldag === true ? ORD_HANDELSENAR.heldag[sprak] : h.tid ? (h.slutTid ? `${h.tid}-${h.slutTid}` : h.tid) : "";
  return tid ? `${dagar}, ${tid}` : dagar;
}

const ORD_OMDAGAR = {
  pagar: { sv: "Pågår", en: "In progress" },
  idag: { sv: "Idag", en: "Today" },
  imorgon: { sv: "I morgon", en: "Tomorrow" },
  igar: { sv: "I går", en: "Yesterday" },
  forDagarSedan: { sv: "För {n} dagar sedan", en: "{n} days ago" },
  omDagar: { sv: "Om {n} dagar", en: "In {n} days" },
  omEnVecka: { sv: "Om 1 vecka", en: "In 1 week" },
  omVeckor: { sv: "Om {n} veckor", en: "In {n} weeks" },
};

/**
 * Hur långt bort något är, i ord: "Idag", "I morgon", "Om 4 dagar", "Om 2 veckor" (cllp/lifehub.app#1840, appens `narText` på Hem).
 *
 * ⛔ "OM 4 DAGAR" OCH INTE "den 12:e": läsaren räknar inte dagar i huvudet på morgonen. Bortom en vecka räknas veckor, och singularis finns.
 *
 * @param {number | null | undefined} dagar Dagar från idag, negativt för förflutet.
 * @param {{ sprak?: string, pagar?: boolean, tillagg?: string }} [choice] `tillagg` står i parentes efter.
 * @returns {string} Tom när antalet saknas.
 */
export function formatOmDagar(dagar, choice = {}) {
  if (dagar === null || dagar === undefined || Number.isNaN(dagar)) return "";
  const sprak = choice.sprak === "en" ? "en" : "sv";
  const svans = choice.tillagg ? ` (${choice.tillagg})` : "";
  /** @param {keyof typeof ORD_OMDAGAR} nyckel @param {number} [n] */
  const o = (nyckel, n) => `${ORD_OMDAGAR[nyckel][sprak].replace("{n}", String(n))}${svans}`;
  if (choice.pagar) return o("pagar");
  if (dagar === 0) return o("idag");
  if (dagar === 1) return o("imorgon");
  if (dagar === -1) return o("igar");
  if (dagar < 0) return o("forDagarSedan", Math.abs(dagar));
  if (dagar <= 7) return o("omDagar", dagar);
  const veckor = Math.round(dagar / 7);
  return veckor === 1 ? o("omEnVecka") : o("omVeckor", veckor);
}

/**
 * Ålder i ord: "i dag", "i går", "för 3 dagar sedan".
 *
 * ⛔ Finns för att en siffra utan ålder alltid läses som färsk. Det är den
 * enskilt vanligaste tysta lögnen i en översiktsvy: talet stod där i morse,
 * står där nu, och ingenting säger att källan slutade svara i tisdags.
 *
 * ⛔ Går via `Intl.RelativeTimeFormat`, inte via egna strängar. "för 1 dagar
 * sedan" är precis den sortens fel handskriven pluralisering ger, och den syns
 * bara vid vissa värden.
 *
 * ⛔ Räknar i KALENDERDAGAR, inte i dygn om 24 timmar. Något som hände 23:50 i
 * går är "i går" klockan 00:10, inte "i dag". Skillnaden är hela skälet att
 * texten finns: den ska stämma med vad läsaren själv skulle kalla det.
 *
 * @param {Date | number | string | null | undefined} value
 * @param {{ locale?: string, now?: Date | number | string }} [choice]
 * @returns {string}
 */
export function formatRelativeDate(value, choice = {}) {
  const d = toDate(value);
  if (!d) return MISSING;
  const nu = toDate(choice.now ?? Date.now());
  if (!nu) return MISSING;
  const locale = choice.locale ?? LANGUAGE;

  const days = Math.round((midnight(d) - midnight(nu)) / 86400000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  if (Math.abs(days) < 1) return rtf.format(0, "day");
  if (Math.abs(days) < 30) return rtf.format(days, "day");
  if (Math.abs(days) < 365) return rtf.format(Math.round(days / 30), "month");
  return rtf.format(Math.round(days / 365), "year");
}

/** @param {Date} d @returns {number} */
function midnight(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/**
 * ⛔ En Firestore-`Timestamp` (allt med `toMillis()`) läses som sina millisekunder (0.194.0). Utan det blev
 * `new Date(timestamp)` ett ogiltigt datum, och raden visade `MISSING` för en tid som fanns.
 * @param {Date | number | string | { toMillis: () => number } | null | undefined} value
 * @returns {Date | null}
 */
function toDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : typeof value === "object" && typeof value.toMillis === "function" ? new Date(value.toMillis()) : new Date(/** @type {string | number} */ (value));
  return Number.isNaN(d.getTime()) ? null : d;
}
