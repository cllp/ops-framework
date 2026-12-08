import { isValidElement } from "react";

/**
 * Appens egna rader på två platser som annars bara ramverket äger (0.304.0, cllp/lifehub.app#1232 skiva 0): gruppanelen
 * (`grupper.extraRader` i `OpsAppShell`, `extraRader` på `OpsGruppanel`) och pluset med snabbmenyn (`skapa.rader`).
 *
 * ══ ⛔ VARFÖR EN EGEN PLATS OCH INTE EN MODUL ════════════════════════════════════════════════════════════════════════════
 *
 * Appen behövde visa "Min privata yta" för den som saknar ett hem, i pluset efter Ny grupp och i sidomenyn efter Skapa grupp. Pluset tog
 * appens rader bara från platsen `skapa.rad`, som läses ur `skapa.moduler` genom `tillaggFor`, alltså bara från en modul som är påslagen
 * i gruppen. Den privata ytan är ingen modul och hör inte till en grupp, så appen lade raden i en låtsasmodul som bara fanns i
 * `skapa.moduler`. Sidomenyn hade ingen plats alls. Nu har båda en plats som inte kräver en modul, och låtsasmodulen kan tas bort.
 *
 * ⛔ Proven, rött mot 0.303.0 och grönt med grenen: `src/__tests__/appens-rader-1232.test.jsx`.
 */

/**
 * En rad i gruppanelen efter "Skapa grupp", i samma streckade form (`skapaNyttKlass`), också i den infällda remsan.
 * @typedef {object} GruppanelExtraRad
 * @property {string} id Stabilt id, unikt bland raderna. Står som `data-extra-rad` på knappen.
 * @property {string | import("./sprak.js").Namn} etikett Knappens text, och skärmläsarnamnet och tipset i den infällda remsan.
 * @property {string | import("./sprak.js").Namn} [hjalp] En förklaring bakom ett frågetecken (`OpsHelp`) under knappen. Utelämnad: inget frågetecken.
 * @property {string | import("./sprak.js").Namn} [busyLabel] Verbet medan raden väntar. Förval "Skapar…" / "Creating…".
 * @property {() => void | Promise<unknown>} onValj Ger den ett löfte väntar raden tills det är klart: snurra, verbet, `aria-busy` och spärr mot ett
 *   andra tryck. Avvisas löftet står ett kort fel vid raden och den går att trycka igen. Ett eget felmeddelande visar appen själv
 *   och låter då löftet uppfyllas.
 */

/**
 * En rad i pluset och snabbmenyn efter "Ny grupp", före modulernas `skapa.rad`.
 * @typedef {object} SkapaAppRad
 * @property {string} id Stabilt id, unikt bland raderna. Snabbmenyn stämplar `app:<id>`.
 * @property {string | import("./sprak.js").Namn} etikett
 * @property {import("react").ReactElement} ikon Ett färdigt element, som modulernas `skapa.rad`.
 * @property {(arg: { grupp: unknown }) => void} onSkapa Anropas när listan har stängts, i nästa varv, med den aktiva gruppen
 *   (`skapa.aktivGrupp`, annars `null`). Listan är stängd när den anropas, så väntan visar appen där den leder.
 */

/** @param {unknown} v */
const harText = (v) =>
  (typeof v === "string" && v.trim() !== "") ||
  (Boolean(v) && typeof v === "object" && !Array.isArray(v) && typeof (/** @type {any} */ (v).sv) === "string" && /** @type {any} */ (v).sv.trim() !== "");

/**
 * @param {unknown} rader
 * @param {string} var_ Var raderna kom ifrån, för felet.
 * @param {ReadonlyArray<string>} tillatna
 * @returns {any[]}
 */
function listaMedId(rader, var_, tillatna) {
  if (rader === undefined) return [];
  if (!Array.isArray(rader)) throw new Error(`${var_} ska vara en lista med rader, eller utelämnas.`);
  /** @type {Set<string>} */
  const sedda = new Set();
  rader.forEach((r, i) => {
    if (!r || typeof r !== "object" || Array.isArray(r)) throw new Error(`${var_}[${i}] ska vara ett objekt.`);
    if (typeof r.id !== "string" || r.id.trim() === "") throw new Error(`${var_}[${i}].id ska vara en sträng med text.`);
    if (sedda.has(r.id)) throw new Error(`${var_}: id "${r.id}" står två gånger. Två rader med samma id går inte att skilja åt.`);
    sedda.add(r.id);
    if (!harText(r.etikett)) throw new Error(`${var_}[${i}].etikett för "${r.id}" ska vara en sträng eller { sv, en? } med text. En rad utan namn är en knapp ingen kan läsa.`);
    const okanda = Object.keys(r).filter((k) => !tillatna.includes(k));
    if (okanda.length > 0) throw new Error(`${var_}[${i}] för "${r.id}" har okända nycklar: ${okanda.join(", ")}. Tillåtna: ${tillatna.join(", ")}.`);
  });
  return rader;
}

/**
 * Prövar `extraRader` för gruppanelen. Utelämnad ger en tom lista.
 * @param {unknown} rader
 * @param {string} [var_]
 * @returns {ReadonlyArray<GruppanelExtraRad>}
 */
export function valideraExtraRader(rader, var_ = "OpsGruppanel: extraRader") {
  const lista = listaMedId(rader, var_, ["id", "etikett", "hjalp", "busyLabel", "onValj"]);
  lista.forEach((r, i) => {
    if (typeof r.onValj !== "function") throw new Error(`${var_}[${i}].onValj för "${r.id}" ska vara en funktion. En rad som inte gör något är en knapp som ljuger.`);
    if (r.hjalp !== undefined && !harText(r.hjalp)) throw new Error(`${var_}[${i}].hjalp för "${r.id}" ska vara en sträng eller { sv, en? } med text, eller utelämnas.`);
    if (r.busyLabel !== undefined && !harText(r.busyLabel)) throw new Error(`${var_}[${i}].busyLabel för "${r.id}" ska vara en sträng eller { sv, en? } med text, eller utelämnas.`);
  });
  return lista;
}

/**
 * Prövar `skapa.rader` för pluset och snabbmenyn. Utelämnad ger en tom lista.
 * @param {unknown} rader
 * @returns {ReadonlyArray<SkapaAppRad>}
 */
export function valideraSkapaRader(rader) {
  const var_ = "OpsAppShell: skapa.rader";
  const lista = listaMedId(rader, var_, ["id", "etikett", "ikon", "onSkapa"]);
  lista.forEach((r, i) => {
    if (!isValidElement(r.ikon)) throw new Error(`${var_}[${i}].ikon för "${r.id}" ska vara ett React-element, som modulernas skapa.rad.`);
    if (typeof r.onSkapa !== "function") throw new Error(`${var_}[${i}].onSkapa för "${r.id}" ska vara en funktion. En rad som inte gör något är en knapp som ljuger.`);
  });
  return lista;
}
