import { avkodaXml, lasXml, xmlAlla, xmlAttr, xmlBarn, xmlForsta, xmlText } from "./xmlnod.js";
import { lasZippost, tolkaZip } from "./zipfil.js";

export { DOCX_MIME, PPTX_MIME, XLSX_MIME } from "./filtyper.js";

/**
 * Excel, Word och PowerPoint tolkade: bladen som rader och celler, dokumentet som rubriker, stycken och tabeller, och presentationen bild för bild
 * (0.277.0, cllp/lifehub.app#884).
 *
 * ══ ⛔ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-18 i ärendet: "Biblioteket tar emot och förhandsvisar Excel ... Word ... och PowerPoint ... med läsbar förhandsvisning: blad som tabell,
 * dokument som text med rubriker, presentationer bild för bild. Originalet går att ladda ner som vanligt." Sedan 0.180.0 tas de emot men laddas bara ned,
 * och den som får ett protokoll i Word måste öppna det i en annan app för att se vad det står. 0.180.0 avstod med skälet "Gör inget som tynger appen": ett
 * Office-bibliotek är hundratals kilobyte. Här behövs inget: ett Office-dokument är ett zip-arkiv med XML, och ramverket har redan zip-läsaren.
 *
 * ⛔ REN LOGIK UTAN BEROENDEN, som `lib/sie.js`, så att förhandsvisningen och appens API läser samma tolkning (regel 2). Den egna XML-läsaren
 * (`lib/xmlnod.js`) gör att den går att köra i Node, där `DOMParser` saknas.
 *
 * ══ ⛔ SÄKERHET ════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * - **Inga makron körs, och inget annat heller.** Bara XML-delarna med text läses. `vbaProject.bin`, inbäddade objekt, bilder och externa länkar rörs
 *   inte. Ingenting i filen hämtas från nätet.
 * - **Tak, och de sägs.** Varje del packas upp högst `OFFICE_DEL_BYTE`, och hela dokumentet högst `OFFICE_TOTALT_BYTE` (en zip-bomb stannar vid taket).
 *   Blad, rader, kolumner, block och bilder har sina tak. Allt som inte visas räknas och sägs (`avkortat` och fälten per blad och tabell), regel 5.
 * - **Text, aldrig HTML.** Tolkningen ger strängar. Vyn ritar dem som text.
 * - **Ett lösenordsskyddat dokument eller ett äldre binärt format** (.doc, .xls, .ppt) är inte ett zip-arkiv utan en OLE-fil, och ger `skyddad`.
 *
 * ══ VAD SOM LÄSES ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   Excel        bladen i arbetsbokens ordning, delade strängar, inbäddade strängar, tal, sant och falskt, fel (#DIV/0!), datum (ur talformatet i
 *                `styles.xml`, 1900- och 1904-systemet). En formel visas med sitt sparade värde, och formeln står bredvid. Ett diagramblad sägs, men ritas inte.
 *   Word         stycken, rubriker (formatmallens namn "heading N" och "Title", eller dispositionsnivån), punkter, tabeller och innehållskontroller.
 *                Borttagen text i spårade ändringar läses inte. Sidhuvud, fotnoter och textrutor läses inte.
 *   PowerPoint   bilderna i presentationens ordning: rubriken, textraderna med nivå, tabeller, antalet bilder (foton) och talarens anteckningar. En dold bild
 *                sägs. Sidnummer, datum och sidfot hoppas över.
 */

/** Så mycket packas en enskild del upp. Ett blad som är större visas så långt det räcker, och avkortningen sägs. */
export const OFFICE_DEL_BYTE = 8 * 1024 * 1024;

/** Så mycket packas hela dokumentet upp, alla delar tillsammans. */
export const OFFICE_TOTALT_BYTE = 48 * 1024 * 1024;

/** Så många blad visas. */
export const XLSX_BLAD_MAX = 30;

/** Så många rader med innehåll visas per blad. */
export const XLSX_RADER_MAX = 1000;

