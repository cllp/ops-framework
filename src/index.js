/**
 * Ramverkets publika yta.
 *
 * ⛔ Det som inte står här är inte publikt. `cx` exporteras medvetet inte:
 * finns den tillgänglig är nästa steg att en app sätter ihop sin egen knapp av
 * våra klasser, och då är API:et öppet igen fast via en omväg.
 *
 * Reglerna för hur de här används står i `CLAUDE.md` och i
 * `skills/css-and-components/`.
 */

// ── Skal ───────────────────────────────────────────────────────────────────
export { OpsAppShell, useOppnaSkapa, useOppnaHandelse, useOppnaInspelning } from "./components/OpsAppShell.jsx";
export { PERSONLIGA_VERKTYG_TAK } from "./components/PersonligaVerktyg.jsx";
export { OpsBottomNav } from "./components/OpsBottomNav.jsx";
// 0.57.0, cllp/lifehub.app#2: långtryck på plusset spelar in. Skalet kopplar in dem med `talk`, de är publika för den som bygger egen rad.
export { OpsTalk, useTalk, TALK_PRICKAR } from "./components/OpsTalk.jsx";
// (cllp/ops-framework#677) Ytan har en egen fil: `OpsTalk` hämtar den vid trycket, så skalets startfil bär den inte.
export { OpsInspelning } from "./components/OpsInspelning.jsx";
export { OpsForslag } from "./components/OpsForslag.jsx";
export { FORSLAG_IKONER, MAX_FORSLAG, MAX_FORSLAG_ETIKETT, MAX_FORSLAG_TEXT, forslagUrData, forslagetsFel, kontrolleraForslag, forslagssvar } from "./lib/forslag.js";
export { TALK_ORD, MAX_SEKUNDER, LJUDFORMAT, MIKROFON_SPARRAD_AV_SIDAN, mikrofonenTillatenAvSidan, kanBeOmMikrofon, talkNasta, valjFormat, talkFeltext, webblasarensInspelare } from "./lib/talk.js";
// ⛔ RÖSTSAMTALET BYGGS AV APPEN (0.238.1, cllp/lifehub.app#870): `onAgent` löser till en `Talkrost`, och appen bygger den med samma två
// byggstenar som agentchatten. Utan exporten hade appen fått kopiera logiken (regel 2).
export { samtalssvar, vidareISamtal, talkrostUr, helaMeningar, lasIOrdning, MENING_MINST } from "./lib/talkrost.js";
// ⛔ KALENDERNS KULÖR (0.238.1, cllp/lifehub.app#882): sedan 0.238.0 ritas kalenderns ram och prick med kulören, inte tonen (`lagerFarg`). En app som
// visar eller provar samma färg räknar den med samma funktion, annars en egen kopia av reserven ur id (regel 2).
export { kalenderKulor, kalenderfargKulor } from "./lib/kalenderfarg.js";
export { OpsHub, OpsHubModul, OpsHubTillbaka, OpsGruppHubb } from "./components/OpsHub.jsx";
// ⛔ DRA OCH SLÄPP AV KORT (0.241.0, cllp/lifehub.app#894): från ett grepp, mellan kolumner och inom en kolumn, med finger eller mus. Appens ärendetavla
// använder den. De rena delarna (plats och ordning) är egna, så att appen räknar ordningen med samma funktioner som kroken (regel 2).
export { useKortdragning } from "./components/useKortdragning.js";
export { slappIndex, flyttaIOrdning, ordnaEfter } from "./lib/kortdragning.js";
// EN PROCESS (cllp/lifehub.app#1630): stegen i ordning, lodrätt på smal yta och vågrätt på bred, och ett läge för att ändra dem.
export { OpsProcess, ORD_OPSPROCESS } from "./components/OpsProcess.jsx";
export { OpsVyAtgard } from "./components/OpsTillbaka.jsx";
/* (0.250.0, cllp/lifehub.app#933) Tillbaka med chevron, samma knapp som i panelerna, för en vy som appen själv ritar. */
export { OpsTillbakaKnapp } from "./components/TillbakaKnapp.jsx";
export { OpsModulSida } from "./components/OpsModulSida.jsx";
export { OpsApparArk, ORD_OPSAPPARARK } from "./components/OpsApparArk.jsx";
export { OpsModulRam, ORD_OPSMODULRAM } from "./components/OpsModulRam.jsx";
export { LANGTRYCK_MS, LANGTRYCK_HALLNING_MS, LAGE_PARAM, INSTALLNINGSLAGE, arInstallningslage, medInstallningslage, utanInstallningslage } from "./lib/apparark.js";
export { useLangtryck, LANGTRYCK_KLASS, LANGTRYCK_SYNS, LANGTRYCK_HALLNING, KORTKOMMANDO as LANGTRYCK_KORTKOMMANDO, vibrera as vibreraKort } from "./components/useLangtryck.js";
/*
 * ⛔ AGENTER (0.90.0, inställningsvyn 0.90.2). Ytan är ramverkets. Dokumentet, modellen och nyckeln är appens.
 * Ingen samling här: en andra kopia hade glidit isär från den appen redan skriver.
 */
export { OpsAgenter, ORD_OPSAGENTER } from "./components/OpsAgenter.jsx";
export { agenterManifest } from "./lib/agenterManifest.js";
export { AGENTER_ID, AGENT_PARAM, agentIHref, medAgent, agentInstallningsHref, utanAgenterSomApp, modulerIAppar } from "./lib/agenter.js";
export { AGENTMODELLER, ERSATTA_AGENTMODELLER, FORVALD_AGENTMODELL, modellUrId, modellKanValjas } from "./lib/agentmodeller.js";
export { OpsBrand } from "./components/OpsBrand.jsx";

// ── Åtgärder och ytor ──────────────────────────────────────────────────────
export { OpsButton } from "./components/OpsButton.jsx";
export { OpsCard } from "./components/OpsCard.jsx";
export { OpsView, OpsViewHeader } from "./components/OpsView.jsx";
export { OpsSidoyta } from "./components/OpsSidoyta.jsx";
// 0.94.0: byggstenarna och klasserna för publika sidor (hjälte, avsnitt, löptext, skal, block, uppmaning), se docs/brand.md och README "Publika sidor".
export { OpsPublikHjalte, OpsPublikAvsnitt, OpsPublikText } from "./components/OpsPublik.jsx";
export { OpsPublikSkal, OpsPublikHuvud, OpsPublikFot } from "./components/OpsPublikSkal.jsx";
export { OpsPublikBlock, OpsPublikUppmaning } from "./components/OpsPublikBlock.jsx";
export { PUBLIK_KLASS, PUBLIK_KNAPP, PUBLIK_TONER } from "./lib/publikKlass.js";
// 0.150.0 (#352): raden i en meny och ett fält, så att en app som ritar sin egen kontomeny i `OpsPublikHuvud` (`konto`) inte skriver av klasserna för hand (regel 2).
export { radKlass, faltKlass } from "./lib/radKlass.js";
export { OpsVyValjare } from "./components/OpsVyValjare.jsx";
export { OpsHuvudmenyProvider, useIHuvudmenyn } from "./components/OpsHuvudmeny.jsx";
export { OpsModal } from "./components/OpsModal.jsx";
export { OpsBekrafta } from "./components/OpsBekrafta.jsx";
// cllp/lifehub.app#1840: ett bildfält, ur Biblioteket eller uppladdat.
export { OpsBildfalt } from "./components/OpsBildfalt.jsx";
export { OpsPanelFot } from "./components/OpsPanelFot.jsx";
export { OpsDisclosure, OpsMerInstallningar } from "./components/OpsDisclosure.jsx";
// #157: sektionsrubrik och chip, mätta ur SessionStudios ProfileView.
export { OpsSectionLabel } from "./components/OpsSectionLabel.jsx";
export { OpsChip } from "./components/OpsChip.jsx";

