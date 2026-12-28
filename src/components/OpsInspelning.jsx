import { useEffect, useId, useRef, useState } from "react";
import { AVBRYT_FRAGA_SEKUNDER, TALK_SKICKAR_TEXT, ORD_TALK, agentensForval, kontrolleraAgenter, kanBeOmMikrofon, kanSpelaInIgen, talkOrd, talkTextPa, talkUnderlag } from "../lib/talk.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { formateraTid } from "../lib/ljudspelare.js";
import { rapporteraFel } from "../lib/felrapport.js";
import { AgentIkon, AnteckningIkon, ArendePlusIkon, BockIkon, ChevronNedIkon, HandelsePlusIkon, KopieraIkon, KryssIkon, KugghjulIkon, HogtalareAvIkon, HogtalareIkon, LjudvagIkon, KlockaIkon, MeddelandeIkon, MikrofonIkon, StoppIkon, TradIkon } from "./icons.jsx";
import { OpsTooltip } from "./OpsTooltip.jsx";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { useKopiera } from "./useKopiera.js";
import { talkBekraftelse } from "../lib/talkrost.js";
import { OpsSpinner } from "./OpsSpinner.jsx";
import { TalkPrickar } from "./TalkPrickar.jsx";

/*
 * ══ ⛔ EN EGEN FIL, SÅ ATT YTAN LADDAS FÖRST VID TRYCKET (cllp/ops-framework#677) ═════════════════════════════════════════════
 *
 * Inspelningsytan stod i `OpsTalk.jsx` tillsammans med kroken `useTalk`, och skalet importerar kroken. Då låg ytan, med bekräftelsen ur
 * `talkrost.js`, i varje apps startfil, fast den ritas först när någon tryckt på mikrofonen. Ramverket 0.281.0 gjorde lifehub.apps
 * startbunt 856 byte större på det sättet (mätt i lifehub.app PR 1057). Nu hämtar `OpsTalk` ytan med `import()` genom
 * `OpsTalkRostdel.jsx`, och den här filen importeras statiskt bara av den och av den som själv importerar `OpsInspelning`.
 */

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
  // (0.308.0, cllp/lifehub.app#957) En kort rad under texten, inte en ruta: texten man sagt står kvar ovanför.
  anslutning: "m-0 flex items-center gap-2 text-etikett text-ink-secondary",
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
  { nyckel: "paminnelse", ord: "valPaminnelse" },
  { nyckel: "arende", ord: "valArende" },
  { nyckel: "anteckning", ord: "valAnteckning" },
  { nyckel: "agent", ord: "valAgent" },
]);

/*
 * Namnet Klar läses upp med i TALK (0.103.0) är `ORD_TALK.klarNamn` (0.104.0). ⛔ INTE ETT FÖRVAL I PARAMETERLISTAN: `check-sprak`
 * räknar svenska förval i parametrarna. Sedan 0.104.0 följer namnet språket, liksom ordet på knappen: ett uppläst namn som inte
 * innehåller det synliga ordet går inte att säga åt en röststyrning, och det gäller på båda språken.
 */

const INSPELNING_PROPS = ["lage", "fel", "niva", "sekunder", "tak", "framsteg", "kanIgen", "text", "textFel", "ansluterIgen", "medText", "skickarText", "kvitto", "onAngra", "onKlar", "onAvbryt", "onIgen", "onStart", "onTillatMikrofon", "onInstallningar", "marke", "mal", "valt", "onValj", "vidare", "onAgent", "agenter", "agentForval", "onAnteckning", "samtalet", "textVantar", "utskriftFel", "onSkrivUt", "kanSpelaIStallet", "onSpelaIStallet", "onLank", "klarEtikett", "vy", "rost", "onSamtal"];

/**
 * ⛔ AGENT SOM DELAD KNAPP (cllp/lifehub.app#1445): ett tryck på namnet skickar till förvalet, chevronen bredvid är en egen tryckyta i samma knapp som öppnar listan.
 * Ingen linje mellan dem (CP vill inte ha avdelande streck): knappen är en enda yta och de två trycken skiljs av var man trycker. Fokusringen ritas inåt, så att den
 * inte klipps av knappens runda kant.
 */
const VAL_DELAD = "flex min-h-12 min-w-0 items-stretch overflow-hidden rounded-full bg-hover text-etikett font-medium text-ink";
const VAL_DELAD_TRYCK = "inline-flex min-h-12 cursor-pointer items-center justify-center hover:bg-line focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent aria-disabled:cursor-default aria-disabled:opacity-60";

/**
 * ⛔ VALET "FORTSÄTT MED" ÄR DET FÖRVALDA (0.226.0, cllp/ops-framework#592): hela raden och accentfärgen, så att det syns som det man
 * vanligen trycker. Samma höjd och form som de andra valen, så att rutnätet inte hoppar.
 */
