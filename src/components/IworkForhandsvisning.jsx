import { useEffect, useRef, useState } from "react";
import { filadressFel } from "../lib/bibliotek.js";
import { blobBytes } from "../lib/blobbytes.js";
import { iworkForhandsvisning } from "../lib/iworkfil.js";
import { ordet } from "../lib/ord.js";
import { OpsPdfVisningLat } from "./OpsPdfVisningLat.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsVantar } from "./OpsVantar.jsx";

/**
 * Ett Pages-, Numbers- eller Keynote-dokument i Biblioteket, med förhandsvisningen som programmet självt sparade i filen (cllp/lifehub.app#884 punkt 3).
 *
 * ⛔ SAMMA VÄG SOM DE ANDRA FÖRHANDSVISNINGARNA: byten hämtas med appens `hamtaFil`, bara när detaljen är öppen, och `lib/iworkfil.js` letar fram förhandsvisningen.
 * En PDF (iWork '09) ritas i ramverkets PDF-vy, utan egen Ladda ned: originalet laddas ned under. En bild (iWork 2013 och senare) ritas som bild, med en rad som säger att
 * den bara visar början av dokumentet. Saknas en förhandsvisning sägs det, och Ladda ned är vägen (CP: "och nedladdning annars").
 *
 * ⛔ BILDEN RITAS PÅ EN DUK, UTAN ADRESS. Ramverket har en enda väg för blob-adresser, PDF-undantaget i `BilagaVisning` (vakten i
 * `htmldokument-helfonster.test.jsx`). Förhandsbilden avkodas med `createImageBitmap` och ritas på en `<canvas>`, så ingen adress skapas, och bitmappen
 * släpps (`close`) när detaljen stängs. Går bilden inte att avkoda sägs det, och Ladda ned är vägen.
 *
 * @param {{ hamta: (sokvag: string) => Promise<Blob>, sokvag: string, namn: string, sort: "pages" | "numbers" | "keynote" }} props
 */
export function IworkForhandsvisning({ hamta, sokvag, namn, sort }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_IWORK} */ k) => ordet(ORD_IWORK, k, sprak);
  const [lage, setLage] = useState(
    /** @type {{ lage: "hamtar" } | { lage: "pdf", blob: Blob } | { lage: "bild", bitmap: ImageBitmap } | { lage: "inte", skal: "inte-zip" | "trasig" | "ingen" } | { lage: "stor" } | { lage: "fel", fel: string }} */ ({ lage: "hamtar" }),
  );
  const hamtaRef = useRef(hamta);
  hamtaRef.current = hamta;
  useEffect(() => {
    let kvar = true;
    /** @type {ImageBitmap | null} */
    let bitmap = null;
    setLage({ lage: "hamtar" });
    Promise.resolve()
      .then(() => hamtaRef.current(sokvag))
      .then(async (blob) => {
        if (blob.size > IWORK_BYTE) {
          if (kvar) setLage({ lage: "stor" });
          return;
        }
        const f = await iworkForhandsvisning(new Uint8Array(await blobBytes(blob)));
        if (!kvar) return;
        if (!f.ok) return setLage({ lage: "inte", skal: f.skal });
        const forhands = new Blob([/** @type {BlobPart} */ (f.data)], { type: f.mime });
        if (f.sort === "pdf") return setLage({ lage: "pdf", blob: forhands });
        if (typeof globalThis.createImageBitmap !== "function") return setLage({ lage: "inte", skal: "trasig" });
        const b = await globalThis.createImageBitmap(forhands);
        if (!kvar) return b.close();
        bitmap = b;
        setLage({ lage: "bild", bitmap: b });
      })
      .catch((e) => {
        if (kvar) setLage({ lage: "fel", fel: filadressFel(e, sprak) });
      });
    return () => {
      kvar = false;
      if (bitmap) bitmap.close();
    };
  }, [sokvag]);

  const program = o(sort);
  if (lage.lage === "hamtar") return <div data-bibliotek-iwork="hamtar" className="m-0 text-etikett text-ink-muted"><OpsVantar text={o("hamtar")} /></div>;
  if (lage.lage === "fel") return <p role="alert" data-bibliotek-iwork="fel" className="m-0 text-etikett text-danger">{`${o("fel")} ${lage.fel}`}</p>;
  if (lage.lage === "stor") return <p role="status" data-bibliotek-iwork="stor" className="m-0 text-etikett text-ink-muted">{o("stor")}</p>;
  if (lage.lage === "inte") {
    const text = lage.skal === "ingen" ? o("ingen") : o("inte");
    return <p role="status" data-bibliotek-iwork="inte" className="m-0 text-etikett text-ink-muted">{text.replace("{program}", program)}</p>;
  }
  if (lage.lage === "pdf") {
    const blob = lage.blob;
    return (
      <div data-bibliotek-iwork="pdf" className="flex min-w-0 flex-col gap-2">
        <OpsPdfVisningLat hamta={async () => blob} sokvag={`${sokvag}#forhandsvisning`} namn={namn} laddaNed={false} />
      </div>
    );
  }
  return (
    <figure data-bibliotek-iwork="bild" className="m-0 flex min-w-0 flex-col gap-2">
      <IworkDuk bitmap={lage.bitmap} etikett={o("bildAlt").replace("{namn}", namn)} />
      <figcaption className="m-0 text-meta text-ink-muted">{o("bildText").replace("{program}", program)}</figcaption>
    </figure>
  );
}

/**
 * Förhandsbilden på en duk (filhuvudet). Duken får bildens egna mått och skalas ned med CSS, som bilden gjorde förut.
 * @param {{ bitmap: ImageBitmap, etikett: string }} props
 */
function IworkDuk({ bitmap, etikett }) {
  const duk = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  useEffect(() => {
    const d = duk.current;
    if (!d) return;
    d.width = bitmap.width;
    d.height = bitmap.height;
    d.getContext("2d")?.drawImage(bitmap, 0, 0);
  }, [bitmap]);
  return <canvas ref={duk} role="img" aria-label={etikett} className="block h-auto max-h-96 w-auto max-w-full rounded-sm border border-line object-contain" />;
}

/** Det största ett iWork-dokument får vara för att visas här: 25 MB, Bibliotekets tak för en fil. */
export const IWORK_BYTE = 25 * 1024 * 1024;

/** @type {import("../lib/ord.js").Ordbok} */
const ORD_IWORK = {
  pages: { sv: "Pages", en: "Pages" },
  numbers: { sv: "Numbers", en: "Numbers" },
  keynote: { sv: "Keynote", en: "Keynote" },
  hamtar: { sv: "Hämtar dokumentet.", en: "Fetching the document." },
  fel: { sv: "Dokumentet gick inte att visa.", en: "The document could not be shown." },
  stor: { sv: "Dokumentet är för stort för att visas här. Ladda ned det.", en: "The document is too large to show here. Download it." },
  inte: { sv: "Filen går inte att läsa som ett {program}-dokument. Ladda ned den.", en: "The file cannot be read as a {program} document. Download it." },
  ingen: { sv: "Dokumentet har ingen förhandsvisning sparad. Ladda ned det och öppna det i {program}.", en: "The document has no saved preview. Download it and open it in {program}." },
  bildAlt: { sv: "Förhandsvisning av {namn}", en: "Preview of {namn}" },
  bildText: { sv: "Bilden {program} sparade i dokumentet. Den visar början, ladda ned dokumentet för att se allt.", en: "The image {program} saved in the document. It shows the beginning, download the document to see all of it." },
};
