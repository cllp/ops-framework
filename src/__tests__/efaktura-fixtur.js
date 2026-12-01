/*
 * Syntetiska e-fakturor för proven (cllp/lifehub.app#884). Byggda här, inga riktiga fakturor: bolagen, numren och kontona är påhittade.
 * Formen följer Peppol BIS Billing 3.0 (UBL 2.1) så långt proven behöver den.
 */

const NS = `xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"`;

/** @param {string} roll @param {{ namn: string, orgnr: string, momsnr?: string, gata: string, postnr: string, ort: string, fskatt?: boolean }} p */
const part = (roll, p) => `
  <cac:${roll}>
    <cac:Party>
      <cbc:EndpointID schemeID="0007">${p.orgnr.replace("-", "")}</cbc:EndpointID>
      <cac:PartyName><cbc:Name>${p.namn}</cbc:Name></cac:PartyName>
      <cac:PostalAddress>
        <cbc:StreetName>${p.gata}</cbc:StreetName>
        <cbc:CityName>${p.ort}</cbc:CityName>
        <cbc:PostalZone>${p.postnr}</cbc:PostalZone>
        <cac:Country><cbc:IdentificationCode>SE</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      ${p.momsnr ? `<cac:PartyTaxScheme><cbc:CompanyID>${p.momsnr}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : ""}
      ${p.fskatt ? `<cac:PartyTaxScheme><cbc:CompanyID>Godkänd för F-skatt</cbc:CompanyID><cac:TaxScheme><cbc:ID>TAX</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : ""}
      <cac:PartyLegalEntity><cbc:RegistrationName>${p.namn}</cbc:RegistrationName><cbc:CompanyID>${p.orgnr}</cbc:CompanyID></cac:PartyLegalEntity>
    </cac:Party>
  </cac:${roll}>`;

const LEVERANTOR = { namn: "Påhittade Konsult AB", orgnr: "559999-0001", momsnr: "SE559999000101", gata: "Exempelgatan 1", postnr: "111 22", ort: "Stockholm", fskatt: true };
const KOPARE = { namn: "Testköparen HB", orgnr: "969999-0002", gata: "Provvägen 9", postnr: "621 00", ort: "Visby" };

/**
 * En faktura med två momssatser: konsulttimmar i 25 % och en bok i 6 %. 10 tim à 1 000,00 = 10 000,00 och 2 st à 125,50 = 251,00.
 * Moms 2 500,00 och 15,06. Att betala 12 766,06. Bankgiro och OCR.
 */
export const FAKTURA_TVA_SATSER = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" ${NS}>
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>
  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
  <cbc:ID>F-2026-0042</cbc:ID>
  <cbc:IssueDate>2026-11-15</cbc:IssueDate>
  <cbc:DueDate>2026-12-15</cbc:DueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:Note>Tack för uppdraget.</cbc:Note>
  <cbc:DocumentCurrencyCode>SEK</cbc:DocumentCurrencyCode>
  <cbc:BuyerReference>Kim Testsson</cbc:BuyerReference>
  ${part("AccountingSupplierParty", LEVERANTOR)}
  ${part("AccountingCustomerParty", KOPARE)}
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>
    <cbc:PaymentID>4200000000123</cbc:PaymentID>
    <cac:PayeeFinancialAccount>
      <cbc:ID>5555-0101</cbc:ID>
      <cac:FinancialInstitutionBranch><cbc:ID>SE:BANKGIRO</cbc:ID></cac:FinancialInstitutionBranch>
    </cac:PayeeFinancialAccount>
  </cac:PaymentMeans>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>
    <cbc:PaymentID>4200000000123</cbc:PaymentID>
    <cac:PayeeFinancialAccount>
      <cbc:ID>SE00 5000 0000 0583 9825 7466</cbc:ID>
      <cac:FinancialInstitutionBranch><cbc:ID>ESSESESS</cbc:ID></cac:FinancialInstitutionBranch>
    </cac:PayeeFinancialAccount>
  </cac:PaymentMeans>
  <cac:PaymentTerms><cbc:Note>30 dagar netto</cbc:Note></cac:PaymentTerms>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="SEK">2515.06</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="SEK">10000.00</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="SEK">2500.00</cbc:TaxAmount>
      <cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>25</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory>
    </cac:TaxSubtotal>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="SEK">251.00</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="SEK">15.06</cbc:TaxAmount>
      <cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>6</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="SEK">10251.00</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="SEK">10251.00</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="SEK">12766.06</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="SEK">12766.06</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="HUR">10</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="SEK">10000.00</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Name>Konsulttimmar</cbc:Name>
      <cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>25</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="SEK">1000.00</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
  <cac:InvoiceLine>
    <cbc:ID>2</cbc:ID>
    <cbc:InvoicedQuantity unitCode="C62">2</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="SEK">251.00</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Description>Handbok i bokföring</cbc:Description>
      <cbc:Name>Bok</cbc:Name>
      <cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>6</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="SEK">125.50</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
</Invoice>`;

/** En kreditnota på 1 250,00 inklusive moms som krediterar F-2026-0042. Förfallodagen står i betalningssättet, som i UBL 2.1:s kreditnota. */
export const KREDITNOTA = `<?xml version="1.0" encoding="UTF-8"?>
<CreditNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2" ${NS}>
  <cbc:ID>K-7</cbc:ID>
  <cbc:IssueDate>2026-11-20</cbc:IssueDate>
  <cbc:CreditNoteTypeCode>381</cbc:CreditNoteTypeCode>
  <cbc:DocumentCurrencyCode>SEK</cbc:DocumentCurrencyCode>
  <cac:BillingReference><cac:InvoiceDocumentReference><cbc:ID>F-2026-0042</cbc:ID></cac:InvoiceDocumentReference></cac:BillingReference>
  ${part("AccountingSupplierParty", LEVERANTOR)}
  ${part("AccountingCustomerParty", KOPARE)}
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>
    <cbc:PaymentDueDate>2026-12-20</cbc:PaymentDueDate>
  </cac:PaymentMeans>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="SEK">250.00</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="SEK">1000.00</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="SEK">250.00</cbc:TaxAmount>
      <cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>25</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="SEK">1000.00</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="SEK">1000.00</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="SEK">1250.00</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="SEK">1250.00</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:CreditNoteLine>
    <cbc:ID>1</cbc:ID>
    <cbc:CreditedQuantity unitCode="HUR">1</cbc:CreditedQuantity>
    <cbc:LineExtensionAmount currencyID="SEK">1000.00</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>Felaktigt debiterad timme</cbc:Name></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="SEK">1000.00</cbc:PriceAmount></cac:Price>
  </cac:CreditNoteLine>
</CreditNote>`;

/** Vanlig XML som inte är en faktura, med attribut, en kommentar och nästling. */
export const VANLIG_XML = `<?xml version="1.0"?><katalog version="2"><!-- en kommentar --><bok id="b1"><titel>Röda rummet &amp; annat</titel><sidor>320</sidor></bok><tom/></katalog>`;

/** Trasig XML: taggarna stänger i fel ordning. */
export const TRASIG_XML = `<?xml version="1.0"?><faktura><nummer>1</faktura></nummer>`;

/** En fil med en DTD och en extern entitet som pekar på en fil på maskinen. Den ska aldrig läsas. */
export const MED_DTD = `<?xml version="1.0"?>
<!DOCTYPE faktura [ <!ENTITY hemlig SYSTEM "file:///etc/passwd"> ]>
<faktura><nummer>&hemlig;</nummer></faktura>`;
