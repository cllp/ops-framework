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
  /** Bara ord vars betydelse verkligen tolkats får försvinna ur rubriken. @type {Array<[number,number]>} */
  const tolkade = [];
  const rubrik = () => text.split("").filter((_,i) => !tolkade.some(([a,b]) => i >= a && i < b)).join("")
    .replace(/^\s*(?:lägg till en påminnelse om att|påminn mig om att|remind me to|add a reminder to)\s+/iu, "")
    .replace(/\s+/gu, " ").replace(/^[\s,.!?]+|[\s,.!?]+$/gu, "");
  /** @type {Record<string, number>} */
  const antal = { en: 1, ett: 1, one: 1, två: 2, two: 2, tre: 3, three: 3, fyra: 4, four: 4 };
  const relativ = /\b(?:om|in)\s+(\d+|en|ett|one|två|two|tre|three|fyra|four)\s+(?:timm(?:e|ar)|hours?)\b/iu.exec(text);
  if (relativ) {
    const timmar = Number(relativ[1]) || antal[relativ[1].toLocaleLowerCase("sv-SE")];
    if (timmar > 0 && timmar <= 8760) {
      tolkade.push([relativ.index, relativ.index + relativ[0].length]);
      return { rubrik: rubrik(), ...kalenderTid(new Date(nu.getTime() + timmar * 3600000)) };
    }
    return forval;
  }
  /** @type {Record<string, number>} */
  const veckodagar = { måndag: 1, monday: 1, tisdag: 2, tuesday: 2, onsdag: 3, wednesday: 3, torsdag: 4, thursday: 4, fredag: 5, friday: 5, lördag: 6, saturday: 6, söndag: 0, sunday: 0 };
  const dagord = new RegExp(`\\b(?:(?:på|on)\\s+)?(i\\s*morgon|tomorrow|${Object.keys(veckodagar).join("|")})\\b`, "iu").exec(text);
  const idag = kalenderTid(nu);
  const dag = new Date(idag.datum + "T12:00:00Z");
  if (dagord) {
    const ord = dagord[1].toLocaleLowerCase("sv-SE");
    const veckodag = veckodagar[ord];
    dag.setUTCDate(dag.getUTCDate() + (veckodag === undefined ? 1 : ((veckodag - dag.getUTCDay() + 7) % 7 || 7)));
    tolkade.push([dagord.index, dagord.index + dagord[0].length]);
  }
  const klockslag = /\b(?:klockan|kl\.?|at)\s+(\d{1,2})(?:[:.](\d{2}))?(?!\d)/iu.exec(text);
  // Ett klockslag direkt efter dagen får sakna ordet klockan, till exempel fredag 9.
  const efterDag = dagord ? /^\s+(\d{1,2})(?:[:.](\d{2}))?(?!\d)/u.exec(text.slice(dagord.index + dagord[0].length)) : null;
  const tid = klockslag ?? efterDag;
  let klockan = forval.tid;
  if (tid) {
    const timme = Number(tid[1]), minut = Number(tid[2] ?? "0");
    if (timme > 23 || minut > 59) return forval;
    klockan = `${String(timme).padStart(2, "0")}:${String(minut).padStart(2, "0")}`;
    const start = klockslag ? klockslag.index : (dagord?.index ?? 0) + (dagord?.[0].length ?? 0);
    tolkade.push([start, start + tid[0].length]);
    if (!dagord && klockan <= idag.tid) dag.setUTCDate(dag.getUTCDate() + 1);
  }
  // Utan uttrycklig dag eller tid är förvalet nästa hela timme, även över midnatt.
  if (!dagord && !tid) return forval;
  return { rubrik: rubrik(), datum: dag.toISOString().slice(0, 10), tid: klockan };
}
