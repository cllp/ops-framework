/**
 * Deltagandet: vilka som var med på en händelse, och hur länge den pågick (0.285.0, cllp/lifehub.app#1067 skiva 1).
 *
 * ══ ⛔ VARFÖR DEN HÄR FILEN FINNS ═════════════════════════════════════════════
 *
 * Epiken cllp/lifehub.app#1067 (Studieförbund, utkast 2026-12-02): "Ingenting säger i efterhand vem som faktiskt kom eller hur länge:
 * inget fält, ingen samling, inget anrop." Svaret Kommer, Kanske eller Kommer inte (`handelsemodell.js`) är vad personen tänkte FÖRE.
 * Cirkelledaren behöver kunna säga vad som HÄNDE, så att handläggaren slipper jaga närvarolistor och timmar.
 *
 * CP:s princip i epiken: det som fler än en verksamhet har nytta av byggs i ramverket med neutrala ord. Träningsnärvaro i en
 * idrottsförening, närvaro på ett årsmöte och personalliggarens "vem var här och hur länge" är samma sak. Därför heter det här
 * "deltagande" och "utfall", och skärmen säger "Vilka var med?" och "Genomförd". Inget här vet vad en studiecirkel är.
 *
 * ══ ⛔ ORDET "NÄRVARO" ÄR UPPTAGET ═══════════════════════════════════════════
 *
 * I lifehub.app är `groups/{gid}/narvaro/{uid}` vem som är online just nu (`useSkrivNarvaro`, `NARVARO_SAMLING`). Två samlingar med
 * samma ord för två saker hade blivit en fälla för nästa läsare (epiken, noten under begreppen). Koden säger därför `deltagande`.
 *
 * ══ ⛔ EN RAD PER PERSON OCH HÄNDELSE, OCH NYCKELN ÄR PERSONEN ════════════════
 *
 * `<händelser>/{händelse}/<deltagande>/{person}`, där person är medlemmens uid eller gästens `g_`-id (`GASTIDFORM`), samma nyckel som
 * svarsraden. Raden bär ett fält: `deltog`, sant eller falskt. Unikheten kommer ur sökvägen, som för svaren: det finns exakt en plats för
 * om Anna var med, och en ny markering skriver om den.
 *
 * ⛔ EN EGEN UNDERSAMLING OCH INTE ETT FÄLT PÅ SVARSRADEN. Svaret är personens eget (bara hen skriver det), deltagandet är ledarens
 * markering (bara admin och den som skapade händelsen skriver det). Två författare, två rader och två regler. Ett fält `deltog` på
 * svarsraden hade krävt en regel som släpper in två olika personer på samma dokument med olika fält, och en gäst har ingen svarsrad bland
 * medlemmarnas när hen svarat på en enda händelse (svaret ligger på inbjudan).
 *
 * ⛔ RADEN SKRIVS FÖR VARJE PERSON I LISTAN, OCKSÅ DEN SOM INTE VAR MED. "7 av 9" läses ur raderna: 7 med `deltog: true`, 9 rader. Hade bara
 * de som var med fått en rad hade nämnaren behövt räknas ur gruppens medlemmar NU, och den hade ändrats när någon gick med eller lämnade
 * gruppen långt efter träffen. Med en rad per person står svaret kvar som det var när ledaren sparade.
 *
 * ══ ⛔ UTFALLET STÅR PÅ HÄNDELSEN, OCH "GENOMFÖRD" ÄR ATT DET FINNS ════════════════
 *
 * Den faktiska tiden är ett faktum om händelsen, inte om en person: `utfall: { start, slut, sattAv, satt }` på händelsens eget dokument.
 * `start` och `slut` är väggklocka `YYYY-MM-DDTHH:MM` (`TIDPUNKTSFORM`, samma form som en post i en egen kalender), `sattAv` är skaparens
 * stämpel (`byggSkapare`) och `satt` en ISO-tid.
 *
 * ⛔ INGEN FLAGGA `genomford`. En händelse är genomförd när utfallet finns (regel 2). En flagga bredvid hade kunnat säga "genomförd" utan
 * tid eller tvärtom, och då hade två fält behövt hållas lika av varje skrivare.
 *
 * ⛔ DATUM OCH KLOCKSLAG I SAMMA FÄLT, INTE `tid` OCH `slutTid` SOM PÅ HÄNDELSEN. En träff från 22:00 till 01:00 slutar en annan dag än den
 * började, och då hade utfallet behövt ett eget `slutDatum` med sina egna regler. Med hela tidpunkten är "slut efter start" en jämförelse av
 * två strängar, både här och i regeln.
 *
 * ⛔ RADERNA OCH UTFALLET SKRIVS I EN BATCH (`createDeltagandekalla().spara`), allt eller inget. Hade raderna skrivits var för sig hade ett fel
 * halvvägs lämnat en händelse som ser genomförd ut med halva listan.
 *
 * ══ ⛔ VEM SOM SKRIVER, OCH VARFÖR DET ÄR REGELN OCH INTE VYN ═══════════════════
 *
 * Gruppens admin (ägare eller admin) och den som skapade händelsen. Samma två som får ändra händelsen i lifehub.app (`farAndraHandelsen`).
 * Medlemmar läser. Regeln står i `handelseregelfragment({ deltagande })`, och utfallet prövas av `opsHandelsefaltGiltiga` i appens eget
 * händelseblock. Vyn visar knappen bara för den som får (`kanRapportera`), men det är regeln som skyddar.
 *
 * ⛔ GÄSTER LÄSER INGET HÄR, SOM FÖR SVAREN. En gäst har ingen inloggning mot databasen (`lib/gast.js`, beslut 0011) och når bara servern.
 * Gästens egen rad finns (ledaren markerar gästen som alla andra), men den lämnar servern först när gästtjänsten fått en åtgärd för det.
 */

