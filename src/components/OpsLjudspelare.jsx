import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { avkodaToppar, kodaToppar, toppListaGiltig } from "../lib/bibliotek.js";
import {
  HOPP_SEKUNDER,
  PILHOPP_SEKUNDER,
  STOLPAR,
  andel,
  baraEnSpelar,
  formateraTid,
  hastighetText,
  sparadHastighet,
  sparaHastighet,
  hoppa,
  langdArKand,
  lasLangdMedSok,
  lasStolpar,
  metaForAdress,
  nastaHastighet,
  plattaStolpar,
  registreraSpelare,
  registreraStyrning,
  startFelText,
  tidUrAndel,
} from "../lib/ljudspelare.js";
import { cx } from "../lib/cx.js";
import { HoppaBakatIkon, HoppaFramatIkon, PausaIkon, SpelaIkon } from "./icons.jsx";
import { OpsSpinner } from "./OpsSpinner.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { forvalda, ordet } from "../lib/ord.js";

const FEL_INGEN_ADRESS = "ingen-adress";
const FEL_HAMTNING = "hamtningsfel";

/** Spelarens ord (cllp/lifehub.app#1769). `{namn}` är ljudets namn, `{tid}` och `{langd}` klockslag. */
const ORD_OPSLJUDSPELARE = {
  ingenAdress: { sv: "Filen har ingen adress.", en: "The file has no address." },
  hamtningsfel: { sv: "Adressen gick inte att hämta.", en: "The address could not be fetched." },
  hamtarLjudet: { sv: "Hämtar ljudet.", en: "Loading the audio." },
  natverket: { sv: "Nätverket avbröt ljudet.", en: "The network interrupted the audio." },
  avkoda: { sv: "Ljudet gick inte att avkoda.", en: "The audio could not be decoded." },
  formatet: { sv: "Ljudformatet stöds inte.", en: "The audio format is not supported." },
  spelaFel: { sv: "Ljudet gick inte att spela.", en: "The audio could not be played." },
  spolaFel: { sv: "Ljudet gick inte att spola i.", en: "The audio could not be scrubbed." },
  hamtar: { sv: "Hämtar ljudet", en: "Loading the audio" },
  pausa: { sv: "Pausa", en: "Pause" },
  spela: { sv: "Spela", en: "Play" },
  spolaI: { sv: "Spola i {namn}", en: "Scrub {namn}" },
  spolaILjudet: { sv: "Spola i ljudet", en: "Scrub the audio" },
  laddaNed: { sv: "Ladda ned", en: "Download" },
  laddaNedNamn: { sv: "Ladda ned {namn}", en: "Download {namn}" },
  laddaNedLjudet: { sv: "Ladda ned ljudet", en: "Download the audio" },
  tidAv: { sv: "{tid} av {langd}", en: "{tid} of {langd}" },
  langdOkand: { sv: "Längden är inte känd", en: "The length is not known" },
  langdOkandKort: { sv: "längd okänd", en: "length unknown" },
  bakat: { sv: "10 sekunder bakåt", en: "10 seconds back" },
  framat: { sv: "10 sekunder framåt", en: "10 seconds forward" },
  hastighet: { sv: "Uppspelningshastighet", en: "Playback speed" },
  oppna: { sv: "Öppna", en: "Open" },
};