const VAL_SAMTALET = "col-span-2 inline-flex min-h-12 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-3 text-etikett font-medium text-accent-contrast hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-disabled:cursor-default aria-disabled:opacity-60";
/** Något annat: en liten textknapp på samtalsraden, med en tryckyta på 44 px. */
const NAGOT_ANNAT = "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-3 text-etikett font-medium text-accent hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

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
 * @param {boolean} [props.ansluterIgen] (0.308.0, cllp/lifehub.app#957) Igenkänningens anslutning försöker igen (`useTalk().ansluterIgen`). Medan
 *   man pratar står "Ansluter igen…" med en snurra i statusraden, och raden går när strömmen är tillbaka.
 * @param {string} [props.skickarText] (0.97.0) Statusraden medan det sparas. Förval `TALK_SKICKAR_TEXT`.
 * @param {import("./OpsTalk.jsx").TalkKvittoVy | null} [props.kvitto] (0.97.0) Kvittot i läget sparat.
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
 * @param {import("./OpsTalk.jsx").TalkVidare} [props.vidare] (0.103.0, 0.105.0) Mottagarna av valen Meddelande, Händelse och Ärende i läget `hort`. Ett tryck lämnar
 *   underlaget (`talkUnderlag`) till mottagaren och stänger fältet. Kastar mottagaren står felet i fältet och det sagda finns kvar.
 * @param {(agentId?: string) => void} [props.onAgent] (0.105.0) Agent i läget `hort` (`useTalk().agent`). Utan den ritas ingen Agent. (cllp/lifehub.app#1445) Med ett val i listan får den
 *   valets id, och ett tryck på själva knappen anropar den utan id (förvalet).
 * @param {ReadonlyArray<{ id: string, namn: string, ikon?: import("react").ReactNode }>} [props.agenter] (cllp/lifehub.app#1445) Valen för Agent (`useTalk().agenter`). `ikon` (cllp/lifehub.app#1853) ritas före namnet i listan och på knappen. Knappen bär förvalets namn, och med fler än ett val
 *   står en chevron i knappen som öppnar listan. Utan val heter knappen Agent.
 * @param {string} [props.agentForval] (cllp/lifehub.app#1445) `id` för förvalet bland `agenter` (`useTalk().agentForval`). Saknas det är det första valet förval.
 * @param {() => void} [props.onAnteckning] (0.114.0) Anteckning i läget `hort` (`useTalk().anteckning`). Utan den ritas ingen Anteckning.
 * @param {import("./OpsTalk.jsx").TalkSamtalVy} [props.samtalet] (0.226.0, cllp/ops-framework#592) Samtalet (`useTalk().samtalet`). Med `direkt` står raden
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
 * @param {import("./OpsTalk.jsx").TalkRostVy} [props.rost] (lifehub.app#870 skiva 4) Samtalet med röst (`useTalk().rost`). I läget `rost` säger statusraden "Väntar på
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
  const { lage, fel, niva, sekunder, tak, framsteg, kanIgen, text = "", textFel = "", ansluterIgen = false, medText = false, skickarText = TALK_SKICKAR_TEXT, kvitto = null, onAngra, onKlar, onAvbryt, onIgen, onStart, onTillatMikrofon, onInstallningar, marke, mal = [], valt = null, onValj, vidare, onAgent, agenter: agenterProp, agentForval, onAnteckning, samtalet: samtaletProp, textVantar = false, utskriftFel = "", onSkrivUt, kanSpelaIStallet = false, onSpelaIStallet, onLank, klarEtikett: klarEtikettProp, vy, rost, onSamtal } = props;
  if (onSamtal !== undefined && typeof onSamtal !== "function") {
    throw new Error(`OpsInspelning: onSamtal ska vara en funktion, fick ${onSamtal === null ? "null" : typeof onSamtal}. Vågikonen utan mottagare hade inte gjort något.`);
  }
  if (rost !== undefined && (!rost || !["vantar", "laser", "lyssnar"].includes(rost.steg) || typeof rost.onStoppa !== "function" || (rost.onHelaSvaret !== undefined && typeof rost.onHelaSvaret !== "function") || (rost.upplasning !== undefined && typeof rost.upplasning?.onVaxla !== "function"))) {
    throw new Error("OpsInspelning: rost ska vara { steg, onStoppa } ur useTalk().rost. Ett samtal fältet inte kan säga något om eller stoppa hade läst upp utan väg ut.");
  }
  if (vidare !== undefined) {
    const nycklar = ["meddelande", "handelse", "paminnelse", "arende"];
    const felaktiga = vidare && typeof vidare === "object" ? Object.entries(vidare).filter(([k, v]) => !nycklar.includes(k) || typeof v !== "function").map(([k]) => k) : [typeof vidare];
    if (felaktiga.length > 0) {
      throw new Error(`OpsInspelning: vidare ska vara { meddelande?, handelse?, paminnelse?, arende? } med funktioner, fel i: ${felaktiga.join(", ")}. Ett val vars mottagare inte går att anropa hade inte gjort något.`);
    }
  }
  kontrolleraAgenter(agenterProp, agentForval, "OpsInspelning");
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
  // (cllp/lifehub.app#1445) Valen för Agent: knappen bär förvalets namn, och med fler än ett val står en chevron i knappen.
  const agenter = agenterProp && agenterProp.length > 0 ? agenterProp : undefined;
  const agentForvalet = agentensForval(agenter, agentForval);
  const flerAgenter = (agenter?.length ?? 0) > 1;
  /** Chevronens ankare: listan öppnas vid den, och fokus går dit när den stängs. @type {{ current: HTMLButtonElement | null }} */
  const agentChevron = useRef(null);
  /** Var listan öppnades (chevronen, med dess högerkant), eller `null` när den är stängd. */
  const [agentLista, setAgentLista] = useState(/** @type {{ x: number, y: number, rad: Element } | null} */ (null));
  /** Listan var öppen när trycket på chevronen började: ett tryck utanför stänger den före klicket, och klicket ska då stänga och inte öppna igen. */
  const listanVarOppen = useRef(false);
  /** Agenten som valdes i listan och väntar på texten (valet gäller bara den här gången). `undefined`: förvalet. */
  const agentVal = useRef(/** @type {string | undefined} */ (undefined));
  const val = hort ? VALEN.filter((x) => (x.nyckel === "agent" ? typeof onAgent === "function" : x.nyckel === "anteckning" ? typeof onAnteckning === "function" : typeof vidare?.[x.nyckel] === "function")) : [];
  /**
   * Ett tryck på Meddelande, Händelse eller Ärende. ⛔ MOTTAGAREN FÖRST, STÄNGNINGEN SEDAN: kastar mottagaren (ett formulär som inte
   * finns, ett fel i appen) står felet i fältet och det sagda finns kvar. Stängt först hade det sagda försvunnit med felet. Ett löfte som
   * avvisas rapporteras, eftersom fältet då redan är stängt.
   * @param {"meddelande" | "handelse" | "paminnelse" | "arende"} nyckel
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

  /** Utför ett val när texten finns. @param {"meddelande" | "handelse" | "paminnelse" | "arende" | "anteckning" | "agent" | "samtalet"} nyckel */
  const utfor = (nyckel) => {
    if (nyckel === "samtalet") samtalet?.onValj();
    else if (nyckel === "agent") {
      const id = agentVal.current;
      agentVal.current = undefined;
      // Utan val i listan anropas den som förut, utan argument.
      if (id === undefined) onAgent?.();
      else onAgent?.(id);
    }
    else if (nyckel === "anteckning") onAnteckning?.();
    else lamnaVidare(nyckel);
  };
  /**
   * Ett tryck på ett val (0.114.0). ⛔ MED TEXT lämnas den direkt, som förut. UTAN TEXT händer ingenting med ljudet: valet väntar på
   * texten (`vantarVal`, och utskriften arbetar redan), eller, har utskriften fallit, försöker den igen och valet väntar på det. Finns
   * ingen utskrift alls står beskedet att ingen text kom fram. Valet lämnar aldrig en tom text.
   * @param {"meddelande" | "handelse" | "paminnelse" | "arende" | "anteckning" | "agent" | "samtalet"} nyckel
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
  /** (cllp/lifehub.app#1445) Ett val i agentlistan: det sagda går till just den agenten, bara den här gången. @param {string} id */
  const valjAgent = (id) => {
    agentVal.current = id;
    valj("agent");
  };
  /** Ett tryck på själva Agent-knappen: förvalet. */
  const valjForvalAgent = () => {
    agentVal.current = undefined;
    valj("agent");
  };
  // Texten kom medan ett val väntade: lämna den nu. Valet glöms först, så att det aldrig lämnas två gånger.
  useEffect(() => {
    if (!vantarVal || !underlag) return;
    const nyckel = /** @type {"meddelande" | "handelse" | "paminnelse" | "arende" | "anteckning" | "agent" | "samtalet"} */ (vantarVal);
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
  // ⛔ (0.308.0, cllp/lifehub.app#957) "Ansluter igen…" går i samma statusregion som allt annat, så att den läses upp (se regionen nedan).
  const statusLage = lyssnar && ansluterIgen ? "anslutning" : lage === "rost" && rost ? "rost" : lyssnar && rost?.steg === "lyssnar" ? "rost" : lage === "skickar" ? "skickar" : lage === "sparat" ? (kvitto ? "kvitto" : "sparat") : hort && kopierat ? "kopierat" : hort && textVantar && !text ? "utskrift" : null;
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
        {statusLage === "anslutning" ? (
          // ⛔ VÄNTAN SYNS (skills/interaktionsdesign avsnitt 7): igenkänningen ansluter igen och spelar upp det som missades. Raden går när strömmen är tillbaka.
          <span data-talk-anslutning="" className="flex items-center gap-2">
            <OpsSpinner size="sm" decorative />
            {o("ansluterIgen")}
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
                <span aria-hidden="true" data-talk-valikon="" className="flex shrink-0"><TradIkon size={18} /></span>
                <span className="min-w-0 truncate">{talkOrd("fortsattMed", sprak, { namn: samtalet.namn })}</span>
              </button>
            ) : null}
            {val.map((x, i) => {
              // ⛔ (cllp/lifehub.app#1445) Agent bär förvalets namn, och med fler än ett val är den en delad knapp med chevron. Utan val är den som förut.
              if (x.nyckel === "agent" && agentForvalet) {
                const ensamAgent = i === val.length - 1 && val.length % 2 === 1;
                return (
                  <div key={x.nyckel} className={ensamAgent ? `${VAL_DELAD} col-span-2` : VAL_DELAD}>
                    <button
                      ref={i === 0 && !samtalet ? forstaVal : undefined}
                      type="button"
                      data-talk-valt="agent"
                      aria-busy={vantarVal === "agent" || undefined}
                      onClick={valjForvalAgent}
                      className={`${VAL_DELAD_TRYCK} min-w-0 flex-1 gap-1.5 ${flerAgenter ? "pl-2 pr-1" : "px-2"}`}
                    >
                      {/* ⛔ IKONEN KRYMPER INTE (cllp/lifehub.app#1703): utan `shrink-0` blev den en prick på 390 px med ett långt namn och pilen bredvid. */}
                      {/* ⛔ NAMNET STÅR HELT (cllp/lifehub.app#1549): kapat gick "Agenten (gruppens assistent)" inte att läsa, på varken 390 eller 1280. Ett långt
                          namn går ned till minsta textrollen och bryts på högst tre rader, som ryms i knappens höjd. Ett kort namn står som de andra valen. */}
                      <span aria-hidden="true" data-talk-valikon="" className="flex shrink-0">{agentForvalet.ikon ?? <AgentIkon size={18} />}</span>
                      <span data-talk-agentnamn="" className={agentForvalet.namn.length > 14 ? "line-clamp-3 min-w-0 whitespace-normal break-words text-liten leading-tight" : "line-clamp-3 min-w-0 whitespace-normal break-words"}>
                        {agentForvalet.namn}
                      </span>
                    </button>
                    {flerAgenter ? (
                      <>
                        <button
                          ref={agentChevron}
                          type="button"
                          data-talk-agentlista=""
                          aria-label={o("valjAgent")}
                          aria-haspopup="menu"
                          aria-expanded={agentLista !== null}
                          onPointerDown={() => {
                            listanVarOppen.current = agentLista !== null;
                          }}
                          onClick={(e) => {
                            const var_ = listanVarOppen.current;
                            listanVarOppen.current = false;
                            if (var_ || agentLista !== null) {
                              setAgentLista(null);
                              return;
                            }
                            const r = e.currentTarget.getBoundingClientRect();
                            setAgentLista({ x: r.right, y: r.top, rad: e.currentTarget });
                          }}
                          className={`${VAL_DELAD_TRYCK} min-w-11 pr-1 pl-1`}
                        >
                          <ChevronNedIkon size={18} />
                        </button>
                        <OpsAtgardsblad
                          namn={o("valjAgent")}
                          baraKnapp
                          utanKnapp
                          bred
                          poster={(agenter ?? []).map((a) => ({ id: a.id, etikett: a.namn, ikon: a.ikon, onValj: () => valjAgent(a.id) }))}
                          oppnadVid={agentLista}
                          onOppnadVid={(oppen) => {
                            if (!oppen) setAgentLista(null);
                          }}
                          aterFokus={agentChevron}
                        />
                      </>
                    ) : null}
                  </div>
                );
              }
              const Ikon = x.nyckel === "meddelande" ? MeddelandeIkon : x.nyckel === "handelse" ? HandelsePlusIkon : x.nyckel === "paminnelse" ? KlockaIkon : x.nyckel === "arende" ? ArendePlusIkon : x.nyckel === "anteckning" ? AnteckningIkon : AgentIkon;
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
