# Profil och ramverkstexter, del av lifehub.app 1090

Playwright mot en byggd testapp med OpsProfil, OpsHubTillbaka och Bibliotekets byggda GitHub-del, ramverkets typsnitt och tokens. Adressen är påhittad. Inget konto, Firebase eller produktionsdata används.

```
npm run build
node scripts/profil-text-1090.mjs /tmp/profil-text
```

Samma prov före rättningen gav tre fall och nio fel. Efter rättningen: tre fall och noll fel. Bredderna är 390, 480 och 1280 px. Provet kräver att den långa adressen finns och mäter dess verkliga innehållsbredd. Det kontrollerar också tillbaka-länkens engelska skärmläsarnamn och GitHub-delens rubrik.

De nya beteende- och vaktproven gav 17 röda och tre gröna före rättningen, alla 20 gröna efter. Den verkliga textvakten släppte tidigare igenom en rubrik och en projektförklaring med de rapporterade orden, men fäller nu samma filer. De rättade filerna går gröna.

Adressen får en egen rad över textkolumnens hela bredd. Språkvalet står kvar till höger på namnraden, som den befintliga profilvakten kräver. Brytpunkter vid punkt och snabel-a ändrar inte den kopierbara texten. Ett uttryckligt namn på tillbaka-länkens mål bevaras. GitHub-delen läses fortfarande först när den öppnas.

## Mobilbladets bredd

Samma byggda webbläsarprov före och efter vid 390, 500 och 1280 px. Före gav 500 px ett vänsterställt blad med bredd 448 px. Efter fyller bladet 500 px. Datorrutan behåller 448 px och centrering. Bilder i `modal/`.

CI fångade att den första rättningen flyttade språkvalet under namnraden vid 390 px. Samma prov är nu utökat med placeringen även för den långa adressen: den första rättningen gav två röda fall, den slutliga ger noll. Den gamla profilvakten behålls oförändrad.

Profilprovet ingår tillsammans med modalprovet i ordinarie check:skalyta i CI. Utan bildargument använder det en unik tillfällig bildmapp som städas efter körningen.

Modalprovet jämför med dokumentets verkliga ruta, samma referens som den befintliga skärmvakten. tokens.css reserverar scrollbar-gutter. I CI var rutan 10 px smalare än window.innerWidth; den tomma rullistytan är inte en del av bladets innehållsbredd. Toleransen är fortfarande 1 px. Samma slutliga prov mot officiella 0.295-komponenten ger 1 fel vid 500 px och mot rättad komponent 0 fel. Tredje argumentet kan ange en annan byggd dist/index.js för föreprovet.
