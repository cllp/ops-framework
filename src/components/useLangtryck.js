import { useEffect, useRef } from "react";
import { LANGTRYCK_HALLNING_MS, LANGTRYCK_MS } from "../lib/apparark.js";

/**
 * Långtrycket: EN logik för raden i `OpsAtgardsblad` och för ikonerna i skalets rader (0.103.0).
 *
 * ⛔ HÄNDELSEN: CP 2026-10-14, "kör" på förslaget att ett långtryck på ikonerna i menyraden skapar i den modulen (Kalender ger
 * Ny händelse, gruppikonen Ny grupp). Logiken fanns redan i `OpsAtgardsblad`: hålltiden ur `apparark.js`, rörelsetoleransen och
 * släppskyddet som lifehub.app#226 tog fram. En kopia i bottenraden hade varit den tredje (TALK har sin egen i `useTalk`, app-arket
 * en fjärde i `ArkRuta`), och tre kopior av samma gest glider isär i hålltid och i vad som händer med klicket efteråt. Därför är
 * logiken flyttad hit, och `OpsAtgardsblad` använder den här kroken i stället för sin egen.
 *
 * Vad kroken gör, i den ordning det händer:
 *   - Ett tryck med vänster knapp eller ett finger startar en timer på `LANGTRYCK_MS`. Rör sig pekaren mer än 8 px avbryts den.
 *   - När tiden nåtts anropas `onLangtryck`, och klicket som webbläsaren skickar när fingret lyfts sväljs (`onClickCapture`). Ett
 *     långtryck på en länk hade annars både öppnat genvägen och navigerat.
 *   - `iSlappet` och `stoppaSlappet` är släppskyddet: ett tidsfönster efter att fingret lyfts, inom vilket ett klick på det som
 *     nyss öppnats inte räknas. Det är `OpsAtgardsblad`s menyrader som behöver det, se dess filhuvud.
 *   - ⛔ TANGENTBORDET: Shift+F10 och tangenten ContextMenu öppnar samma sak (granskningen av PR 383, MÅSTE 1). Före 0.103.0 öppnade
 *     Enter på bottenradens plus skapa-listan. När plusset blev en mikrofon startade Enter TALK, och listan gick bara att nå med ett
 *     långtryck, alltså inte alls utan pekare under 768 px (också när en dator zoomar 200 %). Shift+F10 och ContextMenu är
 *     kontextmenyns tangenter i alla plattformar, och ett långtryck är telefonens kontextmeny. `kortkommando` är tangentens namn för
 *     `aria-keyshortcuts`. Tangenten sätter inget släppskydd: inget finger lyfts, så nästa Enter i det som öppnats ska räknas. Den
 *     `contextmenu` som webbläsaren skickar efter tangenten stoppas, så att dess egen meny inte läggs ovanpå.
 *   - Utan `onLangtryck` ger kroken inga händelser alls. ⛔ EN GENVÄG UTAN MOTTAGARE SKA INTE GÅ ATT HÅLLA IN: med tomma händelser
 *     och utan `LANGTRYCK_KLASS` beter sig ytan exakt som innan, med länkens vanliga förhandsvisning och kontextmeny.
 */

/** Hur länge efter att fingret lyfts som klicket från samma tryck ignoreras. Klicket kommer inom några tiotal millisekunder. */
export const SLAPP_SKYDD_MS = 400;
/** Ett släpp som aldrig kom (avbruten gest, förlorad händelse) håller inte spärren längre än så här efter att trycket nåddes. */
export const SLAPP_SKYDD_TAK_MS = 2000;
/** Tangenten som öppnar det ett långtryck öppnar, i den form `aria-keyshortcuts` tar. ContextMenu fungerar också, men saknas på Mac. */
export const KORTKOMMANDO = "Shift+F10";
/** Inom så lång tid efter tangenten räknas en `contextmenu` som webbläsarens svar på den (Windows skickar den när tangenten släpps). */
const TANGENT_MENY_MS = 1000;

/** Är tangenten kontextmenyns: Shift+F10 eller ContextMenu? @param {any} e @returns {boolean} */
export function arKontextTangent(e) {
  if (e.key === "ContextMenu") return true;
  return e.key === "F10" && e.shiftKey === true && !e.ctrlKey && !e.altKey && !e.metaKey;
}

