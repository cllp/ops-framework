import { deflateRawSync } from "node:zlib";

/**
 * Syntetiska Office-dokument för proven (cllp/lifehub.app#884): ett zip-arkiv byggt byte för byte, med delarna packade med deflate (eller lagrade), så att
 * inget riktigt dokument behöver ligga i repot. Delarna skrivs som XML-text här, i den form Word, Excel och PowerPoint sparar dem.
 */

const enc = new TextEncoder();

/**
 * Ett zip-arkiv. `lagrad` ger metod 0 i stället för deflate.
 * @param {Record<string, string | Uint8Array>} delar
 * @param {{ lagrad?: boolean }} [o]
 */
export function zipAv(delar, o = {}) {
  /** @type {number[]} */
  const ut = [];
  const u16 = (/** @type {number} */ v) => ut.push(v & 0xff, (v >> 8) & 0xff);
  const u32 = (/** @type {number} */ v) => ut.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);
  const poster = Object.entries(delar).map(([namn, innehall]) => {
    const data = typeof innehall === "string" ? enc.encode(innehall) : innehall;
    const packad = o.lagrad ? data : new Uint8Array(deflateRawSync(data));
    return { namn: enc.encode(namn), data, packad, metod: o.lagrad ? 0 : 8, plats: 0 };
  });
  for (const p of poster) {
    p.plats = ut.length;
    u32(0x04034b50); u16(20); u16(0x800); u16(p.metod); u16(0); u16(0); u32(0); u32(p.packad.length); u32(p.data.length); u16(p.namn.length); u16(0);
    for (const b of p.namn) ut.push(b);
    for (const b of p.packad) ut.push(b);
  }
  const start = ut.length;
  for (const p of poster) {
    u32(0x02014b50); u16(20); u16(20); u16(0x800); u16(p.metod); u16(0); u16(0); u32(0); u32(p.packad.length); u32(p.data.length);
    u16(p.namn.length); u16(0); u16(0); u16(0); u16(0); u32(0); u32(p.plats);
    for (const b of p.namn) ut.push(b);
  }
  const storlek = ut.length - start;
  u32(0x06054b50); u16(0); u16(0); u16(poster.length); u16(poster.length); u32(storlek); u32(start); u16(0);
  return new Uint8Array(ut);
}

const RELS_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const OFFDOC = `${R}/officeDocument`;

/** @param {Array<[string, string, string]>} rader id, typ, mål */
const rels = (rader) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="${RELS_NS}">${rader.map(([id, typ, mal]) => `<Relationship Id="${id}" Type="${typ}" Target="${mal}"/>`).join("")}</Relationships>`;

/**
 * En arbetsbok med två blad: det första med delade strängar, tal, en formel, ett datum, sant, ett fel och åäö, det andra dolt.
 * @param {{ blad1?: string, extraBlad?: number }} [o]
 */
export function xlsxFil(o = {}) {
  const extra = Array.from({ length: o.extraBlad ?? 0 }, (_, i) => i + 3);
  return zipAv({
    "[Content_Types].xml": `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>`,
    "_rels/.rels": rels([["rId1", OFFDOC, "xl/workbook.xml"]]),
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><workbookPr/><sheets><sheet name="Budget 2026" sheetId="1" r:id="rId1"/><sheet name="Gömt" sheetId="2" state="hidden" r:id="rId2"/>${extra.map((n) => `<sheet name="Blad${n}" sheetId="${n}" r:id="rId${n + 10}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": rels([
      ["rId1", `${R}/worksheet`, "worksheets/sheet1.xml"],
      ["rId2", `${R}/worksheet`, "/xl/worksheets/sheet2.xml"],
      ["rId3", `${R}/sharedStrings`, "sharedStrings.xml"],
      ["rId4", `${R}/styles`, "styles.xml"],
      ...extra.map((n) => /** @type {[string, string, string]} */ ([`rId${n + 10}`, `${R}/worksheet`, "worksheets/sheet2.xml"])),
    ]),
    "xl/sharedStrings.xml": `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="3" uniqueCount="3"><si><t>Post</t></si><si><t>Belopp</t></si><si><r><t>Hyra </t></r><r><t>lokal</t></r><rPh><t>fonetik</t></rPh></si></sst>`,
    "xl/styles.xml": `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy/mm/dd;@"/></numFmts><cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/></cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml":
      o.blad1 ??
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>
<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>
<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>12500.5</v></c></row>
<row r="3"><c r="A3" t="inlineStr"><is><t>Årsmöte på Söder</t></is></c><c r="B3"><f>B2*2</f><v>25001</v></c></row>
<row r="5"><c r="A5" s="1"><v>46357</v></c><c r="B5" t="b"><v>1</v></c><c r="C5" t="e"><v>#DIV/0!</v></c><c r="D5" s="2"><v>46357.5</v></c></row>
</sheetData></worksheet>`,
    "xl/worksheets/sheet2.xml": `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="str"><v>dold</v></c></row></sheetData></worksheet>`,
  });
}

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

