/**
 * Gäster: det som vyn, reglerna och servern delar om en person som bjudits in utan konto (0.131.0, cllp/lifehub.app#389, skiva 1; 0.132.0, skiva 2: hela gruppen).
 *
 * ══ ⛔ EN GÄST ÄR EN INBJUDAN, INTE ETT KONTO OCH INTE ETT MEDLEMSKAP (CP 2026-10-20) ═══════════════════════════════════════
 *
 * CP 2026-10-20: "Kör på alla 3, men sätt max 5 gäster." Beslutet var väg B i designförslaget (lifehub.app#389): appen får en egen gästväg vid sidan
 * av Identity. En gäst har ingen Auth-användare, ingen katalogpost, ingen Firebase-token och ingen rad i `memberships`. Det sista är det viktiga:
 * mätt i designförslaget (lifehub.app 7ffc669) provas ett aktivt medlemskap på 55 ställen i appens regler och 25 i ramverkets fragment, och 32 + 15 `status`-prov
 * på `aktiv` finns i functions och src. Hade en gäst varit en aktiv rad med `typ: "gast"` hade varje sådant prov släppt in hen, och varje
 * missat ställe hade varit ett hål (beslut 7 i epiken, skydd per funktion, hade blivit fail-open). Se `docs/beslut/0011`.
 *
 * Gästen når därför bara servern (`POST /api/gast`) och aldrig Firestore. Filen här är det rena: konstanter, former, texter och
 * `gastId`. Nyckeln, sessionen, platserna och tjänsten ligger i `src/node/gast.js` (`node:crypto` ska aldrig bundlas till en webbläsare).
 *
 * ══ ⛔ GÄSTENS IDENTITET ÄR HÄRLEDD, INTE LAGRAD (regel 2) ══════════════════════════════════════════════════════════════
 *
 * `gastId` är `g_` plus de 40 första tecknen av SHA-256 av den normaliserade adressen. En person med flera inbjudningar är en gäst. Rösten (appens
 * dokument) bär `gastId` som id i samma samling som medlemmarnas, och prefixet `g_` kan inte krocka med ett Firebase-uid (28 tecken, aldrig ett
 * understreck på andra plats). Att härleda det kräver en hash som fungerar i webbläsaren också (medlemmens vy ska kunna koppla en röst till en
 * inbjudan), så SHA-256 är skriven här i ren JS och provad mot `node:crypto` i `gast.test.js`. Hashen skyddar ingen hemlighet: adressen ser
 * medlemmarna ändå.
 */

import { BIBLIOTEKTYPER } from "./bibliotek.js";
import { SVARSVAL } from "./handelsemodell.js";
import { epostFel } from "./mejl.js";
import { reservnamnPa } from "./personnamn.js";
import { SPRAK } from "./sprak.js";

/**
 * Så många gäster en grupp får när hubben inte valt något (CP 2026-10-20: "max 5 gäster"). Förvalet för `createGastService({ platser })`.
 *
 * ⛔ TAKET ÄR HUBBENS INSTÄLLNING SEDAN 0.299.0 (lifehub.app#1067 skiva 7). CP 2026-12-02, beslut 1: "taket blir en inställning per hubb", 30 för
 * studieförbundet, med priset i licensen och inte per gäst. En cirkel har ofta fler än fem deltagare utan konto, och den sjätte fick "Gruppen har 5 gäster och
 * det är taket". Andra hubbar har kvar fem. Vyn läser taket ur tjänstens `platser.totalt` och aldrig ur den här konstanten.
 */
export const GAST_PLATSER_GRATIS = 5;

/**
 * Det högsta tak en hubb kan välja. Varje plats är ett fast dokument (`gastplatsId`), och en inbjudan läser alla platser i gruppen innan den tar en, så taket är
 * också antalet läsningar per inbjudan. 100 räcker för en kör eller en kurs, och ett större tal är ett tecken på att gästerna borde vara medlemmar.
 */
export const GAST_PLATSER_MAX = 100;

/**
 * Prövar en hubbs tak och ger platsnumren 1 till taket. Kastar för allt som inte är ett heltal från 1 till `GAST_PLATSER_MAX`, så att en felstavad inställning
 * stoppar uppstarten i stället för att ge noll platser eller oändligt många.
 * @param {unknown} antal
 * @returns {readonly number[]}
 */
export function gastplatsnummer(antal) {
  if (!Number.isInteger(antal) || /** @type {number} */ (antal) < 1 || /** @type {number} */ (antal) > GAST_PLATSER_MAX) {
    throw new Error(`gastplatsnummer: taket är ett heltal från 1 till ${GAST_PLATSER_MAX}, inte ${JSON.stringify(antal)}.`);
  }
  return Object.freeze(Array.from({ length: /** @type {number} */ (antal) }, (_, i) => i + 1));
}

/**
 * Vad en inbjudan gäller: `sak` (en sak, och vad gästen får göra med den är `funktion`) eller `grupp` (hela gruppen, 0.132.0). Slaget ingår i inbjudans id via `gastomfangsnyckel`, så att samma adress till
 * en sak och till hela gruppen är två rader men en person (och en plats).
 */
export const GASTSLAG = /** @type {const} */ (["sak", "grupp", "projekt"]);

/**
 * (0.215.0, cllp/lifehub.app#760 skiva 1) Slagen som är en gäst I GRUPPEN och inte för en sak: `grupp` (hela gruppen) och `projekt` (ett projekt i gruppen). En sådan inbjudan tar en plats, förvaltas av en ägare
 * eller admin, har en inloggning med flikar (`gastGruppApi`) och prövas per funktion i varje anrop. ⛔ EN LISTA OCH INGEN KOPIA: tjänsten frågar `arGruppslag`, aldrig `slag === "grupp"`, där det gäller båda.
 * Där bara hela gruppen menas (chatten, `levandeGaster`, hubbens lista) står `"grupp"` kvar med ett skäl bredvid.
 */
export const GASTGRUPPSLAG = /** @type {const} */ (["grupp", "projekt"]);

/** Är omfånget en gäst i gruppen (hela gruppen eller ett projekt i den)? Se `GASTGRUPPSLAG`. @param {unknown} omfang @returns {boolean} */
export function arGruppslag(omfang) {
  const o = /** @type {{ slag?: unknown } | null} */ (omfang);
  return Boolean(o) && typeof o === "object" && /** @type {readonly unknown[]} */ (GASTGRUPPSLAG).includes(o?.slag);
}

/**
 * (0.215.0, cllp/lifehub.app#760 skiva 1) Ett projekts tagg i ett gästomfång: gemener a-z, siffror och bindestreck, börjar och slutar med en bokstav eller siffra, högst 24 tecken.
 *
 * ⛔ SAMMA FORM SOM APPENS PROJEKTTAGG (lifehub.app `PROJEKT_TAGGFORM` i `functions/projektmodell.js`), och en delmängd av `PLATSIDFORM`: taggen är också id:t på projektets plats i biblioteket (`plats~<grupp>~<tagg>`).
 * Ett prov jämför de två formerna åt båda håll (`gast-projekt.test.js`), så att en tagg som appen godtar aldrig nekas här, och tvärtom.
 */
export const PROJEKTTAGGFORM = /^[a-z0-9]([a-z0-9-]{0,22}[a-z0-9])?$/;

/**
 * (0.215.0, cllp/lifehub.app#760) Vad en gäst i ett projekt får: samma funktioner som en gäst i gruppen, men allt avgränsat till projektet (projektets egen chatt, kalendern, biblioteket och ärendena med projektets tagg).
 *
 * ⛔ CHATTEN ÄR PROJEKTETS EGEN OCH ALDRIG GRUPPENS (skiva 2, CP "kör chatt"): `<grupp>|projekt|<tagg>` (`samtalsnyckel`). Gruppens chatt är hela gruppens, och en projektgäst som läste den hade sett allt som inte rör projektet.
 *   I skiva 1 fanns ingen chatt alls för en projektgäst; skiva 2 lade till projektets egen, i samma version.
 * ⛔ EN DELMÄNGD AV `GASTGRUPPFUNKTIONER`, provat: en funktion som bara projektet hade hade varit en ny flik utan vy.
 */
export const GASTPROJEKTFUNKTIONER = /** @type {const} */ (["chatt", "kalender", "bibliotek", "arenden"]);

/**
 * (0.215.0) Fälten i ett projekts kort som en projektgäst ser (`hamta().grupp.projekt`): taggen, läget och kortets texter. Läget och texternas rubriker är `{ sv, en }`: projektets modell och dess ord är appens,
 * och ramverket visar bara det appen gett. ⛔ EN ÖPPEN LISTA: allt annat på projektet (repot, mappen, kalenderns id, vem som skrev) lämnar aldrig servern.
 */
export const GASTPROJEKTKORTFALT = /** @type {const} */ (["tagg", "status", "texter"]);

/**
 * Vad en gäst får göra med en SAK. `rosta` (skiva 1): rösta på ett datum. `delta` (0.146.0, cllp/ops-framework#445, skiva 1): svara på om hen kommer till en händelse som har ett datum,
 * och se händelsens rubrik, tid och plats, inget annat. Skyddet gäller per funktion, inte per post (epikens beslut 7): ett omfång ger EN funktion, och en `delta`-gäst ger aldrig `rosta` eller något i gruppen.
 *
 * ⛔ EN NY FUNKTION ÄR EN RAD HÄR OCH EN SVARSMETOD I TJÄNSTEN, INTE EN NY SAMLING (regel 13, epiken: "i stället för nya samlingar per yta"). Inbjudans id innehåller funktionen (`gastomfangsnyckel`),
 * så samma adress till samma händelse med `rosta` och med `delta` är två rader men en person och en plats.
 */
export const GASTFUNKTIONER = /** @type {const} */ (["rosta", "delta"]);

