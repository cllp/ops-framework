/**
 * TALK: att prata in något i stället för att skriva det (0.57.0, cllp/lifehub.app#2).
 *
 * ══ ⛔ VARFÖR DEN HÄR FILEN FINNS ═════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-10-02: "Långpress på + [...] spelar in tills man släpper." CP 2026-10-04: medan man håller inne står det bara
 * en sak, TALK, och ett fält kommer fram så att man kan prata vidare utan att hålla inne. Besluten står i
 * cllp/lifehub.app#2.
 *
 * CP 2026-10-09, med en skärmbild av fältet (prickar, mikrofon, rött kryss): efter stopp syntes ingen sparning, och
 * det röda krysset var den enda tydliga knappen. Klar sparar. Avbryt kastar. Sparar och Sparat sägs.
 *
 * ══ ⛔ RAMVERKET SPELAR IN, APPEN BESTÄMMER VAD DET BLIR ═══════════════════════════════════════════════════════════════
 *
 * Ramverket äger hållet, fältet och inspelningen, så att varje hubb beter sig likadant. Ljudet lämnas till appen i
 * `onTalk(blob, { mimeType, sekunder, rapportera })`. `rapportera` tar 0 till 1 medan appen sparar.
 * Vad ljudet blir (text, ett ärende, ett förslag i Inkorgen) vet bara appen,
 * och ramverket ska inte veta det.
 *
 * ⛔ (0.97.0, lifehub.app#219) Appen får svara med ett kvitto: `onTalk` löser till `{ kvitto, angra? }`. Fältet visar då
 * kvittot med Ångra och Stäng och döljs inte av sig självt, eftersom det är där personen ser vad agenten gjorde. Se `talkKvitto`.
 *
 * ══ ⛔ TILLSTÅNDEN ÄR EN REN FUNKTION ═════════════════════════════════════════════════════════════════════════════════
 *
 * Ett tryck som ska bli ett klick, ett långtryck som blir en inspelning och ett släpp som INTE avslutar den är tre
 * saker som är lätta att blanda ihop i en komponent med timers. Här är de en övergångstabell som går att prova utan
 * webbläsare och utan mikrofon.
 */

import { rapporteraFel } from "./felrapport.js";
import { ordet } from "./ord.js";
import { skapaOmgangslogg } from "./talklogg.js";

/** Hur länge ett tryck måste ligga kvar för att vara ett långtryck. Samma tal som överallt: det bor i `apparark.js` (lifehub.app#1340). */
export { LANGTRYCK_MS } from "./apparark.js";

/** Den enda text knappen visar medan fingret ligger kvar (CP 2026-10-04: "Den skall bara heta en sak"). */
export const TALK_ORD = "TALK";

/**
 * Mikrofonknappens namn per läge och språk (#276, granskningen av PR 383, BÖR 2). Namnet är det skärmläsaren läser och det tooltipen
 * visar, så den som inte ser att knappen är tänd hör det i stället. ⛔ EN TABELL FÖR BÅDA SPRÅKEN: förut fanns namnen bara på svenska,
 * och på engelska blev mittknappen "TALK, prata in. Hold to create", halvt svenskt, eftersom andra halvan kom ur bottenradens ordbok.
 * @type {import("./ord.js").Ordbok}
 */
export const ORD_TALKKNAPP = {
  prataIn: { sv: "TALK, prata in", en: "TALK, speak" },
  lyssnar: { sv: "TALK, lyssnar", en: "TALK, listening" },
  sparar: { sv: "TALK, sparar", en: "TALK, saving" },
  sparat: { sv: "TALK, sparat", en: "TALK, saved" },
  hort: { sv: "TALK, välj vad som ska hända", en: "TALK, choose what happens" },
  rost: { sv: "TALK, agenten svarar", en: "TALK, the agent answers" },
  // (cllp/ops-framework#677) Röstdelen hämtas efter trycket, och knappen säger det medan den kommer.
  startar: { sv: "TALK, startar", en: "TALK, starting" },
};

/**
 * ⛔ TALK:S EGNA ORD PÅ BÅDA SPRÅKEN (0.104.0). Inspelningsytan (`OpsInspelning`) hade sina knappar, statusrader och fel bara på
 * svenska: i en app som ritas på engelska stod "Klar", "Avbryt" och "Försök igen" kvar. Upptäckt när `OpsTextarea` fick tal och
 * fältets egna ord var engelska medan ytans inte var det. Ytan läser nu orden här, på språket ur `useOpsSprak`.
 *
 * ⛔ DEN SVENSKA TEXTEN STÅR BARA HÄR. Konstanterna nedan (`TALK_SKICKAR_TEXT`, `TALK_PLATSTEXT`, `TALK_INGET_LJUD`, `TALK_TEXTFEL`,
 * `MIKROFON_SPARRAD_AV_SIDAN`) är ordens svenska form, så att en mening inte kan stå på två ställen och glida isär (regel 2).
 *
 * ⛔ FELEN BÄR SIN SVENSKA TEXT I TILLSTÅNDET OCH ÖVERSÄTTS NÄR DE RITAS (`talkTextPa`). `kanSpelaInIgen` och `kanBeOmMikrofon` känner
 * igen felet på dess text, och den texten får inte bero på språket. Ett fel från appen (det `onTalk` kastar) ritas som det är.
 * @type {import("./ord.js").Ordbok}
 */
