/**
 * En bilaga ur ett mejl som en fil Biblioteket kan ta emot (cllp/lifehub.app#884).
 *
 * ⛔ NAMNET OCH TYPEN I MEJLET ÄR OPÅLITLIG TEXT. Namnet blir ett bart filnamn (ingen sökväg, inga styrtecken, inga osynliga riktningstecken som vänder
 * `fdp.exe` till `exe.pdf`), och typen kommer ur ändelsen, som för en vald fil: mejlets Content-Type gäller bara ett namn utan ändelse. Sedan prövas
 * filen som vid en vanlig uppladdning (`filInmatningsfel`). Här släpps ingenting förbi.
 */

import { MAX_BIBLIOTEKFILNAMN, mimeUrFilnamn, normaliseraMime } from "./bibliotek.js";

// `mimeUrFilnamn` saknar de typer webbläsaren alltid säger själv.
const WEBBLASARENS = /** @type {Record<string, string>} */ ({ pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", txt: "text/plain", webm: "audio/webm" });

const OSYNLIGA = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;

const andelse = (/** @type {string} */ n) => /\.([a-z0-9]+)$/i.exec(n)?.[1].toLowerCase() ?? "";

/**
 * @param {unknown} raaNamn
 * @param {unknown} raaTyp Mejlets Content-Type.
 * @returns {{ namn: string, mime: string }}
 */
export function bilagaSomFil(raaNamn, raaTyp) {
  const typ = normaliseraMime(raaTyp);
  let namn = String(raaNamn ?? "");
  // Tolken sätter typen som namn när mejlet inte har något.
  if (normaliseraMime(namn) === typ) namn = "";
  namn = (namn.normalize("NFC").replace(OSYNLIGA, "").split(/[\\/]/).pop() ?? "").replace(/\s+/g, " ").replace(/^[. ]+|[. ]+$/g, "");
  if (!namn) namn = `bilaga${Object.entries(WEBBLASARENS).find(([, m]) => m === typ)?.[0].replace(/^/, ".") ?? ""}`;
  namn = kortaNamn(namn, MAX_BIBLIOTEKFILNAMN);
  const a = andelse(namn);
  const mime = a ? mimeUrFilnamn(namn) || WEBBLASARENS[a] || "application/octet-stream" : typ;
  return { namn, mime };
}

/** Namnet kapat, med ändelsen kvar. @param {string} namn @param {number} max */
function kortaNamn(namn, max) {
  if (namn.length <= max) return namn;
  const a = andelse(namn);
  const svans = a && a.length < 16 ? `.${a}` : "";
  return `${namn.slice(0, max - svans.length)}${svans}`;
}

/**
 * Namnet som ska sparas när mappen redan kan ha en fil med samma namn: samma namn OCH storlek är samma fil (`null`, den finns redan), samma namn
 * med annat innehåll får en siffra.
 *
 * @param {string} namn @param {number} byte
 * @param {ReadonlyArray<{ namn: string, byte: number }>} befintliga
 * @returns {string | null}
 */
export function ledigtNamn(namn, byte, befintliga) {
  const a = andelse(namn);
  const stam = a ? namn.slice(0, -a.length - 1) : namn;
  let prov = namn;
  for (let n = 2; ; n++) {
    const traff = befintliga.filter((f) => f.namn === prov);
    if (traff.length === 0) return prov;
    if (traff.some((f) => f.byte === byte)) return null;
    prov = kortaNamn(`${stam} (${n})${a ? `.${a}` : ""}`, MAX_BIBLIOTEKFILNAMN);
  }
}