// ── Formulär ───────────────────────────────────────────────────────────────
export { OpsField, OpsInput, OpsTextarea } from "./components/OpsField.jsx";
export { OpsSelect } from "./components/OpsSelect.jsx";
export { OpsDatePicker } from "./components/OpsDatePicker.jsx";
export { OpsTimePicker } from "./components/OpsTimePicker.jsx";
export { OpsCheckbox, OpsSwitch } from "./components/OpsToggle.jsx";
export { OpsToggleRow } from "./components/OpsToggleRow.jsx";
export { OpsRadioGroup } from "./components/OpsRadioGroup.jsx";
export { OpsSlider } from "./components/OpsSlider.jsx";
export { OpsKnob } from "./components/OpsKnob.jsx";
export { OpsSimulatePopover } from "./components/OpsSimulatePopover.jsx";
export { OpsFloatingSummary } from "./components/OpsFloatingSummary.jsx";
export { OpsScrollArea } from "./components/OpsScrollArea.jsx";
export { OpsFilePicker, ORD_OPSFILEPICKER } from "./components/OpsFilePicker.jsx";
export { OpsLjudspelare } from "./components/OpsLjudspelare.jsx";
export { OpsHtmlDokument, OpsHtmlDokumentHamtat, ORD_HTMLDOKUMENT } from "./components/OpsHtmlDokument.jsx";
export { OpsHtmlVy } from "./components/OpsHtmlVy.jsx";
// (0.193.0, cllp/ops-framework#530) En PDF i appens egen vy: sidor, zoom, Presentera i helskärm sida för sida. Vyn och pdf.js läses in först när en PDF ritas.
export { OpsPdfVy } from "./components/OpsPdfVy.jsx";
// (0.223.0, cllp/ops-framework#570) En GeoJSON-fil som karta. MapLibre hämtas först när kartan ritas.
export { OpsKarta, ORD_OPSKARTA } from "./components/OpsKarta.jsx";
// (0.258.0, cllp/lifehub.app#950 skiva 0) Kartans kontrakt: GeoJSON med ett valfritt huvud i `karta`, lagret är `typ`, och ett objekts id är
// bara det som står i filen. Appen och agentens kartverktyg läser och skriver samma form som kartan ritar.
// (cllp/ops-framework#596) Läsningen bor i `geojson.js`, så att en app som läser en karta utan att rita den inte får med `karta.js`.
export { KARTA_PALETT, lasGeojson, lasHuvud } from "./lib/geojson.js";
export { kartansLager, objektId } from "./lib/karta.js";
// ⛔ EN KARTA (cllp/lifehub.app#1842): kartans beskrivning och prövningen av den, samma kod i kartan, i Kartor, hos assistenten och i API:t. Bara den lata vyn och servern
// läser filen, så en startfil ska inte importera de här namnen.
export { IKONER as KARTIKONER, KARTLAGER, SLAG as KARTSLAG, STATUS as KARTSTATUS, TAK as KARTTAK, VADERLAGER, beskrivningTillSamling, httpsLank, provaKarta, provaVarden, slagen as kartslagen } from "./lib/kartbeskrivning.js";
// ⛔ SIE (0.268.0, cllp/lifehub.app#884): samma tolkning i Biblioteket och i appens API, också genom `ops-framework/node`.
export { SIE_ANDELSER, SIE_MIME, avkodaSie, sieDatum, sieFalt, sieOre, tolkaSie } from "./lib/sie.js";
export { SIE_BYTE, SIE_VER_VISAS, SieForhandsvisning } from "./components/SieForhandsvisning.jsx";
// ⛔ KALENDER OCH KONTAKTER (0.269.0, cllp/lifehub.app#884 punkt 5).
export { KALENDERFIL_MIME, KONTAKTFIL_MIME, kalenderRader, kalenderText, kalenderTid, tolkaIcs, tolkaVcf } from "./lib/kalenderfil.js";
export { KALENDERFIL_BYTE, KALENDERFIL_VISAS, KalenderfilForhandsvisning } from "./components/KalenderfilForhandsvisning.jsx";
// ⛔ SPARADE MEJL (0.270.0, cllp/lifehub.app#884 punkt 4).
export { MEJLFIL_MIME, MEJL_DJUP, avkodaRubrik, htmlSomText, tolkaEml } from "./lib/mejlfil.js";
// XML OCH E-FAKTUROR (cllp/lifehub.app#884): Peppol BIS 3 (UBL 2.1) som faktura eller kreditnota, annan XML med indrag.
export { XML_MIME, UBL_NAMNRYMDER, EFAKTURA_RADER, efakturaSort, efakturaUrDokument, tolkaEfaktura, ublOre } from "./lib/efaktura.js";
export { XMLFIL_BYTE, XmlForhandsvisning } from "./components/XmlForhandsvisning.jsx";
export { MEJLFIL_BYTE, MEJLFIL_TECKEN, MejlfilForhandsvisning } from "./components/MejlfilForhandsvisning.jsx";
// ⛔ ZIP-ARKIVETS INNEHÅLL (0.272.0, cllp/lifehub.app#884 punkt 7). Bara förteckningen, ingenting packas upp.
export { ZIP_POSTER_MAX, arSystemfil, tolkaZip, zipRader, lasZippost } from "./lib/zipfil.js";
// RITNINGENS LOGIK, INTE VYN (cllp/lifehub.app#989): vyn bär skissramverkets kärna och nås bara genom Bibliotekets lata visning, så att startfilen inte växer.
export { RITNING_ANDELSE, RITNING_BYTE, RITNINGSSTILAR, SKISS_QA_MEDDELANDE, arRitning, medStil, ritningensStil, tolkaRitning, tolkaSkissRapport } from "./lib/ritning.js";
export { ZIP_BYTE, ZIP_VISAS, ZipForhandsvisning } from "./components/ZipForhandsvisning.jsx";
// ⛔ OFFICE-DOKUMENT (0.277.0, cllp/lifehub.app#884). Excel, Word och PowerPoint tolkade, utan bibliotek, och som text.
export { DOCX_MIME, XLSX_MIME, PPTX_MIME, OFFICE_DEL_BYTE, OFFICE_TOTALT_BYTE, XLSX_BLAD_MAX, XLSX_RADER_MAX, XLSX_KOLUMNER_MAX, DOCX_BLOCK_MAX, DOCX_TECKEN_MAX, PPTX_BILDER_MAX, OFFICE_TABELL_RADER_MAX, OFFICE_TABELL_KOLUMNER_MAX, arDatumformat, excelDatum, kolumnIndex, kolumnNamn, tolkaXlsx, tolkaDocx, tolkaPptx } from "./lib/officefil.js";
export { XML_DJUP_MAX, XML_RADER, XML_TECKEN_RAD, lasXml, avkodaXml, avkodaXmltext, formateraXml, xmlAttr, xmlBarn, xmlForsta, xmlAlla, xmlText } from "./lib/xmlnod.js";
export { OFFICE_BYTE, OfficeForhandsvisning } from "./components/OfficeForhandsvisning.jsx";
// ⛔ iWORK-DOKUMENT (0.298.0, cllp/lifehub.app#884 punkt 3). Förhandsvisningen som Pages, Numbers och Keynote sparar i filen, PDF eller bild. Innehållet läses inte.
export { PAGES_MIME, NUMBERS_MIME, KEYNOTE_MIME, IWORK_FORHANDS_BYTE, IWORK_FORHANDS_POSTER, iworkForhandsvisning } from "./lib/iworkfil.js";
export { IWORK_BYTE, IworkForhandsvisning } from "./components/IworkForhandsvisning.jsx";
export { arPdfDokument, pdfVyAdress, sattPdfWorker } from "./lib/pdfvisning.js";
// (0.192.0, #529) `byggSrcdoc` bor i `lib/htmlruta.js` med zoomen, så att Bibliotekets startfil inte bär rutans skript. Zoomen är rutans egen och exporteras inte.
export { byggSrcdoc } from "./lib/htmlruta.js";
export { ORD_HTMLVERSIONER } from "./components/BibliotekHtmlVersioner.jsx";
export { HTML_SANDBOX, HTML_UTSKRIFTSMEDDELANDE, HTML_UTSKRIFTSSKRIPT, HTML_LANKMEDDELANDE, HTML_LANKSKRIPT, externLankAdress, arHtmlDokument, arVersioneratDokument, htmlVyAdress, htmlText, htmlBytes, VERSIONSFALT, VERSIONSAVGRANSARE, versionsnyckel, nuvarandeVersion, nastaVersionssokvag, byggNyVersion, versionFel, versionslista, byggAterstallning } from "./lib/htmldokument.js";
export { OpsSpelareProvider, OpsSpelaKnapp, OpsSpelarKontroller, useSpelare, ORD_OPSSPELARE } from "./components/OpsSpelare.jsx";
// ⛔ `readAttachment` och `MAX_SIDE` exporteras MED FLIT inte. En app som läser filer
// själv har gått runt komponenten, och då finns två ställen som bestämmer vad som
// ryms. `isImage` och `sizeText` behövs för att VISA en sparad bilaga, alltså
// på andra sidan lagringen, där komponenten inte finns.
export { isImage, isAudio, sizeText, attachmentSize } from "./lib/file.js";
// (#572) HEIC: ett hem för igenkänningen och omvandlingen till JPEG. Avkodaren (libheif) läses in först när en HEIC som webbläsaren inte kan läsa omvandlas.
export { HEIC_TYPER, HEIC_MAX_PUNKTER, HEIC_AVKODAREN_SAKNAS, arHeic, heicTillJpeg } from "./lib/heic.js";
export { TEXTFIL_FRAN, TEXTFIL_TYP, TEXTFIL_MAX_BYTE, textfilnamn, textSomBilaga, arTextbilaga, textensBorjan } from "./lib/textfil.js";

// ── Data ───────────────────────────────────────────────────────────────────
export { OpsList, OpsListRow } from "./components/OpsList.jsx";
// 0.309.0 (cllp/lifehub.app#1240): chevronen åt höger som säger att en rad leder vidare, samma som Inställningarnas och panelens rader. Appens Kräver dig
// ritade den med en egen import ur lucide-react, och appens vakt mot direkta importer släpper inte in en ny.
export { AktivitetIkon, ChevronHogerIkon, KalenderIkon } from "./components/icons.jsx";
export { OpsSvepRad, ANGRA_MS } from "./components/OpsSvepRad.jsx";
// 0.138.0: vågrätt svep på en yta (datumväljaren bläddrar månad, Dagen i appen byter dag), se README "useSidsvep".
export { useSidsvep } from "./components/useSidsvep.js";
export { OpsAtgardsblad } from "./components/OpsAtgardsblad.jsx";
export { OpsDokument } from "./components/OpsDokument.jsx";
export { OpsEventList } from "./components/OpsEventList.jsx";
// 0.327.0 (lifehub.app#1346): den enda listraden, för allt som listas och kan fällas ut. Se README "OpsListrad".
export { OpsListrad, OpsListradLista, ORD_OPSLISTRAD } from "./components/OpsListrad.jsx";
export { RadGester as OpsRadGester } from "./components/RadGester.jsx";
export { OpsBreakdown } from "./components/OpsBreakdown.jsx";
export { OpsAttributes } from "./components/OpsAttributes.jsx";
export { OpsShareChart } from "./components/OpsShareChart.jsx";
export { OpsRankChart } from "./components/OpsRankChart.jsx";
export { OpsTable } from "./components/OpsTable.jsx";
export { OpsStat } from "./components/OpsStat.jsx";
export { OpsEmpty } from "./components/OpsEmpty.jsx";
export { OpsSpinner } from "./components/OpsSpinner.jsx";
export { OpsVantar } from "./components/OpsVantar.jsx";
export { OpsByLifeHub } from "./components/OpsByLifeHub.jsx";
export { OpsDataView } from "./components/OpsDataView.jsx";