/** Rörelse som avbryter ett långtryck. Ett finger som ligger still darrar några pixlar, ett som rullar flyttar sig mer. */
const RORELSE_PX = 8;

/**
 * Klasserna på en yta som går att hålla in: iOS visar ingen förhandsvisning av länken (`-webkit-touch-callout: none`) och
 * markerar inte ordet under fingret. ⛔ Bara på en yta med en genväg: på en vanlig länk är förhandsvisningen webbläsarens, och
 * den ska vara kvar.
 */
export const LANGTRYCK_KLASS = "select-none [-webkit-touch-callout:none]";

/**
 * ⛔ #685: ETT FINGER SOM HÅLLER SER ATT DET HÅLLER. Vibrationen (`haptik`) finns bara på Android: Safari har ingen `navigator.vibrate`, och i
 * iPhone syntes ingenting medan tummen låg kvar. Ikonen dämpas medan den trycks, så att den som håller ser att trycket tagits emot innan det som
 * långtrycket öppnar dyker upp. Flyttad hit ur `OpsBottomNav` i 0.329.0 (lifehub.app#1349), så att verktygen i bubblan, på sidan Verktyg och i
 * verktygsbladet visar samma sak som bottenraden. Bara på en yta som har ett långtryck.
 */
export const LANGTRYCK_SYNS = "active:opacity-60 transition-transform data-[haller]:scale-[0.97] data-[haller]:opacity-60";

/**
 * (#1340 skiva 2) Bara hållningen, utan `active:` och utan egen `transition`: för en yta som redan har en egen övergång och ett eget tryckläge (kalenderns dagruta, som tonas av valet och
 * dras över). Samma två klasser som `LANGTRYCK_SYNS` bär.
 */
export const LANGTRYCK_HALLNING = "data-[haller]:scale-[0.97] data-[haller]:opacity-60";

/** Attributet kroken sätter på ytan medan den hålls in, från `LANGTRYCK_HALLNING_MS` tills fingret lyfts. `LANGTRYCK_SYNS` ritar det. */
export const HALLER_ATTRIBUT = "data-haller";

/**
 * ⛔ MEDAN ETT FINGER HÅLLER MARKERAR SIDAN INGENTING (CP 2026-12-29, SessionStudio på iPhone: "Långpress på mikrofon markerar i web"). Mikrofonen själv
 * gick inte att markera, men då letar iOS upp närmaste text som går, markerade den och lade Kopiera och Slå upp ovanpå plusmenyn. En klass på
 * knappen räcker därför inte: hela sidan är omarkerbar från att fingret läggs ned tills det lyfts. Attributet står på `<html>` och ritas i `tokens.css`.
 */
export const HALLER_SIDAN = "data-ops-haller";

/** Tar bort en markering som webbläsaren hunnit göra. */
function slappMarkering() {
  try {
    window.getSelection?.()?.removeAllRanges();
  } catch {
    // En webbläsare utan markering att ta bort har inget att släppa.
  }
}

/**
 * En kort vibration när genvägen öppnas, där webbläsaren har den (Android). Safari har ingen `navigator.vibrate`, och då händer
 * inget: att den saknas är ingen felväg, och ett kast hade stoppat genvägen den bara skulle bekräfta.
 */
export function vibrera() {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(10);
  } catch {
    // En webbläsare som spärrar vibrationen (en ram utan tillstånd) har ändå öppnat genvägen.
  }
}

