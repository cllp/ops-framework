/**
 * Kalenderns räkning: månader, rutnät och vilka poster som ligger på en dag.
 *
 * ⛔ REN LOGIK, INGEN JSX. Att den 1 oktober 2026 är en torsdag, och att en
 * måndagsförsta månad inleds med tre tomma rutor, går att prova utan att rendera
 * något. Ett prov som måste montera en komponent för att kontrollera en
 * veckodag är ett prov som blir rött av fel anledning den dagen någon byter en
 * klass.
 *
 * ⛔ MÅNDAG FÖRST. Svensk vecka börjar på måndag, och `Date.getDay()` säger 0
 * för söndag. Den omräkningen är precis en sådan rad man skriver fel en gång
 * och sedan aldrig tittar på igen, så den bor här med ett eget prov.
 *
 * ⛔ DATUM ÄR STRÄNGAR, `YYYY-MM-DD`, HELA VÄGEN. Ett `Date`-objekt bär en
 * tidszon, och en post som skrivs "2026-10-31" i en JSON blir kvällen den 30:e
 * i en webbläsare väster om Greenwich. Jämför man strängar finns det problemet
 * inte att ha.
 */

import { delaModultypId } from "./modultyper.js";

/**
 * @typedef {object} CalendarEntry
 * @property {string} id
 * @property {string} date `YYYY-MM-DD`.
 * @property {string} title
 * @property {"oppet"|"pagar"|"vantar"|"klart"|"akut"} [status] Pricken ärver `OpsStatusDot`s toner.
 * @property {string} [url] Finns den blir det en länk i kortets utfällning.
 * @property {string} [urlLabel] Länkens synliga ord, t.ex. "#249". Utan den står "Öppna".
 * @property {import("react").ReactNode} [details] Appens eget innehåll i utfällningen.
 *   ⛔ Ramverket ritar den, tolkar den aldrig: vad som är värt att fälla ut om en
 *   post beror på vad posten ÄR hos just den appen.
 * @property {string} [not] En rad extra under titeln i dagslistan.
 * @property {1|2|3|4|5|6} [edge] Färgad vänsterkant ur identitetspaletten, samma
 *   plats som `OpsCard` tar. För poster som tillhör något: ett slag, en grupp.
 *   ⛔ Vilken plats en sort får är APPENS beslut och aldrig ramverkets. Ramverket
 *   vet inte vilka sorter en plattform har, bara att en sort ska se likadan ut
 *   varje gång den syns.
 * @property {string} [edgeLabel] Vad kanten betyder. ⛔ Krävs när `edge` finns,
 *   annars kastar kortet. Se `lib/kant.js`.
 * @property {1|2|3} [slag] Vad posten ÄR, ur slagpaletten. Färgar både kortets
 *   kant och PRICKEN i rutnätet, så de två aldrig kan säga olika saker.
 *   ⛔ Vinner över `edge` när båda finns: pricken kan bara visa ett av dem.
 * @property {string} [slagLabel] Vad slaget heter. ⛔ Krävs när `slag` finns,
 *   och kastet sker redan när RUTNÄTET ritas, inte först när dagen öppnas.
 * @property {import("react").ReactNode} [kindIcon] Slagets bild. Ritas i stället
 *   för pricken i RUTNÄTET, i slagets färg.
 *   ⛔ BARA I RUTNÄTET. Dagspanelens kort bär redan statusprick, kant och slagets
 *   ord; en fjärde markör på samma rad är brus på ett kort som ska gå att läsa.
 *   Rutan är den enda yta där slaget inte gick att se alls.
 *   ⛔ SAMMA FÄLTNAMN SOM `OpsEventList` REDAN TAR, med flit. Samma post syns i
 *   båda ytorna, och två namn för samma bild är hur de börjar visa olika saker.
 *   ⛔ Ramverket bestämmer STORLEKEN i rutnätet och appen bestämmer BILDEN. En
 *   16 px ikon som passar en rad spränger en kalenderruta, och appen kan inte
 *   veta hur bred rutan är hos den som tittar.
 * @property {string} [endDate] Sista dagen, `YYYY-MM-DD`, inklusive (0.36.0, #179 F1). Finns den och ligger efter
 *   `date` ritas posten som ett BAND över dagarna, en rad per vecka, i stället för ett märke i varje ruta.
 * @property {boolean} [allDay] Heldag (0.36.0). Ritas som ett band också när den är en enda dag, och kortet säger
 *   "Heldag" i stället för ett klockslag.
 * @property {string} [tid] Starttiden `HH:MM` i visningszonen, på dagen `date` (0.255.0, cllp/lifehub.app#944). Dagen sorteras
 *   på den (`perDay`): poster utan klockslag först, sedan efter tid. Den RITAS inte: klockslaget i raden är fortfarande appens
 *   text i `not`, så ingen rad byter utseende. Saknas den läses `extern.tid`. Ett värde som inte är `HH:MM` räknas som inget.
 * @property {{ id: string, namn: string, farg: 1|2|3|4|5|6|string }} [kalender] Kalendern posten ligger i (0.36.0, #179 F0). `farg` är en kulör (`kulor:<grader>`) sedan 0.238.0, eller en äldre ton.
 *   Färgen är en ton ur identitetspaletten och står ALDRIG ensam: namnet står bredvid den i kortet och i filtret.
 *   ⛔ Saknas den hör posten till den förvalda kalendern i `OpsCalendar`s `kalendrar` (en händelse skriven före
 *   0.36.0 har ingen kalender, och ska inte försvinna ur ett filter för det).
 * @property {string} [handelseId] (0.40.0, #214) Posten ÄR en händelse med en egen panel (`OpsHandelsePanel`): ett tryck på raden i dagpanelen eller snabbtitten
 *   öppnar den. Id:t är appens. En post i en egen kalender (`kalenderposter` ur `postTillRad`) bär sedan 0.120.0 ett `handelseId` med prefixet `post~`
 *   (`postHandelseId`), och appen slår upp den med `postIdUrHandelseId` och ritar den med `postTillHandelse`. En uppgift bär inget. Kräver `handelsepanel` på skalet eller `onOppnaHandelse` på kalendern: annars kastar kalendern.
 * @property {boolean} [preliminar] (0.127.0, cllp/lifehub.app#383) Posten är en FÖRESLAGEN dag för en händelse vars datum inte är satt (läget "Datum ej satt",
 *   `lib/handelsemodell.js`). Appen skickar EN post per föreslagen dag, med samma `handelseId` och olika `id`; de öppnar alla samma panel. Ramverket ritar den
 *   streckad och genomskinlig (pillret och dagpanelens kort), som en ihålig prick på telefon, och säger "Datum ej satt" på kortet och i snabbtitten: appen
 *   skriver inte ordet själv, så det kan inte stå två gånger. ⛔ ETT FÖRSLAG ÄR EN DAG: `endDate` och `allDay` hör inte hemma på en preliminär post, och
 *   kalendern kastar om de finns (`preliminarFel`), eftersom ett band hade sagt att händelsen redan hade ett spann. Två tider samma dag är en post, inte två.
 * @property {string} [typ] Typens id ur appens typkatalog (0.36.0). Det verktygsradens typfilter jämför med.
 * @property {{ kalla: string, tid?: string, slutTid?: string, plats?: string, beskrivning?: string, kopierad?: ReadonlyArray<{ kalenderId: string, namn: string }> }} [extern] (0.134.0, cllp/lifehub.app#402) Posten är en EXTERN händelse (Apple,
 *   Google): den har inget `handelseId`, eftersom ingen händelse finns i appen att öppna, och öppnas i stället i en läspanel (`OpsExternPanel`) med det här. Titel, dag, spann och kalender
 *   kommer ur posten själv. `kalla` är källraden i appens ord ("Från Apple, ändras i Apple") och KRÄVS: en läspanel som inte säger var händelsen hör hemma låter en läsare tro att den
 *   går att ändra här, och kalendern kastar utan den. `tid` och `slutTid` är `HH:MM` i visningszonen. `kopierad` är var appen redan kopierat händelsen. Har posten ett `handelseId` vinner det.
 * @property {import("react").ReactNode} [atgard] (0.78.0) Appens kontroll på raden, till exempel bocken som gör en uppgift klar.
 *   Ramverket ritar den och tolkar den aldrig. En uppgift är ingen händelse och bär inget `handelseId`.
 */

