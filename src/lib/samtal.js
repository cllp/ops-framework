/**
 * Samtalsmodellen: gruppchatt, privata meddelanden och Assistent-tråden som EN modell (0.34.0, #182, #185).
 *
 * ══ ⛔ VARFÖR EN MODELL OCH INTE TRE (CP 2026-09-30) ═══════════════════════════════════════════════
 *
 * #182 (beslutat 2026-09-30 08:12) bygger privata meddelanden till en person. #185 bygger "Chat" med en
 * Assistent-tråd. Arkitektens second opinion på #185, punkt 1: "Görs de var för sig blir det tre ytor för
 * samma sak, och två sanningar för vad ett meddelande är." CP:s beslut 4 samma dag: chatt, meddelanden och
 * Assistent-tråden är EN modell och byggs en gång.
 *
 *   - Ett SAMTAL har ett `slag`: `grupp` (gruppens chatt, alla aktiva medlemmar), `personer` (privat, exakt
 *     två deltagare) eller `agent` (en person och en medlem av typen `agent`, platsen för #185).
 *   - Ett MEDDELANDE ligger i sitt samtal och bär `text`, `av` och `tid`. Vem som får läsa det avgörs av
 *     samtalet, aldrig av en kopia av deltagarlistan på meddelandet (arbetsreglernas punkt 2). Med nyckeln
 *     `bilagor` (0.77.0, #292) får det också bära en frivillig `bilaga` i kommentarernas form. Utan nyckeln
 *     är fälten de tre, som förut.
 *   - LÄST-STATUS är en rad per person och samtal med `lastTill` (en tid). Antalet olästa räknas fram ur
 *     meddelandena, det lagras aldrig (punkt 2: en räknare och meddelandena glider isär första gången en
 *     skrivning lyckas och den andra inte).
 *
 * ══ ⛔ NYCKELN HÄRLEDS, DEN SKRIVS INTE ═════════════════════════════════════════════════════════════
 *
 * Högst ett privat samtal per par och grupp. Det löses med nyckeln, inte med en fråga "finns det redan ett?"
 * före skrivningen (punkt 2: unikhet med riktiga constraints, aldrig en läs-sedan-skriv-kontroll). Nyckeln är
 * `<groupId>|<uid>|<uid>` med de två uid:na SORTERADE, så att A skriver till B och B skriver till A landar i
 * samma dokument. Regeln kräver exakt den nyckeln vid skapelse, och en andra skapelse av samma nyckel är en
 * uppdatering, som regeln nekar. Gruppchatten har nyckeln `<groupId>|grupp`: en per grupp av samma skäl.
 *
 * ⛔ TVÅ DELTAGARE, INTE N (0.34.0). Regelspråket har ingen `join`, så en nyckel av N sorterade uid:n går inte
 * att kontrollera i regeln, och en nyckel regeln inte kan kontrollera är en unikhet som bara klienten lovar.
 * Deltagarna är ändå en LISTA, så att ett samtal med fler personer senare är en ändring av regeln och inte
 * av datamodellen.
 *
 * ⛔ `personer` OCH `agent` DELAR NYCKELFORM, OCH DE KAN INTE KROCKA. I `personer` är båda deltagarna av typen
 * `person`, i `agent` är den ena av typen `agent`. Paret avgör alltså slaget, och samma nyckel kan aldrig bära
 * två slag.
 *
 * ══ ⛔ INGET `senast` PÅ SAMTALET (avvikelse från förslaget i uppdraget, mätt) ════════════════════════
 *
 * Förslaget hade `senast` (tid och utdrag av senaste meddelandet) på samtalet. Det är samma uppgift två gånger:
 * det senaste meddelandet finns redan, i samtalet. Inkorgen måste dessutom läsa meddelandena ändå för att RÄKNA
 * olästa, eftersom räknaren inte lagras. Ett `senast` hade alltså sparat noll läsningar och lagt till en skrivning
 * per meddelande som kan misslyckas för sig, och ett fält som vem som helst i gruppchatten kan skriva om (ett
 * falskt utdrag) med en regel som bara kan kontrollera formen. Utdraget härleds i stället, se `utdrag`.
 * Växer volymen så att det blir dyrt är rätt plats en server som skriver fältet (Admin SDK), inte klienten.
 */

import { PROJEKTTAGGFORM, byggGastMottagare } from "./gast.js";
import { kommentarbilagaFel } from "./handelsemodell.js";
import { markdownSomText } from "./markdown.js";
import { byggVia } from "./skapare.js";

/**
 * Samtalens slag. (0.215.0, cllp/lifehub.app#760 skiva 2) `projekt`: ett projekts chatt, nyckeln `<grupp>|projekt|<tagg>` (`samtalsnyckel`).
 *
 * ⛔ PROJEKTCHATTEN HAR INGA DELTAGARE, SOM GRUPPCHATTEN. Vem som får läsa den härleds: gruppens aktiva medlemmar (reglerna, `opsFarLasaSamtal`) och projektets gäster med just den taggen (gästtjänsten,
 * som läser inbjudan i varje anrop). En lista på samtalet hade varit en andra sanning om vilka som är med, och den hade glidit isär första gången någon gick med i gruppen eller fick sin inbjudan återkallad.
 * CP 2026-11-11 sa kör på förslaget i lifehub.app#760: "Varje projekt får en egen chatt ... Gruppens medlemmar och projektets gäster är med. En gäst i projektet når bara den chatten och aldrig gruppens."
 */
export const SAMTALSSLAG = /** @type {const} */ (["grupp", "personer", "agent", "projekt", "flera"]);

/**
 * ⛔ DIREKTSAMTALET (cllp/lifehub.app#946 skiva 1): två personer i samma hubb som inte behöver dela en grupp. CP 2026-11-23: "Kan vara en stor förening och jag vill skapa kontakt med en annan på
 * marknad, men vi delar inte grupper." Ett `personer`-samtal hör till en grupp och kräver att båda är aktiva medlemmar i den, så det räcker inte.
 *
 * Nyckeln är `~direkt|<uidA>|<uidB>`, med uid:en sorterade: ett samtal per par, och deltagarna står i nyckeln. Därför prövar reglerna dem utan ett uppslag (`get`), och reglerna växer nästan inte
 * (cllp/lifehub.app#949: regelfilen var för tung att kompilera). `~` finns aldrig först i en grupps id (`kravGruppUtanAvgransare`), så nyckeln kan inte vara ett personsamtal i en grupp.
 *
 * ⛔ EGNA FUNKTIONER OCH EN EGEN TYP (`direktnyckel`, `byggDirektsamtal`, `delaDirektnyckel`, `DirektSamtal`), inte ett femte slag i `SAMTALSSLAG`. Ett `Samtal` har alltid en grupp, och
 * varje app som läser `samtal.groupId` fortsätter göra det. Direktsamtalet är ett samtal utan grupp, och det syns i typen.
 *
 * ⛔ BARA SERVERN SKAPAR ETT DIREKTSAMTAL. Om två som inte delar en grupp får skriva till varandra avgör en förfrågan och ett ja, och det prövar appens server. Reglerna släpper aldrig in en klient
 * som skapar ett.
 */
export const DIREKTSAMTAL = "~direkt";

/**
 * (0.215.0) Är samtalet ett rum för flera, gruppchatten eller ett projekts chatt? Ett sådant har inga deltagare, inget lås och ingen motpart: alla som läser ser vem som skrev, och omnämnanden gäller gruppens medlemmar.
 * ⛔ TRÅDAR FINNS BARA I GRUPPCHATTEN, och det avgör `slag === "grupp"` och inte den här: reglernas `opsIGruppchatten` släpper bara in gruppchatten.
 * @param {unknown} slag
 */
export const arDelatSamtal = (slag) => slag === "grupp" || slag === "projekt";

/** (0.215.0) Projektchattens nyckeldel efter gruppen: `<grupp>|projekt|<tagg>`. ⛔ Inget uid får heta så (`kravUid`), annars hade ett personsamtal kunnat ta en projektchatts nyckel. */
export const PROJEKTSAMTAL = "projekt";

/**
 * (cllp/lifehub.app#1492) Ett samtal med tre eller fler deltagare. Nyckeln är `<grupp>|flera|<uid>|<uid>|…` med uid:na sorterade.
 * ⛔ EGEN NYCKELDEL, INTE BARA FLER UID:N. En nyckel med fyra delar är redan ett ämne med agenten (`g|a|b|a_…`). Utan `flera` hade
 * `g|a|b|c` kunnat läsas som båda. Inget uid får heta `flera` (`kravUid`).
 */
export const FLERASAMTAL = "flera";

/** Minst tre deltagare: den som startar och två till. Två personer är ett `personer`-samtal, som förut. */
export const MIN_FLERA_DELTAGARE = 3;

/**
 * Högst sex deltagare. Regeln prövar varje deltagares medlemskap med `get`, och Firestore räknar unika uppslag.
 * Sex ryms under taket tillsammans med skaparens eget medlemskap, och regelfilens vikt i lifehub.app (#1492).
 */
export const MAX_FLERA_DELTAGARE = 6;

/** Fälten ett samtal får bära. `deltagare` bara för `personer` och `agent`. */
export const SAMTALSFALT = /** @type {const} */ (["groupId", "slag", "deltagare", "skapad", "skapadAv"]);

/** (0.106.0, #386) Fälten ett ämne med agenten får bära utöver `SAMTALSFALT`, och de enda som får ändras efter skapelsen. */
export const AMNESFALT = /** @type {const} */ (["rubrik", "arkiverad"]);

/** Fälten ett meddelande får bära. */
export const MEDDELANDEFALT = /** @type {const} */ (["text", "av", "tid"]);

/**
 * Det ett meddelande får bära om en bilaga (0.80.0, #300): namn och typ, aldrig innehållet.
 * Filen ligger i sitt eget dokument. `namn` och `typ` skrivs i samma skrivning som meddelandet och kan inte
 * ändras efteråt (meddelandet uppdateras aldrig), så de kan inte glida isär från filen.
 */
export const BILAGEMARKEFALT = /** @type {const} */ (["namn", "typ"]);

/**
 * Avgränsaren i en trådbilagas nyckel, `<trådens id>~<meddelandets id>` (0.80.0, granskningen av PR 307).
 *
 * ⛔ TRÅDEN STÅR I SÖKVÄGEN. Regeln binder filen till sitt meddelande med `getAfter`, och för ett svar i en tråd ligger
 * meddelandet under `<tradar>/{tråd}/<meddelanden>/{id}`. Utan trådens id i nyckeln hade regeln inte kunnat hitta det.
 * Ett eget fält hade varit en uppgift till om samma sak (regel 2), och den hade gått att sätta fel.
 */
export const BILAGA_TRADSKILJE = "~";

/**
 * Nyckeln för ett meddelandes fil: meddelandets id, och för ett svar i en tråd `<tråd>~<id>`.
 * @param {string} mid @param {string} [trad]
 * @returns {string}
 */
export function bilagenyckel(mid, trad) {
  return trad ? `${trad}${BILAGA_TRADSKILJE}${mid}` : mid;
}

/**
 * Vilka som är med i samtalet: gruppens medlemmar i gruppchatten, och bara de två deltagarna i ett privat samtal
 * (0.80.0, granskningen av PR 307). En deltagare som saknas bland medlemmarna står kvar med sitt uid, så att panelen
 * inte visar färre än samtalet har.
 *
 * @template {{ userId: string }} M
 * @param {Pick<Samtal, "slag" | "deltagare"> | null | undefined} samtal
 * @param {ReadonlyArray<M> | null | undefined} medlemmar
 * @returns {Array<M | { userId: string }>}
 */
export function samtalsdeltagare(samtal, medlemmar) {
  const alla = [...(medlemmar ?? [])];
  // (0.215.0) Projektchatten: gruppens alla medlemmar, som gruppchatten. Projektets gäster är inga medlemmar och står inte här.
  if (!samtal || samtal.slag === "grupp" || samtal.slag === "projekt") return alla;
  return (samtal.deltagare ?? []).map((uid) => alla.find((m) => m.userId === uid) ?? { userId: uid });
}

/** Fältet på läst-raden. */
export const LASTFALT = /** @type {const} */ (["lastTill"]);

/** Tak för ett meddelandes text, i tecken. Regeln har samma tak, härlett härifrån. */
export const MAX_MEDDELANDE = 4000;

/**
 * Så nära taket visas räknaren, i tecken (de sista 500). Samma avstånd som SS (`chatLimits.js`). Bor här och inte i en vy (0.153.0, #460 punkt 7): chattens skrivfält och kommentarsfältet
 * (`OpsKommentarer`) räknar mot samma avstånd, och två konstanter med samma avsikt glider isär.
 */
export const RAKNARE_FRAN = 500;

/** Gruppchattens nyckeldel efter gruppen. */
export const GRUPPSAMTAL = "grupp";

/** Avgränsaren i samtalsnyckeln. Samma tecken som i medlemskapets nyckel. */
export const SAMTALSAVGRANSARE = "|";

/** Mottagarens slag på en post (ärende, meddelande). */
export const MOTTAGARSLAG = /** @type {const} */ (["grupp", "person", "agent"]);

/** @param {unknown} v @returns {string} */
const rensa = (v) => (typeof v === "string" ? v.trim() : "");

/**
 * @param {unknown} uid
 * @param {string} vem
 * @returns {string}
 */
function kravUid(uid, vem) {
  const u = rensa(uid);
  if (!u) throw new Error(`${vem}: ett uid krävs.`);
  if (u.includes(SAMTALSAVGRANSARE)) {
    // ⛔ Ett uid med avgränsaren gör nyckeln tvetydig: "a|b" och "c" ger samma nyckel som "a" och "b|c".
    throw new Error(`${vem}: uid "${u}" innehåller "${SAMTALSAVGRANSARE}", som är nyckelns avgränsare. Nyckeln hade blivit tvetydig.`);
  }
  // ⛔ (0.215.0) Ett uid som heter "projekt" hade gett ett personsamtal med en projektchatts nyckel, `<grupp>|projekt|<tagg>`.
  if (u === PROJEKTSAMTAL) throw new Error(`${vem}: uid "${u}" är projektchattens nyckeldel och kan inte vara en deltagare.`);
  // ⛔ (#1492) Ett uid som heter "flera" hade gett ett personsamtal samma form som ett samtal med tre eller fler.
  if (u === FLERASAMTAL) throw new Error(`${vem}: uid "${u}" är nyckeldelen för ett samtal med flera och kan inte vara en deltagare.`);
  if (u === GRUPPSAMTAL) throw new Error(`${vem}: uid "${u}" är gruppchattens nyckeldel och kan inte vara en deltagare.`);
  return u;
}

