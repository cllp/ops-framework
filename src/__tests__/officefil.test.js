import { describe, expect, it } from "vitest";
import { DOCX_BLOCK_MAX, OFFICE_DEL_BYTE, XLSX_BLAD_MAX, XLSX_KOLUMNER_MAX, XLSX_RADER_MAX, arDatumformat, excelDatum, kolumnIndex, kolumnNamn, tolkaDocx, tolkaPptx, tolkaXlsx } from "../lib/officefil.js";
import { lasXml, xmlAttr, xmlText } from "../lib/xmlnod.js";
import { lasZippost, tolkaZip } from "../lib/zipfil.js";
import { docxFil, pptxFil, xlsxFil, zipAv } from "./hjalp/officezip.js";

/**
 * Excel, Word och PowerPoint tolkade (cllp/lifehub.app#884). Varje fil byggs här av provet (`hjalp/officezip.js`): inga riktiga dokument i repot.
 *
 * Mutationer, och vilket prov som blir rött:
 * - Utan uppackningen i `lasZippost` (deflate läses som lagrad): varje tolkningsprov, eftersom delarna är packade.
 * - Utan taket medan det packas upp: provet om zip-bomben.
 * - Utan delade strängar, utan datumformatet eller med formeln i stället för värdet: Excel-provet.
 * - Med `delText` eller textrutan i texten: Word-provet.
 * - Utan relationerna (bilderna i filnamnens ordning): PowerPoint-provet.
 */

describe("⛔ en post i ett zip-arkiv packas upp, med tak", () => {
  it("deflate och lagrad ger samma innehåll", async () => {
    for (const lagrad of [false, true]) {
      const bytes = zipAv({ "a.txt": "Hej på dig" }, { lagrad });
      const z = tolkaZip(bytes);
      if (!z.ok) throw new Error("inte zip");
      const r = await lasZippost(bytes, z.zip.poster[0], 1000);
      expect(r.ok && new TextDecoder().decode(r.data)).toBe("Hej på dig");
      expect(r.ok && r.avkortad).toBe(false);
    }
  });

  it("en zip-bomb packas upp till taket och inte längre, och sägs avkortad", async () => {
    const bomb = new Uint8Array(50 * 1024 * 1024);
    const bytes = zipAv({ "bomb.xml": bomb });
    expect(bytes.length).toBeLessThan(200_000);
    const z = tolkaZip(bytes);
    if (!z.ok) throw new Error("inte zip");
    const r = await lasZippost(bytes, z.zip.poster[0], 1024 * 1024);
    expect(r.ok && r.data.length).toBe(1024 * 1024);
    expect(r.ok && r.avkortad).toBe(true);
  });

  it("trasig deflate ger ett nej, inte ett undantag", async () => {
    const bytes = zipAv({ "a.txt": new Uint8Array([0xff, 0xff, 0xff, 0xff]) }, { lagrad: true });
    const z = tolkaZip(bytes);
    if (!z.ok) throw new Error("inte zip");
    const r = await lasZippost(bytes, { ...z.zip.poster[0], metod: 8 }, 1000);
    expect(r).toEqual({ ok: false, skal: "trasig" });
  });
});

describe("⛔ XML-läsaren", () => {
  it("namnrymder, entiteter och CDATA, och ingen DTD", () => {
    const x = lasXml(`<?xml version="1.0"?><a:rot xmlns:a="urn:a" xmlns:r="urn:r/relationships" id="1" r:id="rId2"><a:t>&lt;b&gt; &amp; &#229;&#xE4;</a:t><![CDATA[<i>]]></a:rot>`);
    expect(x.ok).toBe(true);
    if (!x.ok) return;
    expect(x.rot.namn).toBe("rot");
    expect(x.rot.ns).toBe("urn:a");
    expect(xmlAttr(x.rot, "id", "")).toBe("1");
    expect(xmlAttr(x.rot, "id", (ns) => ns.endsWith("/relationships"))).toBe("rId2");
    expect(xmlText(x.rot)).toBe("<b> & åä<i>");
    expect(lasXml(`<!DOCTYPE a [<!ENTITY x "y">]><a>&x;</a>`).ok).toBe(false);
  });

  it("ett avbrutet dokument läses så långt det räcker och sägs avbrutet, och för djup nästling ger ett nej", () => {
    const x = lasXml(`<a><b>ett</b><b>tv`);
    expect(x.ok && x.avbruten).toBe(true);
    expect(x.ok && xmlText(x.rot)).toBe("etttv");
    expect(lasXml("<a>".repeat(1000)).ok).toBe(false);
    expect(lasXml("<a></b>").ok).toBe(false);
  });
});

