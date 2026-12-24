/**
 * Gruppens bibliotek: en anteckning eller en länk.
 *
 * ══ ⛔ VARFÖR DET HÄR INTE ÄR SESSIONSTUDIOS ARTEFAKT (analys 0004, #192) ═
 *
 * SessionStudio samlar åtta typer i en samling och avgör vem som ser dem i
 * klienten, eftersom läsregeln är `allow read: if isAuth()` (ADR-020). Den
 * regeln föddes när en medlemsmedveten läsning inte gick att bevisa mot
 * Firestore. Ramverket har redan medlemskapet som ett uppslag, och en
 * bibliotekspost är gruppens: den som är medlem läser den, och ingen annan.
 *
 * Anteckning och länk är SessionStudios `note` och `link`. Låt, spellista och
 * rider är musikappens modell och hör inte hemma i varje ops-app. Filen är en
 * typ, "fil", och vyn styrs av MIME (CP 2026-10-08): bild, ljud eller dokument.
 * Sökvägen namnger appen. Ramverket lagrar den, det hittar inte på den.
 *
 * ⛔ KATALOGEN ÄR INTE BIBLIOTEKET. Katalogen är gruppens konfiguration
 * (kategori, färg, fas) och skrivs av admin. En anteckning är ett dokument en
 * medlem lägger in. Samma samling för båda hade gett två betydelser åt ett
 * dokument.
 */

import { ID_FORM } from "./katalog.js";
import { SKAPARFALT_SERVER, byggSkapare, viaFel } from "./skapare.js";
import { formatDagOchKlockslag } from "./format.js";
import { lankKalla } from "./lankkalla.js";
import { ordet } from "./ord.js";
// ⛔ UR `geojson.js`, INTE UR `karta.js` (cllp/ops-framework#596): den här filen ligger i appens startfil, och `karta.js` drog med sig hela kartan dit.
import { lasGeojson } from "./geojson.js";
import { DOCX_MIME, KALENDERFIL_MIME, KEYNOTE_MIME, KONTAKTFIL_MIME, MEJLFIL_MIME, NUMBERS_MIME, PAGES_MIME, PPTX_MIME, RITNING_ANDELSE, RITNING_MIME, SIE_ANDELSER, SIE_MIME, XLSX_MIME, XML_MIME } from "./filtyper.js";

export { RITNING_MIME };

/**
 * Anteckning, länk, fil och lista. En fil är en post, och MIME avgör hur den visas.
 *
 * ⛔ EN LISTA ÄR EN POST I BIBLIOTEKET (0.128.0, cllp/lifehub.app#378, CP 2026-10-20: "ingen ny app och ingen ny låttyp"). Den pekar på andra poster från SAMMA plats, i en bestämd
 * ordning (`poster: [id, ...]`), och kopierar dem inte. Se `MAX_LISTPOSTER` och `listFel`.
 */
export const BIBLIOTEKTYPER = /** @type {const} */ (["anteckning", "lank", "fil", "lista"]);

/**
 * Flikar i vyn. `ljud` är härlett ur fil+MIME (0.92.0, lifehub.app#163), inte en
 * egen typ i dokumentet.
 *
 * ⛔ BILDER OCH DOKUMENT ÄR TVÅ FLIKAR (0.102.0, CP 2026-10-14: "Det måste se ut exakt som SessionStudio"). SessionStudios
 * bibliotek har Allt, Inspelningar, Anteckningar, Bilder, Dokument och Länkar. `bild` är en fil med bild-MIME, och `fil` är
 * resten av filerna, alltså dokumenten. Båda härledda ur MIME som ljudet, ingen ny typ i dokumentet. Ordningen är SessionStudios.
 *
 * ⛔ EN SJUNDE FLIK, `lista` (0.128.0, cllp/lifehub.app#378), är den enda som SessionStudio inte har, och det är avsiktligt (regel 13: förebilden är ett golv).
 * SessionStudio har ingen lista; en lista som bara syns under Allt hade legat bland hundra poster. Fliken ritas bara när det finns en lista
 * (`OpsBibliotek`, som för Bilder och Anteckningar), så ett bibliotek utan listor ser ut som förut.
 */
export const BIBLIOTEKFLIKAR = /** @type {const} */ (["alla", "ljud", "anteckning", "bild", "fil", "lank", "lista"]);

/** Tak. Samma tal skrivs in i regelfragmentet, ur de här konstanterna. */
export const MAX_BIBLIOTEKRUBRIK = 200;
/**
 * Taket för en antecknings text, i tecken. ⛔ 50 000 SEDAN 0.209.0 (CP i cllp/lifehub.app#706: "50 000"), var 20 000 (0.161.0) och 8 000 före det. Skälet är att en uppladdad .md nu blir en
 * anteckning (`markdownSomAnteckning`), och en längre text läggs in som fil som går att läsa men inte redigera. Ett Firestore-dokument tar 1 MiB, och 50 000 tecken är högst 200 kB i UTF-8. Samma tal i regeln, ur den här konstanten: ⛔ reglerna ska vara deployade FÖRE klienten, annars nekar regeln en text som klienten släpper igenom.
 */
export const MAX_BIBLIOTEKTEXT = 50000;
export const MAX_BIBLIOTEKURL = 2000;
/**
 * Högst så här många poster i en lista (0.128.0). Taket finns i regeln också, ur den här konstanten. 200 rymmer en spellista och en mapp med kvitton, och håller
 * dokumentet långt under en megabyte (ett id är högst 128 tecken).
 */
export const MAX_LISTPOSTER = 200;
/**
 * Ett postid som en lista får peka på: Firestores automatiska id:n (a-z, A-Z, 0-9), `crypto.randomUUID()` och det en app själv sätter, utan `/` och `~`.
 * Samma form som en händelses id (`HANDELSEIDFORM`), en konstruktion för båda (regel 2). Skrivs in i regeln via `regelRegex`.
 */
export const POSTIDFORM = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
/**
 * Omslaget på en länk: https och sedan synliga tecken. ⛔ BARA https, och inte `ADRESSFORM`s http: bilden hämtas av webbläsaren från en tredje part, och en klartextadress
 * i en sida som annars är https blir ett blandat innehåll som webbläsaren blockerar. Skrivs in i regeln via `regelRegex`.
 */
export const BILDFORM = /^https:\/\/[!-~]+$/;
/** Upp till 25 MB, inklusive gränsen. Samma tal i storage-regeln. */
export const MAX_BIBLIOTEKFIL = 25 * 1024 * 1024;
/**
 * Taket för en ljudfil: 250 MB (CP 2026-10-18). En WAV på fyra minuter är 40 till 70 MB, och CP:s första var 64 264 206 byte.
 * ⛔ BARA LJUD. Bilder och dokument behåller `MAX_BIBLIOTEKFIL`. Samma tal i regeln för posten och för lagringen.
 */
export const MAX_BIBLIOTEKLJUD = 250 * 1024 * 1024;
/**
 * Taket för en videofil: 100 MB (CP 2026-10-19, cllp/lifehub.app#358: "Vi behöver kunna lägga upp upp till 100mb filer. Wav är vanligt
 * och nödvändigt. Men andra filer kan vi ha mindre storlek på."). Ljud behåller sina 250 MB och övriga filer sina 25 MB.
 * ⛔ BARA VIDEO. Samma tal i regeln för posten och för lagringen, och båda får det ur `FILTAK` nedan, aldrig ur en egen kopia.
 */
export const MAX_BIBLIOTEKVIDEO = 100 * 1024 * 1024;
/** Inspelning av en idé, i sekunder. TALK behåller sitt eget tak på 120. */
export const IDE_MAX_SEKUNDER = 10 * 60;
/**
 * Stolpar i vågen. Samma tal i spelaren och i regeln: en post som sparar
 * ett annat antal går inte att rita, och en våg som räknas på två sätt
 * är två sanningar.
 */
export const LJUD_STOLPAR = 48;
/** Längsta ljudet som får sparas, i millisekunder. Tolv timmar. */
export const MAX_LJUD_MS = 12 * 60 * 60 * 1000;
/** Utskrift på en ljudpost. Samma tal i regeln. */
export const MAX_BIBLIOTEKUTSKRIFT = 20000;
export const MAX_BIBLIOTEKFILNAMN = 200;
export const MAX_BIBLIOTEKSOKVAG = 1024;

/**
 * ⛔ TAGGAR (lifehub.app#214, CP 2026-10-13: "Precis som i sessionstudio skall man kunna tagga artefakter så att det blir lättare att
 * filtrera och hitta sina saker även om det är mkt."). En post bär högst `MAX_TAGGAR` taggar. En tagg är gemener, siffror, mellanslag
 * och bindestreck, börjar och slutar med en bokstav eller siffra och är högst `MAX_TAGGLANGD` tecken.
 *
 * ⛔ GEMENER I DOKUMENTET, INTE BARA I VISNINGEN. "Kvitto" och "kvitto" hade annars blivit två taggar i filtret, och två
 * sanningar om samma sak (regel 2). `normaliseraTaggar` gör om det personen skriver, och regeln kräver formen.
 *
 * ⛔ MÖNSTRET SKRIVS IN I REGELN (`regelRegex`), så modell och regel kan inte glida isär. Därför är bokstäverna uppräknade och
 * inte `\p{L}`: Firestores `matches()` får inga omvända snedstreck härifrån. Tecknen täcker svenska, norska, danska, tyska och
 * franska accenter. En tagg med ett tecken utanför dem skrivs om eller avvisas med ett skäl, aldrig tyst.
 */
export const MAX_TAGGAR = 8;
export const MAX_TAGGLANGD = 24;
const TAGGTECKEN = "a-z0-9åäöæøüéèêàâçîïôûëÿ";
export const TAGGFORM = new RegExp(`^[${TAGGTECKEN}]([${TAGGTECKEN} -]{0,${MAX_TAGGLANGD - 2}}[${TAGGTECKEN}])?$`);

/**
 * ⛔ MITT BIBLIOTEK ÄR EN PLATS, INTE EN FLAGGA (0.101.0, lifehub.app#226). CP 2026-10-13: en post "ska antingen kunna vara helt
 * privata till mig själv eller visa till gruppen". Beslutet på #226 var att privat är en egen plats bredvid gruppens, och att dela
 * är att flytta posten dit.
 *
 * En flagga "privat" på en post i gruppens samling hade krävt en läsregel som avgör synlighet per post, och en lista i gruppen hade
 * då varit en fråga regeln inte kan bevisa. Det är permissions-träsket (kanonens regel 13, SessionStudios ADR-020). Platsen är i
 * stället ett eget värde i `groupId`: `mitt~<uid>`. Frågan `where groupId == "mitt~<uid>"` går att bevisa, och regeln är en enda
 * jämförelse med den inloggades uid. Allt annat (fälten, filen, taggarna, sökvägen, storage-regeln) är detsamma som i en grupp, så
 * en post blir inte en annan sorts post när den flyttas.
 *
 * ⛔ PREFIXET KAN INTE KROCKA MED EN GRUPP. Ett grupp-id följer `ID_FORM`, som inte släpper igenom `~`. Resten är uid:t, med de
 * tecken ett Firebase-uid har: bokstäver, siffror, `-` och `_`. Ett snedstreck hade delat sökvägen i lagringen, och ett styrtecken
 * hade godtagits av modellen men nekats av sökvägsregeln (granskningen av PR 365).
 */
export const MITT_PREFIX = "mitt~";
export const MITTFORM = /^mitt~[A-Za-z0-9_-]{1,128}$/;

/**
 * Platsen för en persons eget bibliotek.
 * @param {unknown} uid
 * @returns {string}
 */
export function mittBibliotek(uid) {
  const id = typeof uid === "string" ? uid.trim() : "";
  const plats = `${MITT_PREFIX}${id}`;
  if (!MITTFORM.test(plats)) throw new Error(`mittBibliotek: "${id}" går inte att använda som plats. Ett uid med bokstäver, siffror, - och _ krävs.`);
  return plats;
}

/**
 * Är platsen någons eget bibliotek, och inte en grupp?
 * @param {unknown} groupId
 * @returns {boolean}
 */
export function arMittBibliotek(groupId) {
  return typeof groupId === "string" && MITTFORM.test(groupId);
}

/**
 * `jag` i ens eget bibliotek. Personen är ensam där och får ändra allt hen skrivit, vilket är allt som finns.
 * @param {string} uid
 * @returns {{ uid: string, roll: "agare", groupId: string, status: "aktiv" }}
 */
export function mittJag(uid) {
  return { uid, roll: "agare", groupId: mittBibliotek(uid), status: "aktiv" };
}

/**
 * ⛔ EN HÄNDELSES BIBLIOTEK ÄR OCKSÅ EN PLATS (0.121.0, lifehub.app#366). CP 2026-10-19: "ett händelsebibliotek som bara gäller den
 * händelsen", som i SessionStudio. Ett biljettmejl ska bli en händelse med PDF:erna på, och PDF:erna hör till bion och inte till gruppens
 * bibliotek.
 *
 * Valet stod mellan en egen plats och ett fält `handelseId` på en post i gruppens plats. Platsen vann (docs/beslut/0006): ingen ny modell,
 * för posten är densamma; frågan `where groupId == plats` är ett fält och behöver inget index, medan "gruppens poster utan händelse" inte går
 * att fråga efter i Firestore (ett fält som saknas matchar inte `== null`) och hade krävt en backfill eller ett klientfilter; och
 * storage-sökvägen bär platsen, så behörigheten är två dokument (medlemskapet och posten) och inte tre. Det är samma mönster som Mitt bibliotek
 * (0.101.0), med två skarvar i strängen i stället för en: `handelse~<grupp>~<händelse>`.
 *
 * ⛔ PREFIXET KAN INTE KROCKA. Ett grupp-id följer `ID_FORM` och ett händelse-id `HANDELSEIDFORM`, och ingen av dem har `~`. Platsen kan alltså inte
 * likna en grupp, `mitt~<uid>` eller kalenderpostens `post~<id>` (0.120.0).
 *
 * ⛔ GRUPPEN I PLATSEN ÄR GRUPPENS MEDLEMSKAP. Behörigheten har ingen egen modell: den som är aktiv medlem i `handelsedelar(plats).groupId` läser,
 * och reglerna kräver att händelsen finns och ligger i just den gruppen (annars öppnar en påhittad plats en annan grupps händelsefiler).
 * Server och delning slår upp medlemskapet via `gruppForPlats`, aldrig med hela strängen.
 */
export const HANDELSE_PREFIX = "handelse~";

/** Ett händelse-id: Firestores automatiska id:n (a-z, A-Z, 0-9) och det en app själv sätter. Inget `~`, inget `/`. */
export const HANDELSEIDFORM = POSTIDFORM;

/**
 * Hela platsen. Gruppdelen är `ID_FORM` ur katalogen (inte en kopia av den), så de två inte kan glida isär. Samma uttryck skrivs in i
 * regeln via `regelRegex`.
 */
export const HANDELSEFORM = platsform(HANDELSE_PREFIX, HANDELSEIDFORM);

/**
 * Formen för en plats som hör till ett objekt i gruppen: `<prefix><grupp>~<objekt-id>`. Gruppdelen är `ID_FORM` ur katalogen, id-delen får
 * objektets egen form. En enda konstruktion för händelsens och ärendets plats (regel 2), så att de inte kan glida isär.
 * @param {string} prefix
 * @param {RegExp} idForm
 * @returns {RegExp}
 */
function platsform(prefix, idForm) {
  return new RegExp(`^${prefix}${ID_FORM.source.replace(/^\^|\$$/g, "")}~${idForm.source.replace(/^\^|\$$/g, "")}$`);
}

/**
 * Platsen för ett objekt i en grupp, eller `null` när grupp-id:t eller objekt-id:t inte ger en plats med rätt form.
 * @param {string} prefix
 * @param {RegExp} form
 * @param {unknown} groupId
 * @param {unknown} objektId
 * @returns {{ plats: string | null, g: string, o: string }}
 */
function byggObjektplats(prefix, form, groupId, objektId) {
  const g = typeof groupId === "string" ? groupId.trim() : "";
  const o = typeof objektId === "string" ? objektId.trim() : "";
  const plats = `${prefix}${g}~${o}`;
  return { plats: form.test(plats) ? plats : null, g, o };
}

/**
 * Grupp-id och objekt-id ur en objektplats, eller `null` för allt annat.
 * @param {RegExp} form
 * @param {unknown} plats
 * @returns {{ groupId: string, id: string } | null}
 */
function objektdelar(form, plats) {
  if (typeof plats !== "string" || !form.test(plats)) return null;
  const [, groupId, id] = plats.split("~");
  return { groupId, id };
}

/**
 * Platsen för en händelses filer.
 * @param {unknown} groupId
 * @param {unknown} handelseId
 * @returns {string}
 */
export function handelseBibliotek(groupId, handelseId) {
  const { plats, g, o } = byggObjektplats(HANDELSE_PREFIX, HANDELSEFORM, groupId, handelseId);
  if (!plats) {
    throw new Error(`handelseBibliotek: grupp "${g}" och händelse "${o}" går inte att använda som plats. Ett grupp-id (a-z, 0-9, - och _) och ett händelse-id (a-z, A-Z, 0-9, - och _, utan ~ och /) krävs.`);
  }
  return plats;
}