/**
 * (0.215.0) Projektets tagg i en projektchatts nyckel, eller ett fel. Samma form som projektets tagg och ett gästomfång (`PROJEKTTAGGFORM`).
 * @param {unknown} tagg @param {string} vem @returns {string}
 */
export function kravProjekttagg(tagg, vem) {
  if (typeof tagg !== "string" || !PROJEKTTAGGFORM.test(tagg)) throw new Error(`${vem}: projektets tagg ${JSON.stringify(tagg)} har fel form: gemener a-z, siffror och bindestreck, högst 24 tecken.`);
  return tagg;
}

/**
 * ⛔ Ett groupId med avgränsaren gör nyckeln tvetydig: "g|a" med paret b, c och "g" med "a|b", c. Felet sägs, det faller inte tyst
 * till en nyckel som läses baklänges till fel grupp (0.63.0, #263).
 * @param {string} groupId @param {string} vem
 */
function kravGruppUtanAvgransare(groupId, vem) {
  if (groupId.includes(SAMTALSAVGRANSARE)) {
    throw new Error(`${vem}: groupId "${groupId}" innehåller "${SAMTALSAVGRANSARE}", som är nyckelns avgränsare. Nyckeln hade blivit tvetydig.`);
  }
  // ⛔ (#946) En grupp som börjar med `~` hade gett ett personsamtal samma form som ett direktsamtal.
  if (groupId.startsWith("~")) throw new Error(`${vem}: groupId "${groupId}" börjar med "~", som är reserverat för direktsamtalen (${DIREKTSAMTAL}).`);
}

/**
 * Samtalets nyckel, härledd ur gruppen och deltagarna.
 *
 * @param {{ groupId: string, slag: "grupp" | "personer" | "agent" | "projekt" | "flera", deltagare?: ReadonlyArray<string>, amne?: string | null, tagg?: string }} d `amne` (0.106.0, #386): ett ämne med agenten, nyckelns fjärde del.
 *   `tagg` (0.215.0): projektets tagg, bara för `projekt` (`PROJEKTTAGGFORM`).
 * @returns {string}
 */
export function samtalsnyckel(d) {
  const groupId = rensa(d?.groupId);
  if (!groupId) throw new Error("samtalsnyckel: groupId krävs. Ett samtal hör alltid till en grupp.");
  kravGruppUtanAvgransare(groupId, "samtalsnyckel");
  if (d.slag !== "projekt" && d.tagg !== undefined) throw new Error("samtalsnyckel: tagg hör till ett projekts chatt (slag projekt).");
  if (d.slag === "projekt") {
    if (d.deltagare !== undefined) throw new Error("samtalsnyckel: projektchatten har inga deltagare. Vem som är med härleds ur gruppen och projektets gäster.");
    if (d.amne !== undefined && d.amne !== null) throw new Error("samtalsnyckel: projektchatten har inga ämnen.");
    return `${groupId}${SAMTALSAVGRANSARE}${PROJEKTSAMTAL}${SAMTALSAVGRANSARE}${kravProjekttagg(d.tagg, "samtalsnyckel")}`;
  }
  if (d.slag === "grupp") {
    if (d.amne !== undefined && d.amne !== null) throw new Error("samtalsnyckel: gruppchatten har inga ämnen. Ett ämne är ett samtal med agenten.");
    return `${groupId}${SAMTALSAVGRANSARE}${GRUPPSAMTAL}`;
  }
  if (d.slag === "flera") {
    if (d.amne !== undefined && d.amne !== null) throw new Error("samtalsnyckel: ett samtal med flera har inga ämnen.");
    return [groupId, FLERASAMTAL, ...sorteradeFlera(d.deltagare, "samtalsnyckel")].join(SAMTALSAVGRANSARE);
  }
  if (d.slag !== "personer" && d.slag !== "agent") {
    throw new Error(`samtalsnyckel: slaget "${d.slag}" finns inte. Giltiga: ${SAMTALSSLAG.join(", ")}.`);
  }
  const par = sorteradePar(d.deltagare, "samtalsnyckel");
  if (d.amne === undefined || d.amne === null) return [groupId, ...par].join(SAMTALSAVGRANSARE);
  // ⛔ BARA AGENTEN HAR ÄMNEN (0.106.0, #386 skiva 2). Två personer har ett samtal per par, som förut.
  if (d.slag !== "agent") throw new Error("samtalsnyckel: bara ett samtal med agenten har ämnen. Två personer har ett samtal per par.");
  return [groupId, ...par, kravAmne(d.amne, "samtalsnyckel")].join(SAMTALSAVGRANSARE);
}

/*
 * ══ ⛔ SAMTAL PER ÄMNE MED AGENTEN (0.106.0, #386 skiva 2) ═══════════════════════════════════════════════════════════════════
 *
 * CP 2026-10-14: "det är bra att kunna skapa trådar i chatten. Så en konversation med agenten inte kluddar ner en annan." Före
 * 0.106.0 fanns ETT samtal per person, agent och grupp, och varje fråga hamnade i samma historik, som agenten läste som sin.
 *
 * ⛔ ETT ÄMNE ÄR ETT EGET SAMTAL AV SLAGET `agent`, MED EN FJÄRDE DEL I NYCKELN, inte en tråd under agentsamtalet:
 *
 *   <groupId>|<a>|<b>              det befintliga agentsamtalet, står kvar som det första ämnet (ingen migrering)
 *   <groupId>|<a>|<b>|<ämnesid>    ett nytt ämne
 *
 * Trådar har med avsikt varken läsmärke eller notis, och kräver ett rotmeddelande i huvudflödet. Ett samtal per ämne får allt som
 * redan finns: läsmärke, olästa, notis, tystnad, bilagor, reaktioner, fästa, citat, sök, agentens status och stopp. Ingen ny
 * samling och ingen ny läsregel: `opsFarLasaSamtal` gäller per dokument och bryr sig inte om nyckelns form.
 *
 * ⛔ INGEN `amne`-KOLUMN. Ämnets id står i nyckeln, på samma sätt som trådens id ÄR rotmeddelandets id (regel 2).
 *
 * ⛔ UNIKHETEN KOMMER UR NYCKELN, INTE UR EN FRÅGA FÖRE. Slumpdelen gör en krock osannolik, och sker den ändå är skapelsen en
 * uppdatering som rör mer än `rubrik` och `arkiverad`, och regeln nekar den.
 *
 * ⛔ ETT ÄMNE SKAPAS MED SITT FÖRSTA MEDDELANDE, inte när man trycker Nytt samtal, samma princip som trådarna: ett Nytt samtal som
 * ångras lämnar inget tomt ämne.
 *
 * ⛔ TVÅ FRIVILLIGA FÄLT PÅ SAMTALET, OCH BARA PÅ AGENTENS:
 *   - `rubrik`: bara när agenten (appens server, Admin SDK) eller personen SATT en. Saknas den visas `amnesrubrik` ur de första
 *     meddelandena, med samma regel som trådarnas namn (`autonamn`). Det härledda lagras aldrig.
 *   - `arkiverad`: `true` när personen arkiverat ämnet. Ett agentsamtal har exakt EN människa, så samtalets eget fält är personens val.
 *     Översikten hoppar över ett arkiverat ämne INNAN den läser dess meddelanden, så det kostar noll läsningar.
 */

/**
 * Ämnesids form: `a_` och sedan små bokstäver, siffror och understreck, högst 40 tecken, och därmed aldrig nyckelns avgränsare.
 * Regeln har samma uttryck.
 *
 * ⛔ PREFIXET `a_` ÄR EN AVGRÄNSNING, INTE PYNT. Utan det hade "g|a|b|c" varit ett giltigt ämne ("c" i gruppen g), och en nyckel
 * som `samtalsnyckel` aldrig skrivit hade lästs baklänges som ett samtal (provet i samtal.test.js från 0.63.0, #263, föll på det).
 */
export const AMNES_FORM = /^a_[a-z0-9_]{1,38}$/;

/** Regeluttrycket för ämnets id, utan ankare: reglernas `matches` kräver alltid hela strängen. Härlett ur `AMNES_FORM`. */
export const AMNES_REGEL = AMNES_FORM.source.replace(/^\^/, "").replace(/\$$/, "");

/** Tak för en ämnesrubrik, i tecken. Samma tak som trådens namn, och regeln har samma tal. */
export const MAX_AMNESRUBRIK = 80;

/** Rubriken när inget meddelande har någon text kvar efter rensningen. Utskriven, inte tom (regel 5). */
export const NAMNLOST_AMNE = "Samtal utan text";

/**
 * @param {unknown} amne @param {string} vem
 * @returns {string}
 */
export function kravAmne(amne, vem = "kravAmne") {
  const a = typeof amne === "string" ? amne : "";
  if (!AMNES_FORM.test(a)) {
    throw new Error(`${vem}: ämnet ${JSON.stringify(amne)} är inget ämnesid. Formen är "a_" och sedan små bokstäver, siffror och understreck, högst 40 tecken: avgränsaren "${SAMTALSAVGRANSARE}" hade gjort nyckeln tvetydig.`);
  }
  return a;
}

/**
 * Ett nytt ämnesid: "a_", tiden i base36, "_" och slump i base36. Samma mönster som meddelandenas id i källan.
 * @param {number} [tid]
 * @returns {string}
 */
export function nyttAmnesId(tid = Date.now()) {
  const slump = globalThis.crypto.getRandomValues(new Uint32Array(2));
  return kravAmne(`a_${tid.toString(36)}_${slump[0].toString(36)}${slump[1].toString(36)}`.slice(0, 40), "nyttAmnesId");
}

/**
 * Ämnets id ur ett samtals id, eller `null` när samtalet inte är ett ämne (gruppchatten, ett personsamtal, det första agentsamtalet).
 * @param {unknown} sid
 * @returns {string | null}
 */
export function amnesId(sid) {
  if (typeof sid !== "string") return null;
  const delar = sid.split(SAMTALSAVGRANSARE);
  return delar.length === 4 && AMNES_FORM.test(delar[3]) ? delar[3] : null;
}

/**
 * Agentens samtal i par-nyckeln, utan ämnet: det alla ämnen med samma person och agent delar. Gruppchatten och ett personsamtal ger sig själva.
 * @param {string} sid
 * @returns {string}
 */
export function parnyckel(sid) {
  return amnesId(sid) ? sid.split(SAMTALSAVGRANSARE).slice(0, 3).join(SAMTALSAVGRANSARE) : sid;
}

/**
 * En rubrik någon satt, eller `null` för att gå tillbaka till den härledda. Kastar när den är för lång.
 * @param {unknown} rubrik @param {string} [vem]
 * @returns {string | null}
 */
export function kravAmnesrubrik(rubrik, vem = "kravAmnesrubrik") {
  if (rubrik === null || rubrik === undefined) return null;
  if (typeof rubrik !== "string") throw new Error(`${vem}: rubriken är text.`);
  const r = rubrik.trim().replace(/\s+/g, " ");
  if (!r) return null;
  if (r.length > MAX_AMNESRUBRIK) throw new Error(`${vem}: rubriken är ${r.length} tecken, taket är ${MAX_AMNESRUBRIK}.`);
  return r;
}

/**
 * Rubriken som visas för ett ämne: den som sattes, annars den härledda ur de första meddelandena (`autonamn`, samma regel som
 * trådarna). ⛔ ETT HEM: vyn och appens agent läser samma funktion, så att agenten och personen kallar ämnet samma sak.
 * @param {{ rubrik?: unknown } | null | undefined} samtal
 * @param {ReadonlyArray<{ text?: unknown }>} meddelanden De första meddelandena, äldst först.
 * @param {string} [tom] Rubriken när ingen text finns. Förval `NAMNLOST_AMNE`.
 * @returns {string}
 */
export function amnesrubrik(samtal, meddelanden, tom = NAMNLOST_AMNE) {
  const satt = typeof samtal?.rubrik === "string" ? samtal.rubrik.trim() : "";
  if (satt) return satt.slice(0, MAX_AMNESRUBRIK);
  const harText = (meddelanden ?? []).some((m) => rensaForNamn(m?.text));
  return harText ? autonamn(meddelanden) : tom;
}

/**
 * @param {unknown} deltagare
 * @param {string} vem
 * @returns {[string, string]}
 */
function sorteradePar(deltagare, vem) {
  if (!Array.isArray(deltagare) || deltagare.length !== 2) {
    throw new Error(`${vem}: exakt två deltagare krävs. Regeln kan bara kontrollera nyckeln för ett par, se filhuvudet i samtal.js.`);
  }
  const a = kravUid(deltagare[0], vem);
  const b = kravUid(deltagare[1], vem);
  if (a === b) throw new Error(`${vem}: samma person två gånger är inget samtal.`);
  // ⛔ Samma jämförelse som regelns `<` på strängar: kodpunktsordning, inte localeCompare.
  return a < b ? [a, b] : [b, a];
}

/**
 * Deltagarna i ett samtal med tre eller fler, sorterade som regelns `<`.
 * @param {unknown} deltagare
 * @param {string} vem
 * @returns {string[]}
 */
