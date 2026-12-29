/**
 * Ramverkets NODSIDA. Importeras som `ops-framework/node`.
 *
 * ══ ⛔ VARFÖR EN ANDRA INGÅNG, OCH NÄR NÅGOT FÅR LIGGA HÄR ═══════════════
 *
 * Huvudingången (`src/index.js`) buntas för webbläsaren. Allt som når den hamnar
 * i varje besökares JS-fil. Det är rätt för komponenter och för datakontraktet,
 * och fel för allt som hanterar en hemlighet.
 *
 * ⛔ REGELN, I EN MENING: hit hör det som behöver en token, en filsökväg eller
 * ett nätanrop mot ett system som kräver autentisering som inte är användarens
 * egen. Allt annat hör i huvudingången, där vakterna för stängt API och datalager
 * redan gäller.
 *
 * ⛔ GRÄNSEN ÄR EN VAKT. `scripts/check-nodsida.mjs` gör det till rött bygge om
 * något under `src/` utanför `src/node/` importerar härifrån, och kräver dessutom
 * att varje export här nämns i README. Utan det första vore gränsen ett löfte om
 * att en hemlighet inte läcker, alltså värt vad den som bryter det råkar minnas.
 * Utan det andra hade ramverket fått en publik yta som dokumentationsvakten inte
 * ser, vilket är precis det hål den finns för.
 *
 * ⛔ INGEN BUNDLE OCH INGET BYGGSTEG. Filerna här är ren ESM utan JSX och
 * importeras direkt av Node. Ett byggsteg hade gett en andra artefakt att hålla i
 * synk med källan, för noll vinst: Node läser ESM som det är.
 */

export { createCaseMirror } from "./caseMirror.js";
// ⛔ Samma `buildEntry` som formuläret, på servern utan React (#279). `caseModel.js` importerar ingenting.
export { createCaseModel } from "../lib/caseModel.js";
export { createActivityWriter } from "./aktivitet.js";

/*
 * ⛔ INBJUDAN OCH ACCEPTANS LIGGER BARA HÄR (#137). `memberships` skrivs aldrig
 * av en klient, alltså är en callable med Admin SDK det enda som kan skriva
 * dem. Låg funktionen i huvudingången vore den en yta en vy kunde anropa, och
 * då vore regeln `allow write: if false` en dörr med ett fönster bredvid.
 */
export { createInvitationService, inbjudningsId, inbjudningsIdForPerson } from "./inbjudan.js";

/* Samma skäl som inbjudan: agentens medlemskap skrivs bara av servern (lifehub.app#47). */
export { createAgentService } from "./agent.js";

/*
 * ⛔ STANDARDKALENDERN (0.120.0, cllp/lifehub.app#367). Engångssteget för grupper som redan finns skriver i gruppens samlingar med
 * Admin SDK, och raden är samma som `createGroupService` skriver vid skapandet. Konstanterna och byggaren hör till de rena filerna
 * och exporteras även här, så att en nodfunktion inte behöver dra in React för dem.
 */
export { createStandardkalenderService } from "./standardkalender.js";
export { STANDARDKALENDER_ID, STANDARDKALENDER_NAMN, standardGruppkalender } from "../lib/kalendrar.js";

/*
 * ⛔ STÄDNINGEN AV ETT OBJEKTS FILER (0.121.0 för en händelse, 0.122.0 för ett ärende, cllp/lifehub.app#366). Hård radering av en händelse eller ett
 * ärende med Admin SDK lämnar posterna på dess plats kvar. Tjänsten tar bort dem (torrt som förval) och rör aldrig bucketen. Platsen och dess uppslag hör till de rena filerna och exporteras
 * även här, så att en nodfunktion inte behöver dra in React för dem.
 */