/**
 * En ljudspelare för allt ljud: Bibliotekets inspelningar, chattens bilagor och en fil appen redan har en adress till.
 *
 * ⛔ FÖREBILDEN ÄR SESSIONSTUDIOS SPELARE, MÄTT I KÄLLAN (read-only, cllp/sessions-platform):
 * `InlineAudioPlayer.jsx` och bibliotekets listrad. Listan är kompakt: rubrik,
 * datum och längd, spela, våg och menyn. Hopp, hastighet och nedladdning hör
 * hemma i detaljen. Vågen med riktiga toppar är med för att CP bad om den.
 *
 * ⛔ SPOLNINGEN ÄR ETT NATIVT `input type=range` OVANPÅ VÅGEN. Ett eget
 * `role="slider"` som räknar pekaren själv är det som går sönder på en telefon.
 *
 * ⛔ EN I TAGET. Varje rad har sitt eget `<audio>` så längden kan läsas utan
 * att man trycker. När en startar pausas de andra.
 *
 * ⛔ LÄNGD. `duration` från metadata. På iOS och för webm/mp4 från MediaRecorder
 * är den ofta Infinity: då söker spelaren till ett stort värde och läser igen,
 * och avkodning med AudioContext är reserven som också ger topparna.
 * `durationMs` och `peaks` på posten ritas direkt, utan att filen spelas.
 *
 * @param {object} props
 * @param {string} [props.src]
 * @param {string} [props.sokvag]
 * @param {(sokvag: string) => Promise<string>} [props.hamtaAdress]
 * @param {string} [props.namn]
 * @param {boolean} [props.visaNamn] Rita namnet ovanför i det fulla läget. I kompakt läge är namnet alltid radens rubrik.
 * @param {boolean} [props.kompakt] Listans rad: spela, rubrik, meta, våg. Inte hopp, hastighet eller nedladdning.
 * @param {boolean} [props.liten] (0.102.0) Bara spela och pausa, en rund knapp på 44 px. Bibliotekets kort efter SessionStudio, där
 *   rubriken, taggarna och längden står i kortet och spelknappen står där ikonen står på de andra korten (lifehub.app#163).
 * @param {(fel: string) => void} [props.onFel] (0.102.0) Felet i läget `liten`, så att anroparen kan visa det där det får plats. Tom
 *   sträng när felet är borta. Läget `liten` har ingen egen yta för text, och ett fel som bara skärmläsaren hör är tyst för den som ser
 *   skärmen (granskningen av PR 366, BÖR 6).
 * @param {string} [props.meta] Datum och längd under rubriken, i kompakt läge.
 * @param {number} [props.durationMs] Sparad längd. Visas innan elementet hunnit läsa filen.
 * @param {string} [props.peaks] Sparad våg, som den ligger på posten: `LJUD_STOLPAR` tecken, ett per stolpe (`kodaToppar`). Allt annat, till exempel en gammal lista av tal, räknas som att ingen våg är sparad, och spelaren räknar fram den ur ljudet.
 * @param {() => void} [props.onOppna] Rubriken i kompakt läge öppnar detaljen.
 * @param {(meta: { durationMs?: number, peaks?: string }) => void} [props.onMeta] När längd eller toppar räknats fram. `peaks` är vågen som den sparas (`kodaToppar`), samma form som `props.peaks`.
 * @param {string} [props.styrId] Kopplar ⋯-menyn till den här spelaren.
 * @param {boolean} [props.utanNedladdning] (0.119.0, lifehub.app#356) Ritar inte "Ladda ned". Den publika delningen med
 *   nedladdning av. ⛔ Det döljer knappen, det hindrar inte den som verkligen vill spara filen: adressen går att läsa ur sidan, och det står i beslutet.
 * @param {() => void} [props.onSlut] (0.133.0) Anropas när ljudet spelat klart (`ended`). Den delade listan (`OpsDelad`) startar nästa låt här.
 * @param {(spelar: boolean) => void} [props.onSpelstatus] (0.133.0) Anropas med `true` när uppspelningen startar och `false` när den pausas. Inte vid ett slut: då anropas `onSlut`.
 * @param {number} [props.startnummer] (0.133.0) Ett tal som appen räknar upp för att säga "starta nu" på den adress som redan är vald: ett tryck på raden i en spellista som redan står på den låten. Höjs det startar uppspelningen; det första värdet startar ingenting.
 * @param {boolean} [props.autoSpela] (0.133.0) Startar uppspelningen av sig själv varje gång adressen BYTS (inte vid första ritningen), för en spellista som går vidare till nästa låt.
 *   ⛔ Samma `<audio>`-element får en ny `src` och behålls, eftersom iOS tillåter ett skript att starta ett element som en människa redan startat men inte ett nytt. En app som
 *   ritar en ny spelare per låt får en spellista som stannar efter första låten på en telefon.
 */