// ── Märkning ───────────────────────────────────────────────────────────────
export { OpsPill } from "./components/OpsPill.jsx";
export { OpsCountBadge, OpsFelBadge } from "./components/counter.jsx";
export { OpsSprakProvider, useOpsSprak } from "./components/OpsSprak.jsx";
export { ordet, FASTA_ORD } from "./lib/ord.js";
export { OpsCalendar } from "./components/OpsCalendar.jsx";
export { OpsStatusDot } from "./components/OpsStatusDot.jsx";
export { OpsMarkdown } from "./components/OpsMarkdown.jsx";
export { OpsPrompt } from "./components/OpsPrompt.jsx";
export { OpsActivityButton, OpsActivityDetail, OpsActivityList, OpsActivityListActions } from "./components/OpsActivity.jsx";
export { OpsPanel, OpsPanelHeader, OpsPanelRow } from "./components/OpsPanel.jsx";
export { OpsTag } from "./components/OpsTag.jsx";
export { OpsIdentity } from "./components/OpsIdentity.jsx";
export { OpsAgentMarke, AGENTMARKE_STORLEKAR } from "./components/OpsAgentMarke.jsx";
export { OpsAgentUtseendeValjare, ORD_OPSAGENTUTSEENDEVALJARE } from "./components/OpsAgentUtseendeValjare.jsx";
export { laddaAgentikoner } from "./components/agentikonerLat.js";
export { AGENT_IKONER, AGENT_FARGER, AGENT_FARGTOKEN, AGENT_FORVALSFARG, agentutseende, ritasRadenSomAgent } from "./lib/agentutseende.js";
export { AGENT_IKONNAMN, AGENT_FARGNAMN } from "./lib/agentnamn.js";
export { OpsProvenance } from "./components/OpsProvenance.jsx";
export { OpsRollmarke } from "./components/OpsRollmarke.jsx";
export { OpsFact } from "./components/OpsFact.jsx";

// ── Navigering och meddelanden ─────────────────────────────────────────────
export { OpsTabs, OpsTabPanel } from "./components/OpsTabs.jsx";
export { OpsSegmented } from "./components/OpsSegmented.jsx";
export { OpsFilterChip } from "./components/OpsFilterChip.jsx";
export { OpsFilterPanel, OpsFilterChips, ORD_FILTERBLAD } from "./components/OpsFilterPanel.jsx";
export { OpsHelp } from "./components/OpsHelp.jsx";
export { OpsHjalpSida, ORD_OPSHJALPSIDA } from "./components/OpsHjalpSida.jsx";
export { GENERELL_HJALP, GENERELL_OMRADEN, GRUND_ID } from "./hjalp/generell.js";
export { hjalpSektioner, sokHjalp, sokAvsnitt, utdrag as hjalpUtdrag, aktivHjalpSektion } from "./hjalp/sok.js";
export { byggModulHjalp, hjalpAnkare, hjalpAdress, lasHjalpAnkare, MAX_HJALP_AVSNITT, hjalpPaSprak, saknadeHjalpsprak } from "./lib/modilhjalp.js";
export { OpsControlRow } from "./components/OpsControlRow.jsx";
export { OpsBanner } from "./components/OpsBanner.jsx";
export { OpsToastProvider, useOpsToast } from "./components/OpsToast.jsx";
export { OpsTooltip } from "./components/OpsTooltip.jsx";
export { OpsThemeToggle } from "./components/OpsThemeToggle.jsx";
export { OpsTextstorlek } from "./components/OpsTextstorlek.jsx";
export { OpsFullscreenToggle } from "./components/OpsFullscreenToggle.jsx";
export { OpsIconLink } from "./components/OpsIconLink.jsx";

// ── Datalager ──────────────────────────────────────────────────────────────
export { createDataSource, applyQuery, OPERATIONS, FALT_BORT, foreVillkor } from "./data/contract.js";
export { createMemorySource, createJsonSource, createMemoryStorage } from "./data/adapters.js";
export { createStorageSource, STORAGE_OPERATIONS } from "./data/storage.js";
export { createRoutingSource } from "./data/routing.js";
export { OpsDataProvider, useDataSource, useCollection, useLiveCollection, useDocument } from "./data/useData.jsx";
export { glomLasningar } from "./data/readCache.js";
export { createFirestoreSource } from "./data/firestore.js";
export { createFirebaseStorageSource } from "./data/firebaseStorage.js";
export { createPostgresSource } from "./data/postgres.js";
export { createHttpSource } from "./data/http.js";

// ── Inloggning ─────────────────────────────────────────────────────────────
export { createAuth, createGoogleAuth, OpsAuthProvider, useOpsAuth, OpsAuthGate } from "./auth/auth.jsx";
export { OpsProfil } from "./components/OpsProfil.jsx";
export { OpsInloggning } from "./components/OpsInloggning.jsx";
// ⛔ #164, ANDRA GRANSKNINGEN: `OpsMeny` EXPORTERAS INTE LÄNGRE. Den hade sin
// EGEN hamburgare, vid sidan av `OpsAppShell`s. Menyn är nu en av
// `OpsAppShell`s inbyggda ytor (propen `meny`), ritad i skalets EGEN
// hamburgare (header-popovern på bred skärm, botten-Meny-arket på smal). Se
// `OpsAppShell.jsx` och `src/components/OpsMeny.jsx` (nu bara delade
// innehålls-byggstenar, inget publikt API).
export { OpsMedlemmar } from "./components/OpsMedlemmar.jsx";
export { OpsUtanMedlemskap } from "./components/OpsUtanMedlemskap.jsx";

// ── Hjälpare ───────────────────────────────────────────────────────────────
export { getTheme, setTheme, initTheme } from "./lib/theme.js";
export { getTextstorlek, setTextstorlek, initTextstorlek, TEXTSTORLEKAR, TEXTSKALOR, FORVALD_TEXTSTORLEK } from "./lib/textstorlek.js";
export { identityTone, initials, IDENTITY_TONE_COUNT } from "./lib/identity.js";
export { urgency, splitTodayUpcoming, daysBetween, daysUntil, collectEvents, tidsgrupper, TIDSGRUPPER } from "./lib/events.js";
export { dateKey, todayKey, months, monthGrid, perDay, kalenderfonster, isoVecka, datumOmfang, bandIVecka, filtreraPoster, kalenderNyckelForPost, arPostIDoldKalender, delaPosterPaSynlighet, forvaldKalenderId, EGNA_APPEN, appForTyp, apparFor } from "./lib/calendar.js";
export { readCaseFlow } from "./lib/caseFlow.js";
export { splitMarkdown, splitInline } from "./lib/markdown.js";
export { createPromptSource } from "./lib/prompt.js";
export { createCaseModel } from "./lib/caseModel.js";
export { uppgiftFel, byggUppgift, visaUppgifter } from "./lib/uppgift.js";
export { byggSkapare, laesSkapare, skaparensNamn, arGammalForm, SKAPARTYPER, namnMedVia, byggVia, viaFel, VIAFALT, MAX_NYCKELID, ORD_SKAPARE } from "./lib/skapare.js";

/*
 * ⛔ KATALOGEN OCH SPRÅKEN LIGGER I BÅDA INGÅNGARNA, av samma skäl som
 * `createActivityLog` ovan: konfigurationen läses både av klienten och av det
 * som körs utan skärm. Functions ska kunna fråga vilka sorter som finns utan
 * att dra in React (cllp/bolag-ops#385), och huvudingången kostar 1946 ms mot
 * nodsidans 8 ms, mätt i cllp/ops-framework#93.
 */
export { FASER, AVSLUTADE_FASER, byggKategori, validateKatalog, valjbara, kategorin, arAvslutad, texten, katalognyckel, gruppensRader } from "./lib/katalog.js";
export { SPRAK, RESERVSPRAK, byggNamn, text, arGammalNamn, saknadeSprak } from "./lib/sprak.js";
export { KONFIGHANDELSER, KONFIGLOGGFALT, byggKonfigandring, beskrivKonfigandring, createConfigLog } from "./lib/konfiglogg.js";
export { kopplaBeteenden, beteendet } from "./lib/beteenden.js";

/*
 * ⛔ MODULKONTRAKTET (#128). `defineModule` är data in och data ut, alltså
 * ingen React, så den ligger här av samma skäl som katalogen: ett manifest ska
 * gå att validera av det som körs utan skärm.
 */
export { defineModule, validateModuler, KALLTYPER } from "./lib/modul.js";
export { provaModul, provrapport, GRUPPDATAYTOR, PROV_FRAMMANDE_GRUPP } from "./lib/modulprov.js";
/*
 * Modulernas bidrag till typer (0.42.0, #217): `typer` i `defineModule`, sammanslagningen `bas ∪ bidrag(påslagna)`
 * vid render, ägarens avvikelse (`typavvikelser` på gruppen) och märket «från <modul>».
 */