/**
 * Svaren en gäst ger på `delta`. Samma tre som medlemmen (`SVARSVAL`), inte en egen lista (regel 2).
 *
 * ⛔ FRAM TILL LIFEHUB.APP#713 VAR DET `SVARSVAL` PLUS `kanske`. Medlemmen hade då bara två svar, och `kanske` räknades
 * inte i någon sammanställning. Nu är listan en, och `sammanstallSvar` räknar alla tre. Svaret på en delta-inbjudan
 * lagras fortfarande på inbjudan (`deltasvar`) och aldrig bland medlemmarnas svarsrader.
 */
export const GASTDELTASVAR = SVARSVAL;

/**
 * Fälten en `delta`-gäst ser av händelsen, och inget annat (`hamta`): rubriken, tiden och platsen. Ingen beskrivning, inga filer, inga kommentarer, ingen grupp, inga andra gäster eller svar.
 * `titel` och `plats` ger appen (`delta.handelseSida`), tiden är ramverkets egen (`HANDELSEKONTRAKT`).
 */
export const GASTDELTAHANDELSEFALT = /** @type {const} */ (["titel", "plats", "datum", "slutDatum", "tid", "slutTid", "heldag"]);

/**
 * Åtgärderna en `delta`-gäst anropar på servern (`POST /api/gast`), förutom `los`, `hamta`, `namn`, `nylank` och `raderaMig` som varje gäst har. Samma tanke som `GASTGRUPPATGARDER`: namnet står här och
 * ingen annanstans, och appens vitlista läser samma lista. En `delta`-gäst har bara den här, och en gruppåtgärd från en `delta`-session är ett nej.
 */
export const GASTDELTAATGARDER = /** @type {const} */ (["deltaSvara"]);

/**
 * Vad en gäst med omfånget `grupp` får göra: se och skriva i chatten, kalendern (och svara och rösta där), biblioteket och de ärenden som delegerats till hen. En gruppinbjudan ger alla fyra. Att välja en delmängd per
 * gäst byggs inte (CP 2026-10-20, designen: en andra konstant, grenar i `session()` och en omfångsnyckel som då måste bära valet).
 *
 * ⛔ `arenden` GER INTE GRUPPENS ÄRENDEN (skiva 3, CP 2026-10-20). Funktionen ger de ärenden där gästen är ansvarig (`gastDelegerad`) och inga andra: ärendelistan kan bära sådant som inte rör gästen (buggar, ekonomi),
 * så urvalet görs av servern på gästens `gastId` och aldrig av vyn. Den finns bara när appen gett `grupp.arenden`.
 */
export const GASTGRUPPFUNKTIONER = /** @type {const} */ (["chatt", "kalender", "bibliotek", "arenden"]);

/** Tak per svar (hela listan eller en sida), så att en lista som kapats aldrig ser ut som hela listan (`avkortad`). */
export const GASTCHATT_SIDA = 50;
/** Flest händelser i gästens kalender. Samma tak som kalenderflödet (5 000). */
export const GASTKALENDER_MAX = 5000;
/** Flest ärenden i gästens lista (skiva 3): de som delegerats till gästen, inte gruppens. Öppna först, nyast först; finns fler säger svaret `avkortad`. */
export const GASTARENDE_MAX = 100;
/** Flest av gästens EGNA ärenden servern läser (frågan är på gästens `gastId`, inte på hela gruppen), innan de sorteras och `GASTARENDE_MAX` visas. Nås det säger svaret `avkortad`: en kapad lista ser aldrig ut som hela. */
export const GASTARENDE_SKANNA_MAX = 2000;
/** Flest kommentarer per ärende hos gästen (de senaste). Finns fler bär ärendet `fler`. */
export const GASTARENDEKOMMENTARER_MAX = 100;
/** Flest biblioteksposter i gästens lista. */
export const GASTBIBLIOTEK_MAX = 1000;

/**
 * Ser en gäst i gruppen `groupId` posten (0.191.0, cllp/lifehub.app#663)? Gruppens EGEN plats (`groupId` är exakt gruppen, aldrig `handelse~...`, `arende~...`, `plats~...` eller `mitt~...`)
 * och en av bibliotekets typer. ⛔ EN SANNING FÖR LISTAN OCH KORTET (regel 2): gästens bibliotek (`createGastService().bibliotek`) och kortet för en post i gästens chatt prövar båda
 * den här, så att kortet aldrig visar en post som listan inte visar. Synlighet per post finns inte, med flit (regel 13).
 *
 * @param {unknown} post
 * @param {string} groupId
 * @returns {boolean}
 */
export function gastSerBibliotekspost(post, groupId) {
  const p = /** @type {any} */ (post);
  return Boolean(p) && typeof p === "object" && typeof groupId === "string" && groupId !== "" && p.groupId === groupId && /** @type {readonly unknown[]} */ (BIBLIOTEKTYPER).includes(p.typ);
}
/** Högsta antalet anrop per inbjudan och minut (gruppens funktioner). Därefter `for-manga`, som appen svarar 429 på. */
export const GASTANROP_PER_MINUT = 60;
/** Högsta antalet filer (signerade adresser) per inbjudan och dygn. Trafiken ut ur lagringen är den enda kostnad en gäst kan driva upp själv. */
export const GASTFIL_PER_DYGN = 50;

/** Hur länge länken i ett brev går att lösa in, i dagar räknat från senaste utskicket. Gäller bara länken, inte åtkomsten: en gäst som redan loggat in har en session. */
export const GASTLANKDAGAR = 30;

/** Hur länge en session lever efter sitt senaste anrop, i dagar. */
export const GASTSESSIONSDAGAR = 90;

/** Högsta antalet felaktiga försök att lösa in en inbjudan per fönster. Därefter svarar den `for-manga` även på rätt adress (som delningens `FELKOD_MAX`). */
export const GASTFEL_MAX = 5;

/** Fönstret för `GASTFEL_MAX`, i millisekunder. */
export const GASTFEL_FONSTER_MS = 15 * 60 * 1000;

/** Högsta antalet misslyckade försök att lösa in en inbjudan per IP och fönster, över alla inbjudningar. */
export const GASTIP_MAX = 30;

/** Fönstret för `GASTIP_MAX`, i millisekunder. */
export const GASTIP_FONSTER_MS = 15 * 60 * 1000;

/** Högsta antalet "skicka ny länk" per IP och fönster. */
export const GASTNYLANKIP_MAX = 10;

/** Fönstret för `GASTNYLANKIP_MAX`, i millisekunder. */
export const GASTNYLANKIP_FONSTER_MS = 60 * 60 * 1000;

/** Högsta antalet brev med nya länkar till samma adress och dygn (CP-förslaget i #389: tre). */
export const GASTNYLANK_BREV_PER_DYGN = 3;

/**
 * Högsta antalet länkar (en per aktiv inbjudan) som ett enda brev med nya länkar bär.
 *
 * ⛔ (0.215.0, lifehub.app#760 skiva 3) TAKET STÅR KVAR, OCH BREVET SÄGER "OCH N TILL" (`Gastbrev.fler`). Varje länk i brevet är en nyckel, och ett brev kan vidarebefordras: taket begränsar vad ett vidarebefordrat
 * brev öppnar. En gäst med fler inbjudningar får veta att de finns och hur de nås (varje inbjudans eget brev från den som bjöd in, Skicka igen), i stället för att alla nycklar samlas i ett brev. Att höja taket hade
 * gett ett längre brev och fler nycklar i samma vidarebefordran för det fåtal som har fler än fem.
 */
export const GASTNYLANK_MAX_LANKAR = 5;

/**
 * (0.215.0, lifehub.app#760 skiva 3) Hur länge en länk ur brevet "Mina inbjudningar" (`nyLank({ epost })`) gäller, i millisekunder: ett dygn, och bara en gång.
 *
 * ⛔ MÄTT FÖRE ÄNDRINGEN: länken i det insamlade brevet gällde 30 dagar (`GASTLANKDAGAR`) och gick att lösa in hur många gånger som helst, också två dygn senare. Brevet bär upp till fem nycklar på en gång och skickas till
 * en adress som vem som helst kan skriva in, så den som får brevet vidarebefordrat hade fått varje inbjudan i en månad. Nu förbrukas länken när den löses in (`los`), och den som behöver den igen ber om en ny.
 */
export const GASTNYLANK_GILTIG_MS = 24 * 60 * 60 * 1000;

/**
 * (0.215.0, lifehub.app#760 skiva 3) Den kortaste tid `nyLank` tar, i millisekunder, oavsett om adressen har en inbjudan.
 *
 * ⛔ MÄTT FÖRE ÄNDRINGEN: svaret var detsamma, men tiden sa skillnaden. Med ett utskick som tar 80 ms tog en träff 81 ms och en miss 0,1 ms, så vem som helst kunde mäta fram vilka adresser som är gäster. Nu svarar båda
 * tidigast efter golvet. Ett utskick som tar längre än golvet syns fortfarande: golvet är satt med marginal mot appens utskick, som lägger brevet i en kö.
 */
export const GASTNYLANK_GOLV_MS = 1200;

/** Längsta namn en gäst eller den som bjuder får ge, i tecken. */
export const MAX_GASTNAMN = 80;

/** En nyckel (och en sessionsnyckel) är 32 slumpbyte i base64url utan utfyllnad: 43 tecken. Bara hashen lagras. */
export const GASTNYCKELFORM = /^[A-Za-z0-9_-]{43}$/;

/** Dokument-id:t för en inbjudan: SHA-256 i hex. */
export const GASTINBJUDNINGSIDFORM = /^[0-9a-f]{64}$/;

/** Gästens identitet: `g_` och 40 hextecken. */
export const GASTIDFORM = /^g_[0-9a-f]{40}$/;

/**
 * Är det här en gästs identitet (`av` på ett chattmeddelande)? Det ENDA sättet att se att ett meddelande skrevs av en gäst: ingen andra fält bär det, så ingen kan glida isär från `av`.
 * Ett Firebase-uid kan inte ha den formen (28 tecken, utan understreck).
 * @param {unknown} av
 * @returns {boolean}
 */
export function arGastId(av) {
  return typeof av === "string" && GASTIDFORM.test(av);
}