export const ORD_TALK = {
  klar: { sv: "Klar", en: "Done" },
  klarNamn: { sv: "Klar, spara inspelningen", en: "Done, save the recording" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  forsokIgen: { sv: "Försök igen", en: "Try again" },
  stang: { sv: "Stäng", en: "Close" },
  spelaIn: { sv: "Spela in", en: "Record" },
  spelaInIgen: { sv: "Spela in igen", en: "Record again" },
  spelaIStallet: { sv: "Spela in i stället", en: "Record instead" },
  tillatMikrofon: { sv: "Tillåt mikrofon", en: "Allow microphone" },
  kastaFraga: { sv: "Kasta den här inspelningen?", en: "Discard this recording?" },
  kasta: { sv: "Kasta", en: "Discard" },
  fortsatt: { sv: "Fortsätt", en: "Continue" },
  installningar: { sv: "Inställningar för TALK", en: "TALK settings" },
  valFragan: { sv: "Vad ska hända med det du sa?", en: "What should happen with what you said?" },
  valMeddelande: { sv: "Meddelande", en: "Message" },
  valHandelse: { sv: "Händelse", en: "Event" },
  valPaminnelse: { sv: "Påminnelse", en: "Reminder" },
  valArende: { sv: "Ärende", en: "Case" },
  valAgent: { sv: "Agent", en: "Agent" },
  valjAgent: { sv: "Välj agent", en: "Choose agent" },
  valAnteckning: { sv: "Anteckning", en: "Note" },
  nagotAnnat: { sv: "Något annat", en: "Something else" },
  fortsattMed: { sv: "Fortsätt med {namn}", en: "Continue with {namn}" },
  tillSamtalet: { sv: "Till {namn}", en: "To {namn}" },
  tillFaltet: { sv: "Till fältet {namn}", en: "To the field {namn}" },
  tillFaltetUtanNamn: { sv: "Till fältet där markören står", en: "To the field where the cursor is" },
  // ⛔ (0.232.0) Mikrofonen i fältet: knappen säger vart talet går, som "Till fältet" på ytan.
  talaInFaltet: { sv: "Tala in i fältet {namn}", en: "Speak into the field {namn}" },
  talaInFaltetUtanNamn: { sv: "Tala in i fältet", en: "Speak into the field" },
  anteckningSparad: { sv: "Anteckningen är sparad", en: "The note is saved" },
  oppnaAnteckningen: { sv: "Öppna anteckningen", en: "Open the note" },
  kopiera: { sv: "Kopiera", en: "Copy" },
  kopierat: { sv: "Kopierat", en: "Copied" },
  skriverUt: { sv: "Skriver ut…", en: "Writing it out…" },
  forslagen: { sv: "Förslag från agenten", en: "Suggestions from the agent" },
  forslagPagar: { sv: "Utför…", en: "Working…" },
  forslagKlart: { sv: "Klart", en: "Done" },
  forslagNekat: { sv: "Gjordes inte", en: "Not done" },
  sparat: { sv: "Sparat", en: "Saved" },
  angrat: { sv: "Ångrat", en: "Undone" },
  angra: { sv: "Ångra", en: "Undo" },
  angrar: { sv: "Ångrar…", en: "Undoing…" },
  skickasTill: { sv: "Skickas till", en: "Send to" },
  skickar: { sv: "Sparar…", en: "Saving…" },
  platstext: { sv: "Prata, så syns texten här", en: "Speak, and the text appears here" },
  // (0.252.0, cllp/lifehub.app#915) Det sagda i fältet: raden för skärmläsaren medan man pratar, och knapparna i fältet.
  iFaltetLyssnar: { sv: "Lyssnar. Det du säger skrivs in i fältet när du trycker Klar.", en: "Listening. What you say goes into the field when you press Done." },
  iFaltetKlar: { sv: "Klar, skriv in i fältet", en: "Done, put it in the field" },
  iFaltetAvbryt: { sv: "Avbryt talet", en: "Cancel speaking" },
  felOkant: { sv: "Något gick fel.", en: "Something went wrong." },
  felSpara: { sv: "Det inspelade kunde inte sparas.", en: "The recording could not be saved." },
  felIngetKvar: { sv: "Inget ljud finns kvar att spara.", en: "No audio is left to save." },
  felAvsluta: { sv: "Inspelningen gick inte att avsluta.", en: "The recording could not be stopped." },
  felStarta: { sv: "Inspelningen gick inte att starta.", en: "The recording could not be started." },
  felAngra: { sv: "Det gick inte att ångra.", en: "It could not be undone." },
  felVidare: { sv: "Det du sa gick inte att lämna vidare.", en: "What you said could not be passed on." },
  felAgent: { sv: "Det du sa nådde inte agenten.", en: "What you said did not reach the agent." },
  felFaltetBorta: { sv: "Fältet finns inte längre, eller går inte att skriva i. Det du sa finns kvar här.", en: "The field is gone, or can't be written in. What you said is still here." },
  felFaltetFullt: { sv: "Fältet har inte plats för det du sa. Det finns kvar här.", en: "The field has no room for what you said. It is still here." },
  felSamtalet: { sv: "Det du sa kom inte fram till samtalet.", en: "What you said did not reach the conversation." },
  // (cllp/ops-framework#677) Röstdelen (ytan, slutord och uppläsning) hämtas vid första trycket, och den hämtningen kan falla: nätet, eller en ny version där den gamla biten är borta.
  felRostdel: { sv: "TALK gick inte att läsa in. Kontrollera nätet och försök igen.", en: "TALK could not be loaded. Check the connection and try again." },
  felIgenkanning: { sv: "Talet kunde inte skrivas ut medan du pratade. Spela in i stället, så skrivs det ut efteråt.", en: "Your speech could not be written out while you spoke. Record instead, and it is written out afterwards." },
  felAnteckning: { sv: "Anteckningen gick inte att spara.", en: "The note could not be saved." },
  felKopiera: { sv: "Texten gick inte att kopiera till urklipp.", en: "The text could not be copied to the clipboard." },
  felUtskrift: { sv: "Det du sa gick inte att skriva ut.", en: "What you said could not be written out." },
  felIngenText: { sv: "Ingen text kom fram, så det finns inget att lämna vidare. Stäng och prata in igen.", en: "No text came through, so there is nothing to pass on. Close and speak again." },
  felForslag: { sv: "Förslaget gick inte att utföra.", en: "The suggestion could not be carried out." },
  felUpptagen: { sv: "En annan inspelning pågår redan. Avsluta den först.", en: "Another recording is already in progress. Finish it first." },
  felEjTillaten: { sv: "Mikrofonen är inte tillåten. Ge sidan tillgång till mikrofonen i webbläsarens inställningar.", en: "The microphone is not allowed. Give the page access to the microphone in the browser settings." },
  felIngenMikrofon: { sv: "Ingen mikrofon hittades.", en: "No microphone was found." },
  felInspelningSaknas: { sv: "Den här webbläsaren kan inte spela in ljud.", en: "This browser cannot record audio." },
  felIngenPagar: { sv: "Ingen inspelning pågår.", en: "No recording is in progress." },
  felAvbrotsForeMikrofon: { sv: "Inspelningen avbröts innan mikrofonen öppnades.", en: "The recording was stopped before the microphone opened." },
  felSparradAvSidan: { sv: "Mikrofonen är spärrad av sidan som visar appen. Öppna appen i ett eget fönster för att spela in.", en: "The microphone is blocked by the page showing the app. Open the app in its own window to record." },
  ingetTal: { sv: "Inget tal hördes i inspelningen, bara tystnad. Ingenting skickades. Tryck på Spela in igen och prata närmare mikrofonen.", en: "No speech was heard in the recording, only silence. Nothing was sent. Press Record again and speak closer to the microphone." },
  ingetLjud: { sv: "Mikrofonen gav inget ljud, och inget hördes som text. Ingenting skickades. Tryck på Spela in igen och prata en gång till.", en: "The microphone gave no audio, and nothing was heard as text. Nothing was sent. Press Record again and speak once more." },
  textFel: { sv: "Texten kan inte visas just nu. Det du säger spelas in ändå och sparas som ljud.", en: "The text can't be shown right now. What you say is still recorded and saved as audio." },
  // ⛔ (0.308.0, cllp/lifehub.app#957) IGENKÄNNINGENS ANSLUTNING SYNS. En igenkänning över nätet (appens Soniox) ansluter igen när strömmen
  // bryts, och spelar upp det som missades. Medan den gör det står en kort rad i ytan, och ger den upp säger TALK att rösten tappades och hur man
  // gör om: aldrig ett tyst stopp (regel 5). Ramverket känner inte Soniox, bara de tre lägena i `onAnslutning` (`Igenkanning` nedan).
  ansluterIgen: { sv: "Ansluter igen…", en: "Reconnecting…" },
  felAnslutning: { sv: "Anslutningen bröts, så det du sa kom inte fram. Tryck på Spela in igen och säg det en gång till.", en: "The connection dropped, so what you said did not get through. Press Record again and say it once more." },
  // ⛔ TALK PRATAR TILLBAKA (lifehub.app#870 skiva 4, `src/lib/talkrost.js`). Väntan syns (skills/interaktionsdesign avsnitt 7), och varje
  // slut på samtalet säger varför, lugnt och med att svaret står i chatten: uppläsningen är ett tillägg till texten, aldrig i stället för den.
  rostVantar: { sv: "Väntar på svaret…", en: "Waiting for the answer…" },
  rostLaser: { sv: "Läser upp…", en: "Reading aloud…" },
  rostLyssnar: { sv: "Lyssnar… Säg klar när du är klar.", en: "Listening… Say done when you are done." },
  rostStoppa: { sv: "Stoppa uppläsningen", en: "Stop reading" },
  rostKlarNamn: { sv: "Klar, avsluta samtalet", en: "Done, end the conversation" },
  rostUtanUpplasning: { sv: "Svaret kan inte läsas upp här, så det visas som text.", en: "The answer can't be read aloud here, so it is shown as text." },
  rostSvarDrojer: { sv: "Svaret dröjer. Det kommer som text i chatten.", en: "The answer is taking a while. It will come as text in the chat." },
  rostKundeInteLasas: { sv: "Svaret gick inte att läsa upp, så det visas som text.", en: "The answer could not be read aloud, so it is shown as text." },
  rostSvarSaknas: { sv: "Svaret kunde inte hämtas hit. Det står i chatten när det kommer.", en: "The answer could not be fetched here. It will be in the chat when it comes." },
  // (CP 2026-11-18) Vågikonen och högtalarknappen.
  rostSamtal: { sv: "Samtal med agenten", en: "Conversation with the agent" },
  rostSamtalTips: { sv: "Samtal med agenten: svaret läses upp, och du kan svara direkt", en: "Conversation with the agent: the answer is read aloud, and you can reply right away" },
  rostUpplasning: { sv: "Läs upp svaren", en: "Read the answers aloud" },
  rostSvaret: { sv: "Svaret", en: "The answer" },
  // ⛔ (cllp/lifehub.app#945) Rutan bär bekräftelsen, och hela svaret står i chatten: knappen dit, och raden uppläsningen avslutar med när svaret har en lista.
  rostHelaSvaret: { sv: "Hela svaret i chatten", en: "The whole answer in the chat" },
  rostRestenIChatten: { sv: "Resten står i chatten.", en: "The rest is in the chat." },
  rostIngetHordes: { sv: "Inget mer hördes, så samtalet är avslutat. Tryck på mikrofonen för att fortsätta.", en: "Nothing more was heard, so the conversation has ended. Press the microphone to continue." },
  rostTak: { sv: "Samtalet pausas här. Tryck på mikrofonen för att fortsätta.", en: "The conversation pauses here. Press the microphone to continue." },
};

/**
 * Ett ord ur `ORD_TALK` på ett språk. (0.226.0) `{namn}` i ordet byts mot `varden.namn` när det ges (`fortsattMed`, `tillSamtalet`).
 * @param {keyof typeof ORD_TALK} nyckel @param {string} sprak @param {{ namn?: string }} [varden]
 */
export function talkOrd(nyckel, sprak, varden) {
  const ord = ordet(ORD_TALK, nyckel, sprak);
  return varden && typeof varden.namn === "string" ? ord.replace("{namn}", varden.namn) : ord;
}

/**
 * Samtalet som står öppet i appen (0.226.0, cllp/ops-framework#592), som TALK kan lämna det sagda till.
 * @typedef {object} Talksamtal
 * @property {string} namn Vem eller vad samtalet är med, som det står i fältet: "Till {namn}" och "Fortsätt med {namn}".
 * @property {boolean} direkt `true`: tråden står öppen, och Klar lämnar det sagda hit utan meny. `false`: appen minns ett nyligt samtal, och
 *   valet "Fortsätt med {namn}" står först i menyn.
 * @property {string} [etikett] Raden medan man pratar i direktläget. Förval "Till {namn}".
 * @property {(text: string) => void | import("./talkrost.js").Talkrost | Promise<void | import("./talkrost.js").Talkrost>} onText Mottagaren av det sagda.
 *   (lifehub.app#870 skiva 4) Löser den till en `Talkrost` läser fältet upp svaret och lyssnar igen, som för `onAgent`.
 */

/**
 * Kastar när `samtalet` är satt men inte har formen `Talksamtal`. EN kontroll för kroken och skalet (0.226.0): skalet prövar den vid
 * uppstart, eftersom kroken bara får samtalet för appens mål, och ett fel som syns först när någon pratat är för sent.
 * @param {unknown} varde
 * @param {string} vem Namnet i felet, till exempel "useTalk".
 */
export function kontrolleraSamtalet(varde, vem) {
  if (varde === undefined) return;
  const s = /** @type {Record<string, unknown> | null} */ (varde && typeof varde === "object" ? varde : null);
  /** @type {string[]} */
  const fel = [];
  if (!s) fel.push(`samtalet ska vara ett objekt, fick ${varde === null ? "null" : typeof varde}`);
  else {
    if (typeof s.namn !== "string" || !s.namn.trim()) fel.push("namn ska vara en sträng som inte är tom");
    if (typeof s.direkt !== "boolean") fel.push(`direkt ska vara true eller false, fick ${s.direkt === null ? "null" : typeof s.direkt}`);
    if (s.etikett !== undefined && (typeof s.etikett !== "string" || !s.etikett.trim())) fel.push("etikett ska vara en sträng som inte är tom när den ges");
    if (typeof s.onText !== "function") fel.push(`onText ska vara en funktion, fick ${s.onText === null ? "null" : typeof s.onText}`);
  }
  if (fel.length) {
    throw new Error(`${vem}: ${fel.join(", ")}. Samtalet tar emot det sagda, och ett samtal utan namn eller mottagare hade varken gått att känna igen eller gjort något.`);
  }
}

/**
 * Kastar när `agenter` är satt men inte har formen `{ id, namn }[]`, eller när `agentForval` inte är en sträng. EN kontroll för kroken och skalet
 * (cllp/lifehub.app#1445): skalet prövar den vid uppstart, eftersom valet ritas först när någon pratat klart, och ett fel som syns först då är för sent.
 * @param {unknown} agenter
 * @param {unknown} agentForval
 * @param {string} vem Namnet i felet, till exempel "useTalk".
 */
export function kontrolleraAgenter(agenter, agentForval, vem) {
  /** @type {string[]} */
  const fel = [];
  if (agenter !== undefined) {
    if (!Array.isArray(agenter)) fel.push(`agenter ska vara en lista, fick ${agenter === null ? "null" : typeof agenter}`);
    else {
      const sedda = new Set();
      for (const a of agenter) {
        const rad = /** @type {Record<string, unknown> | null} */ (a && typeof a === "object" ? a : null);
        if (!rad || typeof rad.id !== "string" || !rad.id || typeof rad.namn !== "string" || !rad.namn.trim()) {
          fel.push("varje agent ska vara { id, namn } med två strängar som inte är tomma");
          break;
        }
        if (sedda.has(rad.id)) {
          fel.push(`agenternas id ska vara unika, "${rad.id}" finns två gånger`);
          break;
        }
        sedda.add(rad.id);
      }
    }
  }
  if (agentForval !== undefined && typeof agentForval !== "string") fel.push(`agentForval ska vara ett id (en sträng), fick ${agentForval === null ? "null" : typeof agentForval}`);
  if (fel.length) {
    throw new Error(`${vem}: ${fel.join(", ")}. Knappen Agent bär förvalets namn och listan bär valen, och ett val utan id eller namn hade inte gått att skicka till eller känna igen.`);
  }
}

/**
 * Agenten som Agent-knappen skickar till när inget annat valts: `agentForval` om den finns bland valen, annars den första. `undefined` utan val.
 * @template {{ id: string, namn: string }} T
 * @param {ReadonlyArray<T> | undefined} agenter
 * @param {string | undefined} agentForval
 */
export function agentensForval(agenter, agentForval) {
  if (!agenter || agenter.length === 0) return undefined;
  return agenter.find((a) => a.id === agentForval) ?? agenter[0];
}

/**
 * De ord i `ORD_TALK` som kan stå i tillståndet: felen (`fel*`, `ingetLjud`, `textFel`) och statusraden `skickar` ("Sparar…").
 *
 * ⛔ BARA DE (granskningen av PR 384, KAN 5). Förut slogs varje ord upp, så ett fel från appen som råkade heta som en knapp ("Stäng",
 * "Klar") ritades på engelska fast det var appens text. Knapparnas ord ritas direkt med `talkOrd` och behöver aldrig slås upp.
 */
const TALK_TILLSTANDSORD = Object.entries(ORD_TALK).filter(([k]) => k.startsWith("fel") || k === "ingetLjud" || k === "textFel" || k === "skickar").map(([, t]) => t);

/**
 * En text från TALK på ett språk: är den ett av TALK:s fel eller statusrader i sin svenska form (`TALK_TILLSTANDSORD`) ges den på
 * `sprak`, annars ritas den som den är, eftersom den då är appens.
 * @param {string} text
 * @param {string} sprak
 * @returns {string}
 */
export function talkTextPa(text, sprak) {
  if (!text) return text;
  for (const t of TALK_TILLSTANDSORD) if (t.sv === text) return /** @type {any} */ (t)[sprak] || t.sv;
  return text;
}

/**
 * Namnet på vägen in i TALK utan att hålla (#276): raden i Skapa och huvudets mikrofonknapp på dator. EN sträng, så
 * att raden och knappen inte kan börja heta olika saker. Svenska; på andra språk `talkKnappNamn("vila", sprak)`.
 */
export const TALK_PRATA_IN = ORD_TALKKNAPP.prataIn.sv;

/**
 * Huvudets mikrofonknapp och bottenradens mikrofon säger vilket läge inspelningen är i (#276), på språket som gäller.
 * (cllp/ops-framework#677) `startar` är inget läge i flödet: det är medan röstdelen hämtas efter trycket (`useTalk().laddar`).
 * @param {Talklage | "startar"} lage
 * @param {string} [sprak] "sv" eller "en". Ett språk utan text ger svenska, som `ordet`.
 * @returns {string}
 */
export function talkKnappNamn(lage, sprak = "sv") {
  const nyckel = lage === "startar" ? "startar" : lage === "haller" || lage === "lyssnar" ? "lyssnar" : lage === "skickar" ? "sparar" : lage === "sparat" ? "sparat" : lage === "hort" ? "hort" : lage === "rost" ? "rost" : "prataIn";
  return ordet(ORD_TALKKNAPP, nyckel, sprak);
}

/**
 * Under den här längden kastar Avbryt direkt. Från och med den frågar fältet, för ett långt ljud som
 * försvinner på ett misstagtryck går inte att få tillbaka.
 */
export const AVBRYT_FRAGA_SEKUNDER = 3;

/** Hur länge "Sparat" står kvar innan fältet stängs. Samma tid för "Ångrat" (0.97.0). */
export const SPARAT_MS = 1400;

/**
 * Statusraden medan det inspelade lämnas till appen, när appen inte säger något annat (`talk.skickarText`, 0.97.0).
 * lifehub.app skickar "Agenten arbetar…", eftersom det är agenten och inte en uppladdning som tar tiden (lifehub.app#219).
 */
export const TALK_SKICKAR_TEXT = ORD_TALK.skickar.sv;

/**
 * Kastar när `skickarText` är satt men inte en sträng med innehåll. EN kontroll för kroken och skalet: skalet prövar den vid
 * uppstart, eftersom kroken bara får texten när appens mål är valt, och ett fel som syns först när någon pratat är för sent.
 * @param {unknown} varde
 * @param {string} vem Namnet i felet, till exempel "useTalk".
 */
export function kontrolleraSkickarText(varde, vem) {
  if (varde === undefined) return;
  if (typeof varde !== "string" || !varde.trim()) {
    throw new Error(`${vem}: skickarText ska vara en sträng som inte är tom, fick ${typeof varde === "string" ? JSON.stringify(varde) : typeof varde}. En tom statusrad hade sett ut som att ingenting pågick.`);
  }
}

/**
 * Platstexten i textytan medan man pratar och inget hörts ännu (0.97.0). ⛔ BARA NÄR TEXT FAKTISKT KAN KOMMA: utan
 * igenkänning (av som förval, Firefox) hade raden lovat något som aldrig händer.
 */
export const TALK_PLATSTEXT = ORD_TALK.platstext.sv;

/**
 * Kvittot appen kan lösa `onTalk` till (0.97.0, lifehub.app#219): vad som gjordes, och hur det tas bort igen.
 * @typedef {object} Talkkvitto
 * @property {string} kvitto Det som gjordes, i ord. Till exempel "Inlagt: Rep, torsdag 22 okt 19:00".
 * @property {() => Promise<void>} [angra] Tar bort det som gjordes. Utan den ritas ingen Ångra.
 */

/**
 * Läser appens svar från `onTalk`. `null` när svaret inte är ett kvitto: då gäller Sparat som före 0.97.0.
 *
 * ⛔ ETT SVAR UTAN `kvitto` ÄR INGET KVITTO, och det är inget fel. En moduls `spara` och äldre appar lämnar annat
 * (ingenting, ett id), och det ska fortsätta betyda Sparat.
 *
 * ⛔ ETT FELFORMAT KVITTO KASTAR. `{ kvitto: "" }` eller en `angra` som inte är en funktion är ett fel i appen, och en
 * tom rad eller en Ångra som inte gör något hade sett ut som att allt gick bra (arbetsreglernas punkt 5).
 *
 * @param {unknown} svar
 * @returns {{ text: string, angra: (() => Promise<void>) | null } | null}
 */
export function talkKvitto(svar) {
  if (!svar || typeof svar !== "object" || !("kvitto" in svar)) return null;
  const { kvitto, angra } = /** @type {{ kvitto: unknown, angra?: unknown }} */ (svar);
  if (typeof kvitto !== "string" || !kvitto.trim()) {
    throw new Error(`TALK: onTalk löste till ett kvitto utan text (${JSON.stringify(kvitto) ?? String(kvitto)}). Kvittot ska säga vad som gjordes.`);
  }
  if (angra !== undefined && typeof angra !== "function") {
    throw new Error(`TALK: kvittots angra ska vara en funktion, fick ${typeof angra}. Utan den ritas ingen Ångra.`);
  }
  return { text: kvitto.trim(), angra: typeof angra === "function" ? /** @type {() => Promise<void>} */ (angra) : null };
}

/**
 * Länken appen kan lösa `onAnteckning` till (0.115.0, cllp/lifehub.app#345): vart personen kan gå för att se anteckningen, till exempel
 * biblioteket. `etikett` är ordet på länken, och saknas den används ramverkets eget ("Öppna anteckningen").
 * @typedef {object} Talkanteckningslank
 * @property {string} [href] Adressen. Krävs om något av fälten ges.
 * @property {string} [etikett] Ordet på länken.
 */

/** Adresser som kör kod i stället för att gå någonstans. En länk i ett kvitto är en länk, aldrig ett skript. */
const KODADRESS = /^(javascript|data|vbscript):/i;

/**
 * Läser appens svar från `onAnteckning` (0.115.0). `null` när svaret inte är en länk: ingenting, ett id, en sträng eller `{}` är en
 * anteckning som sparades utan länk, och det är inget fel.
 *
 * ⛔ EN LÄNK SOM ÄR FELFORMAD KASTAR, men anropspunkten (`useTalk`) låter det aldrig göra anteckningen osparad. Samma regel som
 * `talkKvitto`: det appen gjorde är redan gjort. `{ etikett: "Öppna" }` utan `href` och `{ href: 5 }` är ett fel i appen, och en länk som
 * inte går att trycka hade sett ut som att allt gick bra (arbetsreglernas punkt 5). En adress som börjar med `javascript:`, `data:` eller
 * `vbscript:` nekas.
 *
 * @param {unknown} svar
 * @returns {{ href: string, etikett: string | null } | null}
 */
export function talkAnteckningsLank(svar) {
  if (!svar || typeof svar !== "object") return null;
  const { href, etikett } = /** @type {{ href?: unknown, etikett?: unknown }} */ (svar);
  if (href === undefined && etikett === undefined) return null;
  if (typeof href !== "string" || !href.trim()) {
    throw new Error(`TALK: onAnteckning löste till en länk utan href (${JSON.stringify(href) ?? String(href)}). href ska vara en adress som inte är tom.`);
  }
  const adress = href.trim();
  if (KODADRESS.test(adress)) {
    throw new Error(`TALK: onAnteckning löste till en href som kör kod (${adress.slice(0, 12)}…). En länk i ett kvitto går till en adress.`);
  }
  if (etikett !== undefined && (typeof etikett !== "string" || !etikett.trim())) {
    throw new Error(`TALK: onAnteckning löste till en länk med en etikett som inte är en text (${JSON.stringify(etikett) ?? String(etikett)}). etikett ska vara ordet på länken, eller utelämnas.`);
  }
  return { href: adress, etikett: typeof etikett === "string" ? etikett.trim() : null };
}

/*
 * ══ ⛔ DET SAGDA SOM UNDERLAG (0.103.0, ändrat 0.105.0) ══════════════════════════════════════════════════════════════════
 *
 * CP 2026-10-14, med en skärmbild av TALK-panelen: "talk gör att man pratar in så att man ser texten direkt i realtid. Sen så finns
 * de tre knapparna där direkt. Meddelande, ärende, kalender. Och sen så adderar vi en agentknapp." Och efter förslaget om var
 * dialogen ska stå: "Kör chatten". Dialogen med agenten står i chatten, inte i fältet. Fältet håller därför ingen historik längre,
 * och underlaget en mottagare får är det personen sade i den här omgången.
 *
 * ⛔ 0.103.0 HADE HISTORIKEN OCH `samtal` OCH `rader` I UNDERLAGET. De fanns för att fältet bar en dialog med flera omgångar
 * (Svara). Den dialogen är flyttad till chatten (Agent), så en historik i fältet hade varit en andra kopia av samtalet som står där.
 */

/**
 * Det en mottagare får när personen trycker på Meddelande, Händelse eller Ärende.
 * @typedef {object} Talkunderlag
 * @property {string} text Det personen sade.
 */

/**
 * Underlaget ur det som hördes, eller `null` när inget hördes.
 *
 * ⛔ `null` NÄR INGEN TEXT FINNS, OCH DÅ RITAS INGA VAL. En knapp som lovar det sagda och lämnar ingenting är samma tysta nedsläpp
 * som regel 5 förbjuder, bara med ett formulär framför.
 *
 * @param {string} text
 * @returns {Talkunderlag | null}
 */
export function talkUnderlag(text) {
  const t = typeof text === "string" ? text.trim() : "";
  return t ? { text: t } : null;
}

/**
 * Längsta rubrik skalet fyller i ur samtalet (0.103.0). ⛔ Formuläret är appens och ramverket vet inte dess tak, så talet är valt
 * under det appar faktiskt har: bolag-ops tar 120 tecken både för en händelses rubrik (`MAX_RUBRIK`) och ett ärendes (`MAX_TITLE`),
 * mätt 2026-10-14. 80 ryms i båda och läses på en rad i telefonens lista.
 */
export const TALK_RUBRIK_MAX = 80;

/**
 * Rubrik och beskrivning ur det personen sade, för ett formulär som öppnas ifyllt (0.103.0).
 *
 * Regeln:
 *   1. Rubriken är FÖRSTA MENINGEN: fram till en punkt, ett utrop eller ett frågetecken som följs av en stor bokstav eller av
 *      textens slut, eller fram till första radbrytningen. "kl. 19" delar alltså inte. En avslutande punkt tas bort (en rubrik
 *      har ingen), och första bokstaven blir stor: taligenkänningen skriver ofta allt med gemener.
 *   2. Beskrivningen är RESTEN, efter första meningen. Tom när allt som sades var en mening.
 *   3. ⛔ ÄR FÖRSTA MENINGEN LÄNGRE ÄN TAKET kapas rubriken vid sista mellanslaget före taket och får "…", och då är
 *      beskrivningen HELA TEXTEN. Annars hade slutet av första meningen försvunnit mellan rubriken och beskrivningen.
 *      Chromes taligenkänning sätter sällan punkt på svenska, så det här är det vanliga fallet och inte ett undantag.
 *
 * @param {string} text Underlagets `text`.
 * @param {number} [tak] Förval `TALK_RUBRIK_MAX`.
 * @returns {{ rubrik: string, beskrivning: string }}
 */
export function talkForifyllt(text, tak = TALK_RUBRIK_MAX) {
  if (!Number.isInteger(tak) || tak < 2) throw new Error(`talkForifyllt: taket ska vara ett heltal från 2, fick ${String(tak)}.`);
  const ren = String(text ?? "").trim();
  const slut = ren.search(/[.!?](?=\s+\p{Lu}|\s*$)|\n/u);
  const forsta = (slut === -1 ? ren : ren.slice(0, ren[slut] === "\n" ? slut : slut + 1)).trim();
  const rest = slut === -1 ? "" : ren.slice(slut + 1).trim();
  const utanPunkt = forsta.replace(/\.$/, "");
  const stor = utanPunkt ? utanPunkt.charAt(0).toLocaleUpperCase("sv") + utanPunkt.slice(1) : "";
  if (stor.length <= tak) return { rubrik: stor, beskrivning: rest };
  const kap = stor.slice(0, tak - 1);
  const mellan = kap.lastIndexOf(" ");
  return { rubrik: `${(mellan > tak / 2 ? kap.slice(0, mellan) : kap).trimEnd()}…`, beskrivning: ren };
}

/** Längsta inspelningen. Ett fält som glömts öppet ska inte spela in i en timme. */
export const MAX_SEKUNDER = 120;

/**
 * @typedef {"vila" | "trycker" | "haller" | "lyssnar" | "skickar" | "hort" | "rost" | "sparat" | "fel"} Talklage
 * - `vila`: inget pågår.
 * - `trycker`: fingret är nere men långtrycket har inte inträffat. Ett släpp här är ett vanligt klick.
 * - `haller`: långtrycket har inträffat och inspelningen pågår medan fingret ligger kvar. Knappen visar TALK.
 * - `lyssnar`: fingret är släppt och inspelningen fortsätter i fältet.
 * - `skickar`: inspelningen är stoppad och ljudet lämnas till appen. Fältet säger Sparar.
 * - `hort` (0.105.0): inspelningen är stoppad, det sagda står i fältet, och personen väljer vad som ska hända: Meddelande, Händelse,
 *   Ärende, Anteckning (0.114.0) eller Agent. Bara när appen ger `onAgent`. Inget har lämnats till appen ännu. (0.114.0) Också när
 *   ingen text hördes: valen står då ändå, med statusen "Skriver ut…" om appen gav `tillText`, och ett val väntar på texten.
 * - `sparat`: appen tog emot ljudet. Fältet säger Sparat en kort stund, sedan vila. Med ett kvitto (0.97.0) står kvittot kvar
 *   med Ångra och Stäng tills personen stänger det, och efter en lyckad Ångra står "Ångrat" en kort stund.
 * - `rost` (lifehub.app#870 skiva 4): agenten har fått det sagda och appen gav ett svar att läsa upp (`Talkrost`, `src/lib/talkrost.js`).
 *   Fältet väntar på svaret och läser upp det, och mikrofonen lyssnar sedan igen (`direkt`). Klar och Avbryt avslutar (`avbryt`), och ett
 *   besked (svaret dröjer, uppläsningen saknas) står som ett kvitto (`rostSlut`).
 * - `fel`: mikrofonen gick inte att öppna, eller appen svarade med ett fel. Fältet säger varför.
 */

/**
 * @typedef {{ typ: "ner" } | { typ: "direkt" } | { typ: "langtryck" } | { typ: "upp" } | { typ: "skicka" } | { typ: "igen" } | { typ: "avbryt" } | { typ: "klar" } | { typ: "dolj" } | { typ: "fel", text: string } | { typ: "tak" } | { typ: "hort" } | { typ: "agent" } | { typ: "agentFel", text: string } | { typ: "anteckning" } | { typ: "anteckningFel", text: string } | { typ: "samtalet" } | { typ: "samtaletFel", text: string } | { typ: "lamnat" } | { typ: "rost" } | { typ: "rostSlut" }} Talkhandelse
 */

/**
 * Nästa läge, och vad komponenten ska göra (`gor`). En händelse som inte passar läget ändrar ingenting.
 *
 * ⛔ "UPP" EFTER ETT LÅNGTRYCK AVSLUTAR INTE. Det är hela poängen med fältet: man släpper och pratar vidare. Klar
 * sparar och Avbryt kastar. Ett tryck på Klar under sparningen gör ingenting.
 *
 * ⛔ "UPP" FÖRE LÅNGTRYCKET ÄR ETT KLICK, och klicket är Skapa som förut. Ett tryck som råkade bli 300 ms ska aldrig
 * starta en inspelning.
 *
 * ⛔ LÄGET HÖRT (0.105.0) LÄMNAR INGENTING SJÄLVT. Bara ett val gör något: Agent (`agent`) lämnar det sagda till appens `onAgent`, och
 * Meddelande, Händelse och Ärende lämnar det till sin mottagare och stänger (`lamnat`). Stäng kastar.
 *
 * ⛔ FALLER AGENT GÅR FÄLTET TILLBAKA TILL HÖRT, med felet (`agentFel`, granskningen av PR 387). Förut blev det läget `fel` med Försök
 * igen, och då stod varken det sagda eller valen kvar: den som inte nådde agenten kunde inte välja Meddelande eller Ärende i stället.
 * Ett nytt tryck på Agent är Försök igen.
 *
 * @param {{ lage: Talklage, fel?: string }} nu
 * @param {Talkhandelse} h
 * @returns {{ lage: Talklage, fel?: string, gor: null | "klick" | "starta" | "skicka" | "igen" | "kasta" | "agent" | "anteckning" | "samtalet" }}
 */
export function talkNasta(nu, h) {
  /** @param {Talklage} lage @param {null | "klick" | "starta" | "skicka" | "igen" | "kasta" | "agent" | "anteckning" | "samtalet"} [gor] @param {string} [fel] */
  const bli = (lage, gor = null, fel = undefined) => ({ lage, gor, ...(fel ? { fel } : {}) });
  switch (nu.lage) {
    case "vila":
      if (h.typ === "ner") return bli("trycker");
      // ⛔ RADEN "TALK, prata in" I SKAPA: ingen hand att hålla, så den går rakt till fältet.
      if (h.typ === "direkt") return bli("lyssnar", "starta");
      return bli("vila");
    case "trycker":
      if (h.typ === "langtryck") return bli("haller", "starta");
      if (h.typ === "upp") return bli("vila", "klick");
      if (h.typ === "avbryt") return bli("vila");
      return bli("trycker");
    case "haller":
      if (h.typ === "upp") return bli("lyssnar");
      if (h.typ === "skicka" || h.typ === "tak") return bli("skickar", "skicka");
      if (h.typ === "avbryt") return bli("vila", "kasta");
      if (h.typ === "fel") return bli("fel", "kasta", h.text);
      return bli("haller");
    case "lyssnar":
      if (h.typ === "skicka" || h.typ === "tak") return bli("skickar", "skicka");
      // ⛔ (lifehub.app#870 skiva 4) Ett varv i samtalet där inget hördes: mikrofonen stängs och beskedet står som kvitto.
      if (h.typ === "rostSlut") return bli("sparat", "kasta");
      if (h.typ === "avbryt") return bli("vila", "kasta");
      if (h.typ === "fel") return bli("fel", "kasta", h.text);
      return bli("lyssnar");
    case "skickar":
      // ⛔ Ett andra tryck på Klar medan sparningen pågår gör ingenting. Ljudet är redan stoppat och lämnat.
      if (h.typ === "klar") return bli("sparat");
      if (h.typ === "hort") return bli("hort");
      // Agenten tog emot det sagda och appen tog över (chatten öppnades): fältet har inget mer att visa.
      if (h.typ === "lamnat") return bli("vila", "kasta");
      // ⛔ (lifehub.app#870 skiva 4) Agenten fick det sagda och appen gav ett svar att läsa upp: fältet står kvar och pratar tillbaka.
      if (h.typ === "rost") return bli("rost");
      if (h.typ === "rostSlut") return bli("sparat");
      if (h.typ === "agentFel" || h.typ === "anteckningFel" || h.typ === "samtaletFel") return bli("hort", null, h.text);
      if (h.typ === "fel") return bli("fel", null, h.text);
      return bli("skickar");
    case "hort":
      if (h.typ === "agent") return bli("skickar", "agent");
      if (h.typ === "anteckning") return bli("skickar", "anteckning");
      // (0.226.0, cllp/ops-framework#592) Det öppna samtalet: samma väg som Agent, till appens `samtalet.onText`.
      if (h.typ === "samtalet") return bli("skickar", "samtalet");
      if (h.typ === "lamnat" || h.typ === "avbryt") return bli("vila", "kasta");
      if (h.typ === "direkt") return bli("lyssnar", "starta");
      if (h.typ === "ner") return bli("trycker");
      if (h.typ === "fel") return bli("fel", null, h.text);
      return bli("hort", null, nu.fel);
    case "rost":
      // Nästa varv: mikrofonen lyssnar igen när uppläsningen är slut, eller när personen stoppade den för att prata.
      if (h.typ === "direkt") return bli("lyssnar", "starta");
      if (h.typ === "avbryt") return bli("vila", "kasta");
      if (h.typ === "rostSlut") return bli("sparat");
      return bli("rost");
    case "sparat":
      if (h.typ === "dolj" || h.typ === "avbryt") return bli("vila");
      // Bekräftelsen låser inte nästa inspelning. Ett nytt tryck på mikrofonen får börja direkt.
      if (h.typ === "direkt") return bli("lyssnar", "starta");
      if (h.typ === "ner") return bli("trycker");
      return bli("sparat");
    case "fel":
      if (h.typ === "avbryt" || h.typ === "klar") return bli("vila");
      if (h.typ === "igen") return bli("skickar", "igen");
      if (h.typ === "ner") return bli("trycker");
      if (h.typ === "direkt") return bli("lyssnar", "starta");
      return bli("fel", null, nu.fel);
    default:
      return bli("vila");
  }
}

/**
 * Formaten i den ordning de prövas.
 *
 * ⛔ SAFARI FÖRST (lifehub.app#163). iOS och Safari spelar bara in `audio/mp4`
 * (AAC). Chromium och Firefox kan båda, och tar webm om mp4 saknas. Att pröva
 * webm först gav Safari ett tomt svar när den felaktigt nekade hela listan, och
 * inspelningen startade utan mimeType som sedan föll på webm-reserven i stoppa.
 */
export const LJUDFORMAT = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];