export function sorteradeFlera(deltagare, vem = "sorteradeFlera") {
  if (!Array.isArray(deltagare) || deltagare.length < MIN_FLERA_DELTAGARE) {
    throw new Error(`${vem}: minst ${MIN_FLERA_DELTAGARE} deltagare krävs i ett samtal med flera.`);
  }
  if (deltagare.length > MAX_FLERA_DELTAGARE) {
    throw new Error(`${vem}: högst ${MAX_FLERA_DELTAGARE} deltagare i ett samtal med flera.`);
  }
  const ut = deltagare.map((u) => kravUid(u, vem));
  const sedda = new Set(ut);
  if (sedda.size !== ut.length) throw new Error(`${vem}: samma person två gånger är inget samtal.`);
  return [...ut].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * Namnet som visas för ett samtal med flera: det satta namnet, annars de andra deltagarnas namn, som i skissen (#1492).
 * @param {{ slag?: unknown, rubrik?: unknown, deltagare?: ReadonlyArray<string> } | null | undefined} samtal
 * @param {string} uid
 * @param {(uid: string) => string} namnFor
 * @returns {string}
 */
export function fleraSamtalsnamn(samtal, uid, namnFor) {
  const satt = typeof samtal?.rubrik === "string" ? samtal.rubrik.trim() : "";
  if (satt) return satt.slice(0, MAX_AMNESRUBRIK);
  const andra = (samtal?.deltagare ?? []).filter((d) => d !== uid);
  return andra.map((d) => namnFor(d)).filter(Boolean).join(", ");
}

/**
 * @typedef {object} Samtal
 * @property {string} id
 * @property {string} groupId
 * @property {"grupp" | "personer" | "agent" | "projekt" | "flera"} slag
 * @property {ReadonlyArray<string>} [deltagare] Sorterade. `personer`, `agent` och `flera`.
 * @property {number} skapad Millisekunder sedan 1970.
 * @property {string} skapadAv
 * @property {string} [rubrik] (0.106.0) På ett agentsamtal, och (#1492) på ett samtal med flera, bara när någon satt en.
 * @property {boolean} [arkiverad] (0.106.0) Bara på ett agentsamtal, när personen arkiverat ämnet.
 */

/**
 * Bygger ett samtal, eller kastar med skälet.
 *
 * `amne` (0.106.0, #386): ett nytt ämne med agenten, id:t i nyckelns fjärde del. Det lagras inte som fält. `rubrik`: bara för ett ämne.
 *
 * @param {{ groupId: string, slag: string, deltagare?: ReadonlyArray<string>, skapad?: number, skapadAv: string, amne?: string | null, rubrik?: string | null, tagg?: string }} d
 * @returns {Samtal}
 */
export function byggSamtal(d) {
  const groupId = rensa(d?.groupId);
  if (!groupId) throw new Error("byggSamtal: groupId krävs.");
  const slag = rensa(d.slag);
  if (!(/** @type {readonly string[]} */ (SAMTALSSLAG).includes(slag))) {
    throw new Error(`byggSamtal: slaget "${d.slag}" finns inte. Giltiga: ${SAMTALSSLAG.join(", ")}.`);
  }
  const skapadAv = kravUid(d.skapadAv, "byggSamtal");
  const skapad = d.skapad ?? Date.now();
  if (!Number.isInteger(skapad)) throw new Error("byggSamtal: skapad är millisekunder, ett heltal.");
  if (slag === "projekt") {
    // ⛔ (0.215.0) Taggen står i nyckeln och inte som fält (regel 2), som trådens id och ämnets id.
    if (d.deltagare !== undefined) throw new Error("byggSamtal: projektchatten har inga deltagare. Gruppens medlemmar och projektets gäster är med, och en lista hade varit en andra sanning.");
    const tagg = kravProjekttagg(/** @type {any} */ (d).tagg, "byggSamtal");
    const s = { groupId, slag: /** @type {const} */ ("projekt"), skapad, skapadAv };
    return Object.freeze({ id: samtalsnyckel({ ...s, tagg }), ...s });
  }
  if (/** @type {any} */ (d).tagg !== undefined) throw new Error("byggSamtal: tagg hör till ett projekts chatt (slag projekt).");
  if (slag === "grupp") {
    if (d.deltagare !== undefined) {
      throw new Error("byggSamtal: gruppchatten har inga deltagare. Alla aktiva medlemmar deltar, och en lista hade varit en andra sanning om vilka det är.");
    }
    const s = { groupId, slag: /** @type {const} */ ("grupp"), skapad, skapadAv };
    return Object.freeze({ id: samtalsnyckel(s), ...s });
  }
  if (slag === "flera") {
    if (d.amne !== undefined && d.amne !== null) throw new Error("byggSamtal: ett samtal med flera har inga ämnen.");
    const deltagare = sorteradeFlera(d.deltagare, "byggSamtal");
    if (!deltagare.includes(skapadAv)) throw new Error("byggSamtal: den som skapar ett samtal med flera måste vara en av deltagarna.");
    const rubrik = kravAmnesrubrik(d.rubrik, "byggSamtal");
    const s = { groupId, slag: /** @type {const} */ ("flera"), deltagare: Object.freeze(deltagare), skapad, skapadAv, ...(rubrik ? { rubrik } : {}) };
    return Object.freeze({ id: samtalsnyckel(s), ...s });
  }
  const deltagare = sorteradePar(d.deltagare, "byggSamtal");
  if (!deltagare.includes(skapadAv)) {
    throw new Error("byggSamtal: den som skapar ett privat samtal måste vara en av deltagarna.");
  }
  const amne = d.amne === undefined || d.amne === null ? null : kravAmne(d.amne, "byggSamtal");
  if (amne && slag !== "agent") throw new Error("byggSamtal: bara ett samtal med agenten har ämnen.");
  const rubrik = kravAmnesrubrik(d.rubrik, "byggSamtal");
  if (rubrik && !amne) throw new Error("byggSamtal: en rubrik sätts på ett nytt ämne, inte på det första agentsamtalet eller ett personsamtal.");
  const s = { groupId, slag: /** @type {"personer" | "agent"} */ (slag), deltagare: Object.freeze(deltagare), skapad, skapadAv, ...(rubrik ? { rubrik } : {}) };
  return Object.freeze({ id: samtalsnyckel({ ...s, amne }), ...s });
}

/**
 * @typedef {object} Meddelande
 * @property {string} [id]
 * @property {string} text
 * @property {string} av Avsändarens uid.
 * @property {number} tid Millisekunder sedan 1970.
 * @property {import("./skapare.js").Via} [via] (0.135.0, lifehub.app#409) Skrivet av en personlig API-nyckel åt `av`. Bara servern skriver det (Admin SDK): `MEDDELANDEFALT` har det inte, så meddelanderegelns `hasOnly` nekar en klient. Vyn ritar "Miranda via Byggagent".
 * @property {ReadonlyArray<string>} [namner] (chattens nattskiva) Vilka som nämns: uid:n, eller `["alla"]`.
 * @property {string} [svarPa] (chattens nattskiva) Meddelandet som besvaras med citat, i samma samtal.
 * @property {import("./file.js").Bilaga | { namn: string, typ: string }} [bilaga] `byggMeddelande` bär hela filen, så att källan kan dela den.
 *   Det som lagras på meddelandet (0.80.0, #300) är bara `{ namn, typ }`. Filen läses med `lasBilaga`.
 * @property {true} [omrostning] (cllp/lifehub.app#438 skiva 1) Meddelandet är en omröstning, och `text` är frågan. Se `byggOmrostningsmeddelande`.
 * @property {number} [redigerad] (cllp/lifehub.app#1156, A03) När avsändaren senast redigerade texten, i millisekunder. ⛔ BARA SERVERN SKRIVER DET (Admin SDK), som `via`:
 *   fältet står varken i `MEDDELANDEFALT` eller i reglernas fältlistor, och meddelandets regel står kvar på `update: if false`, så en klient nekas. Originalet sparar
 *   servern utanför meddelandet, läsbart bara för servern. Vyn ritar "(redigerat)". Se `kanRedigeras`.
 */

/**
 * Hur länge efter sin `tid` ett meddelande går att redigera (cllp/lifehub.app#1156, A03), i millisekunder: 15 minuter.
 *
 * ⛔ CP 2026-12-08, svaret på fråga 1: 15 minuter, så att ett svar aldrig hamnar under en text som ändrats efteråt. Ett meddelande har
 * hittills varit exakt det som sades, och fönstret håller ändringen nära sägandet.
 */
export const REDIGERINGSFONSTER = 15 * 60 * 1000;

/**
 * Om `uid` får redigera meddelandet `m` vid tiden `nu` (cllp/lifehub.app#1156, A03). En regel och ett hem: vyn visar Redigera på den,
 * och appens server ska pröva samma sak mot det LAGRADE meddelandet innan den skriver, aldrig mot det klienten skickar.
 *
 * ⛔ BARA DET EGNA TEXTMEDDELANDET, INOM FÖNSTRET. CP 2026-12-08, svaren på fråga 1 till 3: avsändaren själv (`av`), inom
 * `REDIGERINGSFONSTER` från `tid`, och admin får inte redigera andras. Ett meddelande med bilaga eller en omröstning redigeras inte:
 * filen och alternativen är bundna till det som sades.
 *
 * @param {Meddelande | null | undefined} m
 * @param {string} uid
 * @param {number} [nu] Millisekunder. Förval `Date.now()`.
 * @returns {boolean}
 */
export function kanRedigeras(m, uid, nu = Date.now()) {
  if (!m || typeof uid !== "string" || uid === "" || m.av !== uid) return false;
  if (typeof m.text !== "string" || m.text.trim() === "") return false;
  if (m.bilaga || m.omrostning) return false;
  if (typeof m.tid !== "number" || !Number.isFinite(m.tid)) return false;
  return nu - m.tid < REDIGERINGSFONSTER;
}

/**
 * Bygger ett meddelande, eller kastar med skälet.
 *
 * `namner` (chattens nattskiva, omnämnanden): uid:n eller `["alla"]`, se `kravNamner`. Utelämnat eller tomt ger ett meddelande
 * med exakt de tre fälten, som förut.
 *
 * `svarPa` (chattens nattskiva, citat): id:t på meddelandet som besvaras, i samma samtal. Citatet härleds vid ritning, se
 * filhuvudet för citaten längre ned.
 *
 * `bilaga` (0.77.0, #292): samma form som en kommentars bilaga, prövad med `kommentarbilagaFel` (ett ställe, inte två).
 * Med en bilaga får texten vara tom: en skärmbild är ett meddelande. Utan bilaga kastar en tom text som förut, och ett
 * meddelande utan bilaga bär inte fältet.
 *
 * `via` (0.135.0, lifehub.app#409): `{ nyckelId, namn }` när en personlig API-nyckel skriver åt `av`. ⛔ BARA FÖR SERVERN. Fältet står inte i
 * `MEDDELANDEFALT` och klientkällan (`samtalskalla`) skickar det aldrig vidare, så en klient som försöker nekas av reglerna. Formen prövas
 * med `byggVia` (kastar). Utelämnat är resultatet exakt det förra.
 *
 * `omrostning` (cllp/lifehub.app#438 skiva 1): `true` gör meddelandet till en omröstning. Texten ÄR frågan, och prövas då hårdare: en rad om
 * högst `MAX_FRAGA` tecken utan dolda tecken (`kravOmrostningstext`), och ingen bilaga. Alternativen och rösterna bor bredvid meddelandet, se
 * `byggOmrostningsmeddelande`. Utelämnat är resultatet exakt det förra.
 *
 * @param {{ text: string, av: string, tid?: number, namner?: ReadonlyArray<string> | null, svarPa?: string | null, bilaga?: import("./file.js").Bilaga | null, via?: { nyckelId: string, namn: string } | null, omrostning?: boolean | null }} d
 * @returns {Meddelande}
 */
export function byggMeddelande(d) {
  const bilaga = d?.bilaga === undefined || d?.bilaga === null ? null : d.bilaga;
  const omrostning = d?.omrostning === undefined || d?.omrostning === null || d?.omrostning === false ? false : d.omrostning;
  if (omrostning !== false && omrostning !== true) throw new Error("byggMeddelande: omrostning är true eller utelämnat.");
  if (omrostning && bilaga) throw new Error("byggMeddelande: en omröstning bär ingen bilaga. Kortet ritar frågan och alternativen, och en fil hade inte syntes någonstans.");
  const text = omrostning ? kravOmrostningstext(d?.text, MAX_FRAGA, "byggMeddelande: frågan") : rensa(d?.text);
  if (!text && !bilaga) throw new Error("byggMeddelande: texten är tom. Ett tomt meddelande är en avisering om ingenting.");
  if (text.length > MAX_MEDDELANDE) throw new Error(`byggMeddelande: texten är ${text.length} tecken, taket är ${MAX_MEDDELANDE}.`);
  if (bilaga) {
    const fel = kommentarbilagaFel(bilaga);
    if (fel) throw new Error(`byggMeddelande: ${fel}`);
  }
  const av = kravUid(d.av, "byggMeddelande");
  const tid = d.tid ?? Date.now();
  if (!Number.isInteger(tid)) throw new Error("byggMeddelande: tid är millisekunder, ett heltal.");
  const namner = kravNamner(d.namner, "byggMeddelande");
  const svarPa = d.svarPa === undefined || d.svarPa === null ? null : kravMid(d.svarPa, "byggMeddelande");
  const via = d.via === undefined || d.via === null ? null : byggVia(d.via);
  return Object.freeze({ text, av, tid, ...(via ? { via } : {}), ...(namner ? { namner } : {}), ...(svarPa ? { svarPa } : {}), ...(bilaga ? { bilaga: { ...bilaga } } : {}), ...(omrostning ? { omrostning: true } : {}) });
}

/**
 * Antalet olästa i ett samtal: meddelanden efter `lastTill` som någon ANNAN skrev.
 *
 * ⛔ EGNA MEDDELANDEN ÄR ALDRIG OLÄSTA. Den som just skrev något ska inte få en etta på sin egen ingång.
 *
 * @param {ReadonlyArray<{ av: string, tid: number }>} meddelanden
 * @param {number | null | undefined} lastTill
 * @param {string} uid
 * @returns {number}
 */
export function olastaI(meddelanden, lastTill, uid) {
  const grans = typeof lastTill === "number" ? lastTill : 0;
  let n = 0;
  for (const m of meddelanden ?? []) if (m && m.av !== uid && m.tid > grans) n += 1;
  return n;
}

/**
 * Den andra deltagaren i ett privat samtal, eller `null` i gruppchatten.
 *
 * @param {Pick<Samtal, "slag" | "deltagare">} samtal
 * @param {string} uid
 * @returns {string | null}
 */
export function motpart(samtal, uid) {
  if (!samtal || samtal.slag === "grupp" || samtal.slag === "projekt" || samtal.slag === "flera") return null;
  return (samtal.deltagare ?? []).find((d) => d !== uid) ?? null;
}

/**
 * Läser nyckeln baklänges: vilken grupp och vilka deltagare ett samtals id betyder (0.63.0, #263). Inverterar `samtalsnyckel`.
 *
 * ⛔ VARFÖR. Ett valt samtal (ur adressen, eller nyss öppnat med `oppnaPrivat`) ska ritas innan inkorgen hunnit läsa in det.
 * Nyckeln BÄR redan gruppen och paret, eftersom den är härledd ur dem (filhuvudet), så tråden kan ritas på id:t utan en
 * läsning och utan en kopia någonstans. Slaget `personer` eller `agent` avgörs av vem paret är, och det vet bara den som
 * har medlemmarna: därför lämnas det åt anroparen.
 *
 * Med `groupId` (gruppen man läser i) kastar den när gruppen själv bär avgränsaren: då går ingen nyckel i gruppen att läsa
 * baklänges, och det är ett fel i anroparen, inte ett id som inte är ett samtal.
 *
 * @param {unknown} id
 * @param {string | null} [groupId]
 * (0.106.0, #386) En nyckel med fyra delar är ett ämne med agenten: `{ groupId, deltagare, amne }`. Slaget är då alltid `agent`.
 *
 * (0.215.0) `<grupp>|projekt|<tagg>` är ett projekts chatt: `{ groupId, slag: "projekt", tagg }`. Prövas FÖRE paret: ett par sorteras, och "projekt" kommer före en tagg som börjar på q till z.
 *
 * @returns {{ groupId: string, slag: "grupp" } | { groupId: string, slag: "projekt", tagg: string } | { groupId: string, slag: "flera", deltagare: string[] } | { groupId: string, deltagare: [string, string], amne?: string } | null} `null` när id:t inte är en samtalsnyckel.
 */
export function delaSamtalsnyckel(id, groupId) {
  if (typeof groupId === "string") kravGruppUtanAvgransare(groupId, "delaSamtalsnyckel");
  if (typeof id !== "string") return null;
  const delar = id.split(SAMTALSAVGRANSARE);
  if (delar.some((d) => d.trim() === "" || d !== d.trim())) return null;
  // (#946) En nyckel som börjar med `~` är ett direktsamtal, eller ingenting, och hör inte till någon grupp. Den läses med `delaDirektnyckel`.
  if (delar[0].startsWith("~")) return null;
  if (delar.length === 2 && delar[1] === GRUPPSAMTAL) return { groupId: delar[0], slag: "grupp" };
  if (delar[1] === PROJEKTSAMTAL) return delar.length === 3 && PROJEKTTAGGFORM.test(delar[2]) ? { groupId: delar[0], slag: "projekt", tagg: delar[2] } : null;
  if (delar[1] === FLERASAMTAL) {
    const deltagare = delar.slice(2);
    if (deltagare.length < MIN_FLERA_DELTAGARE || deltagare.length > MAX_FLERA_DELTAGARE) return null;
    if (new Set(deltagare).size !== deltagare.length) return null;
    for (let i = 1; i < deltagare.length; i += 1) if (!(deltagare[i - 1] < deltagare[i])) return null;
    if (deltagare.some((u) => u === FLERASAMTAL || u === GRUPPSAMTAL || u === PROJEKTSAMTAL || u.includes(SAMTALSAVGRANSARE))) return null;
    return { groupId: delar[0], slag: "flera", deltagare };
  }
  if ((delar.length !== 3 && delar.length !== 4) || delar[1] === delar[2]) return null;
  // ⛔ Bara en nyckel som `samtalsnyckel` hade kunnat skriva: paret sorterat. Annars är det inget samtals id.
  if (!(delar[1] < delar[2])) return null;
  if (delar.length === 4) return AMNES_FORM.test(delar[3]) ? { groupId: delar[0], deltagare: [delar[1], delar[2]], amne: delar[3] } : null;
  return { groupId: delar[0], deltagare: [delar[1], delar[2]] };
}

/**
 * (#946) Ett direktsamtal: två personer, ingen grupp. Skapas bara av appens server (se `DIREKTSAMTAL`).
 * @typedef {object} DirektSamtal
 * @property {string} id `~direkt|<a>|<b>`
 * @property {"direkt"} slag
 * @property {ReadonlyArray<string>} deltagare De två, sorterade.
 * @property {number} skapad
 * @property {string} skapadAv En av de två.
 */

/**
 * (#946) Direktsamtalets nyckel: `~direkt|<a>|<b>`, med paret sorterat, så att samma två alltid får samma nyckel.
 * @param {ReadonlyArray<string>} deltagare
 * @returns {string}
 */
export function direktnyckel(deltagare) {
  return [DIREKTSAMTAL, ...sorteradePar(deltagare, "direktnyckel")].join(SAMTALSAVGRANSARE);
}

/**
 * (#946) Ett direktsamtal att spara, med nyckeln som id. Den som skapar det är en av de två.
 * @param {{ deltagare: ReadonlyArray<string>, skapadAv: string, skapad?: number }} d
 * @returns {Readonly<DirektSamtal>}
 */
export function byggDirektsamtal(d) {
  const okanda = Object.keys(d ?? {}).filter((k) => k !== "deltagare" && k !== "skapadAv" && k !== "skapad");
  if (okanda.length > 0) throw new Error(`byggDirektsamtal: fälten ${okanda.join(", ")} hör inte till ett direktsamtal. Det har ingen grupp, inget ämne och ingen tagg.`);
  const skapadAv = kravUid(d.skapadAv, "byggDirektsamtal");
  const skapad = d.skapad ?? Date.now();
  if (!Number.isInteger(skapad)) throw new Error("byggDirektsamtal: skapad är millisekunder, ett heltal.");
  const deltagare = sorteradePar(d.deltagare, "byggDirektsamtal");
  if (!deltagare.includes(skapadAv)) throw new Error("byggDirektsamtal: den som skapar ett direktsamtal måste vara en av deltagarna.");
  return Object.freeze({ id: direktnyckel(deltagare), slag: /** @type {const} */ ("direkt"), deltagare: Object.freeze(deltagare), skapad, skapadAv });
}

/**
 * (#946) Ett direktsamtals två deltagare ur nyckeln `~direkt|<a>|<b>`, eller `null` när id:t inte är ett direktsamtal. Paret måste vara sorterat,
 * som `direktnyckel` skriver det.
 * @param {unknown} id
 * @returns {{ slag: "direkt", deltagare: [string, string] } | null}
 */
export function delaDirektnyckel(id) {
  if (typeof id !== "string") return null;
  const delar = id.split(SAMTALSAVGRANSARE);
  if (delar.length !== 3 || delar[0] !== DIREKTSAMTAL || delar.some((d) => d.trim() === "" || d !== d.trim())) return null;
  return delar[1] < delar[2] ? { slag: "direkt", deltagare: [delar[1], delar[2]] } : null;
}

/**
 * (0.215.0) Projektets tagg ur en projektchatts nyckel, eller `null` när nyckeln inte är en projektchatt.
 * @param {unknown} sid @param {string} [groupId]
 * @returns {string | null}
 */
export function projekttaggUr(sid, groupId) {
  const d = delaSamtalsnyckel(sid, groupId);
  return d && "tagg" in d ? d.tagg : null;
}

/**
 * Ett kort utdrag av en text, för inkorgens rad och för notisen. Härlett, aldrig lagrat (se filhuvudet).
 *
 * @param {string} text
 * @param {number} [max]
 * @returns {string}
 */
export function utdrag(text, max = 80) {
  // ⛔ Utan markdownens tecken (`markdownSomText`): det som är fetstil i bubblan är inte två stjärnor i listan, i citatet eller i
  // fästraden (granskningen av PR 286).
  const t = rensa(markdownSomText(rensa(text))).replace(/\s+/g, " ");
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

/**
 * Texten som visas för ett meddelande: utdraget av texten, annars bilagans namn.
 *
 * ⛔ ETT STÄLLE (0.80.0, #300). Bubblan, citatet, fästraden och `samtalsnotiser` läser samma funktion. Notisen tog
 * förut bara `utdrag(text)`, så ett meddelande som bara var en fil blev en tom notis. En bilaga utan namn (en rad
 * som inte gått genom `byggMeddelande`) syns som "Bilaga", inte som en tom sträng: tomt och ostält ska gå att skilja.
 *
 * @param {{ text?: string, bilaga?: { namn?: string } | null } | null | undefined} m
 * @param {number} [max]
 * @returns {string}
 */
export function synligText(m, max = 80) {
  if (!m) return "";
  const text = utdrag(typeof m.text === "string" ? m.text : "", max);
  if (text) return text;
  const namn = m.bilaga && typeof m.bilaga.namn === "string" ? utdrag(m.bilaga.namn, max) : "";
  if (namn) return namn;
  return m.bilaga ? "Bilaga" : "";
}

/**
 * @typedef {{ slag: "grupp" } | { slag: "person", uid: string } | { slag: "agent", uid?: string }} Mottagare
 */

/**
 * Bygger en mottagare, eller kastar med skälet (#182).
 *
 * ⛔ FORMEN ÄR RAMVERKETS, SAMLINGEN ÄR APPENS. Appens ärenden ligger i appens samling och appen skriver deras
 * regler. Formen `{ slag, uid? }` är densamma överallt, så att en inkorg som visar "Till mig" läser samma fält
 * oavsett vilken app den står i.
 *
 * Med `medlemmar` (rader ur medlemskapen) prövas också att en person är en aktiv medlem av typen `person` och att
 * en agent med uid är en aktiv medlem av typen `agent`. Utan dem prövas bara formen.
 *
 * @param {unknown} m
 * @param {ReadonlyArray<{ userId: string, typ?: string, status?: string }>} [medlemmar]
 * @returns {Mottagare}
 */
export function byggMottagare(m, medlemmar) {
  const rad = /** @type {Record<string, unknown>} */ (m && typeof m === "object" ? m : {});
  const slag = rensa(rad.slag);
  if (!(/** @type {readonly string[]} */ (MOTTAGARSLAG).includes(slag))) {
    throw new Error(`byggMottagare: slaget "${rad.slag}" finns inte. Giltiga: ${MOTTAGARSLAG.join(", ")}.`);
  }
  const okanda = Object.keys(rad).filter((k) => k !== "slag" && k !== "uid");
  if (okanda.length) throw new Error(`byggMottagare: okända fält ${okanda.join(", ")}. Formen är { slag, uid? }.`);
  if (slag === "grupp") {
    if (rad.uid !== undefined) throw new Error("byggMottagare: en mottagare av slaget grupp har inget uid. Hela gruppen är mottagaren.");
    return Object.freeze({ slag: "grupp" });
  }
  const uid = rad.uid === undefined && slag === "agent" ? "" : rensa(rad.uid);
  if (slag === "person" && !uid) throw new Error("byggMottagare: en mottagare av slaget person kräver uid.");
  if (medlemmar && uid) {
    const typ = slag === "person" ? "person" : "agent";
    const finns = medlemmar.some((x) => x && x.userId === uid && (x.status ?? "aktiv") === "aktiv" && (x.typ ?? "person") === typ);
    if (!finns) throw new Error(`byggMottagare: "${uid}" är inte en aktiv medlem av typen ${typ} i gruppen.`);
  }
  return Object.freeze(slag === "person" ? { slag: "person", uid } : uid ? { slag: "agent", uid } : { slag: "agent" });
}

/**
 * @typedef {Mottagare | { slag: "gast", gastId: string, namn: string }} Arendemottagare
 */

/** Mottagarens slag på ett ÄRENDE: de på ett meddelande plus `gast` (skiva 3, cllp/lifehub.app#389). */
export const ARENDEMOTTAGARSLAG = /** @type {const} */ ([...MOTTAGARSLAG, "gast"]);

/**
 * Bygger mottagaren på ett ärende, eller kastar med skälet (skiva 3). Samma som `byggMottagare` plus slaget `gast`: `{ slag: "gast", gastId, namn }`.
 *
 * ⛔ ETT MEDDELANDE FÅR INGEN GÄST. `byggMottagare` är meddelandets och kastar fortfarande på slaget `gast`: ett privat samtal med en gäst finns inte (gästen når bara servern, aldrig en samtalsrad). Det
 * är bara ett ärende som kan ha en gäst som ansvarig, och bara med den här funktionen. Med `gaster` (tjänstens `levandeGaster().gaster`) prövas att gästen har en levande gruppinbjudan.
 *
 * @param {unknown} m
 * @param {{ medlemmar?: ReadonlyArray<{ userId: string, typ?: string, status?: string }>, gaster?: ReadonlyArray<{ gastId: string }> }} [kalla]
 * @returns {Arendemottagare}
 */
export function byggArendemottagare(m, kalla = {}) {
  const rad = /** @type {Record<string, unknown>} */ (m && typeof m === "object" ? m : {});
  if (rad.slag === "gast") return byggGastMottagare(rad, kalla.gaster);
  return byggMottagare(m, kalla.medlemmar);
}

/*
 * ══ ⛔ TRÅDAR I GRUPPCHATTEN (0.68.0, cllp/lifehub.app#60) ══════════════════════════════════════════════════════
 *
 * CP 2026-10-06: "Vore ju snyggt om gruppen i gruppchatt kan starta en tråd och när som helst blanda in en agent som är
 * med i tråden för alla." Före det fanns ett enda flöde per grupp, och fem spår i samma flöde gav kopplingar mellan
 * spåren som inte hade uppstått om de legat isär. Tråden är GRUPPENS: vem som helst i gruppen startar den ur ett
 * meddelande, och den syns för hela gruppen.
 *
 *   <samtal>/{sid}/<tradar>/{tid}                       tråden: { skapad, skapadAv, namn? }
 *   <samtal>/{sid}/<tradar>/{tid}/<meddelanden>/{mid}    trådens meddelanden, samma form som samtalets
 *
 * ⛔ TRÅDENS NYCKEL ÄR ROTMEDDELANDETS ID, OCH DET FINNS INGET `rot`-FÄLT. Högst en tråd per meddelande kommer ur
 * nyckeln och regeln (en andra skapelse av samma nyckel är en uppdatering, som bara får röra namnet), inte ur en fråga
 * "finns det redan en?" före skrivningen. Ett `rot` bredvid hade varit samma uppgift två gånger.
 *
 * ⛔ INGET `groupId` PÅ TRÅDEN. Den ligger under sitt samtal, och samtalet bär gruppen: samma skäl som för meddelandena.
 *
 * ⛔ BARA I GRUPPCHATTEN. Ett privat samtal har två läsare och ingen publik, och en tråd där hade varit en tråd utan grupp.
 *
 * ⛔ INGET LÄSMÄRKE OCH INGEN NOTIS PER TRÅD I FÖRSTA SKIVAN (beslut 2026-10-06, regel 13). Märket under meddelandet visar
 * antal svar. Ett läsmärke per tråd hade varit en samling till, en läsning till per tråd i inkorgen och en regel till, för
 * ett behov ingen ännu har sett.
 *
 * ══ ⛔ NAMNET HÄRLEDS, DET LAGRAS BARA NÄR NÅGON DÖPER OM ═══════════════════════════════════════════════════════
 *
 * En enkel regel, inte ett modellanrop. Rotmeddelandet ÄR frågan, så regeln ger ett begripligt namn direkt och kostar
 * ingenting; ett modellanrop hade tagit en plats ur agentens dygnskvot för varje tråd, också i grupper som aldrig nämner
 * agenten, och tråden hade stått namnlös tills svaret kom. Ett lagrat automatiskt namn hade varit en andra sanning om
 * rotmeddelandet. `namn` på tråden betyder därför bara en sak: en person döpte om den. Tas det bort gäller det härledda.
 *
 * ⛔ EN REGEL, ETT HEM. Vyn och appens agent (node-delen) läser samma funktion, så att agenten och personerna kallar
 * tråden samma sak.
 */

/**
 * Kastar när två undersamlingar till samtalet har samma namn (KAN 7 i granskningen av PR 268, och varje frivillig undersamling
 * sedan dess). ⛔ ETT HEM för prövningen: källan och regelfragmentet anropar samma funktion, så att en ny undersamling inte kan
 * prövas på det ena stället och glömmas på det andra.
 *
 * @param {Record<string, string | null | undefined>} namn Undersamlingarna i den ordning de ska nämnas i felet. Utelämnade hoppas över.
 * @param {string} vem
 */
export function undersamlingskrock(namn, vem) {
  /** @type {Map<string, string>} */
  const sedda = new Map();
  for (const [nyckel, v] of Object.entries(namn)) {
    if (v === undefined || v === null) continue;
    const forra = sedda.get(v);
    if (forra) {
      throw new Error(`${vem}: ${nyckel} "${v}" krockar med ${forra}. Två undersamlingar med samma namn är samma väg, och reglerna och läsningarna hade lagts ihop.`);
    }
    sedda.set(v, nyckel);
  }
}

/** Fälten en tråd får bära. `namn` bara när en person döpt om den. */
export const TRADFALT = /** @type {const} */ (["skapad", "skapadAv", "namn"]);

/** Tak för ett namn, i tecken. Regeln har samma tak, härlett härifrån. Samma tal som ämnets rubrik (`MAX_AMNESRUBRIK`). */
export const MAX_TRADNAMN = MAX_AMNESRUBRIK;

/** Hur långt ett härlett namn blir innan det kortas vid ett ordslut. */
export const AUTONAMN_LANGD = 60;

/** Kortare än så säger ett rotmeddelande för lite, och nästa meddelande tas med. */
export const AUTONAMN_MINST = 16;

/** Namnet när inget meddelande har någon text kvar efter rensningen. Utskrivet, inte tomt (punkt 5). */
export const NAMNLOS_TRAD = "Tråd utan text";

/**
 * Ett meddelandes text som en bit av ett namn: första raden med innehåll, utan @-nämnanden, länkar och markdowntecken.
 * @param {unknown} text
 * @returns {string}
 */
export function rensaForNamn(text) {
  if (typeof text !== "string") return "";
  const rad = text
    .split(/\r?\n/)
    .map((r) => r.trim())
    .map((r) => r.replace(/https?:\/\/\S+/giu, ""))
    .map((r) => r.replace(/(^|\s)@[\p{L}\p{N}_.-]+/gu, "$1"))
    .map((r) => r.replace(/[*_`#>~]+/g, ""))
    .map((r) => r.replace(/^[\s,.:;!?-]+/u, "").replace(/\s+/g, " ").trim())
    .find((r) => r.length > 0);
  if (!rad) return "";
  return rad.charAt(0).toLocaleUpperCase("sv") + rad.slice(1);
}

/** @param {string} text @param {number} max */
function kortaVidOrd(text, max) {
  if (text.length <= max) return text;
  const bit = text.slice(0, max - 1);
  const slut = bit.lastIndexOf(" ");
  // ⛔ Ett enda långt ord kortas mitt i ordet hellre än att namnet blir tomt.
  return `${(slut > max / 2 ? bit.slice(0, slut) : bit).replace(/[\s,.:;]+$/u, "")}…`;
}

/**
 * Trådens härledda namn ur de första meddelandena, rotmeddelandet först.
 *
 * @param {ReadonlyArray<{ text?: unknown }>} meddelanden Rotmeddelandet och sedan trådens meddelanden, äldst först.
 * @param {string} [tom] Namnet när ingen text finns. Förval svenska.
 * @returns {string}
 */
export function autonamn(meddelanden, tom = NAMNLOS_TRAD) {
  /** @type {string[]} */
  const delar = [];
  for (const m of Array.isArray(meddelanden) ? meddelanden : []) {
    const bit = rensaForNamn(m?.text);
    if (!bit) continue;
    delar.push(bit);
    if (delar.join(" / ").length >= AUTONAMN_MINST) break;
  }
  if (!delar.length) return tom;
  return kortaVidOrd(delar.join(" / "), AUTONAMN_LANGD);
}

/**
 * Namnet som visas: det en person satte, annars det härledda.
 *
 * @param {{ namn?: unknown } | null | undefined} trad
 * @param {ReadonlyArray<{ text?: unknown }>} meddelanden
 * @param {string} [tom]
 * @returns {string}
 */
export function tradensNamn(trad, meddelanden, tom = NAMNLOS_TRAD) {
  const satt = typeof trad?.namn === "string" ? trad.namn.trim() : "";
  return satt ? satt.slice(0, MAX_TRADNAMN) : autonamn(meddelanden, tom);
}

/**
 * @typedef {object} Trad
 * @property {string} id Rotmeddelandets id.
 * @property {number} skapad
 * @property {string} skapadAv
 * @property {string} [namn] Bara när en person döpt om tråden.
 */

/**
 * Bygger en ny tråd, eller kastar med skälet.
 *
 * @param {{ rot: string, skapadAv: string, skapad?: number, namn?: string | null }} d
 * @returns {Trad}
 */
export function byggTrad(d) {
  const rot = rensa(d?.rot);
  if (!rot) throw new Error("byggTrad: rot krävs, id:t på meddelandet tråden startas ur. Det är trådens nyckel.");
  if (rot.includes("/")) throw new Error(`byggTrad: rot "${rot}" är inget dokument-id.`);
  const skapadAv = kravUid(d.skapadAv, "byggTrad");
  const skapad = d.skapad ?? Date.now();
  if (!Number.isInteger(skapad)) throw new Error("byggTrad: skapad är millisekunder, ett heltal.");
  const namn = kravTradnamn(d.namn, "byggTrad");
  return Object.freeze({ id: rot, skapad, skapadAv, ...(namn ? { namn } : {}) });
}

/**
 * Ett namn en person satt, eller `null` för att gå tillbaka till det härledda. Kastar när det är för långt.
 * @param {unknown} namn @param {string} vem
 * @returns {string | null}
 */
export function kravTradnamn(namn, vem = "kravTradnamn") {
  if (namn === null || namn === undefined) return null;
  if (typeof namn !== "string") throw new Error(`${vem}: namnet är text.`);
  const n = namn.trim().replace(/\s+/g, " ");
  if (!n) return null;
  if (n.length > MAX_TRADNAMN) throw new Error(`${vem}: namnet är ${n.length} tecken, taket är ${MAX_TRADNAMN}.`);
  return n;
}

/*
 * ══ ⛔ AGENTENS STATUS: "TÄNKER" OCH "SKRIVER" (#273) ══════════════════════════════════════════════════════════════════
 *
 * CP 2026-10-06 20:02, i LifeHubs agentsamtal: "jag skulle vilja ha en indikation medans du tänker och skriver i chatten. Alltså
 * att det syns att du är på g...". Svaret tar sekunder, och under tiden såg samtalet ut som om ingenting hände.
 *
 *   <samtal>/{sid}/<status>/agent                       { lage: "tanker" | "skriver", sedan }
 *   <samtal>/{sid}/<tradar>/{tid}/<status>/agent         samma, för en tråd
 *
 * ⛔ BARA SERVERN SKRIVER (regeln `allow write: if false`). Appens agent skriver med Admin SDK, som går förbi reglerna, och tar
 * bort dokumentet när svaret är skrivet eller felet visat. En klient som kunde skriva statusen hade kunnat få agenten att se ut
 * att arbeta i ett samtal där ingen bett om något.
 *
 * ⛔ ETT DOKUMENT PER SAMTAL OCH TRÅD, INTE PER MEDDELANDE. Agenten svarar på en sak åt gången i ett samtal, och ett dokument per
 * meddelande hade varit en samling som växer med varje fråga och aldrig läses igen.
 *
 * ⛔ EN STATUS ÄLDRE ÄN TVÅ MINUTER VISAS INTE, OCH DÅ SÄGS DET I STÄLLET (regel 5). En agent som kraschade mitt i ett svar tar
 * aldrig bort sin status. Utan taket hade "Agenten tänker" stått kvar för alltid, och det är en tyst nedsläppsväg som ser ut som
 * arbete. Med taket blir den en synlig felrad.
 */

/** Dokumentets id under `<status>`. Ett per samtal och tråd. */
export const AGENTSTATUS_ID = "agent";

/**
 * Serverns skäl när en väckning inte gick (cllp/lifehub.app#1543). En fast mängd: dokumentet bär aldrig fri text och aldrig något hemligt.
 * Utfallet står i `<samtal>/{sid}/<vackutfall>/{agentens uid}` (och under en tråd), `{ utfall: "vackt" | "ej", orsak?, vantar?, mid, tid }`.
 * (cllp/lifehub.app#1863) `vantar: true` på `vackt`: väckningen är framme men agenten har inte hörts. Hörs den aldrig blir utfallet `ej` med `inte-borjat`.
 */
export const VACKUTFALL_ORSAKER = /** @type {const} */ (["pausad", "andra", "tak", "upptagen", "ingen-vackning", "far-inte-skriva", "inte-borjat", "fel"]);

/** Agentens lägen, i den ordning de kommer. */
export const AGENTLAGEN = /** @type {const} */ (["tanker", "skriver"]);

/**
 * Fälten statusdokumentet får bära.
 *
 * ⛔ `utkast` (0.244.0, lifehub.app#896, CP 2026-11-19: "Tar massa tid för agenten att vakna upp"): det agenten hittills skrivit, medan
 * modellen strömmar. TALK läser första meningen medan resten skrivs, i stället för att vänta på hela svaret. Utkastet bor HÄR och inte i
 * meddelandet, eftersom meddelandet skapas en gång och färdigt: en notis, inkorgen och varje trigger på meddelanden hade annars sett en halv
 * text. Bara i läget "skriver", och bara servern skriver det (regeln `allow write: if false`).
 */
export const AGENTSTATUSFALT = /** @type {const} */ (["lage", "sedan", "utkast", "text"]);

/**
 * Längsta statustexten i tecken (cllp/lifehub.app#1461). `text` är det en agent säger om vad den gör ("Läser ärendet"), och vyn ritar den på
 * statusraden i stället för "Agenten tänker". Kort med flit: det är en rad, inte ett svar.
 */
export const AGENTSTATUSTEXT_MAX = 200;

/** Längsta utkastet i tecken. Ett svar som är längre läses färdigt ur meddelandet; utkastet är till för början. */
export const AGENTUTKAST_MAX = 4000;

/** Äldre än så är statusen ett fel och inte ett arbete, i millisekunder. */
export const AGENTSTATUS_MAX_ALDER = 2 * 60 * 1000;

/**
 * Bygger statusdokumentet som appens server skriver, eller kastar med skälet. Samma form som vyn läser.
 * `utkast` (0.244.0) bara i läget "skriver", som en text, och högst `AGENTUTKAST_MAX` tecken: ett längre kastar i stället för att kapas
 * tyst, så att servern vet att den skickat för mycket.
 *
 * `text` (cllp/lifehub.app#1461) är det en extern agent säger om vad den gör, högst `AGENTSTATUSTEXT_MAX` tecken, och vyn ritar den på raden.
 * Den hör inte ihop med `utkast`: ett utkast är början på svaret (TALK läser upp det), en statustext är en rad om arbetet.
 *
 * @param {{ lage: string, sedan?: number, utkast?: string, text?: string }} d
 * @returns {{ lage: "tanker" | "skriver", sedan: number, utkast?: string, text?: string }}
 */
export function byggAgentstatus(d) {
  const lage = rensa(d?.lage);
  if (!(/** @type {readonly string[]} */ (AGENTLAGEN)).includes(lage)) {
    throw new Error(`byggAgentstatus: statusen "${d?.lage}" finns inte. Giltiga: ${AGENTLAGEN.join(", ")}.`);
  }
  const sedan = d.sedan ?? Date.now();
  if (!Number.isInteger(sedan)) throw new Error("byggAgentstatus: sedan är millisekunder, ett heltal.");
  const l = /** @type {"tanker" | "skriver"} */ (lage);
  /** @type {{ text?: string }} */
  let medText = {};
  if (d.text !== undefined) {
    if (typeof d.text !== "string") throw new Error("byggAgentstatus: text är en text.");
    const t = d.text.trim();
    if (t.length > AGENTSTATUSTEXT_MAX) throw new Error(`byggAgentstatus: texten är ${t.length} tecken, högst ${AGENTSTATUSTEXT_MAX}.`);
    if (t) medText = { text: t };
  }
  if (d.utkast === undefined) return Object.freeze({ lage: l, sedan, ...medText });
  if (typeof d.utkast !== "string") throw new Error("byggAgentstatus: utkast är en text.");
  if (l !== "skriver") throw new Error("byggAgentstatus: ett utkast finns bara när agenten skriver.");
  if (d.utkast.length > AGENTUTKAST_MAX) throw new Error(`byggAgentstatus: utkastet är ${d.utkast.length} tecken, högst ${AGENTUTKAST_MAX}.`);
  return Object.freeze({ lage: l, sedan, utkast: d.utkast, ...medText });
}

/**
 * Utkastet i ett statusdokument, eller `""` när det inte finns något att läsa: inget dokument, ett annat läge än "skriver", eller ett fält som
 * inte är en text. Den som följer utkastet (TALK) läser det färdiga svaret ur meddelandet ändå, så ett utkast som saknas förlorar ingenting.
 * @param {unknown} dok
 * @returns {string}
 */
export function agentutkast(dok) {
  if (!dok || typeof dok !== "object") return "";
  const d = /** @type {Record<string, unknown>} */ (dok);
  return d.lage === "skriver" && typeof d.utkast === "string" ? d.utkast : "";
}

/**
 * Vad vyn ska visa för ett statusdokument.
 *
 *   - `null`: ingen status, agenten arbetar inte;
 *   - `{ lage, sedan }`: agenten arbetar;
 *   - `{ fel: "gammal", ... }`: statusen är äldre än `AGENTSTATUS_MAX_ALDER`, och agenten har alltså fastnat;
 *   - `{ fel: "ogiltig" }`: dokumentet finns men har inte statusens form. Också det sägs, i stället för att tigas ihjäl.
 *
 * @param {unknown} dok
 * @param {number} nu
 * @returns {null | { lage: "tanker" | "skriver", sedan: number } | { fel: "gammal", lage: "tanker" | "skriver", sedan: number } | { fel: "ogiltig" }}
 */
export function agentstatus(dok, nu) {
  if (dok === null || dok === undefined) return null;
  const d = /** @type {Record<string, unknown>} */ (typeof dok === "object" ? dok : {});
  const lage = d.lage;
  const sedan = d.sedan;
  if (typeof lage !== "string" || !(/** @type {readonly string[]} */ (AGENTLAGEN)).includes(lage) || typeof sedan !== "number" || !Number.isFinite(sedan)) {
    return { fel: "ogiltig" };
  }
  const l = /** @type {"tanker" | "skriver"} */ (lage);
  if (nu - sedan > AGENTSTATUS_MAX_ALDER) return { fel: "gammal", lage: l, sedan };
  return { lage: l, sedan };
}

/*
 * ══ ⛔ REAKTIONER (chattanalysen 3.1) ═══════════════════════════════════════════════════════════════════════════════════════
 *
 *   <samtal>/{sid}/<reaktioner>/{mid|uid|kod}                    { mid, av, kod, tid }
 *   <samtal>/{sid}/<tradar>/{tid}/<reaktioner>/{mid|uid|kod}      samma, för trådens meddelanden
 *
 * SS lagrade reaktionerna som en karta `reactions: { "👍": [uid, ...] }` PÅ meddelandet, och hade tre fel som inte ska följa med:
 * två samtidiga reaktioner skrev över varandra (läs, ändra, skriv utan transaktion), regeln lät vem som helst i chatten skriva om
 * hela kartan och alltså ta bort eller förfalska andras reaktioner (SS `firestore.rules:1068-1070`), och nycklarna bytte form en
 * gång, så att mobilen behövde en översättningstabell (`LEGACY_KEY_TO_EMOJI`).
 *
 * ⛔ EN RAD PER PERSON, MEDDELANDE OCH KOD, MED HÄRLEDD NYCKEL. Nyckeln `mid|uid|kod` bär unikheten: samma person kan inte reagera
 * med samma kod två gånger på samma meddelande, utan transaktion och utan en fråga före. Regeln kräver att nyckeln är exakt
 * sammansatt av fälten, samma form som samtalsnyckeln.
 *
 * ⛔ MEDDELANDET ÄNDRAS INTE. Reaktionen bor bredvid det, så `allow update: if false` står kvar på meddelandet.
 *
 * ⛔ SEX FASTA KODER, INGEN EMOJI I DATAN. Vyn mappar koden till en Lucide-ikon (`src/components/reaktionsvy.js`, 0.75.0). Byts
 * ikonen ändras en tabell i vyn, inte datan.
 *
 * ⛔ RADERA BARA SIN EGEN, ALDRIG UPPDATERA. Ramverkets andra raderingsväg efter kalenderposterna, med samma skäl: en reaktion har
 * ingen annan ägare, och ingen annan ska kunna fråga "varför försvann den".
 *
 * ⛔ ANTALET RÄKNAS FRAM (`summeraReaktioner`), DET LAGRAS ALDRIG.
 */

/** Reaktionernas koder, i den ordning de visas. */
export const REAKTIONSKODER = /** @type {const} */ (["tumme", "hjarta", "skratt", "eld", "klapp", "bock"]);

/** Fälten en reaktion får bära. */
export const REAKTIONSFALT = /** @type {const} */ (["mid", "av", "kod", "tid"]);

/**
 * Hur många av de senaste reaktionerna ett samtal läser. En lyssnare per samtal, inte en per meddelande.
 * ⛔ (bedömning) Analysen föreslog samma gräns som meddelandena (50). Reaktioner är fler än meddelanden, och 50 hade tappat
 * reaktionerna redan på de synliga meddelandena i en livlig grupp. Når läsningen taket säger vyn det (regel 5).
 */
export const REAKTIONSTAK = 500;

/**
 * @param {unknown} kod
 * @param {string} vem
 * @returns {(typeof REAKTIONSKODER)[number]}
 */
function kravKod(kod, vem) {
  const k = rensa(kod);
  if (!(/** @type {readonly string[]} */ (REAKTIONSKODER)).includes(k)) {
    throw new Error(`${vem}: koden "${kod}" finns inte. Giltiga: ${REAKTIONSKODER.join(", ")}.`);
  }
  return /** @type {(typeof REAKTIONSKODER)[number]} */ (k);
}

/**
 * @param {unknown} mid
 * @param {string} vem
 */
function kravMid(mid, vem) {
  const m = rensa(mid);
  if (!m) throw new Error(`${vem}: mid krävs, meddelandets id.`);
  if (m.includes("/") || m.includes(SAMTALSAVGRANSARE)) throw new Error(`${vem}: "${m}" är inget meddelandes id.`);
  return m;
}

/**
 * Reaktionens nyckel: `<mid>|<uid>|<kod>`.
 * @param {{ mid: string, av: string, kod: string }} d
 * @returns {string}
 */
export function reaktionsnyckel(d) {
  return [kravMid(d?.mid, "reaktionsnyckel"), kravUid(d?.av, "reaktionsnyckel"), kravKod(d?.kod, "reaktionsnyckel")].join(SAMTALSAVGRANSARE);
}

/**
 * Bygger en reaktion med sin nyckel som `id`, eller kastar med skälet.
 * @param {{ mid: string, av: string, kod: string, tid?: number }} d
 * @returns {{ id: string, mid: string, av: string, kod: (typeof REAKTIONSKODER)[number], tid: number }}
 */
export function byggReaktion(d) {
  const mid = kravMid(d?.mid, "byggReaktion");
  const av = kravUid(d?.av, "byggReaktion");
  const kod = kravKod(d?.kod, "byggReaktion");
  const tid = d.tid ?? Date.now();
  if (!Number.isInteger(tid)) throw new Error("byggReaktion: tid är millisekunder, ett heltal.");
  return Object.freeze({ id: [mid, av, kod].join(SAMTALSAVGRANSARE), mid, av, kod, tid });
}

/**
 * Reaktionerna per meddelande, räknade: koderna i `REAKTIONSKODER`-ordning, med antal och om `uid` är en av dem.
 * ⛔ Rader utan meddelande hoppas över, och en okänd kod kommer aldrig ut: utdatan byggs ur `REAKTIONSKODER`, så en kod vyn inte kan
 * rita är ingen reaktion att visa.
 *
 * @param {ReadonlyArray<{ mid?: unknown, av?: unknown, kod?: unknown }>} rader
 * @param {string} uid
 * @returns {Map<string, Array<{ kod: (typeof REAKTIONSKODER)[number], antal: number, egen: boolean }>>}
 */
export function summeraReaktioner(rader, uid) {
  /** @type {Map<string, Map<string, { antal: number, egen: boolean }>>} */
  const per = new Map();
  for (const r of rader ?? []) {
    if (!r || typeof r.mid !== "string" || typeof r.av !== "string" || typeof r.kod !== "string") continue;
    const m = per.get(r.mid) ?? new Map();
    const k = m.get(/** @type {string} */ (r.kod)) ?? { antal: 0, egen: false };
    k.antal += 1;
    if (r.av === uid) k.egen = true;
    m.set(/** @type {string} */ (r.kod), k);
    per.set(r.mid, m);
  }
  /** @type {Map<string, Array<{ kod: (typeof REAKTIONSKODER)[number], antal: number, egen: boolean }>>} */
  const ut = new Map();
  for (const [mid, m] of per) ut.set(mid, REAKTIONSKODER.filter((k) => m.has(k)).map((k) => ({ kod: k, .../** @type {{ antal: number, egen: boolean }} */ (m.get(k)) })));
  return ut;
}

/*
 * ══ ⛔ OMRÖSTNINGAR I CHATTEN (cllp/lifehub.app#438, skiva 1) ═══════════════════════════════════════════════════════════════
 *
 *   <samtal>/{sid}/<meddelanden>/{mid}                         { text: frågan, av, tid, omrostning: true }
 *   <samtal>/{sid}/<omrostningsval>/{mid|stycke}               { mid, text, av, tid }      ett alternativ
 *   <samtal>/{sid}/<omrostningsroster>/{mid|uid}               { mid, av, val, tid }       en röst, `val` är alternativets id
 *
 * CP 2026-10-22: en omröstning ställs direkt i chatten, som ett kort i flödet med frågan och alternativen, och bredvid varje alternativ
 * syns vem som röstat, som ansikten och "+N". Alla i chatten kan lägga till ett alternativ. CP 2026-10-23: som Facebooks omröstning,
 * inte Apples: rösterna hör till omröstningen i just det meddelandet. CP 2026-10-26 och 10-28: det blir EN komponent som senare
 * ersätter datumomröstningen, inte en tredje röstmekanism. Strukna: flera röster per person, att skapa ur TALK, anonyma röster,
 * tidsgräns och automatisk stängning. Agentens sammanfattning av svaren är en senare skiva.
 *
 * ⛔ FRÅGAN ÄR MEDDELANDETS TEXT, INTE ETT FÄLT TILL. Uppdraget föreslog `omrostning: { fraga }`. Då hade frågan stått två gånger,
 * i `text` och i `fraga` (regel 2), eller så hade `text` fått vara tom, och då hade varje läsare som bara känner texten visat ett tomt
 * meddelande: inkorgens utdrag, notisen (`synligText`), gästens chatt, agenten och en app som inte slagit på omröstningarna. Med frågan
 * i `text` ser de alla frågan, och meddelanderegeln kräver redan en text. `omrostning: true` säger bara att kortet ska ritas. En senare
 * form (datumomröstningen) kan bli en karta utan att läsarna ändras, eftersom de frågar om fältet finns.
 *
 * ⛔ ALTERNATIVEN BOR BREDVID MEDDELANDET, inte på det. Meddelandet ändras aldrig (`allow update: if false`), och ett alternativ som
 * läggs till senare av någon annan hade annars krävt en uppdatering av någon annans meddelande. Skaparens första alternativ (2 till
 * `MAX_ALTERNATIV_VID_START`) skrivs i samma batch som meddelandet. Ett alternativ ändras och raderas aldrig i skiva 1: en röst på det
 * hade annars pekat på ingenting, och "vem tog bort mitt alternativ" hade inte haft något svar.
 *
 * ⛔ EN RÖST PER PERSON OCH OMRÖSTNING, MED HÄRLEDD NYCKEL `mid|uid`. Samma grepp som reaktionerna: unikheten bärs av nyckeln, utan
 * transaktion och utan en fråga före. Att byta röst är en uppdatering av `val` och `tid` på den egna raden, att ångra den en radering.
 * Ingen rör någon annans röst.
 *
 * ⛔ REGLERNA KAN INTE RÄKNA. Taket på `MAX_ALTERNATIV` alternativ totalt, golvet på två vid start och att två alternativ inte har samma
 * text prövas här och i vyn, inte i reglerna: regelspråket kan inte fråga hur många dokument en samling har. En klient förbi byggaren kan
 * alltså skriva fler, eller en omröstning utan alternativ. Det som ändå hålls av reglerna: formen, vem, att meddelandet är en omröstning
 * och att en röst pekar på ett alternativ i samma omröstning. Antalet röster lagras aldrig, det räknas fram (`summeraOmrostning`).
 */

/** Fältet på meddelandet. */
export const OMROSTNINGFALT = "omrostning";

/** Tak för frågan, i tecken. Regeln har samma tak, härlett härifrån. */
export const MAX_FRAGA = 200;

/** Tak för ett alternativs text, i tecken. Regeln har samma tak, härlett härifrån. */
export const MAX_ALTERNATIVTEXT = 120;

/** Så många alternativ minst när omröstningen skapas: en fråga med ett svar är ingen omröstning. */
export const MIN_ALTERNATIV_VID_START = 2;

/** Så många alternativ högst när omröstningen skapas. ⛔ Varje alternativ är en skrivning i samma batch som meddelandet. */
export const MAX_ALTERNATIV_VID_START = 10;

/** Så många alternativ högst i en omröstning, med de som lagts till senare. ⛔ Prövas av byggaren och vyn, inte av reglerna (se ovan). */
export const MAX_ALTERNATIV = 20;

/** Fälten ett alternativ får bära. */
export const OMROSTNINGSVALFALT = /** @type {const} */ (["mid", "text", "av", "tid"]);

/** Fälten en röst får bära. */
export const OMROSTNINGSROSTFALT = /** @type {const} */ (["mid", "av", "val", "tid"]);

/*
 * ⛔ ALTERNATIV OCH RÖSTER LÄSES PER OMRÖSTNING (cllp/lifehub.app#742, skiva 2), inte som de senaste i hela samtalet.
 *
 * Skiva 1 läste de 500 senaste alternativen och de 500 senaste rösterna per samtal, med en lyssnare per samling. Granskningen av PR 566 räknade
 * fram att ungefär 25 omröstningar i en grupp med 20 personer fyller rösternas fönster: de äldsta omröstningarna visade då fel antal eller
 * "Inga alternativ än.", "Lägg till alternativ" prövade taket och dubbletten mot en ofullständig lista, och en medlem som skrev hundratals
 * alternativ i en omröstning (reglerna kan inte räkna) tryckte ut alla andras. Nu läser varje kort sin egen omröstning: en fråga med likhet
 * på `mid` och ett tak per omröstning. Det som fyller en omröstning rör ingen annan.
 *
 * ⛔ FRÅGAN SORTERAR INTE. Likhet på ett fält ensamt klarar sig på Firestores eget enfältsindex, medan likhet på `mid` och sortering på `tid`
 * hade krävt ett sammansatt index som varje app måste deploya före webben. Ordningen i kortet räknas ändå fram i `summeraOmrostning`.
 * Följden: når en omröstning sitt tak är urvalet det Firestore ger (dokument-id), inte de äldsta, och kortet säger då att alla inte visas.
 *
 * ⛔ "FLER" BETYDER ATT FLER FINNS. Källan läser en rad över taket och visar taket: ett kort med exakt så många som taket säger inget.
 */

/**
 * Hur många alternativ en omröstning läser. ⛔ Härlett ur `MAX_ALTERNATIV`: en omröstning byggaren släpper igenom ryms alltid hel, och
 * då är listan som "Lägg till alternativ" prövar taket och dubbletten mot alltid hela listan. Fler finns bara förbi byggaren, och då säger kortet det.
 */
export const OMROSTNINGSVALTAK = MAX_ALTERNATIV;

/**
 * Hur många röster en omröstning läser. En röst per person, så taket är ett tak på hur många som röstat.
 * ⛔ (bedömning) Samma tal som skiva 1 hade för hela samtalet. Når läsningen taket säger kortet det (regel 5).
 */
export const OMROSTNINGSROSTTAK = 500;

/** Nyckelns andra del på ett alternativ. Regeln har samma form, härlett härifrån. */
export const OMROSTNINGSVAL_REGEL = "[A-Za-z0-9_-]{1,40}";
const OMROSTNINGSVAL_FORM = new RegExp(`^${OMROSTNINGSVAL_REGEL}$`);

/*
 * ⛔ DOLDA TECKEN: styrtecken (radbrytning, tabb och resten av Cc) och formattecken (Cf: nollbreddsmellanslag, riktningsmarkeringar,
 * mjukt bindestreck). En fråga eller ett alternativ som ser ut som ett annat, eller som vänder texten runt sig, är ett sätt att lura
 * den som röstar. ⛔ UNDANTAGET ÄR ZWJ (U+200D): det binder ihop emoji (en familj är man, ZWJ, kvinna, ZWJ, barn), och ett alternativ med en emoji ska gå att skriva.
 * Regeln prövar bara styrtecknen (samma uttryck som filens sökväg i `regler.js`): för formattecknen är byggaren och vyn skyddet.
 */
const DOLDA_TECKEN = /\p{Cc}|(?!\u200d)\p{Cf}/u;

/**
 * En omröstningstext: trimmad, inte tom, inom taket och utan dolda tecken. Kastar med skälet.
 * @param {unknown} v @param {number} tak @param {string} vem
 * @returns {string}
 */
function kravOmrostningstext(v, tak, vem) {
  const t = rensa(v);
  if (!t) throw new Error(`${vem} är tom.`);
  if (t.length > tak) throw new Error(`${vem} är ${t.length} tecken, taket är ${tak}.`);
  if (DOLDA_TECKEN.test(t)) throw new Error(`${vem} innehåller ett dolt tecken (radbrytning, tabb, nollbreddstecken eller riktningsmarkering). En rad, bara synliga tecken.`);
  return t;
}

/**
 * Två texter som bara skiljer sig i versaler och mellanslag är samma alternativ. Vyn jämför med samma funktion (granskningen av PR 566:
 * med en egen jämförelse godtog formuläret "a  b" bredvid "a b", och sedan kastade byggaren med ett allmänt fel).
 * @param {string} t
 */
export const jamforbar = (t) => t.trim().toLocaleLowerCase("sv").replace(/\s+/g, " ");

/**
 * Bygger en ny omröstning: meddelandet och texterna på de första alternativen, eller kastar med skälet.
 *
 * ⛔ ALTERNATIVEN FÅR SINA ID FÖRST NÄR MEDDELANDET HAR SITT. Källan väljer meddelandets id och bygger varje alternativ med
 * `byggOmrostningsval`, i samma batch. Här prövas texterna: 2 till `MAX_ALTERNATIV_VID_START`, var och en en giltig text, och inga två
 * lika (versaler och mellanslag räknas inte). Meddelandet byggs av `byggMeddelande` med `omrostning: true`, så att meddelandets regler
 * bor på ett ställe.
 *
 * @param {{ fraga: string, alternativ: ReadonlyArray<string>, av: string, tid?: number }} d
 * @returns {{ meddelande: Meddelande, alternativ: ReadonlyArray<string> }}
 */
export function byggOmrostningsmeddelande(d) {
  const meddelande = byggMeddelande({ text: d?.fraga, av: d?.av, tid: d?.tid, omrostning: true });
  if (!Array.isArray(d?.alternativ)) throw new Error("byggOmrostningsmeddelande: alternativ är en lista med texter.");
  const alternativ = d.alternativ.map((a, i) => kravOmrostningstext(a, MAX_ALTERNATIVTEXT, `byggOmrostningsmeddelande: alternativ ${i + 1}`));
  if (alternativ.length < MIN_ALTERNATIV_VID_START) throw new Error(`byggOmrostningsmeddelande: ${alternativ.length} alternativ. En omröstning har minst ${MIN_ALTERNATIV_VID_START}.`);
  if (alternativ.length > MAX_ALTERNATIV_VID_START) throw new Error(`byggOmrostningsmeddelande: ${alternativ.length} alternativ. Högst ${MAX_ALTERNATIV_VID_START} när omröstningen skapas, fler läggs till efteråt.`);
  const sedda = new Set();
  for (const a of alternativ) {
    if (sedda.has(jamforbar(a))) throw new Error(`byggOmrostningsmeddelande: alternativet "${a}" står två gånger.`);
    sedda.add(jamforbar(a));
  }
  return Object.freeze({ meddelande, alternativ: Object.freeze(alternativ) });
}

/**
 * Ett nytt slumpat stycke till ett alternativs nyckel. Samma form som `nyttAmnesId`.
 * @param {number} tid
 */
function nyttValstycke(tid) {
  const slump = globalThis.crypto.getRandomValues(new Uint32Array(2));
  return `v_${tid.toString(36)}_${slump[0].toString(36)}${slump[1].toString(36)}`.slice(0, 40);
}

/**
 * Bygger ett alternativ med sin nyckel `mid|stycke` som `id`, eller kastar med skälet.
 *
 * `befintliga`: texterna på de alternativ omröstningen redan har, när ett läggs till efteråt. Med dem prövas taket `MAX_ALTERNATIV` och att
 * texten inte redan finns. `stycke`: nyckelns andra del, för prov och för den som redan valt den. Förval ett slumpat stycke.
 *
 * @param {{ mid: string, text: string, av: string, tid?: number, stycke?: string, befintliga?: ReadonlyArray<string> }} d
 * @returns {{ id: string, mid: string, text: string, av: string, tid: number }}
 */
export function byggOmrostningsval(d) {
  const mid = kravMid(d?.mid, "byggOmrostningsval");
  const text = kravOmrostningstext(d?.text, MAX_ALTERNATIVTEXT, "byggOmrostningsval: texten");
  const av = kravUid(d?.av, "byggOmrostningsval");
  const tid = d.tid ?? Date.now();
  if (!Number.isInteger(tid)) throw new Error("byggOmrostningsval: tid är millisekunder, ett heltal.");
  const stycke = d.stycke === undefined ? nyttValstycke(tid) : rensa(d.stycke);
  if (!OMROSTNINGSVAL_FORM.test(stycke)) throw new Error(`byggOmrostningsval: nyckelns andra del "${d.stycke}" har inte formen ${OMROSTNINGSVAL_REGEL}.`);
  if (d.befintliga !== undefined) {
    if (!Array.isArray(d.befintliga)) throw new Error("byggOmrostningsval: befintliga är en lista med texter.");
    if (d.befintliga.length >= MAX_ALTERNATIV) throw new Error(`byggOmrostningsval: omröstningen har redan ${d.befintliga.length} alternativ. Taket är ${MAX_ALTERNATIV}.`);
    if (d.befintliga.some((b) => typeof b === "string" && jamforbar(b) === jamforbar(text))) throw new Error(`byggOmrostningsval: alternativet "${text}" finns redan.`);
  }
  return Object.freeze({ id: [mid, stycke].join(SAMTALSAVGRANSARE), mid, text, av, tid });
}

/**
 * En rösts nyckel: `<mid>|<uid>`. Samma form som `reaktionsnyckel`, utan kod: en röst per person och omröstning.
 * @param {{ mid: string, av: string }} d
 * @returns {string}
 */
export function omrostningsrostnyckel(d) {
  return [kravMid(d?.mid, "omrostningsrostnyckel"), kravUid(d?.av, "omrostningsrostnyckel")].join(SAMTALSAVGRANSARE);
}

/**
 * Bygger en röst med sin nyckel `mid|uid` som `id`, eller kastar med skälet. `val` är alternativets id, och det hör till samma
 * omröstning: det börjar med `mid|`.
 * @param {{ mid: string, av: string, val: string, tid?: number }} d
 * @returns {{ id: string, mid: string, av: string, val: string, tid: number }}
 */
export function byggOmrostningsrost(d) {
  const mid = kravMid(d?.mid, "byggOmrostningsrost");
  const av = kravUid(d?.av, "byggOmrostningsrost");
  const val = rensa(d?.val);
  const delar = val.split(SAMTALSAVGRANSARE);
  if (delar.length !== 2 || delar[0] !== mid || !OMROSTNINGSVAL_FORM.test(delar[1])) {
    throw new Error(`byggOmrostningsrost: valet "${d?.val}" är inget alternativ i omröstningen ${mid}. Ett alternativs id är "${mid}${SAMTALSAVGRANSARE}<stycke>".`);
  }
  const tid = d.tid ?? Date.now();
  if (!Number.isInteger(tid)) throw new Error("byggOmrostningsrost: tid är millisekunder, ett heltal.");
  return Object.freeze({ id: omrostningsrostnyckel({ mid, av }), mid, av, val, tid });
}

/**
 * @typedef {object} Omrostningsalternativ
 * @property {string} id
 * @property {string} text
 * @property {number} antal Hur många som röstat på det.
 * @property {boolean} egen Om `uid` röstat på det.
 * @property {ReadonlyArray<string>} roster Vilka som röstat på det, i den ordning de röstade.
 */

/**
 * En omröstning, räknad: alternativen i den ordning de lades till (tid, och id när tiden är lika), med antal, om `uid` röstat på det
 * och vilka som röstat, och hur många som röstat totalt.
 *
 * ⛔ RADERNA PRÖVAS, INTE LITAS PÅ. Ett alternativ utan id, text eller tid hoppas över. En röst utan `mid`, `av` eller `val`, eller vars
 * `val` inte är ett av alternativen här (eller ett alternativ i en annan omröstning), räknas inte: ett alternativ vyn inte kan rita är
 * ingen röst att visa. Står samma person två gånger (en rad förbi reglerna) räknas den senaste rösten, så att ingen räknas två gånger.
 *
 * @param {ReadonlyArray<{ id?: unknown, mid?: unknown, text?: unknown, tid?: unknown }>} val Alternativen i EN omröstning.
 * @param {ReadonlyArray<{ mid?: unknown, av?: unknown, val?: unknown, tid?: unknown }>} roster Rösterna i samma omröstning.
 * @param {string} uid
 * @returns {{ alternativ: ReadonlyArray<Omrostningsalternativ>, antalRostande: number, egetVal: string | null }}
 */
export function summeraOmrostning(val, roster, uid) {
  /** @type {Map<string, { id: string, mid: unknown, text: string, tid: number }>} */
  const perId = new Map();
  for (const v of val ?? []) {
    if (!v || typeof v.id !== "string" || typeof v.text !== "string" || typeof v.tid !== "number" || !Number.isFinite(v.tid)) continue;
    if (!perId.has(v.id)) perId.set(v.id, { id: v.id, mid: v.mid, text: v.text, tid: v.tid });
  }
  const ordning = [...perId.values()].sort((a, b) => a.tid - b.tid || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  /** @type {Map<string, { val: string, tid: number }>} */
  const perPerson = new Map();
  for (const r of roster ?? []) {
    if (!r || typeof r.mid !== "string" || typeof r.av !== "string" || typeof r.val !== "string") continue;
    const alt = perId.get(r.val);
    if (!alt || (typeof alt.mid === "string" && alt.mid !== r.mid)) continue;
    const tid = typeof r.tid === "number" && Number.isFinite(r.tid) ? r.tid : 0;
    const forra = perPerson.get(r.av);
    if (!forra || tid >= forra.tid) perPerson.set(r.av, { val: r.val, tid });
  }
  const efterTid = [...perPerson.entries()].sort((a, b) => a[1].tid - b[1].tid);
  const alternativ = ordning.map((v) => {
    const vilka = efterTid.filter(([, r]) => r.val === v.id).map(([av]) => av);
    return Object.freeze({ id: v.id, text: v.text, antal: vilka.length, egen: vilka.includes(uid), roster: Object.freeze(vilka) });
  });
  return Object.freeze({ alternativ: Object.freeze(alternativ), antalRostande: perPerson.size, egetVal: perPerson.get(uid)?.val ?? null });
}

/*
 * ══ ⛔ OMNÄMNANDEN, @ALLA OCH @AGENT (chattanalysen 3.4) ═══════════════════════════════════════════════════════════════════
 *
 *   <meddelanden>/{mid}  { text, av, tid, namner?: [uid, ...] | ["alla"] }
 *
 * SS matchade namnet mot TEXTEN vid skick (regexen tog högst två ord, så "Anna Maria Ek" och ett namnbyte gav ingen träff), skrev
 * logiken en gång i webben och en gång i mobilen, och lagrade omnämnandet två gånger (`mentions` med namn och `mentionUserIds`).
 * LifeHubs agent läste `@agent` med en regex i texten. Här:
 *
 * ⛔ UID:N I ETT FÄLT, VALDA UR LISTAN. Texten bär `@Namn` för den som läser; `namner` är det som gäller. Namnet ritas ur
 * medlemskapet, så ett namnbyte ändrar ingenting i datan.
 *
 * ⛔ REGELN PRÖVAR FORMEN, LÄSAREN PRÖVAR MEDLEMSKAPET. Regelspråket kan inte loopa, så det kan inte pröva att varje uid är medlem.
 * Den prövar en lista med 1 till `MAX_NAMNER` olika poster och "alla" bara ensam. Den som ANVÄNDER omnämnandet (notisen, agenten)
 * läser bara uid:n som är aktiva medlemmar i samtalets grupp (`namnda`), samma princip som SS `computeAuthorizedMentionRecipients`.
 * Ett påhittat uid i listan når alltså ingen.
 *
 * ⛔ "ALLA" EXPANDERAS VID LÄSNING, ALDRIG VID SKRIVNING. En ny medlem saknas då inte, och en som lämnat gruppen får ingenting.
 * (bedömning) "Alla" är gruppens personer, inte agenten: en @alla till gruppen hade annars startat ett modellanrop varje gång.
 *
 * ⛔ @AGENT ÄR ETT OMNÄMNANDE SOM ALLA ANDRA: agentens uid i `namner`. `agentenNamnd` är det rena hjälpmedel appens agent läser
 * i stället för en regex, i ramverkets node-del.
 */

/** Fältet på meddelandet. */
export const NAMNERFALT = "namner";

/** Värdet som betyder hela gruppen. Står alltid ensamt. */
export const NAMNER_ALLA = "alla";

/** Högst så många omnämnanden i ett meddelande. Regeln har samma tak, härlett härifrån. */
export const MAX_NAMNER = 20;

/**
 * Högst så många tecken i ett uid i `namner`. 128 är Firebase Auths gräns för ett uid. ⛔ Regeln prövar listan som en sträng
 * (`join` och `split` tillbaka, vilket bara ger samma lista för strängar utan komma), och med taket `MAX_NAMNER * MAX_UIDLANGD` plus kommatecknen, härlett härifrån. Utan
 * det släppte regeln in `[{a:1}, 7]` och 200 000 tecken (granskningen av PR 286).
 */
export const MAX_UIDLANGD = 128;

/**
 * Prövar ett `namner`, eller kastar med skälet. `null` när inget nämns (utelämnat eller tomt).
 * @param {unknown} namner @param {string} vem
 * @returns {ReadonlyArray<string> | null}
 */
export function kravNamner(namner, vem = "kravNamner") {
  if (namner === undefined || namner === null) return null;
  if (!Array.isArray(namner)) throw new Error(`${vem}: namner är en lista med uid:n, eller ["${NAMNER_ALLA}"].`);
  if (namner.length === 0) return null;
  const lista = namner.map((u) => kravUid(u, vem));
  const lang = lista.find((u) => u.length > MAX_UIDLANGD);
  if (lang) throw new Error(`${vem}: ett uid i namner har ${lang.length} tecken, taket är ${MAX_UIDLANGD}.`);
  // ⛔ Regeln prövar listan genom att foga ihop den med komma och dela den igen, så ett komma i ett uid hade nekats där.
  if (lista.some((u) => u.includes(","))) throw new Error(`${vem}: ett uid i namner innehåller ett komma.`);
  if (new Set(lista).size !== lista.length) throw new Error(`${vem}: samma person nämns två gånger.`);
  if (lista.length > MAX_NAMNER) throw new Error(`${vem}: ${lista.length} omnämnanden, taket är ${MAX_NAMNER}.`);
  if (lista.includes(NAMNER_ALLA) && lista.length > 1) throw new Error(`${vem}: "${NAMNER_ALLA}" står ensamt. Hela gruppen är redan alla.`);
  return Object.freeze(lista);
}

/**
 * De som ett meddelande nämner, auktoriserade mot medlemskapet: bara aktiva medlemmar, och "alla" expanderat till gruppens aktiva
 * PERSONER utom avsändaren. Ett uid som inte är en aktiv medlem tas bort tyst här, och det är avsikten: den som läser omnämnandet
 * avgör vem det når, inte den som skrev det.
 *
 * @param {{ namner?: unknown, av?: unknown } | null | undefined} meddelande
 * @param {ReadonlyArray<{ userId: string, typ?: string, status?: string }>} medlemmar Gruppens medlemskap.
 * @returns {string[]}
 */
export function namnda(meddelande, medlemmar) {
  const lista = Array.isArray(meddelande?.namner) ? meddelande.namner.filter((x) => typeof x === "string") : [];
  if (lista.length === 0) return [];
  const aktiva = (medlemmar ?? []).filter((m) => m && typeof m.userId === "string" && (m.status ?? "aktiv") === "aktiv");
  if (lista.length === 1 && lista[0] === NAMNER_ALLA) {
    return aktiva.filter((m) => (m.typ ?? "person") === "person" && m.userId !== meddelande?.av).map((m) => m.userId);
  }
  const ids = new Set(aktiva.map((m) => m.userId));
  return [...new Set(lista)].filter((u) => u !== NAMNER_ALLA && ids.has(u));
}

/**
 * Nämns `uid` i meddelandet, auktoriserat mot medlemskapet? Den egna avsändaren nämner aldrig sig själv.
 * @param {{ namner?: unknown, av?: unknown } | null | undefined} meddelande @param {string} uid
 * @param {ReadonlyArray<{ userId: string, typ?: string, status?: string }>} medlemmar
 */
export function arNamnd(meddelande, uid, medlemmar) {
  return Boolean(uid) && meddelande?.av !== uid && namnda(meddelande, medlemmar).includes(uid);
}

/**
 * Är agenten nämnd? Det rena hjälpmedel appens agent använder i stället för en regex på texten: agentens uid i `namner`, och
 * agenten är en aktiv medlem av typen `agent` i gruppen. ⛔ "alla" väcker inte agenten (se filhuvudet för omnämnandena).
 *
 * @param {{ namner?: unknown, av?: unknown } | null | undefined} meddelande @param {string} agentUid
 * @param {ReadonlyArray<{ userId: string, typ?: string, status?: string }>} medlemmar
 */
export function agentenNamnd(meddelande, agentUid, medlemmar) {
  const agent = (medlemmar ?? []).find((m) => m && m.userId === agentUid);
  return Boolean(agent) && agent?.typ === "agent" && arNamnd(meddelande, agentUid, medlemmar);
}

/**
 * Väcker meddelandet gruppens agent? Det klienten behöver för raden "Agenten vaknar" (0.234.0, cllp/ops-framework#609), innan
 * serverns status finns.
 *
 * ══ ⛔ HÄNDELSEN ════════════════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-16: "När man börjar prata med agenten tar det några sekunder att väcka den. Det vore bra om man kunde ha en progress även
 * där att agenten vaknar..." "Agenten tänker" är en status bara servern skriver, när agentens funktion har startat. Mellan att man
 * skickar och att statusen kommer syntes ingenting, och där ligger väckningen.
 *
 * ⛔ SAMMA VILLKOR SOM DET SOM GÖR ATT SERVERN SKRIVER STATUS, och inget eget. Servern (lifehub.app `agentbeslut.js`, `skaSvara`) svarar
 *   - i ett agentsamtal (`slag: "agent"`), på personens meddelande;
 *   - i gruppchatten och dess trådar (`slag: "grupp"`) när agenten är nämnd: `agentenNamnd`, en aktiv agent i `namner`;
 *   - i ett samtal med flera (`slag: "flera"`, #1492) när agenten är med och nämnd, eller när bara en av deltagarna är människa;
 *   - aldrig på ett meddelande från en agent, aldrig i ett privat samtal mellan två personer och aldrig i ett projekts chatt.
 * Det servern också gör, svara på "@Agent" skrivet för hand, följer inte med: regexen bor i appen, och en kopia här hade varit
 * två sanningar (regel 2). Ett handskrivet omnämnande ger alltså ingen väckningsrad, som före 0.234.0, men aldrig en falsk.
 * En avstängd agent skriver sin rad utan status, och nämns den väcks inget här.
 *
 * @param {{ samtal: { slag?: unknown, deltagare?: unknown } | null | undefined, meddelande: { av?: unknown, namner?: unknown } | null | undefined, medlemmar?: ReadonlyArray<{ userId: string, typ?: string, status?: string }> }} d
 * @returns {boolean}
 */
export function vackerAgenten(d) {
  return agenterSomVaknar(d).length > 0;
}

/**
 * Vilka agenter ett meddelande väcker, på samma villkor som `vackerAgenten`. Raden "Agenten vaknar" väntar på just dem.
 *
 * (#1492) I ett samtal med flera är det samma regel som servern har (lifehub.app `agenterSomGaller`), bland dem som är med: nämns någon agent vaknar bara den
 * eller de. Nämns ingen vaknar alla när en ensam människa är med, och ingen när minst två är det, så att de kan prata med varandra.
 *
 * @param {Parameters<typeof vackerAgenten>[0]} d
 * @returns {string[]}
 */
export function agenterSomVaknar({ samtal, meddelande, medlemmar = [] }) {
  const av = typeof meddelande?.av === "string" ? meddelande.av : "";
  if (!av) return [];
  const agenter = (medlemmar ?? []).filter((m) => m && m.typ === "agent" && typeof m.userId === "string" && m.userId);
  if (agenter.some((a) => a.userId === av)) return [];
  const deltagare = Array.isArray(samtal?.deltagare) ? samtal.deltagare.filter((u) => typeof u === "string" && u) : [];
  // I ett agentsamtal är den andra deltagaren agenten, också när appen inte skickat medlemmarna.
  if (samtal?.slag === "agent") return deltagare.length ? deltagare.filter((u) => u !== av) : agenter.map((a) => a.userId);
  if (samtal?.slag !== "flera" && samtal?.slag !== "grupp") return [];
  const aktiva = agenter.filter((a) => (a.status ?? "aktiv") === "aktiv" && (samtal.slag === "grupp" || deltagare.includes(a.userId))).map((a) => a.userId);
  const namnda = aktiva.filter((u) => agentenNamnd(meddelande, u, medlemmar));
  if (samtal.slag === "grupp" || namnda.length) return namnda;
  return deltagare.filter((u) => !agenter.some((a) => a.userId === u)).length > 1 ? [] : aktiva;
}

/*
 * ══ ⛔ SVAR MED CITAT I PRIVATA SAMTAL (chattanalysen 3.3) ═════════════════════════════════════════════════════════════════
 *
 *   <meddelanden>/{mid}  { text, av, tid, svarPa?: mid }
 *
 * SS kopierade den besvarade texten in i svaret (`replyTo: { messageId, userName, text }`), kapad, och fick städa citaten separat
 * när ett konto raderades. Här lagras bara id:t, och citatet (namn och utdrag) HÄRLEDS ur det besvarade meddelandet när det ritas.
 *
 * ⛔ BARA I PRIVATA SAMTAL OCH AGENTSAMTAL. Gruppchatten har trådar för "svara på det här", och två sätt att svara i samma yta hade
 * varit två sanningar om vad som hör ihop. Regeln kräver att samtalet inte är gruppchatten, och att meddelandet finns i samma samtal.
 */

/** Fältet på meddelandet. */
export const SVARPAFALT = "svarPa";

/*
 * ══ ⛔ FÄSTA MEDDELANDEN (chattanalysen 3.6) ═══════════════════════════════════════════════════════════════════════════════
 *
 *   <samtal>/{sid}/<fasta>/{mid}   { av, tid }
 *
 * SS lade `pinned, pinnedBy, pinnedAt` PÅ meddelandet, och regeln lät vem som helst i chatten sätta `pinnedBy` (SS
 * `firestore.rules:1068-1070`). Här bor fästningen bredvid meddelandet, så att meddelandet förblir oföränderligt.
 *
 * ⛔ NYCKELN ÄR MEDDELANDETS ID: ett meddelande fästs högst en gång. `av` är den som fäste, och regeln kräver att det är den inloggade.
 * ⛔ (bedömning, analysens förslag) VEM SOM HELST AV SAMTALETS PERSONER LOSSAR, som att döpa om en tråd: en fästning är samtalets,
 * inte personens. Ingen uppdatering.
 */

/** Fälten en fästning får bära. */
export const FASTFALT = /** @type {const} */ (["av", "tid"]);

/** Hur många fästningar ett samtal läser. Når läsningen taket sägs det. */
export const FASTA_TAK = 50;

/**
 * Bygger en fästning med meddelandets id som `id`, eller kastar med skälet.
 * @param {{ mid: string, av: string, tid?: number }} d
 * @returns {{ id: string, av: string, tid: number }}
 */
export function byggFastning(d) {
  const id = kravMid(d?.mid, "byggFastning");
  const av = kravUid(d?.av, "byggFastning");
  const tid = d.tid ?? Date.now();
  if (!Number.isInteger(tid)) throw new Error("byggFastning: tid är millisekunder, ett heltal.");
  return Object.freeze({ id, av, tid });
}
