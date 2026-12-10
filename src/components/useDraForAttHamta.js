import { useRef } from "react";

/**
 * En avsiktlig lodrät dragning från rullningens början, bara på telefon.
 * Kalenderns horisontella markering och vanliga rullning ska inte hämta om.
 * @param {(() => void) | undefined} onHamta
 * @param {boolean} hamtar
 */
export function useDraForAttHamta(onHamta, hamtar) {
  const start = useRef(/** @type {{ x: number, y: number } | null} */ (null));
  return {
    /** @param {import("react").TouchEvent<HTMLElement>} e */
    onTouchStart(e) {
      start.current = null;
      if (!onHamta || hamtar || window.innerWidth >= 768 || window.scrollY > 0 || e.touches.length !== 1) return;
      const target = e.target;
      if (!(target instanceof Element) || target.closest("button,a,input,textarea,select,[role=dialog]")) return;
      for (let el = /** @type {Element | null} */ (target); el; el = el.parentElement) {
        if (el.scrollTop > 0) return;
      }
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchCancel() { start.current = null; },
    /** @param {import("react").TouchEvent<HTMLElement>} e */
    onTouchMove(e) { if (e.touches.length !== 1) start.current = null; },
    /** @param {import("react").TouchEvent<HTMLElement>} e */
    onTouchEnd(e) {
      const fran = start.current;
      start.current = null;
      if (!fran || hamtar || e.touches.length !== 0 || e.changedTouches.length !== 1) return;
      const till = e.changedTouches[0];
      const dy = till.clientY - fran.y;
      if (dy >= 64 && Math.abs(till.clientX - fran.x) < dy / 2) onHamta?.();
    },
  };
}