/**
 * Det första format webbläsaren kan spela in, eller `""` när den inte säger något (då väljer webbläsaren själv).
 * @param {(typ: string) => boolean} [kan] `MediaRecorder.isTypeSupported`.
 * @returns {string}
 */
export function valjFormat(kan) {
  if (typeof kan !== "function") return "";
  return LJUDFORMAT.find((f) => kan(f)) || "";
}

/**
 * Om felet är att mikrofonen inte är tillåten, och personen kan pröva igen med
 * ett tryck (getUserMedia kräver en gest). Sidans Permissions-Policy är nej:
 * då hjälper inte knappen, och den ska inte ritas.
 *
 * @param {string | undefined} feltext
 * @returns {boolean}
 */
export function kanBeOmMikrofon(feltext) {
  if (typeof feltext !== "string" || !feltext) return false;
  if (feltext === MIKROFON_SPARRAD_AV_SIDAN) return false;
  return feltext.includes("Mikrofonen är inte tillåten");
}

/**
 * ⛔ INGET LJUD OCH INGEN TEXT (lifehub.app#253). CP 2026-10-14 på iPhone: "Ljudinspelning. Efter att jag fått en fråga så kan man
 * inte spela in mer ljud." Andra omgången i samma samtal gav 0 byte ljud och ingen text, och `useTalk` lämnade ändå det tomma till
 * appen. Appen skickade det vidare, servern svarade "Inget ljud kom fram. Försök igen.", och Försök igen skickade samma 0 byte en
 * gång till, för alltid. Nu skickas ingenting, fältet säger det här, och Spela in igen startar en ny omgång med ny ström och ny
 * igenkänning. Meningen säger vad som hände och vad man gör, och den är sann: ingenting lämnade telefonen.
 */
