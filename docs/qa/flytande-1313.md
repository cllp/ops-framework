# Flytande navigering för LifeHub #1313

CP beställde hela genomförandet inför visningen 14 december 2026. PR736 är byggd ovanpå avdelarrättelsen PR735. Appkopplingen finns i lifehub.app PR1325. Ingen av versionerna är publicerad ännu. Oberoende granskning av aktuell head krävs före publicering.

## Genomfört

- Gruppikonen står till vänster. Till höger finns en kapsel med personens fästa verktyg och profilen sist. Hela toppraden är inte en flytande panel.
- Profilen öppnar samma Meny på telefon och dator. Öppning stänger Verktyg och snabbmenyer så att två blad inte blir kvar ovanpå varandra.
- Bottenkapseln har Idag, Kalender och Verktyg. Samma befintliga mikrofon är separat och plusknappen ligger ovanför. TALK, långtryck och panelernas inert-läge återanvänds.
- Verktyg öppnar det befintliga bladet med Anpassa. Personens ordning och fästen har taken tre på telefon och sex på dator. Spara och Avbryt är synliga, sparande visar väntan och fel behåller utkastet. Gruppens installationer och rättigheter skrivs inte.
- Personens val ägs av appen. Första adaptern sparar lokalt per person och grupp på denna enhet, vilket framgår i formuläret. Synk mellan enheter ingår inte.
- Raka listposter i Idag och Kommande har etiketter, rubrik 15 px, tid eller nummer under och en rak semantisk färgkant 3 px. Ingen utfällningspil eller Skapad av-block ligger i listan. Samma befintliga postpanel visar detaljerna.
- Gamla konsumenters standard är oförändrad. De nya lägena väljs uttryckligen. Kalendern får inte listposternas flaggor.

## Kalenderns bubblor

Kalenderns separata datumval, kryss, postbubbla, antal, Skapa och lager återanvänds. OpsCalendar.jsx är inte ombyggd. Appens permanenta browserprov jämför varje bubbla med officiell 0.317.0 vid samma fasta datum, på 390 och 1280 px i mörkt och ljust tema. Position och storlek får skilja högst en pixel, radie och färger måste vara identiska. Bildbevis och råmått finns i appens docs/qa/flytande-1313.

## Bevis och aktuell gräns

Personliga taket och raka poster har verkliga mutationer som gav rött utan rättningen och grönt efter återställning. Förval, person- och gruppgräns samt filtrering av otillåtna verktyg har separata röda mutationer i appen. Verktygsbladets koppling var röd innan implementationen. Profilövergången var röd i både Vitest och byggd app innan den stängde det tidigare bladet.

Den senaste riktade körningen ger 43 gröna prov i flytande-navigering-1313.test.jsx och skal030.test.jsx. Typografiprovet har kvar kravet på SessionStudio-fil och rad för gamla roller. Den nya radrubriken kräver i stället CP:s uttryckliga beslut och exakt 15 px, vikt 500 och radavstånd 20 px.

Den tidigare hela grinden hade 7982 gröna och tre röda: profilövergången och två äldre typografikrav. De får inte beskrivas som en grön fullgrind. Ny full kontroll körs på den rättade koden. Därefter körs appens byggda fyrfallsprov och hela Vitest. Slutresultatet kvitteras i PR. Officiell release, riktig ompinning och appgrind mot publicerat paket återstår.