describe("⛔ Excel", () => {
  it("bladen, delade strängar, tal, formelns sparade värde, datum, sant, fel och åäö", async () => {
    const t = await tolkaXlsx(xlsxFil());
    expect(t.ok).toBe(true);
    if (!t.ok) return;
    expect(t.xlsx.blad.map((b) => [b.namn, b.dold])).toEqual([["Budget 2026", false], ["Gömt", true]]);
    const [b] = t.xlsx.blad;
    expect(b.kolumner).toBe(4);
    expect(b.rader.map((r) => r.nummer)).toEqual([1, 2, 3, 5]);
    const text = b.rader.map((r) => r.celler.map((c) => c?.text ?? ""));
    expect(text).toEqual([
      ["Post", "Belopp", "", ""],
      ["Hyra lokal", "12500.5", "", ""],
      ["Årsmöte på Söder", "25001", "", ""],
      ["2026-12-01", "true", "#DIV/0!", "2026-12-01 12:00"],
    ]);
    expect(b.rader[2].celler[1]).toEqual({ typ: "tal", text: "25001", formel: "B2*2" });
    expect(b.rader[3].celler.map((c) => c?.typ)).toEqual(["datum", "bool", "fel", "datum"]);
    expect(t.xlsx.blad[1].rader[0].celler[0]?.text).toBe("dold");
    expect(t.xlsx.avkortat).toBe(false);
  });

  it("taken: blad, rader och kolumner sägs", async () => {
    const rader = Array.from({ length: XLSX_RADER_MAX + 5 }, (_, i) => `<row r="${i + 1}"><c r="A${i + 1}"><v>${i}</v></c></row>`).join("");
    const bred = `<row r="${XLSX_RADER_MAX + 10}"><c r="${kolumnNamn(XLSX_KOLUMNER_MAX + 2)}${XLSX_RADER_MAX + 10}"><v>1</v></c></row>`;
    const t = await tolkaXlsx(xlsxFil({ blad1: `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rader}${bred}</sheetData></worksheet>`, extraBlad: XLSX_BLAD_MAX }));
    if (!t.ok) throw new Error(t.skal);
    expect(t.xlsx.blad.length).toBe(XLSX_BLAD_MAX);
    expect(t.xlsx.bladTotalt).toBe(XLSX_BLAD_MAX + 2);
    const [b] = t.xlsx.blad;
    expect(b.rader.length).toBe(XLSX_RADER_MAX);
    expect(b.raderTotalt).toBe(XLSX_RADER_MAX + 5);
    expect(b.avkortadRader).toBe(true);
    expect(b.avkortadKolumner).toBe(true);
  });

  it("ett blad större än delens tak visar början och säger att filen är avkortad", async () => {
    const rad = (/** @type {number} */ i) => `<row r="${i}"><c r="A${i}" t="inlineStr"><is><t>${"x".repeat(200)}</t></is></c></row>`;
    const antal = Math.ceil(OFFICE_DEL_BYTE / 240) + 10;
    const t = await tolkaXlsx(xlsxFil({ blad1: `<worksheet><sheetData>${Array.from({ length: antal }, (_, i) => rad(i + 1)).join("")}</sheetData></worksheet>` }));
    if (!t.ok) throw new Error(t.skal);
    expect(t.xlsx.avkortat).toBe(true);
    expect(t.xlsx.blad[0].rader.length).toBe(XLSX_RADER_MAX);
  });

  it("hjälparna: kolumner, datumformat och serienummer", () => {
    expect([kolumnIndex("A1"), kolumnIndex("Z9"), kolumnIndex("AA1"), kolumnIndex("AX3")]).toEqual([0, 25, 26, 49]);
    expect([kolumnNamn(0), kolumnNamn(25), kolumnNamn(26), kolumnNamn(701), kolumnNamn(702)]).toEqual(["A", "Z", "AA", "ZZ", "AAA"]);
    expect([arDatumformat("yyyy-mm-dd"), arDatumformat("[h]:mm"), arDatumformat('#,##0 "kr"'), arDatumformat("[Red]0.00"), arDatumformat("General")]).toEqual([true, true, false, false, false]);
    expect([excelDatum(1), excelDatum(61), excelDatum(0.75), excelDatum(0, true)]).toEqual(["1899-12-31", "1900-03-01", "18:00", "1904-01-01"]);
  });
});