export { createHandelsefilerService, createPlatsfilerService } from "./handelsefiler.js";
export { arDelbar } from "../lib/bibliotek.js";
// (cllp/lifehub.app#884) Vilken tolk en fil ska till, samma frågor som Biblioteket ställer, så att appens API inte bär en egen lista.
export { officefilSort, arZipfil, arMejlfil, arXmlfil } from "../lib/bibliotek.js";
// ⛔ FILENS TYP HAR ETT HEM ÄVEN PÅ SERVERN (cllp/ops-framework#596): appens API (`filer/ny` i lifehub.app `functions/apifiler.js`) tar emot en fil med den typ anroparen säger,
// och en `.geojson` som sägs vara `application/json` blev då ingen karta. Samma `mimeForFil` som Ny fil i Biblioteket, så att webben och API:t inte kan svara olika om samma fil.
export { GEOJSON_MIME, mimeForFil, mimeUrFilnamn } from "../lib/bibliotek.js";
// ⛔ EN KARTA (cllp/lifehub.app#1842): kartans beskrivning och prövningen av den, samma kod i kartan, i Kartor, hos assistenten och i API:t. Filen är ren
// och går i Node utan något beroende.
export { IKONER as KARTIKONER, KARTLAGER, SLAG as KARTSLAG, STATUS as KARTSTATUS, TAK as KARTTAK, VADERLAGER, beskrivningTillSamling, httpsLank, provaKarta, provaVarden, slagen as kartslagen } from "../lib/kartbeskrivning.js";
// ⛔ SIE (0.268.0, cllp/lifehub.app#884): appens API läser en SIE-fil med samma tolkning som Bibliotekets förhandsvisning (regel 2).
export { SIE_ANDELSER, SIE_MIME, avkodaSie, sieDatum, sieFalt, sieOre, tolkaSie } from "../lib/sie.js";
export { KALENDERFIL_MIME, KONTAKTFIL_MIME, kalenderRader, kalenderText, kalenderTid, tolkaIcs, tolkaVcf } from "../lib/kalenderfil.js";
export { MEJLFIL_MIME, MEJL_DJUP, avkodaRubrik, htmlSomText, tolkaEml } from "../lib/mejlfil.js";
export { ZIP_POSTER_MAX, arSystemfil, tolkaZip, zipRader, lasZippost } from "../lib/zipfil.js";
// (0.277.0, cllp/lifehub.app#884) Excel, Word och PowerPoint tolkade, samma tolkning som Bibliotekets förhandsvisning, för appens API.
export { DOCX_MIME, XLSX_MIME, PPTX_MIME, OFFICE_DEL_BYTE, OFFICE_TOTALT_BYTE, XLSX_BLAD_MAX, XLSX_RADER_MAX, XLSX_KOLUMNER_MAX, DOCX_BLOCK_MAX, DOCX_TECKEN_MAX, PPTX_BILDER_MAX, OFFICE_TABELL_RADER_MAX, OFFICE_TABELL_KOLUMNER_MAX, arDatumformat, excelDatum, kolumnIndex, kolumnNamn, tolkaXlsx, tolkaDocx, tolkaPptx } from "../lib/officefil.js";
// (0.278.0, cllp/lifehub.app#884) E-fakturor: appens API läser en e-faktura med samma tolkning som Bibliotekets förhandsvisning (regel 2), med XML-läsaren
// i `xmlnod.js` som går i Node utan något beroende.
export { XML_MIME, UBL_NAMNRYMDER, EFAKTURA_RADER, efakturaSort, efakturaUrDokument, tolkaEfaktura, ublOre } from "../lib/efaktura.js";
export { XML_DJUP_MAX, XML_RADER, XML_TECKEN_RAD, lasXml, avkodaXml, formateraXml } from "../lib/xmlnod.js";
// (0.298.0, cllp/lifehub.app#884 punkt 3) iWork: förhandsvisningen som Pages, Numbers och Keynote sparar i filen, samma läsning som Bibliotekets, för appens API.
export { PAGES_MIME, NUMBERS_MIME, KEYNOTE_MIME, IWORK_FORHANDS_BYTE, IWORK_FORHANDS_POSTER, iworkForhandsvisning } from "../lib/iworkfil.js";
// RITNINGENS LOGIK, INTE VYN (cllp/lifehub.app#989): vyn bär skissramverkets kärna och nås bara genom Bibliotekets lata visning, så att startfilen inte växer.
export { RITNING_ANDELSE, RITNING_BYTE, RITNINGSSTILAR, SKISS_QA_MEDDELANDE, arRitning, medStil, ritningensStil, tolkaRitning, tolkaSkissRapport } from "../lib/ritning.js";
/*
 * ⛔ HTML-DOKUMENT (0.156.0, cllp/ops-framework#472). Servern som läser ett HTML-dokument som text, skriver en ny version, listar versionerna och återställer skriver med Admin SDK och lagringen är appens, så tjänsten ligger här.
 * Modellen och de rena funktionerna är desamma som klientens och exporteras även här, så att en nodfunktion inte behöver dra in React för dem.
 */
