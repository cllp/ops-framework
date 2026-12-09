/**
 * Modulens hjälpavsnitt (0.92.1).
 *
 * ══ ⛔ HJÄLPEN HAR TVÅ LAGER ═══════════════════════════════════════════════
 *
 * CP 2026-10-10: hjälpen i appen ska ha grundfunktioner (ramverkets) och ett
 * avsnitt per installerad app. Texten för en app ägs av modulen och följer med
 * den. En avinstallerad app visar inget avsnitt.
 *
 * ⛔ DET HÄR ÄR INTE `kallor.hjalp`. Källan `hjalp` är den korta förklaringen
 * bakom frågetecknet på en sida (`OpsModulHjalp`). Fältet `hjalp` på
 * manifestet är FAQ-avsnitten på hjälpsidan. Två jobb, två former, ett namn
 * för att båda handlar om hjälp.
 *
 * ⛔ VALFRITT I MANIFESTET, `null` NÄR DET SAKNAS. En tom lista hade varit
 * "modulen har hjälp men inga frågor", och det är inte ett svar någon vill ha.
 * Utan fält: ingen sektion. Med fält: minst ett avsnitt.
 */

import { ID_FORM } from "./katalog.js";
import { SPRAK } from "./sprak.js";

/** Tak, samma storleksordning som kopplingar. */
export const MAX_HJALP_AVSNITT = 24;

/** Fält manifestets `hjalp` får bära. */
export const HJALPFALT = /** @type {const} */ (["rubrik", "avsnitt"]);

/** Fält ett avsnitt får bära. */
export const HJALPAVSNITTSFALT = /** @type {const} */ (["id", "fraga", "svar", "sokord"]);

/**
 * Ett avsnitt utlagt på ett språk: det som söks och ritas.
 *
 * @typedef {object} HjalpAvsnitt
 * @property {string} id Stabil nyckel. Djuplänk och lagringsnyckel.
 * @property {string} fraga Rubriken i listan.
 * @property {string} svar Markdown. Samma sträng söks och ritas.
 * @property {ReadonlyArray<string>} sokord Extra ord sökningen träffar på.
 */

/**
 * En text på båda språken. ⛔ Båda krävs: det finns ingen reserv (cllp/lifehub.app#1111).
 *
 * @typedef {{ sv: string, en: string }} HjalpText
 */

/**
 * Sökorden på båda språken. En tom lista är ett svar, en saknad lista är det inte.
 *
 * @typedef {{ sv: ReadonlyArray<string>, en: ReadonlyArray<string> }} HjalpOrd
 */

/**
 * Ett avsnitt på båda språken, i källan. Samma form som appens avsnitt (cllp/lifehub.app PR 1253).
 *
 * @typedef {object} HjalpAvsnittKalla
 * @property {string} id
 * @property {HjalpText} fraga
 * @property {HjalpText} svar
 * @property {HjalpOrd} sokord
 */

/**
 * Manifestets hjälp i en av två former.
 *
 * ⛔ TVÅSPRÅKIG (0.307.0, #719): `rubrik` och varje fält i avsnitten är `{ sv, en }`, och hjälpsidan lägger ut dem på personens
 * språk. Så bär ramverkets Agenter sin hjälp.
 *
 * ⛔ UTLAGD: `rubrik` och fälten är strängar som appen redan lagt ut på ett språk. Den formen hade alla manifest före 0.307.0, och
 * lifehub.app lägger sin källa ut på personens språk innan modulerna når hjälpsidan (PR 1253). Strängen ritas som den är.
 *
 * Formen avgörs av `rubrik`, och ett avsnitt får inte blanda: en sträng bredvid `{ sv, en }` hade varit svenska på engelska, tyst.
 *
 * @typedef {{ rubrik: string, avsnitt: ReadonlyArray<HjalpAvsnitt> } | { rubrik: HjalpText, avsnitt: ReadonlyArray<HjalpAvsnittKalla> }} ModulHjalp
 */