/**
 * Är platsen en händelses bibliotek?
 * @param {unknown} plats
 * @returns {boolean}
 */
export function arHandelseBibliotek(plats) {
  return typeof plats === "string" && HANDELSEFORM.test(plats);
}

/**
 * Gruppen och händelsen ur en händelseplats, eller `null` för allt annat. Den enda platsen platsen tolkas på i klienten.
 * @param {unknown} plats
 * @returns {{ groupId: string, handelseId: string } | null}
 */
export function handelsedelar(plats) {
  const d = objektdelar(HANDELSEFORM, plats);
  return d ? { groupId: d.groupId, handelseId: d.id } : null;
}

/**
 * ⛔ ETT ÄRENDES FILER ÄR OCKSÅ EN PLATS (0.122.0, lifehub.app#366 punkt 3, docs/beslut/0007). Samma mönster som en händelses (0.121.0):
 * `arende~<grupp>~<id>` i `groupId`, där id:t är INKORGSPOSTENS id. Ärendet bor i appen (inkorgsposten är hemmet, GitHub en spegel), så ärendets
 * filer hör till posten och aldrig till spegelraden. Posten är densamma som alla andra bibliotekposter, så uppladdning, ljudspelare, utskrift och
 * delning fungerar utan ny kod.
 *
 * ⛔ PREFIXET KAN INTE KROCKA med en grupp, `mitt~<uid>`, `handelse~…` eller kalenderpostens `post~<id>`: ingen av dem har samma prefix, och ett grupp-id
 * (`ID_FORM`) har aldrig ett `~`.
 *
 * ⛔ GRUPPEN I PLATSEN ÄR GRUPPENS MEDLEMSKAP, som för en händelse. Slå alltid upp medlemskapet med `gruppForPlats`.
 */
export const ARENDE_PREFIX = "arende~";

/**
 * Ett ärende-id, alltså id:t på appens inkorgspost: Firestores automatiska id:n och det en app själv sätter. Samma form som en händelses
 * (`HANDELSEIDFORM`), inget `~` och inget `/`. En källa, så att de två inte glider isär.
 */
export const ARENDEIDFORM = HANDELSEIDFORM;

/** Hela platsen, med samma konstruktion som `HANDELSEFORM`. Samma uttryck skrivs in i regeln via `regelRegex`. */
export const ARENDEFORM = platsform(ARENDE_PREFIX, ARENDEIDFORM);

/**
 * Platsen för ett ärendes filer.
 * @param {unknown} groupId
 * @param {unknown} arendeId Inkorgspostens id.
 * @returns {string}
 */
export function arendeBibliotek(groupId, arendeId) {
  const { plats, g, o } = byggObjektplats(ARENDE_PREFIX, ARENDEFORM, groupId, arendeId);
  if (!plats) {
    throw new Error(`arendeBibliotek: grupp "${g}" och ärende "${o}" går inte att använda som plats. Ett grupp-id (a-z, 0-9, - och _) och ett ärende-id (a-z, A-Z, 0-9, - och _, utan ~ och /) krävs.`);
  }
  return plats;
}

/**
 * Är platsen ett ärendes bibliotek?
 * @param {unknown} plats
 * @returns {boolean}
 */
export function arArendeBibliotek(plats) {
  return typeof plats === "string" && ARENDEFORM.test(plats);
}

/**
 * Gruppen och ärendet ur en ärendeplats, eller `null` för allt annat.
 * @param {unknown} plats
 * @returns {{ groupId: string, arendeId: string } | null}
 */
export function arendedelar(plats) {
  const d = objektdelar(ARENDEFORM, plats);
  return d ? { groupId: d.groupId, arendeId: d.id } : null;
}

/**
 * ⛔ GRUPPENS EGNA PLATSER (0.155.0, cllp/ops-framework#469, CP 2026-10-29: "Man kan inte lägga till flera platser i en grupp. Om man vill ha den sorteringen. Det är detta som saknas."). Samma
 * mönster som en händelses och ett ärendes plats, med två skarvar i strängen: `plats~<grupp>~<id>`, där `<id>` är platsens eget id i gruppen (`PLATSIDFORM`).
 *
 * ⛔ SKILLNADEN MOT EN HÄNDELSES OCH ETT ÄRENDES PLATS ÄR ATT DEN HÄR ÄR GRUPPENS, INTE ETT OBJEKTS. En händelses filer hör till händelsen och följer den (ingen flytt dit eller därifrån), och ingen
 * händelse blir en rad i växlaren. En egen plats är till för det man själv sorterar (projekt, "Demos", "Live"): en vanlig plats i växlaren, med allt biblioteket kan (anteckningar, länkar, listor och
 * filer), och poster flyttas dit och därifrån som mellan gruppens bibliotek och Mitt bibliotek. Den räknas därför INTE av `arObjektbibliotek` och `beskrivObjektbibliotek`.
 *
 * ⛔ REGELN SLÅR INTE UPP PLATSEN. Gruppen står i id:t (`gruppForPlats`), behörigheten är gruppens medlemskap, och en plats utan dokument i platsernas samling är bara en plats som inte syns i växlaren. Alla
 * i gruppen ser alla platser, precis som gruppens bibliotek (regel 13: inga läsregler som avgör synlighet). Se `bibliotekregelfragment` med `platser: true`.
 *
 * ⛔ PREFIXET KAN INTE KROCKA med en grupp, `mitt~<uid>`, `handelse~…`, `arende~…` eller kalenderpostens `post~<id>`: ingen har samma prefix, och ett grupp-id (`ID_FORM`) har aldrig ett `~`.
 */
export const PLATS_PREFIX = "plats~";

/**
 * Ett plats-id: gemener, siffror, bindestreck och understreck, högst 24 tecken. Smalare än ett händelse-id med flit: id:t skrivs av en människa eller härleds ur ett namn (`harledPlatsId`) eller en tagg
 * (Projekt-modulen gör platsens id till projektets tagg), och det ska vara läsbart i en adress och aldrig skilja sig åt bara på versaler.
 */
export const PLATSIDFORM = /^[a-z0-9][a-z0-9_-]{0,23}$/;

/** Hela platsen. Gruppdelen är `ID_FORM` ur katalogen, som för händelsens. Samma uttryck skrivs in i regeln via `regelRegex`. */
export const PLATSFORM = platsform(PLATS_PREFIX, PLATSIDFORM);

/**
 * Platsen för en av gruppens egna platser. Kastar när grupp-id:t eller plats-id:t inte går att använda: en plats med fel form släpps aldrig in av reglerna, och en tyst felaktig plats vore en post ingen ser.
 * @param {unknown} groupId
 * @param {unknown} platsId
 * @returns {string}
 */
export function platsBibliotek(groupId, platsId) {
  const { plats, g, o } = byggObjektplats(PLATS_PREFIX, PLATSFORM, groupId, platsId);
  if (!plats) {
    throw new Error(`platsBibliotek: grupp "${g}" och plats "${o}" går inte att använda som plats. Ett grupp-id (a-z, 0-9, - och _) och ett plats-id (a-z, 0-9, - och _, högst 24 tecken, utan ~ och /) krävs.`);
  }
  return plats;
}

/**
 * Är platsen en av gruppens egna platser?
 * @param {unknown} plats
 * @returns {boolean}
 */
export function arPlatsBibliotek(plats) {
  return typeof plats === "string" && PLATSFORM.test(plats);
}

/**
 * Gruppen och plats-id:t ur en egen plats, eller `null` för allt annat.
 * @param {unknown} plats
 * @returns {{ groupId: string, platsId: string } | null}
 */
export function platsdelar(plats) {
  const d = objektdelar(PLATSFORM, plats);
  return d ? { groupId: d.groupId, platsId: d.id } : null;
}

/**
 * Är platsen ett objekts bibliotek, alltså en händelses eller ett ärendes? Det gäller allt som är gemensamt för de två: bara filer, ingen flytt dit
 * eller därifrån, och inte bland platserna i en väljare.
 * @param {unknown} plats
 * @returns {boolean}
 */
export function arObjektbibliotek(plats) {
  return arHandelseBibliotek(plats) || arArendeBibliotek(plats);
}

/**
 * Vilket slags objektbibliotek en plats är, med orden för det i ett felmeddelande: `slag` ("handelse" eller "arende"), `ord` ("en händelses bibliotek",
 * "ett ärendes bibliotek") och `objekt` ("händelsen", "ärendet"), eller `null` för en plats som inte är ett. Det enda stället orden skrivs, så att felen
 * om de två inte glider isär.
 * @param {unknown} plats
 * @returns {{ slag: "handelse" | "arende", ord: string, objekt: string } | null}
 */
export function beskrivObjektbibliotek(plats) {
  if (arHandelseBibliotek(plats)) return { slag: "handelse", ord: "en händelses bibliotek", objekt: "händelsen" };
  if (arArendeBibliotek(plats)) return { slag: "arende", ord: "ett ärendes bibliotek", objekt: "ärendet" };
  return null;
}

/**
 * Gruppen vars medlemskap gäller på platsen: en händelses, ett ärendes eller en egen plats (`plats~…`, 0.155.0) ger sin grupp, allt annat ges tillbaka som det är.
 *
 * ⛔ EN SANNING FÖR VEM SOM FÅR (regel 2). Delningstjänsten och appens server (utskrift, städning) slår upp medlemskapet med den här
 * i stället för att tolka strängen var för sig. Glömmer en server den nekas objektets filer, den släpper aldrig in fel person: ett
 * medlemskap med hela platsen som grupp finns inte.
 *
 * @param {string} plats
 * @returns {string}
 */
export function gruppForPlats(plats) {
  return handelsedelar(plats)?.groupId ?? arendedelar(plats)?.groupId ?? platsdelar(plats)?.groupId ?? plats;
}

/**
 * Format en fil får ha. Bild, ljud och dokument. En sort per fält hade varit
 * en andra typ, och CP valde en typ.
 */
/** Zip-arkivets MIME (0.234.0). Ett hem för strängen: `FILMIME`, `MIMEALIAS`, `mimeUrFilnamn`, `lagringsContentDisposition` och Storage-regeln läser den. */
export const ZIP_MIME = "application/zip";

/** CSV-filens MIME (0.288.0, cllp/lifehub.app#1067 skiva 5). Ett hem för strängen: `FILMIME`, `mimeUrFilnamn` och sammanställningens fil läser den. */
export const CSV_MIME = "text/csv";

/** GeoJSON-filens MIME (0.222.0, #763). Ett hem för strängen (0.228.0): `FILMIME`, `mimeUrFilnamn`, `mimeForFil` och `arKartfil` läser den. */
export const GEOJSON_MIME = "application/geo+json";

export const FILMIME = /** @type {const} */ ([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/aiff",
  "audio/flac",
  // ⛔ AAC (0.133.0, CP 2026-10-20: "Ladda upp ljudfil" med .aac för iOS). Listan är regelns och Storage-regelns (`filMimeMonster`), så formatet nås först när reglerna är deployade.
  "audio/aac",
  // ⛔ VIDEO (0.127.0, cllp/lifehub.app#358): mp4 och iPhones quicktime (.mov). Andra videoformat tas inte emot förrän någon ber om dem.
  "video/mp4",
  "video/quicktime",
  "application/pdf",
  "text/plain",
  // ⛔ MARKDOWN (0.209.0, cllp/lifehub.app#706). En .md läggs in som en anteckning (`markdownSomAnteckning`), och bara en text över `MAX_BIBLIOTEKTEXT` läggs in som fil i stället. Den visas som markdown i detaljen
  // (`TextForhandsvisning` med `markdown`), läses men redigeras inte. Samma tak som text/plain (`filTak`: ingen egen familj). Listan är regelns och Storage-regelns, så formatet nås först när reglerna är deployade.
  "text/markdown",
  // ⛔ CSV (0.288.0, cllp/lifehub.app#1067 skiva 5). Sammanställningen av vilka som var med läggs som en CSV-fil i gruppens bibliotek (`sammanstallningCsv`), och utan typen här nekade
  // `byggPost` den ("Formatet text/csv går inte att lägga in"). Samma tak som text/plain. En webbläsare kör aldrig CSV, så ingen tvingad nedladdning som för HTML. Listan är regelns och
  // Storage-regelns, så formatet nås först när reglerna är deployade.
  CSV_MIME,
  // ⛔ HTML-DOKUMENT (0.156.0, cllp/ops-framework#472). En HTML-fil kan köra kod, och får därför bara ritas i en avspärrad ruta (`HTML_SANDBOX` i `htmldokument.js`), aldrig som en sida i appens ursprung.
  // Samma tak som text. Lagringen sparar den som `text/html; charset=utf-8` med `Content-Disposition: attachment`, så att en direktlänk laddar ned filen och aldrig ritar den.
  "text/html",
  // ⛔ OFFICEDOKUMENT (0.180.0, CP 2026-11-03 med en skärmbild av "Formatet application/vnd.openxmlformats-officedocument.wordprocessingml.document går inte att lägga in": "VI behöver kunna ha
  // officedokument i LIfe Hub"). Word, Excel och PowerPoint i sina nuvarande format. De visas inte i appen (det hade krävt ett tungt bibliotek, CP samma dag: "Gör inget som tynger appen"): de laddas ned
  // och öppnas i enhetens egen app. ⛔ DE ÄLDRE FORMATEN (.doc, .xls, .ppt) OCH MAKROFORMATEN (.docm, .xlsm, .pptm) TAS INTE EMOT: de kan bära makron, och ingen har bett om dem.
  // ⛔ DE VISAS I APPEN (0.277.0, cllp/lifehub.app#884). Raden ovan sade att de bara laddas ned, och det slutade vara sant: Excel visas som blad i tabell, Word som text med rubriker och
  // PowerPoint bild för bild som text (`OfficeForhandsvisning`, `officefilSort`). Utan bibliotek: zip-läsaren och en liten XML-läsare i ramverket, och vyn hämtas först när den visas.
  DOCX_MIME,
  XLSX_MIME,
  PPTX_MIME,
  // ⛔ JSON OCH GEOJSON (0.222.0, cllp/lifehub.app#763, CP 2026-11-11: kartdata till Travel Agent). Samma tak som text och PDF. En webbläsare kör aldrig JSON, så ingen tvingad
  // nedladdning som för HTML. Listan är regelns och Storage-regelns.
  // ⛔ DE VISAS I APPEN (0.224.0 och 0.228.0, cllp/lifehub.app#765). Raden här sade förut att de bara laddas ned, och det slutade vara sant när kartan kom: en GeoJSON-fil ritas som karta
  // (`KartaForhandsvisning`), och en annan JSON-fil som text. Vilket avgör `arKartfil`, och typen vid uppladdning `mimeForFil`.
  "application/json",
  GEOJSON_MIME,
  // ⛔ ZIP (0.234.0). CP 2026-11-16: "Kan vi lägga till zip-filer i biblioteket? Vore bra." och "Yes, kör zip". Samma tak som dokumenten (25 MB, `MAX_BIBLIOTEKFIL`). Ett arkiv visas
  // inte i appen: det laddas ned och öppnas i enhetens egen app. Lagringen sparar det med `Content-Disposition: attachment` (`lagringsContentDisposition`), som HTML, så att en
  // direktlänk alltid laddar ned. Windows säger application/x-zip-compressed (`MIMEALIAS`), och en tom typ ges av ändelsen (`mimeUrFilnamn`).
  ZIP_MIME,
  // ⛔ SIE (0.268.0, cllp/lifehub.app#884, CP 2026-11-18: "Jag skulle vilja kunna ha stöd för SIE filer i biblioteket och API:et"). Bokföringens exportformat, text i PC8.
  // SIE har ingen registrerad typ, och en `.se` fick därför tom typ och nekades. Nu ger ändelsen typen (`mimeUrFilnamn`), och detaljen visar filen tolkad (`SieForhandsvisning`).
  // Samma tak som text. Listan är regelns och Storage-regelns, så formatet nås först när reglerna är deployade.
  SIE_MIME,
  // ⛔ KALENDER OCH KONTAKTER (0.269.0, cllp/lifehub.app#884 punkt 5, CP 2026-11-18: "Kör alla i ett svep"). En inbjudan (`.ics`) och en kontakt (`.vcf`) visas tolkade
  // (`KalenderfilForhandsvisning`). Samma tak som text. Äldre program säger `text/x-vcard` eller `text/directory` (`MIMEALIAS`). Listan är regelns och Storage-regelns.
  KALENDERFIL_MIME,
  KONTAKTFIL_MIME,
  // ⛔ SPARADE MEJL (0.270.0, cllp/lifehub.app#884 punkt 4). En `.eml` visas tolkad, som text och aldrig som HTML (`MejlfilForhandsvisning`). Samma tak som en fil.
  // `.msg` (Outlook) tas inte emot: den är ett binärt format som inte visas, och ingen har bett om att ladda ned den härifrån. Listan är regelns och Storage-regelns.
  MEJLFIL_MIME,
  // RITNING (cllp/lifehub.app#989, steg 3). Skissramverkets spec, en `.skiss.json`, får en egen typ vid uppladdningen (`mimeForFil`), så att den blir ett dokument med versioner
  // som ett HTML-dokument (`VERSIONERADMIME`). Samma tak som text. Listan är regelns och Storage-regelns, så formatet nås först när reglerna är deployade.
  RITNING_MIME,
  // XML OCH E-FAKTUROR (cllp/lifehub.app#884, CP 2026-11-18). En e-faktura i Peppol BIS 3 (UBL 2.1) visas som faktura eller kreditnota, och annan XML med indrag
  // (`XmlForhandsvisning`). Vilket avgör rotelementets namnrymd när filen visas, inte namnet. Samma tak som en fil. Webbläsare säger ibland `text/xml` (`MIMEALIAS`).
  // XML laddas upp som en bilaga (`BILAGAMIME`). Listan är regelns och Storage-regelns, så formatet nås först när reglerna är deployade.
  XML_MIME,
  // ⛔ APPLES iWORK (cllp/lifehub.app#884 punkt 3, CP 2026-11-18: "Apple-dokument (`.pages`, `.numbers`, `.key`): förhandsvisning via den inbäddade PDF:en eller miniatyren i paketet,
  // och nedladdning annars"). Ett iWork-dokument är ett zip-arkiv, och innehållet (Apples binära IWA-format) går inte att läsa i webbläsaren utan ett tungt bibliotek. Detaljen visar
  // i stället bilden eller PDF:en som Pages, Numbers och Keynote själva sparar i filen (`IworkForhandsvisning`, `iworkForhandsvisning`), och Ladda ned står kvar. Samma tak som en fil.
  // Safari och Chrome på en Mac säger `application/x-iwork-…` (`MIMEALIAS`), Windows och Android ingenting (`mimeUrFilnamn`). Listan är regelns och Storage-regelns, så formatet nås
  // först när reglerna är deployade.
  PAGES_MIME,
  NUMBERS_MIME,
  KEYNOTE_MIME,
]);

