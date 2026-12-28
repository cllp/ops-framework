/**
 * Regelfragmentet: grupptillhörighet som EN funktion appen inkluderar.
 *
 * ══ ⛔ VARFÖR RAMVERKET SKRIVER REGLERNA OCH INTE APPEN (#136) ═════════
 *
 * Firestore-regler har ingen import. Utan det här blir "du måste vara medlem i
 * radens grupp" en textsnutt någon klistrar in per samling, och den dagen
 * villkoret ändras sitter den gamla versionen kvar i de samlingar ingen kom
 * ihåg. Det är inte en hypotes: rotens `CLAUDE.md` i bolag-ops bär redan
 * berättelsen om en samling som saknade sitt block och föll på catch-allen, och
 * felet syntes först i CP:s knä som "Missing or insufficient permissions".
 *
 * Här genereras texten i stället, ur ETT uttryck, och appen limmar in den.
 *
 * ⛔ DET HÄR ÄR FÖRBEREDELSEN FÖR #130, där varje modul bidrar med sitt eget
 * regelfragment och de genererade reglerna ska bli identiska med dagens.
 *
 * ══ ⛔ ETT UPPSLAG, INGA CLAIMS, INGEN ARRAY ══════════════════════════
 *
 * "Får du läsa raden" är `exists(memberships/{uid}|{radens groupId})` plus
 * status aktiv. Ingen `array-contains`, inga JWT-claims, inget OR.
 *
 * En claim hade varit snabbare och är fel av ett mätbart skäl: den ligger i en
 * token som redan är utdelad, så en borttagen medlem är kvar tills token
 * förnyas. En array på raden hade varit delning inbakad i datamodellen, alltså
 * exakt det `check-gruppnyckel` finns för att stoppa.
 *
 * ══ ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNEN ═══════════════════════════
 *
 * De skickas in, precis som för katalogen. Det är den raden som gör att en kund
 * kan bli ett eget projekt utan att datamodellen ändras.
 */

import {
  ADMINGRUPPFALT, AGARGRUPPFALT, ANVANDARFALT, GRUPPFALT, EXTERNHEMLIGHET_FORM, EXTERNPOSTFALT, EXTERNREPO_FORM, EXTERNREPO_PUNKTNAMN,
  BILDTYPER, EXTERNTOKEN_FORM, EXTERNTYPER, MAX_EXTERNA, MAX_EXTERNHEMLIGHET, MAX_EXTERNLABEL, MAX_EXTERNREPO, MEDLEMSKAPSAVGRANSARE,
} from "./grupp.js";

/** `BILDTYPER` som reglernas mönster, till exempel `image/(jpeg|png|webp|gif)`. */
const BILDTYPSMONSTER = `image/(${BILDTYPER.map((t) => t.slice("image/".length)).join("|")})`;
import { ID_FORM, KATALOGAVGRANSARE, KATEGORIFALT } from "./katalog.js";
import { PROJEKTTAGGFORM } from "./gast.js";
import { INSTALLNINGSVARDEFALT, MAX_INSTALLNINGSGRUPP, MAX_INSTALLNINGSID, MAX_INSTALLNINGSTEXT, MAX_MODULINSTALLNINGAR, MODULINSTALLNINGFALT, VISA_I_HUVUDMENYN } from "./modulinstallningar.js";
import { MAX_TYPAVVIKELSER, MAX_TYPID, MAX_TYPNAMN, MODULTYPID_FORM, TYPAVVIKELSEFALT, TYPYTOR } from "./modultyper.js";
import { ADRESSFORM, NALTAGG, ARENDEFORM, ARENDE_PREFIX, BIBLIOTEKFALT, BIBLIOTEKTYPER, BILDFORM, FILFALT, HANDELSEFORM, HANDELSE_PREFIX, HTML_DISPOSITIONSMONSTER, LJUD_STOLPAR, MITT_PREFIX, PLATSFORM, PLATSIDFORM, PLATS_PREFIX, MAX_BIBLIOTEKFILNAMN, MAX_BIBLIOTEKRUBRIK, MAX_BIBLIOTEKSOKVAG, MAX_BIBLIOTEKTEXT, MAX_BIBLIOTEKURL, MAX_BIBLIOTEKUTSKRIFT, MAX_HTMLVERSION, MAX_LISTPOSTER, MAX_LJUD_MS, MAX_TAGGAR, POSTIDFORM, TAGGFORM, TOPPFORM, bilagaContentTypeMonster, versioneradMimeMonster, filContentTypeMonster, filMimeMonster, filtakRegel, versioneradContentTypeMonster } from "./bibliotek.js";
import { LANKKALLOR, lankkallaForm } from "./lankkalla.js";
import { MAX_MINNESID, MAX_MINNESTEXT, MINNESFALT, MINNESKALLAFALT, MINNESKALLOR } from "./minne.js";
import { MAX_SKAPARKALLA, MAX_SKAPARNAMN, SKAPARFALT, VIA_FALTNAMN } from "./skapare.js";
import { MAX_PLATSNAMN, PLATSFALT_FORVALTAD, PLATSNYCKEL_AVGRANSARE } from "./platser.js";
import { BESKRIVENAPPDATAFALT, BESKRIVNINGSDOKUMENTFALT, BESKRIVNINGSFALT, BESKRIVNINGSFORMAT, BESKRIVNINGSIDFORM, MAX_APPBESKRIVNING, MAX_BESKRIVNINGSNAMN, MAX_FALT, MAX_LISTOR, MIN_LISTOR } from "./beskrivenapp.js";
import { KONFIGHANDELSER, KONFIGLOGGFALT } from "./konfiglogg.js";
import { VERSIONSFALT } from "./htmldokument.js";
import { KALENDERVALFALT, KALENDERVALNYCKEL_FORM, KALENDERVISNINGAR, MAX_KALENDERVAL, MAX_KALENDERVALGRUPP } from "./kalendersynlighet.js";
import { DELNINGSUID_FORM, KALENDERDELNINGFALT, KALENDERDELNING_AVGRANSARE, KALENDERDELNING_GRUPP, KALENDERDELNING_PERSON, MAX_DELNINGSGRUPP } from "./kalenderdelning.js";
import { GRUPPKULOR_FORM } from "./gruppfarg.js";
import { AVVECKLADE_KALENDERFALT, DATUMFORM, KALENDERFALT, KALENDERFARGER, KALENDERPOSTFALT, MAX_KALENDERID, MAX_KALENDERIKON, MAX_KALENDERNAMN, MAX_POSTBESKRIVNING, MAX_POSTPLATS, MAX_POSTTITEL, MINKALENDERFALT, TIDPUNKTSFORM } from "./kalendrar.js";
import { DELTAGANDEFALT, DELTAGARIDFORM, UTFALLSFALT } from "./deltagande.js";
import { KOMMENTARBILAGAFALT, KOMMENTARBILAGA_TYPER, KOMMENTARFALT, LASMARKESFALT, MAX_BILAGENAMN, MAX_HANDELSEKOMMENTAR, MAX_KOMMENTARBILAGA, SVARSFALT, SVARSVAL } from "./handelsemodell.js";
import { AMNESFALT, DIREKTSAMTAL, AMNES_REGEL, BILAGA_TRADSKILJE, BILAGEMARKEFALT, FASTFALT, MAX_ALTERNATIVTEXT, MAX_AMNESRUBRIK, MAX_FRAGA, GRUPPSAMTAL, LASTFALT, MAX_MEDDELANDE, MAX_NAMNER, MAX_TRADNAMN, MAX_UIDLANGD, MEDDELANDEFALT, NAMNERFALT, NAMNER_ALLA, OMROSTNINGFALT, OMROSTNINGSROSTFALT, OMROSTNINGSVALFALT, OMROSTNINGSVAL_REGEL, REAKTIONSFALT, SVARPAFALT, REAKTIONSKODER, SAMTALSAVGRANSARE, SAMTALSFALT, TRADFALT, PROJEKTSAMTAL, FLERASAMTAL, MIN_FLERA_DELTAGARE, MAX_FLERA_DELTAGARE, undersamlingskrock } from "./samtal.js";

/**
 * @typedef {object} Samlingsnamn
 * @property {string} [anvandare] Förval `users`.
 * @property {string} [grupper] Förval `groups`.
 * @property {string} [medlemskap] Förval `memberships`.
 * @property {string} [inbjudningar] Förval `invitations`.
 * @property {string} [vitlista] Förval `vitlista`. #161.
 */

/** Ett samlingsnamn får inte bära snedstreck: det är ett namn, inte en sökväg. */
const SAMLINGSFORM = /^[A-Za-z][A-Za-z0-9_-]*$/;

/**
 * @param {string} namn
 * @param {string} falt
 * @returns {string}
 */
function kontrolleraNamn(namn, falt) {
  if (typeof namn !== "string" || !SAMLINGSFORM.test(namn)) {
    throw new Error(
      `regelfragment: ${falt} "${namn}" är inte ett samlingsnamn. Ett snedstreck gör det till en sökväg, och sökvägen är appens beslut, inte modellens.`,
    );
  }
  return namn;
}

/**
 * Ett RE2-uttryck för en regels `matches()` ur samma `RegExp` som klientbyggaren använder (#216): ankarna
 * tas bort (`matches` kräver hel träff) och `\/` blir `/`. Ett uttryck med tecken som kräver mer
 * översättning än så avvisas hellre än att tyst skrivas fel.
 *
 * @param {RegExp} re
 * @returns {string}
 */
