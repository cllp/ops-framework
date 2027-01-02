import { useOpsNavigeringVidSkroll } from "./navigeringVidSkroll.js";
import { useDraForAttHamta } from "./useDraForAttHamta.js";
import { Suspense, lazy, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MENY_HOJD_KLASS, useMenyKant } from "./useMenyKant.js";
import * as Popover from "@radix-ui/react-popover";
import { cx } from "../lib/cx.js";
import { slagText } from "../lib/slag.js";
import { FULL_HEIGHT_CLASSES, FULL_HEIGHT_LUFT, markeraRullad, useFullHeight } from "../lib/fullHeight.js";
import { radBehallare, radKlass, radRubrikKlass } from "../lib/radKlass.js";
import { rapporteraFel } from "../lib/felrapport.js";
import { fokuseraVidVisning } from "../lib/stillaFokus.js";
import { STANDARD_TIDSZON, idagI, kontrolleraTidszon } from "../lib/kalendrar.js";
import { KULORKLASS, postklasser, prickklass, prickstil } from "../lib/kalenderfarg.js";
import { kulorStil } from "../lib/gruppfarg.js";
import { DATUM_EJ_SATT } from "../lib/handelsemodell.js";
import { MAX_KALENDERRAMAR, ORD_KALENDERRAMAR, kalenderRamarAlla } from "../lib/kalenderramar.js";
import { forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { useOpsDetaljlage } from "./detaljlage.js";
import { useKalenderSynlighet, webblasarlagring } from "../lib/useKalenderSynlighet.js";
import { useHandelseOppnare } from "../lib/handelsekontext.js";
import { useLangtryck } from "./useLangtryck.js";
import { BRICKA_GRANS_CSS, BRICKA_MINSTA_OVERHANG, Dagruta } from "./OpsCalendarDagruta.jsx";
import { HandelseLank } from "./HandelseLank.jsx";
import { DOLD_RAD_KLASS, OpsDoldMarke } from "./OpsDoldMarke.jsx";
import {
  monthNames,
  weekdayNames,
  dateKey,
  dateText,
  months,
  monthGrid,
  perDay,
  scrollDirection,
  franNyckel,
  bandIVecka,
  arBand,
  arPreliminar,
  preliminarFel,
  reserveradeFiler,
  doldaBand,
  RADER_I_RUTAN,
  isoVecka,
  datumOmfang,
  valjDag,
  valjVecka,
  valjIntervall,
  traffar,
  filtreraPoster,
  forvaldKalenderId,
  apparFor,
  appForTyp,
  appfilterNyckel,
  lasDoldaAppar,
  plusDagar,
  veckansDagar,
} from "../lib/calendar.js";
import { ArsvyIkon, ChevronHogerIkon, ChevronNedIkon, ChevronVansterIkon, KalenderIkon, KryssIkon, PlusIkon, ReglageIkon, SokIkon, TillganglighetIkon, VeckonummerIkon } from "./icons.jsx";
import { LatGrans } from "./LatGrans.jsx";
import { OpsVantar } from "./OpsVantar.jsx";

/**
 * ⛔ ÅRSVYN HÄMTAS FÖRST NÄR DEN ÖPPNAS (0.237.1). I 0.237.0 importerades `OpsKalenderAr` direkt, och årsvyn med sina band (`arsband`) hamnade i appens
 * startfil: lifehub.app:s `check:jsstorlek` mätte 3 119 byte gzip över taket vid ompinningen. Samma mönster som kartan, PDF-vyn och repot (`BibliotekRepoLat`):
 * en dynamisk import bakom `Suspense` och `LatGrans`. Ytan för helskärmen (`useHelskarm`) står kvar i kalendern, eftersom helskärmen måste begäras i själva trycket.
 */
const OpsKalenderAr = lazy(() => import("./OpsKalenderAr.jsx").then((m) => ({ default: m.OpsKalenderAr })));

/** Orden medan årsvyn hämtas, och om den inte går att hämta. */
const ORD_ARSVY_LAT = {
  hamtar: { sv: "Hämtar året.", en: "Loading the year." },
  lasfel: { sv: "Året gick inte att läsa in. Ladda om sidan.", en: "The year could not be loaded. Reload the page." },
};
import { useHelskarm } from "./useHelskarm.js";
import { useVeckonummer } from "./OpsVeckonummerVal.jsx";
export { VECKONUMMER_NYCKEL } from "./OpsVeckonummerVal.jsx";
import { OpsListrad, OpsListradLista, listradnamn } from "./OpsListrad.jsx";
import { OpsKalenderLista } from "./OpsKalenderLista.jsx";
import { OpsExternPanel } from "./OpsExternPanel.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { PortalMalKontext } from "../lib/portalmal.js";
import { useRotmarke } from "../lib/panellager.js";
import { OpsRadPanel } from "./OpsRadPanel.jsx";
import { useRadkallor } from "../lib/radkallorkontext.js";
import { kallaForRad, losKnapprad } from "../lib/radkallor.js";
import { radPoster } from "../lib/radPoster.js";
import { RadGester } from "./RadGester.jsx";
import { ValRad } from "./ValRad.jsx";
import { lokalFor } from "../lib/sprak.js";

/**
 * "Datum ej satt" på det språk kalendern ritas på (0.127.0). Orden bor i `DATUM_EJ_SATT` (`lib/handelsemodell.js`), och panelen läser dem därifrån också.
 * Kalenderns `locale` är en BCP-47-sträng ("sv-SE", "en-GB"); allt som börjar på "en" är engelska.
 * @param {string} locale @returns {string}
 */
const datumEjSattOrd = (locale) => (String(locale).toLowerCase().startsWith("en") ? DATUM_EJ_SATT.en : DATUM_EJ_SATT.sv);

/**
 * Kalender: en löpande månadsvy, som SessionStudios, med det som faktiskt ligger på dagen.
 *
 * ══ ⛔ VAD DEN ÄR, OCH VARFÖR DEN INTE LÄNGRE ÄR "ABSOLUT INGEN OVERKILL" ═══════
 *
 * CP 2026-09-22: "Jag vill ha en REN Enkel och strukturerad kalender i samma utseende med så lite kod som möjligt.
 * Absolut ingen overkill." Här stod då "⛔ INGEN DRAG-MARKERING, INGA LAGER, INGA AVATARER, INGEN EXPORT", med skälet
 * att förebilden bär allt det för grupper som ska hitta en tid ihop, och att ett bolags kalender har en läsare.
 *
 * ⛔ DET SKÄLET ÄR INTE LÄNGRE SANT, OCH DÄRFÖR ÄNDRAS REGELN I STÄLLET FÖR ATT KRINGGÅS (metaregeln). CP 2026-09-29
 * 21:10, epiken cllp/ops-framework#179: "Kolla alla kalender inställningar och funktioner i SessionStudio. Grundlig
 * analys. Samma vill jag ha i ramverket. Vidare kunna skapa olika kalendrar och filtrera på alla eller specifika för
 * gruppen." Kalendern har alltså fått flera läsare (gruppens kalendrar, mina kalendrar) och ett filter, och en
 * flerdagspost har ingen plats i ett rutnät som bara kan rita märken. Fas F1 tar in, ur SS `CalView.jsx`,
 * `calView/MonthGrid.jsx`, `useCalendarDaySelection.js`, `CalendarDayPeekPopover.jsx`, `calendarSpanLayout.js` och
 * `CalendarViewToolbar.jsx`:
 *
 *   - 12 månader bakåt och 12 framåt (`monthsBefore = 12`, `monthsToShow={12}`), rullad till innevarande
 *   - veckonummer av och på, sparat per enhet, och ett tryck på numret väljer veckan
 *   - dra-markering med 12 px tröskel, och flerdagsval med piller som går att ta bort
 *   - dagpanelen vid sidan på dator och staplad under rutnätet på pekskärm, högst 45 procent av höjden, med antal och
 *     en skapa-ruta
 *   - snabbtitt på en dag (långtryck eller högerklick), där poster som filtret döljer står med och är märkta "Dold"
 *   - band per vecka för flerdagsposter och heldag
 *   - verktygsraden: Kalendrar, veckonummer, typ och status, sök som tonar ned dagar utan träff, och "+"
 *
 * ⛔ KALENDERLAGREN ÄR BORTA (0.134.0, cllp/lifehub.app#402). Plockaren (0.90.7) och brytaren (0.61.0) ersattes av listan Kalendrar: en rad per kalender med en växel och en visning
 * (Händelser, Ram eller Båda), i ETT minne per person och grupp. Ärenden är en rad bland de andra. `lager`-propen kastar. Mönsterlager som i SessionStudio (återkommande, datumintervall, en egen
 * samling) byggs inte: appen skickar in de kalendrar den redan har. Tillgänglighetens knapp finns. Avatarer i rutan och export är kvar som egna faser.
 *
 * ⛔ DEN RITAR FORTFARANDE DATERADE POSTER OCH ÄGER INTE DATAN. Appen skickar in posterna, kalendrarna och typerna.
 * Filtret är vyns eget tillstånd, eftersom det bara avgör vad som RITAS: en post som filtret döljer finns kvar i
 * snabbtitten, märkt "Dold". Vilket fönster som läses avgör appen med `kalenderfonster`, samma funktion som ritar
 * månaderna här.
 *
 * ══ ⛔ FORMEN ÄR LÅNAD, KODEN ÄR DET INTE ══════════════════════════════
 *
 * Fyra beslut är tagna ur SessionStudio, eftersom de är mätta där och inte
 * behöver mätas om:
 *
 *   1. EN RULLE, INTE EN SIDA PER MÅNAD. Man bläddrar inte mellan månader, man
 *      rullar förbi dem. Nästa månads början syns innan den här månaden tar slut.
 *   2. DEN ÖPPNAR PÅ IDAG. Utan det öppnar en kalender med historik på en tom
 *      ruta långt bak, och det ser ut som att posterna saknas.
 *   3. VECKODAGSRADEN ÄR KLISTRAD. Rullar man tre månader vet man annars inte
 *      längre vilken kolumn som är onsdag.
 *   4. EN FLYTANDE "IDAG"-KNAPP som dyker upp FÖRST när innevarande månad rullat
 *      ur bild, med en pil åt det håll man ska rulla.
 *
 * ⛔ TOKENS ÄR RAMVERKETS, INTE FÖREBILDENS. De två systemen delar inte ett enda
 * tokennamn (`--color-bg-card` mot `--color-raised`), så en kopierad klassrad
 * hade dragit in ett andra designspråk i appen. Formen bär över, färgerna gör det
 * inte.
 *
 * ══ ⛔ KALENDERN RULLAR I SIG SJÄLV, INTE I SIDAN ══════════════════════
 *
 * CP 2026-09-22, med bild: "Scrollningen tar med hela menyn och allt. Kan vi
 * göra så att vi scrollar kalendern så att jag inte behöver scrolla upp för att
 * komma tillbaka till idag."
 *
 * Första versionen låg i dokumentets flöde, och då är det SIDAN som rullar. Tre
 * följdfel, alla på bilden:
 *
 *   - `sticky top-0` på veckodagsraden nyper mot fönstrets överkant, alltså
 *     UNDER appens egen toppmeny, och raden försvann bakom den.
 *   - "Idag"-knappen låg `sticky bottom-4` i samma flöde och kunde bara nypa
 *     inom sin förälders rullsträcka, alltså inte där den behövdes.
 *   - Varje väg tillbaka till idag var en resa genom hela sidan.
 *
 * Nu äger rutnätet en egen rullbehållare med tak. Då nyper veckodagsraden mot
 * KALENDERNS överkant, "Idag" kan ligga absolut i kalenderns nedre hörn, och
 * appskalet står stilla medan man bläddrar genom månader.
 *
 * ⛔ `overscroll-contain` HÖR TILL SAMMA BESLUT. Utan den fortsätter rullningen
 * ut i sidan så fort man nått botten av kalendern, alltså exakt det som skulle
 * bort, fast en halv sekund senare.
 *
 * ⛔ TAKET ÄR UPPMÄTT OCH INTE EN VIEWPORT-ENHET (0.32.1). `vh` krymper aldrig
 * när adressfältet fälls in, och `svh` (som stod här till 0.32.0) växer aldrig när
 * det fälls ut: CP 2026-09-30, "Kalender och idag går inte ända ner utan huggs av
 * i botten". Nu mäts bottenradens kant direkt, se `useFullHeight`.
 *
 * ══ ⛔ DAGPANELEN FLYTER ÖVER RUTNÄTET PÅ PEKSKÄRM, UTAN EGEN YTA (0.37.0) ═════════════
 *
 * 0.36.0 staplade panelen UNDER rutnätet på en ogenomskinlig yta med en kant tvärs över, efter SS webb
 * (`CalendarView.jsx`, `shrink-0 max-h-[45%]`), och rutnätet krympte. CP 2026-09-30 22:30, med en skärmbild ur SS-appen på
 * telefonen bredvid vår: "Bubblorna är lite förstörda. Inget transparent bakom, de kommer fram på fel sätt med scrollning.
 * [...] Det var bättre innan." I SS-appen flyter datumchipet, korten och rutorna för antal och Skapa fritt över rutnätet,
 * var och en med sin egen mörka yta, och rutnätet syns runt dem. Nu likadant: platsen är `absolute` i kalenderns nederkant
 * utan bakgrund, högst 45 procent av ytan, och rullytan har luft under sista månaden lika hög som panelen, så att varje dag
 * går att rulla fram ovanför den. 0.36.0:s montage jämförde mot en SS-sida renderad ur webbkällan och missade detta;
 * förebilden är nu en skärmbild av SS-appen.
 *
 * ⛔ DAGPANELENS BUBBLOR ÄR INVERTERADE: ljusa i mörkt läge och mörka i ljust (CP 2026-12-29, SessionStudio: "Kalender visar inte ljus färg
 * inverterade bubblor"). De var det från början och blev temats egen yta i cllp/lifehub.app#1548, eftersom den markerade raden inte gick att läsa.
 * Då smälte de ihop med rutnätet bakom. Det oläsbara är rättat för sig: `--color-hover` pekas om i `ops-contrast-panel` (`tokens.css`), så raden
 * under pekaren har rätt yta. Kryssen i pillren sitter kvar inne i pillret, som i #1548.
 */

/** Dagpanelens kort, piller och stängknapp: den inverterade ytan, samma som "Idag" och den valda dagen. */
const DAGPANEL_YTA = "ops-contrast-panel bg-contrast-panel text-ink shadow-md";

/*
 * ⛔ VECKODAGARNA STOD HÄR SOM SJU STRÄNGAR. Nu kommer de ur `Intl`, som kan dem
 * i varje språk. Se `weekdayNames` i `src/lib/calendar.js` för varför raden är
 * måndagsbaserad oavsett vad språket själv tycker (cllp/ops-framework#95).
 */

/**
 * Millisekunder mellan två svepande element i dagspanelen.
 *
 * ⛔ 40 MS ÄR FÖREBILDENS TAL, avläst ur SessionStudios dagspanel
 * (`popIn 180ms ease-out ${idx * 40}ms both`). Trappan är det som gör att en
 * panel med sex kort läses som EN rörelse i stället för sex samtidiga.
 *
 * ⛔ OCH DEN TAS INTE UR LUFTEN IGEN. Skulle den ändras är det för att någon
 * mätt att den känns fel, inte för att ett annat tal råkade se rundare ut.
 */
const SVEPSTEG = 40;

/*
 * ══ ⛔ RUTNÄTETS PRICKAR BÄR "NÅGOT FINNS", INTE VILKEN STATUS ══════════
 *
 * Första utkastet satte en `OpsStatusDot` per post i dagsrutan, och ramverkets
 * egen vakt stoppade det: den kräver ett ord till varje färg, och ett ord per
 * prick hade blivit "Öppet Öppet Klart" i en ruta som är 44 px bred.
 *
 * Vakten hade rätt om mer än tillgängligheten. Tre statusfärger i en dagsruta
 * på en telefon är inte information, det är brus: man ser att något är rött men
 * inte vad, och måste öppna dagen ändå.
 *
 * Rutan svarar därför bara på "finns det något här, och hur mycket". STATUS,
 * MED SITT ORD, bor i dagsbubblan ett tryck bort, där det finns plats för både
 * färgen och ordet bredvid titeln. Det är samma arbetsdelning som `OpsEventList`
 * gör mellan pricken på raden och `Status` i utfällningen.
 */

/**
 * Kalenderns fasta ord utanför verktygsraden (cllp/lifehub.app#1457): dagpanelen, snabbtitten, appraden, sökningen och tipset i sidokolumnen.
 * Appens egna namn (kalendrar, verktyg, poster) är data och översätts inte.
 * @type {Record<string, { sv: string, en: string }>}
 */
export const ORD_KALENDERYTA = {
  veckaBokstav: { sv: "v", en: "w" },
  visaIKalendern: { sv: "Visa i kalendern", en: "Show in calendar" },
  taBortDag: { sv: "Ta bort {dag}", en: "Remove {dag}" },
  oppna: { sv: "Öppna", en: "Open" },
  till: { sv: "till", en: "to" },
  heldag: { sv: "Heldag", en: "All day" },
  antalDagar: { sv: "{n} dagar", en: "{n} days" },
  posterValda: { sv: "Poster för {n} valda dagar", en: "Entries for {n} selected days" },
  posterDen: { sv: "Poster den {dag}", en: "Entries on {dag}" },
  grupp: { sv: "Grupp", en: "Group" },
  mina: { sv: "Mina", en: "Mine" },
  stang: { sv: "Stäng {dag}", en: "Close {dag}" },
  ingaValda: { sv: "Inga poster de valda dagarna.", en: "No entries on the selected days." },
  ingaDagen: { sv: "Inga poster den här dagen.", en: "No entries on this day." },
  post: { sv: "post", en: "entry" },
  poster: { sv: "poster", en: "entries" },
  skapaValda: { sv: "Skapa för {n} valda dagar", en: "Create for {n} selected days" },
  skapaDen: { sv: "Skapa den {dag}", en: "Create on {dag}" },
  skapa: { sv: "Skapa", en: "Create" },
  stangTitt: { sv: "Stäng snabbtitten för {dag}", en: "Close the quick view for {dag}" },
  verktyg: { sv: "Verktyg i kalendern", en: "Tools in the calendar" },
  fler: { sv: "Fler", en: "More" },
  visaAlla: { sv: "Visa alla", en: "Show all" },
  flerVerktyg: { sv: "Fler verktyg", en: "More tools" },
  flerVerktygDolda: { sv: "Fler verktyg, {n} dolda", en: "More tools, {n} hidden" },
  sok: { sv: "Sök i kalendern", en: "Search the calendar" },
  traffDag: { sv: "{n} dag", en: "{n} day" },
  traffDagar: { sv: "{n} dagar", en: "{n} days" },
  ingaTraffar: { sv: "Inga träffar", en: "No matches" },
  valjVecka: { sv: "Välj vecka {n}", en: "Select week {n}" },
  veckokort: { sv: "v", en: "w" },
  idag: { sv: "Idag", en: "Today" },
  tips: {
    sv: "Tryck på en dag för att se vad som ligger där. Tryck på fler, eller dra över dem, för att samla dem.",
    en: "Tap a day to see what is there. Tap more days, or drag across them, to collect them.",
  },
};

/**
 * Språket kalendern ritas på: engelska när `locale` är engelsk, annars det `OpsSprakProvider` bär (samma ordning som verktygsraden).
 * @param {string} locale
 */
function useKalenderSprak(locale) {
  const kontext = useOpsSprak();
  return String(locale).toLowerCase().startsWith("en") ? "en" : kontext;
}

/**
 * Kalenderns ord på det språket.
 * @param {string} locale
 */
function useKalenderord(locale) {
  return forvalda(ORD_KALENDERYTA, useKalenderSprak(locale));
}

/**
 * Ett piller per vald dag.
 *
 * ⛔ DATUMET STÅR HÄR, ÖVER KORTEN, OCH INTE SOM EN RUBRIK INUTI PANELEN.
 * Förebilden (SessionStudios dagspanel) radar upp de valda datumen som piller
 * överst, och pillren är samtidigt kontrollen som tar bort en dag ur urvalet.
 * Ett datum som bara är en rubrik är en upplysning; ett datum som är ett piller
 * är en upplysning man kan göra något åt.
 *
 * ⛔ KRYSSET I PILLRET FINNS BARA NÄR FLERA DAGAR ÄR VALDA, precis som i
 * förebilden. Med en enda dag gör pillrets kryss exakt samma sak som panelens
 * stängkryss två centimeter till höger, och två knappar med samma verkan får
 * läsaren att leta efter skillnaden.
 *
 * ⛔ (0.257.0, cllp/lifehub.app#890) UTAN `onTaBort` INGET KRYSS. Veckolägets översikt visar veckans dagar med poster utan att någon valt dem, och ett kryss som tar bort
 * en dag ur ett urval som inte finns hade varit en knapp utan verkan.
 *
 * @param {{ dayKey: string, onTaBort: ((dayKey: string) => void) | null, order: number, locale: string }} props
 */
function Datumpiller({ dayKey, onTaBort, order, locale }) {
  const o = useKalenderord(locale);
  const text = dateText(dayKey, locale);
  return (
    <span
      data-datumpiller=""
      style={{ animationDelay: `${order * SVEPSTEG}ms` }}
      /*
       * ⛔ shrink-0 (bolag-ops#556). Pillren stod i samma flex-rad som stängkrysset med `ml-auto`,
       * och utan `shrink-0` klämdes de ihop så att texten överlappade. Krysset sitter inne i
       * pillret (cllp/lifehub.app#1548) och behöver ingen marginal för ett utstick.
       */
      // ⛔ pr-8 NÄR KRYSSET FINNS: datumet ska sluta till vänster om märket. Mätt i check-skalyta.
      className={cx("relative mr-2 mb-1 inline-flex shrink-0 animate-svep items-center rounded-full py-1.5 pl-3.5 text-etikett font-semibold", DAGPANEL_YTA, onTaBort ? "pr-8" : "pr-3.5")}
    >
      {text}
      {/* ⛔ KRYSSET SITTER INNE I PILLRET, lodrätt centrerat (cllp/lifehub.app#1548). 0.37.0 lät det sticka ut ur hörnet
          med en ring i sidans canvasfärg, som i mörkt läge blev en hård mörk ram. Träffytan är fortfarande 44 px.
          ⛔ BARA NÄR FLERA DAGAR ÄR VALDA (0.322.1, lifehub.app#1338, mac2023:s svep 2026-12-15: "två
          stängknappar samtidigt"). Med en dag gör pillrets kryss exakt samma sak som panelens stängkryss, och två knappar med samma
          verkan får läsaren att leta efter skillnaden. 0.37.0 följde SS-appen här; förebilden är ett golv, inte ett tak (regel 13). */}
      {onTaBort ? (
      <button
        type="button"
        onClick={() => onTaBort(dayKey)}
        aria-label={o.taBortDag.replace("{dag}", text)}
        className="absolute top-1/2 right-0 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full text-ink-muted hover:bg-hover hover:text-ink">
          <KryssIkon size={12} />
        </span>
      </button>
      ) : null}
    </span>
  );
}

/**
 * Står ytan i ett dolt eller spärrat lager (`hidden` eller `inert` på den själv eller en förälder), eller har den lämnat sidan?
 *
 * ══ ⛔ ESCAPE OCH TRYCK UTANFÖR GÄLLER BARA DET SOM SYNS (0.257.0, granskningen av cllp/lifehub.app#890) ══════════════════════════
 *
 * Dagpanelen och snabbtitten lyssnar på FÖNSTRET, eftersom fokus ligger kvar på dagrutan och inte i panelen (se `DayPanel`). Men kalendern hålls
 * monterad och dold medan en händelse är öppen: skalet döljer appens vy med `hidden` (`OpsAppShell`, `handelsePanelSyns`), och gästvyn sin kalender
 * på samma sätt (`OpsGastGrupp`). Escape i händelsens panel tömde då också den dolda kalenderns urval, och ett tryck i panelen stängde snabbtitten
 * bakom den. Den som gick Tillbaka hittade inte dagarna hen valt. Lyssnaren gör därför ingenting när ytan inte syns, och inte heller när ett lager
 * ovanför redan tagit tangenten (`defaultPrevented`).
 * @param {Element | null} el @returns {boolean}
 */
function iDoltLager(el) {
  return !el || !el.isConnected || el.closest("[hidden], [inert]") !== null;
}

/**
 * En post, som en rad i dagpanelens bubbla.
 *
 * ⛔ 0.327.0 (lifehub.app#1346): RADEN ÄR `OpsListrad`, samma rad som Idag och Inkorgen. Avdelarna mellan raderna är borta (#1312), kanten är en smal
 * list i stället för en ram, statusen en etikett till höger (akut en röd prick före titeln) och utfällningen bär länken och detaljerna. Det som
 * står nedan om avdelare är historik.
 *
 * ══ ⛔ EN BUBBLA MED RADER OCH AVDELARE, SOM SS-APPEN (0.37.0) ══════════════
 *
 * CP 2026-09-22, med bild ur SessionStudio: "Det finns ingen separator med flera händelser i bubblan." Första versionen
 * hade rader utan avdelare i en bubbla, och 0.26.0 till 0.36.0 gjorde därför ett eget kort per post. CP 2026-09-30, med
 * skärmbilder ur SS-appen: "I SessionStudio, ser du att man scrollar i bubblan här om den blir för stor?" SS-appen
 * (`DayDetailPanel.js`, `abCardLeft`, `abEventsScroll`, `abEventRow`) har EN bubbla, `radius.xl` och `padding 12`, med en
 * rullyta på högst 140 px och en hårfin linje överst på varje rad, och posterna under rubrikerna GRUPP och MINA. Avdelaren
 * är alltså linjen och postens färgade vänsterkant, inte luft mellan kort, och det svarar på båda klagomålen.
 *
 * ⛔ DATUMET ÅTERKOMMER PÅ KORTET, under titeln, och det är inte en upprepning
 * av pillret ovanför. Pillren säger vilka dagar urvalet består av; kortets rad
 * säger vilken av dem just den här posten tillhör. Med tre dagar valda är det
 * enda som skiljer två likadana påminnelser åt.
 *
 * ⛔ 0.40.0 (#214): EN POST MED `handelseId` ÄR HELA RADEN SOM EN LÄNK till händelsens panel (SS `DayDetailPanel`: raden öppnar händelsen). Titeln är
 * länken (`HandelseLank`) och hela raden är dess yta, som SS-appens rad: ingen pil eller annat märke (en pil bredvid utfällningen tog 24 px av en titel i en bubbla som är 239 px bred vid 390, och "Löneutbetalning" gick in under den; en pil efter titeln hamnade ensam på en egen rad). Utfällningen
 * (status, länk, detaljer) ligger kvar ovanpå med `z-10` och tar sina egna tryck.
 *
 * @param {{ dayKey: string, entry: import("../lib/calendar.js").CalendarEntry, statusWords: Record<string, string>, locale: string, oppna: ((id: string) => void) | null, oppnaExtern: (e: import("../lib/calendar.js").CalendarEntry) => void, lasbara: ReadonlySet<string>, langtryck: (e: import("../lib/calendar.js").CalendarEntry) => import("./OpsAtgardsblad.jsx").Atgard[] }} props
 */
function Postkort({ dayKey, entry, statusWords, locale, oppna, oppnaExtern, lasbara, langtryck }) {
  const o = useKalenderord(locale);
  const oppnaId = entry.handelseId && oppna ? entry.handelseId : null;
  const rubrik = listradnamn(entry.title, locale);
  // ⛔ EN EXTERN POST ÖPPNAS I LÄSPANELEN (0.134.0). Har posten ett `handelseId` vinner det: då finns en riktig händelse att öppna.
  // ⛔ 0.145.0 (#446): OCH EN RAD MED EN KÄLLA I MANIFESTET (`radkallor`) ÖPPNAS I SAMMA SLAGS PANEL. `lasbara` är de id:n som har en läspanel att öppna, av någon av de två sorterna; en rad med `handelseId` är aldrig med.
  const oppnaLas = !oppnaId && !entry.handelseId && lasbara.has(entry.id) ? () => oppnaExtern(entry) : null;

  /*
   * ⛔ EN FLERDAGSPOST SÄGER SITT HELA SPANN, EN HELDAGSPOST SÄGER "HELDAG" (0.36.0). Kortet står under en av dagarna,
   * och utan spannet ser en semester över tre dagar ut som tre semestrar i panelen när tre dagar är valda.
   */
  const spann = entry.endDate && entry.endDate > entry.date ? `${dateText(entry.date, locale)} ${o.till} ${dateText(entry.endDate, locale)}` : dateText(dayKey, locale);
  // ⛔ EN PRELIMINÄR POST SÄGER DET (0.127.0): dagen i kortet är en FÖRESLAGEN dag, inte händelsens. Ordet är ramverkets (`DATUM_EJ_SATT`), så appen
  // skriver det inte själv i `not` och det inte kan stå två gånger.
  /** @type {import("./OpsListrad.jsx").Metadel[]} */
  const meta = [
    { id: "dag", innehall: spann },
    { id: "heldag", innehall: entry.allDay ? o.heldag : "" },
    { id: "ejsatt", innehall: arPreliminar(entry) ? datumEjSattOrd(locale) : "" },
    { id: "not", innehall: entry.not || "" },
    // ⛔ KALENDERNS NAMN BREDVID SIN FÄRG (0.36.0): färgen ensam säger ingenting för den som inte lärt sig den, och i en panel med tre kalendrar är namnet det man letar efter.
    ...(entry.kalender ? [{ id: "kalender", innehall: <span data-kalendernamn="">{entry.kalender.namn}</span> }] : []),
  ];

  /*
   * ⛔ CHEVRONEN FINNS BARA NÄR DET FINNS NÅGOT ATT FÄLLA UT. En pil som öppnar en tom ruta är ett löfte som inte infrias. Statusen står som raden
   * etikett (akut som en röd prick före titeln), så den fäller inte längre ut något (0.327.0).
   */
  const statusord = entry.status ? statusWords[entry.status] || "" : "";
  const titel = oppnaId && oppna ? (
    <HandelseLank id={oppnaId} oppna={oppna} tacker="after:inset-0 after:rounded-md">
      {rubrik}
    </HandelseLank>
  ) : oppnaLas ? (
    <ExternLank onOppna={oppnaLas}>{rubrik}</ExternLank>
  ) : (
    rubrik
  );
  const utfallning = entry.url || entry.details ? (
    <div className="flex flex-col gap-1">
      {entry.url ? (
        /* ⛔ TITELN I `aria-label` OCH INTE SOM EN `sr-only`-text bredvid: en osynlig textnod med samma ord som rubriken gör att varje sökning efter
           titeln träffar TVÅ noder. */
        <a
          className="self-start font-medium text-accent underline decoration-from-font underline-offset-2 hover:text-accent-hover"
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${entry.urlLabel || o.oppna} ${rubrik}`}
        >
          {entry.urlLabel || o.oppna}
        </a>
      ) : null}
      {entry.details}
    </div>
  ) : null;

  // ⛔ SAMMA LÅNGTRYCK SOM IDAGS RADER (lifehub.app#1340). Utan något att göra har raden inget långtryck alls.
  const poster = langtryck(entry);

  return (
    <OpsListrad
      omslag={poster.length > 0 ? (inre) => <RadGester namn={rubrik} poster={poster}>{inre}</RadGester> : undefined}
      namn={rubrik}
      titel={titel}
      slag={entry.slag}
      slagLabel={entry.slagLabel}
      kalender={entry.slag === undefined && entry.kalender ? entry.kalender : undefined}
      edge={entry.slag === undefined && !entry.kalender ? entry.edge : undefined}
      edgeLabel={entry.slag === undefined && !entry.kalender ? entry.edgeLabel : undefined}
      preliminar={arPreliminar(entry)}
      markor={arPreliminar(entry) ? { "data-postrad": "", "data-preliminar": "" } : { "data-postrad": "" }}
      ikon={entry.kindIcon ? <span data-postikon="" aria-hidden="true" className="flex">{entry.kindIcon}</span> : undefined}
      akut={entry.status === "akut" ? statusord : undefined}
      etikett={entry.status && entry.status !== "akut" ? statusord : undefined}
      meta={meta}
      utfallning={utfallning}
      under={entry.atgard ? <div className="flex">{entry.atgard}</div> : undefined}
    />
  );
}

/** Hur länge rullningen ska ha stått still innan `onSynligaManader` anropas (0.74.0, #284). */
export const SYNLIGA_MANADER_VILA_MS = 150;

/**
 * Den första och sista månaden vars block syns i rullytan, under den klistrade veckodagsraden. `null` när inget block syns.
 *
 * @param {HTMLElement} rulle
 * @param {number} huvud Veckodagsradens höjd, som täcker rullytans överkant.
 * @returns {{ forsta: string, sista: string } | null}
 */
export function synligaManader(rulle, huvud) {
  const yta = rulle.getBoundingClientRect();
  const topp = yta.top + huvud;
  /** @type {string[]} */
  const synliga = [];
  for (const el of rulle.querySelectorAll("[data-kalender-manad]")) {
    const r = el.getBoundingClientRect();
    if (r.bottom > topp && r.top < yta.bottom) synliga.push(/** @type {string} */ (el.getAttribute("data-kalender-manad")));
  }
  return synliga.length ? { forsta: synliga[0], sista: synliga[synliga.length - 1] } : null;
}

/**
 * Dagpanelens tak under 1024 px, som andel av ytan (0.53.0, cllp/lifehub.app#32-passet).
 *
 * ⛔ 45 PROCENT RÄCKTE INTE. CP 2026-10-04, med en skärmbild från telefonen: "När datum bubblorna i kalendern blir två
 * rader så får det inte plats i den allokerade rutan, storleken måste anpassas till vad som är i och behöver expandera."
 * Med tre valda dagar bröt pillren rad, och panelen fick en egen rullning så att postbubblan klipptes nedtill. Panelen
 * följer nu sitt innehåll och rullar bara när den skulle ta mer än tre fjärdedelar av ytan. Postlistan i bubblan har
 * fortfarande sitt eget tak på 140 px, så det som kan växa är pillerraderna, och det är just dem CP såg klämmas.
 */
const DAGPANEL_TAK = 0.75;

/**
 * Postlistans rullyta i dagpanelen, med SS-appens tak på 140 px (`abEventsScroll`).
 * ⛔ DET SYNS ATT DET FINNS MER (lifehub.app#1338, mac2023:s svep 2026-12-15: listan "klipps mitt i en rad ('Resa till Visb…') utan att
 * något visar att man kan rulla"). Ligger det rader under kanten tonas listans nederkant ut, och tonen försvinner när man rullat till
 * slutet. Mäts vid start, vid rullning och när storleken ändras.
 * @param {{ children: import("react").ReactNode }} props
 */
function Postrulle({ children }) {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [mer, setMer] = useState(false);
  const mat = useCallback(() => {
    const el = ref.current;
    if (el) setMer(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
  }, []);
  // Innehållet kan ha ändrats (en annan dag, fler poster): mät efter varje ritning. Samma värde ger ingen ny ritning.
  useLayoutEffect(mat);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.addEventListener("scroll", mat, { passive: true });
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(mat) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", mat);
      ro?.disconnect();
    };
  }, [mat]);
  return (
    <div
      ref={ref}
      data-postrulle=""
      data-mer-under={mer ? "" : undefined}
      className={cx("max-h-35 overflow-y-auto overscroll-contain", mer && "[mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)]")}
    >
      {children}
    </div>
  );
}

/**
 * Posternas rader, i dagpanelen och i årsvyns dagruta (cllp/lifehub.app#1502): samma ordning, samma rubriker och samma rad på båda ställena.
 *
 * ⛔ GRUPP OCH MINA SOM RUBRIKER, BARA NÄR BÅDA FINNS (SS-appen: en dag med bara gruppens poster har ingen rubrik). En post utan kalender är gruppens
 * (en händelse ligger alltid i gruppen).
 *
 * @param {{ rader: { dayKey: string, p: import("../lib/calendar.js").CalendarEntry }[], arMin: (e: import("../lib/calendar.js").CalendarEntry) => boolean, statusWords: Record<string, string>, locale: string, oppna: ((id: string) => void) | null, oppnaExtern: (e: import("../lib/calendar.js").CalendarEntry) => void, lasbara: ReadonlySet<string>, langtryck: (e: import("../lib/calendar.js").CalendarEntry) => import("./OpsAtgardsblad.jsx").Atgard[] }} props
 */
function Postlista({ rader, arMin, statusWords, locale, oppna, oppnaExtern, lasbara, langtryck }) {
  const o = useKalenderord(locale);
  const mina = rader.filter((r) => arMin(r.p));
  const gruppens = rader.filter((r) => !arMin(r.p));
  const avsnitt = mina.length > 0 && gruppens.length > 0 ? [{ rubrik: o.grupp, rader: gruppens }, { rubrik: o.mina, rader: mina }] : [{ rubrik: "", rader }];
  return (
    <>
      {avsnitt.map((a) => (
        <div key={a.rubrik || "alla"}>
          {a.rubrik ? <p data-postrubrik={a.rubrik} className="m-0 px-3 pt-1 pb-1 text-mikro font-semibold uppercase tracking-wider text-ink-muted">{a.rubrik}</p> : null}
          <OpsListradLista ariaLabel={a.rubrik || undefined}>
            {a.rader.map((r) => (
              <Postkort key={`${r.dayKey}-${r.p.id}`} dayKey={r.dayKey} entry={r.p} statusWords={statusWords} oppna={oppna} oppnaExtern={oppnaExtern} lasbara={lasbara} langtryck={langtryck} locale={locale} />
            ))}
          </OpsListradLista>
        </div>
      ))}
    </>
  );
}

/** Rubriken i årsvyns dagruta: "Fredag 18 juni". @param {string} dayKey @param {string} locale */
function dagrubrik(dayKey, locale) {
  const text = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${dayKey}T12:00:00Z`));
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/**
 * Årsvyns dagruta (cllp/lifehub.app#1502, CP 2026-12-25): ett tryck på en dag i året öppnar dagens poster ovanpå året. Kryss, Escape eller ett tryck
 * utanför stänger, och man är kvar i året. "Visa i kalendern" gör det trycket gjorde förut.
 *
 * ⛔ RUTAN ÄR `OpsModal` (ark nere på telefonen, centrerad på datorn) OCH RADERNA ÄR DAGPANELENS (`Postlista`), med samma dolda kalendrar och filter.
 * ⛔ Inget eget tak på listan: modalens kropp rullar.
 *
 * @param {Omit<Parameters<typeof Postlista>[0], "rader"> & { dayKey: string, poster: import("../lib/calendar.js").CalendarEntry[], ramar?: ReadonlyArray<{ id: string, namn: string, kulor: number }>, lager?: import("react").ReactNode, onStang: () => void, onVisa: () => void, aterFokus: () => void }} props
 */
function ArsDagRuta({ dayKey, poster, ramar, lager, onStang, onVisa, aterFokus, ...lista }) {
  const sprakKalender = useKalenderSprak(lista.locale);
  const o = useKalenderord(lista.locale);
  const rubrik = dagrubrik(dayKey, lista.locale);
  return (
    <OpsModal
      open
      onOpenChange={(oppen) => (oppen ? undefined : onStang())}
      title={rubrik}
      size="sm"
      closeLabel={o.stang.replace("{dag}", rubrik)}
      aterFokus={aterFokus}
      footer={
        <div className="w-full">
          <button type="button" data-arsvy-visa="" onClick={onVisa} className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md text-etikett font-semibold text-accent hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent">
            <KalenderIkon size={16} />
            {o.visaIKalendern}
          </button>
        </div>
      }
    >
      <div data-arsvy-dagruta={dayKey} className="-mx-3 flex flex-col gap-2">
        {ramar ? (
          <div className="px-3">
            <RamarRad lista={ramar} sprak={sprakKalender} />
          </div>
        ) : null}
        {poster.length === 0 ? (
          <p className="m-0 px-3 py-2 text-meta text-ink-muted">{o.ingaDagen}</p>
        ) : (
          <div>
            <Postlista rader={poster.map((p) => ({ dayKey, p }))} {...lista} />
          </div>
        )}
        {lager ? (
          <div data-lagerbubbla="" className={cx("mx-3 rounded-xl p-3", DAGPANEL_YTA)}>
            {lager}
          </div>
        ) : null}
      </div>
    </OpsModal>
  );
}

/**
 * De valda dagarnas poster: piller överst, korten till vänster, antalet och skapa-rutan till höger.
 *
 * ══ ⛔ VAR DEN LIGGER, OCH VARFÖR DET ÄR TVÅ OLIKA SVAR ════════════════
 *
 * CP 2026-09-22: "Se var bubblorna är i web där det finns utrymme och se var de
 * finns i mobil och hur det ser ut."
 *
 *   SMALT: UNDER rutnätet, högst `DAGPANEL_TAK` av ytan (45 procent till 0.53.0), och rutnätet krymper (SS `CalendarView.jsx:208`, `shrink-0
 *   max-h-[45%]`). Till 0.35.0 låg den ovanpå rutnätet, se filhuvudet.
 *   BRETT: en egen kolumn BREDVID rutnätet, i flödet, 300 px från 1024 px och 360 px från 1280 px.
 *
 * ⛔ GRÄNSEN GICK FÖRST VID 768 px, OCH DET KLÄMDE IHOP KALENDERN. CP
 * 2026-09-22, med bild: "I web-vyn har du tryckt ihop kalendern." Räknat: en app-vy på 768 px har 736 px innanför sin
 * sidomarginal, och drar man 300 px till en kolumn återstår 62 px per dagsruta. Vid 1024 px blir samma räkning 99 px.
 * Och det är förebildens egen regel: en stående surfplatta får telefonens krom (`compactTouchChrome`).
 *
 * ⛔ ANTALET OCH SKAPA-RUTAN ÄR SS `CalendarView.jsx:302-321`: två kvadrater i den inverterade ytan, "N poster" och
 * "+ Skapa". Skapa-rutan finns bara när appen skickat `onSkapa`: en ruta som inte gör något är värre än ingen.
 *
 * ⛔ TOMT ÄR ETT SVAR (punkt 5). En vald dag utan poster säger "Inga poster", och antalet står som noll.
 *
 * ⛔ (0.257.0, cllp/lifehub.app#890) `oversikt`: veckolägets lista över veckans dagar med poster, när ingen dag är vald. Den är inget urval, så den har varken stängkryss,
 * Escape eller kryss i pillren: allt det hade tagit bort något ingen valt, och knappen hade inte gjort någonting.
 *
 * @param {{ days: { dayKey: string, entries: import("../lib/calendar.js").CalendarEntry[] }[], statusWords: Record<string, string>, onClose: () => void, onTaBort: (dayKey: string) => void, onSkapa?: () => void, locale: string, arMin: (e: import("../lib/calendar.js").CalendarEntry) => boolean, lager?: import("react").ReactNode, oppna: ((id: string) => void) | null, oppnaExtern: (e: import("../lib/calendar.js").CalendarEntry) => void, lasbara: ReadonlySet<string>, ramarForDag: (dayKey: string) => ReadonlyArray<{ id: string, namn: string, kulor: number }> | undefined, oversikt?: boolean, langtryck: (e: import("../lib/calendar.js").CalendarEntry) => import("./OpsAtgardsblad.jsx").Atgard[] }} props
 */
function DayPanel({ days, statusWords, onClose, onTaBort, onSkapa, locale, arMin, lager, oppna, oppnaExtern, lasbara, ramarForDag, oversikt = false, langtryck }) {
  const sprakKalender = useKalenderSprak(locale);
  const o = useKalenderord(locale);
  const panelYta = useRef(/** @type {HTMLElement | null} */ (null));
  const flera = days.length > 1;
  const title = flera ? o.antalDagar.replace("{n}", String(days.length)) : dateText(days[0].dayKey, locale);
  const name = flera ? o.posterValda.replace("{n}", String(days.length)) : o.posterDen.replace("{dag}", title);
  /*
   * ⛔ EN FLERDAGSPOST RÄKNAS EN GÅNG i antalet, fast den ligger på flera av de valda dagarna. Kortet visas under den
   * första valda dag den täcker, och säger sitt hela spann.
   */
  const sedda = new Set();
  const kort = days.map((d) => ({ dayKey: d.dayKey, entries: d.entries.filter((e) => (sedda.has(e.id) ? false : (sedda.add(e.id), true))) }));
  const antal = sedda.size;
  const rader = kort.flatMap((d) => d.entries.map((p) => ({ dayKey: d.dayKey, p })));

  /*
   * ⛔ ESCAPE STÄNGER, och den lyssnaren sitter på fönstret och inte på panelen.
   * Fokus ligger kvar på dagsrutan man tryckte på, alltså utanför panelen, så en
   * lyssnare på panelens egen nod hade aldrig hört tangenten.
   */
  useEffect(() => {
    /** @param {KeyboardEvent} e */
    const vid = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && !iDoltLager(panelYta.current)) onClose();
    };
    if (oversikt) return undefined;
    window.addEventListener("keydown", vid);
    return () => window.removeEventListener("keydown", vid);
  }, [onClose, oversikt]);

  return (
    <section ref={panelYta} aria-label={name} data-dagpanel="" data-ops-doljer-flytande-skapa="" className="flex w-full flex-col gap-2 px-1 py-3 lg:p-0">
      {/*
       * ⛔ PILLREN OCH STÄNGKRYSSET ÄR TVÅ YTOR (bolag-ops#556). Före det delade de en
       * `flex-wrap`-rad där stängkrysset hade `ml-auto`: när flera dagar valdes klämdes
       * pillren ihop i stället för att bryta rad, och CP:s bild visade överlappande bubblor.
       * Pillren wrappas i sin egen behållare; stängkrysset står fast till höger.
       */}
      <div className="flex items-center gap-2">
        <div data-datumpiller-rad="" className="flex min-w-0 flex-1 flex-wrap content-start gap-x-1 gap-y-2">
          {days.map((d, i) => (
            <Datumpiller key={d.dayKey} dayKey={d.dayKey} onTaBort={oversikt || !flera ? null : onTaBort} order={i} locale={locale} />
          ))}
        </div>
        {/* ⛔ KRYSSET BÄR RUBRIKEN I SITT NAMN. "Stäng" ensamt säger inte vad som
            stängs för den som lyssnar sig igenom sidan. */}
        {oversikt ? null : (
        <button
          type="button"
          onClick={onClose}
          aria-label={o.stang.replace("{dag}", title)}
          className={cx(
            "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full",
            DAGPANEL_YTA,
            "hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          )}
        >
          <KryssIkon size={14} />
        </button>
        )}
      </div>

      {/* ⛔ KALENDRARNA MED RAM, när några inte får plats på dagen (0.151.0): lagerbrickan säger "+N", och här står vilka. En rad per dag, med datum när flera dagar är valda. */}
      {days.some((d) => ramarForDag(d.dayKey)) ? (
        <div data-ramar-rader="" className={cx("flex flex-col gap-1 rounded-xl px-3 py-2", DAGPANEL_YTA)}>
          {days.map((d) => {
            const r = ramarForDag(d.dayKey);
            return r ? <RamarRad key={d.dayKey} lista={r} sprak={sprakKalender} dag={flera ? dateText(d.dayKey, locale) : undefined} /> : null;
          })}
        </div>
      ) : null}
      {/* ⛔ SS-appens rad: bubblan med posterna till vänster (flex 3) och antalet och Skapa till höger (flex 1). */}
      <div className="flex gap-2">
        <div data-postbubbla="" className={cx("flex min-h-30 min-w-0 flex-3 flex-col justify-center rounded-xl p-3", DAGPANEL_YTA)}>
          {antal === 0 ? (
            <p className="m-0 py-2 text-meta text-ink-secondary">{flera ? o.ingaValda : o.ingaDagen}</p>
          ) : (
            // ⛔ TAKET ÄR SS-APPENS 140 PX (`abEventsScroll`), och bubblan rullar invändigt, inte kalendern bakom.
            // ⛔ BUBBLANS KANT ÄR KVAR (`p-3`) OCH LISTAN GÅR UT 6 PX I DEN (`-m-1.5`). En smalare kant på bubblan ändrade dess bredd: med
            // `flex-3` och basen 0 räknas kanten utanför fördelningen, och bubblan blev 3 px smalare vid 360 px (appens prov på kalenderns
            // geometri, flytande-skal-1313). Raderna har sin egen luft (`OpsListrad`, `px-3`).
            <div className="-m-1.5 min-w-0">
            <Postrulle>
              <Postlista rader={rader} arMin={arMin} statusWords={statusWords} locale={locale} oppna={oppna} oppnaExtern={oppnaExtern} lasbara={lasbara} langtryck={langtryck} />
            </Postrulle>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div data-dagantal="" className={cx("flex min-h-24 flex-1 flex-col items-center justify-center rounded-xl", DAGPANEL_YTA)}>
            <span className="text-titel leading-none tabular-nums">{antal}</span>
            <span className="mt-1 text-mikro uppercase tracking-wide text-ink-secondary">{antal === 1 ? o.post : o.poster}</span>
          </div>
          {onSkapa ? (
            <button
              type="button"
              onClick={onSkapa}
              aria-label={flera ? o.skapaValda.replace("{n}", String(days.length)) : o.skapaDen.replace("{dag}", title)}
              className={cx("flex min-h-20 cursor-pointer flex-col items-center justify-center rounded-xl hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent", DAGPANEL_YTA)}
            >
              <PlusIkon size={20} />
              <span className="mt-0.5 text-mikro uppercase tracking-wide">{o.skapa}</span>
            </button>
          ) : null}
        </div>
      </div>
      {/* ⛔ LAGRENS BUBBLA, EN EGEN UNDER RADEN (plats för F6). CP 2026-09-30: "Och det är en separat bubbla för lager." Den
          ritas bara när den har innehåll. */}
      {lager ? (
        <div data-lagerbubbla="" className={cx("rounded-xl p-3", DAGPANEL_YTA)}>
          {lager}
        </div>
      ) : null}
    </section>
  );
}

/**
 * Titeln på en extern post som öppnar läspanelen (0.134.0): en knapp som ser ut som `HandelseLank` och täcker hela raden på samma sätt (`::after`), men utan adress.
 *
 * ⛔ EN KNAPP OCH INTE EN LÄNK. En extern händelse har ingen adress att öppna i en ny flik: dess id räknas fram och sparas ingenstans. En `<a>` utan `href` är ingen länk för en
 * skärmläsare, och en `href` som inte leder någonstans ljuger. Raden måste vara `relative`, som för `HandelseLank`.
 * @param {{ onOppna: () => void, children: import("react").ReactNode }} props
 */
function ExternLank({ onOppna, children }) {
  return (
    <button
      type="button"
      data-externlank=""
      onClick={onOppna}
      className="block max-w-full cursor-pointer wrap-anywhere rounded-sm border-0 bg-transparent p-0 text-left [font:inherit] text-inherit hover:underline focus-visible:outline-none after:absolute after:inset-0 after:rounded-md after:cursor-pointer focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
    >
      {children}
    </button>
  );
}

/**
 * Raden "Kalendrar med ram" (0.151.0, CP 2026-10-28): vilka kalendrar som har ram en dag när några av dem inte får plats (dagrutan ritar högst två, och lagerbrickan säger "+N"). Ett tryck på
 * dagen öppnar dagpanelen eller snabbtitten, och där ska det gå att se VILKA. Ordningen är listans, den första ytterst på dagen. Bara på en dag med ramar som inte får plats: en rad som alltid stod
 * där hade varit brus. ⛔ Dagpanelen och snabbtitten visar redan posterna med kalenderns namn; den här raden är det som säger vilka som är ram och inte bara en post.
 * @param {{ lista: ReadonlyArray<{ id: string, namn: string, kulor: number }>, sprak: string, dag?: string }} props
 */
function RamarRad({ lista, sprak, dag }) {
  const o = forvalda(ORD_KALENDERRAMAR, sprak);
  return (
    <p data-ramar-rad={dag || ""} className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-liten text-ink-secondary">
      <span className="font-medium">{dag ? `${dag}: ${o.rad}` : o.rad}:</span>
      {lista.map((k) => (
        <span key={k.id} className="inline-flex items-center gap-1">
          <span aria-hidden="true" data-ramar-prick={k.kulor} className={cx("size-2 shrink-0 rounded-full", KULORKLASS.prick)} style={kulorStil(k.kulor)} />
          {k.namn}
        </span>
      ))}
    </p>
  );
}

/**
 * Snabbtitten: en dag i en liten inverterad ruta, utan att urvalet ändras (SS `CalendarDayPeekPopover.jsx`).
 *
 * ⛔ DEN VISAR DAGENS ALLA POSTER, OCKSÅ DE FILTRET DÖLJER, MÄRKTA "DOLD" (SS #94). Filtret avgör vad rutnätet ritar,
 * inte vad som finns. Den som filtrerat bort en kalender och undrar om dagen är ledig ska kunna se att den inte är det.
 *
 * ⛔ TRE VÄGAR UT: krysset, Escape och ett tryck utanför.
 *
 * ══ ⛔ ÖVERST I PANELEN, CENTRERAD, OCH INTE EN BUBBLA VID RUTAN (0.73.0, cllp/bolag-ops#568) ══════════
 *
 * CP 2026-10-06, inkorgspost `tAv8ejFHHWVkAzKx6eHv`: "Kände nu när jag testade snabbvyn för kalender att den bubblan med
 * långpress i cellen (ej den vanliga). Att snabb vyn kan ligga längst upp i panelen centrerat." Till 0.70.0 var titten en
 * `fixed` ruta under den tryckta dagen (SS `CalendarDayPeekPopover.jsx`), som täckte rutnätet runt tummen och fick
 * hållas inom fönstret med en egen uträkning. Nu ritas den först i dagpanelens plats, centrerad: under rutnätet på
 * telefon och i kolumnen bredvid från 1024 px. Platsen öppnas för titten också när ingen dag är vald.
 *
 * Förebilden är ett golv och inte ett tak (regel 13): SS-bubblans läge vid rutan tas inte med. Det som tas som det är:
 * innehållet, "Dold" och vägarna ut. Det som stryks: positionsuträkningen (`ankare.x`, `ankare.y`, kläm mot fönstret),
 * som bara fanns för att bubblan flöt. Dagpanelen vid ett vanligt tryck är orörd.
 *
 * @param {{ dayKey: string, alla: import("../lib/calendar.js").CalendarEntry[], synliga: Set<string>, onClose: () => void, locale: string, oppna: ((id: string) => void) | null, oppnaExtern: (e: import("../lib/calendar.js").CalendarEntry) => void, lasbara: ReadonlySet<string>, ramar?: ReadonlyArray<{ id: string, namn: string, kulor: number }> }} props
 */
function Snabbtitt({ dayKey, alla, synliga, onClose, locale, oppna, oppnaExtern, lasbara, ramar }) {
  const sprakKalender = useKalenderSprak(locale);
  const o = useKalenderord(locale);
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  const rubrikId = useId();
  useEffect(() => {
    /** @param {KeyboardEvent} e */
    const tangent = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && !iDoltLager(ref.current)) onClose();
    };
    /** @param {PointerEvent} e */
    const utanfor = (e) => {
      if (ref.current && !iDoltLager(ref.current) && !ref.current.contains(/** @type {Node} */ (e.target))) onClose();
    };
    window.addEventListener("keydown", tangent);
    window.addEventListener("pointerdown", utanfor);
    return () => {
      window.removeEventListener("keydown", tangent);
      window.removeEventListener("pointerdown", utanfor);
    };
  }, [onClose]);

  return (
    <div data-snabbtitt-plats="" className="flex justify-center p-3 lg:p-0 lg:pb-2">
    <div
      ref={ref}
      role="dialog"
      aria-labelledby={rubrikId}
      data-snabbtitt=""
      data-ops-doljer-flytande-skapa=""
      className="ops-contrast-panel max-h-75 w-full max-w-70 overflow-y-auto rounded-xl bg-contrast-panel p-2.5 text-ink shadow-xl"
    >
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <p id={rubrikId} className="m-0 flex-1 px-0.5 text-liten font-semibold uppercase tracking-wide text-ink-secondary">
          {dateText(dayKey, locale)}
        </p>
        <button type="button" onClick={onClose} aria-label={o.stangTitt.replace("{dag}", dateText(dayKey, locale))} className="shrink-0 cursor-pointer rounded-md p-0.5 text-ink-secondary hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
          <KryssIkon size={14} />
        </button>
      </div>
      {ramar ? (
        <div className="mb-1.5 px-0.5">
          <RamarRad lista={ramar} sprak={sprakKalender} />
        </div>
      ) : null}
      {alla.length === 0 ? <p className="m-0 px-0.5 py-1 text-hjalp text-ink-secondary">{o.ingaDagen}</p> : null}
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {/* ⛔ DOLDA SIST (0.255.0, cllp/lifehub.app#944). Inom de synliga och inom de dolda gäller dagens klockordning (`perDay`). */}
        {[...alla.filter((e) => synliga.has(e.id)), ...alla.filter((e) => !synliga.has(e.id))].map((e) => {
          const dold = !synliga.has(e.id);
          return (
            <li key={e.id} data-titt-rad={dold ? "dold" : "synlig"} className={cx("flex items-start gap-2 rounded-md px-1 py-1", ((e.handelseId && oppna) || (!e.handelseId && lasbara.has(e.id))) && "relative", dold && DOLD_RAD_KLASS)}>
              <span aria-hidden="true" {...(arPreliminar(e) ? { "data-preliminar": "" } : {})} className={cx("mt-1 size-2 shrink-0 rounded-full", prickklass(e))} style={prickstil(e)} />
              <span className="min-w-0 flex-1">
                <span className="flex items-start gap-1 text-meta font-semibold">
                  {e.kindIcon ? (
                    <span data-postikon="" aria-hidden="true" className={cx("flex h-lh shrink-0 items-center", slagText(e.slag, e.slagLabel, "OpsCalendar") || "text-ink-secondary")}>
                      {e.kindIcon}
                    </span>
                  ) : null}
                  {/* ⛔ TITELN OCH RADEN UNDER BRYTS, DE KAPAS INTE (cllp/lifehub.app#1907): rutan rullar själv när den blir för hög. */}
                  <span className="min-w-0 wrap-anywhere">
                    {/* ⛔ 0.40.0 (#214): också snabbtittens rad öppnar händelsen. Stäng titten först: urvalet och månaden står kvar, men en titt som
                        ligger öppen när man kommer tillbaka är en ruta man inte bad om. */}
                    {e.handelseId && oppna ? (
                      <HandelseLank id={e.handelseId} oppna={oppna} tacker="after:inset-0">
                        {e.title}
                      </HandelseLank>
                    ) : !e.handelseId && lasbara.has(e.id) ? (
                      <ExternLank onOppna={() => oppnaExtern(e)}>{e.title}</ExternLank>
                    ) : (
                      e.title
                    )}
                  </span>
                </span>
                {e.kalender || e.not || e.allDay || arPreliminar(e) ? (
                  <span className="block text-hjalp text-ink-secondary wrap-anywhere">{[e.allDay ? o.heldag : "", arPreliminar(e) ? datumEjSattOrd(locale) : "", e.not || "", e.kalender ? e.kalender.namn : ""].filter(Boolean).join(" · ")}</span>
                ) : null}
              </span>
              {e.atgard ? <span className="relative z-10 shrink-0">{e.atgard}</span> : null}
              {dold ? <OpsDoldMarke sprak={sprakKalender} /> : null}
            </li>
          );
        })}
      </ul>
    </div>
    </div>
  );
}

/**
 * Klassen för en ikonknapp i verktygsraden.
 *
 * ⛔ UNDER 768 PX EN REN IKON, FRÅN 768 EN KANTAD RUTA (0.37.0). CP 2026-09-30 22:30, med en skärmbild ur SS-appen: SS-appen
 * har ikonerna utan ruta till vänster och kalenderväljaren som ett piller till höger; vår 0.36.0 hade fyra kantade rutor
 * till höger. Träffytan är fortfarande 44 px (osynlig), det SYNLIGA är ikonen på 22 px (SS `iconSize.md`). Från 768 px är det
 * SS webb (`CalendarViewToolbar.jsx`, `w-8 h-8` med kant).
 *
 * ⛔ UNDER 360 PX ÄR KNAPPEN 36 BRED (cllp/lifehub.app#1366 punkt 7). Raden är 288 px på 320: fem knappar, väljaren (64) och appens kugghjul (44) är 328 med 44 px
 * breda knappar. Väljaren hade `min-w-0` och gav efter till 30 px, en ikon klämd mot kugghjulet. Nu håller väljaren sin bredd (`shrink-0`) och knapparna smalnar till
 * 36 x 44 under 360 px. Höjden, träffytan uppåt och nedåt, är oförändrad.
 */
const VERKTYG = "inline-flex size-11 max-[359px]:w-9 shrink-0 cursor-pointer items-center justify-center rounded-base border border-transparent transition-colors duration-(--duration-fast) ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:size-8 [&_svg]:size-5.5 md:[&_svg]:size-3.5";
/** @param {boolean} aktiv */
const verktygsklass = (aktiv) => cx(VERKTYG, aktiv ? "text-accent md:border-accent/40 md:bg-accent-subtle" : "text-ink-muted hover:text-ink-secondary md:border-line md:bg-surface");

/** Högst så många appar står i raden innan resten fälls ihop under "Fler" (#244: "Efter fyra fälls resten ihop"). */
export const APPRAD_SYNLIGA = 4;

/** Avståndet mellan knapparna i raden, `gap-1.5`. Mätningen räknar med det. */
const APPRAD_GAP = 6;

const APPKNAPP =
  "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-etikett font-medium md:min-h-8 md:px-3 md:text-meta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
/** @param {boolean} synlig */
const appknappKlass = (synlig) =>
  cx(APPKNAPP, synlig ? "border-accent/40 bg-accent-subtle text-ink" : "border-line bg-surface text-ink-muted line-through decoration-ink-muted/60");
const VISA_ALLA = "min-h-11 shrink-0 cursor-pointer whitespace-nowrap px-2 text-meta font-medium text-accent underline-offset-2 hover:underline md:min-h-8";

/**
 * Hur många appar som ryms i raden: så många som får plats, högst `APPRAD_SYNLIGA` och minst en, med Fler och Visa alla
 * inräknade när de ska synas. Ren, så att räkningen går att prova utan webbläsare.
 *
 * @param {{ bredd: number, appar: number[], fler: number, visaAlla: number }} m Bredder i px. `visaAlla` är 0 när inget är dolt.
 * @returns {number}
 */
export function appradRyms({ bredd, appar, fler, visaAlla }) {
  const n = appar.length;
  for (let k = Math.min(APPRAD_SYNLIGA, n); k >= 1; k -= 1) {
    const delar = [...appar.slice(0, k), ...(k < n ? [fler] : []), ...(visaAlla > 0 ? [visaAlla] : [])];
    const summa = delar.reduce((x, y) => x + y, 0) + APPRAD_GAP * (delar.length - 1);
    if (summa <= bredd) return k;
  }
  return 1;
}

/**
 * Appraden under verktygsraden (0.54.0, cllp/ops-framework#244 beslut B och C).
 *
 * ⛔ EN KNAPP PER APP, OCH TRYCKET VÄXLAR. Allt är synligt från början. En dold app står kvar i raden, överstruken, så att
 * den går att få tillbaka med samma tryck och så att en tom dag aldrig kan läsas som "inga händelser" när den egentligen
 * betyder "Ekonomi är dold" (punkt 5).
 *
 * ⛔ RADEN FINNS BARA MED MINST TVÅ APPAR. Med en enda finns inget att välja mellan.
 *
 * ⛔ SÅ MÅNGA SOM RYMS, HÖGST FYRA, RESTEN UNDER "FLER (n)", med en prick när något bland dem är dolt. Första versionen hade fyra fasta
 * och en rad som rullade i sidled: på 390 px klipptes den fjärde knappen och Fler hamnade utanför skärmen, så de dolda
 * apparna gick inte att nå och ingenting visade att raden rullade (`check-skalyta` avsnitt 38). Nu mäts knapparnas bredd i
 * en osynlig kopia av raden och jämförs med radens bredd, och raden rullar aldrig.
 *
 * @param {object} props
 * @param {{ id: string, namn: string }[]} props.appar
 * @param {ReadonlySet<string>} props.dolda
 * @param {(id: string) => void} props.onVaxla
 * @param {() => void} props.onVisaAlla
 * @param {string} props.locale
 */
function Apprad({ appar, dolda, onVaxla, onVisaAlla, locale }) {
  const o = useKalenderord(locale);
  const radRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const matRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [ryms, setRyms] = useState(Math.min(APPRAD_SYNLIGA, appar.length));
  const [visaPlats, setVisaPlats] = useState(true);
  const harDolda = dolda.size > 0;
  // ⛔ "FLER"-RUTAN RÄKNAR BOTTENRADEN SOM EN KANT (0.329.0, cllp/lifehub.app#1366, punkt 2). Se `useMenyKant`.
  const flerKant = useMenyKant();
  useLayoutEffect(() => {
    const rad = radRef.current;
    const mat = matRef.current;
    if (!rad || !mat) return undefined;
    const rakna = () => {
      const bredd = rad.clientWidth;
      // ⛔ jsdom har ingen layout och svarar 0 överallt. Då står förvalet kvar i stället för att raden krymper till en.
      if (bredd <= 0) return;
      const w = (/** @type {Element | null} */ x) => (x ? x.getBoundingClientRect().width : 0);
      const bredder = [...mat.querySelectorAll("[data-mat-app]")].map(w);
      /*
       * ⛔ RÄKNAS UTAN "VISA ALLA", SÅ ATT RADEN INTE BYTER INNEHÅLL NÄR NÅGON DÖLJER EN APP. Första mätningen tog med den,
       * och på 390 px flyttade trycket på Ekonomi in Ekonomi under Fler: knappen man just tryckt på försvann ur raden.
       * Visa alla står i raden bara när allt får plats även med den, annars överst under Fler.
       */
      const k = appradRyms({ bredd, appar: bredder, fler: w(mat.querySelector("[data-mat-fler]")), visaAlla: 0 });
      setRyms(k);
      const allt = bredder.reduce((x, y) => x + y, 0) + w(mat.querySelector("[data-mat-visa]")) + APPRAD_GAP * bredder.length;
      setVisaPlats(k === bredder.length && allt <= bredd);
    };
    rakna();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(rakna);
    ro.observe(rad);
    return () => ro.disconnect();
  }, [appar]);

  const forsta = appar.slice(0, ryms);
  const resten = appar.slice(ryms);
  const doldaIResten = resten.filter((a) => dolda.has(a.id)).length;
  /** @param {{ id: string, namn: string }} a */
  const knapp = (a) => (
    <button key={a.id} type="button" data-app={a.id} aria-pressed={!dolda.has(a.id)} onClick={() => onVaxla(a.id)} className={appknappKlass(!dolda.has(a.id))}>
      {a.namn}
    </button>
  );
  return (
    <div ref={radRef} role="group" aria-label={o.verktyg} data-kalender-appar="" className="relative mb-2 flex shrink-0 items-center gap-1.5 overflow-hidden">
      {/* Den osynliga kopian som mäts: alla appar, Fler i sin längsta form och Visa alla. Den tar ingen plats och läses inte upp. */}
      <div ref={matRef} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 flex gap-1.5">
        {appar.map((a) => (
          <span key={a.id} data-mat-app="" className={appknappKlass(true)}>
            {a.namn}
          </span>
        ))}
        <span data-mat-fler="" className={appknappKlass(true)}>
          <span className="size-1.5 rounded-full" />
          {o.fler} ({appar.length})
          <ChevronNedIkon size={14} />
        </span>
        <span data-mat-visa="" className={VISA_ALLA}>
          {o.visaAlla}
        </span>
      </div>
      {forsta.map(knapp)}
      {resten.length > 0 ? (
        <Popover.Root open={flerKant.oppen} onOpenChange={flerKant.onOpenChange}>
          <Popover.Trigger
            data-appar-fler=""
            aria-label={doldaIResten > 0 ? o.flerVerktygDolda.replace("{n}", String(doldaIResten)) : o.flerVerktyg}
            className={appknappKlass(true)}
          >
            {/* ⛔ PRICKEN SÄGER ATT NÅGOT HÄR ÄR DOLT. Texten hålls lika lång i båda lägena, så att raden inte tappar en app
                när någon döljs bland de undangömda; skärmläsaren får antalet dolda i namnet. */}
            {doldaIResten > 0 ? <span aria-hidden="true" data-fler-dold="" className="size-1.5 rounded-full bg-ink-muted" /> : null}
            {o.fler} ({resten.length})
            <ChevronNedIkon size={14} />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="start" sideOffset={6} aria-label={o.flerVerktyg} {...flerKant.innehall} className={cx("z-(--z-dropdown) w-56 max-w-[calc(100vw-1rem)] overflow-y-auto p-1", MENY_HOJD_KLASS, radBehallare())}>
              {harDolda ? (
                <button type="button" data-appar-visa-alla="" onClick={onVisaAlla} className={radKlass({ accentFarg: true })}>
                  {o.visaAlla}
                </button>
              ) : null}
              {resten.map((a) => (
                <ValRad key={a.id} chosen={!dolda.has(a.id)} onClick={() => onVaxla(a.id)}>
                  {a.namn}
                </ValRad>
              ))}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      ) : null}
      {harDolda && resten.length === 0 && visaPlats ? (
        <button type="button" data-appar-visa-alla="" onClick={onVisaAlla} className={VISA_ALLA}>
          {o.visaAlla}
        </button>
      ) : null}
    </div>
  );
}

/**
 * @typedef {object} KalenderVal
 * @property {string} id
 * @property {string} namn
 * @property {1|2|3|4|5|6|string} farg En kulör (`kulor:<grader>`, 0.238.0) eller en äldre ton.
 * @property {boolean} [grupp] Gruppens kalender (annars en av mina).
 * @property {boolean} [forvald] Den som en post utan `kalender` hör till.
 * @property {string} [sektion] (0.134.0) Rubriken kalendern står under i listan Kalendrar, till exempel "Från Mitt konto" eller "Ärenden". Saknas den står en gruppkalender under "Gruppens" och
 *   en annan under "Mina" (0.325.0; förut "Gruppens kalendrar" och "Mina kalendrar", som appen fortfarande kan skicka och som hamnar i samma sektion). Ramverket känner inga sektioner: appen skickar namnet.
 * @property {string} [marke] (0.134.0) En rad text under namnet i listan, appens ord, till exempel "Apple, skrivskyddad". Dekor för den som ser, men läses upp med raden.
 * @property {boolean} [avFranStart] (0.134.0) Kalendern är AV tills personen slår på den (Ärenden). Personens eget val vinner alltid, och ett val som en gång gjorts ligger kvar.
 */

/**
 * Verktygsraden över rutnätet (SS `CalendarViewToolbar.jsx`): Kalendrar, tillgänglighet, veckonummer, typ och status, sök, "+".
 *
 * ⛔ HÖGERSTÄLLD, SOM I SS (`ml-auto`). Rubriken och gruppen står i appens huvud ovanför, och raden är verktyg, inte en
 * rubrik.
 *
 * ⛔ EN KONTROLL FINNS BARA NÄR DEN GÖR NÅGOT. Utan `kalendrar` ingen kalenderväljare, utan typer och statusord inget
 * filter, utan `onSkapa` inget plus, utan `tillganglighet` ingen sådan knapp (punkt 5). Veckonummer och sök kräver ingenting av appen och finns alltid.
 *
 * @param {object} props
 * @param {KalenderVal[] | undefined} props.kalendrar
 * @param {ReturnType<typeof useKalenderSynlighet>} props.syn Vilka kalendrar som syns och hur (0.134.0). Ersätter `valdaKalendrar` ("visa bara").
 * @param {"en" | undefined} props.sprak (0.151.0) Engelska när kalenderns `locale` är engelsk; annars språket ur `OpsSprakProvider`. Listan Kalendrar följer det.
 * @param {ReadonlyArray<{ namn: string, tomText?: string }> | undefined} props.kalendersektioner
 * @param {(() => void) | undefined} props.onHanteraKalendrar
 * @param {(() => void) | undefined} [props.onVisaAret] (cllp/lifehub.app#874) Visa året i helskärm. Utan den ingen knapp.
 * @param {import("react").Ref<HTMLButtonElement>} [props.arKnapp] Knappen, så att fokus kan läggas tillbaka på den när året stängs.
 * @param {boolean} props.veckonummer
 * @param {() => void} props.onVeckonummer
 * @param {{ id: string, namn: string }[]} props.typer
 * @param {Record<string, string>} props.statusWords
 * @param {string} props.typ
 * @param {(t: string) => void} props.onTyp
 * @param {string} props.status
 * @param {(s: string) => void} props.onStatus
 * @param {boolean} props.sokOppen
 * @param {(() => void) | undefined} props.onSok Utan den ingen sökknapp (`utanVerktyg`).
 * @param {boolean} props.kompakt På telefon ligger allt utom väljaren och `verktygsradSlut` i väljarens lista (`kompaktRad`).
 * @param {import("react").Ref<HTMLButtonElement>} props.valjarKnapp Kalenderväljarens knapp, dit fokus går när en dold knapp inte kan ta det.
 * @param {import("react").ReactNode} [props.verktygsradSlut] Appens sista kontroll i verktygsraden.
 * @param {(() => void) | undefined} props.onSkapa
 * @param {{ pa: boolean, onByt: (pa: boolean) => void } | undefined} props.tillganglighet
 */
function Verktygsrad({ verktygsradSlut, kalendrar, syn, sprak: sprakProp, kalendersektioner, onHanteraKalendrar, onVisaAret, arKnapp, veckonummer, onVeckonummer, typer, statusWords, typ, onTyp, status, onStatus, sokOppen, onSok, onSkapa, tillganglighet, kompakt, valjarKnapp }) {
  // ⛔ 0.304.0 (cllp/lifehub.app#1111): RADEN PÅ PERSONENS SPRÅK. Här stod "Alla kalendrar", "Inga kalendrar", "N kalendrar" och
  // "Kalenderverktyg" på svenska fast `sprak` skickades in, och listan under knappen var redan på engelska. Kalenderns `locale` går
  // först (`sprak` "en"), annars språket ur `OpsSprakProvider`, som listan Kalendrar.
  const kontextSprak = useOpsSprak();
  const sprak = sprakProp ?? kontextSprak;
  const o = forvalda(ORD_KALENDERVERKTYG, sprak ?? "");
  const statusar = Object.entries(statusWords);
  const harFilter = typer.length > 0 || statusar.length > 0;
  const synliga = (kalendrar || []).filter((k) => syn.arSynlig(k.id));
  // ⛔ "ALLA KALENDRAR" BETYDER ATT ALLT ÄR SOM DET VAR FRÅN START. En kalender personen slagit av, eller en som är av från start och slagits på, gör
  // att knappen säger vad som syns i stället: namnet om en, annars antalet. Ingen synlig alls heter "Inga kalendrar" och inte "Alla".
  const etikett = syn.arForval ? o.allaKalendrar : synliga.length === 0 ? o.ingaKalendrar : synliga.length === 1 ? synliga[0].namn : `${synliga.length} ${o.kalendrarAntal}`;
  const filtrerat = typ !== "alla" || status !== "alla";
  // ⛔ RULLGARDINERNA RÄKNAR BOTTENRADEN SOM EN KANT (0.329.0, cllp/lifehub.app#1366, punkt 2). Se `useMenyKant`.
  const kalenderKant = useMenyKant();
  const filterKant = useMenyKant();
  // ⛔ DOLD MED CSS OCH INTE BORT UR TRÄDET, som resten av raden: brytpunkten är densamma (768 px), och raden är från den som förut.
  // ⛔ RADEN ÖPPNAR NÅGOT ANNAT, OCH FOKUS HÖR HEMMA DÄR: listan lägger annars tillbaka det på väljaren, och sökfältet förlorade tangentbordet i samma stund som det öppnades.
  const vidare = useRef(false);
  /** @param {() => void} gor */
  const ga = (gor) => {
    vidare.current = true;
    kalenderKant.onOpenChange(false);
    gor();
  };
  const iListan = kompakt ? "max-md:hidden" : "";
  const typOchStatus = (
    <>
      {typer.length > 0 ? (
        <div className="flex flex-col">
          <p className={radRubrikKlass}>{o.typ}</p>
          <ValRad chosen={typ === "alla"} onClick={() => onTyp("alla")}>
            {o.allaTyper}
          </ValRad>
          {typer.map((t) => (
            <ValRad key={t.id} chosen={typ === t.id} onClick={() => onTyp(t.id)}>
              {t.namn}
            </ValRad>
          ))}
        </div>
      ) : null}
      {statusar.length > 0 ? (
        <div className={cx("flex flex-col", typer.length > 0 && "mt-2 pt-2")}>
          <p className={radRubrikKlass}>{o.status}</p>
          <ValRad chosen={status === "alla"} onClick={() => onStatus("alla")}>
            {o.allaStatusar}
          </ValRad>
          {statusar.map(([k, ord]) => (
            <ValRad key={k} chosen={status === k} onClick={() => onStatus(k)}>
              {ord}
            </ValRad>
          ))}
        </div>
      ) : null}
    </>
  );

  return (
    <div role="toolbar" aria-label={o.verktyg} data-kalender-verktyg="" className="flex shrink-0 items-center gap-1.5 pb-2 max-md:gap-0 md:justify-end">
      {kalendrar ? (
        <Popover.Root open={kalenderKant.oppen} onOpenChange={kalenderKant.onOpenChange}>
          <Popover.Trigger
            ref={valjarKnapp}
            aria-label={`${o.kalendrar}: ${etikett}${kompakt && filtrerat ? `, ${o.filtrerat}` : ""}`}
            data-kalenderval=""
            className={cx(
              // ⛔ Under 768 px SS-appens piller till höger (rundat helt, text och ikon), från 768 SS webb.
              "inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 border px-2 text-meta font-medium text-ink md:min-h-8 md:rounded-base",
              "max-md:order-last max-md:ml-auto max-md:shrink-0 max-md:rounded-full max-md:px-3.5 max-md:text-etikett",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              !syn.arForval ? "border-accent/40 bg-accent-subtle" : "border-line-strong bg-raised hover:border-ink-muted md:border-line md:bg-surface md:hover:border-line-strong",
            )}
          >
            <span aria-hidden="true" className="flex text-ink-muted">
              <KalenderIkon size={16} />
            </span>
            {/* CP #1313: på telefon fick etiketten 31 av 90 px. Visa ikonen och behåll hela namnet i aria-label. */}
            {/* (#1856) Med `kompakt` är raden tom på annat, och ordet står. Ett filter i listan syns på knappen, annars ser en filtrerad kalender ut som en utan poster. */}
            <span className={kompakt ? "max-w-40 truncate" : "max-md:sr-only md:max-w-40 md:truncate"}>{etikett}</span>
            {kompakt && filtrerat ? <span data-kalenderval-filtrerat="" className="text-accent md:hidden">{o.filtrerat}</span> : null}
            <ChevronNedIkon size={14} />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="end" sideOffset={6} aria-label={o.kalendrar} {...kalenderKant.innehall} onCloseAutoFocus={(e) => { if (vidare.current) e.preventDefault(); vidare.current = false; }} className={cx("z-(--z-dropdown) w-80 max-w-[calc(100vw-1rem)] overflow-y-auto px-1 pt-2 pb-1", MENY_HOJD_KLASS, radBehallare())}>
              {/* ⛔ LISTAN ÄR EN KOMPONENT (0.134.0, cllp/lifehub.app#402): en rad per kalender med en ruta, sektioner som appen namnger, och visningen i radens meny (0.325.0, #1342).
                  Till 0.133.0 stod här "visa bara"-rader, och 0.84.0:s regel om att en rubrik bara ritas med något under bor nu i `OpsKalenderLista`.
                  ⛔ GRUPPEN ÄR KALENDERN (0.120.0, cllp/lifehub.app#367): händelser utan kalenderId hör till gruppen och ingen rad styr dem (`filtreraPoster`). */}
              <OpsKalenderLista
                kalendrar={kalendrar}
                syn={syn}
                sprak={sprak}
                sektioner={kalendersektioner}
                efter={
                  /* ⛔ 0.37.0 (#179 F2): "Hantera kalendrar" ÖPPNAR `OpsKalendrar`. Utan `onHanteraKalendrar` ritas ingen rad alls: en kontroll finns bara när den
                     gör något, och en app som inte låter någon hantera kalendrar här har inget löfte att ge. */
                  /* ⛔ INGET STRECK OVANFÖR (0.325.0, interaktionsdesign avsnitt 8): luften och accentfärgen skiljer länken från listan. */
                  onHanteraKalendrar ? (
                    <div className="mt-2">
                      <Popover.Close asChild>
                        <button type="button" data-hantera-kalendrar="" onClick={onHanteraKalendrar} className={radKlass({ accentFarg: true })}>
                          {o.hantera}
                        </button>
                      </Popover.Close>
                    </div>
                  ) : null
                }
              />
              {kompakt ? (
                <div data-kalenderval-verktyg="" className="mt-2 flex flex-col pt-2 md:hidden">
                  {onSok ? (
                    <ValRad chosen={sokOppen} onClick={() => ga(onSok)} ikon={<span className="flex text-ink-muted"><SokIkon size={16} /></span>}>
                      {o.sok}
                    </ValRad>
                  ) : null}
                  {tillganglighet ? (
                    <ValRad chosen={tillganglighet.pa} onClick={() => tillganglighet.onByt(!tillganglighet.pa)} ikon={<span className="flex text-ink-muted"><TillganglighetIkon size={16} /></span>}>
                      {o.tillganglighet}
                    </ValRad>
                  ) : null}
                  {onVisaAret ? (
                    <button type="button" onClick={() => ga(onVisaAret)} className={radKlass({ py: 1.5 })}>
                      <span aria-hidden="true" className="flex shrink-0 text-ink-muted"><ArsvyIkon size={16} /></span>
                      {o.visaAret}
                    </button>
                  ) : null}
                  {harFilter ? <div className="mt-2 flex flex-col pt-2">{typOchStatus}</div> : null}
                </div>
              ) : null}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      ) : null}

      {/* ⛔ TILLGÄNGLIGHET (0.61.0, #259). Under 768 px först i raden, som SS-appen (`calendar.js:1015`, före sök); från 768
          efter kalenderväljaren, som SS webb (`CalendarViewToolbar.jsx:203-229`, källfiltret först). Aktiv: fara-tonad yta och
          ikonen i fara-färg (SS-appen `colors.danger` med 20 procent, SS webb `--color-action-remove` med 14). */}
      {tillganglighet ? (
        <button
          type="button"
          data-verktyg-tillganglighet=""
          aria-pressed={tillganglighet.pa}
          aria-label={o.tillganglighet}
          onClick={() => tillganglighet.onByt(!tillganglighet.pa)}
          className={cx(VERKTYG, "max-md:order-first", iListan, tillganglighet.pa ? "bg-danger/20 text-danger md:border-danger md:bg-danger/14" : "text-ink-muted hover:text-ink-secondary md:border-line md:bg-surface")}
        >
          <TillganglighetIkon size={14} />
        </button>
      ) : null}

      {onVisaAret ? (
        <button ref={arKnapp} type="button" aria-label={o.visaAret} title={o.visaAret} data-kalender-arsvy="" onClick={onVisaAret} className={cx(verktygsklass(false), iListan)}>
          <ArsvyIkon size={14} />
        </button>
      ) : null}

      <button type="button" aria-pressed={veckonummer} aria-label={o.veckonummer} onClick={onVeckonummer} className={cx(verktygsklass(veckonummer), iListan)}>
        <VeckonummerIkon size={14} />
      </button>

      {harFilter ? (
        <Popover.Root open={filterKant.oppen} onOpenChange={filterKant.onOpenChange}>
          <Popover.Trigger aria-label={filtrerat ? `${o.typOchStatus}, ${o.filtrerat}` : o.typOchStatus} aria-pressed={filtrerat} className={cx(verktygsklass(filtrerat), iListan)}>
            <ReglageIkon size={14} />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="end" sideOffset={6} aria-label={o.typOchStatus} {...filterKant.innehall} className={cx("z-(--z-dropdown) w-56 max-w-[calc(100vw-1rem)] overflow-y-auto p-1", MENY_HOJD_KLASS, radBehallare())}>
              {typOchStatus}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      ) : null}

      {onSok ? (
        <button type="button" aria-expanded={sokOppen} aria-label={o.sok} onClick={onSok} className={cx(verktygsklass(sokOppen), "max-md:order-first", iListan)}>
          <SokIkon size={14} />
        </button>
      ) : null}

      {onSkapa ? (
        // ⛔ Inget "+" i raden under 768 px, som SS-appen: där finns skalets plus i bottenraden och dagpanelens Skapa.
        <button type="button" aria-label={o.skapa} onClick={onSkapa} className={cx(VERKTYG, "text-accent hover:bg-accent-faint max-md:hidden md:border-line md:bg-surface")}>
          <PlusIkon size={16} />
        </button>
      ) : null}
      {verktygsradSlut ? <span data-kalender-verktyg-slut="" className="inline-flex items-center gap-1 max-md:order-last">{verktygsradSlut}</span> : null}
    </div>
  );
}

/** Verktygsradens ord på svenska och engelska (0.304.0, cllp/lifehub.app#1111). Följer `sprak` som listan Kalendrar. */
export const ORD_KALENDERVERKTYG = {
  verktyg: { sv: "Kalenderverktyg", en: "Calendar tools" },
  kalendrar: { sv: "Kalendrar", en: "Calendars" },
  allaKalendrar: { sv: "Alla kalendrar", en: "All calendars" },
  ingaKalendrar: { sv: "Inga kalendrar", en: "No calendars" },
  kalendrarAntal: { sv: "kalendrar", en: "calendars" },
  hantera: { sv: "Hantera kalendrar", en: "Manage calendars" },
  tillganglighet: { sv: "Tillgänglighet", en: "Availability" },
  visaAret: { sv: "Visa året", en: "Show the year" },
  veckonummer: { sv: "Veckonummer", en: "Week numbers" },
  typOchStatus: { sv: "Typ och status", en: "Type and status" },
  filtrerat: { sv: "filtrerat", en: "filtered" },
  typ: { sv: "Typ", en: "Type" },
  allaTyper: { sv: "Alla typer", en: "All types" },
  status: { sv: "Status", en: "Status" },
  allaStatusar: { sv: "Alla statusar", en: "All statuses" },
  sok: { sv: "Sök i kalendern", en: "Search the calendar" },
  skapa: { sv: "Skapa", en: "Create" },
};

/** Höjden på ett band och luften mellan två filer, i px (SS `SPAN_CHIP_PX = 24` och `gap-0.5`). */
const BANDHOJD = 20;
const BANDLUFT = 2;

/**
 * Höjden i px som en dagsruta reserverar under siffran för sina `filer` band-filer, 0 för en ruta utan band (0.106.0).
 * @param {number} filer @returns {number}
 */
function bandplats(filer) {
  return filer > 0 ? filer * BANDHOJD + (filer - 1) * BANDLUFT + 4 : 0;
}

/**
 * Hur långt in från rutans kant ett bands rundade ände börjar, i px: rutans kant (1) och dess luft (`sm:p-2`, 8), alltså samma
 * kant som pillren inne i rutan. En ände som fortsätter i nästa eller förra veckan står 1 px in, precis innanför rutans kant.
 *
 * ⛔ ETT BAND LIGGER INNANFÖR RUTAN, INTE ÖVER DESS KANT (0.106.0, CP 2026-10-14: "Test går ut över rutans högra kant"). Bandet ritas
 * som ett överlägg över hela veckoraden och fyllde förut kolumnens hela bredd: ett band på en enda dag täckte rutans kant på båda
 * sidor och såg ut att rinna ut ur rutan, där pillren på dagarna bredvid står 9 px in.
 */
const BANDKANT_AVSLUT = 9;
const BANDKANT_FORTSATTER = 1;

/**
 * Banden över en veckorad: flerdagsposter och heldag (SS `MonthGrid.jsx:186-294`).
 *
 * ⛔ DEKOR FÖR DEN SOM SER, OCH `pointer-events-none`. Posten räknas i varje dagsrutas knappnamn och står i dagpanelen,
 * så bandet är inte den enda vägen till den. Ett tryck på bandet går igenom till rutan under, alltså väljer det dagen
 * man tryckte på.
 *
 * ⛔ TITELN STÅR I VARJE VECKA, inte bara den första (SS #2730 S7): en semester som börjar i förra veckan ska gå att
 * läsa i den här utan att rulla upp.
 *
 * @param {{ bitar: import("../lib/calendar.js").Bandbit[], veckonummer: boolean }} props
 */
function Band({ bitar, veckonummer }) {
  if (bitar.length === 0) return null;
  return (
    <div
      aria-hidden="true"
      data-band=""
      className={cx("pointer-events-none absolute inset-x-0 z-20 hidden sm:grid gap-1 sm:gap-1.5", veckonummer ? "grid-cols-[2rem_repeat(7,minmax(0,1fr))]" : "grid-cols-7")}
      style={{ top: "var(--ops-bandtopp)" }}
    >
      {veckonummer ? <div /> : null}
      <div className="col-span-7 grid grid-cols-7 gap-x-1 sm:gap-x-1.5" style={{ rowGap: BANDLUFT, gridAutoRows: BANDHOJD }}>
        {bitar.map((b) => (
          <span
            key={`${b.entry.id}-${b.startCol}`}
            data-bandbit={b.entry.id}
            style={{ gridColumn: `${b.startCol + 1} / span ${b.colSpan}`, gridRow: b.fil + 1, marginLeft: b.borjar ? BANDKANT_AVSLUT : BANDKANT_FORTSATTER, marginRight: b.slutar ? BANDKANT_AVSLUT : BANDKANT_FORTSATTER, ...postklasser(b.entry).stil }}
            className={cx(
              "relative isolate flex min-w-0 items-center truncate bg-surface px-1.5 text-liten text-ink",
              b.borjar ? cx("rounded-l-md border-l-3", postklasser(b.entry).kant) : "", // streck-ok: Slagets färg där bandet börjar, information och inte en avdelare.
              b.slutar ? "rounded-r-md" : "",
            )}
          >
            {/* ⛔ BANDET HAR EN EGEN, OGENOMSKINLIG YTA (0.120.0, cllp/lifehub.app#367). Tonen (20 procent) låg direkt över rutan under, och
                en vald ruta är INVERTERAD (`ops-contrast-panel`): ljus text på mörk ruta i ljust tema, mörk text på ljus ruta i mörkt. Bandet
                ligger utanför rutan i trädet och ärvde sidans textfärg, alltså sidans text på den inverterade ytan: 1,13:1 i mörkt tema och
                1,18:1 i ljust (räknat ur tokens, mätt i en webbläsare i `check-skalyta` avsnitt 49). Nu är underlaget alltid sidans yta
                (`bg-surface`) med tonen ovanpå, och `text-ink` mäts mot en känd färg oavsett vad som ligger under. */}
            <span aria-hidden="true" data-bandton="" className={cx("pointer-events-none absolute inset-0 rounded-[inherit]", postklasser(b.entry).ton)} />
            <span className="relative truncate">{b.entry.title}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Avståndet mellan rutorna under 640 px, `gap-1`, och veckonumrets kolumn, `2rem` (`gridKlass`). */
const RUTNAT_GAP = 4;
const VECKOKOLUMN = 32;

/**
 * Rullytans marginal på var sida under 640 px, som CSS: lika stor som brickans överhäng i rutans högerkant.
 *
 * Överhänget är o = max(MINSTA, GRANS - c) (`OpsCalendarDagruta`), och rutbredden c = (R - 2p - G) / 7, där R är rullytans bredd,
 * p marginalen och G mellanrummen plus veckonumrets kolumn. Med p = o och o över minsta ger det p = (7 x GRANS + G - R) / 5.
 * Mätt i granskningen av PR 260 innan det härleddes: en fast marginal på 7 px klippte brickan 4,6 px vid 320 och 1,7 px vid 340
 * med veckonumren på, och redan vid 310 utan dem.
 * @param {boolean} veckonummer
 * @returns {string}
 */
export function kantluft(veckonummer) {
  const kolumner = 7;
  const g = (veckonummer ? kolumner : kolumner - 1) * RUTNAT_GAP + (veckonummer ? VECKOKOLUMN : 0);
  // ⛔ Gränsen följer siffrornas storlek som brickans (`BRICKA_GRANS_CSS`, cllp/lifehub.app#1350), så marginalen rymmer överhänget
  // också vid Mellan och Stor. Vid faktorn 1 är talen de förra.
  return `max(${BRICKA_MINSTA_OVERHANG}px, calc((${kolumner} * ${BRICKA_GRANS_CSS} + ${g}px - 100%) / ${kolumner - 2}))`;
}

/**
 * (0.257.0, cllp/lifehub.app#890) Veckolägets ord, på båda språken som årsvyns (`ORD_ARSVY_LAT`): kalendern väljer språk ur `locale`.
 * @type {Record<"vecka" | "forra" | "nasta" | "denna" | "till" | "tom", { sv: string, en: string }>}
 */
export const ORD_VECKA = {
  vecka: { sv: "Vecka", en: "Week" },
  forra: { sv: "Föregående vecka", en: "Previous week" },
  nasta: { sv: "Nästa vecka", en: "Next week" },
  denna: { sv: "Den här veckan", en: "This week" },
  till: { sv: "till", en: "to" },
  tom: { sv: "Inget den här veckan.", en: "Nothing this week." },
};

/**
 * Veckolägets rubrik: veckans nummer, dess första och sista dag, och knapparna bakåt, framåt och till veckan med idag (0.257.0, cllp/lifehub.app#890).
 *
 * ⛔ "DEN HÄR VECKAN" FINNS BARA NÄR MAN ÄR NÅGON ANNANSTANS. I veckan med idag gör knappen ingenting, och en knapp som inte gör något lär den som tryckt att inget gör något.
 * @param {{ veckodagar: string[], locale: string, arIdagsVecka: boolean, onForra: () => void, onNasta: () => void, onIdag: () => void }} props
 */
function Veckorubrik({ veckodagar, locale, arIdagsVecka, onForra, onNasta, onIdag }) {
  const sp = String(locale).toLowerCase().startsWith("en") ? "en" : "sv";
  const [a, m, d] = veckodagar[0].split("-").map(Number);
  const forsta = veckodagar[0];
  const sista = veckodagar[6];
  const nr = isoVecka(a, m - 1, d);
  const pil = "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-secondary hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  return (
    <div data-kalender-veckorubrik="" className="flex items-center gap-1 pb-1">
      <button type="button" aria-label={ORD_VECKA.forra[sp]} onClick={onForra} className={pil}>
        <ChevronVansterIkon size={18} />
      </button>
      <h3 className="m-0 flex min-w-0 flex-1 flex-col items-center text-center">
        <span className="text-titel text-ink font-display">{`${ORD_VECKA.vecka[sp]} ${nr}`}</span>
        <span className="text-meta text-ink-secondary">{`${dateText(forsta, locale)} ${ORD_VECKA.till[sp]} ${dateText(sista, locale)} ${sista.slice(0, 4)}`}</span>
      </h3>
      {arIdagsVecka ? null : (
        <button type="button" data-kalender-denna-vecka="" onClick={onIdag} className="min-h-11 shrink-0 cursor-pointer rounded-full px-3 text-meta font-medium text-accent hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {ORD_VECKA.denna[sp]}
        </button>
      )}
      <button type="button" aria-label={ORD_VECKA.nasta[sp]} onClick={onNasta} className={pil}>
        <ChevronHogerIkon size={18} />
      </button>
    </div>
  );
}

/**
 * (cllp/lifehub.app#1473) Dagens ord i detaljläget på telefon: den smala raden bär datum, antal poster och en väg tillbaka till rutnätet.
 * @type {Record<"tillbaka" | "ingen" | "en" | "flera" | "dagar", { sv: string, en: string }>}
 */
const ORD_DAGLAGE = {
  tillbaka: { sv: "Tillbaka", en: "Back" },
  ingen: { sv: "Inga poster", en: "No entries" },
  en: { sv: "1 post", en: "1 entry" },
  flera: { sv: "{n} poster", en: "{n} entries" },
  dagar: { sv: "{n} dagar", en: "{n} days" },
};

/**
 * @param {object} props
 * @param {import("../lib/calendar.js").CalendarEntry[]} props.entries Daterade poster. Odaterat hör inte hemma här.
 * @param {string} props.ariaLabel ⛔ Krävs: ett rutnät med tal är osynligt för den som inte ser det.
 * @param {Record<string, string>} [props.statusWords] Appens ord per status, som i `OpsEventList`. Är de fler än noll
 *   finns statusfiltret i verktygsraden.
 *   ⛔ Ramverket äger färgerna och appen orden: bara appen vet vad `waiting` betyder hos just den.
 * @param {number} [props.monthsBack] Förval 12 sedan 0.36.0 (SS `monthsBefore = 12`). Till 0.35.0 stod här "Inte tolv:
 *   en bolagskalender har få poster bakåt". CP:s beställning i #179 är SS kalender, och SS visar ett år bakåt.
 * @param {number} [props.monthsForward] Förval 12 (SS `monthsToShow={12}`). Läs appens fönster med `kalenderfonster`
 *   med samma två tal, så att det som ritas och det som läses är samma sak.
 * @param {Date} [props.today] Bara för prov. Produktionen har en klocka.
 * @param {import("react").ReactNode} [props.emptyText] Vad som står när ingen post har datum.
 * @param {string} [props.locale] BCP-47, standard `sv-SE`. Styr månads- och veckodagsnamn, inget annat.
 *   ⛔ Rutnätet är måndagsbaserat oavsett språk. Se `weekdayNames` i `src/lib/calendar.js`.
 * @param {string} [props.tidszon] IANA-zon, förval `STANDARD_TIDSZON` (Europe/Stockholm). Avgör vilken dag som är idag.
 *   ⛔ En inställning och inte en konstant (#179): en kund i en annan zon ska inte kräva en ny version.
 * @param {KalenderVal[]} [props.kalendrar] Den aktiva gruppens kalendrar (`grupp: true`) och mina. Finns listan finns
 *   listan Kalendrar (0.134.0, cllp/lifehub.app#402): en rad per kalender med färgprick, namn, en `OpsSwitch` för om den syns och en utfällning för
 *   visningen Händelser, Ram eller Båda. En post utan `kalender` hör till den förvalda. ⛔ Till 0.133.0 betydde ett tryck "visa bara denna" och valet sparades
 *   inte; nu slår ett tryck AV kalendern (och på igen), och den som ville se en enda kalender slår av de andra.
 * @param {string} [props.kalenderMinne] (0.134.0) Vem och vilken grupp valet gäller, appens val (`${person}:${grupp}`). Valet (vilka kalendrar som syns och hur) sparas under
 *   `kalenderSynlighetNyckel(kalenderMinne)` i `lagring`, ändras i samma tryck och sparas efteråt: ingenting väntar på att det sparas, och ingenting hämtas om.
 *   ⛔ Ramverket känner inga id:n. Utan `kalenderMinne` gäller valet bara den här visningen.
 * @param {import("../lib/useKalenderSynlighet.js").Kalenderkonto} [props.kalenderKonto] (0.151.0, CP 2026-10-28: "Väljer jag ram i mobilen syns det inte på datorn") Kontot valen också bor på, så att de följer personen mellan enheterna.
 *   `createKalendervalskalla({ kalla, kalenderval }).konto(uid, gruppId)` är Firestore-vägen (reglerna: `kalendervalsregelfragment`). `lagring` är kvar som förhandscache: kalendern ritas direkt med det senast kända och byter
 *   till kontots värde när det kommer. ⛔ Ett val skrivs direkt och ett fel syns i listan, aldrig tyst. Utan `kalenderKonto` (en app utan Firebase) är allt som förut. Se `useKalenderSynlighet`.
 * @param {ReadonlyArray<{ namn: string, tomText?: string }>} [props.kalendersektioner] (0.134.0) Sektionernas ordning och vad som står i en sektion utan kalendrar ("Du har inga kalendrar från Mitt konto
 *   ännu."). Utan den: Gruppens (bara med rader) och Mina, sedan övriga i den ordning raderna kommer. En sektion utan rader och utan `tomText` ritas inte. ⛔ 0.325.0: "Gruppens kalendrar" och
 *   "Mina kalendrar" (och "Group calendars", "My calendars") binds till de två standardsektionerna och ritas som Gruppens och Mina; andra namn står som de är.
 * @param {(ids: string[]) => void} [props.onSynligaKalendrar] (0.134.0) Id:n på kalendrarna som syns, i listans ordning, en gång vid start och varje gång mängden ändras. För en vy
 *   som ska följa samma val (Idag) utan en egen lagring. En vy som inte är monterad samtidigt läser i stället samma minne med `useKalenderSynlighet({ minne, kalendrar })`.
 * @param {ReadonlyArray<{ id: string, namn: string, farg?: 1|2|3|4|5|6|string }>} [props.kopieraTill] (0.134.0) Kalendrarna personen får skapa i, för "Kopiera till…" i läspanelen för en
 *   extern händelse (`CalendarEntry.extern`). Appen skickar samma lista till `OpsHandelsePanel kopieraTill` för sina egna händelser.
 * @param {(arg: { handelse: import("./OpsHandelsePanel.jsx").HandelseVy, malKalenderId: string }) => void | Promise<void>} [props.onKopiera] (0.134.0) Anropas när personen valt en
 *   kalender. ⛔ Ramverket öppnar inget formulär: appen öppnar Ny händelse ifylld eller skapar kopian.
 * @param {import("../lib/radkallor.js").Radkallor} [props.radkallor] (0.145.0, cllp/ops-framework#446) Appens källor, en karta `{ [källa]: { etikett, atgarder?, dela? } }` (se `lib/radkallor.js`). En post vars `id` har formen
 *   `<källa>:<id>` med en källa i kartan blir tryckbar i dagpanelen och snabbtitten och öppnar `OpsRadPanel`: rubrik, dag och "Från <etikett>" överst, källans knappar och Dela längst ned. Utelämnad: skalets `radkallor`,
 *   och finns inte heller de beter sig varje post som förut. ⛔ En post med `handelseId` eller `extern` går aldrig hit: händelsen har sin panel och en extern post sin läspanel.
 * @param {{ id: string, namn: string, modulNamn?: string }[]} [props.typer] Typerna i typfiltret. Jämförs med postens `typ`.
 *   `modulNamn` (0.54.0) är modulens namn för ett bidrag (`modul:id`), och blir appens namn i appraden. Utan den står
 *   modulens id.
 * @param {(() => void)} [props.onHamtaIgen] Dra nedåt från början på telefon för att hämta färska poster.
 * @param {boolean} [props.hamtar] Hämtning pågår, ingen ny dragning startas.
 * @param {import("react").ReactNode} [props.verktygsradSlut] Appens sista kontroll i kalenderns verktygsrad.
 * @param {boolean} [props.kompaktRad] (cllp/lifehub.app#1856) Raden på telefon är bara kalenderväljaren, med sitt ord, och `verktygsradSlut`. Sök, tillgänglighet, året, typ och status ligger i väljarens lista, i den ordningen, och
 *   veckonummer i appens inställningar (`OpsVeckonummerVal`, som appen då måste visa). Från 768 px är raden som förut. Kräver `kalendrar`: utan väljaren finns ingen lista att lägga dem i, och raden är som förut.
 * @param {ReadonlyArray<"sok" | "skapa">} [props.utanVerktyg] (cllp/lifehub.app#1856) Verktyg appen redan har bredvid: raden ritar varken kalenderns sök eller plusset i raden, på någon bredd. Dagpanelens Skapa står kvar.
 * @param {(datum: string[]) => void} [props.onSkapa] "+" i verktygsraden och skapa-rutan i dagpanelen. Får de valda
 *   dagarna, eller idag när ingen är vald.
 * @param {() => void} [props.onHanteraKalendrar] Raden "Hantera kalendrar" längst ned i kalenderväljaren (0.37.0, #179 F2):
 *   appen visar `OpsKalendrar`. Utan den ritas ingen rad (till 0.36.0 en rad som sade att den kom i F2).
 * @param {{ datum: string, begaran?: string }} [props.visaDag] (cllp/lifehub.app#1792) En dag utifrån, för en länk till en händelse: dagen (`YYYY-MM-DD`) blir den enda valda, som efter ett tryck
 *   på den, dess månad rullas fram så att dagen syns och dagpanelen öppnas. ⛔ EN BEGÄRAN UTFÖRS EN GÅNG: `begaran` (förval `datum`) är dess namn, appen byter den när samma dag ska väljas igen (en ny
 *   navigering). Omritningar och nya `entries` väljer aldrig tillbaka det personen själv ändrat sedan dess. Är kalendern dold (skalets händelsepanel ligger över) rullas det när den syns. En dag utanför
 *   fönstret (`monthsBack`, `monthsForward`), eller ett värde som inte är ett datum, gör ingenting.
 * @param {(dayKey: string) => import("./OpsCalendarDagruta.jsx").Dagdekor | undefined} [props.dagdekor] (0.37.0, typad 0.61.0) Per dag
 *   en ton, en ram i lagrets färg och antalen för hörnbrickorna (`borta`, `lager`), som SS lager och tillgänglighet. Rutan ritar
 *   brickorna själv; appen avgör vad som returneras när `tillganglighet` är på.
 * @param {{ pa: boolean, onByt: (pa: boolean) => void }} [props.tillganglighet] (0.61.0, #259) Knappen för tillgänglighetsläget i
 *   verktygsraden (SS `UsersRound`). Ritas bara när propen finns.
 * @param {never} [props.lager] Borttagen i 0.134.0 (cllp/lifehub.app#402) och KASTAR om den skickas. Kalenderlagren finns inte längre: en kalender (också Ärenden) är en rad i `kalendrar`
 *   med `sektion`, `marke` och `avFranStart`, och valet sparas i `kalenderMinne`. Ett tyst ignorerande hade dolt en app som inte flyttat sina sparade val.
 * @param {(dayKeys: string[]) => import("react").ReactNode} [props.daglager] (0.37.0) Innehållet i dagpanelens egen lagerbubbla
 *   under posterna (SS-appen). `null` ritar ingen bubbla. Platsen för F6.
 * @param {(id: string) => void} [props.onOppnaHandelse] (0.40.0, #214) Vad ett tryck på en post med `handelseId` gör, i dagpanelen och snabbtitten. Utelämnad:
 *   skalets händelsepanel (`OpsAppShell` `handelsepanel`). ⛔ Finns varken propen eller ett skal med panel kastar kalendern för en post med `handelseId`.
 *   Kalenderns urval (valda dagar), månaden och filtret ligger kvar i kalendern, som skalet håller monterad men dold medan panelen visas: Tillbaka
 *   återställer dem.
 * @param {string} [props.filterMinne] (0.54.0, #244) Var personens dolda appar sparas, vanligen gruppens id: valet minns per
 *   grupp. ⛔ Ramverket känner inte gruppen, så appen säger vad som skiljer. Utelämnad: valet gäller bara den här visningen.
 * @param {{ getItem: (n: string) => string | null, setItem: (n: string, v: string) => void }} [props.lagring] Var
 *   veckonummervalet sparas, per enhet. Förval `window.localStorage` när den finns.
 * @param {(manader: { forsta: string, sista: string }) => void} [props.onSynligaManader] (0.74.0, #284) Vilka månader som syns,
 *   som `YYYY-MM`, när rullningen har stannat (`SYNLIGA_MANADER_VILA_MS`) och en gång vid start. Aldrig medan rullningen pågår, och
 *   bara när intervallet ändrats. För en app som hämtar data för det synliga fönstret, så att den inte läser kalenderns DOM.
 * @param {"manad" | "vecka"} [props.lage] (0.257.0, cllp/lifehub.app#890) Förval `"manad"`, den löpande månadsvyn. `"vecka"` ritar EN vecka ur samma rutnät (samma rutor, band, märken och
 *   dagpanel) med Föregående, Nästa och Den här veckan, och listar veckans dagar med poster i dagpanelen tills en dag väljs. ⛔ CP godkände 18 nov ett veckoläge i gästvyn med
 *   beslutet "Återanvänd ramverkets kalendervy. Bygg ingen ny." Därför ett läge här och ingen andra kalender: filter, sök, märken och panelen är desamma i båda, och ett fel som
 *   rättas i månaden är rättat i veckan. Ett annat värde kastar, eftersom en tyst månadsvy hade sett ut som att veckan fungerade.
 * @param {boolean} [props.navigeringVidSkroll] Telefonens navigering glider undan vid rullning i månadsvyn. Av som förval.
 * @param {boolean} [props.arsvy] (0.237.0, cllp/lifehub.app#874) En liten knapp "Visa året" i verktygsraden som fäller ut året i helskärm, ett band
 *   per kalender och dag för heldag och flera dagar. Ett tryck på en dag eller en månad stänger året och visar den här. ⛔ PÅ SOM FÖRVAL (CP 2026-11-17:
 *   "Den får vara på från början ... Ingen kommer att slå på den annars."). `arsvy={false}` tar bort knappen.
 */
export function OpsCalendar({
  entries = [],
  ariaLabel,
  statusWords = {},
  monthsBack = 12,
  monthsForward = 12,
  today,
  emptyText,
  locale: localeVal,
  tidszon = STANDARD_TIDSZON,
  kalendrar,
  kalenderMinne,
  kalenderKonto,
  kalendersektioner,
  onSynligaKalendrar,
  kopieraTill,
  onKopiera,
  radkallor,
  typer = [],
  onSkapa,
  onHanteraKalendrar,
  verktygsradSlut,
  kompaktRad = false,
  utanVerktyg = [],
  onHamtaIgen,
  hamtar = false,
  dagdekor,
  daglager,
  tillganglighet,
  lager: lagerlage,
  lagring,
  onOppnaHandelse,
  filterMinne,
  onSynligaManader,
  visaDag,
  arsvy = true,
  lage = "manad",
  navigeringVidSkroll = false,
}) {
  const sprakApp = useOpsSprak();
  const locale = localeVal === undefined ? lokalFor(sprakApp) : localeVal;
  const o = useKalenderord(locale);
  const sprakKalender = useKalenderSprak(locale);
  if (!ariaLabel) {
    throw new Error("OpsCalendar: ariaLabel krävs. Ett rutnät med tal är osynligt för den som inte ser det.");
  }
  // ⛔ `lager` KASTAR (0.134.0, cllp/lifehub.app#402), och ignoreras inte tyst. CP 2026-10-21: lagren försvinner helt ur kalendern, och Ärenden blir en rad i listan Kalendrar. En app som
  // fortfarande skickar `lager` har inte flyttat sina kalendrar och sina sparade val, och att tyst strunta i propen hade visat en kalender utan lager som om inget saknades (punkt 5).
  if (lagerlage !== undefined && lagerlage !== null) {
    throw new Error(
      "OpsCalendar: propen `lager` är borttagen i 0.134.0 (cllp/lifehub.app#402). Skicka kalendrarna, också Ärenden, som rader i `kalendrar` med `sektion`, `marke` och `avFranStart`, och `kalenderMinne` för valet (vilka som syns och hur: Händelser, Ram eller Båda). Sparade val flyttas av appen, se CHANGELOG 0.134.0.",
    );
  }
  if (lage !== "manad" && lage !== "vecka") throw new Error(`OpsCalendar: lage är "manad" eller "vecka", inte "${String(lage)}".`);
  const arVecka = lage === "vecka";
  const zon = useMemo(() => kontrolleraTidszon(tidszon), [tidszon]);
  const oppnaHandelse = useHandelseOppnare(onOppnaHandelse);
  if (!oppnaHandelse && entries.some((e) => e && e.handelseId)) {
    throw new Error(
      "OpsCalendar: poster har handelseId men det finns ingenting som öppnar en händelse. Skicka `handelsepanel` till OpsAppShell, eller `onOppnaHandelse` till kalendern. En post som ser tryckbar ut och inte gör något lär den som tryckt att inget i dagpanelen gör något.",
    );
  }

  // ⛔ EN EXTERN POST UTAN KÄLLRAD KASTAS (0.134.0). Läspanelen säger var händelsen hör hemma och att den inte ändras här, med appens ord. Utan `kalla` hade den visat en
  // händelse som ser ut att kunna ändras, och den som försöker lär sig att inget fungerar (punkt 5: en tyst nedsläppsväg ser ut som att allt gick bra).
  const utanKalla = entries.find((e) => e && e.extern && !(typeof e.extern.kalla === "string" && e.extern.kalla.trim()));
  if (utanKalla) {
    throw new Error(`OpsCalendar: posten "${utanKalla.id}" har extern men ingen extern.kalla. Källraden ("Från Apple, ändras i Apple") är appens ord och krävs: läspanelen ska säga var händelsen hör hemma.`);
  }

  // ⛔ ETT FÖRSLAG ÄR EN DAG (0.127.0, `CalendarEntry.preliminar`): en preliminär post med `endDate` eller `allDay` hade ritats som ett band, alltså som en händelse
  // som redan har ett spann. Det kastas hellre än rättas tyst (punkt 5).
  const brottPreliminar = preliminarFel(entries);
  if (brottPreliminar) {
    throw new Error(
      `OpsCalendar: posten "${brottPreliminar.id}" är preliminär (ett förslag på dag för en händelse utan datum) men har endDate eller allDay. Ett förslag är en dag: skicka en post per föreslagen dag och lämna spannet.`,
    );
  }

  const nu = today || new Date();
  const todayDayKey = idagI(zon, nu);
  const idagManad = todayDayKey.slice(0, 7);
  /*
   * ⛔ FLERA VALDA DAGAR, OCH DÄRFÖR EN LISTA OCH INTE ETT VÄRDE. CP 2026-09-22:
   * "jag kan markera flera". Ett enda `chosen` hade gjort varje nytt tryck till ett
   * byte i stället för ett tillägg, alltså exakt det man inte vill när man
   * jämför två dagar med varandra.
   *
   * ⛔ EN ARRAY OCH INTE ETT `Set`. React jämför med identitet, och ett `Set`
   * som muteras på plats ger samma referens tillbaka, alltså ingen omrendering.
   * Det felet ser ut som att knappen inte fungerar.
   */
  const [chosen, setValda] = useState(/** @type {string[]} */ ([]));
  // (0.257.0) Veckolägets vecka, som dess måndag. Startar i veckan med idag.
  const [veckaStart, setVeckaStart] = useState(() => veckansDagar(todayDayKey)[0]);
  const veckodagar = useMemo(() => veckansDagar(veckaStart), [veckaStart]);
  const idagsVecka = veckansDagar(todayDayKey)[0];
  /** Byter vecka och släpper urvalet, så att översikten följer med till den nya veckan. @param {string} mandag */
  const bytVecka = useCallback((/** @type {string} */ mandag) => {
    setVeckaStart(mandag);
    setValda([]);
  }, []);
  const [typ, setTyp] = useState("alla");
  const [status, setStatus] = useState("alla");
  const [sokOppen, setSokOppen] = useState(false);
  const [fraga, setFraga] = useState("");
  const [titt, setTitt] = useState(/** @type {string | null} */ (null));
  // Läspanelens post, som id: öppen post slås upp i `entries` varje gång, så att en `kopierad` appen skickar efter en kopia syns utan att panelen stängs. Försvinner posten stängs panelen.
  const [externId, setExternId] = useState(/** @type {string | null} */ (null));
  const externPost = useMemo(() => (externId ? entries.find((e) => e && e.id === externId && e.extern) ?? null : null), [externId, entries]);
  // ⛔ 0.147.0 (#451): EN PANEL ÖPPNAS AV ETT TRYCK OCH AV INGET ANNAT. Försvinner posten stängs panelen OCH id:t glöms, annars öppnas panelen av sig själv när posten
  // kommer tillbaka (en avbockad post som dyker upp igen under Avklarat). Samma form för läspanelen här och för radpanelen nedan.
  useEffect(() => {
    if (externId !== null && externPost === null) setExternId(null);
  }, [externId, externPost]);
  // ⛔ 0.145.0 (#446): EN RAD MED EN KÄLLA I MANIFESTET har ingen riktig händelse bakom sig heller, och öppnas på samma sätt: som id, uppslagen i `entries` varje gång, så att panelen stängs om posten försvinner.
  const radkallorK = useRadkallor(radkallor, "OpsCalendar");
  const [radId, setRadId] = useState(/** @type {string | null} */ (null));
  const radPost = useMemo(() => (radId ? entries.find((e) => e && e.id === radId && !e.handelseId && !e.extern && kallaForRad(radkallorK, e.id)) ?? null : null), [radId, entries, radkallorK]);
  useEffect(() => {
    if (radId !== null && radPost === null) setRadId(null);
  }, [radId, radPost]);
  const lasbara = useMemo(() => new Set(entries.filter((e) => e && !e.handelseId && (e.extern || kallaForRad(radkallorK, e.id))).map((e) => e.id)), [entries, radkallorK]);
  // ⛔ OCH EN EXTERN POST MED EN KÄLLA I MANIFESTET får knappraden i sin läspanel (Dela på alla rader, "Öppna i Apple"): läspanelen är oförändrad i övrigt, och en extern post utan källa har ingen rad.
  const externKnapprad = useMemo(() => {
    const k = externPost ? kallaForRad(radkallorK, externPost.id) : null;
    return externPost && k ? losKnapprad(k.manifest, externPost, "OpsCalendar") : undefined;
  }, [externPost, radkallorK]);
  const oppnaExtern = useCallback((/** @type {import("../lib/calendar.js").CalendarEntry} */ e) => {
    setTitt(null);
    if (e.extern) setExternId(e.id);
    else setRadId(e.id);
  }, []);
  /** Långtryckets poster för en post i dagpanelen (lifehub.app#1340), samma väg som Idags rader (`radPoster`). @param {import("../lib/calendar.js").CalendarEntry} e @param {((id: string) => void) | null} [handelse] @param {(e: import("../lib/calendar.js").CalendarEntry) => void} [extern] */
  const langtryckForPost = (e, handelse = oppnaHandelse, extern = oppnaExtern) => {
    const handelseId = e.handelseId;
    const oppna = handelseId ? (handelse ? () => handelse(handelseId) : null) : lasbara.has(e.id) ? () => extern(e) : null;
    const k = handelseId ? null : kallaForRad(radkallorK, e.id);
    return radPoster({
      oppna,
      losta: k ? losKnapprad(k.manifest, e, "OpsCalendar") : null,
      // En länk går samma väg som i läspanelens knapprad: en vanlig adress.
      ga: (href, nyFlik) => {
        if (nyFlik) window.open(href, "_blank", "noopener");
        else window.location.assign(href);
      },
      sprak: sprakKalender === "en" ? "en" : "sv",
    });
  };

  // ⛔ LÄSNINGEN KAN KASTA (SecurityError när webbläsaren blockerar lagring), och då ska kalendern ritas utan minne, inte falla (0.257.0, #890).
  const lagringen = lagring || webblasarlagring();

  /*
   * ══ ⛔ KALENDRARNA SOM EN LISTA, ETT MINNE (0.134.0, cllp/lifehub.app#402) ═══════════════════════════════════════════════
   *
   * `syn` är vilka kalendrar som syns och hur de visas, och det är det ENDA som avgör det. Ett tryck ändrar tillståndet i samma tryck och filtret
   * nedan läser det som redan är laddat (`entries`): ingenting hämtas om, och ingenting väntar på att valet sparas (se `useKalenderSynlighet`).
   * `onSynligaKalendrar` får id:n som syns, så att en annan vy (Idag) kan följa samma val utan en egen lagring.
   */
  const syn = useKalenderSynlighet({ minne: kalenderMinne, kalendrar, lagring: lagringen, konto: kalenderKonto, onSynliga: onSynligaKalendrar });
  const doldaKalendrar = useMemo(() => {
    const syns = new Set(syn.synliga);
    return (kalendrar || []).filter((k) => !syns.has(k.id)).map((k) => k.id);
  }, [kalendrar, syn.synliga]);
  const minnesnyckel = filterMinne ? appfilterNyckel(filterMinne) : "";
  const [doldaAppar, setDoldaAppar] = useState(() => {
    if (!minnesnyckel || !lagringen) return /** @type {string[]} */ ([]);
    try {
      return lasDoldaAppar(lagringen.getItem(minnesnyckel));
    } catch (fel) {
      rapporteraFel(fel, { yta: "OpsCalendar", steg: "läsa dolda appar" });
      return [];
    }
  });
  /*
   * ⛔ BYTER APPEN GRUPP LÄSES VALET OM. `filterMinne` är gruppens id, och samma monterade kalender visar en annan grupp
   * när personen byter. Utan omläsningen hade den förra gruppens dolda appar följt med.
   */
  const lastNyckel = useRef(minnesnyckel);
  useEffect(() => {
    if (lastNyckel.current === minnesnyckel) return;
    lastNyckel.current = minnesnyckel;
    try {
      setDoldaAppar(minnesnyckel && lagringen ? lasDoldaAppar(lagringen.getItem(minnesnyckel)) : []);
    } catch (fel) {
      rapporteraFel(fel, { yta: "OpsCalendar", steg: "läsa dolda appar" });
      setDoldaAppar([]);
    }
  }, [minnesnyckel, lagringen]);
  const sparaDolda = useCallback(
    (/** @type {string[]} */ nasta) => {
      setDoldaAppar(nasta);
      if (!minnesnyckel) return;
      try {
        lagringen?.setItem(minnesnyckel, JSON.stringify(nasta));
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsCalendar", steg: "spara dolda appar" });
      }
    },
    [lagringen, minnesnyckel],
  );
  const appar = useMemo(() => apparFor(typer, entries, sprakKalender), [typer, entries, sprakKalender]);
  const doldaSet = useMemo(() => new Set(doldaAppar), [doldaAppar]);
  /*
   * ⛔ TYPLISTAN VISAR BARA DE SYNLIGA APPARNAS TYPER (beslut B: App är nivån ovanför typ). Och en vald typ vars app döljs
   * släpps till "alla": annars hade filtret visat noll poster med en typ vald som inte längre syns i listan, och ingen
   * hade kunnat se varför.
   */
  const synligaTyper = useMemo(() => typer.filter((t) => !doldaSet.has(appForTyp(t.id))), [typer, doldaSet]);
  const vaxlaApp = useCallback(
    (/** @type {string} */ id) => {
      const dold = doldaSet.has(id);
      const nasta = dold ? doldaAppar.filter((x) => x !== id) : [...doldaAppar, id];
      if (!dold && typ !== "alla" && appForTyp(typ) === id) setTyp("alla");
      sparaDolda(nasta);
    },
    [doldaSet, doldaAppar, sparaDolda, typ],
  );

  const [veckonummer, vaxlaVeckonummer] = useVeckonummer(lagringen);

  /*
   * ⛔ FILTRET AVGÖR VAD SOM RITAS, INTE VAD SOM FINNS. `synliga` är det rutnätet, banden och dagpanelen ritar, och
   * snabbtitten visar resten märkt "Dold".
   */
  const forvaldId = useMemo(() => forvaldKalenderId(kalendrar), [kalendrar]);
  const minaId = useMemo(() => new Set((kalendrar || []).filter((k) => !k.grupp).map((k) => k.id)), [kalendrar]);
  const arMin = useCallback((/** @type {import("../lib/calendar.js").CalendarEntry} */ e) => !!e.kalender && minaId.has(e.kalender.id), [minaId]);
  const synligaPoster = useMemo(() => filtreraPoster(entries, { doldaKalendrar, forvaldId, typ, status, doldaAppar }), [entries, doldaKalendrar, forvaldId, typ, status, doldaAppar]);
  const synligaId = useMemo(() => new Set(synligaPoster.map((e) => e.id)), [synligaPoster]);
  const byKey = useMemo(() => perDay(synligaPoster), [synligaPoster]);

  /*
   * ══ ⛔ VISNING PER KALENDER: HÄNDELSER, RAM ELLER BÅDA (0.134.0) ══════════════════════════════════════════════════════
   *
   * Ram ritar dagens ram i kalenderns färg (`Dagdekor.ramar`, samma ram som lagren hade, 0.151.0: högst två, den ena inuti den andra) och inga märken. Båda ritar både och. Det ersätter lagret som
   * en SORTS KALENDER: ramen är ett val per kalender och inte en andra lista. ⛔ DAGPANELEN OCH SNABBTITTEN VISAR POSTERNA ÄVEN FÖR EN KALENDER SOM BARA
   * HAR RAM: ramen säger att något ligger på dagen, och ett tryck på dagen ska svara vad. Bara RUTNÄTET (märken, streck, band) hoppar över dem.
   * Posten räknas fortfarande i dagrutans namn ("12, 2 poster"), eftersom den finns.
   */
  const visningAv = useCallback(
    (/** @type {import("../lib/calendar.js").CalendarEntry} */ e) => {
      const id = e.kalender ? e.kalender.id : forvaldId;
      return (id && syn.visningar[id]) || "handelser";
    },
    [forvaldId, syn.visningar],
  );
  const rutPoster = useMemo(() => (Object.keys(syn.visningar).length === 0 ? synligaPoster : synligaPoster.filter((e) => visningAv(e) !== "ram")), [synligaPoster, syn.visningar, visningAv]);
  const rutaPerDag = useMemo(() => (rutPoster === synligaPoster ? byKey : perDay(rutPoster)), [rutPoster, synligaPoster, byKey]);
  /**
   * Dagens ramar (0.151.0): kalendrarna som har en post med Ram eller Båda den dagen. De två första i listans ordning ritas, den första ytterst (till 0.150.0 var det EN ram, den första kalenderns).
   * Resten (0.151.0, CP 2026-10-28) räknas ur SAMMA uppräkning: lagerbrickan visar "+N", knappnamnet säger det, och dagpanelen och snabbtitten listar kalendrarna med ram.
   * @type {Map<string, { dekor: { kalenderramar: Array<number>, ramarEfter: number }, alla: Array<{ id: string, namn: string, kulor: number }> }>}
   */
  const ramDagar = useMemo(() => {
    const ut = new Map();
    if (Object.keys(syn.visningar).length === 0) return ut;
    for (const [dag, alla] of kalenderRamarAlla(synligaPoster, { kalendrar, forvaldId, visningAv })) {
      const efter = Math.max(0, alla.length - MAX_KALENDERRAMAR);
      ut.set(dag, { dekor: { kalenderramar: alla.slice(0, MAX_KALENDERRAMAR).map((k) => k.kulor), ramarEfter: efter }, alla });
    }
    return ut;
  }, [synligaPoster, visningAv, kalendrar, forvaldId, syn.visningar]);
  /**
   * Kalendrarna med ram en dag, bara när några inte får plats: raden i dagpanelen och snabbtitten. ⛔ Inte när appen skickar en egen `dekor.ram` den dagen (kontrollgranskningen av PR 458, fynd 3):
   * då ritas inga av kalendrarnas ramar (appens vinner), och en rad som listar ramar som inte finns säger fel.
   * @param {string} dag
   */
  const ramarForDag = useCallback((/** @type {string} */ dag) => {
    const r = ramDagar.get(dag);
    if (!r || r.dekor.ramarEfter <= 0) return undefined;
    const app = dagdekor ? dagdekor(dag) : undefined;
    return app && app.ram ? undefined : r.alla;
  }, [ramDagar, dagdekor]);
  const allaPerDag = useMemo(() => perDay(entries), [entries]);
  const list = useMemo(() => months(franNyckel(todayDayKey), monthsBack, monthsForward), [todayDayKey, monthsBack, monthsForward]);
  const inlastaManader = useMemo(() => new Set(list.map(({ ar, month }) => `${ar}-${String(month + 1).padStart(2, "0")}`)), [list]);
  const sokning = fraga.trim();
  const traffDagar = useMemo(() => {
    if (!sokning) return null;
    /** @type {Set<string>} */
    const s = new Set();
    for (const [dag, poster] of byKey) if (poster.some((e) => traffar(e, sokning))) s.add(dag);
    return s;
  }, [byKey, sokning]);

  const rulleRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  /*
   * ⛔ ÅRSVYN I HELSKÄRM (cllp/lifehub.app#874, CP 2026-11-17: "fälla ut en årsvy i helskärm ... precis som man visar en karta eller pdf"). Samma `useHelskarm` som kartan och PDF-vyn:
   * webbläsarens helskärm där den finns, annars ett fast lager. Ytan finns alltid i trädet, eftersom helskärmen måste begäras på ett element som redan finns, i själva trycket.
   */
  const arRam = useRef(/** @type {HTMLDivElement | null} */ (null));
  // ⛔ LAGRET PÅ iPHONE (lifehub.app#1337, CP 2026-12-15: "Den stänger när man försöker scrolla"). Webbläsarens helskärm stängs av ett svep
  // nedåt på iPhone och iPad, och årsvyn rullas just så. Kartan valde lagret av samma skäl (`undvikSvep`, se `useHelskarm`).
  // ⛔ (cllp/lifehub.app#1502) DAGRUTAN. `arDag` är dagen vars ruta är öppen. `arDold` är sant medan kalendern ligger dold (skalets händelsepanel): då ritas
  // ingen ruta, och lagret rör varken Escape eller rullningen. `aterDag` är rutan som ska tillbaka när man kommer tillbaka från händelsen.
  const [arDag, setArDag] = useState(/** @type {string | null} */ (null));
  const [arDold, setArDold] = useState(false);
  const aterDag = useRef(/** @type {string | null} */ (null));
  const { lage: arLage, oppna: oppnaAr, avsluta: stangAr, tillLagret } = useHelskarm(arRam, {
    undvikSvep: true,
    vilande: arDold,
    // Escape i webbläsarens helskärm går inte att fånga: med rutan öppen stängs rutan, och året blir kvar som lager.
    behallVidLamnad: () => {
      if (!arDag) return false;
      setArDag(null);
      return true;
    },
  });
  useRotmarke("data-ops-arsvy-oppet", Boolean(arLage) && !arDold);
  useEffect(() => {
    if (!arLage) {
      setArDag(null);
      setArDold(false);
      aterDag.current = null;
      return undefined;
    }
    const las = () => {
      const el = arRam.current;
      setArDold(Boolean(el && el.closest("[hidden], [inert]")));
    };
    las();
    const obs = new MutationObserver(las);
    obs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden", "inert"] });
    return () => obs.disconnect();
  }, [arLage]);
  useEffect(() => {
    if (!arDold && aterDag.current) {
      setArDag(aterDag.current);
      aterDag.current = null;
    }
  }, [arDold]);
  /*
   * ⛔ EN POST ÖPPNAS UR DAGRUTAN SOM UR DAGPANELEN. Först lämnas webbläsarens helskärm: det som öppnas ritas utanför årets yta. En händelse stänger rutan,
   * så att en app som lägger något över kalendern i stället för att dölja den inte möts av en modal; döljs kalendern kommer rutan tillbaka med den.
   */
  const oppnaHandelseFranAr = oppnaHandelse
    ? (/** @type {string} */ id) => {
        tillLagret();
        aterDag.current = arDag;
        setArDag(null);
        oppnaHandelse(id);
      }
    : null;
  const oppnaExternFranAr = (/** @type {import("../lib/calendar.js").CalendarEntry} */ e) => {
    tillLagret();
    oppnaExtern(e);
  };
  const langtryckFranAr = (/** @type {import("../lib/calendar.js").CalendarEntry} */ e) =>
    langtryckForPost(e, oppnaHandelseFranAr, oppnaExternFranAr).map((p) => ({
      ...p,
      onValj: () => {
        tillLagret();
        p.onValj();
      },
    }));
  const [arVisat, setArVisat] = useState(() => (today ?? new Date()).getFullYear());
  const arKnapp = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const valjarKnapp = useRef(/** @type {HTMLButtonElement | null} */ (null));
  // ⛔ FOKUS TILLBAKA PÅ KNAPPEN NÄR ÅRET STÄNGS, hur det än stängs (krysset, Escape, webbläsarens egen helskärm, ett tryck på en dag). Annars hamnar det på
  // `body`, eftersom innehållet som hade fokus försvinner (granskningen av 0.237.0).
  const varOppet = useRef(false);
  useEffect(() => {
    if (arLage) varOppet.current = true;
    else if (varOppet.current) {
      varOppet.current = false;
      arKnapp.current?.focus({ preventScroll: true });
      // Med `kompaktRad` är knappen dold på telefon, och en dold knapp tar inget fokus: raden "Visa året" låg i kalenderväljaren.
      if (document.activeElement !== arKnapp.current) valjarKnapp.current?.focus({ preventScroll: true });
    }
  }, [arLage]);
  const huvudRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const todayRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const panelRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [showBack, setShowBack] = useState(false);
  const [direction, setDirection] = useState(/** @type {"upp" | "ner"} */ ("upp"));

  /**
   * Rullar behållaren till innevarande månad.
   *
   * ⛔ `scrollTop` OCH INTE `scrollIntoView`. Den senare rullar ALLA rullbara
   * förfäder, alltså också sidan, och då gör den vid montering precis det CP bad
   * att slippa: hela vyn hoppar.
   *
   * ⛔ VECKODAGSRADENS HÖJD DRAS BORT. Raden är klistrad överst i behållaren, så
   * en rullning till månadens exakta överkant lägger månadsrubriken UNDER den.
   */
  const toToday = useCallback((/** @type {ScrollBehavior} */ beteende = "auto") => {
    const rulle = rulleRef.current;
    const month = todayRef.current;
    if (!rulle || !month) return;
    const header = huvudRef.current ? huvudRef.current.offsetHeight : 0;
    rulle.scrollTo({ top: Math.max(0, month.offsetTop - header), behavior: beteende });
  }, []);

  /** Rullar till en månad (`ÅÅÅÅ-MM`), som `toToday`. Används när årsvyn stängs med ett tryck på en dag eller en månad (#874). Ligger månaden utanför fönstret händer ingenting. */
  const visaManad = useCallback((/** @type {string} */ ym) => {
    const rulle = rulleRef.current;
    const el = rulle ? /** @type {HTMLElement | null} */ (rulle.querySelector(`[data-kalender-manad="${ym}"]`)) : null;
    if (!rulle || !el) return;
    const header = huvudRef.current ? huvudRef.current.offsetHeight : 0;
    requestAnimationFrame(() => rulle.scrollTo({ top: Math.max(0, el.offsetTop - header), behavior: "auto" }));
  }, []);

  /** Rullar till dagens månad och, ligger rutan nedanför rullens kant, så långt till att den syns. Omedelbart: en rullning i efterhand hade kört över dagpanelens egen (telefon, `skuldRullning`). */
  const rullaTillDag = useCallback((/** @type {string} */ dag) => {
    const rulle = rulleRef.current;
    const manad = rulle ? /** @type {HTMLElement | null} */ (rulle.querySelector(`[data-kalender-manad="${dag.slice(0, 7)}"]`)) : null;
    const ruta = manad ? /** @type {HTMLElement | null} */ (manad.querySelector(`[data-cal-day="${dag}"]`)) : null;
    if (!rulle || !manad || !ruta) return;
    const header = huvudRef.current ? huvudRef.current.offsetHeight : 0;
    rulle.scrollTo({ top: Math.max(0, manad.offsetTop - header), behavior: "auto" });
    const nedanfor = ruta.getBoundingClientRect().bottom - rulle.getBoundingClientRect().bottom;
    if (nedanfor > 0) rulle.scrollTo({ top: rulle.scrollTop + nedanfor, behavior: "auto" });
  }, []);

  /*
   * ⛔ ETT HOPP UTAN ANIMERING VID MONTERING, EN GÅNG. Med ett år bakåt ligger innevarande månad långt ner i rullen, och
   * utan hoppet öppnar kalendern på en månad som passerat. `didRef` gör att det inte sker igen när posterna uppdateras.
   */
  const didRef = useRef(false);
  // ⛔ MONTERAD MEDAN DOLD (cllp/lifehub.app#583): utan höjd landar hoppet överst, tolv månader bakåt. Då väntar hoppet tills ytan syns.
  const idagVantar = useRef(false);
  const dagVantar = useRef("");
  useEffect(() => {
    if (didRef.current) return;
    didRef.current = true;
    const rulle = rulleRef.current;
    // Hoppet görs alltid. Dold yta med observatör: hoppet görs om en gång när ytan får höjd.
    toToday();
    if (rulle && rulle.clientHeight === 0 && typeof ResizeObserver === "function") idagVantar.current = true;
  }, [toToday]);

  /*
   * ══ ⛔ RULLNINGEN STÅR KVAR NÄR KALENDERN SYNS IGEN (0.166.0, cllp/lifehub.app#543) ═════════════════════════════════════════
   *
   * Skalet döljer appens vy (`hidden`) medan Ny händelse är öppen. En dold yta tappar sin `scrollTop`, så efter Avbryt stod rullen
   * överst, alltså tolv månader bakåt (oktober 2025 i stället för oktober 2026). Skalets återställning gäller fönstret, inte den här
   * rullen. När ytan får en höjd igen läggs det senast sparade läget tillbaka. Ingen polling: samma observatör som mäter storleken.
   */
  const senasteTopp = useRef(0);
  useEffect(() => {
    const rulle = rulleRef.current;
    if (!rulle || typeof ResizeObserver !== "function") return undefined;
    let dold = rulle.clientHeight === 0;
    const obs = new ResizeObserver(() => {
      const nuDold = rulle.clientHeight === 0;
      if (!nuDold && dagVantar.current) {
        // En begärd dag går före både hoppet till idag och det sparade läget.
        const dag = dagVantar.current;
        dagVantar.current = "";
        idagVantar.current = false;
        rullaTillDag(dag);
      } else if (!nuDold && idagVantar.current) {
        idagVantar.current = false;
        toToday();
      } else if (dold && !nuDold && senasteTopp.current > 0 && rulle.scrollTop !== senasteTopp.current) rulle.scrollTop = senasteTopp.current;
      dold = nuDold;
    });
    obs.observe(rulle);
    return () => obs.disconnect();
  }, [toToday, rullaTillDag]);

  /*
   * ══ ⛔ EN DAG UTIFRÅN (`visaDag`, cllp/lifehub.app#1792) ═════════════════════════════════════════════════════════════════
   *
   * CP 2026-12-27: "Om jag klickar i Gitarr för nybörjare så blir den inte vald i kalendern. Den borde bli vald." Valet var kalenderns eget tillstånd och ingen app kunde sätta det.
   * ⛔ EFTER HOPPET TILL IDAG (effekten ovan), annars hade det kört över rullningen. ⛔ `gjordBegaran` GÖR DEN TILL EN HÄNDELSE OCH INTE ETT TILLSTÅND: en styrd prop hade valt tillbaka dagen så
   * fort personen valt en annan.
   */
  const gjordBegaran = useRef("");
  const begartDatum = visaDag?.datum ?? "";
  const begaran = visaDag ? visaDag.begaran ?? visaDag.datum : "";
  useEffect(() => {
    if (!begaran || gjordBegaran.current === begaran) return;
    gjordBegaran.current = begaran;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(begartDatum)) return;
    if (arVecka) {
      setVeckaStart(veckansDagar(begartDatum)[0]);
      setValda([begartDatum]);
      return;
    }
    const rulle = rulleRef.current;
    if (!rulle || !rulle.querySelector(`[data-cal-day="${begartDatum}"]`)) return;
    setValda([begartDatum]);
    if (rulle.clientHeight === 0 && typeof ResizeObserver === "function") dagVantar.current = begartDatum;
    else rullaTillDag(begartDatum);
  }, [begaran, begartDatum, arVecka, rullaTillDag]);

  /*
   * ══ ⛔ VILKA MÅNADER SOM SYNS, NÄR RULLNINGEN HAR STANNAT (0.74.0, #284) ══════════════════════════════════════════════
   *
   * lifehub.app läste `data-kalender-rulle` och `data-cal-day` ur kalenderns DOM för att veta vilket fönster den skulle hämta
   * gruppens frånvaro för (lifehub.app PR 91, en tillfällig lösning med ärende). Det band appen till ramverkets markup. Nu säger
   * kalendern det själv. ⛔ VARJE RULLNING STARTAR OM VILAN: en hämtning per rullningshändelse hade gett tiotals frågor för en
   * svepning. ⛔ STARTEN GÅR GENOM SAMMA VILA, efter hoppet till idag, så att första svaret är månaderna man faktiskt ser och
   * inte de överst i rullen. ⛔ SAMMA INTERVALL TVÅ GÅNGER RAPPORTERAS EN GÅNG: hoppet till idag kan ge en egen rullningshändelse.
   */
  const synligaRef = useRef(onSynligaManader);
  synligaRef.current = onSynligaManader;
  const vilaRef = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null));
  const senastRef = useRef("");
  const planeraSynliga = useCallback(() => {
    if (!synligaRef.current) return;
    if (vilaRef.current) clearTimeout(vilaRef.current);
    vilaRef.current = setTimeout(() => {
      vilaRef.current = null;
      const rulle = rulleRef.current;
      const svar = rulle ? synligaManader(rulle, huvudRef.current ? huvudRef.current.offsetHeight : 0) : null;
      if (!svar || !synligaRef.current) return;
      const nyckel = `${svar.forsta}|${svar.sista}`;
      if (nyckel === senastRef.current) return;
      senastRef.current = nyckel;
      synligaRef.current(svar);
    }, SYNLIGA_MANADER_VILA_MS);
  }, []);
  useEffect(() => {
    planeraSynliga();
  }, [planeraSynliga, list]);
  useEffect(
    () => () => {
      if (vilaRef.current) clearTimeout(vilaRef.current);
    },
    [],
  );

  const fullhojd = useFullHeight(rulleRef);
  // Veckodagsraden står fast överst i listan (`sticky`), och toningen börjar under den (cllp/lifehub.app#1351).
  const [huvudHojd, setHuvudHojd] = useState(0);
  useEffect(() => {
    const el = huvudRef.current;
    if (!el) return undefined;
    const mat = () => setHuvudHojd(el.offsetHeight);
    mat();
    if (typeof ResizeObserver !== "function") return undefined;
    const obs = new ResizeObserver(mat);
    obs.observe(el);
    return () => obs.disconnect();
  }, [arVecka]);

  /*
   * ⛔ DAGPANELENS HÖJD MÄTS UNDER 1024 PX, för luften under sista månaden (0.37.0; i 0.36.0 drogs den av rullytan). Taket
   * är 45 procent av ytan (SS `max-h-[45%]`).
   */
  const [panelHojd, setPanelHojd] = useState(0);
  const matt = /** @type {Record<string, string>} */ (/** @type {unknown} */ (fullhojd));
  const ytan = Math.max(0, parseFloat(matt["--fullhojd-botten"]) - parseFloat(matt["--fullhojd-topp"]));
  // ⛔ Sträckan rullytan och dagpanelen går in under den flytande raden (cllp/lifehub.app#1351, `useFullHeight`). 0 med den klassiska raden.
  const under = parseFloat(matt["--fullhojd-under"]) || 0;

  useEffect(() => {
    const el = todayRef.current;
    const rulle = rulleRef.current;
    if (!el || !rulle || typeof IntersectionObserver !== "function") return undefined;
    const obs = new IntersectionObserver(
      ([hit]) => {
        setShowBack(!hit.isIntersecting);
        if (hit.isIntersecting) return;
        setDirection(scrollDirection(hit.boundingClientRect, hit.rootBounds));
      },
      // ⛔ `root` ÄR RULLBEHÅLLAREN OCH INTE FÖNSTRET, annars räknas månaden som synlig hur långt bort man rullat.
      { root: rulle, threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const harPoster = byKey.size > 0;

  /*
   * ⛔ SORTERAT PÅ DATUM OCH INTE PÅ TRYCKORDNING. Markerar man den 25:e och sedan den 12:e läser man ändå panelen
   * uppifrån och ner. ⛔ OCH EN VALD DAG UTAN POSTER STÅR KVAR (0.36.0): den är vald för att något ska skapas där.
   */
  /*
   * ⛔ (0.257.0) VECKOLÄGET UTAN VALD DAG VISAR VECKANS DAGAR MED POSTER. Rutnätet är en rad, och en titel ryms inte i en ruta på en telefon: utan listan hade veckan bara varit
   * prickar. Väljs en dag gäller urvalet som i månaden. En dag utan poster står inte med i översikten, eftersom ingen valt den.
   */
  const veckoOversikt = arVecka && chosen.length === 0;
  const days = useMemo(
    () => (veckoOversikt ? veckodagar.filter((d) => byKey.has(d)) : [...chosen].sort()).map((dayKey) => ({ dayKey, entries: byKey.get(dayKey) || [] })),
    [veckoOversikt, veckodagar, chosen, byKey],
  );
  const panelOppen = days.length > 0;
  // ⛔ (cllp/lifehub.app#1473) EN VALD DAG PÅ TELEFON ÄR EN DETALJ: dagpanelen flyter över rutnätet och skalet byter bottenrad mot en smal rad med datum, antal
  // poster och tillbaka (som rensar urvalet). Veckolägets översikt är inget urval och räknas inte, den har inget att gå tillbaka från.
  const dagSp = String(locale).toLowerCase().startsWith("en") ? "en" : "sv";
  const dagPoster = new Set(days.flatMap((d) => d.entries.map((e) => e.id))).size;
  // ⛔ EN DOLD KALENDER TAR INTE DEN SMALA RADEN (cllp/lifehub.app#1792). Skalet döljer appens vy medan händelsens panel ligger över, och en dag som väljs där
  // bakom (`visaDag` vid en länk) registrerade annars sin detalj ovanpå panelens: panelens "Tillbaka" rensade dagen och panelen stod kvar (mätt på 390 px).
  const kalenderRot = useRef(/** @type {HTMLElement | null} */ (null));
  const [kalenderDold, setKalenderDold] = useState(false);
  useLayoutEffect(() => {
    const las = () => setKalenderDold(Boolean(kalenderRot.current?.closest("[hidden], [inert]")));
    las();
    if (typeof MutationObserver !== "function") return undefined;
    const obs = new MutationObserver(las);
    obs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden", "inert"] });
    return () => obs.disconnect();
  }, []);
  useOpsDetaljlage(
    panelOppen && !veckoOversikt && !kalenderDold
      ? {
          titel: days.length > 1 ? ORD_DAGLAGE.dagar[dagSp].replace("{n}", String(days.length)) : dateText(days[0].dayKey, locale),
          undertitel: dagPoster === 0 ? ORD_DAGLAGE.ingen[dagSp] : dagPoster === 1 ? ORD_DAGLAGE.en[dagSp] : ORD_DAGLAGE.flera[dagSp].replace("{n}", String(dagPoster)),
          onTillbaka: () => setValda([]),
          tillbakaEtikett: ORD_DAGLAGE.tillbaka[dagSp],
        }
      : null,
  );
  // ⛔ PLATSEN ÖPPNAS AV DAGPANELEN ELLER SNABBTITTEN (0.73.0, bolag-ops#568). Luften under rutnätet och Idag-knappens läge läser samma höjd.
  const platsOppen = panelOppen || titt !== null;
  useOpsNavigeringVidSkroll(rulleRef, navigeringVidSkroll && !arVecka && !platsOppen);

  useEffect(() => {
    const el = panelRef.current;
    if (!el || typeof ResizeObserver !== "function") {
      setPanelHojd(0);
      return undefined;
    }
    const mat = () => setPanelHojd(platsOppen && el.offsetHeight ? el.offsetHeight : 0);
    mat();
    const obs = new ResizeObserver(mat);
    obs.observe(el);
    return () => obs.disconnect();
  }, [platsOppen]);

  /*
   * ⛔ VALD DAG RULLAS UPP OVANFÖR PANELEN PÅ TELEFON (0.37.0), som SS-appen. CP 2026-09-30, med en skärmbild ur SS-appen
   * bredvid vår: den valda veckan ligger kvar ovanför den flytande panelen, och hos oss hamnade den valda rutan UNDER den.
   * Panelen flyter över rutnätets nedre del under 1024 px, så en ruta långt ner täcks. Här mäts rutans underkant mot
   * panelens överkant (inga egna tal; luften är rutans egen radavstånd) och rullas bara det som saknas, uppåt. `scrollBy`
   * på rullbehållaren och inte `scrollIntoView`, av samma skäl som `toToday`. Från 1024 px ligger panelen i en egen
   * kolumn och ingenting täcks. Den översta valda dagen räknas: vid ett intervall är det dess rad som ska synas.
   */
  const forstaValda = chosen.length > 0 ? [...chosen].sort()[0] : null;
  /*
   * ⛔ 0.40.0 (#214): RULLNINGEN SKULDAS EN GÅNG PER VAL, INTE VID VARJE ÄNDRING AV PANELENS HÖJD. Effekten nedan hade `panelHojd` som beroende,
   * eftersom panelens höjd är 0 när dagen väljs och mäts först efteråt. Men höjden går också till 0 och tillbaka när kalendern DÖLJS och visas, och
   * det gör den när skalet visar en händelsepanel över den och man trycker Tillbaka. Då rullade effekten om kalendern +110 px (mätt i check-skalyta
   * avsnitt 35 vid 390 px: 4814 före, 4924 efter Tillbaka), och man kom tillbaka till en annan månad än den man lämnade. `skuldRullning` sätts bara när
   * den första valda dagen BYTS, och effekten kvitterar den när den har mätt panelen.
   */
  const skuldRullning = useRef(false);
  useEffect(() => {
    skuldRullning.current = true;
  }, [forstaValda]);
  useEffect(() => {
    const rulle = rulleRef.current;
    const panel = panelRef.current;
    if (!skuldRullning.current || !forstaValda || !rulle || !panel || panelHojd <= 0) return;
    skuldRullning.current = false;
    if (typeof window.matchMedia === "function" && !window.matchMedia("(max-width: 1023.98px)").matches) return;
    const ruta = /** @type {HTMLElement | null} */ (rulle.querySelector(`[data-cal-day="${forstaValda}"]`));
    if (!ruta) return;
    const luft = parseFloat(getComputedStyle(rulle.querySelector("[data-cal-day]") || ruta).rowGap || "0") || 8;
    const saknas = ruta.getBoundingClientRect().bottom + luft - panel.getBoundingClientRect().top;
    if (saknas > 0) rulle.scrollBy({ top: saknas, behavior: "smooth" });
  }, [forstaValda, panelHojd]);

  /*
   * ══ DRA-MARKERING OCH LÅNGTRYCK (SS `MonthGrid.jsx:69-148`) ═══════════════
   *
   * ⛔ 12 PX INNAN ETT DRAG ÄR ETT DRAG. Under det är det ett tryck med en darrande tumme, och ett tryck ska välja en
   * dag och inte ett intervall av en. Lyssnarna sitter på fönstret och rutan hittas med `elementFromPoint`, eftersom en
   * pekskärm håller kvar pekaren på rutan där draget började (implicit pointer capture).
   *
   * ⛔ 450 MS ÄR ETT LÅNGTRYCK och öppnar snabbtitten, samma tal som SS. Efter ett drag eller ett långtryck sväljs det
   * klick som följer, annars hade släppet valt dagen en gång till och tagit bort den ur urvalet.
   */
  const svepRef = useRef(/** @type {null | { pekare: number, ankare: string, x: number, y: number, aktiv: boolean, nu: string }} */ (null));
  const svaljKlick = useRef(false);
  const [svep, setSvep] = useState(/** @type {Set<string> | null} */ (null));
  const [svepar, setSvepar] = useState(false);
  // ⛔ 0.39.1: långtryckets timer rensas också när kalendern försvinner (mätt 2026-10-01 som ett fel efter `kalendrar.test.jsx`). Sedan #1340 skiva 2 gör `useLangtryck` det vid avmontering.

  useEffect(() => {
    if (!svepar) return undefined;
    /** @param {PointerEvent} e */
    const flytt = (e) => {
      const s = svepRef.current;
      if (!s || e.pointerId !== s.pekare) return;
      if (!s.aktiv) {
        if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < 12) return;
        s.aktiv = true;
        svaljKlick.current = true;
      }
      const el = typeof document.elementFromPoint === "function" ? document.elementFromPoint(e.clientX, e.clientY) : null;
      const dag = el && el.closest ? el.closest("[data-cal-day]")?.getAttribute("data-cal-day") : null;
      if (dag && dag !== s.nu) {
        s.nu = dag;
        setSvep(new Set(datumOmfang(s.ankare, dag)));
      }
    };
    /** @param {boolean} spara */
    const klar = (spara) => {
      const s = svepRef.current;
      if (spara && s && s.aktiv && s.nu !== s.ankare) setValda((f) => valjIntervall(f, datumOmfang(s.ankare, s.nu)));
      svepRef.current = null;
      setSvep(null);
      setSvepar(false);
    };
    /** @param {PointerEvent} e */
    const upp = (e) => {
      if (svepRef.current && e.pointerId === svepRef.current.pekare) klar(true);
    };
    /** @param {PointerEvent} e */
    const avbryt = (e) => {
      if (svepRef.current && e.pointerId === svepRef.current.pekare) klar(false);
    };
    window.addEventListener("pointermove", flytt);
    window.addEventListener("pointerup", upp);
    window.addEventListener("pointercancel", avbryt);
    return () => {
      window.removeEventListener("pointermove", flytt);
      window.removeEventListener("pointerup", upp);
      window.removeEventListener("pointercancel", avbryt);
    };
  }, [svepar]);


  /**
   * ⛔ #1340 SKIVA 2: LÅNGTRYCKET ÄR `useLangtryck`, INTE EN EGEN TIMER. Samma hålltid (450 ms), synlig hållning (`data-haller`, ritad av dagrutan) och tangentbord
   * (Shift+F10 och ContextMenu öppnar snabbtitten, `aria-keyshortcuts` på rutan) som i alla andra ytor. En krok för hela månaden: dagen den gäller läses ur `dagRef`, som varje
   * rutas första händelse sätter (`pekareFor`). Svepet är oförändrat och har sin egen gräns (12 px, `flytt` ovan); kroken avbryter vid 8 px, så ett drag som blir ett svep är
   * redan avbrutet för långtrycket när svepet tar över.
   * ⛔ KLICKET EFTER ETT LÅNGTRYCK SVÄLJS AV KROKEN (`onClickCapture` på rutan), INTE AV `svaljKlick`: flaggan sattes förut av långtrycket och åts av klicket, men med kroken når klicket aldrig
   * `onClick`, och en flagga som ingen äter hade svalt nästa riktiga tryck. `svaljKlick` sätts nu bara av ett drag, som förut.
   * ⛔ Musen behåller sitt långtryck (`utanMus` är inte satt): ett långsamt musklick öppnade snabbtitten förut också, och högerklicket gör det (`hogerklick`).
   */
  const dagRef = useRef("");
  const lang = useLangtryck({
    onLangtryck: () => {
      svepRef.current = null;
      setSvepar(false);
      setSvep(null);
      if (dagRef.current) setTitt(dagRef.current);
    },
    hogerklick: true,
  });
  const lh = lang.handelser;
  /** @param {string} dayKey */
  const pekareFor = (dayKey) => ({
    "aria-keyshortcuts": lang.kortkommando,
    onClick: () => {
      if (svaljKlick.current) {
        svaljKlick.current = false;
        return;
      }
      setValda((f) => valjDag(f, dayKey));
    },
    /** @param {import("react").PointerEvent<HTMLButtonElement>} e */
    onPointerDown: (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      /*
       * ⛔ EN NY GEST BÖRJAR MED ATT INGET KLICK SVÄLJS. Mätt i `check-skalyta` avsnitt 30: ett drag som slutar på en ANNAN
       * ruta än det började ger inget klick på någon ruta (webbläsaren skickar det till den gemensamma föräldern), så
       * flaggan som skulle svälja det klicket stod kvar och åt upp nästa riktiga tryck. Den som drog över tre dagar och
       * sedan tryckte på en fjärde fick ingenting.
       */
      svaljKlick.current = false;
      dagRef.current = dayKey;
      svepRef.current = { pekare: e.pointerId, ankare: dayKey, x: e.clientX, y: e.clientY, aktiv: false, nu: dayKey };
      setSvepar(true);
      lh.onPointerDown?.(e);
    },
    /** @param {import("react").KeyboardEvent<HTMLButtonElement>} e */
    onKeyDown: (e) => {
      dagRef.current = dayKey;
      lh.onKeyDown?.(e);
    },
    /** @param {import("react").MouseEvent<HTMLButtonElement>} e */
    onContextMenu: (e) => {
      dagRef.current = dayKey;
      lh.onContextMenu?.(e);
    },
    onClickCapture: lh.onClickCapture,
  });

  const skapa = onSkapa ? () => onSkapa(chosen.length > 0 ? [...chosen].sort() : [todayDayKey]) : undefined;
  const hamtaMedDrag = useDraForAttHamta(onHamtaIgen, hamtar);
  const gridKlass = veckonummer ? "grid-cols-[2rem_repeat(7,minmax(0,1fr))]" : "grid-cols-7";

  return (
    /*
     * ⛔ EN RAD PÅ BREDA SKÄRMAR, EN SPALT PÅ SMALA. Se `DayPanel`: från 1024 px ligger dagens poster BREDVID rutnätet,
     * under det staplas de UNDER. Panelen är SAMMA nod i båda lägena, bara flexriktningen byts: två renderingar av
     * samma panel hade betytt två ställen att rätta.
     */
    <section ref={kalenderRot} {...hamtaMedDrag} aria-busy={hamtar || undefined} aria-label={ariaLabel} data-ops-kalender="" className="relative flex flex-col lg:flex-row lg:items-start lg:gap-4">
      {arsvy ? (
        <div
          ref={arRam}
          data-kalender-arsvy-yta={arLage || undefined}
          className={arLage === "fonster" ? "fixed inset-0 z-[200] h-dvh bg-canvas pt-(--safe-top) pr-(--safe-right) pb-(--safe-bottom) pl-(--safe-left)" : arLage ? "h-full bg-canvas" : "hidden"}
        >
          {arLage ? (
            <LatGrans fel={<p role="alert" data-kalender-arsvy-lasfel="" className="m-0 p-4 text-etikett text-danger">{ORD_ARSVY_LAT.lasfel[String(locale).toLowerCase().startsWith("en") ? "en" : "sv"]}</p>}>
              <Suspense fallback={<div data-kalender-arsvy-lage="hamtar" className="p-4"><OpsVantar text={ORD_ARSVY_LAT.hamtar[String(locale).toLowerCase().startsWith("en") ? "en" : "sv"]} /></div>}>
            <OpsKalenderAr
              ar={arVisat}
              poster={synligaPoster}
              kalendrar={kalendrar || []}
              forvaldId={forvaldId}
              arSynlig={syn.arSynlig}
              onVaxla={syn.vaxla}
              locale={locale}
              today={today}
              inlasta={inlastaManader}
              onAr={setArVisat}
              valdDag={arDag}
              onValjDag={(dag) => {
                aterDag.current = null;
                setArDag(dag);
              }}
              onValjManad={(ar, month) => {
                stangAr();
                visaManad(`${ar}-${String(month + 1).padStart(2, "0")}`);
              }}
              onStang={stangAr}
            />
              {arDag && !arDold ? (
                <PortalMalKontext.Provider value={arRam.current}>
                  <ArsDagRuta
                    dayKey={arDag}
                    poster={byKey.get(arDag) || []}
                    ramar={ramarForDag(arDag)}
                    lager={daglager ? daglager([arDag]) : undefined}
                    arMin={arMin}
                    statusWords={statusWords}
                    locale={locale}
                    oppna={oppnaHandelseFranAr}
                    oppnaExtern={oppnaExternFranAr}
                    lasbara={lasbara}
                    langtryck={langtryckFranAr}
                    onStang={() => setArDag(null)}
                    aterFokus={() => /** @type {HTMLElement | null | undefined} */ (arRam.current?.querySelector(`[data-arsvy-dag="${arDag}"]`))?.focus({ preventScroll: true })}
                    onVisa={() => {
                      stangAr();
                      setVeckaStart(veckansDagar(arDag)[0]);
                      setValda([arDag]);
                      visaManad(arDag.slice(0, 7));
                    }}
                  />
                </PortalMalKontext.Provider>
              ) : null}
              </Suspense>
            </LatGrans>
          ) : null}
        </div>
      ) : null}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Verktygsrad
          verktygsradSlut={verktygsradSlut}
          kalendrar={kalendrar}
          syn={syn}
          sprak={String(locale).toLowerCase().startsWith("en") ? "en" : undefined}
          kalendersektioner={kalendersektioner}
          onHanteraKalendrar={onHanteraKalendrar}
          arKnapp={arKnapp}
          onVisaAret={arsvy ? () => { setArVisat((today ?? new Date()).getFullYear()); oppnaAr(); } : undefined}
          veckonummer={veckonummer}
          onVeckonummer={vaxlaVeckonummer}
          typer={synligaTyper}
          statusWords={statusWords}
          typ={typ}
          onTyp={setTyp}
          status={status}
          onStatus={setStatus}
          sokOppen={sokOppen}
          kompakt={kompaktRad && Boolean(kalendrar)}
          valjarKnapp={valjarKnapp}
          onSok={
            utanVerktyg.includes("sok")
              ? undefined
              : () => {
                  setSokOppen((f) => !f);
                  setFraga("");
                }
          }
          onSkapa={utanVerktyg.includes("skapa") ? undefined : skapa}
          tillganglighet={tillganglighet}
        />
        {appar.length >= 2 ? <Apprad appar={appar} dolda={doldaSet} onVaxla={vaxlaApp} onVisaAlla={() => sparaDolda([])} locale={locale} /> : null}
        {sokOppen ? (
          <div role="search" data-kalender-sok="" className="mb-2 flex shrink-0 items-center gap-2 rounded-base border border-line bg-surface px-3 py-1.5">
            <span aria-hidden="true" className="flex text-ink-muted">
              <SokIkon size={16} />
            </span>
            <input
              type="search"
              ref={fokuseraVidVisning}
              value={fraga}
              onChange={(e) => setFraga(e.target.value)}
              placeholder={o.sok}
              aria-label={o.sok}
              className="min-h-9 min-w-0 flex-1 bg-transparent text-etikett text-ink outline-none placeholder:text-ink-muted"
            />
            {/* ⛔ ANTALET TRÄFFAR STÅR UTSKRIVET, OCKSÅ NOLL (punkt 5). Utan det ser en sökning utan träff ut som en
                kalender där allt tonats ned av något annat skäl. */}
            {sokning ? (
              <span data-sok-antal="" className="shrink-0 text-meta text-ink-muted" aria-live="polite">
                {traffDagar && traffDagar.size > 0 ? (traffDagar.size === 1 ? o.traffDag : o.traffDagar).replace("{n}", String(traffDagar.size)) : o.ingaTraffar}
              </span>
            ) : null}
          </div>
        ) : null}

        {arVecka ? (
          /*
           * ══ ⛔ VECKAN ÄR EN RAD UR MÅNADENS RUTNÄT (0.257.0, cllp/lifehub.app#890) ══════════════════════════════════════════
           *
           * Samma veckodagsrad, samma `Band`, samma `Dagruta` och samma dra-markering som månaden, för de sju dagar `veckansDagar` ger. Ingen egen rulle och
           * ingen full höjd: en rad behöver inte rullas, och dagpanelen ligger under raden i stället för att flyta över ett rutnät som inte finns.
           */
          <div data-kalender-vecka={veckaStart} style={/** @type {any} */ ({ "--ops-kantluft": kantluft(veckonummer) })} className="relative bg-canvas px-(--ops-kantluft) sm:px-1">
            <Veckorubrik
              veckodagar={veckodagar}
              locale={locale}
              arIdagsVecka={veckaStart === idagsVecka}
              onForra={() => bytVecka(plusDagar(veckaStart, -7))}
              onNasta={() => bytVecka(plusDagar(veckaStart, 7))}
              onIdag={() => bytVecka(idagsVecka)}
            />
            <div className={cx("grid gap-1 pt-1 pb-2 sm:gap-1.5", gridKlass)}>
              {veckonummer ? <span className="py-1 text-center text-liten text-ink-muted">{o.veckokort}</span> : null}
              {weekdayNames(locale).map((d) => (
                <span key={d} className="py-1 text-center text-liten font-medium uppercase tracking-widest text-ink-muted sm:text-hjalp">
                  {d}
                </span>
              ))}
            </div>
            <div data-veckorad="" className={cx("relative grid gap-1 sm:auto-rows-[minmax(5rem,auto)] sm:gap-1.5 [--ops-bandtopp:1.75rem] sm:[--ops-bandtopp:2.25rem]", gridKlass)}>
              {(() => {
                const bitar = bandIVecka(veckodagar, rutPoster);
                const filerPerDag = reserveradeFiler(bitar);
                const doldaPerDag = doldaBand(bitar);
                const [fa, fm, fd] = veckodagar[0].split("-").map(Number);
                return (
                  <>
                    {veckonummer ? (
                      <span data-veckonummer="" className="flex items-start justify-center pt-2 text-meta font-medium tabular-nums text-ink-muted">
                        {o.veckaBokstav}
                        {isoVecka(fa, fm - 1, fd)}
                      </span>
                    ) : null}
                    <Band bitar={bitar.filter((b) => b.fil < RADER_I_RUTAN)} veckonummer={veckonummer} />
                    {veckodagar.map((dayKey, j) => {
                      const pa = byKey.get(dayKey) || [];
                      const paRuta = rutaPerDag.get(dayKey) || [];
                      const ram = ramDagar.get(dayKey);
                      const appDekor = dagdekor ? dagdekor(dayKey) : undefined;
                      return (
                        <Dagruta
                          key={dayKey}
                          day={Number(dayKey.slice(8, 10))}
                          dayKey={dayKey}
                          entries={pa}
                          markerade={paRuta.filter((e) => !arBand(e))}
                          spann={paRuta.filter((e) => typeof e.endDate === "string" && e.endDate > e.date)}
                          enkla={paRuta.filter((e) => !(typeof e.endDate === "string" && e.endDate > e.date))}
                          isToday={dayKey === todayDayKey}
                          forbi={dayKey < todayDayKey}
                          chosen={chosen.includes(dayKey)}
                          forhand={!!svep && svep.has(dayKey)}
                          sok={traffDagar ? (traffDagar.has(dayKey) ? "traff" : "miss") : ""}
                          bandhojd={bandplats(filerPerDag[j])}
                          bandfiler={filerPerDag[j]}
                          doldaBand={doldaPerDag[j]}
                          pekare={pekareFor(dayKey)}
                          dekor={ram && !(appDekor && appDekor.ram) ? { ...appDekor, ...ram.dekor } : appDekor}
                          sprak={String(locale).toLowerCase().startsWith("en") ? "en" : undefined}
                        />
                      );
                    })}
                  </>
                );
              })()}
            </div>
            {/* ⛔ TOMT ÄR ETT SVAR (punkt 5): en vecka utan poster säger det, i stället för en rad rutor utan något under. */}
            {veckoOversikt && days.length === 0 ? (
              <p role="status" data-kalender-vecka-tom="" className="m-0 py-3 text-etikett text-ink-muted">
                {ORD_VECKA.tom[String(locale).toLowerCase().startsWith("en") ? "en" : "sv"]}
              </p>
            ) : null}
          </div>
        ) : (
        /* ⛔ TAKET GÖR KALENDERN TILL SIN EGEN RULLE. `relative` är inte prydnad: månadsblocken mäter sin plats med
            `offsetTop`, alltså mot närmaste positionerade förälder. */
        <div
          ref={rulleRef}
          data-kalender-rulle=""
          onScroll={(e) => {
            /*
             * ⛔ RIKTNINGEN RÄKNAS OM VID RULLNING, INTE BARA NÄR MÅNADEN KORSAR TRÖSKELN (0.36.0). Observatören svarar
             * bara när synligheten ÄNDRAS. Mätt i `check-skalyta` avsnitt 30: rullad överst pekade pilen nedåt (rätt), och
             * efter ett hopp till botten pekade den fortfarande nedåt, eftersom månaden var osynlig i båda lägena och
             * observatören aldrig svarade. Till 0.35.0 syntes det inte: fyra månader rullar man sällan förbi i ett hopp.
             */
            planeraSynliga();
            // ⛔ cllp/lifehub.app#1351: toningen under veckodagsraden medan listan inte står överst (`.ops-tona`, `markeraRullad`).
            markeraRullad(e.currentTarget);
            // Rullningen sparas bara när ytan syns: en dold yta (`hidden`) rapporterar 0 och hade skrivit över läget (#543).
            if (e.currentTarget.clientHeight > 0) senasteTopp.current = e.currentTarget.scrollTop;
            const m = todayRef.current;
            if (!m) return;
            setDirection(scrollDirection(m.getBoundingClientRect(), e.currentTarget.getBoundingClientRect()));
          }}
          style={/** @type {any} */ ({ ...fullhojd, "--ops-kantluft": kantluft(veckonummer), "--ops-tona-fran": `${huvudHojd}px` })}
          // ⛔ MARGINALEN UNDER 640 PX RYMMER ALLTID BRICKANS ÖVERHÄNG (0.61.0, #259). Hörnbrickorna sticker ut över rutnätets kant, och
          // rullytan klipper det som går utanför; förebild 7 visar brickan hel. Överhänget växer när rutan blir smalare, och rutan blir
          // smalare när marginalen växer, så marginalen räknas ur samma tal som brickan (`kantluft`). Från 640 px finns inga brickor.
          // ⛔ MARGINALEN LIGGER PÅ BARNEN, INTE PÅ RULLYTAN (lifehub.app#1055, CP 2026-12-01 på iPhone). Med marginalen här låg den
          // klistrade veckodagsraden innanför den, och rullytan klipper först vid sin egen kant: den valda rutan (`scale-[1.05]`) och
          // hörnbrickorna syntes i remsan bredvid raden, där radens bakgrund inte når. Nu täcker raden hela bredden med sin `bg-canvas`,
          // och procenten i `kantluft` räknas mot samma bredd som förut (rullytan utan marginal är lika bred som sin förälder).
          className={cx("ops-tona relative bg-canvas", FULL_HEIGHT_CLASSES)}
        >
          {/* ⛔ Klistrad veckodagsrad, med veckonumrets kolumn när den är på (SS `CalView.jsx:124-138`). */}
          <div ref={huvudRef} className={cx("sticky top-0 z-(--z-sticky) grid gap-1 bg-canvas px-(--ops-kantluft) pt-1 pb-2 sm:gap-1.5 sm:px-1", gridKlass)}>
            {veckonummer ? <span className="py-1 text-center text-liten font-semibold text-ink-muted">{o.veckokort}</span> : null}
            {weekdayNames(locale).map((d) => (
              <span key={d} className="py-1 text-center text-liten font-medium uppercase tracking-widest text-ink-muted sm:text-hjalp">
                {d}
              </span>
            ))}
          </div>

          {!harPoster && emptyText ? <p className="m-0 px-(--ops-kantluft) pb-3 text-etikett text-ink-muted sm:px-1">{emptyText}</p> : null}

          <div className={cx("flex flex-col gap-8 px-(--ops-kantluft) sm:px-1", FULL_HEIGHT_LUFT)}>
            {list.map(({ ar, month }) => {
              const isCurrentMonth = `${ar}-${String(month + 1).padStart(2, "0")}` === idagManad;
              const rows = monthGrid(ar, month);

              return (
                <div key={`${ar}-${month}`} ref={isCurrentMonth ? todayRef : null} data-kalender-manad={`${ar}-${String(month + 1).padStart(2, "0")}`}>
                  <h3 className="m-0 mt-2 mb-3 text-titel capitalize text-ink font-display sm:text-sida">
                    {monthNames(locale)[month]} {ar}
                  </h3>

                  <div className="flex flex-col gap-1 sm:gap-1.5">
                    {rows.map((row, i) => {
                      const nycklar = row.map((day) => (day === null ? null : dateKey(ar, month, day)));
                      const bitar = bandIVecka(nycklar, rutPoster);
                      // ⛔ PLATS PER DAG, inte per vecka (0.106.0): bara en dag som ett band täcker reserverar plats under siffran.
                      const filerPerDag = reserveradeFiler(bitar);
                const doldaPerDag = doldaBand(bitar);
                      const forsta = row.find((d) => d !== null);
                      const veckodagar = /** @type {string[]} */ (nycklar.filter(Boolean));
                      const helaVeckan = veckodagar.length > 0 && veckodagar.every((d) => chosen.includes(d));
                      // ⛔ RADENS SPÅR ÄR MINST 80 PX OCH VÄXER MED RUTORNA (0.106.0, `sm:auto-rows`): golvet SS har som `min-h-20` på varje
                      // ruta, flyttat hit så att en ruta vars innehåll är högre än proportionen kan göra raden högre i stället för att
                      // rinna ut ur sig. Se `Dagruta`. Under 640 px har rutorna ingen minsta höjd (proportionen ensam).
                      return (
                        <div
                          key={i}
                          data-veckorad=""
                          className={cx("relative grid gap-1 sm:auto-rows-[minmax(5rem,auto)] sm:gap-1.5 [--ops-bandtopp:1.75rem] sm:[--ops-bandtopp:2.25rem]", gridKlass)}
                        >
                          {veckonummer ? (
                            <button
                              type="button"
                              data-veckonummer=""
                              aria-pressed={helaVeckan}
                              aria-label={o.valjVecka.replace("{n}", String(forsta ? isoVecka(ar, month, forsta) : ""))}
                              onClick={() => setValda((f) => valjVecka(f, veckodagar))}
                              className={cx(
                                "flex cursor-pointer items-start justify-center rounded-md pt-2 text-meta font-semibold tabular-nums hover:bg-hover",
                                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                                helaVeckan ? "bg-accent-subtle text-accent" : "text-ink-muted",
                              )}
                            >
                              {o.veckokort}{forsta ? isoVecka(ar, month, forsta) : ""}
                            </button>
                          ) : null}
                          <Band bitar={bitar.filter((b) => b.fil < RADER_I_RUTAN)} veckonummer={veckonummer} />
                          {row.map((day, j) => {
                            if (day === null) return <div key={`tom-${i}-${j}`} aria-hidden="true" className="aspect-[1/1.1]" />;
                            const dayKey = dateKey(ar, month, day);
                            const pa = byKey.get(dayKey) || [];
                            const paRuta = rutaPerDag.get(dayKey) || [];
                            const ram = ramDagar.get(dayKey);
                            const appDekor = dagdekor ? dagdekor(dayKey) : undefined;
                            return (
                              <Dagruta
                                key={dayKey}
                                day={day}
                                dayKey={dayKey}
                                entries={pa}
                                markerade={paRuta.filter((e) => !arBand(e))}
                                spann={paRuta.filter((e) => typeof e.endDate === "string" && e.endDate > e.date)}
                                enkla={paRuta.filter((e) => !(typeof e.endDate === "string" && e.endDate > e.date))}
                                isToday={dayKey === todayDayKey}
                                forbi={dayKey < todayDayKey}
                                chosen={chosen.includes(dayKey)}
                                forhand={!!svep && svep.has(dayKey)}
                                sok={traffDagar ? (traffDagar.has(dayKey) ? "traff" : "miss") : ""}
                                bandhojd={bandplats(filerPerDag[j])}
                          bandfiler={filerPerDag[j]}
                          doldaBand={doldaPerDag[j]}
                                pekare={pekareFor(dayKey)}
                                dekor={ram && !(appDekor && appDekor.ram) ? { ...appDekor, ...ram.dekor } : appDekor}
                                sprak={String(locale).toLowerCase().startsWith("en") ? "en" : undefined}
                              />
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          {/* ⛔ LUFT UNDER SISTA MÅNADEN SÅ HÖG SOM DAGPANELEN, BARA UNDER 1024 PX: panelen flyter över rutnätet, och utan
              luften går de sista raderna inte att rulla fram ovanför den (SS-appen `paddingBottom: DAY_PANEL_HEIGHT`). */}
          {platsOppen ? <div aria-hidden="true" data-panelluft="" style={{ height: Math.max(0, panelHojd - under) }} className="lg:hidden" /> : null}
        </div>
        )}

        {/* ⛔ `absolute` I KOLUMNENS HÖRN, inte `sticky` i flödet: knappen hör till rutnätet och ska stå still medan det
            rullar under den. Pilen pekar åt det håll idag ligger (SS `CalView.jsx:176-194`). */}
        {/* ⛔ MITT ÖVER RUTNÄTET, MÖRK, OCH OVANFÖR DAGPANELEN NÄR DEN ÄR ÖPPEN (0.37.0), som SS-appen: pillret "Idag" med pil
            flyter centrerat över rutnätet. 0.36.0 hade det i hörnet nere till höger, där det hamnade ovanpå korten. */}
        {showBack && !arVecka ? (
          <button
            type="button"
            data-idagknapp=""
            onClick={() => toToday("smooth")}
            style={{ bottom: platsOppen && panelHojd > 0 ? panelHojd - 16 - under : 16 }}
            className={cx(
              "ops-contrast-panel absolute left-1/2 z-(--z-sticky) flex min-h-11 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full bg-contrast-panel px-4 text-etikett font-semibold text-ink shadow-md lg:bottom-4!",
              "hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            )}
          >
            <span aria-hidden="true">{direction === "upp" ? "↑" : "↓"}</span>
            {o.idag}
          </button>
        ) : null}
      </div>

      {/*
        ⛔ SAMMA NOD I BÅDA LÄGENA. Under 1024 px: FLYTER ÖVER rutnätets nedre del (0.37.0, se huvudet), utan egen bakgrund,
        så hög som sitt innehåll, högst `DAGPANEL_TAK` av ytan och först då med egen rullning; rullytan får lika mycket luft i botten så att sista raden går att nå.
        Från 1024 px: en kolumn på 300 px, 360 från 1280.
      */}
      <div
        ref={panelRef}
        data-dagpanel-plats=""
        style={/** @type {import("react").CSSProperties} */ ({ "--ops-dagpanel-max": `${Math.round(ytan * DAGPANEL_TAK)}px`, "--fullhojd-under": `${under}px` })}
        className={cx(
          // ⛔ Från 1024 px står dagpanelen i kolumnen till höger, där mikrofonen står på datorn: den får samma luft i botten (cllp/lifehub.app#1360).
          "shrink-0 lg:w-75 lg:overflow-visible lg:pb-(--talk-reserv-botten) xl:w-90",
          // ⛔ Med den flytande raden går panelen ända ned till skärmens kant och rullar bakom kapslarna, med deras höjd som luft (cllp/lifehub.app#1351).
          platsOppen && !arVecka && "max-lg:absolute max-lg:inset-x-0 max-lg:bottom-[calc(-1.5rem_-_var(--fullhojd-under,0px))] max-lg:z-(--z-sticky) max-lg:max-h-[calc(var(--ops-dagpanel-max)_+_var(--fullhojd-under,0px))] max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:pb-[var(--fullhojd-under,0px)]",
        )}
      >
        {titt ? (
          <Snabbtitt
            dayKey={titt}
            alla={allaPerDag.get(titt) || []}
            synliga={synligaId}
            onClose={() => setTitt(null)}
            locale={locale}
            oppna={oppnaHandelse ? (id) => { setTitt(null); oppnaHandelse(id); } : null}
            oppnaExtern={oppnaExtern}
            lasbara={lasbara}
            ramar={ramarForDag(titt)}
          />
        ) : null}
        {panelOppen ? (
          <DayPanel
            days={days}
            statusWords={statusWords}
            onClose={() => setValda([])}
            onTaBort={(n) => setValda((f) => f.filter((x) => x !== n))}
            oversikt={veckoOversikt}
            onSkapa={skapa}
            locale={locale}
            arMin={arMin}
            oppna={oppnaHandelse}
            oppnaExtern={oppnaExtern}
            lasbara={lasbara}
            langtryck={langtryckForPost}
            ramarForDag={ramarForDag}
            lager={daglager ? daglager(days.map((d) => d.dayKey)) : null}
          />
        ) : titt ? null : (
          /* ⛔ BARA PÅ BREDA SKÄRMAR. Kolumnen finns redan där och är tom, så en rad om vad den är till för kostar
              ingenting. På telefon finns ingen kolumn att förklara. */
          <p className="m-0 hidden rounded-md border border-dashed border-line p-3 text-etikett text-ink-muted lg:block">
            {o.tips}
          </p>
        )}
      </div>
      {/* ⛔ LÄSPANELEN FÖR EN EXTERN HÄNDELSE (0.134.0). En dialog över kalendern, så att urval, månad och filter står kvar under den. Se `OpsExternPanel`. */}
      <OpsExternPanel
        post={externPost}
        onStang={() => setExternId(null)}
        sprak={sprakKalender}
        kopieraTill={kopieraTill}
        onKopiera={onKopiera}
        knapprad={externKnapprad}
      />
      {/* ⛔ PANELEN FÖR EN RAD MED EN KÄLLA (0.145.0, #446): samma sorts dialog över kalendern, med källans knappar och Dela längst ned. Se `OpsRadPanel`. */}
      <OpsRadPanel
        rad={radPost}
        form="kalender"
        radkallor={radkallorK}
        onStang={() => setRadId(null)}
        statusWords={statusWords}
        sprak={sprakKalender}
      />
    </section>
  );
}
