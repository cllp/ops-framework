/**
 * Grupper och medlemskap: de fyra samlingar ramverket äger, och vad som avvisas.
 *
 * ══ ⛔ VARFÖR EN GRUPP OCH INTE EN LISTA MEDLEMMAR (#136) ══════════════
 *
 * Fas 2.5 i epiken #92, beslutat av CP 2026-09-27. Fas 1 gav appen
 * `members/{uid}`, alltså "vem får använda appen". Det svarar inte på "vems rad
 * är det här", och utan det svaret kan två verksamheter inte dela en app.
 *
 * ══ ⛔ EXAKT EN GRUPPNYCKEL PER RAD, OCH DET ÄR HELA POÄNGEN ═══════════
 *
 * Varje rad bär `groupId`, ett värde, aldrig en lista. Läsregeln blir ETT
 * uppslag: finns `memberships/{uid}|{groupId}` med status aktiv.
 *
 * Skälet är mätt någon annanstans och dyrt: SessionStudio bar `invitedGroupIds`
 * på raderna, alltså delning inbakad i datamodellen, och varje regel, varje
 * fråga och varje vy fick bära "eller någon av de här". Det går inte att ta
 * bort sedan, eftersom datan redan har formen. `check-gruppnyckel` vaktar den
 * här raden, och den vakten är billig i dag och omöjlig att eftermontera.
 *
 * ⛔ SAMMANSLAGNING ÄR INTE DELNING. Att se flera gruppers rader i samma vy
 * (#139) görs med en fråga per grupp och en hopslagning i ramverket. Ingen rad
 * ändras, ingen regel ändras, och en rad tillhör fortfarande en grupp.
 *
 * ══ ⛔ `memberships` SKRIVS ALDRIG AV KLIENTEN ═════════════════════════
 *
 * Den som kan skriva sitt eget medlemskap kan ge sig själv rollen ägare i vilken
 * grupp som helst vars id hen gissar. Därför skrivs samlingen bara av
 * serversidan, och regelfragmentet nedan säger det med `allow write: if false`.
 * Samma beslut som SessionStudio ADR-019, och det är det enda stället i
 * modellen där en klient inte får skriva sin egen rad.
 */

import { ID_FORM } from "./katalog.js";
import { byggTypavvikelser } from "./modultyper.js";
import { byggSkapare } from "./skapare.js";
import { byggNamn } from "./sprak.js";
import { SPRAK } from "./sprak.js";
import { arGiltigGruppfarg } from "./gruppfarg.js";
import { FORVALD_TEXTSTORLEK, TEXTSTORLEKAR, arTextstorlek } from "./textstorlek.js";
import { HUVUDMENY_MAX, ORD_HUVUDMENY_FULL } from "./modulinstallningar.js";
import { PROFILIKONER, PROFILFARGER, GRUPPIKONER, GRUPPINITIALER_FORM, KATALOGNAMN, arGiltigProfilikon } from "./markeformer.js";


/**
 * Rollerna i en grupp. Tre, och fler kräver en ändring här och i reglerna.
 *
 * ⛔ TRE OCH INTE FYRA (0.32.0, #180, CP 2026-09-29 23:30: "Skapa grupp och bjuda in till
 * grupp finns inte ännu. Skapa grupp i web skall ha samma funktion som i SessionStudio").
 * Före 0.32.0 var de två, `agare` och `medlem`, med skälet att en roll finns för att STOPPA
 * något. `admin` stoppar något nytt: en admin får ändra gruppens utseende och uppgifter och
 * bjuda in, men aldrig arkivera gruppen eller göra någon till ägare. (Sedan 0.128.0 slår en admin också av och på gruppens appar och byter deras ordning, `moduler` och
 * `huvudmeny`, cllp/lifehub.app#252: CP 2026-10-20, "admin får slå av och på gruppens appar, så som admin gör i SessionStudio".)
 * Det är SS `isGroupAdmin` (ägare eller admin) mot ägarens egna rättigheter, och gränsen
 * står i `regelfragment()` (`opsArAdmin` mot `opsArAgare`) och i `bjudIn`, inte här.
 *
 * ⛔ EN LÄSARE finns fortfarande inte: ingen yta skiljer på att få läsa och få skriva rader.
 */
export const ROLLER = /** @type {const} */ (["agare", "admin", "medlem"]);

/**
 * Vad en medlem ÄR. Samma delning som `SKAPARTYPER` men utan `okand`: ett
 * medlemskap skrivs alltid av serversidan, så det finns ingen väg in för en
 * post som inte vet vad den är.
 */
export const MEDLEMSTYPER = /** @type {const} */ (["person", "agent"]);

/**
 * Medlemskapets läge.
 *
 * ⛔ `avslutad` OCH INTE RADERING. En raderad rad tar med sig svaret på varför
 * någon inte längre har åtkomst, och den frågan kommer alltid efteråt. Samma
 * skäl som `arkiverad` på en grupp.
 *
 * ⛔ `avstangd` FINNS BARA FÖR EN AGENT (lifehub.app#47). Ägaren stänger av gruppens
 * agent i stället för att ta bort den: en borttagen agent kommer tillbaka med nästa
 * engångssteg, en avstängd står kvar som ägarens val. En person stängs inte av, den
 * avslutas, och `byggMedlemskap` avvisar kombinationen.
 */
export const MEDLEMSSTATUS = /** @type {const} */ (["aktiv", "avslutad", "avstangd"]);

/** Gruppens egen agent heter så här i medlemslistan och i samtalen (lifehub.app#47). */
export const AGENT_NAMN = "Agent";

/** Inbjudans läge. Flödet som flyttar den hör till #137, formen hör hit. */
export const INBJUDNINGSSTATUS = /** @type {const} */ (["vantar", "accepterad", "aterkallad"]);

/** Teman en person kan välja. `system` är förvalet och betyder "fråga enheten". */
export const TEMAN = /** @type {const} */ (["system", "ljust", "morkt"]);

/*
 * ⛔ MÄRKETS FORMER (`PROFILIKONER`, `PROFILFARGER`, `GRUPPIKONER`, `GRUPPINITIALER_FORM`, `KATALOGNAMN`,
 * `arGiltigProfilikon`) BOR I `markeformer.js` SEDAN 0.70.0 (lifehub.identity#27), så att `ops-framework/gruppmarke`
 * når dem utan att dra in hela den här filen. De återexporteras härifrån, och namnen är oförändrade.
 */
export { PROFILIKONER, PROFILFARGER, GRUPPIKONER, GRUPPINITIALER_FORM, KATALOGNAMN, arGiltigProfilikon } from "./markeformer.js";

/** Tak för gruppens beskrivning och ort (SS `groupDesc`/`groupCityLabel`, här med tak som en rad i en regel kan hålla). */
export const MAX_GRUPPBESKRIVNING = 280;
export const MAX_GRUPPORT = 80;

/**
 * @typedef {object} Anvandare
 * @property {string} id Firebase Auth-uid.
 * @property {string} namn Ur inloggningen, sedan #156 redigerbar av personen själv.
 * @property {string} epost Inloggningens verifierade adress, i gemener, eller tom sträng när ingen adress är bevisad (0.84.0, #316). Ändras aldrig här.
 * @property {string} bild URL, eller tom sträng. Sedan #156 personens egen uppladdning.
 * @property {string} sprak Ur `SPRAK`.
 * @property {"system"|"ljust"|"morkt"} tema
 * @property {import("./textstorlek.js").Textstorlek} textstorlek Personens textstorlek (cllp/lifehub.app#873), som temat ett
 *   val per person och inte per hubb. En rad utan fältet läses som `mellan`, dagens storlek.
 * @property {string} telefon E.164 (`+46701234567`), eller tom sträng. #156.
 * @property {string} stad Fritext, eller tom sträng. #156.
 * @property {string} presentation Kort text om personen, max `MAX_PRESENTATION` tecken. #156.
 * @property {ReadonlyArray<LankRad>} lankar Länkar till andra sidor. #156.
 * @property {string} bildSokvag Lagringssökvägen till `bild`, eller tom sträng. Behövs
 *   för att kunna TA BORT filen: en URL ensam räcker inte för att peka ut en
 *   sökväg i en fillagring (Storage-URL:er är inte reversibla till sin sökväg
 *   utan att fråga lagringen, och det kravet hade gjort borttagning till ett
 *   nätverksanrop till, med ett eget felfall). #156.
 * @property {string} ikon Ett Lucide-namn ur gruppikonkatalogen (0.70.0, lifehub.identity#27), ett äldre id ur
 *   `PROFILIKONER` (#164, ritas med samma ikon som förut, `ARV_PROFILIKON`), eller tom sträng (initialer). Ritas bara
 *   när `bild` saknas. Kräver ingen Storage.
 * @property {string} farg `kulor:<0-359>` (0.70.0), en äldre ton ur `PROFILFARGER` (#164, ritas med sin kulör), eller
 *   tom sträng (kulören ur `id`). Se `personmarke`.
 */

/**
 * @typedef {object} LankRad En rad i `Anvandare.lankar`.
 * @property {string} plattform Ett värde ur den lista APPEN skickar in. Ramverket
 *   vet inte vad en "plattform" är, bara att raden pekar på en.
 * @property {string} url Måste vara https. En http-länk går att byta ut på vägen
 *   till den som saknar säker uppkoppling, och en `javascript:`-länk är kod.
 */

/**
 * Bildtyperna en profilbild och en gruppbild får ha: JPEG, PNG, WEBP och GIF, aldrig SVG.
 * ⛔ EN LISTA FÖR BÅDA (cllp/lifehub.app#1020, L3). Gruppbilden tog bara de här fyra, och profilbilden tog `image/.*`, alltså också en SVG,
 * som är en bild som bär skript. Reglerna, väljarnas `accept` och kontrollen före uppladdningen läser alla härifrån.
 */
export const BILDTYPER = Object.freeze(["image/jpeg", "image/png", "image/webp", "image/gif"]);

/** Taket för en profilbild och en gruppbild, 2 MB. Bilden ska vara mindre, som i lagringsregeln (`request.resource.size < 2 * 1024 * 1024`). */
export const MAX_BILDBYTE = 2 * 1024 * 1024;

/** Tak för presentationen. En biografi som aldrig tar slut är ingen kort presentation. */
export const MAX_PRESENTATION = 500;