export { createHtmlDokumentService, HTMLDOKUMENTFELKODER } from "./htmldokument.js";
export { CSV_MIME, HTML_MIME, RITNING_MIME, KARTA_MIME, KARTA_ANDELSE, VERSIONERADMIME, arVersioneratMime, HTML_DISPOSITIONSMONSTER, ZIP_MIME, BILAGAMIME, MAX_HTMLVERSION, HTMLVERSIONSFALT, arHtmlMime, lagringsContentDisposition, lagringsContentType, htmlVersionFel } from "../lib/bibliotek.js";
export { HTML_SANDBOX, arHtmlDokument, arVersioneratDokument, htmlText, htmlBytes, VERSIONSFALT, VERSIONSAVGRANSARE, versionsnyckel, nuvarandeVersion, nastaVersionssokvag, byggNyVersion, versionFel, versionslista, byggAterstallning } from "../lib/htmldokument.js";
export { handelseBibliotek, handelsedelar, arHandelseBibliotek, arendeBibliotek, arendedelar, arArendeBibliotek, arObjektbibliotek, gruppForPlats, platsBibliotek, platsdelar, arPlatsBibliotek } from "../lib/bibliotek.js";
export { PLATSFALT_FORVALTAD, FORVALTNINGSFALT, platsnyckel, platsnamnFel, byggForvaltadPlats, uppdateraForvaltadPlats, platsFranRad, arForvaltad } from "../lib/platser.js";

/*
 * ⛔ AGENTENS ID OCH MEDDELANDETS FORM ÄVEN HÄR (lifehub.app#47). Servern som svarar som agenten skriver ett vanligt
 * meddelande med `av` = agentens id. En kopia av `byggMeddelande` eller av id-formen i appens functions hade varit en
 * andra sanning om vad ett meddelande är, och huvudingången drar in React. Filerna är rena.
 */
export { AGENT_NAMN, agentId, agentMedlemskap } from "../lib/grupp.js";
export { AGENT_IKONER, AGENT_FARGER, AGENT_FARGTOKEN, AGENT_FORVALSFARG, agentutseende, ritasRadenSomAgent } from "../lib/agentutseende.js";
export { AGENT_IKONNAMN, AGENT_FARGNAMN } from "../lib/agentnamn.js";
/*
 * ⛔ EN TEXTFIL I CHATTEN (0.246.0, cllp/lifehub.app#903). En lång inklistring blir en textbilaga, och agenten läser den som en del av meddelandet.
 * Servern känner igen en textbilaga med samma funktion som bubblan (`arTextbilaga`), i stället för en egen lista över vilka typer som är text.
 */
export { TEXTFIL_FRAN, TEXTFIL_TYP, TEXTFIL_MAX_BYTE, textfilnamn, textSomBilaga, arTextbilaga, textensBorjan } from "../lib/textfil.js";
export { bilagenyckel, BILAGA_TRADSKILJE } from "../lib/samtal.js";
export { byggMeddelande, byggReaktion, REAKTIONSKODER, byggOmrostningsmeddelande, byggOmrostningsval, omrostningsrostnyckel, byggOmrostningsrost, summeraOmrostning, MAX_FRAGA, MAX_ALTERNATIVTEXT, MIN_ALTERNATIV_VID_START, MAX_ALTERNATIV_VID_START, MAX_ALTERNATIV, samtalsnyckel, MAX_MEDDELANDE, REDIGERINGSFONSTER, kanRedigeras, autonamn, tradensNamn, rensaForNamn, NAMNLOS_TRAD, AGENTSTATUS_ID, AGENTLAGEN, AGENTSTATUS_MAX_ALDER, VACKUTFALL_ORSAKER, AGENTUTKAST_MAX, AGENTSTATUSTEXT_MAX, byggAgentstatus, agentenNamnd, namnda, arNamnd, NAMNER_ALLA, MAX_NAMNER, amnesId, parnyckel, kravAmnesrubrik, amnesrubrik, MAX_AMNESRUBRIK, byggArendemottagare, ARENDEMOTTAGARSLAG, PROJEKTSAMTAL, arDelatSamtal, kravProjekttagg, delaSamtalsnyckel, projekttaggUr, FLERASAMTAL, fleraSamtalsnamn } from "../lib/samtal.js";

/*
 * ⛔ SAMMA SKÄL SOM INBJUDAN OVAN (#161). Vitlistan nekar en klient allt
 * (`regelfragment()`, `allow read, write: if false`), så `skapaGrupp` MÅSTE
 * ligga bakom Admin SDK för att kunna kontrollera den alls.
 */
export { createGroupService } from "./grupp.js";

/*
 * ⛔ SAMMA SKÄL SOM INBJUDAN OVAN (#156). `memberships` skrivs aldrig av en
 * klient, alltså är `uppdateraProfil` (Admin SDK, skriver users OCH
 * memberships i samma steg) bara meningsfull härifrån.
 */
export { uppdateraProfil, bakfyllMedlemsnamn } from "./profil.js";

/*
 * ⛔ GRUPPENS EXTERNA DATAKÄLLOR PÅ NODSIDAN (0.46.0, cllp/bolag-ops#512). Appens funktion som skapar ett GitHub-ärende ska skicka det
 * till gruppens kopplade repo, och den måste läsa listan med SAMMA byggare som klienten och reglerna, inte en egen tolkning av ett
 * repo-namn. Ren funktion ur `lib/grupp.js`, som nodsidan redan importerar: inget nytt beroende, och `ops-framework` (två
 * sekunder vid kallstart) behövs inte för att läsa en lista.
 */