export function OpsLjudspelare(props) {
  const sprak = useOpsSprak();
  const o = forvalda(ORD_OPSLJUDSPELARE, sprak);
  // Nyckeln sparas, inte texten, så att beskedet följer ett byte av språk.
  const text_ = (/** @type {string} */ v) => (v === FEL_INGEN_ADRESS ? o.ingenAdress : v === FEL_HAMTNING ? o.hamtningsfel : v);
  const tillatna = ["src", "sokvag", "hamtaAdress", "namn", "visaNamn", "kompakt", "liten", "meta", "durationMs", "peaks", "onOppna", "onMeta", "onFel", "styrId", "utanNedladdning", "onSlut", "onSpelstatus", "autoSpela", "startnummer"];
  const okanda = Object.keys(props).filter((k) => !tillatna.includes(k));
  if (okanda.length > 0) {
    throw new Error(`OpsLjudspelare: okända props ${okanda.join(", ")}. Tillåtna: ${tillatna.join(", ")}.`);
  }
  const { src = "", sokvag = "", hamtaAdress, namn = "", visaNamn = true, kompakt = false, liten = false, meta = "", durationMs, peaks, onOppna, onMeta, onFel, styrId = "", utanNedladdning = false, onSlut, onSpelstatus, autoSpela = false, startnummer = 0 } = props;
  if (hamtaAdress !== undefined && typeof hamtaAdress !== "function") {
    throw new Error("OpsLjudspelare: hamtaAdress ska vara en funktion (sokvag) => adress. Det är lagringens adress, alltså getDownloadURL.");
  }
  if (namn !== undefined && typeof namn !== "string") {
    throw new Error("OpsLjudspelare: namn ska vara en sträng.");
  }
  if (meta !== undefined && typeof meta !== "string") {
    throw new Error("OpsLjudspelare: meta ska vara en sträng.");
  }
  if (onOppna !== undefined && typeof onOppna !== "function") {
    throw new Error("OpsLjudspelare: onOppna ska vara en funktion.");
  }
  if (onMeta !== undefined && typeof onMeta !== "function") {
    throw new Error("OpsLjudspelare: onMeta ska vara en funktion.");
  }
  if (onSlut !== undefined && typeof onSlut !== "function") {
    throw new Error("OpsLjudspelare: onSlut ska vara en funktion.");
  }
  if (onSpelstatus !== undefined && typeof onSpelstatus !== "function") {
    throw new Error("OpsLjudspelare: onSpelstatus ska vara en funktion.");
  }
  if (styrId !== undefined && typeof styrId !== "string") {
    throw new Error("OpsLjudspelare: styrId ska vara en sträng.");
  }
  if (durationMs !== undefined && durationMs !== null && typeof durationMs !== "number") {
    throw new Error("OpsLjudspelare: durationMs ska vara ett tal, millisekunder.");
  }
  // ⛔ `peaks` KASTAR INTE PÅ FEL FORM, till skillnad från propsen ovan. De är anropets val och ett fel där är ett fel i anropet.
  // Vågen är DATA ur en post, och en post som bär något annat än strängen (en gammal lista, ett skadat fält) ska rita en våg som
  // räknas om, inte en vy som kastar (https://github.com/cllp/ops-framework/issues/349).
  const [adress, setAdress] = useState(typeof src === "string" ? src : "");
  const [hamtar, setHamtar] = useState(false);
  const [adressFel, setAdressFel] = useState("");
  const hamtaRef = useRef(hamtaAdress);
  hamtaRef.current = hamtaAdress;

  useEffect(() => {
    const fardig = typeof src === "string" ? src.trim() : "";
    if (fardig) {
      setAdress(fardig);
      setHamtar(false);
      setAdressFel("");
      return undefined;
    }
    const vag = typeof sokvag === "string" ? sokvag.trim() : "";
    const hamta = hamtaRef.current;
    if (!vag || typeof hamta !== "function") {
      setAdress("");
      setHamtar(false);
      setAdressFel(FEL_INGEN_ADRESS);
      return undefined;
    }
    let kvar = true;
    setHamtar(true);
    setAdress("");
    setAdressFel("");
    let svar;
    try {
      svar = hamta(vag);
    } catch (e) {
      setAdress("");
      setAdressFel(e instanceof Error && e.message ? e.message : FEL_HAMTNING);
      setHamtar(false);
      return () => {
        kvar = false;
      };
    }
    Promise.resolve(svar)
      .then((url) => {
        if (!kvar) return;
        const text = typeof url === "string" ? url.trim() : "";
        if (!text) {
          setAdressFel(FEL_INGEN_ADRESS);
          setHamtar(false);
          return;
        }
        setAdress(text);
        setHamtar(false);
      })
      .catch((e) => {
        if (!kvar) return;
        setAdress("");
        setAdressFel(e instanceof Error && e.message ? e.message : FEL_HAMTNING);
        setHamtar(false);
      });
    return () => {
      kvar = false;
    };
  }, [src, sokvag]);

  const sparadMs = Number.isInteger(durationMs) && /** @type {number} */ (durationMs) > 0 ? /** @type {number} */ (durationMs) : 0;
  // Memoerad på strängen: ritlistan är en ny array vid varje avkodning, och effekten nedan startar om när den byter identitet.
  const sparadeToppar = useMemo(() => avkodaToppar(peaks), [peaks]);

  if (hamtar) {
    return (
      <div data-ljudspelare="hamtar" className="flex min-h-11 w-full min-w-0 items-center gap-2 text-meta text-ink-secondary">
        <OpsVantar storlek="sm" text={o.hamtarLjudet} />
      </div>
    );
  }
  if (!adress) {
    return (
      <p role="alert" data-ljudspelare="saknas" className="m-0 text-meta text-danger">
        {adressFel ? text_(adressFel) : o.ingenAdress}
      </p>
    );
  }
  return (
    <Spelare
      adress={adress}
      namn={typeof namn === "string" ? namn : ""}
      visaNamn={visaNamn !== false}
      kompakt={kompakt === true}
      liten={liten === true}
      meta={typeof meta === "string" ? meta : ""}
      durationMs={sparadMs}
      peaks={sparadeToppar}
      onOppna={typeof onOppna === "function" ? onOppna : null}
      onMeta={typeof onMeta === "function" ? onMeta : null}
      onFel={typeof onFel === "function" ? onFel : null}
      styrId={typeof styrId === "string" ? styrId : ""}
      utanNedladdning={utanNedladdning === true}
      onSlut={typeof onSlut === "function" ? onSlut : null}
      onSpelstatus={typeof onSpelstatus === "function" ? onSpelstatus : null}
      autoSpela={autoSpela === true}
      startnummer={Number.isFinite(startnummer) ? startnummer : 0}
    />
  );
}

