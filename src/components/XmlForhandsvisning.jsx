import { useEffect, useRef, useState } from "react";
import { filadressFel } from "../lib/bibliotek.js";
import { blobBytes } from "../lib/blobbytes.js";
import { efakturaUrDokument } from "../lib/efaktura.js";
import { avkodaXml, formateraXml, lasXml } from "../lib/xmlnod.js";
import { formatDate, formatNumber } from "../lib/format.js";
import { ordet } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsTable } from "./OpsTable.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { TextForhandsvisning } from "./TextForhandsvisning.jsx";

/**
 * En XML-fil i Biblioteket, visad tolkad i detaljen (cllp/lifehub.app#884).
 *
 * VARFÖR. CP 2026-11-18: e-fakturor i Peppol BIS 3 (UBL 2.1) ska gå att läsa som en faktura i Biblioteket, och annan XML med indrag. En e-faktura som
 * text är hundratals rader taggar, och det som betyder något (vem, hur mycket, när och vart) går inte att se.
 *
 * SAMMA VÄG SOM DE ANDRA FÖRHANDSVISNINGARNA: byten hämtas med appens `hamtaFil`, bara när detaljen är öppen, och läses av XML-läsaren i `lib/xmlnod.js`
 * (samma som Office-dokumentens) och fakturatolken i `lib/efaktura.js`, samma tolkning som appens API kan använda. Ladda ned står kvar under, som för varje fil.
 *
 * - En UBL-faktura eller kreditnota (rotelementets namnrymd, `efakturaSort`) visas som faktura respektive kreditnota: rubriken, datum och förfallodag,
 *   leverantör och köpare, raderna, summorna med moms per sats, och betalningsuppgifterna. Ett fält som saknas i filen står med "Saknas i filen" (regel 5).
 * - Annan XML visas formaterad med indrag (`formateraXml`), högst `XML_RADER` rader, och raden under säger när den är avkortad.
 * - En fil som inte är giltig XML, som har en DTD eller som är nästlad för djupt, visas som text med en rad som säger varför. En fil som slutar mitt i ett
 *   element visas så långt den räcker, med en rad som säger det.
 *
 * ALLT RITAS SOM TEXT. Inget ur filen blir HTML, och ingen DTD läses (`lasXml`). Kommentarer i en XML-fil visas inte: läsaren lägger dem inte i trädet.
 *
 * @param {{ hamta: (sokvag: string) => Promise<Blob>, sokvag: string, namn: string }} props
 */