/** Så många kolumner visas per blad (A till AX). */
export const XLSX_KOLUMNER_MAX = 50;

/** Så många block (stycken, rubriker, punkter, tabeller) visas ur ett Word-dokument. */
export const DOCX_BLOCK_MAX = 3000;

/** Så många tecken text visas ur ett Word-dokument. */
export const DOCX_TECKEN_MAX = 300_000;

/** Så många bilder visas ur en presentation. */
export const PPTX_BILDER_MAX = 300;

/** Så många rader och kolumner en tabell i Word eller PowerPoint visar. */
export const OFFICE_TABELL_RADER_MAX = 200;
export const OFFICE_TABELL_KOLUMNER_MAX = 30;

/**
 * @typedef {"inte-zip" | "trasig" | "skyddad" | "inte-office"} OfficeSkal
 * @typedef {{ typ: "text" | "tal" | "datum" | "bool" | "fel", text: string, formel: string | null }} Xlsxcell
 * @typedef {{ nummer: number, celler: Array<Xlsxcell | null> }} Xlsxrad
 * @typedef {{ namn: string, dold: boolean, diagram: boolean, kolumner: number, rader: Xlsxrad[], raderTotalt: number, avkortadRader: boolean, avkortadKolumner: boolean }} Xlsxblad
 * @typedef {{ blad: Xlsxblad[], bladTotalt: number, avkortat: boolean }} Xlsx
 * @typedef {{ rader: string[][], avkortad: boolean }} Officetabell
 * @typedef {{ typ: "rubrik", niva: number, text: string } | { typ: "stycke", text: string } | { typ: "punkt", niva: number, text: string } | ({ typ: "tabell" } & Officetabell)} Docxblock
 * @typedef {{ block: Docxblock[], avkortat: boolean }} Docx
 * @typedef {{ nummer: number, dold: boolean, rubrik: string, rader: Array<{ niva: number, text: string }>, tabeller: Officetabell[], bilder: number, anteckningar: string }} Pptxbild
 * @typedef {{ bilder: Pptxbild[], bilderTotalt: number, avkortat: boolean }} Pptx
 */

const RELNS = (/** @type {string} */ ns) => /\/relationships$/.test(ns);
const OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

// En dels byte blir text i `avkodaXml` (0.278.0): ett hem för XML-avkodningen, med XML-filen i Biblioteket (regel 2).
const avkodaDel = avkodaXml;

/**
 * En sökväg i paketet, med `..` och `.` lösta. `bas` är delen som pekar, och målet är relativt dess mapp om det inte börjar med `/`.
 * @param {string} bas
 * @param {string} mal
 */
const losSokvag = (bas, mal) => {
  const delar = mal.startsWith("/") ? [] : bas.split("/").slice(0, -1);
  for (const d of mal.replace(/^\/+/, "").split("/")) {
    if (d === "..") delar.pop();
    else if (d && d !== ".") delar.push(d);
  }
  return delar.join("/");
};

class Trasig extends Error {}

/**
 * Paketet öppnat: delarna går att läsa som XML, med taken, och relationerna går att följa.
 * @param {Uint8Array} bytes
 */