export { TYPYTOR, MODULTYPAVGRANSARE, MAX_TYPAVVIKELSER, MAX_TYPNAMN, modultypId, delaModultypId, byggTypavvikelser, medAvvikelse, typerForGrupp, bidragForGrupp, typenForRad, typmarke, typensUrsprung, typerTillValg } from "./lib/modultyper.js";
export { arKarna, karnmoduler, medKarna } from "./lib/karna.js";
export { hubbForGrupp, valbaraModuler, hubbPoster, huvudmenyPoster, modulLage, byggOmdirigeringar, omdirigera, kontrolleraOmdirigeringar } from "./lib/hubb.js";
/*
 * Tilläggen (0.60.0, #251, beslut 0003): en app pluggar in i en plats ramverkets yta erbjuder, och ändrar aldrig ytan.
 * `tillagg` i `defineModule`, platserna, filtret på påslagna moduler och raden "Syns på".
 */
export { HANDELSE_PLATSER, INSPELNING_PLATSER, INSTALLNINGAR_PLATSER, SKAPA_PLATSER, BIBLIOTEK_PLATSER, PLATSER, PLATSYTOR, tillaggFor, malForInspelning, synsPa, synsPaText } from "./lib/tillagg.js";
export { visareFor, valjVisare } from "./lib/visare.js";

/*
 * ⛔ KÄLLKONTRAKTET (#129). Registret och granskarna är data in och data ut,
 * alltså ingen React, och ligger här av samma skäl som manifestet: en modul
 * ska gå att validera av det som körs utan skärm.
 *
 * ⛔ YTORNA ÄR TRE KOMPONENTER OCH INTE TRE HOOKAR I VARJE APP. `OpsEventList`,
 * `OpsHelp` och `OpsKatalogInstallning` fortsätter ta emot data, och
 * kopplingen till registret bor i var sin liten komponent. En primitiv som
 * hämtar går inte att använda med data appen redan har.
 */
export { NOTISPRIO, skapaKallregister } from "./lib/kallor.js";
export { useKallor } from "./data/useKallor.jsx";
export { OpsModulHandelser } from "./components/OpsModulHandelser.jsx";
export { OpsModulHjalp } from "./components/OpsModulHjalp.jsx";
export { OpsModulKataloger } from "./components/OpsModulKataloger.jsx";

/*
 * ⛔ DE TRE YTORNA SOM SAKNADES (#140, #141, #142). Architectens avgränsning
 * av #129: kontraktet först, ytorna som egna ärenden. Alla tre läser ur
 * registret och äger sin egen tomhet, sitt fel och sin väntan.
 */
export { OpsSok } from "./components/OpsSok.jsx";
export { OpsNotiser, olasta } from "./components/OpsNotiser.jsx";
export { OpsOversikt, iOrdning } from "./components/OpsOversikt.jsx";

/*
 * ⛔ SKAPA-KONTRAKTET ÄR SPEGELBILDEN AV KÄLLORNA (#150). Källorna läser in i
 * ramverkets ytor, registreringarna skriver ut ur plusset. Den rena logiken
 * ligger för sig eftersom besluten, vilken grupp och vilka typer, måste gå att
 * mäta utan att en Radix-flikrad ritas i jsdom.
 */
export { OpsSkapa } from "./components/OpsSkapa.jsx";
export { OpsSnabbmeny } from "./components/OpsSnabbmeny.jsx";
export { SKAPA_SNABB_ORDNING, APP_IKON, skapaSnabbPoster, apparSnabbPoster } from "./lib/snabbmeny.js";
export { OpsSkapaI } from "./components/OpsSkapaI.jsx";
export { useSkapaPanelStatus, useSkapaPanelKlar, DoljNarKlar, SkapaPanelArKlarKontext } from "./components/skapaPanelStatus.js";
export { useOpsDetaljlage } from "./components/detaljlage.js";
export { skaparFor, kontrolleraSkaparkataloger, typerAttValja, skapalaget } from "./lib/skapa.js";

/*
 * ⛔ GRUPPER OCH MEDLEMSKAP (#136). Formerna är data in och data ut, och
 * regelfragmentet är text in och text ut, alltså ingen React. De ligger här av
 * samma skäl som katalogen: en grupp måste gå att bygga och validera av det som
 * körs utan skärm, och reglerna genereras av ett skript.
 */
export { BILDTYPER, MAX_BILDBYTE, ROLLER, MEDLEMSTYPER, MEDLEMSSTATUS, AGENT_NAMN, agentId, agentMedlemskap, arInbjudenAgent, farSkrivaPrivatTillAgent, agentensAgare, INBJUDNINGSSTATUS, TEMAN, MEDLEMSKAPSAVGRANSARE, MAX_PRESENTATION, GRUPPIKONER, GRUPPINITIALER_FORM, MAX_GRUPPBESKRIVNING, MAX_GRUPPORT, EXTERNTYPER, MAX_EXTERNA, MAX_EXTERNREPO, MAX_EXTERNLABEL, MAX_EXTERNHEMLIGHET, INBJUDNING_GILTIGHET_DAGAR, byggAnvandare, byggGrupp, byggExternaDatakallor, byggMedlemskap, medlemskapAvslutas, byggInbjudan, medlemskapsId } from "./lib/grupp.js";
export { gruppmarkeProps, gruppikonKomponent, ARV_GRUPPIKON, ARV_PROFILIKON, personmarkeProps } from "./lib/gruppikoner.js";
export { personmarke } from "./lib/personmarke.js";
export { gruppikonSvg } from "./lib/gruppikonsvg.js";
export { arGiltigProfilikon } from "./lib/markeformer.js";
export { GRUPPKULORFORSLAG, GRUPPKULOR_FORM, fargTillKulor, kulorTillFarg, gruppKulor, narmasteKulornamn } from "./lib/gruppfarg.js";
export { STANDARDPALETT, PALETT_LAGEN, PALETT_NYCKLAR, PALETT_HEXFORM, PALETT_TOKEN, PALETT_STIL_ID, arHexfarg, normaliseraHex, lasPalett, byggPalett, kontrastkvot, harledPalett, granskaPalett, palettTillCss, palettStil, tillampaPalett } from "./lib/palett.js";
export { OpsFargruta, OpsPalettForhandsvisning } from "./components/OpsPalett.jsx";
export { hallbarLjushet, palettBesked, riktningsbesked } from "./lib/palettomfang.js";
export { OpsFargval, ORD_OPSFARGVAL } from "./components/OpsFargval.jsx";
export { GRUPPIKON_SVENSKA, gruppikonEtikett } from "./lib/gruppikonnamn.js";
export { GRUPPIKONKATALOG } from "./lib/gruppikonkatalog.generated.js";
export { sokGruppikoner, forslagUrGruppnamn, VANLIGA_GRUPPIKONER } from "./lib/gruppikonsok.js";
export { medlemsinfo, arNyckelmedlem, NYCKELMEDLEM_PREFIX, medlemsraknare, medlemsTidText, medlemslistanUr } from "./lib/gruppmedlemmar.js";
export { personnamn, NAMN_SAKNAS, NAMN_LADDAS, NAMN_RESERV } from "./lib/personnamn.js";
export { OpsGruppSida } from "./components/OpsGruppSida.jsx";
export { OpsMedlemsrad } from "./components/OpsMedlemsrad.jsx";
export { OpsMedlemslista, ORD_OPSMEDLEMSLISTA } from "./components/OpsMedlemslista.jsx";
export { OpsPersonDetalj, OpsAgentDetalj, ORD_OPSMEDLEMSDETALJ } from "./components/OpsMedlemsdetalj.jsx";
export { OpsAgentVaken, ORD_OPSAGENTVAKEN } from "./components/OpsAgentVaken.jsx";
export { agentVakenLage, statusDokForAgent, agentensStatustext, agentenArVackt } from "./lib/agentvaken.js";
export { regelfragment, gruppadSamling, generateRules, lagringsregelfragment, katalogregelfragment, konfigloggregelfragment, samtalsregelfragment, kalenderregelfragment, kalendervalsregelfragment, handelseregelfragment, bibliotekregelfragment, versionsregelfragment, platsregelfragment, minnesregelfragment, modulinstallningsregelfragment, beskrivenappdataregelfragment, beskrivningsregelfragment, delningsregelfragment, gastregelfragment } from "./lib/regler.js";
/*
 * ⛔ MEJLKÖNS REGLER (0.76.0, #101). Text in och text ut, ingen React, och inget
 * beroende till transporten. Fragmentet står för sig: klienten läser inte kön
 * och skriver den inte. Själva kön och utskicket ligger på nodsidan.
 */
export { mejlregelfragment, EPOSTFORM, epostFel } from "./lib/mejl.js";
/*
 * ⛔ KALENDRARNA (0.36.0, #179 F0): gruppens kalendrar (en katalog på typernas motor), mina kalendrar och posterna i
 * dem. Formerna och tidszonen är rena funktioner, och samlingsnamnen skickar appen in till `kalenderregelfragment`.
 */
