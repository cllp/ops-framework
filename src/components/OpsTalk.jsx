import * as Dialog from "@radix-ui/react-dialog";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AVBRYT_FRAGA_SEKUNDER, LANGTRYCK_MS, MAX_SEKUNDER, SPARAT_MS, TALK_SKICKAR_TEXT, TALK_INGET_LJUD, TALK_INGET_TAL, barTystnad, TALK_TEXTFEL, ORD_TALK, igenkanningensSprak, kanBeOmMikrofon, kanSpelaInIgen, kontrolleraSamtalet, kontrolleraSkickarText, talkFeltext, talkKvitto, talkMiljo, talkNasta, talkOrd, talkTextPa, talkUnderlag, webblasarensIgenkanning, arWebKit, webblasarensInspelare, skapaIgenkanningsniva, talkAnteckningsLank } from "../lib/talk.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { TALK_MAL, fangaTalkfalt, lyssnaPaTryck, tagFangst } from "../lib/talkfalt.js";
import { useTangentbordTackt } from "../lib/tangentbord.js";
import { OVANFOR_PANEL } from "../lib/panellager.js";
import { formateraTid } from "../lib/ljudspelare.js";
import { rapporteraFel } from "../lib/felrapport.js";
import { forraOmgangen, noteraOmgangsslut } from "../lib/talklogg.js";
import { AgentIkon, AnteckningIkon, ArendePlusIkon, BockIkon, HandelsePlusIkon, KopieraIkon, KryssIkon, KugghjulIkon, HogtalareAvIkon, HogtalareIkon, LjudvagIkon, MeddelandeIkon, MikrofonIkon, StoppIkon, TradIkon } from "./icons.jsx";
import { OpsTooltip } from "./OpsTooltip.jsx";
import { useKopiera } from "./useKopiera.js";
import { ROST_INGET_TAL_MS, ROST_MAX_VARV, ROST_SVAR_MAX_MS, ROST_TYSTNAD_MS, SLUTORD_VANTA_MS, arKlarfras, helaMeningar, lasIOrdning, lasUpplasningPa, slutordSist, sparaUpplasningPa, talkBekraftelse, talkrostUr, upplasningensSprak, upplasningsdel, utanSlutord, webblasarensUpplasning } from "../lib/talkrost.js";
import { OpsSpinner } from "./OpsSpinner.jsx";
import { TALK_PRICKAR, TalkPrickar } from "./TalkPrickar.jsx";

/**
 * TALK i komponenterna: kroken som binder ihop flödet, inspelaren och plusknappen, och fältet som ligger över appen
 * (0.57.0, cllp/lifehub.app#2). Flödet och skälen står i `src/lib/talk.js`.
 */

/**
 * @typedef {object} TalkVal
 * @property {(blob: Blob, meta: { mimeType: string, sekunder: number, rapportera: (andel: number) => void, text?: string }) => Promise<void | import("../lib/talk.js").Talkkvitto> | void | import("../lib/talk.js").Talkkvitto} onTalk Appens mottagare.
 *   `text` (0.96.0) är det webbläsarens taligenkänning hörde, och finns bara när den är hel. Saknas den gäller ljudet.
 *   (0.97.0, lifehub.app#219) Löser den till `{ kvitto, angra? }` visar fältet kvittot, med Ångra när `angra` finns och Stäng,
 *   och döljs inte av sig självt. Ångra anropar `angra()`: lyckas den står "Ångrat" och fältet döljs, faller den står felet kvar.
 *   Allt annat (ingenting, ett id) är Sparat som förut. Ett kvitto utan text, eller en `angra` som inte är en funktion, rapporteras
 *   som fel och fältet säger Sparat, eftersom det appen gjorde redan är gjort.
 *   ⛔ Kastar den eller avvisar löftet visas felet i fältet, med Försök igen. Ett ljud som tyst försvann hade sett ut som ett skickat.
 *   `rapportera` tar 0 till 1, samma kvot som `bytesTransferred / totalBytes` i `uploadBytesResumable`. Utan anrop visas en snurra.
 *   ⛔ LÖFTET MÅSTE AVGÖRAS INOM RIMLIG TID, löst eller avvisat. Läget skickar har ingen väg ut: fältet visar statusraden
 *   (`skickarText`) utan Avbryt eller Stäng tills löftet svarar, och ett löfte som aldrig svarar lämnar fältet stående. Ramverket
 *   lägger ingen egen tidsgräns, eftersom bara appen vet hur länge dess arbete får ta (en uppladdning, en agent). Väntar appen på
 *   något som kan hänga, sätter den sin egen gräns och avvisar med ett fel som säger vad som hände; då får personen Försök igen.
 * @property {() => void} [onInstallningar] Kugghjulet i fältet. Utan den ritas inget kugghjul.
 * @property {import("react").ReactNode} [marke] Märket längst till vänster i fältet, vanligen hubbens.
 * @property {import("../lib/talk.js").Inspelare} [inspelare] Bara för prov. Förval: webbläsarens `MediaRecorder`.
 * @property {import("../lib/talk.js").Igenkanning | boolean} [igenkanning] (0.96.0) Text medan man pratar. ⛔ AV SOM FÖRVAL
 *   (granskningen av PR 358, MÅSTE 3): webbläsaren skickar då talet till Googles eller Apples taltjänst, och det är appens val.
 *   `true` slår på webbläsarens taligenkänning när den finns. Utan den lämnas bara ljudet, som före 0.96.0.
 *   (0.114.0) ⛔ PÅ WEBKIT (Safari, och alla webbläsare på iOS) kör TALK med valen (`onAgent`, inget låst mål) BARA igenkänningen och ingen
 *   inspelare: de slogs om mikrofonen (#253), och med bara en av dem finns inget att slåss om. Faller den visas "Spela in i stället".
 *   Utan `onAgent` och för ett låst mål gäller som förut att WebKit bara spelar in.
 * @property {boolean} [baraIgenkanning] (0.227.0) Samma omgång som TALK med valen på WebKit, också utan `onAgent`: BARA igenkänningen, ingen
 *   inspelare. ⛔ CP 2026-11-14: textfältens mikrofon ska vara samma upplevelse som TALK. I mobilappens webbvy finns ingen
 *   `webkitSpeechRecognition`, och telefonens egen igenkänning (appens `Igenkanning`) lyssnar på iOS bara när ingen inspelare har
 *   mikrofonen (`kanLyssna`). Utan den här kördes fältet som inspelning, och texten kom först när servern skrivit ut den. Ett textfält
 *   sattes av textfältens egen röstknapp (`OpsTranskriberingProvider`, borta sedan 0.230.0). Ingen i ramverket sätter den längre, men kroken tar den kvar. Med text lämnas den till `onTalk`
 *   (en tom blob och `text`). Utan text står felet med "Spela in i stället", som i TALK.
 * @property {string} [skickarText] (0.97.0) Statusraden medan det inspelade lämnas till appen. Förval `TALK_SKICKAR_TEXT`
 *   ("Sparar…"). lifehub.app skickar "Agenten arbetar…". En tom sträng eller något annat än en sträng kastar.
 * @property {(text: string) => void | import("../lib/talkrost.js").Talkrost | Promise<void | import("../lib/talkrost.js").Talkrost>} [onAgent] (0.105.0) Agent-knappen. Med den lämnar Klar inte det sagda till `onTalk`:
 *   fältet visar texten och valen Meddelande, Händelse, Ärende och Agent (läget `hort`), och Agent lämnar texten hit. Fältet stängs
 *   när löftet löser sig, eftersom appen tar över (lifehub.app öppnar chatten med agenten). Avvisas löftet står felet i fältet med
 *   Försök igen och texten kvar. (0.114.0) ⛔ VALEN STÅR ÄVEN UTAN TEXT: hördes inget (igenkänningen av, nekad eller saknas) går fältet ändå
 *   till valen, direkt, och ljudet går inte till `onTalk`: den skickades förut vidare av appen, som då valde åt personen. Texten skrivs ut
 *   av `tillText` om den finns. Utan `onAgent` är beteendet som förut: ljudet går till `onTalk`.
 *   ⛔ (lifehub.app#870 skiva 4) LÖSER DEN TILL EN `Talkrost` (`{ svar, vidare }`, `src/lib/talkrost.js`) STÄNGS FÄLTET INTE: det väntar på
 *   svaret, läser upp det och lyssnar igen, och det personen säger då går till `vidare`, utan meny. Samma för `samtalet.onText`. Samtalet
 *   slutar på Klar, på en avslutande fras ("klar", "tack", "det var allt"), på tystnad och efter `ROST_MAX_VARV` varv. Utan uppläsning
 *   säger fältet en gång att svaret står i chatten, och stängs sedan som förut.
 * @property {import("../lib/talkrost.js").Upplasning | false} [upplasning] (lifehub.app#870 skiva 4) Bara för prov och för en app med egen
 *   uppläsning. Förval: webbläsarens `speechSynthesis` (`webblasarensUpplasning`). `false` är ingen uppläsning.
 * @property {(blob: Blob, meta: { mimeType: string, sekunder: number }) => Promise<string>} [tillText] (0.114.0, cllp/ops-framework#402) Appens utskrift av ljudet.
 *   Hördes ingen text medan personen pratade (igenkänningen av, nekad, eller en webbläsare som inte har den, till exempel Safari på iOS)
 *   visar fältet ändå valen, direkt, med statusen "Skriver ut…" medan `tillText` arbetar, och fyller i texten när den svarar. Valen går
 *   att trycka under tiden: ett val före texten väntar på den. ⛔ INGENTING LÄMNAS FÖRRÄN PERSONEN HAR TRYCKT: varken ljudet eller
 *   texten går till `onAgent`, `onTalk` eller något annat val av sig självt. Avvisas löftet (eller löser det till en tom text) står felet
 *   i fältet och valen kvar, och ett tryck på ett val försöker skriva ut igen. Utan `tillText` står valen ändå, med ett besked om att ingen
 *   text kom fram. Gäller bara med `onAgent` (utan den är beteendet som förut: ljudet går till `onTalk`).
 * @property {(text: string) => void | import("../lib/talk.js").Talkanteckningslank | Promise<void | import("../lib/talk.js").Talkanteckningslank>} [onAnteckning] (0.114.0, cllp/ops-framework#402) Ett femte val bland valen efter talet,
 *   Anteckning, som ritas bara när den ges. Samma mönster som `onAgent`: fältet säger "Sparar…" medan löftet arbetar, och avvisas det står
 *   felet i fältet och valen kvar, med texten. Valen finns bara med `onAgent`.
 *   (0.115.0, cllp/lifehub.app#345) ⛔ NÄR LÖFTET LÖSER SIG STÄNGS FÄLTET INTE LÄNGRE: det visar kvittot "Anteckningen är sparad" som andra
 *   kvitton (läget `sparat`, Stäng), tills personen stänger det. Löser löftet till `{ href?, etikett? }` får kvittot en länk dit, till exempel
 *   biblioteket: `etikett` är ordet på länken ("Öppna anteckningen" när den saknas). Ett tryck på länken går via skalets `onNavigate` och stänger
 *   fältet. Löser det till `undefined` (eller något annat än en länk) visas kvittot utan länk. En felformad länk (`href` som saknas eller inte är
 *   en text, en adress som börjar med `javascript:`) rapporteras som fel och kvittot visas utan länk, eftersom anteckningen redan är sparad.
 * @property {number} [maxSekunder] Tak i sekunder. Förval `MAX_SEKUNDER` (120), så TALK inte ändras. Bibliotekets idé använder 600.
 * @property {import("../lib/talk.js").Talksamtal} [samtalet] (0.226.0, cllp/ops-framework#592) Samtalet som står öppet i appen, eller som
 *   personen nyss lämnade. Gäller bara med `onAgent` (där valen finns), annars ignoreras det. En felformad `samtalet` kastar (`kontrolleraSamtalet`).
 *   CP 2026-11-14: "Jag går på Fables rekommendation." ⛔ `direkt: true` (tråden står öppen): medan man pratar säger fältet vart det
 *   går (`etikett`, förval "Till {namn}") med knappen Något annat, och Klar lämnar texten till `onText` utan meny, samma väg som ett tryck
 *   på valet: väntar på texten om den skrivs ut, skriver ut igen om det behövs. Fältet säger `skickarText` medan löftet arbetar och stängs
 *   när det löser sig. Avvisas det står menyn med felet och texten kvar, och direktläget är av för den omgången. Något annat slår av
 *   direktläget för omgången, så att Klar ger menyn. Varje ny omgång börjar med `samtalet.direkt`. ⛔ `direkt: false` (appen minns ett nyligt
 *   samtal): menyn får "Fortsätt med {namn}" först, som primärt val med fokus. Det valet står också först när direktläget slagits av.
 *   Ingenting lämnas utan ett tryck eller ett Klar i en öppen tråd.
 * @property {ReadonlyArray<{ id: string, etikett: string }>} [mal] Appens egna mål i fältet. ⛔ (0.99.0) Mikrofonen erbjuder bara dessa. Modulernas
 *   mål (`inspelning.mal`) nås bara genom modulens egen rad (Ny-menyn: Röstinspelning), som öppnar fältet låst till målet utan val.
 */

/**
 * ⛔ EN MIKROFON ÅT GÅNGEN, FÖR HELA SIDAN. Varje `useTalk` har sin egen inspelare, och sedan 0.72.0 finns två på samma sida:
 * TALK-knappen i huvudet (0.71.0) och ljudvågen i chattens skrivfält. Utan en gemensam spärr spelade båda in samtidigt, och samma
 * ord gick både till appens TALK och in i chattens fält. Den som försöker starta en andra får ett fel som säger vad som pågår, och
 * den första spelar in vidare. Inget ljud kastas av spärren.
 * @type {object | null}
 */
let mikrofonenUpptagenAv = null;

/** Felet när en annan del av sidan redan spelar in. */
export const TALK_UPPTAGEN = ORD_TALK.felUpptagen.sv;

/** Lägena där en omgång pågår och fältet den skriver i bär ramen (`TALK_MAL`, 0.232.0). Inte `vila`, `trycker` och `sparat`: där pågår ingen. */
const TALK_MAL_LAGEN = new Set(/** @type {import("../lib/talk.js").Talklage[]} */ (["haller", "lyssnar", "skickar", "hort", "fel"]));

/** (lifehub.app#870 skiva 4) Lägena där ett samtal med röst lever: väntar och läser upp (`rost`), lyssnar igen och lämnar. */
const ROST_LAGEN = new Set(/** @type {import("../lib/talk.js").Talklage[]} */ (["rost", "lyssnar", "skickar"]));

/** Lägena där en ny omgång inte kan starta: en pågår redan. Fältets mikrofon gör då ingenting, som skalets knapp (`talkNasta` ignorerar `direkt`). */
const TALK_UPPTAGEN_LAGEN = new Set(/** @type {import("../lib/talk.js").Talklage[]} */ (["trycker", "haller", "lyssnar", "skickar", "rost"]));

/**
 * Lyssnar igenkänningen i den här sortens omgång? (0.218.0)
 *
 * ⛔ HÄNDELSEN: på iOS visade varje röstinspelning "Texten kan inte visas just nu…". Appens egen igenkänning (den inbyggda i
 * telefonen) kan inte lyssna medan inspelaren har mikrofonen, alltså inte i en omgång som spelar in (ett låst mål som Röstinspelning,
 * och "Spela in i stället" på WebKit). `igkRef` och `igkWebRef` kommer båda ur samma `igenkanning`, så omgången fick den ändå,
 * `medText` var alltid sant, och igenkänningen kunde bara välja mellan `onFel` (felraden, `TALK_TEXTFEL`) och tystnad (platshållaren
 * stod kvar: punkt 5-felet som 0.99.0 stängde). Med `kanLyssna` säger den nej i förväg, och omgången är då en ren inspelning utan
 * textyta, som en webbläsare utan igenkänning.
 *
 * ⛔ ETT KAST ÄR ETT NEJ, OCH DET RAPPORTERAS (`rapportera`, vid start): en igenkänning som inte kan svara ska inte få textytan att
 * lova en text. Vid ritningen (`medText` före första starten) frågas den tyst, så samma kast inte rapporteras en gång per ritning.
 *
 * @param {import("../lib/talk.js").Igenkanning | null | undefined} kandidat
 * @param {boolean} baraIgenkanning Omgången kör bara igenkänningen och ingen inspelare (TALK med valen på WebKit).
 * @param {boolean} rapportera
 * @param {() => void} [kastade] Anropas när den kastade, så att omgången inte frågar samma kandidat igen.
 */
function kanLyssnaI(kandidat, baraIgenkanning, rapportera, kastade) {
  if (!kandidat) return false;
  if (typeof kandidat.kanLyssna !== "function") return true;
  try {
    return kandidat.kanLyssna({ baraIgenkanning }) !== false;
  } catch (fel) {
    if (rapportera) rapporteraFel(fel, { yta: "OpsTalk", steg: "kanLyssna", baraIgenkanning });
    kastade?.();
    return false;
  }
}

/**
 * @param {TalkVal & { onKlick: () => void }} val `onKlick` är det ett vanligt tryck gör, Skapa.
 */