import { DELNINGSUID_FORM } from "./kalenderdelning.js";
import { KLOCKFORM } from "./handelsemodell.js";
import { TIDPUNKTSFORM, giltigtDatum } from "./kalendrar.js";
import { byggSkapare } from "./skapare.js";
import { arLedare } from "./ledare.js";

/** Fälten på en deltagarrad, exakt. Händelsen och personen står i sökvägen. Samma lista står i regeln. */
export const DELTAGANDEFALT = /** @type {const} */ (["deltog"]);

/** Fälten i en händelses `utfall`, exakt. Samma lista står i regeln. */
export const UTFALLSFALT = /** @type {const} */ (["start", "slut", "sattAv", "satt"]);

/**
 * Personens nyckel: ett uid eller en gästs `g_`-id. ⛔ SAMMA FORM SOM ETT UID I EN KALENDERDELNING, inte en kopia av den: ett Firebase-uid är
 * högst 128 tecken, och gästens `g_` plus 40 hex ryms i samma form.
 */
export const DELTAGARIDFORM = DELNINGSUID_FORM;

/**
 * Flest personer i en sparning. En batch i Firestore tar 500 skrivningar, och utfallet är en av dem. 400 lämnar marginal, och en lista
 * längre än så är inte en träff någon prickar av för hand.
 */
export const MAX_DELTAGARE = 400;

const ISOFORM = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/**
 * Orden i sammanställningen, på svenska och engelska. Komponenten och sammanställningen läser härifrån, så att ytan och en mening som
 * agenten skriver aldrig säger det olika (regel 2).
 * @type {import("./ord.js").Ordbok}
 */
export const ORD_DELTAGANDE = {
  genomford: { sv: "Genomförd", en: "Done" },
  av: { sv: "av", en: "of" },
  tim: { sv: "tim", en: "h" },
  min: { sv: "min", en: "min" },
  inteIfyllt: { sv: "Ingen har fyllt i vilka som var med än", en: "No one has filled in who took part yet" },
  handelse: { sv: "händelse", en: "event" },
  handelser: { sv: "händelser", en: "events" },
  vantar: { sv: "väntar på vilka som var med", en: "waiting for who took part" },
};

