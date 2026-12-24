import { useEffect, useRef, useState } from "react";
import { filadressFel } from "../lib/bibliotek.js";
import { blobBytes } from "../lib/blobbytes.js";
import { XLSX_KOLUMNER_MAX, kolumnNamn, tolkaDocx, tolkaPptx, tolkaXlsx } from "../lib/officefil.js";
import { ordet } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsTable } from "./OpsTable.jsx";
import { OpsTabPanel, OpsTabs } from "./OpsTabs.jsx";
import { OpsVantar } from "./OpsVantar.jsx";

/**
 * Ett Excel-, Word- eller PowerPoint-dokument i Biblioteket, visat tolkat i detaljen (0.277.0, cllp/lifehub.app#884).
 *
 * ══ ⛔ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-18: "blad som tabell, dokument som text med rubriker, presentationer bild för bild. Originalet går att ladda ner som vanligt." Sedan 0.180.0 laddades
 * dokumenten bara ned, och den som ville veta vad ett protokoll sade fick öppna det i en annan app.
 *
 * ⛔ SAMMA VÄG SOM SIE-FILEN OCH ARKIVET: byten hämtas med appens `hamtaFil`, bara när detaljen är öppen, och tolkas av `lib/officefil.js` (samma tolkning som appens
 * API kan läsa). Ladda ned står kvar under, som för varje fil.
 *
 * ⛔ TEXT, ALDRIG HTML. Allt ur filen ritas som text i React: ingen `dangerouslySetInnerHTML`, inga länkar, inga bilder. Inga makron körs, eftersom inget i filen körs.
 *
 * ⛔ AVKORTNING SÄGS (regel 5). Ett blad med fler rader än som visas, en arbetsbok med fler blad, ett dokument som är längre än taket: varje sådant står på en egen rad,
 * så att det som visas aldrig ser ut som hela filen.
 *
 * @param {{ hamta: (sokvag: string) => Promise<Blob>, sokvag: string, namn: string, sort: "xlsx" | "docx" | "pptx" }} props
 */