/**
 * @typedef {object} Grupp
 * @property {string} id
 * @property {import("./sprak.js").Namn} namn
 * @property {ReadonlyArray<string>} moduler Modul-id, samma form som `defineModule`.
 * @property {ReadonlyArray<string>} huvudmeny Modulerna vars ikon står i appens huvud, en delmängd av `moduler`. Tom lista när inga. 0.83.0.
 * @property {boolean} arkiverad
 * @property {import("./skapare.js").Skapare} skapadAv
 * @property {string} farg `kulor:<0-359>` (0.65.0, #265), en äldre ton ur `PROFILFARGER` (0.32.0, ritas med sin kulör, se `gruppfarg.js`), eller tom sträng (kulören ur `id`).
 * @property {string} ikon Ett Lucide-namn ur gruppikonkatalogen (0.65.0, #265), ett äldre id ur `GRUPPIKONER` (0.32.0), `initialer:<1-3 tecken>`, eller tom sträng (initialer ur namnet). ⛔ Ett namn, aldrig ett index.
 * @property {string} bild Lagringssökvägen till gruppens bild, eller tom sträng. Sökvägen och inte en URL, av samma skäl som `Anvandare.bildSokvag`. 0.32.0.
 * @property {string} beskrivning Högst `MAX_GRUPPBESKRIVNING` tecken, eller tom sträng. 0.32.0.
 * @property {string} ort Högst `MAX_GRUPPORT` tecken, eller tom sträng. 0.32.0.
 * @property {"sv"|"en"} epostsprak Språket gruppens utskick skrivs på (inbjudningar). Förval `sv`. 0.32.0.
 * @property {ReadonlyArray<ExternDatakalla>} externaDatakallor Externa datakällor gruppens ytor får hämta ur. Tom lista när inga. 0.41.0, #216.
 * @property {ReadonlyArray<import("./modultyper.js").Typavvikelse>} typavvikelser Ägarens avvikelser från modulernas typbidrag (dolda eller omdöpta). Tom lista när inga. 0.42.0, #217.
 */

/**
 * @typedef {object} ExternDatakalla
 * @property {"github"} type
 * @property {string} repo `ägare/namn`.
 * @property {boolean} enabled
 * @property {string} [label] Visningsnamn, högst `MAX_EXTERNLABEL` tecken.
 * @property {string} [credentialSecretId] NAMNET på en hemlighet serversidan slår upp. Aldrig en token.
 */

/**
 * @typedef {object} Medlemskap
 * @property {string} id `${userId}|${groupId}`, alltså userId, MEDLEMSKAPSAVGRANSARE, groupId. Härledd, aldrig skriven för hand.
 * @property {string} userId
 * @property {string} groupId
 * @property {"agare"|"admin"|"medlem"} roll
 * @property {"person"|"agent"} typ
 * @property {"aktiv"|"avslutad"|"avstangd"} status `avstangd` bara för en agent.
 * @property {string} [namn] Denormaliserat ur `users`, se noten vid MEDLEMSKAPSFALT. ⛔ Utelämnat när namnet saknas, aldrig
 *   en tom sträng (0.234.0, cllp/lifehub.app#861). Se noten i `byggMedlemskap`.
 * @property {string} bild Denormaliserat ur `users`, eller tom sträng.
 * @property {Readonly<{ ikon: string, farg: string }>} [utseende] (cllp/lifehub.app#1633) Agentens valda ikon och färg. Bara på en agent.
 * @property {string} [epost] Personens adress, gemener (0.234.0, cllp/lifehub.app#861). Visas när namnet saknas. Utelämnad när
 *   adressen inte är känd, och alltid för en agent.
 * @property {string} [agentAv] Ägarens uid när medlemmen är en inbjuden agent (ADR 0002 skiva 4, cllp/lifehub.app#1415). Bara på
 *   `typ: "agent"`, och aldrig på gruppens egen agent (`agent_<grupp>`). Utelämnad annars. Ägarens namn står aldrig här, se `agentensAgare`.
 * @property {boolean} [andraFarSkrivaPrivat] (cllp/lifehub.app#1430) Växeln "Andra i gruppen får skriva privat till agenten". Bara på en inbjuden agent (`agentAv`), av som förval
 *   (utelämnad är av). Ägaren får alltid skriva privat till sin agent. Se `farSkrivaPrivatTillAgent`.
 */

/**
 * @typedef {object} Inbjudan
 * @property {string} id
 * @property {string} [epost] Gemener. Se noten i `byggInbjudan`. Saknas när inbjudan gäller en person (`forUid`).
 * @property {string} [forUid] (0.253.0, lifehub.app#871) Personen inbjudan gäller, när den skickades via sökningen. Då saknas `epost`.
 * @property {string} [visas] (0.253.0) Den maskerade adressen listan visar för en inbjudan med `forUid`, till exempel `ka***@exempel.se`.
 * @property {string} groupId
 * @property {"agare"|"admin"|"medlem"} roll
 * @property {"vantar"|"accepterad"|"aterkallad"} status
 * @property {import("./skapare.js").Skapare} skapadAv
 * @property {string} tokenHash SHA-256 (hex) av inbjudans engångskod, eller tom sträng när ingen kod skapats än. Koden själv lagras aldrig. 0.32.0.
 * @property {string} giltigTill ISO 8601. Förval 30 dagar efter att raden byggdes. 0.32.0.
 * @property {string} skickad ISO 8601 för senaste utskicket, eller tom sträng (aldrig skickad). 0.32.0.
 * @property {number} antalSkickade Hur många gånger inbjudan skickats, 0 eller fler. 0.32.0.
 * @property {string | null} [mejlId] (0.234.0) Köns rad i `mejl` för det senaste brevet, eller `null` innan det köats. Saknas på en rad som skrevs före fältet.
 */

/*
 * ══ ⛔ EXTERNA DATAKÄLLOR PÅ EN GRUPP (0.41.0, #216, design i #185) ═══════════════
 *
 * `externaDatakallor` är en lista på GRUPPEN: vilka externa tjänster gruppens ytor får hämta ur.
 * I v1 bara GitHub (`type: "github"`, `repo: "ägare/namn"`). Ramverket läser inget här: fältet är
 * konfigurationen en vy senare läser. Ägaren skriver den, en admin gör det inte (en datakälla är
 * strukturell: den avgör vad gruppens ytor kommer åt), alltså står den i
 * `AGARGRUPPFALT` och inte i `ADMINGRUPPFALT`.
 *
 * ⛔ NAMNET ÄR ASCII, MÄTT OCH BESLUTAT AV CP 2026-10-01 ("Kör externaDatakallor, ASCII är bra").
 * Ärendet bad om `externDatakällor`. Mätt i Firestore-emulatorn: regelkompilatorn avvisar
 * `request.resource.data.externDatakällor` med "token recognition error at 'ä'" (en regelidentifierare
 * är ASCII), och `postgres.js` `identifier()` kräver `^[A-Za-z_][A-Za-z0-9_]*$` för kolumnnamn.
 * Strängformen `data['externDatakällor']` hade kompilerat, men gjort fältet till det enda i modellen
 * som inte går att skriva med punktnotation och inte kan vara en Postgres-kolumn. Alla andra fält
 * här är redan translittererade (`epostsprak`, `lankar`, `agare`).
 *
 * ⛔ EN TOKEN BOR ALDRIG HÄR. `credentialSecretId` är ett NAMN på en hemlighet som serversidan slår
 * upp (Secret Manager eller motsvarande), aldrig själva hemligheten. Fältet läses av klienten, och
 * allt klienten kan läsa är läsbart för varje medlem. Därför avvisas ett värde som ser ut som en
 * GitHub-token (`ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `github_pat_`), i klientbyggaren OCH i
 * reglerna. Det är ett säkerhetsnät mot klistrade tokens och ingen garanti: namn och token är båda
 * bara tecken, och en token utan känt prefix går igenom. Den riktiga skyddslinjen är att ingen vy
 * ska be om en token för att spara den här.
 *
 * ⛔ LISTAN, GRÄNSERNA OCH FORMERNA HÄR ÄR DE REGLERNA HÄRLEDS UR (`regelfragment()` i regler.js),
 * inga handskrivna kopior. Reglerna har ingen loop, så giltigheten av varje post rullas ut till
 * `MAX_EXTERNA` poster ur samma tal.
 */
export const EXTERNTYPER = /** @type {const} */ (["github"]);
/** Fälten en post får bära. `type`, `repo` och `enabled` krävs, de två övriga är valfria. */
export const EXTERNPOSTFALT = ["type", "repo", "enabled", "label", "credentialSecretId"];
export const EXTERNPOSTKRAVDA = ["type", "repo", "enabled"];
/**
 * Högst så många poster per grupp.
 *
 * ⛔ 5 OCH INTE 10 (0.42.1, #223). Taket var 10 och provades bara med minimala poster. Mätt 2026-10-01 i
 * emulatorn, poster med både `label` och `credentialSecretId`, listan skriven ensam: sex går igenom, sju
 * spräcker regelbudgeten på 1000 uttryck. Längden på strängarna spelar ingen roll, antalet poster med de
 * valfria fälten gör det. Fem lämnar en posts marginal. Proven i `rules/__tests__/grupper.test.mjs` skriver
 * taket i den dyraste formen, så en ändring av regeln som gör den dyrare blir röd där och inte i produktion.
 */
export const MAX_EXTERNA = 5;
export const MAX_EXTERNREPO = 140;
export const MAX_EXTERNLABEL = 80;
export const MAX_EXTERNHEMLIGHET = 64;
/**
 * `ägare/namn`. Ägare: bokstäver, siffror och bindestreck (GitHub: högst 39 tecken, inget
 * inledande eller avslutande bindestreck, det senare kontrolleras inte här, GitHub avvisar det).
 * Namn: bokstäver, siffror, `.`, `_` och `-` (högst 100). Samma uttryck skrivs i reglerna (RE2).
 */
export const EXTERNREPO_FORM = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
/** `.` och `..` är lagliga tecken men inte lagliga reponamn. */
export const EXTERNREPO_PUNKTNAMN = /^.*\/[.]{1,2}$/;
export const EXTERNHEMLIGHET_FORM = /^[A-Za-z0-9_-]+$/;
/** Ser ut som en GitHub-token. Avvisas som `credentialSecretId`. */
export const EXTERNTOKEN_FORM = /^((ghp|gho|ghu|ghs|ghr)_|github_pat_).*$/;

