/**
 * TALK pratar tillbaka (cllp/lifehub.app#870, skiva 4): agentens svar läses upp, och mikrofonen lyssnar igen tills personen är klar.
 *
 * ══ ⛔ VARFÖR DEN HÄR FILEN FINNS ═════════════════════════════════════════════════════════════════════════════════════
 *
 * Robs första möte med LifeHub (lifehub.app#870, punkt 12): "TALK pratar tillbaka: agenten tar vid direkt tills man är klar och vill gå
 * vidare." CP sade kör 2026-11-17. Före den här filen tog TALK emot röst och lämnade texten till agenten, och agenten svarade med text i
 * chatten. Den som pratade fick alltså titta på skärmen för att höra svaret. Visionens fråga är om något gör att man tittar mindre på
 * skärmen, och ett svar som hörs i stället för att läsas gör det.
 *
 * ══ ⛔ APPEN AVGÖR OM DET ÄR ETT SAMTAL, RAMVERKET LÄSER UPP ════════════════════════════════════════════════════════
 *
 * Ramverket vet inte vad en agent är, var dess svar skrivs eller vilket samtal det hör till. Appens mottagare (`onAgent`, `samtalet.onText`)
 * får därför lösa till en `Talkrost`: ett sätt att vänta på svaret och ett sätt att säga nästa sak i samma samtal. Löser den till något annat
 * är allt som före: fältet stängs, och svaret står i chatten. Det finns inget val i inställningarna (ett val till är skärmtid): läget slås
 * på av att personen pratade in och valde agenten, och av att appen gav ett svar att läsa.
 *
 * ══ ⛔ UPPLÄSNINGEN ÄR ETT INJICERAT BEROENDE ═══════════════════════════════════════════════════════════════════════
 *
 * `webblasarensUpplasning` är webbläsarens `speechSynthesis`. Proven ger en egen (`Upplasning`), aldrig ett grep efter namnet (regel 4).
 * Mätt 2026-11-17 i Chromium (Playwright, utan ljudkort): `speechSynthesis` finns, `getVoices()` är tom och `speak` ger
 * `error: synthesis-failed`. Att objektet finns säger alltså inte att något hörs. Därför väntar uppläsningen på `start` med ett tak
 * (`ROST_LAS_START_MS`): en webbvy som har objektet men aldrig säger något (hypotes för Android WebView) blir ett lugnt besked, inte tystnad.
 */

import { rapporteraFel } from "./felrapport.js";
import { agentutkast } from "./samtal.js";

/**
 * ⛔ TAKET PÅ VARV. Ett varv är: agenten svarar, svaret läses upp, mikrofonen lyssnar, det sagda går till agenten. Efter så många varv i
 * rad lyssnar mikrofonen inte igen av sig själv: fältet säger det, och ett tryck på mikrofonen fortsätter. En loop utan tak kan stå och
 * prata med sig själv i en ficka.
 */
export const ROST_MAX_VARV = 8;

/** Så länge det får vara tyst efter att något sagts innan det sagda går till agenten. Igenkänningen är `continuous` och slutar aldrig själv. */
export const ROST_TYSTNAD_MS = 1800;

/** ⛔ TAKET PÅ TYSTNAD. Hörs ingenting alls så länge i ett varv slutar samtalet, och fältet säger varför. */
export const ROST_INGET_TAL_MS = 10_000;

/**
 * Så länge fältet väntar på agentens svar. Svaret kommer ändå i chatten, så ett svar som dröjer gör ingen skada: fältet säger att det kommer
 * där och slutar vänta. ⛔ Utan tak hade fältet kunnat stå med "Väntar på svaret…" för alltid.
 */
export const ROST_SVAR_MAX_MS = 90_000;

/** Så länge uppläsningen får ta på sig att börja (`start`). Ingen start inom tiden är ett fel, inte en tyst väntan. */
export const ROST_LAS_START_MS = 4000;

/**
 * Längsta uppläsningen, räknat ur svarets längd: 20 s plus 120 ms per tecken, ungefär dubbla normal taltakt. Chrome slutar ibland mitt i en
 * lång uppläsning utan att säga `end`, och då lyssnar mikrofonen igen när taket gått.
 * @param {string} text
 */
export function rostLasMaxMs(text) {
  return 20_000 + 120 * String(text ?? "").length;
}

/**
 * Det man säger för att avsluta, på svenska och engelska. Hela yttrandet ska bestå av dem: "tack, och boka tandläkaren" är ingen avslutning.
 * ⛔ "nej" ensamt står inte här: det är ofta ett svar på agentens fråga.
 */
