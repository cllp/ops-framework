# Life Hubs komponenter: ett behov, ett svar

Läs den här innan du bygger en yta. Finns behovet här: använd den delen. Finns den inte: lägg den i ramverket först, och skriv den sedan i listan. Ett verktyg bygger ingen egen lista, dialog, väljare, sidram, feltabell eller prövning.

Allt ur ramverket hämtas från paketet: `import { OpsButton } from "ops-framework";`. Propsen står i `README.md` (under `node_modules/ops-framework/`). Vakten `check:komponenter` är röd om en del ramverket lämnar ut saknas här.

Det som står som "appen" nås genom kärnan (`karnan`) i ett verktyg, inte genom att importera ur en annan mapp.

## Välja

| Behov | Importrad | Gör inte så här |
|---|---|---|
| Färg | `import { OpsFargval, OpsFargvalLat } from "ops-framework";` (`OpsFargruta`, `OpsPalettForhandsvisning`) | Egna färgrutor eller egna färgkoder |
| Ikon | `import { OpsIkonValjare } from "ops-framework";` | En egen ikonlista eller ett eget ikonrutnät |
| Färg och ikon ihop | `import { OpsGruppmarkeValjare } from "ops-framework";` | |
| Agentens utseende | `import { OpsAgentUtseendeValjare } from "ops-framework";` | |
| Fil | `import { OpsFilePicker } from "ops-framework";` | Ett dolt `<input type="file">` med egen knapp |
| Bild | `import { OpsBildfalt } from "ops-framework";` | Ett eget filfält, en egen miniatyr eller ett eget rutnät med bilder |
| Person eller agent | `import { OpsVemValjare } from "ops-framework";`. För ärenden och meddelanden: `OpsMottagare` | En rullista med namn, eller egna rader med ansikten |
| Grupp | `import { OpsGruppvaljare } from "ops-framework";` | |
| Dag och klockslag | `import { OpsDatePicker, OpsTimePicker } from "ops-framework";` | Råa `date`- och `time`-fält |
| Ett av flera, på och av | `import { OpsSelect, OpsRadioGroup, OpsSegmented, OpsSwitch, OpsCheckbox } from "ops-framework";` (`OpsToggleRow`, `OpsChip`). `OpsSelect` tar `ikon` per alternativ | Råa `select`, egna radioprickar. En väljare med agenter eller medlemmar utan deras bild |
| Tal med reglage | `import { OpsSlider, OpsKnob } from "ops-framework";` | |
| Taggar | `import { OpsTaggFilter, OpsTaggRad, OpsTaggPiller } from "ops-framework";` | |
| Vem som gör en ändring | appen: `karnan.useVemGor` och `karnan.VemGorFalt` | |
| Projekt | appen: `ProjektFalt` (inte i kärnan än) | Tre olika ord för "Utan projekt" |

```jsx
// Välj vem. Listan över valbara är appens; ansikten och rader är ramverkets.
<OpsVemValjare
  title="Ansvarig"
  ingenNamn="Ingen ansvarig"
  val={medlemmar.map((m) => ({ id: m.userId, namn: m.namn, bild: m.bild, agent: m.typ === "agent" }))}
  value={ansvarig}
  onChange={setAnsvarig}
/>
// Bara bladet, för den som har en egen knapp: form="ark" open={oppen} onOpenChange={setOppen}. Flera i ordning: flera.

// En bild. Listan är appens, och uppladdningen svarar med posten. `bild` får vara en funktion: då hämtas adressen när rutan syns.
<OpsField label="Bild">
  <OpsBildfalt
    value={bildId}
    onChange={setBildId}
    bilder={poster.map((p) => ({ id: p.id, namn: p.namn, bild: () => adress(p.sokvag) }))}
    onLaddaUpp={async (fil) => {
      const p = await laddaUpp(fil);
      return { id: p.id, namn: p.namn, bild: () => adress(p.sokvag) };
    }}
  />
</OpsField>
```

## Visa