function oppnaPaket(bytes) {
  if (bytes.length >= 8 && OLE.every((x, i) => bytes[i] === x)) return /** @type {const} */ ({ ok: false, skal: "skyddad" });
  const z = tolkaZip(bytes);
  if (!z.ok) return /** @type {const} */ ({ ok: false, skal: z.skal });
  /** @type {Map<string, import("./zipfil.js").Zippost>} */
  const poster = new Map();
  for (const p of z.zip.poster) if (!p.katalog) poster.set(p.namn.replace(/^\/+/, "").toLowerCase(), p);
  const lage = { lasta: 0, avkortat: z.zip.avkortat };

  /** @param {string} namn @returns {Promise<import("./xmlnod.js").Xmlnod | null>} */
  const xml = async (namn) => {
    const post = poster.get(namn.toLowerCase());
    if (!post) return null;
    const budget = Math.min(OFFICE_DEL_BYTE, OFFICE_TOTALT_BYTE - lage.lasta);
    if (budget <= 0) {
      lage.avkortat = true;
      return null;
    }
    const r = await lasZippost(bytes, post, budget);
    if (!r.ok) {
      if (r.skal === "trasig") throw new Trasig();
      return null;
    }
    lage.lasta += r.data.length;
    if (r.avkortad) lage.avkortat = true;
    const x = lasXml(avkodaDel(r.data));
    if (!x.ok) {
      if (r.avkortad) return null;
      throw new Trasig();
    }
    // Ett dokument som slutar mitt i ett element är avkortat när taket kapade det, och annars trasigt.
    if (x.avbruten && !r.avkortad) throw new Trasig();
    if (x.avbruten) lage.avkortat = true;
    return x.rot;
  };

  /**
   * Delens relationer: id till mål och typ. Externa mål (länkar ut) följs inte.
   * @param {string} del
   */
  const relationer = async (del) => {
    const mapp = del.split("/").slice(0, -1).join("/");
    const fil = del.split("/").pop();
    const rot = await xml(`${mapp ? `${mapp}/` : ""}_rels/${fil}.rels`);
    /** @type {Map<string, { mal: string, typ: string }>} */
    const ut = new Map();
    for (const r of xmlBarn(rot, "Relationship")) {
      if (xmlAttr(r, "TargetMode") === "External") continue;
      const id = xmlAttr(r, "Id");
      const mal = xmlAttr(r, "Target");
      if (id && mal) ut.set(id, { mal: losSokvag(del, mal), typ: xmlAttr(r, "Type") ?? "" });
    }
    return ut;
  };

  /** Huvuddelen, ur paketets relation `officeDocument`, eller förvalet. @param {string} forval */
  const huvuddel = async (forval) => {
    for (const r of (await relationer("")).values()) if (/\/officeDocument$/.test(r.typ)) return r.mal;
    return forval;
  };

  return /** @type {const} */ ({ ok: true, xml, relationer, huvuddel, lage });
}

/**
 * Ett tolkat dokument, eller ett nej. Ett fel i en del (trasig deflate, XML som inte går att läsa) ger `trasig`, aldrig ett undantag.
 * @template T
 * @param {Uint8Array} bytes
 * @param {(paket: Extract<ReturnType<typeof oppnaPaket>, { ok: true }>) => Promise<T | null>} tolka
 * @returns {Promise<{ ok: true, varde: T } | { ok: false, skal: OfficeSkal }>}
 */
async function medPaket(bytes, tolka) {
  if (!(bytes instanceof Uint8Array)) return { ok: false, skal: "inte-zip" };
  const paket = oppnaPaket(bytes);
  if (!paket.ok) return { ok: false, skal: paket.skal };
  try {
    const varde = await tolka(paket);
    return varde === null ? { ok: false, skal: "inte-office" } : { ok: true, varde };
  } catch (e) {
    if (e instanceof Trasig) return { ok: false, skal: "trasig" };
    throw e;
  }
}

// ══ EXCEL ═══════════════════════════════════════════════════════════════════════════════════════════════════════

/** Talformaten Excel har inbyggda som är datum eller tid. */
const DATUMFORMAT = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);

/**
 * Om en formatkod visar ett datum eller en tid: d, m, y, h eller s utanför citat, hakparenteser för färg och escapade tecken.
 * @param {string} kod
 */
export function arDatumformat(kod) {
  const utanCitat = kod.replace(/"[^"]*"/g, "");
  // ⛔ Hakparenteserna tas bort fram till det sista `]`: efter det stängs ingen, och varje `[` där hade läst till slutet (cllp/lifehub.app#884).
  const slut = utanCitat.lastIndexOf("]") + 1;
  const utanFarg = utanCitat.slice(0, slut).replace(/\[(?!h\]|hh\]|m\]|mm\]|s\]|ss\])[^\]]*\]/gi, "") + utanCitat.slice(slut);
  const ren = utanFarg.replace(/\\./g, "").replace(/_./g, "");
  return /[dmyhs]/i.test(ren) && !/^general$/i.test(ren.trim());
}

