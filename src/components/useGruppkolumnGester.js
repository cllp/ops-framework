import { useEffect, useRef } from "react";
import { arUndantaget } from "./useSidsvep.js";

/**
 * De två gesterna som öppnar gruppkolumnen utan Meny: svepet åt höger en bit in från kanten och draget på gruppikonen (cllp/ops-framework#685).
 * Långtrycket på Meny är den tredje vägen och går genom `useLangtryck`, samma krok som alla andra långtryck i raden.
 *
 * ══ ⛔ SVEPET BÖRJAR EN BIT IN, VAR SOM HELST PÅ HÖJDEN ══════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-12-04 00.20: "Men finns det nåt sätt man kan nå den utan att behöva navigera med en andra hand med tummen?" Och 00.30, beslutet:
 * "Ja svep till höger nånstans, men inte kanten." Kanten är upptagen: på Android betyder ett svep från kanten tillbaka i hela telefonen,
 * och i Safari på webben likaså. Därför räknas ett svep bara när det börjar minst `KANTSVEP_MARGINAL_PX` in från vänsterkanten.
 *
 * ⛔ INGEN GRÄNS PÅ HÖJDEN (0.311.0). Till 0.310.0 räknades svepet bara i nedre tredjedelen, som förslaget 00.20 sa. Beslutet 00.30 sa
 * "nånstans", och CP 2026-12-10 i telefonen: "Svep till höger funkar inte." Ett svep mitt på skärmen, där tummen landar när telefonen hålls
 * i en hand och sidan läses, gjorde ingenting alls. Skydden mot att den fladdrar upp av misstag (nedan) är rörelsens form, inte var den börjar.
 *
 * ⛔ SVEPET LYSSNAR PÅ `touch*`, INTE PÅ `pointer*`. Sidan har `touch-action: auto`, och då skickar webbläsaren `pointercancel` så fort en
 * rörelse liknar en panorering: svepet hade försvunnit innan det räknats. `touchmove` fortsätter komma medan sidan rullar. Ytor som själva
 * äger ett vågrätt svep (`useSidsvep`, `OpsSvepRad`, ett fält, en rad som rullar i sidled) behåller det: samma lista som `useSidsvep` läser
 * (`arUndantaget`), plus `data-ops-sidsvep` på ytan själv. Dagen byter dag med ett svep åt höger, och där vinner Dagen.
 *
 * ⛔ BARA UNDER 1024 PX. Från `lg` står gruppanelen framme som en kolumn, och då finns inget att öppna.
 *
 * ══ ⛔ DRAGET PÅ GRUPPIKONEN ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * Ärendets första förslag (CP 00.10: "fälla ut grupplista från väster") var att dra gruppikonen uppe till vänster åt höger. Efter 00.20 är
 * den inte längre huvudvägen, eftersom tummen på samma hand inte når dit, men den står kvar som en extra väg. Ett vanligt tryck öppnar arket
 * Byt grupp som i dag (00.10: "Byta grupp är bra som idag"): därför sväljs bara klicket som hör till ett drag.
 */

/** Hur långt in från vänsterkanten ett svep måste börja. Androids och Safaris tillbaka-svep börjar inom kanten. */
export const KANTSVEP_MARGINAL_PX = 24;
/*
 * ══ ⛔ DEN FLADDRAR INTE UPP AV MISSTAG ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-12-04 08.40, när kolumnen skulle byggas klart: "vi måste se till att den inte fladdrar upp för mkt av misstag." Prototypen öppnade
 * mitt i rörelsen, så fort fingret gått 48 px åt höger (samma gräns som Dagens byte av dag). Med tummen på en lista som rullas räcker en
 * sned rörelse på några centimeter, och då öppnades kolumnen innan fingret lyfts. Nu krävs alla fyra:
 *   1. **Längre:** minst `KANTSVEP_MIN_PX` åt höger, en och en halv gång Dagens svep.
 *   2. **Rakare:** vågrätt minst `KANTSVEP_RIKTNING` gånger det lodräta, och aldrig mer än `KANTSVEP_LODRAT_TOLERANS_PX` lodrätt på vägen.
 *      Rullar sidan mer än lika mycket under tiden räknas det inte heller: då var rörelsen en rullning.
 *      ⛔ SIDAN FÅR RULLA LITE (0.311.0). Till 0.310.0 räckte en enda pixels rullning för att svepet skulle släppas (`scrollY !== start`).
 *      I Chrome låser ett nästan vågrätt drag rullningen i sidled (mätt: 0 px rullning under ett svep 160 åt höger och 12 ned,
 *      check-skalyta 6b), så sidan står still och svepet gick igenom i alla prov. Hypotes, inte mätt i telefon: Safari och WKWebView på
 *      iPhone låser inte, sidan följer fingrets lodräta del några pixlar för en tumme som går i en båge, och svepet släpptes. Det mäts
 *      med `data-ops-kantsvep` nedan (`nej:rullade`). Gränsen för rullningen är samma som för fingret, så en riktig rullning släpps ändå.
 *   3. **Rappt och avslutat:** svepet räknas först när fingret lyfts, och bara om det tog högst `KANTSVEP_MAX_MS`. Ett långsamt drag över
 *      skärmen är någon som läser eller markerar, inte ett svep.
 *   4. **Inte direkt igen:** när kolumnen har stängts öppnar inget svep den förrän `KANTSVEP_SPARR_MS` har gått. Annars kunde svepet
 *      åt vänster som stängde den, följt av handens väg tillbaka, öppna den igen.
 * Långtrycket på Meny och draget på gruppikonen är redan avsiktliga startpunkter. Draget kräver ändå längre och rakare än förut.
 */
