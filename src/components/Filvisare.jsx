import { ExternalLink } from "lucide-react";
import { Suspense, createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { LatGrans } from "./LatGrans.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { avkodaTextfil, filadressFel } from "../lib/bibliotek.js";
import { blobBytes } from "../lib/blobbytes.js";
import { ordet } from "../lib/ord.js";
import { sparaSomFil } from "../lib/sparaFil.js";
import { text } from "../lib/sprak.js";
import { arVerktygets, exporteraFil, valjVisare } from "../lib/visare.js";

/**
 * En fil ritad av verktyget den hör till (cllp/lifehub.app#1842): en väg för Bibliotekets detalj, versionsraden, helfönstervyn och sidan för en delad länk.
 *
 * ⛔ RAMVERKET HÄMTAR FILEN, VERKTYGET RITAR TEXTEN. Verktygets komponent får `{ innehall, namn, fyll }` och aldrig adressen, som bär en nyckel till lagringen.
 * ⛔ FILEN HÄMTAS EN GÅNG. Är den inte verktygets ritas `reserv(hamta)`, med samma byte.
 */

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_FILVISARE = {
  hamtar: { sv: "Hämtar filen.", en: "Fetching the file." },
  fel: { sv: "Filen gick inte att visa.", en: "The file could not be shown." },
  lasfel: { sv: "Filen gick inte att visa. Ladda om sidan.", en: "The file could not be shown. Reload the page." },
  egetFonster: { sv: "Öppna i eget fönster", en: "Open in its own window" },
  borttaget: { sv: "{verktyg} är borttaget ur gruppen. Lägg till det igen för att se det här.", en: "{verktyg} has been removed from the group. Add it again to see this." },
  borttagetDelad: { sv: "Filen går inte att visa här längre.", en: "The file can no longer be shown here." },
};

/** Ritarna för ytan (`visareFor`). Tom utan dem, och då ritar Biblioteket allt själv. */
export const VisareKontext = createContext(/** @type {ReadonlyArray<import("../lib/visare.js").Visare>} */ ([]));

/** Ritaren för en filtyp på den här ytan, eller `null`. @param {unknown} mime */
export const useVisare = (mime) => valjVisare(useContext(VisareKontext), mime);

/** Raden när verktyget är borttaget. ⛔ EN RAD FÖR ALLA VERKTYG, och den säger vad man gör. På en delad länk (`delad`) är läsaren inte med i gruppen och kan inte göra något åt det. @param {{ visare: import("../lib/visare.js").Visare, delad?: boolean }} props */
export function VerktygBorttaget({ visare, delad = false }) {
  const sprak = useOpsSprak();
  return (
    <p role="status" data-verktyg-borttaget={visare.modulId} className="m-0 text-etikett text-ink-secondary">
      {ordet(ORD_FILVISARE, delad ? "borttagetDelad" : "borttaget", sprak).replace("{verktyg}", text(visare.namn, sprak))}
    </p>
  );
}

/**
 * Sparar filen, gjord av verktyget när den är dess. En väg för Biblioteket och den delade länken.
 * @param {{ val: import("../lib/visare.js").Visarval | null, hamta: (sokvag: string) => Promise<Blob>, sokvag: string, namn: string, adress?: string }} arg
 */
export function sparaMedVisare({ val, hamta, sokvag, namn, adress }) {
  const gorOm = val ? async (/** @type {Blob} */ blob) => exporteraFil(val, avkodaTextfil(new Uint8Array(await blobBytes(blob))), namn) : undefined;
  return sparaSomFil({ hamta, sokvag, namn, adress, gorOm });
}

/**
 * @param {object} props
 * @param {import("../lib/visare.js").Visarval} props.val Ur `useVisare` eller `valjVisare`.
 * @param {(sokvag: string) => Promise<Blob>} props.hamta Filens byte.
 * @param {string} props.sokvag
 * @param {string} props.namn Filens namn, eller postens rubrik på en delad sida.
 * @param {(hamta: (sokvag: string) => Promise<Blob>) => import("react").ReactNode} [props.reserv] Det som ritas när filen inte är verktygets. `hamta` ger byten som redan är hämtade.
 * @param {boolean} [props.borttaget] Verktyget är borttaget, när ytan fått veta det på annat sätt än genom gruppen (en delad länk).
 * @param {boolean} [props.fyll] Ytan har en egen höjd som ritaren ska fylla.
 * @param {(innehall: import("react").ReactNode) => import("react").ReactNode} [props.ram] Det som står runt ritaren men inte runt reserven.
 * @param {string} [props.fonster] Adressen till helfönstervyn (`htmlVyAdress`), en sida i appen. Med den står länken under det ritade.
 * @param {(min: boolean) => void} [props.onAvgjord] Om filen är verktygets, när det är läst.
 * @param {() => void} [props.onHamtfel] Filen gick inte att hämta. Då ritas inget fel här: ytan har sitt eget.
 */
export function Filvisare({ val, hamta, sokvag, namn, reserv = () => null, borttaget = false, fyll = false, ram = (x) => x, fonster = "", onAvgjord, onHamtfel }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_FILVISARE} */ k) => ordet(ORD_FILVISARE, k, sprak);
  const borta = val.egen && (borttaget || val.visare.borttaget);
  const [lage, setLage] = useState(/** @type {{ lage: "hamtar" } | { lage: "klar" | "reserv", innehall: string } | { lage: "fel", fel: string }} */ ({ lage: "hamtar" }));
  const ref = useRef({ val, hamta, onAvgjord, onHamtfel, sprak });
  ref.current = { val, hamta, onAvgjord, onHamtfel, sprak };
  const hamtad = useRef(/** @type {{ sokvag: string, blob: Promise<Blob> } | null} */ (null));
  const enGang = useCallback((/** @type {string} */ s) => {
    if (hamtad.current?.sokvag !== s) {
      const blob = Promise.resolve().then(() => ref.current.hamta(s));
      hamtad.current = { sokvag: s, blob };
      // Ett fel sparas inte: nästa försök hämtar igen.
      blob.catch(() => { if (hamtad.current?.blob === blob) hamtad.current = null; });
    }
    return /** @type {{ blob: Promise<Blob> }} */ (hamtad.current).blob;
  }, []);
  const verktyg = val.visare.modulId;
  useEffect(() => {
    if (borta) return undefined;
    let kvar = true;
    setLage({ lage: "hamtar" });
    enGang(sokvag)
      .then(async (blob) => {
        const innehall = avkodaTextfil(new Uint8Array(await blobBytes(blob)));
        const min = await arVerktygets(ref.current.val, innehall);
        if (!kvar) return;
        setLage({ lage: min ? "klar" : "reserv", innehall });
        ref.current.onAvgjord?.(min);
      })
      .catch((e) => {
        if (!kvar) return;
        setLage({ lage: "fel", fel: filadressFel(e, ref.current.sprak) });
        ref.current.onHamtfel?.();
      });
    return () => {
      kvar = false;
    };
  }, [sokvag, borta, verktyg, enGang]);

  if (borta) return ram(<VerktygBorttaget visare={val.visare} delad={borttaget} />);
  if (lage.lage === "reserv") return reserv(enGang);
  const vantar = <div data-filvisare-lage="hamtar" className="m-0 text-etikett text-ink-muted"><OpsVantar text={o("hamtar")} /></div>;
  if (lage.lage === "hamtar") return ram(vantar);
  if (lage.lage === "fel") return ram(onHamtfel ? null : <p role="alert" data-filvisare-lage="fel" className="m-0 text-etikett text-danger wrap-anywhere">{`${o("fel")} ${lage.fel}`}</p>);
  const Ritaren = val.visare.komponent;
  return ram(
    <>
    <LatGrans key={sokvag} fel={<p role="alert" data-filvisare-lage="lasfel" className="m-0 text-etikett text-danger wrap-anywhere">{o("lasfel")}</p>}>
      <Suspense fallback={vantar}>
        <Ritaren innehall={lage.innehall} namn={namn} fyll={fyll} />
      </Suspense>
    </LatGrans>
    {fonster ? (
      <a href={fonster} target="_blank" rel="noopener noreferrer" data-bibliotek-oppna-html="" className="inline-flex min-h-11 w-fit items-center gap-1.5 text-etikett text-accent underline underline-offset-2 md:min-h-8">
        <span>{o("egetFonster")}</span>
        <ExternalLink size={14} aria-hidden="true" className="shrink-0" />
      </a>
    ) : null}
    </>,
  );
}