/** Namnet på en gäst som skrivit utan att ha något namn. Märket Gäst står vid varje gästs meddelande ändå. */
export const GASTNAMNLOS = "Gäst";

/**
 * ══ (SKIVA 3) ETT ÄRENDE KAN HA EN GÄST SOM ANSVARIG ══════════════════════════════════════════════════════════════════════
 *
 * Appens ärende bär sin mottagare i fältet `mottagare` (`{ slag: "person", uid }`, se `byggMottagare`). En gäst är ett slag till: `{ slag: "gast", gastId, namn }`. `gastId` är gästens identitet
 * (`gastId(epost)`), den ENDA nyckeln servern urskiljer gästens ärenden på; `namn` är ett visningsnamn som medlemmarna ritar, för att en medlem inte kan läsa gästens inbjudan.
 *
 * ⛔ FORMEN HAR ETT HEM (regel 2). Appens utdelning (`byggArendemottagare` i `samtal.js`), serverns urval av gästens ärenden (`gastDelegerad`) och medlemmarnas rad (`tolkaGastMottagare`) läser samma tre
 * funktioner. Servern litar aldrig på en separat lista över "gästens ärenden": urvalet är radens egen `mottagare` mot sessionens `gastId`, varje gång.
 *
 * ⛔ "ÅTERKALLAD" LAGRAS INTE PÅ ÄRENDET. Det härleds ur inbjudan varje gång (`tolkaGastMottagare` med listan ur tjänstens `levandeGaster`): ett märke på raden hade glidit isär från inbjudan, och en ny inbjudan
 * till samma adress hade lämnat märket kvar. Delegeringen står kvar när inbjudan dras tillbaka, och medlemmarna ser då "Gäst (inbjudan återkallad)".
 */

/**
 * Bygger en gäst som ansvarig för ett ärende, eller kastar med skälet. Med `levande` (tjänstens `levandeGaster().gaster`) prövas också att gästen har en levande gruppinbjudan: det är appens utdelning som
 * ska ge det beskedet innan raden skrivs.
 *
 * @param {unknown} m
 * @param {ReadonlyArray<{ gastId: string }>} [levande]
 * @returns {Readonly<{ slag: "gast", gastId: string, namn: string }>}
 */
export function byggGastMottagare(m, levande) {
  const rad = /** @type {Record<string, unknown>} */ (m && typeof m === "object" ? m : {});
  if (rad.slag !== "gast") throw new Error(`byggGastMottagare: slaget är "gast", fick ${JSON.stringify(rad.slag)}.`);
  const okanda = Object.keys(rad).filter((k) => k !== "slag" && k !== "gastId" && k !== "namn");
  if (okanda.length) throw new Error(`byggGastMottagare: okända fält ${okanda.join(", ")}. Formen är { slag: "gast", gastId, namn }. En adress eller ett uid har ingen plats på ärendet.`);
  if (!arGastId(rad.gastId)) throw new Error("byggGastMottagare: gastId krävs, gästens identitet (g_ och 40 tecken) ur tjänstens levandeGaster.");
  const namn = typeof rad.namn === "string" ? rad.namn.trim() : "";
  if (namn.length > MAX_GASTNAMN) throw new Error(`byggGastMottagare: namnet får vara högst ${MAX_GASTNAMN} tecken.`);
  if (levande && !levande.some((g) => g && g.gastId === rad.gastId)) throw new Error(`byggGastMottagare: "${rad.gastId}" har ingen levande gruppinbjudan. Ett ärende delegeras bara till en gäst som är inbjuden.`);
  return Object.freeze({ slag: "gast", gastId: /** @type {string} */ (rad.gastId), namn: namn || GASTNAMNLOS });
}

/**
 * Är ärendets mottagare den här gästen? Den ENDA definitionen av vilka ärenden en gäst ser och får röra (regel 2): servern prövar den på varje rad, i `arenden` såväl som i `kommenteraArende` och
 * `markeraArendeKlart`. En rad utan mottagare, med en person, gruppen eller en annan gäst som mottagare är `false`.
 *
 * @param {unknown} mottagare Radens `mottagare`.
 * @param {string} gId Sessionens `gastId`.
 * @returns {boolean}
 */
export function gastDelegerad(mottagare, gId) {
  const m = /** @type {Record<string, unknown> | null} */ (mottagare);
  return arGastId(gId) && m !== null && typeof m === "object" && m.slag === "gast" && m.gastId === gId;
}

/**
 * Medlemmarnas läsning av en gäst som ansvarig: namnet, och om inbjudan lever. `null` när mottagaren inte är en gäst.
 *
 * `levande` är tjänstens `levandeGaster().gaster`. ⛔ TRE UTFALL OCH INTE TVÅ: `aterkallad: false` (gästen finns i listan), `true` (listan finns och gästen saknas i den), och `null` när `levande` inte gavs. "Vet inte"
 * är inte "inte återkallad", och vyn visar då bara Gäst. Namnet är inbjudans när gästen lever (det kan ha ändrats), annars det som stod på ärendet, annars "Gäst".
 *
 * @param {unknown} mottagare
 * @param {ReadonlyArray<{ gastId: string, namn?: string }>} [levande]
 * @returns {{ gastId: string, namn: string, aterkallad: boolean | null } | null}
 */
export function tolkaGastMottagare(mottagare, levande) {
  const m = /** @type {Record<string, unknown> | null} */ (mottagare);
  if (!m || typeof m !== "object" || m.slag !== "gast" || !arGastId(m.gastId)) return null;
  const traff = levande ? levande.find((g) => g && g.gastId === m.gastId) : undefined;
  const lagrat = typeof m.namn === "string" ? m.namn.trim() : "";
  const levandeNamn = typeof traff?.namn === "string" ? traff.namn.trim() : "";
  return { gastId: /** @type {string} */ (m.gastId), namn: levandeNamn || lagrat || GASTNAMNLOS, aterkallad: levande ? !traff : null };
}

/** Högsta antal tecken i ett meddelande en gäst skriver i chatten (0.132.0, CP 2026-10-20: "Gästen får skriva"). Lägre än en medlems tak (`MAX_MEDDELANDE`): en gäst skriver inget långt. */
export const GASTSKRIV_MAX_TECKEN = 1000;
/** Högsta antal meddelanden en gäst skriver per inbjudan och minut. Räknas i `gastraknare`, som övriga gästräknare, och är strängare än läsningen (`GASTANROP_PER_MINUT`). */
export const GASTSKRIV_PER_MINUT = 10;
/**
 * (0.254.0, lifehub.app#928 del 2) Högsta antal filer en projektgäst med `redigera` laddar upp per inbjudan och dygn. ⛔ EN EGEN RÄKNARE OCH INTE SKRIVTAKTEN: en uppladdning kostar lagring som ligger kvar,
 * medan ett meddelande är några hundra byte. Tio i minuten hade varit fjortontusen filer om dygnet från en länk som läckt. Tjugo räcker för det CP beskrev (ritningar och foton i ett projekt), och mer är ett samtal
 * med gruppen, inte en spärr att ta bort. Räknas i `gastraknare` som de andra (`gastuppladdning|<inbjudan>`), reserveras när uppladdningen börjar och ges tillbaka om appen säger nej.
 */
export const GASTUPPLADDNING_PER_DYGN = 20;

/**
 * Sökvägen nya gästlänkar använder (CP 2026-11-06: `/guest`). Appen ritar sidan där före sin inloggningsgrind.
 * `gastLank` läser den här och ingen annan sträng (regel 2).
 */
export const GASTSOKVAG = "/guest";

/**
 * Den tidigare sökvägen. Samma sida, så att en länk som redan skickats fortfarande öppnar.
 * Ingen egen tokenhantering: fragmentet läses likadant, och nyckeln ligger inte i sökvägen.
 */
export const GASTSOKVAG_TIDIGARE = "/gast";

/**
 * Är sökvägen gästens sida, den nya eller den tidigare, med eller utan avslutande snedstreck?
 * `/api/gast`, `/guest/x` och `/guestbook` är inte sidan.
 * @param {unknown} pathname
 * @returns {boolean}
 */
export function arGastsidansAdress(pathname) {
  if (typeof pathname !== "string" || pathname === "") return false;
  const p = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return p === GASTSOKVAG || p === GASTSOKVAG_TIDIGARE;
}

/**
 * Fälten i en inbjudningspost. `id` är hashen av (grupp, adress, omfång) och är dokumentets id, inte ett fält.
 * `nyckelHash` är SHA-256 av nyckeln i brevet: nyckeln själv lagras aldrig.
 */
export const GASTFALT = /** @type {const} */ ([
  "groupId",
  // (0.197.0) EN av `epost` och `telefon`: raden bär den kontakt inbjudan gäller, aldrig båda.
  "epost",
  "telefon",
  "namn",
  "omfang",
  "skapadAv",
  "skapad",
  "skickad",
  "antalSkickade",
  "lankGiltigTill",
  "nyckelHash",
  "forstInloggad",
  "aterkallad",
  "felAntal",
  "felFonster",
  // (0.203.0, lifehub.app#691) Får gästen ladda ned filer ur gruppens bibliotek? BARA på en inbjudan till hela gruppen (`omfang.slag === "grupp"`), och då `true` eller `false`
  // (förval `false`). En sak har inget bibliotek att ladda ned ur och bär aldrig fältet. Sedan 0.204.0 är värdet hela regeln, och en rad utan fältet räknas som `false`.
  "laddaNed",
  // (0.254.0, lifehub.app#928 del 2) Får gästen ladda upp och ändra på projektets plats och skapa ärenden i projektet? BARA på en inbjudan till ett projekt (`omfang.slag === "projekt"`), och då
  // `true` eller `false` (förval `false`). En gäst i hela gruppen och en sak bär aldrig fältet: gruppens bibliotek är gruppens, och en sak har inget bibliotek. En rad utan fältet räknas som `false`.
  "redigera",
]);

