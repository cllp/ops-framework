# Resten av avdelarna (#1312)

Före till vänster, efter till höger. 390 och 1280 px, ljust och mörkt. Fil: `<yta>-<bredd>-<tema>.png`.

Kör: `node scripts/avdelare-montage.mjs <mapp med main-kopians src/ och tokens/>`. Montaget ritar källan med syntetiska data, i Chromium,
med ytorna ur `scripts/lib/skalyta-entry.jsx`, `spelrad-yta.jsx` och `avdelare-yta.jsx`.

`matt.json` säger per bild antalet tryckytor, om bilden ändrats och om någon tryckyta blivit mindre.

Inte avbildat: tabellen i en Word- eller PowerPoint-förhandsvisning (samma ändring som textens tabell), och
appen på riktig telefon.