export { byggExternaDatakallor, MAX_EXTERNA } from "../lib/grupp.js";

/*
 * ⛔ PERSONEN PÅ NODSIDAN (0.53.0, cllp/lifehub.app#32). LifeHubs Identity äger personen och sparar den i en funktion, och
 * varje hubb speglar den vid inloggningen. Båda ska pröva den med SAMMA byggare som klienten läser med, annars glider
 * Identitys "giltig" och hubbens "giltig" isär. Ren funktion ur `lib/grupp.js`, ingen React.
 */
export { byggAnvandare, PROFILIKONER, PROFILFARGER, MAX_PRESENTATION } from "../lib/grupp.js";

/*
 * ⛔ `createActivityLog` ÅTEREXPORTERAS HÄRIFRÅN, OCH DET ÄR EN MÄTNING OCH INTE
 * EN BEKVÄMLIGHET.
 *
 * `createActivityWriter` kräver en modell, alltså resultatet av
 * `createActivityLog`. Den låg bara i huvudingången, så ett Cloud Function som
 * ville skriva en rad i loggen tvingades importera hela webbuntlen.
 *
 * Mätt 2026-09-25, Node 20, paketet installerat ur den utgivna tarbollen:
 *
 *   import("ops-framework/node")   ->     8 ms
 *   import("ops-framework")        ->  1946 ms
 *
 * Nästan två sekunder per kallstart, för att en funktion som skriver ETT
 * dokument skulle ladda React, Radix och en kalender. Det är inte en optimering
 * att slippa det, det är att inte göra något uppenbart fel.
 *
 * ⛔ FILEN ÄR REN. `src/lib/aktivitet.js` importerar sedan #158/#159-passet
 * `byggNamn` ur `src/lib/sprak.js` (för `ACTIVITY_SECTIONS`), en fil som i sin
 * tur importerar ingenting. Kedjan når alltså fortfarande aldrig React eller
 * Radix, vilket är det ENDA mätningen ovan handlar om. `scripts/check-node-side.mjs`
 * följer hela importgrafen från den här filen och kräver det, eftersom en
 * framtida import av React någonstans i kedjan hade gjort mätningen ovan osann
 * utan att någon märkte det.
 *
 * Bakgrund: cllp/ops-framework#93, functions i bolag-ops.
 */
export { createActivityLog } from "../lib/aktivitet.js";

/*
 * ⛔ SAMMA FYRA FUNKTIONER SOM I HUVUDINGÅNGEN, av samma skäl som
 * `createActivityLog` ovan: både klienten och det som körs utan skärm skriver
 * `skapadAv`, och två former av samma fält är precis det den här modulen finns
 * för att förhindra. Filen är ren, `check-node-side` kräver det.
 */
export { byggSkapare, laesSkapare, skaparensNamn, arGammalForm, SKAPARTYPER, namnMedVia, byggVia, viaFel, VIAFALT, MAX_NYCKELID, ORD_SKAPARE } from "../lib/skapare.js";

/*
 * ⛔ KATALOGEN OCH SPRÅKEN LIGGER I BÅDA INGÅNGARNA, av samma skäl som
 * `createActivityLog` ovan: konfigurationen läses både av klienten och av det
 * som körs utan skärm. Functions ska kunna fråga vilka sorter som finns utan
 * att dra in React (cllp/bolag-ops#385), och huvudingången kostar 1946 ms mot
 * nodsidans 8 ms, mätt i cllp/ops-framework#93.
 */
export { FASER, AVSLUTADE_FASER, byggKategori, validateKatalog, valjbara, kategorin, arAvslutad, texten, katalognyckel, gruppensRader } from "../lib/katalog.js";
export { SPRAK, RESERVSPRAK, byggNamn, text, arGammalNamn, saknadeSprak } from "../lib/sprak.js";
export { KONFIGHANDELSER, KONFIGLOGGFALT, byggKonfigandring, beskrivKonfigandring, createConfigLog } from "../lib/konfiglogg.js";
export { kopplaBeteenden, beteendet } from "../lib/beteenden.js";
export { createCatalogSource } from "../data/katalogkalla.js";

/*
 * ⛔ SEEDNINGEN VID `skapaGrupp` (#161, #162). Samma skäl som `uppdateraProfil`
 * ovan: `skapaGrupp` kör med Admin SDK, utan skärm, och behöver kunna seeda
 * en nyskapad grupps kataloger utan att själv känna `createCatalogSource`s
 * konfiguration för var och en. Se `src/node/katalog.js` för signaturen och
 * ett användningsexempel.
 */