export { KALENDERFARGER, arGiltigKalenderfarg, KALENDERIKONER, KALENDERIKONER_ARV, KALENDERFALT, MINKALENDERFALT, KALENDERPOSTFALT, MAX_KALENDERNAMN, MAX_POSTTITEL, MAX_POSTBESKRIVNING, MAX_POSTPLATS, STANDARD_TIDSZON, byggGruppkalender, STANDARDKALENDER_ID, STANDARDKALENDER_NAMN, standardGruppkalender, validateGruppkalendrar, forvaldKalender, gruppkalendernyckel, byggMinKalender, validateMinaKalendrar, lasMinKalender, lasMinaKalendrar, lasKalenderpost, kalenderformFel, kalenderformMatning, kalenderformSlutkod, MAX_KALENDERID, MAX_KALENDERIKON, byggKalenderpost, postTillRad, KALENDERPOST_HANDELSEPREFIX, postHandelseId, postIdUrHandelseId, postTillHandelse, kontrolleraTidszon, idagI, ORDNINGSSTEG, kalenderIdUrNamn, nastaOrdning, flyttaKalender, valjForvald, arkiveraKalender, kalenderval } from "./lib/kalendrar.js";
/*
 * ⛔ FLYTTA EN POST ELLER EN HÄNDELSE TILL EN ANNAN KALENDER (0.123.0, cllp/lifehub.app#371). `flyttmal` svarar på vart något får flyttas och
 * `postensTidsfalt` är postens tid som en händelses fält. Själva flytten är serverns (`createFlyttaService` i `ops-framework/node`).
 */
export { flyttmal, postensTidsfalt } from "./lib/flytta.js";
/*
 * ⛔ KALENDERLAGER (0.90.7). Synligheten är personens, i webbläsarens minne. Färgen är identitetspaletten.
 * Ingen samling och ingen gruppton.
 */
export { lagerNyckel, lasDoldaLager, synligaLager, lagerFarg } from "./lib/kalenderlager.js";
/*
 * ⛔ KALENDRARNA SOM EN LISTA, ETT MINNE (0.134.0, cllp/lifehub.app#402). Vilka kalendrar som syns och hur de visas (Händelser, Ram eller Båda) är personens val per grupp, i ETT minne.
 * `OpsCalendar kalenderMinne` använder det själv; en vy som ska följa samma val (Idag) kallar `useKalenderSynlighet` med samma `minne` och samma `kalendrar`. Lagret ovan är föråldrat.
 */
export { KALENDERVISNINGAR, FORVALD_KALENDERVISNING, kalenderSynlighetNyckel, lasKalenderSynlighet, skrivKalenderSynlighet, arKalenderSynlig, kalenderVisning, vaxlaKalenderSynlighet, sattKalenderVisning, aterstallKalenderSynlighet, visaAllaKalendrar, synligaKalenderRader, arForvaldSynlighet, rensaKalenderSynlighet, kalenderValDokument, kalenderValForManga, harKalenderVal, visaBaraKalender, arEnsamSynlig, doldaKalenderIds, KALENDERVALFALT, MAX_KALENDERVAL, MAX_KALENDERVALGRUPP } from "./lib/kalendersynlighet.js";
export { useKalenderSynlighet } from "./lib/useKalenderSynlighet.js";
/*
 * ⛔ KALENDERVALEN FÖLJER KONTOT, LÅNGTRYCK VISAR BARA EN, TVÅ RAMAR OCH DAGEN (0.151.0, CP 2026-10-28).
 * `createKalendervalskalla` är kontots halva (ett dokument per person och grupp, `kalendervalsregelfragment` är reglerna: bara personen själv), och `OpsCalendar kalenderKonto` / `useKalenderSynlighet({ konto })` tar
 * `källa.konto(uid, gruppId)`. Appens Dagen frågar `useKalenderSynlighet().dela(poster)` vad som är dolt och ritar de dolda blekta (`DOLD_RAD_KLASS`) och märkta (`OpsDoldMarke`), på samma sätt som månadsvyns snabbtitt.
 */
export { createKalendervalskalla } from "./data/kalendervalskalla.js";
export { kalenderRamar, kalenderRamarAlla, ramarEfterText, ORD_KALENDERRAMAR, MAX_KALENDERRAMAR } from "./lib/kalenderramar.js";
export { OpsDoldMarke, DOLD_RAD_KLASS, ORD_OPSDOLDMARKE } from "./components/OpsDoldMarke.jsx";
/*
 * ⛔ LISTAN KALENDRAR ÄR EN, OCH ANVÄNDS PÅ VARJE STÄLLE (0.225.0, CP 2026-11-13: "VI skall ha enhetligt, alltså så lite dublicerad kod som möjligt").
 * Idag ritade en egen lista med `OpsToggleRow`, Kalender den här med strömbrytare. Nu exporteras den, så att appens Idag ger samma rader, samma bock och samma långtryck.
 */
export { OpsKalenderLista, ORD_OPSKALENDERLISTA } from "./components/OpsKalenderLista.jsx";
/*
 * ⛔ TILLGÄNGLIGHETEN (0.61.0, #259 skiva 1): vem i gruppen som är borta eller upptagen en dag, härledd ur posterna och aldrig
 * lagrad. En post med läget `dold` räknas inte alls. Hörnbrickan i `OpsCalendar` får `bortaAntal` via `dagdekor`.
 */
export { tillganglighetForDag, bortaAntal } from "./lib/tillganglighet.js";
/*
 * ⛔ HANTERA KALENDRAR OCH HÄNDELSEMODELLEN (0.37.0, #179 F2 och F3): hanteringen (`OpsKalendrar`), källan som läser och
 * skriver kalendrarna, kontraktet för en händelse i en kalender, och svaren Kommer / Kommer inte med inkorgens rader
 * härledda ur händelserna och svaren.
 */
export { OpsKalendrar } from "./components/OpsKalendrar.jsx";
/*
 * ⛔ DELA EN EGEN KALENDER, BARA LÄSNING (0.154.0, cllp/lifehub.app#485). En delning är en rad i appens samling (`kalenderregelfragment({ kalenderdelningar })`), och
 * reglerna släpper in mottagarens läsning av kalendern och posterna medan raden finns. `OpsKalendrar delning` ritar Dela, `deladeKalendrar` och `deladKalenderTillVal`
 * gör mottagarens rader i listan Kalendrar, och `deladPostTillRad` hennes poster i kalendern.
 */
export {
  KALENDERDELNINGFALT,
  KALENDERDELNING_AVGRANSARE,
  KALENDERDELNING_PERSON,
  KALENDERDELNING_GRUPP,
  DELNINGSUID_FORM,
  MAX_DELNINGSGRUPP,
  kalenderdelningId,
  byggKalenderdelning,
  lasKalenderdelningar,
  kalendermottagare,
  delningarAvKalender,
  deladKalenderRadId,
  deladeKalendrar,
  ORD_KALENDERDELNING,
  deladKalenderTillVal,
  DELADPOST_HANDELSEPREFIX,
  deladPostHandelseId,
  deladPostUrHandelseId,
  deladPostTillRad,
  deladPostTillHandelse,
  DELADPOST_UTAN_PROPS,
  panelForDeladPost,
} from "./lib/kalenderdelning.js";
export { KalenderDelning, ORD_KALENDERDELNINGSDIALOG } from "./components/KalenderDelning.jsx";
export { OpsSvar, OpsSvarSummor, OpsSvarsknappar, OpsSvarsrad, ORD_OPSSVAR } from "./components/OpsSvar.jsx";
export { OpsDeltagande, ORD_OPSDELTAGANDE } from "./components/OpsDeltagande.jsx";
export { DELTAGANDEFALT, UTFALLSFALT, DELTAGARIDFORM, MAX_DELTAGARE, ORD_DELTAGANDE, giltigTidpunkt, minuterMellan, planeradTid, harSlutat, utfallFel, byggUtfall, byggDeltagande, forvalDeltagande, langdText, sammanstallDeltagande, farRapportera, vantarPaDeltagande, vantarText } from "./lib/deltagande.js";
export { SAMMANSTALLNINGSSTATUS, SAMMANSTALLNINGSKOLUMNER, ORD_SAMMANSTALLNING, CSV_AVGRANSARE, sammanstall, sammanstallningCsv, csvCell } from "./lib/sammanstallning.js";
export { OpsKommentarer, OpsKommentarsrad, ORD_OPSKOMMENTARER, ORD_OPSKOMMENTARSRAD } from "./components/OpsKommentarer.jsx";
/*
 * ⛔ HÄNDELSEPANELEN (0.40.0, #214): en händelse på en egen sida med Tillbaka, öppnad av en rad i Idag (`OpsEventList`) eller en post i kalenderns
 * dagpanel (`OpsCalendar`) som bär `handelseId`. Skalet äger adressen (`?handelse=<id>`) och Tillbaka (`OpsAppShell` `handelsepanel`), appen ritar
 * panelen ur sin egen källa med `OpsHandelsePanel` och sätter `svar` till sitt `OpsSvar`.
 */