export const TALK_INGET_LJUD = ORD_TALK.ingetLjud.sv;
/** (cllp/lifehub.app#539) Fältets text när ljudet bara var tystnad. Inget skickas då, för en modell som får tystnad hittar på en mening. */
export const TALK_INGET_TAL = ORD_TALK.ingetTal.sv;
/**
 * (cllp/lifehub.app#539) Den högsta nivån (0 till 1, samma skala som `niva`) som räknas som tystnad. Brus i ett tyst rum ligger under 0,05 och
 * tal över 0,2 i Chrome med automatisk förstärkning. Gränsen ligger lågt, så att svagt tal aldrig stoppas.
 */
export const TYSTNADSGRANS = 0.06;
/**
 * Sant när inspelarens mätta toppnivå visar att inspelningen bara var tystnad. `null` (ingen mätare, WebKit, eller ingen mätning än,
 * cllp/ops-framework#701) är aldrig tystnad.
 * @param {unknown} toppNiva
 * @returns {boolean}
 */
export function barTystnad(toppNiva) {
  return typeof toppNiva === "number" && Number.isFinite(toppNiva) && toppNiva < TYSTNADSGRANS;
}

/**
 * Om fältet ska erbjuda en ny inspelning i stället för Försök igen: när det som fanns att skicka var tomt (`TALK_INGET_LJUD`).
 * Försök igen hade skickat samma tomma ljud igen.
 * @param {string | undefined} feltext
 * @returns {boolean}
 */
export function kanSpelaInIgen(feltext) {
  return feltext === TALK_INGET_LJUD || feltext === TALK_INGET_TAL || feltext === TALK_ANSLUTNING_TAPPAD;
}

/**
 * Om alla ljudspår i en ström är tysta enligt webbläsaren: `muted` eller redan avslutade. En ström utan spår, eller ett spår som inte
 * säger något om sig (proven), räknas inte som tyst.
 * @param {unknown} strom
 * @returns {boolean}
 */
export function tystStrom(strom) {
  const s = /** @type {any} */ (strom);
  const spar = typeof s?.getAudioTracks === "function" ? s.getAudioTracks() : typeof s?.getTracks === "function" ? s.getTracks() : [];
  return Array.isArray(spar) && spar.length > 0 && spar.every((t) => t?.muted === true || t?.readyState === "ended");
}

/**
 * Det inspelaren såg om strömmen, för felrapporten när ljudet blev tomt (lifehub.app#253). ⛔ SKÄLET ÄR REGEL 3: orsaken på iOS är en
 * hypotes, och de här fälten är det som kan avgöra den ur en riktig telefon.
 * @typedef {object} Inspelningsdiagnos
 * @property {boolean} tystVidStart Strömmen som spelades in var tyst när inspelningen började (efter en eventuell omhämtning).
 * @property {boolean} omhamtad Den första strömmen var tyst och en ny hämtades.
 * @property {boolean} tystVidStopp Strömmen var tyst när inspelningen stoppades.
 * @property {number} bitar Antalet bitar med data som webbläsaren lämnade.
 * @property {Sparlage[]} sparVidStart (0.107.0) Varje ljudspår när inspelningen började.
 * @property {Sparlage[]} sparVidStopp (0.107.0) Varje ljudspår när inspelningen stoppades, före `stop()` på spåren.
 * @property {string} ljudkontextVidStart (0.107.0) `AudioContext.state` när nivåmätaren kopplats in, eller "ingen".
 * @property {string} ljudkontextVidStopp (0.107.0) `AudioContext.state` vid stoppet, före `close()`, eller "ingen".
 * @property {{ hann: boolean, ms: number } | null} forraLjudkontext (0.107.0) Om förra omgångens `AudioContext.close()` hann
 *   lösas innan den här omgångens `getUserMedia`, och hur länge det tog. `null` när ingen förra fanns.
 * @property {boolean} stannadeSjalv (0.107.0) Inspelaren hade redan stannat när Klar trycktes (spåret tog slut), så inget
 *   `stop`-event kunde komma.
 * @property {boolean} stoppetHann (0.107.0) `stop`-eventet kom inom `STOPP_VANTA_MS`. `false` betyder att inspelaren gav upp på det.
 * @property {number | null} [toppNiva] (cllp/lifehub.app#539) Den högsta nivån under inspelningen, mätt var 100:e ms. `null` utan nivåmätare (WebKit)
 *   och när Klar kom före mätarens första mätning (cllp/ops-framework#701): inget mätt är inte tystnad.
 * @property {string} logg (0.155.0, cllp/lifehub.app#253) Omgångens händelser i den ordning de kom, med millisekunder sedan `starta()` anropades:
 *   `anrop:0.gum:310.rec:318.data0:570.mute:900.unmute:1500.data:1750x9.stoppbegard:6000.stop:6012`. `gum` är strömmen öppnad, `mute`, `unmute` och
 *   `sparslut` är spårens egna händelser, `rec` är `MediaRecorder.start()`, `data0` är en tom bit och `data` en med innehåll, `ctx-running` att en
 *   ljudkontext skapades (och i vilket läge), `ctx-utesluten` att ingen skapades (WebKit, se `webblasarensInspelare`). Bara namn och tider, aldrig ljud.
 */

/**
 * Ett ljudspårs läge som webbläsaren beskriver det, för diagnosen (0.107.0). ⛔ INGET OM PERSONEN: inga etiketter, inga id:n,
 * ingen enhetsbeteckning. Bara de tre fält som säger om spåret kunde ge ljud.
 * @typedef {{ readyState: string, muted: boolean, enabled: boolean }} Sparlage
 */

/**
 * Spårens läge i en ström (0.107.0). En ström utan spår ger en tom lista, och en som saknas likaså.
 * @param {unknown} strom
 * @returns {Sparlage[]}
 */
export function sparLage(strom) {
  const s = /** @type {any} */ (strom);
  const spar = typeof s?.getAudioTracks === "function" ? s.getAudioTracks() : typeof s?.getTracks === "function" ? s.getTracks() : [];
  if (!Array.isArray(spar)) return [];
  return spar.map((t) => ({ readyState: String(t?.readyState ?? "okant"), muted: t?.muted === true, enabled: t?.enabled !== false }));
}

/**
 * Så länge en ny omgång väntar på att förra omgångens `AudioContext` stängts innan mikrofonen öppnas (0.107.0). Ett tak, så att en
 * `close()` som aldrig löser sig inte låser fältet.
 */
export const LJUDKONTEXT_VANTA_MS = 1000;

/**
 * Så länge `stoppa` väntar på inspelarens `stop`-event (0.107.0). ⛔ SKÄLET: en inspelare vars spår tagit slut har redan stannat av
 * sig själv, och `stop()` på en inspelare som inte spelar in gör ingenting, alltså kommer inget event. Förut väntade `stoppa` då för
 * evigt: fältet stod på Sparar, mikrofonspärren (`mikrofonenUpptagenAv` i OpsTalk) släpptes aldrig, och ingen annan del av sidan
 * kunde spela in.
 */
export const STOPP_VANTA_MS = 2000;

/**
 * En inspelare: det komponenten behöver av webbläsaren, och inget mer.
 * @typedef {object} Inspelare
 * @property {() => Promise<void>} starta Öppnar mikrofonen och börjar spela in. Kastar med webbläsarens fel.
 * @property {() => Promise<{ blob: Blob, mimeType: string, sekunder: number, diagnos?: Inspelningsdiagnos }>} stoppa Slutar och lämnar ljudet.
 *   ⛔ Ljudet kan vara 0 byte (en tyst ström ger inga bitar). Inspelaren kastar inte för det: `useTalk` avgör om något finns att skicka,
 *   eftersom bara den vet om texten kom fram.
 * @property {() => void} kasta Slutar och kastar ljudet. Mikrofonen släpps.
 * @property {() => number} niva Ljudnivån just nu, 0 till 1, för prickarna.
 */

/**
 * Inspelaren mot webbläsarens `MediaRecorder`. Används när appen inte skickar in en egen (proven gör det).
 *
 * ⛔ MIKROFONEN SLÄPPS ALLTID, också när inspelningen kastas. En flik som håller mikrofonen öppen visar en röd prick i
 * statusraden, och den som ser den efter att ha tryckt på krysset slutar lita på knappen.
 *
 * ⛔ ALLT FÖRRA OMGÅNGEN ÖPPNADE ÄR SLÄPPT INNAN NÄSTA ÖPPNAS (0.107.0, lifehub.app#253). Spåren stoppas när omgången slutar, och
 * en ny omgång väntar på förra omgångens `AudioContext.close()` (högst `LJUDKONTEXT_VANTA_MS`) innan den öppnar mikrofonen. ⛔ HYPOTES,
 * INTE MÄTT PÅ EN IPHONE: att en ljudkontext som ännu inte stängts håller kvar telefonens ljudpass. Vad som hände står i `diagnos`.
 *
 * ⛔ PÅ WEBKIT SKAPAS INGEN LJUDKONTEXT (0.155.0, cllp/lifehub.app#253). Den fanns för en enda sak, prickarnas rörelse (`niva`), och skapades EFTER att
 * mikrofonen öppnats och inspelningen startat. ⛔ HYPOTES, INTE MÄTT PÅ EN IPHONE: att den FÖRSTA ljudkontexten på en iOS-sida byter telefonens
 * ljudpass medan inspelningen redan rullar, så att strömmen tystnar. Det är den enda sak i inspelaren som sker efter att strömmen öppnats och som
 * ändrar telefonens ljud, och det passar mönstret CP mätte 2026-10-29: en inspelning som är död hela omgången, och nästa tryck, då en ljudkontext redan
 * funnits på sidan, fungerar. En kosmetisk funktion får inte kunna störa det den ska visa. Utan ljudkontext står prickarna still i en inspelningsomgång
 * på WebKit (`niva()` ger 0). En ljudkontext som skapas efter ett `await`, utanför en gest, är på iOS dessutom `suspended`, så det är osäkert att prickarna
 * rörde sig förut. Loggen (`diagnos.logg`) visar `ctx-utesluten`; består felet efter det här är hypotesen avförd och ljudkontexten kan komma tillbaka.
 *
 * @param {{ mediaDevices?: MediaDevices, MediaRecorder?: typeof MediaRecorder, AudioContext?: typeof AudioContext, nu?: () => number, setTimeout?: (f: () => void, ms: number) => unknown, userAgent?: string }} [miljo]
 * @returns {Inspelare}
 */