/**
 * @param {object} val
 * @param {(() => void) | null | undefined} val.onLangtryck Det långtrycket öppnar. Utan den: inga händelser.
 * @param {boolean} [val.hogerklick] Ett högerklick öppnar samma sak (raden i `OpsAtgardsblad`, där musen inte har något långtryck).
 *   Utan: kontextmenyn stoppas bara medan ett tryck pågår, så att högerklick med mus på en länk fungerar som förut (ny flik).
 * @param {(mal: EventTarget | null) => boolean} [val.hoppaOver] Ett tryck som börjar på det här målet räknas inte (⋮ i raden).
 * @param {boolean} [val.haptik] Vibrera när långtrycket nås. Förval falskt.
 * @param {boolean} [val.utanMus] (0.151.0, granskningen av PR 458, fynd 5) Ett tryck med musen startar ingen timer. Ett långsamt musklick (över hålltiden) är annars ett långtryck, och den som
 *   bara tvekade ett ögonblick fick genvägen i stället för raden. Förval falskt: bottenradens ikoner och skapa-genvägen har ingen annan musväg än Shift+F10, så där är musens långtryck kvar.
 *   Sätt den bara där musen har en egen väg (`hogerklick`, en knapp). Pekare av typen touch och pen räknas som fingrar.
 * @param {number} [val.rorelsePx] (#1340 skiva 2) Hur långt pekaren får röra sig innan trycket avbryts. Förval 8 px, som förut. TALK-knappen skickar `Infinity`: den är `touch-none` och hålls in medan man pratar, och en tumme som rullar över 8 px fick förut fortsätta spela in. Med kroken som timer hade ett släpp efter en sådan rörelse blivit ett vanligt tryck (Skapa).
 * @returns {{ aktiv: boolean, handelser: Record<string, (e: any) => void>, kortkommando: string | undefined, iSlappet: () => boolean, stoppaSlappet: (e: any) => void }}
 */