export { OpsHandelsePanel } from "./components/OpsHandelsePanel.jsx";
/* (0.121.0, cllp/lifehub.app#366) En händelses filer: sektionen "Filer", `OpsBibliotek` inbäddad för händelsens plats. Appen skickar den som `filer` till panelen. */
export { OpsHandelsefiler, ORD_OPSHANDELSEFILER } from "./components/OpsHandelsefiler.jsx";
export { OpsPlatsfiler, ORD_OPSPLATSFILER } from "./components/OpsPlatsfiler.jsx";
export { OpsBilagekopiering, KopieraBilagaKnapp, ORD_BILAGEKOPIERING } from "./components/BilageKopiering.jsx";
export { ORD_BIBLIOTEKPLATSER } from "./components/BibliotekPlatser.jsx";
export { HANDELSEPARAM, handelseHref } from "./lib/handelsepanel.js";
/*
 * ⛔ EN RAD, EN PANEL (0.145.0, cllp/ops-framework#446): varje rad i kalendern och Idag öppnas i samma panel, med en knapprad som alltid står på samma ställe och Dela på alla rader.
 * Radens id har formen `<källa>:<id>` (`byggRadId`, `lasRadId`). Appen anger källorna som ett manifest (`radkallor` på `OpsAppShell`, eller på `OpsCalendar` och `OpsEventList`), ramverket äger id-formen,
 * panelen (`OpsRadPanel`) och knappradens plats, och vet aldrig vad Ekonomi eller GitHub är. Se `lib/radkallor.js`.
 */
export { byggRadId, lasRadId } from "./lib/radkallor.js";
export { OpsRadPanel } from "./components/OpsRadPanel.jsx";
export { createKalenderkalla, createSvarskalla, createKommentarkalla, createDeltagandekalla } from "./data/kalenderkalla.js";
export { HANDELSEKONTRAKT, DATUM_EJ_SATT, SVARSVAL, SVARSFALT, handelsefel, handelsensKalenderId, handelsensDagar, byggSvar, sammanstallSvar, harPasserat, svarsrader, KOMMENTARFALT, MAX_HANDELSEKOMMENTAR, KOMMENTARBILAGA_TYPER, MAX_KOMMENTARBILAGA, MAX_BILAGENAMN, KOMMENTARBILAGAFALT, kommentarbilagaFel, LASMARKESFALT, byggKommentar, kommentarsrader } from "./lib/handelsemodell.js";

/*
 * ⛔ GRUPPLÄGET (#139, #190). Besluten är rena funktioner och ligger därför här:
 * vilken grupp som är aktiv och vad navet visar måste gå att prova utan en skärm.
 *
 * ⛔ 0.35.0: DET FINNS ALLTID EXAKT EN AKTIV GRUPP, OCH VARJE LÄSVÄG GÄLLER BARA
 * DEN. Läget "Alla mina grupper" och läsningen över flera grupper är borttagna
 * (`ALLA_GRUPPER`, `valtLage`, `navForLage`, `gruppenAttSkapaI`, `grupperAttFraga`,
 * `slaIhopSvar`, `listaPerGrupp`, `raderPerGrupp`, `OpsGruppfilter`,
 * `OpsGruppmarke`). `medAktivGrupp` lägger den aktiva gruppen på list, subscribe
 * och read.
 *
 * ⛔ `gruppLista` OCH `gruppSkapa` KRÄVER `groupId`, och det är ett typkrav som
 * `check-gruppfraga` bevisar genom att köra tsc mot en fråga utan grupp.
 */
export { minaGrupper, aktivGrupp, navForGrupp, grupplagetsNyckel, lasAktivGrupp, sparaAktivGrupp, ledandeForst } from "./lib/grupplage.js";
export { LEDARROLLER, arLedare } from "./lib/ledare.js";
export { gruppLista, gruppSkapa } from "./data/gruppkalla.js";
export { medAktivGrupp } from "./data/aktivgrupp.js";
export { OpsGruppvaljare } from "./components/OpsGruppvaljare.jsx";
export { OpsGruppanel, OpsGruppvaxlare, ORD_OPSOVERSIKT } from "./components/OpsGruppanel.jsx";
export { OpsHubblista } from "./components/OpsHubbar.jsx";
export { OpsGruppFormular } from "./components/OpsGruppFormular.jsx";
export { OpsGruppmarkeValjare } from "./components/OpsGruppmarkeValjare.jsx";
export { OpsIkonValjare, ORD_IKONVALJARE } from "./components/OpsIkonValjare.jsx";
export { OpsFargvalLat, ORD_OPSFARGVAL_LAT } from "./components/OpsFargvalLat.jsx";
export { sakerstallAnvandare, sparaInstallningar, andringen, PROFILENS_FALT } from "./lib/profil.js";
export { createCatalogSource } from "./data/katalogkalla.js";
export { BIBLIOTEKTYPER, anteckningsrubrikNu, BIBLIOTEKFLIKAR, BIBLIOTEKFALT, FILFALT, FILMIME, MAX_BIBLIOTEKRUBRIK, MAX_BIBLIOTEKTEXT, MAX_BIBLIOTEKURL, MAX_BIBLIOTEKFIL, MAX_BIBLIOTEKLJUD, filTak, mimeUrFilnamn, mimeForFil, CSV_MIME, GEOJSON_MIME, ZIP_MIME, BILAGAMIME, arKartfil, arSieFil, kalenderfilSort, arMejlfil, arXmlfil, arZipfil, officefilSort, iworkfilSort, MAX_BIBLIOTEKFILNAMN, MAX_BIBLIOTEKSOKVAG, MAX_BIBLIOTEKUTSKRIFT, IDE_MAX_SEKUNDER, LJUD_STOLPAR, MAX_LJUD_MS, ADRESSFORM, inmatningsfel, filInmatningsfel, filFel, filSort, LJUDFIL_ACCEPT, ljudfilFel, arLjudpost, arDelbar, filMimeMonster, filContentTypeMonster, versioneradContentTypeMonster, lagringsContentType, lagringsContentDisposition, HTML_MIME, RITNING_MIME, KARTA_MIME, KARTA_ANDELSE, VERSIONERADMIME, arVersioneratMime, HTML_DISPOSITIONSMONSTER, MAX_HTMLVERSION, HTMLVERSIONSFALT, arHtmlMime, htmlVersionFel, avkodaTextfil, TEXTFORHANDS_BYTE, normaliseraMime, utskriftFel, ideRubrik, ljudRubrik, ljudDatum, peaksGiltiga, kodaToppar, avkodaToppar, ljudMetaFel, postFel, byggPost, filtreraBibliotek, ARKIVTAGG, arArkiverad, NALTAGG, arNalad, normaliseraAdress, farAndra, farFlyttaTill, MAX_TAGGAR, MAX_TAGGLANGD, TAGGFORM, normaliseraTagg, normaliseraTaggar, taggarFel, allaTaggar, taggfarg, TAGGFARGER, MITT_PREFIX, MITTFORM, mittBibliotek, arMittBibliotek, mittJag, HANDELSE_PREFIX, HANDELSEIDFORM, HANDELSEFORM, handelseBibliotek, arHandelseBibliotek, handelsedelar, ARENDE_PREFIX, ARENDEIDFORM, ARENDEFORM, arendeBibliotek, arArendeBibliotek, arendedelar, arObjektbibliotek, gruppForPlats, PLATS_PREFIX, PLATSIDFORM, PLATSFORM, platsBibliotek, arPlatsBibliotek, platsdelar, MAX_LISTPOSTER, POSTIDFORM, BILDFORM, listaFel } from "./lib/bibliotek.js";
export { PLATSFALT, PLATSFALT_FORVALTAD, FORVALTNINGSFALT, MAX_FORVALTARE, arForvaltad, byggForvaltadPlats, uppdateraForvaltadPlats, MAX_PLATSNAMN, PLATSER_UTAN_SOK, platsnyckel, harledPlatsId, ORD_PLATSNAMNFEL, platsnamnFel, platsidFel, byggPlats, platsFranRad, lasPlatser, platsval, farAndraPlats } from "./lib/platser.js";
export { createPlatskalla } from "./data/platskalla.js";
/* (0.128.0, cllp/lifehub.app#378) Smart länk och listor i Biblioteket: källan ur adressen, rubriken ur titel och artist, och en listas rader mot platsens poster. */
export { LANKKALLOR, KALLOR, lankKalla, lankKallnamn, lankRubrik, lankkallaForm } from "./lib/lankkalla.js";
export { GITHUB_SORTER, GITHUB_LAGEN, githubDokument, githubDokumentUrl, githubMarkdown } from "./lib/githubdokument.js";
export { ORD_LISTRAD, LISTRADTEXT, LISTA_I_LISTA_TEXT, LISTA_FLYTT_TEXT, losLista, listorAttLaggaI, kandidaterForLista, laggTillPost, listaFullText, taBortPost } from "./lib/biblioteklista.js";
export { createBibliotekskalla, flyttaBibliotekspost, bilagaKanKopieras, kopieraBilagaTillPlats } from "./data/bibliotekkalla.js";
export { OpsBibliotek } from "./components/OpsBibliotek.jsx";
export { OpsTaggPiller, OpsTaggRad, OpsTaggFilter, ORD_TAGGAR } from "./components/OpsTaggar.jsx";
// 0.119.0 (lifehub.app#356): publik delning av en biblioteksfil. Vyn och det den delar med servern. Tokenet och tjänsten ligger i `ops-framework/node`.
export { OpsDelad } from "./components/OpsDelad.jsx";
export { OpsDeladSida } from "./components/OpsDeladSida.jsx";
export { DeladFel } from "./components/DeladFel.jsx";
export { PublikHuvud } from "./components/PublikHuvud.jsx";
// 0.204.0: appens ordmärke i huvudet, samma på gästens sida och de delade sidorna.
export { ORD_PUBLIKMARKE, PUBLIK_MARKE_KLASS, PublikMarke, publikMarkeLank } from "./components/PublikMarke.jsx";
export { ORD_OPSDELAD } from "./lib/deladord.js";
// 0.125.0 (lifehub.app#377): samma delning för en händelse, med en läsbar adress (`/g/<grupp>/event/<händelse>` och `/g/<grupp>/lib/<fil>`), en valfri kod och en publik sida med eget huvud och språkval.
export { OpsDeladHandelse, ORD_OPSDELADHANDELSE } from "./components/OpsDeladHandelse.jsx";
export { ORD_DELADKOD } from "./components/DeladKod.jsx";
export { ORD_DELALANK } from "./components/DelaLankFalt.jsx";
export { ORD_LANKRAD } from "./components/LankRad.jsx";
export { ORD_HANDELSEDELNING } from "./components/HandelseDelning.jsx";
export { ORD_MEJLALANK } from "./components/MejlaLank.jsx";
export { DELAD_SPRAKNYCKEL, webblasarSprak, valdSprak, lasSparatSprak, sparaSprak, kortDatum, antalDagar, deladTid } from "./lib/deladdatum.js";
export { DELNINGSDAGAR, FORVAL_DELNINGSDAGAR, HANDELSEDAGAR, FORVAL_HANDELSEDAGAR, SIGNERAD_SEKUNDER, TOKENFORM, DELNINGSSLAG, DELNINGSRATTIGHETER, DELNINGSFALT, ADRESSPREFIX, ADRESSSEGMENT, ADRESSDELFORM, MAX_ADRESSDEL, MAX_ADRESSDEL_TOTALT, SLUMPSLUT_TECKEN, SLUMPSLUTFORM, KODLANGD, FELKOD_MAX, FELKOD_FONSTER_MS, adressdel, arAdressdel, nastaAdressdel, foreslaAdress, byggAdress, tolkaAdress, delningsSokvag, delningsUrl, adressUrUppslag, kodFel, normaliseraKod, DELNINGSORSAKER, DELNINGSFEL, DELNINGSFELKODER, DELNINGSSVARSFALT, DELNINGSSVARSFALT_VALFRIA, HANDELSESVARSFALT, HANDELSEFILFALT, MAX_HANDELSEFILER, ANTECKNINGSSVARSFALT, LANKSVARSFALT, LISTSVARSFALT, LISTRADSNYCKEL, LISTRADSKAL, MAX_DELADE_LISTPOSTER, delningsTyp, delningsfel, delningsbesked, ORD_DELNINGSFEL } from "./lib/delning.js";
/*
 * 0.131.0 (cllp/lifehub.app#389): gäster. En gäst är en inbjudan och aldrig ett konto eller ett medlemskap. Konstanterna, formerna, texterna och `gastId` ligger här (vyn och reglerna läser dem),
 * nyckeln, sessionen och tjänsten i `ops-framework/node`. Vyerna: medlemmens lista och gästens egen sida.
 */