/**
 * Taken per MIME-familj, UTÖVER `MAX_BIBLIOTEKFIL` som gäller allt annat. ⛔ ETT HEM FÖR VARJE TAK (regel 2): `filTak` (klienten),
 * Firestore-regeln för posten och Storage-regeln läser alla ur den här listan. Före 0.127.0 stod ljudets tak som en kopia i
 * båda reglerna (`'^audio/.*'` i regler.js) och som en `startsWith("audio/")` i `filTak`: en tredje familj hade krävt tre handskrivna
 * ändringar, och den som glömde en hade fått en klient som släpper in en fil lagringen nekar.
 *
 * @type {ReadonlyArray<{ familj: string, monster: string, tak: number, ord: string }>}
 */
export const FILTAK = Object.freeze([
  Object.freeze({ familj: "audio", monster: "^audio/.*", tak: MAX_BIBLIOTEKLJUD, ord: "ljud" }),
  Object.freeze({ familj: "video", monster: "^video/.*", tak: MAX_BIBLIOTEKVIDEO, ord: "video" }),
]);

/**
 * Regeluttrycket för filens storlek, härlett ur `MAX_BIBLIOTEKFIL` och `FILTAK`: under det allmänna taket, eller under familjens tak.
 *
 * @param {string} mime Regeluttrycket för filens MIME, till exempel `d.fil.mime`.
 * @param {string} storlek Regeluttrycket för filens storlek, till exempel `d.fil.byte`.
 * @param {string} [radbrott] Mellanrummet före varje alternativ. Förval ett blanksteg (en rad); Storage-regeln skickar ett radbrott med indrag.
 * @returns {string}
 */
export function filtakRegel(mime, storlek, radbrott = " ") {
  const grenar = FILTAK.map((g) => `${radbrott}|| (${mime}.matches('${g.monster}') && ${storlek} <= ${g.tak})`).join("");
  return `(${storlek} <= ${MAX_BIBLIOTEKFIL}${grenar})`;
}

/** Fälten i `fil`. Samma lista i regelns `hasOnly`. */
export const FILFALT = /** @type {const} */ (["sokvag", "namn", "mime", "byte", "klar"]);

/**
 * Felen som `inmatningsfel`, `postFel` och filprövningen ger, på svenska och engelska (cllp/ops-framework#691 punkt 4).
 * Vyn (`OpsBibliotek`) visar dem för personen, så de följer `sprak`. Förvalet är svenska: servern och API:et anropar utan språk
 * och får samma text som förut, tills API:et har ett språkfält.
 * @type {import("./ord.js").Ordbok}
 */
const ORD_BIBLIOTEKFEL = {
  filFinnsInte: { sv: "Filen finns inte. Uppladdningen blev troligen inte klar. Ladda upp filen igen.", en: "The file does not exist. The upload probably did not finish. Upload the file again." },
  filEjBehorighet: { sv: "Du har inte behörighet att öppna filen.", en: "You do not have permission to open the file." },
  filEjHamtad: { sv: "Filen gick inte att hämta just nu. Försök igen om en stund.", en: "The file could not be fetched right now. Try again in a moment." },
  filIngenAdress: { sv: "Filen har ingen adress.", en: "The file has no address." },
  htmlBaraVersion: { sv: "Bara ett HTML-dokument eller en ritning har versioner.", en: "Only an HTML document or a drawing has versions." },
  htmlVersionObjekt: { sv: "version ska vara ett objekt med nr, av och tid.", en: "version must be an object with nr, av and tid." },
  htmlVersionFalt: { sv: "Versionen har fälten {falt}, och de hör inte dit.", en: "The version has the fields {falt}, and they do not belong there." },
  htmlVersionNr: { sv: "Versionens nr ska vara ett heltal från 2 till {max}. Version 1 har inget fält.", en: "The version nr must be an integer from 2 to {max}. Version 1 has no field." },
  htmlVersionTid: { sv: "Versionens tid ska vara ett heltal, millisekunder.", en: "The version time must be an integer, in milliseconds." },
  htmlVersionSaknarSkrivare: { sv: "Versionen saknar vem som skrev den.", en: "The version is missing who wrote it." },
  htmlVersionManniska: { sv: "En version skrivs av en medlem, och typen på den som skrev är manniska.", en: "A version is written by a member, and the writer type is manniska." },
  inteLjudfil: { sv: "Det där är inte en ljudfil. Välj en ljudfil: m4a, mp3, wav, aac, ogg eller flac.", en: "That is not an audio file. Choose an audio file: m4a, mp3, wav, aac, ogg or flac." },
  filSaknarNamn: { sv: "Filen saknar namn.", en: "The file is missing a name." },
  filnamnLangd: { sv: "Filnamnet är {n} tecken. Taket är {max}.", en: "The file name is {n} characters. The limit is {max}." },
  filnamnSnedstreck: { sv: "Filnamnet innehåller ett snedstreck.", en: "The file name contains a slash." },
  filFormat: { sv: "Formatet \"{mime}\" går inte att lägga in. Giltiga: {giltiga}.", en: "The format \"{mime}\" cannot be added. Valid: {giltiga}." },
  filTom: { sv: "Filen är tom.", en: "The file is empty." },
  filByteTak: { sv: "Filen är {byte} byte. Taket är {tak}.", en: "The file is {byte} bytes. The limit is {tak}." },
  filByteTakFamilj: { sv: "Filen är {byte} byte. Taket är {tak} för {familj}.", en: "The file is {byte} bytes. The limit is {tak} for {familj}." },
  familjLjud: { sv: "ljud", en: "audio" },
  familjVideo: { sv: "video", en: "video" },
  tom: { sv: "(tom)", en: "(empty)" },
  filSaknas: { sv: "Filen saknas.", en: "The file is missing." },
  filFalt: { sv: "Filen har fälten {falt}, och de hör inte dit.", en: "The file has the fields {falt}, and they do not belong there." },
  filKlar: { sv: "Filens klar-markering ska vara sant eller falskt.", en: "The file ready flag must be true or false." },
  sokvagSaknas: { sv: "Sökvägen saknas.", en: "The path is missing." },
  sokvagLangd: { sv: "Sökvägen är {n} tecken. Taket är {max}.", en: "The path is {n} characters. The limit is {max}." },
  sokvagOlaslig: { sv: "Sökvägen går inte att läsa.", en: "The path cannot be read." },
  utskriftText: { sv: "Utskriften ska vara text.", en: "The transcript must be text." },
  utskriftLangd: { sv: "Utskriften är {n} tecken. Taket är {max}.", en: "The transcript is {n} characters. The limit is {max}." },
  utskriftBaraLjud: { sv: "Bara ett ljud har en utskrift.", en: "Only an audio item has a transcript." },
  ljudMetaBara: { sv: "Bara ett ljud har längd och våg.", en: "Only an audio item has length and waveform." },
  durationMs: { sv: "durationMs ska vara ett heltal i millisekunder, från 1 till {max}.", en: "durationMs must be an integer in milliseconds, from 1 to {max}." },
  vagForm: { sv: "Vågen ska vara en sträng med {n} tecken, ett per topp, ur A-Z, a-z, 0-9, - och _.", en: "The waveform must be a string of {n} characters, one per peak, from A-Z, a-z, 0-9, - and _." },
  utskriftJobbBara: { sv: "Bara ett ljud har ett utskriftsjobb.", en: "Only an audio item has a transcription job." },
  utskriftJobbObjekt: { sv: "utskriftJobb ska vara ett objekt.", en: "utskriftJobb must be an object." },
  typOkand: { sv: "Biblioteket känner typen \"{typ}\". Giltiga: {giltiga}.", en: "The library does not know the type \"{typ}\". Valid: {giltiga}." },
  rubrikSaknas: { sv: "Rubriken saknas.", en: "The title is missing." },
  rubrikLangd: { sv: "Rubriken är {n} tecken. Taket är {max}.", en: "The title is {n} characters. The limit is {max}." },
  listaFremmande: { sv: "En lista har rubrik och poster, och fältet {falt} hör inte dit.", en: "A list has a title and items, and the field {falt} does not belong there." },
  anteckningFremmande: { sv: "En anteckning har text, och fältet {falt} hör inte dit.", en: "A note has text, and the field {falt} does not belong there." },
  anteckningAdress: { sv: "En anteckning har text, och ingen adress.", en: "A note has text, and no address." },
  anteckningFil: { sv: "En anteckning har text, och ingen fil.", en: "A note has text, and no file." },
  anteckningUtskrift: { sv: "En anteckning har text, och ingen utskrift.", en: "A note has text, and no transcript." },
  anteckningUtskriftJobb: { sv: "En anteckning har text, och inget utskriftsjobb.", en: "A note has text, and no transcription job." },
  anteckningLangd: { sv: "En anteckning har text, och ingen längd.", en: "A note has text, and no length." },
  anteckningSaknarText: { sv: "Anteckningen saknar text.", en: "The note is missing text." },
  textLangd: { sv: "Texten är {n} tecken. Taket är {max}.", en: "The text is {n} characters. The limit is {max}." },
  filFremmande: { sv: "En fil har en fil, och fältet {falt} hör inte dit.", en: "A file item has a file, and the field {falt} does not belong there." },
  filBrodtext: { sv: "En fil har en fil, och ingen brödtext.", en: "A file item has a file, and no body text." },
  filAdress: { sv: "En fil har en fil, och ingen adress.", en: "A file item has a file, and no address." },
  lankPoster: { sv: "En länk har en adress, och inga poster.", en: "A link has an address, and no items." },
  lankVersion: { sv: "En länk har en adress, och ingen version.", en: "A link has an address, and no version." },
  lankBrodtext: { sv: "En länk har en adress, och ingen brödtext.", en: "A link has an address, and no body text." },
  lankFil: { sv: "En länk har en adress, och ingen fil.", en: "A link has an address, and no file." },
  lankUtskrift: { sv: "En länk har en adress, och ingen utskrift.", en: "A link has an address, and no transcript." },
  lankUtskriftJobb: { sv: "En länk har en adress, och inget utskriftsjobb.", en: "A link has an address, and no transcription job." },
  lankLangd: { sv: "En länk har en adress, och ingen längd.", en: "A link has an address, and no length." },
  lankSaknarAdress: { sv: "Länken saknar adress.", en: "The link is missing an address." },
  adressHttp: { sv: "Adressen ska börja med http eller https.", en: "The address must start with http or https." },
  adressOlaslig: { sv: "Adressen går inte att läsa. Den ska börja med http:// eller https:// och sakna mellanslag.", en: "The address cannot be read. It must start with http:// or https:// and contain no spaces." },
  adressLangd: { sv: "Adressen är {n} tecken. Taket är {max}.", en: "The address is {n} characters. The limit is {max}." },
  kallaStammerInte: { sv: "Källan \"{kalla}\" stämmer inte med adressen, som är \"{harledd}\". Källan härleds ur adressen och väljs inte.", en: "The source \"{kalla}\" does not match the address, which is \"{harledd}\". The source is derived from the address and is not chosen." },
  omslagHttps: { sv: "Omslaget ska vara en https-adress utan mellanslag.", en: "The cover must be an https address without spaces." },
  omslagLangd: { sv: "Omslagets adress är {n} tecken. Taket är {max}.", en: "The cover address is {n} characters. The limit is {max}." },
  listaSaknarPoster: { sv: "Listan saknar poster. En tom lista har poster: [].", en: "The list is missing items. An empty list has items: []." },
  listaLangd: { sv: "Listan har {n} poster. Taket är {max}.", en: "The list has {n} items. The limit is {max}." },
  listaPostid: { sv: "\"{id}\" är inte ett postid. Ett id har bokstäver, siffror, - och _, högst 128 tecken, utan snedstreck.", en: "\"{id}\" is not an item id. An id has letters, digits, - and _, at most 128 characters, without slashes." },
  listaDubblett: { sv: "Samma post står två gånger i listan.", en: "The same item appears twice in the list." },
  postSaknas: { sv: "Posten saknas.", en: "The item is missing." },
  postOkandaFalt: { sv: "Fälten {falt} hör inte till en bibliotekspost.", en: "The fields {falt} do not belong to a library item." },
  gruppId: { sv: "Gruppen \"{grupp}\" är inte ett grupp-id.", en: "The group \"{grupp}\" is not a group id." },
  handelseBibliotekStor: { sv: "En händelses bibliotek", en: "An event library" },
  arendeBibliotekStor: { sv: "Ett ärendes bibliotek", en: "A case library" },
  objektHarFiler: { sv: "{objekt} har filer, och inga anteckningar, länkar eller listor.", en: "{objekt} has files, and no notes, links or lists." },
  postSaknarSkapare: { sv: "Posten saknar vem som skrev den.", en: "The item is missing who wrote it." },
  postManniska: { sv: "En bibliotekspost skrivs av en medlem, och typen på skaparen är manniska.", en: "A library item is written by a member, and the creator type is manniska." },
  skapareFalt: { sv: "Skaparen har fälten {falt}, och de hör inte dit.", en: "The creator has the fields {falt}, and they do not belong there." },
  skapadHeltal: { sv: "skapad ska vara ett heltal, millisekunder.", en: "skapad must be an integer, in milliseconds." },
  andradHeltal: { sv: "andrad ska vara ett heltal, millisekunder.", en: "andrad must be an integer, in milliseconds." },
  andradForeSkapad: { sv: "andrad ligger före skapad.", en: "andrad is before skapad." },
  skaparensVia: { sv: "Skaparens {fel}", en: "The creator's {fel}" },
};

/**
 * Ett fel ur `ORD_BIBLIOTEKFEL` på språket, med platshållarna ifyllda (#691).
 * @param {keyof typeof ORD_BIBLIOTEKFEL} nyckel
 * @param {string} [sprak]
 * @param {Record<string, string | number>} [vard]
 * @returns {string}
 */
function felord(nyckel, sprak = "sv", vard = {}) {
  return ordet(ORD_BIBLIOTEKFEL, nyckel, sprak).replace(/\{(\w+)\}/g, (/** @type {string} */ hel, /** @type {string} */ n) => (Object.hasOwn(vard, n) ? String(vard[n]) : hel));
}

/**
 * Ett fel när filens adress hämtas, som en text för människor (lifehub.app, CP 2026-10-18).
 *
 * ⛔ ALDRIG LAGRINGENS RÅA FEL I VYN. "Firebase Storage: Object grupper/... does not exist (storage/object-not-found)" säger
 * ingenting till den som ser posten, och visar en sökväg. Ett fel utan lagringskod (appens egna) går igenom som det är.
 *
 * @param {unknown} e
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string}
 */