/** @param {number} n */
const tva = (n) => String(n).padStart(2, "0");

/**
 * Ett Excel-serienummer som datum och tid, `ÅÅÅÅ-MM-DD` och ` TT:MM` när det finns en tid. Ett värde under 1 är bara en tid.
 * @param {number} serie
 * @param {boolean} [system1904]
 */
export function excelDatum(serie, system1904 = false) {
  if (!Number.isFinite(serie) || serie < 0) return String(serie);
  const dagar = Math.floor(serie);
  const sekunder = Math.round((serie - dagar) * 86400);
  const bas = system1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const d = new Date(bas + dagar * 86400000 + sekunder * 1000);
  // Ett tal bortom det sista datum som går att uttrycka visas som talet.
  if (Number.isNaN(d.getTime())) return String(serie);
  const datum = `${d.getUTCFullYear()}-${tva(d.getUTCMonth() + 1)}-${tva(d.getUTCDate())}`;
  const tid = `${tva(d.getUTCHours())}:${tva(d.getUTCMinutes())}${d.getUTCSeconds() ? `:${tva(d.getUTCSeconds())}` : ""}`;
  if (dagar === 0 && !system1904 && sekunder > 0) return tid;
  return sekunder > 0 ? `${datum} ${tid}` : datum;
}

/**
 * Kolumnens nummer (0 för A) ur en cellreferens som `AB12`, eller -1.
 * @param {string} ref
 */
export function kolumnIndex(ref) {
  const m = /^([A-Za-z]{1,3})/.exec(ref);
  if (!m) return -1;
  let n = 0;
  for (const c of m[1].toUpperCase()) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
}

/**
 * Kolumnens bokstäver, A för 0.
 * @param {number} i
 */
export function kolumnNamn(i) {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Ett tal som text, utan flyttalsbrus: 0.30000000000000004 blir 0.3. @param {string} v */
const talText = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? String(Number(n.toPrecision(15))) : v;
};

/**
 * En Excel-fil tolkad.
 * @param {Uint8Array} bytes
 * @returns {Promise<{ ok: true, xlsx: Xlsx } | { ok: false, skal: OfficeSkal }>}
 */
export async function tolkaXlsx(bytes) {
  const t = await medPaket(bytes, async (paket) => {
    const bok = await paket.huvuddel("xl/workbook.xml");
    const rot = await paket.xml(bok);
    if (!rot || rot.namn !== "workbook") return null;
    const pr = xmlForsta(rot, "workbookPr");
    const system1904 = ["1", "true"].includes(xmlAttr(pr, "date1904") ?? "");
    const rels = await paket.relationer(bok);

    /** @type {string[]} */
    let strangar = [];
    const styles = { datum: /** @type {boolean[]} */ ([]) };
    for (const r of rels.values()) {
      if (/\/sharedStrings$/.test(r.typ)) {
        const sst = await paket.xml(r.mal);
        strangar = xmlBarn(sst, "si").map((si) => xmlAlla(si, "t", new Set(["rPh"])).map(xmlText).join(""));
      } else if (/\/styles$/.test(r.typ)) {
        const st = await paket.xml(r.mal);
        /** @type {Map<number, string>} */
        const egna = new Map();
        for (const f of xmlBarn(xmlForsta(st, "numFmts"), "numFmt")) egna.set(Number(xmlAttr(f, "numFmtId")), xmlAttr(f, "formatCode") ?? "");
        // ⛔ Varje formatkod prövas en gång, inte en gång per cellformat som pekar på den: annars blir det antalet gånger längden.
        /** @type {Map<string, boolean>} */
        const provade = new Map();
        const arDatum = (/** @type {string} */ kod) => provade.get(kod) ?? provade.set(kod, arDatumformat(kod)).get(kod) === true;
        styles.datum = xmlBarn(xmlForsta(st, "cellXfs"), "xf").map((xf) => {
          const id = Number(xmlAttr(xf, "numFmtId") ?? 0);
          const kod = egna.get(id);
          return kod !== undefined ? arDatum(kod) : DATUMFORMAT.has(id);
        });
      }
    }

    const alla = xmlBarn(xmlForsta(rot, "sheets"), "sheet");
    /** @type {Xlsxblad[]} */
    const blad = [];
    for (const s of alla.slice(0, XLSX_BLAD_MAX)) {
      const namn = xmlAttr(s, "name") ?? "";
      const dold = ["hidden", "veryHidden"].includes(xmlAttr(s, "state") ?? "");
      const rel = rels.get(xmlAttr(s, "id", RELNS) ?? "");
      const tom = { namn, dold, diagram: false, kolumner: 0, rader: [], raderTotalt: 0, avkortadRader: false, avkortadKolumner: false };
      if (!rel) {
        blad.push(tom);
        continue;
      }
      if (/\/chartsheet$/.test(rel.typ)) {
        blad.push({ ...tom, diagram: true });
        continue;
      }
      const ark = await paket.xml(rel.mal);
      blad.push({ ...tom, ...lasBlad(ark, strangar, styles.datum, system1904) });
    }
    return { blad, bladTotalt: alla.length, avkortat: paket.lage.avkortat };
  });
  return t.ok ? { ok: true, xlsx: t.varde } : t;
}