/**
 * (0.146.0) Fälten som BARA en `delta`-inbjudan har, utöver `GASTFALT`. De skrivs av servern och aldrig av en klient (`gastregelfragment`: ingen skriver).
 *   - `deltasvar`: gästens svar (`GASTDELTASVAR`) eller `null` så länge hen inte svarat. Ett fält på inbjudan och ingen rad i händelsens svarssamling: det är dit en `delta`-gäst hör, och raderingen av gästen tar svaret med sig.
 *   - `sekvens`: ICS-egenskapen SEQUENCE för det senast skickade brevet, 0 vid första utskicket. Stiger med ett när händelsens tid eller plats ändrats sedan dess (`nastaSekvens`).
 *   - `andringsnyckel`: tiden och platsen som de var när brevet senast skickades (`andringsnyckel`), det som `sekvens` jämförs mot. Härledd ur händelsen, lagrad bara för att jämföra.
 */
export const GASTDELTARADFALT = /** @type {const} */ (["deltasvar", "sekvens", "andringsnyckel"]);

/**
 * (0.146.0) Det en `delta`-inbjudan har i medlemmens lista (`lista`) utöver `GASTLISTFALT` (en gäst på händelsen) respektive `GASTPERSONINBJUDANFALT` (en inbjudan under en person): gästens svar. Bara på en
 * `delta`-rad, så att en omröstnings- eller gruppinbjudan har exakt de fält den hade före 0.146.0 (en gruppinbjudan har sedan 0.203.0 också `GASTGRUPPLISTFALT`). `sekvens` och `andringsnyckel` är serverns bokföring och visas inte.
 */
export const GASTDELTALISTFALT = /** @type {const} */ (["deltasvar"]);

/**
 * Fälten på en gäst i medlemmens lista (`lista`). Inte `nyckelHash` och inte felräknarna: en lista som bär dem är ett svar som kan läcka mer än den visar.
 * `id` är med (för Skicka igen och Dra tillbaka), liksom `status`, som härleds (`gastStatus`) och inte lagras.
 */
export const GASTLISTFALT = /** @type {const} */ ([
  "id",
  "gastId",
  // (0.197.0) Den ena är kontakten och den andra `null`: tomt är ett svar (regel 5), och vyn ritar den som finns.
  "epost",
  "telefon",
  "namn",
  "omfang",
  "skapadAv",
  "skapad",
  "skickad",
  "antalSkickade",
  "forstInloggad",
  "aterkallad",
  "status",
]);

/**
 * Fälten i det svar en gäst får, och inget annat lämnar servern (`hamta`): inte gruppen, medlemmarna, andra gäster, adresser, chatten eller något av
 * appens fält som appen inte uttryckligen listat i `sak.falt`. En öppen lista, som `HANDELSESVARSFALT`: allt som skickas ut är något som kan läcka.
 * `grupp` (0.132.0) är gruppens namn och vilka funktioner gästen har, för en gruppinbjudan. `delta` (0.146.0) är händelsen (`GASTDELTAHANDELSEFALT`) och gästens eget svar (`mitt`), för en `delta`-inbjudan.
 * `gruppnamn` (0.215.0, lifehub.app#760 skiva 3) är namnet på gruppen, bara för en gäst i hela gruppen: gästsidans växlare samlar inbjudningarna under det. ⛔ ALDRIG FÖR ETT PROJEKT, EN OMRÖSTNING ELLER EN
 * HÄNDELSE: de gästerna ser ingenting om gruppen (provat i `gast-delta.test.js` och `gast-projekt.test.js`). Växlaren samlar ett projekt under projektets namn och de andra under Händelser.
 */
export const GASTSVARSFALT = /** @type {const} */ (["ok", "namn", "funktion", "sak", "grupp", "delta", "gruppnamn"]);

/**
 * (0.132.0) Fälten i gruppens svar, per åtgärd. ⛔ ÖPPNA LISTOR, EN PER ÅTGÄRD: allt som skickas ut till en gäst bygges fält för fält ur de här, aldrig genom att ett helt
 * dokument sprids ut. En medlems adress, uid eller namn har ingen plats i någon av dem utom där det står: chattens avsändarnamn är ett namn och aldrig en adress eller ett uid.
 */
export const GASTGRUPPSVARSFALT = /** @type {const} */ ({
  /**
   * `hamta` för en gruppinbjudan: gruppens namn och funktionerna, (0.190.0) om gästen får ladda ned (`nedladdning`) och (0.192.0) gruppens befintliga beskrivning, tom när den saknas.
   * (0.215.0) För en projektgäst är `namn` projektets namn, `beskrivning` tom och `projekt` kortet (`GASTPROJEKTKORTFALT`). En gruppgäst har inget `projekt`.
   * (0.254.0, lifehub.app#928 del 2) `redigera` bara för en projektgäst: gästen får ladda upp, byta namn på och ta bort filer och anteckningar på projektets plats och skapa ärenden i projektet.
   * En gruppgäst har inget `redigera`, som hen inte har något `projekt`.
   */
  hamta: ["namn", "funktioner", "nedladdning", "kommentera", "beskrivning", "projekt", "redigera"],
  /** Svaret på `chatt`. `fler`: det finns äldre meddelanden. `ingetNytt`: en ping där inget är nyare än `nyast`. `rot` (0.191.0): rotmeddelandet när gästen läser en tråd (`trad`), `null` när roten inte finns. */
  chatt: ["ok", "meddelanden", "fler", "ingetNytt", "rot"],
  /** Svaret på `skrivChatt`: meddelandet som det nu står i chatten, i samma form som en rad i `chatt`. */
  skrivChatt: ["ok", "meddelande"],
  /**
   * Svaret på `kalender`. (0.257.0, cllp/lifehub.app#890) `typer`: händelsetyperna som någon av `handelser` har (`GASTHANDELSETYPFALT`), tom när appen inte gett `grupp.handelsetyper`.
   * Bara typerna i bruk: gruppens hela katalog är gruppens inställning och inget gästen behöver för att läsa sin kalender.
   */
  kalender: ["ok", "handelser", "kalendrar", "typer", "avkortad", "ejVisade"],
  /** Svaret på `handelse`. */
  handelse: ["ok", "handelse", "svar", "omrostning"],
  /** Svaret på `bibliotek`. */
  bibliotek: ["ok", "poster", "avkortad"],
  /** (Skiva 3) Svaret på `arenden`: bara ärenden delegerade till gästen. `avkortad`: gästen har fler än listan visar. */
  arenden: ["ok", "poster", "avkortad"],
  /** (Skiva 3) Svaret på `kommenteraArende`: kommentaren som den nu står, i samma form som en rad i ett ärendes `kommentarer`. */
  kommenteraArende: ["ok", "kommentar"],
  /** (Skiva 3) Svaret på `markeraArendeKlart`. Vyn hämtar om ärendena, så svaret bär bara att det gick. */
  markeraArendeKlart: ["ok"],
  /** Svaret på `fil`. */
  fil: ["ok", "url", "namn", "mime"],
  /** (0.207.0, cllp/lifehub.app#696) Svaret på `anteckningsbilder`: bilderna i en anteckning som signerade adresser, `{ [namn]: url }`, tomt när ingen finns. Listan (`bibliotek`) bär dem aldrig. */
  anteckningsbilder: ["ok", "bilder"],
  /** (0.191.0) Svaret på `kommenteraPost`: kommentaren som den nu står, roten i chatten eller ett svar i dess tråd (`rot` säger vilket). */
  kommenteraPost: ["ok", "meddelande", "rot"],
  /**
   * (0.198.0, cllp/ops-framework#536, förslag B) Svaret på `oversikt`: det gästens översikt behöver i ett anrop. Varje område är byggt ur sin lista i `GASTOVERSIKTFALT`, och bara ur det
   * gästen redan ser i `chatt`, `kalender` och `bibliotek` (samma filter).
   */
  oversikt: ["ok", "chatt", "kalender", "bibliotek"],
  /**
   * (0.254.0, lifehub.app#928 del 2) Svaret på `laddaUpp`, steg ett av två: `id` är appens reservation, `url` en signerad PUT-adress och `huvuden` exakt de huvuden appen kräver i PUT:en. Gästen lägger filen dit och
   * anropar sedan `laddaUppKlar({ id })`. Bara en projektgäst med `redigera`.
   */
  laddaUpp: ["ok", "id", "url", "huvuden"],
  /** (0.254.0) Svaret på `laddaUppKlar`, steg två: postens id på projektets plats. */
  laddaUppKlar: ["ok", "postId"],
  /** (0.254.0) Svaret på `bytNamnPost`. Vyn hämtar om biblioteket, så svaret bär bara att det gick. */
  bytNamnPost: ["ok"],
  /** (0.254.0) Svaret på `taBortPost`. */
  taBortPost: ["ok"],
  /** (0.254.0) Svaret på `skapaArende`: ärendet som gästen ser det, byggt som en rad i `arenden` (`GASTARENDEFALT`). */
  skapaArende: ["ok", "arende"],
});

/**
 * (0.198.0, cllp/ops-framework#536) Fälten inne i `oversikt`. ⛔ ÖPPNA LISTOR, som `GASTGRUPPSVARSFALT`: allt som lämnar servern byggs fält för fält ur de här.
 * - `chatt`: `nya` (meddelanden från andra än gästen efter `sedan.chatt`, räknade över de senaste `GASTCHATT_SIDA`), `fler` (alla de lästa var nya: `nya` är ett golv), `senaste` (de senaste meddelandena).
 * - `meddelande`: avsändarens namn (aldrig ett uid), texten kapad, tiden och om det är gästens eget.
 * - `kalender`: `nasta`, nästa händelse som slutar `idag` eller senare, eller `null`.
 * - `handelse`: nästa händelse, med gästens eget svar (`mitt`: `kommer`, `kanske`, `kommerInte` eller `null`) när den ber om svar.
 * - `bibliotek`: `nya` (poster skapade efter `sedan.bibliotek`), `senaste` (de nyaste posterna).
 * - `post`: postens id, rubrik, typ och när den skapades (`tid`).
 */
