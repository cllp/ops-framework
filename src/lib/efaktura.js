/**
 * En e-faktura i Peppol BIS 3 (UBL 2.1) tolkad, som faktura eller kreditnota (cllp/lifehub.app#884).
 *
 * ══ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-18, i ärendet: e-fakturor i Peppol BIS 3 ska gå att se i Biblioteket som en faktura, med leverantör, köpare, fakturanummer, datum,
 * förfallodag, rader, belopp exklusive moms, moms per sats, att betala, valuta och betalningsuppgifter. Som text är en sådan fil hundratals rader
 * `<cbc:TaxableAmount currencyID="SEK">` som ingen läser. Tolken ska också gå att använda i appens API, så att fälten kan läsas ut som JSON.
 *
 * SAMMA TOLKNING I BIBLIOTEKET OCH I API:ET (regel 2), och SAMMA XML-LÄSARE SOM OFFICE-DOKUMENTEN (`xmlnod.js`, 0.277.0). Läsaren har inga beroenden
 * och går i Node lika väl som i webbläsaren, så API:et behöver ingen `DOMParser`.
 *
 * ══ VAD SOM ÄR EN E-FAKTURA AVGÖRS AV ROTELEMENTET, ALDRIG AV FILNAMNET ════════════════════════════════════════
 *
 * En UBL-faktura har rotelementet `Invoice` i namnrymden `urn:oasis:names:specification:ubl:schema:xsd:Invoice-2`, och en kreditnota `CreditNote`
 * i `...:CreditNote-2` (`UBL_NAMNRYMDER`). Allt annat är vanlig XML och visas med indrag (`formateraXml` i `xmlnod.js`). En kreditnota visas som
 * kreditnota, inte som faktura: beloppen i den är positiva, och det är dokumentets sort som säger att de krediteras.
 *
 * ══ SÄKERHETEN ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * - Ingen DTD läses (`lasXml` svarar `dtd`), så ingen entitet expanderas, varken en extern som pekar på en fil eller en intern som växer. En e-faktura i
 *   Peppol har ingen DTD. Djupet har ett tak (`XML_DJUP_MAX`).
 * - Allt som läses ur filen är text. Vyn ritar det som text, aldrig som HTML.
 * - Beloppen räknas i öre (`ublOre`), aldrig som flyttal.
 * - Högst `EFAKTURA_RADER` fakturarader läses. `antalRader` säger hur många som fanns, och `avbruten` att filen slutade mitt i ett element (regel 5).
 *
 * ══ SAKNAS ETT FÄLT SÄGS DET, DET GISSAS INTE ═══════════════════════════════════════════════════════════════
 *
 * Ett fält som inte står i filen är `null` (eller en tom lista), och `saknas` listar de fält en faktura ska ha men den här saknar. Ett belopp som
 * står där men inte går att läsa som ett tal blir också `null` och räknas i `varningar` med var det stod.
 */

import { sieOre } from "./sie.js";
import { lasXml, xmlAttr, xmlBarn, xmlText } from "./xmlnod.js";

/** Namnrymderna för UBL 2.1:s två dokument som visas som e-faktura. */
export const UBL_NAMNRYMDER = Object.freeze({
  faktura: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
  kreditnota: "urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2",
});

/** Rotelementets namn för varje sort. */
const ROTNAMN = Object.freeze({ faktura: "Invoice", kreditnota: "CreditNote" });

const CAC = "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2";
const CBC = "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2";
const PREFIX = /** @type {Record<string, string>} */ ({ cac: CAC, cbc: CBC });

/** Så många fakturarader som tolkas. Fler räknas (`antalRader`) men läses inte, och vyn säger det. */
export const EFAKTURA_RADER = 1000;

/**
 * Vilken sort UBL-dokument det är, på rotelementets namnrymd och lokala namn: `"faktura"`, `"kreditnota"`, eller `null` för all annan XML.
 * @param {import("./xmlnod.js").Xmlnod | null | undefined} rot
 * @returns {"faktura" | "kreditnota" | null}
 */
export function efakturaSort(rot) {
  if (!rot) return null;
  if (rot.ns === UBL_NAMNRYMDER.faktura && rot.namn === ROTNAMN.faktura) return "faktura";
  if (rot.ns === UBL_NAMNRYMDER.kreditnota && rot.namn === ROTNAMN.kreditnota) return "kreditnota";
  return null;
}