/** @param {string} s */
const tillMinuter = (s) => {
  const [d, t] = s.split("T");
  const [a, m, dag] = d.split("-").map(Number);
  const [h, min] = t.split(":").map(Number);
  return Date.UTC(a, m - 1, dag, h, min) / 60000;
};

/**
 * Om en tidpunkt `YYYY-MM-DDTHH:MM` finns: formen och dagen (inte 30 februari).
 * @param {unknown} s @returns {boolean}
 */
export function giltigTidpunkt(s) {
  return typeof s === "string" && TIDPUNKTSFORM.test(s) && giltigtDatum(s.slice(0, 10));
}

/**
 * Minuterna mellan två tidpunkter `YYYY-MM-DDTHH:MM`. Väggklocka utan zon, så en kväll när klockan ställs om räknas som den står.
 * @param {string} start @param {string} slut @returns {number}
 */
export function minuterMellan(start, slut) {
  if (!giltigTidpunkt(start) || !giltigTidpunkt(slut)) throw new Error(`minuterMellan: "${start}" och "${slut}" ska vara YYYY-MM-DDTHH:MM.`);
  return tillMinuter(slut) - tillMinuter(start);
}

/**
 * Den planerade tiden ur händelsens egna fält, som ett förval för utfallet: `{ start, slut }`, eller `null` när händelsen inte har både Från
 * och Till (en heldag, en händelse utan tid, eller "Datum ej satt"). Då finns ingen planerad längd, och ledaren skriver tiden själv.
 *
 * @param {import("./handelsemodell.js").Handelsetid} h
 * @returns {{ start: string, slut: string } | null}
 */
export function planeradTid(h) {
  if (!h || typeof h.datum !== "string" || h.heldag === true) return null;
  if (typeof h.tid !== "string" || !KLOCKFORM.test(h.tid) || typeof h.slutTid !== "string" || !KLOCKFORM.test(h.slutTid)) return null;
  const slutdag = typeof h.slutDatum === "string" && h.slutDatum > h.datum ? h.slutDatum : h.datum;
  const start = `${h.datum}T${h.tid}`;
  const slut = `${slutdag}T${h.slutTid}`;
  if (!giltigTidpunkt(start) || !giltigTidpunkt(slut) || slut <= start) return null;
  return { start, slut };
}

/**
 * Om händelsen är slut, så att det går att säga vilka som var med. `nu` är väggklocka `YYYY-MM-DDTHH:MM`.
 *
 * ⛔ SLUTET OCH INTE DAGEN. `harPasserat` (svaren) säger sant först dagen efter, och en ledare som fyller i direkt efter kvällens träff ska
 * kunna göra det samma kväll. Med Till är det slutet, med bara Från är det starten (träffen är igång och längden okänd), och utan tid är det
 * dagen efter sista dagen.
 *
 * ⛔ EN HÄNDELSE UTAN DATUM ÄR INTE SLUT ("Datum ej satt", 0.127.0): den har ingen dag som kan ha gått.
 *
 * @param {import("./handelsemodell.js").Handelsetid} h @param {string} nu
 * @returns {boolean}
 */
export function harSlutat(h, nu) {
  if (!giltigTidpunkt(nu)) throw new Error(`harSlutat: nu "${nu}" ska vara YYYY-MM-DDTHH:MM.`);
  if (!h || typeof h.datum !== "string" || !h.datum) return false;
  const plan = planeradTid(h);
  if (plan) return nu >= plan.slut;
  const sista = typeof h.slutDatum === "string" && h.slutDatum > h.datum ? h.slutDatum : h.datum;
  if (h.heldag !== true && typeof h.tid === "string" && KLOCKFORM.test(h.tid) && sista === h.datum) return nu >= `${h.datum}T${h.tid}`;
  return nu.slice(0, 10) > sista;
}

/**
 * Det som är fel i ett utfall, som meningar. Tom lista: inget fel. Samma prövning som regeln (`opsUtfallGiltigt`), med ett besked som säger
 * vad som var fel i stället för "Missing or insufficient permissions".
 *
 * @param {unknown} u
 * @returns {string[]}
 */
