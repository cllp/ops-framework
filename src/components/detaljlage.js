import { createContext, isValidElement, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * DETALJLÄGET PÅ TELEFON (cllp/lifehub.app#1468, CP 2026-12-18).
 *
 * ══ ⛔ VARFÖR DET FINNS ═════════════════════════════════════════════════════════════════════════════════
 *
 * Skalet har två lägen på telefonbredd (under `md`). ÖVERSIKT (Idag, listan i Meddelanden, Bibliotek, kalenderns månad) är som förut: toppraden,
 * gruppknappen och bottenraden syns. DETALJ (en öppen chatt, en händelse, ett ärende, en fil) behöver ytan: bottenraden och den flytande
 * TALK-knappen försvinner, och toppraden blir en smal rad med tillbaka, rubrik (med en rad under) och högst två åtgärder. Inget streck under
 * raden. CP: "Ingen helskärmsknapp. Ramverket får i stället ett detaljläge som standard." På dator (`md` och uppåt) ändras ingenting, eftersom
 * detaljen redan visas i en panel bredvid listan.
 *
 * ⛔ VYN SÄGER DET, SKALET RITAR. Vyn vet att den visar en detalj, skalet äger raderna. Därför ett hook som vyn anropar medan den visar en detalj
 * (`useOpsDetaljlage`), i stället för en prop som varje vy ska skicka uppåt genom skalet. Samma mönster som `useSkapaPanelStatus`: utanför ett
 * skal gör anropet ingenting, så en vy som ritas för sig är oförändrad.
 *
 * ⛔ EN DETALJ I TAGET. Skalet har en plats. Visar två vyer samtidigt en detalj vinner den som anropade senast, och den förra tar över igen när
 * den senare lämnar detaljen.
 *
 * ⛔ ÅTGÄRDERNA ÄR BESKRIVNINGAR, INTE ELEMENT. Skalet ritar knapparna (en storlek, en träffyta, samma fokusring), vyn säger vad de heter, vilken
 * ikon de har och vad de gör. Knapparnas `onClick` läses ur vyns senaste rendering, så en återrendering som bara byter funktion registrerar inte om.
 *
 * @typedef {object} OpsDetaljAtgard
 * @property {string} etikett Knappens namn för skärmläsare och tooltip.
 * @property {import("react").ReactElement} ikon Ikonen, ett element.
 * @property {() => void} onClick
 * @property {boolean} [pressed] `aria-pressed`, för en knapp som växlar.
 * @property {boolean} [expanded] `aria-expanded`, för en knapp som öppnar något.
 *
 * @typedef {object} OpsDetaljlage
 * @property {string} titel Rubriken: samtalets namn, händelsens titel.
 * @property {string} [undertitel] En rad under rubriken, till exempel "6 medlemmar".
 * @property {() => void} onTillbaka Vad pilen gör: tillbaka till listan.
 * @property {string} tillbakaEtikett Pilens namn ("Tillbaka"), på appens språk.
 * @property {OpsDetaljAtgard[]} [atgarder] Högst två.
 *
 * @typedef {object} DetaljPost Det skalet håller: vyns beskrivning med anropen lästa ur senaste rendering.
 * @property {string} nyckel
 * @property {string} titel
 * @property {string | undefined} undertitel
 * @property {string} tillbakaEtikett
 * @property {() => void} onTillbaka
 * @property {OpsDetaljAtgard[]} atgarder
 */

export const DETALJ_MAX_ATGARDER = 2;

/** Tailwinds `md`, samma tal som `OpsPanel` och `OpsMeddelanden`: under 48rem är skärmen en telefon. */
const SMAL_SKARM = "(max-width: 47.99rem)";

/**
 * @typedef {{ smal: boolean, registrera: (post: DetaljPost) => () => void }} DetaljStod
 * @type {import("react").Context<DetaljStod | null>}
 */
export const OpsDetaljlageKontext = createContext(/** @type {DetaljStod | null} */ (null));

/** Skalets stöd, eller `null` utanför ett skal. För ramverkets egna vyer som anpassar sig (`OpsMeddelanden`). */
export function useDetaljStod() {
  return useContext(OpsDetaljlageKontext);
}

/**
 * Är skärmen en telefon? `false` där webbläsaren inte kan svara (jsdom utan `matchMedia`, serverrendering): då är allt som förut.
 * @returns {boolean}
 */
export function useSmalSkarm() {
  const las = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(SMAL_SKARM).matches;
  const [smal, setSmal] = useState(las);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const fraga = window.matchMedia(SMAL_SKARM);
    const lyssna = () => setSmal(fraga.matches);
    lyssna();
    if (typeof fraga.addEventListener === "function") {
      fraga.addEventListener("change", lyssna);
      return () => fraga.removeEventListener("change", lyssna);
    }
    fraga.addListener?.(lyssna);
    return () => fraga.removeListener?.(lyssna);
  }, [setSmal]);
  return smal;
}

/**
 * @param {unknown} d
 * @param {string} namn
 * @returns {asserts d is OpsDetaljlage}
 */
