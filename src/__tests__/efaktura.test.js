import { describe, expect, it } from "vitest";
import { EFAKTURA_RADER, efakturaSort, tolkaEfaktura, ublOre } from "../lib/efaktura.js";
import { avkodaXml, formateraXml, lasXml, xmlBarn, xmlText } from "../lib/xmlnod.js";
import { BILAGAMIME, FILMIME, arXmlfil, lagringsContentDisposition, mimeForFil, mimeUrFilnamn, normaliseraMime } from "../lib/bibliotek.js";
import { FAKTURA_TVA_SATSER, KREDITNOTA, MED_DTD, TRASIG_XML, VANLIG_XML } from "./efaktura-fixtur.js";

/*
 * Tolken för e-fakturor och annan XML (cllp/lifehub.app#884). Röda före den här ändringen: `lib/efaktura.js` fanns inte, och en .xml fick tom typ och nekades.
 * XML-läsaren är `lib/xmlnod.js` (0.277.0), med det den här ändringen lade till: `orsak`, namnen som i filen, `xmlBarn` med namnrymd, `avkodaXml` och `formateraXml`.
 * Syntetiska fakturor ur `efaktura-fixtur.js`.
 */

describe("e-faktura i Peppol BIS 3 (#884)", () => {
  it("en faktura med två momssatser: rubriken, parterna, raderna, momsen per sats och summorna i öre", () => {
    const t = tolkaEfaktura(FAKTURA_TVA_SATSER);
    if (!t.ok) throw new Error(t.skal);
    const f = t.faktura;
    expect(f.sort).toBe("faktura");
    expect(f.nummer).toBe("F-2026-0042");
    expect(f.datum).toBe("2026-11-15");
    expect(f.forfallodag).toBe("2026-12-15");
    expect(f.valuta).toBe("SEK");
    expect(f.referens).toBe("Kim Testsson");
    expect(f.villkor).toBe("30 dagar netto");
    expect(f.anteckningar).toEqual(["Tack för uppdraget."]);
    expect(f.leverantor).toMatchObject({ namn: "Påhittade Konsult AB", orgnr: "559999-0001", momsnr: "SE559999000101", skatteuppgift: "Godkänd för F-skatt", peppolId: "0007:5599990001" });
    expect(f.leverantor.adress).toEqual(["Exempelgatan 1", "111 22 Stockholm", "SE"]);
    expect(f.kopare).toMatchObject({ namn: "Testköparen HB", orgnr: "969999-0002", momsnr: null });
    expect(f.rader).toHaveLength(2);
    expect(f.rader[0]).toMatchObject({ namn: "Konsulttimmar", antal: "10", enhet: "tim", pris: 100000, belopp: 1000000, momssats: 25 });
    expect(f.rader[1]).toMatchObject({ namn: "Bok", beskrivning: "Handbok i bokföring", antal: "2", enhet: "st", pris: 12550, belopp: 25100, momssats: 6 });
    expect(f.moms).toEqual([
      { kategori: "S", sats: 25, underlag: 1000000, belopp: 250000, undantag: null },
      { kategori: "S", sats: 6, underlag: 25100, belopp: 1506, undantag: null },
    ]);
    expect(f.summor).toMatchObject({ rader: 1025100, exklMoms: 1025100, moms: 251506, inklMoms: 1276606, attBetala: 1276606, rabatter: null, forskott: null });
    // Summorna går jämnt ut i öre, utan flyttalsfel: raderna, momsen per sats och att betala.
    expect(f.rader.reduce((s, r) => s + (r.belopp ?? 0), 0)).toBe(f.summor.exklMoms);
    expect(f.moms.reduce((s, m) => s + (m.belopp ?? 0), 0)).toBe(f.summor.moms);
    expect((f.summor.exklMoms ?? 0) + (f.summor.moms ?? 0)).toBe(f.summor.attBetala);
    expect(f.betalning).toEqual([
      { kod: "30", sort: "bankgiro", konto: "5555-0101", kontonamn: null, bic: null, referens: "4200000000123" },
      { kod: "58", sort: "iban", konto: "SE00 5000 0000 0583 9825 7466", kontonamn: null, bic: "ESSESESS", referens: "4200000000123" },
    ]);
    expect(f.saknas).toEqual([]);
    expect(f.varningar).toEqual([]);
  });

  it("en kreditnota är en kreditnota: sorten, vad den krediterar, och förfallodagen ur betalningssättet", () => {
    const t = tolkaEfaktura(KREDITNOTA);
    if (!t.ok) throw new Error(t.skal);
    expect(t.faktura.sort).toBe("kreditnota");
    expect(t.faktura.typkod).toBe("381");
    expect(t.faktura.krediterar).toEqual(["F-2026-0042"]);
    expect(t.faktura.forfallodag).toBe("2026-12-20");
    expect(t.faktura.rader).toEqual([expect.objectContaining({ namn: "Felaktigt debiterad timme", antal: "1", belopp: 100000 })]);
    expect(t.faktura.summor.attBetala).toBe(125000);
    // Utan konto i betalningssättet: betalningen finns, men inget konto gissas fram.
    expect(t.faktura.betalning).toEqual([{ kod: "30", sort: null, konto: null, kontonamn: null, bic: null, referens: null }]);
  });

  it("vanlig XML är inte en faktura, och visas med indrag", () => {
    expect(tolkaEfaktura(VANLIG_XML)).toMatchObject({ ok: false, orsak: "inte-efaktura" });
    const las = lasXml(VANLIG_XML);
    if (!las.ok) throw new Error(las.orsak);
    expect(efakturaSort(las.rot)).toBeNull();
    // Kommentaren finns inte i läsarens träd, och visas inte.
    expect(formateraXml(las.rot)).toEqual({
      rader: ['<katalog version="2">', '  <bok id="b1">', "    <titel>Röda rummet &amp; annat</titel>", "    <sidor>320</sidor>", "  </bok>", "  <tom/>", "</katalog>"],
      avkortad: false,
    });
  });

  it("ett element i fakturans namnrymd men med ett annat namn, eller Invoice i en annan namnrymd, är inte en faktura (namnrymden avgör, inte namnet)", () => {
    expect(tolkaEfaktura(`<Invoice xmlns="urn:exempel:faktura"><ID>1</ID></Invoice>`)).toMatchObject({ ok: false, orsak: "inte-efaktura" });
    expect(tolkaEfaktura(`<Order xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"/>`)).toMatchObject({ ok: false, orsak: "inte-efaktura" });
  });

  it("trasig XML ger trasig, inte ett halvt dokument", () => {
    expect(lasXml(TRASIG_XML)).toMatchObject({ ok: false, orsak: "trasig" });
    expect(tolkaEfaktura(TRASIG_XML)).toMatchObject({ ok: false, orsak: "trasig" });
  });

  it("en fil med DTD läses inte alls: ingen entitet expanderas och ingen fil på maskinen nås", () => {
    const t = lasXml(MED_DTD);
    expect(t).toMatchObject({ ok: false, orsak: "dtd" });
    expect(JSON.stringify(t)).not.toContain("root:");
    expect(tolkaEfaktura(MED_DTD)).toMatchObject({ ok: false, orsak: "dtd" });
  });

  it("för djup nästling ger djup, inte ett halvt dokument", () => {
    expect(lasXml("<a>".repeat(300))).toEqual({ ok: false, orsak: "djup" });
    expect(tolkaEfaktura("<a>".repeat(300))).toMatchObject({ ok: false, orsak: "djup" });
  });

  it("ett ID i fel namnrymd är inte fakturans nummer: tolken frågar med namnrymd (xmlBarn med ns)", () => {
    const annan = FAKTURA_TVA_SATSER.replace("<cbc:ID>F-2026-0042</cbc:ID>", '<x:ID xmlns:x="urn:annan">F-2026-0042</x:ID>');
    const t = tolkaEfaktura(annan);
    if (!t.ok) throw new Error(t.skal);
    expect(t.faktura.nummer).toBeNull();
    expect(t.faktura.saknas).toContain("nummer");
  });

  it("en faktura som slutar mitt i läses så långt den räcker, säger avbruten, och det som inte hann läsas saknas", () => {
    const halv = FAKTURA_TVA_SATSER.slice(0, FAKTURA_TVA_SATSER.indexOf("<cac:LegalMonetaryTotal>") + 30);
    const t = tolkaEfaktura(halv);
    if (!t.ok) throw new Error(t.skal);
    expect(t.faktura.avbruten).toBe(true);
    expect(t.faktura.nummer).toBe("F-2026-0042");
    expect(t.faktura.summor.attBetala).toBeNull();
    expect(t.faktura.saknas).toEqual(expect.arrayContaining(["attBetala", "rader"]));
    expect(tolkaEfaktura(FAKTURA_TVA_SATSER).ok && /** @type {any} */ (tolkaEfaktura(FAKTURA_TVA_SATSER)).faktura.avbruten).toBe(false);
  });

  it("ett belopp som inte går att läsa blir null, räknas i varningar och fältet står i saknas", () => {
    const t = tolkaEfaktura(FAKTURA_TVA_SATSER.replace("<cbc:PayableAmount currencyID=\"SEK\">12766.06", "<cbc:PayableAmount currencyID=\"SEK\">12 766,06").replace(/<cbc:DueDate>.*<\/cbc:DueDate>/, ""));
    if (!t.ok) throw new Error(t.skal);
    expect(t.faktura.summor.attBetala).toBeNull();
    expect(t.faktura.varningar).toEqual([{ falt: "att betala", text: "12 766,06" }]);
    expect(t.faktura.forfallodag).toBeNull();
    expect(t.faktura.saknas).toEqual(["forfallodag", "attBetala"]);
  });

  it(`högst ${EFAKTURA_RADER} rader tolkas, och antalRader säger hur många som fanns`, () => {
    const rad = FAKTURA_TVA_SATSER.slice(FAKTURA_TVA_SATSER.indexOf("<cac:InvoiceLine>"), FAKTURA_TVA_SATSER.indexOf("</cac:InvoiceLine>") + "</cac:InvoiceLine>".length);
    const manga = FAKTURA_TVA_SATSER.replace("</Invoice>", `${rad.repeat(EFAKTURA_RADER + 5)}</Invoice>`);
    const t = tolkaEfaktura(manga);
    if (!t.ok) throw new Error(t.skal);
    expect(t.faktura.rader).toHaveLength(EFAKTURA_RADER);
    expect(t.faktura.antalRader).toBe(EFAKTURA_RADER + 7);
  });

  it("formaterad XML kapas vid taket och säger det", () => {
    const las = lasXml(`<a>${"<b>x</b>".repeat(50)}</a>`);
    if (!las.ok) throw new Error(las.orsak);
    const ut = formateraXml(las.rot, { maxRader: 10 });
    expect(ut.rader).toHaveLength(10);
    expect(ut.avkortad).toBe(true);
  });

  it("ublOre räknar i öre utan flyttal, och vägrar det som inte är ett xsd:decimal", () => {
    expect(ublOre("0.10")).toBe(10);
    expect(ublOre("0.20")).toBe(20);
    expect(ublOre("+1250")).toBe(125000);
    expect(ublOre("-15.06")).toBe(-1506);
    expect(ublOre("12.345")).toBe(1235);
    expect(ublOre("12,50")).toBeNull();
    expect(ublOre("1e3")).toBeNull();
    expect(ublOre("")).toBeNull();
  });

  it("byten läses som UTF-8, och som deklarerad ISO-8859-1 när de inte är UTF-8", () => {
    expect(avkodaXml(new TextEncoder().encode("<a>Åsa</a>"))).toBe("<a>Åsa</a>");
    const latin1 = Uint8Array.from([...'<?xml version="1.0" encoding="ISO-8859-1"?><a>'].map((c) => c.charCodeAt(0)).concat([0xc5, 0x73, 0x61], [..."</a>"].map((c) => c.charCodeAt(0))));
    expect(avkodaXml(latin1)).toContain("<a>Åsa</a>");
  });
});