export function OfficeForhandsvisning({ hamta, sokvag, namn, sort }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_OFFICE} */ k) => ordet(ORD_OFFICE, k, sprak);
  const [lage, setLage] = useState(
    /** @type {{ lage: "hamtar" } | { lage: "xlsx", xlsx: import("../lib/officefil.js").Xlsx } | { lage: "docx", docx: import("../lib/officefil.js").Docx } | { lage: "pptx", pptx: import("../lib/officefil.js").Pptx } | { lage: "inte", skal: import("../lib/officefil.js").OfficeSkal } | { lage: "stor" } | { lage: "fel", fel: string }} */ ({ lage: "hamtar" }),
  );
  const hamtaRef = useRef(hamta);
  hamtaRef.current = hamta;
  useEffect(() => {
    let kvar = true;
    setLage({ lage: "hamtar" });
    Promise.resolve()
      .then(() => hamtaRef.current(sokvag))
      .then(async (blob) => {
        if (blob.size > OFFICE_BYTE) {
          if (kvar) setLage({ lage: "stor" });
          return;
        }
        const bytes = new Uint8Array(await blobBytes(blob));
        if (sort === "xlsx") {
          const t = await tolkaXlsx(bytes);
          if (kvar) setLage(t.ok ? { lage: "xlsx", xlsx: t.xlsx } : { lage: "inte", skal: t.skal });
        } else if (sort === "docx") {
          const t = await tolkaDocx(bytes);
          if (kvar) setLage(t.ok ? { lage: "docx", docx: t.docx } : { lage: "inte", skal: t.skal });
        } else {
          const t = await tolkaPptx(bytes);
          if (kvar) setLage(t.ok ? { lage: "pptx", pptx: t.pptx } : { lage: "inte", skal: t.skal });
        }
      })
      .catch((e) => {
        if (kvar) setLage({ lage: "fel", fel: filadressFel(e, sprak) });
      });
    return () => {
      kvar = false;
    };
  }, [sokvag, sort]);

  if (lage.lage === "hamtar") return <div data-bibliotek-office="hamtar" className="m-0 text-etikett text-ink-muted"><OpsVantar text={o("hamtar")} /></div>;
  if (lage.lage === "fel") return <p role="alert" data-bibliotek-office="fel" className="m-0 text-etikett text-danger">{`${o("fel")} ${lage.fel}`}</p>;
  if (lage.lage === "stor") return <p role="status" data-bibliotek-office="stor" className="m-0 text-etikett text-ink-muted">{o("stor")}</p>;
  if (lage.lage === "inte") {
    const text = lage.skal === "skyddad" ? o("skyddad") : lage.skal === "trasig" ? o("trasig") : o(sort === "xlsx" ? "inteXlsx" : sort === "docx" ? "inteDocx" : "intePptx");
    return <p role="status" data-bibliotek-office="inte" className="m-0 text-etikett text-ink-muted">{text}</p>;
  }
  const region = o("innehall").replace("{namn}", namn);
  const avkortat = (/** @type {boolean} */ a) => (a ? <p data-office-avkortat="" className="m-0 text-meta text-ink-muted">{o("avkortat")}</p> : null);
  if (lage.lage === "xlsx") {
    return (
      <div data-bibliotek-office="xlsx" role="region" aria-label={region} className="flex min-w-0 flex-col gap-2">
        <Arbetsbok xlsx={lage.xlsx} o={o} />
        {lage.xlsx.bladTotalt > lage.xlsx.blad.length ? <p className="m-0 text-meta text-ink-muted">{o("fleraBlad").replace("{visas}", String(lage.xlsx.blad.length)).replace("{alla}", String(lage.xlsx.bladTotalt))}</p> : null}
        {avkortat(lage.xlsx.avkortat)}
      </div>
    );
  }
  if (lage.lage === "docx") {
    return (
      <div data-bibliotek-office="docx" role="region" aria-label={region} className="flex min-w-0 flex-col gap-2">
        {lage.docx.block.length === 0 ? <p className="m-0 text-meta text-ink-muted">{o("tomtDokument")}</p> : <Dokument block={lage.docx.block} o={o} />}
        {avkortat(lage.docx.avkortat)}
      </div>
    );
  }
  const { pptx } = lage;
  return (
    <div data-bibliotek-office="pptx" role="region" aria-label={region} className="flex min-w-0 flex-col gap-3">
      {pptx.bilder.length === 0 ? <p className="m-0 text-meta text-ink-muted">{o("ingaBilder")}</p> : null}
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {pptx.bilder.map((b) => (
          <li key={b.nummer} data-office-bild={b.nummer} aria-label={o("bildNr").replace("{nr}", String(b.nummer))} className="flex min-w-0 flex-col gap-2 rounded-lg bg-sunken p-3">
            <p className="m-0 text-meta text-ink-muted">{[o("bildNr").replace("{nr}", String(b.nummer)), b.dold ? o("doldBild") : ""].filter(Boolean).join(", ")}</p>
            {b.rubrik ? <h4 className="m-0 whitespace-pre-wrap break-words text-rubrik text-ink">{b.rubrik}</h4> : null}
            {b.rader.length ? (
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-etikett text-ink">
                {b.rader.map((r, i) => (
                  <li key={i} className={`whitespace-pre-wrap break-words ${INDRAG[r.niva] ?? INDRAG[INDRAG.length - 1]}`}>
                    {r.text}
                  </li>
                ))}
              </ul>
            ) : null}
            {b.tabeller.map((t, i) => (
              <Tabell key={i} tabell={t} o={o} />
            ))}
            {!b.rubrik && b.rader.length === 0 && b.tabeller.length === 0 ? <p className="m-0 text-meta text-ink-muted">{o("ingenText")}</p> : null}
            {b.bilder > 0 ? <p className="m-0 text-meta text-ink-muted">{b.bilder === 1 ? o("enBildfil") : o("bildfiler").replace("{antal}", String(b.bilder))}</p> : null}
            {b.anteckningar ? (
              <p data-office-anteckningar="" className="m-0 whitespace-pre-wrap break-words text-meta text-ink-secondary">
                {`${o("anteckningar")} ${b.anteckningar}`}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      {pptx.bilderTotalt > pptx.bilder.length ? <p className="m-0 text-meta text-ink-muted">{o("fleraBilder").replace("{visas}", String(pptx.bilder.length)).replace("{alla}", String(pptx.bilderTotalt))}</p> : null}
      {avkortat(pptx.avkortat)}
    </div>
  );
}

/** Indraget per nivå, för punkter i Word och rader i PowerPoint. */
const INDRAG = ["", "pl-4", "pl-8", "pl-12", "pl-16"];

/**
 * Arbetsbokens blad, som flikar när de är fler än ett.
 * @param {{ xlsx: import("../lib/officefil.js").Xlsx, o: (k: keyof typeof ORD_OFFICE) => string }} props
 */
function Arbetsbok({ xlsx, o }) {
  const [flik, setFlik] = useState("0");
  if (xlsx.blad.length === 0) return <p className="m-0 text-meta text-ink-muted">{o("ingaBlad")}</p>;
  if (xlsx.blad.length === 1) return <Blad blad={xlsx.blad[0]} o={o} />;
  return (
    <OpsTabs
      ariaLabel={o("bladen")}
      value={flik}
      onChange={setFlik}
      tabs={xlsx.blad.map((b, i) => ({ id: String(i), label: b.dold ? `${b.namn || o("utanNamn")} (${o("dold")})` : b.namn || o("utanNamn") }))}
    >
      {xlsx.blad.map((b, i) => (
        <OpsTabPanel key={i} id={String(i)}>
          <Blad blad={b} o={o} />
        </OpsTabPanel>
      ))}
    </OpsTabs>
  );
}

/**
 * Ett blad som tabell: radnumret först och kolumnerna med sina bokstäver. Tal med decimalkomma, sant och falskt med ord, och en formel med sitt sparade värde.
 * @param {{ blad: import("../lib/officefil.js").Xlsxblad, o: (k: keyof typeof ORD_OFFICE) => string }} props
 */
function Blad({ blad, o }) {
  if (blad.diagram) return <p data-office-blad="diagram" className="m-0 text-meta text-ink-muted">{o("diagram")}</p>;
  if (blad.rader.length === 0) return <p data-office-blad="tomt" className="m-0 text-meta text-ink-muted">{o("tomtBlad")}</p>;
  const cell = (/** @type {import("../lib/officefil.js").Xlsxcell | null} */ c) =>
    !c ? "" : c.typ === "tal" ? c.text.replace(".", ",") : c.typ === "bool" ? o(c.text === "true" ? "sant" : "falskt") : c.text;
  const formler = blad.rader.some((r) => r.celler.some((c) => c?.formel));
  return (
    <div data-office-blad="klar" className="flex min-w-0 flex-col gap-2">
      <div className="max-h-[32rem] overflow-auto">
        <OpsTable
          caption={blad.namn || o("utanNamn")}
          hideCaption
          columns={[{ key: "nr", label: o("rad"), tight: true, numeric: true }, ...Array.from({ length: blad.kolumner }, (_, i) => ({ key: `k${i}`, label: kolumnNamn(i) }))]}
          rows={blad.rader.map((r) => ({ id: String(r.nummer), nr: String(r.nummer), ...Object.fromEntries(r.celler.map((c, i) => [`k${i}`, cell(c)])) }))}
        />
      </div>
      {formler ? <p className="m-0 text-meta text-ink-muted">{o("formler")}</p> : null}
      {blad.avkortadRader ? <p className="m-0 text-meta text-ink-muted">{o("fleraRader").replace("{visas}", String(blad.rader.length)).replace("{alla}", String(blad.raderTotalt))}</p> : null}
      {blad.avkortadKolumner ? <p className="m-0 text-meta text-ink-muted">{o("fleraKolumner").replace("{sista}", kolumnNamn(XLSX_KOLUMNER_MAX - 1))}</p> : null}
    </div>
  );
}

/**
 * Word-dokumentet: rubriker, stycken, punkter (efter varandra i en lista) och tabeller.
 * @param {{ block: import("../lib/officefil.js").Docxblock[], o: (k: keyof typeof ORD_OFFICE) => string }} props
 */
function Dokument({ block, o }) {
  /** @type {import("react").ReactNode[]} */
  const ut = [];
  for (let i = 0; i < block.length; i += 1) {
    const b = block[i];
    if (b.typ === "rubrik") {
      const Rubrik = b.niva <= 2 ? "h4" : "h5";
      ut.push(
        <Rubrik key={i} className={`m-0 whitespace-pre-wrap break-words text-ink ${b.niva <= 2 ? "text-titel" : "text-rubrik"}`}>
          {b.text}
        </Rubrik>,
      );
    } else if (b.typ === "stycke") {
      ut.push(
        <p key={i} className="m-0 whitespace-pre-wrap break-words">
          {b.text}
        </p>,
      );
    } else if (b.typ === "tabell") {
      ut.push(<Tabell key={i} tabell={b} o={o} />);
    } else {
      const start = i;
      /** @type {Array<{ niva: number, text: string }>} */
      const punkter = [];
      while (i < block.length && block[i].typ === "punkt") {
        punkter.push(/** @type {{ niva: number, text: string }} */ (block[i]));
        i += 1;
      }
      i -= 1;
      ut.push(
        <ul key={start} className="m-0 flex list-none flex-col gap-1 p-0">
          {punkter.map((p, k) => (
            <li key={k} className={`flex gap-2 ${INDRAG[p.niva] ?? INDRAG[INDRAG.length - 1]}`}>
              <span aria-hidden="true" className="shrink-0 text-ink-muted">•</span>
              <span className="min-w-0 whitespace-pre-wrap break-words">{p.text}</span>
            </li>
          ))}
        </ul>,
      );
    }
  }
  return <div data-office-dokument="" className="flex max-h-[40rem] flex-col gap-3 overflow-auto break-words text-etikett text-ink">{ut}</div>;
}

/**
 * En tabell ur Word eller PowerPoint: celler utan schema, så en enkel tabell och inte `OpsTable` (samma skäl som i `OpsMarkdown`).
 * @param {{ tabell: import("../lib/officefil.js").Officetabell, o: (k: keyof typeof ORD_OFFICE) => string }} props
 */
function Tabell({ tabell, o }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-etikett">
          <tbody>
            {tabell.rader.map((rad, r) => (
              <tr key={r} className="odd:bg-hover">
                {rad.map((c, k) => (
                  <td key={k} className="whitespace-pre-wrap px-2 py-1 align-top text-ink">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tabell.avkortad ? <p className="m-0 text-meta text-ink-muted">{o("tabellAvkortad")}</p> : null}
    </div>
  );
}

/** Det största ett dokument får vara för att visas tolkat här: 25 MB, Bibliotekets tak för en fil. Större laddas ned. */
export const OFFICE_BYTE = 25 * 1024 * 1024;

/** @type {import("../lib/ord.js").Ordbok} */
const ORD_OFFICE = {
  hamtar: { sv: "Hämtar dokumentet.", en: "Fetching the document." },
  fel: { sv: "Dokumentet gick inte att visa.", en: "The document could not be shown." },
  stor: { sv: "Dokumentet är för stort för att visas här. Ladda ned det.", en: "The document is too large to show here. Download it." },
  skyddad: { sv: "Dokumentet är lösenordsskyddat eller sparat i ett äldre format, och visas inte här. Ladda ned det.", en: "The document is password protected or saved in an older format, and is not shown here. Download it." },
  trasig: { sv: "Dokumentet är skadat och går inte att visa här. Ladda ned det.", en: "The document is damaged and cannot be shown here. Download it." },
  inteXlsx: { sv: "Filen går inte att läsa som en Excel-fil. Ladda ned den.", en: "The file cannot be read as an Excel file. Download it." },
  inteDocx: { sv: "Filen går inte att läsa som ett Word-dokument. Ladda ned den.", en: "The file cannot be read as a Word document. Download it." },
  intePptx: { sv: "Filen går inte att läsa som en PowerPoint-presentation. Ladda ned den.", en: "The file cannot be read as a PowerPoint presentation. Download it." },
  innehall: { sv: "Innehållet i {namn}", en: "The contents of {namn}" },
  avkortat: { sv: "Dokumentet är större än vad som visas här. Ladda ned det för att se allt.", en: "The document is larger than what is shown here. Download it to see everything." },
  bladen: { sv: "Bladen", en: "The sheets" },
  ingaBlad: { sv: "Arbetsboken har inga blad.", en: "The workbook has no sheets." },
  utanNamn: { sv: "Utan namn", en: "No name" },
  dold: { sv: "dolt", en: "hidden" },
  diagram: { sv: "Bladet är ett diagram och visas inte här.", en: "The sheet is a chart and is not shown here." },
  tomtBlad: { sv: "Bladet är tomt.", en: "The sheet is empty." },
  rad: { sv: "Rad", en: "Row" },
  sant: { sv: "SANT", en: "TRUE" },
  falskt: { sv: "FALSKT", en: "FALSE" },
  formler: { sv: "Formler visas med sitt sparade värde.", en: "Formulas are shown with their saved value." },
  fleraRader: { sv: "Visar {visas} av {alla} rader med innehåll. Alla finns i filen.", en: "Showing {visas} of {alla} rows with content. All are in the file." },
  fleraKolumner: { sv: "Kolumnerna efter {sista} visas inte. De finns i filen.", en: "The columns after {sista} are not shown. They are in the file." },
  fleraBlad: { sv: "Arbetsboken har {alla} blad, och de första {visas} visas.", en: "The workbook has {alla} sheets, and the first {visas} are shown." },
  tomtDokument: { sv: "Dokumentet har ingen text.", en: "The document has no text." },
  tabellAvkortad: { sv: "Tabellen har fler rader eller kolumner än som visas här.", en: "The table has more rows or columns than are shown here." },
  ingaBilder: { sv: "Presentationen har inga bilder.", en: "The presentation has no slides." },
  bildNr: { sv: "Bild {nr}", en: "Slide {nr}" },
  doldBild: { sv: "dold", en: "hidden" },
  ingenText: { sv: "Bilden har ingen text.", en: "The slide has no text." },
  enBildfil: { sv: "1 bildfil på bilden visas inte.", en: "1 picture on the slide is not shown." },
  bildfiler: { sv: "{antal} bildfiler på bilden visas inte.", en: "{antal} pictures on the slide are not shown." },
  anteckningar: { sv: "Anteckningar:", en: "Notes:" },
  fleraBilder: { sv: "Presentationen har {alla} bilder, och de första {visas} visas.", en: "The presentation has {alla} slides, and the first {visas} are shown." },
};