export function kontrolleraDetaljlage(d, namn = "useOpsDetaljlage") {
  if (d == null || typeof d !== "object") throw new Error(`${namn}: ange ett objekt { titel, onTillbaka, tillbakaEtikett } (eller null när vyn inte visar en detalj).`);
  const o = /** @type {Record<string, unknown>} */ (d);
  if (typeof o.titel !== "string" || o.titel.trim() === "") throw new Error(`${namn}: titel ska vara en icke-tom sträng (rubriken i den smala raden).`);
  if (o.undertitel !== undefined && typeof o.undertitel !== "string") throw new Error(`${namn}: undertitel ska vara en sträng.`);
  if (typeof o.onTillbaka !== "function") throw new Error(`${namn}: onTillbaka ska vara en funktion (vad pilen gör).`);
  if (typeof o.tillbakaEtikett !== "string" || o.tillbakaEtikett.trim() === "") throw new Error(`${namn}: tillbakaEtikett ska vara en icke-tom sträng, pilens namn på appens språk.`);
  if (o.atgarder !== undefined) {
    if (!Array.isArray(o.atgarder)) throw new Error(`${namn}: atgarder ska vara en lista.`);
    if (o.atgarder.length > DETALJ_MAX_ATGARDER) throw new Error(`${namn}: högst ${DETALJ_MAX_ATGARDER} åtgärder i den smala raden, du gav ${o.atgarder.length}. Lägg resten i vyn.`);
    for (const a of o.atgarder) {
      if (a == null || typeof a !== "object") throw new Error(`${namn}: varje åtgärd ska vara ett objekt { etikett, ikon, onClick }.`);
      if (typeof a.etikett !== "string" || a.etikett.trim() === "") throw new Error(`${namn}: varje åtgärd behöver en etikett (knappen har ingen text).`);
      if (!isValidElement(a.ikon)) throw new Error(`${namn}: ikon på åtgärden "${a.etikett}" ska vara ett React-element.`);
      if (typeof a.onClick !== "function") throw new Error(`${namn}: onClick på åtgärden "${a.etikett}" ska vara en funktion.`);
      if (a.pressed !== undefined && typeof a.pressed !== "boolean") throw new Error(`${namn}: pressed på åtgärden "${a.etikett}" ska vara boolean.`);
      if (a.expanded !== undefined && typeof a.expanded !== "boolean") throw new Error(`${namn}: expanded på åtgärden "${a.etikett}" ska vara boolean.`);
    }
  }
}

/**
 * En vy säger att den visar en detalj, så att skalet byter till detaljläget på telefon (cllp/lifehub.app#1468).
 *
 * Anropa med beskrivningen medan detaljen visas och med `null` (eller ingenting) när vyn visar sin översikt. Hooket tar tillbaka sitt anrop när
 * vyn försvinner. Fel form kastar, som skalets egna propar.
 *
 * @param {OpsDetaljlage | null | undefined | false} detalj
 * @returns {boolean} Sant när skalet faktiskt visar detaljläget (ett skal finns och skärmen är en telefon). Vyn döljer då sin egen rubrikrad,
 *   som skalets smala rad har tagit över. Utanför ett skal, och på dator, är svaret `false` och vyn är oförändrad.
 */
export function useOpsDetaljlage(detalj) {
  const stod = useContext(OpsDetaljlageKontext);
  if (detalj) kontrolleraDetaljlage(detalj);
  const senaste = useRef(/** @type {OpsDetaljlage | null} */ (detalj || null));
  senaste.current = detalj || null;
  const nyckel = detalj
    ? JSON.stringify([detalj.titel, detalj.undertitel ?? null, detalj.tillbakaEtikett, (detalj.atgarder ?? []).map((a) => [a.etikett, a.pressed ?? null, a.expanded ?? null])])
    : null;
  const registrera = stod?.registrera;
  // ⛔ LAYOUTEFFEKT, INTE EFFEKT (cllp/lifehub.app#1736). Skalet byter rad och bottenluft när detaljen lämnar, och bytet är ett tillstånd som sätts här.
  // Ur en vanlig effekt ritades det om för sig, efter att vyn redan stod framme: sidan var 69 px för kort (68 px bottenluft, 1 px topprad) när rullningen
  // återställdes. Den som stod längst ned i Idag kom 69 px fel och blev kvar där, varje gång med webbläsarens bakåt och ibland med Tillbaka (mätt i
  // Chromium 390 px: 20 av 20, och 18 av 70 under last). Ur en layouteffekt ritas skalet om i samma svep, före bildrutan.
  useLayoutEffect(() => {
    if (!registrera || nyckel === null) return undefined;
    const nu = /** @type {OpsDetaljlage} */ (senaste.current);
    // ⛔ Anropen läses ur den senaste renderingen, så att en ny funktion i varje rendering inte registrerar om detaljen.
    return registrera({
      nyckel,
      titel: nu.titel,
      undertitel: nu.undertitel,
      tillbakaEtikett: nu.tillbakaEtikett,
      onTillbaka: () => senaste.current?.onTillbaka(),
      atgarder: (nu.atgarder ?? []).map((a, i) => ({ ...a, onClick: () => senaste.current?.atgarder?.[i]?.onClick() })),
    });
  }, [registrera, nyckel]);
  return Boolean(stod?.smal && detalj);
}