describe("XML-läsaren, det 0.278.0 lade till (#884)", () => {
  it("namnen står som i filen, med prefix och namnrymdsdeklarationer, och xmlBarn kan fråga med namnrymd", () => {
    const las = lasXml(`<a:r xmlns:a="urn:a" xmlns:b="urn:b" b:id="7"><a:x>1</a:x><b:x>2</b:x></a:r>`);
    if (!las.ok) throw new Error(las.orsak);
    expect(xmlBarn(las.rot, "x")).toHaveLength(2);
    expect(xmlBarn(las.rot, "x", "urn:b").map(xmlText)).toEqual(["2"]);
    expect(xmlBarn(las.rot, "x", "urn:c")).toEqual([]);
    expect(formateraXml(las.rot).rader).toEqual(['<a:r xmlns:a="urn:a" xmlns:b="urn:b" b:id="7">', "  <a:x>1</a:x>", "  <b:x>2</b:x>", "</a:r>"]);
  });

  it("ett nej säger varför: dtd, djup eller trasig", () => {
    expect(lasXml(MED_DTD)).toEqual({ ok: false, orsak: "dtd" });
    expect(lasXml("<a>".repeat(300))).toEqual({ ok: false, orsak: "djup" });
    expect(lasXml("<a></b>")).toEqual({ ok: false, orsak: "trasig" });
    expect(lasXml("bara text")).toEqual({ ok: false, orsak: "trasig" });
  });
});

describe("XML-filen i Biblioteket (#884)", () => {
  it("en .xml får application/xml, också när webbläsaren säger text/xml eller ingenting, och typen tas emot", () => {
    expect(mimeUrFilnamn("faktura.xml")).toBe("application/xml");
    expect(mimeForFil("faktura.xml", "")).toBe("application/xml");
    expect(mimeForFil("faktura.xml", "text/xml")).toBe("application/xml");
    expect(normaliseraMime("text/xml; charset=utf-8")).toBe("application/xml");
    expect(FILMIME).toContain("application/xml");
    expect(arXmlfil({ fil: { namn: "12345.xml", mime: "application/xml" } })).toBe(true);
    expect(arXmlfil({ fil: { namn: "brev.eml", mime: "message/rfc822" } })).toBe(false);
  });

  it("XML laddas upp som en bilaga, så att en direktlänk laddar ned den och aldrig ritar den", () => {
    expect(BILAGAMIME).toContain("application/xml");
    expect(lagringsContentDisposition("application/xml", "faktura.xml")).toMatch(/^attachment; filename="faktura.xml"/);
    expect(lagringsContentDisposition("application/xml", "")).toMatch(/^attachment; filename="dokument.xml"/);
  });
});