export function useTalk({ onTalk, onKlick, onAgent, onAnteckning, tillText, samtalet, inspelare, igenkanning, baraIgenkanning = false, skickarText, maxSekunder = MAX_SEKUNDER, upplasning }) {
  if (typeof baraIgenkanning !== "boolean") {
    throw new Error(`useTalk: baraIgenkanning ska vara true eller false, fick ${baraIgenkanning === null ? "null" : typeof baraIgenkanning}.`);
  }
  if (onAgent !== undefined && typeof onAgent !== "function") {
    throw new Error(`useTalk: onAgent ska vara en funktion, fick ${onAgent === null ? "null" : typeof onAgent}. Agent-knappen lämnar det sagda dit, och utan en funktion hade trycket inte gjort något.`);
  }
  for (const [namn, varde] of /** @type {const} */ ([["onAnteckning", onAnteckning], ["tillText", tillText]])) {
    if (varde !== undefined && typeof varde !== "function") {
      throw new Error(`useTalk: ${namn} ska vara en funktion, fick ${varde === null ? "null" : typeof varde}. ${namn === "onAnteckning" ? "Anteckning lämnar det sagda dit, och utan en funktion hade trycket inte gjort något." : "Utskriften av ljudet anropas när ingen text hördes, och utan en funktion hade texten aldrig kommit."}`);
    }
  }
  kontrolleraSamtalet(samtalet, "useTalk");
  const sprak = useOpsSprak();
  const onAgentRef = useRef(onAgent);
  onAgentRef.current = onAgent;
  /** (0.227.0) Omgången får köra bara igenkänningen på WebKit utan `onAgent` (ett textfält med appens igenkänning). */
  const baraIgkRef = useRef(baraIgenkanning);
  baraIgkRef.current = baraIgenkanning;
  /** Med valen (`onAgent`) eller med `baraIgenkanning` får omgången på WebKit köra bara igenkänningen. */
  const baraTillaten = () => typeof onAgentRef.current === "function" || baraIgkRef.current;
  /**
   * ⛔ DIREKTLÄGET ÄR AV FÖR DEN HÄR OMGÅNGEN (0.226.0, cllp/ops-framework#592): personen tryckte Något annat, samtalet tog inte emot det
   * sagda, eller utskriften föll. Då ger Klar menyn. Nollas när nästa omgång startar, så att varje omgång börjar med `samtalet.direkt`.
   * Direktläget i sig läses ur appens `samtalet` vid varje ritning, så att en tråd som stängs medan man pratar inte skickar dit.
   */
  const [direktAv, setDirektAv] = useState(false);
  const direktAvRef = useRef(direktAv);
  direktAvRef.current = direktAv;
  /**
   * ⛔ FÄLTET DÄR MARKÖREN STOD NÄR TALK TRYCKTES (0.230.0, cllp/ops-framework#602). CP 2026-11-15: en röstknapp, och den är TALK. Står
   * markören i ett textfält som `OpsInput` eller `OpsTextarea` registrerat (`src/lib/talkfalt.js`) går det sagda dit, utan meny. Fångsten
   * görs vid trycket, före fokusbytet (`lyssnaPaTryck`), och omgången tar den när den startar. Gäller bara med valen (`onAgent`) och inte
   * för ett låst mål, som samtalet. Fältet går FÖRE appens `samtalet`: det man står i vinner. Något annat (`direktAv`) tar bort fältet för
   * omgången, och menyn står som förut, med appens samtal om det finns.
   */
  const [falt, setFalt] = useState(/** @type {import("../lib/talkfalt.js").Talkfangst | null} */ (null));
  useEffect(() => lyssnaPaTryck(), []);
  /**
   * ⛔ FÄLTET SOM MIKROFONEN I FÄLTET GAV (0.232.0). `tillFalt(el)` fångar fältet uttryckligen och lägger det här, och omgången tar det före
   * fångsten vid trycket. Förbrukas av starten, som fångsten.
   */
  const uttryckligtFalt = useRef(/** @type {import("../lib/talkfalt.js").Talkfangst | null} */ (null));
  /** (0.226.0) Samtalet gäller bara där valen finns: utan `onAgent` ignoreras det. */
  const samtaletGiltigt = (() => {
    if (typeof onAgent !== "function") return undefined;
    if (falt && !direktAv) {
      const rad = falt.namn ? talkOrd("tillFaltet", sprak, { namn: falt.namn }) : talkOrd("tillFaltetUtanNamn", sprak);
      return { namn: falt.namn || rad, direkt: true, etikett: rad, onText: falt.skriv };
    }
    return samtalet || undefined;
  })();
  const samtaletRef = useRef(samtaletGiltigt);
  samtaletRef.current = samtaletGiltigt;
  const onAnteckningRef = useRef(onAnteckning);
  onAnteckningRef.current = onAnteckning;
  const tillTextRef = useRef(tillText);
  tillTextRef.current = tillText;
  /** Vart det sagda senast lämnades, så att Försök igen går till samma mottagare. @type {{ current: "talk" | "agent" | "anteckning" | "samtalet" }} */
  const senastMal = useRef(/** @type {"talk" | "agent" | "anteckning" | "samtalet"} */ ("talk"));
  /** Samma som `senastMal`, som tillstånd: statusraden medan det lämnas säger olika saker för Anteckning och för appens egen mottagare. */
  const [malSynligt, setMalSynligt] = useState(/** @type {"talk" | "agent" | "anteckning" | "samtalet"} */ ("talk"));
  /** @param {"talk" | "agent" | "anteckning" | "samtalet"} m */
  const satMal = (m) => {
    senastMal.current = m;
    setMalSynligt(m);
  };
  /**
   * ⛔ UTSKRIFTEN NÄR INGEN TEXT HÖRDES (0.114.0, cllp/ops-framework#402). `pagar` medan `tillText` arbetar, `fel` när den föll eller
   * gav tomt. Hör till fältets läge `hort` och nollas av varje kast och varje ny omgång.
   */
  const [utskrift, setUtskrift] = useState({ pagar: false, fel: "" });
  const utskriftPagar = useRef(false);
  if (!Number.isInteger(maxSekunder) || maxSekunder < 1) {
    throw new Error(`useTalk: maxSekunder ska vara ett positivt heltal, fick ${String(maxSekunder)}. Ett tyst tak hade antingen klippt direkt eller spelat in utan slut.`);
  }
  kontrolleraSkickarText(skickarText, "useTalk");
  const [tillstand, setTillstand] = useState(/** @type {{ lage: import("../lib/talk.js").Talklage, fel?: string }} */ ({ lage: "vila" }));
  const lageRef = useRef(tillstand);
  lageRef.current = tillstand;
  /**
   * ⛔ RAMEN RUNT FÄLTET SOM OMGÅNGEN SKRIVER I (0.232.0, cllp/ops-framework#602). CP 2026-11-16: med ikonen i fältet "visste man iallafall
   * vilket fält som talk hanterade". Medan omgången pågår och har ett fält som mål bär fältet `TALK_MAL`, och `tokens.css` ritar ramen. Den
   * tas bort när omgången är över (vila, sparat), när Något annat slår av fältet (`direktAv`) och när fältet avmonteras (elementet tas bort
   * med sitt attribut). Ytan säger samma sak i ord: "Till fältet {namn}".
   */
  const malElement = falt && !direktAv && TALK_MAL_LAGEN.has(tillstand.lage) ? falt.el : null;
  useEffect(() => {
    if (!malElement) return undefined;
    malElement.setAttribute(TALK_MAL, "");
    return () => malElement.removeAttribute(TALK_MAL);
  }, [malElement]);
  const inspRef = useRef(inspelare || null);
  const timer = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null));
  const tak = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null));
  const svalj = useRef(false);
  /**
   * ⛔ VILKET FÖRSÖK ETT SVAR HÖR TILL (#281). Varje start får ett nummer, och Avbryt, Skicka, ett fel och avmonteringen räknar
   * upp det. Ett svar från `starta()` med ett gammalt nummer gör inget mer: förut jämfördes bara läget, så ett avbrutet försök
   * vars mikrofon öppnades efteråt spelade in i bakgrunden, och efter avmonteringen skickades ljudet till appen efter 120 s.
   */
  const forsok = useRef(0);
  /**
   * ⛔ OMGÅNGENS NUMMER OCH HUR FÖRRA IGENKÄNNINGEN SLUTADE (0.107.0, lifehub.app#253), för diagnosen när en inspelning blev tom.
   * `omgang` räknar starter som fick mikrofonspärren i den här kroken. Inget om personen, ingen text.
   */
  const omgang = useRef(0);
  /**
   * ⛔ FÖRRA OMGÅNGEN PÅ SIDAN, SEDD NÄR DEN HÄR STARTADE, OCH OM DEN HÄR REDAN NOTERATS SOM SLUTAD (0.155.0, cllp/lifehub.app#253). Förra omgången kan ha
   * hört till en ANNAN instans (skalets TALK, chattens skrivfält), så posten bor i `talklogg.js` och inte här. Bara till felrapporten.
   */
  const forraVidStart = useRef(/** @type {{ forra: string, forraLogg: string } | null} */ (null));
  const slutNoterad = useRef(0);
  const forraIgenkanning = useRef(/** @type {import("../lib/talk.js").Igenkanningsslut | null} */ (null));
  const monterad = useRef(true);
  const [sekunder, setSekunder] = useState(0);
  const [framsteg, setFramsteg] = useState(/** @type {number | null} */ (null));
  const [kanIgen, setKanIgen] = useState(false);
  const startTid = useRef(0);
  /** När mikrofonen faktiskt blev öppen, 0 medan den inte är det. Taket och sekundräknaren räknas härifrån. */
  const mikStart = useRef(0);
  /** Ljudet som redan stoppats, så Försök igen inte spelar in på nytt. */
  const senast = useRef(/** @type {{ blob: Blob, mimeType: string, sekunder: number, text?: string } | null} */ (null));
  const insp = () => {
    if (!inspRef.current) inspRef.current = webblasarensInspelare();
    return inspRef.current;
  };
  const sprakRef = useRef(sprak);
  sprakRef.current = sprak;
  /** Igenkänningen, skapad första gången den behövs. `null` när webbläsaren saknar den eller appen stängt av den. */
  const igkRef = useRef(/** @type {import("../lib/talk.js").Igenkanning | null | undefined} */ (igenkanning === true ? undefined : igenkanning && typeof igenkanning === "object" ? igenkanning : null));
  /**
   * ⛔ IGENKÄNNINGEN PÅ WEBKIT, BARA NÄR INSPELAREN INTE KÖRS (0.114.0, cllp/ops-framework#402). Sedan 0.110.0 (#253) ger
   * `webblasarensIgenkanning()` `null` på WebKit, eftersom igenkänningen och inspelaren slogs om mikrofonen. Följden: en iPhone fick aldrig
   * levande text, och då aldrig de snabba valen. `igk(true)` är den WebKit-tillåtande igenkänningen. Den används bara för en omgång som
   * kör BARA igenkänningen (`barOmgang`), så ingen slåss om mikrofonen. Ger appen en egen igenkänning (ett objekt) är det samma för båda.
   */
  /**
   * ⛔ ÄR IGENKÄNNINGEN APPENS EGEN (0.213.0, granskningen av 0.213.0)? Ramverkets `webblasarensIgenkanning` rapporterar sitt fel själv (`igenkanning`),
   * men en igenkänning appen ger som objekt gör det inte, och då är `igenkanningenFoll` det enda stället som kan lämna en rad.
   */
  const egenIgenkanning = useRef(Boolean(igenkanning && typeof igenkanning === "object"));
  const igkWebRef = useRef(/** @type {import("../lib/talk.js").Igenkanning | null | undefined} */ (igenkanning === true ? undefined : igenkanning && typeof igenkanning === "object" ? igenkanning : null));
  /** @param {boolean} [webkit] */
  const igk = (webkit = false) => {
    if (webkit) {
      if (igkWebRef.current === undefined) igkWebRef.current = webblasarensIgenkanning({ tillatWebKit: true });
      return igkWebRef.current;
    }
    if (igkRef.current === undefined) igkRef.current = webblasarensIgenkanning();
    return igkRef.current;
  };
  /**
   * ⛔ FÖRBEREDER APPENS IGENKÄNNING (0.244.0, cllp/lifehub.app#896). CP 2026-11-19: "Tar massa tid för agenten att vakna upp." Mätt samma kväll:
   * Soniox hämtade nyckel och anslöt först när omgången började, och stoppet väntade över 3 s. `forbered` gör det i förväg: när fältet monteras,
   * i trycket (före långtrycket) och efter varje omgång. Bara för en igenkänning appen gett, eftersom webbläsarens egen inte har något att hämta.
   */
  const forberettForut = useRef(false);
  const forberedIgenkanning = (/** @type {string} */ nar) => {
    const g = egenIgenkanning.current ? igkRef.current : null;
    if (!g || typeof g.forbered !== "function") return;
    try {
      g.forbered();
    } catch (fel) {
      rapporteraFel(fel, { yta: "OpsTalk", steg: "igenkanning-forbered", nar });
    }
  };
  /**
   * ⛔ EN NY IGENKÄNNING FRÅN APPEN GÄLLER FRÅN NÄSTA OMGÅNG (0.248.0, cllp/lifehub.app#915). Förut lästes `igenkanning` en gång, när fältet
   * monterades. CP 2026-11-20: "är soniox på i en grupp så är den på i alla ... det skall styras en och en." Appen ger en annan igenkänning när
   * personen byter till en grupp som valt en annan röst, men skalet monterar inte om TALK vid ett gruppbyte, så den gamla stod kvar tills sidan
   * laddades om. Nu byts refarna när värdet byts. En omgång som pågår behåller sin egen (`omgangsIgk`), så den stoppas av den som startade den.
   */
  const igkVarde = useRef(igenkanning);
  /**
   * ⛔ DE TIDIGARE IGENKÄNNARNA STÄNGS OCKSÅ (granskningen av PR 634). En omgång som spelar in när appen byter behåller sin igenkännare, men Avbryt,
   * avmonteringen och nästa starts `slapp` gick bara genom de nya refarna, så den gamlas mikrofon och anslutning stängdes aldrig av de vägarna.
   * `skapadeIgk` tar därför med dem som fanns före bytet, och den som omgången kör.
   */
  const tidigareIgk = useRef(/** @type {Set<import("../lib/talk.js").Igenkanning>} */ (new Set()));
  if (igkVarde.current !== igenkanning) {
    for (const g of [igkRef.current, igkWebRef.current]) if (g) tidigareIgk.current.add(g);
    igkVarde.current = igenkanning;
    const ny = igenkanning === true ? undefined : igenkanning && typeof igenkanning === "object" ? igenkanning : null;
    igkRef.current = ny;
    igkWebRef.current = ny;
    egenIgenkanning.current = Boolean(igenkanning && typeof igenkanning === "object");
  }
  /** Igenkännarna som skapats, utan dubbletter: en egen igenkänning från appen är samma objekt i båda. */
  const skapadeIgk = () =>
    /** @type {import("../lib/talk.js").Igenkanning[]} */ ([...new Set([igkRef.current, igkWebRef.current, omgangsIgk.current, ...tidigareIgk.current].filter((g) => g))]);
  /** Igenkänningen som den här omgången använder, eller `null`. Sätts vid start. @type {{ current: import("../lib/talk.js").Igenkanning | null }} */
  const omgangsIgk = useRef(/** @type {import("../lib/talk.js").Igenkanning | null} */ (null));
  /** Omgången kör BARA igenkänningen och ingen inspelare (TALK med valen på WebKit). */
  const barOmgang = useRef(false);
  /** Vad som höll mikrofonen i den här omgången, för loggen (0.155.0). */
  const mekanism = () => (barOmgang.current ? "igenkanning" : omgangsIgk.current ? "bada" : "inspelning");
  /** Igenkänningens logg i den här omgången, eller tom sträng när ingen igenkänning kört (0.155.0). */
  const igenkanningensLogg = () => omgangsIgk.current?.diagnos?.()?.logg ?? "";
  /**
   * Noterar hur den här omgången slutade, EN gång per omgång: den första noteringen gäller (ett fel som kommer före kastet förblir `fel`, inte `kastad`).
   * @param {"text" | "ljud" | "tomt" | "tyst" | "fel" | "kastad"} utfall @param {string} [logg] Förval: igenkänningens.
   */
  const noteraSlut = (utfall, logg) => {
    if (omgang.current === 0 || slutNoterad.current === omgang.current) return;
    slutNoterad.current = omgang.current;
    noteraOmgangsslut({ mekanism: mekanism(), utfall, logg: logg ?? igenkanningensLogg(), vid: Date.now() });
  };
  /** De fält om förra omgången som varje felrapport bär. `ingen` är ett svar (regel 5): första omgången på sidan har ingen förra. */
  const forraFalt = () => ({ forra: forraVidStart.current?.forra ?? "ingen", forraLogg: forraVidStart.current?.forraLogg ?? "" });
  /**
   * ⛔ NIVÅN I EN OMGÅNG UTAN INSPELARE (0.115.0, cllp/lifehub.app#345). Prickarna matas annars av inspelaren, och i en `barOmgang` finns ingen:
   * de stod stilla. Nivån räknas då ur igenkänningens egna händelser (`skapaIgenkanningsniva`), utan en egen mikrofonström. `sistaLangd` är
   * längden på texten vid förra resultatet, så att pulsen följer hur mycket NY text som kom.
   */
  const vagor = useRef(/** @type {ReturnType<typeof skapaIgenkanningsniva> | null} */ (null));
  const vagorna = () => (vagor.current ??= skapaIgenkanningsniva());
  const sistaLangd = useRef(0);
  /** (0.244.0) Omgångens text som igenkänningen senast gav, för `rostSlut`. Nollas när omgången startar. */
  const senasteText = useRef("");
  /** Nästa start ska vara en inspelning utan igenkänning ("Spela in i stället"). */
  const reservNasta = useRef(false);
  /** Nästa start är låst till ett inspelningsmål (Biblioteket, Röstinspelning): bara inspelning, för där behövs ljudet. */
  const laastStart = useRef(false);
  /** Felet kom ur en omgång som bara körde igenkänningen: fältet erbjuder "Spela in i stället". */
  const [reserv, setReserv] = useState(false);
  /** Om den pågående omgången har en igenkänning, eller `null` före första starten. */
  const [omgangsText, setOmgangsText] = useState(/** @type {boolean | null} */ (null));
  /** Det som hörts hittills i det pågående försöket, för fältet. */
  const [text, setText] = useState("");
  /** (0.99.0) Igenkänningen föll eller gick inte att starta: fältet säger det i stället för att ligga tyst med sin platstext. */
  const [textFel, setTextFel] = useState("");
  /**
   * ⛔ KVITTOT (0.97.0, lifehub.app#219). Finns bara i läget sparat, och nollas av varje händelse som lämnar det: Stäng, en ny
   * inspelning, ett långtryck. `angraForsok` räknas upp samtidigt, så att en Ångra som svarar efter att kvittot försvunnit
   * inte sätter något. Refen speglar staten, så att ett andra tryck i samma ögonblick ser att Ångra redan pågår.
   * @typedef {{ text: string, angra: (() => Promise<void>) | null, status: "visas" | "angrar" | "angrat", fel?: string, lank?: { href: string, etikett: string } }} Kvittolage
   */
  const [kvitto, setKvittoState] = useState(/** @type {Kvittolage | null} */ (null));
  const kvittoRef = useRef(/** @type {Kvittolage | null} */ (null));
  const angraForsok = useRef(0);
  const setKvitto = (/** @type {Kvittolage | null} */ k) => {
    kvittoRef.current = k;
    setKvittoState(k);
  };

  /*
   * ══ ⛔ TALK PRATAR TILLBAKA (lifehub.app#870 skiva 4, `src/lib/talkrost.js`) ═══════════════════════════════════════════════════════
   *
   * Robs första möte med LifeHub, punkt 12: "agenten tar vid direkt tills man är klar och vill gå vidare." När appens mottagare löser till en
   * `Talkrost` står fältet kvar i läget `rost`: väntar på svaret, visar och läser upp det, och lyssnar igen. Ett varv där något sagts går till
   * `vidare` när det blivit tyst (`ROST_TYSTNAD_MS`), utan meny. Samtalet slutar på Klar och Avbryt, på en avslutande fras (`arKlarfras`), när
   * inget hörs (`ROST_INGET_TAL_MS`) och efter `ROST_MAX_VARV` varv. Varje slut som inte personen själv valde säger varför i ett kvitto.
   *
   * ⛔ UTAN UPPLÄSNING FORTSÄTTER SAMTALET SOM TEXT (CP 2026-11-18, högtalarknappen). Svaret visas i fältet och mikrofonen lyssnar igen. Det
   * gäller när personen slagit av uppläsningen (`lasUpplasningPa`, sparat per person som temat), när webbläsaren saknar den, och när den föll:
   * då säger en rad i fältet varför (`notis`), en gång per samtal, och uppläsningen prövas inte igen i samma samtal.
   *
   * ⛔ `rostForsok` RÄKNAS UPP AV VARJE SLUT OCH VARJE NYTT VARV, som `forsok` för inspelningen: ett svar eller en uppläsning som kommer efter
   * att samtalet slutat eller gått vidare gör ingenting.
   */
  const upplasningRef = useRef(/** @type {import("../lib/talkrost.js").Upplasning | null | undefined} */ (upplasning === undefined ? undefined : upplasning || null));
  /** ⛔ SAMMA FÖR UPPLÄSNINGEN (0.248.0, #915): en ny från appen gäller från nästa svar. Ett svar som läses upp behåller sin (`uppl`, hämtad en gång per svar). */
  const upplasningVarde = useRef(upplasning);
  /**
   * ⛔ OCH DE TIDIGARE UPPLÄSARNA STOPPAS (granskningen av PR 634): ett svar som läses upp när appen byter behåller sin uppläsare, och stopp, en
   * avslagen högtalare eller avmonteringen hade annars stoppat bara den nya, med det gamla ljudet kvar.
   */
  const tidigareUpplasare = useRef(/** @type {Set<import("../lib/talkrost.js").Upplasning>} */ (new Set()));
  if (upplasningVarde.current !== upplasning) {
    if (upplasningRef.current) tidigareUpplasare.current.add(upplasningRef.current);
    upplasningVarde.current = upplasning;
    upplasningRef.current = upplasning === undefined ? undefined : upplasning || null;
  }
  const upplasaren = () => {
    if (upplasningRef.current === undefined) upplasningRef.current = webblasarensUpplasning();
    return upplasningRef.current;
  };
  /**
   * Samtalet med röst som pågår, eller `null`. `vidare` tar nästa sak personen säger, och `varv` räknar svaren (0 när samtalet börjar med att lyssna).
   * `oppna` (#945) öppnar samtalet i chatten, när appen gav ett sätt.
   * @typedef {{ vidare: import("../lib/talkrost.js").Talkrost["vidare"], varv: number, oppna?: () => void }} Rostsamtal
   */
  const rost = useRef(/** @type {Rostsamtal | null} */ (null));
  const rostForsok = useRef(0);
  /** Vad samtalet gör nu, för fältet. `null` utan samtal. */
  const [rostSteg, setRostSteg] = useState(/** @type {"vantar" | "laser" | "lyssnar" | null} */ (null));
  /** Agentens senaste svar, som fältet visar. */
  const [rostSvar, setRostSvar] = useState("");
  /** Varför svaret visas i stället för att läsas upp, eller `null`. */
  const [rostNotis, setRostNotis] = useState(/** @type {"rostUtanUpplasning" | "rostKundeInteLasas" | null} */ (null));
  const rostNotisRef = useRef(rostNotis);
  rostNotisRef.current = rostNotis;
  /** (CP 2026-11-18) Högtalarknappen: personens val, sparat som temat. Förval på. */
  const [upplasningPa, setUpplasningPaState] = useState(() => lasUpplasningPa());
  const upplasningPaRef = useRef(upplasningPa);
  upplasningPaRef.current = upplasningPa;
  const stoppaUpplasningen = () => {
    for (const u of new Set([upplasningRef.current, ...tidigareUpplasare.current])) {
      try {
        u?.stoppa();
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsTalk", steg: "upplasning-stoppa" });
      }
    }
    tidigareUpplasare.current.clear();
  };
  /** Samtalet slutar: inget sent svar eller uppläsning gör något mer. */
  const slutaRost = () => {
    rostForsok.current += 1;
    rost.current = null;
    setRostSteg(null);
    setRostSvar("");
    setRostNotis(null);
    stoppaUpplasningen();
  };
  /**
   * Ett slut som personen inte själv valde: beskedet står som kvitto, med Stäng. ⛔ ALDRIG TYST (regel 5): ett samtal som bara slutade
   * hade sett ut som att agenten inte svarade.
   * @param {"rostSvarDrojer" | "rostSvarSaknas" | "rostIngetHordes" | "rostTak"} nyckel
   */
  const rostBesked = (nyckel) => {
    angraForsok.current += 1;
    setKvitto({ text: talkOrd(nyckel, sprakRef.current), angra: null, status: "visas" });
    skickaRef.current({ typ: "rostSlut" });
  };
  /** @param {Rostsamtal} r */
  const lyssnaIgen = (r) => {
    if (rost.current !== r) return;
    if (r.varv >= ROST_MAX_VARV) {
      rostBesked("rostTak");
      return;
    }
    skickaRef.current({ typ: "direkt" });
  };
  /**
   * Uppläsningen som gäller nu, eller `null` och varför: personen har slagit av den (ingen notis, det var hens val), den saknas, eller den
   * har fallit i det här samtalet.
   * @returns {import("../lib/talkrost.js").Upplasning | null}
   */
  const upplasningNu = () => {
    if (!upplasningPaRef.current || rostNotisRef.current) return null;
    const u = upplasaren();
    if (!u) setRostNotis("rostUtanUpplasning");
    return u;
  };
  /**
   * Ett svar att vänta på, visa och läsa upp. `varv` är vilket svar i ordningen det är.
   * @param {import("../lib/talkrost.js").Talkrost} talkrost @param {number} varv
   */
  const startaRost = (talkrost, varv) => {
    rostForsok.current += 1;
    const mitt = rostForsok.current;
    /** @type {Rostsamtal} */
    const r = { vidare: talkrost.vidare, varv, ...(talkrost.oppna ? { oppna: talkrost.oppna } : {}) };
    rost.current = r;
    setRostSteg("vantar");
    setRostSvar("");
    skickaRef.current({ typ: "rost" });
    const aktuell = () => mitt === rostForsok.current && monterad.current && rost.current === r;
    const DROJER = Symbol("drojer");
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let drojer;
    const tak = new Promise((_, avvisa) => {
      drojer = setTimeout(() => avvisa(DROJER), ROST_SVAR_MAX_MS);
    });
    // ⛔ Väntan avbryts när den är över, vad som än avslutade den: källan stänger då sin prenumeration (`samtalssvar`).
    const avbryt = new AbortController();
    /*
     * ⛔ MENING FÖR MENING MEDAN AGENTEN SKRIVER (0.244.0, cllp/lifehub.app#896). CP 2026-11-19: "Sedan samma gamla robot som läser sakta."
     * Förut lästes svaret först när hela texten fanns. Ger appen ett utkast (`onUtkast`) läses varje hel mening när den kommer, i kö
     * (`lasIOrdning`), och resten av det färdiga svaret sist. Uppläsaren hämtas en gång per svar: `upplasningNu` sätter raden om att
     * uppläsning saknas, och den ska stå en gång.
     */
    /** @type {import("../lib/talkrost.js").Upplasning | null | undefined} */
    let uppl;
    const uppNu = () => {
      if (uppl === undefined) uppl = upplasningNu();
      return uppl;
    };
    /** @type {ReturnType<typeof lasIOrdning> | null} */
    let ko = null;
    const koNu = () => {
      const u = uppNu();
      if (!u) return null;
      if (!ko) ko = lasIOrdning((t) => u.las(t, { sprak: upplasningensSprak(sprakRef.current) }), aktuell);
      return ko;
    };
    /** Var i utkastet läsningen hunnit, och utkastet fram dit: det färdiga svaret ska börja likadant för att resten ska kunna läsas. */
    let lastTill = 0;
    let lastText = "";
    /*
     * ⛔ EN LISTA LÄSES INTE UPP (#945, `upplasningsdel`). Bara det som står före listan går till kön, och när svaret är färdigt läses raden om att
     * resten står i chatten. Gäller också utkastet: en lista som börjar strömma läses inte rad för rad medan agenten skriver.
     */
    /** @param {string} utkast */
    const onUtkast = (utkast) => {
      if (!aktuell()) return;
      setRostSvar(utkast);
      // ⛔ ETT NYTT VARV BÖRJAR OM. Agenten kan skriva en text före ett verktyg ("Jag kollar kalendern.") och sedan börja om i nästa varv: det
      // som redan lästs var då en inledning, och läsningen följer det nya utkastet från början.
      if (lastText && !utkast.startsWith(lastText)) {
        lastTill = 0;
        lastText = "";
      }
      const { meningar, till } = helaMeningar(upplasningsdel(utkast).las, lastTill);
      if (meningar.length === 0) return;
      const k = koNu();
      if (!k) return;
      lastTill = till;
      lastText = utkast.slice(0, till);
      for (const m of meningar) k.lagg(m);
      setRostSteg("laser");
    };
    Promise.race([Promise.resolve().then(() => talkrost.svar({ signal: avbryt.signal, onUtkast })), tak])
      .finally(() => {
        clearTimeout(drojer);
        avbryt.abort();
      })
      .then((svar) => {
        if (!aktuell()) return undefined;
        const text = typeof svar === "string" ? svar.trim() : "";
        if (!text) {
          rapporteraFel(new Error(`TALK: agentens svar ska vara en text som inte är tom, fick ${typeof svar === "string" ? "en tom text" : svar === null ? "null" : typeof svar}.`), { yta: "OpsTalk", steg: "rost-svar", varv });
          rostBesked("rostSvarSaknas");
          return undefined;
        }
        setRostSvar(text);
        const k = koNu();
        if (!k) {
          lyssnaIgen(r);
          return undefined;
        }
        /*
         * ⛔ RESTEN AV DET FÄRDIGA SVARET. Börjar det som utkastet som redan lästs läses bara resten. Börjar det inte så läses HELA svaret: det
         * som lästs var en inledning (text före ett verktyg), eller ett utkast servern bytte ut (mot kvittot på det som gjordes, eller ett svar
         * loopen inte släppte igenom). Det färdiga svaret är det som gäller, och att höra det helt är bättre än att höra det halvt.
         */
        const last = lastText.trim();
        const { las, lista } = upplasningsdel(text);
        if (lastTill > 0 && las.startsWith(last)) k.lagg(las.slice(last.length));
        else k.lagg(las);
        if (lista) k.lagg(talkOrd("rostRestenIChatten", sprakRef.current));
        setRostSteg("laser");
        return k.slut().then(
          () => {
            if (aktuell()) lyssnaIgen(r);
          },
          (fel) => {
            if (!aktuell()) return;
            // ⛔ Svaret står redan i fältet: samtalet fortsätter som text, och raden säger varför.
            rapporteraFel(fel, { yta: "OpsTalk", steg: "upplasning", varv });
            setRostNotis("rostKundeInteLasas");
            lyssnaIgen(r);
          },
        );
      })
      .catch((fel) => {
        if (!aktuell()) return;
        if (fel === DROJER) {
          rapporteraFel(new Error("TALK: agentens svar kom inte inom taket."), { yta: "OpsTalk", steg: "rost-svar-drojer", ms: ROST_SVAR_MAX_MS, varv });
          rostBesked("rostSvarDrojer");
          return;
        }
        rapporteraFel(fel, { yta: "OpsTalk", steg: "rost-svar", varv });
        rostBesked("rostSvarSaknas");
      });
  };
  /**
   * (#945) Hela svaret i chatten: appens `oppna` öppnar samtalet där, och samtalet med röst avslutas som med Klar. ⛔ AVSLUTAS: den som går till
   * chatten för att läsa ska inte ha en mikrofon som lyssnar under tiden. Ett fel i appens `oppna` rapporteras, och samtalet avslutas ändå.
   */
  const oppnaHelaSvaret = () => {
    const oppna = rost.current?.oppna;
    try {
      oppna?.();
    } catch (fel) {
      rapporteraFel(fel, { yta: "OpsTalk", steg: "rost-oppna" });
    }
    skickaRef.current({ typ: "avbryt" });
  };
  /** Ett tryck stoppar uppläsningen direkt, och mikrofonen lyssnar: den som avbryter vill säga något. */
  const stoppaUpplasning = () => {
    const r = rost.current;
    if (!r || lageRef.current.lage !== "rost") return;
    rostForsok.current += 1;
    stoppaUpplasningen();
    lyssnaIgen(r);
  };
  /**
   * Högtalarknappen (CP 2026-11-18). Av: en pågående uppläsning tystnar och mikrofonen lyssnar, och följande svar visas bara. På: nästa svar
   * läses upp. Valet sparas (`sparaUpplasningPa`) och gäller nästa samtal också.
   */
  const vaxlaUpplasning = () => {
    const pa = !upplasningPaRef.current;
    upplasningPaRef.current = pa;
    setUpplasningPaState(pa);
    sparaUpplasningPa(pa);
    // Läses det upp tystnar det, och mikrofonen lyssnar. Väntar fältet på svaret får väntan gå vidare: svaret visas när det kommer.
    if (!pa && lageRef.current.lage === "rost" && rostStegRef.current === "laser" && rost.current) {
      const r = rost.current;
      rostForsok.current += 1;
      stoppaUpplasningen();
      lyssnaIgen(r);
    }
  };
  const rostStegRef = useRef(rostSteg);
  rostStegRef.current = rostSteg;
  /**
   * ⛔ LÅSER UPP UPPLÄSNINGEN I PERSONENS TRYCK. HYPOTES, INTE MÄTT PÅ EN IPHONE: WebKit på iOS spelar bara upp tal som en gest låst upp, och
   * svaret kommer sekunder efter trycket. Bara där valen finns (`onAgent`), för utan dem finns ingen agent som svarar.
   */
  const forberedUpplasning = () => {
    if (typeof onAgentRef.current !== "function" || !upplasningPaRef.current) return;
    try {
      upplasaren()?.forbered?.();
    } catch (fel) {
      rapporteraFel(fel, { yta: "OpsTalk", steg: "upplasning-forbered" });
    }
  };
  /** (CP 2026-11-18, vågikonen) Nästa stopp lämnar det sagda direkt till `onAgent`, utan meny. Nollas av varje start. */
  const tillAgentenDirekt = useRef(false);
  /** (CP 2026-11-18, vågikonen i agentchatten) Nästa start börjar ett samtal: inget fält fångas som mål. */
  const rostStart = useRef(false);
  const kastaText = () => {
    try {
      for (const g of skapadeIgk()) g?.kasta();
    } catch (fel) {
      rapporteraFel(fel, { yta: "OpsTalk", steg: "kasta-text" });
    }
  };
  const nollaUtskrift = () => {
    utskriftPagar.current = false;
    setUtskrift({ pagar: false, fel: "" });
  };
  const rensa = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const frigor = () => {
    if (mikrofonenUpptagenAv === inspRef) mikrofonenUpptagenAv = null;
  };
  const rensaTak = () => {
    if (tak.current) clearTimeout(tak.current);
    tak.current = null;
  };
  /**
   * ⛔ TAKET LÄSES UR EN REF OCH RÄKNAS FRÅN ATT MIKROFONEN ÄR ÖPPEN (0.93.0). Förut sattes tiden en gång, med det `maxSekunder`
   * som gällde i den `skicka` som råkade starta inspelningen. Väljer personen ett annat mål medan det spelar in, eller väljs
   * målet i samma ögonblick som `direkt()` körs (Ny post, Röstinspelning), visade fältet 10:00 medan inspelningen klipptes vid 2:00.
   * Därför läser både starten och ändringen av taket samma ref.
   *
   * ⛔ KLOCKAN ÄR `mikStart`, INTE TRYCKET. Första versionen räknade från trycket (`startTid`), och mikrofonprompten
   * (`getUserMedia`) kan ta lång tid: en prompt på 30 s gav 90 s ljud i stället för 120, och en på 130 s gav 0,001 s. Taket är
   * en gräns för hur mycket LJUD målet tar emot, så den räknas från att inspelningen faktiskt rullar. Är taket redan passerat när
   * det byts till ett kortare, avslutas inspelningen direkt: målet tar inte emot längre ljud än sitt tak.
   */
  const maxRef = useRef(maxSekunder);
  maxRef.current = maxSekunder;
  const skickaRef = useRef(/** @type {(h: import("../lib/talk.js").Talkhandelse) => void} */ (() => {}));
  const planeraTak = () => {
    if (tak.current) clearTimeout(tak.current);
    const kvar = maxRef.current * 1000 - (Date.now() - mikStart.current);
    tak.current = setTimeout(() => skickaRef.current({ typ: "tak" }), Math.max(0, kvar));
  };

  /**
   * Felrapporten `ingen-text` (0.114.0). ⛔ Ingen text från personen: bara siffror, flaggor och koder. Se `skicka` för vad den svarar på.
   * @param {number} sekunder @param {number} bytes @param {string} [loggInsp] (0.155.0) Inspelarens logg, när det fanns en.
   */
  const rapporteraIngenText = (sekunder, bytes, loggInsp) => {
    const g = omgangsIgk.current;
    const finns = g !== null;
    const diag = finns ? (g.diagnos?.() ?? null) : null;
    const miljo = talkMiljo();
    rapporteraFel(new Error("TALK: det fanns ljud men ingen text."), {
      yta: "OpsTalk",
      steg: "ingen-text",
      // ⛔ (0.155.0) HÄNDELSEFÖRLOPPET FÖRST: igenkänningens och inspelarens händelser med tider, och hur förra omgången på sidan slutade (`talklogg.js`). Appens
      // felmottagare tar ett begränsat antal nycklar i den ordning de står, så det som ska mätas står före det äldre.
      ...(loggInsp !== undefined ? { loggInsp } : {}),
      ...forraFalt(),
      ...(finns ? { loggIgk: diag?.logg ?? "" } : {}),
      sekunder,
      bytes,
      igenkanning: finns,
      utanIgenkanning: finns ? null : igenkanning === true ? (arWebKit() ? "webkit" : "saknas") : "avstangd",
      igenkanningStartade: diag ? diag.startade : null,
      igenkanningStartHandelse: diag ? diag.startHandelse : null,
      igenkanningFelkod: diag ? diag.felkod : null,
      // ⛔ (0.213.0, cllp/lifehub.app#253) Vem som avslutade igenkännaren när felet kom: `webblasaren` eller `egen:` och vägen. `null` utan fel.
      igenkanningAvbrot: diag ? (diag.avbrot ?? null) : null,
      omgang: omgang.current,
      standalone: miljo.standalone,
      userAgent: miljo.userAgent,
      medVal: typeof onAgentRef.current === "function",
      medUtskrift: typeof tillTextRef.current === "function",
      // ⛔ (0.114.0) Omgången körde bara igenkänningen, utan inspelare, och en inspelning i stället har inte begärts än / begärdes.
      baraIgenkanning: barOmgang.current,
    });
  };

  /**
   * ⛔ IGENKÄNNINGEN FÖLL I EN OMGÅNG UTAN INSPELARE (0.114.0, cllp/ops-framework#402). Det finns inget ljud att falla tillbaka på, så fältet
   * säger det och erbjuder "Spela in i stället": en inspelning utan igenkänning (dagens WebKit-väg) som skrivs ut efteråt med `tillText`.
   * Gör ingenting om omgången inte längre lyssnar.
   *
   * ⛔ INGEN ANDRA RAPPORT HÄR (0.213.0, cllp/lifehub.app#253). Den här vägen anropas bara av igenkänningens `onFel`, och igenkänningen har
   * redan rapporterat felet (`igenkanning`) i samma ögonblick, med omgången och förra omgången ur `igenkanningensSammanhang`. Förut skickades
   * också `ingen-text` härifrån, men appens felmottagare skriver asynkront och hålls tills skrivningen är klar (`rapporteraFel`), så den
   * andra raden gick bara till konsolen. Mätt i produktion 2026-11-10 09.10: en rad `igenkanning` med bara `kod=aborted`, ingen `ingen-text`.
   *
   * ⛔ MEN EN EGEN IGENKÄNNING FRÅN APPEN RAPPORTERAR INGENTING SJÄLV (granskningen av 0.213.0). För den skrivs raden här, med steget
   * `igenkanning`, koden den gav och samma sammanhang som ramverkets egen rad (`egenIgenkanning: true`). Annars hade den vägen inte lämnat någon rad.
   * @param {number} mitt
   * @param {string} [kod] Koden igenkänningen gav `onFel`.
   */
  const igenkanningenFoll = (mitt, kod) => {
    const l = lageRef.current.lage;
    if (mitt !== forsok.current || !monterad.current || (l !== "haller" && l !== "lyssnar")) return;
    if (egenIgenkanning.current) {
      const k = typeof kod === "string" && kod ? kod : "okand";
      rapporteraFel(new Error(`Taligenkänningen föll: ${k}`), { yta: "OpsTalk", steg: "igenkanning", kod: k, egenIgenkanning: true, ...igenkanningensSammanhang(true) });
    }
    noteraSlut("fel");
    setReserv(true);
    skicka({ typ: "fel", text: ORD_TALK.felIgenkanning.sv });
  };

  /**
   * ⛔ FÄLTEN SOM IGENKÄNNINGENS EGEN RAPPORT BÄR (0.213.0, cllp/lifehub.app#253), samma mått som `ingen-text`: omgången, förra omgången på
   * sidan, hur länge mikrofonen varit öppen och vilken sorts omgång det var. Läses när felet kommer, inte när omgången startar.
   * ⛔ Ingen text från personen. `userAgent` står inte här: appens rad har redan webbläsaren.
   * @param {boolean} bara
   */
  const igenkanningensSammanhang = (bara) => ({
    omgang: omgang.current,
    ...forraFalt(),
    sekunder: mikStart.current ? Math.round((Date.now() - mikStart.current) / 100) / 10 : 0,
    baraIgenkanning: bara,
    medVal: typeof onAgentRef.current === "function",
    standalone: talkMiljo().standalone,
  });

  /**
   * ⛔ UTSKRIFTEN AV LJUDET NÄR INGEN TEXT HÖRDES (0.114.0, cllp/ops-framework#402). Appens `tillText` får ljudet och svarar med texten.
   * Svaret fyller i fältet (`setText`) och sparas i `senast`, så att ett val som tryckts under tiden kan lämna den. `mitt` är försöket
   * som utskriften hör till: stängs fältet eller börjar en ny omgång medan den arbetar gör ett sent svar ingenting. Ett fel, en tom text
   * och ett svar som inte är en text går till felrapporten och till fältet (`utskrift.fel`), och inget val lämnar något förrän
   * personen trycker igen. Ingen text från personen i rapporten, bara steget.
   * @param {{ blob: Blob, mimeType: string, sekunder: number, text?: string }} post
   * @param {number} mitt
   */
  const skrivUtLjudet = (post, mitt) => {
    const fn = tillTextRef.current;
    if (typeof fn !== "function" || utskriftPagar.current) return;
    utskriftPagar.current = true;
    setUtskrift({ pagar: true, fel: "" });
    /** @param {string} meddelande */
    const misslyckades = (meddelande) => {
      utskriftPagar.current = false;
      setUtskrift({ pagar: false, fel: meddelande });
      // ⛔ (0.226.0) Utan text finns inget att lämna till samtalet: menyn står med felet, och ett tryck på samtalet försöker igen.
      setDirektAv(true);
    };
    Promise.resolve()
      .then(() => fn(post.blob, { mimeType: post.mimeType, sekunder: post.sekunder }))
      .then((svar) => {
        if (mitt !== forsok.current || !monterad.current) return;
        if (typeof svar !== "string") {
          rapporteraFel(new Error(`TALK: tillText ska lösa till en text, fick ${svar === null ? "null" : typeof svar}.`), { yta: "OpsTalk", steg: "utskrift" });
          misslyckades(ORD_TALK.felUtskrift.sv);
          return;
        }
        const ren = svar.trim();
        if (!ren) {
          rapporteraFel(new Error("TALK: utskriften av ljudet gav en tom text."), { yta: "OpsTalk", steg: "utskrift", sekunder: post.sekunder });
          misslyckades(ORD_TALK.felIngenText.sv);
          return;
        }
        // Ordningen är avsiktlig: `senast` först, så att ett val som väntat på texten hittar den när fältet ritar om.
        senast.current = { ...post, text: ren };
        utskriftPagar.current = false;
        setText(ren);
        setUtskrift({ pagar: false, fel: "" });
      })
      .catch((fel) => {
        if (mitt !== forsok.current || !monterad.current) return;
        rapporteraFel(fel, { yta: "OpsTalk", steg: "utskrift" });
        misslyckades(fel instanceof Error && fel.message ? fel.message : ORD_TALK.felUtskrift.sv);
      });
  };

  const skicka = useCallback(
    /** @param {import("../lib/talk.js").Talkhandelse} h */
    (h) => {
      // ⛔ (0.244.0) Varje väg som kan starta en omgång förbereder igenkänningen först: ett tryck (före långtrycket) och en direkt start.
      if (h.typ === "ner" || h.typ === "direkt") forberedIgenkanning(h.typ);
      const fore = lageRef.current.lage;
      const nasta = talkNasta(lageRef.current, h);
      lageRef.current = nasta;
      setTillstand({ lage: nasta.lage, ...(nasta.fel ? { fel: nasta.fel } : {}) });
      // ⛔ (lifehub.app#870 skiva 4) Samtalet med röst lever bara i sina tre lägen. Varje annat läge (Avbryt, ett fel, menyn, ett kvitto)
      // avslutar det. Och mikrofonen öppnas aldrig medan något läses upp: från `rost` till `lyssnar` stoppas uppläsningen först.
      if (rost.current && !ROST_LAGEN.has(nasta.lage)) slutaRost();
      else if (rost.current && fore === "rost" && nasta.lage === "lyssnar") {
        rostForsok.current += 1;
        stoppaUpplasningen();
        setRostSteg("lyssnar");
      }
      if (nasta.lage !== "sparat" && kvittoRef.current) {
        angraForsok.current += 1;
        setKvitto(null);
      }
      if (nasta.gor === "klick") onKlick();
      if (nasta.gor === "kasta") {
        forsok.current += 1;
        rensaTak();
        senast.current = null;
        setKanIgen(false);
        setFramsteg(null);
        setText("");
        setTextFel("");
        nollaUtskrift();
        kastaText();
        // ⛔ (0.155.0) BARA EN OMGÅNG SOM PÅGICK KASTAS I LOGGEN: efter ett lyckat val (Agent, Stäng) kastas fältet också, och då får det inte skriva över hur omgången gick.
        if (fore === "haller" || fore === "lyssnar") noteraSlut("kastad");
        try {
          insp().kasta();
        } catch (fel) {
          rapporteraFel(fel, { yta: "OpsTalk", steg: "kasta" });
        }
        frigor();
      }
      if (nasta.gor === "starta") {
        startTid.current = Date.now();
        mikStart.current = 0;
        setSekunder(0);
        // ⛔ EN NY OMGÅNG BÖRJAR TOM (0.99.0). Förut stod förra omgångens text kvar tills mikrofonen öppnats, och efter ett kvitto
        // (Svara) hade den gamla texten legat kvar under den nya frågan i den tid mikrofonprompten tog.
        setText("");
        setTextFel("");
        nollaUtskrift();
        setReserv(false);
        // ⛔ (0.226.0) Varje ny omgång börjar med appens `samtalet.direkt`: Något annat gällde den förra.
        setDirektAv(false);
        // (CP 2026-11-18) Vågikonen gäller den omgång där den trycktes, och ett samtal fångar inget fält.
        tillAgentenDirekt.current = false;
        const borjarSamtal = rostStart.current || Boolean(rost.current);
        rostStart.current = false;
        /*
         * ⛔ VILKEN SORTS OMGÅNG (0.114.0, cllp/ops-framework#402). TALK med valen (`onAgent`) på WebKit kör BARA igenkänningen och startar
         * ingen inspelare: de två slogs om mikrofonen (#253), och det var därför iPhone och iPad inte fick någon levande text och aldrig
         * de snabba valen. Med en enda som lyssnar finns inget att slåss om. Texten växer fram, och valen kommer direkt vid Klar. Faller
         * igenkänningen eller blir texten tom säger fältet det och erbjuder "Spela in i stället" (`reservNasta`), som kör inspelningen
         * utan igenkänning.
         * ⛔ BARA INSPELNING (dagens WebKit-väg) i tre fall: ett låst mål (Biblioteket, Röstinspelning: `laastStart`, eftersom där behövs
         * ljudet), en app utan `onAgent` (inga val, och ljudet är det som lämnas), och "Spela in i stället". Utanför WebKit (Chrome)
         * ändras inget: igenkänning och inspelning samtidigt.
         */
        const laast = laastStart.current;
        const reservStart = reservNasta.current;
        laastStart.current = false;
        reservNasta.current = false;
        // ⛔ (0.230.0, #602) Fältet där markören stod vid trycket, bara för den här omgången. Fångsten förbrukas av varje start (en gammal får aldrig
        // leva vidare till nästa), och "Spela in i stället" är samma omgång som den som föll: där ligger fältet kvar.
        const vidTrycket = tagFangst();
        const fangst = uttryckligtFalt.current ?? vidTrycket;
        uttryckligtFalt.current = null;
        if (!reservStart) setFalt(!laast && !borjarSamtal && typeof onAgentRef.current === "function" ? fangst : null);
        // ⛔ (0.218.0) `kanLyssna`: en igenkänning appen gett kan säga att den inte lyssnar i en viss sorts omgång. Se `kanLyssnaI`.
        // ⛔ EN FRÅGA PER KANDIDAT OCH OMGÅNG (granskningen av 0.218.0): förut frågades WebKit-kandidaten två gånger, för valet av väg och
        // för omgången. En igenkänning som svarade ja och sedan nej gav en ren igenkänningsomgång utan igenkänning, och ett kast rapporterades två gånger.
        // ⛔ (0.227.0) Också ett textfält med `baraIgenkanning`, utan valen: samma omgång som TALK, så att telefonens igenkänning lyssnar.
        const webbKandidat = !laast && !reservStart && baraTillaten() && arWebKit() ? igk(true) : null;
        /** Kandidater som kastat i den här omgången: de frågas inte igen, och kastet rapporteras en gång. */
        const kastade = new Set();
        const fraga = (/** @type {import("../lib/talk.js").Igenkanning | null | undefined} */ g, /** @type {boolean} */ baraIgk) => {
          if (g && kastade.has(g)) return false;
          return kanLyssnaI(g, baraIgk, true, () => kastade.add(g));
        };
        const bara = fraga(webbKandidat, true);
        barOmgang.current = bara;
        // ⛔ En ny omgång börjar stilla: förra omgångens puls får inte följa med in i den här.
        sistaLangd.current = 0;
        vagorna().nolla();
        const kandidat = bara ? webbKandidat : igk();
        omgangsIgk.current = bara || fraga(kandidat, false) ? kandidat : null;
        setOmgangsText(omgangsIgk.current !== null);
        if (mikrofonenUpptagenAv && mikrofonenUpptagenAv !== inspRef) {
          // ⛔ (0.213.0, cllp/lifehub.app#253) RAPPORTERAS. Förut stod felet bara i fältet: en omgång som aldrig startade lämnade ingen rad,
          // och CP:s försök 2026-11-10 09.40 lämnade ingen rad alls. Det här är en av vägarna det kan ha varit.
          rapporteraFel(new Error("TALK: mikrofonen hölls av en annan inspelning på sidan, och omgången startade inte."), {
            yta: "OpsTalk",
            steg: "upptagen",
            // Omgången räknas inte upp: den här startade aldrig. Förra omgången på sidan läses direkt, som vid en start.
            omgang: omgang.current,
            ...(forraOmgangen() ?? { forra: "ingen", forraLogg: "" }),
            baraIgenkanning: bara,
          });
          skicka({ typ: "fel", text: TALK_UPPTAGEN });
          return;
        }
        mikrofonenUpptagenAv = inspRef;
        forsok.current += 1;
        const mitt = forsok.current;
        omgang.current += 1;
        forraVidStart.current = forraOmgangen();
        forraIgenkanning.current = null;
        rensaTak();
        /*
         * ⛔ FÖRRA OMGÅNGENS IGENKÄNNING ÄR AVSLUTAD INNAN MIKROFONEN ÖPPNAS (0.107.0, lifehub.app#253). `slapp` gör `abort()` och väntar
         * på `end`, med ett tak (`IGENKANNING_SLAPP_MS`), så att en igenkännare som inte säger `end` inte hänger fältet. Den nya
         * igenkännaren startas först när mikrofonen är öppen, nedan, och då är den förra alltså också borta. Hypotesen och skälet står
         * vid `slapp` i lib/talk.js.
         */
        /*
         * ⛔ INGEN VÄNTAN NÄR INGET ÄR KVAR: då öppnas mikrofonen i samma tryck som förut, synkront i händelsen. Bara när förra
         * igenkännaren inte sagt `end` lämnar `slapp` ett löfte. Ett fel i `slapp` stoppar aldrig inspelningen.
         */
        /** @type {import("../lib/talk.js").Igenkanningsslut | null | Promise<import("../lib/talk.js").Igenkanningsslut | null>} */
        let forraSlut = null;
        try {
          // Båda igenkännarna (0.114.0): förra omgången kan ha kört den ena, och den här den andra.
          const slut = skapadeIgk().map((g) => (typeof g.slapp === "function" ? g.slapp() : null));
          forraSlut = slut.some((x) => x && typeof (/** @type {any} */ (x).then) === "function")
            ? Promise.all(slut).then((alla) => alla.find(Boolean) ?? null)
            : (slut.find(Boolean) ?? null);
        } catch (fel) {
          rapporteraFel(fel, { yta: "OpsTalk", steg: "slapp-text" });
        }
        /** @param {import("../lib/talk.js").Igenkanningsslut | null} slut */
        const oppna = (slut) => {
          // Ett avbrutet försök öppnar ingen mikrofon. Spärren släpptes av den väg som avbröt det.
          if (mitt !== forsok.current || !monterad.current) return Promise.resolve(false);
          forraIgenkanning.current = slut;
          // ⛔ BARA IGENKÄNNING: ingen mikrofon öppnas av oss, och igenkänningen ber webbläsaren om den själv.
          return (bara ? Promise.resolve() : insp().starta()).then(() => true);
        };
        (forraSlut && typeof (/** @type {any} */ (forraSlut).then) === "function"
          ? /** @type {Promise<import("../lib/talk.js").Igenkanningsslut | null>} */ (forraSlut)
              .catch((fel) => {
                rapporteraFel(fel, { yta: "OpsTalk", steg: "slapp-text" });
                return null;
              })
              .then(oppna)
          : oppna(/** @type {import("../lib/talk.js").Igenkanningsslut | null} */ (forraSlut))
        )
          .then((startad) => {
            if (startad === false) return;
            if (mitt === forsok.current && monterad.current) {
              mikStart.current = Date.now();
              setSekunder(0);
              planeraTak();
              // ⛔ TEXTEN BÖRJAR NÄR MIKROFONEN ÄR ÖPPEN, inte vid trycket. Ett fel här stoppar aldrig inspelningen.
              setText("");
              senasteText.current = "";
              try {
                omgangsIgk.current?.starta({
                  sprak: igenkanningensSprak(sprakRef.current),
                  onText: (t) => {
                    if (mitt === forsok.current && monterad.current) {
                      // Ny text är en puls, så hög som hur mycket som kom. Bara i en omgång utan inspelare: annars är det inspelaren som matar.
                      if (bara && t !== "" && t.length !== sistaLangd.current) vagorna().text(Math.max(1, Math.abs(t.length - sistaLangd.current)));
                      sistaLangd.current = t.length;
                      senasteText.current = t;
                      setText(t);
                    }
                  },
                  ...(bara
                    ? {
                        onLjud: (/** @type {"ljud" | "tal" | "tystnad"} */ typ) => {
                          if (mitt !== forsok.current || !monterad.current) return;
                          if (typ === "ljud") vagorna().ljud();
                          else if (typ === "tal") vagorna().tal();
                          else vagorna().tystnad();
                        },
                      }
                    : {}),
                  // ⛔ (0.244.0) Igenkänningen hörde själv att personen pratat klart: i ett röstsamtal går det sagda vidare direkt (se `rostSlut`).
                  onSlut: () => {
                    if (mitt === forsok.current && monterad.current) rostSlutRef.current();
                  },
                  // ⛔ (0.213.0) Igenkänningens rapport bär omgången och förra omgången, så att den räcker ensam (se `igenkanningenFoll`).
                  sammanhang: () => igenkanningensSammanhang(bara),
                  // ⛔ Ett fel härifrån får aldrig vara tyst (regel 5): fältet säger att texten uteblir, och ljudet spelas in ändå.
                  // (0.114.0) I en omgång utan inspelare spelas inget in: då säger fältet det och erbjuder "Spela in i stället".
                  onFel: (/** @type {string} */ kod) => {
                    if (mitt !== forsok.current || !monterad.current) return;
                    if (bara) igenkanningenFoll(mitt, kod);
                    else setTextFel(TALK_TEXTFEL);
                  },
                });
              } catch (fel) {
                rapporteraFel(fel, { yta: "OpsTalk", steg: "starta-text" });
              }
              return;
            }
            // ⛔ Ett avbrutet eller avmonterat försök vars mikrofon öppnades efteråt. Står ett nyare försök och spelar in rör vi
            // inte inspelaren: webbläsarens inspelare stänger själv en ström som öppnats för ett avbrutet försök. Annars
            // stängs den här, så att den inte spelar in i bakgrunden.
            const l = lageRef.current.lage;
            if (!monterad.current || (l !== "haller" && l !== "lyssnar")) {
              try {
                insp().kasta();
              } catch (fel) {
                rapporteraFel(fel, { yta: "OpsTalk", steg: "kasta" });
              }
            }
          })
          .catch((fel) => {
            // Ett gammalt försök har redan släppt spärren och visat sitt. Ett nytt försök kan äga den nu.
            // ⛔ Spärren släpps av felet självt: "fel" under håll eller lyssnar ger "kasta", och den grenen släpper den.
            if (mitt !== forsok.current || !monterad.current) return;
            noteraSlut("fel", "");
            // ⛔ (0.213.0, cllp/lifehub.app#253) RAPPORTERAS. Förut stod felet bara i fältet: en väg utan rad.
            // ⛔ UTOM EN NEKAD MIKROFON (granskningen av 0.213.0): `NotAllowedError` är personens val (eller webbläsarens inställning), inget fel i appen.
            // Fältet säger det ändå (`talkFeltext`), och en rad för varje nej hade dränkt de rader som är fel.
            if (!(fel && typeof fel === "object" && /** @type {any} */ (fel).name === "NotAllowedError")) {
              rapporteraFel(fel, { yta: "OpsTalk", steg: "starta", omgang: omgang.current, ...forraFalt(), baraIgenkanning: bara });
            }
            skicka({ typ: "fel", text: talkFeltext(fel) });
          });
      }
      /**
       * @param {{ blob: Blob, mimeType: string, sekunder: number, text?: string }} post
       */
      const lamna = (post) => {
        satMal("talk");
        setFramsteg(null);
        const rapportera = (/** @type {number} */ andel) => {
          if (!monterad.current) return;
          const n = Number(andel);
          if (!Number.isFinite(n)) return;
          setFramsteg(Math.min(1, Math.max(0, n)));
        };
        return Promise.resolve()
          .then(() => onTalk(post.blob, { mimeType: post.mimeType, sekunder: post.sekunder, rapportera, ...(post.text ? { text: post.text } : {}) }))
          .then((svar) => {
            if (!monterad.current) return;
            senast.current = null;
            setKanIgen(false);
            /** @type {{ text: string, angra: (() => Promise<void>) | null } | null} */
            let k = null;
            try {
              k = talkKvitto(svar);
            } catch (fel) {
              // ⛔ INTE FÖRSÖK IGEN. Appen har redan gjort det den skulle, och ett nytt försök hade gjort det två gånger.
              // Felet är appens och går till felrapporten. Personen får det som är sant: att det sparades.
              rapporteraFel(fel, { yta: "OpsTalk", steg: "kvitto" });
            }
            if (k) {
              angraForsok.current += 1;
              setKvitto({ ...k, status: "visas" });
            }
            skicka({ typ: "klar" });
          })
          .catch((fel) => {
            if (!monterad.current) return;
            rapporteraFel(fel, { yta: "OpsTalk", steg: "skicka" });
            skicka({ typ: "fel", text: fel instanceof Error && fel.message ? fel.message : ORD_TALK.felSpara.sv });
          });
      };
      /**
       * Agent (0.105.0): det sagda till appens `onAgent`. ⛔ FÄLTET STÄNGS NÄR APPEN SVARAT, för appen tar över (chatten öppnas). Ett
       * fel tar fältet tillbaka till valen med texten och felet (`agentFel`), så att personen kan välja Meddelande eller Ärende i
       * stället, och ett nytt tryck på Agent går hit igen, aldrig till `onTalk`.
       * @param {{ blob: Blob, mimeType: string, sekunder: number, text?: string }} post
       */
      const lamnaTillAgent = (post) => {
        satMal("agent");
        const mottagare = onAgentRef.current;
        return Promise.resolve()
          .then(() => {
            if (typeof mottagare !== "function") throw new Error(ORD_TALK.felAgent.sv);
            return mottagare(post.text ?? "");
          })
          .then((svar) => {
            if (!monterad.current) return;
            senast.current = null;
            setKanIgen(false);
            // ⛔ (lifehub.app#870 skiva 4) Ett svar att läsa upp: fältet står kvar och pratar tillbaka.
            const r = talkrostUr(svar);
            if (r) startaRost(r, 1);
            else skicka({ typ: "lamnat" });
          })
          .catch((fel) => {
            if (!monterad.current) return;
            rapporteraFel(fel, { yta: "OpsTalk", steg: "agent" });
            skicka({ typ: "agentFel", text: fel instanceof Error && fel.message ? fel.message : ORD_TALK.felAgent.sv });
          });
      };
      /**
       * Samtalet (0.226.0, cllp/ops-framework#592): det sagda till appens `samtalet.onText`, samma mönster som Agent. ⛔ FÄLTET STÄNGS NÄR
       * LÖFTET LÖSER SIG, för appen har tagit emot det i tråden. Ett fel tar fältet tillbaka till menyn med texten och felet (`samtaletFel`),
       * och direktläget slås av för omgången: ett nytt Klar finns inte, och menyn är vägen vidare, med samtalet först.
       * @param {{ blob: Blob, mimeType: string, sekunder: number, text?: string }} post
       */
      const lamnaTillSamtalet = (post) => {
        satMal("samtalet");
        const mottagare = samtaletRef.current?.onText;
        return Promise.resolve()
          .then(() => {
            if (typeof mottagare !== "function") throw new Error(ORD_TALK.felSamtalet.sv);
            return mottagare(post.text ?? "");
          })
          .then((svar) => {
            if (!monterad.current) return;
            senast.current = null;
            setKanIgen(false);
            // ⛔ (lifehub.app#870 skiva 4) En öppen tråd med agenten svarar på samma sätt som Agent.
            const r = talkrostUr(svar);
            if (r) startaRost(r, 1);
            else skicka({ typ: "lamnat" });
          })
          .catch((fel) => {
            if (!monterad.current) return;
            rapporteraFel(fel, { yta: "OpsTalk", steg: "samtalet" });
            setDirektAv(true);
            skicka({ typ: "samtaletFel", text: fel instanceof Error && fel.message ? fel.message : ORD_TALK.felSamtalet.sv });
          });
      };
      /**
       * (lifehub.app#870 skiva 4) Ett varv i samtalet med röst: det sagda till `vidare`, utan meny. Fältet säger appens `skickarText` medan det
       * lämnas. Löser det till en ny `Talkrost` läses nästa svar upp, annars stängs fältet som efter Agent. ⛔ FALLER DET står menyn med det
       * sagda och felet (`agentFel`), och samtalet med röst är slut: personen väljer själv, som när Agent föll.
       * @param {Rostsamtal} r
       * @param {{ blob: Blob, mimeType: string, sekunder: number, text?: string }} post
       */
      const lamnaIRosten = (r, post) => {
        satMal("agent");
        Promise.resolve()
          .then(() => r.vidare(post.text ?? ""))
          .then((svar) => {
            if (!monterad.current || rost.current !== r) return;
            senast.current = null;
            setKanIgen(false);
            const nasta = talkrostUr(svar);
            if (nasta) startaRost(nasta, r.varv + 1);
            else skicka({ typ: "lamnat" });
          })
          .catch((fel) => {
            if (!monterad.current || rost.current !== r) return;
            rapporteraFel(fel, { yta: "OpsTalk", steg: "rost-vidare", varv: r.varv });
            skicka({ typ: "agentFel", text: fel instanceof Error && fel.message ? fel.message : ORD_TALK.felAgent.sv });
          });
      };
      /**
       * Anteckning (0.114.0, cllp/ops-framework#402): det sagda till appens `onAnteckning`, samma mönster som Agent. ⛔ FÄLTET STÄNGS NÄR
       * LÖFTET LÖSER SIG, och ett fel tar fältet tillbaka till valen med texten och felet (`anteckningFel`): en anteckning som inte
       * sparades får aldrig se ut som en som gjorde det. Statusen medan den sparas är TALK:s eget "Sparar…", inte appens `skickarText`
       * ("Agenten arbetar…" hade varit osant).
       * @param {{ blob: Blob, mimeType: string, sekunder: number, text?: string }} post
       */
      const lamnaTillAnteckning = (post) => {
        satMal("anteckning");
        const mottagare = onAnteckningRef.current;
        return Promise.resolve()
          .then(() => {
            if (typeof mottagare !== "function") throw new Error(ORD_TALK.felAnteckning.sv);
            return mottagare(post.text ?? "");
          })
          .then((svar) => {
            if (!monterad.current) return;
            senast.current = null;
            setKanIgen(false);
            // ⛔ ETT KVITTO I STÄLLET FÖR ATT FÄLTET BARA STÄNGS (0.115.0, cllp/lifehub.app#345). CP: "när jag trycker på anteckningar ... är det
            // bra om den säger att det blir en bekräftelse på att den sparade". Samma väg som andra kvitton: läget `sparat`, Stäng. ⛔ EN
            // FELFORMAD LÄNK GÖR INTE ANTECKNINGEN OSPARAD: den är redan sparad, så felet går till felrapporten och kvittot visas utan länk.
            /** @type {{ href: string, etikett: string } | null} */
            let lank = null;
            try {
              const l = talkAnteckningsLank(svar);
              if (l) lank = { href: l.href, etikett: l.etikett ?? talkOrd("oppnaAnteckningen", sprakRef.current) };
            } catch (fel) {
              rapporteraFel(fel, { yta: "OpsTalk", steg: "anteckning-lank" });
            }
            angraForsok.current += 1;
            setKvitto({ text: talkOrd("anteckningSparad", sprakRef.current), angra: null, status: "visas", ...(lank ? { lank } : {}) });
            skicka({ typ: "klar" });
          })
          .catch((fel) => {
            if (!monterad.current) return;
            rapporteraFel(fel, { yta: "OpsTalk", steg: "anteckning" });
            skicka({ typ: "anteckningFel", text: fel instanceof Error && fel.message ? fel.message : ORD_TALK.felAnteckning.sv });
          });
      };
      if (nasta.gor === "agent" || nasta.gor === "anteckning" || nasta.gor === "samtalet") {
        const post = senast.current;
        if (!post?.text) {
          skicka({ typ: "fel", text: ORD_TALK.felIngetKvar.sv });
          return;
        }
        if (nasta.gor === "agent") lamnaTillAgent(post);
        else if (nasta.gor === "samtalet") lamnaTillSamtalet(post);
        else lamnaTillAnteckning(post);
        return;
      }
      if (nasta.gor === "skicka" || nasta.gor === "igen") {
        forsok.current += 1;
        const mitt = forsok.current;
        rensaTak();
        setFramsteg(null);
        if (nasta.gor === "igen") {
          const post = senast.current;
          if (!post) {
            skicka({ typ: "fel", text: ORD_TALK.felIngetKvar.sv });
            return;
          }
          if (senastMal.current === "agent") lamnaTillAgent(post);
          else if (senastMal.current === "samtalet") lamnaTillSamtalet(post);
          else if (senastMal.current === "anteckning") lamnaTillAnteckning(post);
          else lamna(post);
          return;
        }
        // ⛔ TEXTEN OCH LJUDET STOPPAS SAMTIDIGT. Texten följer med bara om igenkänningen var hel hela vägen.
        // Om igenkänningen föll när den stoppades. Då är tom text ett fel och inte tystnad (granskningen av 0.244.1, P2).
        let igkFoll = false;
        const texten = Promise.resolve()
          .then(() => omgangsIgk.current?.stoppa() ?? "")
          .catch((fel) => {
            igkFoll = true;
            rapporteraFel(fel, { yta: "OpsTalk", steg: "stoppa-text" });
            return "";
          })
          .finally(() => forberedIgenkanning("efter-omgang"));
        const bara = barOmgang.current;
        // I en omgång utan inspelare finns inget ljud: bara klockan, och en tom blob som aldrig lämnas till appen.
        /** @type {Promise<{ blob: Blob, mimeType: string, sekunder: number, diagnos?: import("../lib/talk.js").Inspelningsdiagnos }>} */
        const ljudet = bara
          ? Promise.resolve({ blob: new Blob([]), mimeType: "", sekunder: mikStart.current ? Math.round((Date.now() - mikStart.current) / 100) / 10 : 0 }).finally(frigor)
          : insp().stoppa().finally(frigor);
        Promise.all([ljudet, texten])
          .then(([ljud, hord]) => {
            if (mitt !== forsok.current || !monterad.current) return;
            /*
             * ⛔ TYSTNAD I ETT RÖSTSAMTAL AVSLUTAR SAMTALET, UTAN FEL (0.244.1, cllp/lifehub.app#896). CP:s video 2026-11-19 22.08: efter
             * ett svar lyssnade TALK igen, han sa ingenting och tryckte Klar, och fältet visade "Inget tal hördes i inspelningen" och en meny
             * med sju knappar. Ett samtal där personen inte har något mer att säga är slut, inte ett fel. Samma besked som när tystnaden
             * gått ut (`rostIngetHordes`), och ingen felrapport: inget gick fel. Bara i ett röstsamtal som inte bytts till menyn (Något annat).
             *
             * ⛔ BARA BELAGD TYSTNAD (granskningen av 0.244.1, P2). Tom text är inte alltid tystnad: igenkänningen kan ha fallit, eller uteblivit
             * medan inspelaren fick tal. Då finns ljud att rädda, och vägen nedanför bevarar det och erbjuder utskrift. Tystnad är belagd när
             * igenkänningen inte föll och inget ljud finns att rädda: en omgång utan inspelare, en tom inspelning, eller en nivåmätare som aldrig
             * kom över tystnadsgränsen (`barTystnad`). Utan mätare (WebKit) och med ljud är det inte belagt, och ljudet går den vanliga vägen.
             */
            const ingetLjud = bara || !(ljud.blob && ljud.blob.size > 0) || barTystnad(ljud.diagnos?.toppNiva);
            if (rost.current && !direktAvRef.current && !(typeof hord === "string" && hord.trim()) && !igkFoll && ingetLjud) {
              noteraSlut("tyst", ljud.diagnos?.logg ?? "");
              senast.current = null;
              setKanIgen(false);
              setText("");
              tillAgentenDirekt.current = false;
              rostBesked("rostIngetHordes");
              return undefined;
            }
            /*
             * ⛔ EN OMGÅNG UTAN INSPELARE SOM INTE GAV TEXT (0.114.0, cllp/ops-framework#402): tom text, eller en app som under tiden slutat
             * ge `onAgent` (då skulle en tom blob gå till `onTalk`). Inget ljud finns. Fältet säger det med "Spela in i stället", och
             * felet går till felrapporten med `ingen-text` och igenkänningens felkod (`no-speech` när det bara var tyst).
             */
            // ⛔ (0.227.0) Med `baraIgenkanning` går texten vidare till `lamna` också utan `onAgent`: fältet skriver in det sagda.
            if (bara && (!hord || !baraTillaten())) {
              rapporteraIngenText(ljud.sekunder, 0);
              noteraSlut("tomt");
              senast.current = null;
              setKanIgen(false);
              setText("");
              setReserv(true);
              skicka({ typ: "fel", text: ORD_TALK.felIgenkanning.sv });
              return undefined;
            }
            /*
             * ⛔ TOM TEXT OCH TOMT LJUD SKICKAS ALDRIG (lifehub.app#253). Förut gick 0 byte och ingen text till appen ändå, appen
             * skickade dem till sin server, och fältet visade serverns "Inget ljud kom fram. Försök igen." Försök igen lämnade sedan
             * samma 0 byte en gång till. Nu stannar det här: inget anrop, fältet säger vad som hände (`TALK_INGET_LJUD`), och Spela in
             * igen startar en ny omgång. Det som sågs om strömmen går
             * till felrapporten, eftersom orsaken på iOS är en hypotes som bara en riktig telefon kan avgöra (regel 3).
             */
            if (!hord && !(ljud.blob && ljud.blob.size > 0)) {
              // ⛔ (0.155.0) Inspelarens logg får sitt eget namn (`loggInsp`) och igenkänningens sitt (`loggIgk`), så att de inte kan förväxlas när båda kört (Chrome).
              const { logg: loggInsp = "", ...inspDiagnos } = ljud.diagnos ?? {};
              noteraSlut("tomt", loggInsp);
              rapporteraFel(new Error("TALK: inspelningen gav inget ljud och ingen text, och inget skickades."), {
                yta: "OpsTalk",
                steg: "tomt-ljud",
                // ⛔ (0.155.0) HÄNDELSEFÖRLOPPET FÖRST, se `ingen-text`. Inspelarens (`loggInsp`) och igenkänningens (`loggIgk`, bara när en igenkänning kört) logg har var sitt namn.
                loggInsp,
                ...forraFalt(),
                ...(omgangsIgk.current !== null ? { loggIgk: igenkanningensLogg() } : {}),
                sekunder: ljud.sekunder,
                igenkanning: omgangsIgk.current !== null,
                // ⛔ (0.107.0) Omgången och hur förra igenkänningen slutade. `null` för förra igenkänningen betyder att ingen fanns.
                omgang: omgang.current,
                forraIgenkanningHann: forraIgenkanning.current ? forraIgenkanning.current.hann : null,
                forraIgenkanningMs: forraIgenkanning.current ? forraIgenkanning.current.ms : null,
                ...inspDiagnos,
              });
              senast.current = null;
              setKanIgen(false);
              setText("");
              skicka({ typ: "fel", text: TALK_INGET_LJUD });
              return undefined;
            }
            /*
             * ⛔ LJUD UTAN TEXT MÄTS (0.114.0, cllp/ops-framework#402). CP 2026-10-17, iPhone: han pratade in och hamnade direkt i
             * chatten utan att få välja. Varför telefonens text uteblev var inte mätt, och felrapporten skickades bara när varken ljud
             * eller text fanns, så det här fallet syntes aldrig. Nu går det till felrapporten med det som skiljer orsakerna åt: fanns
             * en igenkänning, startade den, hur slutade den (felkod, också `no-speech` och `aborted`), omgången, om sidan körs från
             * hemskärmen och webbläsaren. ⛔ Ingen text från personen. `utanIgenkanning` säger varför ingen fanns: avstängd av appen,
             * WebKit (Safari och alla webbläsare på iOS, se `arWebKit`) eller saknas i webbläsaren.
             */
            /*
             * ⛔ BARA TYSTNAD SKICKAS ALDRIG (cllp/lifehub.app#539). QA 2026-10-31: en tyst inspelning gav en påhittad mening från
             * modellen ("Hej! Jag ville bara säga ...") som gick att skicka. Mätaren såg aldrig något över tystnadsgränsen, så inget
             * lämnas till appen och fältet säger vad som hände. Utan mätare (WebKit) är `toppNiva` null och servern avgör.
             */
            if (!hord && barTystnad(ljud.diagnos?.toppNiva)) {
              noteraSlut("tyst", ljud.diagnos?.logg ?? "");
              senast.current = null;
              setKanIgen(false);
              setText("");
              skicka({ typ: "fel", text: TALK_INGET_TAL });
              return undefined;
            }
            if (!hord) rapporteraIngenText(ljud.sekunder, ljud.blob.size, ljud.diagnos?.logg ?? "");
            noteraSlut(hord ? "text" : "ljud", bara ? undefined : (ljud.diagnos?.logg ?? igenkanningensLogg()));
            /*
             * ⛔ ÖVERLÄMNINGEN SIST TAS BORT (#945, `utanSlutord`): "Gruppera per projekt, över till dig" ger agenten "Gruppera per projekt". Bara där
             * valen finns (`onAgent`), för det är där orden betyder att turen är slut. "tack" står kvar, och texten töms aldrig: "Tack. Klar." är
             * fortfarande en avslutning (`arKlarfras`) nedan.
             */
            const sagt = hord && typeof onAgentRef.current === "function" ? utanSlutord(hord) : hord;
            const post = { blob: ljud.blob, mimeType: ljud.mimeType, sekunder: ljud.sekunder, ...(sagt ? { text: sagt } : {}) };
            setText(sagt);
            senast.current = post;
            setKanIgen(true);
            // ⛔ MED AGENT VÄLJER PERSONEN (0.105.0): det sagda står i fältet med valen, och inget lämnas förrän hen tryckt.
            // (0.114.0) OCKSÅ NÄR INGEN TEXT HÖRDES: valen står ändå, direkt. Förut gick ljudet då till `onTalk` och appen skickade det
            // vidare till agenten, alltså valde appen åt personen. Texten skrivs ut av appens `tillText` (om den finns) medan valen väntar.
            if (typeof onAgentRef.current === "function") {
              /*
               * ⛔ ETT VARV I SAMTALET MED RÖST (lifehub.app#870 skiva 4): det sagda går till samtalet utan meny, och en avslutande fras
               * ("klar", "tack", "det var allt") stänger fältet. Utan text, eller när personen tryckt Något annat, står menyn som förut.
               */
              /*
               * ⛔ VÅGIKONEN (CP 2026-11-18): det sagda blir den första frågan och går direkt till `onAgent`, utan meny, som ett tryck på Agent.
               * Hördes inget står menyn som förut, med utskriften: det finns ingen fråga att ställa.
               */
              if (tillAgentenDirekt.current && hord) {
                tillAgentenDirekt.current = false;
                lamnaTillAgent(post);
                return undefined;
              }
              tillAgentenDirekt.current = false;
              const r = rost.current;
              if (r && hord && !direktAvRef.current) {
                if (arKlarfras(hord)) {
                  senast.current = null;
                  setKanIgen(false);
                  skicka({ typ: "lamnat" });
                } else lamnaIRosten(r, post);
                return undefined;
              }
              satMal("agent");
              if (!hord) {
                if (typeof tillTextRef.current === "function") skrivUtLjudet(post, mitt);
                else {
                  setUtskrift({ pagar: false, fel: ORD_TALK.felIngenText.sv });
                  // ⛔ (0.226.0) Ingen text och ingen utskrift: inget kan lämnas till samtalet, så menyn står med beskedet.
                  setDirektAv(true);
                }
              }
              skicka({ typ: "hort" });
              return undefined;
            }
            return lamna(post);
          })
          .catch((fel) => {
            if (mitt !== forsok.current || !monterad.current) return;
            rapporteraFel(fel, { yta: "OpsTalk", steg: "stoppa" });
            skicka({ typ: "fel", text: fel instanceof Error && fel.message ? fel.message : ORD_TALK.felAvsluta.sv });
          });
      }
    },
    [onKlick, onTalk, maxSekunder],
  );

  const spelarIn = tillstand.lage === "haller" || tillstand.lage === "lyssnar";
  useEffect(() => {
    if (!spelarIn) return undefined;
    const id = setInterval(() => {
      // Sekunderna är inspelad tid: noll medan mikrofonprompten väntar.
      setSekunder(mikStart.current ? Math.max(0, Math.floor((Date.now() - mikStart.current) / 1000)) : 0);
    }, 250);
    return () => clearInterval(id);
  }, [spelarIn]);

  skickaRef.current = skicka;
  /**
   * ⛔ TYSTNADEN AVSLUTAR ETT VARV (lifehub.app#870 skiva 4). Igenkänningen är `continuous` och slutar aldrig själv, så utan det här hade
   * personen fått trycka Klar varje gång, och det är skärmen samtalet skulle ta bort. Har något sagts går det vidare när det varit tyst
   * `ROST_TYSTNAD_MS`. Har inget sagts slutar samtalet efter `ROST_INGET_TAL_MS`, med ett besked. Bara när omgången har text (`omgangsText`):
   * en ren inspelning visar ingen text att vänta på, och där trycker personen Klar som förut.
   */
  const rostLyssnar = tillstand.lage === "lyssnar" && rostSteg === "lyssnar" && omgangsText === true;
  const rostHarText = text.trim() !== "";
  /**
   * ⛔ IGENKÄNNINGEN SÄGER ATT PERSONEN ÄR KLAR (0.244.0, cllp/lifehub.app#896). Samma steg som tystnaden nedan, utan att vänta `ROST_TYSTNAD_MS`.
   * Bara i ett röstsamtal som lyssnar och har text: i en vanlig omgång bestämmer personen själv när den är klar, och utan text finns inget att skicka.
   */
  const rostSlutRef = useRef(() => {});
  rostSlutRef.current = () => {
    // ⛔ TEXTEN UR REFEN, INTE UR `rostHarText`: slutet kommer ofta i samma ögonblick som sista ordet, före renderingen som visar det.
    if (!rostLyssnar || senasteText.current.trim() === "" || lageRef.current.lage !== "lyssnar" || !rost.current) return;
    skickaRef.current({ typ: "skicka" });
  };
  useEffect(() => {
    if (!rostLyssnar) return undefined;
    const id = setTimeout(() => {
      if (lageRef.current.lage !== "lyssnar" || !rost.current) return;
      if (rostHarText) skickaRef.current({ typ: "skicka" });
      else rostBesked("rostIngetHordes");
    }, rostHarText ? ROST_TYSTNAD_MS : ROST_INGET_TAL_MS);
    return () => clearTimeout(id);
    // `text` startar om väntan vid varje nytt ord. `rostBesked` läser bara refar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rostLyssnar, rostHarText, text]);
  /**
   * ⛔ SLUTORD AVSLUTAR TUREN (cllp/lifehub.app#945, `slutordSist`). CP 2026-11-22: "Vidare skulle jag kunna säga med ord om när jag är klar så att
   * jag slipper klicka på att vara klar." Står "klar", "tack" eller "över till dig" sist i det sagda skickas turen när ordet stått kvar
   * `SLUTORD_VANTA_MS`, som ett tryck på Klar: i första turen också, där ingen tystnad räknas, och i ett röstsamtal före tystnaden.
   * Bara med text (`omgangsText`): en ren inspelning har inga ord att lyssna efter. Bara där valen finns (`onAgent`): diktering utan agent
   * avslutas fortfarande av personen själv. Texten läses ur refen när väntan är över, så att ett ord som igenkänningen hunnit rätta inte
   * skickar något.
   */
  const slutordLyssnar = (tillstand.lage === "lyssnar" || tillstand.lage === "haller") && omgangsText === true && typeof onAgent === "function";
  const slutordHort = slutordLyssnar && slutordSist(text);
  useEffect(() => {
    if (!slutordHort) return undefined;
    const id = setTimeout(() => {
      const l = lageRef.current.lage;
      if ((l === "lyssnar" || l === "haller") && slutordSist(senasteText.current)) skickaRef.current({ typ: "skicka" });
    }, SLUTORD_VANTA_MS);
    return () => clearTimeout(id);
  }, [slutordHort, text]);
  // ⛔ (0.244.0) Appens igenkänning förbereds när fältet monteras, så att första trycket inte väntar på en nyckel och en anslutning.
  useEffect(() => {
    forberedIgenkanning(forberettForut.current ? "byte" : "montering");
    forberettForut.current = true;
    // `forberedIgenkanning` läser bara refar. En gång per montering, och en gång till när appen ger en ny igenkänning (0.248.0, #915).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [igenkanning]);
  // Ett nytt tak medan en inspelning har ett tak satt: räkna om från starten (se `planeraTak`).
  useEffect(() => {
    if (tak.current) planeraTak();
    // `planeraTak` läser bara refar, så den behöver inte stå här. Ändringen av taket är det som ska köra den.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxSekunder]);
  // ⛔ ETT KVITTO DÖLJS INTE AV SIG SJÄLVT (0.97.0). Det är där personen ser vad som gjordes, och Ångra får inte försvinna
  // medan hen läser. Bara Sparat utan kvitto, och Ångrat, står en kort stund.
  const kvittoStatus = kvitto ? kvitto.status : null;
  useEffect(() => {
    if (tillstand.lage !== "sparat") return undefined;
    if (kvittoStatus && kvittoStatus !== "angrat") return undefined;
    const id = setTimeout(() => skickaRef.current({ typ: "dolj" }), SPARAT_MS);
    return () => clearTimeout(id);
  }, [tillstand.lage, kvittoStatus]);

  /**
   * Ångra på kvittot. ⛔ ETT TRYCK I TAGET: ett andra tryck medan den pågår gör ingenting, annars hade appen ombetts ta bort
   * samma sak två gånger. Faller den står felet kvar och Ångra går att trycka igen.
   */
  const angra = () => {
    const k = kvittoRef.current;
    if (!k || !k.angra || k.status !== "visas" || lageRef.current.lage !== "sparat") return;
    angraForsok.current += 1;
    const mitt = angraForsok.current;
    const gor = k.angra;
    setKvitto({ text: k.text, angra: gor, status: "angrar" });
    Promise.resolve()
      .then(() => gor())
      .then(() => {
        if (mitt !== angraForsok.current || !monterad.current) return;
        setKvitto({ text: k.text, angra: gor, status: "angrat" });
          })
      .catch((fel) => {
        // ⛔ RAPPORTERAS ALLTID, ÄVEN NÄR KVITTOT ÄR BORTA (regel 5). Stängdes fältet, kom en ny inspelning eller avmonterades
        // kroken medan Ångra pågick, ser ingen felet i fältet. Då är rapporten det enda spåret av att något appen gjort inte
        // gick att ta tillbaka. Det som spärras är bara tillståndet: felet får inte ritas över ett annat kvitto.
        const inaktuellt = mitt !== angraForsok.current || !monterad.current;
        rapporteraFel(fel, { yta: "OpsTalk", steg: "angra", ...(inaktuellt ? { kvittotBorta: true } : {}) });
        if (inaktuellt) return;
        setKvitto({ text: k.text, angra: gor, status: "visas", fel: fel instanceof Error && fel.message ? fel.message : ORD_TALK.felAngra.sv });
      });
  };

  useEffect(() => {
    monterad.current = true;
    return () => {
      monterad.current = false;
      forsok.current += 1;
      rensa();
      rensaTak();
      if (lageRef.current.lage === "haller" || lageRef.current.lage === "lyssnar") {
        inspRef.current?.kasta();
      }
      // (lifehub.app#870 skiva 4) En uppläsning som pågår tystnar med fältet.
      rostForsok.current += 1;
      stoppaUpplasningen();
      // ⛔ (0.107.0) Igenkännaren stängs i varje läge, inte bara medan det spelas in: en som ännu inte sagt `end` efter Klar hade
      // annars levt kvar efter att fältet försvunnit. `kasta` är ofarlig på en som redan slutat.
      try {
        for (const g of skapadeIgk()) g?.kasta();
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsTalk", steg: "kasta-text" });
      }
      frigor();
    };
  }, []);

  /**
   * Plusknappens händelser. ⛔ KLICKET STYRS HÄR OCH INTE AV `onClick`: ett långtryck följs av ett klick i varje
   * webbläsare, och det klicket får inte öppna Skapa ovanpå fältet.
   */
  const knapp = {
    onPointerDown: (/** @type {import("react").PointerEvent} */ e) => {
      if (e.button !== undefined && e.button !== 0) return;
      svalj.current = true;
      skicka({ typ: "ner" });
      rensa();
      timer.current = setTimeout(() => skicka({ typ: "langtryck" }), LANGTRYCK_MS);
    },
    onPointerUp: () => {
      rensa();
      skicka({ typ: "upp" });
    },
    onPointerCancel: () => {
      rensa();
      if (lageRef.current.lage === "trycker") skicka({ typ: "avbryt" });
      else skicka({ typ: "upp" });
    },
    onContextMenu: (/** @type {import("react").MouseEvent} */ e) => e.preventDefault(),
    onClick: (/** @type {import("react").MouseEvent} */ e) => {
      // Ett klick utan pekare före (tangentbordet) är ett vanligt klick.
      if (svalj.current) {
        svalj.current = false;
        e.preventDefault();
        return;
      }
      onKlick();
    },
  };

  // ⛔ Stabil: fältets animation startar om när `niva` byts.
  const niva = useCallback(() => {
    try {
      // ⛔ I en omgång utan inspelare är det igenkänningens puls som gäller (0.115.0), aldrig en inspelare från en tidigare omgång.
      if (barOmgang.current) return vagorna().niva();
      return inspRef.current ? inspRef.current.niva() : 0;
    } catch {
      return 0;
    }
  }, []);

  return {
    lage: tillstand.lage,
    fel: tillstand.fel,
    knapp,
    /**
     * @param {{ laast?: boolean }} [val] (0.114.0) `laast`: starten är låst till ett inspelningsmål (Biblioteket, Röstinspelning), så den
     *   kör bara inspelningen. Det kan inte läsas ur `onAgent`, för skalet sätter målet och startar i samma händelse, före nästa rendering.
     *   Allt annat (en klickhändelse från "Tillåt mikrofon") är en vanlig start.
     */
    direkt: (val) => {
      laastStart.current = Boolean(val && typeof val === "object" && /** @type {any} */ (val).laast === true);
      skicka({ typ: "direkt" });
    },
    /** (0.232.0, granskningen av PR 605) En omgång pågår: `tillFalt` gör ingenting nu, och fältets mikrofon bär `aria-disabled`. */
    upptagen: TALK_UPPTAGEN_LAGEN.has(tillstand.lage),
    /**
     * (0.252.0, cllp/lifehub.app#915) Fältet omgången skriver i, eller `null`: inget fält, eller Något annat har slagit av det för omgången.
     * Skalet läser det för att veta om det sagda ska visas i fältet i stället för på TALK:s yta (`TalkfaltDiktering`).
     * @type {Element | null}
     */
    faltMal: falt && !direktAv ? falt.el : null,
    /**
     * (0.232.0, cllp/ops-framework#602) Mikrofonen i fältet: startar en omgång med fältet `el` som mål (`fangaTalkfalt(el)`, markören där den
     * står nu). Svarar `true` när omgången startade. `false`, och ingenting händer, när fältet inte är registrerat, när kroken saknar valen
     * (`onAgent`: utan dem går det sagda inte till ett fält) och medan en omgång redan pågår.
     * @param {Element} el
     * @returns {boolean}
     */
    tillFalt: (el) => {
      if (typeof onAgentRef.current !== "function") return false;
      if (TALK_UPPTAGEN_LAGEN.has(lageRef.current.lage)) return false;
      const f = fangaTalkfalt(el);
      if (!f) return false;
      uttryckligtFalt.current = f;
      laastStart.current = false;
      skicka({ typ: "direkt" });
      // Startade inte omgången (ett läge där `direkt` inte gäller) ligger fältet inte kvar till nästa.
      const startad = uttryckligtFalt.current === null;
      uttryckligtFalt.current = null;
      return startad;
    },
    skickaIn: () => {
      // Klar i en öppen tråd lämnar det sagda direkt, och svaret kan läsas upp: trycket låser upp uppläsningen.
      if (samtaletRef.current?.direkt && !direktAvRef.current) forberedUpplasning();
      skicka({ typ: "skicka" });
    },
    avbryt: () => skicka({ typ: "avbryt" }),
    igen: () => skicka({ typ: "igen" }),
    niva,
    sekunder,
    tak: maxSekunder,
    framsteg,
    kanIgen,
    text,
    /** (0.99.0) Texten uteblir: igenkänningen föll eller gick inte att starta. Tom när allt är som det ska. */
    textFel,
    /** (0.97.0) Om texten kan komma alls: igenkänningen är påslagen och finns i webbläsaren. Fältet ritar då textytan. */
    // (0.114.0) Efter första starten är det omgångens egen igenkänning som gäller: "Spela in i stället" har ingen, och TALK med valen på WebKit har en.
    medText: omgangsText ?? ((typeof onAgent === "function" && arWebKit() && kanLyssnaI(igk(true), true, false)) || kanLyssnaI(igk(), false, false)),
    // ⛔ (0.114.0) Anteckning sparar i appen men är inte agentens arbete: appens `skickarText` ("Agenten arbetar…") hade varit osann där.
    skickarText: malSynligt === "anteckning" ? TALK_SKICKAR_TEXT : (skickarText ?? TALK_SKICKAR_TEXT),
    /** (0.97.0) Kvittot i läget sparat, eller `null`. */
    kvitto: kvitto ? { text: kvitto.text, kanAngra: Boolean(kvitto.angra), angrar: kvitto.status === "angrar", angrat: kvitto.status === "angrat", ...(kvitto.fel ? { fel: kvitto.fel } : {}), ...(kvitto.lank ? { lank: kvitto.lank } : {}) } : null,
    angra,
    /** (0.105.0) Agent i läget hört: lämnar det sagda till `onAgent`. */
    agent: () => {
      forberedUpplasning();
      skicka({ typ: "agent" });
    },
    /**
     * (lifehub.app#870 skiva 4) Samtalet med röst för fältet, eller `undefined`. `steg` är vad det gör: väntar på svaret, läser upp eller
     * lyssnar igen. `onStoppa` stoppar uppläsningen och lyssnar.
     * @type {TalkRostVy | undefined}
     */
    rost: (() => {
      const steg = tillstand.lage === "rost" && (rostSteg === "vantar" || rostSteg === "laser") ? rostSteg : tillstand.lage === "lyssnar" && rostSteg === "lyssnar" ? "lyssnar" : null;
      if (!steg) return undefined;
      return {
        steg,
        onStoppa: stoppaUpplasning,
        onHelaSvaret: oppnaHelaSvaret,
        ...(rostSvar ? { svar: rostSvar } : {}),
        ...(rostNotis ? { notis: talkOrd(rostNotis, sprak) } : {}),
        // ⛔ Högtalarknappen bara där uppläsningen finns: en knapp som inte kan slå på något hade varit en lögn.
        ...(rostNotis !== "rostUtanUpplasning" ? { upplasning: { pa: upplasningPa, onVaxla: vaxlaUpplasning } } : {}),
      };
    })(),
    /**
     * (CP 2026-11-18) Vågikonen i TALK-fältets översta rad, medan det spelas in: det sagda blir den första frågan och går direkt till `onAgent`,
     * utan meny. `undefined` utan `onAgent`, och i ett samtal som redan pågår.
     */
    samtalMedAgenten:
      typeof onAgent === "function" && (tillstand.lage === "haller" || tillstand.lage === "lyssnar") && rostSteg === null
        ? () => {
            if (lageRef.current.lage !== "haller" && lageRef.current.lage !== "lyssnar") return;
            forberedUpplasning();
            tillAgentenDirekt.current = true;
            skicka({ typ: "skicka" });
          }
        : undefined,
    /**
     * (CP 2026-11-18, vågikonen i agentchatten) Börjar ett röstsamtal som lyssnar först: det personen säger går till `vidare`, och svaret läses
     * upp. Svarar `true` när samtalet startade, `false` utan `onAgent` och medan en omgång pågår.
     * @param {import("../lib/talkrost.js").Talkrost["vidare"]} vidare
     * @returns {boolean}
     */
    rostSamtal: (vidare) => {
      if (typeof vidare !== "function") throw new Error("useTalk: rostSamtal tar en funktion, vidare, som tar emot det personen säger.");
      if (typeof onAgentRef.current !== "function" || TALK_UPPTAGEN_LAGEN.has(lageRef.current.lage)) return false;
      forberedUpplasning();
      rostForsok.current += 1;
      rost.current = { vidare, varv: 0 };
      rostStart.current = true;
      setRostSvar("");
      setRostNotis(null);
      setRostSteg("lyssnar");
      laastStart.current = false;
      skicka({ typ: "direkt" });
      if (lageRef.current.lage !== "lyssnar") {
        slutaRost();
        return false;
      }
      return true;
    },
    /** (0.105.0) Om appen gav `onAgent`. Fältet ritar då Agent bland valen. */
    medAgent: typeof onAgent === "function",
    /** (0.114.0) Anteckning i läget hört: lämnar det sagda till `onAnteckning`. */
    anteckning: () => skicka({ typ: "anteckning" }),
    /** (0.114.0) Om appen gav `onAnteckning`. Fältet ritar då Anteckning bland valen. */
    medAnteckning: typeof onAnteckning === "function",
    /**
     * (0.226.0, cllp/ops-framework#592) Samtalet för fältet (`OpsTalk`, `OpsInspelning`), eller `undefined` utan `samtalet` eller utan `onAgent`.
     * `direkt` är appens `samtalet.direkt` så länge omgången inte slagit av det. `onValj` lämnar det sagda till samtalet (läget hört),
     * `onNagotAnnat` slår av direktläget för omgången.
     * @type {TalkSamtalVy | undefined}
     */
    samtalet: samtaletGiltigt
      ? {
          namn: samtaletGiltigt.namn,
          rad: samtaletGiltigt.etikett ?? talkOrd("tillSamtalet", sprak, { namn: samtaletGiltigt.namn }),
          direkt: samtaletGiltigt.direkt && !direktAv,
          onValj: () => {
            forberedUpplasning();
            skicka({ typ: "samtalet" });
          },
          onNagotAnnat: () => setDirektAv(true),
        }
      : undefined,
    /** (0.114.0) `tillText` arbetar: ljud utan text står i läget hört med statusen "Skriver ut…", och valen väntar på texten. */
    textVantar: utskrift.pagar,
    /** (0.114.0) Utskriften föll eller gav tomt, eller så finns ingen utskrift och ingen text. Tom när allt är som det ska. */
    utskriftFel: utskrift.fel,
    /** (0.114.0) Igenkänningen föll i en omgång utan inspelare (fältet är i läget fel): "Spela in i stället" är möjlig. */
    kanSpelaIStallet: reserv && tillstand.lage === "fel",
    /** (0.114.0) Spela in i stället: en ny omgång med inspelning och utan igenkänning (dagens WebKit-väg), som skrivs ut efteråt med `tillText`. */
    spelaIStallet: () => {
      if (lageRef.current.lage !== "fel") return;
      reservNasta.current = true;
      skicka({ typ: "direkt" });
    },
    /** (0.114.0) Försöker skriva ut igen (ett tryck på ett val efter ett fel). `undefined` utan `tillText`. */
    skrivUt:
      typeof tillText === "function"
        ? () => {
            const post = senast.current;
            if (post && !post.text && lageRef.current.lage === "hort") skrivUtLjudet(post, forsok.current);
          }
        : undefined,
  };
}

/*
 * ⛔ PRICKARNA BOR I `TalkPrickar.jsx` (0.252.0, cllp/lifehub.app#915). Skrivfältet i chatten ritar dem också när det sagda skrivs in i fältet,
 * och en import av hela den här filen hade dragit TALK in i gästens chatt, som delar skrivfältet. Samma komponent, ett hem (regel 2).
 */
export { TALK_PRICKAR, TalkPrickar };

/*
 * ══ ⛔ FÄLTETS FORM (0.97.0, lifehub.app#219) ═════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-10-13, i Chrome på iPhone: "knapparna är asfula", "jättekonstigt", och "Kanske texten ska vara lite större som visar
 * vad man pratar in?". Före 0.97.0 stod målvalet som två fullbreddsknappar i guld och sand ovanför Klar, så att det valda
 * målet såg ut precis som Klar, och texten man pratade in var 12 px (`text-meta`), mindre än knapparna under den.
 *
 * Hierarkin nu, uppifrån:
 *   1. En lugn rad med prickarna och tiden, dämpad (`text-ink-muted`). Den säger att det spelar in, mer behövs inte.
 *   2. Texten man pratar in, i brödtextens storlek (`text-brod`, 16 px). Den är fältets huvudsak. Ytan har en fast minsta
 *      höjd på tre rader så att fältet inte hoppar när orden kommer, och den rullar inuti när texten blir lång.
 *   3. Målvalet, när det finns FLER ÄN ETT mål (0.99.0; ett ensamt mål är inget val): en segmenterad rad med lika breda delar och en
 *      liten etikett, aldrig staplade knappar.
 *   4. En knapprad: X (rund, sekundär) till vänster och den primära knappen som fyller resten. Samma höjd, samma rundning.
 *
 * ⛔ SEKUNDÄR ÄR `bg-hover`, INTE `bg-sunken`. I ljust läge är `sunken` (#FBF9F4) nästan samma färg som fältets `raised`
 * (#fefcf6), och krysset syntes då bara som en ikon som flöt i luften.
 */

/** Primär knapp i fältets knapprad: fyller resten av raden. */
const PRIMAR = "inline-flex min-h-12 min-w-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-5 text-etikett font-medium text-accent-contrast hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-60 aria-disabled:cursor-default aria-disabled:opacity-60";
/** Sekundär knapp med ord, samma höjd och rundning som den primära. */
const SEKUNDAR_ORD = "inline-flex min-h-12 min-w-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-hover px-5 text-etikett font-medium text-ink hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-60 aria-disabled:cursor-default aria-disabled:opacity-60";
/** Det runda krysset till vänster i knappraden. */
const SEKUNDAR = "inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-hover text-ink hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
/** Kugghjulet i den övre raden: lika lugnt som tiden bredvid. */
const KUGG = "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
/** Statusregionen per läge. Tom är den visuellt dold men finns kvar, så att skärmläsaren hör när den får text. */
const STATUSKLASS = {
  tom: "sr-only",
  skickar: "m-0 flex min-h-12 items-center gap-2 text-etikett text-ink-secondary",
  utskrift: "m-0 flex min-h-12 items-center gap-2 text-etikett text-ink-secondary",
  sparat: "m-0 flex min-h-12 items-center gap-2 text-etikett font-medium text-ink",
  kopierat: "m-0 flex min-h-12 items-center gap-2 text-etikett font-medium text-ink",
  kvitto: "m-0 flex items-start gap-3 text-etikett text-ink [overflow-wrap:anywhere]",
  rost: "m-0 flex min-h-12 items-center gap-2 text-etikett text-ink-secondary",
};
/** Så många pixlar från slutet räknas som längst ner (0.115.0). Webbläsare avrundar `scrollTop`, och en fingerrullning slutar sällan på pixeln. */
const RULL_TOLERANS_PX = 8;
/** Textytan: brödtext, tre rader minst, rullar inuti. */
const TEXTYTA = "m-0 min-h-18 max-h-36 overflow-y-auto text-brod md:text-etikett [overflow-wrap:anywhere]";
/**
 * ⛔ VALEN EFTER TALET (0.105.0). CP 2026-10-14, med en skärmbild av TALK-panelen: "talk gör att man pratar in så att man ser texten
 * direkt i realtid. Sen så finns de tre knapparna där direkt. Meddelande, ärende, kalender. Och sen så adderar vi en agentknapp." Fyra
 * knappar med ord, i ett rutnät med två kolumner: på en telefon (390 px) ryms inte fyra ord i en rad i 44 px knappar, och ikoner utan
 * ord var det 0.103.0 hade och som CP inte hittade.
 */
const VAL = "inline-flex min-h-12 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-hover px-3 text-etikett font-medium text-ink hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-disabled:cursor-default aria-disabled:opacity-60";

/** Valen i den ordning de står (0.105.0). Agent sist: den som tar samtalet vidare till chatten. Anteckning (0.114.0) före den. */
const VALEN = /** @type {const} */ ([
  { nyckel: "meddelande", ord: "valMeddelande" },
  { nyckel: "handelse", ord: "valHandelse" },
  { nyckel: "arende", ord: "valArende" },
  { nyckel: "anteckning", ord: "valAnteckning" },
  { nyckel: "agent", ord: "valAgent" },
]);

/*
 * Namnet Klar läses upp med i TALK (0.103.0) är `ORD_TALK.klarNamn` (0.104.0). ⛔ INTE ETT FÖRVAL I PARAMETERLISTAN: `check-sprak`
 * räknar svenska förval i parametrarna. Sedan 0.104.0 följer namnet språket, liksom ordet på knappen: ett uppläst namn som inte
 * innehåller det synliga ordet går inte att säga åt en röststyrning, och det gäller på båda språken.
 */

const INSPELNING_PROPS = ["lage", "fel", "niva", "sekunder", "tak", "framsteg", "kanIgen", "text", "textFel", "medText", "skickarText", "kvitto", "onAngra", "onKlar", "onAvbryt", "onIgen", "onStart", "onTillatMikrofon", "onInstallningar", "marke", "mal", "valt", "onValj", "vidare", "onAgent", "onAnteckning", "samtalet", "textVantar", "utskriftFel", "onSkrivUt", "kanSpelaIStallet", "onSpelaIStallet", "onLank", "klarEtikett", "vy", "rost", "onSamtal"];

/**
 * ⛔ VALET "FORTSÄTT MED" ÄR DET FÖRVALDA (0.226.0, cllp/ops-framework#592): hela raden och accentfärgen, så att det syns som det man
 * vanligen trycker. Samma höjd och form som de andra valen, så att rutnätet inte hoppar.
 */
const VAL_SAMTALET = "col-span-2 inline-flex min-h-12 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-3 text-etikett font-medium text-accent-contrast hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-disabled:cursor-default aria-disabled:opacity-60";
/** Något annat: en liten textknapp på samtalsraden, med en tryckyta på 44 px. */
const NAGOT_ANNAT = "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-3 text-etikett font-medium text-accent hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Samtalet som fältet ritar (0.226.0, cllp/ops-framework#592). Kommer ur `useTalk().samtalet`.
 * @typedef {object} TalkSamtalVy
 * @property {string} namn Vem samtalet är med: "Fortsätt med {namn}".
 * @property {string} rad Raden medan man pratar i direktläget: appens `etikett`, eller "Till {namn}".
 * @property {boolean} direkt Klar lämnar det sagda till samtalet utan meny.
 * @property {() => void} onValj Lämnar det sagda till samtalet (läget hört).
 * @property {() => void} onNagotAnnat Slår av direktläget för omgången.
 */

/**
 * Samtalet med röst som fältet ritar (lifehub.app#870 skiva 4). Kommer ur `useTalk().rost`.
 * @typedef {object} TalkRostVy
 * @property {"vantar" | "laser" | "lyssnar"} steg Väntar på agentens svar, läser upp det, eller lyssnar igen.
 * @property {() => void} onStoppa Stoppar uppläsningen, och mikrofonen lyssnar.
 * @property {() => void} [onHelaSvaret] (#945) Hela svaret i chatten: öppnar samtalet där och avslutar samtalet med röst.
 * @property {string} [svar] (CP 2026-11-18) Agentens senaste svar. Fältet visar bekräftelsen, svarets första mening (`talkBekraftelse`), uppläst eller inte.
 * @property {string} [notis] Varför svaret visas i stället för att läsas upp, när det inte var personens val.
 * @property {{ pa: boolean, onVaxla: () => void }} [upplasning] Högtalarknappen: personens val, och växlingen. Saknas när uppläsningen inte finns.
 */

/**
 * Mottagarna av det sagda (0.103.0, 0.105.0). Var och en får underlaget när personen trycker på sitt val. En nyckel som saknas ritar
 * inget val: en knapp utan mottagare hade inte gjort något.
 * @typedef {{ meddelande?: (u: import("../lib/talk.js").Talkunderlag) => void, handelse?: (u: import("../lib/talk.js").Talkunderlag) => void, arende?: (u: import("../lib/talk.js").Talkunderlag) => void }} TalkVidare
 */

/**
 * @typedef {object} TalkKvittoVy Kvittot som fältet ritar (0.97.0). Kommer ur `useTalk().kvitto`.
 * @property {string} text
 * @property {boolean} kanAngra
 * @property {boolean} angrar Ångra pågår: knappen snurrar, bär `aria-disabled` och behåller fokus, och ett tryck gör ingenting.
 * @property {boolean} angrat Ångra lyckades: fältet säger Ångrat och döljs.
 * @property {string} [fel] Ångra föll. Står kvar med `role="alert"`.
 * @property {{ href: string, etikett: string }} [lank] (0.115.0) En länk i kvittot. Anteckning ger en när appen löser `onAnteckning` till en (`talkAnteckningsLank`).
 */

/**
 * Den enda inspelaren. TALK-fältet och Biblioteket bäddar in den, och plusset använder samma.
 *
 * ⛔ KLAR ÄR DEN PRIMÄRA KNAPPEN (CP 2026-10-09). Fältet hade en mikrofon som skickade och ett rött kryss som
 * kastade, och krysset var det enda som såg ut som en avslutning. Medan det spelas in är Klar (stopp-ruta och
 * ordet) det man trycker. Avbryt är ett sekundärt kryss, utan röd fyllning. En lång inspelning frågar innan den kastas.
 *
 * ⛔ SPARNINGEN SÄGS. Utan ord såg ett stopp ut som att inget hände. `framsteg` är 0 till 1 när appen rapporterar
 * den, annars en snurra. Sparat står kvar en kort stund. Ett fel får Försök igen när ljudet finns kvar.
 *
 * ⛔ MÅLEN ÄR EN LISTA, INTE ETT NAMN PÅ EN MODUL. `mal` är `{ id, etikett }`. Vem som äger ett mål vet anroparen.
 * Biblioteket syns här bara om någon skickat in etiketten.
 *
 * ⛔ KVITTOT (0.97.0). Med `kvitto` säger fältet vad appen gjorde, med Ångra och Stäng, tills personen stänger det. Formen står i
 * filhuvudet ovanför `PRIMAR`. Stäng är den primära knappen och får fokus.
 *
 * ⛔ VALEN EFTER TALET (0.105.0). I läget `hort` står det sagda kvar i textytan, och under det valen Meddelande, Händelse, Ärende och
 * Agent med ord (0.114.0: Anteckning före Agent, med `onAnteckning`). Valen står också när ingen text hördes. Ett val ritas bara när dess mottagare finns. Fokus går till det första valet, så att tangentbordet inte hamnar i
 * sidans topp när Klar försvinner. Inget val lämnar något av sig självt: det är personens tryck som gör det.
 *
 * @param {object} props
 * @param {import("../lib/talk.js").Talklage} props.lage
 * @param {string} [props.fel]
 * @param {() => number} props.niva
 * @param {number} props.sekunder
 * @param {number} props.tak
 * @param {number | null} props.framsteg
 * @param {boolean} props.kanIgen
 * @param {string} [props.text] (0.96.0) Det som hörts. Visas medan man pratar, medan det sparas och i läget `hort`.
 * @param {boolean} [props.medText] (0.97.0) Text kan komma (`useTalk().medText`). Då ritas textytan med sin fasta höjd, och
 *   platstexten `TALK_PLATSTEXT` står i den tills något hörts. Utan den ritas ytan bara när det finns text.
 * @param {string} [props.textFel] (0.99.0) Texten uteblir (`useTalk().textFel`). Fältet säger det i stället för att stå med sin platstext.
 * @param {string} [props.skickarText] (0.97.0) Statusraden medan det sparas. Förval `TALK_SKICKAR_TEXT`.
 * @param {TalkKvittoVy | null} [props.kvitto] (0.97.0) Kvittot i läget sparat.
 * @param {() => void} [props.onAngra] (0.97.0) Ångra på kvittot.
 * @param {() => void} props.onKlar
 * @param {() => void} props.onAvbryt
 * @param {() => void} props.onIgen
 * @param {() => void} [props.onStart] Ritad när läget är vila. Biblioteket startar så. Plusset startar utifrån.
 * @param {() => void} [props.onTillatMikrofon] (0.92.0) När mikrofonen nekats: knappen "Tillåt mikrofon" ber igen med en gest. Utan den används `onStart` om den finns.
 * @param {() => void} [props.onInstallningar]
 * @param {import("react").ReactNode} [props.marke]
 * @param {ReadonlyArray<{ id: string, etikett: string }>} [props.mal] (0.99.0)
 *   ⛔ Ett val ritas bara när det finns FLER ÄN ETT mål. Ett ensamt
 *   mål är inget val, och en rad som inte går att ändra är bara brus (CP 2026-10-13: "bara text för att få en bra användarupplevelse").
 * @param {string | null} [props.valt]
 * @param {(id: string) => void} [props.onValj]
 * @param {TalkVidare} [props.vidare] (0.103.0, 0.105.0) Mottagarna av valen Meddelande, Händelse och Ärende i läget `hort`. Ett tryck lämnar
 *   underlaget (`talkUnderlag`) till mottagaren och stänger fältet. Kastar mottagaren står felet i fältet och det sagda finns kvar.
 * @param {() => void} [props.onAgent] (0.105.0) Agent i läget `hort` (`useTalk().agent`). Utan den ritas ingen Agent.
 * @param {() => void} [props.onAnteckning] (0.114.0) Anteckning i läget `hort` (`useTalk().anteckning`). Utan den ritas ingen Anteckning.
 * @param {TalkSamtalVy} [props.samtalet] (0.226.0, cllp/ops-framework#592) Samtalet (`useTalk().samtalet`). Med `direkt` står raden
 *   (`rad`) och Något annat medan man pratar, och i läget `hort` ritas ingen meny: det sagda går till samtalet som ett tryck på valet.
 *   Utan `direkt` står "Fortsätt med {namn}" först bland valen, med fokus. Ritas bara där valen finns (`onAgent`).
 * @param {boolean} [props.textVantar] (0.114.0) Utskriften av ljudet arbetar (`useTalk().textVantar`): fältet säger "Skriver ut…", valen står kvar
 *   och går att trycka, och ett val som tryckts före texten väntar på den.
 * @param {string} [props.utskriftFel] (0.114.0) Utskriften föll eller gav tomt (`useTalk().utskriftFel`). Står i felraden med valen kvar.
 * @param {boolean} [props.kanSpelaIStallet] (0.114.0) Igenkänningen föll i en omgång utan inspelare: läget `fel` ritar "Spela in i stället" (`useTalk().kanSpelaIStallet`).
 * @param {() => void} [props.onSpelaIStallet] (0.114.0) "Spela in i stället" (`useTalk().spelaIStallet`): en inspelning utan igenkänning, som skrivs ut efteråt.
 * @param {() => void} [props.onSkrivUt] (0.114.0) Försöker skriva ut igen (`useTalk().skrivUt`). Ett tryck på ett val utan text anropar den.
 * @param {(href: string, event: any) => void} [props.onLank] (0.115.0) Ett tryck på länken i kvittot (`kvitto.lank`). Skalet ger sin `onNavigate` här. Fältet stängs efter anropet.
 * @param {string} [props.vy] (0.167.0, cllp/lifehub.app#540) Skalets aktiva adress. När den byts stängs frågan "Kasta?".
 *   Utan den följer webbläsaren länken som en vanlig adress. Länken ritas bara när kvittot har en.
 * @param {TalkRostVy} [props.rost] (lifehub.app#870 skiva 4) Samtalet med röst (`useTalk().rost`). I läget `rost` säger statusraden "Väntar på
 *   svaret…" eller "Läser upp…", med Klar (avslutar samtalet, `onAvbryt`) och under uppläsningen Stoppa uppläsningen. Medan man pratar säger
 *   statusraden "Lyssnar…".
 * @param {() => void} [props.onSamtal] (CP 2026-11-18) Vågikonen i översta raden medan man pratar (`useTalk().samtalMedAgenten`): det sagda blir den
 *   första frågan till agenten, utan meny. Ritas bara när den ges.
 * @param {string} [props.klarEtikett] (0.103.0) Namnet Klar läses upp med. Förval `ORD_TALK.klarNamn` på språket som gäller (0.104.0). Chattens skrivfält
 *   skickar det sagda som ett meddelande, och där hade "spara inspelningen" sagt något annat än det som händer. Ordet på skärmen är
 *   Klar i båda. En tom sträng eller något annat än en sträng kastar.
 */
export function OpsInspelning(props) {
  const okanda = Object.keys(props).filter((k) => !INSPELNING_PROPS.includes(k));
  if (okanda.length > 0) {
    throw new Error(`OpsInspelning: okända props ${okanda.join(", ")}. Tillåtna: ${INSPELNING_PROPS.join(", ")}.`);
  }
  const { lage, fel, niva, sekunder, tak, framsteg, kanIgen, text = "", textFel = "", medText = false, skickarText = TALK_SKICKAR_TEXT, kvitto = null, onAngra, onKlar, onAvbryt, onIgen, onStart, onTillatMikrofon, onInstallningar, marke, mal = [], valt = null, onValj, vidare, onAgent, onAnteckning, samtalet: samtaletProp, textVantar = false, utskriftFel = "", onSkrivUt, kanSpelaIStallet = false, onSpelaIStallet, onLank, klarEtikett: klarEtikettProp, vy, rost, onSamtal } = props;
  if (onSamtal !== undefined && typeof onSamtal !== "function") {
    throw new Error(`OpsInspelning: onSamtal ska vara en funktion, fick ${onSamtal === null ? "null" : typeof onSamtal}. Vågikonen utan mottagare hade inte gjort något.`);
  }
  if (rost !== undefined && (!rost || !["vantar", "laser", "lyssnar"].includes(rost.steg) || typeof rost.onStoppa !== "function" || (rost.onHelaSvaret !== undefined && typeof rost.onHelaSvaret !== "function") || (rost.upplasning !== undefined && typeof rost.upplasning?.onVaxla !== "function"))) {
    throw new Error("OpsInspelning: rost ska vara { steg, onStoppa } ur useTalk().rost. Ett samtal fältet inte kan säga något om eller stoppa hade läst upp utan väg ut.");
  }
  if (vidare !== undefined) {
    const nycklar = ["meddelande", "handelse", "arende"];
    const felaktiga = vidare && typeof vidare === "object" ? Object.entries(vidare).filter(([k, v]) => !nycklar.includes(k) || typeof v !== "function").map(([k]) => k) : [typeof vidare];
    if (felaktiga.length > 0) {
      throw new Error(`OpsInspelning: vidare ska vara { meddelande?, handelse?, arende? } med funktioner, fel i: ${felaktiga.join(", ")}. Ett val vars mottagare inte går att anropa hade inte gjort något.`);
    }
  }
  if (onAgent !== undefined && typeof onAgent !== "function") {
    throw new Error(`OpsInspelning: onAgent ska vara en funktion, fick ${onAgent === null ? "null" : typeof onAgent}. Agent utan mottagare hade inte gjort något.`);
  }
  if (onAnteckning !== undefined && typeof onAnteckning !== "function") {
    throw new Error(`OpsInspelning: onAnteckning ska vara en funktion, fick ${onAnteckning === null ? "null" : typeof onAnteckning}. Anteckning utan mottagare hade inte gjort något.`);
  }
  if (samtaletProp !== undefined) {
    const s = /** @type {Record<string, unknown> | null} */ (samtaletProp && typeof samtaletProp === "object" ? samtaletProp : null);
    const felaktiga = !s
      ? [samtaletProp === null ? "null" : typeof samtaletProp]
      : [
          ...(["namn", "rad"].filter((k) => typeof s[k] !== "string" || !String(s[k]).trim())),
          ...(typeof s.direkt !== "boolean" ? ["direkt"] : []),
          ...(["onValj", "onNagotAnnat"].filter((k) => typeof s[k] !== "function")),
        ];
    if (felaktiga.length > 0) {
      throw new Error(`OpsInspelning: samtalet ska vara { namn, rad, direkt, onValj, onNagotAnnat } ur useTalk().samtalet, fel i: ${felaktiga.join(", ")}. Ett samtal som inte går att känna igen eller lämna till hade inte gjort något.`);
    }
  }
  // ⛔ Samtalet hör till valen, och valen finns bara med `onAgent` (som i kroken).
  const samtalet = typeof onAgent === "function" ? samtaletProp : undefined;
  if (klarEtikettProp !== undefined && (typeof klarEtikettProp !== "string" || !klarEtikettProp.trim())) {
    throw new Error(`OpsInspelning: klarEtikett ska vara en sträng som inte är tom, fick ${typeof klarEtikettProp === "string" ? JSON.stringify(klarEtikettProp) : typeof klarEtikettProp}. En knapp utan namn går inte att hitta för den som lyssnar.`);
  }
  const [fragar, setFragar] = useState(false);
  // ⛔ 0.167.0 (cllp/lifehub.app#540): FRÅGAN "KASTA?" HÖR TILL VYN DÄR DEN STÄLLDES. Byts vyn (`vy`, skalets aktiva adress) stängs
  // frågan och inspelningen fortsätter. Den stod annars kvar ovanpå nästa sida, och ingen visste vad svaret gällde.
  const forraVy = useRef(vy);
  useEffect(() => {
    if (forraVy.current === vy) return;
    forraVy.current = vy;
    setFragar(false);
  }, [vy]);
  /** Felet när en mottagare kastade (0.103.0). Det sagda står kvar, så att det går att trycka igen eller stänga. */
  const [vidareFel, setVidareFel] = useState("");
  /** Valet som tryckts innan texten fanns (0.114.0). Det lämnas så fort texten kommer, och glöms om utskriften faller. */
  const [vantarVal, setVantarVal] = useState(/** @type {string | null} */ (null));
  const fortsatt = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const stang = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const forstaVal = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const nagotAnnat = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const klarKnapp = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const rostKlar = useRef(/** @type {HTMLButtonElement | null} */ (null));
  /**
   * ⛔ TEXTYTAN RULLAR MED (0.115.0, cllp/lifehub.app#345). CP: ytan har fast höjd och rullar inte, så den nya texten hamnar under kanten
   * och det som sägs försvinner. `foljer` är sant så länge personen inte själv rullat upp: ny text rullar då till slutet. Rullar hen upp
   * stannar ytan där hen är, och den följer med igen när hen är längst ner. Det avgörs bara av scrollhändelser, aldrig av att texten växer:
   * växande text ändrar inte `scrollTop`, så ett läge "längst ner" blir inte falskt av att det kommer mer.
   */
  const textRef = useRef(/** @type {HTMLParagraphElement | null} */ (null));
  const foljer = useRef(true);
  const sprak = useOpsSprak();
  const { kopierat, misslyckades: kopieraFel, kopiera, nolla: nollaKopiera } = useKopiera("OpsTalk");
  /** Ytans egna ord på språket som gäller (0.104.0, `ORD_TALK`). @param {keyof typeof ORD_TALK} k */
  const o = (k) => talkOrd(k, sprak);
  const klarEtikett = klarEtikettProp ?? o("klarNamn");
  /**
   * Högtalarknappen (CP 2026-11-18): en växel med `aria-pressed`, och samma namn i båda lägena så att den går att hitta och säga åt.
   * @param {{ pa: boolean, onVaxla: () => void }} u @param {string} extra
   */
  const hogtalare = (u, extra) => (
    <OpsTooltip content={o("rostUpplasning")}>
      <button type="button" data-talk-hogtalare={u.pa ? "pa" : "av"} aria-label={o("rostUpplasning")} aria-pressed={u.pa} onClick={u.onVaxla} className={`${KUGG} ${extra}`}>
        {u.pa ? <HogtalareIkon size={20} /> : <HogtalareAvIkon size={20} />}
      </button>
    </OpsTooltip>
  );
  const malEtikett = useId();
  const valFraga = useId();
  const lyssnar = lage === "haller" || lage === "lyssnar";
  const hort = lage === "hort";
  /** Kvittot står med sina knappar: Ångra och Stäng. */
  const kvittoKnappar = lage === "sparat" && Boolean(kvitto) && !kvitto?.angrat;

  useEffect(() => {
    if (!lyssnar) setFragar(false);
  }, [lyssnar]);

  useEffect(() => {
    if (fragar) fortsatt.current?.focus();
  }, [fragar]);

  /**
   * ⛔ FOKUS TILL STÄNG NÄR KVITTOT KOMMER, INTE TILL ÅNGRA. Klar, som var fokuserad, försvinner när läget byts, och utan ett nytt mål
   * hamnar tangentbordet i sidans topp. Ångra hade varit fel mål: ett Enter av vana hade tagit bort det appen nyss gjort. Bara på
   * övergången, så att en Ångra som faller inte flyttar fokus från knappen personen just tryckte på.
   */
  useEffect(() => {
    if (kvittoKnappar) stang.current?.focus();
  }, [kvittoKnappar]);
  /** (lifehub.app#870 skiva 4) Klar, som var fokuserad medan man pratade, försvinner när svaret väntas: fokus till samtalets Klar. */
  const iRost = lage === "rost";
  useEffect(() => {
    if (iRost) rostKlar.current?.focus();
  }, [iRost]);

  /** (0.105.0) Fokus till första valet när det sagda står, och ett gammalt fel från en mottagare hör till förra omgången. */
  useEffect(() => {
    setVidareFel("");
    setVantarVal(null);
    // Kopierat och ett urklippsfel hör till det sagda i läget hört, och följer inte med in i nästa omgång.
    nollaKopiera();
    if (hort) forstaVal.current?.focus();
  }, [hort, nollaKopiera]);

  // Ny text rullas fram om personen inte rullat upp. Utan text är ytan tom och nästa omgång börjar med att följa.
  useEffect(() => {
    if (!text) {
      foljer.current = true;
      return;
    }
    const yta = textRef.current;
    if (yta && foljer.current) yta.scrollTop = yta.scrollHeight;
  }, [text]);

  const underlag = hort ? talkUnderlag(text) : null;
  /** Felet vid valen: ett val vars mottagare kastade, en Agent som inte nådde fram, eller en utskrift som föll. */
  const valFel = hort ? vidareFel || fel || utskriftFel || (kopieraFel ? ORD_TALK.felKopiera.sv : "") : "";
  /**
   * ⛔ I EN ÖPPEN TRÅD RITAS INGEN MENY (0.226.0, cllp/ops-framework#592). CP 2026-11-14: "Jag går på Fables rekommendation." Läget hört
   * med direktläget på är ett tryck på samtalet (effekten nedan), och menyn ritas aldrig. Står ett fel visas menyn ändå, med samtalet först:
   * ett fel utan väg vidare hade lämnat personen med bara Något annat.
   */
  const direktHort = hort && Boolean(samtalet?.direkt) && !valFel;
  /**
   * Valen som ritas: bara de med en mottagare. ⛔ (0.114.0) OCKSÅ UTAN TEXT: ljud utan text ger ändå valen, direkt, och texten fylls i
   * när appens utskrift svarat. Förut krävdes en text, och utan den lämnades ljudet till appen som valde åt personen.
   */
  const val = hort ? VALEN.filter((x) => (x.nyckel === "agent" ? typeof onAgent === "function" : x.nyckel === "anteckning" ? typeof onAnteckning === "function" : typeof vidare?.[x.nyckel] === "function")) : [];
  /**
   * Ett tryck på Meddelande, Händelse eller Ärende. ⛔ MOTTAGAREN FÖRST, STÄNGNINGEN SEDAN: kastar mottagaren (ett formulär som inte
   * finns, ett fel i appen) står felet i fältet och det sagda finns kvar. Stängt först hade det sagda försvunnit med felet. Ett löfte som
   * avvisas rapporteras, eftersom fältet då redan är stängt.
   * @param {"meddelande" | "handelse" | "arende"} nyckel
   */
  const lamnaVidare = (nyckel) => {
    const mottagare = vidare?.[nyckel];
    if (!underlag || typeof mottagare !== "function") return;
    try {
      const svar = /** @type {unknown} */ (mottagare(underlag));
      if (svar && typeof (/** @type {any} */ (svar).then) === "function") {
        /** @type {Promise<unknown>} */ (svar).catch((fel) => rapporteraFel(fel, { yta: "OpsTalk", steg: `vidare-${nyckel}` }));
      }
    } catch (fel) {
      rapporteraFel(fel, { yta: "OpsTalk", steg: `vidare-${nyckel}` });
      setVidareFel(fel instanceof Error && fel.message ? fel.message : ORD_TALK.felVidare.sv);
      return;
    }
    onAvbryt();
  };

  /** Utför ett val när texten finns. @param {"meddelande" | "handelse" | "arende" | "anteckning" | "agent" | "samtalet"} nyckel */
  const utfor = (nyckel) => {
    if (nyckel === "samtalet") samtalet?.onValj();
    else if (nyckel === "agent") onAgent?.();
    else if (nyckel === "anteckning") onAnteckning?.();
    else lamnaVidare(nyckel);
  };
  /**
   * Ett tryck på ett val (0.114.0). ⛔ MED TEXT lämnas den direkt, som förut. UTAN TEXT händer ingenting med ljudet: valet väntar på
   * texten (`vantarVal`, och utskriften arbetar redan), eller, har utskriften fallit, försöker den igen och valet väntar på det. Finns
   * ingen utskrift alls står beskedet att ingen text kom fram. Valet lämnar aldrig en tom text.
   * @param {"meddelande" | "handelse" | "arende" | "anteckning" | "agent" | "samtalet"} nyckel
   */
  const valj = (nyckel) => {
    if (underlag) {
      utfor(nyckel);
      return;
    }
    if (textVantar) {
      setVantarVal(nyckel);
      return;
    }
    if (typeof onSkrivUt === "function") {
      setVidareFel("");
      setVantarVal(nyckel);
      onSkrivUt();
      return;
    }
    setVidareFel(ORD_TALK.felIngenText.sv);
  };
  // Texten kom medan ett val väntade: lämna den nu. Valet glöms först, så att det aldrig lämnas två gånger.
  useEffect(() => {
    if (!vantarVal || !underlag) return;
    const nyckel = /** @type {"meddelande" | "handelse" | "arende" | "anteckning" | "agent" | "samtalet"} */ (vantarVal);
    setVantarVal(null);
    utfor(nyckel);
    // `utfor` läser bara props och `underlag`, som är det som ändrades.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vantarVal, underlag?.text]);
  /**
   * ⛔ KLAR I EN ÖPPEN TRÅD ÄR ETT TRYCK PÅ SAMTALET (0.226.0, cllp/ops-framework#592), genom samma `valj` som knappen: med text lämnas den
   * direkt, utan text väntar valet på utskriften eller ber om en ny. Bara på övergången till hört, så att ett fel som tar fältet tillbaka
   * till hört (direktläget är då av) aldrig skickar igen av sig självt. Fokus till Något annat, som är det enda som går att trycka på.
   */
  useEffect(() => {
    if (!hort || !samtalet?.direkt) return;
    nagotAnnat.current?.focus();
    valj("samtalet");
    // Bara övergången till hört ska lämna. `valj` läser det som gäller i samma ritning.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hort]);
  /**
   * ⛔ FOKUS FÖLJER NÅGOT ANNAT (0.226.0). Knappen försvinner med raden, och utan ett nytt mål hamnar tangentbordet i sidans topp: medan
   * man pratar till Klar, i läget hört till menyns första val (samtalet). Bara på övergången från direkt till inte direkt.
   */
  const direktNu = Boolean(samtalet?.direkt);
  const forraDirekt = useRef(direktNu);
  useEffect(() => {
    const forut = forraDirekt.current;
    forraDirekt.current = direktNu;
    if (!forut || direktNu) return;
    if (lyssnar) klarKnapp.current?.focus();
    else if (hort) forstaVal.current?.focus();
    // Bara övergången ska flytta fokus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direktNu]);
  /** Något annat: direktläget av för omgången, och ett val som väntade på texten för samtalets räkning glöms. */
  const valjNagotAnnat = () => {
    if (vantarVal === "samtalet") setVantarVal(null);
    samtalet?.onNagotAnnat();
  };
  // Utskriften föll medan ett val väntade: valet glöms, och felet står i fältet med valen kvar.
  useEffect(() => {
    if (vantarVal && !underlag && !textVantar) setVantarVal(null);
    // Bara övergången när utskriften slutar arbeta är det som ska pröva detta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textVantar]);

  const avbryt = () => {
    if (lyssnar && sekunder >= AVBRYT_FRAGA_SEKUNDER && !fragar) {
      setFragar(true);
      return;
    }
    setFragar(false);
    onAvbryt();
  };

  if (lage === "vila" || lage === "trycker") {
    if (typeof onStart !== "function") return null;
    return (
      <div data-ops-inspelning="" data-lage={lage} className="flex w-full min-w-0">
        <button type="button" aria-label={o("spelaIn")} data-inspelning="start" onClick={onStart} className={PRIMAR}>
          <MikrofonIkon size={18} />
          {o("spelaIn")}
        </button>
      </div>
    );
  }

  if (fragar && lyssnar) {
    return (
      <div data-ops-inspelning="" data-inspelning="fraga" className="flex w-full min-w-0 flex-col gap-4">
        <p className="m-0 text-etikett text-ink">{o("kastaFraga")}</p>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => { setFragar(false); onAvbryt(); }} className={`${SEKUNDAR_ORD} text-danger`}>{o("kasta")}</button>
          <button ref={fortsatt} type="button" onClick={() => setFragar(false)} className={PRIMAR}>{o("fortsatt")}</button>
        </div>
      </div>
    );
  }

  const procent = framsteg == null ? null : Math.round(framsteg * 100);
  /** Statusraden medan det sparas. TALK:s eget "Sparar…" på språket som gäller, appens text som den är. */
  const skickarVisas = talkTextPa(skickarText, sprak);
  /** Vad statusregionen säger. `null`: tom och dold. */
  const statusLage = lage === "rost" && rost ? "rost" : lyssnar && rost?.steg === "lyssnar" ? "rost" : lage === "skickar" ? "skickar" : lage === "sparat" ? (kvitto ? "kvitto" : "sparat") : hort && kopierat ? "kopierat" : hort && textVantar && !text ? "utskrift" : null;
  const valtId = valt ?? (mal[0] ? mal[0].id : null);
  const visaTextyta = (lyssnar && (medText || Boolean(text))) || ((lage === "skickar" || hort) && Boolean(text));
  /**
   * Ett val finns bara när det finns något att välja mellan. ⛔ (0.105.0, granskningen av PR 387) Och inte när valen kommer efter talet
   * (`onAgent` med texten på): då bestämmer personen vart det sagda ska efteråt, och "Skickas till" medan man pratar hade frågat om
   * ett mål som inte används. Hördes inget går ljudet till `onTalk` med appens första mål, som förut när valet inte rörts.
   */
  const visaMal = lyssnar && mal.length > 1 && !(onAgent && medText);
  const kanTillatMikrofon = !kanIgen && kanBeOmMikrofon(fel) && typeof (onTillatMikrofon || onStart) === "function";
  /** (lifehub.app#253) Det som fanns att skicka var tomt: en ny inspelning, inte Försök igen, som hade skickat samma tomma ljud. */
  const kanNyInspelning = !kanIgen && !kanTillatMikrofon && kanSpelaInIgen(fel) && typeof (onTillatMikrofon || onStart) === "function";
  /** (0.114.0) Igenkänningen föll utan att något spelades in: "Spela in i stället". */
  const kanReserv = lage === "fel" && kanSpelaIStallet && typeof onSpelaIStallet === "function";
  const bekraftelse = talkBekraftelse(rost?.svar ?? "");

  return (
    <div data-ops-inspelning="" data-inspelning={lage} className="flex w-full min-w-0 flex-col gap-3">
      {/* ⛔ RADEN STÅR KVAR MEDAN DET SKICKAS, med stilla och dämpade prickar. Utan den flyttade texten upp en rad i samma
          ögonblick som man tryckte Klar, och det såg ut som att något annat än texten hade hänt. */}
      {lyssnar || lage === "skickar" ? (
        <div className="flex min-h-11 min-w-0 items-center gap-2">
          {marke ? <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center">{marke}</span> : null}
          <TalkPrickar niva={niva} lyssnar={lyssnar} skickar={!lyssnar} />
          <span data-inspelning-tid="" className="shrink-0 text-meta text-ink-muted tabular-nums">{formateraTid(sekunder)} / {formateraTid(tak)}</span>
          {/* ⛔ VÅGIKONEN (CP 2026-11-18): det sagda blir en fråga till agenten, och svaret läses upp. Bara medan man pratar och appen har en agent. */}
          {onSamtal && lyssnar ? (
            <OpsTooltip content={o("rostSamtalTips")}>
              <button type="button" data-talk-samtal="" aria-label={o("rostSamtal")} onClick={onSamtal} className={`${KUGG} -my-1`}>
                <LjudvagIkon size={20} />
              </button>
            </OpsTooltip>
          ) : null}
          {rost?.upplasning && lyssnar ? hogtalare(rost.upplasning, "-my-1") : null}
          {onInstallningar && lyssnar ? (
            <button type="button" aria-label={o("installningar")} onClick={onInstallningar} className={`${KUGG} -my-1 -mr-1`}>
              <KugghjulIkon size={18} />
            </button>
          ) : null}
          {/* Kugghjulets plats står kvar medan det skickas, så att tiden inte flyttar sig. */}
          {onInstallningar && !lyssnar ? <span aria-hidden="true" className="-my-1 -mr-1 size-11 shrink-0" /> : null}
        </div>
      ) : null}
      {/* ⛔ SVARET VISAS, UPPLÄST ELLER INTE (CP 2026-11-18): med högtalaren av, och där uppläsningen saknas, är det här samtalet.
          ⛔ BEKRÄFTELSEN, INTE HELA SVARET (cllp/lifehub.app#945, CP 2026-11-22: "Lilla textrutan blir för kluddig när man pratar och det är lång
          text"). Rutan visar svarets första mening, och hela svaret står i chatten, ett tryck bort. */}
      {rost?.svar ? (
        <div data-talk-rost-svar="" className="flex min-w-0 flex-col items-start gap-1">
          <span className="text-meta text-ink-muted">{o("rostSvaret")}</span>
          <p aria-live="polite" className={`${TEXTYTA} w-full text-ink`}>{bekraftelse.text}</p>
          {bekraftelse.mer ? (
            <button
              type="button"
              data-talk-hela-svaret=""
              onClick={rost.onHelaSvaret ?? onAvbryt}
              className="inline-flex min-h-11 cursor-pointer items-center text-etikett font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {o("rostHelaSvaret")}
            </button>
          ) : null}
        </div>
      ) : null}
      {rost?.notis ? <p data-talk-rost-notis="" className="m-0 text-etikett text-ink-secondary">{rost.notis}</p> : null}
      {visaTextyta ? (
        text ? (
          <p
            ref={textRef}
            data-talk-text=""
            aria-live="polite"
            onScroll={() => {
              const yta = textRef.current;
              if (yta) foljer.current = yta.scrollHeight - yta.scrollTop - yta.clientHeight <= RULL_TOLERANS_PX;
            }}
            className={`${TEXTYTA} text-ink`}
          >
            {text}
          </p>
        ) : textFel ? null : (
          <p data-talk-platstext="" className={`${TEXTYTA} text-ink-muted`}>
            {o("platstext")}
          </p>
        )
      ) : null}
      {/* ⛔ TEXTEN UTEBLIR OCH FÄLTET SÄGER DET (0.99.0, regel 5). Förut svaldes ett fall i igenkänningen, och platstexten stod
          kvar som ett löfte som aldrig infriades. `role="alert"` eftersom raden föds med sin text, och en region som föds med
          innehåll läses inte alltid upp. */}
      {lyssnar && textFel ? <p role="alert" data-talk-textfel="" className="m-0 text-etikett text-ink-secondary">{talkTextPa(textFel, sprak)}</p> : null}
      {/* ⛔ STATUSREGIONEN STÅR KVAR OCH BYTER TEXT (0.97.0). Förut skapades en ny `role="status"` i samma ögonblick som den
          fick sin text, och skärmläsare läser ofta inte upp en region som föds med innehåll: kvittot, "Ångrat" och
          "Agenten arbetar…" kunde passera tyst. Nu finns den från första läget i fältet, dold och tom medan man pratar, i samma
          plats i trädet, så att det är SAMMA element som får texten. (0.105.0: samtalsytan som var dess förälder i 0.103.0 är borta,
          och regionen står direkt i fältet i varje läge.) */}
      <p role="status" aria-live="polite" data-talk-status={statusLage || undefined} data-talk-kvitto={statusLage === "kvitto" ? "" : undefined} className={STATUSKLASS[statusLage || "tom"]}>
        {statusLage === "skickar" ? (
          <>
            {procent == null ? <OpsSpinner size="sm" decorative /> : null}
            {procent == null ? skickarVisas : `${skickarVisas} ${procent} %`}
          </>
        ) : null}
        {statusLage === "rost" && rost ? (
          // ⛔ VÄNTAN SYNS (skills/interaktionsdesign avsnitt 7): snurran medan svaret dröjer, inget medan det läses upp eller lyssnas.
          <span data-talk-rost={rost.steg} className="flex items-center gap-2">
            {rost.steg === "vantar" ? <OpsSpinner size="sm" decorative /> : null}
            {o(rost.steg === "vantar" ? "rostVantar" : rost.steg === "laser" ? "rostLaser" : "rostLyssnar")}
          </span>
        ) : null}
        {statusLage === "utskrift" ? (
          <>
            <OpsSpinner size="sm" decorative />
            {o("skriverUt")}
          </>
        ) : null}
        {statusLage === "sparat" ? (
          <>
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent"><BockIkon size={14} /></span>
            {o("sparat")}
          </>
        ) : null}
        {statusLage === "kopierat" ? (
          <>
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent"><BockIkon size={14} /></span>
            {o("kopierat")}
          </>
        ) : null}
        {statusLage === "kvitto" && kvitto ? (
          <>
            <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent"><BockIkon size={14} /></span>
            <span className="flex min-w-0 flex-col items-start gap-1">
              <span>{kvitto.angrat ? o("angrat") : kvitto.text}</span>
              {/* ⛔ LÄNKEN I KVITTOT (0.115.0, cllp/lifehub.app#345): vart anteckningen finns, om appen sa det. Via skalets `onNavigate` när den
                  finns, annars en vanlig adress. Fältet stängs vid trycket, så kvittot inte ligger kvar över den nya sidan. */}
              {kvitto.lank && !kvitto.angrat ? (
                <a
                  href={kvitto.lank.href}
                  data-talk-kvitto-lank=""
                  onClick={(e) => {
                    onLank?.(kvitto.lank?.href ?? "", e);
                    onAvbryt();
                  }}
                  className="inline-flex min-h-11 items-center text-etikett font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {kvitto.lank.etikett}
                </a>
              ) : null}
            </span>
          </>
        ) : null}
      </p>
      {lage === "skickar" && procent != null ? (
        // `-mt-1`: raden och stapeln hörde ihop med 8 px emellan, och fältets mellanrum är 12.
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={procent} aria-label={skickarVisas} className="-mt-1 h-1.5 w-full overflow-hidden rounded-full bg-line">
          <div className="h-full bg-accent" style={{ width: `${procent}%` }} />
        </div>
      ) : null}
      {/* ⛔ EN FELRAD SOM FINNS FRÅN BÖRJAN OCH BYTER TEXT (granskningen av PR 387), samma skäl som statusregionen: en region som föds
          med sin text läses inte alltid upp. Den bär både ett val vars mottagare kastade och en Agent som inte nådde fram (`fel`, och då
          är Agent Försök igen). Den står i `skickar` och `hort`, alltså redan medan Agent arbetar, så att det är SAMMA element som får
          felet. Medan man pratar finns den inte: där har igenkänningen sin egen felrad (`textFel`). Tom och dold tills något gick fel.
          ⛔ BARA MED `onAgent`, alltså där valen finns: `hort` nås bara med den. Chattens mikrofon (`OpsRostinmatning`, borta sedan 0.230.0) ritade
          samma `OpsInspelning` utan val, och där var en tom felrad i `skickar` den första `alert` man hittade, före chattens egen. */}
      {(hort || lage === "skickar") && typeof onAgent === "function" ? (
        <p role="alert" data-talk-valfel={valFel ? "" : undefined} className={valFel ? "m-0 text-etikett text-danger" : "sr-only"}>
          {valFel ? talkTextPa(valFel, sprak) : null}
        </p>
      ) : null}
      {hort && !direktHort ? (
        <div role="group" aria-labelledby={valFraga} data-talk-val="" className="flex min-w-0 flex-col gap-2">
          <p id={valFraga} className="m-0 text-meta text-ink-muted">{o("valFragan")}</p>
          <div className="grid min-w-0 grid-cols-2 gap-2">
            {/* ⛔ FORTSÄTT MED SAMTALET STÅR FÖRST OCH HAR FOKUS (0.226.0, cllp/ops-framework#592). CP 2026-11-14: "det är väl en jättebra idé
                att fortsätt med agenten finns kvar." Ett val och inte en automatik: utanför tråden är det personens tryck som skickar dit. */}
            {samtalet ? (
              <button
                ref={forstaVal}
                type="button"
                data-talk-valt="samtalet"
                aria-busy={vantarVal === "samtalet" || undefined}
                onClick={() => valj("samtalet")}
                className={VAL_SAMTALET}
              >
                <TradIkon size={18} />
                <span className="min-w-0 truncate">{talkOrd("fortsattMed", sprak, { namn: samtalet.namn })}</span>
              </button>
            ) : null}
            {val.map((x, i) => {
              const Ikon = x.nyckel === "meddelande" ? MeddelandeIkon : x.nyckel === "handelse" ? HandelsePlusIkon : x.nyckel === "arende" ? ArendePlusIkon : x.nyckel === "anteckning" ? AnteckningIkon : AgentIkon;
              // ⛔ Ett udda antal val (fem med Anteckning) låter det sista ta hela raden, så att rutnätet inte lämnar ett hål.
              const ensam = i === val.length - 1 && val.length % 2 === 1;
              return (
                <button
                  key={x.nyckel}
                  ref={i === 0 && !samtalet ? forstaVal : undefined}
                  type="button"
                  data-talk-valt={x.nyckel}
                  aria-busy={vantarVal === x.nyckel || undefined}
                  onClick={() => valj(x.nyckel)}
                  className={ensam ? `${VAL} col-span-2` : VAL}
                >
                  <Ikon size={18} />
                  <span className="min-w-0 truncate">{o(x.ord)}</span>
                </button>
              );
            })}
          </div>
          {/* ⛔ KOPIERA (0.115.0, cllp/lifehub.app#347): en liten ikonknapp bland valen när det finns text. Den stänger inte fältet, och faller
              urklippet står felet i felraden ovanför. Texten är den som står i fältet, inte ljudet. */}
          <div className="flex items-center gap-2">
            {underlag ? (
              <button type="button" data-talk-kopiera="" aria-label={o("kopiera")} title={o("kopiera")} onClick={() => kopiera(underlag.text)} className={SEKUNDAR}>
                <KopieraIkon size={18} />
              </button>
            ) : null}
            <button type="button" data-talk-stang="" onClick={onAvbryt} className={SEKUNDAR_ORD}>{o("stang")}</button>
          </div>
        </div>
      ) : null}
      {lage === "sparat" && kvitto ? (
        <>
          {kvitto.fel ? <p role="alert" data-talk-fel="" className="m-0 text-etikett text-danger">{talkTextPa(kvitto.fel, sprak)}</p> : null}
          {!kvitto.angrat ? (
            <div className="flex items-center gap-3">
              {kvitto.kanAngra ? (
                // ⛔ aria-disabled OCH INTE disabled medan Ångra pågår. En knapp som blir `disabled` tappar fokus, och tangentbordet
                // hamnar i sidans topp mitt i en åtgärd. Klicket spärras här, och kroken spärrar ett andra försök en gång till.
                <button
                  type="button"
                  data-talk-angra=""
                  aria-disabled={kvitto.angrar || undefined}
                  aria-busy={kvitto.angrar || undefined}
                  onClick={() => {
                    if (kvitto.angrar) return;
                    onAngra?.();
                  }}
                  className={SEKUNDAR_ORD}
                >
                  {kvitto.angrar ? <OpsSpinner size="sm" decorative /> : null}
                  {kvitto.angrar ? o("angrar") : o("angra")}
                </button>
              ) : null}
              <button ref={stang} type="button" data-talk-stang="" onClick={onAvbryt} className={PRIMAR}>{o("stang")}</button>
            </div>
          ) : null}
        </>
      ) : null}
      {lage === "rost" && rost ? (
        <div className="flex items-center gap-3">
          {rost.upplasning ? hogtalare(rost.upplasning, "") : null}
          {rost.steg === "laser" ? (
            <button type="button" data-talk-rost-stoppa="" onClick={rost.onStoppa} className={SEKUNDAR_ORD}>
              <StoppIkon size={16} />
              {o("rostStoppa")}
            </button>
          ) : null}
          <button ref={rostKlar} type="button" data-talk-rost-klar="" aria-label={o("rostKlarNamn")} onClick={onAvbryt} className={PRIMAR}>{o("klar")}</button>
        </div>
      ) : null}
      {lage === "fel" ? (
        <div className="flex min-w-0 flex-col gap-3">
          <p role="alert" data-talk-fel="" className="m-0 text-etikett text-danger">{fel ? talkTextPa(fel, sprak) : o("felOkant")}</p>
          <div className="flex items-center gap-3">
            {kanIgen || kanTillatMikrofon || kanNyInspelning || kanReserv ? (
              <button type="button" aria-label={o("avbryt")} data-talk-avbryt="" onClick={onAvbryt} className={SEKUNDAR}>
                <KryssIkon size={18} />
              </button>
            ) : null}
            {kanIgen ? (
              <button type="button" onClick={onIgen} className={PRIMAR}>{o("forsokIgen")}</button>
            ) : null}
            {kanTillatMikrofon ? (
              <button type="button" data-talk-mikrofon="" onClick={onTillatMikrofon || onStart} className={PRIMAR}>
                <MikrofonIkon size={18} />
                {o("tillatMikrofon")}
              </button>
            ) : null}
            {kanNyInspelning ? (
              <button type="button" data-talk-spela-in-igen="" onClick={onTillatMikrofon || onStart} className={PRIMAR}>
                <MikrofonIkon size={18} />
                {o("spelaInIgen")}
              </button>
            ) : null}
            {kanReserv ? (
              <button type="button" data-talk-reserv="" onClick={onSpelaIStallet} className={PRIMAR}>
                <MikrofonIkon size={18} />
                {o("spelaIStallet")}
              </button>
            ) : null}
            {!kanIgen && !kanTillatMikrofon && !kanNyInspelning && !kanReserv ? (
              <button type="button" onClick={onAvbryt} className={PRIMAR}>{o("stang")}</button>
            ) : null}
          </div>
        </div>
      ) : null}
      {visaMal ? (
        <div className="flex min-w-0 flex-col gap-1.5">
          <span id={malEtikett} className="text-meta text-ink-muted">{o("skickasTill")}</span>
          {/* ⛔ SPÅRET ÄR NEDSÄNKT OCH DET VALDA LYFT, i båda lägena. `bg-raised` som valt blev MÖRKARE än spåret i mörkt läge
              (#262d26 mot #323a32), alltså omvänt. `sunken` med en hårlinje och `hover` som valt går åt rätt håll i båda. */}
          <div role="radiogroup" aria-labelledby={malEtikett} className="flex min-w-0 gap-1 rounded-full bg-sunken p-1 ring-1 ring-line ring-inset">
            {mal.map((m) => {
              const vald = m.id === valtId;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={vald}
                  data-inspelning-mal={m.id}
                  onClick={() => onValj?.(m.id)}
                  className={`inline-flex min-h-11 min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center rounded-full px-2 text-center text-etikett leading-tight [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${vald ? "bg-hover font-medium text-ink" : "text-ink-muted hover:text-ink"}`}
                >
                  {m.etikett}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      {/* ⛔ VART DET SAGDA GÅR, MEDAN MAN PRATAR (0.226.0, cllp/ops-framework#592). Raden säger det innan Klar, och Något annat ger menyn
          för den här omgången. Den står kvar i läget hört medan texten skrivs ut, eftersom det är där det sagda väntar på att gå. */}
      {samtalet?.direkt && (lyssnar || direktHort) ? (
        <div data-talk-samtalet="" className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center text-ink-muted"><TradIkon size={16} /></span>
          <span className="min-w-0 flex-1 truncate text-etikett text-ink-secondary">{samtalet.rad}</span>
          <button ref={nagotAnnat} type="button" data-talk-nagot-annat="" onClick={valjNagotAnnat} className={NAGOT_ANNAT}>{o("nagotAnnat")}</button>
        </div>
      ) : null}
      {lyssnar ? (
        <div className="flex items-center gap-3">
          <button type="button" aria-label={o("avbryt")} data-talk-avbryt="" onClick={avbryt} className={SEKUNDAR}>
            <KryssIkon size={18} />
          </button>
          <button ref={klarKnapp} type="button" aria-label={klarEtikett} data-talk-skicka="" onClick={onKlar} className={PRIMAR}>
            <StoppIkon size={14} />
            {o("klar")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Fältet som ligger över appen medan man pratar.
 *
 * ⛔ KLAR STANNAR SYNLIG. Den nedfällda pillen gömde den enda knappen som sparar, och då var krysset kvar som
 * avslutning. Fältet fälls inte längre ned.
 *
 * ══ ⛔ EN EGEN RADIX-DIALOG, INTE MODAL, I EN PORTAL (0.231.0, cllp/ops-framework#602) ═══════════════════════════════════════
 *
 * CP 2026-11-15: "TAlk finns ju inte när man skall skriva text i ärenden mm." Ytan ska synas och gå att använda ovanpå en öppen panel, också när
 * panelen är en modal Radix-dialog (`OpsRadPanel`). Förut var ytan en `div` i skalet med `role="dialog"`, och ovanpå en modal hade den tre fel
 * på en gång: Radix fokusfälla drog tillbaka fokus till panelen när Klar fick det (`.focus()` i `OpsInspelning` slog aldrig igenom, och Tab
 * nådde inte ytan), Radix döljer allt utanför en modal med `aria-hidden` (skalets element med ytan i), och ett tryck på ytan räknades som ett
 * tryck utanför panelen och stängde den.
 *
 * Den rena vägen är att ytan själv är ett Radix-lager, med samma `@radix-ui/react-dialog` som panelerna:
 *   - EN EGEN FOKUSRAM (`FocusScope`). Radix håller en stapel av dem, och den som öppnas sist gäller: panelens fokusfälla vilar medan ytan är
 *     öppen och vaknar när den stängs. Klar, Avbryt och Något annat tar fokus och tangentbord, och fokusflyttarna i `OpsInspelning` fungerar.
 *   - ETT EGET LAGER (`DismissableLayer`). Ett lager som öppnas efter en modal får `pointer-events: auto` av Radix, så ytan går att trycka på.
 *   - EN PORTAL I <body>, utanför skalets element. En portal som skapas efter panelen döljs inte av panelens `aria-hidden`, och `aria-live="off"`
 *     håller den synlig också när ytan öppnades före panelen (Radix lämnar element med `aria-live` orörda; `off` ändrar ingenting annat).
 *   - `OVANFOR_PANEL`: panelen stängs inte av ett tryck på ytan (`skyddaOvanforPanel` i panelens `onInteractOutside`).
 * Inte modal: under ytan går panelen och sidan att använda som förut, och inget tryck utanför stänger ytan (`stangsBaraAvSinaKnappar`).
 * ⛔ Två saker följer med lagret och är medvetna: Escape gör ingenting medan ytan är öppen (förut gjorde den ingenting med ytan; ovanpå en panel
 * hade den stängt panelen under det man pratade in i), och Tab stannar inom ytan medan den är öppen, som i varje Radix-dialog.
 *
 * @param {{
 *   lage: import("../lib/talk.js").Talklage,
 *   fel?: string,
 *   niva: () => number,
 *   sekunder?: number,
 *   tak?: number,
 *   framsteg?: number | null,
 *   kanIgen?: boolean,
 *   text?: string,
 *   textFel?: string,
 *   medText?: boolean,
 *   skickarText?: string,
 *   kvitto?: TalkKvittoVy | null,
 *   onAngra?: () => void,
 *   onSkicka: () => void,
 *   onAvbryt: () => void,
 *   onIgen?: () => void,
 *   onTillatMikrofon?: () => void,
 *   onInstallningar?: () => void,
 *   marke?: import("react").ReactNode,
 *   mal?: ReadonlyArray<{ id: string, etikett: string }>,
 *   valt?: string | null,
 *   onValj?: (id: string) => void,
 *   vidare?: TalkVidare,
 *   onAgent?: () => void,
 *   onAnteckning?: () => void,
 *   samtalet?: TalkSamtalVy,
 *   textVantar?: boolean,
 *   utskriftFel?: string,
 *   onSkrivUt?: () => void,
 *   kanSpelaIStallet?: boolean,
 *   onSpelaIStallet?: () => void,
 *   onLank?: (href: string, event: any) => void,
 *   vy?: string,
 *   rost?: TalkRostVy,
 *   onSamtal?: () => void,
 * }} props `medText`, `skickarText`, `kvitto` och `onAngra` (0.97.0) kommer ur `useTalk` med samma namn (`onAngra` är `angra`).
 *   `vidare` och `onAgent` (0.105.0: `useTalk().agent`) går som de är till `OpsInspelning`, liksom `onAnteckning` (`useTalk().anteckning`),
 *   `textVantar`, `utskriftFel` och `onSkrivUt` (0.114.0: `useTalk().textVantar`, `.utskriftFel`, `.skrivUt`). `samtalet` (0.226.0) är
 *   `useTalk().samtalet`.
 */
export function OpsTalk({ lage, fel, niva, sekunder = 0, tak = MAX_SEKUNDER, framsteg = null, kanIgen = false, text = "", textFel = "", medText = false, skickarText = TALK_SKICKAR_TEXT, kvitto = null, onAngra, onSkicka, onAvbryt, onIgen = () => {}, onTillatMikrofon, onInstallningar, marke, mal = [], valt = null, onValj, vidare, onAgent, onAnteckning, samtalet, textVantar, utskriftFel, onSkrivUt, kanSpelaIStallet, onSpelaIStallet, onLank, vy, rost, onSamtal }) {
  /*
   * ⛔ ALDRIG UNDER TANGENTBORDET (0.232.0, cllp/ops-framework#602). CP 2026-11-16 om fältikonen: TALK "hamnade lite på olika platser". Ytan står
   * `fixed` mot layoutfönstrets underkant, och på iOS ligger tangentbordet över den delen utan att layoutfönstret krymper. Är tangentbordet uppe
   * medan ytan är öppen (huvudets TALK på en dator med skärmtangentbord, eller ett fält som behöll fokus) lyfts ytan med det som tangentbordet
   * täcker (`useTangentbordTackt`, samma mätning som chatten och bottenraden). Utan tangentbord är talet 0 och ingenting ändras. Mikrofonen i
   * fältet släpper fokus när den startar TALK, så där fälls tangentbordet ned och ytan står på sin vanliga plats ovanför bottenraden.
   */
  const tackt = useTangentbordTackt();
  if (lage === "vila" || lage === "trycker") return null;
  return (
    <Dialog.Root open modal={false} onOpenChange={stangsBaraAvSinaKnappar}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          data-ops-talk=""
          data-lage={lage}
          {...{ [OVANFOR_PANEL]: "" }}
          aria-live="off"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          // ⛔ SAMMA KANT SOM ARKEN, PLUS LUFT (granskningen av PR 366, BÖR 3). Här stod `env(...)+5.5rem`, en gissning av bottenradens
          // höjd som varken följde tokenen eller räknade med skalets spelrad, så fältet låg delvis över dem.
          style={/** @type {import("react").CSSProperties} */ ({ "--talk-tangentbord": `${tackt}px` })}
          className="fixed inset-x-3 bottom-[calc(var(--bottom-nav-h)+var(--safe-bottom)+var(--spelrad-h,0px)+var(--talk-tangentbord,0px)+0.75rem)] z-(--z-dropdown) mx-auto max-w-md outline-none md:bottom-[calc(1.5rem+var(--spelrad-h,0px)+var(--talk-tangentbord,0px))]"
        >
          <Dialog.Title className="sr-only">TALK</Dialog.Title>
          <div className="rounded-3xl border border-line-strong bg-raised p-4 shadow-lg">
            <OpsInspelning
              lage={lage}
              fel={fel}
              niva={niva}
              sekunder={sekunder}
              tak={tak}
              framsteg={framsteg}
              kanIgen={kanIgen}
              text={text}
              textFel={textFel}
              medText={medText}
              skickarText={skickarText}
              kvitto={kvitto}
              onAngra={onAngra}
              onKlar={onSkicka}
              onAvbryt={onAvbryt}
              onIgen={onIgen}
              onTillatMikrofon={onTillatMikrofon}
              onInstallningar={onInstallningar}
              marke={marke}
              mal={mal}
              valt={valt}
              onValj={onValj}
              vidare={vidare}
              onAgent={onAgent}
              onAnteckning={onAnteckning}
              samtalet={samtalet}
              textVantar={textVantar}
              utskriftFel={utskriftFel}
              onSkrivUt={onSkrivUt}
              kanSpelaIStallet={kanSpelaIStallet}
              onSpelaIStallet={onSpelaIStallet}
              onLank={onLank}
              vy={vy}
              rost={rost}
              onSamtal={onSamtal}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * TALK:s yta stängs bara av sina egna knappar (Klar, Avbryt, Stäng och valen), som före 0.231.0. Radix ber om att stänga en dialog på Escape,
 * på ett tryck utanför och när fokus lämnar den, och inget av det stängde ytan förut: man pratar och trycker samtidigt i panelen under.
 */
function stangsBaraAvSinaKnappar() {}
