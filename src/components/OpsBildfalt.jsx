import { useEffect, useRef, useState } from "react";

import { cx } from "../lib/cx.js";
import { BILDTYPER, MAX_BILDBYTE } from "../lib/grupp.js";
import { arHeic, heicTillJpeg } from "../lib/heic.js";
import { FASTA_ORD, forvalda } from "../lib/ord.js";
import { Filknapp } from "./Filknapp.jsx";
import { BockIkon } from "./icons.jsx";
import { IKON_FOR } from "./ikonlexikon.js";
import { OpsBanner } from "./OpsBanner.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsEmpty } from "./OpsEmpty.jsx";
import { useFieldBinding } from "./OpsField.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsSpinner } from "./OpsSpinner.jsx";
import { OpsVantar } from "./OpsVantar.jsx";

const ORD_BILDFALT = {
  valj: { sv: "Välj ur Biblioteket", en: "Choose from the Library" },
  laddaUpp: { sv: "Ladda upp", en: "Upload" },
  laddarUpp: { sv: "Laddar upp", en: "Uploading" },
  byt: { sv: "Byt", en: "Change" },
  rubrik: { sv: "Välj bild", en: "Choose image" },
  rubrikFlera: { sv: "Välj bilder", en: "Choose images" },
  hamtar: { sv: "Hämtar bilderna.", en: "Loading the images." },
  lasfel: { sv: "Bilderna kunde inte hämtas.", en: "The images could not be loaded." },
  tomt: { sv: "Det finns inga bilder än.", en: "There are no images yet." },
  saknas: { sv: "Bilden finns inte kvar.", en: "The image is no longer there." },
  ejHamtad: { sv: "Bilden kunde inte hämtas.", en: "The image could not be loaded." },
  hogst: { sv: "Det får plats {n} bilder.", en: "There is room for {n} images." },
  forStor: { sv: "Bilden är för stor. Högst {n} MB.", en: "The image is too large. {n} MB at most." },
  felTyp: { sv: "Bilden går inte att använda. Välj JPEG, PNG, WebP eller GIF.", en: "The image cannot be used. Choose JPEG, PNG, WebP or GIF." },
  heicFel: { sv: "HEIC-bilden gick inte att läsa. Spara om den som JPEG, eller ta en skärmbild av den.", en: "The HEIC image could not be read. Save it again as JPEG, or take a screenshot of it." },
  sparfel: { sv: "Valet kunde inte sparas.", en: "The choice could not be saved." },
  flerfel: { sv: "Alla bilder kom inte med.", en: "Some images were not added." },
  uppladdningsfel: { sv: "Bilden kunde inte laddas upp.", en: "The image could not be uploaded." },
};

/**
 * @typedef {object} Bild En bild att välja. Listan är appens: ramverket hämtar inget och vet inget om lagringen.
 * @property {string} id
 * @property {string} namn Läses upp, och syns tills bilden hämtats.
 * @property {string | (() => string | null | Promise<string | null>)} bild Adressen, eller en funktion som hämtar den. Funktionen anropas först när rutan syns, och en gång per `id`.
 */

