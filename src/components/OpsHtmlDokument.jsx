import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { OpsButton } from "./OpsButton.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { avkodaTextfil, filadressFel } from "../lib/bibliotek.js";
import { blobBytes } from "../lib/blobbytes.js";
import { HTML_SANDBOX, HTML_UTSKRIFTSMEDDELANDE, externLankAdress } from "../lib/htmldokument.js";
import { HTML_ZOOMMEDDELANDE, byggSrcdoc, tolkaRutmeddelande } from "../lib/htmlruta.js";
import { cx } from "../lib/cx.js";
import { ExternLankIkon, HelskarmAvIkon, HelskarmIkon } from "./icons.jsx";
import { useHelskarm } from "./useHelskarm.js";
import { ORD_HELSKARM } from "../lib/helskarmord.js";
import { useHtmlZoom } from "./htmlZoom.jsx";
import { DokumentKnapp, Dokumentrad } from "./Dokumentrad.jsx";
import { ordet } from "../lib/ord.js";
import { skaparensNamn } from "../lib/skapare.js";
import { OpsVantar } from "./OpsVantar.jsx";

/**
 * Ett HTML-dokument ritat i en avspärrad ruta (0.156.0, cllp/ops-framework#472).
 *
 * ══ ⛔ VARFÖR RUTAN ÄR SÅ HÄR ═════════════════════════════════════════════════════════════════════════════════════════
 *
 * En HTML-fil kan köra kod, och CP har sagt ja till att den får göra det (interaktiva diagram och rapporter). Ritad i appens eget ursprung kunde koden läsa inloggningen hos den som öppnar filen och handla i hens namn.
 * Därför är rutan en `iframe` med `sandbox="allow-scripts allow-modals"` och inget annat (`HTML_SANDBOX`): utan `allow-same-origin` får den ett eget, anonymt ursprung och når varken appens inloggning, lagring eller fönster.
 * Innehållet ges som `srcdoc` ur texten som redan hämtats, aldrig som en adress. Hela resonemanget står i `lib/htmldokument.js`.
 *
 * ⛔ RUTAN ÄR MÄRKT med filens namn och vem som laddade upp den, och med att man aldrig skriver sitt lösenord där. Det är skyddet mot ett ritat inloggningsformulär som ser ut som appens eget, och det står kvar synligt.
 * Raden är en kort rad på vanlig svenska (cllp/lifehub.app#1840). Förut började den med "HTML-dokument" och hur rutan är byggd, vilket inte säger läsaren något.
 *
 * ⛔ SPARA SOM PDF ÄR WEBBLÄSARENS UTSKRIFT. Knappen skickar ett meddelande till rutan, vars skript (först i `srcdoc`) anropar `window.print()` bara för ett meddelande från fönstret som ritar rutan. PDF väljs i utskriftsrutan.
 * Hypotes, inte mätt på en iPhone: iOS Safari kan skriva ut hela sidan i stället för rutan.
 *
 * @param {object} props
 * @param {string} props.html Dokumentets text.
 * @param {string} props.namn Filens namn.
 * @param {unknown} [props.skapadAv] Den som laddade upp filen (postens `skapadAv`).
 * @param {string} [props.fonster] (0.192.0, #529) Adressen till helfönstervyn (`htmlVyAdress`). Med den står Öppna i eget fönster i verktygsraden, som en riktig länk i en ny flik.
 *
 * ⛔ ZOOMEN (0.192.0, cllp/ops-framework#529, CP 2026-11-06: "Zoomen måste finnas med i förhandstitt."): − , procenten och + i verktygsraden, Anpassa till bredd som förval, Ctrl- eller Cmd+hjul när dokumentet
 * har fokus, och nypning med två fingrar på telefonen. Se `useHtmlZoom` och `lib/htmlruta.js`.
 * @param {(data: unknown) => void} [props.onMeddelande] (cllp/lifehub.app#989) Ett meddelande från JUST den här rutans dokument som inte är en länk eller zoomen. Ritningen
 *   använder det för skissramverkets QA. Innehållet kommer från dokumentet och är inte betrott: den som tar emot prövar formen (`tolkaSkissRapport`).
 */
