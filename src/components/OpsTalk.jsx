import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MAX_SEKUNDER, SPARAT_MS, TALK_SKICKAR_TEXT, TALK_INGET_LJUD, TALK_INGET_TAL, barTystnad, TALK_TEXTFEL, TALK_ANSLUTNING_TAPPAD, ORD_TALK, igenkanningensSprak, kontrolleraSamtalet, kontrolleraAgenter, agentensForval, kontrolleraSkickarText, talkFeltext, talkKvitto, talkMiljo, talkKnappNamn, talkNasta, talkOrd, webblasarensIgenkanning, arWebKit, webblasarensInspelare, skapaIgenkanningsniva, talkAnteckningsLank } from "../lib/talk.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { TALK_MAL, fangaTalkfalt, lyssnaPaTryck, tagFangst } from "../lib/talkfalt.js";
import { OVANFOR_PANEL } from "../lib/panellager.js";
import { rapporteraFel } from "../lib/felrapport.js";
import { forraOmgangen, noteraOmgangsslut } from "../lib/talklogg.js";
import { TALK_PRICKAR, TalkPrickar } from "./TalkPrickar.jsx";
import { useLangtryck, KORTKOMMANDO } from "./useLangtryck.js";
import { OpsVantar } from "./OpsVantar.jsx";
import { OpsButton } from "./OpsButton.jsx";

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
 * @property {(text: string, agentId?: string) => void | import("../lib/talkrost.js").Talkrost | Promise<void | import("../lib/talkrost.js").Talkrost>} [onAgent] (0.105.0) Agent-knappen. Med den lämnar Klar inte det sagda till `onTalk`:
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
 * @property {ReadonlyArray<{ id: string, namn: string, ikon?: import("react").ReactNode }>} [agenter] (cllp/lifehub.app#1445) Valen för Agent, i ordning. `ikon` (cllp/lifehub.app#1853) är agentens bild, före namnet i listan. Appen ger den inbyggda som ett av valen. Med minst ett val heter knappen
 *   förvalets `namn` i stället för Agent, och `onAgent` får valets `id` som andra argument. Med fler än ett får knappen en chevron (en egen tryckyta i samma knapp) som öppnar listan,
 *   och ett val i listan skickar det sagda dit direkt, bara den här gången. Med ett eller inget val ritas ingen chevron. Utan `agenter` är det som förut: knappen heter Agent och
 *   `onAgent` anropas med bara texten. Vågikonen går till förvalet, och Försök igen till agenten som valdes sist.
 * @property {string} [agentForval] (cllp/lifehub.app#1445) `id` för förvalet bland `agenter`. Saknas det, eller finns det inte bland valen, är det första valet förval.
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

/*
 * ══ ⛔ RÖSTDELEN HÄMTAS FÖRST VID TRYCKET (cllp/ops-framework#677) ═══════════════════════════════════════════════════════════════
 *
 * Mätt i cllp/lifehub.app PR 1057 (två byggen i samma pass, Node 22, 2026-12-02): ramverket 0.281.0 gjorde appens startbunt 856 byte större
 * (gzip), `lib/talkrost.js` +790, `components/OpsTalk.js` +367 och `lib/talk.js` +108. Skalet importerar `useTalk` för mikrofonen, och den
 * här filen importerade både ytan (`OpsInspelning`) och allt i `talkrost.js` (slutord, bekräftelsen, uppläsningen) statiskt. Allt det
 * används först när någon har tryckt, men laddades före första vyn i varje app med TALK. Appen höjde sitt tak tre gånger för att komma förbi.
 *
 * Nu står ytan och det kroken behöver ur `talkrost.js` i `OpsTalkRostdel.jsx`, som hämtas med `import()`:
 *
 *   1. VID TRYCKET. Varje väg som startar en omgång (`ner`, `direkt`, och därmed `tillFalt`, `rostSamtal` och "Tillåt mikrofon") börjar
 *      hämta röstdelen i samma händelse. ⛔ INSPELNINGEN VÄNTAR INTE PÅ DEN: mikrofonen och igenkänningen öppnas i trycket som förut
 *      (de bor i `talk.js`), eftersom WebKit bara släpper dem i en gest. Det som väntar är ytan, och det som behöver `talkrost.js`.
 *   2. MEDAN DEN KOMMER visar mikrofonknappen väntan (`useTalk().laddar`: snurran, `aria-busy` och namnet "TALK, startar"), och där ytan
 *      ska stå står `OpsVantar` med samma ord. Ett tryck i ytan (Klar, Agent) kan inte ske innan ytan finns, och ett varv i ett röstsamtal
 *      väntar på röstdelen innan det läser svaret (`iRostdelen`).
 *   3. FALLER HÄMTNINGEN (nätet, eller en ny version där den gamla biten är borta) står felet där ytan skulle ha stått, med Försök igen och
 *      Avbryt, och det rapporteras (`steg: "rostdel"`). Aldrig en tyst mikrofon som spelar in utan yta. Försök igen hämtar på nytt: till
 *      skillnad från `lazy` minns `laddaRostdelen` inte ett misslyckande.
 *   4. EN GÅNG PER SIDA. Modulen och löftet bor på modulnivå, så alla krokar och ytor på sidan delar samma hämtning.
 *
 * ⛔ CHATTENS VÅGIKON. Ett röstsamtal som börjar i agentens chatt låser upp uppläsningen i trycket (`forberedUpplasning`), och det kräver
 * röstdelen i samma ögonblick. Chatten ber därför skalet hämta den när vågikonen ritas (`TalkfaltKontext.forberedRost`), och chatten är
 * själv en lat sida: startbunten bär den inte.
 *
 * Vakten `check:delbarhet` mäter att `OpsInspelning`, `slutordSist`, `talkBekraftelse` och `webblasarensUpplasning` inte ligger i en
 * startfil som importerar `OpsAppShell`, och proven i `talk-rostdel-677.test.jsx` att hämtningen startar först vid trycket.
 */

/** @typedef {typeof import("./OpsTalkRostdel.jsx")} Rostdel */

/**
 * Röstdelen på sidan: modulen när den finns, felet när hämtningen föll, och löftet medan den pågår.
 * @type {{ del: Rostdel | null, fel: unknown, laddar: Promise<Rostdel> | null }}
 */
const rostdelen = { del: null, fel: null, laddar: null };
/** @type {Set<() => void>} */
const rostdelLyssnare = new Set();
/** Räknas upp vid varje ändring, så att `useSyncExternalStore` ser den. */
let rostdelVersion = 0;
const rostdelAndrad = () => {
  rostdelVersion += 1;
  for (const l of rostdelLyssnare) l();
};

/**
 * Hämtar röstdelen, eller ger den som redan finns. Ett löfte i taget: anrop medan hämtningen pågår får samma löfte. Ett fel sparas (ytan visar
 * det), rapporteras och avvisar med `ORD_TALK.felRostdel`, och nästa anrop hämtar på nytt.
 * @returns {Promise<Rostdel>}
 */
export function laddaRostdelen() {
  if (rostdelen.del) return Promise.resolve(rostdelen.del);
  if (rostdelen.laddar) return rostdelen.laddar;
  const hadeFel = rostdelen.fel !== null;
  rostdelen.fel = null;
  rostdelen.laddar = import("./OpsTalkRostdel.jsx").then(
    (m) => {
      rostdelen.del = m;
      rostdelen.laddar = null;
      rostdelAndrad();
      return m;
    },
    (fel) => {
      rostdelen.fel = fel ?? new Error("okänt fel");
      rostdelen.laddar = null;
      rapporteraFel(fel, { yta: "OpsTalk", steg: "rostdel" });
      rostdelAndrad();
      throw new Error(ORD_TALK.felRostdel.sv, { cause: fel });
    },
  );
  // Ett nytt försök efter ett fel: ytan går från felet till väntan.
  if (hadeFel) rostdelAndrad();
  return rostdelen.laddar;
}

/**
 * Börjar hämta röstdelen om den inte finns, utan att vänta. Felet tas om hand av `laddaRostdelen` (sparat, rapporterat och visat där ytan står),
 * så avvisningen här är redan sagd.
 */
function forberedRostdelen() {
  if (!rostdelen.del) laddaRostdelen().catch(() => {});
}

/**
 * Kör `f` med röstdelen: direkt när den finns, annars när den hämtats. Ett fel i hämtningen avvisar, och den som kedjar på visar det.
 * @template T
 * @param {(d: Rostdel) => T} f
 * @returns {T | Promise<T>}
 */
function iRostdelen(f) {
  return rostdelen.del ? f(rostdelen.del) : laddaRostdelen().then(f);
}

/** @param {() => void} l */
const prenumereraRostdel = (l) => {
  rostdelLyssnare.add(l);
  return () => {
    rostdelLyssnare.delete(l);
  };
};
const rostdelensVersion = () => rostdelVersion;

/** Ritar om när röstdelen kommit eller fallit. Läs `rostdelen` efter anropet. */
function useRostdelen() {
  useSyncExternalStore(prenumereraRostdel, rostdelensVersion, rostdelensVersion);
}

/**
 * Röstdelen där den bara kan användas efter att den hämtats: i ett röstsamtal som redan läser svar (`startaRost` och det som följer), och i ytans
 * egna tryck. Saknas den är det ett programfel, och det kastar med ett namn i stället för att läsa ett fält på `null`.
 * @returns {Rostdel}
 */
const rd = () => {
  if (rostdelen.del) return rostdelen.del;
  throw new Error("TALK: röstdelen används innan den hämtats (cllp/ops-framework#677).");
};

/**
 * @param {TalkVal & { onKlick: () => void }} val `onKlick` är det ett vanligt tryck gör, Skapa.
 */
export function useTalk({ onTalk, onKlick, onAgent, agenter, agentForval, onAnteckning, tillText, samtalet, inspelare, igenkanning, baraIgenkanning = false, skickarText, maxSekunder = MAX_SEKUNDER, upplasning }) {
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
  // (#677) Ritar om när röstdelen kommit eller fallit: slutorden, tystnaden och högtalarens val läses ur den.
  useRostdelen();
  const onAgentRef = useRef(onAgent);
  onAgentRef.current = onAgent;
  // (cllp/lifehub.app#1445) Valen för Agent. Prövas här också, för kroken kan användas utan skalet.
  kontrolleraAgenter(agenter, agentForval, "useTalk");
  const agenterRef = useRef(agenter);
  agenterRef.current = agenter;
  const agentForvalRef = useRef(agentForval);
  agentForvalRef.current = agentForval;
  /** Agenten som valdes i listan och väntar på att få det sagda (valet gäller bara den här gången). `undefined`: förvalet. */
  const agentValRef = useRef(/** @type {string | undefined} */ (undefined));
  /** Agenten det sagda senast lämnades till, så att Försök igen går till samma. */
  const senastAgentId = useRef(/** @type {string | undefined} */ (undefined));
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
  /** (0.308.0, cllp/lifehub.app#957) Igenkänningens anslutning försöker igen (`onAnslutning("ansluter-igen")`). Gäller bara medan man pratar. */
  const [ansluterIgen, setAnsluterIgen] = useState(false);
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
    if (upplasningRef.current === undefined) {
      // (#677) Förvalet bor i röstdelen. Innan den hämtats finns ingen uppläsare att låsa upp, och ingen att läsa med: ett svar läses först efter
      // `iRostdelen`, och då finns den.
      if (!rostdelen.del) return null;
      upplasningRef.current = rostdelen.del.webblasarensUpplasning();
    }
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
  /**
   * (CP 2026-11-18) Högtalarknappen: personens val, sparat som temat. Förval på.
   * ⛔ (#677) Det sparade valet läses ur röstdelen, en gång, när den finns (`upplasningSparad`). Personens val i det här besöket
   * (`upplasningVald`) går före. `upplasningPaNu` läser båda vid anropet och inte ur förra renderingen: ett svar som läses i samma varv som
   * röstdelen kom får då det sparade valet och inte förvalet.
   */
  const upplasningSparad = useRef(/** @type {boolean | null} */ (null));
  const [upplasningVald, setUpplasningPaState] = useState(/** @type {boolean | null} */ (null));
  const upplasningValdRef = useRef(upplasningVald);
  upplasningValdRef.current = upplasningVald;
  const upplasningPaNu = () => {
    if (upplasningValdRef.current !== null) return upplasningValdRef.current;
    if (upplasningSparad.current === null && rostdelen.del) upplasningSparad.current = rostdelen.del.lasUpplasningPa();
    return upplasningSparad.current ?? true;
  };
  const upplasningPa = upplasningPaNu();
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
    if (r.varv >= rd().ROST_MAX_VARV) {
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
    if (!upplasningPaNu() || rostNotisRef.current) return null;
    const u = upplasaren();
    if (!u) setRostNotis("rostUtanUpplasning");
    return u;
  };
  /**
   * Ett svar att vänta på, visa och läsa upp. `varv` är vilket svar i ordningen det är.
   * @param {import("../lib/talkrost.js").Talkrost} talkrost @param {number} varv
   */
  const startaRost = (talkrost, varv) => {
    // (#677) Ett svar att läsa finns bara efter `iRostdelen`, så röstdelen finns här.
    const { ROST_SVAR_MAX_MS, helaMeningar, lasIOrdning, upplasningensSprak, upplasningsdel } = rd();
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
    /** @type {ReturnType<Rostdel["lasIOrdning"]> | null} */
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
      // ⛔ 0.306.2 (cllp/lifehub.app#1250): JÄMFÖRELSEN GÖRS I DET SOM LÄSES UPP, inte i utkastet. Uppläsningen tar bort länkar, så `lastTill`
      // räknas i den texten, och det som redan lästs (`lastText`) är en bit av den.
      const del = upplasningsdel(utkast).las;
      if (lastText && !del.startsWith(lastText)) {
        lastTill = 0;
        lastText = "";
      }
      const { meningar, till } = helaMeningar(del, lastTill);
      if (meningar.length === 0) return;
      const k = koNu();
      if (!k) return;
      lastTill = till;
      lastText = del.slice(0, till);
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
   * (#677) Appens svar efter Agent, samtalet eller ett varv: en `Talkrost` läses upp, allt annat stänger fältet. Bara ett objekt kan vara en
   * `Talkrost` (`talkrostUr`), och bara då behövs röstdelen: ett svar utan röst stänger fältet utan att vänta på den. Faller hämtningen avvisar
   * löftet, och kedjan som anropade visar felet med det sagda kvar, som när agenten inte nåddes.
   * @param {unknown} svar
   * @param {number} varv
   * @param {() => boolean} aktuell Gäller svaret fortfarande när röstdelen kommit?
   * @returns {void | Promise<void>}
   */
  const svaraMedRost = (svar, varv, aktuell) => {
    if (!svar || typeof svar !== "object") {
      skickaRef.current({ typ: "lamnat" });
      return undefined;
    }
    return iRostdelen((d) => {
      if (!aktuell()) return;
      const r = d.talkrostUr(svar);
      if (r) startaRost(r, varv);
      else skickaRef.current({ typ: "lamnat" });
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
    const pa = !upplasningPaNu();
    upplasningValdRef.current = pa;
    setUpplasningPaState(pa);
    // Knappen står i ytan, och ytan finns bara med röstdelen.
    rd().sparaUpplasningPa(pa);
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
    if (typeof onAgentRef.current !== "function" || !upplasningPaNu()) return;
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
   *
   * ⛔ (0.308.0, cllp/lifehub.app#957) ANSLUTNINGEN SOM GAV UPP (`onAnslutning("tappad")`) är ett eget fel: det som saknades var nätet, så raden
   * säger att det man sa inte kom fram och läget ger "Spela in igen" (`kanSpelaInIgen`), inte "Spela in i stället".
   * @param {number} mitt
   * @param {string} [kod] Koden igenkänningen gav `onFel`.
   * @param {boolean} [anslutning] Anslutningen gav upp.
   */
  const igenkanningenFoll = (mitt, kod, anslutning = false) => {
    const l = lageRef.current.lage;
    if (mitt !== forsok.current || !monterad.current || (l !== "haller" && l !== "lyssnar")) return;
    if (egenIgenkanning.current) {
      const k = typeof kod === "string" && kod ? kod : "okand";
      rapporteraFel(new Error(`Taligenkänningen föll: ${k}`), { yta: "OpsTalk", steg: "igenkanning", kod: k, egenIgenkanning: true, ...(anslutning ? { anslutning: "tappad" } : {}), ...igenkanningensSammanhang(true) });
    }
    noteraSlut("fel");
    setAnsluterIgen(false);
    if (!anslutning) setReserv(true);
    skicka({ typ: "fel", text: anslutning ? TALK_ANSLUTNING_TAPPAD : ORD_TALK.felIgenkanning.sv });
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
      if (h.typ === "ner" || h.typ === "direkt") {
        forberedIgenkanning(h.typ);
        // ⛔ (#677) Röstdelen börjar hämtas i samma tryck. Inspelningen nedan väntar inte på den: mikrofonen öppnas i gesten som förut.
        forberedRostdelen();
      }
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
        setAnsluterIgen(false);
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
        setAnsluterIgen(false);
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
                  // ⛔ (0.308.0, cllp/lifehub.app#957) Igenkänningens anslutning: "Ansluter igen…" medan den försöker, och en rad när den gett upp.
                  // Ett okänt läge gör ingenting. Med inspelare spelas ljudet in ändå, så där säger textraden det, som vid `onFel`.
                  onAnslutning: (/** @type {import("../lib/talk.js").Igenkanningsanslutning} */ anslutning) => {
                    if (mitt !== forsok.current || !monterad.current) return;
                    if (anslutning === "ansluter-igen") setAnsluterIgen(true);
                    else if (anslutning === "ansluten") setAnsluterIgen(false);
                    else if (anslutning === "tappad") {
                      setAnsluterIgen(false);
                      if (bara) igenkanningenFoll(mitt, "anslutning-tappad", true);
                      else setTextFel(TALK_TEXTFEL);
                    }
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
       * @param {string} [valdAgent] (cllp/lifehub.app#1445) Agenten som valdes i listan. Utan den: förvalet.
       */
      const lamnaTillAgent = (post, valdAgent) => {
        satMal("agent");
        const mottagare = onAgentRef.current;
        // (cllp/lifehub.app#1445) Med valen får mottagaren agentens id: det valda, annars förvalet. Utan valen anropas den som förut, med bara texten.
        const lista = agenterRef.current;
        const agentId = lista && lista.length > 0 ? (lista.find((x) => x.id === valdAgent) ?? agentensForval(lista, agentForvalRef.current))?.id : undefined;
        senastAgentId.current = agentId;
        return Promise.resolve()
          .then(() => {
            if (typeof mottagare !== "function") throw new Error(ORD_TALK.felAgent.sv);
            return agentId === undefined ? mottagare(post.text ?? "") : mottagare(post.text ?? "", agentId);
          })
          .then((svar) => {
            if (!monterad.current) return;
            senast.current = null;
            setKanIgen(false);
            // ⛔ (lifehub.app#870 skiva 4) Ett svar att läsa upp: fältet står kvar och pratar tillbaka.
            return svaraMedRost(svar, 1, () => monterad.current);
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
            return svaraMedRost(svar, 1, () => monterad.current);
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
            return svaraMedRost(svar, r.varv + 1, () => monterad.current && rost.current === r);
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
        if (nasta.gor === "agent") {
          const val = agentValRef.current;
          agentValRef.current = undefined;
          lamnaTillAgent(post, val);
        } else if (nasta.gor === "samtalet") lamnaTillSamtalet(post);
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
          if (senastMal.current === "agent") lamnaTillAgent(post, senastAgentId.current);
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
        /*
         * ⛔ (#677) MED VALEN LÄSES SLUTORDEN UR RÖSTDELEN (`utanSlutord`, `arKlarfras`). Den hämtades vid trycket och finns nästan alltid. Föll
         * hämtningen ges `null`, och det sagda går ändå vidare oförändrat till menyn: att tappa det personen sade för att en bit inte kom är
         * värre än en överlämning som står kvar sist. Ytan säger samtidigt att TALK inte gick att läsa in, med Försök igen.
         */
        /** @type {Promise<Rostdel | null> | null} */
        const rostdel = typeof onAgentRef.current === "function" ? Promise.resolve().then(() => iRostdelen((d) => d)).catch(() => null) : null;
        Promise.all([ljudet, texten, rostdel])
          .then(([ljud, hord, d]) => {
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
            const sagt = hord && typeof onAgentRef.current === "function" && d ? d.utanSlutord(hord) : hord;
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
                if (d && d.arKlarfras(hord)) {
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
  // (#677) Tiderna bor i röstdelen. Ett röstsamtal som börjar i chatten innan den hämtats väntar med tystnaden tills den finns.
  const rostLyssnar = tillstand.lage === "lyssnar" && rostSteg === "lyssnar" && omgangsText === true && rostdelen.del !== null;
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
    }, rostHarText ? rd().ROST_TYSTNAD_MS : rd().ROST_INGET_TAL_MS);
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
  // (#677) Slutorden känns igen av röstdelen. Innan den hämtats hörs inga slutord, och ett ord som redan står sist hörs när den kommit (kroken ritas om).
  const slutordLyssnar = (tillstand.lage === "lyssnar" || tillstand.lage === "haller") && omgangsText === true && typeof onAgent === "function" && rostdelen.del !== null;
  const slutordHort = slutordLyssnar && rd().slutordSist(text);
  useEffect(() => {
    if (!slutordHort) return undefined;
    const { SLUTORD_VANTA_MS, slutordSist } = rd();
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
  /**
   * ⛔ #1340 SKIVA 2: TIMERN ÄR `useLangtryck`, INTE EN EGEN. Hålltiden (450 ms), den synliga hållningen (`data-haller` efter 150 ms, ritad av `LANGTRYCK_SYNS`) och tangentbordet
   * (Shift+F10 och ContextMenu) är samma som i alla andra ytor med ett långtryck. Före skivan hade knappen en egen timer på `talk.js`-talet och inget av det andra.
   * `rorelsePx: Infinity`: TALK hålls in medan man pratar och knappen är `touch-none`, så en rörelse avbryter ingenting (kroken avbröt annars vid 8 px, och ett släpp då hade blivit ett tryck: Skapa).
   * Tangentbordet startar inspelningen utan att ett finger hålls: kroken skickar `ner` först om knappen vilar, och inspelningen avslutas med Klar eller Avbryt som när fingret lyfts.
   * Klicket efter släppet sväljs fortfarande av `svalj` här, inte av kroken (`onClickCapture` tas inte med): två spärrar för samma klick lämnar den ena kvar till nästa tryck.
   */
  const lang = useLangtryck({
    onLangtryck: () => {
      if (lageRef.current.lage === "vila") skicka({ typ: "ner" });
      skicka({ typ: "langtryck" });
    },
    rorelsePx: Infinity,
  });
  const knapp = {
    "aria-keyshortcuts": KORTKOMMANDO,
    onKeyDown: lang.handelser.onKeyDown,
    onPointerDown: (/** @type {import("react").PointerEvent} */ e) => {
      if (e.button !== undefined && e.button !== 0) return;
      svalj.current = true;
      skicka({ typ: "ner" });
      lang.handelser.onPointerDown(e);
    },
    onPointerUp: () => {
      skicka({ typ: "upp" });
    },
    onPointerCancel: () => {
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

  /**
   * Prövningen bakom `tillFalt` och `varforInteFalt` (cllp/lifehub.app#1218): fältet fångat, eller skälet till att det inte går. EN prövning för
   * beslutet och för skälet i felrapporten (regel 2).
   * @param {Element} el
   * @returns {{ falt: import("../lib/talkfalt.js").Talkfangst, skal?: undefined } | { falt?: undefined, skal: "valen-saknas" | "upptagen" | "inte-registrerat" }}
   */
  const provaFalt = (el) => {
    if (typeof onAgentRef.current !== "function") return { skal: "valen-saknas" };
    if (TALK_UPPTAGEN_LAGEN.has(lageRef.current.lage)) return { skal: "upptagen" };
    const falt = fangaTalkfalt(el);
    return falt ? { falt } : { skal: "inte-registrerat" };
  };

  return {
    lage: tillstand.lage,
    fel: tillstand.fel,
    /**
     * (cllp/ops-framework#677) En omgång har börjat och röstdelen (ytan, slutorden, uppläsningen) hämtas fortfarande. Mikrofonknappen visar väntan
     * så länge (snurran, `aria-busy`, namnet "TALK, startar"). Falsk när hämtningen fallit: då står felet där ytan skulle ha stått (`OpsTalk`).
     */
    laddar: !rostdelen.del && rostdelen.fel === null && tillstand.lage !== "vila" && tillstand.lage !== "trycker",
    /**
     * (#677) Börjar hämta röstdelen utan att vänta. För en yta som kan börja ett röstsamtal utan TALK:s egen knapp (chattens vågikon): uppläsningen
     * låses upp i trycket och behöver då röstdelen redan.
     */
    forberedRost: forberedRostdelen,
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
      const p = provaFalt(el);
      if (!p.falt) return false;
      const f = p.falt;
      uttryckligtFalt.current = f;
      laastStart.current = false;
      skicka({ typ: "direkt" });
      // Startade inte omgången (ett läge där `direkt` inte gäller) ligger fältet inte kvar till nästa.
      const startad = uttryckligtFalt.current === null;
      uttryckligtFalt.current = null;
      return startad;
    },
    /**
     * ⛔ (cllp/lifehub.app#1218, fel 2) Varför `tillFalt(el)` svarade `false`, för felrapporten från fältets mikrofon (`useTalkfalt`). CP:s
     * mikrofon i fältet Rubrik i påminnelsens dialog gjorde ingenting i iOS-appen, och i jsdom och Chrome går det inte att återskapa. Samma
     * prövning som `tillFalt` (`provaFalt`), så att skälet inte kan glida isär från beslutet. `nej` när inget av de kända hindren gäller, alltså
     * när `direkt` inte gav en omgång. `lage` är TALK:s läge just nu. Läses direkt efter ett nej, innan något ändrats.
     * @param {Element} el
     * @returns {{ skal: "valen-saknas" | "upptagen" | "inte-registrerat" | "nej", lage: import("../lib/talk.js").Talklage }}
     */
    varforInteFalt: (el) => ({ skal: provaFalt(el).skal ?? "nej", lage: lageRef.current.lage }),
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
    /**
     * (0.308.0, cllp/lifehub.app#957) Igenkänningens anslutning försöker igen medan man pratar (`onAnslutning`). Ytan säger "Ansluter igen…".
     * Falskt i alla andra lägen, också om omgången slutade mitt i ett försök.
     */
    ansluterIgen: ansluterIgen && (tillstand.lage === "haller" || tillstand.lage === "lyssnar"),
    /** (0.97.0) Om texten kan komma alls: igenkänningen är påslagen och finns i webbläsaren. Fältet ritar då textytan. */
    // (0.114.0) Efter första starten är det omgångens egen igenkänning som gäller: "Spela in i stället" har ingen, och TALK med valen på WebKit har en.
    medText: omgangsText ?? ((typeof onAgent === "function" && arWebKit() && kanLyssnaI(igk(true), true, false)) || kanLyssnaI(igk(), false, false)),
    // ⛔ (0.114.0) Anteckning sparar i appen men är inte agentens arbete: appens `skickarText` ("Agenten arbetar…") hade varit osann där.
    skickarText: malSynligt === "anteckning" ? TALK_SKICKAR_TEXT : (skickarText ?? TALK_SKICKAR_TEXT),
    /** (0.97.0) Kvittot i läget sparat, eller `null`. */
    kvitto: kvitto ? { text: kvitto.text, kanAngra: Boolean(kvitto.angra), angrar: kvitto.status === "angrar", angrat: kvitto.status === "angrat", ...(kvitto.fel ? { fel: kvitto.fel } : {}), ...(kvitto.lank ? { lank: kvitto.lank } : {}) } : null,
    angra,
    /** (0.105.0) Agent i läget hört: lämnar det sagda till `onAgent`. */
    agent: (/** @type {string | undefined} */ agentId) => {
      // (cllp/lifehub.app#1445) Agenten som valdes i listan, bara den här gången. Ett tryck på själva knappen ger inget id: förvalet.
      agentValRef.current = typeof agentId === "string" ? agentId : undefined;
      forberedUpplasning();
      skicka({ typ: "agent" });
    },
    /** (cllp/lifehub.app#1445) Valen för Agent, eller `undefined` när appen inte gav några. Knappen heter då Agent som förut. */
    agenter: agenter && agenter.length > 0 ? agenter : undefined,
    /** (cllp/lifehub.app#1445) `id` för förvalet bland `agenter`, eller `undefined` utan val. */
    agentForval: agentensForval(agenter, agentForval)?.id,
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
 * @typedef {{ meddelande?: (u: import("../lib/talk.js").Talkunderlag) => void, handelse?: (u: import("../lib/talk.js").Talkunderlag) => void, paminnelse?: (u: import("../lib/talk.js").Talkunderlag) => void, arende?: (u: import("../lib/talk.js").Talkunderlag) => void }} TalkVidare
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
 * Var ytan står: samma kant som arken, plus luft, ovanför bottenraden och skalets spelrad (granskningen av PR 366, BÖR 3). Ytan i
 * `OpsTalkRostdel.jsx` lägger till tangentbordets höjd (`--talk-tangentbord`, 0.232.0). Väntan och felet medan röstdelen hämtas står på samma
 * plats, så att ytan inte hoppar när den kommer. En sträng, två användare (regel 2).
 */
// Korta skärmar måste kunna rulla hela arket, inte bara utskriften (#1504).
export const TALK_YTANS_PLATS =
  "fixed inset-x-3 bottom-[calc(var(--bottom-nav-h)+var(--safe-bottom)+var(--spelrad-h,0px)+var(--talk-tangentbord,0px)+0.75rem)] z-(--z-dropdown) mx-auto max-w-md max-h-[calc(100dvh-var(--safe-top)-var(--topbar-height)-var(--bottom-nav-h)-var(--safe-bottom)-var(--spelrad-h,0px)-var(--talk-tangentbord,0px)-2rem)] overflow-y-auto overscroll-contain outline-none md:max-h-[calc(100dvh-var(--safe-top)-var(--topbar-height)-var(--spelrad-h,0px)-var(--talk-tangentbord,0px)-3rem)] md:bottom-[calc(1.5rem+var(--spelrad-h,0px)+var(--talk-tangentbord,0px))]";

/** Avbryt på felet medan röstdelen inte gick att hämta: samma form som ytans sekundära knapp med ord. */
/** Ett löfte som redan sagt sitt. */
const ingenting = () => undefined;
const FELKNAPP = "inline-flex min-h-12 min-w-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-hover px-5 text-etikett font-medium text-ink hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Fältet som ligger över appen medan man pratar. Ytan själv, och varför den är ett eget Radix-lager, står vid `OpsTalkYta` i `OpsTalkRostdel.jsx`.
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
 *   ansluterIgen?: boolean,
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
 *   onAgent?: (agentId?: string) => void,
 *   agenter?: ReadonlyArray<{ id: string, namn: string, ikon?: import("react").ReactNode }>,
 *   agentForval?: string,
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
 *   `vidare` och `onAgent` (0.105.0: `useTalk().agent`) går som de är till `OpsInspelning`, liksom `agenter` och `agentForval` (cllp/lifehub.app#1445: `useTalk().agenter`, `.agentForval`), liksom `onAnteckning` (`useTalk().anteckning`),
 *   `textVantar`, `utskriftFel` och `onSkrivUt` (0.114.0: `useTalk().textVantar`, `.utskriftFel`, `.skrivUt`). `samtalet` (0.226.0) är
 *   `useTalk().samtalet`.
 *
 * ⛔ (cllp/ops-framework#677) YTAN HÄMTAS VID TRYCKET. I vila ritas ingenting, som förut, och ytan (`OpsTalkYta` i `OpsTalkRostdel.jsx`) hämtas med
 * `import()` när en omgång börjat. Medan den kommer står `OpsVantar` ("TALK, startar") där ytan ska stå, och faller hämtningen står felet där,
 * med Försök igen och Avbryt: en inspelning som pågår utan yta hade inte gått att avsluta. Se filhuvudet vid `laddaRostdelen`.
 */
export function OpsTalk(props) {
  useRostdelen();
  const sprak = useOpsSprak();
  const synlig = props.lage !== "vila" && props.lage !== "trycker";
  // Ytan kan användas utan `useTalk` (en app som bygger sin egen omgång). Då är det här den börjar hämtas.
  useEffect(() => {
    if (synlig && !rostdelen.del && rostdelen.fel === null) forberedRostdelen();
  }, [synlig]);
  if (!synlig) return null;
  const del = rostdelen.del;
  if (del) return <del.OpsTalkYta {...props} />;
  const fel = rostdelen.fel !== null;
  const portal = typeof document === "undefined" ? null : document.body;
  const innehall = (
    <div
      data-ops-talk=""
      data-talk-rostdel={fel ? "fel" : "laddar"}
      data-lage={props.lage}
      {...{ [OVANFOR_PANEL]: "" }}
      aria-live="off"
      className={`${TALK_YTANS_PLATS} pointer-events-auto`}
    >
      <div className="rounded-3xl border border-line-strong bg-raised p-4 shadow-lg">
        {fel ? (
          <div className="flex flex-col gap-3">
            <p role="alert" data-talk-rostdel-fel="" className="m-0 text-etikett text-danger">
              {talkOrd("felRostdel", sprak)}
            </p>
            <div className="flex items-center gap-3">
              <button type="button" data-talk-avbryt="" onClick={props.onAvbryt} className={FELKNAPP}>
                {talkOrd("avbryt", sprak)}
              </button>
              {/*
                Försök igen hämtar på nytt, och ytan går från felet till väntan i samma ögonblick (`laddaRostdelen`). Knappen ger löftet till `OpsButton`,
                som väntar medan det pågår. Ett nytt fel är redan sparat, rapporterat och visat här av `laddaRostdelen`, så avslaget går inte vidare.
              */}
              <OpsButton busyLabel={talkKnappNamn("startar", sprak)} fullWidth onClick={() => laddaRostdelen().then(ingenting, ingenting)}>
                {talkOrd("forsokIgen", sprak)}
              </OpsButton>
            </div>
          </div>
        ) : (
          <OpsVantar storlek="sm" text={talkKnappNamn("startar", sprak)} />
        )}
      </div>
    </div>
  );
  return portal ? createPortal(innehall, portal) : innehall;
}
