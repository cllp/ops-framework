/**
 * En XML-fil tolkad: en e-faktura i Peppol BIS 3 (UBL 2.1) som faktura eller kreditnota, och annan XML formaterad med indrag (cllp/lifehub.app#884).
 *
 * ══ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-18, i ärendet: e-fakturor i Peppol BIS 3 ska gå att se i Biblioteket som en faktura, med leverantör, köpare, fakturanummer, datum,
 * förfallodag, rader, belopp exklusive moms, moms per sats, att betala, valuta och betalningsuppgifter. Som text är en sådan fil hundratals rader
 * `<cbc:TaxableAmount currencyID="SEK">` som ingen läser. Tolken ska också gå att använda i appens API, så att fälten kan läsas ut som JSON.
 *
 * SAMMA TOLKNING I BIBLIOTEKET OCH I API:ET (regel 2). Logiken här rör inget nät och inga paket.
 *
 * ══ VAD SOM ÄR EN E-FAKTURA AVGÖRS AV ROTELEMENTET, ALDRIG AV FILNAMNET ════════════════════════════════════════
 *
 * En UBL-faktura har rotelementet `Invoice` i namnrymden `urn:oasis:names:specification:ubl:schema:xsd:Invoice-2`, och en kreditnota `CreditNote`
 * i `...:CreditNote-2` (`UBL_NAMNRYMDER`). Allt annat är vanlig XML och visas formaterat (`formateraXml`). En kreditnota visas som kreditnota, inte
 * som faktura: beloppen i den är positiva, och det är dokumentets sort som säger att de krediteras.
 *
 * ══ SÄKERHETEN ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * - XML läses med `DOMParser` (webbläsaren, jsdom, eller den tolk appens API skickar in). Ingen DTD läses: en fil med `<!DOCTYPE` tolkas inte alls
 *   (`lasXml` svarar `dtd`), så ingen entitet i den kan expanderas, varken en extern som pekar på en fil eller en intern som växer exponentiellt.
 *   En e-faktura i Peppol har ingen DTD, så ingen riktig faktura går förlorad. Webbläsarna följer inga externa entiteter, men hur många interna
 *   de expanderar skiljer sig, och det ska inte avgöra vad som visas.
 * - Allt som läses ur filen är text. Vyn ritar det som text, aldrig som HTML.
 * - Beloppen räknas i öre (`ublOre`), aldrig som flyttal.
 * - Taken är konstanter: högst `EFAKTURA_RADER` fakturarader och högst `XML_RADER` rader formaterad XML. Det som inte får plats räknas, så att vyn kan
 *   säga att något är avkortat (regel 5).
 *
 * ══ I NODE ═══════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * Node har ingen `DOMParser`. `tolkaEfaktura(text, { DOMParser })` och `lasXml` tar därför emot en, och utan den svarar de `ingen-tolk` i stället för
 * att gissa. Appens API kan skicka jsdoms (`new JSDOM().window.DOMParser`) eller en annan tolk med samma gränssnitt. Har API:et redan ett dokument
 * går `efakturaUrDokument(dokument)` direkt. Tolken läser bara `childNodes`, `nodeType`, `localName`, `namespaceURI`, `textContent` och
 * `getAttribute`, så den behöver inget mer av tolken än det.
 *
 * ══ SAKNAS ETT FÄLT SÄGS DET, DET GISSAS INTE ═══════════════════════════════════════════════════════════════
 *
 * Ett fält som inte står i filen är `null` (eller en tom lista), och `saknas` listar de fält en faktura ska ha men den här saknar. Ett belopp som
 * står där men inte går att läsa som ett tal blir också `null` och räknas i `varningar` med var det stod.
 */

import { sieOre } from "./sie.js";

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

/** Så många rader formaterad XML som `formateraXml` ger. Resten står i filen, och svaret säger att det är avkortat. */
export const XML_RADER = 5000;

/** Så många tecken en rad formaterad XML får ha. En längre rad kapas, och svaret säger att det är avkortat. */
export const XML_TECKEN_RAD = 2000;