export function utfallFel(u) {
  if (!u || typeof u !== "object" || Array.isArray(u)) return ["Utfallet är inte ett utfall"];
  const r = /** @type {Record<string, unknown>} */ (u);
  /** @type {string[]} */
  const fel = [];
  const okanda = Object.keys(r).filter((k) => !(/** @type {readonly string[]} */ (UTFALLSFALT)).includes(k));
  if (okanda.length) fel.push(`Utfallet bär fälten ${okanda.join(", ")}, som inte hör dit`);
  if (!giltigTidpunkt(r.start)) fel.push("Början ska vara en tidpunkt, YYYY-MM-DDTHH:MM");
  if (!giltigTidpunkt(r.slut)) fel.push("Slutet ska vara en tidpunkt, YYYY-MM-DDTHH:MM");
  if (giltigTidpunkt(r.start) && giltigTidpunkt(r.slut) && /** @type {string} */ (r.slut) <= /** @type {string} */ (r.start)) fel.push("Slutet måste vara efter början");
  const av = /** @type {Record<string, unknown> | null} */ (r.sattAv && typeof r.sattAv === "object" ? r.sattAv : null);
  if (!av || typeof av.uid !== "string" || !av.uid) fel.push("Utfallet saknar vem som satte det");
  else if ("via" in av) fel.push("En klient skriver aldrig via på utfallets stämpel");
  if (typeof r.satt !== "string" || !ISOFORM.test(r.satt)) fel.push("När utfallet sattes ska vara en ISO-tid");
  return fel;
}

/**
 * Bygger ett utfall, eller kastar med skälet.
 *
 * @param {{ start: string, slut: string, skapare: { uid?: string | null, namn?: string, typ?: string, kalla?: string }, nu?: () => string }} arg
 * @returns {{ start: string, slut: string, sattAv: import("./skapare.js").Skapare, satt: string }}
 */
export function byggUtfall({ start, slut, skapare, nu = () => new Date().toISOString() }) {
  const sattAv = byggSkapare(skapare ?? {});
  const u = { start, slut, sattAv, satt: nu() };
  const fel = utfallFel(u);
  if (fel.length) throw new Error(`byggUtfall: ${fel.join(". ")}.`);
  return u;
}

/**
 * Bygger en deltagarrad, eller kastar.
 * @param {unknown} deltog @returns {{ deltog: boolean }}
 */
export function byggDeltagande(deltog) {
  if (typeof deltog !== "boolean") throw new Error(`byggDeltagande: deltog ska vara sant eller falskt, inte "${String(deltog)}".`);
  return { deltog };
}

/**
 * Förvalet i "Vilka var med?": en karta person till sant eller falskt, för varje person i listan.
 *
 * ⛔ FINNS RADER REDAN GÄLLER DE. Ledaren som öppnar en ifylld träff ska se det hen sparade, inte ett nytt förval ur svaren. Annars är de som
 * svarat Kommer förvalda, och alla andra inte. Ett normalt tillfälle är då ett tryck på Spara.
 *
 * ⛔ EN PERSON MED EN RAD MEN UTAN PLATS I LISTAN FÖLJER MED. Den som var med i oktober och lämnade gruppen i november ska stå kvar på
 * oktoberträffen, och raden ska inte försvinna för att ledaren sparar om.
 *
 * @param {{ personer: ReadonlyArray<{ id: string }>, svar?: ReadonlyArray<{ id: string, svar: string }>, rader?: ReadonlyArray<{ id: string, deltog: boolean }> }} arg
 * @returns {Map<string, boolean>}
 */
export function forvalDeltagande({ personer, svar = [], rader = [] }) {
  /** @type {Map<string, boolean>} */
  const ut = new Map();
  if (rader.length > 0) {
    const per = new Map(rader.map((r) => [r.id, r.deltog === true]));
    for (const p of personer ?? []) ut.set(p.id, per.get(p.id) ?? false);
    for (const r of rader) if (!ut.has(r.id)) ut.set(r.id, r.deltog === true);
    return ut;
  }
  const kommer = new Set(svar.filter((s) => s.svar === "kommer").map((s) => s.id));
  for (const p of personer ?? []) ut.set(p.id, kommer.has(p.id));
  return ut;
}

