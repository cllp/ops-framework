import { STANDARD_TIDSZON } from "./format.js";
/** Kalenderns datum och klockslag, oberoende av datorns tidszon. @param {Date} nu */
function kalenderTid(nu) {
  const delar = new Intl.DateTimeFormat("sv-SE", { timeZone: STANDARD_TIDSZON, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(nu);
  const del = (/** @type {string} */ typ) => delar.find(x => x.type === typ)?.value ?? "";
  return { datum: `${del("year")}-${del("month")}-${del("day")}`, tid: `${del("hour")}:${del("minute")}` };
}
/** Ren tolkning med injicerad klocka, samma tidszon som kalendern. @param {string} text @param {Date} [nu] */
export function tolkaTalkPaminnelse(text, nu = new Date()) {
  const nastaTimme = new Date((Math.floor(nu.getTime() / 3600000) + 1) * 3600000);
  const forval = { rubrik: text.trim(), ...kalenderTid(nastaTimme) };
  const s = text.toLocaleLowerCase("sv-SE");
  /** @type {Record<string, number>} */
  const antal = { en: 1, ett: 1, one: 1, två: 2, two: 2, tre: 3, three: 3, fyra: 4, four: 4 };
  const relativ = /\b(?:om|in)\s+(\d+|en|ett|one|två|two|tre|three|fyra|four)\s+(?:timm(?:e|ar)|hours?)\b/u.exec(s);
  if (relativ) {
    const timmar = Number(relativ[1]) || antal[relativ[1]];
    if (timmar > 0 && timmar <= 8760) return { ...forval, ...kalenderTid(new Date(nu.getTime() + timmar * 3600000)) };
    return forval;
  }
  /** @type {Record<string, number>} */
  const veckodagar = { måndag: 1, monday: 1, tisdag: 2, tuesday: 2, onsdag: 3, wednesday: 3, torsdag: 4, thursday: 4, fredag: 5, friday: 5, lördag: 6, saturday: 6, söndag: 0, sunday: 0 };
  const veckodag = Object.keys(veckodagar).find(d => new RegExp(`(?:^|\\s)${d}(?=\\s|$|[,.!?])`, "u").test(s));
  const tid = /(?:\b(?:klockan|kl\.?|at)\s+|\b(?:måndag|monday|tisdag|tuesday|onsdag|wednesday|torsdag|thursday|fredag|friday|lördag|saturday|söndag|sunday)\s+)(\d{1,2})(?:[:.](\d{2}))?(?!\d)/u.exec(s);
  if (!tid) return forval;
  const timme = Number(tid[1]), minut = Number(tid[2] ?? "0");
  if (timme > 23 || minut > 59) return forval;
  const idag = kalenderTid(nu).datum;
  const dag = new Date(idag + "T12:00:00Z");
  if (/\b(?:imorgon|tomorrow)\b/u.test(s)) dag.setUTCDate(dag.getUTCDate() + 1);
  else if (veckodag) dag.setUTCDate(dag.getUTCDate() + ((veckodagar[veckodag] - dag.getUTCDay() + 7) % 7 || 7));
  return { ...forval, datum: dag.toISOString().slice(0, 10), tid: `${String(timme).padStart(2, "0")}:${String(minut).padStart(2, "0")}` };
}