/**
 * Ett belopp i UBL (`xsd:decimal`, punkt som decimaltecken) i öre, eller `null` när texten inte är ett belopp. Fler än två decimaler avrundas till öre
 * som i SIE-tolken (`sieOre`), som räkningen lånas från (regel 2). Ett inledande `+` är tillåtet i `xsd:decimal`.
 * @param {string | null | undefined} text
 * @returns {number | null}
 */
export function ublOre(text) {
  const t = String(text ?? "").trim();
  if (!/^[+-]?\d+(\.\d+)?$/.test(t)) return null;
  return sieOre(t.replace(/^\+/, ""));
}

/**
 * @typedef {{ namn: string | null, orgnr: string | null, momsnr: string | null, skatteuppgift: string | null, adress: string[], peppolId: string | null,
 *   kontakt: { namn: string | null, telefon: string | null, epost: string | null } }} EfakturaPart
 * @typedef {{ id: string | null, namn: string | null, beskrivning: string | null, antal: string | null, enhet: string | null, pris: number | null,
 *   belopp: number | null, momssats: number | null, momskategori: string | null }} EfakturaRad
 * @typedef {{ kategori: string | null, sats: number | null, underlag: number | null, belopp: number | null, undantag: string | null }} EfakturaMoms
 * @typedef {{ kod: string | null, sort: "bankgiro" | "plusgiro" | "iban" | "konto" | null, konto: string | null, kontonamn: string | null, bic: string | null,
 *   referens: string | null }} EfakturaBetalning
 * @typedef {{ rader: number | null, rabatter: number | null, avgifter: number | null, exklMoms: number | null, moms: number | null, inklMoms: number | null,
 *   forskott: number | null, avrundning: number | null, attBetala: number | null }} EfakturaSummor
 * @typedef {{
 *   sort: "faktura" | "kreditnota", nummer: string | null, typkod: string | null, datum: string | null, forfallodag: string | null, valuta: string | null,
 *   referens: string | null, order: string | null, krediterar: string[], anteckningar: string[], villkor: string | null,
 *   leverantor: EfakturaPart, kopare: EfakturaPart, rader: EfakturaRad[], antalRader: number, moms: EfakturaMoms[], summor: EfakturaSummor,
 *   betalning: EfakturaBetalning[], saknas: string[], varningar: Array<{ falt: string, text: string }>, avbruten: boolean
 * }} Efaktura
 */

/** @typedef {import("./xmlnod.js").Xmlnod} Xmlnod */

/**
 * Elementbarnen som matchar `prefix:namn` (`cac` eller `cbc`), i rätt namnrymd (`xmlBarn` med namnrymd).
 * @param {Xmlnod | null | undefined} nod
 * @param {string} steg
 * @returns {Xmlnod[]}
 */
function barn(nod, steg) {
  const [prefix, namn] = steg.split(":");
  return xmlBarn(nod, namn, PREFIX[prefix]);
}

/**
 * Det första elementet längs en stig av direkta barn, `"cac:Party/cbc:EndpointID"`.
 * @param {Xmlnod | null | undefined} nod
 * @param {string} stig
 * @returns {Xmlnod | null}
 */
function el(nod, stig) {
  /** @type {Xmlnod | null | undefined} */
  let n = nod;
  for (const steg of stig.split("/")) {
    n = barn(n, steg)[0];
    if (!n) return null;
  }
  return n ?? null;
}

/**
 * Texten i ett element, med blanksteg slagna ihop, eller `null` när elementet saknas eller är tomt.
 * @param {Xmlnod | null | undefined} nod
 * @param {string} [stig]
 * @returns {string | null}
 */
function text(nod, stig) {
  const e = stig ? el(nod, stig) : nod;
  const t = xmlText(e).replace(/\s+/g, " ").trim();
  return t || null;
}

