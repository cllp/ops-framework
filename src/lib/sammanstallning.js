/**
 * Sammanställningen av deltagandet, och den som fil (0.288.0, cllp/lifehub.app#1067 skiva 5).
 *
 * ══ ⛔ VARFÖR DEN HÄR FILEN FINNS ═════════════════════════════════════════════
 *
 * Epiken cllp/lifehub.app#1067, skiva 5: ledaren eller personalen ber agenten "ta fram närvaron för Gitarr nybörjare i höstas", och svaret är
 * en sammanfattning och en fil i gruppens bibliotek. Samma sammanställning ska gå att hämta med ett program. Skiva 1 (0.285.0, `deltagande.js`)
 * gav raderna och utfallet per händelse. Det här är frågan över en period: vilka händelser, hur länge, vilka var med.
 *
 * Ramverket äger sammanställningen och filens form med neutrala ord och minuter. Appen äger anropet, agentverktyget och filen i biblioteket.
 * Studieförbundets del (kolumnernas ordning och namn, minuter omräknade till studietimmar) är konfiguration i hubben och skickas in. Samma sak
 * bär idrottsföreningens aktivitetsstöd, personalliggaren och ett bolags tidsunderlag, så ingenting här vet vad en studiecirkel är.
 *
 * ══ ⛔ RENA FUNKTIONER, INGENTING LAGRAS ═════════════════════════════════════
 *
 * Appen läser händelserna, raderna och personerna och skickar in dem. Inget här rör Firebase, och inget skrivs: sammanställningen räknas
 * fram varje gång (epiken: "Ingenting lagras i förväg; filen är en ögonblicksbild"). En lagrad sammanställning hade varit en andra sanning
 * bredvid raderna, och den hade inte ändrats när ledaren rättade en träff i efterhand (regel 2).
 *
 * ══ ⛔ EJ RAPPORTERAD ÄR INTE NOLL ══════════════════════════════════════════
 *
 * En händelse utan utfall listas, med status `ejRapporterad` och `null` i antal och faktisk tid. Hade den räknats som noll hade "0 av 9"
 * inte gått att skilja från en träff där ingen kom, och totalen hade sett fullständig ut fast den inte var det (regel 5). Summan säger hur
 * många som saknar rapport, och de räknas inte in i minuterna.
 *
 * ⛔ `nu` KRÄVS. En händelse i perioden som inte är slut än (terminen pågår) har inget utfall av ett helt annat skäl än att någon glömt.
 * Utan väggklockan hade den stått som "ej rapporterad", och handläggaren hade jagat en ledare för en träff som inte ägt rum. Den får status
 * `ejSlut`. Samma `harSlutat` som raden "väntar på vilka som var med" (`vantarPaDeltagande`), så att de två aldrig säger olika.
 *
 * ══ ⛔ PERSONER SOM LÄMNAT GRUPPEN STÅR KVAR ═════════════════════════════════
 *
 * Raderna är svaret som det var när ledaren sparade (`deltagande.js`). En person med en rad men utan plats i `personer` räknas och listas,
 * med `namn: null`, och i filen som "Namn saknas" med sitt id. Hade sammanställningen bara räknat dagens medlemmar hade oktober ändrats av att
 * någon gick ur i november.
 */

import { ORD_DELTAGANDE, giltigTidpunkt, harSlutat, minuterMellan, planeradTid } from "./deltagande.js";
import { GASTIDFORM } from "./gast.js";
import { giltigtDatum } from "./kalendrar.js";

/** Händelsens läge i sammanställningen: utfall finns, slut men inget utfall, eller inte slut än. */
export const SAMMANSTALLNINGSSTATUS = /** @type {const} */ (["rapporterad", "ejRapporterad", "ejSlut"]);

/**
 * Orden i sammanställningen och filens rubriker, på svenska och engelska. "Genomförd" lånas ur `ORD_DELTAGANDE` och står inte här: samma
 * ord på panelen och i filen, ett hem (regel 2).
 * @type {import("./ord.js").Ordbok}
 */