/**
 * Ett blads rader med innehåll, högst `XLSX_RADER_MAX`, och kolumnerna fram till den sista med innehåll, högst `XLSX_KOLUMNER_MAX`.
 * @param {import("./xmlnod.js").Xmlnod | null} ark
 * @param {string[]} strangar
 * @param {boolean[]} datumstil
 * @param {boolean} system1904
 */
function lasBlad(ark, strangar, datumstil, system1904) {
  /** @type {Xlsxrad[]} */
  const rader = [];
  let raderTotalt = 0;
  let kolumner = 0;
  let avkortadKolumner = false;
  let foregaende = 0;
  for (const rad of xmlBarn(xmlForsta(ark, "sheetData"), "row")) {
    const nummer = Number(xmlAttr(rad, "r")) || foregaende + 1;
    foregaende = nummer;
    /** @type {Array<Xlsxcell | null>} */
    const celler = [];
    let kol = -1;
    for (const c of xmlBarn(rad, "c")) {
      const ref = xmlAttr(c, "r");
      kol = ref ? kolumnIndex(ref) : kol + 1;
      const cell = lasCell(c, strangar, datumstil, system1904);
      if (!cell || kol < 0) continue;
      if (kol >= XLSX_KOLUMNER_MAX) {
        avkortadKolumner = true;
        continue;
      }
      celler[kol] = cell;
    }
    if (celler.length === 0) continue;
    raderTotalt += 1;
    if (rader.length >= XLSX_RADER_MAX) continue;
    kolumner = Math.max(kolumner, celler.length);
    rader.push({ nummer, celler: Array.from(celler, (x) => x ?? null) });
  }
  for (const r of rader) while (r.celler.length < kolumner) r.celler.push(null);
  return { kolumner, rader, raderTotalt, avkortadRader: raderTotalt > rader.length, avkortadKolumner };
}

/**
 * En cell, eller `null` när den är tom.
 * @param {import("./xmlnod.js").Xmlnod} c
 * @param {string[]} strangar
 * @param {boolean[]} datumstil
 * @param {boolean} system1904
 * @returns {Xlsxcell | null}
 */