const KLARFRASER = [
  "klar",
  "jag är klar",
  "nu är jag klar",
  "tack",
  "tack så mycket",
  "tusen tack",
  "nej tack",
  "det var allt",
  "det var bara det",
  "det räcker",
  "det är bra så",
  "hej då",
  "done",
  "i'm done",
  "i am done",
  "thanks",
  "thank you",
  "no thanks",
  "no thank you",
  "that's all",
  "that is all",
  "that's it",
  "that's everything",
  "bye",
  "goodbye",
].sort((a, b) => b.length - a.length);

/**
 * Säger personen att hen är klar? Små bokstäver, utan skiljetecken. Yttrandet ska bestå av en eller flera fraser ur `KLARFRASER`, eventuellt
 * inledda med "ok" eller "okej" ("okej tack, det var allt").
 * @param {string} text
 * @returns {boolean}
 */
export function arKlarfras(text) {
  let rest = yttrandetRent(text);
  if (!rest) return false;
  rest = rest.replace(/^(ok|okej|okay|bra|perfekt|great|good)\s+/u, "");
  let traffar = 0;
  while (rest) {
    const fras = KLARFRASER.find((f) => rest === f || rest.startsWith(`${f} `));
    if (!fras) return false;
    traffar += 1;
    rest = rest.slice(fras.length).trim();
  }
  return traffar > 0;
}

/**
 * Yttrandet i den form fraserna jämförs med: små bokstäver, raka apostrofer, och allt som inte är bokstäver, siffror eller apostrof som ett
 * mellanslag. EN form för `arKlarfras` och `slutordSist`, så att de två aldrig läser samma ord olika.
 * @param {unknown} text
 */