/**
 * Är posten en föreslagen dag för en händelse utan datum? Bara `true` räknas: ett fält som är "ja" eller `1` är ingen preliminär post, och en tyst tolkning åt det
 * hållet hade ritat en vanlig händelse streckad.
 * @param {CalendarEntry | null | undefined} e @returns {boolean}
 */
export const arPreliminar = (e) => Boolean(e) && /** @type {CalendarEntry} */ (e).preliminar === true;

/**
 * Posten som bryter mot "ett förslag är en dag", eller `null`: en preliminär post med `endDate` efter `date`, eller med `allDay`.
 *
 * ⛔ KASTAS I KALENDERN OCH INTE TYST RÄTTAD. En preliminär post som ritades som ett band hade sett ut som en händelse som redan har ett spann, det motsatta
 * av vad läget "Datum ej satt" säger (punkt 5: en tyst nedsläppsväg ser ut som att allt gick bra).
 * @param {ReadonlyArray<CalendarEntry>} entries @returns {CalendarEntry | null}
 */
export function preliminarFel(entries) {
  for (const e of entries || []) {
    if (!arPreliminar(e)) continue;
    if ((typeof e.endDate === "string" && e.endDate > e.date) || e.allDay === true) return e;
  }
  return null;
}

/**
 * Två siffror, alltid. `${m + 1}` ger "9" och inte "09", och då sorterar strängarna fel.
 *
 * @param {number} n
 */
function two(n) {
  return String(n).padStart(2, "0");
}

/**
 * Datumsträngen för ett år, en månad (0-indexerad) och en dag.
 *
 * @param {number} ar @param {number} month @param {number} day
 */
export function dateKey(ar, month, day) {
  return `${ar}-${two(month + 1)}-${two(day)}`;
}

/**
 * Dagens datum som sträng, i LOKAL tid.
 *
 * ⛔ INTE `toISOString()`. Den går via UTC, så i svensk sommartid blir klockan
 * 01.30 den 5:e till "2026-10-04". Kalendern hade ramat in fel dag som idag, och
 * bara mellan midnatt och två på natten, vilket är precis den sortens fel ingen
 * lyckas återskapa.
 *
 * @param {Date} [today]
 */
export function todayKey(today = new Date()) {
  return dateKey(today.getFullYear(), today.getMonth(), today.getDate());
}

/**
 * Vilken kolumn den 1:a hamnar i, med måndag som kolumn noll.
 *
 * @param {number} ar @param {number} month
 */
export function firstColumn(ar, month) {
  return (new Date(ar, month, 1).getDay() + 6) % 7;
}

/**
 * Antal dagar i månaden. Dag 0 i nästa månad ÄR sista dagen i den här.
 *
 * @param {number} ar @param {number} month
 */
export function daysInMonth(ar, month) {
  return new Date(ar, month + 1, 0).getDate();
}

/**
 * Månadens rutor, radvis, med `null` för tomma platser före den 1:a.
 *
 * ⛔ TOMMA PLATSER OCH INTE FÖREGÅENDE MÅNADS DAGAR. En grå 29:a bredvid en
 * svart 1:a inbjuder till ett tryck som antingen inte gör något eller hoppar
 * till en annan månad. En tom ruta lovar ingenting.
 *
 * ⛔ SISTA RADEN FYLLS INTE UT. Ett rutnät med `grid-cols-7` radar upp sig ändå,
 * och utfyllnad hade bara varit fler element att rita.
 *
 * @param {number} ar @param {number} month
 * @returns {(number | null)[][]} En lista rader, varje rad sju platser.
 */
export function monthGrid(ar, month) {
  /** @type {(number | null)[]} */
  const boxes = [];
  for (let i = 0; i < firstColumn(ar, month); i += 1) boxes.push(null);
  for (let d = 1; d <= daysInMonth(ar, month); d += 1) boxes.push(d);

  /** @type {(number | null)[][]} */
  const rows = [];
  for (let i = 0; i < boxes.length; i += 7) rows.push(boxes.slice(i, i + 7));
  return rows;
}

/**
 * Månaderna som ska ritas, bakåt och framåt från en utgångspunkt.
 *
 * @param {Date} today
 * @param {number} back Antal månader före den innevarande.
 * @param {number} ahead Antal månader efter den innevarande.
 * @returns {{ ar: number, month: number }[]}
 */
export function months(today, back, ahead) {
  const out = [];
  for (let i = -back; i <= ahead; i += 1) {
    const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
    out.push({ ar: d.getFullYear(), month: d.getMonth() });
  }
  return out;
}