function regelRegex(re) {
  const k = re.source.replace(/^\^/, "").replace(/\$$/, "").replace(/\\\//g, "/");
  if (k.includes("\\") || k.includes("'")) throw new Error(`regelRegex: ${re} går inte att skriva som ett Firestore-matches() utan översättning.`);
  return k;
}

/**
 * En regelfunktion som säger att en tid i millisekunder ligger nära serverns klocka, plus minus fem minuter.
 *
 * ⛔ ETT UTTRYCK, FLERA NAMN (granskningen av #304, samma skäl som `bilagaRegelfunktion`). Samtalen har `opsNu` och
 * biblioteket `opsBiblioteketNu`. Båda fragmenten kan limmas in i samma regelfil, och ett namn går inte att deklarera
 * två gånger. Samtalens text är byte för byte densamma som innan funktionen lyftes hit.
 *
 * @param {string} funktionsnamn
 * @returns {string}
 */
function nuRegelfunktion(funktionsnamn) {
  return `    function ${funktionsnamn}(t) {
      return t is int && t > request.time.toMillis() - 300000 && t < request.time.toMillis() + 300000;
    }`;
}

/**
 * Reglerna för \`externaDatakallor\` (0.41.0, #216), ur samma listor och gränser som \`byggExternaDatakallor\`.
 * Firestore-regler har ingen loop, så giltigheten av varje post rullas ut till \`MAX_EXTERNA\` poster.
 *
 * @returns {string}
 */
function externaDatakallorRegler() {
  const lista = (/** @type {readonly string[]} */ a) => a.map((f) => `'${f}'`).join(", ");
  const poster = Array.from({ length: MAX_EXTERNA }, (_, i) => `(l.size() <= ${i} || opsExternPost(l[${i}]))`).join("\n        && ");
  return `    // ⛔ En extern datakälla på en grupp (0.41.0, #216). Ägaren skriver, en admin gör det inte (fältet står i
    // AGARGRUPPFALT och inte i ADMINGRUPPFALT). Formerna och gränserna är härledda ur src/lib/grupp.js, samma
    // som byggExternaDatakallor kontrollerar i klienten. Ingen loop finns i reglerna, därför rullas
    // posterna ut till MAX_EXTERNA. Fältet saknas eller är [] när gruppen inte har någon datakälla, och det är giltigt.
    //
    // De krävda fälten (type, repo, enabled) och att posten är en map kräver ingen egen rad: varje kontroll
    // nedan kastar ett utvärderingsfel när fältet saknas eller posten inte är en map, och ett fel i en regel
    // är ett nej. Det är provat, se 'saknas' och 'posten är inte en map' i rules/__tests__/grupper.test.mjs.
    function opsExternPost(p) {
      return p.keys().hasOnly([${lista(EXTERNPOSTFALT)}])
        && p.type in [${lista(EXTERNTYPER)}]
        && p.repo is string && p.repo.size() <= ${MAX_EXTERNREPO}
        && p.repo.matches('${regelRegex(EXTERNREPO_FORM)}')
        && !p.repo.matches('${regelRegex(EXTERNREPO_PUNKTNAMN)}')
        && p.enabled is bool
        && (!('label' in p) || (p.label is string && p.label.size() <= ${MAX_EXTERNLABEL}))
        && (!('credentialSecretId' in p)
          || (p.credentialSecretId is string && p.credentialSecretId.size() > 0
            && p.credentialSecretId.size() <= ${MAX_EXTERNHEMLIGHET}
            && p.credentialSecretId.matches('${regelRegex(EXTERNHEMLIGHET_FORM)}')
            && !p.credentialSecretId.matches('${regelRegex(EXTERNTOKEN_FORM)}')));
    }

    function opsExternaGiltiga(d) {
      return !('externaDatakallor' in d)
        || (d.externaDatakallor is list && opsExternLista(d.externaDatakallor));
    }

    function opsExternLista(l) {
      return l.size() <= ${MAX_EXTERNA}
        && ${poster};
    }
`;
}

/**
 * Reglerna för `typavvikelser` (0.42.0, #217), ur samma listor och gränser som `byggTypavvikelser`.
 * Firestore-regler har ingen loop, så giltigheten av varje post rullas ut till `MAX_TYPAVVIKELSER` poster.
 *
 * ⛔ REGLERNA KONTROLLERAR FORMEN OCH ANTALET, INTE ATT MODUL-ID:T FINNS. En regel kan inte slå upp
 * modulernas manifest. Det är ingen lucka som släpper in något farligt: en avvikelse kan bara PEKA på ett
 * bidrag, och sammanslagningen läser dem mot de bidrag modulerna faktiskt lämnat, så en avvikelse som pekar
 * på ett påhittat modul-id döljer eller döper om ingenting. Skrivvägen (`byggGrupp` med modulerna) avvisar den.
 *
 * @returns {string}
 */
function typavvikelserRegler() {
  const lista = (/** @type {readonly string[]} */ a) => a.map((f) => `'${f}'`).join(", ");
  const poster = Array.from({ length: MAX_TYPAVVIKELSER }, (_, i) => `(l.size() <= ${i} || opsTypavvikelse(l[${i}]))`).join("\n        && ");
  return `    // ⛔ Ägarens avvikelser från modulernas typbidrag (0.42.0, #217). Ägaren skriver, en admin gör det inte (fältet
    // står i AGARGRUPPFALT och inte i ADMINGRUPPFALT). Formerna och gränserna är härledda ur src/lib/modultyper.js,
    // samma som byggTypavvikelser kontrollerar i klienten. Ingen loop finns i reglerna, därför rullas posterna ut
    // till MAX_TYPAVVIKELSER. Fältet saknas eller är [] när gruppen inte har någon avvikelse, och det är giltigt.
    // Att id:t pekar på ett bidrag som finns kan en regel inte avgöra, se typavvikelserRegler().
    //
    // ⛔ VARJE LISTA VALIDERAS BARA NÄR DEN ÄNDRAS PÅ EN UPPDATERING (externaDatakallor sedan 0.42.0, typavvikelser
    // sedan 0.42.1, #223). En regel får utvärdera högst 1000 uttryck. En lista som inte ändras är redan validerad den
    // gång den skrevs. Här stod förut att typavvikelser "är billiga nog att få plats" och därför valideras alltid. Mätt
    // 2026-10-01 var det fel: med sex lagrade typavvikelser nekades en skrivning av EN extern datakälla med "maximum
    // of 1000 expressions", alltså kunde en ägare som dolt sex typer inte längre koppla ett repo.
    //
    // ⛔ OCH DE TVÅ LISTORNA SKRIVS ALDRIG I SAMMA ANROP (0.42.1, #223). Mätt: sex typavvikelser och en extern
    // datakälla i samma uppdatering spräcker budgeten, och vid create två datakällor och sex avvikelser. Inget tak
    // på antalet löser det, eftersom summan av båda är det som räknas. I stället nekas kombinationen med ett eget,
    // billigt villkor som utvärderas FÖRE valideringen: ett tydligt nej i stället för ett budgetfel som beror på
    // hur långa listorna råkar vara. Ramverkets skrivvägar skriver alltid en lista åt gången.
    function opsAndrad(d, r, f) {
      return d.diff(r).affectedKeys().hasAny([f]);
    }

    function opsHarPoster(d, f) {
      return f in d && d[f] is list && d[f].size() > 0;
    }
    //
    // 'dold' som bool och 'namn' som map har ingen egen rad: 'p.dold || 'namn' in p' kastar ett utvärderingsfel
    // på en icke-bool, och 'p.namn.keys()' kastar på en icke-map, och ett fel i en regel är ett nej. Det är provat
    // ('dold som inte är bool', 'ett namn som inte är en map' i rules/__tests__/grupper.test.mjs). De två rader som
    // först stod här ('is bool', 'is map') togs bort för att deras mutationer inte gick att slå röda: de var
    // ekvivalenta med kontrollen som redan fanns, och en rad utan eget utfall är en rad som ser ut som en vakt.
    function opsTypavvikelse(p) {
      return p.keys().hasOnly([${lista(TYPAVVIKELSEFALT)}])
        && p.yta in [${lista(TYPYTOR)}]
        && p.id is string && p.id.size() <= ${MAX_TYPID}
        && p.id.matches('${regelRegex(MODULTYPID_FORM)}')
        && (!('namn' in p)
          || (p.namn.keys().hasOnly(['sv', 'en'])
            && p.namn.sv is string && p.namn.sv.size() > 0 && p.namn.sv.size() <= ${MAX_TYPNAMN}
            && (!('en' in p.namn) || (p.namn.en is string && p.namn.en.size() <= ${MAX_TYPNAMN}))))
        && (p.dold || 'namn' in p);
    }

    function opsTypavvikelserGiltiga(d) {
      return !('typavvikelser' in d)
        || (d.typavvikelser is list && opsTypavvikelserLista(d.typavvikelser));
    }

    function opsTypavvikelserLista(l) {
      return l.size() <= ${MAX_TYPAVVIKELSER}
        && ${poster};
    }
`;
}

/**
 * Förvalda namn på grundsamlingarna i `regelfragment()` (0.154.0). En plats, så att `kalenderregelfragment` kan vägra en delningssamling som heter som någon av
 * dem (granskningen av PR 468): ett block för delningar på `memberships` hade lagt en andra regel på medlemskapen.
 */
const GRUNDSAMLINGAR = Object.freeze({ anvandare: "users", grupper: "groups", medlemskap: "memberships", inbjudningar: "invitations", vitlista: "vitlista" });

/**
 * Hjälpfunktionerna plus de fyra samlingar ramverket äger, som text att limma
 * in i appens `firestore.rules`, inuti `match /databases/{database}/documents`.
 *
 * ⛔ FUNKTIONSNAMNEN ÄR PREFIXADE MED `ops`. Appen har egna hjälpfunktioner, och
 * en krock mellan `arMedlem` här och `arMedlem` där hade varit ett fel som
 * bara syns när reglerna deployas, alltså i produktion.
 *
 * @param {Samlingsnamn} [namn]
 * @param {{ kontoAgerPersonen?: boolean }} [val] 0.53.0, cllp/lifehub.app#32. `kontoAgerPersonen: true` när personen ägs
 *   av ett konto utanför appen och speglas in av appens server: då får klienten bara ändra `tema` i sin egen rad, och
 *   aldrig skapa den. Allt annat i raden är en spegel, och en spegel som klienten kan skriva är ett andra original.
 * @returns {string}
 */
export function regelfragment(namn = {}, val = {}) {
  const anvandare = kontrolleraNamn(namn.anvandare ?? GRUNDSAMLINGAR.anvandare, "anvandare");
  const grupper = kontrolleraNamn(namn.grupper ?? GRUNDSAMLINGAR.grupper, "grupper");
  const medlemskap = kontrolleraNamn(namn.medlemskap ?? GRUNDSAMLINGAR.medlemskap, "medlemskap");
  const inbjudningar = kontrolleraNamn(namn.inbjudningar ?? GRUNDSAMLINGAR.inbjudningar, "inbjudningar");
  const vitlista = kontrolleraNamn(namn.vitlista ?? GRUNDSAMLINGAR.vitlista, "vitlista");

  return `    // ══ Ramverkets grupper och medlemskap. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, regelfragment() i src/lib/regler.js.
    // En ändring hör hemma där och kommer hit när fragmentet genereras om.

    function opsInloggad() {
      return request.auth != null;
    }

    // ⛔ EN KLIENT SKRIVER ALDRIG \`via\` PÅ EN SKAPARSTÄMPEL (0.135.0, lifehub.app#409). Märket "skrivet av en personlig API-nyckel åt personen" sätts av servern (Admin SDK, som går
    // förbi reglerna). En klient som fick sätta det kunde påstå att en nyckel skrev en rad, och en som fick ta bort det kunde göra en rad från en nyckel till personens egen.
    //   d     dokumentet som skrivs (request.resource.data)
    //   falt  namnet på stämpelfältet, t.ex. 'skapadAv' eller 'av'
    //   fore  dokumentet som redan finns (resource.data), eller {} vid create
    // Släpper igenom: en stämpel utan via på en rad som inte hade något, och en stämpel som är IDENTISK med den som redan står på raden (så att personen kan ändra en post hens nyckel
    // skrev). Två villkor: det nya får inte ha ett via som inte redan stod där, och det gamla via:et får inte försvinna eller bytas. Appens egna regler för sina samlingar
    // (inkorgens ärenden) anropar den i sitt create och update på samma sätt.
    function opsStampelUtanNyttVia(d, falt, fore) {
      return (!(falt in d)
          || !(d[falt] is map)
          || !d[falt].keys().hasAny(["${VIA_FALTNAMN}"])
          || (falt in fore && d[falt] == fore[falt]))
        && (!(falt in fore)
          || !(fore[falt] is map)
          || !fore[falt].keys().hasAny(["${VIA_FALTNAMN}"])
          || (falt in d && d[falt] == fore[falt]));
    }

    // Klientens skaparstämpel: de fyra fälten, eller exakt den stämpel som redan står på raden. Raden kan bära \`via\` om servern skrev den, och \`hasOnly\` ensamt hade då nekat
    // personen att ändra sin egen post. \`fore\` är stämpeln på raden som finns, eller null vid create.
    function opsSkaparstampel(s, fore) {
      return s.keys().hasOnly([${SKAPARFALT.map((f) => `"${f}"`).join(", ")}])
        || (fore != null && s == fore);
    }

    function opsMedlemskapet(gid) {
      return get(/databases/$(database)/documents/${medlemskap}/$(request.auth.uid + '${MEDLEMSKAPSAVGRANSARE}' + gid));
    }

    // ⛔ exists FÖRE get. Ett get på en rad som inte finns är ett fel i regeln,
    // inte ett nej, och ett fel läses som "insufficient permissions" av den som
    // råkar vara utanför gruppen. Det är samma symptom som ett riktigt nej och
    // omöjligt att skilja åt i en logg.
    function opsHarMedlemskap(gid) {
      return opsInloggad()
        && exists(/databases/$(database)/documents/${medlemskap}/$(request.auth.uid + '${MEDLEMSKAPSAVGRANSARE}' + gid));
    }

    function opsArMedlem(gid) {
      return opsHarMedlemskap(gid) && opsMedlemskapet(gid).data.status == 'aktiv';
    }

    function opsArAgare(gid) {
      return opsArMedlem(gid) && opsMedlemskapet(gid).data.roll == 'agare';
    }

    // ⛔ ADMIN ÄR ÄGARE ELLER ADMIN (0.32.0, #180), SS \`isGroupAdmin\`. Det är den som får ändra
    // gruppens utseende och uppgifter, välja gruppens appar (moduler och huvudmeny, sedan 0.128.0, #252) och se inbjudningarna.
    // Det som kräver ÄGARE (arkivering, externa datakällor, typavvikelser, roller) står kvar på opsArAgare: en admin är en
    // delegerad förvaltare, inte en andra ägare.
    function opsArAdmin(gid) {
      return opsArMedlem(gid)
        && (opsMedlemskapet(gid).data.roll == 'agare' || opsMedlemskapet(gid).data.roll == 'admin');
    }

${externaDatakallorRegler()}
${typavvikelserRegler()}
    // Profilen. Bara sin egen rad. Skriver eller ändrar klienten \`epost\` måste den vara inloggningens verifierade
    // adress, i gemener, se opsEgenVerifieradEpost nedan.
    //
    // ⛔ FÖRE 0.82.0 STOD HÄR "E-POSTEN KOMMER UR INLOGGNINGEN", OCH DET VAR INTE SANT (#313). Regeln prövade bara
    // keys().hasOnly, alltså vilka fält som fanns, aldrig vad \`epost\` innehöll. Mätt i emulatorn: en inloggad
    // användare skrev in någon annans adress i sin egen rad, också med email_verified: false. bjudIn litade på
    // fältet och skrev medlemskapet direkt, i den roll inbjudan angav, och den som skrev adressen blev ägare.
    //
    // ⛔ #156, RÄTTAT EFTER GRANSKNING: hasOnly-LISTAN ÄR HÄRLEDD UR
    // ANVANDARFALT (src/lib/grupp.js), INTE EN HANDSKRIVEN KOPIA AV DEN.
    // En handskriven kopia hade varit precis den sortens andra sanning
    // arbetsreglernas punkt 2 förbjuder: ett fält som läggs till i modellen
    // men glöms här sparas som ett skrivfel den dagen appen försöker skriva
    // det, och syns bara som "Missing or insufficient permissions" hos
    // personen som sparade sin profil. Med en härledning kan de två inte
    // glida isär alls. check-gruppnyckel.mjs vaktar ändå att härledningen
    // faktiskt skedde, alltså att ingen framtida ändring gör listan till en
    // kopia igen.
    //
    // ⛔ create/update SKILT FRÅN read/delete, OCH DET ÄR INTE KOSMETIK.
    // request.resource finns bara på en skrivning som bär ett inkommande
    // dokument: en läsning har inget, och en radering har inget nytt
    // dokument att jämföra mot. Ett gemensamt \`allow read, write\` med
    // hasOnly i villkoret hade fått en LÄSNING att utvärdera
    // request.resource.data, alltså ett fält som inte finns, och den enda
    // ärliga utgången av det är ett regelfel, inte ett nej.
    match /${anvandare}/{uid} {
      allow read, delete: if opsInloggad() && request.auth.uid == uid;
${
  val.kontoAgerPersonen
    ? `      // ⛔ KONTOT ÄGER PERSONEN (0.53.0, lifehub.app#32). Raden skrivs av appens server ur kontot vid inloggningen.
      // Klienten ändrar bara temat och textstorleken (cllp/lifehub.app#873), personens egna val, och skapar aldrig raden. Den skriver alltså aldrig \`epost\`,
      // och läget är oförändrat av #313: det som skriver adressen här är appens spegel, och den prövas inte av reglerna.
      allow create: if false;
      allow update: if opsInloggad() && request.auth.uid == uid
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(["tema", "textstorlek"]);`
    : `      allow create, update: if opsInloggad() && request.auth.uid == uid
        && request.resource.data.keys().hasOnly([${ANVANDARFALT.map((f) => `"${f}"`).join(", ")}])
        && opsProfilensEpost();`
}
    }

    // ⛔ ADRESSEN I EN PROFIL ÄR INLOGGNINGENS, OCH DEN ÄR VERIFIERAD (0.82.0, #313). Båda villkoren behövs: utan
    // likheten skriver vem som helst in en annans adress, och utan email_verified skapar vem som helst ett konto
    // med en annans adress (e-post och lösenord ger ett overifierat konto på vilken adress som helst) och skriver
    // sedan in den. En rad utan \`epost\` påverkas inte, och en uppdatering som lämnar fältet som det var prövas
    // inte mot det: en person vars adress bytts i inloggningen ska fortfarande kunna byta tema.
    //
    // ⛔ EN FUNKTION OCH INTE create OCH update VAR FÖR SIG. Två block hade burit hasOnly-listan två gånger, och
    // check-gruppnyckel läser att listan är härledd: med två kunde den ena bli en kopia medan den andra höll vakten
    // grön (mätt i test-guards, fallet "users-regelns hasOnly hårdkodad").
    //
    // ⛔ INGET \`resource != null\` (granskningen av PR 314, KAN 2). I en create är \`resource\` null, och mellantermen
    // blir ett utvärderingsfel. Ett fel i en \`||\` vinner aldrig över en sann term, och står det ensamt är utfallet nej,
    // samma nej som en falsk term ger. Mätt i emulatorn med och utan villkoret: samma utfall i varje prov, och samma
    // svar till klienten, \`7 PERMISSION_DENIED\` utan text. Villkoret skyddade alltså ingenting som gick att mäta.
    function opsProfilensEpost() {
      return !('epost' in request.resource.data)
        || ('epost' in resource.data && resource.data.epost == request.resource.data.epost)
        || opsEgenVerifieradEpost();
    }

    //
    // ⛔ .get() MED FÖRVAL OCH INTE token.email DIREKT. En inloggning utan adress (telefon, anonym) har inget
    // email i token, och ett uppslag på en nyckel som saknas är ett regelfel, inte ett nej. Utfallet blir nej
    // ändå, men ett fel och ett nej ser likadana ut i en logg.
    function opsEgenVerifieradEpost() {
      return request.auth.token.get('email_verified', false) == true
        && request.auth.token.get('email', '') != ''
        && request.resource.data.epost == request.auth.token.get('email', '').lower();
    }

    // Gruppen. Medlem läser. Admin ändrar utseende, uppgifter och appval (moduler och huvudmeny, 0.128.0), ägare även arkivering,
    // externa datakällor och typavvikelser.
    // Aldrig radering: arkivering finns för att svaret på "varför försvann den" alltid efterfrågas i
    // efterhand.
    //
    // ⛔ diff().affectedKeys().hasOnly(...) OCH INTE keys().hasOnly(...) (0.32.0, #180). keys() på det
    // nya dokumentet är ALLA fält, också de oförändrade, så en lista av redigerbara fält hade avvisat
    // varje uppdatering av en grupp som bär \`id\` och \`skapadAv\`. affectedKeys() är bara det som
    // ÄNDRADES, och \`id\` och \`skapadAv\` står i ingen av listorna: ingen klient ändrar vem som skapade
    // gruppen. Listorna är härledda ur ADMINGRUPPFALT/AGARGRUPPFALT (src/lib/grupp.js), inte en
    // handskriven kopia.
    //
    // ⛔ CREATE BÄR keys().hasOnly(GRUPPFALT) (#578). Vid create finns inget att jämföra med, så diff() kan inte
    // användas, och utan en lista släppte regeln igenom vilket fält som helst på en ny grupp, bland dem \`hemFor\`
    // som bara servern skriver och som avgör vems privata yta gruppen är. Det gick inte att utnyttja (create kräver
    // ett ägarmedlemskap som bara servern skriver, och \`skapaGrupp\` nekar okända fält), men regeln ska neka på egen
    // hand och inte lita på att klienten saknar en väg dit. Listan är GRUPPFALT, härledd ur samma två listor som
    // update läser, så modellen och regeln inte kan glida isär.
    match /${grupper}/{gid} {
      allow read: if opsArMedlem(gid);
      allow create: if opsArAgare(gid)
          && request.resource.data.keys().hasOnly([${GRUPPFALT.map((f) => `"${f}"`).join(", ")}])
          && !(opsHarPoster(request.resource.data, 'externaDatakallor') && opsHarPoster(request.resource.data, 'typavvikelser'))
          && opsExternaGiltiga(request.resource.data) && opsTypavvikelserGiltiga(request.resource.data);
      allow update: if (opsArAgare(gid)
          && !(opsAndrad(request.resource.data, resource.data, 'externaDatakallor') && opsAndrad(request.resource.data, resource.data, 'typavvikelser'))
          && (!opsAndrad(request.resource.data, resource.data, 'externaDatakallor') || opsExternaGiltiga(request.resource.data))
          && (!opsAndrad(request.resource.data, resource.data, 'typavvikelser') || opsTypavvikelserGiltiga(request.resource.data))
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly([${AGARGRUPPFALT.map((f) => `"${f}"`).join(", ")}]))
        || (opsArAdmin(gid)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly([${ADMINGRUPPFALT.map((f) => `"${f}"`).join(", ")}]));
      allow delete: if false;
    }

    // ⛔ MEDLEMSKAP SKRIVS ALDRIG AV EN KLIENT. Den som kan skriva sitt eget
    // medlemskap kan ge sig själv rollen ägare i vilken grupp som helst vars id
    // hen gissar. Serversidan skriver, med Admin SDK, och den går förbi de här
    // reglerna. Samma beslut som SessionStudio ADR-019.
    //
    // ⛔ EN MEDLEM LÄSER GRUPPENS ÖVRIGA MEDLEMSKAP (0.32.0, #180), inte bara sitt eget. Medlemslistan
    // är en yta varje medlem ser (SS visar den), och den bär namn och bild, och sedan 0.234.0 e-post
    // (cllp/lifehub.app#861, CP: "Det får ALDRIG stå namn saknas"), se MEDLEMSKAPSFALT. Adressen är
    // alltså läsbar för gruppens aktiva medlemmar. Läsningen är fortfarande ETT uppslag mot radens egen
    // grupp: en medlem i en ANNAN grupp läser inte den här, och en avslutad medlem gör det inte heller.
    match /${medlemskap}/{mid} {
      allow read: if opsInloggad()
        && (resource.data.userId == request.auth.uid || opsArMedlem(resource.data.groupId));
      allow write: if false;
    }

    // Inbjudan. Gruppens ägare och admin ser den, eftersom den bär en e-postadress till någon som
    // ännu inte är med.
    //
    // ⛔ ALDRIG SKAPAD AV EN KLIENT (0.32.0, #180). \`bjudIn\` (node-sidan) skriver raden, med Admin SDK,
    // eftersom raden bär \`tokenHash\` och \`giltigTill\` och ingen av dem får sättas av den som ska
    // bjudas in eller av den som bjuder. Vore \`create\` öppen kunde en admin skriva en inbjudan med
    // rollen agare, och därmed göra vem som helst till ägare via en accept. Klienten bjuder in genom
    // en callable, aldrig genom att skriva raden.
    match /${inbjudningar}/{iid} {
      allow read: if opsArAdmin(resource.data.groupId);
      allow create: if false;
      // ⛔ BARA STATUS GÅR ATT ÄNDRA FRÅN EN KLIENT, alltså återkalla. Gruppen av samma skäl som på en
      // vanlig rad. Rollen eftersom en inbjudan är ett löfte som någon redan fått: höjs den i efterhand
      // blir en accepterad inbjudan till medlem plötsligt ett ägarskap, utan att den som accepterade såg
      // det. tokenHash och giltigTill av skälet ovan: en klient som kan förlänga eller byta koden kan
      // hålla en inbjudan vid liv i evighet. Ska något annat ändras återkallas inbjudan och en ny skrivs.
      //
      // ⛔ OCH STATUSEN GÅR BARA ÅT ETT HÅLL: FRÅN \`vantar\` TILL \`aterkallad\` (0.80.1, granskningen av
      // lifehub.app PR 117, punkt 3). Före 0.80.1 fick en admin sätta statusen till vad som helst, och
      // mätt i lifehub sattes en återkallad ägarinbjudan tillbaka till \`vantar\`: en återkallelse som
      // går att ångra från klienten är ingen återkallelse. \`accepterad\` sätts av accepten och ett nytt
      // utskick av appens server, båda med Admin SDK, alltså förbi den här regeln.
      // Båda villkoren behövs: utan det första kan en accepterad inbjudan "återkallas" i efterhand och
      // se ut som att personen aldrig kom in, utan det andra kan klienten själv markera den accepterad.
      allow update: if opsArAdmin(resource.data.groupId)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(["status"])
        && resource.data.status == 'vantar'
        && request.resource.data.status == 'aterkallad';
      allow delete: if false;
    }

    // ⛔ VITLISTAN, ALDRIG EN KLIENT (#160, #161). Dokumentets id är
    // e-postadressen, gemener. \`skapaGrupp\` (node-sidan) kontrollerar den
    // med Admin SDK, som går förbi den här regeln, precis som memberships.
    // Läser en klient samlingen ser den varje adress som är värd att gissa
    // lösenord för, och det är hela skälet att den inte ens går att LÄSA
    // härifrån, till skillnad från gruppen och inbjudan.
    match /${vitlista}/{epost} {
      allow read, write: if false;
    }
`;
}

/**
 * Regeln för gruppens bild (0.246.0, cllp/lifehub.app#905). Se `lagringsregelfragment`.
 * @param {{ prefix: string, medlemskap?: string }} k
 */
function gruppbildregel(k) {
  const prefix = kontrolleraNamn(k.prefix, "gruppbilder.prefix");
  const medlemskap = kontrolleraNamn(k.medlemskap ?? "memberships", "gruppbilder.medlemskap");
  const vag = `/databases/(default)/documents/${medlemskap}/$(request.auth.uid + '${MEDLEMSKAPSAVGRANSARE}' + gid)`;
  return `    // ══ Ramverkets gruppbilder. GENERERAD, ändra inte för hand ══
    //
    // ⛔ GRUPPENS AKTIVA MEDLEMMAR LÄSER, ÄGARE OCH ADMIN SKRIVER. Samma två roller som får ändra gruppens \`bild\`.
    // ⛔ BARA JPEG, PNG, WEBP OCH GIF, ALDRIG SVG: en SVG är en bild som bär skript. Under 2 MB. Samma typer och tak som profilbilden.
    // ⛔ create/update SKILT FRÅN delete, samma skäl som profilbilderna: en radering har inget \`request.resource\`.
    function opsGruppbildMedlemskap(gid) {
      return request.auth != null && firestore.exists(${vag})
        && firestore.get(${vag}).data.status == 'aktiv';
    }
    function opsGruppbildAdmin(gid) {
      return opsGruppbildMedlemskap(gid)
        && firestore.get(${vag}).data.roll in ['agare', 'admin'];
    }
    match /${prefix}/{gid}/{fil} {
      allow read: if opsGruppbildMedlemskap(gid);
      allow create, update: if opsGruppbildAdmin(gid)
        && request.resource.size < 2 * 1024 * 1024
        && request.resource.contentType.matches('${BILDTYPSMONSTER}');
      allow delete: if opsGruppbildAdmin(gid);
    }
`;
}

/**
 * Storage-regelfragmentet: bara sin egen sökväg, bara bilder, en storleksgräns.
 *
 * ══ ⛔ VARFÖR RAMVERKET SKRIVER ÄVEN DE HÄR (#156) ══════════════════════
 *
 * Samma skäl som `regelfragment()`: Storage-regler har heller ingen import,
 * och "bara sin egen bild, bara en bild, inte hur stor som helst" är precis
 * den sortens villkor som annars klistras in för hand i varje app och glider
 * isär den dagen gränsen ändras.
 *
 * ⛔ RAMVERKET KÄNNER INTE BUCKETEN ELLER PREFIXET. Precis som samlingsnamnen
 * i `regelfragment()`: appen skickar in var bilderna ligger, så en kund senare
 * kan bli ett eget Firebase-projekt utan att den här texten ändras.
 *
 * ⛔ TEXTEN ÄR ETT FRAGMENT, INTE EN HEL REGELFIL. Precis som `gruppadSamling`
 * limmas den in av appen, den här gången i `storage.rules`, inuti
 * `match /b/{bucket}/o`. Ramverket genererar, appen committar och deployar.
 *
 * ⛔ EN HÄNDELSES FILER (0.121.0, lifehub.app#366): `bibliotek.handelsefiler: true` släpper in platsen `handelse~<grupp>~<händelse>` i
 * `{groupId}`. Behörigheten är gruppens medlemskap, tolkat ur platsen, och posten måste finnas med samma plats: två dokument, som för en
 * grupp. Att händelsen finns och ligger i gruppen prövar Firestore-regeln när posten skapas (`bibliotekregelfragment` med `handelser`),
 * inte den här: ett tredje dokument i Storage-regeln hade varit ett uppslag till vid varje läsning och skrivning av en fil, utan att tillföra
 * något som posten inte redan bär (den kunde bara skapas under en händelse som fanns). Utan flaggan är texten byte för byte den förra.
 *
 * ⛔ ETT ÄRENDES FILER (0.122.0, lifehub.app#366 punkt 3): `bibliotek.arendefiler: true` gör samma sak för platsen `arende~<grupp>~<inkorgspostens id>`, bredvid
 * händelsens. Behörigheten är gruppens medlemskap, tolkat ur platsen, och posten måste finnas med samma plats. Att ärendet finns i appens inkorg och hör till
 * gruppen prövar Firestore-regeln när posten skapas (`bibliotekregelfragment` med `arenden`), av samma skäl som för händelsen. Utan flaggan är texten byte för byte
 * den förra, och med bara `handelsefiler: true` är den byte för byte den som 0.121.0 skrev.
 *
 * ⛔ GRUPPENS EGNA PLATSER (0.155.0, cllp/ops-framework#469): `bibliotek.platser: true` släpper in platsen `plats~<grupp>~<id>` på samma sätt: gruppens medlemskap, tolkat ur platsen, och posten ska finnas med samma plats. Till
 * skillnad från de två ovan finns det inget objekt att slå upp, så Firestore-regeln för posten (`bibliotekregelfragment` med `platser: true`) prövar bara medlemskapet. Utan flaggan är texten byte för byte den förra.
 *
 * ⛔ GRUPPENS BILD (0.246.0, cllp/lifehub.app#905): `gruppbilder: { prefix, medlemskap? }` släpper in `/{prefix}/{groupId}/{fil}`. CP 2026-11-19: "EN sak som Rob saknade, möjligheten
 * att ladda upp en bild till sin profil och en bild till sin grupp istället för ikoner och färg." `OpsGruppFormular` hade bildväljaren sedan 0.32.0, men ingen app kunde
 * koppla in den, eftersom ingen regel tog emot filen. Gruppens aktiva medlemmar läser. Ägare och admin skriver och raderar, samma två roller som får ändra gruppens `bild`
 * (`ADMINGRUPPFALT`). Bara JPEG, PNG, WebP och GIF, aldrig SVG (en bild som bär skript), och under 2 MB, samma tak som profilbilden. Utan nyckeln är texten byte för byte den förra.
 *
 * @param {{ prefix?: string, gruppbilder?: { prefix: string, medlemskap?: string }, bibliotek?: { gruppPrefix: string, postPrefix: string, samling: string, medlemskap?: string, handelsefiler?: boolean, arendefiler?: boolean, platser?: boolean } }} [konfig]
 *   `prefix` förval `"profilbilder"`. `bibliotek` lägger till filerna, med sökväg
 *   `/{gruppPrefix}/{groupId}/{postPrefix}/{postId}/{filnamn}` som appen namnger.
 * @returns {string}
 */
export function lagringsregelfragment(konfig = {}) {
  const prefix = kontrolleraNamn(konfig.prefix ?? "profilbilder", "prefix");
  const profil = `    // ══ Ramverkets profilbilder. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, lagringsregelfragment() i src/lib/regler.js.
    // En ändring hör hemma där och kommer hit när fragmentet genereras om.
    //
    // ⛔ BARA SIN EGEN SÖKVÄG. \`uid\` i sökvägen måste vara den inloggades eget,
    // annars kan vem som helst skriva över eller ta bort en annans bild.
    // ⛔ BARA BILDER. En profilbild-yta som tar emot vad som helst blir en
    // gratis fillagring för den som hittar uppladdningsvägen.
    // ⛔ EN STORLEKSGRÄNS. Utan den kostar en enda uppladdning lika mycket
    // som tusen små, och en telefonbild på 12 MB tar lika lång tid att ladda
    // upp på ett dåligt nät som appen sedan tar att kännas trasig.
    //
    // ⛔ create/update SKILT FRÅN delete, SAMMA SKÄL SOM users-BLOCKET OVAN.
    // \`write\` täcker även radering, och en radering har inget \`request.resource\`
    // att läsa storlek eller innehållstyp ur. Ett gemensamt \`allow write\` med
    // de villkoren hade fått en RADERING att utvärdera ett fält som inte finns.
    match /${prefix}/{uid}/{fil} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.size < 2 * 1024 * 1024
        && request.resource.contentType.matches('${BILDTYPSMONSTER}');
      allow delete: if request.auth != null && request.auth.uid == uid;
    }
`;
  const gruppbild = konfig.gruppbilder ? gruppbildregel(konfig.gruppbilder) : "";
  if (!konfig.bibliotek) return profil + gruppbild;
  const grupp = kontrolleraNamn(konfig.bibliotek.gruppPrefix, "gruppPrefix");
  const postPrefix = kontrolleraNamn(konfig.bibliotek.postPrefix, "postPrefix");
  const samling = kontrolleraNamn(konfig.bibliotek.samling, "samling");
  const medlemskap = kontrolleraNamn(konfig.bibliotek.medlemskap ?? "memberships", "medlemskap");
  const handelsefiler = konfig.bibliotek.handelsefiler === true;
  const arendefiler = konfig.bibliotek.arendefiler === true;
  const platser = konfig.bibliotek.platser === true;
  // Objekten vars platser släpps in, i den ordning grenarna prövas. Utan någon är texten byte för byte den förra.
  const objekt = [
    ...(handelsefiler
      ? [{
          namn: "Handelse",
          prefix: HANDELSE_PREFIX,
          form: HANDELSEFORM,
          kommentar: `    // ⛔ EN HÄNDELSES FILER (0.121.0): platsen ${HANDELSE_PREFIX}<grupp>~<händelse>. Gruppens medlemskap gäller, tolkat ur platsen, och bara om platsen har
    // exakt den formen (tre delar). Grenarna utesluter varandra: en plats som börjar ${HANDELSE_PREFIX} prövas aldrig som en grupp med hela strängen som id.
`,
        }]
      : []),
    ...(arendefiler
      ? [{
          namn: "Arende",
          prefix: ARENDE_PREFIX,
          form: ARENDEFORM,
          kommentar: `    // ⛔ ETT ÄRENDES FILER (0.122.0): platsen ${ARENDE_PREFIX}<grupp>~<inkorgspostens id>. Samma behörighet som en händelses: gruppens medlemskap, tolkat ur platsen,
    // och bara om platsen har exakt den formen (tre delar). Att ärendet finns och ligger i gruppen prövar regeln för posten när den skapas, inte den här.
    // En plats som börjar ${ARENDE_PREFIX} prövas aldrig som en grupp med hela strängen som id.
`,
        }]
      : []),
    ...(platser
      ? [{
          namn: "Plats",
          prefix: PLATS_PREFIX,
          form: PLATSFORM,
          kommentar: `    // ⛔ GRUPPENS EGNA PLATSER (0.155.0, cllp/ops-framework#469): platsen ${PLATS_PREFIX}<grupp>~<id>. Samma behörighet som en händelses och ett ärendes: gruppens medlemskap, tolkat ur platsen,
    // och bara om platsen har exakt den formen (tre delar). Platsen slås inte upp, varken här eller i regeln för posten: gruppen står i id:t. En plats som börjar ${PLATS_PREFIX} prövas aldrig som en grupp
    // med hela strängen som id.
`,
        }]
      : []),
  ];
  // Gruppen vars medlemskap gäller. Ett objekts plats ger sin grupp, allt annat platsen som den är.
  const medlemsplats = objekt.length > 0 ? "opsFilMedlemsplats(gid)" : "gid";
  const handelsefunktioner =
    objekt.length > 0
      ? objekt
          .map((o) => `${o.kommentar}    function opsFilAr${o.namn}(gid) {
      return gid.matches('(?s)${o.prefix}.*');
    }
`)
          .join("") +
        `    function opsFilMedlemsplats(gid) {
      return ${objekt.map((o) => `opsFilAr${o.namn}(gid)`).join(" || ")} ? gid.split('~')[1] : gid;
    }
`
      : "";
  const platsmedlem =
    objekt.length > 0
      ? `${objekt.map((o) => `opsFilAr${o.namn}(gid)
        ? (gid.matches('${regelRegex(o.form)}') && opsFilArMedlem(opsFilMedlemsplats(gid)))
        : `).join("")}opsFilArMitt(gid) ? opsFilMitt(gid) : opsFilArMedlem(gid)`
      : "opsFilArMitt(gid) ? opsFilMitt(gid) : opsFilArMedlem(gid)";
  return profil + gruppbild + `    // ══ Ramverkets biblioteksfiler. GENERERAD, ändra inte för hand ══
    //
    // Medlemskapet är samma uppslag som Firestore: uid, avgränsare, grupp, status aktiv.
    // Posten måste finnas och höra till samma grupp. Objektet raderas av servern när
    // posten försvinner, så en klient inte kan ta bort filen och lämna posten kvar.
    function opsFilHarMedlemskap(gid) {
      return request.auth != null
        && firestore.exists(/databases/(default)/documents/${medlemskap}/$(request.auth.uid + '${MEDLEMSKAPSAVGRANSARE}' + gid));
    }
    function opsFilArMedlem(gid) {
      return opsFilHarMedlemskap(gid)
        && firestore.get(/databases/(default)/documents/${medlemskap}/$(request.auth.uid + '${MEDLEMSKAPSAVGRANSARE}' + gid)).data.status == 'aktiv';
    }
    // ⛔ MITT BIBLIOTEK (0.101.0): platsen ${MITT_PREFIX}<uid> är den inloggades egen. Där läser och skriver bara hen, och bara
    // filer till en post hen själv skrivit. Ingen roll ur memberships gäller där.
    // Grenarna utesluter varandra, samma skäl som i bibliotekets regel för posterna: en plats som ser ut som ${MITT_PREFIX}… prövas aldrig mot memberships.
    function opsFilMitt(gid) {
      return request.auth != null && gid == '${MITT_PREFIX}' + request.auth.uid;
    }
    function opsFilArMitt(gid) {
      return gid.matches('(?s)${MITT_PREFIX}.*');
    }
${handelsefunktioner}    function opsFilPlatsMedlem(gid) {
      return ${platsmedlem};
    }
    function opsFilFarSkriva(gid, postId) {
      return opsFilPlatsMedlem(gid)
        && firestore.exists(/databases/(default)/documents/${samling}/$(postId))
        && firestore.get(/databases/(default)/documents/${samling}/$(postId)).data.groupId == gid
        && (
          firestore.get(/databases/(default)/documents/${samling}/$(postId)).data.skapadAv.uid == request.auth.uid
          || (!opsFilArMitt(gid) && (
            firestore.get(/databases/(default)/documents/${medlemskap}/$(request.auth.uid + '${MEDLEMSKAPSAVGRANSARE}' + ${medlemsplats})).data.roll == 'agare'
            || firestore.get(/databases/(default)/documents/${medlemskap}/$(request.auth.uid + '${MEDLEMSKAPSAVGRANSARE}' + ${medlemsplats})).data.roll == 'admin'
          ))
        );
    }
    match /${grupp}/{groupId}/${postPrefix}/{postId}/{filnamn} {
      allow read: if opsFilPlatsMedlem(groupId);
      allow create, update: if opsFilFarSkriva(groupId, postId)
        // ⛔ LJUD OCH VIDEO HAR VAR SITT TAK (CP 2026-10-18, WAV; 2026-10-19, video): familjernas tak och det allmänna står i FILTAK och
        // MAX_BIBLIOTEKFIL (src/lib/bibliotek.js) och skrivs hit ur dem.
        && ${filtakRegel("request.resource.contentType", "request.resource.size", "\n          ")}
        // ⛔ TEXTFILENS TECKENKODNING (0.153.0, ops-framework#460 punkt 3): text/plain får bära '; charset=utf-8' (lagringsContentType i bibliotek.js). Reglerna ska vara deployade FÖRE klienten.
        && request.resource.contentType.matches('${filContentTypeMonster()}')
        // ⛔ EN HTML-FIL (0.156.0, cllp/ops-framework#472) LADDAS UPP SOM EN BILAGA OCH ÄNDRAS ALDRIG. Utan 'attachment' ritar en direktlänk filen som en sida med dokumentets kod körande utanför den avspärrade rutan, så
        // en HTML-fil utan det nekas. Och ett HTML-objekt skrivs över aldrig: varje version är ett eget objekt (htmldokument.js), och en historik vars filer går att byta ut är ingen historik.
        // ⛔ ETT ZIP-ARKIV (0.234.0) LADDAS OCKSÅ UPP SOM EN BILAGA, så att en direktlänk alltid laddar ned det (BILAGAMIME i bibliotek.js).
        && (!request.resource.contentType.matches('${bilagaContentTypeMonster()}') || (request.resource.contentDisposition != null && request.resource.contentDisposition.matches('${HTML_DISPOSITIONSMONSTER}')))
        // EN RITNING (cllp/lifehub.app#989, steg 3) HAR VERSIONER SOM HTML, och dess objekt skrivs aldrig över av samma skäl (VERSIONERADMIME i bibliotek.js). Den är ingen bilaga: JSON körs inte (BILAGAMIME).
        && (resource == null || !resource.contentType.matches('${versioneradContentTypeMonster()}'));
      allow delete: if false;
    }
`;
}

/**
 * Ett block för en av APPENS samlingar: läs och skriv om du är aktiv medlem i
 * radens grupp.
 *
 * ⛔ `request.resource.data.groupId` PÅ SKRIVNING OCH `resource.data.groupId`
 * PÅ LÄSNING, och båda vid uppdatering. Kontrolleras bara den ena kan en rad
 * FLYTTAS till en grupp man inte är med i, eller ut ur en man är med i, och
 * båda är samma hål från var sitt håll.
 *
 * ⛔ `allow delete: if false`, OCH DET ÄR INTE EN GLÖMSKA (granskningsfynd på
 * #151). Här stod `${skrivvillkor}(resource.data.groupId)`, alltså att en
 * medlem fick radera. Epikens beslut och #136 säger arkivering och aldrig
 * radering, eftersom svaret på "varför försvann den" alltid efterfrågas i
 * efterhand, och ramverkets EGNA samlingar har redan `delete: if false`.
 *
 * Generatorn hade alltså infört den enda raderingsvägen i hela modellen, och
 * den hade kommit in som ett förval ingen valt. Behöver en modul radera ska
 * det vara ett beslut i manifestet med sitt skäl utskrivet.
 *
 * ⛔ INGEN EGEN KONTROLL AV ATT `groupId` FINNS, OCH DET ÄR ETT MUTATIONSFYND.
 * Här stod `request.resource.data.groupId is string` före medlemskapsuppslaget.
 * Svepet tog bort den och emulatorproven stod gröna: en rad utan grupp nekas
 * ändå, eftersom uppslaget då sker mot ett medlemskap som inte finns, och en
 * grupp som inte är en sträng faller på att sökvägen inte går att bygga.
 *
 * Inget värde skiljer de två versionerna åt, alltså kan inget prov göra det
 * heller, och en kontroll som inget prov kan se är ett påstående om skydd.
 * Samma beslut som den borttagna `Array.isArray` i `defineModule` (#135): den
 * togs bort i stället för att få ett prov som inte mäter något.
 *
 * ⛔ `skaparfalt` (0.135.0, lifehub.app#409): namnet på radens skaparstämpel, t.ex. `"skapadAv"`. Med det lägger blocket `opsStampelUtanNyttVia` på både create och update, så att en
 * klient aldrig skriver, tar bort eller byter `via` på stämpeln (en rad som en personlig API-nyckel skrev åt personen bär märket, skrivet av servern). Utan valet är texten byte för byte
 * den förra: `gruppadSamling` prövar inte vad som står INUTI ett fält, så en app som har skapare på sina rader och API-nycklar MÅSTE ange det.
 *
 * @param {string} samling Appens samlingsnamn.
 * @param {{ agareKravsForSkrivning?: boolean, falt?: ReadonlyArray<string> | null, skaparfalt?: string }} [config]
 * @returns {string}
 */
export function gruppadSamling(samling, config = {}) {
  const skaparfalt = config.skaparfalt;
  if (skaparfalt !== undefined && !(typeof skaparfalt === "string" && /^[A-Za-z][A-Za-z0-9]*$/.test(skaparfalt))) {
    throw new Error(`gruppadSamling: skaparfalt ska vara ett fältnamn (bokstäver och siffror), fick ${JSON.stringify(skaparfalt)}. Namnet skrivs in i en regel, och ett annat tecken hade gjort regeln till något annat.`);
  }
  return gruppadSamlingBlock(samling, {
    skrivvillkor: config.agareKravsForSkrivning ? "opsArAgare" : "opsArMedlem",
    falt: config.falt,
    nyckelMedGrupp: false,
    ...(skaparfalt ? { villkor: [`opsStampelUtanNyttVia(request.resource.data, '${skaparfalt}', resource == null ? {} : resource.data)`] } : {}),
  });
}

/**
 * Blocket bakom `gruppadSamling` och `katalogregelfragment`. Internt: skrivrollen och nyckelformen är
 * ramverkets val per samling, inte något ett manifest ska kunna ställa in.
 *
 * @param {string} samling
 * @param {{ skrivvillkor: "opsArMedlem" | "opsArAdmin" | "opsArAgare", falt?: ReadonlyArray<string> | null, nyckelMedGrupp: boolean, villkor?: ReadonlyArray<string> }} config
 *   `villkor` (0.108.0): regeluttryck som gäller ytterligare på raden, vid både skapande och ändring, efter fältlistan. Ett villkor
 *   per element, var och ett ett helt uttryck. Utelämnat eller tomt skrivs ingenting, så att en samling utan villkor får samma
 *   text som förut (provet mot `rules/__fixturer__/genererad.rules` mäter det).
 * @returns {string}
 */
function gruppadSamlingBlock(samling, config) {
  const namn = kontrolleraNamn(samling, "samling");
  const skrivvillkor = config.skrivvillkor;

  /*
   * ⛔ FORMVALIDERINGEN ÄR EN EGEN RAD OCH INTE EN DEL AV VILLKORET, så att en
   * diff mot en handskriven fil visar exakt vad som tillkom. Utelämnas `falt`
   * skrivs raden inte alls: en samling utan deklarerade fält ska få samma block
   * som förut, inte ett block som låser allt ute.
   */
  const falt = Array.isArray(config.falt) ? config.falt : null;
  if (falt && falt.length === 0) {
    throw new Error(
      `gruppadSamling: "${namn}" har en tom fältlista. Det hade genererat keys().hasOnly([]), alltså en regel som avvisar varje rad. Utelämna falt om samlingen inte ska formvalideras.`,
    );
  }
  const faltrad = falt ? `\n        && request.resource.data.keys().hasOnly([${falt.map((f) => `"${f}"`).join(", ")}])` : "";
  /*
   * ⛔ VILLKOREN EFTER FÄLTLISTAN, I SAMMA RAD-GRUPP, så att en diff mot förra versionen visar exakt vilket villkor som tillkom
   * (0.108.0). De gäller både `create` och `update`, eftersom en ändring av ett fält på en befintlig rad är lika
   * mycket ett skrivande som en ny rad. Sedan 0.129.0 bär gruppkalendrarnas dem för de avvecklade fälten.
   */
  const villkorsrad = (config.villkor ?? []).map((v) => `\n        && ${v}`).join("");
  const formrad = faltrad + villkorsrad;
  /*
   * ⛔ NYCKELN BÖRJAR PÅ RADENS EGEN GRUPP (0.33.0, katalogerna). Utan den här raden kunde en admin i
   * grupp A skapa dokumentet `B|uppgift` med `groupId: "A"`: skapelsen släpps in (A är hens grupp),
   * och när grupp B:s admin sedan sparar sin "uppgift" är det en UPPDATERING av en rad vars groupId är
   * A, alltså ett nej. Grupp B kan då aldrig spara den kategorin, och det enda som syns är "Missing or
   * insufficient permissions". Med raden måste nyckeln vara `<radens groupId>|<id>`, samma form som
   * `katalognyckel` bygger. Gruppens id har `ID_FORM` (a-z, 0-9, - och _), och inget av de tecknen
   * betyder något i ett reguljärt uttryck utanför en teckenklass.
   */
  const nyckelrad = config.nyckelMedGrupp
    ? `\n        && id.matches(request.resource.data.groupId + '[${KATALOGAVGRANSARE}][a-z0-9][a-z0-9_-]*')`
    : "";

  return `    match /${namn}/{id} {
      allow read: if opsArMedlem(resource.data.groupId);
      allow create: if ${skrivvillkor}(request.resource.data.groupId)${formrad}${nyckelrad};
      allow update: if ${skrivvillkor}(resource.data.groupId)
        && request.resource.data.groupId == resource.data.groupId${formrad};
      allow delete: if false;
    }
`;
}

/**
 * Hela regelfilen ur modulernas manifest.
 *
 * ══ ⛔ VARFÖR EN GENERATOR OCH INTE EN MALL ATT KOPIERA (#130) ═════════
 *
 * Fas 1 och Fas 2 skrev reglerna för ramverkets egna samlingar för hand, en
 * gång per samling, och de ser likadana ut. Nästa modul med tre samlingar hade
 * betytt tre handskrivna kopior av samma mönster, och arbetsreglernas punkt 2
 * säger en sanning plus en genererad kopia med vakt.
 *
 * ══ ⛔ GENERATORN ERSÄTTER MÖNSTRET, INTE TÄNKANDET ═══════════════════
 *
 * Det appen behöver utöver mönstret skrivs för hand och skickas in som `extra`.
 * Grundarreserven i bolag-ops är ett sådant undantag: den har ett slutdatum och
 * ett skäl, och den hör hemma i appens text, aldrig i generatorn. En generator
 * som bar appens undantag hade blivit en andra plats att leta på när en regel
 * beter sig oväntat.
 *
 * ══ ⛔ RAMVERKET GENERERAR, APPEN COMMITTAR ══════════════════════════
 *
 * Ingen deploy härifrån. Texten går till appens `firestore.rules`, appen
 * granskar diffen och appen deployar. Det är också därför byte-för-byte-vakten
 * mot dagens fil bor i APPENS kedja: där finns båda halvorna. Ramverkets egen
 * vakt bevisar att generatorn är stabil mot sina fixturer, vilket är det enda
 * ramverket kan uttala sig om utan att klona ett annat repo.
 *
 * @param {ReadonlyArray<import("./modul.js").Modul>} moduler Ur `validateModuler`.
 * @param {{ namn?: Samlingsnamn, extra?: string, rot?: string }} [config]
 *   `extra` limmas in efter modulernas block och före catch-allen.
 *   `rot` är sökvägen samlingarna ligger under, förval `databases/{database}/documents`.
 * @returns {string}
 */
export function generateRules(moduler, config = {}) {
  if (!Array.isArray(moduler)) {
    throw new Error(`generateRules: moduler måste vara en lista, inte ${typeof moduler}.`);
  }

  /** @type {Map<string, { modul: string, samling: import("./modul.js").Samling }>} */
  const samlingar = new Map();
  for (const modul of moduler) {
    if (!modul || typeof modul !== "object" || !Array.isArray(modul.samlingar)) {
      throw new Error(
        "generateRules: varje modul måste vara byggd av defineModule. Ett rått manifest kan sakna samlingar, och en regelfil som tyst blir kortare är det farligaste den kan bli.",
      );
    }
    for (const samling of modul.samlingar) {
      /*
       * ⛔ TVÅ MODULER MED SAMMA SAMLING ÄR ETT FEL HÄR OCKSÅ, fast
       * `validateModuler` redan fäller det. Generatorn anropas med en lista
       * någon satt ihop, och två block för samma sökväg gör vilket som gäller
       * till en fråga om ordning i filen.
       */
      const fanns = samlingar.get(samling.namn);
      if (fanns) {
        throw new Error(`generateRules: modulerna "${fanns.modul}" och "${modul.id}" ger båda samlingen "${samling.namn}". Två block för samma sökväg avgörs av ordningen i filen.`);
      }
      samlingar.set(samling.namn, { modul: modul.id, samling });
    }
  }

  /*
   * ⛔ GOLV. En tom lista ger en regelfil där catch-allen är allt, alltså en
   * app där ingenting går att läsa. Det är ett giltigt läge bara om någon
   * uttryckligen ville det, och en generator som tyst producerar den filen ur
   * ett tomt manifest är hur en app slutar fungera utan att något blev rött.
   */
  if (samlingar.size === 0 && !config.extra) {
    throw new Error(
      "generateRules: noll samlingar och ingen extra text. Resultatet hade blivit en regelfil som nekar allt. Skicka in modulerna, eller extra om appen medvetet bara vill ha ramverkets samlingar.",
    );
  }

  const rot = config.rot ?? "databases/{database}/documents";
  const block = [...samlingar.values()].map(({ samling }) =>
    gruppadSamling(samling.namn, { agareKravsForSkrivning: samling.agareKravsForSkrivning, falt: samling.falt }),
  );

  return `rules_version = '2';
service cloud.firestore {
  match /${rot} {
${regelfragment(config.namn)}
${block.join("")}${config.extra ? `${config.extra.replace(/\n*$/, "")}\n\n` : ""}    // ⛔ Allt som inte har ett block ovan nekas. En samling utan regel är en
    // samling ingen kan läsa, och det är rätt utfall: alternativet är att en
    // ny samling är öppen tills någon kommer ihåg att stänga den.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
`;
}

/*
 * ═══════════════════════════════════════════════════════════════════════
 * ⛔ EGET, AVGRÄNSAT BLOCK: KATALOGENS REGELFRAGMENT (#162). Tillagt
 * 2026-09-28. Rör INGET ovanför den här linjen. Ändras katalogens fält
 * (`KATEGORIFALT`, `src/lib/katalog.js`) eller mönstret för en gruppad
 * samling (`gruppadSamling` ovan): ändra där, den här funktionen ärver det
 * automatiskt eftersom den bara binder ihop de två.
 * ═══════════════════════════════════════════════════════════════════════
 */

/**
 * Regelfragmentet för katalogens delade samling(ar): medlem läser, ägare och
 * admin skriver, uppslag på radens `groupId`, nyckeln `groupId|id`.
 *
 * ══ ⛔ VARFÖR EN NAMNGIVEN GENVÄG OCH INTE BARA `gruppadSamling` (#162) ═
 *
 * Ärendet, väg C i cllp/ops-framework#160: katalogerna blir gruppens egna.
 * `gruppadSamling` gör redan precis det en gruppad samling behöver, så den
 * här funktionen inför INGET nytt mönster. Den finns för att binda ihop TVÅ
 * saker som annars är två handskrivna sanningar om samma fält (arbetsreglernas
 * punkt 2): katalogens fältlista `KATEGORIFALT` (`katalog.js`, som
 * `byggKategori` redan vaktar) och regelns `hasOnly`. Utan bindningen hade en
 * app som lade till ett fält i `KATEGORIFALT` behövt komma ihåg att lägga
 * till det HÄR också, och glömde den det syns först som "Missing or
 * insufficient permissions" på nästa kategori som sparas med det nya fältet,
 * exakt den bugklassen #136:s filhuvud beskriver.
 *
 * ⛔ ÄGARE OCH ADMIN SKRIVER, INTE MEDLEM (0.33.0, rollmodellen ur 0.32.0).
 * Katalogen ÄR gruppens konfiguration: en inställningsvy som lägger till eller
 * arkiverar en kategori ändrar vad ALLA i gruppen ser i sina rullgardiner, så en
 * medlem skriver inte. Men den är samma SORTS konfiguration som gruppens
 * utseende och uppgifter (`ADMINGRUPPFALT`), som admin redan får ändra sedan
 * 0.32.0: namn, färg, ikon, ordning, och arkivering som går att ångra och står
 * i ändringsloggen. Det som 0.32.0 lämnade åt ägaren ensam är det STRUKTURELLA,
 * `moduler` (vilka moduler, alltså vilka samlingar och regler som finns) och att
 * arkivera hela gruppen. En kategori är inte strukturell i den meningen: en
 * sort som saknar beteende i koden ritas som reserv tills koden finns (se
 * appens inställningsvy). Före 0.33.0 stod `opsArAgare` här, skrivet innan
 * rollen admin fanns (0.29.0), och det hade gjort admin till en förvaltare som
 * får byta gruppens färg men inte döpa om en händelsetyp.
 *
 * ⛔ NYCKELN LÅSES TILL `groupId|id` VID SKAPELSE, se `gruppadSamlingBlock`.
 *
 * ⛔ FLERA SAMLINGSNAMN I ETT ANROP, EFTERSOM EN APP KAN HA FLER ÄN EN DELAD
 * KATALOG (händelsetyper, statusar, sorter, ...). De delar mönster och fält,
 * inte samlingsnamn. Samma form som `generateRules`, som tar en LISTA moduler
 * i stället för en åt gången.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET/-NAMNEN, av samma skäl som överallt
 * annars här: appen väljer, så en kund senare kan bli ett eget Firebase-
 * projekt utan att den här funktionen ändras.
 *
 * @param {string | readonly string[]} namn Ett eller flera samlingsnamn för katalogens delade samling(ar).
 * @returns {string}
 */
export function katalogregelfragment(namn) {
  const samlingar = (Array.isArray(namn) ? namn : [namn]).map((n) => (typeof n === "string" ? n : ""));
  if (samlingar.length === 0 || samlingar.some((s) => !s.trim())) {
    throw new Error(
      "katalogregelfragment: minst ett samlingsnamn krävs, och inget får vara tomt. Ramverket känner aldrig samlingsnamnet självt, det är appens val.",
    );
  }
  /*
   * ⛔ `[...KATEGORIFALT]`, EN KOPIA. `gruppadSamling` muterar inte sitt
   * `falt`-argument, men en importerad `const`-array som råkar delas rakt av
   * med en framtida anropare som muterar den vore en bugg som visar sig i en
   * helt annan fil. En spridd kopia kostar ingenting och stänger den dörren.
   */
  return samlingar.map((s) => gruppadSamlingBlock(s, { skrivvillkor: "opsArAdmin", falt: [...KATEGORIFALT], nyckelMedGrupp: true })).join("");
}

/**
 * Regelfragmentet för konfigurationens ändringslogg (0.39.0, #188): vem ändrade vad i en grupps katalog.
 *
 * ══ ⛔ VAD SOM GÄLLER, OCH VARFÖR ═══════════════════════════════════════
 *
 *   - LÄSA en loggrad: aktiv medlem i RADENS grupp (`resource.data.groupId`), som katalogen själv.
 *   - SKRIVA en loggrad: den som får ändra katalogen, alltså ägare eller admin i radens grupp (`opsArAdmin`,
 *     samma som `katalogregelfragment`). ⛔ Det måste vara SAMMA villkor: en admin som sparar en kategori skriver
 *     katalograden och loggraden i samma tryck, och ett strängare villkor på loggen låter sparningen gå igenom
 *     medan spåret uteblir. Det var felet i #188: appens handskrivna regel frågade efter appens grupp, så en admin
 *     i en ANNAN grupp fick katalogen ändrad och loggraden nekad.
 *   - VEM: raden bär `av` (skaparstämpeln, `{ uid, namn, typ, kalla }` ur `byggSkapare`), och `av.uid` måste vara den
 *     inloggades uid (#211). ⛔ Loggen säger vem som gjorde en ändring, och utan det villkoret kunde en admin skriva en
 *     rad i en annan persons namn: raden hade påstått något databasen inte kunde stå för. Samma villkor som
 *     `skapadAv.uid == request.auth.uid` i appens övriga samlingar. ⛔ `av` SAKNAS INTE LÄNGRE: en rad utan `av`, med
 *     `av: null` (vad `byggKonfigandring` skriver om anroparen glömmer det) eller med `av` utan uid skapas inte. Det är
 *     ett beslut och inte ett förbiseende: en logg-rad som inte kan peka ut någon är en notis och inte ett spår. Gamla
 *     rader med `av: null` läses vidare (regeln gäller bara `create`).
 *   - FORMEN: `hasOnly` härledd ur `KONFIGLOGGFALT`, och `handelse` ur `KONFIGHANDELSER`, aldrig handskrivna kopior.
 *   - ÄNDRA eller RADERA: aldrig. En logg som går att skriva om är inte ett spår.
 *
 * ⛔ EN RAD UTAN `groupId` SKAPAS INTE. Regelns uppslag på radens grupp kan inte byggas utan fältet, och ett fel i
 * en regel är ett nej. Det är avsiktligt: `byggKonfigandring` kastar utan grupp av samma skäl, så ett tyst förval
 * aldrig skriver en rad åt fel grupp.
 *
 * ⛔ EN FRÅGA UTAN `where: { groupId }` NEKAS, som katalogens. Appens läsning måste filtrera på den aktiva gruppen.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET. Appen skickar in det (`konfiglogg` i bolag-ops). Fragmentet använder
 * `opsArMedlem` och `opsArAdmin` ur `regelfragment()`, alltså ska det limmas in efter det.
 *
 * ⛔ `av` BÄR ALDRIG `via` (0.135.0, lifehub.app#409): en ändring som en personlig API-nyckel gjorde åt personen loggas av servern (Admin SDK) med `av.via = { nyckelId, namn }`. En klient
 *   som skrev fältet kunde påstå att en nyckel gjorde en ändring, så `opsStampelUtanNyttVia` nekar det (och loggen ändras aldrig efteråt). Vyn ritar "Claes-Philip via Byggagent".
 *
 * @param {string} namn Samlingsnamnet för ändringsloggen.
 * @returns {string}
 */
export function konfigloggregelfragment(namn) {
  const samling = kontrolleraNamn(namn, "konfiglogg");
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");

  return `    match /${samling}/{id} {
      allow read: if opsArMedlem(resource.data.groupId);
      allow create: if opsArAdmin(request.resource.data.groupId)
        && request.resource.data.av is map
        && request.resource.data.av.uid == request.auth.uid
        && opsStampelUtanNyttVia(request.resource.data, 'av', {})
        && request.resource.data.keys().hasOnly([${lista(KONFIGLOGGFALT)}])
        && request.resource.data.handelse in [${lista(KONFIGHANDELSER)}];
      allow update, delete: if false;
    }
`;
}

/*
 * ═══════════════════════════════════════════════════════════════════════
 * ⛔ EGET, AVGRÄNSAT BLOCK: SAMTALENS REGELFRAGMENT (0.34.0, #182, #185).
 * Fälten kommer ur `src/lib/samtal.js`. Ändras modellen: ändra där.
 * ═══════════════════════════════════════════════════════════════════════
 */

/**
 * Märket på meddelandet: namn och typ, och inget annat. `dataUrl` får inte ligga här (0.80.0, #300).
 * @returns {string}
 */
function bilagemarkeFunktion() {
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  return `    function opsMeddelandebilagemarke(b) {
      return b is map
        && b.keys().hasOnly([${lista(BILAGEMARKEFALT)}])
        && b.keys().hasAll([${lista(BILAGEMARKEFALT)}])
        && b.typ in [${lista(KOMMENTARBILAGA_TYPER)}]
        && b.namn is string
        && b.namn.size() > 0
        && b.namn.size() <= ${MAX_BILAGENAMN};
    }`;
}

/**
 * Regelns prövning av en bilaga, ur samma konstanter som `kommentarbilagaFel`.
 *
 * ⛔ TVÅ NAMN, ETT UTTRYCK. `handelseregelfragment` och `samtalsregelfragment` limmas in i samma fil. En funktion får inte
 * heta samma sak två gånger, så kommentarerna anropar `opsKommentarbilagaGiltig` och meddelandena `opsMeddelandebilagaGiltig`.
 * Kroppen skrivs här, en gång.
 *
 * ⛔ `tid` BARA PÅ MEDDELANDETS FIL (granskningen av PR 307). Filen i sitt eget dokument bär meddelandets tid, så att
 * Chattinfo kan läsa de nyaste först. Kommentarens bilaga ligger i kommentaren och har ingen egen tid. Utan flaggan är
 * texten ordagrant den som stod här förut, och kommentarernas fixtur består. Tidens typ prövas inte här: bindningen
 * (`opsBundenBilaga`) kräver att den finns och är meddelandets tid, ett heltal nära serverns klocka (`opsNu`). Ett eget
 * `is int` och `tid` i `hasAll` överlevde mutationskörningen, alltså mätte de ingenting.
 *
 * @param {string} funktionsnamn
 * @param {{ tid?: boolean }} [val]
 * @returns {string}
 */
function bilagaRegelfunktion(funktionsnamn, val = {}) {
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const extra = val.tid ? ["tid"] : [];
  return `    function ${funktionsnamn}(b) {
      return b is map
        && b.keys().hasOnly([${lista([...KOMMENTARBILAGAFALT, ...extra])}])
        && b.keys().hasAll([${lista(KOMMENTARBILAGAFALT.slice(0, 4))}])
        && b.typ in [${lista(KOMMENTARBILAGA_TYPER)}]
        && b.dataUrl is string
        && b.dataUrl.size() <= ${MAX_KOMMENTARBILAGA}
        && b.dataUrl.matches('data:' + b.typ + ';base64,.*')
        && b.tecken == b.dataUrl.size()
        && b.namn is string
        && b.namn.size() > 0
        && b.namn.size() <= ${MAX_BILAGENAMN}
        && (!('bredd' in b) || b.bredd is number)
        && (!('hojd' in b) || b.hojd is number);
    }`;
}

/**
 * Avgränsaren i en trådbilagas nyckel som regeltext: en teckenklass för `matches`, och samma tecken som mönster i `split`.
 *
 * ⛔ TECKNET HAMNAR OESCAPAT I TRE SAMMANHANG (granskningen av PR 307). I teckenklassen `[x]` ändrar `]`, `^`, `\` och
 * `-` betydelse. I `split`, som i reglerna tar ett reguljärt uttryck, gör varje metatecken det. I regeltexten står det
 * inom `'...'`. Ett tecken som bryter något av dem hade gett en regel som tyst nekar allt, eller släpper in det den
 * skulle neka. Därför kastar generatorn i stället, och avgränsaren ändras i `BILAGA_TRADSKILJE`, aldrig här.
 *
 * @param {string} t
 * @returns {string} teckenklassen, till exempel `[~]`
 */
export function tradskiljeTeckenklass(t) {
  if (typeof t !== "string" || [...t].length !== 1) throw new Error(`samtalsregelfragment: BILAGA_TRADSKILJE ska vara ett enda tecken, inte ${JSON.stringify(t)}.`);
  if ("]^\\-[.*+?(){}|$/'\"".includes(t) || /\s/.test(t) || /[A-Za-z0-9_]/.test(t)) {
    throw new Error(`samtalsregelfragment: BILAGA_TRADSKILJE ${JSON.stringify(t)} är inte säkert i en teckenklass, i split eller inom '...'. Välj ett tecken som inte är ], ^, \\, -, ett annat metatecken, ett citattecken, blanktecken eller en del av ett id.`);
  }
  return `[${t}]`;
}

/**
 * Regelfragmentet för samtalen: gruppchatten, privata samtal och agentsamtal, med meddelanden och läst-status
 * som undersamlingar.
 *
 * ══ ⛔ VAD SOM GÄLLER, OCH VARFÖR ═══════════════════════════════════════
 *
 *   - LÄSA ett samtal och dess meddelanden: aktiv medlem i samtalets grupp, OCH för `personer` och `agent` en av
 *     deltagarna. En borttagen medlem läser alltså inte ens sina egna privata samtal i gruppen: samtalet hör till
 *     gruppen, och den som lämnat gruppen har lämnat dess samtal. Den andra deltagaren läser vidare.
 *   - SKAPA ett samtal: nyckeln måste vara den härledda (se `samtalsnyckel`), skaparen är en aktiv medlem av typen
 *     `person`, och i ett privat samtal är skaparen en av deltagarna och BÅDA är aktiva medlemmar i gruppen. I
 *     `personer` är båda av typen `person`, i `agent` är den andra av typen `agent`.
 *   - ÄNDRA eller RADERA ett samtal: aldrig. Deltagarna kan inte ändras i efterhand (då hade ett privat samtal
 *     kunnat öppnas för en tredje person som läser allt som redan sagts), och `grupp`/`personer` kan inte bytas.
 *   - SKRIVA ett meddelande: den som får läsa samtalet, `av` är den inloggade, och den inloggade är en medlem av
 *     typen `person`. ⛔ EN KLIENT SKRIVER ALDRIG SOM AGENT: agentens svar (#185) skrivs av servern med Admin SDK,
 *     som går förbi reglerna. Också den som skulle ha agentens inloggning nekas här.
 *   - ÄNDRA eller RADERA ett meddelande: aldrig. Ett meddelande är vad som sades. Kan det skrivas om kan ett svar
 *     i efterhand se ut att svara på något annat än det gjorde, och en radering lämnar inget svar på "vad stod
 *     det?". Samma princip som arkivering i stället för radering överallt annars i ramverket.
 *   - LÄST-STATUS: bara personen själv, och bara i ett samtal hen får läsa.
 *   - TRÅDAR (0.68.0, lifehub.app#60): bara i gruppchatten. Läsa: den som får läsa gruppchatten. Starta: en aktiv
 *     person i gruppen, ur ett meddelande som finns i samma samtal (trådens nyckel ÄR rotmeddelandets id), som sig
 *     själv. Döpa om (lifehub.app#1156, B13): bara den som startade tråden, den som skrev rotmeddelandet och gruppens
 *     admin (`opsFarDopaOmTrad`), som en aktiv person, och bara `namn`. Trådens meddelanden har samtalets form och
 *     samma krav. Aldrig radering. ⛔ EN KLIENT SKRIVER ALDRIG SOM AGENT här heller.
 *
 * ⛔ `tid` OCH `skapad` ÄR MILLISEKUNDER, OCH REGELN JÄMFÖR DEM MED SERVERNS KLOCKA (inom fem minuter). Annars kan
 * en klient skriva ett meddelande "från i går" eller "i morgon", och ett meddelande daterat i framtiden räknas
 * som oläst för alltid. Fem minuter räcker för en telefon vars klocka går fel.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNEN. `medlemskap` måste vara samma namn som skickas till `regelfragment()`,
 * och fragmentet använder dess `opsArMedlem`, alltså ska båda limmas in.
 *
 *   - AGENTENS STATUS (#273, med `status`): läsa som samtalet (i en tråd som tråden), skriva ALDRIG. Statusen skrivs av appens
 *     server med Admin SDK. En klient som kunde skriva den hade kunnat få agenten att se ut att arbeta.
 *   - REAKTIONER (chattens nattskiva, med `reaktioner`): läsa som samtalet (i en tråd som tråden). Skapa: en aktiv person i
 *     samtalet, som sig själv, med en kod ur `REAKTIONSKODER`, nyckeln exakt `mid|uid|kod` ur fälten (`REAKTIONSFALT`), och
 *     meddelandet `mid` finns i samma samtal (i en tråd: i samma tråd). Radera: bara sin egen. Uppdatera: aldrig.
 *   - OMRÖSTNINGAR (cllp/lifehub.app#438 skiva 1, med `omrostningsval` och `omrostningsroster`, bara tillsammans): ett meddelande i
 *     samtalet (inte i en tråd) får bära `omrostning: true`, och då är texten frågan: högst `MAX_FRAGA` tecken utan styrtecken och ingen
 *     bilaga. Alternativen i `<omrostningsval>/{mid|stycke}` (`OMROSTNINGSVALFALT`): läsa som samtalet, skapa som en aktiv person i
 *     samtalet, som sig själv, nu, text 1 till `MAX_ALTERNATIVTEXT` utan styrtecken, nyckeln `mid|` och ett stycke av formen
 *     `OMROSTNINGSVAL_REGEL`, och meddelandet `mid` finns efter batchen och är en omröstning (`getAfter`, så att skaparens alternativ går
 *     i samma batch som frågan). Aldrig ändring eller radering. Rösterna i `<omrostningsroster>/{mid|uid}` (`OMROSTNINGSROSTFALT`): samma
 *     läsning och skapelse, nyckeln exakt `mid|uid` ur fälten, och `val` ett alternativ som finns i SAMMA omröstning. Byta: bara sin egen,
 *     med samma krav, så att bara `val` och `tid` kan ändras (`mid` och `av` är bundna av nyckeln). Radera: bara sin egen. ⛔ Regeln kan inte räkna: taket på alternativ och golvet vid start
 *     prövas av byggaren och vyn (se lib/samtal.js).
 *   - OMNÄMNANDEN (chattens nattskiva, med `omnamnanden: true`): ett meddelande, i samtalet och i en tråd, får bära `namner`, en
 *     lista med 1 till `MAX_NAMNER` olika poster där "alla" bara står ensamt. ⛔ Regeln kan inte loopa och prövar därför formen,
 *     inte att varje uid är medlem: den som läser omnämnandet auktoriserar (`namnda` i lib/samtal.js).
 *   - CITAT (chattens nattskiva, med `citat: true`): ett meddelande i samtalet (inte i en tråd) får bära `svarPa`, id:t på ett
 *     meddelande som finns i SAMMA samtal, och bara när samtalet inte är gruppchatten (där är trådar svaret).
 *   - FÄSTA (chattens nattskiva, med `fasta`): `<fasta>/{mid}` med `FASTFALT`. Läsa som samtalet. Fästa: en aktiv person i
 *     samtalet, som sig själv, ett meddelande som finns i samma samtal (nyckeln ÄR dess id). Lossa: vem som helst av samtalets
 *     aktiva personer. Uppdatera: aldrig.
 *   - BILAGA (0.80.0, #300, med `bilagor: true` och `bilagaSamling`): meddelandet bär märket `{ namn, typ }`
 *     (`opsMeddelandebilagemarke`). Filen, i kommentarernas form, ligger i `<samtal>/{sid}/<bilagaSamling>/{meddelandets id}`
 *     och prövas med `opsMeddelandebilagaGiltig`, med meddelandets `tid`. Filen är bunden till sitt meddelande
 *     (`opsBundenBilaga`, granskningen av PR 307): med `existsAfter` och `getAfter`, som ser läget efter hela batchen, ska
 *     meddelandet finnas, vara skrivet av den inloggade och bära samma namn, typ och tid. Ett svar i en tråd har nyckeln
 *     `<tråd>~<id>` (`bilagenyckel`). Uppdatera och radera: aldrig. Med bilaga får texten vara tom.
 *     Åt andra hållet (granskningen av PR 307): ett meddelande som bär märket ska ha sin fil efter batchen (`existsAfter` på
 *     `opsBilagansFil`) med samma namn och typ som märket (`opsMarketHarFil`), och meddelandets id får inte innehålla `~`,
 *     för då hade filens nyckel aldrig gått att skriva. En fil som läggs till senare på ett eget meddelande som redan bär
 *     märket prövas bara av filens regel, och den släpps in.
 *     Utan nycklarna är meddelandets fält och textkrav desamma som förut. Firebase Storage används inte.
 *   - TYSTA NOTISER (0.80.0, #301, med `tyst`): `<tyst>/{uid}` med `{ tyst: bool }`. Bara personen själv läser och skriver.
 *     Radera: aldrig. Utan nyckeln finns inget sådant block.
 *
 *   - ÄMNEN MED AGENTEN (0.106.0, #386 skiva 2, med `amnen: true`): ett agentsamtal får skapas med en fjärde del i nyckeln,
 *     `<groupId>|<a>|<b>|<ämnesid>` där ämnesid följer `AMNES_REGEL` (`a_` och sedan små bokstäver, siffror och understreck), och då med en frivillig `rubrik`. Ett agentsamtal får uppdateras av
 *     sin person, och bara `rubrik` (text, 1 till `MAX_AMNESRUBRIK` tecken, eller borttagen) och `arkiverad` (bool, eller borttagen).
 *     Gruppchatten och personsamtalen förblir oföränderliga, och ingenting raderas. ⛔ LÄSREGELN ÄNDRAS INTE: `opsFarLasaSamtal`
 *     gäller per dokument och bryr sig inte om nyckelns form, så inga nya `get()` eller `exists()` och ingen ny läsväg.
 *
 *   - PROJEKTENS CHATTAR (0.215.0, cllp/lifehub.app#760 skiva 2, med `projekt: true`): ett samtal med `slag: "projekt"` och nyckeln `<groupId>|projekt|<tagg>`, där taggen följer
 *     projektets form (`PROJEKTTAGGFORM` i lib/gast.js). Inga deltagare: varje aktiv medlem i gruppen läser och skriver, som i gruppchatten (`opsFarLasaSamtal`). Skapas av en person i
 *     gruppen, som sig själv, nu. Ändras och raderas aldrig. ⛔ PROJEKTETS GÄSTER LÄSER INTE HÄR: en gäst har inget konto i Firestore och når chatten bara genom servern
 *     (`createGastService`, som läser inbjudan i varje anrop). ⛔ INGA TRÅDAR: `opsIGruppchatten` släpper fortfarande bara in gruppchatten. Citat (`citat: true`) gäller utanför
 *     gruppchatten, alltså också här. ⛔ Regeln vet inte om projektet finns: chatten är gruppens rum, och en tagg utan projekt ger ett rum ingen hittar till (appen öppnar det bara från projektets sida).
 *
 * ⛔ VARJE NY UNDERSAMLING ÄR EN NY NYCKEL, UTAN FÖRVAL (`tradar` 0.68.0, `status` #273). En app som inte skickar nyckeln får
 * byte för byte samma regeltext som innan nyckeln fanns, och det mäts mot fixturerna i `rules/__fixturer__/`.
 *
 * @param {{ samtal?: string, meddelanden?: string, last?: string, tradar?: string, status?: string, vackutfall?: string, reaktioner?: string, omrostningsval?: string, omrostningsroster?: string, omnamnanden?: boolean, citat?: boolean, fasta?: string, bilagor?: boolean, bilagaSamling?: string, tyst?: string, amnen?: boolean, projekt?: boolean, flera?: boolean, medlemskap?: string, direkt?: boolean }} [namn]
 * @returns {string}
 */
export function samtalsregelfragment(namn = {}) {
  const samtal = kontrolleraNamn(namn.samtal ?? "samtal", "samtal");
  const meddelanden = kontrolleraNamn(namn.meddelanden ?? "meddelanden", "meddelanden");
  const last = kontrolleraNamn(namn.last ?? "last", "last");
  /*
   * ⛔ TRÅDARNA ÄR FRIVILLIGA OCH HAR INGET FÖRVAL (0.68.0, granskningen av PR 268, BÖR 1). Ramverket känner aldrig ett
   * samlingsnamn själv, och en app som inte skickar `tradar` får EXAKT samma regeltext som i 0.67.0, byte för byte (provet
   * mot `rules/__fixturer__/samtalsregelfragment-0.67.0.rules`). Ett förval hade gett varje app nya regler vid en ompinning
   * som ingen bad om.
   */
  const tradar = namn.tradar === undefined ? null : kontrolleraNamn(namn.tradar, "tradar");
  const status = namn.status === undefined ? null : kontrolleraNamn(namn.status, "status");
  // ⛔ Väckningens utfall (cllp/lifehub.app#1543): utan namnet är texten byte för byte den förra.
  const vackutfall = namn.vackutfall === undefined ? null : kontrolleraNamn(namn.vackutfall, "vackutfall");
  const reaktioner = namn.reaktioner === undefined ? null : kontrolleraNamn(namn.reaktioner, "reaktioner");
  // ⛔ OMRÖSTNINGARNA (cllp/lifehub.app#438): två samlingar och ett val, utan förval. Utan dem är texten byte för byte den förra.
  const omrostningsval = namn.omrostningsval === undefined ? null : kontrolleraNamn(namn.omrostningsval, "omrostningsval");
  const omrostningsroster = namn.omrostningsroster === undefined ? null : kontrolleraNamn(namn.omrostningsroster, "omrostningsroster");
  if (Boolean(omrostningsval) !== Boolean(omrostningsroster)) throw new Error("samtalsregelfragment: omrostningsval och omrostningsroster ges tillsammans, eller inte alls. Alternativ utan röster är ingen omröstning.");
  const fasta = namn.fasta === undefined ? null : kontrolleraNamn(namn.fasta, "fasta");
  const bilagaSamling = namn.bilagaSamling === undefined ? null : kontrolleraNamn(namn.bilagaSamling, "bilagaSamling");
  const tyst = namn.tyst === undefined ? null : kontrolleraNamn(namn.tyst, "tyst");
  // ⛔ KAN 7: ett namn som är samma som en annan undersamling hade lagt två regler på samma väg. Samma prövning som källan gör.
  undersamlingskrock({ meddelanden, last, tradar, status, vackutfall, reaktioner, omrostningsval, omrostningsroster, fasta, bilagaSamling, tyst }, "samtalsregelfragment");
  if (namn.omnamnanden !== undefined && typeof namn.omnamnanden !== "boolean") throw new Error("samtalsregelfragment: omnamnanden är true eller utelämnat.");
  const omnamnanden = namn.omnamnanden === true;
  // ⛔ Meddelandets fält: modellens tre, och `namner` bara när appen slagit på omnämnandena. Utan dem är raden densamma som förut.
  if (namn.citat !== undefined && typeof namn.citat !== "boolean") throw new Error("samtalsregelfragment: citat är true eller utelämnat.");
  const citat = namn.citat === true;
  if (namn.amnen !== undefined && namn.amnen !== true) throw new Error("samtalsregelfragment: amnen är true eller utelämnat.");
  const amnen = namn.amnen === true;
  if (namn.projekt !== undefined && namn.projekt !== true) throw new Error("samtalsregelfragment: projekt är true eller utelämnat.");
  const projekt = namn.projekt === true;
  if (namn.flera !== undefined && namn.flera !== true) throw new Error("samtalsregelfragment: flera är true eller utelämnat.");
  const flera = namn.flera === true;
  // Taggens form i regelns `matches`, som är en hel matchning: ankarna tas bort ur ramverkets uttryck, så att formen har ETT hem.
  const projekttagg = PROJEKTTAGGFORM.source.replace(/^\^/, "").replace(/\$$/, "");
  if (namn.bilagor !== undefined && namn.bilagor !== true) throw new Error("samtalsregelfragment: bilagor är true eller utelämnat.");
  const bilagor = namn.bilagor === true;
  // ⛔ Namnet kommer utifrån. Ett förval hade gett varje app en ny undersamling vid en ompinning som ingen bad om.
  if (bilagor && !bilagaSamling) throw new Error("samtalsregelfragment: bilagor: true kräver bilagaSamling, samlingsnamnet för filerna. Ramverket väljer det inte.");
  if (!bilagor && bilagaSamling) throw new Error("samtalsregelfragment: bilagaSamling kräver bilagor: true.");
  // Trådens meddelanden: utan `svarPa` (citat finns bara utanför gruppchatten, och trådar bara i den).
  const meddelandefalt = omnamnanden ? [...MEDDELANDEFALT, NAMNERFALT] : [...MEDDELANDEFALT];
  // ⛔ `omrostning` bara på samtalets meddelanden, inte på trådens: en omröstning i en tråd finns inte i skiva 1.
  const samtalsfaltlista = [...meddelandefalt, ...(citat ? [SVARPAFALT] : []), ...(omrostningsval ? [OMROSTNINGFALT] : [])];
  const namnervillkor = (omnamnanden ? "\n          && opsGiltigaNamner(request.resource.data)" : "") + (citat ? "\n          && opsGiltigtSvarPa(sid, request.resource.data)" : "") + (omrostningsval ? "\n          && opsGiltigOmrostning(request.resource.data)" : "");
  const tradnamnervillkor = omnamnanden ? "\n            && opsGiltigaNamner(request.resource.data)" : "";
  const medlemskap = kontrolleraNamn(namn.medlemskap ?? "memberships", "medlemskap");
  const A = SAMTALSAVGRANSARE;
  // ⛔ DIREKTSAMTALEN (cllp/lifehub.app#946 skiva 1, med `direkt: true`): två personer utan gemensam grupp, nyckeln `~direkt|<a>|<b>`. Deltagarna läses ur nyckeln och inte ur ett uppslag, så att
  // reglerna inte blir tyngre att kompilera (cllp/lifehub.app#949). Utan nyckeln är texten byte för byte den förra.
  if (namn.direkt !== undefined && namn.direkt !== true) throw new Error("samtalsregelfragment: direkt är true eller utelämnat.");
  const direkt = namn.direkt === true;
  // Den inloggade skriver som en person i samtalet: i en grupps samtal en aktiv person i gruppen, i ett direktsamtal en av de två i nyckeln.
  const somPerson = direkt ? "opsSomPersonISamtalet(sid)" : "opsArAktivTyp(request.auth.uid, get(opsSamtalet(sid)).data.groupId, 'person')";
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const utanDeltagare = SAMTALSFALT.filter((f) => f !== "deltagare");

  // ⛔ Versionsraden nämner bara det appen slagit på, så att en app utan de nya nycklarna får samma text som förut.
  const version = ["0.34.0", ...(tradar ? ["trådar 0.68.0"] : []), ...(status ? ["agentens status"] : []), ...(vackutfall ? ["väckningens utfall"] : []), ...(reaktioner ? ["reaktioner"] : []), ...(omrostningsval ? ["omröstningar"] : []), ...(omnamnanden ? ["omnämnanden"] : []), ...(citat ? ["citat"] : []), ...(fasta ? ["fästa"] : []), ...(bilagor ? ["bilagor"] : []), ...(tyst ? ["tysta notiser"] : []), ...(amnen ? ["ämnen"] : []), ...(projekt ? ["projekt 0.215.0"] : []), ...(flera ? ["flera #1492"] : [])].join(", ");
  // ⛔ Utan `bilagor` är de två raderna ordagrant de som stod här förut, så fixturen för 0.67.0 består.
  // Med `bilagor` prövas MÄRKET på meddelandet. Filens `dataUrl` prövas på bilagedokumentet, inte här.
  // ⛔ MÄRKET HAR SIN FIL, OCH ID:T KAN BÄRA EN (granskningen av PR 307). Ett märke utan fil hade gett en bubbla som säger
  // "Bilagan går inte att visa" för alltid, och ett id med `~` hade gett en fil vars nyckel regeln läser som ett trådsvar.
  // `nyckel` är regeluttrycket för filens nyckel: `mid` i samtalet, `tid + '~' + mid` i en tråd.
  const texttak = (/** @type {string} */ indrag, /** @type {string} */ nyckel) => (bilagor
    ? `${indrag}&& (request.resource.data.text.size() > 0 || 'bilaga' in request.resource.data)\n${indrag}&& request.resource.data.text.size() <= ${MAX_MEDDELANDE}\n${indrag}&& (!('bilaga' in request.resource.data) || opsMeddelandebilagemarke(request.resource.data.bilaga))\n${indrag}&& (!('bilaga' in request.resource.data) || opsMarketHarFil(sid, ${nyckel}, request.resource.data.bilaga))\n${indrag}&& !mid.matches('.*${skiljeklass}.*')`
    : `${indrag}&& request.resource.data.text.size() > 0\n${indrag}&& request.resource.data.text.size() <= ${MAX_MEDDELANDE}`);
  const meddelandefaltRegel = bilagor ? [...meddelandefalt, "bilaga"] : meddelandefalt;
  const samtalsfaltRegel = bilagor ? [...samtalsfaltlista, "bilaga"] : samtalsfaltlista;
  // ⛔ FILEN ÄR BUNDEN TILL SITT MEDDELANDE (granskningen av PR 307). Utan bindningen kunde vem som helst i samtalet lägga
  // en fil på vilket id som helst, också på någon annans meddelande, och märkets typ behövde inte vara filens. `getAfter`
  // ser läget efter hela batchen, alltså meddelandet som skrivs i samma anrop. Ett svar i en tråd har trådens id först i
  // nyckeln (`bilagenyckel`), annars hade regeln inte hittat meddelandet. Utan `tradar` finns bara den enkla nyckeln.
  const S = BILAGA_TRADSKILJE;
  const skiljeklass = bilagor ? tradskiljeTeckenklass(S) : "";
  const bilagansVag = tradar
    ? `nyckel.split('${S}').size() == 1
        ? /databases/$(database)/documents/${samtal}/$(sid)/${meddelanden}/$(nyckel)
        : /databases/$(database)/documents/${samtal}/$(sid)/${tradar}/$(nyckel.split('${S}')[0])/${meddelanden}/$(nyckel.split('${S}')[1])`
    : `/databases/$(database)/documents/${samtal}/$(sid)/${meddelanden}/$(nyckel)`;
  const bindningsfunktion = `    // Bilagans meddelande (granskningen av PR 307): nyckeln är meddelandets id, eller trådens id och meddelandets id.
    function opsBilagansMeddelande(sid, nyckel) {
      return ${bilagansVag};
    }

    // Meddelandets fil (granskningen av PR 307): samma nyckel åt andra hållet.
    function opsBilagansFil(sid, nyckel) {
      return /databases/$(database)/documents/${samtal}/$(sid)/${bilagaSamling}/$(nyckel);
    }

    // Märket har sin fil efter batchen, med samma namn och typ: samma jämförelse som opsBundenBilaga, åt andra hållet.
    // Utan den kunde ett nytt meddelande ta över en fil som saknar meddelande, under ett annat namn eller en annan typ.
    // En läsning (#312): filen läses en gång, med let, i stället för existsAfter och två getAfter.
    function opsMarketHarFil(sid, nyckel, b) {
      let f = getAfter(opsBilagansFil(sid, nyckel));
      return f != null && f.data.namn == b.namn && f.data.typ == b.typ;
    }

    // Filen hör till ett meddelande som finns efter batchen, som den inloggade skrev, med samma namn, typ och tid.
    function opsBundenBilaga(sid, nyckel, d) {
      return ${tradar ? `nyckel.split('${S}').size() <= 2` : `nyckel.split('${S}').size() == 1`}
        && existsAfter(opsBilagansMeddelande(sid, nyckel))
        && getAfter(opsBilagansMeddelande(sid, nyckel)).data.av == request.auth.uid
        && getAfter(opsBilagansMeddelande(sid, nyckel)).data.bilaga.namn == d.namn
        && getAfter(opsBilagansMeddelande(sid, nyckel)).data.bilaga.typ == d.typ
        && getAfter(opsBilagansMeddelande(sid, nyckel)).data.tid == d.tid;
    }`;
  // ⛔ ÄMNEN (0.106.0, #386): en gren till i nyckeln och en uppdatering av två fält. Utan nyckeln är texten byte för byte densamma.
  // Avgränsaren står i en teckenklass i `split`, eftersom `split` tar ett reguljärt uttryck och "|" ensamt är ett alternativ.
  const fleraMedlem = (/** @type {number} */ i) =>
    `(d.deltagare.size() <= ${i} || (opsArAktivPersonEllerAgent(d.deltagare[${i}], d.groupId) && !d.deltagare[${i}].matches('.*[${SAMTALSAVGRANSARE}].*') && sid.split('[${SAMTALSAVGRANSARE}]')[${i + 2}] == d.deltagare[${i}]${i > 0 ? ` && d.deltagare[${i - 1}] < d.deltagare[${i}]` : ""}))`;
  const flerafunktioner = flera
    ? `    // (#1492) Ett samtal med tre eller fler: nyckeln är gruppen, "flera" och de sorterade uid:na. Regeln kan inte joina, så varje plats prövas för sig.
    // En läsning per deltagare: person eller agent, inte två opsArAktivTyp som läser samma medlemskap två gånger.
    function opsArAktivPersonEllerAgent(uid, gid) {
      let m = get(opsMedlemskapFor(uid, gid));
      return uid is string
        && m != null
        && m.data.status == 'aktiv'
        && (m.data.typ == 'person' || m.data.typ == 'agent');
    }

    function opsFleraNyckel(sid, d) {
      return d.deltagare is list
        && d.deltagare.size() >= ${MIN_FLERA_DELTAGARE}
        && d.deltagare.size() <= ${MAX_FLERA_DELTAGARE}
        && sid.split('[${SAMTALSAVGRANSARE}]').size() == d.deltagare.size() + 2
        && sid.split('[${SAMTALSAVGRANSARE}]')[0] == d.groupId
        && sid.split('[${SAMTALSAVGRANSARE}]')[1] == '${FLERASAMTAL}'
        && ${Array.from({ length: MAX_FLERA_DELTAGARE }, (_, i) => fleraMedlem(i)).join("\n        && ")};
    }

    function opsGiltigtSamtalsnamn(d) {
      return !('rubrik' in d) || (d.rubrik is string && d.rubrik.size() > 0 && d.rubrik.size() <= ${MAX_AMNESRUBRIK} && !d.rubrik.matches('^\\\\s.*') && !d.rubrik.matches('.*\\\\s$'));
    }

    // Deltagarna byter namn. Gruppchatt, projektchatt och tvåmannasamtal gör det inte via den här vägen.
    function opsFleraNamnandring(fore, d) {
      return opsInloggad()
        && fore.slag == '${FLERASAMTAL}'
        && request.auth.uid in fore.deltagare
        && opsArAktivTyp(request.auth.uid, fore.groupId, 'person')
        && d.diff(fore).affectedKeys().hasOnly(["rubrik"])
        && opsGiltigtSamtalsnamn(d);
    }

`
    : "";
  const amnesfunktioner = amnen
    ? `    // Ämnen med agenten (0.106.0): nyckeln är paret, och för ett ämne paret och ett ämnesid. Bara ett ämne bär rubrik vid skapelsen.
    function opsSamtalsnyckelMedAmne(sid, d) {
      return (sid == d.groupId + '${A}' + d.deltagare[0] + '${A}' + d.deltagare[1] && !('rubrik' in d))
        || (d.slag == 'agent'
          && sid.split('[${A}]').size() == 4
          && sid == d.groupId + '${A}' + d.deltagare[0] + '${A}' + d.deltagare[1] + '${A}' + sid.split('[${A}]')[3]
          && sid.split('[${A}]')[3].matches('${AMNES_REGEL}')
          && opsGiltigAmnesrubrik(d));
    }

    // En ämnesrubrik: saknas (den härledda gäller) eller text inom taket.
    function opsGiltigAmnesrubrik(d) {
      return !('rubrik' in d) || (d.rubrik is string && d.rubrik.size() > 0 && d.rubrik.size() <= ${MAX_AMNESRUBRIK});
    }

    // Personen i ett agentsamtal ändrar rubrik och arkiv, inget annat. Gruppchatten och personsamtalen ändras aldrig.
    function opsAmnesandring(fore, d) {
      return opsInloggad()
        && fore.slag == 'agent'
        && request.auth.uid in fore.deltagare
        && opsArAktivTyp(request.auth.uid, fore.groupId, 'person')
        && d.diff(fore).affectedKeys().hasOnly([${lista(AMNESFALT)}])
        && opsGiltigAmnesrubrik(d)
        && (!('arkiverad' in d) || d.arkiverad is bool);
    }

`
    : "";
  const bilagefunktion = bilagor ? `${bilagemarkeFunktion()}\n\n${bilagaRegelfunktion("opsMeddelandebilagaGiltig", { tid: true })}\n\n${bindningsfunktion}\n\n` : "";
  const R = SAMTALSAVGRANSARE;
  const citatfunktion = citat
    ? `    // Citat (chattens nattskiva): saknas, eller ett meddelande i samma samtal, och aldrig i gruppchatten.
    function opsGiltigtSvarPa(sid, d) {
      return !('${SVARPAFALT}' in d) || (d.${SVARPAFALT} is string
        && get(opsSamtalet(sid)).data.slag != '${GRUPPSAMTAL}'
        && exists(/databases/$(database)/documents/${samtal}/$(sid)/${meddelanden}/$(d.${SVARPAFALT})));
    }

`
    : "";
  const namnerfunktion = omnamnanden
    ? `    // Omnämnanden (chattens nattskiva): saknas, eller 1 till ${MAX_NAMNER} olika strängar, och "${NAMNER_ALLA}" bara ensamt.
    // Regeln kan inte loopa: listan blir en sträng och tillbaka. join gör ett tal till text och vägrar ett objekt, så bara en
    // lista av strängar utan komma kommer tillbaka lika. Längden är taket för ${MAX_NAMNER} uid om ${MAX_UIDLANGD} tecken med kommatecken.
    function opsGiltigaNamner(d) {
      return !('${NAMNERFALT}' in d) || (d.${NAMNERFALT} is list
        && d.${NAMNERFALT}.size() > 0 && d.${NAMNERFALT}.size() <= ${MAX_NAMNER}
        && d.${NAMNERFALT}.join(',').size() <= ${MAX_NAMNER * MAX_UIDLANGD + MAX_NAMNER - 1}
        && d.${NAMNERFALT}.join(',').split(',') == d.${NAMNERFALT}
        && !('' in d.${NAMNERFALT})
        && d.${NAMNERFALT}.toSet().size() == d.${NAMNERFALT}.size()
        && (!('${NAMNER_ALLA}' in d.${NAMNERFALT}) || d.${NAMNERFALT}.size() == 1));
    }

`
    : "";
  const reaktionsfunktion = reaktioner
    ? `    // En reaktion (chattens nattskiva): fälten, koden ur listan, som sig själv, nu, och nyckeln exakt mid|uid|kod ur fälten.
    function opsGiltigReaktion(rid, d) {
      return d.keys().hasOnly([${lista(REAKTIONSFALT)}])
        && d.mid is string && d.av == request.auth.uid
        && d.kod in [${lista(REAKTIONSKODER)}]
        && rid == d.mid + '${R}' + d.av + '${R}' + d.kod
        && opsNu(d.tid);
    }

`
    : "";
  const reaktionsblock = reaktioner
    ? `

      // Reaktioner (chattens nattskiva): en per person, meddelande och kod. Bara sin egen raderas, ingen uppdateras.
      match /${reaktioner}/{rid} {
        allow read: if opsISamtal(sid);
        allow create: if opsISamtal(sid)
          && ${somPerson}
          && opsGiltigReaktion(rid, request.resource.data)
          && exists(/databases/$(database)/documents/${samtal}/$(sid)/${meddelanden}/$(request.resource.data.mid));
        allow delete: if opsISamtal(sid) && resource.data.av == request.auth.uid;
        allow update: if false;
      }`
    : "";
  // ⛔ OMRÖSTNINGARNA (cllp/lifehub.app#438 skiva 1). Formen och taken kommer ur lib/samtal.js. `(?s)` så att också en radbrytning fångas.
  // ⛔ OCKSÅ C1, NOLLBREDDSTECKEN OCH RIKTNINGSMARKERINGAR (granskningen av PR 566). Byggaren nekar dem (`DOLDA_TECKEN`), men en klient förbi
  // byggaren hade annars kunnat skriva ett alternativ med U+202E som vänder texten i kortet, eller två alternativ som ser likadana ut.
  // Sammanfogaren U+200D släpps in, som i byggaren: emoji som 👩‍👩‍👧 består av den.
  const STYR = "'(?s).*[\\x00-\\x1f\\x7f-\\x9f\\\\x{200b}\\\\x{200c}\\\\x{200e}\\\\x{200f}\\\\x{202a}-\\\\x{202e}\\\\x{2060}-\\\\x{2064}\\\\x{2066}-\\\\x{2069}\\\\x{feff}].*'";
  const omrostningsfunktioner = omrostningsval
    ? `    // En omröstning (#438): frågan är texten, en rad utan styrtecken inom taket, och ingen bilaga.
    function opsGiltigOmrostning(d) {
      return !('${OMROSTNINGFALT}' in d) || (d.${OMROSTNINGFALT} == true
        && d.text is string && d.text.size() <= ${MAX_FRAGA}
        && !d.text.matches(${STYR})
        && !('bilaga' in d));
    }

    // Meddelandet mid i samtalet sid är en omröstning, efter batchen: skaparens alternativ skrivs i samma batch som frågan.
    function opsArOmrostning(sid, mid) {
      let m = getAfter(/databases/$(database)/documents/${samtal}/$(sid)/${meddelanden}/$(mid));
      return m != null && m.data.get('${OMROSTNINGFALT}', false) == true;
    }

    // Ett alternativ (#438): fälten, som sig själv, nu, texten inom taket utan styrtecken, och nyckeln mid|stycke.
    function opsGiltigtOmrostningsval(vid, d) {
      return d.keys().hasOnly([${lista(OMROSTNINGSVALFALT)}])
        && d.av == request.auth.uid
        && d.mid is string
        && d.text is string && d.text.trim().size() > 0 && d.text.size() <= ${MAX_ALTERNATIVTEXT}
        && !d.text.matches(${STYR})
        && vid.split('[${R}]').size() == 2 && vid.split('[${R}]')[0] == d.mid
        && vid.split('[${R}]')[1].matches('${OMROSTNINGSVAL_REGEL}')
        && opsNu(d.tid);
    }

    // En röst (#438): fälten, som sig själv, nu, nyckeln exakt mid|uid, och valet ett alternativ som finns i samma omröstning.
    function opsGiltigOmrostningsrost(sid, rid, d) {
      return d.keys().hasOnly([${lista(OMROSTNINGSROSTFALT)}])
        && d.av == request.auth.uid
        && d.mid is string
        && rid == d.mid + '${R}' + d.av
        && d.val is string && d.val.split('[${R}]').size() == 2 && d.val.split('[${R}]')[0] == d.mid
        && exists(/databases/$(database)/documents/${samtal}/$(sid)/${omrostningsval}/$(d.val))
        && opsNu(d.tid);
    }

`
    : "";
  const omrostningsblock = omrostningsval
    ? `

      // Omröstningens alternativ (#438): vem som helst av samtalets personer lägger till. Aldrig ändring eller radering.
      match /${omrostningsval}/{vid} {
        allow read: if opsISamtal(sid);
        allow create: if opsISamtal(sid)
          && ${somPerson}
          && opsGiltigtOmrostningsval(vid, request.resource.data)
          && opsArOmrostning(sid, request.resource.data.mid);
        allow update, delete: if false;
      }

      // Omröstningens röster (#438): en per person och omröstning. Bara sin egen byts och bara sin egen tas bort.
      // Vid ett byte bär formen skyddet: nyckeln är mid|av och av är den inloggade, så en annans rad går inte att skriva, och mid och av
      // kan inte ändras. Bara valet och tiden är kvar. En egen rad för ägaren eller för diffen hade inte kunnat ses falla (regel 4).
      match /${omrostningsroster}/{rid} {
        allow read: if opsISamtal(sid);
        allow create: if opsISamtal(sid)
          && ${somPerson}
          && opsGiltigOmrostningsrost(sid, rid, request.resource.data)
          && opsArOmrostning(sid, request.resource.data.mid);
        allow update: if opsISamtal(sid)
          && ${somPerson}
          && opsGiltigOmrostningsrost(sid, rid, request.resource.data);
        allow delete: if opsISamtal(sid)
          && resource.data.av == request.auth.uid;
      }`
    : "";
  const tradfunktioner = tradar
    ? `    // Gruppchatten s, och den inloggade får läsa den (0.68.0). Trådar finns bara här.
    function opsIGruppchatten(sid) {
      return opsISamtal(sid) && get(opsSamtalet(sid)).data.slag == '${GRUPPSAMTAL}';
    }

    // En aktiv person i gruppchatten s: den som får starta och skriva i en tråd. Döpa om får bara den opsFarDopaOmTrad släpper in.
    function opsPersonIGruppchatten(sid) {
      return opsIGruppchatten(sid) && ${somPerson};
    }

    // Den som får döpa om tråden t (cllp/lifehub.app#1156, B13): den som startade den, den som skrev rotmeddelandet och gruppens admin.
    // Före den här regeln fick alla i gruppchatten döpa om, och en tråd kunde byta namn under den som startade den.
    function opsFarDopaOmTrad(sid, tid, t) {
      return t.skapadAv == request.auth.uid
        || get(/databases/$(database)/documents/${samtal}/$(sid)/${meddelanden}/$(tid)).data.av == request.auth.uid
        || opsArAdmin(get(opsSamtalet(sid)).data.groupId);
    }

    // Ett trådnamn: saknas (det härledda gäller) eller text inom taket.
    function opsGiltigtTradnamn(d) {
      return !('namn' in d) || (d.namn is string && d.namn.size() > 0 && d.namn.size() <= ${MAX_TRADNAMN});
    }

`
    : "";
  // Agentens status (#273): bara läsning, servern skriver. Under en tråd läser den som får läsa tråden.
  const vackutfallsblock = vackutfall
    ? `

      // Väckningens utfall (cllp/lifehub.app#1543): bara servern skriver (Admin SDK).
      match /${vackutfall}/{dok} {
        allow read: if opsISamtal(sid);
        allow write: if false;
      }`
    : "";
  const statusblock = status
    ? `

      // Agentens status (#273): bara servern skriver (Admin SDK).
      match /${status}/{dok} {
        allow read: if opsISamtal(sid);
        allow write: if false;
      }`
    : "";
  const fastblock = fasta
    ? `

      // Fästa meddelanden (chattens nattskiva): nyckeln är meddelandets id. Samtalets personer lossar, ingen uppdaterar.
      match /${fasta}/{mid} {
        allow read: if opsISamtal(sid);
        allow create: if opsISamtal(sid)
          && ${somPerson}
          && request.resource.data.keys().hasOnly([${lista(FASTFALT)}])
          && request.resource.data.av == request.auth.uid
          && opsNu(request.resource.data.tid)
          && exists(/databases/$(database)/documents/${samtal}/$(sid)/${meddelanden}/$(mid));
        allow delete: if opsISamtal(sid)
          && ${somPerson};
        allow update: if false;
      }`
    : "";
  const tradreaktioner = reaktioner && tradar
    ? `

        match /${reaktioner}/{rid} {
          allow read: if opsIGruppchatten(sid);
          allow create: if opsPersonIGruppchatten(sid)
            && opsGiltigReaktion(rid, request.resource.data)
            && exists(/databases/$(database)/documents/${samtal}/$(sid)/${tradar}/$(tid)/${meddelanden}/$(request.resource.data.mid));
          allow delete: if opsIGruppchatten(sid) && resource.data.av == request.auth.uid;
          allow update: if false;
        }`
    : "";
  const tradstatus = status && tradar
    ? `

        match /${status}/{dok} {
          allow read: if opsIGruppchatten(sid);
          allow write: if false;
        }`
    : "";
  const tradvackutfall = vackutfall && tradar
    ? `

        match /${vackutfall}/{dok} {
          allow read: if opsIGruppchatten(sid);
          allow write: if false;
        }`
    : "";
  const tradblock = tradar
    ? `

      // Trådar (0.68.0): nyckeln är rotmeddelandets id i samma samtal.
      match /${tradar}/{tid} {
        allow read: if opsIGruppchatten(sid);
        allow create: if opsPersonIGruppchatten(sid)
          && exists(/databases/$(database)/documents/${samtal}/$(sid)/${meddelanden}/$(tid))
          && request.resource.data.keys().hasOnly([${lista(TRADFALT)}])
          && request.resource.data.skapadAv == request.auth.uid
          && opsNu(request.resource.data.skapad)
          && opsGiltigtTradnamn(request.resource.data);
        allow update: if opsPersonIGruppchatten(sid)
          && opsFarDopaOmTrad(sid, tid, resource.data)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(["namn"])
          && opsGiltigtTradnamn(request.resource.data);
        allow delete: if false;

        match /${meddelanden}/{mid} {
          allow read: if opsIGruppchatten(sid);
          allow create: if opsPersonIGruppchatten(sid)
            && exists(/databases/$(database)/documents/${samtal}/$(sid)/${tradar}/$(tid))
            && request.resource.data.keys().hasOnly([${lista(meddelandefaltRegel)}])${tradnamnervillkor}
            && request.resource.data.av == request.auth.uid
            && request.resource.data.text is string
${texttak("            ", `tid + '${S}' + mid`)}
            && opsNu(request.resource.data.tid);
          allow update, delete: if false;
        }${tradstatus}${tradvackutfall}${tradreaktioner}
      }`
    : "";
  const bilageblock = bilagaSamling
    ? `

      // Bilagor (0.80.0, #300): filen i sitt eget dokument, bunden till sitt meddelande. Aldrig uppdatering eller radering.
      match /${bilagaSamling}/{nyckel} {
        allow read: if opsISamtal(sid);
        allow create: if opsISamtal(sid)
          && ${somPerson}
          && opsMeddelandebilagaGiltig(request.resource.data)
          && opsBundenBilaga(sid, nyckel, request.resource.data);
        allow update, delete: if false;
      }`
    : "";
  const tystblock = tyst
    ? `

      // Tysta notiser (0.80.0, #301): en rad per person. Bara den egna läses och skrivs. Aldrig radering.
      match /${tyst}/{uid} {
        allow read: if request.auth != null && request.auth.uid == uid && opsISamtal(sid);
        allow create, update: if request.auth != null && request.auth.uid == uid && opsISamtal(sid)
          && request.resource.data.keys().hasOnly(["tyst"])
          && request.resource.data.tyst is bool;
        allow delete: if false;
      }`
    : "";

  return `    // ══ Ramverkets samtal (${version}). GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, samtalsregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.

    function opsMedlemskapFor(uid, gid) {
      return /databases/$(database)/documents/${medlemskap}/$(uid + '${A}' + gid);
    }

    // Aktiv medlem av en viss typ (person eller agent). exists före get, samma skäl som opsHarMedlemskap.
    function opsArAktivTyp(uid, gid, typ) {
      return exists(opsMedlemskapFor(uid, gid))
        && get(opsMedlemskapFor(uid, gid)).data.status == 'aktiv'
        && get(opsMedlemskapFor(uid, gid)).data.typ == typ;
    }

    // Får den inloggade läsa samtalet s (dess data)?
    function opsFarLasaSamtal(s) {
      return ${direkt ? `(s.slag == 'direkt' && request.auth.uid in s.deltagare) || ` : ""}opsArMedlem(s.groupId) && (s.slag == '${GRUPPSAMTAL}'${projekt ? ` || s.slag == '${PROJEKTSAMTAL}'` : ""} || request.auth.uid in s.deltagare);
    }
${direkt ? `
    // Ett direktsamtal (#946): \`${DIREKTSAMTAL}${A}<a>${A}<b>\`. Ingen grupp, och deltagarna står i nyckeln.
    function opsArDirektsid(sid) {
      return sid.split('[${A}]').size() == 3 && sid.split('[${A}]')[0] == '${DIREKTSAMTAL}';
    }

    function opsSomPersonISamtalet(sid) {
      return opsArDirektsid(sid)
        ? request.auth.uid == sid.split('[${A}]')[1] || request.auth.uid == sid.split('[${A}]')[2]
        : opsArAktivTyp(request.auth.uid, get(opsSamtalet(sid)).data.groupId, 'person');
    }
` : ""}
    function opsSamtalet(sid) {
      return /databases/$(database)/documents/${samtal}/$(sid);
    }

    function opsISamtal(sid) {
      return opsInloggad() && exists(opsSamtalet(sid)) && opsFarLasaSamtal(get(opsSamtalet(sid)).data);
    }

    // En tid i millisekunder nära serverns klocka.
${nuRegelfunktion("opsNu")}

${tradfunktioner}${reaktionsfunktion}${omrostningsfunktioner}${namnerfunktion}${citatfunktion}${bilagefunktion}${amnesfunktioner}${flerafunktioner}    // Ett nytt samtal: nyckeln härledd, skaparen en person i gruppen, i ett privat samtal båda aktiva medlemmar.
    function opsNyttSamtal(sid, d) {
      return opsInloggad()
        && d.skapadAv == request.auth.uid
        && d.groupId is string${direkt ? `
        && !d.groupId.matches('~.*')` : ""}
        && opsNu(d.skapad)
        && opsArAktivTyp(request.auth.uid, d.groupId, 'person')
        && (
          (d.slag == '${GRUPPSAMTAL}'
            && d.keys().hasOnly([${lista(utanDeltagare)}])
            && sid == d.groupId + '${A}${GRUPPSAMTAL}')${projekt ? `
          || (d.slag == '${PROJEKTSAMTAL}'
            && d.keys().hasOnly([${lista(utanDeltagare)}])
            && sid.split('[${A}]').size() == 3
            && sid == d.groupId + '${A}${PROJEKTSAMTAL}${A}' + sid.split('[${A}]')[2]
            && sid.split('[${A}]')[2].matches('${projekttagg}'))` : ""}
          || ((d.slag == 'personer' || d.slag == 'agent')
            && d.keys().hasOnly([${lista(amnen ? [...SAMTALSFALT, "rubrik"] : SAMTALSFALT)}])
            && d.deltagare is list && d.deltagare.size() == 2
            && d.deltagare[0] is string && d.deltagare[1] is string
            && d.deltagare[0] < d.deltagare[1]
            && !d.deltagare[0].matches('.*[${A}].*') && !d.deltagare[1].matches('.*[${A}].*')
            && request.auth.uid in d.deltagare
            && ${amnen ? `opsSamtalsnyckelMedAmne(sid, d)` : `sid == d.groupId + '${A}' + d.deltagare[0] + '${A}' + d.deltagare[1]`}
            && (d.slag == 'personer'
              ? opsArAktivTyp(d.deltagare[0], d.groupId, 'person') && opsArAktivTyp(d.deltagare[1], d.groupId, 'person')
              : opsArAktivTyp(d.deltagare[0], d.groupId, 'agent') || opsArAktivTyp(d.deltagare[1], d.groupId, 'agent')))${flera ? `
          || (d.slag == '${FLERASAMTAL}'
            && d.keys().hasOnly([${lista([...SAMTALSFALT, "rubrik"])}])
            && request.auth.uid in d.deltagare
            && opsFleraNyckel(sid, d)
            && opsGiltigtSamtalsnamn(d))` : ""}
        );
    }

    match /${samtal}/{sid} {
      allow read: if opsInloggad() && opsFarLasaSamtal(resource.data);
      allow create: if opsNyttSamtal(sid, request.resource.data);
      ${amnen || flera ? `allow update: if ${[amnen ? "opsAmnesandring(resource.data, request.resource.data)" : null, flera ? "opsFleraNamnandring(resource.data, request.resource.data)" : null].filter(Boolean).join(" || ")};
      allow delete: if false;` : "allow update, delete: if false;"}

      match /${meddelanden}/{mid} {
        allow read: if opsISamtal(sid);
        allow create: if opsISamtal(sid)
          && request.resource.data.keys().hasOnly([${lista(samtalsfaltRegel)}])${namnervillkor}
          && request.resource.data.av == request.auth.uid
          && ${somPerson}
          && request.resource.data.text is string
${texttak("          ", "mid")}
          && opsNu(request.resource.data.tid);
        allow update, delete: if false;
      }

      match /${last}/{uid} {
        allow read: if request.auth != null && request.auth.uid == uid && opsISamtal(sid);
        allow create, update: if request.auth != null && request.auth.uid == uid && opsISamtal(sid)
          && request.resource.data.keys().hasOnly([${lista(LASTFALT)}])
          && request.resource.data.lastTill is int;
        allow delete: if false;
      }${tradblock}${statusblock}${vackutfallsblock}${reaktionsblock}${omrostningsblock}${fastblock}${bilageblock}${tystblock}
    }
`;
}

/*
 * ═══════════════════════════════════════════════════════════════════════
 * ⛔ EGET, AVGRÄNSAT BLOCK: KALENDRARNAS REGELFRAGMENT (0.36.0, #179 F0).
 * Fälten, färgerna, taken och datumformerna kommer ur `src/lib/kalendrar.js`. Ändras modellen: ändra där.
 * ═══════════════════════════════════════════════════════════════════════
 */

/**
 * Ett JavaScript-uttryck som ett regeluttryck: utan ankare (reglernas `matches` kräver alltid hela strängen) och med
 * `[0-9]` i stället för `\d`. ⛔ HÄRLEDD UR SAMMA UTTRYCK SOM `byggKalenderpost` PRÖVAR MED, inte skrivet en gång till:
 * två uttryck för "ett datum" hade glidit isär första gången det ena rättades (arbetsreglernas punkt 2).
 * @param {RegExp} r @returns {string}
 */
const regeluttryck = (r) => r.source.replace(/^\^/, "").replace(/\$$/, "").replace(/\\d/g, "[0-9]");

/**
 * Delningarnas block och funktionen `opsKalenderDeladMedMig` (0.154.0, cllp/lifehub.app#485). Bara med `kalenderdelningar`; se `kalenderregelfragment`.
 * Formerna och platserna kommer ur `lib/kalenderdelning.js`, så modellen och regeln inte kan glida isär.
 * @param {string} samling @param {string} idMonster @param {string} medlemskap Medlemskapens samling, samma som till `regelfragment()`.
 * @returns {string}
 */
function delningsblock(samling, idMonster, medlemskap) {
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const uid = regelRegex(DELNINGSUID_FORM);
  const a = KALENDERDELNING_AVGRANSARE;
  return `    // ⛔ DELNINGEN AV EN EGEN KALENDER, BARA LÄSNING (0.154.0, cllp/lifehub.app#485). En rad per delning, nyckeln härledd ur fälten:
    // {agare}${a}{kalenderId}${a}${KALENDERDELNING_PERSON}{uid} för en person och {agare}${a}{kalenderId}${a}${KALENDERDELNING_GRUPP} för gruppen (högst en grupp per kalender).
    // ⛔ KOSTNADEN, RÄKNAD SOM FIRESTORE RÄKNAR (mätt i emulatorn 2026-10-29): varje par av anrop och dokument räknas en gång, exists och get på samma dokument
    // som två, och taket är tio. Kalenderns läsning gör högst sex: exists på personens rad, exists och get på gruppens rad, exists och get på den läsandes
    // medlemskap, get på ägarens medlemskap. Posternas läsning gör ett till, get på kalendern (dess arkivering): högst sju av tio, oavsett hur många som fått den.
    // exists FÖRE get, som i opsHarMedlemskap: ett get på något som inte finns är ett fel, inte ett nej. Ägarens medlemskap har bara get: det fanns när gruppen
    // fick delningen (create kräver det), och ett medlemskap tas aldrig bort av en klient; finns det inte är ett fel ett nej, vilket är rätt utfall.
    function opsKalenderdelningen(agare, kid, plats) {
      return /databases/$(database)/documents/${samling}/$(agare + '${a}' + kid + '${a}' + plats);
    }

    // Gruppens delning gäller den som är aktiv medlem i gruppen som PERSON (en agent läser sin data genom servern, aldrig genom en gruppdelning),
    // och bara så länge ägaren själv är aktiv medlem i gruppen: den som lämnar gruppen slutar dela med den (granskningen av PR 468).
    function opsKalenderGruppensLasare(agare, gid) {
      return opsArMedlem(gid)
        && opsMedlemskapet(gid).data.typ == 'person'
        && get(/databases/$(database)/documents/${medlemskap}/$(agare + '${MEDLEMSKAPSAVGRANSARE}' + gid)).data.status == 'aktiv';
    }

    function opsKalenderDeladMedMig(agare, kid) {
      return opsInloggad()
        && (exists(opsKalenderdelningen(agare, kid, '${KALENDERDELNING_PERSON}' + request.auth.uid))
          || (exists(opsKalenderdelningen(agare, kid, '${KALENDERDELNING_GRUPP}'))
            && opsKalenderGruppensLasare(agare, get(opsKalenderdelningen(agare, kid, '${KALENDERDELNING_GRUPP}')).data.groupId)));
    }

    // Ägaren delar en egen kalender som finns och inte är arkiverad. Exakt en mottagare: en person (aldrig ägaren själv) eller en grupp där ägaren är aktiv
    // medlem som person. Nyckeln måste vara den som fälten ger, så att regeln ovan hittar raden och samma delning inte kan stå två gånger.
    function opsKalenderdelningGiltig(did, d) {
      return d.keys().hasOnly([${lista(KALENDERDELNINGFALT)}])
        && d.agare == request.auth.uid
        && d.agare.matches('${uid}')
        && d.kalenderId is string
        && d.kalenderId.matches('${idMonster}')
        && d.kalenderId.size() <= ${MAX_KALENDERID}
        && exists(opsMinKalender(d.agare, d.kalenderId))
        && get(opsMinKalender(d.agare, d.kalenderId)).data.get('arkiverad', false) != true
        && (('person' in d
            && !('groupId' in d)
            && d.person is string
            && d.person.matches('${uid}')
            && d.person != d.agare
            && did == d.agare + '${a}' + d.kalenderId + '${a}${KALENDERDELNING_PERSON}' + d.person)
          || ('groupId' in d
            && !('person' in d)
            && d.groupId is string
            && d.groupId.matches('${idMonster}')
            && d.groupId.size() <= ${MAX_DELNINGSGRUPP}
            && opsArMedlem(d.groupId)
            && opsMedlemskapet(d.groupId).data.typ == 'person'
            && did == d.agare + '${a}' + d.kalenderId + '${a}${KALENDERDELNING_GRUPP}'));
    }

    // Ägarens egen rad, ur nyckeln: dess första del är ägaren, och create kräver att den är den inloggade. Det gör att ägaren kan fråga efter och ta bort en rad som
    // redan är borta (två flikar, ett dubbeltryck) utan att regeln läser resource.data på något som inte finns. split tar ett reguljärt uttryck, därav [|].
    function opsKalenderdelningEgen(did) {
      return did.split('[${a}]')[0] == request.auth.uid;
    }

    match /${samling}/{did} {
      allow read: if opsInloggad()
        && (opsKalenderdelningEgen(did)
          || resource.data.agare == request.auth.uid
          || resource.data.get('person', null) == request.auth.uid
          || ('groupId' in resource.data && opsArMedlem(resource.data.groupId)
            && opsMedlemskapet(resource.data.groupId).data.typ == 'person'));
      allow create: if opsInloggad() && opsKalenderdelningGiltig(did, request.resource.data);
      allow update: if opsInloggad() && resource.data.agare == request.auth.uid
        && opsKalenderdelningGiltig(did, request.resource.data);
      allow delete: if opsInloggad() && opsKalenderdelningEgen(did);
    }

`;
}

/**
 * Regelfragmentet för kalendrarna: gruppens kalendrar, mina kalendrar och posterna i mina kalendrar.
 *
 * ══ ⛔ VAD SOM GÄLLER, OCH VARFÖR ═══════════════════════════════════════
 *
 *   - GRUPPENS KALENDRAR: exakt katalogens block (medlem läser, ägare och admin skriver, nyckeln `groupId|id`, aldrig
 *     radering), med kalenderns fält (`KALENDERFALT`). Samma motor som typerna, alltså samma regel.
 *     ⛔ (0.129.0, cllp/lifehub.app#303 och #307) `githubEtikett` är BORTTAGET ur modellen: kalendern väljs på ärendet, inte via en
 *     etikett. Regeln tillåter det inte och kräver det inte. Men en rad som sparades under 0.108.0 till 0.128.0 kan bära fältet, och
 *     en regel som nekade varje skrivning av den raden hade gjort kalendern till en rad ingen kan ändra: en rad som REDAN har fältet får
 *     därför skrivas om med det OFÖRÄNDRAT (`AVVECKLADE_KALENDERFALT`). Det går inte att sätta det på en rad som saknar det, och inte
 *     att ändra värdet. En skrivning utan fältet tar bort det.
 *     ⛔ ORDNINGEN MELLAN REGELDEPLOYEN OCH KLIENTEN SPELAR INGEN ROLL DEN HÄR GÅNGEN (mätt i emulatorn, `kalendrar.test.mjs`): en ny klient
 *     skriver aldrig fältet och de gamla reglerna släpper in en rad utan det, och en äldre klient som skriver en NY etikett mot de nya
 *     reglerna nekas, vilket är avsikten.
 *   - MINA KALENDRAR: bara ägaren läser och skriver, nyckeln är radens `id`, namnet är en sträng med tak och färgen en
 *     av de sex. Aldrig radering: en kalender arkiveras, och posterna i den finns kvar och går att flytta.
 *   - POSTERNA I MINA KALENDRAR: bara ägaren. Kalendern måste finnas bland ÄGARENS kalendrar och inte vara arkiverad,
 *     titeln har tak, `heldag` avgör formen på `start` och `slut`, och `slut` är aldrig före `start`.
 *     ⛔ EN POST FÅR RADERAS AV SIN ÄGARE, till skillnad från allt annat i ramverket. Skälet till "arkivering, aldrig
 *     radering" är att någon annan frågar "varför försvann den" i efterhand. En privat post har ingen annan läsare.
 *
 * ⛔ INGEN ANNAN LÄSER NÅGON ANNANS KALENDER, UTOM DEN SOM FÅTT EN DELNING (0.154.0). Inte en gruppmedlem, inte en admin. Utan `kalenderdelningar` är
 * texten byte för byte den som 0.153.0 skrev, och då läser bara ägaren.
 *
 * ══ ⛔ DELNINGEN, BARA LÄSNING (0.154.0, cllp/lifehub.app#485, `lib/kalenderdelning.js`) ═══════════════════════════
 *
 * Med `kalenderdelningar` (appens samlingsnamn) läggs ett block för delningarna till, och läsningen av en av mina kalendrar och dess poster släpps in för den som
 * fått en delning av just den kalendern:
 *   - DELNINGEN, SKAPA OCH ÄNDRA: bara ägaren (`agare` är den inloggade), bara för en egen kalender som finns och inte är arkiverad, med nyckeln härledd ur fälten
 *     (`{agare}|{kalenderId}|person~{uid}` eller `{agare}|{kalenderId}|grupp`) och exakt de fyra fälten. En person är ett uid i `DELNINGSUID_FORM` och aldrig
 *     ägaren själv. En grupp kräver att ägaren är aktiv medlem i den, som en person (`typ == 'person'`): man delar inte in i en grupp man inte är med i. Att ändra
 *     en delning är att byta gruppen; personen och kalendern står i nyckeln och kan inte ändras.
 *   - DELNINGEN, LÄSA: ägaren, personen som fått den, och en aktiv medlem i gruppen som fått den, som person (inte en agent). En fråga måste begränsa `agare`,
 *     `person` eller `groupId`.
 *   - DELNINGEN, RADERA: bara ägaren. Det är "Sluta dela".
 *   - KALENDERN OCH POSTERNA, LÄSA: ägaren som förut, ELLER den som har en delning av kalendern (`opsKalenderDeladMedMig`): en rad för personen, eller gruppens
 *     rad, ett aktivt medlemskap i den gruppen som PERSON och att ÄGAREN fortfarande är aktiv medlem i den (den som lämnar gruppen slutar dela med den). En fråga
 *     efter posterna måste begränsa `kalenderId`, annars kan regeln inte bevisa vilken delning den gäller och frågan nekas: ingen sveper en annans alla poster.
 *     ⛔ POSTERNA I EN ARKIVERAD KALENDER LÄSES INTE AV MOTTAGAREN (granskningen av PR 468). Kalenderns eget dokument går fortfarande att läsa, med flit: mottagaren
 *     ser då att den är arkiverad och raden försvinner ur listan (`deladKalenderTillVal` svarar `null`), i stället för att en levande läsning dör på ett nej
 *     som inte säger varför. Namn och färg är det enda den visar, och det hade mottagaren redan.
 *   - KALENDERN OCH POSTERNA, SKRIVA: bara ägaren, oförändrat. Den som fått en delning skriver ingenting.
 *
 * ⛔ KOSTNADEN ÄR FAST OCH MÄTT (regel 13, ADR-020). Firestore räknar varje par av anrop och dokument en gång (exists och get på samma dokument är två) och taket är
 * tio, mätt i emulatorn 2026-10-29. Kalenderns läsning gör högst sex, posternas högst sju (se kommentaren i blocket), aldrig ett
 * per grupp eller per mottagare. Det är skälet till att en kalender delas med högst en grupp: med en lista hade varje grupp kostat ett uppslag till, och en
 * gruppmedlem hade inte kunnat FRÅGA efter delningarna alls (mätt i emulatorn, se `lib/kalenderdelning.js`).
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNEN. `anvandare` måste vara samma namn som skickas till `regelfragment()`, och
 * fragmentet använder dess `opsInloggad`, `opsArMedlem`, `opsMedlemskapet` och `opsArAdmin`, alltså ska båda limmas in.
 *
 * @param {{ anvandare?: string, gruppkalendrar?: string, minaKalendrar?: string, kalenderposter?: string, kalenderdelningar?: string, medlemskap?: string }} [namn]
 *   `medlemskap` (0.154.0) är medlemskapens samling, samma som till `regelfragment()`, förval `memberships`. Den används bara med `kalenderdelningar`.
 * @returns {string}
 */
export function kalenderregelfragment(namn = {}) {
  const anvandare = kontrolleraNamn(namn.anvandare ?? "users", "anvandare");
  const gruppkalendrar = kontrolleraNamn(namn.gruppkalendrar ?? "gruppkalendrar", "gruppkalendrar");
  const minaKalendrar = kontrolleraNamn(namn.minaKalendrar ?? "minaKalendrar", "minaKalendrar");
  const kalenderposter = kontrolleraNamn(namn.kalenderposter ?? "kalenderposter", "kalenderposter");
  const kalenderdelningar = namn.kalenderdelningar === undefined ? null : kontrolleraNamn(namn.kalenderdelningar, "kalenderdelningar");
  const medlemskap = kontrolleraNamn(namn.medlemskap ?? GRUNDSAMLINGAR.medlemskap, "medlemskap");
  // ⛔ DELNINGARNA HAR EN EGEN SAMLING (granskningen av PR 468): inte en av kalendrarnas, inte medlemskapens och inte någon av ramverkets grundsamlingar, varken med
  // förvalt namn eller med det namn appen skickat. Ett block för delningar på `memberships` hade lagt en andra regel på medlemskapen, och Firestore läser regler med "eller".
  const upptagna = new Set([anvandare, gruppkalendrar, minaKalendrar, kalenderposter, medlemskap, ...Object.values(GRUNDSAMLINGAR)]);
  if (kalenderdelningar && upptagna.has(kalenderdelningar)) {
    throw new Error(`kalenderregelfragment: kalenderdelningar "${kalenderdelningar}" krockar med en annan samling (${[...upptagna].join(", ")}). Delningarna har en egen samling.`);
  }
  const lista = (/** @type {readonly (string|number)[]} */ f) => f.map((x) => (typeof x === "number" ? String(x) : `"${x}"`)).join(", ");
  const datum = regeluttryck(DATUMFORM);
  const tidpunkt = regeluttryck(TIDPUNKTSFORM);
  const idMonster = regelRegex(ID_FORM);
  /*
   * ⛔ `id` LAGRAS INTE PÅ RADEN (rättat 0.37.0). 0.36.0 krävde `request.resource.data.id == kid`, alltså att nyckeln
   * också stod som ett fält. Det är samma uppgift två gånger (arbetsreglernas punkt 2), och det gick dessutom inte att
   * skriva: ramverkets egen Firestore-adapter tar `id` ur datan och gör det till dokumentets nyckel (`create`,
   * `src/data/firestore.js`), så varje skrivning genom `createKalenderkalla` hade nekats. Det syntes inte i 0.36.0
   * eftersom regelproven skrev med `setDoc` direkt och ingen klient skrev ännu. Mätt i `rules/__tests__/kalenderhantering.test.mjs`,
   * som skriver genom adaptern och är röd mot 0.36.0:s regel.
   */
  const utanId = (/** @type {readonly string[]} */ f) => f.filter((x) => x !== "id");
  /*
   * ⛔ DE AVVECKLADE FÄLTEN (0.129.0, `AVVECKLADE_KALENDERFALT`) STÅR I `hasOnly`, MEN BARA SOM EN RAD SOM REDAN BÄR DEM FÅR BEHÅLLA DEM
   * OFÖRÄNDRADE. Hade de utelämnats ur listan nekades varje skrivning av en gammal rad som bär `githubEtikett` (en uppdatering som
   * rör ett annat fält skickar ju fältet med), och hade de tillåtits fritt vore borttagningen ett påstående och inget mer.
   * ⛔ `resource != null` FÖRST: vid `create` finns ingen befintlig rad, och uttrycket ska vara falskt där och inte ett fel.
   * Fältet är då bara tillåtet om det saknas i det som skrivs, alltså kan ingen ny rad skapas med det.
   */
  const avvecklade = AVVECKLADE_KALENDERFALT.map(
    (f) => `(!('${f}' in request.resource.data)
          || (resource != null && '${f}' in resource.data
            && request.resource.data.${f} == resource.data.${f}))`,
  );

  return `    // ══ Ramverkets kalendrar (0.37.0). GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, kalenderregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.

${gruppadSamlingBlock(gruppkalendrar, { skrivvillkor: "opsArAdmin", falt: [...KALENDERFALT, ...AVVECKLADE_KALENDERFALT], nyckelMedGrupp: true, villkor: avvecklade })}
    function opsMinKalender(uid, kid) {
      return /databases/$(database)/documents/${anvandare}/$(uid)/${minaKalendrar}/$(kid);
    }

    // ⛔ TAK FÖR MINA KALENDRAR OCH DERAS POSTER (0.153.0, cllp/ops-framework#463). Mätt i emulatorn före rättelsen: ett id på 1 400 tecken, ett id med versaler och blanksteg och en
    // \`ikon\` på 900 kB släpptes in, och ett fält av fel sort (en lista i \`beskrivning\`, vars \`size()\` är antalet element) gick förbi längdprövningen. Ingenting läcker, men en person kunde fylla sina
    // egna dokument utan gräns. Id:t prövas bara vid \`create\`: ett dokument som redan finns kan inte byta id, och ett nej på dess ändring hade låst ute ägaren. De valfria fälten prövas bara när de finns
    // (\`!('x' in d) || ...\`): byggaren fyller i \`false\` för ett sanningsvärde som utelämnas, men en rad skriven på annat sätt kan sakna dem, och ett utvärderingsfel på ett saknat fält är ett nej.
    // ⛔ FÄRGEN ÄR EN KULÖR ELLER EN ÄLDRE TON (0.238.0, cllp/lifehub.app#882): \`kulor:0\` till \`kulor:359\` utan inledande nollor, samma mönster som
    // \`GRUPPKULOR_FORM\` i ramverket, eller en av de sex tonerna som tal. Tonerna läses vidare och skrivs aldrig om.
    function opsMinKalenderGiltig(d) {
      return d.keys().hasOnly([${lista(utanId(MINKALENDERFALT))}])
        && d.namn is string
        && d.namn.size() > 0
        && d.namn.size() <= ${MAX_KALENDERNAMN}
        && (d.farg in [${lista(KALENDERFARGER)}] || (d.farg is string && d.farg.matches('${regelRegex(GRUPPKULOR_FORM)}')))
        && (!('ikon' in d) || (d.ikon is string && d.ikon.size() <= ${MAX_KALENDERIKON} && d.ikon.matches('${idMonster}')))
        && (!('ordning' in d) || d.ordning is number)
        && (!('forvald' in d) || d.forvald is bool)
        && (!('iFlodet' in d) || d.iFlodet is bool)
        && (!('arkiverad' in d) || d.arkiverad is bool);
    }

    function opsKalenderpostGiltig(uid, d) {
      return d.keys().hasOnly([${lista(utanId(KALENDERPOSTFALT))}])
        && d.kalenderId is string
        && exists(opsMinKalender(uid, d.kalenderId))
        && get(opsMinKalender(uid, d.kalenderId)).data.get('arkiverad', false) != true
        && d.titel is string
        && d.titel.size() > 0
        && d.titel.size() <= ${MAX_POSTTITEL}
        && d.get('beskrivning', '') is string
        && d.get('beskrivning', '').size() <= ${MAX_POSTBESKRIVNING}
        && d.get('plats', '') is string
        && d.get('plats', '').size() <= ${MAX_POSTPLATS}
        && d.get('blockerar', false) is bool
        && d.heldag is bool
        && d.start is string
        && d.slut is string
        && ((d.heldag == true
            && d.start.matches('${datum}')
            && d.slut.matches('${datum}'))
          || (d.heldag == false
            && d.start.matches('${tidpunkt}')
            && d.slut.matches('${tidpunkt}')))
        && d.slut >= d.start;
    }

${kalenderdelningar ? delningsblock(kalenderdelningar, idMonster, medlemskap) : ""}    match /${anvandare}/{uid}/${minaKalendrar}/{kid} {
      allow read: if opsInloggad() && request.auth.uid == uid${kalenderdelningar ? "\n        || opsKalenderDeladMedMig(uid, kid)" : ""};
      allow create: if opsInloggad() && request.auth.uid == uid
        && kid.matches('${idMonster}')
        && kid.size() <= ${MAX_KALENDERID}
        && opsMinKalenderGiltig(request.resource.data);
      allow update: if opsInloggad() && request.auth.uid == uid
        && opsMinKalenderGiltig(request.resource.data);
      allow delete: if false;
    }

    match /${anvandare}/{uid}/${kalenderposter}/{pid} {
${
  kalenderdelningar
    ? `      allow read: if opsInloggad() && request.auth.uid == uid
        || (opsKalenderDeladMedMig(uid, resource.data.kalenderId)
          && get(opsMinKalender(uid, resource.data.kalenderId)).data.get('arkiverad', false) != true);
      allow delete: if opsInloggad() && request.auth.uid == uid;`
    : "      allow read, delete: if opsInloggad() && request.auth.uid == uid;"
}
      allow create: if opsInloggad() && request.auth.uid == uid
        && pid.matches('${idMonster}')
        && pid.size() <= ${MAX_KALENDERID}
        && opsKalenderpostGiltig(uid, request.resource.data);
      allow update: if opsInloggad() && request.auth.uid == uid
        && opsKalenderpostGiltig(uid, request.resource.data);
    }
`;
}

/*
 * ═══════════════════════════════════════════════════════════════════════
 * ⛔ EGET, AVGRÄNSAT BLOCK: HÄNDELSEMODELLENS REGELFRAGMENT (0.37.0, #179 F3).
 * Svaren och fälten ramverket läser på appens händelser kommer ur `src/lib/handelsemodell.js`. Ändras modellen: ändra där.
 * ═══════════════════════════════════════════════════════════════════════
 */

/**
 * Regelfragmentet för händelsemodellen: svaren Kommer, Kanske och Kommer inte, och en funktion appen anropar i sitt eget
 * händelseblock för ramverkets fält (`kalenderId`, `slutDatum`, `kravSvar`).
 *
 * ══ ⛔ VAD SOM GÄLLER, OCH VARFÖR ═══════════════════════════════════════
 *
 *   - SVAR, LÄSA: aktiv medlem i händelsens grupp. Sammanställningen "3 kommer, 1 kommer inte" är gruppens, och vem som
 *     svarat vad är inte hemligt för den som ska planera efter det.
 *   - SVAR, SKRIVA: BARA PERSONEN SJÄLV (`{uid}` i sökvägen är den inloggade), bara en aktiv medlem i händelsens grupp,
 *     och bara när händelsen kräver svar (`kravSvar == true`). Ett svar på en händelse som inte frågar är ett svar ingen
 *     läser, och en admin som svarar åt någon annan är precis det "bara personen själv" finns för.
 *   - SVAR, ÄNDRA: samma villkor. Man får ändra sig.
 *   - SVAR, RADERA: aldrig. "Har inte svarat" och "svarade men tog tillbaka" är olika saker, och en radering gör dem lika.
 *   - `opsHandelsefaltGiltiga(ny, fore)`: appen anropar den i sitt `create` (med `{}` som `fore`) och sitt `update` (med
 *     `resource.data`). `kalenderId` ska vara en av GRUPPENS kalendrar, i samma grupp som händelsen, och inte arkiverad.
 *     ⛔ KALENDERN PRÖVAS BARA NÄR `kalenderId` ÄNDRAS. Annars hade en kalender som arkiveras efteråt gjort varje gammal
 *     händelse i den omöjlig att arkivera eller rätta, samma fälla som #481 beskrev för appens egna fält.
 *   - ⛔ `via` PÅ `skapadAv` (0.135.0, lifehub.app#409): `opsHandelsefaltGiltiga` nekar en klient som skriver ett `via` på händelsens skapare, och en som tar bort eller byter ett som
 *     redan står där (`opsStampelUtanNyttVia`). En händelse som en personlig API-nyckel skapade åt personen bär märket, skrivet av servern. Ändrar en person en annan sak på händelsen
 *     (rubriken, datumet) är stämpeln oförändrad och släpps igenom.
 *   - ⛔ KOMMENTARER: `skapadAv` bär aldrig `via` från en klient (`create`), och en kommentar ändras aldrig. En kommentar en nyckel skrev åt personen bär märket, skrivet av servern.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNEN. `handelser` är APPENS samling, `svar` är undersamlingens namn, och
 * `gruppkalendrar` måste vara samma namn som till `kalenderregelfragment()`. Fragmentet använder `opsInloggad` och
 * `opsArMedlem` ur `regelfragment()`, alltså ska det limmas in efter det.
 *
 *   - KOMMENTARER (0.48.0, #232, beslut 0002), LÄSA: aktiv medlem i händelsens grupp, som svaren.
 *   - KOMMENTARER, SKRIVA: aktiv medlem, bara i eget namn (`skapadAv.uid == request.auth.uid`), exakt fältlista
 *     (`KOMMENTARFALT`), texten 1 till `MAX_HANDELSEKOMMENTAR` tecken och `skapad` en ISO-tid.
 *   - KOMMENTARER, BILAGA (0.73.0, bolag-ops#570): frivilligt fält `bilaga` med inkorgens form (`KOMMENTARBILAGAFALT`), typen i
 *     `KOMMENTARBILAGA_TYPER`, data-URL:en med samma typ och högst `MAX_KOMMENTARBILAGA` tecken, `tecken` lika med dess längd och
 *     namnet 1 till `MAX_BILAGENAMN` tecken. Med bilaga får texten vara tom. Läsningen är kommentarens: bilagan ligger i samma
 *     dokument, så bara gruppens aktiva medlemmar läser den. Prövningen är regelfunktionen `opsKommentarbilagaGiltig(b)`, som
 *     appen får anropa i sina egna kommentarsregler (lifehub.app:s inkorg), så att den står en gång.
 *   - KOMMENTARER, ÄNDRA: aldrig. Ett svar på en kommentar hade annars kunnat stå under en mening som inte längre finns.
 *   - KOMMENTARER, RADERA: bara den som skrev den (CP 2026-10-02: "Ja"). Också efter att hen lämnat gruppen: det är hens text.
 *   - LÄSMÄRKEN (`<händelser>/{hid}/<läsmärken>/{uid}`): bara personen själv läser och skriver sitt, bara som aktiv medlem,
 *     exakt fältet `lastTill` som ISO-tid. Ingen radering: märket flyttas, det tas inte bort.
 *
 *   - ⛔ DELTAGANDET (0.285.0, cllp/lifehub.app#1067 skiva 1), BARA MED `deltagande`. Appen skickar undersamlingens namn; utan det är texten byte för byte
 *     den förra, och ingen klient når en sådan rad (appens catch-all nekar). Modellen står i `lib/deltagande.js`.
 *       - RADERNA (`<händelser>/{hid}/<deltagande>/{person}`), LÄSA: aktiv medlem i händelsens grupp, som svaren. En gäst läser inget här: hen har
 *         ingen inloggning mot databasen och når bara servern (`lib/gast.js`), samma mönster som svaren.
 *       - RADERNA, SKRIVA OCH ÄNDRA: gruppens admin (ägare eller admin), eller den som skapade händelsen (`skapadAv.uid`), och bara som aktiv medlem
 *         (`opsFarRapportera`). Exakt fältet `deltog` som bool, och nyckeln är ett uid eller en gästs `g_`-id (`DELTAGARIDFORM`). En vanlig medlem
 *         markerar inte sig själv: deltagandet är ledarens markering, svaret är personens eget.
 *       - RADERNA, RADERA: aldrig. Den som inte var med är en rad med `deltog: false`, och "7 av 9" läses ur raderna. En radering hade ändrat nämnaren.
 *       - UTFALLET på händelsen prövas i `opsHandelsefaltGiltiga` (`opsUtfallGiltigt`), som appen redan anropar: bara när det ÄNDRAS, och då bara av den
 *         som får rapportera, med exakt `UTFALLSFALT`, `start` och `slut` som `YYYY-MM-DDTHH:MM` med slutet efter början, `sattAv` den inloggade utan
 *         `via` och `satt` en ISO-tid. Ett oförändrat utfall släpps igenom, så att en annan ändring av en genomförd händelse inte kräver rätten.
 *         Att ta bort utfallet är samma rätt som att sätta det.
 *       - ⛔ TIDEN PRÖVAS INTE I REGELN. Att händelsen är slut avgörs i appens väggklocka och zon (`harSlutat`), som regeln inte känner. En rad som skrivs
 *         för tidigt skrivs av en som ändå får rätta den.
 *
 * @param {{ handelser?: string, svar?: string, gruppkalendrar?: string, kommentarer?: string, lasmarken?: string, deltagande?: string }} [namn]
 * @returns {string}
 */
export function handelseregelfragment(namn = {}) {
  const handelser = kontrolleraNamn(namn.handelser ?? "handelser", "handelser");
  const svar = kontrolleraNamn(namn.svar ?? "svar", "svar");
  const kommentarer = kontrolleraNamn(namn.kommentarer ?? "kommentarer", "kommentarer");
  const lasmarken = kontrolleraNamn(namn.lasmarken ?? "lasmarken", "lasmarken");
  if (new Set([svar, kommentarer, lasmarken]).size !== 3) {
    throw new Error(`handelseregelfragment: svar, kommentarer och lasmarken måste ha olika namn (fick "${svar}", "${kommentarer}", "${lasmarken}"). Två undersamlingar med samma namn är samma samling, och då gäller den ena regeln för den andras rader.`);
  }
  // ⛔ INGET FÖRVAL FÖR `deltagande` (0.285.0): utan namnet är fragmentet byte för byte det förra, så en app som pinnar om utan att ha bett om
  // deltagandet får inga nya regler och inget nytt villkor på sina händelser.
  const deltagande = namn.deltagande === undefined ? null : kontrolleraNamn(namn.deltagande, "deltagande");
  if (deltagande && [svar, kommentarer, lasmarken].includes(deltagande)) {
    throw new Error(`handelseregelfragment: deltagande "${deltagande}" har samma namn som en annan undersamling under händelsen. Två undersamlingar med samma namn är samma samling, och då gäller den ena regeln för den andras rader.`);
  }
  const isotid = "[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]+)?Z";
  const gruppkalendrar = kontrolleraNamn(namn.gruppkalendrar ?? "gruppkalendrar", "gruppkalendrar");
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const datum = regeluttryck(DATUMFORM);

  return `    // ══ Ramverkets händelsemodell (0.37.0). GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, handelseregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.

    function opsGruppkalendern(gid, kid) {
      return /databases/$(database)/documents/${gruppkalendrar}/$(gid + '${KATALOGAVGRANSARE}' + kid);
    }

    // Ramverkets fält på en av appens händelser. Appen anropar den i sitt eget block: create med {} som fore,
    // update med resource.data. Kalendern prövas bara när kalenderId ändras.
    function opsHandelsefaltGiltiga(d, fore) {
      return (!('kalenderId' in d)
          || (d.kalenderId is string
            && (fore.get('kalenderId', null) == d.kalenderId
              || (exists(opsGruppkalendern(d.groupId, d.kalenderId))
                && get(opsGruppkalendern(d.groupId, d.kalenderId)).data.get('arkiverad', false) != true))))
        && (!('kravSvar' in d) || d.kravSvar is bool)
        && (!('slutDatum' in d)
          || (d.slutDatum is string && d.slutDatum.matches('${datum}') && d.datum is string && d.slutDatum > d.datum))
        && opsStampelUtanNyttVia(d, 'skapadAv', fore)${deltagande ? "\n        && opsUtfallGiltigt(d, fore)" : ""};
    }
${deltagande ? deltagandeRegelfunktioner(isotid) : ""}
    function opsHandelsen(hid) {
      return /databases/$(database)/documents/${handelser}/$(hid);
    }

    match /${handelser}/{hid}/${svar}/{uid} {
      allow read: if opsInloggad() && exists(opsHandelsen(hid))
        && opsArMedlem(get(opsHandelsen(hid)).data.groupId);
      allow create, update: if opsInloggad() && request.auth.uid == uid
        && exists(opsHandelsen(hid))
        && get(opsHandelsen(hid)).data.get('kravSvar', false) == true
        && opsArMedlem(get(opsHandelsen(hid)).data.groupId)
        && request.resource.data.keys().hasOnly([${lista(SVARSFALT)}])
        && request.resource.data.svar in [${lista(SVARSVAL)}];
      allow delete: if false;
    }

    // En bilaga på en kommentar (0.73.0, bolag-ops#570): inkorgens form, typlistan och taket ur modellen. Appen får anropa
    // funktionen i sina egna kommentarsregler, så att prövningen står en gång.
${bilagaRegelfunktion("opsKommentarbilagaGiltig")}

    match /${handelser}/{hid}/${kommentarer}/{kid} {
      allow read: if opsInloggad() && exists(opsHandelsen(hid))
        && opsArMedlem(get(opsHandelsen(hid)).data.groupId);
      allow create: if opsInloggad() && exists(opsHandelsen(hid))
        && opsArMedlem(get(opsHandelsen(hid)).data.groupId)
        && request.resource.data.keys().hasOnly([${lista([...KOMMENTARFALT, "bilaga"])}])
        && request.resource.data.keys().hasAll([${lista(KOMMENTARFALT)}])
        && request.resource.data.text is string
        && (request.resource.data.text.size() > 0 || 'bilaga' in request.resource.data)
        && request.resource.data.text.size() <= ${MAX_HANDELSEKOMMENTAR}
        && (!('bilaga' in request.resource.data) || opsKommentarbilagaGiltig(request.resource.data.bilaga))
        && request.resource.data.skapad is string
        && request.resource.data.skapad.matches('${isotid}')
        && request.resource.data.skapadAv is map
        && request.resource.data.skapadAv.get('uid', null) == request.auth.uid
        && opsStampelUtanNyttVia(request.resource.data, 'skapadAv', {});
      allow update: if false;
      allow delete: if opsInloggad() && resource.data.skapadAv.get('uid', null) == request.auth.uid;
    }

${deltagande ? deltagandeblock(handelser, deltagande) : ""}    match /${handelser}/{hid}/${lasmarken}/{uid} {
      allow read: if opsInloggad() && request.auth.uid == uid;
      allow create, update: if opsInloggad() && request.auth.uid == uid
        && exists(opsHandelsen(hid))
        && opsArMedlem(get(opsHandelsen(hid)).data.groupId)
        && request.resource.data.keys().hasOnly([${lista(LASMARKESFALT)}])
        && request.resource.data.lastTill is string
        && request.resource.data.lastTill.matches('${isotid}');
      allow delete: if false;
    }
`;
}

/**
 * Funktionerna för deltagandet (0.285.0, cllp/lifehub.app#1067): vem som får rapportera, och utfallets form. Se `handelseregelfragment`.
 * @param {string} isotid Regeluttrycket för en ISO-tid, samma som kommentarernas `skapad`.
 * @returns {string}
 */
function deltagandeRegelfunktioner(isotid) {
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const tidpunkt = regeluttryck(TIDPUNKTSFORM);
  return `
    // Vem som säger vad som hände (0.285.0, lifehub.app#1067): gruppens admin, eller den som skapade händelsen, som aktiv medlem.
    //   gid      händelsens grupp
    //   skapare  händelsens skapadAv (en karta), eller {} när den saknas
    function opsFarRapportera(gid, skapare) {
      return opsArMedlem(gid)
        && (opsArAdmin(gid) || (skapare is map && skapare.get('uid', null) == request.auth.uid));
    }

    // Utfallet på händelsen (lib/deltagande.js). Prövas bara när det ändras: en ny rubrik på en genomförd händelse kräver inte rätten att rapportera.
    // Skaparen läses ur raden som finns, och vid create ur den nya (fore är då {}).
    function opsUtfallGiltigt(d, fore) {
      return fore.get('utfall', null) == d.get('utfall', null)
        || (opsFarRapportera(d.groupId, fore.get('skapadAv', d.get('skapadAv', {})))
          && (!('utfall' in d)
            || (d.utfall is map
              && d.utfall.keys().hasOnly([${lista(UTFALLSFALT)}])
              && d.utfall.keys().hasAll([${lista(UTFALLSFALT)}])
              && d.utfall.start is string
              && d.utfall.start.matches('${tidpunkt}')
              && d.utfall.slut is string
              && d.utfall.slut.matches('${tidpunkt}')
              && d.utfall.slut > d.utfall.start
              && d.utfall.sattAv is map
              && d.utfall.sattAv.keys().hasOnly([${lista(SKAPARFALT)}])
              && d.utfall.sattAv.get('uid', null) == request.auth.uid
              && d.utfall.satt is string
              && d.utfall.satt.matches('${isotid}'))));
    }
`;
}

/**
 * Blocket för deltagarraderna (0.285.0, cllp/lifehub.app#1067). Se `handelseregelfragment`.
 * @param {string} handelser @param {string} deltagande
 * @returns {string}
 */
function deltagandeblock(handelser, deltagande) {
  return `    // Vilka som var med (0.285.0, lifehub.app#1067): medlemmar läser, admin och den som skapade händelsen skriver. Ingen radering.
    match /${handelser}/{hid}/${deltagande}/{pid} {
      allow read: if opsInloggad() && exists(opsHandelsen(hid))
        && opsArMedlem(get(opsHandelsen(hid)).data.groupId);
      allow create, update: if opsInloggad() && exists(opsHandelsen(hid))
        && opsFarRapportera(get(opsHandelsen(hid)).data.groupId, get(opsHandelsen(hid)).data.get('skapadAv', {}))
        && pid.matches('${regeluttryck(DELTAGARIDFORM)}')
        && request.resource.data.keys().hasOnly([${DELTAGANDEFALT.map((f) => `"${f}"`).join(", ")}])
        && request.resource.data.deltog is bool;
      allow delete: if false;
    }

`;
}

/**
 * Regelfragmentet för gruppens bibliotek (analys 0004, #192, skiva 1).
 *
 * ══ ⛔ VAD SOM GÄLLER ═════════════════════════════════════════════════
 *
 *   - LÄSA: aktiv medlem i radens grupp. En fråga utan `groupId` går inte att
 *     bevisa och nekas. ADR-020 (`allow read: if isAuth()`) skrivs inte: den
 *     regeln gör varje inloggad till läsare av varje dokument.
 *   - SKAPA: aktiv medlem som är en person (inte en agent), som sig själv
 *     (`skapadAv.uid`), med `skapad` och `andrad` satta till serverns klocka och
 *     en giltig post.
 *   - ÄNDRA: författaren, eller admin i gruppen. Gruppen, typen, skaparen och
 *     `skapad` står stilla, och `andrad` är serverns klocka. En medlem skriver
 *     inte om någon annans rad.
 *     ⛔ ETT UNDANTAG FRÅN KLOCKAN (0.93.0): en uppdatering som BARA rör `durationMs`
 *     och `peaks` får lämna `andrad` som den var. Spelaren räknar fram längd och våg
 *     när någon lyssnar, och det är ingen ändring av vad författaren skrev. Med
 *     klockkravet hoppade posten överst i listan (sorterad på `andrad`) varje gång.
 *     Giltigheten prövas som vanligt: längden och vågen måste vara rätt formade och
 *     höra till ett ljud. Varje annan ändring kräver fortfarande serverns klocka.
 *   - RADERA: författaren, om medlemskapet fortfarande är aktivt, eller admin
 *     i gruppen (`opsArAdmin`, ägare eller admin). Skiva 1 nekade alla. #311
 *     öppnade den här vägen, och ingen annan: en annan medlem, en admin i en
 *     annan grupp, ett avslutat medlemskap, en agent och en utloggad får nej.
 *
 * ⛔ REGELN OCH MODELLEN ÄR EN SANNING (granskningen av #304). Fälten, taken och
 * typerna kommer ur `bibliotek.js`, adressen ur `ADRESSFORM` via `regelRegex`, och
 * en rubrik eller text är tom på samma sätt på båda sidor: Firestores `trim()` tar
 * bara bort U+0000 till U+0020, och modellen trimmar med `trimSomRegeln`, som gör
 * exakt det. JavaScripts `trim()` gör det inte, se `bibliotek.js`.
 *
 * ⛔ KLOCKAN ÄR SERVERNS. En post som fick datera sig själv till år 30 000 hade
 * legat överst i listan för alltid, eftersom listan sorteras på `andrad`.
 *
 * ⛔ VARJE VILLKOR HÄR HAR SETTS FALLA (regel 4). En mutationskörning tog bort
 * villkoren ett i taget mot `rules/__tests__/bibliotek.test.mjs`. Typkontroller
 * som `d.rubrik is string` överlevde den, och de står inte här: operationen efter
 * dem (`trim()`, `size()`, en jämförelse med `request.auth.uid`) ger ett fel på
 * fel typ, och ett fel är ett nej. Ett villkor som inte kan ändra utfallet är
 * ingen spärr, bara en rad som ser ut som en. Proven med fel typ står kvar.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET. Fragmentet använder `opsArMedlem`,
 * `opsMedlemskapet` och `opsArAdmin` ur `regelfragment()`, och ska limmas in
 * efter det.
 *
 * ⛔ FILENS SÖKVÄG HÖR TILL POSTENS EGEN GRUPP (0.93.0). En medlem i grupp A kunde skapa en post i A vars `fil.sokvag` pekade på en
 * fil i grupp B. Ingen server läser fältet i dag, men en framtida städning med Admin SDK (som kringgår storage-reglerna) hade
 * raderat B:s fil för att A:s post försvann. Sökvägen jämförs segment för segment mot `{gruppPrefix}/{groupId}/{postPrefix}/{postId}/{filnamn}`
 * (exakt fem segment, och `postId` är dokumentets id, som i appens `biblioteksokvag`),
 * samma form som storage-fragmentet (`lagringsregelfragment`) skriver, och inte som ett reguljärt uttryck: grupp "cps" är
 * prefix till "cps-ab", och ett `groupId` med regex-tecken hade blivit en del av uttrycket. Segmenten är jämförda med `==`, så
 * inget av det kan hända.
 *
 * ⛔ LISTOR OCH SMARTA LÄNKAR (0.128.0, lifehub.app#378). Typen `lista` är en post med `poster`, en ordnad lista av postid (högst `MAX_LISTPOSTER`, inga dubbletter, varje id på `POSTIDFORM`), och inga
 * andra innehållsfält. En länk får `kalla` (härledd ur adressen, se `opsBibliotekKalla`) och `bild` (en https-adress). Reglerna kan inte pröva att posterna FINNS eller ligger på samma plats: ett uppslag per id
 * vore upp till 200 `get()` i en skrivning, där taket är tio. "Bara från samma plats" gäller i stället genom hur listan läses (`losLista`): ett id slås bara upp bland platsens egna poster, och ett som inte finns där
 * visas som "Finns inte längre". Att lägga in ett främmande id i en lista ger alltså en rad som säger det, och aldrig innehåll från en annan plats. Vem som får ändra listan är vem som får ändra en post: författaren, ägare och admin.
 *
 * ⛔ EN HÄNDELSES FILER (0.121.0, lifehub.app#366, docs/beslut/0006). Med `handelser` (appens samlingsnamn för händelser) släpps platsen
 * `handelse~<grupp>~<händelse>` in som en tredje plats bredvid gruppen och Mitt bibliotek. Posten är densamma, bara `groupId` har en tredje form.
 *   - LÄSA: aktiv medlem i platsens grupp, OCH händelsen finns, OCH händelsens `groupId` är platsens grupp. Det sista är skyddet mot en
 *     påhittad plats: utan det läser en medlem i A händelsefilerna för en händelse i B genom att skriva `handelse~A~<B:s händelse>`.
 *   - SKAPA: som i gruppen (aktiv medlem, en person, som sig själv, serverns klocka) OCH händelsen finns i gruppen OCH typen är \`fil\`.
 *     "Den som får redigera händelsen" är en aktiv medlem i båda appar och i \`gruppadSamling\`; ingen egen ratt, det hade varit en andra
 *     konfigurationspunkt att hålla lika med händelsesamlingens.
 *   - ÄNDRA och RADERA: författaren (aktiv medlem), eller ägare och admin i gruppen. Som i gruppen.
 *   - GRENARNA UTESLUTER VARANDRA: en plats som börjar \`handelse~\` prövas bara som händelseplats, aldrig som en grupp med hela strängen som id.
 *   - Utan \`handelser\` är texten byte för byte den förra, och en händelseplats nekas (ett medlemskap med hela strängen som grupp finns inte).
 *
 * ⛔ ETT ÄRENDES FILER (0.122.0, lifehub.app#366 punkt 3, docs/beslut/0007). Med \`arenden\` (appens samling för ärendets hemvist, inkorgen) släpps platsen
 * \`arende~<grupp>~<id>\` in på samma sätt, som en fjärde plats. Id:t är inkorgspostens id, och ärendet är den posten (GitHub-kopian är en spegel som aldrig
 * äger filer). Villkoren är desamma som för en händelse, med posten i stället för händelsen:
 *   - LÄSA och SKAPA kräver att posten finns i \`arenden\` OCH att dess \`groupId\` är platsens grupp (annars läser en medlem i A ärendets filer i B genom
 *     en påhittad plats). SKAPA kräver dessutom en person och \`typ == "fil"\`.
 *   - ÄNDRA och RADERA: författaren (aktiv medlem), eller ägare och admin i gruppen.
 *   - Grenarna utesluter varandra, och en plats som börjar \`arende~\` prövas bara som ärendeplats.
 *   - \`arenden\` och \`handelser\` är oberoende av varandra, och utan \`arenden\` är texten byte för byte den som 0.121.0 skrev.
 *
 * ⛔ GRUPPENS EGNA PLATSER (0.155.0, cllp/ops-framework#469). Med `platser: true` släpps platsen `plats~<grupp>~<id>` in som en femte plats. Till skillnad från en händelses och ett ärendes slås INGET upp: gruppen står i
 * id:t, och formen prövas först (exakt tre delar, `PLATSFORM`). Platsen är sortering och inte ett objekt, så den bär alla fyra typer (inget `typ == "fil"`-krav).
 *   - LÄSA: aktiv medlem i platsens grupp, också en agent.
 *   - SKAPA: som i gruppen (aktiv medlem som är en person, som sig själv, serverns klocka).
 *   - ÄNDRA och RADERA: författaren (aktiv medlem), eller ägare och admin i gruppen. Som i gruppen.
 *   - GRENARNA UTESLUTER VARANDRA, och en plats som börjar `plats~` prövas bara som en egen plats. Utan `platser` är texten byte för byte den förra, och en egen plats nekas.
 *   - KOSTNADEN: medlemskapet, två av Firestores tio dokumentanrop, på varje väg (mätt, `rules/__tests__/platser.test.mjs`).
 *   Platsens NAMN bor i en egen samling (`platsregelfragment`). Skicka `platser: true` till `lagringsregelfragment` också.
 *
 * ⛔ `via` PÅ SKAPAREN (0.135.0, lifehub.app#409). En post som en personlig API-nyckel skrev åt personen bär `skapadAv.via = { nyckelId, namn }`, skrivet av servern (Admin SDK). En KLIENT skriver
 *   aldrig fältet: ett `create` med `via` nekas, och `skapadAv` står stilla vid en ändring (som förut). Men personen och admin måste kunna ÄNDRA en post hens nyckel skrev, och `hasOnly` över
 *   de fyra klientfälten hade nekat varje ändring av en rad som bär `via`. `opsSkaparstampel` släpper därför in de fyra fälten ELLER exakt den stämpel som redan står på raden.
 *   `SKAPARFALT` har inte `via` (listan är härledd in i `hasOnly`, och ett fält som läggs dit öppnar regeln), och regelprovet (`rules/__tests__/skapare-via.test.mjs`) visar båda hållen.
 *
 * @param {string} namn Samlingsnamnet appen valt.
 * ⛔ HTML-DOKUMENTETS VERSIONER (0.156.0, cllp/ops-framework#472): se `versionsregelfragment`. En post med MIME text/html får aldrig byta fil, byte eller MIME om inte samma skrivning också går vidare till nästa versionsnummer och skriver
 * versionsdokumentet för den ersatta versionen (`versioner` är samlingens namn, och samma namn ska ges `versionsregelfragment`). Utan `versioner` går ett HTML-dokuments fil inte att byta alls: hellre ett nej än en historik som går att kringgå.
 * `version` (postens fält) skrivs bara av det steget, och finns aldrig när posten skapas.
 * En ritning (`RITNING_MIME`, cllp/lifehub.app#989 steg 3) har samma versioner och samma regler: typerna står i `VERSIONERADMIME`.
 *
 * @param {{ gruppPrefix?: string, postPrefix?: string, handelser?: string, arenden?: string, platser?: boolean, versioner?: string }} [sokvag] Samma namn som `lagringsregelfragment({ bibliotek })` får.
 *   `handelser` är appens händelsesamling (ramverket känner inget samlingsnamn). Skicka det och \`handelsefiler: true\` till \`lagringsregelfragment\`.
 *   `arenden` (0.122.0) är appens samling där ett ärende bor, normalt inkorgen. Skicka det och \`arendefiler: true\` till \`lagringsregelfragment\`.
 *   Förval `grupper` och `bibliotek`. Använder appen andra måste den skicka dem hit också, annars nekas dess egna uppladdningar
 *   (ett högt fel, inte ett tyst släpp).
 * @returns {string}
 */
export function bibliotekregelfragment(namn, sokvag = {}) {
  const samling = kontrolleraNamn(namn, "bibliotek");
  const gruppPrefix = kontrolleraNamn(sokvag.gruppPrefix ?? "grupper", "gruppPrefix");
  const postPrefix = kontrolleraNamn(sokvag.postPrefix ?? "bibliotek", "postPrefix");
  const handelser = sokvag.handelser === undefined ? null : kontrolleraNamn(sokvag.handelser, "handelser");
  const arenden = sokvag.arenden === undefined ? null : kontrolleraNamn(sokvag.arenden, "arenden");
  const egnaPlatser = sokvag.platser === true;
  // ⛔ VERSIONERNA (0.156.0, cllp/ops-framework#472): samlingen där de ersatta versionerna av ett HTML-dokument ligger. Utan den går ett HTML-dokuments fil aldrig att byta (det finns inget sätt att spara den gamla versionen).
  const versioner = sokvag.versioner === undefined ? null : kontrolleraNamn(sokvag.versioner, "versioner");
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  // Varje typ har en egen gren nedan. En ny typ i modellen utan sin gren hade nekats tyst i produktion.
  if (BIBLIOTEKTYPER.join(",") !== "anteckning,lank,fil,lista") {
    throw new Error(`bibliotekregelfragment: typerna är ${BIBLIOTEKTYPER.join(", ")}. Fragmentet har grenar för anteckning, lank, fil och lista, och en ny typ behöver sin egen.`);
  }
  // ⛔ KÄLLAN PÅ EN LÄNK (0.128.0): `kalla` måste vara den adressen ger (`lankKalla`). Ett uttryck per källa ur samma värdlista som modellen och nodsidan läser, och `annat` är
  // "ingen av dem". Regeln kan inte anropa `lankKalla`, så den skriver samma uttryck.
  const kallgrenar = LANKKALLOR.map((k) => `d.kalla == '${k.kalla}' ? d.url.matches('${regelRegex(lankkallaForm(k.kalla))}')`).join("\n        : ");
  const ingenKalla = LANKKALLOR.map((k) => `d.url.matches('${regelRegex(lankkallaForm(k.kalla))}')`).join("\n          || ");

  // ⛔ OBJEKTENS PLATSER (0.121.0 för en händelse, 0.122.0 för ett ärende). Varje objekt har en gren i samma form: platsens form först (exakt tre delar, så att
  // split() alltid har tre element), objektet ska finnas och ligga i platsens grupp, och behörigheten är gruppens. En konstruktion för båda, så att de inte glider isär
  // (regel 2). Utan något objekt skrivs ingenting, och med bara händelsen är texten byte för byte den som 0.121.0 skrev.
  /** @type {{ namn: string, uppslag: string, prefix: string, form: RegExp, samling: string, kommentar: string }[]} */
  const objekt = [
    ...(handelser
      ? [{
          namn: "Handelse",
          uppslag: "Handelsen",
          prefix: HANDELSE_PREFIX,
          form: HANDELSEFORM,
          samling: handelser,
          kommentar: `    // ⛔ EN HÄNDELSES FILER (0.121.0, lifehub.app#366): platsen ${HANDELSE_PREFIX}<grupp>~<händelse>. Formen först (exakt tre delar), så att split() nedan alltid
    // har tre element. Händelsen ska finnas och ligga i platsens grupp, annars öppnar en påhittad plats en annan grupps händelsefiler.
    // exists FÖRE get, som i opsHarMedlemskap: ett get på något som inte finns är ett fel, inte ett nej.
`,
        }]
      : []),
    ...(arenden
      ? [{
          namn: "Arende",
          uppslag: "Arendet",
          prefix: ARENDE_PREFIX,
          form: ARENDEFORM,
          samling: arenden,
          kommentar: `    // ⛔ ETT ÄRENDES FILER (0.122.0, lifehub.app#366 punkt 3): platsen ${ARENDE_PREFIX}<grupp>~<id>, där id:t är inkorgspostens id. Samma gren som en händelses: formen först
    // (exakt tre delar), och ärendet ska finnas i appens samling och ligga i platsens grupp, annars öppnar en påhittad plats en annan grupps ärendefiler.
    // exists FÖRE get: ett get på något som inte finns är ett fel, inte ett nej.
`,
        }]
      : []),
  ];
  const objektFunktioner = objekt
    .map((o) => `${o.kommentar}    function opsBibliotekAr${o.namn}(gid) {
      return gid is string && gid.matches('(?s)${o.prefix}.*');
    }
    function opsBibliotek${o.uppslag}(gid) {
      return /databases/$(database)/documents/${o.samling}/$(gid.split('~')[2]);
    }
    function opsBibliotek${o.namn}Hor(gid) {
      return gid.matches('${regelRegex(o.form)}')
        && exists(opsBibliotek${o.uppslag}(gid))
        && get(opsBibliotek${o.uppslag}(gid)).data.groupId == gid.split('~')[1];
    }
    function opsBibliotek${o.namn}Medlem(gid) {
      return opsBibliotek${o.namn}Hor(gid) && opsArMedlem(gid.split('~')[1]);
    }
    function opsBibliotek${o.namn}Admin(gid) {
      return opsBibliotek${o.namn}Hor(gid) && opsArAdmin(gid.split('~')[1]);
    }
    function opsBibliotek${o.namn}Person(gid) {
      return opsBibliotek${o.namn}Medlem(gid) && opsMedlemskapet(gid.split('~')[1]).data.typ == 'person';
    }
`)
    .join("\n");
  // ⛔ GRUPPENS EGNA PLATSER (0.155.0, cllp/ops-framework#469): `plats~<grupp>~<id>`. Till skillnad från ett objekts plats slås ingenting upp: gruppen står i id:t, och behörigheten är gruppens medlemskap, tolkat
  // ur platsen efter att formen prövats. Kostnaden är fast, mätt i emulatorn: medlemskapet (exists och get på samma dokument, två anrop) och inget mer, av tio. Platsen släpper in ALLA typer (en egen
  // plats är sortering, som gruppens bibliotek) och har ingen gren i grenTyp. Utan platser: true skrivs ingenting, och texten är byte för byte den förra.
  const platsFunktioner = egnaPlatser
    ? `    // ⛔ GRUPPENS EGNA PLATSER (0.155.0, cllp/ops-framework#469): platsen ${PLATS_PREFIX}<grupp>~<id>. Formen först (exakt tre delar), så att split() alltid har tre element, och sedan gruppens medlemskap
    // tolkat ur platsen. Platsen slås inte upp: gruppen står i id:t, och alla i gruppen ser alla platser, som gruppens bibliotek (regel 13, inga läsregler som avgör synlighet). En plats som börjar
    // ${PLATS_PREFIX} prövas aldrig som en grupp med hela strängen som id. Kostnad: medlemskapet, två av tio anrop.
    function opsBibliotekArEgenPlats(gid) {
      return gid is string && gid.matches('(?s)${PLATS_PREFIX}.*');
    }
    function opsBibliotekEgenPlatsMedlem(gid) {
      return gid.matches('${regelRegex(PLATSFORM)}') && opsArMedlem(gid.split('~')[1]);
    }
    function opsBibliotekEgenPlatsAdmin(gid) {
      return gid.matches('${regelRegex(PLATSFORM)}') && opsArAdmin(gid.split('~')[1]);
    }
    function opsBibliotekEgenPlatsPerson(gid) {
      return opsBibliotekEgenPlatsMedlem(gid) && opsMedlemskapet(gid.split('~')[1]).data.typ == 'person';
    }

`
    : "";
  const handelseFunktioner = (objekt.length > 0 ? `${objektFunktioner}\n` : "") + platsFunktioner;
  // Grenarna i ordning före Mitt bibliotek och gruppen. Med ett objekt är de samma tecken som 0.121.0 skrev.
  /** @type {{ ar: string, medlem: string, admin: string, person: string }[]} */
  const grenar = [
    ...objekt.map((o) => ({ ar: `opsBibliotekAr${o.namn}`, medlem: `opsBibliotek${o.namn}Medlem`, admin: `opsBibliotek${o.namn}Admin`, person: `opsBibliotek${o.namn}Person` })),
    ...(egnaPlatser ? [{ ar: "opsBibliotekArEgenPlats", medlem: "opsBibliotekEgenPlatsMedlem", admin: "opsBibliotekEgenPlatsAdmin", person: "opsBibliotekEgenPlatsPerson" }] : []),
  ];
  const grenMedlem = grenar.map((g) => `${g.ar}(gid) ? ${g.medlem}(gid) : `).join("");
  const grenAdmin = grenar.map((g) => `${g.ar}(gid) ? ${g.admin}(gid) : `).join("");
  const grenTyp = objekt.map((o) => `        && (!opsBibliotekAr${o.namn}(d.groupId) || d.typ == "fil")\n`).join("");
  const grenSkapa = grenar.length > 0
    ? "          " + grenar.map((g) => `${g.ar}(request.resource.data.groupId)\n            ? ${g.person}(request.resource.data.groupId)\n            : `).join("")
    : "          ";
  return `    // ══ Ramverkets bibliotek. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, bibliotekregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.

    // En tid i millisekunder nära serverns klocka (samma uttryck som samtalens opsNu).
${nuRegelfunktion("opsBiblioteketNu")}

    // ⛔ VÅGEN ÄR EN STRÄNG, ETT TECKEN PER STOLPE, och prövas med ETT uttryck (https://github.com/cllp/ops-framework/issues/349).
    // CP 2026-10-13: en röstinspelning med våg nekades med "Missing or insufficient permissions.", eftersom 48 tal som
    // vart och ett prövades för sig gick över Firestores tak på 1000 uttryck per skrivning. Längd och teckenmängd är samma
    // matches(): mönstret kommer ur TOPPFORM i bibliotek.js, så det inte kan glida isär från modellens peaksGiltiga.
    // Ingen separat "is string" eller size(): mönstret kräver exakt ${LJUD_STOLPAR} tecken, och matches() på något som
    // inte är en sträng är ett fel, och ett fel är ett nej (regel 4: ett villkor som inte kan ändra utfallet är ingen spärr).
    // ⛔ SKILJER SIG TAGGARNA I EXAKT NÅLEN, ÅT BÅDA HÅLLEN (0.190.0)? Att nåla eller ta bort nålen är taggen '${NALTAGG}' (NALTAGG i
    // bibliotek.js), och den får skrivas utan ny andrad så att posten inte hoppar överst av att nålas. Saknas fältet är det inga taggar.
    function opsBibliotekBaraNal(fore, efter) {
      let a = fore.get('taggar', []).toSet();
      let b = efter.get('taggar', []).toSet();
      return a.difference(b).union(b.difference(a)) == ['${NALTAGG}'].toSet();
    }

    function opsBibliotekToppar(p) {
      return p.matches('${regelRegex(TOPPFORM)}');
    }

    // Filens sökväg är EXAKT {gruppPrefix}/{groupId}/{postPrefix}/{postId}/{filnamn}: fem segment, postens egen grupp och
    // postens eget id. Segment mot segment med ==, inte regex. Inget segment är tomt, '.' eller '..', och inget styrtecken
    // (radbrytning, tabb, NUL) får finnas: RE2:s punkt matchar inte radbrytning, så ett '..'-prov med regex släpper igenom
    // 'p\\n/../..'.
    function opsBibliotekSokvagIGruppen(d, postId) {
      let s = d.fil.sokvag.split('/');
      // Formen först: fem icke-tomma segment utan snedstreck i sig. split() släpper ett avslutande tomt segment (Javas regel),
      // så 'a/b/c/d/e/' blev fem segment och passerade, mätt i emulatorn 2026-10-12. Mönstret fångar det, ett tomt segment i
      // mitten och ett inledande snedstreck.
      return d.fil.sokvag.matches('[^/]+/[^/]+/[^/]+/[^/]+/[^/]+')
        && s.size() == 5
        && s[0] == "${gruppPrefix}"
        && s[1] == d.groupId
        && s[2] == "${postPrefix}"
        && s[3] == postId
        && s.hasAny(['', '.', '..']) == false
        && !d.fil.sokvag.matches('(?s).*[\\x00-\\x1f].*');
    }

    // ⛔ TAGGARNA (0.100.0, lifehub.app#214): en lista, högst ${MAX_TAGGAR}, inga dubbletter, och varje tagg i TAGGFORM ur bibliotek.js.
    // Regler har ingen loop, så varje plats prövas för sig, rullad ut till taket. Mönstret är samma uttryck som modellens
    // taggarFel (regelRegex), så de två kan inte glida isär. En plats bortom listans längd prövas inte: size() < k+1.
    function opsBibliotekTaggar(t) {
      return t is list
        && t.size() <= ${MAX_TAGGAR}
        && t.toSet().size() == t.size()
${Array.from({ length: MAX_TAGGAR }, (_, k) => `        && (t.size() < ${k + 1} || t[${k}].matches('${regelRegex(TAGGFORM)}'))`).join("\n")};
    }

    // ⛔ MITT BIBLIOTEK (0.101.0, lifehub.app#226): platsen ${MITT_PREFIX}<uid> är den inloggades egen, och bara hens. En jämförelse med
    // request.auth.uid, inget uppslag: ingen roll i någon grupp ger något här. Ett grupp-id kan inte se ut så, eftersom ett grupp-id aldrig har ett ~.
    function opsBibliotekMitt(gid) {
      return request.auth != null && gid == '${MITT_PREFIX}' + request.auth.uid;
    }

    // ⛔ GRENARNA UTESLUTER VARANDRA (granskningen av PR 365). En plats som ser ut som ${MITT_PREFIX}… prövas BARA mot uid:t, aldrig mot
    // memberships. Med "eller" hade ett medlemskap vars groupId råkade vara ${MITT_PREFIX}<uid> öppnat någons eget bibliotek för läsning,
    // ändring och radering, sett i emulatorn. Inget skapar ett sådant medlemskap i dag, men ett skydd som vilar på det är inget skydd.
    function opsBibliotekArMitt(gid) {
      return gid is string && gid.matches('(?s)${MITT_PREFIX}.*');
    }
${handelseFunktioner}    function opsBibliotekPlatsMedlem(gid) {
      return ${grenMedlem}opsBibliotekArMitt(gid) ? opsBibliotekMitt(gid) : opsArMedlem(gid);
    }
    function opsBibliotekPlatsAdmin(gid) {
      return ${grenAdmin}opsBibliotekArMitt(gid) ? false : opsArAdmin(gid);
    }

    // ⛔ KÄLLAN PÅ EN LÄNK ÄR HÄRLEDD UR ADRESSEN (0.128.0, lifehub.app#378): värdlistan är LANKKALLOR i lankkalla.js, samma som modellen (lankKalla) och nodsidan läser.
    // En \`kalla\` som inte stämmer med \`url\` nekas, så att ingen sätter Spotifys märke på en annan adress.
    function opsBibliotekKalla(d) {
      return ${kallgrenar}
        : d.kalla == 'annat' ? !(${ingenKalla})
        : false;
    }

    // ⛔ POSTERNA I EN LISTA (0.128.0, lifehub.app#378): en lista (inte en sträng), högst ${MAX_LISTPOSTER}, inga dubbletter och varje id en sträng på POSTIDFORM. Regler har ingen loop, och 200 \`matches()\`
    // hade gått över Firestores tak på 1000 uttryck per skrivning (samma lärdom som vågen, #349). Därför prövas ALLA id med ETT uttryck: listan sammanfogas med komma och matchas
    // mot ett mönster som är id, följt av noll eller fler (komma, id). Antalet bärs av size() och inte av en begränsad upprepning (RE2 vägrar upprepningar i upprepningar över 1000).
    // En tom lista har inget att sammanfoga och prövas för sig.
    //
    // ⛔ SAMMANFOGNINGEN SÄGER INGET OM TYPERNA, OCH DEN SÄGER INTE HELLER HUR MÅNGA ELEMENT DET VAR. Mätt i emulatorn: join() gör heltal, null och sant/falskt till text, så ["a", 5], ["a", null] och
    // ["a", true] sammanfogades till "a,5", "a,null" och "a,true", som mönstret släpper igenom som id. Och ["a,b"] blir "a,b", två id ur ett element. Därför ska listan delas på komma igen och vara
    // LIKA med den man började med: en lista är lika med en annan bara om varje element har samma typ och värde. Ett tal, ett null, en bool eller ett element med komma i sig ger en annan lista
    // och nekas, med ETT uttryck till.
    function opsBibliotekPoster(p) {
      return p is list
        && p.size() <= ${MAX_LISTPOSTER}
        && p.toSet().size() == p.size()
        && (p.size() == 0 || (
          p.join(',').matches('${regelRegex(POSTIDFORM)}(,${regelRegex(POSTIDFORM)})*')
          && p.join(',').split(',') == p
        ));
    }

    // HTML-DOKUMENT OCH DERAS VERSIONER (0.156.0, cllp/ops-framework#472). Ett HTML-dokument är en filpost med MIME text/html. Dess nuvarande version står på posten (fil och version), de ersatta som egna dokument i
    // ${versioner ?? "(ingen samling angiven: ett HTML-dokuments fil går inte att byta)"}. Version 1 har inget fält version.
    // EN RITNING HAR SAMMA VERSIONER (cllp/lifehub.app#989, steg 3). Funktionen heter som förut och säger nu "ett dokument med versioner": typerna står i VERSIONERADMIME i bibliotek.js.
    function opsBibliotekArHtml(d) {
      return d.typ == "fil" && d.fil.mime.matches('${versioneradMimeMonster()}');
    }
    function opsBibliotekVersionNr(d) {
      return d.get('version', null) == null ? 1 : d.version.nr;
    }
    // Fältet version: nr (2 till ${MAX_HTMLVERSION}), vem som skrev versionen (en person, samma stämpel som skapadAv) och när. Den som redan står på raden får stå kvar, så en annan ändring av posten (titeln) nekas inte.
    function opsBibliotekVersionGiltig(v, fore) {
      return v is map
        && v.keys().hasOnly(["nr", "av", "tid"])
        && v.nr is int
        && v.nr >= 2
        && v.nr <= ${MAX_HTMLVERSION}
        && v.tid is int
        && v.av is map
        && opsSkaparstampel(v.av, fore)
        && v.av.uid is string
        && v.av.namn is string
        && v.av.typ == "manniska"
        && v.av.kalla is string;
    }
    // Ändringen av ett HTML-dokument, före och efter. Utan nytt version-fält står filen still. Med det: nästa nummer, av den som skriver, med postens nya andrad som tid, en annan fil, och versionsdokumentet för den ersatta
    // versionen finns efter skrivningen (existsAfter). Dokumentets INNEHÅLL prövar versionsdokumentets egen regel (versionsregelfragment), som kräver att det är exakt posten som den var.
    // Typen står still i steget (cllp/lifehub.app#989, steg 3): ett HTML-dokument blir aldrig en ritning eller tvärtom genom en ny version. Steget prövar
    // därför att efter har samma typ som före, i stället för att fråga om efter också har versioner: typ står redan still i postens update, och samma
    // typ ger samma svar. HÅRD REGEL: regeln ligger på Firestores tak på 1000 uttryck (mätt 2026-11-30). Lägg inte till ett villkor här utan att köra
    // appens regelprov för HTML-versioner, och mät vad det kostar.
    function opsBibliotekHtmlSteg(fore, efter, postId) {
      return (efter.get('version', null) == fore.get('version', null)
          && (!opsBibliotekArHtml(fore)
            || (efter.fil.sokvag == fore.fil.sokvag && efter.fil.byte == fore.fil.byte && efter.fil.mime == fore.fil.mime)))
        || ${versioner ? `(opsBibliotekArHtml(fore)
          && efter.fil.mime == fore.fil.mime
          && efter.get('version', null) != null
          && efter.version.nr == opsBibliotekVersionNr(fore) + 1
          && efter.version.av.uid == request.auth.uid
          && efter.version.tid == efter.andrad
          && existsAfter(/databases/$(database)/documents/${versioner}/$(postId + '|' + string(opsBibliotekVersionNr(fore)))))` : "false"};
    }

    function opsBibliotekspostGiltig(d, postId) {
      return d.keys().hasOnly([${lista(BIBLIOTEKFALT)}])
        && (!d.keys().hasAny(["taggar"]) || opsBibliotekTaggar(d.taggar))
        && d.rubrik.trim().size() > 0
        && d.rubrik.size() <= ${MAX_BIBLIOTEKRUBRIK}
        && opsSkaparstampel(d.skapadAv, resource == null ? null : resource.data.get('skapadAv', null))
        && d.skapadAv.namn is string
        && d.skapadAv.typ == "manniska"
        && d.skapadAv.kalla is string
        && d.andrad >= d.skapad
${grenTyp}        && (
          (d.typ == "anteckning"
            && d.text.trim().size() > 0
            && d.text.size() <= ${MAX_BIBLIOTEKTEXT}
            && !d.keys().hasAny(["url", "kalla", "bild", "poster", "fil", "utskrift", "utskriftJobb", "durationMs", "peaks", "version"]))
          || (d.typ == "lank"
            && d.url.size() <= ${MAX_BIBLIOTEKURL}
            && d.url.matches('${regelRegex(ADRESSFORM)}')
            && (!d.keys().hasAny(["kalla"]) || opsBibliotekKalla(d))
            && (!d.keys().hasAny(["bild"]) || (d.bild.size() <= ${MAX_BIBLIOTEKURL} && d.bild.matches('${regelRegex(BILDFORM)}')))
            && !d.keys().hasAny(["text", "poster", "fil", "utskrift", "utskriftJobb", "durationMs", "peaks", "version"]))
          || (d.typ == "lista"
            && d.keys().hasAll(["poster"])
            && opsBibliotekPoster(d.poster)
            && !d.keys().hasAny(["text", "url", "kalla", "bild", "fil", "utskrift", "utskriftJobb", "durationMs", "peaks", "version"]))
          || (d.typ == "fil"
            && d.fil.keys().hasOnly([${lista(FILFALT)}])
            && (!('klar' in d.fil) || d.fil.klar is bool)
            && d.fil.sokvag.size() > 0
            && d.fil.sokvag.size() <= ${MAX_BIBLIOTEKSOKVAG}
            && !d.fil.sokvag.matches('.*\\\\.\\\\..*')
            && opsBibliotekSokvagIGruppen(d, postId)
            && d.fil.namn.size() > 0
            && d.fil.namn.size() <= ${MAX_BIBLIOTEKFILNAMN}
            && d.fil.mime.matches('${filMimeMonster()}')
            && d.fil.byte is int
            && d.fil.byte > 0
            && ${filtakRegel("d.fil.mime", "d.fil.byte")}
            && !d.keys().hasAny(["text", "url", "kalla", "bild", "poster"])
            && (!d.keys().hasAny(["version"]) || (opsBibliotekArHtml(d) && opsBibliotekVersionGiltig(d.version, resource == null ? null : resource.data.get('version', {}).get('av', null))))
            && (
              !d.keys().hasAny(["utskrift"])
              || (d.utskrift.size() <= ${MAX_BIBLIOTEKUTSKRIFT} && d.fil.mime.matches('^audio/.*'))
            )
            && (
              !d.keys().hasAny(["utskriftJobb"])
              || (d.utskriftJobb is map && d.fil.mime.matches('^audio/.*'))
            )
            && (
              !d.keys().hasAny(["durationMs"])
              || (d.durationMs is int && d.durationMs > 0 && d.durationMs <= ${MAX_LJUD_MS} && d.fil.mime.matches('^audio/.*'))
            )
            && (
              !d.keys().hasAny(["peaks"])
              || (opsBibliotekToppar(d.peaks) && d.fil.mime.matches('^audio/.*'))
            ))
        );
    }

    match /${samling}/{id} {
      allow read: if opsBibliotekPlatsMedlem(resource.data.groupId);
      allow create: if (
${grenSkapa}opsBibliotekArMitt(request.resource.data.groupId)
            ? opsBibliotekMitt(request.resource.data.groupId)
            : (opsArMedlem(request.resource.data.groupId) && opsMedlemskapet(request.resource.data.groupId).data.typ == 'person')
        )
        && request.resource.data.skapadAv.uid == request.auth.uid
        && opsBiblioteketNu(request.resource.data.skapad)
        && opsBiblioteketNu(request.resource.data.andrad)
        // ⛔ UTSKRIFTSJOBBET SKRIVS BARA AV SERVERN (0.133.0). En klient kan inte skapa en post som påstår att en utskrift pågår.
        && !request.resource.data.keys().hasAny(["utskriftJobb"])
        // ⛔ EN NY POST ÄR VERSION 1 OCH HAR INGET FÄLT version (0.156.0): numret räknas bara upp av ett versionssteg på en post som finns.
        && !request.resource.data.keys().hasAny(["version"])
        && opsBibliotekspostGiltig(request.resource.data, id);
      allow update: if request.resource.data.groupId == resource.data.groupId
        && request.resource.data.typ == resource.data.typ
        && request.resource.data.skapad == resource.data.skapad
        && request.resource.data.skapadAv == resource.data.skapadAv
        // ⛔ UTSKRIFTSJOBBET STÅR STILLA VID EN KLIENTS ÄNDRING (0.133.0): det sätts och tas bort av servern (Admin SDK, som går förbi reglerna). En klient som satte, ändrade eller tog bort
        // det kunde stänga av en pågående utskrift eller låtsas att en pågick, och en rad som säger "pågår" fast inget pågår är en rad ingen tar sig ur.
        && request.resource.data.get('utskriftJobb', null) == resource.data.get('utskriftJobb', null)
        && (
          opsBiblioteketNu(request.resource.data.andrad)
          || (request.resource.data.andrad == resource.data.andrad
            && request.resource.data.diff(resource.data).affectedKeys().hasOnly(["durationMs", "peaks"]))
          // ⛔ NÅLEN ÄNDRAR INTE POSTEN (0.190.0, cllp/lifehub.app PR 656): bara taggarna rörs, och skillnaden åt båda hållen är exakt nålen.
          || (request.resource.data.andrad == resource.data.andrad
            && request.resource.data.diff(resource.data).affectedKeys().hasOnly(["taggar"])
            && opsBibliotekBaraNal(resource.data, request.resource.data))
        )
        && opsBibliotekspostGiltig(request.resource.data, id)
        && opsBibliotekHtmlSteg(resource.data, request.resource.data, id)
        && (
          (opsBibliotekPlatsMedlem(resource.data.groupId) && resource.data.skapadAv.uid == request.auth.uid)
          || opsBibliotekPlatsAdmin(resource.data.groupId)
        );
      allow delete: if (opsBibliotekPlatsMedlem(resource.data.groupId) && resource.data.skapadAv.uid == request.auth.uid)
        || opsBibliotekPlatsAdmin(resource.data.groupId);
    }
`;
}

/**
 * Regelfragmentet för HTML-dokumentens ersatta versioner (0.156.0, cllp/ops-framework#472): ett dokument per ersatt version, `<postId>|<nr>`, som bara skrivs och aldrig ändras eller raderas.
 *
 * ══ ⛔ VAD SOM GÄLLER, OCH VARFÖR ═══════════════════════════════════════
 *
 *   - LÄSA: den som får läsa dokumentets plats (`opsBibliotekPlatsMedlem`, alltså gruppens medlemskap, Mitt bibliotek, en händelses och så vidare). Samma behörighet som posten. Platsen står på versionsdokumentet.
 *   - SKAPA: bara tillsammans med att posten går vidare till nästa version, i SAMMA skrivning (en batch eller transaktion). Dokumentet ska vara exakt posten SOM DEN VAR: samma plats, samma fil, samma skrivare (`skapadAv`, eller förra
 *     versionens `av`) och samma tid (`skapad`, eller förra versionens `tid`), och numret ska vara postens nuvarande. Efter skrivningen ska posten ha fått en annan fil (`getAfter`): ett dokument skrivs inte i förväg eller utan att posten går vidare.
 *     Dokumentet har ingen egen behörighetsprövning, och det är avsiktligt: det kan inte skrivas utan att POSTEN i samma skrivning byter fil, och en fil byts bara av den som får ändra posten (skaparen, ägare eller admin) och bara till nästa nummer, av den som står som
 *     versionens skrivare (`opsBibliotekHtmlSteg`). Mutationsprovet visade att behörigheten, kravet på nästa nummer och skrivaren inte gick att skilja åt mellan de två reglerna, så varje villkor står på ETT ställe (regel 2). Nyckeln är `<postId>|<nr>` och ingen annan: den är constrainten som gör att två samtidiga uppdateringar ur samma version inte båda kan lyckas.
 *   - ÄNDRA och RADERA: aldrig. "Den förra finns kvar" är hela poängen, och en historik som går att skriva om är ingen historik. När ett dokument tas bort för gott gör servern det (Admin SDK, som går förbi reglerna) tillsammans med posten.
 *
 * ⛔ KOSTNADEN ÄR MÄTT (`rules/__tests__/htmldokument.test.mjs`), inte uppskattad: dokumentet bär fyra anrop (posten före och efter, och att den finns före och efter) plus medlemskapet.
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNEN. Appen skickar båda: samlingen för versionerna (`namn`) och samlingen för posterna (`bibliotek`, samma som `bibliotekregelfragment`). Fragmentet använder funktionerna som `bibliotekregelfragment` skriver
 * (`opsBibliotekPlatsMedlem`, `opsBibliotekPlatsAdmin`, `opsBibliotekArHtml`, `opsBibliotekVersionNr`) och ska limmas in efter det, med `versioner: namn` angivet där.
 *
 * @param {string} namn Samlingsnamnet appen valt för versionerna.
 * @param {{ bibliotek: string }} sokvag `bibliotek`: appens biblioteksamling (samma namn som `bibliotekregelfragment(namn)`).
 * @returns {string}
 */
export function versionsregelfragment(namn, sokvag) {
  const samling = kontrolleraNamn(namn, "versioner");
  const bibliotek = kontrolleraNamn(sokvag?.bibliotek, "bibliotek");
  if ((/** @type {readonly string[]} */ (Object.values(GRUNDSAMLINGAR))).includes(samling)) {
    throw new Error(`versionsregelfragment: samlingen "${samling}" är en av ramverkets egna (${Object.values(GRUNDSAMLINGAR).join(", ")}). Versionerna har en egen samling, för ett andra block på en samling lägger en andra regel på den.`);
  }
  if (samling === bibliotek) throw new Error(`versionsregelfragment: versionerna och posterna kan inte dela samling ("${samling}"). Ett versionsdokument är ingen bibliotekspost.`);
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const post = `/databases/$(database)/documents/${bibliotek}/$(d.postId)`;
  return `    // ══ Ramverkets HTML-versioner i Biblioteket (0.156.0). GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, versionsregelfragment() i src/lib/regler.js. Kräver bibliotekregelfragment() ovanför, anropad med versioner: '${samling}'.

    // Ett versionsdokument för den ersatta versionen, skrivet i samma skrivning som posten går vidare till nästa version. Exists före get: ett get på något som inte finns är ett fel, inte ett nej.
    function opsBibliotekVersionsdokGiltig(d, id) {
      return d.keys().hasOnly([${lista(VERSIONSFALT)}])
        && d.postId is string
        && d.postId.matches('${regelRegex(POSTIDFORM)}')
        && d.nr is int
        && d.nr >= 1
        && d.nr < ${MAX_HTMLVERSION}
        && id == d.postId + '|' + string(d.nr)
        && exists(${post})
        && existsAfter(${post})
        && opsBibliotekArHtml(get(${post}).data)
        && get(${post}).data.groupId == d.groupId
        && opsBibliotekVersionNr(get(${post}).data) == d.nr
        && d.fil == get(${post}).data.fil
        && d.av == (get(${post}).data.get('version', null) == null ? get(${post}).data.skapadAv : get(${post}).data.version.av)
        && d.tid == (get(${post}).data.get('version', null) == null ? get(${post}).data.skapad : get(${post}).data.version.tid)
        && getAfter(${post}).data.fil.sokvag != d.fil.sokvag;
    }

    match /${samling}/{id} {
      allow read: if opsBibliotekPlatsMedlem(resource.data.groupId);
      allow create: if opsBibliotekVersionsdokGiltig(request.resource.data, id);
      allow update, delete: if false;
    }
`;
}

/**
 * Regelfragmentet för gruppens egna platser i Biblioteket (0.155.0, cllp/ops-framework#469): namnet, vem som skapade platsen och om den är arkiverad.
 *
 * ══ ⛔ VAD SOM GÄLLER, OCH VARFÖR ═══════════════════════════════════════
 *
 *   - NYCKELN: `<grupp>|<id>` (`platsnyckel`), och nyckeln måste börja med radens EGEN grupp och sluta på ett plats-id (`PLATSIDFORM`). Det är det som gör id:t unikt per grupp: ett andra dokument med samma
 *     nyckel kan inte finnas, och en admin i grupp A kan inte skapa `B|x` med `groupId: "A"` (samma lärdom som katalogens nyckel, 0.33.0). Id:t lagras inte på raden.
 *   - LÄSA: aktiv medlem i radens grupp, också en agent. Platserna är bara namn, och agenten behöver listan för att hitta filerna (cllp/ops-framework#469 punkt 5). Det är ingen skillnad mot gruppens
 *     bibliotek, som en agent redan läser. En fråga utan `groupId` går inte att bevisa och nekas.
 *   - SKAPA: aktiv medlem som är en person (inte en agent), som sig själv (`skapadAv.uid`, typen `manniska`, och aldrig `via`), med `skapad` nära serverns klocka, `arkiverad: false` och exakt fälten i `PLATSFALT`.
 *   - BYTA NAMN OCH ARKIVERA: den som skapade platsen, eller ägare och admin i gruppen, alla som aktiva medlemmar och personer. Bara `namn` och `arkiverad` kan ändras; gruppen, skaparen och `skapad` står stilla.
 *     `arkiverad` går åt båda håll: en arkiverad plats tas fram igen, annars kunde filerna på den aldrig nås och flyttas ut.
 *   - RADERA: aldrig. "Varför försvann den" frågas alltid i efterhand, och posterna på platsen pekar på id:t.
 *   - FÖRVALTAD AV EN MODUL (`forvaltas: { modul }`): en klient sätter inte fältet vid skapandet, och på en plats som har det ändrar ingen klient något alls (namn, arkivering eller fältet självt). Bara servern
 *     (Admin SDK, som går förbi reglerna) skapar en förvaltad plats och ändrar dess namn och arkivering, med `byggForvaltadPlats` och `uppdateraForvaltadPlats`. Ingen ny uppslagning: villkoren läser bara fält på
 *     dokumentet, så kostnaden är oförändrad. Skälet (regel 2): projektets namn och platsens namn får inte kunna säga olika saker, och servern skriver båda i samma transaktion.
 *
 * ⛔ REGELN PRÖVAR INTE ATT NAMNET ÄR UNIKT. Det vore en lista att gå igenom, och det går inte i en regel. Klienten avvisar ett dubblettnamn (`platsnamnFel`), och ett dubblettnamn som ändå skrivs skadar inget:
 * id:t är nyckeln. Och reglerna för POSTERNA (`bibliotekregelfragment` med `platser: true`) slår inte upp den här samlingen alls: gruppen står i platsens id. En post kan alltså skrivas till en plats som saknar
 * dokument, och den syns då inte i växlaren. Det är medvetet (ingen extra uppslagning, regel 13) och postens behörighet är densamma som i gruppens bibliotek.
 *
 * ⛔ KOSTNADEN ÄR FAST OCH MÄTT: medlemskapet (exists och get på samma dokument, två anrop av tio) och inget mer, för alla vägar. Se `rules/__tests__/platser.test.mjs`.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET. Fragmentet använder `opsArMedlem`, `opsMedlemskapet` och `opsArAdmin` ur `regelfragment()`, och ska limmas in efter det. Namnet får inte vara en av ramverkets egna samlingar.
 *
 * @param {string} namn Samlingsnamnet appen valt.
 * @returns {string}
 */
export function platsregelfragment(namn) {
  const samling = kontrolleraNamn(namn, "platser");
  if ((/** @type {readonly string[]} */ (Object.values(GRUNDSAMLINGAR))).includes(samling)) {
    throw new Error(`platsregelfragment: samlingen "${samling}" är en av ramverkets egna (${Object.values(GRUNDSAMLINGAR).join(", ")}). Platserna har en egen samling, för ett andra block på en samling lägger en andra regel på den.`);
  }
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  return `    // ══ Ramverkets platser i Biblioteket (0.155.0). GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, platsregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.

${nuRegelfunktion("opsPlatsernaNu")}

    // Platsens fält. Skaparen är en person och aldrig \`via\`: en plats skapas av en medlem i klienten, inte av en nyckel. Namnet trimmas som i biblioteket (Firestores trim tar bara U+0000 till U+0020).
    function opsPlatsGiltig(d) {
      return d.keys().hasOnly([${lista(PLATSFALT_FORVALTAD)}])
        && d.namn is string
        && d.namn.trim().size() > 0
        && d.namn.size() <= ${MAX_PLATSNAMN}
        && d.arkiverad is bool
        && d.skapadAv.keys().hasOnly([${lista(SKAPARFALT)}])
        && d.skapadAv.namn is string
        && d.skapadAv.namn.size() <= ${MAX_SKAPARNAMN}
        && d.skapadAv.typ == "manniska"
        && d.skapadAv.kalla is string
        && d.skapadAv.kalla.size() <= ${MAX_SKAPARKALLA};
    }

    // Den som får byta namn och arkivera: skaparen, eller ägare och admin, alla som aktiva medlemmar och personer. Medlemskapet är ett dokument (exists och get), oavsett gren.
    function opsFarAndraPlatsen(gid, skapare) {
      return opsArMedlem(gid)
        && opsMedlemskapet(gid).data.typ == 'person'
        && (skapare == request.auth.uid
          || opsMedlemskapet(gid).data.roll == 'agare'
          || opsMedlemskapet(gid).data.roll == 'admin');
    }

    match /${samling}/{id} {
      allow read: if opsArMedlem(resource.data.groupId);
      allow create: if opsArMedlem(request.resource.data.groupId)
        && opsMedlemskapet(request.resource.data.groupId).data.typ == 'person'
        && id.matches(request.resource.data.groupId + '[${PLATSNYCKEL_AVGRANSARE}]${regelRegex(PLATSIDFORM)}')
        && request.resource.data.skapadAv.uid == request.auth.uid
        && opsPlatsernaNu(request.resource.data.skapad)
        && request.resource.data.arkiverad == false
        && !('forvaltas' in request.resource.data)
        && opsPlatsGiltig(request.resource.data);
      allow update: if request.resource.data.groupId == resource.data.groupId
        && !('forvaltas' in resource.data)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(["namn", "arkiverad"])
        && opsPlatsGiltig(request.resource.data)
        && opsFarAndraPlatsen(resource.data.groupId, resource.data.skapadAv.uid);
      allow delete: if false;
    }
`;
}

/**
 * Regelfragmentet för gruppens minne (lifehub.app#66).
 *
 * ══ ⛔ VAD SOM GÄLLER ═════════════════════════════════════════════════
 *
 *   - LÄSA: aktiv medlem i radens grupp. En fråga utan \`groupId\` går inte att bevisa.
 *   - SKAPA (lyfta): aktiv medlem som är en person, som sig själv (\`lyftAv.uid\`), med
 *     \`lyftAv.typ == "manniska"\` och klockslagen nära serverns.
 *   - ÄNDRA OCH RADERA: den som lyfte raden, eller gruppens ägare. Inte admin.
 *     Gruppen, källan, vem och \`lyft\` står stilla vid en ändring.
 *
 * ⛔ AGENTEN SKRIVER ALDRIG. En klient med medlemskapstypen agent nekas, och en person
 * som sätter typen agent på \`lyftAv\` nekas också. Det finns ingen skrivväg i agentens namn.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET. Fragmentet använder \`opsArMedlem\` och \`opsArAgare\`
 * ur \`regelfragment()\`, och ska limmas in efter det.
 *
 * `nekaUrMejl` (cllp/lifehub.app#1837): samtalens samlingsnamn, samma som till `samtalsregelfragment` (hela objektet går att skicka; `samtal`, `meddelanden` och
 * `tradar` läses). Med den nekas en NY minnesrad vars källmeddelande bär fältet `urMejl`. En källa som inte finns går som förut. Radens ändring prövas inte mot källan:
 * källan står stilla, och texten skrivs ändå fritt av den som får ändra.
 *
 * @param {string} namn Samlingsnamnet appen valt.
 * @param {{ nekaUrMejl?: { samtal?: string, meddelanden?: string, tradar?: string } }} [val]
 * @returns {string}
 */
export function minnesregelfragment(namn, { nekaUrMejl } = {}) {
  const samling = kontrolleraNamn(namn, "minne");
  // ⛔ TEXT UR ETT MEJL GÅR INTE TILL MINNET (cllp/lifehub.app#1837). Utan nyckeln är fragmentet byte för byte det förra.
  let urMejlFunktion = "";
  if (nekaUrMejl !== undefined) {
    if (!nekaUrMejl || typeof nekaUrMejl !== "object") throw new Error("minnesregelfragment: nekaUrMejl är samtalens samlingsnamn ({ samtal, meddelanden, tradar }) eller utelämnat.");
    const samtal = kontrolleraNamn(nekaUrMejl.samtal ?? "samtal", "samtal");
    const meddelanden = kontrolleraNamn(nekaUrMejl.meddelanden ?? "meddelanden", "meddelanden");
    const tradar = nekaUrMejl.tradar === undefined ? null : kontrolleraNamn(nekaUrMejl.tradar, "tradar");
    const iSamtalet = `/databases/$(database)/documents/${samtal}/$(k.samtal)/${meddelanden}/$(k.meddelande)`;
    const vag = tradar
      ? `k.slag == "trad" && k.trad != k.meddelande\n        ? opsMinneMeddelandeUrMejl(/databases/$(database)/documents/${samtal}/$(k.samtal)/${tradar}/$(k.trad)/${meddelanden}/$(k.meddelande))\n        : opsMinneMeddelandeUrMejl(${iSamtalet})`
      : `opsMinneMeddelandeUrMejl(${iSamtalet})`;
    urMejlFunktion = `
    // Källmeddelandet bär urMejl (satt av servern). En källa som inte finns nekar ingenting.
    function opsMinneMeddelandeUrMejl(vag) {
      return exists(vag) && 'urMejl' in get(vag).data;
    }

    function opsMinneUrMejl(k) {
      return ${vag};
    }
`;
  }
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  if (MINNESKALLOR.join(",") !== "samtal,trad,meddelande") {
    throw new Error(`minnesregelfragment: källorna är ${MINNESKALLOR.join(", ")}. Fragmentet har grenar för samtal, trad och meddelande, och en ny källa behöver sin egen.`);
  }

  return `    // ══ Ramverkets minne. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, minnesregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.

${nuRegelfunktion("opsMinnetNu")}

    function opsMinnesradGiltig(d) {
      return d.keys().hasOnly([${lista(MINNESFALT)}])
        && d.text.trim().size() > 0
        && d.text.size() <= ${MAX_MINNESTEXT}
        && d.kalla.keys().hasOnly([${lista(MINNESKALLAFALT)}])
        && (d.kalla.slag == "samtal" || d.kalla.slag == "trad" || d.kalla.slag == "meddelande")
        && d.kalla.samtal.size() > 0
        && d.kalla.samtal.size() <= ${MAX_MINNESID}
        && d.kalla.meddelande.size() > 0
        && d.kalla.meddelande.size() <= ${MAX_MINNESID}
        && d.kalla.trad.size() <= ${MAX_MINNESID}
        && (
          (d.kalla.slag == "trad" && d.kalla.trad.size() > 0)
          || (d.kalla.slag != "trad" && d.kalla.trad.size() == 0)
        )
        && d.lyftAv.keys().hasOnly([${lista(SKAPARFALT)}])
        && d.lyftAv.namn is string
        && d.lyftAv.typ == "manniska"
        && d.lyftAv.kalla is string
        && d.andrad >= d.lyft;
    }
${urMejlFunktion}
    function opsFarAndraMinnet() {
      return (opsArMedlem(resource.data.groupId) && resource.data.lyftAv.uid == request.auth.uid)
        || opsArAgare(resource.data.groupId);
    }

    match /${samling}/{id} {
      allow read: if opsArMedlem(resource.data.groupId);
      allow create: if opsArMedlem(request.resource.data.groupId)
        && opsMedlemskapet(request.resource.data.groupId).data.typ == 'person'
        && request.resource.data.lyftAv.uid == request.auth.uid
        && opsMinnetNu(request.resource.data.lyft)
        && opsMinnetNu(request.resource.data.andrad)
        && opsMinnesradGiltig(request.resource.data)${nekaUrMejl ? "\n        && !opsMinneUrMejl(request.resource.data.kalla)" : ""};
      allow update: if opsFarAndraMinnet()
        && request.resource.data.groupId == resource.data.groupId
        && request.resource.data.kalla == resource.data.kalla
        && request.resource.data.lyftAv == resource.data.lyftAv
        && request.resource.data.lyft == resource.data.lyft
        && opsMinnetNu(request.resource.data.andrad)
        && opsMinnesradGiltig(request.resource.data);
      allow delete: if opsFarAndraMinnet();
    }
`;
}

/**
 * Regelfragmentet för personens kalenderval: vilka kalendrar som syns och hur, per grupp (0.151.0, CP 2026-10-28).
 *
 * ══ ⛔ VAD SOM GÄLLER, OCH VARFÖR ═══════════════════════════════════════
 *
 * Före 0.151.0 låg valen i webbläsarens `localStorage` och följde enheten: "Väljer jag ram i mobilen syns det inte på datorn." Nu bor de på kontot, ett dokument per person och grupp
 * under `<användare>/{uid}/<samling>/{gruppId}`, och reglerna är de strängaste ramverket har:
 *
 *   - LÄSA OCH SKRIVA: BARA PERSONEN SJÄLV (`{uid}` i sökvägen är den inloggade). Inte en gruppmedlem, inte en admin, inte ägaren: det här är hur NÅGON ser sin egen kalender, och
 *     en annans val är ingen annans sak. Samma form som `minaKalendrar`.
 *   - ⛔ SKRIVA KRÄVER ETT AKTIVT MEDLEMSKAP I GRUPPEN (0.152.0, cllp/ops-framework#459): `opsArMedlem(gid)`, där `gid` är dokumentets id. Granskningen av lifehub.app#484 mätte i
 *     emulatorn att en inloggad person kunde skapa `users/{egen}/kalenderval/{gruppId}` för en grupp hen aldrig varit med i: inget läckage (ingen annan läser dokumentet) men ett kostnadshål,
 *     en egen undersamling som kan fyllas med dokument. Medlemskapet läses ur samma samling som resten av ramverkets regler (`regelfragment({ medlemskap })`), så fragmentet FÅR INGEN NY
 *     PARAMETER: appen skickar redan samlingsnamnet dit, och ramverket känner det inte här heller. LÄSNINGEN kräver inget medlemskap: en person som lämnat gruppen läser sitt gamla
 *     dokument (ingen vy frågar efter det), och en `list` på samlingen kan inte pröva ett medlemskap per dokument.
 *   - RADERA: aldrig. "Alla kalendrar" skriver ett tomt dokument, och ett tomt dokument är ett val (en annan enhet ska få det).
 *   - FORMEN: exakt fälten `v`, `syns`, `visning` och (bara efter "Visa bara den här") `fore`; `v == 1`; de tre kartorna är kartor med högst `MAX_KALENDERVAL` poster; `syns` och `fore`
 *     har bara sanningsvärden, `visning` bara `handelser`, `ram` och `bada` (`KALENDERVISNINGAR`). Allt härlett ur `src/lib/kalendersynlighet.js`, samma som klientens läsare prövar med.
 *   - DOKUMENTETS ID ÄR GRUPPENS, i `ID_FORM`. Ramverket tolkar inte appens minnesnyckel (`person:grupp`): `createKalendervalskalla` binder ihop person och grupp.
 *
 * ⛔ NYCKLARNA I KARTORNA PRÖVAS (0.152.0, cllp/ops-framework#459). Före 0.152.0 stod här att de inte prövades eftersom en regel inte har någon loop. Det var sant om loopen och fel om slutsatsen:
 * 200 nycklar på 1 400 tecken vardera gav ungefär 280 kB i ett enda dokument. `keys().join(',')` ger EN sträng av alla nycklar, och ett `matches()` på den prövar varje nyckel mot
 * `KALENDERVALNYCKEL_FORM` (en kalenderrads id, högst `MAX_KALENDERVALNYCKEL` tecken). Skiljetecknet `,` ingår inte i formen, men `matches()` ensamt släpper in EN nyckel som innehåller kommatecken
 * (`a,b,c,...` ser ut som många korta nycklar och kan vara hur lång som helst): mätt i emulatorn innan `split(',').size() == keys().size()` lades till. Det som ändå är sant kvar: bara personen själv skriver sitt eget dokument, och ett fel VÄRDE kan bara göra att personens EGEN kalender ser fel ut.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET. Appen skickar det, och samma namn till `createKalendervalskalla`. Reglerna ska vara deployade INNAN klienten börjar skriva: en regel i
 * `main` är inte en regel i produktion. Fragmentet använder `opsInloggad` och `opsArMedlem` ur `regelfragment()`, och ska limmas in efter det.
 *
 * @param {string} namn Samlingsnamnet appen valt.
 * @param {{ anvandare?: string }} [sokvag] Användarsamlingen. Förval `users`, samma som `kalenderregelfragment`.
 * @returns {string}
 */
export function kalendervalsregelfragment(namn, sokvag = {}) {
  const samling = kontrolleraNamn(namn, "kalenderval");
  const anvandare = kontrolleraNamn(sokvag.anvandare ?? "users", "anvandare");
  const lista = (/** @type {readonly (string|boolean)[]} */ f) => f.map((x) => (typeof x === "boolean" ? String(x) : `"${x}"`)).join(", ");
  const idMonster = regelRegex(ID_FORM);
  const karta = (/** @type {string} */ falt, /** @type {readonly (string|boolean)[]} */ tillatna) =>
    `${falt} is map && ${falt}.size() <= ${MAX_KALENDERVAL} && opsKalendervalNycklar(${falt}) && ${falt}.values().hasOnly([${lista(tillatna)}])`;
  const nyckel = regelRegex(KALENDERVALNYCKEL_FORM);

  return `    // ══ Ramverkets kalenderval. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, kalendervalsregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.
    // Bara personen själv läser och skriver sitt dokument, och skriver bara för en grupp hen är aktiv medlem i. Dokumentets id är gruppens.

    // ⛔ Alla nycklar i en karta, prövade mot en kalenderrads id. En regel har ingen loop: nycklarna slås ihop till en sträng som prövas i ett svep.
    // Antalet delar efter en delning på skiljetecknet ska vara lika med antalet nycklar: en nyckel med ett kommatecken i ser annars ut som två nycklar på 80 tecken var.
    function opsKalendervalNycklar(k) {
      return k.size() == 0
        || (k.keys().join(',').matches('${nyckel}(,${nyckel})*')
          && k.keys().join(',').split(',').size() == k.size());
    }

    function opsKalendervalGiltigt(d) {
      return d.keys().hasOnly([${lista(KALENDERVALFALT)}])
        && d.keys().hasAll(["v", "syns", "visning"])
        && d.v == 1
        && ${karta("d.syns", [true, false])}
        && ${karta("d.visning", KALENDERVISNINGAR)}
        && (!('fore' in d) || (${karta("d.fore", [true, false])}));
    }

    match /${anvandare}/{uid}/${samling}/{gid} {
      allow read: if opsInloggad() && request.auth.uid == uid;
      allow create, update: if opsInloggad() && request.auth.uid == uid
        && gid.matches('${idMonster}')
        && gid.size() <= ${MAX_KALENDERVALGRUPP}
        && opsArMedlem(gid)
        && opsKalendervalGiltigt(request.resource.data);
      allow delete: if false;
    }
`;
}

/**
 * Regelfragmentet för en moduls egna inställningar, en rad per grupp och modul (0.88.0).
 *
 * ══ ⛔ PINNEN SKRIVS INTE HÄR ══════════════════════════════════════════
 *
 * "Visa i huvudmenyn" bor på gruppen (`groups.huvudmeny`, ägarfält sedan 0.83.0).
 * Den här samlingen är bara de fält modulen själv deklarerat. En post med id
 * `visaIHuvudmenyn` nekas, så de två inte kan säga olika saker om samma ikon.
 *
 * ══ ⛔ VAD SOM GÄLLER ═════════════════════════════════════════════════
 *
 *   - LÄSA: aktiv medlem i radens grupp.
 *   - SKAPA OCH ÄNDRA: gruppens ägare, och bara en person (`typ == 'person'`),
 *     som sig själv (`uppdateradAv.uid` och `uppdateradAv.typ == "manniska"`).
 *     En admin skriver inte. En agent skriver inte, varken som medlem eller
 *     genom att en person sätter typen agent på `uppdateradAv`.
 *   - RADERA: nej. En modul utan sparade värden läses som sina förval.
 *   - `groupId` och `modulId` står stilla vid en ändring. Klockan är serverns.
 *
 * ⛔ DUBBLA ID I LISTAN FÅNGAS I KLIENTEN (`lasInstallningsvarden`), inte här.
 * Reglerna har ingen loop som jämför par. Formen på varje post rullas ut till
 * `MAX_MODULINSTALLNINGAR`, samma tal som byggaren.
 *
 * ⛔ DOKUMENTETS ID SÄTTS AV KLIENTEN (`modulinstallningsId`: längd, tilde,
 * grupp, tilde, modul), MEN REGLERNA BINDER DET TILL KROPPEN (0.93.0).
 *
 * Här stod förut att reglerna bara läste kroppen. Det var ett hål: ägaren av
 * grupp A kunde skapa en rad vars kropp sa `groupId: A` på det id som grupp B
 * skulle använda. Klienten läser raden på `modulinstallningsId(B, modul)`, hittar
 * A:s innehåll där, och B:s ägare kan inte skriva över den, eftersom `update`
 * prövar ägarskap mot radens `groupId`, alltså A. Raden var låst åt fel håll.
 *
 * Nu kräver både `create` och `update` att id:t har tre delar skilda av `~`, att
 * del två är kroppens `groupId` och del tre kroppens `modulId`. Det går att
 * läsa entydigt eftersom `ID_FORM` (som både `groupId` och `modulId` måste
 * matcha) inte släpper in ett tilde. Del ett, längden i bas 36, jämförs inte:
 * Firestore har inget tal i bas 36, och en fel längd kan bara ge en dubblett
 * under ägarens egen grupp, som klienten aldrig läser.
 *
 * ⛔ INGEN ÄNDRING AV GRUPPDOKUMENTETS REGLER. `typavvikelser` och
 * `externaDatakallor` ligger redan på uttryckstaket (#223). En egen samling
 * håller den här valideringen borta från gruppen.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET. Fragmentet använder `opsArMedlem`,
 * `opsArAgare` och `opsMedlemskapet` ur `regelfragment()`, och ska limmas in efter det.
 *
 * @param {string} namn Samlingsnamnet appen valt.
 * @returns {string}
 */
export function modulinstallningsregelfragment(namn) {
  const samling = kontrolleraNamn(namn, "modulinstallningar");
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const idMonster = regelRegex(ID_FORM);
  const poster = Array.from({ length: MAX_MODULINSTALLNINGAR }, (_, i) => `(d.varden.size() <= ${i} || opsModulinstallningPost(d.varden[${i}]))`).join("\n        && ");

  return `    // ══ Ramverkets modulinställningar. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, modulinstallningsregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.
    // Pinnen visaIHuvudmenyn skrivs på gruppen, inte här. Dubbla id i listan fångas i klienten.

${nuRegelfunktion("opsModulinstallningNu")}

    function opsModulinstallningPost(p) {
      return p.keys().hasOnly([${lista(INSTALLNINGSVARDEFALT)}])
        && p.id.matches('${idMonster}')
        && p.id.size() <= ${MAX_INSTALLNINGSID}
        && p.id != "${VISA_I_HUVUDMENYN}"
        && (
          (p.typ == "boolean" && p.bool is bool && p.text == "")
          || (p.typ == "text" && p.text.size() <= ${MAX_INSTALLNINGSTEXT} && p.bool == false)
        );
    }

    // Dokumentets id är tre delar skilda av tilde: längd, grupp, modul. Grupp och modul måste vara kroppens egna.
    // ID_FORM släpper inte in ett tilde, så uppdelningen är entydig.
    function opsModulinstallningIdStammer(id, d) {
      return id.split('~').size() == 3
        && id.split('~')[1] == d.groupId
        && id.split('~')[2] == d.modulId;
    }

    function opsModulinstallningRadGiltig(d) {
      return d.keys().hasOnly([${lista(MODULINSTALLNINGFALT)}])
        && d.groupId.matches('${idMonster}')
        && d.groupId.size() <= ${MAX_INSTALLNINGSGRUPP}
        && d.modulId.matches('${idMonster}')
        && d.modulId.size() <= ${MAX_INSTALLNINGSGRUPP}
        && d.varden.size() <= ${MAX_MODULINSTALLNINGAR}
        && ${poster}
        && d.uppdateradAv.keys().hasOnly([${lista(SKAPARFALT)}])
        && d.uppdateradAv.namn is string
        && d.uppdateradAv.typ == "manniska"
        && d.uppdateradAv.kalla is string
        && d.uppdateradAv.uid == request.auth.uid;
    }

    match /${samling}/{id} {
      allow read: if opsArMedlem(resource.data.groupId);
      allow create: if opsArAgare(request.resource.data.groupId)
        && opsMedlemskapet(request.resource.data.groupId).data.typ == 'person'
        && opsModulinstallningIdStammer(id, request.resource.data)
        && opsModulinstallningNu(request.resource.data.uppdaterad)
        && opsModulinstallningRadGiltig(request.resource.data);
      allow update: if opsArAgare(resource.data.groupId)
        && opsMedlemskapet(resource.data.groupId).data.typ == 'person'
        && request.resource.data.groupId == resource.data.groupId
        && request.resource.data.modulId == resource.data.modulId
        && opsModulinstallningIdStammer(id, request.resource.data)
        && opsModulinstallningNu(request.resource.data.uppdaterad)
        && opsModulinstallningRadGiltig(request.resource.data);
      allow delete: if false;
    }
`;
}

/**
 * Regelfragmentet för ALL data i beskrivna appar, en samling för alla appar (beslut 0005, lifehub.app#213).
 *
 * ══ ⛔ VAD SOM GÄLLER ═════════════════════════════════════════════════
 *
 *   - LÄSA: aktiv medlem i radens grupp. En fråga utan `groupId` går inte att bevisa och nekas.
 *   - SKAPA: aktiv medlem som är en person (inte en agent), som sig själv (`skapadAv.uid`), med `skapad` och `andrad` nära
 *     serverns klocka och en rad med rätt form.
 *   - ÄNDRA: den som skapade raden, eller ägare eller admin i gruppen, och admin bara som person (`typ == 'person'`, som i
 *     beskrivningarna: en agent med adminroll skriver inte i gruppens rader). Gruppen, appen, listan, skaparen och `skapad`
 *     står stilla, och `andrad` är serverns klocka.
 *   - RADERA: den som skapade raden (med aktivt medlemskap), eller ägare eller admin i gruppen, admin bara som person.
 *
 * ══ ⛔ REGELN ÄR EN FÖR ALLA APPAR, OCH DEN VET INTE VAD EN APP HANDLAR OM ═════
 *
 * Beslut 0005: "all moduldata ligger i ett generiskt hem med `groupId`, och en regel gäller för alla moduler: gruppens aktiva
 * medlemmar." Regeln läser därför aldrig beskrivningen. Det skulle kräva ett `get()` av appens beskrivning vid varje skrivning, och
 * då hänger varje apps skrivning på ett annat dokument som kan saknas, ha ändrats eller ha fel form. Regeln låser FORMEN (rätt
 * fält, rätt grupp, `appId` och `lista` på id-form, högst `MAX_FALT` värden i `varden`) och `validateRad` i klienten och på
 * servern låser INNEHÅLLET (typ, längd, krav). Det betyder att en medlem som skriver förbi klienten kan lägga ett värde av fel
 * typ eller ett för långt värde i en rad i sin EGEN grupp (dokumentet är ändå högst en megabyte). ⛔ ANTALET rader är inte
 * begränsat alls: en regel kan inte räkna dokument i en samling, och beslut 0005 valde EN regel för all appdata utan en räknare per
 * grupp eller app. En medlem kan alltså skriva hur många rader som helst i sin grupp. Det är en känd lucka och inget beslut om att
 * ingen gräns behövs, och en gräns hör till en server som räknar, inte till regeln. Vyn kortar det den ritar och söker
 * (`OpsBeskrivenApp`, `kapa`) och visar värden av fel typ som text, den kastar inte. Ingen annan grupp ser raden, och ingen annan
 * medlems rad går att ändra. `skapadAv.namn` och `skapadAv.kalla` har tak (`MAX_SKAPARNAMN`, `MAX_SKAPARKALLA`), för det är de
 * två texterna i raden som ritas utan att passera beskrivningen.
 *
 * ⛔ INGEN LOOP OVER VÄRDENA, och det är med flit. Firestore räknar högst 1000 uttryck per skrivning, och en regel som prövade
 * varje värde för sig gick över taket redan med 48 tal i biblioteket (https://github.com/cllp/ops-framework/issues/349). Här
 * prövas `varden` med två uttryck, `is map` och `size()`, hur många fält appen än har.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET. Fragmentet använder `opsArMedlem`, `opsMedlemskapet` och `opsArAdmin` ur
 * `regelfragment()`, och ska limmas in efter det. Reglerna ska vara deployade INNAN klienten börjar läsa samlingen: en regel i
 * `main` är inte en regel i produktion.
 *
 * ⛔ `via` PÅ SKAPAREN (0.135.0, lifehub.app#409): som i biblioteket. En rad som en personlig API-nyckel skrev bär `skapadAv.via`, skrivet av servern. En klient skriver det aldrig,
 *   men får ändra en rad med ett oförändrat märke (`opsSkaparstampel`).
 *
 * @param {string} namn Samlingsnamnet appen valt.
 * @returns {string}
 */
export function beskrivenappdataregelfragment(namn) {
  const samling = kontrolleraNamn(namn, "beskrivenappdata");
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const idMonster = regelRegex(BESKRIVNINGSIDFORM);

  return `    // ══ Ramverkets beskrivna appar, raderna. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, beskrivenappdataregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.
    // Värdenas typ och längd prövas av validateRad i klienten och på servern, inte här: se funktionens huvud.

${nuRegelfunktion("opsBeskrivenappNu")}

    function opsBeskrivenappRadGiltig(d) {
      return d.keys().hasOnly([${lista(BESKRIVENAPPDATAFALT)}])
        && d.appId.matches('${idMonster}')
        && d.lista.matches('${idMonster}')
        && d.varden is map
        && d.varden.size() <= ${MAX_FALT}
        && opsSkaparstampel(d.skapadAv, resource == null ? null : resource.data.get('skapadAv', null))
        && d.skapadAv.namn is string
        && d.skapadAv.namn.size() <= ${MAX_SKAPARNAMN}
        && d.skapadAv.typ == "manniska"
        && d.skapadAv.kalla is string
        && d.skapadAv.kalla.size() <= ${MAX_SKAPARKALLA}
        && d.andrad >= d.skapad;
    }

    match /${samling}/{id} {
      allow read: if opsArMedlem(resource.data.groupId);
      allow create: if opsArMedlem(request.resource.data.groupId)
        && opsMedlemskapet(request.resource.data.groupId).data.typ == 'person'
        && request.resource.data.skapadAv.uid == request.auth.uid
        && opsBeskrivenappNu(request.resource.data.skapad)
        && opsBeskrivenappNu(request.resource.data.andrad)
        && opsBeskrivenappRadGiltig(request.resource.data);
      allow update: if request.resource.data.groupId == resource.data.groupId
        && request.resource.data.appId == resource.data.appId
        && request.resource.data.lista == resource.data.lista
        && request.resource.data.skapad == resource.data.skapad
        && request.resource.data.skapadAv == resource.data.skapadAv
        && opsBeskrivenappNu(request.resource.data.andrad)
        && opsBeskrivenappRadGiltig(request.resource.data)
        && (
          (opsArMedlem(resource.data.groupId) && resource.data.skapadAv.uid == request.auth.uid)
          || (opsArAdmin(resource.data.groupId) && opsMedlemskapet(resource.data.groupId).data.typ == 'person')
        );
      allow delete: if (opsArMedlem(resource.data.groupId) && resource.data.skapadAv.uid == request.auth.uid)
        || (opsArAdmin(resource.data.groupId) && opsMedlemskapet(resource.data.groupId).data.typ == 'person');
    }
`;
}

/**
 * Regelfragmentet för beskrivningarna själva, en rad per grupp och app (beslut 0005, lifehub.app#213).
 *
 * ══ ⛔ VAD SOM GÄLLER ═════════════════════════════════════════════════
 *
 *   - LÄSA: aktiv medlem i radens grupp.
 *   - SKAPA, ÄNDRA OCH RADERA: ägare eller admin i gruppen, och bara en person (`typ == 'person'`), som sig själv vid
 *     skapande (`skapadAv.uid`). En vanlig medlem skriver inte: en beskrivning bestämmer vad gruppens medlemmar ser och skriver,
 *     och det är gruppens förvaltares sak. Gruppens ägare slår sedan på appen (`groups.moduler`, ägarfält).
 *   - Gruppen, appens id, skaparen och `skapad` står stilla vid en ändring. Klockan är serverns.
 *
 * ⛔ SERVERN SKRIVER OCKSÅ, och regeln behöver inget för det: appens Cloud Function (agentens `skapaApp`) skriver med Admin SDK, som
 * går förbi reglerna. Därför validerar servern med `validateBeskrivning` och bygger dokumentet med `byggBeskrivningsdokument`, samma
 * funktioner som klienten. Det är servern som prövar innehållet, och regeln är skalet runt det.
 *
 * ⛔ REGELN LÅSER BARA BESKRIVNINGENS YTTERSTA FORM: rätt fält, `format`, id på id-form, namnets längd och antalet listor. Resten
 * (fälttyper, alternativ, rubrikfält) prövar `validateBeskrivning`, som regeln inte kan uttrycka utan en loop över listor och
 * fält. En ägare som skriver förbi klienten kan alltså lägga en skev beskrivning i sin egen grupp, och vyn visar då appen som
 * trasig med felen (`createBeskrivningskalla.lista` släpper den inte igenom) i stället för att rita den.
 *
 * ⛔ DOKUMENTETS ID ÄR BUNDET TILL KROPPEN, samma skäl som modulinställningarna (0.93.0): id:t har tre delar skilda av `~` (längd,
 * grupp, app), grupp måste vara kroppens `groupId` och app måste vara `beskrivning.id`. Utan det kunde ägaren av grupp A skriva en
 * rad på grupp B:s id, och B:s ägare hade varit utelåst från sin egen app.
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNET. Fragmentet använder `opsArMedlem`, `opsArAdmin` och `opsMedlemskapet` ur
 * `regelfragment()`, och ska limmas in efter det.
 *
 * ⛔ `via` PÅ SKAPAREN (0.135.0, lifehub.app#409): som i raderna. En admin skriver aldrig `via`, men får ändra en beskrivning med ett oförändrat märke.
 *
 * @param {string} namn Samlingsnamnet appen valt.
 * @returns {string}
 */
export function beskrivningsregelfragment(namn) {
  const samling = kontrolleraNamn(namn, "beskrivningar");
  const lista = (/** @type {readonly string[]} */ f) => f.map((x) => `"${x}"`).join(", ");
  const idMonster = regelRegex(BESKRIVNINGSIDFORM);

  return `    // ══ Ramverkets beskrivna appar, beskrivningarna. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, beskrivningsregelfragment() i src/lib/regler.js. Kräver regelfragment() ovanför.
    // Beskrivningens innehåll (fälttyper, alternativ, rubrikfält) prövas av validateBeskrivning, inte här: se funktionens huvud.

${nuRegelfunktion("opsBeskrivningNu")}

    // Dokumentets id är tre delar skilda av tilde: längd, grupp, app. Grupp och app måste vara kroppens egna.
    // Varken ID_FORM (gruppen) eller BESKRIVNINGSIDFORM (appen) släpper in ett tilde, så uppdelningen är entydig.
    function opsBeskrivningIdStammer(id, d) {
      return id.split('~').size() == 3
        && id.split('~')[1] == d.groupId
        && id.split('~')[2] == d.beskrivning.id;
    }

    function opsBeskrivningGiltig(d) {
      return d.keys().hasOnly([${lista(BESKRIVNINGSDOKUMENTFALT)}])
        && d.beskrivning.keys().hasOnly([${lista(BESKRIVNINGSFALT)}])
        && d.beskrivning.format == ${BESKRIVNINGSFORMAT}
        && d.beskrivning.id.matches('${idMonster}')
        && d.beskrivning.namn.trim().size() > 0
        && d.beskrivning.namn.size() <= ${MAX_BESKRIVNINGSNAMN}
        && d.beskrivning.beskrivning.size() <= ${MAX_APPBESKRIVNING}
        && d.beskrivning.listor is list
        && d.beskrivning.listor.size() >= ${MIN_LISTOR}
        && d.beskrivning.listor.size() <= ${MAX_LISTOR}
        && opsSkaparstampel(d.skapadAv, resource == null ? null : resource.data.get('skapadAv', null))
        && d.skapadAv.namn is string
        && d.skapadAv.namn.size() <= ${MAX_SKAPARNAMN}
        && d.skapadAv.typ == "manniska"
        && d.skapadAv.kalla is string
        && d.skapadAv.kalla.size() <= ${MAX_SKAPARKALLA}
        && d.andrad >= d.skapad;
    }

    match /${samling}/{id} {
      allow read: if opsArMedlem(resource.data.groupId);
      allow create: if opsArAdmin(request.resource.data.groupId)
        && opsMedlemskapet(request.resource.data.groupId).data.typ == 'person'
        && request.resource.data.skapadAv.uid == request.auth.uid
        && opsBeskrivningIdStammer(id, request.resource.data)
        && opsBeskrivningNu(request.resource.data.skapad)
        && opsBeskrivningNu(request.resource.data.andrad)
        && opsBeskrivningGiltig(request.resource.data);
      allow update: if opsArAdmin(resource.data.groupId)
        && opsMedlemskapet(resource.data.groupId).data.typ == 'person'
        && request.resource.data.groupId == resource.data.groupId
        && request.resource.data.beskrivning.id == resource.data.beskrivning.id
        && request.resource.data.skapad == resource.data.skapad
        && request.resource.data.skapadAv == resource.data.skapadAv
        && opsBeskrivningIdStammer(id, request.resource.data)
        && opsBeskrivningNu(request.resource.data.andrad)
        && opsBeskrivningGiltig(request.resource.data);
      allow delete: if opsArAdmin(resource.data.groupId)
        && opsMedlemskapet(resource.data.groupId).data.typ == 'person';
    }
`;
}

/**
 * Delningslänkarnas samling: ingen klient läser eller skriver den (0.119.0, lifehub.app#356).
 *
 * ⛔ `allow read, write: if false`, MED FLIT OCH UTAN UNDANTAG. Dokumentets id är SHA-256 av tokenet, och en lista över id:n är
 * en lista över hashar som någon kan försöka vända. En klient som kunde läsa en rad kunde också se vem som delat vad och till
 * när, och en klient som kunde skriva en rad kunde ge sig själv en länk till en fil i en grupp hen inte är med i. Allt går
 * genom Admin SDK i `createDelningService`, som själv kontrollerar medlemskapet (en callable kör förbi reglerna).
 *
 * ⛔ STORAGE-REGLERNA ÄNDRAS INTE. Den publika sidan öppnar aldrig en öppen sökväg: den får en signerad adress som gäller i 15
 * minuter, och den adressen skapas av servern. En regel som släppte in en oinloggad läsare i `grupper/...` hade släppt in vem
 * som helst.
 *
 * ⛔ SAMLINGSNAMNET KOMMER FRÅN APPEN. Ramverket känner det inte, samma skäl som för mejlkön.
 *
 * ⛔ GRUPPDELARNA (0.125.0, lifehub.app#377, granskningen av PR 417): `{ gruppdelar: true }` (samlingen `delningsgruppdelar`, tjänstens förval) eller
 * `{ gruppdelar: "<namn>" }` lägger till ett andra block för samlingen som säger vilken plats en gruppdel tillhör. Samma `if false`: en klient som kunde skriva en rad
 * kunde ta en annan grupps gruppdel, och en som kunde läsa dem listade vilka grupper som delar. Utan valet är texten byte för byte den förra.
 *
 * @param {string} namn Samlingsnamnet appen valt.
 * @param {{ gruppdelar?: string | true }} [val]
 * @returns {string}
 */
export function delningsregelfragment(namn, val = {}) {
  const samling = kontrolleraNamn(namn, "delningar");
  const gruppdelar = val.gruppdelar === undefined ? null : kontrolleraNamn(val.gruppdelar === true ? "delningsgruppdelar" : val.gruppdelar, "gruppdelar");
  const gruppdelsblock = gruppdelar
    ? `    // Gruppdelarna: en rad per gruppdel som säger vilken plats den tillhör. Bara servern skriver dem.
    match /${gruppdelar}/{gruppdel} {
      allow read, write: if false;
    }
`
    : "";
  return `    // ══ Ramverkets delningslänkar. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, delningsregelfragment() i src/lib/regler.js.
    // Klienten läser inte raderna och skriver dem inte. Bara servern, med Admin SDK.
    // Id:t är SHA-256 av tokenet, och en lista över dem är en lista över hashar att försöka vända.
    match /${samling}/{id} {
      allow read, write: if false;
    }
${gruppdelsblock}`;
}

/**
 * Gästinbjudningarnas samling: en aktiv medlem i gruppen läser, ingen skriver (0.131.0, cllp/lifehub.app#389).
 *
 * ⛔ LÄSREGELN ÄR HELA SKYDDET FÖR LISTAN, OCH DEN ÄR AVSIKTLIGT SMAL. Medlemmar ser vilka som bjudits in (namn och adress, CP 2026-10-20: "Gäster visas med namn och
 * mejladress"), så en aktiv medlem i gruppen läser en rad, och frågan måste begränsa `groupId` (`where('groupId', '==', ...)`): en regel som läser `resource.data.groupId`
 * kan inte släppa in en fråga som inte säger vilken grupp den gäller. Det är en PERSON som läser (`typ == 'person'`): en agent läser sin data genom servern.
 * Raden bär `nyckelHash`, som medlemmarna alltså kan läsa. Det går inte att göra något med: nyckeln är 32 slumpbyte (256 bitar) och hashen går inte att vända.
 *
 * ⛔ INGEN SKRIVER, MED FLIT. Bara servern skriver en inbjudan (`createGastService`, Admin SDK), som själv prövar medlemskapet och appens regel. En klient som kunde
 * skriva en rad kunde ge sig själv en gäst i en annan grupp och ta en plats, eller skriva en nyckel den känner.
 *
 * ⛔ SESSIONERNA, PLATSERNA OCH RÄKNARNA HAR INGEN MATCH HÄR OCH SKA INTE FÅ EN. Appens catch-all nekar dem (`allow read, write: if false` för allt utan eget block),
 * och det är hela meningen: en session är en hemlighet (hashen av sessionsnyckeln är id:t), platserna är serverns bokföring och räknarna bär hashar av IP-adresser. Ett
 * block som släppte in en klient hade varit en dörr bredvid servern. `rules/__tests__/gaster.test.mjs` bevisar att en medlem nekas dem, och att provreglerna har en catch-all.
 *
 * ⛔ SAMLINGSNAMNET KOMMER FRÅN APPEN. Ramverket känner det inte, samma skäl som för mejlkön och delningarna.
 *
 * @param {string} namn Samlingsnamnet appen valt för inbjudningarna.
 * @returns {string}
 */
export function gastregelfragment(namn) {
  const samling = kontrolleraNamn(namn, "gastinbjudningar");
  return `    // ══ Ramverkets gästinbjudningar. GENERERAD, ändra inte för hand ══
    //
    // Källa: ops-framework, gastregelfragment() i src/lib/regler.js.
    // En aktiv medlem (en person) i gruppen läser, och frågan måste begränsa groupId. Ingen klient skriver.
    // Sessionerna, platserna och räknarna har ingen match här: appens catch-all nekar dem.
    match /${samling}/{id} {
      allow read: if opsArMedlem(resource.data.groupId)
        && opsMedlemskapet(resource.data.groupId).data.typ == 'person';
      allow write: if false;
    }
`;
}
