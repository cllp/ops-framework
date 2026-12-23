import { useEffect } from "react";
import { svepStangerHelskarm } from "../components/useHelskarm.js";
import { arTextfalt } from "./tangentbord.js";

/**
 * Sidan ligger still när ett textfält får fokus (cllp/lifehub.app#1315).
 *
 * ══ ⛔ HÄNDELSEN ═══════════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-12-13, en skärmbild från Kalendern i iPhone-appen: "Sök i kalendern får hela toppraden att skjutas ner." Fältet "Sök i kalendern" fick
 * fokus, och toppraden stod ungefär 140 px längre ned med en tom mörk remsa ovanför. Ingen CSS hos oss flyttar toppraden: mätt i Chromium ligger
 * den på 0 hela vägen, också när webbvyn krymper för tangentbordet.
 *
 * ⛔ VAD SOM ÄR LÄST I WEBKITS KÄLLA. På iPhone lägger WebKit varje textfält som får fokus mitt i den synliga ytan, också ett som redan syns
 * (`WKContentView _zoomToRevealFocusedElement`, `forceScroll` är sant för textfält på telefon). Målet räknas som fältets läge minus halva
 * ytan och har ingen undre gräns vid 0 (`WKWebView _zoomToFocusRect`). För ett fält högst upp blir det negativt: sidan dras ned. Med
 * `focus({ preventScroll: true })` går WebKit ur den vägen direkt.
 * ⛔ SLUTLEDNING, INTE MÄTT: att det är just den rullningen CP såg. Ingen iPhone finns där det här skrevs, och UIKits del av vägen är inte öppen källa.
 *
 * ══ TVÅ HALVOR ══════════════════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   1. VI ger fältet fokus (sökfältet som öppnas med ett tryck): `fokusera`, eller `ref={fokuseraVidVisning}` i stället för `autoFocus`.
 *      Reacts `autoFocus` anropar `focus()` utan val, så det attributet används inte i ramverket (`stilla-fokus-1315.test.jsx`).
 *   2. PERSONEN trycker i ett fält som redan står där (Sök, Meddelandens lista). Då är det webbläsaren som ger fokus, och valet går inte att
 *      skicka med. `useStillaVidFokus` i skalet lägger i stället tillbaka sidan om den flyttats medan tangentbordet kommer. Bara på iPhone och iPad.
 *
 * ⛔ BARA FÄLT I ÖVRE HALVAN. De syns ovanför tangentbordet där de står. Ett fält längre ned kan hamna under det, och då ska webbläsaren rulla.
 */

/** Så länge efter fokus räknas en flytt av sidan som tangentbordets och inte personens, i ms: animationen, skalets 0,2 s och marginal. */
export const STILLA_MS = 1500;

/**
 * Syns fältet där det står också när tangentbordet är uppe? Sant för ett fält som ligger helt i fönstrets övre halva.
 * @param {Element} el
 * @returns {boolean}
 */
export function synsOvanforTangentbordet(el) {
  const r = el.getBoundingClientRect();
  return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight / 2;
}

/**
 * Ger fältet fokus utan att sidan flyttas, om det syns där det står. Annars som `focus()`.
 * @param {HTMLElement | null | undefined} el
 */
export function fokusera(el) {
  if (!el) return;
  if (synsOvanforTangentbordet(el)) el.focus({ preventScroll: true });
  else el.focus();
}

/**
 * `ref` på ett fält som ska ha fokus när det visas, i stället för `autoFocus`. Samma funktion varje gång, så React anropar den bara när fältet kommer och går.
 * @param {HTMLElement | null} el
 */
export function fokuseraVidVisning(el) {
  fokusera(el);
}

/**
 * Skalets halva, en gång per sida: flyttas sidan medan tangentbordet kommer, fast fältet redan syntes, läggs den tillbaka där den stod.
 * Rör personen skärmen igen gäller rullningen den.
 */
export function useStillaVidFokus() {
  useEffect(() => {
    if (!svepStangerHelskarm()) return undefined;
    /** @type {{ falt: Element, y: number, till: number } | null} */
    let vakt = null;
    const slapp = () => {
      vakt = null;
    };
    const fokus = (/** @type {FocusEvent} */ e) => {
      const falt = e.target instanceof Element ? e.target : null;
      vakt = falt && arTextfalt(falt) && synsOvanforTangentbordet(falt) ? { falt, y: window.scrollY, till: Date.now() + STILLA_MS } : null;
    };
    const ratta = () => {
      if (!vakt) return;
      if (Date.now() > vakt.till || document.activeElement !== vakt.falt) return slapp();
      if (Math.abs(window.scrollY - vakt.y) >= 1) window.scrollTo(window.scrollX, vakt.y);
    };
    const vv = window.visualViewport;
    document.addEventListener("focusin", fokus);
    document.addEventListener("focusout", slapp);
    document.addEventListener("touchstart", slapp, { passive: true });
    window.addEventListener("scroll", ratta, { passive: true });
    window.addEventListener("resize", ratta);
    window.addEventListener("keyboardDidShow", ratta);
    vv?.addEventListener("resize", ratta);
    return () => {
      document.removeEventListener("focusin", fokus);
      document.removeEventListener("focusout", slapp);
      document.removeEventListener("touchstart", slapp);
      window.removeEventListener("scroll", ratta);
      window.removeEventListener("resize", ratta);
      window.removeEventListener("keyboardDidShow", ratta);
      vv?.removeEventListener("resize", ratta);
    };
  }, []);
}