/**
 * En längd i minuter som text: "2 tim", "1 tim 30 min", "45 min".
 * @param {number} minuter @param {string} [sprak]
 */
export function langdText(minuter, sprak = "sv") {
  const o = sprak === "en" ? "en" : "sv";
  const tim = ORD_DELTAGANDE.tim[o];
  const min = ORD_DELTAGANDE.min[o];
  const h = Math.floor(minuter / 60);
  const m = minuter % 60;
  if (h === 0) return `${m} ${min}`;
  return m === 0 ? `${h} ${tim}` : `${h} ${tim} ${m} ${min}`;
}

/**
 * @typedef {object} Deltagandesammanstallning
 * @property {boolean} genomford Utfallet finns.
 * @property {number} var Rader med `deltog: true`.
 * @property {number} av Alla rader.
 * @property {number | null} minuter Utfallets längd, `null` utan utfall.
 * @property {string} text "Genomförd, 7 av 9, 2 tim", eller "Ingen har fyllt i vilka som var med än".
 */

/**
 * Hur det gick: genomförd eller inte, hur många av hur många, och hur länge.
 *
 * ⛔ TOMT ÄR ETT SVAR (regel 5). Utan utfall är texten "Ingen har fyllt i vilka som var med än", inte en tom rad: en tom rad hade inte gått att
 * skilja från en händelse som inte frågar. "0 av 9" skrivs ut som det står.
 *
 * @param {{ rader: ReadonlyArray<{ id: string, deltog: boolean }>, utfall?: { start: string, slut: string } | null, sprak?: string }} arg
 * @returns {Deltagandesammanstallning}
 */
export function sammanstallDeltagande({ rader, utfall, sprak = "sv" }) {
  const o = sprak === "en" ? "en" : "sv";
  const av = (rader ?? []).length;
  const var_ = (rader ?? []).filter((r) => r.deltog === true).length;
  if (!utfall || !giltigTidpunkt(utfall.start) || !giltigTidpunkt(utfall.slut)) {
    return { genomford: false, var: var_, av, minuter: null, text: ORD_DELTAGANDE.inteIfyllt[o] };
  }
  const minuter = minuterMellan(utfall.start, utfall.slut);
  return { genomford: true, var: var_, av, minuter, text: `${ORD_DELTAGANDE.genomford[o]}, ${var_} ${ORD_DELTAGANDE.av[o]} ${av}, ${langdText(minuter, o)}` };
}

/**
 * Om personen får rapportera vilka som var med på händelsen: gruppens ägare eller admin, eller den som skapade händelsen, och alltid med ett
 * aktivt medlemskap (0.287.0, cllp/lifehub.app#1067 skiva 4).
 *
 * SAMMA FRÅGA SOM REGELN `opsFarRapportera` I `handelseregelfragment({ deltagande })`, i klientens språk. Regeln skyddar, den här säger
 * bara vad en yta ska erbjuda. Skaparen läses som regeln läser den: `skapadAv` som en karta med `uid`. Den gamla strängformen ger inget.
 *
 * @param {{ skapadAv?: unknown } | null | undefined} handelse
 * @param {string | null | undefined} uid Den inloggade.
 * @param {{ roll?: unknown, status?: unknown } | null | undefined} medlemskap Personens medlemskap i händelsens grupp.
 * @returns {boolean}
 */
export function farRapportera(handelse, uid, medlemskap) {
  if (!uid || !medlemskap || (medlemskap.status ?? "aktiv") !== "aktiv") return false;
  if (arLedare(medlemskap)) return true;
  const s = handelse && typeof handelse.skapadAv === "object" && handelse.skapadAv !== null ? /** @type {{ uid?: unknown }} */ (handelse.skapadAv) : null;
  return Boolean(s) && s?.uid === uid;
}