export {
  GAST_PLATSER_GRATIS, GASTSLAG, GASTGRUPPSLAG, arGruppslag, PROJEKTTAGGFORM, GASTPROJEKTFUNKTIONER, GASTPROJEKTKORTFALT, GASTFUNKTIONER, GASTLANKDAGAR, GASTSESSIONSDAGAR, GASTFEL_MAX, GASTFEL_FONSTER_MS, GASTIP_MAX, GASTIP_FONSTER_MS, GASTNYLANKIP_MAX, GASTNYLANKIP_FONSTER_MS,
  GASTNYLANK_BREV_PER_DYGN, GASTNYLANK_MAX_LANKAR, GASTNYLANK_GILTIG_MS, GASTNYLANK_GOLV_MS, MAX_GASTNAMN, MAX_GASTEPOST, GASTNYCKELFORM, GASTINBJUDNINGSIDFORM, GASTIDFORM, GASTSOKVAG, GASTSOKVAG_TIDIGARE, arGastsidansAdress, GASTFALT, GASTLISTFALT, GASTSVARSFALT,
  GASTORSAKER, GASTFEL, GASTFELKODER, GASTNYLANK_SVAR, GASTSTATUSAR, GASTPLATSNUMMER, GAST_PLATSER_MAX, gastplatsnummer, normaliseraGastepost, normaliseraGasttelefon, normaliseraGastkontakt, gastkontaktnyckel, gastkontaktPaRad, GASTKONTAKTSLAG, MAX_GASTTELEFON_INMATNING, gastId, gastomfangsnyckel, gastplatsId, gastLank, tolkaGastLank, gastStatus,
  GASTGRUPPFUNKTIONER, GASTARENDE_MAX, GASTARENDE_SKANNA_MAX, GASTARENDEKOMMENTARER_MAX, GASTARENDEFALT, GASTARENDEKOMMENTARFALT, byggGastMottagare, gastDelegerad, tolkaGastMottagare, GASTCHATT_SIDA, GASTKALENDER_MAX, GASTBIBLIOTEK_MAX, GASTANROP_PER_MINUT, GASTFIL_PER_DYGN, GASTGRUPPSVARSFALT, GASTOVERSIKTFALT, GASTOVERSIKT_SENASTE, GASTCHATTFALT, GASTHANDELSEFALT, GASTHANDELSETYPFALT, GASTTYPIKONFORM, GASTKALENDERFALT, GASTFILFALT, GASTBIBLIOTEKFALT, GASTPERSONFALT, GASTPERSONINBJUDANFALT, GASTGRUPPLISTFALT, GASTPROJEKTLISTFALT, GASTTIDIGAREMEDLEM, arGastId, GASTNAMNLOS, GASTSKRIV_MAX_TECKEN, GASTSKRIV_PER_MINUT, GASTUPPLADDNING_PER_DYGN, GASTGRUPPATGARDER, gastOmfangGer, gastGruppApi,
  GASTDELTASVAR, GASTDELTAHANDELSEFALT, GASTDELTAATGARDER, GASTDELTARADFALT, GASTDELTALISTFALT,
  gastSerBibliotekspost, GASTPOSTKORTFALT,
} from "./lib/gast.js";
export { OpsGastLista, ORD_OPSGASTLISTA } from "./components/OpsGastLista.jsx";
export { OpsGastSida, ORD_OPSGASTSIDA } from "./components/OpsGastSida.jsx";
export { sparaGastSession } from "./lib/gastminne.js";
/*
 * 0.132.0 (cllp/lifehub.app#389, skiva 2): hela gruppen. Gästens bantade gränssnitt (`OpsGastGrupp`: chatt, kalender, ärenden, bibliotek) och dess delar. `OpsSvarSummor` är svaren som summor, för den som
 * inte får se vem som svarat.
 */
export { OpsGastGrupp, ORD_OPSGASTGRUPP } from "./components/OpsGastGrupp.jsx";
export { OpsGastChatt, ORD_OPSGASTCHATT } from "./components/OpsGastChatt.jsx";
export { OpsGastArenden, ORD_OPSGASTARENDEN } from "./components/OpsGastArenden.jsx";
export { OpsGastMottagare, ORD_OPSGASTMOTTAGARE } from "./components/OpsGastMottagare.jsx";
export { MINNESKALLOR, MINNESFALT, MINNESKALLAFALT, MAX_MINNESTEXT, MAX_MINNESID, farAndraMinne, minnesradFel, byggMinnesrad } from "./lib/minne.js";
export { createMinneskalla } from "./data/minneskalla.js";
export { OpsMinne } from "./components/OpsMinne.jsx";
export { OpsKatalogInstallning } from "./components/OpsKatalogInstallning.jsx";
export { OpsModulTyper } from "./components/OpsModulTyper.jsx";
export { OpsInstallningar, OpsInstallningslankar, ORD_OPSINSTALLNINGAR, useInstallningspanel } from "./components/OpsInstallningar.jsx";
export { installningsSektioner } from "./components/installningsSektioner.jsx";
/*
 * ⛔ IKONLEXIKONET (cllp/lifehub.app#634): betydelse till Lucide-ikon, en bild per betydelse. Designgenomgången 2026-11-04
 * såg samma ikon betyda filter, Inställningar och en väljare på samma skärmar. Appen ritar sina betydelser ur samma karta.
 */
export { IKON_FOR } from "./components/ikonlexikon.js";
export { SENSORIKON_FOR } from "./components/sensorikoner.js";
/*
 * ⛔ HELSKÄRMEN FÖR EN YTA SOM APPEN RITAR (0.249.0, cllp/lifehub.app#921). CP 2026-11-21 om Tavlan: "att den kan öppnas i helskärm, precis som html och pdf".
 * Samma krok som PDF-vyn, HTML-dokumentet och kartan: webbläsarens helskärm där den finns, annars ett fast lager (iPhone ger inte ett element helskärm).
 */
export { useHelskarm } from "./components/useHelskarm.js";
export { ORD_HELSKARM } from "./lib/helskarmord.js";
/*
 * ⛔ MODULENS INSTÄLLNINGAR (0.88.0, en plats 0.89.0). Pinnen "Visa i huvudmenyn" skrivs på gruppen.
 * Modulens egna fält skrivs i en samling appen namnger. Reglagen ritas i modulramen, inte i gruppvyn.
 */
export { VISA_I_HUVUDMENYN, HUVUDMENY_MAX, HUVUDMENY_BAND, huvudmenyFordelning, ORD_HUVUDMENY_FULL, sattHuvudmeny, huvudmenyInom, installningarFor, installningsVarden } from "./lib/modulinstallningar.js";
export { createModulinstallningskalla } from "./data/modulinstallningskalla.js";
export { OpsModulInstallningar, ORD_OPSMODULINSTALLNINGAR } from "./components/OpsModulInstallningar.jsx";
/*
 * ⛔ BESKRIVNA APPAR, BYGGSÄTT A (0.99.0, beslut 0005, lifehub.app#213). En app är en beskrivning, motorn ritar och sparar den. Modellen
 * (`validateBeskrivning`, `validateRad` och taken) ligger OCKSÅ i `ops-framework/node`, så appens Cloud Functions validerar med samma funktion.
 */