/** Hur länge en inbjudan gäller (0.32.0, #180). Ett tal på ETT ställe: raden bär ett slutdatum, inte ett antal dagar. */
export const INBJUDNING_GILTIGHET_DAGAR = 30;

/** @param {unknown} v @returns {string} */
const rensa = (v) => (typeof v === "string" ? v.trim() : "");

/**
 * Fälten varje samling får bära. Allt annat avvisas.
 *
 * ⛔ LISTORNA ÄR OCKSÅ VAKTENS UNDERLAG. `check-gruppnyckel` läser dem och
 * fäller varje fältnamn som pekar på FLER än en grupp. Står ett fält inte i en
 * sådan lista är det heller inte vaktat, så en ny samling utan sin lista är ett
 * hål och inte en förenkling.
 */
export const ANVANDARFALT = ["id", "namn", "epost", "bild", "sprak", "tema", "textstorlek", "telefon", "stad", "presentation", "lankar", "bildSokvag", "ikon", "farg"];

/*
 * ⛔ TVÅ LISTOR FÖR VAD EN KLIENT FÅR ÄNDRA PÅ EN GRUPP, OCH `GRUPPFALT` HÄRLEDS UR DEM (0.32.0, #180).
 * Reglerna (`regelfragment()`) läser samma två, så modellen och `hasOnly` inte kan glida isär, samma
 * beslut som `ANVANDARFALT` (#156). `ADMINGRUPPFALT` är det en admin får ändra: utseende och
 * uppgifter, och sedan 0.128.0 appvalet (`moduler`, vilka appar gruppen har och i vilken ordning, och `huvudmeny`, vilka av dem som har sin ikon i huvudet).
 * `AGARGRUPPFALT` är det ägaren får ändra: det ovan plus `arkiverad`, `externaDatakallor` (0.41.0, #216) och `typavvikelser` (0.42.0, #217: vilka modulbidrag gruppen dolt eller döpt om).
 * `id` och `skapadAv` står i ingen av dem: vem som skapade gruppen och vad den heter i databasen
 * ändras aldrig.
 *
 * ⛔ ADMIN SLÅR AV OCH PÅ APPAR, ÄGAREN BEHÅLLER DET SOM INTE GÅR ATT ÅNGRA (0.128.0, cllp/lifehub.app#252, CP 2026-10-20: "admin får slå av och på gruppens appar, så som admin
 * gör i SessionStudio. Ägaren behåller det som inte går att ångra, bland annat att ta bort gruppen"). Före 0.128.0 stod `moduler` och `huvudmeny` bland ägarens fält, med skälet att
 * appvalet är strukturellt. Händelsen var en öppen fråga på #252 efter att hubbens Appar byggts med en strömbrytare per app: reglerna lät bara gruppens ägare skriva, och en admin som
 * tryckte nekades av reglerna. Appvalet går att ångra (slå på appen igen), och `moduler` är en lista som inte tar bort någon data: en app som slås av
 * låter sina rader ligga kvar i gruppen. Därför flyttades de två fälten, och bara de.
 *
 * ⛔ `arkiverad` (gruppen tas ur bruk), `externaDatakallor` (vad gruppens ytor får hämta utifrån: ägarens godkännande) och `typavvikelser` är kvar hos ägaren, liksom att göra någon till ägare
 * (`bjudIn`, serversidan). Appens egna inställningsvärden (`modulinstallningar`) är också kvar hos ägaren tills någon beslutat annat: de är en annan samling med en annan regel.
 */
export const ADMINGRUPPFALT = ["namn", "farg", "ikon", "bild", "beskrivning", "ort", "epostsprak", "moduler", "huvudmeny"];
export const AGARGRUPPFALT = [...ADMINGRUPPFALT, "arkiverad", "externaDatakallor", "typavvikelser"];
export const GRUPPFALT = ["id", ...AGARGRUPPFALT, "skapadAv"];
/*
 * ⛔ `namn` OCH `bild` LIGGER HÄR DENORMALISERAT, OCH DET ÄR ETT BESLUT MED ETT
 * SKÄL (#138, architect 2026-09-27).
 *
 * Klarkriteriet löd "ingen läser en annans e-post utan att vara medlem i en
 * gemensam grupp". Det går inte att skriva som Firestore-regel: villkoret
 * kräver en iteration över mina medlemskap, och en läsregel på `users/{uid}`
 * får ingen grupp-parameter att bygga uppslaget av. Det enda som gick utan
 * iteration var "alla inloggade läser alla profiler", och då bär `users`
 * e-postadresser åt vem som helst som är inloggad någonstans.
 *
 * ⛔ DÄRFÖR LÄMNADE E-POSTEN ALDRIG `users` FRAM TILL 0.234.0. Medlemslistan visade
 * namn och bild ur `memberships`, som ändå bara skrivs av serversidan.
 *
 * ⛔ HÄNDELSEN SOM ÄNDRADE DET (0.234.0, cllp/lifehub.app#861). CP 2026-11-16:
 * "När Collan hade loggat in stod hans namn som Namn Saknas innan han gick ut
 * och sparade om sin profil." Hans medlemskap skrevs utan namn, och för alla
 * andra i gruppen fanns då ingenting att visa. CP samma kväll: "Det får ALDRIG
 * stå namn saknas. Det måste alltid finnas en fallback på eposten." Därför bär
 * medlemskapet `epost`, och `personnamn` visar den när namnet saknas.
 *
 * ⛔ VAD DET KOSTAR, SAGT RAKT UT: adressen blir läsbar för varje aktiv medlem
 * i en gemensam grupp, eftersom en medlem läser gruppens alla medlemskap
 * (0.32.0, #180). Före 0.234.0 såg en vanlig medlem bara namn och bild; ägare
 * och admin såg adresser bara på väntande inbjudningar. Det är fortfarande
 * innanför #138:s klarkriterium ("ingen läser en annans e-post utan att vara
 * medlem i en gemensam grupp"), och `users` är lika stängd som förut: ingen
 * utanför gruppen läser adressen.
 *
 * ⛔ ATT DE KAN BLI INAKTUELLA ÄR REDAN MODELLENS BETEENDE. `sakerstallAnvandare`
 * rör inte namnet efter första inloggningen, så ett namn som släpar efter
 * Google är ingen ny avvikelse. Priset är litet och synligt, till skillnad mot
 * ett nätverksanrop per vy (väg B) eller en läsbar e-post (väg C).
 */
/*
 * ⛔ `agentAv` (ADR 0002 skiva 4, cllp/lifehub.app#1415). En person kan bjuda in sin egen agent till en grupp, och agentens
 * medlemskap `agent_<id>|<grupp>` bär då ägarens uid. Hubben läser det för att ge agenten den lägsta av agentens och ägarens
 * roll, och vyerna för att skriva "agent för <ägaren>". Bara ägarens uid står här: namnet läses ur ägarens eget medlemskap i
 * samma grupp, så att ett namnbyte inte lämnar en gammal kopia kvar på agentens rad (regel 2).
 */
export const MEDLEMSKAPSFALT = ["id", "userId", "groupId", "roll", "typ", "status", "namn", "bild", "epost", "agentAv", "andraFarSkrivaPrivat", "utseende"];
/*
 * ⛔ `mejlId` (0.234.0). CP 2026-11-16: "Inbjudan status, om den inte har svarat." och "vi måste kunna läsa mailkön". Appen sparar en referens till köns
 * rad i `mejl`: `null` när inbjudan skapas och när den skickas om, rad-id:t när brevet är köat. Utan fältet i listan hade `byggInbjudan` avvisat varje sådan rad.
 */
export const INBJUDNINGSFALT = ["id", "epost", "forUid", "visas", "groupId", "roll", "status", "skapadAv", "tokenHash", "giltigTill", "skickad", "antalSkickade", "mejlId"];

/**
 * @param {string} samling
 * @param {Record<string, any>} d
 * @param {readonly string[]} tillatna
 * @param {string} id
 */
function avvisaOkanda(samling, d, tillatna, id) {
  const okanda = Object.keys(d).filter((n) => !tillatna.includes(n));
  if (okanda.length > 0) {
    throw new Error(
      `${samling}: fälten ${okanda.join(", ")} för "${id}" känns inte igen. En rad bär ${tillatna.join(", ")}. Ett fält som slängs tyst blir en rad som ser hel ut och saknar sin halva.`,
    );
  }
}

/** @param {unknown} v @returns {Record<string, any>} */
function somObjekt(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? /** @type {Record<string, any>} */ (v) : {};
}

/**
 * Bygger en användarrad, eller kastar med skälet.
 *
 * ⛔ E-POSTEN NORMALISERAS TILL GEMENER, och det är inte kosmetik. Inbjudan i
 * #137 matchar på e-post, och `CP@Staiger.se` och `cp@staiger.se` är samma
 * brevlåda men två strängar. Matchas de inte blir följden en person som loggar
 * in och inte får sin inbjudan, alltså en tom app utan förklaring.
 *
 * ⛔ #156: FEM FÄLT TILL, OCH ALLA FEM FÖLJER SAMMA REGEL SOM RESTEN AV RADEN:
 * TOMMA STRÄNGAR, ALDRIG UTELÄMNADE FÄLT (arbetsreglernas punkt 5). En profil
 * utan telefon har `telefon: ""`, inte ett fält som saknas, av samma skäl som
 * `bild` redan är tom sträng och inte `undefined`: annars går "har ingen
 * telefon" inte att skilja från "raden skrevs av en äldre version".
 *
 * @param {Record<string, any>} d
 * @param {ReadonlyArray<{ id: string }> | ReadonlyArray<string>} [tillatnaPlattformar]
 *   Länkarnas plattformar, eller deras id. Samma tvådelade mönster som
 *   `byggGrupp(d, kandaModuler)`: SKRIVVÄGEN skickar alltid in listan, så ett
 *   påhittat plattforms-id avvisas i stället för att sparas som en rad ingen
 *   väljare känner igen. LÄSVÄGEN utelämnar den, så en plattform som tagits
 *   bort ur appens lista sedan raden skrevs inte gör hela profilen oläsbar.
 * @returns {Anvandare}
 */