export function webblasarensInspelare(miljo = {}) {
  const md = miljo.mediaDevices || (typeof navigator !== "undefined" ? navigator.mediaDevices : undefined);
  const MR = miljo.MediaRecorder || (typeof MediaRecorder !== "undefined" ? MediaRecorder : undefined);
  const AC = miljo.AudioContext || (typeof AudioContext !== "undefined" ? AudioContext : undefined);
  const nu = miljo.nu || (() => Date.now());
  const vanta = miljo.setTimeout || ((/** @type {() => void} */ f, /** @type {number} */ ms) => setTimeout(f, ms));
  // ⛔ (0.155.0) Ingen ljudkontext på WebKit, se filhuvudet ovanför funktionen. Avgörs vid skapandet av inspelaren, inte vid varje start.
  const utanKontext = arWebKit(miljo.userAgent);
  // ⛔ (0.155.0) OMGÅNGENS HÄNDELSELOGG (`talklogg.js`), nollad av varje `starta`. Bara namn och tider, aldrig ljud.
  let logg = skapaOmgangslogg({ nu });
  /** @type {MediaStream | null} */
  let strom = null;
  /** @type {MediaRecorder | null} */
  let rec = null;
  /** @type {Blob[]} */
  let bitar = [];
  let start = 0;
  /** Det format `starta` valde. `stoppa` faller tillbaka på det om bitarna saknar typ. */
  let valtFormat = "";
  /** @type {AnalyserNode | null} */
  let analys = null;
  /**
   * (#539) Högsta nivån i omgången. `null` utan mätare, och `null` tills mätaren gjort sin första mätning.
   * ⛔ NOLL BETYDER TYSTNAD, NULL BETYDER INGET MÄTT (cllp/ops-framework#701). Värdet började på 0 när mätaren kopplades in, och
   * första mätningen kommer 100 ms senare. Klar under den tiden gav `barTystnad(0)`, och fältet sade "Inget tal hördes" om en
   * inspelning ingen hade mätt. Det syntes i webbläsarprovet (cllp/lifehub.app#1168): Klar kom innan mikrofonen hörts.
   */
  /** @type {number | null} */
  let toppNiva = null;
  /** @type {any} */
  let matare = null;
  const matNiva = () => {
    if (!analys) return 0;
    const data = new Uint8Array(analys.frequencyBinCount);
    analys.getByteTimeDomainData(data);
    let max = 0;
    for (const v of data) max = Math.max(max, Math.abs(v - 128));
    const n = Math.min(1, max / 64);
    // ⛔ Den första mätningen sätter värdet (#701). Före den står det på `null`, inte på 0.
    if (toppNiva === null || n > toppNiva) toppNiva = n;
    return n;
  };
  /** @type {AudioContext | null} */
  let ctx = null;
  /**
   * ⛔ VARJE START ÄGER SIN STRÖM TILLS DEN ÄR INKOPPLAD (#281). En ny start räknar upp numret, och en ström som öppnas för
   * ett äldre försök stängs direkt, i stället för att skriva över den som gäller eller stå kvar med webbläsarens
   * inspelningsprick. Ett försök som bara avbrutits, utan en ny start, stänger `useTalk` när svaret kommer.
   */
  let forsok = 0;
  /** Det `starta` såg om strömmen, för `diagnos`. */
  let tystVidStart = false;
  let omhamtad = false;
  /** Om den pågående inspelarens stop-event redan kommit (KAN 1, varv 2). */
  let stoppSett = false;
  /** @type {Sparlage[]} */
  let sparVidStart = [];
  let ljudkontextVidStart = "ingen";
  /** @type {{ hann: boolean, ms: number } | null} */
  let forraLjudkontext = null;
  /** Förra omgångens `close()`, tills den löst sig. @type {Promise<void> | null} */
  let stangs = null;
  /**
   * Väntar på förra omgångens `close()`, högst `LJUDKONTEXT_VANTA_MS`. `null` när ingen fanns.
   * @returns {Promise<{ hann: boolean, ms: number } | null>}
   */
  const vantaPaLjudkontext = () => {
    const p = stangs;
    if (!p) return Promise.resolve(null);
    const t0 = nu();
    return new Promise((klar) => {
      let gjort = false;
      /** @param {boolean} hann */
      const sluta = (hann) => {
        if (gjort) return;
        gjort = true;
        // ⛔ Också när taket gått ut (granskningen av PR 392, KAN 4). Annars väntade varje följande omgång 1 s på samma `close()` så
        // länge ingen ny ljudkontext skapades (konstruktorn kastar). En gång räcker: den fick sin chans.
        if (stangs === p) stangs = null;
        klar({ hann, ms: Math.max(0, nu() - t0) });
      };
      p.then(() => sluta(true), () => sluta(true));
      vanta(() => sluta(false), LJUDKONTEXT_VANTA_MS);
    });
  };
  /**
   * Strömmen för försöket `mitt`, eller ett fel när ett nyare försök startat under tiden (då stängs den direkt, se `forsok`).
   * @param {number} mitt
   */
  const hamta = async (mitt) => {
    const s = await /** @type {MediaDevices} */ (md).getUserMedia({ audio: true });
    if (mitt !== forsok) {
      s.getTracks().forEach((t) => t.stop());
      throw new Error(ORD_TALK.felAvbrotsForeMikrofon.sv);
    }
    return s;
  };
  const slapp = () => {
    if (matare !== null) {
      clearInterval(matare);
      matare = null;
    }
    strom?.getTracks().forEach((t) => t.stop());
    strom = null;
    if (ctx) {
      const c = ctx;
      try {
        const p = Promise.resolve(c.close()).catch(() => {});
        stangs = p;
        p.then(() => {
          if (stangs === p) stangs = null;
        });
      } catch {
        // En ljudkontext som redan är stängd kastar. Den håller ingenting.
      }
    }
    ctx = null;
    analys = null;
  };
  return {
    async starta() {
      if (!md || !MR) throw new Error(ORD_TALK.felInspelningSaknas.sv);
      forsok += 1;
      const mitt = forsok;
      logg = skapaOmgangslogg({ nu });
      logg.notera("anrop");
      // ⛔ FÖRRA OMGÅNGENS LJUDKONTEXT FÖRST (0.107.0). Se filhuvudet ovanför. Ingen väntan när ingen fanns.
      forraLjudkontext = stangs ? await vantaPaLjudkontext() : null;
      if (mitt !== forsok) throw new Error(ORD_TALK.felAvbrotsForeMikrofon.sv);
      let ny = await hamta(mitt);
      logg.notera("gum");
      omhamtad = false;
      /*
       * ⛔ EN TYST STRÖM HÄMTAS OM, EN GÅNG (lifehub.app#253). ⛔ HYPOTES, INTE MÄTT PÅ EN IPHONE: WebKit på iOS kan lämna en ström
       * vars spår alla är `muted` när taligenkänningen (`SpeechRecognition`) nyss haft mikrofonen, eftersom den tar ljudet genom
       * en egen väg och telefonen har ett ljudpass åt gången. En inspelning på en sådan ström ger 0 byte, och det var vad andra
       * omgången efter agentens fråga gav (servern svarade "Inget ljud kom fram"). Skälet att pröva en ny ström är att det är
       * billigt och inte kan göra en fungerande inspelning sämre: en ström som inte är tyst rörs inte. EN gång och inte i en
       * slinga: är också den nya tyst spelas den in ändå, och blir ljudet tomt säger fältet det (`TALK_INGET_LJUD`).
       * Vad som faktiskt hände står i `diagnos`, som `useTalk` rapporterar när ljudet blev tomt.
       */
      if (tystStrom(ny)) {
        ny.getTracks().forEach((t) => t.stop());
        omhamtad = true;
        logg.notera("omhamtad");
        ny = await hamta(mitt);
        logg.notera("gum2");
      }
      tystVidStart = tystStrom(ny);
      sparVidStart = sparLage(ny);
      strom = ny;
      // ⛔ (0.155.0) SPÅRENS EGNA HÄNDELSER: när WebKit tystar (`mute`), släpper (`unmute`) eller tar slut (`sparslut`) strömmen, i förhållande till `rec` och `ctx`.
      // Ett spår som tystnar efter att inspelningen startat är något annat än ett som var tyst från början.
      for (const t of typeof ny.getAudioTracks === "function" ? ny.getAudioTracks() : []) {
        if (typeof t?.addEventListener !== "function") continue;
        for (const [handelse, namn] of /** @type {const} */ ([["mute", "mute"], ["unmute", "unmute"], ["ended", "sparslut"]])) {
          t.addEventListener(handelse, () => {
            if (mitt === forsok) logg.notera(namn);
          });
        }
      }
      /*
       * ⛔ FALLER STARTEN EFTER ATT MIKROFONEN ÖPPNATS SLÄPPS DEN HÄR (0.107.0). Förut stod strömmen kvar när `new MediaRecorder` eller
       * `start()` kastade, och bara en `kasta()` utifrån stängde den. En anropare som inte hann göra det (ett nyare försök ägde
       * fältet) lämnade mikrofonen öppen med webbläsarens inspelningsprick.
       */
      try {
        valtFormat = valjFormat(MR.isTypeSupported?.bind(MR));
        rec = new MR(strom, valtFormat ? { mimeType: valtFormat } : undefined);
        bitar = [];
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) bitar.push(e.data);
          logg.notera(e.data && e.data.size > 0 ? "data" : "data0");
        };
        /*
         * ⛔ OM STOPP-EVENTET REDAN KOMMIT (granskningen av PR 392 varv 2, KAN 1). Enligt specifikationen blir `state` "inactive" först,
         * och sista `dataavailable` och `stop` kommer i en köad uppgift. Bara när `stop` faktiskt setts har webbläsaren lämnat allt,
         * och bara då får `stoppa` svara direkt. `stoppa` byter hanteraren mot sin egen.
         */
        stoppSett = false;
        rec.onstop = () => {
          stoppSett = true;
        };
        rec.start(250);
        logg.notera("rec");
      } catch (fel) {
        logg.notera("startfel", /** @type {any} */ (fel)?.name);
        rec = null;
        bitar = [];
        valtFormat = "";
        slapp();
        throw fel;
      }
      start = nu();
      ljudkontextVidStart = "ingen";
      toppNiva = null;
      if (AC && utanKontext) {
        logg.notera("ctx-utesluten");
      } else if (AC) {
        try {
          ctx = new AC();
          const kalla = ctx.createMediaStreamSource(strom);
          analys = ctx.createAnalyser();
          analys.fftSize = 256;
          kalla.connect(analys);
          matare = setInterval(() => {
            try {
              matNiva();
            } catch {
              // Mätaren är bara en hjälp. Ett fel här stoppar aldrig inspelningen.
            }
          }, 100);
        } catch {
          // ⛔ Nivån är bara prickarnas rörelse. Utan den spelas det ändå in, och prickarna står stilla.
          analys = null;
        }
        ljudkontextVidStart = String(ctx?.state ?? "ingen");
        logg.notera("ctx", ljudkontextVidStart);
      }
    },
    stoppa() {
      return new Promise((klar, fel) => {
        if (!rec) {
          fel(new Error(ORD_TALK.felIngenPagar.sv));
          return;
        }
        const r = rec;
        // ⛔ Läget före stoppet: när spåren stoppas i `slapp` säger de bara "ended".
        const tystVidStopp = tystStrom(strom);
        const sparVidStopp = sparLage(strom);
        const ljudkontextVidStopp = String(ctx?.state ?? "ingen");
        // ⛔ Stannad betyder att stop-eventet redan kommit (KAN 1, varv 2), inte bara att `state` är "inactive".
        const stannadeSjalv = r.state === "inactive" && stoppSett;
        let gjort = false;
        /** @param {boolean} stoppetHann */
        const avsluta = (stoppetHann) => {
          if (gjort) return;
          gjort = true;
          logg.notera(stoppetHann ? "stop" : "stopp-vantan");
          r.onstop = null;
          /*
           * ⛔ OCKSÅ `ondataavailable` (granskningen av PR 392, MÅSTE 1). Gick taket ut stod den kvar och skrev till `bitar`, som nästa
           * `starta` byter till en ny lista. En bit som kom efter taket hamnade då FÖRST i nästa omgångs ljud: mätt 8 byte i stället
           * för 2, med det personen sade förra gången i början. Vid ett vanligt stopp har webbläsaren redan lämnat sista biten.
           */
          r.ondataavailable = null;
          // ⛔ Reserv är mp4: Safari sparar utan mimeType på bitarna. webm som
          // reserv hade gett en fil Chromium inte kunde spela när den egentligen
          // var AAC i en mp4-container.
          const mimeType = r.mimeType || (bitar[0] && bitar[0].type) || valtFormat || "audio/mp4";
          const blob = new Blob(bitar, { type: mimeType });
          const sekunder = Math.round((nu() - start) / 100) / 10;
          /** @type {Inspelningsdiagnos} */
          const diagnos = { tystVidStart, omhamtad, tystVidStopp, bitar: bitar.length, sparVidStart, sparVidStopp, ljudkontextVidStart, ljudkontextVidStopp, forraLjudkontext, stannadeSjalv, stoppetHann, toppNiva, logg: logg.text() };
          if (rec === r) {
            rec = null;
            valtFormat = "";
            slapp();
          }
          klar({ blob, mimeType, sekunder, diagnos });
        };
        logg.notera("stoppbegard");
        // ⛔ EN INSPELARE SOM REDAN STANNAT GER INGET STOPP-EVENT (0.107.0). Se `STOPP_VANTA_MS`.
        if (stannadeSjalv) {
          avsluta(true);
          return;
        }
        r.onstop = () => avsluta(true);
        vanta(() => avsluta(false), STOPP_VANTA_MS);
        // ⛔ En inspelare som är "inactive" men vars stop-event ligger i kö får inget nytt `stop()`: eventet kommer ändå, under taket.
        if (r.state === "inactive") return;
        try {
          r.stop();
        } catch {
          avsluta(false);
        }
      });
    },
    kasta() {
      // ⛔ (0.107.0) Ett försök vars mikrofon ännu inte öppnats stängs när den öppnas (`hamta`), i stället för att börja spela in.
      forsok += 1;
      // ⛔ Samma skäl som i `stoppa`: en bit som kommer efter kastet får inte hamna i nästa omgång (PR 392, MÅSTE 1).
      if (rec) rec.ondataavailable = null;
      if (rec && rec.state !== "inactive") {
        rec.onstop = null;
        try {
          rec.stop();
        } catch {
          // Redan stoppad. Spåren stoppas nedan ändå.
        }
      }
      rec = null;
      bitar = [];
      valtFormat = "";
      slapp();
    },
    niva() {
      return matNiva();
    },
  };
}

/**
 * Om sidan själv får använda mikrofonen, enligt dess Permissions-Policy. `true` eller `false` när webbläsaren kan svara, `null`
 * när den inte kan (Firefox och Safari har ingen av frågorna, och då vet vi inget). ⛔ Chromium har bara den äldre
 * `document.featurePolicy` påslagen; `document.permissionsPolicy` är standardnamnet men står bakom en flagga, därför båda.
 *
 * ⛔ SPÄRRAD AV SIDAN ÄR INTE SAMMA SAK SOM NEKAD AV PERSONEN (lifehub.app#103, lane 13). my.life-hub.app får visas i en ram
 * (`frame-ancestors` tillåter Identity och life-hub.app). En ram utan `allow="microphone"`, eller en `Permissions-Policy:
 * microphone=()`, ger samma `NotAllowedError` som när personen sagt nej, men webbläsarens inställningar kan inte häva den.
 * Att då be personen ändra inställningarna är en instruktion som inte går att följa.
 *
 * @param {unknown} [doc] Förval `globalThis.document`.
 * @returns {boolean | null}
 */