/**
 * Posterna per dag.
 *
 * ⛔ EN KARTA OCH INTE EN FILTRERING PER RUTA. Ett rutnät på tre månader är
 * drygt nittio rutor, och en filtrering i varje ruta läser hela listan nittio
 * gånger. Kartan byggs en gång.
 *
 * ⛔ DAGEN STÅR I KLOCKANS ORDNING (0.255.0, cllp/lifehub.app#944). Först det som saknar klockslag (heldag, en uppgift, en
 * faktura, och en flerdagspost på de dagar den inte börjar), i den ordning appen skickade dem, sedan det som har ett
 * klockslag (`tid`, eller `extern.tid`) efter starttid. Lika tider behåller appens ordning.
 * Här stod förut "ordningen inom dagen är den inskickade, appen vet vad som är viktigast". Det höll inte: posterna kommer
 * ur fem källor (händelser, ärenden, egna kalendrar, Apple och Google, delade) som appen lägger efter varandra, och tiden
 * fanns bara som text i `not`. CP 2026-11-22, Kalendern i TAM den 23 november: 13:30, en heldagsuppgift, 13:00, 10:30.
 * Att sortera på ett klockslag som posten själv bär är ingen gissning. Inom samma tid är ordningen fortfarande appens.
 *
 * @param {CalendarEntry[]} entries
 * @returns {Map<string, CalendarEntry[]>}
 */
export function perDay(entries) {
  /** @type {Map<string, CalendarEntry[]>} */
  const byKey = new Map();
  /** @param {string} dag @param {CalendarEntry} p */
  const lagg = (dag, p) => {
    const existed = byKey.get(dag);
    if (existed) existed.push(p);
    else byKey.set(dag, [p]);
  };
  for (const p of entries || []) {
    if (!p || typeof p.date !== "string" || !p.date) continue;
    /*
     * ⛔ EN FLERDAGSPOST LIGGER PÅ VARJE DAG DEN TÄCKER (0.36.0). Dagpanelen och snabbtitten ska visa den oavsett vilken
     * av dagarna man tryckte på, och räknaren i rutan ska räkna den. Taket (`MAX_SPANN`) finns för att en post med ett
     * felskrivet slutår inte ska bli trettiotusen nycklar.
     */
    if (typeof p.endDate === "string" && p.endDate > p.date) {
      for (const dag of datumOmfang(p.date, p.endDate).slice(0, MAX_SPANN)) lagg(dag, p);
    } else {
      lagg(p.date, p);
    }
  }
  for (const [dag, lista] of byKey) if (lista.length > 1) byKey.set(dag, iKlockordning(lista, dag));
  return byKey;
}

/**
 * Postens klockslag på en dag, `HH:MM`, eller `""` när den saknar ett där.
 *
 * ⛔ BARA PÅ DEN DAG POSTEN BÖRJAR. En flerdagspost som börjar 22:00 täcker hela nästa dag, och där är den en post utan
 * klockslag, inte en sen post. En heldag har aldrig ett klockslag, också om appen råkat skicka med ett.
 *
 * @param {CalendarEntry} p @param {string} dag @returns {string}
 */
export function klockslag(p, dag) {
  if (!p || p.allDay || p.date !== dag) return "";
  const tid = typeof p.tid === "string" && p.tid ? p.tid : p.extern && typeof p.extern.tid === "string" ? p.extern.tid : "";
  return KLOCKSLAG.test(tid) ? tid : "";
}

const KLOCKSLAG = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Dagens poster i klockans ordning: de utan klockslag först i inskickad ordning, sedan de med klockslag efter tiden.
 * Stabil, så lika tider behåller appens ordning. Se `perDay`.
 *
 * @param {CalendarEntry[]} lista @param {string} dag @returns {CalendarEntry[]}
 */
export function iKlockordning(lista, dag) {
  return lista
    .map((p, i) => ({ p, i, t: klockslag(p, dag) }))
    .sort((a, b) => (a.t === b.t ? a.i - b.i : !a.t ? -1 : !b.t ? 1 : a.t < b.t ? -1 : 1))
    .map((x) => x.p);
}

/**
 * Språket kalendern talar tills språkvalet per användare finns.
 *
 * ⛔ EN BCP-47-STRÄNG, inte ett locale-objekt från ett bibliotek. Resten av
 * ramverket räknar redan så (`src/lib/format.js`), och två sorters språkvärde
 * i samma paket blir två sorters språkval i varje app som använder det.
 *
 * Fas 2 i cllp/ops-framework#92 ger användaren valet. Till dess är förvalet
 * svenska, precis som förut, men det är nu ett förval och inte en vägg.
 */
export const DEFAULT_LOCALE = "sv-SE";

/** @type {Map<string, string[]>} */
const manadscache = new Map();

/**
 * Månadernas namn i ett språk, i den form som står i en mening: "17 september".
 *
 * ⛔ UR `Intl`, INTE UR EN EGEN LISTA. En egen lista är tolv ord per språk som
 * någon ska skriva, stava rätt och hålla i takt, och webbläsaren kan dem redan
 * för varje språk som finns. Mätt: `sv-SE` ger exakt de tolv ord som stod
 * hårdkodade här innan, alltså är bytet osynligt på svenska och gratis på
 * resten (cllp/ops-framework#95).
 *
 * ⛔ DEN GAMLA INVÄNDNINGEN STÅR KVAR, den är bara flyttad. Skälet till att
 * `toLocaleDateString` var förbjudet i `dateText` var att den läser
 * WEBBLÄSARENS språk, så en dator satt på engelska skrev "October 12" mitt i ett
 * svenskt gränssnitt. Det som fixade det var aldrig den egna listan, utan att
 * språket bestäms av appen. Här står det i ett argument.
 *
 * ⛔ MELLANLAGRAT PER SPRÅK. `Intl.DateTimeFormat` är dyr att konstruera, och
 * `monthNames()` anropas en gång per månadsrubrik i en rulle som kan vara
 * femtio månader lång.
 *
 * @param {string} [locale]
 * @returns {string[]} Tolv namn, januari först.
 */
export function monthNames(locale = DEFAULT_LOCALE) {
  const nyckel = String(locale || DEFAULT_LOCALE);
  const fanns = manadscache.get(nyckel);
  if (fanns) return fanns;
  const fmt = new Intl.DateTimeFormat(nyckel, { month: "long" });
  // Dag 1 i en månad utan sommartidsbyte: rubriken får aldrig bero på klockan.
  const namn = Array.from({ length: 12 }, (_, i) => fmt.format(new Date(2021, i, 1)));
  manadscache.set(nyckel, namn);
  return namn;
}

/** @type {Map<string, string[]>} */
const veckodagscache = new Map();

