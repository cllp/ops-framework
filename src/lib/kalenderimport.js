/**
 * Händelserna i en kalenderfil (`.ics`) gjorda till det en kalender kan spara (cllp/lifehub.app#884).
 *
 * ══ ⛔ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * `tolkaIcs` (`lib/kalenderfil.js`) är för att VISA filen: den säger att en händelse "återkommer", och en tid i en annan zon står kvar med zonen bredvid.
 * En kalender kan inte spara det. Här räknas varje tid om till svensk tid (med sommar- och vintertid), en upprepning vecklas ut till sina tillfällen, och
 * varje tillfälle får en NYCKEL ur filens UID, så att samma fil en andra gång känns igen.
 *
 * ⛔ INGET TAPPAS TYST: det som inte går att lägga in står kvar i svaret med ett skäl (`skal`), aldrig bortsorterat.
 * ⛔ REN LOGIK. Ingen skrivning: appen äger sin kalender och får tillfällena genom `handelseImport.laggIn`.
 */

import { kalenderRader, kalenderText, tolkaIcs } from "./kalenderfil.js";

/** Så många händelser läggs in på en gång. Resten tas när filen öppnas igen: de inlagda känns då igen. */
export const IMPORT_TAK = 200;
/** Så många tillfällen vecklas ut ur en fil. */
export const IMPORT_HOGST = 2000;
/** Så långt fram vecklas en upprepning utan slut ut, i dagar. */
export const IMPORT_FRAMAT_DAGAR = 366;
/** Längsta nyckeln. En längre UID kortas med en kontrollsumma av hela. */
export const IMPORT_NYCKEL_MAX = 400;

const SVENSK = "Europe/Stockholm";
const DYGN = 86_400_000;

/** Outlooks zonnamn, som ingen `Intl` känner. */
const WINDOWSZONER = /** @type {Record<string, string>} */ ({
  "W. Europe Standard Time": "Europe/Berlin",
  "Central Europe Standard Time": "Europe/Budapest",
  "Central European Standard Time": "Europe/Warsaw",
  "Romance Standard Time": "Europe/Paris",
  "GMT Standard Time": "Europe/London",
  "FLE Standard Time": "Europe/Helsinki",
  "GTB Standard Time": "Europe/Athens",
  "E. Europe Standard Time": "Europe/Chisinau",
  "Eastern Standard Time": "America/New_York",
  "Central Standard Time": "America/Chicago",
  "Mountain Standard Time": "America/Denver",
  "Pacific Standard Time": "America/Los_Angeles",
  "India Standard Time": "Asia/Kolkata",
  "China Standard Time": "Asia/Shanghai",
  "Tokyo Standard Time": "Asia/Tokyo",
});

/** @type {Map<string, Intl.DateTimeFormat | null>} */
const format = new Map();

/** @param {string} zon */
function formatFor(zon) {
  let f = format.get(zon);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat("en-GB", { timeZone: zon, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    } catch {
      f = null;
    }
    format.set(zon, f);
  }
  return f;
}

/** Klockan på väggen i zonen vid ett ögonblick, räknad som om den vore UTC. @param {number} ms @param {string} zon */
function vagg(ms, zon) {
  const d = Object.fromEntries(/** @type {Intl.DateTimeFormat} */ (formatFor(zon)).formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return Date.UTC(+d.year, +d.month - 1, +d.day, +d.hour, +d.minute);
}

/** Ögonblicket då klockan i zonen visar `v`. En tid som hoppas över när sommartiden börjar hamnar en timme fram, som i kalenderprogrammen. @param {number} v @param {string} zon */
function ogonblick(v, zon) {
  if (zon === "UTC") return v;
  const fore = v - (vagg(v, zon) - v);
  return v - (vagg(fore, zon) - fore);
}

/** Zonen en TZID menar, eller `null` när den är okänd. Utan TZID gäller svensk tid. @param {string | undefined} tzid */
export function zonFor(tzid) {
  if (!tzid) return SVENSK;
  const delar = tzid.split("/").filter(Boolean);
  for (const namn of [tzid, WINDOWSZONER[tzid], delar.slice(-2).join("/"), delar.slice(-3).join("/")]) if (namn && formatFor(namn)) return namn;
  return null;
}

/**
 * DTSTART, DTEND, EXDATE och RECURRENCE-ID: `v` är datumet och klockslaget som de står (som om de vore UTC), `zon` deras zon (`null` okänd).
 * @param {string} varde @param {Record<string, string>} param
 * @returns {{ v: number, heldag: boolean, zon: string | null } | null}
 */
function tidpunkt(varde, param) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(varde ?? "").trim());
  if (!m) return null;
  const v = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0));
  const d = new Date(v);
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3] || +(m[4] ?? 0) > 23 || +(m[5] ?? 0) > 59) return null;
  return { v, heldag: !m[4], zon: m[4] ? (m[7] ? "UTC" : zonFor(param.TZID)) : SVENSK };
}