export const GASTOVERSIKTFALT = /** @type {const} */ ({
  chatt: ["nya", "fler", "senaste"],
  meddelande: ["id", "namn", "text", "tid", "egen"],
  kalender: ["nasta"],
  handelse: ["id", "titel", "plats", "datum", "slutDatum", "tid", "slutTid", "heldag", "kravSvar", "mitt"],
  // (Nästa version) `antal`, `filer` och `fler`: hur mycket biblioteket har, så att rutan säger det även när inget är nytt.
  bibliotek: ["nya", "senaste", "antal", "filer", "fler"],
  post: ["id", "rubrik", "typ", "tid"],
});

/** (0.198.0) Så många av de senaste meddelandena och posterna `oversikt` ger. */
export const GASTOVERSIKT_SENASTE = 3;

/**
 * (0.191.0, cllp/lifehub.app#663) Fälten på ett kort för en bibliotekspost i gästens chatt. `url` är länken i texten som kortet hör till, `postId` postens id (det gästens bibliotek
 * öppnar). Kortet byggs av servern när chatten läses, ur posten som den är då, och bara för en post som klarar `gastSerBibliotekspost`. Titeln lagras aldrig.
 */
export const GASTPOSTKORTFALT = /** @type {const} */ (["url", "postId", "typ", "rubrik", "mime"]);

/**
 * (Skiva 3) Fälten på ett ärende hos en gäst: rubrik, text, status, förfallodag och kommentarer. ⛔ ALDRIG ärendets GitHub-adress eller repots namn, och aldrig ett uid, en adress eller ett annat fält appen har på raden.
 * `id` är ärendets id (det vyn skickar tillbaka). `fler`: det finns äldre kommentarer än de som visas.
 */
export const GASTARENDEFALT = /** @type {const} */ (["id", "rubrik", "text", "status", "forfallodag", "kommentarer", "fler", "hosDig"]);
/** (Skiva 3) Fälten på en kommentar hos en gäst. `av` är `{ namn }` och aldrig ett uid; `gast` är sant när en gäst skrev den (märket Gäst) och `egen` när det är gästens egen. */
export const GASTARENDEKOMMENTARFALT = /** @type {const} */ (["id", "text", "tid", "av", "gast", "egen"]);

/**
 * Fälten på ett chattmeddelande hos en gäst. `av` är `{ namn }`; `gast` är sant när en gäst skrev det (märket Gäst) och `egen` när det är gästens eget (0.132.0); `svarPa` är ett citat `{ id, namn, text }` med kapad text; `namner` är namn och aldrig uid.
 * (0.191.0) `svar` är antalet svar i meddelandets tråd som gästen ser (agentens räknas inte), utelämnat utan tråd; `kort` är korten för länkar till gruppens bibliotek (`GASTPOSTKORTFALT`).
 */
export const GASTCHATTFALT = /** @type {const} */ (["id", "av", "text", "tid", "svarPa", "namner", "bilaga", "gast", "egen", "svar", "kort"]);

/**
 * Åtgärderna en gruppgäst anropar på servern (`POST /api/gast`), förutom `los`, `hamta`, `namn`, `nylank` och `raderaMig` som varje gäst har. Namnen står här och ingen annanstans (regel 2):
 * tjänstens metoder, appens vitlista för vad en handler släpper in, och vyns anrop läser samma lista.
 * (0.254.0, lifehub.app#928 del 2) `laddaUpp`, `laddaUppKlar`, `bytNamnPost`, `taBortPost` och `skapaArende` svarar bara en projektgäst med `redigera` (och en app som gett `grupp.projekt.redigering`). Alla andra får `nej`.
 */
export const GASTGRUPPATGARDER = /** @type {const} */ (["oversikt", "chatt", "skrivChatt", "kalender", "handelse", "svara", "rosta", "bibliotek", "anteckningsbilder", "fil", "arenden", "kommenteraArende", "markeraArendeKlart", "kommenteraPost", "laddaUpp", "laddaUppKlar", "bytNamnPost", "taBortPost", "skapaArende"]);

/**
 * Bygger gruppvyns `api` av appens ENDA anrop mot `/api/gast`. `anrop` får `{ atgard, sessionsnyckel, ...argument }` och ska svara med serverns JSON (`{ ok, ... }`); appens handler skickar
 * `atgard` vidare till tjänstens metod med samma namn. Sessionsnyckeln läggs på här, så att vyn aldrig hanterar den.
 *
 * @param {(kropp: Record<string, any>) => Promise<any>} anrop
 * @param {string} sessionsnyckel
 * @returns {Record<(typeof GASTGRUPPATGARDER)[number], (argument?: Record<string, any>) => Promise<any>>}
 */
export function gastGruppApi(anrop, sessionsnyckel) {
  if (typeof anrop !== "function") throw new Error("gastGruppApi: anrop krävs, appens funktion som postar till /api/gast.");
  if (typeof sessionsnyckel !== "string" || !GASTNYCKELFORM.test(sessionsnyckel)) throw new Error("gastGruppApi: sessionsnyckel krävs, 43 tecken (ur sidan).");
  return /** @type {any} */ (Object.fromEntries(GASTGRUPPATGARDER.map((atgard) => [atgard, (/** @type {Record<string, any>} */ argument = {}) => anrop({ ...argument, atgard, sessionsnyckel })])));
}

/** Det en gäst ser i stället för namnet på en avsändare som inte längre finns bland gruppens medlemskap. Utskrivet, aldrig tomt (regel 5). */
export const GASTTIDIGAREMEDLEM = "Tidigare medlem";

/**
 * Ett namn i tjänstens svar på gästsidans språk (cllp/lifehub.app#1769). Tjänsten vet inte vilket språk gästen läser, så den svarar med
 * `GASTNAMNLOS`, `GASTTIDIGAREMEDLEM` eller `NAMN_SAKNAS`, och vyn byter just de tre. Varje annat namn står som det är.
 * @param {string} namn
 * @param {string} [sprak] Förval svenska.
 * @returns {string}
 */
export function gastnamnPa(namn, sprak = "sv") {
  if (sprak !== "en") return namn;
  if (namn === GASTNAMNLOS) return "Guest";
  return namn === GASTTIDIGAREMEDLEM ? "Former member" : reservnamnPa(namn, sprak);
}

/**
 * Fälten på en händelse i gästens kalender. Ur appens händelse listas bara titel, beskrivning, plats och typ (`grupp.handelseSida`), resten är ramverkets `HANDELSEKONTRAKT`.
 * (0.257.0, cllp/lifehub.app#890) `typ` är typens id och inget annat, `null` när händelsen saknar typ. I `kalender` är den också `null` när typen inte finns i svarets `typer`, där namnet,
 * ikonen och färgen står en gång per typ.
 */
export const GASTHANDELSEFALT = /** @type {const} */ (["id", "titel", "beskrivning", "plats", "datum", "slutDatum", "tid", "slutTid", "heldag", "kalenderId", "kravSvar", "ejSatt", "typ"]);

/**
 * (0.257.0, cllp/lifehub.app#890) Fälten på en händelsetyp i gästens kalender: id, namnet på båda språken (`{ sv, en }`, `en` utelämnad när typen saknar den), ikonens namn och platsen i
 * slagpaletten (`farg`, 1 till 3). ⛔ ALDRIG typens texter, ordning, kategori eller något annat appen har på raden: CP godkände ikon och färg i gästens lista och kalender (18 nov), inget mer.
 * Ikonen är ett NAMN, och appen ritar det (`OpsGastGrupp ritaTypIkon`): ramverket känner inte appens ikonlista.
 */
export const GASTHANDELSETYPFALT = /** @type {const} */ (["id", "namn", "ikon", "farg"]);

/** (0.257.0) Formen på en händelsetyps ikonnamn: Lucides namn i kebab (`list-todo`, `building-2`), som appens ikonlista. */
export const GASTTYPIKONFORM = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Fälten på en gruppkalender i gästens svar. */
export const GASTKALENDERFALT = /** @type {const} */ (["id", "namn", "farg"]);

/** Fälten på en biblioteksfil i gästens svar. `sokvag` är postens id och ingen lagringssökväg: den riktiga sökvägen lämnar aldrig servern. */
export const GASTFILFALT = /** @type {const} */ (["sokvag", "namn", "mime", "byte", "klar"]);

/** Fälten på en biblioteksspost i gästens svar. */
export const GASTBIBLIOTEKFALT = /** @type {const} */ (["id", "typ", "rubrik", "text", "url", "kalla", "bild", "poster", "taggar", "fil", "utskrift", "durationMs", "peaks", "skapad", "andrad", "skapadAvNamn"]);

/** Fälten på en person i medlemmens lista (0.132.0, `lista` för en grupp): en rad per person och inte per inbjudan. Adressen ser medlemmarna ändå (CP 2026-10-20). */
export const GASTPERSONFALT = /** @type {const} */ (["gastId", "epost", "telefon", "namn", "status", "inbjudningar"]);

/** Fälten på en av personens inbjudningar i medlemmens lista. `titel` är omröstningens rubrik när appen gett `grupp.handelseSida`. */
export const GASTPERSONINBJUDANFALT = /** @type {const} */ (["id", "omfang", "titel", "status", "skapad", "skickad", "antalSkickade", "forstInloggad", "aterkallad"]);

/**
 * (0.203.0, lifehub.app#691) Det en inbjudan till HELA GRUPPEN har i medlemmens lista utöver `GASTPERSONINBJUDANFALT`: gästens egen nedladdning. Bara på en gruppinbjudan, som
 * `GASTDELTALISTFALT` bara på en delta-rad, så att en omröstnings- och en delta-inbjudan har exakt de fält de hade före 0.203.0 (en sak har inget bibliotek att ladda ned ur).
 * `laddaNed` är alltid `true` eller `false` (0.204.0): en rad utan fältet går ut som `false`, eftersom den är det. ⛔ Inget `null` längre: det betydde "följer gruppen", och gruppen är inte en del av regeln.
 */
export const GASTGRUPPLISTFALT = /** @type {const} */ (["laddaNed"]);

