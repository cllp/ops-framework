/**
 * Byggstenar för att söka i en text utan att tiden växer med kvadraten på längden (cllp/lifehub.app#884). Ren logik utan beroenden.
 *
 * ⛔ VARFÖR. Ett uttryck som `\[([^\]]+)\]\(` provas från varje `[`, och utan `]` läser varje försök till slutet. Tusentals `[` i en trasig fil
 * blir miljontals tecken att läsa, och en enda sådan fil låste fliken. Här söks varje tecken av ett slag en gång, och svaret återanvänds.
 */

/**
 * Var nästa träff för `monster` börjar, från `fran` och framåt, eller -1. Den senaste träffen sparas, så att frågor i stigande ordning
 * läser texten en gång.
 * ⛔ `fran` FÅR ALDRIG MINSKA förbi en tidigare fråga.
 * @param {string} s
 * @param {RegExp} monster med flaggan `g`
 * @returns {(fran: number) => number}
 */
export function nastaTraff(s, monster) {
  let senast = /** @type {number | null} */ (null);
  return (fran) => {
    if (senast === null || (senast >= 0 && senast < fran)) {
      monster.lastIndex = fran;
      const m = monster.exec(s);
      senast = m ? m.index : -1;
    }
    return senast;
  };
}

/**
 * Sökaren efter nästa `[` vid `fran` eller senare som kan bli `[etikett](adress)`: etiketten slutar vid första `]` på samma rad, `(` följer
 * direkt, och det första tecknet ur `adressStopp` därefter är `)`. Ger platsen för `[`, eller -1. Att etiketten eller adressen får vara tom
 * prövar anroparen (`minstaAdress`, och sitt eget uttryck).
 * @param {string} s
 * @param {RegExp} adressStopp med flaggan `g`: tecknen en adress inte går förbi, `)` inräknat
 * @param {number} minstaAdress så många tecken adressen minst ska ha
 * @returns {(fran: number) => number}
 */
export function klammerSokare(s, adressStopp, minstaAdress) {
  const etikettSlut = nastaTraff(s, /[\]\n]/g);
  const adressSlut = nastaTraff(s, adressStopp);
  return (fran) => {
    let p = s.indexOf("[", fran);
    while (p >= 0) {
      const slut = etikettSlut(p + 1);
      if (slut < 0) return -1;
      if (s[slut] === "]" && s[slut + 1] === "(") {
        const a = adressSlut(slut + 2);
        if (a >= 0 && s[a] === ")" && a - (slut + 2) >= minstaAdress) return p;
      }
      // Alla `[` före `slut` har samma slut på etiketten, så ingen av dem duger heller.
      p = s.indexOf("[", slut + 1);
    }
    return -1;
  };
}