/** @param {unknown} v @returns {string} */
const rensa = (v) => (typeof v === "string" ? v.trim() : "");

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const arObjekt = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);

/**
 * En text på båda språken, eller kastar med fältet och språket som saknas.
 *
 * @param {unknown} varde
 * @param {string} falt Sökvägen, till exempel `hjalp.avsnitt[0].fraga`.
 * @param {string} skal Vad texten är till för, sist i felet.
 * @param {(falt: string, skal: string) => Error} var_
 * @returns {HjalpText}
 */
function tvasprakig(varde, falt, skal, var_) {
  if (!arObjekt(varde)) {
    throw var_(falt, `måste vara { ${SPRAK.join(", ")} } eftersom rubriken är det, inte ${typeof varde === "string" ? "en sträng" : typeof varde}. Ett avsnitt har en form, och en sträng bredvid två språk hade visats på fel språk utan att någon märkt det.`);
  }
  const okanda = Object.keys(varde).filter((n) => !/** @type {readonly string[]} */ (SPRAK).includes(n));
  if (okanda.length > 0) throw var_(`${falt}.${okanda[0]}`, `känns inte igen. Språken är ${SPRAK.join(", ")}.`);
  /** @type {Record<string, string>} */
  const ut = {};
  for (const sprak of SPRAK) {
    const t = rensa(varde[sprak]);
    if (!t) throw var_(`${falt}.${sprak}`, `saknas. ${skal} Det finns ingen reserv: skriv texten bredvid den andra.`);
    ut[sprak] = t;
  }
  return /** @type {HjalpText} */ (Object.freeze(ut));
}

/**
 * Sökord på ett språk, eller kastar.
 *
 * @param {unknown} varde
 * @param {string} falt
 * @param {(falt: string, skal: string) => Error} var_
 * @returns {ReadonlyArray<string>}
 */
function sokordslista(varde, falt, var_) {
  if (varde === undefined) throw var_(falt, "krävs, även när den är tom. Skriv sokord: [] när inga extra ord behövs.");
  if (!Array.isArray(varde)) throw var_(falt, `måste vara en lista strängar, inte ${typeof varde}.`);
  return Object.freeze(
    varde.map((ord, j) => {
      const t = rensa(ord);
      if (!t) throw var_(`${falt}[${j}]`, "får inte vara tom.");
      return t;
    }),
  );
}

/**
 * Bygger modulens hjälp, eller kastar med skälet.
 *
 * Utelämnat fält blir `null`. En tom lista eller ett objekt utan avsnitt kastas:
 * det är ett löfte om hjälp utan innehåll.
 *
 * ⛔ TVÅ FORMER, och `rubrik` avgör vilken (se `ModulHjalp`). Ett tvåspråkigt fält som saknar ett språk kastar med fältet och
 * språket i sökvägen (`hjalp.avsnitt[0].fraga.en`), så att felet går att rätta utan att leta (cllp/lifehub.app#1111).
 *
 * @param {unknown} varde
 * @param {(falt: string, skal: string) => Error} var_
 * @returns {ModulHjalp | null}
 */