export function byggAnvandare(d, tillatnaPlattformar) {
  const rad = somObjekt(d);
  const id = rensa(rad.id);
  if (!id) throw new Error("users: id krävs. Det är Firebase Auth-uid och nyckeln varje medlemskap pekar på.");
  avvisaOkanda("users", rad, ANVANDARFALT, id);

  /*
   * ⛔ TOM EPOST ÄR "INGEN BEVISAD ADRESS" (0.84.0, #316), INTE ETT FEL. Här kastade förut "epost krävs ... det är den en
   * inbjudan matchar mot". Det slutade vara sant i 0.82.0 (#313): `bjudIn` slår inte upp `users` på `epost`, och
   * `accepteraInbjudningar` matchar mot inloggningens adress tillsammans med `epostVerifierad`. Samtidigt sade 0.82.0 att en
   * serverspegel skriver adressen bara när den är verifierad, och annars `epost: ""`. Kravet gjorde då en sådan rad omöjlig
   * att skriva, och eftersom den här funktionen också körs på läsvägen (`sakerstallAnvandare`, `uppdateraProfil`) omöjlig att
   * läsa. Mätt i granskningen av cllp/lifehub.app#124. En icke-tom adress normaliseras som förut.
   */
  const epost = rensa(rad.epost).toLowerCase();

  const sprak = rensa(rad.sprak) || "sv";
  if (!(/** @type {readonly string[]} */ (SPRAK).includes(sprak))) {
    throw new Error(`users: språket "${sprak}" för "${id}" finns inte. Giltiga: ${SPRAK.join(", ")}.`);
  }

  const tema = rensa(rad.tema) || "system";
  if (!(/** @type {readonly string[]} */ (TEMAN).includes(tema))) {
    throw new Error(`users: temat "${tema}" för "${id}" finns inte. Giltiga: ${TEMAN.join(", ")}.`);
  }

  // ⛔ cllp/lifehub.app#873: en rad skriven före textstorleken har inget fält och läses som förvalet, inte som ett fel.
  const textstorlek = rensa(rad.textstorlek) || FORVALD_TEXTSTORLEK;
  if (!arTextstorlek(textstorlek)) {
    throw new Error(`users: textstorleken "${textstorlek}" för "${id}" finns inte. Giltiga: ${TEXTSTORLEKAR.join(", ")}.`);
  }

  const telefon = rensa(rad.telefon);
  if (telefon && !E164_FORM.test(telefon)) {
    throw new Error(
      `users: telefon "${telefon}" för "${id}" är inte E.164 (till exempel "+46701234567"). Ett nummer i lokalt format går inte att ringa eller skicka SMS till från ett annat land, och det är precis den gissning ett fritt textfält tvingar fram.`,
    );
  }

  const presentation = rensa(rad.presentation);
  if (presentation.length > MAX_PRESENTATION) {
    throw new Error(`users: presentationen för "${id}" är ${presentation.length} tecken. Taket är ${MAX_PRESENTATION}.`);
  }

  const lankar = byggLankar(rad.lankar, id, tillatnaPlattformar);

  /*
   * ⛔ 0.70.0 (lifehub.identity#27): PERSONEN SPARAR SAMMA FORMER SOM GRUPPEN. Ikonen är ett namn ur gruppikonkatalogen,
   * färgen `kulor:0` till `kulor:359`. De sex äldre ikon-id:na och tonerna "1" till "6" tas fortfarande emot, så att en
   * person som sparar något annat inte får ett fel om en ikon hon valde förra året. Allt annat avvisas, också
   * `initialer:AB` (personens initialer kommer ur namnet) och `kulor:007` (en lagrad form per kulör).
   */
  const ikon = rensa(rad.ikon);
  if (!arGiltigProfilikon(ikon)) {
    throw new Error(
      `users: ikonen "${ikon}" för "${id}" finns inte. Giltiga: ett namn ur gruppikonkatalogen (${KATALOGNAMN.size} st, t.ex. music), ett äldre id (${PROFILIKONER.join(", ")}), eller tom sträng.`,
    );
  }

  const farg = rensa(rad.farg);
  if (!arGiltigGruppfarg(farg)) {
    throw new Error(`users: färgen "${farg}" för "${id}" finns inte. Giltiga: kulor:<0-359>, en äldre ton ${PROFILFARGER.join(", ")}, eller tom sträng.`);
  }

  return Object.freeze({
    id,
    namn: rensa(rad.namn),
    epost,
    bild: rensa(rad.bild),
    sprak,
    tema: /** @type {Anvandare["tema"]} */ (tema),
    textstorlek,
    telefon,
    stad: rensa(rad.stad),
    presentation,
    lankar,
    bildSokvag: rensa(rad.bildSokvag),
    ikon,
    farg,
  });
}

/**
 * Ett telefonnummer i E.164: `+`, ett inledande 1-9, sedan upp till 14 siffror
 * till, aldrig fler än 15 siffror totalt. Se `byggAnvandare`.
 */
const E164_FORM = /^\+[1-9]\d{1,14}$/;

/**
 * Validerar och bygger `lankar`. Egen funktion, inte inline i `byggAnvandare`,
 * av samma skäl som `avvisaOkanda`: en lista är lättare att pröva för sig och
 * lättare att läsa i felmeddelandet.
 *
 * @param {unknown} varde
 * @param {string} id Användarens id, bara för felmeddelandet.
 * @param {ReadonlyArray<{ id: string }> | ReadonlyArray<string>} [tillatnaPlattformar]
 * @returns {ReadonlyArray<{ plattform: string, url: string }>}
 */
function byggLankar(varde, id, tillatnaPlattformar) {
  if (varde === undefined) return Object.freeze([]);
  if (!Array.isArray(varde)) {
    throw new Error(`users: lankar för "${id}" måste vara en lista, inte ${typeof varde}.`);
  }

  const tillatna =
    tillatnaPlattformar === undefined
      ? null
      : tillatnaPlattformar.map((p) => (typeof p === "string" ? p : p?.id)).filter((x) => typeof x === "string");
  /*
   * ⛔ GOLV, SAMMA SKÄL SOM `kandaModuler` I `byggGrupp`. En tom lista tillåtna
   * plattformar skulle annars fälla varenda länk, och en app som glömt skicka
   * in sin lista ser då likadan ut som en app som medvetet inte tillåter några
   * länkar alls. Den frågan ska ställas uttryckligen med `[]`.
   */
  if (tillatna && tillatna.length === 0) {
    throw new Error(`users: tillatnaPlattformar för "${id}" är en tom lista. Utelämna argumentet helt om profilen inte ska kunna bära länkar, annars fälls varje länk.`);
  }

  /** @type {{ plattform: string, url: string }[]} */
  const lankar = [];
  varde.forEach((/** @type {any} */ rad, /** @type {number} */ i) => {
    const r = somObjekt(rad);
    const plattform = rensa(r.plattform);
    if (!plattform) throw new Error(`users: lankar[${i}] för "${id}" saknar plattform.`);
    if (tillatna && !tillatna.includes(plattform)) {
      throw new Error(`users: lankar[${i}] för "${id}" pekar på plattformen "${plattform}" som inte finns i appens lista. Kända: ${tillatna.length > 0 ? tillatna.join(", ") : "inga"}.`);
    }
    const url = rensa(r.url);
    if (!url) throw new Error(`users: lankar[${i}] för "${id}" (${plattform}) saknar url.`);
    if (!/^https:\/\//.test(url)) {
      throw new Error(`users: lankar[${i}] för "${id}" (${plattform}) har url:en "${url}", som inte börjar med "https://". En http-länk kan bytas ut på vägen, och en javascript:-länk är kod.`);
    }
    const okanda = Object.keys(r).filter((n) => n !== "plattform" && n !== "url");
    if (okanda.length > 0) {
      throw new Error(`users: lankar[${i}] för "${id}" bär fälten ${okanda.join(", ")}. En rad är bara plattform och url.`);
    }
    lankar.push({ plattform, url });
  });
  return Object.freeze(lankar);
}

/**
 * Bygger `externaDatakallor`, eller kastar med skälet. Frånvarande eller `[]` ger `[]`.
 *
 * @param {unknown} varde
 * @param {string} id Gruppens id, för felmeddelandena.
 * @returns {ReadonlyArray<ExternDatakalla>}
 */
export function byggExternaDatakallor(varde, id) {
  if (varde === undefined) return Object.freeze([]);
  if (!Array.isArray(varde)) {
    throw new Error(`groups: externaDatakallor för "${id}" måste vara en lista, även när den är tom, inte ${typeof varde}.`);
  }
  if (varde.length > MAX_EXTERNA) {
    throw new Error(`groups: externaDatakallor för "${id}" har ${varde.length} poster. Taket är ${MAX_EXTERNA}.`);
  }
  /** @type {ExternDatakalla[]} */
  const ut = [];
  varde.forEach((/** @type {any} */ p, /** @type {number} */ i) => {
    const var_ = `groups: externaDatakallor[${i}] för "${id}"`;
    if (p === null || typeof p !== "object" || Array.isArray(p)) throw new Error(`${var_} måste vara ett objekt.`);
    const okanda = Object.keys(p).filter((n) => !EXTERNPOSTFALT.includes(n));
    if (okanda.length > 0) throw new Error(`${var_} bär fälten ${okanda.join(", ")}. Tillåtna: ${EXTERNPOSTFALT.join(", ")}.`);
    for (const k of EXTERNPOSTKRAVDA) {
      if (!(k in p)) throw new Error(`${var_} saknar ${k}.`);
    }
    if (!(/** @type {readonly string[]} */ (EXTERNTYPER)).includes(p.type)) {
      throw new Error(`${var_} har typen ${JSON.stringify(p.type)}. Giltiga: ${EXTERNTYPER.join(", ")}.`);
    }
    if (typeof p.repo !== "string" || p.repo.length > MAX_EXTERNREPO || !EXTERNREPO_FORM.test(p.repo) || EXTERNREPO_PUNKTNAMN.test(p.repo)) {
      throw new Error(`${var_} har repot ${JSON.stringify(p.repo)}, som inte är på formen ägare/namn (bokstäver, siffror, - och, i namnet, . och _; högst ${MAX_EXTERNREPO} tecken).`);
    }
    if (typeof p.enabled !== "boolean") throw new Error(`${var_} har enabled ${JSON.stringify(p.enabled)}. Det måste vara true eller false.`);
    /** @type {ExternDatakalla} */
    const post = { type: p.type, repo: p.repo, enabled: p.enabled };
    if (p.label !== undefined) {
      if (typeof p.label !== "string" || p.label.length > MAX_EXTERNLABEL) {
        throw new Error(`${var_} har en label som inte är en sträng på högst ${MAX_EXTERNLABEL} tecken.`);
      }
      post.label = p.label;
    }
    if (p.credentialSecretId !== undefined) {
      const h = p.credentialSecretId;
      if (typeof h !== "string" || h.length === 0 || h.length > MAX_EXTERNHEMLIGHET || !EXTERNHEMLIGHET_FORM.test(h)) {
        throw new Error(`${var_} har ett credentialSecretId som inte är ett namn (bokstäver, siffror, _ och -, 1 till ${MAX_EXTERNHEMLIGHET} tecken).`);
      }
      if (EXTERNTOKEN_FORM.test(h)) {
        throw new Error(`${var_} har ett credentialSecretId som ser ut som en GitHub-token. Fältet är ett NAMN på en hemlighet, och en token får aldrig lagras i en rad klienten läser.`);
      }
      post.credentialSecretId = h;
    }
    ut.push(Object.freeze(post));
  });
  return Object.freeze(ut);
}

