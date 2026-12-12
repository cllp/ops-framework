# Bottenraden, del av lifehub.app#1304

CP:s slutliga beslut i kommentar 7653705674 ersätter den ursprungliga uppgiften. Bottenraden återgår till Idag, Kalender, mikrofonen, Verktyg och Meny. Meddelanden står åter i toppraden och Verktyg med sitt befintliga namn. Storlekar, avstånd och befintliga långtryck återgår till läget före 0.313.0.

## Ändring och avgränsning

Navigationen återställs ur 0.312.0. Gruppanelens lata laddning behålls, eftersom den håller appens startbunt under taket. Den gemensamma flikens skapa-kontext, meny, prickar, exports och prov är borttagna. Loggans höjd och kalenderns verktygsrad, inställningsknapp och nedåtdrag behålls. Kalenderproven har därför flyttats till en separat fil i stället för att tas bort.

Ingen Firestore-data, nyckel eller IAM-inställning ändras.

## Prov

- Fyra nya beteendeprov:4 röda på main,4 gröna efter återställningen. Samma två destinationer prövas på svenska och engelska samt navigationen fram och tillbaka.
- Tillsammans med bevarade kalenderprov och gruppanelprov:17 gröna.
- En äldre appkonfiguration med meddelanden kan inte återaktivera den sammanslagna fliken under övergången.
- 8 byggda webbläsarfall:390 px, hemgrupp och annan neutral provgrupp, ljust och mörkt, Idag och Kalender. Bilderna är öppnade och visuellt granskade. Detta är riktiga byggda ramverkskomponenter med minnesdata, inte produktions-QA. Fullständiga appbilder görs också i appens mätbygge.
- Full grind pågår. Första helkörningen fick en tidsgräns i befintliga bibliotek-plus.test.jsx och följdfel. Samma grind körs med en provtråd, utan ändrade prov eller tidsgränser.

## Upprepa bildmätningen

Kör npm run build först. Hämta appens befintliga ordmärken till en bildmapp enligt web/varumarke/my/varumarke.json. Kör sedan:

```sh
node scripts/bottenrad-1304.mjs /tmp/1304-bilder /sökväg/till/lifehub.app /sökväg/till/ordmarken
```

Bilder och matningar.json finns i bilder/bottenrad-1304. Ingen kopierad produkt-CSS används.

VÄNTA på full grind, CI och Claudes oberoende granskning. Appens utkast är https://github.com/cllp/lifehub.app/pull/1305 . Ingen publicering eller officiell appompinning förrän ramverksdelen är godkänd och publicerad.