| Behov | Importrad | Gör inte så här |
|---|---|---|
| Lista | `import { OpsListrad, OpsListradLista } from "ops-framework";` (`OpsRadGester`, `OpsSvepRad`, `OpsRadPanel`) | En egen `<ul>` med egna rader, heller inte för ett belopp eller en knapp till höger: `varde` och `hoger`. `OpsList` och `OpsListRow` är den äldre formen |
| Tomt läge | `import { OpsEmpty } from "ops-framework";` | En grå textrad |
| Vänta | `import { OpsVantar } from "ops-framework";` (`OpsSpinner` bara i knappar och liknande) | Texten "Laddar" |
| Fel | `import { OpsBanner } from "ops-framework";` | En röd textrad |
| Besked efter något | `import { useOpsToast, OpsToastProvider } from "ops-framework";` | Ett eget kvitto |
| Status och märke | `import { OpsPill, OpsTag, OpsCountBadge, OpsStatusDot, OpsFelBadge } from "ops-framework";` | Ett eget märke. Färgen kommer ur vad det betyder |
| Kort, tal, tabell | `import { OpsCard, OpsStat, OpsTable, OpsAttributes, OpsFact } from "ops-framework";` | En egen box med egen rundning och skugga |
| Diagram | `import { OpsShareChart, OpsRankChart, OpsBreakdown } from "ops-framework";` | |
| Fälla ut | `import { OpsDisclosure, OpsMerInstallningar } from "ops-framework";` | |
| Aktivitet | `import { OpsActivityList, OpsActivityListActions, OpsActivityDetail, OpsActivityButton } from "ops-framework";` | |
| Historik (vem gjorde vad) | Finns inte än: lägg den i ramverket först | Egna historiklistor |
| Stegrad (1, 2, 3) | Finns inte än. Bara en behöver den: vänta | |
| Kalender, händelselista | `import { OpsCalendar, OpsEventList, OpsKalenderLista } from "ops-framework";` | |
| Karta | `import { OpsKarta } from "ops-framework";` (kartfiler i Biblioteket). Verktyget Kartor har en egen motor | En tredje karta |
| Markdown, dokument, fil | `import { OpsMarkdown, OpsHtmlDokument, OpsHtmlDokumentHamtat, OpsHtmlVy, OpsPdfVy, OpsDokument } from "ops-framework";` | |
| Ljud | `import { OpsLjudspelare, OpsSpelareProvider, OpsSpelaKnapp, OpsSpelarKontroller, useSpelare } from "ops-framework";` | |

## Fråga, skriva, ändra

| Behov | Importrad | Gör inte så här |
|---|---|---|
| Dialog | `import { OpsModal, OpsPanelFot } from "ops-framework";` | En egen fot med egna knappar |
| Fråga före Ta bort | `import { OpsBekrafta } from "ops-framework";` | En egen bekräftelseruta, eller `window.confirm` |
| Ark med val | `import { OpsAtgardsblad } from "ops-framework";` | |
| Fält | `import { OpsField, OpsInput, OpsTextarea } from "ops-framework";` | Råa fält |
| Knapp | `import { OpsButton, OpsIconLink } from "ops-framework";` | En egen `<button>`. `OpsButton` väntar själv när `onClick` ger ett löfte |
| Skriva och skicka i ett samtal | `import { OpsMeddelanden, OpsSamtal, OpsTrad } from "ops-framework";`. Skrivfältet ensamt finns inte än: bryt ut det först | Ett eget skrivfält |
| Kommentera | `import { OpsKommentarer } from "ops-framework";` | |
| Filtrera | `import { OpsFilterPanel, OpsFilterChips, OpsFilterChip } from "ops-framework";` | En egen filterrad |
| Söka i en lista | `<OpsInput type="search" />` | Ett rått sökfält |
| Be assistenten om en ändring | appen: `karnan.Assistentrad` och `karnan.useBegaran` | |

```jsx
// Fråga före Ta bort. Ett löfte: knappen snurrar, ett fel står i rutan, lyckas det stängs den.
<OpsBekrafta
  open={fraga}
  onOpenChange={setFraga}
  title="Ta bort kartan?"
  text="Platserna sparas i Biblioteket."
  busyLabel="Tar bort"
  onConfirm={() => taBort(id)}
/>
```

## Dela, spara, minnas

| Behov | Importrad | Gör inte så här |
|---|---|---|
| Dela med länk | Ingår i `OpsBibliotek` och `OpsHandelsePanel`. Fältet ensamt finns inte än: lägg ut det först | En egen adressrad |
| Kopiera | Ramverkets krok är intern: lägg ut den först. Appen har `data/kopiera.js` | Skriva till urklipp själv |
| Biblioteket och objektets filer | `import { OpsBibliotek, OpsPlatsfiler, OpsHandelsefiler, OpsBilagekopiering, KopieraBilagaKnapp } from "ops-framework";` | |
| Förhandsvisa en filtyp | `import { KalenderfilForhandsvisning, MejlfilForhandsvisning, XmlForhandsvisning, ZipForhandsvisning, OfficeForhandsvisning, IworkForhandsvisning, SieForhandsvisning } from "ops-framework";` | |
| Spara något i Biblioteket | appen: `sparaTillBiblioteket` | En egen kopia av filen |
| Publicera | Bara Webbplats i dag. Vänta med en gemensam del tills ett verktyg till publicerar | |
| Publik sida | `import { OpsPublikSkal, OpsPublikHuvud, OpsPublikFot, OpsPublikHjalte, OpsPublikAvsnitt, OpsPublikText, OpsPublikBlock, OpsPublikUppmaning, PublikHuvud, PublikMarke } from "ops-framework";` | Egen HTML med egna färger |
| Delat och gäst | `import { OpsDelad, OpsDeladSida, OpsDeladHandelse, DeladFel, OpsGastSida, OpsGastGrupp, OpsGastLista, OpsGastChatt, OpsGastArenden, OpsGastMottagare } from "ops-framework";` | |
| Versioner | Ingår i `OpsBibliotek`. Listan ensam finns inte än | En egen versionslista |