/**
 * Modulerna vars ikon står i huvudet (0.83.0), eller kastar med skälet.
 *
 * ══ ⛔ ETT EGET FÄLT, OCH EN DELMÄNGD AV `moduler`, INTE EN ANDRA MODULLISTA ══════
 *
 * CP 2026-10-08 17:54, med en bild av Hubben: "det skall finnas en inställning om att ikon skall placeras i huvudmenyn."
 * Valet gäller en modul gruppen redan har, så det sparas som en lista id bredvid `moduler` och aldrig som en kopia av den:
 * ordningen och vilka moduler som finns står kvar i `moduler` (regel 2), och huvudet ritar `moduler` i den ordningen,
 * filtrerat på det här fältet (`huvudmenyPoster` i `hubb.js`).
 *
 * ⛔ SAKNAS FÄLTET ÄR SVARET EN TOM LISTA, så en grupp från före 0.83.0 ser ut som förut: inget i huvudet förrän ägaren
 * väljer. Ingen migrering.
 *
 * ⛔ DELMÄNGDEN PRÖVAS PÅ SKRIVVÄGEN, inte på läsvägen (samma skäl som `kandaModuler`). Den som sparar ska inte kunna lägga
 * en modul i huvudet som gruppen inte har. Den som läser en rad där en modul tagits bort ska inte få en grupp som kastar:
 * huvudet ritar bara de id som också står i `moduler`.
 *
 * ⛔ TAKET `HUVUDMENY_MAX` GÄLLER BARA SKRIVVÄGEN (0.177.0). CP 2026-11-02 20:58: toppraden klippte den sjunde appikonen, och beslutet blev ett tak där användaren
 * prioriterar själv. En ny grupp får därför inte börja med fler än taket. Läsvägen kastar aldrig på längden: en grupp som redan har sju (CP:s hade det) ska gå att
 * läsa, och skalet ritar de första `HUVUDMENY_MAX` i toppraden och lägger resten i Meny. Ingen migrering, och ingen läsning som börjar kasta mot en rad som redan finns.
 *
 * @param {unknown} varde
 * @param {string} id Gruppens id, för felet.
 * @param {ReadonlyArray<string> | null} moduler Gruppens moduler på skrivvägen, `null` på läsvägen.
 * @returns {ReadonlyArray<string>}
 */
function byggHuvudmeny(varde, id, moduler) {
  if (varde === undefined || varde === null) return Object.freeze([]);
  if (!Array.isArray(varde)) {
    throw new Error(`groups: huvudmeny för "${id}" måste vara en lista modul-id, inte ${typeof varde}. Utelämna fältet eller skriv [] när ingen modul ska stå i huvudet.`);
  }
  /** @type {string[]} */
  const ut = [];
  varde.forEach((/** @type {any} */ m, /** @type {number} */ i) => {
    const modulId = rensa(m);
    if (!modulId || !ID_FORM.test(modulId)) {
      throw new Error(`groups: huvudmeny[${i}] för "${id}" måste vara ett modul-id, inte ${JSON.stringify(m)}.`);
    }
    if (ut.includes(modulId)) throw new Error(`groups: huvudmeny[${i}] "${modulId}" för "${id}" står två gånger.`);
    if (moduler && !moduler.includes(modulId)) {
      throw new Error(`groups: huvudmeny[${i}] "${modulId}" för "${id}" är ingen av gruppens moduler (${moduler.join(", ") || "inga"}). En ikon i huvudet för en modul gruppen inte har leder till en sida utan kort.`);
    }
    ut.push(modulId);
  });
  if (moduler && ut.length > HUVUDMENY_MAX) {
    throw new Error(`groups: huvudmeny för "${id}" har ${ut.length} moduler (${ut.join(", ")}). ${ORD_HUVUDMENY_FULL.full.sv.replace("{antal}", String(HUVUDMENY_MAX))}`);
  }
  return Object.freeze(ut);
}

/**
 * Bygger en grupp, eller kastar med skälet.
 *
 * ⛔ `moduler` ÄR MODUL-ID OCH INTE NAMN, samma form som `defineModule`. Det är
 * den listan som avgör vilka ytor gruppen ser, alltså måste den gå att jämföra
 * med ett manifest utan att någon gissar hur ett namn blev ett id.
 *
 * ⛔ `kandaModuler` ÄR VALFRI, OCH DET ÄR INTE EN HALVMESYR UTAN TVÅ OLIKA
 * FRÅGOR. Den som SKRIVER en grupp måste avvisa ett modul-id som inte finns,
 * annars sparas ett skrivfel som en flik ingen hittar. Den som LÄSER en gammal
 * rad måste tåla att en modul avinstallerats sedan raden skrevs, för annars
 * ligger appen nere för den gruppen utan väg till en som fungerar. Läsvägens
 * svar är `navForGrupp`, som skriver ut `saknade`.
 *
 * ⛔ SKRIVVÄGEN SKICKAR ALLTID IN LISTAN. Står det `byggGrupp(rad)` i något som
 * sparar är det ett hål, och det är hela skälet att argumentet finns.
 *
 * @param {Record<string, any>} d
 * @param {ReadonlyArray<{ id: string }> | ReadonlyArray<string>} [kandaModuler] Installerade moduler, eller deras id.
 * @returns {Grupp}
 */
export function byggGrupp(d, kandaModuler) {
  const rad = somObjekt(d);
  const id = rensa(rad.id);
  if (!id) throw new Error("groups: id krävs. Det är nyckeln varje rad i varje samling pekar på.");
  if (!ID_FORM.test(id)) {
    throw new Error(
      `groups: id "${id}" får bara innehålla små bokstäver, siffror, bindestreck och understreck. Ett id med punkt blir en sökväg i en Firestore-regel, och gruppnyckeln står i varje regel.`,
    );
  }
  avvisaOkanda("groups", rad, GRUPPFALT, id);

  if (typeof rad.namn === "string") {
    throw new Error(`groups: namn för "${id}" är en sträng. Ett namn är { sv, en }. Gruppnamnet visas i gruppväljaren, alltså på varje sida.`);
  }
  let namn;
  try {
    namn = byggNamn(somObjekt(rad.namn));
  } catch (fel) {
    throw new Error(`groups: namn för "${id}" ${fel instanceof Error ? fel.message.replace(/^byggNamn: /, "") : String(fel)}`);
  }

  if (!Array.isArray(rad.moduler)) {
    throw new Error(`groups: moduler för "${id}" krävs och måste vara en lista, även när den är tom. En grupp utan moduler och en grupp som glömt listan ser likadana ut om fältet är valfritt.`);
  }
  /** @type {string[]} */
  const moduler = [];
  rad.moduler.forEach((/** @type {any} */ m, /** @type {number} */ i) => {
    const modulId = rensa(m);
    if (!modulId || !ID_FORM.test(modulId)) {
      throw new Error(`groups: moduler[${i}] för "${id}" måste vara ett modul-id i samma form som i defineModule, inte ${JSON.stringify(m)}.`);
    }
    if (moduler.includes(modulId)) {
      throw new Error(`groups: moduler[${i}] "${modulId}" för "${id}" står två gånger.`);
    }
    moduler.push(modulId);
  });

  if (kandaModuler !== undefined) {
    if (!Array.isArray(kandaModuler)) {
      throw new Error(`groups: kandaModuler måste vara en lista moduler eller modul-id, inte ${typeof kandaModuler}. Utelämna den helt på läsvägen.`);
    }
    const kanda = kandaModuler.map((m) => (typeof m === "string" ? m : m?.id)).filter((x) => typeof x === "string");
    /*
     * ⛔ GOLV. En tom lista kända moduler skulle annars fälla ALLT, alltså
     * göra vakten till en vägg, och en app som glömt skicka in sina moduler
     * ser likadan ut som en app som inte har några. Den frågan ska ställas
     * uttryckligen: skicka `[]` bara om gruppen verkligen inte får ha moduler.
     */
    const okanda = moduler.filter((m) => !kanda.includes(m));
    if (okanda.length > 0) {
      throw new Error(
        `groups: gruppen "${id}" pekar på modulerna ${okanda.join(", ")} som inte är registrerade. Kända: ${kanda.length > 0 ? kanda.join(", ") : "inga"}. Ett påhittat modul-id sparas annars som en flik ingen hittar.`,
      );
    }
  }

  const huvudmeny = byggHuvudmeny(rad.huvudmeny, id, kandaModuler === undefined ? null : moduler);

  const farg = rensa(rad.farg);
  if (!arGiltigGruppfarg(farg)) {
    throw new Error(`groups: färgen "${farg}" för "${id}" finns inte. Giltiga: kulor:<0-359>, en äldre ton ${PROFILFARGER.join(", ")}, eller tom sträng.`);
  }

  /*
   * ⛔ ETT NAMN, ALDRIG ETT INDEX (#265). En siffra är inget Lucide-namn och inget äldre id, så "12" avvisas här: ett index
   * hade bytt betydelse den dag katalogen växte, och då hade varje sparad grupp bytt ikon utan att någon rört den.
   */
  const ikon = rensa(rad.ikon);
  if (ikon && !KATALOGNAMN.has(ikon) && !(/** @type {readonly string[]} */ (GRUPPIKONER).includes(ikon)) && !GRUPPINITIALER_FORM.test(ikon)) {
    throw new Error(
      `groups: ikonen "${ikon}" för "${id}" finns inte. Giltiga: ett namn ur gruppikonkatalogen (${KATALOGNAMN.size} st, t.ex. music), ett äldre id (${GRUPPIKONER.join(", ")}), initialer:<1-3 tecken>, eller tom sträng.`,
    );
  }

  const beskrivning = rensa(rad.beskrivning);
  if (beskrivning.length > MAX_GRUPPBESKRIVNING) {
    throw new Error(`groups: beskrivningen för "${id}" är ${beskrivning.length} tecken. Taket är ${MAX_GRUPPBESKRIVNING}.`);
  }
  const ort = rensa(rad.ort);
  if (ort.length > MAX_GRUPPORT) {
    throw new Error(`groups: orten för "${id}" är ${ort.length} tecken. Taket är ${MAX_GRUPPORT}.`);
  }

  const epostsprak = rensa(rad.epostsprak) || "sv";
  if (!(/** @type {readonly string[]} */ (SPRAK).includes(epostsprak))) {
    throw new Error(`groups: e-postspråket "${epostsprak}" för "${id}" finns inte. Giltiga: ${SPRAK.join(", ")}.`);
  }

  /*
   * ⛔ TOMMA STRÄNGAR OCH INTE UTELÄMNADE FÄLT (arbetsreglernas punkt 5), och en rad skriven före
   * 0.32.0 läses med dem: ingen migrering, ingen vy som måste veta om raden är gammal.
   */
  return Object.freeze({
    id,
    namn,
    moduler: Object.freeze(moduler),
    huvudmeny,
    arkiverad: rad.arkiverad === true,
    skapadAv: byggSkapare(somObjekt(rad.skapadAv)),
    farg,
    ikon,
    bild: rensa(rad.bild),
    beskrivning,
    ort,
    epostsprak: /** @type {Grupp["epostsprak"]} */ (epostsprak),
    externaDatakallor: byggExternaDatakallor(rad.externaDatakallor, id),
    typavvikelser: byggTypavvikelser(rad.typavvikelser, id, kandaModuler),
  });
}

