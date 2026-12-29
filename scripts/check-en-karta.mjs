#!/usr/bin/env node
/**
 * VAKT: EN KARTA I LIFE HUB (cllp/lifehub.app#1842).
 *
 * ══ ⛔ HÄNDELSEN ═════════════════════════════════════════════════════════════════════
 * CP 2026-12-29: "Vi skall använda Life hubs kartmotor ... Jag vill ha det bästa av de båda och för helvete inte två uppsättningar." Verktyget Kartor hade fått en egen
 * motor (`functions/verktyg/kartor/motor/motor.mjs`, eget kartbibliotek från ett CDN, egna adresser, egna färger och egen HTML) bredvid ramverkets `OpsKarta`, som
 * Biblioteket och assistenten ritade med. Samma karta såg ut på två sätt, och ingen vakt sade ifrån när den andra byggdes.
 *
 * ══ ⛔ VAD DEN FÄLLER ════════════════════════════════════════════════════════════════
 *   1. Ett kartbibliotek någon annanstans än i `OpsKartaVy.jsx`: import, dynamisk import, require eller en adress till ett CDN.
 *   2. En adress till kartrutor eller höjddata någon annanstans än i `lib/karta.js`.
 *   3. HTML ur text (`innerHTML`, `dangerouslySetInnerHTML` med flera) i en kartfil. Kartans text kommer från personer, API:t och assistenten.
 *   4. En adress till en vädertjänst i en kartfil, någon annanstans än i `data/kartvader.js`. Källan byts på ett ställe, och CP beslutar vilken.
 * En kartfil är en fil som heter något på kart eller map, ligger i en sådan mapp, eller bryter mot punkt 1 eller 2.
 *
 * ⛔ KOMMENTARER RÄKNAS INTE, prov och `node_modules` läses inte. En rad som måste undantas finns inte: behövs en karta, ritas den med `OpsKarta`.
 *
 * Ramverket: node scripts/check-en-karta.mjs
 * En app:    node node_modules/ops-framework/scripts/check-en-karta.mjs web/src functions
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { utanKommentarer } from "./lib/kallkod.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const givna = process.argv.slice(2);
const vagar = givna.length ? givna.map((v) => path.resolve(v)) : ["src", "examples", "create-ops-app"].map((v) => path.join(rot, v));

/** De enda filerna som får det. ⛔ HELA SÖKVÄGEN, så att en app inte kan skapa en egen fil med samma namn. */
const VYN = path.join(rot, "src", "components", "OpsKartaVy.jsx");
const ADRESSERNA = path.join(rot, "src", "lib", "karta.js");

const VADRET = path.join(rot, "src", "data", "kartvader.js");