/**
 * (0.254.0, lifehub.app#928 del 2) Det en inbjudan till ett PROJEKT har i medlemmens lista utöver `GASTPERSONINBJUDANFALT` och `GASTGRUPPLISTFALT`: om gästen får ladda upp och ändra (`redigera`).
 * Bara på en projektrad, av samma skäl som `GASTGRUPPLISTFALT` bara står på en gruppinbjudan: en inbjudan till hela gruppen, en omröstning och en delta-inbjudan har exakt de fält de hade före 0.254.0.
 * Alltid `true` eller `false`: en rad utan fältet går ut som `false`, eftersom den är det.
 */
export const GASTPROJEKTLISTFALT = /** @type {const} */ (["redigera"]);

/**
 * Orsakerna till att en gäst inte släpps in, och inget annat.
 *
 * ⛔ `nej` ÄR ETT SVAR FÖR ALLT SOM SKULLE LÅTA EN OBEHÖRIG SKILJA FALL ÅT: okänt id, fel nyckel, fel adress, en sessionsnyckel som inte finns. Svaret är byte
 * för byte detsamma, annars går det att pröva sig fram till vilka inbjudningar som finns. `aterkallad` och `utgangen` ges först när nyckeln OCH adressen
 * stämde (eller sessionen fanns): då är det gästen själv, eller någon som har allt gästen har. `for-manga` är den enda orsaken som inte hör till inbjudan:
 * för många felaktiga försök. `saknas` är sakens egen: händelsen finns inte längre.
 */
export const GASTORSAKER = /** @type {const} */ (["nej", "aterkallad", "utgangen", "for-manga", "saknas"]);

/** @type {Record<"nej" | "aterkallad" | "utgangen" | "for-manga" | "saknas", string>} */
export const GASTFEL = {
  nej: "Länken fungerar inte längre",
  aterkallad: "Inbjudan är återkallad",
  utgangen: "Länken har gått ut",
  "for-manga": "För många försök. Vänta en stund och försök igen",
  saknas: "Det du bjöds in till finns inte längre",
};

/**
 * Felkoderna som tjänsten lägger på sina fel (`fel.kod`), för appens callable att översätta. Meddelandet är för loggen, koden är för klienten.
 * `platser-slut` är den som rutan svarar på med "Gruppen har 5 gäster".
 */
export const GASTFELKODER = /** @type {const} */ ([
  "ogiltig-epost",
  // (0.197.0) Numret går inte att använda (`normaliseraGasttelefon`), eller både adress och nummer angavs.
  "ogiltig-telefon",
  "ogiltigt-namn",
  "finns-inte",
  "ej-behorig",
  "platser-slut",
  "aterkallad",
  "brev-misslyckades",
  "ogiltigt-omfang",
  "ogiltig-text",
  "valv-misslyckades",
  "ingen-kopia",
  "utgangen",
  "ej-konfigurerad",
  // (0.190.0) Nedladdningen är avstängd för gästen (sedan 0.204.0 bara inbjudans `laddaNed`, 0.190.0 till 0.203.0 också gruppens strömbrytare). `fil` svarar med den i stället för en adress med `attachment`.
  "nedladdning-av",
  // (0.254.0, lifehub.app#928 del 2) Filen en projektgäst vill ladda upp har ett namn, en sort eller en storlek som biblioteket inte tar emot (`filInmatningsfel`, samma regel som medlemmens Ny fil).
  "ogiltig-fil",
]);

/**
 * Svaret när någon ber om en ny länk, hur det än gick. ⛔ ALLTID DETTA, byte för byte: ett annat svar för en adress som har en inbjudan hade låtit vem som
 * helst fråga vilka adresser som är gäster (samma tanke som Identitys `ATERSTALL_SVAR`).
 */
export const GASTNYLANK_SVAR = "Om adressen har en inbjudan har vi skickat en länk.";

/** @type {readonly string[]} */
const STATUSAR = ["aterkallad", "utgangen", "har-rostat", "inloggad", "vantar"];

/** Gästens lägen i listan, i den ordning de prövas. `har-rostat` är appens kunskap (`harRostat`), de andra ligger i raden. */
export const GASTSTATUSAR = /** @type {readonly ("aterkallad" | "utgangen" | "har-rostat" | "inloggad" | "vantar")[]} */ (STATUSAR);

// ── Adressen och identiteten ──────────────────────────────────────────────────────────────────────────────────────────

/** Längsta adress som godtas, i tecken (RFC 5321: 254). */
export const MAX_GASTEPOST = 254;

/**
 * Adressen som den jämförs och lagras: trimmad, NFC och gemener. `null` om den inte går att skicka till (`epostFel`: tom, fel form eller en spärrad domän),
 * är längre än `MAX_GASTEPOST` eller innehåller tecken som inte hör hemma i en adress (blanksteg, styrtecken). Samma funktion på servern och i vyn:
 * "samma adress" betyder samma sak överallt (regel 2).
 *
 * @param {unknown} epost
 * @param {readonly string[]} [extraSparrade] Appens egna spärrade domäner (`epostFel`).
 * @returns {string | null}
 */
export function normaliseraGastepost(epost, extraSparrade = []) {
  if (typeof epost !== "string") return null;
  const a = epost.normalize("NFC").trim().toLowerCase();
  if (a.length === 0 || a.length > MAX_GASTEPOST) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\s]/.test(a)) return null;
  return epostFel(a, extraSparrade) === null ? a : null;
}

// ── Telefonnumret och kontakten (0.197.0, cllp/lifehub.app#661) ───────────────────────────────────────────────────────

/**
 * ══ ⛔ EN GÄST KAN HA ETT TELEFONNUMMER I STÄLLET FÖR EN ADRESS, OCH ALLT SOM VAR NYCKLAT PÅ ADRESSEN ÄR NU NYCKLAT PÅ KONTAKTEN ══════════
 *
 * CP 2026-11-05: "kan vi låta en gäst logga in via sitt telefonnummer också om man anger det när man lägger till gästen? Alltså bjud in via telefon eller e-post. Då kan man ange mottagarens
 * telefonnummer och sedan får man trycka dela via SMS från sin egen telefon." Servern skickar inga SMS: länken delas från den inbjudandes egen telefon, och numret är det gästen skriver för att visa att
 * det är hen, på samma plats som adressen.
 *
 * Kontakten är `{ slag: "epost" | "telefon", varde }`. Inbjudans rad bär den som EN av två fält, `epost` eller `telefon`, aldrig båda (regel 2: slaget är vilket fält som finns, ingen andra uppgift som kan säga emot).
 *
 * ⛔ EN E-POSTKONTAKT RÄKNAS EXAKT SOM FÖRUT. `gastkontaktnyckel` för en adress ÄR den normaliserade adressen, samma text som `gastId` och `gastInbjudningsId` hashade före 0.197.0, så varje id, `gastId`,
 * plats och räknare för en gäst som redan bjudits in med e-post är oförändrad efter en uppgradering (`gast-telefon.test.js` låser värdena räknade med den tidigare koden). Ett nummer får prefixet `tel:`:
 * en adress kan aldrig börja så och sakna `@`, så ett nummer och en adress kan aldrig ge samma nyckel.
 *
 * ⛔ EN E-POSTGÄST OCH EN TELEFONGÄST FÖR SAMMA PERSON ÄR TVÅ GÄSTER OCH TAR TVÅ PLATSER. Det finns inget bevis för att de är samma person, och att slå ihop dem på en gissning hade gett den ena den
 * andras inbjudningar.
 */
export const GASTKONTAKTSLAG = /** @type {const} */ (["epost", "telefon"]);

/** Längsta inmatning som prövas som telefonnummer, i tecken (med mellanslag och bindestreck). Ett nummer i E.164 har högst 15 siffror. */
export const MAX_GASTTELEFON_INMATNING = 40;

/**
 * Numret som det jämförs och lagras, i E.164 (`+` och 8 till 15 siffror), eller `null`. Samma funktion på servern och i vyn: "samma nummer" betyder samma sak överallt (regel 2).
 *
 * - Mellanslag, bindestreck (också de typografiska strecken och minustecknet som ett inklistrat nummer kan bära) och parenteser tas bort.
 * - `00` först är utlandsprefixet och blir `+`.
 * - En inledande `0` (inte `00`) är ett svenskt nummer: `070 123 45 67` blir `+46701234567`. Ett nummer utan `+`, `00` eller `0` först nekas, eftersom landet då är en gissning.
 * - `+46 0` (en vanlig skrivning av `+46 (0)70`) tappar nollan, så att samma nummer alltid blir samma gäst.
 * - Ett svenskt nummer har 7 till 9 siffror efter `+46`. Andra länder prövas bara mot E.164:s längd.
 * - Bokstäver, för få eller för många siffror och allt som inte är en text ger `null`.
 *
 * @param {unknown} telefon
 * @returns {string | null}
 */
export function normaliseraGasttelefon(telefon) {
  if (typeof telefon !== "string") return null;
  const radat = telefon.normalize("NFKC").trim();
  if (radat.length === 0 || radat.length > MAX_GASTTELEFON_INMATNING) return null;
  let t = radat.replace(/[\s\-\u2010-\u2015\u2212()]/g, "");
  if (t.startsWith("00")) t = `+${t.slice(2)}`;
  else if (/^0[1-9]/.test(t)) t = `+46${t.slice(1)}`;
  if (!/^\+[1-9][0-9]*$/.test(t)) return null;
  if (t.startsWith("+460")) t = `+46${t.slice(4)}`;
  const siffror = t.length - 1;
  if (siffror < 8 || siffror > 15) return null;
  if (t.startsWith("+46")) {
    const nationellt = t.length - 3;
    if (nationellt < 7 || nationellt > 9 || t[3] === "0") return null;
  }
  return t;
}

/**
 * @typedef {{ slag: "epost" | "telefon", varde: string }} Gastkontakt
 */