export { seedaKataloger } from "./katalog.js";

/*
 * ⛔ BAKFYLLNADEN (0.33.0, #162). Appens skript anropar den, med Admin SDK. Ramverket äger vad en
 * bakfylld rad är (nyckeln och formen), appen äger när den körs och med vilka standardvärden.
 */
export { bakfyllKatalogGrupp } from "./katalog.js";

/*
 * ⛔ `medlemsinfo` LIGGER I BÅDA INGÅNGARNA (0.32.0, #180 G2), av samma skäl som `createActivityLog`: kortets antal och avatarer härleds
 * ur medlemskapen, och det som svarar med dem utan skärm ska inte dra in React. Filen är ren.
 */
export { medlemsinfo, arNyckelmedlem, NYCKELMEDLEM_PREFIX, medlemsraknare, medlemsTidText, medlemslistanUr } from "../lib/gruppmedlemmar.js";

/*
 * ⛔ GRUPPENS TYPER OCH TALK-TAKEN PÅ NODSIDAN (0.60.0, cllp/lifehub.app#37). Servern som gör ljud till ett förslag ska ge
 * modellen samma sorter som Nytt ärende visar, och pröva ljudet mot samma tak som inspelaren stoppar vid. Utan exporten
 * importerade lifehub `src/lib/modultyper.js` förbi exports-kartan, och skrev taket en gång till. Båda filerna är rena.
 */
export { typerForGrupp } from "../lib/modultyper.js";
export { MAX_SEKUNDER, LJUDFORMAT } from "../lib/talk.js";
// ⛔ 0.105.0: förslagens form på serversidan också. Appens server bygger knapparna som `OpsMeddelanden` ritar, och prövar dem med samma
// funktion som komponenten, så att ett tak eller en ikon inte står på två ställen.
export { FORSLAG_IKONER, MAX_FORSLAG, MAX_FORSLAG_ETIKETT, MAX_FORSLAG_TEXT, forslagetsFel, kontrolleraForslag } from "../lib/forslag.js";
export { personnamn, NAMN_SAKNAS, NAMN_LADDAS, NAMN_RESERV } from "../lib/personnamn.js";

/*
 * ⛔ MEJL (0.76.0, ops-framework#101, lifehub.app#103 lane 18A). Kön bär andras
 * adresser, och utskicket bär en hemlighet. Båda ligger här, inte i webbundlen.
 * Appen skickar in samlingsnamn, SMTP och avsändare. Modulen läser inga
 * hemligheter, varken vid laddning eller senare: funktionen gör det och skickar
 * in auth. Regelfragmentet nekar klienten både läsning och skrivning.
 */
export {
  MEJL_BILAGA_MAX_BYTES,
  MEJL_BILAGETYPER,
  MEJL_BILAGOR_MAX,
  SPARRADA_MEJLDOMANER,
  byggMejl,
  byggMejlhandelse,
  createMailQueue,
  createMailSender,
  createMockMailTransport,
  createNodemailerTransport,
  kontrolleraMejlbilagor,
  losMejlsprak,
  mejlregelfragment,
  normaliseraMejlsprak,
} from "./mejl.js";

/*
 * ⛔ BESKRIVNA APPAR PÅ NODSIDAN (0.99.0, beslut 0005, lifehub.app#213). Agentens verktyg `skapaApp` bygger en beskrivning på servern, och den ska
 * prövas med SAMMA funktion som klienten läser med, så att "giltig" inte kan betyda två saker. Felen är skrivna för en agent som rättar sig efter
 * dem. `byggBeskrivningsdokument` ger dokumentet och dess id för Admin SDK: formen finns på ett ställe. Filen är ren.
 */
export {
  BESKRIVNINGSFORMAT, FALTTYPER, VISNINGAR, BESKRIVNINGSIDFORM, MAX_BESKRIVNINGSNAMN, MAX_APPBESKRIVNING, MIN_LISTOR, MAX_LISTOR, MIN_FALT, MAX_FALT, MIN_VAL, MAX_VAL, MAX_VALTEXT,
  MAX_TEXTVARDE, MAX_LANGTEXTVARDE, MAX_LANKVARDE, BESKRIVNINGSFALT, LISTFALT, FALTFALT, BESKRIVENAPPDATAFALT, BESKRIVNINGSDOKUMENTFALT,
  validateBeskrivning, validateRad, beskrivningsId, byggBeskrivningsdokument,
} from "../lib/beskrivenapp.js";