const PAKET = String.raw`(?:maplibre-gl|mapbox-gl|leaflet|react-leaflet|react-map-gl|ol|openlayers|cesium|pigeon-maps|google-map-react|@(?:maplibre|mapbox|deck\.gl|vis\.gl|react-google-maps|googlemaps|react-leaflet|arcgis)/[\w.-]+)`;
const BIBLIOTEK = new RegExp(String.raw`(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|@import\s+)["'${"`"}](${PAKET})(?=["'${"`"}/])`, "g");
/** ⛔ OCKSÅ EN ADRESS SOM SÄTTS IHOP av delar ("…/maplibre-gl@" + VERSION), och biblioteket som en global: så hämtade motorn det. */
const NAMN = "(?:maplibre|mapbox-gl|leaflet|openlayers|cesium)";
const CDN = new RegExp(String.raw`https?://(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|esm\.sh|cdn\.skypack\.dev|ga\.jspm\.io)/[^\s"'<>]*${NAMN}|https?://[^\s"'<>]*${NAMN}[^\s"'<>]*\.(?:m?js|css)\b|https?://maps\.googleapis\.com/maps/api/js|\bnew\s+(?:window\.)?(?:maplibregl|mapboxgl|google\.maps)\.`, "gi");
const RUTOR = /tiles\.openfreemap\.org|tiles\.mapterhorn\.com|elevation-tiles-prod|tile\.openstreetmap\.org|basemaps\.cartocdn\.com|api\.(?:maptiler|mapbox)\.com|tiles\.stadiamaps\.com|tile\.opentopomap\.org/gi;
const VADER = /opendata-download-met(?:fcst|obs)\.smhi\.se|api\.met\.no|api\.open-meteo\.com|api\.openweathermap\.org|api\.weatherapi\.com|tile\.openweathermap\.org/gi;
const HTML = /\b(?:innerHTML|outerHTML)\s*\+?=(?!=)|\binsertAdjacentHTML\s*\(|\bdangerouslySetInnerHTML\b|\bdocument\.write(?:ln)?\s*\(|\bcreateContextualFragment\s*\(/g;
const KARTFIL = /(?:^|[\\/])(?:Ops)?(?:kart|map(?!p))[^\\/]*(?:[\\/]|\.[a-z]+$)/i;
const ANDELSE = /\.(?:m?js|cjs|jsx|tsx?|html|css)$/;
const HOPPA = new Set(["node_modules", "dist", "build", "__tests__", "__fixturer__", "fixtures", ".git"]);

/** @param {string} vag @returns {string[]} */
function filer(vag) {
  if (fs.statSync(vag).isFile()) return [vag];
  return fs.readdirSync(vag, { withFileTypes: true }).flatMap((p) => {
    const full = path.join(vag, p.name);
    if (p.isDirectory()) return HOPPA.has(p.name) ? [] : filer(full);
    return ANDELSE.test(p.name) && !/\.test\.[a-z]+$/.test(p.name) ? [full] : [];
  });
}

/** @param {string} kod @param {RegExp} m @returns {{ rad: number, vad: string }[]} */
const traffar = (kod, m) => [...kod.matchAll(m)].map((t) => ({ rad: kod.slice(0, t.index).split("\n").length, vad: t[0].trim().slice(0, 100) }));

for (const v of vagar) {
  if (!fs.existsSync(v)) {
    console.error(`check-en-karta: ${v} finns inte. Fel sökväg i vakten, inte ett godkänt utfall.`);
    process.exit(1);
  }
}

/** Filen, och dess namn räknat från katalogen vakten fick, så att en arbetskopia som själv heter något på kart inte gör varje fil till en kartfil. */
const alla = new Map(vagar.flatMap((v) => filer(v).map((f) => /** @type {[string, string]} */ ([f, path.join(path.basename(v), path.relative(v, f))]))));
if (!alla.size) {
  console.error("check-en-karta: inga filer lästa. Vakten har inte sett någonting.");
  process.exit(1);
}

/** @type {string[]} */
const fel = [];
let kartfiler = 0;
for (const [fil, namn] of alla) {
  const ra = fs.readFileSync(fil, "utf8");
  const kod = /\.(?:html|css)$/.test(fil) ? ra.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, (t) => "\n".repeat(t.split("\n").length - 1)) : utanKommentarer(ra);
  const visas = path.relative(process.cwd(), fil);
  const egen = [
    ...(fil === VYN ? [] : [...traffar(kod, BIBLIOTEK), ...traffar(kod, CDN)].map((t) => ({ ...t, varfor: "ett kartbibliotek utanför OpsKartaVy.jsx" }))),
    ...(fil === ADRESSERNA ? [] : traffar(kod, RUTOR).map((t) => ({ ...t, varfor: "en adress till kartrutor utanför lib/karta.js" }))),
  ];
  if (egen.length || KARTFIL.test(namn)) {
    kartfiler += 1;
    if (fil !== VADRET) egen.push(...traffar(kod, VADER).map((t) => ({ ...t, varfor: "en vädertjänst utanför data/kartvader.js" })));
    egen.push(...traffar(kod, HTML).map((t) => ({ ...t, varfor: "HTML ur text i en kartfil" })));
  }
  for (const t of egen) fel.push(`${visas}:${t.rad} ${t.varfor}: ${t.vad}`);
}

// ⛔ GOLV: ramverkets egen körning har sett båda undantagen använda, annars letar vakten efter fel ord.
if (!givna.length) {
  const vyn = fs.readFileSync(VYN, "utf8");
  const adresser = fs.readFileSync(ADRESSERNA, "utf8");
  if (!traffar(utanKommentarer(vyn), BIBLIOTEK).length) fel.push("GOLV: OpsKartaVy.jsx importerar inget kartbibliotek vakten känner igen.");
  if (!traffar(utanKommentarer(adresser), RUTOR).length) fel.push("GOLV: lib/karta.js har ingen adress vakten känner igen.");
  if (!traffar(utanKommentarer(fs.readFileSync(VADRET, "utf8")), VADER).length) fel.push("GOLV: data/kartvader.js har ingen adress vakten känner igen.");
  if (kartfiler < 8) fel.push(`GOLV: bara ${kartfiler} kartfiler lästa, väntat minst 8.`);
}

if (fel.length) {
  console.error(`check-en-karta: ${fel.length} fel. Life Hub har EN karta: rita med <OpsKarta data={...} /> ur ops-framework.\n  ${fel.join("\n  ")}`);
  process.exit(1);
}
console.log(`check-en-karta: en karta. ${alla.size} filer lästa, ${kartfiler} kartfiler, kartbiblioteket bara i OpsKartaVy.jsx och adresserna bara i lib/karta.js`);