export function byggModulHjalp(varde, var_) {
  if (varde === undefined || varde === null) return null;
  if (!arObjekt(varde)) {
    throw var_("hjalp", `måste vara { rubrik, avsnitt }, inte ${Array.isArray(varde) ? "en lista" : typeof varde}. Utelämna fältet om modulen inte har hjälp.`);
  }
  const d = varde;
  const okanda = Object.keys(d).filter((n) => !/** @type {readonly string[]} */ (HJALPFALT).includes(n));
  if (okanda.length > 0) {
    throw var_(`hjalp.${okanda[0]}`, `känns inte igen. Ett hjälpfält bär ${HJALPFALT.join(", ")}.`);
  }

  const tva = arObjekt(d.rubrik);
  const rubrikSkal = "Det är namnet som står över modulens avsnitt på hjälpsidan.";
  const rubrik = tva ? tvasprakig(d.rubrik, "hjalp.rubrik", rubrikSkal, var_) : rensa(d.rubrik);
  if (!rubrik) throw var_("hjalp.rubrik", `krävs. ${rubrikSkal}`);

  if (!Array.isArray(d.avsnitt)) {
    throw var_("hjalp.avsnitt", `måste vara en lista, inte ${d.avsnitt === null ? "null" : typeof d.avsnitt}.`);
  }
  if (d.avsnitt.length === 0) {
    throw var_("hjalp.avsnitt", "får inte vara tom. Utelämna hjalp om modulen inte har något att säga.");
  }
  if (d.avsnitt.length > MAX_HJALP_AVSNITT) {
    throw var_("hjalp.avsnitt", `har ${d.avsnitt.length} poster. Taket är ${MAX_HJALP_AVSNITT}.`);
  }

  /** @type {Array<HjalpAvsnitt | HjalpAvsnittKalla>} */
  const avsnitt = [];
  /** @type {Set<string>} */
  const sedda = new Set();
  d.avsnitt.forEach((/** @type {unknown} */ rad, /** @type {number} */ i) => {
    if (!arObjekt(rad)) {
      throw var_(`hjalp.avsnitt[${i}]`, "måste vara { id, fraga, svar, sokord }.");
    }
    const a = rad;
    const okandaA = Object.keys(a).filter((n) => !/** @type {readonly string[]} */ (HJALPAVSNITTSFALT).includes(n));
    if (okandaA.length > 0) {
      throw var_(`hjalp.avsnitt[${i}].${okandaA[0]}`, `känns inte igen. Ett avsnitt bär ${HJALPAVSNITTSFALT.join(", ")}.`);
    }
    const id = rensa(a.id);
    if (!id) throw var_(`hjalp.avsnitt[${i}].id`, "krävs.");
    if (!ID_FORM.test(id)) {
      throw var_(`hjalp.avsnitt[${i}].id "${id}"`, "får bara innehålla små bokstäver, siffror, bindestreck och understreck.");
    }
    if (sedda.has(id)) {
      throw var_(`hjalp.avsnitt[${i}].id "${id}"`, "står två gånger. Djuplänken och lagringsnyckeln skulle peka på två svar.");
    }
    sedda.add(id);
    const fragaSkal = "Det är raden som syns i listan.";
    const svarSkal = "Samma text ritas och söks, så en tom sträng ger en tom träff.";

    if (tva) {
      const fraga = tvasprakig(a.fraga, `hjalp.avsnitt[${i}].fraga`, fragaSkal, var_);
      const svar = tvasprakig(a.svar, `hjalp.avsnitt[${i}].svar`, svarSkal, var_);
      if (a.sokord === undefined) {
        throw var_(`hjalp.avsnitt[${i}].sokord`, `krävs, även när listorna är tomma. Skriv sokord: { ${SPRAK.map((s) => `${s}: []`).join(", ")} } när inga extra ord behövs.`);
      }
      if (!arObjekt(a.sokord)) {
        throw var_(`hjalp.avsnitt[${i}].sokord`, `måste vara { ${SPRAK.join(", ")} } med en lista per språk eftersom rubriken är tvåspråkig, inte ${Array.isArray(a.sokord) ? "en lista" : typeof a.sokord}.`);
      }
      const okandaS = Object.keys(a.sokord).filter((n) => !/** @type {readonly string[]} */ (SPRAK).includes(n));
      if (okandaS.length > 0) throw var_(`hjalp.avsnitt[${i}].sokord.${okandaS[0]}`, `känns inte igen. Språken är ${SPRAK.join(", ")}.`);
      /** @type {Record<string, ReadonlyArray<string>>} */
      const sokord = {};
      for (const sprak of SPRAK) {
        const falt = `hjalp.avsnitt[${i}].sokord.${sprak}`;
        if (/** @type {Record<string, unknown>} */ (a.sokord)[sprak] === undefined) {
          throw var_(falt, "saknas. Varje språk har sin lista, också när den är tom. Det finns ingen reserv.");
        }
        sokord[sprak] = sokordslista(/** @type {Record<string, unknown>} */ (a.sokord)[sprak], falt, var_);
      }
      avsnitt.push(Object.freeze({ id, fraga, svar, sokord: /** @type {HjalpOrd} */ (Object.freeze(sokord)) }));
      return;
    }

    for (const falt of /** @type {const} */ (["fraga", "svar", "sokord"])) {
      if (arObjekt(a[falt])) {
        throw var_(`hjalp.avsnitt[${i}].${falt}`, `är { ${SPRAK.join(", ")} } men rubriken är en sträng. Ett avsnitt har en form: ge rubriken båda språken också, eller lägg ut allt på ett språk.`);
      }
    }
    const fraga = rensa(a.fraga);
    if (!fraga) throw var_(`hjalp.avsnitt[${i}].fraga`, `krävs. ${fragaSkal}`);
    const svar = rensa(a.svar);
    if (!svar) throw var_(`hjalp.avsnitt[${i}].svar`, `krävs. ${svarSkal}`);
    const sokord = sokordslista(a.sokord, `hjalp.avsnitt[${i}].sokord`, var_);
    avsnitt.push(Object.freeze({ id, fraga, svar, sokord }));
  });

  return /** @type {ModulHjalp} */ (Object.freeze({ rubrik, avsnitt: Object.freeze(avsnitt) }));
}

