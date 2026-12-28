/**
 * Vem som ritar en fil i Biblioteket (cllp/lifehub.app#1842, del av #1840): platsen `bibliotek.visare` i `tillagg.js`, uppslagen för en grupp.
 *
 * ⛔ EGEN MODUL, INTE EN DEL AV `tillagg.js`: den läses av varje app vid uppstart, och det här behövs först när Biblioteket eller en delad länk öppnas.
 */

import { FILMIME, normaliseraMime } from "./bibliotek.js";
import { medKarna } from "./karna.js";

/**
 * @typedef {object} Visare Ett verktygs ritare, med det ytorna behöver veta om verktyget.
 * @property {string} modulId
 * @property {import("./sprak.js").Namn} namn Verktygets namn, för raden när det är borttaget.
 * @property {boolean} borttaget Verktyget finns i appen men inte i gruppen. Då anropas ingenting av det.
 * @property {ReadonlyArray<string>} filtyper
 * @property {{ filtyper: ReadonlyArray<string>, ar: (innehall: string) => unknown }} [tolkar]
 * @property {any} komponent
 * @property {(arg: { innehall: string, namn: string }) => any} [exportera]
 */

/** @typedef {{ visare: Visare, egen: boolean }} Visarval `egen`: filtypen är verktygets egen. Annars är den delad med andra, och verktyget frågas om filen är dess (`tolkar.ar`). */

/**
 * Ritarna för en grupp, också de borttagna verktygens, så att raden kan säga vilket verktyg som saknas.
 *
 * ⛔ `grupp: null` ÄR EN PLATS UTAN GRUPP (Mitt bibliotek, sidan för en delad länk): där har ingen tagit bort något. `undefined` är en grupp som inte lästs än, och då finns ingen ritare:
 * annars hade raden om ett borttaget verktyg blinkat förbi vid varje inläsning.
 *
 * @param {object} arg
 * @param {ReadonlyArray<import("./modul.js").Modul> | null | undefined} arg.moduler Appens moduler, ur `validateModuler`.
 * @param {{ moduler?: ReadonlyArray<string> } | null | undefined} arg.grupp
 * @returns {Visare[]}
 */
export function visareFor({ moduler, grupp }) {
  if (grupp === undefined) return [];
  const pa = grupp === null ? null : new Set(medKarna(grupp.moduler, moduler));
  /** @type {Visare[]} */
  const ut = [];
  /** @type {Map<string, string>} */
  const agare = new Map();
  for (const modul of moduler ?? []) {
    for (const t of /** @type {ReadonlyArray<any>} */ (modul.tillagg ?? [])) {
      if (t.plats !== "bibliotek.visare") continue;
      for (const mime of [...t.filtyper, ...(t.tolkar?.filtyper ?? [])]) {
        if (!FILMIME.includes(mime)) throw new Error(`visareFor: ${modul.id} ritar ${mime}, och den typen tar Biblioteket inte emot. Den läggs i FILMIME, som reglerna också läser.`);
      }
      for (const mime of t.filtyper) {
        const annan = agare.get(mime);
        if (annan) throw new Error(`visareFor: filtypen ${mime} har redan verktyget ${annan}, och ${modul.id} vill också ha den. En filtyp har ett verktyg.`);
        agare.set(mime, modul.id);
      }
      ut.push({ modulId: modul.id, namn: modul.namn, borttaget: pa !== null && !pa.has(modul.id), filtyper: t.filtyper, tolkar: t.tolkar, komponent: t.komponent, exportera: t.exportera });
    }
  }
  return ut;
}

/**
 * Ritaren för en filtyp: verktyget som äger typen, annars ett verktyg som kan ha äldre filer i den. `null` när Biblioteket ritar själv.
 *
 * @param {ReadonlyArray<Visare> | null | undefined} visare
 * @param {unknown} mime
 * @returns {Visarval | null}
 */
export function valjVisare(visare, mime) {
  const m = normaliseraMime(mime);
  if (!m || !visare) return null;
  const egen = visare.find((v) => v.filtyper.includes(m));
  if (egen) return { visare: egen, egen: true };
  const tolk = visare.find((v) => !v.borttaget && v.tolkar?.filtyper.includes(m));
  return tolk ? { visare: tolk, egen: false } : null;
}

/**
 * Är filen verktygets? En fil av verktygets egen typ är det alltid. ⛔ ETT FEL I FRÅGAN ÄR ETT NEJ: filen ritas som utan verktyget, och ingen fil försvinner för att en del av appen inte gick att hämta.
 * @param {Visarval} val
 * @param {string} innehall
 * @returns {Promise<boolean>}
 */
export async function arVerktygets(val, innehall) {
  if (val.egen) return true;
  try {
    return (await val.visare.tolkar?.ar(innehall)) === true;
  } catch {
    return false;
  }
}

/**
 * Filen som Ladda ned sparar, gjord av verktyget, eller `null` när filen ska sparas som den ligger: ingen export, ett borttaget verktyg, en fil som inte är verktygets, eller en export som faller.
 * @param {Visarval | null} val
 * @param {string} innehall
 * @param {string} namn
 * @returns {Promise<{ innehall: string, namn: string } | null>}
 */
export async function exporteraFil(val, innehall, namn) {
  if (!val?.visare.exportera || val.visare.borttaget || !(await arVerktygets(val, innehall))) return null;
  try {
    const ut = await val.visare.exportera({ innehall, namn });
    return typeof ut?.innehall === "string" && typeof ut.namn === "string" ? { innehall: ut.innehall, namn: ut.namn } : null;
  } catch {
    return null;
  }
}
