import { Fragment, createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { sparaText } from "../lib/sparaFil.js";
import { utanSvar } from "../lib/utanSvar.js";
import { anteckningFilnamn, arMarkdownFilnamn } from "../lib/anteckningsnamn.js";
// ⛔ LÄSES IN NÄR DE BEHÖVS (0.209.1): tolkningen av en .md och anteckningen som HTML-sida används bara när någon lägger in en .md eller laddar ned som HTML eller PDF.
// Statiskt hade de legat i appens startpaket för varje användare (lifehub.app `check:jsstorlek`, +4 kB för 0.209.0).
const laddaAnteckningsfil = () => import("../lib/anteckningsfil.js");
/** @type {typeof import("../lib/markdownhtml.js") | null} */
let markdownHtmlModul = null;
const laddaMarkdownHtml = () => import("../lib/markdownhtml.js").then((m) => (markdownHtmlModul = m));
import { blobBytes } from "../lib/blobbytes.js";
import * as Popover from "@radix-ui/react-popover";
import * as Tabs from "@radix-ui/react-tabs";
import { Check, File as FilIkon, FileText, Globe, Image as BildIkon, Link2, List as ListIkon, Mic, ExternalLink } from "lucide-react";
import { IKON_FOR } from "./ikonlexikon.js";
import { useKortdragning } from "./useKortdragning.js";
import { GruppvalIkon, PanelIkon } from "./icons.jsx";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { OpsDokument } from "./OpsDokument.jsx";
import { OpsHtmlDokumentLat } from "./OpsHtmlDokumentLat.jsx";
import { OpsPdfVisningLat } from "./OpsPdfVisningLat.jsx";
import { TextForhandsvisning } from "./TextForhandsvisning.jsx";
import { KartaForhandsvisning } from "./KartaForhandsvisning.jsx";
// ⛔ LATA (0.270.0): SIE, kalenderfil och mejl hämtas när en sådan fil visas. Statiskt importerade lade de 1 636 byte gzip i lifehub.app:s startfil.
import { IworkForhandsvisningLat, KalenderfilForhandsvisningLat, MejlfilForhandsvisningLat, OfficeForhandsvisningLat, RitningForhandsvisningLat, SieForhandsvisningLat, XmlForhandsvisningLat, ZipForhandsvisningLat } from "./BibliotekFilvisningLat.jsx";
import { arRitning } from "../lib/ritning.js";
import { htmlVyAdress, nuvarandeVersion } from "../lib/htmldokument.js";
import { valjVisare } from "../lib/visare.js";
import { Filvisare, VisareKontext, sparaMedVisare, useVisare } from "./Filvisare.jsx";
import { arPdfDokument, arPdfMime, pdfVyAdress } from "../lib/pdfvisning.js";
import { lasFilbytes } from "../data/filbytes.js";
import { BibliotekHtmlVersionerLat } from "./BibliotekHtmlVersionerLat.jsx";
import { OpsMarkdown } from "./OpsMarkdown.jsx";
import { medBildInsatt } from "../lib/markdown.js";
import { AnteckningsTextLat, forladdaAnteckningsbild } from "./BibliotekAnteckningsbildLat.jsx";
import { GithubDokumentVisningLat } from "./GithubDokumentVisningLat.jsx";
import { BibliotekRepoLat } from "./BibliotekRepoLat.jsx";
import { githubDokument } from "../lib/githubdokument.js";
import { OpsBekrafta } from "./OpsBekrafta.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { OpsSvepRad } from "./OpsSvepRad.jsx";
import { ID_FORM } from "../lib/katalog.js";
import { ARKIVTAGG, POSTIDFORM, arArkiverad, kortRubrik, avkodaTextfil, NALTAGG, arNalad, ADRESSFORM, BIBLIOTEKTYPER, BILDFORM, MAX_BIBLIOTEKRUBRIK, MAX_BIBLIOTEKTEXT, MAX_BIBLIOTEKURL, uppladdningAvbruten, uppladdningenAvbrytsKl, allaTaggar, arDelbar, arLjudpost, arMittBibliotek, farAndra, farFlyttaTill, normaliseraTaggar, anteckningsrubrikNu, beskrivObjektbibliotek, arHtmlMime, arVersioneratMime, arPlatsBibliotek, gruppForPlats, filInmatningsfel, LJUDFIL_ACCEPT, ljudfilFel, mimeForFil, arKartfil, arSieFil, kalenderfilSort, arMejlfil, arXmlfil, arZipfil, officefilSort, iworkfilSort, filadressFel, filSort, filtreraBibliotek, rubrikUrFilnamn, inmatningsfel, ljudDatum, ljudRubrik, normaliseraAdress, normaliseraMime, trimSomRegeln } from "../lib/bibliotek.js";
import { OpsTaggFilter, OpsTaggRad, menyPilar } from "./OpsTaggar.jsx";

export { menyPilar, OpsTaggFilter as TaggFilter };
import { formateraTid } from "../lib/ljudspelare.js";
import { spelaBegard, utanSpela } from "../lib/spelalank.js";
import { formatDateTime } from "../lib/format.js";
import { lankKalla, lankKallnamn, lankRubrik } from "../lib/lankkalla.js";
import { ORD_LISTRAD, listorAttLaggaI } from "../lib/biblioteklista.js";
import { UTSKRIFT_VANTETID_MS, uppskattadUtskriftstid, utskriftLage, utskriftPagatText } from "../lib/utskrift.js";
import { BibliotekKommentarerLat, forladdaBibliotekKommentarer } from "./BibliotekKommentarerLat.jsx";
import { LankMark, TypIkon, filandelse, oppnasDirekt, plattKlass, postensKalla, typEtikett } from "./BibliotekPostvisning.jsx";
import { LaggILista, ListaVisning } from "./BibliotekLista.jsx";
import { MejlaLank } from "./MejlaLank.jsx";
import { useInspelningOppnare, useKanSpelaIn } from "./OpsAppShell.jsx";
import { cx } from "../lib/cx.js";
import { arInstallningslage } from "../lib/apparark.js";
import { modulTillbaka } from "../lib/modulram.js";
import { radBehallare, radKlass } from "../lib/radKlass.js";
import { OpsButton, knappKlass } from "./OpsButton.jsx";
import { OpsLjudspelare } from "./OpsLjudspelare.jsx";
import { OpsSpelaKnapp, OpsSpelarKontroller, useSpelare } from "./OpsSpelare.jsx";
import { OpsEmpty } from "./OpsEmpty.jsx";
import { OpsSpinner } from "./OpsSpinner.jsx";
import { OpsField, OpsInput } from "./OpsField.jsx";
import { OpsSelect } from "./OpsSelect.jsx";
import { OpsSwitch } from "./OpsToggle.jsx";
import { DELNINGSDAGAR, FORVAL_DELNINGSDAGAR, SIGNERAD_SEKUNDER } from "../lib/delning.js";
import { DelaLankFalt, useDelaLankFalt } from "./DelaLankFalt.jsx";
import { LankRad } from "./LankRad.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { useKopiera, useKortVisning } from "./useKopiera.js";
import { ordet } from "../lib/ord.js";
import { skaparensNamn } from "../lib/skapare.js";
import { talkOrd } from "../lib/talk.js";
import { useOpsDetaljlage } from "./detaljlage.js";
import { TillbakaKnapp } from "./TillbakaKnapp.jsx";
import { ModulLageKnapp, OpsModulRam, kravRam } from "./OpsModulRam.jsx";
import { OpsView } from "./OpsView.jsx";
import { RadMeny } from "./useRadMeny.jsx";
import { NyPlatsFormular, NyPlatsRad, ORD_BIBLIOTEKPLATSER, PlatsInstallningar, PlatsMeny, usePlatsAtgarder } from "./BibliotekPlatser.jsx";
import { PLATSER_UTAN_SOK } from "../lib/platser.js";
import { OpsVantar } from "./OpsVantar.jsx";


/**
 * (0.201.0, cllp/ops-framework#544) Orden för en delad länk som också står på gästens sida: samma ord för samma sak. "Dra tillbaka" är gästlistans ord (`OpsGastLista`),
 * och före 0.201.0 hette samma handling "Stäng länken" här och "Återkalla" på en händelse.
 * @type {import("../lib/ord.js").Ordbok}
 */
const ORD_DELALANK = {
  dela: { sv: "Dela länk", en: "Share link" },
  draTillbaka: { sv: "Dra tillbaka", en: "Withdraw" },
  tillbakadragen: { sv: "Länken är tillbakadragen.", en: "The link has been withdrawn." },
};
/**
 * Gruppens bibliotek: lista och detalj för anteckning och länk.
 *
 * Ytan följer SessionStudios lista (ikon, rubrik, öppna raden) och håller
 * sökningen i det som redan lästs. Flikarna är en segmentväljare med tre lägen,
 * också när en typ har noll poster: noll är beskedet att typen finns och är tom.
 *
 * Komponenten skriver ingenting själv. `onSpara` får typ, rubrik och text eller
 * adress. Källan sätter grupp, författare och klockslag.
 *
 * ⛔ FORMULÄRET ÄR ETT LÄGE, INTE ÖPPNINGEN (CP, Bibliotekets anteckningar).
 * Öppning visar texten, markdown via `OpsMarkdown`. Redigera (pennan) byter till
 * fält, med Spara och Avbryt. Ett nytt dokument börjar i redigering, för det
 * finns inget att läsa. Vem som får redigera är `farAndra`, samma villkor som
 * regelns `update`: författaren eller admin. Andra ser läsläge utan penna. Ett
 * formulär som regeln sedan nekar är ett löfte vyn inte kan hålla.
 * `jag: null` betyder att den inloggade inte är medlem: allt är läsläge och
 * inga knappar för att lägga till.
 *
 * ⛔ RADERA SITTER INTE I FORMULÄRET (#311, och CP: den stora röda knappen).
 * Samma `farAndra`, samma väg för varje typ (anteckning, länk, ljud, fil):
 * ⋯ och svep i listan, ⋯ i detaljen, bekräftelse (modal) respektive Ångra (svep).
 * En trasig rad har samma fråga när raden bär grupp och skapare nog för `farAndra`.
 *
 * ⛔ DETALJHUVUDET ÄR GEMENSAMT (CP 2026-10-10). Tillbaka, ikon och ⋯ på en rad,
 * rubriken på egen rad med rollen `rubrik`, sedan metadata. Typen fyller bara
 * innehållet. Förr delade anteckningens `text-sida`-rubrik rad med ikonen och
 * Redigera, och ordet trängdes på telefonen.
 *
 * ⛔ `jag` KRÄVS, OCH `null` ÄR ETT SVAR (regel 5, granskningen av #304). Med
 * `null` som förval såg en app som glömt propen ut som en icke-medlem: inga
 * knappar och inget fel, och den som faktiskt får skriva fick bara läsa. Nu
 * kastar komponenten när `jag` saknas, och appen säger `null` när personen inte
 * är medlem.
 *
 * ══ ⛔ SIDAN SER UT OCH NAVIGERAS SOM EKONOMI (0.83.0) ════════════════════
 *
 * CP 2026-10-08 17:52, med bilder från telefonen av Bibliotek och Ekonomi: "Bibliotek behöver en tillbaka knapp också
 * precis som ekonomi. Sedan navigeringen på liknande sätt. Sök och komponenter är ihoptryckta." Tre ändringar, alla mätta:
 *
 * - **Tillbaka och rubriken är modulens ram**, samma `OpsView`-rad som `OpsModulSida` ritar (`modulTillbaka` i
 *   `modulram.js`): "‹ Tillbaka" upp till hubben och "Bibliotek" som rubrik. Därför krävs `hubHref`, som för
 *   `OpsModulSida`: en tillbaka-rad som inte vet vart den leder är en knapp som inte gör något.
 *   Detaljen (läsning och formulär) går ett steg tillbaka till listan, inte till hubben, och ritar därför
 *   `TillbakaKnapp`: samma chevron och vänsterställda text som skapa- och händelsepanelen. En `OpsButton` i
 *   vyns kolumn sträcks till hela bredden och centrerar ordet, och den har ingen chevron.
 * - **Typerna är Ekonomis flikrad** (`OpsTabs` med `medOrd`): ikon, namn, antal och accentlinjen, med samma klasser.
 *   Före var de en segmentväljare i pillerform. Att de inte är länkar som Ekonomis delar är ett beslut: typen är ett
 *   urval i samma lista, inte en egen sida, och sökordet ska stå kvar när man byter flik.
 * - **Luften är vyns rytm.** Mätt med Playwright mot appens mätbygge: mellan sökfältet, segmentet, knapparna och listan
 *   stod 0 px, eftersom allt låg i ett omslag (`data-bibliotek`) utan vyns `gap`. I Ekonomi är luften 16 px (`gap-4`)
 *   mellan rubriken, raden och innehållet. Omslaget har nu samma rytm, och flikpanelen lika så.
 *
 * ⛔ SÖK OCH "+ NY" PÅ EN RAD, SOM SESSIONSTUDIOS BIBLIOTEK. Två stora knappar ("Ny anteckning", "Ny länk") under
 * segmentet tog en egen rad och bredde ut sig. Under Alla öppnar "+ Ny" ett val mellan anteckning och länk. Under en typ
 * skapar den den typen direkt, och dess namn säger vilken ("Ny anteckning"): ett val med ett enda alternativ är ett tryck
 * för mycket. Sökfältet har ingen synlig etikett längre: ordet "Sök" ovanför fältet tog en rad och sade samma sak som
 * platshållaren och skärmläsarnamnet.
 *
 * ⛔ EN LÄNK GÅR ATT ÖPPNA. Den visas som en `<a>` i ny flik med
 * `rel="noopener noreferrer"`, och bara när adressen klarar `ADRESSFORM`, alltså
 * http eller https.
 */

/**
 * ⛔ LISTAN LÄSER OM SJÄLV NÄR EN POST SKRIVS (0.114.0, cllp/ops-framework#403). CP 2026-10-17: efter en röstinspelning syntes den inte förrän
 * han laddat om. Appen läste med `kalla.las()`, en engångsläsning, och ingenting sade åt listan att läsa om när en annan källa skrev en rad.
 * Med `kalla` läser vyn själv: `kalla.prenumerera` när bibliotekskällan har den (datakällan har `subscribe`), annars `kalla.las()` en gång,
 * som förut. Ingen polling. Ett fel i strömmen står i `fel` och ersätts av nästa lyckade leverans. Prenumerationen stängs när vyn
 * lämnar eller `kalla` byts, så en kalla ska vara stabil mellan renderingar (skapa den en gång, `useMemo`).
 * @param {{ las: () => Promise<{ poster: any[], kalla: string, fel: Error | null, trasiga: any[] }>, prenumerera?: (lyssnare: (svar: { poster: any[], kalla: string, fel: Error | null, trasiga: any[] }) => void, onFel: (fel: Error) => void) => () => void } | null | undefined} kalla
 */
function useBibliotekskalla(kalla) {
  const [lage, setLage] = useState({ poster: /** @type {any[]} */ ([]), trasiga: /** @type {any[]} */ ([]), fel: /** @type {string | null} */ (null), laddar: Boolean(kalla), av: kalla });
  useEffect(() => {
    if (!kalla) return undefined;
    let levande = true;
    setLage((f) => ({ ...f, laddar: true, av: kalla }));
    /** @param {{ poster: any[], kalla: string, fel: Error | null, trasiga: any[] }} svar */
    const till = (svar) => {
      if (!levande) return;
      setLage({ poster: svar.poster, trasiga: svar.trasiga, fel: svar.kalla === "fel" ? (svar.fel?.message || "?") : null, laddar: false, av: kalla });
    };
    if (typeof kalla.prenumerera === "function") {
      const avreg = kalla.prenumerera(till, (e) => {
        if (levande) setLage((f) => ({ ...f, fel: e.message || "?", laddar: false }));
      });
      return () => {
        levande = false;
        avreg();
      };
    }
    kalla.las().then(till);
    return () => {
      levande = false;
    };
  }, [kalla]);
  // ⛔ LÄGET GÄLLER KÄLLAN DET LÄSTES UR (cllp/lifehub.app#1898): varvet då en källa kommer eller byts har inget läst ur den än. Utan jämförelsen sa vyn "Biblioteket är tomt." ett ögonblick.
  if (!kalla) return null;
  return lage.av === kalla ? lage : { ...lage, laddar: true };
}

/**
 * Postens taggar utan nålen (0.187.0). ⛔ NÅLEN SYNS SOM EN IKON OCH INTE SOM EN TAGG: den har ingen mening som filter (nålade poster ligger redan först), och ett piller som säger "nal" bredvid ikonen hade sagt samma sak två gånger.
 * Arkivet gör det motsatta med skäl: dess tagg ÄR sättet att komma åt arkivet, så den är ett vanligt piller och står i taggfiltret. `OpsTaggRad` är gemensam med Inkorgen och Ärenden, så nålen döljs här, där den bär en mening, och inte i komponenten.
 *
 * @param {unknown} taggar
 * @returns {string[]}
 */
function synligaTaggar(taggar) {
  return Array.isArray(taggar) ? taggar.filter((t) => typeof t === "string" && t !== NALTAGG) : [];
}

/**
 * Taggarna som raden skickade tillbaka (utan nålen, se `synligaTaggar`) med nålen på igen om posten är nålad. Annars hade varje ändring av en tagg tagit bort nålen.
 *
 * @param {{ taggar?: unknown }} post
 * @param {readonly string[]} ny
 * @returns {string[]}
 */
function medNal(post, ny) {
  return arNalad(post) && !ny.includes(NALTAGG) ? [...ny, NALTAGG] : [...ny];
}

/**
 * Listans ord på svenska och engelska (0.190.0, QA fynd 4 i cllp/lifehub.app#658): flikarna, sökfältet och metaraden stod på svenska
 * också när språket var engelska, eftersom de var skrivna direkt i komponenten.
 * @type {import("../lib/ord.js").Ordbok}
 */
/**
 * Får den som ser biblioteket ladda ned (0.190.0, CP 2026-11-05: "Vill att man skall kunna förhindra nedladdning till gäster")? Ett sammanhang och inte en prop genom varje
 * kort, detalj och spelare: Ladda ned står på fyra ställen, och en prop som glömdes på ett av dem hade varit en knapp som syntes fast gruppen stängt av den.
 */
const NedladdningKontext = createContext(true);
/** Ingen `visare` ges: Biblioteket ritar varje fil själv. @type {ReadonlyArray<import("../lib/visare.js").Visare>} */
const INGA_VISARE = Object.freeze([]);

/** Hur länge kvittot på en kopierad länk står (lifehub.app#801), samma som chattens. */
const KVITTO_MS = 2500;

const ORD_BIBLIOTEKLISTA = {
  // (0.234.0, cllp/lifehub.app#860, L4) När webbläsaren inte tillät att spela-länken startade låten.
  spelaBlockerad: { sv: "Webbläsaren startade inte låten. Tryck på Spela.", en: "The browser did not start the track. Press Play." },
  flik_alla: { sv: "Allt", en: "All" },
  flik_ljud: { sv: "Ljud", en: "Audio" },
  flik_anteckning: { sv: "Anteckningar", en: "Notes" },
  flik_bild: { sv: "Bilder", en: "Images" },
  flik_fil: { sv: "Dokument", en: "Documents" },
  flik_lank: { sv: "Länkar", en: "Links" },
  flik_lista: { sv: "Listor", en: "Lists" },
  typEtikett: { sv: "Typ i biblioteket", en: "Type in the library" },
  sokEtikett: { sv: "Sök i biblioteket", en: "Search the library" },
  sokPlats: { sv: "Sök...", en: "Search..." },
  listaEtikett: { sv: "Biblioteket", en: "The library" },
  tomLista: { sv: "Tom lista", en: "Empty list" },
  enPost: { sv: "1 post", en: "1 item" },
  flerPoster: { sv: "{n} poster", en: "{n} items" },
  oppnaI: { sv: "Öppna {namn} i {kalla}", en: "Open {namn} in {kalla}" },
  tillbaka: { sv: "Tillbaka", en: "Back" },
  filer: { sv: "Filer", en: "Files" },
  hamtarBiblioteket: { sv: "Hämtar biblioteket", en: "Loading the library" },
  hamtarFilerna: { sv: "Hämtar filerna", en: "Loading the files" },
  hamtarFilen: { sv: "Hämtar filen.", en: "Loading the file." },
  hamtarLjudet: { sv: "Hämtar ljudet.", en: "Loading the audio." },
  ingenAdress: { sv: "Filen har ingen adress.", en: "The file has no address." },
  // ⛔ (cllp/ops-framework#560) Kvittot efter Kopiera länk följer språket, som resten av raden. Förut var de tre hårdkodad svenska.
  lankKopierad: { sv: "Länken är kopierad.", en: "The link is copied." },
  lankKopieradGiltig: { sv: "Länken är kopierad. Den gäller i {minuter} minuter.", en: "The link is copied. It is valid for {minuter} minutes." },
  lankEjKopierad: { sv: "Länken kunde inte kopieras. Adressen är {adress}", en: "The link could not be copied. The address is {adress}" },
  forhandsvisa: { sv: "Förhandsvisa {namn}", en: "Preview {namn}" },
  laddaNed: { sv: "Ladda ned", en: "Download" },
  skrivenAv: { sv: "Skriven av {namn}.", en: "Written by {namn}." },
  // ⛔ NÄR, I DETALJEN (0.194.0). CP 2026-11-06: "Jag vill ha tidsstämpel på allt." Detaljen sade vem men aldrig när.
  skrivenAvNar: { sv: "Skriven av {namn}, {tid}.", en: "Written by {namn}, {tid}." },
  skapadNar: { sv: "Skapad {tid}.", en: "Created {tid}." },
  andradNar: { sv: "Ändrad {tid}.", en: "Changed {tid}." },
  utanNamn: { sv: "Författaren saknar namn.", en: "The author has no name." },
  // ⛔ FILER SOM SLÄPPS PÅ LISTAN (cllp/lifehub.app#870, Rob 2026-11-17: "Kolla om filedrop funkar i bibliotek"). Mätt: Biblioteket hade inga
  // `onDrop`, bara knappen. En fil som drogs dit öppnades av webbläsaren i stället, eller hände ingenting.
  slappHar: { sv: "Släpp filerna för att lägga dem i biblioteket.", en: "Drop the files to add them to the library." },
  laddarUppEn: { sv: "Laddar upp {namn}.", en: "Uploading {namn}." },
  laddarUppFler: { sv: "Laddar upp {klar} av {antal} filer.", en: "Uploading {klar} of {antal} files." },
  slappKlar: { sv: "{antal} filer är tillagda.", en: "{antal} files are added." },
  slappKlarEn: { sv: "{namn} är tillagd.", en: "{namn} is added." },
  slappFelFil: { sv: "{namn}: {fel}", en: "{namn}: {fel}" },
  slappInteKopplad: { sv: "Uppladdningen är inte kopplad. Filerna är kvar på enheten.", en: "Uploading is not connected. The files are still on your device." },
  // (0.245.0, cllp/lifehub.app#901) Knappen i det tomma biblioteket. Samma ord som "+ Ny" under Ljud när där bara finns uppladdningen.
  laddaUpp: { sv: "Ladda upp", en: "Upload" },

  // ══ ⛔ RESTEN AV VYNS TEXT (0.251.0, cllp/ops-framework#612) ══════════════════════════════════════════════════════════════
  // CP 2026-11-17, med engelska valt i appen: "Har engelska i systemet men modulen Bibliotek är på svenska". Rubriken, "Ny", tomma lägen,
  // menyerna, kvittona och dialogerna var skrivna direkt i komponenten och följde aldrig språket. `check-bibliotek-text` vaktar att de står här.
  rubrikBibliotek: { sv: "Bibliotek", en: "Library" },
  ny: { sv: "Ny", en: "New" },
  nyPost: { sv: "Ny post", en: "New item" },
  nyttLjud: { sv: "Nytt ljud", en: "New audio" },
  laddaUppLjudfil: { sv: "Ladda upp ljudfil", en: "Upload audio file" },
  spelaIn: { sv: "Spela in", en: "Record" },
  spelaInLjud: { sv: "Spela in ljud", en: "Record audio" },
  typ_anteckning: { sv: "Anteckning", en: "Note" },
  typ_lank: { sv: "Länk", en: "Link" },
  typ_fil: { sv: "Fil", en: "File" },
  typ_lista: { sv: "Lista", en: "List" },
  ny_anteckning: { sv: "Ny anteckning", en: "New note" },
  ny_lank: { sv: "Ny länk", en: "New link" },
  ny_fil: { sv: "Ny fil", en: "New file" },
  ny_lista: { sv: "Ny lista", en: "New list" },
  post: { sv: "Post", en: "Item" },
  // Rubriken på ett ljud som laddats upp utan ett namn att ta rubriken ur.
  ljudUtanNamn: { sv: "Ljud", en: "Audio" },
  // Tomma lägen.
  ingaFiler: { sv: "Inga filer än.", en: "No files yet." },
  ingaTraffar: { sv: "Inga träffar.", en: "No matches." },
  biblioteketTomt: { sv: "Biblioteket är tomt.", en: "The library is empty." },
  ingetHar: { sv: "Inget här ännu.", en: "Nothing here yet." },
  ingetMatchar: { sv: "Inget matchar \"{sok}\".", en: "Nothing matches \"{sok}\"." },
  ingetMatcharMed: { sv: "Inget matchar \"{sok}\" med {taggar}.", en: "Nothing matches \"{sok}\" with {taggar}." },
  ingetHarTaggar: { sv: "Inget här har {taggar}.", en: "Nothing here has {taggar}." },
  // ⛔ SÖKNINGEN PÅ GRUPPENS ANDRA PLATSER (0.305.0, cllp/lifehub.app#952 skiva 2): sektionen under listan, och tomraden när bara de andra platserna har träffar.
  andraPlatser: { sv: "På andra platser i gruppen", en: "In other places in the group" },
  andraPlatserSoker: { sv: "Söker på gruppens andra platser.", en: "Searching the group's other places." },
  andraPlatserFler: { sv: "Fler träffar finns, skriv fler ord.", en: "There are more matches, type more words." },
  andraPlatserFel: { sv: "Sökningen på gruppens andra platser gick inte.", en: "The search in the group's other places failed." },
  ingetHarMatchar: { sv: "Inget på den här platsen matchar \"{sok}\".", en: "Nothing in this place matches \"{sok}\"." },
  // Bindeordet mellan taggarna i meningarna ovan, med mellanslagen.
  och: { sv: " och ", en: " and " },
  laggTillNagot: { sv: "Lägg till en anteckning, en länk, ett ljud eller en fil.", en: "Add a note, a link, a recording or a file." },
  tomFilerForval: { sv: "Filer som läggs till här hör bara till händelsen.", en: "Files added here belong only to the event." },
  trasigEn: { sv: "1 post kunde inte läsas och visas inte.", en: "1 item could not be read and is not shown." },
  trasigaFler: { sv: "{antal} poster kunde inte läsas och visas inte.", en: "{antal} items could not be read and are not shown." },
  laddarUppLjudfilen: { sv: "Laddar upp ljudfilen.", en: "Uploading the audio file." },
  uppladdningAvbruten: { sv: "Uppladdningen blev inte klar", en: "The upload did not finish" },
  // Menyn på en post.
  redigera: { sv: "Redigera", en: "Edit" },
  bytNamn: { sv: "Byt namn", en: "Rename" },
  laggTillTagg: { sv: "Lägg till tagg", en: "Add tag" },
  visaDetaljer: { sv: "Visa detaljer", en: "Show details" },
  kommentera: { sv: "Kommentera", en: "Comment" },
  laggILista: { sv: "Lägg i lista", en: "Add to list" },
  // Båda språken är bibliotekslistans egna ord (`ORD_LISTRAD` i `biblioteklista.js`, exporterad), så att de står på ett ställe (cllp/ops-framework#639).
  listaILista: ORD_LISTRAD.listaILista,
  listaFlytt: ORD_LISTRAD.listaFlytt,
  kopieraLank: { sv: "Kopiera länk", en: "Copy link" },
  flyttaEllerKopiera: { sv: "Flytta eller kopiera", en: "Move or copy" },
  flyttaEllerKopieraTill: { sv: "Flytta eller kopiera till", en: "Move or copy to" },
  delaMed: { sv: "Dela med {namn}", en: "Share with {namn}" },
  delaMedGrupp: { sv: "Dela med en grupp", en: "Share with a group" },
  flyttaTillMitt: { sv: "Flytta till Mitt bibliotek", en: "Move to My library" },
  kopieraTillMitt: { sv: "Kopiera till Mitt bibliotek", en: "Copy to My library" },
  kopieraTillGrupp: { sv: "Kopiera till en annan grupp", en: "Copy to another group" },
  kopieraTillPlats: { sv: "Kopiera till en plats", en: "Copy to a place" },
  flytta: { sv: "Flytta", en: "Move" },
  kopiera: { sv: "Kopiera", en: "Copy" },
  arkivera: { sv: "Arkivera", en: "Archive" },
  taFram: { sv: "Ta fram", en: "Restore" },
  taFramUrArkivet: { sv: "Ta fram ur arkivet", en: "Restore from archive" },
  radera: { sv: "Radera", en: "Delete" },
  raderaNamn: { sv: "Radera {namn}", en: "Delete {namn}" },
  raderaPosten: { sv: "Radera posten", en: "Delete the item" },
  raderaFraga: { sv: "Radera posten? Den går inte att ångra.", en: "Delete the item? It cannot be undone." },
  // Kvitton och fel.
  arkiverad: { sv: "Arkiverad. Välj taggen {tagg} för att se arkivet.", en: "Archived. Choose the tag {tagg} to see the archive." },
  framtagen: { sv: "Framtagen ur arkivet.", en: "Restored from the archive." },
  arkiveras: { sv: "{namn} arkiveras.", en: "{namn} is archived." },
  tasFram: { sv: "{namn} tas fram ur arkivet.", en: "{namn} is restored from the archive." },
  tasBort: { sv: "{namn} tas bort.", en: "{namn} is deleted." },
  vantarSvar: { sv: "Väntar på svar…", en: "Waiting for a response…" },
  flyttarTill: { sv: "Flyttar till {namn}…", en: "Moving to {namn}…" },
  kopierarTill: { sv: "Kopierar till {namn}…", en: "Copying to {namn}…" },
  flyttadTill: { sv: "Flyttad till {namn}.", en: "Moved to {namn}." },
  // (0.266.0, lifehub.app#988) Panelen med platserna, dra och släpp, och ägaren på raden.
  platserRubrik: { sv: "Platser", en: "Places" },
  visaPlatser: { sv: "Visa platserna", en: "Show places" },
  doljPlatser: { sv: "Dölj platserna", en: "Hide places" },
  dragTips: { sv: "Dra en rad hit för att flytta den inom gruppen.", en: "Drag a row here to move it within the group." },
  dragBaraGruppen: { sv: "Dra och släpp flyttar bara inom gruppen.", en: "Drag and drop only moves within the group." },
  dragFarInte: { sv: "Du får inte flytta den här posten hit.", en: "You may not move this item here." },
  dragSlappHar: { sv: "Släpp för att flytta till {namn}", en: "Drop to move to {namn}" },
  angra: { sv: "Ångra", en: "Undo" },
  angrar: { sv: "Flyttar tillbaka…", en: "Moving back…" },
  agareJag: { sv: "jag", en: "me" },
  kopieradTill: { sv: "Kopierad till {namn}.", en: "Copied to {namn}." },
  namnEjSparat: { sv: "Namnet kunde inte sparas.", en: "The name could not be saved." },
  // (0.254.0) Gästens namnbyte prövas här och inte med `inmatningsfel`, som kräver hela posten: gästen skickar bara rubriken.
  namnSaknas: { sv: "Rubriken saknas.", en: "The title is missing." },
  namnForLangt: { sv: "Rubriken får vara högst {max} tecken.", en: "The title can be at most {max} characters." },
  postEjSparad: { sv: "Posten kunde inte sparas.", en: "The item could not be saved." },
  uppladdningEjKopplad: { sv: "Uppladdningen är inte kopplad. Filen är kvar på enheten.", en: "Uploading is not connected. The file is still on your device." },
  raderingEjKopplad: { sv: "Raderingen är inte kopplad. Posten är kvar.", en: "Deleting is not connected. The item is still here." },
  flyttEjKopplad: { sv: "Flytten är inte kopplad. Posten är kvar.", en: "Moving is not connected. The item is still here." },
  delningEjKopplad: { sv: "Delning är inte kopplad. Posten är kvar.", en: "Sharing is not connected. The item is still here." },
  valjGrupp: { sv: "Välj en grupp.", en: "Choose a group." },
  ingenPostVald: { sv: "Ingen post vald.", en: "No item selected." },
  // Dialoger och formuläret.
  forhandsvisning: { sv: "Förhandsvisning", en: "Preview" },
  stang: { sv: "Stäng", en: "Close" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  spara: { sv: "Spara", en: "Save" },
  rubrik: { sv: "Rubrik", en: "Title" },
  nyttNamn: { sv: "Nytt namn", en: "New name" },
  adress: { sv: "Adress", en: "Address" },
  valjEnFil: { sv: "Välj en fil.", en: "Choose a file." },
  valjFil: { sv: "Välj fil", en: "Choose file" },
  bytFil: { sv: "Byt fil", en: "Change file" },
  sparadFilBehalls: { sv: "Den sparade filen behålls.", en: "The saved file is kept." },
  ingenFilVald: { sv: "Ingen fil vald.", en: "No file selected." },
  rubrikSaknas: { sv: "Rubriken saknas.", en: "The title is missing." },
  anteckningUtanText: { sv: "Anteckningen har ingen text.", en: "The note has no text." },
  hamtarTitel: { sv: "Hämtar titel och artist.", en: "Fetching title and artist." },
  ingenTitel: { sv: "Hittade ingen titel eller artist för länken. Skriv en rubrik själv.", en: "Found no title or artist for the link. Write a title yourself." },
  omslagFel: { sv: "Omslaget kunde inte användas, så länken visas utan det.", en: "The cover could not be used, so the link is shown without it." },
  titelFel: { sv: "Titeln gick inte att hämta: {skal}. Skriv en rubrik själv.", en: "The title could not be fetched: {skal}. Write a title yourself." },
  oppnasIFonster: { sv: "Öppnas i ett eget fönster.", en: "Opens in a separate window." },
  vilketBibliotek: { sv: "Vilket bibliotek", en: "Which library" },
  vilketBibliotekNamn: { sv: "Vilket bibliotek: {namn}", en: "Which library: {namn}" },
  delad: { sv: "Delad", en: "Shared" },
  // Dialogen Dela länk.
  ingress_fil: { sv: "Den som har länken kan se filen utan att logga in.", en: "Anyone with the link can see the file without signing in." },
  ingress_anteckning: { sv: "Den som har länken kan läsa anteckningen utan att logga in.", en: "Anyone with the link can read the note without signing in." },
  ingress_lank: { sv: "Den som har länken ser rubriken och en knapp till adressen, utan att logga in.", en: "Anyone with the link sees the title and a button to the address, without signing in." },
  ingress_lista: {
    sv: "Den som har länken ser hela listan, i listans ordning, utan att logga in. Ändrar du listan efteråt ändras den för alla som har länken.",
    en: "Anyone with the link sees the whole list, in the list's order, without signing in. If you change the list afterwards, it changes for everyone with the link.",
  },
  objekt_fil: { sv: "filen", en: "the file" },
  objekt_anteckning: { sv: "anteckningen", en: "the note" },
  objekt_lank: { sv: "länken", en: "the link" },
  objekt_lista: { sv: "listan", en: "the list" },
  gammalLank: {
    sv: "Det finns en länk till {objekt}, skapad med en äldre version. Den visades bara när den skapades. Behöver du adressen igen drar du tillbaka länken och skapar en ny.",
    en: "There is a link to {objekt}, created with an older version. It was only shown when it was created. If you need the address again, withdraw the link and create a new one.",
  },
  gallerTill: { sv: "Gäller till {tid}.", en: "Valid until {tid}." },
  tillatNedladdning: { sv: "Tillåt nedladdning", en: "Allow download" },
  nedladdningHintLista: { sv: "Av som förval. Gäller alla filer i listan. Den som har länken kan se dem oavsett.", en: "Off by default. Applies to all files in the list. Anyone with the link can see them either way." },
  nedladdningHintFil: { sv: "Av som förval. Den som har länken kan se filen oavsett.", en: "Off by default. Anyone with the link can see the file either way." },
  gallerAllaFiler: { sv: "Gäller alla filer i listan.", en: "Applies to all files in the list." },
  skapaLank: { sv: "Skapa länk", en: "Create link" },
  svarUtanAdress: { sv: "Länken skapades men svaret saknade adressen. Stäng den och skapa en ny.", en: "The link was created but the reply had no address. Close it and create a new one." },
};

/**
 * (0.251.0, cllp/ops-framework#612) Ett ord ur `ORD_BIBLIOTEKLISTA` på vyns språk, med platshållarna (`{namn}`) ifyllda. Samma form som `o` i `UtskriftKontroll`.
 * @param {keyof typeof ORD_BIBLIOTEKLISTA} nyckel
 * @param {string} sprak
 * @param {Record<string, string | number>} [vard]
 * @returns {string}
 */
function listord(nyckel, sprak, vard = {}) {
  return Object.entries(vard).reduce((t, [n, v]) => t.split(`{${n}}`).join(String(v)), ordet(ORD_BIBLIOTEKLISTA, nyckel, sprak));
}

/**
 * Orden för nålen och stjärnan (0.187.0, cllp/lifehub.app#653), svenska och engelska, i en ordbok bredvid komponenten (som `ORD_TAGGAR`).
 * @type {import("../lib/ord.js").Ordbok}
 */
const ORD_BIBLIOTEKMARKERING = {
  nalaFast: { sv: "Nåla fast", en: "Pin" },
  taBortNalen: { sv: "Ta bort nålen", en: "Unpin" },
  nalad: { sv: "Nålad", en: "Pinned" },
  naladStatus: { sv: "Nålad. Posten står överst för alla på platsen.", en: "Pinned. The item is at the top for everyone here." },
  nalenBort: { sv: "Nålen är borttagen.", en: "The pin is removed." },
  nalFel: { sv: "Nålen kunde inte sparas.", en: "The pin could not be saved." },
  stjarnmark: { sv: "Stjärnmärk", en: "Star" },
  taBortStjarnan: { sv: "Ta bort stjärnan", en: "Remove the star" },
  stjarnmarkta: { sv: "Stjärnmärkta", en: "Starred" },
  stjarnFel: { sv: "Stjärnan kunde inte sparas.", en: "The star could not be saved." },
};

/**
 * Orden för att lägga in en .md och ladda ned en anteckning (0.209.0, cllp/lifehub.app#706), på båda språken.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_ANTECKNINGSFIL = {
  laddaMd: { sv: "Ladda ned som Markdown (.md)", en: "Download as Markdown (.md)" },
  laddaPdf: { sv: "Ladda ned som PDF", en: "Download as PDF" },
  laddaHtml: { sv: "Ladda ned som HTML", en: "Download as HTML" },
  laddaFel: { sv: "Filen kunde inte sparas på enheten.", en: "The file could not be saved on the device." },
  pdfRubrik: { sv: "Spara som PDF", en: "Save as PDF" },
  pdfHjalp: { sv: "Tryck Spara som PDF och välj Spara som PDF i utskriften.", en: "Press Save as PDF and choose Save as PDF in the print dialog." },
  stang: { sv: "Stäng", en: "Close" },
  inlagd: { sv: "Filen är inlagd som en anteckning.", en: "The file is added as a note." },
  bilderSomText: { sv: "Bilder som pekar på andra filer visas som text.", en: "Images that point to other files are shown as text." },
  lankarSomText: { sv: "Länkar som pekar på andra filer visas som text.", en: "Links that point to other files are shown as text." },
  bilderOchLankarSomText: { sv: "Bilder och länkar som pekar på andra filer visas som text.", en: "Images and links that point to other files are shown as text." },
  forLang: {
    sv: "Texten är för lång för en anteckning ({antal} tecken, taket är {tak}). Den ligger som fil och går att läsa men inte redigera.",
    en: "The text is too long for a note ({antal} characters, the limit is {tak}). It is added as a file that can be read but not edited.",
  },
  lasFel: { sv: "Filen gick inte att läsa.", en: "The file could not be read." },
  // (0.209.1, granskningen av PR 555) Delen som tolkar en .md läses in när den behövs. Gick det inte (nätet, eller en äldre version efter en uppdatering) är det inte filen som är fel.
  inlasningFel: { sv: "Delen som läser in .md-filer gick inte att hämta. Ladda om sidan och försök igen.", en: "The part that reads .md files could not be loaded. Reload the page and try again." },
  dubblettRubrik: { sv: "Det finns redan en anteckning", en: "A note already exists" },
  dubblettFraga: { sv: "Det finns redan en anteckning som heter {namn}. Ersätta den, eller lägga in som ny?", en: "There is already a note called {namn}. Replace it, or add as new?" },
  ersatt: { sv: "Ersätt", en: "Replace" },
  somNy: { sv: "Lägg in som ny", en: "Add as new" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
};

/**
 * Talet med mellanrum som tusentalsavgränsare, som CP skriver det ("50 000"). Ett vanligt mellanslag och inte ett hårt, så att raden går att söka i.
 * @param {number} n
 */
const tusental = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Statusraden efter en arkivering (#283). @param {string} sprak */
const arkivtips = (sprak) => listord("arkiverad", sprak, { tagg: ARKIVTAGG });

/**
 * Kan platsen ha "I repot" (0.217.0, cllp/lifehub.app#785)? Gruppens eget bibliotek (grupp-id:t, `ID_FORM`) och en egen plats (`plats~<grupp>~<id>`). Mitt bibliotek, en händelses och ett ärendes plats bär `~` och har aldrig något repo.
 * ⛔ FORMEN, INTE BESLUTET: om platsen faktiskt har ett repo avgör appen, genom att skicka `repoLasare` eller inte.
 * @param {unknown} plats
 * @returns {plats is string}
 */
const repoplatsForm = (plats) => typeof plats === "string" && (arPlatsBibliotek(plats) || ID_FORM.test(plats));

/**
 * @param {object} props
 * @param {{ las: () => Promise<any>, prenumerera?: (lyssnare: (svar: any) => void, onFel: (fel: Error) => void) => () => void }} [props.kalla] (0.114.0) Bibliotekskällan (`createBibliotekskalla`). Med den läser vyn själv och en ny post syns direkt, se `useBibliotekskalla`. Ges den ska `poster`, `fel`, `trasiga` och `laddar` utelämnas: vyn har då två sanningar om samma lista, och den ena hade vunnit tyst.
 * @param {readonly (import("../lib/bibliotek.js").Bibliotekspost & { id: string })[]} [props.poster] Krävs om inte `kalla` ges (0.114.0).
 * @param {string | null} [props.fel] Läsningen misslyckades. Tom lista med fel är inte "biblioteket är tomt".
 * @param {readonly { id: string, fel: string, groupId?: string, skapadAv?: { uid?: string | null } }[]} [props.trasiga] Rader källan inte kunde läsa (`las().trasiga`). De visas som ett antal med skäl, aldrig tyst. Den som får raderar raden.
 * @param {{ uid: string, roll: string, groupId?: string, status?: string } | null} props.jag Den inloggades aktiva medlemskap i gruppen, eller `null` när personen inte är medlem. Krävs.
 * @param {boolean} [props.laddar]
 * @param {(import("../lib/bibliotek.js").Bibliotekspost & { id: string }) | null} [props.vald]
 * @param {"anteckning" | "lank" | "fil" | "lista" | null} [props.skapar]
 * @param {(post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }) => void} props.onOppna
 * @param {() => void} props.onStang
 * @param {(typ: "anteckning" | "lank" | "fil" | "lista") => void} props.onSkapa
 * @param {(inmatning: { id?: string, typ?: string, rubrik?: string, text?: string, url?: string, bild?: string | null, poster?: string[], taggar?: string[] }) => void | boolean | Promise<void | boolean>} props.onSpara Kastar den eller avvisas löftet visas felet i formuläret och läget står kvar (0.93.0). `false` betyder att det inte gick.
 *   (0.128.0, cllp/lifehub.app#378) En länk bär också `bild` (omslaget, en https-adress, eller `null` när det inte finns något), och en lista (`typ: "lista"`) bär `poster`: postens id i ordning. `createBibliotekskalla().spara` tar emot båda. En lista sparas av vyn vid varje ändring (dra, ta bort, lägga till), inte vid ett Spara.
 * @param {(id: string) => void | Promise<void>} [props.onRadera] Tar bort posten efter bekräftelse. Saknas den och någon bekräftar visas felet, posten rörs inte.
 * @param {(inmatning: { id?: string, rubrik: string, fil: File, behall?: boolean }) => void | Promise<void>} [props.onLaddaUpp] Sparar en fil. Saknas den och någon försöker visas felet, filen laddas inte upp.
 * @param {(inmatning: { id: string, durationMs?: number, peaks?: string }) => void | Promise<void>} [props.onFyllLjud] Skriver längd och våg på en post som saknar dem. Listan räknar dem i bakgrunden, utan att någon trycker på spela. (0.93.0) Anropas bara när `jag` får ändra posten (`farAndra`): reglerna nekar alla andra, och längden visas ändå.
 * @param {(post: { fil?: { sokvag?: string } }) => string} [props.filUrl] Appen ger adressen till en fil. Tom sträng visas som att adressen saknas. Synkron, och vinner när den är ifylld.
 * @param {(sokvag: string) => Promise<string>} [props.hamtaAdress] (0.88.2) Nedladdningsadressen för `fil.sokvag`, när `filUrl` är tom. Svaret cachas per sökväg, så listan och detaljen delar den. Medan den hämtas visas inte "Filen har ingen adress."
 * @param {(sokvag: string) => Promise<Blob>} [props.hamtaFil] (0.153.0, ops-framework#460 punkt 3) Filens byte, normalt `lagring.hamta` (`getBlob`, med inloggningen, så Storage-regeln avgör vem som får läsa). Med den visas en
 *   textfil (`text/plain`) som text i detaljen, avkodad som UTF-8 (och som Windows-1252 om byten inte är giltig UTF-8), de första 100 000 byten med en rad som säger att resten finns i filen. (0.209.0, #706) En markdownfil (`text/markdown`) ritas samma väg som markdown. Utan den visas bara filnamnet och Ladda ned. (0.224.0, lifehub.app#765) En GeoJSON-fil (`application/geo+json`) ritas samma väg som karta (`KartaForhandsvisning`), upp till 10 MB. (0.228.0, #765) Det som är en karta avgör `arKartfil`: också en `.geojson` som sades vara `application/json`, och en `.json` med GeoJSON i. Annan JSON visas som text. Ladda ned under en fil hämtar byten härifrån.
 *   ⛔ Förhandsvisningen ändrar ingen regel och hämtar bara den öppna filen, aldrig listan.
 * @param {(post: any) => Promise<unknown>} [props.htmlVersioner] (0.158.0) Versionerna för ett HTML-dokument, `{ nuvarande, versioner: [{ nr, nuvarande, av, tid, saknas? }] }` (svaret från `createHtmlDokumentService().versioner`) eller bara listan. Med den ritas raden "Versioner"
 *   i detaljen för ett HTML-dokument (`text/html`) och, sedan steg 3 i cllp/lifehub.app#989, en ritning (`RITNING_MIME`), och bara där; utan den är Biblioteket oförändrat. Listan hämtas när raden fälls ut. Övriga fyra är frivilliga och styr vad raden kan: utan dem finns inte knappen som behöver dem. Skrivningarna (`aterstallHtml`, `nyHtmlVersion`)
 *   går via appens API och servern, aldrig mot Firestore härifrån: reglernas uttrycksgräns tar slut för en admin från version 2 till 3. Ett fel med `kod: "konflikt"` (eller `status: 409`) visas som en mening med en knapp för att läsa om; alla andra fel skrivs ut.
 * @param {(post: any, nr: number) => Promise<string | { text: string }>} [props.hamtaHtmlVersion] (0.158.0) Texten för version `nr` (`html.lasVersion`). Med den får raden knappen Öppna, som ritar versionen i den avspärrade rutan (`OpsHtmlDokument`).
 * @param {(post: any, nr: number, fran: number) => Promise<unknown>} [props.aterstallHtml] (0.158.0) Återställer version `nr` som en NY version, ur version `fran` (den som personen såg). Löser till svaret från `html.aterstall` eller inget. Knappen Återställ ritas för den som får ändra posten (`farAndra`).
 * @param {(post: any, fil: File, fran: number) => Promise<unknown>} [props.nyHtmlVersion] (0.158.0) Sparar `fil` (en HTML-fil, prövad här först) som en ny version, ur version `fran`. Löser till svaret från `html.uppdatera` eller inget. "Ladda upp ny version" ritas för den som får ändra posten.
 * @param {ReadonlyArray<import("../lib/visare.js").Visare>} [props.visare] (cllp/lifehub.app#1842) Verktygens ritare i gruppen, `visareFor({ moduler, grupp })`: platsen `bibliotek.visare` (`tillagg.js`). Biblioteket frågar den
 *   innan det väljer sin egen ritare, för filen, för en äldre version och för Ladda ned. Ett verktyg som är borttaget ur gruppen ger en gemensam rad, och filen ligger kvar. Utelämnad: Biblioteket ritar allt själv.
 * @param {(post: any) => string | null | undefined} [props.oppnaHtml] (0.159.0, CP 2026-10-30: "de skulle gå att öppna direkt i ett fönster. Inte ladda ner så.") Adressen till appens helfönstervy för ett HTML-dokument (`text/html`), eller `null`/`undefined` för en post som inte ska öppnas så.
 * @param {(kontroll: { postId: string, nr: number, sokvag: string, rapport: { sida: number, fel: string[] }[] }) => unknown} [props.sparaRitningskontroll] (0.298.0, cllp/lifehub.app#989 steg 3c) Sparar QA-rapporten för en ritnings nuvarande version, normalt appens callable `sparaRitningskontroll`, så att agenten kan läsa den. QA:n körs bara i webbläsaren, och det här är dess enda väg ut. Den anropas av ritningens visning (`RitningForhandsvisning`, `onKontroll`) med postens id, `nuvarandeVersion(post).nr` och `post.fil.sokvag`, bara för den nuvarande versionen av en ritning med versioner (aldrig i historiken, aldrig för en ritning från före versionerna), bara när rapporten mäter ritningen i specens egen stil med alla ikoner lästa, och en gång per version och rapport. Löftet lämnas tillbaka orört: ramverket fångar inget avslag och visar inget fel för användaren, så appen loggar det själv. Utan propen sparas ingenting.
 *   Med den öppnar ett tryck på ett HTML-dokument i listan, och filnamnet i detaljen, vyn i ett nytt fönster eller en ny flik (`target="_blank"`), i stället för att ladda ned filen. "Ladda ned" finns kvar som ett eget val i detaljen, och "Visa detaljer" i postens meny.
 *   Funktionen anropas bara för ett HTML-dokument med en fil. ⛔ Svaret ska vara en sida i appen (börja med `/`) eller en `https://`-adress; allt annat kastar (`htmlVyAdress`). Vyn är `OpsHtmlVy`, i appens egen rutt, med samma avspärrade ruta som detaljen. Utan propen är Biblioteket oförändrat.
 * @param {(post: any) => string | null | undefined} [props.oppnaPdf] (0.193.0, cllp/ops-framework#530, CP 2026-11-06: "Går det att köra PDF i ett eget fönster som döljer den länkraden ungefär som html-filen") Adressen till appens sida för en PDF (`application/pdf`), som ritar `OpsPdfVy`, eller `null`/`undefined`. Samma regler som `oppnaHtml`:
 *   anropas bara för en PDF med en fil, och svaret ska vara en sida i appen (`/`) eller en `https://`-adress (`pdfVyAdress`). Med den står Öppna i eget fönster i PDF-vyns rad, och ett vanligt tryck på kortet öppnar detaljen medan mellanklick och långtryck öppnar sidan. PDF-vyn själv (sidor, zoom, Presentera) finns i detaljen också utan propen.
 * @param {unknown} [props.onSpelaIn] Borttagen (0.90.8). Skickas den kastas ett fel: listan hade en egen inspelare, och att tysta propen hade sett ut som att ljudet fortfarande sparades där.
 * @param {unknown} [props.inspelare] Borttagen tillsammans med listans inspelare. Skickas den kastas ett fel.
 * @param {readonly { id: string, namn: string }[]} [props.grupper] Platser posten kan flyttas eller kopieras till. (0.155.0) Också gruppens egna platser (`platsval`), och också för en inbäddad lista (`OpsPlatsfiler`): en händelses och ett ärendes filer kan flyttas eller kopieras UT till dem, aldrig in i ett annat objekt. Mitt bibliotek (`mittBibliotek(uid)`) är en av dem när appen ger den (0.101.0): menyn får då Flytta till och Kopiera till Mitt bibliotek, och i Mitt bibliotek Dela med gruppen.
 * @param {(inmatning: { id: string, groupId: string, satt: "flytta" | "kopiera" }) => void | Promise<void>} [props.onDela] Flytta eller kopiera. Saknas den visas felet, posten är kvar. `flyttaBibliotekspost` gör flytten.
 * @param {readonly { id: string, namn: string }[]} [props.platser] (0.101.0) Platserna personen växlar mellan, till exempel gruppens bibliotek och Mitt bibliotek. Färre än två: ingen växlare.
 * @param {string} [props.plats] (0.101.0) Platsen som visas nu, ett `id` ur `platser`.
 * @param {(id: string) => void} [props.onPlats] (0.101.0) Personen valde en annan plats.
 * @param {(post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }) => Promise<void> | void} [props.onSkrivUt] (0.115.0, cllp/lifehub.app#349) Ber servern skriva ut ett ljud. Knappen "Skriv ut texten" ritas på en
 *   ljudpost när propen ges och posten inte har någon utskrift än. Medan löftet pågår står "Skriver ut…" på posten, och ett fel (också ett dygnstak)
 *   visas på posten med knappen kvar. ⛔ TEXTEN KOMMER INTE I SVARET: servern skriver fältet `utskrift` på posten (Admin SDK), och vyn visar den när
 *   posten läses om. Det löftet löser till ignoreras. Utan propen ritas ingen knapp. Före 0.115.0 löste den till `{ text, forslag }` och vyn höll en egen kopia.
 * @param {(post: { id: string, groupId: string }) => Promise<void> | void} [props.onSkrivUtIgen] (0.133.0, CP 2026-10-20: "Kan man göra så att man kan ta bort transkribering på en ljudupptagning och köra om den?") Kör om en utskrift som redan finns. Valet
 *   "Skriv ut igen" ritas vid utskriften i detaljen när propen ges, för den som får ändra posten (`farAndra`). Det frågar först ("Den nuvarande utskriften ersätts.") och anropar sedan propen med `{ id, groupId }`.
 *   Propen får lösa direkt när servern TAGIT EMOT jobbet: vyn väntar sedan på att posten ändras (`utskriftJobb`, se `utskriftLage`). Ett fel visas som Skriv ut-felet. Saknas propen syns inte valet.
 * @param {(post: { id: string, groupId: string }) => Promise<void> | void} [props.onTaBortUtskrift] (0.133.0) Tar bort utskriften. Valet "Ta bort utskriften" ritas på samma villkor som "Skriv ut igen", frågar först och anropar sedan propen
 *   med `{ id, groupId }`. Efteråt, när posten saknar `utskrift`, visas "Skriv ut texten" igen. Servern tar bort `UTSKRIFT_FALT` (ur `src/lib/utskrift.js`). Saknas propen syns inte valet.
 * @param {(post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }) => Promise<void> | void} [props.onAnteckningAvUtskrift] (0.115.0, cllp/lifehub.app#349) "Gör en anteckning av texten" under utskriften.
 *   Ritas bara när propen ges. Ett fel visas på posten, och lyckas den står "Anteckningen är sparad" en stund.
 * @param {unknown} [props.onGorForslag] Borttagen (0.115.0). Skickas den kastas ett fel: förslagsknapparna "Spara som anteckning" och "Skapa ärende" är ersatta av `onAnteckningAvUtskrift`.
 * @param {readonly { id: string, postId: string, giltigTill: number, nedladdning: boolean, url?: string, harKod?: boolean }[]} [props.delningar] (0.119.0, lifehub.app#356) De delningslänkar som lever, för posterna som visas (`lista()` ur `createDelningService`). En post med en länk här får markeringen "Delad" i listan, och dialogen visar länkens läge. Appen läser dem själv: raderna går inte att läsa i klienten.
 *   (0.125.0) `url` är hela adressen (`delningsUrl(bas, rad.sokvag)`) för en länk skapad med 0.125.0 eller senare: dialogen visar den då som text med Kopiera. En gammal tokenlänk har ingen `sokvag` och därför ingen `url`, och dialogen säger som förut att adressen bara visades när den skapades.
 * @param {string} [props.gruppnamn] (0.127.0) Gruppens namn, för förslaget till gruppdelen i "Dela länk" när `platser` och `grupper` inte säger det: den inbäddade vyn (`OpsPlatsfiler`) har en enda plats som inte är gruppens egen (`handelse~<grupp>~<händelse>`), så platsen ger inget namn. Utan både namn och `delningGruppdel` är gruppdelen tom och personen skriver den själv (Skapa säger det). Ett fast ord föreslås aldrig, eftersom en gruppdel tillhör den första gruppen som tar den.
 * @param {string} [props.delningGruppdel] (0.125.0, granskningen av PR 417) Gruppdelen platsen redan använt i en länk (`gruppdelar({ uid, groupId }).senaste`), föreslagen i "Dela länk" före ett namn ur gruppens namn. En gruppdel tillhör en plats för alltid: en annan grupps svarar servern `adress-upptagen` med `del: "gruppdel"` och dialogen föreslår en annan.
 * @param {(inmatning: { postId: string, dagar: number, nedladdning: boolean, kod: string | null, gruppdel: string, fildel: string }) => Promise<{ id: string, url: string, giltigTill?: number, harKod?: boolean }>} [props.onDelaLank] (0.119.0) Skapar länken. Ritar "Dela länk" i menyn för varje post som går att dela (`arDelbar`: en färdig fil, en anteckning, en länk eller en lista, 0.133.0) och som personen får dela (`farAndra`). Löftet ska lösa till länkens id och HELA adressen (appen bygger den: `delningsUrl(bas, svar.sokvag)`).
 *   (0.125.0) Inmatningen har också `kod` (`null` utan kod, annars koden i klartext till servern, som hashar den), `gruppdel` och `fildel`: adressen är `/g/<gruppdel>/lib/<fildel>`, föreslagen ur gruppens namn och filens rubrik, och personen kan ändra båda. Utan kod lägger servern till ett slumpat slut. Kastar anropet med `kod: "adress-upptagen"` föreslår dialogen en annan adress. Kräver `onAndraNedladdning` och `onAterkalla`: en länk som inte går att stänga får inte kunna skapas.
 * @param {(inmatning: { id: string, nedladdning: boolean }) => Promise<void> | void} [props.onAndraNedladdning] (0.119.0) Slår på eller av nedladdning på en länk som lever. Ett fel visas i dialogen och reglaget står kvar.
 * @param {(inmatning: { id: string }) => Promise<void> | void} [props.onAterkalla] (0.119.0) Stänger länken, för alltid. "Dra tillbaka" i dialogen (0.201.0, förut "Stäng länken"). En ny delning ger ett nytt token.
 * @param {(inmatning: { id: string, url: string, till: string }) => Promise<void | boolean> | void | boolean} [props.onMejlaLank] (0.128.0, cllp/lifehub.app#356) Skickar en delad länk med mejl, via appens mejlväg. Med den visar dialogen Dela länk fältet "Skicka till mejl" och knappen Skicka, under länkens adress (när länken är nyss skapad, eller en som lever och har en adress). `id` är delningens id och `url` hela adressen. Ramverket prövar adressen (`epostFel`: form och spärrade domäner) innan anropet och visar svaret, lyckat eller inte; ett kast eller `false` är ett fel i dialogen. Hör till `onDelaLank`. Utan den syns inget fält.
 * @param {(post: any) => Promise<import("./GithubDokumentVisning.jsx").GithubLasning>} [props.githubLasare] (0.186.0, cllp/lifehub.app#653) Läser filen en länk pekar på i gruppens GitHub-repo. En länk vars adress är `https://github.com/<ägare>/<repo>/blob/<ref>/<sökväg>` (`githubDokument`) öppnas då i ett läsläge i detaljen, efter filens sort (markdown, html, pdf, bild, text, csv; word, excel och övrigt får Ladda ned), med "Ändrad {datum} av {av}" och en länk Öppna i GitHub, i stället för att skicka personen till github.com. Svaret är `{ lage, text?, base64?, mime?, andrad?, av?, storlek? }` där `lage` är `last`, `saknas`, `obehorig`, `inte-gruppens`, `for-stor` eller `fel`; ett avvisat löfte ritas som `fel`. Ingen ny posttyp: posten är en vanlig länk. Utan den är länken som förut. Se `GithubDokumentVisning` för begränsningarna.
 * @param {(fraga: { plats: string, sokvag: string }) => Promise<import("./BibliotekRepo.jsx").RepoLasning>} [props.repoLasare] (0.205.0, cllp/lifehub.app#653 skiva 3) Läser en mapp i projektets mapp i repot, en nivå: `sokvag` är vägen INOM projektets mapp (`""` är mappen själv), och svaret är `{ lage, poster, fler }` där `lage` är `last`, `saknas`, `obehorig` eller `fel` och varje post är `{ namn, sokvag, sort: "fil" | "mapp", storlek?, url? }`. Med den får en egen plats (`plats~<grupp>~<id>`) raden "I repot" under listan, och sedan 0.217.0 (cllp/lifehub.app#785) också gruppens eget bibliotek (aldrig Mitt bibliotek, en händelses eller ett ärendes plats). (0.209.0, cllp/lifehub.app#706) Raden är infälld från början och repot läses först när den fälls ut; utfällningen minns per plats i webbläsaren. Innehållet är ett träd: en mapp fälls ut på plats med en pil och läses först då (aldrig ovanför projektets mapp, och indraget slutar växa efter tre nivåer), och en fil med en GitHub-adress öppnas i läsläget genom `githubLasare` (posten har då inget `id`, och `groupId` är platsen). Varje fil har ⋮ med "Lägg i Biblioteket" (`onLaggRepoFil`) och "Öppna i GitHub" (filens `url`, i en ny flik). Appen skickar den där platsen har ett repo (lifehub.app: ett projekts plats, och sedan #785 varje plats i en grupp med GitHub). Utan den ser allt ut som förut. Inget sparas och inga nya fält. (0.216.0, cllp/lifehub.app#775 och #774 punkt 2) Svaret får bära `hamtad` (när appen frågade GitHub, ISO 8601) och `kalla` (`{ repo, mapp, url? }`, mappen i repot som projektet är kopplat till, eller `null`). Överst i trädet står då mappen i repot, när projektets mapp hämtades (utan `hamtad`: när svaret kom fram) och knappen Läs om, som läser projektets mapp och varje utfälld mapp igen utan att fälla ihop något.
 * @param {(fil: { plats: string, sokvag: string, url: string, namn: string }) => Promise<unknown>} [props.onLaggRepoFil] (0.205.0) "Lägg i Biblioteket" på en fil i "I repot" (0.209.0: i filens ⋮): appen skapar den vanliga länkposten. Ett kast visas vid filen med sitt meddelande. Utan den finns inget sådant val.
 * @param {(url: string) => Promise<{ titel?: string, artist?: string, kalla?: string, bild?: string }>} [props.onLankInfo] (0.128.0, cllp/lifehub.app#378) Hämtar titel, artist och omslag för en musiklänk (Spotify, YouTube, Apple Music eller SoundCloud), normalt en callable som anropar `lankInfoUrOembed` på nodsidan. När en sådan adress klistras in i Ny länk (eller lämnas med fokus) anropas den EN gång per adress, och rubriken fylls i som "titel, artist" om den är tom eller fortfarande den som förra uppslaget fyllde i. Rubriken går att ändra. `bild` sparas på posten (en https-adress). `kalla` i svaret ignoreras: ramverket härleder källan ur adressen (`lankKalla`), så att den inte finns på två ställen. Faller anropet, eller ger det varken titel eller artist, står rubrikfältet tomt och orsaken i en rad under adressen: aldrig tyst. Utan den görs inget uppslag, och en vanlig länk är som förut.
 * @param {string} [props.modulId] (0.88.1) Modulens id i appen, förval "bibliotek". Står den i huvudmenyn har listan ingen tillbaka-rad.
 * @param {string} [props.hubHref] (0.83.0) Hubbens adress: tillbaka-radens mål, som `OpsModulSida`. Krävs, utom med `inbaddad` (0.121.0).
 * @param {string} [props.hubEtikett] Förval "Verktyg".
 * @param {(href: string, event: any) => void} [props.onNavigate] Tillbaka-länkens klick, som `OpsModulSida`.
 * @param {import("./OpsModulRam.jsx").ModulRam | null} [props.ram] (0.89.0) Inställningsläget. Utelämnad: listan som förut, utan kugghjul.
 * @param {string} [props.activeHref] (0.89.0) Krävs tillsammans med `ram` och `modul`. `?lage=installningar` visar inställningarna.
 * @param {import("../lib/modul.js").Modul | null} [props.modul] (0.89.0) Manifestet inställningarna läser. Krävs med `ram`.
 * @param {boolean} [props.inbaddad] (0.121.0, lifehub.app#366) Listan som en sektion i en annan vy, till exempel en händelses eller ett ärendes Filer (`OpsPlatsfiler`). Ingen vyram och ingen
 *   tillbaka-rad till hubben (`hubHref` krävs inte), ingen sök-, tagg-, flik- eller "+ Ny"-rad, bara listan och detaljen: den som äger sektionen (`OpsPlatsfiler`) ritar rubriken och Ladda upp
 *   och sätter `skapar` (`"fil"`), eftersom en händelses och ett ärendes bibliotek har bara filer. Detaljens tillbaka heter "Filer". `ram`, `platser`, `plats`, `onPlats` och `egnaPlatser` hör inte hit och kastar: en inbäddad lista har en plats. `grupper` och `onDela` går bra (0.155.0): filerna kan flyttas eller kopieras ut.
 * @param {string} [props.tomText] (0.122.0) Beskrivningen under "Inga filer än." när den inbäddade listan är tom. Förval "Filer som läggs till här hör bara till händelsen." (en konstant, inte ett parameterförval; `OpsPlatsfiler` skickar rätt mening för ärendet).
 * @param {boolean} [props.utanHubb] (0.132.0, lifehub.app#389) Ingen tillbaka-rad till hubben och ingen `hubHref`: gästens bibliotek, där ingen hubb finns att gå till. Allt annat som i det fristående biblioteket (sök, flikar, taggar). Utan den krävs `hubHref` som förut.
 * @param {readonly string[]} [props.gruppTaggar] (0.143.0, lifehub.app#398) Gruppens samlade taggar (inklusive taggar från Inkorgen och Ärenden), hämtade en gång i skalet. Slås ihop med bibliotekets egna taggar i filtret och förslagen.
 * @param {import("./BibliotekPlatser.jsx").EgnaPlatser | null} [props.egnaPlatser] (0.155.0, cllp/ops-framework#469) Gruppens egna platser, och vad som görs med dem. `{ platser, onNy?, onByttNamn?, onArkivera?, onTaFram? }`, normalt
 *   `createPlatskalla`: `platser` är `las().platser` (arkiverade med), `onNy` är `skapa`, och de andra byter namn, arkiverar och tar fram igen. ⛔ APPEN LÄGGER SJÄLV PLATSERNA I `platser` OCH `grupper`
 *   (`platsval(platser)`, efter gruppens egen plats och Mitt bibliotek): växlaren och Flytta-menyn är appens lista, och en plats som inte står där syns inte. Med `onNy` får växlaren raden "Ny plats" sist, och
 *   en ny plats öppnas direkt (`onPlats`). En egen plats som personen får ändra (den som skapade den, ägare och admin) får ⋮ med Byt namn och Arkivera bredvid växlaren, och kugghjulet (`ram`) får avsnittet
 *   Platser med alla platser, också de arkiverade, och Ta fram igen. Över 8 rader i växlaren får listan ett sökfält. Utan propen är allt som förut. Hör inte hit med `inbaddad`.
 * @param {boolean} [props.adresserPaBegaran] (0.132.0, lifehub.app#389) Filernas adresser hämtas bara för posten som är öppen, aldrig för hela listan. Förvalet hämtar en adress per fil när listan ritas, vilket är billigt för en medlem (`getDownloadURL`) och dyrt för en gäst: varje adress är en signering som räknas mot ett tak per dygn. Mätt i designen av skiva 2 som felantagande: listan hämtade alla. En fil som öppnats förut visas med sin adress också i listan. Kopiera länk (lifehub.app#716) hämtar samma adress för just den filen när raden väljs, om den inte redan är hämtad. Listan hämtar fortfarande ingen adress per rad.
 * @param {ReadonlySet<string> | readonly string[]} [props.stjarnor] (0.187.0, cllp/lifehub.app#653) Postid:n personen stjärnmärkt. ⛔ STJÄRNAN ÄR PERSONENS EGEN: den bor hos appen (en samling per person), aldrig på posten, och ingen annan ser den. Hör ihop med `onStjarna`: båda eller ingen
 *   (kastar annars). Med dem får varje rad och detaljen en stjärnknapp (`aria-pressed`), och fliken "Stjärnmärkta" visas så snart minst en post på platsen är stjärnmärkt. Utan dem är allt som förut.
 * @param {(post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }, pa: boolean) => Promise<void> | void} [props.onStjarna] (0.187.0) Stjärnmärk (`pa: true`) eller ta bort stjärnan (`pa: false`) på posten. Knappen väntar medan löftet pågår, och ett avvisat löfte visas som ett fel
 *   under listan (och i detaljen): stjärnan ändras inte förrän `stjarnor` ändras, så en stjärna som inte sparades ser inte sparad ut.
 * @param {ReadonlyArray<{ id: string, etikett: string, ikon?: import("react").ReactNode, onValj: () => void }>} [props.nyRader] (cllp/lifehub.app#1866) Appens egna rader sist i menyn Ny under fliken Allt och i det tomma biblioteket,
 *   till exempel Klistra in. Utelämnad: menyn är som förut.
 * @param {import("react").ReactNode} [props.huvudRad] (0.187.0, cllp/ops-framework#517) En rad som appen äger, ritad som en egen rad under sökfältet, "+ Ny" och Taggar i huvudet (inte i samma rad: på en telefon krymper sökrutan då till ett par bokstäver). Förut sköt appen in sin
 *   "Klistra in"-knapp i huvudet genom DOM:en och bevakade den med en MutationObserver. Utan propen finns ingen rad. Hör inte hit med `inbaddad`, som inte har något huvud.
 * @param {import("../data/postkommentarer.js").Postkommentarer | null} [props.kommentarer] (0.191.0, cllp/lifehub.app#663, CP 2026-11-05: "Vi behöver ha kommentarer på artefakter, även för gäster.") Kommentarer på en post,
 *   genom gruppens chatt. Med den får menyn "Kommentera" (för en post som `kanKommentera` släpper igenom) och en posts detalj tråden under innehållet: kommentarerna och ett fält att skriva i
 *   (`BibliotekKommentarer`). Den första kommentaren blir ett meddelande i gruppchatten med posten som kort, och nästa ett svar i dess tråd. Medlemmens källa är `createPostkommentarer`,
 *   gästens bygger `OpsGastGrupp`. Utelämnad: ingen tråd och inget menyval, som förut.
 * @param {boolean} [props.utanNedladdning] (0.190.0, CP 2026-11-05: "Vill att man skall kunna förhindra nedladdning till gäster.") Ingen Ladda ned: varken i en fils detalj eller i spelarens ark för ett ljud ur listan. Gästens bibliotek när gruppen stängt av nedladdning (`grupp.nedladdning: false`). Visa och spela är som förut.
 * @param {(inmatning: { postId: string, plats: string, fil: File }) => Promise<{ namn: string }>} [props.onLaggBildIAnteckning] (0.206.0, cllp/lifehub.app#696 skiva 1) Lägger en bild i en
 *   anteckning. Med den får en SPARAD antecknings redigering knappen "Lägg till bild" (bild med plus, `IKON_FOR.slappBild`), och en bild som klistras in i textrutan tas av rutan
 *   (`preventDefault` och `stopPropagation`, så att appens egen inklistring inte också gör en bildpost). Appen lägger filen i postens mapp (`plats` är postens `groupId`) och svarar med
 *   filnamnet, ett säkert segment (`sakertBildnamn`). Ramverket skriver då `![](namn)` vid markören, på en egen rad. Medan uppladdningen pågår står "Laddar upp bilden.", och ett kast står
 *   under rutan med sitt meddelande; ett namn som inte är ett säkert segment skrivs inte in, och det sägs. Ramverket krymper bilden innan appen får den
 *   (`readAttachment`: längsta sidan 1600 px, JPEG; en GIF lämnas orörd). En HEIC blir en JPEG (libheif där webbläsaren inte kan läsa den, #572), och en som inte går att läsa laddas aldrig upp: den nekas
 *   med skälet. Spara och Avbryt väntar medan en uppladdning pågår.
 *   ⛔ (0.207.0) TILLBAKA, EN ANNAN POST ELLER EN NY VY MITT I EN UPPLADDNING TAPPAR INTE BILDEN: uppladdningen slutförs, och raden skrivs in sist i den sparade texten med `onSpara`
 *   (`{ typ: "anteckning", rubrik, text, id }`, samma form som Spara). Det som skrivits men inte sparats sparas inte. Rutan och knappen läses in när de behövs (`BibliotekAnteckningsbildLat`).
 *   ⛔ INTE I EN NY ANTECKNING: den har inget id och ingen mapp, och `onSpara` svarar inte med det id posten fick. Knappen syns först när anteckningen är sparad, och en bild som klistras in i en
 *   ny anteckning ger raden "Spara anteckningen först. Sedan går det att lägga till bilder." i stället för en egen post. Utan propen syns ingen knapp och en inklistring går som förut.
 * @param {(bild: { postId: string, plats: string, namn: string }) => string | Promise<string>} [props.bildIAnteckningAdress] (0.206.0, cllp/lifehub.app#696) Adressen till en bild i en
 *   anteckning, ur postens id, plats och filnamnet i texten. Används när anteckningen läses (`OpsMarkdown` med `bildAdress`). Utan den står raden "Bilden visas inte här än." där bilden står.
 *   (0.207.0) Gästens vy (`OpsGastGrupp`) ger den också: adresserna hämtas när gästen öppnar anteckningen (`anteckningsbilder`), aldrig med listan.
 * @param {(bild: { postId: string, plats: string, namn: string }) => boolean | Promise<boolean>} [props.bildIAnteckningFel] (0.207.0, #696 skiva 2) En bild med en adress laddades inte,
 *   troligen för att en signerad adress gått ut (`OpsMarkdown` `onBildFel`). Sant: appen hämtar nya adresser och ger en ny `bildIAnteckningAdress`. Falskt: raden "Ladda om sidan för att se
 *   bilden.". Utan propen står "Bilden kunde inte visas." som förut.
 * @param {(post: { id: string, groupId: string }) => string} [props.postlank] (0.221.0, lifehub.app#801) Postens adress i appen, till exempel
 *   `(p) => bibliotekslank(bas, { plats: p.groupId, postId: p.id })`. Kopiera länk på en medlems fil kopierar den, och den kräver inloggning och medlemskap.
 *   ⛔ Utan den har en medlems fil ingen Kopiera länk: filens nedladdningsadress lämnas aldrig ut, eftersom den öppnas av vem som helst, aldrig går ut och
 *   inte kan dras tillbaka. En länkpost kopierar sin egen adress som förut, och gästens fil sin signerade adress (gäller en kvart).
 *   ⛔ EN FUNKTION OCH INTE EN BAS (0.221.0 ersätter 0.220.0:s `postlankBas`): med basen byggde biblioteket länken själv, och `bibliotekslank` följde med
 *   in i appens startfiler (lifehub.app:s `check:jsstorlek` 479 gzippade byte över taket). Appen bygger länken där den ändå har koden.
 * @param {{ onBytNamn: (inmatning: { id: string, rubrik: string }) => Promise<unknown>, onTaBort: (inmatning: { id: string }) => Promise<unknown> } | null} [props.gastAndring] (0.254.0, cllp/lifehub.app#928 del 2)
 *   En projektgäst som får ladda upp och ändra (`OpsGastGrupp`, `grupp.redigera`). Ger Byt namn och Radera i menyn och i detaljen för en fil eller en anteckning, och INGET annat: inte Redigera, inte taggar,
 *   inte Dela länk, inte Flytta eller Kopiera, inte Nåla fast och inte Arkivera, eftersom gästens tjänst bara har de två (`bytNamnPost`, `taBortPost`). Dialogerna är medlemmens (samma fråga före Radera, samma fält
 *   för namnet) och väntar på löftet; ett fel står i dialogen. ⛔ BARA MED `jag: null`: gästen är ingen medlem, och att ge hen ett påhittat medlemskap hade öppnat varje meny som `farAndra` släpper in, utan någon
 *   tjänst bakom dem. Utelämnad: som förut.
 * @param {import("./KalenderImport.jsx").HandelseImport} [props.handelseImport] (cllp/lifehub.app#884) Gör att en kalenderfils händelser kan läggas in i appens kalender. Utan den ritas ingen knapp, och appen
 *   utelämnar den för den som inte får skapa händelser.
 * @param {boolean} [props.sparaBilagor] (cllp/lifehub.app#884) Falskt stänger av Spara på ett mejls bilagor. Förvalet är sant, och knappen kräver `onLaddaUpp` och `jag`. Filen går till `onLaddaUpp({ rubrik, fil, behall: true })`:
 *   `behall` säger att mejlet ska stå kvar.
 * @param {(sok: string) => Promise<{ traffar: readonly AndraPlatsTraff[], avkortat: boolean }>} [props.sokAndraPlatser] (0.305.0, cllp/lifehub.app#952 skiva 2, CP 2026-11-24) Söker det som står i sökfältet
 *   på gruppens ANDRA platser, normalt appens fråga till serverns sökning (lifehub.app `data/biblioteksokPlatser.js`). Anropas med fältets text (utan blanksteg runt) cirka 300 ms
 *   (`SOK_ANDRA_FORDROJNING_MS`) efter sista tecknet, bara när fältet har text, listan inte är inbäddad och ingen tagg är vald. Ett svar på en äldre fråga, eller på en annan plats, släpps
 *   aldrig in. Under listan står då sektionen "På andra platser i gruppen" med en rad per träff (typens ikon, rubriken och platsens namn), och ett tryck går till `href` genom
 *   `onNavigate` (utan den följer länken sin adress). Träffarna följer den aktiva fliken genom `typ` (se `AndraPlatsTraff`). `avkortat` ger raden "Fler träffar finns, skriv fler ord.",
 *   ett avvisat löfte en rad med felets text (aldrig en tom lista: den hade lästs som att inget finns på de andra platserna), och utan träffar ritas ingen sektion. Medan svaret väntar
 *   står ett väntläge med text. Har bara de andra platserna träffar står "Inget på den här platsen matchar ..." i stället för det tomma läget. Ramverket känner inga platser: vilka
 *   som söks, och vägen dit, är appens. Utelämnad: som förut.
 */
export function OpsBibliotek({ poster: posterProp, kalla, fel: felProp = null, trasiga: trasigaProp = [], laddar: laddarProp = false, vald = null, skapar = null, jag, onOppna, onStang, onSkapa, onSpara, onRadera, onLaddaUpp, onFyllLjud, onSpelaIn, inspelare, filUrl, hamtaAdress, hamtaFil, htmlVersioner, hamtaHtmlVersion, aterstallHtml, nyHtmlVersion, oppnaHtml, oppnaPdf, sparaRitningskontroll, grupper = [], onDela, platser = [], plats, onPlats, onSkrivUt, onSkrivUtIgen, onTaBortUtskrift, onAnteckningAvUtskrift, onGorForslag, delningar = [], delningGruppdel, gruppnamn: gruppnamnProp, onDelaLank, onAndraNedladdning, onAterkalla, onMejlaLank, onLankInfo, githubLasare, repoLasare, onLaggRepoFil, hubHref, hubEtikett, onNavigate, modulId = "bibliotek", ram = null, activeHref, modul = null, inbaddad = false, tomText, utanHubb = false, adresserPaBegaran = false, gruppTaggar = [], egnaPlatser = null, stjarnor, onStjarna, nyRader, huvudRad, utanNedladdning = false, kommentarer = null, onLaggBildIAnteckning, bildIAnteckningAdress, bildIAnteckningFel, postlank, gastAndring = null, sokAndraPlatser, handelseImport, sparaBilagor = true, visare = INGA_VISARE }) {
  if (kalla !== undefined && (posterProp !== undefined || felProp !== null || laddarProp !== false || (Array.isArray(trasigaProp) && trasigaProp.length > 0))) {
    throw new Error("OpsBibliotek: kalla och poster/fel/trasiga/laddar kan inte ges tillsammans. Med kalla läser vyn själv, och två sanningar om samma lista hade låtit den ena vinna tyst.");
  }
  if (kalla === undefined && posterProp === undefined) {
    throw new Error("OpsBibliotek: poster krävs, eller kalla (0.114.0). Utan någon av dem finns ingen lista att rita.");
  }
  if (jag === undefined) {
    throw new Error("OpsBibliotek: jag krävs, den inloggades aktiva medlemskap i gruppen ({ uid, roll }), eller null när personen inte är medlem. Utan propen ser en medlem ut som en som bara får läsa.");
  }
  if (gastAndring !== null && (typeof gastAndring !== "object" || typeof gastAndring.onBytNamn !== "function" || typeof gastAndring.onTaBort !== "function")) {
    throw new Error("OpsBibliotek: gastAndring är { onBytNamn, onTaBort } (0.254.0), två funktioner som ger löften, eller utelämnas.");
  }
  if (gastAndring !== null && jag !== null) {
    throw new Error("OpsBibliotek: gastAndring hör till gästens bibliotek (jag: null). En medlem byter namn och raderar genom onSpara och onRadera, och båda på en gång hade gett två vägar för samma sak.");
  }
  // ⛔ EN HÄNDELSES ELLER ETT ÄRENDES BIBLIOTEK FINNS INTE BLAND PLATSERNA (0.121.0, 0.122.0, lifehub.app#366). Platsväljaren och Flytta-menyn bygger på listorna appen ger, och en
  // plats som hamnat där är en plats man kan flytta en fil in i eller ut ur: ett synlighetsbeslut utan objektets villkor. Kastar hellre än filtrerar tyst.
  const objektplats = [...platser, ...grupper].find((p) => beskrivObjektbibliotek(p?.id));
  if (objektplats) {
    const objekt = /** @type {{ ord: string, objekt: string }} */ (beskrivObjektbibliotek(objektplats.id));
    throw new Error(`OpsBibliotek: platsen "${objektplats.id}" är ${objekt.ord} och hör inte hemma i platser eller grupper. Filerna hör till ${objekt.objekt} och flyttas inte dit eller därifrån; de visas av OpsPlatsfiler.`);
  }
  // ⛔ EN INBÄDDAD LISTA HAR EN PLATS, MEN FILERNA KAN FLYTTAS UT (0.155.0, cllp/ops-framework#469, CP 2026-10-29: "En fil hamnar i Biblioteket bara för att någon väljer det: Flytta eller Kopiera till en plats").
  // `grupper` (platserna en fil kan flyttas eller kopieras TILL) och `onDela` gäller därför också här. Växlaren, kugghjulet och egna platser gör det inte: en händelses filer har ingen växlare.
  if (inbaddad && (ram || platser.length > 0 || plats !== undefined || onPlats !== undefined || egnaPlatser)) {
    throw new Error("OpsBibliotek: inbaddad hör ihop med en enda plats. ram, platser, plats, onPlats och egnaPlatser är för det fristående biblioteket; grupper och onDela (dit en fil flyttas eller kopieras) går bra.");
  }
  if (egnaPlatser !== null && (typeof egnaPlatser !== "object" || !Array.isArray(egnaPlatser.platser))) {
    throw new Error("OpsBibliotek: egnaPlatser ska vara { platser, onNy?, onByttNamn?, onArkivera?, onTaFram? }, där platser är gruppens egna platser (createPlatskalla().las().platser), arkiverade med.");
  }
  if ((stjarnor === undefined) !== (onStjarna === undefined)) {
    throw new Error("OpsBibliotek: stjarnor och onStjarna hör ihop (0.187.0). Utan onStjarna går stjärnan inte att sätta, och utan stjarnor vet listan inte vilka som är stjärnmärkta: båda eller ingen.");
  }
  if (stjarnor !== undefined && !(stjarnor instanceof Set) && !Array.isArray(stjarnor)) {
    throw new Error("OpsBibliotek: stjarnor ska vara en Set eller en lista med postid:n (0.187.0), de poster personen stjärnmärkt.");
  }
  if (onStjarna !== undefined && typeof onStjarna !== "function") {
    throw new Error("OpsBibliotek: onStjarna ska vara en funktion (post, pa) => Promise<void> (0.187.0).");
  }
  if (nyRader !== undefined && (!Array.isArray(nyRader) || nyRader.some((r) => !r?.id || !r.etikett || typeof r.onValj !== "function"))) {
    throw new Error("OpsBibliotek: nyRader ska vara en lista med rader { id, etikett, onValj, ikon? }, appens egna rader i menyn Ny.");
  }
  if (huvudRad !== undefined && inbaddad) {
    throw new Error("OpsBibliotek: huvudRad (0.187.0) är en rad i huvudet, och en inbäddad lista har inget huvud (ingen sök-, tagg- eller Ny-rad). Raden hade inte ritats.");
  }
  if (!inbaddad && !utanHubb && (typeof hubHref !== "string" || hubHref === "")) {
    throw new Error("OpsBibliotek: hubHref krävs (0.83.0), hubbens adress. Sidan har Ekonomis tillbaka-rad, och en rad som inte vet vart den leder är en knapp som inte gör något.");
  }
  kravRam(ram, "OpsBibliotek");
  if (ram && (typeof activeHref !== "string" || activeHref === "" || !modul)) {
    throw new Error("OpsBibliotek: ram kräver activeHref och modul. Inställningsläget behöver adressen och appens manifest.");
  }
  if (onGorForslag !== undefined) {
    throw new Error("OpsBibliotek: onGorForslag är borta (0.115.0). Utskriften skrivs av servern på posten, och under texten finns Kopiera och \"Gör en anteckning av texten\" (onAnteckningAvUtskrift). Att tysta propen hade sett ut som att förslagsknapparna fortfarande fanns.");
  }
  if (onSpelaIn !== undefined || inspelare !== undefined) {
    throw new Error("OpsBibliotek: inspelningen i listan är borta. Röstinspelning i Ny-menyn öppnar skalets inspelare, med målet förvalt till modulens inspelning.mal.");
  }
  if (typeof onDelaLank === "function" && (typeof onAndraNedladdning !== "function" || typeof onAterkalla !== "function")) {
    throw new Error("OpsBibliotek: onDelaLank (0.119.0) kräver onAndraNedladdning och onAterkalla. En länk som inte går att stänga eller ändra efteråt får inte kunna skapas härifrån.");
  }
  if (onMejlaLank !== undefined && typeof onMejlaLank !== "function") {
    throw new Error("OpsBibliotek: onMejlaLank måste vara en funktion (eller utelämnas).");
  }
  if (typeof onMejlaLank === "function" && typeof onDelaLank !== "function") {
    throw new Error("OpsBibliotek: onMejlaLank (0.128.0) hör till onDelaLank. Fältet \"Skicka till mejl\" sitter i dialogen Dela länk, och utan den dialogen finns ingen länk att skicka.");
  }
  if (onLankInfo !== undefined && typeof onLankInfo !== "function") {
    throw new Error("OpsBibliotek: onLankInfo måste vara en funktion (url) => Promise<{ titel, artist, bild }> (eller utelämnas).");
  }
  if (githubLasare !== undefined && typeof githubLasare !== "function") {
    throw new Error("OpsBibliotek: githubLasare måste vara en funktion (post) => Promise<{ lage, text?, base64?, ... }> (eller utelämnas).");
  }
  if (repoLasare !== undefined && typeof repoLasare !== "function") {
    throw new Error("OpsBibliotek: repoLasare måste vara en funktion ({ plats, sokvag }) => Promise<{ lage, poster, fler }> (eller utelämnas).");
  }
  if (onLaggRepoFil !== undefined && typeof onLaggRepoFil !== "function") {
    throw new Error("OpsBibliotek: onLaggRepoFil måste vara en funktion ({ plats, sokvag, url, namn }) => Promise (eller utelämnas).");
  }
  const sprak = useOpsSprak();
  const oppnaInspelning = useInspelningOppnare();
  // ⛔ RÖSTINSPELNING ERBJUDS BARA MED EN MOTTAGARE (cllp/ops-framework#391). Utan skal (`null`) ritas raden som förut och kastar tydligt
  // vid tryck: en felkoppling som utvecklaren ska se. Inom skalet avgör gruppen: en avinstallerad eller dold app har ingen mottagare.
  const kanSpelaIn = useKanSpelaIn();
  const erbjudRost = kanSpelaIn ? kanSpelaIn(modulId) : true;
  // ⛔ Listan kommer ur propsen eller ur kallan, aldrig ur båda (kastat ovan).
  const levande = useBibliotekskalla(kalla);
  const poster = levande ? levande.poster : /** @type {NonNullable<typeof posterProp>} */ (posterProp);
  // ⛔ (0.207.0) LISTAN SOM DEN SER UT NU, för en bild som blir klar efter att redigeringen stängts (`aktuellPost` i Detalj). En Detalj som är borta
  // ser bara posten som den var när den stängdes, och en text som sparats efter det (samma person i en ny redigering, eller en annan medlem) hade skrivits över.
  const posterNu = useRef(poster);
  posterNu.current = poster;
  const aktuellPost = useMemo(() => (/** @type {string} */ id) => posterNu.current.find((p) => p.id === id) ?? null, []);
  const fel = levande ? levande.fel : felProp;
  const trasiga = levande ? levande.trasiga : trasigaProp;
  const laddar = levande ? levande.laddar : laddarProp;
  const [flik, setFlik] = useState(/** @type {Flik} */ ("alla"));
  const [rostFel, setRostFel] = useState("");
  /** Filer som släpps på listan (#870): om något dras över, vad som laddas upp nu, och beskeden efteråt. */
  const [drarFil, setDrarFil] = useState(false);
  const [slappLage, setSlappLage] = useState(/** @type {{ text: string, pagar: boolean, fel: string[] } | null} */ (null));
  /*
   * ⛔ KVITTOT EFTER ETT SLÄPP FÖRSVINNER AV SIG SJÄLV (0.304.0, lifehub.app#1090). Testsvepet: "2 filer är tillagda." stod kvar efter
   * uppladdningen, tills fliken byttes. Samma form som kvittot på en kopierad länk (#801, `KVITTO_MS`): bara kvittot släcks, och ett fel
   * från samma släpp står kvar tills personen gör något annat.
   */
  useEffect(() => {
    if (!slappLage || slappLage.pagar || !slappLage.text) return undefined;
    const kvitto = slappLage;
    const tid = setTimeout(() => setSlappLage((l) => (l === kvitto ? (l.fel.length > 0 ? { ...l, text: "" } : null) : l)), KVITTO_MS);
    return () => clearTimeout(tid);
  }, [slappLage]);
  /**
   * ⛔ EN I TAGET ÄVEN NÄR MAN SLÄPPER IGEN (granskningen av 0.236.0): ett andra släpp medan det första laddas upp startade en egen omgång
   * parallellt, raden "x av y" växlade mellan dem och den som blev klar sist skrev över den förras fel. Nu går alla släpp genom samma kö.
   */
  const slappKo = useRef(/** @type {{ pagar: boolean, filer: File[], fel: string[], klara: number, totalt: number, forstaNamn: string }} */ ({ pagar: false, filer: [], fel: [], klara: 0, totalt: 0, forstaNamn: "" }));
  // Beskeden efter ett släpp hör till listan som den såg ut då. En annan flik eller en öppnad post tar bort dem, men aldrig en pågående uppladdning.
  const slappVald = vald?.id ?? null;
  useEffect(() => {
    setSlappLage((l) => (l && !l.pagar ? null : l));
  }, [flik, slappVald]);
  const [laddarLjud, setLaddarLjud] = useState(false);
  const [ljus, setLjus] = useState("");
  const [sok, setSok] = useState("");
  const [valdaTaggar, setValdaTaggar] = useState(/** @type {string[]} */ ([]));
  const [startLage, setStartLage] = useState(/** @type {"las" | "redigera"} */ ("las"));
  // (0.191.0) Posten vars kommentarsfält får fokus när detaljen ritas: personen valde Kommentera i menyn.
  const [kommenteraFor, setKommenteraFor] = useState(/** @type {string | null} */ (null));
  // (0.191.0) Trådens bit hämtas i bakgrunden när appen gett en källa, så att den finns när en post öppnas (`BibliotekKommentarerLat`).
  const harKommentarer = Boolean(kommentarer);
  useEffect(() => (harKommentarer ? forladdaBibliotekKommentarer() : undefined), [harKommentarer]);
  // (0.207.0) Bildknappen i en anteckning hämtas i bakgrunden när appen gett uppladdningen, så att den finns när någon trycker på Redigera (`BibliotekAnteckningsbildLat`).
  const harBildIAnteckning = typeof onLaggBildIAnteckning === "function";
  useEffect(() => (harBildIAnteckning ? forladdaAnteckningsbild() : undefined), [harBildIAnteckning]);
  const [byter, setByter] = useState(/** @type {null | (import("../lib/bibliotek.js").Bibliotekspost & { id: string })} */ (null));
  const [namnUtkast, setNamnUtkast] = useState("");
  const [namnFel, setNamnFel] = useState("");
  const [namnBusy, setNamnBusy] = useState(false);
  // Flaggan i en ref: två tryck i samma tick ser annars båda `namnBusy === false`.
  const namnSparar = useRef(false);
  const [raderar, setRaderar] = useState(/** @type {string | null} */ (null));
  const [taggarFor, setTaggarFor] = useState(/** @type {string | null} */ (null));
  const [delar, setDelar] = useState(/** @type {null | (import("../lib/bibliotek.js").Bibliotekspost & { id: string })} */ (null));
  // ⛔ Dela länk (0.119.0): dialogen för en publik länk till en fil.
  const [delarLank, setDelarLank] = useState(/** @type {null | (import("../lib/bibliotek.js").Bibliotekspost & { id: string })} */ (null));
  // ⛔ Lägg i lista (0.128.0, lifehub.app#378): posten som personen håller på att lägga i en lista.
  const [laggPost, setLaggPost] = useState(/** @type {null | (import("../lib/bibliotek.js").Bibliotekspost & { id: string })} */ (null));
  // Poster som flyttas eller kopieras just nu, via menyn eller dragning. Deras flyttval visas inte förrän svaret kommit.
  const [flyttar, setFlyttar] = useState(/** @type {string[]} */ ([]));
  // ══ ⛔ PANELEN MED PLATSERNA, DRA OCH SLÄPP (0.266.0, cllp/lifehub.app#988) ════════════════════════════════════════════════════════════════════
  // CP 2026-11-26: "en panel till höger som man kan fälla ut med de olika platserna ... precis som i chatt, där man fäller ut chattinfo", och "Kör, väljaren
  // försvinner om det framgår att man navigerar platser via panelen? och flytta inom gruppen." Panelen visar platserna och vilken man står i, och väljaren
  // döljs från `lg` så länge panelen är öppen. Under `lg` finns ingen panel och väljaren är som förut. Ursprungligen doldes raden direkt medan servern arbetade.
  // CP:s testsvep 2026-12-05 (#1090) fann att det gav ett flyttbesked före svaret och Allt 5 med bara fyra rader. Nu väntar raden som menyn gör:
  // samma `onDela`, synlig väntan, flyttbesked och Ångra först efter kvittensen. Säger servern nej finns raden kvar med skälet. ⛔ SAMMA REGLER SOM MENYN: bara inom gruppen (`iSammaGrupp`), bara den som får flytta dit (`farFlyttaTill`), aldrig en lista.
  // ⛔ DRA BARA MED MUS ELLER STYRPLATTA (`pointer: fine`): på en pekskärm krockar det med att rulla och med långtrycket, som redan har Flytta till.
  const [panelOppen, setPanelOppen] = useState(() => lasPlatspanel());
  /*
   * ⛔ SAMMA DRAGNING SOM ÄRENDETAVLAN (CP 2026-11-30: "Man ser inte när man drar och vill ha SAMMA utseende och handtag"). 0.266.0 använde webbläsarens egen dragning
   * (`draggable`): ingenting följde pekaren utom webbläsarens bleka spökbild, och raden hade inget grepp. Nu drar raden från samma grepp (`IKON_FOR.grepp`) med
   * `useKortdragning`, som tavlan: en kopia av raden följer pekaren, raden bleknar på sin plats, och platsen under pekaren tänds. Samma pekhändelser gäller mus och finger.
   * Målet är en plats i panelen (`data-drag-kolumn`), och kroken frågar `slappSkal` om den får ta emot raden.
   */
  const { greppProps, drar: drarId, mal: dragMal } = useKortdragning({
    onSlapp: ({ id, till }) => {
      const post = poster.find((p) => p.id === id);
      const mal = platserIVaxlaren.find((p) => p.id === till);
      if (post && mal) slappPa(post, mal);
    },
    tillat: (id, till) => {
      const post = poster.find((p) => p.id === id);
      return Boolean(post) && slappSkal(/** @type {any} */ (post), till) === null;
    },
  });
  const drar = drarId ? (poster.find((p) => p.id === drarId) ?? null) : null;
  /*
   * ⛔ EN FLYTTAD POST DÖLJS BARA PÅ PLATSEN DEN FLYTTADES FRÅN (CP 2026-11-30: "filerna försvinner och dyker inte upp på rätt plats"). Före #1090 togs raden bort direkt vid
   * släppet, innan servern svarat, och listan kom ännu tidigare ihåg bara postens id. Sedan lifehub.app#952 flyttar servern posten på plats, med SAMMA id, och id:t glömdes
   * aldrig: på platsen posten flyttats till dolde listan den också, för resten av besöket. Därför bär varje rad platsen den flyttades från, och bara en post som
   * fortfarande ligger där döljs (`bibliotek-flyttad-syns.test.jsx`).
   */
  const [flyttadeBort, setFlyttadeBort] = useState(/** @type {{ id: string, fran: string }[]} */ ([]));
  const [angraFlytt, setAngraFlytt] = useState(/** @type {{ id: string, fran: string, franNamn: string, text: string, klar: Promise<unknown> } | null} */ (null));
  const storSkarm = useMedia("(min-width: 1024px)");
  const [status, setStatus] = useState("");
  /*
   * ⛔ KVITTOT PÅ EN KOPIERAD LÄNK FÖRSVINNER AV SIG SJÄLV (lifehub.app#801). QA-svepet 2026-11-12: "Länken är kopierad." låg kvar för gott,
   * eftersom raden bara tömdes när platsen byttes eller en flytt var klar. Bara kvittot släcks, efter lika lång tid som i chatten
   * (`OpsMeddelanden`, 2,5 s). Ett fel eller ett annat besked som ersatt det står kvar.
   */
  const kopieKvitto = useRef("");
  useEffect(() => {
    if (!status || status !== kopieKvitto.current) return undefined;
    const tid = setTimeout(() => setStatus((s) => (s === kopieKvitto.current ? "" : s)), KVITTO_MS);
    return () => clearTimeout(tid);
  }, [status]);
  // (0.209.0, #706) Anteckningen vars PDF-ruta är öppen, och beskedet efter att en .md lagts in. Beskedet står i både listan och detaljen, eftersom appen kan öppna den nya posten direkt.
  const [pdfFor, setPdfFor] = useState(/** @type {(import("../lib/bibliotek.js").Bibliotekspost & { id: string }) | null} */ (null));
  const [importBesked, setImportBesked] = useState("");
  /** @param {string} k */
  const aord = (k) => ordet(ORD_ANTECKNINGSFIL, k, sprak);
  // ⛔ (0.187.0) Felet från en nål eller en stjärna. Egen rad som syns både i listan och i detaljen: `status` ritas bara i listan, och ett fel som försvinner i detaljen är en tyst nedsläppsväg.
  const [markerFel, setMarkerFel] = useState("");
  // ⛔ (cllp/lifehub.app#283) Tipset om arkivtaggen har gjort sitt när arkivet visas. Förut stod "Arkiverad. Välj taggen ..." kvar ovanför arkivet.
  useEffect(() => {
    if (valdaTaggar.includes(ARKIVTAGG)) setStatus((s) => (s === arkivtips(sprak) ? "" : s));
  }, [valdaTaggar]);
  // En plats som just skapats kan saknas i `platser` en stund (appens prenumeration är inte framme): växlaren ritar den ändå, med sitt namn.
  const [nyligen, setNyligen] = useState(/** @type {{ id: string, namn: string }[]} */ ([]));
  /*
   * ⛔ SPELA PÅ BEGÄRAN (0.190.0, CP 2026-11-05 i cllp/lifehub.app#658, del P: "att spelaren skall bli såhär och att man kan få upp den på samma sätt som i appen").
   * Med `adresserPaBegaran` (gästen) har en post i listan ingen adress förrän den öppnas, och därför stod ingen Spela på kortet. Nu står den där, och ett tryck hämtar
   * adressen för just den posten (en signering, samma väg som när posten öppnas) och startar den i skalets spelare när adressen kommit. Fler signeringar än förut blir
   * det inte: en per spelad post, aldrig en per post i listan.
   */
  const [spelaNar, setSpelaNar] = useState(/** @type {Record<string, any>} */ ({}));
  const begarda = useMemo(() => Object.values(spelaNar), [spelaNar]);
  const adresser = useFilAdresser(poster, vald, filUrl, hamtaAdress, adresserPaBegaran, begarda);
  useUppladdningsklocka(poster, vald);
  const adressFor = (/** @type {{ typ?: string, skapad?: number, fil?: { sokvag?: string, mime?: string, klar?: boolean } }} */ post) =>
    losAdress(post, sprak, filUrl, hamtaAdress, adresser, adresserPaBegaran && !(vald?.fil?.sokvag && post?.fil?.sokvag === vald.fil.sokvag) && !(post?.fil?.sokvag && spelaNar[post.fil.sokvag]));
  const spelareHar = useSpelare();
  const spelaPaBegaran = adresserPaBegaran && spelareHar
    ? (/** @type {any} */ post) => {
        const s = typeof post?.fil?.sokvag === "string" ? post.fil.sokvag.trim() : "";
        if (s) setSpelaNar((m) => (m[s] ? m : { ...m, [s]: post }));
      }
    : undefined;
  const [fylld, setFylld] = useState(/** @type {Record<string, { durationMs?: number, peaks?: string }>} */ ({}));
  const sparatMeta = useRef(/** @type {Set<string>} */ (new Set()));
  const onFyllRef = useRef(onFyllLjud);
  onFyllRef.current = onFyllLjud;
  /**
   * Längd och våg som räknats i den här visningen, ovanpå det posten redan bär.
   * @template {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} T
   * @param {T} post
   * @returns {T}
   */
  function medFyll(post) {
    const extra = fylld[post.id];
    if (!extra) return post;
    return /** @type {T} */ ({ ...post, ...extra });
  }
  // En begärd spelning startar när adressen kommit, och släpps när den inte gick att få (felet står då på kortet som för en öppnad post).
  useEffect(() => {
    const vantande = Object.entries(spelaNar);
    if (vantande.length === 0) return;
    /** @type {string[]} */
    const klara = [];
    for (const [s, post] of vantande) {
      const url = adresser.klar[s];
      if (url) {
        const p = medFyll(post);
        spelareHar?.vaxla({ id: p.id, namn: ljudRubrik(p, sprak), src: url, durationMs: p.durationMs, peaks: p.peaks, onMeta: (m) => togMeta(p.id, m), ...(utanNedladdning ? { laddaNed: false } : {}) });
        klara.push(s);
      } else if (adresser.fel[s]) klara.push(s);
    }
    if (klara.length > 0) setSpelaNar((m) => Object.fromEntries(Object.entries(m).filter(([s]) => !klara.includes(s))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spelaNar, adresser.klar, adresser.fel]);
  /**
   * Bakgrund: spelaren räknar längd och toppar utan att någon trycker på spela,
   * och det här skriver dem på posten så nästa lista visar längden direkt.
   * @param {string} id
   * @param {{ durationMs?: number, peaks?: string }} meta
   */
  function togMeta(id, meta) {
    if (!id || !meta || (!meta.durationMs && !meta.peaks)) return;
    setFylld((f) => {
      const prev = f[id] || {};
      const nasta = {
        ...prev,
        ...(meta.durationMs && !prev.durationMs ? { durationMs: meta.durationMs } : {}),
        ...(meta.peaks && !prev.peaks ? { peaks: meta.peaks } : {}),
      };
      if (nasta.durationMs === prev.durationMs && nasta.peaks === prev.peaks) return f;
      return { ...f, [id]: nasta };
    });
    const cb = onFyllRef.current;
    if (typeof cb !== "function") return;
    // ⛔ BARA DEN SOM FÅR ÄNDRA POSTEN SKRIVER (0.93.0). Reglerna släpper bara författaren och en admin till en uppdatering.
    // Varje annan medlem som lyssnade på ett ljud skickade en skrivning som nekades, i bakgrunden, för varje rad. Längden
    // visas ändå ur `fylld` ovan: den är en visning, skrivningen är en hjälp till nästa lista.
    const post = poster.find((p) => p.id === id) ?? (vald && vald.id === id ? vald : null);
    if (!post || !farAndra(post, jag)) return;
    // ⛔ LÄNGDEN OCH VÅGEN SKICKAS SOM TVÅ ANROP, I TUR OCH ORDNING (0.93.0). Då nekades en skrivning med `peaks` av reglernas
    // uttryckstak (https://github.com/cllp/ops-framework/issues/349), och bar den längden i samma skrivning nekades den med. Vågen är
    // sedan 0.98.0 en sträng som prövas med ett uttryck, så taket är borta, men delningen står kvar: en app som ännu inte deployat
    // de nya reglerna nekar vågen, och längden ska gå igenom ändå. I tur och ordning, inte samtidigt: `spara` läser raden och skriver
    // om den, och två samtidiga skrivningar hade lämnat den andra med en rad utan den förstas fält.
    //
    // ⛔ ETT FEL SYNS I KONSOLEN MED POSTENS ID, det sväljs inte. Listan visar längden ändå (`fylld`), men ett skrivfel som
    // försvinner ser ut som att det gick bra, och då vet ingen varför längden saknas nästa gång listan öppnas.
    /** @type {Array<{ nyckel: string, vad: "durationMs" | "peaks", del: { durationMs?: number, peaks?: string } }>} */
    const delar = [];
    if (meta.durationMs) delar.push({ nyckel: `${id}:langd:${meta.durationMs}`, vad: "durationMs", del: { durationMs: meta.durationMs } });
    if (meta.peaks) delar.push({ nyckel: `${id}:vag:${meta.peaks.length}`, vad: "peaks", del: { peaks: meta.peaks } });
    const att = delar.filter((d) => !sparatMeta.current.has(d.nyckel));
    att.forEach((d) => sparatMeta.current.add(d.nyckel));
    att.reduce(
      (foregaende, d) => foregaende.then(async () => {
        try {
          await cb({ id, ...d.del });
        } catch (e) {
          // Namnet på delen står i anropet till konsolen: det är ett besked till den som felsöker, och `check-bibliotek-text` räknar det inte som vyns text.
          console.error(`OpsBibliotek: ${d.vad === "durationMs" ? "längden" : "vågen"} kunde inte sparas på posten ${id}.`, e);
        }
      }),
      Promise.resolve(),
    );
  }
  const skaparTyp = jag ? skapar : null;
  const detalj = Boolean(skaparTyp || vald);
  const mord = (/** @type {keyof typeof ORD_BIBLIOTEKMARKERING} */ nyckel) => ordet(ORD_BIBLIOTEKMARKERING, nyckel, sprak);
  const lord = (/** @type {keyof typeof ORD_BIBLIOTEKLISTA} */ nyckel) => ordet(ORD_BIBLIOTEKLISTA, nyckel, sprak);
  const felText = (/** @type {unknown} */ e, /** @type {string} */ reserv) => (e instanceof Error && e.message ? e.message : typeof e === "string" && e ? e : reserv);
  // ⛔ STJÄRNORNA SOM EN MÄNGD (0.187.0): `null` utan propen, och då finns varken knapp eller flik. En tom mängd är något annat: ingen post är stjärnmärkt än, men knappen finns.
  const stjarnMangd = stjarnor === undefined ? null : new Set(stjarnor);

  /**
   * Nåla fast eller ta bort nålen (0.187.0). Nålen är taggen `nal` på posten (`NALTAGG`), skriven genom `onSpara` som vilken tagg som helst, och därför samma rätt som Arkivera (`farAndra`).
   * Löftet lämnas tillbaka så att en anropare kan vänta, och ett fel står kvar under listan och i detaljen (`markerFel`).
   *
   * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} post
   */
  function vaxlaNal(post) {
    const nalad = arNalad(post);
    setMarkerFel("");
    return Promise.resolve()
      .then(() => /** @type {NonNullable<typeof onSpara>} */ (onSpara)({ id: post.id, taggar: nalad ? (post.taggar ?? []).filter((t) => t !== NALTAGG) : [...(post.taggar ?? []), NALTAGG] }))
      .then(
        () => setStatus(nalad ? mord("nalenBort") : mord("naladStatus")),
        (e) => setMarkerFel(felText(e, mord("nalFel"))),
      );
  }

  /**
   * Stjärnmärk eller ta bort stjärnan (0.187.0). Löftet lämnas tillbaka: knappen väntar på det (`StjarnKnapp`), och ett fel står kvar under listan och i detaljen. Stjärnan ändras först när appen ändrar `stjarnor`.
   *
   * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} post
   */
  function vaxlaStjarna(post) {
    const pa = !(stjarnMangd && stjarnMangd.has(post.id));
    setMarkerFel("");
    return Promise.resolve()
      .then(() => /** @type {NonNullable<typeof onStjarna>} */ (onStjarna)(post, pa))
      .then(
        () => {},
        (e) => setMarkerFel(felText(e, mord("stjarnFel"))),
      );
  }

  /**
   * Nålen och stjärnan som de ritas på en rad och i detaljens huvud.
   * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} post
   */
  function stjarnFor(post) {
    if (!stjarnMangd) return null;
    const pa = stjarnMangd.has(post.id);
    return { pa, etikett: pa ? mord("taBortStjarnan") : mord("stjarnmark"), onVaxla: () => vaxlaStjarna(post) };
  }

  /**
   * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} post
   * @param {"las" | "redigera"} lage
   */
  function oppnaMed(post, lage) {
    setStartLage(lage);
    setKommenteraFor(null);
    onOppna(post);
  }

  // ⛔ (0.208.0, cllp/lifehub.app#697) LISTAN EN POST ÖPPNADES UR. CP 2026-11-08: "när man är inne i listan och går in på en fil i listan och väljer att gå
  // tillbaka så hoppar den ur hela listan." Tillbaka från en post som öppnats ur en lista går till listan, och först nästa Tillbaka ut ur biblioteket,
  // som en webbläsares bakåt. Bara när posten fortfarande ligger i listan: öppnar appen en annan post (en djuplänk, en sökträff), eller har posten tagits
  // ur listan, gäller Tillbaka som förut.
  // ⛔ PARET, INTE BARA LISTAN (granskningen av PR 553): `vald` styrs av appen och kan bytas utan att Tillbaka trycks (en djuplänk, telefonens bakåt,
  // en annan vy). Listan gäller därför bara för just den post som öppnades ur den. Öppnas samma post senare på annat sätt går Tillbaka ut som förut.
  const [franLista, setFranLista] = useState(/** @type {{ lista: string, post: string } | null} */ (null));
  // Paret släpps så fort en annan post, eller ingen, är öppen. Annars hade samma post, öppnad på nytt direkt ur biblioteket, fått listan bakom sig.
  const valdId = vald?.id ?? null;
  useEffect(() => {
    setFranLista((f) => (f && f.post !== valdId ? null : f));
  }, [valdId]);
  const listanBakom = (() => {
    if (!franLista || !vald || vald.id !== franLista.post) return null;
    const l = poster.find((p) => p.id === franLista.lista);
    return l && l.typ === "lista" && Array.isArray(l.poster) && l.poster.includes(vald.id) ? l : null;
  })();
  function stangDetalj() {
    const l = listanBakom;
    setFranLista(null);
    if (l) oppnaMed(l, "las");
    else onStang();
  }

  /** (0.191.0) Får posten kommenteras? Bara med en källa, och bara där källan säger ja (medlemmens: aldrig Mitt bibliotek). */
  const kanKommenteras = (/** @type {{ id: string, groupId: string }} */ post) => Boolean(kommentarer) && (typeof kommentarer?.kanKommentera !== "function" || kommentarer.kanKommentera(post));

  /**
   * Adressen som redan finns, utan en ny hämtning. En länkpost bär sin adress. En fil bär den när den är hämtad
   * (medlemmen: hela listan, gästen: posten som är öppen eller som någon redan bett om).
   *
   * @param {{ typ?: string, url?: string, fil?: { sokvag?: string, mime?: string, klar?: boolean }, skapad?: number }} post
   * @returns {string}
   */
  function lankRedanKand(post) {
    if (post.typ === "lank" && typeof post.url === "string" && ADRESSFORM.test(post.url)) return post.url;
    if (post.typ !== "fil" || uppladdningAvbruten(post) || post.fil?.klar === false) return "";
    const lage = adressFor(post);
    return lage.lage === "klar" && ADRESSFORM.test(lage.adress) ? lage.adress : "";
  }

  /**
   * Ska menyn ha Kopiera länk?
   *
   * ⛔ GÄSTENS FIL HAR RADEN OCKSÅ INNAN ADRESSEN ÄR HÄMTAD (cllp/lifehub.app#716). 0.192.0 (lifehub.app#673) tog bort den när
   * `adresserPaBegaran` var satt: adressen fanns bara för posten som var öppen, så samma fil fick tre olika menyer, och den
   * signerade adressen dör efter en kvart. QA 2026-11-09: medlemmen har raden, gästen har den inte, i listan och i detaljen.
   * Raden visas nu för en färdig fil med sökväg. Ett tryck hämtar adressen för just den filen, samma väg som visningen, och
   * listan hämtar fortfarande ingen adress per rad. En fil som inte är uppladdad har ingenting att kopiera, som för en medlem.
   *
   * ⛔ MEN INTE NÄR GRUPPEN STÄNGT AV NEDLADDNING FÖR GÄSTEN (`utanNedladdning`, lifehub.app#691, granskningen av PR 558). Den
   * signerade adressen öppnar filen för vem som helst som har den i en kvart, och en bild eller en PDF går att spara ur
   * webbläsarens visning. En rad som kopierar den hade varit en väg att dela filen förbi beslutet. För en fil som inte visas
   * (zip, Word) hade raden dessutom bara gett felet, eftersom servern aldrig signerar den utan nedladdning.
   *
   * @param {{ id?: string, groupId?: string, typ?: string, url?: string, fil?: { sokvag?: string, klar?: boolean }, skapad?: number }} post
   */
  function kanKopieraLank(post) {
    if (post.typ === "lank") return postensAdress(post) !== "";
    if (post.typ !== "fil" || uppladdningAvbruten(post) || post.fil?.klar === false) return false;
    const sokvag = typeof post.fil?.sokvag === "string" ? post.fil.sokvag.trim() : "";
    if (sokvag === "") return false;
    if (adresserPaBegaran) return !utanNedladdning && typeof hamtaAdress === "function";
    return postensAdress(post) !== "";
  }

  /**
   * Postens adress i appen (`postlank`), för en medlems fil. Tom utan `postlank`.
   *
   * ⛔ ALDRIG FILENS NEDLADDNINGSADRESS (lifehub.app#801, QA A01, 2026-11-12). Fram till 0.220.0 kopierade Kopiera länk för en medlem
   * adressen visningen redan hade, alltså `getDownloadURL`: den bär en token, öppnas utan inloggning, går aldrig ut och kan inte dras
   * tillbaka. Raden blev en väg förbi Dela länk, som har utgång och kod. Postens adress i appen kräver inloggning och medlemskap, och
   * den som får den och inte är med i gruppen ser ingenting. Utan basen finns ingen sådan adress, och då har en fil ingen Kopiera länk:
   * hellre ingen rad än en rad som delar filen med vem som helst.
   *
   * @param {{ id?: string, groupId?: string, typ?: string, url?: string, fil?: { sokvag?: string, mime?: string, klar?: boolean }, skapad?: number }} post
   * @returns {string}
   */
  function postensAdress(post) {
    // ⛔ EN POST SOM INTE HAR ETT POSTID I RÄTT FORM FÅR INGEN ADRESS, OCH DÅ INGEN RAD "KOPIERA LÄNK" (granskningen av #801, A1). `bibliotekslank` kastar för en sådan, och
    // `menyFor` körs för varje rad redan när listan ritas: en enda post med ett avvikande id hade tagit ned hela biblioteket. Prövningen görs här, före appens funktion.
    // ⛔ OCH INGET MER HÄR (0.221.0): koden ligger i appens startfil, och taket där har ett tjugotal byte kvar. Typen på `postlank` prövas av typkontrollen i appen.
    return post.typ === "lank" ? lankRedanKand(post) : postlank && POSTIDFORM.test(post.id ?? "") && post.groupId ? postlank(/** @type {{ id: string, groupId: string }} */ (post)) : "";
  }

  /**
   * Kopierar postens adress. Gästens fil hämtar den först om visningen inte redan har den. Nekar hämtningen kopieras
   * ingenting: felet står kvar, och Ladda ned styrs som förut av `utanNedladdning` (hämtningen är visningens, utan bilaga).
   *
   * @param {{ id?: string, groupId?: string, typ?: string, url?: string, fil?: { sokvag?: string, mime?: string, klar?: boolean }, skapad?: number }} post
   */
  function kopieraPostensLank(post) {
    // ⛔ GÄSTENS FIL HÄMTAS ALLTID PÅ NYTT (granskningen av PR 558). Visningens adress kan ligga i cachen längre än den gäller,
    // och en död adress med kvittensen "kopierad" är ett fel som inte syns.
    const gastfil = adresserPaBegaran && post.typ === "fil";
    // ⛔ En länkpost kopierar sin egen adress, en medlems fil postens adress i appen (`postensAdress`, lifehub.app#801), aldrig filens.
    const kand = gastfil ? "" : postensAdress(post);
    if (kand !== "") {
      kopieraLank(kand);
      return;
    }
    if (!gastfil || utanNedladdning || typeof hamtaAdress !== "function") return;
    const sokvag = typeof post.fil?.sokvag === "string" ? post.fil.sokvag.trim() : "";
    if (sokvag === "") return;
    const saknas = () => setStatus(ordet(ORD_BIBLIOTEKLISTA, "ingenAdress", sprak));
    Promise.resolve()
      .then(() => hamtaAdress(sokvag))
      .then((url) => {
        if (typeof url === "string" && ADRESSFORM.test(url)) kopieraLank(url, SIGNERAD_SEKUNDER);
        else saknas();
      })
      .catch((e) => {
        setStatus(e instanceof Error && e.message !== "" ? e.message : ordet(ORD_BIBLIOTEKLISTA, "ingenAdress", sprak));
      });
  }

  /**
   * @param {string} url
   * @param {number} [giltigSekunder] en signerad adress gäller bara en stund, och kvittensen säger hur länge (granskningen av PR 558)
   */
  function kopieraLank(url, giltigSekunder) {
    const miss = () => setStatus(ordet(ORD_BIBLIOTEKLISTA, "lankEjKopierad", sprak).replace("{adress}", url));
    const kopierad = typeof giltigSekunder === "number" ? ordet(ORD_BIBLIOTEKLISTA, "lankKopieradGiltig", sprak).replace("{minuter}", String(Math.round(giltigSekunder / 60))) : ordet(ORD_BIBLIOTEKLISTA, "lankKopierad", sprak);
    try {
      const skriv = navigator.clipboard?.writeText;
      if (typeof skriv !== "function") {
        miss();
        return;
      }
      Promise.resolve(skriv.call(navigator.clipboard, url))
        .then(() => {
          kopieKvitto.current = kopierad;
          setStatus(kopierad);
        })
        .catch(() => miss());
    } catch {
      miss();
    }
  }

  /**
   * Ladda upp en ljudfil från "+ Ny" under Ljud. Prövas som formuläret Ny fil (`ljudfilFel`) och sparas av appens `onLaddaUpp`, samma väg som en fil
   * som valts i formuläret. Rubriken är filnamnet utan ändelse; den går att ändra i detaljen efteråt.
   *
   * @param {File} fil
   */
  function laddaUppLjud(fil) {
    setRostFel("");
    const prov = ljudfilFel(fil, sprak);
    if (prov) {
      setRostFel(prov);
      return;
    }
    if (typeof onLaddaUpp !== "function") {
      setRostFel(listord("uppladdningEjKopplad", sprak));
      return;
    }
    const rubrik = rubrikUrFilnamn(fil.name, listord("ljudUtanNamn", sprak));
    /** @param {unknown} e */
    const visa = (e) => {
      setLaddarLjud(false);
      setRostFel(e instanceof Error && e.message ? e.message : String(e));
    };
    setLaddarLjud(true);
    try {
      const svar = onLaddaUpp({ rubrik, fil });
      if (svar && typeof svar.then === "function") svar.then(() => setLaddarLjud(false), visa);
      else setLaddarLjud(false);
    } catch (e) {
      visa(e);
    }
  }

  /**
   * Filer som släpps på listan (cllp/lifehub.app#870). Varje fil prövas som i formuläret Ny fil (`filInmatningsfel`) och sparas av appens
   * `onLaddaUpp` en i taget, med filnamnet utan ändelse som rubrik, samma väg som "+ Ny" under Ljud. En fil som inte tas emot står med namn
   * och skäl; de andra laddas upp ändå.
   *
   * ⛔ EN I TAGET, INTE ALLA PÅ EN GÅNG: uppladdningen går mot lagringen och har en egen gräns per person, och raden "2 av 5" ska stämma.
   *
   * @param {ReadonlyArray<File>} filer
   */
  async function laddaUppSlappta(filer) {
    if (filer.length === 0) return;
    if (typeof onLaddaUpp !== "function") {
      setSlappLage({ text: "", pagar: false, fel: [lord("slappInteKopplad")] });
      return;
    }
    const ko = slappKo.current;
    // En ny omgång börjar med tomma besked. Pågår en uppladdning hamnar filerna sist i samma kö och räknas in i "x av y".
    if (!ko.pagar) {
      ko.fel = [];
      ko.klara = 0;
      ko.totalt = 0;
      ko.forstaNamn = "";
    }
    for (const fil of filer) {
      const prov = filInmatningsfel({ namn: fil.name, mime: mimeForFil(fil.name, fil.type), byte: fil.size }, sprak);
      if (prov) {
        ko.fel.push(lord("slappFelFil").replace("{namn}", fil.name).replace("{fel}", prov));
      } else {
        ko.filer.push(fil);
        ko.totalt += 1;
        if (!ko.forstaNamn) ko.forstaNamn = fil.name;
      }
    }
    if (ko.pagar) {
      setSlappLage((l) => (l ? { ...l, fel: [...ko.fel] } : l));
      return;
    }
    ko.pagar = true;
    try {
      let nr = 0;
      while (ko.filer.length > 0) {
        const fil = /** @type {File} */ (ko.filer.shift());
        nr += 1;
        setSlappLage({
          text: ko.totalt === 1 ? lord("laddarUppEn").replace("{namn}", fil.name) : lord("laddarUppFler").replace("{klar}", String(nr)).replace("{antal}", String(ko.totalt)),
          pagar: true,
          fel: [...ko.fel],
        });
        try {
          await onLaddaUpp({ rubrik: rubrikUrFilnamn(fil.name, fil.name.slice(0, MAX_BIBLIOTEKRUBRIK)), fil });
          ko.klara += 1;
        } catch (e) {
          ko.fel.push(lord("slappFelFil").replace("{namn}", fil.name).replace("{fel}", e instanceof Error && e.message ? e.message : String(e)));
        }
      }
    } finally {
      ko.pagar = false;
    }
    const klarText = ko.klara === 0 ? "" : ko.klara === 1 && ko.totalt === 1 ? lord("slappKlarEn").replace("{namn}", ko.forstaNamn) : lord("slappKlar").replace("{antal}", String(ko.klara));
    setSlappLage({ text: klarText, pagar: false, fel: [...ko.fel] });
  }

  /** Bara filer räknas som något att släppa: en markerad text eller länk som dras över listan ska inte rita ramen. */
  const kanSlappa = Boolean(jag) && !inbaddad;
  /**
   * ⛔ ETT SLÄPP HAR EN MOTTAGARE (0.245.0, cllp/lifehub.app#900, CP 2026-11-19: "När man drar en fil till biblioteket så blir det en dubblett om
   * man trycker på spara, för den kommer upp utan att spara."). Mätt: lifehub.app tar emot släpp på ytan runt Biblioteket sedan 2026-11-04
   * (`BibliotekInklistring`, en ruta med namn, taggar och Spara), och 0.236.0 gav listan en egen mottagare som laddade upp direkt. Samma släpp
   * blev då en post utan taggar direkt och en till med taggarna vid Spara. Mätningen bakom 0.236.0 ("Biblioteket hade inga `onDrop`") läste
   * bara ramverket, inte appen runt det.
   *
   * Regeln är webbläsarens egen: den som tar ett släpp anropar `preventDefault`, och den som ser att det redan är gjort går undan. En app som
   * lyssnar på ett element runt Biblioteket (`addEventListener`) hör släppet före listan, eftersom React tar emot sina händelser först vid
   * roten. Då ritar listan ingen ram och laddar inte upp något. Utan en sådan mottagare är släppet som förut.
   * @param {import("react").DragEvent} e
   */
  const redanTaget = (e) => e.nativeEvent.defaultPrevented;
  /**
   * ⛔ LADDA UPP I DET TOMMA BIBLIOTEKET (0.245.0, cllp/lifehub.app#901, CP 2026-11-19: "När biblioteket är tomt, skulle behöva en större Ladda
   * upp, att man drar släpper är bra, men kanske en tydligare ladda upp."). På telefonen finns inget att dra från, så knappen är där den enda
   * vägen från ett tomt bibliotek. Den öppnar filväljaren, och de valda filerna går samma väg som ett släpp (`laddaUppSlappta`): prövas, laddas
   * upp en i taget, och beskeden står ovanför listan. Knappen ritas bara där ett släpp tas emot (`kanSlappa`) och uppladdningen är kopplad:
   * ett tomläge som lovar en knapp som inte går är sämre än inget.
   */
  const kanLaddaUpp = kanSlappa && typeof onLaddaUpp === "function";
  const uppladdningsFalt = useRef(/** @type {HTMLInputElement | null} */ (null));
  /** @param {import("react").DragEvent} e */
  const drarOver = (e) => {
    if (!kanSlappa || !Array.from(e.dataTransfer?.types ?? []).includes("Files")) return;
    if (redanTaget(e)) {
      if (drarFil) setDrarFil(false);
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!drarFil) setDrarFil(true);
  };

  /**
   * (0.254.0) Får gästen byta namn på och radera posten (`gastAndring`)? Bara en fil eller en anteckning: det är de två som gästens tjänst ändrar (`bytNamnPost`, `taBortPost`), och en länk eller en lista hade fått ett
   * val som servern säger nej till.
   * @param {{ typ?: string } | null | undefined} post
   */
  const gastFar = (post) => Boolean(gastAndring) && (post?.typ === "fil" || post?.typ === "anteckning");

  /**
   * @param {string} id
   */
  function fragaRadera(id) {
    setRaderar(id);
  }

  // ⛔ ETT KAST OCH ETT AVSLAG VISAS AV `OpsBekrafta`, som också spärrar ett andra tryck så länge löftet pågår (cllp/lifehub.app#217) och stänger när det gått.
  function korRadera() {
    if (!raderar) return undefined;
    // ⛔ (0.254.0) GÄSTENS RADERING GÅR TILL GÄSTENS TJÄNST (`gastAndring.onTaBort`), aldrig till `onRadera`: med `jag: null` är den här vägen den enda som kan ha öppnat dialogen.
    // ⛔ APPENS SVAR TOLKAS INTE: `false` ur appens funktion får inte hålla frågan öppen (`OpsBekrafta` läser `false` som "stäng inte").
    if (gastAndring) return Promise.resolve().then(() => utanSvar(gastAndring.onTaBort({ id: raderar })));
    if (typeof onRadera !== "function") throw new Error(listord("raderingEjKopplad", sprak));
    return utanSvar(onRadera(raderar));
  }

  /**
   * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} post
   */
  function borjaNamn(post) {
    setNamnFel("");
    setNamnUtkast(post.rubrik);
    setByter(post);
  }

  function sparaNamn() {
    if (!byter || namnSparar.current) return;
    // ⛔ (0.254.0) GÄSTENS NAMNBYTE BÄR BARA RUBRIKEN (`gastAndring.onBytNamn`): servern byter rubrik och inget annat, så posten skickas inte med. Rubriken prövas som medlemmens (trimmad, inte tom, högst taket).
    if (gastAndring) {
      const rubrik = trimSomRegeln(namnUtkast);
      if (!rubrik) {
        setNamnFel(listord("namnSaknas", sprak));
        return;
      }
      if (rubrik.length > MAX_BIBLIOTEKRUBRIK) {
        setNamnFel(listord("namnForLangt", sprak, { max: String(MAX_BIBLIOTEKRUBRIK) }));
        return;
      }
      setNamnFel("");
      namnSparar.current = true;
      setNamnBusy(true);
      const id = byter.id;
      Promise.resolve()
        .then(() => gastAndring.onBytNamn({ id, rubrik }))
        .then(
          () => {
            namnSparar.current = false;
            setNamnBusy(false);
            setByter(null);
          },
          (/** @type {unknown} */ e) => {
            namnSparar.current = false;
            setNamnBusy(false);
            setNamnFel(e instanceof Error && e.message ? e.message : String(e));
          },
        );
      return;
    }
    const inmatning = byter.typ === "anteckning"
      ? { id: byter.id, typ: byter.typ, rubrik: namnUtkast, text: byter.text ?? "" }
      : byter.typ === "fil"
        ? { id: byter.id, typ: byter.typ, rubrik: namnUtkast, fil: byter.fil }
        : byter.typ === "lista"
          // ⛔ Byt namn på en lista rör inte posterna (0.128.0): de skickas med som de är.
          ? { id: byter.id, typ: byter.typ, rubrik: namnUtkast, poster: Array.isArray(byter.poster) ? [...byter.poster] : [] }
          : { id: byter.id, typ: byter.typ, rubrik: namnUtkast, url: byter.url ?? "" };
    const felNamn = inmatningsfel(inmatning, sprak);
    if (felNamn) {
      setNamnFel(felNamn);
      return;
    }
    setNamnFel("");
    // ⛔ Dialogen stängs först när sparandet gått igenom (0.93.0). Förut stängdes den direkt och ett avvisat löfte
    // försvann: namnet såg ut att vara bytt och var det inte.
    /** @param {unknown} e */
    const visa = (e) => setNamnFel(e instanceof Error && e.message ? e.message : String(e));
    let svar;
    try {
      svar = onSpara(inmatning);
    } catch (e) {
      visa(e);
      return;
    }
    if (svar === false) {
      setNamnFel(listord("namnEjSparat", sprak));
      return;
    }
    if (svar && typeof svar === "object" && typeof svar.then === "function") {
      namnSparar.current = true;
      setNamnBusy(true);
      svar.then(
        (/** @type {void | boolean} */ v) => {
          namnSparar.current = false;
          setNamnBusy(false);
          if (v === false) setNamnFel(listord("namnEjSparat", sprak));
          else setByter(null);
        },
        (/** @type {unknown} */ e) => {
          namnSparar.current = false;
          setNamnBusy(false);
          visa(e);
        },
      );
      return;
    }
    setByter(null);
  }

  /**
   * Menyn för en post: långtryck, högerklick och ⋮.
   *
   * ⛔ MENYN ÄR KORT (0.102.0). CP 2026-10-14, med en skärmbild av en meny med tio rader: "Kanske popup med en kortare meny för
   * artefakten? Vad är detta med hastighet mm och spolning när en låt/ljud inte ens har startat?" Det som togs bort, och var det
   * finns i stället:
   * - Öppna i listan: ett tryck på kortet öppnar redan.
   * - Taggar: taggarna läggs till och tas bort på kortet, som i SessionStudio.
   * - 10 sekunder bakåt, 10 sekunder framåt, Hastighet och Ladda ned för ljud: spelarens egna knappar i detaljen. I menyn styrde
   *   de en spelare som inte spelade, och de stod där för varje ljud oavsett om det startats.
   * - Redigera i listan: står kvar i detaljen, där formuläret öppnas.
   * - Kopiera till Mitt bibliotek för den som skrev posten: ligger i "Flytta eller kopiera", bredvid de andra platserna.
   *
   * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} post
   * @param {boolean} iDetalj
   * @param {(lage: "redigera") => void} [sattRedigera]
   */
  function menyFor(post, iDetalj, sattRedigera) {
    const far = farAndra(post, jag);
    /** @type {import("./OpsAtgardsblad.jsx").Atgard[]} */
    const ut = [];
    if (far && iDetalj && sattRedigera) ut.push({ id: "redigera", etikett: lord("redigera"), onValj: () => sattRedigera("redigera") });
    // (0.254.0) En projektgäst med `gastAndring` får Byt namn och Radera på en fil eller en anteckning, och inget annat i menyn.
    if (far || gastFar(post)) ut.push({ id: "namn", etikett: lord("bytNamn"), onValj: () => borjaNamn(post) });
    // ⛔ LÄGG TILL TAGG UR MENYN (0.165.0): kortet visar taggraden bara när posten har taggar. Utan taggar öppnar raden här fältet på kortet. Samma rätt som taggraden (`farAndra` och `onSpara`).
    if (far && !iDetalj && typeof onSpara === "function" && synligaTaggar(post.taggar).length === 0) ut.push({ id: "tagg", etikett: lord("laggTillTagg"), onValj: () => setTaggarFor(post.id) });
    // ⛔ DELA LÄNK FINNS PÅ ALLA FYRA TYPER (0.133.0, lifehub.app#356, CP 2026-10-18: "Vi skall ju ha en publik länk till varje artefakt"). Förut bara på en färdig fil (0.119.0).
    // Villkoret är oförändrat i övrigt: bara den som får ändra posten (`farAndra`: författaren, en admin eller en ägare, och i Mitt bibliotek bara ägaren), samma som servern kontrollerar,
    // så knappen lovar inget som funktionen sedan nekar. Det som skiljer är vad som går att dela (`arDelbar`): en fil som ännu laddas upp har ingenting att visa.
    if (far && typeof onDelaLank === "function" && arDelbar(post)) {
      ut.push({ id: "dela-lank", etikett: ordet(ORD_DELALANK, "dela", sprak), onValj: () => setDelarLank(post) });
    }
    // ⛔ EN MUSIKLÄNK ÖPPNAS DIREKT VID ETT TRYCK (0.128.0), så detaljen nås härifrån. Utan raden gick det inte att komma åt Byt namn-formuläret, taggarna och Redigera för en sådan länk.
    // ⛔ INTE FÖR ETT HTML-DOKUMENT (0.192.0, #529): ett tryck på kortet öppnar redan förhandstitten. Raden stod här 0.159.0 till 0.191.0, när trycket öppnade helfönstret.
    if (!iDetalj && oppnasDirekt(post)) ut.push({ id: "detaljer", etikett: lord("visaDetaljer"), onValj: () => oppnaMed(post, "las") });
    // ⛔ KOMMENTERA (0.191.0, lifehub.app#663): öppnar posten med fältet i fokus, i listan och i detaljen. Tråden är chattens, och samma rad för en medlem och en gäst.
    if (kanKommenteras(post)) {
      ut.push({
        id: "kommentera",
        etikett: lord("kommentera"),
        onValj: () => {
          if (!iDetalj) oppnaMed(post, "las");
          setKommenteraFor(post.id);
        },
      });
    }
    // ⛔ LÄGG I LISTA (0.128.0, lifehub.app#378): långtrycksmenyn på varje post. Bara en medlem som är aktiv och bara där en lista kan finnas: en händelses och ett ärendes bibliotek har
    // bara filer (reglerna), och utan `onSpara` hade valet inte gått att spara.
    // ⛔ EN LISTA HAR RADEN OCKSÅ, AVSTÄNGD OCH MED SKÄL (0.133.0, CP 2026-10-20: tre typer med tre olika menyer ska bli en). Förut saknades raden på en lista, och en meny där en rad
    // ibland saknas utan förklaring ser olika ut utan att någon vet varför. Nu har alla fyra samma rader i samma ordning, och de två som inte gäller en lista syns som avstängda.
    if (Boolean(jag) && (jag?.status === undefined || jag?.status === "aktiv") && typeof onSpara === "function" && !beskrivObjektbibliotek(post.groupId)) {
      if (post.typ === "lista") ut.push({ id: "lagg-i-lista", etikett: lord("laggILista"), avstangd: true, forklaring: lord("listaILista"), onValj: () => {} });
      else ut.push({ id: "lagg-i-lista", etikett: lord("laggILista"), onValj: () => setLaggPost(post) });
    }
    if (kanKopieraLank(post)) ut.push({ id: "kopiera", etikett: lord("kopieraLank"), onValj: () => kopieraPostensLank(post) });
    // ⛔ LADDA NED EN ANTECKNING (0.209.0, cllp/lifehub.app#706, CP: "Skippa Word just nu, men ha med de andra"): Markdown, PDF och HTML, tre rader i följd eftersom menyn inte har
    // undermenyer. För den som får läsa posten, eftersom läsningen redan ger texten. Inte med `utanNedladdning` (gästens bibliotek när gruppen stängt av nedladdning) och inte för en tom anteckning.
    // ⛔ BARA I DETALJENS MENY, som Redigera: listans meny är kort (0.102.0, CP: "Kanske popup med en kortare meny"), och Ladda ned för en fil och ett ljud bor också i detaljen. Tre rader till på
    // varje anteckning i listan hade gjort den till elva rader, och de fyra typernas listmenyer hade inte längre varit desamma (0.133.0).
    if (iDetalj && post.typ === "anteckning" && trimSomRegeln(post.text ?? "") !== "" && !utanNedladdning) {
      // Sidbyggaren läses in redan när menyn byggs, så att HTML sparas i samma tryck: en nedladdning efter en väntan kan stoppas av webbläsaren (iOS Safari).
      if (!markdownHtmlModul) void laddaMarkdownHtml().catch(() => {});
      ut.push({ id: "ladda-md", etikett: aord("laddaMd"), onValj: () => laddaNedAnteckning(post, "md") });
      ut.push({ id: "ladda-pdf", etikett: aord("laddaPdf"), onValj: () => setPdfFor(post) });
      ut.push({ id: "ladda-html", etikett: aord("laddaHtml"), onValj: () => laddaNedAnteckning(post, "html") });
    }
    // ⛔ MITT BIBLIOTEK OCH GRUPPEN (0.101.0, lifehub.app#226). Beslutet: "Flytta till Mitt bibliotek / Dela med gruppen" i samma
    // meny som Byt namn. Att flytta ut ur gruppen får bara författaren: en admin som flyttade någon annans post till sitt eget
    // bibliotek hade tagit den från gruppen. Att kopiera dit får den som läser, eftersom läsningen redan ger innehållet.
    //
    // ⛔ SAMMA GRÄNS FÖR EN ANNAN GRUPP (granskningen av PR 365): en flytt tar posten ur gruppen och gör den som flyttar till
    // författare, så bara författaren flyttar. En admin kopierar. Och medan en flytt av posten pågår visas inga flyttval för den:
    // ett andra tryck hade gjort två kopior och sedan sagt att posten låg på båda ställena, vilket inte hade varit sant.
    const mitt = grupper.find((g) => arMittBibliotek(g.id) && g.id !== post.groupId);
    const andra = grupper.filter((g) => !arMittBibliotek(g.id) && g.id !== post.groupId);
    const ensam = arMittBibliotek(post.groupId);
    const aktiv = Boolean(jag) && (jag?.status === undefined || jag?.status === "aktiv");
    const egen = aktiv && post.skapadAv?.uid === jag?.uid;
    // ⛔ EN LISTA FLYTTAS ELLER KOPIERAS INTE TILL EN ANNAN PLATS (0.128.0): den pekar på poster på den här platsen. `flyttaBibliotekspost` kastar för den.
    // 0.133.0: raden syns avstängd, med skälet, när det finns en annan plats att flytta till. Utan en annan plats har ingen post något flyttval, och då är det inget att förklara.
    if (aktiv && post.typ === "lista" && (mitt || andra.length > 0)) {
      ut.push({ id: "dela", etikett: lord("flyttaEllerKopiera"), avstangd: true, forklaring: lord("listaFlytt"), onValj: () => {} });
    }
    if (aktiv && post.typ !== "lista" && !flyttar.includes(post.id)) {
      // ⛔ `egen || far` STÅR KVAR SOM FÖRSVAR I DJUPET (granskningen av PR 366, KAN 10). I dag läser bara ägaren Mitt bibliotek, men
      // menyn ska inte lita på att reglerna alltid säger det.
      if (ensam && (egen || far)) {
        if (andra.length === 1) ut.push({ id: "dela-grupp", etikett: listord("delaMed", sprak, { namn: andra[0].namn }), onValj: () => delaDirekt(post, andra[0], "flytta") });
        else if (andra.length > 1) ut.push({ id: "dela", etikett: lord("delaMedGrupp"), onValj: () => setDelar(post) });
      } else if (!ensam) {
        if (mitt) {
          ut.push(egen
            ? { id: "till-mitt", etikett: lord("flyttaTillMitt"), onValj: () => delaDirekt(post, mitt, "flytta") }
            : { id: "kopia-mitt", etikett: lord("kopieraTillMitt"), onValj: () => delaDirekt(post, mitt, "kopiera") });
        }
        // Fler platser i en ruta: författaren flyttar eller kopierar till Mitt bibliotek och de andra grupperna, en admin kopierar
        // till de andra grupperna.
        //
        // ⛔ KOPIERA TILL GRUPPENS EGNA PLATSER FÅR VARJE MEDLEM (0.155.0, cllp/ops-framework#469). En kopia är en NY post som den som kopierar skriver på målet, och läsningen av källan gav redan innehållet: samma
        // grupp, samma synlighet, ingenting nytt blir synligt för någon. Det är därför bara platser i SAMMA grupp (`gruppForPlats`) som en vanlig medlem får kopiera till; en annan grupp kräver förvaltare som förut.
        //
        // ⛔ EN ADMIN ELLER ÄGARE FLYTTAR INOM GRUPPEN (0.259.0, cllp/lifehub.app#952). CP 2026-11-24: "Vi behöver en funktion i biblioteket där vi kan flytta en artefakt till ett projekt eller mellan projekt, eller ut till hela
        // gruppen från projekt", och ja på att gruppens förvaltare får flytta någon annans post inom gruppen. En flytt mellan gruppen och dess platser gör inget synligt för någon ny i gruppen. Till en annan grupp och till Mitt
        // bibliotek är det fortfarande bara författaren som flyttar (`farFlyttaTill`). Raden heter "Flytta eller kopiera" så snart någon plats i rutan går att flytta till: "Kopiera till en annan grupp" stod förut också när rutan
        // listade gruppens projekt, och då var ordet fel.
        const platserIRutan = egen ? (mitt ? 1 : 0) + andra.length : far ? andra.length : andra.filter((g) => iSammaGrupp(post, g.id)).length;
        if (platserIRutan > 0) {
          const flyttbar = egen || andra.some((g) => farFlyttaTill(post, jag, g.id));
          ut.push({ id: "dela", etikett: lord(flyttbar ? "flyttaEllerKopiera" : far ? "kopieraTillGrupp" : "kopieraTillPlats"), onValj: () => setDelar(post) });
        }
      }
    }
    // ⛔ NÅLA FAST I MENYN (0.187.0, cllp/lifehub.app#653): samma ställe och samma rätt som Arkivera (`farAndra`, och `onSpara` som skriver taggen). Nålen gäller alla på platsen, så den som inte får ändra posten får inte heller nåla den.
    if (far && typeof onSpara === "function") {
      const nalad = arNalad(post);
      ut.push({ id: nalad ? "ta-bort-nalen" : "nala", etikett: nalad ? mord("taBortNalen") : mord("nalaFast"), onValj: () => { vaxlaNal(post); } });
    }
    // ⛔ ARKIVERA I MENYN OCKSÅ (0.163.0, lifehub.app#283): ett svep upptäcks inte, ett menyval gör det. Statusraden säger var posten finns, och att ta bort taggen tar fram den.
    if (far && typeof onSpara === "function") {
      const arkiverad = arArkiverad(post);
      ut.push({
        id: arkiverad ? "tafram" : "arkivera",
        etikett: lord(arkiverad ? "taFramUrArkivet" : "arkivera"),
        onValj: () => {
          Promise.resolve()
            .then(() => onSpara({ id: post.id, taggar: arkiverad ? (post.taggar ?? []).filter((t) => t !== ARKIVTAGG) : [...(post.taggar ?? []), ARKIVTAGG] }))
            .then(
              () => setStatus(arkiverad ? listord("framtagen", sprak) : arkivtips(sprak)),
              (e) => setStatus(e instanceof Error && e.message ? e.message : String(e)),
            );
        },
      });
    }
    if (far || gastFar(post)) ut.push({ id: "radera", etikett: lord("radera"), fara: true, onValj: () => fragaRadera(post.id) });
    return ut;
  }

  /**
   * Sparar en anteckning som .md eller .html på enheten (0.209.0, #706). Filnamnet är rubriken (`anteckningFilnamn`). En .md är texten som den är, och en .html är en fristående sida
   * (`markdownSomHtml`), sparad som `application/octet-stream` så att den aldrig ritas i appens origin (`sparaText`). Ett fel står i statusraden, aldrig tyst.
   *
   * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} post
   * @param {"md" | "html"} som
   */
  function laddaNedAnteckning(post, som) {
    const text = post.text ?? "";
    /** @param {typeof import("../lib/markdownhtml.js")} m */
    const sparaHtml = (m) => sparaText({ text: m.markdownSomHtml(text, { titel: post.rubrik, sprak }), typ: "application/octet-stream", namn: anteckningFilnamn(post.rubrik, "html") });
    try {
      if (som === "md") sparaText({ text, typ: "text/markdown;charset=utf-8", namn: anteckningFilnamn(post.rubrik, "md") });
      // Sidbyggaren är normalt redan inläst (menyn läste in den). Annars väntar sparandet på den, och ett fel står i statusraden som alla andra.
      else if (markdownHtmlModul) sparaHtml(markdownHtmlModul);
      else void laddaMarkdownHtml().then(sparaHtml).catch(() => setStatus(aord("laddaFel")));
    } catch {
      setStatus(aord("laddaFel"));
    }
  }

  /**
   * Flytta eller kopiera direkt ur menyn, utan väljare: målet är redan ett (Mitt bibliotek, eller den enda gruppen).
   *
   * ⛔ SVARET SYNS. Medan det pågår står det i statusraden, och ett fel står kvar där med skälet. En flytt som tyst inte blev
   * av hade lämnat personen att tro att posten låg i sitt eget bibliotek.
   *
   * @param {{ id: string }} post
   * @param {{ id: string, namn: string }} mal
   * @param {"flytta" | "kopiera"} satt
   */
  function delaDirekt(post, mal, satt) {
    if (typeof onDela !== "function") {
      setStatus(listord("flyttEjKopplad", sprak));
      return;
    }
    if (flyttar.includes(post.id)) return;
    setFlyttar((f) => [...f, post.id]);
    const klar = () => setFlyttar((f) => f.filter((id) => id !== post.id));
    setStatus(listord(satt === "flytta" ? "flyttarTill" : "kopierarTill", sprak, { namn: mal.namn }));
    Promise.resolve()
      .then(() => onDela({ id: post.id, groupId: mal.id, satt }))
      .then(
        () => {
          klar();
          setStatus(listord(satt === "flytta" ? "flyttadTill" : "kopieradTill", sprak, { namn: mal.namn }));
        },
        (e) => {
          klar();
          setStatus(e instanceof Error && e.message ? e.message : String(e));
        },
      );
  }

  /**
   * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} post
   */
  function svepFor(post) {
    if (!farAndra(post, jag)) return [];
    const namnet = arLjudpost(post) ? ljudRubrik(post, sprak) : post.rubrik;
    const arkiverad = arArkiverad(post);
    // ⛔ ARKIVERA ÄR EN TAGG (0.163.0, lifehub.app#283): samma svep och samma Ångra som Radera, inget eget läge. Taggen döljer posten tills arkivtaggen väljs i filtret.
    const arkiv = typeof onSpara === "function" ? [{
      id: arkiverad ? "tafram" : "arkivera",
      etikett: lord(arkiverad ? "taFram" : "arkivera"),
      angraMeddelande: listord(arkiverad ? "tasFram" : "arkiveras", sprak, { namn: namnet }),
      onValj: () => onSpara({ id: post.id, taggar: arkiverad ? (post.taggar ?? []).filter((t) => t !== ARKIVTAGG) : [...(post.taggar ?? []), ARKIVTAGG] }),
    }] : [];
    return [...arkiv, {
      id: "radera",
      etikett: lord("radera"),
      fara: true,
      angraMeddelande: listord("tasBort", sprak, { namn: namnet }),
      onValj: () => {
        if (typeof onRadera !== "function") throw new Error(listord("raderingEjKopplad", sprak));
        return onRadera(post.id);
      },
    }];
  }

  // ⛔ GRUPPENS TAGGAR RÄKNAS UR POSTERNA (regel 2). Ett val på en tagg som inte längre finns (sista posten raderad eller omtaggad)
  // faller bort, annars hade listan stått tom med ett filter ingen kan se eller ta bort.
  // Efter en kvitterad flytt kan den gamla källraden finnas kvar ett ögonblick. Rader, taggar och antal måste använda samma urval (#1090).
  const posterHar = flyttadeBort.length > 0 ? poster.filter((p) => !flyttadeBort.some((f) => f.id === p.id && f.fran === p.groupId)) : poster;
  const egnaTaggar = allaTaggar(posterHar).filter((g) => g.tagg !== NALTAGG);
  const extraGruppTaggar = Array.isArray(gruppTaggar)
    ? normaliseraTaggar(gruppTaggar)
        .filter((t) => t !== NALTAGG && !egnaTaggar.some((g) => g.tagg === t))
        .sort((a, b) => a.localeCompare(b, "sv"))
        .map((tagg) => ({ tagg, antal: 0 }))
    : [];
  const gruppensTaggar = [...egnaTaggar, ...extraGruppTaggar];
  const valda = valdaTaggar.filter((t) => gruppensTaggar.some((g) => g.tagg === t));
  // ⛔ FLIKEN STJÄRNMÄRKTA (0.187.0) står efter Allt och finns bara med `stjarnor`. Det är en flik och inte en knapp vid sidan av: flikraden är redan där man väljer vad listan visar, och den visar en tom flik inte alls
  // (nedan), så den som ännu inte stjärnmärkt något ser den inte. Följden är att den inte kombineras med en typflik (stjärnmärkta länkar): den kombineras med sök och taggar, som alla flikar.
  const flikarPaSprak = FLIKAR.map((f) => ({ ...f, namn: lord(f.namn) }));
  const flikLista = stjarnMangd
    ? [flikarPaSprak[0], { id: /** @type {Flik} */ ("stjarna"), namn: mord("stjarnmarkta"), ikon: <IKON_FOR.stjarna size={16} aria-hidden="true" /> }, ...flikarPaSprak.slice(1)]
    : flikarPaSprak;
  /** @param {Flik} f */
  const flikVal = (f) => (f === "stjarna" ? { flik: "alla", stjarnmarkta: /** @type {Set<string>} */ (stjarnMangd) } : { flik: f });
  const antal = /** @type {Record<Flik, number>} */ (Object.fromEntries(flikLista.map((f) => [f.id, filtreraBibliotek(posterHar, flikVal(f.id)).length])));
  // ⛔ EN TOM FLIK VISAS INTE, UTOM ALLT OCH LJUD (0.102.0, som SessionStudios `useMyLibraryTabs`). En flik som tömts medan den var
  // vald faller tillbaka till Allt, härlett här och inte i ett eget tillstånd: en flik som inte syns kan inte heller vara vald.
  const synligaFlikar = flikLista.filter((f) => ("alltid" in f && f.alltid) || antal[f.id] > 0);
  const aktivFlik = synligaFlikar.some((f) => f.id === flik) ? flik : "alla";
  const synliga = filtreraBibliotek(posterHar, { ...flikVal(aktivFlik), sok, taggar: valda });
  // ⛔ GRUPPENS ANDRA PLATSER (0.305.0, cllp/lifehub.app#952 skiva 2): bara med text i fältet, i det fristående biblioteket och utan vald tagg. Taggarna är den här platsens: en tagg
  // på en annan plats är inte samma urval, och ett filter som bara gäller halva sidan hade sett ut som att det gällde allt.
  const andraLage = useSokAndraPlatser(sokAndraPlatser, !inbaddad && valda.length === 0 ? sok.trim() : "", plats ?? "");
  const andraTraffar = andraLage?.lage === "klar" ? andraLage.traffar.filter((t) => traffIFlik(t, aktivFlik, stjarnMangd)) : [];
  const platserIVaxlaren = [...platser, ...nyligen.filter((n) => !platser.some((p) => p.id === n.id))];
  const bytPlats = (/** @type {string} */ v) => {
    setValdaTaggar([]);
    setStatus("");
    setAngraFlytt(null);
    setImportBesked("");
    if (typeof onPlats === "function") onPlats(v);
  };
  // Långtrycket på en plats i väljaren och panelen (lifehub.app#1340): samma poster som ⋮.
  const platsAtgarder = usePlatsAtgarder({
    egna: egnaPlatser,
    jag,
    sprak,
    onNavigate,
    onArkiverad: (p) => {
      // Den arkiverade platsen ligger inte kvar i växlaren: står man i den går man till den första som finns.
      if (p.plats !== plats) return;
      const annan = platserIVaxlaren.find((x) => x.id !== plats);
      if (annan) bytPlats(annan.id);
    },
  });
  const installningar = Boolean(ram && modul && arInstallningslage(/** @type {string} */ (activeHref)));
  if (installningar && modul) {
    // ⛔ PLATSERNA UNDER KUGGHJULET (0.155.0): avsnittet Platser står först i "Egna inställningar", före appens egen slot. Utan `egnaPlatser` är `ram` som förut.
    const ramMedPlatser = ram && egnaPlatser ? { ...ram, egna: <><PlatsInstallningar egna={egnaPlatser} jag={jag} sprak={sprak} />{ram.egna}</> } : ram;
    return (
      <OpsModulRam modul={modul} activeHref={/** @type {string} */ (activeHref)} hubHref={/** @type {string} */ (hubHref)} hubEtikett={hubEtikett} onNavigate={onNavigate} sprak={sprak} ram={ramMedPlatser}>
        {null}
      </OpsModulRam>
    );
  }
  const visaKnapp = Boolean(ram && ram.farAndra);
  const kanSkapaPlats = Boolean(egnaPlatser && typeof egnaPlatser.onNy === "function" && jag && (jag.status === undefined || jag.status === "aktiv"));
  /** Raden Ny plats och dess formulär, för väljaren och för panelen (0.266.0). */
  const nyPlats = kanSkapaPlats && egnaPlatser
    ? {
        befintliga: egnaPlatser.platser.map((p) => ({ id: p.id, namn: p.namn })),
        onNy: /** @type {NonNullable<typeof egnaPlatser.onNy>} */ (egnaPlatser.onNy),
        onKlar: (/** @type {any} */ svar) => {
          if (svar && typeof svar === "object" && typeof svar.plats === "string") {
            setNyligen((n) => [...n, { id: svar.plats, namn: typeof svar.namn === "string" ? svar.namn : svar.plats }]);
            bytPlats(svar.plats);
          }
        },
      }
    : null;
  // ⛔ MED `egnaPlatser.onNy` FINNS VÄXLAREN ÄVEN MED EN ENDA PLATS (0.155.0): annars hade en grupp utan Mitt bibliotek aldrig kunnat skapa sin första. Utan `egnaPlatser` är villkoret som förut.
  const platsValjare =
    (platserIVaxlaren.length >= 2 || (kanSkapaPlats && platserIVaxlaren.length >= 1)) && plats ? (
      <PlatsValjare
        platser={platserIVaxlaren}
        plats={plats}
        onPlats={bytPlats}
        ny={nyPlats}
        platsPoster={platsAtgarder.poster}
      />
    ) : null;
  // ⛔ PANELEN FINNS BARA FRÅN `lg` (1024 px, `storSkarm`): under den är väljaren som förut, och knappen ritas inte.
  const harPlatspanel = Boolean(platsValjare) && !inbaddad && storSkarm;
  const panelSyns = harPlatspanel && panelOppen && !detalj;
  const vaxlaPanel = () => {
    setPanelOppen((o) => {
      sparaPlatspanel(!o);
      return !o;
    });
  };
  // ⛔ MED FINGER OCKSÅ (som tavlan): greppet drar, resten av raden trycks och sveps som förut.
  const kanDra = panelSyns && typeof onDela === "function";
  /** Ägaren på raden: "jag" för ens egen, annars namnet (`skaparensNamn`), tomt när det saknas. Bara på gruppens platser: i Mitt bibliotek är allt ens eget. */
  const agareFor = (/** @type {{ skapadAv?: unknown }} */ post) => {
    const uid = /** @type {any} */ (post.skapadAv)?.uid;
    if (jag && typeof uid === "string" && uid === jag.uid) return lord("agareJag");
    return skaparensNamn(post.skapadAv, sprak);
  };
  /** Varför posten inte får släppas på platsen, eller `null` när den får det. `"samma"` är platsen den redan ligger på. */
  const slappSkal = (/** @type {{ id: string, groupId: string, typ: string }} */ post, /** @type {string} */ malId) => {
    if (malId === post.groupId) return "samma";
    if (post.typ === "lista") return lord("listaFlytt");
    if (!iSammaGrupp(post, malId)) return lord("dragBaraGruppen");
    if (!farFlyttaTill(/** @type {any} */ (post), jag, malId)) return lord("dragFarInte");
    return null;
  };
  const platsNamn = (/** @type {string} */ id) => platserIVaxlaren.find((p) => p.id === id)?.namn ?? id;
  function slappPa(/** @type {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} */ post, /** @type {{ id: string, namn: string }} */ mal) {
    if (typeof onDela !== "function" || slappSkal(post, mal.id) !== null || flyttar.includes(post.id)) return;
    setFlyttar((f) => [...f, post.id]);
    setAngraFlytt(null);
    setStatus(listord("flyttarTill", sprak, { namn: mal.namn }));
    const klar = Promise.resolve().then(() => onDela({ id: post.id, groupId: mal.id, satt: "flytta" }));
    void klar.then(
      () => {
        setFlyttadeBort((d) => [...d.filter((f) => f.id !== post.id), { id: post.id, fran: post.groupId }]);
        setStatus("");
        setAngraFlytt({ id: post.id, fran: post.groupId, franNamn: platsNamn(post.groupId), text: listord("flyttadTill", sprak, { namn: mal.namn }), klar });
      },
      (e) => setStatus(e instanceof Error && e.message ? e.message : String(e)),
    ).finally(() => setFlyttar((f) => f.filter((id) => id !== post.id)));
  }

  function angra() {
    const a = angraFlytt;
    if (!a || typeof onDela !== "function") return undefined;
    setStatus(listord("flyttarTill", sprak, { namn: a.franNamn }));
    // Knappen väntar på svaret (OpsButton med ett löfte): flytten dit först, sedan tillbaka.
    return a.klar
      .then(() => onDela({ id: a.id, groupId: a.fran, satt: "flytta" }))
      .then(
        () => {
          setAngraFlytt(null);
          setFlyttadeBort((d) => d.filter((f) => f.id !== a.id));
          setStatus(listord("flyttadTill", sprak, { namn: a.franNamn }));
        },
        (e) => {
          setAngraFlytt(null);
          setStatus(e instanceof Error && e.message ? e.message : String(e));
        },
      );
  }
  const platsKnapp = harPlatspanel ? (
    <button
      type="button"
      data-bibliotek-platspanel-knapp=""
      aria-pressed={panelOppen}
      aria-label={lord(panelOppen ? "doljPlatser" : "visaPlatser")}
      title={lord(panelOppen ? "doljPlatser" : "visaPlatser")}
      onClick={vaxlaPanel}
      className={cx("inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent", panelOppen && "bg-raised text-ink")}
    >
      <PanelIkon size={20} />
    </button>
  ) : null;
  // Menyn för en egen plats som visas just nu (Byt namn, Arkivera). Ritas bara för den som får ändra den.
  const aktuellEgenPlats = egnaPlatser && plats && arPlatsBibliotek(plats) ? egnaPlatser.platser.find((p) => p.plats === plats) ?? null : null;
  const platsMeny = egnaPlatser && aktuellEgenPlats ? (
    <PlatsMeny
      plats={aktuellEgenPlats}
      jag={jag}
      egna={egnaPlatser}
      sprak={sprak}
      onNavigate={onNavigate}
      onArkiverad={() => {
        // Den arkiverade platsen ligger inte kvar i växlaren: gå till den första som finns (gruppens egen står först).
        const annan = platserIVaxlaren.find((p) => p.id !== plats);
        if (annan) bytPlats(annan.id);
      }}
    />
  ) : null;
  // ⛔ HUVUDET ÄR MEDDELANDENS (0.102.0, CP 2026-10-14: "Kolla header panelen på chatt. Den är mycket tunnare och bättre än
  // bibliotek. Gör dessa enhetliga"): ikonen, "Bibliotek", platsen som piller och kugghjulet på en rad. Raden "N objekt" är
  // borta: antalet står redan i fliken Allt, och två ställen för samma tal är två ställen som kan säga olika (regel 2).
  const atgard =
    platsValjare || visaKnapp ? (
      <>
        {platsValjare && !panelSyns ? platsValjare : null}
        {platsMeny}
        {platsKnapp}
        {visaKnapp ? <ModulLageKnapp ram={ram} activeHref={/** @type {string} */ (activeHref)} onNavigate={onNavigate} sprak={sprak} installningar={false} /> : null}
      </>
    ) : null;
  const listTillbaka = inbaddad || utanHubb
    ? undefined
    : {
        ...modulTillbaka({ namn: lord("rubrikBibliotek"), hubHref: /** @type {string} */ (hubHref), hubEtikett, onNavigate, sprak, modulId, ikon: <IKON_FOR.bibliotek size={18} /> }),
        ...(atgard ? { atgard } : {}),
      };

  // ⛔ ETT BIBLIOTEK UTAN NÅGOT ALLS HAR INGET ATT SÖKA, FILTRERA ELLER BLÄDDRA I (cllp/lifehub.app#1866): då står bara den tomma rutan, med Ny som knapp. En sökning eller ett filter utan
  // träffar är inte tomt, och en hämtning, ett fel eller en trasig post är det inte heller. Då står huvudet kvar.
  const heltTomt = !inbaddad && Boolean(jag) && !fel && !laddar && posterHar.length === 0 && trasiga.length === 0 && !sok && valda.length === 0;
  const spelaInRost = () => {
    try {
      setRostFel("");
      oppnaRost(oppnaInspelning, modulId);
    } catch (e) {
      setRostFel(e instanceof Error ? e.message : String(e));
    }
  };

  // ⛔ DETALJEN HAR SIN EGEN TILLBAKA, TILL LISTAN. Två "Tillbaka" på samma sida, en till hubben och en till listan, hade
  // lämnat läsaren att gissa vilken som är vilken. Knappen är `TillbakaKnapp`, inte en egen spökknapp.
  // Inställningsläget vinner över detaljen: länken från arket öppnar inställningarna, inte posten.
  const Rot = inbaddad ? InbaddadRot : OpsView;
  return (
    <NedladdningKontext.Provider value={!utanNedladdning}>
    <VisareKontext.Provider value={visare}>
    <Rot tillbaka={detalj ? undefined : listTillbaka}>
      <div data-bibliotek-ram="" className="flex min-w-0 w-full items-start gap-6">
      <div data-bibliotek="" className="flex min-w-0 w-full flex-1 flex-col gap-4">
        {detalj ? (
          <Detalj key={`${skaparTyp ?? ""}:${vald?.id ?? ""}:${startLage}`} post={vald ? medFyll(poster.find((p) => p.id === vald.id) ?? vald) : null} skapar={skaparTyp} startLage={startLage} onStang={stangDetalj} onSpara={onSpara} aktuellPost={aktuellPost} onLaddaUpp={onLaddaUpp} handelseImport={handelseImport} sparaBilagor={sparaBilagor} filUrl={filUrl} hamtaFil={hamtaFil} htmlVersioner={htmlVersioner} hamtaHtmlVersion={hamtaHtmlVersion} aterstallHtml={aterstallHtml} nyHtmlVersion={nyHtmlVersion} oppnaHtml={oppnaHtml} oppnaPdf={oppnaPdf} sparaRitningskontroll={sparaRitningskontroll} adressFor={adressFor} taggrad={vald && !skaparTyp ? (() => {
            // ⛔ TAGGARNA RITAS OCKSÅ I DETALJEN (0.153.0, ops-framework#460 punkt 3, lifehub.app QA-fynd 5): förut bara på listkortet, så den som öppnade en post såg inte vilka taggar den hade. Samma rad, samma rätt att ändra
            // (`farAndra`) och samma förslag som på kortet, men utan filter: listan är inte synlig medan en post är öppen, och ett tryck på en tagg skulle ställa in ett filter ingen ser.
            const rad = poster.find((p) => p.id === vald.id) ?? vald;
            return (
              <OpsTaggRad
                taggar={synligaTaggar(rad.taggar)}
                kanAndra={farAndra(rad, jag)}
                forslag={gruppensTaggar.map((g) => g.tagg)}
                onAndra={typeof onSpara === "function" ? (ny) => onSpara({ id: rad.id, taggar: medNal(rad, ny) }) : undefined}
              />
            );
          })() : null} markering={vald ? (() => {
            const rad = poster.find((p) => p.id === vald.id) ?? vald;
            return <Markering nalad={arNalad(rad)} nalOrd={mord("nalad")} stjarna={stjarnFor(rad)} />;
          })() : null} onLjus={setLjus} onSkrivUt={onSkrivUt} onSkrivUtIgen={onSkrivUtIgen} onTaBortUtskrift={onTaBortUtskrift} onAnteckningAvUtskrift={onAnteckningAvUtskrift} menyFor={menyFor} onMeta={togMeta} tillbakaEtikett={lord(inbaddad ? "filer" : "tillbaka")} poster={poster} jag={jag} onLankInfo={onLankInfo} githubLasare={githubLasare} onLaggBildIAnteckning={onLaggBildIAnteckning} bildIAnteckningAdress={bildIAnteckningAdress} bildIAnteckningFel={bildIAnteckningFel} onOppnaPost={(p) => {
            setFranLista(vald && vald.typ === "lista" ? { lista: vald.id, post: p.id } : null);
            oppnaMed(p, "las");
          }} kommentarer={vald && !skaparTyp && kanKommenteras(vald) ? kommentarer : null} fokusKommentar={Boolean(vald) && kommenteraFor === vald?.id} onBesked={setImportBesked} />
        ) : (
          <div data-bibliotek-huvud="" className="flex min-w-0 flex-col gap-3">
            {/* ⛔ SESSIONSTUDIOS HUVUD, SOM I APPEN (0.102.0, CP 2026-10-14 med skärmbilder från SessionStudios app: "Listningen
                och taggar i föregående bild."): sök, "+ Ny" och Taggar på en rad, och flikarna som en rad man rullar i sidled.
                Platsen som piller står i vyns huvud, bredvid kugghjulet. */}
            {inbaddad || heltTomt ? null : <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 flex-1">
                <OpsInput value={sok} onChange={setSok} type="search" ariaLabel={lord("sokEtikett")} placeholder={lord("sokPlats")} yta="fylld" />
              </div>
              {jag ? (
                <NyKnapp
                  flik={aktivFlik === "stjarna" ? "alla" : aktivFlik}
                  onSkapa={onSkapa}
                  erbjudRost={erbjudRost}
                  onLaddaUppLjud={laddaUppLjud}
                  onRost={spelaInRost}
                  rader={nyRader}
                />
              ) : null}
              <OpsTaggFilter taggar={gruppensTaggar} valda={valda} onValda={setValdaTaggar} />
            </div>}
            {/* ⛔ APPENS EGEN RAD (0.187.0, cllp/ops-framework#517): under sök, "+ Ny" och Taggar, aldrig i samma rad. På en telefon krymper sökrutan till ett par bokstäver när en knapp till delar raden. */}
            {huvudRad ? <div data-bibliotek-huvudrad="" className="flex min-w-0 flex-wrap items-center gap-2">{huvudRad}</div> : null}
            <Tabs.Root
              value={aktivFlik}
              onValueChange={(v) => setFlik(/** @type {Flik} */ (v))}
              onDragEnter={drarOver}
              onDragOver={drarOver}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(/** @type {Node | null} */ (e.relatedTarget))) setDrarFil(false);
              }}
              onDrop={(e) => {
                if (!kanSlappa || !Array.from(e.dataTransfer?.types ?? []).includes("Files")) return;
                setDrarFil(false);
                if (redanTaget(e)) return;
                e.preventDefault();
                void laddaUppSlappta(Array.from(e.dataTransfer.files ?? []));
              }}
              data-bibliotek-slapp={drarFil ? "drar" : undefined}
              className={cx("flex min-w-0 flex-col gap-3", drarFil && "rounded-md outline-2 outline-offset-4 outline-dashed outline-accent")}
            >
            {inbaddad || heltTomt ? null : <Flikar flikar={synligaFlikar} antal={antal} />}
            {rostFel ? <p role="alert">{rostFel}</p> : null}
            {drarFil ? <p data-bibliotek-slapp-har="" className="m-0 text-etikett text-accent">{lord("slappHar")}</p> : null}
            {slappLage?.pagar ? <div data-bibliotek-slapp-laddar=""><OpsVantar storlek="sm" text={slappLage.text} /></div> : null}
            {slappLage && !slappLage.pagar && slappLage.text ? <p role="status" data-bibliotek-slapp-klar="" className="m-0 text-etikett text-ink-muted">{slappLage.text}</p> : null}
            {slappLage && slappLage.fel.length > 0 ? (
              <ul role="alert" data-bibliotek-slapp-fel="" className="m-0 flex list-none flex-col gap-1 p-0 text-etikett text-warning">
                {slappLage.fel.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            ) : null}
            {laddarLjud ? <div data-bibliotek-laddar-ljud=""><OpsVantar storlek="sm" text={lord("laddarUppLjudfilen")} /></div> : null}
            {trasiga.length > 0 ? (
              <div role="status" data-bibliotek-trasiga={trasiga.length} className="text-meta text-ink-muted">
                <p>{trasiga.length === 1 ? lord("trasigEn") : listord("trasigaFler", sprak, { antal: trasiga.length })}</p>
                <ul>
                  {trasiga.map((t) => (
                    <li key={t.id} className="flex flex-col gap-2">
                      <span>{t.id}: {t.fel}</span>
                      {farAndra({ groupId: t.groupId, skapadAv: t.skapadAv }, jag) ? (
                        <OpsButton variant="secondary" size="sm" ariaLabel={listord("raderaNamn", sprak, { namn: t.id })} onClick={() => fragaRadera(t.id)}>{lord("radera")}</OpsButton>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {kanLaddaUpp ? (
              <input
                ref={uppladdningsFalt}
                type="file"
                multiple
                aria-label={lord("laddaUpp")}
                data-bibliotek-ladda-upp=""
                className="hidden"
                onChange={(e) => {
                  const valda = Array.from(e.target.files ?? []);
                  // Värdet nollas så att samma fil går att välja igen efter ett fel.
                  e.target.value = "";
                  void laddaUppSlappta(valda);
                }}
              />
            ) : null}
            <Tabs.Content value={aktivFlik} data-bibliotek-panel="" aria-label={flikLista.find((f) => f.id === aktivFlik)?.namn ?? lord("flik_alla")} className="flex min-w-0 flex-col gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              {fel ? (
                <p role="alert" data-bibliotek-fel="">{fel}</p>
              ) : laddar ? (
                <OpsEmpty busy title={lord(inbaddad ? "hamtarFilerna" : "hamtarBiblioteket")} />
              ) : synliga.length === 0 && andraTraffar.length > 0 ? (
                // ⛔ BARA DE ANDRA PLATSERNA HAR TRÄFFAR (0.305.0, #952): "Inga träffar." ovanför träffarna hade sagt emot dem. Raden säger var det inte finns något.
                <p role="status" data-bibliotek-inget-har="" className="m-0 text-etikett text-ink-secondary wrap-anywhere">{listord("ingetHarMatchar", sprak, { sok })}</p>
              ) : synliga.length === 0 ? (
                <OpsEmpty
                  icon={inbaddad || sok || valda.length > 0 ? null : <IKON_FOR.bibliotek size={28} />}
                  title={lord(inbaddad ? "ingaFiler" : sok || valda.length > 0 ? "ingaTraffar" : posterHar.length === 0 ? "biblioteketTomt" : "ingetHar")}
                  description={inbaddad ? (tomText ?? lord("tomFilerForval")) : sok ? (valda.length > 0 ? listord("ingetMatcharMed", sprak, { sok, taggar: valda.join(lord("och")) }) : listord("ingetMatchar", sprak, { sok })) : valda.length > 0 ? listord("ingetHarTaggar", sprak, { taggar: valda.join(lord("och")) }) : lord("laggTillNagot")}
                  action={heltTomt ? (
                    // ⛔ LADDA UPP FÖRST I MENYN (#901): på telefonen är den enda vägen att välja flera filer på en gång när inget går att dra hit.
                    <NyKnapp flik="alla" onSkapa={onSkapa} erbjudRost={erbjudRost} onLaddaUppLjud={laddaUppLjud} onRost={spelaInRost} rader={nyRader} iTomRuta onLaddaUpp={kanLaddaUpp ? () => uppladdningsFalt.current?.click() : undefined} />
                  ) : kanLaddaUpp && posterHar.length === 0 && !sok && valda.length === 0 ? (
                    <OpsButton variant="primary" onClick={() => uppladdningsFalt.current?.click()}>
                      <IKON_FOR.laddaUpp size={16} aria-hidden="true" />
                      <span>{lord("laddaUpp")}</span>
                    </OpsButton>
                  ) : undefined}
                />
              ) : (
                <ul aria-label={lord("listaEtikett")} data-bibliotek-lista="" className="m-0 flex list-none flex-col gap-3 p-0">
                  {synliga.map((rad) => {
                    const post = medFyll(rad);
                    const kanAndra = farAndra(rad, jag);
                    const radTaggar = synligaTaggar(rad.taggar);
                    return (
                      <BibliotekKort
                        key={post.id}
                        post={post}
                        upptagen={flyttar.includes(post.id)}
                        nalad={arNalad(rad)}
                        nalOrd={mord("nalad")}
                        stjarna={stjarnFor(rad)}
                        lage={adressFor(post)}
                        meny={menyFor(rad, false)}
                        svep={svepFor(rad)}
                        delad={delningar.some((d) => d.postId === rad.id)}
                        github={typeof githubLasare === "function" && rad.typ === "lank" && githubDokument(rad.url) !== null}
                        vy={htmlVyAdress(oppnaHtml, rad, harRitare(visare, rad)) || pdfVyAdress(oppnaPdf, rad)}
                        onOppna={() => oppnaMed(rad, "las")}
                        onMeta={togMeta}
                        onSpelaPaBegaran={spelaPaBegaran}
                        agare={plats && !arMittBibliotek(plats) ? agareFor(rad) : ""}
                        dra={kanDra && rad.typ !== "lista" ? greppProps(rad.id, rad.groupId) : null}
                        taggrad={radTaggar.length > 0 || taggarFor === rad.id ? (
                          <OpsTaggRad
                            taggar={radTaggar}
                            kanAndra={kanAndra}
                            forslag={gruppensTaggar.map((g) => g.tagg)}
                            valda={valda}
                            onFilter={(t) => setValdaTaggar(valda.includes(t) ? valda.filter((x) => x !== t) : [...valda, t])}
                            onAndra={typeof onSpara === "function" ? (ny) => onSpara({ id: rad.id, taggar: medNal(rad, ny) }) : undefined}
                            borjaSkriva={taggarFor === rad.id}
                            onSlutaSkriva={() => setTaggarFor((nu) => (nu === rad.id ? null : nu))}
                          />
                        ) : null}
                      />
                    );
                  })}
                </ul>
              )}
              {andraLage ? <AndraPlatser lage={andraLage} traffar={andraTraffar} onNavigate={onNavigate} sprak={sprak} /> : null}
            </Tabs.Content>
            </Tabs.Root>
            {/* ⛔ "I REPOT" (0.205.0, cllp/lifehub.app#653 skiva 3): bara med `repoLasare` och aldrig i en inbäddad lista. Nyckeln är platsen, så att en annan plats börjar i sin egen mapp och med sitt eget minne av utfällningen (0.209.0).
                ⛔ (0.217.0, cllp/lifehub.app#785, CP 2026-11-11: "kan det vara en standard alternativ för alla bibliotek som är kopplade till Github? inte bara projekt") Gruppens eget bibliotek och en egen plats, inte bara en egen plats:
                appen avgör var repot finns genom att skicka `repoLasare`. Mitt bibliotek, en händelses och ett ärendes plats har aldrig något repo (`repoplatsForm`). */}
            {typeof repoLasare === "function" && !inbaddad && repoplatsForm(plats) ? (
              <BibliotekRepoLat key={plats} plats={plats} lasare={repoLasare} githubLasare={githubLasare} onLagg={onLaggRepoFil} />
            ) : null}
            {angraFlytt ? (
              <div role="status" data-bibliotek-flyttad="" className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="min-w-0">{angraFlytt.text}</span>
                <OpsButton variant="ghost" size="sm" busyLabel={lord("angrar")} onClick={angra}>{lord("angra")}</OpsButton>
              </div>
            ) : status ? <p role="status">{status}</p> : null}
          </div>
        )}
        {/* (0.209.0, #706) Beskedet efter att en .md lagts in: i listan och i detaljen, eftersom appen kan öppna den nya posten direkt. Står tills nästa import eller ett byte av plats. */}
        {importBesked ? <p role="status" data-bibliotek-import-besked="" className="m-0 text-etikett text-ink-secondary wrap-anywhere">{importBesked}</p> : null}
        {markerFel ? <p role="alert" data-bibliotek-markerfel="">{markerFel}</p> : null}
        {platsAtgarder.dialoger}
        {ljus ? (
          <div role="dialog" aria-label={lord("forhandsvisning")} data-bibliotek-ljus="" className="flex flex-col gap-2">
            <img src={ljus} alt="" />
            <OpsButton variant="secondary" onClick={() => setLjus("")}>{lord("stang")}</OpsButton>
          </div>
        ) : null}
      </div>
      {panelSyns && plats ? (
        <Platspanel
          platser={platserIVaxlaren}
          plats={plats}
          onPlats={bytPlats}
          onStang={vaxlaPanel}
          drar={kanDra ? drar : null}
          over={dragMal?.kolumn ?? null}
          skalFor={(id) => (drar ? slappSkal(drar, id) : null)}
          visaTips={kanDra}
          ny={nyPlats}
          sprak={sprak === "en" ? "en" : "sv"}
          platsPoster={platsAtgarder.poster}
        />
      ) : null}
      </div>
      <OpsBekrafta
        open={raderar !== null}
        onOpenChange={(oppen) => { if (!oppen) setRaderar(null); }}
        title={lord("radera")}
        text={lord("raderaFraga")}
        confirmLabel={lord("raderaPosten")}
        cancelLabel={lord("avbryt")}
        onConfirm={korRadera}
      />
      {/* ⛔ PDF AV EN ANTECKNING (0.209.0, #706) ÄR WEBBLÄSARENS UTSKRIFT AV DEN STATISKA SIDAN, i den avspärrade rutan (`OpsHtmlDokumentLat`, samma väg som ett HTML-dokuments "Spara som PDF").
          Sidan ritas aldrig i appens origin, och den byggs ur texten här (`markdownSomHtml`, inläst när den behövs): ingenting hämtas utifrån, och sökvägen är bara rutans nyckel. */}
      <OpsModal
        open={pdfFor !== null}
        onOpenChange={(oppen) => { if (!oppen) setPdfFor(null); }}
        title={aord("pdfRubrik")}
        description={aord("pdfHjalp")}
        size="lg"
        closeLabel={aord("stang")}
      >
        {pdfFor ? (
          <div data-bibliotek-anteckning-pdf={pdfFor.id} className="min-w-0">
            <OpsHtmlDokumentLat
              hamta={() => laddaMarkdownHtml().then((m) => new Blob([m.markdownSomHtml(pdfFor.text ?? "", { titel: pdfFor.rubrik, sprak })], { type: "text/html" }))}
              sokvag={`anteckning:${pdfFor.id}:${pdfFor.andrad ?? ""}`}
              namn={pdfFor.rubrik}
            />
          </div>
        ) : null}
      </OpsModal>
      <OpsModal
        open={byter !== null}
        onOpenChange={(oppen) => { if (!oppen) setByter(null); }}
        title={lord("bytNamn")}
        size="sm"
        footer={(
          <>
            <OpsButton variant="secondary" onClick={() => setByter(null)}>{lord("avbryt")}</OpsButton>
            <OpsButton variant="primary" onClick={sparaNamn} busy={namnBusy}>{lord("spara")}</OpsButton>
          </>
        )}
      >
        <OpsField label={lord("rubrik")} error={namnFel || undefined}>
          <OpsInput value={namnUtkast} onChange={setNamnUtkast} ariaLabel={lord("nyttNamn")} />
        </OpsField>
      </OpsModal>
      <OpsModal
        open={delarLank !== null}
        onOpenChange={(oppen) => { if (!oppen) setDelarLank(null); }}
        title={ordet(ORD_DELALANK, "dela", sprak)}
        size="sm"
      >
        {delarLank && typeof onDelaLank === "function" && typeof onAndraNedladdning === "function" && typeof onAterkalla === "function" ? (
          <DelaLankKontroll
            key={delarLank.id}
            post={delarLank}
            gruppnamn={[...platser, ...grupper].find((g) => g.id === delarLank.groupId)?.namn ?? gruppnamnProp}
            gruppdelForslag={delningGruppdel}
            delningar={delningar}
            onDelaLank={onDelaLank}
            onAndraNedladdning={onAndraNedladdning}
            onAterkalla={onAterkalla}
            onMejlaLank={onMejlaLank}
            onKlar={(text) => {
              setDelarLank(null);
              setStatus(text);
            }}
          />
        ) : <p>{lord("ingenPostVald")}</p>}
      </OpsModal>
      <OpsModal
        open={laggPost !== null}
        onOpenChange={(oppen) => { if (!oppen) setLaggPost(null); }}
        title={lord("laggILista")}
        size="sm"
      >
        {laggPost ? (
          <LaggILista
            key={laggPost.id}
            post={laggPost}
            listor={listorAttLaggaI(poster, (l) => farAndra(l, jag))}
            onSpara={onSpara}
            onKlar={(text) => {
              setLaggPost(null);
              setStatus(text);
            }}
          />
        ) : <p>{lord("ingenPostVald")}</p>}
      </OpsModal>
      <OpsModal
        open={delar !== null}
        onOpenChange={(oppen) => { if (!oppen) setDelar(null); }}
        title={lord(delar && arMittBibliotek(delar.groupId) ? "delaMedGrupp" : delar && (delar.skapadAv?.uid === jag?.uid && Boolean(jag) || grupper.some((g) => g.id !== delar.groupId && farFlyttaTill(delar, jag, g.id))) ? "flyttaEllerKopiera" : "kopiera")}
        size="sm"
      >
        {delar ? (
          <DelaKontroll
            id={delar.id}
            // Författaren ser Mitt bibliotek bland platserna (0.102.0): kopian dit flyttade hit ur menyn, för att korta den.
            grupper={grupper.filter((g) => g.id !== delar.groupId && (!arMittBibliotek(g.id) || (Boolean(jag) && delar.skapadAv?.uid === jag?.uid)) && (farAndra(delar, jag) || iSammaGrupp(delar, g.id)))}
            kanFlytta={(malId) => farFlyttaTill(delar, jag, malId)}
            onDela={onDela}
            onStart={(id) => setFlyttar((f) => (f.includes(id) ? f : [...f, id]))}
            onSlut={(id) => setFlyttar((f) => f.filter((x) => x !== id))}
            onKlar={(text) => {
              setDelar(null);
              setStatus(text);
            }}
          />
        ) : <p>{lord("ingenPostVald")}</p>}
      </OpsModal>
    </Rot>
    </VisareKontext.Provider>
    </NedladdningKontext.Provider>
  );
}

/**
 * Ligger målet i samma grupp som posten? Gruppens eget bibliotek, en egen plats (`plats~…`) och en händelses eller ett ärendes plats i gruppen har alla samma grupp (`gruppForPlats`); Mitt bibliotek
 * och en annan grupp har inte det.
 * @param {{ groupId: string }} post
 * @param {string} malId
 * @returns {boolean}
 */
function iSammaGrupp(post, malId) {
  return !arMittBibliotek(malId) && !arMittBibliotek(post.groupId) && gruppForPlats(post.groupId) === gruppForPlats(malId);
}

/**
 * Roten när biblioteket ligger inbäddat i en annan vy (0.121.0): ingen `OpsView`-ram med sina marginaler och sin tillbaka-rad, bara en kolumn
 * som tar den bredd värden ger.
 * @param {{ children: import("react").ReactNode }} props
 */
function InbaddadRot({ children }) {
  return (
    <div data-bibliotek-inbaddad="" className="flex min-w-0 w-full flex-col gap-4">
      {children}
    </div>
  );
}

/**
 * "+ Ny" som i SessionStudios app: en knapp med kant och hörn som fälten, inte ett piller (0.102.0). `knappKlass` ritar alltid ett
 * piller, och på en telefon bröt pillret raden med sök och Taggar till två.
 */
const NY_KLASS = "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-transparent px-4 text-etikett font-medium text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";


/**
 * @param {number | undefined} byte
 * @returns {string}
 */
function filStorlek(byte) {
  if (!Number.isInteger(byte) || /** @type {number} */ (byte) < 0) return "";
  if (/** @type {number} */ (byte) < 1024) return `${byte} B`;
  if (/** @type {number} */ (byte) < 1024 * 1024) return `${Math.round(/** @type {number} */ (byte) / 1024)} kB`;
  return `${(/** @type {number} */ (byte) / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * @param {{ typ?: string, text?: string, url?: string, fil?: { namn?: string, mime?: string, byte?: number, sokvag?: string } }} post
 * @param {((post: { fil?: { sokvag?: string } }) => string) | undefined} filUrl
 * @returns {string}
 */
function postAdress(post, filUrl) {
  if ((post.typ != null && post.typ !== "fil") || typeof filUrl !== "function") return "";
  const adress = filUrl(post);
  return typeof adress === "string" ? adress : "";
}

/**
 * @typedef {{ lage: "klar" | "hamtar" | "fel" | "saknas" | "avbruten" | "pa-begaran", adress: string, fel: string }} Adresslage
 */

/**
 * Synkron `filUrl` vinner. Annars sökvägens cachade svar, ett pågående anrop, eller att adressen saknas.
 *
 * @param {{ typ?: string, fil?: { sokvag?: string } }} post
 * @param {string} sprak (0.251.0, #612) Språket för texten om en avbruten uppladdning.
 * @param {((post: { fil?: { sokvag?: string } }) => string) | undefined} filUrl
 * @param {((sokvag: string) => Promise<string>) | undefined} hamtaAdress
 * @param {{ klar: Record<string, string>, fel: Record<string, string> }} cache
 * @param {boolean} [paBegaran] (0.132.0) Adresserna hämtas bara för den öppna posten: en post som inte är öppen och inte redan hämtad har läget `pa-begaran`, och ingen text om att något saknas.
 * @returns {Adresslage}
 */
function losAdress(post, sprak, filUrl, hamtaAdress, cache, paBegaran = false) {
  // ⛔ EN UPPLADDNING SOM ALDRIG BLEV KLAR HÄMTAR INTE FÖR ALLTID (granskningen av PR 408). `klar: false` hoppar över hämtningen, och
  // utan en gräns stod "Hämtar filen." kvar för alla medlemmar när fliken stängts mitt i. Efter `UPPLADDNING_MAX_MS` säger posten det.
  if (uppladdningAvbruten(/** @type {any} */ (post))) return { lage: "avbruten", adress: "", fel: listord("uppladdningAvbruten", sprak) };
  const synk = postAdress(post, filUrl);
  if (synk) return { lage: "klar", adress: synk, fel: "" };
  const sokvag = typeof post?.fil?.sokvag === "string" ? post.fil.sokvag.trim() : "";
  if (!sokvag || typeof hamtaAdress !== "function") return { lage: "saknas", adress: "", fel: "" };
  if (cache.klar[sokvag]) return { lage: "klar", adress: cache.klar[sokvag], fel: "" };
  if (cache.fel[sokvag]) return { lage: "fel", adress: "", fel: cache.fel[sokvag] };
  if (paBegaran) return { lage: "pa-begaran", adress: "", fel: "" };
  return { lage: "hamtar", adress: "", fel: "" };
}

/** Väntan i ms före varje nytt försök när filen ännu inte finns i lagringen. */
const SAKNAS_FORSOK = [1500, 3000, 6000];

/**
 * Ritar om vid den tidpunkt en pågående uppladdning räknas som avbruten (granskningen av PR 408). Ingenting i posten ändras då, så utan
 * en egen väckning hade "Hämtar" stått kvar tills något annat ritade om. Ger ingenting tillbaka: `losAdress` läser klockan själv.
 *
 * @param {readonly { typ?: string, skapad?: unknown, fil?: { klar?: unknown } }[]} poster
 * @param {{ typ?: string, skapad?: unknown, fil?: { klar?: unknown } } | null} vald
 */
function useUppladdningsklocka(poster, vald) {
  const [, setTick] = useState(0);
  const underlag = vald ? [...poster, vald] : poster;
  const tider = underlag.map((p) => uppladdningenAvbrytsKl(/** @type {any} */ (p))).filter((t) => t !== null);
  const narmast = tider.length > 0 ? Math.min(.../** @type {number[]} */ (tider)) : null;
  useEffect(() => {
    if (narmast === null) return undefined;
    const vantan = Math.max(0, narmast - Date.now());
    const t = setTimeout(() => setTick((n) => n + 1), vantan);
    return () => clearTimeout(t);
  }, [narmast]);
}

/**
 * Hämtar nedladdningsadresser en gång per sökväg. `filUrl` som redan svarar med en adress hoppas över.
 *
 * @param {readonly { id?: string, typ?: string, fil?: { sokvag?: string } }[]} poster
 * @param {{ id?: string, typ?: string, fil?: { sokvag?: string } } | null} vald
 * @param {((post: { fil?: { sokvag?: string } }) => string) | undefined} filUrl
 * @param {((sokvag: string) => Promise<string>) | undefined} hamtaAdress
 * @param {boolean} [paBegaran] (0.132.0) Bara den öppna posten hämtas, aldrig hela listan.
 */
function useFilAdresser(poster, vald, filUrl, hamtaAdress, paBegaran = false, begarda = /** @type {readonly any[]} */ ([])) {
  const sprak = useOpsSprak();
  const sprakRef = useRef(sprak);
  sprakRef.current = sprak;
  const [klar, setKlar] = useState(/** @type {Record<string, string>} */ ({}));
  const [fel, setFel] = useState(/** @type {Record<string, string>} */ ({}));
  const klarRef = useRef(klar);
  const felRef = useRef(fel);
  const pagaende = useRef(/** @type {Set<string>} */ (new Set()));
  const hamtaRef = useRef(hamtaAdress);
  klarRef.current = klar;
  felRef.current = fel;
  hamtaRef.current = hamtaAdress;
  const harHamta = typeof hamtaAdress === "function";
  const underlag = paBegaran ? [...(vald ? [vald] : []), ...begarda] : vald && !poster.some((p) => p === vald || (p.id && p.id === vald.id)) ? [...poster, vald] : poster;
  const nyckel = underlag
    .map((post) => {
      if (postAdress(post, filUrl)) return "";
      // ⛔ EN FIL SOM INTE ÄR KLAR HÄMTAS INTE (CP 2026-10-18). Posten syns direkt, byte kommer sekunder senare. Nyckeln ändras när
      // `klar` blir sann, och då hämtas adressen.
      if (/** @type {any} */ (post)?.fil?.klar === false) return "";
      const s = post?.typ === "fil" && typeof post.fil?.sokvag === "string" ? post.fil.sokvag.trim() : "";
      return s;
    })
    .filter(Boolean)
    .join("\n");

  useEffect(() => {
    if (!harHamta || !nyckel) return undefined;
    const hamta = hamtaRef.current;
    if (typeof hamta !== "function") return undefined;
    let kvar = true;
    const lista = nyckel.split("\n").filter((s) => !klarRef.current[s] && !felRef.current[s] && !pagaende.current.has(s));
    if (lista.length === 0) return undefined;
    for (const s of lista) pagaende.current.add(s);
    for (const s of lista) {
      /*
       * ⛔ "FINNS INTE" FÖRSÖKS IGEN (CP 2026-10-18, NewRecord.Song1.ver5). Mätt i lifehub-my: posten skrevs 00:13:33 och filen
       * fanns 00:13:35, hel. Listan hämtade adressen under de två sekunderna, fick storage/object-not-found och sparade felet för
       * sökvägen, så det stod kvar fast filen kom. Äldre poster utan `klar` får därför tre nya försök innan felet visas.
       */
      const forsok = async () => {
        for (let i = 0; ; i++) {
          try {
            return await hamta(s);
          } catch (e) {
            const kod = e && typeof e === "object" ? /** @type {any} */ (e).code : "";
            if (kod !== "storage/object-not-found" || i >= SAKNAS_FORSOK.length || !kvar) throw e;
            await new Promise((r) => setTimeout(r, SAKNAS_FORSOK[i]));
          }
        }
      };
      Promise.resolve()
        .then(forsok)
        .then((url) => {
          if (!kvar) return;
          if (typeof url !== "string" || url === "") {
            setFel((f) => ({ ...f, [s]: ordet(ORD_BIBLIOTEKLISTA, "ingenAdress", sprakRef.current) }));
            return;
          }
          setKlar((c) => ({ ...c, [s]: url }));
        })
        .catch((e) => {
          if (!kvar) return;
          setFel((f) => ({ ...f, [s]: filadressFel(e, sprakRef.current) }));
        })
        .finally(() => {
          pagaende.current.delete(s);
        });
    }
    return () => {
      kvar = false;
      for (const s of lista) pagaende.current.delete(s);
    };
  }, [nyckel, harHamta]);

  return { klar, fel };
}

/**
 * @typedef {"alla" | "ljud" | "anteckning" | "bild" | "fil" | "lank" | "lista" | "stjarna"} Flik
 */

/**
 * En träff på en av gruppens andra platser (0.305.0, cllp/lifehub.app#952 skiva 2), som appens `sokAndraPlatser` ger den.
 *
 * `typ` är postens typ (`anteckning`, `lank`, `fil` eller `lista`). En app som vet mer om en fil får ge sorten i stället: `ljud`, `bild` eller `pdf`. Fliken Ljud och Bilder
 * visar bara träffar med `ljud` respektive `bild`, Dokument visar `fil` och `pdf`. ⛔ En träff som bara säger `fil` står alltså under Dokument också när den är ett ljud:
 * ramverket gissar inte sorten ur namnet.
 *
 * @typedef {{ id: string, rubrik: string, typ: string, plats: string, platsNamn: string, href: string, dag: string }} AndraPlatsTraff
 */

/** Hur länge sökningen på de andra platserna väntar efter sista tecknet (0.305.0). Den går till servern, så den ska inte gå för varje bokstav. */
const SOK_ANDRA_FORDROJNING_MS = 300;

/**
 * Om en träff på en annan plats hör till fliken (0.305.0). Samma uppdelning som `filtreraBibliotek`, med de ord träffen har (`AndraPlatsTraff`).
 * Stjärnmärkta är personens egna stjärnor, som gäller poster på alla platser.
 *
 * @param {AndraPlatsTraff} t
 * @param {Flik} flik
 * @param {Set<string> | null} stjarnor
 */
function traffIFlik(t, flik, stjarnor) {
  if (flik === "alla") return true;
  if (flik === "stjarna") return Boolean(stjarnor && stjarnor.has(t.id));
  if (flik === "fil") return t.typ === "fil" || t.typ === "pdf";
  return t.typ === flik;
}

/**
 * Träffen i den form `TypIkon` och `plattKlass` läser (0.305.0): sorterna `ljud`, `bild` och `pdf` blir en fil med en MIME av samma sort.
 * @param {AndraPlatsTraff} t
 */
function traffSomPost(t) {
  if (t.typ === "ljud") return { typ: "fil", fil: { mime: "audio/*" } };
  if (t.typ === "bild") return { typ: "fil", fil: { mime: "image/*" } };
  if (t.typ === "pdf") return { typ: "fil", fil: { mime: "application/pdf" } };
  return { typ: t.typ };
}

/**
 * Felets text, eller ordet för ett fel utan text. @param {unknown} e @param {string} sprak
 */
function felTextAndra(e, sprak) {
  const m = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  return m || ordet(ORD_BIBLIOTEKLISTA, "andraPlatserFel", sprak);
}

/**
 * Sökningen på gruppens andra platser (0.305.0, cllp/lifehub.app#952 skiva 2).
 *
 * ⛔ ETT SVAR GÄLLER EN FRÅGA PÅ EN PLATS. Varje ny fråga (ny text eller en annan plats) får ett nummer, och ett svar som kommer med ett äldre nummer släpps inte in: den som skrev
 * "krav" och sedan "kravspec" hade annars kunnat få svaret på "krav" sist, under fältet där det står "kravspec". Svaret bär dessutom sin fråga, och en fråga som inte är den i
 * fältet ritas som väntan, så att en rad från förra frågan aldrig står kvar medan nästa går.
 *
 * Funktionen läses ur en ref: appen ger en ny funktion vid varje ritning, och den ska inte starta om fördröjningen.
 *
 * @param {((sok: string) => Promise<{ traffar: readonly AndraPlatsTraff[], avkortat: boolean }>) | undefined} sokAndraPlatser
 * @param {string} fraga Fältets text, eller tom när ingen fråga ska gå.
 * @param {string} plats Platsen som visas.
 * @returns {null | { lage: "vantar" } | { lage: "klar", traffar: AndraPlatsTraff[], avkortat: boolean } | { lage: "fel", fel: string }}
 */
function useSokAndraPlatser(sokAndraPlatser, fraga, plats) {
  const sprak = useOpsSprak();
  const har = typeof sokAndraPlatser === "function";
  const funktion = useRef(sokAndraPlatser);
  funktion.current = sokAndraPlatser;
  const senaste = useRef(0);
  const nyckel = `${plats}\n${fraga}`;
  const [svar, setSvar] = useState(/** @type {null | { nyckel: string, traffar: AndraPlatsTraff[], avkortat: boolean, fel: string | null }} */ (null));
  useEffect(() => {
    senaste.current += 1;
    const nr = senaste.current;
    if (!har || !fraga) return undefined;
    const t = setTimeout(() => {
      /** @type {Promise<any>} */
      let lofte;
      try {
        lofte = Promise.resolve(/** @type {NonNullable<typeof sokAndraPlatser>} */ (funktion.current)(fraga));
      } catch (e) {
        lofte = Promise.reject(e);
      }
      lofte.then(
        (s) => {
          if (nr !== senaste.current) return;
          if (!s || !Array.isArray(s.traffar)) {
            setSvar({ nyckel, traffar: [], avkortat: false, fel: ordet(ORD_BIBLIOTEKLISTA, "andraPlatserFel", sprak) });
            return;
          }
          setSvar({ nyckel, traffar: s.traffar.filter((/** @type {any} */ x) => x && typeof x.id === "string" && typeof x.href === "string"), avkortat: Boolean(s.avkortat), fel: null });
        },
        (e) => {
          if (nr !== senaste.current) return;
          setSvar({ nyckel, traffar: [], avkortat: false, fel: felTextAndra(e, sprak) });
        },
      );
    }, SOK_ANDRA_FORDROJNING_MS);
    return () => clearTimeout(t);
    // `nyckel` är `plats` och `fraga`; `sprak` påverkar bara felets reservord.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [har, nyckel]);
  if (!har || !fraga) return null;
  if (!svar || svar.nyckel !== nyckel) return { lage: "vantar" };
  if (svar.fel !== null) return { lage: "fel", fel: svar.fel };
  return { lage: "klar", traffar: svar.traffar, avkortat: svar.avkortat };
}

/**
 * Sektionen "På andra platser i gruppen" under listan (0.305.0, cllp/lifehub.app#952 skiva 2): väntan, felet eller träffarna. Utan träffar i fliken ritas ingenting.
 *
 * ⛔ EN TRÄFF ÄR EN RIKTIG LÄNK, så att mellanklick och Ctrl- eller Cmd+klick öppnar den i en ny flik. Bara ett vanligt klick går genom `onNavigate`.
 *
 * @param {{ lage: NonNullable<ReturnType<typeof useSokAndraPlatser>>, traffar: readonly AndraPlatsTraff[], onNavigate?: (href: string, event: any) => void, sprak: string }} props
 */
function AndraPlatser({ lage, traffar, onNavigate, sprak }) {
  const rubrikId = useId();
  const o = (/** @type {keyof typeof ORD_BIBLIOTEKLISTA} */ nyckel) => ordet(ORD_BIBLIOTEKLISTA, nyckel, sprak);
  if (lage.lage === "vantar") return <div data-bibliotek-andra-platser="vantar"><OpsVantar storlek="sm" text={o("andraPlatserSoker")} /></div>;
  if (lage.lage === "fel") return <p role="alert" data-bibliotek-andra-platser="fel" className="m-0 text-etikett text-danger wrap-anywhere">{lage.fel}</p>;
  if (traffar.length === 0) return null;
  return (
    <section aria-labelledby={rubrikId} data-bibliotek-andra-platser="" className="flex min-w-0 flex-col gap-2">
      <h3 id={rubrikId} className="m-0 text-etikett font-medium text-ink-secondary">{o("andraPlatser")}</h3>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {traffar.map((t) => {
          const som = traffSomPost(t);
          return (
            <li key={`${t.plats}:${t.id}`}>
              <a
                href={t.href}
                data-bibliotek-andra-traff={t.id}
                onClick={(e) => {
                  if (typeof onNavigate !== "function" || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onNavigate(t.href, e);
                }}
                className="flex min-w-0 items-center gap-3 rounded-lg p-1 no-underline hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span aria-hidden="true" className={cx("flex size-11 shrink-0 items-center justify-center rounded-full", plattKlass(som))}><TypIkon post={som} /></span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="block truncate text-etikett font-medium text-ink">{t.rubrik || o("post")}</span>
                  <span data-bibliotek-andra-plats="" className="block truncate text-meta text-ink-muted">{t.platsNamn}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      {lage.lage === "klar" && lage.avkortat ? <p role="status" data-bibliotek-andra-platser-fler="" className="m-0 text-meta text-ink-muted">{o("andraPlatserFler")}</p> : null}
    </section>
  );
}

/**
 * Flikarna i SessionStudios ordning (0.102.0): Allt, Inspelningar, Anteckningar, Bilder, Dokument och Länkar. "Ljud" heter så här
 * och inte "Inspelningar", eftersom en uppladdad ljudfil hamnar där med. `alltid` är de två som syns också när de är tomma: Allt,
 * och Ljud, som SessionStudio, så att det finns en väg till en röstinspelning innan den första finns.
 *
 * `namn` är nyckeln i `ORD_BIBLIOTEKLISTA` (0.190.0): namnet slås upp på vyns språk där listan byggs.
 *
 * @type {ReadonlyArray<{ id: Flik, namn: keyof typeof ORD_BIBLIOTEKLISTA, ikon: import("react").ReactNode, alltid?: boolean }>}
 */
const FLIKAR = [
  { id: "alla", namn: "flik_alla", ikon: <IKON_FOR.bibliotek size={16} aria-hidden="true" />, alltid: true },
  { id: "ljud", namn: "flik_ljud", ikon: <Mic size={16} aria-hidden="true" />, alltid: true },
  { id: "anteckning", namn: "flik_anteckning", ikon: <FileText size={16} aria-hidden="true" /> },
  { id: "bild", namn: "flik_bild", ikon: <BildIkon size={16} aria-hidden="true" /> },
  { id: "fil", namn: "flik_fil", ikon: <FilIkon size={16} aria-hidden="true" /> },
  { id: "lank", namn: "flik_lank", ikon: <Globe size={16} aria-hidden="true" /> },
  { id: "lista", namn: "flik_lista", ikon: <ListIkon size={16} aria-hidden="true" /> },
];

/**
 * Flikarna som i SessionStudios app: en rad man rullar i sidled, med ikon, namn och antal, och den valda på en ljusare platta.
 *
 * ⛔ DET HÄR ÄR INTE EKONOMINS FLIKRAD LÄNGRE (0.102.0). CP 2026-10-08 bad om navigering "på liknande sätt" som Ekonomi, och
 * 0.83.0 gav Biblioteket Ekonomis `OpsTabs`. CP 2026-10-14, med SessionStudios bibliotek bredvid: "Det måste se ut exakt som
 * SessionStudio." Det senare beslutet gäller, och tillbaka-raden och rytmen från 0.83.0 står kvar.
 *
 * ⛔ OCKSÅ PÅ TELEFONEN EN RAD, INTE EN VÄLJARE. SessionStudios webb gör flikarna till en rullgardin på smal skärm, men appen, som
 * CP visade, har raden. En rad visar alla typer och antalen utan ett extra tryck.
 *
 * @param {{ flikar: ReadonlyArray<{ id: Flik, namn: string, ikon: import("react").ReactNode }>, antal: Record<Flik, number> }} props
 */
function Flikar({ flikar, antal }) {
  const sprak = useOpsSprak();
  /*
   * ⛔ RADIX TABS, INTE HANDBYGGDA FLIKAR (granskningen av PR 366, MÅSTE 3). Raden hade `role="tablist"` och `role="tab"` men
   * inga piltangenter, ingen Home och End, ingen rörlig `tabIndex` och ingen `aria-controls`: skärmläsaren sade "flik 1 av 6" och
   * pilarna gjorde ingenting. `OpsTabs` säger samma sak i sitt filhuvud. Utseendet är SessionStudios piller, beteendet Radix.
   */
  return (
    // Raden tonar ut mot högerkanten, som SessionStudios där sista fliken är avklippt: annars syns det inte att fler flikar finns
    // när raden slutar jämnt vid en flik (granskningen av PR 366, montaget).
    <Tabs.List aria-label={ordet(ORD_BIBLIOTEKLISTA, "typEtikett", sprak)} data-bibliotek-flikar="rad" className="-mx-1 flex min-w-0 gap-1 overflow-x-auto px-1 pb-1 [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] [scrollbar-width:none]">
      {flikar.map((f) => (
        <Tabs.Trigger
          key={f.id}
          value={f.id}
          className={cx(
            "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-4 text-etikett font-medium",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
            "text-ink-muted hover:text-ink-secondary data-[state=active]:bg-raised data-[state=active]:text-ink",
          )}
        >
          {f.ikon}
          <span>{f.namn}</span>
          <span className="tabular-nums">{antal[f.id]}</span>
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}

/** Dataöverföringens typ när en bibliotekspost dras till en plats i panelen (0.266.0, lifehub.app#988). */
/** Nyckeln för om panelen med platserna är öppen. En bekvämlighet per webbläsare: saknas den är panelen öppen. */
const PLATSPANEL_NYCKEL = "ops-bibliotek-platspanel";

/** @returns {boolean} */
function lasPlatspanel() {
  try {
    return globalThis.localStorage?.getItem(PLATSPANEL_NYCKEL) !== "stangd";
  } catch {
    return true;
  }
}

/** @param {boolean} oppen */
function sparaPlatspanel(oppen) {
  try {
    globalThis.localStorage?.setItem(PLATSPANEL_NYCKEL, oppen ? "oppen" : "stangd");
  } catch {
    // Privat läge eller spärrad lagring: panelen minns inte valet, men fungerar.
  }
}

/**
 * Svarar `matchMedia(fraga).matches` och följer ändringar. `false` där webbläsaren inte kan svara (jsdom utan `matchMedia`).
 * @param {string} fraga
 * @returns {boolean}
 */
function useMedia(fraga) {
  const las = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(fraga).matches;
  const [traff, setTraff] = useState(las);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const m = window.matchMedia(fraga);
    const nar = () => setTraff(m.matches);
    nar();
    m.addEventListener?.("change", nar);
    return () => m.removeEventListener?.("change", nar);
  }, [fraga]);
  return traff;
}

/**
 * Panelen med platserna till höger (0.266.0, cllp/lifehub.app#988), som Chattinfo i chatten. Ett klick visar platsens filer, och den man står i är markerad.
 * Medan en rad dras lyser de platser upp där den får släppas, och de andra är dämpade med skälet som verktygstips. Platsen raden redan ligger på är varken eller.
 *
 * @param {{ platser: readonly { id: string, namn: string }[], plats: string, onPlats: (id: string) => void, onStang: () => void, drar: { id: string } | null, over: string | null, skalFor: (id: string) => string | null, visaTips: boolean, sprak: "sv" | "en", ny?: { befintliga: ReadonlyArray<{ id: string, namn: string }>, onNy: NonNullable<import("./BibliotekPlatser.jsx").EgnaPlatser["onNy"]>, onKlar?: (svar: any) => void } | null , platsPoster?: ((id: string) => import("./OpsAtgardsblad.jsx").Atgard[]) | null }} props
 */
function Platspanel({ platser, plats, onPlats, onStang, drar, over, skalFor, visaTips, sprak, ny = null, platsPoster = null }) {
  const o = (/** @type {keyof typeof ORD_BIBLIOTEKLISTA} */ k) => ordet(ORD_BIBLIOTEKLISTA, k, sprak);
  const [skapar, setSkapar] = useState(false);
  return (
    <aside data-bibliotek-platspanel="" aria-label={o("platserRubrik")} className="sticky top-4 flex w-64 shrink-0 flex-col gap-2 rounded-card border border-line bg-surface p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 text-sektion uppercase tracking-wide text-ink-secondary">{o("platserRubrik")}</h2>
        <button
          type="button"
          aria-label={o("doljPlatser")}
          onClick={onStang}
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <IKON_FOR.stang size={16} aria-hidden="true" />
        </button>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {platser.map((p) => {
          const skal = drar ? skalFor(p.id) : null;
          const tillats = Boolean(drar) && skal === null;
          const dampad = Boolean(drar) && skal !== null && skal !== "samma";
          const aktuell = p.id === plats;
          return (
            <li key={p.id}>
              <RadMeny namn={p.namn} poster={platsPoster?.(p.id) ?? []}>
                {(rad) => (
              <button
                type="button"
                {...rad.props}
                data-platspanel-plats={p.id}
                // ⛔ MÅLET FÖR GREPPET (`useKortdragning`): kroken läser platsen under pekaren här. Som tavlans kolumner: streckad ram där raden får släppas, hel ram och fylld
                // yta under pekaren.
                data-drag-kolumn={p.id}
                data-slapp={tillats ? (over === p.id ? "over" : "ja") : dampad ? "nej" : undefined}
                aria-current={aktuell ? "true" : undefined}
                aria-label={tillats ? listord("dragSlappHar", sprak, { namn: p.namn }) : undefined}
                title={dampad ? /** @type {string} */ (skal) : undefined}
                onClick={() => {
                  if (!aktuell) onPlats(p.id);
                }}
                className={cx(
                  radKlass({ stor: true, vald: aktuell }),
                  tillats && (over === p.id ? "bg-accent-subtle text-ink outline-2 outline-accent" : "outline-1 outline-dashed outline-accent"),
                  dampad && "opacity-50",
                  rad.klass,
                )}
              >
                <span className="min-w-0 flex-1 truncate">{p.namn}</span>
                {aktuell ? <Check size={16} aria-hidden="true" className="shrink-0 text-accent" /> : null}
              </button>
                )}
              </RadMeny>
            </li>
          );
        })}
      </ul>
      {/* ⛔ NY PLATS STÅR HÄR NÄR VÄLJAREN ÄR DOLD (0.266.0): annars hade raden försvunnit med väljaren. Samma formulär som i väljaren. */}
      {ny ? (
        skapar ? (
          <NyPlatsFormular
            befintliga={ny.befintliga}
            onNy={ny.onNy}
            sprak={sprak}
            onAvbryt={() => setSkapar(false)}
            onKlar={(svar) => {
              setSkapar(false);
              ny.onKlar?.(svar);
            }}
          />
        ) : (
          <NyPlatsRad sprak={sprak} iMeny={false} onValj={() => setSkapar(true)} />
        )
      ) : null}
      {visaTips ? <p data-platspanel-tips="" className="m-0 text-hjalp text-ink-muted">{o("dragTips")}</p> : null}
    </aside>
  );
}

/**
 * Platsen som ett piller med väljarens ikon efter namnet, och en lista med platserna under (SessionStudios "My Library" i
 * appen). Den valda har en bock.
 *
 * ⛔ INTE SKJUTREGLAGET, FAST FÖREBILDEN HAR DET. Designgenomgången 2026-11-04 (cllp/lifehub.app#634) såg reglaget betyda
 * filter, Inställningar och den här väljaren på samma skärmar. Väljaren byter bibliotek, den filtrerar inte, så den har
 * `GruppvalIkon` (`IKON_FOR.gruppval`), och den står efter namnet som i varje annan väljare där pilen säger "välj en annan".
 *
 * @param {{ platser: readonly { id: string, namn: string }[], plats: string, onPlats: (id: string) => void, ny?: { befintliga: ReadonlyArray<{ id: string, namn: string }>, onNy: NonNullable<import("./BibliotekPlatser.jsx").EgnaPlatser["onNy"]>, onKlar?: (svar: any) => void } | null , platsPoster?: ((id: string) => import("./OpsAtgardsblad.jsx").Atgard[]) | null }} props
 *   `ny` (0.155.0) ritar raden "Ny plats" sist i listan. Över `PLATSER_UTAN_SOK` rader får listan ett sökfält. `platsPoster` (lifehub.app#1340) ger långtryckets poster för en plats.
 */
export function PlatsValjare({ platser, plats, onPlats, ny = null, platsPoster = null }) {
  const sprak = useOpsSprak();
  const t = (/** @type {keyof typeof ORD_BIBLIOTEKPLATSER} */ nyckel) => ordet(ORD_BIBLIOTEKPLATSER, nyckel, sprak);
  const [oppen, setOppen] = useState(false);
  const [sok, setSok] = useState("");
  const [lage, setLage] = useState(/** @type {"lista" | "ny"} */ ("lista"));
  const namn = platser.find((p) => p.id === plats)?.namn ?? plats;
  // ⛔ SÖKFÄLTET KOMMER FÖRST NÄR LISTAN BLIVIT LÅNG (0.155.0, cllp/ops-framework#469: "TAM får 13 projekt"). Under gränsen är växlaren som förut.
  const visaSok = platser.length > PLATSER_UTAN_SOK;
  const fraga = sok.trim().toLocaleLowerCase("sv");
  const synliga = visaSok && fraga ? platser.filter((p) => p.namn.toLocaleLowerCase("sv").includes(fraga)) : platser;
  return (
    <div data-bibliotek-plats={arMittBibliotek(plats) ? "mitt" : "grupp"} className="min-w-0">
      <Popover.Root
        open={oppen}
        onOpenChange={(o) => {
          setOppen(o);
          if (!o) {
            setSok("");
            setLage("lista");
          }
        }}
      >
        <Popover.Trigger
          aria-label={listord("vilketBibliotekNamn", sprak, { namn })}
          className="inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-full border border-ink-secondary px-4 text-etikett font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="min-w-0 truncate">{namn}</span>
          <span aria-hidden="true" className="shrink-0 text-ink-muted">
            <GruppvalIkon size={16} />
          </span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={4} collisionPadding={8} className={cx("z-(--z-dropdown) min-w-56 p-1 max-h-(--radix-popover-content-available-height) overflow-y-auto overscroll-contain", radBehallare())}>
            {lage === "ny" && ny ? (
              <NyPlatsFormular
                befintliga={ny.befintliga}
                onNy={ny.onNy}
                sprak={sprak}
                onAvbryt={() => setLage("lista")}
                onKlar={(svar) => {
                  setOppen(false);
                  setLage("lista");
                  setSok("");
                  ny.onKlar?.(svar);
                }}
              />
            ) : (
              <>
                {visaSok ? (
                  <div className="p-1">
                    <OpsInput value={sok} onChange={setSok} type="search" ariaLabel={t("sokPlats")} placeholder={`${t("sokPlats")}...`} yta="fylld" />
                  </div>
                ) : null}
                <div role="menu" aria-label={listord("vilketBibliotek", sprak)} onKeyDown={menyPilar}>
                  {synliga.map((p) => (
                    // ⛔ HÅLL IN PLATSEN FÖR SAMMA VAL SOM ⋮ (lifehub.app#1340). Valet stänger listan först, så att en dialog inte öppnas ovanpå den.
                    <RadMeny key={p.id} namn={p.namn} poster={(platsPoster?.(p.id) ?? []).map((a) => ({ ...a, onValj: () => { setOppen(false); a.onValj(); } }))}>
                      {(rad) => (
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={p.id === plats}
                          {...rad.props}
                          onClick={() => {
                            setOppen(false);
                            if (p.id !== plats) onPlats(p.id);
                          }}
                          className={cx(radKlass({ stor: true }), rad.klass)}
                        >
                          <span className="min-w-0 flex-1 truncate">{p.namn}</span>
                          {p.id === plats ? <Check size={16} aria-hidden="true" className="shrink-0 text-accent" /> : null}
                        </button>
                      )}
                    </RadMeny>
                  ))}
                  {synliga.length === 0 ? <p role="status" className="m-0 px-3 py-2 text-meta text-ink-muted">{t("ingenTraff")}</p> : null}
                  {ny ? <NyPlatsRad sprak={sprak} onValj={() => setLage("ny")} /> : null}
                </div>
              </>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

/**
 * Förhandsvisningen under typetiketten: anteckningens text och länkens adress. Filer har ingen, deras namn står i rubriken.
 *
 * @param {{ typ: string, text?: string, url?: string }} post
 */
function forhandsText(post) {
  // ⛔ En bild (#696) är ingen text att förhandsvisa: `![](namn)` hade blivit "!namn" i raden.
  if (post.typ === "anteckning") return (post.text ?? "").replace(/!\[[^\]\n]*\]\([^)\s]*\)/g, " ").replace(/[#*_`>[\]()]/g, "").replace(/\s+/g, " ").trim();
  if (post.typ === "lank") return post.url ?? "";
  return "";
}

/**
 * Metaraden: storlek, längd och datum. Längden som "1:04" och inte som SessionStudios "64", som är sekunder utan enhet.
 *
 * @param {{ typ: string, skapad?: number, andrad?: number, durationMs?: number, fil?: { byte?: number, mime?: string } }} post
 */
function kortMeta(post, sprak = "sv") {
  const o = (/** @type {keyof typeof ORD_BIBLIOTEKLISTA} */ k) => ordet(ORD_BIBLIOTEKLISTA, k, sprak);
  const delar = [];
  // ⛔ EN LISTA SÄGER HUR MÅNGA POSTER DEN HAR, OCH ATT DEN ÄR TOM (0.128.0, regel 5): "Tom lista" är ett svar, en utelämnad rad inte.
  if (post.typ === "lista") {
    const n = Array.isArray(/** @type {any} */ (post).poster) ? /** @type {any} */ (post).poster.length : 0;
    delar.push(n === 0 ? o("tomLista") : n === 1 ? o("enPost") : o("flerPoster").replace("{n}", String(n)));
  }
  if (post.typ === "fil") {
    const storlek = filStorlek(post.fil?.byte);
    if (storlek) delar.push(storlek);
  }
  const ms = post.durationMs;
  if (arLjudpost(post) && Number.isInteger(ms) && /** @type {number} */ (ms) > 0) delar.push(formateraTid(/** @type {number} */ (ms) / 1000));
  const datum = kortTidpunkt(arLjudpost(post) ? post.skapad : post.andrad ?? post.skapad);
  if (datum) delar.push(datum);
  return delar;
}

/**
 * Tidsstämpeln på kortet: "2026-11-06 13:42" (0.194.0, `formatDateTime`). Tom sträng när tiden inte är ett heltal: då är den oställd, inte "noll".
 *
 * ⛔ FÖRUT "31 okt." (0.165.0), utan klockslag fast posten bär millisekunden. CP 2026-11-06: "Även dokument finns bara datum på. Det räcker inte."
 * @param {unknown} ms
 */
export function kortTidpunkt(ms) {
  return Number.isInteger(ms) ? formatDateTime(/** @type {number} */ (ms)) : "";
}

/**
 * Typen först i metaraden (0.165.0): en fil som sin ändelse i versaler ("HTML", "PDF"), annars typens namn ("Anteckning", "Länk · Spotify", "Ljud").
 * @param {any} post
 * @param {string} [sprak] (0.190.0)
 */
export function kortTyp(post, sprak = "sv") {
  const etikett = typEtikett(post, sprak);
  if (post.typ !== "fil") return etikett;
  const ur = filandelse(post);
  const sort = filSort(post.fil?.mime);
  return sort !== "ljud" && sort !== "bild" && sort !== "video" && ur ? ur.toUpperCase() : etikett;
}

/**
 * Ett kort i listan, SessionStudios rad (0.102.0): typens ikon i typens färg, rubriken, taggarna som färgade piller,
 * typetiketten i versaler, en förhandsvisning och en metarad. Varje post är ett eget kort med luft emellan, ingen avdelare.
 *
 * ⛔ HELA KORTET ÖPPNAR, OCH TAGGARNA GÅR ÄNDÅ ATT TRYCKA PÅ. En knapp som täcker kortet ligger under innehållet, och innehållet
 * släpper igenom trycket (`pointer-events-none`) utom taggarna och fältet. En knapp runt allt hade gjort taggarnas knappar till
 * knappar i en knapp, och det är ogiltigt och går inte att nå med tangentbordet.
 *
 * ⛔ LJUDET SPELAS PÅ KORTET (lifehub.app#163), men kortet är format som de andra (0.102.0): en liten spelknapp där ikonen står,
 * och längden i metaraden som "1:04". Förut hade ljudet en egen rad med stor knapp och våg, och listan såg ut som två listor.
 * Vågen, hoppen och hastigheten finns i detaljen.
 *
 * ⛔ EN DELAD POST BÄR EN LITEN MARKERING (0.119.0, lifehub.app#356): ordet "Delad" med en länkikon i metaraden. Den som ser listan ska inte
 * behöva öppna en meny för att veta vad som har en publik länk, och ikonen ensam säger det inte.
 *
 * ⛔ NÅLEN OCH STJÄRNAN (0.187.0): en nålad post bär en liten nål före rubriken (ikonen har texten `nalOrd` för skärmläsaren), och med `stjarna` sitter stjärnknappen till höger, före spelknappen. Utan dem ritas kortet som förut.
 *
 * @param {{ onSpelaPaBegaran?: (post: any) => void, nalad?: boolean, nalOrd?: string, stjarna?: { pa: boolean, etikett: string, onVaxla: () => Promise<unknown> } | null, post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }, lage: Adresslage, meny: import("./OpsAtgardsblad.jsx").Atgard[], svep: any[], onOppna: () => void, onMeta: (id: string, meta: { durationMs?: number, peaks?: string }) => void, taggrad: import("react").ReactNode, delad?: boolean, vy?: string, github?: boolean, agare?: string, upptagen?: boolean, dra?: Record<string, any> | null }} props
 */
function BibliotekKort({ post, lage, meny, svep, onOppna, onMeta, taggrad, delad = false, vy = "", github = false, nalad = false, nalOrd = "", stjarna = null, onSpelaPaBegaran, agare = "", upptagen = false, dra = null }) {
  const spelare = useSpelare();
  const farLaddaNed = useContext(NedladdningKontext);
  const ljud = arLjudpost(post);
  const bild = post.typ === "fil" && filSort(post.fil?.mime) === "bild";
  const sprak = useOpsSprak();
  const namn = ljud ? ljudRubrik(post, sprak) : kortRubrik(post);
  const forhands = forhandsText(post);
  // (0.266.0, lifehub.app#988) Ägaren sist på metaraden, som kolumnen Ägare i Finder.
  const meta = agare ? [...kortMeta(post, sprak), agare] : kortMeta(post, sprak);
  const skriverUt = ljud && utskriftLage(post, Date.now()).lage === "pagar";
  // Ljudet bär sin status i metaraden när adressen inte är klar: "Hämtar ljudet." eller felet. Aldrig tyst (regel 5).
  const [spelFel, setSpelFel] = useState("");
  const ljudStatus = ljud && lage.lage !== "klar" && lage.lage !== "pa-begaran" ? (lage.lage === "hamtar" ? ordet(ORD_BIBLIOTEKLISTA, "hamtarLjudet", sprak) : lage.fel || ordet(ORD_BIBLIOTEKLISTA, "ingenAdress", sprak)) : spelFel;
  // I skalet spelar ljudet i skalets spelare, med knappen till höger. Utanför skalet finns ingen spelrad, och kortet har då en egen
  // liten spelare där ikonen står.
  const iSkalet = Boolean(spelare);
  return (
    <OpsSvepRad kort atgarder={svep}>
      <OpsAtgardsblad kort namn={namn} poster={meny}>
        <div
          data-bibliotek-kort={ljud ? "ljud" : bild ? "bild" : post.typ === "fil" ? "dokument" : post.typ}
          data-bibliotek-dragbar={dra && !upptagen ? "" : undefined}
          aria-busy={upptagen || undefined}
          // ⛔ DRA TILL EN PLATS I PANELEN (lifehub.app#988), FRÅN GREPPET SOM PÅ ÄRENDETAVLAN (CP 2026-11-30). `dra` är greppets egenskaper ur `useKortdragning`. Raden
          // är kortet som kopieras och följer pekaren, och den bleknar på sin plats medan den dras (`data-drag-kalla`). Kopian får kortets yta, eftersom ytan annars
          // sitter på svepraden runt omkring.
          data-drag-kort={dra && !upptagen ? post.id : undefined}
          className={cx(
            "relative flex min-w-0 flex-1 items-center gap-3",
            dra && "[&[data-drag-kalla]]:opacity-30 [&[data-drag-skugga]]:rounded-xl [&[data-drag-skugga]]:bg-raised [&[data-drag-skugga]]:p-3",
          )}
        >
          {dra ? (
            // ⛔ GREPPET ÄR INTE EN KNAPP (`useKortdragning`): tangentbord och skärmläsare flyttar med menyn (Flytta till). Det ligger ovanför radens osynliga öppna-knapp
            // (`z-10`, som radens andra knappar), annars tog knappen trycket och ingenting drogs (mätt i Chromium, inte i jsdom).
            <span {...(upptagen ? {} : dra)} data-bibliotek-grepp={upptagen ? undefined : post.id} className={cx("relative z-10 -ml-1 flex w-5 shrink-0 items-center justify-center self-stretch text-ink-muted", upptagen ? "cursor-wait" : "cursor-grab hover:text-ink active:cursor-grabbing")}>
              <IKON_FOR.grepp size={16} aria-hidden="true" />
            </span>
          ) : null}
          {/* ⛔ ETT TRYCK PÅ EN MUSIKLÄNK ÖPPNAR LÅTEN DIREKT (0.128.0, CP 2026-10-20), i en ny flik. Det är en riktig länk och inte en knapp som anropar `window.open`: då fungerar den med
              mellanklick, långtryck och Spotifys egna app (en universell länk i iOS), och en popup-spärr kan inte stoppa den. Detaljen nås ur menyn ("Visa detaljer"). */}
          {oppnasDirekt(post) ? (
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={ordet(ORD_BIBLIOTEKLISTA, "oppnaI", sprak).replace("{namn}", namn).replace("{kalla}", lankKallnamn(postensKalla(post)))}
              data-bibliotek-oppna-direkt=""
              className="absolute inset-0 z-0 cursor-pointer rounded-lg bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          ) : vy ? (
            // (0.193.0, #530) Samma kort för en PDF med appens `oppnaPdf`: `vy` är då PDF-vyns sida (`pdfVyAdress`), och märket säger vilken sort det är.
            // ⛔ ETT TRYCK ÖPPNAR FÖRHANDSTITTEN (0.192.0, cllp/ops-framework#529, CP 2026-11-06: "Ja kör på det."). Förut (0.159.0) öppnade trycket helfönstret i en ny flik, och detaljen nåddes ur menyn.
            // Förhandstitten räcker oftast, man stannar i sammanhanget (taggar, versioner, kommentarer) och ingen flik blir kvar att stänga. Där står Öppna i eget fönster.
            // ⛔ KORTET ÄR FORTFARANDE EN RIKTIG LÄNK TILL HELFÖNSTRET, så att mellanklick, Ctrl- eller Cmd+klick och långtryck öppnar det som förut. Bara ett vanligt klick stoppas och öppnar detaljen.
            // Adressen är appens egen sida för dokumentet (`OpsHtmlVy`), aldrig filen: filen laddas ned (`attachment`), och ritas bara i den avspärrade rutan.
            <a
              href={vy}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={namn}
              onClick={(e) => {
                if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onOppna();
              }}
              {...{ [arPdfDokument(post) ? "data-bibliotek-oppna-pdf" : "data-bibliotek-oppna-html"]: "" }}
              className="absolute inset-0 z-0 cursor-pointer rounded-lg bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          ) : (
            <button
              type="button"
              aria-label={namn}
              onClick={onOppna}
              className="absolute inset-0 z-0 cursor-pointer rounded-lg bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          )}
          {github ? (
            // ⛔ EN FIL I GITHUB HAR EN EGEN IKON (0.186.0): en vanlig länk är jordgloben, och en fil i repot ska inte se ut som en webbadress.
            <span data-bibliotek-ikon="repoDokument" className="pointer-events-none relative flex size-11 shrink-0 items-center justify-center rounded-full bg-typ-lank/15"><IKON_FOR.repoDokument size={20} aria-hidden="true" className="text-typ-lank" /></span>
          ) : post.typ === "lank" ? (
            <span data-bibliotek-ikon="lank" className="pointer-events-none relative flex shrink-0"><LankMark post={post} /></span>
          ) : (
          <span data-bibliotek-ikon={post.typ} className={cx("relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full", ljud && !iSkalet ? "" : "pointer-events-none", plattKlass(post))}>
            {ljud && !iSkalet && lage.lage === "klar" ? (
              <OpsLjudspelare
                liten
                src={lage.adress}
                namn={namn}
                durationMs={post.durationMs}
                peaks={post.peaks}
                styrId={post.id}
                onMeta={(inmata) => onMeta(post.id, inmata)}
                onFel={setSpelFel}
                utanNedladdning={!farLaddaNed}
              />
            ) : bild && lage.lage === "klar" ? (
              <img src={lage.adress} alt="" aria-hidden="true" className="size-11 object-cover" />
            ) : (
              <span aria-hidden="true"><TypIkon post={post} /></span>
            )}
          </span>
          )}
          {/* ⛔ EN KOMPAKT RAD (0.165.0, CP 2026-10-31: "listning i bibliotek lite ful och rörig"): titeln utan filändelse, och under den EN grå rad med typen, storleken och datumet ("HTML · 68 kB · 31 okt."). Typen stod förut
              på en egen rad i versaler, och "Lägg till tagg" stod på varje kort. Taggraden ritas nu bara när posten har taggar; annars nås den ur menyn (`menyFor`, "Lägg till tagg"). */}
          <div className="pointer-events-none relative flex min-w-0 flex-1 flex-col gap-0.5">
            {nalad ? (
              <span className="flex min-w-0 items-center gap-1.5">
                <NalMark nalOrd={nalOrd} />
                <span className="block min-w-0 truncate text-etikett font-medium text-ink">{namn}</span>
              </span>
            ) : (
              <span className="block truncate text-etikett font-medium text-ink">{namn}</span>
            )}
            {upptagen ? <OpsVantar storlek="sm" text={ordet(ORD_BIBLIOTEKLISTA, "vantarSvar", sprak)} /> : null}
            {taggrad}
            {forhands ? <span data-bibliotek-forhands-text="" className="line-clamp-1 text-meta text-ink-secondary wrap-anywhere">{forhands}</span> : null}
            <span data-bibliotek-metarad="" className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-meta text-ink-muted">
              {[kortTyp(post, sprak), ...meta].map((m, i) => (
                <Fragment key={`${i}:${m}`}>
                  {i > 0 ? <span aria-hidden="true">·</span> : null}
                  <span data-bibliotek-typ={i === 0 ? "" : undefined} data-ljud-langd={i > 0 && /^\d+:\d\d$/.test(m) ? "" : undefined}>{m}</span>
                </Fragment>
              ))}
              {delad ? <span aria-hidden="true">·</span> : null}
              {delad ? <span data-bibliotek-delad="" className="inline-flex items-center gap-1"><Link2 size={12} aria-hidden="true" />{listord("delad", sprak)}</span> : null}
              {/* ⛔ UTSKRIFTEN PÅGÅR (0.133.0): läget läses ur posten (`utskriftLage`), så markeringen står kvar också när man gått från detaljen och kommer tillbaka. */}
              {skriverUt ? <span data-bibliotek-skriver-ut="" className="inline-flex items-center gap-1"><OpsSpinner size="sm" decorative />{talkOrd("skriverUt", sprak)}</span> : null}
            </span>
            {ljudStatus ? <span role={lage.lage === "hamtar" ? "status" : "alert"} className={cx("text-meta", lage.lage === "hamtar" ? "text-ink-secondary" : "text-danger")}>{ljudStatus}</span> : null}
          </div>
          {stjarna ? <span className="relative shrink-0"><StjarnKnapp stjarna={stjarna} /></span> : null}
          {ljud && iSkalet && (lage.lage === "klar" || (onSpelaPaBegaran && (lage.lage === "pa-begaran" || lage.lage === "hamtar"))) ? (
            <span className="relative shrink-0">
              <OpsSpelaKnapp
                spar={{
                  id: post.id,
                  namn,
                  src: lage.adress,
                  durationMs: post.durationMs,
                  peaks: post.peaks,
                  onMeta: (m) => onMeta(post.id, m),
                  ...(farLaddaNed ? {} : { laddaNed: false }),
                }}
                {...(lage.lage === "klar" ? {} : { laddar: lage.lage === "hamtar", onSpela: () => onSpelaPaBegaran?.(post) })}
              />
            </span>
          ) : null}
        </div>
      </OpsAtgardsblad>
    </OpsSvepRad>
  );
}

/**
 * Nålen före rubriken på en nålad post (0.187.0). Ikonen är dekor för ögat och texten är för skärmläsaren: en nål utan ord hade varit en bild som bara en seende läser.
 *
 * @param {{ nalOrd: string }} props
 */
function NalMark({ nalOrd }) {
  return (
    <span data-bibliotek-nal="" className="inline-flex shrink-0 items-center text-ink-secondary">
      <IKON_FOR.nal size={14} aria-hidden="true" />
      <span className="sr-only">{nalOrd}</span>
    </span>
  );
}

/**
 * Stjärnknappen (0.187.0): personens egen markering. `aria-pressed` bär läget, namnet bär handlingen ("Stjärnmärk" / "Ta bort stjärnan"), och stjärnan är fylld när den är satt så att läget inte bara sitter i färgen.
 *
 * ⛔ KNAPPEN VÄNTAR (check-vantar): medan anropet pågår ersätts stjärnan av en snurra, knappen är `aria-busy` och spärrad, och ett andra tryck i samma tick gör ingenting (en ref, eftersom två tryck ser samma tillstånd).
 * Felet visas inte här: knappen vet inte var det ska stå, och `OpsBibliotek` ritar det under listan och i detaljen.
 *
 * @param {{ stjarna: { pa: boolean, etikett: string, onVaxla: () => Promise<unknown> } }} props
 */
function StjarnKnapp({ stjarna }) {
  const [vantar, setVantar] = useState(false);
  const pagar = useRef(false);
  const monterad = useRef(true);
  useEffect(() => {
    monterad.current = true;
    return () => {
      monterad.current = false;
    };
  }, []);
  function tryck() {
    if (pagar.current) return undefined;
    pagar.current = true;
    setVantar(true);
    return Promise.resolve(stjarna.onVaxla()).finally(() => {
      pagar.current = false;
      if (monterad.current) setVantar(false);
    });
  }
  return (
    <button
      type="button"
      aria-pressed={stjarna.pa}
      aria-label={stjarna.etikett}
      aria-busy={vantar}
      disabled={vantar}
      data-bibliotek-stjarna={stjarna.pa ? "pa" : "av"}
      onClick={tryck}
      className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-transparent text-ink-secondary hover:bg-accent-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed"
    >
      {vantar ? <OpsSpinner size="sm" decorative /> : <IKON_FOR.stjarna size={18} aria-hidden="true" className={stjarna.pa ? "fill-current text-accent" : undefined} />}
    </button>
  );
}

/**
 * Nålen och stjärnan i detaljhuvudet (0.187.0), före menyn.
 *
 * @param {{ nalad: boolean, nalOrd: string, stjarna: { pa: boolean, etikett: string, onVaxla: () => Promise<unknown> } | null }} props
 */
function Markering({ nalad, nalOrd, stjarna }) {
  if (!nalad && !stjarna) return null;
  return (
    <span data-bibliotek-markering="" className="flex shrink-0 items-center gap-1">
      {nalad ? <NalMark nalOrd={nalOrd} /> : null}
      {stjarna ? <StjarnKnapp stjarna={stjarna} /> : null}
    </span>
  );
}

/**
 * Ikonen i detaljhuvudet, samma färg som på kortet. En bild fyller en ruta.
 *
 * @param {{ post: { typ: string, url?: string, kalla?: string, bild?: string, fil?: { mime?: string, sokvag?: string } }, bildAdress?: string }} props
 */
function PostMark({ post, bildAdress = "" }) {
  // ⛔ EN SPARAD LÄNK VISAR SIN KÄLLA OCH SITT OMSLAG (0.128.0), som kortet. En ny länk (ingen adress än) och en vanlig länk är jordgloben som förut.
  if (post.typ === "lank" && typeof (/** @type {any} */ (post)).url === "string" && /** @type {any} */ (post).url !== "") return <LankMark post={/** @type {any} */ (post)} />;
  const bild = post.typ === "fil" && filSort(post.fil?.mime) === "bild";
  const adress = bild ? bildAdress : "";
  return (
    <span data-bibliotek-ikon={post.typ} className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-raised" aria-hidden="true">
      {adress ? <img src={adress} alt="" className="size-10 object-cover" /> : <TypIkon post={post} />}
    </span>
  );
}

/**
 * "+ Ny" bredvid sökfältet. Under Alla ett val mellan typerna, under en typ den typen direkt.
 *
 * ⛔ AVTRYCKAREN ÄR INTE EN `OpsButton` (`NY_KLASS`): Radix `Popover.Trigger` ritar sitt eget
 * `<button>`, och `OpsButton` har ingen `forwardRef`. Samma skäl som plusset i `OpsAppShell`.
 *
 * Under Alla heter inspelningsraden "Spela in ljud" (0.133.0; hette "Röstinspelning"). Den öppnar modulens inspelare, inte en rad i listan.
 *
 * Under Bilder och Dokument skapas en fil (0.102.0): bild eller dokument avgörs av filen, inte av fliken.
 *
 * ⛔ UNDER LJUD ÄR "+ NY" EN UPPLADDNING FÖRST (0.133.0, CP 2026-10-20: "Jag kan inte ladda upp en inspelning ... Ny-menyn skall leda till att man
 * laddar upp en inspelning, inte att man skall spela in."). Menyn har två rader i den ordningen: "Ladda upp ljudfil" och "Spela in". Utan mottagare för
 * inspelningar (`erbjudRost` falsk) finns bara uppladdningen, och då är den knappen direkt, utan meny. Filfältet ligger UTANFÖR menyn: menyn stängs
 * när raden trycks och tar sitt innehåll med sig, och ett filfält som lämnat DOM:en får aldrig sin `change`.
 *
 * ⛔ UTAN MOTTAGARE FINNS INGEN RÖSTINSPELNING ATT ERBJUDA (`erbjudRost`, cllp/ops-framework#391): raden i menyn ritas inte. Förut ritades ingen knapp
 * alls under Ljud, och det är därför uppladdning saknades.
 *
 * `rader` är appens egna rader, sist i menyn under Alla. `iTomRuta` är knappen i det tomma biblioteket: sidans huvudknapp, med `onLaddaUpp` först i menyn (cllp/lifehub.app#1866).
 *
 * @param {{ flik: Exclude<Flik, "stjarna">, onSkapa: (typ: "anteckning" | "lank" | "fil" | "lista") => void, onRost: () => void, erbjudRost: boolean, onLaddaUppLjud: (fil: File) => void, rader?: ReadonlyArray<{ id: string, etikett: string, ikon?: import("react").ReactNode, onValj: () => void }>, iTomRuta?: boolean, onLaddaUpp?: () => void }} props
 */
function NyKnapp({ flik, onSkapa, onRost, erbjudRost, onLaddaUppLjud, rader = [], iTomRuta = false, onLaddaUpp }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_BIBLIOTEKLISTA} */ k) => ordet(ORD_BIBLIOTEKLISTA, k, sprak);
  const [oppen, setOppen] = useState(false);
  const ljudFalt = useRef(/** @type {HTMLInputElement | null} */ (null));
  const innehall = (
    <>
      <IKON_FOR.skapa size={16} aria-hidden="true" />
      <span>{o("ny")}</span>
    </>
  );
  if (flik === "ljud") {
    const falt = (
      <input
        ref={ljudFalt}
        type="file"
        accept={LJUDFIL_ACCEPT}
        aria-label={o("laddaUppLjudfil")}
        className="hidden"
        onChange={(e) => {
          const vald = e.target.files?.[0] ?? null;
          // Värdet nollas så att samma fil går att välja igen efter ett fel.
          e.target.value = "";
          if (vald) onLaddaUppLjud(vald);
        }}
      />
    );
    if (!erbjudRost) {
      return (
        <>
          <button type="button" aria-label={o("laddaUppLjudfil")} onClick={() => ljudFalt.current?.click()} className={NY_KLASS}>
            <IKON_FOR.laddaUpp size={16} aria-hidden="true" />
            <span>{o("laddaUpp")}</span>
          </button>
          {falt}
        </>
      );
    }
    return (
      <>
        <Popover.Root open={oppen} onOpenChange={setOppen}>
          <Popover.Trigger aria-label={o("nyttLjud")} aria-haspopup="menu" className={NY_KLASS}>
            {innehall}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="end" sideOffset={4} className={cx("z-(--z-dropdown) min-w-44 p-1 max-h-(--radix-popover-content-available-height) overflow-y-auto overscroll-contain", radBehallare())}>
              <div role="menu" aria-label={o("nyttLjud")}>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOppen(false);
                    ljudFalt.current?.click();
                  }}
                  className={radKlass({ stor: true })}
                >
                  <span aria-hidden="true" className="flex shrink-0 items-center text-ink-secondary [&_svg]:size-4">
                    <IKON_FOR.laddaUpp size={16} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{o("laddaUppLjudfil")}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOppen(false);
                    onRost();
                  }}
                  className={radKlass({ stor: true })}
                >
                  <span aria-hidden="true" className="flex shrink-0 items-center text-ink-secondary [&_svg]:size-4">
                    <Mic size={16} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{o("spelaIn")}</span>
                </button>
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        {falt}
      </>
    );
  }
  if (flik !== "alla") {
    const typ = flik === "bild" ? "fil" : flik;
    return (
      <button type="button" aria-label={o(`ny_${typ}`)} onClick={() => onSkapa(typ)} className={NY_KLASS}>
        {innehall}
      </button>
    );
  }
  const val = [
    ...(onLaddaUpp ? [{ id: "ladda-upp", etikett: o("laddaUpp"), ikon: <IKON_FOR.laddaUpp size={16} />, onValj: onLaddaUpp }] : []),
    ...BIBLIOTEKTYPER.map((typ) => ({
      id: typ,
      etikett: o(`typ_${typ}`),
      ikon: typ === "anteckning" ? <FileText size={16} /> : typ === "lank" ? <Globe size={16} /> : typ === "lista" ? <ListIkon size={16} /> : <FilIkon size={16} />,
      onValj: () => onSkapa(typ),
    })),
    ...(erbjudRost ? [{ id: "rost", etikett: o("spelaInLjud"), ikon: <Mic size={16} />, onValj: onRost }] : []),
    ...rader,
  ];
  return (
    <Popover.Root open={oppen} onOpenChange={setOppen}>
      <Popover.Trigger aria-label={o("nyPost")} aria-haspopup="menu" className={iTomRuta ? knappKlass({ variant: "primary" }) : NY_KLASS}>
        {innehall}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align={iTomRuta ? "center" : "end"} sideOffset={4} className={cx("z-(--z-dropdown) min-w-44 p-1 max-h-(--radix-popover-content-available-height) overflow-y-auto overscroll-contain", radBehallare())}>
          <div role="menu" aria-label={o("nyPost")}>
            {val.map((v) => (
              <button
                key={v.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOppen(false);
                  v.onValj();
                }}
                className={radKlass({ stor: true })}
              >
                <span aria-hidden="true" className="flex shrink-0 items-center text-ink-secondary [&_svg]:size-4">{v.ikon}</span>
                <span className="min-w-0 flex-1 truncate">{v.etikett}</span>
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/**
 * Filnamnet i detaljen, som text.
 *
 * ⛔ FILNAMNET ÄR ALDRIG EN LÄNK TILL LAGRINGEN (0.228.0, cllp/lifehub.app#765). CP 2026-11-14: "Jag kan inte se att jag får upp en karta. Bara json från firebase storage." Filnamnet var
 * `<a href={adress}>`, och adressen är lagringens, med sin token. Ett tryck öppnade rå JSON i en ny flik, och ett långtryck gav Kopiera länkadress: en adress som öppnar filen för vem som helst.
 * Sedan 0.190.0 (cllp/ops-framework#560) var den text bara när gruppen stängt av nedladdningen. Nu är den alltid text, och filen nås genom Ladda ned (`LaddaNedLank`), som sparar den utan att
 * adressen ritas. Det som visas i sidan (karta, text, PDF, HTML-rutan, video, bild, ljud) står kvar.
 *
 * @param {{ children: any }} props
 */
function Filnamn({ children }) {
  return <span data-bibliotek-filnamn="" className="min-w-0 break-words text-etikett text-ink-secondary">{children}</span>;
}

/**
 * ⛔ LADDA NED FÖR VARJE FIL I DETALJEN (lifehub.app QA 2026-11-01): sedan 0.102.0 står nedladdningen i detaljen och inte i menyn. Knappen sparar filen via `sparaSomFil`
 * (lib/sparaFil.js, 0.175.0), eftersom `download` ignoreras mot en annan origin.
 *
 * ⛔ EN KNAPP, INTE EN LÄNK (0.228.0, cllp/lifehub.app#765). Förut var den `<a href={adress}>`, och `sparaSomFil` gick bara när appen gav `hamta`: utan den, och för HTML-dokumentet, var den
 * lagringens adress att trycka på. Nu hämtas byten med appens `hamta` och `sokvag`, och utan dem ur adressen Biblioteket redan har (`lasFilbytes`, samma väg som PDF-vyn), så adressen ritas aldrig.
 * Går hämtningen fel öppnar `sparaSomFil` adressen som förut, så ingen förlorar vägen till filen. Ett HTML-dokument sparas samma väg: `sparaSomFil` tvingar typen till
 * `application/octet-stream`, så det kan bara sparas och aldrig ritas i appens origin.
 * (cllp/lifehub.app#1842) `val`: filen hör till ett verktyg, som gör den fil som sparas i stunden (`exportera` på `bibliotek.visare`).
 * @param {{ adress?: string, namn: string, hamta?: (sokvag: string) => Promise<Blob>, sokvag?: string, val?: import("../lib/visare.js").Visarval | null }} props */
function LaddaNedLank({ adress, namn, hamta, sokvag, val = null }) {
  const sprak = useOpsSprak();
  const far = useContext(NedladdningKontext);
  const kanHamta = typeof hamta === "function" && Boolean(sokvag);
  // ⛔ GRUPPEN HAR STÄNGT AV NEDLADDNING (0.190.0): ingen knapp. Filen visas fortfarande där den kan visas (rutan, spelaren).
  if (!far) return null;
  if (!kanHamta && !adress) return null;
  const spara = () => {
    if (typeof hamta === "function" && sokvag) void sparaMedVisare({ val, hamta, sokvag, namn, adress });
    else if (adress) void sparaMedVisare({ val, hamta: lasFilbytes, sokvag: adress, namn, adress });
  };
  return (
    <button type="button" data-bibliotek-ladda-ned="" className={knappKlass({ variant: "secondary", size: "sm" })} onClick={spara}>
      {ordet(ORD_BIBLIOTEKLISTA, "laddaNed", sprak)}
    </button>
  );
}

/** @param {{ adress?: string, namn: string, hamta?: (sokvag: string) => Promise<Blob>, sokvag?: string, val?: import("../lib/visare.js").Visarval | null, children: any }} props */
function FilMedLaddaNed({ adress, namn, hamta, sokvag, val = null, children }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
      {children}
      <LaddaNedLank adress={adress} namn={namn} hamta={hamta} sokvag={sokvag} val={val} />
    </div>
  );
}

/** Ritar ett verktyg filens typ, och finns verktyget i gruppen? @param {ReadonlyArray<import("../lib/visare.js").Visare>} visare @param {{ fil?: { mime?: string } | null }} post */
function harRitare(visare, post) {
  const val = valjVisare(visare, post?.fil?.mime);
  return Boolean(val?.egen && !val.visare.borttaget);
}

/**
 * Bild öppnas i förhandsvisning, en PDF i appens egen vy (0.193.0), övrigt i ny flik. Utan adress sägs det.
 *
 * @param {{ post: { id?: string, typ?: string, rubrik?: string, skapad?: number, skapadAv?: unknown, durationMs?: number, peaks?: string, fil?: { namn?: string, mime?: string, byte?: number, sokvag?: string } }, lage: Adresslage, kopplad: boolean, onLjus?: (adress: string) => void, onMeta?: (id: string, meta: { durationMs?: number, peaks?: string }) => void, onRadera?: () => void, hamtaFil?: (sokvag: string) => Promise<Blob>, handelseImport?: import("./KalenderImport.jsx").HandelseImport, sparaFil?: (fil: File) => unknown, befintliga?: ReadonlyArray<{ namn: string, byte: number }>, sparaRitningskontroll?: (kontroll: { postId: string, nr: number, sokvag: string, rapport: { sida: number, fel: string[] }[] }) => unknown, htmlVy?: string, pdfVy?: string, versioner?: { lista: (post: any) => Promise<unknown>, hamtaVersion?: (post: any, nr: number) => Promise<any>, aterstall?: (post: any, nr: number, fran: number) => Promise<unknown>, nyVersion?: (post: any, fil: File, fran: number) => Promise<unknown>, kanAndra: boolean } }} props
 */
function FilVisning({ post, lage, kopplad, onLjus, onMeta, onRadera, hamtaFil, handelseImport, sparaFil, befintliga, sparaRitningskontroll, versioner, htmlVy = "", pdfVy = "" }) {
  const spelare = useSpelare();
  const farLaddaNed = useContext(NedladdningKontext);
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_BIBLIOTEKLISTA} */ k) => ordet(ORD_BIBLIOTEKLISTA, k, sprak);
  const sort = filSort(post.fil?.mime);
  const val = useVisare(post.fil?.mime);
  /*
   * ══ ⛔ SPELA-LÄNKEN (0.234.0, cllp/lifehub.app#860, L4) ══════════════════════════════════════════════════════════════════════
   * CP 2026-11-16 ville ha "länkar direkt till kanske att spela upp en låt". Med `spela=1` (och `post=<id>`) i adressen startar detaljen
   * spåret i skalets spelare så snart adressen är klar, en gång, och tar bort parametern ur adressen så att en omladdning inte startar
   * låten igen. Säger webbläsaren nej (`NotAllowedError`) står en uppmaning med `role="alert"` och Spela får fokus: en avvisad start får
   * inte se ut som en tyst knapp (regel 5). Utanför skalet (ingen spelare) startar inget, och adressen lämnas.
   */
  const ljudAdress = lage.lage === "klar" ? lage.adress : "";
  const ljudSpar = useMemo(() => {
    const id = post.id || "";
    return { id, namn: ljudRubrik(post, sprak), src: ljudAdress, durationMs: post.durationMs, peaks: post.peaks, onMeta: id && onMeta ? (/** @type {any} */ m) => onMeta(id, m) : undefined, ...(farLaddaNed ? {} : { laddaNed: false }) };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- spåret är posten och adressen; `onMeta` byts vid varje ritning hos appen.
  }, [post.id, post.rubrik, post.durationMs, post.peaks, ljudAdress, farLaddaNed]);
  const [spelaBlockerad, setSpelaBlockerad] = useState(false);
  const spelaStartadFor = useRef("");
  const kontroller = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => {
    const id = post.id || "";
    if (!spelare || sort !== "ljud" || !ljudAdress || !id || spelaStartadFor.current === id) return;
    if (typeof window === "undefined" || !spelaBegard(window.location.search, id)) return;
    spelaStartadFor.current = id;
    const start = spelare.spela(ljudSpar);
    try {
      window.history.replaceState(window.history.state, "", utanSpela(`${window.location.pathname}${window.location.search}${window.location.hash}`));
    } catch {
      /* en adress som inte går att skriva om startar på nytt vid en omladdning; spelningen här påverkas inte */
    }
    void start.then((r) => {
      if (!r.startad && r.fel === "blockerad") setSpelaBlockerad(true);
    });
  }, [spelare, sort, ljudAdress, post.id, ljudSpar]);
  const blockeradNu = spelaBlockerad && !(spelare?.spelar && spelare.spar?.src === ljudAdress);
  useEffect(() => {
    if (blockeradNu) /** @type {HTMLElement | null | undefined} */ (kontroller.current?.querySelector("[data-spela-knapp]"))?.focus();
  }, [blockeradNu]);
  const namn = post.fil?.namn ?? o("typ_fil");
  const rad = `${namn}${filStorlek(post.fil?.byte) ? ` · ${filStorlek(post.fil?.byte)}` : ""}`;
  // ⛔ EN AVBRUTEN UPPLADDNING SÄGER DET OCH ERBJUDER RADERA (granskningen av PR 408), för den som får radera posten. Den raderar via
  // postens egen meny-rad (`menyFor`), så behörigheten är densamma som där.
  if (lage.lage === "avbruten") {
    return (
      <div data-bibliotek-fil="" data-bibliotek-avbruten="" className="flex flex-col items-start gap-2">
        <p role="status">{lage.fel}</p>
        {onRadera ? <OpsButton variant="secondary" size="sm" onClick={onRadera}>{o("radera")}</OpsButton> : null}
      </div>
    );
  }
  if (lage.lage === "hamtar") {
    return <div data-bibliotek-fil=""><OpsVantar text={o("hamtarFilen")} /></div>;
  }
  if (lage.lage !== "klar") {
    const text = lage.fel || (kopplad ? `${o("ingenAdress")} ${rad}` : rad);
    return (
      <p role={lage.fel ? "alert" : "status"} data-bibliotek-fil="">
        {text}
      </p>
    );
  }
  const adress = lage.adress;
  // ⛔ PLATSEN FRÅGAS FÖRST (`bibliotek.visare`, cllp/lifehub.app#1842): en fil av ett verktygs egen typ ritas av verktyget, med den kod som finns just då. Är verktyget borttaget står det, och filen ligger kvar.
  // Ladda ned gör filen i stunden (`exportera`). Med `oppnaHtml` finns samma väg till ett eget fönster som för ett HTML-dokument.
  if (val?.egen && post.fil?.sokvag) {
    const hamta = typeof hamtaFil === "function" ? hamtaFil : () => lasFilbytes(adress);
    return (
      <div data-bibliotek-fil="" data-bibliotek-visare={val.visare.modulId} className="flex min-w-0 flex-col gap-2">
        <Filvisare val={val} hamta={hamta} sokvag={post.fil.sokvag} namn={namn} fonster={htmlVy} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamta} sokvag={post.fil.sokvag} val={val}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
        {versioner ? <BibliotekHtmlVersionerLat key={post.id} post={post} {...versioner} visare={val} /> : null}
      </div>
    );
  }
  if (sort === "bild") {
    return (
      <button type="button" aria-label={o("forhandsvisa").replace("{namn}", post.rubrik ?? namn)} data-bibliotek-forhands="" onClick={() => onLjus?.(adress)} className="w-fit">
        <img src={adress} alt={post.rubrik ?? namn} className="max-h-48 rounded-sm object-contain" />
      </button>
    );
  }
  if (sort === "ljud") {
    const rubrik = ljudRubrik(post, sprak);
    const id = post.id || "";
    // ⛔ I SKALET ÄR DETALJENS SPELARE SKALETS (0.102.0): vågen och kontrollerna styr spelraden, så ljudet spelar vidare när man
    // går tillbaka till listan. Utanför skalet spelar posten själv, som förut.
    if (spelare) {
      return (
        <div ref={kontroller} className="flex w-full min-w-0 flex-col gap-2">
          {blockeradNu ? (
            <p role="alert" data-spela-blockerad="" className="m-0 text-etikett font-medium text-ink">
              {o("spelaBlockerad")}
            </p>
          ) : null}
          <OpsSpelarKontroller spar={ljudSpar} />
        </div>
      );
    }
    return (
      <OpsLjudspelare
        src={adress}
        namn={rubrik}
        visaNamn={false}
        durationMs={post.durationMs}
        peaks={post.peaks}
        styrId={id}
        onMeta={id && onMeta ? (meta) => onMeta(id, meta) : undefined}
        utanNedladdning={!farLaddaNed}
      />
    );
  }
  if (sort === "video") {
    // ⛔ EN VANLIG `<video controls playsinline>` UTAN EGEN SPELARE (CP 2026-10-19, cllp/lifehub.app#358). `playsInline` så att iPhone spelar
    // i sidan och inte tvingar helskärm. `preload="metadata"` hämtar bara första bilden och längden: en fil på 100 MB laddas inte ner av att
    // posten öppnas. Länken under är utvägen när webbläsaren inte kan avkoda filen (en iPhone-film i HEVC i en webbläsare utan stöd): då syns
    // en svart ruta, och utan länken finns ingenstans att gå.
    //
    // ⛔ TELEFONENS EGEN SPELARE ÄR ETT MEDVETET UNDANTAG FRÅN REGELN OM WEBBLÄSARENS KONTROLLER (CP 2026-10-20, beslut på cllp/lifehub.app#358). Regeln (`check-webblasarkontroller`)
    // säger att inget ostylat från webbläsaren får synas: väljare, datum, filfält. Videons `controls` är undantaget, och skälet är CP:s: på en iPhone öppnar spelaren i helskärm med rätt
    // kontroller (spola, volym, AirPlay, bild-i-bild, undertexter), och en egen spelare ovanpå en `<video>` kan inte ge det. Den publika sidan (`OpsDelad`) har en egen spelare, och
    // det är en skillnad vi känner till och tål: en bibliotekspost ser du som medlem på din egen telefon, en delad länk öppnas av vem som helst i vilken webbläsare som helst.
    // Vakten fäller inte `<video controls>` i dag (den läser bara väljare, datum, färg, fil och reglage), så den behöver inget undantag, men skulle den få en regel för video
    // är det här raden som ska stå som undantag, med det här skälet.
    return (
      <div data-bibliotek-fil="" className="flex flex-col gap-2">
        <video data-bibliotek-video="" src={adress} controls playsInline preload="metadata" aria-label={post.rubrik ?? namn} className="block h-auto max-h-96 w-full rounded-lg bg-sunken" />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // ⛔ EN PDF RITAS I APPENS EGEN VY (0.193.0, cllp/ops-framework#530, CP 2026-11-06: "Det är inte så bra att det står firebase storage mm när man presenterar."), med sidor, zoom, Presentera och Ladda ned i en rad.
  // Förut var filnamnet en länk till lagringens adress, och webbläsarens visare ritade filen med adressen i adressfältet. Nu hämtas byten och ritas av pdf.js (`OpsPdfVisningLat`), och adressen syns ingenstans.
  // Byten hämtas med appens `hamtaFil` (inloggningen). Utan den (gästens bibliotek, där servern ger en signerad adress för en fil som visas) ur den adress Biblioteket redan har (`lasFilbytes`, i datalagret).
  // Ladda ned följer spärren (`NedladdningKontext`): gästen får presentera, men ingen Ladda ned när gruppen stängt av den.
  if (arPdfMime(post.fil?.mime)) {
    const hamtaPdf = typeof hamtaFil === "function" ? hamtaFil : () => lasFilbytes(adress);
    return (
      <div data-bibliotek-fil="" data-bibliotek-pdf="" className="flex min-w-0 flex-col gap-2">
        <OpsPdfVisningLat hamta={hamtaPdf} sokvag={post.fil?.sokvag || adress} namn={post.fil?.namn ?? namn} fonster={pdfVy || undefined} laddaNed={farLaddaNed} />
      </div>
    );
  }
  // ⛔ ETT HTML-DOKUMENT RITAS I EN AVSPÄRRAD RUTA (0.156.0, cllp/ops-framework#472), aldrig som en länk som öppnar sidan och aldrig i appens ursprung: se `OpsHtmlDokument`. Ladda ned under är
  // den enda väg när rutan inte kan visa dokumentet. Utan `hamtaFil` finns ingen ruta, bara nedladdningen. (0.228.0, #765) Ladda ned är en knapp som sparar byten (`sparaSomFil`), inte lagringens länk.
  // ⛔ VERSIONSRADEN (0.158.0) ritas bara här, för ett HTML-dokument, och bara när appen ger `htmlVersioner`. Den kräver inte `hamtaFil`: utan den är dokumentet en nedladdning, men historiken går ändå att läsa.
  // ⛔ MED `oppnaHtml` (0.159.0, CP 2026-10-30: "de skulle gå att öppna direkt i ett fönster. Inte ladda ner så.") ÖPPNAR FILNAMNET HELFÖNSTERVYN i ett nytt fönster eller en ny flik, och nedladdningen är ett eget val bredvid ("Ladda ned").
  // Förut var filnamnet själva nedladdningen. Utan `oppnaHtml` är raden oförändrad. Sedan 0.228.0 (#765) bär `Ladda ned` ingen adress alls: den är en knapp som sparar byten.
  // ⛔ ETT VERKTYGS ÄLDRE FIL (cllp/lifehub.app#1842): en HTML-fil som verktyget självt gjort ritas av verktyget (`tolkar` på `bibliotek.visare`). Alla andra ritas som förut, ur samma hämtning.
  if ((typeof hamtaFil === "function" || versioner || htmlVy) && arHtmlMime(post.fil?.mime) && post.fil?.sokvag) {
    const { sokvag } = post.fil;
    const dokumentet = (/** @type {(sokvag: string) => Promise<Blob>} */ hamta) => <OpsHtmlDokumentLat hamta={hamta} sokvag={sokvag} namn={post.fil?.namn ?? namn} skapadAv={post.skapadAv} fonster={htmlVy || undefined} />;
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        {typeof hamtaFil !== "function" ? null : val ? <Filvisare val={val} hamta={hamtaFil} sokvag={sokvag} namn={post.fil.namn ?? namn} fonster={htmlVy} reserv={dokumentet} /> : dokumentet(hamtaFil)}
        {/* ⛔ MED RUTAN STÅR ÖPPNA I EGET FÖNSTER I DESS VERKTYGSRAD (0.192.0, #529), och filnamnet är bara text bredvid Ladda ned: två länkar till samma fönster hade varit två svar på samma fråga.
            Utan rutan (ingen `hamtaFil`) var filnamnet förut lagringens nedladdningslänk. Sedan 0.228.0 (#765) är det text, och Ladda ned står bredvid (`LaddaNedLank`). */}
        {htmlVy && typeof hamtaFil === "function" ? (
          <FilMedLaddaNed adress={adress} namn={post.fil.namn ?? namn} hamta={hamtaFil} sokvag={post.fil.sokvag} val={val}>
            <Filnamn>{rad}</Filnamn>
          </FilMedLaddaNed>
        ) : htmlVy ? (
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            <a href={htmlVy} target="_blank" rel="noopener noreferrer" data-bibliotek-oppna-html="" className="inline-flex min-h-11 min-w-0 max-w-full items-center gap-1.5 text-etikett text-accent underline underline-offset-2 md:min-h-8">
              <span className="min-w-0 break-words">{rad}</span>
              <ExternalLink size={14} aria-hidden="true" className="shrink-0" />
              <span className="sr-only">{o("oppnasIFonster")}</span>
            </a>
            <LaddaNedLank adress={adress} namn={post.fil.namn ?? namn} hamta={hamtaFil} sokvag={post.fil.sokvag} val={val} />
          </div>
        ) : (
          <FilMedLaddaNed adress={adress} namn={post.fil.namn ?? namn} hamta={hamtaFil} sokvag={post.fil.sokvag} val={val}>
            <Filnamn>{rad}</Filnamn>
          </FilMedLaddaNed>
        )}
        {versioner ? <BibliotekHtmlVersionerLat key={post.id} post={post} {...versioner} visare={val} /> : null}
      </div>
    );
  }
  // EN XML-FIL VISAS TOLKAD (cllp/lifehub.app#884): en e-faktura i Peppol BIS 3 som faktura eller kreditnota, annan XML med indrag, och allt som text. Om filen är en
  // faktura avgör rotelementet när den läses, inte namnet. Vad som är en XML-fil avgör `arXmlfil`. Ladda ned står kvar under.
  if (typeof hamtaFil === "function" && arXmlfil(post) && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <XmlForhandsvisningLat hamta={hamtaFil} sokvag={post.fil.sokvag} namn={post.rubrik ?? namn} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // EN RITNING RITAS LIVE I SKISSRAMVERKETS STIL (cllp/lifehub.app#989, steg 2): en `.skiss.json` är specen, och bilden ritas ur den med samma kod som PNG och PDF.
  // Före kartan, SIE, textgrenen och JSON:en, eftersom en ritning annars hade visats som text: en äldre ritning har typen `application/json`, och kartans grind (`arKartfil`) svarar
  // "läs innehållet först" för den. Vad som är en ritning avgör `arRitning`. Ladda ned står kvar under: det är specen.
  // VERSIONSRADEN (steg 3) står under, som för ett HTML-dokument, när appen ger `htmlVersioner` och ritningen har typen `RITNING_MIME`. En ritning från före steg 3 (`application/json`) har inga versioner.
  // QA-RAPPORTEN SPARAS PÅ DEN NUVARANDE VERSIONEN (steg 3c), när appen ger `sparaRitningskontroll`: här är det postens nuvarande fil som ritas, och historikens äldre versioner ritas i
  // versionsraden utan den. En ritning från före versionerna har ingen version att spara på (`nuvarandeVersion` gäller bara versionerade typer), och servern hade nekat den.
  if ((typeof hamtaFil === "function" || versioner) && arRitning(post) && post.fil?.sokvag) {
    const ritfil = post.fil.sokvag;
    const postId = post.id;
    const onKontroll =
      typeof sparaRitningskontroll === "function" && typeof postId === "string" && arVersioneratMime(post.fil.mime)
        ? (/** @type {{ sida: number, fel: string[] }[]} */ rapport) => sparaRitningskontroll({ postId, nr: nuvarandeVersion(post).nr, sokvag: ritfil, rapport })
        : undefined;
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        {typeof hamtaFil === "function" ? <RitningForhandsvisningLat hamta={hamtaFil} sokvag={ritfil} namn={post.rubrik ?? namn} skapadAv={post.skapadAv} onKontroll={onKontroll} /> : null}
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
        {versioner && arVersioneratMime(post.fil?.mime) ? <BibliotekHtmlVersionerLat key={post.id} post={post} {...versioner} /> : null}
      </div>
    );
  }
  // ⛔ EN GEOJSON-FIL VISAS SOM KARTA (0.224.0, cllp/lifehub.app#765 skiva 1), när appen ger `hamtaFil`: samma väg som textfilen nedan, med Ladda ned under som utvägen.
  // ⛔ VAD SOM ÄR EN KARTA AVGÖR `arKartfil` (0.228.0, CP 2026-11-14: "Bara json från firebase storage."). Förut bara exakt `application/geo+json`, så en `.geojson` som sades vara `application/json`
  // och en `.json` med GeoJSON i fick filnamnet som länk till lagringen. Nu räcker ändelsen, och för en `.json` läser `KartaForhandsvisning` innehållet: GeoJSON ritas som karta, annan JSON som text.
  // Utan `hamtaFil` är den en fil med Ladda ned.
  const kartfil = arKartfil(post);
  if (typeof hamtaFil === "function" && kartfil !== false && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <KartaForhandsvisning hamta={hamtaFil} sokvag={post.fil.sokvag} post={post} namn={post.rubrik ?? namn} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // ⛔ EN SIE-FIL VISAS TOLKAD (0.268.0, cllp/lifehub.app#884): företaget, räkenskapsåret, resultat, balans och verifikationer, i stället för råa #TRANS-rader. Före textgrenen, eftersom en
  // `.se` som en webbläsare kallade `text/plain` annars hade blivit text. Vad som är en SIE-fil avgör `arSieFil`. Ladda ned står kvar under.
  if (typeof hamtaFil === "function" && arSieFil(post) && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <SieForhandsvisningLat hamta={hamtaFil} sokvag={post.fil.sokvag} namn={post.rubrik ?? namn} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // ⛔ ETT SPARAT MEJL VISAS TOLKAT (0.270.0, cllp/lifehub.app#884 punkt 4): rubrikerna, texten och bilagornas namn, som text och aldrig som HTML. Vad som är ett mejl avgör `arMejlfil`.
  if (typeof hamtaFil === "function" && arMejlfil(post) && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <MejlfilForhandsvisningLat hamta={hamtaFil} sokvag={post.fil.sokvag} namn={post.rubrik ?? namn} sparaFil={sparaFil} befintliga={befintliga} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // ⛔ ETT ZIP-ARKIV VISAR SITT INNEHÅLL (cllp/lifehub.app#884 punkt 7): filerna med sökväg och storlek, ur förteckningen och utan att något packas upp. Vad som är ett arkiv avgör `arZipfil`.
  if (typeof hamtaFil === "function" && arZipfil(post) && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <ZipForhandsvisningLat hamta={hamtaFil} sokvag={post.fil.sokvag} namn={post.rubrik ?? namn} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // ⛔ ETT OFFICE-DOKUMENT VISAS TOLKAT (0.277.0, cllp/lifehub.app#884): Excel som blad i tabell, Word som text med rubriker och PowerPoint bild för bild, som text och aldrig som HTML.
  // Vad som är vad avgör `officefilSort`. Ladda ned står kvar under: det är originalet.
  const officefil = officefilSort(post);
  if (typeof hamtaFil === "function" && officefil && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <OfficeForhandsvisningLat hamta={hamtaFil} sokvag={post.fil.sokvag} namn={post.rubrik ?? namn} sort={officefil} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // ⛔ ETT iWORK-DOKUMENT VISAR SIN EGEN FÖRHANDSVISNING (0.298.0, cllp/lifehub.app#884 punkt 3): PDF:en eller bilden som Pages, Numbers eller Keynote sparade i filen. Innehållet
  // (Apples binära IWA-format) läses inte. Den kan stå efter zip-grenen: `arZipfil` svarar nej för iWork-typerna. Vad som är vad avgör `iworkfilSort`. Ladda ned står kvar under.
  const iworkfil = iworkfilSort(post);
  if (typeof hamtaFil === "function" && iworkfil && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <IworkForhandsvisningLat hamta={hamtaFil} sokvag={post.fil.sokvag} namn={post.rubrik ?? namn} sort={iworkfil} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // ⛔ EN KALENDERFIL ELLER KONTAKTFIL VISAS TOLKAD (0.269.0, cllp/lifehub.app#884 punkt 5): händelserna och kontakterna i en tabell. Import bara när appen ger `handelseImport`. Vad som är vad avgör `kalenderfilSort`.
  const kalenderfil = kalenderfilSort(post);
  if (typeof hamtaFil === "function" && kalenderfil && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <KalenderfilForhandsvisningLat hamta={hamtaFil} sokvag={post.fil.sokvag} namn={post.rubrik ?? namn} sort={kalenderfil} handelseImport={handelseImport} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  // ⛔ EN TEXTFIL VISAS SOM TEXT (0.153.0, ops-framework#460 punkt 3), när appen ger ett sätt att hämta byten (`hamtaFil`). Länken står kvar under: den är utvägen när texten inte går att visa.
  // ⛔ EN MARKDOWNFIL (0.209.0, cllp/lifehub.app#706) GÅR SAMMA VÄG och ritas som markdown: det är en .md som var för lång för en anteckning, och den läses men redigeras inte.
  const textMime = normaliseraMime(post.fil?.mime);
  if (typeof hamtaFil === "function" && (textMime === "text/plain" || textMime === "text/markdown") && post.fil?.sokvag) {
    return (
      <div data-bibliotek-fil="" className="flex min-w-0 flex-col gap-2">
        <TextForhandsvisning hamta={hamtaFil} sokvag={post.fil.sokvag} namn={post.rubrik ?? namn} markdown={textMime === "text/markdown"} />
        <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
          <Filnamn>{rad}</Filnamn>
        </FilMedLaddaNed>
      </div>
    );
  }
  return (
    <div data-bibliotek-fil="">
      <FilMedLaddaNed adress={adress} namn={namn} hamta={hamtaFil} sokvag={post.fil?.sokvag}>
        <Filnamn>{rad}</Filnamn>
      </FilMedLaddaNed>
    </div>
  );
}


/**
 * En adress som går att öppna, eller texten när den inte klarar `ADRESSFORM`.
 *
 * @param {{ url: string }} props
 */
function Adress({ url }) {
  if (!ADRESSFORM.test(url)) return <p className="text-etikett text-ink break-all">{url}</p>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      data-bibliotek-lank=""
      className="block break-all rounded-sm text-etikett text-accent underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {url}
    </a>
  );
}

/**
 * @param {object} props
 * @param {(import("../lib/bibliotek.js").Bibliotekspost & { id: string }) | null} props.post
 * @param {"anteckning" | "lank" | "fil" | "lista" | null} props.skapar
 * @param {"las" | "redigera"} props.startLage
 * @param {() => void} props.onStang
 * @param {(inmatning: { id?: string, typ: string, rubrik: string, text?: string, url?: string, fil?: { sokvag: string, namn: string, mime: string, byte: number } }) => void | boolean | Promise<void | boolean>} props.onSpara Kastar den eller avvisas löftet visas felet i formuläret och läget står kvar (0.93.0). `false` betyder att det inte gick.
 * @param {(id: string) => (import("../lib/bibliotek.js").Bibliotekspost & { id: string }) | null} [props.aktuellPost] (0.207.0) Posten ur bibliotekets senaste lista, för en bild som blir klar efter att redigeringen stängts.
 * @param {(inmatning: { id?: string, rubrik: string, fil: File, behall?: boolean }) => void | Promise<void>} [props.onLaddaUpp]
 * @param {(text: string) => void} [props.onBesked] (0.209.0, #706) Beskedet efter att en .md lagts in. Står i biblioteket, utanför formuläret, eftersom appen kan stänga formuläret när posten sparats.
 * @param {(post: { fil?: { sokvag?: string } }) => string} [props.filUrl]
 * @param {(sokvag: string) => Promise<Blob>} [props.hamtaFil] (0.153.0) Se `OpsBibliotek`.
 * @param {(post: any) => Promise<unknown>} [props.htmlVersioner] (0.158.0) Se `OpsBibliotek`.
 * @param {(post: any, nr: number) => Promise<any>} [props.hamtaHtmlVersion] (0.158.0) Se `OpsBibliotek`.
 * @param {(post: any, nr: number, fran: number) => Promise<unknown>} [props.aterstallHtml] (0.158.0) Se `OpsBibliotek`.
 * @param {(post: any, fil: File, fran: number) => Promise<unknown>} [props.nyHtmlVersion] (0.158.0) Se `OpsBibliotek`.
 * @param {(post: any) => string | null | undefined} [props.oppnaHtml] (0.159.0) Se `OpsBibliotek`.
 * @param {(post: any) => string | null | undefined} [props.oppnaPdf] (0.193.0) Se `OpsBibliotek`.
 * @param {(kontroll: { postId: string, nr: number, sokvag: string, rapport: { sida: number, fel: string[] }[] }) => unknown} [props.sparaRitningskontroll] (0.298.0) Se `OpsBibliotek`.
 * @param {import("react").ReactNode} [props.taggrad] (0.153.0) Postens taggar, ritade under innehållet i läsläget. Se `OpsBibliotek`.
 * @param {import("react").ReactNode} [props.markering] (0.187.0) Nålen och stjärnan, ritade i detaljhuvudet före menyn. Se `OpsBibliotek`.
 * @param {(post: { typ?: string, skapad?: number, fil?: { sokvag?: string, mime?: string, klar?: boolean } }) => Adresslage} [props.adressFor]
 * @param {(adress: string) => void} [props.onLjus]
 * @param {(post: any) => Promise<void> | void} [props.onSkrivUt]
 * @param {(post: any) => Promise<void> | void} [props.onSkrivUtIgen]
 * @param {(post: any) => Promise<void> | void} [props.onTaBortUtskrift]
 * @param {(post: any) => Promise<void> | void} [props.onAnteckningAvUtskrift]
 * @param {(post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }, iDetalj: boolean, sattRedigera?: (lage: "redigera") => void) => import("./OpsAtgardsblad.jsx").Atgard[]} props.menyFor
 * @param {(id: string, meta: { durationMs?: number, peaks?: string }) => void} [props.onMeta]
 * @param {string} props.tillbakaEtikett (0.121.0) "Tillbaka", eller i en händelse "Filer". Inbäddad i en händelse heter den "Filer", så den inte förväxlas med panelens egen.
 * @param {ReadonlyArray<import("../lib/bibliotek.js").Bibliotekspost & { id: string }>} props.poster (0.128.0) Platsens poster, de enda en lista läses mot.
 * @param {{ uid: string, roll: string, groupId?: string, status?: string } | null} props.jag
 * @param {import("./KalenderImport.jsx").HandelseImport} [props.handelseImport] Se `OpsBibliotek`.
 * @param {boolean} [props.sparaBilagor] Se `OpsBibliotek`.
 * @param {(url: string) => Promise<{ titel?: string, artist?: string, kalla?: string, bild?: string }>} [props.onLankInfo] (0.128.0) Se `OpsBibliotek`.
 * @param {(post: any) => Promise<import("./GithubDokumentVisning.jsx").GithubLasning>} [props.githubLasare] (0.186.0) Se `OpsBibliotek`.
 * @param {(post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }) => void} props.onOppnaPost (0.128.0) Öppnar en post ur en lista.
 * @param {import("../data/postkommentarer.js").Postkommentarer | null} [props.kommentarer] (0.191.0) Se `OpsBibliotek`. Ges bara när posten får kommenteras.
 * @param {boolean} [props.fokusKommentar] (0.191.0) Kommentarsfältet får fokus: personen valde Kommentera.
 * @param {(inmatning: { postId: string, plats: string, fil: File }) => Promise<{ namn: string }>} [props.onLaggBildIAnteckning] (#696) Se `OpsBibliotek`.
 * @param {(bild: { postId: string, plats: string, namn: string }) => string | Promise<string>} [props.bildIAnteckningAdress] (#696) Se `OpsBibliotek`.
 * @param {(bild: { postId: string, plats: string, namn: string }) => boolean | Promise<boolean>} [props.bildIAnteckningFel] (0.207.0) Se `OpsBibliotek`.
 */
function Detalj({ post, skapar, startLage, onStang, onSpara, aktuellPost, onLaddaUpp, handelseImport, sparaBilagor, filUrl, hamtaFil, htmlVersioner, hamtaHtmlVersion, aterstallHtml, nyHtmlVersion, oppnaHtml, oppnaPdf, sparaRitningskontroll, taggrad, markering, adressFor, onLjus, onSkrivUt, onSkrivUtIgen, onTaBortUtskrift, onAnteckningAvUtskrift, menyFor, onMeta, tillbakaEtikett, poster, jag, onLankInfo, githubLasare, onOppnaPost, kommentarer = null, fokusKommentar = false, onLaggBildIAnteckning, bildIAnteckningAdress, bildIAnteckningFel, onBesked }) {
  const sprak = useOpsSprak();
  const typ = skapar ?? post?.typ ?? "anteckning";
  const [rubrik, setRubrik] = useState(post && !skapar ? post.rubrik : "");
  const [text, setText] = useState(post && !skapar && post.typ === "anteckning" ? post.text ?? "" : "");
  const [url, setUrl] = useState(post && !skapar && post.typ === "lank" ? post.url ?? "" : "");
  const [formfel, setFormfel] = useState("");
  // ⛔ SMART LÄNK (0.128.0, lifehub.app#378). `bild` är omslaget och `bildFor` adressen det hör till: ändras adressen utan ett nytt uppslag hör omslaget till en annan låt och skickas inte.
  // `uppslag` är läget för det pågående eller senaste uppslaget. `auto` är rubriken uppslaget själv fyllde i, så att en rubrik personen skrivit aldrig skrivs över.
  const [bild, setBild] = useState(/** @type {string | null} */ (post && !skapar && post.typ === "lank" ? post.bild ?? null : null));
  const [bildFor, setBildFor] = useState(post && !skapar && post.typ === "lank" ? normaliseraAdress(post.url ?? "") : "");
  const [uppslag, setUppslag] = useState(/** @type {{ lage: "vilar" | "hamtar" | "fel" | "notis", fel: string }} */ ({ lage: "vilar", fel: "" }));
  const senasteUppslagen = useRef("");
  const autoRubrik = useRef("");
  const klistrade = useRef(false);
  const rubrikRef = useRef(rubrik);
  rubrikRef.current = rubrik;
  const urlRef = useRef(url);
  urlRef.current = url;
  const livs = useRef(true);
  useEffect(() => {
    livs.current = true;
    return () => {
      livs.current = false;
    };
  }, []);
  const [valdFil, setValdFil] = useState(/** @type {File | null} */ (null));
  // ⛔ (0.209.0, #706) EN VALD .MD, LÄST SOM TEXT. Läses när den väljs, så att rubriken kan föreslås ur dess `# `-rubrik, och används vid Spara. `fil` är filen tolkningen hör till:
  // byts filen gäller tolkningen inte längre. `dubblett` är frågan om en anteckning med samma rubrik redan finns på platsen.
  const [mdFil, setMdFil] = useState(/** @type {{ fil: File, tolkad: ReturnType<typeof import("../lib/anteckningsfil.js").markdownSomAnteckning> } | null} */ (null));
  const [dubblett, setDubblett] = useState(/** @type {{ befintlig: { id: string, rubrik: string }, rubrik: string, tolkad: ReturnType<typeof import("../lib/anteckningsfil.js").markdownSomAnteckning> } | null} */ (null));
  const [dubblettBusy, setDubblettBusy] = useState(false);
  // Rubriken som föreslogs ur filen. En rubrik personen skrivit själv skrivs aldrig över.
  const mdAutoRubrik = useRef("");
  // Den .md som senast valdes. En läsning som blir klar efter att en annan fil valts gäller inte längre (granskningen av PR 554): annars hade den äldre filens rubrik kunnat hamna på den nya.
  const senasteMd = useRef(/** @type {File | null} */ (null));
  // ⛔ En bild som laddas upp i anteckningen (#696): Spara och Avbryt väntar tills den är inskriven, annars tappas den tyst (`AnteckningsText`).
  const [bildLaddar, setBildLaddar] = useState(false);
  const filFalt = useRef(/** @type {HTMLInputElement | null} */ (null));
  const [lage, setLage] = useState(/** @type {"las" | "redigera"} */ (skapar ? "redigera" : startLage));
  const nyckel = `${skapar ?? ""}:${post?.id ?? ""}`;
  // ⛔ (0.208.0) TEXTEN REDIGERINGEN UTGICK FRÅN, så att en text som sparats under tiden inte skrivs över. Fallet är en bild som blev klar efter att en
  // tidigare redigering stängts (`skrivInEfterStangning`): den sparade texten fick då en bildrad sist. Är rutan oförändrad följer den den sparade texten.
  // Har personen börjat skriva tar Spara med det som lagts till sist i den sparade texten sedan redigeringen öppnades, i stället för att skriva över det.
  // En ändring mitt i texten (en annan medlem som skrivit om den) slås inte ihop: den skrivs över som förut, och det är en känd gräns.
  const textGrund = useRef(post && !skapar && post.typ === "anteckning" ? post.text ?? "" : "");
  const sparadText = post && !skapar && post.typ === "anteckning" ? post.text ?? "" : null;
  const textNu = useRef(text);
  textNu.current = text;
  // Den egna sparningen som väntar på att komma tillbaka: rutans text när Spara trycktes. Nollas när sparningen misslyckas.
  const egenSparning = useRef(/** @type {string | null} */ (null));
  useEffect(() => {
    if (sparadText === null || sparadText === textGrund.current) return;
    // ⛔ EN EGEN SPARNING SOM VÄNTAR (granskningen av PR 553): nästa sparade text är den, också om appen eller servern normaliserat den (trim, radslut).
    // En jämförelse på exakt likhet hade lämnat grunden kvar, och nästa Spara hade lagt till skillnaden en gång till. Rutan följer bara med om den
    // är som när Spara trycktes: tecken skrivna medan sparningen gick står kvar.
    const egen = egenSparning.current;
    if (egen !== null) {
      egenSparning.current = null;
      textGrund.current = sparadText;
      if (textNu.current === egen) setText(sparadText);
      return;
    }
    // Rutan är oförändrad: den följer med, och grunden flyttas. Annars står grunden kvar, och Spara lägger till det som tillkommit.
    if (textNu.current === textGrund.current) {
      textGrund.current = sparadText;
      setText(sparadText);
    }
  }, [sparadText]);
  // ⛔ EN NY REDIGERING VÄNTAR INTE PÅ EN GAMMAL SPARNING (andra granskningen av PR 553). En sparning som appen tog emot men som inte ändrade den sparade
  // texten (en normalisering som tog bort hela skillnaden) kommer aldrig tillbaka. Låg den kvar hade nästa ändring utifrån, en bild, tagits för den, och
  // bildraden hade tappats vid nästa Spara. Ekot av en sparning som gick igenom har kommit innan personen hunnit öppna redigeringen igen.
  useEffect(() => {
    if (lage === "redigera") egenSparning.current = null;
  }, [lage]);
  // ⛔ EN ADRESS PER POST, MED STABIL IDENTITET (#696): `OpsMarkdown` frågar igen när funktionen byts, och en ny funktion vid varje rendering hade frågat efter varje bild vid varje tangent.
  const bildPostId = post && !skapar ? post.id : "";
  const bildPlats = post && !skapar ? post.groupId ?? "" : "";
  const bildAdress = useMemo(
    () => (typeof bildIAnteckningAdress === "function" && bildPostId ? (/** @type {string} */ namn) => bildIAnteckningAdress({ postId: bildPostId, plats: bildPlats, namn }) : undefined),
    [bildIAnteckningAdress, bildPostId, bildPlats],
  );
  // (0.207.0) En bild som inte laddas frågar appen, med postens id och plats (`bildIAnteckningFel`).
  const onBildFel = useMemo(
    () => (typeof bildIAnteckningFel === "function" && bildPostId ? (/** @type {string} */ namn) => bildIAnteckningFel({ postId: bildPostId, plats: bildPlats, namn }) : undefined),
    [bildIAnteckningFel, bildPostId, bildPlats],
  );
  // ⛔ (0.207.0) EN BILD SOM BLEV KLAR EFTER ATT RUTAN STÄNGTS skrivs in sist i den SPARADE texten (`AnteckningsText`, filens huvud i
  // `BibliotekAnteckningsbild.jsx`).
  // ⛔ TEXTEN LÄSES UR LISTAN SOM DEN ÄR NU (`aktuellPost`), inte ur posten den här Detalj såg: rutan är borta, och personen kan ha öppnat posten igen och sparat,
  // eller en annan medlem ändrat den. Granskningen av 0.207.0 fann att den gamla texten annars skrevs tillbaka och den nyare försvann tyst.
  // ⛔ TVÅ BILDER EFTER STÄNGNINGEN: listan har inte hunnit få den förstas sparning när den andra blir klar. `sistSkrivet` minns vad den förra skrev, och så länge
  // listan fortfarande visar texten den utgick från bygger nästa på den, så att de två inte skriver över varandra.
  // ⛔ EN POST SOM TAGITS BORT, FLYTTATS ELLER INTE LÄNGRE ÄR EN ANTECKNING SPARAS INTE: en sparning hade väckt den eller pekat bildraden mot en annan plats mapp.
  // Svaret är då `null` (inget att skriva, inget fel). Bilden ligger kvar i den borttagna postens mapp, som appen städar.
  const sistSkrivet = useRef(/** @type {{ fran: string, till: string } | null} */ (null));
  /** @param {string} namn */
  function skrivInEfterStangning(namn) {
    if (!post || skapar) return false;
    const nu = typeof aktuellPost === "function" ? aktuellPost(post.id) : post;
    if (!nu || nu.typ !== "anteckning" || (nu.groupId ?? "") !== (post.groupId ?? "")) return null;
    const listan = nu.text ?? "";
    const bas = sistSkrivet.current && sistSkrivet.current.fran === listan ? sistSkrivet.current.till : listan;
    const ny = medBildInsatt(bas, bas.length, namn).text;
    sistSkrivet.current = { fran: listan, till: ny };
    return onSpara({ typ: "anteckning", rubrik: nu.rubrik, text: ny, id: post.id });
  }

  useEffect(() => {
    setRubrik(post && !skapar ? post.rubrik : "");
    setText(post && !skapar && post.typ === "anteckning" ? post.text ?? "" : "");
    textGrund.current = post && !skapar && post.typ === "anteckning" ? post.text ?? "" : "";
    egenSparning.current = null;
    setUrl(post && !skapar && post.typ === "lank" ? post.url ?? "" : "");
    nollaLank();
    setFormfel("");
    setValdFil(null);
    setMdFil(null);
    setDubblett(null);
    mdAutoRubrik.current = "";
    // Nyckeln är beroendet: en ny lista med samma post ska inte tömma ett halvskrivet formulär.
  }, [nyckel]);

  /** Omslaget och uppslaget tillbaka till vad posten bär (ingen post: inget omslag, inget uppslag). */
  function nollaLank() {
    setBild(post && !skapar && post.typ === "lank" ? post.bild ?? null : null);
    setBildFor(post && !skapar && post.typ === "lank" ? normaliseraAdress(post.url ?? "") : "");
    setUppslag({ lage: "vilar", fel: "" });
    senasteUppslagen.current = "";
    autoRubrik.current = "";
  }

  /**
   * Slår upp titel, artist och omslag för en musiklänk och fyller i rubriken (0.128.0, lifehub.app#378). Anropas när en adress klistrats in och när fältet lämnas. Ett uppslag per adress.
   *
   * ⛔ BARA DE FYRA KÄLLORNA (`lankKalla`): en vanlig adress slås inte upp, så en inklistrad webbadress ger inget fel om att något inte gick att hämta.
   * ⛔ EN RUBRIK PERSONEN SKRIVIT SKRIVS ALDRIG ÖVER. Rubriken fylls bara i när den är tom eller fortfarande är den uppslaget själv skrev (`autoRubrik`).
   * ⛔ ETT SVAR FÖR EN ANNAN ADRESS ÄN DEN I FÄLTET KASTAS: personen hann ändra adressen medan uppslaget pågick.
   * ⛔ FALLER ANROPET, ELLER GER DET INGET ATT FYLLA I, STÅR RUBRIKEN KVAR SOM DEN VAR OCH FELET I EN RAD (regel 5).
   *
   * @param {string} radUrl
   */
  async function slaUpp(radUrl) {
    if (typeof onLankInfo !== "function" || typ !== "lank") return;
    const adress = normaliseraAdress(radUrl);
    if (!ADRESSFORM.test(adress) || lankKalla(adress) === "annat" || senasteUppslagen.current === adress) return;
    senasteUppslagen.current = adress;
    setUppslag({ lage: "hamtar", fel: "" });
    const gammal = () => !livs.current || normaliseraAdress(urlRef.current) !== adress;
    try {
      const info = await onLankInfo(adress);
      if (gammal()) return;
      const forslag = trimSomRegeln(lankRubrik(info)).slice(0, MAX_BIBLIOTEKRUBRIK);
      const rattBild = typeof info?.bild === "string" ? trimSomRegeln(info.bild) : "";
      const bildGick = rattBild !== "" && BILDFORM.test(rattBild) && rattBild.length <= MAX_BIBLIOTEKURL;
      setBild(bildGick ? rattBild : null);
      setBildFor(adress);
      if (!forslag) {
        setUppslag({ lage: "fel", fel: listord("ingenTitel", sprak) });
        return;
      }
      const nu = trimSomRegeln(rubrikRef.current);
      if (!nu || nu === autoRubrik.current) {
        autoRubrik.current = forslag;
        setRubrik(forslag);
      }
      setUppslag({ lage: rattBild !== "" && !bildGick ? "notis" : "vilar", fel: rattBild !== "" && !bildGick ? listord("omslagFel", sprak) : "" });
    } catch (e) {
      if (gammal()) return;
      setBild(null);
      setBildFor(adress);
      const skal = (e instanceof Error && e.message ? e.message : String(e)).replace(/[.\s]+$/, "");
      setUppslag({ lage: "fel", fel: listord("titelFel", sprak, { skal }) });
    }
  }

  // En adress som klistrats in slås upp så fort fältet hunnit uppdateras. Vanligt skrivande slår inte upp, bara när fältet lämnas.
  useEffect(() => {
    if (!klistrade.current) return;
    klistrade.current = false;
    void slaUpp(url);
  }, [url]);

  const ljud = Boolean(post && post.typ === "fil" && filSort(post.fil?.mime) === "ljud");
  const visare = useContext(VisareKontext);
  const rubrikVy = skapar ? listord(typ === "anteckning" ? "ny_anteckning" : typ === "lank" ? "ny_lank" : typ === "lista" ? "ny_lista" : "ny_fil", sprak) : ljud && post ? ljudRubrik(post, sprak) : post?.rubrik ?? listord("post", sprak);
  const tomLage = /** @type {Adresslage} */ ({ lage: "saknas", adress: "", fel: "" });
  const filLage = post && typeof adressFor === "function" ? adressFor({ typ: post.typ, fil: post.fil, skapad: post.skapad }) : tomLage;
  const kopplad = typeof filUrl === "function" || filLage.lage !== "saknas";
  const mark = <PostMark post={{ typ, fil: post?.fil }} bildAdress={filLage.lage === "klar" ? filLage.adress : ""} />;

  function aterstall() {
    setRubrik(post && !skapar ? post.rubrik : "");
    setText(post && !skapar && post.typ === "anteckning" ? post.text ?? "" : "");
    textGrund.current = post && !skapar && post.typ === "anteckning" ? post.text ?? "" : "";
    egenSparning.current = null;
    setUrl(post && !skapar && post.typ === "lank" ? post.url ?? "" : "");
    nollaLank();
    setFormfel("");
    setValdFil(null);
    setMdFil(null);
    setDubblett(null);
    mdAutoRubrik.current = "";
  }

  /**
   * Personens text, med det som lagts till sist i den sparade texten sedan redigeringen öppnades (se `textGrund`). Bara ett tillägg i slutet räknas.
   * @param {string} egen
   */
  function medTillagt(egen) {
    const grund = textGrund.current;
    if (sparadText === null || sparadText === grund || !sparadText.startsWith(grund)) return egen;
    const tillagt = sparadText.slice(grund.length);
    return egen.endsWith(tillagt) ? egen : egen + tillagt;
  }

  /**
   * Läser en vald .md som text (UTF-8) och tolkar den (`markdownSomAnteckning`). Ett fel svarar med vilket: `inlasningFel` när delen som tolkar inte gick att hämta, `lasFel` när filen inte gick att läsa.
   * @param {File} fil
   * @returns {Promise<{ tolkad: ReturnType<typeof import("../lib/anteckningsfil.js").markdownSomAnteckning> } | { fel: "inlasningFel" | "lasFel" }>}
   */
  async function lasMarkdown(fil) {
    // Filen läses samtidigt som delen hämtas, som förut. Ett fel i läsningen tas om hand nedan, och aldrig som ett obehandlat avvisat löfte när hämtningen redan föll.
    const bytes = blobBytes(fil);
    bytes.catch(() => {});
    /** @type {typeof import("../lib/anteckningsfil.js")} */
    let modul;
    try {
      modul = await laddaAnteckningsfil();
    } catch {
      return { fel: "inlasningFel" };
    }
    try {
      // ⛔ UTF-8, OCH WINDOWS-1252 NÄR BYTEN INTE ÄR GILTIG UTF-8 (`avkodaTextfil`, granskningen av PR 554): en .md sparad som "ANSI" i Anteckningar hade annars sparats med en
      // ersättningsruta för varje å, ä och ö. Samma avkodning som textförhandsvisningen. `blobBytes` och inte `fil.text()`: den finns också där `text()` saknas.
      return { tolkad: modul.markdownSomAnteckning({ namn: fil.name, text: avkodaTextfil(new Uint8Array(await bytes)) }) };
    } catch {
      return { fel: "lasFel" };
    }
  }

  /**
   * Beskedet efter att en .md lagts in som anteckning: att den är en anteckning, och vad som visas som text (filens huvud i `lib/anteckningsfil.js`).
   * @param {{ bilder: number, lankar: number }} t
   */
  function inlagdBesked(t) {
    const o = (/** @type {string} */ k) => ordet(ORD_ANTECKNINGSFIL, k, sprak);
    const extra = t.bilder > 0 && t.lankar > 0 ? o("bilderOchLankarSomText") : t.bilder > 0 ? o("bilderSomText") : t.lankar > 0 ? o("lankarSomText") : "";
    return extra ? `${o("inlagd")} ${extra}` : o("inlagd");
  }

  /**
   * Sparar den lästa .md:n som en anteckning genom `onSpara`, samma inmatning som en ny anteckning. Med `id` ersätts den befintliga.
   * @param {ReturnType<typeof import("../lib/anteckningsfil.js").markdownSomAnteckning>} tolkad
   * @param {string} rubrikAttSpara
   * @param {string} [id]
   * @returns {Promise<boolean>}
   */
  async function sparaSomAnteckning(tolkad, rubrikAttSpara, id) {
    const inmatning = { typ: "anteckning", rubrik: rubrikAttSpara, text: tolkad.text, ...(id ? { id } : {}) };
    const fel = inmatningsfel(inmatning, sprak);
    if (fel) {
      setFormfel(fel);
      return false;
    }
    try {
      const v = await onSpara(inmatning);
      if (v === false) {
        setFormfel(listord("postEjSparad", sprak));
        return false;
      }
    } catch (e) {
      setFormfel(e instanceof Error && e.message ? e.message : String(e));
      return false;
    }
    setFormfel("");
    onBesked?.(inlagdBesked(tolkad));
    return true;
  }

  /**
   * ⛔ EN .MD BLIR EN ANTECKNING (0.209.0, cllp/lifehub.app#706, CP: "Lägg in som anteckning är bättre"). Se filens huvud i `lib/anteckningsfil.js`.
   * En text över `MAX_BIBLIOTEKTEXT` läggs in som fil (`text/markdown`) genom `onLaddaUpp`, med typen satt här så att den inte beror på vad webbläsaren sade.
   * Finns redan en anteckning med samma rubrik på platsen frågar vyn först, i appens egen ruta (`dubblett`), och svarar då `false` så att formuläret står kvar.
   * @param {File} fil
   * @returns {Promise<boolean | void>}
   */
  async function sparaMarkdown(fil) {
    const last = mdFil && mdFil.fil === fil ? { tolkad: mdFil.tolkad } : await lasMarkdown(fil);
    if ("fel" in last) {
      setFormfel(ordet(ORD_ANTECKNINGSFIL, last.fel, sprak));
      return false;
    }
    const { tolkad } = last;
    const valdRubrik = trimSomRegeln(rubrik) || tolkad.rubrik;
    if (tolkad.forLang) {
      if (typeof onLaddaUpp !== "function") {
        setFormfel(listord("uppladdningEjKopplad", sprak));
        return false;
      }
      try {
        await onLaddaUpp({ rubrik: valdRubrik, fil: new File([fil], fil.name, { type: "text/markdown" }) });
      } catch (e) {
        setFormfel(e instanceof Error && e.message ? e.message : String(e));
        return false;
      }
      setFormfel("");
      onBesked?.(ordet(ORD_ANTECKNINGSFIL, "forLang", sprak).replace("{antal}", tusental(tolkad.text.length)).replace("{tak}", tusental(MAX_BIBLIOTEKTEXT)));
      return;
    }
    // ⛔ BARA EN ANTECKNING PERSONEN FÅR ÄNDRA (`farAndra`, granskningen av PR 554). Ersätt på någon annans anteckning hade nekats av regeln med ett obegripligt fel. Heter bara någon
    // annans anteckning likadant läggs filen in som ny utan fråga: två anteckningar med samma rubrik från två personer är inget fel.
    const befintlig = (poster ?? []).find((p) => p.typ === "anteckning" && trimSomRegeln(p.rubrik) === valdRubrik && farAndra(p, jag));
    if (befintlig) {
      setDubblett({ befintlig: { id: befintlig.id, rubrik: befintlig.rubrik }, rubrik: valdRubrik, tolkad });
      return false;
    }
    return sparaSomAnteckning(tolkad, valdRubrik);
  }

  /** @param {"ersatt" | "ny"} val */
  async function svaraDubblett(val) {
    if (!dubblett || dubblettBusy) return;
    setDubblettBusy(true);
    await sparaSomAnteckning(dubblett.tolkad, dubblett.rubrik, val === "ersatt" ? dubblett.befintlig.id : undefined);
    if (!livs.current) return;
    setDubblettBusy(false);
    // Frågan stängs vare sig det gick eller inte. Ett fel står i formuläret (`sparaSomAnteckning`), som är kvar, och Spara frågar igen.
    setDubblett(null);
  }

  /** @returns {boolean | void | Promise<void | boolean>} */
  function forsokSpara() {
    if (typ === "fil" && skapar && valdFil && arMarkdownFilnamn(valdFil.name)) {
      onBesked?.("");
      return sparaMarkdown(valdFil);
    }
    if (typ === "fil" && (valdFil || skapar)) {
      if (!valdFil) {
        setFormfel(listord("valjEnFil", sprak));
        return false;
      }
      if (!trimSomRegeln(rubrik)) {
        setFormfel(listord("rubrikSaknas", sprak));
        return false;
      }
      if (typeof onLaddaUpp !== "function") {
        setFormfel(listord("uppladdningEjKopplad", sprak));
        return false;
      }
      let svar;
      try {
        svar = onLaddaUpp({ rubrik, fil: valdFil, ...(post && !skapar ? { id: post.id } : {}) });
      } catch (e) {
        setFormfel(e instanceof Error ? e.message : String(e));
        return false;
      }
      if (svar && typeof svar.then === "function") {
        return svar.catch((e) => {
          setFormfel(e instanceof Error ? e.message : String(e));
          return false;
        });
      }
      return;
    }
    // ⛔ TOM RUBRIK PÅ EN NY ANTECKNING FÅR DATUM OCH TID (CP 2026-10-18), aldrig textens början. En skriven eller dikterad rubrik vinner.
    const anteckningsrubrik = typ === "anteckning" && skapar && !trimSomRegeln(rubrik) ? anteckningsrubrikNu() : rubrik;
    const nyUrl = normaliseraAdress(url);
    const sparasText = typ === "anteckning" ? medTillagt(text) : text;
    // Bara en sparning som ändrar den sparade texten kommer tillbaka; en oförändrad hade lämnat raden kvar och tagit nästa ändring (en bild) för sin egen.
    if (typ === "anteckning" && post && !skapar) egenSparning.current = sparasText !== sparadText ? text : null;
    const inmatning = typ === "anteckning"
      ? { typ, rubrik: anteckningsrubrik, text: sparasText, ...(post && !skapar ? { id: post.id } : {}) }
      : typ === "fil"
        ? { typ, rubrik, fil: post?.fil, ...(post && !skapar ? { id: post.id } : {}) }
        : typ === "lista"
          // ⛔ En lista sparar rubriken och behåller sina poster (0.128.0). Posterna ändras i listvyn, inte i formuläret.
          ? { typ, rubrik, poster: post && !skapar && Array.isArray(post.poster) ? [...post.poster] : [], ...(post && !skapar ? { id: post.id } : {}) }
          // ⛔ Omslaget skickas alltid, och `null` när det inte hör till adressen som sparas (0.128.0): det tar bort ett omslag som tillhörde en annan låt.
          : { typ, rubrik, url: nyUrl, bild: bildFor === nyUrl ? bild : null, ...(post && !skapar ? { id: post.id } : {}) };
    const fel = inmatningsfel(inmatning, sprak);
    if (fel) {
      setFormfel(fel);
      return false;
    }
    setFormfel("");
    // ⛔ LÖFTET LÄMNAS TILLBAKA (0.93.0), som filgrenen gör. `OpsDokument` stannar då i redigering tills sparandet gått igenom, och ett
    // avvisat löfte blir ett fel i formuläret. Förut kastades svaret bort: formuläret gick till läsning och felet försvann.
    /** @param {unknown} e */
    const visa = (e) => setFormfel(e instanceof Error && e.message ? e.message : String(e));
    // En sparning som inte gick igenom kommer aldrig tillbaka: den väntande egna sparningen släpps, så att nästa ändring utifrån inte tas för den.
    const slapp = () => {
      egenSparning.current = null;
    };
    let svar;
    try {
      svar = onSpara(inmatning);
    } catch (e) {
      slapp();
      visa(e);
      return false;
    }
    if (svar && typeof svar === "object" && typeof svar.then === "function") {
      return svar.then(
        (/** @type {void | boolean} */ v) => {
          if (v === false) {
            slapp();
            setFormfel(listord("postEjSparad", sprak));
          }
          return v;
        },
        (/** @type {unknown} */ e) => {
          slapp();
          visa(e);
          return false;
        },
      );
    }
    if (svar === false) {
      slapp();
      setFormfel(listord("postEjSparad", sprak));
      return false;
    }
    return undefined;
  }

  const radera = post && !skapar ? menyFor(post, true, setLage).find((m) => m.id === "radera") : undefined;
  const innehall = typ === "anteckning" ? (
    post?.text ? <OpsMarkdown text={post.text} dokument bildAdress={bildAdress} onBildFel={onBildFel} /> : <p className="text-etikett text-ink">{listord("anteckningUtanText", sprak)}</p>
  ) : typ === "fil" && post ? (
    <FilVisning post={post} lage={filLage} kopplad={kopplad} onLjus={onLjus} onMeta={onMeta} onRadera={radera ? radera.onValj : undefined} hamtaFil={hamtaFil} sparaRitningskontroll={sparaRitningskontroll} handelseImport={handelseImport} htmlVy={htmlVyAdress(oppnaHtml, post, harRitare(visare, post))}
      // En bilaga ur ett mejl sparas på samma plats och genom samma väg som en vald fil.
      sparaFil={sparaBilagor !== false && jag && typeof onLaddaUpp === "function" ? (/** @type {File} */ fil) => onLaddaUpp({ rubrik: rubrikUrFilnamn(fil.name, fil.name.slice(0, MAX_BIBLIOTEKRUBRIK)), fil, behall: true }) : undefined}
      befintliga={(poster ?? []).flatMap((/** @type {any} */ p) => (p.fil?.namn ? [{ namn: p.fil.namn, byte: p.fil.byte }] : []))} pdfVy={pdfVyAdress(oppnaPdf, post)} versioner={htmlVersioner ? { lista: htmlVersioner, hamtaVersion: hamtaHtmlVersion, aterstall: aterstallHtml, nyVersion: nyHtmlVersion, kanAndra: farAndra(post, jag) } : undefined} />
  ) : typ === "lista" && post ? (
    <ListaVisning lista={post} poster={poster} kanAndra={farAndra(post, jag)} onSpara={onSpara} onOppnaPost={onOppnaPost} />
  ) : post && typ === "lank" && typeof githubLasare === "function" && githubDokument(post.url) !== null ? (
    // ⛔ EN FIL I GRUPPENS GITHUB-REPO ÖPPNAS I ETT LÄSLÄGE I APPEN (0.186.0, lifehub.app#653), inte på github.com. Se `GithubDokumentVisning`.
    <GithubDokumentVisningLat post={post} lasare={githubLasare} />
  ) : post && typ === "lank" ? (
    // ⛔ En sparad länk visar sin källa och sitt omslag, och adressen som en riktig länk (0.128.0). Ingen inbäddad spelare och ingen förhandsvisning utöver det (CP 2026-10-20).
    <div data-bibliotek-lank-lasning="" className="flex min-w-0 items-start gap-4">
      <LankMark post={post} storlek="stor" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {lankKallnamn(postensKalla(post)) ? <span data-bibliotek-kallnamn="" className="text-meta tracking-wide text-ink-muted uppercase">{lankKallnamn(postensKalla(post))}</span> : null}
        <Adress url={post.url ?? url} />
      </div>
    </div>
  ) : (
    <Adress url={post?.url ?? url} />
  );
  // ⛔ Taggarna står under innehållet i läsläget, för alla sorter (0.153.0). I redigeringsläget finns de inte: de ändras med sin egen rad, som på kortet.
  const lasning = taggrad ? (
    <div className="flex min-w-0 flex-col gap-4">
      {innehall}
      <div data-bibliotek-detalj-taggar="" className="min-w-0">
        {taggrad}
      </div>
    </div>
  ) : (
    innehall
  );

  const redigering = (
    <>
      <OpsField label={listord("rubrik", sprak)} error={formfel && !trimSomRegeln(rubrik) ? formfel : undefined}>
        <OpsInput value={rubrik} onChange={setRubrik} ariaLabel={listord("rubrik", sprak)} />
      </OpsField>
      {typ === "anteckning" ? (
        // ⛔ BILDEN I ANTECKNINGEN (#696): textrutan, "Lägg till bild" och inklistringen av en bild. Utan `onLaggBildIAnteckning` är det samma ruta som förut.
        <AnteckningsTextLat text={text} setText={setText} post={post && !skapar ? post : null} onLaggBild={onLaggBildIAnteckning} sprak={sprak} onPagar={setBildLaddar} onEfterStangning={skrivInEfterStangning} />
      ) : typ === "fil" ? (
        <OpsField label={listord("typ_fil", sprak)}>
          {/* ⛔ Det råa filfältet är dolt och knappen är ramverkets (0.95.0). Förut stod webbläsarens egen "Välj fil,
              ingen fil vald" synlig här. Namnet på den valda filen skrivs ut, och tomheten med (arbetsreglerna, punkt 5). */}
          <div className="flex flex-wrap items-center gap-2">
            <OpsButton variant="secondary" onClick={() => filFalt.current?.click()}>{listord(valdFil ? "bytFil" : "valjFil", sprak)}</OpsButton>
            <span className="min-w-0 truncate text-etikett text-ink-muted">{valdFil ? valdFil.name : listord(post && !skapar ? "sparadFilBehalls" : "ingenFilVald", sprak)}</span>
          </div>
          <input
            ref={filFalt}
            type="file"
            aria-label={listord("typ_fil", sprak)}
            className="hidden"
            onChange={(e) => {
              const vald = e.target.files?.[0] ?? null;
              if (!vald) {
                setValdFil(null);
                return;
              }
              // ⛔ EN .MD ÄR MARKDOWN OAVSETT VAD WEBBLÄSAREN SÄGER (0.209.0, #706): text/markdown, text/x-markdown eller ingenting. Bara när en ny post skapas blir den en anteckning; att byta fil på en filpost är som förut.
              const md = Boolean(skapar) && arMarkdownFilnamn(vald.name);
              const fel = filInmatningsfel({ namn: vald.name, mime: md ? "text/markdown" : mimeForFil(vald.name, vald.type), byte: vald.size }, sprak);
              setMdFil(null);
              senasteMd.current = md ? vald : null;
              if (fel) {
                setValdFil(null);
                setFormfel(fel);
                return;
              }
              setFormfel("");
              setValdFil(vald);
              const urNamn = rubrikUrFilnamn(vald.name, vald.name);
              // En tom rubrik får filnamnet, som förut. För en .md också en rubrik som bara var förra filens förslag.
              if (!trimSomRegeln(rubrik) || (md && trimSomRegeln(rubrik) === mdAutoRubrik.current)) {
                setRubrik(urNamn);
                if (md) mdAutoRubrik.current = urNamn;
              }
              if (md) {
                void lasMarkdown(vald).then((last) => {
                  if (!livs.current || senasteMd.current !== vald) return;
                  // Ett fel syns direkt vid valet, inte först vid Spara (granskningen av PR 555).
                  if ("fel" in last) {
                    setFormfel(ordet(ORD_ANTECKNINGSFIL, last.fel, sprak));
                    return;
                  }
                  const { tolkad } = last;
                  setMdFil({ fil: vald, tolkad });
                  const nu = trimSomRegeln(rubrikRef.current);
                  if (!nu || nu === mdAutoRubrik.current) {
                    setRubrik(tolkad.rubrik);
                    mdAutoRubrik.current = tolkad.rubrik;
                  }
                });
              }
            }}
          />
        </OpsField>
      ) : typ === "lista" ? null : (
        <OpsField label={listord("adress", sprak)}>
          {/* ⛔ INKLISTRAT ELLER LÄMNAT (0.128.0): OpsInput har varken onPaste eller onBlur, och händelserna bubblar, så de fångas här. Vanligt skrivande slår inte upp något. */}
          <div className="min-w-0" onPaste={() => { klistrade.current = true; }} onBlur={() => void slaUpp(urlRef.current)}>
            <OpsInput value={url} onChange={setUrl} ariaLabel={listord("adress", sprak)} placeholder="https://" tal={false} />
          </div>
          {uppslag.lage === "hamtar" ? <div data-bibliotek-lankinfo="hamtar" className="m-0 text-meta text-ink-secondary"><OpsVantar storlek="sm" text={listord("hamtarTitel", sprak)} /></div> : null}
          {uppslag.lage === "fel" ? <p role="alert" data-bibliotek-lankinfo="fel" className="m-0 text-etikett text-danger wrap-anywhere">{uppslag.fel}</p> : null}
          {uppslag.lage === "notis" ? <p role="status" data-bibliotek-lankinfo="notis" className="m-0 text-meta text-ink-secondary">{uppslag.fel}</p> : null}
        </OpsField>
      )}
    </>
  );

  const menyNamn = ljud && post ? ljudRubrik(post, sprak) : (post ? (trimSomRegeln(post.rubrik) || listord("post", sprak)) : rubrikVy);
  // ⛔ Via `skaparensNamn` (0.135.0, lifehub.app#409): en post som en personlig API-nyckel skrev heter "Skriven av Miranda via Byggagent."
  const skaparNamn = post ? skaparensNamn(post.skapadAv, sprak) : "";
  const metaText = lage === "las" && post ? detaljMeta(post, skaparNamn, sprak) : "";

  return (
    <div data-bibliotek-detalj={typ} data-bibliotek-lasning={lage === "las" ? "" : undefined} className="flex flex-col gap-4">
      <BibliotekDetaljHuvud
        onTillbaka={onStang}
        tillbakaEtikett={tillbakaEtikett}
        ikon={mark}
        rubrik={rubrikVy}
        meta={metaText}
        markering={post && !skapar ? markering : null}
        meny={post && !skapar ? <OpsAtgardsblad baraKnapp namn={menyNamn} poster={menyFor(post, true, setLage)} /> : null}
      />
      <OpsDokument
        ny={Boolean(skapar)}
        kanRedigera={false}
        visaRubrik={false}
        lage={lage}
        onLage={setLage}
        rubrik={rubrikVy}
        lasning={lasning}
        redigering={redigering}
        fel={formfel && trimSomRegeln(rubrik) ? formfel : ""}
        onSpara={forsokSpara}
        onAvbryt={() => {
          if (skapar) onStang();
          else aterstall();
        }}
        vantar={bildLaddar}
      />
      {lage === "las" && post && ljud ? (
        <UtskriftKontroll post={post} jag={jag} onSkrivUt={onSkrivUt} onSkrivUtIgen={onSkrivUtIgen} onTaBortUtskrift={onTaBortUtskrift} onAnteckningAvUtskrift={onAnteckningAvUtskrift} />
      ) : null}
      {lage === "las" && post && !skapar && kommentarer ? <BibliotekKommentarerLat key={post.id} post={post} kalla={kommentarer} fokus={fokusKommentar} sprak={sprak} /> : null}
      {/* ⛔ (0.209.0, #706) FRÅGAN NÄR EN ANTECKNING MED SAMMA RUBRIK FINNS, i appens egen ruta och aldrig `confirm()`. Ersätt sparar med den befintligas id, Lägg in som ny utan. */}
      <OpsModal
        open={dubblett !== null}
        onOpenChange={(oppen) => { if (!oppen && !dubblettBusy) setDubblett(null); }}
        title={ordet(ORD_ANTECKNINGSFIL, "dubblettRubrik", sprak)}
        size="sm"
        closeLabel={ordet(ORD_ANTECKNINGSFIL, "stang", sprak)}
        footer={(
          <>
            <OpsButton variant="secondary" onClick={() => setDubblett(null)} disabled={dubblettBusy}>{ordet(ORD_ANTECKNINGSFIL, "avbryt", sprak)}</OpsButton>
            <OpsButton variant="secondary" onClick={() => svaraDubblett("ny")} disabled={dubblettBusy}>{ordet(ORD_ANTECKNINGSFIL, "somNy", sprak)}</OpsButton>
            <OpsButton variant="primary" onClick={() => svaraDubblett("ersatt")} busy={dubblettBusy}>{ordet(ORD_ANTECKNINGSFIL, "ersatt", sprak)}</OpsButton>
          </>
        )}
      >
        <p data-bibliotek-dubblett="" className="m-0">{ordet(ORD_ANTECKNINGSFIL, "dubblettFraga", sprak).replace("{namn}", dubblett?.befintlig.rubrik ?? "")}</p>
      </OpsModal>
    </div>
  );
}

/**
 * Detaljens rad om vem och när (0.194.0): "Skriven av Miranda, 2026-11-06 13:42. Ändrad 2026-11-07 09:10."
 *
 * ⛔ ÄNDRAD STÅR BARA NÄR DEN SKILJER SIG FRÅN SKAPAD. Samma tid två gånger säger ingenting, och raden ska inte bli längre än
 * det den har att säga. Saknas tiden (äldre post utan `skapad`) står raden som före 0.194.0, utan påhittad tid.
 *
 * @param {{ skapad?: number, andrad?: number }} post
 * @param {string} skaparNamn
 * @param {string} sprak
 */
function detaljMeta(post, skaparNamn, sprak) {
  const o = (/** @type {keyof typeof ORD_BIBLIOTEKLISTA} */ k) => ordet(ORD_BIBLIOTEKLISTA, k, sprak);
  const skapad = kortTidpunkt(post.skapad);
  const vem = skaparNamn
    ? (skapad ? o("skrivenAvNar").replace("{tid}", skapad) : o("skrivenAv")).replace("{namn}", skaparNamn)
    : skapad ? `${o("skapadNar").replace("{tid}", skapad)} ${o("utanNamn")}` : o("utanNamn");
  const andrad = Number.isInteger(post.andrad) && Number.isInteger(post.skapad) && /** @type {number} */ (post.andrad) > /** @type {number} */ (post.skapad) ? kortTidpunkt(post.andrad) : "";
  return andrad && andrad !== skapad ? `${vem} ${o("andradNar").replace("{tid}", andrad)}` : vem;
}

/**
 * Gemensamt detaljhuvud för alla typer: Tillbaka, ikon och ⋯ på en rad,
 * rubriken på egen rad med rollen `rubrik`, sedan metadata.
 *
 * @param {{ onTillbaka: () => void, tillbakaEtikett: string, ikon: import("react").ReactNode, rubrik: string, meta?: string, markering?: import("react").ReactNode, meny?: import("react").ReactNode }} props
 */
function BibliotekDetaljHuvud({ onTillbaka, tillbakaEtikett, ikon, rubrik, meta = "", markering = null, meny = null }) {
  // ⛔ (cllp/lifehub.app#1473) EN ÖPPEN POST PÅ TELEFON ÄR EN DETALJ: skalets smala rad bär tillbaka och rubriken. Raden här behåller bara det skalet inte kan rita
  // (ikonen, markeringen och menyn), och rubriken står kvar för skärmläsare.
  const iDetalj = useOpsDetaljlage({ titel: rubrik?.trim() ? rubrik : tillbakaEtikett, onTillbaka, tillbakaEtikett });
  return (
    <header data-bibliotek-detaljhuvud="" className="flex min-w-0 flex-col gap-3">
      <div className="flex min-w-0 items-center gap-2">
        {iDetalj ? null : <TillbakaKnapp onClick={onTillbaka} etikett={tillbakaEtikett} className="self-start" />}
        <span className="shrink-0">{ikon}</span>
        <span className="min-w-0 flex-1" aria-hidden="true" />
        {markering}
        {meny}
      </div>
      <h1 className={cx("m-0 min-w-0 text-rubrik text-ink wrap-anywhere", iDetalj && "sr-only")}>{rubrik}</h1>
      {meta ? <p data-bibliotek-meta="" className="m-0 text-meta text-ink-muted">{meta}</p> : null}
    </header>
  );
}

/**
 * Röstinspelning öppnar skalets enda inspelare och förväljer modulens mål.
 * Utan skal kastas: en menyrad som inte öppnar något ser ut som att inspelningen börjat.
 * @param {((modulId: string) => void) | null} oppna
 * @param {string} modulId
 */
function oppnaRost(oppna, modulId) {
  if (!oppna) {
    throw new Error("OpsBibliotek: Röstinspelning öppnar skalets inspelare. Komponenten står utanför OpsAppShell.");
  }
  oppna(modulId);
}

/**
 * Orden i utskriften på posten (0.115.0, cllp/lifehub.app#349), på båda språken.
 *
 * ⛔ BARA DE ORD SOM INTE REDAN FINNS I TALK. "Skriver ut…", Kopiera, Kopierat, urklippsfelet och "Anteckningen är sparad" står i `ORD_TALK`
 * och läses därifrån (`talkOrd`): samma ord för samma sak i fältet och på posten, och en text som inte kan stå på två ställen (regel 2).
 * @type {import("../lib/ord.js").Ordbok}
 */
const ORD_BIBLIOTEKUTSKRIFT = {
  skrivUt: { sv: "Skriv ut texten", en: "Write out the text" },
  tom: { sv: "Utskriften är tom.", en: "The transcript is empty." },
  felSkrivUt: { sv: "Ljudet gick inte att skriva ut.", en: "The recording could not be written out." },
  gorAnteckning: { sv: "Gör en anteckning av texten", en: "Make a note of the text" },
  // (0.133.0) Köra om och ta bort, och utskriften som går i bakgrunden.
  skrivUtIgen: { sv: "Skriv ut igen", en: "Write out again" },
  taBort: { sv: "Ta bort utskriften", en: "Remove the transcript" },
  forsokIgen: { sv: "Försök igen", en: "Try again" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  fragaIgen: { sv: "Den nuvarande utskriften ersätts.", en: "The current transcript is replaced." },
  fragaTaBort: { sv: "Utskriften tas bort. Ljudet finns kvar.", en: "The transcript is removed. The recording stays." },
  tarBort: { sv: "Tar bort utskriften…", en: "Removing the transcript…" },
  bakgrund: { sv: "Skriver ut i bakgrunden. Du kan gå härifrån, utskriften blir klar ändå.", en: "Writing it out in the background. You can leave, it will finish anyway." },
  pagatI: { sv: "Har pågått i {tid}.", en: "Running for {tid}." },
  startadAv: { sv: "Startad av {namn}.", en: "Started by {namn}." },
  brukarTa: { sv: "Brukar ta cirka {min} min (uppskattning).", en: "Usually takes about {min} min (estimate)." },
  ingenUppskattning: { sv: "Hur lång tid det brukar ta går inte att uppskatta: ljudets längd är inte räknad än.", en: "The usual time can't be estimated: the length of the recording is not counted yet." },
  notis: { sv: "Du får en notis när den är klar.", en: "You will get a notification when it is done." },
  skriverUtKort: { sv: "Skriver ut…", en: "Writing out…" },
};

/**
 * Utskriften av ett ljud, på posten (0.115.0, cllp/lifehub.app#349; CP 2026-10-17: "när jag ska sjunga in en låt, och så får jag automatiskt
 * texten utskriven", och strax efter: "det kanske kan få vara ett val").
 *
 * ⛔ TEXTEN HÖR TILL POSTEN OCH LÄSES UR DEN. Servern skriver fältet `utskrift` (Admin SDK), så ljudet och texten är ett dokument (regel 2). Vyn
 * håller ingen egen kopia av texten: `onSkrivUt` löser till ingenting, och texten visas när posten läses om. Förut höll vyn en kopia i ett tillstånd
 * som inte följde med när posten ändrades någon annanstans.
 *
 * ⛔ RADBRYTNINGAR BEVARAS (`whitespace-pre-wrap`): en sång skrivs rad för rad, i verser, och ett stycke utan sina brytningar är en text ingen kan sjunga.
 *
 * ⛔ INGENTING FALLER TYST. Ett fel, också ett dygnstak, står på posten och knappen finns kvar, så att det går att försöka igen. Har posten redan en text ritas ingen
 * "Skriv ut texten": ett nytt tryck hade skrivit över den och räknats mot taket. En tom utskrift är ett svar ("Utskriften är tom."), och där finns knappen kvar.
 *
 * ══ ⛔ LÄGET LÄSES UR POSTEN, INTE UR KOMPONENTEN (0.133.0, CP 2026-10-20) ═══════════════════════════════════════════════════════
 *
 * CP: utskriften ska gå i bakgrunden och fortsätta även om man går därifrån, det ska stå tydligt att den gör det, och man ska få veta när den är klar. "Skriver ut…" var ett lokalt
 * tillstånd: gick man från sidan såg man ingenting när man kom tillbaka. Nu bär posten `utskriftJobb` (servern sätter det), och `utskriftLage` tolkar det: `pagar`, `fel`, `klar` eller `ingen`.
 * Pågår den står det att den går i bakgrunden, hur länge den pågått och hur länge den BRUKAR ta (märkt som en uppskattning: ingen körning är mätt). Ingen procentstapel: modellen ger
 * inget löpande förlopp, och en påhittad procent ser ut som en mätning. Knapparna är avstängda medan den pågår.
 *
 * ⛔ DET GAMLA BETEENDET STÅR KVAR FÖR EN APP SOM INTE UPPGRADERATS. Får posten aldrig `utskriftJobb` gäller det lokala "Skriver ut…" tills löftet löser, som förut. `onSkrivUt`, `onSkrivUtIgen` och
 * `onTaBortUtskrift` får lösa direkt när servern tagit emot jobbet. De två nya väntar efteråt, högst `UTSKRIFT_VANTETID_MS`, på att posten ändras, så att det inte finns ett ögonblick där
 * den gamla texten står kvar med påslagna knappar. `onSkrivUt` gör inte det: dess löfte betyder fortfarande "klart" i en app som inte uppgraderats.
 *
 * ⛔ SKRIV UT IGEN OCH TA BORT FRÅGAR FÖRST, och ritas bara för den som får ändra posten (`farAndra`). Båda tar bort eller ersätter text som någon kan ha lagt arbete på.
 *
 * @param {{ post: { id: string, groupId?: string, utskrift?: string, utskriftJobb?: unknown, durationMs?: number }, jag?: any, onSkrivUt?: (post: any) => Promise<void> | void, onSkrivUtIgen?: (post: any) => Promise<void> | void, onTaBortUtskrift?: (post: any) => Promise<void> | void, onAnteckningAvUtskrift?: (post: any) => Promise<void> | void }} props
 */
function UtskriftKontroll({ post, jag, onSkrivUt, onSkrivUtIgen, onTaBortUtskrift, onAnteckningAvUtskrift }) {
  const sprak = useOpsSprak();
  /** @param {string} k @param {Record<string, string | number>} [vard] */
  const o = (k, vard = {}) => Object.entries(vard).reduce((t, [n, v]) => t.replace(`{${n}}`, String(v)), ordet(ORD_BIBLIOTEKUTSKRIFT, k, sprak));
  const [pagar, setPagar] = useState(false);
  const [gorAnteckning, setGorAnteckning] = useState(false);
  const [fel, setFel] = useState("");
  // Ett löfte som väntar (`taBort` eller `igen`), frågan som ställs, och väntan på att posten ska ändras efter att servern tagit emot jobbet.
  const [kor, setKor] = useState(/** @type {null | "igen" | "taBort"} */ (null));
  const [fraga, setFraga] = useState(/** @type {null | "igen" | "taBort"} */ (null));
  const [vantar, setVantar] = useState(/** @type {null | { nyckel: string, op: "igen" | "taBort" }} */ (null));
  const [, tick] = useState(0);
  const levande = useRef(true);
  useEffect(() => {
    levande.current = true;
    return () => {
      levande.current = false;
    };
  }, []);
  const anteckningKlar = useKortVisning(3000);
  const { kopierat, misslyckades, kopiera } = useKopiera("OpsBibliotek");

  const nu = Date.now();
  const utl = utskriftLage(post, nu, sprak);
  const text = typeof post.utskrift === "string" ? post.utskrift : null;
  const harText = text !== null && text.trim() !== "";
  // Vad som ändras när posten ändras på något sätt som rör utskriften. Väntan efter en körning slutar när nyckeln är en annan.
  const nyckel = `${utl.lage}|${utl.startad ?? ""}|${text ?? ""}`;
  const vantarNu = vantar !== null && vantar.nyckel === nyckel;
  const bakgrund = utl.lage === "pagar";
  const upptagen = bakgrund || pagar || kor !== null || vantarNu;
  const far = farAndra(/** @type {any} */ (post), jag);
  const kanIgen = harText && far && typeof onSkrivUtIgen === "function";
  const kanTaBort = harText && far && typeof onTaBortUtskrift === "function";
  const kanSkrivaUt = typeof onSkrivUt === "function" && !harText;

  // Klockan: medan ett jobb pågår ritas tiden om (och en `pagar` som blivit för gammal blir ett fel), och väntan efter en körning går ut av sig själv.
  useEffect(() => {
    if (!bakgrund) return undefined;
    const t = setInterval(() => tick((n) => n + 1), 15_000);
    return () => clearInterval(t);
  }, [bakgrund]);
  useEffect(() => {
    if (!vantar) return undefined;
    const t = setTimeout(() => {
      if (levande.current) setVantar(null);
    }, UTSKRIFT_VANTETID_MS);
    return () => clearTimeout(t);
  }, [vantar]);

  if (text === null && !kanSkrivaUt && !pagar && utl.lage === "ingen" && !upptagen) return null;

  /** @param {unknown} e @param {string} reserv */
  const felText = (e, reserv) => (e instanceof Error && e.message ? e.message : reserv);
  const skrivUt = () => {
    if (upptagen || typeof onSkrivUt !== "function") return;
    setFel("");
    setPagar(true);
    Promise.resolve()
      .then(() => onSkrivUt(post))
      .then(
        () => {},
        (e) => {
          if (levande.current) setFel(felText(e, o("felSkrivUt")));
        },
      )
      .then(() => {
        if (levande.current) setPagar(false);
      });
  };
  /** @param {"igen" | "taBort"} op */
  const korOp = (op) => {
    const anrop = op === "igen" ? onSkrivUtIgen : onTaBortUtskrift;
    if (upptagen || typeof anrop !== "function") return;
    const nyckelVidTryck = nyckel;
    setFel("");
    setFraga(null);
    setKor(op);
    Promise.resolve()
      .then(() => anrop({ id: post.id, groupId: post.groupId }))
      .then(
        () => {
          if (levande.current) setVantar({ nyckel: nyckelVidTryck, op });
        },
        (e) => {
          if (levande.current) setFel(felText(e, o("felSkrivUt")));
        },
      )
      .then(() => {
        if (levande.current) setKor(null);
      });
  };
  const goraAnteckning = () => {
    if (gorAnteckning || typeof onAnteckningAvUtskrift !== "function") return;
    setFel("");
    setGorAnteckning(true);
    Promise.resolve()
      .then(() => onAnteckningAvUtskrift(post))
      .then(
        () => anteckningKlar.visa(),
        (e) => {
          if (levande.current) setFel(felText(e, talkOrd("felAnteckning", sprak)));
        },
      )
      .then(() => {
        if (levande.current) setGorAnteckning(false);
      });
  };

  const lokalOp = kor ?? (vantarNu ? vantar?.op : null);
  const status = bakgrund ? "bakgrund" : lokalOp === "taBort" ? "tarBort" : pagar || lokalOp === "igen" ? "skriverUt" : kopierat ? "kopierat" : anteckningKlar.synlig ? "anteckningKlar" : null;
  const felVisas = fel || (utl.lage === "fel" ? utl.fel : "") || (misslyckades ? talkOrd("felKopiera", sprak) : "");
  const minuter = uppskattadUtskriftstid(post.durationMs);
  // "Försök igen" ersätter "Skriv ut texten" när det senaste jobbet misslyckades, och kör om när det finns en text.
  const forsok = utl.lage === "fel" ? (harText ? (kanIgen ? () => setFraga("igen") : null) : kanSkrivaUt ? skrivUt : null) : null;
  return (
    <div data-bibliotek-utskrift-kontroll="" data-bibliotek-utskrift-lage={utl.lage} className="flex min-w-0 flex-col gap-3">
      {text !== null ? (
        <p data-bibliotek-utskrift="" className="m-0 min-w-0 whitespace-pre-wrap text-brod text-ink wrap-anywhere">
          {text === "" ? o("tom") : text}
        </p>
      ) : null}
      {harText ? (
        <div className="flex flex-wrap gap-2">
          <OpsButton variant="secondary" size="sm" onClick={() => kopiera(text)}>{talkOrd("kopiera", sprak)}</OpsButton>
          {typeof onAnteckningAvUtskrift === "function" ? (
            <OpsButton variant="secondary" size="sm" busy={gorAnteckning} onClick={goraAnteckning}>{o("gorAnteckning")}</OpsButton>
          ) : null}
          {kanIgen ? <OpsButton variant="secondary" size="sm" disabled={upptagen} onClick={() => setFraga("igen")}>{o("skrivUtIgen")}</OpsButton> : null}
          {kanTaBort ? <OpsButton variant="secondary" size="sm" disabled={upptagen} onClick={() => setFraga("taBort")}>{o("taBort")}</OpsButton> : null}
        </div>
      ) : null}
      {status ? (
        <div role="status" aria-live="polite" data-bibliotek-utskrift-status={status} className="m-0 flex flex-col gap-1 text-etikett text-ink-secondary">
          {status === "bakgrund" ? (
            <>
              <p className="m-0 flex items-center gap-2 text-ink">
                <OpsSpinner size="sm" decorative />
                {o("bakgrund")}
              </p>
              <p data-bibliotek-utskrift-tid="" className="m-0">{[o("pagatI", { tid: utskriftPagatText(utl.startad, nu, sprak) }), utl.av && utl.av.uid !== jag?.uid && utl.av.namn ? o("startadAv", { namn: utl.av.namn }) : ""].filter(Boolean).join(" ")}</p>
              <p data-bibliotek-utskrift-uppskattning="" className="m-0">{minuter === null ? o("ingenUppskattning") : o("brukarTa", { min: minuter })}</p>
              {utl.av && utl.av.uid === jag?.uid ? <p className="m-0">{o("notis")}</p> : null}
            </>
          ) : status === "tarBort" ? (
            <p className="m-0 flex items-center gap-2"><OpsSpinner size="sm" decorative />{o("tarBort")}</p>
          ) : status === "skriverUt" ? (
            <p className="m-0 flex items-center gap-2">
              <OpsSpinner size="sm" decorative />
              {talkOrd("skriverUt", sprak)}
            </p>
          ) : status === "kopierat" ? (
            talkOrd("kopierat", sprak)
          ) : (
            talkOrd("anteckningSparad", sprak)
          )}
        </div>
      ) : null}
      {felVisas ? <p role="alert" data-bibliotek-utskrift-fel="" className="m-0 text-etikett text-danger">{felVisas}</p> : null}
      {forsok && !upptagen ? <OpsButton variant="secondary" size="sm" onClick={forsok}>{o("forsokIgen")}</OpsButton> : null}
      {/* vantar-ej: knappen byts mot en rad med role=status ("Skriver ut ...") i samma varv som trycket, se status ovan */}
      {kanSkrivaUt && !pagar && !forsok && !(bakgrund || kor !== null || vantarNu) ? <OpsButton variant="secondary" size="sm" onClick={skrivUt}>{o("skrivUt")}</OpsButton> : null}
      {kanSkrivaUt && bakgrund ? <OpsButton variant="secondary" size="sm" disabled>{o("skrivUt")}</OpsButton> : null}
      <OpsBekrafta
        open={fraga !== null}
        onOpenChange={(oppen) => { if (!oppen) setFraga(null); }}
        title={fraga === "taBort" ? o("taBort") : o("skrivUtIgen")}
        text={fraga === "taBort" ? o("fragaTaBort") : o("fragaIgen")}
        confirmLabel={fraga === "taBort" ? o("taBort") : o("skrivUtIgen")}
        cancelLabel={o("avbryt")}
        danger={fraga === "taBort"}
        onConfirm={() => { if (fraga) korOp(fraga); }}
      />
    </div>
  );
}

/**
 * @param {{ id: string, grupper: readonly { id: string, namn: string }[], onDela?: (inmatning: { id: string, groupId: string, satt: "flytta" | "kopiera" }) => void | Promise<void>, onKlar?: (text: string) => void, onStart?: (id: string) => void, onSlut?: (id: string) => void, kanFlytta?: boolean | ((malId: string) => boolean) }} props `onStart` och `onSlut` lägger posten i listans spärr medan flytten pågår, också om rutan stängs under tiden (granskningen av PR 365, varv 2). `kanFlytta` säger per mål om Flytta visas (0.259.0, `farFlyttaTill`): författaren flyttar vart som helst i rutan, gruppens admin och ägare bara inom gruppen, och en vanlig medlem som inte skrev posten aldrig. Ett booleskt värde gäller alla mål, som förut.
 */
function DelaKontroll({ id, grupper, onDela, onKlar, onStart, onSlut, kanFlytta = true }) {
  const sprak = useOpsSprak();
  const [mal, setMal] = useState(grupper[0]?.id ?? "");
  const [fel, setFel] = useState("");
  const [pagar, setPagar] = useState(/** @type {"flytta" | "kopiera" | null} */ (null));
  if (grupper.length === 0) return null;
  const farFlyttaHit = typeof kanFlytta === "function" ? Boolean(mal) && kanFlytta(mal) : kanFlytta;
  const kor = (/** @type {"flytta" | "kopiera"} */ satt) => {
    if (pagar) return;
    if (satt === "flytta" && !farFlyttaHit) return;
    if (!mal) {
      setFel(listord("valjGrupp", sprak));
      return;
    }
    if (typeof onDela !== "function") {
      setFel(listord("delningEjKopplad", sprak));
      return;
    }
    const namn = grupper.find((g) => g.id === mal)?.namn ?? mal;
    setFel("");
    setPagar(satt);
    if (typeof onStart === "function") onStart(id);
    // ⛔ RUTAN STÄNGS FÖRST NÄR DET GICK (0.101.0). Förut stod den kvar utan besked efter ett lyckat tryck, och ett andra tryck
    // på Flytta hade försökt flytta en post som redan var borta.
    Promise.resolve()
      .then(() => onDela({ id, groupId: mal, satt }))
      .then(
        () => {
          setPagar(null);
          if (typeof onSlut === "function") onSlut(id);
          if (typeof onKlar === "function") onKlar(listord(satt === "flytta" ? "flyttadTill" : "kopieradTill", sprak, { namn }));
        },
        (e) => {
          setPagar(null);
          if (typeof onSlut === "function") onSlut(id);
          setFel(e instanceof Error ? e.message : String(e));
        },
      );
  };
  return (
    <div data-bibliotek-dela="" className="flex flex-col gap-2">
      {/* ⛔ OpsSelect och inte en rå `<select>` (0.95.0). CP 2026-10-13: "Det skall aldrig finnas en ostylad
          komponent som använder webläsarens scroll eller style." Den här listan var webbläsarens egen, i ramverket
          självt, trots att OpsSelect sade att den är förbjuden. `check-webblasarkontroller` fäller den nu. */}
      {/* ⛔ NAMNET ÄR DEN SYNLIGA ETIKETTEN. Här stod "Till" synligt och ett annat namn i `ariaLabel`, vilket OpsSelect förbjuder
          inne i en OpsField: den som hör namnet och den som ser etiketten fick två olika ord för samma fält. */}
      <OpsField label={listord("flyttaEllerKopieraTill", sprak)}>
        <OpsSelect
          value={mal}
          onChange={setMal}
          options={grupper.map((g) => ({ value: g.id, label: g.namn }))}
        />
      </OpsField>
      {fel ? <p role="alert">{fel}</p> : null}
      <div className="flex gap-2">
        {farFlyttaHit ? <OpsButton variant="secondary" busy={pagar === "flytta"} onClick={() => kor("flytta")}>{listord("flytta", sprak)}</OpsButton> : null}
        <OpsButton variant="secondary" busy={pagar === "kopiera"} onClick={() => kor("kopiera")}>{listord("kopiera", sprak)}</OpsButton>
      </div>
    </div>
  );
}


/**
 * Typen som en del av en nyckel i `ORD_BIBLIOTEKLISTA`: det som står överst i dialogen Dela länk (`ingress_*`) och vad en gammal länk gällde (`objekt_*`), per typ (0.133.0).
 * En okänd typ läses som en fil, som förut. (0.251.0, #612: texterna stod här på svenska och flyttade till ordboken.)
 * @param {string} typ
 * @returns {"fil" | "anteckning" | "lank" | "lista"}
 */
const delaTyp = (typ) => (typ === "anteckning" || typ === "lank" || typ === "lista" ? typ : "fil");

/**
 * Dialogen för en publik länk till en post: en fil (0.119.0, lifehub.app#356), och sedan 0.133.0 en anteckning, en länk eller en lista. Reglaget för nedladdning finns för en fil och en lista (alla filer i den).
 *
 * ══ ⛔ TRE LÄGEN, OCH ADRESSEN FINNS BARA I ETT ═══════════════════════════════════════════════════════════════════════
 *
 * 1. **Ingen länk än.** Utgångstid (1, 7 eller 30 dagar, förval 7), reglaget för nedladdning (förval AV) och "Skapa länk".
 * 2. **Länken är nyss skapad.** Hela adressen och Kopiera. Tokenet sparas aldrig, så adressen visas här och inte igen: stängs dialogen är den borta.
 * 3. **En länk som lever, skapad förut.** Dess giltighet, reglaget för nedladdning och "Stäng länken". Adressen visas inte, och dialogen säger varför,
 *    så att ingen letar efter en Kopiera-knapp som inte finns. Behövs adressen igen stängs länken och en ny skapas.
 *
 * ⛔ "STÄNG LÄNKEN" ÄR SLUTGILTIGT. Den dialogen frågar inte "är du säker" med en andra ruta: knappen heter vad den gör, och en stängd
 * länk ersätts av en ny med ett nytt token, vilket är lika lätt som att skapa den första.
 *
 * ⛔ ETT FEL SYNS OCH LÄGET STÅR KVAR. Svarar appen med ett fel står texten i dialogen, reglaget är där det var, och länken är inte
 * stängd. Ett svar utan länk räknas som ett fel: en skapad delning vars adress ingen fick se är en länk som ingen kan dela och ingen vet om.
 *
* @param {{ post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }, gruppnamn?: string, gruppdelForslag?: string, delningar: readonly { id: string, postId: string, giltigTill: number, nedladdning: boolean, url?: string, harKod?: boolean }[], onDelaLank: NonNullable<Parameters<typeof OpsBibliotek>[0]["onDelaLank"]>, onAndraNedladdning: NonNullable<Parameters<typeof OpsBibliotek>[0]["onAndraNedladdning"]>, onAterkalla: NonNullable<Parameters<typeof OpsBibliotek>[0]["onAterkalla"]>, onMejlaLank?: Parameters<typeof OpsBibliotek>[0]["onMejlaLank"], onKlar: (text: string) => void }} props
 */
function DelaLankKontroll({ post, gruppnamn, gruppdelForslag, delningar, onDelaLank, onAndraNedladdning, onAterkalla, onMejlaLank, onKlar }) {
  const sprak = useOpsSprak();
  const [nedladdning, setNedladdning] = useState(false);
  // ⛔ NEDLADDNING FINNS FÖR EN FIL OCH EN LISTA (0.133.0). En anteckning och en länk har ingenting att ladda ner, och ett reglage som inte gör något är en löfte som inte hålls. Skickas alltid som falskt för dem.
  const harNedladdning = post.typ === "fil" || post.typ === "lista";
  const [skapad, setSkapad] = useState(/** @type {null | { id: string, url: string, giltigTill?: number, harKod?: boolean }} */ (null));
  const [stangda, setStangda] = useState(/** @type {string[]} */ ([]));
  const [andrad, setAndrad] = useState(/** @type {Record<string, boolean>} */ ({}));
  const [pagar, setPagar] = useState(/** @type {null | "skapa" | "stang" | "andra"} */ (null));
  const [fel, setFel] = useState("");
  // ⛔ 0.125.0: giltighet, kod och adress är samma fält som för en händelse (`DelaLankFalt`), med en fils giltigheter (1, 7 och 30 dagar) och typsegmentet `lib`.
  const falt = useDelaLankFalt({ slag: "post", grupp: gruppnamn, titel: post.rubrik || post.fil?.namn, gruppdelForslag, dagval: DELNINGSDAGAR, forvalDagar: FORVAL_DELNINGSDAGAR, sprak });
  const levande = useRef(true);
  useEffect(() => {
    levande.current = true;
    return () => {
      levande.current = false;
    };
  }, []);

  // Den nyligen skapade länken först, annars den senast gående som lever för posten och inte stängts här.
  const lever = delningar.filter((d) => d.postId === post.id && !stangda.includes(d.id)).sort((a, b) => b.giltigTill - a.giltigTill);
  const aktiv = skapad
    ? (delningar.find((d) => d.id === skapad.id) ?? { id: skapad.id, postId: post.id, giltigTill: skapad.giltigTill, nedladdning, url: skapad.url, harKod: skapad.harKod })
    : lever[0];
  const nedNu = aktiv ? (andrad[aktiv.id] ?? aktiv.nedladdning) : nedladdning;
  /** @param {unknown} e */
  const visaFel = (e) => setFel(e instanceof Error && e.message ? e.message : String(e));

  async function skapa() {
    if (pagar) return;
    const p = falt.pro();
    if (!p.ok) {
      setFel(p.fel);
      return;
    }
    setFel("");
    falt.setMeddelande("");
    setPagar("skapa");
    try {
      const svar = await onDelaLank({ postId: post.id, dagar: /** @type {number} */ (p.varde.dagar), nedladdning: harNedladdning && nedladdning, kod: p.varde.kod, gruppdel: p.varde.gruppdel, fildel: p.varde.sista });
      if (!svar || typeof svar.id !== "string" || svar.id === "" || typeof svar.url !== "string" || svar.url === "") {
        throw new Error(listord("svarUtanAdress", sprak));
      }
      if (levande.current) setSkapad({ id: svar.id, url: svar.url, giltigTill: typeof svar.giltigTill === "number" ? svar.giltigTill : undefined, harKod: svar.harKod === true });
    } catch (e) {
      if (!levande.current) return;
      if (e && typeof e === "object" && /** @type {{ kod?: unknown }} */ (e).kod === "adress-upptagen") {
        if (/** @type {{ del?: unknown }} */ (e).del === "gruppdel") falt.gruppdelUpptagen();
        else falt.upptagen();
      } else visaFel(e);
    } finally {
      if (levande.current) setPagar(null);
    }
  }

  /** @param {boolean} varde */
  async function bytNedladdning(varde) {
    if (!aktiv || pagar) return;
    setFel("");
    setPagar("andra");
    try {
      await onAndraNedladdning({ id: aktiv.id, nedladdning: varde });
      if (levande.current) setAndrad((a) => ({ ...a, [aktiv.id]: varde }));
    } catch (e) {
      if (levande.current) visaFel(e);
    } finally {
      if (levande.current) setPagar(null);
    }
  }

  async function stang() {
    if (!aktiv || pagar) return;
    setFel("");
    setPagar("stang");
    try {
      await onAterkalla({ id: aktiv.id });
      if (!levande.current) return;
      setStangda((s) => [...s, aktiv.id]);
      setSkapad(null);
      onKlar(ordet(ORD_DELALANK, "tillbakadragen", sprak));
    } catch (e) {
      if (levande.current) visaFel(e);
    } finally {
      if (levande.current) setPagar(null);
    }
  }

  if (!aktiv) {
    return (
      <div data-bibliotek-delalank="ny" className="flex flex-col gap-4">
        <p className="m-0 text-etikett text-ink-secondary">{listord(`ingress_${delaTyp(post.typ)}`, sprak)}</p>
        <DelaLankFalt falt={falt} sprak={sprak} disabled={pagar !== null} />
        {harNedladdning ? <OpsSwitch label={listord("tillatNedladdning", sprak)} hint={listord(post.typ === "lista" ? "nedladdningHintLista" : "nedladdningHintFil", sprak)} checked={nedladdning} onChange={setNedladdning} /> : null}
        {fel ? <p role="alert" className="m-0 text-etikett text-danger">{fel}</p> : null}
        <div className="flex gap-2">
          <OpsButton variant="primary" busy={pagar === "skapa"} onClick={skapa}>{listord("skapaLank", sprak)}</OpsButton>
        </div>
      </div>
    );
  }

  // ⛔ Datumet följer språket (cllp/ops-framework#639): utan `sprak` stod "Valid until" följt av en svensk månad.
  const till = ljudDatum(aktiv.giltigTill, sprak);
  return (
    <div data-bibliotek-delalank={skapad ? "skapad" : "lever"} className="flex flex-col gap-4">
      {aktiv.url ? (
        // ⛔ 0.125.0: en länk med en adress visar den alltid, som text med Kopiera, så att den går att klippa ur och skicka. Adressen lagras (se `byggAdressdelning`).
        <ul data-bibliotek-delalank-url="" className="m-0 flex list-none flex-col p-0">
          <LankRad lank={{ id: aktiv.id, url: aktiv.url, harKod: aktiv.harKod === true, giltigTill: aktiv.giltigTill }} sprak={sprak} />
        </ul>
      ) : (
        <>
          <p className="m-0 text-etikett text-ink-secondary">{listord("gammalLank", sprak, { objekt: listord(`objekt_${delaTyp(post.typ)}`, sprak) })}</p>
          {till ? <p className="m-0 text-etikett text-ink-muted">{listord("gallerTill", sprak, { tid: till })}</p> : null}
        </>
      )}
      {/* ⛔ 0.128.0 (lifehub.app#356): fältet "Skicka till mejl" sitter under adressen, och bara när det finns en adress att skicka (en länk skapad med en äldre version har ingen) och appen kopplat mejlvägen. */}
      {aktiv.url && onMejlaLank ? <MejlaLank lank={{ id: aktiv.id, url: aktiv.url }} onMejlaLank={onMejlaLank} sprak={sprak} /> : null}
      {harNedladdning ? <OpsSwitch label={listord("tillatNedladdning", sprak)} hint={post.typ === "lista" ? listord("gallerAllaFiler", sprak) : undefined} checked={nedNu} disabled={pagar !== null} onChange={bytNedladdning} /> : null}
      {fel ? <p role="alert" className="m-0 text-etikett text-danger">{fel}</p> : null}
      <div className="flex gap-2">
        <OpsButton variant="danger" busy={pagar === "stang"} onClick={stang}>{ordet(ORD_DELALANK, "draTillbaka", sprak)}</OpsButton>
      </div>
    </div>
  );
}