/**
 * Tecknet som skiljer `userId` från `groupId` i ett medlemskaps nyckel.
 *
 * ══ ⛔ VARFÖR DET INTE ÄR ETT UNDERSTRECK (#152) ══════════════════════
 *
 * Det VAR ett understreck, och `ID_FORM` tillåter understreck i ett id. Alltså
 * var avgränsaren ett lagligt tecken i båda halvorna, och nyckeln var tvetydig:
 *
 *   medlemskapsId("a_b", "c")  ->  "a_b_c"
 *   medlemskapsId("a", "b_c")  ->  "a_b_c"
 *
 * Två olika medlemskap pekade på SAMMA dokument, och vilken roll som gällde
 * avgjordes av vem som skrev sist. Regeln slår upp exakt den nyckeln.
 *
 * ⛔ FELET VAR AV DEN TYSTA SORTEN. Ingenting kraschar. En person får fel roll
 * i en grupp, eller ser en grupp hen inte är med i, och det syns inte i en logg.
 *
 * ⛔ OCH DET ÄNDRAS NU FÖR ATT MIGRERINGEN ÄR TOM. Noll skarpa medlemskap
 * finns. Om en månad hade varje nyckel i databasen behövt skrivas om, plus
 * reglerna, i samma andetag. Det här är det billigaste tillfället som någonsin
 * kommer att finnas.
 *
 * `|` går inte att skriva i ett id: `ID_FORM` släpper bara små bokstäver,
 * siffror, bindestreck och understreck. Det är också giltigt i ett
 * Firestore-dokument-id, till skillnad från snedstreck.
 */
export const MEDLEMSKAPSAVGRANSARE = "|";

/**
 * Nyckeln till ett medlemskap.
 *
 * ⛔ HÄRLEDD OCH ALDRIG SKRIVEN FÖR HAND. Vore id fritt kunde samma person och
 * grupp få två rader med olika roll, och vilken som gäller avgörs då av vilken
 * regeln råkar slå upp. Med ett härlett id är unikheten en egenskap hos nyckeln
 * i stället för en kontroll någon måste komma ihåg, alltså arbetsreglernas
 * punkt 2 om riktiga constraints.
 *
 * @param {string} userId
 * @param {string} groupId
 * @returns {string}
 */
export function medlemskapsId(userId, groupId) {
  const u = rensa(userId);
  const g = rensa(groupId);
  if (!u || !g) throw new Error("medlemskapsId: både userId och groupId krävs.");
  /*
   * ⛔ OCH KONTROLLEN KVARSTÅR FASTÄN AVGRÄNSAREN INTE GÅR ATT SKRIVA I ETT
   * GRUPP-ID. `ID_FORM` släpper inte igenom den, men `userId` är ett
   * Firebase-uid och alltså någon annans format: med en custom token är det
   * fritt. Att lita på att en annan leverantörs format aldrig råkar innehålla
   * ett tecken är ett antagande, i en kodrad som avgör behörighet.
   *
   * Med kontrollen är unikheten en egenskap hos koden i stället för en
   * egenskap hos något vi inte styr över.
   */
  for (const [namn, varde] of [["userId", u], ["groupId", g]]) {
    if (varde.includes(MEDLEMSKAPSAVGRANSARE)) {
      throw new Error(
        `medlemskapsId: ${namn} "${varde}" innehåller avgränsaren "${MEDLEMSKAPSAVGRANSARE}". Nyckeln är userId, avgränsaren, groupId, så ett tecken i någon halva gör nyckeln tvetydig och två medlemskap kan kollapsa till ett dokument.`,
      );
    }
  }
  return `${u}${MEDLEMSKAPSAVGRANSARE}${g}`;
}

/**
 * Bygger ett medlemskap, eller kastar med skälet.
 *
 * ⛔ `ritasSomAgent` HÖR INTE TILL RADEN (cllp/lifehub.app#1633). Appen lägger på det efter läsningen, för att ett konto som är en AI ska ritas
 * med antenn, och det sparas aldrig. En rad som bär det avvisas här som varje okänt fält.
 *
 * @param {Record<string, any>} d
 * @returns {Medlemskap}
 */
export function byggMedlemskap(d) {
  const rad = somObjekt(d);
  const userId = rensa(rad.userId);
  const groupId = rensa(rad.groupId);
  if (!userId) throw new Error("memberships: userId krävs.");
  if (!groupId) throw new Error("memberships: groupId krävs. Det är den enda gruppnyckeln, och regeln slår upp exakt den.");
  // ⛔ GRUPP-ID:T HAR GRUPPENS FORM (granskningen av PR 365, 0.101.0). Ett medlemskap i "mitt~<uid>" hade sett ut som ett medlemskap i
  // någons eget bibliotek. Reglerna prövar aldrig den platsen mot memberships, men raden ska inte heller gå att bygga.
  if (!ID_FORM.test(groupId)) throw new Error(`memberships: "${groupId}" är inte ett grupp-id. Ett grupp-id är små bokstäver, siffror, - och _.`);
  const id = medlemskapsId(userId, groupId);
  avvisaOkanda("memberships", rad, MEDLEMSKAPSFALT, id);

  /*
   * ⛔ ETT INSKICKAT `id` SOM INTE STÄMMER AVVISAS, det rättas inte. Ett id som
   * tyst skrivs om döljer att anroparen trodde något annat om raden, och nästa
   * gång är det inte id:t som är fel utan gruppen.
   */
  const inskickat = rensa(rad.id);
  if (inskickat && inskickat !== id) {
    throw new Error(`memberships: id "${inskickat}" stämmer inte med userId och groupId, som ger "${id}". Nyckeln härleds, den skrivs inte.`);
  }

  const roll = rensa(rad.roll);
  if (!(/** @type {readonly string[]} */ (ROLLER).includes(roll))) {
    throw new Error(`memberships: rollen "${roll}" för "${id}" finns inte. Giltiga: ${ROLLER.join(", ")}.`);
  }
  const typ = rensa(rad.typ);
  if (!(/** @type {readonly string[]} */ (MEDLEMSTYPER).includes(typ))) {
    throw new Error(`memberships: typen "${typ}" för "${id}" finns inte. Giltiga: ${MEDLEMSTYPER.join(", ")}.`);
  }
  const status = rensa(rad.status) || "aktiv";
  if (!(/** @type {readonly string[]} */ (MEDLEMSSTATUS).includes(status))) {
    throw new Error(`memberships: statusen "${status}" för "${id}" finns inte. Giltiga: ${MEDLEMSSTATUS.join(", ")}.`);
  }
  if (status === "avstangd" && typ !== "agent") {
    throw new Error(`memberships: statusen avstangd för "${id}" finns bara för en agent. En person stängs inte av, den avslutas.`);
  }

  /*
   * ⛔ ETT TOMT NAMN SKRIVS ALDRIG, FÄLTET UTELÄMNAS (0.234.0, cllp/lifehub.app#861).
   *
   * HÄNDELSEN: CP 2026-11-16, "När Collan hade loggat in stod hans namn som Namn Saknas innan han gick ut och sparade om sin
   * profil." Identity hade lämnat en token utan namn till hubben, och medlemskapet skrevs med `namn: ""`. Samma kväll såg
   * granskningen att `uppdateraProfil` skrev om ALLA medlemskap med `namn: ""` när en ändring bar en tom sträng. CP: "Det får
   * ALDRIG stå namn saknas. Det måste alltid finnas en fallback på eposten."
   *
   * ⛔ VARFÖR UTELÄMNAT OCH INTE ETT NAMN HÄRLETT UR ADRESSEN. Ett härlett namn ("Anna Svensson" ur anna.svensson@...) ser ut
   * som ett riktigt namn: bakfyllnaden, som bara fyller tomma namn, hade aldrig hittat raden, och det riktiga namnet i Identity
   * hade aldrig kommit fram. Härledningen finns dessutom redan i Identity (`visningsnamnFranEpost`), och en andra kopia här
   * hade glidit isär från den (regel 2). Adressen står i stället på raden (`epost`), och `personnamn` visar den när namnet
   * saknas, märkt som det den är.
   *
   * ⛔ HÄR STOD FÖRUT "TOMMA STRÄNGAR OCH INTE UTELÄMNADE FÄLT" (regel 5): ett utelämnat fält gick inte att skilja från en rad
   * som en äldre version skrev. För namnet är det inte längre sant att skillnaden behövs, och den tomma strängen var precis
   * det som ritades som "Namn saknas". `bild` står kvar som tom sträng: en tom bild skriver inte över något och ritas som
   * initialer.
   */
  const namn = rensa(rad.namn);
  /*
   * ⛔ Adressen i gemener, som `users.epost` och inbjudans `epost`: samma person ska ha samma adress på alla rader.
   * ⛔ ETT AVSLUTAT MEDLEMSKAP BÄR INGEN ADRESS (granskningen av cllp/ops-framework#608). Gruppens aktiva medlemmar läser alla
   * gruppens medlemskap, också de avslutade, och en adress som stod kvar hade gått att läsa för den som lämnat gruppen.
   * Se `medlemskapAvslutas` för skrivningen som avslutar.
   */
  const epost = typ === "agent" || status === "avslutad" ? "" : rensa(rad.epost).toLowerCase();
  const agentAv = agentensAgarUid(rad.agentAv, { id, typ, userId, groupId });
  const andraPrivat = andraFarSkrivaPrivatUr(rad.andraFarSkrivaPrivat, { id, agentAv });
  const utseende = agentensUtseende(rad.utseende, { id, typ });
  return Object.freeze({
    id,
    userId,
    groupId,
    roll: /** @type {Medlemskap["roll"]} */ (roll),
    typ: /** @type {Medlemskap["typ"]} */ (typ),
    status: /** @type {Medlemskap["status"]} */ (status),
    ...(namn ? { namn } : {}),
    bild: rensa(rad.bild),
    ...(epost ? { epost } : {}),
    ...(agentAv ? { agentAv } : {}),
    ...(andraPrivat !== undefined ? { andraFarSkrivaPrivat: andraPrivat } : {}),
    ...(utseende ? { utseende } : {}),
  });
}