export const ORD_SAMMANSTALLNING = {
  ejRapporterad: { sv: "Ej rapporterad", en: "Not reported" },
  ejSlut: { sv: "Inte slut än", en: "Not over yet" },
  gast: { sv: "gäst", en: "guest" },
  namnSaknas: { sv: "Namn saknas", en: "Name missing" },
  utanRubrik: { sv: "Utan rubrik", en: "Untitled" },
  enheterOm: { sv: "enheter om", en: "units of" },
  id: { sv: "Id", en: "Id" },
  datum: { sv: "Datum", en: "Date" },
  rubrik: { sv: "Rubrik", en: "Title" },
  typ: { sv: "Typ", en: "Type" },
  status: { sv: "Status", en: "Status" },
  planeradMin: { sv: "Planerad tid (min)", en: "Planned time (min)" },
  faktiskMin: { sv: "Faktisk tid (min)", en: "Actual time (min)" },
  planeradEnheter: { sv: "Planerad tid", en: "Planned time" },
  faktiskEnheter: { sv: "Faktisk tid", en: "Actual time" },
  faktiskStart: { sv: "Började", en: "Started" },
  faktiskSlut: { sv: "Slutade", en: "Ended" },
  med: { sv: "Var med", en: "Took part" },
  utan: { sv: "Var inte med", en: "Did not take part" },
  deltagare: { sv: "Vilka var med", en: "Who took part" },
};

/**
 * Kolumnerna filen kan ha. `personer` är ett block: en kolumn per person, med 1 för med och 0 för inte med.
 */
export const SAMMANSTALLNINGSKOLUMNER = /** @type {const} */ ([
  "id",
  "datum",
  "rubrik",
  "typ",
  "status",
  "planeradMin",
  "faktiskMin",
  "planeradEnheter",
  "faktiskEnheter",
  "faktiskStart",
  "faktiskSlut",
  "med",
  "utan",
  "deltagare",
  "personer",
]);

/**
 * @typedef {object} SammanstalldPerson
 * @property {string} id Uid eller gästens `g_`-id.
 * @property {string | null} namn Ur `personer`, `null` när personen inte står där (till exempel har lämnat gruppen).
 * @property {boolean} gast
 */

/**
 * @typedef {object} SammanstalldHandelse
 * @property {string} id
 * @property {string} datum `YYYY-MM-DD`, händelsens första dag.
 * @property {string | null} rubrik
 * @property {string | null} typ
 * @property {"rapporterad" | "ejRapporterad" | "ejSlut"} status
 * @property {number | null} planeradeMinuter Ur Från och Till, `null` för en heldag eller utan Till.
 * @property {number | null} faktiskaMinuter Ur utfallet, `null` utan utfall.
 * @property {{ start: string, slut: string } | null} faktisk Utfallets tidpunkter, `null` utan utfall.
 * @property {number | null} antalMed `null` utan utfall: inte rapporterad är inte noll.
 * @property {number | null} antalUtan
 * @property {SammanstalldPerson[]} med Tom utan utfall.
 * @property {SammanstalldPerson[]} utan
 */

/**
 * @typedef {object} Sammanstallning
 * @property {string} fran
 * @property {string} till
 * @property {string | null} grupp Händelsernas `groupId`, `null` när ingen bär något.
 * @property {SammanstalldHandelse[]} handelser Äldst först.
 * @property {Array<SammanstalldPerson & { tillfallen: number }>} deltagare De som var med minst en gång, med hur många gånger.
 * @property {Array<SammanstalldPerson>} personer Alla som står på någon rapporterad händelses lista, med eller utan. Filens personblock.
 * @property {{ handelser: number, rapporterade: number, ejRapporterade: number, ejSlut: number, unikaDeltagare: number, deltagartillfallen: number, faktiskaMinuter: number }} summa
 */