/**
 * Veckodagarnas korta namn, måndag först.
 *
 * ⛔ MÅNDAG FÖRST OCH INTE SPRÅKETS EGEN VECKOSTART. Rutnätet i `OpsCalendar`
 * räknar sin första kolumn ur `firstColumn()`, som är måndagsbaserad. Hämtade
 * raden sin ordning från språket medan rutorna behöll sin, hade varje dag
 * hamnat under fel rubrik i en engelsk app. Det är ett fel som ser ut som en
 * kalender: allt står snyggt, och allt är en dag fel.
 *
 * ⛔ STOR BOKSTAV PÅTVINGAD. Svenskan skriver veckodagar med liten bokstav, och
 * `Intl` svarar därefter ("mån"), medan engelskan svarar "Mon". En rubrikrad där
 * halva paketet är gement och halva versalt ser ut som ett fel, och versalisering
 * av en redan versal bokstav kostar ingenting.
 *
 * ⛔ PÅ SVENSKA ALLTID TRE BOKSTÄVER: MÅN TIS ONS TOR FRE LÖR SÖN (0.61.0, #259).
 * Mätt 2026-09-25, Node ICU 78.2: `sv-SE` ger mån tis ons tors fre lör sön, och
 * till 0.60.0 stod här att "tors" var den korrekta förkortningen och fick stå.
 * Förebild 7 (CP 2026-10-06, SS-appen) skriver TOR, som de sex andra: en kolumn
 * med fyra bokstäver bland sex med tre syns, och är det som skiljer bilderna åt i
 * montaget. Språket är fortfarande `Intl`; bara den svenska förkortningen kortas.
 *
 * @param {string} [locale]
 * @returns {string[]} Sju namn, måndag först.
 */
export function weekdayNames(locale = DEFAULT_LOCALE) {
  const nyckel = String(locale || DEFAULT_LOCALE);
  const fanns = veckodagscache.get(nyckel);
  if (fanns) return fanns;
  const fmt = new Intl.DateTimeFormat(nyckel, { weekday: "short" });
  // 2024-01-01 var en måndag. Sju dagar framåt ger veckan i rätt ordning.
  const namn = Array.from({ length: 7 }, (_, i) => {
    const hel = fmt.format(new Date(2024, 0, 1 + i));
    // Bara svenskan kortas (och tappar en eventuell punkt). Franskans "lun." och norskans "man." är `Intl`:s form och får stå.
    const ord = /^sv\b/i.test(nyckel) ? hel.replace(/\.$/, "").slice(0, 3) : hel;
    return ord.charAt(0).toUpperCase() + ord.slice(1);
  });
  veckodagscache.set(nyckel, namn);
  return namn;
}

/**
 * Datumnyckeln som läsbar rubrik: "2026-10-12" blir "12 oktober".
 *
 * ⛔ RUBRIKEN I DAGSBUBBLAN ÄR INTE NYCKELN. Bubblan öppnas genom att man
 * trycker på en dag man ser, alltså vet man redan året och månaden; det som
 * behövs är en bekräftelse på VILKEN dag man träffade. "2026-10-12" är en
 * maskinnyckel och läses som en post, inte som en rubrik.
 *
 * ⛔ INGEN `toLocaleDateString`. Den läser WEBBLÄSARENS språk, så samma app hade
 * skrivit "October 12" på en dator satt på engelska medan resten av gränssnittet
 * står på svenska. Språket är appens beslut och kommer in som argument, aldrig
 * ur maskinen (cllp/ops-framework#95).
 *
 * ⛔ STRÄNGEN SOM INTE ÄR ETT DATUM GER TILLBAKA SIG SJÄLV i stället för
 * "NaN undefined". En rubrik som skriker är sämre än en som är tråkig.
 *
 * @param {string} key `YYYY-MM-DD`.
 * @param {string} [locale]
 */
export function dateText(key, locale = DEFAULT_LOCALE) {
  const hit = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
  if (!hit) return key || "";
  const month = Number(hit[2]) - 1;
  if (month < 0 || month > 11) return key;
  return `${Number(hit[3])} ${monthNames(locale)[month]}`;
}

/**
 * Åt vilket håll man ska rulla för att nå ett element som lämnat rutan.
 *
 * ══ ⛔ VARFÖR DET HÄR ÄR EN FUNKTION OCH INTE TVÅ RADER I EN OBSERVATÖR ══
 *
 * CP 2026-09-22, med bild: "Idag-bubblan för att komma tillbaka till idag visar
 * alltid ner-pil. När idag är uppåt skall pilen gå uppåt."
 *
 * Den gamla raden jämförde elementets NEDERKANT med rutans överkant. Det låter
 * rätt och är fel i praktiken, för `IntersectionObserver` skickar sitt svar i
 * samma ögonblick som elementet KORSAR tröskeln, alltså när nederkanten ligger
 * på ungefär samma pixel som rutans överkant. En bråkdels pixel åt fel håll,
 * och jämförelsen svarar "under" fast månaden just försvann uppåt. Därför pekade
 * pilen nedåt så gott som alltid.
 *
 * ⛔ ÖVERKANT MOT ÖVERKANT I STÄLLET. Den jämförelsen är inte hårfin: har
 * månaden lämnat uppåt ligger dess överkant en hel månadshöjd ovanför rutans,
 * och har den lämnat nedåt ligger den långt under. Det finns ingen situation där
 * de två är nära varandra och elementet ändå är ur bild.
 *
 * ⛔ REN FUNKTION, FÖR ATT DEN SKA GÅ ATT PROVA. jsdom har ingen
 * `IntersectionObserver` och ingen layout, så beslutet går inte att nå genom att
 * rendera något. Som funktion är det två tal in och ett ord ut.
 *
 * @param {{ top: number }} theElement Elementets rektangel.
 * @param {{ top: number } | null} theBox Rullbehållarens rektangel, eller null.
 * @returns {"upp" | "ner"} "upp" = rulla uppåt för att nå det.
 */
export function scrollDirection(theElement, theBox) {
  const boxTop = theBox ? theBox.top : 0;
  return theElement.top < boxTop ? "upp" : "ner";
}

/*
 * ═══════════════════════════════════════════════════════════════════════
 * ⛔ 0.36.0 (#179 F1): MÅNADSVYN SOM SESSIONSTUDIO. Allt nedan är ren logik av samma skäl som filhuvudet: veckans
 * nummer, ett band över tre veckor och vad ett andra tryck gör ska gå att prova utan att rendera något.
 * ═══════════════════════════════════════════════════════════════════════
 */

/** Tak för hur många dagar en post kan spänna över innan den kapas i rutnätet. Ett år och en dag. */
export const MAX_SPANN = 367;

/**
 * Dagen efter, som sträng. Via UTC, så att en sommartidsövergång aldrig ger samma dag två gånger.
 * @param {string} dag @param {number} [n] @returns {string}
 */