/** Så långt åt höger ett svep måste gå. Dagens byte av dag kräver 48 px (`SIDSVEP_MIN_X`), kolumnen mer. */
export const KANTSVEP_MIN_PX = 72;
/** Hur många gånger det vågräta måste vara det lodräta. Dagens svep kräver två gånger. */
export const KANTSVEP_RIKTNING = 3;
/** Så långt lodrätt fingret får gå på vägen innan rörelsen räknas som en rullning. */
export const KANTSVEP_LODRAT_TOLERANS_PX = 24;
/** Så länge ett svep får ta, från att fingret sätts ned tills det lyfts. */
export const KANTSVEP_MAX_MS = 800;
/** Så länge efter att kolumnen stängts som inget svep öppnar den igen. */
export const KANTSVEP_SPARR_MS = 800;
/** Så långt åt höger gruppikonen ska dras innan kolumnen öppnas. Kortare än svepet, eftersom ikonen redan är en avsiktlig startpunkt. */
export const DRAG_MIN_PX = 48;

/**
 * Är rörelsen ett svep som öppnar kolumnen? Exporterad för proven.
 * @param {{ dx: number, dy: number, ms: number }} r @returns {boolean}
 */
export function arKantsvep({ dx, dy, ms }) {
  return varforInte({ dx, dy, ms }) === null;
}
/** Hur länge efter ett drag klicket från samma tryck sväljs. */
const DRAG_KLICK_MS = 600;
/** Det som äger en tryckgest själv och aldrig ska bli början på ett svep: TALK-knappen håller och glider. */
const EGEN_GEST = '[data-talk-knapp], [data-ops-sidsvep], [role="dialog"]';
/** Ett lager som svepet ska ge vika för när det syns. */
const LAGER = '[role="dialog"], [role="alertdialog"]';

/**
 * Syns elementet? `checkVisibility` där den finns (Safari från 17.4, Chrome från 105), annars `display: none` uppåt och `visibility` på
 * elementet (jsdom har ingen `checkVisibility`). @param {Element} el @returns {boolean}
 */
function syns(el) {
  if (typeof (/** @type {any} */ (el).checkVisibility) === "function") return /** @type {any} */ (el).checkVisibility({ visibilityProperty: true });
  for (let n = /** @type {Element | null} */ (el); n; n = n.parentElement) {
    if (getComputedStyle(n).display === "none") return false;
  }
  return getComputedStyle(el).visibility !== "hidden";
}

/**
 * Står ett ark, en panel eller kolumnen själv öppen? Då hör svepet till den. Exporterad för proven.
 * ⛔ BARA ETT LAGER SOM SYNS (0.311.0). Till 0.310.0 räckte vilket `[role="dialog"]` som helst i DOM:en, också ett som låg kvar dolt
 * (`hidden`, `display: none`), och då gjorde svepet ingenting på någon sida så länge det låg där.
 * @param {ParentNode} [rot] @returns {boolean}
 */
export function oppetLager(rot = document) {
  return [...rot.querySelectorAll(LAGER)].some(syns);
}