/** @param {string | null} a @param {string | null} b */
const namnordning = (a, b) => (a === null ? (b === null ? 0 : 1) : b === null ? -1 : a.localeCompare(b, "sv"));

/** @param {SammanstalldPerson} a @param {SammanstalldPerson} b */
const personordning = (a, b) => namnordning(a.namn, b.namn) || a.id.localeCompare(b.id);

/**
 * Sammanställningen för EN grupp och en period: en rad per händelse som frågar, med planerad och faktisk tid och vilka som var med.
 * Ingenting lagras.
 *
 * `fragar` ÄR APPENS BESLUT, som i `vantarPaDeltagande`, och det finns inget förval: ramverket vet inte vilka typer som frågar vilka som var med.
 * Perioden gäller händelsens första dag, `fran` och `till` båda med. Arkiverade händelser och händelser utan datum räknas inte.
 *
 * ⛔ EN GRUPP. Bär händelserna mer än ett `groupId` kastar den: unika deltagare över två grupper är ett annat tal än två gruppers summa, och en
 * blandning hade gett ett tal som ser rätt ut. Personalens sammanställning över många grupper (skiva 6) är ett anrop per grupp.
 *
 * @param {object} arg
 * @param {ReadonlyArray<{ id: string, datum?: string, slutDatum?: string, tid?: string, slutTid?: string, heldag?: boolean, rubrik?: unknown, typ?: unknown, utfall?: unknown, arkiverad?: unknown, groupId?: unknown }>} arg.handelser En grupps händelser.
 * @param {ReadonlyMap<string, ReadonlyArray<{ id: string, deltog: unknown }>> | Readonly<Record<string, ReadonlyArray<{ id: string, deltog: unknown }>>>} [arg.rader] Deltagarraderna per händelse-id (`createDeltagandekalla().lista`).
 * @param {ReadonlyArray<{ id: string, namn?: unknown, gast?: unknown }>} [arg.personer] Namnen. Gäster med `gast: true` (ett `g_`-id räcker också).
 * @param {string} arg.fran `YYYY-MM-DD`, första dagen.
 * @param {string} arg.till `YYYY-MM-DD`, sista dagen.
 * @param {string} arg.nu Väggklocka `YYYY-MM-DDTHH:MM` i hubbens zon.
 * @param {(h: any) => boolean} arg.fragar Om händelsen frågar vilka som var med.
 * @returns {Sammanstallning}
 */