/** `P1DT2H30M` och `P2W` i millisekunder, eller `null`. @param {string} s */
function langdUr(s) {
  const m = /^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(String(s ?? "").trim());
  return m ? (+(m[1] ?? 0) * 7 + +(m[2] ?? 0)) * DYGN + +(m[3] ?? 0) * 3_600_000 + +(m[4] ?? 0) * 60_000 : null;
}

const datumAv = (/** @type {number} */ v) => new Date(v).toISOString().slice(0, 10);
const tidAv = (/** @type {number} */ v) => new Date(v).toISOString().slice(11, 16);
const VECKODAGAR = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const REGELDELAR = ["FREQ", "INTERVAL", "COUNT", "UNTIL", "BYDAY", "BYMONTHDAY", "BYMONTH", "WKST"];

/**
 * Upprepningsregeln, eller `null` när den har något vi inte räknar (sista fredagen i månaden, BYSETPOS, varje timme).
 * @param {string} rrule @param {number} start DTSTART som väggklocka.
 */
function regelUr(rrule, start) {
  const r = /** @type {Record<string, string>} */ (Object.fromEntries(rrule.split(";").filter(Boolean).map((d) => d.split("=").map((x) => x.toUpperCase()))));
  if (Object.keys(r).some((k) => !REGELDELAR.includes(k))) return null;
  const s = new Date(start);
  const freq = r.FREQ;
  const intervall = Number(r.INTERVAL ?? 1);
  const antal = r.COUNT === undefined ? null : Number(r.COUNT);
  if (!Number.isInteger(intervall) || intervall < 1 || (antal !== null && !(Number.isInteger(antal) && antal > 0))) return null;
  let dagar = null;
  if (r.BYDAY !== undefined) {
    if (freq !== "DAILY" && freq !== "WEEKLY") return null;
    dagar = r.BYDAY.split(",").map((d) => VECKODAGAR.indexOf(d));
    if (dagar.includes(-1)) return null;
  }
  if (r.BYMONTHDAY !== undefined && !((freq === "MONTHLY" || freq === "YEARLY") && Number(r.BYMONTHDAY) === s.getUTCDate())) return null;
  if (r.BYMONTH !== undefined && !(freq === "YEARLY" && Number(r.BYMONTH) === s.getUTCMonth() + 1)) return null;
  if (!["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) return null;
  const vecka = VECKODAGAR.indexOf(r.WKST ?? "MO");
  if (vecka < 0) return null;
  let tom = null;
  if (r.UNTIL !== undefined) {
    tom = tidpunkt(r.UNTIL, {});
    if (!tom) return null;
  }
  return { freq, intervall, antal, tom, dagar, vecka };
}

/** Tillfällena i ordning, som väggklocka. @param {NonNullable<ReturnType<typeof regelUr>>} regel @param {number} start */
function* tillfallen(regel, start) {
  const s = new Date(start);
  const [ar, man, dag] = [s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()];
  const klockan = start - Date.UTC(ar, man, dag);
  const dagnr = start - klockan;
  const veckostart = dagnr - ((s.getUTCDay() - regel.vecka + 7) % 7) * DYGN;
  for (let k = 0; k < 20_000; k++) {
    const n = k * regel.intervall;
    if (regel.freq === "DAILY") {
      const v = start + n * DYGN;
      if (!regel.dagar || regel.dagar.includes(new Date(v).getUTCDay())) yield v;
    } else if (regel.freq === "WEEKLY") {
      const dagar = (regel.dagar ?? [s.getUTCDay()]).map((d) => (d - regel.vecka + 7) % 7).sort((a, b) => a - b);
      for (const d of dagar) {
        const v = veckostart + (n * 7 + d) * DYGN + klockan;
        if (v >= start) yield v;
      }
    } else {
      const v = regel.freq === "MONTHLY" ? Date.UTC(ar, man + n, dag) : Date.UTC(ar + n, man, dag);
      // Den 31:a finns inte i alla månader, och 29 februari inte alla år: tillfället hoppas över (RFC 5545).
      if (new Date(v).getUTCDate() === dag) yield v + klockan;
    }
  }
}

/** En kontrollsumma för en för lång eller saknad UID. @param {string} s */
function summa(s) {
  let a = 0x811c9dc5;
  let b = 0x1000193;
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) >>> 0;
    b = Math.imul(b ^ s.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return a.toString(36) + b.toString(36);
}

/** Nyckeln ett tillfälle känns igen på: `ics:<UID>`, och för en upprepning `|<tillfället>`. */
function nyckelFor(/** @type {string} */ uid, /** @type {string} */ tillfalle) {
  const hel = `ics:${uid}${tillfalle ? `|${tillfalle}` : ""}`;
  return hel.length <= IMPORT_NYCKEL_MAX ? hel : `${hel.slice(0, 200)}~${summa(hel)}`;
}

/**
 * @typedef {object} Importhandelse
 * @property {string} nyckel
 * @property {string} rubrik
 * @property {string} plats
 * @property {string} beskrivning
 * @property {string} datum `ÅÅÅÅ-MM-DD` i svensk tid, tomt när filen inte har någon starttid.
 * @property {string} tid `HH:MM`, tomt för en heldag.
 * @property {string} slutDatum Bara när händelsen slutar en senare dag (sista dagen, inte dagen efter).
 * @property {string} slutTid
 * @property {boolean} heldag
 * @property {boolean} omraknad Tiden stod i en annan zon än den svenska.
 * @property {"" | "installd" | "upprepning" | "zon" | "start" | "slut" | "dubbel"} skal Varför den inte går att lägga in, tomt när den går.
 * @property {string} regel Upprepningsregeln när den är skälet.
 */

/**
 * @param {string} text Hela filen.
 * @param {{ nu?: Date }} [val]
 * @returns {{ ok: boolean, handelser: Importhandelse[], utanSlut: boolean, avkortad: boolean }}
 */
export function tolkaImport(text, { nu = new Date() } = {}) {
  if (!tolkaIcs(text).ok) return { ok: false, handelser: [], utanSlut: false, avkortad: false };
  /** @type {Array<Record<string, Array<{ param: Record<string, string>, varde: string }>>>} */
  const rader = [];
  /** @type {typeof rader[number] | null} */
  let h = null;
  let djup = 0;
  for (const r of kalenderRader(text)) {
    const v = r.varde.trim().toUpperCase();
    if (r.namn === "BEGIN" && v === "VEVENT") {
      h = {};
      djup = 0;
    } else if (!h) continue;
    else if (r.namn === "BEGIN") djup++;
    else if (r.namn === "END" && v === "VEVENT") {
      rader.push(h);
      h = null;
    } else if (r.namn === "END") djup--;
    else if (djup === 0) (h[r.namn] ??= []).push(r);
  }

  const ett = (/** @type {typeof rader[number]} */ e, /** @type {string} */ n) => e[n]?.[0];
  const t = (/** @type {typeof rader[number]} */ e, /** @type {string} */ n) => kalenderText(ett(e, n)?.varde ?? "").trim();
  const tid = (/** @type {typeof rader[number]} */ e, /** @type {string} */ n) => {
    const p = ett(e, n);
    return p ? tidpunkt(p.varde, p.param) : null;
  };
  const nuMs = vagg(nu.getTime(), SVENSK);
  const idag = nuMs - (nuMs % DYGN);
  /** @type {Importhandelse[]} */
  const ut = [];
  let utanSlut = false;
  let avkortad = false;

  /** Händelsens längd: dagar för en heldag, annars millisekunder mellan ögonblicken. `-1` när slutet ligger före början. */
  const langd = (/** @type {typeof rader[number]} */ e, /** @type {NonNullable<ReturnType<typeof tidpunkt>>} */ start) => {
    const slut = tid(e, "DTEND");
    let l = null;
    if (slut && slut.zon && start.zon) l = start.heldag ? slut.v - start.v : ogonblick(slut.v, slut.zon) - ogonblick(start.v, start.zon);
    else if (ett(e, "DURATION")) l = langdUr(/** @type {any} */ (ett(e, "DURATION")).varde);
    if (l === null) return 0;
    return l < 0 ? -1 : l;
  };

  /**
   * Ett tillfälle till svaret. `v` är väggklockan i händelsens zon.
   * @param {typeof rader[number]} e @param {NonNullable<ReturnType<typeof tidpunkt>>} start @param {string} nyckel
   * @param {Importhandelse["skal"]} [skal]
   */
  const lagg = (e, start, nyckel, skal = "", v = start.v, regel = "") => {
    const l = langd(e, start);
    const installd = t(e, "STATUS").toUpperCase() === "CANCELLED";
    /** @type {Importhandelse} */
    const rad = {
      nyckel,
      rubrik: t(e, "SUMMARY"),
      plats: t(e, "LOCATION"),
      beskrivning: t(e, "DESCRIPTION"),
      datum: datumAv(v),
      tid: "",
      slutDatum: "",
      slutTid: "",
      heldag: start.heldag,
      omraknad: false,
      skal: skal || (installd ? "installd" : !start.zon || (ett(e, "DTEND") && !tid(e, "DTEND")?.zon) ? "zon" : l < 0 ? "slut" : ""),
      regel,
    };
    if (start.heldag) {
      // DTEND för en heldag är dagen EFTER den sista.
      const sista = v + Math.max(l, DYGN) - DYGN;
      if (sista > v) rad.slutDatum = datumAv(sista);
    } else {
      const fran = start.zon ? vagg(ogonblick(v, start.zon), SVENSK) : v;
      rad.datum = datumAv(fran);
      rad.tid = tidAv(fran);
      // UTC är hur kalenderprogrammen skriver vilken tid som helst, så bara en namngiven zon sägs.
      rad.omraknad = start.zon !== "UTC" && fran !== v;
      if (l > 0 && start.zon) {
        const till = vagg(ogonblick(v, start.zon) + l, SVENSK);
        // Slutar den prick vid midnatt hör den till kvällen, inte till två dagar.
        if (tidAv(till) === "00:00" && till - fran < DYGN) rad.slutTid = "23:59";
        else {
          if (datumAv(till) > rad.datum) rad.slutDatum = datumAv(till);
          rad.slutTid = tidAv(till);
        }
        if (!rad.slutDatum && rad.slutTid <= rad.tid) rad.slutTid = "";
      }
    }
    if (ut.length < IMPORT_HOGST) ut.push(rad);
    else avkortad = true;
  };

  /** Tillfället ett RECURRENCE-ID eller EXDATE pekar på, som ett jämförbart ord. */
  const pekare = (/** @type {NonNullable<ReturnType<typeof tidpunkt>>} */ p) => (p.heldag ? datumAv(p.v) : new Date(ogonblick(p.v, p.zon ?? SVENSK)).toISOString().slice(0, 16));

  /** @type {Map<string, typeof rader>} */
  const perUid = new Map();
  for (const e of rader) {
    const uid = t(e, "UID") || `-${summa([t(e, "SUMMARY"), ett(e, "DTSTART")?.varde, ett(e, "RECURRENCE-ID")?.varde].join("|"))}`;
    // Lägg till i listan, kopiera den inte: tusentals händelser med samma UID gav annars kvadratisk tid.
    const lista = perUid.get(uid);
    if (lista) lista.push(e);
    else perUid.set(uid, [e]);
  }

  for (const [uid, grupp] of perUid) {
    const andrade = new Map();
    const huvud = [];
    for (const e of grupp) {
      const rid = tid(e, "RECURRENCE-ID");
      if (rid) andrade.set(pekare(rid), e);
      else huvud.push(e);
    }
    huvud.sort((a, b) => Number(t(b, "SEQUENCE") || 0) - Number(t(a, "SEQUENCE") || 0));
    const forsta = huvud[0];
    for (const extra of huvud.slice(1)) {
      const start = tid(extra, "DTSTART");
      if (start) lagg(extra, start, nyckelFor(uid, ""), "dubbel");
    }
    if (forsta) {
      const start = tid(forsta, "DTSTART");
      const rrule = t(forsta, "RRULE");
      if (!start) {
        ut.push({ nyckel: nyckelFor(uid, ""), rubrik: t(forsta, "SUMMARY"), plats: "", beskrivning: "", datum: "", tid: "", slutDatum: "", slutTid: "", heldag: false, omraknad: false, skal: "start", regel: "" });
      } else if (!rrule && !ett(forsta, "RDATE")) {
        lagg(forsta, start, nyckelFor(uid, ""));
      } else {
        const regel = rrule && !ett(forsta, "RDATE") && start.zon && !grupp.some((e) => ett(e, "RECURRENCE-ID")?.param.RANGE) ? regelUr(rrule, start.v) : null;
        if (!regel) lagg(forsta, start, nyckelFor(uid, ""), start.zon ? "upprepning" : "zon", start.v, rrule || "RDATE");
        else {
          const uteslutna = new Set((forsta.EXDATE ?? []).flatMap((x) => x.varde.split(",").map((del) => tidpunkt(del, x.param))).flatMap((p) => (p ? [pekare(p)] : [])));
          const endlos = regel.antal === null && !regel.tom;
          if (endlos) utanSlut = true;
          let n = 0;
          const forut = ut.length;
          for (const v of tillfallen(regel, start.v)) {
            if (regel.antal !== null && n >= regel.antal) break;
            n++;
            const tom = regel.tom;
            if (tom && (tom.heldag ? v - (v % DYGN) > tom.v : ogonblick(v, /** @type {string} */ (start.zon)) > ogonblick(tom.v, tom.zon ?? SVENSK))) break;
            // Minst ett kommande tillfälle tas med, också för en upprepning som går glesare än ett år.
            if (endlos && v > idag + IMPORT_FRAMAT_DAGAR * DYGN && ut.length > forut) break;
            // Det som ligger flera dagar bakåt tas aldrig med ur en serie utan slut. Prövat före tidszonen, annars låser en kalender med många gamla serier sidan.
            if (endlos && v < idag - 2 * DYGN) continue;
            const ord = pekare({ ...start, v });
            const andrad = andrade.get(ord);
            andrade.delete(ord);
            if (uteslutna.has(ord) || (endlos && v < idag)) continue;
            const egen = andrad ? tid(andrad, "DTSTART") : null;
            if (andrad && egen) lagg(andrad, egen, nyckelFor(uid, ord));
            else lagg(forsta, start, nyckelFor(uid, ord), "", v);
            if (avkortad) break;
          }
        }
      }
    }
    // Ett ändrat tillfälle utan sin serie (en inbjudan till en enda gång) är en händelse för sig.
    for (const [ord, e] of andrade) {
      const start = tid(e, "DTSTART");
      const dag = ord.slice(0, 10);
      if (start && !(utanSlut && forsta && dag < datumAv(idag))) lagg(e, start, nyckelFor(uid, ord));
    }
  }

  ut.sort((a, b) => (a.datum + a.tid).localeCompare(b.datum + b.tid));
  return { ok: true, handelser: ut, utanSlut, avkortad };
}
