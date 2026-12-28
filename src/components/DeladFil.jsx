import { useEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { sizeText } from "../lib/file.js";
import { formateraTid } from "../lib/ljudspelare.js";
import { ORD_OPSDELAD } from "../lib/deladord.js";
import { forvalda } from "../lib/ord.js";
import { PausaIkon, SpelaIkon } from "./icons.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsLjudspelare } from "./OpsLjudspelare.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { Filvisare, sparaMedVisare, useVisare } from "./Filvisare.jsx";
import { lasFilbytes } from "../data/filbytes.js";

/**
 * En delad FIL som den ritas på den publika sidan: ljud, bild, video, PDF eller ett dokument som inte går att visa (0.119.0, lifehub.app#356).
 *
 * ⛔ FLYTTAD UR `OpsDelad` OCH OFÖRÄNDRAD (0.133.0). `OpsDelad` ritar nu också en anteckning, en länk och en lista, och en lista ritar sina filer med den här. Den låg
 * kvar i `OpsDelad.jsx` hade `OpsDelad` och listan importerat varandra. Allt om adressen som går ut (`onNyUrl`, en gång per adress), nedladdning som en knapp som finns eller
 * inte och videons egna kontroller står i `OpsDelad.jsx`s dokumentation och gäller här.
 *
 * `iLista`: filen ligger i en delad lista, och raden i listan har redan rubriken. Då ritas ingen egen rubrik.
 *
 * @typedef {{ rubrik: string, typ: string, mime?: string, storlek?: number | null, langd?: number | null, peaks?: string | null, nedladdning?: boolean, url: string, visaUrl?: string | null, verktygBorttaget?: boolean }} DeladFilSvar
 */

/** Typens namn på svenska, härlett ur `ORD_OPSDELAD` (0.201.0: orden finns på båda språken där). Namnet står kvar för den som redan läser det. @type {Record<string, string>} */
export const TYPNAMN = { ljud: ORD_OPSDELAD.typ_ljud.sv, bild: ORD_OPSDELAD.typ_bild.sv, video: ORD_OPSDELAD.typ_video.sv, pdf: ORD_OPSDELAD.typ_pdf.sv, dokument: ORD_OPSDELAD.typ_dokument.sv };

/**
 * @param {{ delning: DeladFilSvar, onNyUrl?: () => void | Promise<void>, iLista?: boolean }} props
 */
export function DeladFil({ delning, onNyUrl, iLista = false }) {
  const { rubrik, typ, storlek, langd, peaks, url } = delning;
  const kanLadda = delning.nedladdning === true;
  const t = forvalda(ORD_OPSDELAD, useOpsSprak());
  const FIL_FEL = t.filFel;
  // (cllp/lifehub.app#1842) Verktyget som ritar filens typ, samma plats som i Biblioteket. Utan `visare` på `OpsDelad` finns inget.
  const val = useVisare(delning.mime);
  const [verktygets, setVerktygets] = useState(false);
  // ⛔ En adress som gått ut ger fel, och ber om en ny EN gång. Den nya adressen får sin egen chans, men inte en loop.
  const bedd = useRef(/** @type {string | null} */ (null));
  const [fel, setFel] = useState("");
  useEffect(() => setFel(""), [url]);
  const filFel = (/** @type {string} */ text) => {
    if (typeof onNyUrl === "function" && bedd.current !== url) {
      bedd.current = url;
      Promise.resolve(onNyUrl()).catch(() => setFel(text));
      return;
    }
    setFel(text);
  };

  const meta = [t[`typ_${typ}`] ?? t.typ_dokument, storlek ? sizeText(storlek) : "", typ === "ljud" && langd ? formateraTid(langd / 1000) : ""].filter(Boolean);
  // En inbäddad PDF kan inte komma från en adress med `attachment`: servern ger då en egen adress för att visa den.
  const visa = delning.visaUrl || url;

  const visasInte = <p className="m-0 text-etikett text-ink-secondary">{t.visasInte}{kanLadda ? t.visasInteLadda : ""}</p>;

  return (
    <article data-delad={typ} className="flex min-w-0 w-full flex-col gap-4">
      {iLista ? null : (
        <header className="flex min-w-0 flex-col gap-1">
          <h1 data-delad-rubrik="" className="m-0 text-sida text-ink wrap-anywhere">{rubrik}</h1>
          <p data-delad-meta="" className="m-0 text-meta text-ink-muted">{meta.join(" · ")}</p>
        </header>
      )}

      {typ === "ljud" ? (
        <OpsLjudspelare src={url} namn={rubrik} visaNamn={false} durationMs={langd ?? undefined} peaks={peaks ?? undefined} utanNedladdning={!kanLadda} onFel={(f) => {
          // ⛔ BARA ETT RIKTIGT FEL (0.133.0). Spelaren anropar onFel med en tom text när inget fel finns, också vid första ritningen, och `f || FIL_FEL` gjorde den till ett fel: varje delad
          // ljudfil bad om en ny adress direkt när sidan öppnades, innan något gått fel. Mätt: onNyUrl anropades en gång vid ritningen, utan att någon spelat.
          if (f) filFel(f);
        }} />
      ) : typ === "bild" ? (
        <img src={url} alt={rubrik} onError={() => filFel(FIL_FEL)} className="block h-auto w-full rounded-lg" />
      ) : typ === "video" ? (
        <Video src={url} namn={rubrik} onFel={() => filFel(FIL_FEL)} t={t} />
      ) : typ === "pdf" ? (
        <div className="flex min-w-0 flex-col gap-2">
          <object data={visa} type="application/pdf" aria-label={rubrik} className="h-[70dvh] w-full rounded-lg border border-line">
            <p className="m-0 p-4 text-etikett text-ink-secondary">{t.pdfVisasInte}</p>
          </object>
          <a href={visa} target="_blank" rel="noopener noreferrer" data-delad-oppna="" className="text-etikett text-accent underline underline-offset-2">{t.oppnaPdf}</a>
        </div>
      ) : val ? (
        <Filvisare val={val} hamta={lasFilbytes} sokvag={url} namn={rubrik} borttaget={delning.verktygBorttaget === true} onAvgjord={setVerktygets} onHamtfel={() => filFel(FIL_FEL)} reserv={() => visasInte} />
      ) : (
        visasInte
      )}

      {fel ? <p role="alert" data-delad-fel="" className="m-0 text-etikett text-danger">{fel}</p> : null}

      {kanLadda ? (
        <div>
          {val && verktygets ? (
            // Verktyget gör filen i stunden, så att den fungerar för sig.
            <OpsButton variant="secondary" onClick={() => void sparaMedVisare({ val, hamta: lasFilbytes, sokvag: url, namn: rubrik, adress: url })} ariaLabel={t.laddaNerNamn.replace("{namn}", rubrik)}>{t.laddaNer}</OpsButton>
          ) : (
            <OpsButton variant="secondary" href={url} ariaLabel={t.laddaNerNamn.replace("{namn}", rubrik)}>{t.laddaNer}</OpsButton>
          )}
        </div>
      ) : null}
    </article>
  );
}

/**
 * Video med ramverkets egna kontroller: spela och pausa, tid och spolning. Ingen `controls`-attribut.
 *
 * @param {{ src: string, namn: string, onFel: () => void, t: Record<string, string> }} props
 */
function Video({ src, namn, onFel, t }) {
  const video = useRef(/** @type {HTMLVideoElement | null} */ (null));
  const [spelar, setSpelar] = useState(false);
  const [tid, setTid] = useState(0);
  const [langd, setLangd] = useState(0);
  const spelaEllerPausa = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      // `play()` ger ett löfte som avvisas när webbläsaren nekar uppspelningen. Det är ett fel att visa, inte ett som får försvinna.
      Promise.resolve(v.play()).catch(() => onFel());
    } else {
      v.pause();
    }
  };
  const spola = (/** @type {number} */ till) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = till;
    setTid(till);
  };
  return (
    <div data-delad-video="" className="flex min-w-0 flex-col gap-2">
      <video
        ref={video}
        src={src}
        aria-label={namn}
        preload="metadata"
        playsInline
        onClick={spelaEllerPausa}
        onPlay={() => setSpelar(true)}
        onPause={() => setSpelar(false)}
        onEnded={() => setSpelar(false)}
        onTimeUpdate={(e) => setTid(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLangd(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onError={onFel}
        className="block h-auto w-full rounded-lg bg-sunken"
      />
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          aria-label={(spelar ? t.pausaNamn : t.spelaNamn).replace("{namn}", namn)}
          onClick={spelaEllerPausa}
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent-subtle text-accent hover:bg-accent-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {spelar ? <PausaIkon size={16} /> : <SpelaIkon size={16} />}
        </button>
        <input
          type="range"
          aria-label={t.spola}
          aria-valuetext={t.tidAv.replace("{tid}", formateraTid(tid)).replace("{langd}", formateraTid(langd))}
          className={cx("ops-reglage relative h-11 min-w-0 flex-1 cursor-pointer bg-transparent")}
          min={0}
          max={langd > 0 ? langd : 1}
          step={0.1}
          value={Math.min(tid, langd > 0 ? langd : 1)}
          disabled={langd <= 0}
          onChange={(e) => spola(Number(e.target.value))}
        />
        <span data-delad-tid="" className="shrink-0 text-meta text-ink-secondary tabular-nums">
          {formateraTid(tid)} / {formateraTid(langd)}
        </span>
      </div>
    </div>
  );
}