/*
 * ⛔ PUBLIK DELNING AV EN BIBLIOTEKSFIL (0.119.0, lifehub.app#356) OCH EN HÄNDELSE (0.125.0, lifehub.app#377). Hashen av adressen (och av ett gammalt token), slumpslutet och koden görs här och bundlas aldrig till en webbläsare, och
 * raderna nekas klienten av `delningsregelfragment()`. Konstanterna och texterna som vyn också läser ligger i `lib/delning.js` (huvudingången
 * och här): en sanning om utgångstiderna, orsakerna och orden. Filen är ren utom `node:crypto`.
 */
export { createDelningService, byggDelning, byggAdressdelning, delningsId, adressId, delningsNyckel, delningsDisposition, nyttDelningstoken, nyttSlumpslut, hashaKod, kodStammer } from "./delning.js";
export { DELNINGSDAGAR, FORVAL_DELNINGSDAGAR, HANDELSEDAGAR, FORVAL_HANDELSEDAGAR, SIGNERAD_SEKUNDER, TOKENFORM, DELNINGSSLAG, DELNINGSRATTIGHETER, DELNINGSFALT, ADRESSPREFIX, ADRESSSEGMENT, ADRESSDELFORM, MAX_ADRESSDEL, MAX_ADRESSDEL_TOTALT, SLUMPSLUT_TECKEN, SLUMPSLUTFORM, KODLANGD, FELKOD_MAX, FELKOD_FONSTER_MS, adressdel, arAdressdel, nastaAdressdel, foreslaAdress, byggAdress, tolkaAdress, delningsSokvag, delningsUrl, adressUrUppslag, kodFel, normaliseraKod, DELNINGSORSAKER, DELNINGSFEL, DELNINGSFELKODER, DELNINGSSVARSFALT, DELNINGSSVARSFALT_VALFRIA, HANDELSESVARSFALT, HANDELSEFILFALT, MAX_HANDELSEFILER, ANTECKNINGSSVARSFALT, LANKSVARSFALT, LISTSVARSFALT, LISTRADSNYCKEL, LISTRADSKAL, MAX_DELADE_LISTPOSTER, delningsTyp, delningsfel, delningsbesked, ORD_DELNINGSFEL } from "../lib/delning.js";

/*
 * ⛔ FLYTTA EN POST ELLER EN HÄNDELSE TILL EN ANNAN KALENDER (0.123.0, cllp/lifehub.app#371). Att göra en post till en gruppens händelse är en
 * skrivning och en radering i en batch med Admin SDK, och prövningen av medlemskapet hör till servern. Vart något får flyttas (`flyttmal`) och
 * postens tid som en händelses fält (`postensTidsfalt`) är rena funktioner och exporteras även här, så att en nodfunktion inte behöver dra in React.
 */
export { createFlyttaService, FLYTTFELKODER } from "./flytta.js";
export { flyttmal, postensTidsfalt } from "../lib/flytta.js";

/*
 * ⛔ TITEL, ARTIST OCH OMSLAG FÖR EN MUSIKLÄNK (0.128.0, cllp/lifehub.app#378). Serverns halva av den smarta länken i Biblioteket: appen anropar den i en callable och
 * skickar in sin egen `fetch`. Bara https och bara de fyra källornas värdar (inget SSRF), med tidsgräns och tak på svarets storlek. Källan, värdlistan och rubriken hör till de rena
 * filerna och exporteras även här, så att en nodfunktion inte behöver dra in React för dem.
 */
export { lankInfoUrOembed } from "./lankinfo.js";
export { LANKKALLOR, lankKalla, lankRubrik } from "../lib/lankkalla.js";
// (0.186.0, lifehub.app#653) Läsaren och API:t i appen tolkar och bygger adressen till en fil i gruppens repo med samma funktion som vyn.
export { GITHUB_SORTER, GITHUB_LAGEN, githubDokument, githubDokumentUrl } from "../lib/githubdokument.js";

/*
 * ⛔ GÄSTER (0.131.0, cllp/lifehub.app#389, skiva 1; 0.132.0, skiva 2: hela gruppen, se `docs/beslut/0012`). En gäst är en inbjudan och aldrig ett medlemskap eller ett konto, och nyckeln och sessionen hashas med `node:crypto`, som aldrig ska bundlas till en
 * webbläsare. Tjänsten bär inbjudan, återkallelsen, platserna (fem fasta dokument per grupp, `createNew`), räknarna per inbjudan och per IP och sessionen. Konstanterna, formerna och `gastId` är rena
 * och exporteras även här, så att en nodfunktion inte behöver dra in React för dem. Raderna nekas klienten av `gastregelfragment()` (utom att en medlem läser inbjudningarna).
 */