## Platsen i appen

| Behov | Importrad | Gör inte så här |
|---|---|---|
| Sida för ett verktyg | `import { OpsModulSida, OpsModulRam } from "ops-framework";` och `karnan.useModulram`. En gemensam `Verktygssida` finns inte än | Skriva samma rader runt sidan en gång till |
| Helskärm | Finns inte än som skal: lägg det i ramverket först. Knappen finns: `OpsFullscreenToggle`, kroken `useHelskarm` | |
| Rubrik och vy | `import { OpsView, OpsViewHeader, OpsVyAtgard, OpsVyValjare, OpsSectionLabel, OpsDataView } from "ops-framework";` | |
| Skal och navigering | `import { OpsAppShell, OpsBottomNav, OpsSidoyta, OpsHuvudmenyProvider, useIHuvudmenyn, useOpsNavigeringVidSkroll, OpsTillbakaKnapp } from "ops-framework";` | |
| Skapa | `import { OpsSkapa, OpsSkapaI, OpsSnabbmeny, useOppnaSkapa, useOppnaHandelse, useOppnaInspelning, useSkapaPanelStatus, useSkapaPanelKlar, DoljNarKlar } from "ops-framework";` | En egen plusknapp |
| Inställningar för ett verktyg | Tillägg på platsen `installningar.sektion`, ritat av `OpsInstallningar`. `useInstallningspanel` | Ett eget kugghjul |
| Plats i en annan yta | `tillagg` i modulens manifest, platserna i `lib/tillagg.js` | Koppla in för hand i en annan vy |
| Hjälp | `import { OpsHelp, OpsModulHjalp, OpsHjalpSida, OpsTooltip } from "ops-framework";` | |
| Lägga till och ta bort ett verktyg | `import { OpsApparArk } from "ops-framework";` | Fler ord än "lägg till" |
| Panel och kontroller | `import { OpsPanel, OpsPanelHeader, OpsPanelRow, OpsControlRow, OpsScrollArea, OpsFloatingSummary, OpsSimulatePopover } from "ops-framework";` (`useOpsDetaljlage`) | |

```js
// Verktyget syns i en annan yta genom manifestet, aldrig genom att ändra ytan.
tillagg: [{ id: "bokning", plats: "installningar.sektion", etikett: { sv: "Bokning", en: "Booking" }, komponent: BokningSektion }]
```

## Ord, tal och tid

| Behov | Importrad | Gör inte så här |
|---|---|---|
| Dag och klockslag | `import { formatDate, formatDateTime, formatTime, formatNar, formatNarHandelse, formatOmDagar, formatRelativeDate, formatDagOchKlockslag } from "ops-framework";` | Egna `narText` och `klockslag`, eller `toLocaleTimeString`. `formatDateTime` ("2026-11-06 13:42") på en rad som en människa läser |
| Belopp och tal | `import { formatCurrency, formatNumber, formatPercent } from "ops-framework";` (`decimals: "auto"` för ören) | |
| Ord på två språk | `import { ordet, useOpsSprak, OpsSprakProvider } from "ops-framework";` | Text direkt i JSX |
| Fasta ord | `import { FASTA_ORD, ordet } from "ops-framework";` | Skriva "Ta bort", "Spara", "Avbryt" eller "Tillbaka" en gång till |
| Tema och textstorlek | `import { OpsThemeToggle, OpsTextstorlek } from "ops-framework";` | |

```js
ordet(FASTA_ORD, "taBort", sprak); // "Ta bort" eller "Remove": laggTill, taBort, spara, klar, andra, avbryt, stang, tillbaka, kopierat
formatNar(tid, { sprak }); // "i dag 14:05", "i går 21:30", "8 nov 09:10"
formatNar(skapad, { sprak, stampel: true }); // skapad, ändrad, kommenterad: samma, i svensk tid och med årtalet när det inte är i år
formatNarHandelse(handelse, { sprak }); // "Måndag 12 oktober, 18:00-21:00"
```