function lasCell(c, strangar, datumstil, system1904) {
  const typ = xmlAttr(c, "t") ?? "n";
  const fNod = xmlForsta(c, "f");
  const formel = fNod ? xmlText(fNod) || null : null;
  const vNod = xmlForsta(c, "v");
  const v = vNod ? xmlText(vNod) : null;
  if (typ === "inlineStr") {
    const text = xmlAlla(xmlForsta(c, "is"), "t", new Set(["rPh"])).map(xmlText).join("");
    return text || formel ? { typ: "text", text, formel } : null;
  }
  if (v === null) return formel ? { typ: "text", text: "", formel } : null;
  if (typ === "s") return { typ: "text", text: strangar[Number(v)] ?? "", formel };
  if (typ === "str") return { typ: "text", text: v, formel };
  if (typ === "b") return { typ: "bool", text: v === "1" || v === "true" ? "true" : "false", formel };
  if (typ === "e") return { typ: "fel", text: v, formel };
  if (typ === "d") return { typ: "datum", text: v.replace("T", " ").replace(/(:\d\d)(\.\d+)?Z?$/, "$1"), formel };
  if (v === "") return formel ? { typ: "text", text: "", formel } : null;
  const stil = Number(xmlAttr(c, "s") ?? 0);
  if (datumstil[stil] && Number.isFinite(Number(v))) return { typ: "datum", text: excelDatum(Number(v), system1904), formel };
  return { typ: "tal", text: talText(v), formel };
}

// ══ WORD ════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Delträd i ett stycke vars text inte är styckets: ritningar och textrutor (som dessutom står två gånger, i Choice och Fallback). */
const DOCX_HOPPA = new Set(["drawing", "pict", "AlternateContent", "txbxContent", "del", "object"]);

/**
 * Ett Word-dokument tolkat.
 * @param {Uint8Array} bytes
 * @returns {Promise<{ ok: true, docx: Docx } | { ok: false, skal: OfficeSkal }>}
 */
export async function tolkaDocx(bytes) {
  const t = await medPaket(bytes, async (paket) => {
    const del = await paket.huvuddel("word/document.xml");
    const rot = await paket.xml(del);
    if (!rot || rot.namn !== "document") return null;
    /** @type {Map<string, { niva: number | null, bas: string | null }>} */
    const mallar = new Map();
    for (const r of (await paket.relationer(del)).values()) {
      if (!/\/styles$/.test(r.typ)) continue;
      for (const s of xmlBarn(await paket.xml(r.mal), "style")) {
        const id = xmlAttr(s, "styleId");
        if (!id) continue;
        const namn = (xmlAttr(xmlForsta(s, "name"), "val") ?? "").toLowerCase();
        const rubrik = /^heading\s*(\d)$/.exec(namn);
        const disp = xmlAttr(xmlForsta(s, "pPr", "outlineLvl"), "val");
        const niva = namn === "title" ? 1 : rubrik ? Number(rubrik[1]) : disp !== null && Number(disp) < 9 ? Number(disp) + 1 : null;
        mallar.set(id, { niva, bas: xmlAttr(xmlForsta(s, "basedOn"), "val") });
      }
    }
    /** @param {string | null} id */
    const mallniva = (id) => {
      for (let k = 0; id && k < 10; k += 1) {
        const m = mallar.get(id);
        if (!m) return null;
        if (m.niva !== null) return m.niva;
        id = m.bas;
      }
      return null;
    };

    /** @type {Docxblock[]} */
    const block = [];
    let tecken = 0;
    let avkortat = paket.lage.avkortat;
    /** @param {Docxblock} b @param {number} langd */
    const lagg = (b, langd) => {
      if (block.length >= DOCX_BLOCK_MAX || tecken + langd > DOCX_TECKEN_MAX) {
        avkortat = true;
        return;
      }
      tecken += langd;
      block.push(b);
    };
    /** @param {import("./xmlnod.js").Xmlnod} behallare */
    const ga = (behallare) => {
      for (const b of xmlBarn(behallare)) {
        if (b.namn === "p") {
          const text = styckeText(b);
          if (!text.trim()) continue;
          const pPr = xmlForsta(b, "pPr");
          const disp = xmlAttr(xmlForsta(pPr, "outlineLvl"), "val");
          const niva = disp !== null && Number(disp) < 9 ? Number(disp) + 1 : mallniva(xmlAttr(xmlForsta(pPr, "pStyle"), "val"));
          const numPr = xmlForsta(pPr, "numPr");
          // En rubrik och en punkt trimmas: tabbar före texten är listans eller rubrikens indrag i Word, inte text (mätt i en .docx från LibreOffice).
          if (niva !== null) lagg({ typ: "rubrik", niva: Math.min(6, Math.max(1, niva)), text: text.trim() }, text.length);
          else if (numPr) lagg({ typ: "punkt", niva: Math.min(8, Number(xmlAttr(xmlForsta(numPr, "ilvl"), "val") ?? 0) || 0), text: text.trim() }, text.length);
          else lagg({ typ: "stycke", text }, text.length);
        } else if (b.namn === "tbl") {
          const tabell = lasTabell(xmlBarn(b, "tr").map((tr) => xmlBarn(tr, "tc").map((tc) => xmlBarn(tc, "p").map(styckeText).join("\n").trim())));
          lagg({ typ: "tabell", ...tabell }, tabell.rader.flat().join("").length);
        } else if (b.namn === "sdt") {
          const inne = xmlForsta(b, "sdtContent");
          if (inne) ga(inne);
        } else if (b.namn === "customXml" || b.namn === "ins" || b.namn === "smartTag") {
          ga(b);
        }
      }
    };
    ga(xmlForsta(rot, "body") ?? rot);
    return { block, avkortat };
  });
  return t.ok ? { ok: true, docx: t.varde } : t;
}