/** Vanliga enhetskoder i UN/ECE Rec 20 på svenska. En okänd kod visas som den står. */
const ENHETER = /** @type {Record<string, string>} */ ({
  C62: "st",
  EA: "st",
  H87: "st",
  NAR: "st",
  HUR: "tim",
  MIN: "min",
  DAY: "dagar",
  WEE: "veckor",
  MON: "månader",
  ANN: "år",
  KGM: "kg",
  GRM: "g",
  TNE: "ton",
  MTR: "m",
  KMT: "km",
  MTK: "m²",
  MTQ: "m³",
  LTR: "l",
  KWH: "kWh",
  SET: "set",
  PR: "par",
  LS: "klumpsumma",
});

/** Samma koder på engelska (cllp/lifehub.app#1769). En kod som saknas här ser likadan ut på båda språken. */
const ENHETER_EN = /** @type {Record<string, string>} */ ({ C62: "pcs", EA: "pcs", H87: "pcs", NAR: "pcs", HUR: "h", DAY: "days", WEE: "weeks", MON: "months", ANN: "years" });

/**
 * En sats i procent som tal, eller `null`. Satsen summeras aldrig, så ett tal räcker.
 * @param {string | null} t
 */
function procent(t) {
  if (t === null || !/^[+-]?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/**
 * En faktura ur ett redan läst dokument (rotelementet från `lasXml` i `xmlnod.js`), eller `null` när det inte är en UBL-faktura eller kreditnota
 * (`efakturaSort`). `avbruten` är läsarens: filen slutade mitt i ett element, och det som stod efter finns inte i fakturan.
 * @param {Xmlnod} rot
 * @param {{ avbruten?: boolean, sprak?: string }} [val] `sprak`: enheternas språk (`"en"`, annars svenska).
 * @returns {Efaktura | null}
 */
export function efakturaUrDokument(rot, val = {}) {
  const sort = efakturaSort(rot);
  if (!sort) return null;
  /** @type {Efaktura["varningar"]} */
  const varningar = [];
  /**
   * Ett belopp i öre ur en stig, med en varning när elementet finns men inte är ett belopp.
   * @param {Xmlnod | null} nod
   * @param {string} stig
   * @param {string} falt Var beloppet stod, för varningen.
   */
  const ore = (nod, stig, falt) => {
    const t = text(nod, stig);
    if (t === null) return null;
    const v = ublOre(t);
    if (v === null) varningar.push({ falt, text: t });
    return v;
  };

  /** @param {Xmlnod | null} parti */
  const part = (parti) => {
    const p = el(parti, "cac:Party");
    const skatter = barn(p, "cac:PartyTaxScheme");
    const moms = skatter.find((s) => text(s, "cac:TaxScheme/cbc:ID")?.toUpperCase() === "VAT");
    const annan = skatter.find((s) => s !== moms);
    const adress = el(p, "cac:PostalAddress");
    const ort = [text(adress, "cbc:PostalZone"), text(adress, "cbc:CityName")].filter(Boolean).join(" ");
    const endpoint = el(p, "cbc:EndpointID");
    const schema = xmlAttr(endpoint, "schemeID");
    const endpointText = text(endpoint);
    /** @type {EfakturaPart} */
    const ut = {
      namn: text(p, "cac:PartyName/cbc:Name") ?? text(p, "cac:PartyLegalEntity/cbc:RegistrationName"),
      orgnr: text(p, "cac:PartyLegalEntity/cbc:CompanyID"),
      momsnr: text(moms, "cbc:CompanyID"),
      skatteuppgift: text(annan, "cbc:CompanyID"),
      adress: /** @type {string[]} */ ([text(adress, "cbc:StreetName"), text(adress, "cbc:AdditionalStreetName"), ort || null, text(adress, "cac:Country/cbc:IdentificationCode")].filter(Boolean)),
      peppolId: endpointText ? (schema ? `${schema}:${endpointText}` : endpointText) : null,
      kontakt: { namn: text(p, "cac:Contact/cbc:Name"), telefon: text(p, "cac:Contact/cbc:Telephone"), epost: text(p, "cac:Contact/cbc:ElectronicMail") },
    };
    return ut;
  };

  const radnamn = sort === "faktura" ? "cac:InvoiceLine" : "cac:CreditNoteLine";
  const antalnamn = sort === "faktura" ? "cbc:InvoicedQuantity" : "cbc:CreditedQuantity";
  const allaRader = barn(rot, radnamn);
  const rader = allaRader.slice(0, EFAKTURA_RADER).map((r, i) => {
    const antal = el(r, antalnamn);
    const kod = xmlAttr(antal, "unitCode");
    /** @type {EfakturaRad} */
    const rad = {
      id: text(r, "cbc:ID"),
      namn: text(r, "cac:Item/cbc:Name"),
      beskrivning: text(r, "cac:Item/cbc:Description"),
      antal: text(antal),
      enhet: kod ? ((val.sprak === "en" ? ENHETER_EN[kod] : undefined) ?? ENHETER[kod] ?? kod) : null,
      pris: ore(r, "cac:Price/cbc:PriceAmount", `rad ${i + 1}, pris`),
      belopp: ore(r, "cbc:LineExtensionAmount", `rad ${i + 1}, belopp`),
      momssats: procent(text(r, "cac:Item/cac:ClassifiedTaxCategory/cbc:Percent")),
      momskategori: text(r, "cac:Item/cac:ClassifiedTaxCategory/cbc:ID"),
    };
    return rad;
  });

  const valuta = text(rot, "cbc:DocumentCurrencyCode");
  // MOMSEN I FAKTURANS VALUTA. Peppol tillåter en andra TaxTotal i redovisningsvalutan, och den har inga delsummor. Den med delsummor väljs,
  // annars den i dokumentets valuta, annars den första.
  const momsTotaler = barn(rot, "cac:TaxTotal");
  const momsTotal =
    momsTotaler.find((t) => barn(t, "cac:TaxSubtotal").length > 0) ??
    momsTotaler.find((t) => xmlAttr(el(t, "cbc:TaxAmount"), "currencyID") === valuta) ??
    momsTotaler[0] ??
    null;
  const moms = barn(momsTotal, "cac:TaxSubtotal").map((d, i) => {
    /** @type {EfakturaMoms} */
    const m = {
      kategori: text(d, "cac:TaxCategory/cbc:ID"),
      sats: procent(text(d, "cac:TaxCategory/cbc:Percent")),
      underlag: ore(d, "cbc:TaxableAmount", `moms ${i + 1}, underlag`),
      belopp: ore(d, "cbc:TaxAmount", `moms ${i + 1}, belopp`),
      undantag: text(d, "cac:TaxCategory/cbc:TaxExemptionReason"),
    };
    return m;
  });

  const summa = el(rot, "cac:LegalMonetaryTotal");
  /** @type {EfakturaSummor} */
  const summor = {
    rader: ore(summa, "cbc:LineExtensionAmount", "summa rader"),
    rabatter: ore(summa, "cbc:AllowanceTotalAmount", "rabatter"),
    avgifter: ore(summa, "cbc:ChargeTotalAmount", "avgifter"),
    exklMoms: ore(summa, "cbc:TaxExclusiveAmount", "belopp exklusive moms"),
    moms: ore(momsTotal, "cbc:TaxAmount", "moms totalt"),
    inklMoms: ore(summa, "cbc:TaxInclusiveAmount", "belopp inklusive moms"),
    forskott: ore(summa, "cbc:PrepaidAmount", "redan betalt"),
    avrundning: ore(summa, "cbc:PayableRoundingAmount", "avrundning"),
    attBetala: ore(summa, "cbc:PayableAmount", "att betala"),
  };

  const betalning = barn(rot, "cac:PaymentMeans").map((b) => {
    const konto = text(b, "cac:PayeeFinancialAccount/cbc:ID");
    const filial = text(b, "cac:PayeeFinancialAccount/cac:FinancialInstitutionBranch/cbc:ID");
    const ren = (konto ?? "").replace(/\s+/g, "").toUpperCase();
    // SVENSK PEPPOL-PRAXIS: ett bankgiro eller plusgiro står som kontonumret med filialens id SE:BANKGIRO eller SE:PLUSGIRO. Ett IBAN känns på sin form.
    // Ett annat konto kallas konto, med det som står. Ingen gissning om vad det är.
    const filialStor = (filial ?? "").toUpperCase();
    /** @type {EfakturaBetalning["sort"]} */
    const kontosort = !konto ? null : filialStor === "SE:BANKGIRO" ? "bankgiro" : filialStor === "SE:PLUSGIRO" ? "plusgiro" : /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(ren) ? "iban" : "konto";
    /** @type {EfakturaBetalning} */
    const ut = {
      kod: text(b, "cbc:PaymentMeansCode"),
      sort: kontosort,
      konto,
      kontonamn: text(b, "cac:PayeeFinancialAccount/cbc:Name"),
      bic: kontosort === "bankgiro" || kontosort === "plusgiro" ? null : filial,
      referens: text(b, "cbc:PaymentID"),
    };
    return ut;
  });

  /** @type {Efaktura} */
  const faktura = {
    sort,
    nummer: text(rot, "cbc:ID"),
    typkod: text(rot, sort === "faktura" ? "cbc:InvoiceTypeCode" : "cbc:CreditNoteTypeCode"),
    datum: text(rot, "cbc:IssueDate"),
    // En faktura har förfallodagen i roten. En kreditnota i UBL 2.1 har den bara i betalningssättet, och en faktura kan också ha den där.
    forfallodag: text(rot, "cbc:DueDate") ?? barn(rot, "cac:PaymentMeans").map((b) => text(b, "cbc:PaymentDueDate")).find(Boolean) ?? null,
    valuta,
    referens: text(rot, "cbc:BuyerReference"),
    order: text(rot, "cac:OrderReference/cbc:ID"),
    krediterar: /** @type {string[]} */ (barn(rot, "cac:BillingReference").map((r) => text(r, "cac:InvoiceDocumentReference/cbc:ID")).filter(Boolean)),
    anteckningar: /** @type {string[]} */ (barn(rot, "cbc:Note").map((n) => text(n)).filter(Boolean)),
    villkor: text(rot, "cac:PaymentTerms/cbc:Note"),
    leverantor: part(el(rot, "cac:AccountingSupplierParty")),
    kopare: part(el(rot, "cac:AccountingCustomerParty")),
    rader,
    antalRader: allaRader.length,
    moms,
    summor,
    betalning,
    saknas: [],
    varningar,
    avbruten: Boolean(val.avbruten),
  };
  // DET EN FAKTURA SKA HA, OCH SOM DEN HÄR SAKNAR (regel 5). Förfallodagen hör hit fast Peppol låter den vara villkorad: ärendet ber om den, och
  // en faktura utan den ska säga det i stället för att tiga.
  const krav = /** @type {Array<[string, unknown]>} */ ([
    ["nummer", faktura.nummer],
    ["datum", faktura.datum],
    ["forfallodag", faktura.forfallodag],
    ["valuta", faktura.valuta],
    ["leverantor", faktura.leverantor.namn],
    ["kopare", faktura.kopare.namn],
    ["rader", faktura.antalRader || null],
    ["exklMoms", faktura.summor.exklMoms],
    ["moms", faktura.moms.length || faktura.summor.moms !== null ? true : null],
    ["attBetala", faktura.summor.attBetala],
    ["betalning", faktura.betalning.length || null],
  ]);
  faktura.saknas = krav.filter(([, v]) => v === null || v === undefined).map(([k]) => k);
  return faktura;
}

/**
 * Texten som e-faktura, eller skälet till att den inte är en: `inte-efaktura` för läsbar XML som inte är en UBL-faktura eller kreditnota, annars läsarens
 * `dtd`, `djup` eller `trasig` (`lasXml` i `xmlnod.js`). Går i Node utan något inskickat.
 * @param {string} text
 * @returns {{ ok: true, faktura: Efaktura } | { ok: false, orsak: "dtd" | "djup" | "trasig" | "inte-efaktura", skal: string }}
 */
export function tolkaEfaktura(text) {
  const las = lasXml(String(text ?? ""));
  if (!las.ok) return { ok: false, orsak: las.orsak, skal: SKAL[las.orsak] };
  const faktura = efakturaUrDokument(las.rot, { avbruten: las.avbruten });
  if (!faktura) return { ok: false, orsak: "inte-efaktura", skal: SKAL["inte-efaktura"] };
  return { ok: true, faktura };
}

const SKAL = Object.freeze({
  dtd: "Filen har en DTD (<!DOCTYPE), och den läses inte.",
  djup: "Filen är nästlad djupare än läsaren går.",
  trasig: "Filen är inte giltig XML.",
  "inte-efaktura": "Filen är XML men inte en e-faktura (UBL Invoice eller CreditNote).",
});

export { XML_MIME } from "./filtyper.js";