export function filadressFel(e, sprak = "sv") {
  const kod = e && typeof e === "object" && typeof (/** @type {any} */ (e).code) === "string" ? /** @type {any} */ (e).code : "";
  const text = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  const lagring = kod.startsWith("storage/") || /firebase storage|\(storage\//i.test(text);
  if (kod === "storage/object-not-found" || (lagring && /object-not-found|does not exist/i.test(text))) {
    return felord("filFinnsInte", sprak);
  }
  if (kod === "storage/unauthorized" || kod === "storage/unauthenticated" || (lagring && /unauthorized|unauthenticated/i.test(text))) {
    return felord("filEjBehorighet", sprak);
  }
  if (lagring) return felord("filEjHamtad", sprak);
  return text || felord("filIngenAdress", sprak);
}

/**
 * `matches()`-uttrycket för MIME, härlett ur `FILMIME`. Regeln och storage-regeln
 * skriver in det här, så listan inte kan glida isär.
 * @returns {string}
 */
export function filMimeMonster() {
  return `^(${FILMIME.map(mimeLiteral).join("|")})$`;
}

/**
 * En MIME som bokstavlig text i ett `matches()`-uttryck. ⛔ `+` OCH `.` SOM TECKENKLASS (0.222.0, #763): `application/geo+json` hade annars blivit `geo` följt av
 * ett eller flera `o`, och punkterna i Office-typerna matchade vilket tecken som helst. En teckenklass betyder samma sak i RE2 (reglerna) och i JavaScript,
 * och behöver inget bakstreck som reglernas strängar och JavaScripts mallsträngar läser olika.
 * @param {string} mime
 */
function mimeLiteral(mime) {
  return mime.replace(/[.+]/g, "[$&]");
}

/**
 * Teckenkodningen en textfil får som innehållstyp i lagringen (0.153.0, cllp/ops-framework#460 punkt 3, lifehub.app QA-fynd 5).
 *
 * ══ ⛔ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * En uppladdad `.txt` öppnades med trasig teckenkodning ("fÃ¶r" i stället för "för"): filen sparades som `text/plain` UTAN `charset`, och webbläsaren gissar när länken öppnas direkt från lagringen. `normaliseraMime`
 * skär bort allt efter `;` av ett gott skäl (postens `fil.mime` är en nyckel som regeln och `filSort` jämför mot), så kodningen kunde aldrig följa med. Den följer nu med på ETT ställe: innehållstypen
 * på lagringsobjektet, och bara där. Postens `fil.mime` är oförändrat `text/plain`, och Firestore-regeln för posten är orörd.
 *
 * ⛔ STORAGE-REGELN ÄR DEN ENDA SOM RÖRS, OCH DEN MÅSTE VARA DEPLOYAD FÖRE KLIENTEN. `filContentTypeMonster` släpper in BÅDA formerna (`text/plain` och `text/plain; charset=utf-8`), så en äldre klient mot nya regler
 * fungerar som förut. En ny klient mot GAMLA regler får sin textfil nekad av lagringen (andra filer påverkas inte), och posten tas tillbaka som vid varje avbruten uppladdning. En regel i `main` är inte
 * en regel i produktion.
 *
 * @param {unknown} mime Postens MIME, redan normaliserad.
 * @returns {string} Innehållstypen att ladda upp med: `text/plain; charset=utf-8` för en textfil, annars samma MIME.
 */
export function lagringsContentType(mime) {
  const m = normaliseraMime(mime);
  return m.startsWith("text/") ? `${m}; charset=utf-8` : m;
}

/**
 * HTML-dokument (0.156.0, cllp/ops-framework#472).
 *
 * ══ ⛔ VARFÖR HTML ÄR EN EGEN SORT FIL ═══════════════════════════════════════════════════════════════════════════
 *
 * En HTML-fil kan köra kod. Ritad i appens eget ursprung kunde koden läsa inloggningen hos den som öppnar filen och handla i hens namn: vem som helst i gruppen kunde ta över de andras konton genom att ladda upp en fil.
 * Därför ritas en HTML-fil bara i en avspärrad ruta (`HTML_SANDBOX` i `htmldokument.js`), och en direktlänk till filen laddar ned den (`lagringsContentDisposition`) och ritar den aldrig.
 * Den är i övrigt en vanlig filpost: samma tak som text, samma plats, samma regler. Det som skiljer är att ett HTML-dokument har versioner (`htmldokument.js`).
 */
export const HTML_MIME = "text/html";

/**
 * Typerna som gör en filpost till ett dokument med versioner (cllp/lifehub.app#989, steg 3): HTML (0.156.0) och ritningen. Varje sparning av ett sådant dokument är en ny version,
 * den förra finns kvar och kan återställas (`htmldokument.js`), och objektet för en version skrivs aldrig över (Storage-regeln, `versioneradContentTypeMonster`).
 *
 * ETT HEM (regel 2): Firestore-regeln (`opsBibliotekArHtml`), Storage-regeln, versionstjänsten (`createHtmlDokumentService`), datalagret och versionsvyn läser den här listan. En tredje sort
 * som ska ha versioner läggs till här och ingen annanstans.
 */
export const VERSIONERADMIME = /** @type {const} */ ([HTML_MIME, RITNING_MIME]);

/**
 * Är MIME:n en av dem som har versioner (`VERSIONERADMIME`)? Efter `normaliseraMime`.
 * @param {unknown} mime
 * @returns {boolean}
 */
export function arVersioneratMime(mime) {
  return (/** @type {readonly string[]} */ (VERSIONERADMIME)).includes(normaliseraMime(mime));
}

/**
 * Mönstret Storage-regeln känner ett versionerat dokuments objekt på (`VERSIONERADMIME`), med eller utan parametrar efter typen. Ett sådant objekt skrivs aldrig över.
 * @returns {string}
 */
export function versioneradContentTypeMonster() {
  return `^(${VERSIONERADMIME.map(mimeLiteral).join("|")}).*`;
}

/**
 * Mönstret för ett dokument med versioner i Firestore-regeln (`opsBibliotekArHtml`): exakt en av typerna i `VERSIONERADMIME`.
 * HÅRD REGEL, MÄTT 2026-11-30 (cllp/lifehub.app#989): versionsstegets regel ligger på Firestores tak på 1000 uttryck. `in [...]` kostade så mycket att
 * skaparens eget steg från version 1 till 2 nekades i appens regelprov, och ett enda `&& true` till på main gjorde detsamma. `matches` kostar som ett `==`.
 */
export function versioneradMimeMonster() {
  return `^(${VERSIONERADMIME.map(mimeLiteral).join("|")})$`;
}

/** Så många versioner ett HTML-dokument får ha. Samma tal i regeln (`version.nr`) och i versionsdokumentet. */
export const MAX_HTMLVERSION = 1000;

/** Fälten i postens `version`: numret på den nuvarande versionen, vem som skrev den och när. En post som aldrig uppdaterats har inget fält och är version 1. */
export const HTMLVERSIONSFALT = /** @type {const} */ (["nr", "av", "tid"]);

/**
 * Är MIME:n HTML? Efter `normaliseraMime`, så `text/html; charset=utf-8` är det också.
 * @param {unknown} mime
 * @returns {boolean}
 */
export function arHtmlMime(mime) {
  return normaliseraMime(mime) === HTML_MIME;
}

/**
 * Mönstret Storage-regeln kräver av `Content-Disposition` på en HTML-fil: den ska börja med `attachment`. Härlett ur samma ord som `lagringsContentDisposition` skriver.
 */
export const HTML_DISPOSITIONSMONSTER = "^attachment(;.*)?$";

/**
 * Formaten som alltid laddas upp som en bilaga (`Content-Disposition: attachment`), och som Storage-regeln nekar utan den: HTML (0.156.0), som kan köra kod, och zip (0.234.0), som
 * aldrig ska öppnas av webbläsaren som något annat än en nedladdning. ⛔ OCH ETT SPARAT MEJL (0.270.0, #884): det kan bära HTML och bilder från nätet, och en direktlänk ska ladda ned det,
 * aldrig låta webbläsaren rita det. I appen visas det som text (`MejlfilForhandsvisning`).
 *
 * EN RITNING (`RITNING_MIME`, cllp/lifehub.app#989 steg 3) ÄR INTE EN BILAGA, fast den har versioner som HTML. Skälet till att HTML laddas ned är att dess kod hade körts i lagringens
 * ursprung när någon öppnade en direktlänk. En ritning är JSON, och en webbläsare kör aldrig JSON: den visar texten eller laddar ned den. En bilaga hade inte skyddat mot något, och den
 * hade lagt ett krav på varje väg som laddar upp en ritning (klienten, appens API och chatten) som Storage-regeln nekar utan. Det som skyddar historiken, att ett objekt aldrig skrivs
 * över, gäller ritningen lika väl (`versioneradContentTypeMonster`).
 *
 * XML ÄR EN BILAGA (cllp/lifehub.app#884), till skillnad från JSON. En webbläsare som öppnar `application/xml` direkt ritar dokumentet, och ett element i XHTML:s
 * namnrymd i det är en sida: ett `<script>` där körs i lagringens ursprung, precis som i en HTML-fil. I appen visas XML som text (`XmlForhandsvisning`).
 */
export const BILAGAMIME = /** @type {const} */ ([HTML_MIME, ZIP_MIME, MEJLFIL_MIME, XML_MIME]);

/** Mönstret Storage-regeln känner en bilaga på (`BILAGAMIME`), med eller utan parametrar efter typen. */
export function bilagaContentTypeMonster() {
  return `^(${BILAGAMIME.map(mimeLiteral).join("|")}).*`;
}

/**
 * `Content-Disposition` som en HTML-fil laddas upp med (0.156.0): `attachment`, så att en direktlänk till filen laddas ned och aldrig ritas av webbläsaren. Filen ritas bara i den avspärrade rutan.
 *
 * ⛔ STORAGE-REGELN KRÄVER DET OCH `lagringsregelfragment` NEKAR EN HTML-FIL UTAN (`HTML_DISPOSITIONSMONSTER`). Gäller klienten. En signerad adress från servern går förbi reglerna, så appens API sätter samma rubrik själv i `filer/klar`.
 * Filnamnet står med en ASCII-reserv och en UTF-8-form (RFC 6266), så att å, ä och ö hålls hela i nedladdningen.
 *
 * @param {unknown} mime
 * @param {unknown} namn Filens namn.
 * @returns {string | undefined} Rubrikens värde för en HTML-fil och (0.234.0) ett zip-arkiv (`BILAGAMIME`), annars `undefined` (andra filer sätter ingen).
 */
export function lagringsContentDisposition(mime, namn) {
  const m = normaliseraMime(mime);
  if (!(/** @type {readonly string[]} */ (BILAGAMIME)).includes(m)) return undefined;
  const ren = str(namn).replace(/[\u0000-\u001f\u007f]/g, "").replace(/[\\/]/g, "_") || (m === ZIP_MIME ? "arkiv.zip" : m === MEJLFIL_MIME ? "mejl.eml" : m === XML_MIME ? "dokument.xml" : "dokument.html");
  const ascii = ren.replace(/[^A-Za-z0-9._ -]/g, "_");
  const utf8 = encodeURIComponent(ren).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

/**
 * Skälet till att postens `version` inte håller, eller `null`. En post utan fältet är version 1 och håller. Fältet hör bara till ett HTML-dokument.
 *
 * @param {Record<string, unknown>} d Hela posten.
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string | null}
 */
export function htmlVersionFel(d, sprak = "sv") {
  if (!("version" in d) || d.version == null) return null;
  const fil = /** @type {{ mime?: unknown } | undefined} */ (d.fil && typeof d.fil === "object" ? d.fil : undefined);
  if (!arVersioneratMime(fil?.mime)) return felord("htmlBaraVersion", sprak);
  const v = d.version;
  if (typeof v !== "object" || Array.isArray(v)) return felord("htmlVersionObjekt", sprak);
  const okanda = Object.keys(v).filter((k) => !(/** @type {readonly string[]} */ (HTMLVERSIONSFALT).includes(k)));
  if (okanda.length > 0) return felord("htmlVersionFalt", sprak, { falt: okanda.join(", ") });
  const { nr, av, tid } = /** @type {Record<string, unknown>} */ (v);
  if (!Number.isInteger(nr) || /** @type {number} */ (nr) < 2 || /** @type {number} */ (nr) > MAX_HTMLVERSION) return felord("htmlVersionNr", sprak, { max: MAX_HTMLVERSION });
  if (!Number.isInteger(tid) || /** @type {number} */ (tid) < 0) return felord("htmlVersionTid", sprak);
  if (!av || typeof av !== "object") return felord("htmlVersionSaknarSkrivare", sprak);
  const skrivare = byggSkapare(/** @type {any} */ (av));
  if (!skrivare.uid) return felord("htmlVersionSaknarSkrivare", sprak);
  if (skrivare.typ !== "manniska") return felord("htmlVersionManniska", sprak);
  return null;
}

/** Så många byte av en textfil som detaljen visar (0.153.0, ops-framework#460 punkt 3). En textfil får vara `MAX_BIBLIOTEKFIL`, och en detalj som ritar 25 MB text är en flik som hänger sig. */
export const TEXTFORHANDS_BYTE = 100_000;

/**
 * Textfilens byte som text (0.153.0, ops-framework#460 punkt 3): UTF-8, och Windows-1252 när byten inte är giltig UTF-8 (en fil sparad som "ANSI" i Anteckningar). Utan reserven blev varje ä en ersättningsruta.
 *
 * @param {Uint8Array} bytes
 * @param {boolean} [avklippt] Byten är början av en längre fil. Ett tecken som klipps mitt i är då inte ett fel och visas inte: det ofullständiga slutet hoppas över.
 * @returns {string}
 */
export function avkodaTextfil(bytes, avklippt = false) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes, { stream: avklippt });
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/**
 * `matches()`-uttrycket för innehållstypen på ett lagringsobjekt, härlett ur `FILMIME` som `filMimeMonster`, men med den valfria teckenkodningen efter en text-MIME (`lagringsContentType`). Bara Storage-regeln
 * skriver in det här: Firestore-regeln för posten jämför `fil.mime`, som aldrig bär en kodning.
 * @returns {string}
 */
export function filContentTypeMonster() {
  return `^(${FILMIME.map((m) => (m.startsWith("text/") ? `${mimeLiteral(m)}(; charset=utf-8)?` : mimeLiteral(m))).join("|")})$`;
}

/**
 * Rubriken på en ny idé: ordet Idé, datum och tid. Personen kan döpa om den.
 *
 * @param {Date} [nu]
 * @returns {string}
 */
export function ideRubrik(nu = new Date()) {
  const d = nu instanceof Date && !Number.isNaN(nu.getTime()) ? nu : new Date();
  const pad = (/** @type {number} */ n) => String(n).padStart(2, "0");
  return `Idé ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Rubriken en ny anteckning får när rubriken lämnas tom: "Anteckning 18 okt 00:47" (CP 2026-10-18).
 *
 * ⛔ INTE DEN TRANSKRIBERADE TEXTEN. Förut fick en inpratad anteckning sin text både som rubrik och text. Texten står nu bara i
 * texten, och rubriken säger när anteckningen gjordes. Ramverkets datumform (`formatDagOchKlockslag`), i den lokala tidszonen.
 * Rubriken går att ändra, och en rubrik som användaren skrivit eller dikterat vinner alltid.
 *
 * @param {Date | number} [nu]
 * @returns {string}
 */
export function anteckningsrubrikNu(nu = new Date()) {
  return `Anteckning ${formatDagOchKlockslag(nu)}`;
}

/**
 * Kort datum för en ljudrad, samma form som SessionStudios metarad.
 * Tom sträng när tiden inte är ett heltal: då är datumet oställt, inte "noll".
 *
 * @param {unknown} ms
 * @param {string} [sprak] (0.190.0) Månadens namn på språket. Förval svenska.
 * @returns {string}
 */
export function ljudDatum(ms, sprak = "sv") {
  if (!Number.isInteger(ms)) return "";
  const d = new Date(/** @type {number} */ (ms));
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(sprak === "en" ? "en-GB" : "sv-SE", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

/**
 * Ordet ett ljud utan rubrik heter, på svenska och engelska (cllp/ops-framework#691).
 * @type {import("./ord.js").Ordbok}
 */
const ORD_LJUDRUBRIK = {
  rostinspelning: { sv: "Röstinspelning", en: "Voice recording" },
};

/**
 * Namnet som visas på ett ljud. En sparad rubrik vinner. Saknas den blir det
 * "Röstinspelning" plus datumet posten skapades, så raden aldrig är namnlös.
 *
 * ⛔ SPRÅKET ÄR VYNS (cllp/ops-framework#691). Före #691 tog funktionen inget språk, så ett ljud utan rubrik hette "Röstinspelning 4 dec. 2026"
 * också med engelska valt, i listan, i detaljen och i spelaren. Ordet och månaden följer nu samma `sprak` som `ljudDatum`. Förvalet är svenska,
 * och servern (`src/node/delning.js`, en delad sida) anropar utan språk och får svenska som förut: besökarens språk når inte dit än.
 *
 * @param {{ rubrik?: unknown, skapad?: unknown } | null | undefined} post
 * @param {string} [sprak] Förval svenska.
 * @returns {string}
 */
export function ljudRubrik(post, sprak = "sv") {
  const namn = trimSomRegeln(post?.rubrik);
  if (namn) return namn;
  const ord = ordet(ORD_LJUDRUBRIK, "rostinspelning", sprak);
  const datum = ljudDatum(post?.skapad, sprak);
  return datum ? `${ord} ${datum}` : ord;
}

/**
 * Tecknen vågen sparas med: base64url, 64 nivåer. Ordningen är nivåns värde, `A` är 0 och `_` är 63.
 *
 * ⛔ VÅGEN SPARAS SOM EN STRÄNG, ETT TECKEN PER STOLPE (https://github.com/cllp/ops-framework/issues/349).
 * CP 2026-10-13 20:24, i Chrome på iPhone: en röstinspelning sparades i Biblioteket och svaret blev "Missing or
 * insufficient permissions." Reglerna prövade varje av de 48 topparna som ett eget uttryck, och Firestore räknar
 * högst 1000 uttryck per skrivning. Både att skapa en inspelning med våg och bakfyllnaden av en gammal nekades med
 * "maximum of 1000 expressions to evaluate has been reached", mätt i emulatorn. Att dela prövningen i bitar om åtta
 * (0.92.4) flyttade taket men tog inte bort det. En sträng prövas med ett uttryck, `matches()`, oavsett hur många
 * stolpar den har, och 64 nivåer är mer än en våg på en telefonskärm kan visa.
 */
export const TOPP_TECKEN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** Antal nivåer en stolpe kan ha. Härlett ur tecknen: en andra siffra för samma sak hade glidit isär. */
export const TOPP_NIVAER = TOPP_TECKEN.length;

/**
 * Formen en sparad våg har: exakt `LJUD_STOLPAR` tecken ur `TOPP_TECKEN`. Regeln skriver samma uttryck via
 * `regelRegex`, och `peaksGiltiga` prövar mot det här, så att regeln och modellen inte kan säga olika (regel 2).
 * Att klassen här och tecknen ovan är samma mängd bevisas i `bibliotek.test.js`.
 */
export const TOPPFORM = new RegExp(`^[A-Za-z0-9_-]{${LJUD_STOLPAR}}$`);

/**
 * Räknade toppar, som de ritas: exakt `LJUD_STOLPAR` tal mellan 0 och 1. Det här är ritformen, aldrig det som
 * sparas. Det som sparas är strängen `kodaToppar` ger.
 *
 * @param {unknown} toppar
 * @returns {toppar is number[]}
 */
export function toppListaGiltig(toppar) {
  if (!Array.isArray(toppar) || toppar.length !== LJUD_STOLPAR) return false;
  return toppar.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1);
}

/**
 * Vågen som den sparas på posten: en sträng med `LJUD_STOLPAR` tecken ur `TOPP_TECKEN`.
 *
 * ⛔ EN LISTA MED FEL FORM KASTAR, den klipps inte till. En våg som tyst fick tre stolpar för lite hade sparats och
 * sedan sett ut som en inspelning med ett kort ljud.
 *
 * @param {readonly number[]} toppar `LJUD_STOLPAR` tal mellan 0 och 1.
 * @returns {string}
 */
export function kodaToppar(toppar) {
  if (!toppListaGiltig(toppar)) {
    throw new Error(`kodaToppar: vågen ska vara ${LJUD_STOLPAR} tal mellan 0 och 1.`);
  }
  return toppar.map((v) => TOPP_TECKEN[Math.round(v * (TOPP_NIVAER - 1))]).join("");
}

/**
 * Vågen som den sparas, tillbaka till tal att rita. `null` när det inte finns någon sparad våg att rita: fältet
 * saknas, är en lista, har fel längd eller bär ett tecken utanför `TOPP_TECKEN`. Spelaren räknar då fram vågen ur
 * ljudet, som för en post som aldrig fått någon.
 *
 * ⛔ EN GAMMAL LISTA ÄR "INGEN VÅG", INTE ETT FEL. Vågen sparades som en lista av 48 tal innan 0.98.0, men ingen
 * skrivning med den formen gick någonsin igenom reglerna (se `TOPP_TECKEN`), så det finns ingen sådan post i en
 * databas och ingen migrering behövs. Läsaren tål den ändå: en källa som inte är Firestore, eller en post som
 * skrivits för hand, ska ge en våg som räknas om och inte en vy som kastar.
 *
 * @param {unknown} peaks
 * @returns {number[] | null}
 */
export function avkodaToppar(peaks) {
  if (!peaksGiltiga(peaks)) return null;
  return Array.from(peaks, (tecken) => TOPP_TECKEN.indexOf(tecken) / (TOPP_NIVAER - 1));
}

/**
 * Toppar som får sparas: en sträng med exakt `LJUD_STOLPAR` tecken ur `TOPP_TECKEN`.
 *
 * @param {unknown} peaks
 * @returns {peaks is string}
 */
export function peaksGiltiga(peaks) {
  return typeof peaks === "string" && TOPPFORM.test(peaks);
}

/**
 * Fälten en rad får bära. `id` är dokumentets nyckel och står inte här: en
 * kopia av nyckeln inne i dokumentet är en andra sanning.
 *
 * `text` hör till en anteckning och `url` till en länk. Regeln kräver att den
 * andra saknas, så en anteckning inte kan bära en adress vid sidan av texten.
 */
export const BIBLIOTEKFALT = /** @type {const} */ (["groupId", "typ", "rubrik", "text", "url", "kalla", "bild", "poster", "fil", "utskrift", "utskriftJobb", "durationMs", "peaks", "taggar", "version", "skapadAv", "skapad", "andrad"]);

/**
 * En länks adress: http eller https, och sedan bara synliga ASCII-tecken.
 *
 * ⛔ EN SANNING FÖR ADRESSEN (regel 2, granskningen av #304). Regeln får samma
 * uttryck som `matches()` genom `regelRegex` i `regler.js`, och `postFel` prövar
 * mot det här. Förut prövade regeln `https?://.+` och klienten `new URL()`. Då
 * släppte regeln igenom `http://exa mple`, klienten avvisade raden, och hela
 * gruppens bibliotek blev ett läsfel som ingen kunde radera bort.
 *
 * `[!-~]` är tecknen från `!` till `~`: inget mellanslag, ingen tabb, ingen
 * radbrytning. Ett å i en adress skrivs med procentkod, och `normaliseraAdress`
 * gör det åt den som skriver.
 */
export const ADRESSFORM = /^https?:\/\/[!-~]+$/;

/**
 * Roller som får ändra någon annans post. Samma två som `opsArAdmin` i
 * `regelfragment()`, ägare eller admin.
 */
const FORVALTARROLLER = /** @type {const} */ (["agare", "admin"]);

/**
 * @typedef {object} Bibliotekspost
 * @property {string} groupId
 * @property {"anteckning"|"lank"|"fil"|"lista"} typ
 * @property {string} rubrik
 * @property {string} [text] Bara på en anteckning.
 * @property {string} [url] Bara på en länk.
 * @property {"spotify"|"youtube"|"applemusic"|"soundcloud"|"annat"} [kalla] (0.128.0) Bara på en länk: källan, ALLTID härledd ur `url` (`lankKalla`) och aldrig vald. Saknas på en länk från före 0.128.0, och vyn härleder den då ur adressen.
 * @property {string} [bild] (0.128.0) Bara på en länk: omslaget, en https-adress (`BILDFORM`). Saknas när källan inte gav något.
 * @property {string[]} [poster] (0.128.0) Bara på en lista: id:n på poster i SAMMA plats, i ordning, högst `MAX_LISTPOSTER` och utan dubbletter. En tom lista är `[]`, och fältet finns alltid på en lista.
 * @property {{ sokvag: string, namn: string, mime: string, byte: number, klar?: boolean }} [fil] Bara på en fil. `klar: false` medan byte laddas upp, `true` när de finns. Utan fältet (äldre poster) räknas filen som klar.
 * @property {string} [utskrift] Bara på ett ljud. Saknas fältet har ingen bett om en utskrift. Tom sträng är en utskrift utan ord.
 * @property {Record<string, unknown>} [utskriftJobb] (0.133.0) Bara på ett ljud, och bara servern skriver det: läget för en utskrift som pågår eller gick fel (`{ status: "pagar" | "fel", startad, av: { uid, namn }, fel? }`, se `utskriftLage`). Tas bort när utskriften är klar, för då finns `utskrift`. Klienten skriver det aldrig (reglerna).
 * @property {number} [durationMs] Bara på ett ljud. Millisekunder. Saknas fältet är längden inte räknad än.
 * @property {{ nr: number, av: import("./skapare.js").Skapare, tid: number }} [version] (0.156.0) Bara på ett HTML-dokument som uppdaterats minst en gång: numret på den NUVARANDE versionen (2 eller högre), vem som skrev den och när. Saknas fältet är dokumentet version 1 (`nuvarandeVersion`). De tidigare versionerna är egna dokument (`htmldokument.js`).
 * @property {string[]} [taggar] (0.100.0) Högst `MAX_TAGGAR`, var och en i `TAGGFORM`, utan dubbletter. Saknas fältet har posten inga.
 * @property {string} [peaks] Bara på ett ljud. Vågen som en sträng: `LJUD_STOLPAR` tecken ur `TOPP_TECKEN`, ett per stolpe (`kodaToppar`, `avkodaToppar`). Saknas fältet är vågen inte räknad än.
 * @property {import("./skapare.js").Skapare} skapadAv
 * @property {number} skapad Millisekunder.
 * @property {number} andrad Millisekunder.
 */

/**
 * En sträng trimmad som Firestores `trim()` gör det, eller `""` för allt som
 * inte är en sträng.
 *
 * ⛔ TOMHET RÄKNAS SOM I REGELN (regel 2, granskningen av #304). Regeln prövar
 * `d.rubrik.trim().size() > 0`, och Firestores `trim()` tar bara bort tecknen
 * U+0000 till U+0020 i ändarna. JavaScripts `trim()` tar bort alla Unicode-
 * blanktecken (U+00A0, U+3000, U+2028, U+FEFF och fler) men inte U+001F. Med
 * JavaScripts trim släppte regeln in en rubrik av bara U+00A0, och modellen
 * sade "Rubriken saknas." om samma rad. Raden hamnade i `trasiga`, och i skiva 1
 * fick ingen radera, så den stod där för alltid. #311 låter författaren eller
 * admin ta bort en sådan rad. Trimmet står kvar: de två funktionerna räknar
 * fortfarande olika. Mätt mot emulatorn räknades 46
 * tecken olika: 27 kontrolltecken som regeln trimmar och JavaScript inte, och
 * 19 Unicode-blanktecken som JavaScript trimmar och regeln inte. Varje trim i modellen går därför
 * genom den här funktionen, också den som vyn använder.
 *
 * @param {unknown} v
 * @returns {string}
 */
export function trimSomRegeln(v) {
  if (typeof v !== "string") return "";
  let start = 0;
  let slut = v.length;
  while (start < slut && v.charCodeAt(start) <= 0x20) start += 1;
  while (slut > start && v.charCodeAt(slut - 1) <= 0x20) slut -= 1;
  return v.slice(start, slut);
}

const str = trimSomRegeln;

/**
 * Adressen som den sparas: trimmad, och med procentkod och gemener i schema och värdnamn när
 * den går att läsa som http eller https. Annars oförändrad, så att `ADRESSFORM`
 * får säga nej med sitt eget skäl.
 *
 * @param {unknown} v
 * @returns {string}
 */
export function normaliseraAdress(v) {
  const url = str(v);
  try {
    const u = new URL(url);
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch {
    // Går inte att läsa. ADRESSFORM avgör.
  }
  return url;
}

/**
 * MIME utan parametrar, i gemener. iPhone och Chromium säger `audio/mp4` eller
 * `audio/webm;codecs=opus`. Regeln känner den första formen.
 *
 * @param {unknown} v
 * @returns {string}
 */
export function normaliseraMime(v) {
  const raw = str(v).toLowerCase();
  const semikolon = raw.indexOf(";");
  const bas = semikolon === -1 ? raw : raw.slice(0, semikolon);
  // ⛔ SAMMA FORMAT, FLERA NAMN (CP 2026-10-18, WAV). Webbläsarna säger audio/x-wav, audio/wave eller audio/vnd.wave om en WAV,
  // och audio/x-aiff eller audio/x-flac om de andra. Regeln känner ett namn per format.
  return MIMEALIAS[bas] ?? bas;
}

/** @type {Record<string, string>} */
const MIMEALIAS = {
  // ⛔ (0.269.0, #884) Kontaktfiler från äldre program och från Android.
  "text/x-vcard": KONTAKTFIL_MIME,
  "text/directory": KONTAKTFIL_MIME,
  "text/x-vcalendar": KALENDERFIL_MIME,
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/vnd.wave": "audio/wav",
  "audio/x-aiff": "audio/aiff",
  "audio/x-flac": "audio/flac",
  // ⛔ (0.133.0) Ljudfiler som personen väljer: iOS och Android säger audio/x-m4a eller audio/m4a för en .m4a, audio/mp3 för en .mp3 och audio/x-aac för en .aac.
  "audio/x-m4a": "audio/mp4",
  "audio/m4a": "audio/mp4",
  "audio/mp3": "audio/mpeg",
  "audio/x-aac": "audio/aac",
  // ⛔ SAMMA FORMAT, FLERA NAMN, VIDEO (0.127.0). En .m4v är en mp4 med ett annat namn, och Safari rapporterar den som video/x-m4v.
  "video/x-m4v": "video/mp4",
  // ⛔ (0.209.0, #706) Webbläsarna säger text/markdown eller text/x-markdown om en .md, och ibland ingenting (då `mimeUrFilnamn`).
  "text/x-markdown": "text/markdown",
  // ⛔ (0.234.0) Windows och Edge säger application/x-zip-compressed om en .zip, äldre webbläsare application/x-zip. Regeln känner ett namn.
  "application/x-zip-compressed": ZIP_MIME,
  "application/x-zip": ZIP_MIME,
  // (#884) XML: den registrerade typen är application/xml (RFC 7303), och text/xml är samma format under ett äldre namn.
  "text/xml": XML_MIME,
  // (#884) iWork: macOS ger typen ur dokumentets UTI (`com.apple.iwork.pages.sffpages`), och Safari och Chrome på en Mac säger därför de här namnen. Regeln känner ett namn per format.
  "application/x-iwork-pages-sffpages": PAGES_MIME,
  "application/x-iwork-numbers-sffnumbers": NUMBERS_MIME,
  "application/x-iwork-keynote-sffkey": KEYNOTE_MIME,
};

/**
 * Taket för en fil med den här MIME:n: familjens tak ur `FILTAK` (ljud 250 MB, video 100 MB), annars `MAX_BIBLIOTEKFIL`.
 * @param {unknown} mime
 * @returns {number}
 */
export function filTak(mime) {
  const m = normaliseraMime(mime);
  return FILTAK.find((g) => m.startsWith(`${g.familj}/`))?.tak ?? MAX_BIBLIOTEKFIL;
}

/**
 * MIME ur filnamnet när webbläsaren inte säger någon (Safari ger ofta tom typ för AIFF och FLAC, och Windows för .mov). Bara
 * ljudformaten och videoformaten som annars faller bort, och (0.156.0) `.html` och `.htm`, som ger `text/html`. `.mp4` och `.m4v` ger `video/mp4`, `.mov` ger `video/quicktime`. Tom sträng
 * när ändelsen är okänd. (0.180.0) `.docx`, `.xlsx` och `.pptx` ger sina Office-typer: Windows och Android ger ibland tom typ för dem. (0.209.0) `.md` och `.markdown` ger `text/markdown`. (0.222.0) `.json` och `.geojson` ger sina typer. (#884) `.pages`, `.numbers` och `.key` ger iWork-typerna.
 * @param {unknown} namn
 * @returns {string}
 */
export function mimeUrFilnamn(namn) {
  // RITNINGEN (cllp/lifehub.app#989, steg 3) har en dubbel ändelse, och bara den sista hade sagt JSON.
  if (str(namn).toLowerCase().endsWith(RITNING_ANDELSE)) return RITNING_MIME;
  const m = /\.([a-z0-9]+)$/i.exec(str(namn));
  const andelse = m ? m[1].toLowerCase() : "";
  // (0.133.0) m4a, mp3, aac och ogg: Safari och Android ger ofta tom typ för dem, och utan namnet blev en vald ljudfil "Formatet (tom) går inte att lägga in".
  return ({ html: "text/html", htm: "text/html", md: "text/markdown", markdown: "text/markdown", wav: "audio/wav", wave: "audio/wav", aif: "audio/aiff", aiff: "audio/aiff", flac: "audio/flac", m4a: "audio/mp4", mp3: "audio/mpeg", aac: "audio/aac", ogg: "audio/ogg", oga: "audio/ogg", mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", json: "application/json", geojson: GEOJSON_MIME, csv: CSV_MIME, docx: DOCX_MIME, xlsx: XLSX_MIME, pptx: PPTX_MIME, zip: ZIP_MIME, ics: KALENDERFIL_MIME, ical: KALENDERFIL_MIME, vcf: KONTAKTFIL_MIME, vcard: KONTAKTFIL_MIME, eml: MEJLFIL_MIME, xml: XML_MIME, pages: PAGES_MIME, numbers: NUMBERS_MIME, key: KEYNOTE_MIME, ...Object.fromEntries(SIE_ANDELSER.map((a) => [a, SIE_MIME])) })[andelse] ?? "";
}

/**
 * Rubriken en fil får när ingen har skrivit någon: filnamnet utan ändelse, trimmat och kapat vid `MAX_BIBLIOTEKRUBRIK`. Blir det tomt
 * (namnet var bara en ändelse som ".md", eller bara mellanslag) blir det `reserv`.
 *
 * ⛔ ETT HEM (regel 2, granskningen av 0.236.0): formuläret Ny fil, inspelningen och filerna som släpps på listan frågar här. Släppet hade en
 * egen kopia av inspelningens regel.
 *
 * @param {string} namn
 * @param {string} [reserv]
 * @returns {string}
 */
export function rubrikUrFilnamn(namn, reserv = "") {
  const n = String(namn ?? "");
  return (n.replace(/\.[^.]+$/, "") || n).trim().slice(0, MAX_BIBLIOTEKRUBRIK) || reserv;
}

/**
 * Filens MIME när den läggs in (0.228.0, cllp/lifehub.app#765). ⛔ ETT HEM (regel 2): varje ställe där en fils typ bestäms vid uppladdning går hit, så att Ny fil, källans
 * `laddaUppFil`, en ny HTML-version och ljudfilen inte kan svara olika om samma fil.
 *
 * ══ ⛔ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-14: "Jag kan inte se att jag får upp en karta. Bara json från firebase storage." Fram till 0.226.0 lästes ändelsen bara när webbläsaren inte sade någon typ (`type || mimeUrFilnamn`).
 * En telefon som säger `application/json` om en `.geojson` gav en vanlig JSON-fil utan karta, och en som säger `application/octet-stream` fick filen nekad, fast `.geojson` står i `FILMIME`.
 *
 * - `.geojson` blir `application/geo+json` när typen är tom, `application/json` eller `application/octet-stream`. Ändelsen säger mer än typen gör då.
 * - Tom typ och `application/octet-stream` (webbläsarens "vet inte") ger typen ur namnet (`mimeUrFilnamn`). Är ändelsen okänd står typen kvar, och `filInmatningsfel` säger att formatet inte tas emot, som förut.
 * - `.skiss.json` blir alltid `RITNING_MIME` (cllp/lifehub.app#989, steg 3), vilken typ som än sägs.
 * - Annars gäller typen webbläsaren säger, normaliserad (`normaliseraMime`). En `.json` med `application/json` är alltså JSON: om den är en karta avgörs när den visas (`arKartfil`), inte här.
 *
 * @param {unknown} namn Filens namn.
 * @param {unknown} typ Typen webbläsaren eller anroparen säger, eller ingenting.
 * @returns {string}
 */
export function mimeForFil(namn, typ) {
  const angiven = normaliseraMime(typ);
  const urNamn = mimeUrFilnamn(namn);
  // EN RITNING FÅR SIN TYP, VAD WEBBLÄSAREN ÄN SÄGER (cllp/lifehub.app#989, steg 3). En `.skiss.json` kallas `application/json`, `text/plain` eller ingenting, och inget av dem
  // säger att den är en ritning. Typen är det som gör den till ett dokument med versioner, så namnet avgör här.
  if (urNamn === RITNING_MIME) return RITNING_MIME;
  const okand = angiven === "" || angiven === "application/octet-stream";
  if (urNamn === GEOJSON_MIME && (okand || angiven === "application/json")) return GEOJSON_MIME;
  if (okand) return urNamn || angiven;
  return angiven;
}

/**
 * Om en filpost ritas som karta (0.228.0, cllp/lifehub.app#765). ⛔ ETT HEM (regel 2): detaljen i Biblioteket och på ett ärende eller en händelse frågar här, ingen annanstans.
 *
 * - `true` för `application/geo+json` och för ändelsen `.geojson`, oavsett vad filen sades vara när den lades in (en fil från före 0.228.0 kan bära `application/json`).
 * - För `application/json` avgör innehållet: `true` när `lasGeojson` godtar texten, `false` när den inte gör det. Utan `text` är svaret `null`, "läs innehållet först". En `.json` som inte är GeoJSON visas som text.
 * - `false` för allt annat.
 *
 * Svaret ges vid läsning, så ingen post i produktionen behöver skrivas om.
 *
 * @param {{ fil?: { namn?: unknown, mime?: unknown } } | null | undefined} post
 * @param {string} [text] Filens innehåll, när det är läst.
 * @returns {boolean | null}
 */
export function arKartfil(post, text) {
  const mime = normaliseraMime(post?.fil?.mime);
  if (mime === GEOJSON_MIME || mimeUrFilnamn(post?.fil?.namn) === GEOJSON_MIME) return true;
  if (mime !== "application/json") return false;
  if (typeof text !== "string") return null;
  return lasGeojson(text).ok;
}

/**
 * Om en filpost är en SIE-fil och visas tolkad (0.268.0, cllp/lifehub.app#884). ⛔ ETT HEM (regel 2): detaljen frågar här. Typen `text/x-sie`, eller ändelsen när filen lades in
 * med en annan typ (`text/plain` från en webbläsare som gissade, eller `application/octet-stream`).
 * @param {{ fil?: { namn?: unknown, mime?: unknown } } | null | undefined} post
 */
export function arSieFil(post) {
  return normaliseraMime(post?.fil?.mime) === SIE_MIME || mimeUrFilnamn(post?.fil?.namn) === SIE_MIME;
}

/**
 * Om en filpost är en kalenderfil eller kontaktfil som visas tolkad (0.269.0, cllp/lifehub.app#884): `"ics"`, `"vcf"` eller `null`. ⛔ ETT HEM (regel 2).
 * Typen, eller ändelsen när filen lades in med en annan typ.
 * @param {{ fil?: { namn?: unknown, mime?: unknown } } | null | undefined} post
 * @returns {"ics" | "vcf" | null}
 */
export function kalenderfilSort(post) {
  const typ = normaliseraMime(post?.fil?.mime);
  const urNamn = mimeUrFilnamn(post?.fil?.namn);
  if (typ === KALENDERFIL_MIME || urNamn === KALENDERFIL_MIME) return "ics";
  if (typ === KONTAKTFIL_MIME || urNamn === KONTAKTFIL_MIME) return "vcf";
  return null;
}

/**
 * Om en filpost är ett zip-arkiv vars innehåll listas (cllp/lifehub.app#884 punkt 7). ⛔ ETT HEM (regel 2). Typen, eller ändelsen `.zip`.
 * @param {{ fil?: { namn?: unknown, mime?: unknown } } | null | undefined} post
 */
export function arZipfil(post) {
  return normaliseraMime(post?.fil?.mime) === ZIP_MIME || mimeUrFilnamn(post?.fil?.namn) === ZIP_MIME;
}

/**
 * Vilket Office-dokument en filpost är, när det visas tolkat (0.277.0, cllp/lifehub.app#884): `"xlsx"`, `"docx"`, `"pptx"` eller `null`. ⛔ ETT HEM (regel 2): detaljen frågar här.
 * Typen, eller ändelsen när filen lades in med en annan typ (Windows och Android ger ibland tom typ). De äldre binära formaten (.xls, .doc, .ppt) är inte med: de tas inte emot.
 * @param {{ fil?: { namn?: unknown, mime?: unknown } } | null | undefined} post
 * @returns {"xlsx" | "docx" | "pptx" | null}
 */
export function officefilSort(post) {
  const typ = normaliseraMime(post?.fil?.mime);
  const urNamn = mimeUrFilnamn(post?.fil?.namn);
  for (const [sort, mime] of /** @type {const} */ ([["xlsx", XLSX_MIME], ["docx", DOCX_MIME], ["pptx", PPTX_MIME]])) {
    if (typ === mime || urNamn === mime) return sort;
  }
  return null;
}

/**
 * Vilket iWork-dokument en filpost är (cllp/lifehub.app#884 punkt 3): `"pages"`, `"numbers"`, `"keynote"` eller `null`. ⛔ ETT HEM (regel 2): detaljen frågar här.
 * Typen, eller ändelsen `.pages`, `.numbers` eller `.key` när filen lades in med en annan typ (`application/octet-stream` eller tom).
 * @param {{ fil?: { namn?: unknown, mime?: unknown } } | null | undefined} post
 * @returns {"pages" | "numbers" | "keynote" | null}
 */
export function iworkfilSort(post) {
  const typ = normaliseraMime(post?.fil?.mime);
  const urNamn = mimeUrFilnamn(post?.fil?.namn);
  for (const [sort, mime] of /** @type {const} */ ([["pages", PAGES_MIME], ["numbers", NUMBERS_MIME], ["keynote", KEYNOTE_MIME]])) {
    if (typ === mime || urNamn === mime) return sort;
  }
  return null;
}

/**
 * Om en filpost är ett sparat mejl som visas tolkat (0.270.0, cllp/lifehub.app#884 punkt 4). ⛔ ETT HEM (regel 2). Typen, eller ändelsen `.eml`.
 * @param {{ fil?: { namn?: unknown, mime?: unknown } } | null | undefined} post
 */
export function arMejlfil(post) {
  return normaliseraMime(post?.fil?.mime) === MEJLFIL_MIME || mimeUrFilnamn(post?.fil?.namn) === MEJLFIL_MIME;
}

/**
 * Om en filpost är en XML-fil som visas tolkad (cllp/lifehub.app#884): som e-faktura när rotelementet är en UBL-faktura eller kreditnota, annars med indrag.
 * ETT HEM (regel 2). Typen, eller ändelsen `.xml`. Om filen är en faktura avgörs när den läses (`efakturaSort`), aldrig här.
 * @param {{ fil?: { namn?: unknown, mime?: unknown } } | null | undefined} post
 */
export function arXmlfil(post) {
  return normaliseraMime(post?.fil?.mime) === XML_MIME || mimeUrFilnamn(post?.fil?.namn) === XML_MIME;
}

/**
 * Filväljarens `accept` för "Ladda upp ljudfil" (0.133.0): all ljud-MIME, plus ändelserna som iOS och Android annars gömmer filer för. Ett hem (regel 2): menyn och proven läser den här.
 */
export const LJUDFIL_ACCEPT = "audio/*,.m4a,.mp3,.wav,.aac,.ogg,.flac";

/**
 * Det som är fel med en vald ljudfil, eller `null`. Samma prövning som formuläret Ny fil (`filInmatningsfel`, med MIME ur namnet när webbläsaren inte säger någon), plus att filen ska vara
 * ett LJUD: en bild eller en PDF som valts i väljaren (ändelsen går att kringgå) laddas inte upp som en inspelning.
 *
 * @param {{ name?: unknown, type?: unknown, size?: unknown }} fil
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string | null}
 */
export function ljudfilFel(fil, sprak = "sv") {
  const namn = str(fil?.name);
  const mime = mimeForFil(namn, fil?.type);
  if (filSort(mime) !== "ljud") return felord("inteLjudfil", sprak);
  return filInmatningsfel({ namn, mime, byte: /** @type {number} */ (fil?.size) }, sprak);
}

/**
 * Hur vyn visar filen. Härlett ur MIME, lagras inte.
 *
 * ⛔ VIDEO HAR EN EGEN SORT MEN INGEN EGEN FLIK (0.127.0). Sorten styr ikon, etikett och att detaljen spelar filen med en `<video>`.
 * Fliken Dokument visar den (`BIBLIOTEKFLIKAR` har samma sex som SessionStudio, och en sjunde för en sort ensam är en funktion förebilden inte har,
 * regel 13): se `filtreraBibliotek`.
 *
 * @param {unknown} mime
 * @returns {"bild" | "ljud" | "video" | "dokument"}
 */
export function filSort(mime) {
  const m = normaliseraMime(mime);
  if (m.startsWith("image/")) return "bild";
  if (m.startsWith("audio/")) return "ljud";
  if (m.startsWith("video/")) return "video";
  return "dokument";
}

/**
 * Hur länge en uppladdning får pågå innan posten räknas som ett avbrott (cllp/ops-framework, granskningen av PR 408).
 * En post skrivs med `fil.klar: false` och blir klar när filen är uppladdad. Stängs fliken mitt i blir den aldrig klar, och utan en
 * gräns stod den och hämtade för alltid, för alla medlemmar.
 *
 * ⛔ GRÄNSEN MÅSTE VARA LÄNGRE ÄN DEN LÅNGSAMMASTE UPPLADDNING SOM ÄR VERKLIG, INTE KORT NOG ATT KÄNNAS SNABB. Ett ljud får vara 250 MB
 * (`MAX_BIBLIOTEKLJUD`). 250 MB är 2000 Mbit, och på en telefons uppkoppling om 5 Mbit/s tar det 400 s, drygt 6 minuter. Vid 1 Mbit/s är det
 * drygt 33 minuter. Två minuter (första förslaget) hade stämplat en uppladdning som pågår som avbruten för alla andra medlemmar och
 * erbjudit Radera mitt i den. 60 minuter rymmer även ett så långsamt nät som 0,6 Mbit/s och löser ändå "Hämtar för alltid": ett avbrott
 * visar sig inom en timme i stället för aldrig.
 */
export const UPPLADDNING_MAX_MS = 60 * 60 * 1000;

/**
 * Har uppladdningen avbrutits? Sant för en filpost vars `fil.klar` är `false` och som skapades för mer än `UPPLADDNING_MAX_MS` sedan.
 * Räknat på postens `skapad`. En post utan ett heltal som skapad-tid går inte att döma och räknas som pågående: en gissning åt
 * fel håll hade stämplat en uppladdning som pågår som misslyckad.
 *
 * @param {{ typ?: unknown, skapad?: unknown, fil?: { klar?: unknown } } | null | undefined} post
 * @param {number} [nu] Klockan i ms. Förval nu.
 * @returns {boolean}
 */
export function uppladdningAvbruten(post, nu = Date.now()) {
  if (post?.typ !== "fil" || post.fil?.klar !== false) return false;
  if (!Number.isInteger(post.skapad)) return false;
  return nu - /** @type {number} */ (post.skapad) > UPPLADDNING_MAX_MS;
}

/**
 * När en pågående uppladdning (`fil.klar === false`, ännu inte avbruten) räknas som avbruten, i ms, eller `null` när posten inte väntar
 * på någon gräns. Används för att rita om vid rätt tillfälle utan att något i posten ändras.
 *
 * @param {{ typ?: unknown, skapad?: unknown, fil?: { klar?: unknown } } | null | undefined} post
 * @param {number} [nu]
 * @returns {number | null}
 */
export function uppladdningenAvbrytsKl(post, nu = Date.now()) {
  if (post?.typ !== "fil" || post.fil?.klar !== false) return null;
  if (!Number.isInteger(post.skapad)) return null;
  if (uppladdningAvbruten(post, nu)) return null;
  return /** @type {number} */ (post.skapad) + UPPLADDNING_MAX_MS + 1;
}

/**
 * Är posten ett ljud? Härlett ur typ och MIME, lagras inte.
 *
 * @param {{ typ?: unknown, fil?: { mime?: unknown } } | null | undefined} post
 * @returns {boolean}
 */
export function arLjudpost(post) {
  return post?.typ === "fil" && filSort(post.fil?.mime) === "ljud";
}

/**
 * Går posten att dela med en publik länk? (0.133.0, lifehub.app#356, CP 2026-10-18: "en publik länk till varje artefakt".) EN funktion för menyn och servern (regel 2): knappen ska inte lova
 * något som `createDelningService` sedan nekar.
 *
 * - **fil:** en färdig fil med sökväg (`klar: false` medan byte laddas upp, och utan fältet räknas filen som klar, som före 0.117.0).
 * - **anteckning:** har text. **länk:** har en adress som är http eller https (`ADRESSFORM`). **lista:** har fältet `poster` (en tom lista går att dela och visas som tom).
 *
 * Rättigheten att dela prövas på annat håll (`farAndra`); den här säger bara om det finns något att visa.
 *
 * @param {{ typ?: unknown, text?: unknown, url?: unknown, poster?: unknown, fil?: { sokvag?: unknown, klar?: unknown } | null } | null | undefined} post
 * @returns {boolean}
 */
export function arDelbar(post) {
  if (!post || typeof post !== "object") return false;
  switch (post.typ) {
    case "fil":
      return Boolean(post.fil) && typeof post.fil?.sokvag === "string" && post.fil.sokvag !== "" && post.fil.klar !== false;
    case "anteckning":
      return typeof post.text === "string" && trimSomRegeln(post.text) !== "";
    case "lank":
      return typeof post.url === "string" && ADRESSFORM.test(post.url);
    case "lista":
      return Array.isArray(post.poster);
    default:
      return false;
  }
}

/**
 * Det filväljaren kan ha fel på, innan sökvägen finns.
 *
 * @param {{ namn?: unknown, mime?: unknown, byte?: unknown }} fil
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string | null}
 */
export function filInmatningsfel(fil, sprak = "sv") {
  const namn = str(fil?.namn);
  if (!namn) return felord("filSaknarNamn", sprak);
  if (namn.length > MAX_BIBLIOTEKFILNAMN) return felord("filnamnLangd", sprak, { n: namn.length, max: MAX_BIBLIOTEKFILNAMN });
  if (namn.includes("/") || namn.includes("\\") || namn === "." || namn === "..") return felord("filnamnSnedstreck", sprak);
  const mime = normaliseraMime(fil?.mime);
  if (!(/** @type {readonly string[]} */ (FILMIME).includes(mime))) {
    return felord("filFormat", sprak, { mime: mime || felord("tom", sprak), giltiga: FILMIME.join(", ") });
  }
  const byte = fil?.byte;
  if (!Number.isInteger(byte) || /** @type {number} */ (byte) < 1) return felord("filTom", sprak);
  const tak = filTak(mime);
  if (/** @type {number} */ (byte) > tak) {
    const familj = FILTAK.find((g) => g.tak === tak && mime.startsWith(`${g.familj}/`));
    if (!familj) return felord("filByteTak", sprak, { byte: /** @type {number} */ (byte), tak });
    const familjeord = familj.familj === "audio" ? felord("familjLjud", sprak) : familj.familj === "video" ? felord("familjVideo", sprak) : familj.ord;
    return felord("filByteTakFamilj", sprak, { byte: /** @type {number} */ (byte), tak, familj: familjeord });
  }
  return null;
}

/**
 * Hela filobjektet, inklusive sökvägen appen gav.
 *
 * @param {unknown} fil
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string | null}
 */
export function filFel(fil, sprak = "sv") {
  if (!fil || typeof fil !== "object") return felord("filSaknas", sprak);
  const okanda = Object.keys(/** @type {object} */ (fil)).filter((k) => !(/** @type {readonly string[]} */ (FILFALT).includes(k)));
  if (okanda.length > 0) return felord("filFalt", sprak, { falt: okanda.join(", ") });
  const yta = filInmatningsfel(/** @type {any} */ (fil), sprak);
  if (yta) return yta;
  if ("klar" in /** @type {object} */ (fil) && typeof (/** @type {any} */ (fil).klar) !== "boolean") return felord("filKlar", sprak);
  const sokvag = str(/** @type {any} */ (fil).sokvag);
  if (!sokvag) return felord("sokvagSaknas", sprak);
  if (sokvag.length > MAX_BIBLIOTEKSOKVAG) return felord("sokvagLangd", sprak, { n: sokvag.length, max: MAX_BIBLIOTEKSOKVAG });
  if (sokvag.startsWith("/") || sokvag.includes("\\") || sokvag.split("/").includes("..")) return felord("sokvagOlaslig", sprak);
  return null;
}

/**
 * Utskriften på ett ljud, eller skälet till att den inte får sparas.
 *
 * @param {unknown} text
 * @param {{ mime?: unknown } | null | undefined} fil
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string | null}
 */
export function utskriftFel(text, fil, sprak = "sv") {
  if (typeof text !== "string") return felord("utskriftText", sprak);
  if (text.length > MAX_BIBLIOTEKUTSKRIFT) return felord("utskriftLangd", sprak, { n: text.length, max: MAX_BIBLIOTEKUTSKRIFT });
  if (filSort(fil?.mime) !== "ljud") return felord("utskriftBaraLjud", sprak);
  return null;
}

/**
 * Längd och våg hör bara till ett ljud, och bara i den form listan kan rita.
 *
 * @param {Record<string, unknown>} d
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string | null}
 */
export function ljudMetaFel(d, sprak = "sv") {
  const harD = "durationMs" in d && d.durationMs != null;
  const harP = "peaks" in d && d.peaks != null;
  const ljud = d.typ === "fil" && filSort(/** @type {{ mime?: unknown }} */ (d.fil)?.mime) === "ljud";
  if (!ljud) {
    if (harD || harP) return felord("ljudMetaBara", sprak);
    return null;
  }
  if (harD) {
    const ms = d.durationMs;
    if (!Number.isInteger(ms) || /** @type {number} */ (ms) < 1 || /** @type {number} */ (ms) > MAX_LJUD_MS) {
      return felord("durationMs", sprak, { max: MAX_LJUD_MS });
    }
  }
  if (harP && !peaksGiltiga(d.peaks)) {
    return felord("vagForm", sprak, { n: LJUD_STOLPAR });
  }
  return null;
}

/**
 * Utskriftsjobbet på en post, eller skälet till att det inte får ligga där (0.133.0). Det hör bara till ett ljud, och det ska vara ett objekt.
 *
 * ⛔ FORMEN PRÖVAS INTE HÄR (`utskriftLage` gör det, och tolkar en trasig rad som ett fel som syns). Skälet är att en post vars jobbstatus servern skrev fel inte ska bli en
 * post som inte går att läsa alls: `postFel` fäller hela posten, och då hade ljudet, taggarna och menyn försvunnit tillsammans med ett statusfält. Servern skriver fältet, och
 * klienten får aldrig skriva det (reglerna), så formen är serverns att hålla.
 *
 * @param {Record<string, unknown>} d
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string | null}
 */
export function utskriftJobbFel(d, sprak = "sv") {
  if (!("utskriftJobb" in d) || d.utskriftJobb == null) return null;
  if (d.typ !== "fil" || filSort(/** @type {{ mime?: unknown }} */ (d.fil)?.mime) !== "ljud") return felord("utskriftJobbBara", sprak);
  if (typeof d.utskriftJobb !== "object" || Array.isArray(d.utskriftJobb)) return felord("utskriftJobbObjekt", sprak);
  return null;
}

/**
 * En tagg som den sparas: gemener, ändarnas mellanslag borta, mellanslag i rad till ett, och `#` i början borta (den som skriver
 * "#kvitto" menar taggen kvitto). Det som då inte är i `TAGGFORM` lämnas som det är, så att `taggarFel` säger vad som är fel.
 *
 * @param {unknown} v
 * @returns {string}
 */
export function normaliseraTagg(v) {
  // ⛔ NFC FÖRST (granskningen av PR 363): inklistrad text från macOS kan bära "å" som a plus en kombinerande ring, och den formen
  // står inte i TAGGFORM. Personen ser samma bokstav, så felet hade varit obegripligt.
  return str(v).normalize("NFC").replace(/^#+/, "").toLocaleLowerCase("sv").replace(/\s+/g, " ").trim();
}

/**
 * Taggarna som de sparas, i den ordning de skrevs och utan dubbletter. En tom tagg tas bort. Allt annat lämnas åt `taggarFel`.
 *
 * @param {unknown} v
 * @returns {string[]}
 */
export function normaliseraTaggar(v) {
  if (!Array.isArray(v)) return [];
  /** @type {string[]} */
  const ut = [];
  for (const t of v) {
    const n = normaliseraTagg(t);
    if (n && !ut.includes(n)) ut.push(n);
  }
  return ut;
}

/**
 * Skälen till att taggarna inte får sparas, svenska och engelska (0.149.0). Det är texten en person läser under taggraden, så den följer språket
 * som resten av taggkomponenterna (`ORD_TAGGAR`). `{n}`, `{max}`, `{tagg}` och `{langd}` fylls i av `taggarFel`.
 */
export const ORD_TAGGFEL = {
  ejLista: { sv: "Taggarna ska vara en lista.", en: "Tags must be a list." },
  forManga: { sv: "Posten har {n} taggar. Taket är {max}.", en: "The post has {n} tags. The limit is {max}." },
  ogiltig: {
    sv: 'Taggen "{tagg}" går inte att spara. En tagg är högst {langd} tecken, med bokstäver, siffror, mellanslag och bindestreck.',
    en: 'The tag "{tagg}" cannot be saved. A tag is at most {langd} characters, with letters, digits, spaces and hyphens.',
  },
  dubblett: { sv: "Samma tagg står två gånger.", en: "The same tag appears twice." },
};

/**
 * Skälet till att taggarna inte får sparas, eller `null`. Samma villkor som regeln: en lista, högst `MAX_TAGGAR`, var och en i
 * `TAGGFORM`, inga dubbletter.
 *
 * ⛔ `sprak` (0.149.0) väljer språket på texten, förval svenska. Ett okänt språk ger svenska, som överallt. Villkoren är desamma på båda.
 *
 * @param {unknown} v
 * @param {string} [sprak]
 * @returns {string | null}
 */
export function taggarFel(v, sprak = "sv") {
  const ord = (/** @type {keyof typeof ORD_TAGGFEL} */ nyckel) => ordet(ORD_TAGGFEL, nyckel, sprak);
  if (!Array.isArray(v)) return ord("ejLista");
  if (v.length > MAX_TAGGAR) return ord("forManga").replace("{n}", String(v.length)).replace("{max}", String(MAX_TAGGAR));
  for (const t of v) {
    if (typeof t !== "string" || !TAGGFORM.test(t)) {
      return ord("ogiltig").replace("{tagg}", typeof t === "string" ? t : String(t)).replace("{langd}", String(MAX_TAGGLANGD));
    }
  }
  if (new Set(v).size !== v.length) return ord("dubblett");
  return null;
}

/**
 * Gruppens taggar, räknade ur posterna, flest först och sedan i bokstavsordning. Ingen egen samling: listan är härledd ur
 * posterna (regel 2), och en tagg utan poster finns inte.
 *
 * @param {ReadonlyArray<{ taggar?: unknown }>} poster
 * @returns {Array<{ tagg: string, antal: number }>}
 */
export function allaTaggar(poster) {
  /** @type {Map<string, number>} */
  const antal = new Map();
  for (const p of poster) for (const t of Array.isArray(p.taggar) ? p.taggar : []) if (typeof t === "string") antal.set(t, (antal.get(t) ?? 0) + 1);
  return [...antal].map(([tagg, n]) => ({ tagg, antal: n })).sort((a, b) => b.antal - a.antal || a.tagg.localeCompare(b.tagg, "sv"));
}

/** Hur många taggfärger det finns: `--color-tagg-1` till `--color-tagg-8` i tokens. */
export const TAGGFARGER = 8;

/**
 * Taggens färg som ett tal 1 till `TAGGFARGER`, alltid samma för samma tagg.
 *
 * ⛔ SESSIONSTUDIOS HASH, TECKEN FÖR TECKEN (0.102.0, `tagColorFromHash` i `packages/shared/artifactTags.js`): `(h << 5) - h + c`
 * med 32-bitars heltal, och index `abs(h) % 8`. Samma tagg får alltså samma ton här som där, vilket är det CP jämför mot. Färgen
 * väljs inte och lagras inte: den härleds ur namnet (regel 2), och en egen färgväljare per tagg hade varit ett fält till på varje
 * post att hålla i takt.
 *
 * @param {string} tagg
 * @returns {number}
 */
export function taggfarg(tagg) {
  const ord = normaliseraTagg(tagg);
  let h = 0;
  for (const c of ord) h = ((h << 5) - h + c.charCodeAt(0)) | 0;
  return (Math.abs(h) % TAGGFARGER) + 1;
}

/**
 * Får den här personen ändra eller radera posten? Samma villkor som regelns
 * `update` och, sedan #311, som regelns `delete`: författaren, eller ägare
 * eller admin i gruppen. Båda kräver ett aktivt medlemskap (`opsArMedlem`).
 *
 * `jag` är den inloggades medlemskap i postens grupp, eller `null` när det
 * saknas. Utan medlemskap blir svaret nej, och vyn visar posten i läsläge.
 * Saknas `status` räknas medlemskapet som aktivt: anroparen skickar redan bara
 * aktiva rader, och de proven som byggdes före statusfältet här står kvar.
 * En status som inte är `aktiv`, till exempel en avslutad admin, är ett nej,
 * samma som regeln.
 *
 * @param {{ groupId?: string, skapadAv?: { uid?: string | null } } | null | undefined} post
 * @param {{ uid?: string | null, roll?: string, groupId?: string, status?: string } | null | undefined} jag
 * @returns {boolean}
 */
export function farAndra(post, jag) {
  if (!post || !jag || typeof jag.uid !== "string" || !jag.uid) return false;
  // ⛔ I ETT EGET BIBLIOTEK GÄLLER BARA ÄGAREN (0.101.0). En roll i en grupp ger ingenting här: regeln jämför platsen med
  // den inloggades uid och inget annat, och en admin i någon grupp hade annars sett knappar regeln nekar.
  if (arMittBibliotek(post.groupId)) return post.groupId === `${MITT_PREFIX}${jag.uid}` && post.skapadAv?.uid === jag.uid;
  if (jag.status !== undefined && jag.status !== "aktiv") return false;
  // ⛔ PÅ EN HÄNDELSES, ETT ÄRENDES ELLER EN EGEN PLATS GÄLLER GRUPPENS ROLLER (0.121.0, 0.122.0, 0.155.0). `jag` är medlemskapet i gruppen, och platsen är gruppens plus ett objekt eller ett namn.
  if (jag.groupId !== undefined && jag.groupId !== gruppForPlats(String(post.groupId))) return false;
  if (post.skapadAv?.uid === jag.uid) return true;
  return /** @type {readonly string[]} */ (FORVALTARROLLER).includes(String(jag.roll ?? ""));
}

/**
 * Får `jag` FLYTTA posten till `malId`? (0.259.0, cllp/lifehub.app#952). En kopia följer `farAndra` och vyns egna villkor; det här gäller bara flytten.
 *
 * - Författaren (en aktiv medlem som skrev posten) flyttar vart som helst där den får skriva: gruppens platser, en annan grupp, Mitt bibliotek. Så har det varit sedan 0.101.0.
 * - ⛔ GRUPPENS ADMIN OCH ÄGARE FLYTTAR INOM GRUPPEN (CP 2026-11-24, "Ja på båda, kör"): mellan gruppen och dess platser, också någon annans post. En sådan flytt gör inget synligt för någon ny i gruppen, och den som förvaltar
 *   gruppen ska kunna städa den. Till en annan grupp eller till Mitt bibliotek flyttar de inte: det hade tagit någon annans post ur gruppen.
 * - Ingen flyttar till eller från Mitt bibliotek åt någon annan, och en vanlig medlem flyttar inte någon annans post.
 *
 * @param {{ groupId?: string | null, skapadAv?: { uid?: string | null } | null } | null | undefined} post
 * @param {{ uid?: string | null, roll?: string | null, status?: string | null, groupId?: string | null } | null | undefined} jag
 * @param {string} malId
 * @returns {boolean}
 */
export function farFlyttaTill(post, jag, malId) {
  if (!post || !jag || typeof jag.uid !== "string" || !jag.uid || typeof malId !== "string" || !malId) return false;
  if (jag.status !== undefined && jag.status !== "aktiv") return false;
  const fran = String(post.groupId ?? "");
  if (malId === fran) return false;
  if (post.skapadAv?.uid === jag.uid) return true;
  if (arMittBibliotek(fran) || arMittBibliotek(malId)) return false;
  if (gruppForPlats(fran) !== gruppForPlats(malId)) return false;
  return farAndra(/** @type {any} */ (post), /** @type {any} */ (jag));
}

/**
 * Det formuläret kan ha fel på, utan grupp och utan författare.
 *
 * Vyn anropar den här. Källan anropar `postFel`, som lägger till resten.
 *
 * ⛔ SPRÅKET ÄR VYNS (cllp/ops-framework#691 punkt 4). Före det här tog funktionen inget språk, så "Rubriken saknas." och de andra
 * felen stod på svenska med engelska valt. Förvalet är svenska, så servern och API:et får samma text som förut.
 *
 * @param {Record<string, unknown>} d
 * @param {string} [sprak] Förval svenska.
 * @returns {string | null}
 */
export function inmatningsfel(d, sprak = "sv") {
  const typ = str(d.typ);
  if (!(/** @type {readonly string[]} */ (BIBLIOTEKTYPER).includes(typ))) {
    return felord("typOkand", sprak, { typ: typ || felord("tom", sprak), giltiga: BIBLIOTEKTYPER.join(", ") });
  }
  const rubrik = str(d.rubrik);
  if (!rubrik) return felord("rubrikSaknas", sprak);
  if (rubrik.length > MAX_BIBLIOTEKRUBRIK) return felord("rubrikLangd", sprak, { n: rubrik.length, max: MAX_BIBLIOTEKRUBRIK });
  if ("taggar" in d && d.taggar != null) {
    const tf = taggarFel(d.taggar, sprak);
    if (tf) return tf;
  }

  if (typ === "lista") {
    const f = fremmandeFalt(d, ["text", "url", "kalla", "bild", "fil", "utskrift", "utskriftJobb", "durationMs", "peaks", "version"]);
    if (f) return felord("listaFremmande", sprak, { falt: f });
    return listaFel(d.poster, sprak);
  }

  if (typ === "anteckning") {
    const fa = fremmandeFalt(d, ["kalla", "bild", "poster", "version"]);
    if (fa) return felord("anteckningFremmande", sprak, { falt: fa });
    if ("url" in d && d.url != null && str(d.url) !== "") return felord("anteckningAdress", sprak);
    if ("fil" in d && d.fil != null) return felord("anteckningFil", sprak);
    if ("utskrift" in d && d.utskrift != null) return felord("anteckningUtskrift", sprak);
    if ("utskriftJobb" in d && d.utskriftJobb != null) return felord("anteckningUtskriftJobb", sprak);
    if (("durationMs" in d && d.durationMs != null) || ("peaks" in d && d.peaks != null)) return felord("anteckningLangd", sprak);
    const text = str(d.text);
    if (!text) return felord("anteckningSaknarText", sprak);
    if (text.length > MAX_BIBLIOTEKTEXT) return felord("textLangd", sprak, { n: text.length, max: MAX_BIBLIOTEKTEXT });
    return null;
  }

  if (typ === "fil") {
    const ff = fremmandeFalt(d, ["kalla", "bild", "poster"]);
    if (ff) return felord("filFremmande", sprak, { falt: ff });
    if ("text" in d && d.text != null && str(d.text) !== "") return felord("filBrodtext", sprak);
    if ("url" in d && d.url != null && str(d.url) !== "") return felord("filAdress", sprak);
    const filfel = filFel(d.fil, sprak);
    if (filfel) return filfel;
    const metaf = ljudMetaFel(d, sprak);
    if (metaf) return metaf;
    const versionf = htmlVersionFel(d, sprak);
    if (versionf) return versionf;
    const jobbf = utskriftJobbFel(d, sprak);
    if (jobbf) return jobbf;
    if (!("utskrift" in d) || d.utskrift == null) return null;
    return utskriftFel(d.utskrift, /** @type {any} */ (d.fil), sprak);
  }

  if ("poster" in d && d.poster != null) return felord("lankPoster", sprak);
  if ("version" in d && d.version != null) return felord("lankVersion", sprak);
  if ("text" in d && d.text != null && str(d.text) !== "") return felord("lankBrodtext", sprak);
  if ("fil" in d && d.fil != null) return felord("lankFil", sprak);
  if ("utskrift" in d && d.utskrift != null) return felord("lankUtskrift", sprak);
  if ("utskriftJobb" in d && d.utskriftJobb != null) return felord("lankUtskriftJobb", sprak);
  if (("durationMs" in d && d.durationMs != null) || ("peaks" in d && d.peaks != null)) return felord("lankLangd", sprak);
  const url = str(d.url);
  if (!url) return felord("lankSaknarAdress", sprak);
  if (!/^https?:/.test(url)) return felord("adressHttp", sprak);
  if (!ADRESSFORM.test(url)) return felord("adressOlaslig", sprak);
  if (url.length > MAX_BIBLIOTEKURL) return felord("adressLangd", sprak, { n: url.length, max: MAX_BIBLIOTEKURL });
  // ⛔ KÄLLAN HÄRLEDS, DEN VÄLJS INTE (0.128.0, regel 2). En `kalla` som inte är den adressen ger är ett fel, så att en klient inte kan sätta Spotifys märke på en annan adress.
  if ("kalla" in d && d.kalla != null && d.kalla !== lankKalla(url)) {
    return felord("kallaStammerInte", sprak, { kalla: String(d.kalla), harledd: lankKalla(url) });
  }
  if ("bild" in d && d.bild != null) {
    const bild = typeof d.bild === "string" ? d.bild : "";
    if (!BILDFORM.test(bild)) return felord("omslagHttps", sprak);
    if (bild.length > MAX_BIBLIOTEKURL) return felord("omslagLangd", sprak, { n: bild.length, max: MAX_BIBLIOTEKURL });
  }
  return null;
}

/**
 * Det första av fälten som finns (inte `null`, inte `undefined`) i `d`, eller `null`. För fält som bara hör till en sort av post.
 *
 * @param {Record<string, unknown>} d
 * @param {readonly string[]} falt
 * @returns {string | null}
 */
function fremmandeFalt(d, falt) {
  return falt.find((f) => f in d && d[f] != null) ?? null;
}

/**
 * Skälet till att listan inte får sparas, eller `null`: en lista (inte en sträng), högst `MAX_LISTPOSTER`, varje id på `POSTIDFORM` och inga dubbletter.
 * En tom lista är giltig (`[]`), men ett fält som saknas är det inte: en lista utan `poster` har ingen form, och vyn ska inte gissa vad som menas.
 *
 * ⛔ DET HÄR SÄGER INGET OM ATT POSTERNA FINNS ELLER LIGGER PÅ SAMMA PLATS. Det går inte att pröva i en regel (högst tio uppslag per skrivning, och listan har 200 id:n)
 * och inte här (modellen ser en post i taget). "Bara från samma plats" gäller genom hur listan LÄSES: `losLista` slår bara upp id:n bland platsens egna poster, så ett
 * id från en annan plats blir en rad som säger "Finns inte längre" och aldrig innehåll från en annan plats.
 *
 * @param {unknown} poster
 * @param {string} [sprak] Förval svenska (#691).
 * @returns {string | null}
 */
export function listaFel(poster, sprak = "sv") {
  if (!Array.isArray(poster)) return felord("listaSaknarPoster", sprak);
  if (poster.length > MAX_LISTPOSTER) return felord("listaLangd", sprak, { n: poster.length, max: MAX_LISTPOSTER });
  for (const id of poster) {
    if (typeof id !== "string" || !POSTIDFORM.test(id)) {
      return felord("listaPostid", sprak, { id: typeof id === "string" ? id : String(id) });
    }
  }
  if (new Set(poster).size !== poster.length) return felord("listaDubblett", sprak);
  return null;
}

/**
 * Hela dokumentet, eller skälet till att det inte får skrivas.
 *
 * @param {Record<string, unknown>} d
 * @param {string} [sprak] Förval svenska (#691). Servern och API:et anropar utan språk.
 * @returns {string | null}
 */
export function postFel(d, sprak = "sv") {
  if (!d || typeof d !== "object") return felord("postSaknas", sprak);
  const okanda = Object.keys(d).filter((k) => k !== "id" && !(/** @type {readonly string[]} */ (BIBLIOTEKFALT).includes(k)));
  if (okanda.length > 0) return felord("postOkandaFalt", sprak, { falt: okanda.join(", ") });

  const yta = inmatningsfel(d, sprak);
  if (yta) return yta;

  const groupId = str(d.groupId);
  if (!ID_FORM.test(groupId) && !MITTFORM.test(groupId) && !arObjektbibliotek(groupId) && !arPlatsBibliotek(groupId)) return felord("gruppId", sprak, { grupp: groupId });
  // ⛔ EN HÄNDELSES OCH ETT ÄRENDES BIBLIOTEK HAR BARA FILER (0.121.0, 0.122.0). En anteckning eller en länk på en händelse är händelsens beskrivning en gång till
  // (regel 2), och på ett ärende är den ärendets text och kommentarerna.
  const objekt = beskrivObjektbibliotek(groupId);
  if (objekt && str(d.typ) !== "fil") {
    const objektnamn = objekt.slag === "handelse" ? felord("handelseBibliotekStor", sprak) : felord("arendeBibliotekStor", sprak);
    return felord("objektHarFiler", sprak, { objekt: objektnamn });
  }

  const stampel = /** @type {Record<string, unknown>} */ (d.skapadAv && typeof d.skapadAv === "object" ? d.skapadAv : {});
  // ⛔ `via` (0.135.0, lifehub.app#409): en post som en personlig API-nyckel skrev åt personen bär `via`. Servern skriver den (Admin SDK), så felet ska
  // kunna återges som text. `byggSkapare` kastar på ett via som inte håller, och `postFel` svarar med en sträng i stället för att kasta.
  if (stampel.via !== undefined && stampel.via !== null) {
    const viaProblem = viaFel(stampel.via);
    if (viaProblem) return felord("skaparensVia", sprak, { fel: viaProblem });
    if (!str(stampel.uid)) return felord("postSaknarSkapare", sprak);
  }
  const skapadAv = byggSkapare(/** @type {any} */ (stampel));
  if (!skapadAv.uid) return felord("postSaknarSkapare", sprak);
  if (skapadAv.typ !== "manniska") return felord("postManniska", sprak);
  const skaparnycklar = Object.keys(stampel);
  const extraSkapare = skaparnycklar.filter((k) => !(/** @type {readonly string[]} */ (SKAPARFALT_SERVER).includes(k)));
  if (extraSkapare.length > 0) return felord("skapareFalt", sprak, { falt: extraSkapare.join(", ") });

  if (!Number.isInteger(d.skapad)) return felord("skapadHeltal", sprak);
  if (!Number.isInteger(d.andrad)) return felord("andradHeltal", sprak);
  if (/** @type {number} */ (d.andrad) < /** @type {number} */ (d.skapad)) return felord("andradForeSkapad", sprak);
  return null;
}

/**
 * Bygger raden som skrivs. Kastar med samma text som `postFel`.
 *
 * @param {Record<string, unknown>} d
 * @returns {Bibliotekspost}
 */
export function byggPost(d) {
  if (d && typeof d === "object" && str(d.typ) === "lank" && "url" in d) d = { ...d, url: normaliseraAdress(d.url) };
  if (d && typeof d === "object" && "taggar" in d && Array.isArray(d.taggar)) d = { ...d, taggar: normaliseraTaggar(d.taggar) };
  if (d && typeof d === "object" && str(d.typ) === "fil" && d.fil && typeof d.fil === "object") {
    d = { ...d, fil: { .../** @type {object} */ (d.fil), mime: normaliseraMime(/** @type {any} */ (d.fil).mime) } };
  }
  const fel = postFel(d);
  if (fel) throw new Error(fel);
  const typ = /** @type {Bibliotekspost["typ"]} */ (str(d.typ));
  const skapadAv = byggSkapare(/** @type {any} */ (d.skapadAv));
  /** @type {Bibliotekspost} */
  const post = {
    groupId: str(d.groupId),
    typ,
    rubrik: str(d.rubrik),
    skapadAv,
    skapad: /** @type {number} */ (d.skapad),
    andrad: /** @type {number} */ (d.andrad),
  };
  // ⛔ EN TOM LISTA SPARAS INTE: en post utan taggar saknar fältet, så "inga taggar" har en form och inte två.
  if (Array.isArray(d.taggar) && d.taggar.length > 0) post.taggar = /** @type {string[]} */ ([...d.taggar]);
  if (typ === "anteckning") post.text = str(d.text);
  else if (typ === "lista") {
    // ⛔ MOTSATSEN TILL TAGGARNA: en tom lista SPARAS som `poster: []`. En lista har alltid fältet, så "tom lista" och "lista utan form" inte är samma sak (regel 5).
    post.poster = [.../** @type {string[]} */ (d.poster)];
  } else if (typ === "lank") {
    post.url = str(d.url);
    // ⛔ KÄLLAN SKRIVS ALLTID, OCH ALLTID UR ADRESSEN. En länk från före 0.128.0 får den när den läses och sparas om.
    post.kalla = lankKalla(post.url);
    if ("bild" in d && d.bild != null) post.bild = str(d.bild);
  } else {
    const fil = /** @type {{ sokvag: unknown, namn: unknown, mime: unknown, byte: unknown, klar?: unknown }} */ (d.fil);
    post.fil = { sokvag: str(fil.sokvag), namn: str(fil.namn), mime: normaliseraMime(fil.mime), byte: /** @type {number} */ (fil.byte) };
    if (typeof fil.klar === "boolean") post.fil.klar = fil.klar;
    if ("utskrift" in d && d.utskrift != null) post.utskrift = /** @type {string} */ (d.utskrift);
    if ("utskriftJobb" in d && d.utskriftJobb != null) post.utskriftJobb = { .../** @type {Record<string, unknown>} */ (d.utskriftJobb) };
    if ("durationMs" in d && d.durationMs != null) post.durationMs = /** @type {number} */ (d.durationMs);
    if ("peaks" in d && d.peaks != null) post.peaks = /** @type {string} */ (d.peaks);
    if ("version" in d && d.version != null) {
      const v = /** @type {{ nr: number, av: Record<string, unknown>, tid: number }} */ (d.version);
      post.version = { nr: v.nr, av: byggSkapare(/** @type {any} */ (v.av)), tid: v.tid };
    }
  }
  return post;
}

/**
 * Arkivet (0.163.0, lifehub.app#283, CP 2026-10-28): att arkivera är att sätta den här taggen. Inget eget läge och ingen egen vy.
 * ⛔ DOLD SOM STANDARD: `filtreraBibliotek` släpper inte igenom en arkiverad post, inte heller i en sökning, förrän taggen är vald i taggfiltret. Då söker sökningen i arkivet.
 * Att ta fram en post är att ta bort taggen, på kortet eller i detaljen, som vilken tagg som helst.
 */
export const ARKIVTAGG = "arkiv";

/** @param {{ taggar?: unknown }} post */
export function arArkiverad(post) {
  return Array.isArray(post?.taggar) && post.taggar.includes(ARKIVTAGG);
}

/**
 * Nålen (0.187.0, cllp/lifehub.app#653, CP: "Stjärna = bara personen, Nål = överst för alla på platsen"): att nåla fast en post är att sätta den här taggen, på
 * exakt samma sätt som arkivet. Ingen ny posttyp och inget nytt fält, alltså ingen regeländring: taggen sparas som vilken tagg som helst (`onSpara({ id, taggar })`)
 * och gäller alla som ser platsen, eftersom den bor på posten.
 * ⛔ ÖVERST I LISTAN: `filtreraBibliotek` lägger nålade poster först, efter sök och filter och före den vanliga ordningen. En arkiverad post är aldrig först.
 * ⛔ STJÄRNAN HÖR INTE HIT: den är personens egen och bor hos appen (`stjarnor` och `onStjarna` på `OpsBibliotek`), aldrig på posten.
 */
export const NALTAGG = "nal";

/** @param {{ taggar?: unknown }} post */
export function arNalad(post) {
  return Array.isArray(post?.taggar) && post.taggar.includes(NALTAGG);
}

/**
 * Listan efter flik och sök. Sökningen läser det som redan hämtats: en andra
 * samling för sökord hade varit en kopia av rubriken.
 *
 * ⛔ LJUD ÄR INTE EN TYP (0.92.0). Fliken `ljud` filtrerar `typ === "fil"` med
 * ljud-MIME, `bild` bild-MIME, och `fil` resten (dokumenten, 0.102.0), så samma
 * post aldrig syns under två flikar.
 *
 * @template {Bibliotekspost & { id?: string }} T
 * @param {readonly T[]} poster
 * ⛔ TAGGARNA ÄR "OCH" (0.100.0): två valda taggar visar posterna som bär båda. Det är så filtret blir smalare för varje val, som
 * flikarna. Sökningen läser också taggarna, så den som skriver "kvitto" hittar en post taggad kvitto.
 *
 * ⛔ NÅLADE POSTER STÅR FÖRST (0.187.0, `NALTAGG`), efter sök och filter. Inom de nålade, och inom de andra, är ordningen den vanliga. En arkiverad post är aldrig först: den syns bara när arkivet
 * är valt, och där är ordningen den vanliga.
 *
 * ⛔ `stjarnmarkta` (0.187.0): postid:n personen stjärnmärkt. Utelämnad: inget filter. Given, också tom: bara poster vars id finns i den syns (en tom mängd ger en tom lista, inte alla).
 *
 * @param {{ flik?: string, sok?: string, taggar?: readonly string[], stjarnmarkta?: ReadonlySet<string> | readonly string[] }} [val]
 * @returns {T[]}
 */
export function filtreraBibliotek(poster, val = {}) {
  const flik = val.flik ?? "alla";
  if (!(/** @type {readonly string[]} */ (BIBLIOTEKFLIKAR).includes(flik))) {
    throw new Error(`filtreraBibliotek: okänd flik "${flik}". Giltiga: ${BIBLIOTEKFLIKAR.join(", ")}.`);
  }
  // ⛔ "#kvitto" SÖKER PÅ TAGGEN (granskningen av PR 363): raden visar taggen med #, och den som söker skriver det den ser.
  const sok = str(val.sok).toLowerCase().replace(/^#+/, "");
  const valda = Array.isArray(val.taggar) ? val.taggar : [];
  const iArkivet = valda.includes(ARKIVTAGG);
  const stjarnor = val.stjarnmarkta === undefined ? null : val.stjarnmarkta instanceof Set ? val.stjarnmarkta : new Set(val.stjarnmarkta);
  /** @param {{ taggar?: unknown }} p */
  const forst = (p) => (arNalad(p) && !arArkiverad(p) ? 0 : 1);
  return [...poster]
    .filter((p) => iArkivet || !arArkiverad(p))
    .filter((p) => stjarnor === null || (typeof p.id === "string" && stjarnor.has(p.id)))
    .filter((p) => valda.every((t) => Array.isArray(p.taggar) && p.taggar.includes(t)))
    .filter((p) => {
      if (flik === "alla") return true;
      if (flik === "ljud") return arLjudpost(p);
      if (flik === "bild") return p.typ === "fil" && filSort(p.fil?.mime) === "bild";
      // ⛔ Dokument-fliken är resten av filerna, video inbegripet (0.127.0): se `filSort`.
      if (flik === "fil") return p.typ === "fil" && ["dokument", "video"].includes(filSort(p.fil?.mime));
      return p.typ === flik;
    })
    .filter((p) => {
      if (!sok) return true;
      // ⛔ Nålen är dold som tagg (0.187.0): att söka på "nal" ska inte ge de nålade posterna.
      const hay = `${p.rubrik}\n${p.text ?? ""}\n${p.url ?? ""}\n${p.fil?.namn ?? ""}\n${(p.taggar ?? []).filter((t) => t !== NALTAGG).join("\n")}`.toLowerCase();
      return hay.includes(sok);
    })
    .sort((a, b) => forst(a) - forst(b) || b.andrad - a.andrad || a.rubrik.localeCompare(b.rubrik, "sv"));
}

/**
 * Rubriken på kortet (0.165.0): en fil utan sin filändelse när rubriken är filens namn ("sang-v1.html" blir "sang-v1"). En rubrik som någon har gett posten (Byt namn) visas som den är.
 * Ändelsen står i stället först i metaraden (`kortTyp`). Gäller alla filtyper.
 *
 * ⛔ HÄR OCH INTE I `OpsBibliotek.jsx` (0.221.0): postkortet i chatten (`bibliotekPostkortVisning.jsx`) behöver rubriken, och importen ur komponentens fil drog hela
 * biblioteket (146 kB ominifierat) in i appens startfiler. Mätt i lifehub.app med källkartor per modul, 2026-11-12.
 *
 * @param {{ typ: string, rubrik?: string, fil?: { namn?: string } | null }} post
 */
export function kortRubrik(post) {
  const rubrik = trimSomRegeln(post.rubrik) || "Post";
  if (post.typ !== "fil") return rubrik;
  const ext = /\.([a-z0-9]{1,6})$/i.exec(rubrik)?.[1];
  const filExt = /\.([a-z0-9]{1,6})$/i.exec(post.fil?.namn ?? "")?.[1];
  if (!ext || !filExt || ext.toLowerCase() !== filExt.toLowerCase()) return rubrik;
  return rubrik.slice(0, -(ext.length + 1)).trim() || rubrik;
}