/**
 * ══ ⛔ VARFÖR SVEPET INTE ÖPPNADE, PÅ `<html data-ops-kantsvep>` ══════════════════════════════════════════════════════════════════════════
 *
 * Svepet mäts i Chrome med låtsade fingrar, och där gick det igenom medan det inte gjorde någonting på CP:s iPhone (2026-12-10). Det som skiljer
 * en riktig tumme och en riktig WebKit går bara att se i telefonen. Därför skriver kroken sitt senaste beslut på `<html>`, med rörelsens mått:
 * `oppnade dx=118 dy=6 ms=240`, eller `nej:<skäl>` med samma mått där de finns. Skälen: `kanten`, `egen-gest`, `lager`, `sparr`, `bred`,
 * `fingrar`, `lodratt`, `rullade`, `kort`, `snett`, `langsamt` och `avbrutet` (`touchcancel`, systemet tog gesten). Läses i Safaris
 * webbinspektör med `document.documentElement.dataset.opsKantsvep`. Det är bara en rad text: inget ritas, inget skickas.
 */
const SPAR = "opsKantsvep";
/** @param {string} besked */
function spara(besked) {
  try {
    document.documentElement.dataset[SPAR] = besked;
  } catch {
    // Ett beslut som inte kan skrivas ska aldrig stoppa svepet.
  }
}
/** @param {number} dx @param {number} dy @param {number} ms */
const matt = (dx, dy, ms) => `dx=${Math.round(dx)} dy=${Math.round(dy)} ms=${Math.round(ms)}`;

/**
 * Varför öppnar rörelsen inte kolumnen? `null` när den gör det. Samma villkor som `arKantsvep`, i den ordning de prövas.
 * @param {{ dx: number, dy: number, ms: number }} r @returns {null | "kort" | "snett" | "langsamt"}
 */
function varforInte({ dx, dy, ms }) {
  if (dx < KANTSVEP_MIN_PX) return "kort";
  if (!(dx > KANTSVEP_RIKTNING * Math.abs(dy))) return "snett";
  if (ms > KANTSVEP_MAX_MS) return "langsamt";
  return null;
}

/** Från `lg` är gruppanelen framme, och kolumnen behövs inte. @returns {boolean} */
function bredSkarm() {
  try {
    return typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1024px)").matches;
  } catch {
    return false;
  }
}

/**
 * Får ett svep som börjar här öppna kolumnen? `null` när det får, annars skälet. Ingen gräns på höjden (0.311.0, se huvudet).
 * @param {{ x: number, mal: EventTarget | null }} start
 * @returns {null | "kanten" | "egen-gest"}
 */
function varforInteHar({ x, mal }) {
  if (x < KANTSVEP_MARGINAL_PX) return "kanten";
  if (!(mal instanceof Element)) return "egen-gest";
  if (mal.closest(EGEN_GEST)) return "egen-gest";
  if (arUndantaget(mal, null)) return "egen-gest";
  return null;
}

/**
 * Får ett svep som börjar här öppna kolumnen? Exporterad för proven.
 * @param {{ x: number, mal: EventTarget | null }} start
 * @returns {boolean}
 */
export function kanBorjaKantsvep(start) {
  return varforInteHar(start) === null;
}

/**
 * Svepet åt höger, en bit in från kanten. Lyssnar på dokumentet medan `pa` är sant.
 * @param {{ pa: boolean, onSvep: () => void }} val
 */