function yttrandetRent(text) {
  return String(text ?? "")
    .toLocaleLowerCase("sv")
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/*
 * ══ ⛔ SLUTORD AVSLUTAR TUREN (cllp/lifehub.app#945, CP 2026-11-22, kör 2026-12-01) ══════════════════════════════════════════════
 *
 * CP: "Kan vi lära agenten att lyssna efter ord om att jag är klar, eller Tack, eller över till dig?" I TALK-dialogen skrevs "Tack. Klar." och
 * "Över till dig." ut som text i turen: orden hördes men avslutade ingenting. `KLARFRASER` gällde bara när HELA yttrandet var en avslutning, och då
 * avslutades samtalet. "Gruppera per projekt. Tack. Klar." gick inte förrän tystnaden (`ROST_TYSTNAD_MS`) eller ett tryck, och i första turen
 * räknas ingen tystnad alls: där krävdes trycket på Klar.
 *
 * ⛔ TVÅ LISTOR, AVSIKTLIGT. `KLARFRASER` avslutar SAMTALET och ska vara hela yttrandet. `SLUTORD` avslutar TUREN och står sist i det sagda.
 * "över till dig" lämnar ordet till agenten och avslutar aldrig samtalet, och "hej då" sist i en mening är ingen överlämning. En lista för båda
 * hade alltså gjort fel i den ena eller den andra.
 *
 * ⛔ BARA SIST. "Skicka ett tack till Lars och boka mötet" avslutar ingenting: ordet ska stå sist i det sagda. Risken som återstår (CP:s förslag
 * 2026-11-22): "är rapporten klar" skickas direkt. Den skickas hel, så det som går förlorat är bara chansen att fortsätta prata, och knappen finns kvar.
 */
const SLUTORD = [
  "över till dig",
  "klar",
  "jag är klar",
  "nu är jag klar",
  "tack",
  "tack så mycket",
  "tusen tack",
  "over to you",
  "done",
  "i'm done",
  "i am done",
  "thanks",
  "thank you",
];

/**
 * Står ett slutord sist i det sagda? Små bokstäver, utan skiljetecken: "Gruppera per projekt. Tack." och "...över till dig" ger sant,
 * "skicka ett tack till Lars" ger falskt.
 * @param {string} text
 * @returns {boolean}
 */
export function slutordSist(text) {
  const rent = yttrandetRent(text);
  if (!rent) return false;
  // ⛔ EN HEL AVSLUTNING ("det var allt") ÄR OCKSÅ ETT SLUT PÅ TUREN: den hade annars väntat på tystnaden för att sedan avsluta samtalet.
  return SLUTORD.some((ord) => rent === ord || rent.endsWith(` ${ord}`)) || arKlarfras(rent);
}

/**
 * Så länge slutordet ska stå sist innan turen skickas. ⛔ EN BEDÖMNING, INTE MÄTT: igenkänningen ger utkast som den sedan rättar ("klar" kan
 * bli "klara av" när nästa ord kommer), och ett halvt ord ska inte skicka turen. Kort mot tystnaden (`ROST_TYSTNAD_MS`), som är det personen
 * annars väntar på. Ett nytt ord startar om väntan.
 */
export const SLUTORD_VANTA_MS = 600;

/**
 * Slutorden som tas bort ur texten agenten får, och var. ⛔ "tack" STÅR KVAR: "skicka ett tack till Lars" ska inte tappa ordet, och ett tack till
 * agenten skadar ingenting. "över till dig" och "jag är klar" är en överlämning var de än står sist.
 * ⛔ "klar" OCH "done" ENSAMMA TAS BARA BORT EFTER ETT SKILJETECKEN ("Gruppera per projekt. Klar."). Utan skiljetecken kan ordet höra till
 * meningen: "är rapporten klar" hade blivit "är rapporten". Turen skickas ändå (`slutordSist`), bara texten lämnas hel.
 */
const SLUTORD_BORT = [
  { ord: "över till dig", efterTecken: false },
  { ord: "nu är jag klar", efterTecken: false },
  { ord: "jag är klar", efterTecken: false },
  { ord: "over to you", efterTecken: false },
  { ord: "i'm done", efterTecken: false },
  { ord: "i am done", efterTecken: false },
  { ord: "klar", efterTecken: true },
  { ord: "done", efterTecken: true },
];

/** Ett mönster för frasen sist i texten, med ett eller flera tecken som inte är bokstäver mellan orden. @param {string} ord */
const slutordMonster = (ord) => {
  const mellan = "[^\\p{L}\\p{N}']";
  const fras = ord.split(" ").map((d) => d.replace(/'/g, "['\u2019]")).join(`${mellan}+`);
  return new RegExp(`(^|${mellan})(${fras})${mellan}*$`, "iu");
};

/**
 * Det sagda utan överlämningen sist ("Gruppera per projekt, över till dig." blir "Gruppera per projekt"). Flera i rad tas bort ("Tack. Klar." blir
 * "Tack."). ⛔ TÖMS ALDRIG: består hela yttrandet av slutord är det en avslutning (`arKlarfras`), och den ska kunna kännas igen som en sådan.
 * @param {string} text
 * @returns {string}
 */
export function utanSlutord(text) {
  const hel = String(text ?? "");
  let ut = hel;
  for (let varv = 0; varv < SLUTORD_BORT.length; varv += 1) {
    const traff = SLUTORD_BORT.map(({ ord, efterTecken }) => ({ m: slutordMonster(ord).exec(ut), efterTecken })).find(({ m, efterTecken }) => m && (!efterTecken || /[.,;:!?]/.test(ut.slice(0, m.index + m[1].length).trimEnd().slice(-1))));
    if (!traff?.m) break;
    ut = ut.slice(0, traff.m.index + traff.m[1].length).replace(/[\s,;:]+$/u, "");
  }
  return ut.trim() ? ut : hel;
}

/** Kortare än så läses inte ensamt: "Ja." eller "t.ex." följer med nästa mening, så att rösten inte hackar. */
export const MENING_MINST = 12;

/**
 * Hela meningar i en text som växer, från `fran` (0.244.0, lifehub.app#896). TALK läser första meningen medan agenten skriver resten.
 *
 * En mening är klar när den slutar på `.`, `!`, `?` eller `…` FÖLJT AV ett mellanslag, eller på en radbrytning. Punkten sist i ett utkast
 * räknas inte: "3." kan bli "3.5" i nästa leverans. Resten, efter sista hela meningen, läses när svaret är färdigt.
 *
 * @param {string} text Hela texten så här långt.
 * @param {number} [fran] Var förra läsningen slutade, i tecken.
 * @returns {{ meningar: string[], till: number }} Meningarna att läsa, i ordning, och var nästa läsning börjar.
 */
export function helaMeningar(text, fran = 0) {
  const rest = String(text ?? "").slice(fran);
  const grans = /[.!?…]+["'”»)]*\s+|\n+/g;
  /** @type {string[]} */
  const meningar = [];
  let start = 0;
  /** @type {RegExpExecArray | null} */
  let m;
  while ((m = grans.exec(rest))) {
    const slut = m.index + m[0].length;
    const bit = rest.slice(start, slut).trim();
    if (bit.length >= MENING_MINST) {
      meningar.push(bit);
      start = slut;
    }
  }
  return { meningar, till: fran + start };
}

/*
 * ══ ⛔ RUTAN BÄR BEKRÄFTELSEN, CHATTEN BÄR SVARET (cllp/lifehub.app#945, CP 2026-11-22, kör 2026-12-01) ═══════════════════════════════
 *
 * CP: "Jag skulle vilja att ... textrutan innehöll bekräftelse och resultat kommer i chattfönstret istället. Lilla textrutan blir för kluddig när
 * man pratar och det är lång text." Rutan "Svaret" visade först utkastet medan det strömmade och sedan HELA svaret, nio rader hög med rullning.
 * Samma svar stod redan i chatten. Det stod alltså två gånger, och den lilla kopian var den som syntes. Nu visar rutan första meningen, och
 * agenten har regeln att första meningen säger vad som gjordes (appens prompt). Resten står i chatten, ett tryck bort.
 */

/**
 * Svarets bekräftelse: första hela meningen, med samma gränser som uppläsningen (`helaMeningar`), och om det finns mer efter den. Ett utkast
 * vars första mening inte är färdig ger hela utkastet: det är det enda som finns att visa. En mening kortare än `MENING_MINST` följer med nästa,
 * så "Klart. Jag har flyttat mötet." visas helt.
 * @param {string} text Svaret eller utkastet så här långt.
 * @returns {{ text: string, mer: boolean }}
 */
export function talkBekraftelse(text) {
  const hel = String(text ?? "").trim();
  if (!hel) return { text: "", mer: false };
  // ⛔ En radbrytning sist gör svarets sista mening hel, så att ett svar på en mening utan punkt också är en bekräftelse.
  const { meningar } = helaMeningar(`${hel}\n`);
  const forsta = meningar[0] ?? hel;
  return { text: forsta, mer: hel.length > forsta.length };
}

/**
 * En rad i en lista: ett bindestreck, en stjärna, en punkt eller ett nummer först på raden ("- Kravmatris", "2. Avstämningen").
 * Agenten skriver listor med bindestreck (appens `SVARSFORM`), och de andra formerna är de vanliga.
 */
const LISTRAD = /^[ \t]*(?:[-*•]|\d{1,3}[.)])[ \t]+\S/m;

/**
 * Det av svaret som läses upp. ⛔ EN LISTA LÄSES INTE UPP (cllp/lifehub.app#945, förslaget 2026-11-22 som CP sade kör till): en lista på 20 rader
 * går inte att lyssna på, och den står i chatten. Uppläsningen läser fram till listan och säger sedan att resten står i chatten (`lista`).
 * Börjar svaret med listan läses bekräftelsen, alltså första raden. Utan lista läses hela svaret, som förut.
 * @param {string} text
 * @returns {{ las: string, lista: boolean }}
 */
export function upplasningsdel(text) {
  const t = utanLankar(String(text ?? ""));
  const m = LISTRAD.exec(t);
  if (!m) return { las: t, lista: false };
  if (m.index > 0 && t.slice(0, m.index).trim()) return { las: t.slice(0, m.index), lista: true };
  return { las: talkBekraftelse(t).text, lista: true };
}

/**
 * Texten utan länkar, för uppläsningen (0.306.2, cllp/lifehub.app#1250). ⛔ EN ADRESS LÄSES INTE UPP. mac2023 hörde TALK läsa
 * "https://my.life-hub.app/kalender?handelse=..." tecken för tecken, och agenten länkar till det den gjort i nästan varje svar. Länken står
 * kvar i chatten och i rutan (`talkBekraftelse` får den oförändrade texten), här tas den bara bort ur det som sägs:
 * - en Markdown-länk `[text](adress)` läses som sin text, och en bild `![text](adress)` likadant,
 * - en adress inom vinkelparenteser, och en naken adress som börjar med `http://`, `https://` eller `www.`, tas bort. Ett skiljetecken
 *   direkt efter adressen står kvar, så att meningen fortfarande slutar där den slutade (`helaMeningar` bryter vid den).
 * - bara det som adressen lämnar efter sig städas: en parentes runt den, mellanslaget före den, och ett kolon eller komma framför när adressen
 *   stod sist i meningen. Text utan länk är orörd, tecken för tecken.
 * Städningen är lokal i varje mening, så en mening som redan lästs medan agenten skriver ser likadan ut när svaret är färdigt.
 * @param {string} text
 * @returns {string}
 */
export function utanLankar(text) {
  const M = "\u0000";
  return String(text ?? "")
    .replace(/!?\[([^\]]*)\]\(\s*<?[^)\s>]*>?(?:\s+"[^"]*")?\s*\)/g, "$1")
    .replace(/<(?:https?:\/\/|www\.)[^>\s]*>/gi, M)
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>()[\]]*[^\s<>()[\].,;:!?"'»”]/gi, M)
    .replace(/\([ \t]*\u0000[ \t]*\)/g, M)
    .replace(/[ \t]*[,;:]?[ \t]*\u0000(?=[ \t]*(?:[.!?]|$))/gm, "")
    .replace(/[ \t]*\u0000/g, "");
}

/**
 * En kö som läser texter en i taget, i den ordning de kom (0.244.0, lifehub.app#896). TALK lägger varje hel mening i kön medan agenten
 * skriver, och resten när svaret är färdigt.
 *
 * ⛔ ETT FEL STOPPAR KÖN OCH SPARAS TILL `slut`. Det rapporteras alltså en gång, där svaret redan hanteras, och resten läses inte: en röst som
 * hoppar över en mening mitt i ett svar är sämre än en som slutar och säger att svaret står i fältet.
 * ⛔ `aktuell` PRÖVAS FÖRE VARJE TEXT. Har personen tryckt Stopp eller börjat prata läses ingenting mer, också det som redan står i kön.
 * @param {(text: string) => Promise<void> | void} las
 * @param {() => boolean} aktuell
 * @returns {{ lagg: (text: string) => void, antal: () => number, slut: () => Promise<void> }}
 */
export function lasIOrdning(las, aktuell) {
  /** @type {Promise<void>} */
  let kedja = Promise.resolve();
  /** @type {unknown} */
  let fel = null;
  let felFinns = false;
  let antal = 0;
  return {
    lagg(text) {
      const t = String(text ?? "").trim();
      if (!t) return;
      antal += 1;
      kedja = kedja
        .then(() => {
          if (felFinns || !aktuell()) return undefined;
          return las(t);
        })
        .catch((e) => {
          if (!felFinns) {
            felFinns = true;
            fel = e;
          }
        });
    },
    antal: () => antal,
    slut: () =>
      kedja.then(() => {
        if (felFinns) throw fel;
      }),
  };
}

/**
 * Det appens mottagare kan lösa till för att samtalet ska fortsätta med röst.
 * @typedef {object} Talkrost
 * @property {(opt?: { signal?: AbortSignal, onUtkast?: (text: string) => void }) => Promise<string>} svar Agentens svar på det personen nyss sade, som text. ⛔ Anropas bara när svaret ska läsas upp, så att
 *   en app som alltid ger det inte prenumererar i onödan. Avvisas löftet, eller löser det till en tom text, säger fältet att svaret står i chatten.
 *   `signal` avbryts när fältet slutat vänta (taket på 90 s, Klar, en ny fråga): den som prenumererar ska då stänga, annars lever lyssnaren kvar.
 *   `onUtkast` (0.244.0, lifehub.app#896) får det agenten hittills skrivit, hela texten varje gång, medan svaret växer. Fältet läser då första
 *   meningen innan svaret är färdigt. Frivillig: en app som inte kan följa ett utkast anropar den aldrig, och fältet läser som förut.
 * @property {(text: string) => Promise<Talkrost | void> | Talkrost | void} vidare Nästa sak personen säger, i SAMMA samtal. Löser den till en
 *   ny `Talkrost` fortsätter samtalet, annars stängs fältet som efter Agent.
 * @property {() => void} [oppna] (cllp/lifehub.app#945) Öppnar samtalet i chatten, där hela svaret står. Fältet anropar den när personen trycker
 *   Hela svaret i chatten, och avslutar sedan samtalet med röst. Frivillig: utan den avslutas samtalet, och chatten som appen redan visar syns.
 */

/**
 * Läser appens svar: en `Talkrost`, eller `null` när svaret inte är det (ingenting, som förut).
 *
 * ⛔ ETT FELFORMAT SVAR RAPPORTERAS OCH GER `null`, KASTAR INTE. Det sagda har redan nått agenten, och ett fel i fältet hade sett ut som att
 * det inte gjorde det. Fältet stängs då som förut, och svaret står i chatten.
 * @param {unknown} varde
 * @returns {Talkrost | null}
 */
export function talkrostUr(varde) {
  if (!varde || typeof varde !== "object") return null;
  const v = /** @type {Record<string, unknown>} */ (varde);
  if (!("svar" in v) && !("vidare" in v)) return null;
  if (typeof v.svar !== "function" || typeof v.vidare !== "function") {
    rapporteraFel(new Error(`TALK: ett svar med röst ska vara { svar, vidare } med två funktioner, fick svar: ${typeof v.svar}, vidare: ${typeof v.vidare}.`), { yta: "OpsTalk", steg: "talkrost" });
    return null;
  }
  // ⛔ (#945) EN FELFORMAD `oppna` RAPPORTERAS OCH UTELÄMNAS: samtalet fortsätter, och knappen avslutar det utan att öppna något.
  if ("oppna" in v && v.oppna !== undefined && typeof v.oppna !== "function") {
    rapporteraFel(new Error(`TALK: oppna ska vara en funktion, fick ${v.oppna === null ? "null" : typeof v.oppna}.`), { yta: "OpsTalk", steg: "talkrost-oppna" });
  }
  return {
    svar: /** @type {Talkrost["svar"]} */ (v.svar),
    vidare: /** @type {Talkrost["vidare"]} */ (v.vidare),
    ...(typeof v.oppna === "function" ? { oppna: /** @type {() => void} */ (v.oppna) } : {}),
  };
}

/**
 * Uppläsningen TALK använder. `webblasarensUpplasning` är förvalet, och ett prov eller en app ger en egen.
 * @typedef {object} Upplasning
 * @property {(text: string, val: { sprak: string }) => Promise<void>} las Läser upp texten. Löser när uppläsningen är slut (eller avbruten
 *   med `stoppa`), avvisar när den inte gick att göra. `sprak` är "sv-SE" eller "en-US" (`upplasningensSprak`).
 * @property {() => void} stoppa Avbryter en pågående uppläsning direkt. Ofarlig när ingen pågår.
 * @property {() => void} [forbered] Anropas synkront i personens tryck (Agent, Klar i en öppen tråd), före svaret. ⛔ HYPOTES, INTE MÄTT PÅ EN
 *   IPHONE: WebKit på iOS spelar bara upp tal som en gest har låst upp, och svaret kommer först sekunder efter trycket.
 */

/**
 * Språkkoden uppläsningen vill ha, ur appens språk. Samma som igenkänningens: svenska som förval, engelska för "en".
 * @param {string} sprak
 */
export function upplasningensSprak(sprak) {
  return String(sprak || "").toLowerCase().startsWith("en") ? "en-US" : "sv-SE";
}

/**
 * Webbläsarens uppläsning, eller `null` när `speechSynthesis` eller `SpeechSynthesisUtterance` saknas.
 *
 * ⛔ ATT DEN FINNS ÄR INTE ATT DEN HÖRS (mätt i Chromium 2026-11-17, se filhuvudet). `las` avvisar därför när `start` inte kommer inom
 * `ROST_LAS_START_MS`, och när webbläsaren säger `error` (utom `interrupted` och `canceled`, som är vår egen `stoppa`).
 *
 * @param {{ fonster?: any }} [miljo] Bara för prov. Förval `globalThis`.
 * @returns {Upplasning | null}
 */
export function webblasarensUpplasning({ fonster = globalThis } = {}) {
  const synt = fonster?.speechSynthesis;
  const Yttrande = fonster?.SpeechSynthesisUtterance;
  if (!synt || typeof synt.speak !== "function" || typeof Yttrande !== "function") return null;
  let forberedd = false;
  /** @param {string} lang */
  const rosten = (lang) => {
    try {
      const alla = typeof synt.getVoices === "function" ? synt.getVoices() : [];
      const pa = (/** @type {any} */ r) => String(r?.lang ?? "").replace("_", "-").toLowerCase();
      return alla.find((/** @type {any} */ r) => pa(r) === lang.toLowerCase()) ?? alla.find((/** @type {any} */ r) => pa(r).startsWith(lang.slice(0, 2).toLowerCase())) ?? null;
    } catch {
      return null;
    }
  };
  const stoppa = () => {
    try {
      synt.cancel();
    } catch (fel) {
      rapporteraFel(fel, { yta: "OpsTalk", steg: "upplasning-stoppa" });
    }
  };
  return {
    forbered() {
      if (forberedd) return;
      forberedd = true;
      try {
        const u = new Yttrande("");
        u.volume = 0;
        synt.speak(u);
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsTalk", steg: "upplasning-forbered" });
      }
    },
    stoppa,
    las(text, { sprak }) {
      return new Promise((losa, avvisa) => {
        /** @type {ReturnType<typeof setTimeout> | undefined} */
        let startTak;
        /** @type {ReturnType<typeof setTimeout> | undefined} */
        let slutTak;
        let klar = false;
        /** @param {Error | null} fel */
        const slut = (fel) => {
          if (klar) return;
          klar = true;
          clearTimeout(startTak);
          clearTimeout(slutTak);
          if (fel) avvisa(fel);
          else losa();
        };
        try {
          if (synt.speaking || synt.pending) synt.cancel();
          const u = new Yttrande(text);
          u.lang = sprak;
          const r = rosten(sprak);
          if (r) u.voice = r;
          u.onstart = () => clearTimeout(startTak);
          u.onend = () => slut(null);
          u.onerror = (/** @type {any} */ e) => {
            const kod = String(e?.error ?? "okand");
            slut(kod === "interrupted" || kod === "canceled" ? null : new Error(`Uppläsningen föll: ${kod}`));
          };
          startTak = setTimeout(() => {
            stoppa();
            slut(new Error("Uppläsningen startade inte."));
          }, ROST_LAS_START_MS);
          slutTak = setTimeout(() => {
            stoppa();
            slut(null);
          }, rostLasMaxMs(text));
          synt.speak(u);
        } catch (fel) {
          slut(fel instanceof Error ? fel : new Error(String(fel)));
        }
      });
    },
  };
}

/**
 * ══ ⛔ HÖGTALARKNAPPEN: PERSONENS VAL, SPARAT SOM TEMAT (CP 2026-11-18) ══════════════════════════════════════════════════════════════
 *
 * "Valet sparas per person, som temat." Temat sparas i `localStorage` under en nyckel för hela ramverket (`theme.js`, `ops-theme`), och
 * spelarens hastighet likaså (`ljudspelare.js`, `HASTIGHET_NYCKEL`: "hastigheten är personens, inte modulens"). Uppläsningen följer samma
 * väg: en nyckel, läst och skriven bara här, oavsett vilken TALK (skalets, chattens) som visar knappen.
 *
 * ⛔ EN BEKVÄMLIGHET, ALDRIG DATA. Försvinner den (privat fönster, rensad webbplatsdata) gäller förvalet: uppläsning på.
 */
export const UPPLASNING_NYCKEL = "ops.talk.upplasning";

/** Läser personens val. `true` utom när hen slagit av uppläsningen. */
export function lasUpplasningPa() {
  try {
    return globalThis.localStorage?.getItem(UPPLASNING_NYCKEL) !== "av";
  } catch {
    // Blockerad lagring: förvalet, som temat.
    return true;
  }
}

/** Sparar personens val. @param {boolean} pa */
export function sparaUpplasningPa(pa) {
  try {
    globalThis.localStorage?.setItem(UPPLASNING_NYCKEL, pa ? "pa" : "av");
  } catch {
    // Valet gäller för den här sidvisningen även om det inte kan sparas, som temat.
  }
}

/**
 * ══ ⛔ ETT SAMTAL MED AGENTEN I SAMTALSKÄLLAN (CP 2026-11-18, vågikonen i agentchatten) ═══════════════════════════════════════════
 *
 * Chatten vet att ett samtal är ett agentsamtal (`samtal.slag === "agent"`) och har samtalskällan (`createSamtalskalla`) med `skicka` och
 * `prenumerera`. Ett röstsamtal där behöver bara två saker: skicka det sagda, och vänta på nästa meddelande från någon annan än personen.
 * De två bor här, så att chatten och en app (TALK:s `onAgent`) kan bygga samma `Talkrost` ur samma källa (regel 2).
 */

/**
 * Väntar på svaret efter ett skickat meddelande: texten i första meddelandet efter `efter` som någon annan än `uid` skrev. I ett agentsamtal
 * är det agenten. Avvisar när källan inte kan prenumerera (då finns inget att vänta med) eller när prenumerationen faller.
 * ⛔ `signal` STÄNGER PRENUMERATIONEN. Utan den levde lyssnaren kvar när fältet slutat vänta (taket på 90 s): kom svaret aldrig, stängdes den aldrig.
 *
 * ⛔ `onUtkast` FÖLJER AGENTENS STATUS (0.244.0, lifehub.app#896). Kan källan prenumerera på statusen (`prenumereraStatus`, när appen gav
 * `status`) får `onUtkast` utkastet varje gång det växer, och lyssnaren stängs med samma `sluta` som meddelandets. Ett fel i den lyssnaren
 * rapporteras men stoppar inte väntan: svaret kommer ändå som meddelande, och utkastet var bara ett sätt att börja tidigare.
 * @param {{ kalla: { prenumerera: (sid: string, l: { onData: (rader: any[]) => void, onError: (fel: Error) => void }) => (() => void) | null, prenumereraStatus?: (sid: string, l: { onData: (dok: any) => void, onError: (fel: Error) => void }) => (() => void) | null }, sid: string, uid: string, efter: { id: string }, signal?: AbortSignal, onUtkast?: (text: string) => void }} p
 * @returns {Promise<string>}
 */
export function samtalssvar({ kalla, sid, uid, efter, signal, onUtkast }) {
  return new Promise((losa, avvisa) => {
    if (signal?.aborted) {
      avvisa(new Error("Väntan på svaret avbröts."));
      return;
    }
    /** @type {(() => void) | null} */
    let stang = null;
    /** @type {(() => void) | null} */
    let stangUtkast = null;
    let klar = false;
    /** @param {() => void} gor */
    const sluta = (gor) => {
      if (klar) return;
      klar = true;
      try {
        stang?.();
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsTalk", steg: "samtalssvar-stang" });
      }
      try {
        stangUtkast?.();
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsTalk", steg: "samtalssvar-stang-utkast" });
      }
      gor();
    };
    if (typeof onUtkast === "function" && typeof kalla.prenumereraStatus === "function") {
      let senast = "";
      try {
        stangUtkast = kalla.prenumereraStatus(sid, {
          onData: (dok) => {
            if (klar) return;
            const u = agentutkast(dok);
            if (!u || u === senast) return;
            senast = u;
            try {
              onUtkast(u);
            } catch (fel) {
              rapporteraFel(fel, { yta: "OpsTalk", steg: "samtalssvar-utkast" });
            }
          },
          onError: (fel) => rapporteraFel(fel, { yta: "OpsTalk", steg: "samtalssvar-utkast" }),
        });
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsTalk", steg: "samtalssvar-utkast" });
      }
    }
    stang = kalla.prenumerera(sid, {
      onData: (rader) => {
        const i = rader.findIndex((m) => m?.id === efter.id);
        if (i === -1) return;
        const svar = rader.slice(i + 1).find((m) => m && m.av !== uid && typeof m.text === "string" && m.text.trim());
        if (svar) sluta(() => losa(svar.text));
      },
      onError: (fel) => sluta(() => avvisa(fel)),
    });
    if (klar) {
      // Svaret fanns redan i första leveransen, före `stang` sattes.
      try {
        stang?.();
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsTalk", steg: "samtalssvar-stang" });
      }
      return;
    }
    if (!stang) {
      sluta(() => avvisa(new Error("Samtalet går inte att följa här, så svaret kan inte väntas in.")));
      return;
    }
    signal?.addEventListener("abort", () => sluta(() => avvisa(new Error("Väntan på svaret avbröts."))), { once: true });
  });
}

/**
 * `vidare` för ett samtal i samtalskällan: skickar det sagda som personens meddelande och ger en `Talkrost` som väntar på svaret.
 * `skicka` är förvalt `kalla.skicka(sid, { text, av: uid })`. Chatten ger sin egen, som också säger till inkorgen och visar att agenten vaknat.
 * @param {{ kalla: any, sid: string, uid: string, skicka?: (text: string) => Promise<{ id: string }> }} p
 * @returns {(text: string) => Promise<Talkrost>}
 */
export function vidareISamtal({ kalla, sid, uid, skicka }) {
  if (!kalla || typeof kalla.prenumerera !== "function") throw new Error("vidareISamtal: samtalskällan ska kunna prenumerera, annars går svaret inte att vänta in.");
  if (typeof sid !== "string" || !sid || typeof uid !== "string" || !uid) throw new Error("vidareISamtal: sid och uid krävs.");
  const sand = skicka ?? ((/** @type {string} */ text) => kalla.skicka(sid, { text, av: uid }));
  /** @param {string} text @returns {Promise<Talkrost>} */
  const vidare = async (text) => {
    const ny = await sand(text);
    if (!ny || typeof ny.id !== "string") throw new Error("vidareISamtal: det skickade meddelandet saknar id, så svaret kan inte kännas igen.");
    return { svar: (opt) => samtalssvar({ kalla, sid, uid, efter: ny, signal: opt?.signal, onUtkast: opt?.onUtkast }), vidare };
  };
  return vidare;
}