export function useLangtryck({ onLangtryck, hogerklick = false, hoppaOver, haptik = false, utanMus = false, rorelsePx = RORELSE_PX }) {
  const langt = useRef(false);
  /**
   * ⛔ SLÄPPSKYDDET ÄR ETT TIDSFÖNSTER OCH INGET TILLSTÅND (granskningen av PR 364). Klick inom `SLAPP_SKYDD_MS` efter att fingret
   * lyfts ignoreras, och ett klick efter det går alltid fram. Ett tillstånd som släpptes först av ett klick hade svalt nästa riktiga
   * tryck när släppet landade någon annanstans. `oppnad` och `slappt` är millisekunder (`Date.now()`); `slappt` är `null` tills
   * fingret lyfts.
   */
  const slappSkydd = useRef(/** @type {null | { oppnad: number, slappt: number | null }} */ (null));
  const timer = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null));
  const pagar = useRef(false);
  const stada = useRef(/** @type {null | (() => void)} */ (null));
  /** När tangenten senast öppnade genvägen (`Date.now()`), så att kontextmenyn som följer den kan stoppas. */
  const tangentTid = useRef(/** @type {number | null} */ (null));
  const senaste = useRef(onLangtryck);
  senaste.current = onLangtryck;
  /**
   * ⛔ #1340: SYNLIG HÅLLNING UTAN OMRITNING. Efter `LANGTRYCK_HALLNING_MS` sätts `data-haller` direkt på ytan (DOM, inget tillstånd), och det tas bort när fingret lyfts, trycket
   * avbryts eller ytan försvinner. På iPhone finns ingen vibration, så detta är den enda återkoppling ett finger som håller kan få. Ett tryck som släpps före gränsen syns inte alls.
   */
  const hallTimer = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null));
  const hallYta = useRef(/** @type {Element | null} */ (null));
  const sidanHalls = useRef(false);
  const slappHallning = () => {
    if (sidanHalls.current) document.documentElement.removeAttribute(HALLER_SIDAN);
    sidanHalls.current = false;
    if (hallTimer.current) clearTimeout(hallTimer.current);
    hallTimer.current = null;
    hallYta.current?.removeAttribute(HALLER_ATTRIBUT);
    hallYta.current = null;
  };

  // ⛔ En yta som försvinner mitt i ett tryck (navigering, ett ark som stängs) får inte öppna något efteråt.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      slappHallning();
      stada.current?.();
    },
    [],
  );

  /** Ska ett klick just nu ignoreras som släppet efter långtrycket? */
  const iSlappet = () => {
    const s = slappSkydd.current;
    if (!s) return false;
    const nu = Date.now();
    if (s.slappt === null) return nu - s.oppnad < SLAPP_SKYDD_TAK_MS;
    return nu - s.slappt < SLAPP_SKYDD_MS;
  };
  /** Klick som kommer i släppet stoppas innan de når en knapp. @param {any} e */
  const stoppaSlappet = (e) => {
    if (!iSlappet()) return;
    e.preventDefault();
    e.stopPropagation();
  };

  if (typeof onLangtryck !== "function") return { aktiv: false, handelser: {}, kortkommando: undefined, iSlappet, stoppaSlappet };

  const utlos = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    langt.current = true;
    slappSkydd.current = { oppnad: Date.now(), slappt: null };
    if (haptik) vibrera();
    if (sidanHalls.current) slappMarkering();
    senaste.current?.();
  };

  /** @param {any} e */
  const ner = (e) => {
    // jsdom saknar PointerEvent, och där kan `button` saknas. Ett tryck utan knapp är ett finger.
    if (e.button !== undefined && e.button !== 0) return;
    if (utanMus && e.pointerType === "mouse") return;
    if (hoppaOver && hoppaOver(e.target)) return;
    langt.current = false;
    pagar.current = true;
    stada.current?.();
    const startX = e.clientX;
    const startY = e.clientY;
    timer.current = setTimeout(utlos, LANGTRYCK_MS);
    slappHallning();
    // Musen markerar bara när den dras, så det gäller fingret och pennan.
    if (e.pointerType !== "mouse") {
      sidanHalls.current = true;
      document.documentElement.setAttribute(HALLER_SIDAN, "");
    }
    const yta = e.currentTarget instanceof Element ? e.currentTarget : null;
    if (yta) {
      hallYta.current = yta;
      hallTimer.current = setTimeout(() => {
        hallTimer.current = null;
        yta.setAttribute(HALLER_ATTRIBUT, "");
      }, LANGTRYCK_HALLNING_MS);
    }
    const move = (/** @type {PointerEvent} */ ev) => {
      // ⛔ EFTER ATT LÅNGTRYCKET NÅTTS AVBRYTER RÖRELSE INGENTING: fingret ligger kvar, och släppet ska mätas när det kommer.
      if (langt.current) return;
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > rorelsePx) slapp();
    };
    const slapp = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      pagar.current = false;
      slappHallning();
      // Klicket efter släppet kommer i en senare händelse. Fönstret räknas från släppet, inte från att långtrycket nåddes.
      if (slappSkydd.current && slappSkydd.current.slappt === null) slappSkydd.current = { ...slappSkydd.current, slappt: Date.now() };
      stada.current?.();
    };
    stada.current = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", slapp);
      document.removeEventListener("pointercancel", slapp);
      stada.current = null;
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", slapp);
    document.addEventListener("pointercancel", slapp);
  };

  return {
    aktiv: true,
    kortkommando: KORTKOMMANDO,
    handelser: {
      onPointerDown: ner,
      /** @param {any} e */
      onKeyDown: (e) => {
        if (!arKontextTangent(e)) return;
        if (hoppaOver && hoppaOver(e.target)) return;
        e.preventDefault();
        tangentTid.current = Date.now();
        senaste.current?.();
      },
      /** @param {any} e */
      onContextMenu: (e) => {
        // Kontextmenyn som webbläsaren skickar efter Shift+F10 eller ContextMenu: genvägen är redan öppnad av tangenten.
        if (tangentTid.current !== null && Date.now() - tangentTid.current < TANGENT_MENY_MS) {
          tangentTid.current = null;
          e.preventDefault();
          return;
        }
        // ⛔ ETT TRYCK SOM PÅGÅR HAR REDAN SIN EGEN GENVÄG (granskningen av PR 458, fynd 2). Android skickar `contextmenu` mitt i ett fingertryck, och med `hogerklick` anropades genvägen
        // då en gång av kontextmenyn och en gång av timern: en genväg som växlar (visa bara) tog ut sig själv. Under ett pågående tryck gäller därför alltid det här, `hogerklick` eller inte:
        // kontextmenyn stoppas, och väntar timern fortfarande öppnas genvägen nu, en gång (`utlos` stoppar timern). Har den redan gått är det bara kontextmenyn som stoppas.
        if (pagar.current) {
          e.preventDefault();
          if (timer.current) utlos();
          return;
        }
        if (hogerklick) {
          e.preventDefault();
          // Kontextmenyn kan komma EFTER att fingret lyfts (släppskyddet gäller då fortfarande): genvägen har redan öppnats av långtrycket, och ett andra anrop vore samma dubbelgång.
          if (!iSlappet()) senaste.current?.();
          return;
        }
        // Ett högerklick med mus startar inget tryck (`ner` släpper bara vänster knapp förbi) och får sin vanliga meny.
      },
      /** @param {any} e */
      onClickCapture: (e) => {
        if (!langt.current) return;
        langt.current = false;
        e.preventDefault();
        e.stopPropagation();
      },
    },
    iSlappet,
    stoppaSlappet,
  };
}