describe("⛔ Word", () => {
  it("rubriker ur formatmallen, stycken, punkter, tabellen, utan borttagen text och utan textrutan", async () => {
    const t = await tolkaDocx(docxFil());
    expect(t.ok).toBe(true);
    if (!t.ok) return;
    expect(t.docx.block).toEqual([
      { typ: "rubrik", niva: 1, text: "Protokoll" },
      { typ: "rubrik", niva: 1, text: "Årsmöte 2026" },
      { typ: "stycke", text: "Mötet öppnades kl 18 & <inga> fler" },
      { typ: "rubrik", niva: 2, text: "Beslut" },
      { typ: "punkt", niva: 0, text: "Budgeten antogs" },
      { typ: "punkt", niva: 1, text: "med en ändring" },
      { typ: "tabell", rader: [["Namn", "Roll"], ["Anna", "Ordförande"]], avkortad: false },
      { typ: "stycke", text: "Före\tefter" },
      { typ: "stycke", text: "I en kontroll" },
    ]);
    expect(t.docx.avkortat).toBe(false);
  });

  it("taket för antalet block sägs", async () => {
    const t = await tolkaDocx(docxFil({ body: Array.from({ length: DOCX_BLOCK_MAX + 3 }, (_, i) => `<w:p><w:r><w:t>Rad ${i}</w:t></w:r></w:p>`).join("") }));
    if (!t.ok) throw new Error(t.skal);
    expect(t.docx.block.length).toBe(DOCX_BLOCK_MAX);
    expect(t.docx.avkortat).toBe(true);
  });
});

describe("⛔ PowerPoint", () => {
  it("bilderna i presentationens ordning, med rubrik, nivåer, tabell, foton, dold bild och anteckningar", async () => {
    const t = await tolkaPptx(pptxFil());
    expect(t.ok).toBe(true);
    if (!t.ok) return;
    expect(t.pptx.bilder).toEqual([
      { nummer: 1, dold: false, rubrik: "Verksamhetsplan", rader: [{ niva: 0, text: "Föreningen 2027" }], tabeller: [], bilder: 0, anteckningar: "" },
      {
        nummer: 2,
        dold: false,
        rubrik: "Mål",
        rader: [{ niva: 0, text: "Fler medlemmar" }, { niva: 1, text: "Minst 40" }],
        tabeller: [{ rader: [["Kvartal", "Antal"], ["Q1", "12"]], avkortad: false }],
        bilder: 1,
        anteckningar: "",
      },
      { nummer: 3, dold: true, rubrik: "Reserv", rader: [{ niva: 0, text: "I en grupp" }], tabeller: [], bilder: 0, anteckningar: "Säg detta högt" },
    ]);
    expect(t.pptx.bilderTotalt).toBe(3);
  });
});

describe("⛔ fel fil ger ett nej med skälet, aldrig ett undantag", () => {
  it("fel sort, inte zip, OLE och trasig del", async () => {
    expect(await tolkaXlsx(docxFil())).toEqual({ ok: false, skal: "inte-office" });
    expect(await tolkaPptx(xlsxFil())).toEqual({ ok: false, skal: "inte-office" });
    expect(await tolkaDocx(new TextEncoder().encode("bara text, inget arkiv här alls"))).toEqual({ ok: false, skal: "inte-zip" });
    expect(await tolkaDocx(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]))).toEqual({ ok: false, skal: "skyddad" });
    const trasig = zipAv({ "_rels/.rels": `<Relationships xmlns="x"/>`, "word/document.xml": "<w:document><w:body>" + "<w:p>".repeat(3) }, { lagrad: true });
    expect(await tolkaDocx(trasig)).toEqual({ ok: false, skal: "trasig" });
    const ogiltig = zipAv({ "word/document.xml": "<a></b>" });
    expect(await tolkaDocx(ogiltig)).toEqual({ ok: false, skal: "trasig" });
  });
});