/**
 * Ett stycke som text: `t`, tabb och radbrytning, i ordning. Borttagen text, ritningar och textrutor räknas inte.
 * @param {import("./xmlnod.js").Xmlnod} p
 */
function styckeText(p) {
  let ut = "";
  /** @type {Array<import("./xmlnod.js").Xmlnod | string>} */
  const kvar = [...p.barn].reverse();
  while (kvar.length > 0) {
    const b = /** @type {import("./xmlnod.js").Xmlnod | string} */ (kvar.pop());
    if (typeof b === "string") continue;
    if (b.namn === "t") ut += xmlText(b);
    else if (b.namn === "tab" && b.barn.length === 0) ut += "\t";
    else if (b.namn === "br" || b.namn === "cr") ut += "\n";
    else if (b.namn === "noBreakHyphen") ut += "-";
    else if (!DOCX_HOPPA.has(b.namn)) for (let k = b.barn.length - 1; k >= 0; k -= 1) kvar.push(b.barn[k]);
  }
  return ut;
}

/**
 * En tabell med taken: högst `OFFICE_TABELL_RADER_MAX` rader och `OFFICE_TABELL_KOLUMNER_MAX` kolumner, alla rader lika breda.
 * @param {string[][]} rader
 * @returns {Officetabell}
 */
function lasTabell(rader) {
  // ⛔ En slinga, inte `Math.max(...)`: en tabell med hundratusentals rader hade gett fler argument än motorn tar (cllp/lifehub.app#884).
  let bredast = 0;
  for (const r of rader) if (r.length > bredast) bredast = r.length;
  const bredd = Math.min(bredast, OFFICE_TABELL_KOLUMNER_MAX);
  const visade = rader.slice(0, OFFICE_TABELL_RADER_MAX).map((r) => Array.from({ length: bredd }, (_, i) => r[i] ?? ""));
  return { rader: visade, avkortad: rader.length > visade.length || bredast > bredd };
}

// ══ POWERPOINT ══════════════════════════════════════════════════════════════════════════════════════════════════

/** Platshållarna som inte är bildens innehåll. */
const PPTX_HOPPA_PH = new Set(["sldNum", "dt", "ftr", "hdr"]);

/**
 * En PowerPoint-presentation tolkad.
 * @param {Uint8Array} bytes
 * @returns {Promise<{ ok: true, pptx: Pptx } | { ok: false, skal: OfficeSkal }>}
 */
