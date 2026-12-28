/**
 * Väntar ut appens svar utan att tolka det. Ett löfte väntas in (och faller det faller även detta), värdet kastas.
 * För anrop genom `OpsBekrafta`, där ett eget `false` betyder "stäng inte" (cllp/lifehub.app#1840).
 *
 * @param {unknown} svar
 * @returns {Promise<void> | undefined}
 */
export function utanSvar(svar) {
  return svar && typeof (/** @type {any} */ (svar).then) === "function" ? /** @type {Promise<unknown>} */ (svar).then(() => {}) : undefined;
}