export function sammanstall({ handelser, rader = {}, personer = [], fran, till, nu, fragar }) {
  if (typeof fragar !== "function") {
    throw new Error("sammanstall: fragar krävs. Vilka händelsetyper som frågar vilka som var med är appens beslut, och utan det hade varje möte räknats.");
  }
  if (typeof fran !== "string" || !giltigtDatum(fran)) throw new Error(`sammanstall: fran "${String(fran)}" ska vara YYYY-MM-DD.`);
  if (typeof till !== "string" || !giltigtDatum(till)) throw new Error(`sammanstall: till "${String(till)}" ska vara YYYY-MM-DD.`);
  if (till < fran) throw new Error(`sammanstall: till ${till} är före fran ${fran}.`);
  if (!giltigTidpunkt(nu)) throw new Error(`sammanstall: nu "${String(nu)}" ska vara YYYY-MM-DDTHH:MM. Utan väggklockan går det inte att skilja en händelse som inte ägt rum från en som saknar rapport.`);
  if (!Array.isArray(handelser)) throw new Error("sammanstall: handelser ska vara en lista.");

  /** @param {string} hid */
  const raderFor = (hid) => (rader instanceof Map ? rader.get(hid) : /** @type {Record<string, any>} */ (rader)[hid]) ?? [];

  /** @type {Map<string, { namn: string | null, gast: boolean }>} */
  const kanda = new Map();
  for (const p of personer ?? []) {
    if (!p || typeof p.id !== "string") continue;
    kanda.set(p.id, { namn: typeof p.namn === "string" && p.namn.trim() ? p.namn.trim() : null, gast: p.gast === true || GASTIDFORM.test(p.id) });
  }
  /** @param {string} id @returns {SammanstalldPerson} */
  const person = (id) => {
    const k = kanda.get(id);
    return { id, namn: k?.namn ?? null, gast: k ? k.gast : GASTIDFORM.test(id) };
  };

  const valda = handelser
    .filter((h) => h && h.arkiverad !== true && typeof h.datum === "string" && giltigtDatum(h.datum) && h.datum >= fran && h.datum <= till)
    .filter((h) => fragar(h));

  const grupper = new Set(valda.map((h) => h.groupId).filter((g) => typeof g === "string" && g));
  if (grupper.size > 1) throw new Error(`sammanstall: händelserna hör till ${grupper.size} grupper (${[...grupper].sort().join(", ")}). En sammanställning gäller en grupp.`);

  /** @type {Map<string, SammanstalldPerson & { tillfallen: number }>} */
  const deltagare = new Map();
  /** @type {Map<string, SammanstalldPerson>} */
  const allaPaListor = new Map();

  /** @type {SammanstalldHandelse[]} */
  const ut = valda
    .map((h) => {
      const plan = planeradTid(h);
      const u = /** @type {{ start?: unknown, slut?: unknown } | null} */ (h.utfall && typeof h.utfall === "object" ? h.utfall : null);
      const harUtfall = Boolean(u) && giltigTidpunkt(u?.start) && giltigTidpunkt(u?.slut) && /** @type {string} */ (u?.slut) > /** @type {string} */ (u?.start);
      const bas = {
        id: h.id,
        datum: /** @type {string} */ (h.datum),
        rubrik: typeof h.rubrik === "string" && h.rubrik.trim() ? h.rubrik : null,
        typ: typeof h.typ === "string" && h.typ ? h.typ : null,
        planeradeMinuter: plan ? minuterMellan(plan.start, plan.slut) : null,
        tid: typeof h.tid === "string" ? h.tid : "",
      };
      if (!harUtfall) {
        const status = /** @type {"ejRapporterad" | "ejSlut"} */ (harSlutat(h, nu) ? "ejRapporterad" : "ejSlut");
        return { ...bas, status, faktiskaMinuter: null, faktisk: null, antalMed: null, antalUtan: null, med: [], utan: [] };
      }
      const start = /** @type {string} */ (u?.start);
      const slut = /** @type {string} */ (u?.slut);
      /** @type {SammanstalldPerson[]} */
      const med = [];
      /** @type {SammanstalldPerson[]} */
      const utan = [];
      const sedda = new Set();
      for (const r of raderFor(h.id)) {
        if (!r || typeof r.id !== "string" || sedda.has(r.id)) continue;
        sedda.add(r.id);
        const p = person(r.id);
        allaPaListor.set(p.id, p);
        if (r.deltog === true) {
          med.push(p);
          const d = deltagare.get(p.id) ?? { ...p, tillfallen: 0 };
          d.tillfallen += 1;
          deltagare.set(p.id, d);
        } else utan.push(p);
      }
      med.sort(personordning);
      utan.sort(personordning);
      return { ...bas, status: /** @type {const} */ ("rapporterad"), faktiskaMinuter: minuterMellan(start, slut), faktisk: { start, slut }, antalMed: med.length, antalUtan: utan.length, med, utan };
    })
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.tid.localeCompare(b.tid) || a.id.localeCompare(b.id))
    .map(({ tid: _tid, ...h }) => h);

  const rapporterade = ut.filter((h) => h.status === "rapporterad");
  return {
    fran,
    till,
    grupp: grupper.size === 1 ? /** @type {string} */ ([...grupper][0]) : null,
    handelser: ut,
    deltagare: [...deltagare.values()].sort(personordning),
    personer: [...allaPaListor.values()].sort(personordning),
    summa: {
      handelser: ut.length,
      rapporterade: rapporterade.length,
      ejRapporterade: ut.filter((h) => h.status === "ejRapporterad").length,
      ejSlut: ut.filter((h) => h.status === "ejSlut").length,
      unikaDeltagare: deltagare.size,
      deltagartillfallen: rapporterade.reduce((s, h) => s + (h.antalMed ?? 0), 0),
      faktiskaMinuter: rapporterade.reduce((s, h) => s + (h.faktiskaMinuter ?? 0), 0),
    },
  };
}