/**
 * Prövar `utseende` på ett medlemskap (cllp/lifehub.app#1633): `{ ikon, farg }` som text, bara på en agent.
 *
 * ⛔ OKÄNDA NYCKLAR I TEXTEN BEHÅLLS. En nyare app kan ha valt en ikon den här versionen inte har. Raden byggs om vid varje profiländring, och ett
 * kast eller en tvätt hade då förstört valet. Ritningen faller tillbaka på förvalet (`agentutseende`).
 *
 * @param {unknown} varde
 * @param {{ id: string, typ: string }} rad
 * @returns {Readonly<{ ikon: string, farg: string }> | undefined}
 */
function agentensUtseende(varde, { id, typ }) {
  if (varde === undefined || varde === null) return undefined;
  if (typ !== "agent") throw new Error(`memberships: utseende för "${id}" finns bara för en agent. En person har en bild eller initialer.`);
  const u = /** @type {Record<string, unknown>} */ (varde);
  if (typeof varde !== "object" || Array.isArray(varde) || typeof u.ikon !== "string" || typeof u.farg !== "string") {
    throw new Error(`memberships: utseende för "${id}" ska vara { ikon, farg } med två texter.`);
  }
  return Object.freeze({ ikon: u.ikon, farg: u.farg });
}

/**
 * Prövar växeln `andraFarSkrivaPrivat` på ett medlemskap (cllp/lifehub.app#1430): ett riktigt `true` eller `false`, och bara på en inbjuden agent.
 *
 * ⛔ BARA EN INBJUDEN AGENT HAR EN ÄGARE SOM KAN SLÅ PÅ DEN. På en person eller på gruppens egen agent (som hör till gruppen och alltid går att skriva till) vore fältet en växel som
 * ingenting läser, och en rad som ser inställd ut utan att vara det. Den kastar i stället för att tyst släppa fältet. ⛔ INGET ANNAT ÄN EN BOOLEAN: texten "true" hade lästs som sann av ett
 * `Boolean()` någonstans, och en växel som ger tillträde ska aldrig vara löst typad.
 *
 * @param {unknown} varde
 * @param {{ id: string, agentAv: string }} rad
 * @returns {boolean | undefined} `undefined` när fältet saknas.
 */
function andraFarSkrivaPrivatUr(varde, { id, agentAv }) {
  if (varde === undefined || varde === null) return undefined;
  if (typeof varde !== "boolean") throw new Error(`memberships: andraFarSkrivaPrivat för "${id}" ska vara true eller false, inte ${typeof varde}.`);
  if (!agentAv) throw new Error(`memberships: andraFarSkrivaPrivat för "${id}" finns bara för en inbjuden agent (agentAv). Gruppens egen agent går alltid att skriva till, och en person är ingen agent.`);
  return varde;
}

/**
 * Prövar `agentAv` på ett medlemskap och ger ägarens uid, eller tom sträng när fältet saknas (ADR 0002 skiva 4).
 *
 * ⛔ BARA EN AGENT HAR EN ÄGARE. En person med `agentAv` hade lästs av hubben som en agent med lägsta rollen av två, och av
 * vyerna som "agent för" någon, fast raden är en människa. Den kastar i stället för att tyst släppa fältet: en rad som ser
 * hel ut och saknar sin halva är samma fel som ett okänt fält.
 *
 * ⛔ GRUPPENS EGEN AGENT HAR INGEN ÄGARE. `agent_<grupp>` hör till gruppen och slås av av gruppens ägare. Med en ägare hade
 * den försvunnit ur urvalet av agenter man startar ett samtal med, och fått en ta bort-knapp den inte ska ha.
 *
 * @param {unknown} varde
 * @param {{ id: string, typ: string, userId: string, groupId: string }} rad
 * @returns {string}
 */
function agentensAgarUid(varde, { id, typ, userId, groupId }) {
  if (varde === undefined || varde === null) return "";
  if (typeof varde !== "string") throw new Error(`memberships: agentAv för "${id}" måste vara ägarens uid som text, inte ${typeof varde}.`);
  const uid = varde.trim();
  if (!uid) return "";
  if (typ !== "agent") throw new Error(`memberships: agentAv för "${id}" finns bara för en agent. En person är ingens agent.`);
  if (userId === agentId(groupId)) throw new Error(`memberships: "${id}" är gruppens egen agent och har ingen ägare. agentAv hör till en inbjuden agent.`);
  if (uid === userId) throw new Error(`memberships: agentAv för "${id}" pekar på agenten själv. Ägaren är en person.`);
  return uid;
}

/**
 * Sant för en inbjuden agent: typ `agent` med en ägare (`agentAv`, ADR 0002 skiva 4). Gruppens egen agent har ingen ägare.
 *
 * @param {{ typ?: unknown, agentAv?: unknown } | null | undefined} m
 * @returns {boolean}
 */
export function arInbjudenAgent(m) {
  return Boolean(m) && m?.typ === "agent" && typeof m?.agentAv === "string" && m.agentAv.trim() !== "";
}

/**
 * Får `uid` starta och föra ett privat samtal med agenten (cllp/lifehub.app#1430, CP 2026-12-17)?
 *
 * ⛔ GRUPPENS EGEN AGENT: alla aktiva i gruppen, som förut. ⛔ EN INBJUDEN AGENT: ägaren (`agentAv`) alltid, andra bara när växeln `andraFarSkrivaPrivat` är på. Av som förval, och bara ett
 * riktigt `true` räknas. En agent som inte är aktiv, eller en rad som inte är en agent, ger nej. Alla i gruppen kan fortfarande nämna agenten med @ i gruppens rum: det här gäller bara det privata samtalet.
 *
 * ⛔ DET HÄR ÄR VAD VYERNA ERBJUDER, INTE GRÄNSEN. Gränsen är appens server (vem som väcks och vem som läser), som prövar samma sak mot raden som den står just då.
 *
 * @param {{ typ?: unknown, status?: unknown, agentAv?: unknown, andraFarSkrivaPrivat?: unknown } | null | undefined} agent
 * @param {unknown} uid
 * @returns {boolean}
 */
export function farSkrivaPrivatTillAgent(agent, uid) {
  if (!agent || agent.typ !== "agent" || (agent.status ?? "aktiv") !== "aktiv") return false;
  if (!arInbjudenAgent(agent)) return true;
  if (typeof uid !== "string" || !uid) return false;
  return String(agent.agentAv).trim() === uid || agent.andraFarSkrivaPrivat === true;
}

/**
 * Ägarens medlemskap bland gruppens medlemmar för en inbjuden agent, eller `null` (ADR 0002 skiva 4).
 *
 * ⛔ NAMNET LÄSES HÄR OCH LAGRAS ALDRIG PÅ AGENTENS RAD. Ägarens medlemskap bär namnet, och det skrivs om när personen byter
 * namn (`uppdateraProfil`). En kopia på agentens rad hade stått kvar med det gamla.
 *
 * ⛔ BARA EN AKTIV PERSON RÄKNAS. Har ägaren lämnat gruppen har agenten ingen ägare här, och då står ingen rad "agent för".
 *
 * @template {{ userId?: unknown, typ?: unknown, status?: unknown, groupId?: unknown }} T
 * @param {ReadonlyArray<T | null | undefined> | null | undefined} medlemmar
 * @param {{ typ?: unknown, agentAv?: unknown, groupId?: unknown } | null | undefined} agent
 * @returns {T | null}
 */
export function agentensAgare(medlemmar, agent) {
  if (!agent || !arInbjudenAgent(agent)) return null;
  const agare = String(agent.agentAv).trim();
  const hittad = (medlemmar ?? []).find(
    (m) =>
      m &&
      m.userId === agare &&
      (m.typ ?? "person") === "person" &&
      (m.status ?? "aktiv") === "aktiv" &&
      (agent.groupId === undefined || m.groupId === undefined || m.groupId === agent.groupId),
  );
  return hittad ?? null;
}

/**
 * Ändringen som avslutar ett medlemskap: `status: "avslutad"`, och adressen tas bort (0.234.0, granskningen av cllp/ops-framework#608).
 *
 * ⛔ HÄNDELSEN: 0.234.0 lade `epost` på medlemskapet (cllp/lifehub.app#861, CP 2026-11-16: "Det får ALDRIG stå namn saknas"). En
 * aktiv medlem läser gruppens alla medlemskap, också de avslutade, och granskningen såg att en avslutning som bara satte status
 * lämnade adressen kvar, läsbar för gruppen, för någon som inte längre är med. Ramverket avslutar inga medlemskap själv (mätt i
 * `src/node`: ingen skrivning sätter `avslutad`); appen gör det, i sin egen transaktion. Därför är ändringen en funktion här, en
 * sanning för vad ett avslut skriver (regel 2), och appen använder den i varje avslut.
 *
 * ⛔ `taBort` KRÄVS: ramverket känner inte databasen. Admin SDK: `FieldValue.delete()`. En `DataSource`: `FALT_BORT`.
 *
 * @param {unknown} taBort Värdet som tar bort ett fält i appens databas.
 * @returns {Readonly<{ status: "avslutad", epost: unknown }>}
 */