export function XmlForhandsvisning({ hamta, sokvag, namn }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_XML} */ k) => ordet(ORD_XML, k, sprak);
  const [lage, setLage] = useState(
    /** @type {{ lage: "hamtar" } | { lage: "faktura", faktura: import("../lib/efaktura.js").Efaktura } | { lage: "xml", rader: string[], avkortad: boolean, avbruten: boolean } | { lage: "text", blob: Blob, orsak: string } | { lage: "stor" } | { lage: "fel", fel: string }} */ ({ lage: "hamtar" }),
  );
  const hamtaRef = useRef(hamta);
  hamtaRef.current = hamta;
  useEffect(() => {
    let kvar = true;
    setLage({ lage: "hamtar" });
    Promise.resolve()
      .then(() => hamtaRef.current(sokvag))
      .then(async (blob) => {
        if (blob.size > XMLFIL_BYTE) {
          if (kvar) setLage({ lage: "stor" });
          return;
        }
        const las = lasXml(avkodaXml(new Uint8Array(await blobBytes(blob))));
        if (!kvar) return;
        if (!las.ok) {
          setLage({ lage: "text", blob, orsak: las.orsak });
          return;
        }
        const faktura = efakturaUrDokument(las.rot, { avbruten: las.avbruten, sprak });
        if (faktura) setLage({ lage: "faktura", faktura });
        else setLage({ lage: "xml", ...formateraXml(las.rot), avbruten: las.avbruten });
      })
      .catch((e) => {
        if (kvar) setLage({ lage: "fel", fel: filadressFel(e, sprak) });
      });
    return () => {
      kvar = false;
    };
  }, [sokvag]);

  if (lage.lage === "hamtar") return <div data-bibliotek-xml="hamtar" className="m-0 text-etikett text-ink-muted"><OpsVantar text={o("hamtar")} /></div>;
  if (lage.lage === "fel") return <p role="alert" data-bibliotek-xml="fel" className="m-0 text-etikett text-danger">{`${o("fel")} ${lage.fel}`}</p>;
  if (lage.lage === "stor") return <p role="status" data-bibliotek-xml="stor" className="m-0 text-etikett text-ink-muted">{o("stor")}</p>;
  if (lage.lage === "text") {
    return (
      <div data-bibliotek-xml="text" data-xml-orsak={lage.orsak} className="flex min-w-0 flex-col gap-2">
        <p className="m-0 text-meta text-ink-muted">{lage.orsak === "dtd" ? o("medDtd") : lage.orsak === "djup" ? o("forDjup") : o("inteXml")}</p>
        <TextForhandsvisning hamta={() => Promise.resolve(lage.blob)} sokvag={sokvag} namn={namn} />
      </div>
    );
  }
  if (lage.lage === "xml") {
    return (
      <div data-bibliotek-xml="xml" className="flex min-w-0 flex-col gap-2">
        <pre
          data-xml-text=""
          tabIndex={0}
          aria-label={o("xmlInnehall").replace("{namn}", namn)}
          className="m-0 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-sunken p-3 font-mono text-meta text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {lage.rader.join("\n")}
        </pre>
        {lage.avkortad ? (
          <p data-xml-avkortad="" className="m-0 text-meta text-ink-muted">
            {o("avkortad").replace("{antal}", String(lage.rader.length))}
          </p>
        ) : null}
        {lage.avbruten ? (
          <p data-xml-avbruten="" className="m-0 text-meta text-ink-muted">
            {o("avbruten")}
          </p>
        ) : null}
      </div>
    );
  }
  return <EfakturaVy faktura={lage.faktura} namn={namn} o={o} />;
}

/**
 * Fakturan eller kreditnotan.
 * @param {{ faktura: import("../lib/efaktura.js").Efaktura, namn: string, o: (k: keyof typeof ORD_XML) => string }} props
 */