export function OpsHtmlDokument({ html, namn, skapadAv, fonster, onMeddelande }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_HTMLDOKUMENT} */ k) => ordet(ORD_HTMLDOKUMENT, k, sprak);
  const ram = useRef(/** @type {HTMLIFrameElement | null} */ (null));
  // ⛔ HELSKÄRM SOM PDF-VYN, KARTAN OCH ÅRSVYN (0.241.0, CP 2026-11-18 21.43: "HTM har fortfarande ingen full screen"). Samma `useHelskarm`
  // (regel 2): webbläsarens helskärm där den finns, annars ett fast lager över hela skärmen, eftersom iPhone inte ger ett element helskärm.
  // Raden följer med in, så att zoomen, Spara som PDF och vägen ut finns kvar i helskärmen.
  const yta = useRef(/** @type {HTMLDivElement | null} */ (null));
  const { lage: helskarm, oppna: oppnaHelskarm, avsluta: stangHelskarm } = useHelskarm(yta);
  const zoom = useHtmlZoom();
  const srcDoc = useMemo(() => byggSrcdoc(html), [html]);
  const vem = skapadAv ? skaparensNamn(skapadAv, sprak) : "";
  const markning = (vem ? o("markningMed") : o("markningUtan")).replace("{namn}", namn).replace("{vem}", vem);
  function skrivUt() {
    // ⛔ "*" ÄR DET ENDA MÅLET SOM GÅR: rutan har ett anonymt ursprung. Meddelandet bär bara typen, inget hemligt.
    ram.current?.contentWindow?.postMessage({ typ: HTML_UTSKRIFTSMEDDELANDE }, "*");
  }
  return (
    <section data-html-dokument="" aria-label={o("etikett").replace("{namn}", namn)} className="flex min-w-0 flex-col gap-2">
      <p data-html-dokument-markning="" className="m-0 text-meta text-ink-secondary">
        {markning}
      </p>
      {/* ⛔ SAMMA RAD SOM PDF-VYN (0.196.0, `Dokumentrad`), OVANFÖR RUTAN: zoomen till vänster, knapparna till höger, utan egen bakgrund. Två dokument i samma Bibliotek har sina knappar på samma ställe. */}
      <div
        ref={yta}
        data-html-dokument-helskarm={helskarm || undefined}
        className={cx(
          "flex min-w-0 flex-col gap-2",
          helskarm && "h-dvh w-full bg-surface p-2",
          helskarm === "fonster" && "fixed inset-0 z-[1000] pt-(--safe-top) pr-(--safe-right) pb-(--safe-bottom) pl-(--safe-left)",
        )}
      >
        <Dokumentrad mark="data-html-dokument-verktyg" etikett={o("verktyg")} zoom={zoom} sprak={sprak}>
          <span data-html-dokument-pdf-knapp="" className="inline-flex">
            <OpsButton variant="ghost" size="sm" title={o("pdfHjalp")} onClick={skrivUt}>
              {o("pdf")}
            </OpsButton>
          </span>
          <DokumentKnapp
            mark="data-html-dokument-helskarm-knapp"
            ikon={helskarm ? HelskarmAvIkon : HelskarmIkon}
            etikett={helskarm ? o("avsluta") : o("helskarm")}
            onClick={() => (helskarm ? stangHelskarm() : oppnaHelskarm())}
          />
          {fonster && !helskarm ? <DokumentKnapp mark="data-html-dokument-fonster" ikon={ExternLankIkon} etikett={o("fonster")} href={fonster} /> : null}
        </Dokumentrad>
        <HtmlRuta
          ref={ram}
          mark="data-html-dokument-ruta"
          title={o("etikett").replace("{namn}", namn)}
          srcDoc={srcDoc}
          zoom={zoom}
          onMeddelande={onMeddelande}
          className={cx("block w-full rounded-lg border border-line", helskarm ? "min-h-0 flex-1" : "h-[70vh] min-h-72")}
        />
      </div>
      <p data-html-dokument-pdf-hjalp="" className="m-0 text-meta text-ink-muted">{o("pdfHjalp")}</p>
    </section>
  );
}

/**
 * Hämtar ett HTML-dokuments byte (`hamta`, med inloggningen) och ritar det i rutan. Tomhet och fel skrivs ut.
 *
 * ⛔ FUNKTIONEN I EN REF, SÖKVÄGEN SOM BEROENDE, som textförhandsvisningen: en ny `hamta` vid varje rendering hade hämtat om dokumentet och blinkat.
 *
 * @param {object} props
 * @param {(sokvag: string) => Promise<Blob>} props.hamta
 * @param {string} props.sokvag
 * @param {string} props.namn
 * @param {unknown} [props.skapadAv]
 * @param {string} [props.fonster] Se `OpsHtmlDokument`.
 */
export function OpsHtmlDokumentHamtat({ hamta, sokvag, namn, skapadAv, fonster }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_HTMLDOKUMENT} */ k) => ordet(ORD_HTMLDOKUMENT, k, sprak);
  const lage = useHamtatHtml(hamta, sokvag);
  if (lage.lage === "hamtar") return <div data-html-dokument-lage="hamtar" className="m-0 text-etikett text-ink-muted"><OpsVantar text={o("hamtar")} /></div>;
  if (lage.lage === "fel") {
    return (
      <p role="alert" data-html-dokument-lage="fel" className="m-0 text-etikett text-danger">
        {`${o("fel")} ${lage.fel}`}
      </p>
    );
  }
  if (lage.html.trim() === "") return <p role="status" data-html-dokument-lage="tom" className="m-0 text-etikett text-ink-muted">{o("tom")}</p>;
  return <OpsHtmlDokument html={lage.html} namn={namn} skapadAv={skapadAv} fonster={fonster} />;
}