/** Namnrymderna webbläsarna lägger sitt felelement i när XML inte går att läsa: Firefox och jsdom i den första, Chrome och Safari i XHTML. */
const PARSERERROR_NAMNRYMDER = ["http://www.mozilla.org/newlayout/xml/parsererror.xml", "http://www.w3.org/1999/xhtml"];

/**
 * @typedef {{ new (): { parseFromString(text: string, typ: string): Document } }} XmlTolk
 * @typedef {{ ok: true, dokument: Document } | { ok: false, orsak: "trasig" | "dtd" | "ingen-tolk", skal: string }} XmlLasning
 */

/**
 * Filens byte som text. UTF-8 (det Peppol kräver), UTF-16 när filen börjar med en sådan BOM, och annars kodningen deklarationen säger, med
 * Windows-1252 som reserv när den inte går att läsa.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function avkodaXml(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Inte giltig UTF-8: läs deklarationen nedan.
  }
  let borjan = "";
  for (const b of bytes.subarray(0, 200)) borjan += String.fromCharCode(b);
  const deklarerad = /encoding\s*=\s*["']([A-Za-z0-9._-]+)["']/.exec(borjan)?.[1];
  if (deklarerad) {
    try {
      return new TextDecoder(deklarerad).decode(bytes);
    } catch {
      // Okänd kodning i deklarationen: reserven nedan.
    }
  }
  return new TextDecoder("windows-1252").decode(bytes);
}

/**
 * Texten som ett XML-dokument, eller skälet till att den inte blev ett.
 *
 * - `dtd`: filen har en `<!DOCTYPE`, och den läses inte (filhuvudet, säkerheten).
 * - `trasig`: tolken hittade fel, eller inget rotelement.
 * - `ingen-tolk`: ingen `DOMParser` finns (Node utan en inskickad).
 *
 * @param {string} text
 * @param {{ DOMParser?: XmlTolk }} [val]
 * @returns {XmlLasning}
 */
export function lasXml(text, val = {}) {
  const s = String(text ?? "");
  if (/<!DOCTYPE/.test(s)) return { ok: false, orsak: "dtd", skal: "Filen har en DTD (<!DOCTYPE), och den läses inte." };
  const Tolk = val.DOMParser ?? /** @type {XmlTolk | undefined} */ (/** @type {any} */ (globalThis).DOMParser);
  if (typeof Tolk !== "function") return { ok: false, orsak: "ingen-tolk", skal: "Det finns ingen XML-tolk här. Skicka med en DOMParser." };
  /** @type {Document} */
  let dokument;
  try {
    dokument = new Tolk().parseFromString(s, "application/xml");
  } catch {
    // En tolk som kastar vid fel (xmldom) i stället för att lägga in ett felelement: samma svar.
    return { ok: false, orsak: "trasig", skal: "Filen är inte giltig XML." };
  }
  const fel = PARSERERROR_NAMNRYMDER.some((ns) => (dokument.getElementsByTagNameNS?.(ns, "parsererror")?.length ?? 0) > 0);
  if (fel || !dokument.documentElement) return { ok: false, orsak: "trasig", skal: "Filen är inte giltig XML." };
  return { ok: true, dokument };
}

/**
 * Vilken sort UBL-dokument det är, på rotelementets namnrymd och namn: `"faktura"`, `"kreditnota"`, eller `null` för all annan XML.
 * @param {Document} dokument
 * @returns {"faktura" | "kreditnota" | null}
 */
export function efakturaSort(dokument) {
  const rot = dokument?.documentElement;
  if (!rot) return null;
  if (rot.namespaceURI === UBL_NAMNRYMDER.faktura && rot.localName === ROTNAMN.faktura) return "faktura";
  if (rot.namespaceURI === UBL_NAMNRYMDER.kreditnota && rot.localName === ROTNAMN.kreditnota) return "kreditnota";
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
 *   betalning: EfakturaBetalning[], saknas: string[], varningar: Array<{ falt: string, text: string }>
 * }} Efaktura
 */

/**
 * Elementbarnen till en nod som matchar `prefix:namn` (`cac` eller `cbc`).
 * @param {Node | null | undefined} nod
 * @param {string} steg
 * @returns {Element[]}
 */