export function mikrofonenTillatenAvSidan(doc = globalThis.document) {
  const d = /** @type {any} */ (doc);
  const policy = d?.permissionsPolicy ?? d?.featurePolicy;
  if (!policy || typeof policy.allowsFeature !== "function") return null;
  try {
    return Boolean(policy.allowsFeature("microphone"));
  } catch {
    return null;
  }
}

/** När sidans Permissions-Policy spärrar mikrofonen. Exporteras för appar som vill visa samma ord. */
export const MIKROFON_SPARRAD_AV_SIDAN = ORD_TALK.felSparradAvSidan.sv;

/**
 * Felet som en människa läser, ur webbläsarens fel. ⛔ ORDET OCH INTE NAMNET: "NotAllowedError" säger ingenting i en
 * telefon, "Mikrofonen är inte tillåten" säger vad man ska göra.
 *
 * ⛔ SIDANS POLICY PRÖVAS FÖRE TEXTEN OM INSTÄLLNINGARNA. Se `mikrofonenTillatenAvSidan`. Svarar webbläsaren inte står texten om
 * inställningarna kvar, eftersom den då är den enda som kan stämma.
 *
 * @param {unknown} fel
 * @param {{ sidanTillater?: boolean | null }} [val] Förval: `mikrofonenTillatenAvSidan()`.
 * @returns {string}
 */
export function talkFeltext(fel, val = {}) {
  const namn = fel && typeof fel === "object" && "name" in fel ? String(/** @type {any} */ (fel).name) : "";
  if (namn === "NotAllowedError" || namn === "SecurityError") {
    const sidanTillater = "sidanTillater" in val ? val.sidanTillater : mikrofonenTillatenAvSidan();
    if (sidanTillater === false) return MIKROFON_SPARRAD_AV_SIDAN;
    return ORD_TALK.felEjTillaten.sv;
  }
  if (namn === "NotFoundError") return ORD_TALK.felIngenMikrofon.sv;
  const text = fel instanceof Error ? fel.message : String(fel || "");
  return text || ORD_TALK.felStarta.sv;
}

/*
 * ══ ⛔ TEXT MEDAN MAN PRATAR (0.96.0, cllp/lifehub.app#209) ═════════════════════════════════════════════════════════
 *
 * CP 2026-10-13: "Min upplevelse är att det nu tar lång tid för transkribering och det är ingen smidig AI upplevelse." Och
 * om förslagen: "vi kör på 3 direkt", alltså text som syns medan man pratar.
 *
 * Webbläsarens taligenkänning (`SpeechRecognition`, i Safari och Chrome `webkitSpeechRecognition`) ger orden medan de sägs.
 * Fältet visar dem, och när texten är hel följer den med till appen (`onTalk(blob, { text })`). Appen kan då skicka texten i
 * stället för ljudet, och text tolkas på en bråkdel av tiden.
 *
 * ⛔ LJUDET SPELAS IN SOM FÖRUT, ALLTID. Igenkänningen är ett tillägg, aldrig en ersättning. Saknar webbläsaren den (Firefox),
 * nekas den, eller faller den mitt i, blir texten tom och appen får ljudet som i dag. En halv text följer aldrig med som om den
 * vore hel (arbetsreglernas punkt 5): ett fel under igenkänningen gör hela texten ogiltig.
 *
 * ⛔ VART LJUDET GÅR. Chrome skickar ljudet till Googles taltjänst och Safari till Apples. Det är en annan väg än appens egen
 * modell, och därför kan appen stänga av den (`useTalk({ igenkanning: false })`).
 */

/*
 * ══ ⛔ LJUDVÅGOR NÄR BARA IGENKÄNNINGEN KÖR (0.115.0, cllp/lifehub.app#345) ═════════════════════════════════════════════════
 *
 * CP på iPhone 2026-10-17: "det är inga ljudvågor när jag pratar ... Om det funkar hade du sett ännu mer proffsigt ut." På WebKit kör TALK
 * med valen BARA igenkänningen (0.114.0), och prickarna matas av inspelaren, som alltså inte finns: de stod stilla.
 *
 * ⛔ INGEN EGEN MIKROFONSTRÖM. Striden om mikrofonen mellan igenkänningen och inspelaren var orsaken till #253, och en ström för att mäta
 * nivån hade varit en andra som slåss om samma mikrofon. Nivån räknas i stället ur det igenkänningen själv säger: `onsoundstart` och
 * `onspeechstart` ger en liten puls (det lyssnar), varje resultat med ny text en puls vars höjd följer hur mycket text som kom, och
 * `onspeechend` eller en tystnad på `IGENKANNING_AVTA_MS` tar ned den. ⛔ DET ÄR EN UPPSKATTNING AV "DET PRATAS NU" OCH INGEN MÄTNING AV
 * LJUDSTYRKAN: igenkänningen ger text, inte decibel. Ingen text kommer förrän webbläsaren hört ett ord, så pulserna ligger efter talet.
 */

/** Så lång tid en puls tar på sig att gå ned till noll när ingen ny text kommer. */
export const IGENKANNING_AVTA_MS = 400;
/** Så lång tid avtagandet tar efter `onspeechend`: webbläsaren har sagt att talet är slut, så det ska inte stå kvar. */
const IGENKANNING_TYST_MS = 150;
/** Pulsen av `onsoundstart` och `onspeechstart`: det lyssnar, och mer än så vet vi inte. */
const IGENKANNING_LJUDNIVA = 0.25;
/** Så många tecken ny text ger en full puls. Mindre text ger en lägre. */
const IGENKANNING_FULL_PULS_TECKEN = 20;

/**
 * Nivån 0 till 1 ur igenkänningens händelser, för prickarna (`TalkPrickar`). En funktion som ger nivån NU: den faller linjärt mellan
 * pulserna, så prickarna som läser den var 80:e millisekund ser den avta av sig själv.
 *
 * @param {{ nu?: () => number }} [val] `nu` är klockan, bara för prov. ⛔ Förvalet läser `Date.now` vid varje anrop och sparar inte
 *   funktionen, så att en falsk klocka i ett prov också når hit.
 */
export function skapaIgenkanningsniva({ nu = () => Date.now() } = {}) {
  let topp = 0;
  let tid = 0;
  let avtaMs = IGENKANNING_AVTA_MS;
  const niva = () => {
    if (topp === 0) return 0;
    return topp * Math.max(0, 1 - (nu() - tid) / avtaMs);
  };
  /** En ny puls tar aldrig ned en som pågår: den högsta av nuvarande och den nya gäller, och avtagandet börjar om. @param {number} h */
  const pulsa = (h) => {
    topp = Math.max(niva(), Math.min(1, h));
    tid = nu();
    avtaMs = IGENKANNING_AVTA_MS;
  };
  return {
    niva,
    /** `onsoundstart`: det lyssnar. */
    ljud: () => pulsa(IGENKANNING_LJUDNIVA),
    /** `onspeechstart`: det pratas. Samma lilla puls som `ljud`. */
    tal: () => pulsa(IGENKANNING_LJUDNIVA),
    /** Ny text kom, så här många tecken. @param {number} tecken */
    text: (tecken) => pulsa(0.35 + 0.65 * Math.min(1, Math.max(0, tecken) / IGENKANNING_FULL_PULS_TECKEN)),
    /** `onspeechend`: talet är slut, och nivån tas ned snabbare än tystnaden ensam hade gjort. */
    tystnad: () => {
      topp = niva();
      tid = nu();
      avtaMs = IGENKANNING_TYST_MS;
    },
    /** En ny omgång börjar stilla. */
    nolla: () => {
      topp = 0;
      tid = 0;
      avtaMs = IGENKANNING_AVTA_MS;
    },
  };
}

/**
 * @typedef {object} Igenkanning
 * @property {(val: { sprak: string, onText: (text: string) => void, onFel?: (kod: string) => void, onLjud?: (typ: "ljud" | "tal" | "tystnad") => void, onSlut?: () => void, onAnslutning?: (lage: Igenkanningsanslutning) => void, sammanhang?: () => Record<string, unknown> }) => void} starta Börjar lyssna. `onText` får hela texten hittills.
 *   `onAnslutning` (0.308.0, cllp/lifehub.app#957) får igenkänningens anslutning, för en igenkänning över nätet som ansluter igen själv när strömmen
 *   bryts (appens Soniox). `ansluter-igen` när den försöker, `ansluten` när strömmen är tillbaka, och `tappad` när den gett upp. Medan den
 *   försöker står "Ansluter igen…" i ytan. `tappad` slutar omgången som ett fel med en egen rad om att det man sa inte kom fram: utan inspelare
 *   läget `fel` med "Spela in igen", med inspelare `textFel` som vid `onFel`, eftersom ljudet då spelas in ändå. Anropa den före `onFel`, som
 *   igenkänningen gärna anropar också: ett andra fel i samma omgång ändrar ingenting. Valfri: webbläsarens igenkänning har ingen anslutning att visa.
 *   `onSlut` (0.244.0, cllp/lifehub.app#896) anropas när igenkänningen själv hör att personen pratat klart (Sonioxs `endpoint`). I ett
 *   röstsamtal går det sagda då vidare direkt, i stället för efter `ROST_TYSTNAD_MS` tystnad. Valfri: utan den väntar fältet på tystnaden som förut.
 *   `onFel` (0.99.0) får en kod när igenkänningen inte går att starta eller faller med ett riktigt fel, så att fältet kan säga det.
 *   `onLjud` (0.115.0, cllp/lifehub.app#345) får webbläsarens egna ljudhändelser: `ljud` (`onsoundstart`), `tal` (`onspeechstart`) och
 *   `tystnad` (`onspeechend`). Valfri: en egen igenkänning från appen som inte känner till den får bara `onText`, och prickarna drivs då av texten ensam.
 *   `sammanhang` (0.213.0, cllp/lifehub.app#253) ger de fält den som startade vill ha med i felrapporten `igenkanning` (omgången, förra omgången och
 *   liknande). Den läses när felet rapporteras, och ett kast i den fäller aldrig rapporten. Se `meld` i `webblasarensIgenkanning`.
 * @property {(lage: { baraIgenkanning: boolean }) => boolean} [kanLyssna] (0.218.0) Om igenkänningen lyssnar i omgången som börjar. `baraIgenkanning`
 *   är sant när omgången bara kör igenkänningen (TALK med valen på WebKit) och falskt när en inspelare också har mikrofonen (ett låst mål,
 *   "Spela in i stället", Chrome). `false` gör omgången till en ren inspelning utan textyta, och `starta` anropas inte. Saknas den lyssnar
 *   igenkänningen alltid, som förut. Ett kast räknas som `false` och rapporteras. Händelsen står vid `kanLyssnaI` i `OpsTalk.jsx`.
 * @property {() => void} [forbered] (0.244.0, cllp/lifehub.app#896) Förbereder nästa omgång utan att öppna mikrofonen: laddar det som behövs
 *   och hämtar det som tar tid (Soniox: SDK:n och en nyckel). Anropas när fältet monteras, i trycket innan långtrycket startar omgången, och efter
 *   varje omgång. Ska vara billig att anropa igen och får aldrig kasta: ett kast rapporteras och omgången startar som förut. CP 2026-11-19: "Tar
 *   massa tid för agenten att vakna upp", och mätt samma kväll: stoppet väntade över 3 s på en nyckel och en anslutning som började först vid trycket.
 * @property {() => Promise<string>} stoppa Slutar och ger den slutliga texten, eller tom sträng när den inte går att lita på.
 * @property {() => void} kasta Slutar utan att vänta.
 * @property {() => Igenkanningsdiagnos} [diagnos] (0.114.0, cllp/ops-framework#402) Vad den här omgångens igenkänning gjorde, för felrapporten
 *   när ljud fanns men ingen text. Inget om personen. En app som ger en egen igenkänning utan `diagnos` får `null` i rapporten.
 * @property {() => Igenkanningsslut | null | Promise<Igenkanningsslut | null>} [slapp] (0.107.0) Avslutar förra omgångens igenkännare
 *   helt: `abort()` om den inte redan sagt `end`, och väntar på `end`, högst `IGENKANNING_SLAPP_MS`. ⛔ ETT LÖFTE BARA NÄR DET FINNS
 *   NÅGOT ATT VÄNTA PÅ: annars svaret direkt (`null` när ingen igenkännare funnits), så att mikrofonen öppnas i samma tryck som förut.
 *   `useTalk` väntar på den innan nästa omgång öppnar mikrofonen. En app som ger en egen igenkänning utan `slapp` får ingen väntan.
 */

/**
 * Igenkänningens anslutning (0.308.0, cllp/lifehub.app#957), som `onAnslutning` får den. Se `Igenkanning`.
 * @typedef {"ansluter-igen" | "ansluten" | "tappad"} Igenkanningsanslutning
 */

/**
 * Vad omgångens igenkänning gjorde (0.114.0, cllp/ops-framework#402). Nollas av varje `starta`.
 * @typedef {object} Igenkanningsdiagnos
 * @property {boolean} startade `start()` anropades i omgången utan att kasta.
 * @property {boolean} startHandelse Webbläsaren sade `start`: den lyssnar på riktigt. En igenkänning som startade men aldrig sade det är
 *   typiskt en som mikrofonen nekats eller som webbläsaren tyst inte körde.
 * @property {string | null} felkod Den senaste felkoden, också de tysta (`no-speech`) och `aborted`, eller namnet på ett kast vid
 *   `start()` (till exempel `InvalidStateError`). `null` när inget fel kom.
 * @property {string | null} [avbrot] (0.213.0, cllp/lifehub.app#253) Vem som avslutade igenkännaren när felet kom: `webblasaren` när ingen
 *   `stop()` eller `abort()` begärts av ramverket, annars `egen:` och vägen (`egen:stopp`, `egen:omstartsslinga`). `null` när inget fel kom.
 * @property {string} logg (0.155.0, cllp/lifehub.app#253) Omgångens händelser i den ordning de kom, med millisekunder sedan `start()` anropades:
 *   `anrop:0.start:40.audiostart:55.soundstart:410.result:812x5.speechend:3000.end:3012`. Bara namn, felkoder och tider (`talklogg.js`).
 *   Tom sträng när inget noterats.
 */

/**
 * Hur förra omgångens igenkännare slutade (0.107.0), för diagnosen.
 * @typedef {object} Igenkanningsslut
 * @property {boolean} hann `end` kom: före anropet, eller inom `IGENKANNING_SLAPP_MS`.
 * @property {number} ms Från att `stop()` eller `abort()` begärdes till `end`, eller till att taket gick ut. 0 när den slutade av
 *   sig själv utan att något begärts.
 */