function EfakturaVy({ faktura: f, namn, o }) {
  const kredit = f.sort === "kreditnota";
  const saknas = o("saknas");
  const pengar = (/** @type {number | null} */ ore) => (ore === null ? saknas : [formatNumber(ore / 100, { decimals: 2 }), f.valuta].filter(Boolean).join(" "));
  const datum = (/** @type {string | null} */ d) => (d === null ? saknas : /^\d{4}-\d{2}-\d{2}$/.test(d) ? formatDate(d) : d);
  const sats = (/** @type {number | null} */ s) => (s === null ? "" : `${formatNumber(s, { decimals: Number.isInteger(s) ? 0 : 2 })} %`);
  const fakta = [
    [o("datum"), datum(f.datum)],
    [o("forfallodag"), datum(f.forfallodag)],
    [o("valuta"), f.valuta ?? saknas],
    ...(f.referens ? [[o("referens"), f.referens]] : []),
    ...(f.order ? [[o("order"), f.order]] : []),
    ...(f.krediterar.length ? [[o("krediterar"), f.krediterar.join(", ")]] : []),
    ...(f.villkor ? [[o("villkor"), f.villkor]] : []),
  ];
  const summor = [
    ...(f.summor.rader !== null ? [[o("summaRader"), pengar(f.summor.rader)]] : []),
    ...(f.summor.rabatter !== null ? [[o("rabatter"), pengar(f.summor.rabatter)]] : []),
    ...(f.summor.avgifter !== null ? [[o("avgifter"), pengar(f.summor.avgifter)]] : []),
    [o("exklMoms"), pengar(f.summor.exklMoms)],
    ...f.moms.map((m) => [
      o("momsSats").replace("{sats}", m.sats !== null ? sats(m.sats) : m.kategori ?? "").replace("{underlag}", pengar(m.underlag)),
      `${pengar(m.belopp)}${m.undantag ? ` (${m.undantag})` : ""}`,
    ]),
    ...(f.moms.length === 0 ? [[o("moms"), f.summor.moms !== null ? pengar(f.summor.moms) : saknas]] : f.moms.length > 1 && f.summor.moms !== null ? [[o("momsTotalt"), pengar(f.summor.moms)]] : []),
    ...(f.summor.inklMoms !== null ? [[o("inklMoms"), pengar(f.summor.inklMoms)]] : []),
    ...(f.summor.forskott !== null ? [[o("forskott"), pengar(f.summor.forskott)]] : []),
    ...(f.summor.avrundning !== null ? [[o("avrundning"), pengar(f.summor.avrundning)]] : []),
  ];
  const parter = /** @type {Array<[string, import("../lib/efaktura.js").EfakturaPart, string]>} */ ([
    [o("leverantor"), f.leverantor, "leverantor"],
    [o("kopare"), f.kopare, "kopare"],
  ]);
  return (
    <div data-bibliotek-xml="faktura" data-efaktura={f.sort} role="region" aria-label={o(kredit ? "kreditInnehall" : "fakturaInnehall").replace("{namn}", namn)} className="flex min-w-0 flex-col gap-4">
      <p data-efaktura-rubrik="" className="m-0 text-etikett font-medium text-ink">
        {`${o(kredit ? "kreditnota" : "faktura")} ${f.nummer ?? saknas}`}
      </p>
      <Fakta rader={fakta} />
      <div className="grid gap-4 sm:grid-cols-2">
        {parter.map(([rubrik, p, nyckel]) => (
          <div key={nyckel} data-efaktura-part={nyckel} className="flex min-w-0 flex-col gap-1">
            <p className="m-0 text-meta text-ink-muted">{rubrik}</p>
            <p className="m-0 break-words text-etikett text-ink">{p.namn ?? saknas}</p>
            {[
              p.orgnr ? `${o("orgnr")} ${p.orgnr}` : null,
              p.momsnr ? `${o("momsnr")} ${p.momsnr}` : null,
              p.skatteuppgift,
              ...p.adress,
              p.kontakt.namn,
              p.kontakt.telefon,
              p.kontakt.epost,
              p.peppolId ? `${o("peppolId")} ${p.peppolId}` : null,
            ]
              .filter(Boolean)
              .map((t, i) => (
                <p key={i} className="m-0 break-words text-meta text-ink-secondary">
                  {t}
                </p>
              ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <OpsTable
          caption={o("rader")}
          hideCaption
          columns={[
            { key: "namn", label: o("beskrivning") },
            { key: "antal", label: o("antal"), numeric: true, tight: true },
            { key: "pris", label: o("pris"), numeric: true, tight: true },
            { key: "moms", label: o("momsKolumn"), numeric: true, tight: true },
            { key: "belopp", label: o("belopp"), numeric: true, tight: true },
          ]}
          rows={f.rader.map((r, i) => ({
            id: `${r.id ?? ""}-${i}`,
            namn: [r.namn, r.beskrivning].filter(Boolean).join(". ") || saknas,
            antal: [r.antal, r.enhet].filter(Boolean).join(" "),
            pris: r.pris === null ? "" : formatNumber(r.pris / 100, { decimals: 2 }),
            moms: sats(r.momssats),
            belopp: r.belopp === null ? saknas : formatNumber(r.belopp / 100, { decimals: 2 }),
          }))}
          empty={<p className="m-0 text-meta text-ink-muted">{o("ingaRader")}</p>}
        />
        {f.antalRader > f.rader.length ? (
          <p data-efaktura-avkortad="" className="m-0 text-meta text-ink-muted">
            {o("raderAvkortade").replace("{visas}", String(f.rader.length)).replace("{alla}", String(f.antalRader))}
          </p>
        ) : null}
      </div>
      <Fakta rader={summor} data="summor" />
      <p data-efaktura-attbetala="" className="m-0 text-etikett text-ink">
        {`${o(kredit ? "attKreditera" : "attBetala")} `}
        <span className="font-medium tabular-nums">{pengar(f.summor.attBetala)}</span>
      </p>
      <div data-efaktura-betalning="" className="flex flex-col gap-1">
        <p className="m-0 text-meta text-ink-muted">{o("betalning")}</p>
        {f.betalning.length ? (
          f.betalning.map((b, i) => (
            <p key={i} className="m-0 break-words text-etikett text-ink">
              {[
                b.konto ? `${o(b.sort ?? "konto")} ${b.konto}` : null,
                b.bic ? `BIC ${b.bic}` : null,
                b.kontonamn,
                b.referens ? `${o("ocr")} ${b.referens}` : null,
              ]
                .filter(Boolean)
                .join(", ") || o("betalningUtanKonto")}
            </p>
          ))
        ) : (
          <p className="m-0 text-etikett text-ink">{saknas}</p>
        )}
      </div>
      {f.anteckningar.length ? (
        <div className="flex flex-col gap-1">
          <p className="m-0 text-meta text-ink-muted">{o("anteckningar")}</p>
          {f.anteckningar.map((a, i) => (
            <p key={i} className="m-0 max-w-prose whitespace-pre-wrap break-words text-etikett text-ink">
              {a}
            </p>
          ))}
        </div>
      ) : null}
      {f.avbruten ? (
        <p data-efaktura-avbruten="" className="m-0 text-meta text-ink-muted">
          {o("avbruten")}
        </p>
      ) : null}
      {f.varningar.length ? (
        <p data-efaktura-varningar="" className="m-0 text-meta text-ink-muted">
          {o("varningar").replace("{antal}", String(f.varningar.length)).replace("{falt}", f.varningar.map((v) => v.falt).join(", "))}
        </p>
      ) : null}
    </div>
  );
}

/** @param {{ rader: Array<Array<string>>, data?: string }} props */
function Fakta({ rader, data }) {
  return (
    <dl data-efaktura-fakta={data ?? ""} className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-etikett">
      {rader.map(([t, v], i) => (
        <div key={`${t}-${i}`} className="contents">
          <dt className="text-ink-muted">{t}</dt>
          <dd className="m-0 min-w-0 break-words tabular-nums text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Det största en XML-fil får vara för att visas tolkad här: 5 MB. En e-faktura är sällan större än några tiotals kB. Större filer laddas ned. */
export const XMLFIL_BYTE = 5 * 1024 * 1024;

/** @type {import("../lib/ord.js").Ordbok} */
const ORD_XML = {
  hamtar: { sv: "Hämtar filen.", en: "Fetching the file." },
  fel: { sv: "Filen gick inte att visa.", en: "The file could not be shown." },
  stor: { sv: "Filen är för stor för att visas här. Ladda ned den.", en: "The file is too large to show here. Download it." },
  inteXml: { sv: "Filen går inte att läsa som XML, så den visas som text.", en: "The file cannot be read as XML, so it is shown as text." },
  medDtd: { sv: "Filen har en DTD, och den läses inte här. Filen visas som text.", en: "The file has a DTD, which is not read here. The file is shown as text." },
  forDjup: { sv: "Filen är nästlad för djupt för att visas här, så den visas som text.", en: "The file is nested too deeply to show here, so it is shown as text." },
  avbruten: { sv: "Filen slutar mitt i ett element. Det som stod efter visas inte.", en: "The file ends in the middle of an element. What came after is not shown." },
  xmlInnehall: { sv: "XML i {namn}", en: "XML in {namn}" },
  avkortad: { sv: "Visar de första {antal} raderna. Hela filen finns i nedladdningen.", en: "Showing the first {antal} lines. The whole file is in the download." },
  fakturaInnehall: { sv: "Fakturan i {namn}", en: "The invoice in {namn}" },
  kreditInnehall: { sv: "Kreditnotan i {namn}", en: "The credit note in {namn}" },
  faktura: { sv: "Faktura", en: "Invoice" },
  kreditnota: { sv: "Kreditnota", en: "Credit note" },
  saknas: { sv: "Saknas i filen", en: "Not in the file" },
  datum: { sv: "Fakturadatum", en: "Invoice date" },
  forfallodag: { sv: "Förfallodag", en: "Due date" },
  valuta: { sv: "Valuta", en: "Currency" },
  referens: { sv: "Er referens", en: "Your reference" },
  order: { sv: "Order", en: "Order" },
  krediterar: { sv: "Krediterar faktura", en: "Credits invoice" },
  villkor: { sv: "Villkor", en: "Terms" },
  leverantor: { sv: "Leverantör", en: "Supplier" },
  kopare: { sv: "Köpare", en: "Buyer" },
  orgnr: { sv: "Org.nr", en: "Reg. no." },
  momsnr: { sv: "Momsnr", en: "VAT no." },
  peppolId: { sv: "Peppol-id", en: "Peppol ID" },
  rader: { sv: "Fakturans rader", en: "The invoice lines" },
  beskrivning: { sv: "Beskrivning", en: "Description" },
  antal: { sv: "Antal", en: "Quantity" },
  pris: { sv: "À-pris", en: "Unit price" },
  momsKolumn: { sv: "Moms", en: "VAT" },
  belopp: { sv: "Belopp", en: "Amount" },
  ingaRader: { sv: "Filen har inga rader.", en: "The file has no lines." },
  raderAvkortade: { sv: "Visar de {visas} första av {alla} rader. Alla finns i filen.", en: "Showing the first {visas} of {alla} lines. All are in the file." },
  summaRader: { sv: "Summa rader", en: "Line total" },
  rabatter: { sv: "Rabatter", en: "Allowances" },
  avgifter: { sv: "Avgifter", en: "Charges" },
  exklMoms: { sv: "Belopp exklusive moms", en: "Amount excluding VAT" },
  momsSats: { sv: "Moms {sats} på {underlag}", en: "VAT {sats} on {underlag}" },
  moms: { sv: "Moms", en: "VAT" },
  momsTotalt: { sv: "Moms totalt", en: "Total VAT" },
  inklMoms: { sv: "Belopp inklusive moms", en: "Amount including VAT" },
  forskott: { sv: "Redan betalt", en: "Paid in advance" },
  avrundning: { sv: "Öresavrundning", en: "Rounding" },
  attBetala: { sv: "Att betala:", en: "Amount due:" },
  attKreditera: { sv: "Att kreditera:", en: "Amount credited:" },
  betalning: { sv: "Betalning", en: "Payment" },
  bankgiro: { sv: "Bankgiro", en: "Bankgiro" },
  plusgiro: { sv: "Plusgiro", en: "Plusgiro" },
  iban: { sv: "IBAN", en: "IBAN" },
  konto: { sv: "Konto", en: "Account" },
  ocr: { sv: "OCR eller referens", en: "OCR or reference" },
  betalningUtanKonto: { sv: "Ett betalningssätt utan konto", en: "A payment means without an account" },
  anteckningar: { sv: "Anteckningar", en: "Notes" },
  varningar: { sv: "{antal} belopp i filen gick inte att läsa och visas som saknade: {falt}.", en: "{antal} amounts in the file could not be read and are shown as missing: {falt}." },
};
