# Sök i kalendern skjuter ned toppraden på iPhone (cllp/lifehub.app#1315)

`npm run build && npm run check:sokfokus`, Chromium, 390 x 844, säker zon 47 och 34, tangentbord 336. `--dist=<dist/index.js>` kör samma krav mot en äldre version.

| Mätt | Före (main 920263e) | Efter |
|---|---|---|
| Fokus på Sök i kalendern | `focus()` | `focus({ preventScroll: true })` |
| Toppraden, med WebKits rullning som modell | 50 px ned | 0 |
| Tryck i ett fält, sidan flyttad 140 px av provet | ligger kvar på 140 | tillbaka på 0 |

**Bilderna är en modell.** Chromium har inte iPhones rullning till fältet. Provet räknar om den ur WebKits källa (`WKWebView _zoomToFocusRect`): fältet läggs mitt i ytan ovanför
tangentbordet, utan gräns vid 0. CP såg ungefär 140 px. Modellen ger 50 på den här skärmen, så talet är inte förklarat, bara riktningen.

**Mätt utan modell:** ramverkets egen CSS flyttar inte toppraden. Den står på 0 före sökningen, när fältet öppnas, när tangentbordet anmäls och när webbvyn krymper (390, 402 och 440 px).

**Inte mätt:** en iPhone, simulatorn och WebKit. Rättelsen är provad först när Sök i kalendern öppnats i appen på en iPhone.