/**
 * Kontakten som den jämförs och lagras, eller `null` om den inte går att använda: `{ slag: "epost", varde }` med en adress (`normaliseraGastepost`) eller `{ slag: "telefon", varde }` med ett nummer
 * (`normaliseraGasttelefon`). Ett okänt slag är `null`, inte en gissning.
 *
 * @param {unknown} kontakt
 * @param {readonly string[]} [extraSparrade] Appens egna spärrade domäner (`epostFel`), för en adress.
 * @returns {Gastkontakt | null}
 */
export function normaliseraGastkontakt(kontakt, extraSparrade = []) {
  const k = /** @type {{ slag?: unknown, varde?: unknown } | null} */ (kontakt);
  if (!k || typeof k !== "object") return null;
  if (k.slag === "epost") {
    const varde = normaliseraGastepost(k.varde, extraSparrade);
    return varde === null ? null : { slag: "epost", varde };
  }
  if (k.slag === "telefon") {
    const varde = normaliseraGasttelefon(k.varde);
    return varde === null ? null : { slag: "telefon", varde };
  }
  return null;
}

/**
 * Texten en kontakt hashas som i `gastId` och `gastInbjudningsId`. ⛔ FÖR EN ADRESS ÄR DET ADRESSEN SJÄLV, oförändrat sedan skiva 1, så att inget befintligt id ändras. Ett nummer får prefixet `tel:`.
 * Förutsätter en normaliserad kontakt (`normaliseraGastkontakt`) och kastar annars.
 *
 * @param {Gastkontakt} kontakt
 * @returns {string}
 */
export function gastkontaktnyckel(kontakt) {
  if (kontakt?.slag === "epost" && typeof kontakt.varde === "string" && kontakt.varde !== "") return kontakt.varde;
  if (kontakt?.slag === "telefon" && typeof kontakt.varde === "string" && kontakt.varde.startsWith("+")) return `tel:${kontakt.varde}`;
  throw new Error("gastkontaktnyckel: en normaliserad kontakt krävs, { slag: 'epost' | 'telefon', varde }.");
}

/**
 * Kontakten på en inbjudans rad: `telefon` om raden bär ett nummer, annars `epost`. `null` för en rad som inte bär någon. Raden lagrar redan den normaliserade formen, och den läses som den står (trimmad),
 * på samma sätt som tjänsten jämförde `rad.epost` före 0.197.0.
 *
 * @param {unknown} rad
 * @returns {Gastkontakt | null}
 */
export function gastkontaktPaRad(rad) {
  const r = /** @type {{ epost?: unknown, telefon?: unknown } | null} */ (rad);
  if (!r || typeof r !== "object") return null;
  if (typeof r.telefon === "string" && r.telefon.trim() !== "") return { slag: "telefon", varde: r.telefon.trim() };
  if (typeof r.epost === "string" && r.epost.trim() !== "") return { slag: "epost", varde: r.epost.trim() };
  return null;
}

/** SHA-256:s rundkonstanter: de 32 första bitarna av bråkdelarna av kubikrötterna ur de 64 första primtalen. */
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** @param {number} x @param {number} n */
const ror = (x, n) => (x >>> n) | (x << (32 - n));

/**
 * SHA-256 i hex av en text (UTF-8). Ren JS och synkron, så att samma funktion kan köras i webbläsaren och på servern.
 *
 * ⛔ EN HEMGJORD SHA-256 ÄR BARA OKEJ HÄR FÖR ATT HASHEN INTE SKYDDAR NÅGOT. `gastId` är ett namn på en adress som medlemmarna ändå ser. Alla nycklar, sessioner
 * och inbjudnings-id i `src/node/gast.js` hashas med `node:crypto`. `gast.test.js` kräver att den här ger exakt samma svar som `node:crypto` för 300 texter
 * (tom, ASCII, åäö, emoji, och längder runt blockgränserna 55, 56, 63 och 64 byte där utfyllnaden går fel först).
 *
 * @param {string} text
 * @returns {string}
 */