/**
 * @param {HTMLMediaElement | null} el
 * @param {string} sprak
 */
function mediaFel(el, sprak) {
  const kod = el && el.error ? el.error.code : 0;
  const nyckel = kod === 2 ? "natverket" : kod === 3 ? "avkoda" : kod === 4 ? "formatet" : "spelaFel";
  return ordet(ORD_OPSLJUDSPELARE, nyckel, sprak);
}


/**
 * @param {{ adress: string, namn: string, visaNamn: boolean, kompakt: boolean, liten: boolean, meta: string, durationMs: number, peaks: number[] | null, onOppna: (() => void) | null, onMeta: ((meta: { durationMs?: number, peaks?: string }) => void) | null, onFel: ((fel: string) => void) | null, styrId: string, utanNedladdning: boolean, onSlut: (() => void) | null, onSpelstatus: ((spelar: boolean) => void) | null, autoSpela: boolean, startnummer: number }} props
 */
function Spelare({ adress, namn, visaNamn, kompakt, liten, meta, durationMs, peaks, onOppna, onMeta, onFel, styrId, utanNedladdning, onSlut, onSpelstatus, autoSpela, startnummer }) {
  const sprakApp = useOpsSprak();
  const o = forvalda(ORD_OPSLJUDSPELARE, sprakApp);
  // Lyssnarna på ljudet lever i effekter: de läser språket genom en ref.
  const sprakRef = useRef(sprakApp);
  sprakRef.current = sprakApp;
  const ljud = useRef(/** @type {HTMLAudioElement | null} */ (null));
  const begart = useRef(false);
  const drar = useRef(false);
  const sokerLangd = useRef(false);
  const soktLangd = useRef(false);
  const handtag = useRef(/** @type {{ pausa: () => void }} */ ({ pausa: () => {} }));
  const [spelar, setSpelar] = useState(false);
  const [laddar, setLaddar] = useState(false);
  const [tid, setTid] = useState(0);
  const [langd, setLangd] = useState(durationMs > 0 ? durationMs / 1000 : 0);
  const [hastighet, setHastighet] = useState(sparadHastighet);
  const [fel, setFel] = useState("");
  const felMottagare = useRef(onFel);
  felMottagare.current = onFel;
  // Spellistan (0.133.0): lyssnarna lever i en effekt som bara körs när adressen byts, så de läser sin mottagare genom en ref och inte ur ett stängt värde.
  const slutRef = useRef(onSlut);
  slutRef.current = onSlut;
  const statusRef = useRef(onSpelstatus);
  statusRef.current = onSpelstatus;
  const autoRef = useRef(autoSpela);
  autoRef.current = autoSpela;
  const startaRef = useRef(() => {});
  const ritadFore = useRef(false);
  const sistaStartnummer = useRef(startnummer);
  useEffect(() => {
    felMottagare.current?.(fel);
  }, [fel]);
  const [stolpar, setStolpar] = useState(() => peaks ?? lasStolpar(adress) ?? plattaStolpar());
  const [vag, setVag] = useState(peaks || lasStolpar(adress) ? "toppar" : "vantar");
  const onMetaRef = useRef(onMeta);
  onMetaRef.current = onMeta;
  const durationRef = useRef(durationMs);
  const peaksRef = useRef(peaks);
  durationRef.current = durationMs;
  peaksRef.current = peaks;
  const skickat = useRef({ durationMs: durationMs > 0 ? durationMs : 0, peaks: Boolean(peaks) });
  const apiRef = useRef({
    hoppa: (/** @type {number} */ _d) => {},
    bytHastighet: () => {},
    laddaNed: () => {},
  });
  // ⛔ GAMLA POSTER UTAN durationMs. meta-propen kan bara ha datumet tills
  // spelaren räknat längden. Visa den uträknade längden då, så listan inte
  // bara döljer den (CP 2026-10-10, granskning av 0.92.4).
  const metaMedLangd = (() => {
    if (!langdArKand(langd)) return meta || "";
    const tidText = formateraTid(langd);
    if (meta && /\d+:\d{2}\b/.test(meta)) return meta;
    if (meta) return `${meta} · ${tidText}`;
    return tidText;
  })();

  const rapportera = (/** @type {number} */ sek, /** @type {number[] | null} */ toppar) => {
    /** @type {{ durationMs?: number, peaks?: string }} */
    const ut = {};
    const ms = langdArKand(sek) ? Math.round(sek * 1000) : 0;
    if (ms && ms !== skickat.current.durationMs) {
      skickat.current.durationMs = ms;
      ut.durationMs = ms;
    }
    if (toppar && toppListaGiltig(toppar) && !skickat.current.peaks) {
      skickat.current.peaks = true;
      // Ut går vågen som den sparas (en sträng), inte som den ritas.
      ut.peaks = kodaToppar(toppar);
    }
    if (ut.durationMs || ut.peaks) onMetaRef.current?.(ut);
  };

  useEffect(() => {
    handtag.current.pausa = () => {
      try {
        ljud.current?.pause();
      } catch {
        /* avmontering och en annan rads start ska inte bli ett fel om elementet inte kan pausas */
      }
    };
    return registreraSpelare(handtag.current);
  }, []);

  useEffect(() => {
    if (!styrId) return undefined;
    return registreraStyrning(styrId, {
      hoppa: (delta) => apiRef.current.hoppa(delta),
      bytHastighet: () => apiRef.current.bytHastighet(),
      laddaNed: () => apiRef.current.laddaNed(),
    });
  }, [styrId]);

  // ⛔ LYSSNARNA KOPPLAS I COMMIT, INTE EFTERÅT (0.218.1, cllp/ops-framework#579, mätt i cllp/lifehub.app#772). Som `useEffect` kördes
  // effekten i en senare uppgift än den som satte `<audio>` i DOM när adressen kom efter ett löfte (`hamtaAdress`, en delad lista).
  // Ett tryck i glappet startade uppspelningen, sedan körde React den väntande effekten, och den satte `begart` till falskt igen: ett
  // fel från filen räknades inte som begärt, och `onFel` (en ny adress för en som gått ut) kom aldrig. Ett fel före effekten nådde
  // ingen lyssnare alls. Som layouteffekt finns inget glapp: lyssnarna sitter innan något kan tryckas eller skicka en händelse.
  // Inget här ska vara passivt: att koppla och ta bort lyssnare är billigt, `lasOm` söker asynkront (`lasLangdMedSok`), och
  // nollställningen av tid och läge ritas före målningen i stället för en bild senare. Spelaren ritas aldrig på servern.
  useLayoutEffect(() => {
    const el = ljud.current;
    if (!el) return undefined;
    begart.current = false;
    soktLangd.current = false;
    sokerLangd.current = false;
    const startMs = durationRef.current;
    skickat.current = { durationMs: startMs > 0 ? startMs : 0, peaks: Boolean(peaksRef.current) };
    setTid(0);
    setLangd(startMs > 0 ? startMs / 1000 : 0);
    setSpelar(false);
    setLaddar(false);
    setFel("");
    el.playbackRate = hastighet;
    if (langdArKand(el.duration)) setLangd(el.duration);

    let avbruten = false;
    const vidTid = () => {
      if (drar.current || sokerLangd.current) return;
      setTid(el.currentTime || 0);
    };
    const lasOm = () => {
      if (soktLangd.current || avbruten) return;
      if (langdArKand(el.duration)) {
        setLangd(el.duration);
        rapportera(el.duration, null);
        return;
      }
      // ⛔ Längden är redan känd ur posten (`durationMs`), så sökhacket behövs inte (0.93.0). Det flyttar
      // `currentTime` till 1e101 och tystar `timeupdate` medan det pågår: skrubbning och förlopp stod
      // still på en rad vars längd vi redan kunde.
      if (durationRef.current > 0) return;
      soktLangd.current = true;
      sokerLangd.current = true;
      lasLangdMedSok(el).then((sek) => {
        sokerLangd.current = false;
        if (avbruten) return;
        if (!begart.current) {
          try {
            el.currentTime = 0;
          } catch {
            /* tiden går inte att nollställa förrän elementet är redo, och då står 0 kvar */
          }
          setTid(0);
        }
        if (langdArKand(sek)) {
          setLangd(sek);
          rapportera(sek, null);
        }
      });
    };
    const vidSpel = () => {
      setSpelar(true);
      setLaddar(false);
      setFel("");
      statusRef.current?.(true);
    };
    const vidPaus = () => {
      setSpelar(false);
      setLaddar(false);
      // Ett ljud som tar slut pausas också (Chromium skickar `pause` före `ended`), och det är inget val av lyssnaren: slutet har sitt eget anrop.
      if (!el.ended) statusRef.current?.(false);
    };
    const vidSlut = () => {
      setSpelar(false);
      setLaddar(false);
      setTid(0);
      try {
        el.currentTime = 0;
      } catch {
        /* en del webbläsare nekar tiden när elementet redan städat */
      }
      slutRef.current?.();
    };
    const vidVantar = () => {
      if (begart.current) setLaddar(true);
    };
    const vidFel = () => {
      setLaddar(false);
      setSpelar(false);
      if (begart.current) setFel(mediaFel(el, sprakRef.current));
    };
    el.addEventListener("timeupdate", vidTid);
    el.addEventListener("durationchange", lasOm);
    el.addEventListener("loadedmetadata", lasOm);
    el.addEventListener("play", vidSpel);
    el.addEventListener("playing", vidSpel);
    el.addEventListener("pause", vidPaus);
    el.addEventListener("ended", vidSlut);
    el.addEventListener("waiting", vidVantar);
    el.addEventListener("error", vidFel);
    if (el.readyState >= 1) lasOm();
    // ⛔ SPELLISTAN (0.133.0): en NY adress efter den första ritningen startar av sig själv när `autoSpela` är sann. Den första ritningen gör det aldrig: en sida får inte börja spela när den öppnas.
    if (ritadFore.current && autoRef.current) startaRef.current();
    ritadFore.current = true;
    return () => {
      avbruten = true;
      try {
        el.pause();
      } catch {
        /* samma som handtagets paus: städningen ska nå fram till att lyssnarna tas bort */
      }
      el.removeEventListener("timeupdate", vidTid);
      el.removeEventListener("durationchange", lasOm);
      el.removeEventListener("loadedmetadata", lasOm);
      el.removeEventListener("play", vidSpel);
      el.removeEventListener("playing", vidSpel);
      el.removeEventListener("pause", vidPaus);
      el.removeEventListener("ended", vidSlut);
      el.removeEventListener("waiting", vidVantar);
      el.removeEventListener("error", vidFel);
    };
  }, [adress]);

  useEffect(() => {
    if (durationMs > 0) setLangd((nu) => (nu > 0 ? nu : durationMs / 1000));
  }, [durationMs]);

  useEffect(() => {
    if (peaks) {
      setStolpar(peaks);
      setVag("toppar");
      return undefined;
    }
    const cachad = lasStolpar(adress);
    if (cachad && toppListaGiltig(cachad)) {
      setStolpar(cachad);
      setVag("toppar");
      rapportera(0, cachad);
      return undefined;
    }
    setStolpar(plattaStolpar());
    setVag("vantar");
    const ac = new AbortController();
    metaForAdress(adress, ac.signal).then(
      (svar) => {
        if (ac.signal.aborted || !svar) return;
        setStolpar(svar.peaks);
        setVag("toppar");
        if (svar.durationMs > 0) setLangd(svar.durationMs / 1000);
        rapportera(svar.durationMs / 1000, svar.peaks);
      },
      () => {
        /* avbruten läsning, eller en våg som inte gick att räkna: den platta står kvar */
      },
    );
    return () => ac.abort();
  }, [adress, peaks]);

  useEffect(() => {
    if (!spelar) return undefined;
    let slappt = false;
    /** @type {{ release: () => Promise<void> } | null} */
    let las = null;
    const be = async () => {
      try {
        if (slappt || !("wakeLock" in navigator)) return;
        las = await navigator.wakeLock.request("screen");
      } catch {
        /* skärmlåset är en hjälp, inte ett krav för att ljudet ska höras */
      }
    };
    be();
    const vidSyn = () => {
      if (document.visibilityState === "visible") be();
    };
    document.addEventListener("visibilitychange", vidSyn);
    return () => {
      slappt = true;
      document.removeEventListener("visibilitychange", vidSyn);
      las?.release().catch(() => {});
    };
  }, [spelar]);

  const etikett = namn.trim();
  const spelNamn = laddar ? o.hamtar : spelar ? o.pausa : o.spela;
  const knappNamn = etikett ? `${spelNamn} ${etikett}` : spelNamn;
  const kvot = andel(tid, langd);
  const visade = stolpar.length > 0 ? stolpar : plattaStolpar(STOLPAR);
  const procent = Math.round(kvot * 100);

  const spelaEllerPausa = () => {
    const el = ljud.current;
    if (!el) return;
    if (spelar) {
      el.pause();
      return;
    }
    starta();
  };

  /** Startar uppspelningen. Den som trycker på spela, och spellistan när den går vidare. */
  const starta = () => {
    const el = ljud.current;
    if (!el) return;
    baraEnSpelar(handtag.current);
    begart.current = true;
    setFel("");
    setLaddar(true);
    el.playbackRate = hastighet;
    const svar = el.play();
    if (svar && typeof svar.then === "function") {
      svar.catch((e) => {
        const text = startFelText(e, sprakRef.current);
        setLaddar(false);
        setSpelar(false);
        if (text) setFel(text);
      });
    }
  };

  startaRef.current = starta;
  // Ett högre startnummer är ett "starta nu" på den adress som redan är vald. Det första värdet och ett lägre startar ingenting.
  useEffect(() => {
    if (startnummer > sistaStartnummer.current && !spelar) startaRef.current();
    sistaStartnummer.current = startnummer;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bara ett nytt nummer startar
  }, [startnummer]);

  const sok = (/** @type {number} */ kvotVarde) => {
    const el = ljud.current;
    if (!el || !langd) return;
    const t = tidUrAndel(kvotVarde, langd);
    try {
      el.currentTime = t;
    } catch {
      setFel(ordet(ORD_OPSLJUDSPELARE, "spolaFel", sprakRef.current));
      return;
    }
    setTid(t);
  };

  const hoppaOm = (/** @type {number} */ delta) => {
    if (!langd) return;
    sok(andel(hoppa(tid, langd, delta), langd));
  };

  const bytHastighet = () => {
    const nasta = nastaHastighet(hastighet);
    setHastighet(nasta);
    sparaHastighet(nasta);
    if (ljud.current) ljud.current.playbackRate = nasta;
  };

  const laddaNed = () => {
    const a = document.createElement("a");
    a.href = adress;
    a.download = etikett || "ljud";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  apiRef.current.hoppa = hoppaOm;
  apiRef.current.bytHastighet = bytHastighet;
  apiRef.current.laddaNed = laddaNed;

  const spolNamn = etikett ? o.spolaI.replace("{namn}", etikett) : o.spolaILjudet;
  const nedNamn = etikett ? o.laddaNedNamn.replace("{namn}", etikett) : o.laddaNedLjudet;
  const biKlass =
    "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-md px-2 text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40";

  const vagNod = (
    <div className="relative min-h-11 min-w-0 flex-1 rounded-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
      <div
        aria-hidden="true"
        data-ljud-skena=""
        data-ljud-vag={vag}
        className="pointer-events-none absolute inset-0 flex items-center gap-px px-0.5"
      >
        {visade.map((hojd, i) => {
          const spelad = langd > 0 && (i + 0.5) / visade.length <= kvot;
          const h = Math.max(8, Math.round((hojd || 0) * 100));
          return (
            <span
              key={i}
              data-ljud-stolpe={spelad ? "spelad" : "kvar"}
              data-ljud-hojd={h}
              className={cx("min-w-0 flex-1 rounded-sm", spelad ? "bg-accent" : "bg-line")}
              style={{ height: `${h}%` }}
            />
          );
        })}
      </div>
      <div
        aria-hidden="true"
        data-ljud-framsteg=""
        className="pointer-events-none absolute inset-y-1 left-0 bg-accent/25"
        style={{ width: `${procent}%` }}
      />
      <input
        type="range"
        min={0}
        max={1000}
        // ⛔ step=1, alltid (0.93.0). Förut 5 sekunder i tusendelar av längden: för ett ljud kortare än fem sekunder
        // blev steget över 1000, alltså större än hela skalan, och reglaget kunde bara stå på 0 eller 1000.
        step={1}
        value={langd > 0 ? Math.round(kvot * 1000) : 0}
        disabled={!langd}
        aria-label={spolNamn}
        aria-valuetext={langd > 0 ? o.tidAv.replace("{tid}", formateraTid(tid)).replace("{langd}", formateraTid(langd)) : o.langdOkand}
        onPointerDown={() => {
          drar.current = true;
        }}
        onPointerUp={() => {
          drar.current = false;
        }}
        onPointerCancel={() => {
          drar.current = false;
        }}
        onChange={(e) => sok(Number(e.target.value) / 1000)}
        // ⛔ PILARNA SKÖTS HÄR (0.93.0). Med `step=1` flyttar en pil en tusendel: 0,6 s på tio minuter, alltså oanvändbart.
        // Vänster och höger (och ned och upp) flyttar 5 s, Home och End går till början och slutet.
        onKeyDown={(e) => {
          if (!langd) return;
          const fram = e.key === "ArrowRight" || e.key === "ArrowUp";
          const bak = e.key === "ArrowLeft" || e.key === "ArrowDown";
          if (fram || bak) {
            e.preventDefault();
            sok(andel(hoppa(tid, langd, fram ? PILHOPP_SEKUNDER : -PILHOPP_SEKUNDER), langd));
          } else if (e.key === "Home" || e.key === "End") {
            e.preventDefault();
            sok(e.key === "Home" ? 0 : 1);
          }
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
    </div>
  );

  const spelKnapp = (
    <button
      type="button"
      aria-label={knappNamn}
      aria-busy={laddar || undefined}
      disabled={laddar}
      onClick={spelaEllerPausa}
      className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent text-accent-contrast hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
    >
      {laddar ? <OpsSpinner size="sm" decorative /> : spelar ? <PausaIkon size={18} /> : <SpelaIkon size={18} />}
    </button>
  );

  // Startad: spelar nu, eller har spelat en bit. Läses ur tillståndet som redan finns, inget eget fält.
  const startad = spelar || tid > 0;

  if (liten) {
    return (
      <span data-ljudspelare="liten" className="inline-flex flex-col">
        <audio ref={ljud} src={adress} preload="metadata" playsInline className="sr-only" />
        <button
          type="button"
          aria-label={knappNamn}
          aria-busy={laddar || undefined}
          disabled={laddar}
          onClick={spelaEllerPausa}
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent-subtle text-typ-ljud hover:bg-accent-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
        >
          {laddar ? <OpsSpinner size="sm" decorative /> : spelar ? <PausaIkon size={16} /> : <SpelaIkon size={16} />}
        </button>
        {fel && !onFel ? <span role="alert" className="sr-only">{fel}</span> : null}
      </span>
    );
  }

  return (
    <div data-ljudspelare={kompakt ? "kompakt" : "full"} className="flex w-full min-w-0 flex-col gap-1.5">
      {/*
       * ⛔ playsInline: iOS Safari startar annars i fullskärm eller nekar play.
       * preload=metadata räcker för längd; hela filen hämtas vid play.
       */}
      <audio ref={ljud} src={adress} preload="metadata" playsInline controlsList={utanNedladdning ? "nodownload" : undefined} className="sr-only" />
      {kompakt ? (
        <>
          <div className="flex min-w-0 items-center gap-3">
            {spelKnapp}
            {onOppna ? (
              <button
                type="button"
                onClick={onOppna}
                aria-label={etikett || o.oppna}
                className="flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col justify-center bg-transparent text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                <span className="block truncate text-etikett font-medium text-ink">{etikett}</span>
                {metaMedLangd ? <span data-ljud-langd="" className="block truncate text-meta text-ink-muted">{metaMedLangd}</span> : null}
              </button>
            ) : (
              <span className="min-w-0 flex-1">
                {etikett ? <span className="block truncate text-etikett font-medium text-ink">{etikett}</span> : null}
                {metaMedLangd ? <span data-ljud-langd="" className="block truncate text-meta text-ink-muted">{metaMedLangd}</span> : null}
              </span>
            )}
          </div>
          {vagNod}
        </>
      ) : (
        <>
          {visaNamn && etikett ? <p className="m-0 truncate text-meta font-medium text-ink">{etikett}</p> : null}
          <div className="flex min-w-0 items-center gap-2">
            {spelKnapp}
            {vagNod}
            <span data-ljud-tid="" className="shrink-0 text-meta text-ink-secondary tabular-nums">
              {formateraTid(tid)}
              {langd > 0 ? (
                <span className="text-ink-muted"> / {formateraTid(langd)}</span>
              ) : (
                <span className="text-ink-muted"> / {o.langdOkandKort}</span>
              )}
            </span>
          </div>
          {/* ⛔ HOPP OCH HASTIGHET FÖRST NÄR LJUDET STARTATS (0.102.0). CP 2026-10-14: "Vad är detta med hastighet mm och spolning
              när en låt/ljud inte ens har startat?" Innan första tryck på spela finns inget att hoppa i och ingen hastighet att byta.
              Ladda ned står kvar hela tiden. */}
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
            {startad ? (<>
            <button type="button" aria-label={o.bakat} disabled={!langd} onClick={() => hoppaOm(-HOPP_SEKUNDER)} className={biKlass}>
              <HoppaBakatIkon size={16} />
              <span aria-hidden="true" className="text-liten text-ink-secondary">-10</span>
            </button>
            <button type="button" aria-label={o.framat} disabled={!langd} onClick={() => hoppaOm(HOPP_SEKUNDER)} className={biKlass}>
              <HoppaFramatIkon size={16} />
              <span aria-hidden="true" className="text-liten text-ink-secondary">+10</span>
            </button>
            <button
              type="button"
              aria-label={`${o.hastighet} ${hastighetText(hastighet, sprakApp)}`}
              onClick={bytHastighet}
              className={cx(biKlass, "px-2 text-meta font-medium")}
            >
              {hastighetText(hastighet, sprakApp)}
            </button>
            </>) : null}
            {utanNedladdning ? null : (
              <a
                href={adress}
                download={etikett || "ljud"}
                aria-label={nedNamn}
                className="inline-flex min-h-11 shrink-0 items-center rounded-md px-2 text-meta text-ink-secondary underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {o.laddaNed}
              </a>
            )}
          </div>
        </>
      )}
      {fel ? (
        <p role="alert" className="m-0 text-meta text-danger">
          {fel}
        </p>
      ) : null}
    </div>
  );
}