/** Så länge `stoppa` väntar på att webbläsaren lämnar sitt sista resultat. */
export const IGENKANNING_VANTA_MS = 1500;

/**
 * Så länge en ny omgång väntar på att förra omgångens igenkännare säger `end` efter `abort()` (0.107.0, lifehub.app#253). Ett tak, så
 * att ett `end` som aldrig kommer inte låser fältet: då startar omgången ändå, och diagnosen säger `hann: false`.
 */
export const IGENKANNING_SLAPP_MS = 1000;

/**
 * Fel som bara betyder tystnad. Igenkänningen fortsätter, och texten är fortfarande hel.
 *
 * ⛔ "aborted" STÅR INTE HÄR (granskningen av PR 358, MÅSTE 2). Ett samtal på iOS eller ett annat ljudpass avbryter mitt i
 * en mening, och texten är då avhuggen. Vår egen avbrytning (`kasta`) syns aldrig här: dess hanterare är bortkopplade.
 */
const TYSTA_FEL = ["no-speech"];

/**
 * ⛔ SÄGER ATT TEXTEN UTEBLIR (0.99.0). CP 2026-10-13 22:15, iPhone/Safari: "Det är som att andra gången jag försöker spela in så
 * funkar det inte." En igenkänning som inte gick att starta andra gången sväljdes: texten blev tom, platstexten "Prata, så syns
 * texten här" stod kvar för evigt, och inspelningen pågick utan att något visade att orden inte hördes. Nu står detta i fältet.
 * Ljudet spelas in och sparas ändå, så meningen är sann.
 */
export const TALK_TEXTFEL = ORD_TALK.textFel.sv;
/**
 * (0.308.0, cllp/lifehub.app#957) Felet när igenkänningens anslutning gav upp (`onAnslutning("tappad")`) i en omgång utan inspelare. Det finns
 * inget ljud att falla tillbaka på, så läget `fel` säger det och ger "Spela in igen" (`kanSpelaInIgen`), inte "Spela in i stället": det som
 * saknades var nätet, inte igenkänningen.
 */
export const TALK_ANSLUTNING_TAPPAD = ORD_TALK.felAnslutning.sv;

/** Så många SNABBA omstarter i rad innan igenkänningen räknas som trasig (#253). En snabb omstart är en igenkännare som levt kortare än {@link OMSTART_SNABB_MS}: en som tar slut direkt efter start loopar annars. */
const MAX_SNABBA_OMSTARTER = 3;
/** En omstart räknas som snabb när igenkännaren levde kortare än så (#253). */
export const OMSTART_SNABB_MS = 1000;
/** Pausen innan igenkänningen startas om (#253), så att WebKit hinner släppa mikrofonen mellan omgångarna. */
export const OMSTART_PAUS_MS = 300;

/**
 * Språkkoden igenkänningen vill ha, ur appens språk ("sv" ger "sv-SE").
 * @param {string} sprak
 */
export function igenkanningensSprak(sprak) {
  const s = String(sprak || "").toLowerCase();
  if (s.startsWith("en")) return "en-US";
  return "sv-SE";
}

/**
 * Är webbläsaren WebKit (Safari på macOS, och ALLA webbläsare på iOS, som alla kör WebKit)? (#253)
 *
 * ⛔ WEBKIT KÖR INTE TALIGENKÄNNINGEN SAMTIDIGT SOM INSPELNINGEN. CP:s iPad föll med "aborted" i andra omgången
 * (produktionens felkanal, Safari 26.6.1): hypotesen är att WebKit bara ger mikrofonen till en sak i taget, så
 * `SpeechRecognition` och `MediaRecorder` slåss om den. På WebKit körs därför bara inspelningen, och texten tolkas på
 * servern som förut. Chrome, som klarar båda, behåller den levande texten.
 *
 * ⛔ FORM, INTE VERSION: "AppleWebKit" utan "Chrome", "Chromium" eller "Edg". Chrome på iOS (CriOS) och Edge (EdgiOS) är också
 * WebKit under skalet och fångas av att de saknar dem; Chrome på andra plattformar har dem. `jsdom` bär också "AppleWebKit" men
 * är ingen riktig webbläsare, så proven kör igenkänningen som förut (det är bara den riktiga Safari som ska stängas av).
 *
 * @param {string} [ua] User agent-strängen, förvalt `navigator.userAgent`. Tom sträng är inte WebKit.
 */
export function arWebKit(ua = typeof navigator !== "undefined" ? navigator.userAgent : "") {
  const s = String(ua || "");
  if (!/AppleWebKit/.test(s)) return false;
  return !/\b(Chrome|Chromium|Edg|jsdom|HeadlessChrome)\b/.test(s);
}

/**
 * Miljön TALK:s felrapport `ingen-text` bär (0.114.0, cllp/ops-framework#402): körs sidan från hemskärmen (`display-mode: standalone`,
 * eller `navigator.standalone` på iOS), och vilken webbläsare det är. ⛔ Inget om personen. `matchMedia` och `navigator` kan saknas
 * eller kasta (en rapport får aldrig själv fälla fältet), och då är svaret `null`, aldrig ett gissat `false`: `null` säger "ej mätt".
 *
 * @param {{ matchMedia?: (q: string) => { matches: boolean }, navigator?: { standalone?: boolean, userAgent?: string } }} [miljo] Bara för prov.
 * @returns {{ standalone: boolean | null, userAgent: string | null }}
 */
export function talkMiljo(miljo = {}) {
  const g = /** @type {any} */ (typeof globalThis !== "undefined" ? globalThis : {});
  const nav = miljo.navigator ?? g.navigator;
  const mm = miljo.matchMedia ?? (typeof g.matchMedia === "function" ? g.matchMedia.bind(g) : undefined);
  /** @type {boolean | null} */
  let standalone = null;
  try {
    if (typeof mm === "function") standalone = Boolean(mm("(display-mode: standalone)")?.matches);
    if (nav && nav.standalone === true) standalone = true;
    else if (standalone === null && nav && typeof nav.standalone === "boolean") standalone = nav.standalone;
  } catch {
    standalone = null;
  }
  return { standalone, userAgent: nav && typeof nav.userAgent === "string" ? nav.userAgent : null };
}

/**
 * Webbläsarens taligenkänning, eller `null` när den saknas.
 *
 * ⛔ STARTAR OM SIG SJÄLV. Chrome avslutar en igenkänning efter en stunds tystnad även med `continuous`, och utan omstart hade
 * texten slutat växa mitt i en mening. Den text som redan är slutlig sparas mellan omstarterna.
 *
 * ⛔ VARJE FÖRSÖK HAR SITT NUMMER (granskningen av PR 358, MÅSTE 1). En avbruten igenkännare kan leverera `onend` eller
 * `onresult` efter att nästa försök startat, och utan numret skrev den in i det nya försökets text eller startade en andra
 * igenkännare som aldrig stoppades. Varje hanterare gör ingenting när försöket den hör till inte längre är det pågående.
 *
 * ⛔ HELLRE INGEN TEXT ÄN EN HALV (MÅSTE 2). Ger webbläsaren aldrig sitt sista besked inom väntetiden, faller igenkänningen
 * med ett riktigt fel, eller avbryts den utifrån (`aborted`), blir texten tom, och appen får ljudet som förut.
 *
 * ⛔ ÄNDRAT 0.103.0: PRELIMINÄR TEXT VID ETT STOPP SOM PERSONEN BAD OM ÄR TEXTEN. MÅSTE 2 räknade förut också den här texten som
 * halv, och då kastades den. CP 2026-10-14 såg "Skriver ut det inspelade…" under chattens skrivfält fast appen slagit på
 * igenkänningen. ⛔ HYPOTES, INTE MÄTT PÅ EN IPHONE: Safari på iOS markerar ofta inget resultat som slutligt i `continuous`-läge, så
 * allt som hördes stod som preliminärt när `onend` kom efter `stop()`, och hela texten blev tom varje gång. Webbläsaren har då
 * sagt sitt sista ord (`onend` kom inom väntetiden, inget fel), och det preliminära är dess bästa bud på det som sades fram till
 * stoppet: samma bud som redan räknas som hel text när Chrome tar en paus mitt i (`onend` medan den lyssnar, nedan). Det som
 * fortfarande gör texten ogiltig är det som verkligen hugger av den: ett fel, ett avbrott och en väntetid som tar slut.
 *
 * ⛔ (0.114.0, cllp/ops-framework#402) `tillatWebKit: true` ger igenkänningen också på WebKit. Förvalet är fortfarande `null` där (se `arWebKit`),
 * eftersom igenkänningen och inspelaren slogs om mikrofonen. `useTalk` ber om den bara när inspelaren inte körs alls: TALK med valen
 * (`onAgent`) på WebKit kör BARA igenkänningen, och då finns inget att slåss med.
 *
 * @param {{ SpeechRecognition?: any, setTimeout?: typeof setTimeout, nu?: () => number, userAgent?: string, tillatWebKit?: boolean }} [miljo]
 * @returns {Igenkanning | null}
 */