/**
 * Händelserna i EN grupp som väntar på att personen fyller i vilka som var med: de frågar (appens beslut), de är slut (`harSlutat`), de har
 * inget utfall, de är inte arkiverade, och personen får rapportera dem (`farRapportera`). Äldst först. (0.287.0, cllp/lifehub.app#1067
 * skiva 4: raden "2 sammankomster väntar på vilka som var med".)
 *
 * HÄRLEDD OCH INTE SKRIVEN, som `svarsrader`. Raden försvinner när utfallet sparas, utan server och utan en post per ledare. Den läser
 * bara händelsernas egna fält (utfallet står på händelsen), alltså inga deltagarrader: en app som redan listar gruppens händelser behöver
 * ingen läsning till.
 *
 * VILKA TYPER SOM FRÅGAR ÄR APPENS BESLUT (`fragar`), och det finns inget förval. Ramverket vet inte vad en sammankomst är, och "alla
 * händelser" hade gett en rad om varje möte och varje deadline.
 *
 * `fran` ÄR APPENS GRÄNS BAKÅT, och utan den räknas allt. En händelse som slutade innan någon kunde rapportera hade annars väntat för
 * alltid. Gränsen gäller händelsens första dag.
 *
 * @template {{ id?: string, datum?: string, slutDatum?: string, tid?: string, slutTid?: string, heldag?: boolean, utfall?: unknown, arkiverad?: unknown, skapadAv?: unknown }} H
 * @param {object} arg
 * @param {ReadonlyArray<H> | null | undefined} arg.handelser En grupps händelser.
 * @param {string | null | undefined} arg.uid Den inloggade.
 * @param {{ roll?: unknown, status?: unknown } | null | undefined} arg.medlemskap Personens medlemskap i gruppen. Utan det: ingenting.
 * @param {string} arg.nu Väggklocka `YYYY-MM-DDTHH:MM` i hubbens zon.
 * @param {(h: H) => boolean} arg.fragar Om händelsen frågar vilka som var med.
 * @param {string} [arg.fran] `YYYY-MM-DD`. Händelser som började före den dagen räknas inte.
 * @returns {H[]}
 */
export function vantarPaDeltagande({ handelser, uid, medlemskap, nu, fragar, fran }) {
  if (typeof fragar !== "function") {
    throw new Error("vantarPaDeltagande: fragar krävs. Vilka händelsetyper som frågar vilka som var med är appens beslut, och utan det hade varje möte väntat.");
  }
  if (!giltigTidpunkt(nu)) throw new Error(`vantarPaDeltagande: nu "${nu}" ska vara YYYY-MM-DDTHH:MM.`);
  if (fran !== undefined && (typeof fran !== "string" || !giltigtDatum(fran))) throw new Error(`vantarPaDeltagande: fran "${String(fran)}" ska vara YYYY-MM-DD.`);
  return (handelser ?? [])
    .filter((h) => h && h.arkiverad !== true && !h.utfall && typeof h.datum === "string" && (!fran || h.datum >= fran))
    .filter((h) => fragar(h) && harSlutat(h, nu) && farRapportera(h, uid, medlemskap))
    .sort((a, b) => `${a.datum}T${a.tid ?? ""}`.localeCompare(`${b.datum}T${b.tid ?? ""}`));
}

/**
 * Raden som säger hur många som väntar: "2 händelser väntar på vilka som var med". Appen ger sitt eget ord för händelsen när bara en sort
 * frågar ("2 sammankomster väntar på vilka som var med"), så att raden säger vad det är.
 *
 * @param {number} antal
 * @param {{ sprak?: string, en?: { sv: string, en?: string }, flera?: { sv: string, en?: string } }} [val] `en` och `flera`: ordet i singular och plural.
 * @returns {string}
 */
export function vantarText(antal, { sprak = "sv", en, flera } = {}) {
  if (!Number.isInteger(antal) || antal < 0) throw new Error(`vantarText: antal ska vara ett heltal från 0, inte "${String(antal)}".`);
  const o = sprak === "en" ? "en" : "sv";
  const ord = antal === 1 ? (en ?? ORD_DELTAGANDE.handelse) : (flera ?? ORD_DELTAGANDE.handelser);
  return `${antal} ${ord[o] ?? ord.sv} ${ORD_DELTAGANDE.vantar[o]}`;
}
