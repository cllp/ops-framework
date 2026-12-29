# ops-framework

<!-- wayofworking:borjan -->
> **Hård regel: alla agenter läser alltid https://github.com/cllp/wayofworking innan de börjar**, i varje session och i varje repo: samarbetet med
> CP, arbetsreglerna, hur vi ritar och, där vi bygger kod, utvecklingen. Startkroken i `.claude/settings.json` lägger in dem av sig själv.
> Saknas de, läs dem där innan du gör något. Det som står nedan gäller bara det här repot, och efter dem.
<!-- wayofworking:slut -->

Det gemensamma fundamentet för Staigers ops-plattformar. Färg- och formsystem,
färdiga byggdelar, arbetsregler och vakter, så att varje plattform ser likadan ut,
fungerar likadant och följer samma regler, utan att grovjobbet görs om varje gång.

⛔ Vilka plattformarna är står i `adoption/`, inte här. Ramverket ska inte veta
vilka som använder det: gör det det, smyger domänen in i kontraktet.

## Telefonens bottenrad (0.315.0)

Idag och Kalender är två egna flikar igen, följda av mikrofonen, Verktyg och Meny. CP:s slutliga beslut i lifehub.app#1304 ersätter den sammanslagna fliken från0.313.0. Meddelanden står i toppraden och Verktyg med sitt befintliga namn. Flikarnas storlek och avstånd är som före0.313.0. Dagflikens separata skapa-kontext och prickar är borttagna.

`OpsCalendar` behåller `verktygsradSlut`, `onHamtaIgen` och `hamtar`. Loggans höjd och kalenderns kompakta topp påverkas inte.

## Hur det funkar, i tre meningar

**Varje ops-plattform installerar ramverket som ett beroende och bygger sina
sidor av färdiga delar, så att knapp, tabell, fält och färg kommer från ett enda
ställe i stället för att uppfinnas på nytt i varje app.**

**Ingen del går att färga om eller tänja på anropsstället, så när något saknas är
den enda vägen att lägga till det i ramverket, och då får alla plattformar det
samtidigt.**

**Att reglerna faktiskt följs är inte en fråga om disciplin utan om mekanik:
tjugonio vaktregler blir röda före push, och var och en av dem är bevisad genom att
den gått att göra röd med flit.**

---

## Vad problemet är

Tre plattformar som byggs var för sig blir tre produkter. Inte för att någon
slarvar, utan för att varje enskilt beslut är rimligt: en knapp här behöver vara
lite bredare, en färg där är nästan rätt, en lista behöver en variant till. Varje
avvikelse är liten och summan är att ingenting hänger ihop.

Det som stoppar det är inte dokumentation. **Det är att den enkla vägen också är
den rätta**, och att avvikelser blir röda i stället för att bara vara olämpliga.
Därför ligger tyngdpunkten här på ett stängt API och på vakter, inte på en
stilguide.

## De två halvorna

| Konsumeras, får inte divergera | Kopieras en gång, får divergera |
|---|---|
| tokens (`tokens/tokens.css`) | appskal, routes, vyer |
| primitiverna och deras stängda API | domänmodell, allt affärsnära |
| skills (arbetsreglerna står i cllp/wayofworking) | ESLint-konfig, CI, grinden |
| vakterna | konfiguration och env |

Regeln är enkel: **ska det se likadant ut i alla appar, konsumeras det. Får det
bli olika, kopieras det.**

---

## Arkitektur och strategi

### Vad det är för sorts sak

Ett **designsystem som paket**, inte en stilguide. Skillnaden är att en stilguide
beskriver hur något borde se ut, medan det här levererar koden som gör det, och
gör avvikelser omöjliga i stället för olämpliga.

Fem val bär arkitekturen, och vart och ett kan sammanfattas i en mening:

| Val | Vad det betyder | Varför |
|---|---|---|
| **Stängt komponent-API** | ingen primitiv tar `className`, `style` eller `...rest` | Rörig CSS orsakas av kryphål, inte av teknikval. Ett kryphål används alltid, av alla, under press |
| **Tema i CSS, inte i config** | `tokens/tokens.css` ÄR Tailwind-temat | I Tailwind 3 hade tema och tokens varit två filer som beskriver samma faktum. Två original glider isär, alltid |
| **Lånat beteende, ägt utseende** | Radix ger dialog, väljare och flikar. Vi ger klasser och tokens | Fokusfälla och tangentbordsnavigering är veckor att bygga och osynligt fel tills någon slutar använda musen |
| **Mekanism före dokumentation** | åtta vakter i grinden, 29 regler bevisade röda | En regel som bara står i ett dokument följs inte. Det är mätt, inte en åsikt |
| **Konsumera, inte kopiera** | tokens, primitiver, regler och vakter är ett beroende | En ändring i ramverket ska nå alla appar utan att någon rör deras kod |

### Lagren

```
tokens/tokens.css        värdena. En sanning, som också är Tailwinds tema
        ↓
src/components/          primitiverna. Stängt API, lånat beteende
        ↓
appens vyer              layout med Tailwind, delar från ramverket
        ↓
appens domänkod          data, affärslogik, behörighet. INTE ramverkets sak
```

Gränsen mellan tredje och fjärde lagret är avsiktlig: **ramverket kan hantverk,
inte domän.** En tidrapportrad eller ett kvittokort hör hemma i sin app, för
frågan "skulle den här komponenten betyda något i den andra plattformen?" är nej.

### Teknikval

| | | Varför just den |
|---|---|---|
| React 18 | komponentmodell | samma som SessionStudio, ingen ny inlärning |
| Vite 6 | bygge | snabbt, och Tailwinds plugin är förstahandsstöd |
| Tailwind 4 | utseende | temat konfigureras i CSS, vilket är hela skälet |
| Radix | beteende | headless, bara det som är dyrt att bygga själv |
| JS + JSDoc + `tsc --checkJs` | typer | typad yta utan TypeScript-byggkedja, `.d.ts` följer med |
| esbuild | paketering | Vite transformerar inte JSX i `node_modules`, så vi bygger en gång |
| Vitest | tester | beteende, aldrig klassnamn |

#### Ikoner: Lucide, som peer dependency

⛔ **Den här raden sade tidigare motsatsen**, alltså att ramverket medvetet tog
noll ikonberoende och ritade tre egna SVG:er. Motiveringen var att ett ramverk
inte ska dra in ett helt ikonbibliotek för tre pilar. **Premissen var fel:**
`lucide-react` är träd-skakbart, så tolv importerade ikoner ger tolv ikoner, inte
biblioteket. Kostnaden är ett beroende, inte vikt.

Med premissen borta föll slutsatsen. Egna SVG:er i Lucides form är formspråket
utan uppsättningen: ramverket hade en egen chevron som Lucide redan har, och
varje app som ville ha en ikon till installerade Lucide ändå. Två källor för samma
streck är precis den drift ramverket finns för att stoppa.

`lucide-react` är därför en **peer dependency**, som React. Appen installerar den
en gång, och både ramverket och appen ritar ur samma uppsättning och samma
version. Ramverket importerar den bara i `src/components/icons.jsx`, så ett byte
av uppsättning är en fil.

⛔ **#167: `strokeWidth={1.5}`, inte Lucides eget förval (2).** SessionStudio
ritar sina lucide-ikoner tunnare (`apps/web/src/index.css:437-445`), avläst
i `tokens/sessionstudio-profil.json` ("ikoner"). `tokens.css` sätter samma tal
på `--icon-stroke-width` och en `.lucide { stroke-width: var(--icon-stroke-width) }`
i `@layer base`, så en apps EGNA direkta lucide-importer följer med.

⛔ **Helskärm för en yta som appen ritar: `useHelskarm` och `ORD_HELSKARM`** (0.249.0, cllp/lifehub.app#921). CP 2026-11-21 om Tavlan: "att den
kan öppnas i helskärm, precis som html och pdf". `useHelskarm(yta)` ger `{ lage, oppna, avsluta }`, och `lage` är `false`, `"helskarm"` (webbläsarens
helskärm för `yta.current`) eller `"fonster"` (webbläsaren gav ingen helskärm, som iPhone: anroparen ritar ytan som ett fast lager över hela skärmen).
Anropa `oppna()` i trycket, eftersom webbläsaren bara släpper in helskärm i en användargest. Escape stänger lagret, och sidan bakom rullar inte medan
det ligger över. `ORD_HELSKARM` är knappens två ord (`helskarm`, `avsluta`) på svenska och engelska, samma som PDF-vyn, HTML-dokumentet och kartan använder.

⛔ **Ikonlexikonet `IKON_FOR`: en betydelse, en ikon** (cllp/lifehub.app#634). Designgenomgången
2026-11-04 såg skjutreglaget betyda filter, Inställningar och platsväljaren i Biblioteket, kugghjulet
också Inställningar, och `Inbox` både Inkorgen och Ärenden. `IKON_FOR` (exporterad ur paketets index,
fryst) är det enda stället där en betydelse får en bild, och appen ska rita sina betydelser ur samma karta:

| Betydelse | Ikon | Betydelse | Ikon |
|---|---|---|---|
| `installningar` | `Settings` | `notiser` | `Bell` |
| `filter` (bara filter) | `SlidersHorizontal` | `agent` | `Bot` |
| `sortering` | `ArrowDownUp` | `hjalp` | `CircleHelp` |
| `sok` | `Search` | `gruppval` | `ChevronsUpDown` |
| `inkorg` | `Inbox` | `mer` | `MoreHorizontal` |
| `arende` | `ListChecks` | `temaLjust`, `temaMorkt`, `temaSystem` | `Sun`, `Moon`, `Monitor` |
| `meddelande` | `MessageSquare` | `nal` (0.187.0, överst för alla) | `Pin` |
| `stjarna` (0.187.0, personens egen) | `Star` | `oppna` (0.249.0, öppna detaljen) | `ArrowUpRight` |
| `utseende` (0.326.0, namn, ikon och färg) | `Palette` | `kopplingar` (0.326.0, GitHub och händelser ut) | `Plug` |

`check-ikonlexikon` blir röd om två betydelser delar ikon (jämfört på identitet, så ett alias räknas)
och om en fil i `src/components` eller `src/lib` importerar en ikon ur kartan direkt ur `lucide-react`.
Gruppikonkatalogen är bilder användaren väljer åt sin grupp och hör inte hit.

⛔ **Sensorernas mätvärden har en egen karta, `SENSORIKON_FOR`** (0.280.0, cllp/lifehub.app#1036), i en egen fil
(`src/components/sensorikoner.js`): `temperatur` (`Thermometer`), `fukt` (`Droplets`), `effekt` (`PlugZap`, ström och
effekt), `dorr` (`DoorOpen`), `rorelse` (`PersonStanding`), `batteri` (`BatteryMedium`) och `matvarde` (`Gauge`, ett
mätvärde utan namn). Den står utanför `IKON_FOR` för att `IKON_FOR` används av appens skal före första vyn och tas med
i sin helhet: i 0.279.0 lade de sju ikonerna 756 byte i lifehub.apps startbunt, fast bara StreamHubs lata sida ritar
dem. En egen fil som bara den sidan importerar hamnar i sidans bit. `check-ikonlexikon` räknar båda kartorna, så en bild
betyder fortfarande en sak.

### Hur en ändring sprider sig

1. Något saknas i en app.
2. Det läggs till i **ramverket**, aldrig lokalt.
3. Ny tagg.
4. Apparna bumpar när de vill ha den. Ingen tvingas, ingen hamnar efter i tysthet.

Versionen är en **git-tagg**, inte npm, eftersom repot är privat:

```json
"ops-framework": "github:cllp/ops-framework#v0.1.0"
```

npm kör ramverkets `prepare` vid installation, alltså bygger bundle och typer åt
sig själv. Byggkedjan behöver läsrättighet till repot.

⛔ **Paketet är en fil per modul, inte en enda bundle (0.156.0, #465).** `dist/` har samma
mappar som `src/`, och `dist/index.js` är bara listan över namn. Importsättet är oförändrat:
`import { OpsMeddelanden } from "ops-framework"` fungerar som förut, och `exports` har inga nya
ingångar. Skillnaden syns i appens bygge: eftersom `package.json` säger `sideEffects: ["*.css"]`
lägger bundlern (Vite) en komponent som bara en lat sida importerar i den sidans bit och inte i
startfilen. Före 0.156.0 var `dist/index.js` en enda modul på 2,4 MB, och allt appen använde ur den
hamnade i startfilen. Appen behöver inte ändra något; för att få effekten ska den lata sidan
importera sina komponenter ur "ops-framework" (inte via en egen återexport från en fil som
startfilen också laddar) och ladda sidan med `React.lazy` eller `import()`.
`lucide-react` är externt i bygget sedan samma version, som README alltid sagt att det är
(en peer dependency som appen och ramverket delar). Mäts av `check-delbarhet`.

### Strategin för att rensa upp i något befintligt

**Ett tak som bara får sjunka.** Mät dagens siffror, lås dem, låt dem gå ner.

⛔ Sätt aldrig ett tak till noll direkt. Då blir all befintlig kod röd på en
gång, ingen hinner laga den, och inom en vecka är vakten avstängd eller
kringgången. Då är läget sämre än innan, för nu finns dessutom en avstängd vakt
som ser ut att skydda något.

---

## Vad du får

### Tokens

239 värden i `tokens/tokens.css`, som **är** Tailwind-temat och inte en kopia
bredvid det.

| Grupp | Vad den svarar på |
|---|---|
| `canvas`, `surface`, `raised`, `sunken`, `contrast-panel`, `scrim` | vilken yta står detta på (`contrast-panel` = inverterad flytyta) |
| `ink`, `ink-secondary`, `ink-muted`, `ink-inverse` | textnivå |
| `line`, `line-strong`, `divider` | var slutar en yta |
| `accent`, `accent-hover`, `accent-subtle`, `accent-faint` | produktens hand |
| `success`, `warning`, `danger`, `info` (+ `-bg`) | vad betyder detta för användaren |
| `identity-1` .. `identity-6` | vem hör detta till |
| `human`, `agent`, `auto` (+ `-bg`) | vem producerade det |
| `--spacing`, `radius-*`, `shadow-*`, `text-*`, `font-*` | rytm och form |
| `--z-*`, `--safe-*`, `--duration-*`, `ease-*` | lager, säkra ytor, rörelse |
| `animate-spin`, `animate-spin-slow`, `animate-svep` | de tre rörelser ramverket har. ⛔ `animate-svep` är bubblornas entré (180 ms, trappa 40 ms per element sätts som `animationDelay`), avläst ur SessionStudios `popIn`. Under `prefers-reduced-motion` blir den `none`, till skillnad från snurren som bara saktar ner: snurren BÄR beskedet att något pågår, svepet bär ingenting |

Mörkt läge har tre tillstånd: valt ljust, valt mörkt, och inte valt. Paletten för
mörkt deklareras **en gång**; blocken som aktiverar den får bara peka.

### Komponenter

**Börja i [`KOMPONENTER.md`](KOMPONENTER.md):** ett behov, en del. Vakten `check:komponenter` är röd om en del som lämnas ut saknas där.

**202 komponenter.** Alla har ett stängt API: ingen tar emot `className`, `style`
eller `...rest`. Ett okänt värde kastar med läsbar text i stället för att rendera
något godtyckligt.

#### Åtgärder och ytor

| Komponent | Props |
|---|---|
| `OpsButton` | `variant` primary \| secondary \| ghost \| kontur \| danger, `size` sm \| md, `type`, `disabled`, `busy`, `busyLabel`, `fullWidth`, `iconOnly`, `href`, `newTab`, `ariaLabel`, `title`, `id`, `onClick`, `children`. ⛔ **0.129.0, cllp/lifehub.app#217: en knapp som väntar visar det av sig själv.** Ger `onClick` ett löfte och `busy` inte är satt är knappen upptagen tills löftet är klart: snurra, `aria-busy`, spärr, och ett andra tryck startar inte handlingen igen (spärren sitter i en `ref`, så två tryck i samma tick räknas som ett). Är `busy` satt, också till `false`, styr appen och knappen rör inget. Ett avslaget löfte sväljs inte (knappen blir ledig och avslagningen når `unhandledrejection` som förut), och ett returvärde som inte är ett löfte lämnas orört. ⛔ **Skriv `busy={x || undefined}`, inte `busy={x}`, när `x` är en flagga som är `false` mest hela tiden:** `false` är ett val och stänger av det automatiska. En `type="submit"` har ingen `onClick` att läsa ett löfte ur, så dess formulär sätter `busy` själv |
| `OpsCard` | `rounding` (`"kort"` 24 px, förval, eller `"bubbla"` 28 px). ⛔ TVÅ RADIER OCH INTE EN SKALA: `kort` för allt som är en RUTA (en panel, en sektion, en tabell), `bubbla` för det som är ett OBJEKT i en ström (en händelse, ett kort man bläddrar förbi). Skillnaden ska gå att se utan att jämföra, och ett tredje steg emellan gör att ingen av dem längre betyder något. Båda talen är MÄTTA mot SessionStudios `.rounded-app` (ops-framework#164): `kort` är `--radius-card` (24 px, ett namngivet token), `bubbla` är `--radius-3xl` (28 px, SessionStudios `--radius-bubble`). Kastar på en okänd rundning, eftersom en tyst reserv gör `"bubla"` till ett kort som ser nästan rätt ut. `tone` raised \| sunken \| plain, `kant` (förval `false`, #167), `elevated`, `flush`, `edge` 1-6, `edgeLabel`, `id`, `children`. ⛔ Inre padding är `--card-padding` (20px, #157, mätt mot SessionStudios `p-5`), ett token och inte en klass: `p-4` satt förut hårdkodat i komponenten, så en justering hade krävt en ändring per primitiv i stället för en rad i `tokens/tokens.css`. ⛔ **#167: `kant` förvalt `false`.** Kortet satte tidigare `border` ovillkorligt; SessionStudio skiljer ett kort från sidan med `tone` (tonskillnad), aldrig med en synlig kant. Sätt `kant` när en yta ändå behöver en, t.ex. mot en likfärgad granne |
| `OpsView` | `width` narrow \| normal \| wide \| full, `tillbaka` (0.31.0: `OpsHubTillbaka`s props, raden "‹ Hub / Sida" överst), `children`. `normal` är tokenen `--ops-innehall-max` / `max-w-innehall` (0.92.2). Se [Sidchrome och sidnavigering](#sidchrome-och-sidnavigering-0310). |
| `OpsTillbakaKnapp` | (0.250.0) `onClick` och `etikett` (krävs). Tillbaka med chevron och 44 px träffyta, samma knapp som skapa-panelen och händelsepanelen ritar. För en vy som appen själv ritar och som man kommer till från en annan, till exempel ett ärende som öppnats från tavlan (cllp/lifehub.app#933). Etiketten är appens ord, förvalt "Tillbaka" i appens ordbok. |
| `useOpsDetaljlage` | (cllp/lifehub.app#1468) Ett hook, inte en komponent. En vy som visar en detalj (en öppen chatt, en händelse, ett ärende, en fil) anropar `useOpsDetaljlage({ titel, undertitel?, onTillbaka, tillbakaEtikett, atgarder? })` medan detaljen visas, och med `null` när den visar sin översikt. På telefon (under 768 px) ritar `OpsAppShell` då en smal rad i stället för toppraden: tillbaka, rubrik med en rad under och högst två åtgärder (`{ etikett, ikon, onClick, pressed?, expanded? }`), utan streck under. Bottenraden, toppkapseln och den flytande TALK-knappen ritas inte, och innehållet får hela höjden. Hooket ger tillbaka `true` när skalet faktiskt visar detaljläget, så att vyn kan dölja sin egen rubrikrad. På dator, och utanför ett skal, gör anropet ingenting. `OpsMeddelanden` använder det för en öppen chatt. Fel form (tom titel, fler än två åtgärder, ikon som inte är ett element) kastar. |
| `OpsVyAtgard` | (0.103.0) `children`, `onClick` (krävs), `pressed`, `ariaLabel`, `plus` (förval sant). Åtgärden i vyns tunna huvud, med Meddelandens form: accentfärgad text med plus, 44 px hög. "+ Nytt meddelande" i `OpsMeddelanden` och appens "+ Skapa app" på Verktyg är samma komponent. Ge den som `actions` till `OpsViewHeader`, `atgard` till `OpsHubTillbaka` eller `OpsGruppHubb`. |
| `OpsViewHeader` | `title`, `description`, `actions`, `hjalpHref`, `onNavigate`, (0.102.0) `ikon`. Vyns huvud är samma tunna rad som Meddelandens: ikonen i accent, namnet i etikettens storlek och vikt 600, och åtgärderna till höger (`VYHUVUD_KLASS`, `VYRUBRIK_KLASS`, `VYIKON_KLASS`). Förut en rubrik i 20 px med luft under. |
| `OpsSidoyta` | `children`. **(0.92.2, lifehub.app#150)** Sidans innehållsbredd från tokenen `--ops-innehall-max`. Samma klass `.ops-sidoyta` finns i tokens.css för shell i HTML. Hubbar, Profil och Inställningar ska dela den, aldrig egen `max-width` per sida. |
| `OpsVyValjare` | `rubrik`, `vald`, `poster` (`{ id, etikett, href?, onClick?, destructive? }`), `onNavigate?`, `menyEtikett?`. **(0.92.2, lifehub.app#150)** Vyns namn i mitten av headern med chevron och meny, samma gest som kalenderns vybyte. Identity: Hubbar, Profil, Anslutningar, Betalningar och konto, AI-nycklar, Logga ut. |
| `OpsModal` | `oppet`, `onOpenChange`, `title` (krävs), `description`, `size` sm \| md \| lg, `footer`, `closeLabel`, `children`. Huvudet är titeln och ett kryss. ⛔ **Skriv foten med `OpsPanelFot` (0.329.0, lifehub.app#1348)**, så att den är samma fot som skapa-panelens. |
| `OpsBekrafta` | (lifehub.app#1840) **Frågan före det som inte går att ångra.** `open`, `onOpenChange`, `title`, `text` (en mening om vad som händer), valfri `items` (vad som berörs), `confirmLabel` (förval Ta bort), `danger` (förval `true`), `busyLabel`, `onConfirm`, `error`. `onConfirm` får svara med ett löfte: knappen snurrar, Avbryt är avstängd, kryss och Escape gör inget, och ett dubbeltryck ger ett anrop. Lyckas det stängs rutan; faller det står felet i en `OpsBanner` och rutan är kvar. Svarar den `false` stänger appen själv. Skriv aldrig en egen bekräftelseruta. |
| `OpsPanelFot` | `onAvbryt`, `avbrytEtikett`, `avbrytDisabled`, `vanster`, `status`, `children` (huvudknappen). Panelens fot, en gång för `OpsModal`, `OpsSkapaPanel` och appens dialoger (0.329.0, lifehub.app#1348): Avbryt tyst med en tunn kant (`OpsButton variant="kontur"`, ritad av foten, som i skissen) och huvudknappen längst till höger (`primary`, eller `danger` för det som tar bort), samma storlek, inget streck ovanför. `vanster` är en knapp längst till vänster för det som inte är fotens huvudsak (Ta bort i en redigering), `status` en rad med `role="status"` medan något väntar. |
| `OpsDisclosure` | `summary` (krävs), `defaultOpen`, `oppet`, `onOpenChange`, `storageKey`, `badge`, `id`, `lat`, `variant` kort \| rad, `children`. `kort` (förval) är ett avsnitt med svag yta och pilen till höger; `rad` (0.329.0) är en tyst rad i ett formulär, utan yta, med pilen före ordet och fältens vänsterkant. |
| `OpsMerInstallningar` | `children`, `defaultOpen`, `open`, `onOpenChange`, `storageKey`, `badge`, `id`, `lat`, `sprak`. "Mer inställningar" i ett formulär (0.329.0, lifehub.app#1348): `OpsDisclosure variant="rad"` med ramverkets ord. ⛔ Tar ingen egen etikett: samma rad hette "Mer", "Mer uppgifter" och "Mer inställningar" i olika paneler. |

#### Formulär

| Komponent | Props |
|---|---|
| `OpsField` | `label`, `hint`, `error`, `required`, `labelSize` standard \| liten, `raknare`, `children`. ⛔ `liten` (0.32.1) är SS profilens etikett (10/400, dämpad, `ProfileView.jsx:245`); standard (14/500) är SS formulärens. ⛔ **`raknare: { text, over }` (0.153.0):** en längdräknare under fältet, kopplad med `aria-describedby` och EN levande yta (`role="status"`); med `over` är fältet ogiltigt (`aria-invalid`) utan att felet också står som `error`, så att skärmläsaren inte läser upp det två gånger vid varje tangent. `error` är för felet som kommer en gång |
| `OpsInput` | `value`, `onChange`, `type` text \| email \| search \| tel \| url \| password \| number, `placeholder`, `name`, `autoComplete`, `disabled`, `readOnly`, `maxLength`, `ariaLabel`, `tal`. ⛔ **Ingen egen röstknapp (0.230.0, #602).** Ljudvågen (`tal`) är borta: TALK är den enda röstknappen, och står markören i fältet när man trycker på TALK skrivs det sagda in där (se `OpsTextarea`). ⛔ **`tal={false}` stänger av mikrofonen (0.329.0, lifehub.app#1348)**: fältet får ingen mikrofon och TALK skriver aldrig i det. Sätt det på fält för en kod, en tagg, en sökväg, ett servernamn, ett användarnamn eller en bekräftelse; mikrofonen hör till fritext (namn, beskrivning, anteckning). Före 0.329.0 togs propen emot och ignorerades. `tal={true}` och objekt kastar. Fältet är registrerat för TALK bara när det har `onChange`, inte är `disabled` eller `readOnly`, och är av typen `text`: för `password`, `email`, `number`, `search`, `tel` och `url` fångas det aldrig. |
| `OpsTextarea` | `value`, `onChange`, `placeholder`, `name`, `rows`, `disabled`, `maxLength`, `ariaLabel`, `onSend`, `tal`. ⛔ **TALK skriver in det sagda där markören står (0.230.0, cllp/ops-framework#602).** CP 2026-11-15, Sentry JAVASCRIPT-REACT-2Y: chattens mikrofon föll med "Den här webbläsaren kan inte spela in ljud." medan TALK-knappen på samma enhet fungerade, och CP: "EN sak. tal i textfält, de behöver kanske ersättas nu av TALK generellt." Fältets egen ljudvåg (`tal`, `TalFalt`, `OpsTranskriberingProvider`, `ORD_OPSTEXTAREA_TAL`) är borta. I stället: står markören i fältet (`OpsInput` av typen text, `OpsTextarea`, chattens skrivfält) när man trycker på TALK, går talet dit utan meny. Fältets namn står medan man pratar ("Till fältet {namn}": synlig etikett, annars `ariaLabel`, annars `placeholder`), Något annat ger menyn som förut, och ingenting skickas av sig självt: Klar skriver in texten där markören stod, genom fältets egen `onChange`. Fältet fångas vid trycket, före fokusbytet (`pointerdown`), så en tangentbordsaktivering ger inget fält. Fältet går före appens `talk.samtalet`: det man står i vinner. Gäller bara med `talk.onAgent` (där valen finns). Är fältet borta eller skrivskyddat när Klar trycks, eller rymmer det inte det sagda (`maxLength`), står felet med svensk text och menyn kvar med texten: inget kapas tyst. `tal={false}` stänger av mikrofonen (0.329.0, se `OpsInput`), `tal={true}` och objekt kastar. **0.132.0:** `bifogaPlats` (en ref-callback) ger en plats i fältets nedre kant, för en knapp som bifogar en fil; fältet lämnar plats för den (`pe-14`). Ritas inte för ett inaktivt eller skrivskyddat fält. Se `OpsFilePicker` `knappPlats`. |
| `OpsSelect` | `options` [{value, label, disabled}], `value`, `onChange`, `placeholder`, `disabled`, `ariaLabel` |
| `OpsDatePicker` | `value` ISO-datum, `onChange`, `placeholder`, `disabled`, `ariaLabel`, `clearLabel`, `oppnaPa` (0.142.0: månaden en tom väljare öppnar på), `tidigast` (0.142.0: dagar före är ovalbara). `utlosare` (0.309.0: det som öppnar kalendern i stället för fältet, till exempel dagens namn i en rubrik; en knapp utan ram som ärver rubrikens stil; utan `ariaLabel` är knappens namn texten själv). Öppnar en kalender som går att bläddra i även med ett valt datum, och ritas ovanför en `OpsModal` (`--z-dropdown` ligger över `--z-modal` sedan 0.31.0). **Prickar på dagar med händelser (valfritt):** `markeradeDagar` (en `Set` eller lista av ISO-dagar) ritar en prick under siffran, `onManadVisas(forstaDag)` anropas med månadens första dag ("ÅÅÅÅ-MM-01") när kalendern öppnas och vid varje månadsbyte, och `markeradEtikett` (standard "har händelser") läggs efter dagens namn för skärmläsare. ⛔ Väljaren hämtar ingenting: appen räknar fram dagarna för månaden och skickar tillbaka dem. Utan propsen är väljaren oförändrad. **Svep (0.138.0):** med kalendern öppen bläddrar ett vågrätt svep åt vänster en månad framåt och åt höger en månad bakåt, samma väg som pilarna (så `onManadVisas` och prickarna följer med); `useSidsvep` ligger bakom. |
| `OpsTimePicker` | `value` `"HH:MM"` (24 h), `onChange`, `disabled`, `allowEmpty`, `timAriaLabel`, `minutAriaLabel`. Timme och minut i två listor med ett kolon emellan, som SessionStudios `ThemedTimeSelect.jsx`. ⛔ **Formulär får aldrig använda rå `<input type="date">` eller `type="time">`**: de ritas av operativsystemet, ser olika ut överallt och går inte att sätta tokens på. Datum är `OpsDatePicker`, tid är `OpsTimePicker`, båda med ett värde som är en sträng och inte ett `Date`. |
| `OpsCheckbox` | `label`, `checked`, `onChange`, `disabled`, `hint` |
| `OpsToggleRow` | `label`, `value`, `on`, `onChange`, `offLabel`, `control`, `trailing`. Rad som tonas ned i stället för att bockas ur. ⛔ Ett filter, inte ett påstående: kryssrutan frågar "är det sant?", den här frågar "ska det räknas?". ⛔ `control` lägger en kontroll UNDER knappen; `trailing` lägger en kompakt kontroll LÄNGST TILL HÖGER på samma rad (t.ex. `OpsSimulatePopover` eller `OpsKnob`). Båda ligger UTANFÖR knappen: ett reglage inuti en `<button>` är ogiltig HTML, och draget hade bubblat upp och tonat ned posten man just simulerade. Ramen bor därför på ett omslag. Utan båda ritas ingen extra behållare. |
| `OpsFilePicker` | `value`, `onChange`, `maxChars`, `accept`, `typer` (0.73.0: typerna en bilaga får ha, ett skydd och inte ett filter; en bild prövas efter att den krympts till JPEG), `paste`, `ariaLabel`, `labels` {select, byt, laggTill, remove, klistra}, `flera` (0.149.0, se nedan). Välj en fil att bifoga: bild, PDF, kalkylark, kontoutdrag. Ger `{dataUrl, namn, typ, tecken, bredd?, hojd?}` (`Bilaga`; raden stod förut med engelska fältnamn och `labels`-nycklar som aldrig funnits, rättat 0.149.0). ⛔ Heter inte OpsImagePicker: en bildväljare som får ett kontoutdrag tvingar fram en skärmbild av ett dokument man redan har. Bilder krymps i steg, andra filer ryms eller avvisas med besked om vad man ska göra. ⛔ Lyssnar på inklistring i DOKUMENTET, för man klistrar in där blicken är, inte där fokus råkar ligga; två monterade väljare tar därför emot samma inklistring, och det är vad `paste={false}` finns till för. **0.132.0:** `knappPlats` (ett DOM-element ur `OpsTextarea` `bifogaPlats`) ritar en rund gemknapp (`GemIkon`, namnet är `ariaLabel`) i fältet i stället för knappen "Välj fil", med samma stil som mikrofonen (`Faltknapp`); förhandsvisningen, Ta bort, felet och inklistringen är desamma, och väljaren står under fältet. Utelämnad: väljaren som förut. ⛔ **`flera` (0.149.0): flera filer på en gång.** Appen behöver kvitton, och ett kvitto är ofta flera bilder ur bildbiblioteket. Med `flera` är `value` en lista av `Bilaga` (`null` eller utelämnad är en tom lista; en enstaka bilaga vägras med ett fel) och `onChange` får HELA den nya listan. Filväljaren får `multiple`, inklistring tar alla filer i urklippet, och filer som dras på väljarens yta läggs till (ytan får en streckad kontur medan filer dras över den; bara släpp som bär filer tas, text lämnas i fred). Filerna läggs alltid till sist och ersätter aldrig, i den ordning de kom. ⛔ **Väljaren har ingen egen kopia av listan:** varje tillägg och varje borttagning utgår från det appen senast gav i `value`. En app som vägrar ett tillägg (behåller samma `value`) får alltså inte de vägrade filerna med i nästa `onChange`. Två omgångar i följd (två inklistringar) läses i kö, och nästa börjar läsas först när appen hunnit rita den förra. **Varje fil prövas för sig mot `maxChars` och `typer`:** en avvisad fil ger ett besked med filens namn ("stor.pdf: Filen är för stor ..."), de andra tas, och avvisas alla anropas `onChange` inte alls (inte med `null` och inte med en tom lista, som hade tömt det redan valda). Varje vald fil har sin egen **Ta bort**, vars namn för skärmläsaren slutar på filens namn. Knapparna heter "Välj filer" och "Lägg till fler" (`labels.select`, `labels.laggTill`; `labels.byt` hör till enfilsläget och rör inte `flera`). ⛔ **Orden i `flera`-läget följer språket:** `ORD_OPSFILEPICKER` (svenska och engelska) läses ur `sprak` om appen gav ett (bara i `flera`-läget), annars `OpsSprakProvider`, annars svenska, och appens `labels` och `ariaLabel` vinner alltid. Läget utan `flera` är kvar med sina svenska förval, oförändrat; felen ur `lib/file.js` ("Filen är för stor ...") är svenska i båda lägena ännu. Ramverket sätter inget tak på antalet filer; det är appens, som ser listan i `onChange`. Samma fil två gånger är två rader. Med `knappPlats` finns allt utom dragningen, eftersom väljaren då saknar egen yta. **Utan `flera` är väljaren exakt som förut**: en fil, `onChange(null)` vid fel, ingen dragning (två komponenter bakom samma namn, `EnFil` och `FleraFiler`). Typen är en union: `flera: true` ger `Bilaga[]`, annars `Bilaga | null`; ett `flera` som är en `boolean`-variabel passar ingen av dem. Proven: `filvaljare-flera.test.jsx` |
| `OpsSpelareProvider`, `OpsSpelaKnapp`, `OpsSpelarKontroller`, `useSpelare`, `ORD_OPSSPELARE` | (0.102.0) Skalets spelare, som SessionStudios `WebMiniPlayer`. `OpsAppShell` lägger providern runt sidan, så en app behöver inte göra något. Providern äger en enda `<audio>` (`playsInline`, en i taget med `OpsLjudspelare` och chattens bilagor) och ritar spelraden ovanför bottenraden (från 768 px en list längst ned i full bredd) när något spelar. Radens höjd står i `--spelrad-h` på dokumentet medan den visas, och `main`, `OpsMeddelanden`, `arkOvanforRad`, toasten, den flytande summan och kalenderlagren räknar in den (`0px` som förval), så att spelraden aldrig ligger över ett skrivfält: förloppet, namnet, "Tryck för att spola", spela eller pausa och stäng. Ett tryck på namnet öppnar arket: rubriken, vågen med spolning (ett nativt `input type=range` ovanpå vågen, så tangentbord och skärmläsare fungerar), tiderna, -10 och +10 och hastigheten när spåret startats, och Ladda ned. Piltangenterna på vågen flyttar 5 s, Home och End går till början och slutet. Ett `play()` som avvisas efter ett byte av spår, en paus eller en stängning skriver inget fel. Låsskärmen och hörlurarna styr den via Media Session (spela, pausa, -10, +10, spola, stopp). `OpsSpelaKnapp({ spar })` är listans knapp: spela, och pausa när just det spåret spelar. `OpsSpelarKontroller({ spar, stor })` är vågen och kontrollerna, i arket och i en posts detalj. Ett `spar` är `{ id, namn, src, undertitel?, durationMs?, peaks?, onMeta? }`. Saknar spåret längd eller våg räknas de fram ur filen och lämnas till `onMeta` i samma form som `onFyllLjud`. ⛔ Utanför skalet är `useSpelare()` `null` och knappen ritas inte; anroparen ritar `OpsLjudspelare` själv, som `OpsBibliotek` gör. Nekad uppspelning säger det i text. |
| `OpsLjudspelare` | (0.90.8, makeover 0.92.0, ljudrad 0.92.4) `src`, `sokvag`, `hamtaAdress`, `namn`, `visaNamn`, `kompakt`, `meta`, `durationMs`, `peaks`, `onOppna`, `onMeta`, `styrId`. En spelare för Bibliotekets inspelningar, chattens ljudbilagor och en fil som redan har en adress. `kompakt` är listans rad: spela, rubrik, datum och längd, våg. Hopp, hastighet och Ladda ned hör till det fulla läget. Vågen ritas ur `peaks` med förlopp i accent, och går att skrubba. (0.98.0) `peaks` är vågen som den sparas på posten, en sträng med `LJUD_STOLPAR` tecken (se `kodaToppar`), och `onMeta` lämnar den i samma form. Allt annat, till exempel en lista av tal, är "ingen sparad våg" och kastar inte: spelaren räknar fram vågen ur ljudet. `durationMs` visas innan filen lästs. När metadata säger Infinity (iOS, webm och mp4 från MediaRecorder) söker spelaren till ett stort värde och läser längden igen. Avkodning med AudioContext är reserven och ger också topparna. `onMeta` anropas när längd eller toppar räknats fram, utan att någon tryckt spela. `playsInline` för iOS Safari. En i taget. `hamtaAdress` är lagringens `adress` (`getDownloadURL`). `src` vinner när båda finns. `visaNamn={false}` där raden redan säger namnet. Okänd prop kastas. (0.93.0) Spolreglaget har `step` 1, så piltangenterna sköts av spelaren: vänster och höger (och ned och upp) flyttar 5 s, Home och End går till början och slutet. (0.102.0) `liten` är bara spela och pausa, en rund knapp på 44 px, och `onFel(text)` lämnar felet till anroparen (läget har ingen egen yta för text). Hopp och hastighet i det fulla läget syns först när ljudet startats. `startFelText` (i `lib/ljudspelare.js`) är texten när `play()` avvisas, och tom för `AbortError`, gemensam för båda spelarna. (0.119.0) `utanNedladdning` ritar inte "Ladda ned" (den publika delningen utan nedladdning, `OpsDelad`). Det döljer knappen och är inget skydd: adressen går att läsa ur sidan. (0.133.0) `onSlut`, `onSpelstatus(spelar)`, `autoSpela` (startar vid en NY adress, aldrig vid första ritningen) och `startnummer` (ett högre tal startar den valda adressen): det som en spellista behöver, med ett och samma `<audio>`-element (en telefon låter ett skript starta ett element en människa redan startat, men inte ett nytt). |
| `OpsDelad` | (0.119.0, lifehub.app#356) **Den publika vyn av en delad fil** (`/d/<token>`, utan inloggning). Tre lägen och ett fel kastas om fler eller färre ges: `delning` (`hamta().delning` ur `createDelningService`), `orsak` (`utgangen`, `stangd` eller `saknas`, texten ur `delningsfel`: "Länken har gått ut", "Länken är stängd", "Filen finns inte längre") eller `laddar`. Ljud är `OpsLjudspelare` med sparad längd och våg, bild i full bredd, PDF inbäddad (`<object>`, med en länk att öppna och en text när webbläsaren inte visar PDF), video med ramverkets egna kontroller (spela, tid och `.ops-reglage`, ingen `controls`, så `check-webblasarkontroller` är grön). "Ladda ner" ritas bara när `delning.nedladdning` är sant. `onNyUrl` anropas EN gång per adress när filen ger fel (adressen gäller 15 minuter): appen hämtar länken igen och ger ett nytt `delning`, och ger den också fel visas felet. Bara ramverkets tema och klasser. Skalet runt (logga, grupp, språk) är appens, till exempel `OpsPublikSkal`. (0.125.0) `onKod(kod)` och `sprak`: en fillänk kan ha en kod, och vyn ritar då kodrutan (`orsak` `kod-kravs`, `fel-kod` eller `for-manga`) i stället för bara orsakens text. Appen frågar servern med `hamta(ref, { kod })` och ger vyn ett nytt svar. Utan `onKod` är orsakerna text som förut. Resten av vyn är svensk. (0.133.0) **Fyra typer:** `delning.typ` avgör vad som ritas: `anteckning`, `lank`, `lista` (en spellista) eller en fil som förut. Se [Alla fyra typer delas](#alla-fyra-typer-delas-01330). `saknas` har texten "Finns inte längre". (0.207.0, lifehub.app#696 skiva 2) **Bilder i en delad anteckning** (se [avsnittet](#bilder-i-en-delad-anteckning-02070)): en anteckning, också en anteckning i en delad lista (`DeladLista`), kan bära `bilder: Record<string, string>`, bildens filnamn i texten till en signerad https-adress som servern gett. Bilden ritas med den adressen (`OpsMarkdown` `bildAdress`, byggd av `bildAdressUrBilder` i `lib/markdown.js`). Ett namn som saknas i `bilder`, en tom adress och en adress som inte är https (`javascript:`, `data:`, `http:`) ger "Bilden kunde inte visas.", och utan fältet står "Bilden visas inte här än." som förut. En bild vars adress gått ut ber om ett nytt svar med `onNyUrl`, en gång per bild, och annars står "Ladda om sidan för att se bilden.". Ingen ny prop. |
| `OpsDeladHandelse` | (0.125.0, lifehub.app#377) **Den publika sidan för en delad händelse** (`/g/<grupp>/event/<händelse>`, utan inloggning). `{ delning?, orsak?, laddar?, onKod?, huvud?, marke?, sprak?, onSprak?, lankSprak?, ord?, omAppen? }`. (0.204.0) `marke` (`{ ljus, mork, namn }`) ritar appens ordmärke som på gästens sida (`PublikMarke`), en länk i ny flik med `omAppen`. (0.202.0) Sist en rad om hur man svarar ("Be den som delade länken att bjuda in dig") och, med `omAppen`, raden om appen som `OpsDeladSida`. Precis ett av `delning` (`hamta().delning` för en händelse), `orsak` (en av `DELNINGSORSAKER`) och `laddar`, annars kastar den. **Högst upp: titeln, och direkt under den datumet stort** (`lör 26 dec 2026`, över flera dagar `lör 26 dec 2026 till sön 10 jan 2027, 16 dagar`, `Heldag`, eller klockslagen), platsen på en egen rad med ikon, beskrivningen (radbrytningar bevaras, ingen HTML tolkas) och filerna (namn, typ, storlek och en knapp som öppnar filen i en ny flik; utan filer står en rad som säger det, och `ejVisade` säger hur många som inte fick plats). **Eget huvud med språkväljare SV/EN:** `huvud` är appens logga till vänster. Förvalet är webbläsarens språk (svenska om det börjar på `sv`, annars engelska), valet sparas i `localStorage` (`DELAD_SPRAKNYCKEL`, med `try/catch`) och all ramverkstext och datumformen följer det. Händelsens egen text översätts inte. Ger appen `sprak` är språket appens och väljaren anropar `onSprak`. `orsak` `kod-kravs`, `fel-kod` och `for-manga` ritar kodrutan när `onKod` finns (annars orsakens text). Bara ramverkets tema och de publika rollerna (`PUBLIK_KLASS`). Orden: `ORD_OPSDELADHANDELSE`, `ORD_DELADKOD`. Datum och språk: `kortDatum`, `antalDagar`, `deladTid`, `webblasarSprak`, `valdSprak`, `lasSparatSprak`, `sparaSprak` |
| `OpsGastLista` | (0.131.0, lifehub.app#389; gruppläget 0.132.0) **Gästerna, för en medlem.** Två lägen, aldrig båda: `{ gaster, platser, harRostat?, onBjud?, onSkickaOm?, onAterkalla?, onRadera?, nu?, sprak?, ord? }` för en omröstning (skiva 1) och `{ personer, platser, onBjudGrupp?, onNedladdning?, onRedigera?, onSkickaOm?, onAterkalla?, onAterkallaAlla?, onRadera?, onGorTillMedlem?, nu?, sprak?, ord? }` för **hela gruppen** (0.132.0, `lista({ groupId }).personer`). Rubriken "Gäster" och **"X av 5 gratis platser"** (serverns siffra, `platser: { anvanda, totalt }`; ramverket räknar inte raderna). Omröstningsläget: en rad per gäst med namn eller adress, ett statusmärke (Inbjuden, Har loggat in, Har röstat, Länken har gått ut, Återkallad; `gastStatus` eller tjänstens `status`), **Skicka igen**, **Dra tillbaka**, **Bjud in igen** och formuläret "Bjud in utan konto". **Gruppläget: en rad per PERSON** (en person med tre inbjudningar är en rad, platsen är en) med varje inbjudan under sig ("Hela gruppen" eller "Omröstning: rubriken"), Skicka igen och Dra tillbaka per inbjudan, **Dra tillbaka alla** (`onAterkallaAlla({ gastId })`) och formuläret "Bjud in gäst till hela gruppen". (0.203.0, lifehub.app#691) Formuläret har kryssrutan **Får ladda ned filer**, av som förval och av igen efter en lyckad inbjudan, och `onBjudGrupp` får `{ epost | telefon, namn, laddaNed }` (Bjud in igen på en återkallad rad skickar inget `laddaNed`, så det sparade står kvar). Med `onNedladdning({ id, pa })` har varje gruppinbjudan reglaget **Får ladda ned filer**, påslaget när `laddaNed` är `true`; allt annat står avslaget (0.204.0), och en återkallad inbjudan går inte att ändra. (0.204.0, CP 2026-11-08) **Varje gäst är ett hopfällbart kort:** sammanfällt syns namnet, statusmärket och en chevron (knapp med `aria-expanded`, `aria-controls` och namnet "Visa detaljer för <namn>"), utfällt allt det som står ovan. Alla kort är sammanfällda från början, och flera får vara utfällda samtidigt. (0.206.0) Inbjudningsradens statusmärke står bara när det skiljer sig från personens i kortets huvud. (0.206.0, CP 2026-11-08: "hur gör jag en gäst till en medlem?") Med `onGorTillMedlem({ gastId, epost }) => Promise` har ett kort med e-postadress knappen **Gör till medlem** (aldrig en gäst med bara telefon): en bekräftelse säger vart inbjudan går och att gästlänkarna slutar gälla när den tas emot, står kvar tills löftet är klart, visar ett fel i dialogen, och ett lyckat anrop ger "Medlemsinbjudan skickad till {epost}." på kortet. (0.206.0) **Dela** som nekas säger telefonens orsak ("Det gick inte att dela (NotAllowedError). Länken är markerad, kopiera den.") och markerar länken; säger `navigator.canShare` nej till rubrik och text delas bara länken. ⛔ **Att bjuda in till hela gruppen går via en bekräftelse** (`OpsModal`) som säger det medlemmen annars inte ser: gästen ser chattens HELA historik, från början, och kan skriva i den, ser kalendern och händelserna (och kan svara och rösta) och kan läsa och spela i biblioteket (0.203.0: ladda ned bara när det slagits på för gästen, och dialogen säger vad formulärets val betyder), men ser inte gruppens ärenden; gästen ser inte medlemmarnas adresser och kan inte bifoga något; det gästen hunnit läsa eller ladda ned går inte att ta tillbaka, och en fil som redan öppnats går att nå i högst 15 minuter (`SIGNERAD_SEKUNDER`) efter en återkallelse. Inget anrop går före bekräftelsen, och Avbryt lämnar formuläret ifyllt. ⛔ **Radera uppgifter** (`onRadera({ gastId, epost })`, i båda lägena) bekräftas på samma sätt ("Det går inte att ångra"). ⛔ En lista utan gäster säger det. ⛔ Ett fel med `kod` (`GASTFELKODER`) får en egen text, ett utan får sitt meddelande, och fältet står kvar. Vyn är en artighet och inget skydd: tjänsten prövar rollen (ägare eller admin för hela gruppen) vid varje anrop. Orden: `ORD_OPSGASTLISTA` |
| `OpsDeladSida` | (0.201.0, ops-framework#544) **Skalet runt en delad post** (fil, anteckning, länk eller lista), samma som gästens sida: `PublikHuvud` med appens logga (`huvud`), språkval SV/EN och ljust eller mörkt. `{ children, huvud?, marke?, sprak?, onSprak?, lankSprak?, omAppen? }`. (0.204.0) `marke` (`{ ljus, mork, namn }`) ritar appens ordmärke som på gästens sida (`PublikMarke`), en länk i ny flik med `omAppen`; `huvud` står efter det som förut. `children` är en nod eller `fn(sprak)`. (0.202.0) `omAppen` (`{ href, namn }`, bara https) ger sista raden "Delat från {namn}, där grupper samlar chatt, kalender och filer. Läs mer", utan gruppens namn. Språket väljs i ordningen sparat val, `lankSprak` (ur `#l=` i adressen, som brevet sätter) och webbläsarens språk, och innehållet ligger i en `OpsSprakProvider` så att `OpsDelad` följer valet. `data-deladsida`, `data-sprak` |
| `DeladFel` | (0.201.0, ops-framework#544) **Beskedet när en delad länk inte fungerar**, samma på alla delade sidor: rubriken "Länken fungerar inte längre", varför (gått ut, dragits tillbaka, finns inte längre) och vad mottagaren gör ("Be den som delade den om en ny länk."). `{ orsak, sprak? }`. Texten ur `delningsbesked(orsak, sprak)` och `ORD_DELNINGSFEL`. Behåller `data-delad="fel"` och `data-delad-orsak` |
| `PublikHuvud` | (0.201.0, ops-framework#544) **Det gemensamma huvudet på de publika sidorna** (`OpsGastSida`, `OpsDeladHandelse`, `OpsDeladSida`): appens logga, `PublikSprakval` och `OpsThemeToggle` på en rad. `{ namn, aktivt, etikett, onVal, huvud?, spalt? }`, där `namn` (`gast`, `dh` eller `delad`) ger `data-<namn>-huvud` och `data-<namn>-huvud-val`, så att varje sidas egna prov står kvar. Inte samma som `OpsPublikHuvud`, som är toppraden på en publik webbplats |
| `PublikMarke` | (0.204.0, CP 2026-11-08: "VI måste ha enhetlighet") **Appens ordmärke i `PublikHuvud`, en ritning för alla tre publika sidor.** `{ marke: { ljus, mork, namn }, lank?: { href, etikett }, sida, komponent }`: en bild per tema, 32 px hög (`h-8`, 0.215.1, CP 2026-11-11: "Logotypen är liten..."), högst `--logo-bredd` bred, `object-contain object-left`, och en länk i ny flik med `lank`. Sidorna ger den via sin prop `marke`; `publikMarkeLank(omAppen, sprak)` bygger länken ur `omAppen` (bara https) med namnet "Om {namn}, öppnas i en ny flik" (`ORD_PUBLIKMARKE`). Datamärken `data-publik-marke` och `data-<sida>-marke` (`-lank` på länken). `PUBLIK_MARKE_KLASS` är rutans klasser (`bild` och `lank`), en gång. Ersätter `GastMarke` i `OpsGastSida`, som bara gästens sida hade |
| `OpsGastSida` | (0.131.0, lifehub.app#389) **Gästens egen sida** på `/gast`, ritad före appens grind, utan Firebase. `{ lank?, onLos, onProva?, onHamta, onNyLank, onNamn?, onRaderaMig?, renderSak?, renderGrupp?, huvud?, sprak?, onSprak?, intervallMs?, lagring?, ord? }`. Första öppningen med en länk (`lank` ur `tolkaGastLank(location.hash)`) säger Välkommen och visar knappen Öppna, som postar `{ id, nyckel }` (0.200.0: gästen skriver ingenting, och sidan löser aldrig in länken av sig själv vid sidladdningen; förut frågade den efter adressen); ett ja ger en sessionsnyckel som sparas i webbläsarens minne (per inbjudan, `try/catch`), fragmentet tas bort ur adressraden, och saken hämtas. Nästa gång, med eller utan länk, hämtas saken direkt. Utan länk och session ber sidan om en ny länk, med samma svar hur det än går. Alla nej är ett nej (efter Öppna "Länken fungerar inte längre", `lankenFungerarInte`); `aterkallad` och `utgangen` kommer bara när nyckeln stämt, och den utgångna erbjuder Skicka en ny länk (`onNyLank({ id, nyckel })`, brevet går till inbjudans egen adress; en telefonlänk ber i stället gästen fråga den som bjöd in). **Sakens kort är appens** (`renderSak({ sak, funktion, sessionsnyckel, uppdatera })`): för omröstningen förslagen, Ja, Kanske, Nej och summan. Sidan hämtar om vid fokus och var `intervallMs`:e ms (förval 60 s), så en återkallelse syns inom en minut. Språkväljare SV/EN som `OpsDeladHandelse` (samma `PublikSprakval`). Ett valfritt namnfält när gästen saknar namn. Orden: `ORD_OPSGASTSIDA` | **0.132.0:** (1) ⛔ **Flera sessioner på samma enhet.** Förut prövades bara den senast öppnade; en återkallad grupp dolde då en levande omröstning (hålet från skiva 1, rött utan rättelsen i `gast-grupp-vy.test.jsx`). Nu prövas alla sparade, senast öppnade först: en återkallad eller okänd session hoppas över, en levande tas, och orsaken visas först när ALLA nekats (`for-manga` avbryter direkt). Även en tyst uppdatering faller tillbaka på de andra när den aktiva återkallats. Minnet för sessionerna är ett index (`ops-gast:alla`) med en uppräkning av nycklarna som reserv. (2) **Hela gruppen**: svaret `funktion: "grupp"` ritas av `renderGrupp({ grupp, namn, sessionsnyckel, uppdatera })`, normalt `OpsGastGrupp` med `gastGruppApi(anrop, sessionsnyckel)`; utan `renderGrupp` står en rad om att gruppen inte stöds i stället för en tom sida. Skalet är bantat: ingen hubb, inga andra grupper, inga Verktyg, ingen Inställningar, ingen Ekonomi, ingen agent. (3) ⛔ **Integritet och radering längst ned** (`OpsDisclosure`): vad som sparas (adress, namn, inloggningar, svar och röster) och hur det raderas. Med `onRaderaMig({ sessionsnyckel })` en knapp "Radera mina uppgifter" som frågar en gång ("i alla grupper? Det går inte att ångra") och sedan visar att allt är raderat; utan den hänvisar texten till den som bjöd in, i stället för att lova en knapp som inte finns. | **0.188.0** (lifehub.app#658 punkt 0): `sparaGastSession({ id, sessionsnyckel, lagring? })` (huvudingången) sparar en session på enheten i samma form som sidan själv gör efter en inlösen, så att en app som gett en inloggad person en gästsession (`oppnaGruppgast` i tjänsten) går till `/gast` och sidan öppnar gruppen utan länk. Svarar `false` när minnet inte tog emot skrivningen.
| `OpsGastGrupp` | (0.132.0, lifehub.app#389) **Gästens bantade gränssnitt för hela gruppen**: tre flikar, Chatt, Kalender, Bibliotek (de som gruppens `funktioner` ger), och en fjärde, **Ärenden**, bara när gästen har minst ett ärende delegerat till sig (skiva 3: `arenden` hämtas vid start och svaret avgör om fliken finns; ett fel ger fliken med felet, ett tomt svar ingen flik; ⛔ gästen ser aldrig gruppens ärendelista), och ingen väg ut ur `/gast`. `{ grupp, api, onNekad?, renderOmrostning?, intervallMs?, idag?, sprak?, ord? }`; `api` är `gastGruppApi(anrop, sessionsnyckel)`. **Gästen kan skriva i chatten** (`api.skrivChatt`, `OpsGastChatt` `onSkriv`); meddelandet läggs in i listan som servern sparade det. Varje flik hämtas först när den öppnas och inte igen inom en minut (chatten pingas var 30:e sekund med `nyast`, så bara det nya hämtas). **Kalendern är `OpsCalendar`** (med `today`) och en händelse öppnas i **`OpsHandelsePanel`** utan penna eller flytt; en händelse utan datum står i "Datum ej satt" under rutnätet och öppnas därifrån; svar Kommer/Kommer inte via `OpsSvarSummor`. Omröstningen är appens (`renderOmrostning({ handelse, omrostning, rosta, uppdatera })`). **Bibliotekets lista är `OpsBibliotek`** med `jag: null`, `utanHubb` och `adresserPaBegaran`: bara den öppnade filen får en signerad adress. (0.207.0, lifehub.app#696 skiva 2) Bilderna i en anteckning hämtas när gästen öppnar den (`api.anteckningsbilder`, som `bildIAnteckningAdress` till `OpsBibliotek`), aldrig med listan; tills de kommit står "Hämtar bilden.", och en adress som gått ut ger "Ladda om sidan för att se bilden.". Ett anrop som nekas (`aterkallad`, `utgangen`) anropar `onNekad`, normalt sidans `uppdatera`, så att en återkallelse syns på nästa fråga. ⛔ Ett nej på en ÄRENDEÅTGÄRD är tvetydigt (sessionen är borta, eller ärendet ligger inte längre hos gästen: servern svarar medvetet likadant), så `kommenteraArende` och `markeraArendeKlart` anropar inte `onNekad` själva utan hämtar om listan, och DEN avgör. Orden: `ORD_OPSGASTGRUPP` | **0.188.0** (lifehub.app#658): ingressen ("Du är gäst i ...") ligger bakom en (i) vid gruppnamnet, öppen första gången och sedan stängd (`lagring`, valfri, förval `localStorage`, nyckeln `ops-gast:ingress-sedd`; ett minne som inte går att läsa ger en öppen ingress varje gång), och flikraden sitter kvar högst upp när sidan rullas (`OpsTabs` `fast`, sticky under ett 3,5 rem högt sidhuvud, förval falskt). Kalenderns höjd är oförändrat `FULL_HEIGHT_CLASSES` med `useFullHeight`, mätt i en riktig webbläsare. |
| `OpsGastArenden` | (0.132.0, lifehub.app#389, skiva 3) **Ärendena som delegerats till en gäst**, ritade av det servern gav och inget mer. `{ poster, avkortad?, onKommentera(id, text), onKlar(id), laddar?, fel?, sprak?, ord? }`. Ett kort per ärende: rubrik, statuspiller (`statusTone`), förfallodag, text, kommentarer (gästens egna märkta **Du**, andra gäster **Gäst**) och chattens skrivfält (`Skrivfalt`, utan bilagor, mikrofon och omnämnanden, 1000 tecken). **Markera klar frågar först** ("Du kan inte öppna det igen") och finns bara på ett öppet ärende. Ett fel står utskrivet och texten blir kvar. Tomt är ett svar, ett fel är inte tomt, och `avkortad` säger att listan kan sakna något. Byggd av primitiver: inget ärendeskal, ingen inkorg, ingen delegering. Orden: `ORD_OPSGASTARENDEN` |
| `OpsGastMottagare` | (0.132.0, lifehub.app#389, skiva 3) **En gäst som ansvarig, så som medlemmarna ser den**: namnet och märket **Gäst**, eller **Gäst (inbjudan återkallad)**. `{ mottagare, levande?, utanNamn?, sprak?, ord? }`; `levande` är tjänstens `levandeGaster().gaster`. ⛔ "Återkallad" härleds här och lagras aldrig på ärendet. Tre utfall: gästen finns bland de levande (Gäst), saknas (återkallad), eller `levande` gavs inte (okänt, bara Gäst). En annan mottagare än en gäst ger `null`. Orden: `ORD_OPSGASTMOTTAGARE` |
| `OpsGastChatt` | (0.132.0) **Gruppens chatt för en gäst: läsa och skriva.** `{ meddelanden, fler?, onAldre?, onSkriv?, laddar?, fel?, sprak?, ord? }`. Ritar medlemmens bubblor (`Meddelanderader` ur `OpsMeddelanden`, en ritare, inte en andra) med dagsavdelare, tid, avsändarens NAMN (aldrig adress eller uid), citat och bilagans namn ("Bilagor visas inte för gäster"), och **märket Gäst** vid en gästs meddelande (`gast: true`); gästens eget meddelande (`egen: true`) står som eget, till höger. Med `onSkriv(text)` ritas **chattens skrivfält** (`Skrivfalt` ur `OpsMeddelanden`, med `maxTecken` = `GASTSKRIV_MAX_TECKEN`) utan bilagor, mikrofon, omnämnanden och agent; texten trimmas, skickas och töms, ett fel står under fältet med texten kvar. Utan `onSkriv` ingen ruta och sidan säger att chatten bara går att läsa. Raden "Du ser hela gruppens chatt, från början". Äldre meddelanden hämtas med en knapp. ⛔ Tomt, fel och laddar är tre olika svar. Orden: `ORD_OPSGASTCHATT` |
| `OpsRadioGroup` | `options` [{value, label, hint?}], `value`, `onChange`, `ariaLabel`, `name`, `columns` 1 \| 2, `variant` lugn \| segment, `disabled`. Ett val bland flera, alla synliga. **0.329.0 (lifehub.app#1348):** inga rutor. `lugn` (förval) är prick och etikett med förklaringen under; `segment` är två eller tre korta val på en rad i en gemensam yta (formulärets reglage, `radiogroup`; `OpsSegmented` är flikraden för ett urval), och kastar vid fyra val och vid `hint`. ⛔ Nativa `<input type="radio">` under ytan, aldrig `<button role="radio">`: piltangenter, gruppering och "3 av 4" uppläst kommer gratis och blir fel i något hörn när de byggs för hand. Använd den när `OpsSegmented` tagit slut (den kastar vid fyra) och `OpsSelect` skulle gömma alternativen bakom ett klick. |
| `OpsSlider` | `label`, `value`, `onChange`, `min`, `max`, `zero`, `formatValue`, `step`, `resetLabel`, `hiddenLabel`. Dragreglage för att SIMULERA ett tal, inte mata in det. ⛔ `zero` är läget som betyder "som det är idag", och det måste gå att träffa EXAKT: därför en `Återställ`-knapp som blir inaktiv i stället för att försvinna (en knapp som försvinner flyttar allt bredvid sig) plus ett märke på skenan. ⛔ `formatValue` är obligatorisk: ett reglage som läses upp som "minus femton" säger inte minus femton vadå. Nativt `input type=range` under ytan, så touch, piltangenter och hela aria-värdefamiljen kommer gratis; tumme och skena målas i `.ops-reglage` i tokens, eftersom pseudoelementen inte finns som klasser. ⛔ `hiddenLabel` döljer ordet visuellt men behåller `<label htmlFor>`, för ett reglage som sitter i en rad som redan säger sitt namn. Ett `aria-label` hade tagit bort kopplingen mellan ord och fält för den som använder förstoring. |
| `OpsKnob` | `label`, `value`, `onChange`, `min`, `max`, `zero`, `formatValue`, `step`, `hiddenLabel`. Kompakt simuleringsratt (~28 px) för samma jobb som `OpsSlider`, men inline längst till höger på en rad. ⛔ Dubbelklick återställer till `zero` (ingen Återställ-knapp: den hade krävt bredd raden inte har). ⛔ Varm `laborera`-accent, inte blå systemaccent. ⛔ `formatValue` syns under ratten och ska vara kort (t.ex. "0 %" / "+25 %"); belopp hör hemma i radens värdekolumn. Nativt `input type=range` under den målade ratten. |
| `OpsSimulatePopover` | `label`, `value`, `onChange`, `min`, `max`, `zero`, `formatValue`, `step`, `resetLabel`. Dial-ikon längst till höger som öppnar en popover med full `OpsSlider` + Återställ. ⛔ Ytan är `bg-contrast-panel` (inverterad mot sidan) så reglaget inte smälter in i mörkt läge. ⛔ För mobil: den alltid synliga 28 px-ratten var för liten att ta i; raden ska vara lugn och reglaget komma fram på begäran (CP: popover-varianten). ⛔ Triggern speglar läget (nål + varm amber + %-bricka när ≠ noll) men är inte själv ett range-input. ⛔ Escape och klick utanför stänger; slidern får fokus vid öppning. Samma simuleringskontrakt som `OpsSlider`/`OpsKnob`. |
| `OpsFloatingSummary` | `label`, `value`, `tone`, `hint`, `onDismiss`, `dismissLabel`. Talet man laborerar med, som håller sin plats i fönstret. ⛔ Ytan är `bg-contrast-panel` + `.ops-contrast-panel` (inverterad mot sidan), samma kontrastidé som FAB. ⛔ `fixed` och inte `sticky`, och första försöket var fel: `sticky` nyper fast bara inom sin förälders scrollsträcka, så på en sida som scrollar i DOKUMENTET blev det en rad i flödet som inte flöt. SessionStudios motsvarighet står stilla av ett tredje skäl, att deras kalender är ett skal med fast höjd vars kolumner scrollar var för sig, vilket inte går att låna till en dokumentscrollande sida. ⛔ Invändningen mot `fixed`, att den täcker sista raden för alltid, gäller inte här eftersom APPEN visar den bara medan något är justerat. Komponenten bär inget eget villkor. ⛔ Bottnar ovanför bottenraden (`--bottom-nav-h` + `--safe-bottom`) och ligger på `--z-sticky`, inte `--z-chrome`. ⛔ EN STORLEK, TVÅ RADER: nuläget litet överst, det simulerade stort och tonat under. De två lägena är borta, eftersom det utfällda inte fick plats (tre texter på en rad delar på 320 px, och `truncate` åt upp namnet och hinten) och växlingen var en gest utan nytta mitt under ett drag. Namnet målas inte men finns kvar som skärmläsartext, annars är bubblan två nakna tal för den som lyssnar. Krysset är den enda knappen och bär `label` i sitt namn. |
| `OpsScrollArea` | `children`. En yta som rullar i SIG SJÄLV hela vägen ner till skärmens underkant, så att det som står ovanför den står still. ⛔ CP 2026-09-22: "Filterraden är fast i kalendervyn men den scrollar i listvyn." Kalendern hade fått en egen rullyta av ett annat skäl, och skillnaden mot listan var därför en tillfällighet och inte ett beslut. ⛔ HÖJDEN MÄTS, INTE RÄKNAS UR EN VIEWPORT-ENHET (0.32.1, CP 2026-09-30: "Kalender och idag går inte ända ner utan huggs av i botten"): toppen (avståndet till sidans topp, plus `scrollY` så talet inte ruttnar) läggs i `--fullhojd-topp`, och botten (bottenradens övre kant om `OpsBottomNav` syns, annars fönstret minus den säkra ytan) i `--fullhojd-botten`; höjden räknas i CSS ur dem. `100svh` följde inte raden när Safaris verktygsfält fälldes in. Mäts om vid `resize`, `orientationchange`, `visualViewport` och när något ovanför ytan ändrar storlek (`ResizeObserver`), en gång per bildruta. ⛔ På en dator är bottenraden `md:hidden` och räknas som frånvarande; ytan slutar då vid fönstret. En app med egen bottenrad sätter `data-ops-bottenrad` på sin `<nav>`. ⛔ GOLV `min-h-60` för den dag ytan hamnar långt ner på en kort sida, annars kan uttrycket bli noll och innehållet försvinna helt. ⛔ INGEN RAM, INGEN RUNDNING, INGEN EGEN BAKGRUND: en yta som når skärmens underkant och har en ram läses som en ruta som blivit avhuggen. ⛔ Delar mätningen med `OpsCalendar` genom `src/lib/fullHeight.js` i stället för att kopiera den; en kopia glider isär första gången någon rättar den ena. |
| `OpsSwitch` | `label`, `checked`, `onChange`, `disabled`, `hint` |

#### Data

| Komponent | Props |
|---|---|
| `OpsList` | `divided`, `ariaLabel`, `children` |
| `OpsBreakdown` | `groups` [{id, label, value, count, on, poster, note}], `onToggle`, `total`, `empty`, `offLabel`, `expandLabel`. En summa uppdelad i grupper som går att fälla ut och tona ned. ⛔ Den summerar ingenting själv: bara appen vet om ett intervall eller ett okänt belopp får räknas. |
| `OpsAttributes` | `rows` [{label, value}], `ariaLabel`. Vad vi vet om EN sak, fält för fält. ⛔ Tomma fält ritas inte och allt tomt ger `null`: ett bindestreck ser ut som ett mätt värde. Dubbel etikett kastar. Flera saker jämförda på samma fält är `OpsTable`, inte den här. |
| `OpsShareChart` | `segments` [{id, label, value, text, detaljer}], `ariaLabel`, `empty`. Hur en helhet är fördelad. ⛔ Duger inte för att jämföra närliggande värden: 18 mot 21 procent går inte att skilja som vinklar, då är det `OpsRankChart`. Högst sex bitar, sedan kastar den: en sjunde färg vore genererad, alltså omätt. Listan bredvid är inte en legend utan datan, och den är ett KRAV: tre av sex färger klarar inte 3:1 mot ljus yta och är tillåtna bara med synliga etiketter. ⛔ Ingen total i hålet: 130 px rymmer inte ett valutabelopp, totalen hör hemma i kortets rubrikrad. En bit med `details` fälls ut, och då är HELA raden knappen: en 44 px pil bredvid en 28 px rad gör listan halvannan gång högre utan att säga något nytt.
| `OpsRankChart` | `rows` [{id, label, value, text, niva, note}], `ariaLabel`, `max`, `empty`. Vad som är stort och vad som är smått, i ordning. ⛔ `level` (1 låg, 2 medel, 3 hög) är APPENS bedömning: var gränsen går är domän. Skalan är en nyans som mörknar, aldrig en regnbåge. Taket är största värdet, aldrig summan: mot summan blir varje stapel en strimma.
| `OpsListrad`, `OpsListradLista`, `ORD_OPSLISTRAD` | (0.327.0, lifehub.app#1346) DEN ENDA LISTRADEN, för allt som listas och kan fällas ut: Idag, Kommande, Inkorgen, Ärenden och kalenderns dagpanel. `<OpsListradLista ariaLabel>` är listan (raderna direkt på sidan, ingen ruta runt listan och inga streck; den mjuka tonen bara på raden under pekaren och den utfällda) och `<OpsListrad>` raden: `titel` (ofta en länk eller knapp vars `::after` täcker raden), `namn` (titeln som text, krävs), kanten `slag`+`slagLabel`, `kalender` ({namn, farg}) eller `edge`+`edgeLabel` som en smal list (3 px, rundad, luft upptill och nedtill; streckad med `preliminar`), `ikon`, `akut` (ordet; ger en röd prick före titeln), `meta` [{id, innehall, fara?}] (en grå rad, `fara` i rött för hur sent något är, aldrig en etikett), `tid`, `etikett` (högst en, till höger), `sedd`, och den utfällda raden: `utfallning`, `bilagor`, `knappar` [{id, etikett, onClick \| href, nyFlik?, pagarEtikett?}] (den första ifylld, de andra tysta). Pilen finns bara när något kan fällas ut. `under` syns alltid under meta-raden (appens åtgärd, svar på en inbjudan), `omslag` lägger gester runt radens innehåll, `onVaxla` säger till när raden fälls ut eller ihop, `som="div"` när anroparen redan ritar listans `<li>`, `markor` bär `data-`-märken. ⛔ Titeln är en rad och kortas med en ellips, hela titeln står i panelen. ⛔ Märkesraden ovanför titeln (Akut, Agent, Försenat, typen) finns inte längre. |
| `OpsEventList` | `events` [{id, titel, dagarKvar, pagar, nar, deadline, roll, slag, detaljer, url, atgard, skapadAv, skapad}], `onNavigate`, `ariaLabel`, `labels`, `empty`, `expandLabel`. Brådskan är härledd ur datumet, aldrig lagrad, och färgen bär den aldrig ensam. ⛔ `role` säger VEM, `kind` säger VAD FÖR SORTS sak, `when` hur långt bort och `deadline` vilken dag; skriv inte datumet i både `when` och `deadline`. Titeln äger sin egen rad så löptext aldrig får en halv skärmbredd. En rad med `details` får en chevron i kortets övre högra hörn (0.32.1: absolut, 44 px träffyta, ingen kolumn: titeln har kortets hela innerbredd). ⛔ Datumraden (`when`, `deadline`, `updatedAt`, länken) står vänsterställd direkt ovanför titeln, som SS (`TodayView.jsx:527`), aldrig högerställd. ⛔ `atgard` är appens egen kontroll på raden; har någon rad en och någon annan inte det måste listan säga vilka som går att göra något åt i `actionHint`, annars kastar den. En lista där vissa rader går att göra något åt och andra ser likadana ut lär läsaren att trycka på måfå. Förklaringen står EN gång över listan: mätt i bolag-ops blev en mening per rad tre identiska rader i följd och en tredjedel längre lista.. ⛔ VARJE HÄNDELSE ÄR EN BUBBLA, inte en panel: CP 2026-09-22, "samma mjuka SS-rundning på alla händelsebubblor". CP 2026-09-30 valde 24 px som SS (`--radius-card`, kortets förval), inte längre `rounding="bubbla"` (28 px). ⛔ `edge` (1-6) och `edgeLabel` PÅ HÄNDELSEN släpps igenom till kortets `edge`, så slaget kan synas som en matt vänsterkant à la SessionStudio. Kanten BYGGS INTE här: `OpsCard` har haft den hela tiden med kravet på ett ord inbyggt, listan gjorde den bara inte nåbar, och då hade varje yta som ville visa slaget fått rita sin egen. Vilket slag som är grönt är APPENS beslut: ramverket ritar kanten och tolkar den aldrig. | ⛔ 0.30.0 (#173): `skapadAv` ({namn, typ?}) och `skapad` (ISO) ger raden "Skapad av Namn, 29 sep 09:12" under titeln, i lokal tid (`skapadAvEtikett`, `sprak`); bara när BÅDA finns. En agent och en människa skrivs ut med orden via `OpsProvenance`. ⛔ 0.43.0 (#224): `ursprung` ({modul, url?, urlEtikett?}) lägger till "i Ekonomi" efter raden, eller ritar "Från Ekonomi" ensamt utan skapare (`iModulEtikett`, `franModulEtikett`). Modulnamnet blir en länk tillbaka till modulens post när `url` finns (`onNavigate` som för radens länk). Härled det ur typen med `typensUrsprung(typenForRad(...))`, skriv det aldrig som ett eget fält. Ett tomt `modul` eller okända fält kastar. (cllp/lifehub.app#1856) `utanTidsrubrik` (`["idag"]`) tar bort en eller flera av rubrikerna som `tidsrubriker` ritar, till exempel Idag under en flik som redan heter Idag. Raderna står kvar, och skärmläsaren hör listans namn.
| `OpsListRow` | `interactive`, `selected`, `href`, `onClick`, `ariaLabel`, `children`. En aktiverbar rad ljusnar vid hovring och, sedan 0.309.0, när man trycker (`active:`, för telefonen) |
| `ChevronHogerIkon` | `size` (16). (0.309.0) Chevronen åt höger i slutet av en rad som leder vidare, samma som i `OpsInstallningar` och `OpsPanel`. Dekorativ (`aria-hidden`): radens namn säger vart den leder |
| `OpsRadGester` | (0.327.0, lifehub.app#1346) Långtrycket och svepet på en listrad, utan ⋮ på raden: `namn`, `poster` (samma form som `OpsAtgardsblad`), `children` (raden), och valfritt `bockaAv` med `bockaAvEtikett` (svepet åt höger). Menyn öppnas där fingret höll in, och klicket som följer på släppet öppnar inte raden. Samma gester som Idags rader; ges som `omslag` till `OpsListrad` i en app som ritar sina egna rader (Ärenden). ⛔ Ingen ⋮: tangentbordet och skärmläsaren når samma åtgärder i den utfällda raden. Shift+F10 och menytangenten öppnar menyn vid raden (cllp/lifehub.app#1340). |
| `KalenderIkon`, `AktivitetIkon` | `size` (20 respektive 16). (0.326.0, lifehub.app#1341) Skalets bilder för verktygen Kalender (`CalendarDays`) och Aktivitet (`Zap`), exporterade så att en app ritar samma verktyg med samma bild, till exempel i gruppens Verktyg. Dekorativa (`aria-hidden`) |
| `OpsSvepRad` | (0.90.4) `children`, `atgarder` [{id, etikett, onValj, fara?, angraMeddelande?}]. En listrad. Svep åt vänster avslöjar åtgärderna. Själva svepet anropar ingenting: ett tryck på den avslöjade knappen gör det. Med `angraMeddelande` visas meddelandet och Ångra i `ANGRA_MS` (8 sekunder) innan `onValj`. Utan åtgärder är raden en vanlig `li`. (0.93.0) Avmonteras raden under Ångra-fönstret (flikbyte, sökning, en öppnad detalj, gruppbyte) avbryts åtgärden och `onValj` körs aldrig: en radering sker inte utan att Ångra syns, och posten finns kvar. Ett svep som börjar på ett `input[type=range]` (ljudvågen) räknas inte som svep. Komponenten känner ingen post. (0.102.0) `kort` ritar raden som ett kort (rundad, `bg-surface`, luft emellan) i stället för en rad med avdelare. |
| `useSidsvep` | (0.138.0) `useSidsvep({ onForra, onNasta, minX?, inaktiv? })` ger props att sprida på en yta: `<div {...useSidsvep({ onForra, onNasta })}>`. Fingret åt höger anropar `onForra`, åt vänster `onNasta`. Ett svep räknas bara när rörelsen är minst `minX` px (förval 48) i sidled och mer än dubbelt så stor som i höjdled, så lodrät rullning utlöser aldrig något. Bara finger och penna (`pointerType` `touch`/`pen`); en mus räknas inte, och ett andra finger avbryter. ⛔ Ett svep som börjar på `input`, `textarea`, `select`, `[contenteditable]`, `[role="slider"]`, en `OpsSvepRad` med åtgärder, ett element som själv rullar i sidled eller något med `data-ingen-sidsvep` räknas inte: det som äger gesten behåller den. ⛔ Ett svep blir aldrig ett klick: klicket som följer sväljs, så en klickbar rad i en lista öppnas inte av ett svep. Propsen bär `style={{ touchAction: "pan-y pinch-zoom" }}` så att webbläsaren inte tar det vågräta draget; har ytan eget `style`, slå ihop. Kroken vet inget om vad "nästa" är (en månad, en dag). |
| `useKortdragning` | (0.241.0, cllp/lifehub.app#894) `useKortdragning({ onSlapp, tillat?, rullyta? })` ger `{ greppProps, drar, mal }`. **Dra kort mellan kolumner och upp eller ned i en kolumn, med finger eller mus.** Sprid `greppProps(id, kolumn)` på kortets grepp (sex prickar), sätt `data-drag-kolumn` på kolumnen och `data-drag-kort` på kortet. Dragningen börjar bara i greppet, som har `touch-action: none` och håller trycket för sig själv: resten av kortet trycks, långtrycks och sveps som förut. Under dragningen läses målet ur elementet under pekaren, och platsen räknas från korten i målkolumnens mittlinjer (`slappIndex`, kortet som dras räknas inte). `onSlapp({ id, fran, till, index })` anropas en gång vid ett släpp i en kolumn. Ett släpp utanför, Escape eller en kolumn som `tillat(id, kolumn)` säger nej till gör ingenting. Nära kanten rullar fönstret i höjdled och `rullyta` i sidled. `drar` är kortets id under dragningen och `mal` `{ kolumn, index }`, för att rita platsen. ⛔ Greppet är `aria-hidden` och inte i tabbordningen: tangentbord och skärmläsare flyttar med menyn. De rena delarna exporteras också: `slappIndex(kort, y, dras?)`, `flyttaIOrdning(ordning, kolumnen, id, index, max = 500)` (kolumnens nya ordning först, taket kapar de äldsta) och `ordnaEfter(kort, ordning, idFor)` |
| `OpsProcess` | (cllp/lifehub.app#1630) `steg` [{ id, namn, text?, vem?, vemSaknas?, marke?, ikon?, lage?: { text, ton? }, innehall? }], `ariaLabel` (krävs), `onOppna(id)?`, `andra?: { onOrdning(ids), onLaggTill(index), onTaBort(id) }`. **En process: stegen i ordning, vad som händer och vem som gör det.** Lodrätt när komponenten är smalare än 48rem, vågrätt annars (`@container`, alltså komponentens egen bredd). Ryms inte stegen på en rad fortsätter de på nästa. `marke` är den som gör steget (`OpsIdentity`, `size="md"`), `ikon` en ikon på en lugn platta när ingen person gör det. `innehall` ligger under steget, utanför stegets knapp. Med `andra` ligger stegen alltid lodrätt: greppet drar (`useKortdragning`), ⋮ har Flytta upp, Flytta ned och Ta bort för tangentbord och skärmläsare, och mellan två steg går det att lägga in ett nytt. ⛔ Komponenten sparar ingenting, appen äger utkastet, och den vet inget om vilket arbete processen beskriver. `ORD_OPSPROCESS` är orden. `scripts/check-process.mjs` (`npm run check:process`) mäter båda bredderna och dragningen i Chromium (cllp/lifehub.app#1856) `andra.utanMellanplus` tar bort plustecknen mellan stegen: kvar är "Lägg till ett steg" sist. |
| `OpsAtgardsblad` | (0.90.4) `namn`, `poster` [{id, etikett, onValj, fara?, ikon?}], `children`, `baraKnapp`. Långtryck (`LANGTRYCK_MS`, samma som app-arket), högerklick och ⋮ öppnar samma meny. (0.102.0) På alla bredder en kort ruta förankrad vid raden, med postens namn överst och utan Stäng; arket från botten under 768 px är borta. Klicket som följer på ett släppt långtryck väljer inte raden. `kort` ger kortets rad (för `OpsSvepRad kort`). `baraKnapp` ritar bara ⋮, för ett öppet dokument. Tom `poster` ritar barnen utan knapp. `namn` krävs: utan det är ⋮ en ikon utan ord. (0.133.0) `avstangd: true` och `forklaring`: en avstängd rad syns, går att nå med tangentbordet (`aria-disabled`), läses upp med sin förklaring och gör ingenting vid ett tryck. Utan förklaring kastas det. (0.325.0) `slapp` (öppnarens `{ iSlappet, stoppaSlappet }` ur `useLangtryck`): klicket när fingret lyfts efter ett långtryck på en annan yta väljer inget i menyn. `aterFokus` (en ref): dit fokus går när en meny öppnad utifrån stängs, i stället för till ⋮ |
| `useLangtryck` (0.330.0, cllp/lifehub.app#1340) | Publik: EN krok för allt som kan hållas in, med EN hålltid (`LANGTRYCK_MS`, 450 ms, samma i `apparark.js` och `talk.js`). Ger `handelser` att breda ut på ytan, `kortkommando` (`aria-keyshortcuts`, Shift+F10), släppskyddet och, från `LANGTRYCK_HALLNING_MS` (150 ms) tills fingret lyfts, attributet `data-haller` på ytan: lägg `LANGTRYCK_KLASS` och `LANGTRYCK_SYNS` på ytan så trycks den in medan den hålls (på iPhone finns ingen vibration, så det är den enda återkopplingen). `haptik` vibrerar där webbläsaren kan, `hogerklick` öppnar samma sak med högerklick, `utanMus` låter ett långsamt musklick vara ett klick. Utan `onLangtryck` ger kroken inga händelser. `vibreraKort` och `LANGTRYCK_KORTKOMMANDO` är byggstenarna. (Skiva 2) `rorelsePx` (förval 8) är hur långt pekaren får röra sig innan trycket avbryts: TALK-knappen skickar `Infinity`. `LANGTRYCK_HALLNING` är bara hållningsklasserna, för en yta som redan har egen övergång och eget tryckläge (kalenderns dagruta). Kalenderns dagruta och TALK-knappen går nu genom kroken: Shift+F10 på en dag öppnar snabbtitten, och på TALK-knappen startar den inspelningen utan att något hålls. Svepet över dagar är oförändrat |
| `OpsDokument` | (0.90.4, 0.92.5) `rubrik`, `lasning`, `redigering`, `ny`, `kanRedigera`, `start`, `lage`, `onLage`, `onSpara`, `onAvbryt`, `fel`, `extra`, `visaRubrik`, `vantar`. Öppning är läsning. Rubriken är `text-rubrik` på egen rad; pennan och `extra` står i verktygsraden ovanför. `visaRubrik={false}` när anroparen redan ritat rubriken (Bibliotekets detaljhuvud). Radering ritas inte här. (0.93.0) Kastar `onSpara` eller avvisas löftet visas felet och läget står kvar. Ett andra tryck medan det första pågår spärras (`busy`). Förut sväljdes båda. (0.206.0) `vantar` spärrar Spara och Avbryt medan något i fälten ännu pågår, till exempel en bild som laddas upp i en anteckning; anroparen visar varför. Förval falskt. |
| `OpsTable` | `columns` [{key, label, numeric, tight}], `rows`, `caption` (krävs), `hideCaption`, `stickyHeader`, `empty` |
| `OpsStat` | `label`, `value`, `hint`, `tone` neutral \| success \| warning \| danger, `badge`, `fact`, `factLabel`, `source`, `updatedAt`, `onDrillDown`, `drillDownLabel` |
| `OpsEmpty` | `title`, `description`, `action`, `busy`, `busyLabel` |
| `OpsSpinner` | `size` sm \| md \| lg, `tone` current \| accent \| muted, `label`, `decorative` |
| `OpsVantar` | `text`, `storlek` sm \| md |
| `OpsByLifeHub` | inga props |
| `OpsKarta` | (0.223.0, cllp/ops-framework#570) `data`, `ord?`, och sedan cllp/lifehub.app#1842 `fyll?`, `varden?`, `andra?`, `onPlats?`, `onFraga?`, `onDela?`, `onPanel?`. Life Hubs enda karta: en GeoJSON-fil, en rutt eller en beskrivning ur Kartor. Se [Karta](#karta-02230-cllpops-framework570). |
| `OpsDataView` | `loading`, `error`, `data`, `header`, `errorTitle` (krävs), `loadingLabel` (krävs), `missingTitle`, `children` **som funktion** | En vys tre datatillstånd, mätta i bolag-ops som **sex** vyer som skrev samma tre grenar för hand (fem rakt av, Översikt i en ternär). ⛔ Siffran stod först som nio, vilket var antalet vyer som skriver felbanderollen och inte antalet med hela formen. ⛔ Fel vinner över laddning: med flera läsningar kan felet komma medan en annan hämtar, och låter man laddningen vinna göms felet bakom en snurra som aldrig slutar snurra. ⛔ `loadingLabel` krävs och gissas inte fram, för "Hämtar" utan objekt är samma text i tolv vyer och då går det inte att se vilken av fem läsningar som hänger. ⛔ **Hämtat men tomt är inte hämtning som pågår**, och det är felet den handskrivna varianten faktiskt hade: `loading \|\| !data` ritar "Hämtar ..." för alltid när en läsning gick igenom men gav `null`, alltså påstår sidan att den arbetar när den gett upp. Det tillståndet får OpsEmpty med egna ord och `role="status"`, inte en röd banderoll: kontraktets regel 3 säger att `null` betyder "finns inte" och inte att något gick sönder. ⛔ **Utelämnas `data` görs ingen tomhetskontroll**, för `"data" in props` skiljer utelämnad från null; annars hade varje vy som läser fem listor fått tomhetsrutan fast allt gick bra. ⛔ Barnen är en FUNKTION: som nod hade React byggt dem innan grenen valdes, alltså hade `data.totals` kastat i precis det läge komponenten finns för |

#### Märkning

| Komponent | Props |
|---|---|
| `OpsPill` | `tone` neutral \| success \| warning \| danger \| info, `size` standard \| liten, `children`. ⛔ `liten` (0.32.1) är typbadgen: rollen `liten` (10/500) med `px-1.5 py-0.5`, SS inkorgens typbadge (`ChatInboxPanel.jsx:743`, 9/500). Standard är oförändrad. |
| `OpsFelBadge` | `text` (krävs), `placement` som `OpsCountBadge`. (0.45.0, bolag-ops#150) Räknaren kunde inte läsas. Samma storlek som räknemärket men IHÅLIGT, ytans färg med ring och utropstecken i `danger`, så att "något väntar" och "något är trasigt" inte läses likadant. Aldrig en siffra, inte ens en nolla: vi vet inte hur många som väntar. `text` läses upp |
| `OpsSprakProvider`, `useOpsSprak` | (0.46.0, bolag-ops#528) `<OpsSprakProvider sprak={profil.sprak}>` runt appen sätter språket EN gång, ur personens profil. Varje ramverkskomponent som inte fått ett eget `sprak` läser det därifrån, och komponenter med etiketter tar dem ur en ordbok på det språket (`ORD_OPSAPPSHELL` m.fl., bredvid komponenten). ⛔ Appens egna etiketter vinner alltid, och ett `sprak` som appen ger direkt vinner över providern. Utan provider är allt svenska, som förut. Ett okänt språk blir svenska och säger det i konsolen. **Översatt i 0.46.0:** `OpsAppShell`, `OpsBottomNav`, `OpsHandelsePanel`, `OpsProfil` (även språkens namn i väljaren), `OpsEventList`, `OpsSkapa`, plus `sprak` ur providern i `OpsKalendrar`, `OpsModulTyper`, `OpsKatalogInstallning`, `OpsGruppFormular`, `OpsModulSida`, `OpsGruppHubb`, `OpsMeddelanden`, `OpsSamtal`, `OpsActivityList`. Sedan cllp/lifehub.app#1769 följer alla svenska förval språket, också `locale` i `OpsDatePicker`, `OpsCalendar` och `OpsKalenderAr`; `check-sprak` blir röd på ett nytt svenskt förval utan engelska. Vakten läser också varje komponent och `auth` med tolken och blir röd på en text utanför en ordbok, på vilket språk som helst när den står på en synlig plats (taket är noll; det som ska stå kvar har ett skäl i `scripts/sprak-med-skal.mjs`). ⛔ **Biblioteket (0.251.0, ops-framework#612):** all synlig text i `OpsBibliotek` står i `ORD_BIBLIOTEKLISTA`, och vakten `check-bibliotek-text` räknar svensk text som står direkt i filen (tak 0, golv 500 JSX-noder). `OpsInloggning` har eget språkval före inloggningen och läser inte providern |
| `ordet(ordbok, nyckel, sprak)` | (0.49.0) Ett ord ur en ordbok på formen `{ nyckel: { sv, en } }`, på språket eller svenska. ⛔ En nyckel som saknas KASTAR: ett ord som saknas ska bli ett fel och inte en tom etikett. Samma uppslag ramverkets egna komponenter använder, för appens vyer så att de inte skriver ett eget |
| `OpsCountBadge` | `count`, `text` (substantivet i skärmläsartexten), `placement` (`icon` på en ikonknapp, `corner` i hörnet på en flik, `inline` i en rad), `max` (99). ETT räknemärke för inkorgen, klockan, flikarna och panelens rader, samma storlek och färg överallt (ops-framework #97). ⛔ Utseendet är inkorgens gamla märke ord för ord (CP 18:10): 16 px högt, `px-0.5`, 8 px fet siffra med `tabular-nums`, i knappens hörn `-top-0.5 -right-0.5`, ingen ring. Två siffror breddar pillen, texten växer inte. Kapas vid "99+" medan skärmläsartexten säger det riktiga talet. ⛔ Färgen är `badge` / `badge-contrast` i båda teman, vaktad i check-kontrast, aldrig `bg-accent` (kräm i mörkt tema). ⛔ `icon` och `corner` sitter i samma hörn |
| `STATUS_TONES`, `statusTone(status)` | Vilken `OpsPill`-ton ett ärendes läge får: `ny` info, `pagar` warning, `hanterad` success, `avskriven` neutral, `parkerad` neutral, okänt neutral. ⛔ EN källa, så "Ny" har samma färg i Aktivitet och i Inkorgen (bolag-ops #363). `parkerad` är tyst med flit: inte ny, inte pågår, inte klar, och inte ett larm |
| `OpsStatusDot` | `status` oppet \| pagar \| vantar \| klart \| akut, `label` (krävs). Färgprick för var ett ärende står, tänkt för en kortrubrik. ⛔ Ordet krävs och renderas alltid, som `sr-only` utom för `akut` som skriver ut det synligt: en färg går inte att läsa upp och är osynlig för var tjugonde man. Vyn måste visa ordet någonstans synligt, till exempel i utfällningen |
| `OpsMarkdown` | `text`, `chatt`, `dokument`, `bildAdress` (0.206.0, lifehub.app#696: `![alt](filnamn)` utanför chatten ritas som en bild med adressen appen ger ur filnamnet, och utan propen som raden "Bilden visas inte här än."; bara ett säkert filnamn blir en bild). (0.207.0) `onBildFel(namn) => boolean | Promise<boolean>`: en bild med en adress som inte laddas frågar vyn; sant ger "Hämtar bilden." tills `bildAdress` byts, falskt ger "Ladda om sidan för att se bilden.", och utan propen står "Bilden kunde inte visas.". Renderar rubriker, stycken, listor, kryssrutor, citat, kod, tabeller och länkar som riktiga element. ⛔ Ingen HTML passerar en sträng: `dangerouslySetInnerHTML` finns inte, och bara `http`/`https` blir länkar. Kapar aldrig texten, det är datalagrets beslut. `dokument` är läsning: `text-brod` i stället för kortets etikettstorlek. (0.213.0, cllp/lifehub.app#751) `omnamnanden`, bara med `chatt`: namnen ett meddelande nämner, utan snabel-a; varje fritt `@Namn` i ren text ritas som ett omnämnande (`data-omnamnande-i-text`). `Meddelanderader` ger den ur meddelandets `namner`. |
| `OpsPrompt` | `source` (från `createPromptSource`), `label` (krävs), `hint`, `placeholder`, `context`, `sendLabel`, `waitingLabel`, `suggestions` [sträng], `onAnswer`. En fråga in, ett svar ut, renderat som markdown. ⛔ Vet inte vilken leverantör som svarar: modell, nyckel och tak är appens. ⛔ Förra svaret ligger kvar tills ett nytt kommit, även efter ett fel |
| `OpsActivityButton` | `entries` (nyast först), `kindLabel`, `kindIcon`, `title`, `label`, `lasning` {sedd, lasta, rensatTill}, `onSeen`, `onRead`, `onClear`, `dagar`, `sida`, `storageKey`, `icon`, `empty`, `filter`, `filterLabel`, `open`, `onOpenChange`, `renderTrigger`, `now`. Klockikon med ett märke, listan bakom den, och detaljen numera PÅ PLATS i raden (#158, se `OpsActivityList`). ⛔ Att fälla ut en rad markerar den läst: en egen kryssruta bredvid varje rad är ett andra klick för något man just gjort, och listor med den knappen lär folk att bocka av utan att läsa. ⛔ Antalet står i knappens NAMN och inte bara som en prick. ⛔ TVÅ SÄTT ATT SKÖTA LÄSNINGEN: `lasning` + `onSeen`/`onRead` lägger den där APPEN vill, till exempel i databasen, så den följer med mellan telefon och dator; `storageKey` lägger den i EN webbläsare. Ramverket väljer inte, eftersom bara appen vet om den har en plats. ⛔ `dagar` är fönstret bakåt, `sida` hur många som ritas åt gången, `rensatTill` läsarens egen städning. Olästa rader slipper alla tre. ⛔ #158: `filter` RITAS BAKOM EN FILTERKNAPP i huvudet, inte längre ovanför listan; syns inte förrän man tryckt. `onClear` ("Rensa") flyttade till en trepunktsmeny bredvid filterknappen, av samma skäl. ⛔ `kindIcon(slag)` (#158) är ikonen i radens runda platta, `kindLabel`s syskon; saknas den för ett slag ritas ingen platta på just den raden. ⛔ `open`/`onOpenChange`/`renderTrigger` (#158) styr panelen UTIFRÅN, t.ex. från en rad i skalets meny (`OpsAppShell props.meny`): `renderTrigger={false}` döljer klockan och kräver då `open`+`onOpenChange` (kastar annars), utan styrning fungerar knappen som förut |
| `OpsActivityList` | `entries`, `kindLabel`, `kindMarke` (0.55.0: märket «från Ekonomi» för en moduls slag, härlett med `typmarke(typenForRad(slag, "aktivitet", ctx))`), `kindIcon`, `empty`, `lasning`, `onOpen`, `fler`, `onMore`, `now`. Listan utan knapp, för en app som vill ha aktiviteten på en egen sida. Delas i **Idag, Igår, Denna vecka, Äldre** (#158, samma ord som SessionStudio; hette tidigare "I går" och "Senaste veckan"): ett nattligt jobb skriver en rad om dagen, och efter en månad kräver frågan "kördes det i dag" att man läser tidsstämplar i en platt lista. ⛔ Raden är kort med flit: rubrik, detalj och när, plus en metarad (grupp som `OpsIdentity`, aktör, tid). Källan, det exakta klockslaget och hela feltexten står i `OpsActivityDetail`. ⛔ 0.87.0 (#321): utfällningen ritar inte rubrik och detalj igen, de syns redan på raden. ⛔ #158: OLÄST ÄR EN PUNKT, INTE PILLEN "Ny", med ordet kvar för skärmläsaren (`sr-only` "Oläst."). ⛔ #158: EN CHEVRON FÄLLER UT `OpsActivityDetail` UNDER RADEN i stället för att byta vy: en notis leder ofta ingenstans (inget GitHub-ärende, ingen händelse), och en pil som lovar en sida man kan GÅ TILL är fel löfte då. ⛔ Antalet står på "Hämta fler": ensamt säger det inte om det är tre rader eller trehundra kvar |
| `OpsActivityListActions` | `filter`, `filterLabel`, `onClear`, `clearLabel`. Filter- och mer-knapparna ur `OpsActivityButton`s huvud, exporterade separat (#166): en app som öppnar `OpsActivityList` direkt som en `undervy`-rad i skalets meny (i stället för `OpsActivityButton`, som lägger en egen, lös popover) sätter samma knappar själv, som radens `undervyAction`, se `OpsAppShell props.meny` och exemplet nedan |
| `OpsPanel` | `trigger`, `label`, `title`, `action`, `children` (en funktion som får `nav`), `open`, `onOpenChange`, `align`, `backLabel`. En panel med vyer i en STACK: rot, undervy, detalj. `nav.push({ key, title, action, content })` byter innehåll PÅ PLATS, `nav.pop()` går tillbaka. ⛔ Samma yta som hamburgermenyn och samma Radix-primitiv, eftersom panelen ska VARA menyn och inte likna den. ⛔ En panel och inte en modal: en modal mörklägger sidan, flyttar fokus och döljer bakgrunden för skärmläsare, och att göra det för att visa att ett jobb kört i natt är att avbryta någon för något som inte kräver ett svar. ⛔ Stacken nollställs vid stängning: öppnar man igen vill man se roten, inte den detalj man råkade läsa sist. ⛔ Ingen tillbakapil på roten, eftersom en pil som inte går någonstans är ett löfte som bryts vid första trycket. ⛔ PÅ TELEFON (under md) ligger en lätt dämpning (`bg-scrim`, `--z-scrim`) mellan sidan och panelen, under kromet (bolag-ops #363: sidans kort syntes bredvid och under panelens nederkant och såg ut att höra till den). Det är INTE en modal: ingen fokusfälla, sidan göms inte för skärmläsare, och ett tryck på dämpningen stänger bara panelen. Panelen har egen staplingskontext (`isolate`), ogenomskinlig `bg-raised` och `shadow-lg`. ⛔ #158: ROTEN RITAR INGEN EGEN RUBRIK PÅ SMAL SKÄRM (sheet). Sheetens `Dialog.Title` visar redan `label`, och en `OpsPanelHeader` med SAMMA `title` bredvid den var precis den dubblerade rubriken CP skärmdumpade i `OpsActivityButton`. `action` flyttar då till sheetens egen rad bredvid stängknappen. Bred skärm (rullgardin) är oförändrad, den har ingen annan synlig rubrik. ⛔ #158: PANELEN KUNDE STÄNGA SIG SJÄLV OMEDELBART när den öppnades utifrån (t.ex. en menyrad) medan en ANNAN Radix-yta just stängde och tog fokus med sig: `DismissableLayer` läste fokus som hamnat på `<body>` som "fokus utanför" och stängde panelen 10-15 ms efter att den öppnats. Mätt i en riktig webbläsare (Playwright), aldrig synligt i jsdom. `onOpenAutoFocus` och `onFocusOutside` avstyrs därför på rullgardinens `Popover.Content`; ett riktigt klick utanför (`onPointerDownOutside`) stänger fortfarande som förut |
| `OpsPanelRow` | `icon`, `label`, `badge`, `badgeText`, `chevron`, `onClick`, `href`, `active`. Menyraden. ⛔ Chevron BARA när raden leder vidare: en pil på en rad som bara växlar något lovar en vy som inte finns. ⛔ Hela raden är målet, inte chevronen: ett 16 px mål i högerkanten är det säkraste sättet att göra en lista som inte går att använda med tummen. ⛔ `badgeText` krävs för att antalet ska betyda något uppläst: en trea utan ord är en trea. ⛔ `href` (#157, #158) ritar en extern-länk-ikon i stället för en chevron och öppnar i ny flik: en `href` lämnar panelen, en chevron öppnar nästa vy i SAMMA panel, och kombineras aldrig (kastar annars). ⛔ TEXTEN ÄR `text-xs` (#164): mätt mot SessionStudios `AppHeader.jsx`, både "Meny"-dropdownens rader och notis-/aktivitetspanelens rader är 12px, aldrig `text-base` (16px), som stod här och var en tredjedel för stor. Aktiv rad byter FÄRG, inte vikt: `font-semibold` fanns inte i förlagans aktiva rad |
| `OpsPanelHeader` | `title`, `onBack`, `backLabel`, `action`. Huvudet i en undervy. ⛔ Utan `onBack` ritas ingen pil, alltså roten. ⛔ En pil och inte ett kryss: krysset stänger allt, pilen går ett steg |
| `OpsActivityDetail` | `handelse`, `slagord`, `now`. En rad i sin helhet, utan kapning. ⛔ Feltexten står hel i en kodruta: den kommer ordagrant från ett API och den som ska söka på den behöver den oförvanskad. ⛔ "Utfall" står bara när det gick bra, eftersom ett misslyckande redan sagts med ord överst och i rutan. ⛔ #158: `handelse.lank` ({href, etikett}) ritar en länk-knapp, annars ingen: "notisen leder ofta ingenstans" (CP), och en rad utan länk säger det genom att inte lova en knapp |
| `OpsTag` | `label` (bestämmer också tonen), `tone` 1-6 (låser tonen), `onRemove`, `removeLabel` |
| `OpsIdentity` | `name`, `seed` (krävs, stabilt id), `imageUrl`, `size` xs \| sm \| md \| lg \| avatar (28 px, alltid rund, 0.30.0), `rund`, `agent`, `utseende` (med `agent` ritas `OpsAgentMarke` i samma yttermått, med `imageUrl` eller `icon` i rutan) |
| `OpsAgentMarke` | (cllp/lifehub.app#1633) `name` (krävs), `utseende` `{ ikon, farg }`, `imageUrl`, `icon`, `size` xs (20) \| sm (24) \| avatar (28) \| medlem (32) \| rail (34) \| md (36, förval) \| lg (48) \| xl (56) \| visning (96), samma tal i `AGENTMARKE_STORLEKAR`. **En agents märke: fyrkant med rundade hörn, ikon eller bild och en antenn uppe till höger.** Antennen går inte att stänga av och följer av att raden är en agent (`typ: "agent"`), inte av att ett utseende är valt. I rutan står, i ordning, egen bild (`imageUrl`, medlemsradens `bild`), vald ikon, appens `icon`, annars agentikonen; en bild som inte går att hämta ger nästa steg. Samma yttermått som människans runda avatar: antennen sticker upp 29 procent av sidan utan att flytta raden, så föräldern får inte klippa (`overflow: hidden`, eller en rullande yta utan luft ovanför). Nycklarna är `AGENT_IKONER` (24, lucide-namnen) och `AGENT_FARGER` (8: gron, bla, rosa, orange, sand, turkos, lila, gra). Saknat eller okänt värde ger agentikonen och `AGENT_FORVALSFARG` (grå), aldrig ett fel (`agentutseende`). De 24 ikonerna laddas lat (`laddaAgentikoner()` hämtar dem i förväg), förvalet ritas i samma ruta under tiden. Ramverkets ytor (medlemslistor, chatten, @-listan, mottagarvalet, chattinfo, omröstningens ansikten, svar, deltagande, kommentarer) ritar det för `typ: "agent"` ur medlemsradens `utseende` och `bild`. `OpsKommentarer` och `OpsOmrostning` får veta det med `agentFor(uid)`. En yta som inte får veta att raden är en agent ritar den som en person. `npm run check:agentmarke` mäter storlekar och klippning i Chromium. `npm run check:agentmarke` mäter storlekar och klippning i Chromium (cllp/lifehub.app#1739) `pausad` tonar ned hela märket, egen bild och antenn med, och alternativtexten blir "Namn, pausad". `OpsIdentity` för den vidare med `agent`. |
| `OpsAgentUtseendeValjare` | (cllp/lifehub.app#1633) `namn`, `value` `{ ikon, farg }`, `onChange(utseende)`, `imageUrl` (agentens egen bild i förhandsvisningen), `sprak`, `etiketter` `{ forklaring, ikon, farg }`, orden i `ORD_OPSAGENTUTSEENDEVALJARE`. Förhandsvisning, 24 ikoner i ett rutnät med sex kolumner och en färgrad, som två radiogrupper (pilar byter, Tab går vidare). Styrd och utan sparning |
| `ritasRadenSomAgent` | (cllp/lifehub.app#1633) `ritasRadenSomAgent(rad)` är sant för `typ: "agent"` och för `ritasSomAgent: true`. **Ett inloggningskonto som är en AI** är `typ: "person"` i datan och i all logik, och appen lägger `ritasSomAgent: true` (med `utseende` och `bild`) på raden efter läsningen: då ritas antennen och pillret AI i medlemslistorna (`OpsMedlemsrad` har propen `ritasSomAgent`), gruppanelen, mottagarvalet, chatten, svar och deltagande. Fältet styr aldrig vem som väcks eller tillfrågas, roller, Ta bort eller privata samtal, och sparas aldrig: `byggMedlemskap` avvisar det |
| `OpsProvenance` | `kind` human \| agent \| auto, `label`. ⛔ 0.43.0 (#224): en agent bär en robot (`AgentIkon`), och ordet (Människa, Agent, Automatik) läses upp för skärmläsaren även när `label` ersätter det synliga ordet. Före 0.43.0 skiljde sig "Skapad av ops-agent" från en människas rad bara i färgen |
| `OpsRollmarke` | `kind` human \| agent \| auto, `label` (krävs, appens ord: "Du", "Förfaller", "Agent"). Rollmärket på en händelse, med SAMMA mått som brådskans "Försenat" (12/600, `px-2 py-0.5`, ur en delad konstant). ⛔ 0.32.1, CP 2026-09-30: bolag-ops hade tre handskrivna kopior som glidit isär (`py-1` mot `py-0.5`). Inte `OpsPill`: en roll är ingen severitet. |
| `OpsFact` | `kind` uppmatt \| uppskattat \| okant \| scenario, `label`, `value` |

#### Navigering och meddelanden

| Komponent | Props |
|---|---|
| `OpsAppShell` | `brand` (sträng eller `OpsBrand`), `nav` [{href, label, icon?, badge?, children?}] (den GAMLA modellen), `fasta` { hem?: {href}, idag: {href}, kalender: {href}, hub: {href} } (`hem` är en fjärde flik, först, cllp/lifehub.app#1743) och `moduler` [samma form som `nav`] (den NYA, 0.30.0, #173: se [Navigationen](#navigationen)), `sprak`, `closeLabel`. ⛔ `nav` och `fasta` får inte ges ihop och `moduler` kräver `fasta` (skalet kastar). Med `fasta` är toppraden Idag, Kalender, Hub, med Hem först när `fasta.hem` ges (Hub med chevron-dropdown över modulerna) och bottenraden Idag, Kalender, ETT STORT PLUS, Hub, Meny; `primaryAction` får då inte ges (plusset är skalets). ⛔ EN POST MED `children` ÄR EN RIKTIG MENY I TOPPRADEN sedan 2026-09-22, inte en länk med en pil. CP: "Ekonomi är ingen dropdown. Sublänkar saknas." Raden ritade en chevron så fort posten hade barn, men posten var en naken `<a href>`: ett tryck gick till föräldersidan och menyn fanns inte. Barnen ritades bara i MOBILENS Mer-ark, så på en dator gick de bara att nå genom att först besöka föräldersidan. Det är samma regel som kalenderkortets chevron fick, tillämpad på navet: en pil som öppnar ingenting är värre än ingen pil, för den lär den som ser den att pilar i appen inte betyder något. ⛔ ETIKETTEN ÄR LÄNKEN OCH CHEVRONEN ÄR KNAPPEN, alltså två kontroller som gör var sin sak. Första versionen lade föräldern som första RAD i menyn så att sidan skulle gå att nå, och CP såg genast varför det var fel: "Men varför står Ekonomi två gånger?" Knappen sa Ekonomi och menyns första rad sa Ekonomi, tjugo pixlar isär. ⛔ Att posten inte får vara EN länk som också öppnar står kvar och är ett annat skäl: då är trycket tvetydigt, navigerade jag eller öppnade jag. Här ger platsen svaret. ⛔ `submenuLabel` namnger chevronen ("Visa sidorna under Ekonomi"), för en pil utan ord är en knapp som inte går att höra. ⛔ Raden finns bara från 768 px; chevronens träffyta är ändå 44 px, för en surfplatta är en tumme, `activeHref`, `onNavigate`, `actions`, `anvandare`, `primaryAction` {label, onClick, icon?}, `menuExtras`, `meny`, `menuLabel`, `navLabel`, `maxTopNav`, `maxTopNavSmal`, `children`. ⛔ `primaryAction` blir den runda knappen i bottenraden på telefon. På bred skärm finns ingen bottenrad, så appen sätter samma åtgärd i `actions` själv: skalet gissar inte var en knapp hör hemma i en topprad det inte äger. ⛔ `menuExtras` (tema/helskärm m.m.) landar i Mer-menyn, inte i åtgärdsklustret. ⛔ **`meny`** (#164, ANDRA GRANSKNINGEN: EN hamburgare, inte två) `{ sektioner?, onLoggaUt, appVersion?, rubrik?, loggaUtEtikett? }`: appens EGEN meny, ritad i SKALETS EGEN hamburgare (samma knapp som navigeringens överflöd, inte en andra bredvid avataren i `anvandare`-facket). Med `meny` ritas hamburgaren ALLTID, inte bara vid överflöd. Ordningen i panelen: `meny.sektioner` (appens rader, `MenyRad[][]`: `key`, `etikett`, `ikon`, `onClick`, `href`, `chevron`, `badge`, `badgeText`, ritade med `OpsPanelRow`), sedan navigeringens överflödsrader i en egen sektion, sedan `menuExtras`, sedan Logga ut, sist TVÅ dämpade versionsrader (appens `appVersion` och ramverkets, var sin rad, aldrig hopslagna med en punkt). Botten-Meny-arket (`OpsBottomNav`) ritar samma `meny`-innehåll i samma ordning. Utan `meny`: skalet fungerar som förut, bara överflöd och `menuExtras`. ⛔ **`skapa`** (#168, plusset som i SessionStudio) `SkapaKonfiguration { handelse?, arende?, registreringar?, lage?, kataloger?, ikonRitare?, sprak?, onKlar? }`, plus `skapaLabel`, `nyHandelseEtikett`, `nyttArendeEtikett`, `skapaTypEtikett`: en plusknapp mellan `actions` och `anvandare` som öppnar en POPOVER med en platt lista, aldrig en yta i sidan. `handelse`/`arende` är RAMVERKETS egna rader (Idag/kalendern och Inkorgen är ramverkets vyer, inte moduler) och ritas FÖRST; modulernas `registreringar` (samma kontrakt som `OpsSkapa`, #150/#153) ritas därefter, med en avdelare mellan de två grupperna. Ett tryck på en rad öppnar en PANEL i innehållskolumnen (0.31.0: se [Skapa är en panel](#skapa-är-en-panel-0310)), aldrig en modal och aldrig en andra vy inuti popovern. Utan `skapa`, eller utan något den kan visa, ritas inget plus alls. ⛔ **(0.103.0) `talk.onFortsatt(underlag)` och `talk.fortsattEtikett`**: TALK-fältets ikon Meddelande lämnar samtalet till appen (skalet vet inte vilken chatt man står i), och `fortsattEtikett` ("Fortsätt i chatten") är ikonens namn när appen säger att man står i en chatt. Utan `onFortsatt` ritas ingen Meddelande, och en `fortsattEtikett` utan `onFortsatt` kastar vid uppstart. Händelse öppnar skalets "Ny händelse" och Ärende skalets "Nytt ärende" med samtalet ifyllt: formuläret får `forifyllt` `{ rubrik, beskrivning }` (`TalkForifyllt`), annars `null`. Regeln (`talkForifyllt`): rubriken är första meningen utan avslutande punkt och med stor första bokstav, högst `TALK_RUBRIK_MAX` (80) tecken, och beskrivningen är resten; är första meningen längre kapas rubriken vid ett mellanslag med "…" och beskrivningen blir hela texten. Ikonerna ritas bara när `skapa.handelse` är ett formulär (`HandelseSkapare`) respektive `skapa.arende` är en funktion: en färdig nod kan inte fyllas i. Varje öppning ur fältet är ett nytt formulär (`key`), så ett formulär som redan stod öppet får de nya värdena. ⛔ Samtalet står inte i adressen: `?skapa=handelse` och `?skapa=arende` skrivs som vanligt, men en omladdning öppnar formuläret tomt, eftersom det som sades annars hamnat i webbläsarens historik |

`OpsAppShell` har opt-in `flytandeNavigering` (förval `false`). Läget kräver `fasta`, `meny`, `profilInnehall`, `profilNamn` och `onProfil`. Skicka inte samtidigt `anvandare`. Sist i toppens högra kapsel står Meny-ikonen (tre streck) på både mobil och dator, och den separata Meny-knappen i botten finns inte. Överst i menyn står profilraden: `profilInnehall` (ett icke-interaktivt profilmärke) och `profilNamn`, och ett tryck stänger menyn och kör `onProfil` (cllp/lifehub.app#1343). Appen har därför ingen egen rad "Min profil" i `meny.sektioner`. Från 768 px står plusset alltid i toppkapseln, och den flytande Skapa-knappen finns bara på telefonen. Toppens högra kapsel och bottenkapseln använder samma befintliga åtgärder och navigationsposter. Övriga konsumenter behåller standardläget.

| `OpsBottomNav` | `nav` [{href, label, icon?, badge?, skapa?, children?}], `moreNav`, `activeHref`, `onNavigate`, `primaryAction` {label, onClick, icon?, talk?, langtryck?}, `menuExtras`, `menuLabel`, `navLabel`, `sheetLabel`, `closeLabel`, `badgeText`. Fast bottenrad under `md`, högst fem platser, Meny sist öppnar en sheet. ⛔ Med `primaryAction` ritas en rund knapp MITT i raden och en flik flyttas till menyn: mätt ryms inte fyra flikar plus Meny plus en knapp på 56 px i 390 px. Knappen är en åtgärd och hamnar aldrig i menyn. (0.103.0) `primaryAction.langtryck` är vad ett långtryck på knappen öppnar, och `skapa` på en post är ett långtryck på dess ikon, se [Långtryck på ikonerna](#långtryck-på-ikonerna-och-mikrofonen-01030). `primaryAction.talk = { lage, knapp }` ur `useTalk` ger det gamla beteendet (långtryck spelar in) för den som bygger en egen rad. Renderas av `OpsAppShell` men kan användas fristående ⛔ (0.152.0, #461) **Raden och mikrofonknappen göms medan ett textfält har fokus och tangentbordet är uppe** (`visualViewport` har krympt minst 150 px), och platsen de reserverar försvinner med dem, se "Bottenraden göms medan tangentbordet är uppe (0.152.0)". ⛔ (0.218.0) I den inbyggda appen med `@capacitor/keyboard` (`resize: native`) krymper hela webbvyn och mätningen ser inget; där gäller pluginens händelser på `window` (`keyboardWillShow` och `keyboardDidShow` med `keyboardHeight`, `keyboardWillHide`, `keyboardDidHide`) när de kommer, och mätningen annars. Ingen `@capacitor` i ramverket. |
| `OpsTalk`, `useTalk` | (0.57.0, cllp/lifehub.app#2) TALK: att prata in i stället för att skriva. I skalet: `OpsAppShell talk={{ onTalk, onInstallningar?, marke? }}`. ⛔ (0.103.0) Bottenradens mittknapp är en mikrofon, och ett vanligt tryck spelar in (CP 2026-10-14: "TALK med Microfon-ikon direkt"); ett långtryck öppnar skapa-listan, se [Långtryck på ikonerna](#långtryck-på-ikonerna-och-mikrofonen-01030). Före 0.103.0 spelade ett långtryck (`LANGTRYCK_MS`, 450 ms) på bottenradens plus in, och knappen visade bara `TALK_ORD` medan fingret låg kvar; det beteendet finns kvar för den som ger `OpsBottomNav` `primaryAction.talk.knapp` själv. Ett fält kommer fram över appen, så att man släpper och pratar vidare. Medan det spelas in är Klar (stopp-ruta och ordet) den primära knappen som sparar, tiden löper, vågen rör sig, och Avbryt är ett sekundärt kryss. En inspelning på minst `AVBRYT_FRAGA_SEKUNDER` (3 s) frågar innan den kastas. Fältet fälls inte ned: då försvann Klar. Kugghjulet ritas bara med `onInstallningar`. Efter Klar står det Sparar (procent när appen anropar `rapportera`, annars en snurra), sedan Sparat i `SPARAT_MS`, sedan stängs fältet. Ett fel får Försök igen på samma ljud. Ett andra tryck under sparningen gör inget. `OpsInspelning` är raden i TALK-fältet. Bibliotekets lista har ingen egen inspelare: Spela in ljud i Ny-menyn öppnar samma fält via `useOppnaInspelning(modulId)`, låst till modulens mål och utan val (0.99.0). `talk.mal` är appens mål, till exempel Händelse och Meddelande. Modulernas plats `inspelning.mal` läggs till via `malForInspelning` när modulen är påslagen i gruppen, och ramverket nämner inte modulens namn. ⛔ (0.99.0) Mikrofonen (huvudets knapp, bottenradens mikrofon, raden TALK, prata in) erbjuder BARA appens mål, aldrig modulens (CP 2026-10-13: "bara text för att få en bra användarupplevelse"), och valet ritas bara när det finns fler än ett mål: med ett ensamt appmål finns ingen rad "Skickas till" alls. Modulens mål nås bara genom modulens egen rad (Spela in ljud i Ny-menyn), som öppnar fältet låst till målet. Klar anropar det valdas `spara`, eller `onTalk` med `mal: { id }` när målet är appens. Huvudets plus får raden "TALK, prata in" först där ingen mikrofon står bredvid (den gamla modellen på telefon), och den går rakt till fältet. (#276) På dator står dessutom en mikrofonknapp i huvudet direkt till höger om plusset, bara med `talk` och bara från `md`: den gör exakt det raden gör (`talkStyr.direkt()`), är tänd medan den lyssnar och heter då "TALK, lyssnar" (`talkKnappNamn`). Mobilen har ingen sådan knapp; där är vägen bottenradens mikrofon. ⛔ Ljudet lämnas till appen i `onTalk(blob, { mimeType, sekunder, rapportera, text? })`; vad det blir (text, en post) vet bara appen. (0.96.0) `talk.igenkanning: true` slår på webbläsarens taligenkänning: texten syns i fältet medan man pratar och följer med som `text` när den är hel. ⛔ (0.103.0) Preliminär text när personen stoppar och webbläsaren säger slut räknas som hel: Safari på iOS gör sällan ett resultat slutligt, och då kastades allt (hypotes, inte mätt på en iPhone). Ett fel, ett avbrott eller en väntetid som tar slut ger fortfarande tom text. ⛔ Av som förval, eftersom Chrome skickar talet till Google och Safari till Apple. Chattens skrivfält använder den bara när appen ger den `igenkanning` på `OpsMeddelanden` (0.98.0, se Meddelanden). (0.97.0, lifehub.app#219) `onTalk` får lösa till `{ kvitto, angra? }`: fältet visar då kvittot med Ångra (bara med `angra`) och Stäng och döljs inte av sig självt. Ångra snurrar medan den pågår och bär då `aria-disabled` (inte `disabled`, så att fokus stannar), lyckas den står "Ångrat" och fältet stängs, faller den står felet med `role="alert"` och Stäng kvar. Faller en Ångra efter att kvittot försvunnit rapporteras felet ändå (`rapporteraFel`), men ritas inte. (0.99.0) Med ett kvitto står också Svara (mikrofonen och ordet, `talk.svaraText`, förval "Svara" / "Reply"): den startar en ny omgång i samma fält till samma mål, rensar kvittot och förra omgångens text, och är den primära knappen med Stäng och Ångra som sekundära. Den spärras (`aria-disabled`) medan Ångra pågår. Fokus flyttas till Svara när kvittot kommer (förut Stäng), aldrig till Ångra. Kvittot, "Ångrat", "Sparat" och statusraden läses upp ur EN statusregion (`role="status"`, `aria-live="polite"`) som finns i fältet från första läget, dold medan den är tom, och byter text. ⛔ `onTalk` måste lösas eller avvisas inom rimlig tid: läget skickar har ingen väg ut, och ramverket lägger ingen tidsgräns eftersom bara appen vet hur länge dess arbete får ta. En app som väntar på något som kan hänga sätter sin egen gräns och avvisar med ett fel, så får personen Försök igen. Allt annat `onTalk` löser till är Sparat som förut (`talkKvitto` i `lib/talk.js`). `talk.skickarText` är statusraden medan appen arbetar, förval `TALK_SKICKAR_TEXT` ("Sparar…"), och gäller bara appens mål. `useTalk` lämnar `medText`, `skickarText`, `kvitto` och `angra`, och `OpsTalk` tar dem (`onAngra`). Fältets form: texten i `text-brod` med tre raders minsta höjd och platstexten `TALK_PLATSTEXT` när igenkänningen är på, en lugn övre rad, målvalet som en segmenterad rad under "Skickas till", och X till vänster med den primära knappen som fyller resten. `rapportera(andel)` tar 0 till 1, samma kvot som `bytesTransferred / totalBytes` i `uploadBytesResumable`. Utan anrop visas en snurra. ⛔ Ett fel (mikrofon nekad, `onTalk` kastar) står i fältet med orden (`talkFeltext`), aldrig ett tyst försvinnande. ⛔ (0.75.1) En nekad mikrofon prövas först mot sidans Permissions-Policy (`mikrofonenTillatenAvSidan`): spärrar sidan eller ramen mikrofonen säger fältet `MIKROFON_SPARRAD_AV_SIDAN`, inte att personen ska ändra webbläsarens inställningar. ⛔ Mikrofonen släpps alltid, också när krysset trycks medan den öppnas. (0.99.0) ⛔ Taligenkänningen stänger sin förra igenkännare innan en ny startas, och en igenkänning som inte går att starta eller som faller med ett riktigt fel säger det i fältet (`useTalk().textFel`, `TALK_TEXTFEL`, `role="alert"`) i stället för att tiga: Safari tillåter bara en aktiv igenkänning, och en som `stoppa()` gett upp på blockerade nästa omgång tyst. Flödet är den rena funktionen `talkNasta`, och `webblasarensInspelare` väljer format med `valjFormat` ur `LJUDFORMAT` (0.92.0: `audio/mp4` först, sedan webm; Safari spelar bara in mp4). `kanBeOmMikrofon` avgör om knappen "Tillåt mikrofon" ska ritas. Längsta inspelning `MAX_SEKUNDER`, sedan skickas det som finns. `useTalk` och `OpsTalk` är publika för den som bygger egen rad: `primaryAction.talk = { lage, knapp }` ur kroken. `TALK_PRICKAR` är prickarnas antal. ⛔ **(0.105.0) Valen efter talet.** CP 2026-10-14: "Sen så finns de tre knapparna där direkt. Meddelande, ärende, kalender. Och sen så adderar vi en agentknapp." och "Kör chatten". Med `talk.onAgent(text)` lämnar Klar inte det sagda till `onTalk`: fältet visar texten och valen Meddelande, Händelse, Ärende och Agent med ord (läget `hort`). Agent lämnar texten till `onAgent` och stänger fältet när löftet löser sig, eftersom appen tar över (lifehub.app öppnar chatten med agenten); ett avvisat löfte tar fältet tillbaka till valen med det sagda och felet, så att man kan välja Meddelande eller Ärende i stället, och ett nytt tryck på Agent försöker igen. Händelse och Ärende öppnar skalets formulär ifyllda (`talkForifyllt`), Meddelande lämnar `{ text }` till `talk.onMeddelande`. Ett val ritas bara med sin mottagare. Hördes inget går ljudet till `onTalk` som förut. ⛔ BRYTANDE: Svara (`svaraText`), samtalets historik (`useTalk().historik`), samtalsytan, rubrikradens ikoner och "Fortsätt i chatten" (`onFortsatt`, `fortsattEtikett`) är borta, och skalet kastar på de tre nycklarna. Dialogen med agenten står i chatten, där agentens förslag är knappar (`OpsForslag`). ⛔ **(0.107.0, cllp/lifehub.app#253) Förra omgången är släppt innan nästa öppnar mikrofonen.** En ny omgång väntar på att förra omgångens igenkännare sagt `end` efter `abort()` (högst `IGENKANNING_SLAPP_MS`, 1 s) och på att förra omgångens `AudioContext` stängts (högst `LJUDKONTEXT_VANTA_MS`, 1 s); finns inget kvar öppnas mikrofonen i samma tryck som förut. `stoppa` hänger inte på en inspelare som redan stannat av sig själv (högst `STOPP_VANTA_MS`, 2 s), en start som faller efter att mikrofonen öppnats stänger den, och en mikrofon som öppnas efter `kasta()` spelar inte in. Blir en inspelning ändå tom går diagnosen (omgångens nummer, om förra igenkännaren hann sluta och på hur många ms, spårens `readyState`, `muted` och `enabled` vid start och stopp, ljudkontextens läge) till appens mottagare, se [Felrapportering](#felrapportering). Hypotesen bakom väntan, att WebKit på iOS håller ljudpasset, är inte mätt på en iPhone. ⛔ **(0.114.0, cllp/ops-framework#402) Valen står alltid efter talet, och Anteckning är ett val.** CP 2026-10-17, iPhone: han pratade in och hamnade direkt i chatten utan att få välja. Utan text från taligenkänningen gick ljudet förut till `onTalk`, och appen skickade det vidare till agenten, alltså valde appen åt personen. Nu: med `talk.onAgent` går fältet till valen också när ingen text hördes (igenkänningen av, nekad, eller en webbläsare som inte har den, till exempel Safari på iOS), och ljudet lämnas inte till `onTalk` eller något annat val av sig självt. `talk.tillText(blob, { mimeType, sekunder }) => Promise<string>` skriver ut ljudet: fältet säger "Skriver ut…" och fyller i texten när den svarar, valen går att trycka under tiden, och ett val som tryckts före texten väntar på den och lämnar den en gång. Faller utskriften (eller ger den en tom text) står felet i fältet med valen kvar, och ett tryck på ett val skriver ut igen. Utan `tillText` säger fältet att ingen text kom fram, och inget lämnas. Utan `onAgent` är beteendet som förut: ljudet går till `onTalk`. `talk.onAnteckning(text) => void | Promise<void>` ger ett femte val, Anteckning (ikon `StickyNote`, före Agent, ritas bara med propen): fältet säger "Sparar…" medan löftet arbetar och stängs när det löser sig, och faller det står felet i fältet och valen kvar, som för Agent. `useTalk` tar `onAnteckning` och `tillText` och lämnar `anteckning`, `medAnteckning`, `textVantar`, `utskriftFel` och `skrivUt`. ⛔ **Orsaken mäts.** Ljud utan text går till `rapporteraFel` med steget `ingen-text` och fälten `igenkanning` (fanns en), `utanIgenkanning` (`avstangd`, `webkit` eller `saknas` när ingen fanns), `igenkanningStartade`, `igenkanningStartHandelse`, `igenkanningFelkod` (den senaste felkoden, också `no-speech` och `aborted`, eller namnet på ett kast vid start), `omgang`, `standalone` (`display-mode: standalone` eller `navigator.standalone`), `userAgent`, `sekunder`, `bytes`, `medVal` och `medUtskrift`. Ingen text från personen. En egen `Igenkanning` kan ge `diagnos()` (`{ startade, startHandelse, felkod }`) för samma fält. ⛔ Safari på iOS har ingen igenkänning här (`arWebKit`), så på en iPhone är `igenkanning` `false` med `utanIgenkanning: "webkit"`, och det är `tillText` som ger texten. ⛔ **(0.114.0) WebKit: TALK med valen kör BARA igenkänningen.** Sedan 0.110.0 (#253) hade WebKit ingen igenkänning, eftersom den och inspelaren slogs om mikrofonen, och en iPhone fick därför aldrig levande text eller de snabba valen. Med `talk.onAgent`, `igenkanning: true` och inget låst inspelningsmål startar en omgång på WebKit nu bara igenkänningen och ingen inspelare (delvis tillbaka från #253:s val: mikrofonen delas inte längre, eftersom bara en av dem körs). Faller igenkänningen (`not-allowed`, `service-not-allowed`, `aborted`, `audio-capture`, omstartsslinga) eller blir texten tom säger fältet det och visar **Spela in i stället**, som kör inspelningen utan igenkänning och sedan `tillText`. Felet rapporteras med `ingen-text` och felkoden. Ett låst mål (Spela in ljud i Biblioteket) och appar utan `onAgent` behåller bara inspelning, och Chrome kör båda samtidigt som förut. `webblasarensIgenkanning({ tillatWebKit: true })`, `useTalk().direkt({ laast })`, `kanSpelaIStallet` och `spelaIStallet` är de nya delarna. **(0.115.0, cllp/lifehub.app#345 och #347) Finputs efter 0.114.0.** På WebKit, där bara igenkänningen kör, drivs nivåprickarna av igenkänningens egna händelser (`onsoundstart`, `onspeechstart`, text som kommer, `onspeechend`) och inte av en inspelare: ingen egen mikrofonström. `prefers-reduced-motion` gör att prickarna står stilla och blir ljusare i stället för att ändra höjd, också när inspelaren matar dem. Textytan rullar till slutet när ny text kommer, utom när personen rullat upp. `talk.onAnteckning` får lösa till `{ href?, etikett? }`: fältet visar då kvittot "Anteckningen är sparad" (läget `sparat`, Stäng) med en länk dit, via skalets `onNavigate`, i stället för att stängas; löser det till `undefined` visas kvittot utan länk. En ikonknapp Kopiera under texten i läget hört skriver texten till urklipp ("Kopierat") utan att stänga fältet, och ett fel visas i fältet. ⛔ **(0.155.0, cllp/lifehub.app#253) Andra omgången på en iPhone.** CP mätte 2026-10-29 att den första inspelningen efter agentens svar gav "Mikrofonen gav inget ljud" och att nästa tryck fungerade. Mätt i koden: den omgången var en INSPELNING i chattens skrivfält (en annan `useTalk`-instans än skalets TALK, som kör bara igenkänningen på WebKit). På WebKit skapar `webblasarensInspelare` därför ingen `AudioContext` (hypotes: den första på en iOS-sida byter ljudpass medan inspelningen rullar), och prickarna står still i en inspelningsomgång där. Felrapporterna `tomt-ljud` och `ingen-text` bär händelseförloppet per omgång (`loggInsp`, `loggIgk`: händelsenamn, felkoder och millisekunder, aldrig text eller ljud) och förra omgången på sidan (`forra` som `mekanism:utfall:ms`, `forraLogg`), se `lib/talklogg.js`. Appens felmottagare måste ta emot de fyra nycklarna. Inte bevisat på en telefon, se CHANGELOG 0.155.0. ⛔ **(0.218.0) `kanLyssna` på en egen igenkänning.** På iOS visade varje röstinspelning "Texten kan inte visas just nu…": appens inbyggda igenkänning kan inte lyssna medan inspelaren har mikrofonen, men en omgång som spelar in (ett låst mål, Spela in i stället) fick den ändå. En `Igenkanning` kan ge `kanLyssna({ baraIgenkanning }) => boolean`; `false` gör omgången till en ren inspelning utan textyta (`medText` falskt, ingen platstext, ingen felrad, `starta` anropas inte). Den frågas med `baraIgenkanning: true` när omgången bara kör igenkänningen och avgör då också om den vägen väljs. Ett kast räknas som `false` och rapporteras (`steg: "kanLyssna"`). Utan `kanLyssna` som förut. ⛔ (0.226.0, cllp/ops-framework#592) `talk.samtalet` (`useTalk({ samtalet })`, `{ namn, direkt, etikett?, onText }`) är samtalet som står öppet eller som personen nyss lämnade, och gäller bara med `onAgent`. Med `direkt: true` står raden `etikett` (förval "Till {namn}") och knappen Något annat medan man pratar, och Klar lämnar texten till `onText` utan meny (samma väg som valet: väntar på utskriften, skriver ut igen). Avvisar `onText` står menyn med felet och texten. Något annat ger menyn för den omgången. Med `direkt: false`, och i menyn efter Något annat, står "Fortsätt med {namn}" först, primärt och med fokus. Fältet får det som `samtalet` ur `useTalk().samtalet`. ⛔ **TALK till fältet där markören står (0.230.0, cllp/ops-framework#602).** Står markören i ett textfält (`OpsInput` av typen text, `OpsTextarea`, chattens skrivfält) när man trycker på TALK, och appen gett `onAgent` (där valen finns), går talet dit utan meny: raden säger "Till fältet {namn}" (ordet `tillFaltet`), Något annat ger menyn, och Klar skriver in texten där markören stod genom fältets `onChange`. Ingenting skickas av sig självt. Fältet fångas vid trycket (`pointerdown`, före fokusbytet), går före `samtalet`, och ett fält som försvunnit, blivit skrivskyddat eller inte rymmer texten ger ett fel med svensk text och menyn kvar med texten. Fältets mikrofon och chattens mikrofon är borta, se `OpsTextarea`. ⛔ **(0.244.0, cllp/lifehub.app#896) TALK börjar tidigare.** En egen `Igenkanning` kan ge `forbered()`, som anropas när fältet monteras, när en omgång kan starta (`ner`, `direkt`) och efter varje omgång, så att den hämtar det som tar tid (Soniox: SDK:n och en nyckel) innan personen pratar. Ett kast rapporteras (`igenkanning-forbered`). `starta` får `onSlut`: igenkänningen hörde själv att personen var klar, och i ett röstsamtal som lyssnar och har text skickas det sagda direkt i stället för efter `ROST_TYSTNAD_MS`. Svaret läses mening för mening medan agenten skriver när `Talkrost.svar` följer ett utkast (`onUtkast`, se `samtalssvar`). |
| `samtalssvar`, `vidareISamtal`, `talkrostUr` | (0.238.1, cllp/lifehub.app#870) Byggstenarna för att TALK ska samtala: appens `onAgent` (eller `samtalet.onText`) löser till en `Talkrost` (`{ svar, vidare }`), och fältet läser upp svaret och lyssnar igen. `samtalssvar({ kalla, sid, uid, efter, signal, onUtkast? })` väntar på första meddelandet efter `efter` som någon annan än `uid` skrev, och stänger prenumerationen när `signal` avbryts. Med `onUtkast` (0.244.0, cllp/lifehub.app#896) följer den också agentens utkast i statusen (`prenumereraStatus`), och fältet läser mening för mening medan agenten skriver. `vidareISamtal({ kalla, sid, uid, skicka? })` ger `vidare`: skickar det sagda i samma samtal och ger nästa `Talkrost`. `talkrostUr(varde)` läser appens svar och ger `null` för allt som inte är en `Talkrost`. Agentchattens vågikon använder samma tre. |
| `helaMeningar`, `lasIOrdning`, `MENING_MINST` | (0.244.0, cllp/lifehub.app#896) Det TALK läser upp medan agenten skriver. `helaMeningar(text, fran)` ger hela meningar ur en text som växer och var nästa läsning börjar: en mening slutar på `.`, `!`, `?` eller `…` följt av ett mellanslag, eller på en radbrytning, och en bit kortare än `MENING_MINST` (12) tecken följer med nästa. `lasIOrdning(las, aktuell)` är en kö som läser en text i taget och ger första felet i `slut()`. |
| `kalenderKulor`, `kalenderfargKulor` | (0.238.1, cllp/lifehub.app#882) Kulören en kalender ritas med. `kalenderfargKulor(farg)` läser en sparad färg (`kulor:<0-359>`, eller en äldre ton 1 till 6 som tal eller text) och ger `null` för okänt. `kalenderKulor({ id, farg })` ger den sparade kulören, annars den som tonen ur `id` hade haft. Det är samma värde som dagrutans ram (`data-dagram`) och kalenderns prick bär. |
| `OpsInspelning` | (0.90.8, 0.92.0) Den enda inspelaren. `lage`, `fel`, `niva`, `sekunder`, `tak`, `framsteg`, `kanIgen`, `onKlar`, `onAvbryt`, `onIgen`, `onStart`, `onTillatMikrofon`, `onInstallningar`, `marke`, `mal` [{id, etikett}], `valt`, `onValj`. Vila med `onStart` ritar Spela in. Medan den lyssnar: Klar, tid, våg, Avbryt, och målen när `mal` har poster. När mikrofonen nekats ritar den "Tillåt mikrofon" (`kanBeOmMikrofon`). Sparar, Sparat och Försök igen som TALK. Okänd prop kastas. Plusset ritar den i `OpsTalk`. Bibliotekets Spela in ljud öppnar samma fält. (0.103.0) `klarEtikett`: namnet Klar läses upp med, förval "Klar, spara inspelningen"; chattens skrivfält ger "Klar, skicka det du sagt". Ordet på skärmen är Klar. En tom sträng kastar. (0.103.0, 0.105.0) `vidare` { meddelande?, handelse?, arende? } och `onAgent`: valen i läget `hort`, se `OpsTalk`. (0.105.0) `historik`, `svaraText`, `onSvara` och `fortsattEtikett` är borta och kastar som okända props. En okänd nyckel i `vidare` kastar (0.114.0, cllp/ops-framework#402) `onAnteckning`, `textVantar`, `utskriftFel` och `onSkrivUt`: Anteckning bland valen, statusen "Skriver ut…" och felet när ljud saknar text, och försöket att skriva ut igen. Se `OpsTalk`. **(0.115.0)** Nya prop `onLank(href, event)`: ett tryck på länken i ett kvitto (`kvitto.lank`). `TalkPrickar` följer `prefers-reduced-motion`. Ikonknappen Kopiera i läget `hort` och rullningen av textytan finns här (`useTalk` ger samma kvitto med `lank`). |
| `OpsForslag`, `kontrolleraForslag`, `forslagUrData`, `forslagetsFel`, `forslagssvar`, `FORSLAG_IKONER`, `MAX_FORSLAG`, `MAX_FORSLAG_ETIKETT`, `MAX_FORSLAG_TEXT` | (0.105.0) Agentens förslag som knappar under ett svar. CP 2026-10-14: agenten svarade på ett "ja gör det" med spärrens ord, och en åtgärd agenten vill göra ska i stället vara en knapp där trycket är personens begäran. `forslag` [{ id, etikett, ikon?, text? }] (högst `MAX_FORSLAG`, etiketten högst `MAX_FORSLAG_ETIKETT` tecken, förhandsvisningen `text` högst `MAX_FORSLAG_TEXT`, `ikon` ur `FORSLAG_IKONER`) och `onForslag(id)`, som löser till `{ utfall: "ok" \| "nekad", text? }`. ⛔ Ett tryck är ett anrop: dubbelklick ger ett, och efter Klart eller Gjordes inte gör knappen inget. Ett avvisat löfte är ett fel och går att försöka igen. Utfallet står i en statusrad under knappen. `aria-disabled` och inte `disabled`, så fokus stannar. Fel form på props kastar (`kontrolleraForslag`); data ur databasen läses med `forslagUrData`, som hoppar över det som inte håller och säger vad. `OpsMeddelanden onForslag` ritar dem under agentens svar, men aldrig i en tråd. Ramverket vet inte vad ett förslag gör: det avgör appens server. ⛔ Servern prövar `{ sid, mid, id }` mot det lagrade meddelandet (skrivet av en agent, med förslaget `id`) och mot att den som trycker är deltagare i samtalet, utför det lagrade förslaget och ser om det redan är använt. Ramverkets lås mot dubbelklick gäller en flik och är inget skydd. |
| `OpsHub` | `moduler` [samma form som `nav`, en nivå barn, plus `info?`], `activeHref`, `onNavigate`, `ariaLabel`, `tomRubrik`, `tomText`, `badgeText`, `sprak`, `ingetNyttEtikett`, `ram`. (0.30.0, #173; 0.30.1 modulkort; 0.31.2: ritas i `OpsView`, `ram={false}` om appen redan lindat den; 0.83.0: kortet är länken och chevronen knappen, `visaEtikett` och raden "Visa Ekonomi" är borta) Appens moduler som ett rutnät av kort (`rounded-card`), ett kort utan barn EN länk med ikon, namn, räknare (`badge`, bara när den är större än noll) och en `info`-rad; ett kort med barn är också en länk till modulens sida, med en chevron bredvid (`<button aria-expanded aria-controls>`, "Visa delarna i Ekonomi") som fäller ut barnen som rader under. Sidan Hub leder till; skalet ritar Hub-posten och dropdownen. ⛔ Tom lista visar text och aldrig en tom yta. Se [Hub och modulkort](#hub-och-modulkort) |
| `OpsHubModul` | `modul` (med `children`), `hubHref` (krävs), `hubEtikett`, `activeHref`, `onNavigate`, `brodsmulaEtikett`, `tomRubrik`, `tomText`, `badgeText`, `sprak`, `ingetNyttEtikett`. (0.30.1) En moduls egen sida i Hub: en fast tillbaka-rad ("‹ Hub / Ekonomi") och modulens barn som kort. Ritas av appen på modulens `href`. ⛔ Kastar utan `hubHref`; en modul utan barn visar text. Se [Hub och modulkort](#hub-och-modulkort) |
| `OpsGruppHubb` | `grupp` (krävs, den aktiva), `moduler` (krävs, de registrerade), `activeHref`, `onNavigate`, `sprak`, `info`, `badge`, `badgeText`, `ram`, `installera`, `atgard`, `ikoner` (0.241.0). (0.37.0, #184) Hubben för den aktiva gruppen, sidan Verktyg: **från 0.241.0 ett kort per modul**, två på raden (tre från 768 px), i gruppens ordning: ikonen i en ruta överst, namnet och läget (`info`, "Inget nytt" vid `null`) under, räknaren som märke och (i) i hörnet. Verktyg som kan läggas till är streckade kort med raden "+ Lägg till", och ett tryck installerar. `ikoner` är ikonen per modul-id för ett tillägg utan kort (`hubb: null`), som annars ritas med ett plus. (0.239.0 till 0.240.0 var det runda rutor.) En modul som inte ritas får en rad som säger varför. Se [Hubben per grupp](#hubben-per-grupp-0380-184) (cllp/lifehub.app#1856) `utanLangtryckstips` tar bort meningen om att hålla in, `utanInfo` tar bort (i) på verktygen gruppen har (de som kan läggas till har kvar sin) och `valbaraHopfallda` lägger listan över verktyg att lägga till bakom en rad (`OpsDisclosure`). Förval: allt syns. |
| `OpsModulSida` | `modul` (krävs, med `hubb`), `activeHref`, `hubHref`, `onNavigate`, `sprak`, `navEtikett`, `hubEtikett`, `atgard`, `children`. (0.37.0, #184) En moduls insida: tillbaka till hubben, modulens namn och en rad länkar, en per del. **0.160.0:** en modul med en enda del ritar ingen rad, och `atgard` står i huvudet före frågetecknet och kugghjulet (inte i inställningsläget). ⛔ Kastar för en modul utan `hubb`. Se [Hubben per grupp](#hubben-per-grupp-0380-184) |
| `OpsHubTillbaka` | `hubHref` (krävs), `etikett` (krävs, nuvarande sida), `steg` [{href, label}] (mellanliggande länkar), `hubEtikett`, `onNavigate`, `brodsmulaEtikett`. Tillbaka-raden som EN komponent (0.31.0; 0.31.2: SS textlänk): en textlänk "‹ Tillbaka" (chevron 20 px, `gap-2`, 14 px, som SS `GroupDetailView.jsx:83`) ett steg upp, ingen ram, ingen bakgrund, inte sticky, med `rubrik` ritas sidans namn som `<h1>` under. `OpsHubModul` ritar den, och VARJE sida under Hub ska rita den, via `OpsView tillbaka` eller direkt. Nya props `rubrik`, `tillbakaEtikett`, `tillbakaTillEtikett`. ⛔ Kopiera aldrig markupen: bolag-ops gjorde det i `UnderHub.jsx`, och kopian glida isär. 0.88.1: `modul` (modulens id). Står modulen i huvudmenyn ritas ingen länk, bara rubriken. (0.102.0) `ikon`, och rubriken är vyns tunna huvud: ikon, namn och `atgard` på en rad, med Tillbaka på egen rad ovanför. `atgard` står inte längre på Tillbaka-raden. `modulTillbaka({ ikon })` och `OpsModulRam` (modulens `hubb.ikon`) skickar ikonen. |
| `OpsHuvudmenyProvider` / `useIHuvudmenyn` | (0.88.1) `moduler`: modul-id som står i huvudet för den aktiva gruppen (gruppens `huvudmeny`). En fäst modul är inbyggd: dess förstasida har ingen "‹ Tillbaka" till hubben (`OpsHubTillbaka` med `modul`, `OpsModulSida`, `OpsBibliotek`, `OpsMeddelanden` med `tillbaka`). Insidor behåller sin egen väg tillbaka till modulens lista. Utan provider har varje sida sin rad som förut. |
| `OpsBrand` | ⛔ **0.31.0: märket är TEXT, inga bilder** (CP 2026-09-29: "Vi tar bort bilder, kör med text. Font: Glacial Indifference Regular. Colors: Light Gray och Gray Orange"). `namn` (rad 1, förval "OPS HUB", första ordet ljusgrått = `ink`, resten gråorange = `marke-accent`; eller `{ forsta, andra }`), `undertext` (rad 2: appens eller gruppens namn; tom = bara rad 1, centrerad lodrätt), `monogram` (förval första bokstaven i varje ord, "OH"), `storlek` (`"topp"` | `"stor"`, den senare är inloggningens). Typsnittet ligger i ramverket (`fonts/glacial-indifference/`, SIL OFL med licensfil), storlekar och spärrning är tokens (`--marke-*`, mätta i CP:s bild). I `OpsAppShell` är `brand` (sträng) märkets `namn` och rad 2 den AKTIVA GRUPPENS namn i versaler. ⛔ 0.38.0 (#203): i INFÄLLD gruppanel på dator (från `lg`) står OH kvar i rutan och gruppens namn bredvid, `OH | TRAVEL` (`data-marke="gruppnamn"`, avkortat med CSS vid ungefär 20 tecken, hela namnet i `title` och skärmläsartexten); utfälld är namnet rad 2 som förut, och på telefon ritas bara gruppmärket (ingen extra rad). Utan aktiv grupp (personen är inte med i någon) används `undertext` på appens egen `<OpsBrand undertext="..." />`. Borta sedan 0.30: `title`, `subtitle`, `mark`, `ordmarke`, `ikon`, `ordmarkeHojd`, `endastOrdmarke`, `OPS_HUB_VARUMARKE` |
| `OpsTabs` | `tabs` [{id, label, disabled, icon, badge}], `value`, `onChange`, `ariaLabel` (krävs), `medOrd`, `children`. ⛔ `icon` (0.80.0) ritar ikonen med `badge` under i lika breda kolumner, med ordet kvar som `sr-only`. ANTINGEN ALLA FLIKAR ELLER INGEN, annars kastar den. `badge` ritas när den är ett tal, också 0. `medOrd` (0.83.0) ritar ikon, ord och antal på en rad med samma klasser som `OpsModulSida`s länkrad (`modulram.js`), och kräver `icon` på varje flik **0.132.0:** flikarna i grundformen (utan ikon, utan `medOrd`) är minst 44 px höga (`min-h-11`, var 42) och har 12 px sidoluft under 640 px (16 px över), så att fyra flikar får plats i en telefon i stället för att rulla. Mätt i `check-skalyta` avsnitt 56. |
| `OpsSegmented` | `options` [{value, label, badge}] (två eller tre), `value`, `onChange`, `ariaLabel` (krävs). Byter URVAL i samma lista, till skillnad från `OpsTabs` som byter innehåll.  ⛔ `icon` på ett läge ritar ikonen I STÄLLET för ordet, med ordet kvar som `sr-only`: en ikon utan namn är en knapp som inte går att höra. ANTINGEN ALLA LÄGEN ELLER INGET, annars kastar den — en ikon bredvid ett ord ser ut som ett fel |
| `OpsFilterChip` | `options` [{value, label}], `value`, `onChange`, `ariaLabel` (krävs), `allLabel`. Pillerformat filter bredvid en lista. ⛔ Valt värde står i pillret, annars läser man en beskuren lista i tron att den är komplett. |
| `OpsSectionLabel` | `children`. Sektionsrubrik: liten versal, spärrad, accentfärg (rollen `text-sektion` plus `uppercase text-accent`, se [Typografin](#typografin)). Mätt ur SessionStudios `ProfileView.jsx` ("PROFILBILD", "PERSONUPPGIFTER"), inte uppskattat (#157). ⛔ `OpsGruppvaljare`, `OpsMedlemmar`, `OpsProfil` och `OpsFilterPanel` skrev innan dess var sin egen variant av samma rubrik (olika storlek, olika färg); den här primitiven är den gemensamma formen framåt, migreringen av de fyra är inte gjord i samma pass |
| `OpsChip` | `icon`, `children` (ordet), `selected`, `onClick` (krävs), `disabled`. Ett VAL i pillform, inte ett filter: flera chips står bredvid varandra och trycks direkt, utan att något fälls ut (#157). Skiljer sig från `OpsFilterChip`, som är en TRIGGER som öppnar en meny. Mätt ur SessionStudios `ProfileView.jsx` (disciplin- och rollvalet): `rounded-full`, ikon, `aria-pressed` så läget är hörbart och inte bara en färg. Ingen inbyggd lista: appen sätter en `flex flex-wrap gap-2` runt chipsen själv |
| `OpsCalendar` | `entries` [{id, `date` `YYYY-MM-DD`, `title`, status?, url?, not?, `endDate`?, `allDay`?, `kalender`? {id, namn, farg 1-6}, `typ`?, `preliminar`? (0.127.0)}], `ariaLabel` (krävs), `statusWords` {status: ord}, `monthsBack` (12), `monthsForward` (12), `emptyText`, `tidszon` (`STANDARD_TIDSZON`), `kalendrar` [{id, namn, farg, grupp?, forvald?}], `typer` [{id, namn, modulNamn?}], `filterMinne` (0.54.0), `onSkapa(datum[])`, `onHanteraKalendrar`, `lagring`, `dagdekor(dayKey)` (0.37.0, typad 0.61.0: `{ ton?, ram?, borta?: { antal }, lager?: { antal } }`; rutan ritar SS-appens hörnbrickor själv, `UserX` och `Layers` i en opak cirkel på 20 px 4 px utanför hörnet under 640 px (längre ut och med en mindre sifferruta i smala rutor; rullytans marginal följer överhänget). ⛔ **Smalaste bredd som stöds: 310 px, och 350 px med veckonummer** (`check-skalyta` avsnitt 41 mäter golvet; under det når brickan grannens siffra), från 640 px i siffrans rad som SS webb med `N/N` när ingen är borta, borta först och lagret alltid 4 px högre, räknaren från 2 och `9+` från 10, och "N borta"/"N lager" i knappens namn; `ram` är en 2 px ram i identitetsfärgen som inte ändrar rutans storlek), `tillganglighet` och `lager` (0.61.0, `{ pa, onByt }`: knapparna i verktygsraden, bara när propen finns). ⛔ **`lager` är BORTTAGEN sedan 0.134.0 och kastar, se "Kalendrarna som en lista" nedan: skicka kalendrarna i `kalendrar` med `kalenderMinne`.** Det som står härnäst om `lager` beskriver 0.133.0: **`lager.lista` (0.90.7)** var plockaren i stället för brytaren: ett ark under 768 px, en panel från 768, en rad per lager med bock och identitetston. `minne` (vanligen personens id) sparar dolda id via `lagerNyckel` i `lagring`. Saknas posten syns lagret. `onSynliga(ids)` får de synliga, i listans ordning. `onHantera` är "Hantera kalendrar". `tomText` är meningen när listan är tom, och en tom sträng ritar ingen mening. `sektion` grupperar, `undertext` är en andra rad. Ett dolt lager försvinner ur rutnätet, snabbtitten och kalenderväljaren. Färgen är `lagerFarg`: ton 1 till 6, annars ur id, aldrig gruppens kulör. `{ pa, onByt }` utan `lista` är brytaren från 0.61.0, `daglager(dayKeys)` (0.37.0, innehållet i dagpanelens lagerbubbla). **Löpande månadsvy som SessionStudios `CalView` (0.36.0, #179 F1)**: tolv månader bakåt och tolv framåt, öppnar på idag, klistrad veckodagsrad, flytande Idag-knapp med pil åt det håll idag ligger, måndag först. Rutan är ett kort med tokens rundning 12 px (`--radius-base`, vald 16). ⛔ **På telefon som SS-appen (0.37.0)**: siffran i en ruta på 28 px längst till vänster (0.61.0; till 0.60.0 centrerad, vilket var fel), idag en mörk cirkel, vald en mörk fylld ruta med ljus text, och märkena **prickar för endagsposter och streck för flerdagsposter i varje ruta de täcker**, i kategorins färg (slag, annars kalender), "+N" när de inte ryms, och inga ikoner i rutan. Från 640 px datumet uppe till vänster (idag som fyllt piller) och piller med titel. Det som varit är nedtonat. ⛔ Verktygsraden (högerställd från 768 px, SS `CalendarViewToolbar`; på telefon rena ikoner till vänster och kalenderpillret till höger som SS-appen, 44 px träffyta): **Kalendrar** (sedan 0.134.0 listan med en växel per kalender, se "Kalendrarna som en lista" nedan, och inte längre "visa bara"; en post utan `kalender` hör till den förvalda; knappen "Hantera kalendrar" finns med `onHanteraKalendrar`), **veckonummer** (sparas per enhet i `lagring`, ett tryck på numret väljer veckan), **typ och status** i en meny, **sök** som tonar ned dagar utan träff och skriver ut antalet, också noll, och **+** (bara med `onSkapa`). En kontroll som inte gör något ritas inte. ⛔ Urval: tryck lägger till eller tar bort en dag, **dra-markering** med 12 px tröskel lägger till intervallet, **långtryck (450 ms) eller högerklick** öppnar snabbtitten, där poster som filtret döljer står med, märkta "Dold". ⛔ **Flerdagsposter och heldag är band per vecka från 640 px**, staplade i filer när de överlappar, med titeln i varje vecka; på telefon streck. ⛔ **Dagpanelen** (SS `CalendarView` och SS-appens `DayDetailPanel`, 0.37.0): datumpiller överst med var sitt kryss, **en bubbla med posterna** (rubrikerna Grupp och Mina när båda finns, tak 140 px och egen rullning), till höger antalet och en skapa-ruta, och under dem en egen bubbla för lager när `daglager` ger något; en tom dag är tryckbar och panelen säger "Inga poster" (punkt 5). Från 1024 px en kolumn bredvid rutnätet (300 px, 360 från 1280, alltid reserverad så rutnätet inte krymper under fingret); under 1024 px **flyter bubblorna över rutnätets nedre del**, utan egen yta, högst 45 procent av ytan, och rullytan får lika mycket luft i botten (0.36.0 staplade panelen under rutnätet). ⛔ RULLAR I SIN EGEN BEHÅLLARE med uppmätt höjd (`src/lib/fullHeight.js`, delad med `OpsScrollArea`). ⛔ VARJE KORT ÄR FÄLLBART: chevron när posten har status, url eller `details`, och aldrig annars. ⛔ **Appraden (0.54.0, #244)**: med minst två appar en knapp per app under verktygsraden, Gruppens egna och varje modul, härledd ur typens prefix (`ekonomi:kvitto` hör till Ekonomi). Ett tryck döljer appens poster, allt synligt från början. Så många som ryms står i raden, högst fyra, resten under Fler (n) med en prick när något där är dolt; raden mäter sin bredd och rullar aldrig. Visa alla finns när något är dolt. Typlistan visar bara synliga appars typer. `filterMinne` (vanligen gruppens id) sparar valet per person och grupp i `lagring`. ⛔ **`preliminar: true` (0.127.0, cllp/lifehub.app#383)** är en FÖRESLAGEN dag för en händelse vars datum inte är satt ("Datum ej satt", `DATUM_EJ_SATT`): appen skickar en post per föreslagen dag, med samma `handelseId` och olika `id`. Pillret och dagpanelens kort ritas med streckad kant och utan fyllning, pricken på telefon som en ihålig ring i samma färg som en vanlig post av slaget, och kortet och snabbtitten säger ordet (ramverkets, på `locale`s språk, så appen skriver det inte i `not`). Ett förslag är en dag: `endDate` och `allDay` på en preliminär post kastar, och den är aldrig ett band. ⛔ Dagpanelens sektion för tillgänglighet och export finns inte än (#259 skiva 2, F4). ⛔ **`onSynligaManader({ forsta, sista })` (0.74.0, #284):** vilka månader som syns, som `YYYY-MM`, när rullningen stått still i `SYNLIGA_MANADER_VILA_MS` (150 ms) och en gång vid start. Aldrig under en rullning, och bara när intervallet ändrats. För en app som hämtar data för det synliga fönstret i stället för att läsa kalenderns DOM. Intervallet rapporteras inte om när ytan byter storlek, bara efter en rullning och när posterna ändras, och dedupliceringen är per instans: två kalendrar räknar var för sig. ⛔ **`visaDag={{ datum, begaran }}` (cllp/lifehub.app#1792):** en dag utifrån, för en länk till en händelse. Dagen blir vald som efter ett tryck, månaden rullas fram och dagpanelen visar den. Begäran utförs en gång (ny `begaran` väljer igen), så det personen väljer sedan står kvar |
| `OpsKalenderLista` | `kalendrar` [samma `KalenderVal` som `OpsCalendar`], `syn` (det `useKalenderSynlighet` ger), `sektioner?` [{namn, tomText?}], `efter?` (raden Hantera kalendrar), `sprak?`. (0.225.0) Listan Kalendrar, samma som `OpsCalendar` ritar i sin väljare, exporterad så att appens andra ytor (Idag) ritar den i stället för en egen. ⛔ 0.325.0 (cllp/lifehub.app#1342, skissen i `docs/skiss/kalendervalet/`): rubriken Kalendrar (`rubrik?`) med länken Visa alla (varje kalender syns, `syn.visaAlla`), sektionerna Gruppens och Mina i metatext, och en rad per kalender: prick, namn, undertext (märket och "Visas som ...") och en ruta till höger (`role="checkbox"`, `aria-checked`). Ett tryck visar eller döljer. Visa bara den här och hur kalendern visas ligger i radens meny (`OpsAtgardsblad`), som långtryck, högerklick, Shift+F10 och ⋮ (från 768 px; under det bara för skärmläsare och tangentbord) öppnar. Ingen ruta runt listan och ingen egen rubrik i appen. ⛔ CP 2026-11-13: "VI skall ha enhetligt, alltså så lite dublicerad kod som möjligt." Orden: `ORD_OPSKALENDERLISTA` |
| `OpsFilterPanel` | `groups` [{id, label, options, allaLabel?}], `value` {grupp: valt \ ⛔ `layout="ikoner"` ger EN IKON PER GRUPP bredvid varandra i stället för en knapp för allt, var och en med sin egen meny och tänd när just den gruppen är satt: med fem dimensioner blev den samlade panelen tjugo rader som täckte halva skärmen. Gruppens `icon` är appens (vilken bild som betyder «roll» beror på vad rollerna är), och saknas den faller den tillbaka på reglageikonen. Sorteringen tänds när den lämnat `sorting.standard`, men räknas fortfarande aldrig som ett filter. ⛔ `sorting.standard` KRÄVS i ikonläget och gissas inte: reserven var «första alternativet», vilket är rätt precis tills någon sorterar om `options`, och då lyser ikonen från start utan att någon rört den. Ingenting går sönder, sidan ljuger bara om sitt eget tillstånd, och det är den sortens fel ingen app upptäcker i sina egna prov. Den samlade panelen kräver den inte, eftersom den inte tänder något. ⛔ SORTERINGENS BILD ÄR RAMVERKETS och inte appens, till skillnad från gruppernas: vilken bild som betyder «roll» beror på vad rollerna är, medan «i vilken ordning ligger raderna» är samma fråga i varje app. `sorting.icon` finns kvar som övertramp. Reserven var förut reglageikonen, alltså SAMMA bild som en grupp utan egen ikon får, och två kontroller med samma bild bredvid varandra går inte att skilja på. ⛔ RENSA ÄR ETT KRYSS I DET LÄGET och inte ordet (CP 2026-09-22: "Går det att ersätta rensa med ett kryss eller nåt annat grepp som gör att allt får plats i en liten skärm?"). Krysset står aldrig ensamt, eftersom knappen bara finns när minst en ikon till vänster om den LYSER, och ett kryss sist i en rad tända ikoner läses som «släck dem». `clearLabel` är kvar som knappens namn, så den som lyssnar hör «Rensa» och inte «kryss». ⛔ KRYSSET SPARAR INGEN BREDD: mätt på komponenten i Chromium är raden 286 px med ordet och 284 med krysset. En ikonknapp som behåller sin träffyta är `min-w-11`, alltså 44 px, och ordet «Rensa» med `px-3` är 46. Bilden är smalare än ordet, knappen är det inte, och den som byter ord mot ikon för att vinna plats räknar fel. Krysset är ett utseendeval och inte en passformsfix | null}, `onChange` (hela kartan), `ariaLabel` (krävs), `sorting` {label, value, options, onChange}, `clearLabel`, `moreLabel`. Flera filterdimensioner plus sortering bakom en knapp. ⛔ Knappen byter form med valet: ikon utan text när inget är valt, piller med den VALDA etiketten när något är, räknare först vid två. ⛔ Sortering räknas aldrig som filter, en sorterad lista är fortfarande komplett. Ersätter inte `OpsFilterChip`: en dimension ska vara ett piller. ⛔ **Antal per rad (0.73.0, bolag-ops#569):** `options[].badge` och gruppens `allBadge` ritas till höger i raden, också 0. En grupp räknas helt eller inte alls: har ett alternativ ett tal måste alla och "Alla" ha det, annars kastar panelen. Summan prövas inte i ramverket, den är appens prov mot sina egna rader |
| `OpsFilterChips` | (0.321.0, lifehub.app#1240) `groups`, `value`, `onChange` som `OpsFilterPanel`, och `extra` [{key, text, onRemove}] för appens egna val, ord ur `ORD_FILTERBLAD`. Det som är filtrerat som borttagbara chips («Vem: Du ×») bredvid listan, när filtret ligger i ett blad (`OpsFilterPanel layout="blad"`, som öppnar ett blad med grupperna och sorteringen som chips och `children` för appens egna val; knappen tänds med en prick av ett filter, ändrad sortering eller `extraAktiv`). Ritar ingenting när inget är filtrerat. ⛔ Sorteringen får inget chip: en sorterad lista är komplett |
| `OpsHelp` | `title` (ett rubrikelement), `children` (förklaringen), `label`. En rubrik med sin förklaring bakom ett FRÅGETECKEN. ⛔ CP 2026-09-22: "Låt texter komma fram med hjälp av att man trycker på ett frågetecken, så blir appen lite renare." Meningen under rubriken är sann och värd att ha, men den läses en gång och står kvar för alltid, och på en telefon trycker den ner det man kom för. ⛔ BYGGD PÅ `<details>` OCH INTE EN KNAPP MED STATE, samma skäl som `OpsDisclosure` och värt att upprepa eftersom frestelsen är större här: en liten knapp ser ut som fem rader kod, men en egen hopfällning tappar tangentbord, fokusordning och skärmläsarens «expanderad» gratis. ⛔ HELA RUBRIKRADEN ÄR TRÄFFYTAN och inte bara tecknet: `<summary>` är ETT element, så ska tecknet vara enda klickytan måste texten ut ur det, och då är man tillbaka i egen state. Bytet gynnar dessutom tummen, ett 20 px tecken är en dålig träff. Tecknet är det man SER och siktar på, raden tar emot. Innehållsmodellen tillåter uttryckligen ett rubrikelement i ett `<summary>`, så rubriken förblir en rubrik. ⛔ INGET FRÅGETECKEN UTAN TEXT: saknas `children` ritas rubriken naken, för en knapp som öppnar ingenting är ett löfte som inte infrias. ⛔ STÄNGD FRÅN START, ALLTID. Ett `storageKey` som `OpsDisclosure` har vore lätt och fel: mindes texten sig öppen vore vi tillbaka i en mening som står kvar för alltid. ⛔ `OpsViewHeader` ANVÄNDER DEN FÖR SIN `description`, alltså får varje vy frågetecknet utan att göra något; arton vyer i bolag-ops hade annars fått arton varianter av samma gest. |
| `OpsControlRow` | `children`, `align` (`"mitten"` eller `"start"`). En rad kontroller ovanför det de styr. ⛔ TUNN MED FLIT, och skälet är inte att spara tecken: vyerna skrev raden själva och skrev den olika, en med `gap-2` och en utan, en som bröts vid smal skärm och en som sköt ut. Ingen av de skillnaderna var beslutad, och de upptäcktes först när CP höll telefonen bredvid datorn. ⛔ REGELN SOM BOR HÄR ÄR VAD SOM HÄNDER NÄR RADEN INTE RYMS: den bryts, den krymper inte och den skjuter inte ut. En kontroll som krympt under sin egen träffyta är värre än en som flyttat ner en rad, eftersom den fortfarande ser ut att gå att trycka på. ⛔ `mitten` som förval, för en ensam kontroll över en lista hör hemma över listans mitt; `start` när raden bär FLERA kontroller, eftersom vänsterkanten då är den enda punkt som ligger still när en av dem byter bredd. ⛔ Kastar på en okänd justering: en tyst reserv gör `align="vanster"` till en rad som ser nästan rätt ut, och nästan rätt upptäcks aldrig. ⛔ DEN HINDRAR INTE en vy från att lägga sex saker i en rad som rymmer fyra. Det är fortfarande vyns ansvar, och det är fortfarande något som ska MÄTAS och inte antas. |
| `OpsTabPanel` | `id`, `children` |
| `OpsBanner` | `tone` info \| success \| warning \| danger, `title`, `action`, `onDismiss`, `dismissLabel`, `children` |
| `OpsToastProvider` | `children`, `closeLabel`. Läggs en gång, högst upp |

`useOpsToast().show({ title, kompakt: true, tone: "info", atgard? })` visar en rad med kryss. Beskrivning får inte ges i kompakt läge. Hela titeln finns kvar för hjälpmedel och i titeltexten. Toasten räknar in den befintliga flytande Skapa-knappens höjd och täcker inte knappen. Appen ansvarar för samlade källfel, omförsök och att en stängd varning inte upprepas före återhämtning.

| `useOpsToast` | `show({ title, description, tone, atgard })` ⛔ **(0.153.0, #460 punkt 1) `atgard: { etikett, onKlick, beskrivning? }`** ritar en knapp i toasten, normalt "Ångra": appen behöver ingen egen yta för "Händelsen är borttagen" längre. Toasten lever då `ANGRA_MS` (åtta sekunder, samma som svepradens Ångra) och inte sex, knappen är en `OpsButton` (44 px hög under `md`, upptagen medan åtgärden väntar), toasten stängs när åtgärden är klar men senast när `ANGRA_MS` gått, också om åtgärden fortfarande väntar, och en `onKlick` som kastar eller vars löfte avvisas blir en röd toast med felets text (aldrig tyst). En `atgard` utan ord eller utan funktion kastar. **Skärmläsare:** åtgärden är en Radix `Toast.Action` med `altText`, `beskrivning` eller förvalet "Ångra: tryck F8 för att nå knappen i aviseringen." (engelska: "Undo: press F8 to reach the button in the notification."); en tom `beskrivning` kastar |
| `OpsTooltip` | `content`, `side`, `children` |
| `OpsThemeToggle` | `ariaLabel`, `labels` {system, light, dark}, `variant` (`"knapp"` förval, `"rader"`). Ikonknapp med Sol/Måne, meny med tre lägen. `variant="rader"` ritar Ljust, Mörkt och Följ systemet direkt som rader, till menyns undervy Utseende (raden med `undervyHojd: "innehall"`, så att undervyn inte står hög och tom) |
| `OpsTextstorlek` | `ariaLabel`, `labels` {liten, mellan, stor}, `onChange`. Textstorleken Liten, Mellan och Stor som `OpsSegmented`, gäller direkt och per person (cllp/lifehub.app#873) |
| `OpsFullscreenToggle` | `enterLabel`, `exitLabel`. ⛔ Läser tillståndet ur `document.fullscreenElement` och `fullscreenchange`, aldrig ur egen state: Escape och F11 lämnar helskärm utan att någon knapp tryckts. ⛔ Ritar INGENTING när webbläsaren saknar Fullscreen-API:et (Safari på iPhone), i stället för att sitta i sidhuvudet och inte göra något. Villkoret är webbläsarens eget svar, aldrig en brytpunkt på skärmbredd. |
| `OpsIconLink` | `href`, `icon`, `label`, `onNavigate`, `badge`, `badgeText`, `badgeFel` (0.45.0), `active`, `skapa` (0.103.0: vad ett långtryck på ikonen skapar, en nyckel som `useOppnaSkapa()` tar; Inkorgen ger `skapa="arende"`. Se [Långtryck på ikonerna](#långtryck-på-ikonerna-och-mikrofonen-01030)), `kvarIHuvudet` (0.88.2: ikonen stannar i huvudet på telefon och surfplatta även när den ligger efter de tre åtgärder som annars ryms, och den dubbleras inte i menyn. ⛔ 0.177.0: bara de första `HUVUDMENY_MAX` (4) ikonerna med `kvarIHuvudet` ritas, de ikoner som inte ryms på bredden ligger bakom « (0.247.0), se [Taket för huvudmenyn](#taket-för-huvudmenyn-01770)), `avatar` (0.30.0: identiteten som en 32 px rund knapp med en 28 px rund avatar, ring vid hover; en `OpsIdentity` som `icon` görs `size="avatar"` åt dig). Ikonlänken är en 36 px cirkel med 44 px träffyta som osynlig yta. En destination som en ikon i åtgärdsklustret, för en yta man återvänder till och som har ett antal värt att se utan att gå in. ⛔ En länk och inte en knapp: högerklick och ny flik ska fungera. `label` krävs, annars läses adressen upp som namn. `badge` 0 ritar ingen räknare, för en nolla i en cirkel är en notis om att det inte finns någon notis. ⛔ `badgeFel` (0.45.0, bolag-ops#150): räknaren kunde inte läsas. Ritar `OpsFelBadge` i stället för antalet och lägger orden i tooltipen ("Inkorg: kunde inte läsas"). Går före `badge`, eftersom ett antal från innan läsningen föll ser aktuellt ut. Utan det såg "inget väntar" och "vet inte" likadana ut. |

#### Vad var och en gör som du annars fått bygga själv

| | |
|---|---|
| `OpsButton` | spärrad länk tappar sitt `href`, så den försvinner ur tabordningen. Upptagen (`busy`, eller ett löfte från `onClick` utan `busy`) är en spärrad knapp med snurra och `aria-busy` ⛔ **`busyLabel` (0.141.0) är verbet i pågående form** ("Sparar…", "Kopplar…"): det står bredvid snurran i stället för etiketten medan knappen väntar, och etiketten ligger kvar osynlig så bredden inte hoppar. En ikonknapp ignorerar det. |
| `OpsModal` | fokusfälla, Escape, scrollås, fokus tillbaka till öppnande knapp |
| `OpsDisclosure` | native `<details>`, så tangentbord, fokusordning och expanderat-läge kommer ur plattformen i stället för att återuppfinnas |
| `OpsField` | kopplar etikett, hjälptext och fel till fältet med genererade id |
| `OpsInput` | vägrar `type="date"` och `type="color"`, som inte går att tokenisera |
| `OpsSelect` | tangentbord, typeahead och positionering, via Radix |
| `OpsList`, `OpsTable` | rader utan fast höjd, tabell med egen scroll i sidled |
| `OpsTable` | `tabular-nums` i sifferkolumner så belopp linjerar |
| `OpsStat` | `tabular-nums` så ett tal som ändras inte hoppar i bredd; blir en knapp bara när den leder någonstans |
| `OpsFact` | vägrar visa ett belopp i läget `okant`, så noll och okänt aldrig ser likadana ut |
| `OpsEmpty` | skiljer tomt från laddande, som ser likadant ut men betyder motsatsen |
| `OpsSpinner` | EN väntesymbol, som annonserar för skärmläsare utan att göra det två gånger |
| `OpsVantar` | Väntan på data som RÖR SIG: en tunn obestämd rad med texten bredvid, fördröjd 300 ms så att snabba hämtningar inte blinkar, stilla men synlig med `prefers-reduced-motion`. Det enda hemmet för väntetexter; `check-vantelage` är röd för en `role="status"` med väntetext utan den |
| `OpsByLifeHub` | Märket "by Life Hub" (CP 2026-11-14: "It´s always by Life Hub."), samma ord på båda språken, bara text och ingen länk, för hubbens om-ruta, profilen och inloggningen |
| `OpsDataView` | de tre datatillstånden som kod i stället för som kommentar, så en vakt kan se skillnad på en vy som följer regeln och en som glömde den |
| `OpsTag` | härleder tonen ur etiketten, så ny kategori kräver ingen kod |
| `OpsBrand` | märket är text i två färger som byter ton med temat (ljust tema: `ink` och en mörkare orange som klarar 3:1), i stället för en bild per tema |
| `OpsThemeToggle` | tre lägen, så "följ systemet" inte försvinner, i en 44 px ikonknapp i stället för en 140 px textdropdown |
| `OpsCard` | vägrar rita en färgad kant utan ett ord som säger vad färgen betyder |
| `OpsIdentity` | initialer som inte klipper mitt i ett tecken |
| `OpsBanner` | `role="alert"` bara för det som ska avbryta |
| `OpsTabs` | piltangenter, Home, End och koppling flik till panel |
| `OpsBottomNav` | fast bottenrad utan att sidan hoppar, säker yta i botten, Meny-sheet med fokusfälla och ur DOM när stängd. `flytande` (#1313, under införande) med `utanMeny` samlar destinationerna i en egen kapsel och placerar huvudåtgärden separat; menyn ska då nås via skalets profil. Förvalet bevarar den befintliga raden. |

#### Tillförlitlighet är inte proveniens

Två frågor som är lätta att slå ihop och som inte går att härleda ur varandra:

| | Frågan | Komponent |
|---|---|---|
| **Proveniens** | Vem producerade det här? | `OpsProvenance`: människa, agent, automatik |
| **Tillförlitlighet** | Går det att lita på? | `OpsFact`: uppmätt, uppskattat, okänt, scenario |

En agent kan skriva en uppmätt siffra och en människa kan gissa. Slås de ihop
försvinner den ena.

⛔ Utan tillförlitlighet ser fyra olika saker likadana ut. En pensionsprognos
ligger visuellt bredvid faktiskt kassaflöde, ett tolvmånaderssnitt ser ut som ett
bokfört belopp, och **"0 kr" går inte att skilja från "vi vet inte"**. Det sista
är det farliga: noll och okänt är motsatser, och den som läser har ingen
anledning att misstro siffran. Därför kastar `OpsFact` om någon försöker ge läget
`okant` ett värde.

⛔ **Märk där blandningen sker, inte överallt.** Är allt på en sida märkt är
inget märkt, och märkningen blir mönstrad tapet som ögat slutar se. Är en hel
tabell uppmätt hör märket på tabellen, en gång. Därav att `uppmatt` har den
tystaste tonen av de fyra: den är normalfallet.

Nyckeltal bär samma sak: `OpsStat` tar `fact`, plus `source` och `updatedAt`.
⛔ **En siffra utan ålder läses som färsk**, alltid, och det är den vanligaste
tysta lögnen i en översiktsvy.

### Ärenden

`createActivityLog(config)` äger **formen** på en rad i aktivitetsloggen: när
det hände, vilket slag, vad som ändrades och om det gick igenom. Appen skickar
`kinds`, alltså vilka jobb som finns, eftersom ramverket inte vet det.
`buildEntry` **kastar** på ett okänt slag eller en rad utan rubrik, medan
`missing(utkast)` svarar med skälen: den första anropas av ett skript som inte
har någon att visa dem för, den andra av en yta som har det. `ACTIVITY_RESULTS`
är de två utfallen, `ok` och `fel`, och de är två med flit: en "varning"
däremellan glider tills varken varningen eller felet betyder något.

`unreadCount(rader, sedd)` räknar det som är nyare än en tidpunkt, och
`isUnread(rad, sedd)` svarar för en enskild rad. ⛔ Rena funktioner och inte ett
fält på raden: "oläst" är läsarens egenskap, inte händelsens, och de jämför på
tid och inte på antal eftersom ett antal glider så fort en gammal rad städas
bort. ⛔ **Samma jämförelse i båda**, eftersom knappens siffra och radens märke
måste stämma överens: säger knappen tre och tre rader inte är märkta blir
siffran något man slutar tro på.

`activityWindow(rader, { dagar, sida, rensatTill, sedd, lasta, nu })` avgör vad
listan ska visa. ⛔ **Tre gränser som gör olika saker**, och blandas de ihop blir
beteendet omöjligt att förutsäga: `dagar` är fönstret bakåt (en driftslogg svarar
på "kördes det nyligen", och en rad från i våras svarar inte på någon fråga man
ställer), `rensatTill` är läsarens egen städning, och `sida` är hur många som
ritas åt gången. ⛔ **Rensningen DÖLJER, den raderar inte**: raden finns kvar i
databasen, så den som undersöker något i efterhand ser hela historiken. En logg
man kan radera ur en flik är ingen logg. ⛔ **Olästa rader slipper alla tre.**

`unread(rad, { sedd, lasta })` och `unreadRows` väger in BÅDE tidpunkten och de
rader läsaren öppnat en och en. ⛔ **Två källor, eftersom det är två handlingar:**
"jag har sett listan" är en tidpunkt, "jag har läst DEN HÄR raden" är ett id.
Slås de ihop kan man inte läsa en gammal rad utan att också påstå sig ha läst
allt nyare än den. `activityId(rad)` är `id` när det finns och tidpunkten annars.

`groupByDay(rader, { nu })` delar listan i `ACTIVITY_SECTIONS`, alltså Idag,
I går, Senaste veckan och Äldre. ⛔ Räknar **kalenderdagar** och inte dygn om 24
timmar, samma sätt som `formatRelativeDate`: något som kördes 23:50 i går ligger
under "I går" klockan 00:10, eftersom det är vad läsaren själv kallar det. ⛔ En
rad med trasig tid faller till Äldre och **kastas aldrig**: att sortera bort det
man inte förstår är hur en logg tyst blir ofullständig. ⛔ En rad från framtiden
ligger under Idag, där den syns, eftersom den betyder att en klocka går fel.

`createCaseModel(config)` äger **formen** på ett inskickat ärende: att det har
en sort och en prioritet, bär vem som skickade in det och när, att `status` och
`resultat` tillhör servern och aldrig klienten, att etiketterna är basen plus
sorten plus prion, och att validering svarar med **skälen** i stället för ett ja
eller nej.

Appen äger **värdena**: vilka sorter som finns, vad de heter, vilken etikett de
får, vilka extra villkor just den sorten har (`requirements`) och vilka extra fält den
skriver (`extraFields`).

`status` är ramverkets: `ny`, `pagar`, `parkerad`, `hanterad`, `avskriven`.
`parkerad` är inte öppen och inte ett avslut (lifehub.app#725). `buildPark`
skriver den från `ny` eller `pagar`, `buildUnpark` sätter tillbaka `ny`, och
`buildStart` tar en parkerad post till `pagar`.

⛔ **Ett ord som "kvitto" får aldrig stå i modulen.** Ett kvitto är ett
bokföringsbegrepp i en viss verksamhet, inte en egenskap hos ärenden. Står det i
ramverket har ramverket tagit ställning till vad plattformen handlar om, och
nästa app måste antingen leva med vår vokabulär eller bygga sin egen modell vid
sidan av. Proven använder därför en påhittad taxonomi: skulle modellen råka bero
på appens ord hade den fungerat i proven och gått sönder i nästa app.

Konfigurationen kontrolleras vid uppstart, inte vid första användningen. En sort
utan `label` ger annars ett ärende som saknar sin märkning, och det felet syns
först i ärendesystemet: posten skapades, den hamnade bara aldrig där någon letar.

**Uppgift (0.78.0, lifehub.app#103 lane 19. 0.78.1, #302).** En inkorgstyp, inte en händelse, och inte appens aktivitetstyp `uppgift` (`EVENT_KINDS` i lifehub.app `web/src/data/events.js`, mätt 2026-10-07). Lane 19 i appen väljer vilken av de två som står kvar. Ramverket lägger ingen aktivitetstyp med det namnet. `byggUppgift` skriver `rubrik`, `status` (appens ord, inte en sluten lista), valfritt `typ`, och antingen `deadline` (`ÅÅÅÅ-MM-DD`) eller `utfors` (`ÅÅÅÅ-MM-DDTHH:MM`, väggklocka i gruppens zon, utan `Z`), aldrig båda, plus `vem` och `prio`. `uppgiftFel` svarar med skälen. `visaUppgifter(poster, { idag, snarast, oppna, klara, typ, onKlar? })` härleder Idag, Kommande och kalenderrader ur samma poster och skriver ingenting. `idag` är `ÅÅÅÅ-MM-DD` i gruppens zon. Ett `Date` avvisas. `oppna` och `klara` är statuslistorna, på samma sätt som `snarast` är prioritetsvärdet. `typ` är inkorgens typ: poster med en annan typ räknas i `ovriga` och syns inte. En dag i dag eller försenad syns på Idag och på dagen i kalendern, en dag framåt på Kommande och i kalendern, ingen dag med prioritetsvärdet `snarast` bara på Idag (raden bär `snarast: true`, så den ligger efter andra rader med `daysLeft` 0 när `collectEvents` slår ihop), ingen dag med lägre prioritet bara i `inkorg`, och en status i `klara` lämnar vyerna (`hanterade`). En status som inte står i någon lista hamnar i `avvisade`. Bocken är `onKlar(id)`, också i kalenderns snabbtitt. Raderna bär inkorgens id och inget `handelseId`. ⛔ Provet som jämför posterna före och efter ser bara att argumentet är orört. En kopia i en annan samling kan inte göra det rött. Den vakten hör till lane 19 i appen.

### Datalager

Ett CRUD-kontrakt med utbytbara adaptrar. **Vyerna vet aldrig var datan kommer
ifrån**, så källan är ett byte av en rad vid uppstarten: JSON i repot i dag,
Firestore i morgon, SQL bakom ett API sedan.

| | |
|---|---|
| `createDataSource(adapter)` | tar en adapter, vägrar en som saknar en operation |
| `createMemorySource(start)` | allt i minnet. Tester, utveckling, och innan källan bestämts |
| `createJsonSource({ bas })` | läser JSON-filer över HTTP. Läsbar, inte skrivbar |
| `applyQuery(rows, query)` | filtrering, sortering och gräns för adaptrar som håller allt i minnet. `where` är likhet, `innehaller` (0.34.0) är ett listfält som innehåller värdet, högst ett per fråga |
| `OPERATIONS` | `read`, `list`, `create`, `update`, `remove`. `subscribe` är frivillig och står inte här |
| `createFirestoreSource({ db, sdk })` | Firestore. SDK:n skickas in, ramverket importerar den aldrig |
| `createPostgresSource({ query })` | Postgres, till exempel Cloud SQL. Appen skickar in en funktion som kör frågan |
| `createHttpSource({ basUrl, getToken?, load?, headers? })` | **ett eget API över HTTP, alltså REST.** Kontraktets fem operationer ÄR CRUD, så översättningen är en rad var, och vilken databas som står bakom API:et syns inte här. ⛔ `fetch` **kastar inte på 404 eller 500**, bara när anropet aldrig kom fram: den som skriver `await (await fetch(u)).json()` får serverns felsida parsad som data. Därför kontrolleras `res.ok` på varje operation, så kontraktets regel 2 håller. ⛔ **404 betyder olika saker för olika operationer**: på `read` är det `null` ("finns inte", regel 3), på `update` och `remove` är det ett fel, eftersom någon bad om en ändring av något som inte finns. ⛔ Felet bär `status`, så appen kan skilja 401 (logga in igen) från 500 (försök senare) utan att matcha på text. ⛔ Ett 200-svar som inte är JSON är ett fel, för en proxy eller ett inloggningsskal svarar 200 med HTML och en tyst `{}` hade blivit "inga poster". ⛔ Styrparametrarna heter `_sort`, `_order` och `_limit`: en samling med ett fält som heter `sortBy` hade annars krockat, och symptomet är inte ett fel utan en lista som ibland inte lyder. ⛔ Token hämtas **per anrop**, aldrig en gång vid uppstart, för en token som gick ut medan appen stod öppen ser ut som att allt slutade fungera av sig självt. ⛔ **Ingen `subscribe`**, med flit (CP 2026-09-22): ett REST-API kan inte pusha, och `useLiveCollection` rapporterar då `realtime: false` i stället för att en pollingloop låtsas. ⛔ GraphQL är en **annan adapter**, inte ett läge här: den har en endpoint och ett frågedokument, och vilka fält som hämtas är appens beslut |
| `createRoutingSource({ fallback, routes })` | **väljer källa per samling.** Doktrinen är två databaser parallellt för olika ändamål, och den fördelningen går per samling, inte per app. Kräver en `fallback`, så en glömd rutt blir "allt annat bor här" i stället för ett fel som dyker upp först den dag någon öppnar just den vyn. Kontrollerar varje rutt vid uppstart. ⛔ Realtid blir en fråga per samling: `canSubscribe(collectionName)` svarar, `subscribe` **kastar med samlingens namn** för en som inte kan, och `useLiveCollection` frågar först och rapporterar `realtime: false`. Att exponera realtid bara när alla källor kan hade släckt den överallt för en enda långsam källa; att exponera den alltid hade gett en lyssnare som aldrig levererar, alltså en vy som väntar för alltid. ⛔ `updateIf` (0.76.3) skickas vidare på samma sätt: metoden finns när minst en källa har den, och anropet kastar med samlingens namn när just den källan saknar den. Utan vidarekopplingen hade `createMailSender` nekat den routande källan även när köns källa kan göra anspråket. `createNew` (0.80.1) skickas vidare likadant, för `createInvitationService` |
| `OpsDataProvider` | ger appen sin källa |
| `useDataSource`, `useCollection`, `useDocument` | React-sidan, med `loading`, `error` och `data` åtskilda |
| `useLiveCollection` | samma som `useCollection`, men strömmande när källan kan. Se realtidsstycket nedan |

Fem regler gör kontraktet värt något:

1. **Allt är asynkront**, även minnesadaptern. Kontraktet får inte avslöja hur
   snabb källan råkar vara, för då skrivs anropsställen som går sönder vid byte.
2. **Fel kastas, de returneras aldrig som tomhet.** `fetch` kastar inte på 500,
   så utan den regeln visar appen "inga träffar" när den inte kunde fråga.
3. **`read` ger `null` för "finns inte", vilket inte är ett fel.** Skillnaden mot
   "kunde inte fråga" måste gå att hantera olika.
4. **Varje post har ett `id`.** Utan en gemensam nyckel kan delad kod inte veta
   vad som identifierar en rad.
5. **`subscribe` är frivillig.** Realtid är en egenskap hos källan, inte hos
   kontraktet. En JSON-fil i repot kan inte pusha, och att kräva metoden hade
   tvingat varje adapter att ljuga: antingen med en pollingloop som låtsas vara
   en ström, eller med en metod som kastar och därmed inte går att anropa.

⛔ **Ingen realtid som default, med avsikt.** Ett arbetsverktyg
behöver färsk data när man tittar på det, inte data som strömmar in medan man
läser. `useCollection` hämtar en gång och om på `update()`.

**Läscachen.** `useCollection` och `useDocument` läser genom en cache per källa
(`src/data/readCache.js`, bolag-ops #256): en läsning per unik fråga, delad
mellan hookar och behållen över ommontering, utan tidsgräns.

⛔ **En skrivning glömmer det den ändrar (#699).** `createDataSource` lindar
källans skrivningar (`create`, `update`, `remove`, `batch`, `updateIf`,
`createNew`), och när en av dem är klar läses dokumentet och varje listning av
samlingen från källan nästa gång, oavsett genom vilket omslag (`medAktivGrupp`,
en routande källa) skrivningen eller läsningen går. Före det visade Bokföring
"ingen bank vald" efter att valet sparats i Inställningar, tills sidan laddades
om (cllp/lifehub.app#863).

En skrivning som inte går genom en källa, som en callable i appens functions,
ser ingen källa. Anropa då `glomLasningar(samling, id)` när anropet svarat:

```js
await sparaInstallning({ groupId, val }); // en callable, utanför källan
glomLasningar("groups", groupId);             // nästa useDocument("groups", groupId) läser om
```

Utan `id` blir varje dokument i samlingen inaktuellt. ⛔ En vy som är monterad
när skrivningen sker hämtar inte om av sig själv: glömskan gäller nästa läsning,
alltså nästa montering eller `update()`. ⛔ En källa som inte byggts med
`createDataSource` (eller en av adaptrarna) får ingen glömska, och en fryst
adapter nekas av `createDataSource` i stället för att tyst sakna den.

⛔ **`useLiveCollection` är undantaget, och det är en egen hook och inte en flagga.**
En inkorg är motsatsen till en rapport: den finns för att något ska dyka upp i
den medan man tittar. Men en flagga i ett optionsobjekt kan komma från en spread,
en konstant eller en prop, och då står valet inte längre i vyn som läser datan.
Ett eget namn måste skrivas ut på anropsstället, syns i en diff, och går att
räkna: `grep useLiveCollection` svarar exakt vilka ytor som strömmar.

Hooken returnerar `realtime: boolean`. Källor som inte kan prenumerera hämtar en
gång och säger det, i stället för att falla tillbaka i tysthet. **Den tysta
tillbakafallningen vore det farliga:** en app som tror sig ha realtid och inte har
det ser exakt likadan ut som en som har det, ända tills någon undrar varför en
post aldrig dök upp. Ett fel man bara kan misstänka, aldrig se.

`update()` startar om prenumerationen i stället för att hämta vid sidan av,
eftersom Firestore inte återansluter av sig själv efter ett avvisat lyssnande.

⛔ Den regel som avgör om datalagret är värt något är inte kontraktet utan
`check-data-layer`: **en databas-SDK får bara importeras i en adapter.** Alla
bygger ett datalager, och nästan alla får det förstört på samma sätt, nämligen
att en enda vy anropar något källspecifikt "bara den här gången".

### Inloggning och profil

⛔ **Avsnittet hette "Inloggning och roller" till 2026-09-27.** Det bytte namn
när profilen kom (#138), eftersom rollen inte längre är det enda inloggningen
ger: den ger också en rad i `users/{uid}` som personen själv äger.


Google Auth via Firebase, med samma mönster som datalagret: **ramverket
importerar ingen auth-SDK**, appen skickar in den.

| | |
|---|---|
| `createGoogleAuth({ auth, sdk, fetchProfile, emailLinkRedirectUrl })` | Google, PLUS Apple/e-postlänk/lösenord som VALFRIA förmågor (#164, korrigering B), se nedan. `fetchProfile` läser appens egen användarlista och ger `role` |
| `createAuth(adapter)` | för en egen inloggning. Normaliserar en adapter till FÖRMÅGOR: `signOut`+`subscribe` krävs, resten (`signInWithGoogle`, där `signIn` fungerar fortfarande bakåtkompatibelt, `signInWithApple`, `sendEmailLink`, `completeEmailLink`, `signInWithPassword`, `createAccount`, `resetPassword`) är valfria funktioner |
| `OpsAuthProvider`, `useOpsAuth` | inloggat konto: `user`, `loading`, `error`, `auth` (den normaliserade förmågelistan), `signOut`, `clearError` |
| `OpsAuthGate` | ritar `OpsInloggning` (se nedan) i utloggat läge, sitt innehåll för den som är inloggad och har rätt roll |
| `OpsInloggning` | `auth` (krävs, från `createAuth`/`createGoogleAuth`), `namn` (0.31.0, märkets rad 1, förval "OPS HUB"), `rubrik`, `etikett`, `viskning`, `lankar` [{label, href}], `appVersion`, `sprak`, `onSprak`, `fel`, `onRensaFel`. ⛔ **#164, KORRIGERING B, EXAKT FORM UR EN SKÄRMBILD AV SESSIONSTUDIO**: helskärm, `OpsBrand storlek="stor"` (0.31.0: text, rad 1 32 px) med `etikett` som rad 2 och `viskning` under, ett kort (`--radius-card`) med en Swe/Eng-pill, EN leverantörsrad per förmåga `auth` faktiskt har (ingen gissning, ingen rad utan sin förmåga), en "ELLER"-avdelare bara när det finns fler än en väg in, en primär pill till lösenordsformuläret, en sekundär pill "Skapa konto" (bara med `createAccount`), en textlänk till e-postlänksflödet (bara med `sendEmailLink`), och en sidfot med `lankar` + `appVersion` på samma rad |

Rollen kommer **aldrig** från Google. Google svarar på vem någon är, inte på vad
hen får göra. Rollen läses ur appens egen användarlista, alltså ett dokument per
användare via datalagret.

⛔ **`OpsAuthGate` är inte säkerhet.** Den bestämmer vad som RENDERAS, ingenting
om vad som går att läsa eller skriva. Vem som helst kan öppna utvecklarverktygen
och fråga databasen direkt. Skyddet måste ligga där datan bor: i
Firestore-reglerna eller i API:et framför Postgres. Att tro något annat är exakt
så läckor uppstår.

⛔ Misslyckas profiluppslagningen loggas användaren in **utan** roll, inte in med
en gissad. Ett fel i en uppslagning får aldrig ge mer behörighet än en som
lyckades.


#### Profilen och utloggningen

| | |
|---|---|
| `sakerstallAnvandare({ kalla, inloggad })` | läser `users/{uid}` och skapar raden **bara om den saknas**. Svarar `{ anvandare, skapad }` |
| `sparaInstallningar({ kalla, anvandare, andring, tillatnaPlattformar })` | skriver **allt personen själv äger**: `sprak`, `tema`, `namn`, `telefon`, `stad`, `presentation`, `lankar`, `bild`, `bildSokvag` (#156, `PERSONFALT`). Avvisar allt annat: e-posten är identiteten och kommer ur inloggningen, `id` är nyckeln. `tillatnaPlattformar` vidarebefordras till `byggAnvandare` för `lankar` |
| `andringen(anvandare, utkast, falt?)`, `PROFILENS_FALT` | vad som skiljer utkastet från den sparade raden, över ALLA `PERSONFALT`. Beslutet ligger utanför vyn, se noten nedan. `lankar` jämförs som värde (`JSON.stringify`), inte som referens. Med `falt` (cllp/lifehub.app#786): bara de fält i listan som ändrats, och `utanBild` får stå där (`PROFILENS_FALT`); ett okänt namn kastar |
| `MAX_PRESENTATION` | 500. Taket `byggAnvandare` avvisar en längre presentation mot |
| `BILDTYPER` | (0.297.0) `["image/jpeg", "image/png", "image/webp", "image/gif"]`. Bildtyperna en profilbild och en gruppbild får ha, aldrig SVG. Lagringsreglerna, väljarnas `accept` och profilens kontroll före uppladdningen läser listan |
| `OpsProfil` | vyn, byggd med `OpsSectionLabel`, `OpsChip` och `OpsCard` (#156, #164, mätt mot SessionStudios `ProfileView.jsx`): huvud med stor avatar, namn, e-post och en valfri `props.roll`-pill ("Studio Admin", appens ord). **Profilbild** (uppladdning/borttagning/återställning, se `props.lagring` nedan, PLUS "Välj standardikon" och "Färg", se nedan), **Personuppgifter** (namn, telefon, stad, presentation), **Länkar** (plattform ur `props.plattformar` + url), språk (inte utseende och inte Logga ut: temaknappen i headern och menyns Logga ut är de enda platserna, #202), och mina grupper med roll. `props.children` ritas SIST, efter Länkar och före Spara: appens EGNA sektioner (SessionStudios kreativa profil, disciplin/roll/instrument, hör dit och INTE hit, se filhuvudet). ⛔ **BILDUPPLADDNINGEN SPARAS DIREKT, INTE BAKOM "SPARA"**: en uppladdning är redan en färdig handling. Samma sak för ikon-, färg- och "Använd initialer"-valen. Utan `props.lagring` (en `StorageSource`, se Lagring nedan) döljs bara UPPLADDNINGEN ("Byt"): ikon, färg, Ta bort och Använd initialer skriver bara `users/{uid}` (`ikon`+`farg`, två strängar ur `PROFILIKONER`/`PROFILFARGER` i `grupp.js`) och kräver INGEN Storage, så profilbilden fungerar i en app utan Storage konfigurerad (#164). **Märket (cllp/lifehub.app#786):** gruppens väljare i personens form (`OpsGruppmarkeValjare` med `person`): tolv kulörer, reglaget för alla 360, återställning till kulören ur id:t och ikonkatalogen, utan förslag ur namnet och utan egna initialer. Utan `props.falt` sparas ikon och färg direkt, som förut; med `falt` står de i utkastet och sparas med Spara (ett reglage hade gett en sparning per steg mot ett kontos tak). Ett nej från `onSpara` står med `role="alert"` vid Spara (`props.sparaFelText`, annars ett förval), och utkastet står kvar. Utkastet bär bara det personen ändrat: orörda fält följer `anvandare`, och en annan `anvandare.id` tömmer det. **`props.falt`** (#786): bara de fälten ritas, och Spara skickar bara de av dem som ändrats; utelämnad skickas hela raden som förut. **`props.utanBild`** (#786, sant eller falskt, utan `lagring`): bilden är inloggningens (`inloggningsBild`), och bildraden är EN knapp, "Visa inte bilden" eller "Visa bilden", som Spara skickar som `utanBild`; varken Ta bort eller Återställ. **`props.telefonHint`** följer språket. **Kontoläget (0.53.0, lifehub.app#32):** `props.konto={{ href }}` när personen ägs av ett konto utanför appen. Då ritas personen skrivskyddad med länken "Ändra i Mitt konto", utan fält och utan Spara; grupperna och `children` står kvar. Reglerna följer med: `regelfragment(namn, { kontoAgerPersonen: true })` låter klienten bara ändra `tema` i sin `users`-rad och aldrig skapa den, eftersom raden då är en spegel som appens server skriver. **Life Hub-kontot (0.229.0, cllp/lifehub.identity#178):** `props.kontoUrl` och `props.raderaKontoUrl` (båda https, appens adresser; ramverket känner aldrig Identitys) med `onSpara`: hubben visar kontot och ändrar det inte. Kortet med bild, namn, e-post och roll, språkväxlaren SV/EN (`OpsSegmented`) till höger om namnet som sparar `{ sprak }` direkt, knappen "Ditt Life Hub-konto ↗" med raden "Namn, bild, inloggning och kopplingar ändras i ditt Life Hub-konto på {värdnamnet}.", märket `OpsByLifeHub`, en tyst länk "Radera kontot" (Apple 5.1.1(v)) och grupperna under "I den här hubben". **Dina hubbar (0.289.0):** med två hubbar eller fler i skalets `hubbar` (eller `props.hubbar` utan skal) står avsnittet "Dina hubbar" före grupperna, i alla lägen. ⛔ Den tidigare redigerbara formen `konto={{ sakerhetHref, raderaHref, nycklarHref }}` kastar sedan 0.229.0, och `kontoUrl` ihop med `konto.href` kastar |
⛔ **DET FINNS INGEN EGEN `<OpsMeny>` LÄNGRE** (#164, ANDRA GRANSKNINGEN, rättat från "korrigering A"). Den hade sin EGEN hamburgare i `anvandare`-facket, bredvid `OpsAppShell`s egen, alltså TVÅ hamburgare i samma toppräcke: en som öppnade navigeringens överflöd och en som öppnade menyn. SessionStudio har EN. Menyn är nu `OpsAppShell props.meny` (se ovan) och `OpsBottomNav props.meny`, ritad i skalets EGEN hamburgare. `src/components/OpsMeny.jsx` finns kvar som DELADE byggstenar internt (radvalidering, `OpsPanelRow`-rendering, Logga ut + versionsraderna), men exporteras inte från `src/index.js`.

⛔ **RADEN SKAPAS VID FÖRSTA INLOGGNINGEN OCH BARA DÅ.** Språk och tema bor i
databasen för att följa personen mellan enheter. Skrevs raden vid varje
inloggning skulle inloggningens uppgifter skriva över dem: du byter till mörkt
läge på telefonen, loggar in på datorn, och telefonen är ljus igen nästa gång.
Det felet ser inte ut som ett fel, det ser ut som att appen inte minns.

⛔ **NAMN OCH BILD UPPDATERAS INTE AV INLOGGNINGEN**, men är sedan #156
redigerbara AV PERSONEN SJÄLV, via `sparaInstallningar`. Frestande att låta
inloggningen skriva över dem, eftersom de kommer därifrån: men då är raden
inte längre personens egen, och den som redigerar sitt namn i appen får det
överskrivet nästa inloggning utan att något säger till.

⛔ **EN NAMN- ELLER BILDÄNDRING NÅR INTE AUTOMATISKT MEDLEMSLISTORNA.**
`sparaInstallningar` skriver bara `users/{uid}`. `memberships` bär
denormaliserade kopior av namn och bild (#138) och skrivs aldrig av en klient
(#136, `allow write: if false`). Appen som vill hålla dem i takt anropar
EFTERÅT en server-callable byggd på `uppdateraProfil`
(`ops-framework/node`, se Nodsidan), som skriver `users` OCH alla
medlemskap för uid i samma steg.

⛔ **ETT TOMT NAMN FYLLS (0.40.1, #218).** `sakerstallAnvandare` fyller ett TOMT `users.namn` på en befintlig rad när inloggningen
nu bär ett (ett ifyllt namn skrivs aldrig över), och `skapaGrupp` och `accepteraInbjudningar` tar emot inloggningens `namn` som
reserv när profilen saknar ett, så ett medlemskap skrivs aldrig utan namn när ett fanns. Redan skrivna medlemskap utan namn rättas av
`bakfyllMedlemsnamn` (Nodsidan).

⛔ **IDENTITETEN HAR ETT EGET FACK I SKALET**, `OpsAppShell props.anvandare`,
sist i klustret efter `actions` och före hamburgaren. Inte en `action` bland
andra: klarkriteriet säger "samma plats i varje app", och en fri slot hamnar
till vänster i en app och i en hamburgare i nästa.

⛔ **#164, ANDRA GRANSKNINGEN: AVATAREN ÄR ENSAM I FACKET, MENYN LIGGER I
SKALETS EGEN HAMBURGARE.** Mätt mot en skärmbild av SessionStudio (CP
2026-09-28, 17:55): avataren i toppraden är en direktlänk till profilen med
skärmläsarnamnet "Min profil", utan meny. Menyn ("Meny") öppnas av SAMMA
hamburgare som navigeringens överflöd, aldrig av avataren och aldrig av en
andra hamburgare bredvid den. Ett tidigare försök (`<OpsMeny>` med sin EGEN
`Popover.Trigger` i `anvandare`-facket) gav SessionStudio en extra hamburgare
den inte har, och rättades. Facket bär bara identiteten:

```jsx
<OpsAppShell
  brand={<OpsBrand undertext="Bolag Ops" />}
  nav={nav}
  activeHref={activeHref}
  anvandare={
    <OpsIconLink
      href="/profil"
      icon={<OpsIdentity name={anvandare.namn} seed={anvandare.id} imageUrl={anvandare.bild} size="sm" />}
      label="Min profil"
    />
  }
  meny={{ onLoggaUt: loggaUt, sektioner, appVersion: "bolag-ops v1.4.2" }}
>
  {children}
</OpsAppShell>
```

⛔ **#166: EN SEKTIONSRAD KAN ÖPPNA EN `undervy`, I SAMMA PANEL.** Mätt mot en
skärmbild av SessionStudio (CP 2026-09-28, 22:32): tryck på "Aktivitet" byter
menyns innehåll PÅ PLATS, huvudet blir en tillbakapil + "Aktivitet" som ny
rubrik, listan ritas där menyn nyss var. En tidigare version av `OpsActivityButton`
(`renderTrigger={false}` bakom en menyrad) löste inte det: den lämnade en
osynlig ankarknapp i `actions` och öppnade sin EGEN, lösa popover mitt i
toppraden, avskuren från menyn. `undervy` löser det rätt, utan `OpsActivityButton`:

```jsx
meny={{
  onLoggaUt: loggaUt,
  sektioner: [
    [
      {
        key: "aktivitet",
        etikett: "Aktivitet",
        ikon: <KlockIkon />,
        badge: olasta,
        undervy: <OpsActivityList entries={aktivitet} lasning={lasning} onOpen={las} />,
        undervyAction: <OpsActivityListActions onClear={rensaAktivitet} />,
      },
    ],
  ],
}}
```

En rad med `undervy` ritas ALLTID med chevron (sätts automatiskt, skriv aldrig
`chevron` för hand: det kastar utan `undervy`, se `MenyRad` i `OpsMeny.jsx`).
`href` och `undervy` kan inte kombineras: en rad lämnar appen eller stannar i
panelen, aldrig båda. Stängs menyn nollställs undervyn, så nästa öppning visar
roten. `OpsActivityButton` finns kvar, för en app UTAN `meny`: har skalet en
meny är `undervy` vägen, inte en andra, egen panel bakom en dold knapp.

⛔ **BESLUTET OM VAD SOM ÄNDRATS LIGGER I `andringen`, INTE I VYN.** `OpsSelect`
är en Radix Select, alltså ingen `<select>`, och går inte att driva med
`fireEvent.change` i jsdom. Ett prov som försökte stod grönt på
`not.toHaveBeenCalled` medan ingenting alls hade hänt. Logiken flyttades dit ett
prov kan se den, i stället för att få ett prov som inte kan faila.

### Typer

Ramverket är JavaScript med JSDoc, inte TypeScript, men typerna **kontrolleras**
med `tsc --checkJs` och skickas med som `.d.ts`.

Följden för den som bygger en app: `variant="primary"` autocompletar, och
`variant="fancy"` blir rött **i editorn**, innan någon vakt hinner säga något.
Det stängda API:et blir alltså synligt där koden skrivs.

⛔ Otypkontrollerade JSDoc-typer är kommentarer, och kommentarer glider från
koden. När kontrollen slogs på hittade den fem fel på en gång, varav två var
riktiga latenta buggar: ett uppslag som kunde ge `undefined` och tyst rendera ett
element utan bakgrundsfärg, och ett formateringsval som inte längre
typkontrollerades.

### Hjälpare

| | |
|---|---|
| `formatCurrency`, `formatNumber`, `formatPercent` | svensk formatering via `Intl`. `formatCurrency(x, { decimals: "auto" })` visar ören bara när de finns |
| `formatTime`, `formatNar` | (lifehub.app#1840) klockslaget, och "i dag 14:05", "i går 21:30", annars "8 nov 09:10". `formatNar(v, { utanIdag: true })` ger bara klockslaget för i dag |
| `formatNarHandelse`, `formatOmDagar` | (lifehub.app#1840) "Måndag 12 oktober, 18:00-21:00" för en händelse, och "I dag", "Om 3 dagar", "Pågår" för en räkning av dagar |
| `FASTA_ORD` | (lifehub.app#1840) Lägg till, Ta bort, Spara, Klar, Ändra, Avbryt, Stäng, Tillbaka, Kopierat, på båda språken. Hämta dem ur listan i stället för att skriva dem igen |
| `formatDate` | rena datum visas som rätt dag, inte dagen innan. För det som är PLANERAT: en deadline, en milstolpe, en heldag |
| `formatDateTime` | (0.194.0) tidsstämpeln för allt som HAR HÄNT: "2026-11-06 13:42", samma form på svenska och engelska, i svensk tid (`STANDARD_TIDSZON`) om appen inte ger `tidszon`. Ett rent datum ("2026-11-06") förblir ett datum och blir aldrig "00:00". Tar `Date`, millisekunder, ISO-sträng och Firestore-`Timestamp`. Ramverkets enda form för skapad, ändrad, kommenterad och loggad; appen ska använda samma |
| `formatDagOchKlockslag` | (0.117.0 exporterad) "18 okt 00:47": dag, kort månad och klockslag i lokal tidszon. Kvar för rubriker som "Anteckning 18 okt 00:47"; en tidsstämpel på en rad är `formatDateTime` |
| `formatRelativeDate` | ålder i ord, räknad i kalenderdagar: 23:50 i går är "i går" klockan 00:10, inte "i dag" |
| `getTheme`, `setTheme`, `initTheme` | ljust, mörkt, följ systemet |
| `getTextstorlek`, `setTextstorlek`, `initTextstorlek`, `TEXTSTORLEKAR`, `TEXTSKALOR`, `FORVALD_TEXTSTORLEK` | textstorleken (`liten` 1, `mellan` 1,15 och förvalet, `stor` 1,3, sedan cllp/lifehub.app#1350) som `<html data-textstorlek>`. Rollerna i tokens.css räknas med `--textskala`, så ingen komponent rörs. `initTextstorlek()` vid uppstart, bredvid `initTheme()` |
| `identityTone`, `initials`, `IDENTITY_TONE_COUNT` | deterministisk ton och initialer som inte klipper tecken |
| `urgency`, `splitTodayUpcoming` | härleder hur bråttom en händelse är ur dagar kvar, och delar en lista i Idag och Kommande. Försenat ligger i Idag, odaterat i Kommande. |
| `tidsgrupper`, `TIDSGRUPPER` | (0.321.0, lifehub.app#1240) delar en lista under Försenat, Idag, I morgon, Denna vecka (resten av veckan måndag till söndag), Senare och Utan datum, ur samma fakta som `urgency`. Används av `OpsEventList tidsrubriker`. |
| `daysBetween`, `daysUntil` | kalenderdagar, inte dygn: 23.59 i kväll och 00.01 i morgon är en dag isär, och sommartidsskiftet finns inte att drabbas av. `daysUntil` svarar `null` på ett oläsligt datum och aldrig `0`, eftersom `0` betyder "idag" i hela kedjan och ett trasigt fält annars hamnar överst med full brådska |
| `dateKey`, `todayKey` | `YYYY-MM-DD` ur år/månad/dag respektive ur en `Date`, i LOKAL tid. ⛔ Inte `toISOString()`: den går via UTC, så 01.30 den 5:e blir "den 4:e" i svensk sommartid, och kalendern ramar in fel dag som idag mellan midnatt och två på natten |
| `rullriktning` | åt vilket håll man ska rulla för att nå ett element som lämnat rutan, som `"upp"` eller `"ner"`. ⛔ Jämför ÖVERKANT mot överkant: `IntersectionObserver` svarar i samma ögonblick som tröskeln korsas, så en jämförelse mot elementets nederkant är hårfin på just den pixeln och svarade «ner» nästan alltid |
| `monthGrid`, `months`, `perDay` | månadens rutor radvis med `null` före den 1:a (måndag är kolumn noll), månaderna kring en utgångspunkt, och posterna grupperade per datum. ⛔ Ren räkning utan JSX: att den 1 oktober 2026 är en torsdag är ett faktum om kalendern och inte om en komponent |
| `collectEvents` | slår ihop flera källors färdiga `OpsEvent`-listor till en läsordning: närmast först, odaterat sist, och inom samma dag det appens `ordning` sätter först. En rad med `snarast: true` (0.78.1) ligger efter andra rader med samma `daysLeft`. Mappningarna äger appen, sorteringen ramverket. ⛔ Odaterat sist är ett påstående: `null` är mindre än varje tal, så en naiv sortering lägger allt utan dag överst, precis framför det som brinner, och listan ser fortfarande sorterad ut |
| `readCaseFlow` | läser en ärende-ögonblicksbild och svarar med **tre** utfall, inte två: inget flöde ännu (inte ett fel, källan har inte svarat), flöde med noll poster (ett giltigt svar), och oläsligt flöde (ett fel med en orsak). ⛔ Den vanliga raden `(f && Array.isArray(f.items) && f.items) \|\| []` gör det tredje till det andra: ett trasigt flöde blir en tom lista, och vyn säger "allt klart" när sanningen är "det gick inte att läsa" |
| `splitMarkdown`, `splitInline` | delar markdown i block respektive en rad i text, fet text, kod och länkar. Rena funktioner, så de går att prova utan att rendera. ⛔ Gissar aldrig en länk ur "#183" och släpper aldrig igenom `javascript:`: en gissad länk ser likadan ut som en riktig ända tills någon klickar |
| `createPromptSource` | appens väg ut till en modell, som `createDataSource` är till en databas. Kontraktet är `{ prompt, context }` in och `{ text, tokens }` ut, utan ett enda leverantörsord. ⛔ Ett tomt svar KASTAR i stället för att rita en tom yta: skillnaden mot "anropet gick sönder" är skillnaden mellan att fråga igen och att ge upp |
| `isImage`, `isAudio`, `sizeText`, `attachmentSize` | för att VISA en sparad bilaga. `attachmentSize` räknar tillbaka från lagrade tecken till en ungefärlig filstorlek, och får den bilagans `dataUrl` som andra argument blir storleken exakt (#524), så base64-faktorn inte hamnar som en magisk 1,4 i varje app som visar en bilaga. `isImage` och `isAudio` tar MIME-typen och inte filen, så samma fråga går att ställa om en fil man just valt och om en bilaga man läst ur en databas. ⛔ Själva inläsningen exporteras inte: en app som läser filer förbi `OpsFilePicker` har skaffat ett andra ställe som bestämmer vad som ryms |
| `arHeic`, `heicTillJpeg`, `HEIC_TYPER`, `HEIC_MAX_PUNKTER`, `HEIC_AVKODAREN_SAKNAS` | (#572) iPhonens bildformat. `arHeic(fil)` säger om en fil är en HEIC eller HEIF: typen avgör (`HEIC_TYPER`), och vid tom typ eller `application/octet-stream` ändelsen `.heic`/`.heif`. `heicTillJpeg(fil, { kvalitet? })` ger en `Blob` av typen `image/jpeg` i full storlek upp till `HEIC_MAX_PUNKTER` (4096 x 4096, samma form), eller `null` när bilden inte gick att läsa. Webbläsaren prövas först (Safari kan), annars läses bilden av libheif (`libheif-js` 1.23.5, LGPL-3.0, ett beroende till ramverket), som hämtas som en egen bit först då och aldrig ligger i startfilen. Kastar bara när avkodaren inte gick att hämta (`fel.code === HEIC_AVKODAREN_SAKNAS`). `readAttachment` (`OpsFilePicker`, chatten, kommentarerna och bilden i en anteckning) använder samma avkodning, så en HEIC blir en JPEG också i Chrome och Firefox. ⛔ Har appen en `script-src` i sin Content-Security-Policy behövs `'wasm-unsafe-eval'` för avkodaren. ⛔ Formuläret Ny, Fil och ett släpp i Biblioteket nekar ännu en HEIC (nästa skiva av #572) |
| `MISSING` | vad som visas när ett värde saknas. Aldrig `0`, som är ett påstående om datan |
| `NUMBER_SPACE` | strippar det mellanslag `Intl` stoppar i tal. Vilket tecken det är beror på Node-versionen, så det får aldrig hårdkodas |

### Vad appen måste mata in

Ramverket vet ingenting om verksamheten. Allt det behöver veta kommer in genom en
`create*`-fabrik vid uppstart, och det här är hela listan.

| Fabrik | Appen måste skicka | Appen kan skicka |
|---|---|---|
| `createCaseModel` | `kinds`, `priorities`, `baseLabel` | `maxTitle`. Per sort: `requirements`, `extraFields` |
| `createCaseMirror` (nodsidan) | `owner`, `repo`, `label` | `summary`, `extraFields`, `fetcher` |
| `byggSkapare` | `{ uid, namn, typ, kalla }` | **vem som skapade en post**, som fyra fält i stället för en fri sträng. ⛔ Fältet bar tidigare en e-postadress, och en adress går inte att kontrollera i en Firestore-regel: regeln har bara `request.auth.uid` att jämföra med, så länge fältet är en sträng är det ett PÅSTÅENDE. ⛔ `typ` (`manniska`, `agent`, `okand`) härleds ALDRIG ur `uid`: en agent kan ha ett eget konto och en människa kan skrivas in av ett importskript, så ett fält som ibland gissar är sämre än ett som alltid frågar. ⛔ Kastar på en okänd typ, eftersom ett stavfel som `"människa"` annars ligger i databasen och matchar ingenting. ⛔ Tomt `uid` blir `null` och inte `""`, för en regel som råkar jämföra två tomma strängar svarar sant ⛔ **(0.135.0, lifehub.app#409) Ett valfritt `via: { nyckelId, namn }`** betyder "skrivet av en personlig API-nyckel för den här personen": `uid` och `namn` är personens, `typ` är `manniska`, och `via` är nyckeln. `nyckelId` är gemena hexsiffror, högst `MAX_NYCKELID` (64) tecken, `namn` högst `MAX_SKAPARNAMN`. Kastar på fel form, på ett okänt fält i `via` och på ett `via` utan `uid`. Utan `via` är resultatet exakt de fyra fälten. ⛔ **`via` skrivs bara av servern (Admin SDK).** `SKAPARFALT` har medvetet inte `via`: den listan är härledd in i regelfragmentens `hasOnly`, så ett fält som lades dit öppnade varje regel för en klient. `SKAPARFALT_SERVER` är listan plus `via` och är för kod som går förbi reglerna |
| `laesSkapare` | ett värde ur databasen | läser fältet **oavsett form** och svarar alltid med den nya. ⛔ Finns för migreringsordningen: läsaren måste tåla den gamla strängen INNAN skrivaren byter, annars visar varje vy tomt för varje omigrerat dokument i samma sekund. ⛔ En gammal sträng blir `okand` och inte `manniska`, eftersom `"ops-agent"` skrevs i samma fält som e-postadresserna. ⛔ Kastar ALDRIG: läsaren körs i en vy, och en vy som kastar på en trasig rad tar ned hela listan ⛔ **(0.135.0)** Tar med `via` när det har ett namn och tappar det annars, utan att kasta (`nyckelId` krävs inte här: läsaren ritar ett namn, och en vy som vägrade rita "via Byggagent" för ett skadat id hade dolt att raden kom från en nyckel) |
| `skaparensNamn` | ett värde ur databasen, och språket | det som ska stå i en vy. ⛔ Ger tom sträng och aldrig uid:t eller en bit av det (0.40.1, #218): ett uid är 28 tecken utan mening för en människa. ⛔ Ger tom sträng och aldrig ordet "okänd": vad tomheten ska heta är vyns beslut. ⛔ **(0.135.0) Med ett `via` ger den "Miranda via Byggagent"**, och `sprak` (`"sv"` eller `"en"`, förval svenska) väljer ordet "via" ur textlagret (`ORD_SKAPARE`). Tomt namn ger tomt svar även med `via`: en rad utan person säger inte vem |
| `namnMedVia` | `(namn, via, sprak?)` | **(0.135.0, lifehub.app#409) det enda stället som sätter ihop "Miranda via Byggagent".** För en vy som redan löst namnet själv (`personnamn`, medlemslistan, "Du") och bara ska lägga märket på: `namnMedVia(namn, rad.skapadAv?.via, sprak)`. `via` tolkas som `laesSkapare` tolkar det. ⛔ **`check:skaparnamn` blir röd om en vy ritar `skapadAv.namn` rakt av**, eftersom märket bara syns om varje vy ritar det |
| `byggVia`, `viaFel`, `VIAFALT`, `MAX_NYCKELID`, `ORD_SKAPARE` | `byggVia(via)`, `viaFel(via)` | **(0.135.0)** `viaFel` svarar med skälet som text eller `null` (för en server som vill ge den som skickade in nyckeln ett vänligt fel), `byggVia` kastar med samma skäl och svarar med den städade formen. `VIAFALT` är `["nyckelId", "namn"]`, `MAX_NYCKELID` är 64, och `ORD_SKAPARE` är ordboken (`via` på `sv` och `en`) |
| `arGammalForm` | ett värde ur databasen | om fältet fortfarande bär strängen. För bakfyllnaden, som ska vara omkörbar och kunna räknas till noll |
| `validateKatalog` | en lista kategorier | **katalogen valideras vid UPPSTART**, i samma form som `validateNav`. ⛔ Vid uppstart och inte vid användning: en trasig katalogpost som upptäcks när någon öppnar ett filter är ett fel i knäet på användaren, vid uppstart är det ett fel för den som ändrade. ⛔ Kastar på två kategorier med samma `id`, eftersom de ser ut som EN i varje vy och raderna som pekar på den andra ritas med den förstas namn och färg. ⛔ En tom katalog är tillåten: det är läget före seedningen, och ett fel där gör appen omöjlig att starta första gången |
| `byggKategori` | `{ id, namn, farg, ikon, fas, texter }` | en kategori. ⛔ `id` ändras ALDRIG och `namn` får ändras fritt, eftersom varje rad i databasen pekar på `id`: vore namnet nyckeln förlorar en omdöpning kopplingen till allt som skrivits. ⛔ `farg` är en PALETTPLATS ur `SLAGPLATSER`, aldrig hex: en hex i konfigurationen följer inte med när mörkt läge eller en ny identitet kommer. ⛔ `ikon` är ett namn ur en tillåtelselista appen skickar in, eftersom ett fritt namn blir en tom ruta i vyn den dag någon stavar fel. ⛔ `id` tillåter inte punkt, versal eller mellanslag: punkten blir en sökväg i en Firestore-regel. ⛔ **`farger: false` när kategorierna skiljs åt med IKON** (#121): paletten har tre platser, en mätt gräns, så en katalog med fler kategorier än så kan inte ge dem var sin, och en väljare som tvingar fram dubbletter är värre än ingen. ⛔ **`faser: false` gör den till en SORTKATALOG** (#119): `fas` avvisas då i stället för att krävas, och blir `null`. Fasen finns för att en vy ska kunna fråga om en RAD är klar, och i en sortkatalog (uppgift, påminnelse, kvitto) avgörs det av radens egen status och aldrig av dess sort. En fas som ändå skickas in avvisas, eftersom två kategorier i samma katalog som skiljer sig åt gör svaret omöjligt att lita på. ⛔ **Ett okänt fält AVVISAS, det slängs inte** (#117): före det byggde funktionen sju fält och kastade resten utan ett ljud, mätt på en kategori skriven med `lofte` och `titleHint` högst upp, och den som skrev fick en grön uppstart och en tom rad i vyn. ⛔ **`groupId` ÄR OBLIGATORISKT (0.33.0, #162)**: förvalet är `grupp: true`, och en kategori utan grupp kastar. Bara en MALL (appens standardvärden innan de seedats in i en grupp) och en MODULS kodkatalog säger `grupp: false`, och då avvisas `groupId` i stället. Före 0.33.0 var det tvärtom, och en ny väg som glömde flaggan var ogrupperad utan att något blev rött. `check-gruppnyckel` bygger en kategori utan grupp och kräver ett kast |
| `texten`, `texter`, `textnycklar` | kategorin, en nyckel | **kategorins fria texter, var och en ett `Namn`** (#117). En kategori behöver fler ord än ett namn: plural i filtret, singular på raden, en kort form i smala kontroller, och för inkorgens sorter nio hjälptexter var. ⛔ En påse och inte fasta fält, eftersom VILKA texter som behövs är appens fråga och inte ramverkets. ⛔ `textnycklar` till `validateKatalog` säger vilka katalogen KRÄVER, och utan det kravet är "texterna tappas inte i flytten" ett löfte utan vakt. **Sedan 0.130.0 gäller kravet appens STANDARDVÄRDEN (uppstart och seedning), inte det en människa lägger till:** `createCatalogSource.spara` och `las` kräver inte texterna, och inställningsvyn sparar en kategori med bara ett namn. En mall utan text är ett programfel hos utvecklaren; en kategori utan hjälptexter är ett val hos den som la till den, och `texten()` svarar då tom sträng så appens vy väljer vad som visas. ⛔ `texten` svarar tom sträng och kastar aldrig, eftersom den körs i en vy, samma val som `beteendet` |
| `FASER`, `AVSLUTADE_FASER`, `arAvslutad` | | **det fasta skelettet bakom det fria**: `ny`, `aktiv`, `vantar`, `klar`, `avskriven`. Faserna är ramverkets och går inte att lägga till, så en vy kan fråga "är den klar" utan att veta vad kategorin heter hos just den kunden. ⛔ `vantar` är inte `aktiv`: skillnaden är om det ligger på oss eller på någon annan, och det man väntar på ska inte skava som något man borde göra. ⛔ `avskriven` är inte `klar`: den ena betyder gjort, den andra att någon tagit ställning till att inget skulle göras |
| `valjbara`, `kategorin` | katalogen | att läsa den. ⛔ Arkiverade faller bort HÄR och inte i varje vy, annars glöms filtreringen i den fjärde vyn någon skriver. ⛔ Lika `ordning` sorteras på namnet, annars ligger raderna i den ordning databasen råkar svara och listan byter ordning mellan två laddningar. ⛔ `kategorin` svarar `null` och kastar aldrig: en rad kan peka på en kategori som arkiverats, och en vy som kastar där tar ned hela listan |
| `byggNamn`, `text` | `{ sv, en }` | **ett namn är två språk, aldrig en sträng**. ⛔ `byggNamn` kastar utan `sv`, eftersom svenskan är reserven för alla andra språk och ett namn utan den har ingenting att falla tillbaka på. ⛔ `text` tar emot en STRÄNG också, av exakt samma skäl som `laesSkapare` gör det: läsaren måste tåla båda formerna innan skrivarna byter. ⛔ `text` kastar aldrig, den svarar tom sträng, för en vy som kastar på ett trasigt namn tar ned hela listan |
### Grupper och medlemskap

Fas 2.5 i [#92](https://github.com/cllp/ops-framework/issues/92), beslutat av CP
2026-09-27. Ramverket äger fyra samlingar. Appen skickar in namnen, precis som
för katalogen, så en kund senare kan bli ett eget Firebase-projekt utan att
datamodellen ändras.

| Samling | Innehåll | Skrivs av |
|---|---|---|
| `users/{uid}` | `byggAnvandare`: namn, e-post (gemener, eller tom sträng när ingen adress är bevisad, 0.84.0, #316), bild, `sprak` ur `SPRAK`, `tema` ur `TEMAN`, och sedan #156: `telefon` (E.164 eller tom), `stad`, `presentation` (max `MAX_PRESENTATION`), `lankar` (`{ plattform, url }[]`, url https, plattform ur appens lista), `bildSokvag` | personen själv, bara sin egen rad |
| `groups/{gid}` | `byggGrupp`: namn `{ sv, en }`, `moduler[]`, `arkiverad`, `skapadAv`, och sedan 0.32.0 (#180) `farg` (ur `PROFILFARGER`), `ikon` (ur `GRUPPIKONER` eller `initialer:AB`), `bild` (lagringssökväg), `beskrivning` (max `MAX_GRUPPBESKRIVNING`), `ort` (max `MAX_GRUPPORT`), `epostsprak` (`sv`\|`en`), sedan 0.41.0 (#216) `externaDatakallor[]` (se nedan), och sedan 0.42.0 (#217) `typavvikelser[]` (ägarens dolda eller omdöpta modulbidrag, se [Modulernas typbidrag](#modulernas-typbidrag-0420-217)). Tomma strängar och inte utelämnade fält | ⛔ **admin** ändrar utseende och uppgifter (`ADMINGRUPPFALT`), **ägare** även `moduler`, `arkiverad`, `externaDatakallor` och `typavvikelser` (`AGARGRUPPFALT`), `id` och `skapadAv` ändrar ingen. Aldrig radering, arkivering |
| `memberships/{uid}_{gid}` | `byggMedlemskap`: `userId`, `groupId`, `roll` ur `ROLLER` (`agare`, `admin`, `medlem`), `typ` ur `MEDLEMSTYPER`, `status` ur `MEDLEMSSTATUS`, plus `namn` (utelämnat när det saknas, aldrig `""`), `bild` och sedan 0.234.0 `epost` (gemener, aldrig på en avslutad rad) | ⛔ **bara serversidan**. Sedan 0.32.0 LÄSER en aktiv medlem gruppens övriga medlemskap (medlemslistan), aldrig en annan grupps |
| `invitations/{id}` | `byggInbjudan`: e-post, gruppen, rollen, `status` ur `INBJUDNINGSSTATUS`, `skapadAv`, och sedan 0.32.0 (#180) `tokenHash` (SHA-256 i hex av engångskoden, eller tom sträng: koden lagras aldrig), `giltigTill` (ISO, `INBJUDNING_GILTIGHET_DAGAR` = 30 dagar), `skickad` (ISO eller tom), `antalSkickade` och sedan 0.234.0 `mejlId` (köns rad i appens `mejl` för det senaste brevet, en sträng eller `null`; saknas på äldre rader) | ⛔ **skapas bara av serversidan** (`bjudIn`), ägare och admin läser och kan återkalla (bara `status`). Flödet tas i [#137](https://github.com/cllp/ops-framework/issues/137), koden och utskicket i #180 (G3) |

⛔ **EXTERNA DATAKÄLLOR PÅ EN GRUPP (0.41.0, #216, design i #185).** `externaDatakallor` är en lista på gruppen: vilka externa tjänster gruppens ytor får hämta ur. I v1 bara GitHub. Ramverket läser ingenting ur den, den är konfigurationen en vy senare läser. Frånvarande eller `[]` är som förut.

```js
externaDatakallor: [
  { type: "github", repo: "cllp/bolag-ops", enabled: true, label: "Bolagets repo", credentialSecretId: "github-bolag" },
]
```

- **Posten:** `type` (ur `EXTERNTYPER`, i v1 `github`), `repo` (`ägare/namn`: bokstäver, siffror och `-` i ägaren, bokstäver, siffror, `.`, `_` och `-` i namnet, högst `MAX_EXTERNREPO` tecken, aldrig `.` eller `..` som namn), `enabled` (boolean), valfria `label` (högst `MAX_EXTERNLABEL` tecken) och `credentialSecretId` (1 till `MAX_EXTERNHEMLIGHET` tecken, bokstäver, siffror, `_` och `-`). Inga andra nycklar. Högst `MAX_EXTERNA` poster.
- ⛔ **`credentialSecretId` är ett NAMN på en hemlighet serversidan slår upp, aldrig en token.** Fältet läses av klienten och är läsbart för varje medlem i gruppen. Ett värde som ser ut som en GitHub-token (`ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `github_pat_`) avvisas av `byggExternaDatakallor` och av reglerna. Det är ett skyddsnät och ingen garanti: en token utan känt prefix går igenom, så ingen yta ska be om en token för att spara den här.
- **Ägaren skriver, en admin gör det inte** (`AGARGRUPPFALT`, inte `ADMINGRUPPFALT`): en datakälla avgör vad gruppens ytor kommer åt, som `moduler`. Valideringen gäller både `create` och `update` av gruppen, och `regelfragment()` härleder den ur samma listor och gränser som `byggExternaDatakallor` (`EXTERNTYPER`, `MAX_EXTERNA` med flera). Regler har ingen loop, så varje post rullas ut till `MAX_EXTERNA`. Appen regenererar sitt fragment med `check-regelfragment --skriv`.
- **⛔ En lista åt gången, och taket är 5 (0.42.1, #223).** `externaDatakallor` och `typavvikelser` skrivs aldrig i samma anrop: reglerna nekar en uppdatering som ändrar båda, och en ny grupp som bär poster i båda. Skälet är regelbudgeten på 1000 uttryck, som de två listorna delar, och ingen kombination av tak löser det. Varje lista valideras bara när den ändras, så en full lista som redan ligger på gruppen kostar ingenting när den andra skrivs. `MAX_EXTERNA` är 5 eftersom sex poster med både `label` och `credentialSecretId` är det mesta som går igenom (mätt), och fem lämnar en posts marginal.
- ⛔ **Namnet är ASCII med flit.** Ärendet bad om `externDatakällor`. Regelkompilatorn avvisar `data.externDatakällor` ("token recognition error at 'ä'") och `postgres.js` kräver ASCII-kolumnnamn, se 0.41.0 i `CHANGELOG.md`.

⛔ **EXAKT EN GRUPPNYCKEL PER RAD.** Varje rad bär `groupId`, ett värde, aldrig
en lista. Läsregeln blir ETT uppslag: finns `memberships/{uid}_{groupId}` med
status aktiv.

Skälet är mätt någon annanstans och dyrt: SessionStudio bar `invitedGroupIds` på
raderna, alltså delning inbakad i datamodellen, och varje regel, varje fråga och
varje vy fick bära "eller någon av de här". Det går inte att ta bort sedan,
eftersom datan redan har formen. **`check-gruppnyckel` vaktar raden**, och den
vakten är billig i dag och omöjlig att eftermontera.

⛔ **Sammanslagning är inte delning.** Att se flera gruppers rader i samma vy
([#139](https://github.com/cllp/ops-framework/issues/139)) görs med en fråga per
grupp och en hopslagning i ramverket. Ingen rad ändras, ingen regel ändras.

⛔ **`memberships` skrivs aldrig av klienten.** Den som kan skriva sitt eget
medlemskap kan ge sig själv rollen ägare i vilken grupp som helst vars id hen
gissar. Serversidan skriver, med Admin SDK, förbi reglerna. Samma beslut som
SessionStudio ADR-019, och det enda stället i modellen där en klient inte får
skriva sin egen rad.

⛔ **Nyckeln härleds med `medlemskapsId(userId, groupId)`, den skrivs inte för
hand.** Vore id fritt kunde samma person och grupp få två rader med olika roll,
och vilken som gäller avgörs då av vilken regeln råkar slå upp. Ett härlett id
gör unikheten till en egenskap hos nyckeln i stället för en kontroll någon måste
komma ihåg. Ett inskickat id som inte stämmer avvisas, det rättas inte.

⛔ **Avgränsaren är `MEDLEMSKAPSAVGRANSARE`, alltså `|`, och den är ETT värde
som både `medlemskapsId` och regelfragmentet läser.** Den var ett understreck
till [#152](https://github.com/cllp/ops-framework/issues/152), och `ID_FORM`
tillåter understreck i ett id. Avgränsaren var alltså ett lagligt tecken i båda
halvorna, och nyckeln var tvetydig: `"a_b" + "c"` och `"a" + "b_c"` gav båda
dokumentet `a_b_c`. Två medlemskap kollapsade till ett, och vilken roll som
gällde avgjordes av vem som skrev sist.

⛔ **Felet var av den tysta sorten.** Ingenting kraschar. En person får fel roll
i en grupp, eller ser en grupp hen inte är med i, och det syns inte i en logg.

⛔ **`medlemskapsId` kastar ändå om någon halva innehåller avgränsaren.**
`ID_FORM` släpper inte igenom `|` i ett grupp-id, men `userId` är ett
Firebase-uid och alltså någon annans format: med en custom token är det fritt.
Att lita på en annan leverantörs format är ett antagande, i en kodrad som avgör
behörighet.

#### Vägen in för en ny person

Två steg, båda på serversidan, ur `ops-framework/node`:

```js
import { createInvitationService } from "ops-framework/node";

const tjanst = createInvitationService({ kalla });
await tjanst.bjudIn({ avUid, groupId, epost, roll });          // ägaren bjuder in
await tjanst.accepteraInbjudningar({                            // vid inloggning
  uid: request.auth.uid,
  epost: request.auth.token.email,
  epostVerifierad: request.auth.token.email_verified,           // ⛔ krävs sedan 0.82.0
});
```

1. **Ägaren bjuder in med e-post.** Det skrivs alltid en rad i `invitations`, också när personen redan har ett konto (0.82.0, #313).
2. **Vid inloggning** anropar klienten en gång. Serversidan matchar den inloggades verifierade e-post mot väntande inbjudningar och skriver medlemskapen. Efter det är det uid som gäller, aldrig e-posten.

⛔ **INGEN INBJUDAN BLIR ETT MEDLEMSKAP UTAN ATT PERSONEN SJÄLV LOGGAT IN MED EN VERIFIERAD ADRESS (0.82.0, #313).** Före 0.82.0 slog `bjudIn` upp adressen i `users` och skrev medlemskapet direkt, med inbjudans roll. Fältet bevisade ingenting: förvalets regel lät klienten skriva vilken adress som helst i sin egen rad, och lifehubs serverspegel sparade en overifierad adress vid varje växling. Mätt i emulatorn gav en overifierad växling med offrets adress, följd av `bjudIn` som `agare`, angriparen ägarskapet. Grenen är borttagen, inte skyddad med ett fält till: ett `epostVerifierad` i `users` hade varit en uppgift ramverket inte skriver, och en app som glömde den hade varit lika öppen. Accepten kräver `epostVerifierad: true`, rakt ur `request.auth.token.email_verified`, och kastar annars, också när fältet saknas: ett förval hade antingen öppnat hålet igen eller gjort varje accept tom i tysthet. Priset är att en person som redan har ett konto blir medlem vid nästa accept och inte i samma sekund, och att en adress som redan är medlem får en väntande rad i stället för svaret `fanns`. Accepten rör aldrig ett medlemskap som finns, så ingen roll höjs den vägen.

⛔ **REGELN FÖR `users` PRÖVAR ADRESSEN (0.82.0, #313).** Skriver eller ändrar klienten `epost` måste det vara `request.auth.token.email` i gemener, och `email_verified` måste vara `true`. En rad utan `epost` påverkas inte, och en uppdatering som inte rör fältet prövas inte mot det. Med `kontoAgerPersonen: true` skriver klienten aldrig `epost`, och det läget är oförändrat.

⛔ **BARA NODSIDAN.** `memberships` skrivs aldrig av en klient, alltså är en callable med Admin SDK det enda som kan skriva dem. Låg funktionen i huvudingången vore den en yta en vy kunde anropa, och då vore `allow write: if false` en dörr med ett fönster bredvid.

⛔ **ÄGARSKAPET KONTROLLERAS I FUNKTIONEN, INTE BARA I REGLERNA.** En callable kör förbi reglerna. Vore kontrollen bara i `firestore.rules` vore funktionen en väg runt dem, och det är den vanligaste luckan i ett callable-baserat system.

⛔ **STEG 2 ÄR IDEMPOTENT.** Klienten anropar vid varje inloggning, eftersom den inte kan veta om något väntar. Andra körningen gör ingenting och kastar inte: ett fel där hade blivit en röd ruta vid varje inloggning för den som redan är medlem.

⛔ **E-POSTEN JÄMFÖRS I GEMENER, ALLTID.** `CP@Staiger.se` och `cp@staiger.se` är samma brevlåda och två strängar. Matchas de inte loggar personen in och möter en tom app utan förklaring.

⛔ **EN INBJUDANS ROLL GÅR INTE ATT ÄNDRA I EFTERHAND**, och inte dess grupp. En inbjudan är ett löfte som någon redan fått: höjs rollen blir en accepterad inbjudan till medlem plötsligt ett ägarskap, utan att den som accepterade såg det. Ska den ändras återkallas inbjudan och en ny skrivs.

⛔ **FRÅN KLIENTEN GÅR STATUSEN BARA FRÅN `vantar` TILL `aterkallad` (0.80.1).** Före 0.80.1 fick en admin sätta `status` till vad som helst, och i lifehub sattes en återkallad ägarinbjudan tillbaka till `vantar` (granskningen av lifehub.app PR 117, punkt 3). Accepten och ett nytt utskick sker på serversidan med Admin SDK, förbi reglerna. En accepterad inbjudan går inte heller att "återkalla" i efterhand.

⛔ **ID:T ÄR `inbjudningsId(groupId, epost)`, ALLTSÅ GRUPP-ID:T, `|` OCH SHA-256 AV ADRESSEN (0.80.1).** Före 0.80.1 var det `${groupId}_${epost}`, och `_` är lagligt i ett grupp-id: `acme` + `team_bob@x.se` och `acme_team` + `bob@x.se` gav samma dokument, och den andra inbjudan skrev över den första (punkt 4 i samma granskning). `|` går inte att skriva i ett grupp-id (`ID_FORM`) och finns aldrig i en hash, så två par kan inte dela id. Adressen står inte i klartext i id:t, bara i fältet `epost`, och det är på fältet varje uppslag görs. En rad med det gamla id:t hittas därför som förut, både av `bjudIn`, som räknar den som raden för (grupp, adress), och av `accepteraInbjudningar`.

⛔ **EN INBJUDAN TILL EN PERSON BÄR INGEN ADRESS (0.253.0, cllp/lifehub.app#871).** `bjudIn({ forUid, visas })` bjuder in en person som redan finns i LifeHub och som hittades i sökningen. Raden bär uid:t (`forUid`) och en maskerad adress att visa (`visas`), aldrig adressen, eftersom gruppens ägare och admin får läsa `invitations` och den som bjuder in inte ska se personens adress. Appen mejlar själv till den riktiga adressen. Id:t är `inbjudningsIdForPerson(groupId, uid)`, SHA-256 av `uid:` och uid:t, så det blir aldrig samma som id:t för en adress. `accepteraInbjudningar` matchar `forUid` mot inloggningens uid, och någon annan med samma adress som den maskerade blir inte medlem.

⛔ **EN INBJUDAN SKRIVS ALDRIG ÖVER, OCH `kalla.createNew` KRÄVS (0.80.1).** `create` med ett eget id ersätter (datakontraktet), och det var så den ena gruppens inbjudan försvann. `bjudIn` skapar en ny rad med `createNew` (kontraktets regel 8), som bara skriver om id:t är ledigt. `createInvitationService`, och därmed `createGroupService`, nekar en källa utan `createNew` eller `updateIf` när tjänsten byggs. `createMemorySource` har den, och `createRoutingSource` skickar den vidare. Appens Admin-adapter skriver den med `ref.create`, som Firestore avvisar med `ALREADY_EXISTS` (kod 6) när dokumentet finns:

```js
async createNew(samling, data) {
  const { id, ...falt } = data;
  if (!id) throw new Error("createNew: ett id krävs.");
  const ref = db.collection(samling).doc(id);
  try {
    await ref.create(falt);
    return { created: true, row: { id, ...falt } };
  } catch (fel) {
    if (fel?.code !== 6) throw fel;
    const snap = await ref.get();
    return { created: false, row: snap.exists ? { ...snap.data(), id: snap.id } : null };
  }
}
```

⛔ **EN ADRESS SOM REDAN HAR EN RAD I GRUPPEN (0.80.1, arkitektens beslut i PR 308).** Raden för (grupp, adress), hittad på fältet `epost`, avgör:

| Raden | `bjudIn` |
|---|---|
| finns inte | skapar den med `createNew` |
| `aterkallad`, eller `vantar` med passerad `giltigTill` | öppnar den igen med `updateIf`: `vantar`, ny `tokenHash`, ny `giltigTill`, den nya `roll` och `skapadAv`. Svaret bär `ateroppnad: true` |
| `vantar` och giltig | kastar: skicka om i stället |
| `accepterad` | öppnar den igen på samma sätt, med `fran: "accepterad"`: `bjudIn` vet inte vems adressen är (den slår inte upp `users` sedan 0.82.0), och då går medlemskapet inte att slå upp |

Villkoret i `updateIf` är statusen som lästes och, när raden har en, den lästa `giltigTill`, så två samtidiga återöppningar ger en vinnare. Finns flera rader för samma grupp och adress (en gammal och en ny) väljs raden deterministiskt: giltig väntande först, sedan accepterad, utgången och sist återkallad, och inom samma sort det nya id:t först. `bjudIn` tar emot `tokenHash`, hashen av koden appen mejlar. Utan den blir fältet tomt, så den gamla kodens hash överlever aldrig en återöppning.

⛔ **ACCEPTEN TAR RADEN FÖRST OCH SKRIVER MEDLEMSKAPET SEDAN (0.80.1).** `accepteraInbjudningar` gör `updateIf({ status: "vantar", roll, giltigTill })` till `accepterad`, och bara den som vinner skriver medlemskapet. En återkallelse mellan läsningen och skrivningen vinner alltså, och ger inget medlemskap. Allt efter anspråket ligger i samma `try`: faller läsningen eller skrivningen av medlemskapet lämnas raden tillbaka till `vantar`, villkorat på att den fortfarande står `accepterad`, och felet går vidare. Villkoret i anspråket är det som listades, så en inbjudan som fått ny roll eller ny `giltigTill` sedan listningen ger inget medlemskap. Saknas medlemskapet skrivs det med `createNew`. Ett som redan är aktivt skrivs inte över, så ingen roll höjs för den som redan är med. Ett avslutat medlemskap återaktiveras (0.91.0, #317, CP 2026-10-08): `updateIf` på `status: "avslutad"` sätter `aktiv` och inbjudans roll, och gruppen hamnar i `accepterade`. Stämmer villkoret inte, och raden inte är aktiv, lämnas inbjudan tillbaka. Sedan 0.82.0 är accepten det enda som skriver ett. En utgången inbjudan accepteras inte: svaret är `{ accepterade, utgangna }`, där `utgangna` är grupperna vars inbjudan gått ut, en tom lista när inga gjort det, och `accepterade` är grupper där den här körningen skrev ett nytt medlemskap eller återaktiverade ett avslutat, en tom lista när inget av det hände. Appens Admin-källa behöver därför `updateIf` (en `db.runTransaction`, exemplet står under mejlkön) utöver `createNew`. Saknas någon av dem nekas källan när tjänsten byggs, med namnet på den tjänst appen byggde.

⛔ **DET HALVA LÄGET OCH HUR DET REPARERAS.** Dör processen mellan anspråket och medlemskapet hinner ingen återlämning köras, och inbjudan står `accepterad` utan medlemskap. Nästa inloggning gör då ingenting. Reparationen är att bjuda in adressen igen: den accepterade raden öppnas igen (`fran: "accepterad"`) så att personen blir medlem vid nästa inloggning. Ett aktivt medlemskap rör accepten inte, så en återöppning höjer aldrig en roll för den som redan är med. `bjudIn` svarar aldrig "redan medlem" om en accepterad rad, eftersom det utan uid inte går att kontrollera. `fran: "accepterad"` kan därför betyda att personen redan är med, att hen har tagits bort och kommer in igen vid accepten, eller att medlemskapet aldrig skrevs. En borttagen person, med medlemskapet `avslutad`, återaktiveras av accepten med inbjudans roll (0.91.0, #317).

⛔ **EN ÅTERÖPPNING SKRIVER ÖVER `skapadAv` OCH `tokenHash`.** Raden får den nya inbjudans `skapadAv`, alltså den som bjöd in senast, och den nya `tokenHash` (tom när ingen skickas in). Den förra kodens hash och den som bjöd in förra gången finns inte kvar på raden.

⛔ **KASTAR ÅTERLÄMNINGEN FÖRSVINNER INTE DET URSPRUNGLIGA FELET.** Felet som går vidare bär båda meddelandena, säger att raden står `accepterad` utan medlemskap, och har det ursprungliga felet som `cause`.

**Vyerna:**

| | |
|---|---|
| `OpsMedlemmar` | listan per grupp: bjud in, ändra roll, ta bort. ⛔ **Aldrig sig själv**: den som tar bort sitt eget ägarskap låser ut sig ur sin egen grupp, och `migUid` är obligatorisk just därför. Utan den vet vyn inte vilken rad som är ens egen, och skyddet blir en gissning **0.132.0 (lifehub.app#389): gäster bjuds in härifrån.** `gaster: { personer, platser, onBjud, onSkickaOm?, onAterkalla?, onAterkallaAlla?, onRadera?, nu? }` lägger **"Gäst (utan konto)"** som ett val i Roll under Bjud in (inte i en medlems egen rad). Med Gäst valt visar rutan "X av 5 gratis platser", ingressen om vad en gäst får se och att gästen inte ser ärenden, knappen heter "Bjud in utan konto", och ett tryck öppnar bekräftelsen (chattens hela historik, och att gästen kan skriva; det går inte att ta tillbaka) innan `onBjud({ epost, namn })` anropas. Väntande gäster står under de väntande inbjudningarna (`OpsGastLista` utan rubrik, med Skicka igen och Dra tillbaka, och Dra tillbaka alla och Radera uppgifter när appen ger dem). Raden under E-post säger att en adress utan Google-konto kan bjudas in som gäst (`mejlNotMedGast` eller ordboken; den ersätter `mejlNot`). Taket spärrar knappen med en text. `sprak` eller providern styr orden (`ORD_OPSGASTLISTA`). |
| `OpsAgentVaken`, `ORD_OPSAGENTVAKEN`, `agentVakenLage`, `statusDokForAgent`, `agentensStatustext`, `agentenArVackt` | (cllp/lifehub.app#1543 skiva a) Agentens vakenpunkt och live statusrad. `dok` är samma statusdokument som chattens statusrad. Grön punkt när statusen är satt de senaste två minuterna, med statusraden under namnet. Svagare punkt när `vackt` är sant och status saknas. Ingen punkt i vila. `vackt` gissas aldrig. Samma komponent i @-listan, medlemslistan och samtalets rubrik. |
| `OpsMedlemsrad` | 0.333.0, cllp/lifehub.app#1456: raden i en medlemslista, EN form för människor, gäster och agenter. Avatar (agenter runda), namnet följt av små piller (**AI** på agenter, **Konto** på en agent med inloggningskonto, **Ägare**, **Admin**, **Gäst**; **Medlem får inget piller**) och en dämpad rad under (`undertext`, till exempel "Din AI", "Majas AI · maja@x.se", "Gruppens AI", "Gäst via länk"). `name`, `seed`, `imageUrl`, `icon`, `agent`, `konto`, `roll`, `undertext`, `avstangd`, `laddar`, `saknas`, `avatarTillagg`, `etiketter`. `OpsGruppSida` ritar sina rader med den, och `medlemmar[].undertext` och `agenter[].undertext`/`konto`/`roll` når den. Ersätter den lösa versalrollen. (cllp/lifehub.app#1552) `kompakt`: personens roll står under namnet utan piller, agenten behåller AI. Utelämnad: raden är som förut. |
| `OpsMedlemslista`, `ORD_OPSMEDLEMSLISTA` | (cllp/lifehub.app#1552 skiva 1) kompakt lista för gruppens medlemmar. Personerna först (bild, namn, roll under), agenterna under rubriken Agenter (märke, namn, piller AI, statusrad, och en grön punkt bara när en status är känd: agenten arbetar, eller är väckt; ingen punkt annars). Ingen växel i listan. Tryck på raden: `onOppnaPerson` / `onOppnaAgent`. ⋮ när raden bär `atgarder`. En rad utan åtgärder har samma vänsterkant och samma plats till höger. `onTaMedAgent` ritar knappen under listan. `visaRaknare` ritar `medlemsraknare`. En API-nyckel (`api_`) ritas aldrig. Raderna tar `avatarTillagg`, till exempel online-pricken på bilden. Data kommer utifrån. |
| `OpsPersonDetalj`, `OpsAgentDetalj`, `ORD_OPSMEDLEMSDETALJ` | (cllp/lifehub.app#1552 skiva 1) detaljvyn för en person och för en AI-agent. Personen: e-post, roll, senast aktiv (saknas: "Ingen aktivitet sparad"), Gick med bara när tiden finns, Ta bort för den som får. Agenten: typ, ägare, roll i gruppen, senast aktiv (aldrig svarat: "Har inte svarat i gruppen än"), växeln för privat skrift bara när `farStyraPrivat`, "Hantera i Identity" bara för ägaren. Ingen nyckelrotation. Detaljläget från #1473 på telefon. |
| `OpsGruppSida` | 0.32.0, #180 G2: gruppens detaljsida (SS `GroupDetailView`), se [Gruppkortet, detaljsidan och redigering](#gruppkortet-detaljsidan-och-redigering-0320-180-g2). `grupp`, `medlemmar` (ur `medlemsinfo`), `agenter` (0.60.0, ur `medlemsinfo`), `snabbval`, `onTillbaka`, `onRedigera`, `onVisaMedlem`, `onVaxlaAgent`, `onSkrivTillAgent`, `agentAtgarder` (ytterligare menyval per agent), `agenterHref` och `onNavigate` (0.90.0, länk till modulen Agenter, då ingen strömbrytare), `medlemslista` (cllp/lifehub.app#1552): appens egen medlemslista, då sidan inte ritar sin. `children` (0.114.0) `fore` (ReactNode) ritas efter snabbvalen och före medlemslistan, så att appen kan visa gruppens läge överst; `children` ligger kvar under som förut. `online` (`ReadonlySet<string>` av userId) ger varje online-medlem en grön prick på avataren med `aria-label` "<namn> online" (`etiketter.online` byter ordet), och sorterar online först, sedan ägare, admin, medlem, sedan namn. Utan `online` är ordningen och utseendet som förut; en tom mängd är ett svar (sorteringen gäller, ingen prick). `installningarHref` (0.286.0, #676) ritar gruppens kugghjul i rubrikraden efter pennan, för alla roller, med verktygens mönster (länk, `KugghjulIkon` 22 px, klicket genom `onNavigate`); `installningarEtikett` byter namnet (förval "Gruppens inställningar" / "Group settings"). Utan `installningarHref` är raden som förut, och en tom adress kastar. |
| `OpsGruppmarkeValjare` | (cllp/lifehub.app#786) kulören och ikonen, väljaren ur `OpsGruppFormular`: tolv kulörer, reglaget för alla 360 och ikonkatalogen med sökning (`OpsIkonValjare`). `farg`, `ikon`, `onFarg`, `onIkon`, `seed`, `namn`, `sprak`, `t` (etiketterna) och `idPrefix`. `person`: personens form i `OpsProfil`, utan förslag ur namnet och utan egna initialer |
| `OpsIkonValjare`, `ORD_IKONVALJARE` | (0.265.0, CP 2026-11-26) ramverkets enda ikonväljare: sök, förslag ur namnet, senast använda och de vanliga, ur gruppikonernas katalog. Grupper, personer och kalendrar använder den. `vald` (katalognamnet), `onIkon` (får alltid ett namn), `namn` (ger förslag; utelämnad: ingen förslagsrad), `sprak`, `t` (egna etiketter), `idPrefix`, `disabled` och `initialer` (knappen "Aa", bara gruppens) |
| `OpsGruppFormular` | 0.32.0, #180: formuläret "Ny grupp" i skapa-panelen (`skapa.grupp`), se [Ny grupp](#ny-grupp-0320-180). `onSkapa` är appens anrop av `skapaGrupp`, `onSkapad(groupId, svar)` ger id:t att navigera med |
| `OpsUtanMedlemskap` | sidan för den som är inloggad men inte med i någon grupp. ⛔ **Aldrig en tom app**: en tom vy läses som trasig, och den som möter den hör av sig om fel sak. Sidan säger också vem man frågar, och har en utloggning för den som loggat in med fel konto. Sedan #161: med `props.onSkapaGrupp` ritas i stället en "Skapa din första grupp"-form (ett namnfält, `skapaEtikett`), för den som ÄR vitlistad men bara saknar en grupp än. Utan `onSkapaGrupp` är sidan oförändrad: kontakt plus utloggning |

⛔ **`kanAndra` i `OpsMedlemmar` är en artighet, inte ett skydd.** Samma not som i `OpsKatalogInstallning`: den som vill skriva ändå öppnar konsolen. Det riktiga låset är att `memberships` inte går att skriva från en klient alls, och att callablen kontrollerar ägarskapet själv.

⛔ **INGEN MEJLUTSKICK HÄR.** Mailmodulen ([#101](https://github.com/cllp/ops-framework/issues/101)) tar det när den finns. Tills dess säger inställningsvyn "be personen logga in".

#### Vitlistan och den första gruppen

[#161](https://github.com/cllp/ops-framework/issues/161), CP-beslut 2026-09-28
i [#160](https://github.com/cllp/ops-framework/issues/160): en vitlista av
e-postadresser styr vem som får logga in, och den som är vitlistad får skapa
sin FÖRSTA grupp från ett namn.

| Samling | Innehåll | Skrivs av |
|---|---|---|
| `vitlista/{epost}` | `byggVitlisterad`: `epost` (samma som dokumentets id, gemener), `tillagdAv`, `tid` | ⛔ **bara serversidan**, och ALDRIG ens LÄST av en klient |

⛔ **VARFÖR EN VITLISTA OCH INTE EN REGELGREN PÅ `groups`.** Ett `allow create`
för en grupp kollar normalt ägarskap, men den FÖRSTA gruppen har per
definition ingen ägare än: `opsArAgare(gid)` slår upp ett medlemskap som inte
finns förrän gruppen gör det. Frågan "får den här personen skapa NÅGOT alls"
måste alltså besvaras innan frågan om en gruppspecifik roll ens går att
ställa, och det är precis vad vitlistan svarar på.

⛔ **DOKUMENTETS ID ÄR E-POSTEN, GEMENER.** Samma skäl som överallt annars i
den här modellen: `CP@Staiger.se` och `cp@staiger.se` är samma brevlåda och
två strängar, och ett härlett id gör unikheten till en egenskap hos nyckeln.

⛔ **`vitlista` GÅR INTE ENS ATT LÄSA FRÅN EN KLIENT** (`regelfragment()`:
`allow read, write: if false`), till skillnad från `groups` och `invitations`
som en medlem respektive en ägare FÅR läsa. Läste en klient listan såg den
varje adress som någonsin bjudits in att skapa en grupp, alltså en lista över
precis vilka adresser det är värt att gissa lösenord för.

```js
import { createGroupService } from "ops-framework/node";

const tjanst = createGroupService({
  kalla, // MÅSTE ha batch
  kataloger: { handelsetyper: HANDELSETYPER, sorter: { standard: SORTER, faser: false, farger: false } },
  bjudIn: (b) => appensInbjudan(b), // raden OCH brevet, samma som appens knapp Bjud in (#611)
});
const svar = await tjanst.skapaGrupp({
  uid,
  epost,
  grupp: { namn: "Mitt bolag", farg: "3", ikon: "portfolj", beskrivning: "", ort: "Visby", epostsprak: "sv" },
  inbjudningar: [{ epost: "kollega@exempel.se", roll: "admin" }, { epost: "ny@exempel.se" }],
});
// svar: { groupId, tillagda: [...], inbjudna: [...], fel: [{ epost, fel }] }
```

`skapaGrupp({ uid, epost, grupp, inbjudningar?, skapadAv? })` (0.32.0, #180: `namn` är ersatt av `grupp`, ett objekt med `namn` och de valfria `farg`, `ikon`, `bild`, `beskrivning`, `ort`, `epostsprak`):

1. Läser `vitlista/{epost}` (gemener). Finns raden inte kastas det, med skälet.
2. Validerar `inbjudningar` och `grupp` (`byggGrupp`) INNAN något skrivs. En adress som inte är en adress, eller rollen `agare`, kastar med "Inget har skrivits". Skaparens egen adress och dubbletter tas bort tyst.
3. Härleder ett grupp-id ur namnet (en slug plus en kort svans, så "Bolaget" och "Bolaget" inte krockar och den ena tyst ersätter den andra, se `DataSource.create`).
4. Skriver gruppen, ägarens medlemskap (roll `agare`, personens `namn` och `bild` ur `users`) OCH gruppens kataloger ur appens standardvärden (`kataloger`, om appen angav dem) i EN `kalla.batch`, allt eller inget (0.33.0). Varje kategori byggs med gruppens `groupId` och nyckeln `katalognyckel(groupId, id)` innan batchen, så en trasig standardkategori kastar innan något är skrivet. Den nya gruppen har alltså sina kategorier i databasen innan `skapaGrupp` svarar, och första vyn läser dem därifrån. ⛔ Ramverket ändrar aldrig en grupps kategorier i efterhand: standardvärdena är startpunkten, gruppen äger sin kopia. `kataloger` prövas redan när tjänsten byggs.
5. (Före 0.33.0 seedades katalogerna här, efter commit och en skrivning i taget: föll en fanns gruppen med en halv katalog.)
6. Bjuder in var och en via appens `bjudIn` (`createGroupService({ bjudIn })`, #611), EFTER commit och best effort: varje adress blir en väntande inbjudan (`inbjudna`), också en med konto. `tillagda` är alltid tom sedan 0.82.0 (#313): den bar adresser som fick sitt medlemskap direkt, och den vägen litade på `users.epost`. Fältet står kvar så att svaret har samma form. En inbjudan som faller hamnar i `fel` med skälet och gör inte att gruppen faller. ⛔ **Tomhet är ett svar:** utan inbjudningar är alla tre listorna tomma, aldrig utelämnade.

⛔ **INBJUDAN ÄR APPENS `bjudIn` (cllp/ops-framework#611).** Före #611 bjöd `skapaGrupp` in med ramverkets råa `bjudIn` (`createInvitationService`), som skriver raden men varken sätter en kod (`tokenHash`) eller köar ett brev. Mätt i cllp/lifehub.app#865: fyra inbjudningar i två hubbar stod på `antalSkickade: 0`, utan kod och utan mejlrad, alla skrivna när gruppen skapades. Nu tar tjänsten appens inbjudan, `bjudIn({ avUid, groupId, epost, roll, skapadAv })`, och anropar den en gång per adress efter batchen. Svaret ska ha samma form som ramverkets (`resultat: "inbjudan"`); ett annat svar eller ett kast hamnar i `fel`. Valideringen före skrivningen ligger kvar i ramverket. ⛔ **Ett anrop med inbjudningar och ingen `bjudIn` kastar innan något skrivs** (efter vitlistan): ett tyst fall tillbaka på den råa inbjudan vore raden ingen kan mejla. Utan inbjudningar behövs ingen `bjudIn`. `nu` och `samlingar.inbjudningar` hör nu till appens `bjudIn` och läses inte av `createGroupService`, och källan behöver `createNew` och `updateIf` bara för den inbjudningstjänst appen själv bygger.

⛔ **EN PERSON KAN SKAPA FLERA GRUPPER (0.32.0).** Spärren "en grupp per person, tills [#162](https://github.com/cllp/ops-framework/issues/162)" är borttagen: gruppanelen, växlaren och plusset har ytan för fler än en. Vitlistan är fortfarande grinden, när den krävs.

⛔ **VITLISTAN GÅR ATT STÄNGA AV (0.59.0).** `createGroupService({ vitlistaKravs: false })`. Då läser `skapaGrupp` inte `vitlista` och kräver inte e-post, varken för den första gruppen eller för de följande. `forstaGruppenFri` betyder fortfarande bara den första egna gruppen, och den gäller bara när vitlistan krävs. Förvalet är `vitlistaKravs: true`, så en app som inte säger något beter sig som förut. Samlingen och reglerna står kvar: appen slår av kravet tills betalning finns, och slår på det igen utan att funktionen tas bort.

⛔ **`kalla.batch` KRÄVS, OCH DET ÄR EN BRYTANDE ÄNDRING FÖR APPENS ADMIN-ADAPTER.** Före 0.32.0 var "samma batch" två sekventiella anrop, och ett fel mitt emellan lämnade en grupp utan ägare: en rad ingen kan läsa och ingen kan ta bort (`delete: if false`). Datakontraktet har nu en FRIVILLIG `batch(ops)` (`src/data/contract.js`, regel 6) med `ops` som `{ op: "create", collection, data }`, `{ op: "update", collection, id, data }` eller `{ op: "remove", collection, id }`, och svaret är en lista i samma ordning (posten, `null` för en `remove`). `createGroupService` avvisar en källa utan `batch` när tjänsten byggs. `createMemorySource` har den (återställer hela lagret vid fel), `createFirestoreSource` har den när SDK:n har `writeBatch`. En Admin SDK-adapter (i appens functions, ramverket importerar aldrig Admin SDK) skriver den som `db.batch()` med `set`/`update`/`delete` och `commit()`.

⛔ **BARA NODSIDAN, SAMMA SKÄL SOM `createInvitationService`.** En callable
kör med Admin SDK, förbi reglerna, och kontrollen ligger i FUNKTIONEN och inte
bara i regeln: `vitlista` har ingen regelgren att kontrollera mot över huvud
taget.

`OpsUtanMedlemskap props.onSkapaGrupp` (namnet, se ovan) kopplas till den här
funktionen via appens egen callable (den anropar `skapaGrupp` med `grupp: { namn }`), precis som `OpsMedlemmar props.onBjudIn`
kopplas till `bjudIn`. `byggVitlisterad` och `medlemskapsId` är återexporterade
ur `ops-framework/node` för den som skriver appens EGEN vitlista-yta
(en administratörssida läggs till i #162): att skriva raden är fortfarande
appens Admin SDK, inte ramverkets, precis som inbjudan.

#### Gruppens agent är medlem (0.60.0, cllp/lifehub.app#47)

Agenten är ett vanligt medlemskap: `typ: "agent"`, roll `medlem`, status `aktiv`, namnet `AGENT_NAMN` ("Agent"). Id:t är härlett per grupp, `agentId(groupId)` = `agent_<groupId>`, så skapandet, engångssteget, strömbrytaren och servern som svarar som agenten träffar samma rad. `agentMedlemskap(groupId)` bygger raden. En agents rad får bära `utseende: { ikon, farg }` (cllp/lifehub.app#1633), som `byggMedlemskap` behåller och `medlemsinfo` lämnar vidare. En BYO-agent ([#234](https://github.com/cllp/ops-framework/issues/234)) får ett eget suffix och krockar aldrig med den.

- **`createGroupService({ agent: true })`** skriver agentens medlemskap i samma batch som gruppen och ägaren. Förval `false`, så en app som inte säger något beter sig som förut.
- **`createGroupService({ standardkalender: true })`** (0.120.0, cllp/lifehub.app#367) skriver gruppens standardkalender (`standardGruppkalender(groupId)`, id `kalender`, namnet `Kalender` / `Calendar`, båda konstanter: `STANDARDKALENDER_ID`, `STANDARDKALENDER_NAMN`) i samma batch som gruppen och ägaren. Samlingen är `samlingar.gruppkalendrar` (förval `gruppkalendrar`). Förval `false`. Raden bär inte `forvald`: förvald är härledd. Det ersätter "gruppen är kalendern" (#309): utan en namngiven kalender föll förvalet för en ny händelse på personens egen.
- **`createStandardkalenderService({ kalla, samlingar? })`** (`ops-framework/node`, kräver `createNew`): `sakerstallStandardkalender({ groupId, skarpt })` ger en befintlig grupp sin kalender och svarar `finns`, `bara_arkiverade` (rörs inte), `saknas` (torrt) eller `skapad`. `sakerstallAlla({ skarpt })` går igenom grupperna en gång och rapporterar alla siffror (`lasta`, `finns`, `saknas`, `skapade`, `bara_arkiverade`, `fel`), också som noll.
- **`createFlyttaService({ kalla, samlingar: { handelser, anvandare?, minaKalendrar?, kalenderposter?, gruppkalendrar?, medlemskap? }, byggHandelse, farRedigera?, farSkapa?, klocka? })`** (`ops-framework/node`, kräver `batch`, 0.123.0, cllp/lifehub.app#371): `flyttaPost({ uid, postId, tillKalenderId })` (en post byter egen kalender), `flyttaHandelse({ uid, handelseId, tillKalenderId })` (en händelse byter kalender i samma grupp, för en aktiv medlem som får redigera den) och `goraPostTillHandelse({ uid, postId, groupId, tillKalenderId })` (posten blir en gruppens händelse och tas bort ur den egna kalendern i EN batch, för en aktiv medlem som får skapa händelser). Posten läses under personens egen sökväg, så en annans post finns inte. Händelsen får postens id (unikhet är en nyckel), och ramverket sätter datum, klockslag, heldag, grupp och kalender ur posten; `byggHandelse({ post, uid, groupId, kalenderId, nu })` ger appens egna fält (rubrik, text, typ, vem som skapade den, och var `plats` hamnar). `farRedigera` och `farSkapa` är appens snävare regler och prövas efter medlemskapet, aldrig i stället för det. Felen bär `kod` (`FLYTTFELKODER`): `finns-inte`, `ej-behorig`, `ogiltigt-mal`, `ogiltig-rad`. Se `docs/beslut/0008-flytta-mellan-kalendrar.md`
- **`createGroupService({ moduler, huvudmeny })`** (huvudmeny 0.88.0). `moduler` är apparna en ny grupp börjar med. `huvudmeny` är vilka av dem som har ikonen i huvudet från start, en delmängd. Utelämnad är den tom. En ikon till en app som inte står i `moduler` avvisas när tjänsten byggs.
- **`createAgentService({ kalla, samlingar? })`** på nodsidan: `satStatus({ uid, groupId, status })` slår av (`avstangd`) eller på (`aktiv`) agenten, bara för gruppens aktiva ägare, och `sakerstall({ groupId, skarpt })` ger en befintlig grupp sin agent. `sakerstall` är idempotent: en grupp som har agenten, aktiv eller avstängd, rörs inte, och torrt (`skarpt: false`) skrivs ingenting (svaret `saknas`). ⛔ **Ingen ta bort.** En borttagen agent kom tillbaka med nästa engångssteg, en avstängd står kvar som ägarens val.
- ⛔ **`avstangd` finns bara för en agent** (`MEDLEMSSTATUS`). `byggMedlemskap` avvisar en person med den statusen: en person avslutas.
- ⛔ **Ett medlemskap avslutas med `medlemskapAvslutas(taBort)`** (0.234.0, cllp/lifehub.app#861): `{ status: "avslutad", epost: taBort }`, där `taBort` är databasens värde för att ta bort ett fält (`FieldValue.delete()` med Admin SDK, `FALT_BORT` med en `DataSource`). Medlemskapet bär personens adress, och gruppens aktiva medlemmar läser också avslutade rader: en avslutning som bara satte status lämnade adressen läsbar för någon som inte längre är med. Ramverket avslutar inga medlemskap själv, appen gör det med den här ändringen.
- **`medlemsinfo(...).agenter`** är gruppens agenter, aktiva och avstängda, `{ id, namn, status }`. ⛔ Agenten är inte en av `medlemmar`, `avatarer` eller `medlemsantal`: kortets antal räknar människor.
- **`OpsGruppSida agenter onVaxlaAgent onSkrivTillAgent`**: agenten står sist i medlemslistan med märket AI och räknas i rubrikens antal. Ägaren (och bara ägaren) får strömbrytaren "Agenten är på", som anropar `onVaxlaAgent({ userId, status })`. En aktiv agent har "Skriv till" i samma ⋮-meny som övriga medlemsrader (`onSkrivTillAgent(id)`), en avstängd säger "Avstängd". `agentAtgarder(agent)` ger appens ytterligare menyval, till exempel bekräftad borttagning av en egen agent. Utan den finns inget borttagningsval. Rubriken säger Medlemmar inklusive AI när agenter finns, och räknar de rader som lämnas i `medlemmar` och `agenter`; `etiketter.medlemmarMedAi` byter texten. Egna agentrader ska lämnas i `agenter`, inte i `underMedlemmar`, som är platsen för väntande inbjudningar och gäster. Med `agenterHref` (0.90.0) ritas i stället länken Agenter, och strömbrytaren ritas inte: på och av bor i modulen. "Skriv till" står kvar. En tom `agenterHref` kastas.
- **`OpsMedlemmar`**: en agents rad har märket AI (`aiEtikett`), ingen rollväljare och ingen Ta bort.
- **En inbjuden agent** (ADR 0002 skiva 4, cllp/lifehub.app#1415): en person kan bjuda in sin egen agent, och medlemskapet `agent_<id>|<grupp>` bär då `agentAv`, ägarens uid. `byggMedlemskap` släpper bara igenom fältet på `typ: "agent"`, aldrig på en person och aldrig på gruppens egen agent. `arInbjudenAgent(m)` säger om raden är en sådan, och `agentensAgare(medlemmar, agent)` ger ägarens aktiva medlemskap i samma grupp, eller `null`. Ägarens namn läses alltid därifrån och lagras aldrig på agentens rad. `OpsMedlemmar` skriver "agent för <ägaren>" under namnet (`agentForEtikett`) och har Ta bort för agentens ägare och gruppens ägare och admin när appen ger `onTaBortAgent({ userId })`. `OpsMeddelanden` och `OpsMottagare` erbjuder bara gruppens egna agenter att starta ett samtal med, och i chatten står en inbjuden agents meddelanden som "Namn, agent för Ägare" när ägaren är medlem (`texter.agentFor`).
- **Privat samtal med en inbjuden agent** (cllp/lifehub.app#1430): ägaren (`agentAv`) kan alltid starta och föra ett privat samtal med sin agent, och andra i gruppen bara när växeln `andraFarSkrivaPrivat` på agentens medlemskap är på (av som förval; bara en riktig boolean, och `byggMedlemskap` släpper fältet bara på en inbjuden agent). `farSkrivaPrivatTillAgent(agent, uid)` (huvud- och nodingången) säger det, och `OpsMottagare lage="person"` och agentraderna i `OpsMeddelanden` erbjuder en inbjuden agent bara då. Det är vad vyerna erbjuder, inte gränsen: appens server prövar samma sak mot raden som den står när agenten väcks och när den läser. Ett ärende tilldelas fortfarande bara gruppens egen agent.
- **`OpsMottagare lage="person"`** och därmed läget "nytt" i **`OpsMeddelanden`** (0.63.0, före det `OpsNyttMeddelande`) har den aktiva agenten bland mottagarna. Vald öppnas ett samtal av slaget `agent` (`oppnaPrivat({ ..., slag: "agent" })`), och raden under säger texten `agentRad` ("Bara du och agenten ser det här"). En avstängd agent står inte med.

`AGENT_NAMN`, `agentId`, `agentMedlemskap`, `AGENT_IKONER`, `AGENT_FARGER`, `AGENT_IKONNAMN`, `AGENT_FARGNAMN` (sv och en), `AGENT_FARGTOKEN` (nyckel till token i `tokens.css`, samma värde i båda teman), `AGENT_FORVALSFARG`, `agentutseende`, `ritasRadenSomAgent`, `byggMeddelande`, `samtalsnyckel` och `MAX_MEDDELANDE` finns också på nodsidan (`ops-framework/node`), så att servern som svarar bygger agentens id och meddelandet med samma funktioner som klienten, utan att dra in React.

⛔ **Appens funktioner läser allt de använder ur `ops-framework/node` (0.139.0).** Huvudingången buntas för webbläsaren och drar in React, Radix och en kalender: mätt 2,5 s vid inläsning mot 60 ms för nodingången, och cirka 200 MB, vid varje kallstart av en funktion. Därför finns också de rena namnen på nodsidan, ur samma källmodul som huvudingången (ingen kopia): `AGENTMODELLER`, `ERSATTA_AGENTMODELLER`, `FORVALD_AGENTMODELL`, `modellUrId`, `GRUPPIKONKATALOG`, `KALENDERFARGER`, `KALENDERIKONER`, `forvaldKalender`, `MAX_BIBLIOTEKURL`, `MAX_BIBLIOTEKUTSKRIFT`, `arLjudpost`, `arMittBibliotek`, `byggPost`, `ljudRubrik`, `utskriftFel`, `byggGrupp`, `byggMedlemskap`, `medlemskapsId`, `byggSamtal`, `byggTrad`, `epostFel` och `foreVillkor`. Provet `src/__tests__/nod-ren-ingang.test.js` laddar nodingången i en ren Node-process med en modulhook (`scripts/nod-graf-krok.mjs`) och är rött om React, Radix, en komponent, huvudingången eller `dist/` kommer med, och om ett av de 43 namnen en funktion hämtar saknas.

⛔ **Elva namn till (0.139.1, #434).** Listan med 32 namn byggdes på importer som stod på en rad, och den flerradiga importen i appens `functions/apikonfig.js` kom inte med. Nu finns också, ur samma källmoduler som huvudingången: `arkiveraKalender`, `byggGruppkalender`, `kalenderIdUrNamn`, `nastaOrdning`, `valjForvald` och `validateGruppkalendrar` (appens functions) samt `postFel`, `olastaI`, `STANDARD_TIDSZON`, `byggMinKalender` och `INBJUDNING_GILTIGHET_DAGAR` (appens prov).

Svaret skrivs av appens server som ett vanligt meddelande med `av` = agentens id: `memberships` och meddelanden som agent går aldrig att skriva från en klient (`allow write: if false`, och `typ == 'person'` för den som skriver i ett samtal).

#### ⛔ E-posten lämnar aldrig `users`, och medlemslistan visar namn och bild

Beslut A i [#138](https://github.com/cllp/ops-framework/issues/138), architect
2026-09-27. Klarkriteriet löd först "ingen läser en annans e-post utan att vara
medlem i en gemensam grupp", och **det går inte att skriva som Firestore-regel**:
villkoret kräver en iteration över mina medlemskap, och en läsregel på
`users/{uid}` får ingen grupp-parameter att bygga uppslaget av. Det enda som gick
utan iteration var "alla inloggade läser alla profiler", och då bär `users`
e-postadresser åt vem som helst som är inloggad någonstans.

| Vad | Var |
|---|---|
| e-post | `users/{uid}`, läses bara av sig själv |
| namn och bild i en medlemslista | `memberships`, denormaliserat av serversidan |

Kriteriet är omskrivet till det mätbara: **e-posten lämnar aldrig `users`, och
medlemslistan visar namn och bild ur `memberships`.** Regelprovet finns:
`rules/__tests__/grupper.test.mjs` kräver att en annan inloggad inte kan läsa
`users/{någon annan}`.

⛔ **Att namnet kan bli inaktuellt är redan modellens beteende.**
`sakerstallAnvandare` rör inte namnet efter första inloggningen, så ett namn som
släpar efter Google är ingen ny avvikelse. Priset är litet och synligt, till
skillnad mot ett nätverksanrop per vy (en callable som itererar) eller en
e-post som är läsbar för alla inloggade.

#### ⛔ Gruppens moduler valideras mot de registrerade, på skrivvägen

`byggGrupp(rad, kandaModuler)` avvisar ett modul-id som inte finns bland de
installerade. Utan den kontrollen sparas ett skrivfel som en flik ingen hittar.

⛔ **Argumentet är valfritt, och det är två olika frågor och inte en halvmesyr.**
Den som SKRIVER en grupp måste avvisa ett påhittat id. Den som LÄSER en gammal
rad måste tåla att en modul avinstallerats sedan raden skrevs, för annars ligger
appen nere för den gruppen utan väg till en som fungerar. Läsvägens svar är
`navForGrupp`, som skriver ut `saknade`. Står det `byggGrupp(rad)` i något som
sparar är det ett hål.

#### Reglerna genereras, de skrivs inte per samling

Firestore-regler har ingen import. Utan generering blir "du måste vara medlem i
radens grupp" en textsnutt någon klistrar in per samling, och den dagen villkoret
ändras sitter den gamla versionen kvar i de samlingar ingen kom ihåg.

```js
import { regelfragment, gruppadSamling } from "ops-framework";

const text = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
${regelfragment()}
${gruppadSamling("handelser")}
${gruppadSamling("konfig", { agareKravsForSkrivning: true })}
    match /{document=**} { allow read, write: if false; }
  }
}`;
```

`regelfragment()` ger hjälpfunktionerna (`opsArMedlem`, `opsArAgare`) plus
blocken för de fyra samlingarna. `gruppadSamling(namn)` ger ett block för en av
**appens** samlingar.

⛔ **`gruppadSamling(namn, { skaparfalt: "skapadAv" })` (0.135.0, lifehub.app#409)** för en
samling vars rader har en skapare. Blocket prövar annars inte vad som står INUTI ett fält, så
en klient hade kunnat skriva `skapadAv.via` och påstå att en personlig API-nyckel skrev raden.
Med valet nekar blocket (create och update) att en klient lägger till, tar bort eller byter
`via` på stämpeln, och släpper igenom en stämpel som är oförändrad. Utan valet är texten byte
för byte den förra. En app med egna handskrivna regler anropar `opsStampelUtanNyttVia(d, falt, fore)`
ur `regelfragment()` själv (`fore` är `{}` vid create och `resource.data` vid update).

⛔ **Funktionsnamnen är prefixade med `ops`**, eftersom appen har egna
hjälpfunktioner och en krock syns först när reglerna deployas, alltså i
produktion.

⛔ **`groupId` vaktas på båda sidor av en uppdatering.** Kontrolleras bara den
ena kan en rad flyttas till en grupp man inte är med i, eller ut ur en man är
med i, och det är samma hål från var sitt håll.

⛔ **Inga JWT-claims.** En claim ligger i en token som redan är utdelad, så en
borttagen medlem är kvar tills token förnyas.

⛔ **`users`-blocket bär sedan #156 en `keys().hasOnly([...])`, exakt
`ANVANDARFALT`** (`src/lib/grupp.js`), splittad i `allow read, delete`
(inget `request.resource` där) och `allow create, update` (där `hasOnly`
faktiskt går att utvärdera). `check-gruppnyckel.mjs` vaktar att de två
listorna inte glider isär.

#### Lagring: profilbilder, ramverkets första Storage-yta (#156)

Samma snitt som Firestore, bredvid `kalla`: ramverket äger MAPPNINGEN, appen
äger KOPPLINGEN och känner sin bucket och sitt sökvägsprefix.

| | |
|---|---|
| `createStorageSource(adapter)` | kontrollerar att en adapter har `laddaUpp`, `taBort` och `adress`, precis som `createDataSource` |
| `STORAGE_OPERATIONS` | `["laddaUpp", "taBort", "adress"]` |
| `createMemoryStorage(seed)` | i minnet, för prov. `laddaUpp({ sokvag, fil })` ger `{ url, sokvag }`; `taBort(sokvag)`; `adress(sokvag)` ger den lagrade `minne://`-adressen och kastar när sökvägen saknas |
| `createFirebaseStorageSource({ storage, sdk })` | mot Firebase Storage. Ramverket importerar `firebase/storage` ALDRIG, appen skickar in `getStorage(app)` och hela SDK-modulen, precis som `createFirestoreSource`. `adress(sokvag)` anropar `getDownloadURL`. `laddaUpp` tar valfri `rapportera` (0 till 1) och använder då `uploadBytesResumable` när SDK:n har den (0.92.0). `taBort` sväljer `storage/object-not-found` (en borttagning ska gå att köra två gånger), alla andra fel kastas |
| `lagringsregelfragment({ prefix, gruppbilder, bibliotek })` | (0.246.0, cllp/lifehub.app#905) `gruppbilder: { prefix, medlemskap? }` lägger till gruppens bild i `/{prefix}/{groupId}/{fil}`: gruppens aktiva medlemmar läser, ägare och admin skriver och raderar, bara JPEG, PNG, WebP och GIF under 2 MB. Det är lagringen bakom `OpsGruppFormular`s `onLaddaUppBild`. Utan nyckeln är texten den förra. Storage-regelfragment som text, `prefix` förval `"profilbilder"`: bara sin egen sökväg (`request.auth.uid == uid`), bara JPEG, PNG, WebP och GIF ur `BILDTYPER` (0.297.0, cllp/lifehub.app#1020 L3: förut `image/.*`, alltså också SVG), 2 MB tak (`request.resource.size`). Med `bibliotek: { gruppPrefix, postPrefix, samling }` läggs filerna till, sökvägen appen namnger, medlemskap via `firestore.exists` på samma medlemskapsrad som Firestore, tak `MAX_BIBLIOTEKFIL` och MIME ur `filMimeMonster`. Objektet raderas inte av klienten. Limmas in i appens `storage.rules`, precis som `gruppadSamling` limmas in i `firestore.rules` ⛔ **(0.121.0) `bibliotek.handelsefiler: true`** släpper in en händelses plats: gruppens medlemskap tolkat ur platsen (formen prövas först), och posten ska finnas med samma plats, alltså två dokument som för en grupp. Att händelsen finns prövar Firestore-regeln när posten skapas. Utan flaggan är texten byte för byte den förra ⛔ **(0.122.0, lifehub.app#366 punkt 3) `bibliotek.arendefiler: true`** gör samma sak för ett ärendes plats `arende~<grupp>~<inkorgspostens id>`, bredvid händelsens: gruppens medlemskap tolkat ur platsen (formen prövas först), och posten ska finnas med samma plats. Att ärendet finns i appens inkorg och hör till gruppen prövar Firestore-regeln när posten skapas (`bibliotekregelfragment` med `arenden`). Utan flaggan är texten byte för byte den förra, och med bara `handelsefiler: true` är den byte för byte den som 0.121.0 skrev (mätt mot sparade fixturer) |

```js
import { createFirebaseStorageSource, lagringsregelfragment } from "ops-framework";
import { getStorage } from "firebase/storage";
import * as storage from "firebase/storage";

const lagring = createFirebaseStorageSource({ storage: getStorage(app), sdk: storage });
// lagringsregelfragment() -> limmas in i storage.rules, appen deployar
```

⛔ **`OpsProfil` döljer Profilbild-sektionens knappar helt utan `props.lagring`.**
Ramverket fungerar fortfarande utan Storage, samma linje som resten av huset:
`tam` behöver inte Firebase för att använda en knapp den inte trycker på.

⛔ **STORAGE-EMULATORPROV FINNS INTE ÄNNU.** `lagringsregelfragment` provas som
text (`src/__tests__/grupp.test.js`), inte mot en riktig Storage-emulator.
`rules/__tests__/` kör bara Firestore-emulatorn i dag.

#### Hela regelfilen ur manifesten

[#130](https://github.com/cllp/ops-framework/issues/130). `generateRules(moduler, { namn, extra })`
ger hela `firestore.rules` ur modulernas manifest: ramverkets fragment, ett
block per modulsamling, appens egen text, och catch-allen sist.

```js
import { generateRules, validateModuler } from "ops-framework";

const moduler = validateModuler([ekonomi, liv]);
fs.writeFileSync("firestore.rules", generateRules(moduler, { extra: appensEgnaBlock }));
```

En samling deklareras i manifestet, och det den får i regler är:

| Deklaration | Regeln som genereras |
|---|---|
| `"matningar"` | medlem läser, medlem skriver, radering låst. Ingen formvalidering |
| `{ namn, falt: ["id", "groupId", "vikt"] }` | samma, plus `keys().hasOnly([...])` på create och update |
| `{ namn, agareKravsForSkrivning: true }` | medlem läser, **ägare** skriver |

⛔ **En sträng betyder inte "inga fält", den betyder "ingen formvalidering".**
Strängformen är utgiven i 0.25.0 och tas fortfarande emot. Läsaren får ändå
alltid den utskrivna formen, så ingen konsument behöver två kodvägar. Det är
samma tolerans katalogen fick i [#109](https://github.com/cllp/ops-framework/issues/109),
och av samma skäl: en riktig migrering, inte bekvämlighet.

⛔ **En tom fältlista fälls.** `keys().hasOnly([])` avvisar varje rad, alltså en
regel som ser ut som en formvalidering och är en vägg.

⛔ **Generatorn ersätter mönstret, inte tänkandet.** Det appen behöver utöver
mönstret skrivs för hand och skickas in som `extra`. Grundarreserven i
`bolag-ops` är ett sådant undantag: den har ett slutdatum och ett skäl, och en
generator som bar appens undantag hade blivit en andra plats att leta på när en
regel beter sig oväntat.

⛔ **Noll samlingar utan `extra` fälls.** Resultatet hade blivit en regelfil där
catch-allen är allt, alltså en app där ingenting går att läsa, och den filen
ska inte gå att producera av misstag.

⛔ **Ramverket genererar, appen committar.** Ingen deploy härifrån. Därför bor
byte-för-byte-vakten mot appens `firestore.rules` i APPENS kedja, där båda
halvorna finns: en incheckad kopia av den filen här vore den andra handskrivna
sanningen punkt 2 förbjuder. `check-regelgenerator` bevisar i stället att
generatorn är stabil, genom att jämföra mot en **gyllene fil**, alltså förra
utfallet för en fast fixtur. Att mönstret är rätt bevisas av emulatorproven.

#### Proven kör mot genererad text

`npm run test:rules` skriver `rules/provregler.rules` ur fragmentet med
`skriv-provregler`, startar Firestore-emulatorn och kör
`rules/__tests__/grupper.test.mjs`. Filen är git-ignorerad: två sanningar om
samma regeltext glider isär i samma sekund som någon rättar den incheckade.

⛔ **`test:rules` ligger inte i `npm run check`**, utan i ett eget CI-jobb. Den
kräver en emulator och en Java-körning, alltså minuter i stället för sekunder,
och `check` ska svara medan man väntar. Samma uppdelning som `bolag-ops`.

#### En aktiv grupp, och varje läsväg gäller bara den

[#190](https://github.com/cllp/ops-framework/issues/190), 0.35.0. **Det finns
alltid exakt en aktiv grupp**, och list, subscribe och read ger bara den
gruppens rader. CP 2026-09-30: "Ja, frågan om alla grupper: Ta bort det." Läget
"Alla mina grupper" krävde en gruppväljare före varje skapa-flöde och två lägen i
varje yta, och regeln för läsning blev "aktiv grupp, utom när alla är valda".
Samma dag: "Det är ingen privat grupp. Jag har en grupp som heter bolaget, men
jag måste ha privatekonomi där för att få en total översikt. Det är bara en
grupp. Ekonomimodulen bor där." Privat, Företag och Samlat är alltså flikar över
data i EN grupp, och det finns ingen läsning över flera grupper.

```js
import { minaGrupper, aktivGrupp, navForGrupp, lasAktivGrupp, sparaAktivGrupp, medAktivGrupp, OpsDataProvider } from "ops-framework";

const mina = minaGrupper(mittMedlemskap, grupper);
const aktiv = aktivGrupp(lasAktivGrupp(uid, localStorage), mina); // null bara när personen inte har någon grupp
const { nav, saknade } = navForGrupp({ groupId: aktiv, ramnav, moduler, mina });

// En NY källa per grupp: läscachen är nycklad på källan, och frågan bär inte groupId.
const source = useMemo(() => medAktivGrupp(kalla, { groupId: aktiv, gruppade: ["ledger_items", "inkorg", "data"] }), [kalla, aktiv]);
<OpsDataProvider source={source}>{/* appen */}</OpsDataProvider>
```

`minaGrupper` bygger listan ur mina medlemskap, inte ur grupplistan: en grupp jag
kan läsa men inte är medlem i hade gett en tom vy och en fråga reglerna avvisar.

**Grupper man leder först (0.287.0, cllp/lifehub.app#1067 skiva 4).** `ledandeForst(rader)` ger grupperna personen leder först
(ägare eller admin med aktivt medlemskap, `arLedare`, rollerna i `LEDARROLLER`), sedan de andra, och behåller ordningen inom varje
del. Raderna behöver bara `roll` och, när den finns, `status`. Den är för visningen och skild från `minaGrupper`: `aktivGrupp`
tar den första där, och den ordningen ska inte flytta en ny användare till en annan grupp.

**`medAktivGrupp` är regeln, och den gäller varje läsväg.** Bara samlingarna appen
pekar ut i `gruppade` berörs, och ramverket känner aldrig namnen (första ledet i
sökvägen avgör, så `inkorg/<id>/kommentarer` följer `inkorg`).

| Operation | Vad insvepningen gör |
|---|---|
| `list` | lägger på `where.groupId`. En annan grupp i frågan **kastar**. Varje rad i svaret prövas: saknat `groupId` kastar, en annan grupps rad kastar |
| `subscribe` | samma som `list`, och ett brott går till `onError`, aldrig till `onData` |
| `read` | en rad ur en annan grupp ger **`null`**, alltså "finns inte" i den aktiva gruppen (kontraktets regel 3). En rad **utan** `groupId` kastar |
| `create` | sätter den aktiva gruppen. En annan grupp i posten kastar |
| `update` | en ändring av `groupId` till en annan grupp kastar, i övrigt orörd |
| `remove` | orörd |
| `batch` | varje del som `create` och `update` |

⛔ **Händelsen.** Gruppen Travel valdes och Idag visade fortfarande CPS AB:s rader.
Appens egen insvepning filtrerade `list` och `subscribe`, men `read` av ett
dokument gick orörd igenom, och reglerna frågar bara om personen är MEDLEM i
radens grupp. För den som är med i båda grupperna kom grupp A:s dokument tillbaka
när B var aktiv. Den aktiva gruppen är ett val i klienten, inte ett faktum i
databasen, så reglerna kan inte ställa frågan: insvepningen måste.

⛔ **`null` för en annan grupps dokument, ett fel för en rad utan grupp.** Sett från
den aktiva gruppen finns dokumentet inte, och vyn ritar redan sitt tomma läge för
`null`. Ett kast hade gjort varje vy som läser ett känt dokument-id till en röd
banderoll i varje grupp utom en. En rad utan `groupId` är däremot en bakfyllnad
som inte gjorts, och den sorteras inte bort tyst.

⛔ **`update` och `remove` läser inte först.** En läsning före varje skrivning vore
en läs-sedan-skriv-kontroll (arbetsreglernas punkt 2). Skrivvägarna till en rad
går genom en rad som redan lästs genom källan, och reglerna vaktar resten:
`gruppenOandrad()` hindrar flytt, och gruppade samlingar har `delete: if false`.

⛔ **`groupId` är ett krav i TYPEN, inte en konvention.** `gruppLista` och
`gruppSkapa` kräver gruppen, och `check-gruppfraga` kör tsc mot en fråga och ett
skapande utan grupp och kräver ett typfel för var och en. Gruppen läggs dessutom
**sist** i `where`, så en anropare som skickar med ett eget `groupId` inte kan
skriva över den.

⛔ **Valet sparas per person, i `grupplagetsNyckel(uid)`, och inte i
`users`-raden.** Vilken grupp jag tittar i är en egenskap hos enheten: språk och
tema följer med till telefonen, medan "jag tittar just nu i den här gruppen"
inte gör det. `lasAktivGrupp` och `sparaAktivGrupp(uid, groupId, lagring)` tar
lagringen som argument och fångar inga fel: `localStorage` kastar i privat läge,
och en tyst nedsläppsväg hade sett ut som att appen glömt valet.

⛔ **Ett sparat val är ett tips och inte ett faktum.** Medlemskapet kan ha
avslutats, gruppen kan ha arkiverats, och strängen kan vara `"alla"` från en
version före 0.35.0. `aktivGrupp` ger då den **första** av mina grupper, aldrig
ett fel och aldrig ett tomt läge. `null` betyder en sak: personen har inga
grupper, och appen visar `OpsUtanMedlemskap`.

⛔ **`navForGrupp` skriver ut `saknade`.** En grupp som pekar på en modul appen
inte installerat är en halv utrullning, och den ser ut precis som en grupp med
färre flikar. Ett kast vore fel svar: då ligger appen nere för den gruppen utan
väg tillbaka till en som fungerar. Appen visar dem, som `KatalogLarm`.

⛔ **Källregistret följer samma regel.** En modul som svarar med en rad vars
`groupId` inte är frågans kastar, och felet namnger modulen.

| Komponent | Vad |
|---|---|
| `OpsGruppvaljare` | listan i en meny, med `aria-current` på den aktiva. Ingen rad "alla" |

⛔ **Den använder inte Radix**, och det är mätt: en popover går inte att driva med
`fireEvent` i jsdom, alltså blir ett beslut som bor i den ett beslut inget prov
kan mäta. Väljaren är vanliga knappar, och proven trycker på dem.

### Grupp-panelen och gruppväxlaren

[#161](https://github.com/cllp/ops-framework/issues/161), CP 2026-09-28, med
skärmbilder av SessionStudios `AppSidebar.jsx`: "OCH GRUPPVÄLJARE? Var finns
det?" `OpsGruppvaljare` (ovan) svarar på en annan fråga, menyraden i #139.
Sidopanelen är en egen, bredare yta.

`OpsAppShell props.grupper` (utelämnad: ingen kolumn, ingen växlare, skalet
oförändrat):

```js
<OpsAppShell
  grupper={{
    lista: minaGrupperMedRader, // { id, namn, medlemsantal?, roll?, bild?, atgarder?, knappar?, avatarer? }[]
    aktiv: aktivGrupp(lasAktivGrupp(uid, localStorage), mina),
    onValj: (id) => { sparaAktivGrupp(uid, id, localStorage); setAktiv(id); },
    onSkapa: () => setVisaSkapaGruppDialog(true),
    infalld: panelInfalld,
    onInfalld: setPanelInfalld,
  }}
  ...
/>
```

| Bredd | Vad |
|---|---|
| **1024 px och uppåt (`lg`)** | `OpsGruppanel`, en vänsterkolumn med ett kort per grupp och "Skapa grupp" sist. Ingen rad "Alla mina grupper" (0.35.0, #190). Kollapsbar till en smal remsa med bara märkena |
| **Under 1024 px** | Ingen kolumn. I stället en `OpsGruppvaxlare`-knapp i headern (märke plus den aktiva gruppens namn), som öppnar SAMMA lista i `OpsPanel`s ark/rullgardin, i en enklare form (namn, medlemsantal, rollpill, ingen info-knapp och ingen avatarrad). ⛔ **Arket har ingen "Skapa grupp" (0.37.0, CP 2026-09-30)**: det är för att byta grupp, och en ny grupp skapas med plussets "Ny grupp". `OpsGruppvaxlare` tar inte `onSkapa` eller `skapaEtikett`; utan grupper säger arket det och pekar på plusset (`tomText`). ⛔ **Pennan (0.58.0)** ligger bredvid raden för `roll` `agare` eller `admin` när `onRedigera` finns (skalet ger samma callback som panelen, `skapa.redigeraGrupp` först). En medlem ser ingen penna. Arkets underkant är `--safe-bottom-ark` (minst 34px), så sista raden syns ovanför hemindikatorn också när `env(safe-area-inset-bottom)` är 0, och listan rullar när den inte ryms. |
| **Översikten (0.112.0)** | `grupper.oversikt: { aktiv, onValj, etikett? }` gör läget `ingenGrupp` valbart (cllp/lifehub.app#319). Att välja Översikten anropar `onValj` (appen går ur gruppen); växlaren har raden **Översikt** överst med hemikon i översiktsläget, men inte i en grupp där hemikonen i huvudet redan ritas (0.139.0, en väg och inte två). Med `aktiv` ritar skalet hemikonen till vänster på alla bredder (0.144.0: skalets egen hemknapp, markerad `aria-current="page"` och lysande i `text-accent` på `bg-sunken`; förut var det växlarens knapp, som nu visar `GruppIkon` och "Byt grupp", `aria-label` "Byt grupp, nu: Översikt", så att det bara finns ett hus) och profilen till höger, och inga flikar, inget plus, ingen mikrofon, inga `actions`, ingen gruppanel och ingen bottenrad. Ordet kommer ur `ORD_OPSOVERSIKT` (sv "Översikt", en "Overview"). ⛔ **0.138.0, hemikon i varje grupp:** är `oversikt` given ritas en hemknapp (hus, 44 px, `data-hemikon`) i huvudet också i gruppläget, och ett tryck anropar `oversikt.onValj`. ⛔ **0.312.0 (#727):** huset står först bland ikonerna till höger på alla bredder, och alltid när appen ger `grupper` (se Gruppanelen nedan). ⛔ 0.144.0: samma knapp står kvar i översiktsläget, markerad (CP 2026-10-25, huset ska stå kvar och lysa). Växlarens ark har då ingen egen rad Översikt (0.139.0; i översiktsläget är raden kvar, vald). Namnet är `oversikt.etikett` eller `ORD_OPSOVERSIKT`. Med hemikon bär huvudet under `md` högst två ikonåtgärder (annars tre), resten är rader i bottenradens Meny; siffran är mätt vid konstanten `ATGARDER_SMAL_HEM`. Vakten `check:hemikon` mäter huvudet vid 320 till 1280 px. ⛔ **0.113.0:** med `oversikt.hemgrupp` (ett id i `lista`) har översikten gruppens bottenrad, och ett tryck i den anropar `onValj(hemgrupp)` före `onNavigate`. |
| **Gruppens start (0.227.0)** | `grupper.hem: { onValj, etikett? }`. CP 2026-11-14: "Kör på hemknappen. Jag tänker att gruppens Hem är viktig att ha också, det är där översikten för gruppen är. Så hemikonen makes sense där." Given: hemikonen i huvudet går till den aktuella gruppens start (`hem.onValj`), med namnet `hem.etikett` eller "Gruppens start" / "Group home" (`TEXT_SKAL.gruppensStart`), och växlarens ark har då raden **Översikt** igen när `oversikt` finns, eftersom huset inte längre leder dit. ⛔ **Appen utelämnar `hem` när personen redan står på gruppens start**: ramverket vet inte var starten är. I översiktsläget (`oversikt.aktiv`) är huset Översikten som förut. Utelämnad är allt exakt som förut. Fel form kastar. ⛔ **Också på dator:** från `lg` står `OpsGruppanel` i växlarens ställe, och med `hem` given får den samma rad Översikt först (`OpsGruppanel oversikt: { onValj, etikett? }`, samma ord, hus och `onValj`; infälld en ruta i remsan). Utan `hem` är panelen som förut. |
| **Appens rader i panelen (0.304.0)** | `grupper.extraRader: [{ id, etikett, hjalp?, busyLabel?, onValj }]` (cllp/lifehub.app#1232). Appens egna rader efter "Skapa grupp", i samma streckade form (`skapaNyttKlass`), också som en ruta med plus i den infällda remsan (namnet som skärmläsarnamn och tips). `etikett`, `hjalp` och `busyLabel` är en sträng eller `{ sv, en? }`. Ger `onValj` ett löfte väntar raden: snurra, verbet (`busyLabel`, förval "Skapar…" / "Creating…"), `aria-busy` och spärr mot ett andra tryck (interaktionsdesign avsnitt 7). Avvisas löftet står "Det gick inte. Försök igen." vid raden och den går att trycka igen; ett eget fel visar appen och låter då löftet uppfyllas. `hjalp` står bakom ett frågetecken (`OpsHelp`) under raden, bara utfälld. Samma prop finns direkt på `OpsGruppanel` (`extraRader`). Fel form kastar (`valideraExtraRader` i `src/lib/appensRader.js`). Telefonens ark har inga rader: där är pluset vägen (`skapa.rader`). |

**Hubbarna står i profilen (0.52.0, cllp/lifehub.app#27; platsen sedan 0.289.0, cllp/lifehub.native#30).** `hubbar` på
`OpsAppShell`, `{ aktiv, lista: [{ id, namn, href }], allaHref }`, är instanserna personen får öppna. Märket heter den
aktiva hubben, och `OpsProfil` i skalet visar avsnittet "Dina hubbar" före grupperna: den aktiva hubben är markerad och
ingen länk, en annan hubb är en länk till appens `href`, och "Alla hubbar" står sist med `allaHref`. ⛔ Med färre än två
hubbar ritas ingenting om hubbar. ⛔ Arket Byt grupp och märket bär inga hubbar sedan 0.289.0. CP 2026-12-04: "Byta grupp
gör man ofta. Byta hubb sällan, om alls. ... byta hubb under sin profil?" Med en hubb bar arket förut rubriken HUBBAR, ett
chip, "Alla hubbar" och "GRUPPER I MY HUB" ovanför en enda grupp. `OpsHubblista` ritar listan för en app som vill ha den
någon annanstans.

**Varje grupp i `lista`** (`GruppanelGrupp`, samma form `OpsGruppanel` och
`OpsGruppvaxlare` tar direkt): `id`, `namn` (`{ sv, en }`), och sedan
UTELÄMNBARA fält appen härleder själv, ramverket räknar och känner till
INGET av dem:

| Fält | Utelämnad ritas | Ur CP:s bild |
|---|---|---|
| `medlemsantal` | ingen siffra (aldrig "0" som gissning, arbetsreglernas punkt 5) | personikon plus tal |
| `roll` (`"agare"`\|`"medlem"`) | ingen rollpill | (inte i bilden, samma fält som `OpsMedlemmar`) |
| `bild` | initialer/ikon ur `OpsIdentity` | gruppens märke, uppe till vänster |
| `atgarder` (`{ icon, label, onClick }[]`) | inga knappar | glob (publik sida), info, penna, uppe till höger |
| `knappar` (`{ icon, label, badge?, onClick }[]`) | ingen rad | biblioteksknappen med räknare, chattknappen |
| `avatarer` (`{ id, namn, bild? }[]`) | ingen rad | avatarstapeln, max fyra plus "+N" |

⛔ **RÄTTAD 2026-09-28: KORTET ÄR HANDBYGGT, INTE `OpsCard`, OCH MÅTTEN ÄR
MÄTTA UR SESSIONSTUDIO, INTE GISSADE.** En första version gissade panelens
bredd (288/72px), avatarerna (32px) och byggde kortet på `OpsCard`
(`rounding="bubbla"`, `--card-padding` ~20px). CP: "Det ska vara EXAKT som
SessionStudio", och en genomläsning av
`sessions-platform/apps/web/src/components/AppSidebar.jsx`/`GroupCard.jsx`/
`AppHeader.jsx` gav andra tal. `OpsCard` är ramverkets EGNA kortform
(`--card-padding`, ingen kant som förval), medan SessionStudios `GroupCard`
är `p-3` (12px) MED en 1px kant som förval och `rounded-[var(--radius)]`
(12px, sedan 0.29.0 ramverkets `--radius-base` ur fixturen, inte
`--radius-card` 24px): att pressa de talen genom `OpsCard`s
stängda API (`check-closed-api`) hade antingen krävt att öppna det för
padding/kant, eller gett ett kort som SER UT som `OpsCard` med fel siffror.
Kortet är därför handbyggt, med SessionStudios egna klasser.

⛔ **INGEN NÄSTLAD `<button>`, OCH DET ÄR DÄRFÖR KORTET ÄR EN `<li
role="button">`, INTE EN `<button>`.** SessionStudios `GroupCard.jsx`
(rad 59-66) är en `<div onClick>` som omsluter riktiga knappar (glob, info,
penna, bibliotek, chatt), var och en med `e.stopPropagation()` så ett tryck
på en ikon inte också väljer kortet. En `<button>` FÅR INTE innehålla en
`<button>` (webbläsaren bryter isär trädet), så "hela raden är en enda
knapp" är inte möjligt när raden också bär riktiga knappar. Ramverket lägger
till `role="button"`, `tabIndex={0}` och `onKeyDown` (Enter/Space) på raden,
något SessionStudios egen `<div>` INTE har: en förbättring över förlagan,
inte en genväg runt husets linje mot `<div role="button">`-attrapper (se
`OpsRadioGroup`s filhuvud) eftersom den här HAR fullt tangentbordsstöd.

⛔ **VALD GRUPP: ACCENTRAM PLUS EN SVAG ACCENT-TONAD BAKGRUND, PÅ KORTET
SJÄLVT, INTE GRUPPENS EGEN FÄRG.** CP, efter att ha mätt mot
`AppSidebar.jsx`/`GroupCard.jsx`: markeringen ska vara kraftigare än en
vanlig 1px-kant. SessionStudio målar med `group.color` (en fri hexsträng per
grupp, plus en alfa-suffix). `GruppanelGrupp` har inget färgfält: `OpsIdentity`
härleder sin ton ur `seed` genom en fast palett, aldrig en fri hexsträng
(samma arkitekturbeslut som `OpsIdentity`s eget filhuvud, "identitet bärs
aldrig av en färgad prick"). Vald grupp använder därför `border-accent` +
`bg-accent/10` direkt på kortet, inte gruppens egen färg. En app som vill ha
SessionStudios per-grupp-färgade markering bygger ett eget lager ovanpå
`onValj`, ramverket erbjuder inte hex-in.

⛔ **PANELENS BREDD ÄR TVÅ TOKEN, `--panel-bredd` (184px) OCH
`--panel-bredd-infalld` (44px), MÄTTA UR `AppSidebar.jsx` RAD 43-49
(`md:w-[184px]` / `w-11`), INTE 288/72 OCH INTE EN TAILWIND-LITERAL PER
FIL.** `OpsGruppanel` (kolumnens egen bredd) läser tokenet direkt.
Toppradens logoruta är en EGEN, mindre ruta (`--logo-bredd` 180px /
`--logo-bredd-infalld` 40px, mätt ur `AppHeader.jsx` rad 174, se
`OpsBrand` nedan): 180 mot 184 och 40 mot 44 är samma 4px-differens, av
samma skäl (asidet har `px-0.5`, logorutan har det inte), alltså TVÅ
tokenpar och inte ett gemensamt. Ett prov läser varje fil ur sitt eget par
(`gruppanel.test.jsx`): det extraherar VILKA `w-(--namn...)`-klasser filen
faktiskt använder, inte bara att ordet nämns någonstans (en bar textträff
hade även fångat en förklarande kommentar, och missat att en verklig
regression ändå gjorde provet grönt).

⛔ **KOLLAPS ÄGS AV APPEN, PRECIS SOM VALET.** `grupper.infalld`/`onInfalld`
styr BÅDE panelens läge OCH märkets monogram/ordmärke-val (se nedan). Utan dem
sköter `OpsGruppanel` kollapset själv (internt `useState`, samma styrd/ostyrd
mönster som `OpsPanel`s `open`), men brandet följer då bara skärmbredden som
förut: en fristående `OpsGruppanel` UTANFÖR skalet fungerar alltså fint utan
dem, det är bara kopplingen till logotypen som kräver den styrda formen.

#### ⛔ Märket är text och följer panelens läge (0.31.0)

CP 2026-09-29: "Vi tar bort bilder, kör med text." Före 0.31.0 var märket fyra
webp-bilder. Nu är det `OpsBrand`: två rader text (`OPS HUB` med "OPS" ljusgrått och
"HUB" gråorange, under den appens eller gruppens namn) i Glacial Indifference, versaler,
spärrade. Storlekar och spärrning är mätta i CP:s bild och bor som tokens (`--marke-*`
i `tokens/tokens.css`, med mätningen i CHANGELOG 0.31.0), aldrig som literaler i en
komponent.

**Placering (mätt, `check-skalyta` sektion 10):**

- **Utfälld:** de två raderna är centrerade över kortens bredd i gruppanelen, samma
  mittlinje som korten (högst 1 px). Rutan är 180 px (`--logo-bredd`) och börjar
  `--panel-kant` (2 px) in från panelens kant, eftersom panelens innehåll gör det.
- **Infälld:** monogrammet "OH" står i EXAKT samma ruta som gruppernas i remsan
  (`gruppRutaKlass`, en funktion som remsan, chevronknappen och monogrammet delar):
  40 px, samma rundning, kantfärg, kantbredd och yta, samma mittlinje.
- **Rörelsen** är SessionStudios (`AppHeader.jsx:174-193`): båda formerna är alltid
  monterade och växlar med en opacity-crossfade på 200 ms, aldrig mount/unmount.
- **Utan gruppanel** (mobil, eller en app utan `grupper`): monogramrutan under `md`,
  vänsterställd; ordmärket från `md`.

**Undertexten:** med `grupper` och en aktiv grupp är rad 2 gruppens namn i versaler.
Utan aktiv grupp (personen är inte med i någon, eller appen skickar inga `grupper`) används `undertext` på appens egen
`<OpsBrand undertext="Bolag Ops" />`; saknas den ritas bara rad 1, centrerad lodrätt.
Ett långt gruppnamn kapas med ellipsis, rutan växer aldrig.

`OpsAppShell` sätter `panelInfalld` (och undertexten) på märket när `grupper` är given:
en sträng-`brand` blir märkets `namn`, ett FÄRDIGT `<OpsBrand .../>`-element KLONAS med
`cloneElement`, och ett GODTYCKLIGT `brand`-nod (ren text, egen komponent) lämnas orört.
`brand` utelämnad ger förvalet "OPS HUB". **Använd inte `brand` för appens namn** (det var
den gamla betydelsen): märket är ramverkets, appens namn är `undertext`.

**Typsnittet** (`fonts/glacial-indifference/`) är SIL Open Font License 1.1 och paketeras
med sin licensfil; `check-fonts` fäller ett paketerat typsnitt utan licens. Bara märket
använder det (`font-marke`); resten är Plus Jakarta Sans.

#### ⛔ Under 1024 px är ett ark, inte alltid ETT ark (#161)

`OpsGruppvaxlare` ÅTERANVÄNDER `OpsPanel`, ramverkets befintliga ark/rullgardin
(samma yta som appens meny och notiser), i stället för att uppfinna en egen
brytpunktsmaskin. `OpsPanel` byter yta vid Tailwinds `md` (768 px), INTE vid
1024. Mellan 768 och 1024 blir växlaren alltså en rullgardin i headern, inte
en bottensheet, medan panelen ändå är dold (den tänder först vid `lg`).

Det är en MEDVETEN avvikelse och inte en glömd detalj: att duplicera
`OpsPanel`s brytpunktsmaskin (`matchMedia`, lyssnare, Safari-reserv `addListener`)
för EN till konsument hade brutit mot arbetsreglernas punkt 2, en sanning per
faktum. Två sätt att avgöra "är skärmen smal" i samma app glider isär den dag
bara det ena rättas.

### Felrapportering

[#159](https://github.com/cllp/ops-framework/issues/159). CP: "Skall Sentry
vara default eller optional i framework?" Beslut, CP:s svar "Allt perfekt":
**valfritt, men färdigkopplat.** Ramverket känner inga externa konton (ingen
DSN, precis som ingen Firebase-projekt-id), men ett fel ska ALDRIG försvinna
tyst, med eller utan ett sådant konto.

| | |
|---|---|
| `rapporteraFel(fel, sammanhang, felmottagare)` | loggpunkten. Skriver **alltid** till `console.error`, oavsett mottagare eller miljö: det är det garanterade golvet. Finns en `felmottagare` kallas även dess `fanga(fel, sammanhang)`. Kastar aldrig, även om mottagaren själv kastar (fångas och loggas separat) |
| `registreraFelmottagare(felmottagare)` | (0.107.0, cllp/lifehub.app#253) gör mottagaren **förvald**: varje `rapporteraFel` utan eget tredje argument når den, också komponenternas egna rapporter (TALK:s diagnos när en inspelning blev tom). Returnerar en funktion som avregistrerar just den registreringen. Den senast registrerade gäller. Kastar när mottagaren saknar `fanga` eller `satt`. `OpsAuthProvider` och `OpsAppShell` med `felmottagare` registrerar den själva medan de är monterade, så en app som ger `felmottagare` till någon av dem behöver inte anropa funktionen. Före 0.107.0 nådde bara felgränsen mottagaren, och TALK:s diagnos stannade i konsolen. ⛔ Medan en mottagare hanterar ett fel går ett nytt fel till den bara till konsolen, så att en mottagare som rapporterar sina egna fel inte går i rekursion. "Hanterar" är medan `fanga` körs och tills löftet den returnerar avgjorts, högst `FELMOTTAGARE_HALL_MS` (5 s), så att en skrivning utan nät inte låser mottagaren: **en mottagare som skriver asynkront ska returnera sitt löfte** (`fanga(fel) { return addDoc(...).catch((e) => rapporteraFel(e)) }`), annars skyddas den inte. Hållet bryter en loop bara när mottagarens eget fel kommer inom taket. Därför har varje mottagare också ett tak på takten: en skur på `FELMOTTAGARE_SKUR` (10) leveranser, och sedan en per `FELMOTTAGARE_PAFYLLNING_MS` (en minut). Fel som gick bara till konsolen, medan mottagaren var upptagen eller över takten, räknas, och nästa fel som når den bär antalet som `tappade` i sammanhanget |
| `OpsAppShell props.felmottagare` | felgränsen (alltid på, ingen prop stänger av den) kallar `rapporteraFel` i `componentDidCatch` med `felmottagare` och ett sammanhang som bär felytans id |
| `OpsAppShell props.felRubrik`, `felBeskrivning`, `laddaOmEtikett` | texten på felytan |
| `OpsAuthProvider props.felmottagare` | kallar `felmottagare.satt({ uid, groupId })` vid varje inloggningsbyte, `satt(null)` vid utloggning. **Aldrig e-post**, även när den finns på `User`-objektet |
| `sentryMottagare({ dsn, miljo, version })` | en färdig `felmottagare`, i en EGEN ingång: `ops-framework/sentry` |

```js
import { OpsAppShell } from "ops-framework";
import { OpsAuthProvider } from "ops-framework";
// Förvalet är AV. Kommentera in när appen vill ha Sentry:
// import { sentryMottagare } from "ops-framework/sentry";
// const felmottagare = sentryMottagare({ dsn, miljo: import.meta.env.MODE, version });

<OpsAuthProvider authentication={auth} felmottagare={felmottagare}>
  <OpsAppShell nav={nav} activeHref={pathname} felmottagare={felmottagare}>
    {children}
  </OpsAppShell>
</OpsAuthProvider>;
```

⛔ **FELGRÄNSEN ÄR ALLTID PÅ, OCH DET SKILJER DEN FRÅN VARJE ANNAN KOMPONENT.**
Ett fält i en vy som kastar ger en felyta med ett id och en knapp för att ladda
om, aldrig en vit sida. En vit sida ser ut som att ingenting hände, och den som
möter den vet inte om appen laddar, hängt sig, eller är trasig.

⛔ **`console.error` KÖRS ÄVEN NÄR EN MOTTAGARE FINNS.** En loggpunkt som bara
pratar med mottagaren gör felsökning utan nätverk (offline, en trasig DSN, en
blockerad tredjepartsdomän) omöjlig: den enda platsen felet syns är i ett konto
ingen kan nå just då.

⛔ **`ops-framework/sentry` ÄR EN EGEN, OBUNDLAD INGÅNG**, precis som
`/node`: `package.json` pekar den direkt mot källan, ingen esbuild-runda.
`@sentry/browser` bara laddas av den app som faktiskt skriver
`import ... from "ops-framework/sentry"`, aldrig av en app som inte
gör det. `@sentry/browser` är en `peerDependency`, `optional: true`, ALDRIG en
`dependency`: en `dependency` installeras åt ALLA, oavsett om de importerar
filen. `check-paket.mjs` bevisar att ingen fil i ramverkets egen `dist` (sedan 0.156.0 en fil per modul)
nämner Sentry.

⛔ **KONTRAKTET, INTE EN SDK.** `Felmottagare` är formen `{ fanga, satt }`.
`sentryMottagare` är EN implementation; en app som vill använda en annan
tjänst skriver sin egen på samma form.

### Modulkontraktet

Fas 3 i [#92](https://github.com/cllp/ops-framework/issues/92). En **modul** lägger
till nav, vyer, egna samlingar och rader i ramverkets ytor, och den beskriver sig
med **ett** manifest. `defineModule` tar manifestet och kastar på allt som inte
stämmer, `validateModuler` tar listan och kastar dessutom på det som bara syns
mellan två moduler.

```js
import { defineModule } from "ops-framework";

export const liv = defineModule({
  id: "liv",
  namn: { sv: "Liv", en: "Life" },
  nav: [{ href: "/liv", label: "Liv" }],
  routes: [{ path: "/liv", vy: LivVy }],
  samlingar: ["matningar"],
  kallor: { handelser: livetsHandelser },
  skapar: [{ id: "matning", namn: { sv: "Mätning", en: "Measurement" }, ikon: "hjarta", katalog: "sorter", form: MatningForm }],
  hubb: null, // eller { ikon, rutt, startsida, delar }, se Hubben per grupp
});
```

| Fält | Vad | Regeln, och varför |
|---|---|---|
| `id` | maskinnyckeln | Samma form som ett kategori-`id`, alltså små bokstäver, siffror, bindestreck och understreck. ⛔ Regexpen är **delad** med katalogen och inte kopierad: två uttryck med samma avsikt glider isär, och den dag det ena släpper in en punkt syns felet först i en Firestore-regel |
| `namn` | det som visas | `{ sv, en }`. ⛔ **En sträng kastar här**, till skillnad från i katalogerna. Katalogen tål en sträng för att appens listor var strängar och läsaren måste tåla båda formerna under migreringen (#109). Modulerna har ingen sådan historia, så en sträng är inte ett arv utan ett nyskrivet fel |
| `nav` | nav-poster | Valideras av **`validateNav`**, alltså exakt samma regler som skalet och bottenraden, inklusive EN nivå barn. ⛔ En egen kopia av de reglerna vore två sanningar om samma faktum |
| `routes` | `{ path, vy }` | `path` börjar med snedstreck och står en gång. ⛔ Två routes med samma `path` avgörs annars av registreringsordningen, alltså av en slump. ⛔ `vy` får vara ett **objekt**: `memo`, `forwardRef` och `lazy` ger objekt, så ett krav på funktion hade avvisat tre vanliga sätt att skriva en vy |
| `samlingar` | vad modulen äger | `"namn"` eller `{ namn, falt, agareKravsForSkrivning }`. `falt` blir `keys().hasOnly` i de genererade reglerna (#130), och utelämnas den genereras ingen formvalidering. `agareKravsForSkrivning: true` ger ägarkrav i stället för medlemskrav. Relativa namn, aldrig sökvägar. ⛔ Ett snedstreck avvisas: modulen namnger relativt och **appen skickar in roten**, och det är den raden som gör att en kund senare kan bli ett eget Firebase-projekt utan att datamodellen ändras |
| `kallor` | ytor modulen fyller | Nycklarna är `KALLTYPER`, alltså `handelser`, `sok`, `hjalp`, `notiser`, `widgets`, `kataloger`. Värdet är en funktion: ramverket anropar, modulen svarar |
| `skapar` | vad plusset erbjuder | En lista `{ id, namn, ikon, katalog, form }`. Spegelbilden av `kallor`: källorna läser IN i ramverkets ytor, registreringarna skriver UT ur plusset. ⛔ `katalog` krävs **även när den är `null`**: ett kvitto har ingen typ att välja, och en registrering som glömt sin katalog ser likadan ut som en som inte har någon om fältet är valfritt. ⛔ `id` är unikt över **hela** modullistan, inte bara inom modulen: plusset ritar en flik per registrering |
| `hubb` | modulens kort i hubben och dess insida (0.37.0) | `{ ikon, rutt, startsida, delar }` eller `null`. `ikon` är ett React-element, `rutt` modulens adress (kortet leder dit och den visar startsidan), `delar` en lista `{ id, namn, ikon, rutt }` i navigationens ordning, minst en, och `startsida` är id:t på en av dem. ⛔ Varje dels `rutt` ligger **under** modulens (`/ekonomi/inkomster`, aldrig `/inkomster`): en del som inte bär sin moduls adress går inte att härleda tillbaka till modulen. ⛔ Krävs **även när den är `null`**, av samma skäl som `katalog`. ⛔ `validateModuler` kastar på två moduler med samma adress och på en modul inuti en annan. Se [Hubben per grupp](#hubben-per-grupp-0380-184) |
| `typer` | modulens bidrag till inkorgens, kalenderns och händelsernas typer (0.42.0, #217) och aktivitetsloggens slag (0.55.0, #244) | `{ inkorg: [...], kalender: [...], handelser: [...], aktivitet: [...] }`, varje post `{ id, namn: { sv, en }, ikon?, farg? }`. ⛔ **Valfritt, till skillnad från alla andra fält**, och det är ett val med pris: ett krav hade fällt varje redan skriven modul på en minorversion. Den byggda modulen bär ändå alltid en lista per yta (`[]` när inget bidrag), så ingen konsument frågar om en nyckel finns. Nycklarna är ASCII (`handelser`, inte `händelser`). Se [Modulernas typbidrag](#modulernas-typbidrag-0420-217) |
| `tillagg` | det modulen pluggar in på ramverkets ytor (0.60.0, #251) | En lista `{ plats, id, etikett, komponent }` (på `handelse.skapa` (0.127.0) dessutom `skapa: { datumEjSatt, fel, efterSkapa }`) eller, på `inspelning.mal`, `{ plats, id, etikett, spara }`. `plats` är en av ramverkets platser (`HANDELSE_PLATSER`: `handelse.sektion`, `handelse.atgard`, `handelse.skapa`, `INSPELNING_PLATSER`: `inspelning.mal`, och `INSTALLNINGAR_PLATSER` (0.140.0): `installningar.sektion`), och `SKAPA_PLATSER` (0.155.0): `skapa.rad`, `id` är unikt inom modulen, `etikett` är `{ sv, en }` med **båda** språken. På en händelseplats pekas `komponent` ut som en route-vy. På `inspelning.mal` är `spara` en funktion och `komponent` avvisas. På `skapa.rad` (0.155.0, lifehub.app#491) är det `{ plats, id, etikett, ikon, onSkapa }`: `ikon` är ett React-element, `onSkapa({ grupp })` är en funktion som anropas när raden väljs i plusmenyn eller långtrycket, och `komponent`, `spara`, `maxSekunder` och `skapa` avvisas. `ikon` och `onSkapa` avvisas på alla andra platser. På `bibliotek.visare` (0.361.0, lifehub.app#1842, `BIBLIOTEK_PLATSER`) är det `{ plats, id, etikett, filtyper, komponent }` och valfritt `tolkar` och `exportera`: `filtyper` är filtyperna modulen äger, `tolkar` är `{ filtyper, ar(text) }` för typer den delar med andra, `komponent` får `{ innehall, namn, fyll }`, och `exportera({ innehall, namn })` gör filen som Ladda ned sparar. De tre fälten avvisas på alla andra platser. ⛔ **En plats som inte finns avvisas vid uppstart**, med modulens namn och fältet i felet: platserna är ramverkets, och en app ändrar aldrig en ramverksyta (beslut 0003). Valfritt som `typer`, och den byggda modulen bär alltid en lista. Se [Tillägg på ramverkets ytor](#tillägg-på-ramverkets-ytor-0600-251) |
| `installningar` | modulens egna inställningar per grupp (0.88.0) | En lista `{ id, namn, hint?, typ, forval }`. `typ` är `boolean` eller `text`, `namn` är `{ sv, en }` med båda språken, `forval` är `true`/`false` eller en text. Valfritt som `typer`: utelämnat blir `[]` på den byggda modulen. ⛔ Id `visaIHuvudmenyn` är reserverat och kastas. Pinnen till huvudmenyn är ramverkets och skrivs på gruppen, inte som ett fält modulen deklarerar. Se [Modulens inställningar](#modulens-inställningar-0880) |
| `kopplingar` | kopplingar modulen visar i sina inställningar (0.89.0) | En lista `{ id, namn, hint?, behorigheter }`. `behorigheter` är `{ sv, en }`, eller `[]` när inga är angivna. Valfritt: utelämnat blir `[]`. ⛔ Ett fält som heter nyckel, token, secret, key, password eller liknande kastas. Hemligheten lagras inte här och ritas inte. Se [App-arket och modulramen](#app-arket-och-modulramen-0890) |
| `beskrivning` | en mening om vad verktyget gör (0.240.0) | `{ sv, en }`, som `namn`. Valfritt: utelämnat blir `null`, en sträng avvisas. Står i (i)-panelen på sidan Verktyg, också för ett verktyg som inte är installerat, så att den som ska lägga till det vet vad det är |
| `hjalp` | FAQ på hjälpsidan (0.92.1) | `{ rubrik, avsnitt: [{ id, fraga, svar, sokord }] }`. Valfritt: utelämnat blir `null`. Minst ett avsnitt när fältet finns. `svar` är markdown och samma sträng som sökningen läser. ⛔ Det här är inte `kallor.hjalp`. Se [Hjälp i två lager](#hjälp-i-två-lager-0921) |
| `karna` | modulen är en del av ramverket (0.106.0, #386) | Ett booleskt värde, förval `false`; allt annat kastar. En kärnmodul finns alltid i varje grupp: `medKarna(ids, moduler)` lägger den sist i gruppens `moduler` när den saknas, den står aldrig bland det som kan installeras, och dess På går inte att stänga av. ⛔ Läsvägen och inte en skrivning: en grupp sparad utan kärnan får tillbaka den när den läses. Meddelanden är kärna i lifehub.app (CP 2026-10-14). |

⛔ **VARJE FÄLT KRÄVS, ÄVEN DE TOMMA.** En modul utan vyer skriver `routes: []`,
en modul som inte fyller någon yta skriver `kallor: {}`, en modul som inte
kan skapa något skriver `skapar: []`, och en modul utan kort i hubben skriver `hubb: null`. Skälet är
arbetsreglernas punkt 5: tomhet är ett svar och inte en utelämnad rubrik. Vore
fälten valfria såg en modul utan routes likadan ut som en modul som glömt sina,
och den andra är ett fel.

⛔ **MANIFESTET ÄR DATA, BETEENDET REFERERAS UR DET.** Komponenter och källornas
funktioner bor inte i manifestet, de pekas ut av det. Samma väg A som
katalogerna ([#111](https://github.com/cllp/ops-framework/issues/111)): data går
att läsa, jämföra och validera, medan en funktion bara går att köra.

⛔ **VALIDERINGEN KÖRS VID UPPSTART**, i samma form och av samma skäl som
`validateNav` och `validateKatalog`. En trasig modul som upptäcks vid första
klicket är ett fel i knäet på användaren.

#### Tillägg på ramverkets ytor (0.60.0, #251)

⛔ **En app ändrar aldrig en ramverksyta. Den pluggar bara in där ytan har lämnat en plats**
([beslut 0003](docs/beslut/0003-appar-ytor-och-tillagg.md)). Saknas platsen öppnar ramverket den, en gång, för alla appar.

```js
import { defineModule, HANDELSE_PLATSER } from "ops-framework";

export const omrostning = defineModule({
  id: "omrostning",
  namn: { sv: "Datumomröstning", en: "Date poll" },
  nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: null,
  tillagg: [
    { plats: "handelse.sektion", id: "rostning", etikett: { sv: "Omröstning", en: "Poll" }, komponent: Rostning },
    { plats: "handelse.atgard", id: "ny", etikett: { sv: "Ny datumomröstning", en: "New date poll" }, komponent: NyRostning },
  ],
});
```

| Plats | Var den ritas | Komponenten får |
|---|---|---|
| `handelse.sektion` | En sektion i `OpsHandelsePanel` efter informationsrutan, med `etikett` som rubrik | `{ handelse, grupp }` |
| `handelse.atgard` | En rad i plusmenyns händelsedel, direkt efter "Ny händelse". Komponenten **är** raden (normalt en `OpsPanelRow`), och listan stängs när man trycker i den | `{ handelse: null, grupp }`: plusset öppnas utan en händelse |
| `handelse.skapa` (0.127.0) | En ruta i formuläret för en NY händelse, direkt efter "Kräv svar". Bara vid skapande (inte när en händelse ändras), bara i en gruppkalender, bara för påslagna moduler. Tillägget bär `skapa`: `datumEjSatt(varde) => boolean` (sant döljer appens datumfält, och händelsen skrivs UTAN `datum`), `fel(varde) => string[]` (skäl att inte spara än) och `efterSkapa({ handelseId, varde, grupp })` (anropas en gång efter att händelsen är skriven). Minst en av de tre. Formuläret får `tillagg: { datumEjSatt, fel, efterSkapa(handelseId) }` bara när något ritas, och känner inget tilläggs namn | `{ grupp, varde, onVarde }`: skalet håller `varde` per tillägg (`undefined` tills `onVarde` anropats, nollställt när formuläret öppnas) och tolkar det aldrig |
| `inspelning.mal` | Ett mål i den delade inspelaren (`OpsInspelning`), nått bara genom modulens egen rad (0.99.0: mikrofonen erbjuder appens mål från `talk.mal`, inte modulens). Bara när modulen är påslagen. `malForInspelning` slår ihop listan | `spara({ blob, mimeType, sekunder, rapportera, grupp })`. Ingen komponent: ramverket ritar valet. Valfritt (0.93.0): `maxSekunder`, ett positivt heltal, längsta inspelningen målet tar emot. Utelämnat gäller TALK:s 120 sekunder. Bibliotekets mål anger `IDE_MAX_SEKUNDER` (600). Skalet hårdkodar inte Biblioteket, så taket är målets eget |
| `installningar.sektion` (0.140.0) | En sektion i appens inställningar: en rad i listan och en egen panel, med `etikett` som rubrik. ⛔ **Ramverket äger inte appens inställningsvy, så APPEN ritar platsen:** den lägger `installningsSektioner({ moduler, grupp, sprak, extra })` i sin sektionslista till `OpsInstallningar`. Utan anropet erbjuds appen under "Verktyg som kan läggas till", installeras och syns ingenstans. Ikon, beskrivning och antal är appens (tillägget bär bara etiketten). Komponenten får `{ ...extra, grupp }` och kan vara `lazy` | `{ grupp }` plus det appen lägger i `extra` (till exempel `kanAndra`). `grupp` kan inte skrivas över |
| `bibliotek.visare` (0.361.0) | En fil av modulens egen typ, i Biblioteket, en äldre version, eget fönster och en delad länk. Ramverket hämtar filen och ger modulen texten. Är modulen borttagen ur gruppen står en gemensam rad, och filen ligger kvar | `{ innehall, namn, fyll }` |

Ytorna ritar **bara tillägg från moduler som är påslagna i gruppen** (`grupp.moduler`), och en avslagen moduls
komponent anropas inte. `OpsHandelsePanel` tar `moduler` (ur `validateModuler`) och `grupp` (gruppen händelsen hör till).
Skalet tar `skapa.moduler` och `skapa.aktivGrupp` (den aktiva gruppen; `aktivGrupp.id` måste vara `skapa.lage`, annars
kastar skalet). Filtret är **`tillaggFor({ moduler, grupp, plats })`**, så beslutet går att pröva utan att rita.

**`synsPa(modul)`** härleder var en app syns: `{ egenYta, ytor }`, där egen yta är `nav` eller `hubb` och `ytor` är nycklar i
**`PLATSYTOR`** (`handelse` heter "Händelser", `inspelning` heter "Inspelning", `installningar` heter "Inställningar", `bibliotek` heter "Biblioteket"). **`synsPaText`** gör raden av det, och skriver ut att appen inte syns någonstans
i stället för en tom rad. `OpsGruppFormular` visar den på varje app. **`PLATSER`** är alla platser, härledd ur ytornas listor.

⛔ **En app vars enda yta är en sektion i Inställningar** (Bokning i LifeHub) deklarerar `{ plats: "installningar.sektion", id, etikett, komponent }` och har `hubb: null`. Det gör den till en tilläggsmodul (`arBaraTillagg`), så Verktyg erbjuder den med "Syns på: Inställningar". Händelsen: CP 2026-10-23, "Jag har slått på bokning överallt, men kan inte se den under appar att kunna installera." Före platsen hade ramverket ingen uppgift om att modulen hade en yta alls.

⛔ **`validateModuler` FÅNGAR DET SOM INTE SYNS I ETT MANIFEST.** Två moduler med
samma `id`, samma route eller samma samling är var för sig giltiga och
tillsammans ett fel: den ena skriver över den andra, och vilken avgörs av
registreringsordningen. Det är den sortens fel som uppträder som "ibland".

⛔ **FORMEN PÅ VARJE KÄLLA HÖR TILL [#129](https://github.com/cllp/ops-framework/issues/129), INTE HIT.**
Manifestet vet vilka ytor som finns och att modulen pekat ut en funktion per yta
den fyller. Att låtsas validera radernas form redan nu vore en vakt som utlovar
ett skydd den inte har.


#### De tre ytorna: Sök, Notiser och Översikt

[#140](https://github.com/cllp/ops-framework/issues/140),
[#141](https://github.com/cllp/ops-framework/issues/141),
[#142](https://github.com/cllp/ops-framework/issues/142). Alla tre läser ur
registret och äger sin egen tomhet, sitt fel och sin väntan.

| Yta | Komponent | Vad modulen ska ge för att synas rätt |
|---|---|---|
| Sök | `OpsSok` | `{ id, titel }` minst. `text` blir radtexten under titeln, `href` gör träffen öppningsbar. Träffarna grupperas per modul, så skicka in `modulnamn` för läsbara rubriker |
| Notiser | `OpsNotiser` | `{ id, titel, prio }`. `prio` ur `NOTISPRIO` styr ordningen: brådskande först. `text` och `href` är frivilliga |
| Översikt | `OpsOversikt` | `{ id, titel: { sv, en }, vy }`. Vyn får hela widgetraden som props, så lägg det den behöver på raden |

⛔ **Ramverket indexerar inte.** Sök frågar källorna och visar vad de ger. Hur
en modul söker är modulens sak, och ett index här hade varit en andra kopia av
modulens data.

⛔ **Sök frågar inte på ett tomt fält.** En modul som får en tom söksträng
skulle rimligen svara med allt den har, och det är inte ett sökresultat utan en
lista som ser ut som ett. Tomheten bär dessutom sökordet: "Inga träffar för
fakura" visar stavfelet, som är den vanligaste orsaken till noll träffar.

⛔ **Läsmärket i Notiser är ramverkets data, inte modulens.** Appen skickar in
`lasta` och får `onLast`, precis som `lasmarken` redan fungerar i bolag-ops. En
modul som ägde läsmärket hade behövt känna till användarna.

⛔ **Räknaren kan inte nå en grupp jag inte är med i**, och det följer av
kontraktet i stället för av en kontroll: källan frågas per grupp, och en grupp
jag inte är medlem i frågas aldrig. `olasta(poster, lasta)` är en ren funktion,
så räkningen går att mäta utan att rita en panel.

⛔ **Översikten är alltid en grupps**, till skillnad mot Händelser. Ett kort som
blandar två verksamheters siffror är ett kort ingen kan handla på.

⛔ **En widget som saknas i gruppens ordning hamnar sist, inte utanför.** En ny
modul ska dyka upp, inte vara osynlig tills någon redigerat en lista de inte
visste fanns. `iOrdning(widgets, ordning)` är ren och provad.

⛔ **En tom översikt säger varför och vart.** Ett tomt rutnät läser man som att
det är trasigt.

#### Exempelmodulen: kopiera `examples/paminnelser/`

[#131](https://github.com/cllp/ops-framework/issues/131). En liten, fullständig
modul: en samling med fältlista, en nav-post, en route, alla sex källorna och
en egen katalog med två kategorier, på svenska och engelska.

⛔ **`check-exempelmodul` håller README och exemplet i takt.** Varje
manifestfält, varje samlingsfält och varje källtyp måste finnas både i det här
avsnittet och i exemplet. Ett fält koden har men README saknar är ett fält
ingen hittar; ett fält README lovar men exemplet inte visar är ett löfte utan
täckning. Fältlistorna läses ur `src/lib/modul.js`, så vakten är inte en tredje
sanning som själv kan glida isär.

### Prova en modul innan den lämnas till granskning (0.56.0, #244)

CP 2026-10-04: en agent ska kunna bygga en LifeHub-app, och den ska "falla in i ramverket". Koden granskas av någon annan
än den som skrev (arbetsreglernas punkt 9), och granskaren ska inte behöva läsa modulen rad för rad för att veta att den
håller kontraktet. Det svaret ger en körning:

```
node node_modules/ops-framework/scripts/prova-modul.mjs src/moduler/ekonomi/index.js --grupp <en grupp med data>
```

Kommandot provar modulen genom samma vägar appen använder, inte genom egna regler:

| Steg | Vad som provas |
|---|---|
| manifestet | `validateModuler` godkänner det |
| källan `<yta>` | ytan anropas genom `skapaKallregister` för gruppen, och varje rad godkänns av registret. Noll rader är ett godkänt svar och skrivs ut som "0 rader" |
| källan `<yta>`, en annan grupp | för händelser, sök och notiser (`GRUPPDATAYTOR`): en grupp modulen inte har data för (`PROV_FRAMMANDE_GRUPP`) ska ge noll rader. Annars filtrerar källan inte på gruppen den fick, och det är så en grupps data läcker till en annan |
| typer för `<yta>` | modulens bidrag per yta, utskrivna |

Varje steg skrivs ut, också de godkända, och kommandot avslutas med 1 när ett steg faller. `provaModul(manifest, { groupId })`
och `provrapport(svar)` finns som funktioner för en app som vill köra samma sak i sina prov. Exempelmodulen går igenom alla
16 steg.

⛔ **Manifestet importerar sin vy med `lazy`, och det är inte en
prestandafråga.** Regelgeneratorn körs i ett Node-skript i appens CI, och Node
kan inte läsa JSX. Med en direkt `import ... from "./Vy.jsx"` faller det
skriptet på "Unknown file extension .jsx", långt från sin orsak. Med `lazy` är
vyn ett löfte som bara webbläsaren infriar, och manifestet är ren JavaScript.

⛔ **Exemplet monteras inte i scaffold-mallen.** Mallen är vad varje ny app
startar från, och en app som föds med en Påminnelser-modul ingen bett om är kod
någon måste ta bort innan den kan börja. Beviset att modulen fungerar är dess
egna prov, som kör den genom registret och generatorn.

#### Källorna: hur en modul fyller ramverkets ytor

[#129](https://github.com/cllp/ops-framework/issues/129). Ramverket äger ytorna,
modulen fyller dem. **Ramverket anropar, modulen svarar**, aldrig tvärtom: en
modul som kunde skjuta in rader när den ville hade gjort ordningen på en yta
till en fråga om vem som hann först.

⛔ **Varje anrop bär exakt en grupp, den aktiva.** Frågan är `{ groupId }`, typen
kräver det, och körtiden upprepar kravet. Modulen ser aldrig fler än en grupp per
anrop, och en rad som bär ett annat `groupId` än frågans kastar med modulens namn
i felet (0.35.0, #190).

```js
import { defineModule, skapaKallregister } from "ops-framework";

const liv = defineModule({
  id: "liv",
  namn: { sv: "Liv", en: "Life" },
  nav: [{ href: "/liv", label: "Liv" }],
  routes: [{ path: "/liv", vy: LivVy }],
  samlingar: ["matningar"],
  kallor: {
    // Händelser och kalendern. Formen är OpsEvent, samma som OpsEventList ritar.
    handelser: async ({ groupId }) => [{ id: "m1", title: "Mätning", daysLeft: 3 }],

    // Sök. En träff som går att välja mellan andra.
    sok: async ({ groupId, text }) => [{ id: "m1", titel: "Mätning 1", text: "72 kg", href: "/liv/m1" }],

    // Hjälp, per route. Modulen avgör vilka av sina sidor den svarar för.
    hjalp: async ({ groupId, route }) => (route === "/liv" ? [{ titel: { sv: "Om Liv" }, text: { sv: "Så funkar det." } }] : []),

    // Notiser, med brådska ur NOTISPRIO.
    notiser: async ({ groupId }) => [{ id: "n1", titel: "Dags att mäta", prio: "normal" }],

    // Ett kort på Översikt. Vyn pekas ut, den bakas inte in.
    widgets: async ({ groupId }) => [{ id: "w1", titel: { sv: "Senaste mätningen" }, vy: SenasteKort }],

    // En egen katalog i inställningsvyn. Kategorierna granskas av katalogmotorn.
    kataloger: async ({ groupId }) => [{ id: "sorter", namn: { sv: "Mätsorter" }, kategorier: [vikt, puls] }],
  },

  // Plusset. Ramverket ritar fliken och typväljaren, MatningForm ritar fälten.
  skapar: [{ id: "matning", namn: { sv: "Mätning" }, ikon: "hjarta", katalog: "sorter", form: MatningForm }],
});

const register = skapaKallregister([liv]);
```

| Källa | Raden | Ytan som ritar den |
|---|---|---|
| `handelser` | `OpsEvent`: `{ id, title, daysLeft }` plus det `OpsEventList` tar | `OpsModulHandelser` |
| `sok` | `{ id, titel, text?, href? }` | Sök, [#140](https://github.com/cllp/ops-framework/issues/140) |
| `hjalp` | `{ titel: { sv, en }, text: { sv, en } }` | `OpsModulHjalp` |
| `notiser` | `{ id, titel, text?, prio, href? }` | Notiser, [#141](https://github.com/cllp/ops-framework/issues/141) |
| `widgets` | `{ id, titel: { sv, en }, vy }` | Översikt, [#142](https://github.com/cllp/ops-framework/issues/142) |
| `kataloger` | `{ id, namn: { sv, en }, kategorier }` | `OpsModulKataloger` |

⛔ **`OpsModulKataloger` skriver en "Används i"-rad ovanför varje katalogsektion (#164), härledd ur registret och aldrig handskriven.** Modulens visningsnamn kommer ur den nya `register.modulNamn(modulId)`, och listan över vilka moduler som delar en katalog byggs av vilka rader ur `kataloger` som bär samma `id`, oavsett vilken modul som lämnade dem. Registrerar två moduler samma katalog-id visas båda namnen på raden, hos båda. Tomhet är ett svar (arbetsreglernas punkt 5): hittar registret ingen modul skrivs raden ut ändå, som "Används inte av något verktyg just nu."

⛔ **`KALLTYPER` bär alla sex även innan ytorna finns.** En modul ska kunna
deklarera en sökkälla i dag och få den ritad den dag Sök byggs, utan att skriva
om sitt manifest.

⛔ **Formen prövas när raden kommer, inte när modulen registreras.** Vad en
funktion RETURNERAR går inte att veta förrän den anropats, och att låtsas annat
vore en vakt som utlovar ett skydd den inte har. Det som går att avgöra vid
uppstart gör `defineModule`: att ytan finns och att modulen pekat ut en
funktion. Felet vid anropet namnger **modulen, ytan och radnumret**, eftersom
ett formfel i en app med fem moduler annars är en halvtimmes letande.

⛔ **En utebliven retur är ett fel, inte tomhet.** Noll rader skrivs `[]`. En
källa som glömt sitt `return` ser annars ut som en källa utan rader, och då
letar man i datan efter något som aldrig lämnade koden.

⛔ **`modulId` stämplas av registret, det tas inte från raden.** En modul som
kunde sätta det själv kunde sätta någon annans, och ytans svar på "vem bidrog
med den här raden" vore då modulens påstående.

⛔ **Tre tomheter, tre texter.** `useKallor` skiljer på att ingen modul fyller
ytan (`fyller` är tom), att modulerna svarade utan rader (`tomt`) och att
hämtningen pågår (`laddar`). Slås de ihop står det "allt är gjort" medan
sanningen är att ingenting frågades.

#### Skapa-kontraktet: plusset

[#150](https://github.com/cllp/ops-framework/issues/150). Källorna läser in i
ramverkets ytor. `skapar` är samma kontrakt åt andra hållet: **vad modulen kan
skapa, och var typen väljs ur.**

```js
import { OpsAppShell, skaparFor, kontrolleraSkaparkataloger, typerAttValja, skapalaget } from "ops-framework";

// Registreringarna för den aktiva gruppens PÅSLAGNA moduler, i registreringsordning.
const registreringar = skaparFor(moduler, grupp.moduler);

// Så tidigt det går: kastar när en registrering pekar på en katalog gruppen inte har.
kontrolleraSkaparkataloger(registreringar, kataloger.map((k) => k.id));

<OpsAppShell
  // ...
  skapa={{
    // Idag/kalendern och Inkorgen är RAMVERKETS egna vyer, inte moduler (#168):
    // deras "Ny …"-rader ritas FÖRST, före modulernas.
    handelse: appenAktiverarHandelser ? <NyHandelseForm /> : undefined,
    arende: appenAktiverarInkorg ? <NyttArendeForm sortAlternativ={SORT} /> : undefined,
    registreringar,
    lage,
    kataloger,
    ikonRitare,
    onKlar: (arg) => uppdateraNagot(arg),
  }}
/>
```

⛔ **#168, CP:S SKÄRMINSPELNING 2026-09-28: EN POPOVER UNDER PLUSSET, EN
RIKTIG MODAL PER RAD.** 0.27.0 (#164, korrigering D) gjorde plusset till en
platt lista, men listan LÅG KVAR i samma yta och bytte sitt eget innehåll till
typval+formulär+en "Tillbaka"-länk. Mätt mot SessionStudio (`ss-skapa-meny.png`)
är plusset en Radix-POPOVER precis som skalets meny, och ett tryck på en rad
öppnar en RIKTIG modal med sin egen stängknapp, aldrig en andra vy inuti
popovern. `OpsSkapa` ritar numera BARA listan (och de två tomlägena); popovern
och modalen hör hemma i `OpsAppShell props.skapa`, som är den yta som äger
plusknappen. Modulkontraktet är OFÖRÄNDRAT (#150/#153): modulen registrerar
fortfarande vad den kan skapa.

### Skapa är en panel, inte en modal (0.31.0)

CP 2026-09-29: "Skapa nytt i ramverket. Låt det vara paneler istället för modaler precis som i sessionstudio." Och, med en
skärmbild från telefonen (390 px, "Nytt ärende"): arket började direkt under statusraden och täckte hela appens huvud, nästa
fält klipptes utan synlig knapprad, och valkorten var höga med stor text och mycket luft. Före 0.31.0 öppnade en rad i plusset en
`OpsModal`; nu öppnar den `OpsSkapaPanel` (en intern komponent, ingen export), som SS "Ny grupp" (`GroupEditRouteView.jsx:36-47`,
`ManageGroupModal.jsx:454,479,640`).

| Del | Beteende |
|---|---|
| Dator (från `md`) | En sida i innehållskolumnen. Huvudet och gruppanelen står kvar. "‹ Tillbaka" överst, rubrik, formuläret i en kolumn (högst 880 px, centrerad) och en FAST knapprad längst ned till höger: `Avbryt` som textknapp, `Spara` som fylld accentknapp. |
| Telefon (under `md`) | Helskärm (`fixed`, 0,0 mot hela vyn) med en egen rubrikrad (Tillbaka och titel), en kropp som rullar och en knapprad som ligger kvar inom `--safe-bottom`. Bottenraden täcks. Höjden följer `visualViewport`, så med tangentbordet uppe ligger både det aktiva fältet och knappraden ovanför det. |
| Adress | `?skapa=<handelse\|arende\|registreringens id>` läggs i adressen vid öppning, så webbläsarens Tillbaka fungerar och panelen går att länka till. `skapa.adress: false` stänger av det för en app vars router inte tål att någon annan skriver i historiken. |
| Tillbaka | Appens vy är kvar i DOM:en, dold, medan panelen visas: Tillbaka återställer exakt den vy och rullposition man kom från. |
| Roll | Panelen är en region med rubrik, aldrig `role="dialog"`: den är en del av sidan, inte ett lager över den. |

⛔ **KNAPPRADEN ÄR SKALETS, FORMULÄRET ÄR APPENS.** Ett moduls- eller händelseformulär får `{ groupId, typ, mal, formId, onKlar }`. Ger
formuläret sitt `<form>` `id={formId}` och skickar appen `skapa.sparaEtikett`, ritar skalet `Spara` som `type="submit" form={formId}` i den
fasta knappraden. Utan `sparaEtikett` har formuläret en egen knapp och bara `Avbryt` är skalets. Övriga etiketter: `avbrytEtikett`,
`tillbakaEtikett`, `skapasIEtikett`, `skapaIRubrik`. `OpsButton` fick propen `form` för det här.

⛔ **`skapa.arende` får också `onKlar` (0.44.0, bolag-ops#508)**: `({ formId, mal, onKlar, forifyllt }) => nod`. (0.103.0) `forifyllt` är `{ rubrik, beskrivning }` när panelen öppnats av TALK-fältets ikon Ärende, annars `null`; läs den i fältens förvärden. Händelseformuläret (`HandelseSkapare.form`) får samma `forifyllt`. Anropa den efter en lyckad skrivning, så stängs panelen och skalets Spara med den. Utan den kunde formuläret visa sitt kvitto men inte stänga panelen, och Spara stod kvar och pekade på ett formulär som inte fanns längre: CP visste inte om ärendet var sparat. Säg att det sparades någon annanstans än i panelen som stängs, till exempel med en toast.

#### Ny grupp (0.32.0, #180)

CP 2026-09-29 23:30: "Skapa grupp och bjuda in till grupp finns inte ännu. Skapa grupp i web skall ha samma funktion som i SessionStudio."
`skapa.grupp` är en FUNKTION `({ formId, onKlar }) => nod` som ritar formuläret, normalt `OpsGruppFormular`:

```jsx
<OpsAppShell
  skapa={{
    grupp: ({ formId, onKlar }) => (
      <OpsGruppFormular
        formId={formId}
        onKlar={onKlar}
        onSkapa={({ grupp, inbjudningar }) => skapaGruppCallable({ grupp, inbjudningar })} // svarar { groupId, tillagda, inbjudna, fel }
        onSkapad={(groupId) => navigate(`/grupp/${groupId}`)}
      />
    ),
    sparaEtikett: "Spara",
  }}
/>
```

Med `skapa.grupp` får plusset raden "Ny grupp" (efter Ny händelse och Nytt ärende, som SS plusmeny), och "Skapa grupp" i gruppanelen (utfälld och infälld) öppnar SAMMA panel. ("Byt grupp"-arket på telefon hade samma knapp till 0.36.0; den är borttagen i 0.37.0.) `grupper.onSkapa` behövs då inte, och om båda finns vinner `skapa.grupp`: en väg att skapa en grupp är en sanning. Adressen är `?skapa=grupp`. `nyGruppEtikett` byter radens namn och panelens rubrik.

⛔ **Väntan när gruppen skapas (0.129.0, cllp/lifehub.app#365).** Medan `onSkapa` pågår är panelens `Spara` upptagen (snurra, `aria-busy`, spärr) och en `role="status"`-rad bredvid knapparna säger vad som pågår: "Skapar gruppen", eller "Skapar gruppen och skickar en inbjudan" / "... skickar 3 inbjudningar" (räknat ur samma lista som skickas, med en adress som står kvar i fältet), och "Sparar" i redigeringsläge. Formuläret rapporterar till panelen (internt, `useSkapaPanelStatus`), och utanför en panel skriver det samma text i en egen rad längst ned. Texterna byts med `etiketter.skapar`, `skaparEnInbjudan`, `skaparFlera` (`{n}`) och `sparar`. ⛔ **Texten säger bara det ramverket ser:** `onSkapa` är ETT anrop, så det finns ingen procent och inga "steg 2 av 4". Vad servern gör emellan (läsa, skriva gruppen och ägaren i en batch, sedan en inbjudan i taget) syns inte härifrån. `Avbryt` är orört under väntan.

`OpsGruppFormular` (props `formId`, `onSkapa`, `onSkapad`, `onKlar`, `sprak`, `etiketter`) har SS `ManageGroupModal`s ordning: en hopfälld rad **Visuell identitet** (märket i vald färg som förhandsvisning, sex färgprickar, ikonrutor med en "Aa"-ruta för initialer och ett fält för egna initialer, 1 till 3 tecken), **Gruppnamn** (krävs), **Beskrivning**, **Ort**, **Medlemmar** (e-post, roll Admin eller Medlem, Lägg till, listan före spara) och **Mer inställningar** (hopfälld, med E-postspråk).

⛔ **BILDEN LADDAS UPP FÖRST NÄR GRUPPEN FINNS**, som i SS (`!isNew && form.id`): en lagringssökväg bär gruppens id. Formuläret säger det, och `onSkapad(groupId, svar)` ger appen id:t att navigera till gruppens sida med. ⛔ **Faller en inbjudan visas det:** panelen stängs inte utan visar vilka adresser som inte blev av och varför. ⛔ **Stängningen går inte bakåt i historiken** (`onKlar` gör `replaceState`, inte `history.back()`), så appens navigering efter `onSkapad` inte ångras av ett sent `back`.

⛔ **Färg och ikon i märket ritas överallt** (`OpsGruppanel`, `OpsGruppvaxlare`, `OpsGruppSida`, `OpsGruppFormular`): `GruppanelGrupp` tar `farg` och `ikon`, `gruppmarkeProps(grupp)` gör dem till det `OpsIdentity` behöver (`kulor`, `icon`, `initialer`). Sedan 0.65.0 (#265) ritas märket som ikonen i gruppens färg på en tonad platta av samma kulör.

⛔ **Färgen är en KULÖR, inte en fri färg** (0.65.0, #265). `farg` är `kulor:<0-359>` (`kulorTillFarg`, `fargTillKulor`, `GRUPPKULOR_FORM`); ljusheten och mättnaden står i temat (`--gruppmarke-*` i tokens.css) för ljust och mörkt läge, och `check-gruppfarg` mäter kontrasten för alla 360 kulörer. `GRUPPKULORFORSLAG` är tolv snabbval med namn, och `narmasteKulornamn(grader)` ger det närmaste, som reglagets uppläsning bär ("227 grader, Turkos"). De sex äldre tonerna (`PROFILFARGER`, `"1"` till `"6"`) läses vidare och ritas i sin egen kulör; `gruppKulor(grupp)` ger kulören för en grupp, också en utan sparad färg (ur `id`).

⛔ **Ikonen är ett Lucide-namn ur en sökbar katalog, aldrig ett index** (0.65.0, #265). `GRUPPIKONKATALOG` är 187 ikoner med Lucides sökord, och varje ikon har ett unikt svenskt namn (`GRUPPIKON_SVENSKA`, `gruppikonEtikett(namn, sprak)`) som skärmläsaren läser och som också är ett sökord; `sokGruppikoner(fraga)` söker på sökorden och svenska synonymer, `forslagUrGruppnamn(namn)` förfiltrerar ur gruppens namn ("Bandet" ger musikikonerna), `VANLIGA_GRUPPIKONER` är de tjugo som visas innan något skrivits, och `gruppikonKomponent(namn)` ger komponenten med ramverkets streckvikt. De tio äldre id:na i `GRUPPIKONER` (grupp, portfölj, byggnad, hus, bok, jordglob, stjärna, hjärta, blixt, krona) läses vidare och ritas med samma Lucide-ikon som förut (`ARV_GRUPPIKON`). `GRUPPINITIALER_FORM` är formen `initialer:AB`.

⛔ **Personen har samma märke som gruppen** (0.70.0, cllp/lifehub.identity#27). `Anvandare.ikon` är ett namn ur samma katalog och `Anvandare.farg` är `kulor:<0-359>`; `byggAnvandare` tar emot dem (`arGiltigProfilikon`, `arGiltigGruppfarg`) och avvisar allt annat, också `initialer:AB` och `kulor:007`. De sex äldre ikon-id:na (`PROFILIKONER`) ritas med samma Lucide-ikon som förut (`ARV_PROFILIKON`: person blir user, leende blir smile ...), och tonerna `"1"` till `"6"` med sin kulör (`ARV_TON_KULOR`). Ingenting skrivs om i databasen. `personmarke(person)` ger kulören, katalognamnet och initialerna; `personmarkeProps(person)` ger det `OpsIdentity` behöver, och `OpsProfil` ritar personen med den.

#### `ops-framework/gruppmarke`: märket utan React (0.70.0)

En app utan React (LifeHubs Identity) ritar och väljer samma märke ur en egen ingång, utan att skriva en kopia (regel 2). Mätt i identitys bygge: ingången med SVG-datan lägger till 23,5 kB gzip, React med gruppväljaren hade lagt till 103,6 kB, och samma funktioner ur rotens `ops-framework` 36,9 kB.

```js
import { GRUPPIKONKATALOG, sokGruppikoner, gruppikonSvg, personmarke, kulorTillFarg } from "ops-framework/gruppmarke";
```

- **Katalogen och sökningen:** `GRUPPIKONKATALOG`, `GRUPPIKON_LUCIDEVERSION`, `sokGruppikoner`, `forslagUrGruppnamn`, `VANLIGA_GRUPPIKONER`, `GRUPPIKON_SVENSKA`, `gruppikonEtikett`.
- **Ikonen som SVG:** `gruppikonSvg(namn, storlek)` ger `<svg>` med samma attribut och innehåll som `gruppikonKomponent(namn)` ritar; `GRUPPIKON_SVG` är innehållet per namn, genererat ur `lucide-react` med `react-dom/server` av `scripts/generate-gruppikoner.mjs`. `gruppikonNamn(ikon)` ger katalognamnet för ett sparat värde, också ett äldre grupp- eller profil-id (`ARV_GRUPPIKON`, `ARV_PROFILIKON`).
- **Kulören:** `GRUPPKULORFORSLAG`, `GRUPPKULOR_FORM`, `ARV_TON_KULOR`, `fargTillKulor`, `kulorTillFarg`, `gruppKulor`, `narmasteKulornamn`, `arGiltigGruppfarg`. Färgen ritas med klasserna `.ops-gruppmarke` och `.ops-grupp-kulorruta` och variabeln `--grupp-kulor`, som redan följer med `ops-framework/tokens.css`.
- **Senast använda**, per webbläsare och delad med gruppväljaren: `SENASTE_NYCKEL`, `MAX_SENASTE`, `lasSenasteGruppikoner`, `sparaSenasteGruppikon`.
- **Personen och formerna:** `personmarke`, `arGiltigProfilikon`, `PROFILIKONER`, `PROFILFARGER`, `GRUPPINITIALER_FORM`, `initials`.

⛔ `check-gruppmarke` följer grafen från ingången och blir röd om den når något paket (React, lucide-react eller annat) eller en fil utanför `src/lib/`, och om en export saknas här.

#### Gruppkortet, detaljsidan och redigering (0.32.0, #180 G2)

Kolumnbredden är SS per formulär: `OpsSkapaPanel` tar `kolumn`, `"smal"` (672 px, SS `GroupEditRouteView`, gäller Ny grupp, Redigera grupp och Nytt meddelande) och `"bred"` (896 px, SS `EventEditRouteView`, gäller händelse, ärende och moduler). Skalet väljer.

- **Kortet i `OpsGruppanel`** har (i) (`onInfo(id)`, appen öppnar `OpsGruppSida`) och en penna (`onRedigera(id)`), båda uppe till höger efter appens egna `atgarder`. ⛔ **Pennan ritas bara för `roll` `agare` eller `admin`**, som SS `canEditGroup` (#2705): en roll som saknas ger ingen penna. Medlemsantal och avatarrad (fyra plus "+N") fanns redan som `medlemsantal` och `avatarer`. Det valda kortet har gruppens `farg` som kant och ljus bakgrund (SS `GroupCard.jsx:60-65`), märket bär `farg` och `ikon` (`GruppanelGrupp`), också i den infällda remsan. Med `skapa.redigeraGrupp` i skalet öppnar pennan samma panel som Ny grupp, i redigeringsläge (`?skapa=redigera-grupp&grupp=<id>`), annars anropas `grupper.onRedigera`.
- **`medlemsinfo(medlemskap, groupId?)`** härleder `{ medlemsantal, avatarer, medlemmar }` ur en grupps rader i `memberships` (aktiva, ägare före admin före medlem, sedan namn). ⛔ **Ingen spegelkolumn:** antalet lagras aldrig, appen listar medlemskapen (en medlem får läsa dem sedan 0.32.0) och ramverket räknar. Finns i båda ingångarna (ren fil). (cllp/lifehub.app#1552) En API-nyckel (`arNyckelmedlem`: `typ: "agent"` och uid som börjar med `api_`) räknas inte och står inte bland agenterna.
- **`arNyckelmedlem`, `NYCKELMEDLEM_PREFIX`, `medlemsraknare`, `medlemsTidText`, `medlemslistanUr`** (cllp/lifehub.app#1552). Räknaren: `1 person`, `2 personer`, `2 personer · 2 AI`. Noll AI skrivs inte ut. `medlemslistanUr` ger `{ personer, agenter }` utan nycklar. Tidstexten: "I dag 08.12". Finns i båda ingångarna.
- **`personnamn(namn, { id?, inloggad?, saknas? })` och `NAMN_SAKNAS`** (0.40.1, #218) är vad varje vy som ritar en person använder, och de finns i båda ingångarna (ren fil). ⛔ **Ett id visas aldrig för en människa.** Medlemskapets `namn` först, är raden den inloggades det namn som finns i inloggningen (`useOpsAuth().user.namn`, hämtat av vyn själv), annars radens adress (`epost`, 0.234.0; dold 0.324.0 till 0.332.0, åter reserv åt alla 0.333.0, #1456 och #1357), annars `"Okänd person"` (0.240.0, förut "Namn saknas") med `data-namn-saknas` på elementet och en varning i konsolen utanför produktion. Gäller `OpsMottagare`, `OpsMedlemmar`, `OpsGruppSida`, `OpsSvar`, `OpsMeddelanden` och `samtalsnotiser`. `skaparensNamn` svarar med tom sträng i stället för uid:ts början.
- **`NAMN_LADDAS` och `NAMN_RESERV`** (0.240.0, CP 2026-11-18: "Namn Saknas skall aldrig finnas inte ens under progress"). Medan appen hämtar namn eller adresser skickar vyn `laddar` till `personnamn` (eller `namnLaddas` till `OpsGruppSida` och `OpsMedlemmar`), och en rad utan namn och adress säger då `NAMN_LADDAS`, "Hämtar namn …", märkt `data-namn-laddas` och utan varning i konsolen. `NAMN_RESERV` är båda texterna per språk: `{ sv: { saknas, laddar }, en: { saknas: "Unknown person", laddar: "Loading name …" } }`. `usePersonnamn` väljer språk själv (`useOpsSprak`) och tar `laddar` som fjärde argument.
- **`OpsGruppSida`** är detaljsidan (SS `GroupDetailView`): tillbaka-rad, stort märke (56 px), namn, beskrivning, ort, Redigera (bara `agare`/`admin` och bara med `onRedigera`), appens `snabbval` (`{ icon, label, onClick }`, en rad om tre), och medlemslistan med en Ägare- eller Admin-etikett. `children` är appens egna sektioner under listan. SS har också discipliner, publik sida, arrangörspanel och kommande sessioner: det är SS domän eller appens.
- **`OpsGruppFormular` i redigeringsläge:** `grupp={...}` (befintlig grupp), `onSpara({ grupp })`, och bilden: `onLaddaUppBild(fil) => { sokvag, url }`, `onTaBortBild()` och `bildUrl`. Uppladdningen är appens (sökvägen bär gruppens id). Ingen medlemssektion i redigeringsläget.

⛔ **"SKAPA I" (SS `CalendarCreateDestinationSheet.jsx`).** Allt som skapas hamnar i den AKTIVA gruppen, utan gruppväljare
(0.35.0, #190), och panelens översta rad visar "Skapas i: <grupp>". Har appen egna mål i `skapa.skapaISektioner` (t.ex. "Mina
kalendrar") är raden en knapp som öppnar väljaren (en centrerad dialog på dator, ett ark på telefon: rubrik, en sektion per mål, vald
rad med accentkant, `Avbryt` längst ned). Väljaren har ingen sektion Grupper och öppnas aldrig före panelen. Den är den exporterade
komponenten `OpsSkapaI`. Ett val når formuläret som `mal: { sektion, id }`, och `groupId` är fortfarande den aktiva gruppen.

⛔ **Formulär får aldrig använda rå `<input type="date">` eller `type="time">`**: `OpsDatePicker` och `OpsTimePicker`.

⛔ **RAMVERKETS EGNA RADER FÖRST, MODULERNAS SEDAN (#168, CP:s rättelse
23:35).** Idag/kalendern och Inkorgen är inte moduler, de är ramverkets egna
vyer, och deras "Ny händelse"/"Nytt ärende"-rader hör därför inte till
`OpsSkapa`s modul-lista. `skapa.handelse`/`skapa.arende` är FÄRDIGA `ReactNode`
skalet ritar överst i popovern, en tunn avdelare, sedan modulernas rader.
⛔ Skalet vet inget om deras fält och kan därför INTE stänga modalen åt dem när
de sparat, bara via modalens egna vägar (X, Escape, klick utanför). En moduls
formulär får `{ groupId, typ, onKlar }` som förut, och `onKlar` stänger modalen
åt den.

⛔ **`OpsSkapa` tar `onValj`, inte längre `onKlar` eller `kataloger`.** Ett
tryck på en rad är ett VAL, inte ett "klart": det är popoverns ägare (skalet)
som vet vad ett val ska göra. `OpsSkapa` ritar dessutom en tunn avdelare
MELLAN MODULER (inte mellan varje rad): en modul som registrerar flera rader
ska inte se ut som flera moduler.

⛔ **`ikonRitare(namn) => ReactNode`, samma mönster som `OpsKatalogInstallning
props.ikonRitare`.** `Skaparregistrering.ikon` är ett namn ur appens EGEN
tillåtelselista; ramverket vet inte hur man ritar det. Utan `ikonRitare` ritas
ingen ikon på raden, bara ordet.

⛔ **Plusset skapar alltid i den AKTIVA gruppen.** Det finns ingen gruppväljare
(0.35.0, #190), och bara den som inte är med i någon grupp har ingen grupp att
skriva i. `skapalaget` ger tre utfall: `ingenGrupp`, `tomt` och `redo`,
och modulernas rader ritas bara i popovern när läget är `redo`. Har appen
`handelse`/`arende` visas plusset ändå: de vet inget om grupplägen, de är
appens egna, färdiga formulär. Finns varken ramverksrader eller ett `redo`-läge
ritas inget plus alls (tomhet är ett svar, arbetsreglernas punkt 5).

⛔ **Katalogkontrollen kan inte bo i `defineModule`, och det är en avvikelse från
ärendets ord "kastar vid uppstart".** Kataloger kommer ur `kallor.kataloger`,
alltså ur en funktion som frågas per grupp, och ingen lista finns förrän den
frågats. `kontrolleraSkaparkataloger` körs därför så tidigt den kan: när gruppens
kataloger är lästa. Ett fel och inte en tom lista, eftersom en tom typväljare ser
ut som en katalog någon glömt fylla.

### Modulernas typbidrag (0.42.0, #217)

CP 2026-10-01, med en skärmbild av "Nytt ärende" som listade Ärende, Bugg, Ekonomisk uppdatering, Förbättring, Kvitto/utlägg och Övrigt: "Vissa av dessa typer kommer ju med modulerna? Ekonomi t ex." Allt låg i en fast lista i appen, så en grupp utan Ekonomi såg ändå "Kvitto, utlägg". Modellen är **tre lager, och de blandas aldrig**:

1. **Appens bas.** Gruppens egna kategorier (`kataloger`, `OpsKatalogInstallning`) gäller alltid.
2. **Modulens bidrag.** `defineModule({ typer: { inkorg: [...], kalender: [...], handelser: [...], aktivitet: [...] } })`. `aktivitet` (0.55.0) är aktivitetsloggens slag, och `OpsActivityList kindMarke` ritar märket. Har gruppen modulen PÅ läggs bidragen till listan **vid render**: `bas ∪ bidrag(påslagna)`. Inget synkjobb, ingen kopia i databasen: en kopia av en modul-typ i gruppens katalog är samma faktum två gånger (arbetsreglernas punkt 2), och den glider den dag modulen byter namn.
3. **Gruppens avvikelse.** Ägaren kan **dölja** eller **döpa om** ett bidrag (`grupp.typavvikelser`), men inte skapa ett modul-id som modulen inte lämnat. Egna kategorier hör till lager 1.

```js
// Ekonomimodulen: typerna följer med modulen, ingen kryssar något i kategorivyn.
export const ekonomi = defineModule({
  id: "ekonomi", /* ... */
  typer: {
    inkorg: [
      { id: "uppdatering", namn: { sv: "Ekonomisk uppdatering", en: "Financial update" } },
      { id: "kvitto", namn: { sv: "Kvitto, utlägg", en: "Receipt, expense" }, ikon: "kvitto" },
    ],
    kalender: [{ id: "bokslut", namn: { sv: "Bokslut", en: "Closing" }, farg: 1 }],
  },
});

// I Nytt ärende: valen för gruppen, märkta, direkt in i OpsRadioGroup.
const ctx = { bas: inkorgstyper, moduler, modulerPa: grupp.moduler, avvikelser: grupp.typavvikelser };
const val = typerTillValg(typerForGrupp("inkorg", ctx), sprak);   // [{ value, label, hint? }]

// På en rad som redan är skriven: visa typen, också när modulen är av.
const typ = typenForRad(arende.typ, "inkorg", ctx);
const marke = typ ? typmarke(typ, sprak) : null;                  // «från Ekonomi», «arkiverat verktyg» eller null
```

| API | Vad |
|---|---|
| `typer` i `defineModule` | `{ inkorg, kalender, handelser, aktivitet }`, varje post `{ id, namn: { sv, en }, ikon?, farg? }`. `id` på `ID_FORM`, unikt inom ytan. `farg` en palettplats (`SLAGPLATSER`), `ikon` ett namn som appen kontrollerar mot sin tillåtelselista när det ritas. Inga faser: faserna är ramverkets och en modul kan inte påstå att den äger en. Okänt fält, okänd yta, strängnamn och dubblett-id kastar vid uppstart, med modul och fält i felet |
| `modultypId(modul, id)`, `delaModultypId(värde)`, `MODULTYPAVGRANSARE` | Värdet en rad bär för ett bidrag är **`modul:id`** (`ekonomi:kvitto`). ⛔ **Kolonet är valet:** `ID_FORM` släpper inte kolon, så gruppens egna kategorier kan aldrig få samma värde som ett bidrag, och två moduler kan aldrig krocka, hur gruppen än döper sina. En rad med `ekonomi:kvitto` vet också vilken modul den kom från när modulen är borta (se `typenForRad`). `delaModultypId` ger `null` för ett omärkt id (en egen kategori) |
| `typerForGrupp(yta, { bas, moduler, modulerPa, avvikelser, sprak? })` | Valen: gruppens egna (ej arkiverade, i sin `ordning`) följda av bidragen från **påslagna** moduler i modullistans ordning, minus de ägaren dolt, med ägarens eget namn där det finns. Varje rad bär `kalla` (`"bas"` eller `{ modul }`), `tillstand` och `modulNamn`. ⛔ **Alla fyra listorna krävs, även tomma:** en app som glömt `moduler` fick annars en lista utan bidrag och ingen anledning att undra |
| `bidragForGrupp(yta, ctx)` | Bidragen en ägare kan hantera: de från påslagna moduler, både erbjudna (`aktiv`) och dolda (`dold`). Avstängda moduler räknas inte upp |
| `typenForRad(värde, yta, ctx)` | Typen en SKRIVEN rad pekar på. ⛔ **Tappar aldrig en rad.** Egen kategori (arkiverad med) eller `null` för ett okänt omärkt id. Ett `modul:id`: `aktiv`, `dold` (ägaren dolde den, raden visar den ändå), `modul-av` (modulen är av i gruppen, namnet kvar) eller `modul-okand` (modulen eller typen finns inte längre, id-halvan visas som namn i stället för en tom etikett) |
| `typmarke(typ, sprak?)` | Märket: «från Ekonomi», «från Ekonomi, dold», «arkiverat verktyg» (både `modul-av` och `modul-okand`), eller `null` för en egen kategori. ⛔ **Härlett, aldrig skrivet för hand:** en app som skriver «från Ekonomi» själv glömmer märket på nästa yta |
| `typensUrsprung(typ, sprak?)` (0.43.0, #224) | Modulen en händelse hör hemma i, ur samma `Typval`: `{ modul: "Ekonomi" }`, `{ modul: "Ekonomi, arkiverat verktyg" }` när modulen är av eller borta, eller `null` för en egen kategori. Läggs i händelsens `ursprung` (listan och panelen), tillsammans med appens egen `url` tillbaka till posten. ⛔ **Inget eget fält i datan:** typen säger redan var händelsen kom ifrån |
| `typerTillValg(typer, sprak?)` | `[{ value, label, hint? }]` till `OpsRadioGroup`: `hint` är märket och saknas för en egen kategori |
| `OpsInstallningar`, `ORD_OPSINSTALLNINGAR`, `useInstallningspanel` | `sektioner` (`{ id, ikon?, rubrik, beskrivning?, sammanfattning?, atgard?, antal?, innehall }`), `vald`, `onValj`, `rubrik?`, `rubrikniva?`, `beskrivning?`, `tillbakaEtikett?`, `valjText?`, `sprak?`, `farliga?`, `tillbakaTill?` | **(0.69.0, #274) inställningarna som en lista med sektioner och en panel per sektion.** CP 2026-10-06: "hela inställnings-panelen är superrörig ... Sektioner kanske skall stå ensamma, med att man navigerar till en specifik panel med tillbaka-pil". Raderna är minst 56 px med ikon, rubrik (16 px halvfet), beskrivning på egen rad (14 px dämpad), antal och en chevron; panelen har tillbaka-pil, rubrik (18 px) och beskrivning. ⛔ **Den valda sektionen ligger i adressen:** `vald` och `onValj` kommer från appen, ramverket känner ingen router, och `onValj(null)` är tillbaka till listan. Då fungerar webbläsarens tillbaka och en länk till en sektion. ⛔ Ett okänt `vald` ritar listan, aldrig en tom panel. ⛔ Under 1024 px ersätter panelen listan (telefon, iPad stående); från 1024 står listan till vänster och panelen till höger, utan tillbaka-pil. ⛔ Fokus går till panelens rubrik när den öppnas och tillbaka till raden när man går tillbaka, men inte vid första ritningen. ⛔ `rubrikniva` (förval 2) gäller både sidans och panelens rubrik, eftersom panelen står ensam under 1024 px; appskalet har `h1`. ⛔ **`rubrikniva` måste vara ett heltal från 1 till 5 (0.71.1):** annat vägras med ett fel som säger värdet. Förut gav `NaN` taggen `<hNaN>` och `9` tyst `h6`. Delarna i en panel (katalogens och modultypernas rubrik, katalogens "Arkiverade", "Senaste ändringarna") hamnar en nivå under närmaste synliga rubrik; djupare än 6 ritas som `h6` med `aria-level` satt till den riktiga nivån. ⛔ `onValj(null)` ska vara `history.back()` när panelen öppnades med `pushState`, annars öppnar webbläsarens tillbaka panelen igen. ⛔ En sektion utan `innehall` vägras. ⛔ `antal: 0` ritas som 0; utelämnat ritas inget tal. `innehall` monteras bara när sektionen är vald. `useInstallningspanel()` ger `{ rubrik, rubrikId, niva }` i en panel och `null` utanför; `OpsKatalogInstallning` och `OpsModulTyper` läser den så att samma rubrik inte står två gånger. Mätt i `check-skalyta` avsnitt 43 vid 390, 820 och 1280 px. **(0.326.0, lifehub.app#1341)** `sammanfattning` är radens rad i listan (läget, "1 medlem · Bjud in") medan `beskrivning` står under panelens rubrik; utelämnad står `beskrivning` i raden som förut. `atgard` är en knapp till höger om panelens rubrik (Bjud in). `farliga` (`{ id, etikett, onValj?, bekrafta?, oppnarBekraftelse?, beskrivning?, avstangd? }`) ritas längst ned, avskilt från listan med luft och utan streck, på samma lugna yta; bara etiketten är röd. ⛔ En farlig åtgärd körs aldrig på ett tryck: `bekrafta` (`{ titel, text, knapp, vantar }`) låter ramverket visa dialogen, vars knapp kör `onValj`, väntar med verbet (`vantar`) och spärras mot dubbeltryck; `oppnarBekraftelse: true` säger att `onValj` öppnar appens egen dialog, där väntan bor. Exakt en av dem krävs, `avstangd` kräver `beskrivning` med skälet, och dubbla id vägras. `tillbakaTill` (`{ etikett, onClick }`) är en väg tillbaka ovanför sidans rubrik, till det inställningarna gäller |
| `OpsInstallningslankar` | `rader` (`{ id, ikon?, rubrik, beskrivning?, href }`), `ariaLabel`, `onNavigate?`, `tom?` | **(0.326.0, lifehub.app#1341) rader som leder till en annan sida, med samma utseende som inställningslistan.** Gruppens Verktyg: ett tryck öppnar verktygets egna inställningar, samma sida som kugghjulet i verktyget, så att varje inställning har ett hem. Länken är en riktig `<a href>`; `onNavigate(href, event)` låter appen byta sida utan omladdning. ⛔ En tom lista ritar `tom`, och utan `tom` vägras den: en tom ruta ser trasig ut. ⛔ Varje rad kräver `id`, `rubrik` och `href`, och dubbla id vägras. ⛔ I en panel ritas inget eget kort, bara raderna på panelens yta |
| `OpsModulTyper` | `bidrag` (ur `bidragForGrupp`), `yta`, `kanAndra`, `onAndra`, `sprak?`, `rubrik?`, `ikonRitare?`. Ägarens lista «Typer från verktyg»: varje rad bär märket, knapparna Byt namn och Dölj/Visa. ⛔ **Det finns ingen knapp för att lägga till:** ett bidrag finns för att en modul lämnat det. `onAndra({ yta, id, dold, namn? })` får det önskade tillståndet för ETT bidrag, appen lägger det i gruppen med `medAvvikelse`. ⛔ `kanAndra` är en artighet och inte låset: det ligger i reglerna (se nedan). Tomhet är ett svar: en grupp utan bidrag får en rad som säger det |
| `byggTypavvikelser(värde, gruppId, kandaModuler?)`, `medAvvikelse(lista, ny)`, `TYPYTOR`, `MAX_TYPAVVIKELSER`, `MAX_TYPNAMN` | Gruppens `typavvikelser: [{ yta, id: "modul:id", dold, namn? }]`. ⛔ **Skrivvägen skickar in modulerna** (`byggGrupp(rad, moduler)`) och avvisar då ett påhittat modul-id och en typ modulen inte lämnat. En avvikelse kan bara PEKA på ett bidrag, så läsvägen utan modulerna tål en gammal rad, och sammanslagningen ger en avvikelse utan bidrag bakom sig ingen effekt. En avvikelse som inte gör något (`dold: false`, inget namn) avvisas, och `medAvvikelse` tar bort den i stället för att skriva den |

⛔ **Ägaren skriver, en admin gör det inte.** `typavvikelser` står i `AGARGRUPPFALT` och inte i `ADMINGRUPPFALT`, som `moduler`: vilka moduler som är på är ägarens beslut, alltså är vad de bidrar med det också. `regelfragment()` härleder `hasOnly` och valideringen ur samma listor och gränser som `byggTypavvikelser`, för `create` och `update`. Reglerna kan inte slå upp modulernas manifest, så de kontrollerar **formen och antalet**, inte att modul-id:t finns: det avgörs av skrivvägen, och en avvikelse som pekar på ett påhittat id döljer eller döper om ingenting.

⛔ **Taket är sex, och det är mätt mot det värsta fallet.** Reglerna har ingen loop, så varje post rullas ut, och en regel får utvärdera högst 1000 uttryck per skrivning. I emulatorn nekades en giltig skrivning vid tjugo poster, och vid tio och åtta poster i dyraste formen (omdöpt namn på båda språken). Sju går igenom, sex är taket med en marginal. ⛔ **Budgeten delas med `externaDatakallor`:** reglerna validerar den listan bara när den ÄNDRAS på en uppdatering (en lista som inte ändras är redan validerad), annars hade en grupp med en full lista inte kunnat skriva ens två avvikelser.

⛔ **Gamla rader migreras inte här.** En rad som redan bär ett omärkt id (`kvitto` ur appens fasta lista) är en rad i basen tills appen flyttar den. `typenForRad` ger `null` för ett omärkt id som inte finns i basen, i stället för att gissa vilken modul det borde ha hört till. Bindningen mot Notion och GitHub hör till [#216](https://github.com/cllp/ops-framework/issues/216) och ingår inte.

### Samtal och meddelanden (0.34.0, #182, #185)

**Öppna skapa-panelen från appen (0.34.1).** `useOppnaSkapa()` ger en funktion `oppna(nyckel, extra?)` med adressens nycklar
(`"meddelande"`, `"arende"`, `"handelse"`, `"grupp"`, `"redigera-grupp"` med `{ groupId }`, eller en registrerings id). Den använder
skalets `oppnaSkapa`, så `?skapa=` och Tillbaka fungerar som ur plusset. Använd den i stället för
`window.location.assign(...?skapa=meddelande)`. Saknas posten i `skapa`, eller anropas hooken utanför `OpsAppShell`, kastas ett fel.
Skalet öppnar också en `?skapa=` vars post kommer efter monteringen (t.ex. `skapa.grupp`), så länkar och omladdning fungerar.
`useOppnaInspelning()(modulId)` öppnar samma inspelare som plusset, låst till modulens första mål på `inspelning.mal` (0.99.0: utan val i fältet). Utanför skalet, eller utan ett sådant mål i gruppen, kastas ett fel.
⛔ **`"meddelande"` öppnar ingen panel (0.63.0, #263):** nyckeln anropar `skapa.nyttMeddelande`, både ur hooken och ur adressen, och
`?skapa=meddelande` tas bort ur adressen. Se Skalet nedan.

⛔ **Att navigera stänger panelen (0.38.0, #194).** Panelen hör till sidan den öppnades på. Ett klick på en länk skalet äger (flikarna,
märket, menyns rader, hubbens moduler) stänger den, också när länken pekar på sidan man redan står på, och det gör även ett byte av
`activeHref` medan panelen är öppen (en ikon i `actions`, avataren, webbläsarens navigering). `?skapa=` skrivs om utan parametern och
rullpositionen återställs inte. På telefon är panelen helskärm och täcker huvudet och bottenraden med flit; vägen ut är Tillbaka
överst till vänster (och Avbryt längst ned). **Navigera först, öppna sedan:** anropar appen `useOppnaSkapa()` och byter `activeHref`
i samma tick stänger bytet panelen.

CP 2026-09-30: ett meddelande till en person är **privat** (bara avsändaren och mottagaren ser det) och en standardfunktion i
ramverket; ett ärende till en person syns för hela gruppen med mottagaren utskriven; mottagaren aviseras med en notis i appen
(mejl är inte beslutat); och **chatt, meddelanden och Assistent-tråden är EN modell** (beslut 4, arkitektens second opinion på
#185 punkt 1). Assistenten (AI) byggs inte, men modellen rymmer den.

**Modellen.** Ett samtal har ett `slag` ur `SAMTALSSLAG`: `grupp` (gruppens chatt, alla aktiva medlemmar), `personer` (privat,
exakt två deltagare) eller `agent` (en person och en medlem av typen `agent`, platsen för #185). Fälten är `SAMTALSFALT`
(`groupId`, `slag`, `deltagare`, `skapad`, `skapadAv`). Meddelanden (`MEDDELANDEFALT`: `text`, `av`, `tid`, högst `MAX_MEDDELANDE`
tecken) och läst-status (`LASTFALT`: `lastTill`) är **undersamlingar** till samtalet, så att ingen deltagarlista kopieras till varje
meddelande. Tider är millisekunder.

- ⛔ **Nyckeln härleds, `samtalsnyckel`**: `<groupId>|grupp`, eller `<groupId>|<uid>|<uid>` med uid:na sorterade. Högst ett
  samtal per par och grupp kommer ur nyckeln och regeln, aldrig ur en fråga före skrivningen. Två deltagare och inte N, eftersom
  regelspråket saknar `join` och en nyckel regeln inte kan kontrollera är en unikhet bara klienten lovar.
- ⛔ **Olästa räknas fram, `olastaI`**: andras meddelanden efter läsmärket. Ingen räknare lagras.
- ⛔ **Inget `senast` på samtalet.** Det senaste meddelandet finns redan, och inkorgen läser meddelandena ändå för att räkna olästa.
  Ett lagrat utdrag hade varit en andra sanning som vem som helst i gruppchatten kan skriva om. `utdrag` härleder det.
- `byggSamtal`, `byggMeddelande` bygger eller kastar med skälet. `motpart(samtal, uid)` är den andra deltagaren.
- ⛔ **Redigera eget meddelande (cllp/lifehub.app#1156, A03), `kanRedigeras(m, uid, nu?)` och `REDIGERINGSFONSTER`** (15 minuter): bara avsändarens eget
  textmeddelande, utan bilaga och omröstning, inom fönstret från `tid`. Finns också på nodsidan, så att appens server prövar samma regel mot det lagrade
  meddelandet. Meddelandets regel står kvar på `update: if false`: servern skriver den nya texten och `redigerad` (millisekunder, inte i `MEDDELANDEFALT`,
  som `via`) och sparar originalet där bara servern läser det. `OpsMeddelanden` och `OpsTrad` tar `onRedigera` och ritar Redigera i meddelandets meny och
  "(redigerat)" under bubblan.
- ⛔ **Trådar (0.68.0, lifehub.app#60)**: `byggTrad({ rot, skapadAv, skapad?, namn? })` bygger en tråd vars nyckel är rotmeddelandets id, `TRADFALT` är dess fält och `kravTradnamn` prövar ett namn mot `MAX_TRADNAMN`. Namnet härleds, en regel och inget modellanrop: `rensaForNamn` tar första raden utan @-nämnanden, länkar och markdowntecken, `autonamn` tar nästa meddelande till hjälp när roten är kortare än `AUTONAMN_MINST` och kortar vid ett ordslut till `AUTONAMN_LANGD`, och `NAMNLOS_TRAD` står när ingen text finns kvar. `tradensNamn(trad, meddelanden)` ger det en person satt, annars det härledda. `autonamn`, `tradensNamn`, `rensaForNamn` och `NAMNLOS_TRAD` finns också i `/node`, så att appens agent kallar tråden samma sak som vyn.
- ⛔ **Samtal med flera (cllp/lifehub.app#1492)**: slaget `flera`, nyckeln `<grupp>|flera|<sorterade uid>` (`FLERASAMTAL`). Minst `MIN_FLERA_DELTAGARE` (3) och högst `MAX_FLERA_DELTAGARE` (6). `sorteradeFlera` sorterar som regelns `<`. `fleraSamtalsnamn` ger det satta namnet, annars de andra deltagarnas namn. Källan får `flera: true` (inget förval, samma val som `samtalsregelfragment({ flera: true })`) och då `oppnaFlera` och `sattSamtalsnamn`. `harFlera(kalla)` svarar. Namnet trimmas och får vara högst `MAX_AMNESRUBRIK` tecken. `FLERASAMTAL` och `fleraSamtalsnamn` finns också i `/node`.
- ⛔ **Samtal per ämne med agenten (0.106.0, #386 skiva 2)**: CP 2026-10-14, "en konversation med agenten inte kluddar ner en annan". Ett ämne är ett eget samtal av slaget `agent` med en fjärde del i nyckeln, `<groupId>|<a>|<b>|<ämnesid>`. Det befintliga agentsamtalet (tre delar) står kvar som det första ämnet, utan migrering. `samtalsnyckel({ ..., amne })` ger nyckeln, `kravAmne` prövar id:t mot `AMNES_FORM` (`a_` och sedan små bokstäver, siffror och understreck, högst 40 tecken), `nyttAmnesId` ger ett nytt, `amnesId(sid)` läser det ur en nyckel och `parnyckel(sid)` ger paret utan ämnet. `delaSamtalsnyckel` läser fyra delar, och (0.215.0) `<grupp>|projekt|<tagg>`. Samtalet får två frivilliga fält, `AMNESFALT`: `rubrik` (bara när agenten eller personen satt en, prövad med `kravAmnesrubrik` mot `MAX_AMNESRUBRIK`) och `arkiverad`. `amnesrubrik(samtal, meddelanden, tom)` ger den satta rubriken, annars den härledda (`autonamn`), annars `NAMNLOST_AMNE`. Ingen `amne`-kolumn: id:t står i nyckeln. Källan får `amnen: true` (inget förval, samma val som till `samtalsregelfragment({ amnen: true })`) och då `nyttAmne` (inte skrivet), `skickaIAmne` (skapar samtalet, sedan meddelandet), `oppnaAmne({ groupId, uid, agent, text })` (för TALK:s Agent), `sattRubrik` och `arkivera`. `harAmnen(kalla)` svarar. Översikten hoppar över ett arkiverat ämne INNAN dess meddelanden läses, och `oversikt({ ..., arkiverade: true })` ger bara de arkiverade. Läsregeln ändras inte. `amnesId`, `parnyckel`, `kravAmnesrubrik`, `amnesrubrik` och `MAX_AMNESRUBRIK` finns också i `/node`, så att appens agent kan sätta rubriken med Admin SDK och kallar ämnet samma sak som vyn. I `OpsMeddelanden`: agenten är EN rad i inkorgen ("Hugo, gruppens agent", "3 samtal, senast 14:32") mellan gruppen och personerna, raden leder till agentens samtal med Nytt samtal överst, ett ämne visar rubriken i huvudet och Arkivera, och en rad leder tillbaka till agenten. Props: `valtAgent` (agentens lista, när appen styr den), `nytt="agent"` med `nyttUtkast` (ett nytt ämne med texten i fältet), och `onValj(null, { agent })` och `onValj(null, { nytt: "agent", agent })`.

**Mottagaren på ett ärende**, `byggMottagare(m, medlemmar?)`: formen `{ slag, uid? }` med `slag` ur `MOTTAGARSLAG` (`grupp`,
`person`, `agent`). Appens ärenden ligger i appens samling och appen skriver deras regler; ramverket ger formen, valideringen (med
medlemmarna: personen är en aktiv `person`, agenten en aktiv `agent`) och väljaren. Ett ärende till en person syns för hela gruppen,
alltså ska appens läsregel för ärenden INTE bero på `mottagare`.

| | |
|---|---|
| `samtalsregelfragment({ samtal?, meddelanden?, last?, medlemskap? })` | **reglerna, ur modellens fältlistor.** Aktiv medlem läser gruppchatten, bara deltagarna läser ett privat samtal och dess meddelanden, en borttagen medlem läser inget. Ett samtal skapas med den härledda nyckeln, av en deltagare, och båda är aktiva medlemmar (`personer`: båda personer; `agent`: den andra är agent). Deltagarna ändras aldrig och samtalet raderas inte. Ett meddelande skrivs med `av == request.auth.uid` av en medlem av typen `person`, så **en klient skriver aldrig som agent** (agentens svar skrivs av servern med Admin SDK). Meddelanden ändras och raderas aldrig: ett meddelande är vad som sades. `tid` och `skapad` ligger inom fem minuter från serverns klocka. Läst-status är bara personens egen. Kräver `regelfragment()` (dess `opsArMedlem`), med samma `medlemskap`. Regelprov i `rules/__tests__/samtal.test.mjs`. ⛔ **Projektens chattar (0.215.0, lifehub.app#760 skiva 2), med `projekt: true`, utan förval:** ett samtal med `slag: "projekt"` och nyckeln `<grupp>\|projekt\|<tagg>` (taggen i `PROJEKTTAGGFORM`). Inga deltagare: varje aktiv medlem läser, skapar och skriver, som i gruppchatten. Samtalet ändras och raderas aldrig, och trådar finns fortfarande bara i gruppchatten. Projektets gäster läser inte här: de når chatten genom servern (`createGastService`). Regelprov i `rules/__tests__/projektchatt.test.mjs`. Utelämnat är texten densamma som förut. ⛔ **Trådar (0.68.0, lifehub.app#60), frivilliga:** `tradar` har INGET förval. Utelämnat är texten byte för byte densamma som i 0.67.0 (prov mot `rules/__fixturer__/samtalsregelfragment-0.67.0.rules`). Med `{ tradar: "<namn>" }`, som inte får vara samma som `meddelanden` eller `last`, ges `<samtal>/{sid}/<tradar>/{tid}` med meddelanden under. Bara i gruppchatten; den som får läsa gruppchatten läser; en aktiv person startar en tråd ur ett meddelande som finns (nyckeln ÄR rotmeddelandets id), som sig själv, med fälten `TRADFALT`; en uppdatering rör bara `namn` (högst `MAX_TRADNAMN`); trådens meddelanden har samtalets krav; ingen radering. Regelprov med mutationstabell i `rules/__tests__/tradar.test.mjs` |
| `createSamtalskalla({ kalla, samtal?, meddelanden?, last?, tradar?, sida? })` | **läser och skriver samtalen genom en datakälla.** `lista`, `oversikt` (varje samtal med senaste meddelandet, olästa och läsmärket, nyast först), `oppnaGrupp`, `oppnaPrivat` (samma samtal för A till B som för B till A), `meddelanden`, `prenumerera` (om källan kan), `skicka`, `lastTill`, `markeraLast`, `markeraOlast(sid, uid)` (cllp/lifehub.app#1344: flyttar det egna läsmärket tillbaka till strax före det senaste meddelandet från någon annan, så att samtalet räknas som oläst igen; `false` när ingen annan skrivit, inga nya regler). Trådar (0.68.0) finns BARA när appen skickat `tradar` (inget förval; `harTradar(kalla)` svarar, och datakontraktets frivilliga `count(samling, fråga?)` används för antalet där adaptern har den: `createFirestoreSource` när SDK:n har `getCountFromServer`): `trad`, `oppnaTrad({ sid, rot, uid })` (unikheten bärs av regeln), `tradarFor(sid, rotter)` (en läsning per rot, bara de rötter man ber om), `antalSvar(sid, tid)` (aggregatfrågan `count` där källan har den, annars en lista med `sida` som tak), `senasteSvar(sid, tid)` (0.203.0: det nyaste svaret eller `null`, en fråga med `limit: 1`; inget lagras på tråden, och märket under roten visar det), `tradmeddelanden`, `prenumereraTrad`, `skickaITrad(sid, tid, d, { onLokal }?)` (skapar tråden med det första svaret, aldrig tom; 0.203.0: läser inte en tråd källan redan sett, och `onLokal` får svaret med sitt id innan det skrivs, så att vyn kan visa det direkt), `dopOm(sid, tid, namn | null)` och `rotmeddelande`. ⛔ `lista` är TVÅ frågor, gruppchatten på `slag` och de privata med `innehaller: { deltagare: uid }`: en fråga över hela gruppen hade tagit med andras privata samtal, och regeln nekar den. (0.215.0) Med `projekt: true` en tredje, projektens chattar på `slag`, och `oppnaProjekt({ groupId, uid, tagg })` (`harProjekt(kalla)` svarar). ⛔ En projektchatt utan meddelanden står inte i `oversikt`: raden finns när någon skrivit. `OpsMeddelanden` tar `projektnamn(tagg)` för radens namn, ritar raden som ett rum för flera (ingen låsikon, etiketten Projekt) och öppnar en projektchatt ur adressen med `oppnaProjekt`. `samtalsnotiser` behandlar projektets chatt som gruppchatten: notis vid ett omnämnande ("nämnde dig i projektets chatt"), inte vid varje meddelande. `arDelatSamtal(slag)` säger om ett samtal är ett rum för flera |
| `samtalsnotiser({ samtal, uid, namnFor, href? })` | **notiser för olästa privata meddelanden, som en källa för ytan `notiser`.** Inget nytt notissystem: notisen härleds ur samtalet och läsmärket när notiserna hämtas och försvinner när meddelandet läses. Id `<samtal>|<meddelande>`, titel "X skickade ett meddelande". Registreras som `kallor.notiser` i en av appens moduler |
| `useSamtal({ kalla, groupId, uid })` | inkorgens rader och antalet olästa. Tre tillstånd (`laddar`, `fel`, `rader`), och `olasta` räknas ur raderna, så ingången och listan kan inte visa olika tal. `lasOm()` läser om. `laggIn(samtal, senaste?)` (0.63.0, #263) lägger in en rad lokalt direkt och läser sedan om: den som just öppnat eller skrivit i ett samtal ser det i listan i samma stund, inte vid nästa `focus`. Inget sparas, och omläsningen vinner |
| `OpsOmrostning`, `OpsOmrostningAnsikten`, `ORD_OPSOMROSTNING`, `OMROSTNING_ANSIKTEN` | (cllp/lifehub.app#438) **Omröstningskortet som chatten och datumomröstningen delar.** `{ id, fraga, alternativ, antalRostande, namnFor, bildFor?, onRosta?, laddad?, last?, kanLaggaTill?, onLaggTill?, laggTillYta?, visaAntalRostande?, visaBock?, bred?, felLas?, fler?, texter?, sprak? }`. Varje alternativ är `{ id, text, antal, egen?, roster?, extra?, dataForslag?, bast?, valt? }`. Med `onRosta` är raden chattens tryck: en röst, byt, ta tillbaka. Utan `onRosta` är raden visning, och `extra` bär till exempel Ja, Kanske och Nej. Högst `OMROSTNING_ANSIKTEN` (3) ansikten, sedan `+N`. Fältet "Nytt alternativ" tar hela raden (`basis-full`), knapparna står under. `laggTillYta` är en egen yta för att lägga till, till exempel datumväljare. `OpsMeddelanden` ritar chattens kort med den här komponenten. |
| `OpsMeddelanden` | (0.106.0, #386) **En Mer-knapp per meddelande på telefon.** Under 768 px står en ⋮ (`OpsAtgardsblad`) under varje bubbla i stället för Reagera, Fäst, Svara med citat och Svara i tråd: menyn har de sex reaktionerna överst, sedan vyns åtgärder (Svara i tråd, Lyft till minnet), Svara med citat, Fäst och Kopiera. Kopiera lägger texten i urklippet och säger Kopierat, eller att det inte gick. Trådens märke och nålen på ett fäst meddelande är innehåll och står kvar. På dator är raden oförändrad. `OpsAtgardsblad` har fått `overst`, något som står överst i rutan. (0.106.0, #386) **Skrivfältet på telefon.** 16 px under 768 (iOS zoomar in under det) och 14 på dator, växer med texten till 160 px och rullar sedan inuti sig, och ligger ovanför tangentbordet: det `visualViewport` täcker dras av från chattens höjd. Ingen tyst kapning: nära taket står "3700 av 4000 tecken", över det står hela texten kvar, raden säger hur mycket för lång och Skicka är avstängd. Vyn följer slutet också när tangentbordet öppnas. En riktig iPhone är inte mätt, bara Chromium med iPhonens användaragent. (0.106.0, #385) **Chatten på båda språken.** Varje förval i `Meddelandetexter` och i Chattinfo har en engelsk form, och `sprak` (eller appens `OpsSprakProvider`) väljer språket före appens egna `texter`. Chattens vyer sätter sitt språk som kontext för det de ritar, så att `OpsForslag` och röstytan talar samma språk som chatten. (0.105.0) `onForslag({ sid, mid, id })`: under ett meddelande från en medlem av typen agent som bär `forslag` ritas `OpsForslag`, och ett tryck anropar `onForslag` med samtalet, meddelandet och förslagets id. En persons meddelande med samma fält får inga knappar, och ett felformat förslag hoppas över och rapporteras. Utan `onForslag` inga knappar. `nyttUtkast`: texten som står i skrivfältet när läget "nytt" öppnas; ingenting skickas. (0.90.0) `onVisaAgent({ id, namn })` gör namn och ikon i ett agentsamtal till en knapp, och agentens avatar i en tråd till en knapp. Utan den är huvudet text och avataren ett märke. **inkorgen, som SS `ChatInboxPanel`.** Listan till vänster (35 procent, minst 220 px) och samtalet till höger på dator, listan som hela sidan och "‹ Tillbaka" på telefon. Filtret Alla / Olästa, sökning, räknare i samtalsrutans hörn, etiketten Grupp, Privat eller Agent. Props `kalla`, `uid`, `groupId`, `gruppNamn`, `medlemmar` (gruppens medlemskap), `valt`, `nytt`, `onValj`, `onOlasta`, `sprak`, `texter`. ⛔ **"Nytt meddelande" lämnar aldrig Meddelanden (0.63.0, #263):** knappen öppnar läget "nytt" i högerpanelen, med Till (`OpsMottagare lage="person"`) och raden om vem som ser samtalet överst och trådens skrivfält längst ned, och listan står kvar till vänster (på telefon ersätter läget listan, med "‹ Tillbaka"). Valet öppnar samtalet direkt med `oppnaPrivat`, ett befintligt med sin historik, och det första meddelandet skrivs i trådens fält. Tråden ritas på `valt` också när samtalet ännu inte finns bland raderna: gruppen och paret läses ur nyckeln, rubriken ur `medlemmar`. `nytt` styr läget när appen har det i adressen; `onValj(id, val?)` får `(null, { nytt: true })` när läget öppnas och `(id)` när ett samtal väljs, EN signal för båda. `onNytt` finns inte längre. ⛔ **Gruppchatten finns alltid (0.68.0):** dess rad står överst för en vald grupp också innan någon har skrivit, härledd i vyn och inte lagrad; samtalet skapas med `oppnaGrupp` när raden öppnas, och "Hela gruppen" står först under Till i läget "nytt" (`OpsMottagare` med `helaGruppen`). CP 2026-10-06: "Hur skriver jag ett meddelande till hela gruppen?" ⛔ **Trådar i gruppchatten (0.68.0, lifehub.app#60), bara när källan har trådar (`harTradar`, appen har skickat `tradar`):** under varje meddelande i gruppchatten "Svara i tråd" (44 px träffyta; på dator synlig vid hover och fokus) eller ett märke "3 svar" när tråden finns (namnet bara när en person döpt om tråden, annars upprepar det roten; 0.203.0: följt av det senaste svaret, `3 svar · Bo: "Jag tar den" · 16.07`, på en rad som kortas, när källan har `senasteSvar`); märkena läser en tråd per ny rot och räknar svar med `count`, och ett svar från någon annan når märket när fönstret får fokus; tråden (`OpsTrad`) öppnas i högerpanelen med raden tillbaka till gruppchatten, namnet med Döp om, rotmeddelandet, svaren och samma skrivfält, och listan står kvar till vänster. Props `valtTrad` och `onValjTrad(tid \| null)` när appen har tråden i adressen. Inget läsmärke och ingen notis per tråd i första skivan (0.226.0, cllp/ops-framework#592) `skrivfaltTillagg={{ samtal, text, nyckel }}` lägger `text` i skrivfältet i samtalet `samtal` när det står valt, med fokus, och skickar ingenting: personen trycker Skicka. Samma `nyckel` läggs in en gång, också när samtalet öppnas igen. Ett annat samtals id gör ingenting. `OpsSamtal` tar samma sak som `tillagg={{ text, nyckel }}`. (0.310.0, cllp/lifehub.app#946 skiva 4) `tillTillagg`: appens innehåll överst under Till i läget "nytt", före Hela gruppen och medlemmarna (`data-ops-till-tillagg`), till exempel appens rad Sök person. Ramverket varken läser eller styr det, och utan det är läget som förut. (0.252.0, cllp/lifehub.app#915) `talIFaltet={["agent"]}`: i samtalen av de slagen (`grupp`, `personer`, `agent`, `projekt`; en tråd följer sitt samtal) visar mikrofonen i skrivfältet det sagda i fältet, med ljudvågen och texten medan man pratar, Avbryt och Klar, i stället för på TALK:s yta. Klar skriver in det sagda där markören stod, och ingenting skickas: personen trycker Skicka. Det är skalets TALK-omgång med appens `igenkanning`, ingen andra röst, så det kräver ett skal med TALK och valen. Vid ett fel, efter Något annat, utan text medan man pratar (ingen igenkänning) och när fältet avmonteras mitt i omgången står TALK:s yta som förut. Ett okänt slag kastar. `OpsSamtal` och `OpsTrad` tar samma lista. |
| `OpsTrad` | (0.68.0) **en tråd i gruppchatten**, den vy `OpsMeddelanden` ritar för `valtTrad`. Props `kalla`, `uid`, `samtal`, `tid`, `gruppNamn`, `namnFor`, `medlemmar`, `onStang`, `onSvarat(m)` (0.203.0: med svaret som skrevs), `sprak`, `texter`, och `onVisaAgent` (0.90.0, agentens avatar). Namnet är `tradensNamn`. (0.203.0) Det egna svaret står direkt med "Skickas…" tills det är skrivet, och en gång när källans rad kommer (samma id, `onLokal`) |
| `OpsSamtal` | ett samtal: huvudet med raden om vem som ser det ("Bara ni två ser det här"), bubblorna och skrivfältet (Enter skickar, Skift plus Enter bryter raden). Samma vy för alla tre slagen. Flyttar läsmärket när samtalet är öppet. `onSkickat(meddelande)` (0.63.0) får det skickade meddelandet, `utkast` (0.63.0) är text som redan står i fältet, och fältet får då fokus. `onVisaAgent` (0.90.0) gör namn och ikon i ett agentsamtal till en knapp |
| `OpsMottagare` | **en väljare för ärenden och meddelanden.** `lage="arende"`: Gruppen (förval), varje aktiv person (en själv märkt "du") och Agenten när gruppen har en agent. `lage="person"`: andra aktiva personer och den aktiva agenten, och med `helaGruppen` (0.68.0) en rad överst med det namnet och värdet `{ slag: "grupp" }`, med märket `gruppMarke` om det skickas. En radiogrupp med avatarer, 44 px per rad (0.132.0, skiva 3) **`gaster`** (tjänstens `levandeGaster().gaster`): gäster med levande gruppinbjudan står sist i `lage="arende"` med märket Gäst, och valet ger `{ slag: "gast", gastId, namn }` (`byggArendemottagare`). ⛔ Appen skickar `gaster` bara till den som får dela ut ärenden i dag; utan `gaster` finns inga gästrader, och personläget (meddelanden) ritar aldrig en gäst. (cllp/lifehub.app#1739) En medlemsrad får bära `undertext` (under namnet) och `pausad` (nedtonat märke, "Pausad" utan undertext). Raden går fortfarande att välja. |
| `OpsVemValjare` | (lifehub.app#1840) **Välj vem, människa eller agent**, med ansikten (människor runda, agenter fyrkantiga med antenn). Listan över valbara är appens: `val` = `[{ id, namn, under?, bild?, agent?, utseende?, pausad?, gast?, disabled? }]`, `value` (`id`, "" för ingen; med `flera` en lista i ordning), `onChange`. `form="rad"` (förval) är en rad som öppnar bladet, `form="ark"` bara bladet (`open`, `onOpenChange`). Ett val stänger bladet; med `flera` står ordningen som siffror och bladet ligger kvar till Klar. `title`, `description`, `ingenNamn` (rad för ingen), `tomText`, `children`. Samma rader som `OpsMottagare`. |
| `OpsBildfalt` | (lifehub.app#1840) **Välj eller ladda upp en bild**, i ett `OpsField`. Tomt: "Välj ur Biblioteket" och "Ladda upp". Ifyllt: bilden, Byt och Ta bort. Listan är appens: `bilder` = `[{ id, namn, bild }]`, där `bild` är en adress eller en funktion som hämtar den. Funktionen anropas först när rutan syns, en gång per bild. Utelämnad `bilder` ger ingen väg till Biblioteket; `laddar` och `fel` är listans läge. `onLaddaUpp(fil)` laddar upp och svarar med posten, som väljs och syns direkt (inget svar: inget väljs). `value` är ett `id`, "" för ingen, eller en hel post när bilden inte står i `bilder`; `onChange(id, bild)`. Med `flera` är `value` en lista i ordning, siffran i rutan är ordningen, och `max` begränsar antalet. Ger `onChange` ett löfte är fältet spärrat tills det är klart, och ett kast visas i fältet. Tar emot `BILDTYPER` under `maxByte` (förval `MAX_BILDBYTE`, 2 MB, som gruppens bild; för Biblioteket `MAX_BIBLIOTEKFIL`), aldrig SVG. `heic` tar emot telefonens HEIC och gör den till JPEG. `kravs` tar bort Ta bort, `miniatyr={false}` när bilden redan syns bredvid. |
| `OpsMeddelandeLank` | ingången, en `OpsIconLink` med meddelandeikonen och antalet olästa, för appens `actions` |

#### Chattens nattskiva (#273 och chattanalysen, ej utgiven)

⛔ **Varje ny undersamling och varje nytt meddelandefält är en NY NYCKEL, utan förval**, till både `createSamtalskalla` och
`samtalsregelfragment`, precis som `tradar`. En app som inte skickar nyckeln får byte för byte samma regeltext som innan
(prov mot `rules/__fixturer__/samtalsregelfragment-0.67.0.rules` och `-0.303.0-tradar.rules`, trådblocket som det står sedan omdöpningen snävades i 0.303.0), och vyn ritar ingenting nytt.
`undersamlingskrock(namn, vem)` är det ENA stället som prövar att två undersamlingar inte har samma namn; källan och
regelfragmentet anropar båda den. Regelprov med mutationstabell i `rules/__tests__/chattnatt.test.mjs`.

**En inkorg som lever (0.106.0, #386 skiva 7, med nyckeln `levandeInkorg: true`).** Utan nyckeln läses inkorgen om när fönstret får fokus, som förut. Med den lyssnar `useSamtal` (och därmed `OpsMeddelanden`) på de TVÅ senaste meddelandena i varje samtal som står i inkorgen (`bevakaInkorg`, `limit: 2`), och ett nytt meddelande räknas in i just den raden ur det lyssnaren har (`inkorgsradMed`): räknaren, Olästa och raden "senaste" uppdateras utan fokus. Läsmärket läses för varje meddelande, också ett eget skrivet i ett annat fönster (1 dokument): en annan enhet kan ha läst samtalet. Raden läses om (`inkorgsrad`) när lyssnaren slagit ihop meddelanden eller olästa är ett golv. I det öppna samtalet får ett meddelande från någon annan bara ett nytt "senaste", och räknaren får sitt sanna värde när läsmärket är skrivet (`onLast`). Mätt i emulatorn (`rules/__tests__/inkorg-levande.test.mjs`, tre samtal med 60 meddelanden): lyssnarnas första bild är två dokument per samtal, ett nytt meddelande ett dokument plus läsmärket, mot hela översikten vid varje fokus: 156 dokument i 8 frågor. Ingen ny samling och ingen ny regel. ⛔ Ett nytt samtal som någon annan startar syns fortfarande först vid fokus: det har ingen rad att lyssna på. `harLevandeInkorg(kalla)` svarar.

**Bilaga på ett meddelande (0.80.0, #300, med nycklarna `bilagor: true` och `bilagaSamling`).** Meddelandet bär märket `{ namn, typ }`. Filen, i kommentarernas form (`dataUrl`, `namn`, `typ`, `tecken`, och `bredd` och `hojd` för en bild) plus meddelandets `tid`, ligger i `<samtal>/{sid}/<bilagaSamling>/{nyckel}`. Nyckeln är meddelandets id, och för ett svar i en tråd `<tråd>~<id>` (`bilagenyckel`), så att regeln hittar meddelandet. Filen läses med `lasBilaga(sid, mid, { trad })` när meddelandet visas, och med `lasBilagor(sid)` när Chattinfo öppnas: de nyaste först, och `fler` när taket nås. Båda cachar per nyckel, eftersom en fil aldrig ändras. Översikten läser inte filen. ⛔ Regeln binder filen till sitt meddelande (`opsBundenBilaga`): med `existsAfter` och `getAfter` ska meddelandet finnas efter batchen, vara skrivet av den inloggade och bära samma namn, typ och tid. Källan behöver `batch`. ⛔ Åt andra hållet: ett meddelande som bär märket ska ha sin fil efter batchen (`getAfter` på `opsBilagansFil`, läst en gång med `let`, #312), med samma namn och typ som märket (`opsMarketHarFil`, samma jämförelse som `opsBundenBilaga` gör åt andra hållet), så ett märke utan fil nekas och bubblan kan inte bli "Bilagan går inte att visa" för alltid. En fil utan meddelande, som bara kan finnas om en server eller en äldre regelversion lämnat den, kan därför inte tas över under ett annat namn eller en annan typ. Med samma namn och typ släpps ett nytt meddelande med filens id in, och det är godtagbart: filen ligger redan i samtalet och läses med samtalets regel, så den som skriver meddelandet kan redan läsa den, och märket visar den under det namn och den typ den redan har. Inget blir synligt som inte redan var det. ⛔ Men `av` på det nya meddelandet blir den som tog över, så en annan persons fil kan visas som ens egen. En föräldralös fil uppstår bara om en server raderat meddelandet, och id:n har en slumpdel, så risken är teoretisk (#312). Meddelandets id får inte innehålla `~`, i samtalet eller i en tråd, eftersom `~` skiljer tråden från meddelandet i filens nyckel och filen då aldrig hade gått att skriva. Källans id har formen `m_<tid>_<följd>_<slump>` och ett id från `create` har inget `~`. ⛔ En tråds rotmeddelande vars id fick `~` innan `bilagor` slogs på gör att svaren i den tråden aldrig kan få en fil, eftersom filens nyckel `<tråd>~<id>` då har tre delar och regeln nekar den. Generatorn kastar om `BILAGA_TRADSKILJE` inte är ett enda tecken som är säkert i en teckenklass, i `split` och inom `'...'` (`tradskiljeTeckenklass`). En fil som läggs till senare på ett eget meddelande som redan bär märket prövas bara av filens regel och släpps in. ⛔ Cachen bor i källan och har ett tak på `sida * 2` filer (`sida` är källans, förval 50). Skapa därför `createSamtalskalla` på nytt per inloggad användare och grupp, som bolag-ops gör, till exempel i en `useMemo` med `uid` och `groupId` som beroenden. En källa som lever kvar i fliken när någon annan loggar in bär den förras lästa filer, och en fil som redan ligger i cachen läses inte om mot reglerna. ⛔ Bakåtbrytande mot 0.77.0: inline-`dataUrl` på meddelandet nekas, så reglerna deployas före klienten. Gamla meddelanden med filen inline ritas som förut och räknas i Chattinfo. `byggMeddelande` prövar filen med `kommentarbilagaFel`. Regeln prövar märket med `opsMeddelandebilagemarke` och filen med `opsMeddelandebilagaGiltig` (samma uttryck som `opsKommentarbilagaGiltig`). Uppdatering och radering av filen nekas. Typerna och taket är `KOMMENTARBILAGA_TYPER` och `MAX_KOMMENTARBILAGA`. Med en bilaga får texten vara tom. `harBilagor(kalla)` svarar. Utan nycklarna är regeltexten byte för byte densamma som förut, och `skicka` kastar om en bilaga skickas med. `bilagor: true` utan `bilagaSamling` kastar: ramverket väljer inte samlingsnamnet. Firebase Storage används inte, och appen behöver inga Storage-regler. `OpsSamtal` och `OpsTrad` tar `onBifoga`. Med den, eller med `bilagor` på källan, ritas pluset. Med `bilagor` läser ramverket filen själv och `onBifoga` anropas inte. Utan `bilagor` lämnas filerna till `onBifoga`, och utan båda ritas inget plus. En bild visas som miniatyr, en fil som nedladdningslänk, samma vy som kommentarerna (`BilagaVisning`). Vyn ritar bara när `kommentarbilagaFel` är `null`. (0.213.0, cllp/lifehub.app#751) Ett meddelande bär en bilaga: ett andra val i skrivfältet står som beskedet `enBilagaRedan` och ersätter inte den första, och den valda filen prövas med `kommentarbilagaFel` redan vid valet. En fil som inte gick att läsa, eller som inte syns än, läses om två gånger (`BILAGA_OMFORSOK_MS`), och står felet kvar säger bubblan "Bilagan kunde inte hämtas." med Försök igen och rapporterar felet; bara en ogiltig fil säger "Bilagan går inte att visa.".

**Chattinfo (0.80.0, #301), `OpsChattinfo`.** Knappen sitter i huvudet på `OpsSamtal` och `OpsTrad`, tillsammans med Sök i samtalet, och med Mejl och Tysta notiser när appen skickat in dem. På telefon i ett skal (detaljläget) bär skalets smala rad i stället Sök och ⋮ Mer i varje samtal och i tråden, och menyn har det som huvudet har på dator (cllp/lifehub.app#1742); finns varken mejl, tystning eller något annat än information står Chattinfo direkt i raden. Mejl ritas bara när appen skickar en adress (`mejl`). Ramverket känner inga adresser. Tysta notiser kräver nyckeln `tyst` på källan och i `samtalsregelfragment`, en rad per person och samtal. `harTyst(kalla)` svarar. `samtalsnotiser` hoppar över ett tystat samtal. Varje knapp har `aria-label`, en synlig tooltip och minst 44 px. Panelen har flikarna Medlemmar, Bilder, Dokument och Länkar, som ikon och antal (`OpsTabs` med `icon` och `badge`), med antal även när det är noll. Medlemmar är gruppens medlemmar i gruppchatten och de två deltagarna i ett privat samtal (`samtalsdeltagare`). Filerna läses en gång när panelen öppnas, och sedan bara filen bakom ett nytt meddelande med märke. Bilagor i 0.77.0-form härleds ur de laddade meddelandena. Bilder är bildtyper. Dokument är de andra tillåtna typerna. Länkarna härleds ur de laddade meddelandenas text (`lankarI`), de lagras inte igen. ⛔ I en tråds Chattinfo har flikarna olika omfång: Bilder och Dokument läses med `lasBilagor(sid)` ur hela samtalets filer, alltså också gruppchattens och andra trådars, medan Länkar bara kommer ur trådens laddade meddelanden. Filerna ligger i en samling per samtal och nyckeln börjar med trådens id, men listan sorteras på `tid` och en filtrering i klienten hade gett ett antal och ett `fler` som inte stämmer med varandra. Omfånget är därför samtalets tills läsningen kan fråga efter en tråd. På smal skärm ligger panelen över chatten. Video ingår inte.

**Markdown i bubblan (#273).** Varje meddelande ritas med `OpsMarkdown text chatt`: chattens delmängd av `splitMarkdown(text, { chatt: true })`,
alltså fetstil (`**`), kursiv (`*` eller `_` vid ordgräns), punkt- och numrerade listor, radbrytningar som radbrytningar och klickbara
länkar, bara http och https, i ny flik med `rel="noopener noreferrer"`. Ingen HTML, inga bilder; rubriker, tabeller, citat och kodblock
står kvar som text. Färgen ärvs från bubblan.

**Agentens status (#273), med nyckeln `status`.** `<samtal>/{sid}/<status>/agent` och samma under en tråd, `{ lage, sedan }` med
`lage` ur `AGENTLAGEN` (`tanker`, `skriver`) och fälten `AGENTSTATUSFALT`. **Bara servern skriver** (`allow write: if false`); den som får
läsa samtalet (eller tråden) läser. Appens agent bygger dokumentet med `byggAgentstatus({ lage, sedan?, utkast? })` (också i
`ops-framework/node`, med `AGENTSTATUS_ID`, `AGENTSTATUS_MAX_ALDER` och `AGENTUTKAST_MAX`), skriver det med Admin SDK innan den börjar och tar
bort det när svaret är skrivet eller felet visat. Vyn visar "Agenten tänker" eller "Agenten skriver" där svaret kommer, och
`agentstatus(dok, nu)` avgör: en status äldre än `AGENTSTATUS_MAX_ALDER` (två minuter) visas inte, och då står en felrad i stället.
En status som inte går att läsa är också en felrad. Källan: `lasStatus(sid, { tid? })` och `prenumereraStatus(sid, lyssnare, { tid? })`,
bara när `harStatus(kalla)`. **Utkastet (0.244.0, cllp/lifehub.app#896):** i läget `skriver` får dokumentet bära `utkast`, det agenten hittills skrivit, högst `AGENTUTKAST_MAX` (4 000) tecken. `agentutkast(dok)` läser det, eller `""`. Det bor i statusen och inte i meddelandet, så att ingen notis eller trigger ser en halv text, och TALK läser det mening för mening (`samtalssvar` med `onUtkast`). **Statustexten (cllp/lifehub.app#1461):** i båda lägena får dokumentet bära `text`, en rad om vad agenten gör, högst `AGENTSTATUSTEXT_MAX` (200) tecken, som `byggAgentstatus` trimmar och prövar. Vyn ritar den på statusraden i stället för "Agenten tänker" eller "Agenten skriver". Den hör inte ihop med `utkast`, som är början på svaret och läses upp av TALK. En extern agent skriver den genom appens API. **Ett dokument per agent (cllp/lifehub.app#1461):** appens egen agent skriver `agent`, en extern agent ett dokument med sin uid som id, så att flera agenter i samma chatt inte skriver över varandra. Vyn ritar en rad per agent med dess namn ("Claude: Läser Dev"), tvåminuterstaket gäller per rad, och "Agenten vaknar" släcks bara av den väcktas egen status eller svar. Appens inbyggda agent (`agentId(groupId)`) har dokumentet `agent`, varje annan agent dokumentet med sin uid, vilket prefix den än har.

**Väckningens utfall (cllp/lifehub.app#1543):** skickar appen `vackutfall` till `createSamtalskalla` och `samtalsregelfragment` läser vyn `<samtal>/{sid}/<vackutfall>/{agentens uid}` (och under en tråd), `{ utfall: "vackt" | "ej", orsak?, mid, tid }`, skrivet av appens server. `harVackutfall(kalla)` säger om källan har det. "Agenten vaknar" visas då för en inbjuden agent först när servern skrivit `vackt` för det skickade meddelandet (`mid`), och `ej` ger ett kort skäl ur `VACKUTFALL_ORSAKER` (pausad, andra, tak, upptagen, ingen-vackning, far-inte-skriva, fel). Gruppens egen agent skriver inget utfall och visas som förut. Utan namnet är allt som förut, och regeltexten oförändrad.

**"Visa äldre" och "50+".** Datakontraktet har villkoret `fore: { falt, varde }` (strikt mindre än), som `foreVillkor` prövar för
alla adaptrar: minnet och JSON filtrerar (bara mot samma typ), `createFirestoreSource` ger `where(falt, "<", varde)`, Postgres en
parameter, och `createHttpSource` **kastar**, eftersom ett villkor som tyst faller bort hade gett den senaste sidan igen. En apps egen
adapter som inte kan uttrycka villkoret ska också kasta. Källan har `aldreMeddelanden(sid, { tid, kanda, trad? })`: nästa sida bakåt
från det äldsta lästa, med "till och med" dess tid och de redan lästa bortsorterade, så att två meddelanden samma millisekund inte
faller mellan sidorna; `fler` säger om det kan finnas mer. Vyn har "Visa äldre" överst i loggen (också i en tråd), behåller det som
setts när nya meddelanden kommer, står kvar på det man läste när en sida läggs in ovanför, och skriver ut "Inga äldre meddelanden"
och felet. `oversikt` ger `olastaFler` per rad (sidan var full och dess äldsta oläst), `useSamtal` ger `olastaFler` för summan,
`onOlasta(antal, { fler })` har ett andra argument, och märket visar "50+": `OpsCountBadge fler`, `OpsIconLink badgeFler` och
`OpsMeddelandeLank olastaFler`. Skärmläsaren hör "50 eller fler".

**Reaktioner, med nyckeln `reaktioner`.** `<samtal>/{sid}/<reaktioner>/{mid|uid|kod}` och samma under en tråd, `{ mid, av, kod, tid }`
(`REAKTIONSFALT`) med `kod` ur `REAKTIONSKODER` (`tumme`, `hjarta`, `skratt`, `eld`, `klapp`, `bock`); vyn ritar emoji, datan bär koden.
Nyckeln (`reaktionsnyckel`, `byggReaktion`) bär unikheten: en reaktion per person, meddelande och kod, utan transaktion. Regeln: den som
får läsa samtalet läser; en aktiv person skapar som sig själv, med nyckeln exakt ur fälten och meddelandet i samma samtal (i en tråd:
samma tråd); **bara sin egen raderas, ingen uppdateras**; meddelandet förblir oföränderligt. `summeraReaktioner(rader, uid)` räknar fram
antalet per meddelande, inget lagras. Källan: `lasReaktioner`, `prenumereraReaktioner` (EN lyssnare per samtal eller tråd, de senaste
`REAKTIONSTAK`; når den taket sägs "Äldre reaktioner visas inte."), `reagera` och `taBortReaktion`, alla med `{ trad? }`, bara när
`harReaktioner(kalla)`. Vyn: chips under bubblan med antal (`aria-pressed` för den egna) och "Reagera" med en väljare för de sex;
44 px träffyta, pilarna flyttar, Escape stänger med fokus kvar. Rotmeddelandets reaktioner står i gruppchatten, trådens svar har sina i
tråden.

**Omröstningar, med nycklarna `omrostningsval` och `omrostningsroster` (cllp/lifehub.app#438 skiva 1, bara tillsammans).** En omröstning
är ett meddelande med `omrostning: true` (`OMROSTNINGFALT`), och **texten är frågan**: en rad om högst `MAX_FRAGA` (200) tecken utan dolda
tecken och utan bilaga, så att inkorgen, notisen, gästens chatt och en app utan omröstningar ser frågan som vanlig text. Alternativen ligger
i `<samtal>/{sid}/<omrostningsval>/{mid|stycke}` med `{ mid, text, av, tid }` (`OMROSTNINGSVALFALT`, text högst `MAX_ALTERNATIVTEXT` (120),
stycket av formen `OMROSTNINGSVAL_REGEL`), och rösterna i `<samtal>/{sid}/<omrostningsroster>/{mid|uid}` med `{ mid, av, val, tid }`
(`OMROSTNINGSROSTFALT`), där `val` är alternativets id. Byggarna: `byggOmrostningsmeddelande({ fraga, alternativ, av })` (2 till
`MAX_ALTERNATIV_VID_START` (10), golvet `MIN_ALTERNATIV_VID_START`, inga två lika), `byggOmrostningsval({ mid, text, av, befintliga? })`
(med `befintliga` prövas taket `MAX_ALTERNATIV` (20) och dubbletten), `byggOmrostningsrost` och `omrostningsrostnyckel`. Också i
`ops-framework/node`. `summeraOmrostning(val, roster, uid)` räknar fram alternativen i den ordning de lades till med `{ id, text, antal,
egen, roster }`, `antalRostande` och `egetVal`; röster på okända alternativ och trasiga rader räknas inte, inget lagras. Regeln: den som
får läsa samtalet läser; en aktiv person lägger till ett alternativ som sig själv på ett meddelande som är en omröstning (efter batchen, så
att skaparens alternativ skrivs med frågan); en röst pekar på ett alternativ i samma omröstning, bara sin egen byts (`val` och `tid`) och
tas bort; alternativ ändras och raderas aldrig. ⛔ Regeln kan inte räkna: taket och golvet prövas av byggaren och vyn. Källan:
`skickaOmrostning` (frågan och alternativen i en `batch`), `laggTillAlternativ`, `rosta`, `andraRost`, `taBortRost`, `lasOmrostningsval(sid, mid)`,
`lasOmrostningsroster(sid, mid)`, `prenumereraOmrostningsval(sid, mid, lyssnare)` och `prenumereraOmrostningsroster(sid, mid, lyssnare)`
(0.223.0, cllp/lifehub.app#742: EN omröstning, likhet på `mid` och ett tak per omröstning, `OMROSTNINGSVALTAK` (= `MAX_ALTERNATIV`) och
`OMROSTNINGSROSTTAK` (500); ingen sortering, så inget sammansatt index; `fler` betyder att fler finns än taket), bara när `harOmrostningar(kalla)`. Bara i samtalet, inte i en tråd. Vyn: raden "Omröstning" i pluset öppnar ett
formulär; kortet i flödet har frågan i fetstil, en knapp per alternativ med stapel, antal och upp till tre ansikten och "+N"
(`aria-pressed` och namnet "Fredag, 3 röster, du har röstat"), "Lägg till alternativ" och "N har röstat". Varje kort läser sin egen
omröstning, och ett läsfel eller ett nått tak står i kortet (`omrostningarFel`, `omrostningarFler`); "Lägg till alternativ" erbjuds bara när listan är läst och hel. Samma rad igen tar tillbaka
rösten, en annan rad byter den.

**Omnämnanden, @alla och @agent, med nyckeln `omnamnanden: true`.** Meddelandet får fältet `namner` (`NAMNERFALT`): uid:n, eller
`["alla"]` (`NAMNER_ALLA`) ensamt, högst `MAX_NAMNER` (20) med högst `MAX_UIDLANGD` (128) tecken per uid, prövat av `kravNamner` i `byggMeddelande`. Regeln prövar formen (en lista med
1 till 20 strängar, högst 20 gånger 128 tecken med kommatecken, inga dubbletter, "alla" ensamt), i samtalet och i trådar, och i alla
samtalens slag: ett omnämnande i ett privat samtal når ingen fler än samtalet redan har, men appens agent ska läsa `agentenNamnd`
bara för samtal den själv svarar i; den kan inte loopa och prövar alltså inte medlemskapet. **Den som
läser omnämnandet auktoriserar:** `namnda(meddelande, medlemmar)` ger bara aktiva medlemmar, och "alla" expanderas VID LÄSNING till
gruppens aktiva personer utom avsändaren (inte agenten). `arNamnd(meddelande, uid, medlemmar)` och `agentenNamnd(meddelande, agentUid,
medlemmar)` (också i `ops-framework/node`, med `namnda`, `arNamnd`, `NAMNER_ALLA` och `MAX_NAMNER`) är det appens agent läser
i stället för en regex på `@agent` i texten. `samtalsnotiser({ ..., medlemmar, namndTitel? })` ger den härledda notisen "Anna nämnde
dig i gruppchatten" för olästa omnämnanden; utan `medlemmar` ingen sådan notis. Vyn: "@" i gruppchattens och trådens skrivfält öppnar
en lista ur medlemmarna och agenten plus "alla" (pilarna, Enter eller Tab, Escape); bara de uid vars `@Namn` står kvar i texten
skickas. `skicka` och `skickaITrad` tar `namner`, och kastar på det när källan saknar `omnamnanden` (`harOmnamnanden`).

**En pausad agent (cllp/lifehub.app#1739).** En medlemsrad (och en post i `flerOmnamnbara`) får bära `pausad: true` och `undertext`. I @-listan står
den sist, nedtonad, med undertexten (utan den "pausad") och går inte att välja, varken med tryck eller tangentbord. På medlemsraden får `pausBesked`
bära hela meningen som visas när någon ändå nämnt agenten och serverns väckningsutfall säger `pausad`; utan den står `texter.agentEjPausad`.

**Svar med citat, med nyckeln `citat: true`, och sök i samtalet.** Ett meddelande i ett privat samtal eller agentsamtal får
`svarPa` (`SVARPAFALT`), id:t på ett meddelande i samma samtal; ingen kopia av texten. Regeln kräver att samtalet inte är gruppchatten
(där är tråden svaret) och att meddelandet finns i samma samtal. Citatet härleds vid ritning ur det besvarade meddelandet, ur det
laddade eller lästa en gång med källans `meddelande(sid, mid)`, och "Meddelandet går inte att läsa." står där det inte finns. "Svara
med citat" står vid varje meddelande när `harCitat(kalla)`, raden "Svarar på" står ovanför skrivfältet, och Escape eller krysset
avbryter. **Sök i samtalet** (knappen i huvudet, i alla samtal): träffarna bland de laddade meddelandena markeras, "1 av 3" med
föregående och nästa (Enter bakåt, Skift plus Enter framåt), "Ingen träff bland de laddade meddelandena." vid noll, och när äldre
finns säger raden hur långt sökningen når. Fulltext över historiken kräver en server och är inte byggd.

**Fästa meddelanden, med nyckeln `fasta`.** `<samtal>/{sid}/<fasta>/{mid}` med `FASTFALT` (`av`, `tid`), byggd med `byggFastning`:
nyckeln är meddelandets id, så ett meddelande fästs högst en gång, och meddelandet förblir oföränderligt. Regeln: läsa som samtalet;
fästa en aktiv person som sig själv, ett meddelande i samma samtal; lossa vem som helst av samtalets aktiva personer (en fästning är
samtalets, bedömning ur analysen); aldrig uppdatera. Källan: `lasFasta`, `prenumereraFasta` (de senaste `FASTA_TAK`), `fast` och
`lossa`, bara när `harFasta(kalla)`. Vyn: Fäst eller Lossa vid varje meddelande (`aria-pressed`), och raden "2 fästa" under
samtalets huvud som fälls ut till de fästa, härledda ur meddelandena (lästa en gång när de inte är laddade), med Lossa. Fel och tak
står utskrivna.

**Länk till post som kort.** `OpsMeddelanden`, `OpsSamtal` och `OpsTrad` tar `postkort={{ slaUpp, onOppna? }}`. `slaUpp(url)` är
appens uppslag: en http- eller https-adress i texten ger `{ titel, undertitel?, ikon? }`, eller `null` när den inte är en av appens
poster. Ramverket känner inga posttyper och lagrar ingen titel i meddelandet (de blir inaktuella); uppslaget görs när kortet ritas, en
gång per adress, för högst två länkar per meddelande. `onOppna(url, e)` är appens navigering. Ett uppslag som föll ger raden "Länken
kunde inte slås upp.".

**Skrivfältet (CP:s förebild 2026-10-06).** Ett rundat fält med platstexten efter samtalet ("Skriv till gruppen", "Fråga agenten",
"Svara i tråden"), en grå stoppknapp bara när agenten arbetar, och Skicka. Varje knapp har 44 px träffyta. ⛔ **Ingen mikrofon i
skrivfältet (0.230.0, cllp/ops-framework#602).** CP 2026-11-15, Sentry JAVASCRIPT-REACT-2Y: chattens mikrofon föll med "Den här
webbläsaren kan inte spela in ljud." (i appens webbvy saknas `MediaRecorder`) medan TALK-knappen på samma enhet fungerade. TALK är den
enda röstknappen: står markören i skrivfältet när man trycker på TALK skrivs det sagda in i fältet där markören står, och ingenting
skickas av sig självt. Borttaget: propsen `onTranscribe`, `inspelare` och `igenkanning` på `OpsMeddelanden`, `OpsSamtal` och `OpsTrad`
(och `igenkanning` på `OpsGastChatt` och `OpsGastArenden`: en gästsida har ingen TALK), texterna `prataIn`, `talKlar`, `talSkickar`,
`talSkickaFel`, `talTextFel`, `skriverUt`, `transkriptionFel`, `talIngenUtskrift`, `talIngetHordes`, `annatSkickas` och `ingenText`, och
`onSkicka({ text })`. Röstinspelning i Biblioteket (att spara själva ljudet) berörs inte. Stopp i fältet stoppar agenten
bara om appen gett `onStoppaAgent(sid, tid?)`. ⛔ **Plus och menyn "Bifoga bild", "Ta foto" (med `capture`) och "Välj fil" är byggda men inte inkopplade:**
bilagemodellen är bilagemodulens (ops-framework PR 277), och tills den finns ritas inget plus.

**Skalet (0.63.0, #263):** `skapa.nyttMeddelande` är en funktion `() => void`. Med den står "Nytt meddelande" i plusset (efter Nytt
ärende, före Ny grupp), och raden anropar den: appen leder till Meddelanden i läget "nytt" (normalt `navigera("/meddelanden?nytt=1")`,
och vyn ger `OpsMeddelanden nytt`). Ingen panel öppnas, så det finns EN väg att starta ett samtal. Etiketten är `nyttMeddelandeEtikett`.
⛔ `skapa.meddelande` och `OpsNyttMeddelande` (0.34.0 till 0.62.0) är borttagna, och skalet **kastar** om `skapa.meddelande` skickas,
med vägen till `skapa.nyttMeddelande` i felet: en rad som tyst försvann hade varit samma fel som CP såg, en väg som inte gör något.
Skälet: CP 2026-10-06, "steget med att öppna en liten chattfönster till är lite konstigt", och "Chatten dök upp långt senare...".
`skickaEtikett` är borttagen med panelen. **Ompinning till 0.63.0:** fil för fil, med radnummer för lifehub.app och bolag-ops, i
CHANGELOG under 0.63.0. Avsnittet förutsätter 0.62.0. Från en äldre version (lifehub.app står på 0.60.0, bolag-ops på 0.50.0) går
ompinningen också igenom CHANGELOG för 0.61.0 och 0.62.0, och för bolag-ops även versionerna däremellan. Kort sagt:
- Ta bort importen av `OpsNyttMeddelande`, annars blir det byggfel.
- Byt `skapa.meddelande` mot `skapa.nyttMeddelande`.
- Ta bort `onNytt` ur vyn, eftersom den ignoreras.
- Låt vyns `onValj(id, val)` skriva `?nytt=1` när `val.nytt` är satt och ta bort parametern annars.

**Datakontraktet** fick `innehaller` (0.34.0): `{ innehaller: { deltagare: uid } }` är Firestores `array-contains`, ett fält per
fråga. Minnesadaptern och Postgres (`= ANY`) stöder det; http-adaptern KASTAR hellre än att skicka frågan utan villkoret, eftersom
en fråga som tappat villkoret ger fler rader än den bad om.

**Avgränsat i 0.34.0:** ingen AI, inga mejl, inga bilagor, ingen realtidsnärvaro ("skriver nu"), inga reaktioner, trådar,
fästa meddelanden eller redigering. Samtal med fler än två personer finns inte (modellen tål dem, regeln gör det inte än).

### Kalendrar (0.36.0, #179 F0)

CP 2026-09-29, epiken cllp/ops-framework#179: flera namngivna **gruppkalendrar** per grupp och egna privata **mina kalendrar**. Ramverket äger datamodellen och reglerna, appen skickar in samlingsnamnen (CLAUDE.md, "Vad som inte är regler här").

| Namn | Vad |
|---|---|
| `byggGruppkalender`, `validateGruppkalendrar`, `KALENDERFALT` | En gruppkalender är en katalogpost på typernas motor (`byggKategori`, `faser: false`): namn, `farg`, ikon, ordning, arkiverad, `groupId`, plus `forvald` och `iFlodet`. `KALENDERFALT` är härledd ur `KATEGORIFALT` (utan `fas`), och regelfragmentet läser den. ⛔ Högst en förvald, aldrig en arkiverad förvald, och bara en grupp per lista. ⛔ **0.129.0: `githubEtikett` är borttaget** (cllp/lifehub.app#303 och #307): kalendern väljs på ärendet och inte via en etikett på kalendern. `validateGruppkalendrar` (läsvägen) släpper fältet ur en gammal rad så att kalenderlistan inte kastar, `byggGruppkalender` (skrivvägen) vägrar det med en mening, och `kalenderregelfragment` släpper bara igenom en rad som REDAN bär fältet och skriver det oförändrat. Se `AVVECKLADE_KALENDERFALT` och CHANGELOG 0.129.0 |
| `forvaldKalender` | Den markerade förvalda, annars den första valbara, annars `null`. Härledd och inte lagrad när ingen valt |
| `gruppkalendernyckel` | Dokumentnyckeln `groupId|id`, ur samma funktion som katalogens (`katalognyckel`) |
| `byggMinKalender`, `validateMinaKalendrar`, `MINKALENDERFALT`, `MAX_KALENDERNAMN` | En av mina kalendrar: `id`, `namn` (sträng, högst 80), `farg`, `ikon`, `ordning`, `forvald`, `iFlodet`, `arkiverad`. Ingen grupp: den ligger under användaren ⛔ **(0.153.0, #463) Läsvägen läker:** `lasMinKalender`, `lasMinaKalendrar` och `lasKalenderpost` släpper det reglerna inte längre tar emot (en `ikon` som reglerna nekar eller som saknas blir `kalender`, okända fält släpps, `ordning` som inte är ett heltal blir 0, sanningsvärden som inte är det blir `false`; hos en post blir `beskrivning` och `plats` som inte är text tomma och `blockerar` blir `false`), så att ett dokument som redan står i databasen går att skriva om. ⛔ **Läkningen förstör inte giltig data** (granskningen av PR 464): `ordning` som numerisk text ("3") läses som talet, och en ikon som klarar reglerna (`ID_FORM`, högst 40 tecken) men saknas i `KALENDERIKONER` behålls och ritas med reservikonen, så att en äldre klient inte skriver över en nyare klients ikon. `byggMinKalender` prövar därför ikonen mot reglernas form och inte mot listan; listan är det väljaren erbjuder. `createKalenderkalla().mina` och `.poster` läser så; skrivvägen (`byggMinKalender`, `validateMinaKalendrar`, `byggKalenderpost`) kastar på det reglerna nekar. **`app:` byt `validateMinaKalendrar(rader)` mot `lasMinaKalendrar(rader)` och `byggKalenderpost(rad)` mot `lasKalenderpost(rad)` där appen läser rader ur databasen** (lifehub.app: `byggKalenderlasning`). `MAX_KALENDERID` (80) och `MAX_KALENDERIKON` (40) är reglernas tak. `kalenderformFel(slag, id, data)` säger vad i ett lagrat dokument som reglerna nekar, `kalenderformMatning` räknar det över en lista, och `kalenderformSlutkod(svar)` är skriptets slutkod: 1 när en samling lästes som tom eller något dokument bär en avvikelse som BLIR NY med 0.153.0, `id` inräknat, och 0 annars; `stor` ensam ger 0 (se `scripts/mat-kalenderdokument.mjs`). ⛔ **(0.155.0, #467) Nytt nekat skiljs från redan nekat:** mätt i produktion 2026-10-29 stoppade 35 av 98 poster med ett okänt fält (`id`) en deploy, fast reglerna i produktion redan nekade samma fältlista. `kalenderformMatning` delar därför svaret i `nyaNekade` / `perKodNy` / `exempelNya` (slutkod 1) och `redanNekade` / `perKodRedan` / `exempelRedan` (koderna i `KALENDERFORM_REDAN_NEKAT` i `src/lib/kalendrar.js`: okänt fält, `namn`, `farg`, `kalenderId`, `titel`, `heldag`, `start`, `slut`, `tidsordning`; slutkod 0), och `okandaFalt` ger fältnamnen och antalet dokument per namn, aldrig värden. Ett dokument med både en ny och en gammal kod räknas som nytt |
| `byggKalenderpost`, `KALENDERPOSTFALT`, `MAX_POSTTITEL`, `MAX_POSTBESKRIVNING`, `MAX_POSTPLATS` | En post i mina kalendrar: `kalenderId`, `titel`, `beskrivning`, `plats`, `start`, `slut`, `heldag`, `blockerar`. Heldag: `YYYY-MM-DD` och `slut` är sista dagen; annars `YYYY-MM-DDTHH:MM`, väggklocka i tidszonen. ⛔ `slut` aldrig före `start`, och `beskrivning` och `plats` är tomma strängar när de saknas, aldrig utelämnade |
| `postTillRad`, `postTillHandelse`, `postHandelseId`, `postIdUrHandelseId`, `KALENDERPOST_HANDELSEPREFIX` (`post~`) | En post som en rad i `OpsCalendar` (`date`, `endDate`, `allDay`, `not` med tid och plats, `kalender` med namn och färg, och sedan 0.120.0 `handelseId` med prefixet `post~`, så att raden går att öppna) och som `HandelseVy` för `OpsHandelsePanel`. Appens `handelsepanel.rita` tolkar id:t med `postIdUrHandelseId` |
| `flyttmal`, `postensTidsfalt` | (0.123.0, cllp/lifehub.app#371) Vart en post eller en händelse får flyttas. `flyttmal({ fran, mina, grupper, farRedigera?, sprak? })` ger valen i "Flytta till kalender": en post kan flyttas till mina andra kalendrar (`atgard: "byt"`) och till gruppernas kalendrar (`atgard: "konvertera"`, posten blir en gruppens händelse); en händelse bara till sin grupps andra kalendrar (`byt`) och bara när `farRedigera` är exakt `true`. **En gruppkalender till en egen kalender, och en händelse till en annan grupp, erbjuds aldrig.** Arkiverade och kalendern den ligger i erbjuds inte. `postensTidsfalt(post)` är postens tid som en händelses fält (`datum`, `slutDatum`, `tid`, `slutTid`, `heldag`), den enda omvandlingen |
| `KALENDERFARGER`, `arGiltigKalenderfarg`, `KALENDERIKONER` | ⛔ **(0.238.0, cllp/lifehub.app#882) Färgen är en KULÖR**, `kulor:<grader>` (`GRUPPKULOR_FORM`, samma form som grupperna), vald i `OpsFargval slag="kulor"` och ritad med märkets ljushet och mättnad (`.ops-kulor-*` i tokens.css, mätt av `check-gruppfarg`). `KALENDERFARGER` är de sex äldre tonerna: en kalender som har en av dem läses, ritas med tonens kulör och sparas vidare med den, ingenting skrivs om i databasen. `arGiltigKalenderfarg(farg)` säger om en färg får sparas (en ton som tal eller `kulor:0` till `kulor:359`), och reglerna (`opsMinKalenderGiltig`) läser samma två. En kalender står alltid med sitt namn. ⛔ **(0.265.0, CP 2026-11-26) Ikonerna är Mitt kontos katalog:** `KALENDERIKONER` är de åtta äldre id:na (`KALENDERIKONER_ARV`, `kalender` först och förvald) och sedan gruppikonernas katalog som namn (`plane`, `music`). Ikonen väljs i `OpsIkonValjare`. De äldre id:na ritas som förut, och väljaren visar dem som sin motsvarighet i katalogen (`kalenderikonINamn`). Reglerna prövar formen och inte listan, så ingen regeldeploy behövs |
| `STANDARD_TIDSZON`, `kontrolleraTidszon`, `idagI` | Tidszonen är en inställning med `Europe/Stockholm` som förval, inte en konstant som i SS. `idagI(zon, nu)` är dagens datum i zonen; `kontrolleraTidszon` kastar vid uppstart på en zon som inte finns |
| `tillganglighetForDag`, `bortaAntal` | **Tillgängligheten en dag (0.61.0, #259 skiva 1).** `tillganglighetForDag({ medlemmar: [{ uid, namn }], poster: [{ uid, start, slut, heldag, lage: "dold" \| "upptagen" \| "delad", rubrik? }], dag, tidszon? })` ger `[{ uid, namn, lage: "borta" \| "upptagen", orsak }]` sorterad på namn. Borta: något täcker hela dagen (heldag, eller 00:00 till 24:00 i tidszonen); upptagen: en tidsatt post skär dagen; borta vinner. Heldag har **exklusivt** `slut`, som `DTEND` i ICS; en tid med zon prövas strikt (datumet måste finnas, `Z` eller `±hh:mm` med kolon). ⛔ Härleds, lagras aldrig. ⛔ En `dold` post räknas inte alls och läses inte ens. `orsak` är rubriken bara från `delad` poster, annars `null`. En post som inte går att läsa kastar. `bortaAntal(lista)` är antalet till hörnbrickan i `OpsCalendar dagdekor`, borta och upptagna tillsammans som SS `blockedCount` |
| `kalenderfonster` | `{ fran, till }` för de månader `OpsCalendar` ritar (förval 12 bakåt och 12 framåt). Appens läsväg för `/kalender` ska använda den, så att det som ritas och det som läses är samma fönster |
| `isoVecka`, `datumOmfang`, `bandIVecka` | ISO-veckonumret, alla dagar mellan två datum (i valfri ordning), och banden i en veckorad med fil per överlapp (SS `getSpanSegmentsForWeekRow`) |

⛔ **Inte i 0.36.0:** flödestoken och import (F4, F5), hantering av kalendrar (F2) och händelsernas `kalenderId` (F3). F2 och F3 kom i 0.37.0, se nästa avsnitt.

### Hantera kalendrar och händelsemodellen (0.37.0, #179 F2 och F3)

CP 2026-09-30 i #179: "man skall kunna välja att skapa en händelse i olika kalendrar [...] om det är i gruppens kalender så skall vi kunna välja att händelsen skall kräva medlemmars bekräftelse". Appens händelser är appens data; ramverket äger kontraktet för fälten det läser, svaren och deras regler.

| Namn | Vad |
|---|---|
| `OpsKalendrar` | **Hantera kalendrar**, som SS `PersonalCalendarsInlineSection`: ett kort för gruppens kalendrar och ett för mina, med skapa, byta namn, färg, ikon, ordning (upp och ned), förvald och arkivera (arkiverade under en egen rubrik med "Ta fram"). **Ingen GitHub-etikett (borttagen 0.129.0).** `{ gruppens, mina, groupId, kanAndraGruppens, onSparaGruppens(rader, sprak), onSparaMina(rader, sprak), gruppNamn?, sprak? }`. ⛔ Skickar bara de rader som ändrats; att byta förvald är två. Utan `kanAndraGruppens` ritas gruppens lista utan knappar och med raden "Bara gruppens ägare och admin ändrar gruppens kalendrar." ⛔ Gruppsektionen skriver inte "Gruppen har inga kalendrar ännu" (0.78.2): gruppen är kalendern. Egna kalendrar skriver fortfarande "Du har inga egna kalendrar ännu." "Tas med i flödet" visas inte förrän flödet (F4) finns |
| `kalenderIdUrNamn`, `nastaOrdning`, `ORDNINGSSTEG`, `flyttaKalender`, `valjForvald`, `arkiveraKalender` | De rena funktionerna bakom hanteringen. `flyttaKalender` numrerar om (två kalendrar med samma `ordning` byter annars inte plats), `valjForvald` svarar med den nya och den gamla förvalda, och en arkiverad kalender är aldrig förvald |
| `kalenderval` | Gruppens och mina kalendrar som val (`{ id, namn, farg, ikon, grupp, forvald }`), bara valbara, i ordning, med den härledda förvalda. Samma lista matar `OpsCalendar kalendrar` och "Skapa i" |
| `lagerNyckel` | ⛔ Bara för appens migrering (0.134.0): nyckeln personens dolda kalenderlager LÅG under, `ops-kalender-lager:<minne>`. Skriv aldrig mer under den (0.90.7) |
| `lasDoldaLager` | ⛔ Bara för appens migrering: läser den gamla listan dolda lager-id. Saknad eller trasig post ger tom lista |
| `synligaLager` | Lagren i listan vars id inte är dolt, i listans ordning. Kvar tills ingen app använder den |
| `lagerFarg` | Lagrets ton 1 till 6. En giltig `farg` vinner, annars `identityTone` ur id. Aldrig gruppens kulör |
| `filtreraPoster`, `forvaldKalenderId` | Kalenderfiltret som ren funktion: en post i en bortvald kalender syns inte och syns igen när kalendern väljs; en post utan `kalender` hör till gruppens förvalda |
| `EGNA_APPEN`, `appForTyp`, `apparFor` | (0.54.0, #244) Appen en post hör till, härledd ur typens prefix: modulens id för ett bidrag, annars `EGNA_APPEN`. `apparFor(typer, entries)` ger apparna i kalenderns apprad, också för en avslagen moduls kvarvarande rader. `filtreraPoster` tar `doldaAppar` |
| `createKalenderkalla({ kalla, anvandare?, gruppkalendrar?, minaKalendrar?, kalenderposter? })` | Läser och skriver kalendrarna: `gruppens`, `sparaGruppens`, `mina`, `sparaMina`, `poster`, `sparaPost`, `taBortPost`. Flera rader skrivs i en batch när källan kan, annars säger svaret `atomar: false` |
| `HANDELSEKONTRAKT`, `handelsefel`, `handelsensKalenderId`, `handelsensDagar`, `DATUM_EJ_SATT` | Fälten ramverket läser på appens händelse (`kalenderId`, `datum`, `slutDatum`, `tid`, `slutTid`, `heldag`, `kravSvar`), felen som meningar, kalendern (⛔ utan `kalenderId` gäller gruppens förvalda: ingen bakfyllnad) och datum, slutdatum och heldag som kalenderns fält. ⛔ **`datum` är valfritt (0.127.0, cllp/lifehub.app#383): läget "Datum ej satt" är att `datum` SAKNAS**, utan flagga och utan falsk dag. `handelsefel(h, { datumEjSatt: true })` släpper igenom det och kräver då att `slutDatum`, `tid`, `slutTid` och `heldag` också saknas; utan valet är "Välj ett datum" kvar. `handelsensDagar` ger `null` utan datum, `harPasserat` svarar falskt, `svarsrader` ger ingen rad. `DATUM_EJ_SATT` är orden (`sv`, `en`), samma som panelen och kalendern ritar. Se [beslut 0010](docs/beslut/0010-datum-ej-satt-och-tillagg-i-skapaformularet.md) |
| `SVARSVAL`, `SVARSFALT`, `byggSvar`, `sammanstallSvar` | Svaren Kommer, Kanske och Kommer inte (`SVARSVAL`: `kommer`, `kanske`, `kommerInte`), en rad per person och händelse i `<handelser>/{händelse}/<svar>/{uid}` (nyckeln är personen, unikheten kommer ur sökvägen). `sammanstallSvar` skriver "3 kommer, 1 kanske, 1 kommer inte, 2 har inte svarat", alltid alla fyra delarna, och räknar bara medlemmarnas svar. lifehub.app#713: Kanske gäller medlem och gäst, inte bara en delta-gäst |
| `createSvarskalla({ kalla, handelser?, svar? })` | `lista(händelse)`, `prenumerera(händelse, { onData, onError })`, `mina(händelser, uid)` och `svara(händelse, uid, svar)`. `prenumerera` kräver `subscribe` på källan och kastar annars (då är `lista` vägen). Den öppna händelsen använder den, inte en lyssnare per rad i en lista (lifehub.app#714) |
| `svarsrader`, `harPasserat` | Inkorgens rader, **härledda och inte skrivna**: händelser som kräver svar, som personen inte svarat på och som inte passerat. Raden försvinner när svaret skrivs, utan server och utan en post per medlem |
| `OpsSvar`, `OpsSvarsknappar`, `OpsSvarsrad`, `OpsSvarSummor` | Sammanställningen med en rad per medlem (bara min har knappar), knapparna Kommer, Kanske och Kommer inte, och inkorgens rad. **0.132.0:** `OpsSvar` får `gaster` (och `gastEtikett`, förval ur `ORD_OPSSVAR`: "Gäst" eller "Guest" efter `sprak` eller providern) så att en gäst som svarat syns med sitt namn bland medlemmarna. `OpsSvarSummor({ summa, onSvara, rubrik })` är gästens vy (`rubrik` krävs, på gästens språk): summorna ("3 kommer, 1 kanske, 1 kommer inte, 2 har inte svarat") och knapparna, **utan namn på de som svarat**. `summa` kräver `kanske` som heltal, samma som `kommer` och `kommerInte` |
| `createKommentarkalla({ kalla, handelser?, kommentarer?, lasmarken? })` | (0.48.0, #232) `lista(händelse)` äldst först, `prenumerera(händelse, { onData, onError })`, `skriv(händelse, text, { skapare })`, `taBort(händelse, id, uid)` (bara sin egen; kastar på någon annans), `lastTill(händelser, uid)` och `markeraLast(händelse, uid)` |
| `byggKommentar`, `KOMMENTARFALT`, `MAX_HANDELSEKOMMENTAR`, `LASMARKESFALT` | En kommentar är exakt `{ text, skapad, skapadAv }`, texten 1 till 5 000 tecken. Ingen `groupId` (gruppen står på händelsen) och inga `synk`-fält (ingen GitHub-spegel). Läsmärket är exakt `{ lastTill }`. ⛔ **Bilaga (0.73.0, bolag-ops#570):** `byggKommentar(text, { skapare, bilaga })` tar ett frivilligt fält `bilaga` i inkorgens form, och med en bilaga får texten vara tom |
| `TEXTFIL_FRAN`, `TEXTFIL_TYP`, `TEXTFIL_MAX_BYTE`, `textSomBilaga`, `textfilnamn`, `textensBorjan`, `arTextbilaga` | (0.246.0, cllp/lifehub.app#903) **Lång text i chatten blir en fil.** I chattens skrivfält blir en inklistring från `TEXTFIL_FRAN` (2 000) tecken en textfil i utkastet, och över meddelandets tak har raden under fältet knappen "Gör till fil". Bara med `bilagor` på källan, och bara när ingen bilaga väntar. `textSomBilaga(text, namn?)` ger `{ bilaga }` i UTF-8 med typen `text/plain`, `{ forStor: { byte, tak } }` när texten är större än `TEXTFIL_MAX_BYTE` (bilagornas tak, cirka 525 kB), eller `{ tom: true }`; aldrig en kapad fil. `textfilnamn` tar första raden som inte är tom, högst 40 tecken, annars "Text.txt". `textensBorjan(bilaga, { rader, tecken })` ger förhandsvisningen (tre rader, 240 tecken, `…` när det finns mer) och avkodar bara början, UTF-8 med Windows-1252 som reserv. `arTextbilaga` svarar för text och CSV. `BilagaVisning` visar början under namnet. Alla finns också i `ops-framework/node`, med `bilagenyckel`, så att en server kan läsa filen |
| `KOMMENTARBILAGA_TYPER`, `MAX_KOMMENTARBILAGA`, `MAX_BILAGENAMN`, `KOMMENTARBILAGAFALT`, `kommentarbilagaFel` | (0.73.0, ljud 0.90.8) Kommentarsbilagans form `{ dataUrl, namn, typ, tecken, bredd?, hojd? }` (samma som inkorgens `bilaga`), typerna JPEG, PNG, WebP, GIF, PDF, text, CSV och ljud (WebM, också `codecs=opus`, MP4, MPEG, Ogg, WAV). Inte SVG. Taket 700 000 tecken i data-URL:en. `kommentarbilagaFel(b)` ger skälet eller `null`, och `handelseregelfragment` och `samtalsregelfragment` är byggda av samma konstanter. Bilagan ligger i kommentarens dokument, så bara de som läser kommentaren (gruppens aktiva medlemmar) läser den |
| `kommentarsrader` | Inkorgens rader för kommentarer, **härledda och inte skrivna**: en per händelse där någon ANNAN skrivit efter mitt läsmärke, nyast först, med antal och den senaste. Raden försvinner när appen flyttar märket (när händelsen öppnas). Egna kommentarer ger ingen rad ⛔ **(0.135.0)** `senaste.via` följer med när kommentaren skrevs av en personlig API-nyckel, och `OpsKommentarsrad` tar `via={senaste.via}` och ritar "Miranda via Byggagent" |
| `OpsKommentarer`, `OpsKommentarsrad` | (0.106.0, #386 skiva 9) **En bild öppnas stor vid tryck.** Miniatyren av en bild (i kommentarerna, i chatten och i Chattinfo, samma `BilagaVisning`) är en knapp som visar bilden i full storlek i en dialog, med Ladda ned i foten; fokus tillbaka till miniatyren när den stängs. Bilagan i övrigt är som i 0.73.0: Välj fil, inklistring, förhandsvisning före sändning, bilden krympt och sparad i kommentarens eget dokument (ingen fillagring, ingen sökväg, inga Storage-regler). Appen slår på den med `bilagor` när reglerna från `handelseregelfragment` (0.73.0 eller senare) är utrullade. Tråden (äldst först, skrivruta under, "Ta bort" bara på mina och bara med `onTaBort`, tom tråd och läsfel utskrivna) och inkorgens rad (`href` som `OpsSvarsrad`, med `onOppna` som sidoeffekt vid klicket, eller bara `onOppna`; `href` sedan 0.49.0. Inne i skalet öppnar en `href` till `?handelse=` panelen utan omladdning). Svenska och engelska (`ORD_OPSKOMMENTARER`, `ORD_OPSKOMMENTARSRAD`). ⛔ **`bilagor` (0.73.0):** `OpsFilePicker` under skrivrutan (Välj fil, inklistring med Cmd+V, miniatyr för en bild och namnet för annat före sändning), `onSkriv(text, { bilaga })`. Av som förval: slå på det när regeln från 0.73.0 är utrullad. En bilaga som redan finns visas alltid, en bild som miniatyr, ett ljud som `OpsLjudspelare` och en fil som nedladdningslänk **0.132.0:** filknappen är en gem i skrivrutan som heter **Bifoga** ("Attach"), bredvid mikrofonen, som chattens skrivfält, och inte en stor knapp "Välj fil" under rutan. Förhandsvisning före sändning, Cmd+V och att filen skickas först med Skicka är oförändrat; sektionen Filer är orörd. (Chattens egen Bifoga är en plusknapp med en meny; kommentarernas är en gem, eftersom kommentaren bara tar en fil.) ⛔ **0.150.0 (#381): EN komponent för händelser och ärenden** (CP 2026-10-26: datan ligger kvar, trådarna slås inte ihop, reglerna rörs inte, en bilaga stannar i appen och går inte till GitHub). Fyra frivilliga props gör att ärendets tråd kan använda den: `radFot(kommentar)` (en rad under varje kommentar, normalt synkläget; läget står på varje rad och inte på tråden), `skrivHint` (vart kommentaren tar vägen, under skrivrutans etikett), `fot` (en rad under tråden, ritas i varje läge) och `kanTaBort(kommentar)` (snävar in vilka av mina kommentarer som har Ta bort och vidgar aldrig). `skapadAv` får vara den gamla strängen. Utan propparna är komponenten som i 0.149.0. ⛔ **0.153.0 (#460 punkt 7): teckenräknare, och ingen tyst kapning.** Skrivrutan hade `maxLength`, och webbläsaren kapade en inklistrad text vid `MAX_HANDELSEKOMMENTAR` (5000) utan ett ord. Nu står hela texten kvar, räknaren ("Kommentaren är N tecken, taket är 5000") syns de sista `RAKNARE_FRAN` (500) tecknen, och över taket säger en rad hur många tecken för lång den är, fältet markeras och Skicka är avstängd. Samma beteende och samma konstant som chattens skrivfält. Orden är `langdText` och `forLangText` |
| `handelseregelfragment` | `{ handelser, svar, gruppkalendrar, kommentarer, lasmarken }`. **Kommentarer** (0.48.0): medlemmar läser, en medlem skriver bara i eget namn med exakt fältlista och tak, ingen ändring, bara den som skrev raderar. **Läsmärken**: bara personen själv, bara som medlem, exakt `lastTill` som ISO-tid, ingen radering. Svaren: bara personen själv skriver sitt, bara en aktiv medlem i händelsens grupp, bara när händelsen har `kravSvar == true`; medlemmar läser; ingen radering. Och `opsHandelsefaltGiltiga(ny, fore)`, som appen anropar i sitt eget händelseblock (`{}` vid create, `resource.data` vid update): `kalenderId` en av gruppens kalendrar och inte arkiverad (prövas bara när den ändras), `kravSvar` bool, `slutDatum` efter `datum`. Kräver `regelfragment()` ovanför ⛔ **(0.135.0, lifehub.app#409) `via` på händelsens och kommentarens skapare.** `opsHandelsefaltGiltiga` nekar en klient som skriver, tar bort eller byter `via` på `skapadAv` (en oförändrad stämpel släpps igenom, så att en person kan ändra rubriken på en händelse hens nyckel skapade), och en kommentar bär aldrig `via` från en klient. `regelfragment()` har fått två funktioner appen kan anropa i sina egna regler: **`opsStampelUtanNyttVia(d, falt, fore)`** (`fore` är `{}` vid create och `resource.data` vid update) och `opsSkaparstampel(s, fore)` | ⛔ **(0.285.0, cllp/lifehub.app#1067) `deltagande`.** Med undersamlingens namn får fragmentet blocket `<händelser>/{hid}/<deltagande>/{person}` (medlemmar läser; gruppens admin eller den som skapade händelsen skriver, som aktiv medlem; exakt `deltog` som bool; nyckeln ett uid eller en gästs `g_`-id; ingen radering) och `opsHandelsefaltGiltiga` prövar `utfall` när det ändras (samma rätt, exakt `UTFALLSFALT`, slut efter start, `sattAv` den inloggade utan `via`). Utan namnet är texten byte för byte den förra
| `DELTAGANDEFALT`, `UTFALLSFALT`, `DELTAGARIDFORM`, `MAX_DELTAGARE`, `ORD_DELTAGANDE` | (0.285.0, cllp/lifehub.app#1067 skiva 1) Vilka som var med och hur länge. En rad per person och händelse i `<händelser>/{händelse}/<deltagande>/{person}` med exakt `deltog` (sant eller falskt, också för den som inte var med, så att "7 av 9" läses ur raderna), och den faktiska tiden som `utfall: { start, slut, sattAv, satt }` på händelsen. `start` och `slut` är väggklocka `YYYY-MM-DDTHH:MM`. Genomförd är att utfallet finns, ingen flagga. Ordet i koden är deltagande eftersom närvaro i lifehub.app redan betyder vem som är online. `MAX_DELTAGARE` (400) håller en sparning under Firestores batchtak. `ORD_DELTAGANDE` är sammanställningens ord på svenska och engelska |
| `giltigTidpunkt`, `minuterMellan`, `planeradTid`, `harSlutat`, `utfallFel`, `byggUtfall`, `byggDeltagande`, `forvalDeltagande`, `langdText`, `sammanstallDeltagande` | (0.285.0) Modellen. `planeradTid(h)` är händelsens Från och Till som tidpunkter, eller `null` utan båda. `harSlutat(h, nu)` säger sant efter slutet samma kväll, inte först dagen efter som `harPasserat`. `utfallFel` är regelns prövning med ett besked. `forvalDeltagande` väljer de som svarat Kommer, eller det som redan sparats, och tar med en person som har en rad men inte står i listan. `sammanstallDeltagande` skriver "Genomförd, 7 av 9, 2 tim", och utan utfall "Ingen har fyllt i vilka som var med än" (tomt är ett svar). `langdText` skriver "2 tim", "1 tim 30 min", "45 min" |
| `farRapportera`, `vantarPaDeltagande`, `vantarText` | (0.287.0, cllp/lifehub.app#1067 skiva 4) `farRapportera(handelse, uid, medlemskap)` är regeln `opsFarRapportera` i klientens språk: ägare eller admin, eller den som skapade händelsen, med aktivt medlemskap. `vantarPaDeltagande({ handelser, uid, medlemskap, nu, fragar, fran? })` ger en grupps händelser som väntar på att personen fyller i vilka som var med (frågar enligt appens `fragar`, slut, utan utfall, inte arkiverade, personen får rapportera), äldst först, **härledda och inte skrivna** och utan läsning av deltagarraderna. `fran` är appens gräns bakåt. `vantarText(antal, { sprak, en, flera })` skriver "2 händelser väntar på vilka som var med", eller med appens ord "2 sammankomster ..." |
| `sammanstall`, `sammanstallningCsv`, `csvCell`, `SAMMANSTALLNINGSSTATUS`, `SAMMANSTALLNINGSKOLUMNER`, `ORD_SAMMANSTALLNING`, `CSV_AVGRANSARE` | (0.288.0, cllp/lifehub.app#1067 skiva 5) Sammanställningen över en period, rena funktioner, ingenting lagras. `sammanstall({ handelser, rader, personer, fran, till, nu, fragar })` för EN grupp (kastar om händelserna bär flera `groupId`): en rad per händelse som frågar (appens `fragar`, inget förval) med första dagen i `fran` till `till`, inte arkiverad, äldst först, med `planeradeMinuter` (ur Från och Till, `null` för heldag eller utan Till), `faktiskaMinuter` ur utfallet, `antalMed`, `antalUtan`, `med` och `utan`. `status` är `rapporterad`, `ejRapporterad` (slut utan utfall, med `null` i antal och tid: inte rapporterad är inte noll) eller `ejSlut` (`nu` krävs, samma `harSlutat` som `vantarPaDeltagande`). En person med en rad men utan plats i `personer` räknas, med `namn: null`. `summa`: händelser, rapporterade, ej rapporterade, ej slut, unika deltagare, deltagartillfällen och faktiska minuter. `sammanstallningCsv(s, { kolumner?, sprak?, minuterPer?, enhet? })`: en rad per händelse och ett personblock (1 eller 0 per person, tomt utan rapport), semikolon, BOM och CRLF, minuter som förval. `minuterPer` ger kolumnerna `planeradEnheter` och `faktiskEnheter` (ingen förvald enhet: studietimmen är hubbens). `csvCell` citerar enligt RFC 4180 och sätter en apostrof före text som börjar med = + - @ (CSV-injektion) |
| `createDeltagandekalla({ kalla, handelser?, deltagande })` | (0.285.0) `lista(händelse)`, `prenumerera(händelse, { onData, onError })` och `spara(händelse, { deltog, start, slut, skapare, nu? })`. `deltagande` krävs (inget förval, samma namn som till `handelseregelfragment`). `spara` skriver raderna och utfallet i en batch, allt eller inget, och kastar utan `batch` i källan |
| `OpsDeltagande`, `ORD_OPSDELTAGANDE` | (0.285.0) "Vilka var med?" i händelsepanelen (`OpsHandelsePanel` har platsen `deltagande`, efter svaren och före kommentarerna). Syns efter slutet eller med ett utfall, aldrig före. Den som får rapportera (`kanRapportera`, appens beslut på samma grund som regeln) får en knapp som öppnar en dialog: de som svarat Kommer förvalda, ett tryck per person som avviker, den planerade tiden som en rad med Ändra tid bakom sig (öppna väljare när händelsen saknar Till), och Spara som väntar med "Sparar…" och visar ett fel i dialogen. Med utfall står "Genomförd, 7 av 9, 2 tim" och Ändra. Andra medlemmar ser sammanställningen, eller raden att ingen fyllt i än |

Sedan 0.314.0 finns också `byggDeltagande(deltog)` och `byggUtfall({ start, slut, skapare, nu? })` på `ops-framework/node`. De är samma byggare som panelens, med samma validering. En gruppnyckels skapare behåller typen `agent`. Byggarna skriver ingen data och ersätter inte anroparens behörighetsprövning.

**Ny händelse (`OpsAppShell skapa.handelse.kalendrar`):** med `{ gruppens, mina }` står **Kalender** överst i formuläret (raden öppnar "Skapa i" med gruppens kalendrar och "Mina kalendrar", den aktiva gruppens förvalda förvald). I en gruppkalender visar skalet **Kräv svar** (av från början; med `skapa.handelse.kravSvarFor(typ)`, 0.47.0, följer brytaren typvalet tills någon rör den, och i redigeringsläge gäller händelsens eget värde), i en av mina **Blockerar tillgänglighet** och inget typval. Formuläret får `kalender: { id, slag }`, `kravSvar`, `blockerar` och `datum`. ⛔ "Skicka mejl" visas inte: avsändarbeslutet (#180 G3) saknas. **`tillagg` (0.127.0, cllp/lifehub.app#383)** är det tilläggen på platsen `handelse.skapa` vill: `{ datumEjSatt: boolean, fel: string[], efterSkapa(handelseId): Promise<void> }`, och formuläret får det bara när minst ett tillägg ritas (annars exakt de props det fick förut). Sant `datumEjSatt` betyder att formuläret döljer slutdatum, från, till och heldag, att `saknas` släpper en händelse utan datum (`handelsefel(h, { datumEjSatt: true })`), att den skrivs utan `datum`, och att `tillagg.efterSkapa(id)` anropas en gång efter skrivningen; faller den ligger händelsen kvar och formuläret skriver ut felet. `OpsHandelsePanel` tar `datumEjSattEtikett` och ritar ordet i stället för datumet när `handelse.datum` saknas.

**Dagen till formuläret (#206):** `useOppnaSkapa()("handelse", { datum: "2026-10-12" })` öppnar "Ny händelse" med formulärets prop `datum`, och adressen bär `&datum=` så att en omladdning ger samma dag. Ett datum som inte finns kastar.

**Kalendern på telefon mot SS-appen (0.37.0):** CP jämförde 0.36.0 med en skärmbild ur SS-appen och fann rundningen, panelen, märkena, valet och verktygsraden fel. Förebilden är nu SS-appens `DayCell`, `DayDetailPanel` och `calendarDayMarkerLayout` (se `OpsCalendar` ovan). `dagdekor` och `daglager` är platserna för F6 (lager och tillgänglighet): en ton och hörnmärken i rutan, och en egen bubbla i dagpanelen. Vad som hamnar där avgör F6.

⛔ **Inte i 0.37.0:** upprepning av händelser (ej beslutat av CP), "Skicka mejl" (#180 G3), flödet och importen (F4, F5).

### Kalendrarna som en lista, ett minne (0.134.0, cllp/lifehub.app#402)

CP 2026-10-20, med en skärmbild: "Men varför kommer dom upp som både kalendrar och kalenderlager? Kaka på kaka. Det är allvarliga saker som skall fixas." Samma Apple-kalender matades in som en kalender och som ett lager, och valet bodde på fyra ställen. Beslut 2026-10-21: **en lista som heter Kalendrar**, en `OpsSwitch` per rad, ett minne per person och grupp, och en visning per kalender. Ett tryck ändrar kalendern direkt ur det som redan är laddat, och valet sparas efteråt.

| Namn | Vad |
|---|---|
| `kalendrar` på `OpsCalendar`, med `sektion?`, `marke?` och `avFranStart?` | Listan Kalendrar: en rad per kalender med färgprick, namn och `OpsSwitch` för om den syns. **Ett tryck slår AV kalendern** (och på igen), aldrig "visa bara denna", och en kalender som slagits av syns i snabbtitten märkt "Dold". `sektion` är rubriken raden står under ("Från Mitt konto", "Ärenden"; saknas den står en gruppkalender under "Gruppens kalendrar" och annars "Mina kalendrar"), `marke` en rad text under namnet ("Apple, skrivskyddad") och `avFranStart` att kalendern är av tills personen slår på den. Ramverket känner inga sektioner och inga id:n. Knappen säger "Alla kalendrar" när allt är som det var från början, annars namnet (en) eller antalet, och "Inga kalendrar" när allt är avslaget. Raden Alla kalendrar tar fram förvalen igen. ⛔ Sedan 0.304.0 (cllp/lifehub.app#1111) är hela verktygsraden på personens språk, som listan: knappens text och namn ("All calendars", "No calendars", "2 calendars"), radens namn ("Kalenderverktyg" / "Calendar tools") och knapparna Tillgänglighet, Veckonummer, Typ och status, Sök och Skapa. Kalenderns `locale` går först, annars språket ur `OpsSprakProvider`. Orden: `ORD_KALENDERVERKTYG` i `OpsCalendar.jsx`. Ingen rå `<input type="checkbox">` |
| `kalenderMinne` på `OpsCalendar` | Vem och vilken grupp valet gäller, appens val (`person:grupp`). Valet sparas under `kalenderSynlighetNyckel(kalenderMinne)` i `lagring` (förval `window.localStorage`). Utan `kalenderMinne` gäller valet bara den visningen. ⛔ **Ändras i samma tryck och sparas efteråt:** ingenting väntar på att `setItem` svarar (det får svara med ett löfte som aldrig löses), och ingenting hämtas om. Ett fel vid sparandet rapporteras men rullar inte tillbaka valet |
| `kalendersektioner` på `OpsCalendar` | `[{ namn, tomText? }]`: sektionernas ordning och vad som står i en sektion utan kalendrar ("Du har inga kalendrar från Mitt konto ännu."). En sektion utan rader och utan `tomText` ritas inte, för en rubrik utan något under ser trasig ut. Utan den: gruppens (bara med rader) och mina (alltid, med sin tomrad) |
| `onSynligaKalendrar(ids)` på `OpsCalendar` | Id:n som syns, i listans ordning, en gång vid start och varje gång mängden ändras. För en vy som ska följa samma val (Idag) |
| `useKalenderSynlighet({ minne, kalendrar, lagring?, konto?, onSynliga? })` | Samma val i en annan vy: ger `synliga`, `arSynlig(id)`, `visning(id)`, `vaxla(id)`, `valjVisning(id, visning)`, `aterstall()` och `arForval`. Byter `minne` (en annan grupp) läses den nya gruppens val under samma ritning. **0.151.0:** `konto` (valen följer kontot, se nedan), och `visaBara(id)`, `arEnsam(id)`, `kanVisaBara`, `dolda`, `dela(poster)`, `kontoFel` och `sparaIgen()` |
| `kalenderSynlighetNyckel`, `lasKalenderSynlighet`, `skrivKalenderSynlighet`, `arKalenderSynlig`, `kalenderVisning`, `vaxlaKalenderSynlighet`, `sattKalenderVisning`, `aterstallKalenderSynlighet`, `visaAllaKalendrar` (0.325.0: varje rad syns, också `avFranStart`; listans Visa alla), `synligaKalenderRader`, `arForvaldSynlighet`, `KALENDERVISNINGAR`, `FORVALD_KALENDERVISNING` | De rena funktionerna bakom minnet, för appens migrering av sparade val. Formen är `{ v: 1, syns: { [id]: boolean }, visning: { [id]: "handelser" \| "ram" \| "bada" } }` och bara personens eget val står där: en rad som aldrig rörts har sitt förval, så ett nytt id syns av sig självt. ⛔ Ett trasigt minne, fel version och ett värde som inte är ett boolean läses som om det inte fanns (aldrig ett kast, aldrig en dold kalender) |
| **Visning per kalender: Händelser, Ram eller Båda** | Under varje påslagen rad en utfällning "Visas som" med `OpsSegmented`. **Händelser** är förvalet. **Ram** ritar dagens ram i kalenderns färg (`dagdekor.ram`, samma ram som lagren hade; **sedan 0.151.0 högst två ramar per dag, den ena inuti den andra**, se nedan) och inga märken; **Båda** ritar båda. ⛔ Dagpanelen och snabbtitten visar posterna också för en kalender som bara har ram, och dagens namn räknar dem: ramen säger att något ligger på dagen, och ett tryck på dagen ska svara vad. Appens egen `dagdekor.ram` går före kalenderns. Sparas i samma minne |
| `lager` på `OpsCalendar` | ⛔ **BORTTAGEN i 0.134.0 och KASTAR om den skickas** (CP 2026-10-21: lagren försvinner helt ur kalendern). Knappen Kalenderlager och plockarens ruta ("Välj vilka lager som syns i kalendern", sektionerna "Från appen" och "Externa kalendrar") är borta, båda formerna av propen (`{ pa, onByt }` och `{ lista, minne, ... }`). Felet pekar på `kalendrar` och `kalenderMinne`: ett tyst ignorerande hade dolt en app som inte migrerat. **Ärenden är en rad bland de andra** (`sektion: "Ärenden"`, `avFranStart: true`) med egen växel, visning och färg, och Apple och Google står bara under Från Mitt konto. `dagdekor` (med `ram`, `lager`, `borta`) och `daglager` är oförändrade |
| `filtreraPoster({ doldaKalendrar })` | Kalendrarna personen slagit av. Ett id som inte finns i listan är inte dolt, och en post utan `kalender` hör till den förvalda. `valdaKalendrar` ("visa bara") finns kvar för den som anropar funktionen direkt, men `OpsCalendar` skickar den inte längre |
| `CalendarEntry.extern` (0.134.0) | `{ kalla, tid?, slutTid?, plats?, beskrivning?, kopierad? }`: en EXTERN händelse (Apple, Google) utan eget `handelseId`. Ett tryck på raden i dagpanelen eller snabbtitten öppnar **läspanelen**: samma `OpsHandelsePanel` i en dialog över kalendern, bara för läsning, med titel, tid, plats, beskrivning och källraden `kalla` ("Från Apple, ändras i Apple", appens ord). Där finns ingen penna, ingen flytt, ingen delning och inga svar: det som inte går att göra finns inte som knapp. Kalendern kastar för en `extern` utan `kalla`. Har posten ett `handelseId` vinner det |
| `kopieraTill`, `onKopiera({ handelse, malKalenderId })`, `kopierad` på `OpsHandelsePanel` (och `kopieraTill`, `onKopiera` på `OpsCalendar`) | **"Kopiera till…" för alla händelser**, egna och externa. `kopieraTill` är kalendrarna personen får skapa i (ett erbjudande, och appen prövar på nytt), `onKopiera` anropas med händelsen och vald kalender. ⛔ **Ramverket öppnar inget formulär:** appen öppnar Ny händelse ifylld eller skapar kopian. `kopierad: [{ kalenderId, namn }]` är var händelsen redan finns: raden "Redan kopierad till X" står i panelen, och väljs en kalender som redan har en kopia varnar rutan ("{titel} är redan kopierad till {kalender}. En ny kopia blir en dubblett.") och kopierar först vid "Kopiera ändå". En kopia till en ANNAN kalender frågar inte. Tom `kopieraTill` ritar ingen knapp (en kopia som redan finns syns ändå), val utan `onKopiera` kastar. Orden: `kopieraEtikett`, `kopieraRubrik`, `kopieradEtikett`, `kopieraRedanOrd`, `kopieraVarningTitel`, `kopieraVarningText`, `kopieraIgenKnapp`, `kopieraFelEtikett` |
| `kalla` på `HandelseVy` | Var händelsen hör hemma när den inte ändras här (appens ord). Står under typ, grupp och kalender |
| `ikon` på `OpsSwitch` | Något som står före etiketten i en `placering="rad"`, till exempel kalenderns färgprick. Dekor |

⛔ **Migreringen av sparade val görs i appen, och det här är exakt vad som läses och skrivs** (för en person `P` och en grupp `G`; `ID` är kalenderns id i `kalendrar`):

1. **Läs** `localStorage["ops-kalender-lager:P"]` (`lagerNyckel(P)`) med `lasDoldaLager`: listan dolda lager-id. Läs också appens eget märke `lifehub-arendelager-forval:P` (Ärenden är av från start; märket säger att appen seedat det).
2. **Skriv inte om den nya nyckeln finns:** om `localStorage["ops-kalender-synlighet:P:G"]` (`kalenderSynlighetNyckel("P:G")`) redan har ett värde görs inget. Annars skrivs den, även som tom (`{ v: 1, syns: {}, visning: {} }`), så att migreringen inte körs igen.
3. **Skriv** `skrivKalenderSynlighet({ v: 1, syns, visning: {} })` med `syns[ID] = false` för varje dolt id som är en rad i den här gruppens `kalendrar` (de gamla `ical:<kalenderId>` är samma id som kalenderraden Apple eller Google har, så de följer med 1 till 1; ett id som inte hör till gruppen är overksamt och hoppas över).
4. **Ärenden** (gamla lagret `lager:arenden`, nu en rad med t.ex. `id: "arenden"` och `avFranStart: true`): står `lager:arenden` INTE bland de dolda OCH märket finns har personen slagit på Ärenden, och då skrivs `syns["arenden"] = true`. Står det bland de dolda, eller saknas märket, skrivs ingenting (avslaget är förvalet).
5. **Rör inte** de gamla nycklarna (`ops-kalender-lager:P`, märket) och inte `ops-kalender-dolda-appar:G` (typfiltret per grupp, oförändrat). Då ger en revert tillbaka det gamla läget, och rensningen är ett eget ärende.
6. Ersätt `lager={...}` på `OpsCalendar` med `kalenderMinne={`${P}:${G}`}`, och skicka Ärenden som en rad i `kalendrar` (`sektion: "Ärenden"`, `avFranStart: true`, `marke`). `lager` kastar.

⛔ **`Dagruta` ritas om bara när den själv ändrats.** Kalendern ritar 25 månader, ungefär 875 rutor, och ett tryck på en växel ändrar några få. Mätt i jsdom med 86 märken i rutnätet: 91 ms för ett tryck före, 35 till 40 ms efter. Rutans `pekare` jämförs inte, eftersom dess funktioner bara läser `dayKey` och referenser som aldrig byter identitet.

### Kalendervalen följer kontot, långtryck visar bara en kalender, två ramar och Dagen (0.151.0)

CP 2026-10-28, "kör" på fyra punkter. Inga fler visningsval per kalender: Händelser, Ram och Båda är kvar.

| Namn | Vad |
|---|---|
| **A. Valen följer kontot** (`kalenderKonto` på `OpsCalendar`, `konto` på `useKalenderSynlighet`) | "Väljer jag ram i mobilen syns det inte på datorn." Valen låg i `localStorage` och följde enheten. Nu sparas samma dokument på kontot, **ett per person och grupp**, och gäller på alla enheter tills personen ändrar dem. `konto` är `{ las(), skriv(val) }`, båda får svara med ett löfte; `las` ger dokumentet eller `null` (kontot har inget än) och KASTAR när det inte gick att fråga. **Webbläsarens minne är kvar som förhandscache:** kalendern ritas direkt med det senast kända och byter till kontots värde när det kommer (och skriver det till det lokala minnet). **Första gången** kontot saknar dokument och det lokala har val lyfts de upp en gång; ett tomt lokalt minne skriver ingenting. Ett dokument som finns vinner alltid, också ett tomt ("Alla kalendrar" på en annan enhet). ⛔ **Ett tryck medan kontot hämtas, eller läses om när fliken blir synlig, förloras inte:** det köas och spelas upp ovanpå kontots värde, och ingenting skrivs under läsningen (annars hade telefonens val tagits bort av ett tryck på datorn). ⛔ **Ett tryck skrivs direkt (optimistiskt), högst en skrivning är pågående och snabba tryck samlas:** när den väntande är klar skrivs det SENASTE en gång, så den sista vinner och två skrivningar tävlar aldrig. ⛔ **Felet syns:** `kontoFel` är `"las"`, `"skriv"` eller `"formanga"` (fler än `MAX_KALENDERVAL` poster: eget besked "För många val sparade", ingen Försök igen-knapp, inget skrivförsök och en rapport tills valen åter ryms), listan skriver ut det (med en knapp, `sparaIgen`, utom vid `"formanga"`), valet rullas aldrig tillbaka, och en läsning som misslyckats skriver ingenting (kontots värde är okänt). Utan `konto` (en app utan Firebase) är allt som förut |
| `createKalendervalskalla({ kalla, anvandare?, kalenderval })` | Kontots halva: `.konto(uid, gruppId)` ger det `konto` ovan, `.las(uid, gruppId)` och `.skriv(uid, gruppId, val)` är de enskilda anropen. Sökvägen är `<användare>/{uid}/<kalenderval>/{gruppId}` (förval `users`). ⛔ **Ramverket känner varken samlingsnamnet eller projektet:** `kalenderval` KRÄVS och appen skickar `kalla` (`createFirestoreSource` mot sitt projekt; `createMemorySource` i prov och i en app utan Firebase). Dokumentet är `{ v: 1, syns, visning, fore? }`, samma form som i webbläsaren (`kalenderValDokument`), och skrivningen mot kontot kastar vid över `MAX_KALENDERVAL` (200) poster innan reglerna hinner neka (`kalenderValForManga` prövar taket; hooken skriver inte alls över det och ger `kontoFel` "formanga"; ritning och läsning kastar aldrig) |
| `kalendervalsregelfragment(namn, { anvandare? })` | Reglerna: **bara personen själv** läser och skriver sitt dokument (inte en gruppmedlem, inte en admin), id:t är gruppens (`ID_FORM`, högst 80), formen exakt (`v == 1`, kartorna `syns`, `visning`, `fore` med högst 200 poster och bara sanningsvärden respektive `handelser`/`ram`/`bada`), och dokumentet raderas aldrig. Limmas in efter `regelfragment()`. ⛔ **Reglerna ska vara deployade INNAN klienten börjar skriva** (en regel i `main` är inte en regel i produktion). Mätt i emulatorn, `rules/__tests__/kalenderval.test.mjs`, röda utan fragmentet. **0.152.0 (#459):** att SKRIVA kräver ett aktivt medlemskap i gruppen (`opsArMedlem(gid)` ur `regelfragment()`, ingen ny parameter), och varje nyckel i `syns`, `visning` och `fore` är en kalenderrads id på högst 80 tecken (`KALENDERVALNYCKEL_FORM`) |
| **B. Långtryck visar bara den kalendern** | Långtryck på en rad i listan Kalendrar (ramverkets enda långtryck, `useLangtryck`) gör den raden ensam synlig och döljer de andra. Ett nytt långtryck på samma rad, när den redan är ensam, tar tillbaka valen som gällde före (`fore`, i samma dokument och alltså på kontot: det som gjordes i mobilen går att ta tillbaka på datorn). Saknas `fore` (raden blev ensam av egna tryck) blir återtaget förvalen. Visningen rörs aldrig. Ett tryck på en växel, "Alla kalendrar" och en återställning tar bort `fore`. ⛔ **Mus och tangentbord:** Shift+F10 och menytangenten och högerklick på raden gör samma sak, och knappen **"Visa bara den här"** (en: "Show only this", **"Visa som förut"** / "Show as before" när raden är ensam) står i radens utfällning, eller som en egen rad under en dold rad. Med en enda kalender finns varken gesten eller knappen. Musen håller inte in (`utanMus` på `useLangtryck`, som också `OpsAtgardsblad` sätter: ett långsamt musklick är ett klick). Listan följer språket (`ORD_OPSKALENDERLISTA`, `sprak`), och raderna knyts till sektionerna med en stabil nyckel (`grupp`, `mina`): appens deklaration `Gruppens kalendrar` / `Mina kalendrar` fungerar oförändrad på båda språken och bara rubriken översätts |
| `visaBaraKalender(rad, rader, val)`, `arEnsamSynlig`, `doldaKalenderIds`, `kalenderNyckelForPost`, `rensaKalenderSynlighet`, `kalenderValDokument`, `kalenderValForManga`, `harKalenderVal`, `KALENDERVALFALT`, `MAX_KALENDERVAL`, `MAX_KALENDERVALGRUPP` | De rena funktionerna bakom A och B. `fore` är `syns` så som den var när raden gjordes ensam |
| **C. Ramar inuti varandra, högst två** (`Dagdekor.ramar`, `kalenderRamar`, `kalenderRamarAlla`, `ramarEfterText`, `ORD_KALENDERRAMAR`, `MAX_KALENDERRAMAR`) | Har två kalendrar Ram eller Båda samma dag ritas båda, den andra inuti den första; ordningen är listans och den första är ytterst. Är det fler än två ritas bara de två första. En kalender räknas en gång per dag. **En ram är exakt som förut** (samma element, samma klasser, `data-dagram`); den inre har `data-dagram-inre`, en pixel luft innanför den yttre och en linje på 1 px under 640 px (2 px från 640 px). Appens egen `dagdekor.ram` vinner fortfarande och är en. **Fler än två kalendrar med ram samma dag (tillägg, CP 2026-10-28):** lagerbrickan (`Layers`) visar antalet som inte ritas, "+1" för tre och "+2" för fyra, och ingen bricka ritas med två eller färre. Ramverket räknar det ur samma uppräkning som ramarna (`kalenderRamarAlla`), appen skickar inget. Dagens namn säger det ("1 kalender till med ram" / "1 more calendar with a frame", `ramarEfterText`, `ORD_KALENDERRAMAR`), och dagpanelen och snabbtitten har en rad "Kalendrar med ram" med namn och märke, bara en sådan dag. ⛔ Skickar appen `dekor.lager` en dag då ramverket räknar "+N" gäller ramverkets räkning och appens ritas inte (en utvecklingsvarning, en gång); andra dagar är appens `lager` som förut. `Dagdekor.ramarEfter` sätts av `OpsCalendar`. På en vald dag, där inga ramar ritas, visas ingen "+N", och skickar appen en egen `dekor.ram` listas inga ramar i panelen. Hela dagens knappnamn följer språket (`ORD_OPSCALENDARDAGRUTA`: poster, borta, tillgängliga, lager) Mätt i Chromium i 320, 390, 768 och 1280 px (`check:kalenderramar`): två ramar syns och ligger inuti varandra, siffran, märkena och pillren ligger innanför den innersta, brickorna ovanpå |
| **D. Dagen i appen** (`useKalenderSynlighet().dela(poster)`, `delaPosterPaSynlighet`, `OpsDoldMarke`, `DOLD_RAD_KLASS`) | Appens Dagen ska kunna visa en dags dolda kalendrar på ett tryck, blekta och märkta "Dold", utan att ändra valen. **Vad som är dolt avgörs på ett ställe** (`arPostIDoldKalender`, som `filtreraPoster` och snabbtitten också använder), och **märket och dess ord är en komponent** (`OpsDoldMarke`: "Dold" / "Hidden", ordboken `ORD_OPSDOLDMARKE`). `dela(poster)` ger `{ synliga, dolda }`; appen ritar de dolda med `DOLD_RAD_KLASS` och `<OpsDoldMarke />` när personen tryckt på sin knapp. Bara kalendervalet räknas som dolt (typ, status och appfilter hör till kalenderns verktygsrad) |

⛔ **Vad appen gör efter ompinningen till 0.151.0:**

1. **Reglerna:** lägg `kalendervalsregelfragment("<samlingsnamnet>")` i `firestore.rules` efter `regelfragment()`, och **deploya reglerna innan** klienten mergas.
2. **Källan:** `const valkalla = createKalendervalskalla({ kalla: firestoreKalla, kalenderval: "<samlingsnamnet>" })`, och `kalenderKonto={useMemo(() => valkalla.konto(uid, gruppId), [uid, gruppId])}` på `OpsCalendar`. Samma `konto` till `useKalenderSynlighet` i Idag och Dagen. En app utan Firebase skickar ingenting.
3. **Dagen:** `const syn = useKalenderSynlighet({ minne, kalendrar, konto })`; `const { synliga, dolda } = syn.dela(dagensPoster)`; en knapp ("Visa dolda") sätter appens eget tillstånd `visaDolda`, och med det ritas `dolda` efter `synliga` med `className={DOLD_RAD_KLASS}` och `<OpsDoldMarke />`. Valen ändras inte av knappen.

### Bottenraden göms medan tangentbordet är uppe, och kalendervalens regler kräver medlemskap och har tak (0.152.0)

CP 2026-10-28 (cllp/ops-framework#461, #459). Inget är brytande för en app som bara pinnar om: reglerna blir strängare, och bottenraden försvinner bara när ett textfält har fokus och tangentbordet är uppe.

| Namn | Vad |
|---|---|
| **A. Bottenraden och mikrofonknappen göms medan tangentbordet är uppe** (`OpsBottomNav`, `src/lib/tangentbord.js`) | CP:s skärmbild från iPhone: raden (Idag, Kalender, mikrofonen, Appar, Meny; sedan 0.227.0 heter fliken Verktyg) stod kvar mellan skrivfältet och tangentbordet och tog ungefär 110 px av en skärm där meddelandena fick en sjättedel. Raden göms nu medan **ett textfält har fokus (`input` som tar text, `textarea`, `contenteditable`) OCH `visualViewport` har krympt minst 150 px mot fönstret**. Fokus ensamt räcker inte: en extern tangentbordsenhet ger fokus utan att något krymper, och där syns raden som vanligt. En zoomad sida (`scale` över 1) och en krympt viewport utan fält i fokus gömmer inte heller. Raden kommer tillbaka när fokus lämnar fältet eller viewporten växer igen; byter man fält blinkar den inte till. **Platsen raden reserverar försvinner med den:** medan raden är gömd står `data-ops-tangentbord` på `<html>` och `tokens.css` nollar `--bottom-nav-h` och `--bottom-nav-overhang`, som `main`:s `padding-bottom`, toasten, spelraden, skapa-genvägen, chattens höjd och sifferbubblan räknar med. Ingen app gör något: den som använder `OpsAppShell` eller `OpsBottomNav` får det. ⛔ Safaris egen formulärrad (upp, ned, klar) är webbläsarens och går inte att ta bort från en webbsida. ⛔ (hypotes) En riktig iPhone är inte mätt: iOS krymper `visualViewport` men inte `window.innerHeight`, och det är skillnaden som mäts. Mätt i Chromium med ett `visualViewport` som krymper (`check:skalyta`, avsnitt 47 (5) del f): fyra lägen, röda mot 0.151.0 |
| **B. `kalendervalsregelfragment` kräver medlemskap och har tak** (#459) | Granskningen av lifehub.app#484 mätte två hål i emulatorn: en inloggad person kunde skapa `users/{egen}/kalenderval/{gruppId}` för en grupp hen aldrig varit med i (ett kostnadshål, inget läckage), och nycklarna i `syns`, `visning` och `fore` hade ingen längdgräns (200 nycklar på 1 400 tecken gav ungefär 280 kB i ett dokument). **Skrivning kräver nu `opsArMedlem(gid)`**, ur samma `regelfragment()` som resten (ingen ny parameter: appen skickar redan medlemskapssamlingens namn dit), och **varje nyckel prövas mot `KALENDERVALNYCKEL_FORM`**: bokstäver, siffror, `-`, `_`, `:` och `.`, högst `MAX_KALENDERVALNYCKEL` (80) tecken. Läsning kräver inget medlemskap (en `list` kan inte pröva ett per dokument, och en person som lämnat gruppen läser sitt gamla dokument). `kalenderValDokument` kastar med ett läsbart besked för en nyckel som reglerna skulle neka (`kalenderValOgiltigNyckel`) |

⛔ **Vad appen gör efter ompinningen till 0.152.0:**

1. **Reglerna:** generera `firestore.rules` på nytt (`kalendervalsregelfragment` är samma anrop som förut) och **deploya reglerna** innan en person hinner skriva ett val för en grupp hen lämnat. Ingen kod ändras för medlemskapet så länge appen bara skriver för grupper personen är med i (hypotes: kontrollera i appens prov, särskilt migreringen av de gamla valen som skriver ett dokument per grupp).
2. **Nycklarna:** raderna i `kalendrar` har id som `ical:<id>`, `mina:<id>`, `app:arenden` och gruppens egna. **Kontrollera att varje rad-id följer `KALENDERVALNYCKEL_FORM`** (bokstäver, siffror, `-`, `_`, `:`, `.`, högst 80 tecken); ett id utanför den formen kastar nu vid skrivning i stället för att nekas av reglerna. Ett id från Mitt konto (`ical:<id>`) kommer utifrån, och ramverket känner inte dess form.
3. **Provet som dokumenterade hålet** (lifehub.app `rules/__tests__/kalenderval.test.mjs`, "KÄNT HÅL"): blir rött vid ompinningen och ska **vändas till `assertFails`** (rubriken tas bort), inte tas bort.

### Tak för egna kalendrar och kalenderposter, och småsakerna ur QA-svepet (0.153.0)

CP:s nattplan 2026-10-28 (lifehub.app#486, spår 1): cllp/ops-framework#463 och #460. Inget är brytande för en app som bara pinnar om, med ett undantag som är en ordning och inte en kodändring: **reglerna ska vara deployade när klienten börjar skriva textfiler med kodning** (punkt D).

| Namn | Vad |
|---|---|
| **A. Tak för `users/{uid}/minaKalendrar` och `kalenderposter`** (#463, `kalenderregelfragment`) | Se raden för `kalenderregelfragment`. Reglerna är röda utan ändringen i emulatorn (`rules/__tests__/kalendertak.test.mjs`) och släpper in varje dokument ramverket själv skriver. **Ingen låses ute:** id:t prövas bara vid `create`, fält som saknas prövas inte, och läsvägen läker (`lasMinKalender`, `lasKalenderpost`) så att en rad med ett fält reglerna nu nekar går att skriva om. **Mätning i produktion innan reglerna deployas:** `node web/node_modules/ops-framework/scripts/mat-kalenderdokument.mjs --projekt <projekt-id>` (bara läsning, kör Grok). Noll NYA avvikelser (slutkod 0) betyder att inget blir nytt nekat; det som reglerna i produktion redan nekade (till exempel ett fält `id` som en server skrev) skrivs ut med antal och fältnamn och ger inte kod 1 (0.155.0, #467). Skriptet använder `kalenderformFel`, som provas mot emulatorn mot reglerna så att mätningen och regeln inte kan säga olika |
| **B. Toast med åtgärd** (#460 punkt 1, `useOpsToast().show({ atgard })`) | Se raden för `useOpsToast`. Appen kan ta bort `AngraBesked.jsx` (regel 2: en sanning) och visa "Händelsen är borttagen" med Ångra som en toast |
| **C. Tryckytor och chevron på listrader** (#460 punkt 2, `check:tryckytor`) | `OpsButton` `sm` är 44 px hög under `md` (32 från `md`, som förut); titelknappen på en rad med en källa (`RadLank`) är 44 px hög under `md`; filbilagans länk är minst 44 px; chevronen på `OpsEventList` ligger inte längre över ett ärendenummer eller över en lång titel (datumraden reserverar alltid chevronens plats, och titeln gör det när den börjar högst upp i kortet). Ärendenumret är en länk i löptext (`<span><a>`) och mäts därför inte som en egen kontroll; det är inte en större tryckyta, se frågan i PR-texten. ⛔ **Raderna med titeln som knapp är 24 px högre på telefon** (mätt: 96 till 120 px och 60 till 84 px). Mätt före och efter med `check:tryckytor --dist` |
| **D. Textfil i Biblioteket** (#460 punkt 3) | `lagringsContentType("text/plain")` är `text/plain; charset=utf-8` och används vid uppladdning; **Storage-regeln släpper in båda formerna** (`filContentTypeMonster`), och Firestore-regeln för posten är orörd (postens `fil.mime` är `text/plain`). `OpsBibliotek` tar `hamtaFil` och visar textfilen som text, och postens taggar ritas i detaljen. Se raden för `OpsBibliotek`. ⛔ **Ordningen är en regeldeploy före klienten:** en ny klient mot GAMLA Storage-regler får en textfil nekad (andra filer påverkas inte), en äldre klient mot de nya reglerna fungerar som förut. Mätt i emulatorn, `rules/__tests__/lagring-bibliotek.test.mjs` |
| **E. Spara och Avbryt döljs när formuläret är klart** (#460 punkt 4) | `useSkapaPanelKlar(klar)` (och `useSkapaPanelStatus(vantar, text)`, som nu också är exporterad) säger till `OpsSkapaPanel` att formuläret sparat och ritar ett kvitto ("Lägg in en till"). Panelen döljer då hela knappraden; `Tillbaka` högst upp och kvittots egna val finns kvar, och knapparna kommer tillbaka när formuläret rapporterar `false`. Gäller Nytt ärende i appen: anropa `useSkapaPanelKlar(kvittoLage)` i formuläret |
| **F. Skalets val göms under kvittot** (0.167.0, cllp/lifehub.app#538) | `DoljNarKlar` gömmer sina barn medan panelens formulär rapporterat klart, och `SkapaPanelArKlarKontext` bär samma sanningsvärde (`false` utanför en panel). Skalet lägger typvalet, "Kräv svar", "Blockerar" och tilläggen i `DoljNarKlar` |
| **F. "Nytt sedan sist" jämförs mot när samtalet öppnades** (#460 punkt 6) | Avdelaren står bara före ett meddelande som FANNS när samtalet öppnades och kom efter läsmärket. Ett svar som kommer medan samtalet är öppet är nytt nu, inte nytt sedan sist: i en helt nystartad tråd hamnade avdelaren före agentens första svar. Gränsen är det senaste meddelandet i första laddningen; en tom första laddning ger ingen avdelare |
| **G. Teckenräknare i `OpsKommentarer`** (#460 punkt 7) | Se raden för `OpsKommentarer` |

⛔ **Vad appen gör efter ompinningen till 0.153.0:**

1. **Mät först (Grok, bara läsning):** `node web/node_modules/ops-framework/scripts/mat-kalenderdokument.mjs --projekt <projekt-id>`. Slutkod 0, alltså inget NYTT nekat, också `id`, innan reglerna deployas. Det som reglerna i produktion redan nekade före 0.153.0 (okända fält, `namn`, `farg`, `kalenderId`, `titel`, `heldag`, `start`, `slut`, `tidsordning`) står i utskriften som en egen rad med antal och fältnamn och ger inte kod 1 (0.155.0, #467); `stor` står i utskriften och ger inte kod 1.
2. **Reglerna:** generera `firestore.rules` och `storage.rules` på nytt (samma anrop) och **deploya reglerna innan** klienten mergas.
3. **Läsningen:** byt `validateMinaKalendrar` mot `lasMinaKalendrar` och `byggKalenderpost` mot `lasKalenderpost` där raderna läses ur databasen (`byggKalenderlasning`).
4. **Toasten:** ta bort `AngraBesked.jsx` och använd `useOpsToast().show({ title, atgard: { etikett: "Ångra", onKlick } })`, med `beskrivning` om appen har en annan väg till samma åtgärd att nämna för skärmläsaren.
5. **Biblioteket:** skicka `hamtaFil={(sokvag) => lagring.hamta(sokvag)}` till `OpsBibliotek`.
6. **Nytt ärende:** anropa `useSkapaPanelKlar(kvittoLage)` i formuläret.
7. **Taket i `check:layout`** (tryckyta 37, överlapp 1) sänks i den PR som ompinnar: mät först, sänk till det uppmätta.

### Dela en egen kalender, bara läsning (0.154.0, cllp/lifehub.app#485)

CP 2026-10-28: "Vill att man skall kunna dela den ordentligt, inte bara upptagen. Och med samma principer som bibliotek mm." En kalender som delats kan bara **läsas** av den som fått den; ägaren skriver. Agentens tidssökning (#479, bara start och slut, aldrig rubriker) är en annan väg och rörs inte.

En delning är en rad i appens samling, `<kalenderdelningar>/{ägare}|{kalender}|person~{uid}` eller `{ägare}|{kalender}|grupp`, med fälten `agare`, `kalenderId` och `person` eller `groupId`. Kalendern och posterna får inga nya fält. Att sluta dela är att ta bort raden. ⛔ En kalender delas med **högst en grupp** och hur många personer som helst: en gruppmedlem kan annars inte fråga efter delningarna (mätt i emulatorn, se `lib/kalenderdelning.js`). En läsning av en delad post gör högst sju av Firestores tio dokumentanrop (kalendern sex). ⛔ **Delningen stängs av sig själv** när kalendern arkiveras (posterna läses inte längre; kalenderns dokument går att läsa så att raden försvinner i stället för att läsningen faller), när ägaren lämnar gruppen (gruppens delning) och för ett medlemskap med typen agent.

| Namn | Vad |
|---|---|
| `kalenderdelningId`, `byggKalenderdelning`, `lasKalenderdelningar`, `kalendermottagare`, `KALENDERDELNINGFALT`, `KALENDERDELNING_AVGRANSARE`, `KALENDERDELNING_PERSON`, `KALENDERDELNING_GRUPP`, `DELNINGSUID_FORM`, `MAX_DELNINGSGRUPP` | Raden och dess nyckel, härledd ur fälten som ett medlemskap (`medlemskapsId`). `byggKalenderdelning({ agare, kalenderId, person })` eller `{ ..., groupId }` kastar på allt reglerna nekar: exakt en mottagare, ingen delning med sig själv, ett uid utan avgränsare. `kalendermottagare(d)` ger `{ person }` eller `{ grupp }` |
| `delningarAvKalender` | Ägarens delningar av en kalender, gruppen först |
| `deladeKalendrar(delningar, { uid, groupId, medlemmar? })` | Med `medlemmar` (gruppens aktiva uid) kommer en grupps delning från någon som lämnat gruppen inte med: reglerna läser den inte längre. Mottagarens kalendrar i den aktiva gruppen: de som delats med henne (i varje grupp, som Mina kalendrar) och med den aktiva gruppen (bara där). En gång per kalender, med `via` (`person`, `grupp` eller båda), och aldrig ägarens egna |
| `deladKalenderRadId`, `deladKalenderTillVal`, `ORD_KALENDERDELNING` | ⛔ En arkiverad kalender ger `null` (den delas inte längre). Raden i listan Kalendrar: `delad:<ägare>:<kalender>` (en stabil hash när den blir längre än kalendervalens nyckelform), sektionen "Delade med mig" och märket "Delad av Anna. Bara läsning". Samma växel och samma visning (Händelser, Ram, Båda) som varje annan kalender, och att dölja den sparas som för de andra |
| `deladPostTillRad`, `deladPostTillHandelse`, `deladPostHandelseId`, `deladPostUrHandelseId`, `DELADPOST_HANDELSEPREFIX` (`deladpost~`) | En post i en delad kalender som rad i `OpsCalendar` och som `HandelseVy`, med ett `handelseId` som aldrig liknar en egen posts (`post~`) |
| `panelForDeladPost(handelseId, props)`, `DELADPOST_UTAN_PROPS` | Panelens props för en händelse: oförändrade för en egen, och för en delad post utan Ändra, Flytta, Dela och appens egna åtgärder (`onRedigera`, `flyttmal`, `onFlytta`, `onDela`, `delningar`, `onAterkalla`, `onMejlaLank`, `delningGruppdel`, `atgarder`, `knapprad`). "Kopiera till" står kvar. Appen ger `OpsHandelsePanel` sina props genom den |
| `createKalenderkalla({ ..., kalenderdelningar })` | `delningar(ägare)`, `dela(ägare, kalenderId, { person } \| { grupp })` (att dela med en annan grupp byter gruppen), `slutaDela(ägare, delningId)` (en rad som redan är borta är `{ borttagen: false }`, en annans kastar), `deladeMedMig(uid, { groupId })`, `deladKalender(ägare, kalenderId)`, `deladePoster(ägare, kalenderId)` och `deladeVagar(ägare, kalenderId)` (sökvägen och frågan för en live-läsning). ⛔ Frågan efter posterna begränsar `kalenderId`: utan den kan reglerna inte bevisa delningen och nekar |
| `OpsKalendrar delning` | `{ delningar, grupp?, personer?, namnFor?, onDela(kalenderId, mottagare), onSlutaDela(delning) }`. Varje egen kalender får knappen Dela och raden "Delas med 2" under namnet. Utan den är vyn som förut |
| `KalenderDelning`, `ORD_KALENDERDELNINGSDIALOG` | Dialogen Dela: först vem kalendern delas med, med Sluta dela per rad (tomt: "Delas inte med någon."), sedan Dela med gruppen (ett tryck; "i stället" när en annan grupp har den) och Dela med en person (väljare och knapp). Varje knapp väntar på sitt löfte och ett fel står i dialogen |
| `kalenderregelfragment({ kalenderdelningar })` | Se raden för fragmentet nedan. Utan namnet är texten byte för byte 0.153.0:s |

⛔ **Vad appen gör efter ompinningen till 0.154.0:** reglerna med `kalenderdelningar` genereras och **deployas före** klienten; källan får samlingsnamnet; `OpsKalendrar` får `delning`; mottagarens kalender lägger till raderna och posterna ur `deladeKalendrar`, `deladKalenderTillVal` och `deladPostTillRad` och sektionen "Delade med mig"; panelen öppnar en delad post utan åtgärder. Stegen i ordning står i CHANGELOG 0.154.0.

### Händelsepanelen (0.40.0, #214)

CP 2026-10-01: "Vi behöver en händelsepanel. Så man navigerar dit från kalender och från idag. Händelsepanelen skall ha en tillbaka knapp. Kolla SessionStudio." En händelse har en egen sida: `OpsHandelsePanel` ritar den i SS ordning (Tillbaka, titel med status, typrad, ruta med datum, tid och plats, beskrivning, svar), och skalet äger adressen och Tillbaka.

| Namn | Vad |
|---|---|
| `OpsHandelsePanel` | `{ handelse, laddar?, onTillbaka, svar?, kommentarer?, filer?, onRedigera?, redigeraEtikett?, atgarder?, statusWords, sprak? }`. `handelse` är `{ id, titel, datum, slutDatum?, tid?, slutTid?, heldag?, typ?: { namn, ikon?, slag? }, status?, kalender?: { namn, farg }, grupp?, plats?, beskrivning?, kravSvar?, skapadAv?, skapad?, ursprung?, bilaga? }`: de fält ramverket redan läser på en händelse plus det appen löst upp till ord. Bara det händelsen har ritas. `kravSvar` utan `svar` kastar. `handelse={null}` skriver "Händelsen finns inte" och `laddar` en väntan, båda med Tillbaka ⛔ **(0.121.0, lifehub.app#366) `filer`:** händelsens filer, normalt appens `<OpsHandelsefiler>` med sin källa. Ritas efter bilagan och före svaren, och bara när appen skickar den. Sektionen har sin egen rubrik. Den singulära `bilaga` står kvar tills appen migrerat den (beslut 0002, steg 3). (0.125.0, lifehub.app#377) **Delade länkar:** `delningar`, `onDela` och `onAterkalla` (alla tre eller inga) ritar sektionen "Delade länkar" med knappen Dela. Varje aktiv länk står med sin FULLA adress som text (`url`), sin rättighet, om den har kod och när den går ut, med Kopiera (`navigator.clipboard`, med reserv: texten markeras och raden säger att den ska kopieras för hand; en statusrad med `role="status"` säger Kopierad), Skicka till mejl (0.201.0) och Dra tillbaka (raden försvinner först när servern sagt ja). Utan länkar står en rad som säger det. Dela öppnar en ruta med giltighet (1, 7 eller 30 dagar, förval 30 sedan 0.201.0; förut Ingen gräns), en valfri kod och adressen (`/g/<grupp>/event/<händelse>`, föreslagen ur gruppens och händelsens namn och ändringsbar). Se [Delning](#delning-av-en-händelse-eller-en-biblioteksfil-01190-och-01250) |
| `OpsAppShell handelsepanel={{ rita, adress? }}` | `rita({ id, onTillbaka })` ritar panelen ur appens egen källa. Skalet lägger `?handelse=<id>` i adressen (`pushState`), håller appens vy monterad men dold, och Tillbaka (knappen och webbläsarens) återställer den: kalenderns månad och valda dagar, Idags flik, filter och rullning. En omladdning på adressen öppnar samma panel |
| `handelseId` på `OpsEventList`s rader och `OpsCalendar`s poster | Raden är en länk till `?handelse=<id>` och ett tryck var som helst på kortet öppnar panelen, medan åtgärden, utfällningen och länken på kortet tar sina egna tryck. I kalendern gäller det dagpanelens rader och snabbtitten. Bara på de poster som ÄR händelser. Utan `handelsepanel` på skalet och utan `onOppnaHandelse` kastar listan och kalendern |
| `skapadAv`, `skapad` och `ursprung` på `OpsHandelsePanel` (0.43.0, #224) | **Vem och var, samma rad som i listan** (`Ursprungsrad`, en komponent för båda): "Skapad av Namn, 29 sep 09:12, i Ekonomi" under typraden, med agentens robot och länken tillbaka till modulens post. Etiketterna och `onNavigate` som i listan. Saknas både skapare och ursprung ritas ingen rad |
| `bilaga` på `OpsHandelsePanel` (0.45.0, #221) | **En bild eller ett dokument, som ett ärendes.** Samma form som `OpsFilePicker` ger (`{ dataUrl, namn, typ, tecken, bredd?, hojd? }`). En bild visas och är en länk till sig själv i full storlek; annat är en nedladdningslänk med namn och ungefärlig storlek, ingen inbäddad PDF. `bilagaEtikett` (förval "Bilaga") är rubriken. En bilaga utan `dataUrl` kastar i stället för att tyst se ut som ingen bilaga; skicka `null` när det inte finns någon. ⛔ Lagringen och taket är appens: `maxChars` på `OpsFilePicker` ska ligga med marginal under Firestores dokumentgräns (1 048 576 byte), bolag-ops använder 700 000 tecken som för ärenden. Ska bilagorna bli många eller stora är svaret en fillagring, inte ett högre tak |
| `onRedigera` på `OpsHandelsePanel` (0.40.0) | **Pennan, som SS.** En ikonknapp (Lucide `Pencil`, `aria-label` och `title` "Redigera", 44 px under `md`) i titelraden, till höger om titeln och statusen, före appens `atgarder`. Ritas **bara** när appen ger funktionen: appen avgör vem som får ändra, så den som inte får ser ingen knapp som nekas. Normalt `() => oppna("handelse", { id })` ur `useOppnaSkapa()`. En `onRedigera` som inte är en funktion kastar. Ramverket känner varken regeln eller datan |
| `flyttmal` och `onFlytta` på `OpsHandelsePanel` (0.123.0, cllp/lifehub.app#371) | **"Flytta till kalender"** under informationsrutan, bara när `flyttmal` (ur `flyttmal()`) har minst ett val. Ett byte (`atgard: "byt"`) sker direkt. En post till en gruppens kalender (`konvertera`) frågar först: "{titel} blir en händelse i {grupp}, i kalendern {kalender}. Gruppens medlemmar ser den då. Den tas bort från din egen kalender." `onFlytta(mal)` anropar appens serveranrop efter `atgard` och får navigera efteråt; kastar den visas orsaken (`role="alert"`) och rutan står kvar, och ett dubbeltryck skickar en flytt. Val utan `onFlytta` kastar (en död knapp). Texterna: `flyttaEtikett`, `flyttaMinaRubrik`, `bekraftaTitel`, `bekraftaText`, `bekraftaKnapp`, `avbrytEtikett`, `stangEtikett`, `flyttFelEtikett`. **Pennan för en post** är samma `onRedigera`: appen ger den bara för ägaren, och `oppna("handelse", { id: postHandelseId(post.id) })` öppnar formuläret i redigeringsläge för en post (väljaren har bara mina kalendrar, ingen typ, "Blockerar tillgänglighet" ifylld ur `HandelseRedigering.blockerar`) |
| `useOppnaSkapa()("handelse", { id })` och `skapa.handelse.redigera` (0.40.0) | **Skapa-panelen i redigeringsläge.** `redigera` är en HOOK `(id) => { laddar, finns, fel?, typ?, kalenderId?, kravSvar? }` som läser händelsen ur appens egen källa. Skalet anropar den i en egen komponent, väntar tills händelsen är läst (en väntan, ett läsfel med databasens text och "Händelsen finns inte" ser olika ut, alla med Tillbaka), fyller i sina EGNA val (typ, kalender, "Kräv svar") ur svaret och ritar DÄREFTER formuläret, som får `redigera: <id>` och själv läser och sparar. Rubriken är `redigeraHandelseEtikett` (förval "Redigera händelse"), adressen `?skapa=handelse&redigera=<id>` (en omladdning öppnar samma panel), Tillbaka och webbläsarens bakåt går tillbaka till det man kom från (händelsepanelen, som då visar den ändrade händelsen). Mina kalendrar erbjuds inte som mål: att flytta en händelse till en egen kalender gör den till en annan sorts rad. När formuläret väl ritats byts det aldrig ut, också om händelsen försvinner ur en levande läsning medan man skriver. Utan `redigera` kastar `oppna("handelse", { id })`, och ett `id` till något annat än händelsen eller tillsammans med `datum` kastar |
| `FALT_BORT` (0.40.0) | Värdet som säger "ta bort fältet" i en `update`: `update("handelser", id, { text: FALT_BORT })`. Kontraktet slog bara samman, så ett utelämnat fält blev kvar och `""` är ett annat värde än "saknas" (appens regler avvisar `slutDatum: ""`). Firestore: `deleteField()` (kräver `deleteField` i den sdk som skickas in, annars kastar adaptern), minnet tar bort nyckeln, Postgres skriver `NULL`, HTTP skickar `null` i PATCH-kroppen. Också i `batch`. En symbol, så att ingen text en användare skriver kan bli en borttagning
| `useOppnaHandelse()`, `handelseHref(id)`, `HANDELSEPARAM` | För en egen yta (en länk i inkorgen, ett sökresultat): `oppna(id)` gör samma sak som en rad, `handelseHref` ger adressen |

⛔ **Appen skickar `handelseId` på händelserna och ritar `OpsSvar` som `svar`**, se "Att göra i appen" i CHANGELOG 0.40.0. Idag-radens utfällning (chevronen) finns kvar för en rad som fortfarande skickar `details`, men SS har ingen utfällning: skicka inte `details` för en händelse som har en panel.

### En rad, en panel (0.145.0, cllp/ops-framework#446)

CP 2026-10-25, med en skärmbild av kalenderns dagruta: "Varför kan man inte dela alla händelser? Och alla kalenderhändelser eller idag-listor kan man inte trycka på. Har inget id. Är det inte bättre att det är likadant för allt?" Varje rad i Kalender och Idag med en **källa** i appens manifest går att trycka på och öppnas i SAMMA panel: rubrik, när och "Från <källa>" överst, källans knappar och Dela längst ned, på samma ställe på varje rad. Ramverket äger id-formen, panelen och knappradens plats; appen äger källorna och deras knappar och vet vad Ekonomi eller GitHub är.

| Namn | Vad |
|---|---|
| `byggRadId(kalla, id)`, `lasRadId(radId)` | Radens id har formen `<källa>:<id>`. `byggRadId("ekonomi", "kundfaktura:114")` ger `"ekonomi:kundfaktura:114"`; `lasRadId` ger `{ kalla, id }` (källan är allt före FÖRSTA kolonet, så appens eget id får ha kolon) eller `null` för ett id utan formen, som då är en rad utan källa. `byggRadId` kastar på en källa med kolon eller blanksteg och på ett tomt id. Källans namn är bokstäver, siffror, bindestreck och understreck |
| `radkallor` på `OpsAppShell` (och på `OpsCalendar`, `OpsEventList`) | **Manifestet**: `{ [källa]: { etikett, atgarder?: (rad) => [{ id, etikett, ikon?, onClick \| href, nyFlik? }], dela?: (rad) => { onClick \| href } \| { skal, istallet? } } }`. Nyckeln är samma ord som står före kolonet i radens id. `etikett` är källans namn i appens ord och står i "Från <etikett>"; en text, eller en funktion av raden (`(rad) => rad.kalenderNamn`) när Apple och Google ligger under samma källa. **Funktioner av raden** (samma objekt appen skickade: en `CalendarEntry` eller en `OpsEvent`), eftersom knapparna beror på raden, och **data och inga noder**, så att ramverket ritar knappen och knappradens plats inte kan glida isär mellan källor. Exakt en av `onClick` och `href` per knapp; ger `onClick` ett löfte väntar knappen synligt. Skickas EN gång på skalet; en yta kan ta egen `radkallor`, som går före. Ett trasigt manifest (en källa utan etikett, en knapp utan åtgärd, en dubblerad knapp-id, en adress som kör kod) kastar där det tas emot. Utelämnat beter sig varje rad som förut |
| `Dela` på varje rad | `dela(rad)` svarar alltid: en knapp (`{ onClick \| href }`) eller ett skäl (`{ skal, istallet? }`). Med ett skäl ritas **ingen död knapp**: skälet står i klartext ovanför knapparna, "Går inte att dela: <skal>. Gör så här i stället: <istallet>". Saknas `dela` i källan står ramverkets förvalda skäl ("Den här raden går inte att dela härifrån ännu."): Dela är aldrig en tyst frånvaro. Dela står alltid SIST i knappraden |
| `OpsRadPanel` | `{ rad, form: "kalender" \| "idag", radkallor, onStang, statusWords?, sprak? }`. Panelen ÄR `OpsHandelsePanel` i en dialog över kalendern eller listan (som `OpsExternPanel`, så att urval, månad, filter och rullning står kvar och Tillbaka lämnar dem som de var), med raden som en `HandelseVy`: titel, dag och spann ur en kalenderpost (`date`, `endDate`, `allDay`), `not` som typ, kalendern, statusen när den har ett ord och utfällningens innehåll (`details`) som panelens text; för en rad i Idag står `when` och `deadline` som "När" (`HandelseVy.nar`). Appen ritar den normalt inte själv: kalendern och listan gör det |
| `knapprad` på `OpsHandelsePanel` | `{ atgarder, dela }` ur `losKnapprad`. Raden är panelens SISTA element och sticker fast i botten av ytan som rullar, så en kort och en lång panel har knapparna på samma ställe. Utelämnad ritas ingen rad: händelsepanelen är som förut. `OpsExternPanel` (läspanelen för en post från Apple eller Google) får samma rad ur manifestet när postens id har en källa, med Kopiera till… kvar. Orden: `knappradEtikett`, `delaEtikett`, `delaSkalForord`, `delaIstalletForord`, `delaStandardSkal` |
| `nar` på `HandelseVy` | När, i appens ord, för en rad som inte har ett riktigt datum. Står i informationsrutan i stället för "Datum ej satt" när `datum` saknas |

⛔ **Vilka rader som får panelen.** En rad med `handelseId` har sin händelsepanel (`?handelse=<id>`) och en post med `extern` sin läspanel (`OpsExternPanel`); ett id som råkar börja med en källa i manifestet ändrar inte det. En rad vars id inte har formen, eller vars källa manifestet inte känner, är text som förut. En rad i Idag behåller sin utfällning (chevronen): panelen visar samma innehåll men tar inte bort något sätt att läsa raden.

⛔ **Länkbarhet (`?rad=<id>` som en omladdning öppnar) ingår inte i 0.145.0.** Id:t är formen som gör det möjligt, men en omladdning har bara id:t och ramverket har inte raden: det kräver att appen kan slå upp en rad på id (`hamta`), och det är ett eget beslut.

### En panel öppnas av ett tryck, och knappraden säger vad som gick fel (0.147.0, cllp/ops-framework#451)

Två fel som lifehub.app fann när Klar kopplades till panelen för en påminnelse, och som gjorde att Klar fick tas bort ur appens panel tills de var lagade.

| Namn | Vad |
|---|---|
| En panel öppnas bara av ett tryck | `OpsEventList` och `OpsCalendar` slår upp den öppna raden i listan vid varje ritning. Försvinner raden (avbockad) stängs panelen **och id:t glöms**, så en rad som kommer tillbaka (under Avklarat) inte öppnar någon panel av sig själv. Samma sak för läspanelen av en post från Apple eller Google |
| Åtgärder som ger ett löfte | En `onClick` i knappraden (`Atgard`) som ger ett löfte: knappen **väntar** synligt (`OpsButton`, med `pagarEtikett` som verb, "Bockar av…"); **panelen stängs** när löftet lyckas; när det **avslås** står texten ur avslaget i en `role="alert"` ovanför knapparna, på samma ställe som skälet till att Dela saknas, och panelen står kvar med knappen tryckbar igen. Ett avslag utan text ger `atgardFelEtikett` ("Det gick inte."). En åtgärd som inte ger ett löfte gör något direkt och stänger ingenting; en `href` är en länk. Dela får samma fel och väntläge men stänger inte |
| `pagarEtikett` på `Atgard` | Valfri. Verbet i pågående form medan löftet väntar. En tom text kastar där manifestet tas emot |

⛔ **Appen behöver inte längre sätta ett eget fel för en åtgärd i panelen.** Ger `onClick` ett löfte som avslås med en text visar knappraden den. Appens egen banderoll i vyn ligger bakom panelens dialog och syns inte där.

⛔ **Avslås löftet efter att panelen redan stängts** (appen tog bort raden medan det väntade) finns ingen ruta att skriva felet i, och då släpps avslaget vidare som förut (`unhandledrejection`) i stället för att sväljas.

### ⛔ Vad som går att ändra utan en release, och vad som inte gör det

Det här är **produktlöftet**, och det står skrivet för att det annars blir ett
antagande. Beslut av CP 2026-09-26 (väg A i [#111](https://github.com/cllp/ops-framework/issues/111)).

| I inställningsvyn, utan release | Kräver en release |
|---|---|
| lägga till en kategori | en ny **sort med egna fält**, som ett kvittos belopp och moms |
| döpa om, på båda språken | ny **routing**, alltså vart en post tar vägen efteråt |
| skriva om **hjälptexterna**, på båda språken | ny **validering** utöver de fält som redan finns |
| byta palettplats och ikon | en ny **textnyckel**, alltså en text ingen vy ritar än |
| ändra ordning och fas | |
| arkivera och ta fram igen | |

Väg B, alltså deklarativa fältkrav i katalogen, är uppskjuten och inte
avfärdad. Den läggs till **additivt** som ett valfritt `falt` när ett andra
behov faktiskt finns. Skälet att vänta är mätt: en ny sort har tillkommit en
gång i år, och ett schemaspråk byggt för ett behov som inte uppstått kostar
varje gång något annat ska ändras.

| `kopplaBeteenden`, `beteendet` | katalogen, hanterarna | **gränsen för det dynamiska, väg A** (beslut CP 2026-09-26, #111): katalogen bär DATA, koden bär BETEENDE, och kopplingen vaktas åt BÅDA håll vid uppstart. ⛔ En kategori utan hanterare ritas, går att välja och gör sedan ingenting: exakt felet i cllp/bolag-ops#144, där sorten `bugg` aldrig blev ett ärende och ingenting blev rött. ⛔ En hanterare utan kategori är död kod som ser levande ut. ⛔ En ARKIVERAD kategori kräver också en hanterare: gamla rader ska ritas och räknas som förut. ⛔ Samlar alla fel i ett meddelande, till skillnad från `validateKatalog` som kastar på det första: här är felet en lista mot en annan lista. ⛔ `beteendet` svarar `null` och kastar aldrig, eftersom den körs i en vy |
| `createConfigLog`, `byggKonfigandring`, `beskrivKonfigandring`, `KONFIGHANDELSER`, `KONFIGLOGGFALT` | `append` | **ändringsloggen för konfiguration.** ⛔ **`groupId` krävs på varje rad (0.39.0, #188)**: katalogen är gruppens, och en loggrad utan grupp kan inte skyddas av gruppens regler, så en admin i en annan grupp fick katalogen sparad och loggraden nekad. `KONFIGLOGGFALT` är fältlistan som regelfragmentet härleder sin `hasOnly` ur. ⛔ **Kategorin heter `kategori` i raden och inte `id` (0.39.0)**: datakällan tar `id` som dokumentets nyckel, så ett kategori-id som `id` gjorde att varje ändring av samma kategori blev en uppdatering av en stängd logg och nekades tyst. Gamla rader läses vidare. ⛔ Egen logg och inte aktivitetsloggen: den senare säger vad ett JOBB gjorde, den här vad en MÄNNISKA gjorde i en vy, och de två frågorna ställs vid olika tillfällen. ⛔ `fore` KRÄVS för allt utom en nytillagd: en rad utan det svarar inte på vad som stod förut, och då är loggen en notis och inte ett spår. ⛔ `skriv` kastar aldrig, den svarar `{ ok, fel, orsak }`, och `orsak` skiljer `utkast` (programfel) från `skrivning` (drift). En logg som kan sänka det den loggar är värre än ingen logg. ⛔ `beskrivKonfigandring` bygger meningen ur RADEN och inte ur dagens katalog, annars skriver den om historien: "Ärenden döptes om till Ärenden" |
| `OpsKatalogInstallning` | `kategorier`, `ikoner`, `onSpara`, `onArkivera`, `groupId` | **inställningsvyn för en katalog.** ⛔ ARKIVERAR, RADERAR ALDRIG: en raderad kategori lämnar varje rad som pekar på den utan kategori, och de raderna blir omöjliga att filtrera och räkna långt efter att någon tryckt. Arkiverad går att ta fram igen, alltså är det det enda ångrbara alternativet. ⛔ `kanAndra` kommer ur rollerna, och vyn SÄGER att den inte är låset: den som vill skriva ändå öppnar konsolen, det riktiga låset är Firestore-reglerna. ⛔ **Ett namn räcker (0.130.0, CP 2026-10-20: "Ett formulär värre än att gå till passpolisen").** Nyckeln frågas aldrig efter: id härleds ur namnet när en NY kategori sparas (`harledKategoriId`: gemener, å ä ö till a o, bindestreck, `-2` om det krockar, arkiverade räknas), och ett id som finns ändras aldrig av en omdöpning. Det engelska namnet och alla texter är valfria och ligger bakom raden "Fler texter (valfritt)", stängd som förval; har kategorin något ifyllt står antalet på raden också stängd. Ikonen har ett förval. En text med bara engelska vägras med textens namn i stället för att tappas tyst. `onSpara` får ge ett löfte: Spara väntar, formuläret stängs när det är klart och ett avslag står i banderollen. Ingen ny prop, men en app som fyllde i fältet Nyckel i ett eget prov behöver ta bort det. ⛔ Färgen väljs som PLATS och det finns ingen ruta att skriva en hex i. ⛔ Vyn skriver inte själv: `onSpara` och `onArkivera` kommer utifrån, som datakällan. ⛔ `groupId` KRÄVS (0.33.0, #162): den aktiva gruppens id, och varje ny eller ändrad kategori byggs med det. Utan det vägrar vyn monteras, eftersom en kategori utan grupp delas av alla grupper i samlingen. ⛔ Byts `groupId` stängs ett öppet utkast i samma rendering: före 0.33.0 stod den förra gruppens kategori kvar i formuläret, och Spara skrev in den i den nya gruppens katalog (`check-skalyta` avsnitt 28). Ge `onSpara` till katalogkällans `spara`, som skriver med `katalognyckel`. ⛔ `rubrik` SYNS (0.44.0, bolag-ops#507) som en rubrik på nivå 2 överst i sektionen, och sektionen bär den som namn; före 0.44.0 var den bara listans namn för skärmläsaren, och fyra kataloger på samma sida stod utan rubriker. `OpsModulTyper`s rubrik är också nivå 2. ⛔ I en panel i `OpsInstallningar` (0.69.0) blir rubriken en nivå under panelens, och är den samma som panelens ritas den inte alls. ⛔ Utan `ikonRitare` ritas ingen ikon, aldrig ikonens nyckel som text |
| `createCatalogSource` | `source`, `collection`, `groupId` | **Firestore är sanningen, repot bär standardvärdena.** ⛔ `collection` kommer utifrån: det är raden som gör en framtida kund till ett eget projekt utan att datamodellen ändras. ⛔ `groupId` KRÄVS (#162, väg C i [#160](https://github.com/cllp/ops-framework/issues/160)): katalogen är EN GRUPPS EGEN, samma mönster som `gruppkalla.js`, och varje fråga är `where: { groupId }`. ⛔ `groupId: null` (0.29.0, "ogrupperad, hela samlingen") FINNS INTE sedan 0.33.0: det läste allas rader och skrev rader utan grupp, utan slut inbyggt. ⛔ **`overgang: true`** ersätter det, TILLSAMMANS med appens groupId, för en app vars samling har rader från före #162: hela samlingen läses (en rad utan fält går inte att fråga efter), raderna utan grupp räknas som den här gruppens, andra gruppers rader faller bort, `spara` vägras och `seeda` gör ingenting. Det slutar fungera när katalogreglerna är ute, eftersom de nekar en fråga utan grupp, och det är avsiktligt: ordningen står i CHANGELOG 0.33.0. ⛔ `las()` KASTAR ALDRIG, den svarar `{ kategorier, kalla, fel, utanGrupp }`. `kalla` skiljer `databas` från `reserv`, så en banderoll går att visa, och reserven bär källans `groupId`. `utanGrupp` är antalet rader utan grupp i det som lästes, ALLTID med och 0 när övergången är klar. Utan `overgang` gör en rad utan grupp läsningen till reserven, med felet "groupId krävs", i stället för att tyst hamna i någon grupp. ⛔ En TOM samling är `databas` och inte `reserv`: läget före seedningen, FÖR DEN HÄR GRUPPEN. ⛔ `seeda()` rör aldrig en samling som har värden FÖR DEN HÄR GRUPPEN, och svarar med VAD som hände. ⛔ **`spara(kategori)` (0.33.0) är den enda skrivvägen**: bygger raden med källans `groupId` och skriver med `katalognyckel(groupId, id)`. Före 0.33.0 fanns ingen, och appen skrev `source.create(samling, kategori)` med kategorins `id` som nyckel, alltså samma dokument för två gruppers "uppgift". En kategori som bär en ANNAN grupps groupId kastar i stället för att flyttas tyst. ⛔ Standardvärdena (`standard`) HAR INGET groupId och valideras med `grupp: false`: de är mallen, gruppen äger sin kopia först efter seedning |
| `katalognyckel`, `gruppensRader` | `groupId`, `id` / råa rader, `{ groupId, overgang? }` | **nyckeln och tolkningen av en lagrad rad (0.33.0), i båda ingångarna.** `katalognyckel(groupId, id)` ger `groupId|id`, samma form som `medlemskapsId`, och kastar på en del som inte har id-formen. Katalogkällan, `skapaGrupp`, bakfyllnaden och en app som skriver själv använder samma funktion, och regelfragmentet låser formen. `gruppensRader(rader, { groupId, overgang })` är den ENDA platsen som tolkar en lagrad rad: den egna gruppens rader packas upp till rent `id`, en annan grupps faller bort, en rad utan grupp stämplas med gruppen under `overgang` och lämnas annars orörd så att valideringen säger "groupId krävs". Svarar `{ rader, utanGrupp, andraGrupper }`, räknarna alltid med. En app som prenumererar själv (bolag-ops läser med `useLiveCollection`) ska köra sina rader genom den, så att klienten och functions ser samma katalog |
| `katalogregelfragment` | ett eller flera samlingsnamn | **regelfragmentet för katalogens delade samling(ar) (#162).** Samma block som `gruppadSamling`, med `hasOnly` härledd ur `KATEGORIFALT` så fältlistan och regeln inte kan glida isär. Medlem läser, uppslag på radens `groupId`, ingen radering. ⛔ **Ägare och admin skriver (`opsArAdmin`, 0.33.0)**, enligt 0.32.0:s rollmodell: katalogen är samma sorts konfiguration som gruppens utseende, som admin redan ändrar, medan ägaren ensam behåller det strukturella (`moduler`, att arkivera gruppen). Före 0.33.0 stod `opsArAgare` här, skrivet innan rollen admin fanns. ⛔ **Nyckeln låses vid skapelse** till `<radens groupId>|<id>`: annars kunde en admin i grupp A skapa `B|uppgift` med sin egen grupp på raden, och grupp B kunde sedan aldrig spara "uppgift" (en uppdatering av en rad som tillhör A). ⛔ En fråga utan `where: { groupId }` nekas, så övergångsläget (`overgang`) måste vara borta ur klienten innan fragmentet deployas |
| `konfigloggregelfragment` | samlingsnamnet för ändringsloggen | **regelfragmentet för konfigurationens ändringslogg (0.39.0, #188).** Medlem i RADENS grupp läser, ägare och admin i radens grupp skriver (`opsArAdmin`, samma villkor som katalogen, annars går sparningen igenom och loggraden nekas) och `av.uid` måste vara den inloggades uid (0.39.2, #211: ingen skriver i någon annans namn, och en rad utan `av` skapas inte), ingen ändrar eller raderar. `hasOnly` härledd ur `KONFIGLOGGFALT` och `handelse in` ur `KONFIGHANDELSER`. En rad utan `groupId` skapas inte och en fråga utan `where: { groupId }` nekas, så appens läsning måste filtrera på den aktiva gruppen. Limmas in efter `regelfragment()`. Appen skickar in samlingsnamnet (`konfiglogg` i bolag-ops) ⛔ **(0.135.0, lifehub.app#409) `av` får aldrig bära `via` från en klient** (`opsStampelUtanNyttVia`). En ändring en personlig API-nyckel gjorde åt personen loggas av servern med `av.via`, och vyn (`OpsKatalogInstallning`) ritar "Claes-Philip via Byggagent" |
| `kalenderregelfragment` | `{ anvandare, gruppkalendrar, minaKalendrar, kalenderposter, kalenderdelningar? }` (förval `users`, `gruppkalendrar`, `minaKalendrar`, `kalenderposter`; `kalenderdelningar` har inget förval) | ⛔ **0.154.0 (cllp/lifehub.app#485): delning, bara läsning.** Med `kalenderdelningar` får delningarna ett block (bara ägaren skapar, ändrar och tar bort, för en egen kalender som finns och inte är arkiverad, med nyckeln härledd ur fälten; en grupp kräver att ägaren är aktiv medlem som person; läsa får ägaren, personen och en aktiv medlem i gruppen som person, och en fråga måste begränsa `agare`, `person` eller `groupId`), och kalendern och dess poster släpps in för läsning hos den som har en delning (`opsKalenderDeladMedMig`: för gruppen dessutom bara medan ägaren är aktiv medlem, och aldrig för en agent; posterna inte i en arkiverad kalender; högst sju av tio dokumentanrop). `medlemskap` är medlemskapens samling (förval `memberships`). Namnet får inte krocka med kalendrarnas eller grundsamlingarnas (`users`, `groups`, `memberships`, `invitations`, `vitlista` eller de namn appen skickat). En fråga efter posterna måste begränsa `kalenderId`. Skrivning är ägarens, oförändrat. **regelfragmentet för kalendrarna (0.36.0, #179 F0).** Gruppens kalendrar får katalogens block med `KALENDERFALT` (medlem läser, ägare och admin skriver, nyckeln `groupId|id`, ingen radering). ⛔ **0.129.0:** `githubEtikett` är borta ur modellen. Fältet står kvar i `hasOnly` men bara som en rad som REDAN bär det får skrivas om med det oförändrat (`AVVECKLADE_KALENDERFALT`); det går inte att sätta på en rad som saknar det eller att ändra värdet, och en skrivning utan fältet tar bort det. Ordningen mellan regeldeploy och klient spelar ingen roll (mätt i emulatorn). Mina kalendrar och posterna i dem ligger under användaren, och bara ägaren läser och skriver: en annan inloggad, också en admin i samma grupp, läser dem inte. En post måste ligga i en av ÄGARENS kalendrar som inte är arkiverad, titeln har tak, `heldag` avgör om `start` och `slut` är datum eller tidpunkt, och `slut` är aldrig före `start`; datumuttrycken härleds ur samma uttryck som `byggKalenderpost` prövar med. ⛔ En post får raderas av sin ägare (en privat post har ingen annan läsare som frågar varför den försvann), en kalender arkiveras. Kräver `regelfragment()` ovanför ⛔ **0.153.0 (#463): tak för `minaKalendrar` och `kalenderposter`.** Mätt i emulatorn före ändringen släppte de in ett id på 1 400 tecken, ett id med versaler och blanksteg, en `ikon` på 900 kB och en `beskrivning` som var en lista (`size()` på en lista är antalet element, så längdprövningen gick förbi). Nu: **id:t är `ID_FORM`, högst `MAX_KALENDERID` (80) tecken, och prövas bara vid `create`** (ett dokument som redan finns kan inte byta id, och ett nej på dess ändring hade låst ute ägaren), **`ikon` är ett namn i `ID_FORM`, högst `MAX_KALENDERIKON` (40) tecken** (aldrig en bild; listan `KALENDERIKONER` prövas inte i regeln, så en ny ikon kräver ingen regeldeploy), och fälten har rätt sort när de finns (`ordning` ett tal, `forvald`, `iFlodet`, `arkiverad` och `blockerar` sanningsvärden, `beskrivning` och `plats` text). Fält som saknas prövas inte. **Reglerna ska vara deployade när appen pinnar om, och mätningen `scripts/mat-kalenderdokument.mjs` ska ha sagt noll** (se avsnittet för 0.153.0) |
| `samtalsregelfragment` | `{ samtal, meddelanden, last, medlemskap }` | **samtalens regler (0.34.0, #182).** Se [Samtal och meddelanden](#samtal-och-meddelanden-0340-182-185) |

⛔ **Bakfyllnaden av en befintlig katalog (#162, 0.33.0): skriptet är APPENS,
modellen är RAMVERKETS.** Skriptet CP kör bor i appen, med appens standardvärden
och appens grupp. Vad en bakfylld rad ÄR (nyckeln `groupId|id`, formen
`byggKategori` kräver, att den gamla raden tas bort i samma batch) är ramverkets,
och därför anropar skriptet `bakfyllKatalogGrupp` på nodsidan i stället för att
skriva raderna själv. Fram till 0.32.1 stod här att skriptet skulle skriva
`groupId` med en `update` per rad och låta nyckeln vara. Det hade lämnat varje
bakfylld rad under kategorins `id` medan `spara` skriver under `groupId|id`, alltså
två dokument för samma kategori efter första ändringen i inställningsvyn.

```js
import { bakfyllKatalogGrupp } from "ops-framework/node";

const svar = await bakfyllKatalogGrupp({
  kalla,                      // Admin-källa MED batch
  samlingar: KATALOGER,       // samma objekt som createGroupService({ kataloger })
  groupId: "cps-ab",          // appens grupp: raderna utan grupp är dess
  torr: !process.argv.includes("--skarpt"),
});
// { torr, flyttade: { handelsetyper: 9, ... }, seedade: { handelsetyper: { "privat-x1": 9 } },
//   kvarUtanGrupp: { handelsetyper: 0, ... }, fel: [], skrivningar: 58 }
```

⛔ **Torrkörning är förval**, och en skarp körning skriver ALLT i en batch eller
ingenting. En rad som inte går att bygga, en rad vars nyckel redan har en grupps
form utan fältet, eller en konflikt (nyckeln `groupId|id` finns redan) står i
`fel`, och då skrivs ingenting. ⛔ Den seedar också varje grupp i `groups` som
saknar en katalog, till exempel en grupp skapad med 0.32.x, där `skapaGrupp` inte
skrev katalogerna i samma batch. ⛔ Omkörbar: en andra skarp körning svarar med
nollor. `kvarUtanGrupp` ska vara 0 i varje samling innan katalogreglerna deployas.

| `saknadeSprak`, `arGammalNamn`, `SPRAK`, `RESERVSPRAK` | ett objekt med namn i | **toleransen får inte vara tyst.** `saknadeSprak` räknar upp varje namn som saknar `en`, som SÖKVÄGAR och inte som en siffra: "fyra namn saknar engelska" går inte att åtgärda utan att leta, `kategorier.1.namn` går det. ⛔ En sträng räknas som saknad, annars visar vakten noll så länge ingenting migrerats, alltså är den som grönast när läget är sämst. ⛔ Räknar också varje text i katalogens `texter` (#117): inkorgens sorter bär nio texter var, alltså vida fler ord än namnen, och en vakt som bara tittade på nyckeln `namn` hade visat noll medan merparten av ytorna var enspråkiga |
| `createActivityLog` | `kinds` | |
| `createActivityWriter` (nodsidan) | `model`, `append` | `kalla`, `nu` |
| `createRoutingSource` | `fallback` | `routes` |
| `createFirestoreSource` | `db`, `sdk` | |
| `createPostgresSource` | `query` | `idColumn` |
| `createHttpSource` | `basUrl` | `getToken`, `load`, `headers` |
| `createJsonSource` | `bas` | `load` |
| `createGoogleAuth` | `auth`, `sdk` | `hamtaProfil` |
| `createAuth` | en adapter med `loggaIn`, `loggaUt`, `lyssna` | |
| `createDataSource` | en adapter med `OPERATIONS` | `subscribe` |
| `createMemorySource` | ingenting | `start` |

⛔ **Allt som är ett VAL är en funktion och inte en flagga.** `requirements`, `extraFields`,
`summary`, `ordning`: en flagga (`kraverBelopp: true`) tvingar ramverket att
veta vad ett belopp är, och då står appens ord i ramverket igen. En funktion flyttar
ingenting.

⛔ **Varje fabrik kontrollerar sin konfiguration vid uppstart**, inte vid första
användningen. En halv konfiguration kraschar annars först den dag någon råkar anropa
just den metoden, och felet pekar mot anropsstället i stället för mot uppsättningen.
`check-config-requirements` mäter det genom att anropa varje fabrik utan argument.

### Nodsidan: `ops-framework/node`

En andra ingång, för det som behöver en token. Buntas **inte** för webbläsaren.

| | |
|---|---|
| `officefilSort`, `arZipfil`, `arMejlfil`, `arXmlfil` | (cllp/lifehub.app#884) Vilken tolk en filpost ska till, samma frågor som Biblioteket ställer: `officefilSort(post)` ger `"xlsx"`, `"docx"`, `"pptx"` eller `null`, och de andra tre ger sant eller falskt. `post` är `{ fil: { namn, mime } }`; typen eller ändelsen räcker. |
| `createActivityWriter` | vägen in i aktivitetsloggen för det som körs utan skärm: importskript, synkjobb, utlösare. Tar `model` (ur `createActivityLog`) och `append`, en injicerad skrivning, så ramverket får inget beroende till en databas. ⛔ `skriv` KASTAR ALDRIG, den svarar `{ ok, fel, orsak }`: en logg som kan sänka jobbet den loggar är värre än ingen logg, och alternativet, att varje anropsställe lindar sitt anrop i try, fungerar tills någon glömmer en gång. ⛔ `orsak` skiljer `utkast` från `skrivning`, eftersom det första är ett programfel och det andra är drift. ⛔ `misslyckades(utkast, fel)` finns för att en glömd `resultat: "fel"` lägger ett misslyckande i listan som ett lyckat jobb |
| `byggSkapare`, `laesSkapare`, `skaparensNamn`, `arGammalForm`, `SKAPARTYPER` | **samma fem som i huvudingången**, eftersom både klienten och det som körs utan skärm skriver `skapadAv`. Två former av samma fält är precis det modulen finns för att förhindra ⛔ **(0.135.0) Plus `namnMedVia`, `byggVia`, `viaFel`, `VIAFALT`, `MAX_NYCKELID` och `ORD_SKAPARE`**: servern som skriver en nyckels rader bygger stämpeln och meddelandet med dem |
| `FASER`, `AVSLUTADE_FASER`, `byggKategori`, `validateKatalog`, `valjbara`, `kategorin`, `arAvslutad`, `texten`, `katalognyckel`, `gruppensRader`, `SPRAK`, `RESERVSPRAK`, `byggNamn`, `text`, `arGammalNamn`, `saknadeSprak` | **katalogen och språken finns i båda ingångarna**, av samma skäl som `createActivityLog`: konfigurationen läses både av klienten och av det som körs utan skärm. Ett Cloud Function ska kunna fråga vilka sorter som finns utan att ladda React, och skillnaden är mätt till 8 ms mot 1946 ms |
| `createActivityLog` | **samma funktion som i huvudingången, återexporterad här**, och det är en mätning och inte en bekvämlighet. `createActivityWriter` kräver en modell ur den, så ett Cloud Function som ville skriva en rad tvingades importera hela webbuntlen. Mätt (Node 20, ur den utgivna tarbollen): `ops-framework/node` tar **8 ms**, `ops-framework` tar **1946 ms**. Nästan två sekunder per kallstart för att en funktion som skriver ETT dokument skulle ladda React, Radix och en kalender. ⛔ `check-node-side` kräver att nodsidan inte når React eller en komponent, varken direkt eller genom en mellanfil, annars är mätningen osann inom en månad |
| `createCaseMirror` | speglar öppna ärenden med en etikett till en ögonblicksbild. Tar `{ owner, repo, label }` som konfiguration, plus `summary` och `extraFields` som **funktioner**: ett reguljärt uttryck i konfigurationen hade tvingat ramverket att veta att just den verksamheten skriver en rubrik som heter "Varför" i sina ärenden. ⛔ `load` kastar vid fel svar och svarar aldrig med en tom lista: ett 403 som blir `[]` ser exakt ut som "inga öppna ärenden". ⛔ Pull requests filtreras bort, eftersom GitHubs issues-API returnerar dem som ärenden och varje öppen PR annars hamnar i uppgiftslistan |
| `createCaseModel` | samma modell och `buildEntry` som formuläret i huvudingången, nu också på nodsidan (#279), så att en server bygger inkorgsrader i exakt samma form utan spegel. `src/lib/caseModel.js` importerar ingenting, så den drar inte in React |
| `uppdateraProfil({ kalla, uid, andring })` | #156. Den ENDA platsen som skriver `namn`/`bild` i `users` OCH i ALLA medlemskap för `uid` i samma steg, byggda genom `byggMedlemskap` så en trasig rad i databasen upptäcks i stället för att tystas in i ett rått patch-objekt. Bara `namn` och `bild` tas emot: de är de enda fälten som är denormaliserade i `memberships` (#138). Klienten kan inte göra det här själv, `memberships` har `allow write: if false`. Sedan 0.234.0 skriver ett tomt `namn` aldrig över ett befintligt, och ett `namn` som inte är en sträng kastar |
| `byggAnvandare`, `PROFILIKONER`, `PROFILFARGER`, `MAX_PRESENTATION` | 0.53.0, lifehub.app#32. **Samma byggare som i huvudingången**, för ett konto som äger personen utanför appen (LifeHubs Identity) och för appen som speglar personen vid inloggningen. Två prövningar av samma rad hade glidit isär |
| `typerForGrupp`, `MAX_SEKUNDER`, `LJUDFORMAT` | 0.60.0, lifehub.app#37. **Samma funktion och samma tak som i huvudingången.** Servern som gör TALK-ljud till ett förslag ger modellen gruppens sorter ur `typerForGrupp`, alltså samma lista som Nytt ärende visar, och prövar längden mot samma `MAX_SEKUNDER` som inspelaren stoppar vid. En egen kopia av listan eller taket hade glidit isär från klienten |
| `bakfyllMedlemsnamn({ kalla, skarpt?, samlingar?, reserv? })` | 0.40.1, #218. Ger varje personmedlemskap som saknar `namn` det namn `users/{uid}` har, och sedan 0.234.0 annars namnet `reserv(uid)` svarar med (till exempel `displayName` ur Identity, `franReserv` i svaret). Torrkörning förval, rörs aldrig ett ifyllt namn, svarar med `lasta`, `saknar`, `attFylla`, `fyllda`, `utanProfilnamn`, `utanAnvandare`, `kvar` och `fel`, också när de är 0. Skriptet `scripts/bakfyll-medlemsnamn.mjs` är ett tunt omslag med Admin SDK. Se CHANGELOG 0.40.1 för ordningen |
| `bakfyllKatalogGrupp({ kalla, samlingar, groupId, torr?, grupper? })` | 0.33.0, #162. Ger katalograder utan grupp appens `groupId` och nyckeln `groupId|id`, tar bort den gamla raden, och seedar grupper som saknar kataloger, ALLT i en batch. Torrkörning förval. Se bakfyllnaden under katalogtabellen ovan och ordningen i CHANGELOG 0.33.0 |
| `createStandardkalenderService({ kalla, samlingar? })` | 0.120.0, cllp/lifehub.app#367. Standardkalendern för grupper som redan finns: `sakerstallStandardkalender({ groupId, skarpt })` och `sakerstallAlla({ skarpt })`, idempotent, torrt skriver inget, rapporterar alla siffror. Se `createGroupService({ standardkalender })` |
| `createFlyttaService({ kalla, samlingar, byggHandelse, farRedigera?, farSkapa?, klocka? })`, `FLYTTFELKODER` | 0.123.0, cllp/lifehub.app#371. Flytta en post eller en händelse till en annan kalender på servern: `flyttaPost`, `flyttaHandelse`, `goraPostTillHandelse` (en batch). Se avsnittet om Node-sidan och `docs/beslut/0008` |
| `createHandelsefilerService({ kalla, samlingar: { bibliotek } })` | 0.121.0, cllp/lifehub.app#366. Städningen när en händelse tas bort FÖR GOTT med Admin SDK: `stada({ groupId, handelseId, skarpt })` raderar posterna på händelsens plats (torrt som förval, `skarpt` måste sägas) och svarar alltid med `{ skarpt, plats, funna, raderade, fel }`, också som noll. En händelse som arkiveras (det vanliga, `delete: if false`) behöver ingen städning. Reglerna gör posterna osynliga för klienten i samma stund händelsen är borta, så det som återstår är skräp och inte åtkomst. Bucketen rör tjänsten aldrig: objekten tar appens `bibliotekstadning` bort när posten försvinner. Samlingsnamnet har inget förval. `handelseBibliotek`, `handelsedelar`, `arHandelseBibliotek` och `gruppForPlats` finns också i `ops-framework/node` |
| `createPlatsfilerService({ kalla, samlingar: { bibliotek } })` | 0.122.0, cllp/lifehub.app#366 punkt 3. Städningen när en händelse ELLER ett ärende tas bort FÖR GOTT med Admin SDK: `stada({ plats, skarpt })` med platsen ur `handelseBibliotek` eller `arendeBibliotek`. Torrt som förval, `skarpt` måste sägas, och svaret är alltid `{ skarpt, plats, funna, raderade, fel }`, också som noll. ⛔ **Den kastar för allt som inte är en händelses eller ett ärendes plats, före något läses**: gruppens egen plats är gruppens bibliotek, och en städning av den hade tagit bort alla gruppens filer. En klient raderar aldrig en inkorgspost, så det vanliga fallet behöver ingen städning; reglerna gör posterna osynliga för klienten i samma stund ärendet är borta. Bucketen rör tjänsten aldrig. `createHandelsefilerService` är kvar med samma anrop som förut och bygger på samma tjänst. `arendeBibliotek`, `arendedelar`, `arArendeBibliotek` och `arObjektbibliotek` finns också i `ops-framework/node` |
| `createAgentService({ kalla, samlingar? })` | 0.60.0, cllp/lifehub.app#47. Gruppens agent: `satStatus({ uid, groupId, status })` (bara ägaren, `aktiv` eller `avstangd`, aldrig ta bort) och `sakerstall({ groupId, skarpt })` för engångssteget (idempotent, torrt skriver inget). Se [Gruppens agent är medlem](#gruppens-agent-är-medlem-0600-clllplifehubapp47) |
| `seedaKataloger({ kalla, groupId, standardvarden })` | #161, #162. Seedar en befintlig grupps kataloger, en `createCatalogSource(...).seeda()` per katalog. ⛔ `skapaGrupp` anropar den inte längre (0.33.0): den skriver katalogerna i sin egen batch. `standardvarden` är ett objekt, en nyckel per katalog (samlingens namn): värdet är antingen en lista rader (genväg för `{ standard: rader }`) eller katalogens fulla `createCatalogSource`-konfiguration (`standard`, `ikoner`, `textnycklar`, `faser`, `farger`). Bygger EN `createCatalogSource` per katalog, med `groupId` inbakat, och kör dess `.seeda()`. Svarar `{ [namn]: { seedade, antal, orsak? } }`, en rad per katalog, aldrig en sammanslagen bool. Katalogerna seedas i turordning, inte parallellt |
| `validateBeskrivning`, `validateRad`, `byggBeskrivningsdokument`, `beskrivningsId`, `BESKRIVNINGSFORMAT`, `FALTTYPER`, `VISNINGAR`, `BESKRIVNINGSIDFORM`, `MAX_BESKRIVNINGSNAMN`, `MAX_APPBESKRIVNING`, `MIN_LISTOR`, `MAX_LISTOR`, `MIN_FALT`, `MAX_FALT`, `MIN_VAL`, `MAX_VAL`, `MAX_VALTEXT`, `MAX_TEXTVARDE`, `MAX_LANGTEXTVARDE`, `MAX_LANKVARDE`, `BESKRIVNINGSFALT`, `LISTFALT`, `FALTFALT`, `BESKRIVENAPPDATAFALT`, `BESKRIVNINGSDOKUMENTFALT` | 0.99.0, lifehub.app#213. **Samma funktioner och samma tak som i huvudingången.** Agentens `skapaApp` bygger en beskrivning på servern och prövar den med exakt den funktion klienten läser med, så "giltig" inte kan betyda två saker. `byggBeskrivningsdokument` ger dokumentet och dess id för Admin SDK. Se [Beskrivna appar](#beskrivna-appar-byggsätt-a-0990-lifehubapp213) |
| `createMailQueue`, `createMailSender`, `createNodemailerTransport`, `createMockMailTransport`, `byggMejl`, `byggMejlhandelse`, `losMejlsprak`, `normaliseraMejlsprak`, `SPARRADA_MEJLDOMANER`, `mejlregelfragment` | 0.76.0, #101. Mejlkö, utskick och regler. Se [Mejl](#mejl-0760-101) |
| `kontrolleraMejlbilagor`, `MEJL_BILAGOR_MAX`, `MEJL_BILAGA_MAX_BYTES`, `MEJL_BILAGETYPER` | 0.148.0, cllp/ops-framework#453. Bilagor i mejlkön: `bilagor: [{ filnamn, innehall, typ }]` genom `byggMejl`, kön, utskicket och nodemailer-adaptern. Se [Bilagor](#bilagor-i-mejlkön-01480-453) |
| `createDelningService`, `byggDelning`, `byggAdressdelning`, `delningsId`, `adressId`, `delningsNyckel`, `delningsDisposition`, `nyttDelningstoken`, `nyttSlumpslut`, `hashaKod`, `kodStammer`, `DELNINGSDAGAR`, `FORVAL_DELNINGSDAGAR`, `HANDELSEDAGAR`, `FORVAL_HANDELSEDAGAR`, `DELNINGSSLAG`, `DELNINGSRATTIGHETER`, `ADRESSPREFIX`, `ADRESSSEGMENT`, `ADRESSDELFORM`, `MAX_ADRESSDEL`, `MAX_ADRESSDEL_TOTALT`, `SLUMPSLUT_TECKEN`, `SLUMPSLUTFORM`, `KODLANGD`, `FELKOD_MAX`, `FELKOD_FONSTER_MS`, `adressdel`, `arAdressdel`, `nastaAdressdel`, `foreslaAdress`, `byggAdress`, `tolkaAdress`, `delningsSokvag`, `delningsUrl`, `adressUrUppslag`, `kodFel`, `normaliseraKod`, `DELNINGSFELKODER`, `HANDELSESVARSFALT`, `HANDELSEFILFALT`, `MAX_HANDELSEFILER`, `SIGNERAD_SEKUNDER`, `TOKENFORM`, `DELNINGSFALT`, `DELNINGSORSAKER`, `DELNINGSFEL`, `DELNINGSSVARSFALT`, `delningsTyp`, `delningsfel`, `delningsbesked`, `ORD_DELNINGSFEL` | 0.119.0, lifehub.app#356, och 0.125.0, lifehub.app#377. Publik delning av en biblioteksfil eller en händelse via en länk utan inloggning, med en läsbar adress under `/g/`, en valfri kod och en egen räknare för felaktiga koder. Se [Delning](#delning-av-en-händelse-eller-en-biblioteksfil-01190-och-01250). Konstanterna och orden ligger också i huvudingången, för vyn |
| `UTSKRIFT_FALT`, `UTSKRIFT_TAK_MS`, `UTSKRIFT_TIMEOUT_TEXT`, `UTSKRIFTJOBB_STATUS`, `UTSKRIFT_UPPSKATTNING`, `utskriftLage`, `uppskattadUtskriftstid`, `utanUtskrift`, `arDelbar`, `ANTECKNINGSSVARSFALT`, `LANKSVARSFALT`, `LISTSVARSFALT`, `LISTRADSKAL`, `MAX_DELADE_LISTPOSTER` | 0.133.0, lifehub.app#349 och #356. Rena filer som servern delar med vyn: fälten som rensas när en utskrift tas bort eller körs om (`UTSKRIFT_FALT`: `utskrift` och `utskriftJobb`), tolkningen av läget på posten (`utskriftLage`), vad som går att dela (`arDelbar`) och svarsfälten per typ. Se [Alla fyra typer delas](#alla-fyra-typer-delas-01330) och [Utskriften går i bakgrunden](#utskriften-går-i-bakgrunden-och-kan-köras-om-01330) |
| `createGastService`, `byggGastinbjudan`, `gastInbjudningsId`, `gastnyckelHash`, `nyGastnyckel`, `PLATSFRIST_MS`, `SESSIONSUPPDATERING_MS`, `GAST_PLATSER_GRATIS`, `GAST_PLATSER_MAX`, `gastplatsnummer`, `GASTSLAG`, `GASTGRUPPSLAG`, `arGruppslag`, `PROJEKTTAGGFORM`, `GASTPROJEKTFUNKTIONER`, `GASTPROJEKTKORTFALT`, `GASTFUNKTIONER`, `GASTLANKDAGAR`, `GASTSESSIONSDAGAR`, `GASTFEL_MAX`, `GASTFEL_FONSTER_MS`, `GASTIP_MAX`, `GASTIP_FONSTER_MS`, `GASTNYLANKIP_MAX`, `GASTNYLANKIP_FONSTER_MS`, `GASTNYLANK_BREV_PER_DYGN`, `GASTNYLANK_MAX_LANKAR`, `MAX_GASTNAMN`, `MAX_GASTEPOST`, `GASTNYCKELFORM`, `GASTINBJUDNINGSIDFORM`, `GASTIDFORM`, `GASTSOKVAG`, `GASTSOKVAG_TIDIGARE`, `arGastsidansAdress`, `GASTFALT`, `GASTLISTFALT`, `GASTSVARSFALT`, `GASTORSAKER`, `GASTFEL`, `GASTFELKODER`, `GASTNYLANK_SVAR`, `GASTSTATUSAR`, `GASTPLATSNUMMER`, `normaliseraGastepost`, `normaliseraGasttelefon`, `normaliseraGastkontakt`, `gastkontaktnyckel`, `gastkontaktPaRad`, `GASTKONTAKTSLAG`, `MAX_GASTTELEFON_INMATNING`, `gastId`, `gastomfangsnyckel`, `gastOmfangGer`, `gastGruppApi`, `GASTGRUPPATGARDER`, `GASTGRUPPFUNKTIONER`, `GASTCHATT_SIDA`, `GASTKALENDER_MAX`, `GASTBIBLIOTEK_MAX`, `GASTANROP_PER_MINUT`, `GASTFIL_PER_DYGN`, `GASTGRUPPSVARSFALT`, `GASTOVERSIKTFALT`, `GASTOVERSIKT_SENASTE`, `GASTCHATTFALT`, `GASTHANDELSEFALT`, `GASTHANDELSETYPFALT`, `GASTTYPIKONFORM`, `GASTKALENDERFALT`, `GASTFILFALT`, `GASTBIBLIOTEKFALT`, `GASTPERSONFALT`, `GASTPERSONINBJUDANFALT`, `GASTGRUPPLISTFALT`, `GASTPROJEKTLISTFALT`, `GASTTIDIGAREMEDLEM`, `GASTNAMNLOS`, `arGastId`, `GASTSKRIV_MAX_TECKEN`, `GASTSKRIV_PER_MINUT`, `GASTUPPLADDNING_PER_DYGN`, `gastplatsId`, `gastLank`, `tolkaGastLank`, `gastStatus` | 0.131.0, lifehub.app#389 (hela gruppen 0.132.0, telefonnummer 0.197.0, lifehub.app#661, ett projekt 0.215.0, lifehub.app#760). Gäster: en person som bjudits in utan konto, med e-post eller telefonnummer. Se [Gäster](#gäster-en-inbjudan-och-aldrig-ett-konto-01310). Konstanterna och formerna ligger också i huvudingången, för vyn |
| `tilldelaJobb`, `slutforJobb`, `korJobbNu`, `korForfallnaJobb`, `vitlistaUtfall`, `JOBB_TIDSGRANS_MS`, `JOBBSTEG`, `JOBBLAGEN`, `JOBBUTFALL`, `JOBBKODFORM`, `validateJobbschema`, `nastaKorning`, `jobbKorningsId`, `jobbTidpunkt` | 0.256.0, cllp/lifehub.app#888. Återkommande jobb: låset, körningen och utfallet mot appens datakälla (kräver `updateIf`), med en jämförelse-och-byt på jobbets `version`. Se [Återkommande jobb](#återkommande-jobb-02560-cllplifehubapp888) |
| `lankInfoUrOembed(hamta, url, { tidsgransMs?, maxByte? })` | 0.128.0, cllp/lifehub.app#378. Serverns halva av den smarta länken: titel, artist och omslag för en Spotify-, YouTube-, Apple Music- eller SoundCloud-länk, ur oEmbed eller Open Graph. Appen anropar den i en callable och skickar den till `OpsBibliotek` som `onLankInfo`. `hamta` är appens egen `fetch` (ramverket hämtar inget på egen hand) och SKA respektera `redirect` och `signal`. Bara https och bara värdarna i `LANKKALLOR`, prövat före varje anrop (inget SSRF), tidsgräns 5 s och tak 256 KiB per svar. Kastar när varken titel eller artist hittas. Se [Biblioteket](#smart-länk-och-listor-01280). Källorna och `lankKalla` ligger också i huvudingången |
| `ordnaEfter`, `normaliseraTaggar` | (cllp/ops-framework#772) **Samma funktioner som i huvudingången.** Servern ordnar kort med `ordnaEfter(kort, ordning, idFor)` och skriver taggar med `normaliseraTaggar`, utan att dra in React. Utan exporten bar lifehub.app kopior på servern |

⛔ **Varför en egen ingång och inte bara en modul till.** Allt som når
`src/index.js` buntas för webbläsaren, alltså hamnar i varje besökares JS-fil.
Speglingen kräver en token. Gränsen upprätthålls av `check-node-side` och inte av en
kommentar, eftersom ett löfte om att en hemlighet inte läcker är värt exakt vad den
som råkar bryta det råkar minnas.

### Mejl (0.76.0, #101)

Kö, utskick och regelfragment. Inbjudningsflödet är appens, inte ramverkets.
Ramverket känner inga adresser, inga SMTP-värden, inget projekt-id och inget
samlingsnamn. Appen skickar in dem.

Ett köat dokument har `till`, `amne`, `text`, `html`, `sprak` (`sv` eller `en`),
`kategori`, valfritt `groupId` och `status: "koad"`. `losMejlsprak({ handelse, grupp, avsandare })`
väljer språket i den ordningen och faller tillbaka på `sv`. `normaliseraMejlsprak`
godtar bara exakt `sv` eller `en`. `byggMejl` är formen kön skriver.

⛔ **Varje mejl skickas en gång (0.76.2).** `onDocumentCreated` levereras minst en
gång, och händelsens dokument står alltid på `koad`. `skicka(id)` läser därför
dokumentet ur källan och gör ett atomärt anspråk innan transporten anropas: från
`koad` till `skickas`, med tidsstämpeln `paborjad`. Bara den körning som gör
anspråket skickar. Står dokumentet på något annat än `koad` (`skickas`, `skickad`,
`fel`, `hoppad`) skickas inget och dokumentet returneras som det står. Ett id som
inte finns kastar. Källan måste ha `updateIf` (kontraktets regel 7); en källa utan
nekas av `createMailSender` vid uppstart. Appens Admin-adapter behöver samma
operation. Med Admin SDK är den en transaktion:

```js
async updateIf(samling, id, villkor, data) {
  const ref = db.collection(samling).doc(id);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return { updated: false, row: null };
    const rad = { ...snap.data(), id: snap.id };
    if (!Object.entries(villkor).every(([k, v]) => rad[k] === v)) return { updated: false, row: rad };
    tx.update(ref, data);
    return { updated: true, row: { ...rad, ...data } };
  });
}
```

⛔ **Dör funktionen mellan anspråket och kvittot står dokumentet kvar på
`skickas` och skickas inte om automatiskt.** Servern kan ha tagit emot mejlet,
och en automatisk omkörning hade då skickat det två gånger. Raden är inte tyst:
`status: "skickas"` med en gammal `paborjad` är ett fastnat utskick som appen
kan lista och visa. Att skicka om är ett beslut.

Utskicket skriver sedan kvittot på samma rad:
`status` (`skickad`, `fel` eller `hoppad`), `accepterade`, `avvisade`, `svar`
(serverns rad, högst 200 tecken), `messageId`, `tid`, `skal` och `fel`. Tomma
kvittofält är `null` eller `[]`, inte utelämnade. `skickad` betyder att servern
accepterade minst en mottagare och avvisade ingen. En avvisad mottagare är `fel`.
Ett kast från transporten är `fel` med feltexten på raden. En spärrad domän
skickas inte: status `hoppad` och `skal` namnger domänen. `SPARRADA_MEJLDOMANER`
är `test.se`, `example.com`, `test.com` och `example.se`. En extra lista lägger
till domäner och tar inte bort de fyra.

`byggMejlhandelse` är loggraden: mottagaren som SHA-256 (12 tecken), antal
accepterade och avvisade, serverns svar och Message-ID. Adressen står på
dokumentet, inte i loggen. Skickas `logg` till `createMailSender` anropas den
med den raden efter att kvittot skrivits. Kastar loggen ligger kvittot kvar
och felet når anroparen.

⛔ **nodemailer är ett valfritt peer-beroende (0.76.2).** Appen som skickar mejl
installerar det själv (`npm install nodemailer` i funktionerna).
`createNodemailerTransport` laddar det med `await import("nodemailer")` vid första
utskicket, inte när `ops-framework/node` importeras, så en app utan mejl laddar
aldrig SMTP-klienten. Saknas paketet blir första utskicket `fel` på köns dokument
med texten "Installera nodemailer i appen för att skicka mejl".

`mejlregelfragment(samling)` nekar klienten både läsning och skrivning. Bara
servern, med Admin SDK, som går förbi regeln. Fragmentet importeras från
`ops-framework` (det är text, ingen transport) och från `ops-framework/node`.
Statusen `skickas` ändrar inget i fragmentet: klienten får varken läsa eller
skriva någon rad.

```js
import { mejlregelfragment, regelfragment } from "ops-framework";
import { createMailQueue, createMailSender, createNodemailerTransport } from "ops-framework/node";

// I appens firestore.rules, inuti match /databases/{database}/documents:
// ${mejlregelfragment("mejl")}

const ko = createMailQueue({ kalla, samling: "mejl" });
await ko.koa({
  till: "vanja@example.org",
  amne: "Inbjudan",
  text: "Hej",
  html: "<p>Hej</p>",
  sprak: "sv",
  kategori: "inbjudan",
  groupId: "dev",
});

// Funktionen som skickar. Hemligheterna binds här och läses i anropet.
// Modulen läser dem aldrig, och inte när den laddas.
export const skickaKoatMejl = onDocumentCreated(
  {
    document: "mejl/{id}",
    secrets: ["MAIL_USER", "MAIL_PASS"],
  },
  async (event) => {
    const transport = createNodemailerTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
      from: "LifeHub <hello@life-hub.app>",
    });
    const utskick = createMailSender({ kalla, samling: "mejl", transport });
    // Bara id:t. Dokumentet läses ur källan och tas med ett anspråk, så en
    // omleverans av händelsen skickar inte samma mejl igen.
    await utskick.skicka(event.params.id);
  },
);
```

Värdarna, avsändaren och samlingsnamnet i exemplet är appens. LifeHub använder
dem. En annan app skickar in sina.

⛔ **Gmail i Workspace tar emot cirka 2000 mejl per dygn** för kontot som
skickar. Över taket avvisar servern, och det blir `fel` på köns dokument med
serverns svar. Det försvinner inte tyst. Proven och CI använder
`createMockMailTransport`, aldrig en riktig SMTP.

### Bilagor i mejlkön (0.148.0, #453)

Ett brev kan bära `bilagor: [{ filnamn, innehall, typ }]`. Det första behovet är kalenderposten: appen bygger en `.ics` med `byggIcs` och bifogar den som
`ICS_MIME` (`text/calendar; charset=utf-8`). Formen är ramverkets egen och svenska som resten av köns fält (`filnamn`, `innehall`, `typ`), inte nodemailers
(`filename`, `content`, `contentType`): adaptern översätter, så ingen app behöver kunna nodemailers form.

```js
await ko.koa({
  till: "vanja@example.org",
  amne: "Du är inbjuden",
  text: "Hej",
  sprak: "sv",
  kategori: "inbjudan",
  bilagor: [{ filnamn: "inbjudan.ics", innehall: byggIcs({ /* ... */ }), typ: ICS_MIME }],
});
```

| Tak | Värde | Konstant |
|---|---|---|
| Antal bilagor i ett brev | högst 5 | `MEJL_BILAGOR_MAX` |
| Storlek per bilaga | högst 32 KiB, räknat i UTF-8-byte (inte tecken) | `MEJL_BILAGA_MAX_BYTES` |
| Mediatyper | `text/calendar`, med eller utan parametrar (`; charset=utf-8`, `; method=REQUEST`). Typen före första `;` prövas, i gemener | `MEJL_BILAGETYPER` |
| Filnamn | 1 till 120 tecken, utan sökväg (`/`, `\`), citattecken eller styrtecken | |
| Innehåll | en icke-tom sträng | |

⛔ **En bilaga utanför taket ger ett fel och skickas aldrig tyst utan (regel 5).** Ett brev som lovar en kalenderpost och kommer utan den är sämre än ett brev som inte går.
`kontrolleraMejlbilagor(bilagor, namn?)` är det enda stället taken står, och den prövar på tre ställen: `byggMejl` (kön, `koa` kastar och skriver ingenting), `skicka`
(prövar mot RADEN i källan, som kan vara skriven av en annan version eller för hand; en ogiltig bilaga blir `fel` på raden och transporten anropas aldrig) och transporterna
(`send` kastar före `sendMail`, i adaptern och i mocken, så mocken aldrig släpper igenom det adaptern nekar). Ett fält utöver de tre kastar också, så att appens tidigare
form (`namn`) eller nodemailers (`filename`, `content`) inte tappar sitt innehåll tyst.

**Raden töms på bilagorna när brevet gått.** En `.ics` bär händelsens rubrik och tid, och köns rad är ingen arkivplats. Utskicket skriver `bilagor: []` i SAMMA skrivning som
kvittot när statusen blir `skickad`. Ett brev som inte kom fram (`fel`, `hoppad`) behåller dem, så att den som skickar om och den som felsöker ser vad som skulle ha gått.
`text` och `html` töms inte av ramverket (det är appens val, se hur appen gör efter `skicka`).

**Ett brev utan bilagor är byte för byte som förut.** `byggMejl` skriver ingen `bilagor`-nyckel (inte heller en tom lista), transporten får exakt `{ till, amne, text, html }`,
nodemailer får inget `attachments`, och raden får exakt kvittots fält. `createMockMailTransport` antecknar `bilagor` i `skickade()` bara när brevet hade några.

⛔ **Appens del:** appen tar bort sin temporära väg (lifehub.app `functions/mejlkonfig.js`, "Bilagor är appens, tills ramverket kan dem") och skickar `bilagor` direkt
till `ko.koa`. Då försvinner också appens egen `transportUrMiljo`-omväg för `attachments` och dess tömning av bilagorna efter utskicket.

### Sidchrome och sidnavigering (0.31.0)

Design-QA på live 0.30.1 (cllp/bolag-ops#475, ramverkets del):

- ⛔ **Varje sida under Hub har raden "‹ Hub / Sida".** `OpsHubModul` ritar den på modulsidan; sidorna modulens kort leder till ger
  `OpsView` propen `tillbaka={{ hubHref, etikett, steg }}` (eller ritar `OpsHubTillbaka` direkt). En sida två nivåer ned ger
  `steg={[{ href: "/ekonomi", label: "Ekonomi" }]}` och blir "‹ Hub / Ekonomi / Inkomster". Raden kopieras aldrig.
- **Sidchrome ligger i tokens, inte i sidan.** `OpsView` ger max-bredd (`narrow`, `normal`, `wide`, `full`), sidomarginal (16 px),
  vertikal rytm (`gap-4`) och `--safe-bottom`; `OpsViewHeader` ger rubriken (rollen `rubrik`, `OpsHelp` bakom frågetecknet); kort och
  paneler har rundningen `--radius-card` (24 px) och raderna `--radius-base` (12 px). En app som ritar sin egen sida ärver dem genom
  att ligga i en `OpsView`, och skriver aldrig egna `max-w-*`, `px-*` eller `rounded-*` runt innehållet.
- **Gruppmodellen är densamma överallt:** från `lg` gruppanelen (utfälld eller infälld), under `lg` en gruppväxlare i huvudet som visar den
  aktiva gruppens märke (och från `md` dess namn) och öppnar listan. Aldrig en ensam chevron utan grupp. Mäts vid 390, 900 och 1280 px på
  Hub och modulsidan.
- **Hub och modulsidan flödar aldrig över.** Raden hade `-mx-4` och gav horisontell överflödning i en kolumn utan egen padding; den hålls nu i
  innehållskolumnen. Barnkorten under en modul är samma kort som Hubs (ikon, namn, räknare, info).
- **Info-raden i ett Hubkort** är `ink-secondary` (7,65:1 mot kortet i ljust läge; `ink-muted` gav 3,76:1) och "Inget nytt" har en egen tyst
  statusstil (en punkt före texten). Paren står i check-kontrast.
- **Ikonknapparna i huvudet** har `aria-label` OCH en synlig tooltip med namnet vid hover och fokus. Åtgärder som flyttas till menyn under `md`
  (Fråga) står där med sitt namn.
- **Inloggningskontrollen är ett skelett**, inte en text: huvudet och innehållet som grå block, och efter `laddaLangsamMs` (8 s) en rad med
  "Försök igen" (`onForsokIgen`, förval: ladda om).

### Navigationen

[#173](https://github.com/cllp/ops-framework/issues/173), CP 2026-09-29. Skalet har
två modeller för sin navigering, och en app väljer EN.

**Den nya (0.30.0): fasta poster plus moduler i Hub.**

```jsx
<OpsAppShell
  brand={<OpsBrand undertext="Bolag Ops" />}
  fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
  moduler={[{ href: "/ekonomi", label: "Ekonomi", icon: <Wallet />, children: [{ href: "/inkomster", label: "Inkomster" }] }]}
  activeHref={pathname}
  meny={{ sektioner, app: [{ href: "/installningar", label: "Bolaget" }], onLoggaUt }}
>
```

- **Ramverket äger Idag, Kalender och Hub**: ordning, namn (sv och en) och ikoner.
  Appen säger bara vart var och en leder. Toppraden visar de tre; Hub är en post med
  chevron-dropdown över modulerna (samma mekanik som en post med `children`).
  Bottenraden på telefon är Idag, Kalender, ETT STORT PLUS i mitten (med `talk` en mikrofon, 0.103.0), Hub, Meny, med
  SessionStudios mått (ikon 20 px, etikett 10 px, raden 56 px). Plusset öppnar samma
  lista som plusset i huvudet (`skapa`), och huvudets plus göms då under `md`: ett plus per yta.
- **Hem är en fjärde flik, först, när appen ger `fasta.hem`** (cllp/lifehub.app#1743): Hem, Idag, Kalender, Verktyg, i
  bottenraden på telefon och i toppraden från 768 px.
  ```jsx
  fasta={{ hem: { href: startsida(aktivGrupp) }, idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
  ```
  `href` är startsidan för gruppen personen står i. Appen räknar ut den och byter den när gruppen byts; `badge` och `langtryck` är som på de andra.
  Hem är vald när `activeHref` är samma adress. Då ritas inget hus i huvudet, och märket på dator leder till samma adress som fliken. `grupper.hem` och
  `grupper.oversikt` behövs inte, och `grupper.oversikt.aktiv` kastar: det läget gömmer flikarna. ⛔ Utelämnad är allt som förut, med huset kvar.
  ⛔ **Startsidan är ingen undersida.** På telefon byter `useOpsDetaljlage` toppraden mot en smal rad med pil och tar bort bottenraden, och
  `OpsGruppSida` anropar den när `onTillbaka` ges. Ge ingen `onTillbaka` på startsidan, så ligger huvudmenyn kvar. En annan grupps sida, öppnad ur
  en lista, har den som förut. Måtten vaktas av `check-skalyta --bara-hem`: fyra flikar och mikrofonen från 320 px, i alla textstorlekar.
- **Modulerna bor i Hub, aldrig i menyn.** `OpsHub` är sidan Hub leder till, ett kort per
  modul med undersidorna som länkar under. Appen skickar samma `moduler` till skalet och till `OpsHub`.
- **Menyn har två sorters innehåll**: ramverkets (`meny.sektioner`: Aktivitet, Inställningar, Hjälp,
  Notiser) och appens egna länkar (`meny.app`, egen sektion med rubrik, `meny.appRubrik`, förval Appen/App).
  **En avgränsare mellan varje par sektioner, aldrig två**: `MenyAvdelningar` äger frågan var en linje går.
- ⛔ `nav` och `fasta` får inte ges ihop, och `moduler` kräver `fasta`. Skalet kastar
  hellre än att gissa vilken modell som gäller.

**Den gamla (`nav`)** fungerar som förut, oförändrad.

⛔ **Hover och rundning som SessionStudio.** Raden i en meny, dropdown, ark eller plusset är
`radKlass` (12 px `rounded-base`, `hover:bg-raised`, aktiv `bg-raised text-accent`), behållaren
`bg-surface`. Ikonknapparna i huvudet är 36 px cirklar med 44 px träffyta som osynlig yta;
avataren en 28 px cirkel i en 32 px knapp med ring. Mätt i `check-skalyta`, inte antaget.
Observerat vid mätningen: i ljust tema är `--color-raised` och `--color-surface` samma tal
(`#fefcf6`, SessionStudios `bg-card` och `bg-surface`), så hovern syns inte mot ytan där; i mörkt tema gör den det.

### Snabbmenyer för Skapa och Verktyg (0.185.0)

`OpsSnabbmeny` är en meny som växer ut från en knapp, i två former: `variant="skapa"` (högerjusterad kolumn ovanför pluset, etikett i ett mörkt märke och en rund ikon, pluset blir ett kryss) och `variant="appar"` (centrerad kolumn ovanför fliken Verktyg, rund ikon med etiketten under, fritt på dimman utan panel och sedan 0.227.0 utan pil: CP 2026-11-14, "Fortfarande en liten ruta här i menyn?"). Props: `oppen`, `onOppen`, `variant`, `etikett` (dialogens namn), `poster` (`{ id, etikett, ikon?, ikonNod?, onValj }`, `ikon` är en nyckel i `IKON_FOR`), `ankare` (väljare till knappen), `tomText` och `alla` (0.234.0, bara `appar`: `{ etikett, onValj }`, knappen Alla verktyg överst, en streckad ring med ett plus). Bakgrunden dimmas, och menyn stängs med tryck utanför, Escape och bakåt.

`OpsAppShell` slår på båda med `snabbmenyer`. Valen i Skapa räknas ut av `skapaSnabbPoster` i ordningen `SKAPA_SNABB_ORDNING` (Ny händelse, Nytt ärende, Nytt meddelande, Ny grupp), bara de appen gett en mottagare för, och efter dem modulernas `skapa.rad` (0.234.0) i modulordning. Apparna kommer ur `apparSnabbPoster`, med Alla verktyg överst (0.234.0), som går till Verktyg-sidan precis som långtrycket på fliken, med de inbyggda apparnas ikoner i `APP_IKON`. Utan propen är skalet som förut.

**Läses in när den behövs (0.187.0, cllp/ops-framework#518).** Skalet ritar menyn genom `OpsSnabbmenyLat`, som hämtar `OpsSnabbmeny` med en dynamisk import första gången en meny öppnas, och som förladdar modulen i bakgrunden när webbläsaren har tid över (`requestIdleCallback`, annars en timer). Menyn lämnar därmed appens startfil (mätt nedan i CHANGELOG), och första trycket öppnar den ändå utan synlig väntan. Går biten inte att hämta står en mening där menyn skulle ha varit. `OpsSnabbmeny` är oförändrad och fortfarande exporterad för den som ritar en egen meny. `check:delbarhet` mäter att menyn ligger i en egen bit.

### Långtryck på ikonerna och mikrofonen (0.103.0)

CP 2026-10-14, "kör": "Långpress på ikoner och TALK med Microfon-ikon direkt? ... Att håller man inne knappen på kalender
kommer man direkt in i skapa ny händelse, default datum är idag (det skall alltid ställas in om det inte finns nåt datum). Under
appar, blir det 'Skapa app', under Ärenden blir det Skapa ärende. Grupp-ikonen i telefonen långpress blir skapa grupp. Då skulle
vi kunna göra +:et till en Mikrofon och sedan har vi ju ikonerna där för att skapa de olika varianterna. +:menyn kanske inte
behövs?"

- **Mittknappen är en mikrofon när skalet har `talk`.** Ett vanligt tryck startar TALK direkt, samma inspelning som huvudets
  mikrofon på dator. Utan `talk` är knappen plusset med dagens beteende, så att en app utan TALK inte tappar sin skapaväg.
- ⛔ **ÄNDRAT 0.104.0: plusset är borta.** CP 2026-10-14: "Sak bara vi måste ta bort plusset till plus-knappen. Den ser bara
  skräpig ut." Mikrofonen ensam är knappen, 31 px och mitt i cirkeln. Långtrycket, Shift+F10, ContextMenu, `aria-haspopup` och
  namnet "TALK, prata in. Håll inne för att skapa" finns kvar; namnet är nu det enda som säger att långtrycket finns. Punkten
  nedan beskriver 0.103.0. Mätt i `scripts/lib/mittknappMatt.mjs`.
- (0.103.0) **Mikrofonen är stor och bar ett plus bakom sig när ett långtryck skapar** (#382). CP 2026-10-14: "Undra om man i den ikonen
  kan ha en stor mikrofon och liksom lite bakomliggande ett plus som indikerar det." Mikrofonen ritas i 31 px i 56 px-cirkeln.
  Plusset (`data-skapa-marke`, 20 px, `accent-contrast` med `opacity-60`) står upp till höger, ritas före mikrofonen och täcks där
  de möts av mikrofonens kapsel, som är fylld i knappens färg. Mätt i `check-skalyta.mjs` avsnitt 39 och `mikrofon-montage.mjs`
  (`scripts/lib/mittknappMatt.mjs`). Namnet blir "TALK, prata in. Håll inne för att skapa" och på engelska "TALK, speak. Hold to
  create" (`ORD_TALKKNAPP` i `lib/talk.js` och `ORD_OPSBOTTOMNAV.langtryckText`). Plusset och den andra halvan av namnet finns bara
  när långtrycket öppnar skapa-listan: inte utan `talk`, inte när skapa-listan är tom, inte medan TALK lyssnar, sparar eller visar
  ett kvitto, och inte med `primaryAction.talk.knapp`, där långtrycket är TALK.
- ⛔ **Tangentbordet når det långtrycket når.** Enter på mikrofonen startar TALK, så skapa-listan öppnas med Shift+F10 eller
  tangenten ContextMenu, och knappen bär `aria-haspopup="dialog"` och `aria-keyshortcuts="Shift+F10"`. Samma tangenter öppnar
  genvägen på en ikon med `skapa` (`aria-keyshortcuts` där också) och menyn i `OpsAtgardsblad`. Kontextmenyn som webbläsaren skickar
  efter tangenten stoppas.
- **Ett långtryck på en ikon skapar i den modulen.** En nav-post och en `OpsIconLink` tar `skapa`, en nyckel som
  `useOppnaSkapa()` tar, och skalet öppnar den med sin `oppnaSkapa`: samma panel som raden i plusset.

  | Ikon | Långtryck | Varifrån nyckeln kommer |
  |---|---|---|
  | Kalender | Ny händelse, med dagens datum | ramverket (`FASTA_SKAPA.kalender`, "handelse") |
  | Verktyg | appens "Skapa app" | appen, `fasta.hub.skapa` (ramverket har ingen sådan registrering) |
  | Inkorgen | Nytt ärende | appen, `<OpsIconLink skapa="arende" />` |
  | Gruppikonen i huvudet | Ny grupp | skalet, när `skapa.grupp` eller `grupper.onSkapa` finns |
  | Idag | inget | `fasta.idag.skapa` om appen vill |

  ```jsx
  <OpsAppShell
    fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub", skapa: "app" } }}
    actions={<OpsIconLink href="/inkorg" icon={<Inbox />} label="Inkorg" skapa="arende" />}
    talk={{ onTalk }}
    skapa={{ handelse: { form: HandelseForm }, arende: ArendeForm, grupp: GruppForm, registreringar }}
  />
  ```
- ⛔ **Ingen genväg utan mottagare.** Har skalet ingen panel för nyckeln just nu (en modul som inte är påslagen i gruppen, ett
  `skapa` utan posten, en ikon utanför skalet) får ikonen inga händelser: inget händer, och inget ser ut att gå att hålla in.
  En nyckel med fel form, "talk" och `skapa` på ett barn kastar i `validateNav`.
- **Ett vanligt tryck navigerar som förut.** Klicket som följer ett långtryck sväljs, så att genvägen inte också navigerar.
  Långtrycket stoppar iOS förhandsvisning av länken och Androids kontextmeny, och vibrerar kort där webbläsaren kan. Hålltiden
  och släppskyddet är `OpsAtgardsblad`s (`useLangtryck`), inte en tredje kopia.
- **Tipsraden.** Första gången en ikon med genväg trycks står en rad ovanför bottenraden: "Tips: håll in Kalender så öppnas Ny
  händelse direkt." En gång per webbläsare (`localStorage`), inte från 768 px, och inte för gruppikonen (dess ark hade täckt den).
- **Ny händelse har alltid en dag.** Utan dag i anropet eller adressen får formuläret idag (`idagI()`, kalenderns dag), utom i
  redigeringsläge. Dagen skrivs inte i adressen, så en omladdning i morgon ger morgondagen.

⛔ **Vad som försvann, och var vägen nu går.** Med `talk` öppnar mittknappen inte längre plusmenyn på ett tryck. Ny händelse
nås med Kalender, Nytt ärende med Inkorgen, Ny grupp med gruppikonen och Nytt meddelande med Meddelandens eget Nytt. Plusmenyn
står ändå kvar bakom ett långtryck på mikrofonen, utan TALK-raden, eftersom modulernas registreringar och platsen
`handelse.atgard` inte har någon annan väg på telefon. På dator är huvudets plus med hela listan kvar, och mikrofonen bredvid.

### Gruppanelen, huset och appens egna långtryck (cllp/ops-framework#727, 0.312.0; ersätter gruppkolumnen från #685)

CP 2026-12-10, "Kör på 2", med skisserna `gruppanelen-v1.1.png` och `hemknappen-v1.0.png` (lifehub.app, grenen
`claude/startsidan-skiss`, `docs/skiss/gruppanelen/`). Gruppkolumnen (#685, 0.290.0) och svepet åt höger är borta (CP: "fable har
rätt om att den krockar. VI kan skita i svepet").

- **Gruppanelen** (`OpsGruppanelGlas.jsx`, intern i skalet), **bara under `md`**, där arket Byt grupp var. En halvgenomskinlig
  glaspanel från vänster, 272 px, som börjar under huvudet (`--sloja-topp`), så att den valda gruppens ikon syns kvar uppe till
  vänster. Ytan är `bg-surface/80` med oskärpa, täckande med `prefers-reduced-transparency`, och sidan bredvid dämpas svagt. En rad
  är gruppens märke och namn: ingen roll, ingen penna och inget medlemsantal. Ordningen är `grupper.lista` (hemgruppen först är
  appens sak), ingen rad Översikt, den aktiva markerad, och **Ny grupp** sist (`skapa.grupp` eller `grupper.onSkapa`).
- **Ett tryck på en grupp** anropar `grupper.onValj`. **Ett tryck på den man står i** går till gruppens hem: `grupper.hem.onValj`,
  annars `onValj` med samma id.
- **Två vägar in:** ett tryck på gruppikonen (`OpsGruppvaxlare panel`; ikonen heter "Byt grupp, <grupp> vald" och bär
  `aria-expanded`) och ett långtryck på Meny (samma `useLangtryck` och `LANGTRYCK_MS` som alla andra långtryck). Från `md` är
  växlaren rullgardinen som förut, och från `lg` den fasta grupplistan.
- **Stängs** av ett tryck utanför, ett nytt tryck på gruppikonen, Escape och bakåt (en egen post i historiken, som `OpsSnabbmeny`;
  ett val körs först när posten är borta). Fokus flyttas in till den aktiva gruppen och går tillbaka till gruppikonen.
- **Huset står först bland ikonerna till höger, alltid när appen ger `grupper`** (efter plusset och TALK på dator, som på telefonen
  står i bottenraden). Ett tryck går till `grupper.hem`, annars till `grupper.oversikt` (hemgruppens start). Med ingen av dem står
  personen redan på hemgruppens start: huset står kvar markerat (`aria-current="page"`) och ett tryck gör ingenting. Huset tar en
  plats: under `md` står två ikonåtgärder (`ATGARDER_SMAL_HEM`) och mellan `md` och `lg` en (`ATGARDER_SURF_HEM`), resten är rader i menyn.
- **Ett tryck på bottenfliken man står i** rullar upp om sidan är rullad, och navigerar annars till flikens adress, alltså flikens
  start (`rullaUppForst` i `OpsBottomNav`).
- **Appens egna långtryck:** `langtryck: { etikett, onLangtryck }` på en nav-post eller på `fasta.idag`, `fasta.kalender` och
  `fasta.hub`. Ramverket ritar gesten, appen äger vad den gör (ramverket känner inte appens adresser). Det tar platsen från `skapa`
  och från snabbmenyns "till sidan" på Verktyg; `skapa` och `langtryck` på samma post kastar (`validateLangtryck`).
  ⛔ **Varje långtryck i raden har en egen knapp för skärmläsaren**, med `etikett` som namn ("En skärmläsare får samma val som en
  egen åtgärd"): knapparna står efter `<nav>`, osynliga tills de har fokus från tangentbordet. Shift+F10 på ikonen öppnar samma sak.

  | Ikon | Långtryck (förslag i ärendet, gäller tills CP säger annat) | Vem äger det |
  |---|---|---|
  | Idag | Snabbval: Idag, Kommande och Dagen | appen, `fasta.idag.langtryck` |
  | Kalender | Ny händelse | ramverket, sedan 0.103.0 (`FASTA_SKAPA.kalender`) |
  | Verktyg | De tre senast använda verktygen | appen, `fasta.hub.langtryck` |
  | Meny | Gruppanelen | ramverket, när appen ger `grupper` |
  | Mikrofonen | Som i dag | ramverket |

Mätt i `check-skalyta.mjs` avsnitt 68 (`--bara-gruppanelen`, 390 och 1280 px, ljust och mörkt) och i `gruppanelen-727.test.jsx`.

### Hub och modulkort

CP 2026-09-29 13:44 (0.30.1). Hub är sidan `fasta.hub.href` leder till, och
varje modul är ett kort på den. Ett kort är EN länk: ikon, namn, en räknare och en rad om vad som hänt.

Kontraktet är fält på modulens post i `moduler` (samma post som `OpsAppShell` får):

| Fält | Betydelse |
|---|---|
| `badge` | Räknare (vad som väntar). Ritas BARA när den är större än noll: "0" på varje kort är brus. |
| `info` | EN kort rad under namnet, dämpad och avkortad. Sträng eller `{ sv, en? }`. **Utelämnad: ingenting ritas** (appen har inget att säga). **`null`: ramverket skriver "Inget nytt" / "Nothing new"** (modulen har en källa och den är tom). Tomhet är ett svar (arbetsreglernas punkt 5), och en tom rad kan inte visa vilket av de två det är. En tom sträng kastar. |
| `children` | Undersidor (en nivå). En modul med barn har en egen sida, `OpsHubModul`. Barnen bär samma `badge` och `info`. |

```jsx
const moduler = [
  { href: "/oversikt", label: "Översikt", icon: <LayoutGrid />, info: "3 saker att göra" },
  {
    href: "/ekonomi", label: "Ekonomi", icon: <Wallet />, badge: unhandled,
    info: { sv: "Skatten förfaller 12 oktober", en: "Tax is due 12 October" },
    children: [
      { href: "/ekonomi/inkomster", label: "Inkomster", badge: 1, info: "Ny faktura i går" },
      { href: "/ekonomi/kostnader", label: "Kostnader", info: null }, // "Inget nytt"
    ],
  },
];

// /hub
<OpsHub moduler={moduler} activeHref={pathname} onNavigate={navigera} />

// /ekonomi: en egen sida, med "‹ Tillbaka" och rubriken "Ekonomi" överst (ingen fast rad)
<OpsHubModul modul={moduler[1]} hubHref="/hub" activeHref={pathname} onNavigate={navigera} />
```

Varje steg har en egen `href`, så webbläsarens och telefonens bakåt fungerar. I rullgardinen i toppraden är
en modul med barn en rad med chevron (`aria-expanded`) som fäller ut barnen, infällda från början. **På Hub-sidan är kortet själv den utfällbara**
(0.31.2): tryck på Ekonomi, barnen visas under kortet, tryck igen så fälls det ihop; "Visa Ekonomi" leder till modulens sida.
Menyns rullgardin och ark är **så höga som sina rader** (cllp/lifehub.app#1856), med tak: `min(32rem, fönstret minus toppraden)` på dator och
`min(85dvh, 36rem)` på telefon. En undervy får den höjd menyn just hade, så att Aktivitet inte hoppar. En undervy som behöver en annan höjd (ett kort val
eller ett formulär) sätter `undervyHojd: "innehall"` på sin rad och får då sin egen, med samma tak. `meny.utanRamverksversion` tar bort raden
"ops-framework v…" sist i menyn, och utan `appVersion` försvinner hela den avdelningen.

#### Hubben per grupp (0.37.0, #184)

CP 2026-09-30: "Ekonomi är EN modul. Inte massa moduler med komponenter." Tre nivåer: **instansen** (appen), **gruppen**
(vilka som är med) och **modulen** (ett kort i hubben, inne i en grupp). Hubben visar den **aktiva gruppens** moduler, ett kort
per id i `groups.moduler`, i den ordning ägaren satt, och **inget annat**. Det finns alltid exakt en aktiv grupp (0.35.0, #190).
Kalendern och inkorgen är ramverkets grund och har alla grupper, utan att en modul väljs. Chatten är en modul när appen ger den ett kort (`hubb`). Då får den samma rad under Verktyg och samma ikon i huvudet som Ekonomi. Pinnen "Visa i huvudmenyn" sätts i modulens inställningar från 0.89.0. Lifehub gör det för `meddelanden` från 0.88.0. Den är på från början: en ny grupp får den i `moduler` och i `huvudmeny`, och en grupp som aldrig sparat valet får samma sak i klienten tills ägaren stänger av.

- **Registret är manifestet.** En modul med ett kort har `hubb: { ikon, rutt, startsida, delar }` i `defineModule` (se
  [Modulkontraktet](#modulkontraktet)). Ramverket vet aldrig vad Ekonomi är, bara att en modul med id `ekonomi` finns.
- **`OpsGruppHubb`** ritar hubben för en grupp (`grupp`, `moduler`, `activeHref`, `onNavigate`, `sprak`, `info` och `badge`
  per modul-id). ⛔ En modul som appen inte registrerat, eller en med `hubb: null`, ritas inte, och en rad under rutorna
  säger vilken och varför. En grupp utan moduler säger det med gruppens namn. En modul med kort som gruppen inte har
  står som en streckad ruta under rubriken "Verktyg som kan läggas till", också när gruppen redan har appar, och ett tryck
  på rutan installerar den när appen skickar `installera` (ägaren och admin). Rutans namn är "Lägg till Ekonomi" ("Add Finance"),
  och `installera.etikett` byter första ordet. Ger appens `onInstallera` ett löfte visar rutan en snurra och är `aria-busy` tills det
  är klart (0.239.0; före det en knapp **Installera** per rad).
  Från 0.124.0 gäller det också en modul som bara är ett tillägg (`hubb: null` men minst ett `tillagg`): raden saknar ikon och
  säger var appen syns ("Rösta på datum · Syns på: Händelser"). När en sådan modul är installerad står den under rubriken
  **Tillägg i gruppen**, en rad per modul, utan länk, eftersom den inte har någon egen sida. `arBaraTillagg(m)` och
  `tillaggsmodulerIGrupp` i `hubb.js` är beslutet.
  Beslutet bor i **`hubbForGrupp`**, så det går
  att pröva utan att rita. **Rutor (0.239.0, CP 2026-11-18, cllp/lifehub.app#864):** varje installerat verktyg är en ruta, en
  länk till verktygets startsida och inget annat: ingen chevron, ingen utfällning och ingen infolinje. Delarna nås inne i verktyget
  (`OpsModulSida`). Räknaren (`badge`) står som ett litet märke på plattan, och länkens namn är "Ekonomi 3 nya". Tre rutor per rad
  vid 390 px, fyra från 640, fem från 768 och sex från 1024. Mellan 0.83.0 och 0.238.2 hade varje kort för en modul med fler än en
  del en chevron som fällde ut delarna; `OpsHub` (appens egen lista) har den kvar.
- **`hubbPoster(kort, { sprak, info, badge, delar })`** ger samma kort som nav-poster, EN per modul och inga barn: det är vad appen
  skickar som `moduler` till `OpsAppShell`, så att toppradens rullgardin listar modulerna och bara dem. `delar: true`
  (0.83.0) ger korten delarna som `children`. `OpsGruppHubb` ber inte om dem sedan 0.239.0.
- **`huvudmenyPoster({ grupp, moduler, sprak, badge, badgeFler })`** (0.83.0, räknare 0.88.0) ger modulerna vars ikon ska stå i appens huvud: gruppens
  `moduler` i den ordningen, filtrerade på gruppens `huvudmeny`, med manifestets `hubb.ikon` och `hubb.rutt`. Tom när
  fältet saknas. `badge` och `badgeFler` är samma kartor som `hubbPoster`, nycklade på modul-id, så en fäst ikon kan visa olästa. Appen ritar raderna som `OpsIconLink` i `actions`, där den vill ha dem. `huvudmeny` är ägarens fält
  (`AGARGRUPPFALT`), en delmängd av `moduler`. Ägaren ändrar det med reglaget "Visa i huvudmenyn" under varje installerad
  app. Från 0.89.0 ritas reglaget bara i modulens inställningar (`OpsModulRam`), inte i `OpsGruppFormular` och inte i `OpsModulInstallningar`. Gruppvyn installerar och avinstallerar. En avinstallerad app tas ur `huvudmeny` i samma sparning. `OpsModulInstallningar` länkar till läget när appen ger `hrefFor`.
- **`OpsModulSida`** är modulens insida (`modul`, `activeHref`, `hubHref`, `onNavigate`, `sprak`, `children`): "‹ Tillbaka"
  till hubben, modulens namn, och en rad **länkar**, en per del, med den öppna delen understruken. Raden är en, och rullar
  i sidled när den inte får plats (0.88.0: 0.87.0 bröt den på flera rader). Omslaget har `min-w-0`, annars växer flexbarnet
  och sidan rullar i stället för raden. `children` är delens vy; appens router väljer den. Vilken del som är öppen avgör **`modulLage`**:
  modulens egen adress är startsidan, och en undersida till en del markerar delen.

### Modulens inställningar (0.88.0)

Samma mekanism för varje modul. Ekonomi, Bibliotek och nästa modul deklarerar inte en egen pinne och inte en egen panel.

- **Pinnen** har id `VISA_I_HUVUDMENYN` (`visaIHuvudmenyn`). Den härleds ur `groups.huvudmeny` och skrivs tillbaka dit.
  `sattHuvudmeny(lista, modulId, pa)` lägger till eller tar bort ett id utan att röra de andra.
  `huvudmenyInom(lista, moduler)` behåller bara moduler gruppen har. En modul med `hubb` får pinnen av
  `installningarFor(modul)`. En modul utan kort har ingen pinne: ikonen kommer ur kortet. Modulen får inte deklarera samma id.
- **Egna fält** står i manifestets `installningar`. Värdena sparas per grupp och modul, i en samling appen namnger.
  `createModulinstallningskalla({ source, collection, groupId, skapare })` läser och skriver. `las` kastar inte.
  `installningsVarden({ modul, grupp, sparade })` ger kartan panelen visar: pinnen ur gruppen, övriga ur det sparade,
  och ett fält som saknas får sitt förval.
- **`OpsModulInstallningar`** listar installerade moduler (0.88.0, omgjord 0.89.0). `agare` krävs som `true` eller `false`.
  Reglagen ritas inte här. `onSpara`, `onSparaHuvudmeny` och `sparade` kastas. `hrefFor` ger länken Inställningar,
  `onNavigate` tar klicket. Utan adress står det att inställningarna öppnas i appen. Orden ligger i `ORD_OPSMODULINSTALLNINGAR`.

### Taket för huvudmenyn (0.177.0)

CP 2026-11-02 20:58, skärmbild från telefonen: sju appar hade "Visa i huvudmenyn" och toppraden klippte den sista ikonen. Beslutet ("4, kör"): man får välja fyra, och vad som syns följer bredden.

- **`HUVUDMENY_MAX`** (4) är hur många appar man får välja. Skrivvägen nekar fler, med orden i `ORD_HUVUDMENY_FULL` ("Toppraden rymmer 4. Ta bort en först."): `byggGrupp` med modulerna, `sattHuvudmeny` och reglaget "Visa i huvudmenyn" i modulramen, som är avstängt för en app som inte redan står där och säger varför på svenska och engelska. Läsvägen kastar aldrig på längden, så en grupp som redan har sju går att läsa.
- **Vad som syns i toppraden följer bredden, mätt** (`npm run check:huvudmeny`, Chromium, med hemikon, gruppmärke, Inkorg och avatar): 1 appikon ryms vid 320 px, 2 vid 360, 3 vid 390 och 768, 5 vid 1024 och 8 vid 1280 (mätt 2026-11-20). **`HUVUDMENY_BAND`** är de fyra bredderna med antal platser och klassen som döljer något just där.
- **Det som inte ryms ligger bakom « (0.247.0, cllp/lifehub.app#909, CP: "fälla ut med en << som visar fler i sidled").** `OpsAppShell` ritar alla ikoner med `kvarIHuvudet` och sätter « (`OpsHuvudmenyFler`, orden i `ORD_OPSHUVUDMENYFLER`) direkt efter den sista. Ett tryck visar de dolda ikonerna på en vågrät rad direkt under toppraden, högerställd under knappen. « tar en plats: ryms tre och gruppen har fyra syns två och «. Från `lg` syns högst `HUVUDMENY_MAX`, och en grupp med fler har resten bakom « på alla bredder. **`huvudmenyFordelning(antal)`** ger klasserna: `ikon[k]` döljer ikon k i raden, `fler[k]` döljer den bakom «, `knapp` döljer « där alla ryms. Det är CSS, inte en mätning vid körning, så raden hoppar inte.
- **Varje app står på exakt ett ställe på varje bredd:** i toppraden eller bakom «, aldrig båda, aldrig ingenstans och aldrig i Meny (där den låg till och med 0.246). Provet kräver detta vid 15 bredder för 1, 2, 3, 4 och 7 appar, och mätningen i Chromium är sedd falla åt tre håll (`--bevisa`).
- **Långtryck på en appikon** ger "Ta bort från huvudmenyn" när appen skickar `apparArk.onSparaHuvudmeny` (samma callback som `ModulRam.onSparaHuvudmeny`) och `apparArk.farAndra` är sant. Utan callback ritas inget långtryck.

### App-arket och modulramen (0.89.0)

CP 2026-10-09, med en bild av Outlook på telefonen. Ett tryck på Appar (sedan 0.227.0 Verktyg) öppnar ett ark ovanför flikraden. Samma dag: pinnen, ikonen, synligheten, kopplingarna och modulens egna fält har en plats, modulens ram.

- **`OpsApparArk`**, orden i **`ORD_OPSAPPARARK`**. `OpsAppShell` tar `apparArk`: `{ moduler, grupp, farAndra, onOrdning?, onSparaHuvudmeny?, href? }` (`onSparaHuvudmeny` 0.177.0: långtryck på en appikon i toppraden tar bort den ur huvudmenyn, se [Taket för huvudmenyn](#taket-för-huvudmenyn-01770)). Utan propen navigerar Verktyg. Med den är fliken en knapp i bottenraden och i huvudet från `md`. Arket har rollen dialog, fokusfälla, dimning, handtag, och stängs med dimningen, drag nedåt eller Escape. `farAndra` krävs som `true` eller `false`. Byt ordning syns bara när det är sant, och sparar hela `groups.moduler` via `onOrdning`. Sista rutan är Alla appar (`href`, förval hubbens adress). Ett långt tryck öppnar `?lage=installningar`. På `md` och uppåt är innehållet en panel under huvudet. `apparArk.utanLankar` (cllp/lifehub.app#1856) är adresser som inte ritas i arket, till exempel Inkorg och Sök när de redan står i toppen. De står kvar i Anpassa och i ordningen.
- **`OpsModulRam`**, orden i **`ORD_OPSMODULRAM`**. `OpsModulSida`, `OpsBibliotek` och `OpsMeddelanden` tar `ram`. Bibliotek och Meddelanden kräver också `activeHref` och `modul` när `ram` är satt. Meddelanden kräver `tillbaka.hubHref`. Kugghjulet och Klar sitter i huvudets bakre kant när `farAndra` är sant: på Tillbaka-raden när den finns, annars på rubrikraden. I Meddelandens lista är kugghjulet sista kontrollen. En fäst modul har ingen Tillbaka, varken i visning eller i inställningar. (0.158.0) **Ordning** i Allmänt är pilarna ←/→ (`Flytta vänster/höger`, gråa i ändarna, fokus går till den andra pilen när en blir grå) och en förhandsvisning av ikonraden med appen markerad: huvudmenyns fästa appar när appen är fäst, annars alla. `ram.appar` (`{ id, namn?, ikon? }[]`) ger ikonerna och namnen; varje rad har ett läsbart namn för skärmläsare. ⛔ Brytande, litet: `ORD_OPSMODULRAM.upp` och `.ned` är borta (ersatta av `vanster` och `hoger`). Ikon-raden är skrivskyddad.
- **`LAGE_PARAM`** är `lage`. **`INSTALLNINGSLAGE`** är `installningar`. **`arInstallningslage`**, **`medInstallningslage`** och **`utanInstallningslage`** läser och skriver adressen. Övriga parametrar och ankaret står kvar.
- **Kopplingar.** Manifestets `kopplingar` är id, namn, hint och behörigheter. Läget (ansluten, ej ansluten, fel, senaste synk, feltext) skickar appen in på `ram.kopplingar`. En hemlighet kastas i manifestet och kopieras inte ur läget. Ramverket lagrar den inte. Appen använder identitetens valv.
- **`ram.dold` (0.216.0, cllp/lifehub.app#776).** `{ sv, en }` med skälet till att en installerad app inte syns i gruppen (i LifeHub: hubbadmin har gjort den otillgänglig). Läsvägen filtrerar bort den, men ramen får den sparade raden så att På och Ordning inte tappar det dolda. Med `dold` är "Visa i huvudmenyn" av och låst, skälet står under Allmänt och som hint, och pinnen står kvar sparad. Utan `dold` är reglaget på bara när appen är på och fäst (`moduler` ∩ `huvudmeny`, samma som `huvudmenyPoster`), aldrig för en pinne till en app som inte är på.
- **`ram.egnaForst` (0.147.0).** Ordningen är Allmänt, Kopplingar, Egna inställningar. En app vars egna inställning styr vilka kopplingar som visas (Ekonomi väljer område, och området avgör vilka banker som går att koppla) skickar `egnaForst: true`, och hela avsnittet "Egna inställningar" (manifestets fält, appens `egna` och Spara) står då före Kopplingar. Utelämnad, eller `false`, är ordningen som förut. Det finns fortfarande bara ett avsnitt med den rubriken, och ett avsnitt som inte ritas lämnar ingen tom plats. `ram.kropp` ersätter standardavsnitten som förut.
- **Det som inte finns.** Ingen egen ikon per grupp, ingen behörighetslista per modul, ingen ny samling och inget nytt gruppfält. Ikonen är manifestets. Synligheten följer av På och Visa i huvudmenyn. Ett avsnitt utan kopplingar utelämnas, och ett utan egna fält och utan slot utelämnas. Admin ser ytan när appen sätter `farAndra`, och reglerna släpper fortfarande bara in ägaren på `moduler` och `huvudmeny`.
- **Inställningsraderna (0.90.3).** `OpsSwitch` tar `placering`: `spar` i formulär, `rad` i modulens inställningar. `rad` gör hela raden till träffyta, minst 44 px på varje bredd, med hjälptexten under etiketten. På, pinne, ordning och egna boolean-fält ritas om i samma varv som trycket. Sparningen går i bakgrunden, och ett avslag ställer tillbaka utkastet och skriver en liten felrad. Ordningen är pil upp, `3/4`, pil ned. Ikonraden öppnar manifestets ikon.
- **`modulinstallningsregelfragment(namn)`** limmas in efter `regelfragment()`. Aktiv medlem läser. Ägaren som är en
  person skriver, som sig själv, med serverns klocka. Admin skriver inte. Agenten skriver inte. Radering nekas.
  Dokumentets id (`modulinstallningsId`) måste vara kroppens egen grupp och modul (0.93.0), annars kunde ägaren av en
  grupp skriva på en annan grupps id och låsa ute den gruppens ägare.
  Gruppen dokumenteras inte om: en egen samling, för gruppreglerna ligger redan på uttryckstaket. Appen behöver
  inte deploya fragmentet förrän den skriver samlingen. Pinnen behöver ingen ny gruppregel.

### Hjälp i två lager (0.92.1)

CP 2026-10-10: hjälpen ska ha grundfunktioner som alltid finns, och ett avsnitt per installerad app.

- **`GENERELL_HJALP`** / **`GENERELL_OMRADEN`** / **`GRUND_ID`**: Kom igång, Kalender, Ärenden och inkorg, Grupper och medlemmar, Inställningar och konto. Texten bor i ramverket och bär båda språken (0.307.0): rubrik, fråga och svar som `{ sv, en }`, sökorden som `{ sv: [...], en: [...] }`. `GRUND_ID` är `grund` i djuplänken.
- **`hjalp` på modulen**: `{ rubrik, avsnitt: [{ id, fraga, svar, sokord }] }`. Utelämnat blir `null`. En avinstallerad app (inte i `groups.moduler`) syns inte. ⛔ Inte samma sak som `kallor.hjalp`. **`byggModulHjalp`** bygger fältet; **`MAX_HJALP_AVSNITT`** är taket. Två former, och `rubrik` avgör (0.307.0): tvåspråkig, där varje fält är `{ sv, en }` och ett saknat språk kastar med sökvägen (`hjalp.avsnitt[0].fraga.en`), eller utlagd, där fälten är strängar som appen redan lagt ut på ett språk. Ett avsnitt blandar inte formerna. Agenters manifest är tvåspråkigt.
- **`hjalpPaSprak(kalla, sprak, prefix?)`**: lägger ut en tvåspråkig källa (`{ rubrik, avsnitt }` eller `{ rubrik, omraden }`) på ett språk. Ingen tyst reserv: ett fält utan språket kastar med sökvägen. En utlagd källa lämnas som den är.
- **`saknadeHjalpsprak(kalla, prefix?)`**: vakten, sökvägarna som saknar ett språk (`agenter.avsnitt.vad-ar-agent.fraga.en`). En sträng räknas som saknad. Tom lista: allt finns på båda språken.
- **`OpsHjalpSida`**: tar `moduler` och `grupp`, söker över båda lagren, ritar Grundfunktioner först och sedan apparna i gruppens ordning. `hash` aktiverar djuplänk. Sidans ord kommer ur **`ORD_OPSHJALPSIDA`** på språket ur `OpsSprakProvider` (eller `sprak`), och sektionerna läggs ut på samma språk; appens `title`, `description` och `sokHint` går före ordboken.
- **`hjalpSektioner({ moduler, grupp, sprak })`**, **`sokHjalp`**, **`sokAvsnitt`**, **`hjalpUtdrag`**, **`aktivHjalpSektion`**: sektionerna ur grupp + moduler, sökning och aktiv djuplänk.
- **`hjalpAnkare` / `hjalpAdress` / `lasHjalpAnkare`**: `#hjalp/<modulId>` (grund är `GRUND_ID`).
- **Modulramen** visar frågetecknet när `modul.hjalp` finns, och leder till hjälpsidan. **`OpsViewHeader`** tar `hjalpHref` för samma gest i vanliga vyer.
- **Agenter** bär hjälp i `agenterManifest`. Övriga appar deklarerar `hjalp` i sitt eget manifest.

### Agenter (0.90.0, inställningsvyn 0.90.2)

CP hittar agentens inställningar för långt från samtalet. Modulen använder samma ram som övriga appar. Visningen listar gruppens agenter. Kugghjulet, och ett tryck på agenten i chatten, öppnar inställningarna för just den agenten.

- **`OpsAgenter`**, orden i **`ORD_OPSAGENTER`**, manifestet **`agenterManifest`**. Appen kör manifestet genom `validateModuler`. ⛔ Sedan 0.304.0 (cllp/lifehub.app#1151) bor manifestet i `src/lib/agenterManifest.js`, som inte importerar vyn: en app som läser det vid start får inte längre med `OpsAgenter` i startbunten. Exporten från `ops-framework` och från `OpsAgenter.jsx` är oförändrad. Sedan 0.90.6 är `hubb` null: Agenter är inte en app och syns inte i Verktyg. **`utanAgenterSomApp`** tar bort id:t ur gruppens `moduler` och `huvudmeny`. **`modulerIAppar`** tar bort den ur katalogen. `inomInstallningar` ritar listan och inställningarna utan modulramen, så gruppens inställningar kan bädda in dem. `ram.kropp` ersätter de tre standardavsnitten när modulramen används, och `rubrikNamn` sätter agentens namn i rubriken. Utan `kropp` ritar `OpsModulRam` Allmänt, Kopplingar och egna som i 0.89.0.
- **Översikten** är ett kort: bild, namn, roll, på eller av, och en modellväljare. På och av ritas när `kanVaxla` är sant och anropar `onVaxla({ id, status })`, samma anrop som gruppsidans strömbrytare. Ett val på kortet sparas direkt med `onSparaModell({ id, leverantor })`, men bara när appen skickar `modellvalAktivt` (0.93.0). Förvalet är falskt: väljaren är märkt "Kommer", alla val är avstängda, ingen Spara ritas, `onSparaModell` anropas aldrig och vyn säger aldrig "Sparat.". Slå på det först när appens funktioner läser fältet. Märket är medlemskapets bild och sparas inte här.
- **Fyra rader** öppnar ett avsnitt i taget. Adressen får `avsnitt=om`, `kan`, `kunskap` eller `modell`. En tom eller okänd parameter är översikten. Om agenten är namn, roll och beskrivning, sparade med `onSparaIdentitet`. Vad den kan är verktygen: etiketten är beskrivningen, aldrig id:t, och `onSparaVerktyg` tar samma karta som förut. Kunskap och minne är instruktioner, kunskap och minne. Modell och nycklar är avancerat: samma väljare, en sparknapp, och länken "Hantera nycklar i Mitt konto" (`nycklarHref`, eller `valvHref` när den första saknas). Ramverket ritar ingen nyckel och lagrar ingen. `byok` tas emot och ritas inte: nycklarna hör till kontot.
- **`AGENTMODELLER`**, **`FORVALD_AGENTMODELL`**, **`ERSATTA_AGENTMODELLER`**, **`modellUrId`**, **`modellKanValjas`**. Listan är en modell per leverantör som kan chatta. Förvalet är Gemini Flash Lite (`gemini-3.5-flash-lite`) och kräver ingen nyckel. `ERSATTA_AGENTMODELLER` säger vilken modell som ersatt ett pensionerat id (0.218.1: 2.5-modellerna, som Google stängt för nya projekt), och `modellUrId` slår upp det, så att ett sparat val med ett gammalt id inte tyst blir förvalet. Övriga är valbara när leverantören står i `kopplade`: `google`, `openai`, `anthropic` och `xai` (Grok). Utan listan är de avstängda, med länken Koppla nyckel. `valvHref` är adressens mål. Utan den pekar länken på `#agent-nycklar` i avsnittet. Ett okänt id ritas inte.
- **Sparat.** Varje avsnitt har sin sparknapp, och modellvalet på kortet sparas när det ändras. När anropet går igenom står det "Sparat.". Saknas sparfunktionen står det att sparandet inte är kopplat, och ingenting skrivs. Import av en fil går genom `onLasSkill`, som appen äger. Appens funktioner läser fältet: i lifehub slår `modellFor` upp `agenter/{agentId}.modell` i `AGENTMODELLER`, och ett par utan träff ger appens egen modell (`MODELL`). Ett sparat val med ett pensionerat id ska slås upp genom `ERSATTA_AGENTMODELLER` också där, annars faller det tyst till appens modell.
- **`AGENTER_ID`** är `agenter`. **`AGENT_PARAM`** är `agent`. **`agentIHref`** läser id:t, tom sträng när parametern saknas. **`medAgent`** sätter det och kastar på ett tomt id. **`agentInstallningsHref`** är samma adress med inställningsläget. Övriga parametrar och ankaret står kvar.
- **`granser` krävs.** Talen bor i appens validering. En kopia i ramverket hade varit en andra sanning. `agenter` krävs som en lista, och en tom lista skrivs ut. `listfel` är texten när listan inte gick att läsa. Utan den är en tom lista noll agenter.
- **`OpsGruppFormular` får inga agentfält.** En installerad modul med kort och `installningarHref` länkar till sina inställningar. Det är länken till Agenter.

En modul utan egna fält utelämnar `installningar` eller skriver `[]`. Pinnen finns ändå när modulen har ett kort.
- **`valbaraModuler(moduler)`** är det ägaren väljer bland i `OpsGruppFormular` (prop `moduler: { valbara, farAndra }`,
  bara redigeringsläge och bara den som får ändra: ägaren eller en admin, sedan 0.128.0, lifehub.app#252; den gamla `agare` kastas). ⛔ Sedan 0.60.0 (#251)
  är det **alla** registrerade moduler, också de utan kort, och varje rad bär "Syns på: ..." härlett ur manifestet
  (`synsPa`). En modul utan kort men med tillägg är inte en saknad rad i `hubbForGrupp`; en utan kort och utan tillägg är det.
- **Kärnmoduler (0.106.0, #386).** `karna: true` i `defineModule` gör modulen till en del av ramverket: den finns alltid i varje
  grupp, står aldrig bland det som kan installeras (hubbens lista, Redigera grupp) och dess På går inte att stänga av i appens
  inställningar. **`medKarna(ids, moduler)`** är läsvägen: gruppens `moduler` med de kärnmoduler som saknas sist. Hubben, arket,
  huvudmenyn, tilläggen, navigationen, hjälpen och typerna läser genom den, så en grupp som sparats utan kärnan får tillbaka den
  när den läses, och nästa sparning skriver den med. **`arKarna(m)`** och **`karnmoduler(moduler)`** svarar på frågan för en modul
  och för registret. Hur många moduler som helst kan vara kärna. Meddelanden och Inkorgen är tänkta som kärna (CP 2026-10-14): appen sätter `karna: true` på deras manifest.

**Gamla adresser.** Bokmärken och länkar i Inkorgen pekar på adresser som fanns före flytten. Appen skriver en lista, och
**`byggOmdirigeringar`** validerar den vid uppstart:

```js
const OMDIRIGERINGAR = byggOmdirigeringar(
  [
    { fran: "/oversikt", till: { modul: "ekonomi", del: "oversikt" } },
    { fran: "/inkomster", till: { modul: "ekonomi", del: "inkomster" } },
    { fran: "/hub/ekonomi", till: { modul: "ekonomi", del: null } }, // null: modulens egen adress, alltså startsidan
  ],
  moduler,
);
omdirigera("/inkomster?ar=2026", OMDIRIGERINGAR); // "/ekonomi/inkomster?ar=2026"

// Appens prov: adresserna som fanns före flytten, ur routern, inte ur listan ovan.
kontrolleraOmdirigeringar({ gamla: ["/oversikt", "/inkomster", "/hub/ekonomi"], omdirigeringar: OMDIRIGERINGAR, moduler });
```

⛔ **Målet är ett id, inte en adress.** Adressen härleds ur manifestet, så en del som flyttar tar sina omdirigeringar med sig,
och ett id som inte finns kastar vid uppstart. ⛔ `del: null` skrivs ut, en utelämnad `del` kastar. ⛔ En gammal adress får
inte vara en adress som lever i en modul, och inte ligga ovanför en (undersidor följer med: `/kontakter/anna` blir
`/ekonomi/kontakter/anna`, och `?` och `#` följer också med). ⛔ **`kontrolleraOmdirigeringar` jämför mot vad som FANNS**, inte
mot omdirigeringarna själva: en lista jämförd med sin egen kopia kan inte bli röd (arbetsreglernas punkt 4). Golv: minst en adress.

`OpsHub` och `OpsHubModul` finns kvar för appar som inte flyttat än. De ritar appens egen lista och vet inget om grupper.

### Typografin

Storlek, radhöjd, vikt och spärrning bor på ETT ställe: `typografi.roller` i
`tokens/sessionstudio-profil.json`, som `scripts/generate-tokens.mjs` skriver till
`tokens.css`. Tio roller (0.31.2), avlästa ur SessionStudio med fil och rad. ⛔ **Ingen ramverkskomponent skriver
`text-xs/sm/base/md/lg/xl`, bara en roll** (`check-typografi` och `check-skalyta` avsnitt 20 mäter det):

| Roll | Storlek / radhöjd | Används till |
|---|---|---|
| `text-sida` | 1,25 rem / 1,75 rem, 600 | sidans rubrik, SS `text-xl` (`GroupDetailView.jsx:95`) |
| `text-titel` | 1,125 rem / 1,75 rem, 600 | händelsekortets titel, SS `text-lg` (`TodayView.jsx:89`); SS har 700 (lifehub.app#165 beslut 3a) |
| `text-rubrik` | 1 rem, 600 | dialog- och panelrubrik (`SettingsView.jsx:161`); SS har 700 |
| `text-brod` | 1 rem / 1,5 rem | brödtext större än etikett, SS `text-base` (`SearchView.jsx:157`) |
| `text-etikett` | 0,875 rem / 1,25 rem | radens etikett, kortets meta, faktarader, hjälptext på Idag, segmentpillret: SS `text-sm` (`:228`, `TodayView.jsx:91/258/438`) |
| `text-meta` | 0,75 rem / 1 rem | chips, märken, tidsstämplar: SS `text-xs` (`TodayView.jsx:650`) |
| `text-sektion` | 0,75 rem, 600, spärrad | sektionsrubrik, plus `uppercase text-accent` (`:174`) |
| `text-hjalp` | 0,6875 rem (11 px) | hjälptext under en rad i inställningar (`:276`) |
| `text-liten` | 0,625 rem (10 px) | bottenradens etikett, flikar, avataretikett (`MobileTabBar.jsx:87`) |
| `text-mikro` | 0,5 rem (8 px), 700 | räknemärkets siffra (`AppHeader.jsx:222`) |

SS har två responsiva par och ramverket följer dem exakt: kortets metarad `text-meta sm:text-etikett` (12 px under 640 px, 14 från; SS `text-xs sm:text-sm`, `TodayView.jsx:83`) och korttiteln `text-titel sm:text-sida` (18 / 20 px; SS `text-lg sm:text-xl`, `:89`). Allt annat är en storlek på alla bredder. Text utan roll ärver 16 px från `body`, och det är det som gav "diffar
i textstorlek" på Idag (0.31.1): ge alltid elementet en roll.

⛔ **Vikter (0.94.0, lifehub.app#165, CP 2026-10-10 beslut 3a):** tre vikter i vanlig yta, 400 (bröd, fält, listtext), 500 (emfas, `font-medium`, rollen `liten`) och 600 (alla rubrikroller). **700 finns bara på räknemärkets siffror** (`mikro`, `raknare`). Vikten är **rollens**: `text-rubrik font-semibold` är överflödigt och `font-bold` fälls överallt. CP: "väldigt stor text på många ställen och bold. Vi ska ha det nättare." Fältet är `text-brod` (16 px, iOS zoomar annars) och `md:pointer-fine:text-etikett` (14 px) från `md` med en exakt pekare (beslut 2a+c). Se `docs/typografi.md`.

**Publika sidor (0.94.0)** har egna roller, `text-publik-rubrik`, `text-publik-sida`, `text-publik-block`, `text-publik-ingress`, `text-publik-brod` och `text-publik-eyebrow`, och en egen rubrikfamilj, `font-display-publik` (serif). Se [Publika sidor](#publika-sidor-och-brand-0940).

Radhöjderna är `--leading-tight` (1,25) och `--leading-normal` (1,5). **`check-typografi`**
fäller en literal storlek (`text-[13px]`), `font-size:`/`font-family:` i komponenter, `font-bold` och en vikt som rollen i samma klasssträng redan bär (0.94.0), och
kan köras av en app mot sin egen källkatalog. Inställningsvyn (`OpsKatalogInstallning`,
`OpsModulKataloger`, `OpsField`) använder rollerna: sektionsrubrik, etikett och hjälptext, kort
`rounded-base border p-5`, `gap-3`, och rader som bryter sin text i stället för att flöda ut.

### Vakter

| Vakt | Vad den bevisar |
|---|---|
| `check-closed-api` läser strängar som strängar | `scripts/lib/kallkod.mjs` stryker kommentarer utan att tro att `accept="image/*"` är en. Den gamla strykaren slukade allt från snedstreck-stjärnan i strängen till nästa kommentarslut: synligt som en falsk positiv, osynligt som ett hål där riktiga brott passerade oläsa |
| `check-types` (`tsc --checkJs`) | JSDoc-typerna kontrolleras, och `.d.ts` följer med paketet |
| `check-docs` | varje exporterat namn och varje vakt är omnämnd i README, och antalet komponenter stämmer |
| `check-tokens` | elva regler i tokenkontraktet, plus golv mot fel fil. ⛔ **#167:** SessionStudios utseende är en fristående fixtur, `tokens/sessionstudio-profil.json` (färger, radier, typografiskala, ikonlinjebredd, kort, diagramfärger, rörelsetider, topprad), mätt ur `/home/user/sessions-platform` med fil och rad. `scripts/generate-tokens.mjs` skriver ur den in i `tokens.css` mellan markörer. Regel 8/9 (tidigare två handskrivna listor med SessionStudios tal, #157/#164) är nu EN regel: kör generatorns egen funktion mot fixturen och kräv byte-för-byte-likhet med vad som faktiskt står i filen. Regel 11: fixturen har ett eget golv. `npm run generate:tokens` körs i `prebuild`/`pretest`/`precheck:types`, som versionskonstanten |
| `check-exports` | den publika ytan stämmer med modulerna, inget internt läcker |
| `check-closed-api` | ingen primitiv tar `className`, ingen app lappar, ingen ad-hoc-färg |
| `check-css-build` | bygger CSS på riktigt och läser i resultatet |
| `check-delbarhet` | (0.156.0, #465) **en lat sida i en app drar in sin del av ramverket först när sidan laddas.** Bygger en tillfällig app med Vite mot paketet installerat som en länk i `node_modules` (så att `exports` och `sideEffects` är de riktiga): startfilen importerar `OpsButton`, en lat sida importerar `OpsMeddelanden` och `OpsBibliotek`. Kräver att de två ligger i den lata sidans bit och inte i startfilen, med golv för att sidan faktiskt fick dem och att startfilen fick `OpsButton`. `--bevisa` slår ihop samma `dist` till en enda fil (som före 0.156.0) och kräver rött för båda |
| `check-fonts` | typsnittet hämtas med `<link>` i mallen, aldrig med en `@import` som ignoreras |
| `check-chart-colors` | diagrampaletten **mäts**, i båda lägen och mot ramverkets egna ytor. Den enda regeln i repot som inte går att bedöma med ögat: identitetstonerna såg rimliga ut och föll på tre av fem kontroller |
| `check-token-overrides` | en konsumentapps stilrot följer kontraktet. ⛔ `@source` ska peka på `node_modules/ops-framework/` (0.68.0): en sökväg via det gamla scopade namnets katalog ger en ostylad app utan fel |
| `check-gammalt-namn` | (0.68.0, #270) det gamla scopade paketnamnet och tarbollens gamla filnamn kommer inte tillbaka. Läser varje fil i repot, golv 713 som följer med (röd mer än 20 procent över; 751 filer mättes 2026-10-08 när 0.84.0 mergades in i 0.85.0, och 618 låg mer än 20 procent under); undantag `CHANGELOG.md`, `create-ops-app/` och README:s stycke om namnet före 0.67.0 (tak 2, exakt: färre träffar är också rött, så att taket sänks). Planterat i `test-guards` |
| `check-scaffold` | en app skapas, installeras, kör sin egen grind och **mäts i en riktig webbläsare vid 390, 768 och 1280 px**, plus ett temapass som bevisar att mörkt läge når den renderade sidan och att reglagets tumme är målad ur tokens. ⛔ Noll reglage på de mätta rutterna är ett **brott** och inte en tystnad: mallens primitivsida har ett, så noll betyder att mätningen inte ser appen |
| `test-viewport-guard` | **bryter mot alla sex påståenden i layoutmätningen och kräver rött.** ⛔ Skrevs efter att `check-scaffold` visat sig vara den enda vakten i huset som ingen sett faila: ordet "scaffold" förekom noll gånger i `test-guards.mjs`, samtidigt som den bär hela mobilgolvet. Provar mot en HTML-fixtur med samma form som en ops-app, eftersom en defekt per scaffold hade kostat tio minuter för att bevisa en if-sats. Kräver en webbläsare och ligger därför i CI:s scaffoldjobb, inte i `npm run check` |
| `check-data-layer` | en databas-SDK importeras bara i en adapter, aldrig i en vy |
| `check-config-requirements` | **anropar varje `create*`-fabrik utan argument och kräver att felet nämner fabrikens eget namn.** ⛔ Kravet är namnet och inte "kastar något": en destruktureringskrasch ÄR ett kast, den ser ut som en kontroll, och den säger `Cannot destructure property 'db' of 'undefined'` i stället för vad appen glömde. Varje fabrik måste dessutom vara klassificerad, så en ny fabrik ingen tagit ställning till blir röd i stället för tyst utanför. ⛔ Fångade fyra av nio fabriker som bröt mot en regel som stod som text i tre filer |
| `check-node-side` | webbsidan rör inte `src/nodee/`, och nodsidans exporter är dokumenterade. Skiljer på **körimport** (hamnar i bundlen, alltså ett läckage) och **JSDoc-typimport** (når aldrig bundlen, men vänder beroendet så nästa person lägger körkod intill typen). Proven är undantagna, eftersom de måste nå koden de provar, och **omvägen genom dem är stängd**: ingen annan fil får importera provkatalogen, annars når nodsidan bundlen i två hopp. ⛔ Fångade två fel i sin egen PR: kontraktet låg på nodsidan, och undantaget för proven var först ett hål |
| `check-page-frame` | basskiktets `html`-regel reserverar rullningslistens plats (`scrollbar-gutter: stable`), och (0.95.0) basskiktet målar rullningslisten ur tokens på varje yta: `* { scrollbar-width; scrollbar-color }` för Chrome, Edge och Firefox och `::-webkit-scrollbar-thumb` för Safari, utan hårdkodad färg. ⛔ En enda CSS-rad som **ingen provsvit kan se**: jsdom kör ingen CSS och ingen komponent importerar tokenfilen, så raden kan försvinna med hela sviten grön. Utan den hoppar varje ops-plattform cirka 15px i sidled när listen slås av och på, och symptomet rapporteras inte som en bugg utan som att appen känns ostadig. Läser `html`-regeln och inte hela filen, och räknar en bortkommenterad rad som borttagen |
| `check-slider` | `.ops-reglage` målar tumme och skena ur tokens i BÅDA motorerna. ⛔ Samma osynliga felklass som `check-page-frame`: jsdom ritar ingen tumme, så `reglage.test.jsx` vore grönt även om hela blocket försvann. Utan det blir reglaget inte ostylat utan **fel stylat**, ritat i systemets accentfärg, alltså en färg utanför tokenkontraktet som inte byter med mörkt läge och är olika på olika maskiner. Kräver `appearance: none` på elementet separat (annars ritas webbläsarens egen skena under vår) och avvisar hårdkodade färgvärden i blocket |
| `check-kontrast` | varje text-mot-yta-par komponenterna använder klarar WCAG AA i BÅDA teman, 4,5:1 för brödtext och 3:1 för grafik. ⛔ Finns för att ett FANTOMTOKEN tog sig hela vägen förbi grinden: notischippet skrev `text-on-accent`, och `--color-on-accent` har aldrig funnits. Tailwind skriver då `color: var(--color-on-accent)`, som resolvar till ingenting, så texten ärver föräldern. I ljust tema såg det rimligt ut; i mörkt blev ljus text på krämfärgad yta, och det upptäcktes av en människa med en telefon. `check-token-overrides` läser appens CSS, `check-closed-api` bryr sig om vem som får ta emot `className`, och ingen av dem tittar på om ett token finns. ⛔ Paren står utskrivna och härleds INTE ur klasserna: en parser som gissar vilken bakgrund en text ligger på blir fel i första kapslade fallet, och en vakt som har fel ibland stängs av. ⛔ `ink-muted` ger 3,65:1 mot `raised` och bär därför aldrig information, bara dekor och avstängda kontroller |
| `check-statusord` | ingen gränssnittssträng kallar en **status** för **läge**. Taxonomin heter Status sedan CP:s beslut 2026-09-25 (cllp/bolag-ops#359), och ett fält som heter `status` i koden men "Läge" på skärmen tvingar varje läsare att hålla två ord för en sak. ⛔ Ordet står på ett sextiotal rader i `src/`, och nästan alla är riktig svenska om något annat: "mörkt läge", "nolläget", "radläget". Vakten använder därför den regel svenskan själv har: är `läge` **efterled** är det ett tillstånd eller en position och går fritt, är det **förled** (`lägesfilter`, `lägesväljare`) eller fristående är det taxonomin och fälls. ⛔ Läser bara stränglitteraler utanför kommentarer, och inga prov: ett resonemang om varför en kontrast mättes i mörkt läge ska inte fälla ett bygge. ⛔ Undantagen bär ett skäl som säger vilken ANNAN betydelse ordet har, och ett undantag som slutat matcha är också rött. ⛔ Går att peka mot en katalog, så bolag-ops kör samma vakt mot sin egen `web/src` |
| `check-datumnamn` | inga **månads- eller veckodagsnamn skrivna för hand**. `Intl` kan dem i varje språk; en egen lista kan ett, och ramverket hade två (`MONTH_NAMES` och `WEEKDAYS`) som var hela skälet till att kalendern inte gick att visa på engelska. ⛔ Vakten hämtar namnen den letar efter ur `Intl` själv: en vakt mot handskrivna ordlistor som bär en handskriven ordlista missar just den stavning någon kopierade därifrån. ⛔ Fäller bara när HELA strängen är ett namn, så "17 september 2026 mättes" går fritt: ett datum i en text är ett exempel. ⛔ `maj`, `mars` och `March` är undantagna som enskilda ord, eftersom de också är vanliga ord och en planet |
| `check-gruppfarg` | (0.65.0, #265) **varje gruppkulör håller kontrasten** i ljust och mörkt läge. En grupp väljer bara kulör; ljusheten och mättnaden står i `tokens.css` (`--gruppmarke-*`). Vakten räknar alla 360 kulörer mot plattan (golv 4,5:1, initialer är text) och mot canvas, surface och raised (golv 3:1, WCAG 1.4.11), både med CSS Color 4:s gamut-kartläggning och med Chromiums klippning per kanal, och skriver ut tabellen för de tolv snabbvalen. ⛔ Talen läses ur tokens.css, aldrig ur en kopia. Golv: 12 kulörer i tabellen, minst 300 olika ritade ikonfärger av 360 per läge (en mättnad 0 i temat klarar kontrasten men gör alla kulörer grå), tre ytor per läge |
| `check-gruppikoner` | (0.65.0, #265) gruppikonernas katalog (`gruppikonkatalog.generated.js` och `.jsx`) är i takt med `scripts/generate-gruppikoner.mjs`: urvalet, Lucides sökord ur `lucide-static/tags.json` i SAMMA version som `lucide-react`, och att varje namn finns som export. Ikonen sparas som sitt namn, aldrig som index |
| `check-gruppmarke` | (0.70.0, lifehub.identity#27) **`ops-framework/gruppmarke` når aldrig React.** Följer grafen från `src/gruppmarke/index.js` och kräver att den bara når filer under `src/lib/` och inga paket alls, att varje export står i README, och golv på 8 filer och 20 exporter. `check-gruppikoner` täcker sedan 0.70.0 också SVG-datan (`gruppikonsvg.generated.js`), som blir röd när den ligger efter komponenterna |
| `check-handritade-ikoner` | ingen komponent utanför `icons.jsx` ritar sin egen `<svg>` eller `<path d=`. ops-framework#164: krysset stod handritat på tre ställen (`OpsCalendar`, `OpsBottomNav`, `OpsFloatingSummary`), var med sin egen storlek och sitt eget strokeWidth, exakt samma mönster som `counter.jsx` redan lärt oss kostar en bugg per ritning. ⛔ Tre dokumenterade undantag (`OpsActivity`, `OpsSpinner`, `OpsShareChart`) bär var sitt eget skäl i koden och i vakten: en ensam ikon, en ikon som kräver `animate-spin` på själva SVG:n, och en beräknad diagramgeometri, inte en ikon. Ett fjärde `<svg>` utan ett likadant undantag är ett fynd. ⛔ Golv på 30 lästa filer, så en trasig sökväg inte blir tyst grön |
| `check-ikonlexikon` | en ikon, en betydelse: `IKON_FOR` får inte ha två betydelser med samma Lucide-ikon (identitet, så alias räknas), måste vara fryst, och ingen fil i `src/components` eller `src/lib` får importera en ikon ur kartan direkt ur `lucide-react`. cllp/lifehub.app#634: skjutreglaget betydde filter, Inställningar och platsväljaren på samma skärmar. ⛔ Mäter inte att `ReglageIkon` sitter på ett filter: det hade krävt att matcha `aria-label` mot betydelsen, ett närvarogrep. Golv: minst 10 betydelser och 50 lästa filer, och en `import * as` ur Lucide är rött, inte tyst |
| `check-en-karta` | **(cllp/lifehub.app#1842, CP 2026-12-29: "för helvete inte två uppsättningar") Life Hub har EN karta.** Fäller ett kartbibliotek utanför `OpsKartaVy.jsx` (import, CDN eller global), en adress till kartrutor eller höjddata utanför `lib/karta.js`, en vädertjänst i en kartfil utanför `data/kartvader.js`, och HTML ur text i en kartfil. En app kör den mot sin kod: `node node_modules/ops-framework/scripts/check-en-karta.mjs web/src functions`. Bevisad röd mot verktyget Kartors egen motor (23 fel). |
| `check-utvecklarord` | **(0.69.0, #274) inga utvecklarord i det användaren ser.** Läser JSX-text, strängar som ensamma barn i JSX, båda grenarna i en ternär, ordböckernas `sv:`/`en:` och värden på användartextnamn (`title`, `description`, `label`, `placeholder`, `hint`, `aria-label`, `rubrik`, `beskrivning`, `hjalp`, `etikett` och namn som slutar på `Text`, `Etikett`, `Label`, `Rubrik`, `Titel`, `Beskrivning`), efter att kommentarer räknats bort, och larmar på seedad/seedade/seedning, samlingen/samlingens/samlingar, standardvärden, driftsättning, repots, Firestore och kodnamn i versaler (`SLAGBETEENDEN`, `MODUL_TYPER`). ⛔ CP 2026-10-06 fick "Samlingen är tom, så appen ritar repots standardvärden" i Inställningar. Ett `throw new Error(...)` och en loggrads `text` läses inte: de är skrivna för en utvecklare. Golv 150 filer, 400 texter och ett golv per mönster i ramverket (ett mönster som slutar matcha syns inte i summan), 5 filer och 10 texter i en app (`node node_modules/ops-framework/scripts/check-utvecklarord.mjs web/src`) |
| `check-skaparnamn` | **(0.135.0, lifehub.app#409) en vy ritar aldrig vem som skrev något utan att gå genom `skaparensNamn` / `namnMedVia`.** Tre krav: ingen vy läser `skapadAv.namn` rakt av (kommentarer räknas inte), de sex vyer som ritar en skapare (`VYER` i skriptet: `Ursprungsrad`, `OpsBibliotek`, `OpsBeskrivenApp`, `OpsKommentarer`, `OpsMeddelanden`, `OpsKatalogInstallning`) anropar funktionen, och chatten (`OpsMeddelanden`) skriver `namnFor(<meddelande>.av)` rakt av högst `TAK_CHATT` gånger, de ställen som medvetet ritar personen utan märke (avatar, jämförelsen mot `NAMN_SAKNAS`). ⛔ Taket får bara sjunka. Gästvyerna, minnets `lyftAv` och utskriftsjobbets `av` är medvetet utan, med skälet i skriptets huvud. Golv 90 filer. Bevisad åt båda hållen i `test-guards` (hakparentesläsning, en vy som slutar anropa funktionen, en vy som försvunnit ur listan, ett för högt chatt-tak, ett omnämnande i en kommentar som inte räknas) |
| `check-no-app-content` | **(0.149.0, #7) ingenting som tillhör en person eller ett bolag ligger i ramverket.** Läser varje textfil under repots rot (utom `node_modules`, `dist` och `.git`) och letar efter FORM, aldrig efter ord: personnummer och samordningsnummer (tio eller tolv siffror med bindestreck eller plus, rimligt datum och giltig Luhn-kontrollsiffra), organisationsnummer (tredje siffran 2 eller högre, giltig Luhn), IBAN (landets längd ur ISO 13616-tabellen `IBAN_LANGD` avgör hur många tecken som prövas, så att "SEK" eller ett årtal efter kontot inte hindrar träff; giltig mod 97-summa; ett land utanför tabellen prövas inte) och nyckelformat: privata nycklar (PEM) samt API-nycklar för GitHub, Google, AWS, Slack, Stripe, Anthropic och npm. ⛔ Kontrollsiffran är med flit: ett tiosiffrigt löpnummer med bindestreck ser ut som ett personnummer, och en vakt som larmar på löpnummer stängs av. ⛔ Skriver aldrig ut själva uppgiften, bara fil, rad och sort, eftersom en vaktutskrift hamnar i en CI-logg. ⛔ Tystnad är inte rent: en fil som inte gick att läsa och en symbolisk länk är brott, binära filer avgörs av en NUL-byte i innehållet (inget filformat i en lista) och räknas upp PER ÄNDELSE i utskriften; UTF-16 med BOM (Windows) avkodas och läses; en binär fil vars ändelse också finns bland trädets textfiler (en `.md` med NUL-byte) är ett brott och inte en tyst överhoppad fil, med ändelserna härledda ur trädet. Personnummer avgränsas mot siffror och bokstäver, inte mot bindestreck och understreck (`kund-...`, `id_...`). Golv på antalet lästa textfiler (`GOLV_FILER` i skriptet). Beslutet 2026-10-26 (CP, "Kör och förenkla"): den första skissen hade också en tillåtlista över vilka filer ramverket får bestå av, bankgiro, belopp i kronor och plattformsnamn; de stryks (ständigt röd, för många falska positiva). Mot `main` gav vakten noll träffar, så det finns inget tak att sätta: varje träff är röd. `test-guards` bygger varje uppgift vid körning (inga litteraler i filen, vakten läser den också), har dessutom uppgifter vars kontrollsiffra är känd utifrån (publicerade exempel, räknade för hand), så att en luhn med fel paritet blir röd, kräver rött för varje form med rätt sort och rätt fil, och grönt för sådant som bara liknar (fel kontrollsiffra, tidsstämpel, version, för kort nyckel). Ingår i `npm run check` |
| `check-komponenter` | (lifehub.app#1840) varje del som lämnas ut ur `src/components` står i `KOMPONENTER.md`, eller i vaktens undantagslista med skäl. Röd också när listan namnger en `Ops`-del som inte finns. |
| `check-hopsatta-delar` | (lifehub.app#1840) filfält, urklipp, portaler, felrader, listor och råa knappar som byggts för hand. Tak per regel som bara får sjunka; ett för högt tak är rött. I en app: `node node_modules/ops-framework/scripts/check-hopsatta-delar.mjs src/verktyg --tak-filfalt=N --tak-urklipp=N --tak-portal=N --tak-felrad=N --tak-lista=N --tak-knapp=N` (standard 0, `--golv-filer=N`). |
| `check-fasta-ord` | (lifehub.app#1840) egna poster för de fasta orden, orden "installera" och "påslagen" om verktyg, och egna `klockslag`, `narText` och `toLocale...String` utanför `format.js`. Samma flaggor: `--tak-fastaord=N --tak-verktygsord=N --tak-egentid=N`. |
| `check-server-provning` | (lifehub.app#1840) `status !== "aktiv"`, meningarna "Du är inte med i gruppen." och "Logga in först.", egna `nej` och `andrad`/`andrat` i svar. `--tak-status=N --tak-nekande=N --tak-egetnej=N --tak-andrad=N`. Egna kodtabeller räknas inte än. |
| `check-vantar` | **(0.141.0, CP 2026-10-23: "Medans man kopplar måste man få en progress. Detta glömmer vi ofta.") varje knapp som startar ett anrop väntar synligt.** Läser komponenterna som syntax (`@babel/parser`) och fäller en `OpsButton` vars `onClick` startar ett anrop men inte ger löftet vidare (`() => { void spara(); }`, `() => void spara()`) och saknar `busy`, en rå `<button>` som startar ett anrop utan `aria-busy`, och en `type="submit"` i ett formulär vars `onSubmit` startar ett anrop utan `busy`. "Startar ett anrop" är `await`, `.then(` eller en `on...`-prop som filens JSDoc deklarerar med `Promise`. Undantag är kommentaren `vantar-ej: <skäl>` (minst 20 tecken) för det optimistiska och det som har en egen statusrad. ⛔ Tak 7 som bara får sjunka, ett undantag som inte täcker något är ett fel, golv 60 filer, 250 knappar, 60 anropande handlare och 30 löftesprops. **(0.142.0, #440)** också `OpsSwitch`, `OpsCheckbox` och `OpsSelect`: ett val vars `onChange` startar ett anrop måste ge löftet vidare (`valet-svaljs`), och komponenten själv måste lägga `onChange` genom `useLofteVantan` (`val-utan-vantan`), golv 29 val. Bevisad åt båda hållen i `src/__tests__/vakt-vantar.test.jsx` (19 prov) och mätt röd mot origin/main (19 brott). Skillen `interaktionsdesign`, avsnitt 7. **(0.245.0)** Med en katalog som argument läser den katalogen (relativt arbetskatalogen, rekursivt, utan prov) i stället för ramverkets komponenter, med appens egna mått: `--tak=N` (standard 0), `--golv-filer=N` och `--golv-knappar=N` (standard 1). En katalog som inte finns, en tom katalog och en okänd flagga är röda, och ett tak över antalet undantag är rött. Förut användes argumentet aldrig, och lifehub.apps `check:vantar src` var grön utan att ha läst en av appens filer |
| `check-avdelare` | (0.319.0, #1312) Syntaxbaserad inventering av riktade kantklasser, linjetoken, hr och separatorer i komponenterna. Läser minst 150 filer. Taket är 74 kandidater efter den första städningen från 87 och måste sänkas när antalet minskar. Motiverade informationslinjer har `streck-ok: <skäl>` på träffens rad; korta, felplacerade och döda undantag är röda. Genomskinliga geometrikanter räknas inte som synliga streck, men färg vid till exempel hover upptäcks. Vanliga hela fält- och knappramar räknas inte. Nio riktade prov och en verkligt röd mutation bevisar detekteringen. Vakten ersätter inte browsermätningen av vad som syns. |
| `check-vantelage` | **(0.229.0, CP 2026-11-14: "progressbars som rör sig överallt där vi behöver vänta") varje väntläge på data är `OpsVantar`.** Röd för en `role="status"` i `src/components` med väntetext (Läser, Hämtar, Laddar, Sparar, Väntar, Skickar, Kontrollerar och de engelska), med en uppslagsnyckel som säger väntan (`o("hamtar")`, `bildHamtas`), med `aria-busy` eller `data-*="hamtar"`, och för en annonserande `OpsSpinner`. Undantag med skäl i `scripts/lib/vantelage.mjs` (ett: `OpsLaddaSkelett`), ett dött undantag är rött. ⛔ Golv 150 filer, 60 statusytor, 30 `OpsVantar`. Bevisad åt båda hållen i `src/__tests__/vakt-vantelage.test.jsx`, och att raden rör sig mäts i `check-skalyta` avsnitt 65 |
| `check-agentmarke` | (cllp/lifehub.app#1633) Agentens märke i Chromium på 390 och 1280 i båda teman: samma yttermått och plats som människans avatar i medlemslistan, antennen oklippt av varje förälder, väljarens 32 val minst 44 px, och de 24 ikonerna i en egen lat bit. `node scripts/check-agentmarke.mjs --bevisa` klipper föräldrarna och kräver rött |
| `check-webblasarkontroller` | **(0.95.0) inga ostylade webbläsarkontroller, i ramverket eller i en app.** Fäller `<select`, `<datalist`, `createElement("select")`, `type="date"`, `"time"`, `"datetime-local"`, `"month"`, `"week"` och `"color"` (som attribut, escapat i en sträng, som `el.type = ` och via `setAttribute`), och ett **synligt** `<input type="file">` eller `type="range"`: ett sådant fält får bara finnas dolt (`hidden`, `sr-only`, `opacity-0`) bakom ramverkets knapp, eller som `ops-reglage`/`ops-ratt-input`. Läser `.js`, `.jsx`, `.ts`, `.tsx` och `.mjs`, och strängar räknas: Identity bygger HTML i strängar. ⛔ CP 2026-10-13, med webbläsarens grå `<select>` under AI-nycklar i Life Hub Identity: "Det skall aldrig finnas en ostylad komponent som använder webläsarens scroll eller style." Ramverket hade själv en rå `<select>` i `OpsBibliotek` och två synliga filfält, trots att `OpsSelect` förbjöd det i en kommentar. Undantagslistan står i vakten med skäl, och den är tom. Golv 150 filer i ramverket, 5 i en app (`--golv=N`). Taket är noll i ramverket; en app med kända fynd sätter `--tak=N`, och vakten är röd både över och under taket så att det bara kan sjunka. I en app: `node node_modules/ops-framework/scripts/check-webblasarkontroller.mjs src` (mallen från `create-ops-app` kör den i `check`, i CI och i grinden). Rullningslistens utseende vaktas av `check-page-frame` |
| `check-typografi` | **inga egna storlekar eller typsnitt förbi tokens.** Fäller `text-[13px]`, `text-[0.7rem]`, `font-size:` och `font-family:` i `src/components` och i en konsuments källkatalog (`node .../scripts/check-typografi.mjs src`), efter att kommentarer räknats bort. ⛔ 0.29.1 hade tio `text-[Npx]` i fem komponenter, var och en med sin egen vikt: ingen hade ett namn att rätta. Golv 60 filer för ramverket, 5 för en app (`--golv=N`). Se [Typografin](#typografin) |
| `check-brand` | **(0.94.0) en instans brandfil och egen CSS, och det publika skalet, mätt i en riktig webbläsare** (Chromium, fail-closed). Bygger CSS som en konsument gör och mäter `getBoundingClientRect` och `getComputedStyle`: brandfilen ändrar appens rubrik, den publika rubriken, märket och primärknappen i ljust och mörkt läge; en egen olagrad regel slår ramverkets utan `!important`; toppradens logga ligger på samma pixel på startsidan och en innehållssida i 1280 och 390 px och efter scroll; mobilmenyn öppnas och stängs; ingen horisontell scroll i 390 px; SessionStudios och Life Hubs brandfil ger sina toner. Kontrasten räknas för varje text mot sin bakgrund i båda brandfilerna (WCAG AA), med SessionStudios egna undantag som golv som bara får sjunka. ⛔ `--bevisa` kör vakten mot sig själv och kräver rött utan `@layer ops-ramverk`, rött för en brandfil utan typsnittsraden och rött när toppraden läggs i en smal centrerad kolumn. Golv 100 mätningar. `npm run check:brand` |
| `check:konto` (`scripts/konto-matt.mjs`) | **(0.150.0, #352) kontot i den publika toppraden trycker inte ut raden, mätt i Chromium** i 320, 360, 390, 768 och 1280 px: ingen horisontell rullning, loggan på samma plats med och utan konto, minst 16 px mellan loggan och kontoklustret, klustret inom radens marginal, kontot inom toppradens höjd, hamburgaren under `md` och Logga in och accentknappen ersatta. Golv: 5 vyportar och 40 mätningar; fail-closed utan webbläsare. `--bevisa` ritar ett för brett konto och kräver rött. Ingår i `check:all`, inte i `check` |
| `check:kalenderramar` (`scripts/kalenderramar-matt.mjs`) | **(0.151.0) dagens ramar, högst två inuti varandra, mätt i Chromium** i 320, 390, 768 och 1280 px, i lägena tre kalendrar med ram och en: rätt antal ramar per dag, den inre inuti den yttre med minst en pixel luft på alla sidor, en yttre kant på 2 px och en inre på 1 px under 640 px (2 från 640 px) i olika färger, siffran, märkena och pillren innanför den innersta ramen, brickorna ovanpå, och **den yttre ramens läge exakt som i 0.150.0** (0 px från kantlådan under 640 px, 3 från 640). **Lagerbrickan för ramar som inte får plats (tillägg):** "+1" för tre kalendrar och "+2" för fyra (ingenting med två), dagens namn säger det, brickans innehåll ryms innanför cirkelns kant, och den krockar inte med siffrans glyfer, ramarna (z-index och pixlar) eller tillgänglighetsbrickan (16 px mellan överkanterna som sedan 0.61.0). Golv: 4 vyportar, 150 mätningar och minst 16 dagar med två ramar; fail-closed utan webbläsare. `--bevisa` mäter EN ram per dag (så som 0.150.0 ritade) och kräver rött. Ingår i `check:all`, inte i `check` |
| `check:tryckytor` (`scripts/tryckytor-matt.mjs`) | **(0.153.0, #460 punkt 1 och 2) tryckytor och överlapp på listrader, knappar, bilagor och toasten, mätt i Chromium** vid 390 och 1280 px med samma kriterier som lifehub.app:s `check:layout` (#246): varje kontroll en tumme ska träffa är minst 44 px hög på telefon (en länk i löptext är undantagen), inga två kontroller i samma lager skär varandra mer än 4 px med den ena överst, och ett tryck i radens hörn och mitt träffar raden (titelknappen eller en kontroll på den). Mäter `OpsEventList` i fyra former (med och utan pillrad och datumrad, med ärendenummer, utfällning och titeln som knapp eller länk), `OpsButton` i `sm`, en filbilaga i en kommentar och toastens åtgärd, och **skriver ut radernas höjd** så att en ändring som gör dem högre syns som en siffra. Golv: 20 kontroller per bredd, varje slag sett, fyra rader med titel; fail-closed utan webbläsare. `--bevisa` planterar en tryckytebugg och en överlappsbugg och kräver att just de blir röda; `--dist <fil>` mäter en annan version; `--rapport` skriver ut varje slags mått. Ingår i `check:all`, inte i `check` |
| `check-skalyta` | **skalets yta mätt i en riktig webbläsare** (Chromium, fail-closed): ingen avgränsare närmare en annan än 24 px i menyn (arket vid 390 och rullgardinen vid 1280), huvudets ikonknappar som 36 px cirklar med 44 px träffyta och mittlinjer inom 1 px, loggan utan text och inte högre än toppraden, radens 12 px och hover i `--color-raised`, inställningsvyn utan horisontell överflödning vid 390 px, bottenraden med `fasta`. ⛔ jsdom kör ingen CSS, så fem av CP:s sex punkter 2026-09-29 gick grönt genom hela provsviten. Körs i CI-jobbet som redan har en webbläsare (`scaffold`), inte i `check`. `--utan-fasta` provar samma vakt mot en äldre `dist`, `--bilder <mapp>` skriver skärmbilderna |
| `check-kontrollyta` | **(0.95.1) rullningslistens tumme och väljarens listbredd, mätta i Chromium** (fail-closed, startad utan `--hide-scrollbars` så att listen ritas). Listor på `canvas`, `surface` och `raised` och en `OpsSelect` i ett 640 px fält, i ljust och mörkt läge, 1440 och 390 px. Tummens ritade pixel ska nå 3:1 mot ytan i vila och med pekaren på tummen, och vara minst lika stark med pekaren på ytan och på tummen som i vila; väljarens lista ska vara minst lika bred som knappen. ⛔ 0.95.0:s halvgenomskinliga tumme gav 2,16 till 2,34:1 i mörkt läge och syntes knappt i Life Hubs Idag, och listan i Identitys AI-nycklar var 150 px under ett 640 px fält. jsdom ser ingetdera. Golv: en ritad list och en tumme per lista, sex alternativ i väljaren. Körs i CI-jobbet med webbläsare, inte i `check`. `--dist` och `--tokens` mäter en annan version, `--bilder <mapp>` skriver skärmbilderna och `--montage <före> <efter> <ut>` sätter ihop montaget. Tummens kontrast räknas också ur tokens i `check-kontrast` |
| `check-typografimatning` | **(0.136.0) komponenternas storlek och vikt ritad mot det SessionStudio ritar, mätt i Chromium** (fail-closed). Ritar `scripts/lib/typografi-yta.jsx` (ramverkets riktiga komponenter) i 1280 och 390 px och kräver samma beräknade storlek och vikt som SS för varje rad i `typografi.element.lista` (`tokens/sessionstudio-profil.json`, mätt mot SS egen CSS): kryssrutans och reglagets etikett 14, flik 12/500, banner och tomt läge 14/500 och 12, hjälptext 11, och `body` med ordavstånd 0.06em och kantutjämning. ⛔ CP 2026-10-21 ("tjockt och stort"): typsnittet var rätt men komponenterna valde fel roll (16 px och 600 där SS har 14 och 500), och ingen enhetsprövning ser det. Golv 12 element, och ett element som inte hittas är ett brott. `--bevisa` kör vakten med ett inplanterat brott per påstående. Mot 0.135:s komponenter 24 avvikelser, mot 0.136 noll. Körs i CI-jobbet med webbläsare. `npm run check:typografimatning` |
| `check-linjering` | **(0.287.0) det som ska stå i linje gör det, mätt i Chromium** (fail-closed). Ritar `scripts/lib/linjering-yta.jsx` (ramverkets riktiga komponenter) i 1280 och 390 px: värdena i `OpsAttributes` börjar på samma x på varje rad (eller under etiketten på telefon), frågetecknet i `OpsViewHeader` står kvar intill rubriken när förklaringen fälls ut, och en `OpsBanner` med bara rubrik har rubriken mitt för knappen. ⛔ CP 2026-12-02 ("Ikoner som hoppar", "Kolla vad fult"): värdena låg 51 px isär, frågetecknet flyttade sig 652 px och banderollens rubrik stod 12 px för högt, och inget enhetsprov såg det. Golv tio rader. `--fore=<dist/index.js>` mäter en annan byggd version. Mot 0.286.0 röd på alla tre, mot 0.287.0 grön. `npm run check:linjering` |
| `check-textstorlek` | **(cllp/lifehub.app#873) textstorleken Liten, Mellan och Stor ritad, mätt i Chromium** (fail-closed). Ritar `scripts/lib/typografi-yta.jsx` på 390 och 1280 px i alla tre lägen och kräver: Mellan oförändrad (SessionStudios tal), Liten och Stor lika med Mellan gånger faktorn ur `TEXTSKALOR` för varje rad i `typografi.element.lista`, radhöjden i px med samma faktor, `body` likaså, och ett fält på minst 16 px med pekskärm (`pointer: coarse`) i alla tre lägen, så att iOS inte zoomar. Golv 12 element per läge och bredd. `--bevisa` kör fyra inplanterade brott, och `--tokens=<fil>` mäter en annan tokenfil (mot origin/mains: 114 brott). `npm run check:textstorlek` |
| `kanon-skills` | **(0.136.0) skills till konsumenterna, genererad kopia med vakt.** `node node_modules/ops-framework/scripts/kanon-skills.mjs [--skriv] [--rot=<katalog>]` skriver paketets skills med `konsument: true` till konsumentens `.claude/skills/<namn>/` (en agent läser inte `node_modules`) och blir röd när kopian saknas, ligger efter, har en kvarglömd fil eller är föräldralös. En handskriven skill med samma namn skrivs aldrig över, egna skills rörs inte. Golv: minst en distribuerad skill. `npm run kanon:skills` och `check:kanon-skills` finns i appmallen |
| `check-paket` | **paketet går att installera och använda av någon som inte har repot.** Packar precis som utgivningen gör, installerar tarbollen i ett TOMT projekt med `--omit=dev` och importerar nodsidan, alltså samma tre steg som Firebase byggcontainer. ⛔ Fångar utgivningens klassiska fel: `exports` pekar på en fil som finns i arbetskopian men inte i tarbollen, så allt är grönt i repot och paketet är tomt hos den som installerar. ⛔ `--omit=dev` är hela provet: en nodsida som råkat importera esbuild eller vitest fungerar i repot och faller vid första anropet i molnet. ⛔ Kräver också att versionen är semver och har ett avsnitt i `CHANGELOG.md`. ⛔ Den bevisar INTE att en Firebase-deploy fungerar, den containern går inte att köra i CI. ⛔ `--struktur` kör bara de billiga reglerna och ligger i `npm run check`; hela vakten är ett eget jobb i CI och ett steg i utgivningen |
| `check-changelog-taggar` | **varje publicerad tagg har en egen rubrik i `CHANGELOG.md`** (0.82.0, granskningen av PR 314). Läser `git tag -l 'v*'` och kräver `## X.Y.Z` för varje vX.Y.Z. ⛔ Skälet: PR 314 tog bort rubriken `## 0.80.1`, och `check-paket` var grön eftersom den bara läser versionen som ska taggas härnäst. ⛔ Golv: minst 10 lästa taggar, så en utcheckning utan taggar blir röd och säger hur de hämtas, i stället för grön på tomt. CI hämtar dem med `fetch-tags: true`. ⛔ Tak: 0, alla 82 taggar hade en rubrik när vakten skrevs. Ligger i `npm run check` |
| `check-lasversion` | **`package.json` och `package-lock.json` säger samma version** (0.93.0). Tre tal ska vara lika: `package.json`.version, lockfilens `version` och `packages[""].version`. ⛔ Skälet: mätt på main 2026-10-12 stod `package.json` på 0.92.5 och lockfilen på 0.92.4, och ingenting kontrollerade det. ⛔ Golv: tre lästa tal, så en avkortad lockfil blir röd i stället för grön på två tal. Provad rött och grönt i `test-guards`. Ligger i `npm run check` |
| `check-adoption` | en pågående upprensning går framåt, aldrig bakåt. ⛔ Kollar också, om konsumentens `package.json` finns intill `adoption.json`, att `scripts.check` innehåller `check:fonts` (ops-framework#164): mallen lägger raden i `create-ops-app`, men en app som fanns innan uppdateringen ärver den inte automatiskt, och en check-kedja utan `check:fonts` är lika oskyddad som innan den vakten skrevs |
| `test-guards` | **bryter varje regel ovan och kräver rött** |

⛔ Den sista är inte en extra finess. **En vakt ingen sett faila är en
förhoppning.** Vi har haft vakter som var gröna i månader för att de läste fel
fil, jämförde en lista mot en kopia av sig själv, eller blev gröna av tom indata.

#### Mobilgolvet mäts, det lovas inte

Alla tester utom ett kör i jsdom, och **jsdom lägger ingen CSS alls**. Där är
`hidden md:flex` osynligt: båda navigeringarna finns i DOM:en och testet kan
inte se vilken en användare faktiskt möter. Det hålet lät två navigeringar bära
samma namn i veckor utan att något blev rött.

Därför öppnar `check-scaffold` den byggda appen i Chromium vid **390 px** och
**768 px** och mäter tre saker som antingen är sanna eller falska:

1. **Sidan är inte bredare än fönstret.** Blir den det namnges elementet som
   sticker ut, med sina koordinater. Något som medvetet scrollar i sidled, som
   en tabell inuti ett kort, räknas inte.
2. **Exakt en navigering syns per bredd.** Bottenraden under `md`, toppraden
   från `md`. Två synliga samtidigt är två sanningar om var man klickar.
3. **`main` har botteninset minst lika stort som bottenraden.** Utan det ligger
   sista raden i innehållet bakom baren, och det upptäcks först när någon undrar
   var deras sista post tog vägen.

Och i ett andra pass vid 390 px, i **både ljust och mörkt läge**:

4. **Sidans bakgrund är en annan färg i mörkt läge än i ljust.** ⛔ Ingenting
   mätte det förut. `check-chart-colors` läser färgvärden ur tokenfilen, men att
   temaväxlingen faktiskt NÅR en renderad sida stod bara som ett löfte. Ett
   `@media (prefers-color-scheme: dark)`-block med ett stavfel i selektorn är helt
   tyst: filen ser komplett ut, sviten är grön, och appen är ljus i mörkt läge hos
   användaren.
5. **Varje reglage är minst 44px högt i den renderade rutan.** En klass som lovar
   `h-11` bevisar ingenting i jsdom, där `h-11` och ingenting alls ser identiska ut.
6. **Accentfärgen finns i varje reglages bild, i båda lägen.** Alltså att tumman
   är vår och inte webbläsarens egen i systemets accentfärg.

⛔ **Punkt 6 behövde en bild, och det är inte en pixeljämförelse.** Tumman finns
bara som ett leverantörsspecifikt pseudoelement och går inte att läsa: mätt,
`getComputedStyle(el, "::-webkit-slider-thumb")` svarar `rgba(0, 0, 0, 0)` för
bakgrunden och `129px` för bredden, alltså elementets egen ruta. Den vägen ser ut
att fungera och svarar med skräp. Mätningen fotograferar därför elementet och
räknar bildpunkter i accentfärgen: en 20px tumme ger 268 träffar, samma sida utan
tumregeln ger 0. Det är **en räkning av en färg**, inte en jämförelse mot en
referensbild, så den bryr sig inte om typsnitt, form eller kantutjämning och blir
inte röd av en avsiktlig designändring.

⛔ Går Chromium inte att starta blir vakten **röd**, inte överhoppad. Frestelsen
är att hoppa över tyst så att grinden går igenom på en maskin utan webbläsare,
men då är den grön av att inte ha tittat. Sätt `OPS_CHROMIUM` till en körbar
Chromium om den ligger på en egen plats.

**Appen kör samma mätning på sina egna sidor.** Mallappen har två rutter och
nästan inget innehåll, alltså låg mätningen först precis där problemet inte var.
Därför följer den med som ett kommando:

```bash
npx ops-viewport dist --routes /,/kostnader,/tillgangar,/schema
```

Rutterna är appens beslut; ramverket vet aldrig vilka sidor en plattform har.
Mätningen ligger redan i mallens `check` och `gate`, med bara `/` i listan, och
⛔ **den listan ska fyllas på**. Mäts bara startsidan är grinden grön för en sida
av tio, och det är exakt så horisontell scroll hann ligga kvar i en app tills
någon klickade igenom den för hand. `playwright` är en valfri peer: den finns i
mallens devDependencies, men webbläsaren hämtas en gång per maskin med
`npx playwright install chromium`.

#### Träffytan är 44 px på telefon

Klickbara ytor har `min-h-11` under `md`. På `md` och uppåt släpps golvet där det
gör layouten onödigt luftig, eftersom en muspekare är exakt och en tumme inte är
det. Det gäller även ytor som inte ser ut som knappar: en kryssrutas träffyta är
**hela raden**, inte rutan, och en utfällbar rubrik är 44 px hög även när texten
är mindre.

---

### En hubbs egna färger vid körning (0.218.0)

CP 2026-11-11 (cllp/lifehub.app#786): en hubbs administratör ska kunna sätta hubbens färger i hubbinställningarna, "samma ställe där man bestämmer vilka appar som får installeras". Ramverket äger mekaniken, appen äger var paletten sparas och vem som skriver den. Allt står i `src/lib/palett.js`.

| Export | Vad |
|---|---|
| `STANDARDPALETT` | förvalets fyra färger per läge, genererade ur `tokens/sessionstudio-profil.json` (samma tal som `tokens.css`) |
| `PALETT_LAGEN`, `PALETT_NYCKLAR` | `ljus` och `mork`; `bakgrund`, `yta`, `text` och `accent`. En palett är exakt de åtta färgerna |
| `PALETT_HEXFORM`, `arHexfarg`, `normaliseraHex` | en färg sparas bara som `#rrggbb` med små bokstäver. `normaliseraHex` gör `#ABC` och `1f1f25` till formen |
| `lasPalett`, `byggPalett` | läser ett dokument (en halv eller felformad palett är ingen palett) och bygger det som sparas (kastar på allt annat) |
| `harledPalett`, `PALETT_TOKEN` | ramverkets token ur de fyra färgerna: ytstegen, den dämpade texten, linjen, accentens hover och toner, och kontrastfärgen på accenten. Härledda, aldrig lagrade |
| `granskaPalett`, `kontrastkvot` | paren komponenterna ritar, med samma ribba som `check-kontrast` (4,5:1 brödtext, 3:1 grafik), på de härledda värdena. Varje fynd bär en mening på svenska och engelska. Tom lista betyder att paletten håller |
| `palettTillCss`, `tillampaPalett`, `PALETT_STIL_ID` | stilen i dokumentet: ljust i lagret `theme` som `--color-*`, mörkt olagrat som `--dark-*`, alltså brandkontraktets platser. `null` tar bort stilen helt, och då är appen exakt som utan funktionen |
| `palettStil` | ett läges token som stil på ett element, för en förhandsvisning i en avgränsad ruta |
| `OpsPalettForhandsvisning`, `OpsFargruta` | förhandsvisningen av en palett i ett tema (bakgrund, ett kort med rubrik och detalj, en linje, en knapp i accenten, texterna är appens) och rutan bredvid ett färgfält. ⛔ I ramverket och inte i appen: båda behöver en färg som bara finns vid körning, och appens ESLint fäller varje `style` och hexsträng |
| `OpsFargval`, `ORD_OPSFARGVAL` | (0.219.0, cllp/lifehub.app#798) färgväljaren: ett fält med rutan och färgkoden, och ett tryck öppnar en ruta vid fältet (alla bredder, som `OpsDatePicker`) med reglage för kulör, mättnad och ljushet (HSL) och färgkoden att skriva i. Props: `value` (det som står i utkastet, också en halv kod), `onChange` (reglagen ger `#rrggbb`, koden det som skrivs), och `palett`, `lage`, `nyckel` för skalan: med dem tonas den del av ljusheten som inte håller ned och den som håller ramas in, och under reglaget står var det håller, var färgen står, åt vilket håll den ska ändras och knappen "Använd närmaste som fungerar". `value` ersätter `palett[lage][nyckel]`; något som inte är en palett ger reglagen utan skala. I en `OpsField` (etikett, hjälp, fel) eller med `ariaLabel`. Escape stänger och fokus går tillbaka till fältet. ⛔ **(0.238.0, cllp/lifehub.app#882) En färgväljare överallt, `slag`:** `"fri"` (förval, ovan), `"kulor"` för grupp, profil och kalender (bara kulören: ett reglage 0 till 359, de tolv förslagen, förhandsvisning i ljust OCH mörkt läge, och med `standard` och `aterstall` en återställning; värdet in är lagringsformen, ut alltid `kulor:<grader>`; ingen färgkod) och `"palett"` för kategorierna (`platser`: `{ varde, namn, klass }`, inget reglage; platsen in och ut). Kategorierna behåller slagpalettens platser: kontrasten håller med kulör, men prickarna ska gå att skilja åt utan ord (delta E 15), och två kulörer med fast ljushet skiljs bara av vinkeln |
| `OpsFargvalLat`, `ORD_OPSFARGVAL_LAT` | (0.238.2, cllp/lifehub.app#883) samma färgväljare, inläst när den ritas. Samma props som `OpsFargval`. Medan biten hämtas står en ruta i fältets form med ramverkets väntan (`OpsVantar`) och "Hämtar färgväljaren" (`aria-busy`), och går den inte att hämta står en mening i stället. `OpsGruppmarkeValjare` ritar den här, så att reglagen, paletten och kontrastparen inte följer med grupp- och profilformuläret in i appens startfil (`check:delbarhet` vaktar det). Ritar en app färgväljaren i en vy som redan är lat räcker `OpsFargval` |
| `hallbarLjushet(palett, lage, nyckel, farg, skala?)` | (0.219.0) var på ljushetsskalan färgen håller mot palettens andra färger, prövat genom samma granskning som `granskaPalett` och bara med paren som hänger på färgen. Ger `intervall` (procent, `{ fran, till }`, tom lista: ingen ljushet håller med den kulören och mättnaden), `haller`, `riktning` (`"ljusare"`, `"morkare"` eller `null`), `narmaste` (närmaste `#rrggbb` som håller, samma kulör och mättnad), `narmasteLjushet` och `fynd` med de mätta kvoterna. `skala` (`{ kulor, mattnad }`) är kulören och mättnaden för skalan, för grått som saknar egen kulör |
| `palettBesked(palett)` | (0.219.0) granskningens fynd som besked per läge och färg: `rader` ("Accenten i ljust tema är för ljus. Gör den mörkare.", med `riktning`, `narmaste` och fynden; färgen som behöver minst ändring står först, och en färg står bara om den lagar något), `lagenMedFel` (för en röd prick på lägets flik, tom: båda håller), `iAnnatLage` (raden i det ena läget när det andra har fel: `iAnnatLage.mork` är "Ljust tema behöver ändras innan du kan spara.") och `ovriga` (fynd ingen färg kunde knytas till, ska vara tom) |
| `riktningsbesked(omfang)` | (0.219.0) det korta beskedet om åt vilket håll, utan färgens namn ("För ljus. Gör den mörkare."), på svenska och engelska. Det färgväljaren skriver under reglaget |

⛔ **Vilket värde som vinner var:** inne i appen hubbens färger när de är satta, annars ramverkets token (också över en brandfil, stilen ligger sist). Webbläsarens kant (`theme-color`), manifestet och den inbyggda startskärmen är instansens färger vid bygget och rörs inte: de läses före inloggningen och startskärmen går inte att byta vid körning. Statusfärgerna (fel, varning, klart, info, diagram, gruppkulörer) är ramverkets och följer inte med.

## Publika sidor och brand (0.94.0)

CP 2026-10-12: "Kompositionen med loggan i mitten är inget snyggt. Kolla på sessionstudio. Loggan flyttar sig mellan sidor." och "Det ska vara enkelt att branda en instans och overrida om man så vill med egen css." Ramverket har ett helt **publikt skal**, byggt efter SessionStudios landningssidor men utan adresser, text och bilder (allt kommer som props), och ett **brandkontrakt** så att en instans (en hubb, Identity, SessionStudio när den blir en instans) byter typsnitt, färger och toner i en fil. Hela sidan med tabeller över variabler, lager och props är `docs/brand.md`.

| Export | Vad |
|---|---|
| `OpsPublikSkal` | ramen: toppraden, `<main id="main-content">`, sidfoten |
| `OpsPublikHuvud` | toppraden: liten logga till vänster, länkarna efter den, språkval, Logga in och accentknappen till höger, en meny under `md`. En rad på en plats: loggan ligger på samma pixel på varje sida. `ton` `mork` eller `ljus`, `transparent` över en hjälte, `texter` obligatoriska. `konto` (0.150.0): avataren och dess meny, ritad av appen; ersätter Logga in och accentknappen (i raden och i mobilmenyn) och står under `md` bredvid hamburgaren. `radKlass` och `faltKlass` är exporterade för kontomenyns rader och fält |
| `OpsPublikHjalte` | hjälten; med `bild` fotot i full bredd under en mörk toning, överrad, serifrubrik, ingress, målgrupp och två knappar |
| `OpsPublikBlock` | innehållsblock med `ton` (`ljus`, `accent`, `mork`), överrad, serifrubrik, text, en handling och en bild (`bild`) eller figur (`figur`, en SVG) bredvid, som byter sida (`bildSida`) |
| `OpsPublikUppmaning` | bandet i accentfärgen med rubrik, text och två knappar |
| `OpsPublikFot` | sidfoten: tagline, målgrupp, länkgrupper, copyright |
| `OpsPublikAvsnitt`, `OpsPublikText` | ett avsnitt med rubrik och löptext i läsbredd (65ch) |
| `PUBLIK_KLASS`, `PUBLIK_KNAPP`, `PUBLIK_TONER` | klasserna bakom komponenterna, för den som komponerar själv |

⛔ **Ingen komponent tar `className`.** En publik sida som ska se annorlunda ut ändrar instansens brandfil. **En idé per block:** en överrad, en rubrik, en ingress och högst en handling.

**Brandkontraktet** (`tokens/brand-kontrakt.json`) är det stabila gränssnittet: `--font-display`, `--font-display-publik`, `--font-marke`, accenten i ljust (`--color-accent*`) och mörkt (`--dark-accent*`) läge, märkets mått (`--marke-*`, `--logo-bredd*`) och de publika tonerna (`--color-publik-ljus`, `-ljus-text`, `-ljus-dampad`, `-markering`, `-accentband`, `-accentband-text`, `-accentband-dampad`, `-mork`, `-mork-text`, `-mork-dampad`, `-mork-markering`, `-toning`, `--publik-logga-hojd`). Allt annat i `tokens.css` är internt. Exempel i `examples/brand/`: `brand.css` (en påhittad instans), `sessionstudio.css` (exakt SS värden), `lifehub.css` och `egen.css` (egen CSS).

**Lagren.** Ramverkets egen CSS ligger i `theme`, `base`, `components`, `utilities` och `ops-ramverk`; instansens brandfil och egna CSS står olagrade och vinner därför alltid, utan `!important`. Före 0.94.0 låg mörkerblocken olagrade och slog en instans regel med lägre specificitet.

**Publika roller:** `text-publik-rubrik` (2,25 / 3 / 3,5 rem, 500, radhöjd 1,05), `text-publik-sida` (2,25 / 3 rem, innehållssidans h1), `text-publik-block` (1,875 / 2,25 rem, blockets och avsnittets h2), `text-publik-ingress` (1,125 / 1,25 rem), `text-publik-brod` (1 / 1,125 rem, radhöjd 1,625) och `text-publik-eyebrow` (0,75 rem, 600, spärrad 0,24 em), i steg vid `sm` och `lg`, och läsbredden `max-w-las` (65ch). Luften mellan blocken ägs av ramverket: 96 px mellan två ljusa block och före uppmaningen, 0 mellan olika toner, 80 px (96 från `sm`) mellan en innehållssidas avsnitt. De bor i `typografi.publik` i profilen och genereras till `tokens.css`.

## Biblioteket (0.85.0, #192 skiva 1 till 4)

Gruppens anteckningar, länkar och filer. Analysen står i `docs/beslut/0004-bibliotek-ss-analys.md`. En fil är en post, och MIME avgör vyn. Ett ljud kan bära en utskrift. Samlingsnamnet, sökvägen och vem som är inloggad skickar appen in. En post hör till en grupp, och en medlem i en annan grupp varken läser eller skriver den. Att dela är att flytta eller kopiera till en annan grupp, inte ett fält för synlighet.

⛔ **Radering (#311).** Författaren, eller ägare eller admin i gruppen, raderar. Skiva 1 nekade alla. Knappen syns bara för dem, och första trycket frågar. Källans `radera` kräver `jag` och `anteckna`: anteckningen skrivs först, och kastar den lämnas posten kvar. Filen i lagringen tar appens function bort när dokumentet försvinner.

| | |
|---|---|
| `BIBLIOTEKTYPER` | `anteckning`, `lank`, `fil` och (0.128.0) `lista`. En fil är en post. MIME avgör vyn |
| `BIBLIOTEKFLIKAR`, `arLjudpost` | (0.92.0) Flikar i vyn: `alla`, typerna, och `ljud` (härlett ur fil+MIME). `arLjudpost` är den frågan. Filer-fliken är bild och dokument |
| `BIBLIOTEKFALT` | fälten regeln låser med `hasOnly` |
| `MAX_BIBLIOTEKRUBRIK`, `MAX_BIBLIOTEKTEXT`, `MAX_BIBLIOTEKURL`, `MAX_BIBLIOTEKFIL`, `MAX_BIBLIOTEKFILNAMN`, `MAX_BIBLIOTEKSOKVAG` | taken, samma tal i regeln. `MAX_BIBLIOTEKFIL` är 25 MB och skrivs också in i storage-regeln |
| `FILMIME`, `FILFALT`, `filMimeMonster`, `normaliseraMime`, `filSort`, `filInmatningsfel`, `filFel` | formaten en fil får ha, fälten i `fil`, och felen när formatet eller storleken är fel. `normaliseraMime` tar bort `;codecs=` innan jämförelsen. `filSort` är bild, ljud eller dokument och lagras inte. (0.156.0) `text/html` är ett format (HTML-dokument, se [HTML-dokument i Biblioteket](#html-dokument-i-biblioteket-01560-cllpops-framework472)) |
| `IDE_MAX_SEKUNDER`, `ideRubrik` | inspelning av en idé, 10 minuter. TALK behåller 120 sekunder. Rubriken är "Idé" plus datum och tid, och går att döpa om |
| `LJUD_STOLPAR`, `MAX_LJUD_MS` | (0.92.4) Vågen har 48 stolpar. Längsta sparade ljudet är tolv timmar, i millisekunder. Samma tal i spelaren och i regeln |
| `MAX_BIBLIOTEKLJUD`, `MAX_BIBLIOTEKVIDEO`, `FILTAK`, `filtakRegel`, `filTak`, `mimeUrFilnamn` | (0.118.0) Ljud har ett eget tak, 250 MB, i klienten och i båda reglerna. (0.127.0, lifehub.app#358) Video har ett eget, 100 MB (`FILMIME` har `video/mp4` och `video/quicktime`, `video/x-m4v` är `video/mp4`), övriga filer 25 MB. ⛔ **Taken har ETT hem:** `FILTAK` (en rad per familj) läses av `filTak(mime)` i klienten och av `filtakRegel(mime, storlek)`, som bygger regeluttrycket i både Firestore-regeln och Storage-regeln. Regenerera båda reglerna efter ompinningen. `mimeUrFilnamn` ger audio/wav, audio/aiff, audio/flac, video/mp4 (`.mp4`, `.m4v`) eller video/quicktime (`.mov`) ur ändelsen när webbläsaren inte säger någon typ. `filSort` ger `video`; en video ligger under fliken Dokument och spelas i detaljen med en vanlig `<video controls playsinline>` |
| `ZIP_MIME`, `BILAGAMIME` | (0.234.0, CP 2026-11-16: "Kan vi lägga till zip-filer i biblioteket?") Ett zip-arkiv (`application/zip`) tas emot upp till 25 MB (`MAX_BIBLIOTEKFIL`). `application/x-zip-compressed` och `application/x-zip` blir `application/zip` (`normaliseraMime`), och `.zip` ger typen när webbläsaren inte säger någon. Det visas som en fil med namn, storlek och Ladda ned, utan förhandsvisning. `BILAGAMIME` (`text/html` och `application/zip`) är formaten som alltid laddas upp med `Content-Disposition: attachment` (`lagringsContentDisposition`), som Storage-regeln nekar utan det, och som en delad länk alltid ger som bilaga (`delningsDisposition`). Andra arkiv (rar, 7z, tar, gz) tas inte emot. |
| `CSV_MIME` | (0.288.0, cllp/lifehub.app#1067 skiva 5) `"text/csv"`, ett hem för strängen. Står i `FILMIME`, så att sammanställningens fil (`sammanstallningCsv`) går att lägga i gruppens bibliotek, och `.csv` ger typen i `mimeUrFilnamn`. Typen ingår i regelns och Storage-regelns mönster: appen genererar om reglerna vid ompinningen, och filen tas emot först när reglerna är deployade. |
| `mimeForFil`, `GEOJSON_MIME`, `arKartfil` | (0.228.0, cllp/lifehub.app#765, CP 2026-11-14: "Jag kan inte se att jag får upp en karta. Bara json från firebase storage.") `mimeForFil(namn, typ)` är typen när en fil läggs in, med ett hem: Ny fil, källans `laddaUppFil`, en kopierad chattbilaga, en ny HTML-version och ljudfilen går hit. (0.300.0, cllp/ops-framework#596) `mimeForFil`, `mimeUrFilnamn` och `GEOJSON_MIME` finns också i `ops-framework/node`, så att appens API ger en fil samma typ som Ny fil gör. `.geojson` blir `application/geo+json` (`GEOJSON_MIME`) också när typen är tom, `application/json` eller `application/octet-stream`, och tom typ eller `application/octet-stream` ger annars typen ur namnet (`mimeUrFilnamn`). `arKartfil(post, text?)` avgör om en filpost ritas som karta: `true` för `application/geo+json` och för ändelsen `.geojson`, för `application/json` avgör innehållet (`lasGeojson`), och utan `text` är svaret `null`. ⛔ `lasGeojson` bor i `lib/geojson.js` och inte i `lib/karta.js` (0.300.0, #596): Biblioteket ligger i appens startfil, och frågan får inte dra med sig kartans stil och penslar dit. `check:delbarhet` mäter det. Detaljen läser då filen inom `KARTA_BYTE`: GeoJSON blir karta, annan JSON visas som text. ⛔ Filnamnet i detaljen är text och aldrig en länk till lagringen, och Ladda ned är en knapp som sparar filen (`sparaSomFil`, med `hamtaFil` eller adressen Biblioteket redan har), så ingen adress med token går att trycka på eller kopiera. |
| `SIE_MIME`, `SIE_ANDELSER`, `arSieFil`, `tolkaSie`, `avkodaSie`, `sieFalt`, `sieOre`, `sieDatum`, `SieForhandsvisning`, `SIE_BYTE`, `SIE_VER_VISAS` | (0.268.0, cllp/lifehub.app#884, CP 2026-11-18: "Jag skulle vilja kunna ha stöd för SIE filer i biblioteket och API:et") En SIE-fil (`.se`, `.si`, `.sie`, `SIE_ANDELSER`) får typen `text/x-sie` (`SIE_MIME`, i `FILMIME` och `mimeUrFilnamn`). `arSieFil(post)` avgör om detaljen visar den tolkad: typen, eller ändelsen när webbläsaren sade en annan typ. `SieForhandsvisning` hämtar byten med `hamtaFil` och visar företaget, räkenskapsåret och flikarna Resultat, Balans och Verifikationer (de `SIE_VER_VISAS` senaste), med Ladda ned under; över `SIE_BYTE` (10 MB) laddas filen ned. `avkodaSie(bytes)` läser PC8 (CP437) enligt standarden och UTF-8 när filen är giltig UTF-8. `tolkaSie(text)` ger `{ ok: true, sie }` med `foretag`, `orgnr`, `rakenskapsar`, `konton` (med `ib`, `ub`, `res` för år 0) och `verifikationer`, eller `{ ok: false, skal }`. ⛔ Belopp i öre (`sieOre`), och `#RTRANS` och `#BTRANS` läses inte. Samma tolkning finns i `ops-framework/node` för appens API. |
| `KALENDERFIL_MIME`, `KONTAKTFIL_MIME`, `kalenderfilSort`, `tolkaIcs`, `tolkaVcf`, `kalenderRader`, `kalenderText`, `kalenderTid`, `KalenderfilForhandsvisning`, `KALENDERFIL_BYTE`, `KALENDERFIL_VISAS` | (0.269.0, cllp/lifehub.app#884 punkt 5) En kalenderfil (`.ics`, `text/calendar`) och en kontaktfil (`.vcf`, `text/vcard`; `text/x-vcard` och `text/directory` blir den) tas emot. `kalenderfilSort(post)` ger `"ics"`, `"vcf"` eller `null`. `KalenderfilForhandsvisning` hämtar byten med `hamtaFil` och visar händelserna eller kontakterna i en tabell, högst `KALENDERFIL_VISAS`, och över `KALENDERFIL_BYTE` (5 MB) laddas filen ned. `tolkaIcs(text)` ger `{ ok, namn, handelser }` (rubrik, start och slut som `{ datum, tid, zon }`, plats, beskrivning, `aterkommer`, `installd`), `tolkaVcf(text)` ger `{ ok, kontakter }` (namn, organisation, titel, telefon, epost, anteckning). ⛔ En tid i UTC räknas om till svensk tid (`kalenderTid`), och ingenting importeras här. |
| `MEJLFIL_MIME`, `arMejlfil`, `tolkaEml`, `avkodaRubrik`, `htmlSomText`, `MEJL_DJUP`, `MejlfilForhandsvisning`, `MEJLFIL_BYTE`, `MEJLFIL_TECKEN` | (0.270.0, cllp/lifehub.app#884 punkt 4) Ett sparat mejl (`.eml`, `message/rfc822`) tas emot, och `arMejlfil(post)` avgör om detaljen visar det tolkat. `MejlfilForhandsvisning` hämtar byten med `hamtaFil` och visar Från, Till, Kopia, Datum, Ämne, texten (högst `MEJLFIL_TECKEN` tecken) och bilagornas namn, med Ladda ned under. `tolkaEml(bytes)` ger `{ ok, mejl }` med `fran`, `till`, `kopia`, `datum` (ISO), `amne`, `text`, `franHtml` och `bilagor` (`namn`, `typ`, `byte`). `avkodaRubrik` avkodar kodade ord (RFC 2047), och `htmlSomText` gör HTML till text utan att något laddas. ⛔ Text och aldrig HTML, och bilagorna sparas inte här. |
| `XML_MIME`, `arXmlfil`, `XmlForhandsvisning`, `XMLFIL_BYTE`, `tolkaEfaktura`, `efakturaUrDokument`, `efakturaSort`, `ublOre`, `UBL_NAMNRYMDER`, `EFAKTURA_RADER`, `avkodaXml`, `formateraXml`, `XML_RADER`, `XML_TECKEN_RAD` | (0.278.0, cllp/lifehub.app#884) En XML-fil (`.xml`, `application/xml`; `text/xml` blir den) tas emot, laddas upp som bilaga (`BILAGAMIME`), och `arXmlfil(post)` avgör om detaljen visar den tolkad. `XmlForhandsvisning` hämtar byten med `hamtaFil` (högst `XMLFIL_BYTE`, 5 MB) och visar en e-faktura i Peppol BIS 3 (UBL 2.1) som faktura eller kreditnota: nummer, datum, förfallodag, valuta, leverantör, köpare, rader, belopp exklusive moms, moms per sats, att betala och betalningsuppgifter, och "Saknas i filen" för det som inte står där. Annan XML visas med indrag. Om filen är en faktura avgör rotelementets namnrymd (`UBL_NAMNRYMDER`, `efakturaSort`), aldrig namnet. XML-läsaren är `lasXml` i `lib/xmlnod.js` (0.277.0), utan beroenden och i Node lika väl som i webbläsaren: den nekar DTD och för djup nästling och säger varför (`orsak`: `dtd`, `djup` eller `trasig`). `tolkaEfaktura(text)` ger `{ ok: true, faktura }` med `sort`, `nummer`, `datum`, `forfallodag`, `valuta`, `leverantor`, `kopare`, `rader` (högst `EFAKTURA_RADER`, och `antalRader`), `moms`, `summor` (öre), `betalning`, `saknas`, `varningar` och `avbruten`, eller `{ ok: false, orsak }` där `inte-efaktura` är läsbar XML som inte är en faktura. `efakturaUrDokument(rot)` gör samma sak ur ett redan läst rotelement. `avkodaXml(bytes)` läser UTF-8, UTF-16 med BOM eller den deklarerade kodningen (också Office-delarnas avkodning), `formateraXml(rot)` ger rader med indrag (högst `XML_RADER` rader och `XML_TECKEN_RAD` tecken per rad, kommentarer visas inte), och `ublOre` räknar ett `xsd:decimal` i öre. Samma tolkning finns i `ops-framework/node` för appens API. Allt ritas som text. |
| `arZipfil`, `tolkaZip`, `zipRader`, `arSystemfil`, `ZIP_POSTER_MAX`, `ZipForhandsvisning`, `ZIP_BYTE`, `ZIP_VISAS` | (0.272.0, cllp/lifehub.app#884 punkt 7) Ett zip-arkiv visar sitt innehåll i detaljen: filerna med sökväg och storlek, antalet mappar och storleken uppackat. `arZipfil(post)` avgör. `tolkaZip(bytes)` ger `{ ok, zip }` med `poster` (`namn`, `byte`, `packad`, `katalog`, `krypterad`), `antal`, `avkortat`, `krypterat`, `uppackat` och `packat`, eller `{ ok: false, skal }`. `zipRader(zip)` ger filerna utan mappar och macOS systemfiler, och hur många som doldes. ⛔ Bara förteckningen läses, och ingenting packas upp. |
| `officefilSort`, `DOCX_MIME`, `XLSX_MIME`, `PPTX_MIME`, `tolkaXlsx`, `tolkaDocx`, `tolkaPptx`, `arDatumformat`, `excelDatum`, `kolumnIndex`, `kolumnNamn`, `OFFICE_DEL_BYTE`, `OFFICE_TOTALT_BYTE`, `XLSX_BLAD_MAX`, `XLSX_RADER_MAX`, `XLSX_KOLUMNER_MAX`, `DOCX_BLOCK_MAX`, `DOCX_TECKEN_MAX`, `PPTX_BILDER_MAX`, `OFFICE_TABELL_RADER_MAX`, `OFFICE_TABELL_KOLUMNER_MAX`, `OfficeForhandsvisning`, `OFFICE_BYTE`, `lasZippost`, `lasXml`, `avkodaXmltext`, `xmlAttr`, `xmlBarn`, `xmlForsta`, `xmlAlla`, `xmlText`, `XML_DJUP_MAX` | (0.277.0, cllp/lifehub.app#884) Ett Office-dokument visas tolkat i detaljen: Excel som blad i tabell (flikar när de är fler än ett), Word som text med rubriker, punkter och tabeller, och PowerPoint bild för bild som text med talarens anteckningar. `officefilSort(post)` ger `"xlsx"`, `"docx"`, `"pptx"` eller `null`. `tolkaXlsx(bytes)` ger `{ ok, xlsx }` med `blad` (`namn`, `dold`, `diagram`, `kolumner`, `rader` med `nummer` och `celler`, där en cell är `{ typ, text, formel }`), `bladTotalt` och `avkortat`. `tolkaDocx` ger `block` (`rubrik`, `stycke`, `punkt`, `tabell`) och `tolkaPptx` ger `bilder` (`rubrik`, `rader`, `tabeller`, `bilder`, `anteckningar`, `dold`). Alla tre är asynkrona och ger `{ ok: false, skal }` med `inte-zip`, `trasig`, `skyddad` (lösenordsskyddat eller äldre binärt format) eller `inte-office`, aldrig ett undantag. `lasZippost(bytes, post, maxByte)` packar upp en post i minnet med taket hållet under uppackningen. `lasXml(text)` är en liten XML-läsare utan DTD, med namnrymder, som går att köra i Node. ⛔ Inga makron körs och inget hämtas: bara XML-delarna med text läses, och allt ritas som text. Taken sägs i vyn. Samma tolkning finns i `ops-framework/node` för appens API. |
| `iworkfilSort`, `PAGES_MIME`, `NUMBERS_MIME`, `KEYNOTE_MIME`, `iworkForhandsvisning`, `IWORK_FORHANDS_BYTE`, `IWORK_FORHANDS_POSTER`, `IworkForhandsvisning`, `IWORK_BYTE` | (0.298.0, cllp/lifehub.app#884 punkt 3, CP 2026-11-18: "förhandsvisning via den inbäddade PDF:en eller miniatyren i paketet, och nedladdning annars") Pages (`.pages`, `application/vnd.apple.pages`), Numbers (`.numbers`) och Keynote (`.key`) tas emot upp till 25 MB (`MAX_BIBLIOTEKFIL`). `application/x-iwork-pages-sffpages` och motsvarande, som Safari och Chrome på en Mac säger, blir de registrerade typerna (`normaliseraMime`), och ändelsen ger typen när webbläsaren inte säger någon. `iworkfilSort(post)` ger `"pages"`, `"numbers"`, `"keynote"` eller `null`. `iworkForhandsvisning(bytes)` (asynkron) letar i arkivet efter `QuickLook/Preview.pdf`, `preview.jpg`, `preview-web.jpg` och `QuickLook/Thumbnail.jpg` i den ordningen (`IWORK_FORHANDS_POSTER`, också i ett paket med en mapp först) och ger `{ ok: true, sort: "pdf" \| "bild", mime, data, kalla }`, eller `{ ok: false, skal }` med `inte-zip`, `trasig` eller `ingen`. Typen kommer ur innehållets första byte, aldrig ur namnet, och bara den posten packas upp, med taket `IWORK_FORHANDS_BYTE` hållet under uppackningen. `IworkForhandsvisning` hämtar byten med `hamtaFil` (högst `IWORK_BYTE`) och ritar en PDF i PDF-vyn utan egen Ladda ned, och en bild med en rad om att den visar början. Innehållet (Apples binära IWA-format) läses inte: det hade krävt ett tungt bibliotek. Ladda ned står kvar under. Samma läsning finns i `ops-framework/node`. |
| `arRitning`, `tolkaRitning`, `ritningensStil`, `medStil`, `RITNINGSSTILAR`, `RITNING_ANDELSE`, `RITNING_BYTE`, `tolkaSkissRapport`, `SKISS_QA_MEDDELANDE` | (0.274.0, cllp/lifehub.app#989 steg 2) En ritning i Biblioteket ritas live i skissramverkets stil. En ritning är en fil som heter `.skiss.json` (`RITNING_ANDELSE`) och har typen `RITNING_MIME` eller, uppladdad före 0.275.0, JSON (`arRitning(post)`). `tolkaRitning(text)` ger `{ ok, spec }` eller `{ ok: false, skal }` (`json` eller `form`). Stilen byts i visningen och aldrig i filen: `RITNINGSSTILAR` är Redaktionell, LifeHub mörk och LifeHub ljus, `ritningensStil(spec)` är specens egen och `medStil(spec, stil)` en kopia i den valda. Detaljen ritar med skissramverkets kärna i den avspärrade rutan och visar QA:n ovanför; rutans meddelande prövas med `tolkaSkissRapport`. `OpsHtmlDokument` tar `onMeddelande` för det. Ikoner visas inte ännu. |
| `RITNING_MIME`, `VERSIONERADMIME`, `arVersioneratMime`, `versioneradContentTypeMonster`, `arVersioneratDokument` | (0.275.0, cllp/lifehub.app#989 steg 3) **En ritning är ett dokument med versioner, som ett HTML-dokument.** En `.skiss.json` får typen `RITNING_MIME` (`application/vnd.skiss+json`) när den laddas upp, vad webbläsaren än säger (`mimeForFil`). `VERSIONERADMIME` är typerna som har versioner (HTML och ritningen), och `arVersioneratMime(mime)` och `arVersioneratDokument(post)` frågar där. Firestore-regeln (`opsBibliotekArHtml`), Storage-regeln (`versioneradContentTypeMonster`: objektet skrivs aldrig över), `createHtmlDokumentService` och versionsraden i Bibliotekets detalj gäller båda. `arHtmlDokument` är det gamla namnet på `arVersioneratDokument` och släpper sedan 0.275.0 in en ritning; felkoden `inte-html` betyder "inget dokument med versioner". En ritning är ingen bilaga (`BILAGAMIME`): JSON körs inte. `arRitning` känner igen typen, och en äldre uppladdning (`application/json`) på namnet; den har inga versioner. |
| `sparaRitningskontroll` på `OpsBibliotek`, `onKontroll` på ritningens visning | (0.298.0, cllp/lifehub.app#989 steg 3c, "QA-rapporten på versionen") **QA-rapporten får en väg ut ur webbläsaren, så att agenten kan läsa den.** QA:n körs bara där ritningen ritas, och förut stod svaret bara under ritningen. `sparaRitningskontroll({ postId, nr, sokvag, rapport })` (frivillig, normalt appens callable med samma namn) anropas med postens id, `nuvarandeVersion(post).nr`, `post.fil.sokvag` och rapporten i `tolkaSkissRapport`s form (`[{ sida, fel }]`). Den anropas bara för den nuvarande versionen av en ritning med versioner (`RITNING_MIME`), aldrig för en äldre version i versionsraden och aldrig för en ritning från före versionerna; bara när stilen som visas är specens egen (`ritningensStil`), ritningen ritades utan fel ur filen som visas och alla ikoner är lästa; och en gång per version och rapport, så att en omritning (stilen fram och tillbaka) inte anropar igen. ⛔ Löftet lämnas orört: ramverket fångar inget avslag och visar inget fel för användaren (rapporten är en skrivning i bakgrunden), så appen loggar själv. Visningen (`RitningForhandsvisning`, inte exporterad) tar `onKontroll(rapport)` med samma villkor. Utan propen sparas ingenting och Biblioteket är som förut. |
| `anteckningsrubrikNu` | (0.117.0) "Anteckning 18 okt 00:47". Rubriken på en ny anteckning när rubriken är tom, aldrig textens början. En skriven eller dikterad rubrik vinner |
| `ljudRubrik(post, sprak?)`, `ljudDatum(ms, sprak?)` | (0.92.4) Namnet som visas på ett ljud. En sparad rubrik vinner. Saknas den blir det "Röstinspelning" plus `ljudDatum` (kortform av `skapad`). Utan datum bara "Röstinspelning". Listan och detaljen använder samma funktion, så raden aldrig är namnlös. Med `sprak: "en"` (#691) "Voice recording" och en engelsk månad; förvalet är svenska, och servern (en delad sida) anropar utan språk |
| `peaksGiltiga`, `ljudMetaFel` | (0.92.4) `peaks` är en våg som sparas. (0.98.0) Den är en sträng med exakt `LJUD_STOLPAR` tecken ur A-Z, a-z, 0-9, `-` och `_`, inte en lista av tal. `durationMs` är ett heltal från 1 till `MAX_LJUD_MS`. Bara ett ljud får fälten. Saknas de är posten giltig, så gamla inspelningar går att läsa |
| `kodaToppar`, `avkodaToppar` | (0.98.0, #349) Vågen som sparas är en sträng, ett tecken per stolpe, 64 nivåer (base64url: `A` är 0 och `_` är 1). `kodaToppar(toppar)` tar `LJUD_STOLPAR` tal mellan 0 och 1 och ger strängen, och kastar på fel form. `avkodaToppar(peaks)` ger talen att rita, eller `null` när det inte finns någon sparad våg att rita (saknas, är en lista, har fel längd eller ett tecken utanför alfabetet). Regeln prövar strängen med ett enda `matches()`, så ingen skrivning med våg går över Firestores tak på 1000 uttryck. 48 tal som ett uttryck vardera gjorde det, och varje röstinspelning med våg nekades |
| `MAX_BIBLIOTEKUTSKRIFT`, `utskriftFel` | texten på ett ljud. Bara ljud får fältet. Tom sträng är en utskrift utan ord |
| `ADRESSFORM` | länkens adress, http eller https och bara synliga ASCII-tecken. Samma `RegExp` blir regelns `matches()` via `regelRegex`, så regeln och `postFel` kan inte säga olika |
| `normaliseraAdress` | adressen som den sparas: trimmad, med procentkod när den går att läsa. Vyn och `byggPost` kör den före prövningen |
| `farAndra(post, jag)` | regelns `update` och `delete` i klienten: författaren, eller ägare eller admin. Pennan, svepets Radera och menyns Redigera, Byt namn och Radera syns bara då |
| `inmatningsfel(d, sprak?)` | det formuläret kan ha fel på, utan grupp och utan författare. En rubrik eller text är tom som i regeln: bara tecknen U+0000 till U+0020 trimmas, som Firestores `trim()`. En rubrik av bara U+00A0 är alltså inte tom, och en av bara U+001F är det. Med `sprak: "en"` (#691) står de fel en person kan möta på engelska (saknad rubrik, saknad text, saknad länk, adress som inte går att läsa); förvalet är svenska, och fel till utvecklaren står kvar på svenska |
| `postFel`, `byggPost` | hela dokumentet. `byggPost` kastar med samma text som `postFel` |
| `filtreraBibliotek` | flik och sök i den lista som redan lästs (0.187.0: `stjarnmarkta`, en `Set` eller lista med postid:n, visar bara de; en tom mängd ger en tom lista). Fliken `ljud` filtrerar via `arLjudpost`; `fil` är övriga filer |
| `ARKIVTAGG`, `arArkiverad` | (0.163.0) arkivet är taggen `arkiv`. `filtreraBibliotek` döljer en arkiverad post tills taggen är vald i taggfiltret; Arkivera finns i svepet och menyn i `OpsBibliotek` |
| `NALTAGG`, `arNalad` | (0.187.0, cllp/lifehub.app#653) nålen är taggen `nal`, som arkivet: ingen ny posttyp, inget nytt fält och ingen regeländring. `filtreraBibliotek` lägger nålade poster först, efter sök och filter och före den vanliga ordningen; en arkiverad post är aldrig först. Taggen döljs i taggraden och i taggfiltret och sökningen läser inte den (nålen syns som en ikon). Exporteras också ur `ops-framework/node` |
| `createBibliotekskalla` | `source`, `collection`, `groupId`, `skapare`, och för radering `jag` och `anteckna`. `skapare` är en funktion: appen vet vem som är inloggad. `las` svarar `{ poster, kalla, fel, trasiga }` och kastar inte. En tom lista med `kalla: "databas"` är ett tomt bibliotek. `kalla: "fel"` är en läsning som inte gick. En rad som inte klarar `postFel` eller bär en annan grupp står i `trasiga` med id, skäl och, när raden har dem, `groupId` och `skapadAv`, och släcker inte de andra. `radera(id)` tar bort raden när `farAndra` säger ja. `spara` skriver `utskrift`, `durationMs` och `peaks` när inmatningen har fältet, och behåller det som redan ligger på raden när en senare ändring inte skickar med det. `laddaUppFil` räknar längd och toppar ur filen. Går avkodningen inte används inskickade `durationMs` och `peaks`, och därefter inspelarens `sekunder`. Ett avkodningsfel fäller inte uppladdningen ⛔ **(0.114.0, cllp/ops-framework#403) `prenumerera(lyssnare, onFel)`** finns när datakällan har `subscribe` (frivillig) och saknas annars. Lyssnaren får samma svar som `las()` (`{ poster, kalla, fel, trasiga }`, med samma kontroll per rad) första gången och vid varje ändring i gruppens rader, så en post som en annan källa skriver syns direkt. Ett fel går till `onFel` och försvinner aldrig tyst (källans fel, ett kast när strömmen öppnas, en leverans som inte går att bygga). Båda argumenten krävs. Returnerar en avregistrering som tål att anropas flera gånger. Ingen polling. En routande källa som svarar nej på `canSubscribe` för samlingen räknas som utan `subscribe`. |
| `flyttaBibliotekspost` | (0.101.0) `{ fran, till, id, satt, hamtaFil }`: flyttar eller kopierar en post mellan två källor ur `createBibliotekskalla`, till exempel gruppens och Mitt bibliotek. Kopian skrivs först, originalet tas bort sedan (`satt: "flytta"`), och faller borttagningen säger felet att posten finns på båda ställena. En fil flyttas genom sina byte: `hamtaFil(sokvag)` ger en `Blob` från den gamla platsen och `laddaUppFil` lägger den på den nya. Taggar, längd, våg och utskrift följer med. Den som flyttar blir författare, eftersom regeln inte låter någon skriva i någon annans namn. Byten stäms av mot postens `fil.byte` innan något skrivs, så en felsida flyttas inte som filen. Källan har `hamta(id)` för en enda post. ⛔ `anteckna` körs vid flyttens radering också för en källa i Mitt bibliotek: skriver appens `anteckna` en aktivitetsrad med platsens `groupId`, nekar en grupps aktivitetsregel den, och då faller varje flytt därifrån efter kopian. För en Mitt-källa ska `anteckna` alltså inte skriva i en grupps aktivitet |
| `MITT_PREFIX`, `MITTFORM`, `mittBibliotek`, `arMittBibliotek`, `mittJag` | (0.101.0) Mitt bibliotek är en plats och inte en flagga: `groupId` är `mitt~<uid>` (`mittBibliotek(uid)`), och bara den inloggade med det uid:t läser och skriver där. Ett grupp-id kan inte se ut så (`ID_FORM` har inget `~`). `postFel` godtar platsen, `farAndra` släpper bara ägaren där (ingen roll i någon grupp gäller), och `mittJag(uid)` är `jag` i det egna biblioteket. Regelfragmenten (`bibliotekregelfragment`, `lagringsregelfragment({ bibliotek })`) har grenen. `OpsBibliotek` får `platser`, `plats` och `onPlats` för växlaren mellan gruppens och Mitt bibliotek, och när `grupper` innehåller Mitt bibliotek får menyn Flytta till (författaren) och Kopiera till Mitt bibliotek (den som läser), och i Mitt bibliotek Dela med gruppen |
| `HANDELSE_PREFIX`, `HANDELSEIDFORM`, `HANDELSEFORM`, `handelseBibliotek`, `arHandelseBibliotek`, `handelsedelar`, `gruppForPlats` | (0.121.0, lifehub.app#366, `docs/beslut/0006`) En händelses filer är en plats och inte ett fält: `groupId` är `handelse~<grupp>~<händelse>` (`handelseBibliotek(groupId, handelseId)`, kastar för ett id som inte har formen), samma mönster som Mitt bibliotek. Posten är densamma, så uppladdning, ljudspelare, utskrift och delning fungerar utan ny kod. Prefixet kan inte krocka med en grupp (`ID_FORM`), Mitt bibliotek eller kalenderpostens `post~<id>`. `handelsedelar(plats)` ger `{ groupId, handelseId }` eller `null`, och `gruppForPlats(plats)` är gruppen vars medlemskap gäller på platsen (en händelseplats ger sin grupp, allt annat som det är). ⛔ **Slå alltid upp medlemskapet med `gruppForPlats`**, i delning, utskrift och städning: ett medlemskap med hela platsen som grupp finns inte, så en server som glömmer det nekar händelsefiler men släpper aldrig in fel person. `postFel` godtar platsen men bara för en fil (en anteckning eller länk på en händelse är beskrivningen en gång till), och `farAndra` låter gruppens roller gälla där: författaren, ägare och admin i GRUPPEN. `flyttaBibliotekspost` kastar åt båda hållen och `OpsBibliotek` kastar om platsen ges som `platser` eller `grupper`: en flytt är ett beslut om vem som ser filen, och en händelsefils synlighet är händelsens |
| `ARENDE_PREFIX`, `ARENDEIDFORM`, `ARENDEFORM`, `arendeBibliotek`, `arArendeBibliotek`, `arendedelar`, `arObjektbibliotek` | (0.122.0, lifehub.app#366 punkt 3, `docs/beslut/0007`) Ett ärendes filer är en plats på samma sätt som en händelses: `groupId` är `arende~<grupp>~<id>` (`arendeBibliotek(groupId, arendeId)`, kastar för ett id som inte har formen), där id:t är INKORGSPOSTENS id. Ärendet bor i appen och GitHub är en spegel, så filerna hör till posten och aldrig till spegelraden. `ARENDEIDFORM` är samma uttryck som `HANDELSEIDFORM` (ett Firestore-id), och formen byggs av samma funktion som händelsens. `arendedelar(plats)` ger `{ groupId, arendeId }` eller `null`. `arObjektbibliotek(plats)` är sant för en händelses eller ett ärendes plats. `gruppForPlats` känner nu båda (⛔ slå alltid upp medlemskapet med den), `postFel` godtar platsen bara för en fil (felet nämner ärendet), `farAndra` låter gruppens roller gälla, och `flyttaBibliotekspost` och `OpsBibliotek` kastar för den, också mellan ett ärende och en händelse |
| `OpsHandelsefiler`, `ORD_OPSHANDELSEFILER` | (0.121.0, sedan 0.122.0 ett namn för `OpsPlatsfiler` med slaget låst till händelse: samma propar, samma texter, samma `data-handelsefiler`, och en ärendekälla kastar) `{ kalla, jag, kanLaggaTill, filUrl?, hamtaAdress?, onFyllLjud?, onSkrivUt?, onAnteckningAvUtskrift?, delningar?, onDelaLank?, onAndraNedladdning?, onAterkalla?, rubrik?, laddaUppEtikett?, sprak? }`. Sektionen "Filer" i händelsepanelen: `OpsBibliotek` inbäddad för en händelses plats, med rubriken, Ladda upp och valt läge. Appen skickar `kalla` (`createBibliotekskalla` med `groupId: handelseBibliotek(...)`, samma `lagring`, `sokvag`, `skapare`, `jag` och `anteckna` som Biblioteket) och komponenten kopplar `spara`, `laddaUppFil` och `radera` själv. `kalla.groupId` ska vara en händelseplats (annars kastar den, så gruppens bibliotek aldrig ritas under en händelse). `jag` är medlemskapet i GRUPPEN (eller `null`). `kanLaggaTill` krävs och är samma avgörande som pennan på panelen: Ladda upp ritas bara då. Reglerna prövar det ändå. Skicka den som `filer` till `OpsHandelsePanel`. Tom lista skrivs ut ("Inga filer än."), detaljens tillbaka heter "Filer". `OpsBibliotek` har för det propen `inbaddad`: ingen vyram, ingen tillbaka-rad till hubben (`hubHref` krävs inte), ingen sök-, tagg- eller flikrad, och den kastar för `ram`, `platser`, `plats`, `onPlats`, `grupper` och `onDela` |
| `OpsPlatsfiler`, `ORD_OPSPLATSFILER` | (0.122.0, lifehub.app#366 punkt 3, `docs/beslut/0007`) `{ kalla, jag, kanLaggaTill, slag?, filUrl?, hamtaAdress?, hamtaFil?, onFyllLjud?, onSkrivUt?, onSkrivUtIgen?, onTaBortUtskrift?, onAnteckningAvUtskrift?, delningar?, onDelaLank?, onAndraNedladdning?, onAterkalla?, rubrik?, laddaUppEtikett?, sprak? }`. Sektionen "Filer" för ETT OBJEKT, en händelse eller ett ärende: `OpsBibliotek` inbäddad med rubriken, Ladda upp och valt läge. Samma komponent för båda, i stället för en kopia (regel 2). Appen skickar `kalla` (`createBibliotekskalla` med `groupId: arendeBibliotek(...)` eller `handelseBibliotek(...)`, samma `lagring`, `sokvag`, `skapare`, `jag` och `anteckna` som Biblioteket). ⛔ **Slaget läses ur källans plats**, så det finns ingen andra uppgift att hålla lika med den; `slag` (`"handelse"` eller `"arende"`) är bara en spärr som kastar när källan är av det andra slaget, och utan det godtas båda. En källa för gruppens plats kastar alltid, och ett slag som inte finns också. `jag` är medlemskapet i GRUPPEN (eller `null`) och krävs, och `kanLaggaTill` krävs. Sektionen bär `data-arendefiler` för ett ärende och `data-handelsefiler` för en händelse, och meningen under "Inga filer än." säger ärendet respektive händelsen. `OpsBibliotek` har för det propen `tomText` (0.228.0, #765) `hamtaFil` vidarebefordras till `OpsBibliotek`: med den ritas en GeoJSON-fil på ett ärende eller en händelse som karta. |
| `PLATS_PREFIX`, `PLATSIDFORM`, `PLATSFORM`, `platsBibliotek`, `arPlatsBibliotek`, `platsdelar` | (0.155.0, cllp/ops-framework#469) En egen plats är en plats och inte ett fält, som en händelse och ett ärende: `groupId` är `plats~<grupp>~<id>` (`platsBibliotek(groupId, platsId)`, kastar för ett id som inte har formen). `PLATSIDFORM` är gemener, siffror och bindestreck, högst 24 tecken, så att Projekt-modulen kan göra projektets tagg till platsens id. `platsdelar(plats)` ger `{ groupId, platsId }` eller `null`, och `gruppForPlats` känner nu tre former (⛔ slå alltid upp medlemskapet med den). ⛔ **En plats är INTE `arObjektbibliotek`:** filerna på den hör till gruppen och flyttas fritt in och ut, till skillnad från filerna på en händelse eller ett ärende. `postFel` godtar platsen, och reglerna för posterna har grenen när `bibliotekregelfragment(namn, { platser: true })` sätts |
| `PLATSFALT_FORVALTAD`, `FORVALTNINGSFALT`, `MAX_FORVALTARE`, `arForvaltad`, `byggForvaltadPlats`, `uppdateraForvaltadPlats` | (0.155.0, CP 2026-10-29) **En plats kan förvaltas av en modul**, till exempel ett projekts plats. Dokumentet får det valfria fältet `forvaltas: { modul: "<modul-id>" }` (ramverket känner inte modulen, appen skickar in id:t). ⛔ **Bara servern** (Admin SDK, modulens egen funktion) skapar en förvaltad plats och ändrar dess namn och arkivering: reglerna nekar en klient att sätta fältet vid skapandet, och på en plats som har det ändrar ingen klient något alls (namn, arkivering eller fältet självt, inte heller skaparen, ägaren eller admin). Villkoren läser bara fält på dokumentet, så kostnaden är oförändrad (två av tio). Servern bygger raderna med rena funktioner som delar fältlistan och namnprövningen med regeln, så att de två är överens: `byggForvaltadPlats({ modul, groupId, namn, skapadAv, id?, befintliga? })` ger `{ nyckel, id, plats, rad }` (samma som `byggPlats`, med `forvaltas` i raden) och `uppdateraForvaltadPlats({ plats, modul, namn?, arkiverad?, befintliga? })` ger `{ nyckel, andring }` med bara de fält som ändras (kastar för fel modul, en fri plats, ett dåligt namn eller en tom ändring). De båda finns också i `ops-framework/node`. Skälet (regel 2): projektets namn och platsens namn får inte kunna säga olika saker, så servern skriver båda i samma transaktion. `platsFranRad` läser fältet (ett trasigt `forvaltas` räknas som förvaltat), `farAndraPlats` säger nej för en förvaltad plats, och `createPlatskalla` kastar med skälet på `byttNamn`, `arkivera` och `taFram` för en. `OpsBibliotek` `egnaPlatser.moduler = { <modul-id>: { namn, href? } }`: platsen syns i växlaren som vilken som helst och filerna flyttas in och ut som vanligt, men ⋮ och Platser under kugghjulet har inte Byt namn och Arkivera för den: där står raden **Sköts från <modulens namn>** (en länk när `href` finns, annars en avstängd rad med skälet) |
| `PLATSFALT`, `MAX_PLATSNAMN`, `PLATSER_UTAN_SOK`, `platsnyckel`, `harledPlatsId`, `platsnamnFel`, `ORD_PLATSNAMNFEL`, `platsidFel`, `byggPlats`, `platsFranRad`, `lasPlatser`, `platsval`, `farAndraPlats` | (0.155.0) Modellen för en plats i samlingen appen namnger: `{ groupId, namn, skapadAv, skapad, arkiverad }`, där id:t är dokument-id:t `<grupp>\|<id>` (`platsnyckel`) och inte ett fält. `byggPlats({ groupId, namn, skapadAv, id?, befintliga? })` ger `{ nyckel, id, plats, rad }` eller kastar med skälet: anroparen kan skicka id (Projekt-modulen: projektets tagg) annars härleds det ur namnet (`harledPlatsId`, högst 21 tecken plus ett suffix vid krock). `platsnamnFel` avvisar tomt, över `MAX_PLATSNAMN` (60) och ett namn som redan finns i gruppen (ej skiftlägeskänsligt). `lasPlatser(rader)` ger `{ platser, trasiga }` sorterade på namn, och en trasig rad släcker inte de andra. `platsval(platser)` ger växlarens val och döljer arkiverade. `farAndraPlats(plats, jag)` är regelns villkor för Byt namn och Arkivera: den som skapade platsen, eller ägare och admin |
| `platsregelfragment` | (0.155.0) `platsregelfragment(namn)`: reglerna för samlingen med gruppens platser, limmas in efter `regelfragment()`. Läsa: aktiv medlem i radens grupp (också en agent: platserna är bara namn, och agenten behöver listan för att hitta filerna). Skapa: en aktiv medlem som är en person, som sig själv, med nyckeln `<groupId>\|<plats-id>` (det gör id:t unikt per grupp genom dokument-id:t, utan läs-sedan-skriv). Ändra: skaparen, ägare eller admin, bara `namn` och `arkiverad`. Radera: aldrig. **Kostnad, mätt i emulatorn: två av tio dokumentanrop** (medlemskapet) på varje väg. Funktioner: `opsPlatsernaNu`, `opsPlatsGiltig`, `opsFarAndraPlatsen` |
| `bibliotekregelfragment(namn, { platser: true })`, `lagringsregelfragment({ bibliotek: { ..., platser: true } })` | (0.155.0) Posternas och filernas regler för formen `plats~<grupp>~<id>`, med samma mönster som `handelse~` och `arende~`: formen prövas först, gruppens medlemskap tolkas ur platsens id, och ingen extra uppslagning görs. Funktioner `opsBibliotekArEgenPlats`, `opsBibliotekEgenPlatsMedlem`, `opsBibliotekEgenPlatsAdmin`, `opsBibliotekEgenPlatsPerson` (posterna) och `opsFilArPlats` (Storage, högst två dokument: medlemskapet och posten). Utan valet är texten byte för byte 0.154.0:s (fixturer i `rules/__fixturer__/`). Agenter läser posterna som förut och skapar ingenting: varje skrivregel kräver en person |
| `createPlatskalla` | (0.155.0) `createPlatskalla({ source, platser, groupId, skapare })` ger `{ las(), prenumerera?, skapa({ namn, id? }), byttNamn(platsId, namn), arkivera(platsId), taFram(platsId) }`. `platser` är samlingsnamnet (samma som till `platsregelfragment`), källan är appens (`createFirestoreSource`). `las()` kastar aldrig: `{ platser, trasiga, kalla: "databas" \| "fel", fel }`. `skapa` sätter skapare och klocka själv, använder `createNew` när källan har den (annars `create`, och regeln nekar ett överskrivande), och översätter `permission-denied` till en mening. Arkiverar gör inget med posterna: de ligger kvar |
| `OpsBibliotek` `egnaPlatser`, `ORD_BIBLIOTEKPLATSER` | (0.155.0) `egnaPlatser={{ platser, onNy?, onByttNamn?, onArkivera?, onTaFram? }}`. Växlaren får raden **Ny plats** sist (ett namn, valideras före anropet, felet står i formuläret; `onNy({ namn })` svarar gärna `{ plats }` så att biblioteket byter dit), kugghjulet får **Byt namn** och **Arkivera** för en egen plats personen får ändra (`farAndraPlats`), och avsnittet **Platser** under Inställningar visar arkiverade med **Ta fram igen**. Arkiverade döljs i växlaren men filerna ligger kvar. Över `PLATSER_UTAN_SOK` (8) val får växlaren ett sökfält. ⛔ **Utan `egnaPlatser` är allt som förut:** den som aldrig skapar en plats ser ingen ny rad. Ett vanligt medlemskap kopierar (inte flyttar) till en plats i samma grupp |
| `farFlyttaTill` | (0.259.0, cllp/lifehub.app#952) `farFlyttaTill(post, jag, malId)`: får `jag` flytta posten till `malId`? Författaren flyttar vart som helst, som förut. En aktiv admin eller ägare flyttar mellan gruppen och dess platser (projekten och gruppens egna platser), också någon annans post, men inte till en annan grupp eller till Mitt bibliotek. `OpsBibliotek` använder den för menyraden "Flytta eller kopiera" och för Flytta-knappen per valt mål, och `onDela` kan därför få `satt: "flytta"` från en förvaltare, alltid inom gruppen. Appen avgör hur: `flyttaBibliotekspost` skapar en ny post med den som flyttar som författare, och en server kan i stället flytta posten på plats |
| `OpsPlatsfiler` `grupper`, `onDela` | (0.155.0) Filerna på en händelse eller ett ärende kan nu **flyttas ut** (och kopieras) till gruppens bibliotek eller en egen plats: samma meny som i Biblioteket. `flyttaBibliotekspost` kastar fortfarande när målet är ett objekts plats ("... flyttas inte till ..."): filerna får lämna objektet, men inget flyttas in |
| `bilagaKanKopieras`, `kopieraBilagaTillPlats`, `OpsBilagekopiering`, `KopieraBilagaKnapp`, `ORD_BILAGEKOPIERING` | (0.155.0) En chattbilaga ligger i samtalet (en data-URL i ett eget dokument), inte i Biblioteket, och når därför varken sökningen eller agenten. `kopieraBilagaTillPlats({ bilaga, till, rubrik? })` gör den till en vanlig fil på platsen genom `till.laddaUppFil`: samma post, samma Storage-sökväg och samma regler som en uppladdning, ingen ny regel. Kastar för en typ Biblioteket inte tar emot (`text/csv`), en tom eller trasig bilaga och en händelses eller ett ärendes plats. `OpsBilagekopiering({ platser, onKopiera })` runt chatten ger varje bilaga knappen **Kopiera till en plats** (kopiera, aldrig flytta: bilagan hör till meddelandet). Utan komponenten, utan platser eller för csv ritas ingen knapp. (0.213.0, cllp/lifehub.app#752) Dialogen ger `onKopiera` en `rapportera`; skickas den vidare till `kopieraBilagaTillPlats({ bilaga, till, rapportera })` visar dialogen steget (förbereder, posten, uppladdningen med procent, gör klart). Efter 30 sekunder utan tecken på liv slutar snurran och en rad säger vad som hänt. `onKopiera` får också en `signal`, som avbryts när ett annat försök i samma dialog blivit klart; skickad till `kopieraBilagaTillPlats({ ..., signal })` stannar kopieringen före posten och före uppladdningen, så att Försök igen inte ger två kopior |
| `OpsTaggPiller`, `OpsTaggRad`, `OpsTaggFilter` | (0.143.0, lifehub.app#398 (tagga ärenden och meddelanden)) Samma taggpiller, taggrad och taggfilter i Biblioteket, Inkorgen och Ärenden, utlyfta ur Biblioteket till en sanning. `OpsTaggPiller({ tagg, onFilter?, vald?, onTaBort?, sprak? })` ritar pillret med deterministisk palettfärg (`taggfarg(tagg)`, `bg-tagg-<n>`) och syskonknappar för filter och borttagning (aldrig knapp i knapp). `OpsTaggRad({ taggar, kanAndra?, forslag?, valda?, onFilter?, onAndra?, sprak? })` ritar kortets eller detaljens rad med befintliga taggar, knappen `+ Tagg`, inmatningsfält med förslag (`forslag`, piltangenter, Enter, komma, Backspace, Escape) och optimistisk sparning med återställning vid fel när `onAndra(nyLista)` ger `false` eller kastar. `OpsTaggFilter({ taggar, valda, onValda, extra?, sprak? })` är knappen `Taggar` med Radix Popover, bocklista och `menyPilar`; med valfri `extra` (`{ rubrik, ikon?, lista, valda, onValda }`) ritas en andra sektion i samma popover (till exempel GitHub-labels), antalet i knappen räknar båda och Rensa alla nollar båda. ⛔ **Orden följer språket (0.149.0, #444):** `ORD_TAGGAR` (svenska och engelska: Taggar/Tags, Alla taggar/All tags, Rensa alla/Clear all, Lägg till tagg/Add tag, Ny tagg/New tag, Förslag/Suggestions, tomtext och de två felen) läses ur `sprak` om appen gav ett, annars `OpsSprakProvider`, annars svenska. Förut var de svenska litteraler i JSX, så den som bytte språk i profilen fick svenska taggetiketter i Biblioteket, Inkorgen och Ärenden. `extra.rubrik` och ett fel som `onAndra` själv kastar är appens egna och översätts inte |
| `OpsHtmlDokument`, `OpsHtmlDokumentHamtat`, `ORD_HTMLDOKUMENT` | (0.156.0, cllp/ops-framework#472) Ett HTML-dokument i en avspärrad ruta: `<OpsHtmlDokument html namn skapadAv />` ritar en `iframe` med `sandbox="allow-scripts allow-modals"` och inget annat, innehållet som `srcdoc`, en märkning med filens namn och vem som laddade upp den, och knappen **Spara som PDF** (webbläsarens utskrift). `<OpsHtmlDokumentHamtat hamta sokvag namn skapadAv />` hämtar byten med inloggningen och ritar rutan, och tomhet och fel skrivs ut. `OpsBibliotek` använder den för en HTML-post när `hamtaFil` finns; utan `hamtaFil` finns bara nedladdningen. Säkerhetsmodellen och skälet: [HTML-dokument i Biblioteket](#html-dokument-i-biblioteket-01560-cllpops-framework472). Raden **Versioner** i detaljen (`htmlVersioner`, `hamtaHtmlVersion`, `aterstallHtml`, `nyHtmlVersion` på `OpsBibliotek`, orden `ORD_HTMLVERSIONER`, ej utgivet 0.158.0): [Versionsraden i Biblioteket](#versionsraden-i-biblioteket-01580). `OpsHtmlVy` (hela fönstret) och `oppnaHtml` på `OpsBibliotek` (ej utgivet 0.159.0): [Ett HTML-dokument i ett eget fönster](#ett-html-dokument-i-ett-eget-fönster-01590) |
| `OpsBibliotek` | listan och detaljen. `gruppTaggar` (0.143.0, lifehub.app#398 (tagga ärenden och meddelanden)): valfri `string[]` med gruppens alla taggar från andra samlingar (till exempel Inkorgen och Ärenden), som slås ihop med `allaTaggar(poster)` så att alla gruppens taggar syns i både `OpsTaggFilter` (med `antal: 0` om de inte finns på någon bibliotekspost än) och i `OpsTaggRad`-förslagen. `poster`, `fel`, `trasiga`, `laddar`, `vald`, `skapar`, `jag`, `onOppna`, `onStang`, `onSkapa`, `onSpara`, `onRadera`, `hubHref`, `hubEtikett`, `onNavigate`. 0.83.0: sidan har Ekonomis ram och "‹ Tillbaka" till `hubHref` (krävs). Huvudet, flikarna och korten är sedan 0.102.0 SessionStudios, se slutet av raden. Under Alla öppnar "+ Ny" ett val (anteckning, länk eller fil), under en typ skapar den typen. `jag` krävs: `{ uid, roll }` ur den inloggades aktiva medlemskap, eller `null` när personen inte är medlem, och då är allt läsläge. Utan propen kastar komponenten, så en app som glömt den inte ser ut som en icke-medlem. En länk öppnas i ny flik med `rel="noopener noreferrer"`. En fil visas som förhandsbild (bild), `OpsLjudspelare` (ljud) eller ikon och storlek som öppnas i ny flik (övrigt) när `filUrl` ger en adress. Fel format och för stor fil visas. `onLaddaUpp` tar emot filen. `onSpelaIn` och `inspelare` kastas: inspelningen i listan är borta. Ny-menyn under Alla har Spela in ljud, som öppnar skalets inspelare låst till modulens `inspelning.mal`, utan val. ⛔ (0.133.0) **Under Ljud är "+ Ny" en uppladdning först**: en meny med "Ladda upp ljudfil" (dold filväljare med `accept` ur `LJUDFIL_ACCEPT`, prövad av `ljudfilFel`, sparad via `onLaddaUpp({ rubrik, fil })` med filnamnet som rubrik) och sedan "Spela in". Utan mottagare för inspelningar är uppladdningen en knapp direkt. En inspelning som startats ur Biblioteket fångar sitt mål när den börjar och sparas alltid dit (`spara` på `inspelning.mal`), också om gruppens modullista skulle ändras medan man pratar; TALK:s val "Vad ska hända med det du sa?" ritas aldrig för den. Ett ljud i listan är ett kort, se 0.102.0 nedan. Hopp, hastighet och Ladda ned ligger i detaljen. `onFyllLjud({ id, durationMs, peaks })` (0.98.0: `peaks` är den sparade strängen, `kodaToppar`) anropas när spelaren räknat fram längd eller toppar på en post som saknade dem, så appen kan skriva dem. Listan visar värdet redan i sessionen. Detaljens spelare är skalets `OpsSpelarKontroller` i skalet, annars den fulla `OpsLjudspelare`, med samma rubrik. `rapportera` är samma 0 till 1 som i TALK. `hamtaAdress(sokvag)` hämtar nedladdningsadressen när `filUrl` är tom, och svaret cachas per sökväg så listan och detaljen delar det. Medan den hämtas står det att filen hämtas, inte att adressen saknas. `onDela` flyttar eller kopierar när personen valt grupp. På ett ljud som personen får ändra finns Skriv ut. `onSkrivUt` ber servern och texten visas under spelaren. `onGorForslag` anropas först när personen väljer anteckning eller ärende, och ingenting skapas av själva utskriften. Saknas kopplingen, saknar svaret text, eller kastar servern (också ett dygnstak) syns felet. En läsare ser en sparad utskrift och ingen knapp. Radera visas för den som `farAndra` släpper igenom, i detaljen och på en trasig rad, och frågar innan `onRadera` anropas. (0.100.0, ändrat i 0.102.0) **Taggar**: knappen Taggar bredvid sökfältet filtrerar (OCH), postens taggar står som färgade piller på kortet och läggs till och tas bort där, och det anropar `onSpara({ id, taggar })` för den som får ändra posten. Appens `onSpara` ska skicka `taggar` vidare till `createBibliotekskalla.spara`, som tar bort fältet med `FALT_BORT` när sista taggen tas bort. Taggarnas form, tak och dubbletter: `TAGGFORM`, `MAX_TAGGAR`, `MAX_TAGGLANGD`, `taggarFel(v, sprak?)` (0.149.0: texten på `sprak`, förval svenska; `ORD_TAGGFEL` i `lib/bibliotek.js`, och raden ger den sitt språk); det personen skriver görs om med `normaliseraTagg` (NFC, utan #, gemener, ett mellanslag) och `normaliseraTaggar` (samma för en lista, utan dubbletter); gruppens taggar: `allaTaggar(poster)`. (0.102.0) **Som SessionStudios kort**: varje post är ett kort med rund ikonplatta, titel, typen i singular, taggarna som färgade chips (`taggfarg(tagg)` ger en av `TAGGFARGER`, tokens `--color-tagg-1` till `--color-tagg-8`, samma hash som SessionStudio), förhandstext och metaraden. Ett ljud spelas med `OpsSpelaKnapp` till höger när kortet står i skalet. Flikarna är piller som rullar i sidled (Radix Tabs: piltangenter, Home och End), platsväljaren ett piller i vyns huvud bredvid kugghjulet, och antalet står i fliken Allt. Ny och Taggar har ram. Tomma flikar döljs utom Allt och Ljud. Taggar läggs till och tas bort direkt på kortet, och Taggar-knappen filtrerar. Långtrycket är en kort ruta förankrad vid raden, utan hastighet och hopp. ⛔ **(0.114.0, cllp/ops-framework#403) `kalla`:** med bibliotekskällan (`createBibliotekskalla`) läser vyn själv, med `kalla.prenumerera` när den finns och annars `kalla.las()` en gång, så en ny post syns utan omladdning. Ett fel i strömmen står i `fel` tills nästa lyckade leverans. Prenumerationen stängs när vyn lämnas. `kalla` ska vara stabil mellan renderingar (`useMemo`). `poster`, `fel`, `trasiga` och `laddar` utelämnas då, och ges de ändå kastar vyn, eftersom två sanningar om samma lista hade låtit den ena vinna tyst. Utan `kalla` är vyn som förut. **(0.115.0, cllp/lifehub.app#349) Utskrift av ett ljud.** `onSkrivUt(post) => Promise<void>` ger knappen "Skriv ut texten" på en ljudpost som inte har någon utskrift: medan löftet pågår står "Skriver ut…" på posten, och ett fel visas på posten med knappen kvar. Texten kommer inte i svaret: servern skriver fältet `utskrift` på posten (Admin SDK), och vyn visar det under spelaren med radbrytningarna bevarade. Under texten finns Kopiera ("Kopierat") och, när `onAnteckningAvUtskrift(post)` ges, "Gör en anteckning av texten". Utan propsen ritas ingen knapp. ⛔ `onGorForslag` är borta och kastar; förut löste `onSkrivUt` till `{ text, forslag }`. (0.133.0) **En meny för alla fyra typer** och Dela länk för alla (se [Alla fyra typer delas](#alla-fyra-typer-delas-01330)). **`onSkrivUtIgen({ id, groupId })` och `onTaBortUtskrift({ id, groupId })`**, och utskriften som går i bakgrunden med läget på posten (`utskriftJobb`): se [Utskriften går i bakgrunden och kan köras om](#utskriften-går-i-bakgrunden-och-kan-köras-om-01330). **0.132.0 (lifehub.app#389):** `utanHubb` döljer hubblänken och modulramen (gästen har ingen hubb), och `adresserPaBegaran` hämtar filernas adresser bara för den öppna posten, aldrig för hela listan (en post som inte är öppen har läget `pa-begaran`). ⛔ Förvalet hämtar en adress per fil när listan ritas, vilket är billigt för en medlem (`getDownloadURL`) och dyrt för en gäst, där varje adress är en signering som räknas mot ett tak per dygn. Designen av skiva 2 antog att listan hämtade lazy; mätt var det fel. ⛔ **0.153.0 (#460 punkt 3): textfil och taggar i detaljen.** `hamtaFil: (sokvag) => Promise<Blob>` (normalt `lagring.hamta`) visar en `text/plain`-fil som text i detaljen, avkodad som UTF-8 (Windows-1252 om byten inte är giltig UTF-8, `avkodaTextfil`), de första `TEXTFORHANDS_BYTE` (100 000) byten med en rad som säger att resten finns i filen; en tom fil och ett fel skrivs ut, och länken står kvar under. Utan `hamtaFil` visas bara länken, som förut. **Postens taggar ritas under innehållet i detaljen** (`OpsTaggRad`, samma rätt att ändra som på kortet, utan filter). Filen laddas upp med `text/plain; charset=utf-8` (`lagringsContentType`), så att en länk som öppnas direkt från lagringen inte visar "fÃ¶r" ⛔ **0.206.0 (lifehub.app#696): bild i en anteckning.** `onLaggBildIAnteckning({ postId, plats, fil }) => Promise<{ namn }>` (valfri) ger en SPARAD antecknings redigering knappen "Lägg till bild", och en bild som klistras in i textrutan tas av rutan (`preventDefault` och `stopPropagation`, så att appens egen inklistring inte gör en bildpost). Ramverket krymper bilden först (`readAttachment`: längsta sidan 1600 px, JPEG; en GIF lämnas orörd, en HEIC webbläsaren inte kan läsa nekas med skälet), appen lägger filen i postens mapp (`plats` är postens `groupId`) och svarar med filnamnet, och ramverket skriver `![](namn)` vid markören. Medan uppladdningen pågår står "Laddar upp bilden." och Spara och Avbryt är spärrade (`OpsDokument` `vantar`), så att ingen bild tappas tyst. En ny anteckning har ingen knapp. `bildIAnteckningAdress({ postId, plats, namn }) => string | Promise<string>` (valfri) ger läsningen sina bilder (`OpsMarkdown` `bildAdress`); utan den står raden "Bilden visas inte här än." En anteckning med bilder flyttas och kopieras inte (`flyttaBibliotekspost`). Utan propsen är allt som förut. ⛔ **0.207.0 (lifehub.app#696):** `bildIAnteckningFel({ postId, plats, namn }) => boolean | Promise<boolean>` (valfri): en bild vars adress inte laddas frågar appen; sant betyder att appen ger nya adresser, falskt ger raden "Ladda om sidan för att se bilden.", och utan propen står "Bilden kunde inte visas.". Gästens vy ger både den och `bildIAnteckningAdress`. Tillbaka, en annan post eller en ny vy (telefonens bakåtgest) mitt i en uppladdning tappar inte bilden: uppladdningen slutförs och raden skrivs in sist i den SPARADE texten med `onSpara({ typ: "anteckning", rubrik, text, id })`; det som skrivits men inte sparats sparas inte, och ett fel som inte längre har en ruta att stå i kastas vidare. Rutan med knappen läses in när den behövs (`BibliotekAnteckningsbildLat`, förladdad när webbläsaren har tid över om `onLaggBildIAnteckning` finns): medan den hämtas står textrutan där utan knappen, och en bild som klistras in under tiden når inte appens inklistring ⛔ **0.209.0 (lifehub.app#706): .md in, anteckningen ut, och "I repot" som träd.** En `.md` eller `.markdown` som läggs in med "Ny fil" läses som text och sparas som en ANTECKNING genom `onSpara({ typ: "anteckning", rubrik, text })` (rubriken ur den första `# `, annars filnamnet); finns redan en anteckning med samma rubrik frågar vyn (Ersätt skickar den befintligas `id`, Lägg in som ny, Avbryt). Bilder med sökväg och relativa länkar står kvar i texten och beskedet säger att de visas som text. En text över `MAX_BIBLIOTEKTEXT` (nu 50 000) läggs in som fil (`text/markdown`) via `onLaddaUpp`, och med `hamtaFil` ritas en sådan fil som markdown i detaljen. Anteckningens meny har Ladda ned som Markdown (.md), PDF och HTML (inte med `utanNedladdning`); HTML-sidan är `markdownSomHtml` (escapad, utan skript), PDF är utskriften av samma sida i den avspärrade rutan. Raden "I repot" (`repoLasare`) är infälld från början och läser repot först när den fälls ut, utfällningen minns per plats, mapparna fälls ut på plats (en nivå per läsning, indraget slutar växa efter tre nivåer), och varje fil har ⋮ med Lägg i Biblioteket (`onLaggRepoFil`) och Öppna i GitHub. (0.216.0, lifehub.app#775) Överst står mappen i repot (`RepoLasning.kalla`, länk bara till github.com), "Hämtad från GitHub <tid>" (`RepoLasning.hamtad`, ingen tid när läget är `fel`) och Läs om, som läser om projektmappen och alla utfällda mappar utan att fälla ihop dem. Knappen är upptagen tills projektmappen svarat, så appens läsare ska alltid svara eller kasta. ⛔ Reglerna (taket och `text/markdown`) ska vara deployade före klienten ⛔ **0.298.0 (lifehub.app#989 steg 3c):** `sparaRitningskontroll({ postId, nr, sokvag, rapport })` sparar QA-rapporten för en ritnings nuvarande version, se raden för `sparaRitningskontroll` |
| `bibliotekregelfragment` | samlingsnamnet. Limmas in efter `regelfragment()`. Medlem läser. En person (inte en agent) skapar som sig själv, med serverns klocka. Författaren eller admin ändrar, och `andrad` är serverns klocka. Författaren med aktivt medlemskap, eller admin i gruppen, raderar. Läsregeln är medlemskap i radens grupp, aldrig `isAuth()` (0.93.0) Andra argumentet `{ gruppPrefix, postPrefix }` (förval `grupper` och `bibliotek`) säger var filerna ligger: `fil.sokvag` måste vara exakt `{gruppPrefix}/{groupId}/{postPrefix}/{postId}/{filnamn}`: fem icke-tomma segment, postens egen grupp, `postId` är dokumentets id, inget segment är `.` eller `..` och inget styrtecken finns. Jämfört segment för segment. Skicka samma prefix som till `lagringsregelfragment({ bibliotek })`. En uppdatering som bara rör `durationMs`/`peaks` får lämna `andrad` som den var. ⛔ **(0.121.0, lifehub.app#366) `{ handelser }`** (appens händelsesamling, inget förval) släpper in platsen `handelse~<grupp>~<händelse>` som en tredje plats. Läsa: aktiv medlem i platsens grupp, OCH händelsen finns, OCH händelsens `groupId` är platsens grupp (annars öppnar en påhittad plats en annan grupps händelsefiler). Skapa: som i gruppen (en person, som sig själv, serverns klocka) OCH händelsen finns i gruppen OCH typen är `fil`. Ändra och radera: författaren, ägare och admin i gruppen. "Den som får redigera händelsen" är en aktiv medlem, som i `gruppadSamling` och i båda apparna; ingen egen ratt. Utan `handelser` är texten byte för byte den förra och en händelseplats nekas. Skicka `handelsefiler: true` till `lagringsregelfragment` också ⛔ **(0.122.0, lifehub.app#366 punkt 3, `docs/beslut/0007`) `{ arenden }`** (appens ärendesamling, normalt inkorgen, inget förval) släpper in platsen `arende~<grupp>~<id>` på samma sätt som händelsens, som en fjärde plats. Id:t är inkorgspostens id, och ärendet är den posten (GitHub-kopian är en spegel som aldrig äger filer). Läsa och skapa kräver att posten finns i `arenden` OCH att dess `groupId` är platsens grupp. Skapa kräver dessutom en person och `typ == "fil"`. Ändra och radera som i gruppen. Ett ärende-id slås upp i ärendesamlingen och ett händelse-id i händelsesamlingen, aldrig tvärtom. `arenden` och `handelser` är oberoende av varandra, och utan `arenden` är texten byte för byte den som 0.121.0 skrev. Skicka `arendefiler: true` till `lagringsregelfragment` också ⛔ **(0.135.0, lifehub.app#409) `skapadAv.via`.** En post en personlig API-nyckel skrev åt personen bär `via`, skrivet av servern. En klient skapar aldrig en post med `via`, och `skapadAv` står stilla vid en ändring som förut. Men personen och admin ska kunna ÄNDRA en sådan post: `opsSkaparstampel` släpper in de fyra klientfälten ELLER exakt den stämpel som redan står på raden, och därför nekar reglerna inte längre en ändring av en post som bär `via`. Texten ändras mot förra versionen (regelfixturerna följer). Regelprov i `rules/__tests__/skapare-via.test.mjs` |

---

## Smart länk och listor (0.128.0)

CP 2026-10-19 och 2026-10-20 (lifehub.app#378): "Inget avancerat men smart länk." Länken fyller i sig själv, och en lista är en post i Biblioteket som pekar på andra poster. Ingen ny app, ingen ny låttyp, ingen inbäddad spelare, inga fler källor än de fyra.

**Smart länk.** `OpsBibliotek` tar valfri `onLankInfo(url) => Promise<{ titel?, artist?, kalla?, bild? }>`. När en länk från Spotify, YouTube, Apple Music eller SoundCloud klistras in i Ny länk fylls rubriken i som "Titel, Artist" (`lankRubrik`) och går att ändra. Faller anropet står rubrikfältet tomt och felet sägs i en rad, aldrig tyst. Posten sparar `kalla` (`spotify`, `youtube`, `applemusic`, `soundcloud` eller `annat`) och `bild` (https, `BILDFORM`). ⛔ `kalla` väljs aldrig, den **härleds ur adressen** med `lankKalla(url)`: `LANKKALLOR` är värdlistan, och modellen, Firestore-regeln (`lankkallaForm(kalla)` blir regelns `matches()`) och nodsidans vitlista läser samma lista. En `kalla` i `onLankInfo`-svaret ignoreras. `lankKallnamn(kalla)` är namnet att visa. Listan och detaljen visar källans märke (fyra små SVG-sökvägar ur simple-icons, CC0, i `src/lib/kallmarken.js`) och omslaget; ett tryck på en musiklänk öppnar adressen direkt. Serverns halva är `lankInfoUrOembed` i `ops-framework/node`. Utan `onLankInfo` fylls inget i.

**Fil i GitHub (0.186.0, cllp/lifehub.app#653).** `OpsBibliotek` tar valfri `githubLasare(post) => Promise<{ lage, text?, base64?, mime?, andrad?, av?, storlek? }>`. En länk vars adress är `https://github.com/<ägare>/<repo>/blob/<ref>/<sökväg>` öppnas då i ett läsläge i detaljen i stället för på github.com: överst "Ändrad {datum} av {av}" och "Öppna i GitHub", under den filen efter sin sort (markdown, html i den avspärrade rutan, pdf i bilageviset, bild, text och csv; word, excel och övrigt får "Kan inte visas i appen." och Ladda ned). `lage` är ett av `GITHUB_LAGEN` (`last`, `saknas`, `obehorig`, `inte-gruppens`, `for-stor`, `fel`), och ett avvisat löfte ritas som `fel`. ⛔ Ingen ny posttyp och inga nya fält: posten är en vanlig länk, och `githubDokument(url)` härleder repo, ref, sökväg, namn, ändelse och sort ur adressen (`kalla` förblir `annat`). `githubDokumentUrl({ agare, repo, ref, sokvag })` bygger adressen, `GITHUB_SORTER` är kartan från ändelse till sort (`svg` är `annat`, den kan bära skript) och `githubMarkdown(text)` gör bilder och relativa länkar till text. Ref är ett segment: en gren med snedstreck stöds inte. Relativa bilder i markdown visas inte. Utan `githubLasare` är länken som förut.

**Nål och stjärna (0.187.0, cllp/lifehub.app#653).** CP: "Stjärna = bara personen, Nål = överst för alla på platsen", också för dokument en agent lagt upp.
- **Nålen är taggen `nal` (`NALTAGG`, `arNalad`).** "Nåla fast" / "Ta bort nålen" (sv/en) står i radens meny och i detaljens meny, bredvid Arkivera, med samma rätt (`farAndra`) och samma väg: `onSpara({ id, taggar })`. Nålade poster står först i listan, en liten nål sitter före rubriken (texten "Nålad" finns för skärmläsare) och i detaljens huvud. Nålen är inget taggpiller och står inte i taggfiltret: den har ingen mening som filter, och arkivets tagg är tvärtom sättet att nå arkivet. Att ändra en annan tagg på en nålad post tar inte bort nålen.
- **Stjärnan är personens egen och bor hos appen, aldrig på posten.** `OpsBibliotek` tar valfria `stjarnor` (en `Set` eller lista med postid:n) och `onStjarna(post, pa) => Promise<void> | void`: båda eller ingen, annars kastas ett fel. Med dem får varje rad och detaljens huvud en stjärnknapp (`aria-pressed`, namnet "Stjärnmärk" / "Ta bort stjärnan", sv/en) som väntar medan anropet pågår, och ett avvisat löfte visas som ett fel under listan och i detaljen. Fliken "Stjärnmärkta" (efter Allt) visas så snart minst en post på platsen är stjärnmärkt, och visar bara de. Stjärnmärkta poster som inte finns på platsen räknas inte. Utan propsen är allt som förut.
- **`huvudRad` (cllp/ops-framework#517).** Valfri `ReactNode` som ritas som en egen rad under sökfältet, "+ Ny" och Taggar i huvudet (inte i samma rad: på en telefon krymper sökrutan då till ett par bokstäver). Ersätter att appen skjuter in en knapp i huvudet genom DOM:en och bevakar den med en MutationObserver. Kastar för `inbaddad`, som inte har något huvud.
- **Ikoner:** `IKON_FOR.nal` (`Pin`) och `IKON_FOR.stjarna` (`Star`). Nålen är samma bild som "Fäst" ett meddelande i ett samtal (`FastIkon`), eftersom det är samma betydelse.

**Listor.** Typen `lista` bär `poster: [id, ...]` i ordning, högst `MAX_LISTPOSTER` (200), varje id med formen `POSTIDFORM`, inga dubbletter. Långtrycksmenyn får "Lägg i lista" (välj en lista eller "Ny lista"). Listans detalj visar posterna i ordning; ordningen ändras genom att dra och med tangentbordet (upp och ner), poster tas bort och läggs till inifrån listan. Ändringarna ritas direkt och rullas tillbaka med ett synligt fel om skrivningen faller. ⛔ **Bara samma plats gäller genom hur listan läses**, inte genom regeln: `losLista(lista, platsensPoster)` slår upp varje id bland platsens egna poster, och regeln kan inte pröva det (högst tio uppslag per skrivning, en lista har upp till 200 id), så den låser bara formen (`listaFel`). ⛔ **En borttagen post syns**: `losLista` ger alltid lika många rader som listan har id (`post: null` och `skal: "saknas"` eller `"lista"`), och vyn skriver "Finns inte längre". `listorAttLaggaI`, `kandidaterForLista`, `laggTillPost(poster, id, sprak?)` (kastar när listan är full, med texten på `sprak`, `andrad: false` vid dubblett) och `taBortPost` är de rena hjälparna, och `listaFullText(sprak?)` är texten för en full lista, samma ord i listvyn och i felet (#691). En lista flyttas eller kopieras inte mellan platser (`flyttaBibliotekspost` kastar), och en lista ligger inte i en lista.

**Regeln.** `bibliotekregelfragment` tillåter `lista` med `poster` (list, högst 200, unika, id-form) och `lank` med `kalla` och `bild`. `kalla` måste stämma med adressen, `bild` är https. Typ- och fältlistan är `BIBLIOTEKFALT`. Deploya reglerna FÖRE klienten.

**Admin och apparna (#252).** `ADMINGRUPPFALT` har sedan 0.128.0 `moduler` och `huvudmeny`: en admin slår av och på gruppens appar och byter ordning, i regeln och i `OpsGruppFormular` (`moduler.farAndra`). Ägaren behåller det som inte går att ångra eller som rör datakällor: arkivera, externa datakällor och typavvikelser (`AGARGRUPPFALT`; en grupp raderas aldrig av en klient). `modulinstallningar` (appens egna inställningar) är kvar ägare-bara.

**Mejla en länk (#356).** Dialogen Dela länk (`OpsBibliotek` och `OpsHandelsePanel`) får fältet "Skicka till mejl" och en knapp när appen ger `onMejlaLank({ id, url, till })`. Adressen prövas med `epostFel` (`EPOSTFORM`, en sanning med `createGroupService` och `OpsGruppFormular`) före anropet; orden ligger i `ORD_MEJLALANK`. Utan prop syns inget fält.

**Video.** `<video controls playsinline>` är ett medvetet undantag från regeln om webbläsarens kontroller (CP 2026-10-20): på iPhone öppnas helskärm med telefonens egen spelare och rätt kontroller. `check-webblasarkontroller` vaktar inte `<video controls>`, så inget undantag behövs i vakten.

---

## Gruppens egna platser och skaparaderna (0.155.0, cllp/ops-framework#469 och cllp/lifehub.app#491)

CP 2026-10-29: gruppen ska kunna skapa egna platser i Biblioteket (Demos, Live, ett projekt), och en fil hamnar där bara för att någon väljer det. Platsen är ett namn, och posterna är de vanliga biblioteksposterna med `groupId: "plats~<grupp>~<id>"`.

⛔ **Skärmtid, svaret på frågan till ärendet.** En plats är ett val till, och det motiverar sig så här: agenten läser platserna och hittar filerna åt dig (den skapar inga, eftersom varje skrivregel kräver en person), och den som aldrig skapar en plats ser exakt det som syns i dag. Allt ritas bara när appen skickar `egnaPlatser`. Växlaren får ett sökfält först över åtta platser.

⛔ **Agenten och platserna (jämfört med kalenderdelningen i 0.154.0).** Där läste agenten ingenting, eftersom en delad kalender bär innehåll som aldrig var agentens att se. Här är platserna bara namn och posterna är gruppens bibliotek, som en agent redan läser: samma rättighet, en rad mer att läsa. Skriva gör den inte.

**Modellen.** `createPlatskalla({ source, platser: "<samlingsnamn>", groupId, skapare })`. Dokumentet är `{ groupId, namn, skapadAv, skapad, arkiverad }` och id:t är dokument-id:t `<grupp>|<plats-id>`. Det gör id:t unikt per grupp genom en riktig begränsning (regeln kräver nyckelformen, och ett andra skrivande med samma nyckel blir en ändring där bara `namn` och `arkiverad` släpps in), och anroparen får skicka id:t själv (`skapa({ namn, id })`, till exempel projektets tagg) eller låta det härledas ur namnet.

**Reglerna.** Limma in `platsregelfragment("<samlingsnamn>")` efter `regelfragment()`, sätt `platser: true` på `bibliotekregelfragment` och på `lagringsregelfragment({ bibliotek })`. Medlemmar läser och skapar, skaparen eller ägare och admin byter namn och arkiverar, ingen raderar. **Förvaltad av en modul:** `forvaltas: { modul }` skrivs bara av servern (`byggForvaltadPlats`, `uppdateraForvaltadPlats`), och en klient ändrar ingenting på en sådan plats; i vyn står raden "Sköts från <modul>" i stället för Byt namn och Arkivera. Kostnaden är mätt: två av tio dokumentanrop på varje väg. ⛔ **Posterna slår inte upp platsen alls**: gruppen står i platsens id, så en post kan skrivas till en plats som saknar dokument. Den syns då inte i växlaren, och behörigheten är gruppens bibliotek.

**Ett verktygs egna filer i Biblioteket (`bibliotek.visare`, cllp/lifehub.app#1842).** Ett verktyg ritar sin filtyp på ett ställe, och Biblioteket, versionsraden, helfönstervyn (`OpsHtmlVy`) och sidan för en delad länk (`OpsDelad`) frågar alla platsen innan de väljer sin egen ritare. En ändring i verktyget syns därför i varje fil som redan finns, utan att någon fil sparas om.

| Fält | Vad det är |
|---|---|
| `filtyper` | MIME-typerna som är verktygets egna. De ska finnas i `FILMIME`, som reglerna också läser. En filtyp har ett verktyg: två anspråk på samma kastar |
| `komponent` | Får `{ innehall, namn, fyll }`: filens text, aldrig dess adress. `fyll` är sant när ytan har en egen höjd |
| `tolkar` | Valfri, `{ filtyper, ar(innehall) }`: äldre filer i en typ som andra också använder, till exempel HTML. Svarar `ar` nej, eller faller den, ritas filen som utan verktyget |
| `exportera` | Valfri, `({ innehall, namn }) => { innehall, namn }`: filen som Ladda ned sparar, gjord i stunden. Faller den sparas filen som den ligger |

`visareFor({ moduler, grupp })` slår upp ritarna för en grupp och ges till `OpsBibliotek` som `visare`. `grupp: null` är en plats utan grupp (Mitt bibliotek, och `OpsDelad` på en delad länk), `undefined` en grupp som inte lästs. `valjVisare(visare, mime)` väljer ritaren för en fil, och svaret är det `OpsHtmlVy` tar som `visare`. Platserna står i `BIBLIOTEK_PLATSER`.

⛔ Är verktyget borttaget ur gruppen anropas ingenting av det: då står "Kartor är borttaget ur gruppen. Lägg till det igen för att se det här.", och filen ligger kvar och går att ladda ned. En delad sida känner inte gruppen, så `createDelningService` tar `verktygPa({ groupId, mime })` och svarar `verktygBorttaget: true` när svaret är nej (`DELNINGSSVARSFALT_VALFRIA`).

En sparad karta har typen `KARTA_MIME` och ändelsen `KARTA_ANDELSE` (`.karta`). Den har versioner, som ett HTML-dokument och en ritning. ⛔ Reglerna läser `FILMIME` och `VERSIONERADMIME`: generera om och deploya dem innan en app sparar en sådan fil.

**Skaparaderna (`skapa.rad`).** En modul registrerar en rad i plusmenyn och i långtrycket: `{ plats: "skapa.rad", id, etikett: { sv, en }, ikon, onSkapa }`. Skalet ritar raden efter "Ny grupp", bara för moduler som är installerade i den aktiva gruppen (samma modulspärr som övriga tillägg), och anropar `onSkapa({ grupp })` med den aktiva gruppen. Med `snabbmenyer` (0.234.0) står raden också i snabbmenyn, i pluset, långtrycket och den flytande knappen, efter de fyra fasta raderna och i modulordning. Exempel: `tillagg: [{ plats: "skapa.rad", id: "ny-anteckning", etikett: { sv: "Ny anteckning", en: "New note" }, ikon: <AnteckningIkon />, onSkapa: ({ grupp }) => oppnaAnteckning(grupp) }]` i modulens manifest. Ingen modul får en fast rad i skalet.

**Appens egna rader i pluset (`skapa.rader`, 0.304.0, cllp/lifehub.app#1232).** En rad som inte hör till en modul, till exempel "Min privata yta" för den som saknar ett hem: `skapa.rader: [{ id, etikett, ikon, onSkapa }]`, där `etikett` är en sträng eller `{ sv, en? }` och `ikon` ett React-element. Skalet ritar raderna efter "Ny grupp" och före modulernas `skapa.rad`, i pluset, långtrycket och, med `snabbmenyer`, i snabbmenyn (id `app:<id>`) och den flytande knappen. Listan stängs först och `onSkapa({ grupp })` anropas i nästa varv, med `skapa.aktivGrupp` eller `null`; väntan visar appen där raden leder. Raderna räcker ensamma för att pluset ska synas. Fel form kastar (`valideraSkapaRader`). En låtsasmodul i `skapa.moduler` för att bära en sådan rad behövs inte längre.

**Deployordning:** ramverket mergas och publiceras, reglerna (`platsregelfragment` och `platser: true`) deployas, och först därefter mergas appens klient som skriver platser.

## Kommentarer på en post, genom chatten (0.191.0, cllp/lifehub.app#663)

CP 2026-11-05: "Vi behöver ha kommentarer på artefakter, även för gäster. Alla typer av artefakter skall kunna ha en kommentarstråd." Och samma kväll: "Skall vi vinkla oss med chatten istället?" Svaret blev chatten.

⛔ **Skärmtid, svaret på frågan till ärendet.** Skärmtiden minskar: samtalet om en fil sker där gruppen redan pratar, och det blir ingen andra inkorg. En kommentar i biblioteket syns i chatten med posten som kort, och ett svar i chatten syns under posten.

**Modellen: inget nytt fält, ingen ny samling, ingen ny regel.** Kommentarstråden för en post är ett rotmeddelande i gruppchatten vars id följer av posten, `kommentarRotId(postId)` = `post-<id>` (`KOMMENTARROT_PREFIX`, `postIdUrRot`). Prefixet är `post-` och inte `post~`: samtalsfragmentet nekar med `bilagor` ett meddelandes id som bär trådskiljetecknet (`BILAGA_TRADSKILJE`), och vakterna är `rules/__tests__/postkommentarer.test.mjs` och ett enhetsprov härlett ur `tradskiljeTeckenklass`, och svaren ligger i dess tråd, `<samtal>/<sid>/<tradar>/post-<id>/<meddelanden>`. Den första kommentaren SKAPAR roten med det id:t, och texten är kommentaren och postens länk (`kommentarRotText`, länken ur `bibliotekslank(bas, { plats, postId })`, formen `<bas>?plats=<p>&post=<id>` som appens sökträff). Finns roten redan blir kommentaren ett svar. Samtalskällans `skickaPaRot(sid, rot, { text, rotText, av })` gör det: med `createNew` (minneskällan, Admin SDK) i ett atomärt steg, och i webbklientens källa genom regeln (meddelanden har `allow update: if false`, så en andra skapelse nekas och då läses roten). Två som skriver samtidigt: den som får "finns redan" skriver som svar.

**Medlemmen.** `createPostkommentarer({ samtal, groupId, uid, bas, namnFor })` ger källan (`Postkommentarer`: `las`, `kommentera`, `prenumerera`, `kanKommentera`) som `OpsBibliotek({ kommentarer })` tar. Menyn får "Kommentera", och postens detalj tråden under innehållet (`BibliotekKommentarer`, orden i `ORD_BIBLIOTEKKOMMENTARER`): kommentarerna, äldst först, och ett fält. Mitt bibliotek kommenteras inte. I trådens rader står postens egen länk inte med (`utanPostlank`). Ge källan som SAMMA objekt mellan ritningarna (`useMemo`). Tråden läses in när den behövs: `OpsBibliotek` ritar `BibliotekKommentarerLat` (en dynamisk import, `LatGrans` runt med orden i `ORD_BIBLIOTEKKOMMENTARER_LAT`) och förladdar biten med `forladdaBibliotekKommentarer` när webbläsaren har tid över, bara när appen gett `kommentarer`. `check:delbarhet` kräver att `BibliotekKommentarer` ligger i en egen bit.

**Kortet i chatten.** `bibliotekPostkort({ bas, hamta, onOppna, sprak })` är chattens `postkort` för länkar till biblioteket: `lasBibliotekslank(bas, url)` ger plats och post, appens `hamta({ plats, postId })` posten (genom samma källa som biblioteket, så att reglerna avgör), och kortet ritas med `postkortFor` (samma rubrik, typ och ikon som listan, i en egen modul som hämtas först när ett kort slås upp). Titeln lagras aldrig: en post som bytt namn visar det nya, en borttagen eller oläsbar post ger bara texten. Ge objektet med `useMemo`.

**Länkar till appen och spela-länken (0.234.0, cllp/lifehub.app#860).** En länk i en text (`OpsMarkdown`) till appen själv, relativ (`/bibliotek?...`) eller med samma ursprung, navigerar i appen med skalets `onNavigate` utan omladdning; externa länkar öppnas i en ny flik som förut. En relativ adress blir en länk bara när den börjar med ett enda `/`, aldrig `javascript:` eller `//annan.se`. `lasBibliotekslank` godtar `?grupp=&post=` som `?plats=&post=`. `medSpela(lank)` lägger `spela=1` på en ljudposts länk: detaljen startar då spåret i skalets spelare och tar bort parametern ur adressen. Säger webbläsaren nej står en uppmaning att trycka på Spela, med knappen i fokus. En länk med `spela=1` blir också ett kort i chatten (0.234.0): `lasBibliotekslank` svarar `{ plats, postId, spela: true }`, och kortets `onOppna` får samma svar, så att appen navigerar med `medSpela`. Ett annat värde än `1`, eller en annan extra parameter, ger ingen post.

**Gästen.** Med `grupp.samlingar.tradar` och `grupp.bibliotekBas` i `createGastService`: `chatt` ger varje meddelande `svar` (antalet svar gästen ser) och `kort` (`GASTPOSTKORTFALT`) för en länk till en post gästen ser (`gastSerBibliotekspost`, samma prövning som `bibliotek`, en sanning för listan och kortet; `adresserIText` hittar länkarna), `chatt({ trad })` ger tråden (`rot` och svaren, `rot: null` när roten inte finns), `skrivChatt({ trad, text })` svarar i en tråd med bara text, och `kommenteraPost({ postId, text })` (i `GASTGRUPPATGARDER`) skriver kommentaren som en medlems. `hamta().grupp.kommentera` säger att det går. `OpsGastChatt` ritar "N svar", tråden och korten; `OpsGastGrupp` kopplar allt, och ett kort öppnar posten i gästens bibliotek. Gästens trådsvar raderas med gästen.

**Appen gör:** ger `kommentarer={createPostkommentarer(...)}` till biblioteket, `postkort={bibliotekPostkort(...)}` till chatten, och `tradar` och `bibliotekBas` till gästtjänsten, och släpper igenom `kommenteraPost` i `/api/gast`. Reglerna ändras inte.

## HTML-dokument i Biblioteket (0.156.0, cllp/ops-framework#472)

CP 2026-10-29: "Ja, och ja kod får köras i rutan. Man kan ju också be en agent om att uppdatera en artefakt i så fall ... eftersom det är text." Och om API:et: "Se till att det funkar via API också. Jätteviktigt." Skälet är att slippa exportera en ny PDF varje gång: en rapport eller ett diagram ligger i Biblioteket och öppnas direkt, också i telefonen, och agenten skriver och uppdaterar den.

**Skärmtid (frågan till ärendet).** Minskar: ingen export och ingen PDF att skicka runt, och agenten uppdaterar rapporten åt gruppen. Den som aldrig laddar upp en HTML-fil ser exakt det som syns i dag.

**För användaren.** `text/html` är en tillåten filtyp (samma tak som text, 25 MB). Dokumentet öppnas i en ruta i detaljen, märkt med filens namn och vem som laddade upp den, med knappen **Spara som PDF**. Länken under rutan laddar ned filen. En uppdatering skapar en ny version, den förra finns kvar och kan återställas.

### Säkerhetsmodellen, och varför den ser ut så här

En HTML-fil kan köra kod. Ritad i appens eget ursprung kunde koden läsa inloggningen hos den som öppnar filen och handla i hens namn: vem som helst i gruppen kunde ta över de andras konton genom att ladda upp en fil. Därför:

| Del | Vad som gäller | Skäl |
|---|---|---|
| Rutan | En `iframe` med `sandbox="allow-scripts allow-modals"` (`HTML_SANDBOX`) och inget annat | `allow-scripts` är CP:s ja till att kod körs. `allow-modals` krävs för `window.print()`. **`allow-same-origin` saknas**, och det är hela skyddet: rutan får ett anonymt ursprung och når varken appens inloggning, lagring, kakor eller fönster. Med det flaggat kan koden i rutan ta bort sandlådan ur sin egen ram |
| Inget annat tillåtet | Ingen `allow-top-navigation`, `allow-popups`, `allow-forms`, `allow-downloads` | Koden byter inte appens sida, öppnar inga fönster och skickar inga formulär |
| Innehållet | `srcdoc` ur texten som hämtats med inloggningen (`hamtaFil`), aldrig en adress till appens ursprung | Ett `src` mot appen hade gett rutan appens ursprung |
| Direktlänken | Filen laddas upp med `Content-Disposition: attachment` (`lagringsContentDisposition`) och en direktlänk laddar ned den. **Storage-regeln nekar en HTML-fil utan det** | En HTML-fil som ritas på lagringens adress körs utanför rutan. Signerade adresser från servern (delning, gäster) är alltid `attachment` för HTML (`delningsDisposition(namn, bifoga, mime)`) |
| Oföränderlig | Ett HTML-objekt i lagringen skrivs aldrig över (Storage-regeln nekar en andra skrivning). Varje version är ett eget objekt | En historik vars filer går att byta ut är ingen historik |
| Märkningen | Rutan säger filens namn, vem som laddade upp den, att innehållet kommer från filen och körs avskilt från appen, och att man aldrig skriver sitt lösenord där | Skyddet mot ett ritat inloggningsformulär som ser ut som appens eget. Koden når inte appens inloggning, men den kan visa en text som ber om ett lösenord |

⛔ **Appens CSP gäller också rutan (hypotes, ska mätas i appen).** Ett `srcdoc` ärver sidans Content-Security-Policy. En app som inte tillåter inline-skript i `script-src` stoppar dokumentets egna skript och skriptet som tar emot utskriftsmeddelandet; texten och formatet visas ändå. Ramverket ändrar ingen CSP och lovar inte att diagram fungerar i en app med strikt CSP. Mät i appen med ett dokument som ritar ett diagram.

⛔ **En publik delningslänk till en HTML-fil är en nedladdning.** Ramverket ritar inte HTML på den publika sidan eller i gästvyn (`OpsDelad`, `OpsGastGrupp`): rutan finns bara i Biblioteket, för den som är inloggad.

### Spara som PDF (väg 1: webbläsarens utskrift)

Knappen vid rutan skickar ett `postMessage` ({ typ: `HTML_UTSKRIFTSMEDDELANDE` }) till rutan. Visningen har lagt in ett litet skript först i `srcdoc` (`HTML_UTSKRIFTSSKRIPT`, efter en inledande doctype om dokumentet har en) som tar emot meddelandet och anropar `window.print()`. PDF väljs i webbläsarens utskriftsruta. Skriptet svarar bara när `event.source === parent`, alltså fönstret som ritar rutan: ett meddelande från något annat fönster eller från dokumentets egen kod gör ingenting. Meddelandet skickas till `"*"` eftersom rutan har ett anonymt ursprung, och det bär ingenting hemligt.

**Länkar i dokumentet (0.165.0).** En `srcdoc` ram ärver appens basadress, så `href="#avsnitt"` skulle annars ta ramen bort från dokumentet. `byggSrcdoc` lägger därför också in `HTML_LANKSKRIPT`: en länk till `#id` eller `name` rullar dit i dokumentet, `#` och `#top` rullar till början, en http(s), mailto eller tel länk skickas till föräldern som `{ typ: HTML_LANKMEDDELANDE, href }`, och alla andra länkar stoppas. `HtmlRuta` tar bara emot meddelandet från sin egen ram, prövar adressen med `externLankAdress` (ger adressen eller `null`) och öppnar den i en ny flik med `noopener,noreferrer`. Sandlådan får ingen ny rättighet. Skriv alltså innehållsförteckningar som vanliga `<a href="#id">` mot element med `id`.

⛔ **Hypotes, inte mätt: iOS Safari kan skriva ut hela sidan i stället för bara rutan.** Mät på en riktig iPhone innan knappen lovas där. Faller det visar knappen på telefonen dokumentet ensamt i ett eget avspärrat läge och skriver ut därifrån. Det är inte byggt. Väg 2 (en PDF som byggs på servern med en webbläsare utan fönster, exakt överallt men en ny serverdel som kör dokumentets kod på servern) är inte beslutad och inte byggd.

### Versionerna

Att uppdatera ett HTML-dokument skapar en ny version, den förra finns kvar och kan återställas. Mätt före bygget: ramverkets "Ångra" (`OpsSvepRad`, `useOpsToast().show({ atgard })`) är ett fönster på åtta sekunder i vyn och ingen historik, och `arkiverad` (platser) och `delete: if false` är mönstret "ta aldrig bort". Versionerna följer det senare: allt skrivs, inget raderas, och en återställning skapar en ny version.

| Del | Var | Vad |
|---|---|---|
| Dokumentet | Biblioteksposten (typ `fil`, MIME `text/html`) | Pekar på den **nuvarande** versionens fil. Fältet `version` `{ nr, av, tid }` säger vilken version det är; fältet saknas på version 1 |
| De ersatta versionerna | En samling appen namnger (ramverket känner inget samlingsnamn), nyckeln `<postId>\|<nr>` | `{ groupId, postId, nr, fil, av, tid }`: exakt posten som den var, skriven en gång |
| Filerna | `<mapp>/v<nr>-<slump>-<namn>` i dokumentets egen mapp | Ett objekt per version, aldrig överskrivet. En återställning pekar på det gamla objektet i stället för att kopiera det |

⛔ **En sanning per faktum (regel 2).** Den nuvarande versionens fil står bara på posten, och en ersatt versions fil bara i dess versionsdokument. Listan över versioner är härledd (`versionslista`): ingen lista lagras. ⛔ **Nyckeln är constrainten (regel 2):** två som uppdaterar samtidigt ur samma version vill båda skriva `<postId>|<nr>`, och bara en får det. Den andra får en konflikt, aldrig en tyst överskrivning.

**Reglerna.**
`bibliotekregelfragment("<posts>", { versioner: "<samlingsnamn>" })` och `versionsregelfragment("<samlingsnamn>", { bibliotek: "<posts>" })` limmas in efter `regelfragment()`; `lagringsregelfragment({ bibliotek })` får attachment-kravet och oföränderligheten utan något nytt val.
- En HTML-posts `fil.sokvag`, `fil.byte` och `fil.mime` ändras aldrig utan att samma skrivning också sätter `version.nr` till nästa nummer, med den som skriver (`version.av.uid == request.auth.uid`) och postens nya `andrad` som `version.tid`, byter fil, **och** skriver versionsdokumentet för den ersatta versionen (`existsAfter`).
- Versionsdokumentet skrivs bara om posten samtidigt byter fil (`getAfter`), och är exakt posten som den var: samma plats, fil, skrivare och tid, postens nuvarande nummer och nyckeln `<postId>|<nr>` (ett löst hängande dokument i samma skrivning nekas). Det har ingen egen behörighetsprövning, avsiktligt: det kan inte skrivas utan att posten byter fil, och det får bara den som får ändra posten (skaparen, ägare och admin), till nästa nummer, som den som står som versionens skrivare. Varje villkor står på ett ställe (regel 2), och mutationsprovet visade vilka som var överflödiga. Aldrig ändra, aldrig radera. Läsa: den som läser platsen.
- `version` finns aldrig när posten skapas, och bara på ett HTML-dokument. Utan `versioner` i `bibliotekregelfragment` går ett HTML-dokuments fil inte att byta alls: hellre ett nej än en historik som går att kringgå.
- **Kostnad, mätt i emulatorn** (`rules/__tests__/htmldokument.test.mjs`): **2 av 10 dokumentanrop för versionsdokumentets skapande** och **2 av 10 för versionssteget på posten** (mätt i emulatorn, inte räknad ur uttrycken: antalet anrop i en regel säger inte vad Firestore räknar). Marginalen är mätt med N extra `exists()` mot de genererade reglerna, som för platserna.

**Klienten.** `laddaUppFil` skickar `contentDisposition` till lagringsadaptern (`createFirebaseStorageSource` sätter det) för en HTML-fil, och kastar med skälet om man försöker ersätta ett HTML-dokument med en ny fil (`laddaUppFil({ id })`): det är en ny version, och reglerna hade nekat det. Versionsraden i `OpsBibliotek` (ej utgivet, 0.158.0) läser, öppnar, återställer och laddar upp via callbacks som appen ger, se [Versionsraden i Biblioteket](#versionsraden-i-biblioteket-01580); skrivningarna går via servern nedan (appens API och agent). En flytt eller kopia av ett HTML-dokument till en annan plats börjar om på version 1 (historiken följer inte med).

### Servern: `createHtmlDokumentService` (`ops-framework/node`)

Läsa som text, skriva en ny version, lista versioner och återställa, för appens API och agent. Tjänsten prövar **inte** att den som anropar får: `plats` är något appens API redan gett rätt till, och ett dokument på en annan plats svarar `finns-inte`.

```js
const html = createHtmlDokumentService({
  kalla,                                  // Admin SDK-källa med read, list, createNew, updateIf, remove
  samlingar: { bibliotek: "bibliotek", versioner: "bibliotekversioner" },
  lagring: { las(sokvag), skriv({ sokvag, bytes, contentType, contentDisposition }) },
});
await html.las({ plats, postId });                                     // { text, nr, av, tid, namn, rubrik, byte, ... }
await html.versioner({ plats, postId });                               // { nuvarande, versioner: [{ nr, nuvarande, fil, av, tid, saknas }], saknas }
await html.lasVersion({ plats, postId, nr });                          // { text, nr, nuvarande, av, tid, byte }
await html.uppdatera({ plats, postId, text, av, fran?, skarpt });     // { skarpt, ny, nr, tidigareNr, byte, sokvag } eller { ny: false, orsak: "oforandrad" }
await html.aterstall({ plats, postId, nr, av, fran?, skarpt });       // som uppdatera, plus aterstallning: nr
```

- ⛔ **`skarpt` måste sägas** (true eller false) på varje skrivande anrop. Torrt prövar allt och skriver ingenting, varken fil eller dokument, och svarar vad som hade hänt (`ny`, `nr`).
- ⛔ **Idempotent genom innehållet.** En text som är byte för byte den nuvarande skriver ingenting (`ny: false`, `orsak: "oforandrad"`), också när `fran` är äldre: en omsändning eller en agent som skickar samma text ger aldrig en dubblett i historiken. Appens `idempotensnyckel` (svaret sparas under nyckeln och spelas upp) ligger ovanpå det.
- **`fran`** (valfri) är versionen anroparen utgick från. Är dokumentet längre fram och texten inte redan är den blir det en `konflikt`, så att två som uppdaterar ur samma version inte skriver över varandra. Utan `fran` skriver den senaste.
- **Ordningen:** (1) filen på en ny sökväg, unik per försök (`nastaVersionssokvag` med slump); (2) numret tas med `createNew` på `<postId>|<nr>`; (3) posten flyttas med `updateIf` på `andrad`. Faller 2 eller 3 efter 1 ligger ett objekt kvar som inget pekar på: skräp, inte åtkomst. Ramverket raderar aldrig i lagringen.
- **Felkoder** (`HTMLDOKUMENTFELKODER`, på `fel.kod`): `finns-inte` (404), `konflikt` (409), `inte-html`, `ej-klar`, `version-saknas`, `ogiltigt`, `for-stor`, `tomt` (422).
- `av` är en person (`byggSkapare`, med `via` när en personlig API-nyckel skriver åt hen). Den som skriver är en medlem.

**Rena funktioner** (också i `ops-framework/node`, för servern utan React): `arHtmlDokument`, `arHtmlMime`, `HTML_MIME`, `htmlText(bytes)`, `htmlBytes(text)`, `nuvarandeVersion(post)`, `nastaVersionssokvag(post, slump?)`, `byggNyVersion({ post, postId, sokvag, byte, av, nu })` (ger det ersatta versionsdokumentet, dess nyckel och postens nya fält), `byggAterstallning({ post, postId, versioner, nr, av, nu })`, `versionslista({ post, postId, versioner })`, `versionFel`, `versionsnyckel(postId, nr)`, `VERSIONSFALT`, `VERSIONSAVGRANSARE`, `MAX_HTMLVERSION`, `HTMLVERSIONSFALT`, `htmlVersionFel`, `lagringsContentDisposition(mime, namn)`, `HTML_DISPOSITIONSMONSTER`, `HTML_SANDBOX`, `HTML_UTSKRIFTSMEDDELANDE`, `HTML_UTSKRIFTSSKRIPT`, `HTML_LANKMEDDELANDE`, `HTML_LANKSKRIPT`, `externLankAdress(data)`, `byggSrcdoc(html)` (i `lib/htmlruta.js` sedan 0.192.0, med rutans zoomskript).

**Zoomen (0.192.0, cllp/ops-framework#529, CP: "Zoomen måste finnas med i förhandstitt."):** varje ruta (detaljen, versionsraden och `OpsHtmlVy`) har − , procenten och + bredvid Spara som PDF, med **Anpassa till bredd** som förval (dokumentet krymps tills det ryms i rutans bredd, aldrig över 100 procent). Ett tryck på procenten går tillbaka till Anpassa till bredd, och − och + stegar i tiotal mellan 10 och 200 procent. Ctrl- eller Cmd+hjul (och nypning på en styrplatta) zoomar dokumentet bara när det har fokus, och rutan har då en ram; utan fokus zoomar hjulet hela appen som förut. Nypning med två fingrar på telefonen zoomar dokumentet utan att det behöver vara i fokus, med samma steg som hjulet. Ett finger rullar som förut. Sandlådan är oförändrad, och appen tar bara emot rutans meddelanden från just den rutans fönster, i känd form. Ett dokument som skickar dem själv kan bara ändra sin egen zoom inom gränserna. Biblioteket läser in rutan lat (`OpsHtmlDokumentLat`).

Komponenterna: `OpsHtmlDokument({ html, namn, skapadAv, fonster })` (rutan, märkningen och verktygsraden: zoomen, Spara som PDF och, med `fonster`, Öppna i eget fönster) och `OpsHtmlDokumentHamtat({ hamta, sokvag, namn, skapadAv })` (hämtar byten med inloggningen och ritar rutan; `OpsBibliotek` använder den när `hamtaFil` finns). Orden: `ORD_HTMLDOKUMENT`.

### Versionsraden i Biblioteket (0.158.0)

CP har bestämt den smala varianten: en rad **Versioner** i postens panel, bara för ett HTML-dokument (`text/html`). Fäll ut raden och man ser listan (versionsnummer, vem och när, den nuvarande märkt), kan öppna en äldre version i den avspärrade rutan (`OpsHtmlDokument`, samma sandlåda som det nuvarande dokumentet), trycka **Återställ** (som skapar en NY version, ingenting skrivs över) och **Ladda upp ny version** med en HTML-fil. Ingen jämförelse mellan versioner. **Skärmtid (frågan till ärendet):** raden är hopfälld och hämtar ingenting förrän man fäller ut den, och den som aldrig laddar upp en HTML-fil ser den inte alls. Den som annars hade bett agenten eller servern om en äldre version har nu den på ett tryck.

**Fyra frivilliga props på `OpsBibliotek`, i samma stil som `hamtaFil`.** Utan `htmlVersioner` ritas ingen rad och Biblioteket är oförändrat. De andra tre styr vad raden kan: utan dem finns inte knappen som behöver dem.

| Prop | Anropas när | Ska lösa till | Servern (`createHtmlDokumentService`) |
|---|---|---|---|
| `htmlVersioner(post)` | raden fälls ut, och om när dokumentets fil byter | `{ nuvarande, versioner: [{ nr, nuvarande, av, tid, saknas? }] }` eller bara listan | `html.versioner({ plats: post.groupId, postId: post.id })`, som svarar exakt så |
| `hamtaHtmlVersion(post, nr)` | Öppna | texten som en sträng eller `{ text }` | `html.lasVersion({ plats, postId, nr })`, som svarar `{ text, nr, av, tid, ... }` |
| `aterstallHtml(post, nr, fran)` | Återställ | svaret eller inget (`{ ny, nr }`) | `html.aterstall({ plats, postId, nr, av, fran, skarpt: true })` |
| `nyHtmlVersion(post, fil, fran)` | filen är vald | svaret eller inget (`{ ny, nr }`) | `html.uppdatera({ plats, postId, text, av, fran, skarpt: true })` med `text` ur `await fil.text()` |

- ⛔ **Skrivningarna går via appen, aldrig mot Firestore härifrån.** En klientskrivning direkt mot Firestore klarar inte steget från version 2 till 3 för en admin, eftersom reglernas uttrycksgräns tar slut. Därför tar komponenten bara callbacks, och appens anrop (callable eller API) kör `createHtmlDokumentService` på servern.
- **`fran` är versionen personen såg**, ur den senast lästa listan (`nuvarande`), annars postens `version.nr` (1 när fältet saknas). Skicka den vidare som `fran` till tjänsten: den svarar `konflikt` när någon annan hann före.
- **Felen syns.** En konflikt (felet har `kod: "konflikt"`, eller `status` eller `httpStatus` 409) blir en mening med en knapp **Läs om**, och nästa försök utgår från den nyare versionen. ⛔ **Appen måste själv göra felet läsbart:** en Firebase-callable ger bara `functions/aborted` på klienten, så appens wrapper ska sätta `kod` från tjänstens `fel.kod` (`HTMLDOKUMENTFELKODER`) innan den kastar vidare. Övriga koder får en egen mening (`tomt`, `for-stor`, `ogiltigt`, `version-saknas`, `finns-inte`, `inte-html` och `ej-klar`), alla andra fel skrivs ut med sin text. En tom lista säger **Inga versioner hittades.**, ett svar i fel form säger det, och en återställning eller fil som inte blev en ny version (`ny: false`) säger det i stället för att se lyckad ut. Orden är `ORD_HTMLVERSIONER`, på svenska och engelska.
- **Vem som ser vad.** Listan och Öppna ser den som får läsa posten. **Återställ** och **Ladda upp ny version** ritas bara för den som får ändra posten (`farAndra`: skaparen, ägare och admin), men det är servern som avgör: tjänsten prövar inte behörighet, så appens API ska kräva medlemskap och samma regel innan den anropar den, och `av` är personen (`byggSkapare`, med `via` för en personlig nyckel).
- **Aktiviteten.** Appen skriver en aktivitetsrad för en ny version (`ny: true`), som för API:ets övriga skrivningar, men inte för `ny: false`.
- **Hämtas när den behövs (0.159.0).** Koden för raden (`BibliotekHtmlVersioner`, cirka 420 rader) ligger bakom en dynamisk import i `BibliotekHtmlVersionerLat`, så att den inte ligger i en apps JavaScript före första vyn: appens bundler gör en egen bit av den (paketet skriver en fil per källmodul och lämnar importen mellan dem). Appen gör ingenting. Medan biten kommer står en tom ruta med den hopfällda radens ram och höjd (`data-html-versioner-vantar`, dold för skärmläsare), och går hämtningen fel står meningen "Versionsraden gick inte att läsa in. Ladda om sidan." i stället för raden. Mätt i `check-skalyta` avsnitt 59 (g): rutan och raden är lika stora. Mått för vad det sparade finns i CHANGELOG 0.159.0.
- **Ytan.** Mobilvänlig ner till 390 px (raderna staplas, knapparna är 44 px höga), knapparna visar att de väntar (`busyLabel`, vakten `check-vantar`) och typografin och tokens är Bibliotekets. Mätt i en riktig webbläsare i `check-skalyta` (avsnitt 59), se CHANGELOG.

### Ett HTML-dokument i ett eget fönster (0.159.0)

CP 2026-10-30: "de skulle gå att öppna direkt i ett fönster. Inte ladda ner så." Lagringen svarar `attachment` för en HTML-fil (så att koden aldrig körs på lagringens eller appens ursprung), och därför laddades varje direktlänk ned: filnamnet i detaljen var själva nedladdningen. Nu öppnar ett tryck dokumentet i hela fönstret, i samma avspärrade ruta som i detaljen.

**Ramverket ger två saker, appen ger sidan.**

| Del | Vad |
|---|---|
| `OpsHtmlVy` | `<OpsHtmlVy hamta sokvag namn skapadAv onStang stangEtikett />`: dokumentet i hela fönstrets höjd (`h-dvh`). Överst en smal rad med filens namn, vem som laddade upp den, **Spara som PDF** och Stäng (`onStang`, `stangEtikett`; utan `onStang` ingen knapp), och en mening om att innehållet kommer från filen och inte från appen. Under raden fyller rutan resten. Hämtar byten med inloggningen (`hamta`, som `hamtaFil`), och väntan, fel och ett tomt dokument skrivs ut med Stäng kvar. Den ritas på en sida utan skal. |
| `oppnaHtml(post)` på `OpsBibliotek` | Frivillig. Svarar med adressen till appens sida för dokumentet (börjar med `/`, eller `https://`), eller `null` för en post som inte ska öppnas så. Anropas bara för ett HTML-dokument med en fil. Med den är kortet i listan en länk (`target="_blank"`, `rel="noopener noreferrer"`) i stället för en knapp. Sedan 0.192.0 (#529) öppnar ett vanligt tryck förhandstitten (detaljen) och länken gäller mellanklick, Ctrl- eller Cmd+klick och långtryck; **Öppna i eget fönster** står i rutans verktygsrad, och **Ladda ned** är ett eget val bredvid filnamnet. "Visa detaljer" finns inte längre för HTML. Utan propen är Biblioteket oförändrat. |
| `htmlVyAdress(oppnaHtml, post)` | Rena funktionen under propen. Den kastar för en adress som inte är en sida (`blob:`, `data:`, `javascript:`, `//värd`): en sådan i ett nytt fönster hade kört dokumentets kod med appens rättigheter. |

- ⛔ **Säkerheten är oförändrad.** Vyn och detaljen går genom EN ruta (`HtmlRuta`): `sandbox="allow-scripts allow-modals"`, innehållet som `srcdoc` ur texten som hämtats med inloggningen, aldrig en `src`, aldrig en `blob:`- eller `data:`-adress och aldrig lagringens adress. `allow-same-origin` finns inte. Ett prov läser källan och kräver att `<iframe` står på exakt ett ställe i `src`, och att ingen komponent skapar en blob-adress.
- **Sidans adress och behörighet är appens.** Appen väljer rutten (lifehub.app: `/bibliotek/visa/<postId>?plats=<platsen>`), slår upp posten i platsens egen lista och ritar `OpsHtmlVy` före skalet. Den som inte får läsa platsen ska få samma svar som när posten inte finns, och Storage-regeln prövar byten ändå.
- **Rullningslisten.** Vyn sätter `scrollbar-gutter: auto` på `html` medan den visas och återställer det: sidramens reserverade list (`stable`) hade lämnat en tom remsa längs högerkanten (10 px i Chromium med vanliga listor), mätt i `check-skalyta` avsnitt 60.
- **Ladda ned finns kvar** (`<a download>` mot lagringens adress, som förut). Det som ändrats är bara vad filnamnet gör.
- **Ännu inte med:** en HTML-bilaga i chatten (chattens bilagor får inte vara HTML: `KOMMENTARBILAGA_TYPER`), den publika delningssidan och gästens bibliotek (de har ingen inloggning att hämta texten med, och en delad HTML-fil laddas fortfarande ned), och en händelses eller ett ärendes filer (`OpsPlatsfiler`, ger inte `oppnaHtml` vidare).

### En PDF i appens egen vy, och Presentera (0.193.0, cllp/ops-framework#530)

CP 2026-11-06, med en skärmbild av en PDF öppnad direkt från lagringen i Edge: "Det är inte så bra att det står firebase storage mm när man presenterar. Går det att köra PDF i ett eget fönster som döljer den länkraden ungefär som html-filen och sedan att man kan visa pdf:en i presentationsläge, helskärm, så att inte LIFE-HUB syns heller?" Svaren på frågorna i ärendet: sida för sida, och gäster får presentera.

En PDF ritas nu av pdf.js (Mozilla, `pdfjs-dist` 6.4.299, legacy-bygget: det moderna anropar `Promise.try` och andra nya funktioner utan reservväg, och föll i Node 22 och saknas i Safari före 18.2) i appens egen vy, i Bibliotekets detalj och i ett eget fönster. Filen hämtas som byte och ritas på en canvas per sida. Lagringens adress finns aldrig i vyn och aldrig i adressfältet.

⛔ **Appen installerar `pdfjs-dist` själv**, i den del som ritar vyn: `npm install --save-exact pdfjs-dist@6.4.299` (lifehub.app: i `web/`, inte i `functions/`). Ramverket har det som valfritt peer-beroende, så att det inte följer med in i en installation där ingen PDF ritas (Cloud Functions; paketet drar med sig `@napi-rs/canvas`, cirka 37 MB). Saknas det bygger appen ändå, och vyn säger "Visningen för PDF är inte installerad i den här appen."

| Del | Vad |
|---|---|
| Detaljen i `OpsBibliotek` | Ingen ny prop behövs: en post med `application/pdf` ritas i PDF-vyn. Byten hämtas med `hamtaFil(sokvag)` (samma callback som HTML-dokumentet och textfilen, `getBlob` med inloggningen). Utan `hamtaFil` (gästens bibliotek) hämtas de ur den adress Biblioteket redan fått av `hamtaAdress` eller `filUrl`, i datalagret (`lasFilbytes`). |
| Raden | Filnamnet, **Sida x av y**, zoomen (samma kontroller som HTML-rutan, **Anpassa till bredd** som förval, aldrig över 100 procent), **Presentera** och **Ladda ned**. Ladda ned sparar byten vyn redan har och följer gästens spärr (`utanNedladdning`): med spärren finns ingen Ladda ned, och Presentera finns kvar. |
| **Presentera** | Fullscreen API på vyns eget element, en sida i taget, anpassad till skärmen, mot mörkt och utan rad eller skal. Pil höger och ned, mellanslag, PageDown och Enter går framåt; pil vänster och upp, Skift+mellanslag och PageUp bakåt; Home och End till första och sista sidan; ett klick (vänstra tredjedelen bakåt) och ett svep byter sida; Esc avslutar, och en svag knapp i hörnet avslutar utan tangentbord. Sidnumret syns en och en halv sekund vid varje byte. Där elementet inte kan gå till helskärm (Safari på iPhone har inget Fullscreen API för element), eller webbläsaren avslår, fyller presentationen fönstret i stället. |
| `oppnaPdf(post)` på `OpsBibliotek` | Frivillig, som `oppnaHtml`: adressen till appens sida för PDF:en (börjar med `/`, eller `https://`), eller `null`. Anropas bara för en PDF med en fil. Med den står **Öppna i eget fönster** i raden, och kortet i listan är en länk dit för mellanklick och långtryck, medan ett vanligt tryck öppnar detaljen. |
| `OpsPdfVy` | `<OpsPdfVy hamta sokvag namn laddaNed onStang stangEtikett />`: samma visning i hela fönstrets höjd, med Stäng i raden. Appen ritar den på sin sida för `oppnaPdf`, utan skal, och slår upp posten själv (behörigheten är appens, som för `OpsHtmlVy`). |
| `pdfVyAdress(oppnaPdf, post)`, `arPdfDokument(post)` | Rena funktionerna under propen. `pdfVyAdress` kastar för en adress som inte är en sida (`blob:`, `data:`, `javascript:`, `//värd`), med samma regel som `htmlVyAdress`. |
| `sattPdfWorker(adress)` | Frivillig. Se workern nedan. |

- ⛔ **pdf.js laddas lat, aldrig i startfilen.** Vyn (`OpsPdfVisning`) läses in av `OpsPdfVisningLat` när en PDF ska ritas, och pdf.js med en dynamisk import därifrån. `check:delbarhet` mäter att varken vyn, `laddaPdfjs` eller importen av `pdfjs-dist` finns i en startfil som importerar `OpsBibliotek`. Faller importen står en rad med **Försök igen**, och ett nytt försök hämtar på nytt.
- ⛔ **Workern.** pdf.js tolkar filen i en worker. Ramverket räknar fram dess adress med `new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url)`, och Vite gör den till en egen fil i appens bygge (mätt i `check:delbarhet`: `assets/pdf.worker.min-<hash>.mjs`, och bara den lata biten pekar på den). Appen gör ingenting. I Vites utvecklingsläge kan förbuntningen av beroenden flytta ramverkets modul så att adressen inte längre stämmer (hypotes, inte mätt); ser man felraden "Visningen för PDF gick inte att hämta" i `vite dev` men inte i bygget, ge adressen själv en gång före första PDF:en:
  ```js
  import pdfWorker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
  import { sattPdfWorker } from "ops-framework";
  sattPdfWorker(pdfWorker);
  ```
  Samma rad gäller en annan bundler än Vite. Alternativet är `optimizeDeps: { exclude: ["ops-framework"] }`.
- ⛔ **Säkerheten.** `isEvalSupported: false` och `enableXfa: false` till `getDocument` (`PDF_DOKUMENTVAL` i `lib/pdfjs.js`). I pdf.js 6 finns ingen väg att bygga kod ur filen alls (mätt: varken `new Function` eller `eval(` i legacy-byggets `pdf.mjs` eller worker), och flaggan står kvar för en äldre pdf.js. Inget skript ur PDF:en körs, inga formulärfält och inga länkar ritas: bara sidorna på en canvas. Lagringens regler är oförändrade.
- ⛔ **Fel syns, med Försök igen** (raden från #675, `OpsGastFelrad`): en fil som inte går att hämta (med skälet), en import av pdf.js som faller, en PDF med lösenord och en fil som inte är en PDF. En sida som inte går att rita säger det på sin plats.
- **Sidorna ritas när de syns** (`IntersectionObserver`, en skärmhöjd före), så en lång PDF ritar inte alla sidor när den öppnas. Sida x av y är sidan mitt i rutan. Presentationen börjar på den sidan.
- **CORS.** `hamtaFil` med `getBlob` och gästens hämtning ur den signerade adressen är båda anrop från appens ursprung till lagringen, och kräver att appens ursprung står i lagringens CORS (`storage.cors.json`, metoden `GET`). Det är samma krav som HTML-dokumentet redan har.
- **Inte lovat.** Safari på iPhone: presentationen fyller fönstret, men Safaris egen rad kan synas; som hemskärmsapp är fönstret hela skärmen. En PDF med lösenord visas inte (den kan laddas ned). Teckensnitt som inte är inbäddade och inte är standardteckensnitt, och bilder i JPEG 2000, kräver filer ur `pdfjs-dist` (`cMapUrl`, `standardFontDataUrl`, `wasmUrl`) som vyn inte ger än: sådana sidor kan ritas med ett annat teckensnitt eller utan bilden. Den publika delningssidan och en händelses filer visar PDF som förut.

### Vad appen måste bygga för API:et (lifehub.app: `functions/apifiler.js`, `docs/api/openapi.json`, `docs/handbok/api-filer.md`)

Klart först när en integration utan att någon är inloggad kan göra allt nedan. Ramverket ger modellen, reglerna och tjänsten; anropen, behörigheten, OpenAPI och handboken är appens.

1. **Ladda upp** ett HTML-dokument med `filer/ny`, PUT och `filer/klar`. `filer/ny` prövar redan filen med `byggPost` och `FILMIME`, så `text/html` släpps in efter ompinningen. Två saker är appens: den signerade PUT-adressen ska vara låst till typen `text/html; charset=utf-8` (`lagringsContentType`), och `filer/klar` ska sätta `Content-Disposition` på objektet (`lagringsContentDisposition("text/html", namn)`, via `file.setMetadata`), eftersom en signerad adress går förbi Storage-reglerna och alltså förbi attachment-kravet. Utan det är en direktlänk till filen en sida som körs.
2. **Läsa** innehållet som text: ett nytt anrop (till exempel `filer/lasa`) som anropar `html.las({ plats, postId })` och svarar med `text`, `nr` (versionen), `namn`, `av`, `tid`. Samma anrop med `nr` läser en tidigare version (`html.lasVersion`). Behörigheten är den som `filer/hamta` redan prövar.
3. **Uppdatera** så att det blir en ny version: `filer/uppdatera` med `{ postId, text, fran? }` som anropar `html.uppdatera({ ..., av: skaparen(nyckel), skarpt })`. **Provläge:** routerns `torrkorning` blir `skarpt: false` (tjänsten skriver då ingenting). **Idempotensnyckel:** routerns `idempotensnyckel` gäller som för övriga skrivande anrop, och tjänsten är dessutom idempotent genom innehållet. Svaret ska bära `ny`, `nr` och `orsak`, och `konflikt` ska bli 409. Aktivitetsraden skriver appen (en ny version är en skrivning i gruppens aktivitet), men inte för `ny: false`.
4. **Lista versionerna och återställa:** `filer/versioner` (`html.versioner`) och `filer/aterstall` med `{ postId, nr, fran? }` (`html.aterstall`, samma torrkörning och idempotens). Återställningen är en ny version, inte ett skrivande över.
5. **OpenAPI och handbok:** alla fem anrop med schema, felkoderna ovan och ett curl-exempel per steg (ladda upp, läsa, uppdatera, lista, återställa), och att en återställning är en ny version.
6. **Samlingen och reglerna:** samlingen för versionerna (till exempel `bibliotekversioner`) i appens regelgenerering (`versionsregelfragment`, och `versioner` på `bibliotekregelfragment`), en rad i `genererat`-filen om appen har en, och **städningen**: när en post tas bort för gott ska servern ta bort versionsdokumenten (`versionsnyckel(postId, 1..nr-1)` ger nycklarna utan att lista) och objekten i postens mapp (`grupper/<plats>/bibliotek/<postId>/`). `bibliotekstadning` tar i dag bara `fil.sokvag`, alltså inte de äldre versionernas objekt.
7. **Agentens verktyg:** läsa, uppdatera och lista versioner som verktyg i samma tjänst, med `skarpt` från agentens bekräftelsesteg.
8. **Klienten:** `hamtaFil` till `OpsBibliotek` (finns redan för textfiler), och en CSP som tillåter rutans skript om diagram ska fungera (mät, se ovan).

**Deployordning:** ramverket mergas och publiceras, **reglerna deployas** (`bibliotekregelfragment` med `versioner`, `versionsregelfragment` och Storage-regeln), och först därefter mergas appens klient som laddar upp eller visar HTML. En ny klient mot gamla Storage-regler får sin HTML-fil nekad (typen är inte tillåten), och posten tas tillbaka som vid varje avbruten uppladdning. En regel i `main` är inte en regel i produktion.

## Karta (0.223.0, cllp/ops-framework#570)

**I Biblioteket (0.224.0, cllp/lifehub.app#765):** en GeoJSON-fil (`application/geo+json`) visas som karta i detaljen när appen ger `hamtaFil`, upp till 10 MB, med länken kvar under. En app med en CSP som begränsar `connect-src` måste tillåta `tiles.openfreemap.org`, `tiles.mapterhorn.com` och reserven `s3.amazonaws.com`.

En GeoJSON-fil som karta, så att en agent kan lämna platser, sträckor och ytor och appen visar dem i bibliotek, projekt eller chatt. Komponenten hämtar ingenting själv: appen läser filen (samma behörighet som övriga filer) och ger den som `data`.

```jsx
import { OpsKarta } from "ops-framework";
import { exempelkarta } from "ops-framework/exempel/karta";

<OpsKarta data={exempelkarta} />
```

**EN KARTA (cllp/lifehub.app#1842).** Biblioteket, assistenten, rutterna, delade länkar och verktyget Kartor ritar med `OpsKarta`. `data` är GeoJSON eller en beskrivning (`{ titel, platser: [...] }`), och båda blir samma märken, panel och kort. `check-en-karta` fäller en andra karta.

```jsx
<OpsKarta
  data={karta}                 // en beskrivning ur Kartor, eller GeoJSON
  fyll                         // hela ytan med panelerna framme. "kant" när ytan går ända ut till skärmens kant
  varden={varden}              // [{ id, varde?, tyst?, rader: [{ namn, text }], nar? }], färdiga texter per plats
  andra={kanAndra}             // får lägga till, ändra och ta bort platser
  onPlats={(b) => {}}          // { slag: "nyplats", lon, lat, namn, platsslag, osm } | { slag: "andraplats" | "tabortplats", id }
  onFraga={(text, sikt) => {}} // raden "Fråga assistenten" i söket. sikt: { utsnitt: [väst, syd, öst, nord], zoom }
  onDela={() => {}}            // knappen Dela
  onPanel={(dold) => {}}       // panelerna doldes eller togs fram
/>
```

| Del | |
|---|---|
| Beskrivningen | `provaKarta(j)` ger `{ fel, tips, karta }`: `karta` är `null` när `fel` har något. Samma funktion i `ops-framework` och `ops-framework/node`. `OpsKarta` prövar alltid själv före ritningen, och en karta som inte håller ritas inte. `beskrivningTillSamling(karta, sprak)` ger samlingen som ritas. `KARTSLAG`, `KARTLAGER`, `VADERLAGER`, `KARTIKONER`, `KARTTAK` (längder och antal), `kartslagen(egna)` (inbyggda och egna slag) och `httpsLank(v)` (adressen när den är `https` utan användarnamn, annars `null`) hör till formatet. `provaVarden(varden)` ger mätvärdena som en `Map` per plats-id. |
| Status | Valfritt fält `status` på en plats, i en beskrivning och i GeoJSON: `klar`, `oppen` eller `stangd` (`KARTSTATUS`). Nålen visar bock, frågetecken eller kryss. Utan status visar den slagets ikon. |
| Märkena | En ikon i en rund nål och namnet i en papperslapp (`KartaMarken`, `lib/kartmarken.js`). ⛔ En lapp står bara där den är fri från andra lappar, nålar, knappar och panelen. Får den inte plats ritas den inte, och nålen står kvar. Platser på samma ställe blir en nål med antalet. Kartans egna ortnamn viker undan för märkena. |
| Panelen | Sök, brickor per status och slag, platslistan, och den valda platsens kort (text, mätvärden, länk, källa och hämtad). Dator: uppe till vänster. Telefon: ett ark med handtag. ⛔ **Den går att dölja**, med ett tryck eller ett drag, och då syns bara kartan, knapparna och krediten. |
| Knapparna | Zoom, Norr uppåt (när kartan är vriden), Hela kartan, Min position, 3D, Väder, Helskärm, Lager, Inställningar och Dölj panelerna. På telefon med listan uppe: Hela kartan, Väder, Lager och Dölj. |
| Väder | `KartaVader`, `lib/kartvader.js` och `components/kartvaderdukar.js`: vind, regn, snö, dimma, ljuset efter solens höjd och en tidsrad ett dygn framåt. En egen lat bit: ingenting frågas förrän någon slår på vädret, eller kartans `lager` gör det. Platsen är beskrivningens `vaderplats`, annars mitten av bilden. ⛔ **Källan bor på ett ställe, `src/data/kartvader.js`** (SMHI: prognos `snow1g` och mätningar `metobs`). Den frågas bara där den täcker, med platsen avrundad till tre decimaler, utan kakor och utan referens. Utanför Norden säger tidsraden att väder inte finns där än. `check-en-karta` fäller en väderadress i en annan kartfil. |
| Landmärken | Panelen Lager har natur, infrastruktur och samhälle ur kartans rutor (`lib/kartlager.js`), i grupper med eget reglage. Raden säger hur många som syns, Inga här, eller Syns när du zoomar in. Beskrivningens `lager` säger vad som är på, och `grupper` hur panelen delas in. |
| Planen | Beskrivningens `plan`: `[{ nar?, rubrik, text?, plats?, status? }]`, högst 100 rader. `plats` är ett id i `platser`. Panelen får Plan och Platser, och en rad med plats flyttar kartan dit medan planen står kvar. |
| Rundtur | Beskrivningens `rundtur`, annars planens platser i ordning. Går av sig själv, med paus och steg. Escape eller ett drag i kartan avslutar den. |
| 3D | `lib/kart3d.js`: terräng, himmel och hus. Beskrivningens `vy: "3d"` öppnar kartan så, med `start.pitch` och `start.bearing`. ⛔ I 2D går kartan inte att luta, så att den alltid är platt när ingen valt 3D. |
| Säkerhet | All text ritas som text. Länken ur en fil prövas med `httpsLank` och öppnas med `noopener noreferrer`. Rutor och höjddata hämtas utan kakor och utan referens (`utanUppgifter`). |

`exempelkarta` (`examples/karta/dahab.js`) har tre punkter, en linje och en yta runt Dahab, med namn, beskrivning och simplestyle-färger. `data` kan också vara en Feature, en geometri, eller samma sak som JSON-sträng.

| | |
|---|---|
| Tryck | I den lilla rutan en popup, i den öppnade kartan ett kort i panelen, med namn och beskrivning. Första träffen av `namn`, `name`, `title` och av `beskrivning`, `description`. Texten ritas som text, aldrig som HTML. Saknas båda öppnas ingen popup. |
| Färg | `marker-color`, `stroke` och `fill` (simplestyle, `#rgb` eller `#rrggbb`). Annars lagrets färg ur `kartansLager` (0.258.0). Annars, för ett objekt utan typ, instansens accent (`--color-accent`). `fill-opacity`, `stroke-opacity`, `stroke-width` och `marker-size` (`small`, `medium`, `large`) följer med. |
| Lager (0.258.0, cllp/lifehub.app#950) | Ett objekt hör till exakt ett lager: sin `typ` (eller `type`). `kartansLager(samling)` ger lagren i visningsordning som `{ typ, etikett, farg, antal }`: huvudets lager först (också med antal 0), sedan övriga typer i den ordning de först förekommer, och sist objekten utan typ (`typ` tom). Lagren får färg i ordning ur `KARTA_PALETT` (salvia, ockra, terrakotta, djuphav, oliv, lera), så sex lager får sex färger. ⛔ Förr valdes färgen ur typens teckenkoder bland tre färger, och två lager kunde få samma färg. |
| Huvud (0.258.0) | Valfritt, i fältet `karta` på samlingen: `{ titel, beskrivning, lager: [{ typ, etikett, farg }] }`. `lasGeojson` lägger det normaliserade huvudet på `samling.karta`, och `lasHuvud(varde)` läser det ensamt. `farg` är ett palettnamn ur `KARTA_PALETT`, aldrig en hex. Det som inte går att använda står i `karta.fel` (`farg:okand:<namn>`, `lager:utan-typ`, `lager:dubblett:<typ>`, `lager:form`, `huvud:form`), aldrig tyst. Utan huvud får varje typ ett lager med sitt värde som etikett. |
| Id (0.258.0) | `objektId(feature)` är `properties.id`, annars `feature.id`, som text. Saknas båda är svaret `null`: radnumret är aldrig ett id, eftersom det flyttar när filen ändras. Det som ska överleva en ändring i filen, som en stjärna, kräver ett id. |
| Underlag | [OpenFreeMap](https://openfreemap.org/), vektorbrickor ur OpenStreetMap (schemat OpenMapTiles), ingen nyckel. Adressen är `https://tiles.openfreemap.org/planet`. |
| Tema | Land, vatten, vägar, text och objektens palett är tokens (`--color-karta-papper`, `creme`, `vatten`, `linje`, `lera`, `text`, `salvia`, `ockra`, `terrakotta`, och sedan 0.258.0 `djuphav` och `oliv`), med mörka värden. Popupens rubrik är `--font-karta-ort` (serif, samma familj som `--font-display-publik`). Etiketterna är `--font-karta-etikett` (sans). Inget nytt typsnitt laddas. |
| Helskärm (0.234.0) | En knapp uppe till vänster, samma mönster som PDF-vyn (`useHelskarm`): webbläsarens helskärm, annars ett fast lager med säkra ytor, Stäng och Escape. Kartan ritas om till den nya storleken. |
| Min position (0.234.0) | MapLibres `GeolocateControl` under zoomen, med följ-läge och träffsäkerhetens cirkel. Positionen ritas bara i kartan: ingenting sparas och ingenting skickas. Ett nej ger raden "Platsen är avstängd i telefonens inställningar" (`data-karta-plats-fel="nekad"`), och en position som inte kommer ger en egen rad (`"fel"`). I ett inbyggt skal krävs `NSLocationWhenInUseUsageDescription` (iOS) och `ACCESS_FINE_LOCATION` (Android). |
| Öppna i Kartor och Google Maps (0.234.0) | En punkt och en linje (en rutt) har länkarna i popupen, byggda av `kartlankar(feature)` i `lib/karta.js`: en punkt som `lat,lng` med namnet som sökord hos Apple, en rutt som vägbeskrivning, hos Google med start, slut och jämnt fördelade mellanpunkter (högst `KARTLANK_MAX_PUNKTER`, 9), hos Apple med start och slut. Kartor visas bara på en Apple-enhet (`arAppleEnhet`). Länkarna öppnas utanför appen (`target="_blank"`), och en universell länk öppnar appen om den är installerad. En yta får inga länkar. |
| Kartgrund (0.258.0, cllp/lifehub.app#950) | Karta (OpenFreeMap, som förut) eller Terräng: samma stil med skuggad terräng ur Mapterhorns höjddata (`TERRANG_UNDERLAG`, ingen nyckel) och skog och gräs ur kartdatan. ⛔ **Terräng är förval sedan cllp/lifehub.app#1842**, så Mapterhorn får besökarens nätadress för varje karta som ritas, som OpenFreeMap redan får. Källan läggs till av vyn och inte i stilen: med Karta vald från början hämtas ingen höjddata. Faller Mapterhorn byter kartan till AWS Terrain Tiles (`TERRANG_RESERV`), och faller också den står "Terrängen gick inte att hämta" i panelen. Satellit kommer i en egen skiva. |
| Ortnamn (0.258.0) | Nivåer som kartmallen: land från zoom 1, stad 4, tätort 8, ö 9, by 10 och småort 12, och lägst `rank` vinner inom en nivå. Förr låg tätort, by och småort i ett lager från zoom 8, och öar ritades inte. Går att slå av i Inställningar. |
| Paneler (0.258.0) | Bara i den öppnade kartan (helskärm): **Lager** (ett reglage per lager ur `kartansLager`, med färg och antal) och **Inställningar** (kartgrund, ortnamn, min position). Dator: till höger, infällda som flikar vid kanten, och läget minns i webbläsaren (`ops-karta-paneler-v1`). Telefon: en panel i taget som ett ark nerifrån, halvt eller nästan helt, med knapparna längst ner. Arket ritas inuti kartans element, så att det syns i webbläsarens helskärm. Panelen Info kommer i skiva 5. |
| Lat | `OpsKarta` läser in `OpsKartaVy` och `maplibre-gl` först när det finns något att rita. `check:delbarhet` kräver att varken vyn, importen av `maplibre-gl` eller workern ligger i en startfil som importerar `OpsKarta`, och detsamma för landmärkena, vädret, rundturen och 3D. |

- **Kartleverantör.** OpenFreeMaps publika instans. Mätt 2026-11-10 på [openfreemap.org](https://openfreemap.org/): ingen nyckel, ingen registrering, inget tak för antalet visningar eller anrop, kommersiell användning tillåten, ingen SLA. Krediten ritas av MapLibre och får inte stängas av (OpenStreetMap, OpenFreeMap, OpenMapTiles). Nedladdning av ett område för bruk utan nät är tillåten upp till 3 000 brickor eller 50 MB, högst 4 parallella anrop och en egen User-Agent. Komponenten gör inte det. Den visar det som syns.
- **Ortnamn på ytan är Noto Sans.** Glyfservern (`https://tiles.openfreemap.org/fonts/<namn>/0-255.pbf`) svarade 404 på Noto Serif och 200 på Noto Sans Regular, Bold och Italic, mätt 2026-11-10. MapLibre ritar de namnen från glyfer, inte från CSS. Popupens rubrik är serif.
- **Lera på papper är 3,63:1** i ljust läge (mätt). Vägnamn använder lera, som skissen. Text som ska läsas (ortnamn, popup, kredit) använder `--color-karta-text`, 13,33:1 mot papper. `check:kontrast` vaktar det paret, i båda lägen.
- **Tomt och trasigt sägs.** En tom samling säger att kartan inte har något att visa. En fil som inte går att läsa säger det. Saknade tokens säger att färgerna saknas, utan en reservfärg. Går vyn inte att hämta står en rad med Försök igen (`ORD_OPSKARTA`).
- **Sidan går att rulla.** På en telefon flyttar kartan med två fingrar, på en dator med Ctrl eller Cmd och rullhjul. Ett finger rullar sidan. Zoomknapparna är 44 px.
- **I helskärm flyttar ett finger kartan (0.258.0, cllp/lifehub.app#950).** Där finns ingen sida att rulla, så tvåfingersläget slås av när helskärmen öppnas och på igen när den stängs.

## Delning av en händelse eller en biblioteksfil (0.119.0 och 0.125.0)

En fil i biblioteket (0.119.0, lifehub.app#356) eller en händelse (0.125.0, lifehub.app#377) kan delas med en länk som öppnas utan inloggning. Det är EN modell: en delningsrad med `slag` (`post` eller `handelse`), `rattighet` (`las`) och en adress. Ramverket äger delningspostens form, funktionen bakom länken, de två publika vyerna (`OpsDelad` för en fil, `OpsDeladHandelse` för en händelse), Dela-rutan i `OpsBibliotek` och `OpsHandelsePanel` och regelfragmentet. Appen äger callablerna och HTTP-funktionen, routerna (`/d/:token` och `/g/:grupp/event/:handelse` och `/g/:grupp/lib/:fil`), domänen, metataggarna, skalet runt och samlingsnamnen. Designen och valen: `docs/beslut/0009-publik-delning-av-handelse-och-fil.md`.

CP:s beslut 2026-10-19 för en händelse: en publik sida som visar titel, datum och tid, plats, beskrivning och filer, och inget annat; valfri kod per länk; **förvalt ingen gräns**, men alltid möjlig att återkalla; den som får dela och återkalla är den som får ändra händelsen. För en fil: nedladdning väljs med ett reglage, **förval av**; utgångstiden är 1, 7 eller 30 dagar, förval 7, och **"ingen utgång" finns inte för en fil**.

```js
import { createDelningService, delningsUrl, delningsNyckel } from "ops-framework/node";

const delning = createDelningService({
  kalla,                                   // minst read, list, createNew och updateIf (datakontraktets regel 7 och 8)
  lagring: { signeradAdress: ({ sokvag, sekunder, disposition, mime }) => /* bucket.file(sokvag).getSignedUrl({ version: "v4", action: "read", expires: Date.now() + sekunder * 1000, responseDisposition: disposition, responseType: mime }) */,
    finns: async ({ sokvag }) => (await bucket.file(sokvag).exists())[0],   // (0.207.0) valfri: med den bär en delad anteckning sina bilder (`bilder`). Svarar true eller false, annars kastar tjänsten
    gruppPrefix: "grupper", postPrefix: "bibliotek" },                       // (0.207.0) valfria, samma namn som lagringsregelfragment fick
  samlingar: { delningar: "delningar", bibliotek: "bibliotek", handelser: "handelser" },   // appens namn, inga förval. `handelser` krävs för en händelse. `medlemskap` förval "memberships", `gruppdelar` förval "delningsgruppdelar"
  handelseSida: (h) => ({ titel: h.rubrik, beskrivning: h.text, plats: h.plats }),         // krävs med `handelser`: vilka av appens fält som är vad. Ramverket känner dem inte
  farDelaHandelse: ({ uid, groupId, medlemskap, handelse }) => true,                       // valfri, appens snävare regel. Prövas EFTER medlemskapet, och måste svara exakt true
});

// En händelse. Utan kod får sista delen ett slumpat slut. `dagar` utelämnad eller null är ingen gräns.
const h = await delning.skapa({ uid, handelseId, gruppdel: "travel", handelsedel: "resa-med-kusiner", dagar: null, kod: "hemligt1" });
//   { id, adress: "travel/event/resa-med-kusiner", sokvag: "/g/travel/event/resa-med-kusiner", giltigTill: null, harKod: true, rattighet: "las" }
delningsUrl("https://my.life-hub.app", h.sokvag);                                          // appens basadress, ramverket bygger bara sökvägen
// En fil: gruppdel och fildel krävs, dagar är 1, 7 eller 30. Adressen blir /g/<gruppdel>/lib/<fildel>.
await delning.skapa({ uid, postId, groupId, gruppdel: "music", fildel: "bubbelglasen-ver2", dagar: 7, nedladdning: false, kod: null });

await delning.andraNedladdning({ uid, id, nedladdning: true });                           // bara en fillänk
await delning.aterkalla({ uid, id });
await delning.lista({ uid, groupId });                                                    // filänkarna i platsen, till `OpsBibliotek delningar`
await delning.lista({ uid, groupId, handelseId });                                        // en händelses länkar, till `OpsHandelsePanel delningar`
await delning.gruppdelar({ uid, groupId });                                               // { plats, gruppdelar, senaste }: platsens gruppdelar, till `delningGruppdel`
await delning.hamta("travel/event/resa-med-kusiner", { kod });                            // utan inloggning. Ett token (en gammal filänk) eller en adress utan /g/
delningsNyckel(ref);                                                                       // id:t för ett uppslag, för appens räknare. null för skräp
```

⛔ **Adressen är nyckeln.** `/g/<gruppdel>/event/<händelsedel>` och `/g/<gruppdel>/lib/<fildel>`: prefixet `/g/` så att en grupps namn aldrig krockar med appens egna sökvägar, och ett typsegment ur en fast lista (`ADRESSSEGMENT`: `lib`, `event`) så att det syns vilket område adressen hör till och ett framtida mål blir ett nytt ord. Delarna är gemener, siffror och bindestreck, högst 40 tecken (`adressdel`, `foreslaAdress` ger förslaget ur gruppens namn och titeln: å/ä/ö till a/a/o, punkten och allt annat till ett bindestreck). Dokumentets id är SHA-256 (hex) av `<gruppdel>/<typsegment>/<sista del>` (`adressId`), och **`createNew` på id:t är unikheten**: en upptagen adress är ett eget fel (`kod: "adress-upptagen"`, rutan föreslår `-2`). En stängd eller utgången adress blir aldrig ledig igen.

⛔ **En gruppdel tillhör en plats, för alltid.** Varje gruppdel har en rad i `samlingar.gruppdelar` (förval `delningsgruppdelar`): id är gruppdelen, raden är `{ plats, skapad }` och skrivs med `createNew`. Platsen är gruppens id eller `mitt~<uid>` (för en händelse eller ett ärende gruppen). `skapa` med en gruppdel som en annan plats har svarar `kod: "adress-upptagen"` med `del: "gruppdel"`; en egen går bra, en ny skapas. En plats kan ha flera, en gruppdel byter aldrig plats. `delningsregelfragment("delningar", { gruppdelar: true })` lägger blocket som nekar klienten samlingen. `delningGruppdel` på `OpsHandelsePanel`, `OpsBibliotek` och `OpsPlatsfiler` föreslår platsens senaste, och `gruppnamn` (0.127.0) ger förslaget när ingen finns: gruppdelen har ingen reserv, utan namn är den tom.

⛔ **UTAN kod får sista delen ett slumpat slut** (`-` och `SLUMPSLUT_TECKEN` = 8 tecken ur a-z0-9, kryptografiskt slumpade, kan inte tas bort), eftersom en läsbar adress annars kan gissas. **MED kod** är adressen exakt det personen skrev, eftersom koden då är skyddet.

⛔ **Adressen lagras i klartext på raden** (`adress`), så att panelen kan visa varje aktiv länk så att den går att klippa ur och skicka. Den som läser databasen ser alltså adresserna; se beslut 0009 för avvägningen och alternativet. En gammal tokenlänk har bara hashen, och `lista` svarar `sokvag: null` för den.

⛔ **Koden sparas aldrig i klartext.** `scrypt` med eget salt per länk, `timingSafeEqual`. 6 till 64 tecken (`KODLANGD`, `kodFel`). `hamta` svarar `kod-kravs` utan kod och `fel-kod` med fel kod, utan att säga något annat om målet. **Felaktiga koder räknas per länk** (`FELKOD_MAX` per `FELKOD_FONSTER_MS`, på raden): appens uppslagsräknare (per adress och per IP, 60 och 300 i minuten) räknar uppslag och räcker inte för en kod, så tjänsten har en egen. Försöket reserveras innan koden prövas och ges tillbaka när den stämde. Tar försöken slut svarar länken `for-manga` även på rätt kod. **Appen behöver fortfarande sin egen räknare** för gissning av adresser, och bör räkna på `delningsNyckel(ref)`.

⛔ **`hamta` svarar med en lista fält och inget annat.** En fil (`DELNINGSSVARSFALT`): `rubrik`, `typ`, `mime`, `storlek`, `langd`, `peaks`, `nedladdning`, `url` och `visaUrl`, oförändrat. En händelse (`HANDELSESVARSFALT`): `slag`, `titel`, `beskrivning`, `plats`, `datum`, `slutDatum`, `tid`, `slutTid`, `heldag`, `filer` (`HANDELSEFILFALT`: `rubrik`, `typ`, `mime`, `storlek`, `url`) och `ejVisade`. Aldrig gruppen, medlemmarna, svaren, chatten, kommentarerna, vem som skapade händelsen, sökvägar, taggar eller utskrift. Svaret byggs fält för fält, så ett fält som appen lägger på sin händelse följer inte med. En arkiverad, borttagen eller flyttad händelse svarar `handelse-saknas`. Händelsens filer är färdiga filer (aldrig anteckningar) på platsen `handelse~<grupp>~<händelse>`, högst `MAX_HANDELSEFILER`, var och en med en signerad `inline`-adress som gäller i 15 minuter (`SIGNERAD_SEKUNDER`). Varje post läses om med `read`, så att appens egen läsning (sökvägsprovet) gäller även här.

⛔ **Ett okänt token eller en okänd adress svarar som ett utgånget**, byte för byte (`{ ok: false, orsak: "utgangen" }`), också i fel form. `stangd`, `saknas`, `handelse-saknas` och `kod-kravs` kan bara ses av den som har en riktig länk. Orsakerna och texterna: `DELNINGSORSAKER`, `DELNINGSFEL`, `delningsfel`.

⛔ **Vem får.** Fil, `skapa`: en aktiv medlem delar sina egna poster, admin och ägare alla i gruppen, och i `mitt~<uid>` delar bara ägaren; postens egen `groupId` måste vara den angivna. Händelse, `skapa`: en aktiv medlem (inte en agent) i händelsens grupp, som läses ur händelsen och aldrig ur anropet, OCH appens `farDelaHandelse` om den finns. `aterkalla`: den som delade (även efter att ha lämnat gruppen), admin och ägare, och för en händelse den som `farDelaHandelse` släpper in. Utan appens regel stänger ingen annan medlem. `lista`: en medlem ser sina egna länkar, admin och ägare (och den appens regel släpper in) alla.

⛔ **Giltighet.** En händelse: 1, 7 eller 30 dagar (`HANDELSEDAGAR`, samma som `DELNINGSDAGAR`), förvalt 30 (`FORVAL_HANDELSEDAGAR`). Sedan 0.201.0 finns ingen länk utan slutdatum: servern nekar `dagar: null` för en ny länk, och en gammal rad med `giltigTill: null` öppnas som förut. En fil: `DELNINGSDAGAR`, och `null` öppnas aldrig för en fil. En rad med en annan `rattighet` än `las`, eller ett okänt `slag`, öppnas aldrig, så att en framtida skrivlänk inte kan läsas som en läslänk.

⛔ **Gamla länkar lever kvar.** En delning från 0.119.0 till 0.124.0 har ett token (`/d/<token>`, 43 tecken) och öppnas oförändrad av `hamta(token)`; den går ut senast 30 dagar efter att appen går över. **Brytande i 0.125.0:** `skapa` ger inget token längre och kräver en adress (`gruppdel` och `fildel` för en fil).

⛔ **Reglerna nekar klienten allt.** `delningsregelfragment("delningar")` är `allow read, write: if false`, oförändrat. Storage-reglerna ändras inte: den publika sidan får aldrig en öppen sökväg, bara en signerad adress som servern skapar.

**Vyerna.** `OpsDelad` (en fil) och `OpsDeladHandelse` (en händelse) ritar bara vad servern svarar, och kodrutan (`onKod`) när länken har en kod. `OpsDeladHandelse` har ett eget huvud med appens logga (`huvud`) och en språkväljare SV/EN som minns valet (`DELAD_SPRAKNYCKEL`), och visar datum och tid högst upp och stort (`deladTid`, `kortDatum`). `OpsBibliotek` får `onDelaLank({ postId, dagar, nedladdning, kod, gruppdel, fildel })` (löser till `{ id, url }`, hela adressen, `harKod?`), `onAndraNedladdning({ id, nedladdning })`, `onAterkalla({ id })` och `delningar` (länkarna som lever, `{ id, postId, giltigTill, nedladdning, url?, harKod? }`). `OpsHandelsePanel` får `onDela({ dagar, kod, gruppdel, handelsedel })` (löser till `{ id, url, giltigTill, harKod }`), `onAterkalla({ id })` och `delningar`, och visar varje aktiv länk på händelsen med sin fulla adress, Kopiera, Skicka till mejl (0.201.0) och Dra tillbaka. Appen bygger `url` med `delningsUrl(bas, sokvag)`: domänen är instansens (för LifeHub `https://my.life-hub.app`). Orden i dialogerna och på raderna är ordböcker på svenska och engelska som appens egna texter vinner över: `ORD_DELALANK` (giltighet, kod, adress), `ORD_LANKRAD` (Kopiera, Dra tillbaka, rättighet), `ORD_HANDELSEDELNING` (sektionen och rutan).

⛔ **En fil på en händelse (0.121.0).** Platsen `handelse~<grupp>~<händelse>` delar gruppens medlemskap: tjänsten slår upp det via `gruppForPlats`, så samma regler gäller som i gruppen (en medlem delar sina egna filer, admin och ägare alla). ⛔ **Och på ett ärende (0.122.0).** Platsen `arende~<grupp>~<inkorgspostens id>` delar gruppens medlemskap på samma sätt, och `gruppForPlats` känner den.

⛔ **Gjordes inte i ramverket (appens eller ett eget steg):** hastighetsbegränsning per adress och IP (appens, räknar på `delningsNyckel`), `og:`-taggarna och Hosting-omskrivningen, städning av länkar vars mål raderats (`hamta` svarar `saknas` eller `handelse-saknas` så länge), skrivlänken (skiva 2), "delat med mig" i biblioteket och delning till en e-postadress, och biblioteket tar ännu inte emot video-MIME (`OpsDelad` visar video om den får en).

### Bilder i en delad anteckning (0.207.0)

cllp/lifehub.app#696 skiva 2. En bild i en anteckning är `![alt](namn)` i texten, och filen ligger i postens egen mapp (skiva 1, 0.206.0). Servern signerar bilderna som `bilder: { [namn]: url }`: på en delad sida och i en delad lista med svaret (`createDelningService`), och i gästens bibliotek först när gästen öppnar anteckningen (`createGastService`, åtgärden `anteckningsbilder({ sessionsnyckel, postId })`, i `GASTGRUPPATGARDER`). ⛔ Gästens lista bär inga bilder: den hämtas om varje gång fliken öppnas och har upp till 1000 poster, och bilderna signeras på begäran som filerna (regel 13). Båda går genom samma funktion (`anteckningsbildAdresser`):

- Namnen tas ur texten med samma tolkning som visningen (`bilderI`, `sakertBildnamn`), och sökvägen är `<gruppPrefix>/<plats>/<postPrefix>/<postId>/<namn>` med postens egen plats och id (`anteckningsbildSokvag`). Bara en bildtyp signeras (jpg, jpeg, png, webp, gif). ⛔ Ett namn når aldrig en annan posts mapp eller något utanför postens mapp.
- `lagring.finns({ sokvag })` prövar att filen finns, och en fil som saknas utelämnas. ⛔ Utan `finns` skickas inga bilder alls. Admin SDK: `(await bucket.file(sokvag).exists())[0]`; ett svar som inte är `true` eller `false` kastar.
- Adressen gäller `SIGNERAD_SEKUNDER` (15 minuter) och är `inline`. Gästens `laddaNed` gäller nedladdning av filer, inte en bild i en text.
- Tak: 20 bilder per anteckning (`MAX_ANTECKNINGSBILDER`) och, på delningssidan, 100 per svar (`MAX_ANTECKNINGSBILDER_PER_SVAR`), eftersom varje bild kostar två anrop mot lagringen vid varje hämtning av en publik sida. `anteckningsbilder` svarar `saknas` för en post gästen inte ser i listan (`gastSerBibliotekspost`), så gästen når aldrig en annan posts bilder. Bilderna räknas inte mot `GASTFIL_PER_DYGN`, men åtgärden räknas mot `GASTANROP_PER_MINUT`.
- Vyn (`OpsDelad`, `DeladLista`) ritar bilden ur `bilder`; ett namn som saknas, eller en adress som inte är https, ger "Bilden kunde inte visas.", och utan fältet står "Bilden visas inte här än.". En adress som gått ut ber om ett nytt svar med `onNyUrl`, en gång per bild; utan `onNyUrl`, eller om också den nya faller, står "Ladda om sidan för att se bilden.". I gästens vy (`OpsGastGrupp`) står "Hämtar bilden." tills `anteckningsbilder` svarat, och en adress som gått ut ger raden om att ladda om sidan.

## Gäster: en inbjudan och aldrig ett konto (0.131.0, hela gruppen 0.132.0)

En person utan konto kan bjudas in till **en sak** (skiva 1: en omröstning) eller till **hela gruppen** (skiva 2, 0.132.0) med en mejladress och en personlig länk. Gästen trycker Öppna och stannar inloggad i webbläsaren (0.200.0: gästen skriver ingenting, och samma länk fungerar i flera webbläsare; förut skrev gästen sin adress en gång). (0.202.0) `prova({ id, nyckel, ip })` prövar länken utan att lösa in den (samma räknare och svar som `los`, ingen session), och `OpsGastSida.onProva` visar då felet direkt när sidan laddas. `nyLank({ id, nyckel })` skickar en ny länk till inbjudans egen adress också när nyckeln är en som HAR gällt (`tidigareNyckelHashar`, de fem senaste), aldrig för en påhittad. **En gäst är en inbjudan. Hen är aldrig ett konto, aldrig en rad i `memberships` och aldrig en Firebase-inloggning** (lifehub.app#389, CP 2026-10-20, väg B): gästen når bara servern, så ingen av appens regler eller callables släpper in en gäst, och ingen av dem behöver ändras. Ramverket äger modellen (`lib/gast.js`), funktionen bakom länken (`createGastService`), regelfragmentet (`gastregelfragment`) och de två vyerna (`OpsGastLista`, `OpsGastSida`). Appen äger callablerna, HTTP-funktionen `/api/gast`, brevet, sakens kort, samlingsnamnen och routen `/gast`. Designen och skälen: `docs/beslut/0011-gaster-en-inbjudan-och-aldrig-ett-konto.md`.

⛔ **Gästgrupperna i hubben (0.188.0, lifehub.app#658 punkt 0).** En gäst som också är inloggad (samma BEKRÄFTADE adress) ser sina gruppinbjudningar i hubbens grupplista, med märket Gäst. Tjänsten har två anrop för det: `minaGruppgaster({ epost, epostBekraftad })` svarar `{ gruppgaster: [{ id, groupId, namn }] }` (bara levande inbjudningar till hela gruppen: inte återkallad, gruppen finns; länkens giltighet gäller inte, den skyddar mejlnyckeln och här bevisar adressen; en omröstning eller en händelse är ingen grupp) och `oppnaGruppgast({ id, epost, epostBekraftad, ip })` ger samma session som `los`, utan länken, och skriver inget medlemskap. (0.215.0, lifehub.app#760 skiva 4) Också ett projekt: `minaGruppgaster` ger en rad med `projekt: { tagg, namn }` för en levande inbjudan till ett projekt som finns (appens `urval`), och `oppnaGruppgast` öppnar den med samma session som länken. **Anroparen säger `epostBekraftad: true`** (ur inloggningens bevisade adress, aldrig ur anropet): allt annat är en tom lista respektive `nej`. Samma IP-tak som länken (`GASTIP_MAX`), ingen räknare per inbjudan (adressen bevisar, ingen nyckel gissas). I listan är en gästgrupp en rad med `roll: "gast"` i `OpsGruppanel` och `OpsGruppvaxlare` (pillen Gäst / Guest, ingen (i)); ett tryck anropar `onValj` som för varje grupp, och appen anropar `oppnaGruppgast`, sparar sessionen med `sparaGastSession` och går till `/gast`.

```js
import { createGastService, gastLank } from "ops-framework/node";

const gaster = createGastService({
  kalla,                                    // minst read, list, remove, createNew och updateIf (datakontraktets regel 7 och 8)
  samlingar: { inbjudningar: "gastinbjudningar", sessioner: "gastsessioner", platser: "gastplatser", raknare: "gastraknare", handelser: "handelser" },   // appens namn, inga förval. `medlemskap` förval "memberships"
  farBjuda: ({ uid, groupId, medlemskap, handelse }) => !handelse.datum && (handelse.skapadAv === uid || ["agare", "admin"].includes(medlemskap.roll)),   // KRÄVS, inget förval. Prövas EFTER medlemskapet och måste svara exakt true
  skicka: async ({ typ, till, namn, lankar, skickadAv }) => { /* appens mejlväg; lankar[i] = { id, nyckel, groupId, omfang }, bygg adressen med gastLank(bas, { id, nyckel }) */ },
  sak: { falt: ["titel", "forslag"], bygg: async ({ inbjudan, gastId, handelse }) => ({ titel: handelse.rubrik, forslag: /* summorna */ [] }) },   // vad en gäst ser av saken: `falt` är HELA listan
});

await gaster.bjud({ uid, handelseId, epost, namn });                 // { id, gastId, ny, vackt }. Tar en plats, skriver raden, mejlar. Samma adress till samma sak skickar om (och väcker en återkallad)
await gaster.aterkalla({ uid, id });                                  // { id, platsSlappt }. Idempotent
await gaster.skickaOm({ uid, id });                                   // roterar nyckeln (den gamla länken dör) och mejlar
await gaster.lista({ uid, handelseId, harRostat });                   // { gaster, platser: { anvanda, totalt, lediga } } till OpsGastLista
await gaster.platser({ uid, groupId });                               // { anvanda, totalt, lediga }
// Utan inloggning, bakom POST /api/gast. ip är KRÄVD (en text):
await gaster.los({ id, nyckel, ip });                                 // { ok: true, sessionsnyckel } | { ok: false, orsak: "nej" | "aterkallad" | "utgangen" | "for-manga" }. 0.200.0: ingen adress, länken förbrukas inte
await gaster.session({ sessionsnyckel, krav: { funktion: "rosta" } }); // { ok: true, gastId, inbjudan } | { ok: false, orsak }. Appens gastRosta börjar här
await gaster.hamta({ sessionsnyckel });                               // { ok: true, namn, funktion, sak } (GASTSVARSFALT)
await gaster.sattNamn({ sessionsnyckel, namn });
await gaster.nyLank({ epost, ip });                                   // ALLTID { ok: true, svar: GASTNYLANK_SVAR }, tidigast efter GASTNYLANK_GOLV_MS (0.215.0). Brevet: engångslänkar som gäller GASTNYLANK_GILTIG_MS, och fler: N
await gaster.nyLank({ id, nyckel, ip });                              // 0.200.0: samma svar; med rätt nyckel (också en utgången länk) går ett brev till inbjudans EGEN adress
await gaster.stadaSessioner();                                        // schemalagt jobb: { raderade }
```

⛔ **Nyckeln lämnar tjänsten bara genom `skicka`.** 32 slumpbyte i brevet, bara hashen lagras, och inget returvärde bär den. Länken är `https://<bas>/gast#i=<id>&k=<nyckel>` (`gastLank`, `tolkaGastLank`): nyckeln ligger i **fragmentet**, som webbläsaren aldrig skickar till en server, så den hamnar inte i Hostings logg, inte i `Referer` och inte i ett mejlprograms förhandshämtning, som inte förbrukar något (länken är ingen engångskod). (0.200.0) `gastLank(bas, { id, nyckel, sprak })` lägger `&l=sv` eller `&l=en` sist, och `tolkaGastLank` ger `sprak`; ett okänt `l` hoppas över. Utan `sprak` är länken som förut.

⛔ **Taket är dokument.** Ett fast dokument per plats (`<grupp>|1` till `<grupp>|<tak>`, `gastplatsId`). Taket är hubbens inställning sedan 0.299.0 (lifehub.app#1067 skiva 7): `createGastService({ platser })`, ett heltal från 1 till `GAST_PLATSER_MAX` (100), förval `GAST_PLATSER_GRATIS` (5), prövat av `gastplatsnummer`. Sänks taket står gästerna på platserna över det kvar, men räknas inte; att ta en plats är `createNew`. Sju samtidiga inbjudningar till sju adresser vid taket ger exakt fem platser. Samma adress till flera saker tar en plats. Platsen släpps när gästens sista aktiva inbjudan i gruppen dras tillbaka. Ingen räkning med fråga, och därmed inget fönster mellan "räkna" och "skriv".

⛔ **Unikhet är id:t**: SHA-256 av (grupp, adress, omfång) (`gastInbjudningsId`). Gästens identitet `gastId` (`g_` och 40 hextecken) är härledd ur adressen och används som id för gästens röst i appens samling; den kan inte krocka med ett Firebase-uid.

⛔ **Fel nyckel räknas per inbjudan och per IP, och alla nej är byte för byte lika.** `GASTFEL_MAX` per `GASTFEL_FONSTER_MS` på raden, `GASTIP_MAX` per IP, båda RESERVERADE före prövningen och återlämnade när det lyckades. Okänt id och fel nyckel ger `{ ok: false, orsak: "nej" }`; `aterkallad` och `utgangen` ges först när nyckeln stämde. (0.200.0) En adress eller ett nummer i anropet läses inte: QA 2026-11-07 och CP samma dag ville att gästen kommer "direkt in", och second opinion i cllp/ops-framework#540 visade att adressteget fick gästen att skriva adressen i varje webbläsare (mejlappens egen webbvy har egen lagring). Det som skyddar en vidarebefordrad länk är gästlistan och Dra tillbaka. `nyLank` svarar likadant för en känd adress, en okänd, en ogiltig, en som tagit slut på sina `GASTNYLANK_BREV_PER_DYGN` brev per dygn, och för en länk med rätt eller fel nyckel.

⛔ **Mina inbjudningar (0.215.0, lifehub.app#760 skiva 3).** `nyLank({ epost })` är brevet en gäst ber om från sidan. Mätt före ändringen: svaret var detsamma, men en träff väntade på utskicket (81 ms mot 0,1 ms för en miss med ett utskick på 80 ms), och länkarna i brevet gällde 30 dagar och hur många gånger som helst. Nu: (1) **samma tid**, `nyLank` svarar tidigast efter `GASTNYLANK_GOLV_MS` (1 200 ms) på varje väg, också taket per IP (`createGastService({ nyLankGolvMs })` bara för prov); (2) **engångslänkar som gäller ett dygn** (`GASTNYLANK_GILTIG_MS`): inbjudan bär `engangs: true`, `los` förbrukar länken med ett villkor på nyckeln (två samtidiga inlösen ger en session, den andra `utgangen`), `prova` förbrukar inget, och varje annan rotation (Skicka igen, Skicka en ny länk ur en länk) ger en vanlig länk; (3) **taket på fem länkar står kvar** (`GASTNYLANK_MAX_LANKAR`): ett vidarebefordrat brev ska inte öppna fler, och brevet bär `fler` (hur många som inte fick plats) och `engangs: true`, så att appen skriver "och N till" och hur de nås. `hamta` bär `gruppnamn` för en gäst i hela gruppen (aldrig för ett projekt, en omröstning eller en händelse, som inte ser gruppen). `OpsGastSida` har en växlare överst: enhetens inbjudningar som servern just svarat på, under gruppens namn (händelser och omröstningar för sig), ett tryck öppnar den inbjudans egen session, och Mina inbjudningar sist (med en enda inbjudan bara en liten länk). Inget namn sparas på enheten, och Logga ut tar bort allt med `ops-gast:` (sessioner, flikar, besök).

⛔ **Svaret är en öppen lista fält** (`GASTSVARSFALT`), och av saken bara `sak.falt`. Gruppen, medlemmarna, andra gäster och adresser lämnar aldrig tjänsten.

⛔ **Reglerna.** `gastregelfragment("gastinbjudningar")`: en aktiv medlem (en person) i gruppen läser, frågan måste begränsa `groupId`, ingen skriver. Sessionerna, platserna och räknarna har **ingen match**: appens catch-all nekar dem.

**Frågor tjänsten ställer till databasen** (för appens index): `gastinbjudningar` där `epost ==`, där `groupId ==`; `gastsessioner` där `inbjudningId ==` och `senast <` (äldst först). Allt är enfältsfrågor.

### Hela gruppen (0.132.0)

CP 2026-10-20 (lifehub.app#389): ägare och admin bjuder in en gäst till hela gruppen; gästen ser chattens **hela historik**, och dialogen säger det; radering av en gästs uppgifter och en text om integritet är klara före första gruppgästen. Omfånget är `{ slag: "grupp" }` (en omröstning är `{ slag: "sak", funktion: "rosta", handelseId }`, oförändrat): inbjudans id är fortfarande SHA-256 av (grupp, adress, omfångsnyckel), och omfångsnyckeln `"grupp"` ger en andra rad per person. **Taket är oförändrat och delas: en person tar EN plats oavsett hur många omfång hen har**, och platsen släpps när den sista aktiva inbjudan i gruppen dras tillbaka eller raderas. Beslut och skäl: `docs/beslut/0012-gaster-hela-gruppen.md`.

```js
const gaster = createGastService({
  // ...allt ovan, och
  grupp: {
    samlingar: { grupper: "grupper", samtal: "samtal", meddelanden: "meddelanden", bibliotek: "bibliotek", svar: "svar", gruppkalendrar: "gruppkalendrar" },   // appens namn, inga förval
    lagring: { signeradAdress: async ({ sokvag, sekunder, disposition, mime }) => url, finns: async ({ sokvag }) => (await bucket.file(sokvag).exists())[0], gruppPrefix: "grupper", postPrefix: "bibliotek" },   // samma namn som lagringsregelfragment fick. (0.207.0) `finns` valfri: med den ger `anteckningsbilder` bilderna i en öppnad anteckning
    handelseSida: (h) => ({ titel: h.rubrik, beskrivning: h.text, plats: h.plats }),                     // vilka av appens fält som är titel, beskrivning och plats
    omrostning: { falt: ["forslag"], bygg: async ({ handelse, gastId, groupId }) => ({ forslag: [] }), rosta: async ({ handelse, gastId, groupId, forslagId, val }) => ({ ok: true }) },   // valfri: appens modell
    arenden: {                                                                                           // (skiva 3) valfri: ärenden som delegerats till en gäst. Utan den finns ingen ärendeflik
      samling: "arenden",                                                                                 // appens ärendesamling: rader med groupId och mottagare
      falt: ["rubrik", "text", "status", "forfallodag"],                                                 // hela listan över vad en gäst får se (ur GASTARENDEFALT); resten tas bort
      bygg: ({ rad, groupId }) => ({ rubrik: rad.rubrik, text: rad.text, status: rad.status, forfallodag: rad.forfallodag }),   // ALDRIG GitHub-adressen
      kommentarer: async ({ rad, groupId }) => [{ id, text, tid, namn, gastId? }],                       // appens kommentarer; aldrig uid eller adress
      kommentera: async ({ rad, groupId, gastId, namn, text }) => ({ id }),                              // skriver i appens form med gästen som skapare (aldrig ett medlemsuid)
      markeraKlart: async ({ rad, groupId, gastId, namn }) => ({ ok: true }),                            // createCaseModel().buildClose, updateIf på status; { ok: false } när det inte längre är öppet
      radera: async ({ gastId, groupId }) => 0,                                                          // KRÄVS: tar bort gästens kommentarer och gastId/namn ur delegeringarna; svarar hur många ärenden som rörts
    },
  },
  radering: { roster: async ({ gastId, groupId }) => {}, spar: async ({ epost, gastId, grupper, alla }) => {} },   // KRÄVS med grupp. roster: appens röster. spar: där appen själv sparat adressen (mejlkön, loggar)
});

await gaster.bjud({ uid, slag: "grupp", groupId, epost, namn, laddaNed? });   // BARA ägare eller admin (ramverkets regel, inte en callback). Samma svar som för en sak. (0.203.0) laddaNed: true | false, förval false; utelämnat vid Bjud in igen lämnar det sparade orört
await gaster.sattNedladdning({ uid, id, pa });                         // (0.203.0) { id, laddaNed: pa }: en gästs egen nedladdning, BARA aktiv ägare eller admin. ogiltigt-omfang för en sak eller ett pa som inte är sant eller falskt, finns-inte, ej-behorig
await gaster.sattRedigera({ uid, id, pa });                            // (0.254.0) { id, redigera: pa }: får en projektgäst ladda upp och ändra, BARA aktiv ägare eller admin. ogiltigt-omfang för allt som inte är ett projekt eller ett pa som inte är sant eller falskt, finns-inte, ej-behorig
await gaster.lista({ uid, groupId });                                  // { personer: [{ gastId, epost, namn, status, inbjudningar: [{ id, omfang, titel, status, ..., laddaNed? }] }], platser } till OpsGastLista personer. laddaNed (GASTGRUPPLISTFALT) bara på en gruppinbjudan: true, false eller null (från före 0.203.0, följer gruppen)
await gaster.aterkallaAlla({ uid, groupId, gastId });                  // alla personens inbjudningar i gruppen i ett anrop, idempotent. Prövar rätten på varje rad FÖRE något ändras
await gaster.ersattAvMedlem({ epost, groupId });                       // appens växling när en gäst blivit medlem: gästinbjudningarna i just den gruppen dras tillbaka och platsen släpps. Bara appens serverkod, aldrig en klient
await gaster.radera({ uid, groupId, gastId });                         // medlemmens "Radera uppgifter": { inbjudningar, sessioner, roster, meddelanden, arenden, platserSlappta, grupper }
await gaster.levandeGaster({ uid, groupId });                          // (skiva 3) { gaster: [{ gastId, namn }] } för en aktiv medlem: gäster med levande GRUPPinbjudan, en per person. Underlaget appen delegerar mot (byggGastMottagare) och märket "återkallad" läser ur
// Gästens åtgärder, bakom POST /api/gast (en sessionsnyckel i kroppen, ip i los och nyLank):
await gaster.chatt({ sessionsnyckel, fore?, nyast? });                 // { ok, meddelanden, fler } hela historiken, 50 per sida, äldst överst. nyast: en ping, { ingetNytt: true } när inget är nyare. Varje meddelande bär gast (märket Gäst) och egen
await gaster.skrivChatt({ sessionsnyckel, text });                     // { ok, meddelande }: gästen skriver. Högst 1000 tecken (GASTSKRIV_MAX_TECKEN), 10 per inbjudan och minut (GASTSKRIV_PER_MINUT), bara text. Kastar { kod: "ogiltig-text" } för tom, för lång eller en bilaga
await gaster.chatt({ sessionsnyckel, trad });                          // (0.191.0, med grupp.samlingar.tradar) { ok, rot, meddelanden, fler }: tråden ur rotmeddelandet. rot: null när roten inte finns eller är agentens. Meddelandena i chatten bär svar och kort
await gaster.skrivChatt({ sessionsnyckel, trad, text });               // (0.191.0) svar i en tråd, bara text, samma tak och takt. saknas när roten inte finns
await gaster.kommenteraPost({ sessionsnyckel, postId, text });         // (0.191.0, med tradar och bibliotekBas) { ok, rot, meddelande }: roten post-<id> i chatten första gången, sedan svar i dess tråd. saknas för en post gästen inte ser
await gaster.kalender({ sessionsnyckel });                             // { ok, handelser, kalendrar, avkortad, ejVisade }
await gaster.handelse({ sessionsnyckel, handelseId });                 // { ok, handelse, svar: { kommer, kanske, kommerInte, ejSvarat, text, mitt }, omrostning? }. Aldrig namn på de som svarat
await gaster.svara({ sessionsnyckel, handelseId, val });               // "kommer" | "kanske" | "kommerInte", samma villkor som medlemmens regel (tabellen i rules/__tests__/svarfall.mjs)
await gaster.rosta({ sessionsnyckel, handelseId, forslagId, val });    // appens omröstning (grupp.omrostning.rosta), annars nej
await gaster.bibliotek({ sessionsnyckel });                            // { ok, poster, avkortad }: bara gruppens egen plats. fil.sokvag är postens id, aldrig lagringssökvägen
await gaster.fil({ sessionsnyckel, postId, bifoga? });                 // { ok, url, namn, mime }: en signerad adress, 15 min, högst 50 filer per inbjudan och dygn. { ok: false, orsak: "nedladdning-av" } för en nedladdning när gästen inte har laddaNed: true
await gaster.arenden({ sessionsnyckel });                              // (skiva 3) { ok, poster, avkortad }: BARA ärenden där mottagare är gästen (gastDelegerad). { id, rubrik, text, status, forfallodag, kommentarer, fler? }, aldrig GitHub-adress eller repo
await gaster.kommenteraArende({ sessionsnyckel, arendeId, text });     // (skiva 3) { ok, kommentar }: chattens längdtak och takt (SAMMA räknare), bara text. Nej på ett ärende som inte är gästens
await gaster.markeraArendeKlart({ sessionsnyckel, arendeId });         // (skiva 3) { ok }: appens markeraKlart, atomärt på status. Nej på ett ärende som inte är gästens eller inte längre är öppet
await gaster.raderaMig({ sessionsnyckel });                            // gästen raderar allt om sig, i ALLA grupper, också efter en återkallelse. { ok: true }
```

⛔ **Nedladdning per gäst, av som förval (0.203.0, lifehub.app#691, CP-beslut).** En gruppinbjudan bär `laddaNed` (`true` eller `false`, `GASTFALT`), och en ny gäst får `false` om inget annat sägs. Ägare och admin ändrar det med `sattNedladdning`. ⛔ **Sedan 0.204.0 är gästens värde hela regeln:** bara `laddaNed: true` ger nedladdning, och en rad utan fältet räknas som `false`. Gruppens strömbrytare (`grupp.farLaddaNed`, 0.190.0 till 0.203.0) är borttagen, och en konfiguration som fortfarande har den kastar. Skälet till att den kunde tas bort, och ordningen som krävdes, står i CHANGELOG 0.204.0: appen bakfyllde varje gammal gruppinbjudan med den åtkomst den hade innan regeln ändrades. `session`, `lista` och `hamta` bär alltid `true` eller `false`, aldrig `null`, och `fil` svarar `nedladdning-av`. ⛔ **Det är ingen kopieringsspärr:** spela och visa (`inline`) går som förut, och en adress som redan utfärdats gäller i upp till `SIGNERAD_SEKUNDER` (15 minuter) efter att nedladdningen slagits av.

⛔ **Gästen skriver som gäst, aldrig som medlem** (CP 2026-10-20: "Gästen får skriva"). `skrivChatt` läser sessionen och inbjudan på nytt (samma krav som att läsa chatten: en återkallad eller utgången gäst och en omröstningsgäst nekas), prövar texten FÖRE takten (ett avvisat försök kostar inget av de tio i minuten), räknar i `gastraknare` (`gastskriv|<inbjudan>`) och skriver med servern: raden är `{ text, av: <gästens g_-id>, avNamn, tid }` och inget annat (inget uid, ingen bilaga, inget citat, inga omnämnanden). Märket **Gäst** härleds ur `av` (`arGastId`) och ingenting annat, i gästens vy (`gast`) och i medlemmarnas chatt (`Meddelanderader`, `OpsMeddelanden`), så det kan inte saknas på ett meddelande en gäst skrev och inte sitta på en medlems. En klient kan inte skriva raden: reglernas `av == request.auth.uid` och `hasOnly` nekar ett `g_`-id och ett `avNamn`. Gästens meddelanden raderas med gästen (`radera` och `raderaMig`).

⛔ **Gästen får ett svar av öppna listor, fält för fält** (`GASTGRUPPSVARSFALT`, `GASTCHATTFALT`, `GASTHANDELSEFALT`, `GASTHANDELSETYPFALT`, `GASTKALENDERFALT`, `GASTFILFALT`, `GASTBIBLIOTEKFALT`): aldrig ett helt dokument som sprids ut. (0.257.0, cllp/lifehub.app#890) Händelsetyperna i `kalender` (`typer`) kommer ur appens `grupp.handelsetyper` och är bara de som gästens händelser har: id, namn, ikonens namn (`GASTTYPIKONFORM`) och färgens plats i slagpaletten, aldrig typens texter eller ordning. Gästvyn ritar ikonen med appens `ritaTypIkon` och har Lista, Månad och Vecka (`OpsCalendar lage="vecka"`). Chattens avsändare är ett **namn** (`Tidigare medlem` när medlemskapet är borta, `GASTTIDIGAREMEDLEM`) och aldrig en adress eller ett uid; agentens egna meddelanden döljs; bara gruppens eget samtal läses. **Medlemmarnas adresser lämnar aldrig servern.** Mätt av `gast-grupp-tjanst.test.js` med seedade medlemmar, andra gäster, privata samtal, agenten, pengar och en annan grupp: inget av det syns i något svar.

**Översikten** (0.198.0, cllp/ops-framework#536): `oversikt` ger gästens översikt i ett anrop. Klienten skickar tiderna för gästens senaste besök i Chatt och Bibliotek (`sedan`, sparade per inbjudan och enhet med `lasGastBesok` och `skrivGastBesok`) och gästens dag (`idag`); servern räknar nya meddelanden (aldrig gästens egna eller agentens) och nya poster, och ger nästa händelse med gästens eget svar. Fälten står i `GASTOVERSIKTFALT`, och `GASTOVERSIKT_SENASTE` är hur många av de senaste som ges. (0.199.0) Biblioteket ger också `antal` (posterna gästen ser), `filer` (hur många av dem som är filer) och `fler` (biblioteket har fler än `GASTBIBLIOTEK_MAX`, så `antal` är en undre gräns), så att rutan säger hur mycket som finns även när inget är nytt. Bara det gästen redan ser i `chatt`, `kalender` och `bibliotek`, med samma filter.

⛔ **En återkallad eller utgången gäst nekas vid NÄSTA anrop i varje åtgärd**: sessionen och inbjudan läses om varje gång (`session`), och kravet prövas mot omfånget på ett ställe (`gastOmfangGer`): en omröstningsgäst ger aldrig en gruppfunktion och en gruppgäst aldrig `rosta` på en sak. Nekade anrop kostar ingen räknare. Anrop räknas per inbjudan (`GASTANROP_PER_MINUT`, 60, annars `for-manga`), filer per inbjudan och dygn (`GASTFIL_PER_DYGN`, 50, räknas före signeringen och ges tillbaka om signeringen faller). Ett svar eller en röst skrivs med gästens `g_`-id i medlemmens form, och **ingen klient kan skriva det** (medlemsregeln kräver `request.auth.uid == uid`), vilket `rules/__tests__/gaster-grupp.test.mjs` bevisar.

⛔ **En signerad adress är ett bärarbevis i 15 minuter** (`SIGNERAD_SEKUNDER`). Den som dras tillbaka kan öppna en redan utfärdad adress i högst så lång tid, men får ingen ny. Sökvägen måste vara exakt `<gruppPrefix>/<groupId>/<postPrefix>/<postId>/<filnamn>` med postens egen grupp och id, annars signeras den aldrig. Bild, ljud, video och PDF öppnas inline, allt annat hämtas (`attachment`).

⛔ **Radering lämnar inga spår av adressen.** Inbjudningarna, sessionerna, räknarna (per inbjudan och per adress), gästens svar på gruppens händelser, rösterna (`radering.roster`), platsen och appens egna kopior (`radering.spar`). Inbjudningarna tas bort SIST: de är det som visar vad som återstår, så en radering som dör på vägen går att köra om. Kvar blir bara räknare per IP (en hash av en IP och inget av personen). `radera` prövar rätten på ALLA personens rader i gruppen före något raderas. Provat som att adressen, identiteten och sessionsnyckeln inte finns i någon samling efteråt, och att provet kan SE ett spår: före raderingen finns alla.

⛔ **Reglerna är oförändrade.** Gästen når bara servern, så inget nytt regelfragment behövs: `gastregelfragment` läses som förut av gruppens medlemmar (nu också för rader med `omfang.slag == "grupp"`), och inga index eller `firebase.json` ändras.

### Ärenden till en gäst (skiva 3, 0.132.0)

CP 2026-10-20 (lifehub.app#389): ett ärende kan få en gäst som ansvarig, på samma sätt som det i dag kan få en aktiv medlem. Gästen ser **bara** de ärenden som är delegerade till hen, kan kommentera och markera dem klara. Drar man tillbaka inbjudan försvinner ärendena ur gästens vy; ärendet och delegeringen står kvar för medlemmarna.

⛔ **Formen är ärendets egen `mottagare`:** `{ slag: "gast", gastId, namn }` bredvid `{ slag: "person", uid }`. Den har ETT hem (regel 2): `byggArendemottagare` (appens utdelning; `byggGastMottagare` för bara gästen, prövar mot `levandeGaster`), `gastDelegerad(mottagare, gastId)` (serverns urval) och `tolkaGastMottagare(mottagare, levande)` (medlemmarnas rad). `byggMottagare` är fortfarande meddelandets (`MOTTAGARSLAG`: grupp, person, agent) och kastar på slaget `gast`: en gäst kan inte få ett privat meddelande. Ett ärendes slag är `ARENDEMOTTAGARSLAG` (de tre plus `gast`).

⛔ **Urvalet görs av servern, på gästens `gastId`, på varje rad, varje gång.** `arenden` frågar källan efter just gästens ärenden (`where: { groupId, "mottagare.gastId": gastId }`: två likhetsvillkor, inget sammansatt index, och Firestore indexerar kartfältet av sig själv, så en grupp med tusen ärenden kostar en gäst med tre ärenden tre läsningar) och prövar sedan VARJE svarad rad: `groupId` är sessionens grupp OCH `gastDelegerad` stämmer. En källa som tolkar frågan fel ger därför ändå aldrig en gäst en annans ärende. `gastId` följer adressen och inte gruppen, så gruppen prövas på raden: en delegering i en annan grupp ser Källans gäst aldrig. Högst `GASTARENDE_MAX` (100) visas, öppna först och nyast först, och `avkortad` säger när fler fanns (eller fler än `GASTARENDE_SKANNA_MAX` lästes). Per ärende visas de `GASTARENDEKOMMENTARER_MAX` (100) senaste kommentarerna, och ärendet bär `fler` när äldre finns. Kommentarens fält är `GASTARENDEKOMMENTARFALT` (`id`, `text`, `tid`, `av: { namn }`, `gast`, `egen`). `kommenteraArende` och `markeraArendeKlart` läser raden på nytt med samma prövning, och ett ärende som delegerats till någon annan, en person, gruppen, ingen, en annan grupp, som inte finns eller vars id försöker bli en sökväg ger **samma nej** (en gäst som gissar lär sig ingenting av skillnaden). Fälten är en öppen lista (`GASTARENDEFALT`): rubrik, text, status, förfallodag och kommentarer; appens `bygg` får gärna sprida ut mer, allt utöver `falt` tas bort. Kommentarernas avsändare är ett namn, aldrig ett uid.

⛔ **Återkallelsen kräver ingen skrivning.** Alla tre åtgärderna går genom `gruppSession`, som läser inbjudan på nytt: en återkallad gäst nekas vid nästa anrop och ärendena är borta ur vyn. Ingenting rörs på ärendet. Märket "återkallad" **lagras inte**; det härleds ur `levandeGaster` (`tolkaGastMottagare`, `OpsGastMottagare`), så en ny inbjudan till samma adress ger tillbaka både åtkomsten och ärendena utan att något märke ska rensas.

⛔ **Gästen skriver med en takt, inte två:** kommentarer och chatt delar räknaren `gastskriv|<inbjudan>` (10 per minut, 1000 tecken). Ett nej på ett ärende och en text som avvisas kostar ingen skrivning; en kommentar som appen inte kunde skriva ger tillbaka sin.

⛔ **Radering:** `grupp.arenden.radera` KRÄVS och anropas för varje berörd grupp (före inbjudningarna tas bort, så en radering som dör går att köra om). Den tar bort gästens kommentarer och gästens id och namn ur delegeringarna, och `radera` svarar `arenden` (hur många ärenden som rördes). En radering som lämnar `gastId` på ärendena är ingen radering: id:t är härlett ur adressen.

⛔ **Ett punktat fältnamn i `where`** (datakontraktet, `applyQuery`): `{ "mottagare.gastId": id }` går in i en karta, som Firestores egna fältsökvägar. Minneskällan och JSON-källan följer med; en rad utan kartan är ingen träff och inget fel; Postgres kräver ett vanligt kolumnnamn och KASTAR, den ignorerar aldrig villkoret.

**Gjordes inte i ramverket (appens, eller senare):** serverns delegering (`delaUtArende` och dess regler), spegeln till GitHub (en gäst kan inte vara assignee), mejl till gästen vid delegering, att en gäst skapar eller öppnar igen ett ärende (ingen av dem), att en gäst som blir medlem får sina delegeringar flyttade (`ersattAvMedlem` återkallar inbjudan; delegeringen pekar då på ett `gastId` utan levande inbjudan), att en gäst bifogar (uppladdning stryks för gäster), sms (46elks), trådsvar och bilagornas innehåll i gästens chatt, brevets text (appens, med en variant för omfånget `grupp`), omröstningens modell, ärendets form och samlingsnamnen (appens), och att växla en gäst till medlem (appens växling anropar `ersattAvMedlem`).

### Gäst i ett projekt (`{ slag: "projekt", tagg }`, 0.215.0, cllp/lifehub.app#760)

CP 2026-11-10: "Jag skulle vilja kunna samarbeta med externa i projekt, de har inte tillgång till hela gruppen, men bara projekt." Ett tredje omfång bredvid `sak` och `grupp`: en gäst i gruppen (`arGruppslag`, `GASTGRUPPSLAG`) som bara ser ett projekt. Samma inloggning, samma flikar, samma fem platser (`GAST_PLATSER_GRATIS`) och samma förvaltning (ägare och admin bjuder in, den som bjöd får alltid dra tillbaka). Inbjudans id-del är `projekt:<tagg>` (`gastomfangsnyckel`), och taggen har formen `PROJEKTTAGGFORM` (samma som appens projekttagg och ett giltigt plats-id).

```js
const gaster = createGastService({ /* som förut */ grupp: { /* som förut */ projekt: { urval: async ({ groupId, tagg }) => null /* eller */ ?? { namn, status: { sv, en }, texter: [{ rubrik: { sv, en }, text }], handelse: (h) => true, arende: (rad) => true } } } });
await gaster.bjud({ uid, slag: "projekt", groupId, tagg, epost, namn, laddaNed });   // som slag: "grupp", plus tagg. Projektet måste finnas (urval), annars finns-inte. redigera: false på en ny rad
await gaster.hamta({ sessionsnyckel });   // { ok, namn, funktion: "grupp", grupp: { namn: <projektets namn>, funktioner: ["chatt", "kalender", "bibliotek", "arenden"], projekt: { tagg, status, texter }, kommentera: false, beskrivning: "", redigera } }
```

#### Ladda upp och ändra i projektet (`redigera`, 0.254.0, cllp/lifehub.app#928 del 2)

CP sa "kör" på förslaget i lifehub.app#928: en gäst i ett projekt ska kunna lägga in ritningar och foton, rätta en rubrik, ta bort det som blev fel och lägga upp ett ärende, utan att bli medlem. En projektinbjudan bär `redigera` (`GASTFALT`, `true` eller `false`, förval `false`), och ägare och admin slår på det med `sattRedigera` (som `sattNedladdning`). `session`, `hamta` och medlemmens `lista` bär det för en projektrad (`GASTPROJEKTLISTFALT`); en inbjudan till hela gruppen och en sak har aldrig fältet, och `sattRedigera` nekar dem med `ogiltigt-omfang`.

```js
createGastService({ /* som förut */ grupp: { /* som förut, med arenden */ projekt: { urval, redigering: {
  nyFil: async ({ groupId, tagg, plats, gastId, namn, filnamn, typ, storlek, rubrik }) => ({ id, url, huvuden }),   // reservera en post på plats och signera en PUT; kasta { kod } för en fil appen inte tar emot
  filKlar: async ({ groupId, tagg, plats, gastId, namn, id }) => ({ postId }),                                         // gör reservationen till en fil på plats, med gästen som skapare. Pröva att id är just den gästens
  bytNamn: async ({ groupId, tagg, plats, post, rubrik, gastId, namn }) => {},
  taBort: async ({ groupId, tagg, plats, post, gastId, namn }) => {},                                                  // posten och filen i lagringen
  skapaArende: async ({ groupId, tagg, gastId, namn, rubrik, text }) => ({ id }),                                      // med projektets tagg och gästen som skapare
} } } });
await gaster.laddaUpp({ sessionsnyckel, filnamn, typ, storlek, rubrik? });   // { ok, id, url, huvuden }: PUT:a filen till url med exakt huvuden, sedan
await gaster.laddaUppKlar({ sessionsnyckel, id });                        // { ok, postId }
await gaster.bytNamnPost({ sessionsnyckel, postId, rubrik });             // { ok }. saknas för en post utanför projektets plats, en länk eller en lista
await gaster.taBortPost({ sessionsnyckel, postId });                      // { ok }. Samma prövning
await gaster.skapaArende({ sessionsnyckel, rubrik, text? });              // { ok, arende } byggt som en rad i arenden (GASTARENDEFALT)
```

⛔ **Ramverket prövar, appen skriver.** Varje anrop läser sessionen, inbjudan och projektet på nytt (`gruppSession`) och kräver ett projekt, `redigera: true` och att appen gett alla fem funktionerna i `grupp.projekt.redigering` (alla eller ingen, och den kräver `grupp.arenden`; annars kastar konfigurationen). Annars `nej`, också för en gäst vars rad har `true` (`hamta` säger då `redigera: false`). Platsen, taggen, gruppen och gästen kommer ur inbjudan: ett anrop som skickar `plats`, `tagg`, `groupId`, `gastId` eller `namn` kastar `ogiltigt-omfang`. En post ändras bara om den ligger på projektets plats (`gastSerBibliotekspost` med `platsBibliotek(groupId, tagg)`) och är en fil eller en anteckning; allt annat är `saknas`, innan appen anropas. Filen prövas med bibliotekets regel (`filInmatningsfel`, felkoden `ogiltig-fil`) och rubriken med bibliotekets tak (`MAX_BIBLIOTEKRUBRIK`); ett ärende har chattens tak (`GASTSKRIV_MAX_TECKEN`). Svaret från `filKlar` och ärendet från `skapaArende` läses tillbaka och prövas: en post utanför platsen kastar, och ett ärende utanför projektets urval ger `nej`.

⛔ **Två takter.** Namnbyte, borttagning och nytt ärende delar gästens skrivtakt med chatten (`gastskriv`, `GASTSKRIV_PER_MINUT`). Uppladdningar har en egen per dygn (`GASTUPPLADDNING_PER_DYGN`, 20 per inbjudan, `gastuppladdning|<inbjudan>`), eftersom en fil ligger kvar i lagringen och kostar, och den reserveras före appens `nyFil` och ges tillbaka om appen säger nej.

⛔ **Det gästen laddat upp hör till projektet.** `radera` och `raderaMig` tar bort gästens uppgifter och räknare (också `gastuppladdning`), men filerna och ärendena hen lagt in ligger kvar, som en medlems filer gör när hen lämnar gruppen.

**Vyerna.** `OpsGastLista` med `projekt` och `onRedigera({ id, pa })`: reglaget **Får ladda upp och ändra** på varje projektinbjudan (av som förval, en återkallad går inte att ändra, felet står vid gästen); `onRedigera` utan `projekt` kastar. `OpsGastGrupp` med `grupp.redigera: true` (och `grupp.projekt`): **Ladda upp fil** i biblioteket (filen prövas först, sedan `laddaUpp`, en PUT med `fetch(url, { method: "PUT", headers: huvuden, body: fil })` och `laddaUppKlar`; knappen säger "Laddar upp…" under tiden och felet står vid den), **Byt namn** och **Radera** på en fil eller en anteckning (`OpsBibliotek` med `gastAndring`, och inget annat i menyn), och **Nytt ärende** i en dialog bakom knappen bland ärendena, som syns också innan projektet har något ärende. Gästen blir ingen medlem i vyn (`jag: null`).

⛔ **Urvalet görs på servern, varje anrop.** `gruppSession` läser projektet ur appen (`grupp.projekt.urval`) med gruppen och taggen ur inbjudan, aldrig ur anropet, och lägger urvalet på sessionen. Kalendern och översikten visar bara händelser där `handelse(h)` är exakt `true`; biblioteket, filerna och bilderna bara projektets plats (`platsBibliotek(groupId, tagg)`); ärendena alla där `arende(rad)` är exakt `true` (inte bara de delegerade), med `hosDig` på varje rad. Ett urval som kastar eller svarar något annat än `true` är ett nej. Ett projekt som tagits bort eller arkiverats ger `saknas` i varje åtgärd.

⛔ **Projektets egen chatt, aldrig gruppens (skiva 2, CP "kör chatt").** Varje projekt har en chatt, samtalet `<grupp>|projekt|<tagg>` (`samtalsnyckel({ groupId, slag: "projekt", tagg })`). Modellen: `PROJEKTSAMTAL` är slaget, `kravProjekttagg(tagg, vem)` kastar för en tagg med fel form (samma `PROJEKTTAGGFORM` som omfånget), `arDelatSamtal(slag)` är sant för grupp och projekt (notis bara vid omnämnande), och `projekttaggUr(sid, groupId)` ger taggen ur en nyckel i gruppen eller `null`. En projektgäst läser och skriver bara i den (`chatt`, `skrivChatt` och `oversikt` väljer samtalet ur inbjudan, `chattFor`), och en gäst i hela gruppen bara i gruppchatten: inbjudan pekar ut ETT samtal. Projektets chatt har inga trådar (`chatt({ trad })` och `skrivChatt({ trad })` är nej), citat bara av ett meddelande i samma chatt, och kort bara för en post på projektets plats. `kommenteraPost` är nej (kommentaren är en tråd i gruppchatten). Gästens första meddelande skapar samtalet med gruppens agent som skapare, så att medlemmarna hittar det. Raderingen tar gästens meddelanden ur varje projektchatt i gruppen. `OpsGastGrupp` ritar Chatt-fliken utan trådknapp. Medlemmarnas halva står under [Samtal](#samtal), `projekt: true`. **Inga svar och ingen omröstning i skiva 1**: summorna och medlemmens lista räknar bara gäster i hela gruppen (`levandeGaster`), och ett svar som ingen räknar hade varit en tyst nedsläppsväg. `handelse` ger ingen `svar` och ingen `omrostning`, och `svara` och `rosta` är nej. Att markera ett ärende klart kräver att det ligger hos gästen.

⛔ **Vyerna.** `OpsGastGrupp` med `grupp.projekt`: rubriken är projektets namn, Översikt visar projektets kort (läge och texter) i stället för gruppens beskrivning, orden säger projektet (`projekt_`-orden), och Markera klar står bara på ett ärende med `hosDig` sant. `OpsGastLista` med `projekt={{ tagg }}` på projektets sida: orden och bekräftelsen säger vad en projektgäst ser, en inbjudan heter "Projekt: <tagg>", och Bjud in igen gäller bara projektets egna rader.

### Händelse: svara och få en kalenderpost (`delta`, 0.146.0, cllp/ops-framework#445)

CP 2026-10-25: "Hur är det att skapa en händelse med en extern. Måste de vara med i gruppen då? ... Vill inte att det skall kännas inlåst." Måttstocken i epiken: den som är extern ska kunna vara med **från sin egen mejl och sin egen kalender**, utan konto och utan vår app. En gäst för en sak (`{ slag: "sak", funktion: "delta", handelseId }`) får en länk i ett mejl, ser händelsens rubrik, tid och plats, svarar **Jag kommer**, **Kan inte** eller **Kanske**, och har kalenderposten (`.ics`) i mejlet. Inget annat: ingen grupp, ingen beskrivning, inga andra gäster, och ingen annan händelse. Det här är ramverkets del; appens del (raden "Bjud in med e-post" i deltagarlistan, brevet och när det skickas) står i PR-texten. Beslut och skäl: `docs/beslut/0014-gaster-delta.md`.

```js
import { createGastService, byggIcs, nastaSekvens, ICS_MIME } from "ops-framework/node";

const gaster = createGastService({
  /* ... som ovan ... */
  farBjuda: ({ uid, groupId, medlemskap, handelse, funktion }) => /* funktion är "rosta" eller "delta": omröstningens regel ("bara medan datumet inte är valt") är fel för delta */,
  delta: { handelseSida: (h) => ({ titel: h.rubrik, plats: h.plats }) },   // slår på delta; KRÄVER radering. Tiden är ramverkets (HANDELSEKONTRAKT), titeln och platsen appens
});

await gaster.bjud({ uid, handelseId, funktion: "delta", epost, namn });    // som förut, men omfånget är sak:delta:<händelse>. Händelsen MÅSTE ha ett datum
// skicka() får typ "inbjudan" | "igen" | "ny-lank" | "andrad-tid". För en delta-länk bär lankar[i] också { sekvens, handelse }:
const ics = byggIcs({ handelse: lank.handelse, sekvens: lank.sekvens, domän: "my.life-hub.app", tidszon: "Europe/Stockholm", stampel: Date.now() });   // bifoga som ICS_MIME
// Utan inloggning, bakom POST /api/gast (åtgärden heter deltaSvara, GASTDELTAATGARDER):
await gaster.hamta({ sessionsnyckel });                                    // { ok, namn, funktion: "delta", delta: { handelse: { titel, plats, datum, slutDatum, tid, slutTid, heldag }, mitt } }
await gaster.deltaSvara({ sessionsnyckel, val: "kommer" });                // { ok: true, mitt } | { ok: false, orsak }. val ur GASTDELTASVAR: kommer, kommerInte, kanske
// Från appens serverkod när en händelses tid eller plats ändrats (ingen uid, aldrig en klient):
await gaster.tidAndrad({ handelseId });                                    // { skickade, aktiva, saknas }. Brev (typ "andrad-tid") bara till dem vars senaste brev sade något annat
await gaster.lista({ uid, handelseId, funktion: "delta" });                // { gaster, platser }. Varje rad bär deltasvar (kommer, kommerInte, kanske eller null; GASTDELTALISTFALT, en omröstningsinbjudan har exakt sina gamla fält, och en gruppinbjudan har sedan 0.203.0 bara laddaNed utöver dem, GASTGRUPPLISTFALT)
```

⛔ **Ett omfång ger EN funktion.** `gastOmfangGer` (som `session` prövar) ger en `delta`-gäst `delta` och inget annat: varje gruppåtgärd är ett nej, appens `rosta`-väg är ett nej, och en `rosta`- eller gruppsession är ett nej för `deltaSvara`. `hamta` bygger aldrig appens `sak.bygg` åt en `delta`-gäst (det är omröstningens kort, med förslag och röster). Svaret byggs fält för fält ur `GASTDELTAHANDELSEFALT`; anropet bär bara sessionsnyckeln och svaret, så en gäst kan inte rikta ett svar mot en annan inbjudan.

⛔ **Svaret är ett fält på inbjudan** (`deltasvar`, `GASTDELTARADFALT`), skrivet med villkoret `aterkallad: null`: en återkallelse och ett svar kan inte korsa varandra. Ingen ny samling och inga nya regler (regel 13): `gastregelfragment` nekar redan varje klientskrivning, och raderingen av gästen tar svaret med sig. Svaret ligger inte bland medlemmarnas svarsrader.

⛔ **Samma tre svar för medlem och gäst** (lifehub.app#713). `GASTDELTASVAR` är `SVARSVAL` (`kommer`, `kanske`, `kommerInte`). Fram till dess hade bara delta-gästen `kanske`, och det räknades inte i `sammanstallSvar`. Nu räknas det. En delta-gästs svar ligger kvar på inbjudan, och den som listar gästerna ser ordet vid gästens rad (`OpsGastLista`, märket `data-gast-svar`).

⛔ **SEQUENCE stiger när tid eller plats ändrats, och bara då.** `andringsnyckel(h)` är en hash av dag, slutdag, klockslag, sluttid, heldag och plats (inte rubriken); `nastaSekvens(forra, nyckel)` ger nästa SEQUENCE (0 första gången). Inbjudan sparar `{ sekvens, andringsnyckel }` (`GASTDELTARADFALT`) och jämför vid varje utskick (Bjud in igen, Skicka igen, en ny länk, `tidAndrad`), så kalenderprogrammet ersätter posten i stället för att lägga en till bredvid. `tidAndrad` sparar först när brevet gått iväg: ett brev som inte gick är ett fel med kod (`brev-misslyckades`, med `skickade` och `misslyckade`) och ändringen glöms inte.

⛔ **En ändrad tid eller plats nollställer gästens svar** (CP 2026-09-24 i SS, bekräftat för delta): `deltasvar` sätts till `null` i samma skrivning som höjer SEQUENCE, vid varje utskick som höjer den (`tidAndrad`, Skicka igen, Bjud in igen, en ny länk). "Jag kommer" till 18:00 är inget svar på 19:00. Gästen ser "Du har inte svarat än" med knapparna på sidan, och listan säger `deltasvar: null`. En ändrad rubrik rör varken SEQUENCE eller svaret. Brevet (typ `andrad-tid`) är appens: det ska säga att tiden ändrats och be om ett nytt svar.

⛔ **`byggIcs` är en ren funktion** (`ops-framework/node`): den skickar ingenting, läser ingen databas och ingen klocka (`stampel` är en indata). UID är `<händelse>@<domän>`; tiderna skrivs som UTC efter appens `tidszon` (ett IANA-namn; en tid utan zon hamnar på samma klockslag hos mottagaren, vilken zon hen än sitter i); en heldag skrivs som datum där slutdagen är dagen EFTER sista dagen. Rubrik och plats escape-tecknas och långa rader viks vid 75 oktetter. `PRODID` är `ICS_PRODID` om appen inte ger egen (`prodid`). Posten bär rubrik, tid och plats och ingen beskrivning, på samma sätt som sidan. Den kastar för det som inte går att skriva (en händelse utan datum, en zon som inte finns, ett slut före början) i stället för att tysta det.

⛔ **Sidan.** `OpsGastSida` får `onSvara({ sessionsnyckel, val })` (appens anrop med åtgärden `deltaSvara`) och ritar själv rubrik, dag, klockslag och plats (samma rubrik som den delade händelsesidan, `DeladRubrik`), frågan "Kommer du?", tre knappar som väntar synligt (`busyLabel`) och en rad som säger vad som svarats (eller att gästen inte svarat än). Nekas svaret av ett skäl som gäller inbjudan (`aterkallad`, `saknas`, `nej`) hämtas sidan om och byts mot beskedet. Utan `onSvara` visas inbjudan inte (`gruppEjStodd`). Adressfrågan före inloggningen är nu neutral ("Du är inbjuden"): sidan vet inte vad inbjudan gäller förrän gästen loggat in.

⛔ **En gruppgästs svarssammanställning räknar bara gruppens gäster** (samma mängd som `levandeGaster`). Före 0.146.0 räknades också en gäst för en sak som "har inte svarat" på varje händelse, vilket hon aldrig kunde ändra.

**Gjordes inte i ramverket (appens, eller senare):** raden "Bjud in med e-post" i deltagarlistan, brevets text och bilagan, att anropa `tidAndrad` när en händelse ändras, att visa gästens svar i `OpsSvar`, `METHOD:REQUEST` med ORGANIZER och ATTENDEE (så att mejlklienten visar Ja och Nej och svaret kommer som mejl), ett brev när en händelse tas bort eller en inbjudan dras tillbaka (`STATUS:CANCELLED`), och att dölja gästernas adresser för vanliga medlemmar (läsregeln släpper fortfarande in alla aktiva medlemmar, CP 2026-10-20).

## Återkommande jobb (0.256.0, cllp/lifehub.app#888)

Ett jobb är ett dokument per grupp och typ i appens samling: `groupId, typ, lage (av | prov | skarp), schema, nastaKorning, version, agare, senast, las`. `nastaKorning`, `las.till` och `senast.tid` är millisekunder (tal), så att `fore` jämför likadant i varje adapter. `version` är ett heltal, `0` när appen skapar jobbet, och skrivs bara av låset. Ett jobb med läget `av` har `nastaKorning: null`. Ramverket äger mekaniken (schemat, låset, vyn), appen äger jobbtyperna, samlingen, reglerna, schemaläggaren och serverfunktionerna `sparaJobb` och `korJobbNu`. Designen står i cllp/lifehub.app#888.

| | |
|---|---|
| `JOBBSTEG`, `JOBBLAGEN`, `JOBBUTFALL`, `JOBBKODFORM` | stegen (`timme`, `dag`, `vecka`, `manad`), lägena, utfallen och felkodens form (`/^[a-z0-9-]{1,40}$/`) |
| `validateJobbschema(schema, tillatnaSteg?)` | prövar `{ steg, minut }` (timme, 0 till 59), `{ steg, tid: "HH:MM" }` (dag), plus `veckodag` 1 till 7 (vecka) eller `dag` 1 till 28 (manad). Svarar med schemat i ren form, kastar med ett svenskt fel. Ett fält som inte hör till steget kastar. `tillatnaSteg` är typens steg: banksynken får inte `timme` |
| `nastaKorning(schema, efter, tidszon?)` | första tidpunkten strikt efter `efter`, i tidszonens klocka (förval `Europe/Stockholm`). 06:15 är 06:15 också efter sommartidsskiftet; `timme` går med en timmes mellanrum också natten klockan ställs tillbaka. En tid som inte finns (02:30 när klockan ställs fram) blir 03:30 |
| `jobbKorningsId(jobbId, planerad)` | `jobbId@ISO-tid`. Ett omförsök av samma planerade körning får samma id, så att typen kan känna igen en körning den redan gjort |
| `jobbTidpunkt(v)` | `Date`, `Timestamp`, ISO-sträng eller ms till `Date`, annars `null`. Samma läsning i vyn och på servern |
| `tilldelaJobb({ kalla, samling, jobbId, nu, tidsgransMs?, direkt? })` | nodsidan. Läser jobbet, prövar att det är förfallet, inte `av` och att låset är fritt eller har löpt ut, och tar låset med `updateIf(samling, id, { version: v }, { las, version: v + 1 })`. Svarar `{ korningId, version, jobb }`, eller `null` (även när ett annat varv hann först: bara ett av två samtidiga anspråk ser `v`). `direkt` (Kör nu) prövar inte om jobbet är förfallet |
| `slutforJobb({ kalla, samling, jobbId, version, utfall, nu, tidszon? })` | nodsidan. Skriver `senast`, `nastaKorning`, släpper låset och sätter `version + 1`, med villkoret att låsets version står kvar. Ett sent avslut efter att låset tagits igen skriver ingenting. Svarar med det som skrevs eller `null` |
| `vitlistaUtfall(utfall, nu)` | det som får stå i `senast`: `tid`, `utfall`, icke-negativa heltal i `paborjat` och `bekraftat`, och en `kod` på formen ovan. Allt annat tas bort, så att text ur banken, belopp och nycklar aldrig kan lagras |
| `korForfallnaJobb({ kalla, samling, nu, typer, max?, tidszon?, onFel? })` | nodsidan, schemaläggarens varv. Frågan är `fore: { falt: "nastaKorning", varde: nu + 1 }` sorterad på `nastaKorning`, och läget filtreras i JS. `typer` är `{ [typ]: { kor: async (jobb, { lage, korningId }) => utfall, tidsgransMs? } }`. En typ som kastar ger `fel` och stoppar inte de andra; en okänd typ ger `hoppad` med koden `okand-typ`. Svarar `{ paborjade, bekraftade, fel, hoppade }` (regel 4: påbörjat och bekräftat). Firestore behöver bara sitt automatiska index på `nastaKorning` |
| `korJobbNu({ kalla, samling, jobbId, nu, typer, tidszon?, onFel? })` | nodsidan, Kör nu. Svarar `{ senast, bekraftad }` eller `null` när jobbet var låst, avslaget eller borta |
| `JOBB_TIDSGRANS_MS` | låsets förval när typen inte säger något: tio minuter |
| `OpsJobb` | en grupps jobb: `jobb`, `typer` (`{ [typ]: { namn, steg } }`), `onSpara({ id, typ, lage, schema })`, `onKorNu(id)`, `kanAndra`, `utanRubrik`, `sprak`, `lagen`, `tillagg`. Läge, schema, nästa körning, senaste utfallet på en rad och Kör nu. Utan `kanAndra` text. Orden i `ORD_JOBB`; `jobbschemaForSteg(steg, schema)` ger schemat när steget byts |
| `lagen` (0.283.0, cllp/lifehub.app#1049) | `readonly Jobblage[]`, lägena raden visar. Förval `JOBBLAGEN` (Av, Prov, Skarpt, som förut). `["av", "skarp"]` ritar en växel "På" (`OpsSwitch`) som skriver `skarp` eller `av`, texten säger "På." eller "Av." ("On." / "Off."), och Kör nu syns bara när jobbet är på. Ett jobb vars läge inte står i listan, till exempel `prov`, visas som Av, och ett schemabyte sparar det läge som visas. Listan ska ha två eller tre olika lägen med `av`, annars kastar vyn |
| `tillagg` (0.283.0, cllp/lifehub.app#1049) | `(jobb: Jobbrad) => ReactNode`, appens del av raden, ritad under senaste utfallet (också utan `kanAndra`). Där lägger appen det som hör till typen: Testa och vad testet gav, en rad om att testläget är borttaget, länken till verktyget. `null` ger inget omslag |

---

## Minnet (0.86.0, lifehub.app#66)

Gruppens slutsatser. En person lyfter en rad ur ett meddelande i en tråd. Agenten skriver aldrig. Samlingsnamnet skickar appen in.

| | |
|---|---|
| `MINNESKALLOR` | `samtal`, `trad`, `meddelande` |
| `MINNESFALT` | fälten regeln låser med `hasOnly`: `groupId`, `text`, `kalla`, `lyftAv`, `lyft`, `andrad` |
| `MINNESKALLAFALT` | `slag`, `samtal`, `trad`, `meddelande`. `trad` är tom utom när slaget är `trad` |
| `MAX_MINNESTEXT`, `MAX_MINNESID` | taken, samma tal i regeln |
| `farAndraMinne(rad, jag)` | regelns `update` och `delete` i klienten: den som lyfte, eller ägare. Admin räcker inte |
| `minnesradFel`, `byggMinnesrad` | hela dokumentet. `byggMinnesrad` kastar med samma text som `minnesradFel`. Typen agent på `lyftAv` är ett fel |
| `createMinneskalla` | `source`, `collection`, `groupId`, `skapare`. `las` svarar `{ rader, kalla, fel, trasiga }` och kastar inte. `lyft` sätter vem och när. `andra` byter bara texten. `taBort` vägrar en rad i en annan grupp |
| `OpsMinne` | listan. `rader`, `fel`, `trasiga`, `laddar`, `uid`, `arAgare`, `onAndra`, `onTaBort`, `hubHref`. `arAgare` är `true` eller `false`, aldrig utelämnad. Tom lista utan fel säger att minnet är tomt |
| `minnesregelfragment` | samlingsnamnet. Limmas in efter `regelfragment()`. Medlem läser. Person lyfter som sig själv. Den som lyfte eller ägaren ändrar och tar bort. Ingen klient skriver i agentens namn |
| `onLyftTillMinnet` | prop på `OpsMeddelanden` och `OpsTrad`. Utan den finns ingen knapp "Lyft till minnet". Anropas med `{ samtal, trad, meddelande, text, av }` |
| `onGorTillArende` | (0.271.0, cllp/lifehub.app#1000 punkt 4) prop på `OpsMeddelanden`, `OpsSamtal` och `OpsTrad`. Utan den finns ingen rad "Gör till ärende" i meddelandets meny. Anropas med `{ samtal, trad, meddelande, text, av }`; appen skapar ärendet och länkar tillbaka |
| `minneHref` | prop på samma komponenter. Utan den finns ingen länk "Minnet" |

---

## Beskrivna appar (byggsätt A, 0.99.0, lifehub.app#213)

En app är en BESKRIVNING (data), och motorn ritar och sparar den. Beslutet står i `docs/beslut/0005-moduler-som-beskrivning.md`:
en beskrivning kan bara be motorn om listor och fält ur en sluten uppsättning, och därför behöver den ingen granskning och kan inte
nå mer än gruppens medlemmar redan når. CP 2026-10-13: "Nu skall vi skapa funktionen för att bygga appar från agenten under natten."
Samlingsnamnen skickar appen in, som alltid. Modellen (`validateBeskrivning`, `validateRad` och taken) finns också i
`ops-framework/node`, så appens Cloud Functions validerar med samma funktion som klienten.

**Formatet, version 1:**

```json
{
  "format": 1,
  "id": "utlaning",
  "namn": "Utlåning",
  "ikon": "book",
  "beskrivning": "Vad som är utlånat, till vem, och när det ska tillbaka.",
  "listor": [
    {
      "id": "saker",
      "namn": "Saker",
      "falt": [
        { "id": "namn", "namn": "Sak", "typ": "text", "krav": true },
        { "id": "lanad-av", "namn": "Lånad av", "typ": "person" },
        { "id": "tillbaka", "namn": "Tillbaka", "typ": "datum" },
        { "id": "skick", "namn": "Skick", "typ": "val", "val": ["Bra", "Sliten", "Trasig"] }
      ],
      "rubrikfalt": "namn",
      "visning": "lista"
    }
  ]
}
```

Id är små bokstäver, siffror och bindestreck (`lanad-av`, inte `lanad_av`), börjar med en bokstav, 2 till 40 tecken. `ikon` är ett namn
ur `GRUPPIKONKATALOG`. 1 till 5 listor och 1 till 20 fält per lista. Fälttyperna är `text`, `langtext`, `tal`, `datum`, `val`, `janej`,
`lank` och `person`. `val` krävs på typen `val` (2 till 30 alternativ) och hör inte hemma på någon annan. Fält-id:t `id` är upptaget (det är
radens egen nyckel), använd till exempel `id-nummer`. `rubrikfalt` är id på ett fält av typen `text`. `visning` är `lista` (förval) eller `tabell`. Ett okänt fält är ett fel överallt.

| | |
|---|---|
| `validateBeskrivning(b)` | `{ ok: true, beskrivning }` (normaliserad: texter trimmade, `krav` och `visning` alltid satta, idempotent) eller `{ ok: false, fel }`. ⛔ `fel` är ALLA fel, inte det första, och varje börjar med sökvägen: `listor[0].falt[2].typ: okänd typ "siffra". Giltiga: text, langtext, tal, datum, val, janej, lank, person.` De är skrivna för en agent som rättar sig efter dem. Högst 25 skrivs ut, resten räknas |
| `validateRad(beskrivning, listaId, varden)` | `{ ok: true, varden }` (normaliserade) eller `{ ok: false, fel, faltfel }`. `fel` bär sökvägen (`varden.namn: krävs.`), `faltfel` är samma text per fält-id utan sökväg, för ett formulär. text högst 200 tecken, `langtext` 4000, `tal` ett ändligt tal, `datum` ett riktigt datum `ÅÅÅÅ-MM-DD`, `val` ett av alternativen, `janej` sant eller falskt, `lank` http eller https (`ADRESSFORM`, högst 2000), `person` ett uid. Krävda fält ska ha ett värde, okända fält är fel, och ett tomt värde utelämnas |
| `byggBeskrivningsdokument({ groupId, beskrivning, skapadAv, skapad })` | dokumentet som skrivs och dess id, `{ id, data }`. Klienten och en server med Admin SDK bygger det här, så formen finns på ett ställe. Kastar med alla fel när beskrivningen inte håller |
| `beskrivningsId(groupId, appId)` | dokumentets id för en beskrivning: samma schema som `modulinstallningsId` (längd, grupp, app, skilda av `~`). Appens id står bara i `beskrivning.id`, aldrig som ett eget fält |
| `BESKRIVNINGSFORMAT`, `FALTTYPER`, `VISNINGAR`, `BESKRIVNINGSIDFORM` | formatets version, de åtta typerna, de två visningarna och formen på ett id. Regeln skriver samma id-uttryck via `regelRegex` |
| `MAX_BESKRIVNINGSNAMN`, `MAX_APPBESKRIVNING`, `MIN_LISTOR`, `MAX_LISTOR`, `MIN_FALT`, `MAX_FALT`, `MIN_VAL`, `MAX_VAL`, `MAX_VALTEXT`, `MAX_TEXTVARDE`, `MAX_LANGTEXTVARDE`, `MAX_LANKVARDE` | taken, samma tal i valideringen och i regelfragmenten |
| `BESKRIVNINGSFALT`, `LISTFALT`, `FALTFALT`, `BESKRIVENAPPDATAFALT`, `BESKRIVNINGSDOKUMENTFALT` | fälten beskrivningen, en lista och ett fält får bära, och fälten en rad och ett beskrivningsdokument har i databasen (regelns `hasOnly`) |
| `createBeskrivenAppKalla({ source, collection, groupId, beskrivning, skapare })` | raderna i en app. `beskrivning` krävs och prövas när källan skapas (en som inte håller kastar med alla fel). `appId` härleds ur den; anges den måste den vara samma. `las` svarar `{ rader, kalla, fel, trasiga }`, nyast ändrad först, och kastar inte: en tom lista med `kalla: "databas"` är en tom app, `kalla: "fel"` är en läsning som inte gick. En rad utan sin form (fel grupp eller app, en lista som inte finns) står i `trasiga` och släcker inte de andra. En rad vars värden inte längre passar beskrivningen är INTE trasig. `skapa({ lista, varden })` och `spara(id, varden)` kör `validateRad` före skrivningen, sätter grupp, app, skapare och klockslag själva, och `spara` ersätter värdena. `taBort(id)`. De vägrar en rad i en annan grupp eller app. Frågan är `where: { groupId, appId }` och sorteringen görs i klienten, så inget sammansatt index behövs |
| `createBeskrivningskalla({ source, collection, groupId, skapare })` | beskrivningarna. `lista()` svarar `{ beskrivningar, kalla, fel, trasiga }`, `las(appId)` ger `{ post, kalla, fel }` (`post: null` är en app som inte finns), `spara(beskrivning)` skapar eller ändrar (skaparen och `skapad` står stilla) och kastar med alla fel när beskrivningen inte håller, `taBort(appId)`. Raderna i appen tas inte bort med beskrivningen. En beskrivning som inte håller läses inte: den står i `trasiga` |
| `OpsBeskrivenApp` | `{ beskrivning, kalla, jag, medlemmar, sprak?, hubHref?, hubEtikett?, onNavigate?, ram?, activeHref?, modul? }`. Flikar per lista (ingen flikrad när det finns en lista), sök, Ny, raderna som lista eller tabell, och ett formulär ur fältens typ (`OpsInput`, `OpsTextarea`, `OpsDatePicker`, `OpsSelect`, `OpsSwitch`). Spara, Avbryt och Ta bort (med fråga). Ett fel visas, tyst aldrig. `jag` krävs (`{ uid, roll }` eller `null`) och `farAndra` avgör vem som får ändra, som i Biblioteket. `medlemmar` är gruppens medlemskap: fält av typen person väljer ur de aktiva personerna (inte agenten). Ingenting ur beskrivningen blir HTML, och en länk visas som text. En beskrivning som inte håller ritas som en banner med felen och kastar inte. Ordlistan är `ORD_OPSBESKRIVENAPP` (sv och en) |
| `beskrivenappdataregelfragment` | samlingsnamnet för ALL appdata. Limmas in efter `regelfragment()`. Medlem läser. En person (inte en agent) skapar som sig själv, med serverns klocka. Skaparen eller admin ändrar och raderar. Gruppen, appen, listan, skaparen och `skapad` står stilla. ⛔ Regeln låser FORMEN (fälten, `appId` och `lista` på id-form, `varden` en map med högst `MAX_FALT` fält) och läser aldrig beskrivningen: ett värde av fel typ kan skrivas förbi klienten, bara i skribentens egen grupp. `validateRad` prövar innehållet. Inget uttryck per värde, så den går inte över Firestores tak på 1000 uttryck ⛔ **(0.135.0) `skapadAv.via`**: som i biblioteket. En klient skriver det aldrig, men får ändra en rad med ett oförändrat märke |
| `beskrivningsregelfragment` | samlingsnamnet för beskrivningarna. Limmas in efter `regelfragment()`. Medlem läser. Ägare och admin skapar, ändrar och raderar, bara som person. Id:t är bundet till kroppen (grupp och `beskrivning.id`). Regeln låser beskrivningens yttre form och inte fälttyperna. Servern (Admin SDK) går förbi reglerna och validerar själv ⛔ **(0.135.0) `skapadAv.via`**: som i raderna |

⛔ **Reglerna ska vara deployade INNAN klienten börjar läsa samlingarna.** En regel i `main` är inte en regel i produktion (bolag-ops, 2026-09-27).

---

## Utgivning: taggar, inte SHA:er

Varje version `X.Y.Z` ger taggen `vX.Y.Z` och en **GitHub-release med en packad tarboll**
(`.github/workflows/publish.yml`). Den startar av sig själv när en ny version i `package.json` mergas
till main (cllp/lifehub.app#1756), och går också att starta med en tagg eller knappen. En konsument
installerar den direkt:

```bash
npm install https://github.com/cllp/ops-framework/releases/download/v0.67.0/ops-framework-0.67.0.tgz
```

⛔ **Tarbollen heter `ops-framework-X.Y.Z.tgz` från och med 0.67.0.** Före den
hette paketet `@staiger/ops-framework` och tarbollen
`staiger-ops-framework-X.Y.Z.tgz`, och de gamla releaserna bär fortfarande det
namnet. Filnamnet härleds ur `name` i `package.json` av `npm pack` och skrivs
inte någon annanstans. `check-paket` kräver att det börjar på `ops-framework-`.

⛔ **Varför inte ett registry.** Kravet i cllp/ops-framework#93 är att
`bolag-ops/functions` ska kunna installera paketet utan inloggning, eftersom
Firebase byggcontainer inte har någon. Mätt 2026-09-25:

| Väg | Utan auth | Varför den inte duger |
|---|---|---|
| GitHub Packages | **HTTP 401** mot det publika `@github/catalyst` | läsning kräver token även för publika paket |
| Artifact Registry | kräver Google-konto | byggcontainern har inget |
| `github:cllp/ops-framework#v0.17.0` | går, repot är publikt | `dist/` är git-ignorerad, så installationen kör `prepare`, alltså esbuild och tsc, inne i containern |
| npmjs.com | går | kräver en ny hemlighet (`NPM_TOKEN`) och lägger bolagets gränssnitt publikt |
| **Release-tillgång** | **HTTP 200** | färdigbyggd, publik, oföränderlig per tagg, och publiceras med `GITHUB_TOKEN` utan en enda ny hemlighet |

⛔ **Taggen sätts av en människa efter merge**, och jobbet vägrar ge ut något om
`package.json` säger en annan version än taggen. Hela grinden plus `check:paket`
körs före releasen skapas: en tagg är oföränderlig i praktiken, och en
tillbakadragen version är värre än en som aldrig fanns.

Anteckningarna hämtas ur `CHANGELOG.md`. Saknas avsnittet för versionen är
`check-paket` redan röd, långt innan taggen sätts.

---

## Så kommer ett projekt igång

```bash
node create-ops-app/bin/create-ops-app.mjs min-app --framework file:../ops-framework
cd min-app
npm install
npm run dev
```

Öppna `/primitiver`. Där ligger hela utseendet i en enda vy, och växlaren uppe
till höger visar båda temalägena.

Det ger dig en app som kör mot minnet. **Ska den ha riktig inloggning och riktig
data: följ [`SETUP.md`](SETUP.md)**, som tar dig hela vägen genom Google-projekt,
roller och säkerhetsregler, och som säger rakt ut vilka steg som går att scripta
och vilka fyra som bara går att klicka.

⛔ Pinna ramverket till en commit-SHA eller en tagg i appens `package.json`,
aldrig till `main`. Pekar du på `main` ändras appens utseende den dag någon annan
pushar, och du får reda på det av en användare.

### De fyra filer som är dina

| | |
|---|---|
| `src/index.css` | appens profil. Bara **värden**, aldrig struktur |
| `src/app/views/` | vyerna |
| `src/lib/` | appens egna hjälpare |
| `src/app/App.jsx` | routes och skal |

### Sätt appens färg

```css
/* src/index.css */
@theme static {
  --color-accent: #2f5d8a;
}
:root {
  --dark-accent: #7fb0d9;
}
```

⛔ Skriv **aldrig** ett eget `:root[data-theme="dark"]`-block i appen. Ramverkets
block pekar redan på `--dark-*`, och ett eget block blir det andra originalet som
glider isär. Vakten stoppar det.

### Före varje push

```bash
npm run gate
```

Den lokala grinden är **golvet**, inte ett komplement till CI.

---

## Så används ramverket

### Tailwind för layout, primitiver för komponenter

Layout är per skärm och ska vara fri: `flex`, `grid`, `gap-4`, `md:grid-cols-2`.
En layoutkomponent per sidform blir bara ett sämre CSS med fler namn.

Komponenter bär identitet och är stängda. Det är dem användaren känner igen som
produkten, så varje avvikelse där kostar något.

```jsx
<div className="grid gap-4 md:grid-cols-3">   {/* layout: Tailwind */}
  <OpsStat label="Omsättning" value={formatCurrency(1284000)} />
  <OpsStat label="Marginal" value="18 %" tone="success" />
</div>
```

### Ingen primitiv tar emot className

Inte som prop, inte som spread, inte "bara den här gången". Behöver du något som
inte finns: **utöka primitiven**, lappa inte på anropsstället.

Det är den enda regeln som håller ihop resten. Så fort en komponent tar emot
godtyckliga klasser lägger varje anropsställe på tre utilities, och efter tre
månader beskriver ramverket inte längre vad som faktiskt renderas.

### Värden kommer ur tokens

`text-ink-secondary`, aldrig en hex. Tailwinds egen palett **finns inte**:
`--color-*: initial` i temat gör att `bg-red-500` slutar existera vid bygget.

Godtyckliga värden som `bg-[#abc123]` överlever ändå bygget. Det är mätt, inte
antaget, och därför stoppas de i källkoden av `check-closed-api` i stället.

### Aldrig interpolerade klassnamn

`bg-identity-${n}` genererar ingen CSS. Tailwind läser källkoden som text. Skriv
ut varianterna i en uppslagstabell.

---

## Vad som INTE finns, med flit

| Saknas | Varför |
|---|---|
| Firestore-regler för **appens** samlingar | ramverket kan inte veta vem som får se vad i en domän det inte känner. Det är ett produktbeslut, och det är där det riktiga skyddet ligger. ⛔ Reglerna för ramverkets EGNA samlingar (konfig, medlemmar, ändringslogg, aktivitet) är en annan sak och hör hit, sedan CP:s beslut 2026-09-25 i cllp/bolag-ops#359. Se epiken cllp/ops-framework#92 |
| Beroenden på `firebase` och `pg` | adaptrarna finns, men SDK:n skickas in av appen. Ett ramverk som drar in en databasdrivrutin tvingar på den varje plattform |
| Skelettladdning | `OpsEmpty busy` täcker det grova fallet. Skelett är polish |
| Diagram | datavisualisering är ett eget hantverk och hör inte hemma i en komponentlåda |
| i18n för ramverkets egna strängar | de få som finns är svenska och går att skicka in som props. ⛔ **Datum och tal är undantagna och alltid har varit det**: de kommer ur `Intl` och styrs av `locale`, eftersom en egen ordlista per språk är tolv ord någon ska stava rätt medan webbläsaren redan kan dem (cllp/ops-framework#95). ⛔ Riktig tvåspråkighet, alltså ett namn som är `{ sv, en }` i stället för en sträng, är beslutad och ligger i Fas 2 av cllp/ops-framework#92. Den här raden krymper då till det som återstår |

Listan är lika viktig som innehållsförteckningen. **Ett ramverk som låtsas täcka
allt får folk att böja det i stället för att utöka det.**

---

## Att lägga till i ramverket

Ser du dig själv skriva markup i en app som borde vara en primitiv: det är inte
en genväg, det är en lucka som ska lagas här.

1. **Ny variant före ny komponent.** Behövs en femte knappvariant är frågan först
   om en av de fyra var fel.
2. **Ny token läggs i `tokens/tokens.css`**, med både ljust värde och `--dark-*`.
   Namnge efter roll, aldrig efter färg.
3. **Ny primitiv** får ett stängt API, kastar med läsbar text vid okänt värde,
   och en rad i `check-css-build`:s lista över klasser som måste genereras.
4. **Test på beteende, inte på klassnamn.** Ett test som påstår att knappen har
   `bg-accent` går sönder vid varje omstyling och säger inget om funktionen.
5. **En rad i katalogvyn** (`/primitiver`), annars hittar ingen den.
6. **Ny vaktregel får en mutation** i `test-guards.mjs`. Utan den är den oprövad.

```bash
npm run check       # build, alla vakter, mutationsprov och tester
npm run check:all   # samma, plus en app som skapas och installeras på riktigt
```

---

## Struktur

| | |
|---|---|
| `CLAUDE.md` | gränsen mellan ramverkets data och appens. Arbetsreglerna står i https://github.com/cllp/wayofworking sedan 2026-11-26 |
| `skills/<name>/SKILL.md` | laddas vid behov, inte allt på en gång |
| `tokens/tokens.css` | tokenkontraktet, som är Tailwind-temat |
| `src/components/` | primitiverna |
| `src/lib/` | tema, identitet, formatering |
| `src/nodee/` | **nodsidan**, importeras som `ops-framework/node`. Hit hör det som behöver en token, en filsökväg eller ett autentiserat nätanrop. ⛔ Ligger utanför webbundeln med flit: en token i bundlen är en token i varje besökares JS-fil. `check-node-side` gör det till rött bygge om webbsidan importerar härifrån |
| `scripts/` | vakterna |
| `create-ops-app/` | mallen som kopieras en gång |
| `adoption/` | **det enda stället som får veta vilka som använder ramverket.** Här beskrivs hur en namngiven plattform tar ramverket i bruk och vad som återstår i dess upprensning (`mobil-nav.md`, `ss-paritet.md`) |

### Varför skills och inte ett dokument

Ett dokument på 2000 rader läses inte. En skill på 150 laddas när den behövs.
Formen är hämtad ur SessionStudio, där den är den enda som visat sig hålla.

---

## Alla fyra typer delas (0.133.0)

CP 2026-10-18 (lifehub.app#356): "Vi skall ju ha en publik länk till varje artefakt med option på att den som ser kan ladda ner." Och 2026-10-20: "EN lista måste kunna delas ... det ser ut som en lista, men alla sakerna i listan delas. Som att jag vill dela en playlist för ett gig." Förut gick bara en färdig fil att dela. Nu går en **fil, en anteckning, en länk och en lista**, och menyn i `OpsBibliotek` är densamma för alla fyra.

**En meny.** Raderna står i samma ordning för alla typer: Redigera (i detaljen), Byt namn, Dela länk, Visa detaljer (där den finns), Lägg i lista, Kopiera länk, Flytta eller kopiera, Radera. Behörigheterna är oförändrade (`farAndra`, aktiv medlem). Två rader gäller inte en lista och **syns som avstängda med ett skäl** i stället för att saknas: "Lägg i lista" ("En lista kan inte ligga i en lista.") och "Flytta eller kopiera" ("En lista pekar på poster i den här gruppen och flyttas inte."). Texterna är `LISTA_I_LISTA_TEXT` och `LISTA_FLYTT_TEXT`. ⛔ **Båda språken står i `ORD_LISTRAD`** (cllp/ops-framework#639), ordboken med `sv` och `en` för raderna som inte går att visa (`saknas`, `lista`) och de två avstängda menyraderna (`listaILista`, `listaFlytt`). Medlemmens listvy, den delade listan och menyn läser den på sitt språk; `LISTRADTEXT`, `LISTA_I_LISTA_TEXT` och `LISTA_FLYTT_TEXT` står kvar med samma svenska strängar som förut, hämtade ur den. `OpsAtgardsblad` har fått avstängda rader för det: `avstangd: true` och `forklaring`. Raden är `aria-disabled` (inte `disabled`: den går att nå med piltangenterna), förklaringen läses med den (`aria-describedby`), ett tryck gör ingenting och lämnar menyn öppen. En avstängd rad utan förklaring, och en förklaring på en rad som går att välja, kastar. `arDelbar(post)` säger vad som går att dela: en färdig fil, en anteckning med text, en länk med en http- eller https-adress, en lista. Den delas av menyn och servern.

**Servern** (`createDelningService`, oförändrad form på delningsraden: den pekar på posten, och typen läses ur posten). `skapa({ uid, postId, groupId, gruppdel, fildel, dagar, nedladdning?, kod? })` gäller alla fyra; `nedladdning: true` för en anteckning eller en länk nekas, och `andraNedladdning` på en sådan nekas. `hamta` svarar med en vitlistad lista fält per typ, och `typ` skiljer dem åt:

| Typ | `typ` | Fält |
|---|---|---|
| fil | `ljud`, `bild`, `video`, `pdf`, `dokument` | `DELNINGSSVARSFALT`, oförändrat |
| anteckning | `anteckning` | `ANTECKNINGSSVARSFALT`: `typ`, `rubrik`, `text` och (0.207.0) `bilder`, se [Bilder i en delad anteckning](#bilder-i-en-delad-anteckning-02070) |
| länk | `lank` | `LANKSVARSFALT`: `typ`, `rubrik`, `url` (bara http och https) |
| lista | `lista` | `LISTSVARSFALT`: `typ`, `rubrik`, `nedladdning`, `poster`, `ejVisade` |

⛔ **Hela listan delas med länken, och listan är en levande spegel.** Det är CP:s beslut och står i doc-kommentaren i `src/node/delning.js` med hans ord: den som får dela listan (`farAndra`, prövas på listan) delar också posterna i den. Servern läser listan vid VARJE hämtning och ritar den som medlemmen ser den nu, med samma funktion som medlemmens egen vy (`losLista`). CP 2026-10-20: "Ändras listan kan den ju bara ändras för alla som den delas med. Om en låt tas bort kan den bara tas bort precis som för den som skapade den." Ingenting av listan lagras i delningsraden. En post som tagits ur listan syns inte i nästa svar; en post som raderats blir en rad `{ typ: "saknas" }` ("Finns inte längre", `LISTRADTEXT`), som i medlemmens vy; en fil som inte blev klar likaså; en lista i listan blir `{ typ: "lista-i-lista" }` (`LISTRADSKAL`). Raderna bär inga andra fält. Varje post har samma vitlistade fält som om den delats ensam, plus `id`, en ogenomskinlig nyckel (hash av delningen och postens id, `LISTRADSNYCKEL`) som är densamma vid varje hämtning och inte avslöjar postens id. Varje fil får en egen signerad adress som gäller 15 minuter, och nedladdningsvalet gäller varje fil. Posterna läses bara på listans egen plats. **Taket är `MAX_DELADE_LISTPOSTER` (100)**: posterna efter taket kommer inte med och `ejVisade` säger hur många.

**`saknas` har fått en annan text (brytande för den som matchar på den):** "Finns inte längre" i stället för "Filen finns inte längre". Raden bär ingen typ (den bor i posten), och när posten är raderad finns inget kvar som säger vilken av de fyra det var.

**Vyn.** `OpsDelad` ritar efter `delning.typ`: en anteckning (rubriken och texten i bibliotekets typografi, `OpsMarkdown`), en länk (rubriken, adressen som text och en tydlig knapp som öppnar den i en ny flik, bara för http och https) och en lista som en **spellista**: posterna i ordning, varje rad med sin typ, EN `OpsLjudspelare` för alla låtar vars adress byts, och när en låt tar slut startar nästa ljud. Bild, PDF, video och anteckning fälls ut i sin rad. "Ladda ner" finns per fil bara när delningen tillåter det. Mottagaren kan inte ändra något. `OpsLjudspelare` har fått `onSlut`, `onSpelstatus`, `autoSpela` (startar vid en ny adress, aldrig vid första ritningen) och `startnummer`. När adressen går ut och appen hämtar om (`onNyUrl`) får vyn den NYA listan: finns den spelande låten kvar byter den bara adress; har den tagits ur listan hoppar spelaren till nästa som finns kvar i den gamla ordningen. Dialogen Dela länk i `OpsBibliotek` säger vad som delas och visar reglaget för nedladdning bara för en fil och en lista.

**Rättat på vägen.** En delad ljudfil bad om en ny adress (`onNyUrl`) direkt när sidan öppnades, innan något gått fel (spelaren anropar `onFel` med en tom text, och vyn läste det som ett fel). Mätt före, rättat och med ett prov.

## Utskriften går i bakgrunden och kan köras om (0.133.0)

CP 2026-10-20 (lifehub.app#349): "Kan man göra så att man kan ta bort transkribering på en ljudupptagning och köra om den?" och att utskriften ska gå i bakgrunden, fortsätta även om man går därifrån, att det ska stå tydligt att den gör det och att man ska få veta när den är klar.

**Läget ligger på posten.** Mätt före: `skrivUtInspelning` var en synkron callable (300 s) och "Skriver ut…" ett lokalt tillstånd, så den som gick från sidan såg ingenting när hen kom tillbaka. Fältet `utskriftJobb` på ljudposten är nu sanningen: `{ status: "pagar" | "fel", startad, av: { uid, namn }, fel? }`. Servern sätter det när den tar emot jobbet, tar bort det när utskriften är klar (då finns `utskrift`) och sätter `status: "fel"` om det misslyckas. `utskriftLage(post, nu)` tolkar det till `ingen`, `pagar`, `fel` eller `klar`. ⛔ **En `pagar` som är äldre än 15 minuter (`UTSKRIFT_TAK_MS`) är ett fel** med texten "Utskriften blev inte klar. Försök igen." (`UTSKRIFT_TIMEOUT_TEXT`): servern kan dö utan att hinna skriva `fel`, och en rad som för alltid säger "pågår" är en rad ingen kommer ur. Ett jobb som inte går att tolka är också ett fel som syns. En tom `utskrift` är en klar utskrift (en tyst inspelning).

**`UTSKRIFT_FALT`** (`utskrift`, `utskriftJobb`) är listan fält som servern tar bort när en utskrift tas bort eller körs om, och `utanUtskrift(post)` är samma sak som en ren funktion. Båda finns i `ops-framework/node`, så att appens server inte har en egen lista (regel 2).

**`OpsBibliotek`** ritar läget ur posten. På kortet: "Skriver ut…" medan läget är `pagar`. I detaljen: "Skriver ut i bakgrunden. Du kan gå härifrån, utskriften blir klar ändå.", hur länge det pågått, "Brukar ta cirka N min (uppskattning)." och att man får en notis. Vid fel: texten och "Försök igen". Knapparna är avstängda medan det pågår. **Ingen procentstapel**: modellen ger inget löpande förlopp, och en påhittad procent ser ut som en mätning. ⛔ **Uppskattningen är en bedömning** (`uppskattadUtskriftstid`, `UTSKRIFT_UPPSKATTNING`: 30 s plus en fjärdedel av ljudets längd): ingen körning är mätt, och konstanterna ska bytas mot medianen av riktiga körningar. Är ljudets längd okänd står det att tiden inte går att uppskatta, i stället för en siffra. Tiden som gått skrivs av `utskriftPagatText`.

Två nya valfria props, båda med `{ id, groupId }`: **`onSkrivUtIgen`** ("Skriv ut igen", frågar "Den nuvarande utskriften ersätts.") och **`onTaBortUtskrift`** ("Ta bort utskriften", frågar först; efteråt syns "Skriv ut texten" igen). De ritas bara vid en utskrift som finns, för den som får ändra posten (`farAndra`), och bara när propen ges. Fel visas på samma sätt som för "Skriv ut". Propparna får lösa direkt när servern tagit emot jobbet; vyn väntar sedan, högst `UTSKRIFT_VANTETID_MS`, på att posten ändras. `onSkrivUt` är oförändrad: får posten aldrig `utskriftJobb` (en app som inte uppgraderats) gäller det lokala "Skriver ut…" tills löftet löser, som förut.

**Bibliotekets modell och regler.** `utskriftJobb` är ett fält på ljudposten (`BIBLIOTEKFALT`) och fäller inte posten för sin form (`utskriftLage` tolkar det). **Reglerna nekar klienten att skriva det**: det får inte finnas vid skapandet, och står stilla vid en klients ändring (en ändring av annat på en post med jobb går igenom). Servern (Admin SDK) går förbi reglerna.

## Status

| Klart | Kvar |
|---|---|
| tokenkontraktet som Tailwind-tema, 205 tokens | auth, Firestore-regler och regeltester |
| 35 primitiver med stängt API, 111 beteendetester | observability: logger, larm till issue |
| åtta vakter plus mutationsharnesset, 29 regler bevisade röda | desktop-menyer för undersidor, om vi vill ha dem |
| `create-ops-app`, bevisad genom en riktig installation, mätt i Chromium vid 390 och 768 px | riktig telefon: mätningen ser layout, inte hur det känns i handen |
| adoptionsplan för den första plattformen, mätt mot dess repo | själva adoptionen, som väntar på profilbeslutet |
| skills: `css-and-components`, `web-app`, `testing`, `ci-and-guards` | skills: `firebase-data`, `auth-google-idp`, `observability`, `architecture-decisions` |


### Kort påminnelse efter TALK

`talk.onPaminnelse(underlag)` öppnar appens koppling till `OpsTalkPaminnelse`.
Valet visas bara när mottagaren finns, i TALK:s befintliga läge efter talet.
Dialogen tar `text`, `onStang`, `kanSpara` och `onSpara({ rubrik, datum, tid })`.
`onSpara` ger ett löfte; Spara väntar. Hinder (`hinder`), läsfel och ett misslyckat sparande visas som flytande varningar (`OpsToast`, kvar tills de stängs) och aldrig som en ruta i dialogens flöde, så `OpsToastProvider` krävs. Fältfelet om rubrik, dag och tid står kvar under fälten.
Appen väljer en synlig kalender och skriver med sin vanliga händelseväg, med
påminnelse när händelsen börjar. Ramverket skriver inga händelser.

Dag utan klockslag behåller nästa hela timmes klockslag på den sagda dagen.
Det ger ett konsekvent, redigerbart förval utan ett nytt godtyckligt klockslag.
Både ”i morgon” och ”imorgon” förstås. Ett redan passerat klockslag utan dag
läggs nästa dag. Tolkade datumord och tider tas bort från rubriken, liksom en
inledande ”lägg till en påminnelse om att”. Övriga ord lämnas kvar.
Vid nekat sparande står ett begripligt fel kvar och det tekniska felet går till
ramverkets vanliga felrapportering.


### Bibliotekets flytt väntar på svar

Från 0.295.0 visar dragning och menyn väntan tills `onDela` har avgjorts.
Dragningen behåller raden och antalet medan servern arbetar. Efter kvittensen
visas flyttbeskedet och Ångra. Ett avslag behåller raden och visar felet.
Valet att vänta undviker ett för tidigt besked och gör räknaren begriplig utan
att blockera resten av biblioteket. Prova båda serversvaren i den byggda ytan
med `node scripts/bibliotek-flytt-1090.mjs <bildmapp> [annan-distfil]`.


### Profil och begripliga ord från 0.296.0

En lång e-postadress i `OpsProfil` klipps inte. På smal bredd får identiteten hela raden och språkvalet ligger under den. Adressen kan brytas vid punkt och snabel-a utan att dess kopierbara text ändras. Tillbaka-radens förval är Verktyg på svenska och Tools på engelska; en uttrycklig `hubEtikett` bevaras. GitHub-filerna i Biblioteket har rubriken Filer på GitHub eller Files on GitHub.

Den gemensamma textvakten läser även projektets `infoTagg` och en kort uttrycksfunktion som `taggBlir`. Den läser fortfarande inte all kod i funktionsblock. Prova profilens bredd och texterna i den byggda testappen med `node scripts/profil-text-1090.mjs <bildmapp>`. Tre bredder, 390, 480 och 1280 px, ingår och varken ett konto eller Firebase behövs.

Chattens `franBiblioteket` kan ge `lank(id): Promise<string>` i stället för `fil(id)`. Valet infogar länken i skrivfältets utkast. Appen verifierar läsrätten och ger en intern adress som dess befintliga `postkort` kan läsa, aldrig en publik delning. Äldre `fil`-källor fortsätter kopiera filen.

En toast kan få en stabil nyckel med `show({ title, nyckel: "kallor", kompakt: true })`. Ett nytt besked med samma nyckel ersätter det gamla så att samtidiga källfel inte staplar rutor. Toastar utan nyckel fungerar som förut.


Personliga verktyg i det flytande skalet (#1313): `personligaVerktyg` har `omfattning` (personens och gruppens stabila nyckel, byter ut osparade utkast vid byte), `poster` (tillåtna NavPost från appens befintliga katalog), `valda` (fästa adresser), `ordning` (bladets ordning) och `onSpara({ valda, ordning })`. Anpassa i Verktyg-bladet skriver personens val genom den callbacken, aldrig gruppens installerade moduler. Appen ansvarar för person-, grupp- och lagringsgränserna. `PERSONLIGA_VERKTYG_TAK` är den gemensamma källan: mobil 3, dator 6. De första tre i den personliga ordningen visas på telefon och upp till sex från lg. Alla valbara verktyg ligger kvar i bladet. Ett sparfel behåller utkastet med ett begripligt fel; Spara visar väntan medan callbacken pågår.

`OpsEventList` har `rader` (förval false) för Idag och Kommande: samma innehåll, färgord och länkar, med detaljer i den befintliga postpanelen. Det använder `OpsCard` med `rad` (förval false), utan rundad kortyta. Slagets färg och skärmläsarord bevaras. Ingen av dessa flaggor sätts på kalenderns bubblor. I flytande navigering flyttas samma mikrofon till en egen bubbla även på dator, och Skapa kan ligga separat ovanför; gamla konsumenters knappar behåller sin placering.


`OpsHuvudmenyProvider` har `personlig` (förval false) när appen använder personens Anpassa i Verktyg-bladet. Då visas inte det äldre gruppreglaget Visa i huvudmenyn i modulens inställningar, eftersom det annars lovar ett annat val än det toppen faktiskt visar. `moduler` ska härledas ur samma personliga val. Gruppens på/av och installationer behåller sina tidigare behörigheter.

Den raka listposten i #1313 har etiketter överst, 15 px-rubriken `text-radrubrik` och tid/nummer under. Sortens raka färgkant är 3 px och bär fortfarande sitt ord. Skapad av och utfällningsinnehåll nås i den befintliga postpanelen, utan en extra pil i listan. Andra konsumenter och kalenderns bubblor behåller standardläget. Storleken 15 px är CP:s uttryckliga beslut, dokumenterat i tokenprofilen, och följer personens textskala.


### Meddelanden och inställningar

När `OpsMeddelanden` får `modul` och `tillbaka` använder både samtalslistan och inställningarna samma `OpsModulRam`. Rubriken och kugghjulets högra ankare ligger därför kvar när läget växlar. Samtalslistan och samtalet behåller sina egna rullytor. På telefon använder ett öppet samtal sitt befintliga tillbaka-huvud, utan ett extra modulhuvud ovanför. Fristående chatt utan modul behåller sitt tidigare utförande.

`scripts/check-meddelanden-ram.mjs`, som ingår i `check:skalyta`, mäter bytet mot byggd kod vid 360, 390 och 1280 px i båda teman. Provet kontrollerar rubrikens och åtgärdens ankare, återgång, egen helhöjd och skrivfältets placering. Skärmbilder tas med skärmtäthet 3.

### Glaslagren (0.328.0, cllp/lifehub.app#1351)

Med skalets flytande rad (`flytandeNavigering`) ligger allt som flyter som glas ovanpå sidan: bottenradens kapsel, mikrofonen, det flytande
plusset, toppradens kapslar och gruppanelens ark. Glaset är en klass i `tokens.css`, `.ops-glas` (och `.ops-glas-accent` för de accentfyllda
knapparna): halvgenomskinlig yta (`--glas-alfa`), oskärpa bakom (`--glas-oskarpa`), en tunn ljus kant innanför (`--glas-kant`) och skuggan,
täckande med "minska genomskinlighet". Lägg ingen `bg-*` eller `shadow-*` bredvid klassen: verktygsklasserna vinner och tar bort halva glaset.

Toppraden är inget band: bara kapslarna ritas, och när sidan har rullats täcks ytan bakom huvudet och tonar ut på `--toning-langd` (18 px)
under det (`.ops-toppton`). En egen rullyta (`OpsScrollArea`, kalenderns lista) tonar på samma sätt under det som står fast ovanför den
(`.ops-tona`, `data-rullad`). Paneler och ytor med full höjd går ända ned till skärmens kant och får radens höjd som luft (`--panel-lyft`,
`--panel-luft`, `--fullhojd-under`). Verktyg är ett kort ovanför raden (`OpsApparArk` med `flytande`).

På datorn står mikrofonen ensam nere till höger. En rad i botten håller sig undan den med `useUndanMikrofonen` (skrivfältet, knapprader,
bladets fot): den mäter sig mot mikrofonens ruta och lämnar plats till höger bara när den annars hade legat under den (cllp/lifehub.app#1360).
Rullytorna får luft i botten (`--talk-reserv-botten`). En ny rad som kan hamna nere till höger på datorn ska använda kroken, inte ett z-index.

`scripts/check-glas.mjs`, som ingår i `check:skalyta`, mäter allt detta i Chromium vid 390 och 1280 px i båda temana: att innehållet går ända
ned och kapslarna ligger ovanpå, glaset och kontrasten på det pixel för pixel med tät text bakom, toppraden och toningen, gruppanelens ark, den
valda flikens yta, Verktyg-kortet och en rullning 1 px i taget i Kalendern och Idag där dokumentet inte får rulla och det fasta ska stå still
(cllp/lifehub.app#1352). `--bilder <mapp>` sparar skärmbilderna.

`scripts/check-sokfokus.mjs` (`npm run check:sokfokus`) mäter cllp/lifehub.app#1315: fokus på Sök i kalendern flyttar inte toppraden, och skalet lägger tillbaka sidan om ett tryck i ett fält högst upp flyttar den. Ett fält som ska ha fokus när det visas får `ref={fokuseraVidVisning}` (`src/lib/stillaFokus.js`) och inte `autoFocus`. Se [docs/qa/1315](docs/qa/1315/README.md).

## En version per utgivningsomgång

Arbetsgrenen lämnar ett eget fragment i `changelog/kommande/<ärende>.md`, utan att ändra version eller `CHANGELOG.md`. `check-utgivningsgren` i `npm run check` jämför de tre versionsfälten och ändringsloggen med PR:ens verkliga bas och fäller direkta ändringar. På main får utgivaren köra `npm run stampla -- X.Y.Z` för att samla fragmenten och synka versionerna inför befintliga Publish. De tidigare vakterna för låsversion och utgivna taggrubriker står kvar. Se [ändringsfragmenten](changelog/README.md) för arbetssättet.

## Navigering vid skroll på telefon

På telefon kan toppraden och bottenraden glida undan när man rullar ned och komma tillbaka när man rullar upp (cllp/lifehub.app#1472). Det är ett val per vy, av som förval, och kräver `OpsAppShell`. Dator och detaljläge ändras inte.

- Kalenderns månad: `<OpsCalendar navigeringVidSkroll />`.
- En annan vy: `useOpsNavigeringVidSkroll(ref, pa)` med elementet som faktiskt rullar. Räknar ytan sin höjd med `useFullHeight` får den toppradens plats.

Ett fält i fokus, tangentbordet, en öppen meny, en panel och TALK visar raderna. Det flytande plusset står kvar. `scripts/check-navigering-skroll.mjs` (`npm run check:navigering-skroll`) mäter höjd, tom remsa och lägesbyten i Chromium. Siffror och begränsningar: [docs/qa/1472](docs/qa/1472/README.md).

`scripts/check-gruppmedlemmar.mjs` (`npm run check:gruppmedlemmar`) mäter #1508 mot byggt ramverk: fem linjerade rader, AI- och kontomärken, menyval och ingen sidrullning vid 390/1280 px i båda teman. `--dist=<förebygge>` kör samma krav före rättningen.

### TALK och källvarningar

`npm run check:talk-kallfel` mäter mot byggd dist att varningen inte täcker TALK, att hela arket ryms eller rullar och att varje knapp går att nå. Provet kör 390 × 667, 390 × 400 och 1280 × 800 i ljust och mörkt läge. `node scripts/check-talk-kallfel.mjs --html=<byggd-före-sida>` provar samma krav mot en äldre byggd sida. Det används för att bevisa rött före rättningen.