export {
  BESKRIVNINGSFORMAT, FALTTYPER, VISNINGAR, BESKRIVNINGSIDFORM, MAX_BESKRIVNINGSNAMN, MAX_APPBESKRIVNING, MIN_LISTOR, MAX_LISTOR, MIN_FALT, MAX_FALT, MIN_VAL, MAX_VAL, MAX_VALTEXT,
  MAX_TEXTVARDE, MAX_LANGTEXTVARDE, MAX_LANKVARDE, BESKRIVNINGSFALT, LISTFALT, FALTFALT, BESKRIVENAPPDATAFALT, BESKRIVNINGSDOKUMENTFALT,
  validateBeskrivning, validateRad, beskrivningsId, byggBeskrivningsdokument,
} from "./lib/beskrivenapp.js";
export { createBeskrivenAppKalla, createBeskrivningskalla } from "./data/beskrivenappkalla.js";
export { OpsBeskrivenApp, ORD_OPSBESKRIVENAPP } from "./components/OpsBeskrivenApp.jsx";
/*
 * ⛔ SAMTALEN (0.34.0, #182, #185): gruppchatt, privata meddelanden och Assistent-tråden som EN modell. Formerna och
 * nyckeln är rena funktioner, källan går genom en datakälla, och Firebase importeras aldrig här.
 */
export { SAMTALSSLAG, SAMTALSFALT, MEDDELANDEFALT, LASTFALT, MAX_MEDDELANDE, REDIGERINGSFONSTER, kanRedigeras, MOTTAGARSLAG, ARENDEMOTTAGARSLAG, samtalsnyckel, byggSamtal, byggMeddelande, byggMottagare, byggArendemottagare, olastaI, motpart, utdrag, TRADFALT, MAX_TRADNAMN, AUTONAMN_LANGD, AUTONAMN_MINST, NAMNLOS_TRAD, rensaForNamn, autonamn, tradensNamn, byggTrad, kravTradnamn, undersamlingskrock, AGENTSTATUS_ID, AGENTLAGEN, AGENTSTATUSFALT, AGENTSTATUS_MAX_ALDER, AGENTUTKAST_MAX, AGENTSTATUSTEXT_MAX, byggAgentstatus, agentstatus, agentutkast, VACKUTFALL_ORSAKER, REAKTIONSKODER, REAKTIONSFALT, REAKTIONSTAK, reaktionsnyckel, byggReaktion, summeraReaktioner, OMROSTNINGFALT, MAX_FRAGA, MAX_ALTERNATIVTEXT, MIN_ALTERNATIV_VID_START, MAX_ALTERNATIV_VID_START, MAX_ALTERNATIV, OMROSTNINGSVALFALT, OMROSTNINGSROSTFALT, OMROSTNINGSVALTAK, OMROSTNINGSROSTTAK, OMROSTNINGSVAL_REGEL, byggOmrostningsmeddelande, byggOmrostningsval, omrostningsrostnyckel, byggOmrostningsrost, summeraOmrostning, NAMNERFALT, NAMNER_ALLA, MAX_NAMNER, MAX_UIDLANGD, kravNamner, namnda, arNamnd, agentenNamnd, SVARPAFALT, FASTFALT, FASTA_TAK, byggFastning, AMNESFALT, AMNES_FORM, MAX_AMNESRUBRIK, NAMNLOST_AMNE, kravAmne, nyttAmnesId, amnesId, parnyckel, kravAmnesrubrik, amnesrubrik, PROJEKTSAMTAL, arDelatSamtal, kravProjekttagg, delaSamtalsnyckel, projekttaggUr, FLERASAMTAL, MIN_FLERA_DELTAGARE, MAX_FLERA_DELTAGARE, sorteradeFlera, fleraSamtalsnamn } from "./lib/samtal.js";
export { createSamtalskalla, samtalsnotiser, harTradar, harStatus, harVackutfall, harReaktioner, harOmrostningar, harOmnamnanden, harCitat, harFasta, harBilagor, harTyst, harAmnen, harLevandeInkorg, harProjekt, harFlera } from "./data/samtalskalla.js";
/*
 * 0.191.0 (cllp/lifehub.app#663): kommentarer på en bibliotekspost, genom gruppens chatt. Roten är ett meddelande med id `post-<postens id>`, svaren dess tråd. Ingen ny samling och ingen ny regel.
 * `createPostkommentarer` är medlemmens källa till `OpsBibliotek({ kommentarer })`, `bibliotekPostkort` chattens kort för en länk till biblioteket.
 */
export { KOMMENTARROT_PREFIX, kommentarRotId, postIdUrRot, bibliotekslank, lasBibliotekslank, adresserIText, kommentarRotText, utanPostlank } from "./lib/postkommentar.js";
export { medSpela } from "./lib/spelalank.js";
export { createPostkommentarer } from "./data/postkommentarer.js";
export { BibliotekKommentarer, ORD_BIBLIOTEKKOMMENTARER } from "./components/BibliotekKommentarer.jsx";
export { BibliotekKommentarerLat, ORD_BIBLIOTEKKOMMENTARER_LAT, forladdaBibliotekKommentarer } from "./components/BibliotekKommentarerLat.jsx";
export { bibliotekPostkort } from "./components/bibliotekPostkort.jsx";
export { postkortFor } from "./components/bibliotekPostkortVisning.jsx";
export { useSamtal } from "./data/useSamtal.jsx";
export { OpsMottagare } from "./components/OpsMottagare.jsx";
export { OpsVemValjare } from "./components/OpsVemValjare.jsx";
export { OpsMeddelanden, OpsSamtal, OpsMeddelandeLank, OpsTrad } from "./components/OpsMeddelanden.jsx";
export { OpsOmrostning, OpsOmrostningAnsikten, ORD_OPSOMROSTNING, OMROSTNING_ANSIKTEN } from "./components/OpsOmrostning.jsx";
export { OpsChattinfo } from "./components/OpsChattinfo.jsx";
export { STATUS_TONES, statusTone } from "./lib/statusTone.js";
export { createActivityLog, unreadCount, isUnread, unread, unreadRows, activityId, activityWindow, groupByDay, ACTIVITY_RESULTS, ACTIVITY_SECTIONS } from "./lib/aktivitet.js";
export { formatCurrency, formatNumber, formatPercent, formatDate, formatDateTime, formatDagOchKlockslag, formatRelativeDate, formatTime, formatNar, formatNarHandelse, formatOmDagar, NUMBER_SPACE, MISSING } from "./lib/format.js";

/*
 * ⛔ #159: FELGRÄNSEN, LOGGPUNKTEN OCH KONTRAKTET. `rapporteraFel` är
 * loggpunkten alla ytor kan använda (felgränsen i `OpsAppShell` gör det
 * automatiskt). `Felmottagare`-kontraktet är bara en JSDoc-typedef och
 * exporteras inte som ett värde, det finns ingenting att köra. En färdig
 * mottagare (Sentry) ligger i en EGEN ingång, `ops-framework/sentry`,
 * så beroendet bara laddas av den app som väljer det. Se `src/sentry.js`.
 */
/*
 * ⛔ (0.107.0, lifehub.app#253) `registreraFelmottagare` gör appens mottagare förvald för varje `rapporteraFel` utan eget
 * tredje argument. `OpsAuthProvider` och `OpsAppShell` med `felmottagare` gör det själva; funktionen är för en app som inte
 * använder någon av dem.
 */
export { rapporteraFel, registreraFelmottagare } from "./lib/felrapport.js";

// ⛔ UTSKRIFTENS LÄGE PÅ POSTEN (0.133.0, lifehub.app#349). Rena filen delas med servern (`ops-framework/node`), så att fälten som rensas och tiden ett jobb får leva har ETT hem.
export { UTSKRIFT_FALT, UTSKRIFT_TAK_MS, UTSKRIFT_TIMEOUT_TEXT, UTSKRIFTJOBB_STATUS, UTSKRIFT_VANTETID_MS, UTSKRIFT_UPPSKATTNING, utskriftLage, uppskattadUtskriftstid, utskriftPagatText, utanUtskrift } from "./lib/utskrift.js";

/*
 * ⛔ ÅTERKOMMANDE JOBB (0.256.0, cllp/lifehub.app#888). Schemat och nästa körning är rena funktioner som servern (`ops-framework/node`) räknar med också, så att det vyn
 * visar som nästa körning är det schemaläggaren gör. Låset och körningen finns bara på nodsidan. Ramverket känner inga jobbtyper och inga samlingsnamn.
 */
export { JOBBSTEG, JOBBLAGEN, JOBBUTFALL, JOBBKODFORM, validateJobbschema, nastaKorning, jobbKorningsId, jobbTidpunkt } from "./lib/jobb.js";
export { OpsJobb, ORD_JOBB, jobbschemaForSteg } from "./components/OpsJobb.jsx";

/** Kort dialog efter TALK, rubrik, dag och tid. Appen ger onSpara och väljer en synlig kalender. */
export { OpsTalkPaminnelse } from "./components/OpsTalkPaminnelse.jsx";

export { useOpsNavigeringVidSkroll } from "./components/navigeringVidSkroll.js";