export { createGastService, byggGastinbjudan, gastInbjudningsId, gastnyckelHash, nyGastnyckel, PLATSFRIST_MS, SESSIONSUPPDATERING_MS } from "./gast.js";
export { byggIcs, andringsnyckel, nastaSekvens, ICS_MIME, ICS_PRODID } from "./ics.js";
export {
  GAST_PLATSER_GRATIS, GASTSLAG, GASTGRUPPSLAG, arGruppslag, PROJEKTTAGGFORM, GASTPROJEKTFUNKTIONER, GASTPROJEKTKORTFALT, GASTFUNKTIONER, GASTLANKDAGAR, GASTSESSIONSDAGAR, GASTFEL_MAX, GASTFEL_FONSTER_MS, GASTIP_MAX, GASTIP_FONSTER_MS, GASTNYLANKIP_MAX, GASTNYLANKIP_FONSTER_MS,
  GASTNYLANK_BREV_PER_DYGN, GASTNYLANK_MAX_LANKAR, GASTNYLANK_GILTIG_MS, GASTNYLANK_GOLV_MS, MAX_GASTNAMN, MAX_GASTEPOST, GASTNYCKELFORM, GASTINBJUDNINGSIDFORM, GASTIDFORM, GASTSOKVAG, GASTSOKVAG_TIDIGARE, arGastsidansAdress, GASTFALT, GASTLISTFALT, GASTSVARSFALT,
  GASTORSAKER, GASTFEL, GASTFELKODER, GASTNYLANK_SVAR, GASTSTATUSAR, GASTPLATSNUMMER, GAST_PLATSER_MAX, gastplatsnummer, normaliseraGastepost, normaliseraGasttelefon, normaliseraGastkontakt, gastkontaktnyckel, gastkontaktPaRad, GASTKONTAKTSLAG, MAX_GASTTELEFON_INMATNING, gastId, gastomfangsnyckel, gastplatsId, gastLank, tolkaGastLank, gastStatus,
  GASTGRUPPFUNKTIONER, GASTARENDE_MAX, GASTARENDE_SKANNA_MAX, GASTARENDEKOMMENTARER_MAX, GASTARENDEFALT, GASTARENDEKOMMENTARFALT, byggGastMottagare, gastDelegerad, tolkaGastMottagare, GASTCHATT_SIDA, GASTKALENDER_MAX, GASTBIBLIOTEK_MAX, GASTANROP_PER_MINUT, GASTFIL_PER_DYGN, GASTGRUPPSVARSFALT, GASTOVERSIKTFALT, GASTOVERSIKT_SENASTE, GASTCHATTFALT, GASTHANDELSEFALT, GASTHANDELSETYPFALT, GASTTYPIKONFORM, GASTKALENDERFALT, GASTFILFALT, GASTBIBLIOTEKFALT, GASTPERSONFALT, GASTPERSONINBJUDANFALT, GASTGRUPPLISTFALT, GASTPROJEKTLISTFALT, GASTTIDIGAREMEDLEM, arGastId, GASTNAMNLOS, GASTSKRIV_MAX_TECKEN, GASTSKRIV_PER_MINUT, GASTUPPLADDNING_PER_DYGN, GASTGRUPPATGARDER, gastOmfangGer, gastGruppApi,
  GASTDELTASVAR, GASTDELTAHANDELSEFALT, GASTDELTAATGARDER, GASTDELTARADFALT, GASTDELTALISTFALT,
} from "../lib/gast.js";

/*
 * ⛔ UTSKRIFTENS LÄGE PÅ POSTEN (0.133.0, lifehub.app#349). Appens server sätter och tar bort `utskriftJobb`, och fälten som rensas (`UTSKRIFT_FALT`), tiden ett jobb får leva (`UTSKRIFT_TAK_MS`) och
 * tolkningen av läget (`utskriftLage`) ligger i en ren fil som vyn också läser. En egen lista i appens functions hade glidit isär den dag ett statusfält tillkommer (regel 2).
 */
export { UTSKRIFT_FALT, UTSKRIFT_TAK_MS, UTSKRIFT_TIMEOUT_TEXT, UTSKRIFTJOBB_STATUS, UTSKRIFT_UPPSKATTNING, utskriftLage, uppskattadUtskriftstid, utanUtskrift } from "../lib/utskrift.js";

