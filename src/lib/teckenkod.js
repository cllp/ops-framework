/*
 * Ett tecken ur dess nummer, för teckenreferenserna `&#229;` och `&#xE5;`.
 *
 * ⛔ ETT OGILTIGT NUMMER KASTAR ALDRIG (cllp/lifehub.app#884). `String.fromCodePoint` kastar över 0x10FFFF, och då gick en hel fil inte att öppna för
 * en enda referens. Noll, en surrogat och ett för stort tal blir U+FFFD, ersättningstecknet, som i en webbläsare.
 */

/** @param {number} kod */
export function teckenAvKod(kod) {
  const giltig = kod > 0 && kod <= 0x10ffff && !(kod >= 0xd800 && kod <= 0xdfff);
  return giltig ? String.fromCodePoint(kod) : "\uFFFD";
}