/** Ett Word-dokument med rubriker, stycken, en punktlista, en tabell, en spårad borttagning och en textruta. @param {{ body?: string }} [o] */
export function docxFil(o = {}) {
  return zipAv({
    "[Content_Types].xml": `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>`,
    "_rels/.rels": rels([["rId1", OFFDOC, "word/document.xml"]]),
    "word/_rels/document.xml.rels": rels([["rId1", `${R}/styles`, "styles.xml"]]),
    "word/styles.xml": `<w:styles xmlns:w="${W}"><w:style w:type="paragraph" w:styleId="Rubrik1"><w:name w:val="heading 1"/></w:style><w:style w:type="paragraph" w:styleId="Rubrik2"><w:name w:val="heading 2"/></w:style><w:style w:type="paragraph" w:styleId="Egen"><w:name w:val="Egen rubrik"/><w:basedOn w:val="Rubrik2"/></w:style><w:style w:type="paragraph" w:styleId="Rubrik"><w:name w:val="Title"/></w:style></w:styles>`,
    "word/document.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${W}" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><w:body>${
      o.body ??
      `<w:p><w:pPr><w:pStyle w:val="Rubrik"/></w:pPr><w:r><w:t>Protokoll</w:t></w:r></w:p>
<w:p><w:pPr><w:pStyle w:val="Rubrik1"/></w:pPr><w:r><w:t>Årsmöte 2026</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">Mötet öppnades </w:t></w:r><w:r><w:t>kl 18 &amp; &lt;inga&gt; fler</w:t></w:r><w:del><w:r><w:delText>struket</w:delText></w:r></w:del></w:p>
<w:p/>
<w:p><w:pPr><w:pStyle w:val="Egen"/></w:pPr><w:r><w:t>Beslut</w:t></w:r></w:p>
<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:tab/><w:t>Budgeten antogs</w:t></w:r></w:p>
<w:p><w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>med en ändring</w:t></w:r></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Namn</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Roll</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>Anna</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Ordförande</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
<w:p><w:r><w:t>Före</w:t></w:r><w:r><mc:AlternateContent><mc:Choice><w:drawing><w:txbxContent><w:p><w:r><w:t>textruta</w:t></w:r></w:p></w:txbxContent></w:drawing></mc:Choice></mc:AlternateContent></w:r><w:r><w:tab/><w:t>efter</w:t></w:r></w:p>
<w:sdt><w:sdtContent><w:p><w:r><w:t>I en kontroll</w:t></w:r></w:p></w:sdtContent></w:sdt>`
    }<w:sectPr/></w:body></w:document>`,
  });
}

const P = "http://schemas.openxmlformats.org/presentationml/2006/main";
const A = "http://schemas.openxmlformats.org/drawingml/2006/main";

/** @param {string} innehall */
const sld = (innehall, show = "") => `<p:sld xmlns:p="${P}" xmlns:a="${A}"${show}><p:cSld><p:spTree><p:nvGrpSpPr/><p:grpSpPr/>${innehall}</p:spTree></p:cSld></p:sld>`;
/** @param {string} typ @param {string[]} stycken */
const sp = (typ, stycken) => `<p:sp><p:nvSpPr><p:cNvPr id="2" name="x"/><p:cNvSpPr/><p:nvPr>${typ ? `<p:ph type="${typ}"/>` : ""}</p:nvPr></p:nvSpPr><p:txBody><a:bodyPr/>${stycken.join("")}</p:txBody></p:sp>`;
/** @param {string} text @param {number} [lvl] */
const ap = (text, lvl) => `<a:p>${lvl ? `<a:pPr lvl="${lvl}"/>` : ""}<a:r><a:t>${text}</a:t></a:r></a:p>`;

/** En presentation med tre bilder i en annan ordning än filnamnen: rubrik och punkter, en tabell och ett foto, och en dold bild med anteckningar. @param {{ antal?: number, ersatt?: Record<string, string> }} [o] `ersatt` byter ut delar */
export function pptxFil(o = {}) {
  const fler = Array.from({ length: o.antal ?? 0 }, (_, i) => i + 4);
  return zipAv({
    "[Content_Types].xml": `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>`,
    "_rels/.rels": rels([["rId1", OFFDOC, "ppt/presentation.xml"]]),
    "ppt/presentation.xml": `<p:presentation xmlns:p="${P}" xmlns:r="${R}"><p:sldIdLst><p:sldId id="256" r:id="rId3"/><p:sldId id="257" r:id="rId1"/><p:sldId id="258" r:id="rId2"/>${fler.map((n) => `<p:sldId id="${300 + n}" r:id="rId${n + 10}"/>`).join("")}</p:sldIdLst></p:presentation>`,
    "ppt/_rels/presentation.xml.rels": rels([
      ["rId1", `${R}/slide`, "slides/slide1.xml"],
      ["rId2", `${R}/slide`, "slides/slide2.xml"],
      ["rId3", `${R}/slide`, "slides/slide3.xml"],
      ...fler.map((n) => /** @type {[string, string, string]} */ ([`rId${n + 10}`, `${R}/slide`, "slides/slide1.xml"])),
    ]),
    "ppt/slides/slide3.xml": sld(sp("ctrTitle", [ap("Verksamhetsplan")]) + sp("subTitle", [ap("Föreningen 2027")]) + sp("sldNum", [ap("1")])),
    "ppt/slides/slide1.xml": sld(
      sp("title", [ap("Mål")]) +
        sp("body", [ap("Fler medlemmar"), ap("Minst 40", 1)]) +
        `<p:pic><p:nvPicPr><p:cNvPr id="4" name="Foto"/></p:nvPicPr></p:pic>` +
        `<p:graphicFrame><a:graphic><a:graphicData><a:tbl><a:tr><a:tc><a:txBody><a:p><a:r><a:t>Kvartal</a:t></a:r></a:p></a:txBody></a:tc><a:tc><a:txBody><a:p><a:r><a:t>Antal</a:t></a:r></a:p></a:txBody></a:tc></a:tr><a:tr><a:tc><a:txBody><a:p><a:r><a:t>Q1</a:t></a:r></a:p></a:txBody></a:tc><a:tc><a:txBody><a:p><a:r><a:t>12</a:t></a:r></a:p></a:txBody></a:tc></a:tr></a:tbl></a:graphicData></a:graphic></p:graphicFrame>`,
    ),
    "ppt/slides/slide2.xml": sld(sp("title", [ap("Reserv")]) + `<p:grpSp>${sp("", [ap("I en grupp")])}</p:grpSp>`, ' show="0"'),
    "ppt/slides/_rels/slide2.xml.rels": rels([["rId1", `${R}/notesSlide`, "../notesSlides/notesSlide1.xml"]]),
    "ppt/notesSlides/notesSlide1.xml": `<p:notes xmlns:p="${P}" xmlns:a="${A}"><p:cSld><p:spTree>${sp("sldImg", [])}${sp("body", [ap("Säg detta högt")])}</p:spTree></p:cSld></p:notes>`,
    ...o.ersatt,
  });
}