export function webblasarensIgenkanning(miljo = {}) {
  const g = /** @type {any} */ (typeof globalThis !== "undefined" ? globalThis : {});
  const SR = miljo.SpeechRecognition || g.SpeechRecognition || g.webkitSpeechRecognition;
  if (typeof SR !== "function") return null;
  // ⛔ WEBKIT: ingen taligenkänning, bara inspelning och serverns utskrift (#253). En inskjuten SR (proven) går förbi.
  if (!miljo.SpeechRecognition && !miljo.tillatWebKit && arWebKit(miljo.userAgent)) return null;
  const vanta = miljo.setTimeout || setTimeout;
  const nu = miljo.nu || Date.now;
  /** @type {any} */
  let r = null;
  let forsok = 0;
  let aktiv = false;
  let trasig = false;
  let slutlig = "";
  let pagaende = "";
  // ⛔ #253: när det pågående försöket startade, och hur många snabba omstarter i rad som skett.
  let forsokStart = 0;
  let snabbaOmstarter = 0;
  // ⛔ #253 (granskningen, BÖR 1): sant under omstartspausen, då ingen igenkännare lyssnar och `stop()` aldrig ger `end`.
  let vantarPaOmstart = false;
  /** @type {(() => void) | null} */
  let narSlut = null;
  // ⛔ (0.114.0, cllp/ops-framework#402) DIAGNOSEN FÖR FELRAPPORTEN när ljud fanns men ingen text. Nollas av varje `starta`. Ingen text
  // från personen: bara om igenkänningen startade, om webbläsaren sade `start`, och den senaste felkoden.
  let startadeOmgang = false;
  let startHandelse = false;
  /** @type {string | null} */
  let senasteFelkod = null;
  /**
   * ⛔ (0.213.0, cllp/lifehub.app#253) VEM SOM AVSLUTADE IGENKÄNNAREN NÄR FELET KOM, och fälten den som startade vill ha med i rapporten.
   * CP:s iPhone 2026-11-10 09.10 gav raden "Taligenkänningen föll: aborted, kod=aborted" och inget mer: varken omgången, om igenkänningen
   * startade, eller om det var vår egen `abort()`. `aborted` säger på WebKit två olika saker (se `meld`), och utan `avbrot` gick de inte att skilja.
   * @type {string | null}
   */
  let senasteAvbrot = null;
  /** @type {(() => Record<string, unknown>) | null} */
  let sammanhangFn = null;
  // ⛔ (0.155.0, cllp/lifehub.app#253) OMGÅNGENS HÄNDELSELOGG: i vilken ordning och när webbläsaren sade `start`, `audiostart`, `soundstart`, `speechstart`,
  // `result`, `nomatch`, `error` och `end`. Nollas av varje `starta`. Bara namn, felkoder och tider, aldrig text.
  let logg = skapaOmgangslogg({ nu });
  /**
   * ⛔ DEN SENAST SKAPADE IGENKÄNNAREN OCH OM DEN SAGT `end` (0.107.0, lifehub.app#253). `slapp` väntar på den innan nästa omgång.
   * `begard` är när `stop()` eller `abort()` begärdes, `slutVid` när `end` kom. `vag` (0.213.0) är vilken av ramverkets vägar som begärde det.
   * @type {{ rec: any, slut: Promise<void>, sett: boolean, begard: number, vag: string, slutVid: number, markera: () => void } | null}
   */
  let senaste = null;
  /**
   * Noterar att ett slut begärts av den senaste igenkännaren, en gång, och av vilken väg (0.213.0).
   * @param {any} rec @param {"stopp" | "stoppa-tidsgrans" | "kasta" | "starta" | "slapp"} vag
   */
  const begar = (rec, vag) => {
    if (senaste && senaste.rec === rec && !senaste.begard) {
      senaste.begard = nu();
      senaste.vag = vag;
    }
  };
  /**
   * Vem som avslutade `rec`: ramverket (`egen:` och vägen) eller webbläsaren, när ramverket inte begärt något. @param {any} rec
   * @returns {string}
   */
  const vemAvbrot = (rec) => (senaste && senaste.rec === rec && senaste.begard ? `egen:${senaste.vag}` : "webblasaren");
  const hel = () => `${slutlig} ${pagaende}`.replace(/\s+/g, " ").trim();
  /** @param {unknown} fel */
  const felkod = (fel) => {
    // (0.114.0) Också ett kast som inte är en `Error` i den här världen (en `DOMException` ur en annan): namnet är det diagnosen behöver.
    const namn = /** @type {any} */ (fel)?.name;
    return typeof namn === "string" && namn ? namn : "okant-fel";
  };
  /*
   * ⛔ ETT FEL SOM INGEN SER ÄR ETT TYST NEDSLÄPP (regel 5). Koden går till fältet (`onFel`) och till felrapporten. En
   * hanterare som i sin tur kastar får inte ta ned igenkänningen, och inte heller sluta rapporteras.
   *
   * ⛔ RAPPORTEN BÄR HELA LÄGET (0.213.0, cllp/lifehub.app#253). Förut bar den bara `kod`. Två saker gjorde raden från CP:s iPhone omätbar:
   * - Den sade inte vem som avbröt. På WebKit kommer `aborted` från vår egen `abort()` OCH från webbläsaren: mätt i WebKits källkod
   *   (`WebSpeechRecognizerTask.mm`, `speechRecognitionTask:didFinishSuccessfully:`) blir VARJE misslyckad uppgift i Apples taligenkänning
   *   `aborted`, och en ny igenkänning på sidan ger den förra `aborted` ("Another request is started", `SpeechRecognitionServer.cpp`).
   *   `avbrot` säger därför `webblasaren` när ramverket inte begärt något stopp av just den igenkännaren, annars `egen:` och vägen.
   * - Omgången och förra omgången fanns bara i `ingen-text`, som `useTalk` skickade direkt efter den här. Felmottagaren hålls medan den här
   *   skrivs (`rapporteraFel`, "EN MOTTAGARE SOM RAPPORTERAR SINA EGNA FEL"), så den andra gick bara till konsolen. Nu bär den här raden
   *   fälten (`sammanhang`), och `useTalk` skickar ingen andra.
   * ⛔ Ingen text från personen: loggen har bara händelsenamn, koder och tider.
   */
  /** @param {((kod: string) => void) | undefined} onFel @param {string} kod @param {string} avbrot */
  const meld = (onFel, kod, avbrot) => {
    senasteFelkod = kod;
    senasteAvbrot = avbrot;
    // Igenkänningens egna fält först: appens mottagare tar ett begränsat antal i den ordning de står, och loggen är det som ska mätas.
    /** @type {Record<string, unknown>} */
    const ut = {
      yta: "talk",
      steg: "igenkanning",
      kod,
      avbrot,
      igenkanningStartade: startadeOmgang,
      igenkanningStartHandelse: startHandelse,
      msSedanStart: startadeOmgang ? Math.max(0, nu() - forsokStart) : null,
      loggIgk: logg.text(),
    };
    try {
      const extra = sammanhangFn?.();
      if (extra && typeof extra === "object") for (const [k, v] of Object.entries(extra)) if (!(k in ut)) ut[k] = v;
    } catch {
      // Ett kast i den som startade får inte fälla rapporten om igenkänningen. Det syns som ett namn i appens `utelamnadeNycklar`.
      ut.sammanhangFoll = true;
    }
    rapporteraFel(new Error(`Taligenkänningen föll: ${kod}`), ut);
    try {
      onFel?.(kod);
    } catch (fel) {
      rapporteraFel(fel, { yta: "talk", steg: "igenkanning-onFel" });
    }
  };
  /** Stänger en igenkännare vi är klara med. `abort` är idempotent i webbläsarna, och ett fel här ska inte stoppa något. */
  const stang = (/** @type {any} */ gammal, /** @type {"stoppa-tidsgrans" | "starta" | "slapp"} */ vag) => {
    begar(gammal, vag);
    try {
      gammal?.abort();
    } catch {
      // Redan stängd.
    }
  };

  /** @param {number} mitt @param {string} sprak @param {(text: string) => void} onText @param {((kod: string) => void) | undefined} onFel @param {((typ: "ljud" | "tal" | "tystnad") => void) | undefined} onLjud */
  const ny = (mitt, sprak, onText, onFel, onLjud) => {
    const rec = new SR();
    rec.lang = sprak;
    rec.continuous = true;
    rec.interimResults = true;
    /** @type {() => void} */
    let lossa = () => {};
    const post = { rec, slut: new Promise((l) => { lossa = () => l(undefined); }), sett: false, begard: 0, vag: "", slutVid: 0, markera: () => {} };
    post.markera = () => {
      if (post.sett) return;
      post.sett = true;
      post.slutVid = nu();
      lossa();
    };
    senaste = post;
    const galler = () => mitt === forsok && rec === r;
    rec.onresult = (/** @type {any} */ e) => {
      if (!galler()) {
        logg.notera("gammal-result");
        return;
      }
      logg.notera("result");
      let nyaSlutliga = "";
      let delvis = "";
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const res = e.results[i];
        const t = res[0]?.transcript ?? "";
        if (res.isFinal) nyaSlutliga += `${t} `;
        else delvis += t;
      }
      if (nyaSlutliga) logg.notera("slutlig");
      if (nyaSlutliga) slutlig = `${slutlig} ${nyaSlutliga}`.trim();
      pagaende = delvis;
      onText(hel());
    };
    rec.onstart = () => {
      if (galler()) {
        startHandelse = true;
        logg.notera("start");
      } else logg.notera("gammal-start");
    };
    // ⛔ (0.155.0) DE HÄNDELSER SOM BARA LOGGAS lyssnas på med `addEventListener`, inte med `on…`-egenskaper: `onsoundstart` och de andra sätts av
    // `onLjud` nedan bara när någon lyssnar (en omgång som också har en inspelare ska vara som förut), och en loggare får inte ändra vilka
    // hanterare som finns. En igenkänning utan `addEventListener` (en egen från appen, ett prov) loggar då bara det som `on…` ovan ger.
    if (typeof rec.addEventListener === "function") {
      for (const handelse of ["audiostart", "soundstart", "speechstart", "speechend", "soundend", "audioend", "nomatch"]) {
        rec.addEventListener(handelse, () => logg.notera(galler() ? handelse : `gammal-${handelse}`));
      }
    }
    // ⛔ LJUDHÄNDELSERNA KOPPLAS BARA OM NÅGON LYSSNAR (0.115.0, cllp/lifehub.app#345). De är det som driver prickarna när bara igenkänningen
    // kör. Utan `onLjud` sätts ingen hanterare alls, så att en omgång som också har en inspelare är exakt som förut. En hanterare som kastar
    // får aldrig ta ned igenkänningen: felet går till felrapporten.
    if (typeof onLjud === "function") {
      for (const [handelse, typ] of /** @type {const} */ ([["onsoundstart", "ljud"], ["onspeechstart", "tal"], ["onspeechend", "tystnad"]])) {
        rec[handelse] = () => {
          if (!galler()) return;
          try {
            onLjud(typ);
          } catch (fel) {
            rapporteraFel(fel, { yta: "talk", steg: "igenkanning-onLjud" });
          }
        };
      }
    }
    rec.onerror = (/** @type {any} */ e) => {
      logg.notera(galler() ? "error" : "gammal-error", e?.error);
      if (!galler()) return;
      if (TYSTA_FEL.includes(e?.error)) {
        // ⛔ Också tystnaden noteras (0.114.0): `no-speech` är texten som uteblev, och det är den man söker efter i diagnosen.
        senasteFelkod = String(e.error);
        return;
      }
      trasig = true;
      meld(onFel, String(e?.error || "okant-fel"), vemAvbrot(rec));
    };
    rec.onend = () => {
      // ⛔ Slutet noteras före försöksnumret: också en igenkännare som inte längre gäller har släppt mikrofonen när den säger `end`.
      post.markera();
      logg.notera(galler() ? "end" : "gammal-end");
      if (!galler()) return;
      if (aktiv && !trasig) {
        // Mitt i: webbläsaren tog en paus. Det pågående hör till texten, och lyssnandet fortsätter.
        if (pagaende) {
          slutlig = `${slutlig} ${pagaende}`.trim();
          pagaende = "";
        }
        // ⛔ #253: en omstart är snabb när igenkännaren levde kortare än OMSTART_SNABB_MS. Den fjärde snabba i rad (efter tre omstarter) är en loop, och
        // då blir det ett fel i fältet med koden "omstartsslinga" i stället för en tyst död. En omgång som levde länge nollar
        // räknaren, så en lång inspelning med en paus då och då aldrig slår i taket.
        const levde = nu() - forsokStart;
        snabbaOmstarter = levde < OMSTART_SNABB_MS ? snabbaOmstarter + 1 : 0;
        if (snabbaOmstarter > MAX_SNABBA_OMSTARTER) {
          trasig = true;
          meld(onFel, "omstartsslinga", "egen:omstartsslinga");
        } else {
          // ⛔ #253: en kort paus innan omstarten, så att WebKit hinner släppa mikrofonen mellan omgångarna. Pausen körs på
          // den inskjutbara `vanta`, så proven styr den. Hinner läget ändras under pausen (stopp, kast, fel) startas inget.
          vantarPaOmstart = true;
          vanta(() => {
            vantarPaOmstart = false;
            if (mitt !== forsok || !aktiv || trasig) return;
            try {
              forsokStart = nu();
              logg.notera("omstart");
              r = ny(mitt, sprak, onText, onFel, onLjud);
              r.start();
            } catch (fel) {
              // En igenkännare som aldrig startade säger aldrig `end`, och håller ingenting.
              senaste?.markera();
              trasig = true;
              meld(onFel, felkod(fel), "webblasaren");
              narSlut?.();
              narSlut = null;
            }
          }, OMSTART_PAUS_MS);
          return;
        }
      }
      // ⛔ Vid stopp: det preliminära hör till texten (0.103.0, se filhuvudet ovanför `webblasarensIgenkanning`). Förut gjorde ett
      // ord som aldrig blev slutligt hela texten ogiltig, och på iOS blev det inget ord som var slutligt.
      if (pagaende) {
        slutlig = `${slutlig} ${pagaende}`.trim();
        pagaende = "";
      }
      narSlut?.();
      narSlut = null;
    };
    return rec;
  };

  return {
    /** @param {{ sprak: string, onText: (text: string) => void, onFel?: (kod: string) => void, onLjud?: (typ: "ljud" | "tal" | "tystnad") => void, sammanhang?: () => Record<string, unknown> }} val */
    starta({ sprak, onText, onFel, onLjud, sammanhang }) {
      forsok += 1;
      startadeOmgang = false;
      startHandelse = false;
      senasteFelkod = null;
      senasteAvbrot = null;
      sammanhangFn = typeof sammanhang === "function" ? sammanhang : null;
      logg = skapaOmgangslogg({ nu });
      // ⛔ DEN FÖRRA OMGÅNGENS IGENKÄNNARE STÄNGS INNAN EN NY STARTAS (0.99.0). Safari, och iOS i synnerhet, tillåter bara EN
      // aktiv igenkänning, och `start()` på en andra kastar InvalidStateError. En igenkännare som `stoppa()` gett upp på (väntetiden
      // gick ut utan att webbläsaren sade `end`) levde kvar, och nästa omgång föll tyst: texten blev tom och inget förklarade varför.
      // Numret räknades redan upp, så den gamlas hanterare gör ingenting när den till slut säger sitt.
      stang(r, "starta");
      r = null;
      aktiv = true;
      trasig = false;
      slutlig = "";
      pagaende = "";
      snabbaOmstarter = 0;
      vantarPaOmstart = false;
      narSlut = null;
      try {
        r = ny(forsok, sprak, onText, onFel, onLjud);
        logg.notera("anrop");
        r.start();
        startadeOmgang = true;
        forsokStart = nu();
      } catch (fel) {
        senaste?.markera();
        trasig = true;
        aktiv = false;
        meld(onFel, felkod(fel), "webblasaren");
      }
    },
    stoppa() {
      if (!r || !aktiv) return Promise.resolve("");
      aktiv = false;
      // ⛔ STOPP UNDER OMSTARTSPAUSEN (BÖR 1): den förra igenkännaren har redan sagt `end` och texten är hel. Att vänta på ett
      // `end` som aldrig kommer gav förr en tom text efter väntetiden.
      if (vantarPaOmstart) {
        vantarPaOmstart = false;
        return Promise.resolve(trasig ? "" : hel());
      }
      const mitt = forsok;
      return new Promise((klar) => {
        let gjort = false;
        /** @param {boolean} iTid */
        const sluta = (iTid) => {
          if (gjort) return;
          gjort = true;
          if (!iTid) logg.notera("vantan-slut");
          const galldeNar = mitt === forsok;
          // ⛔ TIDEN TOG SLUT: webbläsaren gav aldrig sitt sista besked, och texten kan sakna slutet. Igenkännaren stängs då här,
          // annars lever den kvar och blockerar nästa omgång (se `starta`).
          // ⛔ (0.213.0, cllp/lifehub.app#253) FÖRSÖKET RÄKNAS UPP FÖRE `abort()`, som i `kasta`. Förut gällde igenkännaren fortfarande när vår
          // egen `abort()` gav sitt `aborted` (WebKit ger det efter `end` när Apples uppgift avbryts), och då rapporterades vårt eget stopp som
          // "Taligenkänningen föll". Texten är redan avgjord här (tom), och loggen har `vantan-slut`.
          if (!iTid && galldeNar) {
            forsok += 1;
            const gammal = r;
            r = null;
            stang(gammal, "stoppa-tidsgrans");
          }
          klar(!iTid || trasig || !galldeNar ? "" : hel());
        };
        narSlut = () => sluta(true);
        vanta(() => sluta(false), IGENKANNING_VANTA_MS);
        logg.notera("stopp");
        begar(r, "stopp");
        try {
          r.stop();
        } catch {
          trasig = true;
          sluta(true);
        }
      });
    },
    kasta() {
      forsok += 1;
      aktiv = false;
      narSlut = null;
      const gammal = r;
      r = null;
      logg.notera("kasta");
      begar(gammal, "kasta");
      try {
        gammal?.abort();
      } catch {
        // Redan stängd.
      }
    },
    /** (0.114.0) Vad omgångens igenkänning gjorde. Läses efter `stoppa`, för felrapporten `ingen-text`. */
    diagnos() {
      return { startade: startadeOmgang, startHandelse, felkod: senasteFelkod, avbrot: senasteAvbrot, logg: logg.text() };
    },
    /*
     * ⛔ FÖRRA OMGÅNGEN ÄR HELT AVSLUTAD INNAN NÄSTA BÖRJAR (0.107.0, lifehub.app#253). CP 2026-10-15 på iPhone: "Det är som att
     * mikrofonen låser sig." Efter agentens svar gav nästa omgång varken ljud eller text. `kasta` och ett `stoppa` vars väntetid gått
     * ut anropar `abort()` men väntar inte på `end`, och nästa omgång öppnade mikrofonen direkt. ⛔ HYPOTES, INTE MÄTT PÅ EN IPHONE:
     * att WebKit på iOS håller telefonens ljudpass tills igenkännaren sagt `end`. Den här väntan tar bort den möjligheten, och
     * `hann` och `ms` i diagnosen säger om den behövdes.
     */
    slapp() {
      const p = senaste;
      if (!p) return null;
      if (p.sett) return { hann: true, ms: p.begard ? Math.max(0, p.slutVid - p.begard) : 0 };
      forsok += 1;
      aktiv = false;
      narSlut = null;
      if (r === p.rec) r = null;
      stang(p.rec, "slapp");
      return new Promise((klar) => {
        let gjort = false;
        /** @param {boolean} hann */
        const sluta = (hann) => {
          if (gjort) return;
          gjort = true;
          klar({ hann, ms: Math.max(0, (hann ? p.slutVid : nu()) - p.begard) });
        };
        p.slut.then(() => sluta(true));
        vanta(() => sluta(false), IGENKANNING_SLAPP_MS);
      });
    },
  };
}