export function useKantsvep({ pa, onSvep }) {
  const senaste = useRef(onSvep);
  senaste.current = onSvep;
  /** Var `pa` falskt förra gången? Då har kolumnen varit öppen, och spärren börjar när den stängs. */
  const varAv = useRef(false);
  useEffect(() => {
    if (!pa || typeof document === "undefined") {
      varAv.current = true;
      return undefined;
    }
    // ⛔ Spärren efter stängningen (punkt 4 ovan). Inte vid första monteringen: då har inget stängts.
    const sparrTill = varAv.current ? Date.now() + KANTSVEP_SPARR_MS : 0;
    varAv.current = false;
    /** @type {null | { x: number, y: number, t: number, rull: number, sx: number, sy: number }} */
    let start = null;
    const ner = (/** @type {TouchEvent} */ e) => {
      start = null;
      if (e.touches.length !== 1) return spara("nej:fingrar");
      if (bredSkarm()) return spara("nej:bred");
      if (Date.now() < sparrTill) return spara("nej:sparr");
      // ⛔ Ett ark, en panel eller kolumnen själv står öppen och syns: svepet hör till den.
      if (oppetLager()) return spara("nej:lager");
      const t = e.touches[0];
      const skal = varforInteHar({ x: t.clientX, mal: e.target });
      if (skal) return spara(`nej:${skal} x=${Math.round(t.clientX)} y=${Math.round(t.clientY)}`);
      start = { x: t.clientX, y: t.clientY, t: Date.now(), rull: window.scrollY, sx: t.clientX, sy: t.clientY };
      return undefined;
    };
    const flytt = (/** @type {TouchEvent} */ e) => {
      if (!start) return;
      if (e.touches.length !== 1) {
        start = null;
        spara("nej:fingrar");
        return;
      }
      const t = e.touches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      // Går fingret för långt lodrätt, eller rullar sidan mer än så, var det en rullning, och den blir inget svep längre fram i samma rörelse.
      if (Math.abs(dy) > KANTSVEP_LODRAT_TOLERANS_PX) {
        spara(`nej:lodratt ${matt(dx, dy, Date.now() - start.t)}`);
        start = null;
        return;
      }
      const rull = window.scrollY - start.rull;
      if (Math.abs(rull) > KANTSVEP_LODRAT_TOLERANS_PX) {
        spara(`nej:rullade ${matt(dx, dy, Date.now() - start.t)} rull=${Math.round(rull)}`);
        start = null;
        return;
      }
      start.sx = t.clientX;
      start.sy = t.clientY;
    };
    // ⛔ Räknas när fingret lyfts, med senaste läget ur `touchmove` (`touchend` har inga `touches` kvar).
    const slapp = () => {
      const s = start;
      start = null;
      if (!s) return;
      const r = { dx: s.sx - s.x, dy: s.sy - s.y, ms: Date.now() - s.t };
      const skal = varforInte(r);
      spara(`${skal ? `nej:${skal}` : "oppnade"} ${matt(r.dx, r.dy, r.ms)}`);
      if (!skal) senaste.current();
    };
    const avbryt = () => {
      if (start) spara(`nej:avbrutet ${matt(start.sx - start.x, start.sy - start.y, Date.now() - start.t)}`);
      start = null;
    };
    document.addEventListener("touchstart", ner, { passive: true });
    document.addEventListener("touchmove", flytt, { passive: true });
    document.addEventListener("touchend", slapp, { passive: true });
    document.addEventListener("touchcancel", avbryt, { passive: true });
    return () => {
      document.removeEventListener("touchstart", ner);
      document.removeEventListener("touchmove", flytt);
      document.removeEventListener("touchend", slapp);
      document.removeEventListener("touchcancel", avbryt);
    };
  }, [pa]);
}

/**
 * Draget åt höger på en knapp. Ger händelser att sprida på knappen; utan `onDraHoger` inga alls, och knappen beter sig som förut.
 * @param {(() => void) | null | undefined} onDraHoger
 * @returns {{ aktiv: boolean, handelser: Record<string, (e: any) => void> }}
 */
export function useDraHoger(onDraHoger) {
  const senaste = useRef(onDraHoger);
  senaste.current = onDraHoger;
  const dragit = useRef(/** @type {number | null} */ (null));
  const stada = useRef(/** @type {null | (() => void)} */ (null));
  useEffect(() => () => stada.current?.(), []);
  if (typeof onDraHoger !== "function") return { aktiv: false, handelser: {} };
  return {
    aktiv: true,
    handelser: {
      onPointerDown: (e) => {
        dragit.current = null;
        if (e.button !== undefined && e.button !== 0) return;
        stada.current?.();
        const sx = e.clientX;
        const sy = e.clientY;
        const flytt = (/** @type {PointerEvent} */ ev) => {
          const dx = ev.clientX - sx;
          const dy = ev.clientY - sy;
          if (dx >= DRAG_MIN_PX && dx > KANTSVEP_RIKTNING * Math.abs(dy)) {
            dragit.current = Date.now();
            stada.current?.();
            senaste.current?.();
          }
        };
        const slapp = () => stada.current?.();
        stada.current = () => {
          document.removeEventListener("pointermove", flytt);
          document.removeEventListener("pointerup", slapp);
          document.removeEventListener("pointercancel", slapp);
          stada.current = null;
        };
        document.addEventListener("pointermove", flytt);
        document.addEventListener("pointerup", slapp);
        document.addEventListener("pointercancel", slapp);
      },
      // ⛔ Klicket som hör till draget öppnar inte arket Byt grupp ovanpå kolumnen. Ett klick utan drag går alltid fram.
      onClickCapture: (e) => {
        const nar = dragit.current;
        if (nar === null) return;
        dragit.current = null;
        if (Date.now() - nar > DRAG_KLICK_MS) return;
        e.preventDefault();
        e.stopPropagation();
      },
    },
  };
}