/** @param {unknown} v */
const harText = (v) => typeof v === "string" && v.trim().length > 0;

/**
 * Vakten: sökvägarna i en hjälpkälla som saknar ett språk, en per fält och språk. Tom lista: allt finns på alla språk.
 *
 * Samma sökvägar som appens vakt (`saknadeHjalpsprak` i lifehub.app, PR 1253), så att en app kan byta till den här.
 *
 * ⛔ EN STRÄNG RÄKNAS SOM SAKNAD. Ett avsnitt i den utlagda formen har inget `en`, och en vakt över en källa ska vara som rödast då,
 * inte grön.
 *
 * Tar både ett manifests `{ rubrik, avsnitt }` och grundfunktionernas `{ rubrik, omraden: [{ id, rubrik, avsnitt }] }`.
 *
 * @param {unknown} kalla
 * @param {string} [prefix] Källans namn i sökvägen, till exempel `agenter`.
 * @returns {string[]}
 */
export function saknadeHjalpsprak(kalla, prefix = "hjalp") {
  /** @type {string[]} */
  const ut = [];
  const k = /** @type {any} */ (kalla);
  for (const sprak of SPRAK) {
    if (!harText(k?.rubrik?.[sprak])) ut.push(`${prefix}.rubrik.${sprak}`);
  }
  if (Array.isArray(k?.omraden)) {
    if (k.omraden.length === 0) ut.push(`${prefix}.omraden`);
    k.omraden.forEach((/** @type {any} */ o, /** @type {number} */ i) => {
      ut.push(...saknadeHjalpsprak(o, `${prefix}.omraden.${harText(o?.id) ? o.id : i}`));
    });
    return ut;
  }
  if (!Array.isArray(k?.avsnitt) || k.avsnitt.length === 0) {
    ut.push(`${prefix}.avsnitt`);
    return ut;
  }
  k.avsnitt.forEach((/** @type {any} */ a, /** @type {number} */ i) => {
    const vag = `${prefix}.avsnitt.${harText(a?.id) ? a.id : i}`;
    for (const sprak of SPRAK) {
      if (!harText(a?.fraga?.[sprak])) ut.push(`${vag}.fraga.${sprak}`);
      if (!harText(a?.svar?.[sprak])) ut.push(`${vag}.svar.${sprak}`);
      const ord = a?.sokord?.[sprak];
      if (!Array.isArray(ord) || ord.some((/** @type {unknown} */ o) => !harText(o))) ut.push(`${vag}.sokord.${sprak}`);
    }
  });
  return ut;
}

