import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

/**
 * NAVIGERINGEN GLIDER UNDAN NÄR MAN RULLAR (cllp/lifehub.app#1472, CP 2026-12-18).
 *
 * På telefon glider toppraden och bottenraden undan när man rullar ned i en vy som har valt det, och de kommer tillbaka när man rullar upp, som i
 * Safari. Kalenderns månad är först. På dator (`md` och uppåt) och i detaljläget ändras ingenting.
 *
 * ⛔ VYN VÄLJER, SKALET ÄGER. Vyn vet vilken yta som rullar, skalet äger raderna. Samma mönster som `useOpsDetaljlage`: utanför ett skal gör
 * anropet ingenting.
 *
 * ⛔ RIKTNINGEN KOMMER FRÅN GESTEN, ALDRIG FRÅN `scrollTop`. När raderna går undan blir rullytan högre, och nära listans slut flyttar webbläsaren då
 * själv `scrollTop`. Ett beslut ur skillnaden hade läst det som att personen rullade tillbaka, visat raderna, krympt ytan och gömt dem igen.
 * Därför räknas bara hjulet och fingret. `scroll` och `resize` ger inget beslut.
 *
 * ⛔ FOKUS SOM KOMMER AV ETT TRYCK VISAR INTE RADERNA. Ett tryck med musen ger knappen fokus redan när musknappen går ned. Visades raderna då flyttade
 * sig hela vyn en radhöjd innan musknappen släpptes, och klicket hamnade bredvid. Ett fält som får fokus visar raderna, och det gör tangentbordet
 * (`:focus-visible`, `keydown`). Av samma skäl får en knapp i toppraden som fått tillbaka fokus efter en stängd meny inte låsa raderna.
 */

/** Så långt åt samma håll innan raderna byter läge. Ett darrande finger ska inte räknas. */
const TROSKEL = 16;

const FALT = 'input,textarea,select,[contenteditable="true"]';

/** Öppna menyer, listor, dialoger och TALK:s yta (stoppknappen står i bottenraden). Panelerna räknas av `usePanelOppen` i skalet. */
const OPPET = [
  '[role="dialog"][data-state="open"]',
  "dialog[open]",
  "[data-ops-blad-oppet]",
  '[role="menu"]:not([hidden]):not([data-state="closed"])',
  '[role="listbox"]:not([hidden]):not([data-state="closed"])',
  "[data-ops-talk]",
].join(",");

/**
 * @typedef {{ registrera: (el: HTMLElement) => () => void }} SkrollStod
 * @type {import("react").Context<SkrollStod | null>}
 */
export const OpsSkrollNavigeringKontext = createContext(/** @type {SkrollStod | null} */ (null));

/**
 * En vy låter telefonens navigering glida undan när dess rullyta rullas nedåt.
 * @param {import("react").RefObject<HTMLElement | null>} ref Elementet som faktiskt rullar.
 * @param {boolean} [pa] Falskt medan vyn inte vill ha det (ett annat läge, en öppen panel).
 */
export function useOpsNavigeringVidSkroll(ref, pa = true) {
  const stod = useContext(OpsSkrollNavigeringKontext);
  // Elementet och inte bara ref-objektet, av samma skäl som i `useFullHeight` (#525).
  const [el, setEl] = useState(/** @type {HTMLElement | null} */ (null));
  useEffect(() => {
    if (ref.current !== el) setEl(ref.current);
  });
  useEffect(() => (pa && el && stod ? stod.registrera(el) : undefined), [pa, el, stod]);
}

/** @param {Element | null} el */
function harTangentbordsfokus(el) {
  return el !== null && (el.matches(FALT) || el.matches(":focus-visible"));
}

/**
 * Skalets halva: äger om raderna är undan.
 * @param {boolean} smal Telefonbredd.
 * @param {boolean} blockerad En panel, en meny eller detaljläget är öppet.
 */
export function useSkrollNavigering(smal, blockerad) {
  const [el, setEl] = useState(/** @type {HTMLElement | null} */ (null));
  const [dold, setDold] = useState(false);
  const rot = useRef(/** @type {HTMLDivElement | null} */ (null));
  const stod = useMemo(
    () => ({
      registrera: (/** @type {HTMLElement} */ node) => {
        setEl(node);
        return () => setEl((nu) => (nu === node ? null : nu));
      },
    }),
    [],
  );

  // Toppradens verkliga höjd, säkra ytan inräknad. `tokens.css` drar bort den som negativ marginal, så att platsen blir innehållets.
  useEffect(() => {
    const huvud = rot.current?.querySelector("[data-ops-topprad]");
    if (!huvud) return undefined;
    const mat = () => rot.current?.style.setProperty("--ops-skroll-huvud", `${huvud.getBoundingClientRect().height}px`);
    mat();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(mat) : null;
    observer?.observe(huvud);
    return () => observer?.disconnect();
  }, [smal, blockerad]);

  const aktiv = smal && el !== null;

  useEffect(() => {
    setDold(false);
    if (!aktiv || blockerad || !el) return undefined;
    let x = 0;
    let y = 0;
    let summa = 0;
    const hinder = () => {
      const fokus = document.activeElement;
      return (
        document.querySelector(OPPET) !== null ||
        Boolean(fokus?.matches(FALT)) ||
        Boolean(fokus?.closest("[data-ops-topprad],[data-ops-bottenrad]") && harTangentbordsfokus(fokus))
      );
    };
    const visa = () => {
      summa = 0;
      setDold(false);
    };
    const riktning = (/** @type {number} */ delta) => {
      if (Math.sign(summa) !== Math.sign(delta)) summa = 0;
      summa += delta;
      if (Math.abs(summa) < TROSKEL) return;
      if (delta < 0) visa();
      // Står listan redan i sitt slut finns inget mer att läsa, och då är det ingen vits att gömma raderna.
      else if (el.scrollTop + el.clientHeight < el.scrollHeight - 1 && !hinder()) setDold(true);
    };
    const hjul = (/** @type {WheelEvent} */ e) => {
      // Ctrl och hjulet är zoom (också en nypning på en styrplatta).
      if (!e.ctrlKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) riktning(e.deltaY);
    };
    const start = (/** @type {TouchEvent} */ e) => {
      const t = e.touches[0];
      if (!t) return;
      x = t.clientX;
      y = t.clientY;
      summa = 0;
    };
    const flytta = (/** @type {TouchEvent} */ e) => {
      const t = e.touches[0];
      if (!t || e.touches.length !== 1) return;
      const dx = x - t.clientX;
      const dy = y - t.clientY;
      x = t.clientX;
      y = t.clientY;
      if (Math.abs(dy) > Math.abs(dx)) riktning(dy);
    };
    const fokus = (/** @type {FocusEvent} */ e) => {
      if (e.target instanceof Element && harTangentbordsfokus(e.target)) visa();
    };
    const observer =
      typeof MutationObserver === "function"
        ? new MutationObserver(() => {
            if (rot.current?.hasAttribute("data-ops-skroll-dold") && hinder()) visa();
          })
        : null;
    observer?.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-state", "data-ops-blad-oppet"] });
    el.addEventListener("wheel", hjul, { passive: true });
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", flytta, { passive: true });
    document.addEventListener("focusin", fokus);
    document.addEventListener("keydown", visa);
    return () => {
      observer?.disconnect();
      el.removeEventListener("wheel", hjul);
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", flytta);
      document.removeEventListener("focusin", fokus);
      document.removeEventListener("keydown", visa);
    };
  }, [el, aktiv, blockerad]);

  return { stod, rot, aktiv, dold: dold && aktiv && !blockerad };
}
