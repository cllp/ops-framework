import { useEffect, useRef } from "react";
import { arUndantaget } from "./useSidsvep.js";

/**
 * De två gesterna som öppnar gruppkolumnen utan Meny: svepet åt höger nere på skärmen och draget på gruppikonen (cllp/ops-framework#685).
 * Långtrycket på Meny är den tredje vägen och går genom `useLangtryck`, samma krok som alla andra långtryck i raden.
 *
 * ══ ⛔ SVEPET BÖRJAR EN BIT IN, I NEDRE TREDJEDELEN ═══════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-12-04 00.20: "Men finns det nåt sätt man kan nå den utan att behöva navigera med en andra hand med tummen?" Och 00.30, beslutet:
 * "Ja svep till höger nånstans, men inte kanten." Kanten är upptagen: på Android betyder ett svep från kanten tillbaka i hela telefonen,
 * och i Safari på webben likaså. Därför räknas ett svep bara när det börjar minst `KANTSVEP_MARGINAL_PX` in från vänsterkanten. Och bara
 * i nedre tredjedelen, där tummen ligger när telefonen hålls i en hand: högre upp är det en sida som rullas eller läses, och ett svep där
 * är oftare ett försök att rulla en rad i sidled än ett försök att byta grupp.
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
/** Var på skärmen ett svep måste börja, som andel av höjden uppifrån: nedre tredjedelen. */
export const KANTSVEP_NEDRE_ANDEL = 2 / 3;
/*
 * ══ ⛔ DEN FLADDRAR INTE UPP AV MISSTAG ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-12-04 08.40, när kolumnen skulle byggas klart: "vi måste se till att den inte fladdrar upp för mkt av misstag." Prototypen öppnade
 * mitt i rörelsen, så fort fingret gått 48 px åt höger (samma gräns som Dagens byte av dag). Med tummen på en lista som rullas räcker en
 * sned rörelse på några centimeter, och då öppnades kolumnen innan fingret lyfts. Nu krävs alla fyra:
 *   1. **Längre:** minst `KANTSVEP_MIN_PX` åt höger, en och en halv gång Dagens svep.
 *   2. **Rakare:** vågrätt minst `KANTSVEP_RIKTNING` gånger det lodräta, och aldrig mer än `KANTSVEP_LODRAT_TOLERANS_PX` lodrätt på vägen.
 *      Rullar sidan under tiden räknas det inte heller: då var rörelsen en rullning.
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
  return dx >= KANTSVEP_MIN_PX && dx > KANTSVEP_RIKTNING * Math.abs(dy) && ms <= KANTSVEP_MAX_MS;
}
/** Hur länge efter ett drag klicket från samma tryck sväljs. */
const DRAG_KLICK_MS = 600;
/** Det som äger en tryckgest själv och aldrig ska bli början på ett svep: TALK-knappen håller och glider. */
const EGEN_GEST = '[data-talk-knapp], [data-ops-sidsvep], [role="dialog"]';

/** Från `lg` är gruppanelen framme, och kolumnen behövs inte. @returns {boolean} */
function bredSkarm() {
  try {
    return typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1024px)").matches;
  } catch {
    return false;
  }
}

/**
 * Får ett svep som börjar här öppna kolumnen? Exporterad för proven.
 * @param {{ x: number, y: number, hojd: number, mal: EventTarget | null }} start
 * @returns {boolean}
 */
export function kanBorjaKantsvep({ x, y, hojd, mal }) {
  if (x < KANTSVEP_MARGINAL_PX) return false;
  if (y < hojd * KANTSVEP_NEDRE_ANDEL) return false;
  if (!(mal instanceof Element)) return false;
  if (mal.closest(EGEN_GEST)) return false;
  if (arUndantaget(mal, null)) return false;
  return true;
}

/**
 * Svepet åt höger i nedre tredjedelen. Lyssnar på dokumentet medan `pa` är sant.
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
      if (e.touches.length !== 1 || bredSkarm()) return;
      if (Date.now() < sparrTill) return;
      // ⛔ Ett ark, en panel eller kolumnen själv är redan öppen: svepet hör till den.
      if (document.querySelector('[role="dialog"]')) return;
      const t = e.touches[0];
      if (!kanBorjaKantsvep({ x: t.clientX, y: t.clientY, hojd: window.innerHeight, mal: e.target })) return;
      start = { x: t.clientX, y: t.clientY, t: Date.now(), rull: window.scrollY, sx: t.clientX, sy: t.clientY };
    };
    const flytt = (/** @type {TouchEvent} */ e) => {
      if (!start) return;
      if (e.touches.length !== 1) {
        start = null;
        return;
      }
      const t = e.touches[0];
      // Rullar sidan, eller går fingret för långt lodrätt, var det en rullning, och den blir inget svep längre fram i samma rörelse.
      if (Math.abs(t.clientY - start.y) > KANTSVEP_LODRAT_TOLERANS_PX || window.scrollY !== start.rull) {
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
      if (arKantsvep({ dx: s.sx - s.x, dy: s.sy - s.y, ms: Date.now() - s.t })) senaste.current();
    };
    const avbryt = () => {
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