export async function tolkaPptx(bytes) {
  const t = await medPaket(bytes, async (paket) => {
    const del = await paket.huvuddel("ppt/presentation.xml");
    const rot = await paket.xml(del);
    if (!rot || rot.namn !== "presentation") return null;
    const rels = await paket.relationer(del);
    const ordning = xmlBarn(xmlForsta(rot, "sldIdLst"), "sldId").map((s) => rels.get(xmlAttr(s, "id", RELNS) ?? "")?.mal).filter((m) => typeof m === "string");
    /** @type {Pptxbild[]} */
    const bilder = [];
    for (const [i, mal] of ordning.slice(0, PPTX_BILDER_MAX).entries()) {
      const sld = await paket.xml(/** @type {string} */ (mal));
      const bild = lasBild(sld, i + 1);
      for (const r of (await paket.relationer(/** @type {string} */ (mal))).values()) {
        if (!/\/notesSlide$/.test(r.typ)) continue;
        const notes = await paket.xml(r.mal);
        bild.anteckningar = xmlAlla(notes, "sp")
          .filter((sp) => xmlAttr(xmlForsta(sp, "nvSpPr", "nvPr", "ph"), "type") === "body")
          .flatMap((sp) => xmlBarn(xmlForsta(sp, "txBody"), "p").map(pptStycke))
          .filter((s) => s.trim())
          .join("\n");
      }
      bilder.push(bild);
    }
    return { bilder, bilderTotalt: ordning.length, avkortat: paket.lage.avkortat };
  });
  return t.ok ? { ok: true, pptx: t.varde } : t;
}

/**
 * En bild: rubriken, raderna, tabellerna och antalet foton, i formernas ordning.
 * @param {import("./xmlnod.js").Xmlnod | null} sld
 * @param {number} nummer
 * @returns {Pptxbild}
 */
function lasBild(sld, nummer) {
  /** @type {Pptxbild} */
  const bild = { nummer, dold: xmlAttr(sld, "show") === "0" || xmlAttr(sld, "show") === "false", rubrik: "", rader: [], tabeller: [], bilder: 0, anteckningar: "" };
  /** @type {import("./xmlnod.js").Xmlnod[]} */
  const kvar = [...xmlBarn(xmlForsta(sld, "cSld", "spTree"))].reverse();
  while (kvar.length > 0) {
    const f = /** @type {import("./xmlnod.js").Xmlnod} */ (kvar.pop());
    if (f.namn === "grpSp") {
      // Ett i taget: en grupp med hundratusentals former ryms inte som argument till ett anrop.
      const barn = xmlBarn(f);
      for (let k = barn.length - 1; k >= 0; k -= 1) kvar.push(barn[k]);
    } else if (f.namn === "pic") {
      bild.bilder += 1;
    } else if (f.namn === "graphicFrame") {
      const tbl = xmlAlla(f, "tbl")[0];
      if (tbl) bild.tabeller.push(lasTabell(xmlBarn(tbl, "tr").map((tr) => xmlBarn(tr, "tc").map((tc) => xmlBarn(xmlForsta(tc, "txBody"), "p").map(pptStycke).join("\n").trim()))));
    } else if (f.namn === "sp") {
      const ph = xmlAttr(xmlForsta(f, "nvSpPr", "nvPr", "ph"), "type");
      if (ph && PPTX_HOPPA_PH.has(ph)) continue;
      const stycken = xmlBarn(xmlForsta(f, "txBody"), "p");
      if ((ph === "title" || ph === "ctrTitle") && !bild.rubrik) {
        bild.rubrik = stycken.map(pptStycke).filter((s) => s.trim()).join(" ");
        continue;
      }
      for (const p of stycken) {
        const text = pptStycke(p);
        if (text.trim()) bild.rader.push({ niva: Math.min(8, Number(xmlAttr(xmlForsta(p, "pPr"), "lvl") ?? 0) || 0), text });
      }
    }
  }
  return bild;
}

/** Ett stycke i PowerPoint: `t` i körningar och fält, och radbrytningar. @param {import("./xmlnod.js").Xmlnod} p */
function pptStycke(p) {
  let ut = "";
  for (const b of xmlBarn(p)) {
    if (b.namn === "r" || b.namn === "fld") ut += xmlBarn(b, "t").map(xmlText).join("");
    else if (b.namn === "br") ut += "\n";
  }
  return ut;
}