function barn(nod, steg) {
  if (!nod) return [];
  const [prefix, namn] = steg.split(":");
  const ns = PREFIX[prefix];
  /** @type {Element[]} */
  const ut = [];
  const lista = nod.childNodes;
  for (let i = 0; i < (lista?.length ?? 0); i++) {
    const c = /** @type {Element} */ (lista[i]);
    if (c.nodeType === 1 && c.localName === namn && c.namespaceURI === ns) ut.push(c);
  }
  return ut;
}

/**
 * Det första elementet längs en stig av direkta barn, `"cac:Party/cbc:EndpointID"`.
 * @param {Node | null | undefined} nod
 * @param {string} stig
 * @returns {Element | null}
 */
function el(nod, stig) {
  /** @type {Node | null | undefined} */
  let n = nod;
  for (const steg of stig.split("/")) {
    n = barn(n, steg)[0];
    if (!n) return null;
  }
  return /** @type {Element} */ (n);
}

/**
 * Texten i ett element, med blanksteg slagna ihop, eller `null` när elementet saknas eller är tomt.
 * @param {Node | null | undefined} nod
 * @param {string} [stig]
 * @returns {string | null}
 */
function text(nod, stig) {
  const e = stig ? el(nod, stig) : nod;
  const t = String(e?.textContent ?? "").replace(/\s+/g, " ").trim();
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

/**
 * En sats i procent som tal, eller `null`. Satsen summeras aldrig, så ett tal räcker.
 * @param {string | null} t
 */
function procent(t) {
  if (t === null || !/^[+-]?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/**
 * En faktura ur ett redan tolkat dokument, eller `null` när dokumentet inte är en UBL-faktura eller kreditnota (`efakturaSort`).
 * @param {Document} dokument
 * @returns {Efaktura | null}
 */
export function efakturaUrDokument(dokument) {
  const sort = efakturaSort(dokument);
  if (!sort) return null;
  const rot = dokument.documentElement;
  /** @type {Efaktura["varningar"]} */
  const varningar = [];
  /**
   * Ett belopp i öre ur en stig, med en varning när elementet finns men inte är ett belopp.
   * @param {Node | null} nod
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

  /** @param {Element | null} parti */
  const part = (parti) => {
    const p = el(parti, "cac:Party");
    const skatter = barn(p, "cac:PartyTaxScheme");
    const moms = skatter.find((s) => text(s, "cac:TaxScheme/cbc:ID")?.toUpperCase() === "VAT");
    const annan = skatter.find((s) => s !== moms);
    const adress = el(p, "cac:PostalAddress");
    const ort = [text(adress, "cbc:PostalZone"), text(adress, "cbc:CityName")].filter(Boolean).join(" ");
    const endpoint = el(p, "cbc:EndpointID");
    const schema = endpoint?.getAttribute?.("schemeID");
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
    const kod = antal?.getAttribute?.("unitCode") ?? null;
    /** @type {EfakturaRad} */
    const rad = {
      id: text(r, "cbc:ID"),
      namn: text(r, "cac:Item/cbc:Name"),
      beskrivning: text(r, "cac:Item/cbc:Description"),
      antal: text(antal),
      enhet: kod ? (ENHETER[kod] ?? kod) : null,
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
    momsTotaler.find((t) => el(t, "cbc:TaxAmount")?.getAttribute?.("currencyID") === valuta) ??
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
 * Texten som e-faktura, eller skälet till att den inte är en. `orsak` är `inte-efaktura` för giltig XML som inte är en UBL-faktura eller kreditnota,
 * annars samma som `lasXml`.
 * @param {string} text
 * @param {{ DOMParser?: XmlTolk }} [val]
 * @returns {{ ok: true, faktura: Efaktura } | { ok: false, orsak: "trasig" | "dtd" | "ingen-tolk" | "inte-efaktura", skal: string }}
 */
export function tolkaEfaktura(text, val = {}) {
  const las = lasXml(text, val);
  if (!las.ok) return las;
  const faktura = efakturaUrDokument(las.dokument);
  if (!faktura) return { ok: false, orsak: "inte-efaktura", skal: "Filen är XML men inte en e-faktura (UBL Invoice eller CreditNote)." };
  return { ok: true, faktura };
}

/** @param {string} s */
const skyddaText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** @param {string} s */
const skyddaAttribut = (s) => skyddaText(s).replace(/"/g, "&quot;");

/**
 * Dokumentet som rader med indrag (två blanksteg per nivå), för att läsas som text. Ett element med bara text står på en rad, tomma textnoder mellan
 * element hoppas över och texten slås ihop till en rad. Högst `maxRader` rader och `XML_TECKEN_RAD` tecken per rad; `avkortad` säger om något fick stå
 * utanför. RADERNA ÄR TEXT: vyn ritar dem som text, och `<` och `&` i filens text står kvar skyddade som i filen.
 *
 * @param {Document} dokument
 * @param {{ maxRader?: number }} [val]
 * @returns {{ rader: string[], avkortad: boolean }}
 */
export function formateraXml(dokument, val = {}) {
  const maxRader = val.maxRader ?? XML_RADER;
  /** @type {string[]} */
  const rader = [];
  let avkortad = false;
  /** @param {number} djup @param {string} rad */
  const lagg = (djup, rad) => {
    if (rader.length >= maxRader) {
      avkortad = true;
      return;
    }
    let r = "  ".repeat(Math.min(djup, 50)) + rad;
    if (r.length > XML_TECKEN_RAD) {
      r = `${r.slice(0, XML_TECKEN_RAD)}…`;
      avkortad = true;
    }
    rader.push(r);
  };
  /** @param {Node} n */
  const inneboende = (n) => {
    const t = n.nodeType;
    if (t === 3) return String(n.nodeValue ?? "").trim() !== "";
    return t === 1 || t === 4 || t === 7 || t === 8;
  };
  /** @param {Element} e */
  const oppna = (e) => {
    const attr = [];
    for (let i = 0; i < (e.attributes?.length ?? 0); i++) {
      const a = e.attributes[i];
      attr.push(` ${a.name}="${skyddaAttribut(String(a.value ?? ""))}"`);
    }
    return `<${e.tagName}${attr.join("")}`;
  };
  /** @param {Node} n */
  const enkel = (n) => {
    const v = String(n.nodeValue ?? "");
    if (n.nodeType === 3) return skyddaText(v.replace(/\s+/g, " ").trim());
    if (n.nodeType === 4) return `<![CDATA[${v}]]>`;
    if (n.nodeType === 8) return `<!--${v}-->`;
    if (n.nodeType === 7) return `<?${/** @type {ProcessingInstruction} */ (n).target} ${v}?>`;
    return "";
  };

  // UTAN REKURSION: en djupt nästlad fil hade annars kunnat fylla anropsstacken. Stacken bär noden och om dess sluttagg ska skrivas.
  /** @type {Array<{ nod: Node, djup: number, slut?: boolean }>} */
  const stack = [];
  const topp = [...Array.from(dokument.childNodes ?? [])].filter(inneboende);
  for (let i = topp.length - 1; i >= 0; i--) stack.push({ nod: topp[i], djup: 0 });
  while (stack.length && !avkortad) {
    const { nod, djup, slut } = /** @type {{ nod: Node, djup: number, slut?: boolean }} */ (stack.pop());
    if (nod.nodeType !== 1) {
      lagg(djup, enkel(nod));
      continue;
    }
    const e = /** @type {Element} */ (nod);
    if (slut) {
      lagg(djup, `</${e.tagName}>`);
      continue;
    }
    const kids = Array.from(e.childNodes ?? []).filter(inneboende);
    if (kids.length === 0) lagg(djup, `${oppna(e)}/>`);
    else if (kids.length === 1 && (kids[0].nodeType === 3 || kids[0].nodeType === 4)) lagg(djup, `${oppna(e)}>${enkel(kids[0])}</${e.tagName}>`);
    else {
      lagg(djup, `${oppna(e)}>`);
      stack.push({ nod: e, djup, slut: true });
      for (let i = kids.length - 1; i >= 0; i--) stack.push({ nod: kids[i], djup: djup + 1 });
    }
  }
  if (stack.length) avkortad = true;
  return { rader, avkortad };
}

// Typen står i `filtyper.js`, så att Bibliotekets startfil inte drar in tolken (0.270.0).
export { XML_MIME } from "./filtyper.js";
