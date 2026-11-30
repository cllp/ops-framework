import { fireEvent } from "@testing-library/react";

/**
 * Dra en rad i Biblioteket från sitt grepp till en plats i panelen, med pekhändelser som `useKortdragning` (lifehub.app#988, CP 2026-11-30).
 *
 * jsdom har ingen layout och ingen `PointerEvent`. Provet ger en, och `elementFromPoint` svarar med platsen provet pekar på. Hur greppet och kopian SER UT mäts i
 * webbläsaren, inte här.
 */
export function pekhandelser() {
  if (typeof window.PointerEvent === "undefined") {
    class PointerEventPolyfill extends MouseEvent {
      /** @param {string} type @param {PointerEventInit} [init] */
      constructor(type, init = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 1;
        this.pointerType = init.pointerType ?? "mouse";
      }
    }
    // @ts-ignore jsdom saknar den
    window.PointerEvent = PointerEventPolyfill;
  }
}

/** @param {HTMLElement} el */
const pekaPa = (el) => {
  // @ts-ignore jsdom har ingen, provet sätter den
  document.elementFromPoint = () => el;
};

/**
 * Tar greppet på raden. Svarar med `over(plats)` och `slapp(plats)`.
 * @param {HTMLElement} rad raden (`[data-bibliotek-kort]`)
 */
export function taGreppet(rad) {
  const grepp = /** @type {HTMLElement | null} */ (rad.querySelector("[data-bibliotek-grepp]"));
  if (!grepp) throw new Error("Raden har inget grepp.");
  fireEvent.pointerDown(grepp, { pointerId: 1, button: 0, clientX: 300, clientY: 300 });
  return {
    /** @param {HTMLElement} plats */
    over(plats) {
      pekaPa(plats);
      fireEvent.pointerMove(window, { pointerId: 1, clientX: 500, clientY: 300 });
    },
    /** @param {HTMLElement} plats */
    slapp(plats) {
      pekaPa(plats);
      fireEvent.pointerUp(window, { pointerId: 1, clientX: 500, clientY: 300 });
      // @ts-ignore
      delete document.elementFromPoint;
    },
  };
}