/** Avgränsaren i filen. Se `sammanstallningCsv` för varför. */
export const CSV_AVGRANSARE = ";";

/**
 * En cell som text i filen. Citattecken runt när cellen bär avgränsaren, ett citattecken eller en radbrytning, och citattecken inuti
 * dubbleras (RFC 4180). Ett komma citeras inte: avgränsaren är semikolon, och ett citerat "2,67" läses av en del program som text.
 *
 * ⛔ TEXT SOM BÖRJAR MED = + - @ ELLER TAB FÅR EN APOSTROF FÖRST. Rubriken och namnen är vad användare skrivit, och Excel läser
 * "=HYPERLINK(...)" i en cell som en formel (CSV-injektion). Apostrofen visas inte som en del av värdet i Excel och gör cellen till text.
 * Bara text, aldrig ett tal: minuterna är tal och ska gå att räkna med.
 *
 * @param {string | number | null} v
 * @param {{ tal?: boolean }} [val]
 * @returns {string}
 */
export function csvCell(v, { tal = false } = {}) {
  if (v === null || v === undefined) return "";
  let s = String(v);
  if (!tal && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Sammanställningen som CSV: en rad per händelse, och (om kolumnen `personer` är med) en kolumn per person med 1 eller 0.
 *
 * ══ ⛔ EN RAD PER HÄNDELSE, OCH PERSONERNA SOM KOLUMNER ═══════════════════════
 *
 * En rad per händelse och person hade varit den "rena" formen, men då står händelsens minuter på varje persons rad, och den som summerar
 * kolumnen i ett kalkylark får minuterna gånger antalet personer. Det är just det tal som skickas vidare till en bidragsgivare. Med en rad per
 * händelse är SUMMA(tid) tiden, SUMMA(Var med) deltagartillfällena och ANTAL(rader) händelserna, utan villkor. Personblocket är den vanliga
 * närvarolistan: SUMMA i en persons kolumn är hur många gånger hen var med, och SUMMA på raden är samma tal som "Var med".
 *
 * ⛔ EN TOM CELL ÄR ETT TAL SOM SAKNAS, OCH STATUSKOLUMNEN SÄGER VARFÖR. En händelse utan rapport har tomt i tid, antal och personblocket,
 * inte 0: en nolla hade räknats som att ingen kom, och SUMMA hoppar över en tom cell. Planerad tid är tom för en heldag eller utan Till.
 * En text i en talkolumn ("ej rapporterad") hade gjort kolumnen oräknebar i ett program, så texten står i Status.
 *
 * ══ ⛔ SEMIKOLON, BOM OCH CRLF ════════════════════════════════════════════════
 *
 * Semikolon: svensk Excel har decimalkomma och läser därför listor med semikolon. En kommaseparerad fil öppnas där som en enda kolumn, och de
 * som tar emot filen sitter i svensk Excel. En omräknad tid skrivs med decimalkomma på svenska och decimalpunkt på engelska.
 * BOM (U+FEFF) först: utan den läser Excel filen som Windows-1252, och "Åsa" blir "Ã…sa". Python läser den med `utf-8-sig`.
 * CRLF mellan raderna, som RFC 4180 säger, och efter den sista.
 *
 * ══ ⛔ OMRÄKNINGEN ÄR HUBBENS, INTE RAMVERKETS ══════════════════════════════
 *
 * Minuter är förvalet. `minuterPer` räknar om till en egen enhet i kolumnerna `planeradEnheter` och `faktiskEnheter` (avrundat till två
 * decimaler), med `enhet` som namn i rubriken. Studietimmen (45 minuter) är en hypotes som ska stämmas av med pilotförbundet, och den står
 * därför inte som förval här utan i studieförbundets hubb. Minutkolumnerna står kvar bredvid, så att omräkningen går att kontrollera.
 *
 * @param {Sammanstallning} s
 * @param {object} [val]
 * @param {ReadonlyArray<string | { nyckel: string, rubrik?: string }>} [val.kolumner] Ordningen och, med `rubrik`, namnet. Nycklarna i
 *   `SAMMANSTALLNINGSKOLUMNER`. Förval: datum, rubrik, status, planeradMin, faktiskMin, (planeradEnheter, faktiskEnheter med `minuterPer`), med, utan, personer.
 * @param {string} [val.sprak] `sv` (förval) eller `en`: rubrikerna, statusorden och decimaltecknet.
 * @param {number} [val.minuterPer] Minuter per enhet, till exempel 45. Utan den finns inga enhetskolumner.
 * @param {string} [val.enhet] Enhetens namn i rubriken, till exempel "studietimmar". Förval: "enheter om 45 min".
 * @returns {string}
 */
export function sammanstallningCsv(s, { kolumner, sprak = "sv", minuterPer, enhet } = {}) {
  if (!s || !Array.isArray(s.handelser) || !Array.isArray(s.personer)) throw new Error("sammanstallningCsv: s ska vara en sammanställning ur sammanstall().");
  const o = sprak === "en" ? "en" : "sv";
  if (minuterPer !== undefined && !(typeof minuterPer === "number" && Number.isFinite(minuterPer) && minuterPer > 0)) {
    throw new Error(`sammanstallningCsv: minuterPer ska vara ett tal större än 0, inte "${String(minuterPer)}".`);
  }
  if (enhet !== undefined && (typeof enhet !== "string" || !enhet.trim())) throw new Error("sammanstallningCsv: enhet ska vara en text.");
  if (enhet !== undefined && minuterPer === undefined) throw new Error("sammanstallningCsv: enhet utan minuterPer. Namnet behöver en omräkning.");

  const forval = ["datum", "rubrik", "status", "planeradMin", "faktiskMin", ...(minuterPer ? ["planeradEnheter", "faktiskEnheter"] : []), "med", "utan", "personer"];
  const valda = (kolumner ?? forval).map((k) => (typeof k === "string" ? { nyckel: k, rubrik: undefined } : { nyckel: k?.nyckel, rubrik: k?.rubrik }));
  if (valda.length === 0) throw new Error("sammanstallningCsv: kolumner är tom. En fil utan kolumner säger ingenting.");
  const sedda = new Set();
  for (const k of valda) {
    if (!(/** @type {readonly string[]} */ (SAMMANSTALLNINGSKOLUMNER)).includes(/** @type {string} */ (k.nyckel))) {
      throw new Error(`sammanstallningCsv: okänd kolumn "${String(k.nyckel)}". Kolumnerna är ${SAMMANSTALLNINGSKOLUMNER.join(", ")}.`);
    }
    if (sedda.has(k.nyckel)) throw new Error(`sammanstallningCsv: kolumnen "${k.nyckel}" står två gånger.`);
    sedda.add(k.nyckel);
    if (k.rubrik !== undefined && (typeof k.rubrik !== "string" || !k.rubrik.trim())) throw new Error(`sammanstallningCsv: rubriken för "${k.nyckel}" ska vara en text.`);
    if (k.nyckel === "personer" && k.rubrik !== undefined) throw new Error("sammanstallningCsv: personer är ett block med en rubrik per person och tar ingen egen rubrik.");
    if ((k.nyckel === "planeradEnheter" || k.nyckel === "faktiskEnheter") && minuterPer === undefined) {
      throw new Error(`sammanstallningCsv: kolumnen "${k.nyckel}" kräver minuterPer. Ramverket har ingen förvald enhet.`);
    }
  }

  const ord = /** @param {string} n */ (n) => ORD_SAMMANSTALLNING[n][o];
  const enhetsnamn = enhet ?? `${ord("enheterOm")} ${String(minuterPer).replace(".", o === "sv" ? "," : ".")} min`;
  /** @param {SammanstalldPerson} p */
  const personnamn = (p) => `${p.namn ?? `${ord("namnSaknas")} (${p.id})`}${p.gast ? ` (${ord("gast")})` : ""}`;

  /** @type {string[]} */
  const personrubriker = [];
  const anvanda = new Map();
  for (const p of s.personer) {
    const bas = personnamn(p);
    const n = (anvanda.get(bas) ?? 0) + 1;
    anvanda.set(bas, n);
    personrubriker.push(n === 1 ? bas : `${bas} (${n})`);
  }

  /** @param {number | null} min */
  const omraknat = (min) => {
    if (min === null || !minuterPer) return null;
    const v = Math.round((min / minuterPer) * 100) / 100;
    return o === "sv" ? String(v).replace(".", ",") : String(v);
  };
  /** @param {string} t */
  const tidpunkt = (t) => t.replace("T", " ");
  const statusord = { rapporterad: ORD_DELTAGANDE.genomford[o], ejRapporterad: ord("ejRapporterad"), ejSlut: ord("ejSlut") };

  /** @type {string[]} */
  const rubrikrad = [];
  for (const k of valda) {
    if (k.nyckel === "personer") rubrikrad.push(...personrubriker.map((r) => csvCell(r)));
    else if (k.rubrik !== undefined) rubrikrad.push(csvCell(k.rubrik));
    else if (k.nyckel === "planeradEnheter" || k.nyckel === "faktiskEnheter") rubrikrad.push(csvCell(`${ord(k.nyckel)} (${enhetsnamn})`));
    else rubrikrad.push(csvCell(ord(/** @type {string} */ (k.nyckel))));
  }

  const rader = [rubrikrad.join(CSV_AVGRANSARE)];
  for (const h of s.handelser) {
    const rapp = h.status === "rapporterad";
    const medIds = new Set(h.med.map((p) => p.id));
    const utanIds = new Set(h.utan.map((p) => p.id));
    /** @type {string[]} */
    const celler = [];
    for (const k of valda) {
      switch (k.nyckel) {
        case "id": celler.push(csvCell(h.id)); break;
        case "datum": celler.push(csvCell(h.datum)); break;
        case "rubrik": celler.push(csvCell(h.rubrik ?? ord("utanRubrik"))); break;
        case "typ": celler.push(csvCell(h.typ)); break;
        case "status": celler.push(csvCell(statusord[h.status])); break;
        case "planeradMin": celler.push(csvCell(h.planeradeMinuter, { tal: true })); break;
        case "faktiskMin": celler.push(csvCell(h.faktiskaMinuter, { tal: true })); break;
        case "planeradEnheter": celler.push(csvCell(omraknat(h.planeradeMinuter), { tal: true })); break;
        case "faktiskEnheter": celler.push(csvCell(omraknat(h.faktiskaMinuter), { tal: true })); break;
        case "faktiskStart": celler.push(csvCell(h.faktisk ? tidpunkt(h.faktisk.start) : null)); break;
        case "faktiskSlut": celler.push(csvCell(h.faktisk ? tidpunkt(h.faktisk.slut) : null)); break;
        case "med": celler.push(csvCell(h.antalMed, { tal: true })); break;
        case "utan": celler.push(csvCell(h.antalUtan, { tal: true })); break;
        case "deltagare": celler.push(csvCell(rapp ? h.med.map(personnamn).join(", ") : null)); break;
        case "personer":
          for (const p of s.personer) celler.push(!rapp ? "" : medIds.has(p.id) ? "1" : utanIds.has(p.id) ? "0" : "");
          break;
      }
    }
    rader.push(celler.join(CSV_AVGRANSARE));
  }
  return `\uFEFF${rader.join("\r\n")}\r\n`;
}