/*
 * ⛔ ALLT SOM APPENS FUNKTIONER LÄSER UR RAMVERKET, UTAN REACT (0.139.0, cllp/lifehub.app `docs/prestanda-strategi.md`). Mätt mot lifehub.app main: 21 filer i
 * `functions/` importerade huvudingången `ops-framework` för de här namnen, och det kostade 2,4 till 2,7 s och cirka 200 MB vid varje kallstart, mot 60 ms för den här
 * ingången. Namnen exporteras ur SAMMA källmodul som huvudingången (ingen kopia, regel 2), och varje källmodul är ren: `scripts/check-node-side.mjs` följer importgrafen
 * statiskt, och `src/__tests__/nod-ren-ingang.test.js` laddar ingången i en ren Node-process och kräver att varken React, Radix, en komponent eller `dist/` kommer med.
 * Listan som appen behöver står i provet, och är röd om ett namn saknas här.
 *
 * ⛔ 0.139.1: ELVA NAMN TILL (cllp/ops-framework#434). Listan med 32 namn byggdes på importer som stod på en rad, och den flerradiga importen i appens
 * `functions/apikonfig.js` kom inte med. Tillagda, ur samma källmoduler som huvudingången: `arkiveraKalender`, `byggGruppkalender`, `kalenderIdUrNamn`, `nastaOrdning`, `valjForvald`,
 * `validateGruppkalendrar` (appens functions, via bron `functions/ramverkskalendrar.js`) och `postFel`, `olastaI`, `STANDARD_TIDSZON`, `byggMinKalender`, `INBJUDNING_GILTIGHET_DAGAR` (appens prov).
 */
export { AGENTMODELLER, ERSATTA_AGENTMODELLER, FORVALD_AGENTMODELL, modellUrId } from "../lib/agentmodeller.js";
export { GRUPPIKONKATALOG } from "../lib/gruppikonkatalog.generated.js";
export { KALENDERFARGER, arGiltigKalenderfarg, KALENDERIKONER, KALENDERIKONER_ARV, forvaldKalender, arkiveraKalender, byggGruppkalender, byggMinKalender, kalenderIdUrNamn, nastaOrdning, STANDARD_TIDSZON, valjForvald, validateGruppkalendrar } from "../lib/kalendrar.js";
export { MAX_BIBLIOTEKURL, MAX_BIBLIOTEKUTSKRIFT, arLjudpost, arMittBibliotek, byggPost, ljudRubrik, postFel, utskriftFel } from "../lib/bibliotek.js";
export { NALTAGG, arNalad } from "../lib/bibliotek.js";
// ⛔ #772: servern ordnar tavlan och skriver taggar med samma funktioner som vyn. Utan exporten bar lifehub.app kopior i `functions/ramverkskopior.js`.
export { normaliseraTaggar } from "../lib/bibliotek.js";
export { ordnaEfter } from "../lib/kortdragning.js";
export { INBJUDNING_GILTIGHET_DAGAR, byggGrupp, byggMedlemskap, farSkrivaPrivatTillAgent, medlemskapAvslutas, medlemskapsId } from "../lib/grupp.js";
export { byggSamtal, byggTrad, olastaI } from "../lib/samtal.js";
export { epostFel } from "../lib/mejl.js";
export { foreVillkor } from "../data/contract.js";

/*
 * ⛔ ÅTERKOMMANDE JOBB (0.256.0, cllp/lifehub.app#888). Låset, körningen och utfallet i transaktioner mot appens `db`: schemaläggarens varv (`korForfallnaJobb`) och Kör nu
 * (`korJobbNu`). Appen skickar in `db`, samlingen och jobbtyperna. Schemat och nästa körning är samma rena funktioner som vyn räknar med.
 */
export { tilldelaJobb, slutforJobb, korJobbNu, korForfallnaJobb, vitlistaUtfall, JOBB_TIDSGRANS_MS } from "./jobb.js";
export { JOBBSTEG, JOBBLAGEN, JOBBUTFALL, JOBBKODFORM, validateJobbschema, nastaKorning, jobbKorningsId, jobbTidpunkt } from "../lib/jobb.js";

/*
 * ⛔ DELTAGANDET OCH SAMMANSTÄLLNINGEN PÅ SERVERN (0.288.0, cllp/lifehub.app#1067 skiva 3 och 5). Agentens verktyg rapporterar efter en träff, och API:et och
 * agenten tar fram sammanställningen för en grupp och period. Båda måste räkna exakt som panelen: samma rätt (`farRapportera`), samma planerade tid, samma
 * längd i text och samma sammanställning. Förut fanns bara webbens ingång, och appen hade kopior på servern som hölls ihop av jämförande prov (regel 2).
 * Byggarna för deltagarraden och utfallet finns också här (lifehub.app#796):
 * serverns API ska använda panelens modell, utan privata importer eller kopior.
 * Anroparen prövar fortfarande rätten att rapportera. Modulerna importerar ingen React.
 */
export { byggDeltagande, byggUtfall, farRapportera, harSlutat, langdText, minuterMellan, planeradTid, vantarPaDeltagande, ORD_DELTAGANDE } from "../lib/deltagande.js";
export { sammanstall, sammanstallningCsv, csvCell, CSV_AVGRANSARE, ORD_SAMMANSTALLNING, SAMMANSTALLNINGSKOLUMNER, SAMMANSTALLNINGSSTATUS } from "../lib/sammanstallning.js";