/**
 * DEN ENDA RUTAN. Varje HTML-dokument som ritas i ramverket, i detaljen, i versionsraden och i helfönstervyn, går genom den här `iframe`, och `sandbox` sätts bara här.
 *
 * ⛔ EN ADRESS FINNS INTE: rutan har `srcdoc` och aldrig `src`. `allow-same-origin` finns inte. Ett prov (`htmldokument-helfonster.test.jsx`) läser bort källan och räknar att `<iframe` står på exakt ett ställe i `src`,
 * och att rutan som ritas har exakt `HTML_SANDBOX`, så att en andra väg in inte kan läggas till utan att provet blir rött.
 */
export const HtmlRuta = forwardRef(
  /** @param {{ mark: string, title: string, srcDoc: string, className: string, zoom?: import("./htmlZoom.jsx").HtmlZoom, onMeddelande?: (data: unknown) => void }} props @param {import("react").ForwardedRef<HTMLIFrameElement>} ref */
  ({ mark, title, srcDoc, className, zoom, onMeddelande }, ref) => {
    const egen = useRef(/** @type {HTMLIFrameElement | null} */ (null));
    const zoomRef = useRef(zoom);
    zoomRef.current = zoom;
    const meddelandeRef = useRef(onMeddelande);
    meddelandeRef.current = onMeddelande;
    // ⛔ EXTERNA LÄNKAR I DOKUMENTET (0.165.0): rutan får inte öppna fönster (`allow-popups` saknas), så dess länkskript (`HTML_LANKSKRIPT`) skickar adressen hit. Bara ett meddelande från JUST den här rutans
    // fönster räknas, och adressen prövas här (`externLankAdress`: http, https, mailto, tel). Fliken öppnas med `noopener`, så sidan når aldrig appens fönster.
    useEffect(() => {
      /** @param {MessageEvent} e */
      const ta = (e) => {
        if (!egen.current || e.source !== egen.current.contentWindow) return;
        const adress = externLankAdress(e.data);
        if (adress) {
          window.open(adress, "_blank", "noopener,noreferrer");
          return;
        }
        // ⛔ ZOOMENS MEDDELANDEN (0.192.0, #529): samma avsändarprov, och innehållet prövas (`tolkaRutmeddelande`). Ett dokument som själv skickar dem kan bara ändra sin egen zoom inom gränserna och ramen runt sin egen ruta.
        const m = tolkaRutmeddelande(e.data);
        if (m) zoomRef.current?.ta(m);
        // ALLT ANNAT FRÅN SAMMA RUTA GÅR TILL DEN SOM RITAR DOKUMENTET, om den vill ha det (ritningens QA, #989). Samma avsändarprov som ovan, och mottagaren prövar formen.
        else meddelandeRef.current?.(e.data);
      };
      window.addEventListener("message", ta);
      return () => window.removeEventListener("message", ta);
    }, []);
    // Skalan till rutan när den ändras, och efter varje mått (ett omladdat dokument börjar på zoom 1). "*" av samma skäl som utskriften: rutan har ett anonymt ursprung, och meddelandet bär bara ett tal.
    const skala = zoom?.skala;
    const mattNr = zoom?.mattNr;
    useEffect(() => {
      if (skala === undefined) return;
      egen.current?.contentWindow?.postMessage({ typ: HTML_ZOOMMEDDELANDE, skala }, "*");
    }, [skala, mattNr]);
    return (
      <iframe
        ref={(el) => {
          egen.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        {...{ [mark]: "" }}
        title={title}
        sandbox={HTML_SANDBOX}
        srcDoc={srcDoc}
        referrerPolicy="no-referrer"
        data-html-fokus={zoom?.fokus ? "" : undefined}
        // ⛔ RAMEN SÄGER VAD HJULET ZOOMAR (CP: "Bara i dokumentet om dokumentet är i fokus."): med fokus zoomar Ctrl- eller Cmd+hjul dokumentet, utan fokus hela appen som förut.
        // ⛔ VITT PAPPER, OAVSETT APPENS TEMA (CP 2026-11-09, en skärmbild av en uppladdad HTML-sida i mörkt läge: svart text på mörk botten). En sida som inte sätter sin egen bakgrund är genomskinlig, och
        // med `colorScheme: "light"` på både ramen och sidan ritar webbläsaren ingen egen botten. Då syntes appens yta (`bg-surface`, mörk i mörkt läge) bakom sidans svarta standardtext. Ramen bär därför
        // samma vita papper som en webbläsare visar sidan på, och en sida som vill vara mörk sätter sin egen bakgrund ovanpå. Anroparna sätter ingen bakgrund.
        // ⛔ ETT EGET TOKEN, `papper`, OCH INTE `bg-white` (granskningen av bf82a99): `tokens.css` nollställer Tailwinds palett (`--color-*: initial`), så `bg-white` genereras aldrig och hade lämnat
        // ramen genomskinlig. Färg i en inline-stil stoppas av `check-closed-api` (regel 3). `papper` är samma i ljust och mörkt läge.
        className={cx(className, "bg-papper", zoom?.fokus && "outline-2 outline-offset-2 outline-accent")}
        style={{ colorScheme: "light" }}
      />
    );
  },
);
HtmlRuta.displayName = "HtmlRuta";

/**
 * Hämtar ett HTML-dokuments byte och avkodar dem. Delad av detaljens `OpsHtmlDokumentHamtat` och helfönstervyn `OpsHtmlVy`.
 *
 * ⛔ FUNKTIONEN I EN REF, SÖKVÄGEN SOM BEROENDE, som textförhandsvisningen: en ny `hamta` vid varje rendering hade hämtat om dokumentet och blinkat.
 *
 * @param {(sokvag: string) => Promise<Blob>} hamta
 * @param {string} sokvag
 * @returns {{ lage: "hamtar" } | { lage: "klar", html: string } | { lage: "fel", fel: string }}
 */
export function useHamtatHtml(hamta, sokvag) {
  const sprak = useOpsSprak();
  const [lage, setLage] = useState(/** @type {{ lage: "hamtar" } | { lage: "klar", html: string } | { lage: "fel", fel: string }} */ ({ lage: "hamtar" }));
  const hamtaRef = useRef(hamta);
  hamtaRef.current = hamta;
  const sprakRef = useRef(sprak);
  sprakRef.current = sprak;
  useEffect(() => {
    let kvar = true;
    setLage({ lage: "hamtar" });
    Promise.resolve()
      .then(() => hamtaRef.current(sokvag))
      .then(async (blob) => {
        const bytes = new Uint8Array(await blobBytes(blob));
        if (kvar) setLage({ lage: "klar", html: avkodaTextfil(bytes) });
      })
      .catch((e) => {
        if (kvar) setLage({ lage: "fel", fel: filadressFel(e, sprakRef.current) });
      });
    return () => {
      kvar = false;
    };
  }, [sokvag]);
  return lage;
}

/** ⛔ SKYDDET, och det tas aldrig bort ur någon av vyerna. En sanning: märkningen i detaljen och raden i helfönstervyn bygger på samma ord. */
const SKYDD = {
  sv: "Skriv aldrig in ditt lösenord här.",
  en: "Never enter your password here.",
};

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_HTMLDOKUMENT = {
  helskarm: ORD_HELSKARM.helskarm,
  avsluta: ORD_HELSKARM.avsluta,
  etikett: { sv: "HTML-dokument: {namn}", en: "HTML document: {namn}" },
  vyEtikett: { sv: "HTML-dokument i helt fönster: {namn}", en: "HTML document, full window: {namn}" },
  markningMed: {
    sv: `Du läser filen {namn} från {vem}. ${SKYDD.sv}`,
    en: `You are viewing the file {namn} from {vem}. ${SKYDD.en}`,
  },
  markningUtan: {
    sv: `Du läser filen {namn}. ${SKYDD.sv}`,
    en: `You are viewing the file {namn}. ${SKYDD.en}`,
  },
  // I helfönstervyn står filens namn redan i rubriken ovanför.
  vySkydd: { sv: `Det här är en fil, inte en sida i appen. ${SKYDD.sv}`, en: `This is a file, not a page in the app. ${SKYDD.en}` },
  uppladdatAv: { sv: "Uppladdat av {vem}", en: "Uploaded by {vem}" },
  stang: { sv: "Stäng", en: "Close" },
  pdf: { sv: "Spara som PDF", en: "Save as PDF" },
  fonster: { sv: "Öppna i eget fönster", en: "Open in a new window" },
  verktyg: { sv: "Dokumentet", en: "Document" },
  pdfHjalp: { sv: "Öppnar webbläsarens utskrift. Välj Spara som PDF där.", en: "Opens the browser's print dialog. Choose Save as PDF there." },
  hamtar: { sv: "Hämtar dokumentet.", en: "Fetching the document." },
  fel: { sv: "Dokumentet gick inte att visa.", en: "The document could not be shown." },
  tom: { sv: "Dokumentet är tomt.", en: "The document is empty." },
};