export function medlemskapAvslutas(taBort) {
  if (taBort === undefined || taBort === null || taBort === "") {
    throw new Error(
      "medlemskapAvslutas: taBort krävs, värdet som tar bort ett fält (FieldValue.delete() med Admin SDK, FALT_BORT med en DataSource). Utan det står adressen kvar på ett avslutat medlemskap, läsbar för gruppen.",
    );
  }
  return Object.freeze({ status: /** @type {"avslutad"} */ ("avslutad"), epost: taBort });
}

/**
 * Gruppens agent har ett id per grupp, härlett ur gruppens (lifehub.app#47).
 *
 * ⛔ STABILT OCH HÄRLETT. Skapandet, engångssteget, strömbrytaren och servern som svarar som agenten måste alla
 * träffa samma rad. Ett slumpat id hade krävt en uppslagning per grupp, och två skrivna samtidigt hade gett två agenter.
 * En BYO-agent (#234) får ett eget suffix, `agent_<groupId>_<namn>`, och krockar därför aldrig med den här.
 *
 * @param {string} groupId
 * @returns {string}
 */
export function agentId(groupId) {
  const g = rensa(groupId);
  if (!g) throw new Error("agentId: groupId krävs. Agenten finns per grupp, och utan grupp finns ingen agent.");
  return `agent_${g}`;
}

/**
 * Gruppens agent som medlemskap: typ `agent`, roll `medlem`, status `aktiv`, namnet `AGENT_NAMN` (lifehub.app#47).
 *
 * @param {string} groupId
 * @returns {Medlemskap}
 */
export function agentMedlemskap(groupId) {
  return byggMedlemskap({ userId: agentId(groupId), groupId, roll: "medlem", typ: "agent", status: "aktiv", namn: AGENT_NAMN, bild: "" });
}

/**
 * Bygger en inbjudan, eller kastar med skälet. Flödet hör till #137, koden och utskicket till #180.
 *
 * @param {Record<string, any>} d
 * @returns {Inbjudan}
 */
export function byggInbjudan(d) {
  const rad = somObjekt(d);
  const id = rensa(rad.id);
  if (!id) throw new Error("invitations: id krävs.");
  avvisaOkanda("invitations", rad, INBJUDNINGSFALT, id);

  /*
   * ⛔ EN ADRESS ELLER EN PERSON, ALDRIG BÅDA OCH ALDRIG INGEN (0.253.0, cllp/lifehub.app#871). En inbjudan via sökningen i
   * LifeHub gäller en person som redan finns, och den som bjuder in får inte se personens adress (spärren 2026-11-17 i #871).
   * Raden bär då `forUid` och en maskerad adress att visa (`visas`), och ingen adress: `invitations` går att läsa för gruppens
   * ägare och admin, så en adress på raden vore en adress för dem. Accepten matchar `forUid` mot inloggningens uid, som redan är
   * bevisat, i stället för adressen.
   */
  const epost = rensa(rad.epost).toLowerCase();
  const forUid = rensa(rad.forUid);
  const visas = rensa(rad.visas);
  if (epost && forUid) throw new Error(`invitations: "${id}" har både epost och forUid. En inbjudan gäller en adress eller en person, inte båda.`);
  if (!epost && !forUid) throw new Error(`invitations: epost krävs för "${id}", eller forUid för en inbjudan till en person. Utan någon av dem går inbjudan inte att matcha.`);
  if (forUid && !visas) throw new Error(`invitations: visas krävs för "${id}" när inbjudan gäller en person (forUid), så att listan har något att visa i stället för adressen.`);
  if (visas && !forUid) throw new Error(`invitations: visas hör bara till en inbjudan med forUid ("${id}"). En inbjudan med adress visar adressen.`);
  if (forUid && forUid.includes(MEDLEMSKAPSAVGRANSARE)) throw new Error(`invitations: forUid för "${id}" innehåller "${MEDLEMSKAPSAVGRANSARE}".`);
  const groupId = rensa(rad.groupId);
  if (!groupId) throw new Error(`invitations: groupId krävs för "${id}".`);

  const roll = rensa(rad.roll);
  if (!(/** @type {readonly string[]} */ (ROLLER).includes(roll))) {
    throw new Error(`invitations: rollen "${roll}" för "${id}" finns inte. Giltiga: ${ROLLER.join(", ")}.`);
  }
  const status = rensa(rad.status) || "vantar";
  if (!(/** @type {readonly string[]} */ (INBJUDNINGSSTATUS).includes(status))) {
    throw new Error(`invitations: statusen "${status}" för "${id}" finns inte. Giltiga: ${INBJUDNINGSSTATUS.join(", ")}.`);
  }

  /*
   * ⛔ KODEN LAGRAS ALDRIG, BARA DESS SHA-256. Den som kan läsa `invitations` (en admin) ska inte
   * kunna acceptera någon annans inbjudan genom att läsa koden ur raden. Tom sträng betyder "ingen
   * kod skapad än" och matchar aldrig något: den som jämför måste avvisa ett tomt värde först.
   */
  const tokenHash = rensa(rad.tokenHash).toLowerCase();
  if (tokenHash && !/^[0-9a-f]{64}$/.test(tokenHash)) {
    throw new Error(`invitations: tokenHash för "${id}" är inte en SHA-256 i hex (64 tecken). En kod lagras aldrig i klartext.`);
  }

  /*
   * ⛔ SLUTDATUMET ÄR EN TID PÅ RADEN OCH INTE ETT ANTAL DAGAR, och en rad utan ett sätts till 30
   * dagar framåt när den byggs. En gammal rad utan fältet får då ett slutdatum räknat från när den
   * först läses, vilket är ett generöst svar på en fråga ingen ställde: `bjudIn` skriver alltid fältet.
   */
  const giltigTill = rensa(rad.giltigTill) || new Date(Date.now() + INBJUDNING_GILTIGHET_DAGAR * 86_400_000).toISOString();
  if (Number.isNaN(Date.parse(giltigTill))) {
    throw new Error(`invitations: giltigTill "${giltigTill}" för "${id}" är inte en tid (ISO 8601).`);
  }
  const skickad = rensa(rad.skickad);
  if (skickad && Number.isNaN(Date.parse(skickad))) {
    throw new Error(`invitations: skickad "${skickad}" för "${id}" är inte en tid (ISO 8601), eller tom sträng.`);
  }
  const antalSkickade = rad.antalSkickade === undefined ? 0 : rad.antalSkickade;
  if (!Number.isInteger(antalSkickade) || antalSkickade < 0) {
    throw new Error(`invitations: antalSkickade för "${id}" måste vara ett heltal 0 eller större, inte ${JSON.stringify(antalSkickade)}.`);
  }

  // `mejlId` är en sträng eller null. Saknas fältet lämnas det borta, så att en rad som skrevs före 0.234.0 byggs som förut.
  if (rad.mejlId !== undefined && rad.mejlId !== null && (typeof rad.mejlId !== "string" || rad.mejlId.trim() === "")) {
    throw new Error(`invitations: mejlId för "${id}" ska vara köns rad-id (en sträng) eller null, inte ${JSON.stringify(rad.mejlId)}.`);
  }

  return Object.freeze({
    ...(rad.mejlId !== undefined ? { mejlId: rad.mejlId } : {}),
    id,
    ...(forUid ? { forUid, visas } : { epost }),
    groupId,
    roll: /** @type {Inbjudan["roll"]} */ (roll),
    status: /** @type {Inbjudan["status"]} */ (status),
    skapadAv: byggSkapare(somObjekt(rad.skapadAv)),
    tokenHash,
    giltigTill,
    skickad,
    antalSkickade,
  });
}

/**
 * @typedef {object} Vitlisterad En rad i vitlistan, id är e-postadressen (#160).
 * @property {string} epost Gemener. Samma nyckel som dokumentets id.
 * @property {import("./skapare.js").Skapare} tillagdAv
 * @property {string} tid ISO 8601, när raden lades till.
 */

/**
 * Vitlistans fält. Ett dokument per e-postadress (#160, CP-beslut 2026-09-28
 * i #161).
 *
 * ══ ⛔ VARFÖR EN VITLISTA OCH INTE EN ROLL PÅ users (#160) ═══════════════
 *
 * "Vem får logga in" är en fråga som måste besvaras INNAN någon har ett
 * `users`-dokument: raden kontrolleras vid `skapaGrupp`, av samma serversida
 * som `memberships`, och en klient som ännu inte finns i `users` kan ändå
 * behöva veta att den är avvisad. En vitlista är därför sin egen samling, inte
 * ett fält på en rad som förutsätter att raden redan finns.
 *
 * ⛔ DOKUMENTETS ID ÄR E-POSTEN, GEMENER, AV SAMMA SKÄL SOM ÖVERALLT ANNARS I
 * DEN HÄR FILEN: `CP@Staiger.se` och `cp@staiger.se` är samma brevlåda och två
 * strängar. Ett id som ID:T ger unikheten som en egenskap hos nyckeln
 * (arbetsreglernas punkt 2), inte som en kontroll `skapaGrupp` måste komma
 * ihåg att göra rätt varje gång.
 *
 * ⛔ BARA SERVERSIDAN LÄSER DEN, ALDRIG KLIENTEN. Läser klienten vitlistan kan
 * vem som helst se varje adress som någonsin bjudits in att skapa en grupp,
 * alltså en lista över precis vem det är värt att gissa lösenord för. Samma
 * `allow read, write: if false` som `memberships`, se `regelfragment()`.
 */
export const VITLISTEFALT = ["epost", "tillagdAv", "tid"];

/**
 * Bygger en vitlisterad, eller kastar med skälet. Flödet hör till #161/#162.
 *
 * @param {Record<string, any>} d
 * @returns {Vitlisterad}
 */
export function byggVitlisterad(d) {
  const rad = somObjekt(d);
  const epost = rensa(rad.epost).toLowerCase();
  if (!epost) throw new Error("vitlista: epost krävs. Dokumentets id ÄR e-postadressen, gemener.");
  avvisaOkanda("vitlista", rad, VITLISTEFALT, epost);

  const tid = rensa(rad.tid) || new Date().toISOString();

  return Object.freeze({
    epost,
    tillagdAv: byggSkapare(somObjekt(rad.tillagdAv)),
    tid,
  });
}
