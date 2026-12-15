import { useEffect, useState } from "react";

/**
 * Plats åt den flytande mikrofonen på datorn (cllp/lifehub.app#1351 och #1360).
 *
 * ══ ⛔ HÄNDELSEN ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
 * Grok, 2026-12-15 (#1360): i agentens samtal vid 1024 och 1280 px låg den runda TALK-knappen nere till höger (`data-ops-flytande-talk`,
 * skalets flytande rad från 768 px) ovanpå Skicka, och ett tryck mitt på Skicka träffade TALK. Vid 1440 och 390 px var Skicka fri: det
 * avgörs av hur långt skrivfältets högerkant står från fönstrets, alltså av fönstrets bredd och kolumnens.
 *
 * ⛔ EN RESERVATION, INTE ETT Z-INDEX. En knapp som läggs ovanför mikrofonen döljer mikrofonen i stället. Raden som skulle hamna under
 * mikrofonen (skrivfältet, en knapprad, ett blads fot) mäter sig mot mikrofonens ruta och får en tom yta sist i raden, lika bred som det
 * den annars hade haft under mikrofonen plus luft. Står raden inte vid mikrofonen är ytan 0, så att ingen rad förlorar bredd i onödan.
 *
 * Ytan mäts om när raden byter storlek, när fönstret gör det och när något rullar (en klistrad rad flyttar sig då). Raden ändrar inte sin
 * egen ruta av ytan (den ligger inuti raden), så mätningen svänger inte.
 */

/** Händelsen på `window` när den flytande mikrofonen kommer eller går (`OpsAppShell`). */
export const MIKROFON_HANDELSE = "ops-flytande-talk";

/** Luften mellan raden och mikrofonen, i px. */
const LUFT = 8;

/**
 * Hur mycket av radens högra del som skulle ligga under mikrofonen, plus luft. 0 när ingen mikrofon syns eller raden inte når den.
 * @param {DOMRect | { top: number, bottom: number, left: number, right: number }} rad
 * @param {Document} [doc]
 */
export function undanMikrofonenPx(rad, doc = typeof document === "undefined" ? undefined : document) {
  const mikrofon = doc?.querySelector("[data-ops-flytande-talk]");
  if (!mikrofon) return 0;
  const m = mikrofon.getBoundingClientRect();
  if (!(m.width > 0 && m.height > 0)) return 0;
  const krock = rad.bottom > m.top - LUFT && rad.top < m.bottom + LUFT && rad.right > m.left - LUFT;
  return krock ? Math.ceil(rad.right - (m.left - LUFT)) : 0;
}

/**
 * Bredden på ytan en rad lägger sist för att hålla sig undan mikrofonen.
 * @param {{ current: HTMLElement | null }} ref Raden.
 * @returns {number}
 */
export function useUndanMikrofonen(ref) {
  const [bredd, setBredd] = useState(0);
  // ⛔ ELEMENTET, INTE BARA REF-OBJEKTET (som `useFullHeight`, #525): raden kan monteras efter kroken, i en dialog som öppnas eller en rad som
  // ritas när något blir klart, och då ska mätningen börja på den.
  const [el, setEl] = useState(/** @type {HTMLElement | null} */ (null));
  useEffect(() => {
    if (ref.current !== el) setEl(ref.current);
  });
  useEffect(() => {
    if (!el || typeof window === "undefined") {
      setBredd(0);
      return undefined;
    }
    let ram = 0;
    const mat = () => {
      ram = 0;
      const b = undanMikrofonenPx(el.getBoundingClientRect());
      setBredd((f) => (f === b ? f : b));
    };
    const planera = () => {
      if (ram) return;
      ram = typeof requestAnimationFrame === "function" ? requestAnimationFrame(mat) : 0;
      if (!ram) mat();
    };
    mat();
    window.addEventListener("resize", planera);
    window.addEventListener("scroll", planera, true);
    // Skalet säger till när mikrofonen kommer eller går (`OpsAppShell`), så att en rad som ritades före den mäter om.
    window.addEventListener(MIKROFON_HANDELSE, planera);
    const obs = typeof ResizeObserver === "function" ? new ResizeObserver(planera) : null;
    obs?.observe(el);
    return () => {
      window.removeEventListener("resize", planera);
      window.removeEventListener("scroll", planera, true);
      window.removeEventListener(MIKROFON_HANDELSE, planera);
      obs?.disconnect();
      if (ram && typeof cancelAnimationFrame === "function") cancelAnimationFrame(ram);
    };
  }, [el]);
  return bredd;
}