## Servern (appen)

| Behov | Del | Gör inte så här |
|---|---|---|
| Får personen göra det (webben) | `data/behorighet.js` | Jämföra rollen för hand |
| Får personen göra det (servern) | Finns inte än: en gemensam `provaMedlem` ska byggas först | Egna `arAdmin`, egna `status !== "aktiv"` |
| Svar och fel | `nej`, `formfel`, `okandaFalt`, `statusForKod` i `functions/apisvar.js` | Egna kodtabeller |
| API-väg | `apiregister-<verktyg>.js` med `api<verktyg>.js` | |
| Skriva med kontroll och aktivitet | `skrivPlan` | Kopiera planraden |
| Mejl och notis | `koaMejl` med `mejllayout.js`, `pushplattform.js`, `notisTillAgare` | |
| Läsa gruppens rader (webben) | `useLiveCollection`, `useCollection`, `useDocument`, `useDataSource` ur `ops-framework` | |

## Ett verktygs filer

Ett verktyg skriver sin data, sina regler på servern, sina ord (utom de fasta), sina vyer av delarna ovan, sitt manifest, sina API-vägar och agentverktyg som rader i registren, och sitt ämne i handboken med prov. Inget annat.

| Plats | Vad |
|---|---|
| `functions/verktyg/<id>/` | Kärnan (modell, giltighet, rätt), serverns vägar, `__tests__/` |
| `web/src/verktyg/<id>/` | Vyer, orden (en ordbok på sv och en), `__tests__/` |
| `web/src/app/moduler.jsx` | Manifestet: namn, mening, platser verktyget fyller |
| Registren för API och agent | En rad per väg och verktyg |
| Handboken | Verktygets ämne |

Startmallen för ett verktyg ur katalogen är `verktygsmall/` i appens repo.

## Alla delar

Det som inte står i tabellerna ovan, grupperat efter vilken helhet det hör till. Använd helheten, inte delen för sig, när det går.

| Helhet | Delar |
|---|---|
| Hubben | `OpsHub`, `OpsHubModul`, `OpsHubTillbaka`, `OpsGruppHubb`, `OpsHubblista`, `useKortdragning`, `OpsProcess`, `OpsByLifeHub`, `OpsBrand`, `OpsAgenter` |
| Grupp och medlemmar | `OpsGruppSida`, `OpsGruppFormular`, `OpsGruppanel`, `OpsGruppvaxlare`, `OpsMedlemmar`, `OpsMedlemslista`, `OpsMedlemsrad`, `OpsPersonDetalj`, `OpsAgentDetalj`, `OpsProfil`, `OpsInloggning`, `OpsUtanMedlemskap`, `OpsRollmarke` |
| Människor och agenter | `OpsIdentity`, `OpsAgentMarke`, `OpsAgentVaken`, `OpsDoldMarke`, `OpsProvenance` |
| Händelser och kalender | `OpsHandelsePanel`, `OpsKalendrar`, `KalenderDelning`, `OpsSvar`, `OpsSvarSummor`, `OpsSvarsknappar`, `OpsSvarsrad`, `OpsDeltagande`, `OpsKommentarsrad`, `OpsOmrostning`, `OpsOmrostningAnsikten`, `KalenderIkon` |
| Chatt och notiser | `OpsChattinfo`, `OpsMeddelandeLank`, `BibliotekKommentarer`, `BibliotekKommentarerLat`, `OpsNotiser`, `OpsMinne` |
| Tal (TALK) | `OpsTalk`, `useTalk`, `OpsInspelning`, `OpsTalkPaminnelse`, `OpsForslag` |
| Moduler och inställningar | `OpsInstallningar`, `OpsInstallningslankar`, `OpsKatalogInstallning`, `OpsModulTyper`, `OpsModulKataloger`, `OpsModulHandelser`, `OpsModulInstallningar`, `OpsBeskrivenApp`, `OpsJobb`, `OpsOversikt`, `OpsSok`, `OpsPrompt` |
| Flikar och ikoner | `OpsTabs`, `OpsTabPanel`, `AktivitetIkon`, `ChevronHogerIkon` |
| Gester och rörelse | `useLangtryck`, `useSidsvep` |

`OpsPrompt`, `OpsSok`, `OpsModulInstallningar`, `OpsModulHandelser`, `OpsOversikt` och `OpsHjalpSida` används inte av appen i dag. Fråga innan du bygger på dem.
