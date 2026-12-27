import { describe, expect, it } from "vitest";
import { granser } from "../lib/karta.js";
import { htmlSomText, tolkaEml } from "../lib/mejlfil.js";
import { excelDatum, tolkaDocx, tolkaPptx } from "../lib/officefil.js";
import { lasGeojson } from "../lib/geojson.js";
import { tolkaVcf } from "../lib/kalenderfil.js";
import { lasXml, xmlAttr, xmlText } from "../lib/xmlnod.js";
import { docxFil, pptxFil } from "./hjalp/officezip.js";

/*
 * En trasig eller fientlig fil ger ett nej eller ett ersättningstecken, aldrig ett kast (cllp/lifehub.app#884).
 *
 * De stora fallen är valda över motorns tak för hur många argument ett anrop tar (runt hundratusen): en spridning av en så stor lista kastar `RangeError`.
 */
const MANGA = 300_000;
const ERSATT = "\uFFFD";

describe("⛔ en teckenreferens utan giltigt tecken blir U+FFFD, som i en webbläsare", () => {
  const OGILTIGA = ["&#0;", "&#55296;", "&#57343;", "&#1114112;", "&#99999999;", "&#9999999999999999999999;"];

  it.each(OGILTIGA)("mejlets HTML: %s", (ref) => {
    expect(htmlSomText(`a${ref}b`)).toBe(`a${ERSATT}b`);
  });

  it.each([...OGILTIGA, "&#x0;", "&#xD800;", "&#x110000;", "&#xFFFFFFFFFFFFFFFF;"])("XML, text och attribut: %s", (ref) => {
    const x = lasXml(`<a k="${ref}">${ref}</a>`);
    if (!x.ok) throw new Error(x.orsak);
    expect(xmlText(x.rot)).toBe(ERSATT);
    expect(xmlAttr(x.rot, "k")).toBe(ERSATT);
  });

  // En webbläsare läser inte de här som referenser alls: de står kvar som text.
  it.each(["&#;", "&#-1;", "&#x;"])("det som inte är en referens står kvar: %s", (ref) => {
    expect(htmlSomText(`a${ref}b`)).toBe(`a${ref}b`);
    const x = lasXml(`<a>${ref}</a>`);
    expect(x.ok && xmlText(x.rot)).toBe(ref);
  });

  it("giltiga tecken är som förut, också det största", () => {
    expect(htmlSomText("&#229;&#128512;&#1114111;")).toBe("å😀\u{10FFFF}");
    const x = lasXml("<a>&#229;&#x1F600;&#x10FFFF;</a>");
    expect(x.ok && xmlText(x.rot)).toBe("å😀\u{10FFFF}");
  });

  it("ett helt mejl med en sådan referens öppnas", () => {
    const t = tolkaEml(new TextEncoder().encode("Subject: a\r\nContent-Type: text/html\r\n\r\nx&#99999999;y"));
    expect(t.ok && t.mejl.text).toBe(`x${ERSATT}y`);
  });
});

describe("⛔ mycket stora listor", () => {
  it("en Word-tabell med hundratusentals rader", async () => {
    const t = await tolkaDocx(docxFil({ body: `<w:tbl>${"<w:tr/>".repeat(MANGA)}</w:tbl>` }));
    expect(t.ok && t.docx.block[0]).toMatchObject({ typ: "tabell", avkortad: true });
  }, 60_000);

  it("en PowerPoint-grupp med hundratusentals former", async () => {
    const bild = `<p:sld xmlns:p="p"><p:cSld><p:spTree><p:grpSp>${"<p:pic/>".repeat(MANGA)}</p:grpSp></p:spTree></p:cSld></p:sld>`;
    const t = await tolkaPptx(pptxFil({ ersatt: { "ppt/slides/slide1.xml": bild } }));
    expect(t.ok && t.pptx.bilder.some((b) => b.bilder === MANGA)).toBe(true);
  }, 60_000);

  it("ett vCard i quoted-printable som inte är UTF-8", () => {
    const t = tolkaVcf(`BEGIN:VCARD\r\nFN;ENCODING=QUOTED-PRINTABLE:=C5${"a".repeat(MANGA)}\r\nEND:VCARD`);
    expect(t.ok && t.kontakter[0].namn).toBe(`Å${"a".repeat(MANGA)}`);
  });
});

describe("⛔ djupt nästlad GeoJSON", () => {
  const DJUP = 100_000;
  const punkt = '{"type":"Point","coordinates":[1,2]}';

  it("geometrisamlingar i geometrisamlingar", () => {
    const text = `${'{"type":"GeometryCollection","geometries":['.repeat(DJUP)}${punkt}${"]}".repeat(DJUP)}`;
    const l = lasGeojson(text);
    expect(l.ok && l.samling.features.map((f) => f.geometry.type)).toEqual(["Point"]);
  });

  it("ordningen mellan delarna är kvar", () => {
    const g = (/** @type {number} */ x) => ({ type: "Point", coordinates: [x, 0] });
    const samling = { type: "GeometryCollection", geometries: [g(1), { type: "GeometryCollection", geometries: [g(2), g(3)] }, g(4)] };
    const l = lasGeojson({ type: "Feature", id: "a", properties: { namn: "n" }, geometry: samling });
    expect(l.ok && l.samling.features.map((f) => [f.id, f.properties?.namn, /** @type {number[]} */ (f.geometry.coordinates)[0]])).toEqual([1, 2, 3, 4].map((x) => ["a", "n", x]));
  });

  it("kartans gränser ur djupt nästlade koordinater", () => {
    const l = lasGeojson(`{"type":"Polygon","coordinates":${"[".repeat(DJUP)}[1,2]${"]".repeat(DJUP)}}`);
    expect(l.ok && granser(l.samling)).toEqual([[1, 2], [1, 2]]);
  });
});

describe("ett Excel-tal som inte blir något datum visas som talet", () => {
  it.each([1e300, 1e10])("%s", (tal) => {
    expect(excelDatum(tal)).toBe(String(tal));
  });
});