/**
 * Bildfältet (cllp/lifehub.app#1840): välj en bild ur Biblioteket eller ladda upp en. Tomt visar det de två vägarna, ifyllt bilden med Byt och Ta bort.
 *
 * ══ ⛔ HÄNDELSEN ═══════════════════════════════════════════════════════════
 *
 * CP 2026-12-28: "Var det inte meningen att det skulle gå via biblioteket?" Appen hade sex egna bildväljare och ramverket tre, med olika knapp och olika miniatyr, och bara en nådde Biblioteket.
 *
 * ⛔ FÄLTET SPARAR INGENTING. `onLaddaUpp(fil)` är appens uppladdning och svarar med posten; `onChange` får dess `id`. En uppladdad bild syns direkt, också innan appens lista har den.
 * ⛔ TYPEN OCH STORLEKEN PRÖVAS FÖRE UPPLADDNINGEN (`BILDTYPER`, aldrig SVG, och `MAX_BILDBYTE`). Skyddet är lagringsregeln; det här är beskedet.
 * ⛔ EN SAK I TAGET: medan en uppladdning eller ett löfte ur `onChange` pågår är fältet spärrat. Ett kast blir en `OpsBanner`, och det valda står kvar.
 *
 * @param {object} props
 * @param {string | Bild | readonly string[]} props.value Vald bilds `id` ("" för ingen), eller med `flera` de valda i ordning. En bild som inte finns i `bilder`, till exempel gruppens, ges som en `Bild`.
 * @param {(v: any, bild?: Bild) => unknown} props.onChange Nytt `id` och bilden, "" när den tas bort, eller med `flera` hela listan. Får svara med ett löfte.
 * @param {readonly Bild[]} [props.bilder] Bilderna att välja bland, i den ordning de ska stå. Utelämnad: ingen väg till Biblioteket.
 * @param {boolean} [props.laddar] `bilder` hämtas.
 * @param {string} [props.fel] Varför `bilder` inte gick att hämta.
 * @param {(fil: File) => Promise<Bild | null | undefined>} [props.onLaddaUpp] Utelämnad: ingen uppladdning. Flera filer kommer en i taget. Inget svar: inget väljs.
 * @param {number} [props.maxByte] Bilden ska vara mindre. Förval 2 MB, som gruppens bild; Bibliotekets tak är `MAX_BIBLIOTEKFIL`.
 * @param {boolean} [props.heic] Ta emot telefonens HEIC. Den blir en JPEG innan `onLaddaUpp` får den.
 * @param {boolean} [props.flera]
 * @param {number} [props.max] Högst så många med `flera`.
 * @param {boolean} [props.kravs] En bild måste finnas: ingen Ta bort. Inte med `flera`.
 * @param {boolean} [props.miniatyr] `false` när bilden redan syns bredvid.
 * @param {boolean} [props.disabled]
 * @param {string} [props.title] Bladets rubrik. Förval "Välj bild".
 * @param {{ laddaUpp?: string, byt?: string, taBort?: string, forStor?: string }} [props.labels]
 */
