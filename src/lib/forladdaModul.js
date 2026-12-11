/**
 * Gemensam, avbrytbar förladdning efter första vyn. Fel visas av den lata ytans felgräns när den öppnas.
 * @param {() => Promise<unknown>} ladda
 * @returns {() => void}
 */
export function forladdaModul(ladda) {
  /** @type {any} */
  const f = typeof window === "undefined" ? null : window;
  if (!f) return () => {};
  const start = () => {
    ladda().catch(() => {});
  };
  if (typeof f.requestIdleCallback === "function") {
    const id = f.requestIdleCallback(start, { timeout: 4000 });
    return () => f.cancelIdleCallback?.(id);
  }
  const id = f.setTimeout(start, 1500);
  return () => f.clearTimeout(id);
}