export function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const l = bytes.length;
  const total = ((l + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[l] = 0x80;
  const vy = new DataView(buf.buffer);
  vy.setUint32(total - 8, Math.floor(l / 0x20000000));
  vy.setUint32(total - 4, (l << 3) >>> 0);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  for (let i = 0; i < total; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = vy.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = ror(w[t - 15], 7) ^ ror(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = ror(w[t - 2], 17) ^ ror(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[t] + w[t]) >>> 0;
      const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
}

/**
 * Gästens identitet ur adressen: `g_` och de 40 första tecknen av SHA-256 av den normaliserade adressen (`normaliseraGastepost`). Samma adress ger samma
 * gäst, oavsett hur många inbjudningar eller grupper adressen finns i. Kastar för något som inte är en adress, så att en felskriven rad aldrig blir en gäst.
 *
 * (0.197.0) En kontakt (`{ slag, varde }`) ger samma sak: en adress som kontakt är samma gäst som adressen ensam, och ett nummer hashas som `tel:<nummer>` (`gastkontaktnyckel`).
 *
 * @param {string | Gastkontakt} epost En adress, eller en kontakt.
 * @returns {string}
 */
export function gastId(epost) {
  if (epost && typeof epost === "object") {
    const k = normaliseraGastkontakt(epost);
    if (k === null) throw new Error("gastId: kontakten är ingen adress eller inget nummer som går att använda.");
    return `g_${sha256Hex(gastkontaktnyckel(k)).slice(0, 40)}`;
  }
  const a = normaliseraGastepost(epost);
  if (a === null) throw new Error("gastId: en gäst har en e-postadress. Det som skickades in är ingen adress som går att skicka till.");
  return `g_${sha256Hex(a).slice(0, 40)}`;
}

// ── Omfånget, platserna och länken ────────────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {{ slag: "sak", funktion: "rosta" | "delta", handelseId: string } | { slag: "grupp" } | { slag: "projekt", tagg: string }} Gastomfang
 *   `sak`: en omröstning på en händelse (skiva 1, `rosta`), eller ett deltagarsvar på den (0.146.0, `delta`). `grupp` (0.132.0): hela gruppen, och gruppen står i inbjudans `groupId` och aldrig i omfånget (en sanning, regel 2).
 *   `projekt` (0.215.0, cllp/lifehub.app#760): ett projekt i gruppen, utpekat med sin tagg (`PROJEKTTAGGFORM`). Gruppen står i inbjudans `groupId` som för `grupp`.
 */

/**
 * Omfånget som text: `sak:<funktion>:<handelseId>` (`sak:rosta:...`, `sak:delta:...`), `grupp` eller (0.215.0) `projekt:<tagg>`. Det ingår i inbjudans id, så att samma adress till samma sak är en och samma rad.
 * Ett projekt-id kan inte krocka med ett sak-id (prefixet `projekt` är inget slag för en sak) eller med `grupp`.
 *
 * ⛔ DE BEFINTLIGA ID:N ÄNDRAS ALDRIG. `sak:rosta:<handelseId>` är exakt det skiva 1 skrev (ett prov låser fem id som fasta hashar), och `grupp` är en ny nyckel som inget
 * `sak`-id kan krocka med: ett handelseId står efter två kolon och nyckeln `grupp` har inga. Kastar för ett omfång som ingen version känner.
 *
 * @param {unknown} omfang
 * @returns {string}
 */
export function gastomfangsnyckel(omfang) {
  const o = /** @type {Record<string, unknown> | null} */ (omfang);
  if (!o || typeof o !== "object") throw new Error("gastomfangsnyckel: ett omfång krävs, { slag: 'sak', funktion: 'rosta', handelseId } eller { slag: 'grupp' }.");
  if (!(/** @type {readonly unknown[]} */ (GASTSLAG).includes(o.slag))) throw new Error(`gastomfangsnyckel: slaget ${JSON.stringify(o.slag)} finns inte. Giltiga: ${GASTSLAG.join(", ")}.`);
  if (o.slag === "grupp") {
    // ⛔ INGET ANNAT FÄLT PÅ ETT GRUPPOMFÅNG: ett handelseId eller en funktion hade gjort två rader av samma sak, eller en gruppinbjudan som ser ut som en omröstning.
    const extra = Object.keys(o).filter((k) => k !== "slag");
    if (extra.length > 0) throw new Error(`gastomfangsnyckel: omfånget grupp har inga andra fält (fick ${extra.join(", ")}). Gruppen står i inbjudans groupId.`);
    return "grupp";
  }
  if (o.slag === "projekt") {
    // ⛔ BARA TAGGEN. Ett handelseId eller en funktion på ett projektomfång hade gjort två rader av samma sak, och projektets namn hör till projektet och inte till inbjudans id (det kan ändras, taggen kan inte).
    const extra = Object.keys(o).filter((k) => k !== "slag" && k !== "tagg");
    if (extra.length > 0) throw new Error(`gastomfangsnyckel: omfånget projekt har bara tagg (fick ${extra.join(", ")}).`);
    if (typeof o.tagg !== "string" || !PROJEKTTAGGFORM.test(o.tagg)) throw new Error(`gastomfangsnyckel: projektets tagg ${JSON.stringify(o.tagg)} har fel form: gemener a-z, siffror och bindestreck, högst 24 tecken.`);
    return `projekt:${o.tagg}`;
  }
  if (!(/** @type {readonly unknown[]} */ (GASTFUNKTIONER).includes(o.funktion))) {
    throw new Error(`gastomfangsnyckel: funktionen ${JSON.stringify(o.funktion)} finns inte. Giltiga: ${GASTFUNKTIONER.join(", ")}.`);
  }
  if (typeof o.handelseId !== "string" || o.handelseId.trim() === "") throw new Error("gastomfangsnyckel: handelseId krävs för en sak.");
  return `${o.slag}:${o.funktion}:${o.handelseId}`;
}

/**
 * Ger omfånget gästen den här funktionen? Den enda definitionen (regel 2): tjänstens `session` prövar den, och vyn och proven läser samma.
 *
 *   - krav `{ slag: "grupp", funktion: "chatt" }`: bara en gruppinbjudan, och bara för en av `GASTGRUPPFUNKTIONER`.
 *   - krav `{ slag: "sak", funktion: "rosta" }` eller `{ funktion: "rosta" }` (skiva 1): bara en sakinbjudan vars funktion är den.
 *   - (0.215.0) krav `{ slag: ["grupp", "projekt"], funktion: "kalender" }`: en lista med slag, och omfångets slag ska stå i den. Så prövar tjänstens gruppåtgärder en gäst i gruppen, vare sig det är hela gruppen eller ett projekt.
 *   - (0.215.0) ett projektomfång ger bara `GASTPROJEKTFUNKTIONER`, och bara med en tagg som har formen. `chatt` för ett projekt är projektets egen chatt: tjänsten väljer samtalet ur inbjudan (`chattFor`).
 *   - ett krav på en funktion som inget omfång ger, eller ett slag som inte är omfångets: nej.
 *
 * @param {unknown} omfang
 * @param {{ slag?: unknown, funktion?: unknown }} krav
 * @returns {boolean}
 */
export function gastOmfangGer(omfang, krav) {
  const o = /** @type {Record<string, unknown> | null} */ (omfang);
  if (!o || typeof o !== "object" || !krav || typeof krav !== "object") return false;
  if (Array.isArray(krav.slag)) {
    if (!krav.slag.includes(o.slag)) return false;
  } else if (krav.slag !== undefined && krav.slag !== o.slag) return false;
  if (o.slag === "grupp") return typeof krav.funktion === "string" && /** @type {readonly string[]} */ (GASTGRUPPFUNKTIONER).includes(krav.funktion);
  if (o.slag === "projekt") return typeof o.tagg === "string" && PROJEKTTAGGFORM.test(o.tagg) && typeof krav.funktion === "string" && /** @type {readonly string[]} */ (GASTPROJEKTFUNKTIONER).includes(krav.funktion);
  if (o.slag === "sak") return typeof krav.funktion === "string" && krav.funktion === o.funktion;
  return false;
}

/** Platsnumren med förvalets tak: 1 till `GAST_PLATSER_GRATIS`. Härledda ur taket, aldrig en egen lista. En hubb med ett annat tak får sina med `gastplatsnummer`. */
export const GASTPLATSNUMMER = gastplatsnummer(GAST_PLATSER_GRATIS);

/**
 * Dokument-id:t för en plats: `<grupp>|<nummer>`. Ett fast dokument per plats upp till hubbens tak (förval fem), och att ta en plats är att skapa ett av dem (`createNew`): taket är då en
 * egenskap hos nycklarna och inte en räkning som två samtidiga inbjudningar kan korsa. Avgränsaren är medlemskapets (ett grupp-id kan inte innehålla den).
 *
 * @param {string} groupId
 * @param {number} nummer
 * @returns {string}
 */
export function gastplatsId(groupId, nummer) {
  if (typeof groupId !== "string" || groupId === "" || groupId.includes("|") || groupId.includes("/")) {
    throw new Error("gastplatsId: groupId krävs, utan | och /.");
  }
  if (!Number.isInteger(nummer) || nummer < 1 || nummer > GAST_PLATSER_MAX) throw new Error(`gastplatsId: platsen ${String(nummer)} finns inte. Giltiga: 1 till ${GAST_PLATSER_MAX}.`);
  return `${groupId}|${nummer}`;
}

/**
 * Länken i brevet: appens basadress, `GASTSOKVAG` (`/guest`) och ett FRAGMENT med id och nyckel (`#i=<id>&k=<nyckel>`).
 *
 * ⛔ NYCKELN LIGGER I FRAGMENTET, INTE I SÖKVÄGEN. Ett fragment skickas aldrig till en server av webbläsaren: det hamnar inte i Hostings begärandelogg, inte i
 * `Referer` och inte i ett mejlprograms förhandshämtning, som bara hämtar sidan och aldrig kör dess skript. Delningens `/g/<adress>` ligger i sökvägen och loggas;
 * det är rätt för en publik adress och fel för en nyckel. Sidan postar nyckeln själv, först när gästen tryckt Öppna (0.200.0; före det när gästen skrivit sin adress).
 *
 * ⛔ (0.197.0) EN LÄNK TILL EN TELEFONINBJUDAN BÄR `&s=tel` (`slag: "telefon"`). Sedan 0.200.0 frågar sidan inte efter numret, men tecknet säger fortfarande vad sidan kan erbjuda när länken gått ut: en
 * telefoninbjudan har inget brev, så sidan ber gästen fråga den som bjöd in i stället för att visa Skicka en ny länk. Tecknet är ingen behörighet. En e-postlänk ser ut exakt som före 0.197.0.
 *
 * ⛔ (0.200.0) `sprak` ("sv" eller "en") GER `&l=sv` ELLER `&l=en` SIST, så att sidan kan börja på inbjudans språk (second opinion i cllp/ops-framework#540: förvalet är inbjudans språk, gästens eget val vinner).
 * Utan `sprak` är länken exakt som före 0.200.0. Språket är ingen behörighet, och ett okänt språk kastar som ett okänt slag gör: ett stavfel ska synas när brevet byggs, inte bli en länk på fel språk.
 *
 * @param {string} bas Instansens adress med protokoll och utan sökväg, till exempel `https://my.life-hub.app`.
 * @param {{ id: string, nyckel: string, slag?: "epost" | "telefon", sprak?: "sv" | "en" }} lank `slag` ur tjänstens `kopieraLank`. Utelämnat: `epost`. `sprak`: inbjudans språk, eller utelämnat.
 * @returns {string}
 */
export function gastLank(bas, lank) {
  if (typeof bas !== "string" || !/^https?:\/\/[^\s/]+$/.test(bas.replace(/\/+$/, ""))) {
    throw new Error("gastLank: basadressen är instansens adress med protokoll och utan sökväg, till exempel https://my.life-hub.app.");
  }
  if (!lank || !GASTINBJUDNINGSIDFORM.test(lank.id) || !GASTNYCKELFORM.test(lank.nyckel)) {
    throw new Error("gastLank: { id, nyckel } krävs, id som 64 hextecken och nyckeln som 43 tecken ur A-Z, a-z, 0-9, - och _.");
  }
  if (lank.slag !== undefined && !(/** @type {readonly unknown[]} */ (GASTKONTAKTSLAG)).includes(lank.slag)) {
    throw new Error(`gastLank: slag är ${GASTKONTAKTSLAG.join(" eller ")}, eller utelämnas (fick ${JSON.stringify(lank.slag)}).`);
  }
   if (lank.sprak !== undefined && !(/** @type {readonly unknown[]} */ (SPRAK)).includes(lank.sprak)) {
    throw new Error(`gastLank: sprak är ${SPRAK.join(" eller ")}, eller utelämnas (fick ${JSON.stringify(lank.sprak)}).`);
  }
  return `${bas.replace(/\/+$/, "")}${GASTSOKVAG}#i=${lank.id}&k=${lank.nyckel}${lank.slag === "telefon" ? "&s=tel" : ""}${lank.sprak !== undefined ? `&l=${lank.sprak}` : ""}`;
}

/**
 * Id och nyckel ur adressens fragment (`location.hash`), eller `null` om det inte är en gästlänk. Tolerant för ett inledande `#`, strikt för formen:
 * en halv länk (bara id) ger `null`, så att sidan erbjuder en ny länk i stället för att försöka lösa in något som aldrig kan stämma.
 *
 * (0.197.0) `s=tel` ger `slag: "telefon"`. En e-postlänk ger exakt `{ id, nyckel }` som förut. Ett okänt tecken ger `null`: en länk från en version sidan inte känner
 * är inte en e-postlänk.
 *
 * (0.200.0) `l=sv` eller `l=en` ger `sprak`. Ett okänt `l` hoppas över och länken gäller ändå: språket är ingen behörighet, och en länk som slutade fungera för ett språk sidan inte känner hade varit
 * ett fel gästen inte kan göra något åt. Utan `l` är svaret exakt som förut.
 *
 * @param {unknown} fragment
 * @returns {{ id: string, nyckel: string, slag?: "telefon", sprak?: "sv" | "en" } | null}
 */
export function tolkaGastLank(fragment) {
  if (typeof fragment !== "string") return null;
  const delar = fragment.replace(/^#/, "").split("&");
  /** @type {Record<string, string>} */
  const v = {};
  for (const d of delar) {
    const i = d.indexOf("=");
    if (i > 0) v[d.slice(0, i)] = d.slice(i + 1);
  }
  if (!v.i || !v.k || !GASTINBJUDNINGSIDFORM.test(v.i) || !GASTNYCKELFORM.test(v.k)) return null;
  if (v.s !== undefined && v.s !== "tel") return null;
  const sprak = (/** @type {readonly string[]} */ (SPRAK)).includes(v.l) ? { sprak: /** @type {"sv" | "en"} */ (v.l) } : {};
  return { id: v.i, nyckel: v.k, ...(v.s === "tel" ? { slag: /** @type {const} */ ("telefon") } : {}), ...sprak };
}

/**
 * Gästens läge i listan, härlett ur raden och inte lagrat (regel 2: ett fält som kunde säga emot raderna vore en andra sanning).
 * Prövas i den här ordningen: `aterkallad`, `utgangen` (länken har gått ut och ingen har loggat in), `har-rostat` (appens `harRostat`), `inloggad`, `vantar`.
 *
 * @param {{ aterkallad?: number | null, forstInloggad?: number | null, lankGiltigTill?: number | null }} rad
 * @param {{ nu: number, harRostat?: boolean }} val
 * @returns {"aterkallad" | "utgangen" | "har-rostat" | "inloggad" | "vantar"}
 */
export function gastStatus(rad, val) {
  if (typeof rad?.aterkallad === "number") return "aterkallad";
  const inloggad = typeof rad?.forstInloggad === "number";
  if (!inloggad && typeof rad?.lankGiltigTill === "number" && rad.lankGiltigTill <= val.nu) return "utgangen";
  if (val.harRostat === true) return "har-rostat";
  return inloggad ? "inloggad" : "vantar";
}