export function OpsBildfalt({ value, onChange, bilder, laddar = false, fel = "", onLaddaUpp, maxByte = MAX_BILDBYTE, heic = false, flera = false, max = Infinity, kravs = false, miniatyr = true, disabled = false, title, labels = {} }) {
  const sprak = useOpsSprak();
  const o = forvalda(ORD_BILDFALT, sprak);
  const fasta = forvalda(FASTA_ORD, sprak);
  const f = useFieldBinding();
  const [oppen, setOppen] = useState(false);
  const [uppladdade, setUppladdade] = useState(/** @type {Bild[]} */ ([]));
  // Det som pågår: en uppladdning, eller ett löfte ur `onChange` (då bildens `id`, eller "" för Ta bort).
  const [pagar, setPagar] = useState(/** @type {{ laddar: boolean, id: string } | null} */ (null));
  const [egnaFel, setEgnaFel] = useState(/** @type {string[]} */ ([]));
  const hamtade = useRef(/** @type {Map<string, Promise<string | null>>} */ (new Map()));
  // ⛔ SPÄRREN SITTER I EN `ref`: två tryck i samma tick ser båda ett tillstånd som inte ritats om.
  const spar = useRef(false);
  const monterad = useRef(true);
  useEffect(() => {
    monterad.current = true;
    return () => {
      monterad.current = false;
    };
  }, []);

  const egen = typeof value === "object" && !Array.isArray(value) ? /** @type {Bild} */ (value) : null;
  const valda = /** @type {readonly string[]} */ (Array.isArray(value) ? value : egen ? [egen.id] : value ? [value] : []);
  const lista = bilder ?? [];
  const alla = [...uppladdade.filter((u) => !lista.some((b) => b.id === u.id)), ...lista];
  // En uppladdning tar tid: det den lägger till läggs till i det som är valt när den är klar.
  const nu = useRef({ valda, onChange });
  nu.current = { valda, onChange };
  const hitta = (/** @type {string} */ id) => (egen?.id === id ? egen : alla.find((b) => b.id === id));
  const fullt = flera && valda.length >= max;
  const sparar = (/** @type {string} */ id) => pagar !== null && !pagar.laddar && pagar.id === id;
  const upptagen = disabled || pagar !== null;
  const hogst = o.hogst.replace("{n}", String(max));

  /** @param {{ laddar: boolean, id: string }} vad @param {() => unknown} arbete */
  const kor = async (vad, arbete) => {
    if (spar.current) return;
    spar.current = true;
    setPagar(vad);
    setEgnaFel([]);
    try {
      await arbete();
    } catch (e) {
      if (monterad.current) setEgnaFel([feltext(e, o.sparfel)]);
    } finally {
      spar.current = false;
      if (monterad.current) setPagar(null);
    }
  };

  /** @param {string | string[]} v @param {string} id Bilden det gäller. @param {Bild} [bild] */
  const andra = (v, id, bild) => {
    if (spar.current) return;
    setEgnaFel([]);
    const svar = onChange(v, bild);
    if (typeof (/** @type {any} */ (svar)?.then) === "function") void kor({ laddar: false, id }, () => svar);
  };

  const tryck = (/** @type {Bild} */ b) => {
    if (flera) return andra(valda.includes(b.id) ? valda.filter((x) => x !== b.id) : [...valda, b.id], b.id);
    setOppen(false);
    andra(b.id, b.id, b);
  };

  const laddaUpp = (/** @type {File[]} */ filer) =>
    kor({ laddar: true, id: "" }, async () => {
      const plats = flera ? max - valda.length : 1;
      /** @type {Bild[]} */
      const nya = [];
      /** @type {string[]} */
      const felen = [];
      for (const fil of filer.slice(0, plats)) {
        try {
          const post = await onLaddaUpp?.(await provadFil(fil, { maxByte, heic, o, forStor: labels.forStor }));
          if (post) nya.push(post);
        } catch (e) {
          const text = feltext(e, o.uppladdningsfel);
          felen.push(filer.length > 1 ? `${fil.name}: ${text}` : text);
        }
      }
      if (filer.length > plats) felen.push(hogst);
      if (monterad.current) setEgnaFel(felen);
      if (nya.length === 0) return;
      if (monterad.current) setUppladdade((u) => [...nya, ...u]);
      if (!flera && monterad.current) setOppen(false);
      await (flera ? nu.current.onChange([...nu.current.valda, ...nya.map((b) => b.id)]) : nu.current.onChange(nya[0].id, nya[0]));
    });

  const laddaUppKnapp = (/** @type {string} */ etikett) => (
    <Filknapp
      etikett={etikett}
      accept={[...BILDTYPER, ...(heic ? [".heic", ".heif"] : [])].join(",")}
      flera={flera}
      busy={Boolean(pagar?.laddar)}
      busyLabel={o.laddarUpp}
      disabled={upptagen}
      onFiler={laddaUpp}
    />
  );
  const taBortKnapp = (/** @type {string} */ id, /** @type {string} */ namn) => (
    <OpsButton variant="ghost" size={flera ? "sm" : "md"} ariaLabel={flera ? `${fasta.taBort} ${namn}` : undefined} disabled={upptagen} busy={sparar(flera ? id : "")} onClick={() => andra(flera ? valda.filter((x) => x !== id) : "", flera ? id : "")}>
      {labels.taBort ?? fasta.taBort}
    </OpsButton>
  );
  const ruta = (/** @type {string} */ id) => {
    const b = hitta(id);
    return <Miniatyr bild={b} alt={b?.namn ?? ""} text={b || laddar ? "" : fel ? o.ejHamtad : o.saknas} ejHamtad={o.ejHamtad} hamtade={hamtade.current} />;
  };
  const felrutan =
    egnaFel.length > 0 ? (
      <OpsBanner tone="danger" title={egnaFel.length === 1 ? egnaFel[0] : o.flerfel}>
        {egnaFel.length > 1 ? egnaFel.map((t, i) => <span key={i} className="block">{t}</span>) : null}
      </OpsBanner>
    ) : null;
  const medBild = valda.length > 0 && !flera;
  const laddaUppText = labels.laddaUpp ?? o.laddaUpp;

  return (
    <div id={f.id} role="group" aria-labelledby={f.etikettId} aria-describedby={f.describedBy} data-ops-bildfalt="" className="flex w-full min-w-0 flex-col gap-2">
      {flera && valda.length > 0 ? (
        <ol className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-4">
          {valda.map((id, i) => (
            <li key={id} className="flex min-w-0 flex-col items-start gap-1">
              <span className={cx(RUTA, "border-line")}>
                {ruta(id)}
                <Marke nr={i + 1} />
              </span>
              {taBortKnapp(id, hitta(id)?.namn ?? String(i + 1))}
            </li>
          ))}
        </ol>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {medBild && miniatyr ? <span className={cx(RUTA, "max-w-24 shrink-0 border-line")}>{ruta(valda[0])}</span> : null}
        {medBild && !bilder ? (onLaddaUpp ? laddaUppKnapp(labels.byt ?? o.byt) : null) : null}
        {bilder ? (
          <OpsButton disabled={upptagen} busy={medBild && (Boolean(pagar?.laddar) || sparar(valda[0]))} onClick={() => setOppen(true)}>
            {medBild ? (labels.byt ?? o.byt) : o.valj}
          </OpsButton>
        ) : null}
        {!medBild && !fullt && onLaddaUpp ? laddaUppKnapp(laddaUppText) : null}
        {medBild && !kravs ? taBortKnapp(valda[0], "") : null}
      </div>
      {oppen ? null : felrutan}
      {oppen ? (
        <OpsModal
          open
          onOpenChange={setOppen}
          title={title ?? (flera ? o.rubrikFlera : o.rubrik)}
          footer={
            flera ? (
              <OpsButton variant="primary" fullWidth onClick={() => setOppen(false)}>
                {fasta.klar}
              </OpsButton>
            ) : undefined
          }
        >
          <div className="flex flex-col gap-4">
            {alla.length > 0 && !fullt && onLaddaUpp ? <div>{laddaUppKnapp(laddaUppText)}</div> : null}
            {felrutan}
            {fel ? (
              <OpsBanner tone="danger" title={o.lasfel}>
                {fel}
              </OpsBanner>
            ) : null}
            {laddar && alla.length === 0 ? <OpsVantar text={o.hamtar} /> : null}
            {!laddar && !fel && alla.length === 0 ? <OpsEmpty icon={<IKON_FOR.slappBild />} title={o.tomt} action={onLaddaUpp ? laddaUppKnapp(laddaUppText) : undefined} /> : null}
            {fullt ? <p className="m-0 text-hjalp text-ink-muted">{hogst}</p> : null}
            {alla.length > 0 ? (
              <div role={flera ? "group" : "radiogroup"} aria-label={title ?? (flera ? o.rubrikFlera : o.rubrik)} className="grid grid-cols-3 gap-2 p-1 sm:grid-cols-4">
                {alla.map((b) => {
                  const nr = valda.indexOf(b.id) + 1;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role={flera ? "checkbox" : "radio"}
                      aria-checked={nr > 0}
                      aria-busy={sparar(b.id)}
                      aria-label={flera && nr ? `${b.namn}, ${nr}` : b.namn}
                      title={b.namn}
                      disabled={upptagen || (fullt && !nr)}
                      onClick={() => tryck(b)}
                      className={cx(RUTA, "cursor-pointer p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50", nr ? "border-accent ring-2 ring-accent" : "border-line")}
                    >
                      <Miniatyr bild={b} alt="" text="" ejHamtad={o.ejHamtad} hamtade={hamtade.current} />
                      {sparar(b.id) ? <Marke vantar /> : nr ? <Marke nr={flera ? nr : 0} /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </OpsModal>
      ) : null}
    </div>
  );
}

const RUTA = "relative block aspect-square w-full overflow-hidden rounded-base border bg-sunken";

/** Ordningen som en siffra, eller en bock för en ensam bild. Samma märke som i `OpsVemValjare`. En snurra medan valet sparas. @param {{ nr?: number, vantar?: boolean }} props */
function Marke({ nr = 0, vantar = false }) {
  return (
    <span aria-hidden="true" data-ordning={nr ? "" : undefined} className="absolute top-1 left-1 flex size-6 items-center justify-center rounded-full border border-accent bg-accent text-meta text-accent-contrast">
      {vantar ? <OpsSpinner size="sm" decorative /> : nr || <BockIkon size={14} />}
    </span>
  );
}

/**
 * Bilden i en ruta. Tills den hämtats står namnet där, och går den inte att hämta säger rutan det.
 *
 * ⛔ EN ADRESS SOM HÄMTAS HÄMTAS FÖRST NÄR RUTAN SYNS. Ett Bibliotek med hundratals bilder hade annars frågat lagringen hundratals gånger när bladet öppnades.
 *
 * @param {{ bild: Bild | undefined, alt: string, text: string, ejHamtad: string, hamtade: Map<string, Promise<string | null>> }} props
 */
function Miniatyr({ bild, alt, text, ejHamtad, hamtade }) {
  const plats = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const kalla = useRef(bild?.bild);
  kalla.current = bild?.bild;
  const hamtas = typeof bild?.bild === "function";
  const id = bild?.id ?? "";
  const [syns, setSyns] = useState(false);
  const [svar, setSvar] = useState(/** @type {{ id: string, adress: string | null }} */ ({ id: "", adress: null }));
  const [trasig, setTrasig] = useState("");

  useEffect(() => {
    if (!hamtas || syns || !plats.current) return undefined;
    if (typeof IntersectionObserver !== "function") {
      setSyns(true);
      return undefined;
    }
    const vakt = new IntersectionObserver((poster) => {
      if (poster.some((p) => p.isIntersecting)) setSyns(true);
    });
    vakt.observe(plats.current);
    return () => vakt.disconnect();
  }, [hamtas, syns]);

  useEffect(() => {
    if (!hamtas || !syns) return undefined;
    let levande = true;
    let lofte = hamtade.get(id);
    if (!lofte) {
      lofte = Promise.resolve().then(() => /** @type {() => string | null | Promise<string | null>} */ (kalla.current)());
      hamtade.set(id, lofte);
    }
    const klart = (/** @type {string | null} */ adress) => {
      // Ett nej minns vi inte: nästa gång rutan ritas prövas det igen.
      if (!adress) hamtade.delete(id);
      if (levande) setSvar({ id, adress });
    };
    lofte.then(klart, () => klart(null));
    return () => {
      levande = false;
    };
  }, [hamtas, syns, id, hamtade]);

  const adress = hamtas ? (svar.id === id ? svar.adress : null) : /** @type {string | undefined} */ (bild?.bild);
  const nej = Boolean(bild) && (adress ? trasig === adress : !hamtas || svar.id === id);
  return (
    <span ref={plats} className="block size-full">
      {adress && !nej ? (
        <img src={adress} alt={alt} loading="lazy" onError={() => setTrasig(adress)} className="size-full object-cover" />
      ) : (
        <span className="line-clamp-4 p-1.5 text-left text-hjalp wrap-anywhere text-ink-muted">{text || (nej ? ejHamtad : (bild?.namn ?? ""))}</span>
      )}
    </span>
  );
}

/** @param {unknown} e @param {string} annars */
const feltext = (e, annars) => (e instanceof Error && e.message ? e.message : typeof e === "string" && e ? e : annars);

/**
 * Filen som appen får: av rätt typ och under taket. Kastar med ett besked som går att agera på.
 * @param {File} fil
 * @param {{ maxByte: number, heic: boolean, o: Record<keyof typeof ORD_BILDFALT, string>, forStor?: string }} val
 * @returns {Promise<File>}
 */
async function provadFil(fil, { maxByte, heic, o, forStor }) {
  let ut = fil;
  if (heic && arHeic(fil)) {
    const jpeg = await heicTillJpeg(fil);
    if (!jpeg) throw new Error(o.heicFel);
    ut = new File([jpeg], `${fil.name.replace(/\.[^.]+$/, "") || "bild"}.jpg`, { type: "image/jpeg" });
  }
  if (!BILDTYPER.includes(ut.type)) throw new Error(o.felTyp);
  if (ut.size >= maxByte) throw new Error(forStor ?? o.forStor.replace("{n}", String(Math.floor(maxByte / 1024 / 1024))));
  return ut;
}