/**
 * En hjälpkälla utlagd på ett språk: det hjälpsidan söker i och ritar.
 *
 * ⛔ INGEN TYST RESERV. Saknas `sprak` i ett fält kastar den med fältets sökväg, i stället för att visa svenska för den som valt
 * engelska. Vakten `saknadeHjalpsprak` säger samma sak i ett prov, innan det når någon.
 *
 * ⛔ EN UTLAGD KÄLLA (`rubrik` är en sträng) LÄMNAS SOM DEN ÄR. Appen har redan valt språk för den (se `ModulHjalp`).
 *
 * Tar ett manifests `{ rubrik, avsnitt }` och grundfunktionernas `{ id, rubrik, omraden }`, och lämnar övriga fält (`id`) orörda.
 *
 * @template {{ rubrik: unknown }} K
 * @param {K} kalla
 * @param {string} sprak
 * @param {string} [prefix] Källans namn i felets sökväg.
 * @returns {any}
 */
export function hjalpPaSprak(kalla, sprak, prefix = "hjalp") {
  if (!(/** @type {readonly string[]} */ (SPRAK)).includes(sprak)) {
    throw new Error(`hjalpPaSprak: språket ${JSON.stringify(sprak)} finns inte (giltiga: ${SPRAK.join(", ")}).`);
  }
  const k = /** @type {any} */ (kalla);
  if (typeof k?.rubrik === "string") return kalla;
  const fel = saknadeHjalpsprak(kalla, prefix).filter((v) => v.endsWith(`.${sprak}`) || !SPRAK.some((s) => v.endsWith(`.${s}`)));
  if (fel.length > 0) {
    throw new Error(`hjalpPaSprak: ${fel.join(", ")} saknas. Skriv texten i avsnittet, bredvid den på det andra språket.`);
  }
  /** @type {Record<string, any>} */
  const ut = { ...k, rubrik: k.rubrik[sprak].trim() };
  if (Array.isArray(k.omraden)) {
    ut.omraden = Object.freeze(k.omraden.map((/** @type {any} */ o) => hjalpPaSprak(o, sprak, `${prefix}.omraden.${o.id}`)));
  } else {
    ut.avsnitt = Object.freeze(
      k.avsnitt.map((/** @type {any} */ a) =>
        Object.freeze({
          id: a.id,
          fraga: String(a.fraga[sprak]).trim(),
          svar: String(a.svar[sprak]).trim(),
          sokord: Object.freeze(a.sokord[sprak].map((/** @type {string} */ o) => o.trim())),
        }),
      ),
    );
  }
  return Object.freeze(ut);
}

/**
 * Hashen till en hjälpsektion: `#hjalp/<modulId>`.
 *
 * ⛔ `grund` ÄR RAMVERKETS ID för grundfunktionerna. En modul får inte heta så.
 *
 * @param {string} modulId
 * @returns {string}
 */
export function hjalpAnkare(modulId) {
  const id = rensa(modulId);
  if (!id) throw new Error("hjalpAnkare: modulId krävs.");
  return `#hjalp/${id}`;
}

/**
 * Full adress till hjälpsidan med ankare.
 *
 * @param {string} bas Till exempel `/hjalp`.
 * @param {string} modulId
 * @returns {string}
 */
export function hjalpAdress(bas, modulId) {
  const rot = rensa(bas) || "/hjalp";
  return `${rot}${hjalpAnkare(modulId)}`;
}

/**
 * Läser modul-id ur `location.hash` eller en hash-sträng.
 *
 * @param {string | null | undefined} hash
 * @returns {string | null} modul-id, eller null när hashen inte är ett hjälpankare.
 */
export function lasHjalpAnkare(hash) {
  const h = String(hash || "").replace(/^#/, "").trim();
  const m = /^hjalp\/([a-z0-9_-]+)$/.exec(h);
  return m ? m[1] : null;
}