export function plusDagar(dag, n = 1) {
  const [a, m, d] = dag.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${two(dt.getUTCMonth() + 1)}-${two(dt.getUTCDate())}`;
}

/**
 * Alla dagar från och med `fran` till och med `till`, i ordning. Omvänd ordning ger samma svar, eftersom en
 * dra-markering kan gå bakåt.
 * @param {string} fran @param {string} till @returns {string[]}
 */
export function datumOmfang(fran, till) {
  const [a, b] = fran <= till ? [fran, till] : [till, fran];
  const ut = [];
  for (let d = a; d <= b && ut.length <= MAX_SPANN; d = plusDagar(d)) ut.push(d);
  return ut;
}

/**
 * ISO-veckonumret för en dag (måndag först, vecka 1 är den som innehåller årets första torsdag). SS `getISOWeek`.
 * @param {number} ar @param {number} month 0-indexerad @param {number} day @returns {number}
 */
export function isoVecka(ar, month, day) {
  const d = new Date(Date.UTC(ar, month, day));
  const veckodag = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - veckodag + 3);
  const forstaTorsdag = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d.getTime() - forstaTorsdag.getTime()) / 86400000 - 3 + ((forstaTorsdag.getUTCDay() + 6) % 7)) / 7);
}

/**
 * Veckan som en dag ligger i, måndag till söndag, som sju datumsträngar (0.257.0, cllp/lifehub.app#890).
 *
 * ⛔ VECKOLÄGET I `OpsCalendar` ÄR EN RAD UR SAMMA RUTNÄT, INTE EN ANDRA KALENDER. CP godkände 18 nov Lista, Månad och Vecka i gästvyn, och beslutet
 * säger "Återanvänd ramverkets kalendervy. Bygg ingen ny." Månadsrutnätet räknar sina rader per månad (`monthGrid`), så en vecka som börjar i oktober
 * och slutar i november finns där som två halva rader. Veckoläget behöver hela veckan, och därför räknas den här, via `plusDagar` (UTC, ingen
 * sommartidsövergång ger samma dag två gånger), med måndag först som resten av filen.
 * @param {string} dag `YYYY-MM-DD` @returns {string[]}
 */
export function veckansDagar(dag) {
  const [a, m, d] = dag.split("-").map(Number);
  const veckodag = (new Date(Date.UTC(a, m - 1, d)).getUTCDay() + 6) % 7;
  const mandag = plusDagar(dag, -veckodag);
  return Array.from({ length: 7 }, (_, i) => plusDagar(mandag, i));
}

/**
 * Fönstret kalendern ritar: första dagen i den tidigaste månaden till sista dagen i den senaste.
 *
 * ⛔ EN FUNKTION SOM BÅDE VYN OCH APPENS LÄSVÄG ANVÄNDER. `/kalender` läste Idags 60 dagar framåt och ingenting
 * bakåt (cllp/bolag-ops `web/src/data/events.js`), så tolv månader historik ritades tomma. Ska appen läsa rätt fönster
 * får den inte räkna fram det själv: två räkningar av samma fönster glider isär första gången standardvärdet ändras.
 *
 * @param {string | Date} idag `YYYY-MM-DD` eller ett datum.
 * @param {number} [bakat] Förval 12, som SS `CalView.jsx` (`monthsBefore = 12`).
 * @param {number} [framat] Förval 12, som SS `CalendarView.jsx` (`monthsToShow={12}`).
 * @returns {{ fran: string, till: string }}
 */
export function kalenderfonster(idag, bakat = 12, framat = 12) {
  const bas = typeof idag === "string" ? franNyckel(idag) : idag;
  const lista = months(bas, bakat, framat);
  const forsta = lista[0];
  const sista = lista[lista.length - 1];
  return { fran: dateKey(forsta.ar, forsta.month, 1), till: dateKey(sista.ar, sista.month, daysInMonth(sista.ar, sista.month)) };
}

/**
 * Ett datum ur en nyckel, klockan tolv lokal tid (aldrig midnatt: då kan en sommartidsövergång flytta den en dag).
 * @param {string} nyckel @returns {Date}
 */
export function franNyckel(nyckel) {
  const [a, m, d] = nyckel.split("-").map(Number);
  return new Date(a, m - 1, d, 12);
}

/**
 * Ett band i en veckorad.
 * @typedef {object} Bandbit
 * @property {CalendarEntry} entry
 * @property {number} startCol 0 till 6.
 * @property {number} colSpan
 * @property {boolean} borjar Posten börjar i den här veckan (bandets vänstra ände är rund, och titeln står där).
 * @property {boolean} slutar Posten slutar i den här veckan.
 * @property {number} fil Vilken rad bandet ligger i när flera överlappar.
 */

/**
 * Banden i en veckorad: flerdagsposter och heldagsposter, med fil per överlapp (SS `getSpanSegmentsForWeekRow`).
 *
 * ⛔ FILERNA DELAS UT GIRIGT: varje bit i den lägsta fil vars senaste bit slutar före den här börjar. Samma regel som
 * SS, och av samma skäl: två band som överlappar ska staplas och inte ritas ovanpå varandra.
 *
 * @param {(string | null)[]} rad Veckans sju nycklar, `null` för en tom ruta.
 * @param {CalendarEntry[]} entries
 * @returns {Bandbit[]}
 */
export function bandIVecka(rad, entries) {
  /** @type {Bandbit[]} */
  const bitar = [];
  for (const e of entries || []) {
    if (!e || typeof e.date !== "string") continue;
    const slut = typeof e.endDate === "string" && e.endDate > e.date ? e.endDate : e.date;
    if (!(slut > e.date || e.allDay)) continue;
    let startCol = -1;
    let endCol = -1;
    rad.forEach((dag, col) => {
      if (dag && dag >= e.date && dag <= slut) {
        if (startCol < 0) startCol = col;
        endCol = col;
      }
    });
    if (startCol < 0) continue;
    bitar.push({ entry: e, startCol, colSpan: endCol - startCol + 1, borjar: rad[startCol] === e.date, slutar: rad[endCol] === slut, fil: 0 });
  }
  bitar.sort((a, b) => a.startCol - b.startCol || b.colSpan - a.colSpan || String(a.entry.title).localeCompare(String(b.entry.title)));
  /** @type {number[]} */
  const filSlut = [];
  for (const b of bitar) {
    let fil = 0;
    while (fil < filSlut.length && filSlut[fil] >= b.startCol) fil += 1;
    b.fil = fil;
    filSlut[fil] = b.startCol + b.colSpan - 1;
  }
  return bitar;
}

/**
 * Hur många band-filer varje dag i veckan måste reservera plats för: filen längst ned av de band som täcker just den dagen, räknad
 * uppifrån, alltså `fil + 1`. En dag som inget band täcker reserverar ingenting.
 *
 * ⛔ PER DAG OCH INTE PER VECKA (0.106.0, CP 2026-10-14). Förut lades veckans djupaste filer på varje ruta i raden. En vecka med ett
 * enda heldagsband på torsdagen tryckte då ned etiketterna på måndagen, tisdagen och alla andra dagar som inget band låg över, och
 * rutan har en fast höjd som etiketterna då rann ut ur. SS reserverar per rad (`MonthGrid.jsx:190-200`) och har samma fel; förebilden
 * är ett golv och inte ett tak (regel 13). Platsen finns för att bandet ska ligga UNDER siffran på de dagar bandet ligger: där inget
 * band ligger behövs den inte.
 *
 * ⛔ EN FIL SOM STÅR ENSAM PÅ EN LÅG DAG RESERVERAR OCKSÅ FILERNA OVANFÖR: bandet ligger i sin fils rad, och raderna ovanför står tomma
 * på just den dagen men finns kvar, annars hamnar bandet på siffran.
 *
 * ⛔ BARA BAND SOM RITAS (0.293.0): ett band i en fil från `RADER_I_RUTAN` och nedåt ritas inte och reserverar ingen plats. Det räknas
 * i rutans "+N" (`doldaBand`).
 *
 * @param {Bandbit[]} bitar Veckans band, ur `bandIVecka`.
 * @returns {number[]} Sju tal, ett per kolumn, 0 när inget band täcker dagen.
 */
export function reserveradeFiler(bitar) {
  const filer = [0, 0, 0, 0, 0, 0, 0];
  for (const b of bitar) {
    if (b.fil >= RADER_I_RUTAN) continue;
    for (let kol = b.startCol; kol < b.startCol + b.colSpan && kol < filer.length; kol += 1) filer[kol] = Math.max(filer[kol], b.fil + 1);
  }
  return filer;
}

/**
 * Hur många rader en dagsruta ritar under siffran, band och piller tillsammans (0.293.0, cllp/lifehub.app#1090).
 *
 * ⛔ VARFÖR: CP 2026-12-05, med en bild där den 11 december hade sex heldagsband och hela veckoraden blivit dubbelt så hög: "Kan man
 * undvika att cellerna blir såhär stora? Tänker att vi kan ha ett gäng, sedan ett +X som indikerar att vi har fler. Sedan får man klicka
 * i cellen för att se vilka." Pillren hade redan ett tak (två, sedan "+N", som SS `MonthGrid.jsx:579`), men banden hade inget: varje
 * överlappande heldagspost fick en egen fil, och rutan reserverade plats för alla.
 *
 * ⛔ ETT TAK FÖR HELA RUTAN, INTE ETT PER SORT. Två band och två piller hade gett fyra rader och samma höga ruta. Banden tar raderna först
 * (de ligger i veckans överlägg och måste stå i samma fil i alla rutor de täcker), pillren får det som blir över, och "+N" räknar allt som
 * inte ritades. Ett tryck på rutan väljer dagen, och dagpanelen visar alla poster: "+N" lovar bara att det finns fler.
 */
export const RADER_I_RUTAN = 2;

/**
 * Hur många band som täcker varje dag men ligger i en fil under taket och därför inte ritas (0.293.0). Räknas in i rutans "+N".
 * @param {Bandbit[]} bitar Veckans band, ur `bandIVecka`.
 * @returns {number[]} Sju tal, ett per kolumn.
 */
export function doldaBand(bitar) {
  const dolda = [0, 0, 0, 0, 0, 0, 0];
  for (const b of bitar) {
    if (b.fil < RADER_I_RUTAN) continue;
    for (let kol = b.startCol; kol < b.startCol + b.colSpan && kol < dolda.length; kol += 1) dolda[kol] += 1;
  }
  return dolda;
}

/**
 * Om en post är ett band (flerdag eller heldag) och därför inte ett märke i rutan.
 * @param {CalendarEntry} e @returns {boolean}
 */
export const arBand = (e) => Boolean(e && ((typeof e.endDate === "string" && e.endDate > e.date) || e.allDay));

/**
 * Ett tryck på en dag: med i urvalet om den inte var det, ur urvalet om den var det. Sorterat.
 *
 * ⛔ SAMMA SVAR SOM SS `handleCalDaySelect`, som skiljer på "en vald dag" och "flera valda" men gör samma sak i båda:
 * ett andra tryck på en annan dag lägger till den, ett tryck på en vald dag tar bort den.
 *
 * @param {readonly string[]} valda @param {string} dag @returns {string[]}
 */
export function valjDag(valda, dag) {
  return valda.includes(dag) ? valda.filter((d) => d !== dag) : [...valda, dag].sort();
}

/**
 * Ett tryck på veckonumret: är hela veckan redan vald tas den bort, annars läggs den till (SS `handleCalWeekSelect`).
 * @param {readonly string[]} valda @param {readonly string[]} vecka @returns {string[]}
 */
export function valjVecka(valda, vecka) {
  const alla = vecka.length > 0 && vecka.every((d) => valda.includes(d));
  const s = new Set(valda);
  for (const d of vecka) {
    if (alla) s.delete(d);
    else s.add(d);
  }
  return [...s].sort();
}

/**
 * En dra-markering: intervallet läggs till urvalet (SS `handleCalRangeSweepSelect`). Under två dagar är det ett tryck,
 * inte ett drag, och urvalet lämnas orört.
 * @param {readonly string[]} valda @param {readonly string[]} dagar @returns {string[]}
 */
export function valjIntervall(valda, dagar) {
  if (dagar.length < 2) return [...valda];
  return [...new Set([...valda, ...dagar])].sort();
}

/**
 * Om en post träffar en sökning: titel, rad under titeln eller kalenderns namn, utan hänsyn till versaler.
 * @param {CalendarEntry} e @param {string} fraga @returns {boolean}
 */
export function traffar(e, fraga) {
  const f = fraga.trim().toLocaleLowerCase("sv");
  if (!f) return true;
  return [e.title, e.not, e.kalender && e.kalender.namn].some((t) => typeof t === "string" && t.toLocaleLowerCase("sv").includes(f));
}

/**
 * Kalendern en post utan `kalender` hör till: gruppens förvalda, annars gruppens första, annars ingen (`""`).
 *
 * ⛔ BARA GRUPPENS (0.120.0, cllp/lifehub.app#367). En post utan kalender är en av appens händelser skriven före 0.36.0, och en
 * händelse ligger alltid i gruppen, aldrig i någons egen kalender (`handelsensKalenderId`). Före 0.120.0 stod här en tredje gren,
 * "annars en förvald av mina", och den träffade nästan alltid: min förvalda är HÄRLEDD till den första även om jag aldrig valt
 * någon (`forvaldKalender`). En grupp utan egen kalender hänförde då sina händelser till Barnveckor, och filtret dolde dem när
 * Barnveckor valdes bort. Utan gruppkalender svarar funktionen `""`, och en händelse utan kalender hör då till gruppen och inte
 * till någon i filtret (`filtreraPoster`).
 *
 * @param {ReadonlyArray<{ id: string, grupp?: boolean, forvald?: boolean }> | undefined} kalendrar @returns {string}
 */
export function forvaldKalenderId(kalendrar) {
  const g = (kalendrar || []).filter((k) => k.grupp);
  return (g.find((k) => k.forvald) || g[0] || { id: "" }).id;
}

/**
 * Kalendern en post hör till: dess egen, annars gruppens förvalda (`forvaldId`, tomt när gruppen inte har någon). Den enda platsen den räknas ut på (0.151.0): filtret
 * (`filtreraPoster`), snabbtitten och appens Dagen frågar alla den här.
 * @param {{ kalender?: { id: string } | null }} post @param {string} forvaldId @returns {string}
 */
export function kalenderNyckelForPost(post, forvaldId) {
  return post.kalender ? post.kalender.id : forvaldId;
}

/**
 * Är posten dold för att dess kalender är avslagen? En post vars kalender saknas (tom nyckel) är aldrig dold: en post som ingen knapp styr ska synas.
 * @param {{ kalender?: { id: string } | null }} post @param {ReadonlySet<string>} dolda Id:n på avslagna kalendrar. @param {string} forvaldId @returns {boolean}
 */
export function arPostIDoldKalender(post, dolda, forvaldId) {
  const nyckel = kalenderNyckelForPost(post, forvaldId);
  return Boolean(nyckel) && dolda.has(nyckel);
}

/**
 * ══ ⛔ DELA EN DAGS POSTER I SYNLIGA OCH DOLDA (0.151.0, CP 2026-10-28: "Dagen i appen") ═════════════════════════════
 *
 * Appens Dagen ska kunna visa en dags dolda kalendrar på ett tryck, blekta och märkta "Dold", utan att ändra valen. Månadsvyns snabbtitt gör redan det (`OpsCalendar`):
 * den visar dagens alla poster och märker de som filtret döljer. Det som avgör vad som är dolt bor här och inte i någon vy, så att Dagen och snabbtitten aldrig kan säga olika
 * om samma post. Märket och dess ord är `OpsDoldMarke`; blekningen är `DOLD_RAD_KLASS`.
 *
 * Ordningen inom varje del är postens egen. ⛔ BARA KALENDERVALET RÄKNAS som dolt här (det personen slagit av i listan Kalendrar): typ, status och appfilter hör till kalenderns
 * verktygsrad, och Dagen har inte dem. Vill en vy också ha dem är det `filtreraPoster`, som använder samma `arPostIDoldKalender`.
 *
 * @template {{ kalender?: { id: string } | null }} T
 * @param {readonly T[]} poster
 * @param {{ dolda: ReadonlyArray<string> | ReadonlySet<string>, forvaldId: string }} val `dolda` är id:n på avslagna kalendrar (`useKalenderSynlighet().dolda`).
 * @returns {{ synliga: T[], dolda: T[] }}
 */
export function delaPosterPaSynlighet(poster, { dolda, forvaldId }) {
  const avslagna = dolda instanceof Set ? dolda : new Set(dolda);
  /** @type {T[]} */ const synliga = [];
  /** @type {T[]} */ const doldaPoster = [];
  for (const p of poster) (arPostIDoldKalender(p, avslagna, forvaldId) ? doldaPoster : synliga).push(p);
  return { synliga, dolda: doldaPoster };
}

/**
 * Posterna som syns med ett filter: valda kalendrar, typ och status (0.37.0, utbruten ur `OpsCalendar`, #179 F2).
 *
 * ⛔ REN FUNKTION, SÅ ATT KLARKRITERIET GÅR ATT PROVA DIREKT: "en post i en bortvald kalender syns inte, och syns igen när
 * kalendern väljs". Filtret avgör vad som RITAS, inte vad som finns: snabbtitten visar resten märkt "Dold".
 *
 * ⛔ `valdaKalendrar: null` ÄR ALLA, OCH ETT TOMT URVAL BLIR ALDRIG "INGA" (verktygsraden gör det till `null`).
 *
 * @param {ReadonlyArray<CalendarEntry>} entries
 * ⛔ `doldaAppar` (0.54.0, cllp/ops-framework#244) är de appar PERSONEN dolt, inte de som visas. Därför syns en app som
 * tillkommer efter att valet sparades, i stället för att vara dold av att den inte fanns när valet gjordes.
 *
 * ⛔ `doldaKalendrar` (0.134.0, cllp/lifehub.app#402) är kalendrarna personen slagit AV i listan Kalendrar. Det ersätter "visa bara" (`valdaKalendrar`) i
 * `OpsCalendar`, som inte längre skickar den. Skälet är samma som för `doldaAppar`: ett id som inte finns i listan (en kalender som kommer senare) är inte dold.
 * `valdaKalendrar` finns kvar för den som anropar funktionen direkt.
 *
 * @param {{ valdaKalendrar?: ReadonlyArray<string> | null, doldaKalendrar?: ReadonlyArray<string>, forvaldId: string, typ?: string, status?: string, doldaAppar?: ReadonlyArray<string> }} filter
 * @returns {CalendarEntry[]}
 */
export function filtreraPoster(entries, { valdaKalendrar = null, doldaKalendrar = [], forvaldId, typ = "alla", status = "alla", doldaAppar = [] }) {
  const dolda = new Set(doldaAppar);
  const avslagna = new Set(doldaKalendrar);
  return entries.filter((e) => {
    if (dolda.size > 0 && dolda.has(appForTyp(e.typ))) return false;
    // ⛔ EN POST VARS KALENDER SAKNAR RAD I FILTRET KAN INTE FILTRERAS BORT (0.120.0, cllp/lifehub.app#367). En händelse utan
    // `kalender` hör till gruppens förvalda (`forvaldId`). Finns ingen gruppkalender är `forvaldId` tomt och händelsen hör till gruppen
    // själv, som inte har någon knapp i filtret. Före 0.120.0 hänfördes den då till MIN förvalda kalender, och försvann när den
    // valdes bort. En händelse som ingen knapp styr ska synas, annars finns det ingenstans att ta fram den.
    const nyckel = kalenderNyckelForPost(e, forvaldId);
    if (valdaKalendrar && nyckel && !valdaKalendrar.includes(nyckel)) return false;
    if (avslagna.size > 0 && arPostIDoldKalender(e, avslagna, forvaldId)) return false;
    if (typ !== "alla" && e.typ !== typ) return false;
    if (status !== "alla" && e.status !== status) return false;
    return true;
  });
}

/**
 * ══ ⛔ APPFILTRET (0.54.0, cllp/ops-framework#244 beslut B och C) ════════════════════════════════════════════════════
 *
 * CP 2026-10-04: "Skall vi kunna filtrera här. Om man har många appar i en grupp. Hur skall det då funka?" Beslutet: App är
 * en filternivå OVANFÖR typ, och valet är personens.
 *
 * ⛔ APPEN HÄRLEDS UR TYPENS PREFIX, ALDRIG UR ETT EGET FÄLT. `ekonomi:kvitto` säger redan att posten kom från Ekonomi
 * (`delaModultypId`). Ett fält `app` på posten hade varit en andra kopia av samma faktum (arbetsreglernas punkt 2), och den
 * dag en modul byter namn på en typ hade de två sagt olika saker.
 *
 * ⛔ GRUPPENS EGNA ÄR EN EGEN POST I FILTRET, och en post UTAN typ hör dit. Annars hade en post utan typ inte haft någon
 * knapp alls, och den hade inte gått att dölja eller visa: den hade bara funnits (punkt 5).
 */

/** Appfiltrets id för gruppens egna kategorier. Kan aldrig krocka med en modul: ett modul-id följer `ID_FORM`, som inte har `*`. */
export const EGNA_APPEN = "*egna";

/**
 * Appen en typ hör till: modulens id för ett bidrag, annars `EGNA_APPEN`.
 * @param {unknown} typ @returns {string}
 */
export function appForTyp(typ) {
  const delat = delaModultypId(typ);
  return delat ? delat.modul : EGNA_APPEN;
}

/**
 * Apparna i filtret: gruppens egna först, sedan modulerna i den ordning deras första typ står, och sist de moduler som
 * bara finns på posterna (en modul som slagits av men vars rader finns kvar).
 *
 * ⛔ OCKSÅ POSTERNAS APPAR, INTE BARA TYPERNAS. En modul som slagits av bidrar inte med typer men dess rader finns kvar
 * (`typenForRad`, "modul-av"). Räknades bara typerna hade de raderna inte haft någon knapp och inte gått att dölja.
 *
 * @param {ReadonlyArray<{ id: string, modulNamn?: string }>} typer Kalenderns typer. `modulNamn` är modulens namn för ett bidrag.
 * @param {ReadonlyArray<{ typ?: string }>} entries
 * @param {string} [sprak] Språket på namnet för gruppens egna (`"en"`, annars svenska).
 * @returns {{ id: string, namn: string }[]}
 */
export function apparFor(typer, entries, sprak = "sv") {
  /** @type {Map<string, string>} */
  const namn = new Map([[EGNA_APPEN, sprak === "en" ? "The group's own" : "Gruppens egna"]]);
  for (const t of typer) {
    const app = appForTyp(t.id);
    if (!namn.has(app)) namn.set(app, (t.modulNamn && String(t.modulNamn).trim()) || app);
  }
  for (const e of entries) {
    const app = appForTyp(e.typ);
    if (!namn.has(app)) namn.set(app, app);
  }
  return [...namn].map(([id, n]) => ({ id, namn: n }));
}

/**
 * Nyckeln personens dolda appar sparas under. `filterMinne` är appens val, vanligen gruppens id: ramverket känner inte
 * gruppen och ska inte göra det.
 * @param {string} filterMinne @returns {string}
 */
export function appfilterNyckel(filterMinne) {
  return `ops-kalender-dolda-appar:${filterMinne}`;
}

/**
 * Läser sparade dolda appar. En trasig eller saknad post ger tom lista, alltså allt synligt.
 *
 * ⛔ TOM LISTA OCH INTE ETT FEL VID TRASIG POST: värdet ligger i personens egen webbläsare, och det värsta en trasig post
 * kan göra är att visa allt. Att kasta hade gjort kalendern oanvändbar för en sak som inte är ett fel i koden.
 *
 * @param {string | null | undefined} rad Det sparade värdet, eller null. @returns {string[]}
 */
export function lasDoldaAppar(rad) {
  if (!rad) return [];
  try {
    const v = JSON.parse(rad);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.length > 0) : [];
  } catch {
    return [];
  }
}

/**
 * Märkena i en dagsruta på telefon: streck för flerdagsposter och prickar för endagsposter, i två rader (0.37.0).
 *
 * ══ ⛔ SESSIONSTUDIOS FORMAT RAKT AV (CP 2026-09-30) ══════════════════════════
 *
 * CP, med en skärmbild ur SS-appen på telefonen: "Vi kanske skall ta SessionStudios format rakt av och ha prickar och
 * streck istället med rätt färg för kategori?" Förebilden är SS `apps/mobile/lib/calendarDayMarkerLayout.js` (CP spec
 * 2026-06-28), talen är dess:
 *   - Ett streck tar två prickars plats, och en rad har tre prickplatser.
 *   - Bara endagsposter: upp till 3 prickar överst och 2 under (högst 5), sedan "+N" i nedre raden.
 *   - Ett streck: strecket och högst 1 prick överst; resten under (högst 3), vid överflöd 2 prickar och "+N".
 *   - Två streck: båda överst, inga prickar bredvid; endagsposterna under (högst 3), vid överflöd 2 och "+N".
 *   - Fler än två flerdagsposter räknas in i "+N".
 * Varje ruta reserverar två rader, så att alla rutor har samma höjd och strecken alltid står på samma höjd.
 *
 * ⛔ INGET TAPPAS TYST: det som inte ryms står i `plus` (arbetsreglernas punkt 5). Summan av det ritade och `plus` är
 * alltid antalet poster.
 *
 * ⛔ SS:s "källtäckning" (en grupppost och en personlig post ska båda synas före överflödet) är inte med: färgen här är
 * kategorins, inte källans, och en sortering efter källa hade flyttat posterna ur sin ordning utan att någon valt det.
 *
 * @template T
 * @param {ReadonlyArray<T>} spann Flerdagsposter som täcker dagen.
 * @param {ReadonlyArray<T>} enkla Endagsposter.
 * @returns {{ streck: T[], ovre: T[], nedre: T[], plus: number }}
 */
export function markorlayout(spann, enkla) {
  const streck = spann.slice(0, 2);
  const extraSpann = Math.max(0, spann.length - streck.length);
  if (streck.length === 0) {
    const ovre = enkla.slice(0, 3);
    const rest = enkla.slice(3);
    const nedre = rest.slice(0, 2);
    return { streck: [], ovre, nedre, plus: rest.length - nedre.length };
  }
  const ovre = enkla.slice(0, streck.length === 1 ? 1 : 0);
  const rest = enkla.slice(ovre.length);
  if (rest.length <= 3 && extraSpann === 0) return { streck, ovre, nedre: rest.slice(), plus: 0 };
  const nedre = rest.slice(0, 2);
  return { streck, ovre, nedre, plus: rest.length - nedre.length + extraSpann };
}
