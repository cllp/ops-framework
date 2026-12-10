# Del av cllp/lifehub.app#1276

Arbetsanteckning för #1276. Aktuell CI och köstatus står i ramverkets PR 725.

Gemensam Idag/Kalender-flik på telefon, Meddelanden på den frigjorda platsen,
samma långtrycksmeny som Verktyg och höjd för den utfällda bildloggan via brandkontraktet.
Appens Kalenderstatus och ompinning levereras i en efterföljande PR.

Förebilder: appens gren claude/startsidan-skiss, docs/skiss/startsidan/bilder.
Prov, byggda skärmbilder vid 390 och 1280 px i båda teman och slutlig check
ska kvitteras i PR:en innan vantar-claude sätts.

## Provkommandon

Beteendeproven: `npx vitest run src/__tests__/dagflik-1276.test.jsx`.
Mätningen använder ett riktigt bygge och de publika originalmärkena, inga ändrade komponentstilar:

```
npm run build
node scripts/dagflik-1276.mjs /tmp/1276-bilder /tmp/1276-original /sökväg/till/lifehub.app
```

Originalmappen innehåller `lifehub-header-mork-ruta.png` och `lifehub-header-ljus-ruta.png`
från `https://life-hub.app/brand/my/`. Övriga original hämtas ur appens
`web/varumarke/my/ikon` och `web/varumarke/sessionstudio`. Brandkontraktets
höjd sätts till 28 respektive 23 px, som i instansernas konfiguration.
Mätningen provar båda teman och bredderna 390/1280, loggans höjd och centrum,
flikarnas baslinje, återgång till senaste vy och vald dag vid Ny händelse.
Skärmbilderna gäller byggda ramverkskomponenter med minneskälla, inte live-QA.

## Mätt 10 december

- Före rättelsen: fem av sex beteendeprov röda på den gamla produkten, åtta av åtta byggda bildfall röda.
- Efter rättelsen: sju beteendeprov gröna. `npm run check` grönt med 7 951 prov i 510 filer, två samtidiga arbetare. Inga prov har valts bort eller fått längre tidsgräns. Tidigare körning med obegränsat antal arbetare fick tidsfel i Bibliotekets inspelningsprov; samma 16 prov var gröna isolerat.
- Den utökade bildmätningen hittade en verklig skillnad på 2 px mellan Meny och övriga etiketter. Alla fyra ikoner är nu 22 px endast i det nya läget. Äldre bottenrad har kvar 24 px. Ny mätning: åtta fall gröna, båda märken, båda teman och båda bredder.
- `bilder/1276/matningar.json` innehåller måtten. `skiss-och-byggd-telefon.png` har godkänd skiss till vänster och den byggda ytan till höger. Originalbilderna visas utan ändringar i produktens färger eller geometri. Beskärningar av bottenraden är förstoringar.
- Bilderna med 1280 i namnet visar utfällt märke. Telefonbilderna visar hela ytan, den befintliga snabbmenyn och bottenraden. Ingen produktionsdata används.

Appens mätning och officiella ompinning återstår. Den lokala kandidaten publiceras inte av GPT.

Slutlig kalenderkontroll: kugghjulet stod fel på båda mobiltemana före den nya verktygsplatsens `order-last`. Samma faktiska högerkantsmätning är nu grön i alla fyra fall, 390/1280 ljust/mörkt. Bilderna `kalender-ljus-390.png` och `kalender-mork-390.png` visar det byggda mätläget. Appens 85 prov, lint, produktionsbygge och storlekskontroll är gröna. Senaste kandidatmåttet är 682 326 gzip-byte, tak 682 393. Kandidatpaketet är enbart lokal mätning, och officiella beroenden är återställda.

11 december: gruppanelen från publicerade 0.312.0 är intagen från main. Dagfliken levereras i 0.313.0. Tidigare kontroller på 0.311.0 gäller inte den nya kombinationen; den provas på nytt före överlämning.
