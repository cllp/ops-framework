#!/usr/bin/env node
/**
 * Vakt: skalets YTA mätt i en riktig webbläsare (0.30.0, #173).
 *
 * ══ ⛔ VARFÖR EN VAKT SOM KÖR CSS ═══════════════════════════════════════════
 *
 * Fem av sex punkter i CP:s 2026-09-29-lista var påståenden om hur något SER UT:
 * en linje för mycket i menyn, en knapp som sitter en pixel för högt, en logga
 * med text under sig, en inställningsvy som flödar ut i sidled. Alla fem gick
 * igenom hela provsviten grönt, eftersom jsdom inte kör någon CSS: `border-t`,
 * `size-9` och `min-w-0` är bara strängar där. Samma felklass som
 * `check-page-frame` och `check-slider`, och samma lösning: mät den renderade rutan.
 *
 * ══ VAD DEN MÄTER (varje punkt har sin händelse i CHANGELOG 0.30.0) ═════════
 *
 *   1. MENYN: ingen avgränsare närmare en annan än 24 px, i arket (390 px) och i
 *      rullgardinen (1280 px). Två streck 8 px från varandra under arkets rubrik.
 *   2. HUVUDETS KNAPPAR (1280 px): ikonlänk och hamburgare är 36 px cirklar med 20 px ikon, PLUSSET (0.60.0, CP 2026-10-05) en fylld
 *      40 px accentcirkel med 24 px ikon som ligger FÖRST i klustret (till vänster om inkorgen), avataren
 *      en 28 px cirkel i en 32 px knapp, hela den ritade cirkeln träffbar (mätt med
 *      `elementFromPoint`, 0.62.0), och mittlinjerna skiljer högst 1 px.
 *   3. LOGGAN: märket i toppraden bär ingen text och är inte högre än toppraden (56 px).
 *   4. RADEN: 12 px rundning och hover i `--color-raised`.
 *   5. INSTÄLLNINGSVYN vid 390 px: ingen horisontell överflödning.
 *   6. BOTTENRADEN med `fasta`: Idag, Kalender, STORT PLUS i mitten, Hub, Meny; ikon
 *      24 px, etikett 10 px, höjd 68 px (0.62.0: rad 56 plus lyft 12); huvudets plus gömt i mobil; huvudets ikonlänk 24 px.
 *      (0.59.1, bolag-ops#563: SS mätte 20 och 56, men CP: "Svårt att träffa dom med fingret".)
 *   6b. TRÄFFYTAN (0.62.0, bolag-ops#565): varje kontroll i huvudet och bottenraden träffas på minst 44x44 där ett tryck
 *      faktiskt landar (`elementFromPoint`), vid 390 och 375 px med emulerade säkra zoner, och bottenradens ikoner står
 *      8 px under radens överkant med mitten minst 81 px (safe 34) eller 47 px (safe 0) över skärmens underkant.
 *
 * ⛔ GOLV: varje mätning kräver att det den mäter FANNS (minst så många rader, knappar
 * eller streck), annars är den röd. En mätning som blir grön av att inget hittades
 * mäter ingenting (arbetsreglernas punkt 4, "tomt underlag").
 *
 * ⛔ FAIL-CLOSED när webbläsaren saknas, precis som `check-viewport-guard`: att
 * hoppa över tyst gör vakten grön av att inte ha tittat.
 *
 * Kör:  npm run build && node scripts/check-skalyta.mjs
 *       node scripts/check-skalyta.mjs --dist <fil>       mät en annan byggd version (röd-beviset mot origin/main)
 *       node scripts/check-skalyta.mjs --utan-fasta     bara för att bevisa vakten mot en äldre dist (0.29)
 *       node scripts/check-skalyta.mjs --bilder <mapp>   skriver skärmbilderna dit (för montaget, regel 12)
 *       node scripts/check-skalyta.mjs --bara-chatt      bara avsnitt 29g, chattens nattskiva (#273), för en snabb körning
 *       node scripts/check-skalyta.mjs --bara-spelrad    bara avsnitt 24, spelraden mot mikrofonknappen och ytan (0.176.0, cllp/lifehub.app#417)
 *       node scripts/check-skalyta.mjs --bara-verktygsnamn  bara avsnitt 72, inget verktygsnamn kapas i arket, snabbmenyn eller på gruppens sida från 320 px (cllp/lifehub.app#1748), i scripts/lib/skalyta1748.mjs
 *       node scripts/check-skalyta.mjs --bara-appar      bara Appar-hyllan mot plusknappen (0.90.6)
 *       node scripts/check-skalyta.mjs --bara-kalenderrader  bara avsnitt 52f, kalendermenyns rader och knapparna under dem ligger inte i varandra, 390 och 1280 px mörkt (0.241.0)
 *       node scripts/check-skalyta.mjs --bara-verktyg    bara avsnitt 52e, Alla verktyg överst i Verktyg-menyn vid 390 px, ljust och mörkt (0.234.0)
 *       node scripts/check-skalyta.mjs --bara-textfalt   bara avsnitt 45, TALK och mikrofonen i textfälten (0.104.0, 0.233.0)
 *       node scripts/check-skalyta.mjs --bara-forbi      bara avsnitt 49b, passerade dagar går att läsa och titlar bryts (cllp/lifehub.app#1907), i scripts/lib/skalytaForbi.mjs
 *       node scripts/check-skalyta.mjs --bara-talkval    bara avsnitt 46, valen efter talet och förslagen i chatten (0.105.0)
 *       node scripts/check-skalyta.mjs --bara-sidled     bara avsnitt 63, chatten rullar aldrig i sidled vid 390 och 375 px (0.212.1, cllp/lifehub.app#734), i scripts/lib/skalyta734.mjs
 *       node scripts/check-skalyta.mjs --bara-vantar     bara avsnitt 65 och 66, väntraden (OpsVantar) rör sig vid 390 px och står still men syns med reducerad rörelse, och profilens Life Hub-konto vid 390 och 1280 px (0.229.0), i scripts/lib/skalytaVantar.mjs
 *       node scripts/check-skalyta.mjs --bara-gruppanelen  bara avsnitt 68, gruppanelen vid 390 px och huset vid 390 och 1280 px, ljust och mörkt: formen, trycket på gruppikonen, långtryck på Meny, trycket utanför och inget svep (cllp/ops-framework#727), i scripts/lib/skalytaGruppanelen.mjs
 *       node scripts/check-skalyta.mjs --bara-hubbar     bara avsnitt 69, hubbarna i profilen och inte i Byt grupp eller vid märket, två hubbar vid 390 och 1280 px och en hubb vid 390 px (0.289.0, cllp/lifehub.native#30), i scripts/lib/skalytaHubbar.mjs
 *       node scripts/check-skalyta.mjs --bara-mer        bara avsnitt 70, Sök och ⋮ Mer i gruppchatten, ett samtal med en person och tråden vid 390 px, ljust och mörkt, och rubrikraden vid 768 och 1280 px (cllp/lifehub.app#1742), i scripts/lib/skalytaMer.mjs
 *       node scripts/check-skalyta.mjs --bara-menyhojd  bara avsnitt 19d, menyns höjd följer raderna och Aktivitet hoppar inte, vid 1280 och 390 px (cllp/lifehub.app#1856)
 *       node scripts/check-skalyta.mjs --bara-hem        bara avsnitt 71, Hem som första fliken: fyra flikar och mikrofonen vid 320 till 430 px i varje textstorlek, på svenska och engelska, och toppraden vid 768 till 1280 px (cllp/lifehub.app#1743), i scripts/lib/skalytaHem.mjs
 *       node scripts/check-skalyta.mjs --bara-skapanavigering  bara avsnitt 33, skapa-panelen låser inte navigeringen (krysset vid 390 px, #1348)
 *       node scripts/check-skalyta.mjs --bara-handelseredigering  bara avsnitt 36, ändra händelse vid 390 och 1280 px (#1348)
 *       node scripts/check-skalyta.mjs --bara-talkpaneler  bara avsnitt 67, TALK ovanpå panelerna: skapa-panelen och ärendet i detalj vid 390 och 1280 px (0.231.0, cllp/ops-framework#602), i scripts/lib/skalytaTalkPaneler.mjs
 *       node scripts/check-skalyta.mjs --bara-alternativ  bara avsnitt 64, fältet Nytt alternativ i omröstningskortet tar raden vid 390 och 375 px (cllp/lifehub.app#742), i scripts/lib/skalyta734.mjs
 *       node scripts/check-skalyta.mjs --bara-0106       bara avsnitt 47, chattepiken 0.106.0 (#386), i scripts/lib/skalyta0106.mjs
 *       node scripts/check-skalyta.mjs --bara-bandkontrast  bara avsnitt 49, bandets text mot underlaget över en vald ruta (0.120.0), ljust och mörkt
 *       node scripts/check-skalyta.mjs --bara-0127       bara avsnitt 50 till 52, preliminära poster, tilläggsrutan i Ny händelse och video i Biblioteket (0.127.0)
 *       node scripts/check-skalyta.mjs --bara-grupp-vantar  bara avsnitt 53, Spara och statusraden medan en grupp skapas (0.129.0)
 *       node scripts/check-skalyta.mjs --bara-kalenderdelning  bara avsnitt 58, Dela en egen kalender och mottagarens lista, 390 och 1280 px (0.154.0)
 *       node scripts/check-skalyta.mjs --bara-htmlversioner  bara avsnitt 59, versionsraden för ett HTML-dokument i Biblioteket, 390 och 1280 px (0.158.0)
 *       node scripts/check-skalyta.mjs --bara-kommentarer  bara avsnitt 61, tråden på en post i Biblioteket, 390 och 1280 px (0.191.0)
 *       node scripts/check-skalyta.mjs --bara-htmlvy    bara avsnitt 60, ett HTML-dokument i hela fönstret och Bibliotekets länkar dit, 390 och 1280 px (0.159.0)
 *       node scripts/check-skalyta.mjs --bara-htmlzoom  bara avsnitt 62, zoomen i HTML-rutan: ett dokument på 1800 px ryms i förvalet, knapparna och Ctrl+hjul med och utan fokus, 390 och 1280 px (0.192.0)
 *       node scripts/check-skalyta.mjs --bara-kategori  bara avsnitt 54, formuläret "Lägg till kategori": ett namn räcker (0.130.0)
 *       node scripts/check-skalyta.mjs --bara-gaster    bara avsnitt 55, gästernas lista och gästens egen sida, 390 och 1280 px (0.131.0)
 *       node scripts/check-skalyta.mjs --bara-gastgrupp  bara avsnitt 56, gästens bantade gränssnitt för hela gruppen och inbjudningsdialogen, 390 och 1280 px (0.132.0), de publika märkena (0.215.1), och avsnitt 57, ärenden till en gäst (fliken, kommentar, Markera klar, väljaren och märket)
 *       node scripts/check-skalyta.mjs --bara-etiketter  bara avsnitt 48, etiketterna inom sina dagsrutor i månadsvyn (0.106.0); med --tema dark som CP:s skärm
 *       node scripts/check-skalyta.mjs --chattbredder 390,1024   29g i andra bredder än 390 och 1280
 *       node scripts/check-skalyta.mjs --tema dark        alla sidor i mörkt tema (förebilden CP jämför mot är mörk)
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { startaWebblasare } from "./lib/matVyport.mjs";
import { kravPaMittknappen, matMittknappen } from "./lib/mittknappMatt.mjs";
import { chattepiken0106, FALSKT_VV } from "./lib/skalyta0106.mjs";
import { chattISidled, nyttAlternativFalt } from "./lib/skalyta734.mjs";
import { profilKonto, vantraden } from "./lib/skalytaVantar.mjs";
import { gruppanelen } from "./lib/skalytaGruppanelen.mjs";
import { kalenderForbi } from "./lib/skalytaForbi.mjs";
import { talkPaneler } from "./lib/skalytaTalkPaneler.mjs";
import { hubbarnasPlats } from "./lib/skalytaHubbar.mjs";
import { merISamtalen } from "./lib/skalytaMer.mjs";
import { verktygsnamn } from "./lib/skalyta1748.mjs";
import { hemSomFlik } from "./lib/skalytaHem.mjs";
import { fokusKort } from "./lib/fokusKort.mjs";
import { distUtanKommentarer } from "./lib/dist-text.mjs";
import { TEXTSKALA_EN, TEXTSTORLEK_ATTRIBUT } from "../src/lib/textstorlek.js";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
// `--dist <fil>`: mät en ANNAN byggd version (t.ex. origin/main), för att bevisa att ett prov är rött utan sin fix.
const distI = argv.indexOf("--dist");
const dist = distI >= 0 ? path.resolve(argv[distI + 1]) : path.join(rot, "dist", "index.js");
const utanFasta = argv.includes("--utan-fasta");
// `--tokens <fil>`: bygg CSS:en ur en ANNAN tokens.css (0.31.0). Ett lager (`--z-dropdown`) ligger i tokens, inte i dist,
// så röd-beviset mot origin/main kräver båda: `--dist ../base/dist/index.js --tokens ../base/tokens/tokens.css`.
const tokI = argv.indexOf("--tokens");
const tokensFil = tokI >= 0 ? path.resolve(argv[tokI + 1]) : path.join(rot, "tokens", "tokens.css");
const temaI = argv.indexOf("--tema");
const standardtema = temaI >= 0 && argv[temaI + 1] === "dark" ? "dark" : "light";
const bildI = argv.indexOf("--bilder");
const bildmapp = bildI >= 0 ? path.resolve(argv[bildI + 1]) : null;
if (bildmapp) fs.mkdirSync(bildmapp, { recursive: true });
// `--chattbredder 390,1024`: andra bredder för 29g (0.75.0, lane 7 bad om 390 och 1024 px). Förval 390 och 1280.
// ⛔ Saknas värdet, eller är en bredd inget positivt heltal, stannar skriptet med ett fel som säger det (granskningen av PR 290):
// förut kraschade det på `argv[i + 1].split`, och ett tal som inte gick att läsa hade gett en mätning i bredden NaN.
const chattbredderI = argv.indexOf("--chattbredder");
const chattbredder = chattbredderI >= 0 ? lasChattbredder(argv[chattbredderI + 1]) : [{ width: 390, height: 844 }, { width: 1280, height: 900 }];

/** @param {string | undefined} varde */
function lasChattbredder(varde) {
  const delar = varde === undefined || varde.startsWith("--") ? [] : varde.split(",");
  const bredder = delar.map((b) => Number(b));
  if (bredder.length === 0 || bredder.some((b) => !Number.isInteger(b) || b <= 0)) {
    console.error(`check-skalyta: --chattbredder kräver bredder i pixlar, kommaseparerade, t.ex. \`--chattbredder 390,1024\`. Fick: ${varde === undefined ? "inget värde" : `"${varde}"`}.`);
    process.exit(1);
  }
  return bredder.map((b) => ({ width: b, height: b <= 480 ? 844 : 900 }));
}

if (!fs.existsSync(dist)) {
  console.error("check-skalyta: dist/index.js saknas. Kör `npm run build` först.");
  process.exit(1);
}

const arbetsmapp = fs.mkdtempSync(path.join(rot, "node_modules", ".ops-skalyta-"));
process.on("exit", () => fs.rmSync(arbetsmapp, { recursive: true, force: true }));

// ── Bygg sidan: entry + CSS ─────────────────────────────────────────────────
const entry = fs.readFileSync(path.join(rot, "scripts", "lib", "skalyta-entry.jsx"), "utf8").replace("OPS_DIST", dist.replace(/\\/g, "/"));
const entryFil = path.join(arbetsmapp, "entry.jsx");
fs.writeFileSync(entryFil, entry);
// ⛔ CSS SOM ETT BIBLIOTEK IMPORTERAR LÄSES SOM TOM (0.223.0, #570). Kartvyn importerar `maplibre-gl/dist/maplibre-gl.css`, och esbuild utan utdatamapp kan inte
// bunta en CSS-import (`Cannot import ... without an output path configured`). Vakten mäter ramverkets egna klasser i sin egen CSS, inte bibliotekets.
// Appens bundler (Vite) tar CSS:en på riktigt, och `check:delbarhet` mäter den vägen.
const js = await build({
  entryPoints: [entryFil],
  bundle: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  platform: "browser",
  target: ["es2022"],
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".css": "empty" },
  logLevel: "error",
});
const skript = js.outputFiles[0].text;

// ⛔ dist skannas UTAN kommentarer, av samma skäl som i check-css-build: citerade
// klasser i ett filhuvud är inte vår kod och ska inte generera regler.
const distSkannad = path.join(arbetsmapp, "dist-skannad.js");
fs.writeFileSync(distSkannad, distUtanKommentarer(dist));
const cssRatt = (
  await postcss([tailwind()]).process(
    `@import "tailwindcss" source(none);\n@import "${tokensFil.replace(/\\/g, "/")}";\n@source "${distSkannad.replace(/\\/g, "/")}";\n@source "${entryFil.replace(/\\/g, "/")}";\n`,
    { from: path.join(arbetsmapp, "app.css") },
  )
).css;

// ⛔ Sidan laddas med `setContent` och har därför ingen adress att lösa `url("../fonts/...")` mot. I en riktig app
// skriver byggverktyget om sökvägen och kopierar ut filen (det mäter `check-scaffold`). Här bäddas SAMMA fil in som
// data-URL, så att `document.fonts.check` mäter det verkliga typsnittet och inte reservtypsnittet.
const fontData = fs.readFileSync(path.join(rot, "fonts", "glacial-indifference", "glacial-indifference-400.woff2")).toString("base64");
// ⛔ BRÖDTEXTENS TYPSNITT LADDAS OCKSÅ, INTE BARA MÄRKETS (#448). Tokenets `--font-sans` är 'Plus Jakarta Sans', -apple-system,
// BlinkMacSystemFont, sans-serif, och en app hämtar Plus Jakarta Sans med en `<link>` till Google Fonts (check-fonts). Den här sidan har
// ingen `<link>` och inget nät, så allt utom märket ritades i SYSTEMETS sans, och vilken det är bestämmer maskinen: Inter i en
// sandlåda, något helt annat på CI-löparen. Mätt 2026-10-25 på `9+` i kalenderns räknare (bold 9 px): 9,75 px bred här och 8,54 px
// i körning 181 på CI, och 66 av de 574 "mätt:"-raderna skilde sig mellan de två (bibliotekets flikrad 478 mot 498 px, namnrutan
// 254 mot 275 px). Kontrollen var grön på CI och röd här av samma kod. En mätning av en yta som ritas i ett typsnitt som inte är
// det som ritas i produktion är en mätning av maskinen. Därför bäddas samma typsnitt in som data-URL (den latinska delen av den
// variabla filen, OFL, licensen bredvid), och `oppna` stannar om det inte blev laddat.
const jakartaData = fs.readFileSync(path.join(rot, "scripts", "lib", "typsnitt", "plus-jakarta-sans", "plus-jakarta-sans-latin-wght.woff2")).toString("base64");
const jakartaFace = `@font-face{font-family:'Plus Jakarta Sans';font-style:normal;font-weight:200 800;font-display:block;src:url(data:font/woff2;base64,${jakartaData}) format('woff2');}`;
const cssMedMarke = cssRatt.replace(/url\(["']?[^)"']*glacial-indifference-400\.woff2["']?\)/g, `url(data:font/woff2;base64,${fontData})`);
// ⛔ MAPLIBRES EGEN CSS BÄDDAS IN, SOM I APPEN (0.229.1, cllp/lifehub.app#765). esbuild läser kartvyns CSS-import som tom (ovan), och då mätte avsnitt 52b
// kartans yta UTAN regeln som gjorde den 0 px i appen: `maplibre-gl.css` ger `.maplibregl-map` `position: relative` utanför alla lager, och den vinner över
// Tailwinds `absolute`. Vakten var grön genom felet. Filen läggs sist och utan lager, precis som Vite lägger kartvyns CSS-bit i appen. Saknas den är det ett fel.
const maplibreCss = path.join(rot, "node_modules", "maplibre-gl", "dist", "maplibre-gl.css");
if (!fs.existsSync(maplibreCss)) throw new Error(`check-skalyta: ${maplibreCss} saknas. Kartans yta hade mätts utan MapLibres egen CSS.`);
const css = cssMedMarke + "\n" + jakartaFace + "\n" + fs.readFileSync(maplibreCss, "utf8");
if (cssMedMarke === cssRatt && tokI < 0) throw new Error("check-skalyta: @font-face för Glacial Indifference hittades inte i den byggda CSS:en. Märket hade mätts i reservtypsnittet.");

// ⛔ APPEN STARTAR FÖRST NÄR TYPSNITTEN ÄR LADDADE (#448). Både data-URL-filerna ovan laddas asynkront, och en komponent som MÄTER sin
// text vid första ritningen (`Apprad` räknar hur många appknappar som ryms i `useLayoutEffect`) mätte då reservtypsnittet och
// räknade om aldrig, eftersom ingenting den observerar ändras när typsnittet kommer. Mätt: med systemets sans satt till DejaVu Sans
// visade apparaden 390 px en knapp och "Fler (5)", med Inter fyra knappar och "Fler (4)". Därför monteras appen i en funktion som körs
// efter `document.fonts.load`, och resultatet av mätningen beror inte längre på maskinens typsnitt.
/** @param {string} scen @param {string | null} [aktiv] Vilken grupp som är vald i `full`. @param {number} [manga] Så många extra grupper (och samtalsmeddelanden), så att en yta måste rulla (0.39.1). @returns {string} */
//
// ⛔ YTAN RITAS I TEXTSTORLEKEN MED FAKTORN 1 (cllp/lifehub.app#1350). Vakten jämför med SessionStudios mått i hela pixlar (rollernas
// storlekar, radhöjder, radernas höjd), och de gäller vid faktorn 1. CP 2026-12-15 valde större text än SessionStudio: förvalet Mellan
// är 1,15. Därför ritas sidan som `data-textstorlek` med det läge vars faktor är 1 (Liten), och ingen jämförelse här görs mot ett
// förval som med avsikt inte är SessionStudios. Att förvalet och Stor ryms vid 390 px, utan klipp, sidledsrullning eller en bottenrad
// som bryts, vaktar `textstorlek-montage --vakt` (i `check:textstorlek`), och att rollerna följer valet `check-textstorlek`.
const TEXTSTORLEK_HTML = TEXTSKALA_EN ? ` ${TEXTSTORLEK_ATTRIBUT}="${TEXTSKALA_EN}"` : "";
const sida = (scen, aktiv = null, manga = 0) =>
  `<!doctype html><html lang="sv"${TEXTSTORLEK_HTML}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body class="bg-canvas text-ink font-sans"><div id="root"></div><script>window.__skal=${JSON.stringify(scen)};window.__aktiv=${JSON.stringify(aktiv)};window.__manga=${manga};</script><script>window.__start=function(){${skript.replace(/<\/script>/g, "<\\/script>")}};Promise.all([document.fonts.load('400 16px "Plus Jakarta Sans"'),document.fonts.load('400 16px "Glacial Indifference"')]).then(function(){window.__start()},function(){window.__start()});</script></body></html>`;

const { browser, varifran } = await startaWebblasare();

/** @type {string[]} */
const brott = [];
/** @type {string[]} */
const matt = [];
let mattningar = 0;

/** @param {boolean} ok @param {string} text */
function krav(ok, text) {
  mattningar += 1;
  if (!ok) brott.push(text);
}

/**
 * @param {string} scen @param {{ width: number, height: number }} viewport @param {string} [tema] @param {number} [skala] @param {string | null} [aktiv] @param {number} [manga] @param {{ kontext?: object, init?: string, sakert?: boolean }} [extra]
 */
async function oppna(scen, viewport, tema = standardtema, skala = 1, aktiv = null, manga = 0, extra = {}) {
  // `extra` (0.106.0, avsnitt 47): `kontext` läggs till kontextens val (telefonens användaragent, pekskärm), och `init` körs före sidan.
  const context = await browser.newContext({ viewport, deviceScaleFactor: skala, .../** @type {any} */ (extra).kontext });
  if (/** @type {any} */ (extra).init) await context.addInitScript(/** @type {any} */ (extra).init);
  const page = await context.newPage();
  // 0.31.2: en kort tidsgräns, så att ett saknat element (röd mot en äldre dist) blir ett brott och inte 30 sekunders väntan.
  page.setDefaultTimeout(4000);
  // ⛔ Laddningen har en egen gräns (cllp/lifehub.app#880): 4 s är till för ett element som saknas, men gällde också setContent/goto, och på den egna runnern där flera jobb delar CPU föll en laddning på det (körning 44197961443).
  page.setDefaultNavigationTimeout(30_000);
  const fel = /** @type {string[]} */ ([]);
  page.on("pageerror", (e) => fel.push(e.message));
  await page.emulateMedia({ colorScheme: tema === "dark" ? "dark" : "light" });
  // ⛔ Chattens scen har en fast klocka, samma dag som scenens meddelanden (2026-10-06 från 09:00). Utan den stod det "I går"
  // eller ett annat datum i bilderna beroende på när de togs, och de gick inte att återskapa (granskningen av PR 286).
  // Rörelse av, också: en puls eller en övergång mitt i en bild gör att samma scen ger en annan bild.
  if (scen === "chattnatt" || scen === "chattinfo" || scen === "chattmer" || scen === "amnen" || scen.startsWith("chattsidled") || scen.startsWith("chatt0106")) {
    await page.clock.setFixedTime(new Date(2026, 9, 6, 22, 0));
    await page.emulateMedia({ reducedMotion: "reduce" });
  }
  // `sakert` (0.106.0, avsnitt 47 (6)): sidan står på en https-adress i stället för about:blank, så att webbläsaren räknar den som
  // säker och släpper in urklippet. Allt på sidan är inbäddat, så adressen hämtar ingenting.
  if (/** @type {any} */ (extra).sakert) {
    await page.route("https://skalyta.invalid/", (r) => r.fulfill({ status: 200, contentType: "text/html", body: sida(scen, aktiv, manga) }));
    await page.goto("https://skalyta.invalid/");
  } else {
    await page.setContent(sida(scen, aktiv, manga));
  }
  await page.waitForFunction("window.__redo === true", null, { timeout: 5000 }).catch(() => {});
  if (fel.length) throw new Error(`sidan "${scen}" kastade: ${fel[0]}`);
  // ⛔ Typsnittet ska vara LADDAT innan något mäts, annars mäts reservtypsnittet (tomt underlag): `font-display: block` och en
  // `load` som väntar in filen. Fail-closed (#448): saknas ytan i sidan, eller laddades filen inte, är det ett fel och inte en mätning.
  const jakarta = await page.evaluate(async () => {
    await document.fonts.load('400 16px "Plus Jakarta Sans"');
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.family.replace(/["']/g, "") === "Plus Jakarta Sans").map((f) => f.status);
  });
  if (jakarta.length !== 1 || jakarta[0] !== "loaded") throw new Error(`sidan "${scen}": Plus Jakarta Sans är inte laddat (${JSON.stringify(jakarta)}). Brödtexten hade mätts i maskinens reservtypsnitt.`);
  return { page, context };
}

/**
 * Horisontella linjer i ett element: varje underelement med en synlig ovan- eller
 * underkant som är minst 60 procent så bred som behållaren.
 * @param {import("playwright").Page} page @param {string} valjare
 * @returns {Promise<number[]>} y-lägen, sorterade och utan dubbletter inom 1 px.
 */
async function linjer(page, valjare) {
  return page.evaluate((v) => {
    const behallare = /** @type {HTMLElement} */ (document.querySelector(v));
    const b = behallare.getBoundingClientRect();
    /** @type {number[]} */
    const ys = [];
    /** @param {string} c */
    const synlig = (c) => !/rgba?\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(c) && c !== "transparent";
    for (const el of behallare.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width < b.width * 0.6) continue;
      const cs = getComputedStyle(el);
      if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none" && synlig(cs.borderTopColor)) ys.push(Math.round(r.top));
      if (parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== "none" && synlig(cs.borderBottomColor)) ys.push(Math.round(r.bottom));
    }
    return [...new Set(ys)].sort((a, c) => a - c);
  }, valjare);
}

/** Skriver ut mätningarna och brotten och avslutar. Samma för hela körningen och för `--bara-chatt`. */
function avsluta() {
  for (const rad of matt) console.log(`  mätt: ${rad}`);
  if (brott.length > 0) {
    console.error(`\ncheck-skalyta: ${brott.length} brott av ${mattningar} kontroller (${varifran})\n`);
    for (const b of brott) console.error(`  ${b}`);
    process.exit(1);
  }
  console.log(`\ncheck-skalyta: ${mattningar} kontroller, inga brott (${varifran})`);
}

// ══ 29g. CHATTENS NATTSKIVA VID 390 OCH 1280 PX (#273 och chattanalysen) ═══════════════════════════════════════════════════
// En funktion och inte ett block i flödet, så att `--bara-chatt` kan köra den ensam under arbetet. Hela körningen kör den också,
// efter 29f. Scenen är `chattnatt` (skalyta-entry.jsx), med samtalet valt ur `window.__aktiv`. Delarna, en per etapp:
//   (1) MARKDOWN OCH AGENTENS STATUS (#273): i agentsamtalet bär agentens svar fet text, kursiv, en punktlista med minst två
//       rader och en klickbar https-länk, och inga råa `**`; raden "Agenten tänker" står i loggen under sista bubblan, med
//       ikonen och tre punkter, och inom loggens bredd.
//   (2) VISA ÄLDRE OCH 50+: i listan bär samtalet med 120 olästa märket "50+"; i samtalet står "Visa äldre" överst i loggen med
//       44 px träffyta, och ett klick lägger 50 meddelanden till ovanför UTAN att det man läste flyttar sig (högst 2 px), och
//       knappen står kvar eftersom det finns fler.
//   (3) REAKTIONER: i gruppchatten står chippen under bubblan med antal (golv: 3 chips), varje chip och "Reagera" har minst 44 px
//       träffyta, väljaren öppnas med sex knappar om 44 px helt inom fönstret, och Escape stänger den med fokus kvar på Reagera.
//   (4) OMNÄMNANDEN: "@" i gruppchattens skrivfält öppnar listan ovanför fältet med minst 4 förslag (personer, agenten, alla),
//       varje rad minst 44 px och helt inom fönstret; Enter skriver namnet i fältet och stänger listan.
//   (5) CITAT OCH SÖK: i det privata samtalet ger "Svara med citat" (44 px) en rad ovanför skrivfältet med "Svarar på Bo Lind"
//       och ett kryss på 44 px; det skickade svaret bär citatet ovanför bubblan, inom loggens bredd. "Sök i samtalet" (44 px) öppnar
//       en rad under huvudet; "fakturan" ger "1 av 1" och den aktuella bubblan markerad och synlig i loggen.
//   (6) FÄSTA: under gruppchattens huvud står "1 fästa" (44 px), som fälls ut till det fästa meddelandet med namn och utdrag och
//       Lossa (44 px); knappen vid det fästa meddelandet är tryckt och har 44 px träffyta.
//   (7) LÄNK SOM KORT: länken till appens post står som ett kort under bubblan, minst 44 px högt, inom loggen, med appens titel
//       och undertitel; länken i texten står kvar.
//   (8) SKRIVFÄLTET (CP:s förebild): ett rundat fält (rundning minst 20 px) med platstexten "Fråga agenten", och inne i fältets
//       högra del ljudvågen med 44 px träffyta. Ett tryck spelar in: raden "Spelar in" syns, stopp och ljudvåg är 44 px och ligger
//       i fältet; ett andra tryck skriver ut, och texten står i fältet, oskickad. Plus ritas inte förrän bilagemodulen finns.
// Ingen horisontell överflödning någonstans. Golv per del står vid kraven.
async function chattensNattskiva() {
  for (const vp of chattbredder) {
    const over = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    // ── (1) markdown och agentens status ──────────────────────────────────────────────────────────────────────────────
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "agent");
      const namn = `chatt (1) agentsamtalet ${vp.width}`;
      try {
        await page.waitForSelector('[data-ops-samtal="agent"] [data-meddelande]', { timeout: 4000 });
        await page.waitForTimeout(200);
        const m = await page.evaluate(() => {
          const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
          const logg = /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="agent"] [role=log]'));
          const bubblor = [...logg.querySelectorAll("[data-bubbla]")];
          const svar = bubblor.find((x) => x.querySelector("strong"));
          const status = logg.querySelector("[data-agentstatus]");
          return {
            bubblor: bubblor.length,
            fet: svar?.querySelector("strong")?.textContent ?? null,
            kursiv: svar?.querySelector("em")?.textContent ?? null,
            listrader: svar ? svar.querySelectorAll("li").length : 0,
            lank: svar?.querySelector("a")?.getAttribute("href") ?? null,
            ratecken: bubblor.some((x) => (x.textContent || "").includes("**")),
            status: status ? { slag: status.getAttribute("data-agentstatus"), text: (status.textContent || "").trim(), roll: status.getAttribute("role"), punkter: status.querySelectorAll("[aria-hidden] > span").length, underSista: b(status).top >= b(bubblor[bubblor.length - 1]).bottom - 0.5, inom: b(status).right <= b(logg).right + 0.5 && b(status).left >= b(logg).left - 0.5 } : null,
          };
        });
        matt.push(`${namn}: ${JSON.stringify(m)}`);
        krav(m.bubblor >= 3, `${namn}: ${m.bubblor} bubblor, väntat minst 3. Golv.`);
        krav(m.fet === "Två fakturor" && m.kursiv === "Bokio", `${namn}: agentens svar ska bära fet text och kursiv (fet "${m.fet}", kursiv "${m.kursiv}").`);
        krav(m.listrader >= 2, `${namn}: punktlistan har ${m.listrader} rader, väntat minst 2.`);
        krav(m.lank === "https://exempel.se/fakturor", `${namn}: länken i svaret är ${JSON.stringify(m.lank)}, väntat en klickbar https-adress.`);
        krav(!m.ratecken, `${namn}: en bubbla visar råa ** (#273).`);
        krav(m.status !== null && m.status.slag === "tanker" && m.status.text.startsWith("Agenten tänker") && m.status.roll === "status", `${namn}: raden "Agenten tänker" saknas eller är fel (${JSON.stringify(m.status)}).`);
        krav(m.status !== null && m.status.punkter === 3 && m.status.underSista && m.status.inom, `${namn}: statusraden ska stå under sista bubblan, inom loggen, med tre punkter (${JSON.stringify(m.status)}).`);
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-1-markdown-status-${vp.width}.png`) });
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // ── (3) reaktioner ────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "grupp");
      const namn = `chatt (3) reaktioner ${vp.width}`;
      try {
        await page.waitForSelector("[data-ops-samtal] [data-reaktion]", { timeout: 6000 });
        await page.waitForTimeout(200);
        const chips = await page.evaluate(() => [...document.querySelectorAll("[data-ops-samtal] [data-reaktion]")].map((c) => {
          const r = c.getBoundingClientRect();
          return { namn: c.getAttribute("aria-label"), w: r.width, h: r.height, tryckt: c.getAttribute("aria-pressed"), lucide: c.querySelectorAll("svg.lucide").length, emoji: /\p{Extended_Pictographic}/u.test(c.textContent || "") };
        }));
        // ⛔ 0.75.0: Lucide och inte enhetens emoji. Varje chip bär exakt en Lucide-svg och inget tecken ur emojiblocket.
        krav(chips.length > 0 && chips.every((c) => c.lucide === 1 && !c.emoji), `${namn}: ett chip saknar Lucide-ikonen eller bär en emoji (${JSON.stringify(chips)}).`);
        matt.push(`${namn}: chips ${JSON.stringify(chips)}`);
        krav(chips.length >= 3, `${namn}: ${chips.length} chips, väntat minst 3. Golv.`);
        krav(chips.every((c) => c.w >= 43.5 && c.h >= 43.5), `${namn}: ett chip har mindre än 44 px träffyta (${JSON.stringify(chips)}).`);
        krav(chips.some((c) => c.namn === "Tummen upp, 2, du har reagerat" && c.tryckt === "true"), `${namn}: Annas egen reaktion ska vara tryckt och säga det (${JSON.stringify(chips)}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-3-reaktioner-chips-${vp.width}.png`) });
        const rad = page.locator("[data-ops-samtal] [data-meddelande]").filter({ has: page.locator("[data-reaktion]") }).last();
        // ⛔ 0.106.0 (#386 skiva 6): på telefon står reaktionerna överst i meddelandets Mer-meny, inte bakom en lös Reagera.
        const telefon = vp.width < 768;
        await rad.hover();
        const knapp = telefon ? rad.locator("[data-mer] button") : rad.locator("[data-reagera]");
        const kb = await knapp.boundingBox();
        krav(!!kb && kb.width >= 43.5 && kb.height >= 43.5, `${namn}: ${telefon ? "Mer" : "Reagera"} har ${kb?.width}x${kb?.height} px, väntat 44x44.`);
        await knapp.focus();
        await page.keyboard.press("Enter");
        const valjare = telefon ? "[data-mer-reaktioner]" : "[data-reaktionsvaljare]";
        await page.waitForSelector(valjare, { timeout: 3000 });
        const val = await page.evaluate((valjare) => {
          const v = /** @type {HTMLElement} */ (document.querySelector(valjare));
          const kn = [...v.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
          const ikoner = [...v.querySelectorAll("button")].filter((b) => b.querySelectorAll("svg.lucide").length === 1).length;
          return { antal: kn.length, ikoner, emoji: /\p{Extended_Pictographic}/u.test(v.textContent || ""), minst: Math.min(...kn.map((r) => Math.min(r.width, r.height))), inom: kn.every((r) => r.left >= 0 && r.right <= window.innerWidth && r.top >= 0), fokus: document.activeElement?.getAttribute("data-valj-reaktion") ?? null };
        }, valjare);
        matt.push(`${namn}: väljaren ${JSON.stringify(val)}`);
        krav(val.ikoner === 6 && !val.emoji, `${namn}: väljaren ska rita sex Lucide-ikoner och ingen emoji (${JSON.stringify(val)}).`);
        krav(val.antal === 6 && val.minst >= 43.5 && val.inom, `${namn}: väljaren ska ha sex knappar om 44 px inom fönstret (${JSON.stringify(val)}).`);
        // På telefon tar menyns första post fokus (`OpsAtgardsblad`), och reaktionerna nås med Tab.
        if (!telefon) krav(val.fokus === "tumme", `${namn}: fokus ska stå på första reaktionen när väljaren öppnats (${val.fokus}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-3-reaktioner-valjare-${vp.width}.png`) });
        await page.keyboard.press("Escape");
        await page.waitForTimeout(100);
        const efter = await page.evaluate((telefon) => ({ oppen: Boolean(document.querySelector(telefon ? "[data-mer-reaktioner]" : "[data-reaktionsvaljare]")), fokus: telefon ? Boolean(document.activeElement?.closest("[data-mer]")) : document.activeElement?.hasAttribute("data-reagera") ?? false }), telefon);
        krav(!efter.oppen && efter.fokus, `${namn}: Escape ska stänga väljaren och lämna fokus på ${telefon ? "Mer" : "Reagera"} (${JSON.stringify(efter)}).`);
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // ── (4) omnämnanden ───────────────────────────────────────────────────────────────────────────────────────────────
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "grupp");
      const namn = `chatt (4) omnämnanden ${vp.width}`;
      try {
        const ruta = page.locator("[data-ops-samtal] textarea");
        await ruta.waitFor({ timeout: 6000 });
        await ruta.click();
        await page.keyboard.type("Kan @");
        await page.waitForSelector("[data-omnamnande]", { timeout: 3000 });
        const l = await page.evaluate(() => {
          const lista = /** @type {HTMLElement} */ (document.querySelector("[data-omnamnande]"));
          const ruta = /** @type {HTMLElement} */ (document.querySelector("[data-ops-samtal] textarea"));
          const rader = [...lista.querySelectorAll("[role=option]")].map((o) => { const r = o.getBoundingClientRect(); return { text: (o.textContent || "").trim(), h: r.height, inom: r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 }; });
          return { rader, ovanfor: lista.getBoundingClientRect().bottom <= ruta.getBoundingClientRect().top + 0.5 };
        });
        matt.push(`${namn}: ${JSON.stringify(l)}`);
        krav(l.rader.length >= 4, `${namn}: ${l.rader.length} förslag, väntat minst 4 (Bo, Cecilia, agenten, alla). Golv.`);
        krav(l.rader.every((r) => r.h >= 43.5 && r.inom) && l.ovanfor, `${namn}: förslagen ska vara 44 px höga, inom fönstret och ovanför fältet (${JSON.stringify(l)}).`);
        krav(l.rader.some((r) => r.text.includes("Ops-agenten")) && l.rader.some((r) => r.text === "alla") && !l.rader.some((r) => r.text.includes("Anna")), `${namn}: agenten och alla ska finnas, en själv inte (${JSON.stringify(l.rader.map((r) => r.text))}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-4-omnamnanden-${vp.width}.png`) });
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        const efter = await page.evaluate(() => ({ text: /** @type {HTMLTextAreaElement} */ (document.querySelector("[data-ops-samtal] textarea")).value, oppen: Boolean(document.querySelector("[data-omnamnande]")) }));
        krav(efter.text === "Kan @Cecilia Berg " && !efter.oppen, `${namn}: Enter ska skriva det valda namnet och stänga listan (${JSON.stringify(efter)}).`);
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // ── (5) citat och sök ─────────────────────────────────────────────────────────────────────────────────────────────
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "privat");
      const namn = `chatt (5) citat och sök ${vp.width}`;
      try {
        // ⛔ 0.106.0 (#386 skiva 6): på telefon nås Svara med citat genom meddelandets Mer-meny.
        const telefon = vp.width < 768;
        await page.waitForSelector(telefon ? '[data-ops-samtal="personer"] [data-mer]' : '[data-ops-samtal="personer"] [data-citera]', { timeout: 6000 });
        const rad = page.locator('[data-ops-samtal="personer"] [data-meddelande="annans"]').first();
        await rad.hover();
        const citeraKnapp = telefon ? rad.locator("[data-mer] button") : rad.locator("[data-citera]");
        const kb = await citeraKnapp.boundingBox();
        krav(!!kb && kb.width >= 43.5 && kb.height >= 43.5, `${namn}: ${telefon ? "Mer" : "Svara med citat"} har ${kb?.width}x${kb?.height} px, väntat 44x44.`);
        await citeraKnapp.click();
        if (telefon) await page.locator("[role=menu] [role=menuitem]", { hasText: "Svara med citat" }).click();
        const strip = await page.evaluate(() => {
          const el = /** @type {HTMLElement} */ (document.querySelector("[data-svarar-pa]"));
          const form = /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="personer"] form'));
          const kryss = /** @type {HTMLElement} */ (el.querySelector("button"));
          return { text: (el.textContent || "").trim(), ovanfor: el.getBoundingClientRect().bottom <= form.getBoundingClientRect().top + 0.5, kryss: kryss.getBoundingClientRect().height, fokus: document.activeElement?.tagName };
        });
        matt.push(`${namn}: raden ${JSON.stringify(strip)}`);
        // ⛔ Granskningen av PR 286, MÅSTE 5: utdraget visar inte markdownens tecken. Meddelandet har **fakturan**.
        krav(!/[*`]/.test(strip.text) && strip.text.includes("titta på fakturan"), `${namn}: raden ovanför fältet visar markdownens tecken (${strip.text}).`);
        krav(strip.text.startsWith("Svarar på Bo Lind") && strip.ovanfor && strip.kryss >= 43.5 && strip.fokus === "TEXTAREA", `${namn}: raden ovanför fältet är fel (${JSON.stringify(strip)}).`);
        await page.keyboard.type("Ja, i eftermiddag.");
        await page.keyboard.press("Enter");
        await page.waitForSelector('[data-ops-samtal="personer"] [data-citat]', { timeout: 4000 });
        const citat = await page.evaluate(() => {
          const c = /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="personer"] [data-citat]'));
          const l = /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="personer"] [role=log]'));
          const bubbla = /** @type {HTMLElement} */ (c.parentElement?.querySelector("[data-bubbla]"));
          return { text: (c.textContent || "").trim(), ovanforBubbla: c.getBoundingClientRect().bottom <= bubbla.getBoundingClientRect().top + 0.5, inom: c.getBoundingClientRect().right <= l.getBoundingClientRect().right + 0.5 && c.getBoundingClientRect().left >= l.getBoundingClientRect().left - 0.5 };
        });
        matt.push(`${namn}: citatet ${JSON.stringify(citat)}`);
        krav(!/[*`]/.test(citat.text) && citat.text.includes("titta på fakturan"), `${namn}: citatet visar markdownens tecken (${citat.text}).`);
        krav(citat.text.startsWith("Bo Lind: Hej Anna!") && citat.ovanforBubbla && citat.inom, `${namn}: citatet ska stå ovanför svaret och inom loggen (${JSON.stringify(citat)}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-5-citat-${vp.width}.png`) });
        // (cllp/lifehub.app#1468) På telefon är samtalet ett detaljläge: Sök i samtalet är en av de två åtgärderna i skalets smala rad, inte i samtalets
        // egen rubrikrad. Samma krav på 44 px träffyta, samma sökning.
        const sokKnapp = page.locator(telefon ? '[data-ops-detaljrad] [data-ops-detalj-atgard][aria-label="Sök i samtalet"]' : "[data-sok-samtal]");
        const sk = await sokKnapp.boundingBox();
        krav(!!sk && sk.width >= 43.5 && sk.height >= 43.5, `${namn}: Sök i samtalet har ${sk?.width}x${sk?.height} px.`);
        await sokKnapp.click();
        await page.keyboard.type("fakturan");
        await page.waitForTimeout(200);
        const sok = await page.evaluate(() => {
          const a = /** @type {HTMLElement | null} */ (document.querySelector('[data-traff="aktuell"]'));
          const l = /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="personer"] [role=log]'));
          const r = a?.getBoundingClientRect();
          const lr = l.getBoundingClientRect();
          return { plats: document.querySelector("[data-sok-plats]")?.textContent ?? null, synlig: !!r && r.top >= lr.top - 0.5 && r.bottom <= lr.bottom + 0.5, kontur: a ? getComputedStyle(a).outlineStyle : null };
        });
        matt.push(`${namn}: sök ${JSON.stringify(sok)}`);
        krav(sok.plats === "1 av 1" && sok.synlig && sok.kontur !== "none", `${namn}: sökningen ska ge 1 av 1 med den aktuella markerad och synlig (${JSON.stringify(sok)}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-5-sok-${vp.width}.png`) });
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // ── (6) fästa ─────────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "grupp");
      const namn = `chatt (6) fästa ${vp.width}`;
      try {
        await page.waitForSelector("[data-fasta-knapp]", { timeout: 6000 });
        const fk = await page.locator("[data-fasta-knapp]").boundingBox();
        await page.locator("[data-fasta-knapp]").click();
        await page.waitForSelector("[data-fastad]", { timeout: 3000 });
        await page.waitForTimeout(150);
        const m = await page.evaluate(() => {
          const poster = [...document.querySelectorAll("[data-fastad]")].map((p) => ({ text: (p.textContent || "").trim(), lossa: p.querySelector("button")?.getBoundingClientRect().height ?? 0 }));
          const tryckt = [...document.querySelectorAll("[data-fast]")].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height }; });
          return { poster, tryckt };
        });
        matt.push(`${namn}: knappen ${JSON.stringify(fk)}, ${JSON.stringify(m)}`);
        krav(!!fk && fk.height >= 43.5, `${namn}: "1 fästa" har ${fk?.height} px höjd, väntat 44.`);
        // ⛔ Meddelandet har **fredag**: fästraden visar texten, inte stjärnorna (granskningen av PR 286, MÅSTE 5).
        krav(m.poster.length === 1 && !/[*`]/.test(m.poster[0].text) && m.poster[0].text.includes("till fredag"), `${namn}: fästraden visar markdownens tecken (${m.poster[0]?.text}).`);
        krav(m.poster.length === 1 && m.poster[0].text.startsWith("Cecilia Berg: Hej alla") && m.poster[0].lossa >= 43.5, `${namn}: det fästa meddelandet ska stå med namn, utdrag och Lossa på 44 px (${JSON.stringify(m.poster)}). Golv: 1.`);
        krav(m.tryckt.length === 1 && m.tryckt[0].w >= 43.5 && m.tryckt[0].h >= 43.5, `${namn}: knappen vid det fästa meddelandet ska vara tryckt med 44 px (${JSON.stringify(m.tryckt)}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-6-fasta-${vp.width}.png`) });
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // ── (7) länk som kort ─────────────────────────────────────────────────────────────────────────────────────────────
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "grupp");
      const namn = `chatt (7) postkort ${vp.width}`;
      try {
        await page.waitForSelector("[data-postkort]", { timeout: 6000 });
        await page.locator("[data-postkort]").scrollIntoViewIfNeeded();
        const k = await page.evaluate(() => {
          const kort = [...document.querySelectorAll("[data-postkort]")];
          const l = /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="grupp"] [role=log]'));
          return kort.map((x) => {
            const r = x.getBoundingClientRect();
            const bubbla = /** @type {HTMLElement} */ (x.closest("[data-meddelande]")?.querySelector("[data-bubbla]"));
            return { text: (x.textContent || "").trim(), h: r.height, inom: r.left >= l.getBoundingClientRect().left - 0.5 && r.right <= l.getBoundingClientRect().right + 0.5, under: r.top >= bubbla.getBoundingClientRect().bottom - 0.5, lankKvar: Boolean(bubbla.querySelector(`a[href="${x.getAttribute("data-postkort")}"]`)) };
          });
        });
        matt.push(`${namn}: ${JSON.stringify(k)}`);
        krav(k.length === 1, `${namn}: ${k.length} kort, väntat 1. Golv.`);
        krav(k.every((x) => x.text === "Moms augusti (#464)Ärende, öppet" && x.h >= 43.5 && x.inom && x.under && !x.lankKvar), `${namn}: kortet ska stå under bubblan, inom loggen, 44 px högt, med appens titel, och länken INTE stå i texten (0.196.0, cllp/ops-framework#527: förut stod den kvar, samma sak två gånger) (${JSON.stringify(k)}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-7-postkort-${vp.width}.png`) });
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // ── (8) skrivfältet ───────────────────────────────────────────────────────────────────────────────────────────────
    // ⛔ ÄNDRAT 0.230.0 (#602, CP 2026-11-15): chattens mikrofon är borta, TALK är den enda röstknappen. Fram till 0.229.4 mätte avsnittet
    // ljudvågen i fältet och TALK:s yta i fältets plats. Nu: fältet är rundat med sin platstext, ingen mikrofon och ingen röstyta, varje
    // knapp i fältet är minst 44 px och står inne i det, och sidan rullar inte i sidled. TALK till fältet mäts i avsnitt 45.
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "agent");
      const namn = `chatt (8) skrivfältet ${vp.width}`;
      try {
        await page.waitForSelector('[data-ops-samtal="agent"] [data-skrivruta] textarea', { timeout: 6000 });
        const vila = await page.evaluate(() => {
          const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
          const ruta = /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="agent"] [data-skrivruta]'));
          return {
            radie: parseFloat(getComputedStyle(ruta).borderTopLeftRadius),
            plats: /** @type {HTMLTextAreaElement} */ (ruta.querySelector("textarea")).placeholder,
            knappar: [...ruta.querySelectorAll("button")].map((k) => ({ namn: k.getAttribute("aria-label"), w: b(k).width, h: b(k).height, iFaltet: b(k).right <= b(ruta).right + 0.5 && b(k).left >= b(ruta).left - 0.5 })),
            mikrofoner: document.querySelectorAll('[data-ops-samtal="agent"] [data-mikrofon], [data-ops-samtal="agent"] [data-rostyta]').length,
            plus: Boolean(document.querySelector('[data-ops-samtal="agent"] [data-plus]')),
          };
        });
        matt.push(`${namn}: ${JSON.stringify(vila)}`);
        krav(vila.radie >= 20 && vila.plats === "Fråga agenten", `${namn}: fältet ska vara rundat med platstexten "Fråga agenten" (${JSON.stringify(vila)}).`);
        krav(vila.mikrofoner === 0 && !vila.knappar.some((k) => k.namn === "Prata in"), `${namn}: ingen mikrofon i chattens skrivfält, TALK är den enda röstknappen (${JSON.stringify(vila.knappar)}).`);
        krav(vila.knappar.every((k) => k.w >= 43.5 && k.h >= 43.5 && k.iFaltet), `${namn}: varje knapp i fältet ska vara minst 44 px och stå inne i det (${JSON.stringify(vila.knappar)}).`);
        krav(!vila.plus, `${namn}: plus ritas inte förrän bilagemodulen finns.`);
        // ⛔ (0.232.0) Mikrofonen i fältet hör till skalets TALK. Scenen har inget TALK, så varken utan eller (0.233.0, mikrofonen står i
        // varje fält) med fokus i fältet står någon mikrofon där: en knapp utan någon som lyssnar hade varit död. Med TALK mäts den i avsnitt 45.
        const utanFokus = await page.evaluate(() => document.querySelectorAll('[data-ops-samtal="agent"] [data-skrivruta] [data-falt-talk]').length);
        await page.locator('[data-ops-samtal="agent"] [data-skrivruta] textarea').focus();
        const medFokus = await page.evaluate(() => document.querySelectorAll('[data-ops-samtal="agent"] [data-skrivruta] [data-falt-talk]').length);
        krav(utanFokus === 0 && medFokus === 0, `${namn}: utan TALK i skalet står ${utanFokus} mikrofoner i fältet utan fokus och ${medFokus} med, väntat 0.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-8-skrivfalt-${vp.width}.png`) });
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // ── (2) Visa äldre och 50+ ───────────────────────────────────────────────────────────────────────────────────────
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "ingen");
      const namn = `chatt (2) listan ${vp.width}`;
      try {
        await page.waitForSelector("[data-samtalsrad]", { timeout: 6000 });
        await page.waitForTimeout(200);
        const marken = await page.evaluate(() => [...document.querySelectorAll("[data-samtalsrad]")].map((r) => ({ text: (r.textContent || "").trim().slice(0, 40), marke: (r.querySelector("[data-ops-count-badge] [aria-hidden]")?.textContent || "").trim() })));
        matt.push(`${namn}: ${JSON.stringify(marken)}`);
        krav(marken.length >= 3, `${namn}: ${marken.length} rader, väntat minst 3. Golv.`);
        krav(marken.some((m) => m.text.includes("Cecilia Berg") && m.marke === "50+"), `${namn}: samtalet med 120 olästa ska bära "50+" (${JSON.stringify(marken)}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-2-lista-50plus-${vp.width}.png`) });
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    {
      const { page, context } = await oppna("chattnatt", vp, standardtema, 1, "aldre");
      const namn = `chatt (2) visa äldre ${vp.width}`;
      try {
        await page.waitForSelector("[data-ops-samtal] [data-visa-aldre]", { timeout: 6000 });
        const logg = page.locator("[data-ops-samtal] [role=log]");
        await logg.evaluate((el) => { el.scrollTop = 0; });
        await page.waitForTimeout(150);
        const fore = await page.evaluate(() => {
          const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
          const l = /** @type {HTMLElement} */ (document.querySelector("[data-ops-samtal] [role=log]"));
          const knapp = /** @type {HTMLElement} */ (l.querySelector("[data-visa-aldre]"));
          const forsta = /** @type {HTMLElement} */ (l.querySelector("[data-bubbla]"));
          return { bubblor: l.querySelectorAll("[data-bubbla]").length, knapp: { h: b(knapp).height, overForsta: b(knapp).bottom <= b(forsta).top + 0.5, text: (knapp.textContent || "").trim() }, forstaText: forsta.textContent, forstaY: b(forsta).top };
        });
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-2-visa-aldre-${vp.width}.png`) });
        await page.locator("[data-ops-samtal] [data-visa-aldre]").click();
        await page.waitForFunction((n) => document.querySelectorAll("[data-ops-samtal] [data-bubbla]").length > n, fore.bubblor, { timeout: 4000 });
        await page.waitForTimeout(200);
        const efter = await page.evaluate((text) => {
          const l = /** @type {HTMLElement} */ (document.querySelector("[data-ops-samtal] [role=log]"));
          const samma = [...l.querySelectorAll("[data-bubbla]")].find((x) => x.textContent === text);
          return { bubblor: l.querySelectorAll("[data-bubbla]").length, y: samma ? samma.getBoundingClientRect().top : null, knapp: Boolean(l.querySelector("[data-visa-aldre]")) };
        }, fore.forstaText);
        matt.push(`${namn}: före ${JSON.stringify(fore)}, efter ${JSON.stringify(efter)}`);
        krav(fore.bubblor === 50, `${namn}: ${fore.bubblor} bubblor före klicket, väntat 50 (sidan). Golv.`);
        krav(fore.knapp.text === "Visa äldre" && fore.knapp.h >= 43.5 && fore.knapp.overForsta, `${namn}: "Visa äldre" ska stå överst med 44 px träffyta (${JSON.stringify(fore.knapp)}).`);
        krav(efter.bubblor === 100, `${namn}: ${efter.bubblor} bubblor efter klicket, väntat 100.`);
        krav(efter.y !== null && Math.abs(efter.y - fore.forstaY) <= 2, `${namn}: meddelandet man läste flyttade sig från ${fore.forstaY} till ${efter.y} px när äldre lades in ovanför.`);
        krav(efter.knapp, `${namn}: knappen ska stå kvar, det finns 20 meddelanden till.`);
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // ── (9) bilaga i plusmenyn (#292) ─────────────────────────────────────────────────────────────────────────────────
    {
      const { page, context } = await oppna("chattbilaga", vp, standardtema, 1);
      const namn = `chatt (9) bilaga ${vp.width}`;
      try {
        await page.waitForSelector('[data-meddelande-bilaga="bild"]', { timeout: 6000 });
        await page.waitForSelector('[data-plus][data-kamera="ja"], [data-plus][data-kamera="nej"]', { timeout: 4000 });
        await page.locator("[data-plus]").click();
        // lifehub.app#1412: plusmenyn är snabbmenyn (dialogen med kolumnen till vänster), inte en egen lista.
        await page.waitForSelector('[data-snabbmeny="skapa"] [data-snabbmeny-post]', { timeout: 3000 });
        const m = await page.evaluate(() => {
          const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
          const meny = /** @type {HTMLElement} */ (document.querySelector('[data-snabbmeny="skapa"]'));
          const rader = [...meny.querySelectorAll("[data-snabbmeny-post]")].map((r) => ({ slag: r.getAttribute("data-snabbmeny-post"), h: b(r).height, text: (r.textContent || "").trim() }));
          const bild = /** @type {HTMLImageElement | null} */ (document.querySelector('[data-meddelande-bilaga="bild"] img'));
          return {
            rader,
            kamera: document.querySelector("[data-plus]")?.getAttribute("data-kamera") ?? null,
            bild: Boolean(bild && bild.getAttribute("src")?.startsWith("data:image/jpeg")),
            alt: bild?.alt ?? "",
            menyInom: b(meny).left >= -0.5 && b(meny).right <= window.innerWidth + 0.5 && b(meny).top >= -0.5,
          };
        });
        matt.push(`${namn}: ${JSON.stringify(m)}`);
        krav(m.bild, `${namn}: meddelandet ska visa bilagan som bild.`);
        krav(m.alt.includes("kvitto.jpg"), `${namn}: bildens alt-text ska bära filnamnet (${m.alt}).`);
        krav(m.rader.length >= 2, `${namn}: ${m.rader.length} rader i plusmenyn, väntat minst 2. Golv.`);
        krav(m.rader.some((r) => r.slag === "bild" && r.text === "Bifoga bild" && r.h >= 43.5) && m.rader.some((r) => r.slag === "fil" && r.text === "Välj fil" && r.h >= 43.5), `${namn}: Bifoga bild och Välj fil ska finnas, 44 px (${JSON.stringify(m.rader)}).`);
        const foto = m.rader.some((r) => r.slag === "foto");
        krav(foto === (m.kamera === "ja"), `${namn}: Ta foto ska finnas precis när en kamera räknats upp (kamera ${m.kamera}, foto ${foto}).`);
        krav(m.menyInom, `${namn}: menyn ska ligga inom fönstret.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-9-bilaga-${vp.width}.png`) });
        krav((await over(page)) <= 0, `${namn}: sidan flödar över ${await over(page)} px horisontellt.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}

// ══ CHATTINFO (0.80.0, #301) ═══════════════════════════════════════════════════════════════════════════════════════
// Bara med `--bara-chattinfo`. Hela `check-skalyta` kör den inte: den mäter en ny yta, och en röd bild i den långa
// kedjan hade blandats med de 29g-kontroller som redan har sitt hem. Körningen skriver skärmbilder när `--bilder` är satt.
async function chattinfoYta() {
  const vyer = [{ width: 390, height: 844 }, { width: 1024, height: 900 }];
  for (const vp of vyer) {
    const { page, context } = await oppna("chattinfo", vp);
    const namn = `chattinfo ${vp.width}`;
    try {
      await page.waitForSelector("[data-chattverktyg=info]", { timeout: 4000 });
      const huvud = await page.evaluate(() => {
        const knappar = [...document.querySelectorAll("[data-chattverktyg]")].map((e) => {
          const r = e.getBoundingClientRect();
          return { id: e.getAttribute("data-chattverktyg"), w: Math.round(r.width), h: Math.round(r.height), namn: e.getAttribute("aria-label") };
        });
        return { knappar };
      });
      matt.push(`${namn} huvud: ${JSON.stringify(huvud)}`);
      const vantar = ["mejl", "tyst", "sok", "info"];
      krav(huvud.knappar.map((k) => k.id).join(",") === vantar.join(","), `${namn}: verktygsraden är ${huvud.knappar.map((k) => k.id).join(",")}, väntat ${vantar.join(",")}.`);
      krav(huvud.knappar.every((k) => k.w >= 44 && k.h >= 44 && k.namn), `${namn}: varje knapp ska ha namn och minst 44 px (${JSON.stringify(huvud.knappar)}).`);
      await page.getByRole("button", { name: "Sök i samtalet" }).hover();
      await page.waitForTimeout(400);
      const tips = await page.evaluate(() => [...document.querySelectorAll("[data-radix-popper-content-wrapper]")].map((e) => (e.textContent || "").trim()));
      matt.push(`${namn} tooltip: ${JSON.stringify(tips)}`);
      krav(tips.some((t) => t.includes("Sök i samtalet")), `${namn}: tooltipen för Sök syntes inte (${JSON.stringify(tips)}).`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chattinfo-huvud-${vp.width}.png`) });
      await page.getByRole("button", { name: "Chattinfo" }).click();
      await page.waitForSelector("[data-chattinfo]");
      // Medlemmar först, samma flik som förebilden (67.webp) visar. Ett privat samtal: de två deltagarna, inte gruppens alla.
      const medlemmar = await page.evaluate(() => [...document.querySelectorAll("[data-chattinfo-medlem]")].map((e) => e.getAttribute("data-chattinfo-medlem")));
      matt.push(`${namn} medlemmar: ${JSON.stringify(medlemmar)}`);
      krav(medlemmar.length === 2, `${namn}: Medlemmar i ett privat samtal ska vara de två deltagarna (${JSON.stringify(medlemmar)}).`);
      await page.mouse.move(0, 0);
      await page.waitForTimeout(300);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chattinfo-medlemmar-${vp.width}.png`) });
      await page.getByRole("tab", { name: /^Bilder / }).click();
      await page.waitForSelector("[data-chattinfo-bild]");
      const lage = await page.evaluate(() => {
        const inre = document.querySelector("[data-chattinfo]");
        const panel = inre.parentElement;
        const logg = document.querySelector("[role=log]");
        const pr = panel.getBoundingClientRect();
        const lr = logg.getBoundingClientRect();
        const bilder = document.querySelector("[data-chattinfo-bild]");
        const antalBilder = document.querySelectorAll("[data-chattinfo-bild]").length;
        const iBubblan = document.querySelectorAll('[role=log] [data-meddelande-bilaga="bild"]').length;
        const stil = getComputedStyle(panel);
        return {
          panel: { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height), position: stil.position },
          logg: { x: Math.round(lr.x), w: Math.round(lr.width) },
          bild: Boolean(bilder),
          antalBilder,
          iBubblan,
          pdfIBilder: Boolean(bilder && bilder.textContent && bilder.textContent.includes("avtal.pdf")),
        };
      });
      matt.push(`${namn} bilder: ${JSON.stringify(lage)}`);
      krav(lage.bild && !lage.pdfIBilder, `${namn}: Bilder ska visa bilden och inte avtal.pdf (${JSON.stringify(lage)}).`);
      // Den nya bilden och den i 0.77.0-form, i panelen och i bubblorna (granskningen av PR 307).
      krav(lage.antalBilder === 2 && lage.iBubblan === 2, `${namn}: två bilder i Bilder och två i bubblorna, en av dem i 0.77.0-form (${JSON.stringify(lage)}).`);
      if (vp.width < 768) {
        krav(lage.panel.position === "absolute" && lage.panel.x <= lage.logg.x + 2 && lage.panel.w >= lage.logg.w - 2, `${namn}: på smal skärm ska panelen ligga över chatten (${JSON.stringify(lage)}).`);
      } else {
        krav(lage.panel.position === "static" && lage.panel.x >= lage.logg.x + lage.logg.w - 2, `${namn}: på bred skärm ska panelen ligga bredvid chatten (${JSON.stringify(lage)}).`);
      }
      // Pekaren bort och flikens färgövergång klar, annars fotograferas förra fliken mitt i sin övergång.
      await page.mouse.move(0, 0);
      await page.waitForTimeout(300);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chattinfo-bilder-${vp.width}.png`) });
      await page.getByRole("tab", { name: /^Dokument / }).click();
      await page.waitForSelector("[data-chattinfo-dokument]");
      await page.mouse.move(0, 0);
      await page.waitForTimeout(300);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chattinfo-dokument-${vp.width}.png`) });
      krav((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, `${namn}: sidan flödar över horisontellt.`);
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}

// ══ APPAR-HYLLAN OCH PLUSKNAPPEN (0.90.6) ════════════════════════════════════
// CP 2026-10-09: app-arket slutade vid bottenradens överkant men ritades ovanpå
// den upphöjda plusknappen och klippte den. Hyllan ska sitta på raden. Plusets
// överkant sticker upp över den kanten och ska träffas där, eftersom knappen bor
// i kromet. En hylla som flyttas upp så att den inte längre rör knappen är också
// röd: kanten ska gå under knappen, och knappen ska ligga över.
// Hela körningen kör funktionen också. `--bara-appar` kör bara den.
async function apparArkHylla() {
  const namn = "apparark (390 px)";
  const { page, context } = await oppna("apparark", { width: 390, height: 844 });
  try {
    await page.locator("[data-ops-bottenrad]").waitFor({ timeout: 4000 });
    const plusAntal = await page.locator("[data-ops-bottenrad] button[aria-label='Skapa']").count();
    krav(plusAntal === 1, `${namn}: ${plusAntal} plusknappar i bottenraden, väntat 1. Scenen saknar fasta eller skapa, och då finns ingen upphöjd knapp att mäta.`);
    await page.locator("[data-ops-bottenrad]").getByRole("button", { name: "Verktyg" }).click();
    await page.waitForSelector("[data-appar-ark]");
    const lage = await page.evaluate(() => {
      const ark = document.querySelector("[data-appar-ark]");
      const nav = document.querySelector("[data-ops-bottenrad]");
      const rad = nav?.firstElementChild ?? null;
      const plus = nav?.querySelector("button[aria-label='Skapa']") ?? null;
      if (!(ark instanceof HTMLElement) || !(nav instanceof HTMLElement) || !(rad instanceof HTMLElement) || !(plus instanceof HTMLElement)) {
        return { saknas: true, ark: Boolean(ark), nav: Boolean(nav), rad: Boolean(rad), plus: Boolean(plus) };
      }
      const ar = ark.getBoundingClientRect();
      const rr = rad.getBoundingClientRect();
      const pr = plus.getBoundingClientRect();
      const zTal = (/** @type {Element} */ el) => {
        const n = Number(getComputedStyle(el).zIndex);
        return Number.isFinite(n) ? n : null;
      };
      const x = pr.left + pr.width / 2;
      const y = pr.top + 4;
      const el = document.elementFromPoint(x, y);
      let traff = "ingen";
      if (el instanceof Element) {
        traff = el.getAttribute("aria-label") || (el.closest("[data-appar-ark]") ? "arket" : el.tagName.toLowerCase());
      }
      return {
        saknas: false,
        arkBotten: ar.bottom,
        radTopp: rr.top,
        plusTopp: pr.top,
        navZ: zTal(nav),
        arkZ: zTal(ark),
        traffarPlus: Boolean(el && (el === plus || plus.contains(el))),
        traff,
        yIArket: y < ar.bottom && y > ar.top && x > ar.left && x < ar.right,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    krav(lage.saknas !== true, `${namn}: arket, raden eller pluset saknas efter att Verktyg öppnats (${JSON.stringify(lage)}).`);
    if (lage.saknas !== true) {
      matt.push(`${namn}: arkets underkant ${lage.arkBotten.toFixed(1)}, radens överkant ${lage.radTopp.toFixed(1)}, plusets överkant ${lage.plusTopp.toFixed(1)}, z rad ${lage.navZ} ark ${lage.arkZ}, träff ${lage.traff}`);
      krav(lage.arkBotten <= lage.radTopp + 1, `${namn}: arket slutar vid ${lage.arkBotten.toFixed(1)} och raden börjar vid ${lage.radTopp.toFixed(1)}. Hyllan ska sitta på raden, inte täcka den.`);
      krav(lage.plusTopp < lage.arkBotten - 4, `${namn}: plusets överkant ${lage.plusTopp.toFixed(1)} når inte in över arkets underkant ${lage.arkBotten.toFixed(1)}. Kanten ska gå under den upphöjda knappen.`);
      krav(lage.yIArket, `${namn}: mätpunkten på plusets överkant ligger utanför arkets ruta, så träffen säger inget om vem som ligger överst.`);
      krav(lage.navZ !== null && lage.arkZ !== null && lage.navZ > lage.arkZ, `${namn}: bottenradens z-index är ${lage.navZ} och arkets ${lage.arkZ}. Plusset bor i raden och kan bara ligga över hyllans kant när raden ligger över arket.`);
      krav(lage.traffarPlus, `${namn}: ett tryck på plusets överkant, inne i arkets ruta, träffar ${JSON.stringify(lage.traff)} och inte knappen. Arket klipper den upphöjda kanten.`);
      krav(lage.overflow <= 1, `${namn}: sidan flödar över i sidled, överskott ${lage.overflow}.`);
    }
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "apparark-390.png") });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// Samma scen som hyllan. Byt ordning ska gå att dra med en riktig pekare, och Klar
// ska lämna läget med listan i `groups.moduler` (window.__ordning i scenen).
async function apparArkOrdning() {
  const namn = "apparark ordning (390 px)";
  const { page, context } = await oppna("apparark", { width: 390, height: 844 });
  try {
    await page.locator("[data-ops-bottenrad]").waitFor({ timeout: 4000 });
    await page.locator("[data-ops-bottenrad]").getByRole("button", { name: "Verktyg" }).click();
    await page.waitForSelector("[data-appar-ark]");
    await page.getByRole("button", { name: "Byt ordning" }).click();
    const grepp = await page.locator("[data-ark-grepp]").count();
    krav(grepp >= 4, `${namn}: ${grepp} grepp, väntat minst 4 ikoner att ordna.`);
    const vicka = await page.locator("[data-ark-id='ekonomi'] .animate-vicka").count();
    krav(vicka === 1, `${namn}: ekonomis ikon vickar inte.`);
    const fore = await page.locator("[data-ark-id]").evaluateAll((els) => els.map((el) => el.getAttribute("data-ark-id")));
    const a = await page.locator("[data-ark-id='ekonomi'] [data-ark-grepp]").boundingBox();
    const b = await page.locator("[data-ark-id='bibliotek'] [data-ark-grepp]").boundingBox();
    krav(Boolean(a && b), `${namn}: greppen saknar ruta, draget kan inte mätas.`);
    if (a && b) {
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
      await page.mouse.up();
    }
    const efter = await page.locator("[data-ark-id]").evaluateAll((els) => els.map((el) => el.getAttribute("data-ark-id")));
    matt.push(`${namn}: före ${fore.join(",")} efter ${efter.join(",")}`);
    krav(efter[0] === "bibliotek" && efter[1] === "ekonomi", `${namn}: draget lämnade ${efter.join(",")}, väntat bibliotek före ekonomi.`);
    await page.getByRole("button", { name: "Klar" }).click();
    await page.getByRole("button", { name: "Byt ordning" }).waitFor({ timeout: 4000 });
    const sparad = await page.evaluate(() => /** @type {string[] | undefined} */ (window.__ordning));
    krav(Array.isArray(sparad) && sparad[0] === "bibliotek" && sparad[1] === "ekonomi", `${namn}: Klar sparade ${JSON.stringify(sparad)}, väntat bibliotek före ekonomi.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "apparark-ordning-390.png") });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 45. TALK TILL FÄLTET DÄR MARKÖREN STÅR (0.230.0, cllp/ops-framework#602) ═════════════════════════════════════════════════════════
// Fram till 0.229.4 mätte avsnittet ljudvågen i ett textfält (0.104.0, CP 2026-10-14, "TALK funktionen även här på skapa app"). CP
// 2026-11-15: en röstknapp, och den är TALK. 0.232.0 (CP 2026-11-16 från iPhone: "TALK KOmmer inte upp alls" med tangentbordet uppe, och
// "När man tryckte på ikonen tidigare i textfältet så visste man iallafall vilket fält som talk hanterade"): mikrofonen i fältet öppnar
// skalets TALK med fältet som mål.
// ⛔ ÄNDRAT 0.233.0. CP efter att ha provat 0.232.0 i telefonen: "Kör med mikrofonen och kör alla fält". Ikonen syntes först när fältet var
// aktivt, så det krävdes två tryck och en scroll, eftersom tangentbordet kom upp. Nu:
//   (1) MIKROFONEN STÅR I VARJE FÄLT UTAN FOKUS: exakt en per fält (fältet på en rad och det på flera rader), träffbar på minst 44x44 där ett
//       tryck landar (`elementFromPoint`), inne i fältet, med en cirkel på 40 px och en ikon på 22 px. Fältets textyta (och därmed
//       platstexten) slutar före knappens vänsterkant, och sidan rullar inte i sidled.
//   (2) MARKÖREN I FÄLTET, TRYCK PÅ SKALETS TALK: raden säger "Till fältet Beskriv appen du vill ha", och Något annat finns.
//   (3) KLAR SKRIVER IN DET SAGDA DÄR MARKÖREN STOD, utan meny, och ingenting går till appen (onTalk, onAgent, onMeddelande).
//   (4) ETT TRYCK PÅ MIKROFONEN I ETT ORÖRT FÄLT: fältet får aldrig fokus (räknat med en `focus`-lyssnare, alltså inget tangentbord), raden
//       säger "Till fältet Rubrik", fältet bär `data-ops-talk-mal` med en synlig ram (`outline` minst 2 px), och TALK:s yta står inne i
//       fönstret och, vid 390 px, ovanför bottenraden.
//   (5) KLAR i det orörda fältet: det sagda står SIST, ramen är borta, fältet har fortfarande aldrig haft fokus, och ingenting gick till appen.
//   (6) MIKROFONEN I ETT FÄLT MED FOKUS: trycket släpper fokus (tangentbordet fälls ned), och Klar skriver in där markören stod.
// ⛔ GOLV: fälten och minst 100 tecken text måste finnas, annars rött.
async function textfaltMedTal() {
  const TEXTRUTA = "[data-textfalt-tal] textarea";
  const RAD = "[data-textfalt-tal] input";
  const mikI = (/** @type {string} */ falt) => `[data-textfalt-tal] [data-falt-omslag]:has(${falt.split(" ").pop()}) [data-falt-talk]`;
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `TALK till fältet ${vp.width} px`;
    const { page, context } = await oppna("textfalt-tal", vp);
    try {
      await page.waitForSelector(TEXTRUTA, { timeout: 6000 });
      await page.waitForSelector(RAD, { timeout: 6000 });
      // ── (1) mikrofonen i varje fält, utan fokus ──
      const m = await page.evaluate(() => {
        const yta = /** @type {HTMLElement} */ (document.querySelector("[data-textfalt-tal]"));
        const falten = /** @type {(HTMLInputElement | HTMLTextAreaElement)[]} */ ([...yta.querySelectorAll("input, textarea")]);
        return {
          tecken: /** @type {HTMLTextAreaElement} */ (yta.querySelector("textarea")).value.length,
          gamla: yta.querySelectorAll("[data-mikrofon], [data-rostyta]").length,
          fokusIFalt: falten.includes(/** @type {any} */ (document.activeElement)),
          falt: falten.map((falt) => {
            const omslag = /** @type {HTMLElement} */ (falt.closest("[data-falt-omslag]"));
            const knappar = omslag ? [...omslag.querySelectorAll("[data-falt-talk]")] : [];
            const k = /** @type {HTMLElement | undefined} */ (knappar[0]);
            if (!k) return { slag: falt.tagName, antal: 0 };
            const r = k.getBoundingClientRect();
            const fr = falt.getBoundingClientRect();
            const st = getComputedStyle(falt);
            const cirkel = /** @type {HTMLElement} */ (k.firstElementChild).getBoundingClientRect();
            const ikon = /** @type {SVGElement | null} */ (k.querySelector("svg"))?.getBoundingClientRect();
            const traff = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return {
              slag: falt.tagName,
              antal: knappar.length,
              w: r.width,
              h: r.height,
              cirkel: Math.round(cirkel.width),
              ikon: ikon ? Math.round(ikon.width) : 0,
              traff: Boolean(traff && k.contains(traff)),
              inne: r.left >= fr.left - 0.5 && r.right <= fr.right + 0.5 && r.top >= fr.top - 0.5 && r.bottom <= fr.bottom + 0.5,
              // Textytans högerkant (där texten och platstexten slutar) mot knappens vänsterkant.
              textSlut: fr.right - parseFloat(st.borderRightWidth) - parseFloat(st.paddingRight),
              knappVanster: r.left,
              etikett: k.getAttribute("aria-label"),
              rullar: falt.scrollWidth - falt.clientWidth,
            };
          }),
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      matt.push(`${namn}, vila: ${JSON.stringify(m)}`);
      krav(m.tecken >= 100 && m.falt.length === 2, `${namn}: två fält och minst 100 tecken text saknas (${m.falt.length} fält, ${m.tecken} tecken). Golv.`);
      krav(m.gamla === 0, `${namn}: fältet har en gammal röstknapp (${m.gamla}).`);
      krav(!m.fokusIFalt, `${namn}: ett fält har fokus redan när sidan ritats, så mikrofonen mäts inte utan fokus.`);
      for (const f of m.falt) {
        krav(f.antal === 1, `${namn}: ${f.slag} utan fokus ska ha exakt en mikrofon (${JSON.stringify(f)}).`);
        if (f.antal !== 1) continue;
        krav(f.traff && f.w >= 43.5 && f.h >= 43.5 && f.inne, `${namn}: ${f.slag}: mikrofonen ska träffas på minst 44x44 och stå inne i fältet (${JSON.stringify(f)}).`);
        krav(f.cirkel === 40 && f.ikon === 22, `${namn}: ${f.slag}: cirkeln är ${f.cirkel} px och ikonen ${f.ikon} px, väntat 40 och 22.`);
        krav(/** @type {number} */ (f.textSlut) <= /** @type {number} */ (f.knappVanster) + 0.5, `${namn}: ${f.slag}: texten och platstexten går in under mikrofonen (textytan slutar vid ${f.textSlut}, knappen börjar vid ${f.knappVanster}).`);
        krav(/** @type {number} */ (f.rullar) <= 0, `${namn}: ${f.slag} rullar ${f.rullar} px i sidled.`);
      }
      krav(m.falt.some((f) => f.etikett === "Tala in i fältet Rubrik") && m.falt.some((f) => f.etikett === "Tala in i fältet Beskriv appen du vill ha"), `${namn}: mikrofonerna ska heta efter sina fält (${JSON.stringify(m.falt.map((f) => f.etikett))}).`);
      krav(m.over <= 0, `${namn}: sidan rullar ${m.over} px i sidled.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-falt-vila-${vp.width}.png`) });

      // ── (4) och (5): mikrofonen i det orörda fältet, utan fokus ──
      await page.evaluate((sel) => {
        const falt = /** @type {HTMLInputElement} */ (document.querySelector(sel));
        // Ett orört fält kan ha markören först (Safari på iPhone): sätts den till 0 utan fokus ska det sagda ändå hamna sist. I Chromium står
        // den annars sist av sig själv, och då hade provet varit grönt utan registrets minne av fokus.
        falt.setSelectionRange(0, 0);
        /** @type {any} */ (window).__rubrikFokus = 0;
        falt.addEventListener("focus", () => { /** @type {any} */ (window).__rubrikFokus += 1; });
      }, RAD);
      const rubrikFore = String(await page.evaluate(() => /** @type {any} */ (window).__rubrik));
      await page.locator(mikI(RAD)).click();
      await page.locator("[data-talk-samtalet]").waitFor({ timeout: 4000 });
      await page.waitForFunction(() => (document.querySelector("[data-talk-text]")?.textContent || "").endsWith("per barn"), null, { timeout: 4000 });
      const lyssR = await page.evaluate((sel) => {
        const falt = /** @type {HTMLInputElement} */ (document.querySelector(sel));
        const yta = /** @type {HTMLElement} */ (document.querySelector("[data-ops-talk]"));
        const yr = yta.getBoundingClientRect();
        const rad = /** @type {HTMLElement | null} */ (document.querySelector("[data-ops-bottenrad]"));
        const radSyns = rad && getComputedStyle(rad).display !== "none" ? rad.getBoundingClientRect().top : null;
        const stil = getComputedStyle(falt);
        return {
          fokus: /** @type {any} */ (window).__rubrikFokus,
          aktivt: document.activeElement === falt,
          mal: falt.hasAttribute("data-ops-talk-mal"),
          ram: { stil: stil.outlineStyle, bredd: parseFloat(stil.outlineWidth) },
          text: document.querySelector("[data-talk-samtalet]")?.textContent ?? "",
          yta: { topp: yr.top, botten: yr.bottom },
          radTopp: radSyns,
          fonster: innerHeight,
        };
      }, RAD);
      matt.push(`${namn}, efter trycket på mikrofonen i det orörda fältet: ${JSON.stringify(lyssR)}`);
      krav(lyssR.fokus === 0 && !lyssR.aktivt, `${namn}: trycket på mikrofonen gav fältet fokus (${lyssR.fokus} gånger), alltså ett tangentbord.`);
      krav(lyssR.text.includes("Till fältet Rubrik"), `${namn}: raden säger ${JSON.stringify(lyssR.text)}, väntat "Till fältet Rubrik".`);
      krav(lyssR.mal && lyssR.ram.stil === "solid" && lyssR.ram.bredd >= 2, `${namn}: fältet som TALK skriver i ska bära en synlig ram (${JSON.stringify(lyssR)}).`);
      krav(lyssR.yta.topp >= 0 && lyssR.yta.botten <= lyssR.fonster + 0.5, `${namn}: TALK:s yta står utanför fönstret (${JSON.stringify(lyssR.yta)}).`);
      if (vp.width < 768) krav(lyssR.radTopp !== null && lyssR.yta.botten <= lyssR.radTopp + 0.5, `${namn}: TALK:s yta ska stå ovanför bottenraden (${JSON.stringify(lyssR)}).`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-falt-mikrofon-${vp.width}.png`) });
      await page.locator("[data-talk-skicka]").click();
      await page.waitForFunction((f) => /** @type {any} */ (window).__rubrik !== f, rubrikFore, { timeout: 4000 });
      await page.waitForTimeout(150);
      const efterR = await page.evaluate((sel) => ({
        varde: String(/** @type {any} */ (window).__rubrik),
        mal: /** @type {HTMLElement} */ (document.querySelector(sel)).hasAttribute("data-ops-talk-mal"),
        fokus: /** @type {any} */ (window).__rubrikFokus,
        tillAppen: /** @type {any} */ (window).__textfaltTalk,
      }), RAD);
      matt.push(`${namn}, efter Klar i det orörda fältet: ${JSON.stringify(efterR)}`);
      krav(efterR.varde === `${rubrikFore} och en lista över läxor per barn`, `${namn}: i det orörda fältet står ${JSON.stringify(efterR.varde)}, väntat det sagda sist: ${JSON.stringify(`${rubrikFore} och en lista över läxor per barn`)}.`);
      krav(!efterR.mal && efterR.fokus === 0 && Array.isArray(efterR.tillAppen) && efterR.tillAppen.length === 0, `${namn}: ramen ska vara borta, fältet aldrig ha haft fokus och ingenting gå till appen (${JSON.stringify(efterR)}).`);
      await page.waitForFunction(() => !document.querySelector("[data-ops-talk]"), null, { timeout: 4000 });

      // ── (2) och (3): markören i fältet, skalets TALK ──
      const fore = await page.evaluate(() => /** @type {any} */ (window).__textfalt);
      // Markören efter "veckans " i fältet, som en person som tryckt där.
      const plats = String(fore).indexOf("veckans ") + "veckans ".length;
      await page.locator(TEXTRUTA).click();
      await page.evaluate(([sel, p]) => /** @type {HTMLTextAreaElement} */ (document.querySelector(/** @type {string} */ (sel))).setSelectionRange(/** @type {number} */ (p), /** @type {number} */ (p)), [TEXTRUTA, plats]);
      await page.locator(vp.width >= 768 ? "header [data-talk-huvud]" : "[data-talk-knapp]").click();
      await page.locator("[data-talk-samtalet]").waitFor({ timeout: 4000 });
      await page.waitForFunction(() => (document.querySelector("[data-talk-text]")?.textContent || "").endsWith("per barn"), null, { timeout: 4000 });
      const rad = await page.evaluate(() => ({
        text: document.querySelector("[data-talk-samtalet]")?.textContent ?? "",
        annat: [...document.querySelectorAll("[data-talk-samtalet] button")].map((k) => (k.textContent || "").trim()),
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      matt.push(`${namn}, spelar: ${JSON.stringify(rad)}`);
      krav(rad.text.includes("Till fältet Beskriv appen du vill ha") && rad.annat.includes("Något annat"), `${namn}: raden ska säga vilket fält det sagda går till, med Något annat (${JSON.stringify(rad)}).`);
      krav(rad.over <= 0, `${namn}: sidan rullar ${rad.over} px i sidled medan man pratar.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-till-faltet-${vp.width}.png`) });
      await page.locator("[data-talk-skicka]").click();
      await page.waitForFunction((f) => /** @type {any} */ (window).__textfalt !== f, fore, { timeout: 4000 });
      await page.waitForTimeout(150);
      const efter = await page.evaluate(() => ({
        varde: /** @type {any} */ (window).__textfalt,
        tillAppen: /** @type {any} */ (window).__textfaltTalk,
        meny: Boolean(document.querySelector("[data-talk-val]")),
      }));
      matt.push(`${namn}, efter Klar: ${JSON.stringify({ ...efter, varde: efter.varde.slice(0, 80) })}`);
      const vantat = `${String(fore).slice(0, plats)}och en lista över läxor per barn ${String(fore).slice(plats)}`;
      krav(efter.varde === vantat, `${namn}: efter Klar står ${JSON.stringify(efter.varde.slice(0, 90))}, väntat det sagda där markören stod: ${JSON.stringify(vantat.slice(0, 90))}.`);
      krav(Array.isArray(efter.tillAppen) && efter.tillAppen.length === 0 && !efter.meny, `${namn}: ingenting får gå till appen och ingen meny ritas (${JSON.stringify(efter)}).`);
      await page.waitForFunction(() => !document.querySelector("[data-ops-talk]"), null, { timeout: 4000 });

      // ── (6) mikrofonen i ett fält med fokus ──
      const fore2 = String(await page.evaluate(() => /** @type {any} */ (window).__textfalt));
      const plats2 = fore2.indexOf("vem som");
      await page.locator(TEXTRUTA).click();
      await page.evaluate(([sel, p]) => /** @type {HTMLTextAreaElement} */ (document.querySelector(/** @type {string} */ (sel))).setSelectionRange(/** @type {number} */ (p), /** @type {number} */ (p)), [TEXTRUTA, plats2]);
      await page.locator(mikI(TEXTRUTA)).click();
      await page.locator("[data-talk-samtalet]").waitFor({ timeout: 4000 });
      await page.waitForFunction(() => (document.querySelector("[data-talk-text]")?.textContent || "").endsWith("per barn"), null, { timeout: 4000 });
      const lyss = await page.evaluate((sel) => {
        const falt = /** @type {HTMLTextAreaElement} */ (document.querySelector(sel));
        return { fokusKvar: document.activeElement === falt, mal: falt.hasAttribute("data-ops-talk-mal"), text: document.querySelector("[data-talk-samtalet]")?.textContent ?? "" };
      }, TEXTRUTA);
      matt.push(`${namn}, efter trycket på mikrofonen med fokus: ${JSON.stringify(lyss)}`);
      krav(!lyss.fokusKvar, `${namn}: fältet har kvar fokus efter trycket på mikrofonen, så tangentbordet står kvar (${JSON.stringify(lyss)}).`);
      krav(lyss.mal && lyss.text.includes("Till fältet Beskriv appen du vill ha"), `${namn}: fältet ska vara målet med ramen (${JSON.stringify(lyss)}).`);
      await page.locator("[data-talk-skicka]").click();
      await page.waitForFunction((f) => /** @type {any} */ (window).__textfalt !== f, fore2, { timeout: 4000 });
      await page.waitForTimeout(150);
      const efter2 = await page.evaluate((sel) => ({
        varde: String(/** @type {any} */ (window).__textfalt),
        mal: /** @type {HTMLElement} */ (document.querySelector(sel)).hasAttribute("data-ops-talk-mal"),
        tillAppen: /** @type {any} */ (window).__textfaltTalk,
      }), TEXTRUTA);
      const vantat2 = `${fore2.slice(0, plats2)}och en lista över läxor per barn ${fore2.slice(plats2)}`;
      matt.push(`${namn}, efter Klar via mikrofonen: ${JSON.stringify({ ...efter2, varde: efter2.varde.slice(0, 90) })}`);
      krav(efter2.varde === vantat2, `${namn}: efter Klar via mikrofonen står ${JSON.stringify(efter2.varde.slice(0, 90))}, väntat ${JSON.stringify(vantat2.slice(0, 90))}.`);
      krav(!efter2.mal && Array.isArray(efter2.tillAppen) && efter2.tillAppen.length === 0, `${namn}: ramen ska vara borta och ingenting gå till appen (${JSON.stringify(efter2)}).`);
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}

// ══ 46. VALEN EFTER TALET OCH FÖRSLAGEN I CHATTEN (0.105.0) ═══════════════════════════════════════════════════════════════════════
// CP 2026-10-14, med en skärmbild av TALK-panelen: "Sen så finns de tre knapparna där direkt. Meddelande, ärende, kalender. Och sen så
// adderar vi en agentknapp." Och "Kör chatten": agentens förslag står som knappar under svaret i chatten. jsdom kör ingen CSS, så att
// orden ryms, att knapparna går att träffa och att inget rullar i sidled går bara att se här. Vid 390 och 1280 px:
//   (1) VALEN: efter Klar står fyra knappar med ord, Meddelande, Händelse, Ärende och Agent i den ordningen, varje träffbar på minst
//       44x44 där ett tryck landar, med ordet helt synligt (inte avklippt), inne i fältet och fönstret. Fokus på Meddelande, och
//       ingenting har lämnats till appen ännu.
//   (2) AGENT lämnar det sagda till `onAgent` och stänger fältet.
//   (3) FÖRSLAGEN: under agentens svar står två knappar med sina etiketter, minst 44 px höga, inne i fönstret, med förhandsvisningen
//       under den första. Ett dubbelklick ger ett anrop, med samtalet, meddelandet och förslagets id, och utfallet står under knappen.
//   (4) INGET RULLAR I SIDLED.
// ⛔ GOLV: fyra val och två förslag måste finnas, annars rött.
async function talkValOchForslag() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `valen efter talet ${vp.width} px`;
    /** @type {import("playwright").Page} */
    let page;
    /** @type {import("playwright").BrowserContext | null} */
    let context = null;
    try {
      ({ page, context } = await oppna("talk-val", vp, "dark"));
      await page.locator(vp.width >= 768 ? "header [data-talk-huvud]" : "[data-talk-knapp]").click();
      await page.locator("[data-talk-skicka]").click();
      await page.locator("[data-talk-val]").waitFor({ timeout: 4000 });
      const m = await page.evaluate(() => {
        const falt = /** @type {HTMLElement} */ (document.querySelector("[data-ops-talk]"));
        const fr = falt.getBoundingClientRect();
        const knappar = [...document.querySelectorAll("[data-talk-valt]")].map((k) => {
          const r = k.getBoundingClientRect();
          const ord = /** @type {HTMLElement | null} */ (k.querySelector("span"));
          return { text: (k.textContent || "").trim(), l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height, klippt: ord ? ord.scrollWidth > ord.clientWidth + 0.5 : true };
        });
        return {
          knappar,
          falt: { l: fr.left, r: fr.right, t: fr.top, b: fr.bottom },
          // ⛔ Bara de första tecknen lämnar sidan: på body är textContent hela dokumentet (5,8 MB, #389). 61 räcker för att `fokusKort` ska se att det kapats.
          fokus: (document.activeElement?.textContent || "").trim().slice(0, 61),
          fokusTagg: document.activeElement?.tagName ?? null,
          lamnat: /** @type {any} */ (window).__talkval.slice(),
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      matt.push(`${namn}: ${m.knappar.map((k) => `${k.text} ${(k.r - k.l).toFixed(0)}x${k.h.toFixed(0)}${k.klippt ? " klippt" : ""}`).join(", ")}, fokus ${fokusKort(m.fokusTagg, m.fokus)}, lämnat ${JSON.stringify(m.lamnat)}, sidan rullar ${m.over} px`);
      krav(m.knappar.length === 4, `${namn}: ${m.knappar.length} val, väntat 4. Lämnat till appen: ${JSON.stringify(m.lamnat)}.`);
      krav(JSON.stringify(m.knappar.map((k) => k.text)) === JSON.stringify(["Meddelande", "Händelse", "Ärende", "Agent"]), `${namn}: valen är ${JSON.stringify(m.knappar.map((k) => k.text))}, väntat Meddelande, Händelse, Ärende, Agent.`);
      for (const k of m.knappar) {
        krav(!k.klippt, `${namn}: ordet ${JSON.stringify(k.text)} är avklippt.`);
        krav(k.l >= m.falt.l - 0.5 && k.r <= m.falt.r + 0.5 && k.l >= 0 && k.r <= vp.width + 0.5 && k.b <= vp.height + 0.5, `${namn}: ${k.text} står utanför fältet eller fönstret (${JSON.stringify(k)}).`);
      }
      krav(m.fokus === "Meddelande", `${namn}: fokus står på ${fokusKort(m.fokusTagg, m.fokus)}, väntat Meddelande.`);
      krav(m.lamnat.length === 0, `${namn}: appen fick ${JSON.stringify(m.lamnat)} innan personen valt något.`);
      krav(m.over <= 0, `${namn}: sidan rullar ${m.over} px i sidled.`);
      const traff = await matTraffyta(page, "[data-talk-valt]");
      krav(traff.length === 4, `${namn}: ${traff.length} val mättes med elementFromPoint, väntat 4.`);
      for (const t of traff) krav(t.mittTraff && t.w >= 43.5 && t.h >= 43.5, `${namn}: ${t.namn} träffas bara på ${t.w}x${t.h} px, väntat minst 44x44.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-val-${vp.width}.png`) });
      await page.locator('[data-talk-valt="agent"]').click();
      await page.waitForFunction(() => !document.querySelector("[data-ops-talk]"), null, { timeout: 4000 });
      const efter = await page.evaluate(() => /** @type {any} */ (window).__talkval.slice());
      krav(JSON.stringify(efter) === JSON.stringify(["agent:Skapa ett ärende om att fakturan från mars inte har kommit, och påminn mig på fredag"]), `${namn}: Agent lämnade ${JSON.stringify(efter)}, väntat det sagda till onAgent.`);
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context?.close();
  }
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `förslagen i chatten ${vp.width} px`;
    /** @type {import("playwright").Page} */
    let page;
    /** @type {import("playwright").BrowserContext | null} */
    let context = null;
    try {
      ({ page, context } = await oppna("chatt-forslag", vp, "dark"));
      await page.locator("[data-ops-forslag] button").first().waitFor({ timeout: 4000 });
      const m = await page.evaluate(() => {
        const knappar = [...document.querySelectorAll("[data-ops-forslag] button")].map((k) => {
          const r = k.getBoundingClientRect();
          return { text: (k.textContent || "").trim(), l: r.left, r: r.right, h: r.height, rullar: k.scrollWidth > k.clientWidth + 0.5 };
        });
        const forhand = document.querySelector("[data-forslag-text]");
        return { knappar, forhand: forhand ? (forhand.textContent || "").trim() : "", over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      matt.push(`${namn}: ${m.knappar.map((k) => `${JSON.stringify(k.text.slice(0, 24))} ${(k.r - k.l).toFixed(0)}x${k.h.toFixed(0)}`).join(", ")}, förhandsvisning ${m.forhand.length} tecken, sidan rullar ${m.over} px`);
      krav(m.knappar.length === 2, `${namn}: ${m.knappar.length} förslag, väntat 2.`);
      krav(m.knappar[0]?.text === "Skapa ärendet: Fakturan från Telia för mars saknas", `${namn}: första förslaget säger ${JSON.stringify(m.knappar[0]?.text)}.`);
      for (const k of m.knappar) {
        krav(k.h >= 43.5 && !k.rullar && k.l >= 0 && k.r <= vp.width + 0.5, `${namn}: ${JSON.stringify(k.text.slice(0, 30))} är ${k.h} px hög, rullar ${k.rullar}, eller står utanför fönstret (${k.l.toFixed(0)} till ${k.r.toFixed(0)}).`);
      }
      krav(m.forhand.startsWith("Fakturan för mars"), `${namn}: förhandsvisningen under förslaget saknas (${JSON.stringify(m.forhand)}).`);
      krav(m.over <= 0, `${namn}: sidan rullar ${m.over} px i sidled.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-forslag-${vp.width}.png`) });
      await page.locator("[data-ops-forslag] button").first().dblclick();
      await page.locator('[data-forslag="f1"][data-forslag-lage="ok"]').waitFor({ timeout: 4000 });
      const tryck = await page.evaluate(() => /** @type {any} */ (window).__forslag.slice());
      krav(tryck.length === 1 && tryck[0].mid === "m1-agent" && tryck[0].id === "f1" && typeof tryck[0].sid === "string" && tryck[0].sid, `${namn}: trycken gav ${JSON.stringify(tryck)}, väntat ett anrop med samtalet, m1-agent och f1.`);
      const utfall = await page.locator('[data-forslag="f1"] [role="status"]').textContent();
      krav((utfall || "").startsWith("Skapat:"), `${namn}: utfallet under knappen är ${JSON.stringify(utfall)}.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `chatt-forslag-klart-${vp.width}.png`) });
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context?.close();
  }
}

// `--bara-0106`: bara avsnitt 47, chattepiken 0.106.0 (#386). Hela körningen kör det också. Delarna står i scripts/lib/skalyta0106.mjs.
const verktyg0106 = { oppna, krav, matt, bildmapp };
if (argv.includes("--bara-0106")) {
  await chattepiken0106(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-sidled`: bara avsnitt 63, chatten i sidled (cllp/lifehub.app#734). Hela körningen kör det också. Delarna står i scripts/lib/skalyta734.mjs.
if (argv.includes("--bara-sidled")) {
  await chattISidled(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-vantar`: bara avsnitt 65, väntraden rör sig (0.229.0). Hela körningen kör det också. Delarna står i scripts/lib/skalytaVantar.mjs.
if (argv.includes("--bara-vantar")) {
  await vantraden(verktyg0106);
  await profilKonto(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-verktygsnamn`: bara avsnitt 72, verktygsnamnen hela (cllp/lifehub.app#1748). Hela körningen kör det också.
if (argv.includes("--bara-verktygsnamn")) {
  await verktygsnamn(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-gruppanelen`: bara avsnitt 68, gruppanelen och huset (cllp/ops-framework#727). Hela körningen kör det också.
if (argv.includes("--bara-gruppanelen")) {
  await gruppanelen(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-hubbar`: bara avsnitt 69, hubbarnas plats (0.289.0, cllp/lifehub.native#30). Hela körningen kör det också.
if (argv.includes("--bara-hubbar")) {
  await hubbarnasPlats(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-mer`: bara avsnitt 70, Sök och ⋮ Mer i varje samtal på telefon (cllp/lifehub.app#1742). Hela körningen kör det också.
if (argv.includes("--bara-mer")) {
  await merISamtalen(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-hem`: bara avsnitt 71, Hem som första fliken (cllp/lifehub.app#1743). Hela körningen kör det också.
if (argv.includes("--bara-hem")) {
  await hemSomFlik(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-menyhojd`: bara avsnitt 19d, menyns höjd i roten och i Aktivitet (cllp/lifehub.app#1856). Hela körningen kör det också.
if (argv.includes("--bara-menyhojd")) {
  await menyhojd();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-talkpaneler`: bara avsnitt 67, TALK ovanpå panelerna (0.231.0, cllp/ops-framework#602). Hela körningen kör det också.
if (argv.includes("--bara-talkpaneler")) {
  await talkPaneler(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-alternativ`: bara avsnitt 64, fältet Nytt alternativ i omröstningskortet (cllp/lifehub.app#742). Hela körningen kör det också.
if (argv.includes("--bara-alternativ")) {
  await nyttAlternativFalt(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-bandkontrast`: bara avsnitt 49. Hela körningen kör det också.
if (argv.includes("--bara-bandkontrast")) {
  await kalenderBandkontrast();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-0127`: bara avsnitt 50 till 52, preliminära poster, tilläggsrutan i Ny händelse och video i Biblioteket (0.127.0). Hela körningen kör dem också.
if (argv.includes("--bara-0127")) {
  await kalenderPreliminar();
  await nyHandelseTillagg();
  await bibliotekVideo();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-kalenderrader`: bara avsnitt 52f, kalendermenyns rader ligger inte i varandra (0.241.0). Hela körningen kör det också.
if (argv.includes("--bara-kalenderrader")) {
  await kalenderRader();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-verktyg`: bara avsnitt 52e, Alla verktyg överst i Verktyg-menyn (0.234.0).
if (argv.includes("--bara-verktyg")) {
  await verktygMeny();
  await browser.close();
  avsluta();
  process.exit(0);
}

// Samma befintliga panelprov kan köras ensamt utan att hoppa över det i hela grinden.
if (argv.includes("--bara-skapapanel")) {
  await skapaPanelYta();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-handelsepanel` (cllp/lifehub.app#1736): bara avsnitt 35, händelsepanelen och vägen tillbaka till Idag. Hela körningen kör det också.
if (argv.includes("--bara-handelsepanel")) {
  await handelsepanelYta();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-skapanavigering` och `--bara-handelseredigering` (0.329.0, cllp/lifehub.app#1348): avsnitt 33 och 36, skapa-panelens väg ut (krysset) mätt för sig.
if (argv.includes("--bara-skapanavigering") || argv.includes("--bara-handelseredigering")) {
  if (argv.includes("--bara-skapanavigering")) await skapaNavigeringYta();
  if (argv.includes("--bara-handelseredigering")) await handelseRedigeringYta();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-karta`: bara avsnitt 52b, kartans höjd i Bibliotekets detalj (0.228.0). Hela körningen kör det också.
if (argv.includes("--bara-karta")) {
  await bibliotekKarta();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-kalenderdelning`: bara avsnitt 58, Dela en egen kalender (0.154.0). Hela körningen kör det också.
if (argv.includes("--bara-kalenderdelning")) {
  await kalenderdelning();
  await browser.close();
  avsluta();
  process.exit(0);
}

/** Skriver ner väntrutans mått (`__versionerVantan`) i den stund den hamnar i sidan: `MutationObserver` körs som mikrouppgift direkt efter ritningen, före att den lata modulen hunnit ersätta rutan. */
const HTMLVERSIONER_VANTAR_INIT = `(() => {
  window.__versionerVantan = null;
  new MutationObserver(() => {
    if (window.__versionerVantan) return;
    const v = document.querySelector("[data-html-versioner-vantar]");
    if (!v) return;
    const r = v.getBoundingClientRect();
    window.__versionerVantan = { h: r.height, w: r.width, l: r.left };
  }).observe(document, { childList: true, subtree: true });
})();`;

// `--bara-htmlversioner`: bara avsnitt 59, versionsraden för ett HTML-dokument (0.158.0). Hela körningen kör det också.
if (argv.includes("--bara-htmlversioner")) {
  await bibliotekHtmlVersioner();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-kommentarer`: bara avsnitt 61, tråden på en post (0.191.0). Hela körningen kör det också.
if (argv.includes("--bara-kommentarer")) {
  await bibliotekKommentarer();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-htmlzoom`: bara avsnitt 62, zoomen i HTML-rutan (0.192.0, #529). Hela körningen kör det också.
if (argv.includes("--bara-htmlzoom")) {
  await bibliotekHtmlZoom();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-htmlvy`: bara avsnitt 60, ett HTML-dokument i hela fönstret (0.159.0). Hela körningen kör det också.
if (argv.includes("--bara-htmlvy")) {
  await bibliotekHtmlVy();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-kategori`: bara avsnitt 54. Hela körningen kör det också.
if (argv.includes("--bara-kategori")) {
  await kategoriFormular();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-gaster`: bara avsnitt 55. Hela körningen kör det också.
if (argv.includes("--bara-gaster")) {
  await gastVyer();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-gastgrupp`: bara avsnitt 56. Hela körningen kör det också.
if (argv.includes("--bara-gastgrupp")) {
  await gastGrupp();
  await gastArenden();
  await gastTelefon();
  await publikMarken();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-grupp-vantar`: bara avsnitt 53, Spara och statusraden medan en grupp skapas (0.129.0). Hela körningen kör det också.
if (argv.includes("--bara-grupp-vantar")) {
  await gruppVantar();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-etiketter`: bara avsnitt 48. Hela körningen kör det också.
if (argv.includes("--bara-etiketter")) {
  await kalenderEtiketter();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-forbi`: bara avsnitt 49b. Hela körningen kör det också.
if (argv.includes("--bara-forbi")) {
  await kalenderForbi(verktyg0106);
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-talkval`: bara avsnitt 46. Hela körningen kör det också.
if (argv.includes("--bara-talkval")) {
  await talkValOchForslag();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-textfalt`: bara avsnitt 45, tal i ett vanligt textfält. Hela körningen kör det också.
if (argv.includes("--bara-textfalt")) {
  await textfaltMedTal();
  await browser.close();
  avsluta();
  process.exit(0);
}

if (argv.includes("--bara-spelrad")) {
  await spelradMotMikrofon();
  await browser.close();
  avsluta();
  process.exit(0);
}

if (argv.includes("--bara-appar")) {
  await apparArkHylla();
  await apparArkOrdning();
  await browser.close();
  avsluta();
  process.exit(0);
}

if (argv.includes("--bara-chattinfo")) {
  await chattinfoYta();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-chatt`: bara avsnitt 29g, för en snabb körning under arbetet med chatten. Hela körningen är den som gäller i kedjan.
if (argv.includes("--bara-chatt")) {
  await chattensNattskiva();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-surfplatta`: bara huvudets surfplatta (6b) och aktivitetens utfällning (6c). Hela körningen kör dem också.
if (argv.includes("--bara-surfplatta")) {
  await surfplattaOchAktivitet();
  await browser.close();
  avsluta();
  process.exit(0);
}

// `--bara-9c`: bara hubben per grupp och modulens insida. Hela körningen kör den också.
if (argv.includes("--bara-9c")) {
  await hubbPerGrupp();
  await browser.close();
  avsluta();
  process.exit(0);
}

// 1. MENYN: sektionerna skiljs med luft, aldrig med linjer (CP #1312).
for (const [namn, vp, oppnaMeny] of /** @type {const} */ ([
  ["arket (390 px)", { width: 390, height: 844 }, async (/** @type {any} */ p) => p.getByRole("button", { name: "Meny" }).last().click()],
  ["rullgardinen (1280 px)", { width: 1280, height: 800 }, async (/** @type {any} */ p) => p.getByRole("button", { name: /Meny, fler/ }).click()],
])) {
  const { page, context } = await oppna("meny", vp);
  await oppnaMeny(page);
  await page.waitForSelector('[role="dialog"]');
  const ys = await linjer(page, '[role="dialog"]');
  const sektioner = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] [data-meny-avdelning]')].map((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, width: r.width, rader: el.querySelectorAll("button, a").length };
  }).filter((r) => r.width > 0 && r.bottom > r.top));
  // Golvet gäller verkliga avdelningar och rader, aldrig förekomsten av ett streck.
  // Det gamla golvet krävde tre linjer och fällde därför CP:s godkända linjefria meny.
  krav(sektioner.length >= 4 && sektioner.reduce((n, r) => n + r.rader, 0) >= 6, `menyn i ${namn}: ${sektioner.length} avdelningar och ${sektioner.reduce((n, r) => n + r.rader, 0)} rader. Väntat minst fyra avdelningar och sex rader. Golv.`);
  const gap = sektioner.slice(1).map((r, i) => r.top - sektioner[i].bottom);
  matt.push(`menyn i ${namn}: ${sektioner.length} avdelningar, ${ys.length} linjer, avstånd ${gap.join(", ")} px`);
  krav(ys.length === 0, `menyn i ${namn}: ${ys.length} synliga avdelande linjer. CP #1312 kräver luft i stället.`);
  krav(gap.length >= 3 && gap.every((g) => g >= 7.5), `menyn i ${namn}: avstånd ${gap.join(", ")} px, väntat minst åtta mellan avdelningarna utan överlapp.`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, vp.width < 800 ? "meny-mobil.png" : "meny-desktop.png") });
  await context.close();
}

// Riktad återkörning av samma menyprov. Hela grinden kör det alltid också.
if (argv.includes("--bara-meny")) {
  await browser.close();
  avsluta();
  process.exit(0);
}

// ══ 2. HUVUDETS KNAPPAR, 3. LOGGAN, 4. RADEN ═════════════════════════════════
{
  const { page, context } = await oppna("meny", { width: 1280, height: 800 });
  const m = await page.evaluate(() => {
    /** @param {Element | null} el */
    const rut = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const efter = getComputedStyle(el, "::after");
      const svg = el.querySelector("svg");
      return { x: r.x, y: r.y, w: r.width, h: r.height, ikon: svg ? svg.getBoundingClientRect().width : 0, mitt: r.y + r.height / 2, radie: parseFloat(cs.borderTopLeftRadius) || 0, bakgrund: cs.backgroundColor, efterBredd: parseFloat(efter.width) || 0, efterHojd: parseFloat(efter.height) || 0 };
    };
    const q = (/** @type {string} */ s) => document.querySelector(s);
    const header = q("header");
    const brand = q('header a[href="/"]');
    // Det BERÄKNADE värdet av --color-accent, i samma form som `backgroundColor` (rgb), via ett prov-element.
    const accentProv = document.createElement("div");
    accentProv.style.backgroundColor = "var(--color-accent)";
    document.body.appendChild(accentProv);
    const accent = getComputedStyle(accentProv).backgroundColor;
    accentProv.remove();
    return {
      accent,
      plus: rut(q('button[aria-label="Skapa"]')),
      inkorg: rut(q('a[aria-label="Inkorg"]')),
      avatar: rut(q('a[aria-label="Min profil"]')),
      avatarBild: rut(q('a[aria-label="Min profil"] [role="img"]')),
      hamburgare: rut(q('button[aria-label^="Meny,"]')),
      // ⛔ Toppradens INNERRAD (`header > div`), inte `<header>`: den senare bär också sin egen 1 px
      // underkant (`border-b`), och 56 px är radens höjd, inte kantens.
      header: rut(header ? header.firstElementChild : null),
      brand: rut(brand),
      topbar: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-height")) || 56,
    };
  });
  const knappar = /** @type {const} */ (["plus", "inkorg", "hamburgare", "avatar"]);
  for (const k of knappar) krav(m[k] !== null, `huvudet: ${k} hittades inte i toppraden. Fel scenario, eller en knapp som inte ritades.`);
  if (knappar.every((k) => m[k])) {
    matt.push(`huvudet: mittlinjer plus ${m.plus.mitt.toFixed(1)}, inkorg ${m.inkorg.mitt.toFixed(1)}, avatar ${m.avatar.mitt.toFixed(1)}, hamburgare ${m.hamburgare.mitt.toFixed(1)}`);
    const mitt = knappar.map((k) => m[k].mitt);
    krav(Math.max(...mitt) - Math.min(...mitt) <= 1, `huvudet: mittlinjerna skiljer ${(Math.max(...mitt) - Math.min(...mitt)).toFixed(2)} px (${knappar.map((k, i) => `${k} ${mitt[i].toFixed(1)}`).join(", ")}). Väntat högst 1 px.`);
    for (const k of /** @type {const} */ (["plus", "inkorg", "hamburgare"])) {
      const r = m[k];
      // ⛔ 0.60.0, CP 2026-10-05: "Kan man göra +et sådär framträdande som det är på mobil. Samma position men större och
      // framträdande. Kanske skall ligga längst till vänster av ikonerna i topraden till höger?" Plusset är en fylld 40 px
      // accentcirkel med 24 px ikon (före 0.60.0 en dämpad 36 px cirkel som de andra, eftersom en fylld knapp bland likar "skrek").
      const ar = k === "plus";
      const sida = ar ? 40 : 36;
      krav(Math.abs(r.w - sida) < 0.5 && Math.abs(r.h - sida) < 0.5, `huvudet: ${k} är ${r.w}x${r.h} px, väntat en ${sida} px cirkel.`);
      // ⛔ 1280 px: SS 20 px står kvar för de dämpade. CP 2026-10-05: "563 är bara i mobil." Telefonens 24 px mäts i sektion 6.
      const ikon = ar ? 24 : 20;
      krav(Math.abs(r.ikon - ikon) < 0.5, `huvudet 1280: ${k} har en ${r.ikon} px ikon, väntat ${ikon}${ar ? " (plusset är huvudåtgärden)" : " (bolag-ops#563 gäller bara mobil)"}.`);
      krav(r.radie >= 18, `huvudet: ${k} har rundning ${r.radie} px, väntat en cirkel (minst 18 px).`);
    }
    // Plusset är FYLLT med accent (jämfört mot det beräknade `--color-accent`, inte en hårdkodad färg) och ligger till vänster om inkorgen.
    krav(m.accent !== "" && m.plus.bakgrund === m.accent, `huvudet: plussets bakgrund är ${m.plus.bakgrund}, väntat --color-accent (${m.accent}).`);
    krav(m.inkorg.bakgrund !== m.accent, `huvudet: inkorgens bakgrund är ${m.inkorg.bakgrund}, den ska inte vara accentfylld (bara plusset är det).`);
    krav(m.plus.x < m.inkorg.x, `huvudet: plusset står på x=${m.plus.x.toFixed(1)} och inkorgen på x=${m.inkorg.x.toFixed(1)}, väntat plusset FÖRST (längst till vänster) i högerklustret.`);
    krav(m.inkorg.x < m.avatar.x && m.avatar.x < m.hamburgare.x, `huvudet: ordningen från vänster är inkorg ${m.inkorg.x.toFixed(0)}, avatar ${m.avatar.x.toFixed(0)}, hamburgare ${m.hamburgare.x.toFixed(0)}, väntat inkorg, avatar, hamburgare.`);
    krav(Math.abs(m.avatar.w - 32) < 0.5 && Math.abs(m.avatar.h - 32) < 0.5, `huvudet: avatarknappen är ${m.avatar.w}x${m.avatar.h} px, väntat 32x32.`);
    krav(m.avatarBild !== null && Math.abs(m.avatarBild.w - 28) < 0.5 && m.avatarBild.radie >= 14, `huvudet: avataren är ${m.avatarBild ? `${m.avatarBild.w} px, rundning ${m.avatarBild.radie}` : "inte hittad"}, väntat en 28 px cirkel.`);
    // ⛔ 0.62.0 (bolag-ops#565): HÄR STOD `efterBredd >= 44`, alltså storleken på den osynliga `::after`-ytan. Den var 44 och
    // grön medan den faktiska träffytan i 390 px var 36x44: ytan låg under grannen. En pseudoelementstorlek mäter inte var ett
    // tryck landar. Nu frågas webbläsaren (`elementFromPoint`, se avsnitt 6b). Vid 1280 krävs att hela den SYNLIGA cirkeln
    // träffar knappen själv (en mus träffar det man ser); 44x44 krävs under md, där fingret är, i avsnitt 6b.
    const traff = await matTraffyta(page, 'header button[aria-label="Skapa"], header a[aria-label="Inkorg"], header a[aria-label="Min profil"], header button[aria-label^="Meny,"]');
    krav(traff.length === 4, `huvudet 1280: ${traff.length} av 4 knappar mättes med elementFromPoint.`);
    matt.push(`huvudet 1280, faktisk träffyta: ${traff.map((t) => `${t.namn} ${t.w}x${t.h} (ritad ${t.synligW}x${t.synligH})`).join(", ")}`);
    for (const t of traff) krav(t.mittTraff && t.w >= t.synligW - 0.5 && t.h >= t.synligH - 0.5, `huvudet 1280: "${t.namn}" träffas bara på ${t.w}x${t.h} px men ritas ${t.synligW}x${t.synligH}. Väntat att hela den synliga ytan träffar knappen.`);
  }
  // Loggan: höjden (texten mäts i sektion 10, märket är text sedan 0.31.0)
  krav(m.brand !== null && m.header !== null, "loggan: märket eller toppraden hittades inte.");
  if (m.brand && m.header) {
    matt.push(`loggan: toppraden ${m.header.h} px, märket ${m.brand.h} px`);
    krav(Math.abs(m.header.h - m.topbar) < 0.5, `loggan: toppraden är ${m.header.h} px, väntat --topbar-height (${m.topbar}).`);
    krav(m.brand.h <= m.topbar, `loggan: märket är ${m.brand.h} px högt i en topprad på ${m.topbar} px.`);
  }
  // Raden: rundning och hover i den öppnade menyn
  await page.getByRole("button", { name: /Meny, fler/ }).click();
  await page.waitForSelector('[role="dialog"]');
  const rad = page.locator('[role="dialog"] button', { hasText: "Notiser" }).first();
  const radie = await rad.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
  const raised = await page.evaluate(() => {
    const p = document.createElement("div");
    p.style.backgroundColor = "var(--color-raised)";
    document.body.appendChild(p);
    const c = getComputedStyle(p).backgroundColor;
    p.remove();
    return c;
  });
  const yta = await page.locator('[role="dialog"]').evaluate((el) => getComputedStyle(el).backgroundColor);
  await rad.hover();
  await page.waitForTimeout(250);
  const hover = await rad.evaluate((el) => getComputedStyle(el).backgroundColor);
  matt.push(`raden: rundning ${radie} px, hover ${hover}, raised ${raised}, behållarens yta ${yta}${hover === yta ? " (OBS: hover syns INTE mot ytan i det här temat)" : ""}`);
  krav(radie === 12, `raden: rundning ${radie} px, väntat 12 (--radius-base, SS \`--radius\`).`);
  krav(hover === raised, `raden: hover-färgen är ${hover}, väntat --color-raised (${raised}).`);
  if (bildmapp) {
    await page.keyboard.press("Escape");
    // Escape lämnar fokus på hamburgaren (Radix återställer det), och dess fokusring ska inte hamna i bilden av avatarens hover.
    await page.evaluate(() => /** @type {HTMLElement} */ (document.activeElement)?.blur());
    await page.locator('a[aria-label="Min profil"]').hover();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(bildmapp, "huvud-avatar-hover.png"), clip: { x: 640, y: 0, width: 640, height: 130 } });
    await page.getByRole("button", { name: "Skapa" }).click();
    await page.waitForSelector('[role="dialog"]');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(bildmapp, "huvud-plus-meny.png"), clip: { x: 640, y: 0, width: 640, height: 340 } });
  }
  await context.close();
}

// ══ 5. INSTÄLLNINGSVYN VID 390 PX ════════════════════════════════════════════
{
  const { page, context } = await oppna("installning", { width: 390, height: 844 });
  const m = await page.evaluate(() => {
    const dok = document.documentElement;
    let bredast = 0;
    let vem = "";
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > bredast) {
        bredast = r.right;
        vem = `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(/\s+/).slice(0, 3).join(".") : ""}`;
      }
    }
    return { scroll: dok.scrollWidth, klient: dok.clientWidth, bredast, vem, rader: document.querySelectorAll("li").length };
  });
  matt.push(`inställningsvyn 390 px: scrollWidth ${m.scroll}, clientWidth ${m.klient}, längst ut ${m.bredast.toFixed(1)} (${m.vem})`);
  // ⛔ ORDEN BRYTS INTE I EN SMAL KOLUMN: namnet får en egen rad, minst 200 px bred, och ett namn som ryms (37 tecken) står på EN rad.
  const namn = await page.evaluate(() =>
    ["Leverantörsfakturaattesteringsunderlagsgranskning", "Kostnadsersättningsgranskningsärenden"].map((t) => {
      const el = [...document.querySelectorAll("li span")].find((e) => e.textContent === t);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { t, w: r.width, h: r.height, rad: parseFloat(getComputedStyle(el).lineHeight) };
    }),
  );
  matt.push(`inställningsvyn namn: ${namn.map((n) => (n ? `${n.t.length} tecken ${n.w.toFixed(0)}x${n.h.toFixed(0)} px` : "saknas")).join(", ")}`);
  for (const n of namn) {
    krav(n !== null, "inställningsvyn: ett kategorinamn hittades inte.");
    if (n) krav(n.w >= 200, `inställningsvyn: namnet på ${n.t.length} tecken är bara ${n.w.toFixed(0)} px brett, väntat minst 200 (en smal kolumn bryter ord mitt i).`);
  }
  if (namn[1]) krav(namn[1].h <= namn[1].rad * 1.1, `inställningsvyn: namnet på 37 tecken tar ${namn[1].h.toFixed(0)} px höjd, väntat en rad (${namn[1].rad.toFixed(0)}).`);
  krav(m.rader >= 3, `inställningsvyn: bara ${m.rader} rader ritades, väntat minst 3 kategorier.`);
  krav(m.scroll <= m.klient, `inställningsvyn: scrollWidth ${m.scroll} > clientWidth ${m.klient} vid 390 px. Det som sticker ut längst: ${m.vem} (${m.bredast.toFixed(0)} px).`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "installning-390.png"), fullPage: true });
  await context.close();
}

// ══ 6. BOTTENRADEN MED fasta ═════════════════════════════════════════════════
if (!utanFasta) {
  const { page, context } = await oppna("fasta", { width: 390, height: 844 });
  const m = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Snabbnavigering"]');
    if (!nav) return null;
    const rut = (/** @type {Element} */ el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, w: r.width, h: r.height, mitt: r.x + r.width / 2 };
    };
    const poster = [...nav.querySelectorAll("a, button")].map((el) => ({ namn: (el.getAttribute("aria-label") || el.textContent || "").trim(), ...rut(el) }));
    const lank = nav.querySelector("a");
    const ikon = lank?.querySelector("svg");
    const etikett = lank?.querySelector("span:last-child");
    const huvudPlus = document.querySelector('header button[aria-label="Skapa"]');
    const huvudIkon = document.querySelector('header a[aria-label="Inkorg"] svg');
    return {
      poster,
      hojd: nav.firstElementChild ? nav.firstElementChild.getBoundingClientRect().height : 0,
      ikon: ikon ? ikon.getBoundingClientRect().width : 0,
      etikett: etikett ? parseFloat(getComputedStyle(etikett).fontSize) : 0,
      huvudIkon: huvudIkon ? huvudIkon.getBoundingClientRect().width : 0,
      huvudPlusVisas: huvudPlus ? getComputedStyle(huvudPlus).display !== "none" : null,
      // ⛔ RADENS EGEN BREDD och inte fönstrets: en klassisk rullningslist (Chromium utan touch-emulering,
      // `scrollbar-gutter: stable` i basskiktet) tar 15 px av raden, och "mitt i raden" är mitten av det som ritas.
      bredd: nav.getBoundingClientRect().width,
    };
  });
  krav(m !== null, "bottenraden: hittades inte med `fasta`.");
  if (m) {
    const namn = m.poster.map((p) => p.namn);
    matt.push(`bottenraden x: ${m.poster.map((p) => `${p.namn}@${p.x.toFixed(0)}+${p.w.toFixed(0)}`).join(" ")}`);
    matt.push(`bottenraden: ${namn.join(" | ")}; höjd ${m.hojd} px, ikon ${m.ikon} px, etikett ${m.etikett} px, huvudets plus ${m.huvudPlusVisas ? "syns" : "gömt"}`);
    krav(JSON.stringify(namn) === JSON.stringify(["Idag", "Kalender", "Skapa", "Verktyg", "Meny"]), `bottenraden: ordningen är ${namn.join(", ")}, väntat Idag, Kalender, Skapa (stort plus), Verktyg, Meny.`);
    const plus = m.poster.find((p) => p.namn === "Skapa");
    krav(!!plus && Math.abs(plus.w - 56) < 0.5 && Math.abs(plus.h - 56) < 0.5, `bottenraden: plusset är ${plus?.w}x${plus?.h} px, väntat 56x56.`);
    krav(!!plus && Math.abs(plus.mitt - m.bredd / 2) <= 2, `bottenraden: plusset ligger på x=${plus?.mitt.toFixed(1)}, väntat mitt i raden (${m.bredd / 2}).`);
    // ⛔ 0.62.0 (bolag-ops#565): 68 = rad 56 plus lyft 12 (`--bottom-nav-h` är summan). Ikonens LÄGE mäts i avsnitt 6b; höjden här
    // är bara att summan faktiskt nådde raden.
    krav(Math.abs(m.hojd - 68) < 0.5, `bottenraden: höjd ${m.hojd} px, väntat 68 (rad 56 plus --bottom-nav-lyft 12, bolag-ops#565).`);
    krav(Math.abs(m.ikon - 24) < 0.5, `bottenraden: ikonen är ${m.ikon} px, väntat 24 (bolag-ops#563: "Svårt att träffa dom med fingret").`);
    krav(Math.abs(m.huvudIkon - 24) < 0.5, `huvudet 390: inkorgens ikon är ${m.huvudIkon} px, väntat 24 (bolag-ops#563: "Svårt att träffa dom med fingret").`);
    krav(Math.abs(m.etikett - 10) < 0.5, `bottenraden: etiketten är ${m.etikett} px, väntat 10 (SS \`text-[10px]\`).`);
    krav(m.huvudPlusVisas === false, "bottenraden: huvudets plus syns också i mobil. Väntat ETT plus per yta: det i huvudet gömt när bottenradens finns.");
  }
  if (bildmapp) {
    await page.screenshot({ path: path.join(bildmapp, "bottenrad-mobil.png") });
    await page.getByRole("button", { name: "Meny" }).last().click();
    await page.waitForSelector('[role="dialog"]');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(bildmapp, "bottenrad-meny-mobil.png") });
  }
  await context.close();
}

// ══ 6b. TRÄFFYTAN DÄR ETT TRYCK FAKTISKT LANDAR, OCH BOTTENRADENS LYFT (0.62.0, bolag-ops#565) ═══
// CP 2026-10-06: "Fortfarande lite svårt att träffa ikonerna i header och bottenlagen. Skulle vilja att de kom upp några
// pixlar. Är det förra ärendet utfört? Ser ingen skillnad ännu."
//
// ⛔ VARFÖR `elementFromPoint` OCH INTE ELEMENTETS ELLER PSEUDOELEMENTETS STORLEK. Avsnitt 2 mätte till 0.61 att
// huvudknapparnas osynliga `::after` var 44x44 och var grönt. I 390 px var den FAKTISKA träffytan 36x44 eller 38x44:
// knapparna står 2 px isär, så 44-ytan låg under grannen och grannen vann trycket. Storleken på en yta säger inte var
// ett finger landar; webbläsarens träffprov gör det. Därför frågas webbläsaren, punkt för punkt, vilket element ett
// tryck träffar, utåt från knappens mitt i fyra riktningar, och träffytan är den sammanhängande sträckan där svaret är
// knappen själv (eller något inuti den).
//
// ⛔ LYFTET: ikonens mitt minst 81 px över skärmens underkant med emulerad hemindikator (safe 34) och minst 47 med safe 0,
// och ikonens överkant 8 px under radens överkant i alla lägen (läget bestäms uppifrån, SS `MobileTabBar` paddingTop 8).
// 0.59.1 gjorde raden 8 px högre men ikonen var centrerad och steg bara 4 px; ett mål på ikonens läge och inte på radens
// höjd är det som hade fångat det.
//
// ⛔ GOLV: minst 5 kontroller i huvudet i `full` och `utanmeny` (3 i `fasta`, som bara har märke, inkorg och avatar) och 5 i
// bottenraden i varje läge, annars rött (tomt underlag). Vid 768-1023 px skrivs träffytorna ut (golv 4) men krävs inte, se nedan.

/**
 * Den faktiska träffytan för varje synlig kontroll som matchar `sel`, mätt med `elementFromPoint`.
 * Steg 0,25 px utåt från mitten, högst 40 px åt varje håll. Bredd och höjd är summan av de två riktningarna.
 * @param {any} page @param {string} sel
 * @returns {Promise<{ namn: string, w: number, h: number, synligW: number, synligH: number, mittTraff: boolean }[]>}
 */
async function matTraffyta(page, sel) {
  return page.evaluate((/** @type {string} */ s) => {
    return [...document.querySelectorAll(s)]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
      })
      .map((el) => {
        const q = el.getBoundingClientRect();
        const cx = q.x + q.width / 2;
        const cy = q.y + q.height / 2;
        const traff = (/** @type {number} */ x, /** @type {number} */ y) => {
          const h = document.elementFromPoint(x, y);
          return !!h && (h === el || el.contains(h));
        };
        const ut = (/** @type {number} */ dx, /** @type {number} */ dy) => {
          let d = 0;
          while (d < 40 && traff(cx + dx * (d + 0.25), cy + dy * (d + 0.25))) d += 0.25;
          return d;
        };
        return {
          namn: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24),
          w: ut(-1, 0) + ut(1, 0),
          h: ut(0, -1) + ut(0, 1),
          synligW: q.width,
          synligH: q.height,
          mittTraff: traff(cx, cy),
        };
      });
  }, sel);
}

if (!utanFasta) {
  const lagen = /** @type {const} */ ([
    { namn: "390x844 hemskärm (safe 47/34)", vp: { width: 390, height: 844 }, top: 47, bot: 34, mal: 81 },
    { namn: "390x844 Safari (safe 0)", vp: { width: 390, height: 844 }, top: 0, bot: 0, mal: 47 },
    { namn: "375x667 SE (safe 20/0)", vp: { width: 375, height: 667 }, top: 20, bot: 0, mal: 47 },
    // 0.62.0 (granskningen av #261): de smalaste telefonerna, där ett huvud med fem åtgärder svämmade över utan `meny`.
    { namn: "360x740 (safe 24/0)", vp: { width: 360, height: 740 }, top: 24, bot: 0, mal: 47 },
    { namn: "320x568 (safe 20/0)", vp: { width: 320, height: 568 }, top: 20, bot: 0, mal: 47 },
  ]);
  for (const l of lagen) {
    // `utanmeny`: skalet utan `meny`, fem åtgärder plus avataren (granskningen av #261).
    for (const scen of ["fasta", "full", "utanmeny"]) {
      const { page, context } = await oppna(scen, l.vp, standardtema, 2);
      await page.evaluate(([t, b]) => {
        document.documentElement.style.setProperty("--safe-top", `${t}px`);
        document.documentElement.style.setProperty("--safe-bottom", `${b}px`);
      }, [l.top, l.bot]);
      await page.waitForTimeout(150);
      const etikett = `${scen} ${l.namn}`;
      const huvud = await matTraffyta(page, "header a, header button");
      const botten = await matTraffyta(page, 'nav[aria-label="Snabbnavigering"] a, nav[aria-label="Snabbnavigering"] button');
      // Golvet i huvudet: `full` har gruppväxlare, tema, inkorg, sök och avatar (5), `utanmeny` gruppväxlare, tema, inkorg,
      // påminnelser och avatar (5, sök och fråga har flyttat till arket); `fasta` har märke, inkorg och avatar (3).
      const golv = scen === "fasta" ? 3 : 5;
      krav(huvud.length >= golv, `träffytan ${etikett}: bara ${huvud.length} kontroller lästa i huvudet, väntat minst ${golv}. Fel scenario.`);
      krav(botten.length >= 5, `träffytan ${etikett}: bara ${botten.length} kontroller lästa i bottenraden, väntat minst 5. Fel scenario.`);
      // Större knappar får inte köpas med ett huvud som flödar ut: ingen horisontell överflödning och inget utanför fönstret.
      const flode = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, klient: document.documentElement.clientWidth, hoger: Math.max(0, ...[...document.querySelectorAll("header a, header button")].map((e) => e.getBoundingClientRect().right)) }));
      krav(flode.scroll <= flode.klient && flode.hoger <= l.vp.width + 0.5, `träffytan ${etikett}: huvudet flödar över (scrollWidth ${flode.scroll}, clientWidth ${flode.klient}, längst ut ${flode.hoger.toFixed(1)}).`);
      matt.push(`träffytan ${etikett}: huvudet ${huvud.map((k) => `${k.namn} ${k.w}x${k.h}`).join(", ")}; bottenraden ${botten.map((k) => `${k.namn} ${k.w}x${k.h}`).join(", ")}`);
      for (const [yta, lista] of /** @type {const} */ ([["huvudet", huvud], ["bottenraden", botten]])) {
        for (const k of lista) {
          // 43,5 och inte 44: provet går i steg om 0,25 px från mitten, så en 44 px yta mäts till 43,5-44 beroende på halvpixlar.
          krav(k.mittTraff && k.w >= 43.5 && k.h >= 43.5, `träffytan ${etikett}: ${yta}s "${k.namn}" träffas på ${k.w}x${k.h} px (ritad ${k.synligW.toFixed(1)}x${k.synligH.toFixed(1)}), väntat minst 44x44 där ett tryck faktiskt landar.`);
        }
      }
      // Lyftet: bara i `fasta` (bottenraden med plus är den CP använder), ikoner i flikarna och Meny, inte den runda knappen.
      if (scen === "fasta") {
        const lyft = await page.evaluate((/** @type {number} */ bot) => {
          const nav = document.querySelector('nav[aria-label="Snabbnavigering"]');
          const rad = nav?.firstElementChild;
          if (!nav || !rad) return null;
          const radTop = rad.getBoundingClientRect().top;
          const vh = window.innerHeight;
          return [...nav.querySelectorAll("a, button")]
            .filter((el) => el.querySelector("svg") && !el.hasAttribute("data-talk-knapp") && el.getAttribute("aria-label") !== "Skapa")
            .map((el) => {
              const s = /** @type {Element} */ (el.querySelector("svg")).getBoundingClientRect();
              return { namn: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 12), mittOverKant: vh - (s.top + s.height / 2), franRadTop: s.top - radTop, bot };
            });
        }, l.bot);
        krav(lyft !== null && lyft.length >= 4, `lyftet ${etikett}: bara ${lyft?.length ?? 0} ikoner i bottenraden, väntat minst 4 (flikar och Meny).`);
        if (lyft) {
          matt.push(`lyftet ${etikett}: ${lyft.map((p) => `${p.namn} mitt ${p.mittOverKant.toFixed(1)} px över kanten, överkant ${p.franRadTop.toFixed(1)} under radens`).join("; ")}`);
          for (const p of lyft) {
            krav(p.mittOverKant >= l.mal - 0.25, `lyftet ${etikett}: ikonen i "${p.namn}" har sin mitt ${p.mittOverKant.toFixed(1)} px över skärmens underkant, väntat minst ${l.mal} (bolag-ops#565: "kom upp några pixlar").`);
            krav(Math.abs(p.franRadTop - 8) <= 0.5, `lyftet ${etikett}: ikonen i "${p.namn}" står ${p.franRadTop.toFixed(1)} px under radens överkant, väntat 8 (läget bestäms uppifrån, SS paddingTop 8, inte av centrering).`);
          }
        }
        // ⛔ DEN RUNDA KNAPPENS LYFT (granskningen av #261): överkanten ska ligga `--bottom-nav-overhang` minus ringen (4 px)
        // ovanför radens överkant, alltså 12 px i dag. Talet läses ur tokenen med ett provelement, inte ur källan, så att
        // tokenen och knappen inte kan glida isär utan att det syns. Med `translate-y-0` var allt annat grönt.
        const knapp = await page.evaluate(() => {
          const nav = document.querySelector('nav[aria-label="Snabbnavigering"]');
          const rad = nav?.firstElementChild;
          const b = nav?.querySelector('button[aria-label="Skapa"]');
          const prov = document.createElement("div");
          prov.style.cssText = "position:absolute;visibility:hidden;width:1px;height:var(--bottom-nav-overhang)";
          document.body.appendChild(prov);
          const overhang = prov.getBoundingClientRect().height;
          prov.remove();
          if (!rad || !b) return null;
          return { lyft: rad.getBoundingClientRect().top - b.getBoundingClientRect().top, overhang };
        });
        krav(knapp !== null && knapp.overhang > 0, `knappens lyft ${etikett}: ${knapp === null ? "knappen eller raden hittades inte" : "--bottom-nav-overhang gick inte att mäta"}.`);
        if (knapp && knapp.overhang > 0) {
          const vantat = knapp.overhang - 4;
          matt.push(`knappens lyft ${etikett}: överkanten ${knapp.lyft.toFixed(1)} px ovanför radens överkant, väntat ${vantat} (overhang ${knapp.overhang} minus ringen 4)`);
          krav(Math.abs(knapp.lyft - vantat) <= 0.5, `knappens lyft ${etikett}: den runda knappens överkant står ${knapp.lyft.toFixed(1)} px ovanför radens överkant, väntat ${vantat} (--bottom-nav-overhang ${knapp.overhang} minus ringen 4).`);
        }
      }
      // ⛔ EN FLYTTAD ÅTGÄRD FÖRSVINNER INTE TYST: utan `meny` ska Sök och Fråga finnas som rader i bottenradens ark.
      if (scen === "utanmeny") {
        await page.getByRole("button", { name: "Meny" }).last().click();
        await page.waitForSelector('[role="dialog"]');
        const rader = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] a')].map((a) => (a.textContent || "").trim()));
        matt.push(`arket ${etikett}: arkets rader ${rader.join(", ") || "(inga)"}`);
        for (const namn of ["Sök", "Fråga"]) krav(rader.includes(namn), `arket ${etikett}: "${namn}" finns varken i huvudet eller som rad i bottenradens ark (rader: ${rader.join(", ") || "inga"}).`);
      }
      await context.close();
    }
  }
}

// 6b, surfplattan (0.87.0, #262). 768-1023 px är `md` men fortfarande en tumme, och 1024 px är första `lg`.
// Krav, inte en utskrift: inga kontroller i huvudet överlappar, varje namngiven knapp träffas på minst 44x44,
// och sidan rullar inte i sidled. Rött mot 0.83.0 (flikarna låg ovanpå växlare och plus, knapparna var 36 px).
// En funktion, så att `--bara-surfplatta` kan köra den ensam. Hela körningen anropar den här.
async function surfplattaOchAktivitet() {
for (const bredd of [768, 834, 900, 1023, 1024]) {
  for (const scen of ["full", "talk", "utanmeny"]) {
    const { page, context } = await oppna(scen, { width: bredd, height: 900 });
    const kluster = await matTraffyta(page, "header a[aria-label], header button[aria-label]");
    krav(kluster.length >= 4, `träffytan ${scen} ${bredd} px: bara ${kluster.length} knappar med namn i huvudet, väntat minst 4.`);
    const under = kluster.filter((k) => !(k.mittTraff && k.w >= 43.5 && k.h >= 43.5));
    matt.push(`träffytan ${scen} ${bredd} px: ${kluster.map((k) => `${k.namn} ${k.w}x${k.h}`).join(", ")}; under 44x44: ${under.length ? under.map((k) => k.namn).join(", ") : "inga"}`);
    for (const k of kluster) {
      krav(k.mittTraff && k.w >= 43.5 && k.h >= 43.5, `träffytan ${scen} ${bredd} px: "${k.namn}" träffas på ${k.w}x${k.h} px (ritad ${k.synligW.toFixed(1)}x${k.synligH.toFixed(1)}), väntat minst 44x44.`);
    }
    const yta = await page.evaluate(() => {
      const dok = document.documentElement;
      const els = [...document.querySelectorAll("header a, header button")].filter((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
      });
      const poster = els.map((el) => {
        const r = el.getBoundingClientRect();
        return { namn: (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28), x: r.x, y: r.y, r: r.right, b: r.bottom };
      });
      const par = [];
      for (let i = 0; i < poster.length; i++) {
        for (let j = i + 1; j < poster.length; j++) {
          const dx = Math.min(poster[i].r, poster[j].r) - Math.max(poster[i].x, poster[j].x);
          const dy = Math.min(poster[i].b, poster[j].b) - Math.max(poster[i].y, poster[j].y);
          if (dx > 0.5 && dy > 0.5) par.push(`${poster[i].namn} x ${poster[j].namn} (${dx.toFixed(1)}x${dy.toFixed(1)})`);
        }
      }
      return { scroll: dok.scrollWidth, klient: dok.clientWidth, bodyScroll: document.body.scrollWidth, bodyKlient: document.body.clientWidth, par, antal: poster.length };
    });
    krav(yta.antal >= 4, `huvudet ${scen} ${bredd} px: bara ${yta.antal} synliga kontroller, väntat minst 4.`);
    krav(yta.par.length === 0, `huvudet ${scen} ${bredd} px: kontroller överlappar: ${yta.par.join("; ")}.`);
    // ⛔ INTE `scrollWidth === clientWidth` PÅ `documentElement`. `html` har `scrollbar-gutter: stable`
    // (tokens.css, bolag-ops#143): Chrome rapporterar clientWidth som fönstret och scrollWidth som innehållsytan,
    // 15 px smalare, på varje bredd, också före den här ändringen. Likhet skulle vara röd utan horisontell
    // överflödning. Kravet är därför ingen överflödning, och att bodyns egen ruta inte rullar i sidled.
    krav(yta.scroll <= yta.klient, `huvudet ${scen} ${bredd} px: horisontell överflödning, scrollWidth ${yta.scroll} > clientWidth ${yta.klient}.`);
    krav(yta.bodyScroll === yta.bodyKlient, `huvudet ${scen} ${bredd} px: bodyn rullar i sidled, scrollWidth ${yta.bodyScroll} mot clientWidth ${yta.bodyKlient}.`);
    if (bildmapp && ((bredd === 768 && scen === "full") || (bredd === 1024 && scen === "talk"))) {
      await page.screenshot({ path: path.join(bildmapp, `huvud-${bredd}-${scen}.png`), clip: { x: 0, y: 0, width: bredd, height: 80 } });
    }
    await context.close();
  }
}

// ══ 6c. AKTIVITETENS UTFÄLLNING DUBBLERAR INTE RADEN (0.87.0, #321) ══════════
// CP 2026-10-07, lifehub.app#119: rubrik och text står två gånger när raden fälls ut.
{
  const { page, context } = await oppna("aktivitet", { width: 390, height: 844 });
  const rad = page.getByRole("button", { name: /Hämtade transaktioner/ });
  await rad.click();
  const rubrik = await page.getByText("Hämtade transaktioner", { exact: true }).count();
  const detalj = await page.getByText("42 poster", { exact: true }).count();
  krav(rubrik === 1, `aktivitet 390 px: rubriken syns ${rubrik} gånger efter utfällning, väntat 1.`);
  krav(detalj === 1, `aktivitet 390 px: texten syns ${detalj} gånger efter utfällning, väntat 1.`);
  krav((await page.getByText("sync_lf.py").count()) === 1, "aktivitet 390 px: källan saknas i utfällningen.");
  krav((await page.getByRole("link", { name: "Öppna ärendet" }).count()) === 1, "aktivitet 390 px: länken saknas i utfällningen.");
  const flode = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, klient: document.documentElement.clientWidth, bodyScroll: document.body.scrollWidth, bodyKlient: document.body.clientWidth }));
  // Samma gutter som i 6b: documentElement är 15 px isär av `scrollbar-gutter: stable`, utan att sidan rullar i sidled.
  krav(flode.scroll <= flode.klient, `aktivitet 390 px: horisontell överflödning, scrollWidth ${flode.scroll} > clientWidth ${flode.klient}.`);
  krav(flode.bodyScroll === flode.bodyKlient, `aktivitet 390 px: bodyn rullar i sidled, scrollWidth ${flode.bodyScroll} mot clientWidth ${flode.bodyKlient}.`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "aktivitet-utfald-390.png"), clip: { x: 0, y: 0, width: 390, height: 520 } });
  await context.close();
}

// Bibliotekets flikrad. 0.87.0 (lane 11) bröt raden för att "Länkar" slutade på x 411. Orsaken var flexbarnets
// min-width: auto, så sidan rullade. 0.88.0: en rad som själv rullar, och radens ruta ligger i bodyn.
{
  const { page, context } = await oppna("bibliotek", { width: 390, height: 844 });
  const m = await page.evaluate(() => {
    const list = document.querySelector('[role="tablist"]');
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const ul = list ? list.getBoundingClientRect() : null;
    const en = tabs.reduce((h, t) => Math.max(h, t.getBoundingClientRect().height), 0);
    const aktiv = tabs.find((t) => t.getAttribute("aria-selected") === "true");
    const ar = aktiv ? aktiv.getBoundingClientRect() : null;
    return {
      finns: !!list && tabs.length >= 3,
      sw: list ? list.scrollWidth : 0,
      cw: list ? list.clientWidth : 0,
      radHojd: ul ? ul.height : 0,
      enHojd: en,
      vanster: ul ? ul.left : 0,
      hoger: ul ? ul.right : 0,
      body: document.body.clientWidth,
      synlig: ar ? ar.left >= -1 && ar.right <= window.innerWidth + 1 : false,
      namn: tabs.map((t) => (t.textContent || "").trim()),
      dok: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  matt.push(`bibliotek 390 px: flikar ${m.namn.join(", ") || "(inga)"}, rad ${m.sw}/${m.cw}, höjd ${m.radHojd.toFixed(0)}/${m.enHojd.toFixed(0)}, ruta ${m.vanster.toFixed(0)}-${m.hoger.toFixed(0)}, body ${m.body}`);
  krav(m.finns, `bibliotek 390 px: ${m.namn.length} flikar, väntat minst 3 (Alla, Anteckningar, Länkar).`);
  krav(m.radHojd < m.enHojd + 28, `bibliotek 390 px: flikraden är ${m.radHojd.toFixed(0)} px, en flik ${m.enHojd.toFixed(0)} px. Väntat en rad (en andra rad av flikar är högre än så).`);
  krav(m.hoger <= m.body + 1 && m.vanster >= -1, `bibliotek 390 px: flikradens ruta är ${m.vanster.toFixed(1)}-${m.hoger.toFixed(1)}, bodyn är ${m.body} px bred.`);
  krav(m.synlig, "bibliotek 390 px: den valda fliken ligger utanför skärmen.");
  krav(m.dok <= 0, `bibliotek 390 px: sidan flödar ${m.dok} px i sidled.`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "bibliotek-flikar-390.png"), clip: { x: 0, y: 0, width: 390, height: 420 } });
  await context.close();
}

// Anteckningens Tillbaka (CP 2026-10-09). Spökknappen har ingen chevron och ordet sitter i mitten av en utsträckt knapp.
{
  const { page, context } = await oppna("bibliotekdetalj", { width: 390, height: 844 });
  const m = await page.evaluate(() => {
    // (cllp/lifehub.app#1473) På telefon är en öppen post en detalj: skalets smala rad bär pilen (bara en ikon, namnet i aria-label), och sidan ritar ingen egen.
    const knapp = document.querySelector("[data-ops-detaljrad] [data-ops-detalj-tillbaka]") ?? [...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Tillbaka");
    if (!knapp) return { finns: false };
    const r = knapp.getBoundingClientRect();
    const svg = knapp.querySelector("svg");
    const sr = svg ? svg.getBoundingClientRect() : null;
    const ord = knapp.querySelector("span");
    const o = ord ? ord.getBoundingClientRect() : null;
    return {
      finns: true,
      svg: !!svg,
      svgW: sr ? sr.width : 0,
      vanster: r.left,
      bredd: r.width,
      ordVanster: o ? o.left : -1,
      mitt: o ? o.left + o.width / 2 : -1,
      fonster: window.innerWidth,
    };
  });
  matt.push(`bibliotek detalj 390 px: ${JSON.stringify(m)}`);
  krav(m.finns && m.svg && m.svgW >= 18, `bibliotek detalj 390 px: Tillbaka saknar chevron (${JSON.stringify(m)}).`);
  krav(m.vanster < 40 && m.bredd < 200, `bibliotek detalj 390 px: knappen är ${m.bredd.toFixed(0)} px bred och börjar på x ${m.vanster.toFixed(0)}. Väntat vänsterställd, inte utsträckt över sidan.`);
  krav(m.mitt < 0 || m.mitt < m.fonster / 2, `bibliotek detalj 390 px: ordets mitt är x ${m.mitt.toFixed(0)} i ett fönster på ${m.fonster}.`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "bibliotek-detalj-390.png"), clip: { x: 0, y: 0, width: 390, height: 520 } });
  // ⛔ 0.90.4 gav raden ⋮ med namnet "Åtgärder för Protokoll". `name: "Protokoll"` är en delsträng,
  // så den träffar både listans rad och åtgärdsknappen. Mätt 2026-10-10 mot 0.91.0: efter Tillbaka är
  // detaljen borta och den exakta raden 1, men delsträngen är 2, och vakten var röd fast listan var tillbaka.
  // Check på main har varit röd på den raden sedan 0.90.4. Exakt namn mäter raden. Detaljen ska vara borta.
  await page.getByRole("button", { name: "Tillbaka", exact: true }).click();
  const lista = await page.getByRole("button", { name: "Protokoll", exact: true }).count();
  const detaljKvar = await page.locator("[data-bibliotek-detalj]").count();
  krav(detaljKvar === 0 && lista === 1, `bibliotek detalj 390 px: Tillbaka kom inte tillbaka till listan (detalj ${detaljKvar}, raden Protokoll ${lista}).`);
  await context.close();
}

// Detaljhuvudet enhetligt (0.92.5). CP 2026-10-10: rubriken delade rad med ikon och Redigera och var för stor.
// Mönster: Tillbaka, ikon och ⋯ på en rad; rubrik på egen rad med rollen rubrik; ingen pennknapp bredvid titeln.
{
  for (const vp of [{ width: 390, height: 844, mark: "390" }, { width: 1280, height: 900, mark: "1280" }]) {
    const { page, context } = await oppna("bibliotekdetalj", vp);
    const m = await page.evaluate(() => {
      const huvud = document.querySelector("[data-bibliotek-detaljhuvud]");
      if (!huvud) return { finns: false };
      const rad = huvud.firstElementChild;
      // (cllp/lifehub.app#1473) På telefon är den öppna posten en detalj: pilen står i skalets smala rad, och rubriken står kvar i sidan för skärmläsare.
      const iDetalj = !!document.querySelector("[data-ops-detaljrad]");
      const tillbaka = iDetalj ? document.querySelector("[data-ops-detaljrad] [data-ops-detalj-tillbaka]") : [...(rad?.querySelectorAll("button") || [])].find((b) => (b.textContent || "").trim() === "Tillbaka");
      const ikon = rad?.querySelector("[data-bibliotek-ikon]");
      const meny = [...(rad?.querySelectorAll("button") || [])].find((b) => (b.getAttribute("aria-label") || "").startsWith("Åtgärder"));
      const rubrik = huvud.querySelector("h1");
      const stil = rubrik ? getComputedStyle(rubrik) : null;
      const tr = tillbaka?.getBoundingClientRect();
      const ir = ikon?.getBoundingClientRect();
      const mr = meny?.getBoundingClientRect();
      const rr = rubrik?.getBoundingClientRect();
      const sammaRad = (a, b) => a && b && Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < 20;
      const penna = [...document.querySelectorAll("button")].some((b) => (b.textContent || "").trim() === "Redigera");
      return {
        finns: true,
        tillbaka: !!tillbaka,
        ikon: !!ikon,
        meny: !!meny,
        rubrik: rubrik?.textContent || "",
        fontPx: stil ? parseFloat(stil.fontSize) : 0,
        chromeRad: iDetalj ? sammaRad(ir, mr) : sammaRad(tr, ir) && sammaRad(tr, mr),
        rubrikEgen: iDetalj ? !!rr : rr && tr ? rr.top >= tr.bottom - 1 : false,
        penna,
        dok: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    matt.push(`bibliotek detaljhuvud ${vp.mark}: ${JSON.stringify(m)}`);
    krav(m.finns && m.tillbaka && m.ikon && m.meny, `bibliotek detaljhuvud ${vp.mark}: chrome saknas (${JSON.stringify(m)}).`);
    krav(m.chromeRad, `bibliotek detaljhuvud ${vp.mark}: Tillbaka, ikon och ⋯ står inte på samma rad.`);
    krav(m.rubrikEgen && m.rubrik === "Protokoll", `bibliotek detaljhuvud ${vp.mark}: rubriken saknar egen rad (${JSON.stringify(m)}).`);
    // Rollen rubrik är 1rem (16 px). text-sida var 1.25rem (20 px).
    krav(m.fontPx > 0 && m.fontPx <= 16.5, `bibliotek detaljhuvud ${vp.mark}: rubriken är ${m.fontPx} px, väntat rollen rubrik (16 px).`);
    krav(!m.penna, `bibliotek detaljhuvud ${vp.mark}: pennan Redigera syns fortfarande bredvid rubriken.`);
    krav(m.dok <= 1, `bibliotek detaljhuvud ${vp.mark}: sidan flödar ${m.dok} px i sidled.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `bibliotek-detaljhuvud-${vp.mark}.png`), clip: { x: 0, y: 0, width: vp.width, height: 520 } });
    await page.getByRole("button", { name: "Åtgärder för Protokoll" }).click();
    const radera = await page.getByRole("menuitem", { name: "Radera" }).count();
    krav(radera === 1, `bibliotek detaljhuvud ${vp.mark}: Radera saknas i ⋯ (${radera}).`);
    await context.close();
  }
}

// Ljudraden (0.92.4). CP:s telefon: spelknappen låg på musikikonen, längden var 0:00, vågen en platt rand,
// och rubriken syntes inte.
// ⛔ ÄNDRAT (0.102.0): ljudet är ett kort som de andra posterna, som SessionStudios app (CP 2026-10-14: "Listningen och taggar i
// föregående bild."). Utanför skalet står en spelknapp på 44 px där ikonen står, rubriken, typen, längden och ⋯. Vågen hör till
// detaljen och skalets ark, inte till kortet. Det som står kvar från 0.92.4: knappen och rubriken överlappar inte, längden är
// riktig, rubriken syns, och ingen hopp- eller hastighetsknapp står i listan.
{
  for (const vp of [{ width: 390, height: 844, mark: "390" }, { width: 1280, height: 900, mark: "1280" }]) {
    const { page, context } = await oppna("bibliotekljud", vp);
    const m = await page.evaluate(() => {
      const kort = [...document.querySelectorAll('[data-bibliotek-kort="ljud"]')];
      const rad = kort.find((r) => [...r.querySelectorAll("button")].some((b) => b.getAttribute("aria-label") === "Hyllan i hallen")) || null;
      const play = rad ? [...rad.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") || "").startsWith("Spela")) : null;
      const titel = rad ? [...rad.querySelectorAll("span")].find((el) => (el.textContent || "").trim() === "Hyllan i hallen") : null;
      const meny = [...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") || "").startsWith("Åtgärder för Hyllan"));
      const pr = play ? play.getBoundingClientRect() : null;
      const tr = titel ? titel.getBoundingClientRect() : null;
      const mr = meny ? meny.getBoundingClientRect() : null;
      const overlap = pr && tr ? !(pr.right <= tr.left + 1 || tr.right <= pr.left + 1 || pr.bottom <= tr.top + 1 || tr.bottom <= pr.top + 1) : true;
      return {
        saknas: document.querySelector("[data-saknas]")?.textContent || "",
        antal: kort.length,
        play: pr ? { w: pr.width, h: pr.height } : null,
        titel: tr ? { w: tr.width, h: tr.height, text: titel?.textContent || "" } : null,
        meny: mr ? { w: mr.width, h: mr.height } : null,
        overlap,
        hopp: [...document.querySelectorAll("button")].some((b) => (b.getAttribute("aria-label") || "") === "10 sekunder bakåt" || (b.getAttribute("aria-label") || "").startsWith("Uppspelningshastighet")),
        langd: rad?.querySelector("[data-bibliotek-metarad]")?.textContent || "",
        rubriker: kort.map((k) => k.querySelector("button")?.getAttribute("aria-label") || ""),
        dok: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    matt.push(`bibliotek ljud ${vp.mark}: ${JSON.stringify(m)}`);
    krav(!m.saknas, `bibliotek ljud ${vp.mark}: ${m.saknas || "scenen ritades inte"}.`);
    krav(m.antal >= 2, `bibliotek ljud ${vp.mark}: ${m.antal} ljudkort, väntat 2.`);
    krav(m.play && m.play.w >= 43.5 && m.play.h >= 43.5, `bibliotek ljud ${vp.mark}: spelknappen är ${m.play ? `${m.play.w.toFixed(0)}x${m.play.h.toFixed(0)}` : "borta"}, väntat minst 44.`);
    krav(m.meny && m.meny.w >= 43.5 && m.meny.h >= 43.5, `bibliotek ljud ${vp.mark}: ⋯ är ${m.meny ? `${m.meny.w.toFixed(0)}x${m.meny.h.toFixed(0)}` : "borta"}, väntat minst 44.`);
    krav(m.titel && m.titel.h > 0 && m.titel.text.includes("Hyllan"), `bibliotek ljud ${vp.mark}: rubriken saknas (${JSON.stringify(m.titel)}).`);
    krav(!m.overlap, `bibliotek ljud ${vp.mark}: spelknappen överlappar rubriken.`);
    krav(!m.hopp, `bibliotek ljud ${vp.mark}: hopp eller hastighet syns i listan.`);
    krav(m.langd.includes("0:04"), `bibliotek ljud ${vp.mark}: metaraden är "${m.langd}", väntat längden 0:04.`);
    krav(m.rubriker.some((r) => r.startsWith("Röstinspelning")), `bibliotek ljud ${vp.mark}: fallback-rubriken saknas (${m.rubriker.join(" | ")}).`);
    krav(m.dok <= 1, `bibliotek ljud ${vp.mark}: sidan flödar ${m.dok} px i sidled.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `bibliotek-ljud-${vp.mark}.png`) });
    await context.close();
  }
  // ⛔ ÄNDRAT (0.102.0): hopp och hastighet syns först när ljudet startats (CP 2026-10-14: "Vad är detta med hastighet mm och
  // spolning när en låt/ljud inte ens har startat?"), och menyn har varken nedladdning eller hopp. Ladda ned står i detaljen.
  for (const vp of [{ width: 390, height: 844, mark: "390" }, { width: 1280, height: 900, mark: "1280" }]) {
    const { page, context } = await oppna("bibliotekljuddetalj", vp);
    const rubrik = await page.getByRole("heading", { name: "Hyllan i hallen" }).count();
    // Hoppen får stå avstängda (skalets kontroller, som SessionStudios ark), men inte gå att trycka på före start.
    const hopp = await page.getByRole("button", { name: "10 sekunder bakåt", disabled: false }).count();
    const hast = await page.getByRole("button", { name: /Uppspelningshastighet/ }).count();
    const ned = await page.getByRole("link", { name: /Ladda ned/ }).count();
    const spela = await page.getByRole("button", { name: /^Spela/ }).count();
    krav(rubrik === 1, `bibliotek ljud detalj ${vp.mark}: rubriken syns ${rubrik} gånger.`);
    krav(spela >= 1 && hopp === 0 && hast === 0 && ned === 1, `bibliotek ljud detalj ${vp.mark}: spela ${spela}, hopp ${hopp}, hastighet ${hast}, ladda ned ${ned}, väntat spela, ladda ned och inga hopp före start.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `bibliotek-ljud-detalj-${vp.mark}.png`) });
    await page.getByRole("button", { name: "Åtgärder för Hyllan i hallen" }).click();
    const menyNed = await page.getByRole("menuitem", { name: "Ladda ned" }).count();
    const menyHopp = await page.getByRole("menuitem", { name: "10 sekunder bakåt" }).count();
    const menyAlla = await page.getByRole("menuitem").count();
    krav(menyAlla >= 1 && menyNed === 0 && menyHopp === 0, `bibliotek ljud detalj ${vp.mark}: menyn har ${menyAlla} val, nedladdning ${menyNed} och hopp ${menyHopp}, väntat en kort meny utan dem.`);
    await context.close();
  }
  if (bildmapp) {
    const fore = path.join(rot, "docs", "jamforelser", "forebild-ss-bibliotek", "ss-inspelningar.png");
    if (fs.existsSync(fore)) {
      for (const mark of ["390", "1280"]) {
        const vansterFil = path.join(bildmapp, `bibliotek-ljud-${mark}.png`);
        if (!fs.existsSync(vansterFil)) continue;
        const context = await browser.newContext({ viewport: { width: 1100, height: 1400 }, deviceScaleFactor: 1 });
        const page = await context.newPage();
        const vanster = fs.readFileSync(vansterFil).toString("base64");
        const hoger = fs.readFileSync(fore).toString("base64");
        await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
          body { margin: 0; background: #f4f1ea; font-family: sans-serif; color: #1c1915; }
          .rad { display: flex; gap: 16px; padding: 16px; align-items: flex-start; }
          figure { margin: 0; max-width: 520px; }
          figcaption { font-size: 14px; margin-bottom: 8px; }
          img { max-height: 900px; max-width: 500px; width: auto; border: 1px solid #d9d3c7; background: white; }
        </style></head><body><div class="rad">
          <figure><figcaption>Ramverket, ${mark} px. Ljudrad: rubrik, datum och längd, spela, våg, meny.</figcaption><img src="data:image/png;base64,${vanster}" alt="Ramverket"></figure>
          <figure><figcaption>Förebild: ss-inspelningar.png</figcaption><img src="data:image/png;base64,${hoger}" alt="Förebild"></figure>
        </div></body></html>`);
        await page.screenshot({ path: path.join(bildmapp, `montage-ljud-${mark}.png`), fullPage: true });
        await context.close();
      }
    }
  }
}
}
await surfplattaOchAktivitet();

// ══ 7. MOBILHUVUDET FÅR ALDRIG FLÖDA ÖVER (0.30.1) ═══════════════════════════
// CP 2026-09-29 13:44, med bild från telefonen: märket, temaväljaren, gruppväxlarens namn, inkorg, sök, fråga och
// avataren låg ovanpå varandra i 390 px. Provet är appens VERKLIGA uppsättning med ett långt gruppnamn.
{
  const { page, context } = await oppna("full", { width: 390, height: 844 }, standardtema, 2);
  const m = await page.evaluate(() => {
    const dok = document.documentElement;
    const poster = [...document.querySelectorAll("header a, header button")]
      .map((el) => {
        const r = el.getBoundingClientRect();
        const namn = (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30);
        return { namn, x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom };
      })
      .filter((p) => p.w > 0 && p.h > 0);
    const gruppText = [...document.querySelectorAll("header button")].find((b) => (b.getAttribute("aria-label") || "").startsWith("Byt grupp"));
    const namnSpan = gruppText ? [...gruppText.querySelectorAll("span")].find((sp) => (sp.textContent || "").includes("Staiger")) : null;
    const gr = gruppText ? gruppText.getBoundingClientRect() : null;
    const gm = gruppText ? gruppText.querySelector("[data-gruppmarke]") : null;
    const gmr = gm ? gm.getBoundingClientRect() : null;
    // Ingen SYNLIG text "OPS HUB" (eller märkets rader) någonstans i huvudet, och märkeslänken till startsidan ritas inte alls.
    const ordmarke = [...document.querySelectorAll("header [data-marke], header a[href='/']")].filter((el) => el.getBoundingClientRect().width > 0);
    const synligText = [...document.querySelectorAll("header *")].filter((el) => el.children.length === 0 && /OPS\s*HUB/i.test(el.textContent || "") && el.getBoundingClientRect().width > 0 && !el.classList.contains("sr-only"));
    return {
      forsta: poster.length ? poster.reduce((a, b) => (b.x < a.x ? b : a)).namn : null,
      grupp: gr ? { x: gr.x, w: gr.width, h: gr.height } : null,
      marke: gmr ? { w: gmr.width, h: gmr.height } : null,
      ordmarke: ordmarke.length,
      synligText: synligText.length,
      poster,
      scroll: dok.scrollWidth,
      klient: dok.clientWidth,
      gruppNamnSynligt: namnSpan ? namnSpan.getBoundingClientRect().width > 0 : null,
      fraga: [...document.querySelectorAll("header a")].some((a) => a.getAttribute("aria-label") === "Fråga" && a.getBoundingClientRect().width > 0),
    };
  });
  krav(m.poster.length >= 5, `mobilhuvudet: bara ${m.poster.length} kontroller lästa i huvudet, väntat minst 5 (gruppväxlare, tema, inkorg, sök, avatar). Fel scenario.`);
  // 0.31.1 (CP 2026-09-29 18:40: "Header i mobil skall vi ta bort texten helt. VI behöver en bra Grupp-väljare-ikon i mobil istället för logga"):
  krav(m.ordmarke === 0 && m.synligText === 0, `mobilhuvudet 390 px: märket ritas (${m.ordmarke} märkeselement, ${m.synligText} synliga "OPS HUB"). Väntat inget märke och ingen text i mobilhuvudet.`);
  krav(m.grupp !== null && m.forsta !== null && m.forsta.startsWith("Byt grupp"), `mobilhuvudet 390 px: längst till vänster står "${m.forsta}", väntat gruppväxlaren.`);
  krav(m.grupp !== null && Math.abs(m.grupp.w - 44) < 0.5 && Math.abs(m.grupp.h - 44) < 0.5, `mobilhuvudet 390 px: gruppväxlarens träffyta är ${m.grupp?.w}x${m.grupp?.h} px, väntat 44x44.`);
  krav(m.marke !== null && m.marke.w > 0 && m.marke.h > 0, `mobilhuvudet 390 px: gruppmärket syns inte i gruppväxlaren.`);
  matt.push(`mobilhuvudet 390 px: ${m.poster.map((p) => `${p.namn}@${p.x.toFixed(0)}+${p.w.toFixed(0)}`).join(" ")}`);
  /** @type {string[]} */
  const over = [];
  for (let i = 0; i < m.poster.length; i += 1) {
    for (let j = i + 1; j < m.poster.length; j += 1) {
      const a = m.poster[i];
      const b = m.poster[j];
      const dx = Math.min(a.r, b.r) - Math.max(a.x, b.x);
      const dy = Math.min(a.b, b.b) - Math.max(a.y, b.y);
      if (dx > 0.5 && dy > 0.5) over.push(`"${a.namn}" och "${b.namn}" överlappar ${dx.toFixed(0)} px`);
    }
  }
  krav(over.length === 0, `mobilhuvudet 390 px: barn i huvudet ligger ovanpå varandra: ${over.join("; ")}.`);
  krav(m.scroll <= m.klient, `mobilhuvudet 390 px: horisontell överflödning, scrollWidth ${m.scroll} > clientWidth ${m.klient}.`);
  const ut = m.poster.filter((p) => p.r > 390.5 || p.x < -0.5);
  krav(ut.length === 0, `mobilhuvudet 390 px: ${ut.map((p) => p.namn).join(", ")} ligger utanför skärmen.`);
  matt.push(`mobilhuvudet 390 px: märkeselement ${m.ordmarke}, "OPS HUB" synligt ${m.synligText}, först "${m.forsta}", växlare ${m.grupp?.w}x${m.grupp?.h}, gruppmärke ${m.marke?.w}x${m.marke?.h}`);
  // ⛔ 0.312.0 (#727): under md är gruppikonen en egen knapp som öppnar gruppanelen, och namnet finns bara i dess `aria-label` (`null`: ingen
  // namnrad alls). Att knappen och märket finns kräver raderna ovan, så `null` här är inte ett tomt underlag.
  krav(m.gruppNamnSynligt !== true, "mobilhuvudet 390 px: gruppväxlaren visar gruppnamnet i klartext. Under md visas bara märket (SS har ingen namnrad i mobilhuvudet).");
  krav(m.fraga === false, "mobilhuvudet 390 px: Fråga ligger kvar i huvudet. Väntat: åtgärder utöver de tre som ryms flyttar till menyn under md.");
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "mobilhuvud-390.png"), clip: { x: 0, y: 0, width: 390, height: 140 } });
  await context.close();
}

// ══ 8. GRUPPPANELEN OCH LOGGAN PÅ DATOR, EXAKT SOM SS (0.30.1) ═══════════════
// SS `AppSidebar.jsx:51-59` (knappen överst i panelen) och `AppHeader.jsx:174-193` (loggan i en ruta lika bred som
// panelens innehåll, märkets vänsterkant på panelens). Panelen är 184/44 px BREDD men bär `px-0.5`, så dess innehåll är
// 180/40 px: exakt loggrutan (`--logo-bredd`/`--logo-bredd-infalld`).
for (const bredd of [1280, 1600]) {
  const { page, context } = await oppna("full", { width: bredd, height: 900 });
  /** @param {"utfalld"|"infalld"} lage */
  const mata = async (lage) =>
    page.evaluate(() => {
      const q = (/** @type {string} */ sel) => document.querySelector(sel);
      const box = q('header a[href="/"] > span');
      const panel = q('nav[aria-label="Mina grupper"]');
      const flik = q('header nav[aria-label="Huvudnavigering"] a');
      if (!box || !panel) return null;
      const b = box.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const cs = getComputedStyle(panel);
      const forst = /** @type {HTMLElement | null} */ (panel.firstElementChild);
      const fr = forst ? forst.getBoundingClientRect() : null;
      return {
        logoX: b.x,
        logoW: b.width,
        logoR: b.right,
        panelX: p.x,
        panelInnerX: p.x + parseFloat(cs.paddingLeft),
        panelY: p.y,
        panelInnerW: p.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
        forstTagg: forst ? forst.tagName : null,
        forstLabel: forst ? forst.getAttribute("aria-label") : null,
        forstW: fr ? fr.width : 0,
        forstTop: fr ? fr.y : 0,
        flikX: flik ? flik.getBoundingClientRect().x : null,
      };
    });
  const ut = await mata("utfalld");
  krav(ut !== null, `panelen ${bredd} px: märkesrutan eller panelen hittades inte. Fel scenario.`);
  if (ut) {
    await page.locator('nav[aria-label="Mina grupper"] > button').first().click();
    await page.waitForTimeout(350);
    const in_ = await mata("infalld");
    krav(in_ !== null, `panelen ${bredd} px: märkesrutan eller panelen hittades inte efter infällning.`);
    if (in_) {
      // ⛔ Den infällda remsan (0.30.1, SS `AppSidebar.jsx:54,77,89`): varje post är en 40x40-ruta med kant, märket 34 px
      // inuti, och den aktiva gruppen har accentkant. Före 0.30.1 var växlaren en naken chevron och märkena fyllde rutan.
      const rem = await page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Mina grupper"]');
        const rut = (/** @type {Element} */ el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          const barn = el.firstElementChild ? el.firstElementChild.getBoundingClientRect() : null;
          return { namn: el.getAttribute("aria-label") || "", w: r.width, h: r.height, kant: parseFloat(cs.borderTopWidth), kantFarg: cs.borderTopColor, markeW: barn ? barn.width : 0 };
        };
        const accent = (() => { const p = document.createElement("div"); p.style.borderTop = "1px solid var(--color-accent)"; document.body.appendChild(p); const c = getComputedStyle(p).borderTopColor; p.remove(); return c; })();
        return { poster: nav ? [...nav.querySelectorAll(":scope > button, ul button")].map(rut) : [], accent };
      });
      // ⛔ 0.35.0 (#190): ingen post "Alla mina grupper". Golvet är växlaren, scenens tre grupper och Skapa, alltså fem.
      krav(rem.poster.length >= 5, `remsan ${bredd} px: bara ${rem.poster.length} poster lästa, väntat minst 5 (växlare, tre grupper, skapa).`);
      krav(!rem.poster.some((p) => /^Alla/.test(p.namn)), `remsan ${bredd} px: en post heter ${JSON.stringify(rem.poster.filter((p) => /^Alla/.test(p.namn)).map((p) => p.namn))}. Läget "Alla mina grupper" är borttaget (0.35.0, #190).`);
      for (const p of rem.poster) {
        krav(Math.abs(p.w - 40) < 0.5 && Math.abs(p.h - 40) < 0.5 && p.kant >= 1, `remsan ${bredd} px: "${p.namn}" är ${p.w}x${p.h} px med kant ${p.kant}, väntat 40x40 med kant.`);
      }
      const gm = rem.poster.filter((p) => p.markeW > 0 && p.namn && !/^(Fäll|Skapa)/.test(p.namn));
      krav(gm.length >= 2 && gm.every((p) => Math.abs(p.markeW - 34) < 0.5), `remsan ${bredd} px: gruppmärkena är ${gm.map((p) => p.markeW).join(", ")} px, väntat 34 (SS GroupMark sizePx=34).`);
      const aktivRad = rem.poster.find((p) => p.namn.startsWith("Claes"));
      krav(!!aktivRad && aktivRad.kantFarg === rem.accent, `remsan ${bredd} px: aktiv grupp har kantfärg ${aktivRad?.kantFarg}, väntat accent (${rem.accent}).`);
      for (const [lage, v] of /** @type {const} */ ([["utfälld", ut], ["infälld", in_]])) {
        matt.push(`panelen ${bredd} px ${lage}: logo x ${v.logoX.toFixed(1)} bredd ${v.logoW.toFixed(1)}, panel x ${v.panelX.toFixed(1)} innerbredd ${v.panelInnerW.toFixed(1)}, första barn ${v.forstTagg} ${v.forstW.toFixed(0)} px`);
        // ⛔ 0.31.0: MOT PANELENS INNEHÅLL, inte dess ytterkant. CP: "centrerad över gruppmenyn": loggan står över kortens bredd, som börjar `--panel-kant` (2 px) in.
        krav(Math.abs(v.logoX - v.panelInnerX) <= 1, `panelen ${bredd} px ${lage}: märkesrutans vänsterkant ${v.logoX.toFixed(1)} mot panelinnehållets ${v.panelInnerX.toFixed(1)}. Väntat högst 1 px skillnad (SS \`AppHeader.jsx:174\`, CP 2026-09-29).`);
        krav(Math.abs(v.logoW - v.panelInnerW) <= 1, `panelen ${bredd} px ${lage}: märkesrutan är ${v.logoW.toFixed(1)} px bred mot panelens innehåll ${v.panelInnerW.toFixed(1)}. Väntat högst 1 px.`);
        krav(v.forstTagg === "BUTTON", `panelen ${bredd} px ${lage}: panelens första barn är ${v.forstTagg}, väntat knappen för in- och utfällning (SS \`AppSidebar.jsx:51\`).`);
        krav(Math.abs(v.forstW - v.panelInnerW) <= 1, `panelen ${bredd} px ${lage}: knappen överst är ${v.forstW.toFixed(1)} px bred, väntat full bredd (${v.panelInnerW.toFixed(1)}).`);
        krav(Math.abs(v.forstTop - v.panelY) <= 1, `panelen ${bredd} px ${lage}: knappen överst börjar ${(v.forstTop - v.panelY).toFixed(1)} px under panelens överkant, väntat 0.`);
        krav(v.flikX !== null && v.flikX >= v.logoR - 0.5, `panelen ${bredd} px ${lage}: toppradens första flik (x ${v.flikX}) börjar före märkesrutans högerkant (${v.logoR.toFixed(1)}).`);
      }
      // ⛔ 0.38.0 (#203): ÄNDRAT PROV. Hette "flyttade sig minst 20 (åt vänster)": märket krympte alltid från 180 till 40 px när panelen fälldes
      // in, så flikarna gick åt vänster. Sedan 0.38.0 står gruppens namn bredvid OH i det infällda läget (CP 2026-09-30: "OH | Travel"),
      // och OH + namn är bredare än det utfällda ordmärket, så flikarna går åt HÖGER. Det som provet skyddar är att flikarna FÖLJER märket
      // och inte står fast (SS `AppHeader.jsx:194`): de ska flytta sig minst 20 px åt det håll märkets bredd ändrats, och inte ligga
      // ovanpå det (raden över och märkesavsnittet mäter att de börjar efter namnet).
      krav(ut.flikX !== null && in_.flikX !== null && Math.abs(ut.flikX - in_.flikX) >= 20, `panelen ${bredd} px: toppradens flikar flyttade sig ${ut.flikX !== null && in_.flikX !== null ? (ut.flikX - in_.flikX).toFixed(0) : "?"} px när panelen fälldes in, väntat minst 20 åt endera hållet (de följer märkets bredd och börjar efter det, SS \`AppHeader.jsx:194\`).`);
    }
  }
  await context.close();
}

// Bilderna till montaget (regel 12): 1024 px bredd i skala 2, alltså samma skala och beskärning som SS-bildrutorna (1600 px = 800 CSS-px).
if (bildmapp) {
  const { page, context } = await oppna("full", { width: 1024, height: 460 }, standardtema, 2);
  for (const lage of ["utfalld", "infalld"]) {
    if (lage === "infalld") {
      await page.locator('nav[aria-label="Mina grupper"] > button').first().click();
      await page.waitForTimeout(350);
    }
    await page.screenshot({ path: path.join(bildmapp, `panel-${lage}-skala2.png`), clip: { x: 0, y: 0, width: 800, height: 450 } });
  }
  await context.close();
}

// ══ 9. HUB: VARJE MODUL ÄR ETT KORT, EN MODUL MED BARN HAR EN EGEN SIDA (0.30.1) ═
// CP 2026-09-29 13:44: "ekonomi skall vara expanderbar", ändrat samma dag till modulkort med räknare och infolinje, en
// modulsida med tillbaka-rad och barnen som mindre kort. Rullgardinen i toppraden har en chevron som fäller ut barnen.
for (const [namn, vp] of /** @type {const} */ ([["1280 px", { width: 1280, height: 900 }], ["390 px", { width: 390, height: 844 }]])) {
  const { page, context } = await oppna("hub", vp);
  const kort = page.locator("main ul[aria-label] > li > *");
  const antal = await kort.count();
  krav(antal === 4, `Hub ${namn}: ${antal} modulkort ritades, väntat 4 (fyra moduler, varje kort en länk).`);
  if (antal === 4) {
    const k = await page.evaluate(() =>
      [...document.querySelectorAll("main ul[aria-label] > li > *")].map((a) => {
        const r = a.getBoundingClientRect();
        const rader = [...a.querySelectorAll("span")].map((sp) => (sp.textContent || "").trim());
        return { text: /** @type {HTMLElement} */ (a).innerText.replace(/\s+/g, " ").trim(), x: r.x, y: Math.round(r.y), w: r.width, h: Math.round(r.height), flodar: a.scrollWidth > a.clientWidth + 1, rader };
      }),
    );
    matt.push(`Hub ${namn}: ${k.map((c) => `${c.text.slice(0, 22)} ${c.w.toFixed(0)}x${c.h}`).join(" | ")}`);
    const ekonomi = k.find((c) => c.text.startsWith("Ekonomi"));
    const schema = k.find((c) => c.text.startsWith("Schema"));
    const cutover = k.find((c) => c.text.startsWith("Cutover"));
    krav(!!ekonomi && ekonomi.text.includes("2") && ekonomi.text.includes("Skatten förfaller 12 oktober"), `Hub ${namn}: Ekonomi-kortet saknar räknaren 2 eller infolinjen ("${ekonomi?.text}").`);
    krav(!!schema && schema.text.includes("Inget nytt") && !/\b0\b/.test(schema.text), `Hub ${namn}: Schema med info null ska säga "Inget nytt" och ingen räknare ("${schema?.text}"), badge 0 ritas aldrig.`);
    krav(!!cutover && cutover.text === "Cutover", `Hub ${namn}: Cutover utan info och räknare ska bara bära namnet ("${cutover?.text}"): utelämnad info ritar ingenting.`);
    // Alla kort i en rad är lika höga.
    /** @type {Record<number, number[]>} */
    const rader = {};
    for (const c of k) (rader[c.y] ??= []).push(c.h);
    const olika = Object.entries(rader).filter(([, hs]) => Math.max(...hs) - Math.min(...hs) > 1);
    krav(olika.length === 0, `Hub ${namn}: kort i samma rad har olika höjd (${olika.map(([y, hs]) => `y=${y}: ${hs.join(", ")}`).join("; ")}).`);
    krav(k.every((c) => !c.flodar), `Hub ${namn}: text flödar ut ur ett kort (${k.filter((c) => c.flodar).map((c) => c.text.slice(0, 12)).join(", ")}).`);
    krav(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `Hub ${namn}: sidan flödar i sidled.`);
    // Ett klick öppnar modulen: ett kort utan barn är en riktig länk och appen får ett `onNavigate`. (0.31.2: Ekonomi, som har barn, fälls ut i stället, se avsnitt 19.)
    await kort.filter({ hasText: "Schema" }).click();
    const gick = await page.evaluate(() => window.__gick);
    krav(gick.length === 1 && gick[0] === "/schema", `Hub ${namn}: klick på Schema-kortet navigerade till ${JSON.stringify(gick)}, väntat ["/schema"].`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `hub-${vp.width}.png`), fullPage: true });
  }
  if (vp.width > 800) {
    // Hub-rullgardinen i toppraden: Ekonomi är en rad med chevron, barnen infällda tills den trycks.
    await page.getByRole("button", { name: "Visa sidorna under Verktyg" }).click();
    const dd = page.locator('[role="dialog"]');
    await dd.waitFor();
    const rad = dd.getByRole("button", { name: /Ekonomi/ });
    const harRad = (await rad.count()) === 1;
    krav(harRad, "Hub-rullgardinen: Ekonomi har ingen chevronknapp.");
    const lankar = () => dd.evaluate((el) => [...el.querySelectorAll("a")].filter((a) => a.getBoundingClientRect().height > 0).map((a) => a.textContent));
    const l0 = await lankar();
    krav(!l0.includes("Inkomster"), `Hub-rullgardinen: Ekonomis barn syns från början (${l0.join(", ")}), väntat infällt.`);
    krav(harRad && (await rad.getAttribute("aria-expanded")) === "false", 'Hub-rullgardinen: chevronen bär inte aria-expanded="false" från början.');
    if (harRad) {
      await rad.click();
      const l1 = await lankar();
      krav(l1.includes("Inkomster") && l1.includes("Bokslut"), `Hub-rullgardinen: barnen syns inte efter klick på chevronen (${l1.join(", ")}).`);
      krav((await rad.getAttribute("aria-expanded")) === "true", 'Hub-rullgardinen: chevronen bär inte aria-expanded="true" efter klick.');
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "hub-dropdown-utfalld.png"), clip: { x: 300, y: 0, width: 700, height: 520 } });
    }
  }
  await context.close();
}

// ══ 9b. MODULSIDAN: TILLBAKA-RAD OCH BARNEN SOM KORT (0.30.1) ════════════════
for (const [namn, vp] of /** @type {const} */ ([["1280 px", { width: 1280, height: 900 }], ["390 px", { width: 390, height: 844 }]])) {
  const { page, context } = await oppna("hubmodul", vp);
  const rad = page.locator('nav[aria-label="Var du är"]');
  krav((await rad.count()) === 1, `Modulsidan ${namn}: tillbaka-raden hittades inte.`);
  if ((await rad.count()) === 1) {
    const barn = await page.locator("main ul[aria-label] > li > a").evaluateAll((els) => els.map((a) => (a.textContent || "").trim()));
    matt.push(`Modulsidan ${namn}: ${barn.length} barnkort (${barn.join(" | ")})`);
    krav(barn.length === 6, `Modulsidan ${namn}: ${barn.length} barnkort, väntat 6.`);
    krav(barn[0]?.includes("1") && barn[0]?.includes("Ny faktura i går") && barn[1]?.includes("Inget nytt"), `Modulsidan ${namn}: barnkorten bär inte räknare och info ("${barn[0]}", "${barn[1]}").`);
    const tillbaka = rad.getByRole("link", { name: "Tillbaka till Verktyg" });
    // ⛔ PÅ TELEFONEN ÄR LÄNKEN DOLD (0.322.1, lifehub.app#1337, CP 2026-12-15: "istället för att få hela utrymmet"). Vägen ut är bottenraden.
    // Rubriken står kvar överst. Från `md` står länken kvar och mäts som förut.
    if (vp.width < 768) {
      krav((await tillbaka.count()) === 0, `Modulsidan ${namn}: tillbaka-länken syns på telefonen, väntat dold (0.322.1, #1337).`);
      krav((await page.locator("h1").count()) === 1 && (await page.locator("h1").textContent()) === "Ekonomi", `Modulsidan ${namn}: modulens namn saknas som rubrik.`);
      await context.close();
      continue;
    }
    const harTillbaka = (await tillbaka.count()) === 1;
    krav(harTillbaka, `Modulsidan ${namn}: länken "Tillbaka till Verktyg" hittades inte (0.31.2: en textlänk, inte "‹ Hub / Ekonomi").`);
    if (!harTillbaka) { await context.close(); continue; }
    krav((await tillbaka.getAttribute("href")) === "/hub", `Modulsidan ${namn}: tillbaka-länken leder inte till /hub.`);
    krav((await page.locator("h1").count()) === 1 && (await page.locator("h1").textContent()) === "Ekonomi", `Modulsidan ${namn}: modulens namn saknas som rubrik under tillbaka-länken.`);
    krav(((await tillbaka.boundingBox())?.height ?? 0) >= 44, `Modulsidan ${namn}: tillbaka-länken är under 44 px hög (tumme).`);
    await tillbaka.click();
    const gick = await page.evaluate(() => window.__gick);
    krav(gick.length === 1 && gick[0] === "/hub", `Modulsidan ${namn}: tillbaka gick till ${JSON.stringify(gick)}, väntat ["/hub"].`);
    if (bildmapp) {
      await page.setViewportSize(vp);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(bildmapp, `hubmodul-${vp.width}.png`), clip: { x: 0, y: 0, width: vp.width, height: vp.width > 800 ? 560 : 844 } });
    }
  }
  await context.close();
}

// ══ 9c. HUBBEN PER GRUPP OCH MODULENS INSIDA (0.37.0, #184) ════════════════════
// CP 2026-09-30: "Ekonomi är EN modul. Inte massa moduler med komponenter." Hubben visar den aktiva gruppens moduler och inget
// annat, och en modul har en egen insida med sin egen navigation. Mått vid 390 och 1280:
//   (a) en grupp med Ekonomi: EN ruta, en länk till /ekonomi med namnet och ingen infolinje och inga delar på rutan (0.239.0,
//       rutorna; före det ett kort med chevron, 0.83.0), minst 44 px hög och bred, klick navigerar; (i) är det enda som fälls ut
//       (0.240.0): panelen hamnar under rutan i rutnätets hela bredd, rutan får en ring, och Escape stänger med fokus tillbaka;
//       på dator listar toppradens rullgardin bara modulen (inga chevronrader, inga delar).
//   (b) en grupp utan moduler: rubriken och en rad med gruppens namn, inga kort, ingen tom yta.
//   (c) en grupp med en modul appen inte registrerat: kortet för Ekonomi OCH en synlig rad som säger vilken som inte visas.
//   (d) modulens insida: tillbaka till /hub, rubriken, fjorton länkar, EN öppen del med en synlig accentlinje under,
//       varje länk minst 44 px hög, och den öppna delen syns också när den är den sista.
//       ⛔ 0.88.0: EN rad, som rullar i sidled när fjorton delar inte får plats. 0.87.0 bröt raden. Det löste att sidan
//       flödade (orsaken var flexbarnets min-width: auto, inte att raden saknade brytning) och gav Ekonomi många rader
//       på telefonen. Golvet är att raden är högst en länk plus en rullningslist, att radens ruta ligger i bodyn, och
//       att den öppna delen syns. På 390 px ska raden rulla: fjorton delar ryms inte.
// Ingen horisontell överflödning någonstans. ⛔ GOLV: varje delmätning kräver att det den mäter fanns.
// En funktion, så att `--bara-9c` kan köra den ensam. Hela körningen anropar den här.
async function hubbPerGrupp() {
for (const [namn, vp] of /** @type {const} */ ([["1280 px", { width: 1280, height: 900 }], ["390 px", { width: 390, height: 844 }]])) {
  const over = async (/** @type {import("playwright").Page} */ p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  // (a)
  {
    const { page, context } = await oppna("grupphubb", vp, standardtema, 1, "g3");
    try {
      const lista = page.locator('main ul[aria-label="Verktyg i Claes Philip Staiger AB"]');
      // Rutan är en länk direkt i `li` (0.239.0). `[data-kortlank]` står kvar så att samma mätning kan köras mot en äldre dist med kort och chevron.
      const kort = lista.locator(":scope > li > a, :scope > li [data-kortlank]");
      const antal = await kort.count();
      krav(antal === 1, `Hubben per grupp ${namn} (a): ${antal} kort ritades i gruppen med Ekonomi, väntat 1.`);
      if (antal === 1) {
        const k = await kort.evaluate((a) => ({ href: a.getAttribute("href"), text: /** @type {HTMLElement} */ (a).innerText.replace(/\s+/g, " ").trim(), h: a.getBoundingClientRect().height, w: a.getBoundingClientRect().width }));
        matt.push(`Hubben per grupp ${namn} (a): ${JSON.stringify(k)}`);
        // ⛔ 0.241.0: kortet är ikonen, namnet och läget under (CP 2026-11-18: korten som gruppkorten). 0.239.0 ritade bara namnet.
        krav(k.href === "/ekonomi" && k.text.startsWith("Ekonomi"), `Hubben per grupp ${namn} (a): kortet ${JSON.stringify(k)}, väntat namnet Ekonomi först och länken /ekonomi.`);
        krav(k.h >= 44 && k.w >= 44, `Hubben per grupp ${namn} (a): rutan är ${k.w} x ${k.h} px, under tumkravet 44.`);
        // ⛔ 0.240.0: (i) FÄLLER UT EN PANEL UNDER RADEN (CP 2026-11-18). Det enda som fälls ut är (i)-knappen, en per ruta, och den är stängd
        // när sidan öppnas. Före 0.240.0 stod här "väntat inga": rutorna fälldes inte ut alls.
        const utfallbara = await page.locator("main [aria-expanded]").count();
        const info = page.locator('main [data-verktyg-info="ekonomi"]');
        krav(utfallbara === 1 && (await info.count()) === 1 && (await info.getAttribute("aria-expanded")) === "false", `Hubben per grupp ${namn} (a): ${utfallbara} element med aria-expanded på sidan Verktyg, väntat bara (i) för Ekonomi, stängd.`);
        if ((await info.count()) === 1) {
          const ib = await info.boundingBox();
          krav(Boolean(ib) && /** @type {any} */ (ib).width >= 44 && /** @type {any} */ (ib).height >= 44, `Hubben per grupp ${namn} (a): (i) är ${JSON.stringify(ib)}, under tumkravet 44.`);
          await info.click();
          const panel = page.locator('main [data-verktygspanel="ekonomi"]');
          const p = await panel.evaluate((li) => {
            const ul = /** @type {HTMLElement} */ (li.parentElement);
            const ruta = /** @type {HTMLElement} */ (ul.querySelector('[data-verktyg="ekonomi"]'));
            // ⛔ 0.241.0: ringen sitter på det öppna kortet (länken), inte på en platta i det.
            const platta = ruta.querySelector("a");
            const r = li.getBoundingClientRect();
            return {
              under: Math.round(r.top - ruta.getBoundingClientRect().bottom),
              bredd: Math.round(r.width),
              listbredd: Math.round(ul.getBoundingClientRect().width),
              oppna: [...li.querySelectorAll("a")].some((a) => (a.textContent || "").trim() === "Öppna Ekonomi"),
              ring: platta ? getComputedStyle(platta).boxShadow !== "none" : false,
            };
          });
          matt.push(`Hubben per grupp ${namn} (a, i): ${JSON.stringify(p)}`);
          krav(p.under >= 0 && Math.abs(p.bredd - p.listbredd) <= 1 && p.oppna && p.ring, `Hubben per grupp ${namn} (a, i): panelen ${JSON.stringify(p)}, väntat under rutan, i rutnätets hela bredd, med Öppna Ekonomi, och en ring runt det öppna kortet.`);
          krav((await info.getAttribute("aria-expanded")) === "true", `Hubben per grupp ${namn} (a, i): (i) säger inte att panelen är öppen.`);
          krav((await over(page)) <= 0, `Hubben per grupp ${namn} (a, i): sidan flödar ${await over(page)} px i sidled med panelen öppen.`);
          if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `grupphubb-info-${vp.width}.png`) });
          await page.keyboard.press("Escape");
          const stangd = (await panel.count()) === 0;
          const fokus = await page.evaluate(() => document.activeElement?.getAttribute("data-verktyg-info"));
          krav(stangd && fokus === "ekonomi", `Hubben per grupp ${namn} (a, i): Escape stängde ${stangd ? "panelen" : "inte panelen"}, fokus på ${JSON.stringify(fokus)}, väntat (i) för Ekonomi.`);
        }
        krav(!(await page.locator("main").innerText()).includes("Inkomster"), `Hubben per grupp ${namn} (a): en del av Ekonomi står i hubben.`);
        await kort.click();
        const gick = await page.evaluate(() => window.__gick);
        krav(gick.length === 1 && gick[0] === "/ekonomi", `Hubben per grupp ${namn} (a): klick på kortet gick till ${JSON.stringify(gick)}, väntat ["/ekonomi"].`);
      }
      krav((await over(page)) <= 0, `Hubben per grupp ${namn} (a): sidan flödar ${await over(page)} px i sidled.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `grupphubb-ekonomi-${vp.width}.png`) });
      if (vp.width > 800) {
        await page.getByRole("button", { name: "Visa sidorna under Verktyg" }).click();
        const dd = page.locator('[role="dialog"]');
        await dd.waitFor();
        const rader = await dd.evaluate((el) => ({
          lankar: [...el.querySelectorAll("a")].filter((a) => a.getBoundingClientRect().height > 0).map((a) => (a.textContent || "").trim()),
          knappar: [...el.querySelectorAll("button[aria-expanded]")].length,
        }));
        matt.push(`Hubben per grupp ${namn} (a): rullgardinen ${JSON.stringify(rader)}`);
        // ⛔ 0.241.0: "Alla verktyg" står överst (CP 2026-11-18), sedan gruppens verktyg. Före 0.241.0 stod här "bara Ekonomi".
        krav(rader.lankar.length === 2 && rader.lankar[0] === "Alla verktyg" && rader.lankar[1].startsWith("Ekonomi") && rader.knappar === 0, `Hubben per grupp ${namn} (a): rullgardinen ${JSON.stringify(rader)}, väntat Alla verktyg och sedan Ekonomi, och inga utfällbara rader.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "grupphubb-rullgardin-1280.png"), clip: { x: 300, y: 0, width: 700, height: 360 } });
      }
    } catch (e) {
      krav(false, `Hubben per grupp ${namn} (a): provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
  // (b)
  {
    const { page, context } = await oppna("grupphubb", vp, standardtema, 1, "g2");
    try {
      const main = page.locator("main");
      const rubrik = main.getByText("Gruppen har inga verktyg ännu", { exact: true });
      const rad = main.getByText(/Testgruppen har inga verktyg ännu/);
      const valbara = main.getByRole("list", { name: "Verktyg som kan läggas till" });
      krav((await rubrik.count()) === 1 && (await rubrik.isVisible()), `Hubben per grupp ${namn} (b): rubriken "Gruppen har inga verktyg ännu" syns inte i gruppen utan moduler.`);
      krav((await rad.count()) === 1 && (await rad.isVisible()), `Hubben per grupp ${namn} (b): raden med gruppens namn syns inte.`);
      const namnIListan = await valbara.locator("li").allTextContents();
      krav(namnIListan.some((t) => t.startsWith("Ekonomi")), `Hubben per grupp ${namn} (b): listan är ${JSON.stringify(namnIListan)}, väntat Ekonomi bland apparna som kan läggas till.`);
      const lankar = await main.locator("a").count();
      krav(lankar === 0, `Hubben per grupp ${namn} (b): ${lankar} länkar i hubben för en grupp utan moduler (scenen skickar ingen väg till valet).`);
      krav((await over(page)) <= 0, `Hubben per grupp ${namn} (b): sidan flödar i sidled.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `grupphubb-tom-${vp.width}.png`) });
    } catch (e) {
      krav(false, `Hubben per grupp ${namn} (b): provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
  // (c)
  {
    const { page, context } = await oppna("grupphubb", vp, standardtema, 1, "g1");
    try {
      const kort = await page.locator("main ul[aria-label] > li > a, main ul[aria-label] > li [data-kortlank]").count();
      const rad = page.locator('[data-saknad="inte-registrerad"]');
      const syns = (await rad.count()) === 1 && (await rad.isVisible());
      const r = syns ? await rad.evaluate((el) => ({ text: (el.textContent || "").trim(), h: el.getBoundingClientRect().height, flodar: el.scrollWidth > el.clientWidth + 1 })) : null;
      matt.push(`Hubben per grupp ${namn} (c): ${kort} kort, raden ${JSON.stringify(r)}`);
      krav(kort === 1, `Hubben per grupp ${namn} (c): ${kort} kort, väntat 1 (Ekonomi; "bokning" är inte registrerad).`);
      krav(!!r && r.text.includes('"bokning"') && r.h > 0 && !r.flodar, `Hubben per grupp ${namn} (c): raden om modulen som inte visas ${JSON.stringify(r)}, väntat synlig och med id:t.`);
      krav((await over(page)) <= 0, `Hubben per grupp ${namn} (c): sidan flödar i sidled.`);
    } catch (e) {
      krav(false, `Hubben per grupp ${namn} (c): provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
  // (d)
  for (const href of ["/ekonomi/inkomster", "/ekonomi/jamforelse"]) {
    const { page, context } = await oppna(`modulsida|${href}`, vp);
    try {
      const nav = page.locator('nav[aria-label="Ekonomi: delar"]');
      krav((await nav.count()) === 1, `Modulens insida ${namn} ${href}: navigationen "Ekonomi: delar" hittades inte.`);
      if ((await nav.count()) === 1) {
        const m = await nav.evaluate((n) => {
          const ul = /** @type {HTMLElement} */ (n.querySelector("ul"));
          const lankar = [...n.querySelectorAll("a")];
          const oppna = lankar.filter((a) => a.getAttribute("aria-current") === "page");
          const o = oppna[0];
          const cs = o ? getComputedStyle(o) : null;
          const ro = o ? o.getBoundingClientRect() : null;
          return {
            antal: lankar.length,
            oppna: oppna.map((a) => (a.textContent || "").trim()),
            minH: Math.min(...lankar.map((a) => a.getBoundingClientRect().height)),
            linje: cs ? { bredd: parseFloat(cs.borderBottomWidth), farg: cs.borderBottomColor } : null,
            ovriga: lankar.filter((a) => a !== o).map((a) => getComputedStyle(a).borderBottomColor),
            rullar: ul.scrollWidth > ul.clientWidth + 1,
            radHojd: ul.getBoundingClientRect().height,
            enHojd: lankar.reduce((m, a) => Math.max(m, a.getBoundingClientRect().height), 0),
            vanster: ul.getBoundingClientRect().left,
            hoger: ul.getBoundingClientRect().right,
            body: document.body.clientWidth,
            synlig: ro ? ro.left >= -1 && ro.right <= window.innerWidth + 1 : false,
          };
        });
        matt.push(`Modulens insida ${namn} ${href}: ${JSON.stringify({ ...m, ovriga: [...new Set(m.ovriga)] })}`);
        const vantad = href.endsWith("jamforelse") ? "Jämförelse" : "Inkomster";
        krav(m.antal === 14, `Modulens insida ${namn} ${href}: ${m.antal} länkar i navigationen, väntat 14.`);
        krav(m.oppna.length === 1 && m.oppna[0] === vantad, `Modulens insida ${namn} ${href}: öppen del ${JSON.stringify(m.oppna)}, väntat ["${vantad}"].`);
        krav(m.minH >= 44, `Modulens insida ${namn} ${href}: en länk är ${m.minH} px hög, under tumkravet 44.`);
        krav(!!m.linje && m.linje.bredd >= 2 && !/rgba\(\s*0,\s*0,\s*0,\s*0\s*\)|transparent/.test(m.linje.farg) && !m.ovriga.includes(m.linje.farg), `Modulens insida ${namn} ${href}: den öppna delen har ingen egen synlig linje under sig (${JSON.stringify(m.linje)}).`);
        krav(m.synlig, `Modulens insida ${namn} ${href}: den öppna delen ligger utanför skärmen.`);
        krav(m.radHojd < m.enHojd + 28, `Modulens insida ${namn} ${href}: raden är ${m.radHojd.toFixed(0)} px, en länk ${m.enHojd.toFixed(0)} px. Väntat en rad.`);
        krav(m.hoger <= m.body + 1 && m.vanster >= -1, `Modulens insida ${namn} ${href}: radens ruta är ${m.vanster.toFixed(1)}-${m.hoger.toFixed(1)}, bodyn är ${m.body} px.`);
        if (vp.width < 800) krav(m.rullar, `Modulens insida ${namn} ${href}: fjorton delar ska rulla på 390 px (scrollWidth mot clientWidth, rullar ${m.rullar}).`);
        const tillbaka = page.getByRole("link", { name: "Tillbaka till Verktyg" });
        // ⛔ Dold på telefonen sedan 0.322.1 (lifehub.app#1337), se 9b.
        if (vp.width < 768) krav((await tillbaka.count()) === 0, `Modulens insida ${namn} ${href}: tillbaka-länken syns på telefonen, väntat dold (0.322.1, #1337).`);
        else krav((await tillbaka.count()) === 1 && (await tillbaka.getAttribute("href")) === "/hub", `Modulens insida ${namn} ${href}: tillbaka-länken till /hub saknas.`);
        krav((await page.locator("h1").count()) === 1 && (await page.locator("h1").textContent()) === "Ekonomi", `Modulens insida ${namn} ${href}: rubriken "Ekonomi" saknas.`);
        krav((await page.locator("[data-moduldel-innehall]").count()) === 1, `Modulens insida ${namn} ${href}: delens innehåll ritades inte.`);
        krav((await over(page)) <= 0, `Modulens insida ${namn} ${href}: sidan flödar ${await over(page)} px i sidled.`);
        if (href.endsWith("inkomster")) {
          await nav.getByRole("link", { name: "Kostnader" }).click();
          const gick = await page.evaluate(() => window.__gick);
          krav(gick.length === 1 && gick[0] === "/ekonomi/kostnader", `Modulens insida ${namn}: klick på Kostnader gick till ${JSON.stringify(gick)}.`);
        }
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `modulsida-${href.split("/").pop()}-${vp.width}.png`) });
      }
    } catch (e) {
      krav(false, `Modulens insida ${namn} ${href}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}
}
await hubbPerGrupp();

// ══ 10. MÄRKET ÄR TEXT, I RÄTT TYPSNITT OCH RÄTT FÄRG, CENTRERAT ÖVER PANELEN (0.31.0) ═
// CP 2026-09-29: "Vi tar bort bilder, kör med text. Font: Glacial Indifference Regular. Colors: Light Gray och Gray
// Orange", och: "Logotext måste vara centrerad över gruppmenyn i båda lägen. Beakta ringen att den skall vara samma
// som för grupperna runt texten i infällt läge." Alla mått i en riktig webbläsare, aldrig jsdom (regel 12).
/** @param {import("playwright").Page} page */
const matMarke = (page) =>
  page.evaluate(() => {
    const q = (/** @type {string} */ sel) => document.querySelector(sel);
    const hex = (/** @type {string} */ token) => {
      const p = document.createElement("div");
      p.style.color = `var(${token})`;
      document.body.appendChild(p);
      const c = getComputedStyle(p).color;
      p.remove();
      return c;
    };
    const box = q('header a[href="/"] > span');
    const ord = q('header a[href="/"] [data-marke="ordmarke"]');
    const mono = q('header a[href="/"] [data-marke="monogram"]');
    const ruta = q('header a[href="/"] [data-marke="ruta"]');
    const rad1 = q('header a[href="/"] [data-marke="rad1"]');
    const rad2 = q('header a[href="/"] [data-marke="rad2"]');
    const panel = q('nav[aria-label="Mina grupper"]');
    const kort = panel ? panel.querySelector("ul > li") : null;
    const remsGrupp = [...document.querySelectorAll('nav[aria-label="Mina grupper"] ul button')].find((b) => b.getAttribute("aria-label") === "Testgruppen");
    /** Textens synliga mittlinje: raden minus den tomma spärrningen efter sista bokstaven. */
    const inkMitt = (/** @type {Element | null} */ el) => {
      if (!el) return null;
      const r = document.createRange();
      r.selectNodeContents(el);
      const b = r.getBoundingClientRect();
      const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0;
      return (b.left + b.right - ls) / 2;
    };
    const stil = (/** @type {Element | null} */ el) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height, x: r.x, mittX: r.x + r.width / 2, radie: cs.borderTopLeftRadius, kantFarg: cs.borderTopColor, kantBredd: cs.borderTopWidth, bg: cs.backgroundColor };
    };
    const forsta = rad1 ? rad1.querySelector("span:first-child") : null;
    const andra = rad1 ? rad1.querySelector("span:nth-child(2)") : null;
    return {
      finns: { box: !!box, ord: !!ord, mono: !!mono, ruta: !!ruta, rad1: !!rad1, panel: !!panel },
      bilder: box ? box.querySelectorAll("img").length : -1,
      bakgrundsbild: box ? [...box.querySelectorAll("*")].filter((e) => getComputedStyle(e).backgroundImage !== "none").length : -1,
      ordOpacity: ord ? parseFloat(getComputedStyle(ord).opacity) : null,
      monoOpacity: mono ? parseFloat(getComputedStyle(mono).opacity) : null,
      tid: ord ? getComputedStyle(ord).transitionDuration : null,
      tidMono: mono ? getComputedStyle(mono).transitionDuration : null,
      rad1Text: rad1 ? rad1.textContent : null,
      rad2Text: rad2 ? rad2.textContent : null,
      rad1Storlek: rad1 ? parseFloat(getComputedStyle(rad1).fontSize) : null,
      rad1Sparrning: rad1 ? parseFloat(getComputedStyle(rad1).letterSpacing) : null,
      rad2Storlek: rad2 ? parseFloat(getComputedStyle(rad2).fontSize) : null,
      familj: rad1 ? getComputedStyle(rad1).fontFamily : null,
      transform: rad1 ? getComputedStyle(rad1).textTransform : null,
      fontLaddad: document.fonts.check('16px "Glacial Indifference"'),
      fontStatus: [...document.fonts].filter((f) => f.family.includes("Glacial")).map((f) => f.status),
      passar: [rad1, rad2].filter(Boolean).map((el) => ({ sw: /** @type {HTMLElement} */ (el).scrollWidth, cw: /** @type {HTMLElement} */ (el).clientWidth })),
      hojd: ord ? ord.getBoundingClientRect().height : null,
      boxRut: stil(box),
      farg: { ink: hex("--color-ink"), marke: hex("--color-marke-accent") },
      rad1Farg: forsta ? getComputedStyle(forsta).color : null,
      rad1AndraFarg: andra ? getComputedStyle(andra).color : null,
      rad2Farg: rad2 ? getComputedStyle(rad2).color : null,
      textMitt: inkMitt(rad1),
      text2Mitt: inkMitt(rad2),
      kortMitt: kort ? kort.getBoundingClientRect().x + kort.getBoundingClientRect().width / 2 : null,
      ruta: stil(ruta),
      remsa: stil(remsGrupp ?? null),
    };
  });

for (const bredd of [1280, 1600]) {
  const { page, context } = await oppna("full", { width: bredd, height: 900 }, standardtema, 1, "g3");
  await page.evaluate(() => document.fonts.ready);
  const ut = await matMarke(page);
  krav(ut.finns.box && ut.finns.ord && ut.finns.rad1 && ut.finns.mono && ut.finns.ruta && ut.finns.panel, `märket ${bredd} px: delar saknas i DOM (${JSON.stringify(ut.finns)}). Väntat ordmärke, monogram och ruta.`);
  if (ut.finns.rad1 && ut.finns.mono) {
    matt.push(`märket ${bredd} px utfälld: rad 1 "${ut.rad1Text}" ${ut.rad1Storlek} px spärrning ${ut.rad1Sparrning} px, rad 2 "${ut.rad2Text}" ${ut.rad2Storlek} px, typsnitt ${ut.familj}, ordmärkets höjd ${ut.hojd} px, textens mitt ${ut.textMitt?.toFixed(2)} / ${ut.text2Mitt?.toFixed(2)} mot kortens ${ut.kortMitt?.toFixed(2)}`);
    krav(ut.bilder === 0 && ut.bakgrundsbild === 0, `märket ${bredd} px: ${ut.bilder} <img> och ${ut.bakgrundsbild} bakgrundsbilder i märket. Väntat 0: märket är text sedan 0.31.0.`);
    krav(ut.fontLaddad === true && ut.fontStatus.length >= 1 && ut.fontStatus.every((/** @type {string} */ x) => x === "loaded"), `märket ${bredd} px: Glacial Indifference är inte laddad (document.fonts.check ${ut.fontLaddad}, status ${JSON.stringify(ut.fontStatus)}). Märket ritas då i reservtypsnittet.`);
    krav(/Glacial Indifference/.test(ut.familj ?? ""), `märket ${bredd} px: raden ritas i "${ut.familj}", väntat Glacial Indifference först (--font-marke).`);
    krav(ut.transform === "uppercase", `märket ${bredd} px: rad 1 har text-transform ${ut.transform}, väntat versaler (uppercase).`);
    krav(ut.rad1Text === "OPS HUB" && ut.rad2Text === "CLAES PHILIP STAIGER AB", `märket ${bredd} px: raderna är "${ut.rad1Text}" och "${ut.rad2Text}", väntat "OPS HUB" och den aktiva gruppens namn i versaler.`);
    krav(Math.abs((ut.rad1Storlek ?? 0) - 13) < 0.1 && Math.abs((ut.rad2Storlek ?? 0) - 9.5) < 0.1, `märket ${bredd} px: storlekarna är ${ut.rad1Storlek} och ${ut.rad2Storlek} px, väntat 13 och 9,5 (mätta i CP:s bild).`);
    krav(ut.passar.length === 2 && ut.passar.every((/** @type {{ sw: number, cw: number }} */ x) => x.sw <= x.cw), `märket ${bredd} px: texten ryms inte i sin ruta (${JSON.stringify(ut.passar)}). Väntat scrollWidth <= clientWidth på båda raderna.`);
    krav((ut.hojd ?? 999) <= 56, `märket ${bredd} px: ordmärket är ${ut.hojd} px högt, väntat högst toppradens 56.`);
    krav(ut.rad1Farg === ut.farg.ink && ut.rad2Farg === ut.farg.ink, `märket ${bredd} px: OPS och undertexten är ${ut.rad1Farg} / ${ut.rad2Farg}, väntat ink (${ut.farg.ink}).`);
    krav(ut.rad1AndraFarg === ut.farg.marke, `märket ${bredd} px: HUB är ${ut.rad1AndraFarg}, väntat --color-marke-accent (${ut.farg.marke}).`);
    krav((ut.ordOpacity ?? 0) === 1 && (ut.monoOpacity ?? 1) === 0, `märket ${bredd} px utfälld: ordmärkets opacity ${ut.ordOpacity} och monogrammets ${ut.monoOpacity}, väntat 1 och 0.`);
    krav(ut.tid === "0.2s" && ut.tidMono === "0.2s", `märket ${bredd} px: crossfaden är ${ut.tid} / ${ut.tidMono}, väntat 0.2s (SS \`AppHeader.jsx:174-193\`, 200 ms).`);
    krav(ut.textMitt !== null && ut.kortMitt !== null && Math.abs(ut.textMitt - ut.kortMitt) <= 1, `märket ${bredd} px utfälld: rad 1 har mittlinje ${ut.textMitt?.toFixed(2)} mot kortens ${ut.kortMitt?.toFixed(2)}. Väntat högst 1 px (CP: centrerad över gruppmenyn).`);
    krav(ut.text2Mitt !== null && ut.kortMitt !== null && Math.abs(ut.text2Mitt - ut.kortMitt) <= 1, `märket ${bredd} px utfälld: rad 2 har mittlinje ${ut.text2Mitt?.toFixed(2)} mot kortens ${ut.kortMitt?.toFixed(2)}. Väntat högst 1 px.`);
  }

  await page.locator('nav[aria-label="Mina grupper"] > button').first().click();
  await page.waitForTimeout(350);
  const in_ = await matMarke(page);
  matt.push(`märket ${bredd} px infälld: ruta ${JSON.stringify(in_.ruta)} mot remsans ${JSON.stringify(in_.remsa)}`);
  krav(in_.ruta !== null && in_.remsa !== null, `märket ${bredd} px infälld: monogramrutan eller remsans grupprutor hittades inte.`);
  if (in_.ruta && in_.remsa) {
    for (const f of /** @type {const} */ (["w", "h", "radie", "kantFarg", "kantBredd", "bg"])) {
      krav(in_.ruta[f] === in_.remsa[f], `märket ${bredd} px infälld: monogramrutans ${f} är ${in_.ruta[f]}, remsans ${in_.remsa[f]}. CP: exakt samma ruta som grupperna (storlek, rundning, kant, yta).`);
    }
    krav(Math.abs(in_.ruta.mittX - in_.remsa.mittX) <= 1, `märket ${bredd} px infälld: monogrammets mittlinje ${in_.ruta.mittX.toFixed(2)} mot remsans ${in_.remsa.mittX.toFixed(2)}. Väntat högst 1 px.`);
    krav(Math.abs(in_.ruta.w - 40) < 0.5, `märket ${bredd} px infälld: rutan är ${in_.ruta.w} px bred, väntat 40.`);
  }
  krav((in_.monoOpacity ?? 0) === 1 && (in_.ordOpacity ?? 1) === 0, `märket ${bredd} px infälld: monogrammets opacity ${in_.monoOpacity} och ordmärkets ${in_.ordOpacity}, väntat 1 och 0.`);
  krav(in_.bilder === 0, `märket ${bredd} px infälld: ${in_.bilder} <img> i märket.`);

  // ⛔ 0.38.0 (#203): infälld panel på dator visar OH OCH den aktiva gruppens namn. CP 2026-09-30: "Desktop infällt grupper-panel:
  // OH | Travel (inte byta ut OH mot gruppbokstäver)." Mått: OH syns och är kvar (monogramrutan har texten OH, full opacitet),
  // gruppnamnet syns, står på EN rad bredvid rutan, ryms i högst ungefär 20 tecken (kapat med CSS, inte rutan som växer), ligger
  // inte ovanpå första fliklänken, och toppraden flödar inte över.
  const gn = await page.evaluate(() => {
    const lank = document.querySelector('header a[href="/"]');
    const namn = lank ? lank.querySelector('[data-marke="gruppnamn"]') : null;
    const ruta = lank ? lank.querySelector('[data-marke="ruta"]') : null;
    const text = namn ? namn.querySelector(".truncate") : null;
    const monoWrap = lank ? lank.querySelector('[data-marke="monogram"]') : null;
    const nav = document.querySelector("header nav");
    const forstaFlik = nav ? nav.querySelector("a") : null;
    const syns = (/** @type {Element | null} */ el) => (el ? el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none" : false);
    const r = (/** @type {Element | null} */ el) => (el ? el.getBoundingClientRect() : null);
    const nr = r(namn);
    const rr = r(ruta);
    const tr = r(text);
    const fr = r(forstaFlik);
    const header = document.querySelector("header");
    return {
      namnSyns: syns(namn),
      rutaText: ruta ? ruta.textContent : null,
      rutaSyns: syns(ruta),
      monoOpacity: monoWrap ? parseFloat(getComputedStyle(monoWrap).opacity) : null,
      text: text ? text.textContent : null,
      titel: namn ? namn.getAttribute("title") : null,
      kapad: text ? /** @type {HTMLElement} */ (text).scrollWidth > /** @type {HTMLElement} */ (text).clientWidth : null,
      namnVanster: nr ? nr.left : null,
      rutaHoger: rr ? rr.right : null,
      namnHoger: nr ? nr.right : null,
      namnBredd: nr ? nr.width : null,
      textHojd: tr ? tr.height : null,
      textFontPx: text ? parseFloat(getComputedStyle(text).fontSize) : null,
      flikVanster: fr ? fr.left : null,
      namnMittY: nr ? nr.y + nr.height / 2 : null,
      rutaMittY: rr ? rr.y + rr.height / 2 : null,
      over: header ? header.scrollWidth - header.clientWidth : null,
    };
  });
  matt.push(`märket ${bredd} px infälld, gruppnamn: ${JSON.stringify(gn)}`);
  krav(gn.rutaSyns && gn.rutaText === "OH" && (gn.monoOpacity ?? 0) === 1, `infälld panel ${bredd} px: OH syns inte kvar i monogramrutan (text ${JSON.stringify(gn.rutaText)}, opacity ${gn.monoOpacity}). OH får aldrig bytas mot gruppens bokstäver.`);
  krav(gn.namnSyns && gn.text === "CLAES PHILIP STAIGER AB", `infälld panel ${bredd} px: gruppnamnet syns inte bredvid OH (syns ${gn.namnSyns}, text ${JSON.stringify(gn.text)}). Väntat den aktiva gruppens namn.`);
  krav(gn.titel === "CLAES PHILIP STAIGER AB", `infälld panel ${bredd} px: hela namnet saknas i title (${JSON.stringify(gn.titel)}).`);
  if (gn.namnVanster !== null && gn.rutaHoger !== null && gn.namnHoger !== null && gn.namnBredd !== null) {
    krav(gn.namnVanster >= gn.rutaHoger - 0.5, `infälld panel ${bredd} px: gruppnamnet börjar ${gn.namnVanster.toFixed(1)} men OH-rutan slutar ${gn.rutaHoger.toFixed(1)}. Väntat bredvid, aldrig ovanpå.`);
    // ~20 tecken: 20 ch plus spärrningen per tecken, i det mätta typsnittet. Taket är bredden på namnblocket, inte på texten.
    const tak = 20 * (gn.textFontPx ?? 13) * 0.75 + 20 * 0.26 * (gn.textFontPx ?? 13) + 16 + 1;
    krav(gn.namnBredd <= tak, `infälld panel ${bredd} px: gruppnamnets block är ${gn.namnBredd.toFixed(1)} px, taket för ungefär 20 tecken är ${tak.toFixed(0)}. Namnet ska kapas, inte vidga huvudet.`);
    if (gn.flikVanster !== null) krav(gn.namnHoger <= gn.flikVanster + 0.5, `infälld panel ${bredd} px: gruppnamnet slutar ${gn.namnHoger.toFixed(1)} men första fliken börjar ${gn.flikVanster.toFixed(1)}. Namnet ligger ovanpå navigeringen.`);
  }
  krav(gn.textHojd !== null && gn.textHojd < 20, `infälld panel ${bredd} px: gruppnamnet är ${gn.textHojd} px högt, alltså på mer än en rad.`);
  krav(gn.namnMittY !== null && gn.rutaMittY !== null && Math.abs(gn.namnMittY - gn.rutaMittY) <= 1.5, `infälld panel ${bredd} px: gruppnamnets mitt ${gn.namnMittY?.toFixed(1)} mot OH-rutans ${gn.rutaMittY?.toFixed(1)}. Väntat på samma linje.`);
  krav(gn.kapad === true, `infälld panel ${bredd} px: det långa namnet "CLAES PHILIP STAIGER AB" kapas inte (scrollWidth <= clientWidth). Då mäter provet inte avkortningen (golv).`);
  krav((gn.over ?? 1) <= 0, `infälld panel ${bredd} px: toppraden flödar ${gn.over} px i sidled med gruppnamnet.`);
  if (bildmapp && bredd === 1280) await page.screenshot({ path: path.join(bildmapp, "header-infalld-1280.png"), clip: { x: 0, y: 0, width: 1280, height: 120 } });
  await context.close();
}

// ⛔ 0.38.0 (#203): vid 1024 px (smalaste bredden med panel) får gruppnamnet inte trycka ut flikarna ur huvudet: ingen flik gömd av namnet,
// ingen överlappning, inget överflöde. Mäts utfälld mot infälld så att en flik som försvinner av namnet syns som skillnad.
{
  const { page, context } = await oppna("full", { width: 1024, height: 700 }, standardtema, 1, "g3");
  await page.evaluate(() => document.fonts.ready);
  const flikar = () =>
    page.evaluate(() => {
      const nav = document.querySelector("header nav");
      const syns = (/** @type {Element} */ el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== "none";
      const l = nav ? [...nav.querySelectorAll("a")].filter(syns) : [];
      const namn = document.querySelector('header [data-marke="gruppnamn"]');
      const nr = namn && namn.getBoundingClientRect().width > 0 ? namn.getBoundingClientRect() : null;
      const header = document.querySelector("header");
      return { antal: l.length, forstaX: l.length ? l[0].getBoundingClientRect().left : null, sistaRight: l.length ? l[l.length - 1].getBoundingClientRect().right : null, namnHoger: nr ? nr.right : null, over: header ? header.scrollWidth - header.clientWidth : null };
    });
  const ut = await flikar();
  await page.locator('nav[aria-label="Mina grupper"] > button').first().click();
  await page.waitForTimeout(350);
  const in_ = await flikar();
  matt.push(`huvudet 1024 px: utfälld ${JSON.stringify(ut)}, infälld ${JSON.stringify(in_)}`);
  krav(ut.antal >= 3, `huvudet 1024 px: bara ${ut.antal} flikar synliga utfälld (golv 3).`);
  krav(in_.antal === ut.antal, `huvudet 1024 px: ${in_.antal} flikar synliga infälld mot ${ut.antal} utfälld. Gruppnamnet får inte trycka bort en flik.`);
  krav(in_.namnHoger !== null && in_.forstaX !== null && in_.namnHoger <= in_.forstaX + 0.5, `huvudet 1024 px infälld: namnet slutar ${in_.namnHoger} men första fliken börjar ${in_.forstaX}.`);
  krav((in_.over ?? 1) <= 0 && (ut.over ?? 1) <= 0, `huvudet 1024 px: toppraden flödar ${in_.over} px (infälld) och ${ut.over} px (utfälld) i sidled.`);
  await context.close();
}

// ⛔ 0.38.0 (#203): 390 px har ingen extra rad i huvudet. CP: "Mobil: gruppikon kan kompletteras med kort namn om headern tål det; undvik tre
// konkurrerande rader." Beslut: telefonen behåller bara gruppmärket (inget namn bredvid, inget märke): huvudet är en rad, 56 px.
{
  const { page, context } = await oppna("full", { width: 390, height: 844 }, standardtema, 1, "g3");
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const header = document.querySelector("header");
    const hr = header ? header.getBoundingClientRect() : null;
    const syns = (/** @type {Element | null} */ el) => (el ? el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== "none" : false);
    const barn = header ? [...header.querySelectorAll("a, button")].filter((e) => syns(e)).map((e) => e.getBoundingClientRect()) : [];
    const ytor = barn.map((b) => Math.round(b.y + b.height / 2));
    return {
      hojd: hr ? hr.height : null,
      namnSyns: syns(document.querySelector('header [data-marke="gruppnamn"]')),
      antalKnappar: barn.length,
      spridning: ytor.length ? Math.max(...ytor) - Math.min(...ytor) : null,
      over: header ? header.scrollWidth - header.clientWidth : null,
    };
  });
  matt.push(`huvudet 390 px: ${JSON.stringify(m)}`);
  krav(m.antalKnappar >= 3, `huvudet 390 px: bara ${m.antalKnappar} synliga kontroller (golv 3).`);
  krav(m.hojd !== null && m.hojd <= 57, `huvudet 390 px: ${m.hojd} px högt, väntat toppradens 56 (ingen extra rad).`);
  krav(!m.namnSyns, `huvudet 390 px: ett gruppnamn ritas bredvid märket i mobilhuvudet. Väntat bara gruppmärket (tre konkurrerande rader undviks).`);
  krav(m.spridning !== null && m.spridning <= 2, `huvudet 390 px: kontrollernas mittlinjer skiljer ${m.spridning} px i höjdled, alltså mer än en rad.`);
  krav((m.over ?? 1) <= 0, `huvudet 390 px: flödar ${m.over} px i sidled.`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "header-390.png"), clip: { x: 0, y: 0, width: 390, height: 120 } });
  await context.close();
}

// Bilderna till montaget (0.31.0): skala 2,283, alltså samma skala som CP:s förlagor (panelens kort är 411 bildpixlar mot 180 CSS-pixlar).
if (bildmapp) {
  const { page, context } = await oppna("full", { width: 1024, height: 460 }, standardtema, 2.283, "g3");
  await page.evaluate(() => document.fonts.ready);
  for (const lage of ["utfalld", "infalld"]) {
    if (lage === "infalld") {
      await page.locator('nav[aria-label="Mina grupper"] > button').first().click();
      await page.waitForTimeout(350);
    }
    await page.screenshot({ path: path.join(bildmapp, `marke-${lage}-${standardtema}.png`), clip: { x: 0, y: 0, width: 800, height: 300 } });
  }
  await context.close();
}

// Ett långt gruppnamn får inte vidga märkesrutan: raden kapas med ellipsis och rutan är fortfarande 180 px.
{
  const { page, context } = await oppna("full", { width: 1280, height: 900 }, standardtema, 1, "g1");
  await page.evaluate(() => document.fonts.ready);
  const m = await matMarke(page);
  krav(m.boxRut !== null && Math.abs(m.boxRut.w - 180) < 0.5 && (m.hojd ?? 999) <= 56, `märket med långt gruppnamn: rutan är ${m.boxRut?.w} px bred och ${m.hojd} px hög, väntat 180 och högst 56 (namnet kapas, rutan växer inte).`);
  await context.close();
}

// Utan grupp (0.35.0: personen är inte med i någon, det enda tillståndet utan aktiv grupp) och utan undertext: bara rad 1,
// centrerad lodrätt i rutan.
{
  const { page, context } = await oppna("full", { width: 1280, height: 900 }, standardtema, 1, "ingen");
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const rad1 = document.querySelector('header a[href="/"] [data-marke="rad1"]');
    const box = document.querySelector('header a[href="/"] > span');
    if (!rad1 || !box) return null;
    const r = rad1.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { rad2: !!document.querySelector('header a[href="/"] [data-marke="rad2"]'), mittY: r.y + r.height / 2, boxMittY: b.y + b.height / 2 };
  });
  krav(m !== null && m.rad2 === false, "märket utan grupp: rad 2 ritas trots att ingen grupp är aktiv och ingen undertext finns. Väntat bara rad 1.");
  krav(m !== null && Math.abs(m.mittY - m.boxMittY) <= 1, `märket utan undertext: rad 1 mitt ${m?.mittY.toFixed(1)} mot rutans ${m?.boxMittY.toFixed(1)}. Väntat lodrätt centrerad (högst 1 px).`);
  await context.close();
}

// 390 px: märket ritas inte i mobilens huvud (0.31.1). Före 0.31.1 stod monogramrutan här, 40 px och vänsterställd; nu är det
// gruppväxlarens märke som står på den platsen (avsnitt 7 mäter det), och varken monogram eller ordmärke syns.
{
  const { page, context } = await oppna("full", { width: 390, height: 844 }, standardtema, 1, "g3");
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const syns = (/** @type {Element | null} */ el) => (el ? el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== "hidden" : false);
    const lank = document.querySelector('header a[href="/"]');
    const g = document.querySelector("header [data-gruppmarke]");
    const r = g ? g.getBoundingClientRect() : null;
    return {
      lankSyns: syns(lank),
      monogramSyns: syns(document.querySelector('header [data-marke="ruta"]')),
      gruppmarke: r ? { x: r.x, w: r.width, h: r.height } : null,
    };
  });
  krav(!m.lankSyns && !m.monogramSyns, `märket 390 px: märkeslänken (${m.lankSyns}) eller monogrammet (${m.monogramSyns}) syns. Väntat inget märke i mobilhuvudet.`);
  krav(m.gruppmarke !== null && Math.abs(m.gruppmarke.w - 40) < 0.5 && Math.abs(m.gruppmarke.h - 40) < 0.5, `märket 390 px: gruppmärket är ${m.gruppmarke?.w}x${m.gruppmarke?.h} px, väntat 40x40.`);
  await context.close();
}

// Inloggningen: samma märke, större, centrerat, inga bilder.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  const { page, context } = await oppna("inloggning", vp);
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const rad1 = document.querySelector('[data-marke="rad1"]');
    const rad2 = document.querySelector('[data-marke="rad2"]');
    if (!rad1) return null;
    const r = rad1.getBoundingClientRect();
    const dok = document.documentElement;
    // Kortet är kolumnens bredd (max 360 px, centrerad i sidan): sidans mittlinje är kortets.
    const kort = document.querySelector("h2")?.closest("div.relative, [class*='rounded']");
    const kr = kort ? kort.getBoundingClientRect() : null;
    const rg = document.createRange();
    rg.selectNodeContents(rad1);
    const b = rg.getBoundingClientRect();
    return {
      text: rad1.textContent,
      under: rad2 ? rad2.textContent : null,
      storlek: parseFloat(getComputedStyle(rad1).fontSize),
      understorlek: rad2 ? parseFloat(getComputedStyle(rad2).fontSize) : null,
      familj: getComputedStyle(rad1).fontFamily,
      synlig: r.width > 0 && r.height > 0 && r.x >= 0 && r.right <= dok.clientWidth,
      bilder: document.querySelectorAll("img").length,
      fontLaddad: document.fonts.check('16px "Glacial Indifference"'),
      passar: [rad1, rad2].filter(Boolean).map((el) => ({ sw: /** @type {HTMLElement} */ (el).scrollWidth, cw: /** @type {HTMLElement} */ (el).clientWidth })),
      mittX: (b.left + b.right - (parseFloat(getComputedStyle(rad1).letterSpacing) || 0)) / 2,
      kortMittX: kr ? kr.x + kr.width / 2 : null,
      overflow: dok.scrollWidth > dok.clientWidth,
    };
  });
  krav(m !== null, `inloggningen ${vp.width} px: ingen märkestext ritades (data-marke=rad1 saknas).`);
  if (m) {
    matt.push(`inloggningen ${vp.width} px: rad 1 "${m.text}" ${m.storlek} px, rad 2 "${m.under}" ${m.understorlek} px, mitt ${m.mittX.toFixed(1)} mot kortets ${m.kortMittX?.toFixed(1)}`);
    krav(m.text === "OPS HUB" && m.under === "Bolag Ops", `inloggningen ${vp.width} px: raderna är "${m.text}" och "${m.under}", väntat "OPS HUB" och appens namn.`);
    krav(Math.abs(m.storlek - 32) < 0.1, `inloggningen ${vp.width} px: rad 1 är ${m.storlek} px, väntat 32.`);
    krav(m.synlig, `inloggningen ${vp.width} px: märket syns inte helt i vyn.`);
    krav(m.bilder === 0, `inloggningen ${vp.width} px: ${m.bilder} <img> på sidan. Väntat 0: inga bilder.`);
    krav(m.fontLaddad === true && /Glacial Indifference/.test(m.familj), `inloggningen ${vp.width} px: typsnittet är inte Glacial Indifference (${m.familj}, laddad ${m.fontLaddad}).`);
    krav(m.passar.every((/** @type {{ sw: number, cw: number }} */ x) => x.sw <= x.cw), `inloggningen ${vp.width} px: texten ryms inte (${JSON.stringify(m.passar)}).`);
    krav(m.kortMittX !== null && Math.abs(m.mittX - m.kortMittX) <= 1, `inloggningen ${vp.width} px: märkets mittlinje ${m.mittX.toFixed(1)} mot kortets ${m.kortMittX?.toFixed(1)}. Väntat centrerat (högst 1 px).`);
    krav(!m.overflow, `inloggningen ${vp.width} px: horisontell överflödning.`);
  }
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `inloggning-${vp.width}.png`) });
  await context.close();
}

// Inloggningen med appens BILDLOGGA (0.31.1): syns, centrerad över kortet, högst 40 procent av vyhöjden, och rätt bild för temat.
// CP 2026-09-29 18:40: "INloggningen den nya loggan."
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  for (const tema of /** @type {const} */ (["light", "dark"])) {
    const { page, context } = await oppna("inloggningbild", vp, tema);
    const m = await page.evaluate(() => {
      const dok = document.documentElement;
      const bilder = [...document.querySelectorAll('[data-marke="bild"] img')];
      const synliga = bilder.filter((i) => i.getBoundingClientRect().width > 0);
      const i = /** @type {HTMLElement | undefined} */ (synliga[0]);
      const r = i ? i.getBoundingClientRect() : null;
      const kort = document.querySelector("h2")?.closest("div.relative, [class*='rounded']");
      const kr = kort ? kort.getBoundingClientRect() : null;
      return {
        antal: bilder.length,
        synliga: synliga.length,
        vald: i ? decodeURIComponent(/** @type {HTMLImageElement} */ (i).src).includes('fill="#ffffff"') ? "ljus" : "mork" : null,
        hojd: r ? r.height : 0,
        mittX: r ? r.x + r.width / 2 : null,
        kortMittX: kr ? kr.x + kr.width / 2 : null,
        inom: r ? r.x >= 0 && r.right <= dok.clientWidth && r.y >= 0 : false,
        text: document.querySelector('[data-marke="rad1"]') !== null,
        alt: i ? /** @type {HTMLImageElement} */ (i).alt : null,
        overflow: dok.scrollWidth > dok.clientWidth,
      };
    });
    const id = `inloggning med bildlogga ${vp.width} px, tema ${tema}`;
    matt.push(`${id}: ${m.synliga} av ${m.antal} bilder synliga (${m.vald}), höjd ${m.hojd.toFixed(0)} px (${((m.hojd / vp.height) * 100).toFixed(0)} % av vyn), mitt ${m.mittX?.toFixed(1)} mot kortets ${m.kortMittX?.toFixed(1)}`);
    krav(m.antal === 2 && m.synliga === 1, `${id}: ${m.synliga} av ${m.antal} bilder syns. Väntat exakt en (en per tema).`);
    krav(m.vald === (tema === "dark" ? "mork" : "ljus"), `${id}: bilden som syns är "${m.vald}", väntat "${tema === "dark" ? "mork" : "ljus"}".`);
    krav(m.hojd > 40 && m.hojd <= vp.height * 0.4, `${id}: bildens höjd ${m.hojd.toFixed(0)} px, väntat mellan 40 px och 40 procent av vyn (${(vp.height * 0.4).toFixed(0)} px).`);
    krav(m.inom, `${id}: bilden ligger inte helt inom vyn.`);
    krav(m.kortMittX !== null && m.mittX !== null && Math.abs(m.mittX - m.kortMittX) <= 1, `${id}: bildens mittlinje ${m.mittX?.toFixed(1)} mot kortets ${m.kortMittX?.toFixed(1)}. Väntat centrerad (högst 1 px).`);
    krav(!m.text, `${id}: textmärket ritas också. Väntat bara bilden.`);
    krav(m.alt === "Bolag Ops", `${id}: alt-texten är "${m.alt}", väntat appens namn "Bolag Ops".`);
    krav(!m.overflow, `${id}: horisontell överflödning.`);
    // Den ljusa bildens VITA botten ska bli sidans papper (mix-blend-multiply), inte en vit ruta på krämfärgad sida. Mäts på pixlarna:
    // bildens övre vänstra hörn (inom clip-path) mot en punkt på sidan strax utanför bilden. Provet kräver att blandningen inte isoleras
    // av ett staplingssammanhang (t.ex. `z-10` på kolumnen), vilket är exakt det som gjorde den verkningslös första gången.
    if (tema === "light") {
      const box = await page.evaluate(() => {
        const i = [...document.querySelectorAll('[data-marke="bild"] img')].find((x) => x.getBoundingClientRect().width > 0);
        const r = /** @type {Element} */ (i).getBoundingClientRect();
        return { x: r.x, y: r.y + 42, w: r.width };
      });
      const png = await page.screenshot({ clip: { x: Math.max(0, box.x - 6), y: box.y, width: 12, height: 1 } });
      const px = await page.evaluate(async (b64) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, img.width, 1).data;
        return { fora: [d[0], d[1], d[2]], inne: [d[(img.width - 1) * 4], d[(img.width - 1) * 4 + 1], d[(img.width - 1) * 4 + 2]] };
      }, png.toString("base64"));
      const diff = Math.max(...px.fora.map((v, k) => Math.abs(v - px.inne[k])));
      matt.push(`${id}: pixel strax utanför bilden ${px.fora.join(",")}, inne i bildens hörn ${px.inne.join(",")}`);
      krav(diff <= 3, `${id}: bildens vita botten syns som en ruta mot sidan (utanför ${px.fora.join(",")}, inne ${px.inne.join(",")}). Väntat samma färg (mix-blend-multiply utan isolerande staplingssammanhang).`);
    }
    if (bildmapp && tema === "light") await page.screenshot({ path: path.join(bildmapp, `inloggning-bild-${vp.width}.png`) });
    await context.close();
  }
}

// ══ 11. TOPPRADENS FLIKAR: CHEVRONEN LIGGER INNE I FLIKEN (0.31.0, avsnitt 9) ═
// CP 2026-09-29: "Hub ⌄ står längre bort än Idag och Kalender". SS `AppHeader.jsx:217-230`: en flik, chevronen `ml-0.5` efter ordet.
// Mått: ordet och chevronen högst 4 px isär, flikens luft efter chevronen = luften före ordet = en vanlig flik (±1 px).
for (const bredd of [900, 1280, 1600]) {
  const { page, context } = await oppna("full", { width: bredd, height: 800 });
  const t = await page.evaluate(() => {
    const lankar = [...document.querySelectorAll("header a")];
    /** @param {string} etikett */
    const mat = (etikett) => {
      const a = lankar.find((x) => (x.textContent || "").trim() === etikett);
      if (!a) return null;
      const box = a.parentElement && a.parentElement.tagName === "SPAN" && a.parentElement.querySelector("button") ? a.parentElement : a;
      const rg = document.createRange();
      rg.selectNodeContents(a);
      const ord = rg.getBoundingClientRect();
      const chev = box.querySelector("svg");
      const br = box.getBoundingClientRect();
      const cr = chev ? chev.getBoundingClientRect() : null;
      return { boxL: br.left, boxR: br.right, ordL: ord.left, ordR: ord.right, chevL: cr ? cr.left : null, chevR: cr ? cr.right : null };
    };
    return { idag: mat("Idag"), kalender: mat("Kalender"), hub: mat("Verktyg") };
  });
  const ok = !!t.idag && !!t.kalender && !!t.hub && t.hub.chevL !== null;
  krav(ok, `flikarna ${bredd} px: Idag, Kalender eller Hub med chevron hittades inte.`);
  if (ok) {
    const h = /** @type {any} */ (t.hub);
    const luftFore = (/** @type {any} */ x) => x.ordL - x.boxL;
    const luftEfter = (/** @type {any} */ x) => x.boxR - (x.chevR ?? x.ordR);
    const vanlig = luftFore(t.idag);
    matt.push(`flikarna ${bredd} px: luft före ordet Idag ${vanlig.toFixed(1)}, Kalender ${luftFore(t.kalender).toFixed(1)}, Hub ${luftFore(h).toFixed(1)}; efter Hub-chevronen ${luftEfter(h).toFixed(1)}; ord till chevron ${(h.chevL - h.ordR).toFixed(1)} px; avstånd Idag till Kalender ${(t.kalender.ordL - t.idag.ordR).toFixed(1)}, Kalender till Hub ${(h.ordL - t.kalender.ordR).toFixed(1)}`);
    krav(h.chevL - h.ordR <= 6, `flikarna ${bredd} px: chevronen står ${(h.chevL - h.ordR).toFixed(1)} px efter ordet Hub, väntat högst 6 (SS ml-0.5 plus ikonens egen marginal): den ligger inte inne i fliken.`);
    krav(Math.abs(luftEfter(h) - vanlig) <= 1, `flikarna ${bredd} px: luften efter Hub-chevronen är ${luftEfter(h).toFixed(1)} px mot en vanlig fliks ${vanlig.toFixed(1)} (±1).`);
    const gap1 = t.kalender.ordL - t.idag.ordR;
    const gap2 = h.ordL - t.kalender.ordR;
    krav(Math.abs(gap1 - gap2) <= 1, `flikarna ${bredd} px: avståndet Idag till Kalender är ${gap1.toFixed(1)} px, Kalender till Hub ${gap2.toFixed(1)} (±1).`);
  }
  await context.close();
}

// ══ 12. MODULSIDANS TILLBAKA-RAD HÅLLS I INNEHÅLLSKOLUMNEN (0.31.0, avsnitt 10) ═
// CP: raden "‹ Hub / Ekonomi" ritades över den infällda gruppanelen. Radens ruta får aldrig korsa panelens, panelen
// ligger över raden i z-led, raden är inte bredare än kortens rutnät och har ingen negativ marginal.
for (const bredd of [1280, 1600]) {
  for (const lage of /** @type {const} */ (["utfälld", "infälld"])) {
    const { page, context } = await oppna("hubmodul", { width: bredd, height: 900 });
    if (lage === "infälld") {
      await page.locator('nav[aria-label="Mina grupper"] > button').first().click();
      await page.waitForTimeout(350);
    }
    const m = await page.evaluate(() => {
      const rad = document.querySelector('nav[aria-label="Var du är"]');
      const panel = document.querySelector('nav[aria-label="Mina grupper"]');
      const rutnat = document.querySelector("main ul[aria-label]");
      if (!rad || !panel || !rutnat) return null;
      const r = rad.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const u = rutnat.getBoundingClientRect();
      const kol = /** @type {HTMLElement} */ (panel.parentElement && panel.parentElement.parentElement);
      return {
        radL: r.left, radR: r.right, panelR: p.right, rutL: u.left, rutR: u.right,
        marginL: parseFloat(getComputedStyle(rad).marginLeft), marginR: parseFloat(getComputedStyle(rad).marginRight),
        posRad: getComputedStyle(rad).position,
        kolL: kol ? kol.getBoundingClientRect().right : null,
      };
    });
    krav(m !== null, `tillbaka-raden ${bredd} px ${lage}: raden, panelen eller rutnätet hittades inte.`);
    if (m) {
      matt.push(`tillbaka-raden ${bredd} px ${lage}: rad ${m.radL.toFixed(1)}..${m.radR.toFixed(1)}, panelens högerkant ${m.panelR.toFixed(1)}, rutnät ${m.rutL.toFixed(1)}..${m.rutR.toFixed(1)}, position ${m.posRad}, marginaler ${m.marginL}/${m.marginR}`);
      krav(m.radL >= m.panelR - 0.5, `tillbaka-raden ${bredd} px ${lage}: radens vänsterkant ${m.radL.toFixed(1)} ligger till vänster om panelens högerkant ${m.panelR.toFixed(1)}: raden korsar panelen.`);
      krav(m.marginL >= 0 && m.marginR >= 0, `tillbaka-raden ${bredd} px ${lage}: negativ marginal (${m.marginL}/${m.marginR}).`);
      krav(Math.abs(m.radL - m.rutL) <= 1 && Math.abs(m.radR - m.rutR) <= 1, `tillbaka-raden ${bredd} px ${lage}: raden ${m.radL.toFixed(1)}..${m.radR.toFixed(1)} är inte lika bred som kortens rutnät ${m.rutL.toFixed(1)}..${m.rutR.toFixed(1)}: den hålls inte i innehållskolumnen.`);
      krav(m.posRad !== "sticky" && m.posRad !== "fixed", `tillbaka-raden ${bredd} px ${lage}: raden är ${m.posRad}: den ska ligga i flödet (0.31.2), ingen fast rad som kan hamna över panelen eller över första kortet.`);
    }
    await context.close();
  }
}

// ══ 13. MENYN HAR EN BREDD: AKTIVITET ÖPPNAS I SAMMA RULLGARDIN (0.31.0, avsnitt 13) ═
// CP: "Aktivitet ... Modalen blir superbred. Skall vara samma som i dropdown så det inte känns hackigt." SS `AppHeader.jsx:514` `w-80`.
// Mått: rullgardinens bredd, position och rundning före och efter att Aktivitet öppnats (högst 1 px), tillbaka-pil i rubriken,
// och raden utan ikon ("Primitiver") står i samma kolumn som raderna med.
{
  const { page, context } = await oppna("meny", { width: 1280, height: 800 });
  await page.getByRole("button", { name: /Meny, fler/ }).click();
  await page.waitForSelector('[role="dialog"]');
  const yta = () =>
    page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      if (!d) return null;
      const r = d.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, radie: getComputedStyle(d).borderTopLeftRadius, right: r.right };
    });
  const kol = await page.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    const x = (/** @type {string} */ t) => {
      const el = [...(d ? d.querySelectorAll("a, button") : [])].find((e) => (e.textContent || "").includes(t));
      const span = el ? [...el.querySelectorAll("span")].find((s) => (s.textContent || "").trim() === t) : null;
      return span ? span.getBoundingClientRect().left : null;
    };
    return { sida: x("Appens egen sida"), primitiver: x("Primitiver") };
  });
  krav(kol.sida !== null && kol.primitiver !== null && Math.abs(kol.sida - kol.primitiver) <= 1, `menyn 1280 px: raden utan ikon börjar på x ${kol.primitiver} mot raden med ikon på ${kol.sida}. Väntat samma kolumn (±1 px).`);
  const fore = await yta();
  await page.getByRole("button", { name: /Aktivitet/ }).click();
  await page.waitForTimeout(150);
  const efter = await yta();
  krav(fore !== null && efter !== null, "menyn 1280 px: rullgardinen hittades inte före eller efter Aktivitet.");
  if (fore && efter) {
    matt.push(`menyn 1280 px: bredd ${fore.w.toFixed(1)} före och ${efter.w.toFixed(1)} efter Aktivitet, x ${fore.x.toFixed(1)}/${efter.x.toFixed(1)}, y ${fore.y.toFixed(1)}/${efter.y.toFixed(1)}, rundning ${fore.radie}/${efter.radie}; rad utan ikon x ${kol.primitiver?.toFixed(1)} mot ${kol.sida?.toFixed(1)}`);
    krav(Math.abs(fore.w - efter.w) <= 1, `menyn 1280 px: bredden ${fore.w.toFixed(1)} före och ${efter.w.toFixed(1)} efter att Aktivitet öppnats. Väntat högst 1 px skillnad: undervyn ritas i samma ruta.`);
    krav(Math.abs(fore.right - efter.right) <= 1 && Math.abs(fore.y - efter.y) <= 1, `menyn 1280 px: ytan flyttade sig när Aktivitet öppnades (höger ${fore.right.toFixed(1)} till ${efter.right.toFixed(1)}, y ${fore.y.toFixed(1)} till ${efter.y.toFixed(1)}).`);
    krav(fore.radie === efter.radie, `menyn 1280 px: rundningen ändrades (${fore.radie} till ${efter.radie}).`);
    krav(fore.w >= 300 && fore.w <= 340, `menyn 1280 px: bredden är ${fore.w.toFixed(1)}, väntat cirka 320 (SS w-80).`);
  }
  krav((await page.getByRole("button", { name: "Tillbaka till menyn" }).count()) === 1, "menyn 1280 px: Aktivitet har ingen tillbaka-pil i rubriken.");
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "meny-aktivitet-1280.png"), clip: { x: 800, y: 0, width: 480, height: 500 } });
  await context.close();
}

// ══ 14. TYP, DATUM OCH TID GÅR ATT VÄLJA INUTI EN MODAL (0.31.0, avsnitt 11) ══
// CP: "Ny händelse: datum går inte att välja, och det finns ingen tidsväljare", "Går heller inte att välja typ i dropdown".
// Rotorsak: listorna ritades på `--z-dropdown` (200) och modalen på `--z-modal` (400), alltså bakom modalen; och
// `OpsDatePicker` gav react-day-picker en STYRD månad, så pilarna dog när ett datum var valt. Mått: listan syns, ligger
// inom vyn, det som ligger överst i mittpunkten av ett val ÄR listan (inte modalen), valet når värdet, Escape stänger bara listan.
for (const [namn, vp] of /** @type {const} */ ([["390 px", { width: 390, height: 844 }], ["1280 px", { width: 1280, height: 800 }]])) {
  const { page, context } = await oppna("modal", vp);
  let vantat = 0;
  /** @type {any} */
  let typVal = {};
  /** @type {any} */
  let dag = {};
  let varde = async () => ({});
  try {
  vantat = await page.locator("[data-saknas]").count();
  // Modalens mått är SS `ModalShell`: `md` max-w-2xl (672 px) och rundningen `--radius` (12 px), från md.
  if (vp.width >= 800) {
    const dm = await page.evaluate(() => { const d = /** @type {HTMLElement} */ (document.querySelector('[role="dialog"]')); const r = d.getBoundingClientRect(); return { w: r.width, radie: parseFloat(getComputedStyle(d).borderTopLeftRadius) }; });
    matt.push(`modalen ${namn}: ${dm.w.toFixed(0)} px bred, rundning ${dm.radie} px`);
    krav(Math.abs(dm.w - 672) <= 1 && dm.radie === 12, `modalen ${namn}: ${dm.w.toFixed(0)} px bred och rundning ${dm.radie}, väntat 672 och 12 (SS ModalShell size md, --radius).`);
  }
  krav(vantat === 0, `modalen ${namn}: OpsTimePicker finns inte i den här versionen (ingen tidsväljare).`);
  /** @param {string} valjare @param {string} text */
  // ⛔ En lista eller kalender i en popover placeras och animeras EFTER klicket (Radix mäter sin position i nästa
  // bildruta). Att mäta i samma ögonblick gav "överst false" på CI:s långsammare maskin i PR 183 fast lokalt grönt,
  // samma felform som värdet i PR 176. Vänta därför högst 3 s på att elementet ligger överst, och döm det sista som
  // mättes: något som fortfarande ligger över efter 3 s är ett riktigt fel, och `ovanpa` säger då vad det är.
  const overstNu = (valjare, text) =>
    page.evaluate(
      ([v, t]) => {
        const el = [...document.querySelectorAll(v)].find((e) => (e.textContent || "").trim() === t);
        if (!el) return { finns: false };
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const top = document.elementFromPoint(x, y);
        const arOverst = !!top && (el === top || el.contains(top) || top.contains(el));
        const ovanpa = arOverst || !top ? null : `${top.tagName.toLowerCase()}.${String(top.className).split(/\s+/).slice(0, 4).join(".")}`;
        return { finns: true, iVyn: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, overst: arOverst, ovanpa };
      },
      [valjare, text],
    );
  /** @param {string} valjare @param {string} text */
  const overst = async (valjare, text) => {
    const slut = Date.now() + 3000;
    let m = await overstNu(valjare, text);
    while (!(m.finns && m.iVyn && m.overst) && Date.now() < slut) {
      await page.waitForTimeout(50);
      m = await overstNu(valjare, text);
    }
    return m;
  };
  varde = async () => JSON.parse((await page.locator("[data-varde]").textContent()) || "{}");
  // ⛔ Ett val skrivs till formuläret när React har renderat om, inte i samma ögonblick som
  // klicket. Att läsa värdet direkt gav {} på CI:s långsammare maskin i PR 176 fast valet
  // landade (slutmätningen visade typ "deadline"). Vänta därför på värdet, högst 3 s, och
  // döm det sista som lästes: ett val som aldrig når formuläret är fortfarande rött.
  /** @param {(v: any) => boolean} villkor */
  const vantaPaVarde = async (villkor) => {
    const slut = Date.now() + 3000;
    let v = await varde();
    while (!villkor(v) && Date.now() < slut) {
      await page.waitForTimeout(50);
      v = await varde();
    }
    return v;
  };

  // Typ
  await page.getByRole("combobox", { name: "Typ" }).click();
  const typLista = await page.locator('[role="listbox"]').count();
  krav(typLista === 1, `modalen ${namn}: typlistan öppnades inte (${typLista} listor).`);
  typVal = await overst('[role="option"]', "Deadline");
  krav(typVal.finns === true && typVal.iVyn === true && typVal.overst === true, `modalen ${namn}: typlistans val "Deadline" ${JSON.stringify(typVal)}: väntat synligt, inom vyn och överst (ej bakom modalen).`);
  if (typVal.finns) {
    await page.getByRole("option", { name: "Deadline" }).click({ timeout: 3000 }).catch(() => krav(false, `modalen ${namn}: "Deadline" gick inte att klicka (något ligger över listan).`));
    { const v = await vantaPaVarde((x) => x.typ === "deadline"); krav(v.typ === "deadline", `modalen ${namn}: valet nådde inte formulärets typ (${JSON.stringify(v)}).`); }
  }

  // Datum (en typlista som blev kvar öppen stängs först, så att resten av provet kan mäta sitt)
  if ((await page.locator('[role="listbox"]').count()) > 0) await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Datum", exact: true }).click({ timeout: 3000 }).catch(() => krav(false, `modalen ${namn}: datumknappen gick inte att trycka på.`));
  dag = await overst('[role="gridcell"] button', "15");
  krav(dag.finns === true && dag.iVyn === true && dag.overst === true, `modalen ${namn}: kalenderns dag 15 ${JSON.stringify(dag)}: väntat synlig, inom vyn och överst.`);
  if (dag.finns) {
    await page.locator('[role="gridcell"] button:not([disabled])', { hasText: /^15$/ }).first().click({ timeout: 3000 }).catch(() => krav(false, `modalen ${namn}: dag 15 gick inte att klicka (något ligger över kalendern).`));
    { const v = await vantaPaVarde((x) => /-15$/.test(x.datum || "")); krav(/-15$/.test(v.datum || ""), `modalen ${namn}: dag 15 nådde inte formulärets datum (${JSON.stringify(v)}).`); }
    // Månadsnavigering efter ett valt datum (rotorsaken: styrd månad).
    await page.getByRole("button", { name: "Datum", exact: true }).click();
    const rubrikFore = await page.locator('[role="grid"]').first().evaluate((g) => g.closest("[data-radix-popper-content-wrapper]")?.textContent?.slice(0, 40) ?? "");
    await page.getByRole("button", { name: /next|nästa|Go to the Next Month/i }).first().click();
    const rubrikEfter = await page.locator('[role="grid"]').first().evaluate((g) => g.closest("[data-radix-popper-content-wrapper]")?.textContent?.slice(0, 40) ?? "");
    krav(rubrikFore !== rubrikEfter, `modalen ${namn}: månadspilen gjorde ingenting med ett valt datum (${rubrikFore} / ${rubrikEfter}).`);
    // Escape stänger kalendern men inte modalen.
    await page.keyboard.press("Escape");
    krav((await page.locator('[role="grid"]').count()) === 0, `modalen ${namn}: Escape stängde inte kalendern.`);
    krav((await page.locator('[role="dialog"]').count()) >= 1, `modalen ${namn}: Escape stängde hela modalen i stället för bara kalendern.`);
  }

  // Tid
  if (vantat === 0) {
    await page.getByRole("combobox", { name: "Timme" }).click();
    const tim = await overst('[role="option"]', "01");
    krav(tim.finns === true && tim.iVyn === true && tim.overst === true, `modalen ${namn}: timlistans val "01" ${JSON.stringify(tim)}: väntat synligt, inom vyn och överst.`);
    await page.getByRole("option", { name: "01" }).click({ timeout: 3000 }).catch(() => krav(false, `modalen ${namn}: timme 01 gick inte att klicka.`));
    await page.getByRole("combobox", { name: "Minut" }).click({ timeout: 3000 }).catch(() => {});
    await page.getByRole("option", { name: "30", exact: true }).click({ timeout: 3000 }).catch(() => krav(false, `modalen ${namn}: minut 30 gick inte att klicka.`));
    { const v = await vantaPaVarde((x) => x.tid === "01:30"); krav(v.tid === "01:30", `modalen ${namn}: tiden blev ${JSON.stringify(v.tid)}, väntat "01:30".`); }
    // Tangentbord: fokusera timknappen, öppna med Enter, välj med pilar och Enter.
    await page.getByRole("combobox", { name: "Timme" }).focus();
    await page.keyboard.press("Enter");
    await page.waitForSelector('[role="option"][data-highlighted]');
    await page.waitForTimeout(150);
    // Radix flyttar fokus till det valda valet först efter en ram: pila tills nästa val är markerat (högst tre gånger).
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(60);
      if ((await page.locator('[role="option"][data-highlighted]').first().textContent().catch(() => "")) === "02") break;
    }
    await page.keyboard.press("Enter");
    const efterTangent = (await vantaPaVarde((x) => x.tid === "02:30")).tid;
    krav(efterTangent === "02:30", `modalen ${namn}: tangentbordsval (Enter, pil ned, Enter) av timme gav ${JSON.stringify(efterTangent)}, väntat "02:30".`);
  }
  } catch (e) {
    krav(false, `modalen ${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}): något i kedjan gick inte att göra.`);
  }
  matt.push(`modalen ${namn}: typ ${JSON.stringify(typVal)}, dag 15 ${JSON.stringify(dag)}, värde ${JSON.stringify(await varde())}`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `modal-${vp.width}.png`) });
  await context.close();
}

/**
 * Var en panel slutar nedtill (0.231.0, cllp/ops-framework#602): på telefonen bottenradens överkant minus mikrofonens lyft (`--panel-botten`),
 * utan synlig bottenrad fönstrets underkant. EN mätning för avsnitt 15, 22 och 53, som alla mätte att knappraden vilade mot fönstret innan
 * panelen slutade ovanför raden. CP 2026-11-15: "TAlk finns ju inte när man skall skriva text i ärenden mm."
 * @param {import("playwright").Page} page
 * @returns {Promise<number>}
 */
function panelUnderkant(page) {
  return page.evaluate(() => {
    const n = document.querySelector("nav[data-ops-bottenrad]");
    const r = n ? n.getBoundingClientRect() : null;
    if (!r || r.height <= 0) return innerHeight;
    return r.top - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bottom-nav-overhang")) * 16 || 0);
  });
}

// ══ 15. SKAPA ÄR EN PANEL, INTE EN MODAL, OCH "SKAPA I" ÄR EN DIALOG (0.31.0, avsnitt 16 och 12) ═
// CP: "Låt det vara paneler istället för modaler precis som i sessionstudio", och (15:01, 390 px): arket täckte hela huvudet, nästa
// fält klipptes utan knapprad, och valkorten var höga med stor text. Mått: ingen role=dialog för formuläret, panelen i
// innehållskolumnen på dator (896 px som SS EventEditRouteView, centrerad, huvudet och gruppanelen kvar, fast knapprad längst ned till höger) och helskärm
// på telefon (rubrikrad, minst tre valkort och knappraden samtidigt, ingen överflödning, tangentbord simulerat med 500 px höjd).
/** @param {import("playwright").Page} page @param {boolean} mobil */
async function oppnaSkapaPanel(page, mobil) {
  await page.getByRole("button", { name: "Skapa", exact: true }).last().click();
  await page.getByRole("button", { name: "Ny händelse" }).click();
}
async function skapaPanelYta() {
for (const [namn, vp] of /** @type {const} */ ([["1280 px", { width: 1280, height: 800 }], ["390 px", { width: 390, height: 844 }]])) {
  const mobil = vp.width < 800;
  const { page, context } = await oppna("skapa", vp);
  try {
    await oppnaSkapaPanel(page, mobil);
    await page.waitForSelector("[data-skapa-panel]", { timeout: 3000 });
    // ⛔ MUSEN OCH ÖVERGÅNGARNA ÄR EN DEL AV MÄTNINGEN (#448). Pekaren står kvar där "Ny händelse" trycktes, och vid 390 px hamnar den då
    // över Avbryt: knappen är `:hover` och läses mitt i sin övergång på 0,15 s (`rgba(142, 122, 78, 0.008)`). Vad som ligger under
    // pekaren beror på typsnittets mått, så samma kontroll var grön i en miljö och röd i en annan. Pekaren flyttas till hörnet, och
    // alla övergångar får löpa färdigt (högst 1 s, så att en oändlig animation inte hänger mätningen) innan färgerna läses.
    await page.mouse.move(0, 0);
    await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))), new Promise((r) => setTimeout(r, 1000))]));
    const m = await page.evaluate(() => {
      const panel = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-panel]"));
      const r = panel.getBoundingClientRect();
      const kol = panel.firstElementChild ? panel.firstElementChild.getBoundingClientRect() : r;
      const knappar = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-knappar]"));
      const kr = knappar.getBoundingClientRect();
      const h2 = panel.querySelector("h2");
      const hr = h2 ? h2.getBoundingClientRect() : null;
      // ⛔ 0.329.0 (cllp/lifehub.app#1348): huvudet är titeln och ett kryss (`[data-panel-stang]`), som `OpsModal`. Förut "‹ Tillbaka".
      const tillbaka = panel.querySelector("[data-panel-stang]");
      const tr = tillbaka ? tillbaka.getBoundingClientRect() : null;
      const kort = [...panel.querySelectorAll('[role="radiogroup"] label')].map((l) => l.getBoundingClientRect());
      const spara = [...panel.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Skicka in");
      const avbryt = [...panel.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Avbryt");
      const sr = spara ? spara.getBoundingClientRect() : null;
      const header = document.querySelector("header");
      const gruppPanel = document.querySelector('nav[aria-label="Mina grupper"]');
      const inHeader = header ? header.getBoundingClientRect() : null;
      const inner = /** @type {HTMLElement} */ (panel.querySelector("[data-skapa-panel] > div"));
      const ir = inner ? inner.getBoundingClientRect() : kol;
      return {
        panel: { x: r.x, y: r.y, w: r.width, h: r.height },
        kolW: ir.width, kolMitt: ir.x + ir.width / 2, panelMitt: r.x + r.width / 2,
        dialoger: document.querySelectorAll('[role="dialog"]').length,
        knappar: { top: kr.top, bottom: kr.bottom },
        rubrik: hr ? { top: hr.top, bottom: hr.bottom, x: hr.x, w: hr.width } : null,
        tillbaka: tr ? { top: tr.top, bottom: tr.bottom, x: tr.x } : null,
        kortAntal: kort.length,
        kortSynliga: kort.filter((k) => k.top >= 0 && k.bottom <= innerHeight).length,
        kortHojd: kort.map((k) => Math.round(k.height)),
        sparaR: sr ? sr.right : null,
        sparaBg: spara ? getComputedStyle(spara).backgroundColor : null,
        avbrytBg: avbryt ? getComputedStyle(avbryt).backgroundColor : null,
        knappraden: knappar.querySelector("div") ? knappar.querySelector("div").getBoundingClientRect().right : null,
        headerSyns: !!inHeader && inHeader.height > 0 && inHeader.bottom > 0 && getComputedStyle(header).visibility !== "hidden",
        headerTop: inHeader ? inHeader.top : null,
        gruppPanelSyns: !!gruppPanel && gruppPanel.getBoundingClientRect().width > 0 && getComputedStyle(gruppPanel.closest("div.hidden, div") || gruppPanel).display !== "none",
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        appvy: (() => { const a = document.querySelector("[data-appvy]"); return a ? a.getBoundingClientRect().height : -1; })(),
        vh: innerHeight,
        cw: header ? header.getBoundingClientRect().width : document.documentElement.clientWidth,
      };
    });
    matt.push(`skapa-panelen ${namn}: panel ${JSON.stringify(m.panel)}, kolumn ${m.kolW.toFixed(0)} px, dialoger ${m.dialoger}, knapprad ${m.knappar.top.toFixed(0)}..${m.knappar.bottom.toFixed(0)} av ${m.vh}, valkort ${m.kortSynliga}/${m.kortAntal} synliga (höjd ${m.kortHojd.join(",")}), Spara höger ${m.sparaR} mot knapprad ${m.knappraden}`);
    krav(m.dialoger === 0, `skapa-panelen ${namn}: ${m.dialoger} role=dialog medan formuläret visas. Väntat 0: skapa är en panel, inte en modal.`);
    // ⛔ 0.231.0 (cllp/ops-framework#602): PÅ TELEFONEN SLUTAR PANELEN OVANFÖR BOTTENRADEN. Här mättes förut att knappraden vilade mot fönstrets
    // underkant och att panelen var helskärm (CP 2026-09-29 15:01, "inträngt": raden fick inte ligga över knappraden). CP 2026-11-15: "TAlk finns
    // ju inte när man skall skriva text i ärenden mm." och om skissen "Snyggt kör på skissen": raden med TALK syns, och knappraden ligger ovanför den.
    // Underkanten är därför bottenradens överkant minus mikrofonens lyft (`--panel-botten`); på datorn finns ingen rad och den är fönstrets.
    const underkant = await panelUnderkant(page);
    krav(m.knappar.bottom <= underkant + 0.5 && m.knappar.top >= 0, `skapa-panelen ${namn}: knappraden ligger utanför vyn eller under bottenraden (${m.knappar.top.toFixed(0)}..${m.knappar.bottom.toFixed(0)}, underkant ${underkant.toFixed(0)} av ${m.vh}).`);
    krav(m.knappar.bottom >= underkant - 1, `skapa-panelen ${namn}: knappraden vilar inte längst ned (slutar ${m.knappar.bottom.toFixed(0)}, väntat ${underkant.toFixed(0)}).`);
    krav(m.sparaR !== null && m.knappraden !== null && Math.abs(m.sparaR - (m.knappraden - 16)) <= 1.5, `skapa-panelen ${namn}: Spara slutar ${m.sparaR} men knappradens innerkant är ${m.knappraden === null ? "?" : m.knappraden - 16}. Väntat längst till höger.`);
    krav(m.sparaBg !== null && m.sparaBg !== "rgba(0, 0, 0, 0)" && m.avbrytBg === "rgba(0, 0, 0, 0)", `skapa-panelen ${namn}: Spara har bakgrund ${m.sparaBg} och Avbryt ${m.avbrytBg}. Väntat en fylld Spara och en Avbryt som textknapp.`);
    krav(!m.overflow, `skapa-panelen ${namn}: horisontell överflödning.`);
    krav(m.tillbaka !== null && m.rubrik !== null && Math.abs((m.tillbaka.top + m.tillbaka.bottom) / 2 - (m.rubrik.top + m.rubrik.bottom) / 2) < 8 && m.tillbaka.x > m.rubrik.x, `skapa-panelen ${namn}: krysset står inte på rubrikens rad till höger om den (${JSON.stringify(m.tillbaka)} ${JSON.stringify(m.rubrik)}).`);
    krav(m.kortSynliga >= 3, `skapa-panelen ${namn}: ${m.kortSynliga} av ${m.kortAntal} valkort syns samtidigt med rubrikraden och knappraden, väntat minst 3.`);
    if (mobil) {
      krav(Math.abs(m.panel.x) < 0.5 && Math.abs(m.panel.y) < 0.5 && Math.abs(m.panel.w - m.cw) < 0.5 && Math.abs(m.panel.h - underkant) < 1, `skapa-panelen ${namn}: panelen är ${JSON.stringify(m.panel)}, väntat 0,0 ${m.cw}x${underkant.toFixed(0)}: hela bredden, och höjden ned till bottenraden och mikrofonens lyft (0.231.0, #602).`);
      krav(m.kortHojd.every((h) => h <= 60), `skapa-panelen ${namn}: valkorten är ${m.kortHojd.join(", ")} px höga, väntat högst 60 (tätt, som SS).`);
      // Tangentbord: fönstret krymper till 500 px. Aktivt fält och knapprad ska båda synas.
      await page.setViewportSize({ width: vp.width, height: 500 });
      await page.waitForTimeout(150);
      await page.locator("[data-beskrivning]").focus();
      await page.locator("[data-beskrivning]").scrollIntoViewIfNeeded();
      const t = await page.evaluate(() => {
        const b = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-knappar]")).getBoundingClientRect();
        const f = /** @type {HTMLElement} */ (document.querySelector("[data-beskrivning]")).getBoundingClientRect();
        const p = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-panel]")).getBoundingClientRect();
        return { knTop: b.top, knBottom: b.bottom, fBottom: f.bottom, fTop: f.top, pH: p.height, vh: innerHeight };
      });
      matt.push(`skapa-panelen ${namn} med tangentbord (500 px): panel ${t.pH.toFixed(0)} px hög, knapprad ${t.knTop.toFixed(0)}..${t.knBottom.toFixed(0)}, fältet ${t.fTop.toFixed(0)}..${t.fBottom.toFixed(0)}`);
      krav(t.pH <= 500.5 && t.knBottom <= 500.5 && t.knTop >= 0, `skapa-panelen ${namn} med tangentbord: panelen ${t.pH.toFixed(0)} px och knappraden ${t.knTop.toFixed(0)}..${t.knBottom.toFixed(0)} ryms inte i 500 px.`);
      krav(t.fBottom <= t.knTop + 0.5 && t.fTop >= 0, `skapa-panelen ${namn} med tangentbord: aktivt fält ${t.fTop.toFixed(0)}..${t.fBottom.toFixed(0)} ligger under knappraden (${t.knTop.toFixed(0)}) eller utanför vyn.`);
      await page.setViewportSize(vp);
    } else {
      krav(m.headerSyns && m.headerTop !== null && m.headerTop <= 0.5, `skapa-panelen ${namn}: huvudet syns inte (top ${m.headerTop}).`);
      krav(m.gruppPanelSyns, `skapa-panelen ${namn}: gruppanelen syns inte medan panelen visas.`);
      krav(Math.abs(m.kolW - 896) <= 1, `skapa-panelen ${namn}: kolumnen är ${m.kolW.toFixed(0)} px bred, väntat 896 (SS EventEditRouteView.jsx:145 max-w-4xl).`);
      krav(Math.abs(m.kolMitt - m.panelMitt) <= 1, `skapa-panelen ${namn}: kolumnen är inte centrerad i innehållskolumnen (${m.kolMitt.toFixed(1)} mot ${m.panelMitt.toFixed(1)}).`);
      krav(m.appvy === 0, `skapa-panelen ${namn}: appens vy är inte dold medan panelen visas (höjd ${m.appvy}).`);
    }
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `skapa-panel-${vp.width}.png`) });
    // Krysset: appens vy tillbaka, panelen borta.
    await page.locator("[data-skapa-panel] [data-panel-stang]").click();
    const efter = await page.evaluate(() => ({ panel: document.querySelectorAll("[data-skapa-panel]").length, vy: (() => { const a = document.querySelector("[data-appvy]"); return a ? a.getBoundingClientRect().height : -1; })() }));
    krav(efter.panel === 0 && efter.vy > 0, `skapa-panelen ${namn}: efter krysset finns ${efter.panel} paneler och appens vy har höjd ${efter.vy}. Väntat 0 och synlig.`);
  } catch (e) {
    krav(false, `skapa-panelen ${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}): panelen öppnades inte.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `skapa-panel-${vp.width}-avbrott.png`) }).catch(() => {});
  }
  await context.close();
}
// "Skapa i" (0.35.0, #190): ingen gruppväljare. Panelen öppnas direkt i den aktiva gruppen, och dialogen nås bara från raden
// "Skapas i" och visar bara appens egna mål (Mina kalendrar), aldrig en sektion Grupper. Ett val där når formuläret som `mal`,
// och posten skapas ändå i den aktiva gruppen.
for (const [namn, vp] of /** @type {const} */ ([["1280 px", { width: 1280, height: 800 }], ["390 px", { width: 390, height: 844 }]])) {
  const { page, context } = await oppna("skapa", vp, standardtema, 1, "g2");
  try {
    await oppnaSkapaPanel(page, vp.width < 800);
    await page.waitForSelector("[data-skapa-panel]", { timeout: 3000 });
    const fore = await page.evaluate(() => ({ dialoger: document.querySelectorAll('[role="dialog"][aria-label="Skapa i"]').length, grupp: (document.querySelector("[data-grupp]") || {}).textContent }));
    krav(fore.dialoger === 0, `skapa i ${namn}: väljaren "Skapa i" öppnades före panelen (${fore.dialoger}). Väntat panelen direkt, i den aktiva gruppen.`);
    krav(fore.grupp === "groupId=g2", `skapa i ${namn}: formuläret fick ${fore.grupp}, väntat groupId=g2 (den aktiva gruppen).`);
    await page.getByRole("button", { name: "Skapas i: Testgruppen" }).click();
    const dlg = page.getByRole("dialog", { name: "Skapa i" });
    await dlg.waitFor({ timeout: 3000 });
    const d = await dlg.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const rader = [...el.querySelectorAll("section")].map((s) => ({ namn: s.getAttribute("aria-label"), antal: s.querySelectorAll("button").length }));
      return { x: r.x, w: r.width, top: r.top, bottom: r.bottom, vw: (document.querySelector('header') || document.documentElement).getBoundingClientRect().width, vh: innerHeight, rader, radie: parseFloat(getComputedStyle(el).borderTopLeftRadius), avbryt: [...el.querySelectorAll("button")].some((b) => (b.textContent || "").trim() === "Avbryt") };
    });
    matt.push(`skapa i ${namn}: dialog ${d.w.toFixed(0)} px bred, sektioner ${JSON.stringify(d.rader)}`);
    krav(vp.width < 640 ? true : d.radie === 24, `skapa i ${namn}: dialogen har rundning ${d.radie}, väntat 24 (SS rounded-2xl).`);
    krav(d.rader.length === 1 && d.rader[0].namn === "Mina kalendrar" && d.rader[0].antal === 2, `skapa i ${namn}: sektionerna är ${JSON.stringify(d.rader)}, väntat bara Mina kalendrar med två poster (ingen sektion Grupper sedan 0.35.0).`);
    krav(d.avbryt && d.x >= 0 && d.x + d.w <= d.vw + 0.5 && d.bottom <= d.vh + 0.5, `skapa i ${namn}: Avbryt saknas eller dialogen ligger utanför vyn.`);
    krav(vp.width < 800 ? Math.abs(d.w - d.vw) < 1 : d.w <= 384.5, `skapa i ${namn}: dialogen är ${d.w.toFixed(0)} px bred (väntat helbredd som ark på telefon, högst 384 centrerad på dator).`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `skapa-i-${vp.width}.png`) });
    await dlg.getByRole("button", { name: /Semester/ }).click();
    await page.waitForSelector("[data-skapa-panel]", { timeout: 3000 });
    const efter = await page.evaluate(() => ({ grupp: (document.querySelector("[data-grupp]") || {}).textContent, rad: [...document.querySelectorAll("[data-skapa-panel] button")].map((b) => b.getAttribute("aria-label")).filter(Boolean) }));
    krav(efter.grupp === "groupId=g2", `skapa i ${namn}: formuläret fick ${efter.grupp} efter valet av kalender, väntat groupId=g2 (posten skapas i den aktiva gruppen).`);
    krav(efter.rad.includes("Skapas i: Semester"), `skapa i ${namn}: raden "Skapas i: Semester" saknas (${efter.rad.join(", ")}).`);
  } catch (e) {
    krav(false, `skapa i ${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

}
await skapaPanelYta();

// ══ 16. DESIGN-QA cllp/bolag-ops#475, RAMVERKETS DEL (0.31.0, avsnitt 8) ══════
// Fynd 1: ingen horisontell överflödning på Hub eller modulsidan, varken med eller utan appens egen padding, vid 390, 768 och
// 1280 px. Fynd 2: samma modell överallt (panel från lg, annars en växlare i huvudet som visar den aktiva gruppen, aldrig en
// ensam chevron). Fynd 3: en sida under modulen bär samma tillbaka-rad. Fynd 4: barnkorten är samma kort som Hubs, med ikon och
// info. Fynd 5: Fråga står med namn i mobilmenyn, och ikonknapparna i huvudet har aria-label och tooltip. Fynd 8: infon i
// `ink-secondary`, "Inget nytt" i en egen statusstil.
for (const scen of ["hub", "hubmodul", "hubnaken", "hubmodulnaken"]) {
  for (const bredd of [390, 768, 1280]) {
    const { page, context } = await oppna(scen, { width: bredd, height: 900 });
    const o = await page.evaluate(() => {
      const d = document.documentElement;
      const bredaste = [...document.querySelectorAll("main *")].reduce((m, el) => Math.max(m, el.getBoundingClientRect().right), 0);
      return { sw: d.scrollWidth, cw: d.clientWidth, bredaste: Math.round(bredaste) };
    });
    krav(o.sw <= o.cw, `${scen} ${bredd} px: horisontell överflödning (scrollWidth ${o.sw} mot clientWidth ${o.cw}, bredaste element i main slutar ${o.bredaste}).`);
    await context.close();
  }
}
// Fynd 2: samma modell överallt.
for (const scen of ["hub", "hubmodul"]) {
  for (const bredd of [390, 900, 1280]) {
    const { page, context } = await oppna(scen, { width: bredd, height: 900 });
    const g = await page.evaluate(() => {
      const syns = (/** @type {Element | null} */ el) => !!el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
      const panel = document.querySelector('nav[aria-label="Mina grupper"]');
      const vaxlare = document.querySelector('header button[aria-label^="Byt grupp"]');
      const vr = vaxlare ? vaxlare.getBoundingClientRect() : null;
      const namn = vaxlare ? [...vaxlare.querySelectorAll("span")].map((x) => x.textContent || "").join("|") : "";
      // 0.31.1: knappen har två former (mobilens gruppmärke `md:hidden`, från md märke + namn). Märket är det första SYNLIGA barnets första barn.
      const synligtBarn = vaxlare ? [...vaxlare.children].find((c) => c.getBoundingClientRect().width > 0) : null;
      const markW = synligtBarn ? (synligtBarn.hasAttribute("data-gruppmarke") ? synligtBarn : synligtBarn.firstElementChild ?? synligtBarn).getBoundingClientRect().width : 0;
      const synligText = vaxlare ? [...vaxlare.querySelectorAll("span")].filter((x) => x.getBoundingClientRect().width > 0 && (x.textContent || "").trim().length > 3).map((x) => (x.textContent || "").trim()) : [];
      return { panel: syns(panel), vaxlare: syns(vaxlare), namn, markW, synligText, vr: vr ? { w: vr.width, h: vr.height } : null };
    });
    matt.push(`gruppmodellen ${scen} ${bredd} px: panel ${g.panel}, växlare ${g.vaxlare}${g.vr ? ` ${g.vr.w.toFixed(0)}x${g.vr.h.toFixed(0)}` : ""}, märke ${g.markW} px, synlig text ${JSON.stringify(g.synligText)}`);
    if (bredd >= 1024) {
      krav(g.panel && !g.vaxlare, `gruppmodellen ${scen} ${bredd} px: panel ${g.panel} och växlare ${g.vaxlare}. Väntat panel och ingen växlare från lg.`);
    } else {
      krav(!g.panel && g.vaxlare, `gruppmodellen ${scen} ${bredd} px: panel ${g.panel} och växlare ${g.vaxlare}. Väntat en växlare i huvudet och ingen panel under lg.`);
      krav(g.markW >= 20, `gruppmodellen ${scen} ${bredd} px: växlaren har inget märke (${g.markW} px): en ensam chevron utan grupp.`);
      if (bredd >= 768) krav(g.synligText.some((/** @type {string} */ t) => t.startsWith("Claes Philip Staiger Konsulting")), `gruppmodellen ${scen} ${bredd} px: växlaren visar inte den aktiva gruppens namn (${JSON.stringify(g.synligText)}).`);
    }
    await context.close();
  }
}
// Fynd 3: en sida under modulen bär samma tillbaka-rad (0.31.2: en textlänk "Tillbaka" till ETT steg upp, se avsnitt 19).
{
  const { page, context } = await oppna("hubbarn", { width: 1280, height: 900 });
  const r = await page.evaluate(() => {
    const n = document.querySelector('nav[aria-label="Var du är"]');
    if (!n) return null;
    return { text: (n.textContent || "").replace(/\s+/g, " ").trim(), lankar: [...n.querySelectorAll("a")].map((a) => a.getAttribute("href")) };
  });
  krav(r !== null, "sidan under modulen: tillbaka-raden saknas. Varje sida under Hub ska ha den (OpsView tillbaka).");
  if (r) {
    matt.push(`sidan under modulen: "${r.text}", länkar ${JSON.stringify(r.lankar)}`);
    krav(r.text === "Tillbaka" && JSON.stringify(r.lankar) === '["/ekonomi"]', `sidan under modulen: raden är "${r.text}" med länkar ${JSON.stringify(r.lankar)}. Väntat "Tillbaka" med en länk till /ekonomi (ett steg upp).`);
  }
  await context.close();
}
// Fynd 4 och 8: barnkorten är samma kort som Hubs, och infon är läsbar.
{
  const { page, context } = await oppna("hubmodul", { width: 1280, height: 900 });
  const k = await page.evaluate(() => {
    const kort = (/** @type {Element} */ a) => {
      const cs = getComputedStyle(a);
      const ikon = a.querySelector("span svg");
      return { radie: cs.borderTopLeftRadius, padding: cs.padding, bg: cs.backgroundColor, ikon: !!ikon, ikonStorlek: ikon ? ikon.getBoundingClientRect().width : 0, text: (a.textContent || "").trim() };
    };
    const barn = [...document.querySelectorAll("main ul[aria-label] > li > a")].map(kort);
    const p = document.createElement("div");
    p.style.color = "var(--color-ink-secondary)";
    document.body.appendChild(p);
    const sek = getComputedStyle(p).color;
    p.remove();
    const infoFarger = [...document.querySelectorAll("main ul[aria-label] > li > a > span:not(:first-child)")].map((e) => ({ text: (e.textContent || "").trim(), farg: getComputedStyle(e).color, status: e.getAttribute("data-status") }));
    return { barn, sek, infoFarger };
  });
  krav(k.barn.length === 6 && k.barn.every((b) => b.ikon && Math.abs(b.ikonStorlek - 20) < 0.6), `barnkorten: ${k.barn.filter((b) => b.ikon).length} av ${k.barn.length} har ikon på 20 px (väntat alla, samma som Hubs kort).`);
  krav(k.barn.every((b) => b.radie === k.barn[0].radie && b.padding === k.barn[0].padding && b.bg === k.barn[0].bg), `barnkorten: rundning, padding eller yta skiljer sig mellan korten.`);
  const inkomster = k.infoFarger.filter((i) => i.text.length > 0);
  krav(inkomster.length >= 2 && inkomster.every((i) => i.farg === k.sek), `infon: färgerna är ${JSON.stringify(inkomster.map((i) => i.farg))}, väntat ink-secondary ${k.sek}.`);
  krav(inkomster.some((i) => i.status === "inget-nytt" && i.text === "Inget nytt") && inkomster.some((i) => i.status === null && i.text.startsWith("Ny faktura")), `"Inget nytt" har inte en egen statusstil skild från infon (${JSON.stringify(inkomster)}).`);
  await context.close();
}
// Fynd 5: Fråga står med namn i mobilmenyn, och ikonknapparna i huvudet har aria-label och en synlig tooltip.
{
  const { page, context } = await oppna("full", { width: 390, height: 844 });
  await page.getByRole("button", { name: "Meny" }).last().click();
  const dlg = page.locator('[role="dialog"]');
  await dlg.waitFor({ timeout: 3000 }).catch(() => {});
  const fraga = await dlg.locator("a, button").filter({ hasText: "Fråga" }).count().catch(() => 0);
  krav(fraga === 1, `mobilmenyn: ${fraga} rader med namnet Fråga, väntat 1 (åtgärden som flyttats till menyn måste heta något där).`);
  await context.close();
}
{
  const { page, context } = await oppna("full", { width: 1280, height: 800 });
  const lankar = await page.evaluate(() => [...document.querySelectorAll("header a[aria-label]")].map((a) => a.getAttribute("aria-label")));
  krav(["Inkorg", "Sök", "Fråga", "Min profil"].every((n) => lankar.includes(n)), `huvudets ikonknappar: aria-label ${JSON.stringify(lankar)}, väntat Inkorg, Sök, Fråga och Min profil.`);
  await page.locator('header a[aria-label="Sök"]').hover();
  const tip = await page.getByRole("tooltip").first().waitFor({ timeout: 2500 }).then(() => page.getByRole("tooltip").first().textContent()).catch(() => null);
  matt.push(`huvudets tooltip vid hover på Sök: ${JSON.stringify(tip)}`);
  krav(tip !== null && tip.includes("Sök"), `huvudets ikonknappar: hover på Sök gav ingen synlig tooltip med namnet (${JSON.stringify(tip)}).`);
  await context.close();
}

// ══ 17. PRIMITIVERNA MOT SS OCH TOKENS (0.31.0, avsnitt 14) ═════════════════
// CP: "Dubbelkolla alla primitiver så att det blir enhetligt med sessionstudio nu." Ett urval mäts i BÅDA teman: knapp, fält,
// väljare, datum, tid, segmenterad, kort, rad, pill och tagg: rundning, höjd, kantbredd, yta och hover mot tokens (SS-förlagorna
// står i docs/jamforelser/0.31.0/primitiver.md). Värdena är SS egna: fält `rounded` 12 px och 1,5 px kant (`TextInput.jsx:102`),
// väljare 1 px (`themedSelectShared.js:72`), knapp `md` 44 px hög och `sm` 12 px text (`PrimaryButton.jsx:44-47`).
for (const tema of /** @type {const} */ (["light", "dark"])) {
  const { page, context } = await oppna("galleri", { width: 1280, height: 1600 }, tema, 2);
  await page.evaluate(() => document.fonts.ready);
  const g = await page.evaluate(() => {
    /** @param {string} v */
    const tok = (v) => { const p = document.createElement("div"); p.style.cssText = `border-radius:var(${v});background:var(${v})`; document.body.appendChild(p); const cs = getComputedStyle(p); const r = { radie: cs.borderTopLeftRadius, farg: cs.backgroundColor }; p.remove(); return r; };
    /** @param {string} v */
    const farg = (v) => { const p = document.createElement("div"); p.style.backgroundColor = `var(${v})`; document.body.appendChild(p); const c = getComputedStyle(p).backgroundColor; p.remove(); return c; };
    /** @param {string} p */
    const mat = (p) => {
      const el = /** @type {HTMLElement | null} */ (document.querySelector(`[data-p="${p}"]`));
      if (!el) return null;
      const valjare = { falt: "input", select: "button", datum: "button", tid: "button", segment: "[role='tablist']", radio: "[role='radiogroup'] label", kort: ":scope > *", checkbox: "label span[aria-hidden]", pill: "span", tag: "span", chip: "button" };
      const t = /** @type {HTMLElement} */ (el.matches("button, input, textarea, a") ? el : el.querySelector(/** @type {any} */ (valjare)[p] || "button, span") || el);
      const cs = getComputedStyle(t);
      const r = t.getBoundingClientRect();
      // ⛔ Chromium (headless) AVRUNDAR en 1,5 px kant till 1 px i det BERÄKNADE värdet även vid skala 2 (mätt: `border: 1.5px solid` ger
      // "1px" i `getComputedStyle`), så kantbredden läses ur stilmallens regel för klassen, det som författaren skrev och webbläsaren ritar
      // på en riktig skärm. Klassen måste också sitta på elementet.
      /** @param {any} lista @returns {any} */
      const finn = (lista) => { for (const r of lista) { if (r.selectorText === ".border-\\[1\\.5px\\]") return r; if (r.cssRules) { const x = finn(r.cssRules); if (x) return x; } } return null; };
      const regel = finn([...document.styleSheets].flatMap((ss) => [...ss.cssRules]));
      return { klass: t.className, kantRegel: regel ? /** @type {any} */ (regel).style.borderWidth : null, dpr: devicePixelRatio, tagg: t.tagName, radie: parseFloat(cs.borderTopLeftRadius), kant: parseFloat(cs.borderTopWidth), bg: cs.backgroundColor, h: r.height, font: parseFloat(cs.fontSize) };
    };
    const ut = { base: parseFloat(tok("--radius-base").radie), card: parseFloat(tok("--radius-card").radie), surface: farg("--color-surface"), raised: farg("--color-raised") };
    /** @type {Record<string, any>} */
    const m = {};
    for (const p of ["knapp-primary", "knapp-secondary", "knapp-ghost", "knapp-sm", "falt", "select", "datum", "tid", "segment", "kort", "pill", "tag", "chip", "checkbox"]) m[p] = mat(p);
    return { ...ut, m };
  });
  const m = g.m;
  const finns = Object.entries(m).filter(([, v]) => v === null).map(([k]) => k);
  krav(finns.length === 0, `primitiverna ${tema}: ${finns.join(", ")} hittades inte i galleriet (golv: alla fjorton).`);
  if (finns.length === 0) {
    matt.push(`primitiverna ${tema}: fält ${m.falt.radie}px/${m.falt.kant}px/${m.falt.h.toFixed(0)}px, väljare ${m.select.radie}px/${m.select.kant}px, datum ${m.datum.radie}px, tid ${m.tid.radie}px, knapp ${m["knapp-primary"].h.toFixed(0)}px hög, liten ${m["knapp-sm"].font}px text, kort ${m.kort.radie}px (bas ${g.base}px, kort ${g.card}px)`);
    for (const k of ["knapp-primary", "knapp-secondary", "knapp-ghost"]) {
      krav(m[k].h >= 43.5 && m[k].radie >= m[k].h / 2, `primitiverna ${tema}: ${k} är ${m[k].h.toFixed(0)} px hög med rundning ${m[k].radie}: väntat 44 och piller (CP 2026-09-28).`);
    }
    krav(m["knapp-sm"].font === 12 && m["knapp-sm"].h >= 31.5, `primitiverna ${tema}: liten knapp har text ${m["knapp-sm"].font} px och höjd ${m["knapp-sm"].h.toFixed(0)}, väntat 12 px och minst 32 (SS PrimaryButton sm).`);
    krav(m.falt.radie === g.base && m.falt.klass.split(/\s+/).includes("border-[1.5px]") && m.falt.kantRegel === "1.5px" && m.falt.bg === g.surface && m.falt.h >= 43.5, `primitiverna ${tema}: textfältet är ${m.falt.radie}px, kantregel ${m.falt.kantRegel}, yta ${m.falt.bg}, höjd ${m.falt.h.toFixed(0)}. Väntat ${g.base}px, 1,5px, ${g.surface}, minst 44 (SS TextInput).`);
    for (const k of ["select", "datum", "tid"]) {
      krav(m[k].radie === g.base && Math.abs(m[k].kant - 1) < 0.05 && m[k].bg === g.surface && m[k].h >= 43.5, `primitiverna ${tema}: ${k} är ${m[k].radie}px, kant ${m[k].kant}px, yta ${m[k].bg}, höjd ${m[k].h.toFixed(0)}. Väntat ${g.base}px, 1px, ${g.surface}, minst 44 (SS väljare).`);
    }
    krav(m.segment.radie >= 100, `primitiverna ${tema}: den segmenterade väljaren har rundning ${m.segment.radie}, väntat piller.`);
    krav(m.kort.radie === g.card, `primitiverna ${tema}: kortet har rundning ${m.kort.radie}, väntat kortets ${g.card} (SS rounded-2xl).`);
    for (const k of ["pill", "tag", "chip"]) krav(m[k].radie >= 8 && m[k].radie >= m[k].h / 2 - 0.5, `primitiverna ${tema}: ${k} har rundning ${m[k].radie} vid höjd ${m[k].h.toFixed(0)}, väntat piller.`);
  }
  // Hover på en rad: bakgrunden blir tokenets `raised` (SS `hover:bg-card`).
  await page.locator('[data-p="rad"] button, [data-p="rad"] a').first().hover();
  await page.waitForTimeout(400); // hover-övergången (`--duration-fast`) ska ha gått klart
  const hov = await page.evaluate(() => {
    const el = document.querySelector('[data-p="rad"] button, [data-p="rad"] a');
    const p = document.createElement("div");
    p.style.backgroundColor = "var(--color-raised)";
    document.body.appendChild(p);
    const raised = getComputedStyle(p).backgroundColor;
    p.remove();
    return { bg: el ? getComputedStyle(el).backgroundColor : null, raised, radie: el ? parseFloat(getComputedStyle(el).borderTopLeftRadius) : null };
  });
  krav(hov.bg === hov.raised, `primitiverna ${tema}: hover på en rad ger ${hov.bg}, väntat raised ${hov.raised} (SS hover:bg-card).`);
  krav(hov.radie === g.base, `primitiverna ${tema}: raden har rundning ${hov.radie}, väntat ${g.base} (SS --radius).`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `galleri-${tema}.png`), fullPage: true });
  await context.close();
}

// ══ 18. VARJE VALMENY: RADENS TEXT, HÖJD OCH VALDA TILLSTÅND MOT SS (0.31.2) ═════════════════════
// CP 2026-09-29 19:50, med en skärmbild av filtrets "Slag"-dropdown: "Typsnitten är inte syncade. Stor text och kanske inte rätt typsnitt?
// Har ni verkligen gått igenom allt? Kolla olika 'slag'". Raderna var 16 px (SS: 12), hade rundning 8 px och en tjock accentram runt den
// valda raden (Radix flyttar fokus in i menyn). Fyra kopior av samma rad i fyra filer, och menyns egen rad (`radKlass`) hade rättats i
// 0.30.0 utan att valraderna följde med. Tabellen med varje yta och dess SS-förlaga står i docs/jamforelser/0.31.2/menyer.md.
//
// Mäts per yta i BÅDA bredderna (1280 och 390), efter att ytan öppnats med TANGENTBORDET (så att Radix fokus i menyn syns som det gör för
// den som använder tangentbord): radens textstorlek, vikt och typsnitt, vänster- och övre luft, höjd (minst 44 px: tumkravet, SS är 38),
// och på den VALDA raden: ingen kant, ingen konturram, en bock (utom aktiv menyrad, som är färgad som SS) och en yta som skiljer sig
// från behållaren.
//
// ⛔ GOLV: minst så många rader som ytan har, annars är mätningen tom. Och minst 12 ytor mättes (ytorna i tabellen).
const FAMILJ = "Plus Jakarta Sans";
/** @typedef {{ id: string, namn: string, scen?: string, aktiv?: string | null, bredd?: number[], oppna: (page: import("playwright").Page) => Promise<void>, rader: string, valt?: string | null, font: number, vikt?: number, padX?: number | null, padY?: number | null, hojdMin?: number, bock?: boolean, minRader: number, dialog?: boolean, viktUndantag?: number, hojd?: number }} MenyYta */
/** @type {MenyYta[]} */
const MENYYTOR = [
  { id: "filter-slag", namn: "Filter, en ikon per grupp (Slag)", scen: "menyer", oppna: (p) => p.locator('[data-m="filter-ikoner"] button[aria-label^="Slag"]').press("Enter"), rader: '[data-radix-popper-content-wrapper] button[aria-pressed]', valt: '[aria-pressed="true"]', font: 12, padX: 12, padY: 6, vikt: 500, hojd: 28, bock: true, minRader: 4 },
  { id: "filter-sortering", namn: "Filter, sorteringsikonen", scen: "menyer", oppna: (p) => p.locator('[data-m="filter-ikoner"] button[aria-label^="Sortera"]').press("Enter"), rader: '[data-radix-popper-content-wrapper] button[aria-pressed]', valt: '[aria-pressed="true"]', font: 12, padX: 12, padY: 6, vikt: 500, hojd: 28, bock: true, minRader: 2 },
  { id: "filter-samlad", namn: "Filter, samlad panel", scen: "menyer", oppna: (p) => p.locator('[data-m="filter-samlad"] button[aria-label="Filter och sortering"]').press("Enter"), rader: '[data-radix-popper-content-wrapper] button[aria-pressed]', valt: '[aria-pressed="true"]', font: 12, padX: 12, padY: 6, vikt: 500, hojd: 28, bock: true, minRader: 6 },
  { id: "chip-ikon", namn: "OpsFilterChip, ikon", scen: "menyer", oppna: (p) => p.locator('[data-m="chip-ikon"] button').press("Enter"), rader: '[data-radix-popper-content-wrapper] button[aria-pressed]', valt: '[aria-pressed="true"]', font: 12, padX: 12, padY: 6, vikt: 500, hojd: 28, bock: true, minRader: 4 },
  { id: "chip-text", namn: "OpsFilterChip, textpiller", scen: "menyer", oppna: (p) => p.locator('[data-m="chip-text"] button').press("Enter"), rader: '[data-radix-popper-content-wrapper] button[aria-pressed]', valt: '[aria-pressed="true"]', font: 12, padX: 12, padY: 6, vikt: 500, hojd: 28, bock: true, minRader: 4 },
  { id: "tema", namn: "Temaväljaren", scen: "menyer", oppna: (p) => p.locator('[data-m="tema"] button').press("Enter"), rader: '[data-radix-popper-content-wrapper] button[aria-pressed]', valt: '[aria-pressed="true"]', font: 12, padX: 12, padY: 6, vikt: 500, hojd: 28, bock: true, minRader: 3 },
  { id: "status", namn: "Idag/Kommande, statusmenyn", scen: "menyer", oppna: (p) => p.locator('[data-m="status"] [role="tab"]').last().click(), rader: '[role="menuitemradio"]', valt: '[aria-checked="true"]', font: 14, padX: 12, padY: 10, hojd: 40, bock: true, minRader: 3 },
  { id: "select", namn: "OpsSelect", scen: "menyer", oppna: (p) => p.locator('[data-m="select"] button').press("Enter"), rader: '[role="option"]', valt: '[role="option"][data-state="checked"]', font: 14, padX: 12, padY: 8, hojd: 36, bock: true, minRader: 3 },
  { id: "tid", namn: "OpsTimePicker", scen: "menyer", oppna: (p) => p.locator('[data-m="tid"] button').first().press("Enter"), rader: '[role="option"]', valt: '[role="option"][data-state="checked"]', font: 14, padX: 12, padY: 8, hojd: 36, bock: true, minRader: 10 },
  { id: "datum", namn: "OpsDatePicker, dagarna", scen: "menyer", oppna: (p) => p.locator('[data-m="datum"] button').press("Enter"), rader: '[role="grid"] button', valt: null, font: 12, padX: null, padY: null, minRader: 28, dialog: true, viktUndantag: 1 },
  { id: "aktivitet", namn: "Aktivitet, Mer-menyn", scen: "menyer", oppna: (p) => p.locator('[data-m="aktivitet"] button[aria-label="Mer"]').press("Enter"), rader: '[data-radix-popper-content-wrapper] button', valt: null, font: 12, padX: 12, padY: 10, hojd: 36, minRader: 1 },
  { id: "gruppvaljare", namn: "OpsGruppvaljare", scen: "menyer", oppna: async () => {}, rader: '[data-m="gruppvaljare"] ul button', valt: '[aria-current="true"]', font: 12, padX: 12, padY: 8, bock: true, minRader: 3 },
  { id: "header-meny", namn: "Huvudets meny", scen: "full", bredd: [1280], oppna: (p) => p.getByRole("button", { name: /Meny, fler/ }).click(), rader: '[role="dialog"] a[href], [role="dialog"] button[class*="rounded-base"][class*="min-h-11"]', valt: null, font: 12, padX: 12, padY: 10, minRader: 3, dialog: true },
  // ⛔ MENYARKET PÅ TELEFONEN ÄR EN EGEN YTA MED ETT EGET BESLUT (0.218.0). CP 2026-11-11, med en skärmbild ur TestFlight av arket som
  // bottenradens Meny öppnar: "Är inte texten lite väl liten i denna menyn?" Raderna var 12 px; iOS egna listrader är 17 pt. Arket är 16 px
  // (`text-brod`, `ARKRAD_TEXT` i `radKlass.js`) med 20 px ikoner. Huvudets meny ovan står kvar på SS 12 px (CP 2026-09-29, "Stor text").
  // Före 0.218.0 mätte raden ovan arket vid 390 px under huvudets namn, med huvudets krav; nu mäts varje yta mot sitt eget beslut, lika exakt.
  { id: "menyarket", namn: "Menyarket (bottenradens Meny)", scen: "full", bredd: [390], oppna: (p) => p.getByRole("button", { name: "Meny" }).last().click(), rader: '[role="dialog"] a[href], [role="dialog"] button[class*="rounded-base"][class*="min-h-11"]', valt: null, font: 16, padX: 12, padY: 10, minRader: 3, dialog: true },
  { id: "skapa-dropdown", namn: "Skapa-menyn (plus)", scen: "skapa", bredd: [1280], oppna: (p) => p.getByRole("button", { name: "Skapa", exact: true }).last().click(), rader: '[role="dialog"] button[class*="min-h-11"]', valt: null, font: 14, vikt: 500, padX: 16, padY: 10, minRader: 1, dialog: true },
  { id: "hub-dropdown", namn: "Hub-rullgardinen", scen: "full", bredd: [1280], oppna: (p) => p.getByRole("button", { name: "Visa sidorna under Verktyg" }).click(), rader: '[role="dialog"] a[href]', valt: null, font: 12, padX: 12, padY: 10, minRader: 2, dialog: true },
  { id: "skapa-i", namn: "Skapa i, dialogen", scen: "skapa", aktiv: "g1", oppna: async (p) => { await p.getByRole("button", { name: "Skapa", exact: true }).last().click(); await p.getByRole("button", { name: "Ny händelse" }).click(); await p.getByRole("button", { name: /^Skapas i:/ }).click(); }, rader: '[role="dialog"][aria-label="Skapa i"] section button, [role="dialog"] section button', valt: null, font: 14, padX: 12, padY: 12, minRader: 2, dialog: true },
];
let ytorMatta = 0;
for (const y of MENYYTOR) {
  for (const bredd of y.bredd ?? [1280, 390]) {
    const vp = { width: bredd, height: bredd < 800 ? 844 : 800 };
    const etikett = `${y.namn} (${bredd} px)`;
    const { page, context } = await oppna(y.scen ?? "menyer", vp, standardtema, 1, y.aktiv ?? null);
    try {
      await page.evaluate(() => document.fonts.ready);
      await y.oppna(page);
      await page.waitForSelector(y.rader.split(",")[0].trim(), { timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(250);
      const m = await page.evaluate(({ raderSel, valtSel }) => {
        /** @param {string} c */
        const opak = (c) => !/rgba?\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(c) && c !== "transparent";
        /** @param {Element} el */
        const rad = (el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const kant = Math.max(...["Top", "Right", "Bottom", "Left"].map((k) => parseFloat(/** @type {any} */ (cs)[`border${k}Width`]) || 0));
          const kontur = cs.outlineStyle !== "none" ? parseFloat(cs.outlineWidth) || 0 : 0;
          /** @type {Element | null} */
          let b = el.parentElement;
          while (b && !opak(getComputedStyle(b).backgroundColor)) b = b.parentElement;
          return { font: parseFloat(cs.fontSize), vikt: parseInt(cs.fontWeight, 10), familj: cs.fontFamily, lh: cs.lineHeight, h: r.height, w: r.width, padX: parseFloat(cs.paddingLeft), padY: parseFloat(cs.paddingTop), kant, kontur, farg: cs.color, bg: cs.backgroundColor, behallare: b ? getComputedStyle(b).backgroundColor : "", bockar: el.querySelectorAll("svg").length, fokus: el === document.activeElement || el.matches(":focus-visible"), text: (el.textContent || "").trim().slice(0, 24) };
        };
        const rader = [...document.querySelectorAll(raderSel)].filter((e) => e.getBoundingClientRect().height > 0).map(rad);
        const valt = valtSel ? [...document.querySelectorAll(raderSel)].filter((e) => e.matches(valtSel) && e.getBoundingClientRect().height > 0).map(rad) : [];
        const inkEl = document.createElement("div");
        inkEl.style.color = "var(--color-ink)";
        document.body.appendChild(inkEl);
        const ink = getComputedStyle(inkEl).color;
        inkEl.remove();
        return { ink, rader, valt, aktivt: document.activeElement ? (document.activeElement.textContent || "").trim().slice(0, 20) : "" };
      }, { raderSel: y.rader, valtSel: y.valt ?? null });
      ytorMatta += 1;
      krav(m.rader.length >= y.minRader, `${etikett}: ${m.rader.length} rader lästa, väntat minst ${y.minRader}. Ytan öppnades inte eller raderna har ett annat namn (mätningen får inte bli grön av att inget hittades).`);
      const r0 = m.rader[0];
      if (r0) {
        const fonts = [...new Set(m.rader.map((r) => r.font))];
        const hojder = [...new Set(m.rader.map((r) => Math.round(r.h)))];
        matt.push(`valmeny ${etikett}: ${m.rader.length} rader, text ${fonts.join("/")} px vikt ${r0.vikt} ${r0.familj.split(",")[0].replace(/"/g, "")}, luft ${r0.padX}/${r0.padY} px, höjd ${hojder.join("/")} px, vald ${m.valt.length ? `kant ${m.valt[0].kant} kontur ${m.valt[0].kontur} bockar ${m.valt[0].bockar} yta ${m.valt[0].bg === m.valt[0].behallare ? "lika som behållaren" : "skild"}` : "ingen"}`);
        krav(m.rader.every((r) => r.font === y.font), `${etikett}: textstorlek ${fonts.join("/")} px, väntat ${y.font} px (SS: ${y.font === 12 ? "text-xs" : y.font === 14 ? "text-sm" : "text-base"}). CP 2026-09-29: "Stor text".`);
        krav(m.rader.every((r) => r.familj.includes(FAMILJ)), `${etikett}: typsnittet är ${r0.familj}, väntat ${FAMILJ} (tokenets --font-sans).`);
        krav(m.rader.filter((r) => r.vikt !== (y.vikt ?? 400)).length <= (y.viktUndantag ?? 0), `${etikett}: vikten är ${[...new Set(m.rader.map((r) => r.vikt))].join("/")}, väntat ${y.vikt ?? 400}.`);
        if (y.padX !== null && y.padX !== undefined) krav(m.rader.every((r) => r.padX === y.padX && r.padY === y.padY), `${etikett}: luften är ${r0.padX}/${r0.padY} px, väntat ${y.padX}/${y.padY} (SS px-${y.padX / 4} py-${y.padY / 4}).`);
        // Höjden: SS egen på dator (radhöjd = radens text 16 eller 20 px + 2 x luften), 44 px träffyta under md (koordinatorn: "CP vill exakt SS").
        if (bredd < 800) krav(m.rader.every((r) => r.h >= 43.5), `${etikett}: en rad är ${Math.min(...m.rader.map((r) => r.h)).toFixed(1)} px hög, väntat minst 44 (tumkravet under md).`);
        else if (y.hojd !== undefined) krav(m.rader.every((r) => Math.abs(r.h - /** @type {number} */ (y.hojd)) <= 0.5), `${etikett}: raderna är ${[...new Set(m.rader.map((r) => r.h))].join("/")} px höga, väntat ${y.hojd} (SS: ${y.hojd - 2 * /** @type {number} */ (y.padY)} px text + 2 x ${y.padY} px).`);
        if (y.valt !== null && y.valt !== undefined) {
          krav(m.valt.length >= 1, `${etikett}: ingen vald rad hittades (${y.valt}). Golv: minst en.`);
          const v = m.valt[0];
          if (v) {
            krav(v.kant === 0, `${etikett}: den valda raden har en kant på ${v.kant} px, väntat ingen (SS: tonad yta och bock, ingen ram).`);
            krav(v.kontur === 0, `${etikett}: den valda raden har en konturram på ${v.kontur} px efter att ytan öppnats med tangentbordet, väntat ingen. Det är den tjocka accentramen i CP:s bild (Radix flyttar fokus till första raden).`);
            krav(v.farg === m.ink, `${etikett}: den valda radens text är ${v.farg}, väntat inkfärgen ${m.ink} (SS ThemedDropdown: text-primary, inte accentfärgad text).`);
            krav(v.bg !== v.behallare, `${etikett}: den valda raden har samma yta (${v.bg}) som behållaren, så valet syns inte.`);
            if (y.bock) krav(v.bockar >= 1, `${etikett}: den valda raden har ingen bock.`);
          }
        }
      }
      if (bildmapp && (y.id === "filter-slag" || y.id === "filter-samlad")) await page.screenshot({ path: path.join(bildmapp, `meny-${y.id}-${bredd}.png`) });
    } catch (e) {
      krav(false, `${etikett}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}
krav(ytorMatta >= 28, `valmenyerna: bara ${ytorMatta} ytor mätta, väntat minst 28 (13 ytor i två bredder, 4 i en, alltså 30). Golv.`);

// ══ 19. HUB, TILLBAKA-RAD OCH MENYHÖJD (0.31.2, CP 2026-09-29 20:57) ══════════
// CP, med två bilder från telefonen (bolag-ops, mörkt, 390 px): "Hubbens kort måste få lite distans från headern. Ekonomi fäller
// inte ut submenyer. Navigeringen tillbaka ser inget bra ut. Gör samma som SessionStudio och aktivitet. Se till att
// aktivitetspanelen blir lika hög som menyn så den inte hoppar. Kanske att meny skall vara en standardhöjd."
// 19a: avståndet under toppraden och sidomarginalen är Idags (OpsView), ingen horisontell överflödning.
// 19b: ett kort med barn fälls ut på plats (aria-expanded, tangentbord). Sedan 0.83.0 är chevronen knappen och kortet självt
//      länken till modulens egen sida (CP 2026-10-08: "Varje app/modul borde kunna expanderas med chevron"); raden "Visa Ekonomi"
//      är borta.
// 19c: tillbaka-raden är SS textlänk (chevron 20 px, gap 8, text 14 px), inget band, rubriken under, första kortet fritt.
// 19d: menyns rullgardin (1280) och ark (390) har SAMMA höjd i roten och i Aktivitet.
for (const bredd of [390, 768, 1280]) {
  const mat = async (/** @type {string} */ scen, /** @type {string} */ forst) => {
    const { page, context } = await oppna(scen, { width: bredd, height: 900 });
    const m = await page.evaluate((sel) => {
      const h = document.querySelector("header");
      const el = document.querySelector(sel);
      if (!h || !el) return null;
      const d = document.documentElement;
      return { gap: el.getBoundingClientRect().top - h.getBoundingClientRect().bottom, left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right, sw: d.scrollWidth, cw: d.clientWidth };
    }, forst);
    await context.close();
    return m;
  };
  const idag = await mat("idag", "[data-idag-forst]");
  const hub = await mat("hub", "main ul[aria-label]");
  krav(idag !== null && hub !== null, `hub ${bredd} px: Idag-referensen eller Hub-rutnätet hittades inte.`);
  if (idag && hub) {
    matt.push(`hub ${bredd} px: avstånd under toppraden ${hub.gap.toFixed(1)} px (Idag ${idag.gap.toFixed(1)}), vänster ${hub.left.toFixed(1)} (Idag ${idag.left.toFixed(1)}), höger ${hub.right.toFixed(1)} av ${hub.cw}, scrollWidth ${hub.sw}`);
    krav(idag.gap >= 20, `hub ${bredd} px: Idag-referensen har bara ${idag.gap.toFixed(1)} px under toppraden, golv 20.`);
    krav(Math.abs(hub.gap - idag.gap) <= 1, `hub ${bredd} px: Hubbens första kort börjar ${hub.gap.toFixed(1)} px under toppraden, Idags första innehåll ${idag.gap.toFixed(1)}. CP: "Hubbens kort måste få lite distans från headern".`);
    krav(Math.abs(hub.left - idag.left) <= 1 && hub.left >= 16 - 0.5 - (bredd >= 1024 ? 16 : 0), `hub ${bredd} px: rutnätets vänsterkant ${hub.left.toFixed(1)} px, Idags ${idag.left.toFixed(1)}. Väntat samma sidomarginal (Hub äger sin ram).`);
    krav(hub.right <= hub.cw - 16 + 0.5 && Math.abs(hub.right - idag.right) <= 1, `hub ${bredd} px: rutnätets högerkant ${hub.right.toFixed(1)} av ${hub.cw} px, Idags ${idag.right.toFixed(1)}. Väntat samma marginal åt höger: korten går inte ut i kanten.`);
    krav(hub.sw <= hub.cw, `hub ${bredd} px: horisontell överflödning (scrollWidth ${hub.sw} mot ${hub.cw}).`);
  }
}
// 19b
for (const bredd of [390, 1280]) {
  const { page, context } = await oppna("hub", { width: bredd, height: 900 });
  const knappar = page.locator("main ul[aria-label] button[aria-expanded]");
  krav((await knappar.count()) === 1, `hub ${bredd} px: ${await knappar.count()} utfällbara kort, väntat 1 (Ekonomi, den enda modulen med barn).`);
  if ((await knappar.count()) === 1) {
    const knapp = knappar.first();
    const synliga = () => page.evaluate(() => [...document.querySelectorAll("main ul[aria-label] a")].filter((a) => a.getBoundingClientRect().height > 0).map((a) => (a.textContent || "").trim().replace(/\s+/g, " ")));
    const fore = await synliga();
    krav((await knapp.getAttribute("aria-expanded")) === "false" && !fore.some((t) => t.startsWith("Inkomster")), `hub ${bredd} px: Ekonomi ska börja hopfälld (aria-expanded false, inga barn synliga), var ${await knapp.getAttribute("aria-expanded")} med ${fore.join(" | ")}.`);
    await knapp.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    const efter = await synliga();
    const rot = await page.evaluate(() => {
      const b = document.querySelector("main ul[aria-label] button[aria-expanded] > span");
      return b ? `${getComputedStyle(b).rotate} ${getComputedStyle(b).transform}`.trim() : "saknas";
    });
    matt.push(`hub ${bredd} px: Ekonomi utfälld med Enter: ${efter.filter((t) => !fore.includes(t)).join(" | ")}; chevron ${rot}`);
    krav((await knapp.getAttribute("aria-expanded")) === "true", `hub ${bredd} px: aria-expanded är inte true efter Enter på Ekonomi.`);
    krav(efter.some((t) => t.startsWith("Inkomster")) && efter.some((t) => t.startsWith("Bokslut")) && !efter.some((t) => t.startsWith("Visa Ekonomi")), `hub ${bredd} px: efter utfällning saknas Inkomster eller Bokslut, eller så står raden "Visa Ekonomi" kvar (${efter.join(" | ")}).`);
    krav((await knapp.evaluate((b) => Boolean(b.closest("a")))) === false, `hub ${bredd} px: chevronen ligger inuti kortets länk.`);
    krav(/180deg|matrix\(-1/.test(rot), `hub ${bredd} px: chevronen vrids inte när kortet är utfällt (transform ${rot}).`);
    krav(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `hub ${bredd} px: utfällt kort flödar i sidled.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `hub-utfalld-${bredd}.png`), fullPage: true });
    await page.locator("main ul[aria-label] a[data-kortlank]").first().click();
    krav(JSON.stringify(await page.evaluate(() => window.__gick)) === '["/ekonomi"]', `hub ${bredd} px: kortet Ekonomi navigerade inte till /ekonomi.`);
    await knapp.focus();
    await page.keyboard.press("Space");
    krav((await knapp.getAttribute("aria-expanded")) === "false" && !(await synliga()).some((t) => t.startsWith("Inkomster")), `hub ${bredd} px: Space på Ekonomi fäller inte ihop kortet.`);
  }
  await context.close();
}
// 19c
// ⛔ hubmodul 390 mäts inte här sedan 0.322.1 (lifehub.app#1337): länken upp till Verktyg är dold på telefonen, se 9b. hubbarn 390 leder till
// en mellansida (`steg`) och står kvar, så den mäter raden på telefonen.
for (const [scen, bredd] of /** @type {const} */ ([["hubmodul", 1280], ["hubbarn", 390]])) {
  const { page, context } = await oppna(scen, { width: bredd, height: 900 });
  const m = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Var du är"]');
    if (!nav) return null;
    const lank = nav.querySelector("a");
    const svg = lank && lank.querySelector("svg");
    const ord = lank && lank.querySelector("span");
    const kant = (/** @type {Element} */ e) => Math.max(...["Top", "Right", "Bottom", "Left"].map((k) => parseFloat(/** @type {any} */ (getComputedStyle(e))[`border${k}Width`]) || 0));
    /** @type {string[]} */
    const fasta = [];
    for (let e = /** @type {Element | null} */ (nav); e && e !== document.body; e = e.parentElement) if (["sticky", "fixed"].includes(getComputedStyle(e).position)) fasta.push(e.tagName);
    const h1 = document.querySelector("main h1");
    const rutnat = document.querySelector("main ul[aria-label]");
    const lr = lank ? lank.getBoundingClientRect() : null;
    return {
      kant: kant(nav), kantForalder: nav.parentElement ? kant(nav.parentElement) : 0,
      bg: getComputedStyle(nav).backgroundColor, bgForalder: nav.parentElement ? getComputedStyle(nav.parentElement).backgroundColor : "",
      fasta, text: lank ? (lank.textContent || "").trim() : "", font: ord ? parseFloat(getComputedStyle(ord).fontSize) : 0,
      svgW: svg ? svg.getBoundingClientRect().width : 0, gap: svg && ord ? ord.getBoundingClientRect().left - svg.getBoundingClientRect().right : -1,
      lankBottom: lr ? lr.bottom : 0, lankH: lr ? lr.height : 0, lankLeft: lr ? lr.left : 0,
      h1Top: h1 ? h1.getBoundingClientRect().top : null, h1Bottom: h1 ? h1.getBoundingClientRect().bottom : null, h1Font: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
      rutTop: rutnat ? rutnat.getBoundingClientRect().top : null, rutLeft: rutnat ? rutnat.getBoundingClientRect().left : null,
    };
  });
  krav(m !== null, `tillbaka-raden ${scen} ${bredd} px: raden hittades inte.`);
  if (m) {
    matt.push(`tillbaka-raden ${scen} ${bredd} px: "${m.text}", ram ${m.kant}/${m.kantForalder} px, bakgrund ${m.bg}, fast ${JSON.stringify(m.fasta)}, chevron ${m.svgW} px, glapp ${m.gap.toFixed(1)}, text ${m.font} px, rubrik ${m.h1Top === null ? "ingen" : `${m.h1Font} px, ${(m.h1Top - m.lankBottom).toFixed(1)} px under länken`}`);
    krav(m.kant === 0 && m.kantForalder === 0, `tillbaka-raden ${scen} ${bredd} px: raden har en ram (${m.kant}/${m.kantForalder} px). CP: inget band med linje under, en textlänk som SessionStudio.`);
    krav(/rgba?\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)|transparent/.test(m.bg) && /rgba?\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)|transparent/.test(m.bgForalder), `tillbaka-raden ${scen} ${bredd} px: raden har en bakgrundsyta (${m.bg} / ${m.bgForalder}), väntat ingen (inget band).`);
    krav(m.fasta.length === 0, `tillbaka-raden ${scen} ${bredd} px: raden eller en förälder är sticky/fixed (${m.fasta.join(", ")}). Ett fast band täckte första kortet i CP:s bild.`);
    krav(m.text === "Tillbaka" && m.svgW === 20 && Math.abs(m.gap - 8) <= 0.5 && m.font === 14, `tillbaka-raden ${scen} ${bredd} px: "${m.text}", chevron ${m.svgW} px, glapp ${m.gap.toFixed(1)}, text ${m.font} px. Väntat SS: "Tillbaka", ChevronLeft w-5 (20), gap-2 (8), text-sm (14) (GroupEditRouteView.jsx:41-47).`);
    krav(m.lankH >= 44, `tillbaka-raden ${scen} ${bredd} px: länken är ${m.lankH} px hög, väntat minst 44 (tumme).`);
    if (scen === "hubmodul") {
      krav(m.h1Top !== null && m.h1Top >= m.lankBottom - 1 && m.h1Top - m.lankBottom <= 12, `tillbaka-raden ${scen} ${bredd} px: rubriken ska stå direkt under länken (${m.h1Top === null ? "saknas" : (m.h1Top - m.lankBottom).toFixed(1)} px under).`);
      krav(m.rutTop !== null && m.h1Bottom !== null && m.rutTop - m.h1Bottom >= 12, `tillbaka-raden ${scen} ${bredd} px: första kortet börjar ${m.rutTop === null || m.h1Bottom === null ? "?" : (m.rutTop - m.h1Bottom).toFixed(1)} px under rubriken, väntat minst 12 (CP: "första kortets överkant" låg under raden).`);
      krav(m.rutLeft !== null && Math.abs(m.rutLeft - m.lankLeft) <= 1, `tillbaka-raden ${scen} ${bredd} px: länkens vänsterkant ${m.lankLeft.toFixed(1)} är inte kortens ${m.rutLeft}.`);
    }
  }
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `tillbaka-${scen}-${bredd}.png`), clip: { x: 0, y: 0, width: bredd, height: 420 } });
  await context.close();
}
// 19d
await menyhojd();
async function menyhojd() {
  for (const [bredd, hojd] of /** @type {const} */ ([[1280, 800], [390, 844]])) {
    const { page, context } = await oppna("meny", { width: bredd, height: hojd });
    await (bredd < 800 ? page.getByRole("button", { name: "Meny" }).last() : page.getByRole("button", { name: /Meny, fler/ })).click();
    await page.waitForSelector('[role="dialog"]');
    const h = () => page.evaluate(() => { const r = document.querySelector('[role="dialog"]').getBoundingClientRect(); return { h: r.height, y: r.top, bottom: r.bottom }; });
    const rot = await h();
    // ⛔ cllp/lifehub.app#1856: rotens höjd följer raderna. Luften under sista raden är panelens egen, och bara när raderna inte ryms är panelen full.
    const luft = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const sist = [...d.querySelectorAll("[data-meny-avdelning]")].at(-1);
      return { under: d.getBoundingClientRect().bottom - sist.getBoundingClientRect().bottom, rullar: [...d.querySelectorAll("*")].some((e) => e.scrollHeight > e.clientHeight + 1 && getComputedStyle(e).overflowY === "auto") };
    });
    krav(luft.rullar || luft.under <= 24, `menyn ${bredd} px: ${luft.under.toFixed(1)} px tomt under sista raden, väntat högst 24. Panelens höjd ska följa raderna.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `meny-rot-hojd-${bredd}.png`) });
    await page.getByRole("button", { name: /Aktivitet/ }).click();
    await page.waitForTimeout(200);
    const akt = await h();
    krav(rot.h > 200, `menyn ${bredd} px: rutan är bara ${rot.h.toFixed(1)} px hög, väntat minst 200 med fixturens rader.`);
    matt.push(`menyn ${bredd} px: ${luft.rullar ? "raderna rullar" : `${luft.under.toFixed(1)} px under sista raden`}, höjd ${rot.h.toFixed(1)} i roten och ${akt.h.toFixed(1)} i Aktivitet, överkant ${rot.y.toFixed(1)}/${akt.y.toFixed(1)}`);
    krav(Math.abs(rot.h - akt.h) <= 1, `menyn ${bredd} px: höjden är ${rot.h.toFixed(1)} i roten och ${akt.h.toFixed(1)} i Aktivitet. CP: "Se till att aktivitetspanelen blir lika hög som menyn så den inte hoppar."`);
    krav(akt.bottom <= hojd + 0.5 && akt.y >= 0, `menyn ${bredd} px: rutan ligger utanför fönstret (${akt.y.toFixed(1)}..${akt.bottom.toFixed(1)} av ${hojd}).`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `meny-aktivitet-hojd-${bredd}.png`) });
    await context.close();
  }
}

// ══ 20. TEXTSTORLEK: EN SKALA, HÄMTAD FRÅN ROLLERNA (0.31.2, uppgift 5) ═══════
// CP 2026-09-29 21:00, med en bild av Idag (390 px, ett utfällt kort): "Fortfarande jävla diffar i textstorlek på olika håll. Kan det
// bli enhetligt och läsa från samma klasser." På bilden hade Idag/Kommande-pillret, hjälptexten, kortets chips, kortets meta,
// kortets titel, faktatabellens etiketter och värden, och bottenraden alla olika storlekar: komponenterna skrev `text-sm`,
// `text-xs`, `text-base` och `text-lg` rakt av, och det som saknade storlek ärvde 16 px från body.
// Mått (samma element på båda bredderna jämförs inom `main`, eftersom skalets krom byter form vid brytpunkten): varje synligt textelement på fixtursidorna vid 390 och 1280 (a) bär en roll (klassen självt eller en förälder), (b) har en
// storlek ur rollmängden, (c) har SS-värdet för sin roll PER BRYTPUNKT (`sm:text-<roll>`: basrollen under 640 px, den andra från), (d) har samma storlek på mobil och dator utom där SS själv har en `sm:`-variant, och (e) ingen komponent
// skriver `text-xs/sm/base/md/lg/xl` längre. Golv: minst 60 textelement.
/** SS-värdena (px) per roll, avlästa ur SessionStudio: se `tokens/sessionstudio-profil.json` typografi.roller. */
const ROLLER = { mikro: 8, liten: 10, hjalp: 11, meta: 12, sektion: 12, etikett: 14, brod: 16, rubrik: 16, titel: 18, sida: 20 };
const ROLLMANGD = new Set(Object.values(ROLLER));
const TYPSIDOR = /** @type {const} */ ([
  ["idagkort", async (/** @type {any} */ p) => { await p.locator("main ul button[aria-expanded]").first().click(); }],
  ["hub", async (/** @type {any} */ p) => { await p.locator("main ul[aria-label] button[aria-expanded]").first().click(); }],
  ["hubmodul", async () => {}],
  ["installning", async () => {}],
  ["full", async (/** @type {any} */ p) => { const v = p.viewportSize(); await (v && v.width < 800 ? p.getByRole("button", { name: "Meny" }).last() : p.getByRole("button", { name: /Meny, fler/ })).click(); }],
]);
/** @type {Map<string, number>} */
const storlekPerText = new Map();
let textMatta = 0;
/** @type {string[]} */
const avvikelser = [];
const listor = argv.includes("--storlekar");
for (const bredd of [390, 1280]) {
  for (const [scen, oppnaSida] of TYPSIDOR) {
    const { page, context } = await oppna(scen, { width: bredd, height: bredd < 800 ? 844 : 900 });
    try { await oppnaSida(page); await page.waitForTimeout(250); } catch { /* sidan saknar det som ska öppnas: mätningen nedan räknar det */ }
    const m = await page.evaluate((roller) => {
      /** @type {{ text: string, px: number, vikt: number, lh: string, roll: string | null, klass: string, gammal: string[], tag: string, iMain: boolean, smRoll: string | null }[]} */
      const ut = [];
      const namn = Object.keys(roller).join("|");
      const rollRe = new RegExp(`(?:^|\\s)text-(${namn})(?:\\s|$)`);
      const smRe = new RegExp(`(?:^|\\s)sm:text-(${namn})(?:\\s|$)`);
      const gammalRe = /(?:^|\s)(?:[a-z]+:)*text-(?:xs|sm|base|md|lg|xl|2xl|3xl)(?:\s|$)/;
      for (const el of document.querySelectorAll("body *")) {
        if (["SCRIPT", "STYLE", "SVG", "PATH"].includes(el.tagName.toUpperCase())) continue;
        // Märket (loggan) är text ritad som bild och mäts i avsnitt 10, inte här.
        if (el.closest("[data-marke]")) continue;
        const egen = [...el.childNodes].filter((n) => n.nodeType === 3 && (n.textContent || "").trim()).map((n) => (n.textContent || "").trim()).join(" ");
        if (!egen) continue;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        if (r.width <= 1 || r.height <= 1 || cs.visibility === "hidden" || cs.display === "none") continue;
        let roll = null;
        let smRoll = null;
        for (let e = /** @type {Element | null} */ (el); e && e !== document.body; e = e.parentElement) {
          const k = typeof e.className === "string" ? e.className : "";
          const mm = rollRe.exec(k);
          const sv = smRe.exec(k);
          if (mm || sv) { roll = mm ? mm[1] : sv ? sv[1] : null; smRoll = sv ? sv[1] : null; break; }
        }
        const klass = typeof el.className === "string" ? el.className : "";
        ut.push({ text: egen.slice(0, 30), px: parseFloat(cs.fontSize), vikt: parseInt(cs.fontWeight, 10), lh: cs.lineHeight, roll, klass, gammal: gammalRe.test(klass) ? klass.split(/\s+/).filter((c) => /text-(xs|sm|base|md|lg|xl|2xl|3xl)$/.test(c)) : [], tag: el.tagName.toLowerCase(), iMain: !!el.closest("main"), smRoll });
      }
      return ut;
    }, ROLLER);
    textMatta += m.length;
    /** @type {Map<string, number>} */
    const antalPerText = new Map();
    const dist = [...new Set(m.map((e) => e.px))].sort((a, b) => a - b);
    matt.push(`textstorlek ${scen} ${bredd} px: ${m.length} textelement, storlekar ${dist.join("/")} px${listor ? ` [${dist.map((d) => `${d}: ${[...new Set(m.filter((e) => e.px === d).map((e) => e.text))].slice(0, 6).join(" | ")}`).join(" ;; ")}]` : ""}`);
    for (const e of m) {
      const id = `${scen} ${bredd} px "${e.text}"`;
      if (!ROLLMANGD.has(e.px)) avvikelser.push(`${id}: ${e.px} px är ingen roll (rollmängd ${[...ROLLMANGD].join("/")}).`);
      if (e.gammal.length) avvikelser.push(`${id}: bär ${e.gammal.join(" ")} i stället för en roll.`);
      if (e.roll === null) avvikelser.push(`${id}: ingen roll (varken elementet eller en förälder bär text-<roll>), storleken ${e.px} px är ärvd.`);
      else {
        // ⛔ SS-värdet PER BRYTPUNKT: en roll med `sm:text-<roll>` är basrollen under 640 px och den andra från 640 px (SS `text-xs sm:text-sm`).
        const vantatPx = bredd >= 640 && e.smRoll ? ROLLER[/** @type {keyof typeof ROLLER} */ (e.smRoll)] : ROLLER[/** @type {keyof typeof ROLLER} */ (e.roll)];
        if (e.px !== vantatPx) avvikelser.push(`${id}: rollen ${e.smRoll && bredd >= 640 ? e.smRoll : e.roll} ger ${e.px} px, SS-värdet vid ${bredd} px är ${vantatPx}.`);
      }
      if (!e.iMain) continue;
      const nte = (antalPerText.get(`${e.text}|${e.tag}`) ?? 0) + 1;
      antalPerText.set(`${e.text}|${e.tag}`, nte);
      const nyckel = `${scen}|${e.text}|${e.tag}|${nte}`;
      const forra = storlekPerText.get(nyckel);
      if (e.smRoll) continue;
      if (bredd === 390) storlekPerText.set(nyckel, e.px);
      else if (forra !== undefined && forra !== e.px) avvikelser.push(`${id}: ${forra} px på mobil och ${e.px} px på dator (samma element, samma roll ska ge samma storlek).`);
    }
    // Idag-kortet: rollerna per innehåll (uppgift 5, bild från CP).
    if (scen === "idagkort") {
      /** @param {string} t */
      const px = (t) => m.filter((e) => e.iMain && e.text.startsWith(t)).map((e) => e.px);
      /** @type {[string, number][]} */
      // 0.33.1: händelsekortet följer inkorgens skala (titel 14, meta 12, pill 10) i alla bredder, CP 2026-09-30 #187. Historik, SS per brytpunkt: titel `text-lg sm:text-xl` (18/20, `TodayView.jsx:89`), metaraden `text-xs sm:text-sm` (12/14, `:83/86`), övrigt `text-sm` (`:258/438/544`).
      const bp = bredd >= 640;
      // ⛔ 0.327.0 (lifehub.app#1346, CP:s skiss för raden och detaljpanelen): faktans ETIKETT är grå 12 (text-meta) och värdet 14, som i panelens
      // faktarutnät, och "Försenat" står inte längre som ett 10 px-märke: hur sent det är står i rött i meta-raden ("För 19 dagar", 12), och ordet
      // finns bara för skärmläsaren. Att inget synligt "Försenat"-märke finns mäts i avsnitt 25.
      const vantat = [["Kundfaktura 119223", 14], ["Bara påminnelser", 14], ["Idag", 14], ["Kommande", 14], ["Belopp inkl moms", 12], ["158 400 kr", 14], ["För 19 dagar", 12], ["Faktura", 12], ["Du", 10]];
      for (const [t, v] of vantat) {
        const funna = px(t);
        // "Du" är här en ROLLTEXT i omslaget (12, text-meta) eller ett rollmärke (10). Rollmärkets 10/500 mäts i avsnitt 25 (0.33.1).
        if (t === "Du") { krav(funna.length > 0 && funna.every((f) => f === 10 || f === 12), `Idag-kortet ${bredd} px: "Du" är ${funna.join("/") || "inte hittad"} px, väntat 12 (rolltext, text-meta) eller 10 (rollmärket).`); continue; }
        krav(funna.length > 0 && funna.every((f) => f === v), `Idag-kortet ${bredd} px: "${t}" är ${funna.length ? funna.join("/") : "inte hittad"} px, väntat ${v} (SS).`);
      }
    }
    if (bildmapp && scen === "idagkort") await page.screenshot({ path: path.join(bildmapp, `idagkort-${bredd}.png`), fullPage: true });
    await context.close();
  }
}
krav(textMatta >= 60, `textstorlek: bara ${textMatta} textelement mätta, väntat minst 60. Golv (en vakt som mäter inget är grön av att inte ha tittat).`);
krav(avvikelser.length === 0, `textstorlek: ${avvikelser.length} avvikelser från rollskalan. Första tio:\n    ${avvikelser.slice(0, listor ? 500 : 10).join("\n    ")}`);
matt.push(`textstorlek: ${textMatta} textelement mätta, ${avvikelser.length} avvikelser`);

// ══ 21. HEMSKÄRMSAPP (iOS STANDALONE): SÄKRA ZONER, INGET KLIPPS, DOKUMENTET SCROLLAR (0.31.2, uppgift 6) ═════
// CP 2026-09-29 22:33, bolag-ops på hemskärmen (viewport-fit=cover, status-bar black-translucent): "Ser ut att scrollningen blir fel. Den scrollar
// liksom upp." På bilden: en mörk remsa ovanför headern (statusfältets höjd, headern nedanför den) och nederst korten klippta ovanför bottenraden.
// Emulering: `--safe-top: 47px` och `--safe-bottom: 34px` som inline style på :root (samma tokens som `env(safe-area-inset-*)` fyller), 390x844.
// Mått: (a) headerns yta börjar vid y = 0 och täcker statusfältet, före och efter rullning, (b) sista kortets underkant ligger ovanför bottenradens
// överkant och inget element med bakgrund som inte är kortet eller raden ligger över innehållet i bandet ovanför raden, (c) dokumentet rullar, ingen inre behållare.
{
  const { page, context } = await oppna("lang", { width: 390, height: 844 });
  await page.evaluate(() => { document.documentElement.style.setProperty("--safe-top", "47px"); document.documentElement.style.setProperty("--safe-bottom", "34px"); });
  await page.waitForTimeout(150);
  /** @param {number} y */
  const matHuvud = async (y) => {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(150);
    return page.evaluate(() => {
      const h = document.querySelector("header");
      const r = h ? h.getBoundingClientRect() : null;
      const bg = h ? getComputedStyle(h).backgroundColor : "";
      // Vad ligger överst i skärmens allra översta pixelrad, mitt på sidan?
      const topEl = document.elementFromPoint(195, 2);
      return { top: r ? r.top : null, bottom: r ? r.bottom : null, bg, hojd: r ? r.height : 0, ovanEl: topEl ? (topEl.closest("header") ? "header" : topEl.tagName.toLowerCase()) : "inget", sy: window.scrollY };
    });
  };
  const h0 = await matHuvud(0);
  const h1 = await matHuvud(300);
  matt.push(`hemskärm 390 px (säker zon 47/34): headern ${h0.top}..${h0.bottom} (${h0.hojd.toFixed(1)} px) i toppläget, ${h1.top}..${h1.bottom} efter rullning ${h1.sy}, översta pixelraden tillhör ${h1.ovanEl}`);
  krav(h0.top !== null && Math.abs(h0.top) <= 0.5 && h1.top !== null && Math.abs(h1.top) <= 0.5, `hemskärm: headerns ovankant är ${h0.top} (toppläge) och ${h1.top} (rullad), väntat 0. En sticky header med top = säker zon lämnar en otäckt remsa på ${h1.top} px ovanför sig där innehållet rullar förbi statusfältet.`);
  krav(h1.ovanEl === "header", `hemskärm: det som ligger överst på skärmen efter rullning är ${h1.ovanEl}, väntat headern (den ska täcka statusfältet).`);
  krav(h0.hojd >= 47 + 56 - 0.5, `hemskärm: headern är ${h0.hojd.toFixed(1)} px hög, väntat minst 103 (säker zon 47 + toppraden 56).`);
  // Rulla till botten.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(200);
  const b = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Snabbnavigering"]') || document.querySelector("nav.fixed");
    const kort = [...document.querySelectorAll("main ul > li")];
    const sista = kort[kort.length - 1];
    const nr = nav ? nav.getBoundingClientRect() : null;
    const sr = sista ? sista.getBoundingClientRect() : null;
    /** @type {string[]} */
    const tacker = [];
    if (nr && sr) {
      // Punkter i bandet från sista kortets överkant ned till bottenradens överkant: det som ligger överst där ska höra till kortet, main eller sidan.
      for (const y of [sr.top + 8, sr.top + sr.height / 2, sr.bottom - 4]) {
        if (y >= nr.top - 1) continue;
        const el = document.elementFromPoint(195, y);
        if (!el) continue;
        const inne = !!el.closest("main");
        const bgEl = (() => { for (let e = /** @type {Element | null} */ (el); e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba?\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)|transparent/.test(c)) return e; } return null; })();
        if (!inne && bgEl && bgEl !== document.documentElement) tacker.push(`${el.tagName.toLowerCase()}.${String(/** @type {any} */ (bgEl).className).split(" ").slice(0, 3).join(".")} vid y=${Math.round(y)}`);
      }
    }
    const de = document.documentElement;
    /** @type {string[]} */
    const inre = [];
    for (const e of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(e);
      if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1 && e.clientHeight > 200 && !e.closest('[role="dialog"]')) inre.push(`${e.tagName.toLowerCase()}.${String(e.className).split(" ").slice(0, 3).join(".")}`);
    }
    return { navTop: nr ? nr.top : null, kortBottom: sr ? sr.bottom : null, tacker, sy: window.scrollY, max: de.scrollHeight - window.innerHeight, inre, antalKort: kort.length };
  });
  matt.push(`hemskärm 390 px: rullad till botten (scrollY ${b.sy} av ${b.max}), sista kortets underkant ${b.kortBottom} mot bottenradens överkant ${b.navTop}, täckande ytor ${JSON.stringify(b.tacker)}, inre rullbehållare ${JSON.stringify(b.inre)}`);
  krav(b.antalKort >= 12, `hemskärm: bara ${b.antalKort} kort ritades, väntat 12 (golv: sidan måste rulla).`);
  krav(b.sy > 100, `hemskärm: dokumentet rullade inte (scrollY ${b.sy}). Rullar en inre behållare i stället? ${JSON.stringify(b.inre)}`);
  krav(b.inre.length === 0, `hemskärm: en inre behållare rullar i stället för dokumentet (${b.inre.join(", ")}).`);
  krav(b.kortBottom !== null && b.navTop !== null && b.kortBottom <= b.navTop + 0.5, `hemskärm: sista kortets underkant ${b.kortBottom} ligger under bottenradens överkant ${b.navTop}: kortet klipps.`);
  krav(b.tacker.length === 0, `hemskärm: en yta med bakgrund ligger över innehållet ovanför bottenraden (${b.tacker.join("; ")}).`);
  krav(b.kortBottom !== null && b.navTop !== null && b.navTop - b.kortBottom <= 25, `hemskärm: ${(b.navTop - b.kortBottom).toFixed(1)} px tom yta mellan sista kortet och bottenraden, väntat högst 25 (OpsView pb-6 = 24, säker yta räknas två gånger om mer).`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "hemskarm-botten-390.png") });
  await page.evaluate(() => window.scrollTo(0, 300));
  await page.waitForTimeout(150);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "hemskarm-rullad-390.png") });
  await context.close();
}

// 21b: samma emulering med listan i `OpsScrollArea` (bolag-ops Idag): ytan rullar i sig själv och DOKUMENTET ska inte rulla ovanpå (CP: "Den scrollar liksom upp").
{
  const { page, context } = await oppna("langarea", { width: 390, height: 844 });
  await page.evaluate(() => { document.documentElement.style.setProperty("--safe-top", "47px"); document.documentElement.style.setProperty("--safe-bottom", "34px"); });
  await page.waitForTimeout(400);
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  await page.waitForTimeout(200);
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForTimeout(150);
  const a = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Snabbnavigering"]') || document.querySelector("nav.fixed");
    const yta = [...document.querySelectorAll("main div")].find((d) => getComputedStyle(d).overflowY === "auto" && d.scrollHeight > d.clientHeight + 1);
    const de = document.documentElement;
    const yr = yta ? yta.getBoundingClientRect() : null;
    const nr = nav ? nav.getBoundingClientRect() : null;
    return { dokHojd: de.scrollHeight, fonster: window.innerHeight, sy: window.scrollY, ytaBottom: yr ? yr.bottom : null, ytaTop: yr ? yr.top : null, navTop: nr ? nr.top : null, ytaRullar: !!yta };
  });
  matt.push(`hemskärm 390 px, lista i OpsScrollArea: dokumentet ${a.dokHojd} px i ett fönster på ${a.fonster}, scrollY ${a.sy}, ytan ${a.ytaTop}..${a.ytaBottom}, bottenradens överkant ${a.navTop}`);
  krav(a.ytaRullar, "hemskärm (OpsScrollArea): ytan rullar inte i sig själv (ingen behållare med overflow-y auto och mer innehåll än höjd).");
  krav(a.dokHojd <= a.fonster + 1 && a.sy === 0, `hemskärm (OpsScrollArea): dokumentet är ${a.dokHojd} px i ett fönster på ${a.fonster} (scrollY ${a.sy}): sidan rullar ${a.dokHojd - a.fonster} px OVANPÅ ytans egen rullning. CP: "Den scrollar liksom upp."`);
  krav(a.ytaBottom !== null && a.navTop !== null && a.ytaBottom <= a.navTop + 0.5 && a.navTop - a.ytaBottom <= 25, `hemskärm (OpsScrollArea): ytans underkant ${a.ytaBottom} mot bottenradens överkant ${a.navTop}, väntat 0 till 25 px ovanför.`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "hemskarm-lista-390.png") });
  await context.close();
}

// ══ 22. NY GRUPP: EN PANEL MED SS FÄLT I SS ORDNING (0.32.0, #180) ═══════════════════════════════════════════════════
// CP 2026-09-29 23:30: "Skapa grupp och bjuda in till grupp finns inte ännu. Skapa grupp i web skall ha samma funktion som i SessionStudio."
// SS `ManageGroupModal.jsx:479-640` (inline, ritad i `GroupEditRouteView`): Visuell identitet, Namn, Beskrivning, Ort, Medlemmar, Mer inställningar.
// Mått vid 390 och 1280 px: en panel och ingen dialog, fälten i SS ordning och alla synliga, namnet obligatoriskt, panelens fasta Spara, ingen
// horisontell överflödning, identitetsrutorna har 44 px träffyta och märket ritas i den valda kulören, samt att båda ingångarna (plusset,
// gruppanelen på dator) öppnar samma panel. Växlarens ark på telefon är ingen ingång från 0.37.0. Golv: minst 12 kulörrutor och 21 ikonrutor (0.65.0, #265).
for (const [namn, vp] of /** @type {const} */ ([["1280 px", { width: 1280, height: 800 }], ["390 px", { width: 390, height: 844 }]])) {
  const mobil = vp.width < 800;
  const { page, context } = await oppna("nygrupp", vp);
  try {
    await page.getByRole("button", { name: "Skapa", exact: true }).last().click();
    await page.getByRole("button", { name: "Ny grupp" }).click({ timeout: 3000 });
    await page.waitForSelector("[data-gruppformular]", { timeout: 3000 });
    const m = await page.evaluate(() => {
      const panel = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-panel]"));
      const falt = (/** @type {string} */ etikett) => {
        const l = [...document.querySelectorAll("[data-gruppformular] label")].find((x) => (x.textContent || "").trim().startsWith(etikett));
        return l ? /** @type {HTMLElement | null} */ (document.getElementById(/** @type {HTMLLabelElement} */ (l).htmlFor)) : null;
      };
      const top = (/** @type {Element | null} */ e) => (e ? e.getBoundingClientRect().top + window.scrollY : NaN);
      const rader = {
        identitet: top(document.querySelector("[data-gruppidentitet] button")),
        namn: top(falt("Gruppnamn")),
        beskrivning: top(falt("Beskrivning")),
        ort: top(falt("Ort")),
        medlemmar: top(document.querySelector("[data-gruppmedlemmar]")),
        mer: top(document.querySelector("[data-mer-installningar] summary")),
      };
      const namnEl = falt("Gruppnamn");
      const namnLabel = [...document.querySelectorAll("[data-gruppformular] label")].find((x) => (x.textContent || "").trim().startsWith("Gruppnamn"));
      const sektion = document.querySelector("[data-gruppidentitet] > p, [data-gruppformular] [class*=uppercase]");
      const scs = sektion ? getComputedStyle(sektion) : null;
      const lcs = namnLabel ? getComputedStyle(namnLabel) : null;
      const kol = /** @type {HTMLElement} */ (panel.firstElementChild).getBoundingClientRect();
      const kn = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-knappar]")).getBoundingClientRect();
      const spara = [...document.querySelectorAll("[data-skapa-knappar] button")].find((b) => (b.textContent || "").trim() === "Spara");
      const h2 = panel.querySelector("h2");
      return {
        dialoger: document.querySelectorAll('[role="dialog"]').length,
        rubrik: h2 ? (h2.textContent || "").trim() : null,
        rader,
        obligatoriskt: !!namnEl && /** @type {HTMLInputElement} */ (namnEl).required,
        stjarna: !!namnLabel && (namnLabel.textContent || "").includes("*"),
        sektion: scs ? { fs: scs.fontSize, tt: scs.textTransform } : null,
        etikett: lcs ? { fs: lcs.fontSize, fw: lcs.fontWeight } : null,
        falt: [...panel.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea')].map((e) => { const c = getComputedStyle(e); return { fs: c.fontSize, fw: c.fontWeight }; }),
        kolW: kol.width,
        knappar: { top: kn.top, bottom: kn.bottom },
        spara: !!spara,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        vh: innerHeight,
        vb: innerWidth,
        appvy: (() => { const a = document.querySelector("[data-appvy]"); return a ? a.getBoundingClientRect().height : -1; })(),
        headerTop: (() => { const h = document.querySelector("header"); return h ? h.getBoundingClientRect().top : null; })(),
      };
    });
    const r = m.rader;
    matt.push(`ny grupp ${namn}: rubrik "${m.rubrik}", dialoger ${m.dialoger}, kolumn ${m.kolW.toFixed(0)} px, fältens topp ${JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v)])))}, sektionsrubrik ${JSON.stringify(m.sektion)}, etikett ${JSON.stringify(m.etikett)}`);
    krav(m.dialoger === 0, `ny grupp ${namn}: ${m.dialoger} role=dialog. Väntat 0: skapa grupp är en panel, inte en modal.`);
    krav(m.rubrik === "Ny grupp", `ny grupp ${namn}: panelens rubrik är "${m.rubrik}", väntat "Ny grupp".`);
    krav(
      r.identitet < r.namn && r.namn < r.beskrivning && r.beskrivning < r.ort && r.ort < r.medlemmar && r.medlemmar < r.mer,
      `ny grupp ${namn}: fälten ligger inte i SS ordning (Visuell identitet, Namn, Beskrivning, Ort, Medlemmar, Mer inställningar): ${JSON.stringify(r)}.`,
    );
    krav(m.obligatoriskt && m.stjarna, `ny grupp ${namn}: namnfältet är inte markerat som obligatoriskt (required ${m.obligatoriskt}, stjärna ${m.stjarna}).`);
    krav(m.etikett !== null && m.etikett.fs === "14px" && m.etikett.fw === "500", `ny grupp ${namn}: fältets etikett är ${JSON.stringify(m.etikett)}, väntat 14 px och 500 (SS text-sm font-medium, ManageGroupModal.jsx:590).`);
    krav(
      m.falt.length >= 3 && m.falt.every((f) => f.fs === (m.vb >= 768 ? "14px" : "16px") && f.fw === "400"),
      `ny grupp ${namn}: textfälten ska vara 16 px under md (SS text-base, 16 px hindrar iOS zoom) och 14 px från md med en mus (0.94.0, lifehub.app#165 beslut 2a+c), vikt 400, mätt vid ${m.vb} px ${JSON.stringify(m.falt)}.`,
    );
    // ⛔ 0.329.0 (cllp/lifehub.app#1348): CP 2026-12-15, panelmönstret punkt 7, inga versala rubriker inne i panelen. Här mättes förut att raden
    // "Visuell identitet" var 12 px versaler (SS). Nu mäts att ingen versal rubrik finns kvar i formuläret.
    krav(m.sektion === null, `ny grupp ${namn}: en versal rubrik står kvar i formuläret ${JSON.stringify(m.sektion)}, väntat ingen (panelmönstret, lifehub.app#1348).`);
    krav(m.spara, `ny grupp ${namn}: skalets fasta Spara saknas.`);
    // ⛔ 0.231.0 (#602): "längst ned" är panelens underkant, ovanför bottenraden på telefonen (`panelUnderkant`), inte fönstrets.
    const nedre = await panelUnderkant(page);
    krav(m.knappar.bottom >= nedre - 1 && m.knappar.bottom <= nedre + 0.5, `ny grupp ${namn}: knappraden vilar inte längst ned (${m.knappar.top.toFixed(0)}..${m.knappar.bottom.toFixed(0)}, väntat slut ${nedre.toFixed(0)} av ${m.vh}).`);
    krav(!m.overflow, `ny grupp ${namn}: horisontell överflödning.`);
    if (!mobil) {
      krav(Math.abs(m.kolW - 672) <= 1, `ny grupp ${namn}: kolumnen är ${m.kolW.toFixed(0)} px, väntat 672 (SS GroupEditRouteView.jsx:40 max-w-2xl).`);
      krav(m.headerTop !== null && m.headerTop <= 0.5 && m.appvy === 0, `ny grupp ${namn}: huvudet ska stå kvar (top ${m.headerTop}) och appens vy vara dold (höjd ${m.appvy}).`);
    }
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-grupp-${vp.width}.png`) });

    // Namnet är obligatoriskt: Spara utan namn stannar kvar och säger det.
    await page.getByRole("button", { name: "Spara", exact: true }).click();
    const fel = await page.getByText("Gruppen behöver ett namn.").isVisible();
    const kvar = await page.evaluate(() => document.querySelectorAll("[data-skapa-panel]").length);
    matt.push(`ny grupp ${namn}: Spara utan namn, felet synligt ${fel}, panelen kvar ${kvar}`);
    krav(fel && kvar === 1, `ny grupp ${namn}: Spara utan namn ska visa "Gruppen behöver ett namn." och stanna (fel synligt ${fel}, paneler ${kvar}).`);

    // Visuell identitet: rutorna har träffyta, och märket ritas i den valda kulören (0.65.0, #265: kulörer, inte sex prickar).
    await page.getByRole("button", { name: /Färg och ikon/ }).click();
    // ⛔ Kulörerna ligger i färgväljarens ruta sedan 0.238.0 (cllp/lifehub.app#882): fältet Färg öppnar den, och rutan ligger i en portal utanför formuläret.
    await page.getByRole("button", { name: "Färg", exact: true }).click();
    const id = await page.evaluate(() => {
      const prickar = [...document.querySelectorAll("[data-fargval-panel] [data-kulorvaljare] [data-kulor]")];
      const ikoner = [...document.querySelectorAll('[data-gruppidentitet] [data-ikonrad="vanliga"] button')];
      const minsta = (/** @type {Element[]} */ l) => (l.length ? Math.min(...l.map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height))) : 0);
      return { prickar: prickar.length, ikoner: ikoner.length, prickMin: minsta(prickar), ikonMin: minsta(ikoner) };
    });
    matt.push(`ny grupp ${namn}: identitet öppen, ${id.prickar} kulörrutor (minsta träffyta ${id.prickMin.toFixed(0)}), ${id.ikoner} ikonrutor bland de vanliga (minsta ${id.ikonMin.toFixed(0)})`);
    krav(id.prickar >= 12 && id.ikoner >= 21, `ny grupp ${namn}: ${id.prickar} kulörrutor och ${id.ikoner} ikonrutor bland de vanliga, väntat minst 12 och 21 (golv: Aa plus tjugo vanliga).`);
    krav(id.prickMin >= 43.5 && id.ikonMin >= 43.5, `ny grupp ${namn}: minsta träffyta är ${id.prickMin.toFixed(0)} (kulörer) och ${id.ikonMin.toFixed(0)} (ikoner), väntat 44.`);
    await page.getByRole("button", { name: "Petrol", exact: true }).click();
    await page.keyboard.press("Escape");
    const farg = await page.evaluate(() => document.querySelector("[data-gruppidentitet] > button [role=img]")?.getAttribute("data-grupp-kulor") ?? null);
    matt.push(`ny grupp ${namn}: märket efter Petrol har kulören ${farg}`);
    krav(farg === "195", `ny grupp ${namn}: märket har kulören ${farg} efter Petrol, väntat 195.`);

    // Medlemmar och Mer inställningar.
    await page.getByLabel(/Gruppnamn/).fill("Åkeriet Örebro");
    await page.getByLabel("E-postadress").fill("kollega@exempel.se");
    await page.getByRole("button", { name: "Lägg till" }).click();
    await page.locator("[data-mer-installningar] summary").click();
    const mer = await page.evaluate(() => {
      const lista = [...document.querySelectorAll("[data-gruppmedlemmar] li")];
      const region = document.querySelector("[data-mer-installningar] details[open] > div");
      const sprak = [...document.querySelectorAll("[data-mer-installningar] label")].some((l) => (l.textContent || "").trim() === "E-postspråk");
      const r = region ? /** @type {HTMLElement} */ (region).getBoundingClientRect() : null;
      return { rader: lista.length, synlig: !!r && r.height > 0, sprak, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    });
    matt.push(`ny grupp ${namn}: ${mer.rader} inbjuden, Mer inställningar synlig ${mer.synlig}, E-postspråk ${mer.sprak}`);
    krav(mer.rader === 1, `ny grupp ${namn}: ${mer.rader} rader i medlemslistan efter Lägg till, väntat 1.`);
    krav(mer.synlig && mer.sprak, `ny grupp ${namn}: Mer inställningar fälls inte ut med E-postspråk (synlig ${mer.synlig}, fält ${mer.sprak}).`);
    krav(!mer.overflow, `ny grupp ${namn}: horisontell överflödning med allt utfällt.`);
    if (bildmapp) {
      // Bilden ska visa panelen uppifrån (montaget mot SS): rulla sidan och panelens egen kropp till toppen först.
      await page.evaluate(() => { window.scrollTo(0, 0); for (const d of document.querySelectorAll("[data-skapa-panel] div")) if (d.scrollTop) d.scrollTop = 0; });
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(bildmapp, `ny-grupp-${vp.width}-utfalld.png`) });
    }

    if (mobil) {
      // Tangentbord: fönstret krymper till 500 px. Namnfältet och knappraden ska båda synas.
      await page.setViewportSize({ width: vp.width, height: 500 });
      await page.waitForTimeout(150);
      await page.getByLabel(/Gruppnamn/).focus();
      await page.getByLabel(/Gruppnamn/).scrollIntoViewIfNeeded();
      const t = await page.evaluate(() => {
        const b = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-knappar]")).getBoundingClientRect();
        const l = [...document.querySelectorAll("[data-gruppformular] label")].find((x) => (x.textContent || "").trim().startsWith("Gruppnamn"));
        const f = l ? /** @type {HTMLElement} */ (document.getElementById(/** @type {HTMLLabelElement} */ (l).htmlFor)).getBoundingClientRect() : null;
        return { knTop: b.top, knBottom: b.bottom, fTop: f ? f.top : NaN, fBottom: f ? f.bottom : NaN };
      });
      matt.push(`ny grupp ${namn} med tangentbord (500 px): knapprad ${t.knTop.toFixed(0)}..${t.knBottom.toFixed(0)}, namnfältet ${t.fTop.toFixed(0)}..${t.fBottom.toFixed(0)}`);
      krav(t.knBottom <= 500.5 && t.fBottom <= t.knTop + 0.5 && t.fTop >= 0, `ny grupp ${namn} med tangentbord: namnfältet ${t.fTop.toFixed(0)}..${t.fBottom.toFixed(0)} och knappraden ${t.knTop.toFixed(0)}..${t.knBottom.toFixed(0)} ryms inte i 500 px.`);
      await page.setViewportSize(vp);
    }

    // Spara med namn: onSkapad anropas, panelen är borta och appens vy tillbaka.
    await page.getByRole("button", { name: "Spara", exact: true }).click();
    await page.waitForFunction("window.__skapad === 1", null, { timeout: 3000 }).catch(() => {});
    const efter = await page.evaluate(() => ({ skapad: /** @type {any} */ (window).__skapad ?? 0, paneler: document.querySelectorAll("[data-skapa-panel]").length, vy: (() => { const a = document.querySelector("[data-appvy]"); return a ? a.getBoundingClientRect().height : -1; })(), skapaParam: new URL(location.href).searchParams.has("skapa") }));
    matt.push(`ny grupp ${namn}: efter Spara onSkapad ${efter.skapad}, paneler ${efter.paneler}, appens vy ${efter.vy}, ?skapa kvar ${efter.skapaParam}`);
    krav(efter.skapad === 1 && efter.paneler === 0 && efter.vy > 0 && !efter.skapaParam, `ny grupp ${namn}: efter Spara: onSkapad ${efter.skapad} (väntat 1), paneler ${efter.paneler}, appens vy ${efter.vy}, ?skapa kvar ${efter.skapaParam}.`);
  } catch (e) {
    krav(false, `ny grupp ${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}): panelen "Ny grupp" öppnades inte eller ett fält saknades.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-grupp-${vp.width}-avbrott.png`) }).catch(() => {});
  }
  await context.close();
}
// ══ 22b. GRUPPENS KULÖR OCH IKON (0.65.0, #265) ═══════════════════════════════════════════════════════════════════════
// CP 2026-10-06: sökbar ikonväljare med synonymer, kulör i stället för fri färg, ikonen i gruppens färg på en tonad platta.
// Mätt i Chromium, i ljust OCH mörkt läge vid 390 och 1280 px, eftersom jsdom varken kör CSS eller kan räkna en färg:
//   (a) märket ritas med en riktig färg ur temat: plattan och ikonen är olika och inte genomskinliga, och två kulörer ger två färger;
//   (b) kontrasten i det RITADE märket, avläst pixel för pixel ur en canvas: ikonen mot plattan minst 4,5:1;
//   (c) "Bandet" ger musikikoner bland förslagen, och sökningen "music" ger gitarr och hörlurar (sökorden, inte filnamnet);
//   (d) ingen horisontell överflödning med allt utfällt.
// Golv: minst 12 kulörrutor, minst 1 förslag och minst 5 sökträffar. Bilden `grupp-ikon-farg-<bredd>-<läge>.png` hör till PR:en.
for (const tema of /** @type {const} */ (["light", "dark"])) {
  for (const [namn, vp] of /** @type {const} */ ([["1280 px", { width: 1280, height: 900 }], ["390 px", { width: 390, height: 844 }]])) {
    const etikett = `kulör och ikon ${namn} ${tema === "dark" ? "mörkt" : "ljust"}`;
    const { page, context } = await oppna("nygrupp", vp, tema);
    try {
      await page.getByRole("button", { name: "Skapa", exact: true }).last().click();
      await page.getByRole("button", { name: "Ny grupp" }).click({ timeout: 3000 });
      await page.waitForSelector("[data-gruppformular]", { timeout: 3000 });
      await page.getByLabel(/Gruppnamn/).fill("Bandet");
      await page.getByRole("button", { name: /Färg och ikon/ }).click();
      const forslag = await page.evaluate(() => [...document.querySelectorAll('[data-ikonrad="forslag"] [data-ikonnamn]')].map((e) => e.getAttribute("data-ikonnamn")));
      // ⛔ Kulörerna i färgväljarens ruta (0.238.0, cllp/lifehub.app#882).
      await page.getByRole("button", { name: "Färg", exact: true }).click();
      const kulorer = await page.evaluate(() => document.querySelectorAll("[data-kulorvaljare] [data-kulor]").length);
      /** @param {string} knapp */
      const markeFarg = async (knapp) => {
        await page.getByRole("button", { name: knapp, exact: true }).click();
        return page.evaluate(() => {
          const el = /** @type {HTMLElement} */ (document.querySelector("[data-gruppidentitet] > button [role=img]"));
          const cs = getComputedStyle(el);
          const c = document.createElement("canvas");
          c.width = 1;
          c.height = 1;
          const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
          const rgb = (/** @type {string} */ farg) => {
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = "#000";
            ctx.fillStyle = farg;
            ctx.fillRect(0, 0, 1, 1);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3]];
          };
          const lin = (/** @type {number} */ v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
          const y = (/** @type {number[]} */ p) => 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]);
          const platta = rgb(cs.backgroundColor);
          const ikon = rgb(cs.color);
          const [hi, lo] = [y(ikon), y(platta)].sort((a, b) => b - a);
          return { platta, ikon, kontrast: (hi + 0.05) / (lo + 0.05), bg: cs.backgroundColor, kulor: el.getAttribute("data-grupp-kulor"), alfa: cs.backgroundColor.includes("/ 0)") || cs.backgroundColor === "rgba(0, 0, 0, 0)" };
        });
      };
      const petrol = await markeFarg("Petrol");
      const rosa = await markeFarg("Rosa");
      await page.keyboard.press("Escape");
      await page.getByRole("searchbox", { name: "Sök ikon" }).fill("music");
      const traffar = await page.evaluate(() => [...document.querySelectorAll('[data-ikonrad="traffar"] [data-ikonnamn]')].map((e) => e.getAttribute("data-ikonnamn")));
      await page.getByRole("button", { name: "Gitarr", exact: true }).first().click();
      const harIkon = await page.evaluate(() => !!document.querySelector("[data-gruppidentitet] > button [role=img] svg"));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      matt.push(`${etikett}: ${kulorer} kulörrutor, förslag ur Bandet ${JSON.stringify(forslag.slice(0, 6))}, music ger ${traffar.length} träffar, Petrol platta ${JSON.stringify(petrol.platta)} ikon ${JSON.stringify(petrol.ikon)} kontrast ${petrol.kontrast.toFixed(2)}, Rosa kontrast ${rosa.kontrast.toFixed(2)}`);
      krav(kulorer >= 12, `${etikett} (golv): ${kulorer} kulörrutor, väntat minst 12.`);
      krav(petrol.kulor === "195" && rosa.kulor === "345", `${etikett} (a): märkets kulör är ${petrol.kulor} och ${rosa.kulor}, väntat 195 och 345.`);
      krav(!petrol.alfa && petrol.platta[3] === 255 && JSON.stringify(petrol.platta) !== JSON.stringify(petrol.ikon), `${etikett} (a): plattan ${JSON.stringify(petrol.platta)} och ikonen ${JSON.stringify(petrol.ikon)} ska vara två täckande färger (bakgrund ${petrol.bg}). Saknas .ops-gruppmarke i CSS:en blir plattan genomskinlig.`);
      krav(JSON.stringify(petrol.platta) !== JSON.stringify(rosa.platta), `${etikett} (a): Petrol och Rosa ger samma platta ${JSON.stringify(petrol.platta)}. Kulören når inte färgen.`);
      krav(petrol.kontrast >= 4.5 && rosa.kontrast >= 4.5, `${etikett} (b): ikonen mot plattan ${petrol.kontrast.toFixed(2)}:1 (Petrol) och ${rosa.kontrast.toFixed(2)}:1 (Rosa), golvet är 4,5:1.`);
      krav(forslag.length >= 1 && forslag.slice(0, 6).some((n) => n === "guitar" || n === "drum"), `${etikett} (c): förslagen ur "Bandet" är ${JSON.stringify(forslag.slice(0, 6))}, väntat gitarr eller trumma bland de första sex.`);
      krav(traffar.length >= 5 && traffar.includes("guitar") && traffar.includes("headphones"), `${etikett} (c): "music" ger ${JSON.stringify(traffar.slice(0, 10))}, väntat minst 5 träffar med guitar och headphones.`);
      krav(harIkon, `${etikett}: märket ritar ingen ikon efter att gitarren valts.`);
      krav(!overflow, `${etikett} (d): horisontell överflödning.`);
      // ⛔ RULLNINGEN MÄTS ALLTID, INTE BARA NÄR BILDER TAS (granskningen av PR 266): vid 1280 px rullar panelens egen kropp, och
      // scrollIntoViewIfNeeded lämnade den där den stod, så "-ikoner" blev samma bild som översikten. Här rullas behållaren,
      // och kravet är att ikonväljaren står i fönstrets övre halva efteråt.
      await page.getByRole("searchbox", { name: "Sök ikon" }).fill("");
      await page.evaluate(() => { window.scrollTo(0, 0); for (const d of document.querySelectorAll("[data-skapa-panel] div")) if (d.scrollTop) d.scrollTop = 0; });
      await page.waitForTimeout(150);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `grupp-ikon-farg-${vp.width}-${tema === "dark" ? "morkt" : "ljust"}.png`), fullPage: false });
      const rullad = await page.evaluate(() => {
        const mal = /** @type {HTMLElement} */ (document.querySelector("[data-ikonvaljare]"));
        let el = mal.parentElement;
        while (el && !(el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
        const rulle = el ?? document.scrollingElement;
        if (!rulle) return null;
        const fore = Math.round(mal.getBoundingClientRect().top);
        const start = rulle.scrollTop;
        rulle.scrollTop += mal.getBoundingClientRect().top - rulle.getBoundingClientRect().top - 16;
        return { fore, efter: Math.round(mal.getBoundingClientRect().top), halva: innerHeight / 2, rullat: Math.round(rulle.scrollTop - start) };
      });
      await page.waitForTimeout(150);
      matt.push(`${etikett}: ikonväljarens överkant ${rullad ? `${rullad.fore} före och ${rullad.efter} efter rullningen` : "okänd"}`);
      krav(!!rullad && rullad.efter >= 0 && rullad.efter < rullad.halva, `${etikett}: ikonväljaren rullades inte fram till fönstrets övre halva (${JSON.stringify(rullad)}).`);
      // ⛔ #269 PUNKT 1: vid 390 px var marginalen 6 px, så vakten kunde bli grön av att sidan ovanför krympte. Stod märket under
      // halvan måste behållaren faktiskt ha rullat, och märket ha flyttats minst RULL_MIN px.
      const RULL_MIN = 48;
      if (rullad && rullad.fore >= rullad.halva) {
        krav(rullad.rullat >= RULL_MIN && rullad.fore - rullad.efter >= RULL_MIN, `${etikett}: ikonväljaren flyttades bara ${rullad.fore - rullad.efter} px (rullat ${rullad.rullat}), kravet är ${RULL_MIN} (#269).`);
      }
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `grupp-ikon-farg-${vp.width}-${tema === "dark" ? "morkt" : "ljust"}-ikoner.png`), fullPage: false });
    } catch (e) {
      krav(false, `${etikett}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}
// Gruppanelens "Skapa grupp" på dator öppnar SAMMA panel. (Växlarens ark på telefon hade samma knapp till 0.36.0, se nedan.)
{
  const { page, context } = await oppna("nygrupp", { width: 1280, height: 800 });
  try {
    await page.locator('nav[aria-label="Mina grupper"]').getByRole("button", { name: "Skapa grupp" }).click({ timeout: 3000 });
    await page.waitForSelector("[data-gruppformular]", { timeout: 3000 });
    const d = await page.evaluate(() => ({ rubrik: (document.querySelector("[data-skapa-panel] h2") || {}).textContent, dialoger: document.querySelectorAll('[role="dialog"]').length }));
    matt.push(`ny grupp via gruppanelen 1280 px: rubrik "${d.rubrik}", dialoger ${d.dialoger}`);
    krav(d.rubrik === "Ny grupp" && d.dialoger === 0, `ny grupp via gruppanelen: rubrik "${d.rubrik}", ${d.dialoger} dialoger, väntat panelen "Ny grupp" utan dialog.`);
  } catch (e) {
    krav(false, `ny grupp via gruppanelen: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}): "Skapa grupp" öppnade inte panelen.`);
  }
  await context.close();
}
// ⛔ 0.312.0 (#727): ARKET "Byt grupp" PÅ TELEFON (0.37.0, utan "Skapa grupp") ÄR ERSATT AV GRUPPANELEN, som har "Ny grupp" sist. Mätt i
// avsnitt 68 (`skalytaGruppanelen.mjs`, `nyGruppIPanelen`), som också körs ensamt med `--bara-gruppanelen`.

// ══ 23. GRUPPKORTET OCH GRUPPENS DETALJSIDA MOT SS (0.32.0, #180 G2) ══════════════════════════════════════════════
// CP 2026-09-29 23:30: "Gruppkortet skall ha lite mer info i sig som i SessionStudio." Kortet (SS `GroupCard.jsx`) mäts på dator, där gruppanelen finns (från 1024 px):
// (i) för alla, penna bara för ägare och admin, knappen 26 px (p-1.5 + 14), namn 12 px/600, antal 10 px, fyra avatarer om 20 px plus "+N", valt kort i gruppens färg
// (kant och en yta vid ca 6 procent), märket 20 px i gruppens färg eller ikon. Detaljsidan (SS `GroupDetailView.jsx`) mäts vid 390 och 1280 px: kolumn 768, märke 56,
// rubrik 20 px/600, beskrivning 14, ort 12, snabbvalen i ett rutnät (p-3, ikon 20, text 12/500), medlemsrubrik 12 px versaler, avatar 32, etikett 10 px versaler.
// ⛔ SNABBVALEN FÖLJER INTE LÄNGRE SS grid-cols-3 (cllp/lifehub.app#1232, CP 2026-12-08 21.26: "Jag tycker inte snabbvalen skall trängas på en rad. Men kan
// ha många snabbval. Alla verktyg i gruppen."). Kolumnantalet följer bredden med rutor på minst 8.5rem: två vid 390 px och fem i sidans bredaste läge (768 px).
// De tre snabbvalen här står alltså på två rader på telefonen. Tomma spår räknas med (`auto-fill`), så att talet gäller också en grupp med många verktyg.
{
  const { page, context } = await oppna("gruppkort", { width: 1280, height: 800 }, standardtema, 1, "g1");
  try {
    const k = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Mina grupper"]');
      // 0.172.1: sedan #521 (0.168.0) är kortet en `li[data-gruppkort]` och namnet sitter på valknappen i den.
      const kort = (/** @type {string} */ n) => /** @type {HTMLElement | null} */ ([...nav.querySelectorAll("li[data-gruppkort]")].find((l) => l.querySelector("[data-gruppkort-val]")?.getAttribute("aria-label") === n) ?? null);
      // 0.65.0 (#265): sonden bär kulören som märket, `--grupp-kulor`. Ton 3 är kulör 29 och ton 5 kulör 336 (`ARV_TON_KULOR`).
      const sonda = (/** @type {string} */ klass, /** @type {string} */ prop, /** @type {number} */ kulor) => { const e = document.createElement("span"); e.className = klass; e.style.setProperty("--grupp-kulor", String(kulor)); document.body.append(e); const v = getComputedStyle(e)[prop]; e.remove(); return v; };
      const knapp = (/** @type {HTMLElement | null} */ li, /** @type {string} */ n) => li ? /** @type {HTMLElement | null} */ (li.querySelector(`button[aria-label="${n}"]`)) : null;
      const a = kort("Alfa AB"), b = kort("Beta AB"), c = kort("Gamma AB");
      const cs = (/** @type {Element | null} */ e) => (e ? getComputedStyle(e) : null);
      const info = knapp(a, "Visa grupp");
      const ir = info ? info.getBoundingClientRect() : null;
      const namn = a ? a.querySelector("p") : null;
      const antal = a ? [...a.querySelectorAll("span")].find((x) => /^\s*6\s/.test(x.textContent || "") || (x.textContent || "").trim().startsWith("6")) : null;
      const avatarer = a ? [...a.querySelectorAll("span[role=img]")].slice(1) : [];
      const marke = a ? /** @type {HTMLElement} */ (a.querySelector("span[role=img]")) : null;
      const mg = c ? /** @type {HTMLElement} */ (c.querySelector("span[role=img]")) : null;
      const alfa = a ? getComputedStyle(a) : null;
      return {
        harKort: !!(a && b && c),
        infoAlla: !!(knapp(a, "Visa grupp") && knapp(b, "Visa grupp") && knapp(c, "Visa grupp")),
        pennaAlfa: !!knapp(a, "Redigera grupp"), pennaGamma: !!knapp(c, "Redigera grupp"), pennaBeta: !!knapp(b, "Redigera grupp"),
        knapp: ir ? { w: ir.width, h: ir.height } : null,
        ikon: info && info.querySelector("svg") ? info.querySelector("svg").getBoundingClientRect().width : null,
        namn: namn ? { fs: cs(namn).fontSize, fw: cs(namn).fontWeight } : null,
        antalFs: antal ? cs(antal).fontSize : null,
        avatarAntal: avatarer.length, avatarPx: avatarer[0] ? avatarer[0].getBoundingClientRect().width : null,
        plusN: a ? [...a.querySelectorAll("span")].some((x) => (x.textContent || "").trim().startsWith("+2")) : false,
        markePx: marke ? marke.getBoundingClientRect().width : null,
        markeBg: marke ? getComputedStyle(marke).backgroundColor : null, ton3: sonda("ops-gruppmarke", "backgroundColor", 29),
        gammaIkon: !!(mg && mg.querySelector("svg")), gammaBg: mg ? getComputedStyle(mg).backgroundColor : null, ton5: sonda("ops-gruppmarke", "backgroundColor", 336),
        kant: alfa ? alfa.borderTopColor : null, kantVantad: sonda("ops-grupp-vald", "borderTopColor", 29),
        yta: alfa ? alfa.backgroundColor : null, betaKant: b ? getComputedStyle(b).borderTopColor : null,
      };
    });
    matt.push(`gruppkort 1280 px: ${JSON.stringify(k)}`);
    krav(k.harKort, "gruppkort: tre kort saknas.");
    krav(k.infoAlla, "gruppkort: (i) saknas på något kort. SS visar Info för alla (GroupCard.jsx:88-99).");
    krav(k.pennaAlfa && k.pennaGamma && !k.pennaBeta, `gruppkort: pennan ska finnas för ägare och admin och inte för medlem (ägare ${k.pennaAlfa}, admin ${k.pennaGamma}, medlem ${k.pennaBeta}). SS canEditGroup.`);
    krav(k.knapp !== null && Math.abs(k.knapp.w - 26) <= 0.6 && Math.abs(k.knapp.h - 26) <= 0.6 && k.ikon === 14, `gruppkort: (i) är ${JSON.stringify(k.knapp)} med ikon ${k.ikon} px, väntat 26x26 och 14 (SS p-1.5 w-3.5).`);
    krav(k.namn !== null && k.namn.fs === "12px" && k.namn.fw === "600", `gruppkort: namnet är ${JSON.stringify(k.namn)}, väntat 12 px och 600 (SS text-xs font-semibold).`);
    krav(k.antalFs === "10px", `gruppkort: medlemsantalet är ${k.antalFs}, väntat 10px (SS text-[10px]).`);
    krav(k.avatarAntal === 4 && Math.abs((k.avatarPx ?? 0) - 20) < 0.6 && k.plusN, `gruppkort: ${k.avatarAntal} avatarer om ${k.avatarPx} px och "+2" ${k.plusN}, väntat 4, 20 och "+2" (SS slice(0,4), Avatar size=5).`);
    krav(k.markePx !== null && Math.abs(k.markePx - 20) < 0.6 && k.markeBg === k.ton3, `gruppkort: märket är ${k.markePx} px med bakgrund ${k.markeBg}, väntat 20 och plattan i ton 3:s kulör 29 (${k.ton3}).`);
    krav(k.gammaIkon && k.gammaBg === k.ton5, `gruppkort: Gamma ska ha ikon på plattan i ton 5:s kulör 336 (ikon ${k.gammaIkon}, bakgrund ${k.gammaBg}, väntat ${k.ton5}).`);
    krav(k.kant === k.kantVantad && k.kant !== k.betaKant, `gruppkort: det valda kortets kant är ${k.kant}, väntat gruppens färg ${k.kantVantad} (och inte ovalda ${k.betaKant}). SS GroupCard.jsx:60-65.`);
    const alfa = /\/\s*([0-9.]+)\)|,\s*([0-9.]+)\)\s*$/.exec(k.yta ?? "");
    krav(!!alfa && Number(alfa[1] ?? alfa[2]) >= 0.05 && Number(alfa[1] ?? alfa[2]) <= 0.075, `gruppkort: det valda kortets yta är ${k.yta}, väntat gruppens färg vid ca 6 procent (SS \`${"${group.color}"}10\`).`);
    if (bildmapp) await page.locator('nav[aria-label="Mina grupper"]').screenshot({ path: path.join(bildmapp, "gruppkort-1280.png") });
  } catch (e) {
    krav(false, `gruppkort: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}
for (const [namn, vp] of /** @type {const} */ ([["1280 px", { width: 1280, height: 800 }], ["390 px", { width: 390, height: 844 }]])) {
  const { page, context } = await oppna("gruppsida", vp);
  try {
    await page.waitForSelector("[data-gruppsida]", { timeout: 3000 });
    const d = await page.evaluate(() => {
      const rot = /** @type {HTMLElement} */ (document.querySelector("[data-gruppsida]"));
      const cs = (/** @type {Element | null} */ e) => (e ? getComputedStyle(e) : null);
      const h1 = rot.querySelector("h1");
      const beskr = h1 ? h1.nextElementSibling : null;
      const ort = beskr ? beskr.nextElementSibling : null;
      const marke = rot.querySelector("[data-gruppsida-rubrik] span[role=img]");
      const sn = [...rot.querySelectorAll("[data-gruppsida-snabbval] > button")];
      const snR = sn.map((b) => b.getBoundingClientRect());
      // Rutnätets spår som webbläsaren lade ut dem: ett tomt spår står med (auto-fill), ett hopfällt är 0 px (auto-fit).
      const rutnat = rot.querySelector("[data-gruppsida-snabbval]");
      const spar = rutnat ? cs(rutnat).gridTemplateColumns.split(" ").map(parseFloat) : [];
      const snText = sn[0] ? sn[0].querySelector("span:last-child") : null;
      const snIkon = sn[0] ? sn[0].querySelector("svg") : null;
      const rub = rot.querySelector("[data-gruppsida-medlemmar] h2");
      const rader = [...rot.querySelectorAll("[data-gruppsida-medlemmar] li")];
      const av = rader[0] ? rader[0].querySelector("span[role=img]") : null;
      // Rollen är ett piller sedan lifehub.app#1456 (CP 2026-12-17: "Kanske skall vi ha pilla för admin och member också?"). Mät pillret, inte omslaget.
      const etikett = rader[0] ? rader[0].querySelector('[data-pill="agare"] > span') : null;
      // 0.65.0 (#265): plattan i ton 3:s kulör (29), som märket ritar den.
      const sonda = (/** @type {string} */ k) => { const e = document.createElement("span"); e.className = k; e.style.setProperty("--grupp-kulor", "29"); document.body.append(e); const v = getComputedStyle(e).backgroundColor; e.remove(); return v; };
      const redigera = [...rot.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Redigera grupp");
      return {
        kolW: rot.getBoundingClientRect().width,
        marke: marke ? marke.getBoundingClientRect().width : null, markeBg: marke ? cs(marke).backgroundColor : null, ton3: sonda("ops-gruppmarke"),
        h1: h1 ? { fs: cs(h1).fontSize, fw: cs(h1).fontWeight } : null,
        beskr: beskr ? cs(beskr).fontSize : null, ort: ort ? cs(ort).fontSize : null,
        snAntal: sn.length, snSpar: spar,
        snForstaRaden: snR.filter((r) => Math.abs(r.top - snR[0].top) < 1).length,
        // Varje ruta står i sitt spår i läsordning, också på rad två, och är lika bred som spåret.
        snIRutnatet: snR.length > 0 && spar.length > 0 && snR.every((r, i) => Math.abs(r.left - snR[i % spar.length].left) < 1 && Math.abs(r.width - spar[i % spar.length]) < 1),
        snRymsText: sn.every((b) => b.scrollWidth <= b.clientWidth),
        snPad: sn[0] ? cs(sn[0]).paddingTop : null, snText: snText ? { fs: cs(snText).fontSize, fw: cs(snText).fontWeight } : null, snIkon: snIkon ? snIkon.getBoundingClientRect().width : null,
        rub: rub ? { fs: cs(rub).fontSize, tt: cs(rub).textTransform } : null,
        rader: rader.length, av: av ? av.getBoundingClientRect().width : null,
        etikett: etikett ? { fs: cs(etikett).fontSize, tt: cs(etikett).textTransform } : null,
        redigera: !!redigera, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        vw: (document.querySelector("header") || document.documentElement).getBoundingClientRect().width,
      };
    });
    matt.push(`gruppsida ${namn}: ${JSON.stringify(d)}`);
    krav(Math.abs(d.kolW - Math.min(768, d.vw)) <= 1, `gruppsida ${namn}: kolumnen är ${d.kolW} px, väntat ${Math.min(768, d.vw)} (SS GroupDetailView.jsx:79 max-w-3xl).`);
    krav(d.marke !== null && Math.abs(d.marke - 56) < 0.6 && d.markeBg === d.ton3, `gruppsida ${namn}: märket är ${d.marke} px med bakgrund ${d.markeBg}, väntat 56 och plattan i ton 3:s kulör 29 (${d.ton3}).`);
    krav(d.h1 !== null && d.h1.fs === "20px" && d.h1.fw === "600", `gruppsida ${namn}: rubriken är ${JSON.stringify(d.h1)}, väntat 20 px och 600 (SS text-xl font-semibold).`);
    krav(d.beskr === "14px" && d.ort === "12px", `gruppsida ${namn}: beskrivning ${d.beskr} och ort ${d.ort}, väntat 14px och 12px (SS text-sm, text-xs).`);
    // 390 px: två kolumner. 1280 px: fem (kolumnen är 768 px). Se citatet vid avsnittets början.
    const kolumner = vp.width === 390 ? 2 : 5;
    krav(d.snAntal === 3 && d.snSpar.length === kolumner && d.snSpar.every((b) => b >= 136 && Math.abs(b - d.snSpar[0]) < 1), `gruppsida ${namn}: ${d.snAntal} snabbval i spåren ${JSON.stringify(d.snSpar)}, väntat 3 snabbval och ${kolumner} lika breda spår om minst 136 px (lifehub.app#1232).`);
    krav(d.snForstaRaden === Math.min(3, kolumner) && d.snIRutnatet && d.snRymsText, `gruppsida ${namn}: ${d.snForstaRaden} snabbval på första raden, i rutnätet ${d.snIRutnatet}, texten ryms ${d.snRymsText}, väntat ${Math.min(3, kolumner)}, true, true (lifehub.app#1232).`);
    krav(d.snPad === "12px" && d.snIkon === 20 && d.snText !== null && d.snText.fs === "12px" && d.snText.fw === "500", `gruppsida ${namn}: snabbvalet har luft ${d.snPad}, ikon ${d.snIkon} och text ${JSON.stringify(d.snText)}, väntat 12px, 20, 12px/500 (SS p-3, w-5, text-xs font-medium).`);
    krav(d.rub !== null && d.rub.fs === "12px" && d.rub.tt === "uppercase", `gruppsida ${namn}: medlemsrubriken är ${JSON.stringify(d.rub)}, väntat 12 px versaler.`);
    krav(d.rader === 3 && d.av !== null && Math.abs(d.av - 32) < 0.6, `gruppsida ${namn}: ${d.rader} medlemsrader med avatar ${d.av} px, väntat 3 och 32 (SS Avatar size={8}).`);
    krav(d.etikett !== null && d.etikett.fs === "10px" && d.etikett.tt === "none", `gruppsida ${namn}: Ägare-pillret är ${JSON.stringify(d.etikett)}, väntat 10 px utan versaler (pillret i OpsMedlemsrad, lifehub.app#1456; SS hade text-[10px] uppercase som lös text).`);
    krav(d.redigera, `gruppsida ${namn}: Redigera saknas för ägaren.`);
    krav(!d.overflow, `gruppsida ${namn}: horisontell överflödning.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gruppsida-${vp.width}.png`) });
  } catch (e) {
    krav(false, `gruppsida ${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}): OpsGruppSida ritades inte.`);
  }
  await context.close();
}

// ══ 24. IDAG OCH KALENDERN NÅR BOTTENRADEN, OCKSÅ NÄR FÖNSTRET ÄNDRAS EFTER MOUNT (0.32.1) ══════════════════════════════
// CP 2026-09-30, två skärmbilder från telefonen: "Kalender och idag går inte ända ner utan huggs av i botten." Innehållet slutade
// långt ovanför bottenraden: ett kort i Idag klipptes rakt av och veckoraden i Kalender klipptes horisontellt. Rotorsaken var
// `useFullHeight` (src/lib/fullHeight.js): höjden räknades ur `100svh`, men raden är `fixed bottom-0` och följer den verkliga
// kanten, och toppen mättes bara vid mount och resize.
//
// ⛔ VARFÖR 21 OCH 21b VAR GRÖNA GENOM HELA FELET (tomt underlag av annat slag): i en skrivbords-Chromium är `100svh` ALLTID
// lika med fönstrets höjd, eftersom det inte finns något verktygsfält som fälls in. Säkra zoner sattes som tokens och inte som
// en skillnad mellan `svh` och den synliga höjden, fönstret ändrades aldrig efter mount, och ingenting ovanför ytan försvann.
// Alla tre sakerna som skiljer en iPhone från skrivbordet saknades, så uttrycket mättes bara i det enda läge där det råkar stämma.
//
// Här mäts `navTop - ytaBottom` vid 390x844, med `--safe-top: 47px` och `--safe-bottom: 34px` satta FÖRE mount, i tre lägen:
//   (a) Safaris verktygsfält fälls in EFTER mount: fönstret växer från 844 till 928. Chromium har inget verktygsfält, och
//       dess `100svh` följer med när fönstret växer (mätt nedan), så `svh` modelleras som det Safari gör: fast vid höjden
//       vid mount. `100svh` i höjduttrycken skrivs om till `844px` i den genererade CSS:en, och skillnaden mot den synliga
//       höjden mäts efteråt.
//   (b) Hemskärmsläget, där `svh` skiljer sig från den synliga höjden med de säkra zonerna: `100svh` blir `calc(100dvh - 81px)`.
//   (c) En rad på 170 px står ovanför ytan vid mount och tas bort efteråt, utan resize.
// Krav (0.33.1): gapet är 0 +- 1 px i alla lägen, och rullad till botten har sista elementet minst 16 px luft över radens överkant.
// ⛔ 0.32.1 KRÄVDE 23 +- 2 ("24 px luft som i dag"). Det var arkitektens miss: 24 px var en remsa canvas UTANFÖR ytan, och den remsan är det
// CP ser på telefonen (2026-09-30 11:50). Luften hör hemma inuti rullytan. Golv: minst 2 vyer och 3 lägen mätta.
{
  const safeCss = ":root{--safe-top:47px!important;--safe-bottom:34px!important}";
  /**
   * Skriver om `100svh` i HÖJDUTTRYCKEN (efter `calc(`) och aldrig i väljarna, där parentesen är escapad (`calc\(100svh`).
   * @param {string} c @param {string} till @returns {{ css: string, antal: number }}
   */
  const svhTill = (c, till) => {
    let antal = 0;
    const ny = c.replace(/(?<!\\)\(100svh/g, () => { antal += 1; return `(${till}`; });
    return { css: ny, antal };
  };
  /** @type {Set<string>} */
  const vyerMatta = new Set();
  /** @type {Set<string>} */
  const lagenMatta = new Set();
  for (const vy of /** @type {const} */ (["idag", "kalender"])) {
    for (const lage of /** @type {const} */ (["a", "b", "c"])) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      page.setDefaultTimeout(4000);
      page.setDefaultNavigationTimeout(30_000);
      const fel = /** @type {string[]} */ ([]);
      page.on("pageerror", (e) => fel.push(e.message));
      await page.emulateMedia({ colorScheme: standardtema === "dark" ? "dark" : "light" });
      const om = lage === "a" ? svhTill(css, "844px") : lage === "b" ? svhTill(css, "calc(100dvh - 81px)") : { css, antal: 0 };
      const html = sida(`fullyta-${vy}`).replace(css, () => om.css);
      await page.addInitScript(({ regel, banner }) => {
        const sh = new CSSStyleSheet();
        sh.replaceSync(regel);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh];
        /** @type {any} */ (window).__banner = banner;
      }, { regel: safeCss, banner: lage === "c" });
      await page.route("http://skalyta.test/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: html }));
      await page.goto("http://skalyta.test/");
      await page.waitForFunction("window.__redo === true", null, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(400);
      const mat = () => page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Snabbnavigering"]');
        const yta = /** @type {HTMLElement | null} */ (document.querySelector('main [style*="--fullhojd"]'));
        const probe = (h) => { const d = document.createElement("div"); d.style.cssText = `position:fixed;visibility:hidden;width:1px;height:${h}`; document.body.append(d); const v = d.getBoundingClientRect().height; d.remove(); return v; };
        const cs = getComputedStyle(document.documentElement);
        return {
          navTop: nav ? nav.getBoundingClientRect().top : null,
          ytaBottom: yta ? yta.getBoundingClientRect().bottom : null,
          ytaTop: yta ? yta.getBoundingClientRect().top : null,
          fonster: window.innerHeight, svhRiktig: probe("100svh"), safeTop: cs.getPropertyValue("--safe-top").trim(), safeBottom: cs.getPropertyValue("--safe-bottom").trim(),
          dok: document.documentElement.scrollHeight, banner: !!document.querySelector("[data-banner]"),
        };
      });
      const fore = await mat();
      /** @type {string} */
      let skillnad = "";
      if (lage === "a") {
        await page.setViewportSize({ width: 390, height: 928 });
        await page.waitForTimeout(400);
        const f = await page.evaluate(() => window.innerHeight);
        // Skillnaden mellan den modellerade `svh` (844, fast vid mount) och den synliga höjden efter att fältet fällts in.
        skillnad = `synlig ${f} mot modellerad svh 844 (${f - 844} px), Chromiums egen 100svh följde med till ${await page.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;height:100svh"; document.body.append(d); const v = d.getBoundingClientRect().height; d.remove(); return v; })}`;
        krav(f - 844 >= 50, `fullyta ${vy} (a): fönstret växte bara till ${f}, ingen skillnad mot den modellerade svh 844 uppstod. Läget mäter då ingenting.`);
      } else if (lage === "b") {
        skillnad = `synlig ${fore.fonster} mot modellerad svh ${fore.fonster - 81}`;
      } else {
        krav(fore.banner, `fullyta ${vy} (c): raden på 170 px ovanför ytan ritades inte vid mount.`);
        await page.evaluate(() => /** @type {any} */ (window).__tabortBanner());
        await page.waitForTimeout(400);
      }
      const e = await mat();
      if (fel.length) krav(false, `fullyta ${vy} (${lage}): sidan kastade: ${fel[0]}`);
      krav(e.safeTop === "47px" && e.safeBottom === "34px", `fullyta ${vy} (${lage}): säkra zoner ${e.safeTop}/${e.safeBottom}, väntat 47px/34px före mount.`);
      if (e.navTop === null || e.ytaBottom === null) {
        krav(false, `fullyta ${vy} (${lage}): ${e.navTop === null ? "bottenraden" : "ytan"} hittades inte, inget att mäta.`);
      } else {
        vyerMatta.add(vy);
        lagenMatta.add(lage);
        const gap = e.navTop - e.ytaBottom;
        matt.push(`fullyta ${vy} (${lage}): ytan ${e.ytaTop}..${e.ytaBottom}, bottenraden ${e.navTop}, gap ${gap.toFixed(1)} px, fönster ${e.fonster}, dokument ${e.dok}, svh omskrivet ${om.antal} gånger${skillnad ? `, ${skillnad}` : ""}${lage === "c" ? `, raden ovanför borta: ${!e.banner}` : ""}`);
        krav(Math.abs(gap) <= 1, `fullyta ${vy} (${lage}): ${gap.toFixed(1)} px mellan ytans underkant och bottenradens överkant, väntat 0 +- 1. ${gap > 1 ? "Ytan slutar för tidigt och lämnar en remsa canvas över raden: CP 2026-09-30 11:50 (0.33.1) efter 0.32.1, \"glappet är mindre men kvar\"." : "Ytan går in under bottenraden."}`);
        // 0.33.1: luften hör hemma INUTI rullytan. Rullad till botten ska innehållets sista element ha minst 16 px över radens kant.
        const luft = await page.evaluate(() => {
          const yta = /** @type {HTMLElement | null} */ (document.querySelector('main [style*="--fullhojd"]'));
          const nav = document.querySelector('nav[aria-label="Snabbnavigering"]');
          if (!yta || !nav) return null;
          yta.scrollTop = yta.scrollHeight;
          let botten = -Infinity;
          let antal = 0;
          for (const el of yta.querySelectorAll("*")) {
            const r = el.getBoundingClientRect();
            if (r.height > 0 && r.width > 0) {
              // Innehållets underkant, inte lådans: en behållare med `pb-6` når annars ytans kant och ser ut som att sista elementet gör det.
              const cs = getComputedStyle(el);
              antal += 1;
              botten = Math.max(botten, r.bottom - parseFloat(cs.paddingBottom || "0") - parseFloat(cs.borderBottomWidth || "0"));
            }
          }
          return { luft: nav.getBoundingClientRect().top - botten, antal, rullat: yta.scrollTop > 0 };
        });
        krav(luft !== null && luft.antal >= 5, `fullyta ${vy} (${lage}): bara ${luft ? luft.antal : 0} element i ytan, väntat minst 5 (golv: sista elementet måste ha mätts).`);
        if (luft) {
          matt.push(`fullyta ${vy} (${lage}): rullad till botten, sista elementet ${luft.luft.toFixed(1)} px över bottenradens överkant (${luft.antal} element, rullat ${luft.rullat})`);
          krav(luft.rullat, `fullyta ${vy} (${lage}): ytan gick inte att rulla, luften under sista elementet kan inte mätas.`);
          krav(luft.luft >= 16, `fullyta ${vy} (${lage}): sista elementet ligger ${luft.luft.toFixed(1)} px över bottenraden när ytan är rullad till botten, väntat minst 16. Luften ska ligga inuti rullytan (pb-6).`);
        }
        if (lage === "c") krav(!e.banner, `fullyta ${vy} (c): raden ovanför ytan togs inte bort.`);
      }
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `fullyta-${vy}-${lage}-390.png`) });
      await context.close();
    }
  }
  matt.push(`fullyta: ${vyerMatta.size} vyer och ${lagenMatta.size} lägen mätta`);
  krav(vyerMatta.size >= 2 && lagenMatta.size >= 3, `fullyta: bara ${vyerMatta.size} vyer och ${lagenMatta.size} lägen mätta, väntat minst 2 och 3 (golv: ett gap som inte mättes är inte grönt).`);
}

// ⛔ SPELRADEN (0.102.0, granskningen av PR 366 varv 2, MÅSTE 1). Med skalets spelrad öppen ska Idag och Kalender sluta vid
// spelradens överkant och inte under den, och dokumentet ska inte rulla ovanpå ytans egen rullning (`main` har spelradens höjd i
// sin utfyllnad). Golv: båda vyerna mätta, och raden fanns.
//
// ⛔ Ej utgivet (cllp/lifehub.app#417), CP: "Spelaren av ljud lägger sig över mikrofon ikonen i bottenmenyn." Mikrofonknappen sticker
// upp `--bottom-nav-overhang` över bottenradens överkant, och spelraden stod på radens överkant och täckte knappens övre del.
// Förut ritade den här mätningen en EGEN fast ruta som spelrad (`position:fixed`, `top: navTop - 64`) och satte
// `--spelrad-h` själv, så den kunde aldrig se att komponenten låg fel: rutan stod där mätningen sa åt den att stå. Nu ritas
// skalets riktiga spelare (spelknappen i ytan startar den, `window.__spelknapp`), bottenraden har TALK så att mittknappen är
// mikrofonen, och det som mäts är:
//   - spelradens underkant ligger över mikrofonknappens överkant (0 px eller mer luft), och ett tryck i mitten av knappen och
//     strax under dess överkant träffar knappen och inte spelraden (`elementFromPoint`),
//   - bottenradens överkant minus spelradens underkant är överhänget (16 px) och inget annat,
//   - `--spelrad-h` är avståndet från spelradens överkant till bottenradens överkant, så att allt som räknar med talet slutar vid
//     spelraden,
//   - ytans underkant ligger vid spelradens överkant (+-1) och dokumentet rullar inte.
// Och från 768 px, där bottenmenyn inte finns: spelraden ligger längst ned (utan överhäng) och `--spelrad-h` är dess egen höjd.
// Golv: båda vyerna mätta i båda säkra zonerna, plus datorläget.
async function spelradMotMikrofon() {
  const safeCss = ":root{--safe-bottom:34px!important}";
  /** @type {Set<string>} */
  const matta = new Set();
  /** @type {Array<{ vy: "idag" | "kalender", lage: string, viewport: { width: number, height: number }, safe: boolean }>} */
  const korningar = [];
  for (const vy of /** @type {const} */ (["idag", "kalender"])) {
    korningar.push({ vy, lage: "telefon", viewport: { width: 390, height: 844 }, safe: false });
    korningar.push({ vy, lage: "telefon med säker zon 34 px", viewport: { width: 390, height: 844 }, safe: true });
  }
  korningar.push({ vy: "idag", lage: "dator", viewport: { width: 1024, height: 768 }, safe: false });
  for (const { vy, lage, viewport, safe } of korningar) {
    const mobil = viewport.width < 768;
    const namn = `spelrad ${vy} ${lage}`;
    const context = await browser.newContext({ viewport, isMobile: mobil, hasTouch: mobil });
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    page.setDefaultNavigationTimeout(30_000);
    const fel = /** @type {string[]} */ ([]);
    page.on("pageerror", (e) => fel.push(e.message));
    await page.emulateMedia({ colorScheme: standardtema === "dark" ? "dark" : "light" });
    await page.addInitScript(({ regel, med }) => {
      /** @type {any} */ (window).__spelknapp = true;
      if (!med) return;
      const sh = new CSSStyleSheet();
      sh.replaceSync(regel);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh];
    }, { regel: safeCss, med: safe });
    await page.route("http://skalyta.test/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: sida(`fullyta-${vy}`) }));
    await page.goto("http://skalyta.test/");
    await page.waitForFunction("window.__redo === true", null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    try {
      await page.getByRole("button", { name: "Spela Idé om bolaget" }).click();
      await page.waitForSelector("[data-ops-spelrad]");
    } catch (err) {
      krav(false, `${namn}: spelraden öppnades inte (${String(/** @type {Error} */ (err).message).split("\n")[0]}). Spelknappen eller spelraden saknas i den byggda versionen.`);
      await context.close();
      continue;
    }
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const rect = (/** @type {Element | null} */ e) => (e ? e.getBoundingClientRect() : null);
      const rad = rect(document.querySelector("[data-ops-spelrad]"));
      const yta = rect(document.querySelector('main [style*="--fullhojd"]'));
      const nav = document.querySelector('nav[aria-label="Snabbnavigering"]');
      const navR = nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect() : null;
      const mik = document.querySelector("[data-talk-knapp]");
      const mikR = navR ? rect(mik) : null;
      const prov = document.createElement("div");
      prov.style.cssText = "position:absolute;visibility:hidden;width:1px;height:var(--bottom-nav-overhang)";
      document.body.append(prov);
      const overhang = prov.getBoundingClientRect().height;
      prov.remove();
      const traff = (/** @type {number} */ x, /** @type {number} */ y) => {
        const e = document.elementFromPoint(x, y);
        return e ? Boolean(e.closest("[data-talk-knapp]")) : false;
      };
      return {
        radTop: rad?.top ?? null,
        radBottom: rad?.bottom ?? null,
        radH: rad?.height ?? null,
        ytaBottom: yta?.bottom ?? null,
        navTop: navR?.top ?? null,
        mikTop: mikR?.top ?? null,
        mikMitt: mikR ? traff(mikR.left + mikR.width / 2, mikR.top + mikR.height / 2) : null,
        mikOverkant: mikR ? traff(mikR.left + mikR.width / 2, mikR.top + 2) : null,
        spelradH: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--spelrad-h")),
        overhang,
        dok: document.documentElement.scrollHeight,
        fonster: window.innerHeight,
        // 0.158.0 (PR 471): spelraden och bottenraden är EN yta under 768 px. Beräknade färger i den renderade sidan, inte klasserna i källan.
        rutaBg: getComputedStyle(/** @type {Element} */ (document.querySelector("[data-ops-spelrad-ruta]"))).backgroundColor,
        radBg: getComputedStyle(/** @type {Element} */ (document.querySelector("[data-ops-spelrad]"))).backgroundColor,
        navBg: document.querySelector("[data-ops-bottenrad]") ? getComputedStyle(/** @type {Element} */ (document.querySelector("[data-ops-bottenrad]"))).backgroundColor : null,
        navLinje: document.querySelector("[data-ops-bottenrad]") ? getComputedStyle(/** @type {Element} */ (document.querySelector("[data-ops-bottenrad]"))).borderTopColor : null,
        rutaBottom: rect(document.querySelector("[data-ops-spelrad-ruta]"))?.bottom ?? null,
      };
    });
    if (fel.length) krav(false, `${namn}: sidan kastade ${fel[0]}`);
    if (m.radTop === null || m.radBottom === null || m.ytaBottom === null) {
      krav(false, `${namn}: ${m.radTop === null ? "spelraden" : "ytan"} hittades inte, inget att mäta.`);
      await context.close();
      continue;
    }
    matta.add(`${vy} ${lage}`);
    const gap = m.radTop - m.ytaBottom;
    matt.push(`${namn}: ytans underkant ${m.ytaBottom}, spelradens överkant ${m.radTop}, gap ${gap.toFixed(1)} px, dokument ${m.dok} mot fönster ${m.fonster}, --spelrad-h ${m.spelradH}`);
    krav(Math.abs(gap) <= 1, `${namn}: ${gap.toFixed(1)} px mellan ytans underkant och spelradens överkant, väntat 0 +- 1. ${gap < -1 ? "Spelraden ligger över ytans nedersta rader." : "Ytan slutar för tidigt."}`);
    krav(m.dok <= m.fonster + 1, `${namn}: dokumentet är ${m.dok} px högt i ett fönster på ${m.fonster}, och rullar ovanpå ytans egen rullning.`);
    if (mobil) {
      if (m.navTop === null || m.mikTop === null || m.mikMitt === null || m.mikOverkant === null) {
        krav(false, `${namn}: bottenraden eller mikrofonknappen hittades inte, inget att mäta (golv).`);
      } else {
        const luft = m.mikTop - m.radBottom;
        const hang = m.navTop - m.radBottom;
        const hojd = m.navTop - m.radTop;
        matt.push(`${namn}: mikrofonknappens överkant ${m.mikTop.toFixed(1)}, spelradens underkant ${m.radBottom.toFixed(1)}, luft ${luft.toFixed(1)} px, bottenradens överkant ${m.navTop.toFixed(1)}, överhänget ${m.overhang} px`);
        krav(luft >= -0.5, `${namn}: spelradens underkant ligger ${(-luft).toFixed(1)} px under mikrofonknappens överkant. Spelaren täcker knappen (cllp/lifehub.app#417): den ska stå ovanför överhänget (--bottom-nav-overhang ${m.overhang} px), inte på bottenradens överkant.`);
        krav(m.mikMitt === true && m.mikOverkant === true, `${namn}: ett tryck på mikrofonknappen träffar inte knappen (mitt ${m.mikMitt}, strax under överkanten ${m.mikOverkant}). Spelaren ligger över den.`);
        krav(Math.abs(hang - m.overhang) <= 1, `${namn}: spelradens underkant står ${hang.toFixed(1)} px ovanför bottenradens överkant, väntat överhänget ${m.overhang} px (+-1).`);
        // ⛔ DOCKAD UTAN GLAPP (PR 471, CP 2026-10-29): spelraden och dess ruta (som fyller överhänget) har bottenradens bakgrund och är inte genomskinliga, rutan slutar vid bottenradens överkant,
        // och bottenradens egen överkant har ingen synlig linje medan spelraden syns (annars skär den genom spelaren och hacket). Golv: bottenradens färg lästes.
        const opak = (/** @type {string | null} */ c) => c !== null && c !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c);
        const genomskinlig = (/** @type {string | null} */ c) => c === null || c === "transparent" || /^rgba\(.*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);
        matt.push(`${namn}: bakgrunder spelrad ${m.radBg}, ruta ${m.rutaBg}, bottenrad ${m.navBg}, bottenradens överkantslinje ${m.navLinje}, rutans underkant ${m.rutaBottom} mot bottenradens överkant ${m.navTop.toFixed(1)}`);
        krav(opak(m.navBg), `${namn} (dockad): bottenradens bakgrund lästes som ${m.navBg}, väntat en ifylld färg (golv).`);
        krav(m.radBg === m.navBg && m.rutaBg === m.navBg, `${namn} (dockad): spelraden har ${m.radBg} och dess ruta ${m.rutaBg}, väntat bottenradens bakgrund ${m.navBg} i båda, så att det inte syns ett genomskinligt glapp mellan spelaren och menyn.`);
        krav(m.rutaBottom !== null && Math.abs(m.rutaBottom - m.navTop) <= 1, `${namn} (dockad): spelradens ruta slutar ${m.rutaBottom} och bottenraden börjar ${m.navTop.toFixed(1)}, väntat samma kant (+-1): annars är det ett glapp.`);
        krav(genomskinlig(m.navLinje), `${namn} (dockad): bottenradens överkantslinje är ${m.navLinje} medan spelraden syns, väntat genomskinlig: annars skär den genom spelaren och mikrofonknappens hack.`);
        krav(Math.abs(m.spelradH - hojd) <= 1, `${namn}: --spelrad-h är ${m.spelradH} px men avståndet från spelradens överkant till bottenradens överkant är ${hojd.toFixed(1)} px. Det som räknar med --spelrad-h (ytan, toasten, ark) slutar då på fel ställe.`);
      }
    } else {
      // Datorläget: ingen bottenmeny, inget överhäng. Raden ligger längst ned och talet är radens egen höjd.
      krav(m.navTop === null, `${namn}: bottenraden syns på en dator, och mätningen av läget utan den är ogiltig.`);
      krav(Math.abs(m.fonster - m.radBottom) <= 1, `${namn}: spelradens underkant är ${m.radBottom.toFixed(1)} px, väntat fönstrets underkant ${m.fonster} (+-1). Överhänget ska inte räknas in när bottenmenyn saknas.`);
      krav(m.radH !== null && Math.abs(m.spelradH - m.radH) <= 1, `${namn}: --spelrad-h är ${m.spelradH} px men spelraden är ${m.radH?.toFixed(1)} px hög. Utan bottenmeny ska talet vara radens egen höjd.`);
    }
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `spelrad-${vy}-${lage.replace(/\s+/g, "-")}.png`) });
    await context.close();
  }
  krav(matta.size >= 5, `spelrad: bara ${matta.size} lägen mätta (${[...matta].join(", ")}), väntat 5 (golv).`);
}
await spelradMotMikrofon();

// ══ 25. HÄNDELSEKORTET OCH INKORGSRADEN MOT SS VID 390 PX (0.32.1) ══════════════════════════════════════════════════════
// CP 2026-09-30 08:04: "Kolla storleken och fint på texten i händelserna. Matchar inte det vi har i SessionStudio. Dubbelkolla
// även inkorgen." Titeln var redan 18/700 som SS (avsnitt 20 mäter det). Felet låg i kompositionen: chevronkolumnen (44 px)
// tog bredd från titeln (251 px mot SS 301, en rad extra), tidsgruppen (`ml-auto`) blev högerställd på en egen rad, en
// summary utan egen klass ärvde 16 px, och typbadgen hade pillrets 12/600 där SS har 9/500. CP valde samma dag 24 px radie som
// SS (`--radius-card`, SS `index.css:228`), där `bubbla` hade blivit 28.
// Krav: titeln minst 95 procent av kortets innerbredd, datumradens vänsterkant lika med titelns (+-1), radien 24 +- 0,5,
// rollmärket samma storlek, vikt, luft och höjd som "Försenat", summary utan klass 14 px, `OpsPill size="liten"` 10 px.
// ⛔ 0.33.1 (CP 2026-09-30, #187): "Textstorlek och typsnitt på händelserna ska matcha det inkorgen har nu." CP:s önskan gick före SS-förebilden
// (TodayView 18/700) som 0.32.1 följde. Nu: titel 14/500, datumrad 12, Försenat och rollmärke 10/500 (inkorgens skala). Raderna ovan
// står kvar som historik. Golv: minst 2 kort mätta.
{
  const { page, context } = await oppna("handelsekort", { width: 390, height: 844 });
  // ⛔ 0.327.0 (lifehub.app#1346, CP 2026-12-15): HÄNDELSEN ÄR EN `OpsListrad`. Ingen märkesrad ovanför titeln, ingen datumrad, inget kort per post.
  // Krav vid 390 px, ur skissen (skiss-lista/rita.py): titeln 14/500 på EN rad (en ellips när den inte får plats), meta-raden 12 px under titeln med
  // samma vänsterkant, kanten 3 px bred med luft upptill och nedtill (4 px) och rundade hörn, raden minst 56 px och utan andra raden, hur sent i rött
  // i meta-raden och inget synligt "Försenat"-märke, och listan en yta utan streck mellan raderna. Golv: minst 2 rader mätta.
  const m = await page.evaluate(() => {
    const danger = (() => { const e = document.createElement("span"); e.className = "text-danger"; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
    const rader = [...document.querySelectorAll("[data-handelser] [data-listrad]")].map((li) => {
      const huvud = /** @type {HTMLElement} */ (li.firstElementChild?.firstElementChild);
      const titel = /** @type {HTMLElement | null} */ (li.querySelector("[data-titel]"));
      const meta = /** @type {HTMLElement | null} */ (li.querySelector("[data-listrad-meta]"));
      const kant = /** @type {HTMLElement | null} */ (li.querySelector("[data-listrad-kant]"));
      const nar = /** @type {HTMLElement | null} */ (li.querySelector('[data-meta="nar"]'));
      const tr = titel ? titel.getBoundingClientRect() : null;
      const mr = meta ? meta.getBoundingClientRect() : null;
      const kr = kant ? kant.getBoundingClientRect() : null;
      const hr = huvud ? huvud.getBoundingClientRect() : null;
      const lh = titel ? parseFloat(getComputedStyle(titel).lineHeight) : 0;
      return {
        titelFs: titel ? getComputedStyle(titel).fontSize : null,
        titelFw: titel ? getComputedStyle(titel).fontWeight : null,
        titelH: tr ? tr.height : null,
        titelRad: lh,
        metaFs: meta ? getComputedStyle(meta).fontSize : null,
        metaUnder: tr && mr ? mr.top >= tr.bottom - 0.5 : null,
        metaX: mr ? mr.left : null,
        titelX: tr ? tr.left : null,
        kantB: kr ? kr.width : null,
        kantLuft: kr && hr ? Math.min(kr.top - hr.top, hr.bottom - kr.bottom) - parseFloat(getComputedStyle(huvud).paddingTop) : null,
        kantRadie: kant ? parseFloat(getComputedStyle(kant).borderTopLeftRadius) : null,
        hojd: hr ? hr.height : null,
        sen: nar ? getComputedStyle(nar).color === danger : null,
        forsenat: !!li.querySelector('[data-meta="nar"]') && /Försenat/.test(li.textContent || ""),
        streck: parseFloat(getComputedStyle(li).borderTopWidth) + parseFloat(getComputedStyle(li).borderBottomWidth),
      };
    });
    const synligtForsenat = [...document.querySelectorAll("[data-handelser] [data-listrad] *")].filter((e) => (e.textContent || "").trim() === "Försenat" && e.children.length === 0 && !e.classList.contains("sr-only") && e.getBoundingClientRect().width > 1).length;
    const summary = document.querySelector("[data-summary-utan-klass]");
    const liten = document.querySelector("[data-pill-liten] > span");
    return { rader, synligtForsenat, summary: summary ? getComputedStyle(summary).fontSize : null, liten: liten ? { fs: getComputedStyle(liten).fontSize, fw: getComputedStyle(liten).fontWeight } : null };
  });
  krav(m.rader.length >= 2, `händelseraden: bara ${m.rader.length} rader mätta, väntat minst 2 (golv).`);
  for (const [i, r] of m.rader.entries()) {
    matt.push(`händelserad ${i + 1} (390 px): ${JSON.stringify(r)}`);
    krav(r.titelFs === "14px" && r.titelFw === "500", `händelserad ${i + 1}: titeln är ${r.titelFs}/${r.titelFw}, väntat 14px/500 (skissen, lifehub.app#1346).`);
    krav(r.titelH !== null && r.titelH <= r.titelRad + 1, `händelserad ${i + 1}: titeln är ${r.titelH} px hög med radhöjden ${r.titelRad}, väntat EN rad (en ellips när den inte får plats).`);
    krav(r.metaFs === "12px" && r.metaUnder === true && r.metaX !== null && r.titelX !== null && Math.abs(r.metaX - r.titelX) <= 1, `händelserad ${i + 1}: meta-raden ${r.metaFs}, under titeln ${r.metaUnder}, vänsterkant ${r.metaX} mot titelns ${r.titelX}, väntat 12px under titeln i samma kolumn.`);
    krav(r.kantB !== null && Math.abs(r.kantB - 3) <= 0.5 && r.kantLuft !== null && r.kantLuft >= 3 && r.kantRadie !== null && r.kantRadie >= 1.5, `händelserad ${i + 1}: kanten är ${r.kantB} px bred med ${r.kantLuft} px luft och radien ${r.kantRadie}, väntat 3 px, luft upptill och nedtill, rundade hörn.`);
    krav(r.hojd !== null && r.hojd >= 55.5 && r.hojd <= 70, `händelserad ${i + 1}: raden är ${r.hojd} px, väntat 56 till 70 (en titel och en meta-rad).`);
    krav(r.streck === 0, `händelserad ${i + 1}: raden har ett streck (${r.streck} px), väntat inga avdelare (#1312).`);
    if (r.forsenat) krav(r.sen === true, `händelserad ${i + 1}: hur sent står inte i rött i meta-raden.`);
  }
  krav(m.rader.some((r) => r.forsenat), "händelseraden: ingen försenad rad mätt (golv: fixturen har en).");
  krav(m.synligtForsenat === 0, `händelseraden: ${m.synligtForsenat} synliga "Försenat"-märken i raderna, väntat inga (ordet står för skärmläsaren i meta-raden, och som rubrik).`);
  matt.push(`summary utan klass ${m.summary}, OpsPill liten ${JSON.stringify(m.liten)}`);
  krav(m.summary === "14px", `inkorgsraden: en summary utan egen klass är ${m.summary}, väntat 14px (text-etikett, SS text-sm).`);
  krav(!!m.liten && m.liten.fs === "10px" && m.liten.fw === "500", `OpsPill size="liten": ${JSON.stringify(m.liten)}, väntat 10px och 500 (SS typbadge 9/500, närmaste roll).`);
  if (bildmapp) await page.locator("[data-handelser]").screenshot({ path: path.join(bildmapp, "handelsekort-390.png") });
  if (bildmapp) await page.locator("[data-inkorgsrad]").screenshot({ path: path.join(bildmapp, "inkorgsrad-390.png") });
  await context.close();
}

// ══ 26. LUFT MELLAN SKAPA-PANELENS HUVUD OCH FÖRSTA RADEN (0.32.1) ══════════════════════════════════════════════════════
// CP 2026-09-30 08:12, med en skärmbild av "Nytt ärende" vid 390 px: "Vidare är det skönt om det är lite luft mellan första raden
// och headern." Första raden låg direkt under huvudets linje. SS har 16 px (`py-4`) i båda inline-formulären (ManageGroupModal.jsx:479,
// eventModal/sizeClasses.js:7). Krav vid 390: 16 +- 1 px från huvudets underkant (linjen) till innehållets första rad. 1280 mäts och skrivs ut.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  const { page, context } = await oppna("skapa", vp);
  try {
    await oppnaSkapaPanel(page, vp.width < 768);
    await page.waitForSelector("[data-skapa-panel]");
    await page.waitForTimeout(200);
    const d = await page.evaluate(() => {
      const kol = document.querySelector("[data-skapa-panel] > div");
      const huvud = kol ? kol.children[0] : null;
      const inne = kol ? kol.children[1] : null;
      const forsta = inne ? inne.firstElementChild : null;
      if (!huvud || !forsta) return null;
      return { huvudBotten: huvud.getBoundingClientRect().bottom, forstaTopp: forsta.getBoundingClientRect().top, linje: getComputedStyle(huvud).borderBottomWidth, text: (forsta.textContent || "").trim().slice(0, 30) };
    });
    if (!d) {
      krav(false, `skapa-panelen ${vp.width}: huvudet eller första raden hittades inte.`);
    } else {
      const luft = d.forstaTopp - d.huvudBotten;
      matt.push(`skapa-panelen ${vp.width} px: ${luft.toFixed(1)} px från huvudets underkant (linje ${d.linje}) till första raden ("${d.text}")`);
      if (vp.width < 768) krav(Math.abs(luft - 16) <= 1, `skapa-panelen ${vp.width}: ${luft.toFixed(1)} px mellan huvudets linje och första raden, väntat 16 (SS py-4). CP 2026-09-30 08:12: "lite luft mellan första raden och headern".`);
    }
  } catch (e) {
    krav(false, `skapa-panelen ${vp.width}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 27. PROFILEN MOT SS ProfileView VID 390 OCH 1280 PX (0.32.1) ══════════════════════════════════════════════════════
// CP 2026-09-30, med en skärmbild av Profil på dator: "Typsnitten på profil är också fel. Storlek / typsnitt". Mätt mot SS `ProfileView.jsx`:
// kolumnen `max-w-2xl` (672 px, :106), varje sektion ett kort med rubriken INUTI (`h3 text-xs font-bold text-[var(--color-accent)] uppercase
// tracking-wider mb-3`, :122 och :242), fältetiketterna `text-[10px] text-[var(--color-text-muted)]` (:245). Förut var OpsProfil 1024 px bred,
// rubrikerna 12/600 utanför korten, Personuppgifter utan kort och etiketterna 14/500.
// Krav: rubrikerna 12 px, 700, versaler, accentfärg och inuti ett kort; etiketterna 10 px och 400; kolumnen högst 672 px vid 1280 och
// ingen horisontell överflödning, inget kort utanför sidans marginal. Golv: minst 2 rubriker och 3 etiketter.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const { page, context } = await oppna("profil", vp);
  const d = await page.evaluate(() => {
    const accent = (() => { const e = document.createElement("span"); e.className = "text-accent"; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
    /** @param {Element} el */
    const kortRunt = (el) => {
      for (let e = el.parentElement, i = 0; e && i < 4; e = e.parentElement, i += 1) {
        const cs = getComputedStyle(e);
        if (parseFloat(cs.borderTopLeftRadius) >= 8 && !/rgba?\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)|transparent/.test(cs.backgroundColor)) return e;
      }
      return null;
    };
    const rubriker = [...document.querySelectorAll("main p, main h2, main h3")].filter((e) => /^(profilbild|personuppgifter)$/i.test((e.textContent || "").trim()));
    const r = rubriker.map((e) => { const cs = getComputedStyle(e); return { text: (e.textContent || "").trim(), fs: cs.fontSize, fw: cs.fontWeight, tt: cs.textTransform, farg: cs.color === accent, iKort: !!kortRunt(e) }; });
    const etiketter = [...document.querySelectorAll("main label")].filter((e) => /^(Namn|Telefon|Stad)$/.test((e.textContent || "").trim()));
    const et = etiketter.map((e) => ({ text: (e.textContent || "").trim(), fs: getComputedStyle(e).fontSize, fw: getComputedStyle(e).fontWeight }));
    const kort = rubriker.map((e) => kortRunt(e)).filter(Boolean).map((k) => { const b = /** @type {Element} */ (k).getBoundingClientRect(); const cs = getComputedStyle(/** @type {Element} */ (k)); return { x: b.left, h: b.right, w: b.width, radie: cs.borderTopLeftRadius, pad: cs.paddingTop }; });
    const falt = document.querySelector("main input");
    const knappar = [...document.querySelectorAll("main button")].filter((b) => /^(Ta bort|Använd initialer)$/.test((b.textContent || "").trim())).map((b) => ({ text: (b.textContent || "").trim(), fs: getComputedStyle(b).fontSize, fw: getComputedStyle(b).fontWeight }));
    const kolumn = (() => { for (let e = rubriker[0] ? rubriker[0].parentElement : null; e && e !== document.body; e = e.parentElement) { if (getComputedStyle(e).maxWidth !== "none") return e.getBoundingClientRect().width; } return null; })();
    return { r, et, kort, kolumn, faltFs: falt ? getComputedStyle(falt).fontSize : null, knappar, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, vw: document.documentElement.clientWidth };
  });
  matt.push(`profil ${vp.width} px: rubriker ${JSON.stringify(d.r)}, etiketter ${JSON.stringify(d.et)}, kort ${JSON.stringify(d.kort)}, kolumn ${d.kolumn} px, fälttext ${d.faltFs}, knappar ${JSON.stringify(d.knappar)}, överflöde ${d.over} px`);
  krav(d.r.length >= 2 && d.et.length >= 3, `profil ${vp.width}: ${d.r.length} rubriker och ${d.et.length} etiketter hittade, väntat minst 2 och 3 (golv).`);
  for (const r of d.r) krav(r.fs === "12px" && r.fw === "600" && r.tt === "uppercase" && r.farg, `profil ${vp.width}: rubriken "${r.text}" är ${r.fs}/${r.fw} ${r.tt}${r.farg ? "" : ", inte accentfärg"}, väntat 12px/600 versaler i accentfärg (rollen sektion; SS har text-xs font-bold, ProfileView.jsx:122, men 0.94.0 tog 700 bort ur vanlig yta: lifehub.app#165 beslut 3a).`);
  for (const r of d.r) krav(r.iKort, `profil ${vp.width}: rubriken "${r.text}" står utanför sitt kort. SS har rubriken inuti kortet (ProfileView.jsx:121-122).`);
  for (const e of d.et) krav(e.fs === "10px" && e.fw === "400", `profil ${vp.width}: etiketten "${e.text}" är ${e.fs}/${e.fw}, väntat 10px/400 (SS text-[10px], ProfileView.jsx:245).`);
  krav(d.over <= 0, `profil ${vp.width}: sidan flödar över ${d.over} px horisontellt.`);
  for (const k of d.kort) krav(k.x >= 15.5 && k.h <= d.vw - 15.5, `profil ${vp.width}: ett kort går från ${k.x} till ${k.h} i en sida på ${d.vw}, utanför marginalen på 16 px.`);
  if (vp.width >= 1024) krav(d.kolumn !== null && d.kolumn <= 672.5, `profil ${vp.width}: kolumnen är ${d.kolumn} px bred, väntat högst 672 (SS max-w-2xl, ProfileView.jsx:106).`);
  if (vp.width >= 1024) for (const k of d.kort) krav(k.w <= 672.5, `profil ${vp.width}: kortet är ${k.w} px brett, väntat högst 672 (SS max-w-2xl, ProfileView.jsx:106).`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `profil-${vp.width}.png`), fullPage: true });
  await context.close();
}

// ══ 28. INSTÄLLNINGSVYN MED TVÅ GRUPPER: KATALOGEN BYTS NÄR GRUPPEN BYTS (0.33.0, #162) ══════════════════════════════
// Väg C (CP 2026-09-28 i #160): katalogerna är gruppens. Vyn får två grupper med OLIKA händelsetyper och en växlare. Mätt vid
// 390 och 1280: (a) listan visar bara den aktiva gruppens kategorier, före och efter bytet; (b) ett utkast som öppnats med
// "Ändra" i den ena gruppen står INTE kvar efter bytet (före 0.33.0 gjorde det, och Spara skrev då den förra gruppens kategori
// in i den nya gruppens katalog); (c) ingen horisontell överflödning. Golv: minst 2 rader per grupp, och utkastet måste ha
// synts före bytet, annars mäter (b) ingenting.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const { page, context } = await oppna("installning-grupper", vp);
  try {
    /** @returns {Promise<{ namn: string[], utkast: string | null, spara: boolean, over: number }>} */
    const las = () =>
      page.evaluate(() => {
        const lista = document.querySelector('[aria-label="Händelsetyper"]');
        const namn = lista ? [...lista.querySelectorAll("li")].map((li) => (li.querySelector("span.font-medium")?.textContent || "").trim()).filter(Boolean) : [];
        const sv = /** @type {HTMLInputElement | null} */ (document.querySelector('input[name="sv"]'));
        const spara = [...document.querySelectorAll("button")].some((b) => (b.textContent || "").trim() === "Spara");
        return { namn, utkast: sv ? sv.value : null, spara, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
    const fore = await las();
    await page.getByRole("button", { name: "Ändra" }).first().click();
    const oppnat = await las();
    await page.getByRole("button", { name: "miranda-ab", exact: true }).click();
    await page.waitForTimeout(100);
    const efter = await las();
    matt.push(`inställningsvyn två grupper ${vp.width} px: cps-ab ${JSON.stringify(fore.namn)}, utkast "${oppnat.utkast}", efter bytet miranda-ab ${JSON.stringify(efter.namn)}, utkast ${efter.utkast === null ? "stängt" : `"${efter.utkast}"`}, Spara ${efter.spara ? "synlig" : "borta"}, överflöde ${efter.over} px`);
    krav(fore.namn.length >= 2 && efter.namn.length >= 2, `inställningsvyn två grupper ${vp.width}: ${fore.namn.length} och ${efter.namn.length} rader, väntat minst 2 per grupp (golv).`);
    krav(oppnat.utkast === "Styrelsemöte", `inställningsvyn två grupper ${vp.width}: utkastet visade "${oppnat.utkast}" före bytet, väntat "Styrelsemöte" (golv: annars mäter bytet ingenting).`);
    krav(fore.namn.every((n) => ["Styrelsemöte", "Deklaration"].includes(n)), `inställningsvyn två grupper ${vp.width}: cps-ab visar ${JSON.stringify(fore.namn)}, en annan grupps kategori syns.`);
    krav(efter.namn.every((n) => ["Turné", "Repetition"].includes(n)), `inställningsvyn två grupper ${vp.width}: efter bytet visar miranda-ab ${JSON.stringify(efter.namn)}, en annan grupps kategori syns.`);
    krav(efter.utkast === null && !efter.spara, `inställningsvyn två grupper ${vp.width}: efter bytet till miranda-ab står cps-ab:s utkast kvar ("${efter.utkast}", Spara ${efter.spara ? "synlig" : "borta"}). Spara skriver då cps-ab:s kategori in i miranda-ab:s katalog.`);
    krav(efter.over <= 0 && fore.over <= 0, `inställningsvyn två grupper ${vp.width}: sidan flödar över ${Math.max(fore.over, efter.over)} px horisontellt.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `installning-grupper-${vp.width}.png`), fullPage: true });
  } catch (e) {
    krav(false, `inställningsvyn två grupper ${vp.width}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 29. MEDDELANDEN MOT SS ChatInboxPanel VID 390 OCH 1280 PX (0.34.0, #182) ══════════════════════════════════════════
// CP 2026-09-30: ett meddelande till en person är PRIVAT och ska finnas i ramverket, med samma yta som SessionStudio. Förebilden är
// SS `ChatInboxPanel.jsx`: på dator listan till vänster (35 procent, minst 220 px, högst 40, `:959`) och samtalet till höger (`:1194`),
// båda kort med rundade hörn och 8 px mellanrum (`sm:gap-2 sm:p-2`, `:957`). På telefon är listan hela sidan och ett valt samtal
// ersätter den (`:880-892`). Krav:
//   (a) 1280: listan 35 till 40 procent av ytan och minst 220 px, samtalsytan bredvid, båda med rundning minst 12 och 8 px mellan;
//       raden: märke 36 px, namn 14 px, tid och etikett 10 px, utdrag 12 px, räknaren i märkets hörn på det privata samtalet.
//   (b) 1280, privat samtal valt: raden "Bara ni två ser det här" syns i huvudet, egna bubblor till höger och andras till vänster,
//       bubblans text 14 px och rundning minst 16 och en bakgrund som skiljer sig från ytan (i det ljusa temat är `raised` samma
//       färg som `surface`, och andras bubblor var osynliga tills montaget visade det), skrivfältet längst ned i samtalsytan.
//   (c) 390: listan är hela bredden och samtalet dolt; efter ett tryck är listan dold, "Tillbaka" syns, och skrivfältet ligger
//       ovanför bottenraden, inom fönstret.
//   (d) Nytt meddelande LÄMNAR ALDRIG MEDDELANDEN (0.63.0, #263). CP 2026-10-06 11:22, med en skärminspelning från LifeHub:
//       "steget med att öppna en liten chattfönster till är lite konstigt", och "Chatten dök upp långt senare...". 0.34.0 till
//       0.62.0 öppnade plusset en skapa-panel som dolde hela vyn, och det mätte den här vakten då (en region, kolumnen högst
//       672 px, knappen Skicka i panelens knapprad). Den mätningen är borttagen; det den mätte är felet. Förebilden är SS
//       `ChatInboxPanel.jsx:1091-1124` och `:477-505`: man väljer en person i inkorgen, och samtalet öppnas bredvid. Krav:
//       - plussets rad leder till läget "nytt" INNE I Meddelanden: regionen "Nytt meddelande" ligger i `[data-ops-meddelanden]`,
//         ingen dialog och ingen skapa-panel (`[data-skapa-panel]`, `[data-skapa-knappar]`) finns, och vid 1280 står listan kvar till vänster med
//         samma bredd som förut (vid 390 ersätter läget listan, och "Tillbaka" syns);
//       - minst två att välja med 44 px träffyta, ingen rad om vem som ser samtalet innan något är valt (0.68.0), och
//         (#1492) inget skrivfält förrän en mottagare är vald;
//       - efter valet ligger skrivfältet längst ned i panelen och inom fönstret ovanför bottenraden, och samtalet öppnas
//         först när man skickar. Efter Skicka står raden i listan och bubblan i tråden UTAN någon `focus`-händelse.
//         Listan står kvar vid 1280 hela vägen.
// Ingen horisontell överflödning någonstans. Golv: minst 2 rader i listan och minst 3 bubblor i samtalet.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const { page, context } = await oppna("meddelanden", vp);
  const namn = `meddelanden ${vp.width}`;
  try {
    await page.waitForSelector("[data-samtalsrad]", { timeout: 4000 });
    await page.waitForTimeout(150);
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const lista = await page.evaluate(() => {
      const yta = /** @type {HTMLElement} */ (document.querySelector("[data-ops-meddelanden]"));
      const l = /** @type {HTMLElement} */ (document.querySelector("[data-samtalslista]"));
      const s = /** @type {HTMLElement} */ (l.nextElementSibling);
      const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
      const rader = [...document.querySelectorAll("[data-samtalsrad]")].map((r) => {
        const marke = r.querySelector("[role=img]");
        const namnEl = r.querySelector(".text-etikett");
        const tid = r.querySelector("[data-tid]");
        const etikett = r.querySelector("[data-slag]");
        const utdrag = r.querySelector(".text-meta");
        const badge = r.querySelector("[data-ops-count-badge]");
        return {
          slag: r.getAttribute("data-samtalsrad"),
          marke: marke ? b(marke).width : null,
          namn: namnEl ? getComputedStyle(namnEl).fontSize + "/" + getComputedStyle(namnEl).fontWeight : null,
          tid: tid ? getComputedStyle(tid).fontSize : null,
          etikett: etikett ? getComputedStyle(etikett).fontSize : null,
          utdrag: utdrag ? getComputedStyle(utdrag).fontSize : null,
          badgeIHorn: badge && marke ? Math.abs(b(badge).right - b(marke).right) < 6 && Math.abs(b(badge).top - b(marke).top) < 6 : false,
        };
      });
      return {
        yta: b(yta).width,
        // ⛔ Dokumentets bredd och inte clientWidth: tokens.css har `scrollbar-gutter: stable`, så rullningslistens plats är alltid reserverad.
        vw: document.documentElement.getBoundingClientRect().width,
        rullar: document.documentElement.scrollHeight - window.innerHeight,
        lista: { x: b(l).left, w: b(l).width, synlig: getComputedStyle(l).display !== "none", radie: parseFloat(getComputedStyle(l).borderTopLeftRadius) },
        samtal: { x: b(s).left, w: b(s).width, synlig: getComputedStyle(s).display !== "none", radie: parseFloat(getComputedStyle(s).borderTopLeftRadius) },
        rader,
      };
    });
    matt.push(`${namn}: listan ${JSON.stringify(lista.lista)}, samtalsytan ${JSON.stringify(lista.samtal)}, ytan ${lista.yta} px, rader ${JSON.stringify(lista.rader)}`);
    krav(lista.rullar <= 0, `${namn}: sidan är ${lista.rullar} px högre än fönstret. Meddelanden fyller fönstret, och listan och samtalet rullar var för sig.`);
    krav(lista.rader.length >= 2, `${namn}: ${lista.rader.length} rader i listan, väntat minst 2 (gruppchatten och det privata samtalet). Golv.`);
    for (const r of lista.rader) {
      krav(r.marke !== null && Math.abs(r.marke - 36) < 0.5, `${namn}: raden (${r.slag}) har märket ${r.marke} px, väntat 36.`);
      krav(r.namn === "14px/500", `${namn}: raden (${r.slag}) har namnet ${r.namn}, väntat 14px/500 (SS text-sm font-medium, :735).`);
      krav(r.tid === "10px" && r.etikett === "10px", `${namn}: raden (${r.slag}) har tiden ${r.tid} och etiketten ${r.etikett}, väntat 10px (ramverkets minsta roll, SS 9px, :738 och :745).`);
      krav(r.utdrag === "12px", `${namn}: raden (${r.slag}) har utdraget ${r.utdrag}, väntat 12px (SS text-xs, :755).`);
    }
    const privat = lista.rader.find((r) => r.slag === "personer");
    krav(!!privat && privat.badgeIHorn, `${namn}: det privata samtalet med två olästa har ${privat ? "ingen räknare i märkets hörn" : "ingen rad"} (SS :727).`);
    if (vp.width >= 1024) {
      const andel = lista.lista.w / lista.yta;
      krav(lista.lista.synlig && lista.samtal.synlig, `${namn}: listan (${lista.lista.synlig}) och samtalsytan (${lista.samtal.synlig}) ska synas samtidigt på dator.`);
      krav(andel >= 0.33 && andel <= 0.41 && lista.lista.w >= 219.5, `${namn}: listan är ${lista.lista.w.toFixed(0)} px, ${(andel * 100).toFixed(1)} procent av ${lista.yta.toFixed(0)}, väntat 35 till 40 procent och minst 220 (SS :959).`);
      krav(lista.lista.radie >= 12 && lista.samtal.radie >= 12, `${namn}: rundningen är ${lista.lista.radie} och ${lista.samtal.radie}, väntat minst 12 (SS rounded-xl).`);
      const glapp = lista.samtal.x - (lista.lista.x + lista.lista.w);
      krav(Math.abs(glapp - 8) < 1, `${namn}: ${glapp.toFixed(1)} px mellan listan och samtalet, väntat 8 (SS sm:gap-2).`);
    } else {
      krav(lista.lista.synlig && !lista.samtal.synlig && lista.lista.w >= lista.vw - 1, `${namn}: listan ska vara hela bredden (${lista.lista.w} av ${lista.vw}) och samtalet dolt (${lista.samtal.synlig ? "synligt" : "dolt"}) på telefon.`);
    }
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `meddelanden-lista-${vp.width}.png`) });

    await page.locator('[data-samtalsrad="personer"]').click();
    await page.waitForSelector("[data-meddelande]", { timeout: 4000 });
    await page.waitForTimeout(150);
    const samtal = await page.evaluate(() => {
      const vy = /** @type {HTMLElement} */ (document.querySelector("[data-ops-samtal]"));
      const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
      const logg = /** @type {HTMLElement} */ (vy.querySelector("[role=log]"));
      const bubblor = [...vy.querySelectorAll("[data-meddelande]")].map((m) => {
        const bubbla = /** @type {HTMLElement} */ (m.querySelector(".rounded-2xl"));
        const cs = getComputedStyle(bubbla);
        return { slag: m.getAttribute("data-meddelande"), v: b(bubbla).left - b(logg).left, h: b(logg).right - b(bubbla).right, fs: cs.fontSize, radie: parseFloat(cs.borderTopLeftRadius), bg: cs.backgroundColor, yta: getComputedStyle(/** @type {Element} */ (vy.closest("section"))).backgroundColor };
      });
      const rad = vy.querySelector("[data-privat-rad]");
      const form = /** @type {HTMLElement} */ (vy.querySelector("form"));
      const lista = /** @type {HTMLElement} */ (document.querySelector("[data-samtalslista]"));
      const tillbaka = [...document.querySelectorAll("button")].find((x) => (x.textContent || "").trim() === "Tillbaka" && getComputedStyle(x).display !== "none");
      // ⛔ (cllp/lifehub.app#1468) På telefon är en öppen chatt en DETALJ: skalets smala rad (`[data-ops-detaljrad]`) bär tillbaka, samtalets namn och
      // samtalets slag som undertitel, och samtalets egen rubrikrad (med `[data-privat-rad]`) ritas inte. Slaget ska synas, nu i den smala raden.
      const detalj = document.querySelector("[data-ops-detaljrad]");
      const detaljUnder = detalj ? detalj.querySelector("[data-ops-detalj-undertitel]") : null;
      const detaljTillbaka = detalj ? /** @type {HTMLElement | null} */ (detalj.querySelector("[data-ops-detalj-tillbaka]")) : null;
      const slagEl = rad || detaljUnder;
      const probe = (/** @type {string} */ hojd) => { const p = document.createElement("div"); p.style.cssText = `position:fixed;visibility:hidden;width:1px;height:${hojd}`; (document.querySelector("[data-ops-detaljlage]") || document.body).appendChild(p); const h = p.getBoundingClientRect().height; p.remove(); return h; };
      return {
        privatRad: slagEl ? (slagEl.textContent || "").trim() : null,
        privatSynlig: slagEl ? b(slagEl).height > 0 : false,
        detalj: detalj ? {
          titel: (detalj.querySelector("[data-ops-detalj-titel]")?.textContent || "").trim(),
          atgarder: detalj.querySelectorAll("[data-ops-detalj-atgard]").length,
          sok: !!detalj.querySelector('[data-ops-detalj-atgard][aria-label="Sök i samtalet"]'),
          tillbakaSynlig: !!detaljTillbaka && b(detaljTillbaka).width > 0,
          egenRad: !!vy.querySelector("[data-privat-rad]"),
        } : null,
        bottenrad: !!document.querySelector("nav[data-ops-bottenrad]") && getComputedStyle(/** @type {Element} */ (document.querySelector("nav[data-ops-bottenrad]"))).display !== "none",
        navH: probe("var(--bottom-nav-h)"),
        safeBotten: probe("var(--safe-bottom, 0px)"),
        bubblor,
        formNederkant: b(form).bottom,
        vyNederkant: b(vy).bottom,
        listaSynlig: getComputedStyle(lista).display !== "none",
        tillbaka: !!tillbaka || !!(detaljTillbaka && b(detaljTillbaka).width > 0),
        vh: window.innerHeight,
      };
    });
    // (cllp/lifehub.app#1468) Ett öppet samtal på telefon är ett detaljläge: ingen bottenrad (0 px), skrivfältet längst ned i fönstret med den säkra ytan.
    // I läget "nytt" nedan finns bottenraden kvar, så där räknas den (`bottenrad`).
    let bottenrad = 0;
    matt.push(`${namn}, privat samtal: rad "${samtal.privatRad}", bubblor ${JSON.stringify(samtal.bubblor)}, skrivfältets nederkant ${samtal.formNederkant} (ytans ${samtal.vyNederkant}, fönstret ${samtal.vh}), listan ${samtal.listaSynlig ? "synlig" : "dold"}, Tillbaka ${samtal.tillbaka ? "synlig" : "saknas"}`);
    krav(samtal.privatRad === "Bara ni två ser det här" && samtal.privatSynlig, `${namn}: samtalets huvud säger "${samtal.privatRad}", väntat "Bara ni två ser det här" synligt (CP:s beslut 1; på telefon i den smala radens undertitel, #1468).`);
    if (vp.width < 768) {
      krav(!!samtal.detalj && samtal.detalj.titel.length > 0 && samtal.detalj.tillbakaSynlig && samtal.detalj.sok && samtal.detalj.atgarder === 2 && !samtal.detalj.egenRad, `${namn}: detaljläget på telefon (#1468): den smala raden ska bära samtalets namn, Tillbaka och två åtgärder (Sök i samtalet, och Chattinfo eller ⋮ Mer, #1742) och samtalets egen rubrikrad ska inte ritas (${JSON.stringify(samtal.detalj)}).`);
      krav(!samtal.bottenrad && samtal.navH === 0, `${namn}: detaljläget på telefon (#1468) ska inte ha någon bottenrad (finns ${samtal.bottenrad}, --bottom-nav-h ${samtal.navH}).`);
    }
    krav(samtal.bubblor.length >= 3, `${namn}: ${samtal.bubblor.length} bubblor, väntat minst 3. Golv.`);
    for (const bu of samtal.bubblor) {
      krav(bu.bg !== bu.yta && !/rgba\(0, 0, 0, 0\)|transparent/.test(bu.bg), `${namn}: bubblan (${bu.slag}) har bakgrunden ${bu.bg} på ytan ${bu.yta}. En bubbla i samma färg som ytan är text utan bubbla (SS --color-chat-bubble-other-bg).`);
      krav(bu.fs === "14px" && bu.radie >= 16, `${namn}: bubblan (${bu.slag}) har ${bu.fs} och rundning ${bu.radie}, väntat 14px och minst 16 (SS rounded-2xl, :145).`);
      if (bu.slag === "eget") krav(bu.h < 16 && bu.v > bu.h, `${namn}: en egen bubbla ligger ${bu.v.toFixed(0)} px från vänster och ${bu.h.toFixed(0)} från höger, väntat till höger.`);
      else krav(bu.v < 60 && bu.h > bu.v, `${namn}: en annans bubbla ligger ${bu.v.toFixed(0)} px från vänster och ${bu.h.toFixed(0)} från höger, väntat till vänster.`);
    }
    krav(Math.abs(samtal.formNederkant - samtal.vyNederkant) < 1.5, `${namn}: skrivfältet slutar ${samtal.formNederkant}, samtalsytan ${samtal.vyNederkant}. Det ska ligga längst ned.`);
    // (#1468) Utan bottenrad: skrivfältet slutar högst vid fönstrets underkant minus den säkra ytan, och på telefon inte långt över den (ingen tom remsa där bottenraden satt).
    krav(samtal.formNederkant <= samtal.vh - samtal.safeBotten + 0.5, `${namn}: skrivfältet slutar ${samtal.formNederkant}, under ${samtal.vh - samtal.safeBotten} (fönstret minus säker yta; ingen bottenrad i detaljläget).`);
    if (vp.width < 768) krav(samtal.formNederkant >= samtal.vh - samtal.safeBotten - 40, `${namn}: skrivfältet slutar ${samtal.formNederkant}, långt över fönstrets underkant ${samtal.vh - samtal.safeBotten}. Utan bottenrad ska det ligga längst ned (#1468).`);
    if (vp.width < 768) krav(!samtal.listaSynlig && samtal.tillbaka, `${namn}: på telefon ska listan döljas (${samtal.listaSynlig ? "synlig" : "dold"}) och Tillbaka synas, i den smala raden (${samtal.tillbaka}).`);
    krav((await over()) <= 0, `${namn}: sidan flödar över ${await over()} px horisontellt.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `meddelanden-samtal-${vp.width}.png`) });

    // (d) Nytt meddelande ur plusset. (cllp/lifehub.app#1476) Textknappen i rubrikraden är borta: "Nytt meddelande" är ett litet runt plus
    // (`[data-nytt-meddelande]`) direkt efter switchen Alla/Olästa, och det är ingången här, på telefon och på dator. (cllp/lifehub.app#1468) På telefon
    // är det öppna samtalet ett detaljläge utan bottenrad, så vi går först tillbaka till listan med den smala radens Tillbaka.
    if (vp.width < 768) {
      await page.locator("[data-ops-detalj-tillbaka]").click();
      await page.waitForSelector("[data-nytt-meddelande]", { timeout: 4000 });
    }
    const plusar = await page.evaluate(() => {
      const p = /** @type {HTMLElement | null} */ (document.querySelector("[data-nytt-meddelande]"));
      const sw = p ? p.previousElementSibling : null;
      const r = p ? p.getBoundingClientRect() : null;
      const sr = sw ? sw.getBoundingClientRect() : null;
      return { antal: document.querySelectorAll("[data-nytt-meddelande]").length, etikett: p ? p.getAttribute("aria-label") : null, rund: p && r ? parseFloat(getComputedStyle(p).borderTopLeftRadius) >= r.height / 2 - 0.5 : false, kvadrat: !!(r && sr && Math.abs(r.width - r.height) < 0.5 && Math.abs(r.height - sr.height) < 1), efterSwitchen: !!(r && sr && Math.abs(r.top - sr.top) < 8 && r.left >= sr.right - 0.5 && r.left - sr.right < 24), textknapp: [...document.querySelectorAll("[data-ops-meddelanden] button")].some((x) => (x.textContent || "").trim() === "Nytt meddelande") };
    });
    matt.push(`${namn}, plusset: ${JSON.stringify(plusar)}`);
    // (#1476, iPhone 2026-12-18) Plusset ska vara lika brett som högt och lika högt som switchen. I Safari blev det en smal pill när bredden räknades ur en utsträckt höjd.
    krav(plusar.antal === 1 && plusar.etikett === "Nytt meddelande" && plusar.rund && plusar.kvadrat && plusar.efterSwitchen && !plusar.textknapp, `${namn}: Nytt meddelande ska vara ett litet runt plus, lika högt som switchen, precis efter den och ingen textknapp i rubrikraden (#1476) (${JSON.stringify(plusar)}).`);
    await page.locator("[data-nytt-meddelande]").click();
    // Läget "nytt" har sin egen rad tillbaka och bottenraden kvar på telefon.
    bottenrad = vp.width < 768 ? 64 : 0;
    const nyttRegion = page.locator("[data-ops-meddelanden]").getByRole("region", { name: "Nytt meddelande" });
    await nyttRegion.waitFor({ timeout: 4000 });
    await page.waitForTimeout(150);
    /** Läget "nytt" eller tråden: var ligger listan, panelen, raden och skrivfältet. */
    const matHoger = () =>
      page.evaluate(() => {
        const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
        const yta = /** @type {HTMLElement} */ (document.querySelector("[data-ops-meddelanden]"));
        const l = /** @type {HTMLElement} */ (document.querySelector("[data-samtalslista]"));
        const h = /** @type {HTMLElement} */ (l.nextElementSibling);
        const form = h.querySelector("form");
        const grupp = h.querySelector("[role=radiogroup]");
        const rad = h.querySelector("[data-privat]");
        const tillbaka = [...h.querySelectorAll("button")].find((x) => (x.textContent || "").trim() === "Tillbaka" && getComputedStyle(x).display !== "none");
        return {
          iMeddelanden: !!yta && yta.contains(h),
          region: h.getAttribute("aria-label"),
          dialoger: document.querySelectorAll("[role=dialog]").length,
          skapaPanel: document.querySelectorAll("[data-skapa-panel], [data-skapa-knappar]").length,
          lista: { synlig: getComputedStyle(l).display !== "none", w: b(l).width, x: b(l).left },
          hoger: { synlig: getComputedStyle(h).display !== "none", x: b(h).left, nederkant: b(h).bottom },
          radio: [...h.querySelectorAll("[role=radio]")].map((r) => b(r).height),
          rad: rad ? (rad.textContent || "").trim() : null,
          ordning: grupp && rad && form ? b(grupp).bottom <= b(rad).top + 0.5 && b(rad).bottom <= b(form).top + 0.5 : false,
          formNederkant: form ? b(form).bottom : null,
          trad: h.querySelector("[data-ops-samtal]")?.getAttribute("data-ops-samtal") ?? null,
          // (#1468) På telefon är tråden en detalj: rubriken står i skalets smala rad (`[data-ops-detalj-titel]`), inte i samtalets egen rubrikrad.
          tradRubrik: h.querySelector("[data-ops-samtal] h3")?.textContent ?? document.querySelector("[data-ops-detaljrad] [data-ops-detalj-titel]")?.textContent ?? null,
          bubblor: [...h.querySelectorAll("[data-meddelande]")].map((m) => (m.textContent || "").trim()),
          rader: [...document.querySelectorAll("[data-samtalsrad]")].map((r) => (r.textContent || "").trim()),
          // (cllp/lifehub.app#1473) På telefon är läget "nytt" en detalj: pilen står i skalets smala rad.
          tillbaka: !!tillbaka || !!document.querySelector("[data-ops-detaljrad] [data-ops-detalj-tillbaka]"),
          bottenradBorta: !!document.querySelector("[data-ops-detaljrad]"),
          vh: window.innerHeight,
        };
      });
    const ny = await matHoger();
    matt.push(`${namn}, Nytt meddelande: ${JSON.stringify(ny)}`);
    krav(ny.iMeddelanden && ny.region === "Nytt meddelande", `${namn}: plussets Nytt meddelande ska öppna läget "nytt" i Meddelanden (region "${ny.region}", i Meddelanden ${ny.iMeddelanden}).`);
    krav(ny.dialoger === 0 && ny.skapaPanel === 0, `${namn}: Nytt meddelande öppnade ${ny.dialoger} dialoger och ${ny.skapaPanel} skapa-paneler, väntat noll av båda (#263).`);
    if (vp.width >= 1024) {
      krav(ny.lista.synlig && Math.abs(ny.lista.w - lista.lista.w) < 1 && ny.hoger.synlig, `${namn}: listan ska stå kvar till vänster med samma bredd (${ny.lista.w} mot ${lista.lista.w}, ${ny.lista.synlig ? "synlig" : "dold"}) och läget "nytt" bredvid (#263).`);
    } else {
      krav(!ny.lista.synlig && ny.hoger.synlig && ny.tillbaka, `${namn}: på telefon ersätter läget "nytt" listan (${ny.lista.synlig ? "synlig" : "dold"}) och "Tillbaka" syns (${ny.tillbaka}).`);
    }
    krav(ny.radio.length >= 2 && ny.radio.every((h) => h >= 43.5), `${namn}: ${ny.radio.length} att välja med höjderna ${JSON.stringify(ny.radio)}, väntat minst 2 och 44 px. Golv.`);
    // ⛔ 0.68.0 (omgranskningen av PR 268, A6): raden följer valet och finns inte innan något är valt. Förut krävdes "Bara ni två
    // ser det här" här, före valet, vilket var fel om "Hela gruppen" som nu står först. Raden efter valet provas i jsdom.
    krav(ny.rad === null, `${namn}: innan något är valt ska ingen rad säga vem som ser samtalet (fick "${ny.rad}").`);
    // (#1492) Inget skrivfält förrän en mottagare är vald.
    krav(ny.formNederkant === null, `${namn}: innan något är valt ska inget skrivfält synas (fick ${ny.formNederkant}).`);
    krav((await over()) <= 0, `${namn}, Nytt meddelande: sidan flödar över ${await over()} px horisontellt.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `nytt-meddelande-${vp.width}.png`) });

    // (#1492) Valet visar skrivfältet. Samtalet öppnas först när man skickar. Cecilia har inget samtal med Anna, så det skapas då.
    const raderFore = ny.rader.length;
    await nyttRegion.getByRole("radio", { name: "Cecilia Berg" }).click();
    await nyttRegion.locator("form").waitFor({ timeout: 4000 });
    await page.waitForTimeout(150);
    const vald = await matHoger();
    matt.push(`${namn}, Cecilia vald: ${JSON.stringify(vald)}`);
    krav(vald.trad === null && vald.formNederkant !== null, `${namn}: valet ska visa skrivfältet och inte öppna tråden än (tråd ${vald.trad}, skrivfält ${vald.formNederkant}).`);
    const nyBotten = vald.bottenradBorta ? 0 : bottenrad;
    krav(Math.abs(vald.formNederkant - vald.hoger.nederkant) < 1.5 && vald.formNederkant <= vald.vh - nyBotten + 0.5, `${namn}: skrivfältet slutar ${vald.formNederkant}, panelen ${vald.hoger.nederkant}, fönstret minus bottenraden ${vald.vh - nyBotten}. Det ska ligga längst ned och synas.`);
    if (vp.width >= 1024) krav(vald.lista.synlig, `${namn}: listan ska stå kvar när mottagaren är vald.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `nytt-vald-${vp.width}.png`) });

    await nyttRegion.locator("textarea").fill("Hej Cecilia, har du sett protokollet?");
    await nyttRegion.locator("form button[type=submit]").click();
    await page.waitForSelector('[data-ops-samtal="personer"]', { timeout: 4000 });
    // ⛔ INGEN focus-HÄNDELSE. Det var den enda vägen som fick raden att synas i 0.60.0 (#263).
    await page.waitForFunction((n) => document.querySelectorAll("[data-samtalsrad]").length > n, raderFore, { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(150);
    const efter = await matHoger();
    matt.push(`${namn}, efter Skicka: ${JSON.stringify(efter)}`);
    krav(efter.rader.length === raderFore + 1 && efter.rader.some((r) => r.includes("Cecilia Berg") && r.includes("protokollet")), `${namn}: efter Skicka ska raden med Cecilia stå i listan utan någon focus-händelse (${raderFore} rader före, ${efter.rader.length} efter).`);
    krav(efter.bubblor.some((t) => t.includes("Hej Cecilia, har du sett protokollet?")), `${namn}: meddelandet ska stå i tråden (${JSON.stringify(efter.bubblor)}).`);
    if (vp.width >= 1024) krav(efter.lista.synlig, `${namn}: listan ska stå kvar efter Skicka.`);
    krav((await over()) <= 0, `${namn}, efter Skicka: sidan flödar över ${await over()} px horisontellt.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `nytt-skickat-${vp.width}.png`) });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 29e. TRÅDAR I GRUPPCHATTEN VID 390 OCH 1280 PX (0.68.0, cllp/lifehub.app#60) ═══════════════════════════════════════════
// CP 2026-10-06: "Vore ju snyggt om gruppen i gruppchatt kan starta en tråd och när som helst blanda in en agent som är med i
// tråden för alla." Tråden öppnas i högerpanelen i stället för chatten. Krav:
//   - i gruppchatten bär meddelandet med en tråd ett märke med antalet ("3 svar"; namnet bara när en person döpt om tråden,
//     annars upprepar det roten som står ovanför, granskningen av PR 268, KAN 9), och minst ett annat meddelande "Svara i
//     tråd"; båda har 44 px träffyta (KAN 6) och ryms i loggens bredd; (0.203.0) märket bär det senaste svaret efter antalet,
//     på en rad som kortas;
//   - vid 1280 syns "Svara i tråd" först när pekaren är på meddelandet (KAN 9), märket alltid; vid 390 syns båda;
//   - ett tryck på märket öppnar tråden (`[data-ops-trad]`) i högerpanelen: raden tillbaka till gruppchatten överst, trådens namn
//     som rubrik, raden "Alla i gruppen ser tråden", rotmeddelandet före svaren, minst 3 svarsbubblor, och skrivfältet längst ned
//     i panelen och inom fönstret ovanför bottenraden;
//   - vid 1280 står listan kvar till vänster med samma bredd som innan tråden öppnades; vid 390 är listan dold och raden
//     tillbaka till gruppchatten är minst 44 px hög;
//   - raden tillbaka leder till gruppchatten igen, och ingen horisontell överflödning någonstans.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const { page, context } = await oppna("meddelanden", vp);
  const namn = `tråd ${vp.width}`;
  try {
    await page.waitForSelector("[data-samtalsrad]", { timeout: 4000 });
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const listbredd = await page.evaluate(() => document.querySelector("[data-samtalslista]")?.getBoundingClientRect().width ?? 0);
    await page.locator('[data-samtalsrad="grupp"]').click();
    await page.waitForSelector('[data-ops-samtal="grupp"] [data-meddelande]', { timeout: 4000 });
    await page.waitForSelector('[data-tradmarke="finns"]', { timeout: 4000 });
    await page.waitForTimeout(150);
    const chatt = await page.evaluate(() => {
      const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
      const logg = /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="grupp"] [role=log]'));
      const marken = [...logg.querySelectorAll("[data-tradmarke]")].map((m) => ({ slag: m.getAttribute("data-tradmarke"), text: (m.textContent || "").trim(), h: b(m).height, opacitet: getComputedStyle(m).opacity, inom: b(m).right <= b(logg).right + 0.5 && b(m).left >= b(logg).left - 0.5 }));
      return { marken };
    });
    matt.push(`${namn}, gruppchatten: ${JSON.stringify(chatt)}`);
    const finns = chatt.marken.filter((m) => m.slag === "finns");
    // ⛔ ÄNDRAT 0.203.0 (CP 2026-11-08): märket bär det senaste svaret efter antalet, "3 svar · Ops-agenten: "Q3: …" · <tid>". Förut väntades exakt "3 svar".
    // Rotens text står fortfarande inte i märket (KAN 9), och märket ryms i loggen (`inom` nedan). Att raden kortas i stället för att brytas bär `truncate`
    // (`trad-senaste-svar.test.jsx`); ett mått på radantalet här hade inte gått att se rött utan ett eget bygge med en bruten rad, och lades därför inte till (regel 4).
    krav(
      finns.length === 1 && /^3 svar · Ops-agenten: "Q3: intäkter 412 000/.test(finns[0].text) && !finns[0].text.includes("sammanfatta budgeten"),
      `${namn}: väntat ett märke "3 svar · Ops-agenten: "Q3: …" · tid" (utan rotens text) på meddelandet med tråden, fick ${JSON.stringify(finns.map((m) => m.text))}.`,
    );
    krav(chatt.marken.some((m) => m.slag === "ny" && m.text === "Svara i tråd"), `${namn}: inget meddelande bär "Svara i tråd".`);
    // ⛔ 0.106.0 (#386 skiva 6): på telefon bor "Svara i tråd" i meddelandets Mer-meny (avsnitt 47 (6)), och knappen under bubblan
    // har ingen höjd där. Märket "3 svar" är innehåll och har sina 44 px på båda bredderna.
    const synligaMarken = vp.width < 768 ? chatt.marken.filter((m) => m.slag !== "ny") : chatt.marken;
    krav(chatt.marken.length >= 2 && synligaMarken.length >= 1 && synligaMarken.every((m) => m.h >= 43.5 && m.inom), `${namn}: märkena ska ha 44 px träffyta och rymmas i loggen (${JSON.stringify(chatt.marken)}). Golv: minst 2.`);
    krav(finns.every((m) => m.opacitet === "1"), `${namn}: märket ska alltid synas (${JSON.stringify(finns.map((m) => m.opacitet))}).`);
    const nya = chatt.marken.filter((m) => m.slag === "ny");
    if (vp.width >= 1024) {
      krav(nya.every((m) => m.opacitet === "0"), `${namn}: "Svara i tråd" ska vara dolt tills pekaren är på meddelandet (${JSON.stringify(nya.map((m) => m.opacitet))}).`);
      await page.locator('[data-ops-samtal="grupp"] [data-meddelande]').filter({ has: page.locator('[data-tradmarke="ny"]') }).first().hover();
      await page.waitForTimeout(250);
      const efterHover = await page.evaluate(() => {
        const rad = [...document.querySelectorAll('[data-ops-samtal="grupp"] [data-meddelande]')].find((r) => r.matches(":hover"));
        const k = rad?.querySelector('[data-tradmarke="ny"]');
        return k ? getComputedStyle(k).opacity : null;
      });
      krav(efterHover === "1", `${namn}: "Svara i tråd" ska synas när pekaren är på meddelandet (opacitet ${efterHover}).`);
    } else {
      krav(nya.every((m) => m.opacitet === "1"), `${namn}: på telefon finns ingen hover, och "Svara i tråd" ska synas (${JSON.stringify(nya.map((m) => m.opacitet))}).`);
    }
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gruppchatt-tradmarke-${vp.width}.png`) });

    await page.locator('[data-tradmarke="finns"]').click();
    await page.waitForSelector("[data-ops-trad] [data-rotmeddelande] [data-meddelande]", { timeout: 4000 });
    await page.waitForFunction(() => document.querySelectorAll("[data-ops-trad] [role=log] > [data-meddelande], [data-ops-trad] [role=log] > div > [data-meddelande]").length >= 4, null, { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(150);
    const trad = await page.evaluate(() => {
      const b = (/** @type {Element} */ e) => e.getBoundingClientRect();
      const vy = /** @type {HTMLElement} */ (document.querySelector("[data-ops-trad]"));
      const panel = /** @type {HTMLElement} */ (vy.closest("section"));
      const lista = /** @type {HTMLElement} */ (document.querySelector("[data-samtalslista]"));
      // ⛔ (cllp/lifehub.app#1473) På telefon är tråden ett detaljläge: tillbaka, namnet och raden om vem som ser tråden står i skalets detaljrad, inte i tråden.
      const detaljrad = document.querySelector("[data-ops-detaljrad]");
      const tillbaka = /** @type {HTMLElement} */ (detaljrad ? detaljrad.querySelector("[data-ops-detalj-tillbaka]") : vy.querySelector("[data-tillbaka-chatten]"));
      const rot = /** @type {HTMLElement} */ (vy.querySelector("[data-rotmeddelande]"));
      const alla = [...vy.querySelectorAll("[data-meddelande]")];
      const svar = alla.filter((m) => !rot.contains(m));
      const form = /** @type {HTMLElement} */ (vy.querySelector("form"));
      return {
        rubrik: (detaljrad ? detaljrad.querySelector("[data-ops-detalj-titel]") : vy.querySelector("[data-tradnamn]"))?.textContent ?? null,
        rad: (detaljrad ? detaljrad.querySelector("[data-ops-detalj-undertitel]") : vy.querySelector("[data-privat-rad]"))?.textContent?.trim() ?? null,
        detalj: Boolean(detaljrad),
        bottenrad: Boolean(document.querySelector("[data-ops-bottenrad]")),
        tillbaka: { text: ((detaljrad ? tillbaka.getAttribute("aria-label") : tillbaka.textContent) || "").trim(), h: b(tillbaka).height, overst: detaljrad ? b(tillbaka).top < 80 : Math.abs(b(tillbaka).top - b(panel).top) < 1.5 },
        rotForeSvar: svar.length > 0 && b(rot).bottom <= b(svar[0]).top + 0.5,
        svar: svar.length,
        formNederkant: b(form).bottom,
        panelNederkant: b(panel).bottom,
        lista: { synlig: getComputedStyle(lista).display !== "none", w: b(lista).width },
        vh: window.innerHeight,
      };
    });
    // På telefon är tråden ett detaljläge utan bottenrad (cllp/lifehub.app#1473), så skrivfältet når fönstrets nederkant.
    const bottenrad = 0;
    if (vp.width < 768) krav(trad.detalj && !trad.bottenrad, `${namn}: tråden ska vara ett detaljläge utan bottenrad på telefon (${JSON.stringify({ detalj: trad.detalj, bottenrad: trad.bottenrad })}).`);
    matt.push(`${namn}, tråden: ${JSON.stringify(trad)}`);
    krav(!!trad.rubrik && trad.rubrik.startsWith("Kan du sammanfatta budgeten"), `${namn}: trådens rubrik är "${trad.rubrik}", väntat namnet ur rotmeddelandet utan @Agent.`);
    krav(trad.rad === "Alla i gruppen ser tråden", `${namn}: raden om vem som ser tråden är "${trad.rad}".`);
    krav(trad.tillbaka.overst && (vp.width < 768 ? trad.tillbaka.text.length > 0 : trad.tillbaka.text.includes("Claes Philip Staiger")), `${namn}: raden tillbaka till gruppchatten ska stå överst (${JSON.stringify(trad.tillbaka)}).`);
    krav(trad.rotForeSvar && trad.svar >= 3, `${namn}: rotmeddelandet ska stå före svaren (${trad.rotForeSvar}), och minst 3 svar (${trad.svar}). Golv.`);
    krav(Math.abs(trad.formNederkant - trad.panelNederkant) < 1.5 && trad.formNederkant <= trad.vh - bottenrad + 0.5, `${namn}: skrivfältet slutar ${trad.formNederkant}, panelen ${trad.panelNederkant}, fönstret minus bottenraden ${trad.vh - bottenrad}.`);
    if (vp.width >= 1024) {
      krav(trad.lista.synlig && Math.abs(trad.lista.w - listbredd) < 1, `${namn}: listan ska stå kvar till vänster med samma bredd (${trad.lista.w} mot ${listbredd}, ${trad.lista.synlig ? "synlig" : "dold"}).`);
    } else {
      krav(!trad.lista.synlig && trad.tillbaka.h >= 43.5, `${namn}: på telefon ska listan vara dold (${trad.lista.synlig ? "synlig" : "dold"}) och raden tillbaka minst 44 px (${trad.tillbaka.h}).`);
    }
    krav((await over()) <= 0, `${namn}: sidan flödar över ${await over()} px horisontellt.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `trad-oppen-${vp.width}.png`) });

    await page.locator(vp.width < 768 ? "[data-ops-detaljrad] [data-ops-detalj-tillbaka]" : "[data-tillbaka-chatten]").click();
    await page.waitForSelector('[data-ops-samtal="grupp"]', { timeout: 4000 });
    krav((await page.locator("[data-ops-trad]").count()) === 0, `${namn}: raden tillbaka ska leda till gruppchatten.`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 29f. GRUPPCHATTEN I EN GRUPP DÄR INGEN HAR SKRIVIT (0.68.0) ══════════════════════════════════════════════════════════
// CP 2026-10-06, i sin grupp med en medlem och agenten: "Hur skriver jag ett meddelande till hela gruppen?" Listan
// visade bara agentsamtalet och Till bara Agent: vyn anropade aldrig `oppnaGrupp`, och avsnitt 29 sår gruppchatten, så det
// syntes inte här. Scenen `meddelanden-ny-grupp` har bara agentsamtalet. Krav, vid 390 och 1280:
//   - gruppchattens rad står ÖVERST med gruppens namn och märket "Grupp", och agentsamtalet under (golv: 2 rader);
//   - vid 1280 heter den valda gruppen i sidopanelen samma sak som gruppchatten (omgranskningen av PR 268, A6);
//   - "Nytt meddelande" visar "Hela gruppen" som första val under Till, med samma färg på märket som gruppchattens rad, och
//     ingen rad om vem som ser samtalet innan något är valt; valet visar skrivfältet, och Skicka öppnar gruppchatten med raden
//     "Alla i gruppen ser det som skrivs här." i det tomma läget om inget skrivits, annars meddelandet;
//   - ett skickat meddelande står i gruppchatten och i radens utdrag; ingen horisontell överflödning.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const { page, context } = await oppna("meddelanden-ny-grupp", vp);
  const namn = `ny grupp ${vp.width}`;
  try {
    await page.waitForSelector("[data-samtalsrad]", { timeout: 4000 });
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const rader = await page.evaluate(() => [...document.querySelectorAll("[data-samtalsrad]")].map((r) => ({ slag: r.getAttribute("data-samtalsrad"), text: (r.textContent || "").trim(), etikett: (r.querySelector("[data-slag]")?.textContent || "").trim() })));
    matt.push(`${namn}, listan: ${JSON.stringify(rader)}`);
    krav(rader.length >= 2 && rader[0].slag === "grupp" && rader[0].text.includes("Claes Philip Staiger AB") && rader[0].etikett === "Grupp", `${namn}: gruppchattens rad ska stå överst med gruppens namn och märket Grupp (${JSON.stringify(rader)}). Golv: 2 rader.`);
    if (vp.width >= 1024) {
      const panel = await page.evaluate(() => document.querySelector('[aria-current="true"][aria-label]')?.getAttribute("aria-label") ?? null);
      const chatt = await page.evaluate(() => document.querySelector('[data-samtalsrad="grupp"] [role=img]')?.getAttribute("aria-label") ?? null);
      matt.push(`${namn}, sidopanelens grupp ${JSON.stringify(panel)}, chattens ${JSON.stringify(chatt)}`);
      krav(panel !== null && panel === chatt, `${namn}: den valda gruppen i sidopanelen (${JSON.stringify(panel)}) ska heta samma sak som gruppchatten (${JSON.stringify(chatt)}).`);
    }
    const farg = (/** @type {string} */ sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).backgroundColor : null; }, sel);
    const radfarg = await farg('[data-samtalsrad="grupp"] [role=img]');
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-grupp-lista-${vp.width}.png`) });

    // (cllp/lifehub.app#1476) Plusset efter switchen, inte en textknapp i rubrikraden.
    await page.locator("[data-ops-meddelanden] [data-nytt-meddelande]").first().click();
    await page.waitForSelector("[data-ops-nytt] [role=radio]", { timeout: 4000 });
    const val = await page.evaluate(() => [...document.querySelectorAll("[data-ops-nytt] [role=radio]")].map((r) => (r.textContent || "").trim()));
    matt.push(`${namn}, Till: ${JSON.stringify(val)}`);
    krav(val[0] === "Hela gruppen" && val.length >= 2, `${namn}: "Hela gruppen" ska stå först under Till (${JSON.stringify(val)}).`);
    const tillfarg = await farg("[data-ops-nytt] [role=radio] [role=img]");
    matt.push(`${namn}, märkets färg: raden ${radfarg}, Till ${tillfarg}`);
    krav(radfarg !== null && radfarg === tillfarg, `${namn}: "Hela gruppen" ska ha gruppchattens märke (raden ${radfarg}, Till ${tillfarg}).`);
    krav((await page.locator("[data-ops-nytt] [data-privat]").count()) === 0, `${namn}: innan något är valt ska ingen rad säga vem som ser samtalet.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-grupp-till-${vp.width}.png`) });
    await page.locator("[data-ops-nytt] [role=radio]").first().click();
    await page.waitForSelector("[data-ops-nytt] form", { timeout: 4000 });
    krav((await page.locator('[data-ops-samtal="grupp"]').count()) === 0, `${namn}: valet av Hela gruppen ska visa skrivfältet och inte öppna gruppchatten än.`);
    await page.locator("[data-ops-nytt] textarea").fill("Hej alla, nu finns gruppchatten.");
    await page.locator("[data-ops-nytt] form button[type=submit]").click();
    await page.waitForSelector('[data-ops-samtal="grupp"] [data-meddelande]', { timeout: 4000 });
    krav((await page.locator('[data-ops-samtal="grupp"] [role=log]', { hasText: "nu finns gruppchatten" }).count()) === 1, `${namn}: meddelandet ska stå i gruppchatten.`);
    krav((await over()) <= 0, `${namn}: sidan flödar över ${await over()} px horisontellt.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-grupp-skrivet-${vp.width}.png`) });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

await chattensNattskiva();

// ══ 30. KALENDERN MOT SS CalView VID 390 OCH 1280 PX (0.36.0, #179 F1) ════════════════════════════════════════════════
// CP 2026-09-29 i #179: "Kolla alla kalender inställningar och funktioner i SessionStudio. [...] Samma vill jag ha i ramverket."
// Förebilderna: SS `CalView.jsx`, `calView/MonthGrid.jsx`, `useCalendarDaySelection.js`, `CalendarDayPeekPopover.jsx`,
// `calendarSpanLayout.js`, `CalendarView.jsx` och `CalendarViewToolbar.jsx`. Scenen `kalender`: idag är onsdag 30 september 2026.
// Krav, varje del för sig:
//   (a) 25 månader, september 2025 till september 2027, och innevarande månad rullad upp under veckodagsraden. Måndag först.
//   (b) Verktygsraden. Från 768 px: Kalendrar, Veckonummer, Typ och status, Sök, Skapa i den ordningen, 32 px. Under 768
//       (0.37.0, CP 2026-09-30 mot SS-appen): Sök, Veckonummer, Typ och status som RENA ikoner till vänster (ingen kant, ingen
//       yta), kalenderpillret med text längst till höger, Skapa inte i raden (plusset finns), och allt med 44 px träffyta.
//   (c) Rutan: rundningen är tokens 12 px (vald 16), en kant. På telefon (0.37.0, SS-appen `DayCell`): siffran centrerad,
//       idag en mörk cirkel på 28 px, märkena prickar och streck i kategorins färg och INGA ikoner i rutan. Från 640 px:
//       idag ett fyllt piller, piller med titel. Det som varit nedtonat.
//   (d) Band från 640 px: flerdagsposten 5-7 oktober är ETT band över tre kolumner, semestern 9-13 oktober två (ett per
//       vecka), heldagen 1 oktober ett band över en kolumn, under dagsiffrorna. På telefon inga band: ett streck i VARJE
//       ruta posten täcker, och inte i rutan före eller efter.
//   (e) Idag-knappen: syns när månaden rullat ur bild, pilen pekar ned när idag ligger under och upp när den ligger över.
//   (f) Veckonummer: av från början, på efter ett tryck, sparat i enhetens minne, och "Välj vecka 41" väljer sju dagar.
//   (g) Dra-markering: ett drag från den 14:e till den 16:e oktober väljer tre dagar, tre piller med var sitt kryss; ett kryss tar bort en.
//   (h) Dagpanelen: på dator en kolumn till höger om rutnätet, 360 px vid 1280. På telefon (0.37.0, CP 2026-09-30 med SS-appens
//       skärmbilder) FLYTER den över rutnätet: ingen egen yta eller kant, rullytan behåller sin höjd, högst 45 procent av ytan.
//       Den valda rutan är mörk med ljus text och rundning 16. Posterna står i EN bubbla med tak 140 px (SS `abEventsScroll`)
//       som rullar invändigt medan kalendern bakom står still, med rubrikerna Grupp och Mina när båda slagen finns. Antalet och
//       skapa-rutan finns, skapa ger de valda dagarna, och lagrens bubbla ritas inte utan innehåll.
//   (i) Kalenderfiltret: Alla kalendrar, gruppens och mina, och knappen Hantera kalendrar (0.37.0; till 0.36.0 en rad om att
//       den kommer); en vald kalender ändrar
//       rutnätet, och snabbtitten (högerklick, eller långtryck på telefon) visar det dolda märkt "Dold".
//   (j) Sök tonar ned dagar utan träff och skriver ut antalet.
//   (l) Veckodagsraden når rullytans kanter, så att inget syns bredvid den när man rullat (lifehub.app#1055).
//   (k) Plats för F6 (0.37.0): den 14 oktober har en ton och två hörnmärken, ritade inom rutan (hörnmärkena högst 6 px utanför,
//       som SS `top: -6, right: -6`), och märkenas ord står i rutans namn.
// Ingen horisontell överflödning. Golv: minst 25 månader, 4 synliga verktyg, 3 bandbitar (dator) eller 8 streck (telefon), 4 märken
// den 12 oktober, 2 hörnmärken och 7 dagar i veckan mätta.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const { page, context } = await oppna("kalender", vp);
  const namn = `kalendern ${vp.width}`;
  const telefon = vp.width < 768;
  try {
    // ⛔ Sektionen och inte rullytan: mot en äldre dist (0.35.0) ska varje del bli röd för sig, inte hela avsnittet avbrytas.
    await page.waitForSelector('section[aria-label="Kalender"]', { timeout: 4000 });
    await page.waitForTimeout(300);
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const b = (/** @type {string} */ v) => page.evaluate((x) => { const e = document.querySelector(x); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, top: r.top, bottom: r.bottom, right: r.right }; }, v);

    // (a) månaderna och rullningen
    try {
      const man = await page.evaluate(() => {
        const rulle = /** @type {HTMLElement} */ (document.querySelector("[data-kalender-rulle]"));
        const rubriker = [...rulle.querySelectorAll("h3")].map((h) => (h.textContent || "").trim().toLowerCase());
        const idag = [...rulle.querySelectorAll("h3")].find((h) => /september 2026/i.test(h.textContent || ""));
        const huvud = /** @type {HTMLElement} */ (rulle.firstElementChild);
        return { rubriker, idagTopp: idag ? idag.getBoundingClientRect().top - rulle.getBoundingClientRect().top - huvud.offsetHeight : null, veckodagar: [...huvud.children].map((c) => (c.textContent || "").trim()) };
      });
      matt.push(`${namn}: ${man.rubriker.length} månader (${man.rubriker[0]} till ${man.rubriker[man.rubriker.length - 1]}), september 2026 ${man.idagTopp} px under veckodagsraden, veckodagarna ${man.veckodagar.join(" ")}`);
      krav(man.rubriker.length >= 25 && man.rubriker[0] === "september 2025" && man.rubriker[24] === "september 2027", `${namn}: månaderna är ${man.rubriker.length} (${man.rubriker[0]} till ${man.rubriker[man.rubriker.length - 1]}), väntat 25, september 2025 till september 2027 (SS monthsBefore = 12, monthsToShow = 12).`);
      krav(man.idagTopp !== null && man.idagTopp >= -1 && man.idagTopp <= 24, `${namn}: september 2026 står ${man.idagTopp} px under veckodagsraden vid öppning, väntat 0 till 24 (rullad till innevarande månad).`);
      krav(man.veckodagar.length === 7 && /^mån/i.test(man.veckodagar[0]), `${namn}: veckodagsraden är ${JSON.stringify(man.veckodagar)}, väntat sju dagar med måndag först.`);
      // ⛔ (l) VECKODAGSRADEN NÅR RULLYTANS KANTER (lifehub.app#1055, CP 2026-12-01 på iPhone). Rullytan klipper vid sin egen kant.
      // Med sidmarginalen på rullytan låg den klistrade raden 4 px innanför, och den valda rutan och hörnbrickorna syntes i remsan
      // bredvid raden när man rullat. Mät glappet mellan radens kanter och rullytans: 0 px på båda sidor.
      const kant = await page.evaluate(() => {
        const rulle = /** @type {HTMLElement} */ (document.querySelector("[data-kalender-rulle]"));
        const huvud = /** @type {HTMLElement} */ (rulle.firstElementChild);
        const r = rulle.getBoundingClientRect();
        const h = huvud.getBoundingClientRect();
        const stil = getComputedStyle(huvud);
        return { vanster: h.left - r.left, hoger: r.right - h.right, klistrad: stil.position, bredd: h.width };
      });
      matt.push(`${namn}: veckodagsraden ${kant.vanster.toFixed(1)} px från rullytans vänstra kant och ${kant.hoger.toFixed(1)} px från den högra (${kant.klistrad})`);
      krav(kant.klistrad === "sticky" && kant.bredd > 0, `${namn} (l): veckodagsraden är inte klistrad (${kant.klistrad}) eller har ingen bredd.`);
      krav(Math.abs(kant.vanster) <= 0.5 && Math.abs(kant.hoger) <= 0.5, `${namn} (l): veckodagsraden står ${kant.vanster.toFixed(1)} px från rullytans vänstra kant och ${kant.hoger.toFixed(1)} px från den högra, väntat 0. I remsan syns rutorna som rullar under raden (lifehub.app#1055).`);

    } catch (e) {
      krav(false, `${namn} (a): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (b) verktygsraden
    try {
      const verktyg = await page.evaluate(() => [...document.querySelectorAll("[data-kalender-verktyg] > button")].map((x) => {
        const r = x.getBoundingClientRect();
        const cs = getComputedStyle(x);
        const svg = x.querySelector("svg");
        return { namn: (x.getAttribute("aria-label") || "").split(":")[0], x: r.x, h: r.height, w: r.width, h2: r.right, syns: cs.display !== "none" && r.width > 0, kant: cs.borderTopColor, kantB: parseFloat(cs.borderTopWidth), bg: cs.backgroundColor, radie: parseFloat(cs.borderTopLeftRadius), text: (x.textContent || "").trim(), ikon: svg ? svg.getBoundingClientRect().width : 0 };
      }));
      const synliga = verktyg.filter((v) => v.syns).sort((p, q) => p.x - q.x);
      matt.push(`${namn}: verktygen ${synliga.map((v) => `${v.namn} ${v.h}x${v.w} kant ${v.kant}/${v.kantB} yta ${v.bg} ikon ${v.ikon}`).join(", ")}`);
      krav(synliga.length >= 4, `${namn}: ${synliga.length} synliga verktyg, väntat minst 4 (golv).`);
      const ordning = synliga.map((v) => v.namn);
      const genom = (/** @type {string} */ c) => /^rgba\([^)]*,\s*0\)$/.test(c) || c === "transparent";
      if (telefon) {
        // "Visa året" efter sök sedan 0.237.0 (cllp/lifehub.app#874, på som förval).
        krav(JSON.stringify(ordning) === JSON.stringify(["Sök i kalendern", "Visa året", "Veckonummer", "Typ och status", "Kalendrar"]), `${namn}: verktygen står ${JSON.stringify(ordning)} från vänster, väntat Sök, Visa året, Veckonummer, Typ och status och sist kalenderpillret (SS-appens rad; Skapa är plusset).`);
        const ikoner = synliga.slice(0, 4);
        krav(ikoner.every((v) => (genom(v.kant) || v.kantB === 0) && genom(v.bg)), `${namn}: ikonerna har kant ${JSON.stringify(ikoner.map((v) => v.kant))} och yta ${JSON.stringify(ikoner.map((v) => v.bg))}, väntat rena ikoner utan ruta (CP 2026-09-30 mot SS-appen).`);
        krav(ikoner.every((v) => v.ikon >= 20), `${namn}: ikonerna är ${JSON.stringify(ikoner.map((v) => v.ikon))} px, väntat minst 20 (SS-appen ritar dem stora, utan ruta).`);
        const pill = synliga[synliga.length - 1];
        const radensHoger = await page.evaluate(() => { const r = document.querySelector("[data-kalender-verktyg]"); return r ? r.getBoundingClientRect().right : 0; });
        krav(!!pill && pill.namn === "Kalendrar" && pill.radie >= pill.h / 2 - 0.5 && /kalend/i.test(pill.text) && !genom(pill.kant) && pill.h2 >= radensHoger - 1, `${namn}: kalenderpillret ${JSON.stringify(pill)}, väntat en kapsel med text och kant som slutar vid radens högerkant ${radensHoger} (SS-appens "Musikkollektive..."-piller).`);
      } else {
        krav(JSON.stringify(ordning) === JSON.stringify(["Kalendrar", "Visa året", "Veckonummer", "Typ och status", "Sök i kalendern", "Skapa"]), `${namn}: verktygens ordning är ${JSON.stringify(ordning)}, väntat Kalendrar, Visa året, Veckonummer, Typ och status, Sök, Skapa (SS CalendarViewToolbar, plus årsvyn sedan 0.237.0).`);
      }
      const vantadH = telefon ? 44 : 32;
      krav(synliga.every((v) => Math.abs(v.h - vantadH) < 0.6), `${namn}: verktygens höjder ${JSON.stringify(synliga.map((v) => v.h))}, väntat ${vantadH} (SS w-8 h-8 från 768 px, 44 px träffyta under).`);
      krav(synliga.every((v) => v.h2 <= vp.width + 0.5), `${namn}: ett verktyg slutar utanför fönstret (${JSON.stringify(synliga.map((v) => v.h2))}).`);

    } catch (e) {
      krav(false, `${namn} (b): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (c) rutan
    try {
      const ruta = await page.evaluate(() => {
        const r = (/** @type {string} */ d) => /** @type {HTMLElement | null} */ (document.querySelector(`[data-cal-day="${d}"]`));
        const idag = r("2026-09-30");
        const forbi = r("2026-09-14");
        const tolfte = r("2026-10-12");
        const vanlig = r("2026-10-15");
        const cs = vanlig ? getComputedStyle(vanlig) : null;
        const siffra = idag ? /** @type {HTMLElement} */ (idag.querySelector("[data-dagnummer]")) : null;
        const syns = (/** @type {Element | null} */ e) => !!e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().height > 0;
        const mitt = (/** @type {Element} */ e) => { const b = e.getBoundingClientRect(); return b.x + b.width / 2; };
        const vs = vanlig ? /** @type {HTMLElement} */ (vanlig.querySelector("[data-dagnummer]")) : null;
        const ljus = (/** @type {string} */ c) => { const m = c.match(/[\d.]+/g); return m ? (0.2126 * +m[0] + 0.7152 * +m[1] + 0.0722 * +m[2]) / 255 : 1; };
        const markeFarg = tolfte ? [...tolfte.querySelectorAll("[data-prick], [data-streck]")].map((x) => ({ id: x.getAttribute("data-prick") || x.getAttribute("data-streck"), slag: x.hasAttribute("data-streck") ? "streck" : "prick", bg: getComputedStyle(x).backgroundColor, w: x.getBoundingClientRect().width, h: x.getBoundingClientRect().height })) : [];
        const ikonerIRutor = [...document.querySelectorAll("[data-cal-day] svg")].filter((x) => !x.closest("[data-hornmarken]") && x.getBoundingClientRect().width > 0).length;
        const siffraRuta = siffra ? siffra.getBoundingClientRect() : null;
        return {
          radie: cs ? parseFloat(cs.borderTopLeftRadius) : 0,
          kant: cs ? parseFloat(cs.borderTopWidth) : 0,
          siffraBg: siffra ? getComputedStyle(siffra).backgroundColor : "",
          siffraLjus: siffra ? ljus(getComputedStyle(siffra).backgroundColor) : 1,
          siffraRadie: siffra ? parseFloat(getComputedStyle(siffra).borderTopLeftRadius) : 0,
          siffraMatt: siffraRuta ? [siffraRuta.width, siffraRuta.height] : null,
          centrerad: vanlig && vs ? Math.abs(mitt(vanlig) - mitt(vs)) : 99,
          // 0.61.0 (#259): siffrans ruta mätt från rutans vänsterkant, och dess bredd (SS dayNumberContainer 28 px först i dayTopRow).
          siffraVanster: vanlig && vs ? vs.getBoundingClientRect().left - vanlig.getBoundingClientRect().left : 99,
          siffraBredd: vs ? vs.getBoundingClientRect().width : 0,
          forbiNedtonad: !!forbi && !!forbi.querySelector('[data-nedtonad="forbi"]'),
          idagNedtonad: !!idag && !!idag.querySelector("[data-nedtonad]"),
          prickar: syns(tolfte && tolfte.querySelector("[data-kalender-marken]")),
          piller: syns(tolfte && tolfte.querySelector("[data-kalender-piller]")),
          pillerText: tolfte ? [...tolfte.querySelectorAll("[data-kalender-piller] > span")].map((x) => (x.textContent || "").trim()) : [],
          markenSpill: tolfte ? (() => { const m = tolfte.querySelector("[data-kalender-marken]"); return m ? m.scrollWidth - m.clientWidth : 0; })() : 0,
          markeFarg,
          ikonerIRutor,
        };
      });
      matt.push(`${namn}: rutan rundning ${ruta.radie}, kant ${ruta.kant}, siffran ${ruta.centrerad.toFixed(1)} px från mitten, idag ${ruta.siffraBg} ${JSON.stringify(ruta.siffraMatt)} rundning ${ruta.siffraRadie}, förbi nedtonad ${ruta.forbiNedtonad}, prickar ${ruta.prickar}, piller ${ruta.piller} ${JSON.stringify(ruta.pillerText)}, märkena den 12:e ${JSON.stringify(ruta.markeFarg)}, ikoner i rutor ${ruta.ikonerIRutor}`);
      krav(Math.abs(ruta.radie - 12) < 0.5 && ruta.kant >= 1, `${namn}: rutan har rundning ${ruta.radie} och kant ${ruta.kant}, väntat 12 (--radius-base, SS-appens radius.md och SS webb rounded-xl) och en kant. CP 2026-09-30: "Rundningen i cellerna är fel."`);
      krav(ruta.forbiNedtonad && !ruta.idagNedtonad, `${namn}: den 14 september är ${ruta.forbiNedtonad ? "" : "inte "}nedtonad och idag ${ruta.idagNedtonad ? "är" : "är inte"} det, väntat det som varit nedtonat och idag inte (SS :413).`);
      if (vp.width < 640) {
        // ⛔ 0.61.0 (#259): INTE CENTRERAD. Till 0.60.0 krävde den här raden en centrerad siffra, med en kommentar som sade att SS centrerar.
        // Mätt i förebild 3 står siffran 5,8 pt vänster om mitten, i en ruta på 28 längst till vänster (`dayTopRow` är flex-start).
        krav(Math.abs(ruta.siffraVanster - 5) <= 0.6 && Math.abs(ruta.siffraBredd - 28) <= 0.6 && ruta.centrerad >= 2, `${namn}: siffrans ruta börjar ${ruta.siffraVanster.toFixed(1)} px in och är ${ruta.siffraBredd.toFixed(1)} px bred, mitten ${ruta.centrerad.toFixed(1)} px från rutans, väntat 5 px in (kant 1 och padding 4), 28 px bred och inte centrerad (SS-appen dayTopRow, dayNumberContainer).`);
        krav(!!ruta.siffraMatt && Math.abs(ruta.siffraMatt[0] - 28) < 0.6 && Math.abs(ruta.siffraMatt[1] - 28) < 0.6 && ruta.siffraRadie >= 13.5 && ruta.siffraLjus < 0.35, `${namn}: idags siffra är ${JSON.stringify(ruta.siffraMatt)} px, rundning ${ruta.siffraRadie}, bakgrund ${ruta.siffraBg}, väntat en mörk cirkel på 28 px (SS-appen todayCircle).`);
        krav(ruta.prickar && !ruta.piller, `${namn}: den 12 oktober visar märken ${ruta.prickar} och piller ${ruta.piller}, väntat märken och inga piller under 640 px (SS sm:hidden).`);
        const prickar = ruta.markeFarg.filter((m) => m.slag === "prick");
        const streck = ruta.markeFarg.filter((m) => m.slag === "streck");
        krav(prickar.length >= 3 && streck.length >= 1, `${namn}: den 12 oktober har ${prickar.length} prickar och ${streck.length} streck, väntat minst 3 prickar (möte, lön, tåg) och ett streck (semestern 9-13 oktober). Golv.`);
        krav(prickar.every((m) => Math.abs(m.w - 6) < 0.6 && Math.abs(m.h - 6) < 0.6) && streck.every((m) => Math.abs(m.w - 10) < 0.6 && Math.abs(m.h - 4) < 0.6), `${namn}: märkenas mått ${JSON.stringify(ruta.markeFarg.map((m) => [m.slag, m.w, m.h]))}, väntat prickar 6x6 och streck 10x4 (SS-appen eventDot, eventDash).`);
        const farger = new Set(ruta.markeFarg.map((m) => m.bg));
        krav(ruta.markeFarg.every((m) => !/^rgba\([^)]*,\s*0\)$/.test(m.bg)) && farger.size >= 3, `${namn}: märkenas färger ${JSON.stringify(ruta.markeFarg.map((m) => [m.id, m.bg]))}, väntat varje märke i sin kategoris färg, minst 3 olika för fyra poster i fyra kategorier (CP 2026-09-30: "prickar och streck istället med rätt färg för kategori").`);
        krav(ruta.ikonerIRutor === 0, `${namn}: ${ruta.ikonerIRutor} ikoner ritas i dagsrutorna, väntat 0 (CP 2026-09-30: SS format rakt av, ikonerna finns i panelens kort och i snabbtitten).`);
      } else {
        krav(!/rgba\(0, 0, 0, 0\)|transparent/.test(ruta.siffraBg) && ruta.siffraRadie >= 8, `${namn}: idags siffra har bakgrunden ${ruta.siffraBg} och rundning ${ruta.siffraRadie}, väntat ett fyllt piller (SS :450).`);
        krav(!ruta.prickar && ruta.piller && ruta.pillerText.includes("Styrelsemöte") && ruta.pillerText.some((t) => t.startsWith("+")), `${namn}: den 12 oktober visar märken ${ruta.prickar} och piller ${JSON.stringify(ruta.pillerText)}, väntat piller med titel och "+N" från 640 px (SS :579).`);
      }
      krav(ruta.markenSpill <= 0, `${namn}: märkesraden spiller ${ruta.markenSpill} px ur rutan.`);

    } catch (e) {
      krav(false, `${namn} (c): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (d) banden (från 640 px) och strecken (telefon)
    try {
      const band = await page.evaluate(() => {
        const bitar = (/** @type {string} */ id) => [...document.querySelectorAll(`[data-bandbit="${id}"]`)].filter((x) => x.getBoundingClientRect().width > 0).map((x) => { const r = x.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
        const cell = (/** @type {string} */ d) => { const e = document.querySelector(`[data-cal-day="${d}"]`); return e ? e.getBoundingClientRect() : null; };
        const siffra = (/** @type {string} */ d) => { const e = document.querySelector(`[data-cal-day="${d}"] [data-dagnummer]`); return e ? e.getBoundingClientRect().bottom : null; };
        const strecket = (/** @type {string} */ id) => [...document.querySelectorAll(`[data-streck="${id}"]`)].filter((x) => x.getBoundingClientRect().width > 0).map((x) => (x.closest("[data-cal-day]") || { getAttribute: () => "" }).getAttribute("data-cal-day"));
        const c5 = cell("2026-10-05"), c7 = cell("2026-10-07");
        return { konferens: bitar("konferens"), semester: bitar("semester"), heldag: bitar("stamma"), c5: c5 && { x: c5.x, r: c5.right }, c7: c7 && { r: c7.right }, siffra5: siffra("2026-10-05"), streckKonferens: strecket("konferens"), streckSemester: strecket("semester") };
      });
      matt.push(`${namn}: band konferens ${JSON.stringify(band.konferens)}, semester ${band.semester.length} bitar, heldag ${JSON.stringify(band.heldag)}, streck konferens ${JSON.stringify(band.streckKonferens)}, semester ${JSON.stringify(band.streckSemester)}`);
      if (vp.width < 640) {
        krav(band.konferens.length + band.semester.length + band.heldag.length === 0, `${namn}: ${band.konferens.length + band.semester.length + band.heldag.length} bandbitar syns, väntat inga band på telefon (SS-appen ritar ett streck per ruta).`);
        krav(JSON.stringify(band.streckKonferens) === JSON.stringify(["2026-10-05", "2026-10-06", "2026-10-07"]), `${namn}: konferensens streck står i ${JSON.stringify(band.streckKonferens)}, väntat den 5, 6 och 7 oktober och inte den 4:e eller 8:e.`);
        krav(JSON.stringify(band.streckSemester) === JSON.stringify(["2026-10-09", "2026-10-10", "2026-10-11", "2026-10-12", "2026-10-13"]), `${namn}: semesterns streck står i ${JSON.stringify(band.streckSemester)}, väntat den 9 till 13 oktober, över veckogränsen.`);
      } else {
        krav(band.konferens.length + band.semester.length + band.heldag.length >= 3, `${namn}: ${band.konferens.length + band.semester.length + band.heldag.length} bandbitar, väntat minst 3 (golv).`);
        // ⛔ 0.106.0 (CP 2026-10-14, "Test går ut över rutans högra kant"): bandets rundade ände ligger 9 px innanför rutans kant, samma
        // kant som pillren (rutans kant 1 och luft 8), och inte på kanten. Till 0.105.0 krävdes här kanten själv (±2 px), vilket var just
        // det som såg ut att rinna ut ur rutan på en post över en enda dag. Avsnitt 48 mäter att inget band ligger över en kant.
        krav(band.konferens.length === 1 && !!band.c5 && !!band.c7 && Math.abs(band.konferens[0].x - (band.c5.x + 9)) < 1.5 && Math.abs(band.konferens[0].x + band.konferens[0].w - (band.c7.r - 9)) < 1.5, `${namn}: konferensen 5-7 oktober är ${band.konferens.length} bitar ${JSON.stringify(band.konferens)}, väntat ETT band från 9 px innanför den 5:ans vänsterkant till 9 px innanför den 7:ans högerkant (${JSON.stringify(band.c5)}, ${JSON.stringify(band.c7)}).`);
        krav(band.semester.length === 2, `${namn}: semestern 9-13 oktober är ${band.semester.length} bitar, väntat 2 (en per vecka, SS getSpanSegmentsForWeekRow).`);
        krav(band.heldag.length === 1, `${namn}: heldagen 1 oktober är ${band.heldag.length} bitar, väntat 1 (heldag ritas som band).`);
        krav(band.konferens.length === 1 && band.siffra5 !== null && band.konferens[0].y >= band.siffra5 - 0.5, `${namn}: bandet börjar på y=${band.konferens[0] && band.konferens[0].y}, siffran slutar ${band.siffra5}: bandet ska ligga under siffran (SS #999).`);
      }

    } catch (e) {
      krav(false, `${namn} (d): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (e) Idag-knappen
    try {
      const idagKnapp = async () => page.evaluate(() => { const x = [...document.querySelectorAll("button")].find((k) => /Idag$/.test((k.textContent || "").trim()) && k.closest("[data-ops-kalender]")); return x ? (x.textContent || "").trim() : null; });
      await page.evaluate(() => { /** @type {HTMLElement} */ (document.querySelector("[data-kalender-rulle]")).scrollTop = 0; });
      await page.waitForTimeout(250);
      const uppe = await idagKnapp();
      // ⛔ 0.37.0: knappen står MITT över rutnätet och är mörk, som SS-appens "Idag"-piller (0.36.0: nere till höger).
      const idagLage = await page.evaluate(() => {
        const k = document.querySelector("[data-idagknapp]");
        const rulle = document.querySelector("[data-kalender-rulle]");
        if (!k || !rulle) return null;
        const a = k.getBoundingClientRect(), r = rulle.getBoundingClientRect();
        const m = getComputedStyle(k).backgroundColor.match(/[\d.]+/g);
        return { fran: Math.abs(a.x + a.width / 2 - (r.x + r.width / 2)), ljus: m ? (0.2126 * +m[0] + 0.7152 * +m[1] + 0.0722 * +m[2]) / 255 : 1 };
      });
      matt.push(`${namn}: Idag-knappen ${JSON.stringify(idagLage)}`);
      krav(!!idagLage && idagLage.fran <= 1 && idagLage.ljus < 0.35, `${namn}: Idag-knappen ${JSON.stringify(idagLage)}, väntat mörk och centrerad över rutnätet (SS-appen; 0.36.0 hade den i hörnet).`);
      await page.evaluate(() => { const r = /** @type {HTMLElement} */ (document.querySelector("[data-kalender-rulle]")); r.scrollTop = r.scrollHeight; });
      await page.waitForTimeout(250);
      const nere = await idagKnapp();
      matt.push(`${namn}: Idag-knappen rullad överst "${uppe}", rullad nederst "${nere}"`);
      krav(uppe === "↓Idag" && nere === "↑Idag", `${namn}: Idag-knappen är "${uppe}" överst och "${nere}" nederst, väntat "↓Idag" och "↑Idag" (pilen pekar mot idag).`);
      await page.getByRole("button", { name: /Idag$/ }).last().click();
      await page.waitForTimeout(700);

    } catch (e) {
      krav(false, `${namn} (e): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (f) veckonummer
    try {
      const fore = await page.evaluate(() => document.querySelectorAll("[data-veckonummer]").length);
      await page.getByRole("button", { name: "Veckonummer" }).click();
      await page.waitForTimeout(150);
      const vecka = await page.evaluate(() => ({ antal: document.querySelectorAll("[data-veckonummer]").length, sparat: /** @type {any} */ (window).__lagring["ops-kalender-veckonummer"] }));
      matt.push(`${namn}: veckonummer före ${fore}, efter ${vecka.antal}, sparat "${vecka.sparat}"`);
      krav(fore === 0 && vecka.antal >= 100 && vecka.sparat === "1", `${namn}: veckonummer ${fore} före och ${vecka.antal} efter, sparat "${vecka.sparat}", väntat 0, minst 100 och "1" (per enhet).`);
      // ⛔ Oktober 2027 har också en vecka 41, så knappen väljs i raden med den 5 oktober 2026.
      await page.locator('[data-veckorad]:has([data-cal-day="2026-10-05"]) [data-veckonummer]').click();
      const v41 = await page.evaluate(() => [...document.querySelectorAll("[data-dagpanel] .rounded-full.animate-svep")].length);
      krav(v41 === 7, `${namn}: "Välj vecka 41" gav ${v41} datumpiller, väntat 7 (5 till 11 oktober).`);
      await page.getByRole("button", { name: /^Stäng/ }).first().click();
      await page.getByRole("button", { name: "Veckonummer" }).click();
      krav(await page.evaluate(() => /** @type {any} */ (window).__lagring["ops-kalender-veckonummer"]) === "0", `${namn}: veckonumren stängdes av men det sparade värdet ändrades inte.`);

    } catch (e) {
      krav(false, `${namn} (f): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (g) dra-markering
    try {
      await page.locator('[data-cal-day="2026-10-14"]').scrollIntoViewIfNeeded();
      const c14 = await b('[data-cal-day="2026-10-14"]');
      const c16 = await b('[data-cal-day="2026-10-16"]');
      if (c14 && c16) {
        await page.mouse.move(c14.x + c14.w / 2, c14.y + c14.h / 2);
        await page.mouse.down();
        await page.mouse.move(c14.x + c14.w / 2 + 6, c14.y + c14.h / 2, { steps: 2 });
        await page.mouse.move(c16.x + c16.w / 2, c16.y + c16.h / 2, { steps: 6 });
        await page.mouse.up();
        await page.waitForTimeout(200);
      }
      const drag = await page.evaluate(() => ({ region: (document.querySelector("[data-dagpanel]") || { getAttribute: () => null }).getAttribute("aria-label"), kryss: document.querySelectorAll('[data-dagpanel] button[aria-label^="Ta bort"]').length }));
      matt.push(`${namn}: drag 14 till 16 oktober gav "${drag.region}" med ${drag.kryss} kryss`);
      krav(drag.region === "Poster för 3 valda dagar" && drag.kryss === 3, `${namn}: draget gav "${drag.region}" med ${drag.kryss} kryss, väntat "Poster för 3 valda dagar" och 3 (SS 12 px tröskel, handleCalRangeSweepSelect).`);
      /*
       * ⛔ bolag-ops#556: pillernas BOXAR får inte överlappa. Kryssens absolutplacerade
       * träffytor får sticka utanför (SS top/right -8), men själva bubblorna ska wrappa
       * och behålla sin bredd (`shrink-0`). Mätt på den visuella ytan utan kryssknappen.
       */
      const overlap = await page.evaluate(() => {
        const piller = [...document.querySelectorAll("[data-datumpiller]")].map((el) => {
          const r = el.getBoundingClientRect();
          return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width };
        });
        let par = 0;
        for (let i = 0; i < piller.length; i += 1) {
          for (let j = i + 1; j < piller.length; j += 1) {
            const a = piller[i];
            const b = piller[j];
            const overlapX = a.l < b.r && a.r > b.l;
            const overlapY = a.t < b.b && a.b > b.t;
            if (overlapX && overlapY) par += 1;
          }
        }
        const smal = piller.filter((p) => p.w < 72).length;
        return { antal: piller.length, par, smal, bredder: piller.map((p) => Math.round(p.w)) };
      });
      matt.push(`${namn}: datumpiller overlap ${JSON.stringify(overlap)}`);
      krav(overlap.antal === 3 && overlap.par === 0 && overlap.smal === 0, `${namn}: datumpiller ${JSON.stringify(overlap)}, väntat 3 utan överlapp och ingen smalare än 72 px (bolag-ops#556).`);
      await page.getByRole("button", { name: "Ta bort 15 oktober" }).click();
      krav((await page.evaluate(() => document.querySelectorAll('[data-dagpanel] button[aria-label^="Ta bort"]').length)) === 2, `${namn}: ett kryss tog inte bort en dag.`);

    } catch (e) {
      krav(false, `${namn} (g): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (h) dagpanelen
    try {
      const rulleFore = await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector("[data-kalender-rulle]")).getBoundingClientRect().height);
      // ⛔ Den 12 oktober läggs till, så att panelen får fler kort än bubblans tak rymmer: annars mäts taket aldrig.
      await page.locator('[data-cal-day="2026-10-12"]').scrollIntoViewIfNeeded();
      // ⛔ 0.37.0: rutan läggs så att dess MITT ligger strax ovanför panelens topp och underkanten under den. Då går den att
      // trycka på (Playwright rullar annars själv en täckt ruta fri, och provet blev grönt utan rättelsen: mätt), men en tredjedel
      // av den täcks av panelen, som i CP:s bild. Utan rullningen efter valet står den kvar så.
      if (telefon) {
        await page.evaluate(() => {
          const r = /** @type {HTMLElement} */ (document.querySelector("[data-kalender-rulle]"));
          const c = /** @type {HTMLElement} */ (document.querySelector('[data-cal-day="2026-10-12"]'));
          const pl = document.querySelector("[data-dagpanel-plats]");
          const grans = pl ? pl.getBoundingClientRect().top : r.getBoundingClientRect().bottom;
          const cr = c.getBoundingClientRect();
          r.scrollTop += cr.top + cr.height * 0.6 - grans;
        });
        await page.waitForTimeout(150);
      }
      await page.locator('[data-cal-day="2026-10-12"]').click();
      await page.waitForTimeout(300);
      const p = await page.evaluate(() => {
        const r = (/** @type {string} */ v) => { const e = document.querySelector(v); if (!e) return null; const x = e.getBoundingClientRect(); return { x: x.x, y: x.y, w: x.width, h: x.height, bottom: x.bottom, right: x.right }; };
        const rulle = /** @type {HTMLElement} */ (document.querySelector("[data-kalender-rulle]"));
        const st = getComputedStyle(rulle);
        const pl = /** @type {HTMLElement | null} */ (document.querySelector("[data-dagpanel-plats]"));
        const sek = /** @type {HTMLElement | null} */ (document.querySelector("[data-dagpanel]"));
        const pr = /** @type {HTMLElement | null} */ (document.querySelector("[data-postrulle]"));
        const vald = /** @type {HTMLElement | null} */ (document.querySelector('[data-cal-day="2026-10-12"]'));
        const ljus = (/** @type {string} */ c) => { const m = c.match(/[\d.]+/g); return m ? (0.2126 * +m[0] + 0.7152 * +m[1] + 0.0722 * +m[2]) / 255 : 1; };
        const vs = vald ? getComputedStyle(vald) : null;
        const vn = vald ? vald.querySelector("[data-dagnummer]") : null;
        return {
          rulle: r("[data-kalender-rulle]"), plats: r("[data-dagpanel-plats]"), nav: r('nav[aria-label="Snabbnavigering"]'), antal: r("[data-dagantal]"),
          skapa: !!document.querySelector('[data-dagpanel] button[aria-label^="Skapa"]'),
          yta: parseFloat(st.getPropertyValue("--fullhojd-botten")) - parseFloat(st.getPropertyValue("--fullhojd-topp")),
          platsYta: pl ? [getComputedStyle(pl).backgroundColor, getComputedStyle(pl).borderTopWidth] : null,
          sekYta: sek ? [getComputedStyle(sek).backgroundColor, getComputedStyle(sek).borderTopWidth] : null,
          bubblor: document.querySelectorAll("[data-postbubbla]").length,
          postrulle: pr ? { ch: pr.clientHeight, sh: pr.scrollHeight } : null,
          rubriker: [...document.querySelectorAll("[data-postrubrik]")].map((x) => x.getAttribute("data-postrubrik")),
          lager: document.querySelectorAll("[data-lagerbubbla]").length,
          vald: vs && vn ? { radie: parseFloat(vs.borderTopLeftRadius), bg: ljus(vs.backgroundColor), text: ljus(getComputedStyle(vn).color) } : null,
        };
      });
      matt.push(`${namn}: rullytan ${JSON.stringify(p.rulle)} (före ${rulleFore}), panelen ${JSON.stringify(p.plats)} yta ${JSON.stringify(p.platsYta)}, bubblan ${JSON.stringify(p.postrulle)}, rubriker ${JSON.stringify(p.rubriker)}, vald ${JSON.stringify(p.vald)}, bottenraden ${p.nav && p.nav.y}, ytan ${p.yta}`);
      krav(!!p.antal && p.skapa, `${namn}: dagpanelen saknar ${p.antal ? "" : "antalet "}${p.skapa ? "" : "skapa-rutan"} (SS CalendarView :302-321).`);
      krav(!!p.vald && Math.abs(p.vald.radie - 16) < 0.5 && p.vald.bg < 0.35 && p.vald.text > 0.6, `${namn}: den valda rutan ${JSON.stringify(p.vald)}, väntat rundning 16 (--radius-lg, SS radius.lg), mörk yta och ljus siffra (CP 2026-09-30 mot SS-appen).`);
      krav(p.bubblor === 1 && !!p.postrulle && p.rubriker.join() === "Grupp,Mina", `${namn}: ${p.bubblor} postbubblor med rubrikerna ${JSON.stringify(p.rubriker)}, väntat EN bubbla med Grupp och Mina (SS-appen, båda slagen finns de valda dagarna).`);
      krav(p.lager === 0, `${namn}: lagrens bubbla ritas (${p.lager}) fast inget lager skickades, väntat ingen (plats för F6, ritas bara med innehåll).`);
      if (p.rulle && p.plats) {
        if (telefon) {
          const genom = (/** @type {string[] | null} */ y) => !!y && (/^rgba\([^)]*,\s*0\)$/.test(y[0]) || y[0] === "transparent") && parseFloat(y[1]) === 0;
          krav(genom(p.platsYta) && genom(p.sekYta), `${namn}: panelens yta ${JSON.stringify(p.platsYta)} och ${JSON.stringify(p.sekYta)}, väntat genomskinlig och utan kant: bubblorna flyter över rutnätet (CP 2026-09-30, SS-appen).`);
          krav(p.plats.y < p.rulle.bottom - 40, `${namn}: panelen börjar ${p.plats.y}, rullytan slutar ${p.rulle.bottom}: panelen ska ligga ÖVER rutnätets nedre del, inte under det (0.36.0 staplade den under).`);
          krav(Math.abs(p.rulle.h - rulleFore) <= 1, `${namn}: rullytan var ${rulleFore} px och är ${p.rulle.h} med panelen öppen, väntat samma: panelen flyter och tar ingen plats från rutnätet.`);
          // ⛔ 0.37.0 (CP 2026-09-30, SS-appen, `ss-dagpanel-en-dag-390-cp.png`): den valda veckan rullas upp OVANFÖR panelen. Före
          // rättelsen hamnade den valda rutan under chipraden. Rullningen är mjuk, så vi väntar in den. Mäts mot panelens toppkant.
          await page.waitForTimeout(900);
          const ovan = await page.evaluate(() => {
            const v = document.querySelector('[data-cal-day="2026-10-12"]');
            const pl = document.querySelector("[data-dagpanel-plats]");
            if (!v || !pl) return null;
            return { rutansUnderkant: v.getBoundingClientRect().bottom, rutansTopp: v.getBoundingClientRect().top, panelensTopp: pl.getBoundingClientRect().top };
          });
          matt.push(`${namn}: vald ruta ${JSON.stringify(ovan)}`);
          krav(!!ovan && ovan.rutansUnderkant <= ovan.panelensTopp + 0.5 && ovan.rutansTopp >= 0, `${namn}: den valda rutans underkant är ${ovan && ovan.rutansUnderkant} och panelens topp ${ovan && ovan.panelensTopp}, väntat rutan helt ovanför panelen (SS-appen rullar den valda veckan upp ovanför panelen).`);
          krav(p.plats.h <= p.yta * 0.75 + 1.5, `${namn}: panelen är ${p.plats.h} px, taket är 75 procent av ${p.yta} = ${(p.yta * 0.75).toFixed(0)} (0.53.0, var 45).`);
          krav(!!p.postrulle && p.postrulle.ch <= 140.5 && p.postrulle.sh > p.postrulle.ch, `${namn}: bubblans rullyta ${JSON.stringify(p.postrulle)}, väntat högst 140 px hög och rullbar (SS abEventsScroll maxHeight 140). Golv: fyra poster ska inte rymmas.`);
          // ⛔ 0.37.1: SLAGETS IKON STÅR FÖRE TITELN PÅ BUBBLANS RAD. 0.37.0 lovade den i sin CHANGELOG men ritade den aldrig här
          // (CP 2026-09-30: "Jag gillar ikonerna för typerna hos oss"). Mäts i den byggda appen: en svg i raden för Styrelsemöte,
          // den står till vänster om titeln på samma rad, titeln är hel (inte trunkerad) och raden sticker inte ut ur bubblan.
          const ikonrad = await page.evaluate(() => {
            const rad = [...document.querySelectorAll("[data-postbubbla] [data-postrad]")].find((x) => (x.textContent || "").includes("Styrelsemöte"));
            if (!rad) return null;
            const ikon = rad.querySelector("[data-postikon]");
            const svg = ikon ? ikon.querySelector("svg") : null;
            const titel = [...rad.querySelectorAll("span")].find((x) => (x.textContent || "").trim() === "Styrelsemöte" && !x.querySelector("svg"));
            if (!ikon || !svg || !titel) return { svg: !!svg, titel: !!titel };
            const i = ikon.getBoundingClientRect();
            const t = titel.getBoundingClientRect();
            const bub = /** @type {Element} */ (document.querySelector("[data-postbubbla]")).getBoundingClientRect();
            return { svg: true, titel: true, ikonB: i.width, ikonH: i.height, ikonRight: i.right, titelLeft: t.left, titelRight: t.right, titelH: t.height, ikonMittY: i.top + i.height / 2, titelTopp: t.top, titelBotten: t.bottom, trunkerad: /** @type {HTMLElement} */ (titel).scrollWidth > /** @type {HTMLElement} */ (titel).clientWidth + 1, bubblaRight: bub.right, dolt: ikon.getAttribute("aria-hidden") };
          });
          if (bildmapp) await page.locator("[data-postbubbla]").screenshot({ path: path.join(bildmapp, `kalender-bubbla-ikon-${vp.width}.png`) });
          matt.push(`${namn}: bubblans rad Styrelsemöte med ikon ${JSON.stringify(ikonrad)}`);
          krav(!!ikonrad && ikonrad.svg === true && ikonrad.titel === true, `${namn}: bubblans rad för Styrelsemöte har ${ikonrad && ikonrad.svg ? "" : "ingen ikon (svg) "}${ikonrad && ikonrad.titel ? "" : "ingen titel"} (${JSON.stringify(ikonrad)}), väntat slagets ikon före titeln (CP 2026-09-30: "Jag gillar ikonerna för typerna hos oss").`);
          if (ikonrad && ikonrad.svg && ikonrad.titel) {
            // ⛔ 0.327.0 (lifehub.app#1346): ikonen står mitt för titeln och meta-raden (`OpsListrad`), alltså högst en meta-rad (16 px) under titelns underkant.
            krav(ikonrad.ikonRight <= ikonrad.titelLeft + 0.5 && ikonrad.ikonMittY >= ikonrad.titelTopp - 0.5 && ikonrad.ikonMittY <= ikonrad.titelBotten + 16.5, `${namn}: ikonen slutar ${ikonrad.ikonRight} och titeln börjar ${ikonrad.titelLeft}, ikonens mitt ${ikonrad.ikonMittY} mot titelns ${ikonrad.titelTopp} till ${ikonrad.titelBotten}, väntat ikonen till vänster om titeln på samma rad.`);
            krav(!ikonrad.trunkerad && ikonrad.titelH <= 26 && ikonrad.titelRight <= ikonrad.bubblaRight + 0.5 && ikonrad.ikonB >= 12 && ikonrad.ikonB <= 20 && ikonrad.dolt === "true", `${namn}: titeln är ${ikonrad.titelH} px hög, trunkerad ${ikonrad.trunkerad}, slutar ${ikonrad.titelRight} (bubblan ${ikonrad.bubblaRight}), ikonen ${ikonrad.ikonB} px bred och aria-hidden ${ikonrad.dolt}, väntat en rad utan trunkering, ikon 12 till 20 px och dold för läsaren.`);
          }
          // Bubblan rullar, kalendern bakom står still.
          // ⛔ "Sidan bakom" är varje rullyta utom bubblan: kalenderns rulle, dagpanelens plats och dokumentet. Bara rullen hade
          // missat en kedja till dokumentet, eftersom rullen inte är bubblans förälder.
          const rullat = () => page.evaluate(() => [...document.querySelectorAll("*")].filter((x) => !x.hasAttribute("data-postrulle")).reduce((n, x) => n + x.scrollTop, 0) + scrollY);
          const fore = await rullat();
          const pb = await b("[data-postrulle]");
          if (pb) {
            await page.mouse.move(pb.x + pb.w / 2, pb.y + pb.h / 2);
            for (let i = 0; i < 4; i += 1) { await page.mouse.wheel(0, 200); await page.waitForTimeout(80); }
            await page.waitForTimeout(250);
          }
          const efter = { kal: await rullat(), bubbla: await page.evaluate(() => (/** @type {HTMLElement | null} */ (document.querySelector("[data-postrulle]")) || { scrollTop: 0 }).scrollTop) };
          matt.push(`${namn}: hjulet i bubblan: bubblan ${efter.bubbla} px, övriga rullytor ${fore} till ${efter.kal}`);
          krav(efter.bubbla > 0 && Math.abs(efter.kal - fore) < 1, `${namn}: efter hjulet i bubblan rullade bubblan ${efter.bubbla} px och sidan bakom (alla andra rullytor) från ${fore} till ${efter.kal}, väntat att bara bubblan rullar (overscroll-contain).`);
          if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalender-bubbla-${vp.width}.png`) });
        } else {
          krav(p.plats.x >= p.rulle.right - 0.5 && Math.abs(p.plats.w - 360) < 1, `${namn}: panelen ${JSON.stringify(p.plats)} ska vara en kolumn på 360 px till höger om rutnätet (${p.rulle.right}).`);
        }
      }
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalender-panel-${vp.width}.png`) });
      if (telefon) {
        // ⛔ 0.53.0 (CP 2026-10-04, skärmbild från telefonen): "När datum bubblorna i kalendern blir två rader så får det inte
        // plats i den allokerade rutan, storleken måste anpassas till vad som är i." Med tre valda dagar bryter pillren rad
        // vid 390 px. Golvet är just det, två rader; utan det mäter kravet en panel som aldrig behövde växa.
        const vaxer = await page.evaluate(() => {
          const pl = /** @type {HTMLElement | null} */ (document.querySelector("[data-dagpanel-plats]"));
          const rad = document.querySelector("[data-datumpiller-rad]");
          const rader = rad ? new Set([...rad.children].map((c) => Math.round(c.getBoundingClientRect().top))).size : 0;
          // Krysset får inte täcka datumet: textens högerkant mot märkets vänsterkant, för varje piller.
          const tacker = [...document.querySelectorAll("[data-datumpiller]")].map((pill) => {
            const t = [...pill.childNodes].find((n) => n.nodeType === 3);
            const m = pill.querySelector("button > span");
            if (!t || !m) return null;
            const r = document.createRange();
            r.selectNodeContents(t);
            return Math.round(r.getBoundingClientRect().right - m.getBoundingClientRect().left);
          });
          return pl ? { rader, ch: pl.clientHeight, sh: pl.scrollHeight, tacker } : null;
        });
        matt.push(`${namn}: dagpanelen med tre dagar ${JSON.stringify(vaxer)}`);
        if (vaxer && vaxer.rader >= 2) {
          krav(vaxer.tacker.length >= 3 && vaxer.tacker.every((x) => x !== null && x <= 0), `${namn}: krysset täcker datumet i pillren, textens högerkant minus märkets vänsterkant ${JSON.stringify(vaxer.tacker)} px, väntat högst 0 i alla tre (CP:s skärmbild 2026-10-04, "12 oktobe").`);
          krav(vaxer.sh <= vaxer.ch + 1, `${namn}: dagpanelen rullar invändigt (${vaxer.sh} px innehåll i ${vaxer.ch} px) med ${vaxer.rader} rader datumpiller, väntat att den växer med sitt innehåll (CP 2026-10-04).`);
        } else if (vp.width <= 400) {
          krav(false, `${namn}: datumpillren bröt inte rad (${JSON.stringify(vaxer)}), så kravet att panelen växer mäter ingenting här. Golvet är två rader vid 390 px.`);
        }
      }
      await page.locator('[data-dagpanel] button[aria-label^="Skapa"]').click();
      const skapat = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__skapat.at(-1)));
      krav(skapat === JSON.stringify(["2026-10-12", "2026-10-14", "2026-10-16"]), `${namn}: skapa-rutan gav ${skapat}, väntat de valda dagarna ["2026-10-12","2026-10-14","2026-10-16"].`);
      await page.getByRole("button", { name: /^Stäng 3 dagar/ }).click();

    } catch (e) {
      krav(false, `${namn} (h): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (i) kalenderfiltret och snabbtitten
    try {
      await page.getByRole("button", { name: /^Kalendrar:/ }).click();
      const meny = await page.evaluate(() => (document.querySelector("[data-radix-popper-content-wrapper]") || { textContent: "" }).textContent || "");
      // ⛔ 0.37.0 (#179 F2): raden "Hantera kalendrar kommer i nästa steg" är ersatt av en knapp. Att den öppnar hanteringen
      // mäts i avsnitt 31 (g), här bara att den står i menyn och att löftet om nästa steg är borta.
      const hanteraKnapp = await page.evaluate(() => [...document.querySelectorAll("[data-radix-popper-content-wrapper] button")].some((b) => (b.textContent || "").trim() === "Hantera kalendrar"));
      // ⛔ 0.325.0 (cllp/lifehub.app#1342): rubriken Kalendrar med Visa alla i stället för raden Alla kalendrar, och sektionerna heter Gruppens och Mina.
      krav(/Visa alla/.test(meny) && !/Alla kalendrar/.test(meny) && /Gruppens/.test(meny) && /Styrelsen/.test(meny) && /Mina/.test(meny) && /Privat/.test(meny) && hanteraKnapp && !/kommer i nästa steg/.test(meny), `${namn}: kalendermenyn säger "${meny.slice(0, 160)}" (knappen Hantera kalendrar ${hanteraKnapp ? "finns" : "saknas"}), väntat Visa alla, gruppens (Styrelsen), mina (Privat) och knappen Hantera kalendrar, utan "kommer i nästa steg".`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalender-kalendrar-${vp.width}.png`) });
      // ⛔ 0.134.0 (cllp/lifehub.app#402): ett tryck på en rad slår AV kalendern (en växel), och betydde förut "visa bara denna". "Bara Styrelsen" är nu Resor och Privat avslagna.
      // Raden är en ruta (0.325.0, `role="checkbox"`; 0.225.0 till 0.322.0 en `ValRad`, förut en `OpsSwitch` med dold ruta): trycket går på radens knapp.
      await page.locator('[data-radix-popper-content-wrapper] [data-kalenderrad] [role="checkbox"]', { hasText: "Resor" }).click();
      await page.locator('[data-radix-popper-content-wrapper] [data-kalenderrad] [role="checkbox"]', { hasText: "Privat" }).click();
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
      const tolv = await page.evaluate(() => (document.querySelector('[data-cal-day="2026-10-12"]') || { getAttribute: () => "" }).getAttribute("aria-label"));
      krav(tolv === "12, 2 poster", `${namn}: med Resor och Privat avslagna heter den 12 oktober "${tolv}", väntat "12, 2 poster" (tåget i Resor och semestern i Privat dolda).`);
      const cell12 = await b('[data-cal-day="2026-10-12"]');
      if (cell12) {
        if (telefon) {
          await page.mouse.move(cell12.x + cell12.w / 2, cell12.y + 12);
          await page.mouse.down();
          await page.waitForTimeout(600);
          await page.mouse.up();
        } else {
          await page.mouse.click(cell12.x + cell12.w / 2, cell12.y + 12, { button: "right" });
        }
        await page.waitForTimeout(150);
      }
      const titt = await page.evaluate(() => {
        const t = document.querySelector("[data-snabbtitt]");
        if (!t) return null;
        const r = t.getBoundingClientRect();
        return { rader: [...t.querySelectorAll("[data-titt-rad]")].map((x) => x.getAttribute("data-titt-rad")), dold: /Dold/.test(t.textContent || ""), inom: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, urval: !!document.querySelector("[data-dagpanel]") };
      });
      matt.push(`${namn}: snabbtitten ${JSON.stringify(titt)}`);
      krav(!!titt && titt.rader.length === 4 && titt.rader.filter((r) => r === "dold").length === 2 && titt.dold && titt.inom, `${namn}: snabbtitten ${JSON.stringify(titt)}, väntat fyra rader varav två märkta Dold, inom fönstret (SS CalendarDayPeekPopover).`);
      krav(!!titt && !titt.urval, `${namn}: snabbtitten ändrade urvalet (en dagpanel öppnades).`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalender-snabbtitt-${vp.width}.png`) });
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: /^Kalendrar:/ }).click();
      await page.locator("[data-radix-popper-content-wrapper] [data-visa-alla]").click();
      await page.keyboard.press("Escape");

    } catch (e) {
      krav(false, `${namn} (i): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (j) sök
    try {
      await page.getByRole("button", { name: "Sök i kalendern" }).click();
      await page.getByRole("searchbox", { name: "Sök i kalendern" }).fill("visby");
      await page.waitForTimeout(150);
      const sok = await page.evaluate(() => ({ miss: document.querySelectorAll('[data-nedtonad="sok"]').length, traff: [...document.querySelectorAll("[data-cal-day]")].filter((d) => !d.querySelector("[data-nedtonad]")).length, antal: (document.querySelector("[data-sok-antal]") || { textContent: "" }).textContent }));
      matt.push(`${namn}: sökningen "visby" ${JSON.stringify(sok)}`);
      krav(sok.traff === 3 && sok.miss >= 700 && sok.antal === "3 dagar", `${namn}: sökningen gav ${JSON.stringify(sok)}, väntat 3 dagar utan nedtoning (5-7 oktober), resten nedtonade, och "3 dagar" utskrivet.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalender-sok-${vp.width}.png`) });

    } catch (e) {
      krav(false, `${namn} (j): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }

    // (k) plats för F6: ton och hörnmärken den 14 oktober
    try {
      await page.locator('[data-cal-day="2026-10-14"]').scrollIntoViewIfNeeded();
      const d = await page.evaluate(() => {
        const c = /** @type {HTMLElement | null} */ (document.querySelector('[data-cal-day="2026-10-14"]'));
        if (!c) return null;
        const r = c.getBoundingClientRect();
        const ton = c.querySelector("[data-dagton]");
        return {
          namn: c.getAttribute("aria-label"),
          ton: ton ? getComputedStyle(ton).backgroundColor : null,
          // 0.61.0 (#259): hörnbrickorna under 640 px, raden bredvid siffran från 640 px. Bara de som syns räknas.
          marken: [...c.querySelectorAll("[data-hornmarke], [data-indikator]")].filter((m) => m.getBoundingClientRect().width > 0).map((m) => { const x = m.getBoundingClientRect(); return { id: m.getAttribute("data-hornmarke") || m.getAttribute("data-indikator"), topp: x.top - r.top, hoger: x.right - r.right, vanster: x.left - r.left, botten: x.bottom - r.bottom, w: x.width }; }),
        };
      });
      matt.push(`${namn}: den 14 oktober ${JSON.stringify(d)}`);
      krav(!!d && d.marken.length === 2, `${namn}: den 14 oktober har ${d ? d.marken.length : 0} hörnmärken, väntat 2 (golv).`);
      krav(!!d && !!d.ton && !/^rgba\([^)]*,\s*0\)$/.test(d.ton), `${namn}: den 14 oktober har tonen ${d && d.ton}, väntat en synlig ton (SS lagrets tint).`);
      // ⛔ 0.61.0 (#259): brickorna sitter 4 px utanför kanten (SS `top:-9` räknat från innehållsrutan, mätt i förebild 3), och
      // lagerbrickan 4 px högre. Avsnitt 41 mäter geometrin i detalj; här bara att de håller sig i hörnet.
      krav(!!d && d.marken.every((m) => (telefon ? m.topp >= -8.5 && m.hoger <= 4.5 : m.topp >= 0 && m.hoger <= 0) && m.vanster >= 0 && m.botten <= 0), `${namn}: märkena ${JSON.stringify(d && d.marken)}, väntat ${telefon ? "i rutans övre högra hörn, högst 4 px utanför högerkanten och 8 över (SS-appen, förebild 3)" : "inom rutan, i raden bredvid siffran (SS webb)"}.`);
      krav(!!d && /2 borta/.test(d.namn || "") && /1 lager/.test(d.namn || ""), `${namn}: rutans namn är "${d && d.namn}", väntat att märkenas ord (2 borta, 1 lager) läses upp.`);
    } catch (e) {
      krav(false, `${namn} (k): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }

    krav((await over()) <= 0, `${namn}: sidan flödar över ${await over()} px horisontellt.`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 31. HANTERA KALENDRAR MOT SS PersonalCalendarsInlineSection VID 390 OCH 1280 PX (0.37.0, #179 F2) ═══════════════════
// CP 2026-09-29 i #179: "Vidare kunna skapa olika kalendrar". Förebilden är SS `components/PersonalCalendarsInlineSection.jsx` i
// kalenderhubben: ett kort per sektion, rubrik och hjälptext, en rad per kalender med märke, namn och "Förvald" under, och
// "+ Ny kalender" som fäller ut redigeraren med namn, färg, ikon, Förvald och två lika breda knappar. Scenen `kalendrar`.
// Krav, varje del för sig:
//   (a) Två kort, gruppens och mina, med rundning minst 12 och en kant; en rad per valbar kalender med märket 24 px,
//       knapparna 44 px under 768 och 32 från, allt inom kortet.
//   (b) "Förvald" under den förvalda i båda korten, och arkiverade under en egen rubrik.
//   (c) Ny kalender: redigeraren har namn, sex färger, åtta ikoner och Förvald; Skapa är avstängd utan namn; Avbryt och Skapa
//       är lika breda; efter Skapa står den nya kalendern i listan och sparningen fick id ur namnet.
//   (d) Flytta upp: Resor står först efteråt, och sparningen fick två rader.
//   (e) Arkivera: kalendern försvinner ur listan och räknas under Arkiverade.
//   (f) Ingen horisontell överflödning.
//   (g) I kalendern (scenen `kalender`) öppnar "Hantera kalendrar" hanteringen.
// Golv: minst 4 valbara rader, 6 färger och 8 ikoner mätta.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const namn = `hantera kalendrar ${vp.width}`;
  const telefon = vp.width < 768;
  const { page, context } = await oppna("kalendrar", vp);
  try {
    await page.waitForSelector("[data-ops-kalendrar]", { timeout: 4000 });
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    // (a)
    try {
      const a = await page.evaluate(() => {
        const kort = [...document.querySelectorAll("[data-kalendersektion]")].map((k) => {
          const cs = getComputedStyle(k);
          const r = k.getBoundingClientRect();
          const rader = [...k.querySelectorAll("[data-kalenderrad]")].map((rad) => {
            const rr = rad.getBoundingClientRect();
            const marke = /** @type {HTMLElement} */ (rad.firstElementChild).getBoundingClientRect();
            const knappar = [...rad.querySelectorAll("button")].map((b) => { const br = b.getBoundingClientRect(); return { h: br.height, w: br.width, hoger: br.right, topp: br.top }; });
            const namnEl = /** @type {HTMLElement} */ (rad.querySelector(".truncate"));
            return { marke: Math.round(marke.width), knappar, hoger: rr.right, namnHelt: namnEl.scrollWidth <= namnEl.clientWidth, namnBotten: namnEl.getBoundingClientRect().bottom };
          });
          return { slag: k.getAttribute("data-kalendersektion"), rubrik: (k.querySelector("h3") || { textContent: "" }).textContent, radie: parseFloat(cs.borderTopLeftRadius), kant: parseFloat(cs.borderTopWidth), hoger: r.right, rader };
        });
        return kort;
      });
      const rader = a.flatMap((k) => k.rader);
      matt.push(`${namn}: korten ${a.map((k) => `${k.rubrik} (${k.rader.length} rader, rundning ${k.radie}, kant ${k.kant})`).join(", ")}, knapparna ${JSON.stringify([...new Set(rader.flatMap((r) => r.knappar.map((b) => b.h)))])}`);
      krav(a.length === 2 && a[0].slag === "grupp" && a[1].slag === "mina", `${namn}: korten är ${JSON.stringify(a.map((k) => k.slag))}, väntat gruppens och sedan mina.`);
      krav(rader.length >= 4, `${namn}: ${rader.length} valbara rader, väntat minst 4 (golv).`);
      krav(a.every((k) => k.radie >= 12 && k.kant >= 1), `${namn}: korten har rundning ${a.map((k) => k.radie)} och kant ${a.map((k) => k.kant)}, väntat minst 12 och en kant (SS rounded border p-5).`);
      krav(rader.every((r) => r.marke === 24), `${namn}: märkena är ${JSON.stringify(rader.map((r) => r.marke))} px, väntat 24 (SS CalendarMark sizePx={24}).`);
      const vantad = telefon ? 44 : 32;
      krav(rader.every((r) => r.knappar.length === 4 && r.knappar.every((b) => Math.abs(b.h - vantad) < 0.6)), `${namn}: radernas knappar ${JSON.stringify(rader.map((r) => r.knappar.map((b) => b.h)))}, väntat fyra per rad på ${vantad} px.`);
      krav(a.every((k) => k.rader.every((r) => r.hoger <= k.hoger + 0.5 && r.knappar.every((b) => b.hoger <= r.hoger + 0.5))), `${namn}: en rad eller knapp slutar utanför sitt kort.`);
      // ⛔ cllp/lifehub.app#1712: PÅ TELEFON STÅR KNAPPARNA PÅ EN EGEN RAD UNDER NAMNET. Fyra knappar bredvid kortade namnet till "Styrels…". Från 768 px står de bredvid.
      krav(rader.every((r) => r.namnHelt && r.knappar.every((b) => (telefon ? b.topp >= r.namnBotten - 0.5 : b.topp < r.namnBotten))), `${namn}: namnet ska vara helt och knapparna ${telefon ? "stå under" : "stå bredvid"} det, mätt ${JSON.stringify(rader.map((r) => ({ helt: r.namnHelt, namnBotten: Math.round(r.namnBotten), topp: r.knappar.map((b) => Math.round(b.topp)) })))}.`);
    } catch (e) {
      krav(false, `${namn} (a): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    // (b)
    try {
      const b = await page.evaluate(() => ({
        forvalda: [...document.querySelectorAll("[data-kalenderrad]")].filter((r) => /Förvald/.test(r.textContent || "")).map((r) => r.getAttribute("data-kalenderrad")),
        arkiverade: (document.querySelector('[data-kalendersektion="grupp"] [data-arkiverade] summary') || { textContent: "" }).textContent,
      }));
      matt.push(`${namn}: förvalda ${JSON.stringify(b.forvalda)}, ${b.arkiverade}`);
      krav(JSON.stringify(b.forvalda) === JSON.stringify(["styrelse", "privat"]), `${namn}: "Förvald" står under ${JSON.stringify(b.forvalda)}, väntat Styrelsen och Privat.`);
      krav(b.arkiverade === "Arkiverade (1)", `${namn}: gruppens arkiverade heter "${b.arkiverade}", väntat "Arkiverade (1)".`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalendrar-${vp.width}.png`) });
    } catch (e) {
      krav(false, `${namn} (b): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    // (c)
    try {
      const mina = page.locator('[data-kalendersektion="mina"]');
      await mina.getByRole("button", { name: "Ny kalender" }).click();
      await page.waitForTimeout(150);
      const red = await page.evaluate(() => {
        const r = document.querySelector('[data-kalendersektion="mina"] [data-kalenderredigerare]');
        if (!r) return null;
        const knapp = (/** @type {string} */ t) => [...r.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === t);
        const avbryt = knapp("Avbryt"), skapa = knapp("Skapa kalender");
        return { falt: !!r.querySelector("input"), farger: r.querySelectorAll("[data-kalenderfarg] [data-ops-fargval]").length, ikoner: r.querySelectorAll("[data-kalenderikon] [data-ikonnamn]").length, sok: !!r.querySelector('[data-kalenderikon] input[type="search"]'), forvald: !!r.querySelector('[role="checkbox"], input[type="checkbox"]'), skapaAv: !!skapa && /** @type {HTMLButtonElement} */ (skapa).disabled, bredder: [avbryt, skapa].map((b) => (b ? Math.round(b.getBoundingClientRect().width) : 0)) };
      });
      matt.push(`${namn}: redigeraren ${JSON.stringify(red)}`);
      // ⛔ Färgen är ETT fält med ramverkets färgväljare i kulörläge sedan 0.238.0 (cllp/lifehub.app#882), inte sex rutor.
      // ⛔ IKONEN VÄLJS I RAMVERKETS IKONVÄLJARE SEDAN 0.265.0 (CP 2026-11-26: "Skall det inte vara samma som mitt konto?"): sökfält och fler än de åtta knappar som fanns förut.
      krav(!!red && red.falt && red.farger === 1 && red.sok && red.ikoner > 8 && red.forvald, `${namn}: redigeraren ${JSON.stringify(red)}, väntat namnfält, ett färgfält, ikonväljaren med sökfält och fler än 8 ikoner, och Förvald (SS :181-288; golv).`);
      krav(!!red && red.skapaAv, `${namn}: Skapa kalender går att trycka utan namn.`);
      krav(!!red && red.bredder[0] > 0 && Math.abs(red.bredder[0] - red.bredder[1]) <= 1, `${namn}: Avbryt och Skapa är ${JSON.stringify(red && red.bredder)} px breda, väntat lika (SS flex-1 på båda).`);
      await mina.getByRole("textbox").fill("Resor privat");
      await mina.getByRole("button", { name: "Färg", exact: true }).click();
      await page.getByRole("button", { name: "Violett", exact: true }).click();
      await page.keyboard.press("Escape");
      await mina.locator('[data-ikonrad="vanliga"] [data-ikonnamn="book-open"]').click();
      if (bildmapp) {
        await mina.locator("[data-kalenderredigerare]").scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(bildmapp, `kalendrar-ny-${vp.width}.png`) });
      }
      await mina.getByRole("button", { name: "Skapa kalender" }).click();
      await page.waitForTimeout(150);
      const efter = await page.evaluate(() => ({ rader: [...document.querySelectorAll('[data-kalendersektion="mina"] [data-kalenderrad]')].map((r) => r.getAttribute("data-kalenderrad")), sparat: JSON.stringify(/** @type {any} */ (window).__sparat.at(-1)) }));
      matt.push(`${namn}: efter Skapa ${JSON.stringify(efter.rader)}, sparat ${efter.sparat}`);
      krav(efter.rader.includes("resor-privat") && /"id":"resor-privat".*"farg":"kulor:315".*"ikon":"book-open"/.test(efter.sparat), `${namn}: efter Skapa står ${JSON.stringify(efter.rader)} och sparningen var ${efter.sparat}, väntat resor-privat med färgen kulor:315 och ikonen book-open (katalogens namn sedan 0.265.0).`);
    } catch (e) {
      krav(false, `${namn} (c): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    // (d)
    try {
      await page.locator('[data-kalendersektion="grupp"]').getByRole("button", { name: "Flytta upp Resor" }).click();
      await page.waitForTimeout(150);
      const d = await page.evaluate(() => ({ forst: (document.querySelector('[data-kalendersektion="grupp"] [data-kalenderrad]') || { getAttribute: () => null }).getAttribute("data-kalenderrad"), sparat: /** @type {any} */ (window).__sparat.at(-1).map((/** @type {any} */ k) => `${k.id}:${k.ordning}`) }));
      matt.push(`${namn}: efter Flytta upp ${d.forst} först, sparat ${JSON.stringify(d.sparat)}`);
      krav(d.forst === "resor" && d.sparat.length === 2, `${namn}: efter Flytta upp står ${d.forst} först och sparningen var ${JSON.stringify(d.sparat)}, väntat Resor först och två rader.`);
    } catch (e) {
      krav(false, `${namn} (d): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    // (e)
    try {
      await page.locator('[data-kalendersektion="mina"]').getByRole("button", { name: "Arkivera Träning" }).click();
      await page.waitForTimeout(150);
      const e2 = await page.evaluate(() => ({ rader: [...document.querySelectorAll('[data-kalendersektion="mina"] [data-kalenderrad]')].map((r) => r.getAttribute("data-kalenderrad")), ark: (document.querySelector('[data-kalendersektion="mina"] [data-arkiverade] summary') || { textContent: "" }).textContent }));
      matt.push(`${namn}: efter Arkivera ${JSON.stringify(e2)}`);
      krav(!e2.rader.includes("traning") && e2.ark === "Arkiverade (1)", `${namn}: efter Arkivera ${JSON.stringify(e2)}, väntat Träning borta ur listan och "Arkiverade (1)".`);
    } catch (e) {
      krav(false, `${namn} (e): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    krav((await over()) <= 0, `${namn}: sidan flödar över ${await over()} px horisontellt.`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
  // (g)
  const k = await oppna("kalender", vp);
  try {
    await k.page.waitForSelector('section[aria-label="Kalender"]', { timeout: 4000 });
    await k.page.getByRole("button", { name: /^Kalendrar:/ }).click();
    await k.page.getByRole("button", { name: "Hantera kalendrar" }).click({ timeout: 2000 });
    await k.page.waitForTimeout(200);
    const g = await k.page.evaluate(() => ({ oppnad: !!document.querySelector("[data-ops-kalendrar]"), anrop: /** @type {any} */ (window).__hantera }));
    matt.push(`${namn}: Hantera kalendrar i kalendern ${JSON.stringify(g)}`);
    krav(g.oppnad && g.anrop === 1, `${namn}: Hantera kalendrar i kalendern gav ${JSON.stringify(g)}, väntat hanteringen öppen efter ett anrop.`);
  } catch (e) {
    krav(false, `${namn} (g): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await k.context.close();
}

// ══ 33. SKAPA-PANELEN LÅSER INTE NAVIGERINGEN (0.38.0, #194) ═══════════════════════════════════════════════════════════════
// CP 2026-09-30: "Nytt ärende-panelen låser all annan navigering i appen. Samma sak med Ny händelse. Topnav (Idag/Kalender/Hub) och
// övrigt går inte att använda medan panelen är uppe." Scenen `ny-handelse-nav` öppnar panelen och har en app som byter vy ur `activeHref`.
// Krav, i en riktig webbläsare (jsdom ritar ingen yta och ser inte om något ligger ovanpå):
//   1280: (a) panelen är öppen; (b) mitt i fliken Kalender ligger fliken själv (`elementFromPoint`), ingenting täcker den; (c) ett klick
//         stänger panelen och appens vy är Kalender och SYNS (inte dold); (d) adressen har ingen `skapa` kvar.
//   390:  panelen är helskärm och täcker huvudet och bottenraden med flit. Då måste vägen ut vara tydlig: krysset (Stäng) står överst på
//         rubrikens rad, till höger om rubriken, minst 44 px, och ett tryck stänger panelen och visar vyn man kom från.
//   ⛔ 0.329.0 (cllp/lifehub.app#1348, CP:s skiss 2026-12-15): panelens huvud är titeln och ett kryss, som `OpsModal`, och inte "‹ Tillbaka" överst
//         till vänster. Golvet och kraven är desamma (en synlig väg ut, 44 px, ett tryck stänger utan att låsa navigeringen); det är elementet som byts.
// Golv: fliken Kalender finns i huvudet (1280), och krysset finns (390).
/** Avsnitt 33, skapa-panelen låser inte navigeringen. En funktion (0.329.0) så att `--bara-skapanavigering` kan köra den ensam. */
async function skapaNavigeringYta() {
for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  const namn = `skapa-panelen låser inte navigeringen ${vp.width}`;
  const telefon = vp.width < 768;
  const { page, context } = await oppna("ny-handelse-nav", vp, standardtema, 1, "g3");
  try {
    await page.waitForSelector("section[data-skapa-panel]", { timeout: 4000 });
    await page.waitForTimeout(300);
    const tillstand = () =>
      page.evaluate(() => {
        const panel = document.querySelector("section[data-skapa-panel]");
        const vy = document.querySelector("[data-vy]");
        const vr = vy ? vy.getBoundingClientRect() : null;
        return { panel: !!panel, vy: vy ? vy.getAttribute("data-vy") : null, vySyns: !!vr && vr.width > 0 && vr.height > 0, skapaIAdress: new URL(window.location.href).searchParams.has("skapa") };
      });
    const fore = await tillstand();
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `skapa-navigering-${vp.width}-fore.png`) });
    krav(fore.panel, `${namn}: panelen var inte öppen före klicket (golv: annars mäter provet ingenting).`);
    if (!telefon) {
      const flik = page.locator('header nav a[href="/kalender"]');
      krav((await flik.count()) === 1, `${namn}: fliken Kalender finns inte i huvudet (golv).`);
      const ligger = await page.evaluate(() => {
        const a = document.querySelector('header nav a[href="/kalender"]');
        if (!a) return null;
        const r = a.getBoundingClientRect();
        const traff = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { traffadeFliken: !!traff && (traff === a || a.contains(traff)), traff: traff ? `${traff.tagName}.${String(traff.className).slice(0, 40)}` : null };
      });
      matt.push(`${namn}: mitt på fliken Kalender ligger ${ligger?.traff}`);
      krav(!!ligger && ligger.traffadeFliken, `${namn}: mitt på fliken Kalender ligger ${ligger?.traff}, väntat fliken själv. Något ligger över navigeringen.`);
      await flik.click();
    } else {
      // ⛔ #1348: krysset i panelens huvud (`[data-panel-stang]`, aria-label Stäng/Close) i stället för Tillbaka. Samma golv.
      const tb = page.locator("section[data-skapa-panel] [data-panel-stang]");
      krav((await tb.count()) === 1, `${namn}: krysset (Stäng) finns inte i panelens huvud (golv).`);
      const etikett = await tb.first().getAttribute("aria-label");
      const m = await tb.first().boundingBox();
      const h2 = await page.locator("section[data-skapa-panel] h2").first().boundingBox();
      matt.push(`${namn}: krysset ${JSON.stringify(m)}, rubriken ${JSON.stringify(h2)}, namn ${JSON.stringify(etikett)}`);
      krav(etikett === "Stäng" || etikett === "Close", `${namn}: krysset heter ${JSON.stringify(etikett)}, väntat Stäng eller Close.`);
      krav(!!m && !!h2 && m.height >= 44 && m.width >= 44 && m.y < 120 && m.x >= h2.x + h2.width - 0.5 && Math.abs(m.y + m.height / 2 - (h2.y + h2.height / 2)) < 12, `${namn}: krysset är ${JSON.stringify(m)} mot rubriken ${JSON.stringify(h2)}, väntat minst 44x44 px, överst och till höger om rubriken på samma rad (den enda vägen ut i helskärm).`);
      await tb.first().click();
    }
    await page.waitForTimeout(300);
    const efter = await tillstand();
    matt.push(`${namn}: före ${JSON.stringify(fore)}, efter ${JSON.stringify(efter)}`);
    krav(!efter.panel, `${namn}: panelen står kvar efter ${telefon ? "krysset" : "klicket på Kalender"}. Navigeringen är låst.`);
    krav(efter.vy === (telefon ? "/" : "/kalender") && efter.vySyns, `${namn}: appens vy är ${JSON.stringify(efter.vy)} (synlig ${efter.vySyns}), väntat ${telefon ? "/" : "/kalender"} och synlig. Adressen byttes men skärmen stod still.`);
    krav(!efter.skapaIAdress, `${namn}: ?skapa= står kvar i adressen, en omladdning öppnar panelen igen.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `skapa-navigering-${vp.width}-efter.png`) });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}
}
await skapaNavigeringYta();

// ══ 32. NY HÄNDELSE MED KALENDER, KRÄV SVAR OCH DAGEN, MOT SS EventModal VID 390 OCH 1280 PX (0.37.0, #179 F3, #206) ════════
// CP 2026-09-30 i #179: "Skapa händelse, man skall kunna välja att skapa en händelse i olika kalendrar [...] om det är i
// gruppens kalender så skall vi kunna välja att händelsen skall kräva medlemmars bekräftelse". Förebilder: SS `EventModal`
// (rubrikraden och formuläret) och `PersonalCalendarEntryModal` (kalendern överst i en egen post, "blockerar tillgänglighet").
// Scenen `ny-handelse` öppnar panelen med `useOppnaSkapa()("handelse", { datum: "2026-10-12" })`, som appens kalender gör.
// Krav, varje del för sig:
//   (a) Raden "Kalender: Styrelsen" står överst i panelens innehåll, ovanför Typ och appens fält.
//   (b) #206: formuläret fick dagen, och datumfältet visar 2026-10-12.
//   (c) "Kräv svar" är en brytare, av, med 44 px träffyta under 768; ingenting om mejl står i panelen.
//   (d) Väljaren heter Kalender och har gruppens kalendrar och Mina kalendrar, Styrelsen vald, inom fönstret, och på telefon ett
//       ark som slutar vid fönstrets botten.
//   (e) Mina kalendrar: efter Privat står "Kalender: Privat", Kräv svar och Typ är borta och "Blockerar tillgänglighet" finns.
//   (f) Ingen horisontell överflödning.
// Golv: minst 3 rader i väljaren och 4 fält i formuläret mätta.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const namn = `ny händelse ${vp.width}`;
  const telefon = vp.width < 768;
  const { page, context } = await oppna("ny-handelse", vp, standardtema, 1, "g3");
  try {
    await page.waitForSelector('section[data-skapa-panel]', { timeout: 4000 });
    await page.waitForTimeout(300);
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    // (a)
    try {
      const a = await page.evaluate(() => {
        const panel = /** @type {HTMLElement} */ (document.querySelector("section[data-skapa-panel]"));
        const kal = [...panel.querySelectorAll("button")].find((b) => /^Kalender:/.test(b.getAttribute("aria-label") || ""));
        const etiketter = [...panel.querySelectorAll("label")].map((l) => ({ t: (l.textContent || "").trim(), y: l.getBoundingClientRect().top }));
        return { kal: kal ? { namn: kal.getAttribute("aria-label"), y: kal.getBoundingClientRect().top } : null, etiketter };
      });
      matt.push(`${namn}: ${a.kal ? `"${a.kal.namn}" på y=${Math.round(a.kal.y)}` : "ingen kalenderrad"}, fälten ${a.etiketter.map((e) => `${e.t}@${Math.round(e.y)}`).join(", ")}`);
      krav(a.etiketter.length >= 4, `${namn}: ${a.etiketter.length} fält i formuläret, väntat minst 4 (golv).`);
      krav(!!a.kal && a.kal.namn === "Kalender: Styrelsen", `${namn}: kalenderraden är ${JSON.stringify(a.kal)}, väntat "Kalender: Styrelsen" (gruppens förvalda).`);
      krav(!!a.kal && a.etiketter.length > 0 && a.etiketter.every((e) => e.y > a.kal.y), `${namn}: kalenderraden står inte överst (${JSON.stringify(a.kal)} mot ${JSON.stringify(a.etiketter)}).`);
    } catch (e) {
      krav(false, `${namn} (a): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    // (b)
    try {
      const b = await page.evaluate(() => ({ props: /** @type {any} */ (window).__formProps, falt: [...document.querySelectorAll("section[data-skapa-panel] button, section[data-skapa-panel] input")].some((x) => /2026-10-12/.test(x.textContent || "") || /** @type {HTMLInputElement} */ (x).value === "2026-10-12") }));
      matt.push(`${namn}: formuläret fick ${JSON.stringify(b.props)}, datumfältet visar dagen ${b.falt}`);
      krav(!!b.props && b.props.datum === "2026-10-12" && b.falt, `${namn}: formuläret fick datum ${JSON.stringify(b.props && b.props.datum)} och fältet visar dagen ${b.falt}, väntat 2026-10-12 (#206).`);
    } catch (e) {
      krav(false, `${namn} (b): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    // (c)
    try {
      const c = await page.evaluate(() => {
        const panel = /** @type {HTMLElement} */ (document.querySelector("section[data-skapa-panel]"));
        const bry = [...panel.querySelectorAll('[role="switch"]')].map((x) => ({ namn: x.getAttribute("aria-label") || (x.closest("label") || x.parentElement || { textContent: "" }).textContent || "", pa: x.getAttribute("aria-checked") ?? String(/** @type {HTMLInputElement} */ (x).checked), h: Math.max(x.getBoundingClientRect().height, (x.closest("label") || x).getBoundingClientRect().height) }));
        return { bry, mejl: /mejl|e-post/i.test(panel.textContent || "") };
      });
      matt.push(`${namn}: brytarna ${JSON.stringify(c.bry)}, mejl i panelen ${c.mejl}`);
      const krav1 = c.bry.find((x) => /Kräv svar/.test(x.namn));
      krav(!!krav1 && krav1.pa === "false", `${namn}: Kräv svar är ${JSON.stringify(krav1)}, väntat en brytare som är av.`);
      if (telefon) krav(!!krav1 && krav1.h >= 44, `${namn}: Kräv svar har träffytan ${krav1 && krav1.h} px, väntat minst 44.`);
      krav(!c.mejl, `${namn}: panelen nämner mejl, men Skicka mejl ska inte visas förrän avsändaren finns (#180 G3).`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-handelse-${vp.width}.png`) });
    } catch (e) {
      krav(false, `${namn} (c): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    // (d)
    try {
      await page.getByRole("button", { name: /^Kalender:/ }).click({ timeout: 2000 });
      await page.waitForTimeout(250);
      const d = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        if (!dlg) return null;
        const r = dlg.getBoundingClientRect();
        return {
          rubrik: (dlg.querySelector("h2") || { textContent: "" }).textContent,
          sektioner: [...dlg.querySelectorAll("section")].map((x) => ({ namn: x.getAttribute("aria-label"), rader: [...x.querySelectorAll("button")].map((b) => ({ t: (b.textContent || "").trim(), vald: b.getAttribute("aria-pressed") })) })),
          box: { left: r.left, right: r.right, top: r.top, bottom: r.bottom },
          vh: innerHeight,
          vw: innerWidth,
        };
      });
      matt.push(`${namn}: väljaren ${JSON.stringify(d)}`);
      const rader = d ? d.sektioner.flatMap((x) => x.rader) : [];
      krav(!!d && d.rubrik === "Kalender", `${namn}: väljarens rubrik är ${JSON.stringify(d && d.rubrik)}, väntat "Kalender".`);
      krav(rader.length >= 3, `${namn}: ${rader.length} rader i väljaren, väntat minst 3 (golv).`);
      krav(!!d && JSON.stringify(d.sektioner.map((x) => x.namn)) === JSON.stringify(["Claes Philip Staiger AB: kalendrar", "Mina kalendrar"]), `${namn}: väljarens sektioner ${JSON.stringify(d && d.sektioner.map((x) => x.namn))}, väntat gruppens kalendrar och Mina kalendrar.`);
      krav(rader.filter((x) => x.vald === "true").map((x) => x.t).join() === "Styrelsen", `${namn}: vald i väljaren ${JSON.stringify(rader.filter((x) => x.vald === "true"))}, väntat Styrelsen.`);
      if (d) {
        krav(d.box.left >= -0.5 && d.box.right <= d.vw + 0.5 && d.box.top >= -0.5 && d.box.bottom <= d.vh + 0.5, `${namn}: väljaren ${JSON.stringify(d.box)} ligger utanför fönstret.`);
        if (telefon) krav(Math.abs(d.box.bottom - d.vh) <= 1, `${namn}: väljaren slutar ${d.box.bottom}, fönstret ${d.vh}: på telefon ett ark nerifrån (SS align="bottom").`);
      }
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-handelse-valjare-${vp.width}.png`) });
      await page.locator('[role="dialog"] section[aria-label="Mina kalendrar"] button', { hasText: "Privat" }).click({ timeout: 2000 });
      await page.waitForTimeout(250);
    } catch (e) {
      krav(false, `${namn} (d): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      await page.keyboard.press("Escape").catch(() => {});
    }
    // (e)
    try {
      const e2 = await page.evaluate(() => {
        const panel = /** @type {HTMLElement} */ (document.querySelector("section[data-skapa-panel]"));
        const kal = [...panel.querySelectorAll("button")].find((b) => /^Kalender:/.test(b.getAttribute("aria-label") || ""));
        return {
          kal: kal ? kal.getAttribute("aria-label") : null,
          dialog: !!document.querySelector('[role="dialog"]'),
          krav: /Kräv svar/.test(panel.textContent || ""),
          blockerar: [...panel.querySelectorAll('[role="switch"]')].some((x) => /Blockerar tillgänglighet/.test((x.closest("label") || x.parentElement || { textContent: "" }).textContent || "") || /Blockerar/.test(x.getAttribute("aria-label") || "")),
          typ: [...panel.querySelectorAll("label")].some((l) => (l.textContent || "").trim() === "Typ"),
          props: /** @type {any} */ (window).__formProps,
        };
      });
      matt.push(`${namn}: efter Privat ${JSON.stringify(e2)}`);
      krav(e2.kal === "Kalender: Privat" && !e2.dialog, `${namn}: efter Privat är raden ${JSON.stringify(e2.kal)} och väljaren ${e2.dialog ? "öppen" : "stängd"}, väntat "Kalender: Privat" och stängd.`);
      krav(!e2.krav && e2.blockerar && !e2.typ, `${namn}: i Privat står Kräv svar ${e2.krav}, Blockerar ${e2.blockerar}, Typ ${e2.typ}, väntat bara Blockerar tillgänglighet (i en egen kalender finns inga svar och ingen typ).`);
      krav(!!e2.props && e2.props.kalender && e2.props.kalender.slag === "mina" && e2.props.typ === null, `${namn}: formuläret fick ${JSON.stringify(e2.props)}, väntat kalendern Privat (mina) och ingen typ.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-handelse-mina-${vp.width}.png`) });
    } catch (e) {
      krav(false, `${namn} (e): delen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    krav((await over()) <= 0, `${namn}: sidan flödar över ${await over()} px horisontellt.`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 33. SVAREN OCH INKORGENS RAD MOT SS EventDetailAvailabilityListInline VID 390 OCH 1280 PX (0.37.0, #179 F3) ══════════
// Scenen `svar`: Anna tittar, Bo har svarat Kommer inte, Cecilia inget. Krav:
//   (a) Sammanställningen skriver ut alla fyra delarna, också nollan: "0 kommer, 0 kanske, 1 kommer inte, 2 har inte svarat".
//   (b) Bara Annas rad har knappar, tre, 44 px under 768 och 32 från, inom raden.
//   (c) Ett tryck på Kommer ändrar sammanställningen till "1 kommer, 0 kanske, 1 kommer inte, 1 har inte svarat" och markerar knappen.
//   (d) Inkorgens rad har Kommer, Kanske och Kommer inte och ligger inom fönstret.
// Ingen horisontell överflödning. Golv: tre medlemsrader.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const namn = `svaren ${vp.width}`;
  const { page, context } = await oppna("svar", vp);
  try {
    await page.waitForSelector("[data-ops-svar]", { timeout: 4000 });
    const las = () => page.evaluate(() => {
      const s = /** @type {HTMLElement} */ (document.querySelector("[data-ops-svar]"));
      const rader = [...s.querySelectorAll("[data-svarsrad]")].map((r) => {
        const rr = r.getBoundingClientRect();
        return { uid: r.getAttribute("data-svarsrad"), knappar: [...r.querySelectorAll("button")].map((b) => { const br = b.getBoundingClientRect(); return { t: (b.textContent || "").trim(), h: br.height, hoger: br.right, vald: b.getAttribute("aria-pressed") }; }), hoger: rr.right };
      });
      const rad = document.querySelector("[data-ops-svarsrad]");
      const radR = rad ? rad.getBoundingClientRect() : null;
      return { summa: (s.querySelector("[data-sammanstallning]") || { textContent: "" }).textContent, rader, inkorg: rad ? { knappar: [...rad.querySelectorAll("button")].map((b) => (b.textContent || "").trim()), hoger: radR && radR.right } : null, vw: innerWidth };
    });
    const f = await las();
    matt.push(`${namn}: "${f.summa}", rader ${JSON.stringify(f.rader.map((r) => `${r.uid}:${r.knappar.map((k) => `${k.t} ${k.h}`).join("/")}`))}, inkorgens rad ${JSON.stringify(f.inkorg)}`);
    krav(f.rader.length >= 3, `${namn}: ${f.rader.length} medlemsrader, väntat minst 3 (golv).`);
    krav(f.summa === "0 kommer, 0 kanske, 1 kommer inte, 2 har inte svarat", `${namn}: sammanställningen är "${f.summa}", väntat "0 kommer, 0 kanske, 1 kommer inte, 2 har inte svarat" (nollan utskriven).`);
    const vantad = vp.width < 768 ? 44 : 32;
    const anna = f.rader.find((r) => r.uid === "anna");
    krav(!!anna && anna.knappar.length === 3 && anna.knappar.every((k) => Math.abs(k.h - vantad) < 0.6 && k.hoger <= anna.hoger + 0.5), `${namn}: Annas knappar ${JSON.stringify(anna && anna.knappar)}, väntat tre på ${vantad} px inom raden.`);
    // ⛔ 0.37.0 (CP 2026-09-30): det egna namnet trycktes ihop till "Ann..." av knapparna vid 390. Namnet får aldrig vara avkortat
    // (scrollWidth över clientWidth på en truncate-ruta), och vid 390 ligger knapparna under namnet.
    const namnMatt = await page.evaluate(() => {
      const r = document.querySelector('[data-svarsrad="anna"]');
      if (!r) return null;
      const n = /** @type {HTMLElement | null} */ (r.querySelector("span.truncate"));
      const k = r.querySelector("[data-svarsknappar]");
      if (!n || !k) return null;
      return { avkortat: n.scrollWidth - n.clientWidth, namnUnderkant: n.getBoundingClientRect().bottom, knapparTopp: k.getBoundingClientRect().top, text: (n.textContent || "").trim() };
    });
    matt.push(`${namn}: egna namnet ${JSON.stringify(namnMatt)}`);
    krav(!!namnMatt && namnMatt.avkortat <= 0, `${namn}: det egna namnet är avkortat ${namnMatt && namnMatt.avkortat} px (${JSON.stringify(namnMatt)}), väntat hela namnet synligt.`);
    if (vp.width < 768) krav(!!namnMatt && namnMatt.knapparTopp >= namnMatt.namnUnderkant - 0.5, `${namn}: knapparnas topp ${namnMatt && namnMatt.knapparTopp} ligger inte under namnets underkant ${namnMatt && namnMatt.namnUnderkant}, väntat knapparna under namnet på smal bredd.`);
    krav(f.rader.filter((r) => r.uid !== "anna").every((r) => r.knappar.length === 0), `${namn}: en annan medlems rad har knappar, men bara personen själv svarar.`);
    krav(!!f.inkorg && JSON.stringify(f.inkorg.knappar) === JSON.stringify(["Kommer", "Kanske", "Kommer inte"]) && f.inkorg.hoger <= f.vw + 0.5, `${namn}: inkorgens rad ${JSON.stringify(f.inkorg)}, väntat Kommer, Kanske och Kommer inte inom fönstret.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `svar-${vp.width}.png`) });
    await page.locator('[data-svarsrad="anna"] button', { hasText: /^Kommer$/ }).click();
    await page.waitForTimeout(150);
    const e = await las();
    const annaEfter = e.rader.find((r) => r.uid === "anna");
    krav(e.summa === "1 kommer, 0 kanske, 1 kommer inte, 1 har inte svarat" && !!annaEfter && annaEfter.knappar[0].vald === "true", `${namn}: efter Kommer är sammanställningen "${e.summa}" och knappen ${annaEfter && annaEfter.knappar[0].vald}, väntat "1 kommer, 0 kanske, 1 kommer inte, 1 har inte svarat" och vald.`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    krav(over <= 0, `${namn}: sidan flödar över ${over} px horisontellt.`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// Bilderna för montaget: kalendern vid öppning och med den 12 oktober vald, utan annat tillstånd (regel 12).
// ══ 34. GRUPPANELENS NEDERKANT: SISTA RADEN GÅR ATT RULLA FRAM HELT (0.39.1, cllp/bolag-ops#497) ═══════════════════════
// CP 2026-09-30 16:58: "Bubblornas scroll kan gå ända ner, huggs av. Scolla ända ner på sidan i web samma som kalendern
// bredvid." Bubblorna är gruppmärkena i den INFÄLLDA panelen. Mätt med tolv extra grupper vid 1280x800 och 1024x768, rullad till
// botten: pluset sist i remsan var 16 px högt i stället för 40 (flexbarn krymper i en kolumn med fast höjd), och dokumentet
// rullade 865 px över en sida utan innehåll, eftersom `sr-only`-spanen på varje kort är `position: absolute` och
// panelen inte var positionerad. Krav, i båda lägena (utfälld och infälld) och båda storlekarna:
//   (a) panelen rullar (golv: scrollHeight större än clientHeight, minst 12 grupper i listan),
//   (b) rullad till botten: sista knappen har sin naturliga höjd (infälld 40 px, utfälld minst 40 px), ligger helt inom panelen
//       och minst 16 px över fönstrets underkant,
//   (c) dokumentet är inte högre än fönstret (panelen är `sticky`, sidan har inget innehåll att rulla).
// Telefon (390) saknas med flit: gruppanelen är `hidden lg:block`, och där finns bara gruppväxlarens ark (avsnitt 8).
{
  const lage = /** @type {const} */ ([["utfälld", false], ["infälld", true]]);
  for (const [lagenamn, infalld] of lage) {
    for (const vp of [{ width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
      const namn = `gruppanelens nederkant ${lagenamn} ${vp.width}`;
      const { page, context } = await oppna("full", vp, standardtema, 1, "g3", 12);
      try {
        await page.waitForSelector("nav[aria-label='Mina grupper']", { timeout: 4000 });
        const panel = page.locator("nav[aria-label='Mina grupper']").first();
        if (infalld) await panel.locator(":scope > button").first().click();
        await page.waitForTimeout(250);
        const m = await panel.evaluate((nav) => {
          nav.scrollTop = nav.scrollHeight;
          const nr = nav.getBoundingClientRect();
          const sista = /** @type {HTMLElement} */ (nav.lastElementChild);
          const sr = sista.getBoundingClientRect();
          return {
            grupper: nav.querySelectorAll("li").length,
            scrollHeight: nav.scrollHeight, clientHeight: nav.clientHeight, scrollTop: nav.scrollTop,
            sistaHojd: sr.height, sistaTop: sr.top, sistaBottom: sr.bottom, navBottom: nr.bottom,
            vh: window.innerHeight, dok: document.documentElement.scrollHeight,
          };
        });
        matt.push(`${namn}: ${m.grupper} grupper, panelen ${m.clientHeight}/${m.scrollHeight} px rullad ${m.scrollTop}, sista knappen ${m.sistaHojd.toFixed(1)} px hög ${m.sistaTop.toFixed(1)}..${m.sistaBottom.toFixed(1)} (panelens kant ${m.navBottom}, fönstret ${m.vh}), dokumentet ${m.dok}`);
        krav(m.grupper >= 12 && m.scrollHeight > m.clientHeight + 40, `${namn}: ${m.grupper} grupper och scrollHeight ${m.scrollHeight} mot clientHeight ${m.clientHeight}. Panelen måste rulla för att botten ska kunna mätas (golv).`);
        krav(m.sistaHojd >= 39.5, `${namn}: sista knappen är ${m.sistaHojd.toFixed(1)} px hög rullad till botten, väntat minst 40. Flexen har tryckt ihop den (CP 2026-09-30 16:58, "huggs av").`);
        krav(m.sistaBottom <= m.navBottom - 16 + 0.5 && m.sistaBottom <= m.vh - 16 + 0.5, `${namn}: sista knappen slutar ${m.sistaBottom.toFixed(1)}, panelen ${m.navBottom} och fönstret ${m.vh}. Väntat minst 16 px luft ovanför fönstrets underkant.`);
        krav(m.dok <= m.vh + 1, `${namn}: dokumentet är ${m.dok} px högt i ett fönster på ${m.vh}. Något i panelen (sr-only) ligger utanför dess rullyta och förlänger sidan.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `grupppanel-nederkant-${lagenamn}-${vp.width}.png`) });
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}

// ══ 35. HÄNDELSEPANELEN MOT SS EventDetail VID 390 OCH 1280 PX (0.40.0, #214) ═══════════════════════════════════════════════
// CP 2026-10-01: "Vi behöver en händelsepanel. Så man navigerar dit från kalender och från idag. Händelsepanelen skall ha en tillbaka
// knapp. Kolla SessionStudio." Scenen `handelse` är en app med Idag (två flikar, tolv uppgifter och tre händelser) och Kalender, och skalets
// `handelsepanel`. Krav, vid båda bredderna:
//   (a) INGÅNGAR: en rad i Idag och en post i kalenderns dagpanel är länkar till `?handelse=<id>` och ett tryck var som helst på kortet (inte bara på
//       titeln) öppnar panelen, medan åtgärden och utfällningen på samma kort tar sina egna tryck och inte öppnar den. Snabbtitten öppnar också.
//   (b) TILLBAKA: knappen står överst längst till vänster, minst 44 px hög, och ligger ovanför titeln.
//   (c) INNEHÅLL I SS ORDNING: Tillbaka, titel, typrad, informationsruta (datum, tid, plats), beskrivning, svar, uppifrån och ned, och bara det händelsen
//       har (en händelse utan plats och beskrivning ritar ingen tom ruta). Inget klipps: ingen horisontell överflödning, ingen text bredare än fönstret,
//       en mycket lång rubrik och ett långt ord bryts.
//   (d) VÄGEN TILLBAKA: Tillbaka, webbläsarens bakåt och en omladdning på adressen. Idag står kvar på sin flik och på sin rullning, kalendern med sin
//       valda dag, sin månad och utan snabbtitt. Framåt öppnar panelen igen. Rullningen i Idag mäts efter Tillbaka och efter webbläsarens bakåt (#1736).
// Golv: minst två händelselänkar på fliken Idag, tre på Kommande och tre i dagpanelen, och minst nio mätta element i panelen.
async function handelsepanelYta() {
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const namn = `händelsepanelen ${vp.width}`;
  const context = await browser.newContext({ viewport: vp });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.setDefaultNavigationTimeout(30_000);
  const fel = /** @type {string[]} */ ([]);
  page.on("pageerror", (e) => fel.push(e.message));
  await page.emulateMedia({ colorScheme: standardtema === "dark" ? "dark" : "light" });
  const html = sida("handelse");
  await page.route("http://skalyta.test/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: html }));
  /** @param {string} [sokvag] */
  const ga = async (sokvag = "") => {
    await page.goto(`http://skalyta.test/${sokvag}`);
    await page.waitForFunction("window.__redo === true", null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(250);
  };
  const panelOppen = () => page.evaluate(() => { const p = document.querySelector("[data-handelsepanel]"); return !!p && p.getBoundingClientRect().width > 0; });
  const adress = () => new URL(page.url()).searchParams.get("handelse");
  /** Mäter panelen: ordning, Tillbaka, klippning. */
  const matPanel = () => page.evaluate(() => {
    const p = /** @type {HTMLElement} */ (document.querySelector("[data-handelsepanel]"));
    const r = (/** @type {Element | null} */ e) => (e ? e.getBoundingClientRect() : null);
    // (cllp/lifehub.app#1473) På telefon är händelsen en detalj: Tillbaka står i skalets smala rad (en ikonknapp med namnet i aria-label).
    const iShell = !!document.querySelector("[data-ops-detaljrad]");
    const tillbaka = /** @type {HTMLElement | null} */ (document.querySelector("[data-ops-detaljrad] [data-ops-detalj-tillbaka]") ?? p.querySelector("button"));
    const h1 = p.querySelector("h1");
    const del = {
      tillbaka: r(tillbaka), h1: r(h1), kant: r(p.querySelector("[data-handelsekant]")), meta: r(p.querySelector("[data-handelsemeta]")), info: r(p.querySelector("[data-handelseinfo]")), datum: r(p.querySelector("[data-handelsedatum]")),
      tid: r(p.querySelector("[data-handelsetid]")), plats: r(p.querySelector("[data-handelseplats]")), beskrivning: r(p.querySelector("[data-handelsebeskrivning]")), svar: r(p.querySelector("[data-handelsesvar]")),
    };
    /** @type {{ el: string, over: number }[]} */
    const klippta = [];
    let atMatt = 0;
    for (const e of p.querySelectorAll("h1, [data-handelsedatum], [data-handelsetid], [data-handelseplats], [data-handelsebeskrivning], [data-handelsemeta] span, [data-ops-svar] span.truncate")) {
      atMatt += 1;
      const el = /** @type {HTMLElement} */ (e);
      const b = el.getBoundingClientRect();
      if (b.right > window.innerWidth + 0.5 || b.left < -0.5) klippta.push({ el: `${el.tagName}.${(el.getAttribute("data-handelsedatum") ?? el.getAttribute("data-handelseplats") ?? el.className).toString().slice(0, 30)} utanför fönstret ${b.left.toFixed(0)}..${b.right.toFixed(0)}`, over: 1 });
      if (el.scrollWidth - el.clientWidth > 1 && getComputedStyle(el).overflow !== "visible") klippta.push({ el: `${el.tagName} scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}`, over: el.scrollWidth - el.clientWidth });
    }
    return {
      del, klippta, atMatt, h1Text: h1 ? (h1.textContent || "").trim() : "", tillbakaText: tillbaka ? (tillbaka.textContent || tillbaka.getAttribute("aria-label") || "").trim() : "", iShell,
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth, vw: window.innerWidth, panelLeft: p.getBoundingClientRect().left,
      harSvar: !!p.querySelector("[data-ops-svar]"), harPlats: !!p.querySelector("[data-handelseplats]"), harBeskrivning: !!p.querySelector("[data-handelsebeskrivning]"),
    };
  });
  try {
    await ga();
    // ── (a) Idag ──────────────────────────────────────────────────────────────────────────────────────────────────
    const lankarIdag = await page.locator("[data-handelselank]").count();
    krav(lankarIdag >= 2, `${namn}: ${lankarIdag} händelselänkar på fliken Idag, väntat minst 2 (golv: styrelsemötet och löneutbetalningen). Panelen finns inte, eller raderna ritar ingen länk.`);
    krav(await page.locator('a[data-handelselank][href="?handelse=mote"]').count() === 1, `${namn}: raden för styrelsemötet är ingen länk till ?handelse=mote.`);
    krav(await page.locator("li", { hasText: "Uppgift nummer 1" }).locator("a[data-handelselank]").count() === 0, `${namn}: en uppgift utan handelseId har fått en länk.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `handelse-idag-${vp.width}.png`) });
    // Ett tryck var som helst på kortet, inte bara på titeln: längst till höger i kortet, under datumraden.
    const kort = page.locator("li", { has: page.locator('a[href="?handelse=mote"]') }).first();
    const kr = await kort.boundingBox();
    if (kr) await page.mouse.click(kr.x + kr.width - 28, kr.y + kr.height - 14);
    await page.waitForTimeout(250);
    krav(await panelOppen() && adress() === "mote", `${namn}: ett tryck i kortets nedre högra hörn öppnade ingen panel (adress ${adress()}). Länkens ::after täcker inte kortet.`);
    // Tillbaka: rullning och flik. Först utan att öppna: åtgärden och utfällningen på ett kort öppnar inte panelen.
    await ga();
    await page.locator('[data-flik="kommande"]').click();
    const lankar = await page.locator("[data-handelselank]").count();
    krav(lankar >= 3, `${namn}: ${lankar} händelselänkar på fliken Kommande, väntat minst 3 (golv: mötet, löneutbetalningen och tåget).`);
    await page.getByRole("button", { name: "Markera" }).click();
    krav(!(await panelOppen()) && await page.evaluate(() => /** @type {any} */ (window).__atgard) === 1, `${namn}: ett tryck på åtgärden Markera öppnade panelen eller räknades inte (${await page.evaluate(() => /** @type {any} */ (window).__atgard)} anrop). Kontrollerna på kortet måste ligga över länken.`);
    await page.getByRole("button", { name: /^Visa detaljer för Löneutbetalning/ }).click();
    krav(!(await panelOppen()) && (await page.getByRole("button", { name: /^Visa detaljer för Löneutbetalning/ }).getAttribute("aria-expanded")) === "true", `${namn}: ett tryck på utfällningen öppnade panelen eller fällde inte ut.`);
    const tag = page.locator("li", { has: page.locator('a[href="?handelse=tag"]') }).first();
    await tag.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 40));
    const yFore = await page.evaluate(() => Math.round(window.scrollY));
    krav(yFore > 100, `${namn}: Idag rullade bara ${yFore} px, väntat mer än 100 (golv: annars mäter återställningen ingenting).`);
    const tr = await tag.boundingBox();
    if (tr) await page.mouse.click(tr.x + tr.width - 28, tr.y + tr.height / 2);
    await page.waitForTimeout(300);
    const m = await matPanel().catch(() => null);
    krav(!!m && adress() === "tag", `${namn}: tåget öppnades inte (adress ${adress()}).`);
    if (m) krav(m.harPlats === false && m.harBeskrivning === false && m.harSvar === false && m.over <= 0, `${namn}: tåget har varken plats, beskrivning eller svar, men panelen ritar plats ${m.harPlats}, beskrivning ${m.harBeskrivning}, svar ${m.harSvar} (överflöd ${m.over}). En tom ruta är inte ett svar.`);
    krav(await page.evaluate(() => window.scrollY) === 0, `${namn}: panelen öppnades inte överst, rullningen är ${await page.evaluate(() => window.scrollY)}.`);
    await page.getByRole("button", { name: "Tillbaka" }).click();
    await page.waitForTimeout(300);
    const yEfter = await page.evaluate(() => Math.round(window.scrollY));
    krav(!(await panelOppen()) && adress() === null && await page.locator('[data-flik="kommande"]').getAttribute("aria-selected") === "true", `${namn}: efter Tillbaka står panelen ${await panelOppen() ? "kvar" : "borta"}, adressen är ${adress()} och fliken Kommande är ${await page.locator('[data-flik="kommande"]').getAttribute("aria-selected")}, väntat borta, ingen adress och vald.`);
    krav(Math.abs(yEfter - yFore) <= 2, `${namn}: rullningen var ${yFore} före och är ${yEfter} efter Tillbaka, väntat samma plats i Idag.`);
    krav(await page.getByRole("button", { name: /^Visa detaljer för Löneutbetalning/ }).getAttribute("aria-expanded") === "true", `${namn}: Löneutbetalningens utfällning är stängd efter Tillbaka, väntat kvar utfälld (vyn ska inte ha ritats om).`);
    // ⛔ OCH WEBBLÄSARENS BAKÅT, LÄNGST NED I LISTAN (cllp/lifehub.app#1736). Skalet ritade detaljläget en bildruta för länge, så sidan var 69 px för kort när
    // läget skulle återställas. Tillbaka-knappen föll ibland (18 av 70 under last), svepet bakåt på telefonen varje gång (20 av 20, 1011 blev 942).
    // Golvet är att sidan står så långt ned att en kort sida inte räcker: annars mäts inget.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const yBotten = await page.evaluate(() => Math.round(window.scrollY));
    krav(yBotten > 100 && await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight - window.scrollY) <= 2, `${namn}: Idag står på ${yBotten} px och inte längst ned (golv: annars syns inte en sida som är för kort).`);
    const tr2 = await tag.boundingBox();
    if (tr2) await page.mouse.click(tr2.x + tr2.width - 28, tr2.y + tr2.height / 2);
    await page.waitForTimeout(300);
    krav(await panelOppen() && adress() === "tag", `${namn}: tåget öppnades inte från listans slut (adress ${adress()}).`);
    await page.goBack();
    await page.waitForTimeout(300);
    const yBakat = await page.evaluate(() => Math.round(window.scrollY));
    matt.push(`${namn}: rullningen i Idag ${yFore} blev ${yEfter} efter Tillbaka, ${yBotten} blev ${yBakat} efter webbläsarens bakåt`);
    krav(!(await panelOppen()) && Math.abs(yBakat - yBotten) <= 2, `${namn}: rullningen var ${yBotten} före och är ${yBakat} efter webbläsarens bakåt (panelen ${await panelOppen() ? "kvar" : "borta"}), väntat samma plats i Idag.`);

    // ── (b), (c) panelen för styrelsemötet ───────────────────────────────────────────────────────────────────────
    await ga("?handelse=mote");
    krav(await panelOppen(), `${namn}: en omladdning på ?handelse=mote öppnade ingen panel.`);
    const p = await matPanel();
    const d = p.del;
    matt.push(`${namn}: Tillbaka ${d.tillbaka && `${d.tillbaka.left.toFixed(0)},${d.tillbaka.top.toFixed(0)} ${d.tillbaka.width.toFixed(0)}x${d.tillbaka.height.toFixed(0)}`}, rubrik "${p.h1Text}" ${d.h1 && `${d.h1.left.toFixed(0)},${d.h1.top.toFixed(0)} ${d.h1.width.toFixed(0)}x${d.h1.height.toFixed(0)}`}, ruta ${d.info && `${d.info.top.toFixed(0)}..${d.info.bottom.toFixed(0)}`}, svar ${d.svar && d.svar.top.toFixed(0)}, ${p.atMatt} mätta element, ${p.klippta.length} klippta, överflöd ${p.over}`);
    krav(p.atMatt >= 9, `${namn}: bara ${p.atMatt} element mätta i panelen, väntat minst 9 (golv).`);
    krav(!!d.tillbaka && p.tillbakaText === "Tillbaka", `${namn}: ingen Tillbaka-knapp i panelen (${JSON.stringify(p.tillbakaText)}).`);
    if (d.tillbaka && d.h1) {
      krav(d.tillbaka.height >= 44 - 0.5, `${namn}: Tillbaka är ${d.tillbaka.height.toFixed(1)} px hög, väntat minst 44 (tumme).`);
      krav(d.tillbaka.bottom <= d.h1.top + 4 && d.tillbaka.top < 160, `${namn}: Tillbaka ligger inte överst (${d.tillbaka.top.toFixed(0)}..${d.tillbaka.bottom.toFixed(0)}) ovanför rubriken (${d.h1.top.toFixed(0)}).`);
      // ⛔ 0.327.0 (lifehub.app#1346, CP:s skiss för detaljpanelen): rubriken står 15 px in efter typens kant (kanten 3 px och luft 12). Kolumnens
      // vänsterkant är då KANTENS, och Tillbaka mäts mot den med samma tolerans som förut mot rubriken (12). Rubrikens indrag mäts för sig.
      const kolumn = d.kant ?? d.h1;
      krav(p.iShell || (d.tillbaka.left <= p.panelLeft + 24 && d.tillbaka.left >= p.panelLeft - 12 && Math.abs(d.tillbaka.left - kolumn.left) <= 12), `${namn}: Tillbaka står inte till vänster i kolumnen (vänsterkant ${d.tillbaka.left.toFixed(1)}, kolumnens ${kolumn.left.toFixed(1)}, panelens ${p.panelLeft.toFixed(1)}).`);
      if (d.kant) krav(Math.abs(d.h1.left - d.kant.left - 15) <= 1, `${namn}: rubriken står ${(d.h1.left - d.kant.left).toFixed(1)} px in efter typens kant, väntat 15 (CP:s skiss, lifehub.app#1346).`);
    }
    const ordning = [["Tillbaka", d.tillbaka], ["rubriken", d.h1], ["typraden", d.meta], ["informationsrutan", d.info], ["beskrivningen", d.beskrivning], ["svaren", d.svar]];
    for (let i = 1; i < ordning.length; i += 1) {
      const [a, ra] = /** @type {[string, DOMRect | null]} */ (ordning[i - 1]);
      const [b, rb] = /** @type {[string, DOMRect | null]} */ (ordning[i]);
      krav(!!ra && !!rb && rb.top >= ra.bottom - 1, `${namn}: ${b} (${rb && rb.top.toFixed(0)}) ligger inte under ${a} (${ra && ra.bottom.toFixed(0)}). Ordningen är SS: Tillbaka, titel, typrad, ruta, beskrivning, svar.`);
    }
    krav(!!d.datum && !!d.tid && !!d.plats && !!d.info && d.datum.bottom <= d.tid.top + 1 && d.tid.bottom <= d.plats.top + 1 && d.plats.bottom <= d.info.bottom, `${namn}: datum, tid och plats står inte i den ordningen inne i informationsrutan.`);
    krav(p.klippta.length === 0, `${namn}: ${p.klippta.length} element klipps eller sticker ut: ${p.klippta.map((k) => k.el).slice(0, 3).join(" | ")}.`);
    krav(p.over <= 0, `${namn}: sidan flödar över ${p.over} px horisontellt.`);
    krav(p.harSvar, `${namn}: styrelsemötet kräver svar men panelen ritar inga svar.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `handelse-panel-${vp.width}.png`), fullPage: true });

    // en mycket lång rubrik, ett långt ord och en lång plats bryts i stället för att klippas
    await ga("?handelse=lang");
    const l = await matPanel();
    matt.push(`${namn}: lång rubrik ${l.del.h1 && `${l.del.h1.width.toFixed(0)}x${l.del.h1.height.toFixed(0)}`}, ${l.klippta.length} klippta, överflöd ${l.over}`);
    krav(l.klippta.length === 0 && l.over <= 0, `${namn}: den långa rubriken, platsen eller det långa ordet klipps (${l.klippta.map((k) => k.el).slice(0, 2).join(" | ")}, överflöd ${l.over}).`);
    if (vp.width < 768) krav(!!l.del.h1 && l.del.h1.height > 40, `${namn}: den långa rubriken är ${l.del.h1 && l.del.h1.height.toFixed(0)} px hög på en telefon, väntat flera rader (den ska brytas, inte trunkeras).`);
    krav(await page.evaluate(() => /** @type {string} */ ((document.querySelector("[data-handelsedatum]") || { textContent: "" }).textContent).includes("onsdag 7 oktober 2026") && !!document.querySelector("[data-handelsedatum] .sr-only")), `${namn}: en händelse över flera dagar skriver inte båda datumen med pilen.`);

    // ── (d) vägen tillbaka: webbläsarens bakåt och framåt, och ett id som inte finns ──────────────────────────────
    await ga();
    await page.locator('a[href="?handelse=mote"]').click();
    await page.waitForTimeout(250);
    await page.goBack();
    await page.waitForTimeout(250);
    krav(!(await panelOppen()) && adress() === null, `${namn}: webbläsarens bakåt stängde inte panelen (panelen ${await panelOppen()}, adress ${adress()}).`);
    await page.goForward();
    await page.waitForTimeout(250);
    krav(await panelOppen() && adress() === "mote", `${namn}: webbläsarens framåt öppnade inte panelen igen (adress ${adress()}).`);
    await ga("?handelse=finns-inte");
    // (cllp/lifehub.app#1473) På telefon bär skalets smala rad pilen, och den registreras en ritning efter panelen.
    if (vp.width < 768) await page.locator("[data-ops-detaljrad] [data-ops-detalj-tillbaka]").waitFor({ timeout: 4000 });
    krav(await page.locator("[data-handelsepanel]").getByText("Händelsen finns inte").count() === 1 && await page.getByRole("button", { name: "Tillbaka" }).count() === 1, `${namn}: ett id som inte finns ger inte "Händelsen finns inte" med en Tillbaka-knapp.`);

    // ── (a), (d) Kalendern: dagpanelens rad och snabbtitten ───────────────────────────────────────────────────────
    await ga();
    await page.locator('a[href="/kalender"]:visible').first().click();
    await page.waitForSelector('[data-cal-day="2026-10-12"]');
    await page.locator('[data-cal-day="2026-10-12"]').click();
    await page.waitForSelector("[data-dagpanel]");
    const dagLankar = await page.locator("[data-dagpanel] [data-handelselank]").count();
    krav(dagLankar >= 3, `${namn}: ${dagLankar} händelselänkar i dagpanelen den 12 oktober, väntat minst 3 (golv: mötet, löneutbetalningen och tåget).`);
    if (bildmapp) {
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(bildmapp, `handelse-kalender-dagpanel-${vp.width}.png`) });
    }
    const rulle = () => page.evaluate(() => { const r = document.querySelector("[data-kalender-rulle]"); return { rulle: r ? Math.round(r.scrollTop) : -1, fonster: Math.round(window.scrollY) }; });
    // ⛔ Låt dagpanelens egen rullning (`behavior: "smooth"`, uppåt över den flytande panelen) hinna klart INNAN något mäts: en mätning mitt i
    // animeringen ger en skillnad som inte har med Tillbaka att göra (4832 mot 4847 i en körning som annars var grön).
    await page.waitForTimeout(900);
    // ⛔ Rulla kalendern UPPÅT så att den valda dagen hamnar UNDER den flytande dagpanelen (under 1024 px). Då är det som dagpanelens effekt vill rätta
    // ("rulla dagen ovanför panelen") sant igen, och en effekt som körs en gång till när kalendern visas på nytt syns som en rullning efter Tillbaka.
    // En dag som redan ligger ovanför panelen ger ingen rullning, och provet hade då varit grönt av sig självt.
    await page.evaluate(() => { const r = document.querySelector("[data-kalender-rulle]"); if (r) r.scrollTop = Math.max(0, r.scrollTop - 500); });
    await page.waitForTimeout(150);
    const rFore = await rulle();
    // ⛔ Titeln ligger aldrig över kontrollerna på samma rad: i den smala bubblan (239 px vid 390) gick "Löneutbetalning" in under en pil som stod i en
    // egen kolumn bredvid utfällningen. Mäts på varje rad med en länk och en utfällning: titelns TEXT (en `Range` över textnoden, inte länkens ruta, som
    // också bär pilen) slutar före en pil som står i en egen kolumn och före utfällningsknappen. En pil i själva länken (efter texten, i textflödet) kan inte
    // ligga över titeln och mäts inte.
    const kollision = await page.evaluate(() => [...document.querySelectorAll("[data-dagpanel] [data-postrad]")].flatMap((r) => {
      const l = r.querySelector("[data-handelselank]");
      const k = r.querySelector("button[aria-expanded]");
      const t = l ? [...l.childNodes].find((n) => n.nodeType === 3 && (n.textContent || "").trim()) : null;
      if (!l || !k || !t) return [];
      const range = document.createRange();
      range.selectNodeContents(t);
      // ⛔ 0.327.0 (lifehub.app#1346): titeln står på en rad och kortas med en ellips (`OpsListrad`). Textens del bortom ellipsen syns inte, så slutet
      // räknas till den kortade rutans högerkant när texten är längre än den.
      const korta = l.closest(".truncate");
      const slut = Math.min(Math.max(...[...range.getClientRects()].map((x) => x.right)), korta ? korta.getBoundingClientRect().right : Infinity);
      const cue = r.querySelector("[data-oppna-cue]");
      return [{ titel: (t.textContent || "").trim(), slut, knappStart: k.getBoundingClientRect().left, pilStart: cue && !l.contains(cue) ? cue.getBoundingClientRect().left : null }];
    }));
    matt.push(`${namn}: dagpanelens rader: ${JSON.stringify(kollision.map((k) => `${k.titel} slutar ${k.slut.toFixed(0)}, pilen ${k.pilStart === null ? "-" : k.pilStart.toFixed(0)}, utfällningen ${k.knappStart.toFixed(0)}`))}`);
    krav(kollision.length >= 2, `${namn}: bara ${kollision.length} rader i dagpanelen har både en händelselänk och en utfällning, väntat minst 2 (golv).`);
    krav(kollision.every((k) => k.slut <= k.knappStart + 0.5 && (k.pilStart === null || k.slut <= k.pilStart + 0.5)), `${namn}: titeln går in under pilen eller utfällningsknappen på ${kollision.filter((k) => k.slut > k.knappStart + 0.5 || (k.pilStart !== null && k.slut > k.pilStart + 0.5)).map((k) => `${k.titel} (slutar ${k.slut.toFixed(0)}, pilen ${k.pilStart}, utfällningen ${k.knappStart.toFixed(0)})`).join(", ")}.`);
    const rad = page.locator("[data-dagpanel] [data-postrad]", { has: page.locator("[data-handelselank]") }).first();
    const rr = await rad.boundingBox();
    if (rr) await page.mouse.click(rr.x + rr.width - 60, rr.y + rr.height / 2);
    await page.waitForTimeout(300);
    krav(await panelOppen() && !!adress(), `${namn}: ett tryck på en rad i dagpanelen öppnade ingen panel (adress ${adress()}). Länkens ::after täcker inte raden.`);
    const mk = await matPanel().catch(() => null);
    krav(!!mk && mk.klippta.length === 0 && mk.over <= 0 && !!mk.del.tillbaka && mk.del.tillbaka.height >= 43.5, `${namn}: panelen ur kalendern: ${mk ? `${mk.klippta.length} klippta, överflöd ${mk.over}, Tillbaka ${mk.del.tillbaka && mk.del.tillbaka.height.toFixed(0)} px` : "kunde inte mätas"}.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `handelse-fran-kalender-${vp.width}.png`) });
    await page.getByRole("button", { name: "Tillbaka" }).click();
    await page.waitForTimeout(1000);
    const rEfter = await rulle();
    const dagKvar = await page.locator('[data-cal-day="2026-10-12"]').getAttribute("aria-pressed");
    krav(!(await panelOppen()) && adress() === null && dagKvar === "true" && (await page.locator("[data-dagpanel]").count()) === 1, `${namn}: efter Tillbaka i kalendern: panel ${await panelOppen()}, adress ${adress()}, den valda dagen ${dagKvar}, dagpanelen ${await page.locator("[data-dagpanel]").count()}. Väntat stängd, ingen adress, dagen vald och dagpanelen kvar.`);
    krav(Math.abs(rEfter.rulle - rFore.rulle) <= 2 && Math.abs(rEfter.fonster - rFore.fonster) <= 2, `${namn}: kalenderns rullning var ${JSON.stringify(rFore)} före och är ${JSON.stringify(rEfter)} efter Tillbaka, väntat samma månad.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `handelse-kalender-efter-tillbaka-${vp.width}.png`) });
    await page.locator('[data-cal-day="2026-10-12"]').click({ button: "right" });
    await page.waitForSelector("[data-snabbtitt]");
    await page.locator("[data-snabbtitt] [data-handelselank]").first().click();
    await page.waitForTimeout(250);
    krav(await panelOppen() && (await page.locator("[data-snabbtitt]").count()) === 0, `${namn}: raden i snabbtitten öppnade ingen panel, eller titten står kvar (${await page.locator("[data-snabbtitt]").count()}).`);
    await page.getByRole("button", { name: "Tillbaka" }).click();
    await page.waitForTimeout(300);
    krav((await page.locator("[data-snabbtitt]").count()) === 0 && (await page.locator('[data-cal-day="2026-10-12"]').getAttribute("aria-pressed")) === "true", `${namn}: efter Tillbaka ur snabbtitten står titten kvar eller dagen har tappat sitt val.`);
    krav(fel.length === 0, `${namn}: sidan kastade: ${fel[0]}`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}
}
await handelsepanelYta();

// ══ 36. ÄNDRA EN HÄNDELSE MOT SS EventDetail + EventEditRouteView VID 390 OCH 1280 PX (0.40.0, #214) ═══════════════════════
// CP 2026-10-01: "Kolla med sessionstudio också så att det går att editera en händelse." SS har en penna i händelsens titelrad
// (`EventDetailInlinePanel.jsx:84-86`) som öppnar SAMMA formulär som skapar, förifyllt (`EventEditRouteView.jsx`), med en rad "Tillbaka" som går
// tillbaka till händelsen. Scenen `handelse-redigera` är panelen med `onRedigera` och skalets redigeringsläge. Krav, vid båda bredderna:
//   (a) PENNAN: en knapp med namnet Redigera i titelraden, till höger om titeln (och statusen), på rubrikens rad, minst 44 px under md. Utan `onRedigera`
//       (`?utanpenna=1`) finns ingen penna.
//   (b) REDIGERINGSPANELEN: rubriken är "Redigera händelse" (inte "Ny händelse"), adressen bär `skapa=handelse&redigera=mote`, Tillbaka överst är minst 44 px,
//       formuläret är förifyllt ur händelsen och skalets val (Kalender, Kräv svar) står som händelsen har dem, och knappraden (Avbryt, Spara) ligger kvar.
//   (c) TILLBAKA ÄR TILLBAKA: Tillbaka och webbläsarens bakåt visar händelsepanelen oförändrad, utan att ha sparat.
//   (d) SPARA: ändringen syns i händelsepanelen (rubrik och tid), adressen tappar `redigera`, och formuläret fick `redigera: mote` men inget nytt id.
// Golv: minst sex mätta delar i redigeringspanelen och en sparad ändring.
/** Avsnitt 36, ändra händelse vid 390 och 1280 px. En funktion (0.329.0) så att `--bara-handelseredigering` kan köra den ensam. */
async function handelseRedigeringYta() {
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const namn = `ändra händelse ${vp.width}`;
  const context = await browser.newContext({ viewport: vp });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.setDefaultNavigationTimeout(30_000);
  const fel = /** @type {string[]} */ ([]);
  page.on("pageerror", (e) => fel.push(e.message));
  await page.emulateMedia({ colorScheme: standardtema === "dark" ? "dark" : "light" });
  const html = sida("handelse-redigera");
  await page.route("http://skalyta.test/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: html }));
  /** @param {string} [sokvag] */
  const ga = async (sokvag = "") => {
    await page.goto(`http://skalyta.test/${sokvag}`);
    await page.waitForFunction("window.__redo === true", null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(250);
  };
  const param = (/** @type {string} */ n) => new URL(page.url()).searchParams.get(n);
  const panelRubrik = () => page.evaluate(() => { const h = document.querySelector("[data-handelsepanel] h1"); return h ? (h.textContent || "").trim() : null; });
  try {
    // ── (a) pennan ────────────────────────────────────────────────────────────────────────────────────────────────
    await ga("?handelse=mote");
    const penna = page.getByRole("button", { name: "Redigera", exact: true });
    krav(await penna.count() === 1, `${namn}: ${await penna.count()} knappar med namnet Redigera i händelsepanelen, väntat exakt 1 (pennan finns inte, eller finns flera).`);
    const mp = await page.evaluate(() => {
      const k = /** @type {HTMLElement | null} */ (document.querySelector("[data-handelse-redigera]"));
      const h = document.querySelector("[data-handelsepanel] h1");
      const st = document.querySelector("[data-handelsestatus]");
      const r = (/** @type {Element | null} */ e) => { const b = e && e.getBoundingClientRect(); return b ? { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height } : null; };
      const kolumn = document.querySelector("[data-handelsepanel]");
      return { k: r(k), h: r(h), st: r(st), kol: r(kolumn), titel: k ? k.getAttribute("title") : null, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, ikon: k ? !!k.querySelector("svg") : false };
    });
    matt.push(`${namn}: pennan ${mp.k && `${mp.k.l.toFixed(0)},${mp.k.t.toFixed(0)} ${mp.k.w.toFixed(0)}x${mp.k.h.toFixed(0)}`}, rubriken ${mp.h && `${mp.h.l.toFixed(0)}..${mp.h.r.toFixed(0)} x ${mp.h.t.toFixed(0)}..${mp.h.b.toFixed(0)}`}, status ${mp.st && `${mp.st.l.toFixed(0)}..${mp.st.r.toFixed(0)}`}`);
    if (mp.k && mp.h && mp.kol) {
      const minst = vp.width < 768 ? 44 : 36;
      krav(mp.k.w >= minst - 0.5 && mp.k.h >= minst - 0.5, `${namn}: pennan är ${mp.k.w.toFixed(1)}x${mp.k.h.toFixed(1)} px, väntat minst ${minst}x${minst} (SS p-2 ger 36, under md krävs 44).`);
      krav(mp.k.l >= mp.h.r - 0.5 && (!mp.st || mp.k.l >= mp.st.r - 0.5), `${namn}: pennan (vänsterkant ${mp.k.l.toFixed(0)}) ligger inte till höger om rubriken (${mp.h.r.toFixed(0)}) och statusen (${mp.st && mp.st.r.toFixed(0)}).`);
      krav(mp.k.t < mp.h.b && mp.k.b > mp.h.t - 8, `${namn}: pennan (${mp.k.t.toFixed(0)}..${mp.k.b.toFixed(0)}) står inte på rubrikens rad (${mp.h.t.toFixed(0)}..${mp.h.b.toFixed(0)}).`);
      krav(mp.k.r <= mp.kol.r + 0.5 && mp.k.r <= vp.width + 0.5 && mp.over <= 0, `${namn}: pennan sticker ut (${mp.k.r.toFixed(0)}, kolumnen ${mp.kol.r.toFixed(0)}, fönstret ${vp.width}, överflöd ${mp.over}).`);
      krav(mp.titel === "Redigera" && mp.ikon, `${namn}: pennan saknar title (${mp.titel}) eller ikon (${mp.ikon}).`);
    } else krav(false, `${namn}: pennan, rubriken eller kolumnen kunde inte mätas.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `handelse-redigera-penna-${vp.width}.png`), fullPage: true });
    await ga("?handelse=mote&utanpenna=1");
    krav(await page.getByRole("button", { name: "Redigera", exact: true }).count() === 0 && await panelRubrik() === "Styrelsemöte", `${namn}: utan onRedigera finns en penna (${await page.getByRole("button", { name: "Redigera", exact: true }).count()} st), eller panelen ritades inte.`);

    // ── (b) redigeringspanelen ────────────────────────────────────────────────────────────────────────────────────
    await ga("?handelse=mote");
    await page.getByRole("button", { name: "Redigera", exact: true }).click();
    await page.waitForSelector("[data-skapa-panel]");
    await page.waitForTimeout(300);
    krav(param("skapa") === "handelse" && param("redigera") === "mote" && param("handelse") === "mote", `${namn}: adressen är skapa=${param("skapa")}, redigera=${param("redigera")}, handelse=${param("handelse")}, väntat handelse, mote och mote.`);
    const e = await page.evaluate(() => {
      const p = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-panel]"));
      const r = (/** @type {Element | null} */ el) => { const b = el && el.getBoundingClientRect(); return b ? { l: b.left, t: b.top, b: b.bottom, w: b.width, h: b.height } : null; };
      // ⛔ 0.329.0 (cllp/lifehub.app#1348): panelens väg ut är krysset i huvudet (`[data-panel-stang]`), inte "‹ Tillbaka". Samma golv.
      const tillbaka = p.querySelector("[data-panel-stang]");
      const h2 = p.querySelector("h2");
      const falt = [...p.querySelectorAll("input")].map((i) => /** @type {HTMLInputElement} */ (i).value);
      const knappar = [...p.querySelectorAll("[data-skapa-knappar] button")].map((b) => (b.textContent || "").trim());
      const kal = [...p.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") || "").startsWith("Kalender:"));
      const krav = p.querySelector('[data-krav-svar] [role="switch"]');
      return {
        rubrik: h2 ? (h2.textContent || "").trim() : null, tillbaka: r(tillbaka || null), tillbakaNamn: tillbaka ? tillbaka.getAttribute("aria-label") : null, h2: r(h2), falt, knappar, kalender: kal ? kal.getAttribute("aria-label") : null,
        kravSvar: krav ? String(/** @type {HTMLInputElement} */ (krav).checked || krav.getAttribute("aria-checked") === "true") : null, etiketter: p.querySelectorAll("[data-app-formular] label").length, over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        props: /** @type {any} */ (window).__redigeraProps, vyDold: !!document.querySelector("[hidden] [data-vy]"), harNy: /Ny händelse/.test(p.textContent || ""),
      };
    });
    matt.push(`${namn}: redigeringspanel "${e.rubrik}", krysset ${e.tillbaka && `${e.tillbaka.w.toFixed(0)}x${e.tillbaka.h.toFixed(0)}`}, fält ${JSON.stringify(e.falt)}, ${e.kalender}, Kräv svar ${e.kravSvar}, knappar ${JSON.stringify(e.knappar)}`);
    krav(e.rubrik === "Redigera händelse" && !e.harNy, `${namn}: rubriken är ${JSON.stringify(e.rubrik)}${e.harNy ? " och texten Ny händelse finns i panelen" : ""}, väntat Redigera händelse.`);
    krav(
      !!e.tillbaka && e.tillbaka.h >= 43.5 && e.tillbaka.w >= 43.5 && !!e.h2 && e.tillbaka.t < e.h2.t + 60 && e.tillbaka.l >= e.h2.l + e.h2.w - 0.5 && (e.tillbakaNamn === "Stäng" || e.tillbakaNamn === "Close"),
      `${namn}: krysset i redigeringspanelen ${e.tillbaka ? `${e.tillbaka.w.toFixed(0)}x${e.tillbaka.h.toFixed(0)} px, ${JSON.stringify(e.tillbakaNamn)}` : "saknas"}${e.h2 ? "" : ", rubriken saknas"}. Väntat Stäng, minst 44x44 px, på rubrikens rad till höger om den.`,
    );
    krav(e.falt.includes("Styrelsemöte"), `${namn}: formuläret är inte förifyllt ur händelsen (fälten ${JSON.stringify(e.falt)}), väntat rubriken Styrelsemöte.`);
    krav(e.kalender === "Kalender: Styrelsen" && e.kravSvar === "true", `${namn}: skalets val är ${JSON.stringify([e.kalender, e.kravSvar])}, väntat Kalender: Styrelsen och Kräv svar på (ifyllda ur händelsen).`);
    krav(!!e.props && e.props.redigera === "mote" && e.props.typ === "mote" && e.props.kalender?.id === "styrelse" && e.props.kravSvar === true, `${namn}: formuläret fick ${JSON.stringify(e.props)}, väntat redigera mote, typ mote, kalender styrelse och Kräv svar sant.`);
    krav(e.knappar.includes("Avbryt") && e.knappar.includes("Spara"), `${namn}: knappraden är ${JSON.stringify(e.knappar)}, väntat Avbryt och Spara.`);
    krav(e.over <= 0 && e.etiketter >= 4, `${namn}: redigeringspanelen flödar över ${e.over} px, eller bara ${e.etiketter} fältetiketter mättes (golv 4: Rubrik, Datum, Från, Till).`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `handelse-redigera-formular-${vp.width}.png`), fullPage: true });

    // ── (c) Krysset (#1348, förut Tillbaka) och webbläsarens bakåt: utan att spara ─────────────────────────────────
    const rubrikFalt = page.locator("[data-skapa-panel] input").first();
    await rubrikFalt.fill("Osparad rubrik");
    await page.locator("[data-skapa-panel] [data-panel-stang]").click();
    await page.waitForTimeout(300);
    krav(await panelRubrik() === "Styrelsemöte" && param("redigera") === null && param("skapa") === null && param("handelse") === "mote" && await page.locator("[data-skapa-panel]").count() === 0, `${namn}: efter Tillbaka är händelsens rubrik ${JSON.stringify(await panelRubrik())}, adressen skapa=${param("skapa")}, redigera=${param("redigera")}, handelse=${param("handelse")}. Väntat Styrelsemöte (osparat) och bara handelse=mote.`);
    await page.getByRole("button", { name: "Redigera", exact: true }).click();
    await page.waitForSelector("[data-skapa-panel]");
    await page.goBack();
    await page.waitForTimeout(300);
    krav(await panelRubrik() === "Styrelsemöte" && await page.locator("[data-skapa-panel]").count() === 0, `${namn}: webbläsarens bakåt ur redigeringspanelen visar ${JSON.stringify(await panelRubrik())}, väntat händelsepanelen oförändrad.`);
    krav(await page.evaluate(() => /** @type {any} */ (window).__sparade.length) === 0, `${namn}: något sparades utan att någon tryckt Spara.`);

    // ── (d) Spara ─────────────────────────────────────────────────────────────────────────────────────────────────
    await page.getByRole("button", { name: "Redigera", exact: true }).click();
    await page.waitForSelector("[data-skapa-panel]");
    await page.waitForTimeout(200);
    await page.locator("[data-skapa-panel] input").first().fill("Flyttat styrelsemöte");
    await page.locator("[data-skapa-panel]").getByRole("button", { name: "Spara" }).click();
    await page.waitForTimeout(400);
    const sp = await page.evaluate(() => /** @type {any} */ (window).__sparade);
    krav(sp.length === 1 && sp[0].id === "mote" && sp[0].rubrik === "Flyttat styrelsemöte" && sp[0].kalenderId === "styrelse" && sp[0].kravSvar === true, `${namn}: sparat ${JSON.stringify(sp)}, väntat en ändring av mote med den nya rubriken, kalendern och Kräv svar kvar.`);
    krav(await panelRubrik() === "Flyttat styrelsemöte" && param("redigera") === null && param("skapa") === null && await page.locator("[data-skapa-panel]").count() === 0, `${namn}: efter Spara visar panelen ${JSON.stringify(await panelRubrik())}, adressen skapa=${param("skapa")}, redigera=${param("redigera")}. Väntat Flyttat styrelsemöte och ingen redigeringspanel.`);
    krav(await page.evaluate(() => /** @type {any} */ (window).__redigeraProps?.redigera) === "mote", `${namn}: formuläret fick aldrig redigera=mote.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `handelse-redigera-efter-${vp.width}.png`), fullPage: true });
    krav(fel.length === 0, `${namn}: sidan kastade: ${fel[0]}`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}
}
await handelseRedigeringYta();

// ══ 37. MODULERNAS TYPBIDRAG MÄRKS «från <modul>» VID 390 OCH 1280 PX (0.42.0, #217) ══════════════════════════════════════════
// CP 2026-10-01 (en skärmbild av "Nytt ärende"): "Vissa av dessa typer kommer ju med modulerna? Ekonomi t ex." Ett bidrag från en modul får
// inte se ut som en fri kategori. Scenen `modultyper` är valen som ett skapa-formulär ritar dem (OpsRadioGroup med `typerTillValg`) och ägarens
// lista (`OpsModulTyper`). Krav, vid båda bredderna:
//   (a) VALEN: de två egna typerna (Ärende, Bugg) saknar märke, de två bidragen bär «från Ekonomi» som hjälptext på sin rad, och märket är
//       samma ord i listan under.
//   (b) LISTAN: varje rad har en pill med «från Ekonomi», knapparna Byt namn och Dölj är minst 44 px höga.
//   (c) DÖLJ: efter ett tryck på Dölj på första raden försvinner bidraget ur valen men står kvar i listan som «från Ekonomi, dold» med knappen Visa,
//       och Visa ger tillbaka det.
//   (d) INGEN horisontell överflödning, och det långa bidragsnamnet bryts inom fönstret.
// Golv: minst 4 val, 2 listrader.
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const namn = `modultyper ${vp.width}`;
  const { page, context } = await oppna("modultyper", vp);
  try {
    await page.waitForSelector("[data-modultyp-val] label", { timeout: 4000 });
    const las = () =>
      page.evaluate(() => {
        const val = [...document.querySelectorAll("[data-modultyp-val] label")].map((l) => ({
          titel: (l.querySelector(".text-etikett")?.textContent || "").trim(),
          hint: (l.querySelector(".text-hjalp")?.textContent || "").trim(),
          rakt: l.getBoundingClientRect().right,
        }));
        const rader = [...document.querySelectorAll("[data-modultyp-lista] li")].map((li) => ({
          namn: (li.querySelector("span.font-medium")?.textContent || "").trim(),
          pill: (li.querySelector("span.rounded-full:not(.size-2)")?.textContent || "").trim(),
          knappar: [...li.querySelectorAll("button")].map((b) => ({ text: (b.textContent || "").trim(), h: Math.round(b.getBoundingClientRect().height) })),
          rakt: li.getBoundingClientRect().right,
        }));
        return { val, rader, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, bredd: window.innerWidth };
      });
    const fore = await las();
    matt.push(`${namn}: val ${JSON.stringify(fore.val.map((v) => [v.titel, v.hint]))}, lista ${JSON.stringify(fore.rader.map((r) => [r.namn, r.pill]))}, knapphöjd ${fore.rader[0]?.knappar.map((k) => k.h).join("/")}, överflöde ${fore.over} px`);
    krav(fore.val.length >= 4 && fore.rader.length >= 2, `${namn}: ${fore.val.length} val och ${fore.rader.length} listrader, väntat minst 4 och 2 (golv).`);
    krav(fore.val.filter((v) => v.hint === "").map((v) => v.titel).join() === "Ärende,Bugg", `${namn}: valen utan märke är ${JSON.stringify(fore.val.filter((v) => v.hint === "").map((v) => v.titel))}, väntat bara de egna (Ärende, Bugg).`);
    krav(fore.val.filter((v) => v.hint === "från Ekonomi").length === 2, `${namn}: ${fore.val.filter((v) => v.hint === "från Ekonomi").length} val bär «från Ekonomi», väntat 2.`);
    krav(fore.rader.every((r) => r.pill === "från Ekonomi"), `${namn}: listradernas märke är ${JSON.stringify(fore.rader.map((r) => r.pill))}, väntat «från Ekonomi» på alla.`);
    krav(fore.rader.every((r) => r.knappar.length === 2 && r.knappar.every((k) => k.h >= 44)), `${namn}: knapparna i listan är ${JSON.stringify(fore.rader.map((r) => r.knappar))}, väntat Byt namn och Dölj, minst 44 px höga.`);
    krav(fore.over <= 0 && fore.val.every((v) => v.rakt <= fore.bredd) && fore.rader.every((r) => r.rakt <= fore.bredd), `${namn}: sidan flödar över ${fore.over} px horisontellt, eller en rad går utanför fönstret.`);

    await page.locator("[data-modultyp-lista]").getByRole("button", { name: "Dölj" }).first().click();
    await page.waitForTimeout(100);
    const dold = await las();
    matt.push(`${namn} efter Dölj: val ${JSON.stringify(dold.val.map((v) => v.titel))}, lista ${JSON.stringify(dold.rader.map((r) => [r.namn, r.pill]))}`);
    krav(dold.val.length === fore.val.length - 1, `${namn}: efter Dölj är det ${dold.val.length} val, väntat ${fore.val.length - 1}.`);
    krav(dold.rader.length === fore.rader.length && dold.rader[0].pill === "från Ekonomi, dold" && dold.rader[0].knappar.some((k) => k.text === "Visa"), `${namn}: efter Dölj visar första raden ${JSON.stringify(dold.rader[0])}, väntat «från Ekonomi, dold» med knappen Visa.`);
    await page.locator("[data-modultyp-lista]").getByRole("button", { name: "Visa" }).first().click();
    await page.waitForTimeout(100);
    const igen = await las();
    krav(igen.val.length === fore.val.length && igen.rader[0].pill === "från Ekonomi", `${namn}: efter Visa är det ${igen.val.length} val och första radens märke ${JSON.stringify(igen.rader[0]?.pill)}, väntat tillbaka som före.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `modultyper-${vp.width}.png`), fullPage: true });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 38. APPRADEN I KALENDERN VID 390 OCH 1280 PX (0.54.0, #244 beslut B och C) ═══════════════════════════════════════════════
// CP 2026-10-04: "Om man har många appar i en grupp. Hur skall det då funka?" Sex appar: fyra i raden, två under Fler. Mätt:
// raden är EN rad (alla knappar på samma höjd), knapparna är minst 44 px höga på telefon, sidan flödar inte i sidled, och ett
// tryck på en app tar bort dess poster ur dagen och sparar valet under gruppen. jsdom kör ingen CSS, så höjd och radbrytning
// går bara att se här.
for (const [namn, vp] of /** @type {const} */ ([["apparaden 390 px", { width: 390, height: 844 }], ["apparaden 1280 px", { width: 1280, height: 900 }]])) {
  const { page, context } = await oppna("kalender-appar", vp);
  try {
    await page.waitForSelector("[data-kalender-appar]", { timeout: 4000 });
    const las = () => page.evaluate(() => {
      const rad = /** @type {HTMLElement} */ (document.querySelector("[data-kalender-appar]"));
      const knappar = [...rad.querySelectorAll("button")].map((b) => { const r = b.getBoundingClientRect(); return { text: (b.textContent || "").trim(), top: Math.round(r.top), h: r.height, r: r.right, pressed: b.getAttribute("aria-pressed") }; });
      const dag = document.querySelector('[data-cal-day="2026-10-12"]');
      return { knappar, radR: rad.getBoundingClientRect().right, scroll: document.documentElement.scrollWidth, klient: document.documentElement.clientWidth, dag: dag ? dag.getAttribute("aria-label") : null };
    });
    const fore = await las();
    matt.push(`${namn}: ${JSON.stringify(fore.knappar.map((k) => [k.text, k.top, Math.round(k.h)]))}, dagen ${fore.dag}`);
    const appknappar = fore.knappar.filter((k) => k.pressed !== null);
    krav(appknappar.length >= 2 && appknappar.length <= 4, `${namn}: ${appknappar.length} appknappar i raden, väntat 2 till 4 (så många som ryms, resten under Fler).`);
    if (vp.width >= 1024) krav(appknappar.length === 4, `${namn}: ${appknappar.length} appknappar på en bred skärm, väntat 4.`);
    krav(fore.knappar.some((k) => /^Fler/.test(k.text)), `${namn}: ingen Fler-knapp med sex appar.`);
    krav(new Set(fore.knappar.map((k) => k.top)).size === 1, `${namn}: knapparna står på ${new Set(fore.knappar.map((k) => k.top)).size} olika höjder, väntat en rad.`);
    if (vp.width < 768) krav(fore.knappar.every((k) => k.h >= 43.5), `${namn}: en knapp är ${Math.min(...fore.knappar.map((k) => k.h))} px hög, väntat minst 44 på telefon.`);
    krav(fore.scroll <= fore.klient, `${namn}: sidan flödar i sidled, scrollWidth ${fore.scroll} > clientWidth ${fore.klient}.`);
    // ⛔ VARJE KNAPP HELT INOM SKÄRMEN. Första versionen klippte "Planering" och sköt Fler utanför 390 px, och raden rullade i
    // sidled utan att det syntes. Höjd och radbrytning var gröna genom hela felet.
    const utanfor = fore.knappar.filter((k) => k.r > vp.width - 15.5);
    krav(utanfor.length === 0, `${namn}: ${utanfor.map((k) => `${k.text} slutar på ${k.r.toFixed(0)}`).join(", ")}, väntat inom ${vp.width - 16} px (sidans marginal).`);
    krav(fore.knappar.some((k) => /^Fler/.test(k.text) && k.r <= vp.width - 15.5), `${namn}: Fler syns inte inom skärmen, så de dolda apparna går inte att nå.`);
    await page.getByRole("button", { name: "Ekonomi", exact: true }).click();
    await page.waitForTimeout(150);
    const efter = await las();
    const sparat = await page.evaluate(() => window.__lagring["ops-kalender-dolda-appar:g1"] ?? null);
    matt.push(`${namn} efter Ekonomi: dagen ${efter.dag}, sparat ${sparat}`);
    krav(efter.knappar.find((k) => k.text === "Ekonomi")?.pressed === "false", `${namn}: Ekonomi är inte markerad som dold efter trycket.`);
    krav(efter.dag !== fore.dag, `${namn}: den 12 oktober säger samma sak före och efter att Ekonomi dolts (${efter.dag}). Kvittot ska inte räknas.`);
    krav(sparat === '["ekonomi"]', `${namn}: valet sparades som ${sparat}, väntat ["ekonomi"] under gruppen g1.`);
    // ⛔ RADEN BYTER INTE INNEHÅLL AV ETT TRYCK: samma appar i samma ordning före och efter (första mätningen flyttade Ekonomi
    // in under Fler när Visa alla dök upp).
    const appar = (/** @type {{ knappar: { text: string, pressed: string | null }[] }} */ x) => x.knappar.filter((k) => k.pressed !== null).map((k) => k.text);
    krav(JSON.stringify(appar(efter)) === JSON.stringify(appar(fore)), `${namn}: raden bytte innehåll av trycket: ${JSON.stringify(appar(fore))} blev ${JSON.stringify(appar(efter))}.`);
    const visaAlla = efter.knappar.some((k) => k.text === "Visa alla") || (await page.locator("[data-appar-fler]").count()) > 0;
    krav(visaAlla, `${namn}: Visa alla går inte att nå när en app är dold (varken i raden eller under Fler).`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `apprad-${vp.width}.png`), clip: { x: 0, y: 0, width: vp.width, height: Math.min(vp.height, 420) } });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 39. TALK VID 390 OCH 1280 PX (0.57.0, cllp/lifehub.app#2) ════════════════════════════════════════════════════════════════
// CP 2026-10-04: långtryck på plusset visar bara TALK, ett fält kommer fram och ligger kvar när man släpper, mikrofonen
// skickar. ⛔ 0.103.0: på telefon är mittknappen en mikrofon och ett tryck startar fältet. På dator finns ingen bottenrad, så fältet öppnas ur
// raden "TALK, prata in" i huvudets plus. Mätt: fältet står helt inom skärmen och OVANFÖR bottenraden (ett fält under tummen
// som täcker plusset hade gjort att man inte ser var man tryckte), knapparna är minst 44 px, och sidan flödar inte i sidled.
for (const [namn, vp] of /** @type {const} */ ([["TALK 390 px", { width: 390, height: 844 }], ["TALK 1280 px", { width: 1280, height: 900 }]])) {
  const { page, context } = await oppna("talk", vp);
  try {
    if (vp.width < 768) {
      // ⛔ 0.103.0: MITTKNAPPEN ÄR EN MIKROFON, och ett vanligt tryck startar TALK. CP 2026-10-14, "kör": "TALK med Microfon-ikon
      // direkt". Hållet som mättes här (knappen visade TALK medan fingret låg kvar) finns inte längre från mittknappen.
      const mik = page.locator("[data-talk-knapp]");
      await mik.waitFor({ timeout: 4000 });
      const fore = await mik.evaluate((b) => ({ namn: b.getAttribute("aria-label"), lage: b.getAttribute("data-talk-knapp"), svg: Boolean(b.querySelector("svg")) }));
      matt.push(`${namn}: mittknappen före trycket ${JSON.stringify(fore)}`);
      // ⛔ #382: ytan har `skapa`, så ett långtryck öppnar skapa-listan och namnet säger det.
      const vantatNamn = "TALK, prata in. Håll inne för att skapa";
      krav(fore.namn === vantatNamn && fore.lage === "vila" && fore.svg, `${namn}: mittknappen heter ${JSON.stringify(fore.namn)} i läget ${fore.lage}, väntat ${JSON.stringify(vantatNamn)} i vila med en ikon.`);
      // ⛔ ÄNDRAT 0.104.0: INGET PLUS PÅ MITTKNAPPEN. CP 2026-10-14: "Sak bara vi måste ta bort plusset till plus-knappen. Den ser
      // bara skräpig ut." I 0.103.0 krävdes här ett plus bakom mikrofonen (#382, "en stor mikrofon och liksom lite bakomliggande ett
      // plus"). Kraven och mätningen står i `scripts/lib/mittknappMatt.mjs`, samma som `mikrofon-montage.mjs` läser: knappen 56 px,
      // inget plus, mikrofonen 30 till 32 px mitt i cirkeln, och namnet nämner långtrycket.
      const plusMatt = await mik.evaluate(matMittknappen);
      const plusKrav = kravPaMittknappen(plusMatt);
      for (const rad of plusKrav.rader) matt.push(`${namn}: ${rad}`);
      for (const f of plusKrav.fel) krav(false, `${namn}: ${f}`);
      krav(plusKrav.rader.length > 0, `${namn}: mittknappen mättes inte (${JSON.stringify(plusMatt)}).`);
      // ⛔ TANGENTBORDET (granskningen av PR 383, MÅSTE 1): Shift+F10 öppnar skapa-listan i en riktig webbläsare, och dess egen
      // kontextmeny läggs inte ovanpå (det syns inte i en skärmbild, men `contextmenu` ska vara stoppad).
      const tangentAttr = await mik.evaluate((b) => ({ popup: b.getAttribute("aria-haspopup"), kort: b.getAttribute("aria-keyshortcuts") }));
      krav(tangentAttr.popup === "dialog" && tangentAttr.kort === "Shift+F10", `${namn}: mittknappen har aria-haspopup ${tangentAttr.popup} och aria-keyshortcuts ${tangentAttr.kort}, väntat dialog och Shift+F10.`);
      await mik.focus();
      await page.keyboard.press("Shift+F10");
      const lista = page.getByRole("dialog", { name: "Skapa" });
      await lista.waitFor({ timeout: 4000 });
      matt.push(`${namn}: Shift+F10 på mittknappen öppnade skapa-listan`);
      await page.keyboard.press("Escape");
      await lista.waitFor({ state: "detached", timeout: 4000 });
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-mikrofon-${vp.width}.png`) });
      await mik.click();
    } else {
      // ⛔ 0.78.0 (lane 19): huvudets plus har ingen TALK-rad på bred skärm. Raden ska vara borta, och vägen in är
      // mikrofonknappen i huvudet (#276), som gör exakt det raden gjorde.
      await page.locator("header").getByRole("button", { name: "Skapa" }).first().click();
      const dialog = page.locator('[role="dialog"]').first();
      await dialog.waitFor({ timeout: 4000 });
      const rader = await dialog.getByRole("button", { name: "TALK, prata in" }).count();
      krav(rader === 0, `${namn}: huvudets plus har ${rader} rad "TALK, prata in", väntat ingen sedan 0.78.0.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-skapa-${vp.width}.png`), clip: { x: vp.width - 640, y: 0, width: 640, height: 360 } });
      await page.keyboard.press("Escape");
      const mik = page.locator('header button[aria-label^="TALK"]:visible').first();
      await mik.waitFor({ timeout: 4000 });
      await mik.click();
    }
    await page.waitForSelector("[data-ops-talk]", { timeout: 4000 });
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const falt = /** @type {HTMLElement} */ (document.querySelector("[data-ops-talk]"));
      const fr = falt.getBoundingClientRect();
      const nav = [...document.querySelectorAll("nav")].find((n) => getComputedStyle(n).position === "fixed" && n.getBoundingClientRect().bottom >= window.innerHeight - 2 && getComputedStyle(n).display !== "none");
      const knappar = [...falt.querySelectorAll("button")].filter((b) => !b.getAttribute("aria-label")?.startsWith("Fäll")).map((b) => { const r = b.getBoundingClientRect(); return { namn: b.getAttribute("aria-label"), w: r.width, h: r.height }; });
      return { lage: falt.getAttribute("data-lage"), l: fr.left, r: fr.right, t: fr.top, b: fr.bottom, navTopp: nav ? nav.getBoundingClientRect().top : null, knappar, prickar: falt.querySelectorAll("[data-talk-prickar] > span").length, scroll: document.documentElement.scrollWidth, klient: document.documentElement.clientWidth };
    });
    matt.push(`${namn}: fältet ${m.lage} ${m.l.toFixed(0)}..${m.r.toFixed(0)} x ${m.t.toFixed(0)}..${m.b.toFixed(0)}, bottenraden från ${m.navTopp}, knappar ${JSON.stringify(m.knappar.map((k) => [k.namn, Math.round(k.w), Math.round(k.h)]))}, ${m.prickar} prickar`);
    krav(m.lage === "lyssnar", `${namn}: fältet är i läget ${m.lage} efter trycket, väntat lyssnar.`);
    krav(m.l >= 0 && m.r <= vp.width && m.b <= vp.height, `${namn}: fältet går utanför skärmen (${m.l.toFixed(0)}..${m.r.toFixed(0)}, botten ${m.b.toFixed(0)}).`);
    if (m.navTopp !== null) krav(m.b <= m.navTopp, `${namn}: fältet slutar på ${m.b.toFixed(0)} och bottenraden börjar på ${m.navTopp.toFixed(0)}. Fältet ska stå ovanför.`);
    if (vp.width < 768) krav(m.navTopp !== null, `${namn}: ingen bottenrad hittades på telefon.`);
    krav(["Inställningar för TALK", "Klar, spara inspelningen", "Avbryt"].every((n) => m.knappar.some((k) => k.namn === n)), `${namn}: knapparna är ${JSON.stringify(m.knappar.map((k) => k.namn))}, väntat kugghjul, Klar och Avbryt.`);
    krav(m.knappar.every((k) => k.w >= 43.5 && k.h >= 43.5), `${namn}: en knapp i fältet är mindre än 44 px (${JSON.stringify(m.knappar)}).`);
    krav(m.prickar >= 10, `${namn}: ${m.prickar} prickar, väntat minst 10.`);
    krav(m.scroll <= m.klient, `${namn}: sidan flödar i sidled, scrollWidth ${m.scroll} > clientWidth ${m.klient}.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-falt-${vp.width}.png`) });
    await page.getByRole("button", { name: "Klar, spara inspelningen" }).click();
    await page.waitForFunction(() => Array.isArray(window.__talk) && window.__talk.length === 1);
    const underSpar = await page.locator("[data-ops-talk]").innerText();
    krav(/Sparat|Sparar/.test(underSpar), `${namn}: efter Klar stod det ${JSON.stringify(underSpar)}, väntat Sparar eller Sparat.`);
    await page.waitForSelector("[data-ops-talk]", { state: "detached", timeout: 4000 });
    const skickat = await page.evaluate(() => ({ talk: window.__talk }));
    krav(skickat.talk.length === 1 && skickat.talk[0].mimeType === "audio/webm", `${namn}: appen fick ${JSON.stringify(skickat.talk)}, väntat ett ljud.`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 40. TILLÄGG PÅ HÄNDELSEYTAN OCH "SYNS PÅ" I INSTÄLLNINGARNA (0.60.0, #251, beslut 0003) ═════════════════════════════════
// En app pluggar in i platser ytan erbjuder och ändrar aldrig själva ytan. Mätt i byggd scen: den påslagna modulens sektion står
// EFTER informationsrutan med sin rubrik, den avslagna modulens komponent anropas aldrig, plussets händelsedel bär åtgärden direkt
// under Ny händelse och ett tryck stänger menyn, och inställningslistan visar alla appar med en härledd "Syns på"-rad. jsdom kör
// ingen CSS, så ordningen på skärmen och att inget flödar i sidled går bara att se här.
for (const [namn, vp] of /** @type {const} */ ([["tilläggen 390 px", { width: 390, height: 844 }], ["tilläggen 1280 px", { width: 1280, height: 900 }]])) {
  const { page, context } = await oppna("tillagg", vp);
  try {
    const fel = /** @type {string[]} */ ([]);
    page.on("pageerror", (e) => fel.push(String(e.message)));
    await page.waitForSelector('[data-tillagg="omrostning:rostning"], [data-saknas="tillaggFor"]', { timeout: 4000 });
    const s = await page.evaluate(() => {
      const sek = /** @type {HTMLElement | null} */ (document.querySelector('section[data-tillagg="omrostning:rostning"]'));
      const info = /** @type {HTMLElement | null} */ (document.querySelector("[data-handelseinfo]"));
      const rubrik = sek ? sek.querySelector("h2") : null;
      const prov = sek ? sek.querySelector("[data-provtillagg]") : null;
      return {
        saknas: !!document.querySelector('[data-saknas="tillaggFor"]'),
        sek: sek ? { t: sek.getBoundingClientRect().top, r: sek.getBoundingClientRect().right } : null,
        infoB: info ? info.getBoundingClientRect().bottom : null,
        efterInfo: !!(sek && info && info.compareDocumentPosition(sek) & Node.DOCUMENT_POSITION_FOLLOWING),
        rubrik: rubrik ? (rubrik.textContent || "").trim() : null,
        namngiven: sek ? document.getElementById(sek.getAttribute("aria-labelledby") || "") === rubrik : false,
        props: prov ? [prov.getAttribute("data-handelse"), prov.getAttribute("data-grupp")] : null,
        rader: prov ? prov.children.length : 0,
        avslagen: !!document.querySelector('[data-provtillagg="avslagen"]') || /** @type {any} */ (window).__avslagenAnropad === true,
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    matt.push(`${namn}: sektionen ${JSON.stringify(s.sek)}, informationsrutan slutar ${s.infoB}, rubrik ${JSON.stringify(s.rubrik)}, props ${JSON.stringify(s.props)}`);
    krav(!s.saknas, `${namn}: den byggda versionen saknar tillaggFor, så inga tillägg kan ritas.`);
    krav(!!s.sek && s.efterInfo && s.infoB !== null && s.sek.t >= s.infoB, `${namn}: Omröstningens sektion ${s.sek ? `börjar ${s.sek.t.toFixed(0)}` : "saknas"}, informationsrutan slutar ${s.infoB}. Väntat sektionen efter rutan.`);
    krav(s.rubrik === "Omröstning" && s.namngiven, `${namn}: sektionens rubrik är ${JSON.stringify(s.rubrik)}${s.namngiven ? "" : " och namnger inte sektionen"}, väntat Omröstning ur manifestets etikett.`);
    krav(JSON.stringify(s.props) === '["mote","g1"]' && s.rader >= 2, `${namn}: komponenten fick ${JSON.stringify(s.props)} och ritade ${s.rader} rader, väntat händelsen mote och gruppen g1, minst 2 rader (golv).`);
    krav(!s.avslagen, `${namn}: den avslagna modulen Anteckningar ritades eller anropades.`);
    krav(s.over <= 0 && !!s.sek && s.sek.r <= vp.width, `${namn}: sidan flödar över ${s.over} px, eller sektionen går utanför fönstret.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `handelse-sektion-${vp.width}.png`), fullPage: true });

    // (cllp/lifehub.app#1473) På telefon är händelsen en detalj: bottenraden med plusset är borta, så plusmenyn finns inte att öppna härifrån. Åtgärden mäts på dator.
    const harPlus = (await page.getByRole("button", { name: "Skapa", exact: true }).count()) > 0;
    if (vp.width < 768) krav(!harPlus, `${namn}: på telefon ska händelsen vara ett detaljläge utan plus i bottenraden (#1473), men Skapa finns.`);
    if (harPlus) {
      await page.getByRole("button", { name: "Skapa", exact: true }).last().click();
      await page.waitForSelector('[data-tillagg="omrostning:ny"]', { timeout: 3000 }).catch(() => {});
      const p = await page.evaluate(() => {
        const knapp = (/** @type {string} */ t) => [...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === t && b.getBoundingClientRect().height > 0);
        const ny = knapp("Ny händelse");
        const atg = knapp("Ny datumomröstning");
        const r = (/** @type {Element | undefined} */ e) => (e ? { t: e.getBoundingClientRect().top, b: e.getBoundingClientRect().bottom, h: e.getBoundingClientRect().height, r: e.getBoundingClientRect().right } : null);
        return { ny: r(ny), atg: r(atg), grupp: atg ? atg.closest("[data-tillagg]")?.getAttribute("aria-label") ?? null : null, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      matt.push(`${namn}, plusset: Ny händelse ${JSON.stringify(p.ny)}, Ny datumomröstning ${JSON.stringify(p.atg)}`);
      krav(!!p.ny && !!p.atg && p.atg.t >= p.ny.b - 1 && p.atg.t - p.ny.b < 12, `${namn}: åtgärden ${p.atg ? `börjar ${p.atg.t.toFixed(0)}` : "saknas"} och Ny händelse ${p.ny ? `slutar ${p.ny.b.toFixed(0)}` : "saknas"}. Väntat raden direkt under Ny händelse.`);
      // Telefonens ark kräver 44 px. Skrivbordets popover har 40 px rader, och åtgärden ska då vara lika hög som Ny händelse.
      krav(!!p.atg && !!p.ny && p.atg.h >= (vp.width < 768 ? 43.5 : p.ny.h - 0.5) && p.atg.r <= vp.width, `${namn}: åtgärdens rad är ${p.atg ? `${p.atg.h.toFixed(0)} px hög och slutar ${p.atg.r.toFixed(0)}` : "borta"}, väntat ${vp.width < 768 ? "minst 44 px" : "lika hög som Ny händelse"} och inom skärmen.`);
      krav(p.grupp === "Ny datumomröstning", `${namn}: åtgärdens grupp heter ${JSON.stringify(p.grupp)}, väntat manifestets etikett.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `plus-atgard-${vp.width}.png`) });
      await page.getByRole("button", { name: "Ny datumomröstning" }).click();
      await page.waitForTimeout(300);
      const efter = await page.evaluate(() => ({ tryck: /** @type {any} */ (window).__nyRostning ?? 0, kvar: [...document.querySelectorAll('[data-tillagg="omrostning:ny"]')].some((e) => e.getBoundingClientRect().height > 0) }));
      krav(efter.tryck === 1 && !efter.kvar, `${namn}: efter trycket anropades åtgärden ${efter.tryck} gånger${efter.kvar ? " och menyn står kvar" : ""}, väntat en gång och stängd meny.`);
    }
    krav(fel.length === 0, `${namn}: sidan kastade: ${fel[0]}`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}
for (const [namn, vp] of /** @type {const} */ ([["syns på 390 px", { width: 390, height: 844 }], ["syns på 1280 px", { width: 1280, height: 900 }]])) {
  const { page, context } = await oppna("tillagg-installning", vp);
  try {
    await page.waitForSelector("[data-gruppmoduler], [data-saknas]", { timeout: 4000 });
    const l = await page.evaluate(() => [...document.querySelectorAll("[data-gruppmoduler] button[data-modul]")].map((b) => {
      const r = b.getBoundingClientRect();
      const syns = document.getElementById(b.getAttribute("aria-describedby") || "");
      return { id: b.getAttribute("data-modul"), namn: b.getAttribute("aria-label"), syns: syns ? (syns.textContent || "").trim() : null, synsR: syns ? syns.getBoundingClientRect().right : 0, h: r.height, r: r.right, pa: b.getAttribute("aria-pressed") };
    }));
    matt.push(`${namn}: ${JSON.stringify(l.map((x) => [x.id, x.syns, x.pa]))}`);
    krav(l.length >= 3, `${namn}: ${l.length} appar i listan, väntat alla tre (golv 2), också de utan egen yta.`);
    const rad = (/** @type {string} */ id) => l.find((x) => x.id === id);
    krav(rad("omrostning")?.syns === "Syns på: Händelser" && rad("omrostning")?.pa === "true", `${namn}: Datumomröstning säger ${JSON.stringify(rad("omrostning")?.syns)} (påslagen ${rad("omrostning")?.pa}), väntat Syns på: Händelser och påslagen.`);
    krav(rad("anteckningar")?.syns === "Syns på: Händelser" && rad("anteckningar")?.pa === "false", `${namn}: Anteckningar säger ${JSON.stringify(rad("anteckningar")?.syns)} (påslagen ${rad("anteckningar")?.pa}), väntat Syns på: Händelser och avslagen.`);
    krav(rad("ekonomi")?.syns === "Syns på: Egen yta", `${namn}: Ekonomi säger ${JSON.stringify(rad("ekonomi")?.syns)}, väntat Syns på: Egen yta.`);
    krav(l.every((x) => x.h >= 43.5 && x.r <= vp.width && x.synsR <= x.r), `${namn}: en rad är lägre än 44 px eller går utanför skärmen (${JSON.stringify(l.map((x) => [x.id, Math.round(x.h), Math.round(x.r)]))}).`);
    if (bildmapp) {
      await page.locator("[data-gruppmoduler]").scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(bildmapp, `installning-appar-${vp.width}.png`) });
    }
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 41. LAGER OCH TILLGÄNGLIGHET I DAGSRUTAN MOT SS FRÅN 310 TILL 1280 PX (0.61.0, #259 skiva 1) ══════════════════════════════════
// CP 2026-10-06: "Det tog LÅNG tid att få till ikonerna för lager och tillgänglighet särskilt i mobil vy och native med små celler så
// studera det NOGA", och samma morgon "Allt finns i SessionStudio", alltså SS i varje bredd: SS-appen under 640 px, SS webb från.
//
// TELEFON (375 px), förebild `docs/bilder/259/ss-lager-och-tillganglighet-mobil-3.png` (1179 px, 3x av 393 pt), mätt med pixlar:
//   - brickan är 58-60 bildpixlar, alltså 20 pt,
//   - en ensam borta-bricka börjar 11 px (3,7 pt) över rutans överkant och slutar 12 px (4 pt) utanför högerkanten,
//   - lagerbrickan sitter 4 pt högre (`marginTop:-4` alltid), och med båda är det 16 pt mellan överkanterna,
//   - siffrans mitt står 17,5 px (5,8 pt) vänster om rutans mitt.
// ⛔ 4 PX OCH INTE 9. SS-koden säger `top: -9, right: -9`, men klustret ligger i `dayTopRow`, och i React Native räknas en absolut
// position från FÖRÄLDERN, som står innanför rutans kant och padding (1 + 4). Mätningen i bilden avgör, inte siffran i koden.
//
// BRED (1280 px), förebild `docs/bilder/259/ss-tillganglighet-webb-6.png` och SS webb `calView/MonthGrid.jsx:448-536`: ikonerna i
// siffrans rad, till höger, liggande och i flödet, 14 px utan bricka, räknaren efter ikonen, och `N/N` när ingen är borta.
//
// Scenen `kalender-tillganglighet` bär förebild 7:s data (samma dagar med samma markeringar och prickar) och räknar tillgängligheten
// med `tillganglighetForDag` (modellen hela vägen till brickan). Det förebilden inte visar (`9+`, två ensamma lager, söndagen den
// 22 november) ligger i november, utanför förebildens utsnitt.
// Krav, varje del för sig:
// Telefonbredderna är 310, 320, 360, 375 och 393, och 350, 360 och 375 med veckonumren på (granskningen av PR 260: brickan täckte
// siffran vid 360 och 320, och klipptes med veckonummer och under 320). 310 px, och 350 med veckonummer, är golvet (README).
//   (a) telefon: varje bricka är en cirkel på 20 px (22 är fel) med ikonen 10 px, opak yta;
//   (b) telefon: en ensam borta-bricka: överkanten 4 px över rutan och högerkanten max(4, 40 minus rutans bredd) px utanför, alltså
//       SS rakt av från 36 px rutbredd och längre ut under det;
//   (c) telefon: en ensam lagerbricka sitter 4 px högre än en ensam borta-bricka, mätt mot sin ruta, med samma överhäng;
//   (d) telefon: med båda: 16 px mellan överkanterna, borta överst och lagret ovanpå (senare i ordningen);
//   (e) ingen bricka eller ikon skär siffrans glyfer;
//   (e2) ingen bricka skär någon siffra i bild, inte heller grannens (den smala rutans risk), med tillgängligheten på och av;
//   (f) rutans höjd är densamma med och utan brickor, rad och ram (samma dagar med tillgänglighet och lager avslagna);
//   (g) telefon: räknaren ligger inom cirkelns ytterkant, också för `9+`, står 2, 9+ och 2 på mätdagarna, och saknas vid 1;
//   (h) telefon: siffrans ruta 5 px in från rutans vänsterkant och 28 px bred, krympt bara där brickan annars täckt siffran, och
//       vid 393 SS rakt av (28 px, 4 px överhäng) (minst sju rutor mätta);
//   (i) lagrets ram är 2 px: under 640 px täcker den rutans kant, från 640 px står den 3 px innanför den (SS webb `inset-0.5`);
//   (j) den 9 oktober har bara dolda poster och ingen markering; knapparna Tillgänglighet och Kalenderlager är aktiva, och ett tryck
//       på Tillgänglighet tar bort alla borta-markeringar;
//   (k) 1280: inga brickor syns; ikonerna står i siffrans rad (överkant och mitt inom 2 px av siffrans), till höger om den, 14 px,
//       borta före lager, räknarna 2, 12|12 och 2 (siffran som den är, som SS webb), och `N/N` står på en dag utan borta men inte på
//       en dag med borta, och ingen siffra vid 1;
//   (l) telefon: brickan i söndagskolumnen klipps inte av rullytan (förebild 7, den 4 oktober);
//   (m) telefon: en dag som varit tonar bricka och ram till 0,9, en kommande inte (hela cellen, förebild 7; 0,5 till cllp/lifehub.app#1907).
// Golv: minst 8 borta- och 6 lagermarkeringar mätta i varje bredd, och minst 8 rutor i (e).
for (const [vp, vecka] of /** @type {[{ width: number, height: number }, boolean][]} */ ([
  // ⛔ GOLVET: 310 px, och 350 px med veckonumren på, är de smalaste bredder som stöds (README, `OpsCalendar`). Mätt i granskningen
  // av PR 260, tredje varvet: vid 300 px, och vid 340 med veckonummer, är rutan under 31 px, och brickan behöver då så mycket
  // överhäng att den når grannens siffra (e2). Ingen klippning där längre (l), men en bricka över grannens datum är fel ändå.
  [{ width: 310, height: 700 }, false], [{ width: 320, height: 700 }, false], [{ width: 360, height: 780 }, false],
  [{ width: 375, height: 812 }, false], [{ width: 393, height: 852 }, false], [{ width: 1280, height: 900 }, false],
  // ⛔ Med veckonumren på blir rutan smalare och överhänget större (granskningen av PR 260: 4,6 px klippt vid 320, 1,7 vid 340).
  [{ width: 350, height: 740 }, true], [{ width: 360, height: 780 }, true], [{ width: 375, height: 812 }, true],
])) {
  const namn = `lager och tillgänglighet ${vp.width}${vecka ? " med veckonummer" : ""}`;
  const telefon = vp.width < 640;
  const { page, context } = await oppna(vecka ? "kalender-tillganglighet-vecka" : "kalender-tillganglighet", vp);
  try {
    await page.waitForSelector('[data-cal-day="2026-09-24"]', { timeout: 4000 });
    /** @param {string} d */
    const fram = async (d) => {
      await page.locator(`[data-cal-day="${d}"]`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(50);
    };
    /** @param {string} d */
    const las = (d) =>
      page.evaluate((dag) => {
        const c = /** @type {HTMLElement | null} */ (document.querySelector(`[data-cal-day="${dag}"]`));
        if (!c) return null;
        const r = c.getBoundingClientRect();
        const rekt = (/** @type {Element} */ e) => { const x = e.getBoundingClientRect(); return { top: x.top, left: x.left, right: x.right, bottom: x.bottom, w: x.width, h: x.height }; };
        const syns = (/** @type {Element} */ e) => { const x = e.getBoundingClientRect(); return x.width > 0 && x.height > 0; };
        const nr = /** @type {Element} */ (c.querySelector("[data-dagnummer]"));
        // ⛔ SIFFRANS GLYFER, inte dess ruta på 28 px: rutan når i SS också in under brickan (48 pt rutor: rutan slutar 33 pt in och
        // brickan börjar 32 in). Det SS #266 handlade om var att brickan låg över SIFFRAN, och det är den som mäts.
        const intervall = document.createRange();
        intervall.selectNodeContents(nr);
        const glyf = intervall.getBoundingClientRect();
        const ram = c.querySelector("[data-dagram]");
        const narvaro = c.querySelector("[data-narvaro]");
        return {
          cell: rekt(c),
          nummer: rekt(nr),
          glyf: { top: glyf.top, left: glyf.left, right: glyf.right, bottom: glyf.bottom },
          ram: ram ? { ...rekt(ram), kant: parseFloat(getComputedStyle(ram).borderTopWidth), opacitet: parseFloat(getComputedStyle(ram).opacity) } : null,
          brickor: [...c.querySelectorAll("[data-hornmarke]")].filter(syns).map((b) => {
            const svg = b.querySelector("svg");
            const rk = b.querySelector("[data-raknare]");
            const cs = getComputedStyle(b);
            return { id: b.getAttribute("data-hornmarke"), ...rekt(b), radie: parseFloat(cs.borderTopLeftRadius), ikon: svg ? svg.getBoundingClientRect().width : 0, raknare: rk ? { text: rk.textContent, ...rekt(rk) } : null, bakgrund: cs.backgroundColor };
          }),
          rad: [...c.querySelectorAll("[data-indikator]")].filter(syns).map((b) => {
            const svg = /** @type {Element} */ (b.querySelector("svg"));
            const rk = b.querySelector("[data-raknare]");
            return { id: b.getAttribute("data-indikator"), ...rekt(b), ikon: rekt(svg), raknare: rk ? rk.textContent : null };
          }),
          narvaro: narvaro && syns(narvaro) ? { text: narvaro.textContent, ...rekt(narvaro) } : null,
          // Den sammanlagda täckningen (produkten av `opacity` uppåt) för första brickan och för ramen: SS tonar hela rutan.
          tackning: (() => {
            const prod = (/** @type {Element | null} */ e) => { let t = 1; for (let x = e; x; x = x.parentElement) t *= parseFloat(getComputedStyle(x).opacity); return +t.toFixed(3); };
            const b = [...c.querySelectorAll("[data-hornmarke]")].find(syns) || null;
            return { bricka: b ? prod(b) : null, ram: ram ? prod(ram) : null };
          })(),
          // Klipps brickan av någon förälder som klipper (rullytan)? Den del av brickans bredd som syns.
          klippt: (() => {
            const b = [...c.querySelectorAll("[data-hornmarke]")].find(syns);
            if (!b) return null;
            const br = b.getBoundingClientRect();
            let hoger = br.right;
            for (let x = c.parentElement; x; x = x.parentElement) {
              const cs = getComputedStyle(x);
              if (cs.overflowX !== "visible" || cs.overflowY !== "visible") hoger = Math.min(hoger, x.getBoundingClientRect().right);
            }
            return +(br.right - hoger).toFixed(2);
          })(),
          x: r.left,
        };
      }, d);

    // Förebild 7:s dagar, och mätdagarna i november som förebilden inte visar (se scenen).
    const dagar = ["2026-09-24", "2026-10-01", "2026-10-02", "2026-10-03", "2026-10-22", "2026-09-16", "2026-09-23", "2026-10-14", "2026-11-25", "2026-09-30", "2026-10-08", "2026-11-18", "2026-11-19", "2026-10-09", "2026-10-15", "2026-10-04", "2026-11-22"];
    /** @type {Record<string, any>} */
    const m = {};
    for (const d of dagar) {
      await fram(d);
      m[d] = await las(d);
    }
    const alla = dagar.map((d) => m[d]).filter(Boolean);
    const brickor = alla.flatMap((x) => x.brickor.map((/** @type {any} */ b) => ({ ...b, cell: x.cell })));
    const rad = alla.flatMap((x) => x.rad.map((/** @type {any} */ b) => ({ ...b, cell: x.cell, nummer: x.nummer, glyf: x.glyf })));
    const markeringar = telefon ? brickor : rad;
    const antalBorta = markeringar.filter((b) => b.id === "borta").length;
    const antalLager = markeringar.filter((b) => b.id === "lager").length;
    matt.push(`${namn}: ${antalBorta} borta- och ${antalLager} lagermarkeringar, ${brickor.length} synliga brickor, ${rad.length} synliga radikoner`);
    krav(antalBorta >= 8 && antalLager >= 6, `${namn}: ${antalBorta} borta- och ${antalLager} lagermarkeringar mätta, väntat minst 8 och 6 (golv).`);

    if (telefon) {
      matt.push(`${namn}: 24 sep ${JSON.stringify(m["2026-09-24"] && m["2026-09-24"].brickor.map((/** @type {any} */ b) => ({ id: b.id, w: b.w, ovan: +(m["2026-09-24"].cell.top - b.top).toFixed(2), utanfor: +(b.right - m["2026-09-24"].cell.right).toFixed(2), ikon: b.ikon })))}`);
      krav(rad.length === 0, `${namn}: ${rad.length} radikoner syns under 640 px, väntat inga (där är det SS-appens brickor).`);

      // (a)
      const felStorlek = brickor.filter((b) => Math.abs(b.w - 20) > 0.5 || Math.abs(b.h - 20) > 0.5 || b.radie < 9.5 || Math.abs(b.ikon - 10) > 0.5);
      krav(felStorlek.length === 0, `${namn} (a): brickor som inte är en cirkel på 20 px med ikonen 10 px: ${JSON.stringify(felStorlek.slice(0, 3).map((b) => ({ id: b.id, w: b.w, h: b.h, radie: b.radie, ikon: b.ikon })))} (SS pillBadge 20x20, ikon 10).`);
      // Opak: ingen alfakanal under 1, varken som `rgba(r, g, b, a)` eller som `oklab(l a b / a)` (Tailwind 4 skriver det senare).
      const genomskinlig = (/** @type {string} */ f) => f === "transparent" || /,\s*0?\.\d+\)$|,\s*0\)$|\/\s*0?\.\d+\)$|\/\s*0\)$/.test(f);
      krav(brickor.every((b) => !genomskinlig(b.bakgrund)), `${namn} (a): en bricka har genomskinlig bakgrund (${[...new Set(brickor.map((b) => b.bakgrund))].join(", ")}), väntat opak yta (SS colors.surface).`);

      // (b) ensamma borta-brickor
      const ensamBorta = ["2026-09-24", "2026-10-01", "2026-10-02", "2026-10-03", "2026-10-22"].map((d) => m[d]).filter((x) => x && x.brickor.length === 1);
      // ⛔ ÖVERHÄNGET ÄR 4 PX (SS) SÅ LÄNGE RUTAN ÄR MINST 36 PX, OCH 40 MINUS RUTANS BREDD UNDER DET; siffrans ruta krymper i
      // stället där den annars hade täckts (granskningen av PR 260: täckt vid 360 och 320). Se `Hornbrickor`.
      const overhang = (/** @type {number} */ w) => Math.max(4, 40 - w);
      const bAvvik = ensamBorta.map((x) => ({ ovan: +(x.cell.top - x.brickor[0].top).toFixed(2), utanfor: +(x.brickor[0].right - x.cell.right).toFixed(2), vantat: +overhang(x.cell.w).toFixed(2) }));
      krav(ensamBorta.length === 5 && bAvvik.every((a) => Math.abs(a.ovan - 4) <= 0.6 && Math.abs(a.utanfor - a.vantat) <= 0.6), `${namn} (b): ensam borta-bricka ${JSON.stringify(bAvvik)} (${ensamBorta.length} av 5), väntat 4 px över och max(4, 40 minus rutans bredd) px utanför (förebild 3: 3,7 och 4 pt).`);

      // (c) ensam lagerbricka 4 px högre
      const ensamLager = ["2026-09-16", "2026-09-23", "2026-10-14", "2026-11-25"].map((d) => m[d]).filter((x) => x && x.brickor.length === 1 && x.brickor[0].id === "lager");
      const lAvvik = ensamLager.map((x) => ({ ovan: +(x.cell.top - x.brickor[0].top).toFixed(2), utanfor: +(x.brickor[0].right - x.cell.right).toFixed(2), vantat: +overhang(x.cell.w).toFixed(2) }));
      krav(ensamLager.length === 4 && lAvvik.every((a) => Math.abs(a.ovan - 8) <= 0.6 && Math.abs(a.utanfor - a.vantat) <= 0.6), `${namn} (c): ensam lagerbricka ${JSON.stringify(lAvvik)} (${ensamLager.length} av 4), väntat 8 px över (4 högre än borta, SS marginTop:-4 alltid) och samma överhäng som borta.`);

      // (d) båda
      const bada = ["2026-09-30", "2026-10-08", "2026-11-18"].map((d) => m[d]).filter((x) => x && x.brickor.length === 2);
      const dAvvik = bada.map((x) => ({ ordning: x.brickor.map((/** @type {any} */ b) => b.id).join(","), mellan: +(x.brickor[1].top - x.brickor[0].top).toFixed(2), ovan: +(x.cell.top - x.brickor[0].top).toFixed(2) }));
      krav(bada.length === 3 && dAvvik.every((a) => a.ordning === "borta,lager" && Math.abs(a.mellan - 16) <= 0.6 && Math.abs(a.ovan - 4) <= 0.6), `${namn} (d): båda brickorna ${JSON.stringify(dAvvik)} (${bada.length} av 3), väntat borta överst, 16 px mellan överkanterna och borta 4 px över rutan (SS 20 - 4).`);

      // (g) räknaren inom cirkeln
      // ⛔ INOM CIRKELNS YTTERKANT, INTE INOM RINGEN. Med SS-mått (ikon 10, mellanrum 1, siffran 8 px) är `9+` 8,5 px brett och
      // innehållet 19,5 px, mot 16 innanför ring och padding: det når 0,8 px in i ringen på var sida, men aldrig utanför cirkeln.
      // En räknare som skjuter UT ur cirkeln (SS-felet #564: "räknaren sköt ut ur cellen") är röd. ⛔ `9+` och `12` är LIKA BREDA i
      // det här typsnittet (8,5 och 8,3 px), så det är texten som skiljer dem åt, och den mäts på raden under. Det `9+` vinner är att
      // tre siffror (`100`, 12,5 px) aldrig kan uppstå.
      const raknare = brickor.filter((b) => b.raknare);
      const utanfor = raknare.filter((b) => b.raknare.left < b.left - 0.01 || b.raknare.right > b.right + 0.01 || b.raknare.top < b.top || b.raknare.bottom > b.bottom);
      const texter = ["2026-10-08", "2026-11-18", "2026-11-19", "2026-11-25"].map((d) => (m[d] ? m[d].brickor.map((/** @type {any} */ b) => (b.raknare ? b.raknare.text : "")).join("|") : "?"));
      matt.push(`${namn}: räknarna ${JSON.stringify(raknare.map((b) => ({ text: b.raknare.text, vanster: +(b.raknare.left - b.left).toFixed(2), hoger: +(b.right - b.raknare.right).toFixed(2) })))}`);
      krav(raknare.length >= 4 && utanfor.length === 0, `${namn} (g): ${utanfor.length} av ${raknare.length} räknare går ut ur cirkeln: ${JSON.stringify(utanfor.map((b) => ({ text: b.raknare.text, raknare: [b.raknare.left, b.raknare.right], bricka: [b.left, b.right] })))}, väntat alla inom cirkelns ytterkant (golv 4).`);
      krav(JSON.stringify(texter) === JSON.stringify(["2|2", "9+|9+", "2", "2"]), `${namn} (g): räknarna den 8 oktober och 18, 19 och 25 november är ${JSON.stringify(texter)}, väntat ["2|2", "9+|9+", "2", "2"] (förebild 7: den 8 oktober UserX 2 och Layers 2).`);
      const ettor = ["2026-09-24", "2026-10-22", "2026-09-16", "2026-10-14"].map((d) => (m[d] ? m[d].brickor.map((/** @type {any} */ b) => (b.raknare ? b.raknare.text : "")).join("|") : "?"));
      krav(JSON.stringify(ettor) === JSON.stringify(["", "", "", ""]), `${namn} (g): brickorna med en person eller ett lager (24 och 16 sep, 22 och 14 okt) har räknarna ${JSON.stringify(ettor)}, väntat ingen siffra (SS visar den från 2).`);

      // (h) siffran till vänster
      // ⛔ (h) MÄTER SS-GEOMETRIN OCH INTE FÖREBILDENS 5,8 PT. Hur långt siffran står från mitten beror på rutans bredd: i förebilden
      // är rutan 47-48 pt (393 pt, SS-appens rutnät med 16 i sidmarginal och 4 mellan rutorna), här 42 px vid 375 (skalets egen
      // marginal). Det SS bestämmer är att siffran står i en ruta på 28 px som börjar vid innehållets vänsterkant (kant 1, padding 4),
      // och det mäts. Avståndet till mitten skrivs ut och ska vara minst 2 px: en centrerad siffra (0.60.0) är röd.
      const forskj = alla.map((x) => +((x.cell.left + x.cell.right) / 2 - (x.nummer.left + x.nummer.right) / 2).toFixed(2));
      const vanster = alla.map((x) => +(x.nummer.left - x.cell.left).toFixed(2));
      const bredd = alla.map((x) => +x.nummer.w.toFixed(2));
      // 28 px som SS så länge rutan rymmer det, annars clamp(14, 2 x (rutbredd - 10) - 38, 28): se `Hornbrickor`.
      const vantadBredd = alla.map((x) => Math.min(28, Math.max(14, 2 * (x.cell.w - 10) - 38)));
      matt.push(`${namn}: siffrans ruta ${JSON.stringify(vanster)} px in, bredd ${JSON.stringify([...new Set(bredd)])} (väntat ${JSON.stringify([...new Set(vantadBredd.map((w) => +w.toFixed(2)))])}), mitten ${JSON.stringify(forskj)} px vänster om rutans`);
      krav(alla.length >= 7 && vanster.every((v) => Math.abs(v - 5) <= 0.6) && bredd.every((w, i) => Math.abs(w - vantadBredd[i]) <= 0.6), `${namn} (h): siffrans ruta börjar ${JSON.stringify(vanster)} px in med bredden ${JSON.stringify(bredd)}, väntat 5 px in och ${JSON.stringify([...new Set(vantadBredd.map((w) => +w.toFixed(2)))])} px bred (SS dayNumberContainer 28 px först i dayTopRow, krympt bara där brickan annars täckt siffran).`);
      if (vp.width === 393) krav(bredd.every((w) => Math.abs(w - 28) <= 0.6) && bAvvik.every((a) => Math.abs(a.utanfor - 4) <= 0.6), `${namn} (h): vid 393 (förebildens bredd) ska allt vara SS rakt av, siffrans ruta 28 px och överhänget 4 px; mätt ${JSON.stringify([...new Set(bredd)])} och ${JSON.stringify(bAvvik.map((a) => a.utanfor))}.`);

      // (l) brickan i söndagskolumnen sticker ut över rutnätets kant och klipps inte (förebild 7, den 4 oktober)
      const klipp = ["2026-10-04", "2026-11-22"].map((d) => (m[d] ? m[d].klippt : "?"));
      krav(klipp.every((k) => k === 0), `${namn} (l): brickan i söndagskolumnen (4 okt, 22 nov) klipps ${JSON.stringify(klipp)} px av en förälder, väntat 0 (förebild 7: den sticker ut och syns hel).`);

      // (m) det som varit tonas med brickan och ramen, hela cellen på en gång (förebild 7: den 24 september). SS-appen har 0,5, och här är det 0,9 sedan cllp/lifehub.app#1907: med 0,5 gick texten inte att läsa.
      const tack = { forbiBricka: m["2026-09-24"] && m["2026-09-24"].tackning.bricka, forbiRam: m["2026-09-30"] && m["2026-09-30"].tackning.ram, kommandeBricka: m["2026-10-08"] && m["2026-10-08"].tackning.bricka, kommandeRam: m["2026-10-14"] && m["2026-10-14"].tackning.ram };
      matt.push(`${namn}: täckning ${JSON.stringify(tack)}`);
      krav(tack.forbiBricka === 0.9 && tack.forbiRam === 0.9 && tack.kommandeBricka === 1 && tack.kommandeRam === 1, `${namn} (m): täckningen ${JSON.stringify(tack)}, väntat 0,9 för bricka och ram en dag som varit och 1 en kommande dag (cllp/lifehub.app#1907).`);
    } else {
      // (k) raden bredvid siffran
      krav(brickor.length === 0, `${namn} (k): ${brickor.length} hörnbrickor syns från 640 px, väntat inga (SS webb har dem i raden).`);
      const fel = rad.filter((b) => Math.abs(b.ikon.w - 14) > 0.5 || Math.abs(b.top - b.nummer.top) > 2 || Math.abs((b.top + b.bottom) / 2 - (b.nummer.top + b.nummer.bottom) / 2) > 2 || b.left < b.glyf.right || b.right > b.cell.right);
      matt.push(`${namn}: raden ${JSON.stringify(rad.slice(0, 3).map((b) => ({ id: b.id, ikon: b.ikon.w, toppMotSiffran: +(b.top - b.nummer.top).toFixed(2), efterSiffran: +(b.left - b.glyf.right).toFixed(2), fore: +(b.cell.right - b.right).toFixed(2) })))}`);
      krav(fel.length === 0, `${namn} (k): ${fel.length} av ${rad.length} radikoner står fel: ${JSON.stringify(fel.slice(0, 3).map((b) => ({ id: b.id, ikon: b.ikon.w, topp: b.top, siffransTopp: b.nummer.top, vanster: b.left, siffranSlutar: b.glyf.right })))}, väntat 14 px i siffrans rad (inom 2 px), till höger om den och inom rutan (SS MonthGrid.jsx:470).`);
      const ordning = ["2026-09-30", "2026-10-08", "2026-11-18"].map((d) => (m[d] ? m[d].rad.map((/** @type {any} */ b) => b.id).join(",") : "?"));
      const texter = ["2026-10-08", "2026-11-18", "2026-11-19", "2026-11-25"].map((d) => (m[d] ? m[d].rad.map((/** @type {any} */ b) => b.raknare || "").join("|") : "?"));
      krav(JSON.stringify(ordning) === JSON.stringify(["borta,lager", "borta,lager", "borta,lager"]) && JSON.stringify(texter) === JSON.stringify(["2|2", "12|12", "2", "2"]), `${namn} (k): ordningen ${JSON.stringify(ordning)} och räknarna ${JSON.stringify(texter)}, väntat borta före lager och 2|2, 12|12, 2, 2 (SS webb skriver siffran som den är).`);
      const ettorRad = ["2026-10-22", "2026-10-14"].map((d) => (m[d] ? m[d].rad.map((/** @type {any} */ b) => b.raknare || "").join("|") : "?"));
      krav(JSON.stringify(ettorRad) === JSON.stringify(["", ""]), `${namn} (k): raden den 22 oktober (en borta) och 14 oktober (ett lager) har räknarna ${JSON.stringify(ettorRad)}, väntat ingen siffra (SS webb blockedMembers.length > 1).`);
      const n15 = m["2026-10-15"] && m["2026-10-15"].narvaro;
      const n05 = m["2026-09-24"] && m["2026-09-24"].narvaro;
      krav(!!n15 && n15.text === "14/14" && Math.abs(n15.top - m["2026-10-15"].nummer.top) <= 3 && n15.left > m["2026-10-15"].glyf.right && !n05, `${namn} (k): N/N den 15 oktober ${JSON.stringify(n15)}, den 24 september ${JSON.stringify(n05)}, väntat "14/14" i siffrans rad på en dag utan borta och inget på en dag med borta (SS MonthGrid.jsx:529).`);
    }

    // (e) ingen markering skär siffran
    const skar = alla.filter((x) => [...x.brickor, ...x.rad].some((/** @type {any} */ b) => b.left < x.glyf.right && b.right > x.glyf.left && b.top < x.glyf.bottom && b.bottom > x.glyf.top));
    const medMarkering = alla.filter((x) => x.brickor.length + x.rad.length > 0);
    const luft = medMarkering.map((x) => +(Math.min(...[...x.brickor, ...x.rad].map((/** @type {any} */ b) => b.left)) - x.glyf.right).toFixed(2));
    matt.push(`${namn}: luft mellan siffrans glyfer och markeringen ${JSON.stringify(luft)} px`);
    krav(skar.length === 0 && luft.length >= 8, `${namn} (e): markeringar skär siffran i ${skar.length} rutor av ${luft.length} (${JSON.stringify(skar.slice(0, 2).map((x) => ({ glyf: x.glyf, brickor: x.brickor.map((/** @type {any} */ b) => [b.left, b.top, b.right, b.bottom]) })))}), väntat ingen (SS #266, golv 8).`);

    // (i) lagrets ram
    const insida = telefon ? 0 : 3;
    const ramar = alla.filter((x) => x.ram);
    const ramFel = ramar.filter((x) => Math.abs(x.ram.kant - 2) > 0.01 || Math.abs(x.ram.top - x.cell.top - insida) > 0.5 || Math.abs(x.ram.left - x.cell.left - insida) > 0.5 || Math.abs(x.cell.right - x.ram.right - insida) > 0.5 || Math.abs(x.cell.bottom - x.ram.bottom - insida) > 0.5);
    krav(ramar.length >= 4 && ramFel.length === 0, `${namn} (i): ${ramFel.length} av ${ramar.length} ramar avviker (${JSON.stringify(ramFel.slice(0, 2).map((x) => ({ ram: x.ram, cell: x.cell })))}), väntat 2 px ${telefon ? "som täcker rutans kant (SS-appen borderWidthForLayer)" : "3 px innanför rutans kant (SS webb inset-0.5 innanför kanten)"} (golv 4).`);

    // (j) dolda poster och knapparna
    const nio = m["2026-10-09"];
    krav(!!nio && nio.brickor.length === 0 && nio.rad.length === 0, `${namn} (j): den 9 oktober, med bara dolda poster, har ${nio ? nio.brickor.length + nio.rad.length : "?"} markeringar, väntat ingen.`);
    const knappar = await page.evaluate(() => ["Tillgänglighet"].map((n) => { const b = document.querySelector(`[aria-label="${n}"]`); return b ? { n, tryckt: b.getAttribute("aria-pressed"), bg: getComputedStyle(b).backgroundColor, ikon: getComputedStyle(b).color, x: b.getBoundingClientRect().left } : null; }));
    matt.push(`${namn}: knapparna ${JSON.stringify(knappar)}`);
    krav(knappar.every((k) => k && k.tryckt === "true" && !/rgba\([^)]*,\s*0\)/.test(k.bg)), `${namn} (j): knapparna ${JSON.stringify(knappar)}, väntat aktiv med en synlig yta (SS: rosa för tillgänglighet). Kalenderlager-knappen är borta sedan 0.134.0.`);
    if (telefon) {
      const ordning = await page.evaluate(() => [...document.querySelectorAll('[data-kalender-verktyg] button, [data-kalender-verktyg] [aria-haspopup]')].map((b) => ({ n: b.getAttribute("aria-label") || "", x: b.getBoundingClientRect().left })).filter((b) => b.x >= 0).sort((a, c) => a.x - c.x).map((b) => b.n.split(":")[0]));
      matt.push(`${namn}: verktygsradens ordning ${JSON.stringify(ordning)}`);
      krav(ordning[0] === "Tillgänglighet" && ordning.indexOf("Sök i kalendern") === 1 && !ordning.includes("Kalenderlager"), `${namn} (j): verktygsraden är ${JSON.stringify(ordning)}, väntat Tillgänglighet först, sedan sök, och ingen knapp Kalenderlager (borta sedan 0.134.0).`);
    }
    if (bildmapp) {
      await page.evaluate(() => { const r = document.querySelector("[data-kalender-rulle]"); const h = [...(r ? r.querySelectorAll("h3") : [])].find((x) => /oktober 2026/i.test(x.textContent || "")); if (r && h) r.scrollTop = /** @type {HTMLElement} */ (h.parentElement).offsetTop - /** @type {HTMLElement} */ (r.firstElementChild).offsetHeight; });
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(bildmapp, `tillganglighet-${vp.width}.png`) });
    }
    // (e2) ingen bricka skär NÅGON siffra, inte heller grannens: i en smal ruta går brickan längre ut, och då är det grannen den
    // når (granskningen av PR 260, tredje varvet). Alla synliga brickor mot alla synliga siffror, med oktober och november i bild
    // (8 oktober och 18 november bär båda brickorna). ⛔ MED TILLGÄNGLIGHETEN PÅ OCH AV (fjärde varvet): mätt bara efter avslag såg
    // den enbart lagerbrickor, och en borta-bricka som gick för långt ut syntes aldrig.
    const matGranne = async () => {
      const ut = { borta: 0, lager: 0, bada: 0, glyfer: 0, /** @type {string[]} */ traff: [] };
      for (const dag of ["2026-10-08", "2026-11-18"]) {
        await page.evaluate((d) => { const c = document.querySelector(`[data-cal-day="${d}"]`); if (c) c.scrollIntoView({ block: "center" }); }, dag);
        await page.waitForTimeout(80);
        const g = await page.evaluate(() => {
          const syns = (/** @type {Element} */ e) => { const x = e.getBoundingClientRect(); return x.width > 0 && x.height > 0 && x.bottom > 0 && x.top < innerHeight; };
          const glyfer = [...document.querySelectorAll("[data-dagnummer]")].filter(syns).map((n) => { const r = document.createRange(); r.selectNodeContents(n); const gl = r.getBoundingClientRect(); return { dag: /** @type {Element} */ (n.closest("[data-cal-day]")).getAttribute("data-cal-day"), g: gl }; });
          const brickor = [...document.querySelectorAll("[data-hornmarke], [data-indikator]")].filter(syns).map((b) => ({ id: b.getAttribute("data-hornmarke") || b.getAttribute("data-indikator"), dag: /** @type {Element} */ (b.closest("[data-cal-day]")).getAttribute("data-cal-day"), r: b.getBoundingClientRect() }));
          const traff = [];
          for (const b of brickor) for (const x of glyfer) if (b.r.left < x.g.right && b.r.right > x.g.left && b.r.top < x.g.bottom && b.r.bottom > x.g.top) traff.push(`${b.id} ${b.dag} över ${x.dag}`);
          const perDag = new Map();
          for (const b of brickor) perDag.set(b.dag, (perDag.get(b.dag) || new Set()).add(b.id));
          return { borta: brickor.filter((b) => b.id === "borta").length, lager: brickor.filter((b) => b.id === "lager").length, bada: [...perDag.values()].filter((x) => x.size === 2).length, glyfer: glyfer.length, traff };
        });
        ut.borta += g.borta; ut.lager += g.lager; ut.bada += g.bada; ut.glyfer += g.glyfer; ut.traff.push(...g.traff);
      }
      return ut;
    };
    const granneMed = await matGranne();
    matt.push(`${namn}: (e2) med tillgänglighet ${JSON.stringify({ ...granneMed, traff: granneMed.traff.length })}`);
    krav(granneMed.borta >= 3 && granneMed.lager >= 2 && granneMed.bada >= 1 && granneMed.glyfer >= 40 && granneMed.traff.length === 0, `${namn} (e2): med tillgängligheten på skär ${granneMed.traff.length} brickor en siffra (${granneMed.traff.slice(0, 4).join(", ")}); i bild ${granneMed.borta} borta-, ${granneMed.lager} lagermarkeringar, ${granneMed.bada} dagar med båda och ${granneMed.glyfer} siffror, väntat ingen träff (golv 3, 2, 1 och 40).`);

    await page.getByRole("button", { name: "Tillgänglighet" }).click();
    await page.waitForTimeout(150);
    const kvar = await page.evaluate(() => document.querySelectorAll('[data-hornmarke="borta"], [data-indikator="borta"], [data-narvaro]').length);
    krav(kvar === 0, `${namn} (j): ${kvar} borta-markeringar eller N/N kvar efter att tillgängligheten slagits av, väntat inga.`);


    const granneUtan = await matGranne();
    krav(granneUtan.borta === 0 && granneUtan.lager >= 2 && granneUtan.glyfer >= 40 && granneUtan.traff.length === 0, `${namn} (e2): med tillgängligheten av skär ${granneUtan.traff.length} brickor en siffra (${granneUtan.traff.slice(0, 4).join(", ")}); i bild ${granneUtan.borta} borta- och ${granneUtan.lager} lagermarkeringar, väntat ingen träff, inga borta och minst 2 lager (golv 40 siffror).`);

    // (f) samma höjd: samma dagar med tillgänglighet och lager avslagna, alltså helt utan dekor, är jämförelsen. (En granne i samma
    // rad räcker inte från 640 px, där nästan varje dag bär `N/N` i raden och alltså växer lika mycket som dagen den jämförs med.)
    await page.getByRole("button", { name: "Scenens lagerdekor" }).click();
    await page.waitForTimeout(150);
    const utan = await page.evaluate((ds) => ds.map((d) => { const c = document.querySelector(`[data-cal-day="${d}"]`); return c ? c.getBoundingClientRect().height : -1; }), dagar);
    const dekorFri = await page.evaluate(() => document.querySelectorAll("[data-hornmarke], [data-indikator], [data-narvaro], [data-dagram]").length);
    const hojd = dagar.map((d, i) => (m[d] ? +(m[d].cell.h - utan[i]).toFixed(2) : 99));
    krav(dekorFri === 0 && hojd.length >= 8 && hojd.every((h) => Math.abs(h) <= 0.5), `${namn} (f): rutornas höjd med dekor minus utan ${JSON.stringify(hojd)} px (${dekorFri} dekorer kvar efter avslag), väntat 0 för alla (golv 8).`);
    krav((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, `${namn}: sidan flödar över horisontellt.`);
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// Montagebilden (regel 12): 393 px i skala 3, alltså samma bredd och upplösning som förebild 3 (1179 x 2556), med september 2026
// överst och tillgänglighet och lager på.
if (bildmapp) {
  // Förebild 3:s data (scenen `kalender-tillganglighet-3`), så att montaget jämför samma läge.
  const { page, context } = await oppna("kalender-tillganglighet-3", { width: 393, height: 852 }, standardtema, 3);
  await page.waitForSelector('[data-cal-day="2026-09-05"]', { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => { const r = document.querySelector("[data-kalender-rulle]"); const h = [...(r ? r.querySelectorAll("h3") : [])].find((x) => /september 2026/i.test(x.textContent || "")); if (r && h) r.scrollTop = /** @type {HTMLElement} */ (h.parentElement).offsetTop - /** @type {HTMLElement} */ (r.firstElementChild).offsetHeight; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(bildmapp, "tillganglighet-393.png") });
  await context.close();
}
// Förebild 7 (CP 2026-10-06, SS-appen med tillgänglighet och lager påslagna): 390 px i skala 3, rullad så att veckan med den
// 7 september står överst under veckodagsraden, som i bilden.
if (bildmapp) {
  const { page, context } = await oppna("kalender-tillganglighet", { width: 390, height: 844 }, standardtema, 3);
  await page.waitForSelector('[data-cal-day="2026-09-07"]', { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => {
    const r = /** @type {HTMLElement | null} */ (document.querySelector("[data-kalender-rulle]"));
    const c = document.querySelector('[data-cal-day="2026-09-07"]');
    const h = r && /** @type {HTMLElement} */ (r.firstElementChild);
    if (r && c && h) r.scrollTop += c.getBoundingClientRect().top - h.getBoundingClientRect().bottom + 12;
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(bildmapp, "tillganglighet-390.png") });
  await context.close();
}

// Och 1280 px i mörkt tema med oktober överst, bredvid SS webb i mörkt tema (`ss-tillganglighet-webb-6.png`, CP 2026-10-06).
if (bildmapp) {
  const { page, context } = await oppna("kalender-tillganglighet", { width: 1280, height: 720 }, "dark");
  await page.waitForSelector('[data-cal-day="2026-10-08"]', { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => { const r = document.querySelector("[data-kalender-rulle]"); const h = [...(r ? r.querySelectorAll("h3") : [])].find((x) => /oktober 2026/i.test(x.textContent || "")); if (r && h) r.scrollTop = /** @type {HTMLElement} */ (h.parentElement).offsetTop - /** @type {HTMLElement} */ (r.firstElementChild).offsetHeight; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(bildmapp, "tillganglighet-1280-mork.png") });
  await context.close();
}

if (bildmapp) {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const { page, context } = await oppna("kalender", vp);
    await page.waitForSelector("[data-kalender-rulle]", { timeout: 4000 }).catch(() => {});
    await page.evaluate(() => { const r = document.querySelector("[data-kalender-rulle]"); const h = [...(r ? r.querySelectorAll("h3") : [])].find((x) => /oktober 2026/i.test(x.textContent || "")); if (r && h) r.scrollTop = /** @type {HTMLElement} */ (h.parentElement).offsetTop - /** @type {HTMLElement} */ (r.firstElementChild).offsetHeight; });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(bildmapp, `kalender-${vp.width}.png`) });
    await page.locator('[data-cal-day="2026-10-12"]').click().catch(() => {});
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(bildmapp, `kalender-dag-${vp.width}.png`) });
    await context.close();
  }
}

// ══ 42. SEGMENTETS RÄKNARE: NOLLAN HOPPAR INTE I BREDD, OCH ANTALET STÅR I MENYRADEN (0.64.0, lifehub.app#59) ════════════════
// CP 2026-10-06, om Idag i LifeHub: Idag visade 9, Kommande 70, Tidigare ingenting. "Utan nollan hoppar kontrollen i bredd när den
// fylls." jsdom räknar ingen CSS, så bredden mäts här: samma kontroll med räknaren 0 och 9 ska vara lika bred inom en halv pixel,
// vid 390 och 1280 px. Och menyns rader ska bära sitt tal mellan ordet och bocken, i segmentets talform (tabular-nums).
for (const bredd of [390, 1280]) {
  const { page, context } = await oppna("galleri", { width: bredd, height: 1600 }, standardtema, 2);
  await page.evaluate(() => document.fonts.ready);
  const b = await page.evaluate(() => {
    /** @param {string} p */
    const lista = (p) => /** @type {HTMLElement | null} */ (document.querySelector(`[data-p="${p}"] [role="tablist"]`));
    const noll = lista("segment-noll");
    const nio = lista("segment-nio");
    return {
      noll: noll ? noll.getBoundingClientRect().width : null,
      nio: nio ? nio.getBoundingClientRect().width : null,
      nollText: noll ? noll.textContent : null,
    };
  });
  krav(b.noll !== null && b.nio !== null, `segmentets räknare ${bredd} px: kontrollerna med 0 och 9 hittades inte i galleriet.`);
  if (b.noll !== null && b.nio !== null) {
    matt.push(`segmentets räknare ${bredd} px: bredd med 0 ${b.noll.toFixed(2)} px, med 9 ${b.nio.toFixed(2)} px (${JSON.stringify(b.nollText)})`);
    krav(b.nollText === "Idag0Kommande0", `segmentets räknare ${bredd} px: nollan ritas inte, texten är ${JSON.stringify(b.nollText)}.`);
    krav(Math.abs(b.noll - b.nio) < 0.5, `segmentets räknare ${bredd} px: bredden med 0 är ${b.noll.toFixed(2)} och med 9 ${b.nio.toFixed(2)}, alltså hoppar kontrollen när räknaren fylls.`);
  }
  await page.locator('[data-p="segment-meny"] [role="tab"][aria-selected="true"]').click();
  await page.locator('[role="menuitemradio"]').first().waitFor({ timeout: 4000 }).catch(() => {});
  const m = await page.evaluate(() => [...document.querySelectorAll('[role="menuitemradio"]')].map((r) => {
    const tal = /** @type {HTMLElement | null} */ (r.querySelector("[data-antal]"));
    const ord = /** @type {HTMLElement | null} */ (r.querySelector(".truncate"));
    const bock = r.getAttribute("aria-checked") === "true" ? /** @type {HTMLElement | null} */ (r.lastElementChild) : null;
    return {
      text: r.textContent,
      tal: tal ? tal.textContent : null,
      siffror: tal ? getComputedStyle(tal).fontVariantNumeric : null,
      ordHoger: ord ? ord.getBoundingClientRect().right : null,
      talVanster: tal ? tal.getBoundingClientRect().left : null,
      talHoger: tal ? tal.getBoundingClientRect().right : null,
      bockVanster: bock && bock !== tal ? bock.getBoundingClientRect().left : null,
    };
  }));
  matt.push(`segmentets meny ${bredd} px: ${JSON.stringify(m.map((r) => r.text))}`);
  krav(m.length === 3, `segmentets meny ${bredd} px: ${m.length} menyrader, väntat 3 (golv).`);
  krav(JSON.stringify(m.map((r) => r.tal)) === JSON.stringify(["12", "40", "70"]), `segmentets meny ${bredd} px: talen är ${JSON.stringify(m.map((r) => r.tal))}, väntat 12, 40 och 70.`);
  for (const r of m) {
    krav(r.siffror === "tabular-nums", `segmentets meny ${bredd} px: "${r.text}" har talform ${r.siffror}, väntat tabular-nums som segmentets räknare.`);
    krav(r.ordHoger !== null && r.talVanster !== null && r.talVanster >= r.ordHoger - 0.5, `segmentets meny ${bredd} px: talet i "${r.text}" står inte till höger om ordet.`);
  }
  const vald = m.find((r) => r.bockVanster !== null);
  krav(Boolean(vald) && /** @type {any} */ (vald).talHoger <= /** @type {any} */ (vald).bockVanster + 0.5, `segmentets meny ${bredd} px: talet står inte före bocken i den valda raden (${JSON.stringify(vald)}).`);
  if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `segment-meny-${bredd}.png`) });
  await context.close();
}

// ══ 43. INSTÄLLNINGARNA SOM LISTA OCH PANEL VID 390, 820 OCH 1280 PX (0.69.0, #274) ══════════════════════════════════════════
// CP 2026-10-06 20:12, om Inställningar i LifeHub på surfplatta: "superrörig ... Sektioner kanske skall stå ensamma, med att man
// navigerar till en specifik panel med tillbaka-pil mm. Texterna känns ihoptryckta." Mätt: (a) listan har minst fem rader (golv),
// varje rad är minst 56 px, rubriken är större än beskrivningen och beskrivningen står på egen rad under den; (b) ett tryck öppnar
// panelen, fokus står på dess rubrik, och katalogens egen rubrik ritas inte en gång till; (c) under 1024 px ersätter panelen listan
// och tillbaka-pilen är minst 44 px hög; från 1024 står listan till vänster och panelen till höger, utan pil; (d) tillbaka visar
// listan igen med fokus på raden man kom ifrån; (e) ingen horisontell överflödning i något läge; (f) beskrivningen är minst 13 px
// (granskningen av PR 278: 12 px var just "ihoptryckt"); (g) komponenten har inget eget h1 (appskalet har det), och panelens
// rubrik står på samma nivå som sidans, så att den inte hoppar en nivå när den står ensam under 1024 px.
for (const bredd of [390, 820, 1280]) {
  const { page, context } = await oppna("installningar", { width: bredd, height: 1000 });
  const tva = bredd >= 1024;
  try {
    /** @returns {Promise<any>} */
    const las = () =>
      page.evaluate(() => {
        /** @param {Element | null} el */
        const syns = (el) => Boolean(el) && getComputedStyle(/** @type {Element} */ (el)).display !== "none" && /** @type {HTMLElement} */ (el).getBoundingClientRect().height > 0;
        const lista = document.querySelector("[data-installningslista]");
        const panel = document.querySelector("[data-installningspanel]");
        // (cllp/lifehub.app#1473) Under 768 px är en öppen undersida en detalj: pilen står i skalets smala rad (en ikonknapp med namnet i aria-label).
        const tillbaka = panel ? document.querySelector("[data-ops-detaljrad] [data-ops-detalj-tillbaka]") ?? [...panel.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Tillbaka") ?? null : null;
        const rader = [...document.querySelectorAll("[data-installningslista] li > button")].map((b) => {
          const r = b.getBoundingClientRect();
          const rub = /** @type {HTMLElement} */ (b.querySelector("[data-radrubrik]"));
          const bes = /** @type {HTMLElement | null} */ (b.querySelector("[data-radbeskrivning]"));
          return {
            id: b.getAttribute("data-sektion"),
            hojd: r.height,
            rubrikPx: parseFloat(getComputedStyle(rub).fontSize),
            beskrivningPx: bes ? parseFloat(getComputedStyle(bes).fontSize) : null,
            egenRad: bes ? bes.getBoundingClientRect().top >= rub.getBoundingClientRect().bottom - 0.5 : null,
          };
        });
        const a = document.activeElement;
        const rubriker = [...document.querySelectorAll("h1, h2, h3")].filter((h) => syns(h)).map((h) => (h.textContent || "").trim());
        const rot = document.querySelector("[data-ops-installningar]");
        const sidrubrik = lista ? lista.querySelector("header > :is(h1, h2, h3, h4, h5, h6)") : null;
        const panelrubrik = panel ? panel.querySelector("header > :is(h1, h2, h3, h4, h5, h6)") : null;
        return {
          listaSyns: syns(lista),
          panelSyns: syns(panel),
          listaHoger: lista ? lista.getBoundingClientRect().right : null,
          panelVanster: panel ? panel.getBoundingClientRect().left : null,
          tillbakaSyns: syns(tillbaka),
          tillbakaHojd: tillbaka ? tillbaka.getBoundingClientRect().height : null,
          valjSyns: syns(document.querySelector("[data-installningar-valj]")),
          rader,
          fokus: a ? `${a.tagName.toLowerCase()}${a.getAttribute("data-sektion") ? `:${a.getAttribute("data-sektion")}` : ""}:${(a.textContent || "").trim().slice(0, 30)}` : null,
          rubriker,
          egnaH1: rot ? rot.querySelectorAll("h1").length : null,
          sidniva: sidrubrik ? sidrubrik.tagName : null,
          panelniva: panelrubrik ? panelrubrik.tagName : null,
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
    const lista = await las();
    const lagst = Math.min(...lista.rader.map((/** @type {any} */ r) => r.hojd));
    matt.push(`inställningarna ${bredd} px, listan: ${lista.rader.length} rader, lägsta ${lagst.toFixed(0)} px, rubrik ${lista.rader[0]?.rubrikPx} px, beskrivning ${lista.rader[0]?.beskrivningPx} px, överflöde ${lista.over} px`);
    krav(lista.rader.length >= 5, `inställningarna ${bredd}: ${lista.rader.length} rader i listan, väntat minst 5 (golv).`);
    krav(lista.listaSyns && !lista.panelSyns, `inställningarna ${bredd}: listan ${lista.listaSyns ? "syns" : "syns inte"} och en panel ${lista.panelSyns ? "syns" : "syns inte"} innan något valts.`);
    krav(lagst >= 56, `inställningarna ${bredd}: en rad är ${lagst.toFixed(1)} px hög, väntat minst 56.`);
    for (const r of lista.rader) {
      if (r.beskrivningPx === null) continue;
      krav(r.rubrikPx > r.beskrivningPx, `inställningarna ${bredd}: raden "${r.id}" har rubriken ${r.rubrikPx} px och beskrivningen ${r.beskrivningPx} px, rubriken ska vara störst.`);
      krav(r.beskrivningPx >= 13, `inställningarna ${bredd}: beskrivningen i raden "${r.id}" är ${r.beskrivningPx} px, väntat minst 13 (CP: "texterna känns ihoptryckta").`);
      krav(r.egenRad === true, `inställningarna ${bredd}: beskrivningen i raden "${r.id}" står inte på egen rad under rubriken.`);
    }
    krav(lista.valjSyns === tva, `inställningarna ${bredd}: raden "välj" i högerkolumnen ${lista.valjSyns ? "syns" : "syns inte"}, väntat ${tva ? "synlig från 1024 px" : "dold under 1024 px"}.`);
    krav(lista.egnaH1 === 0, `inställningarna ${bredd}: komponenten har ${lista.egnaH1} egna h1, väntat inget (appskalet har sidans h1).`);
    krav(lista.over <= 0, `inställningarna ${bredd}: listan flödar över ${lista.over} px horisontellt.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `installningar-lista-${bredd}-${standardtema}.png`), fullPage: true });

    await page.locator('[data-sektion="handelsetyper"]').click();
    await page.locator("[data-installningspanel]").waitFor({ timeout: 4000 });
    // (cllp/lifehub.app#1473) Skalets smala rad registreras en ritning efter panelen: vänta in den på telefon innan pilen mäts.
    if (bredd < 768) await page.locator("[data-ops-detaljrad] [data-ops-detalj-tillbaka]").waitFor({ timeout: 4000 });
    const panel = await las();
    matt.push(`inställningarna ${bredd} px, panelen: lista ${panel.listaSyns ? "synlig" : "dold"}, tillbaka ${panel.tillbakaSyns ? `${panel.tillbakaHojd} px` : "dold"}, fokus ${panel.fokus}, rubriker ${JSON.stringify(panel.rubriker)}, överflöde ${panel.over} px`);
    krav(panel.panelSyns, `inställningarna ${bredd}: panelen syns inte efter ett tryck på raden.`);
    krav(panel.panelniva !== null && panel.panelniva === panel.sidniva, `inställningarna ${bredd}: panelens rubrik är ${panel.panelniva} och sidans ${panel.sidniva}, väntat samma nivå.`);
    krav(panel.fokus === "h2:Händelsetyper", `inställningarna ${bredd}: fokus står på ${panel.fokus} när panelen öppnats, väntat panelens rubrik.`);
    krav(panel.rubriker.filter((/** @type {string} */ t) => t.toLowerCase() === "händelsetyper").length === 1, `inställningarna ${bredd}: rubriken "Händelsetyper" står ${panel.rubriker.filter((/** @type {string} */ t) => t.toLowerCase() === "händelsetyper").length} gånger, väntat en.`);
    if (tva) {
      krav(panel.listaSyns && panel.panelVanster !== null && panel.listaHoger !== null && panel.panelVanster >= panel.listaHoger, `inställningarna ${bredd}: listan och panelen står inte bredvid varandra (lista ${panel.listaSyns ? "synlig" : "dold"}, listans högerkant ${panel.listaHoger}, panelens vänsterkant ${panel.panelVanster}).`);
      krav(!panel.tillbakaSyns, `inställningarna ${bredd}: tillbaka-pilen syns fast listan står bredvid.`);
    } else {
      krav(!panel.listaSyns, `inställningarna ${bredd}: listan syns bredvid panelen under 1024 px, väntat att panelen ersätter den.`);
      krav(panel.tillbakaSyns && panel.tillbakaHojd >= 44, `inställningarna ${bredd}: tillbaka-pilen ${panel.tillbakaSyns ? `är ${panel.tillbakaHojd} px hög, väntat minst 44` : "syns inte"}.`);
    }
    krav(panel.over <= 0, `inställningarna ${bredd}: panelen flödar över ${panel.over} px horisontellt.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `installningar-panel-${bredd}-${standardtema}.png`), fullPage: true });

    if (!tva) {
      await page.getByRole("button", { name: "Tillbaka" }).click();
      await page.locator("[data-installningspanel]").waitFor({ state: "detached", timeout: 4000 });
      const tillbaka = await las();
      matt.push(`inställningarna ${bredd} px, tillbaka: lista ${tillbaka.listaSyns ? "synlig" : "dold"}, fokus ${tillbaka.fokus}, överflöde ${tillbaka.over} px`);
      krav(tillbaka.listaSyns && !tillbaka.panelSyns, `inställningarna ${bredd}: efter Tillbaka syns ${tillbaka.listaSyns ? "listan" : "inte listan"} och panelen ${tillbaka.panelSyns ? "står kvar" : "är borta"}.`);
      krav(/^button:handelsetyper:/.test(tillbaka.fokus ?? ""), `inställningarna ${bredd}: fokus står på ${tillbaka.fokus} efter Tillbaka, väntat raden man kom ifrån.`);
      krav(tillbaka.over <= 0, `inställningarna ${bredd}: listan flödar över ${tillbaka.over} px efter Tillbaka.`);
    } else {
      await page.locator('[data-sektion="medlemmar"]').click();
      await page.waitForTimeout(50);
      const byte = await las();
      matt.push(`inställningarna ${bredd} px, nästa sektion: fokus ${byte.fokus}`);
      krav(byte.fokus === "h2:Medlemmar", `inställningarna ${bredd}: fokus står på ${byte.fokus} efter bytet till Medlemmar, väntat panelens rubrik.`);
    }
  } catch (e) {
    krav(false, `inställningarna ${bredd}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 44. TALK:S EGEN KNAPP I HUVUDET, BARA PÅ DATOR (0.71.0, #276) ═══════════════════════════════════════════════════════════════════════
// CP 2026-10-06 21:37, med en skärmbild av Skapa-menyn: "TALK förtjänar en egen knapp i web. Och i mobil vet vi ju hur den skall
// sitta." jsdom kör ingen CSS, så "bara på dator" och "samma storlek som grannarna" går bara att se här. Vid 1280: knappen står
// direkt till höger om plusset, är en 36 px cirkel med 20 px ikon som de dämpade knapparna (avsnitt 2), har samma mittlinje som
// plusset, hela den ritade cirkeln träffar knappen, och ett tryck öppnar fältet i läget lyssnar medan knappen visar läget (tänd,
// namnet "TALK, lyssnar"). Vid 390: knappen ritas inte alls, och bottenradens plus är vägen som förut.
// ⛔ GOLV: knappen och plusset måste hittas vid 1280, och bottenradens plus vid 390, annars rött.
for (const [namn, vp] of /** @type {const} */ ([["TALK-knappen 1280 px", { width: 1280, height: 900 }], ["TALK-knappen 390 px", { width: 390, height: 844 }]])) {
  const { page, context } = await oppna("talk", vp);
  try {
    await page.waitForSelector("header", { timeout: 4000 });
    if (vp.width >= 768) {
      await page.locator("header [data-talk-huvud]").waitFor({ timeout: 4000 });
      const ruta = () =>
        page.evaluate(() => {
          const rut = (/** @type {Element | null} */ el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            const svg = el.querySelector("svg");
            return { x: r.x, w: r.width, h: r.height, mitt: r.y + r.height / 2, ikon: svg ? svg.getBoundingClientRect().width : 0, radie: parseFloat(cs.borderTopLeftRadius) || 0, bakgrund: cs.backgroundColor };
          };
          const knapp = document.querySelector("header [data-talk-huvud]");
          const p = document.createElement("div");
          p.style.backgroundColor = "var(--color-raised)";
          document.body.appendChild(p);
          const raised = getComputedStyle(p).backgroundColor;
          p.remove();
          return { knapp: rut(knapp), plus: rut(document.querySelector('header button[aria-label="Skapa"]')), lage: knapp?.getAttribute("data-talk-huvud"), namn: knapp?.getAttribute("aria-label"), raised };
        });
      const fore = await ruta();
      krav(!!fore.knapp && !!fore.plus, `${namn}: knappen (${!!fore.knapp}) eller plusset (${!!fore.plus}) hittades inte i huvudet.`);
      if (fore.knapp && fore.plus) {
        matt.push(`${namn}: knappen ${fore.knapp.w}x${fore.knapp.h} px, ikon ${fore.knapp.ikon} px, mitt ${fore.knapp.mitt.toFixed(1)} (plusset ${fore.plus.mitt.toFixed(1)}), avstånd till plusset ${(fore.knapp.x - fore.plus.x - fore.plus.w).toFixed(1)} px, namn ${JSON.stringify(fore.namn)}`);
        // ⛔ #394: TALK är lika stor som plusset, så vakten mäter mot plusset och inte mot ett tal som kan glida.
        krav(Math.abs(fore.knapp.w - fore.plus.w) < 0.5 && Math.abs(fore.knapp.h - fore.plus.h) < 0.5 && fore.knapp.radie >= 18, `${namn}: knappen är ${fore.knapp.w}x${fore.knapp.h} px med rundning ${fore.knapp.radie}, väntat lika stor som plusset (${fore.plus.w}x${fore.plus.h}).`);
        krav(Math.abs(fore.knapp.ikon - fore.plus.ikon) < 0.5, `${namn}: ikonen är ${fore.knapp.ikon} px, väntat lika stor som plussets (${fore.plus.ikon}).`);
        krav(Math.abs(fore.knapp.mitt - fore.plus.mitt) <= 1, `${namn}: mittlinjen är ${fore.knapp.mitt.toFixed(1)} och plussets ${fore.plus.mitt.toFixed(1)}, väntat högst 1 px isär.`);
        const glipa = fore.knapp.x - fore.plus.x - fore.plus.w;
        // ⛔ CP 2026-10-18: mikrofonen "sitter för nära plusknappen". Avståndet är temats `md:ml-2` plus radens eget mellanrum.
        krav(glipa >= 6 && glipa <= 14, `${namn}: knappen står ${glipa.toFixed(1)} px från plussets högerkant, väntat 6 till 14 px (temats ml-2 plus radens mellanrum).`);
        krav(fore.lage === "vila" && fore.namn === "TALK, prata in", `${namn}: före trycket är läget ${fore.lage} och namnet ${JSON.stringify(fore.namn)}, väntat vila och "TALK, prata in".`);
      }
      const traff = await matTraffyta(page, "header [data-talk-huvud]");
      krav(traff.length === 1, `${namn}: ${traff.length} knappar mättes med elementFromPoint, väntat 1.`);
      for (const t of traff) krav(t.mittTraff && t.w >= t.synligW - 0.5 && t.h >= t.synligH - 0.5, `${namn}: knappen träffas bara på ${t.w}x${t.h} px men ritas ${t.synligW}x${t.synligH}.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-knapp-${vp.width}.png`), clip: { x: vp.width - 640, y: 0, width: 640, height: 130 } });
      await page.locator("header [data-talk-huvud]").click();
      await page.waitForSelector("[data-ops-talk]", { timeout: 4000 });
      await page.waitForTimeout(300);
      const under = await ruta();
      const falt = await page.evaluate(() => document.querySelector("[data-ops-talk]")?.getAttribute("data-lage"));
      matt.push(`${namn}: efter trycket fältet ${falt}, knappen ${under.lage} ${JSON.stringify(under.namn)}, bakgrund ${under.knapp?.bakgrund}`);
      krav(falt === "lyssnar", `${namn}: fältet är i läget ${falt} efter trycket, väntat lyssnar.`);
      krav(under.lage === "lyssnar" && under.namn === "TALK, lyssnar", `${namn}: knappen säger ${under.lage} och ${JSON.stringify(under.namn)} medan den lyssnar, väntat lyssnar och "TALK, lyssnar".`);
      krav(!!under.knapp && under.knapp.bakgrund === under.raised, `${namn}: knappens bakgrund är ${under.knapp?.bakgrund} medan den lyssnar, väntat --color-raised (${under.raised}): läget ska synas.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-knapp-lyssnar-${vp.width}.png`) });
      await page.getByRole("button", { name: "Klar, spara inspelningen" }).click();
      await page.waitForTimeout(250);
      const skickat = await page.evaluate(() => /** @type {any} */ (window).__talk);
      krav(skickat.length === 1 && skickat[0].mimeType === "audio/webm", `${namn}: appen fick ${JSON.stringify(skickat)}, väntat ett ljud.`);
    } else {
      await page.locator("[data-talk-knapp]").waitFor({ timeout: 4000 });
      const m = await page.evaluate(() => {
        const k = document.querySelector("[data-talk-huvud]");
        const r = k ? k.getBoundingClientRect() : null;
        const plus = document.querySelector("[data-talk-knapp]");
        const pr = plus ? plus.getBoundingClientRect() : null;
        return { finns: !!k, display: k ? getComputedStyle(k).display : null, w: r ? r.width : 0, h: r ? r.height : 0, plus: pr ? { w: pr.width, h: pr.height } : null, synligaMikrofoner: [...document.querySelectorAll("header button, header a")].filter((b) => (b.getAttribute("aria-label") || "").startsWith("TALK") && b.getBoundingClientRect().width > 0).length };
      });
      matt.push(`${namn}: huvudets knapp display ${m.display}, ${m.w}x${m.h} px; bottenradens plus ${JSON.stringify(m.plus)}`);
      krav(m.finns, `${namn}: knappen finns inte i dokumentet alls. Den ska finnas och vara gömd med CSS, annars mäts inte att det är CSS:en som gömmer den.`);
      krav(!m.finns || m.display === "none" && m.w === 0 && m.h === 0 && m.synligaMikrofoner === 0, `${namn}: huvudets mikrofon syns på telefon (display ${m.display}, ${m.w}x${m.h}). Mobilens väg är bottenradens mikrofon (0.103.0).`);
      krav(!!m.plus && m.plus.w >= 43.5, `${namn}: bottenradens plus hittades inte, eller är mindre än 44 px (${JSON.stringify(m.plus)}).`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `talk-knapp-${vp.width}.png`) });
    }
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 48. ETIKETTERNA LIGGER INOM SINA DAGSRUTOR I MÅNADSVYN VID 390, 640, 1024 OCH 1280 PX (0.106.0) ═══════════════════════════════
// CP 2026-10-14, med en skärmbild av månadsvyn i mörkt tema: dag 28 hade två etiketter som stod långt ned och rann ut under rutans
// nederkant, och dag 29 en röd etikett ("Test") som satt högt och gick ut över rutans högra kant. Dag 20, en vecka utan band, var rätt.
// Rotorsaken (OpsCalendar `bandhojd`): platsen för banden räknades per VECKORAD och lades på varje ruta i raden, också de som inget
// band ligger på, och rutan har en fast höjd (`aspect-[1/1.1]`) som innehållet inte växer ur. jsdom kör ingen CSS, så inget enhetsprov
// kunde se det: det här mäter de renderade rutorna i en riktig webbläsare, vid 390 (märken), 1280 (CP:s skärm) och de två bredder där
// rutorna är smalast med piller (640, där de börjar, och 1024 med dagpanelen bredvid). Scenen `kalender-etiketter` (skalyta-entry.jsx) har fyra
// veckor, en per sort av rad: utan band, ett band på EN dag, ett flerdagsband med etiketter både under och utanför det, och två filer.
// Krav, varje del för sig, alla mätta på de ritade rutorna:
//   (a) INOM RUTAN. Varje etikett (från 640 px pillren, "+N" och banden, under 640 px prickarna, strecken och "+N") ligger helt inom
//       sin dagsrutas insida, innanför kanten, åt alla fyra håll. Ett band över flera dagar ligger inom första och sista rutans insida.
//   (b) INGEN ÖVERLAPP. Ett piller ligger inte ovanpå ett band, och inte över dagsiffran.
//   (c) PLATS BARA DÄR ETT BAND LIGGER (från 640 px). En ruta som inget band täcker reserverar ingen plats: dess första piller står
//       lika långt under dagsiffran som i en vecka utan band (mätt, inte antaget: dag 20 är den normalen), också när en annan ruta i
//       samma vecka bär ett band.
//   (d) LIKA HÖGA RUTOR (från 640 px). Raden växer när innehållet kräver det (platsen för ett band och två piller ryms inte i
//       proportionen 1:1,1 vid 1280), och då följer alla rutor i veckan med: ingen ruta är kortare än sin granne.
//   (e) LIKA BREDA RUTOR, INOM RADEN. En ruta som sträcks i höjd räknar om sin bredd ur proportionen 1:1,1 om bredden inte är låst,
//       och växer då ur sin kolumn (mätt i den första åtgärdens bild: novemberraden hade rutor 5 px för breda, utan glapp).
// Golv per bredd: minst 28 rutor, minst 10 etiketter (från 640 px minst 10 piller och 4 bandbitar; under 640 minst 8 märken), minst
// 2 rutor under ett band, minst 2 rutor utan band i veckor med band och minst 1 normalruta (en vecka utan band med ett piller).
async function kalenderEtiketter() {
  for (const vp of [{ width: 390, height: 844 }, { width: 640, height: 900 }, { width: 1024, height: 900 }, { width: 1280, height: 900 }]) {
    const namn = `etiketter ${vp.width}`;
    const { page, context } = await oppna("kalender-etiketter", vp, "dark");
    try {
      await page.waitForSelector('section[aria-label="Kalender"] [data-veckorad]', { timeout: 4000 });
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const rut = (/** @type {Element} */ e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        const syns = (/** @type {Element} */ e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
        // Insidan: innanför kanten. En etikett som täcker kanten går ut över rutan, också när den slutar vid ytterkanten.
        const insida = (/** @type {Element} */ e) => { const cs = getComputedStyle(e); const r = rut(e); return { l: r.l + parseFloat(cs.borderLeftWidth), t: r.t + parseFloat(cs.borderTopWidth), r: r.r - parseFloat(cs.borderRightWidth), b: r.b - parseFloat(cs.borderBottomWidth) }; };
        const TOL = 0.5;
        const utanfor = (/** @type {{l:number,t:number,r:number,b:number}} */ x, /** @type {{l:number,t:number,r:number,b:number}} */ i) => ({
          vanster: Math.max(0, i.l - x.l), hoger: Math.max(0, x.r - i.r), topp: Math.max(0, i.t - x.t), botten: Math.max(0, x.b - i.b),
        });
        const spill = (/** @type {{vanster:number,hoger:number,topp:number,botten:number}} */ u) => u.vanster > TOL || u.hoger > TOL || u.topp > TOL || u.botten > TOL;
        const delar = (/** @type {{vanster:number,hoger:number,topp:number,botten:number}} */ u) => Object.entries(u).filter(([, v]) => v > TOL).map(([k, v]) => `${k} ${v.toFixed(1)} px`).join(", ");
        const korsar = (/** @type {{l:number,t:number,r:number,b:number}} */ a, /** @type {{l:number,t:number,r:number,b:number}} */ b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
        const ut = { rutor: 0, etiketter: 0, pillerAntal: 0, bandbitar: 0, markenAntal: 0, rutorUnderBand: 0, rutorUtanBandIBandVecka: 0, brottInom: /** @type {string[]} */ ([]), brottOverlapp: /** @type {string[]} */ ([]), glapp: /** @type {{ dag: string, glapp: number, bandVecka: boolean }[]} */ ([]), brottHojd: /** @type {string[]} */ ([]), brottBredd: /** @type {string[]} */ ([]) };
        for (const rad of document.querySelectorAll("[data-veckorad]")) {
          const rutor = [...rad.querySelectorAll("[data-cal-day]")];
          const bitar = [...rad.querySelectorAll("[data-bandbit]")].filter(syns);
          // Vilka rutor ett band ligger över, i sidled (bandets mitt i kolumnerna ger startkolumn och spann).
          const tackta = new Set();
          for (const bit of bitar) {
            const br = rut(bit);
            const under = rutor.filter((r) => { const x = rut(r); return Math.min(x.r, br.r) - Math.max(x.l, br.l) > 2; });
            for (const r of under) tackta.add(r);
            if (under.length === 0) { ut.brottInom.push(`bandet ${bit.getAttribute("data-bandbit")} ligger över ingen ruta`); continue; }
            const forsta = insida(under[0]);
            const sista = insida(under[under.length - 1]);
            const botten = Math.min(...under.map((r) => insida(r).b));
            const u = utanfor(br, { l: forsta.l, t: Math.min(...under.map((r) => insida(r).t)), r: sista.r, b: botten });
            ut.bandbitar += 1;
            ut.etiketter += 1;
            if (spill(u)) ut.brottInom.push(`bandet "${(bit.textContent || "").trim()}" (${under.map((r) => r.getAttribute("data-cal-day")).join(", ")}) ligger utanför rutorna: ${delar(u)}`);
          }
          const bredder = rutor.map((r) => rut(r).r - rut(r).l);
          const radR = rut(rad).r;
          if (bredder.length > 0 && (Math.max(...bredder) - Math.min(...bredder) > TOL || Math.max(...rutor.map((r) => rut(r).r)) > radR + TOL)) ut.brottBredd.push(`veckan med ${rutor[0].getAttribute("data-cal-day")} har rutor med bredderna ${[...new Set(bredder.map((b) => b.toFixed(1)))].join(" och ")} px och sista rutans högerkant ${Math.max(...rutor.map((r) => rut(r).r)).toFixed(1)} mot radens ${radR.toFixed(1)}`);
          const hojder = rutor.map((r) => rut(r).b - rut(r).t);
          if (hojder.length > 0 && Math.max(...hojder) - Math.min(...hojder) > TOL) ut.brottHojd.push(`veckan med ${rutor[0].getAttribute("data-cal-day")} har rutor med höjderna ${[...new Set(hojder.map((h) => h.toFixed(1)))].join(" och ")} px`);
          for (const ruta of rutor) {
            const dag = /** @type {string} */ (ruta.getAttribute("data-cal-day"));
            ut.rutor += 1;
            const inre = insida(ruta);
            if (tackta.has(ruta)) ut.rutorUnderBand += 1; else if (bitar.length > 0) ut.rutorUtanBandIBandVecka += 1;
            const siffra = ruta.querySelector("[data-dagnummer]");
            const siffraR = siffra ? rut(siffra) : null;
            const pillerEls = [...ruta.querySelectorAll("[data-kalender-piller] > span")].filter(syns);
            const markenEls = [...ruta.querySelectorAll("[data-prick], [data-streck], [data-plus]")].filter(syns);
            for (const e of [...pillerEls, ...markenEls]) {
              const u = utanfor(rut(e), inre);
              ut.etiketter += 1;
              if (e.closest("[data-kalender-piller]")) ut.pillerAntal += 1; else ut.markenAntal += 1;
              if (spill(u)) ut.brottInom.push(`etiketten "${(e.textContent || "").trim() || e.getAttribute("data-prick") || e.getAttribute("data-streck") || "märke"}" i ${dag} ligger utanför rutan: ${delar(u)}`);
            }
            for (const p of pillerEls) {
              const pr = rut(p);
              for (const bit of bitar) if (korsar(pr, rut(bit))) ut.brottOverlapp.push(`pillret "${(p.textContent || "").trim()}" i ${dag} ligger ovanpå bandet "${(bit.textContent || "").trim()}"`);
              if (siffraR && korsar(pr, siffraR)) ut.brottOverlapp.push(`pillret "${(p.textContent || "").trim()}" i ${dag} ligger över dagsiffran`);
            }
            const forsta = pillerEls.find((e) => !/^\+\d+$/.test((e.textContent || "").trim())) ?? pillerEls[0];
            if (forsta && siffraR && !tackta.has(ruta)) ut.glapp.push({ dag, glapp: rut(forsta).t - siffraR.b, bandVecka: bitar.length > 0 });
          }
        }
        return ut;
      });
      // Normalen är glappet i en vecka utan band: dagsiffrans rad och pillrets luft, som de är där inget band spelar in.
      const normal = m.glapp.filter((g) => !g.bandVecka);
      const normalen = normal.length > 0 ? Math.min(...normal.map((g) => g.glapp)) : null;
      matt.push(`${namn}: ${m.rutor} rutor, ${m.etiketter} etiketter (${m.pillerAntal} piller, ${m.markenAntal} märken, ${m.bandbitar} bandbitar), ${m.rutorUnderBand} rutor under band, ${m.rutorUtanBandIBandVecka} utan band i en vecka med band; första pillret under siffran: normalen ${normalen === null ? "saknas" : normalen.toFixed(1) + " px"}, ${m.glapp.filter((g) => g.bandVecka).map((g) => `${g.dag} ${g.glapp.toFixed(1)} px`).join(", ") || "inga rutor utan band i veckor med band"}`);
      const telefon = vp.width < 640;
      krav(m.rutor >= 28, `${namn}: ${m.rutor} rutor mättes, väntat minst 28 (golv: fyra veckor).`);
      krav(telefon ? m.markenAntal >= 8 : m.pillerAntal >= 10 && m.bandbitar >= 4, `${namn}: ${m.pillerAntal} piller, ${m.markenAntal} märken och ${m.bandbitar} bandbitar mättes, väntat ${telefon ? "minst 8 märken" : "minst 10 piller och 4 bandbitar"} (golv).`);
      if (!telefon) krav(m.rutorUnderBand >= 2 && m.rutorUtanBandIBandVecka >= 2, `${namn}: ${m.rutorUnderBand} rutor under band och ${m.rutorUtanBandIBandVecka} utan band i veckor med band, väntat minst 2 av vardera (golv).`);
      if (!telefon) krav(normalen !== null, `${namn}: ingen normalruta mättes (en vecka utan band med ett piller), väntat minst 1 (golv). Utan den finns inget att jämföra platsen mot.`);
      for (const t of m.brottInom) krav(false, `${namn} (a): ${t}.`);
      for (const t of m.brottOverlapp) krav(false, `${namn} (b): ${t}.`);
      if (normalen !== null) for (const g of m.glapp.filter((x) => x.bandVecka)) krav(g.glapp <= normalen + 0.5, `${namn} (c): ${g.dag} står första pillret ${g.glapp.toFixed(1)} px under dagsiffran utan att något band täcker rutan, normalen i en vecka utan band är ${normalen.toFixed(1)} px.`);
      for (const t of m.brottHojd) krav(false, `${namn} (d): ${t}.`);
      for (const t of m.brottBredd) krav(false, `${namn} (e): ${t}.`);
      // En bild per månad, själva månadens ruta och inte fönstret: alla fyra veckorna ska synas (för montaget i PR:en).
      if (bildmapp) {
        for (const manad of ["2026-10", "2026-11"]) await page.locator(`[data-kalender-manad="${manad}"]`).screenshot({ path: path.join(bildmapp, `kalender-etiketter-${manad}-${vp.width}.png`) });
      }
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}

// ══ 49. BANDETS TEXT HAR KONTRAST MOT UNDERLAGET ÖVER EN VALD RUTA, LJUST OCH MÖRKT TEMA (0.120.0, cllp/lifehub.app#367) ═══════════
// CP 2026-10-19: etiketten på en heldag i vald ruta var "nästan osynlig, ljus text på ljus vald cell" i mörkt tema. Rotorsaken: en
// vald ruta är INVERTERAD (`ops-contrast-panel`, ljus ruta i mörkt tema och mörk i ljust), men bandet ligger som ett syskon till rutorna
// och inte som ett barn, så det ärvde sidans textfärg: sidans text på den inverterade ytan. Räknat ur tokens 1,13:1 (mörkt) och 1,18:1
// (ljust). `check-kontrast` mäter token-par och avsnitt 48 mäter bandets geometri, ingen mätte färgen på ett band över en vald ruta.
// Mätningen här är det en person ser: för varje bandbit, i varje tema, tas fyra punkter längs titeln, alla lager under punkten läses
// ur webbläsaren (`elementsFromPoint`, med `pointer-events` tvingat till auto så att även bandets egna lager räknas), den sammansatta
// bakgrunden räknas ut, och kontrasten mot titelns beräknade textfärg (WCAG 2.x) ska vara minst 4,5:1 (`text-liten` är brödtext).
// Golv, per tema och bredd: minst 4 bandbitar, minst 12 punkter (3 per bit) och minst en punkt över en VALD ruta.
async function kalenderBandkontrast() {
  for (const tema of /** @type {const} */ (["light", "dark"])) {
    for (const vp of [{ width: 1024, height: 900 }, { width: 1280, height: 900 }]) {
      const namn = `bandkontrast ${tema} ${vp.width}`;
      const { page, context } = await oppna("kalender-etiketter", vp, tema);
      try {
        await page.waitForSelector('section[aria-label="Kalender"] [data-veckorad] [data-bandbit]', { timeout: 4000 });
        await page.waitForTimeout(300);
        // Välj dagen under titelns början i varje band: ett klick går igenom bandet (`pointer-events-none`) till rutan under.
        const bitar = await page.evaluate(() => [...document.querySelectorAll("[data-bandbit]")].filter((b) => b.getBoundingClientRect().width > 0).map((b, i) => { b.setAttribute("data-bandnr", String(i)); return { id: /** @type {string} */ (b.getAttribute("data-bandbit")), nr: i }; }));
        krav(bitar.length >= 4, `${namn}: ${bitar.length} bandbitar syns, väntat minst 4 (golv).`);
        const lag = /** @type {string[]} */ ([]);
        let punkter = 0;
        let overValdRuta = 0;
        let samst = Infinity;
        const perBit = /** @type {string[]} */ ([]);
        for (const bit of bitar) {
          // ⛔ IN I FÖNSTRET FÖRST: `elementsFromPoint` svarar tomt utanför det, och ett klick utanför träffar ingenting.
          await page.locator(`[data-bandnr="${bit.nr}"]`).scrollIntoViewIfNeeded();
          const plats = await page.evaluate((nr) => { const r = /** @type {Element} */ (document.querySelector(`[data-bandnr="${nr}"]`)).getBoundingClientRect(); return { x: r.left + 12, y: r.top + r.height / 2 }; }, bit.nr);
          await page.mouse.click(plats.x, plats.y);
          await page.waitForTimeout(80);
          const punktlista = await page.evaluate((id) => {
            // Bara under mätningen: kvar skulle den låta nästa klick träffa bandet i stället för rutan under.
            const tillfallig = document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "* { pointer-events: auto !important; }" }));
            const ctx = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
            /** @param {string} css @returns {[number, number, number, number]} */
            const rgba = (css) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "rgba(0,0,0,0)"; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
            /** @param {number[]} c */
            const lum = (c) => { const f = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
            /** @param {Element} e @returns {number} Elementets egen och förfäders opacity. */
            const opacitet = (e) => { let o = 1; for (let n = /** @type {Element | null} */ (e); n; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return o; };
            const bitEl = document.querySelector(`[data-bandnr="${id}"]`);
            if (!bitEl) { tillfallig.remove(); return []; }
            const text = /** @type {HTMLElement} */ (bitEl.querySelector("span:not([data-bandton])"));
            const tr = text.getBoundingClientRect();
            const textfarg = rgba(getComputedStyle(text).color);
            const rad = document.createRange();
            rad.selectNodeContents(text);
            const bredd = Math.min(rad.getBoundingClientRect().width, tr.width);
            const br = bitEl.getBoundingClientRect();
            const ut = [];
            // Fyra punkter längs titelns rad, inom bandbiten.
            for (const f of [0.1, 0.35, 0.6, 0.85]) {
              const x = Math.min(br.right - 2, tr.left + bredd * f);
              const y = tr.top + tr.height / 2;
              const lager = document.elementsFromPoint(x, y);
              // ⛔ INGA LAGER ÄR ETT FEL OCH INGEN VIT BAKGRUND: punkten ligger utanför fönstret eller texten träffades inte.
              if (lager.indexOf(text) < 0) { ut.push({ x: Math.round(x), kontrast: 0, overVald: false, bas: "saknas", text: "saknas" }); continue; }
              const under = lager.slice(lager.indexOf(text) + 1);
              // Sammansätt uppifrån och ner tills ett lager är ogenomskinligt.
              const farger = [];
              for (const e of under) {
                const c = rgba(getComputedStyle(e).backgroundColor);
                const o = opacitet(e);
                if (c[3] * o > 0) farger.push({ c, a: c[3] * o });
                if (c[3] >= 0.999 && o >= 0.999) break;
              }
              let bas = [255, 255, 255];
              for (let i = farger.length - 1; i >= 0; i--) { const { c, a } = farger[i]; bas = [0, 1, 2].map((k) => c[k] * a + bas[k] * (1 - a)); }
              const t = [0, 1, 2].map((k) => textfarg[k] * textfarg[3] + bas[k] * (1 - textfarg[3]));
              const L1 = lum(t);
              const L2 = lum(bas);
              ut.push({
                x: Math.round(x),
                kontrast: (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05),
                overVald: under.some((e) => e.closest('[data-cal-day][aria-pressed="true"]') !== null),
                bas: bas.map(Math.round).join(","),
                text: t.map(Math.round).join(","),
              });
            }
            tillfallig.remove();
            return ut;
          }, bit.nr);
          perBit.push(`${bit.id} ${punktlista.filter((q) => q.overVald).length}/${punktlista.length}`);
          for (const pt of punktlista) {
            punkter += 1;
            samst = Math.min(samst, pt.kontrast);
            if (pt.overVald) overValdRuta += 1;
            if (pt.kontrast < 4.5) lag.push(`bandet ${bit.id} (x ${pt.x}${pt.overVald ? ", över en vald ruta" : ""}): text rgb(${pt.text}) på rgb(${pt.bas}) = ${pt.kontrast.toFixed(2)}:1, väntat minst 4,5:1`);
          }
        }
        matt.push(`${namn}: ${bitar.length} bandbitar, ${punkter} punkter (${overValdRuta} över en vald ruta: ${perBit.join(", ")}), sämsta kontrast ${Number.isFinite(samst) ? samst.toFixed(2) + ":1" : "ingen mättes"}`);
        krav(punkter >= 12 && punkter >= bitar.length * 3, `${namn}: ${punkter} punkter mättes, väntat minst 3 per bandbit och minst 12 (golv).`);
        krav(overValdRuta >= 1 && perBit.every((r) => !r.endsWith(" 0/4")), `${namn}: bitar utan en enda punkt över en vald ruta (${perBit.join(", ")}), väntat minst en per bit (golv). Utan den mäts inte felet.`);
        for (const t of lag.slice(0, 6)) krav(false, `${namn}: ${t}.`);
        if (bildmapp) await page.locator('[data-kalender-manad="2026-11"]').screenshot({ path: path.join(bildmapp, `kalender-band-vald-${tema}-${vp.width}.png`) });
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}

// ══ 50. PRELIMINÄRA POSTER: RING PÅ TELEFON, STRECKAT PILLER OCH KORT FRÅN 640 PX (0.127.0, cllp/lifehub.app#383) ═══════════════
// CP 2026-10-19: en händelse vars datum inte är satt "syns streckad på varje föreslagen dag i kalendern och flyttar till sin dag när ett datum väljs".
// jsdom kör ingen CSS, så att en ring på 6 px är en ring, att ett piller har streckad kant och att ett kort har det går bara att se här. Scenen
// `kalender-preliminar` (skalyta-entry.jsx) har två förslag för en och samma händelse i slagets färg med en vanlig post av samma slag på samma dagar att
// jämföra mot, ett förslag i en kalenders färg, och ett förslag som delar dag med två vanliga poster. Krav, varje del för sig:
//   TELEFON (390): (a) ringen är ihålig, alltså ingen fyllning, (b) en heldragen kant på 1 px i SAMMA färg som den fyllda pricken för samma slag, (c) lika stor som den fyllda, och (d) helt inom sin ruta.
//   FRÅN 640 PX: (e) pillret har streckad kant på alla fyra sidor och ingen fyllning, (f) i samma färg som ett vanligt pillers vänsterkant, (g) lika högt utöver textens rader som ett
//     vanligt piller (luften över och under är nollad när kanten är 1 px, så veckans rutor inte växer av ett förslag), (h) helt inom sin ruta.
//   DAGPANELEN: (i) kortet har streckad vänsterkant i slagets färg, och säger Datum ej satt.
// Golv per bredd: minst 4 preliminära märken och minst 3 vanliga att jämföra mot (telefon), minst 3 preliminära piller och 3 vanliga (från 640), minst 2 kort.
async function kalenderPreliminar() {
  /** @type {Record<string, string>} */
  const prickPar = { "rep~1": "vanlig~1", "rep~2": "vanlig~2", "kal~1": "kal~vanlig", "tre~1": "tre~2" };
  /** @type {Record<string, string>} */
  const titelPar = { "Rösta för rep": "Styrelsemöte", "Resa med kusiner": "Tandläkaren", "Flytta kontoret": "Betala hyran" };
  for (const tema of /** @type {const} */ (["light", "dark"])) {
    for (const vp of [{ width: 390, height: 844 }, { width: 640, height: 900 }, { width: 1280, height: 900 }]) {
      const namn = `preliminära poster ${tema} ${vp.width}`;
      const { page, context } = await oppna("kalender-preliminar", vp, tema);
      try {
        await page.waitForSelector('section[aria-label="Kalender"] [data-veckorad]', { timeout: 4000 });
        await page.waitForTimeout(300);
        const telefon = vp.width < 640;
        const m = await page.evaluate((tel) => {
          const rut = (/** @type {Element} */ e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
          const syns = (/** @type {Element} */ e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
          const alfa = (/** @type {string} */ c) => { const x = /rgba?\(([^)]+)\)/.exec(c); if (!x) return c === "transparent" ? 0 : 1; const d = x[1].split(/[ ,/]+/).filter(Boolean); return d.length > 3 ? Number(d[3]) : 1; };
          const inom = (/** @type {Element} */ e, /** @type {Element} */ cell) => { const a = rut(e); const b = rut(cell); const k = parseFloat(getComputedStyle(cell).borderLeftWidth); return a.l >= b.l + k - 0.5 && a.r <= b.r - k + 0.5 && a.t >= b.t - 0.5 && a.b <= b.b + 0.5; };
          /** @type {{ prel: any[], norm: any[] }} */
          const ut = { prel: [], norm: [] };
          const post = tel ? "[data-prick]" : "[data-kalender-piller] > span";
          for (const el of document.querySelectorAll(post)) {
            if (!syns(el)) continue;
            const text = (el.textContent || "").trim();
            if (!tel && /^\+\d+$/.test(text)) continue;
            const cell = /** @type {Element} */ (el.closest("[data-cal-day]"));
            const cs = getComputedStyle(el);
            // Höjden utan textens rader: titeln bryts sedan cllp/lifehub.app#1907, så två piller har olika många rader.
            const radhojd = parseFloat(cs.lineHeight);
            const utanText = rut(el).h - Math.floor((rut(el).h + 0.5) / radhojd) * radhojd;
            const rad = { utanText, id: el.getAttribute("data-prick") || text, dag: cell.getAttribute("data-cal-day"), preliminar: el.hasAttribute("data-preliminar"), bg: alfa(cs.backgroundColor), vb: parseFloat(cs.borderLeftWidth), tb: parseFloat(cs.borderTopWidth), stilar: [cs.borderTopStyle, cs.borderRightStyle, cs.borderBottomStyle, cs.borderLeftStyle], farg: cs.borderTopColor, vfarg: cs.borderLeftColor, fyll: cs.backgroundColor, w: rut(el).w, h: rut(el).h, inom: inom(el, cell) };
            (rad.preliminar ? ut.prel : ut.norm).push(rad);
          }
          return ut;
        }, telefon);
        matt.push(`${namn}: ${m.prel.length} preliminära och ${m.norm.length} vanliga ${telefon ? "märken" : "piller"}`);
        krav(telefon ? m.prel.length >= 4 && m.norm.length >= 3 : m.prel.length >= 3 && m.norm.length >= 3, `${namn}: ${m.prel.length} preliminära och ${m.norm.length} vanliga ${telefon ? "märken" : "piller"} mättes, väntat minst ${telefon ? 4 : 3} och 3 (golv).`);
        for (const p of m.prel) {
          const ref = m.norm.find((n) => n.id === (telefon ? prickPar : titelPar)[/** @type {string} */ (p.id)]);
          if (!ref) { krav(false, `${namn}: ingen vanlig post att jämföra "${p.id}" mot.`); continue; }
          if (telefon) {
            krav(p.bg === 0, `${namn} (a): ringen för ${p.id} den ${p.dag} har fyllning (alfa ${p.bg}), väntat ingen.`);
            // ⛔ 1 px, inte 1,5: Chromium ritar och räknar `border-[1.5px]` som 1 px också vid skala 3 (mätt, `check-skalyta --bara-0127` före rättelsen), så en bredd
            // på 1,5 vore en siffra som inte ger något. 1 px är tre enhetspixlar på en iPhone.
            krav(p.vb >= 0.9 && p.tb >= 0.9 && p.stilar.every((/** @type {string} */ x) => x === "solid"), `${namn} (b): ${p.id} har kant ${p.tb}/${p.vb} px (${p.stilar.join(",")}), väntat minst 0,9 px solid.`);
            krav(p.farg === ref.fyll, `${namn} (b): ${p.id} har kantfärg ${p.farg}, väntat samma som den fyllda pricken ${ref.fyll}.`);
            krav(Math.abs(p.w - ref.w) < 0.5 && Math.abs(p.h - ref.h) < 0.5, `${namn} (c): ${p.id} är ${p.w.toFixed(1)}x${p.h.toFixed(1)} px, den fyllda ${ref.w.toFixed(1)}x${ref.h.toFixed(1)}.`);
            krav(p.inom, `${namn} (d): ${p.id} den ${p.dag} ligger utanför sin ruta.`);
          } else {
            krav(p.stilar.every((/** @type {string} */ x) => x === "dashed") && p.tb >= 0.9 && p.vb >= 0.9, `${namn} (e): pillret "${p.id}" har kantstilarna ${p.stilar.join(",")} och bredden ${p.tb}/${p.vb}, väntat dashed runt om.`);
            krav(p.bg === 0, `${namn} (e): pillret "${p.id}" har fyllning (alfa ${p.bg}), väntat ingen.`);
            krav(p.farg === ref.vfarg, `${namn} (f): pillret "${p.id}" har kantfärg ${p.farg}, väntat samma som ett vanligt pillers vänsterkant ${ref.vfarg}.`);
            krav(Math.abs(p.utanText - ref.utanText) < 0.5, `${namn} (g): pillret "${p.id}" är ${p.utanText.toFixed(1)} px högre än sina rader, ett vanligt ${ref.utanText.toFixed(1)}.`);
            krav(p.inom, `${namn} (h): pillret "${p.id}" den ${p.dag} ligger utanför sin ruta.`);
          }
        }
        // (i) Dagpanelen: trycket på den 12:e öppnar kortet, streckat och med ordet.
        await page.locator('[data-cal-day="2026-10-12"]').click();
        await page.waitForSelector("[data-dagpanel] [data-postrad][data-preliminar]", { timeout: 3000 });
        const k = await page.evaluate(() => {
          const kort = /** @type {HTMLElement} */ (document.querySelector("[data-dagpanel] [data-postrad][data-preliminar]"));
          const vanligt = [...document.querySelectorAll("[data-dagpanel] [data-postrad]:not([data-preliminar])")].find((x) => (x.textContent || "").includes("Styrelsemöte"));
          // ⛔ 0.327.0 (lifehub.app#1346): kortet är en `OpsListrad`, och kanten är radens smala list: streckad (en kantlinje) för ett förslag, fylld för en vanlig post.
          const kk = /** @type {HTMLElement} */ (kort.querySelector("[data-listrad-kant]"));
          const vk = vanligt ? /** @type {HTMLElement | null} */ (vanligt.querySelector("[data-listrad-kant]")) : null;
          const cs = getComputedStyle(kk);
          const vs = vk ? getComputedStyle(vk) : null;
          return { stil: cs.borderLeftStyle, bredd: parseFloat(cs.borderLeftWidth), farg: cs.borderLeftColor, ord: (kort.textContent || "").includes("Datum ej satt"), vanligStil: vs ? (parseFloat(vs.borderLeftWidth) > 0 ? vs.borderLeftStyle : "fylld") : null, vanligFarg: vs ? vs.backgroundColor : null, vanligBredd: vk ? vk.getBoundingClientRect().width : null, antal: document.querySelectorAll("[data-dagpanel] [data-postrad]").length };
        });
        matt.push(`${namn}: kortet ${JSON.stringify(k)}`);
        krav(k.antal >= 2, `${namn}: ${k.antal} kort i dagpanelen, väntat minst 2 (golv: ett förslag och en vanlig post).`);
        krav(k.stil === "dashed" && k.bredd >= 2.5 && k.vanligStil === "fylld" && k.vanligBredd !== null && Math.abs(k.vanligBredd - 3) <= 0.5, `${namn} (i): förslagets kant är ${k.stil} ${k.bredd} px, den vanliga ${k.vanligStil} ${k.vanligBredd} px, väntat streckad 3 px mot en fylld list på 3 px (0.327.0).`);
        krav(k.farg === k.vanligFarg, `${namn} (i): kortets kantfärg är ${k.farg}, det vanliga kortets ${k.vanligFarg}, väntat samma slagfärg.`);
        krav(k.ord, `${namn} (i): kortet säger inte Datum ej satt.`);
        if (bildmapp) await page.locator('[data-kalender-manad="2026-10"]').screenshot({ path: path.join(bildmapp, `kalender-preliminar-${tema}-${vp.width}.png`) });
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}

// ══ 51. TILLÄGGSRUTAN I NY HÄNDELSE: EFTER KRÄV SVAR, INOM PANELEN, OCH DATUMFÄLTET FÖRSVINNER (0.127.0, cllp/lifehub.app#383) ═════════
// Platsen `handelse.skapa` (beslut 0003): ett tillägg ritar sin ruta direkt efter Kräv svar, och formuläret får `tillagg.datumEjSatt` sant när tillägget säger det.
// Krav, vid 390 och 1280: (a) rutan står efter Kräv svar och inte ovanför det, (b) helt inom panelens bredd, ingen horisontell överflödning, (c) formuläret fick
// `tillagg` med `datumEjSatt: false` och visar Datum, (d) efter ett tryck på brytaren är `datumEjSatt` sant, datumfältet är borta och raden säger att gruppen väljer.
async function nyHandelseTillagg() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `tillägg i Ny händelse ${vp.width}`;
    const { page, context } = await oppna("ny-handelse-tillagg", vp, standardtema, 1, "g3");
    try {
      await page.waitForSelector("section[data-skapa-panel] [data-skapa-tillagg]", { timeout: 4000 });
      await page.waitForTimeout(300);
      const mat = () => page.evaluate(() => {
        const panel = /** @type {HTMLElement} */ (document.querySelector("section[data-skapa-panel]"));
        const ruta = /** @type {HTMLElement} */ (panel.querySelector("[data-skapa-tillagg]"));
        const krav = /** @type {HTMLElement | null} */ (panel.querySelector("[data-krav-svar]"));
        const form = /** @type {any} */ (window).__tillaggProps;
        const etiketter = [...panel.querySelectorAll("label")].map((l) => (l.textContent || "").trim());
        return {
          rutaT: ruta.getBoundingClientRect().top, rutaB: ruta.getBoundingClientRect().bottom, rutaR: ruta.getBoundingClientRect().right,
          kravB: krav ? krav.getBoundingClientRect().bottom : null, panelR: panel.getBoundingClientRect().right,
          efter: !!(krav && krav.compareDocumentPosition(ruta) & Node.DOCUMENT_POSITION_FOLLOWING),
          form, harDatum: etiketter.includes("Datum"), dolt: !!panel.querySelector("[data-datum-dolt]"),
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      const f = await mat();
      matt.push(`${namn}: rutan ${f.rutaT.toFixed(0)}-${f.rutaB.toFixed(0)}, Kräv svar slutar ${f.kravB === null ? "saknas" : f.kravB.toFixed(0)}, formuläret ${JSON.stringify(f.form)}`);
      krav(f.kravB !== null && f.efter && f.rutaT >= f.kravB - 0.5, `${namn} (a): tilläggsrutan börjar ${f.rutaT.toFixed(0)} och Kräv svar slutar ${f.kravB === null ? "saknas" : f.kravB.toFixed(0)}, väntat rutan efter Kräv svar.`);
      krav(f.rutaR <= f.panelR + 0.5 && f.over <= 0, `${namn} (b): rutan slutar ${f.rutaR.toFixed(0)} i en panel som slutar ${f.panelR.toFixed(0)}, sidan flödar över ${f.over} px.`);
      krav(!!f.form && f.form.finns === true && f.form.datumEjSatt === false && f.harDatum, `${namn} (c): formuläret fick ${JSON.stringify(f.form)} och Datum-fältet ${f.harDatum ? "syns" : "saknas"}, väntat tillagg med datumEjSatt false och ett Datum-fält.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-handelse-tillagg-av-${vp.width}.png`), fullPage: true });
      // Brytarens riktiga fält är dolt (`role="switch"` på en checkbox): trycket går på raden, som en person trycker.
      await page.locator("[data-prov-rost] label").click();
      await page.waitForSelector("[data-datum-dolt]", { timeout: 3000 });
      const e = await mat();
      krav(e.form.datumEjSatt === true && !e.harDatum && e.dolt, `${namn} (d): efter trycket är datumEjSatt ${e.form.datumEjSatt}, Datum-fältet ${e.harDatum ? "finns kvar" : "är borta"} och raden ${e.dolt ? "står" : "saknas"}, väntat sant, borta och står.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-handelse-tillagg-pa-${vp.width}.png`), fullPage: true });
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}

// ══ 52. VIDEO I BIBLIOTEKETS DETALJ: FYLLER KOLUMNEN, HAR KONTROLLER OCH EN LÄNK UNDER (0.127.0, cllp/lifehub.app#358) ═══════════════
// CP 2026-10-19: video i Biblioteket, spelad "med en vanlig <video controls playsinline>, utan egen spelare". jsdom ritar ingen video och ingen CSS, så vad som går att
// mäta är hur elementet ligger i detaljen. Scenen `bibliotekvideo` (skalyta-entry.jsx) öppnar en film på 90 MB med en tom data-URL: webbläsaren kan inte spela den
// men ritar sina kontroller ändå. Krav, vid 390 och 1280 px: (a) videon har kontroller, `playsinline` och `preload` metadata, (b) den fyller sin behållare i bredd
// och sticker inte ut, (c) den är varken hopskrumpen (minst 100 px hög) eller högre än 384 px, (d) Ladda ned står UNDER den och inom fönstret, och (e) sidan
// flödar inte över i sidled. Golv: ett videoelement och en Ladda ned mättes.
// ⛔ (0.228.0, cllp/lifehub.app#765) Förut mättes filnamnet som länk under videon. Filnamnet är nu text och Ladda ned en knapp, så utvägen som mäts är knappen, och
// (f) ingen länk i videons behållare bär en adress: ingen lagringsadress med token går att trycka på.
async function bibliotekVideo() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `video i biblioteket ${vp.width}`;
    const { page, context } = await oppna("bibliotekvideo", vp);
    try {
      await page.waitForSelector("[data-bibliotek-video]", { timeout: 4000 });
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const v = /** @type {HTMLVideoElement} */ (document.querySelector("[data-bibliotek-video]"));
        // Kolumnen är videons egen behållare (`data-bibliotek-fil`): detaljens innehåll har en läsbredd, och videon ska fylla den och inte mer.
        const kol = /** @type {HTMLElement} */ (v.parentElement);
        const vr = v.getBoundingClientRect();
        const kr = kol.getBoundingClientRect();
        const lank = v.parentElement ? v.parentElement.querySelector("[data-bibliotek-ladda-ned]") : null;
        const lr = lank ? lank.getBoundingClientRect() : null;
        const adresser = v.parentElement ? v.parentElement.querySelectorAll("a[href]").length : -1;
        return {
          videor: document.querySelectorAll("video").length, kontroller: v.controls, inline: v.hasAttribute("playsinline"), preload: v.preload,
          w: vr.width, h: vr.height, vl: vr.left, vr: vr.right, vb: vr.bottom, kw: kr.width, kl: kr.left, kr: kr.right,
          lank: lr ? { t: lr.top, b: lr.bottom, r: lr.right, tag: lank?.tagName } : null, adresser, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, fonsterB: window.innerHeight,
        };
      });
      matt.push(`${namn}: video ${m.w.toFixed(0)}x${m.h.toFixed(0)} i en kolumn på ${m.kw.toFixed(0)}, Ladda ned ${JSON.stringify(m.lank)}, länkar med adress ${m.adresser}`);
      krav(m.videor === 1 && m.lank !== null, `${namn}: ${m.videor} videoelement och ${m.lank ? "en" : "ingen"} Ladda ned mättes, väntat 1 och en (golv).`);
      krav(m.lank?.tag === "BUTTON" && m.adresser === 0, `${namn} (f): Ladda ned är ${m.lank?.tag ?? "inget"} och behållaren har ${m.adresser} länkar med adress, väntat en knapp och inga länkar.`);
      krav(m.kontroller && m.inline && m.preload === "metadata", `${namn} (a): controls ${m.kontroller}, playsinline ${m.inline}, preload "${m.preload}", väntat true, true och "metadata".`);
      krav(Math.abs(m.w - m.kw) <= 1 && m.vl >= m.kl - 0.5 && m.vr <= m.kr + 0.5, `${namn} (b): videon är ${m.w.toFixed(0)} px bred i en kolumn på ${m.kw.toFixed(0)} (${m.vl.toFixed(0)}-${m.vr.toFixed(0)} mot ${m.kl.toFixed(0)}-${m.kr.toFixed(0)}), väntat full bredd inom kolumnen.`);
      krav(m.h >= 100 && m.h <= 384.5, `${namn} (c): videon är ${m.h.toFixed(0)} px hög, väntat 100 till 384.`);
      krav(!!m.lank && m.lank.t >= m.vb - 0.5 && m.lank.r <= vp.width && m.lank.b <= m.fonsterB * 3, `${namn} (d): Ladda ned ${m.lank ? `ligger ${m.lank.t.toFixed(0)}-${m.lank.b.toFixed(0)} och slutar ${m.lank.r.toFixed(0)}` : "saknas"}, videon slutar ${m.vb.toFixed(0)}, väntat Ladda ned under videon och inom bredden.`);
      krav(m.over <= 0, `${namn} (e): sidan flödar över ${m.over} px.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `bibliotek-video-${vp.width}.png`) });
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}

// ══ 52b. KARTAN I BIBLIOTEKETS DETALJ HAR EN HÖJD (0.228.0, cllp/lifehub.app#765) ═══════════════════════════════════════════════════════════════
// CP 2026-11-14: "Jag kan inte se att jag får upp en karta." Mätt i appens mätbygge: kartans ruta var 0 px hög sedan 0.224.0. Den bar bara klassnamnet `ops-karta`, som ingen CSS
// definierade, och den inre ytan är `absolute inset-0`. jsdom kör ingen CSS och såg det aldrig. Scenen `bibliotekkarta` (skalyta-entry.jsx) öppnar en GeoJSON-fil i detaljen
// med `hamtaFil`, alltså samma väg som i appen. Krav, vid 390 och 1280 px: (a) kartans ruta (`[data-karta]`) finns, (b) den är minst 200 px hög och fyller sin kolumn i bredd,
// (c) den inre ytan som MapLibre ritar i är lika stor som rutan, (d) Ladda ned står under kartan, och (e) sidan flödar inte över i sidled. Golv: en ruta mättes.
/*
 * ══ 52e. ALLA VERKTYG ÖVERST I VERKTYG-MENYN (0.234.0, cllp/lifehub.app#842 C). Ett tryck på Verktyg visade bara de fästa verktygen, och alla nåddes
 * bara med ett långtryck, "och det hittar ingen". Vid 390, i ljust och mörkt: (a) knappen Alla verktyg står överst i menyn, (b) ringen är streckad och
 * lika stor som de andras, och (c) dess kant har en färg som syns mot dimman. Golv: menyn öppnades och minst en rad till mättes.
 */
async function verktygMeny() {
  for (const tema of ["light", "dark"]) {
    const namn = `Verktyg-menyn 390 ${tema === "dark" ? "mörkt" : "ljust"}`;
    const { page, context } = await oppna("verktygmeny", { width: 390, height: 844 }, tema);
    try {
      await page.locator("[data-ops-appar-knapp]").first().click();
      await page.waitForSelector("[data-snabbmeny-alla]", { timeout: 4000 });
      await page.waitForTimeout(250);
      const m = await page.evaluate(() => {
        const meny = /** @type {HTMLElement} */ (document.querySelector("[data-ops-snabbmeny='appar']"));
        const knappar = [...meny.querySelectorAll("button")];
        const ring = /** @type {HTMLElement} */ (knappar[0]?.querySelector("span"));
        const annan = /** @type {HTMLElement | null} */ (knappar[1]?.querySelector("span") ?? null);
        const rs = ring ? getComputedStyle(ring) : null;
        const rr = ring?.getBoundingClientRect();
        const ar = annan?.getBoundingClientRect();
        return {
          forsta: knappar[0]?.getAttribute("aria-label") ?? null, rader: knappar.length, stil: rs?.borderTopStyle ?? null, kant: rs?.borderTopColor ?? null,
          w: rr?.width ?? 0, h: rr?.height ?? 0, aw: ar?.width ?? 0, ah: ar?.height ?? 0, overst: rr && ar ? rr.top < ar.top : false,
        };
      });
      matt.push(`${namn}: första ${m.forsta}, ${m.rader} knappar, ringen ${m.w}x${m.h} (${m.stil}, ${m.kant}), nästa ${m.aw}x${m.ah}`);
      krav(m.rader >= 2, `${namn}: ${m.rader} knappar i menyn, väntat minst 2 (golv).`);
      krav(m.forsta === "Alla verktyg" && m.overst, `${namn} (a): första knappen är ${m.forsta}, väntat Alla verktyg överst.`);
      krav(m.stil === "dashed" && Math.abs(m.w - m.aw) <= 0.5 && Math.abs(m.h - m.ah) <= 0.5, `${namn} (b): ringen är ${m.stil}, ${m.w}x${m.h} mot ${m.aw}x${m.ah}.`);
      krav(!!m.kant && m.kant !== "rgba(0, 0, 0, 0)", `${namn} (c): ringens kant har ingen färg (${m.kant}).`);
      const bild = process.env.VERKTYG_MENY_BILD;
      if (bild) await page.screenshot({ path: bild.replace("{tema}", tema === "dark" ? "morkt" : "ljust") });
    } catch (e) {
      krav(false, `${namn}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      await context.close();
    }
  }
}

/**
 * Avsnitt 52f (0.241.0): kalendermenyns rader ligger inte i varandra. CP 2026-11-18 23.10, med en skärmbild av menyn i mörkt läge: "Hover i kalendrars meny
 * överlappar varandras ramar. Ser lite grötigt ut." Raden "Visas som Händelser" under en kalender var dragen 6 px upp (`-mt-1.5`) in i kalenderradens tonade
 * yta, så två rundade ytor låg på varandra så fort båda var tonade (vald rad och hovring). Mätningen: varje yta som kan tonas i listan (kalenderradens yta,
 * knappen Visas som och Visa bara den här) slutar innan nästa börjar, i den ordning de står. Golv: minst fyra ytor och minst en knapp under en rad.
 * ⛔ 0.325.0 (cllp/lifehub.app#1342): knapparna under raderna är borta (visningen och Visa bara den här ligger i radens meny). Mätningen står kvar för raderna, och nu ska
 * det INTE finnas någon yta under en rad, och varje rad är minst 44 px hög. Golvet är ytans tre kalendrar, alla som rader.
 */
async function kalenderRader() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `kalendermenyns rader ${vp.width}`;
    const { page, context } = await oppna("kalender", vp, "dark");
    try {
      await page.getByRole("button", { name: /^Kalendrar:/ }).click();
      await page.waitForSelector("[data-radix-popper-content-wrapper] [data-kalenderrad]", { timeout: 4000 });
      await page.waitForTimeout(250);
      const m = await page.evaluate(() => {
        const lista = document.querySelector("[data-radix-popper-content-wrapper] [data-kalenderlista]");
        if (!lista) return { ytor: 0, under: 0, laga: 0, brott: ["ingen kalenderlista i menyn"] };
        const ytor = [...lista.querySelectorAll("[data-kalenderrad-yta]")].filter((e) => e.getBoundingClientRect().height > 0);
        const laga = ytor.filter((e) => e.getBoundingClientRect().height < 44 - 0.5).length;
        // ⛔ "UNDER EN RAD" MÄTS PÅ DAGENS ELEMENT (granskningen av PR 743): allt i en kalenderrad som syns och börjar nedanför radens yta. Här räknades `[data-kalendervisning-knapp]` och
        // `[data-visa-bara]`, som inte finns sedan 0.325.0, och kravet på noll kunde då aldrig falla. Kommer en knapp eller en utfällning tillbaka under raden räknas den här.
        const underRad = [...lista.querySelectorAll("[data-kalenderrad]")].flatMap((rad) => {
          const y = rad.querySelector("[data-kalenderrad-yta]");
          if (!y) return [];
          const botten = y.getBoundingClientRect().bottom;
          // ⛔ DET SOM ÄR DOLT FÖR ÖGAT RÄKNAS INTE: under 768 px är ⋮ `sr-only` (1 px och klippt), men knappen inuti har sin fulla ruta, och den låg nedanför ytan
          // (mätt i CI på 6bc0e327: "3 knappar under en rad" vid 390). En förälder i raden på högst 1 px klipper bort den för den som ser.
          const dold = (/** @type {Element} */ e) => {
            for (let x = e; x && x !== rad; x = x.parentElement) {
              const r = x.getBoundingClientRect();
              if (r.width <= 1 || r.height <= 1) return true;
            }
            return false;
          };
          return [...rad.querySelectorAll("*")].filter((e) => {
            const r = e.getBoundingClientRect();
            return r.height > 0 && r.width > 1 && r.top >= botten - 0.5 && !dold(e);
          });
        });
        const brott = [];
        for (let i = 1; i < ytor.length; i += 1) {
          const a = ytor[i - 1].getBoundingClientRect();
          const b = ytor[i].getBoundingClientRect();
          const etikett = (/** @type {Element} */ e) => (e.textContent || "").trim().slice(0, 30);
          if (b.top < a.bottom - 0.5) brott.push(`"${etikett(ytor[i])}" börjar ${(a.bottom - b.top).toFixed(1)} px inne i "${etikett(ytor[i - 1])}"`);
        }
        return { ytor: ytor.length, under: underRad.length, laga, brott };
      });
      matt.push(`${namn}: ${m.ytor} ytor, ${m.under} knappar under en rad, ${m.laga} rader under 44 px, ${m.brott.length} överlapp`);
      // ⛔ GOLVET ÄR KALENDRARNA I YTAN, ALLA TRE (Styrelsen, Resor, Privat i `KAL_KALENDRAR`), och varje kalender ska stå i listan (granskningen av PR 743).
      // Till 0.322.0 var golvet 4 ytor, och det räknade raderna (3) plus minst en knapp under en rad ("Visas som"). Sedan #1342 (0.325.0) finns inga knappar under
      // raderna, så golvet är raderna själva: färre än tre betyder att en kalender saknas.
      krav(m.ytor === 3 && m.under === 0 && m.laga === 0, `${namn}: ${m.ytor} rader, ${m.under} knappar under en rad och ${m.laga} rader under 44 px, väntat alla 3 kalendrar som rader (golv), ingen knapp under en rad och inga låga rader (0.325.0, #1342).`);
      krav(m.brott.length === 0, `${namn}: ytorna ligger i varandra: ${m.brott.join("; ")}.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalendermenyn-rader-${vp.width}.png`) });
    } catch (e) {
      krav(false, `${namn}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      await context.close();
    }
  }
}

async function bibliotekKarta() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `karta i biblioteket ${vp.width}`;
    const { page, context } = await oppna("bibliotekkarta", vp);
    try {
      // `attached` och inte synlig: en ruta på 0 px räknar Playwright som osynlig, och då hade provet avbrutits i stället för att säga höjden.
      await page.waitForSelector("[data-karta]", { state: "attached", timeout: 6000 });
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const r = /** @type {HTMLElement} */ (document.querySelector("[data-karta]"));
        const rr = r.getBoundingClientRect();
        const inre = /** @type {HTMLElement | null} */ (r.firstElementChild);
        const ir = inre ? inre.getBoundingClientRect() : null;
        const kol = /** @type {HTMLElement} */ (r.closest("[data-bibliotek-fil]") ?? r.parentElement);
        const kr = kol.getBoundingClientRect();
        const ladda = document.querySelector("[data-bibliotek-ladda-ned]");
        const lr = ladda ? ladda.getBoundingClientRect() : null;
        return {
          rutor: document.querySelectorAll("[data-karta]").length, w: rr.width, h: rr.height, b: rr.bottom, kw: kr.width,
          inre: ir ? { w: ir.width, h: ir.height } : null, ladda: lr ? { t: lr.top } : null, fel: r.getAttribute("data-karta-fel"),
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      matt.push(`${namn}: rutan ${m.w.toFixed(0)}x${m.h.toFixed(0)} i en kolumn på ${m.kw.toFixed(0)}, inre ${m.inre ? `${m.inre.w.toFixed(0)}x${m.inre.h.toFixed(0)}` : "saknas"}, Ladda ned ${JSON.stringify(m.ladda)}, fel ${m.fel ?? "inget"}`);
      krav(m.rutor === 1, `${namn} (a): ${m.rutor} kartrutor mättes, väntat 1 (golv).`);
      krav(m.h >= 200 && Math.abs(m.w - m.kw) <= 1, `${namn} (b): kartans ruta är ${m.w.toFixed(0)}x${m.h.toFixed(0)} i en kolumn på ${m.kw.toFixed(0)}, väntat minst 200 px hög och full bredd.`);
      krav(!!m.inre && Math.abs(m.inre.w - m.w) <= 1 && Math.abs(m.inre.h - m.h) <= 1, `${namn} (c): ytan MapLibre ritar i är ${m.inre ? `${m.inre.w.toFixed(0)}x${m.inre.h.toFixed(0)}` : "saknas"}, rutan ${m.w.toFixed(0)}x${m.h.toFixed(0)}, väntat lika stora.`);
      krav(!!m.ladda && m.ladda.t >= m.b - 0.5, `${namn} (d): Ladda ned ${m.ladda ? `börjar ${m.ladda.t.toFixed(0)}` : "saknas"}, kartan slutar ${m.b.toFixed(0)}, väntat Ladda ned under kartan.`);
      krav(m.over <= 0, `${namn} (e): sidan flödar över ${m.over} px.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `bibliotek-karta-${vp.width}.png`) });
      // ══ 52c. HELSKÄRM (0.234.0). CP 2026-11-16: "Jag kan inte få en fullscreen för kartor, det är ett måste." Ett tryck på Helskärm: (f) kartans ruta fyller
      // fönstret, i webbläsarens helskärm eller i reservlagret, (g) ytan MapLibre ritar i fyller rutan (kartan ritades om), (h) Stäng helskärm syns och ligger
      // inom fönstret, och (i) efter Stäng är rutan tillbaka i sin kolumn. Golv: ett läge lästes.
      await page.getByRole("button", { name: "Helskärm" }).click();
      await page.waitForSelector("[data-karta-helskarm]", { state: "attached", timeout: 3000 });
      await page.waitForTimeout(400);
      const h = await page.evaluate(() => {
        const r = /** @type {HTMLElement} */ (document.querySelector("[data-karta]"));
        const rr = r.getBoundingClientRect();
        const ir = /** @type {HTMLElement} */ (r.firstElementChild).getBoundingClientRect();
        const knapp = document.querySelector("[data-karta-helskarm-knapp='stang']");
        const kr = knapp ? knapp.getBoundingClientRect() : null;
        return { lage: r.getAttribute("data-karta-helskarm"), w: rr.width, h: rr.height, iw: ir.width, ih: ir.height, vw: window.innerWidth, vh: window.innerHeight, knapp: kr ? { t: kr.top, l: kr.left, b: kr.bottom, r: kr.right } : null };
      });
      matt.push(`${namn}, helskärm: läget ${h.lage}, rutan ${h.w.toFixed(0)}x${h.h.toFixed(0)} i ett fönster på ${h.vw}x${h.vh}, inre ${h.iw.toFixed(0)}x${h.ih.toFixed(0)}, Stäng ${JSON.stringify(h.knapp)}`);
      krav(h.lage === "helskarm" || h.lage === "fonster", `${namn} (f): läget är ${h.lage}, väntat helskarm eller fonster (golv).`);
      krav(Math.abs(h.w - h.vw) <= 1 && Math.abs(h.h - h.vh) <= 1, `${namn} (f): kartan är ${h.w.toFixed(0)}x${h.h.toFixed(0)} i helskärm, fönstret ${h.vw}x${h.vh}.`);
      krav(Math.abs(h.iw - h.w) <= 1 && Math.abs(h.ih - h.h) <= 1, `${namn} (g): ytan är ${h.iw.toFixed(0)}x${h.ih.toFixed(0)}, rutan ${h.w.toFixed(0)}x${h.h.toFixed(0)}, väntat lika stora.`);
      krav(!!h.knapp && h.knapp.t >= 0 && h.knapp.l >= 0 && h.knapp.b <= h.vh && h.knapp.r <= h.vw, `${namn} (h): Stäng helskärm ${JSON.stringify(h.knapp)}, väntat inom fönstret.`);
      const skarmbild = process.env.KARTA_HELSKARM_BILD;
      if (skarmbild) await page.screenshot({ path: skarmbild.replace("{bredd}", String(vp.width)) });
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `bibliotek-karta-helskarm-${vp.width}.png`) });
      await page.getByRole("button", { name: "Stäng helskärm" }).click();
      // Vänta på villkoret, inte på en fast tid (cllp/lifehub.app#915, regel 14). Webbläsarens helskärm släpps asynkront: läget i React är null direkt,
      // men rutan har fönstrets höjd tills webbläsaren lämnat helskärmen. Mätt 2026-11-22 på 974c052: CI gav (i) rött med höjden 900 efter 300 ms,
      // samma commit ensam lokalt gav 4091 kontroller utan brott. En karta som aldrig går tillbaka är fortfarande röd: väntan slutar efter 3 s, och
      // kravet nedan läser läget och höjden som de är då.
      await page.waitForFunction(() => {
        const r = document.querySelector("[data-karta]");
        return !!r && r.getAttribute("data-karta-helskarm") === null && r.getBoundingClientRect().height < window.innerHeight;
      }, null, { timeout: 3000 }).catch(() => {});
      const efter = await page.evaluate(() => {
        const r = /** @type {HTMLElement} */ (document.querySelector("[data-karta]"));
        return { lage: r.getAttribute("data-karta-helskarm"), h: r.getBoundingClientRect().height };
      });
      krav(efter.lage === null && efter.h < h.vh, `${namn} (i): efter Stäng är läget ${efter.lage} och höjden ${efter.h.toFixed(0)}, väntat tillbaka i kolumnen.`);
      // ══ 52d. POPUPENS KONTRAST (0.234.0). CP 2026-11-16, med en skärmbild i mörkt läge: "kontrasterna funkar inte på locations". Rubriken stod i nästan vit text på
      // MapLibres vita ruta. ⛔ POPUPEN ÄR BYGGD HÄR, MED MAPLIBRES EGNA KLASSER OCH KARTVYNS: scenens karta laddar inga brickor utan nät, så punkten ritas aldrig och går inte
      // att trycka på. Det som mäts är kaskaden, alltså `maplibre-gl.css` (utanför lagren), kartvyns `KARTPOPUP_CSS` (som vyn lagt i dokumentet) och temats token, och den är
      // densamma som för en riktig popup. Klasserna på rubrik och knapp är samma som `popupElement` och vyn sätter (vitest-provet `karta-helskarm` mäter dem). I ljust och
      // mörkt: (k) rubrikens kontrast mot rutan är minst 4,5:1, (l) pilens färg är rutans, och (m) Stäng har en träffyta på minst 44 px. Golv: en popup mättes per tema.
      for (const tema of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: tema });
        await page.waitForTimeout(150);
        await page.evaluate(() => {
          const yta = /** @type {HTMLElement} */ (document.querySelector("[data-karta-yta]"));
          const popup = document.createElement("div");
          popup.className = "maplibregl-popup ops-karta-popup maplibregl-popup-anchor-bottom";
          popup.style.cssText = "position:absolute;left:40px;top:40px;transform:none";
          popup.innerHTML = '<div class="maplibregl-popup-tip"></div><div class="maplibregl-popup-content"><div class="grid gap-1"><p class="m-0 font-karta-ort text-rubrik text-ink">Promenad genom Gamla stan</p><p class="m-0 font-karta-etikett text-etikett text-ink-secondary wrap-anywhere">Från Stortorget till Skeppsbron.</p><button type="button" aria-label="Stäng" data-karta-popup-stang="" class="absolute top-0 right-0 flex size-11 cursor-pointer items-center justify-center rounded-base text-ink-secondary hover:bg-hover hover:text-ink">x</button></div></div>';
          popup.querySelector("[data-karta-popup-stang]")?.addEventListener("click", () => popup.remove());
          yta.append(popup);
        });
        if ((await page.locator("#ops-karta-popup-stil").count()) !== 1) throw new Error("kartvyns popupstil saknas i dokumentet");
        const p = await page.evaluate(() => {
          const rgb = (/** @type {string} */ v) => (v.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
          const lum = (/** @type {number[]} */ c) => {
            const [r, g, b] = c.map((x) => {
              const s = x / 255;
              return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const ruta = /** @type {HTMLElement} */ (document.querySelector(".maplibregl-popup-content"));
          const rubrik = /** @type {HTMLElement} */ (ruta.querySelector("p"));
          const tip = /** @type {HTMLElement} */ (document.querySelector(".maplibregl-popup-tip"));
          const knapp = /** @type {HTMLElement} */ (ruta.querySelector("[data-karta-popup-stang]"));
          const bg = rgb(getComputedStyle(ruta).backgroundColor);
          const fg = rgb(getComputedStyle(rubrik).color);
          const [a, b] = [lum(bg), lum(fg)].sort((x, y) => y - x);
          const tipCs = getComputedStyle(tip);
          const tipFarger = [tipCs.borderTopColor, tipCs.borderBottomColor, tipCs.borderLeftColor, tipCs.borderRightColor];
          const kr = knapp ? knapp.getBoundingClientRect() : null;
          return { bg: getComputedStyle(ruta).backgroundColor, fg: getComputedStyle(rubrik).color, kontrast: (a + 0.05) / (b + 0.05), tipHarYtan: tipFarger.includes(getComputedStyle(ruta).backgroundColor), knapp: kr ? { w: kr.width, h: kr.height } : null };
        });
        const tnamn = `${namn}, popup ${tema === "dark" ? "mörkt" : "ljust"}`;
        matt.push(`${tnamn}: ruta ${p.bg}, rubrik ${p.fg}, kontrast ${p.kontrast.toFixed(2)}, pilen ${p.tipHarYtan ? "har rutans färg" : "har INTE rutans färg"}, Stäng ${JSON.stringify(p.knapp)}`);
        krav(p.kontrast >= 4.5, `${tnamn} (k): rubrikens kontrast är ${p.kontrast.toFixed(2)}:1 (${p.fg} på ${p.bg}), väntat minst 4,5:1.`);
        krav(p.tipHarYtan, `${tnamn} (l): pilen har inte rutans färg ${p.bg}.`);
        krav(!!p.knapp && p.knapp.w >= 44 && p.knapp.h >= 44, `${tnamn} (m): Stäng är ${JSON.stringify(p.knapp)}, väntat minst 44x44.`);
        const popupbild = process.env.KARTA_POPUP_BILD;
        if (popupbild) await page.screenshot({ path: popupbild.replace("{bredd}", String(vp.width)).replace("{tema}", tema === "dark" ? "morkt" : "ljust") });
        await page.locator("[data-karta-popup-stang]").click();
        await page.waitForTimeout(150);
        krav((await page.locator(".maplibregl-popup").count()) === 0, `${tnamn}: popupen stängdes inte av Stäng.`);
      }
      await page.emulateMedia({ colorScheme: "light" });
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
  await kartaPaIphone();
  await kartaNarHelskarmenVantar();
}

// ══ 52f. PÅ EN IPHONE ÄR KARTANS HELSKÄRM LAGRET, OCH LAGRET TÄCKER SKÄRMEN (0.263.0, cllp/lifehub.app#967) ═══════════════════════════════════════════
// CP 2026-11-25: "det ska vara lite svårare att stänga helskärmsläge ... Annars så stängs den nästan hela tiden när man sveper runt." På iPhone och iPad stänger
// ett svep nedåt webbläsarens helskärm (WebKit, se `useHelskarm`), så kartan väljer lagret där. Lagret mättes aldrig förut: Chromium fick webbläsarens helskärm, och
// mätt i montaget för #967 låg lagret kvar i sidans kolumn, eftersom det bar både `relative` och `fixed` och `relative` vann. Scenen öppnas med en iPhones användaragent
// och pekskärm. Krav, vid 390: (n) läget är `fonster`, (o) rutan täcker fönstret från hörnet, (p) ytan MapLibre ritar i fyller rutan, (q) Stäng är minst 44 px och inom
// fönstret, (r) infofältets handtag står längst ned i full bredd och (s) knappkolumnen uppe till höger ligger inom fönstret. Golv: ett läge lästes.
async function kartaPaIphone() {
  const vp = { width: 390, height: 844 };
  const namn = "karta i biblioteket 390 på iPhone";
  const kontext = { isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" };
  const { page, context } = await oppna("bibliotekkarta", vp, standardtema, 1, null, 0, { kontext });
  try {
    await page.waitForSelector("[data-karta]", { state: "attached", timeout: 6000 });
    await page.getByRole("button", { name: "Helskärm" }).click();
    await page.waitForSelector("[data-karta-helskarm]", { state: "attached", timeout: 3000 });
    await page.waitForTimeout(400);
    const h = await page.evaluate(() => {
      const r = /** @type {HTMLElement} */ (document.querySelector("[data-karta]"));
      const rr = r.getBoundingClientRect();
      const ir = /** @type {HTMLElement} */ (r.querySelector("[data-karta-yta]")).getBoundingClientRect();
      const ruta = (/** @type {Element | null} */ el) => {
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { t: b.top, l: b.left, b: b.bottom, r: b.right, w: b.width, h: b.height };
      };
      return {
        lage: r.getAttribute("data-karta-helskarm"),
        x: rr.left, y: rr.top, w: rr.width, h: rr.height, iw: ir.width, ih: ir.height, vw: window.innerWidth, vh: window.innerHeight,
        stang: ruta(document.querySelector("[data-karta-helskarm-knapp='stang']")),
        handtag: ruta(document.querySelector("[data-karta-info]")),
        kolumn: ruta(document.querySelector("[data-karta-kontroller]")),
      };
    });
    matt.push(`${namn}: läget ${h.lage}, rutan ${h.w.toFixed(0)}x${h.h.toFixed(0)} vid (${h.x.toFixed(0)}, ${h.y.toFixed(0)}) i ett fönster på ${h.vw}x${h.vh}, Stäng ${JSON.stringify(h.stang)}, infofältet ${JSON.stringify(h.handtag)}, knapparna ${JSON.stringify(h.kolumn)}`);
    krav(h.lage === "fonster", `${namn} (n): läget är ${h.lage}, väntat fonster (webbläsarens helskärm stängs av ett svep på iPhone).`);
    krav(Math.abs(h.x) <= 1 && Math.abs(h.y) <= 1 && Math.abs(h.w - h.vw) <= 1 && Math.abs(h.h - h.vh) <= 1, `${namn} (o): rutan är ${h.w.toFixed(0)}x${h.h.toFixed(0)} vid (${h.x.toFixed(0)}, ${h.y.toFixed(0)}), väntat hela fönstret ${h.vw}x${h.vh} från hörnet.`);
    krav(Math.abs(h.iw - h.w) <= 1 && Math.abs(h.ih - h.h) <= 1, `${namn} (p): ytan är ${h.iw.toFixed(0)}x${h.ih.toFixed(0)}, rutan ${h.w.toFixed(0)}x${h.h.toFixed(0)}.`);
    const st = h.stang;
    krav(!!st && st.w >= 44 && st.h >= 44 && st.t >= 0 && st.l >= 0 && st.b <= h.vh && st.r <= h.vw, `${namn} (q): Stäng ${JSON.stringify(st)}, väntat minst 44 px och inom fönstret.`);
    const ha = h.handtag;
    krav(!!ha && Math.abs(ha.b - h.vh) <= 1 && Math.abs(ha.w - h.vw) <= 1 && ha.h >= 44, `${namn} (r): infofältet ${JSON.stringify(ha)}, väntat längst ned i full bredd och minst 44 px högt.`);
    const ko = h.kolumn;
    krav(!!ko && ko.t >= 0 && ko.r <= h.vw && ko.b <= h.vh, `${namn} (s): knapparna ${JSON.stringify(ko)}, väntat inom fönstret.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "bibliotek-karta-iphone-helskarm-390.png") });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 52g. MEDAN WEBBLÄSARENS HELSKÄRM VÄNTAR TÄCKER KARTAN ÄNDÅ SKÄRMEN (0.263.1, cllp/lifehub.app#967) ═══════════════════════════════════════════════════════
// CP 2026-11-25, med Sardinien rutt v12 i Biblioteket på datorn: "kommer upp fullskärm men inom samma ram ... Det saknas alltså en fullscreen som för PDF och html",
// och "Den här fullscreen viewn är helt oanvändbar i web." Läget sätts till helskärm innan webbläsaren svarat, och kartan bar då bara `relative`: den litade på att
// webbläsaren gav den storleken. Medan begäran väntade, eller om den aldrig blev av, stod kartan i sin ram med Stäng synligt. Scenen öppnas i Chromium vid 1280 med en
// `requestFullscreen` som aldrig svarar. Krav: (t) läget är `helskarm`, (u) rutan täcker fönstret från hörnet och (v) ytan MapLibre ritar i fyller rutan. Golv: ett läge lästes.
async function kartaNarHelskarmenVantar() {
  const vp = { width: 1280, height: 800 };
  const namn = "karta i biblioteket 1280, helskärmen väntar";
  const init = "Element.prototype.requestFullscreen = function () { return new Promise(() => {}); };";
  const { page, context } = await oppna("bibliotekkarta", vp, standardtema, 1, null, 0, { init });
  try {
    await page.waitForSelector("[data-karta]", { state: "attached", timeout: 6000 });
    await page.getByRole("button", { name: "Helskärm" }).click();
    await page.waitForSelector("[data-karta-helskarm]", { state: "attached", timeout: 3000 });
    await page.waitForTimeout(400);
    const h = await page.evaluate(() => {
      const r = /** @type {HTMLElement} */ (document.querySelector("[data-karta]"));
      const rr = r.getBoundingClientRect();
      const ir = /** @type {HTMLElement} */ (r.querySelector("[data-karta-yta]")).getBoundingClientRect();
      return { lage: r.getAttribute("data-karta-helskarm"), x: rr.left, y: rr.top, w: rr.width, h: rr.height, iw: ir.width, ih: ir.height, vw: window.innerWidth, vh: window.innerHeight };
    });
    matt.push(`${namn}: läget ${h.lage}, rutan ${h.w.toFixed(0)}x${h.h.toFixed(0)} vid (${h.x.toFixed(0)}, ${h.y.toFixed(0)}) i ett fönster på ${h.vw}x${h.vh}`);
    krav(h.lage === "helskarm", `${namn} (t): läget är ${h.lage}, väntat helskarm (begäran är skickad men har inte svarat).`);
    krav(Math.abs(h.x) <= 1 && Math.abs(h.y) <= 1 && Math.abs(h.w - h.vw) <= 1 && Math.abs(h.h - h.vh) <= 1, `${namn} (u): rutan är ${h.w.toFixed(0)}x${h.h.toFixed(0)} vid (${h.x.toFixed(0)}, ${h.y.toFixed(0)}), väntat hela fönstret ${h.vw}x${h.vh} från hörnet.`);
    krav(Math.abs(h.iw - h.w) <= 1 && Math.abs(h.ih - h.h) <= 1, `${namn} (v): ytan är ${h.iw.toFixed(0)}x${h.ih.toFixed(0)}, rutan ${h.w.toFixed(0)}x${h.h.toFixed(0)}.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "bibliotek-karta-helskarm-vantar-1280.png") });
  } catch (e) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

// ══ 53. NY GRUPP MEDAN DEN SKAPAS: SPARA ÄR UPPTAGEN OCH STATUSRADEN SYNS BREDVID KNAPPARNA (0.129.0, cllp/lifehub.app#365) ═══════════
// CP 2026-10-19: "Det tar tid att skapa grupp och ingen progress." Före 0.129.0 låstes fälten och en rad skrevs längst ned i formuläret, men panelens Spara stod orörd. jsdom
// kör ingen CSS, så vad som går att mäta är hur väntan LIGGER: scenen `nygrupp` hålls av `window.__skapaHall` tills mätningen släpper den. Krav, vid 390 och 1280 px, medan anropet
// väntar: (a) Spara har `aria-busy`, är spärrad och bär en snurra, (b) statusraden (`data-skapa-status`) har text, ligger inom knapprad och fönster och är inte klippt, (c) Spara slutar
// fortfarande längst till höger och knappraden vilar längst ned, (d) sidan flödar inte över i sidled, (e) formulärets egen rad är tyst (texten står på ETT ställe), och (f) när anropet
// släpps är Spara ledig igen, raden tom och gruppen skapad. Golv: en Spara och en statusrad med text mättes.
async function gruppVantar() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const namn = `ny grupp, väntan ${vp.width}`;
    const { page, context } = await oppna("nygrupp", vp);
    try {
      await page.evaluate(() => { /** @type {any} */ (window).__skapaHall = true; });
      await page.getByRole("button", { name: "Skapa", exact: true }).last().click();
      await page.getByRole("button", { name: "Ny grupp" }).click({ timeout: 3000 });
      await page.waitForSelector("[data-gruppformular]", { timeout: 3000 });
      await page.getByLabel(/Gruppnamn/).fill("Travel");
      await page.getByRole("button", { name: "Spara", exact: true }).click();
      await page.waitForSelector('[data-skapa-knappar] button[aria-busy="true"]', { timeout: 3000 });
      const m = await page.evaluate(() => {
        const rad = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-knappar]"));
        const radR = rad.getBoundingClientRect();
        const inre = /** @type {HTMLElement} */ (rad.firstElementChild).getBoundingClientRect();
        const spara = /** @type {HTMLButtonElement | undefined} */ ([...rad.querySelectorAll("button")].find((b) => b.getAttribute("type") === "submit"));
        const sr = spara ? spara.getBoundingClientRect() : null;
        const status = /** @type {HTMLElement | null} */ (rad.querySelector("[data-skapa-status]"));
        const st = status ? status.getBoundingClientRect() : null;
        const stSynlig = status ? getComputedStyle(status).visibility !== "hidden" && st !== null && st.width > 0 && st.height > 0 : false;
        const formStatus = [...document.querySelectorAll("[data-gruppformular] [role=status]")].filter((e) => (e.textContent || "").trim() !== "").length;
        return {
          busy: spara?.getAttribute("aria-busy") === "true", spard: !!spara?.disabled, snurra: !!spara?.querySelector("svg"),
          etikett: spara ? (spara.textContent || "").trim() : null,
          text: status ? (status.textContent || "").trim() : null, stSynlig, st: st ? { l: st.left, r: st.right, t: st.top, b: st.bottom, w: st.width } : null,
          klippt: status ? status.scrollWidth > status.clientWidth + 1 : null,
          saraR: sr ? sr.right : null, inreR: inre.right, inreL: inre.left, radT: radR.top, radB: radR.bottom, vh: innerHeight, vb: innerWidth,
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, formStatus,
        };
      });
      matt.push(`${namn}: Spara upptagen ${m.busy}, spärrad ${m.spard}, snurra ${m.snurra}, text ${JSON.stringify(m.text)}, rad ${JSON.stringify(m.st)}, Spara slutar ${m.saraR}, knappradens innerkant ${m.inreR - 16}`);
      krav(m.etikett === "Spara" && m.text !== null && m.text.length > 0, `${namn} (golv): Spara "${m.etikett}" och statusraden ${JSON.stringify(m.text)} mättes, väntat en Spara och en text.`);
      krav(m.busy && m.spard && m.snurra, `${namn} (a): Spara är upptagen ${m.busy}, spärrad ${m.spard}, med snurra ${m.snurra}. Väntat allt tre medan gruppen skapas.`);
      krav(m.text === "Skapar gruppen", `${namn} (b): statusraden säger ${JSON.stringify(m.text)}, väntat "Skapar gruppen".`);
      krav(m.stSynlig && !!m.st && m.st.l >= m.inreL - 0.5 && m.st.r <= m.inreR + 0.5 && m.st.t >= m.radT - 0.5 && m.st.b <= m.radB + 0.5 && m.st.r <= m.vb && m.klippt === false, `${namn} (b): statusraden ligger inte synlig inom knappraden och fönstret (${JSON.stringify(m.st)} mot rad ${m.inreL}-${m.inreR}, ${m.radT.toFixed(0)}-${m.radB.toFixed(0)}, klippt ${m.klippt}).`);
      // ⛔ 0.231.0 (#602): "längst ned" är panelens underkant, ovanför bottenraden på telefonen (`panelUnderkant`), inte fönstrets.
      const nedre = await panelUnderkant(page);
      krav(m.saraR !== null && Math.abs(m.saraR - (m.inreR - 16)) <= 1.5 && m.radB >= nedre - 1 && m.radB <= nedre + 0.5, `${namn} (c): Spara slutar ${m.saraR} mot knappradens innerkant ${m.inreR - 16}, och raden slutar ${m.radB.toFixed(0)}, väntat ${nedre.toFixed(0)} av ${m.vh}. Väntat längst till höger och längst ned.`);
      krav(!m.overflow, `${namn} (d): sidan flödar över i sidled medan gruppen skapas.`);
      krav(m.formStatus === 0, `${namn} (e): formulärets egen statusrad är inte tyst (${m.formStatus} rader med text), väntat 0: texten står på ett ställe, i panelen.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `ny-grupp-vantar-${vp.width}.png`) });
      await page.evaluate(() => /** @type {any} */ (window).__skapaSlapp());
      await page.waitForFunction("(window.__skapad ?? 0) >= 1", null, { timeout: 3000 });
      const efter = await page.evaluate(() => {
        const rad = /** @type {HTMLElement} */ (document.querySelector("[data-skapa-knappar]"));
        const spara = rad ? [...rad.querySelectorAll("button")].find((b) => b.getAttribute("type") === "submit") : null;
        return { busy: spara ? spara.getAttribute("aria-busy") === "true" : false, text: rad ? ((rad.querySelector("[data-skapa-status]") || {}).textContent || "").trim() : null, panel: !!document.querySelector("[data-skapa-panel]"), skapad: /** @type {any} */ (window).__skapad };
      });
      krav(efter.skapad === 1 && !efter.busy && (efter.text === "" || efter.text === null), `${namn} (f): efter släppet är gruppen skapad ${efter.skapad} gånger (väntat 1), Spara upptagen ${efter.busy} och statusraden ${JSON.stringify(efter.text)}.`);
    } catch (e) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}

// ══ 54. LÄGG TILL KATEGORI: ETT NAMN RÄCKER (0.130.0, lifehub.app, CP 2026-10-20) ════════════════════════════════════════════
// CP: "Jag skulle lägga till en ny ärendetyp. Det var det värsta jag gjort på länge och det funkade inte. Ett formulär värre än att
// gå till passpolisen." Före 0.130.0 var nyckeln, svenska namnet och varje deklarerad text obligatoriska (inkorgens åtta texter gav
// tio krav), och formuläret visade alla fält på en gång. Mätt här i en riktig webbläsare, eftersom jsdom inte kör CSS och därför
// inte vet vad som SYNS: en stängd `<details>` är "där" i jsdom och borta i Chromium.
//   (golv) formuläret hade minst 19 fält i DOM:en (namn, engelskt namn, 8 texter på två språk, ikonsökning), annars mättes inget.
//   (a) vid ny kategori syns högst 2 fält (namnet och ikonsökningen) och exakt 1 är obligatoriskt.
//   (b) "Fler texter (valfritt)" är stängd som förval och har ingen siffra, och raden är minst 44 px hög.
//   (c) med bara ett namn sparas kategorin: ett anrop till onSpara, id härlett ur namnet, inga texter, ingen felbanderoll.
//   (d) en befintlig kategori med texter visar antalet på den stängda raden (Ärende: 9, Idé: 2), och dess id ändras inte av ett nytt namn.
//   (e) en text med bara engelska vägras med textens namn, och raden öppnas så att den syns.
//   (f) onSpara som ger ett löfte: Spara är upptagen och spärrad, formuläret står kvar; släpps löftet stängs det; avslås det
//       står skälet i banderollen och formuläret står kvar.
//   (g) en statuskatalog (färg och fas) sparar också med bara ett namn, med färgens och fasens förval.
//   (h) ingen sidled-överflödning med raden öppen, vid 390 och 1280 px.
// En funktion och inte ett block i flödet, så att `--bara-kategori` kan köra den ensam. Hela körningen kör den också.
async function kategoriFormular() {
  /** @param {import("playwright").Page} page */
  const matFormular = (page) =>
    page.evaluate(() => {
      const sv = document.querySelector('input[name="sv"]');
      const sek = sv ? sv.closest("section") : null;
      if (!sek) return null;
      const kontroller = /** @type {(HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)[]} */ ([...sek.querySelectorAll("input, select, textarea")]).filter((e) => e.type !== "hidden");
      const synliga = kontroller.filter((e) => e.checkVisibility());
      const krav_ = kontroller.filter((e) => e.required || e.getAttribute("aria-required") === "true");
      const flerEl = /** @type {HTMLElement | null} */ (sek.querySelector("[data-fler-texter]"));
      const details = flerEl ? /** @type {HTMLDetailsElement | null} */ (flerEl.closest("details")) : null;
      const sammanfattning = details ? details.querySelector("summary") : null;
      const sr = sammanfattning ? sammanfattning.getBoundingClientRect() : null;
      const spara = [...sek.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Spara");
      const spR = spara ? spara.getBoundingClientRect() : null;
      return {
        alla: kontroller.length,
        synliga: synliga.length,
        synligaNamn: synliga.map((e) => e.getAttribute("name") || e.getAttribute("aria-label") || e.type),
        obligatoriska: krav_.length,
        raden: flerEl ? (flerEl.textContent || "").trim() : null,
        oppen: details ? details.open : null,
        radHojd: sr ? sr.height : null,
        sparaSynlig: spara ? spara.checkVisibility() && spR !== null && spR.bottom <= innerHeight + 4000 && spR.right <= innerWidth : false,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
  /** @param {import("playwright").Page} page */
  const banderoll = (page) => page.evaluate(() => [...document.querySelectorAll("[role=alert]")].map((e) => (e.textContent || "").trim()).join(" | "));

  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `lägg till kategori ${vp.width}`;
    const { page, context } = await oppna("kategoriformular", vp);
    try {
      await page.getByRole("button", { name: "Lägg till kategori" }).click();
      await page.waitForSelector('input[name="sv"]');
      const m = await matFormular(page);
      matt.push(`${namn}: ${m ? `${m.alla} fält i DOM:en, ${m.synliga} synliga (${m.synligaNamn.join(", ")}), ${m.obligatoriska} obligatoriska, raden ${JSON.stringify(m.raden)} öppen ${m.oppen}` : "formuläret hittades inte"}`);
      krav(!!m && m.alla >= 19, `${namn} (golv): ${m ? m.alla : 0} fält i formuläret, väntat minst 19 (namn, engelskt namn, åtta texter på två språk, ikonsökning). Då mättes inte inkorgens formulär.`);
      if (m) {
        krav(m.synliga <= 2 && m.obligatoriska === 1, `${namn} (a): ${m.synliga} synliga fält (${m.synligaNamn.join(", ")}) och ${m.obligatoriska} obligatoriska, väntat högst 2 synliga (namnet och ikonsökningen) och exakt 1 obligatoriskt.`);
        krav(m.oppen === false && m.raden === "Fler texter (valfritt)", `${namn} (b): raden ${JSON.stringify(m.raden)} är ${m.oppen === null ? "borta" : m.oppen ? "öppen" : "stängd"}, väntat "Fler texter (valfritt)" stängd och utan siffra.`);
        krav(m.radHojd !== null && m.radHojd >= 44, `${namn} (b): raden är ${m.radHojd === null ? "borta" : m.radHojd.toFixed(0) + " px"} hög, väntat minst 44 px träffyta.`);
        krav(!m.overflow, `${namn} (h): sidan flödar över i sidled med formuläret öppet.`);
      }
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kategori-formular-ny-${vp.width}.png`), fullPage: true });

      // (c) bara ett namn.
      await page.evaluate(() => { /** @type {any} */ (window).__sparat.length = 0; });
      await page.locator('input[name="sv"]').fill("Reklamation");
      await page.getByRole("button", { name: "Spara", exact: true }).click();
      await page.waitForTimeout(150);
      const c = await page.evaluate(() => ({ sparat: /** @type {any} */ (window).__sparat.slice(), kvar: !!document.querySelector('input[name="sv"]') }));
      const ban = await banderoll(page);
      matt.push(`${namn}: sparat ${JSON.stringify(c.sparat.map((k) => ({ id: k.id, namn: k.namn, ikon: k.ikon, texter: k.texter })))}, banderoll ${JSON.stringify(ban)}, formuläret kvar ${c.kvar}`);
      krav(c.sparat.length === 1 && c.sparat[0].id === "reklamation" && Object.keys(c.sparat[0].texter || {}).length === 0 && c.sparat[0].ikon === "inbox" && !ban && !c.kvar,
        `${namn} (c): med bara ett namn sparades ${c.sparat.length} kategorier (id ${JSON.stringify(c.sparat[0] && c.sparat[0].id)}, ikon ${JSON.stringify(c.sparat[0] && c.sparat[0].ikon)}), banderoll ${JSON.stringify(ban)}, formuläret kvar ${c.kvar}. Väntat en kategori med id "reklamation", förvalsikonen "inbox", inga texter, ingen banderoll och formuläret stängt.`);

      // (d) en befintlig kategori: siffran, och id:t ändras inte av ett nytt namn.
      for (const [rubrik, forvantat] of [["Ärende", "9 ifyllda"], ["Idé", "2 ifyllda"]]) {
        await page.evaluate(() => { /** @type {any} */ (window).__sparat.length = 0; });
        await page.locator("li", { hasText: rubrik }).first().getByRole("button", { name: /Ändra/ }).click();
        const d = await matFormular(page);
        krav(!!d && d.oppen === false && !!d.raden && d.raden.includes(forvantat), `${namn} (d): ${rubrik}: raden säger ${JSON.stringify(d && d.raden)} och är ${d && d.oppen === false ? "stängd" : "öppen eller borta"}, väntat "Fler texter (valfritt)" med "${forvantat}", stängd.`);
        if (rubrik === "Ärende") {
          await page.locator('input[name="sv"]').fill("Ett helt annat namn");
          await page.getByRole("button", { name: "Spara", exact: true }).click();
          await page.waitForTimeout(150);
          const sp = await page.evaluate(() => /** @type {any} */ (window).__sparat.slice());
          krav(sp.length === 1 && sp[0].id === "arende" && sp[0].namn.sv === "Ett helt annat namn" && Object.keys(sp[0].texter).length === 8, `${namn} (d): ett nytt namn på Ärende gav id ${JSON.stringify(sp[0] && sp[0].id)} och ${sp[0] ? Object.keys(sp[0].texter).length : 0} texter, väntat id "arende" (oförändrat) och alla åtta texter kvar.`);
        } else {
          await page.getByRole("button", { name: "Avbryt" }).click();
        }
      }

      // (e) en text med bara engelska.
      await page.getByRole("button", { name: "Lägg till kategori" }).click();
      await page.locator('input[name="sv"]').fill("Förfrågan");
      await page.evaluate(() => { /** @type {any} */ (window).__sparat.length = 0; });
      await page.locator("summary", { hasText: "Fler texter" }).click();
      await page.locator('input[name="texter.titleHint.en"]').fill("Only English");
      await page.getByRole("button", { name: "Spara", exact: true }).click();
      await page.waitForTimeout(150);
      const e = await matFormular(page);
      const eBan = await banderoll(page);
      const eSparat = await page.evaluate(() => /** @type {any} */ (window).__sparat.length);
      krav(eSparat === 0 && /Rubrikens hjälp/.test(eBan) && !!e && e.oppen === true, `${namn} (e): en text med bara engelska gav ${eSparat} sparade, banderoll ${JSON.stringify(eBan)}, raden ${e && e.oppen ? "öppen" : "stängd"}. Väntat 0 sparade, banderollen med textens namn "Rubrikens hjälp" och raden öppen.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kategori-formular-fler-oppen-${vp.width}.png`), fullPage: true });
      krav(!!e && !e.overflow, `${namn} (h): sidan flödar över i sidled med raden öppen.`);
      await page.getByRole("button", { name: "Avbryt" }).click();

      // (f) ett löfte som väntar, släpps, och avslås.
      for (const avslag of [false, true]) {
        await page.evaluate((a) => { const w = /** @type {any} */ (window); w.__sparaHall = true; w.__sparaAvslag = a; w.__sparat.length = 0; }, avslag);
        await page.getByRole("button", { name: "Lägg till kategori" }).click();
        await page.locator('input[name="sv"]').fill(avslag ? "Avslaget" : "Väntar");
        await page.getByRole("button", { name: "Spara", exact: true }).click();
        await page.waitForSelector('button[aria-busy="true"]', { timeout: 3000 });
        const v = await page.evaluate(() => {
          const b = [...document.querySelectorAll("button")].find((x) => x.getAttribute("aria-busy") === "true");
          return { busy: !!b, spard: !!(b && /** @type {HTMLButtonElement} */ (b).disabled), snurra: !!(b && b.querySelector("svg")), etikett: b ? (b.textContent || "").trim() : null, kvar: !!document.querySelector('input[name="sv"]') };
        });
        krav(v.busy && v.spard && v.snurra && v.kvar, `${namn} (f): medan löftet väntar: Spara upptagen ${v.busy}, spärrad ${v.spard}, med snurra ${v.snurra}, formuläret kvar ${v.kvar}. Väntat allt fyra.`);
        await page.evaluate(() => /** @type {any} */ (window).__sparaSlapp());
        await page.waitForTimeout(200);
        const efter = await page.evaluate(() => ({ kvar: !!document.querySelector('input[name="sv"]'), busy: !!document.querySelector('button[aria-busy="true"]') }));
        const efterBan = await banderoll(page);
        if (avslag) {
          krav(efter.kvar && !efter.busy && /Databasen svarade inte/.test(efterBan), `${namn} (f): efter ett avslag: formuläret kvar ${efter.kvar}, Spara upptagen ${efter.busy}, banderoll ${JSON.stringify(efterBan)}. Väntat formuläret kvar, Spara ledig och skälet "Databasen svarade inte" i banderollen.`);
          await page.getByRole("button", { name: "Avbryt" }).click();
        } else {
          krav(!efter.kvar && !efter.busy, `${namn} (f): efter att löftet släppts: formuläret kvar ${efter.kvar}, Spara upptagen ${efter.busy}. Väntat formuläret stängt.`);
        }
      }
      await page.evaluate(() => { const w = /** @type {any} */ (window); w.__sparaHall = false; w.__sparaAvslag = false; });
    } catch (err) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
    }
    await context.close();

    // (g) en statuskatalog med färg och fas.
    const statusNamn = `lägg till status ${vp.width}`;
    const sida2 = await oppna("kategoriformular-status", vp);
    try {
      await sida2.page.getByRole("button", { name: "Lägg till kategori" }).click();
      await sida2.page.waitForSelector('input[name="sv"]');
      const g0 = await matFormular(sida2.page);
      matt.push(`${statusNamn}: ${g0 ? `${g0.alla} fält, ${g0.synliga} synliga (${g0.synligaNamn.join(", ")}), ${g0.obligatoriska} obligatoriska, raden ${JSON.stringify(g0.raden)}` : "formuläret hittades inte"}`);
      await sida2.page.evaluate(() => { /** @type {any} */ (window).__sparat.length = 0; });
      await sida2.page.locator('input[name="sv"]').fill("På väg");
      await sida2.page.getByRole("button", { name: "Spara", exact: true }).click();
      await sida2.page.waitForTimeout(150);
      const g = await sida2.page.evaluate(() => /** @type {any} */ (window).__sparat.slice());
      const gBan = await banderoll(sida2.page);
      krav(g.length === 1 && g[0].id === "pa-vag" && g[0].fas === "aktiv" && typeof g[0].farg === "number" && !gBan, `${statusNamn} (g): med bara ett namn sparades ${g.length} (id ${JSON.stringify(g[0] && g[0].id)}, fas ${JSON.stringify(g[0] && g[0].fas)}, färg ${JSON.stringify(g[0] && g[0].farg)}), banderoll ${JSON.stringify(gBan)}. Väntat id "pa-vag", fas "aktiv" och en färgplats.`);
      if (bildmapp) {
        await sida2.page.getByRole("button", { name: "Lägg till kategori" }).click();
        await sida2.page.waitForSelector('input[name="sv"]');
        await sida2.page.screenshot({ path: path.join(bildmapp, `kategori-formular-status-${vp.width}.png`), fullPage: true });
      }
    } catch (err) {
      krav(false, `${statusNamn}: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
    }
    await sida2.context.close();
  }
}

// ══ 55. GÄSTER: LISTAN OCH GÄSTENS EGEN SIDA (0.131.0, lifehub.app#389) ══════════════════════════════════════════════════════════
// Skiva 1 av gäster: en person utan konto bjuds in till en omröstning. Ärendet citerar ingen SessionStudio-skärmbild (regel 12 utlöses inte),
// men jsdom kör ingen CSS och mäter därför aldrig hur det SER UT: att en lång adress bryts, att fältet och knappen syns utan rullning på
// en telefon, att inget flödar över i sidled. Mätt här i en riktig webbläsare, vid 390 och 1280 px.
//   (golv) medlemmens lista har fyra gäster och gästens sida ritas med sin rubrik, annars mättes inget.
//   (a) ingen sidled-överflödning i något av lägena: listan (4 av 5 och 5 av 5), välkomsten, saken efter inloggning, återkallad, ny länk.
//   (b) listan: en lång adress och ett långt namn bryts i sin rad (ingen rad är bredare än sin behållare), varje knapp i en rad är minst 32 px
//       hög (`size="sm"`, som länkraderna) och "Bjud in utan konto" minst 44 px.
//   (c) vid 5 av 5 är formuläret spärrat och texten säger varför; vid 4 av 5 är det öppet.
//   (d) gästens sida: välkomsten (0.200.0, förut adressfrågan) har inget fält, Öppna syns utan rullning vid 390 x 844 och är minst 44 px hög, och sidan har exakt en h1.
//   (e) flödet: Öppna -> anrop med exakt id och nyckel -> sakens kort syns med sina knappar; nyckeln finns inte i sidans text efteråt.
//   (f) en röst går ut genom sakens knapp och sidan hämtar om (`uppdatera`).
//   (g) språkvalet: EN byter rubrik och knapp, SV tillbaka.
//   (h) återkallad: texten står, sakens kort är borta. Ny länk: formuläret frågar efter adressen och svaret blir det vanliga.
async function gastVyer() {
  // Besökarens webbläsare är svensk i proven (sidans förval följer `navigator.language`). Språkvalet (g) mäter bytet till engelska.
  const SV_WEBBLASARE = { kontext: { locale: "sv-SE" } };
  const vyer = [{ width: 390, height: 844 }, { width: 1280, height: 900 }];
  for (const vp of vyer) {
    const w = vp.width;
    const namn = `gäster ${w}`;
    // ── Medlemmens lista ──
    for (const full of [false, true]) {
      const { page, context } = await oppna(full ? "gastlista-full" : "gastlista", vp);
      try {
        await page.waitForSelector("[data-gastlista]");
        const m = await page.evaluate(() => {
          const rot = /** @type {HTMLElement} */ (document.querySelector("[data-gastlista]"));
          const rader = [...rot.querySelectorAll("[data-gast]")].map((r) => {
            const rr = r.getBoundingClientRect();
            // Texten som ligger utanför sin ruta syns inte i rutans mått (`getBoundingClientRect`) men väl i `scrollWidth`: mät den.
            const utanfor = [...r.querySelectorAll("[data-gast-namn],[data-gast-epost]")].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > rr.right + 0.5).length;
            return { id: r.getAttribute("data-gast"), bredd: rr.width, hogerkant: rr.right, utanfor, knappar: [...r.querySelectorAll("button")].map((b) => b.getBoundingClientRect().height) };
          });
          const bjud = [...rot.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Bjud in utan konto");
          const falt = /** @type {HTMLInputElement | null} */ (rot.querySelector('input[type="email"]'));
          return {
            rader,
            platser: (rot.querySelector("[data-gastlista-platser]")?.textContent || "").trim(),
            fulltext: !!rot.querySelector("[data-gastlista-fulla]"),
            bjudHojd: bjud ? bjud.getBoundingClientRect().height : null,
            bjudSparrad: bjud ? /** @type {HTMLButtonElement} */ (bjud).disabled : null,
            faltSparrat: falt ? falt.disabled : null,
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            rotRight: rot.getBoundingClientRect().right,
          };
        });
        const lage = full ? "5 av 5" : "4 av 5";
        matt.push(`${namn} lista ${lage}: ${m.rader.length} gäster, "${m.platser}", knappar ${m.rader.flatMap((r) => r.knappar).map((h) => h.toFixed(0)).join("/")} px, Bjud in ${m.bjudHojd === null ? "saknas" : m.bjudHojd.toFixed(0) + " px"}, spärrat ${m.bjudSparrad}`);
        krav(m.rader.length === 4, `${namn} lista ${lage} (golv): ${m.rader.length} gäster ritades, väntat 4. Då mättes inte listan.`);
        krav(!m.overflow, `${namn} lista ${lage} (a): sidan flödar över i sidled.`);
        krav(m.rader.every((r) => r.utanfor === 0), `${namn} lista ${lage} (b): ett namn eller en adress sticker ut ur sin rad (${m.rader.filter((r) => r.utanfor > 0).map((r) => r.id).join(", ")}). En lång adress ska brytas.`);
        const lagsta = Math.min(...m.rader.flatMap((r) => r.knappar));
        krav(Number.isFinite(lagsta) && lagsta >= 32, `${namn} lista ${lage} (b): lägsta knappen i en rad är ${lagsta.toFixed(0)} px hög, väntat minst 32 px.`);
        krav(m.bjudHojd !== null && m.bjudHojd >= 44, `${namn} lista ${lage} (b): "Bjud in utan konto" är ${m.bjudHojd === null ? "borta" : m.bjudHojd.toFixed(0) + " px"} hög, väntat minst 44 px.`);
        krav(m.platser === `${full ? 5 : 4} av 5 gratis platser`, `${namn} lista ${lage}: platsraden säger ${JSON.stringify(m.platser)}.`);
        krav(m.fulltext === full && m.faltSparrat === full, `${namn} lista ${lage} (c): vid taket ska formuläret vara spärrat med en text som säger varför (text ${m.fulltext}, fält spärrat ${m.faltSparrat}), under taket öppet.`);
        krav(m.bjudSparrad === true, `${namn} lista ${lage} (c): Bjud in utan konto ska vara spärrad medan ingen adress är skriven, och alltid vid taket (${m.bjudSparrad}).`);
        if (!full) {
          // Under taket: en skriven adress öppnar knappen. Vid taket går det inte ens att skriva.
          await page.locator('[data-gastlista] input[type="email"]').fill("ny@foretag.se");
          const oppen = await page.evaluate(() => { const b = [...document.querySelectorAll("[data-gastlista] button")].find((x) => (x.textContent || "").trim() === "Bjud in utan konto"); return b ? !/** @type {HTMLButtonElement} */ (b).disabled : null; });
          krav(oppen === true, `${namn} lista ${lage} (c): med en skriven adress under taket är Bjud in utan konto ${oppen === null ? "borta" : oppen ? "öppen" : "spärrad"}, väntat öppen.`);
        }
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-lista${full ? "-full" : ""}-${w}.png`), fullPage: true });
        if (!full) {
          // Knapparna går till rätt anrop.
          await page.getByRole("button", { name: "Skicka länken igen till anna@foretag.se" }).click();
          await page.getByRole("button", { name: "Dra tillbaka inbjudan till Dan" }).click();
          const anrop = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__gastanrop));
          krav(anrop === JSON.stringify([["skickaOm", { id: "g1" }], ["aterkalla", { id: "g4" }]]), `${namn} lista (b): knapparna gav anropen ${anrop}, väntat skickaOm g1 och aterkalla g4.`);
        }
      } catch (err) {
        krav(false, `${namn} lista: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
      }
      await context.close();
    }

    // ── Gästens egen sida ──
    // Välkomsten (0.200.0, förut adressfrågan): inget fält, Öppna över vecket med stor träffyta, en h1.
    {
      const { page, context } = await oppna("gastsida-adress", vp, standardtema, 1, null, 0, SV_WEBBLASARE);
      try {
        await page.waitForSelector("[data-gast-valkommen]");
        const m = await page.evaluate(() => {
          const knapp = [...document.querySelectorAll("[data-gast-valkommen] button")].find((b) => (b.textContent || "").trim() === "Öppna");
          const kr = knapp ? knapp.getBoundingClientRect() : null;
          return { h1: document.querySelectorAll("h1").length, falt: document.querySelectorAll("main input, main textarea, main select").length, knappBotten: kr ? kr.bottom : null, knappHojd: kr ? kr.height : null, innerH: innerHeight, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, rubrik: (document.querySelector("h1")?.textContent || "").trim(), anrop: JSON.stringify(/** @type {any} */ (window).__gastanrop) };
        });
        matt.push(`${namn} gästsida välkomst: rubrik ${JSON.stringify(m.rubrik)}, ${m.falt} fält, Öppna ${m.knappHojd === null ? "saknas" : m.knappHojd.toFixed(0) + " px"} (botten ${m.knappBotten === null ? "?" : m.knappBotten.toFixed(0)}), fönster ${m.innerH}`);
        krav(m.rubrik === "Välkommen", `${namn} gästsida (golv): rubriken är ${JSON.stringify(m.rubrik)}.`);
        krav(!m.overflow, `${namn} gästsida välkomst (a): sidan flödar över i sidled.`);
        krav(m.h1 === 1, `${namn} gästsida välkomst (d): ${m.h1} h1, väntat exakt 1.`);
        krav(m.falt === 0, `${namn} gästsida välkomst (d): ${m.falt} fält att fylla i, väntat inget. Gästen ska inte skriva något.`);
        krav(m.knappBotten !== null && m.knappBotten <= m.innerH, `${namn} gästsida välkomst (d): Öppna (botten ${m.knappBotten}) ska synas utan rullning i ett fönster ${m.innerH} px högt.`);
        krav(m.knappHojd !== null && m.knappHojd >= 44, `${namn} gästsida välkomst (d): Öppna är ${m.knappHojd} px, väntat minst 44 px.`);
        // ⛔ Sidan löser inte in länken av sig själv: bara hämtningen av en sparad session (ingen här) får ha gått.
        krav(!/"los"/.test(m.anrop), `${namn} gästsida välkomst (d): länken löstes in utan ett tryck på Öppna (${m.anrop}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-sida-valkommen-${w}.png`), fullPage: true });

        // (g) språkvalet.
        await page.getByRole("button", { name: "EN", exact: true }).click();
        const en = await page.evaluate(() => ({ h1: (document.querySelector("h1")?.textContent || "").trim(), knapp: [...document.querySelectorAll("[data-gast-valkommen] button")].map((b) => (b.textContent || "").trim()).join("|") }));
        krav(en.h1 === "Welcome" && en.knapp === "Open", `${namn} gästsida (g): efter EN är rubriken ${JSON.stringify(en.h1)} och knapparna ${JSON.stringify(en.knapp)}, väntat "Welcome" och "Open".`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-sida-valkommen-en-${w}.png`), fullPage: true });
        await page.getByRole("button", { name: "SV", exact: true }).click();

        // (e) flödet.
        await page.getByRole("button", { name: "Öppna" }).click();
        await page.waitForSelector("[data-gast-sak]");
        const e = await page.evaluate(() => ({
          anrop: JSON.stringify(/** @type {any} */ (window).__gastanrop),
          knappar: [...document.querySelectorAll("[data-gast-sak] button")].map((b) => (b.textContent || "").trim()).join("|"),
          harNyckel: document.documentElement.outerHTML.includes("K".repeat(43)),
          formKvar: !!document.querySelector("[data-gast-valkommen]"),
          not: (document.querySelector("[data-gast-not]")?.textContent || "").trim(),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          knappHojder: [...document.querySelectorAll("[data-gast-sak] button")].map((b) => b.getBoundingClientRect().height),
        }));
        const forvantat = JSON.stringify([["los", { id: "a".repeat(64), nyckel: "K".repeat(43) }], ["hamta", { sessionsnyckel: "S".repeat(43) }]]);
        krav(e.anrop === forvantat, `${namn} gästsida (e): anropen blev ${e.anrop}, väntat ${forvantat}.`);
        krav(e.knappar === "Ja|Kanske|Nej|Ja|Kanske|Nej" && !e.formKvar, `${namn} gästsida (e): sakens knappar ${JSON.stringify(e.knappar)}, välkomsten kvar ${e.formKvar}. Väntat sex knappar och välkomsten borta.`);
        krav(!e.harNyckel, `${namn} gästsida (e): nyckeln från länken står kvar i sidans HTML.`);
        krav(e.not.length > 0, `${namn} gästsida (e): noten "Du är gäst" saknas.`);
        krav(!e.overflow && Math.min(...e.knappHojder) >= 44, `${namn} gästsida klar (a): sidled-överflödning ${e.overflow}, lägsta sakknapp ${Math.min(...e.knappHojder).toFixed(0)} px (väntat minst 44).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-sida-klar-${w}.png`), fullPage: true });

        // (f) en röst.
        await page.evaluate(() => { /** @type {any} */ (window).__gastanrop.length = 0; });
        await page.locator("[data-gast-sak] button", { hasText: "Kanske" }).first().click();
        await page.waitForTimeout(100);
        const f = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__gastanrop));
        krav(f === JSON.stringify([["rosta", "f1", "Kanske"], ["hamta", { sessionsnyckel: "S".repeat(43) }]]), `${namn} gästsida (f): en röst gav anropen ${f}, väntat rosta f1 Kanske och därefter en ny hämtning.`);
      } catch (err) {
        krav(false, `${namn} gästsida välkomst och flöde: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
      }
      await context.close();
    }

    // Återkallad: en session som servern säger är återkallad.
    {
      const { page, context } = await oppna("gastsida-aterkallad", vp, standardtema, 1, null, 0, SV_WEBBLASARE);
      try {
        await page.waitForSelector("[data-gast-fel]");
        const m = await page.evaluate(() => ({ text: (document.querySelector("[data-gast-fel]")?.textContent || "").trim(), sak: !!document.querySelector("[data-gast-sak]"), form: !!document.querySelector("[data-gast-form]"), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
        krav(m.text === "Inbjudan är återkallad" && !m.sak && !m.form && !m.overflow, `${namn} gästsida återkallad (h): text ${JSON.stringify(m.text)}, sakens kort ${m.sak}, adressformulär ${m.form}, överflödning ${m.overflow}. Väntat texten "Inbjudan är återkallad" och inget annat.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-sida-aterkallad-${w}.png`), fullPage: true });
      } catch (err) {
        krav(false, `${namn} gästsida återkallad: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
      }
      await context.close();
    }

    // Ny länk: ingen länk och ingen session.
    {
      const { page, context } = await oppna("gastsida-nylank", vp, standardtema, 1, null, 0, SV_WEBBLASARE);
      try {
        await page.waitForSelector("[data-gast-form]");
        const rubrik = await page.evaluate(() => (document.querySelector("h1")?.textContent || "").trim());
        await page.locator("[data-gast-form] input").fill("okand@foretag.se");
        await page.getByRole("button", { name: "Skicka en ny länk" }).click();
        await page.waitForSelector("[data-gast-nylank-skickad]");
        const m = await page.evaluate(() => ({ text: (document.querySelector("[data-gast-nylank-skickad]")?.textContent || "").trim(), anrop: JSON.stringify(/** @type {any} */ (window).__gastanrop), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
        krav(rubrik === "Be om en ny länk" && m.text === "Om adressen har en inbjudan har vi skickat en länk." && m.anrop === JSON.stringify([["nyLank", { epost: "okand@foretag.se" }]]) && !m.overflow, `${namn} gästsida ny länk (h): rubrik ${JSON.stringify(rubrik)}, svar ${JSON.stringify(m.text)}, anrop ${m.anrop}, överflödning ${m.overflow}.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-sida-nylank-${w}.png`), fullPage: true });
      } catch (err) {
        krav(false, `${namn} gästsida ny länk: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}

// ══ Avsnitt 56: hela gruppen, bantat gränssnitt och inbjudningsdialog (0.132.0, cllp/lifehub.app#389, skiva 2) ══
//
// Medlemmens lista över personer (a) ritas utan sidled, tre personer och fyra inbjudningar (golv), varje knapp minst 32 px och "Bjud in gäst till hela gruppen" minst 44 px.
// (b) Bekräftelsen: en skriven adress och ett tryck öppnar en dialog som SÄGER att gästen ser chattens hela historik och allt i kalendern, ärendena och biblioteket, ligger helt inom skärmen,
//     har knappar på minst 44 px, och inget anrop har gått före bekräftelsen. Avbryt anropar inget. Bjud in anropar med adress och namn.
// (c) Raderingen bekräftas på samma sätt, och anropet bär personens gastId.
// Gästens sida: (d) exakt fyra flikar och en h1, ingen sidled, ingen länk ut ur sidan, flikarna minst 44 px; (e) varje flik ritas och hämtas först när den öppnas, utan sidled, och chatten har ingen skrivruta;
// (f) integritetstexten finns, knappen frågar en gång och raderar sedan med sessionsnyckeln.
async function gastGrupp() {
  const SV_WEBBLASARE = { kontext: { locale: "sv-SE" } };
  const vyer = [{ width: 390, height: 844 }, { width: 1280, height: 900 }];
  for (const vp of vyer) {
    const w = vp.width;
    const namn = `gäster hela gruppen ${w}`;
    // ── Medlemmens lista ──
    {
      const { page, context } = await oppna("gastgrupp-lista", vp);
      try {
        await page.waitForSelector("[data-gastlista]");
        // ── (0.204.0, CP 2026-11-08) Hopfällbara gästkort: från början är varje kort sammanfällt. Raden bär namnet, statusmärket och chevronen och inget annat: en knapp, med namnet
        // "Visa detaljer för <namn>", minst 44 px, `aria-expanded="false"`, och en tom panel som `aria-controls` pekar på. Antalet element per sammanfälld rad har ett tak som bara får sjunka.
        // Taket är det mätta antalet 2026-11-08 (9 under kortet: raden, namnet, märket, knappen, dess två spann, ikonens svg och linje, och den tomma panelen). Det får bara sjunka.
        const SAMMANFALLD_TAK = 9;
        const sf = await page.evaluate(() =>
          [...document.querySelectorAll("[data-gastlista] [data-gast-person]")].map((r) => {
            const knappar = [...r.querySelectorAll("button")];
            const k = knappar[0];
            const panel = k ? document.getElementById(k.getAttribute("aria-controls") || "") : null;
            return {
              id: r.getAttribute("data-gast-person"),
              element: r.querySelectorAll("*").length,
              knappar: knappar.length,
              namn: k ? (k.textContent || "").trim() : "",
              utfalld: k ? k.getAttribute("aria-expanded") : null,
              hojd: k ? k.getBoundingClientRect().height : 0,
              panelTom: panel ? panel.childElementCount === 0 && panel.hidden : false,
              adress: !!r.querySelector("[data-gast-epost],[data-gast-telefon],[data-gast-inbjudan]"),
              hojdRad: r.getBoundingClientRect().height,
            };
          }),
        );
        matt.push(`${namn} lista sammanfälld: ${sf.length} kort, element per rad ${sf.map((x) => x.element).join("/")} (tak ${SAMMANFALLD_TAK}), radhöjd ${sf.map((x) => x.hojdRad.toFixed(0)).join("/")} px, chevron ${sf.map((x) => x.hojd.toFixed(0)).join("/")} px`);
        krav(sf.length === 3, `${namn} lista sammanfälld (golv): ${sf.length} kort ritades, väntat 3. Då mättes inte det sammanfällda läget.`);
        for (const x of sf) {
          krav(x.knappar === 1 && /^Visa detaljer för .+/.test(x.namn) && x.utfalld === "false", `${namn} lista sammanfälld: kortet ${x.id} har ${x.knappar} knappar (väntat 1), namnet ${JSON.stringify(x.namn)} och aria-expanded ${x.utfalld}.`);
          krav(x.hojd >= 44, `${namn} lista sammanfälld: chevronen i ${x.id} är ${x.hojd.toFixed(0)} px hög, väntat minst 44 px.`);
          krav(x.panelTom && !x.adress, `${namn} lista sammanfälld: kortet ${x.id} visar adress eller inbjudningar, eller panelen som aria-controls pekar på saknas eller har innehåll.`);
          krav(x.element <= SAMMANFALLD_TAK, `${namn} lista sammanfälld: kortet ${x.id} har ${x.element} element, taket är ${SAMMANFALLD_TAK}.`);
        }
        // Fäll ut alla, så att resten av avsnittet mäter det utfällda kortet som förut.
        // ⛔ Utan filter på aria-expanded: `.all()` ger lokaliserare per index, och ett filter som ändras av klicket gör att index 2 inte längre finns (mätt: tidsgränsen slog i).
        for (const knapp of await page.locator("[data-gastlista] [data-gast-vaxla]").all()) await knapp.click();
        krav((await page.locator('[data-gastlista] [data-gast-vaxla][aria-expanded="true"]').count()) === 3, `${namn} lista: alla tre kort fälldes inte ut, och flera ska få vara utfällda samtidigt.`);
        const m = await page.evaluate(() => {
          const rot = /** @type {HTMLElement} */ (document.querySelector("[data-gastlista]"));
          const personer = [...rot.querySelectorAll("[data-gast-person]")].map((r) => {
            const rr = r.getBoundingClientRect();
            const utanfor = [...r.querySelectorAll("[data-gast-namn],[data-gast-epost],[data-gast-omfangstext]")].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > rr.right + 0.5).length;
            return { id: r.getAttribute("data-gast-person"), utanfor, knappar: [...r.querySelectorAll("button")].map((b) => b.getBoundingClientRect().height) };
          });
          const bjud = [...rot.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Bjud in gäst till hela gruppen");
          return {
            personer,
            inbjudningar: rot.querySelectorAll("[data-gast-inbjudan]").length,
            omfang: [...rot.querySelectorAll("[data-gast-omfangstext]")].map((e) => (e.textContent || "").trim()),
            bjudHojd: bjud ? bjud.getBoundingClientRect().height : null,
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          };
        });
        matt.push(`${namn} lista: ${m.personer.length} personer, ${m.inbjudningar} inbjudningar, knappar ${m.personer.flatMap((p) => p.knappar).map((h) => h.toFixed(0)).join("/")} px, Bjud in ${m.bjudHojd === null ? "saknas" : m.bjudHojd.toFixed(0) + " px"}`);
        krav(m.personer.length === 3 && m.inbjudningar === 4, `${namn} lista (golv): ${m.personer.length} personer och ${m.inbjudningar} inbjudningar ritades, väntat 3 och 4. Då mättes inte listan.`);
        krav(!m.overflow, `${namn} lista (a): sidan flödar över i sidled.`);
        krav(m.personer.every((p) => p.utanfor === 0), `${namn} lista (a): ett namn, en adress eller en omfångstext sticker ut ur sin ruta (${m.personer.filter((p) => p.utanfor > 0).map((p) => p.id).join(", ")}).`);
        krav(m.omfang.filter((o) => o === "Hela gruppen").length === 3 && m.omfang.some((o) => o.startsWith("Omröstning: Repetition")), `${namn} lista (a): omfångstexterna är ${JSON.stringify(m.omfang)}, väntat tre "Hela gruppen" och en "Omröstning: ...".`);
        const lagsta = Math.min(...m.personer.flatMap((p) => p.knappar));
        krav(Number.isFinite(lagsta) && lagsta >= 32, `${namn} lista (a): lägsta knappen i en rad är ${lagsta.toFixed(0)} px hög, väntat minst 32 px.`);
        krav(m.bjudHojd !== null && m.bjudHojd >= 44, `${namn} lista (a): "Bjud in gäst till hela gruppen" är ${m.bjudHojd === null ? "borta" : m.bjudHojd.toFixed(0) + " px"} hög, väntat minst 44 px.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-lista-${w}.png`), fullPage: true });

        // (b) bekräftelsen
        await page.locator('[data-gastlista] input[type="email"]').fill("ny@foretag.se");
        await page.getByRole("button", { name: "Bjud in gäst till hela gruppen" }).click();
        await page.waitForSelector('[role="dialog"]');
        const d = await page.evaluate(() => {
          const dia = /** @type {HTMLElement} */ (document.querySelector('[role="dialog"]'));
          const r = dia.getBoundingClientRect();
          return {
            titel: (dia.querySelector("h2")?.textContent || "").trim(),
            text: (dia.textContent || "").replace(/\s+/g, " "),
            inom: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5,
            knappar: [...dia.querySelectorAll("button")].filter((b) => /^(Bjud in|Avbryt)$/.test((b.textContent || "").trim())).map((b) => ({ text: (b.textContent || "").trim(), h: b.getBoundingClientRect().height })),
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop),
          };
        });
        krav(d.titel === "Bjud in ny@foretag.se till hela gruppen?", `${namn} bekräftelse (b): rubriken är ${JSON.stringify(d.titel)}.`);
        krav(/hela historiken från början, och kan skriva i den/.test(d.text) && /kalendern och händelserna och kan svara och rösta/.test(d.text) && /läsa och spela i biblioteket/.test(d.text) && /Gästen får inte ladda ned filer\./.test(d.text) && /inte gruppens ärenden/.test(d.text) && /inte medlemmarnas e-postadresser/.test(d.text) && /går inte att ta tillbaka/.test(d.text) && /högst 15 minuter/.test(d.text), `${namn} bekräftelse (b): dialogen säger inte allt den ska (chattens hela historik, kalender/ärenden/bibliotek, inga medlemsadresser, inte att ta tillbaka, 15 minuter): ${JSON.stringify(d.text)}.`);
        krav(d.inom && !d.overflow, `${namn} bekräftelse (b): dialogen ligger inte helt inom skärmen (inom ${d.inom}, sidled ${d.overflow}).`);
        krav(d.knappar.length === 2 && d.knappar.every((k) => k.h >= 44), `${namn} bekräftelse (b): knapparna ${JSON.stringify(d.knappar)}, väntat Avbryt och Bjud in på minst 44 px.`);
        krav(d.anrop === "[]", `${namn} bekräftelse (b): ett anrop gick före bekräftelsen (${d.anrop}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-bekrafta-${w}.png`), fullPage: false });
        await page.getByRole("button", { name: "Avbryt" }).click();
        const efterAvbryt = await page.evaluate(() => ({ dialog: !!document.querySelector('[role="dialog"]'), anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop) }));
        krav(!efterAvbryt.dialog && efterAvbryt.anrop === "[]", `${namn} bekräftelse (b): efter Avbryt står dialogen kvar (${efterAvbryt.dialog}) eller ett anrop gick (${efterAvbryt.anrop}).`);
        await page.getByRole("button", { name: "Bjud in gäst till hela gruppen" }).click();
        await page.waitForSelector('[role="dialog"]');
        await page.locator('[role="dialog"]').getByRole("button", { name: "Bjud in", exact: true }).click();
        await page.waitForTimeout(100);
        const efterBjud = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__gastgruppanrop));
        // (0.203.0, lifehub.app#691) Formuläret skickar också kryssrutan Får ladda ned filer, av som förval, och dialogen säger vad den betyder (raden ovan).
        krav(efterBjud === JSON.stringify([["bjudGrupp", { epost: "ny@foretag.se", namn: "", laddaNed: false }]]), `${namn} bekräftelse (b): efter Bjud in blev anropen ${efterBjud}, väntat bjudGrupp med adressen.`);

        // (c) raderingen
        await page.evaluate(() => { /** @type {any} */ (window).__gastgruppanrop.length = 0; });
        await page.getByRole("button", { name: "Radera uppgifterna om anna@foretag.se" }).click();
        await page.waitForSelector('[role="dialog"]');
        const r = await page.evaluate(() => {
          const dia = /** @type {HTMLElement} */ (document.querySelector('[role="dialog"]'));
          const rr = dia.getBoundingClientRect();
          return { text: (dia.textContent || "").replace(/\s+/g, " "), inom: rr.left >= -0.5 && rr.right <= innerWidth + 0.5 && rr.bottom <= innerHeight + 0.5, anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop) };
        });
        krav(/Det går inte att ångra/.test(r.text) && r.inom && r.anrop === "[]", `${namn} radering (c): dialogens text ${JSON.stringify(r.text)}, inom skärmen ${r.inom}, anrop före bekräftelsen ${r.anrop}.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-radera-${w}.png`), fullPage: false });
        await page.locator('[role="dialog"]').getByRole("button", { name: "Radera", exact: true }).click();
        await page.waitForTimeout(100);
        const efterRadera = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__gastgruppanrop));
        krav(efterRadera === JSON.stringify([["radera", { gastId: "g_" + "1".repeat(40), epost: "anna@foretag.se" }]]), `${namn} radering (c): efter Radera blev anropen ${efterRadera}, väntat radera med personens gastId.`);
      } catch (err) {
        krav(false, `${namn} lista: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
      }
      await context.close();
    }

    // ── Gruppens medlemsvy: Gäst (utan konto) är ett val i Roll under Bjud in ──
    {
      const { page, context } = await oppna("gastgrupp-medlemmar", vp);
      try {
        await page.getByRole("combobox").waitFor();
        const fore = await page.evaluate(() => ({ gastfalt: !!document.querySelector("[data-medlemmar-gast]"), vantande: (document.body.innerText.match(/vantande@foretag\.se/g) || []).length, gaster: document.querySelectorAll("[data-gast-person]").length, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
        krav(!fore.gastfalt && fore.vantande === 1 && fore.gaster === 3 && !fore.overflow, `${namn} medlemmar (g): före valet står gästrutan ${fore.gastfalt}, väntande medlemmar ${fore.vantande} (väntat 1), väntande gäster ${fore.gaster} (väntat 3), sidled ${fore.overflow}.`);
        await page.getByRole("combobox").click();
        const val = await page.getByRole("option").allTextContents();
        krav(JSON.stringify(val) === JSON.stringify(["Ägare", "Admin", "Medlem", "Gäst (utan konto)"]), `${namn} medlemmar (g): valen i Roll är ${JSON.stringify(val)}, väntat Ägare, Admin, Medlem, Gäst (utan konto).`);
        await page.getByRole("option", { name: "Gäst (utan konto)" }).click();
        await page.locator('input[type="email"]').fill("ny@foretag.se");
        const efter = await page.evaluate(() => {
          const gast = /** @type {HTMLElement | null} */ (document.querySelector("[data-medlemmar-gast]"));
          const knapp = [...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Bjud in utan konto");
          const rot = document.querySelector("[data-ops-medlemmar], body");
          return {
            text: gast ? (gast.textContent || "").replace(/\s+/g, " ") : "",
            knapp: knapp ? knapp.getBoundingClientRect().height : null,
            knappOppen: knapp ? !/** @type {HTMLButtonElement} */ (knapp).disabled : null,
            not: document.body.innerText.includes("En adress utan Google-konto kan bjudas in som gäst"),
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            gastKnappFinnsEj: !![...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Bjud in"),
          };
        });
        krav(/3 av 5 gratis platser/.test(efter.text) && /läsa och skriva i chatten/.test(efter.text) && /Gästen ser inte gruppens ärenden/.test(efter.text), `${namn} medlemmar (g): med Gäst valt säger rutan ${JSON.stringify(efter.text)}, väntat räknaren och ingressen.`);
        krav(efter.knapp !== null && efter.knapp >= 44 && efter.knappOppen === true && !efter.gastKnappFinnsEj, `${namn} medlemmar (g): knappen Bjud in utan konto är ${efter.knapp} px hög och ${efter.knappOppen ? "öppen" : "spärrad"}, och knappen Bjud in ${efter.gastKnappFinnsEj ? "finns kvar" : "är borta"}.`);
        krav(efter.not && !efter.overflow, `${namn} medlemmar (g): raden om Google-konto och gäst ${efter.not ? "står" : "saknas"}, sidled ${efter.overflow}.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-medlemmar-${w}.png`), fullPage: true });
        await page.getByRole("button", { name: "Bjud in utan konto" }).click();
        await page.waitForSelector('[role="dialog"]');
        const d = await page.evaluate(() => ({ text: (document.querySelector('[role="dialog"]')?.textContent || "").replace(/\s+/g, " "), anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop) }));
        krav(/hela historiken från början, och kan skriva i den/.test(d.text) && /inte gruppens ärenden/.test(d.text) && d.anrop === "[]", `${namn} medlemmar (g): bekräftelsen säger ${JSON.stringify(d.text.slice(0, 200))} och anrop före bekräftelsen ${d.anrop}.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-medlemmar-bekrafta-${w}.png`), fullPage: false });
        await page.locator('[role="dialog"]').getByRole("button", { name: "Bjud in", exact: true }).click();
        await page.waitForTimeout(100);
        const klar = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__gastgruppanrop));
        krav(klar === JSON.stringify([["bjudGrupp", { epost: "ny@foretag.se", namn: "" }]]), `${namn} medlemmar (g): efter bekräftelsen blev anropen ${klar}, väntat bjudGrupp med adressen.`);
      } catch (err) {
        krav(false, `${namn} medlemmar: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
      }
      await context.close();
    }

    // ── Gästens bantade gränssnitt ──
    {
      const { page, context } = await oppna("gastgrupp-sida", vp, standardtema, 1, null, 0, SV_WEBBLASARE);
      try {
        await page.waitForSelector("[data-gast-grupp]");
        await page.waitForSelector("[data-gast-oversikt]");
        // ⛔ 0.192.0: översikt är landningen. Under 768 px är flikarna bottenraden (Översikt, Chatt, Kalender, Bibliotek, inget plus, ingen Meny).
        const telefon = w < 768;
        // Radix byter flik på mousedown. En vanlig click väntar på att träffytan ska ligga still, och den väntan har sett ut som ett fel när sidan just ritat om.
        const byt = async (/** @type {string} */ flik) => {
          const el = telefon ? page.locator("nav[data-ops-bottenrad] a", { hasText: flik }) : page.getByRole("tab", { name: flik });
          if (telefon) await el.click();
          else await el.dispatchEvent("mousedown");
        };
        const m = await page.evaluate((tel) => ({
          flikar: tel
            // (0.198.0) Platsens namn, inte siffran: bottenraden bär siffror på Chatt, Kalender och Bibliotek.
            ? [...document.querySelectorAll("nav[data-ops-bottenrad] a")].map((f) => ({ text: (f.querySelector(".truncate")?.textContent || f.textContent || "").trim(), h: f.getBoundingClientRect().height, b: f.getBoundingClientRect().width }))
            : [...document.querySelectorAll('[role="tab"]')].map((f) => ({ text: (f.textContent || "").trim(), h: f.getBoundingClientRect().height, b: f.getBoundingClientRect().width })),
          tablist: document.querySelectorAll('[role="tablist"]').length,
          bottenrad: document.querySelectorAll("nav[data-ops-bottenrad]").length,
          radknappar: document.querySelectorAll("nav[data-ops-bottenrad] button").length,
          h1: document.querySelectorAll("h1").length,
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          lankar: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => h && !/^(https?:|#|blob:|data:)/.test(h)),
          sidtext: document.body.innerText || "",
          skrivfalt: document.querySelectorAll("[data-gast-grupp] textarea, [data-gast-grupp] [contenteditable]").length,
          bubblor: document.querySelectorAll("[data-bubbla]").length,
          chattOverflow: (() => { const l = document.querySelector("[data-gast-chatt-logg]"); return l ? l.scrollWidth > l.clientWidth + 1 : null; })(),
        }), telefon);
        matt.push(`${namn} sida: ${telefon ? "bottenrad" : "flikar"} ${m.flikar.map((f) => `${f.text} ${f.b.toFixed(0)}x${f.h.toFixed(0)}`).join(", ")} px, ${m.bubblor} bubblor`);
        krav(JSON.stringify(m.flikar.map((f) => f.text)) === JSON.stringify(["Översikt", "Chatt", "Kalender", "Bibliotek"]), `${namn} sida (d, golv): ${telefon ? "bottenradens platser" : "flikarna"} är ${JSON.stringify(m.flikar.map((f) => f.text))}, väntat Översikt, Chatt, Kalender, Bibliotek (ärenden finns inte för en gäst).`);
        krav(m.flikar.every((f) => f.h >= 44 && f.b >= 44), `${namn} sida (d): en ${telefon ? "plats i bottenraden" : "flik"} är under 44 x 44 px (${m.flikar.map((f) => `${f.b.toFixed(0)}x${f.h.toFixed(0)}`).join("/")}).`);
        krav(telefon ? m.tablist === 0 && m.bottenrad === 1 && m.radknappar === 0 : m.tablist === 1 && m.bottenrad === 0, `${namn} sida (d): ${m.tablist} flikrader och ${m.bottenrad} bottenrader med ${m.radknappar} knappar, väntat ${telefon ? "ingen flikrad och en bottenrad utan plus och utan Meny" : "en flikrad och ingen bottenrad"}.`);
        krav(m.h1 === 1 && !m.overflow, `${namn} sida (d): ${m.h1} h1 (väntat 1), sidled ${m.overflow}.`);
        krav(m.lankar.length === 0 && !/Inställningar|Ekonomi|Appar|Verktyg|Hubb|Agent/.test(m.sidtext), `${namn} sida (d): sidan har en väg ut eller ett ord ur appens skal (${JSON.stringify(m.lankar)}).`);
        // (d) ORDMÄRKET. 0.190.0 krävde minst 120 x 28 för att märket inte skulle bli obefintligt. 0.192.0 gör huvudet kompakt (CP: chatten ska bara vara chatt): märket är 24 px högt (0.215.1 gör det 32 px högt, CP 2026-11-11: "Logotypen är liten..."), hela märket syns, och det är mindre än det förra 40 px-huvudet. Golv: en synlig, laddad bild.
        const mk = await page.evaluate(() => {
          const ruta = document.querySelector("[data-gast-marke]");
          const bilder = ruta ? [...ruta.querySelectorAll("img")].filter((b) => getComputedStyle(b).display !== "none") : [];
          if (!ruta || bilder.length !== 1 || !bilder[0].complete || !bilder[0].naturalWidth) return { golv: false, antal: bilder.length };
          const b = bilder[0];
          const r = b.getBoundingClientRect();
          const cs = getComputedStyle(b);
          const skala = cs.objectFit === "contain" ? Math.min(r.width / b.naturalWidth, r.height / b.naturalHeight) : null;
          const w = skala === null ? r.width : b.naturalWidth * skala;
          const h = skala === null ? r.height : b.naturalHeight * skala;
          const [px, py] = cs.objectPosition.split(" ").map((v) => parseFloat(v) / 100);
          const x0 = r.left + (r.width - w) * (Number.isFinite(px) ? px : 0.5);
          const y0 = r.top + (r.height - h) * (Number.isFinite(py) ? py : 0.5);
          const rr = ruta.getBoundingClientRect();
          const klipper = getComputedStyle(ruta).overflow !== "visible";
          const vx0 = klipper ? Math.max(x0, rr.left) : x0, vx1 = klipper ? Math.min(x0 + w, rr.right) : x0 + w;
          const vy0 = klipper ? Math.max(y0, rr.top) : y0, vy1 = klipper ? Math.min(y0 + h, rr.bottom) : y0 + h;
          return { golv: true, malad: { w, h }, synlig: { w: Math.max(0, vx1 - vx0), h: Math.max(0, vy1 - vy0) }, ruta: { w: rr.width, h: rr.height } };
        });
        matt.push(`${namn} sida: ordmärket ${mk.golv ? `målat ${mk.malad.w.toFixed(0)}x${mk.malad.h.toFixed(0)}, synligt ${mk.synlig.w.toFixed(0)}x${mk.synlig.h.toFixed(0)} i rutan ${mk.ruta.w.toFixed(0)}x${mk.ruta.h.toFixed(0)} px` : `hittades inte (${mk.antal} synliga bilder)`}`);
        krav(mk.golv, `${namn} sida (d, golv): märket har ${mk.antal} synliga, laddade bilder, väntat 1.`);
        if (mk.golv) {
          // ⛔ (0.215.1, CP 2026-11-11: "Logotypen är liten...") Exakt 32 px högt. Förut 20-32, ett spann som 24 px-märket klarade och som därför inte hade fångat att märket var för litet.
          krav(Math.abs(mk.synlig.h - 32) <= 0.5 && mk.synlig.w >= 120 && mk.synlig.w <= 140, `${namn} sida (d): ordmärket syns som ${mk.synlig.w.toFixed(0)}x${mk.synlig.h.toFixed(0)} px, väntat ett märke i 4:1, 32 px högt (cirka 128 x 32).`);
          krav(Math.abs(mk.synlig.w - mk.malad.w) <= 0.5 && Math.abs(mk.synlig.h - mk.malad.h) <= 0.5, `${namn} sida (d): ordmärket är beskuret: ${mk.malad.w.toFixed(0)}x${mk.malad.h.toFixed(0)} px målat, ${mk.synlig.w.toFixed(0)}x${mk.synlig.h.toFixed(0)} syns. Ett tätt beskuret märke ska synas helt.`);
        }
        const over = await page.evaluate(() => ({
          namn: document.querySelector("[data-gast-grupp-namn]")?.textContent || "",
          huvud: document.querySelector("[data-gast-huvud-grupp]")?.textContent || "",
          roll: !!document.querySelector("[data-gast-oversikt] [data-gast-roll]"),
          namnform: !!document.querySelector("[data-gast-oversikt] [data-gast-namn]"),
          chatt: !!document.querySelector("[data-gast-chatt]"),
        }));
        // ⛔ 0.195.0: gruppens namn står inte i huvudet (CP 2026-11-06: "Ta bort den bredvid loggan"). Kravet sade förut att huvudet bar namnet, och blev rött med 0.195.0.
        krav(over.namn === "Källan" && over.huvud === "" && over.roll && over.namnform && !over.chatt, `${namn} sida (d): översikten är ${JSON.stringify(over)}, väntat gruppnamn, inget namn i huvudet, roll, namnformulär och ingen chatt.`);
        // (d) 0.195.0: temaknappen i huvudet (CP: "kan vi ha ljust/mörkt läge switch där också?"), märket som länk till appens sida, och raden om appen sist i översikten.
        const app = await page.evaluate(() => {
          const knapp = document.querySelector("header [data-gast-huvud-val] button[aria-label^='Utseende']");
          const kr = knapp ? knapp.getBoundingClientRect() : null;
          const marke = document.querySelector("header a[data-gast-marke]");
          const over = document.querySelector("[data-gast-oversikt]");
          const rad = over ? over.lastElementChild : null;
          const rr = rad ? rad.getBoundingClientRect() : null;
          return {
            knapp: kr ? { b: kr.width, h: kr.height, inom: kr.right <= innerWidth + 0.5 } : null,
            marke: marke ? { href: marke.getAttribute("href"), target: marke.getAttribute("target"), rel: marke.getAttribute("rel"), etikett: marke.getAttribute("aria-label") } : null,
            rad: rad && rad.hasAttribute("data-gast-om-appen") ? { text: (rad.textContent || "").trim(), inom: rr ? rr.left >= -0.5 && rr.right <= innerWidth + 0.5 : false } : null,
          };
        });
        krav(app.knapp !== null && app.knapp.b >= 44 && app.knapp.h >= 44 && app.knapp.inom, `${namn} sida (d): temaknappen i huvudet är ${JSON.stringify(app.knapp)}, väntat minst 44 x 44 inom skärmen.`);
        krav(app.marke !== null && app.marke.href === "https://life-hub.app" && app.marke.target === "_blank" && app.marke.rel === "noopener noreferrer" && app.marke.etikett === "Om LifeHub, öppnas i en ny flik", `${namn} sida (d): märket som länk är ${JSON.stringify(app.marke)}.`);
        krav(app.rad !== null && app.rad.text === "Källan samlar chatt, kalender och filer i LifeHub. Läs mer" && app.rad.inom, `${namn} sida (d): raden om appen sist i översikten är ${JSON.stringify(app.rad)}.`);
        // (d) 0.198.0 (cllp/ops-framework#536, förslag B, CP 2026-11-07): en ruta per område i två kolumner, med det som hänt sedan gästens senaste besök (scenen: chatten i går,
        // biblioteket för tio dagar sedan), siffrorna i bottenraden, rubriken Du, tre stängda rader utan ram, och inget som rullar i sidled.
        await page.waitForFunction(() => /nya sedan/.test(document.querySelector('[data-gast-ruta="chatt"]')?.textContent || ""), null, { timeout: 5000 }).catch(() => {});
        const rutor = await page.evaluate(() => {
          const r = [...document.querySelectorAll("[data-gast-ruta]")].map((e) => {
            const b = e.getBoundingClientRect();
            return { id: e.getAttribute("data-gast-ruta"), text: (e.textContent || "").replace(/\s+/g, " ").trim(), x: Math.round(b.left), y: Math.round(b.top), b: b.width, h: b.height, inom: b.left >= -0.5 && b.right <= innerWidth + 0.5, knapp: e.tagName === "BUTTON", ram: getComputedStyle(e).borderTopWidth };
          });
          const hj = document.querySelector("[data-gast-hjalp]");
          const nav = document.querySelector("nav[data-ops-bottenrad]");
          const siffror = nav ? Object.fromEntries([...nav.querySelectorAll("a")].map((a) => [(a.querySelector(".truncate")?.textContent || "").trim(), (a.querySelector("[data-ops-count-badge] [aria-hidden]")?.textContent || "").trim()])) : null;
          const rollrad = (document.querySelector("[data-gast-roll-rad]")?.textContent || "").trim();
          return {
            rutor: r,
            rollrad,
            du: (document.querySelector("[data-gast-du] h2")?.textContent || "").trim(),
            hjalp: hj ? { rader: [...hj.querySelectorAll("details")].map((d) => ({ text: (d.querySelector("summary")?.textContent || "").trim(), oppen: d.open, ikon: !!d.querySelector("summary svg:not([class*='rotate']) , summary span svg") })), ram: getComputedStyle(hj).borderTopWidth } : null,
            siffror,
            sidled: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          };
        });
        matt.push(`${namn} sida: rutorna ${JSON.stringify(rutor.rutor.map((x) => `${x.id} ${x.b.toFixed(0)}x${x.h.toFixed(0)} @${x.x},${x.y}: ${x.text}`))}, siffror ${JSON.stringify(rutor.siffror)}`);
        krav(JSON.stringify(rutor.rutor.map((x) => x.id)) === JSON.stringify(["chatt", "kalender", "bibliotek", "arenden"]), `${namn} sida (d, golv): rutorna är ${JSON.stringify(rutor.rutor.map((x) => x.id))}, väntat chatt, kalender, bibliotek, arenden.`);
        if (rutor.rutor.length === 4) {
          const [c, k, bi, ar] = rutor.rutor;
          krav(c.y === k.y && bi.y === ar.y && c.x === bi.x && k.x === ar.x && k.x > c.x && bi.y > c.y, `${namn} sida (d): rutorna står inte i två kolumner: ${JSON.stringify(rutor.rutor.map((x) => [x.x, x.y]))}.`);
          krav(rutor.rutor.every((x) => x.inom && x.h >= 44 && x.ram === "0px"), `${namn} sida (d): en ruta ligger utanför skärmen, är under 44 px eller har en kantlinje: ${JSON.stringify(rutor.rutor.map((x) => ({ id: x.id, inom: x.inom, h: x.h, ram: x.ram })))}.`);
          krav(c.text.includes("Chatt") && c.text.includes("3 nya sedan i går") && c.knapp, `${namn} sida (d): chattens ruta är ${JSON.stringify(c.text)}, väntat "3 nya sedan i går" och en knapp.`);
          krav(k.text.includes("Möte, 27 okt 18:00") && k.text.includes("Svara") && k.knapp, `${namn} sida (d): kalenderns ruta är ${JSON.stringify(k.text)}, väntat nästa händelse och Svara.`);
          krav(bi.text.includes("2 nya filer") && bi.knapp, `${namn} sida (d): bibliotekets ruta är ${JSON.stringify(bi.text)}, väntat "2 nya filer".`);
          krav(ar.text.includes("Inget till dig") && !ar.knapp, `${namn} sida (d): ärendenas ruta är ${JSON.stringify(ar.text)}, väntat "Inget till dig" och ingen knapp (gästen har ingen ärendeflik).`);
        }
        krav(rutor.rollrad === "Vi övar på tisdagar. Du är gäst.", `${namn} sida (d): raden under namnet är ${JSON.stringify(rutor.rollrad)}, väntat gruppens beskrivning och "Du är gäst." på samma rad.`);
        krav(rutor.du === "Du", `${namn} sida (d): rubriken Du saknas (${JSON.stringify(rutor.du)}).`);
        krav(rutor.hjalp !== null && rutor.hjalp.ram === "0px" && rutor.hjalp.rader.length >= 2 && rutor.hjalp.rader.every((r) => !r.oppen) && rutor.hjalp.rader[0].text === "Vad kan jag göra här?" && rutor.hjalp.rader[rutor.hjalp.rader.length - 1].text === "Integritet och dina uppgifter", `${namn} sida (d): hjälpgruppen är ${JSON.stringify(rutor.hjalp)}, väntat Vad kan jag göra här? först och Integritet sist, alla stängda och utan ram.`);
        krav(!rutor.sidled, `${namn} sida (d): översikten rullar i sidled.`);
        if (telefon) krav(rutor.siffror !== null && rutor.siffror["Chatt"] === "3" && rutor.siffror["Kalender"] === "1" && rutor.siffror["Bibliotek"] === "2" && rutor.siffror["Översikt"] === "", `${namn} sida (d): siffrorna i bottenraden är ${JSON.stringify(rutor.siffror)}, väntat Chatt 3, Kalender 1 och Bibliotek 2.`);
        if (telefon) {
          // Spara på samma rad som fältet (CP 2026-11-06 07:35), minst 44 px, också när fönstret är 320 px brett.
          const matNamnrad = () => page.evaluate(() => {
            const rad = document.querySelector("[data-gast-namn-rad]");
            const falt = rad?.querySelector("input")?.getBoundingClientRect();
            const knapp = [...(rad?.querySelectorAll("button") ?? [])].find((b) => (b.textContent || "").includes("Spara"))?.getBoundingClientRect();
            if (!falt || !knapp) return null;
            return { faltHoger: falt.right, knappVanster: knapp.left, faltTopp: falt.top, knappTopp: knapp.top, knappH: knapp.height, knappB: knapp.width, bredd: window.innerWidth };
          });
          const rad390 = await matNamnrad();
          krav(rad390 !== null && rad390.knappVanster >= rad390.faltHoger - 1 && Math.abs(rad390.knappTopp - rad390.faltTopp) <= 8 && rad390.knappH >= 44 && rad390.knappB >= 44, `${namn} namnrad 390: ${JSON.stringify(rad390)}, väntat Spara till höger om fältet, minst 44 px.`);
          await page.setViewportSize({ width: 320, height: 700 });
          const rad320 = await matNamnrad();
          krav(rad320 !== null && rad320.knappVanster >= rad320.faltHoger - 1 && Math.abs(rad320.knappTopp - rad320.faltTopp) <= 8 && rad320.knappH >= 44 && rad320.knappB >= 44, `${namn} namnrad 320: ${JSON.stringify(rad320)}, väntat Spara till höger om fältet, minst 44 px.`);
          await page.setViewportSize({ width: vp.width, height: vp.height });
        }
        if (bildmapp) {
          await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-oversikt-${w}.png`), fullPage: true });
          // (0.198.0) Förslag B i båda teman, för jämförelsen med skisserna.
          const andraTema = standardtema === "dark" ? "light" : "dark";
          await page.emulateMedia({ colorScheme: andraTema });
          await page.waitForTimeout(100);
          await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-oversikt-${w}-${andraTema}.png`), fullPage: true });
          await page.emulateMedia({ colorScheme: standardtema === "dark" ? "dark" : "light" });
        }
        await byt("Chatt");
        await page.waitForSelector("[data-gast-chatt-logg]");
        const ch = await page.evaluate(() => ({
          bubblor: document.querySelectorAll("[data-bubbla]").length,
          skrivfalt: document.querySelectorAll("[data-gast-grupp] textarea, [data-gast-grupp] [contenteditable]").length,
          chattOverflow: (() => { const l = document.querySelector("[data-gast-chatt-logg]"); return l ? l.scrollWidth > l.clientWidth + 1 : null; })(),
          roll: !!document.querySelector("[data-gast-roll]"),
          namnform: !!document.querySelector("[data-gast-namn]"),
          beskrivning: !!document.querySelector("[data-gast-grupp-beskrivning]"),
          hemskarm: !!document.querySelector("[data-gast-hemskarm]"),
        }));
        krav(ch.bubblor >= 4 && ch.skrivfalt === 1 && ch.chattOverflow === false && !ch.roll && !ch.namnform && !ch.beskrivning && !ch.hemskarm, `${namn} sida (e): chatten har ${ch.bubblor} bubblor, ${ch.skrivfalt} skrivfält, sidled ${ch.chattOverflow}, och översiktens innehåll ${JSON.stringify({ roll: ch.roll, namnform: ch.namnform, beskrivning: ch.beskrivning, hemskarm: ch.hemskarm })} (väntat borta).`);
        // Skrivfältet är chattens, utan bilagor och agent. ⛔ 0.190.0 (del D, CP 2026-11-05: gästen får mikrofon): där webbläsaren har taligenkänning står ljudvågen i Skickas
        // plats när fältet är tomt, som för en medlem, och Skicka kommer när något skrivits. Ingen mening under fältet (QA fynd 8); en annan gästs meddelande bär märket Gäst.
        // ⛔ (0.232.0) Mikrofonen i ett fält står bara medan fältet har fokus, så gästens fält får fokus innan det räknas: utan det hade
        // provet varit grönt också om gästen fått en mikrofon.
        const gastFalt = page.locator("[data-gast-chatt-skriv] textarea");
        if ((await gastFalt.count()) > 0) await gastFalt.first().focus();
        const sk = await page.evaluate(() => {
          const rot = /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-skriv]"));
          const mik = rot ? /** @type {HTMLElement | null} */ (rot.querySelector("[data-mikrofon]")) : null;
          const fr = rot ? rot.getBoundingClientRect() : null;
          const w = /** @type {any} */ (window);
          const ua = navigator.userAgent;
          return {
            finns: !!rot,
            filer: rot ? rot.querySelectorAll("input[type=file]").length : -1,
            plus: rot ? rot.querySelectorAll("[data-plus]").length : -1,
            mik: rot ? rot.querySelectorAll("[data-mikrofon], [data-falt-talk]").length : -1,
            mikStorlek: mik ? Math.min(mik.getBoundingClientRect().width, mik.getBoundingClientRect().height) : null,
            igenkanning: (typeof w.SpeechRecognition === "function" || typeof w.webkitSpeechRecognition === "function") && !(/AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg|HeadlessChrome/.test(ua)),
            inom: fr ? fr.left >= -0.5 && fr.right <= innerWidth + 0.5 : false,
            markningar: [...document.querySelectorAll("[data-gast-markning]")].map((e) => (e.textContent || "").trim()),
            not: !!document.querySelector("[data-gast-chatt-skrivskyddad]") || /Du skriver som gäst|Svar i trådar visas inte/.test(document.body.innerText || ""),
          };
        });
        matt.push(`${namn} sida: igenkänning ${sk.igenkanning}, ${sk.mik} mikrofoner (${sk.mikStorlek === null ? "ingen" : sk.mikStorlek.toFixed(0) + " px"})`);
        // ⛔ 0.230.0 (#602, CP 2026-11-15): TALK är den enda röstknappen, och gästens sida har ingen TALK. Gästen har alltså ingen mikrofon,
        // oavsett webbläsare. Fram till 0.229.4 krävdes en mikrofon där webbläsaren hade igenkänning (CP 2026-11-05).
        krav(sk.finns && sk.filer === 0 && sk.plus === 0 && sk.mik === 0, `${namn} sida (e): skrivfältet ${sk.finns ? "finns" : "saknas"} med ${sk.filer} filfält, ${sk.plus} plusknappar och ${sk.mik} mikrofoner, väntat inga filfält, plus eller mikrofoner (TALK är den enda röstknappen).`);
        krav(sk.mik === 0 || (sk.mikStorlek !== null && sk.mikStorlek >= 44), `${namn} sida (e): mikrofonen är ${sk.mikStorlek} px, väntat minst 44 x 44.`);
        krav(sk.inom, `${namn} sida (e): skrivfältet ligger utanför skärmen.`);
        krav(JSON.stringify(sk.markningar) === JSON.stringify(["Gäst"]) && !sk.not, `${namn} sida (e): märkena är ${JSON.stringify(sk.markningar)} (väntat ["Gäst"]), och en mening under skrivfältet ${sk.not ? "står kvar" : "saknas"} (väntat ingen).`);
        if (telefon) {
          // (e) Chatten fyller höjden: skrivfältet står närmast bottenraden, och sidan rullar inte ovanpå chattens egen rullning.
          const hojd = await page.evaluate(() => {
            const skriv = /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-skriv]")).getBoundingClientRect();
            const rad = /** @type {HTMLElement} */ (document.querySelector("nav[data-ops-bottenrad]")).getBoundingClientRect();
            return { glapp: rad.top - skriv.bottom, rullar: document.documentElement.scrollHeight > innerHeight + 1, logg: /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-logg]")).getBoundingClientRect().height };
          });
          matt.push(`${namn} sida: skrivfältet ${hojd.glapp.toFixed(0)} px över bottenraden, loggen ${hojd.logg.toFixed(0)} px, sidan rullar ${hojd.rullar}`);
          // ⛔ -1 (0.195.0): ytan räknas nu som appens chatt, ur `--bottom-nav-h` (68 px), och raden är 69 px med sin kantlinje. Kantlinjen ligger över skrivfältets egen
          // utfyllnad (`py-2`), som i appens chatt med samma uttryck. Mätt: -1 px, dokumentet 844 i 844.
          krav(hojd.glapp >= -1.5 && hojd.glapp <= 40 && !hojd.rullar && hojd.logg >= 200, `${namn} sida (e): chatten fyller inte höjden: skrivfältet ${hojd.glapp.toFixed(0)} px över bottenraden (väntat -1 till 40), sidan rullar ${hojd.rullar}, loggen ${hojd.logg.toFixed(0)} px (väntat minst 200).`);
        } else {
          // (e) 0.195.0, CP 2026-11-06 på datorn: "Kan sidan gå ända ner eller hur blir det i chatten i Web?" Chatten fyller höjden också på datorn: skrivfältet står närmast
          // fönstrets underkant, och sidan rullar inte ovanpå loggens egen rullning.
          const hojd = await page.evaluate(() => {
            const skriv = /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-skriv]")).getBoundingClientRect();
            return { glapp: innerHeight - skriv.bottom, rullar: document.documentElement.scrollHeight > innerHeight + 1, logg: /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-logg]")).getBoundingClientRect().height };
          });
          matt.push(`${namn} sida: skrivfältet ${hojd.glapp.toFixed(0)} px över fönstrets underkant, loggen ${hojd.logg.toFixed(0)} px, sidan rullar ${hojd.rullar}`);
          krav(hojd.glapp >= -0.5 && hojd.glapp <= 40 && !hojd.rullar && hojd.logg >= 400, `${namn} sida (e): chatten fyller inte höjden på datorn: skrivfältet ${hojd.glapp.toFixed(0)} px över fönstrets underkant (väntat 0 till 40), sidan rullar ${hojd.rullar}, loggen ${hojd.logg.toFixed(0)} px (väntat minst 400).`);
        }
        // (e) KANTERNA (0.196.0). CP 2026-11-06 i telefonen på 1.0.1128, mörkt läge: "glapp under sidhuvudet och den översta chattbubblan klipps", och fel i nederkanten.
        // Mätt före rättelsen i 390 x 664: loggens rullkant 24 px under sidhuvudet och 12 px över skrivfältet, och loggen stod på scrollTop 39 av 104, så sista meddelandet klipptes.
        // Nu: loggen står nederst (sista meddelandet syns helt), rullkanten möter skrivfältet, och på telefonen möter den sidhuvudet. Golv: loggen, skrivfältet och ett meddelande hittades.
        await page.waitForTimeout(300);
        const kanter = await page.evaluate(() => {
          const logg = /** @type {HTMLElement | null} */ (document.querySelector("[data-gast-chatt-logg]"));
          const skriv = document.querySelector("[data-gast-chatt-skriv]");
          const rader = [...document.querySelectorAll("[data-gast-chatt-logg] [data-meddelande]")];
          const huvud = document.querySelector("header");
          if (!logg || !skriv || rader.length === 0 || !huvud) return null;
          const l = logg.getBoundingClientRect();
          const sista = rader[rader.length - 1].getBoundingClientRect();
          return { kvarNed: logg.scrollHeight - logg.scrollTop - logg.clientHeight, sistaNed: sista.bottom, loggTopp: l.top, loggNed: l.bottom, skrivTopp: skriv.getBoundingClientRect().top, huvudNed: huvud.getBoundingClientRect().bottom, rader: rader.length };
        });
        krav(kanter !== null, `${namn} sida (e, golv): loggen, skrivfältet, sidhuvudet eller ett meddelande hittades inte.`);
        if (kanter) {
          matt.push(`${namn} sida, kanterna: ${kanter.rader} meddelanden, ${kanter.kvarNed.toFixed(0)} px kvar att rulla ned, rullkanten ${(kanter.loggTopp - kanter.huvudNed).toFixed(0)} px under sidhuvudet och ${(kanter.skrivTopp - kanter.loggNed).toFixed(0)} px över skrivfältet`);
          krav(kanter.kvarNed <= 1 && kanter.sistaNed <= kanter.loggNed + 0.5, `${namn} sida (e): chatten står inte nederst: ${kanter.kvarNed.toFixed(0)} px kvar att rulla, och sista meddelandet slutar på ${kanter.sistaNed.toFixed(0)} med loggens kant på ${kanter.loggNed.toFixed(0)} (väntat 0 kvar och inget klippt).`);
          krav(Math.abs(kanter.skrivTopp - kanter.loggNed) <= 1, `${namn} sida (e): ${(kanter.skrivTopp - kanter.loggNed).toFixed(0)} px mellan loggens rullkant och skrivfältet (väntat 0): ett meddelande klipps då mitt i ett tomrum.`);
          if (telefon) krav(Math.abs(kanter.loggTopp - kanter.huvudNed) <= 1, `${namn} sida (e): loggens rullkant står ${(kanter.loggTopp - kanter.huvudNed).toFixed(0)} px under sidhuvudet (väntat 0): ett meddelande som rullar upp klipps då mitt i ett tomrum.`);
        }
        // (e) 0.195.0: inget streck mellan loggen och skrivfältet, ingen ram runt loggen, och skrivfältets ruta har samma vänster- och högerkant som meddelandenas yta
        // (CP från telefonen: "Sedan kanske skrivfältet kan vara lika brett som chattramen?"). Loggens ruta och dess innerbredd (utan en rullningslist) mäts båda och skrivs ut.
        const kant = await page.evaluate(() => {
          const logg = /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-logg]"));
          const ruta = /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-skriv] [data-skrivruta]"));
          const form = /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-skriv] [data-skrivfalt]"));
          const l = logg.getBoundingClientRect();
          const r = ruta.getBoundingClientRect();
          const cs = getComputedStyle(logg);
          return { loggX: l.left, loggB: l.width, loggInre: logg.clientWidth, rutaX: r.left, rutaB: r.width, streck: parseFloat(getComputedStyle(form).borderTopWidth) || 0, loggram: parseFloat(cs.borderTopWidth) || 0 };
        });
        matt.push(`${namn} sida: loggen x ${kant.loggX.toFixed(0)} bredd ${kant.loggB.toFixed(0)} (inre ${kant.loggInre}), skrivfältet x ${kant.rutaX.toFixed(0)} bredd ${kant.rutaB.toFixed(0)} px`);
        krav(Math.abs(kant.loggX - kant.rutaX) <= 0.5 && Math.abs(kant.loggB - kant.rutaB) <= 0.5 && kant.streck === 0 && kant.loggram === 0, `${namn} sida (e): loggen x ${kant.loggX.toFixed(1)} bredd ${kant.loggB.toFixed(1)}, skrivfältet x ${kant.rutaX.toFixed(1)} bredd ${kant.rutaB.toFixed(1)} (väntat lika), streck över fältet ${kant.streck} px och ram runt loggen ${kant.loggram} px (väntat 0).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-chatt-${w}.png`), fullPage: true });
        // Gästen skriver: texten går till skrivChatt, bubblan står som gästens eget och fältet töms.
        await page.evaluate(() => { /** @type {any} */ (window).__gastgruppanrop.length = 0; });
        await page.locator("[data-gast-chatt-skriv] textarea").fill("Hej, här skriver gästen");
        // Med text står Skicka där ljudvågen stod, och den går att träffa.
        const skicka = await page.evaluate(() => {
          const rot = /** @type {HTMLElement} */ (document.querySelector("[data-gast-chatt-skriv]"));
          const b = [...rot.querySelectorAll("button")].find((x) => x.getAttribute("aria-label") === "Skicka");
          return { h: b ? b.getBoundingClientRect().height : null, mik: rot.querySelectorAll("[data-mikrofon]").length };
        });
        krav(skicka.h !== null && skicka.h >= 44 && skicka.mik === 0, `${namn} sida (e): med text är Skicka ${skicka.h} px hög (väntat minst 44) och ${skicka.mik} mikrofoner står kvar (väntat 0).`);
        await page.locator("[data-gast-chatt-skriv]").getByRole("button", { name: "Skicka" }).click();
        await page.waitForSelector('[data-meddelande="eget"]');
        const skrev = await page.evaluate(() => ({
          anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop),
          eget: (document.querySelector('[data-meddelande="eget"]')?.textContent || "").includes("Hej, här skriver gästen"),
          tomt: /** @type {HTMLTextAreaElement} */ (document.querySelector("[data-gast-chatt-skriv] textarea")).value === "",
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        }));
        krav(skrev.anrop === JSON.stringify([["skrivChatt", { text: "Hej, här skriver gästen" }]]) && skrev.eget && skrev.tomt && !skrev.overflow, `${namn} sida (e): efter Skicka blev anropen ${skrev.anrop}, bubblan som eget ${skrev.eget}, fältet tomt ${skrev.tomt}, sidled ${skrev.overflow}.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-chatt-skrev-${w}.png`), fullPage: true });

        for (const [flik, vantat, bildnamn] of /** @type {const} */ ([["Kalender", "[data-gast-kalender]", "kalender"], ["Bibliotek", "[data-gast-bibliotek]", "bibliotek"]])) {
          await byt(flik);
          await page.waitForSelector(vantat);
          await page.waitForTimeout(150);
          const f = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop.map((a) => a[0])) }));
          krav(!f.overflow, `${namn} sida (e): fliken ${flik} flödar över i sidled.`);
          if (flik === "Kalender") {
            // ⛔ 0.257.0 (cllp/lifehub.app#890, CP:s beslut 18 nov): gästens kalender har Lista, Månad och Vecka. Före 0.257.0 stod här beslutet ur 0.190.0
            // (del C, "bara en kalendervy som är lista"), och kravet var att ingen månad ritades. Beslutet är ändrat, så provet följer det nya och prövar alla tre lägena.
            // Listan väljs först (Månad är förvald från 48rem): händelsen utan datum (omröstningen) först, sedan Möte den 27 oktober (scenens idag är 20 oktober).
            // Datumraden läses ur sin egen rad (`data-gast-nar`), inte ur radens sista element, som sedan 0.257.0 bär både titeln och datumet.
            await page.locator("[data-gast-kalender]").getByRole("tab", { name: "Lista" }).click();
            await page.waitForSelector('[data-gast-kalender-lage="lista"]');
            const k = await page.evaluate(() => ({
              rader: [...document.querySelectorAll("[data-gast-pagang]")].map((r) => {
                const knapp = /** @type {HTMLElement} */ (r.closest("button, a, [role=button]") ?? r);
                return { id: r.getAttribute("data-gast-pagang"), ejsatt: r.hasAttribute("data-ejsatt"), h: knapp.getBoundingClientRect().height, nar: (r.querySelector("[data-gast-nar]")?.textContent || "").trim() };
              }),
              manad: document.querySelectorAll("[data-kalender-rulle], [role=grid]").length,
            }));
            matt.push(`${namn} sida: kalenderlistan ${JSON.stringify(k.rader)}`);
            krav(JSON.stringify(k.rader.map((r) => r.id)) === JSON.stringify(["h-ejsatt", "h-mote"]) && k.rader[0].ejsatt && k.rader[0].nar === "Datum ej satt", `${namn} sida (e, golv): kalenderlistan är ${JSON.stringify(k.rader)}, väntat Fika (Datum ej satt) först och sedan Möte.`);
            krav(k.manad === 0, `${namn} sida (e): ${k.manad} månadsvyer ritades i läget Lista, väntat ingen.`);
            krav(k.rader.every((r) => r.h >= 44), `${namn} sida (e): en rad i kalenderlistan är under 44 px (${k.rader.map((r) => r.h.toFixed(0)).join("/")}).`);
            // Månad och Vecka ritar rutnätet (laddas lat), och ingen av dem flödar över i sidled, varken på 390 eller 1280.
            for (const [lage, etikett] of /** @type {const} */ ([["manad", "Månad"], ["vecka", "Vecka"]])) {
              await page.locator("[data-gast-kalender]").getByRole("tab", { name: etikett }).click();
              await page.waitForSelector(`[data-gast-kalender-lage="${lage}"] [data-cal-day]`);
              const v = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
              matt.push(`${namn} sida: kalendern i läget ${etikett}, sidled ${v.overflow}`);
              krav(!v.overflow, `${namn} sida (e): kalendern i läget ${etikett} flödar över i sidled.`);
              if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-kalender-${lage}-${w}.png`), fullPage: true });
            }
            await page.locator("[data-gast-kalender]").getByRole("tab", { name: "Lista" }).click();
          }
          if (flik === "Bibliotek") krav(await page.getByText("Låtlista").count() >= 1, `${namn} sida (e): biblioteksfliken ritade inte posten "Låtlista".`);
          if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-${bildnamn}-${w}.png`), fullPage: true });
        }
        const hamtat = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__gastgruppanrop.map((a) => a[0])));
        krav(hamtat.startsWith('["skrivChatt"') && ["kalender", "bibliotek"].every((a) => hamtat.includes(`"${a}"`)) && !hamtat.includes("arenden"), `${namn} sida (e): anropen blev ${hamtat}, väntat skrivChatt först i det som räknades efter tömningen, sedan kalender och bibliotek, och aldrig arenden.`);
        if (telefon) {
          // (e) MED SPELRADEN (PR 524, appens montage mot en byggd app: dokumentet 965 px högt i 844 när ljud spelade i biblioteket). Ytan slutar vid spelradens överkant och
          // sidan rullar inte. Golv: spelraden och ytan hittades.
          await page.getByRole("button", { name: "Spela Demo" }).first().click();
          await page.waitForSelector("[data-ops-spelrad]");
          await page.waitForTimeout(300);
          const sp = await page.evaluate(() => {
            const yta = document.querySelector("[data-gast-telefonyta]")?.getBoundingClientRect() ?? null;
            const rad = document.querySelector("[data-ops-spelrad]")?.getBoundingClientRect() ?? null;
            return { ytaTop: yta?.top ?? null, ytaBottom: yta?.bottom ?? null, radTop: rad?.top ?? null, dok: document.documentElement.scrollHeight, fonster: innerHeight };
          });
          matt.push(`${namn} sida med spelrad: ytan ${sp.ytaTop?.toFixed(0)} till ${sp.ytaBottom?.toFixed(0)}, spelradens överkant ${sp.radTop?.toFixed(0)}, dokument ${sp.dok} i ${sp.fonster}`);
          krav(sp.ytaBottom !== null && sp.radTop !== null, `${namn} sida (e, golv): ${sp.radTop === null ? "spelraden" : "ytan"} hittades inte med ljud som spelar.`);
          if (sp.ytaBottom !== null && sp.radTop !== null) {
            krav(Math.abs(sp.ytaBottom - sp.radTop) <= 2 && sp.dok <= sp.fonster + 1, `${namn} sida (e): med spelraden slutar ytan på ${sp.ytaBottom.toFixed(0)}, spelradens överkant är ${sp.radTop.toFixed(0)} (väntat samma, +-2), och dokumentet är ${sp.dok} px i ett fönster på ${sp.fonster} (väntat att sidan inte rullar).`);
          }
          if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-spelrad-${w}.png`), fullPage: true });
        }

        // (f) integriteten står på översikten, stängd, inte i chatten.
        await byt("Översikt");
        await page.waitForSelector("[data-gast-oversikt]");
        await page.evaluate(() => window.scrollTo(0, 0));
        krav(await page.getByText("Integritet och dina uppgifter").count() === 1, `${namn} sida (f): integriteten saknas på översikten.`);
        // (0.198.0) Översikten hämtas om när man kommer tillbaka; vänta tills rutorna ritats klart innan raden öppnas.
        await page.waitForFunction(() => !/Hämtar/.test(document.querySelector("[data-gast-rutor]")?.textContent || "Hämtar"));
        await page.locator("[data-gast-oversikt] [data-gast-integritet] summary").click();
        await page.waitForFunction(() => document.querySelector("[data-gast-oversikt] [data-gast-integritet] details")?.hasAttribute("open"));
        const i = await page.evaluate(() => ({ lagrat: !!document.querySelector("[data-gast-integritet-lagrat]"), radera: (document.querySelector("[data-gast-integritet-radera]")?.textContent || "").trim().slice(0, 40) }));
        krav(i.lagrat && /Så raderas det: tryck på knappen/.test(i.radera), `${namn} sida (f): integritetstexten saknas eller hänvisar inte till knappen (${JSON.stringify(i)}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-integritet-${w}.png`), fullPage: true });
        await page.evaluate(() => { /** @type {any} */ (window).__gastgruppanrop.length = 0; });
        await page.getByRole("button", { name: "Radera mina uppgifter" }).click();
        const fraga = await page.evaluate(() => ({ fraga: !!document.querySelector("[data-gast-radera-fraga]"), anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop) }));
        krav(fraga.fraga && fraga.anrop === "[]", `${namn} sida (f): knappen ska fråga en gång innan något raderas (frågan ${fraga.fraga}, anrop ${fraga.anrop}).`);
        await page.getByRole("button", { name: "Ja, radera allt" }).click();
        await page.waitForSelector("[data-gast-raderad]");
        const efter = await page.evaluate(() => ({ anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop), flikar: document.querySelectorAll('[role="tab"], nav[data-ops-bottenrad]').length, text: (document.querySelector("[data-gast-raderad]")?.textContent || "").trim() }));
        krav(efter.anrop === JSON.stringify([["raderaMig", { sessionsnyckel: "S".repeat(43) }]]) && efter.flikar === 0 && /raderade/.test(efter.text), `${namn} sida (f): efter bekräftelsen blev anropen ${efter.anrop}, flikar kvar ${efter.flikar}, text ${JSON.stringify(efter.text)}. Väntat raderaMig med sessionsnyckeln, inga flikar och texten att uppgifterna är raderade.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-raderad-${w}.png`), fullPage: true });
        if (telefon) {
          const tang = await oppna("gastgrupp-sida", vp, standardtema, 1, null, 0, { kontext: { locale: "sv-SE", isMobile: true, hasTouch: true }, init: FALSKT_VV });
          try {
            await tang.page.waitForSelector("[data-gast-oversikt]");
            await tang.page.locator("[data-gast-namn] input").click();
            await tang.page.evaluate(() => /** @type {any} */ (window).__tangentbord(300, false, 0));
            await tang.page.waitForTimeout(300);
            const namnTang = await tang.page.evaluate(() => {
              const knapp = document.querySelector("[data-gast-namn-rad] button")?.getBoundingClientRect() ?? null;
              const vv = /** @type {VisualViewport} */ (window.visualViewport);
              return { botten: knapp ? knapp.bottom - (vv.offsetTop || 0) : null, synligt: vv.height, hojd: knapp?.height ?? null };
            });
            matt.push(`${namn} namn med tangentbord 300: Spara underkant ${namnTang.botten?.toFixed(0)}, synligt ${namnTang.synligt}, höjd ${namnTang.hojd?.toFixed(0)}`);
            krav(namnTang.botten !== null && namnTang.hojd !== null && namnTang.hojd >= 44 && namnTang.botten <= namnTang.synligt + 1, `${namn} namn med tangentbord: Spara slutar vid ${namnTang.botten} (höjd ${namnTang.hojd}), synligt till ${namnTang.synligt}. En riktig iPhone är inte mätt.`);
            if (bildmapp) await tang.page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-namn-tangentbord-${w}.png`), fullPage: false });
            await tang.page.evaluate(() => /** @type {any} */ (window).__tangentbord(0, false, 0));
            await tang.page.locator("[data-gast-namn] input").evaluate((el) => /** @type {HTMLElement} */ (el).blur());
            await tang.page.waitForTimeout(100);
            await tang.page.locator("nav[data-ops-bottenrad] a", { hasText: "Chatt" }).click();
            await tang.page.waitForSelector("[data-gast-chatt-skriv] textarea");
            await tang.page.locator("[data-gast-chatt-skriv] textarea").click();
            await tang.page.evaluate(() => /** @type {any} */ (window).__tangentbord(300, false, 0));
            await tang.page.waitForTimeout(300);
            const matTang = () => tang.page.evaluate(() => {
              const skriv = document.querySelector("[data-gast-chatt-skriv]")?.getBoundingClientRect() ?? null;
              const vv = /** @type {VisualViewport} */ (window.visualViewport);
              return { botten: skriv ? skriv.bottom - (vv.offsetTop || 0) : null, synligt: vv.height, extra: document.querySelector("[data-gast-telefonyta]")?.getAttribute("data-tangentbord") ?? "", logg: document.querySelector("[data-gast-chatt-logg]")?.getBoundingClientRect().height ?? 0 };
            });
            // ⛔ 0.195.0 (CP från iPhone: "När man börjar skriva hoppar den upp så här."): fältet står DIREKT ovanför tangentbordet, inte bara någonstans ovanför det (högst 40 px glapp),
            // och loggen syns. Tre lägen: iOS utan förskjutning, iOS där Safari flyttat den synliga ytan ned lika mycket som tangentbordet, och Android där innerHeight krymper.
            for (const [lage, android, forskjutning] of /** @type {const} */ ([["ios", false, 0], ["ios förskjuten", false, 300], ["android", true, 0]])) {
              await tang.page.evaluate(([a, f]) => /** @type {any} */ (window).__tangentbord(300, a, f), [android, forskjutning]);
              await tang.page.waitForTimeout(300);
              const k = await matTang();
              matt.push(`${namn} tangentbord 300 (${lage}): fältets underkant ${k.botten?.toFixed(0)}, synligt ${k.synligt}, indrag ${k.extra}, loggen ${k.logg.toFixed(0)} px`);
              krav(k.botten !== null && k.botten <= k.synligt + 1 && k.botten >= k.synligt - 40 && k.logg >= 100, `${namn} tangentbord (${lage}): skrivfältet slutar vid ${k.botten}, den synliga ytan slutar vid ${k.synligt} (väntat högst 40 px ovanför), loggen ${k.logg.toFixed(0)} px (väntat minst 100). En riktig iPhone är inte mätt: viewporten är låtsad.`);
            }
            if (bildmapp) await tang.page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-tangentbord-${w}.png`), fullPage: false });
          } catch (err) {
            krav(false, `${namn} tangentbord: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
          }
          await tang.context.close();
          const ios = await oppna("gastgrupp-sida", vp, standardtema, 1, null, 0, { kontext: { locale: "sv-SE", isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" } });
          try {
            await ios.page.waitForSelector("[data-gast-hemskarm='ios-safari']");
            const tips = await ios.page.locator("[data-gast-hemskarm]").evaluate((el) => el.textContent || "");
            const lovar = await ios.page.locator("[data-gast-hemskarm]").getAttribute("data-lovar-applage");
            krav(/Dela/.test(tips) && /inte till automatiskt/.test(tips) && lovar === "nej", `${namn} hemskärm: ${JSON.stringify(tips)} lovar ${lovar}.`);
            if (bildmapp) {
              await ios.page.locator("[data-gast-hemskarm] summary").click();
              await ios.page.screenshot({ path: path.join(bildmapp, `gaster-grupp-sida-hemskarm-${w}.png`), fullPage: true });
            }
            await ios.page.locator("nav[data-ops-bottenrad] a", { hasText: "Chatt" }).click();
            await ios.page.waitForSelector("[data-gast-chatt]");
            krav(await ios.page.locator("[data-gast-hemskarm]").count() === 0, `${namn} hemskärm: tipset står kvar i chatten.`);
          } catch (err) {
            krav(false, `${namn} hemskärm: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
          }
          await ios.context.close();
        }
      } catch (err) {
        krav(false, `${namn} sida: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n").slice(0, 4).join(" | ")}).`);
      }
      await context.close();
    }
  }
}

/**
 * Avsnitt 57 (0.132.0, lifehub.app#389, skiva 3): ärenden till en gäst. Gästens flik Ärenden (fyra flikar, tre kort, kommentar, Markera klar som frågar först) och medlemmens sida (väljaren för ansvarig med gäster
 * och märket Gäst / Gäst (inbjudan återkallad)), 390 och 1280 px, i riktig CSS.
 */
// ═══ 56b. Gäst med telefonnummer (0.197.0, cllp/lifehub.app#661) ═══
//
// CP 2026-11-05: "Alltså bjud in via telefon eller e-post. Då kan man ange mottagarens telefonnummer och sedan får man trycka dela via SMS från sin egen telefon." Ärendet bad om skärmbilder av Bjud in med Telefon och av
// gästens telefonsteg, i 390 och 1280.
// (a) Medlemmens lista: valet E-post eller Telefon finns, med Telefon ett fält av typen tel. Ett nummer och Bjud in öppnar bekräftelsen med numret i normaliserad form, och inget anrop går före den. Bjud in anropar med numret,
//     hämtar länken (`onKopieraLank`) och visar den under formuläret med Kopiera och Dela (minst 32 px), helt inom skärmen och utan sidled. Dela ger telefonens delningsmeny sms-texten och länken.
// (b) Telefongästens rad visar numret och har Ny länk, inte Skicka igen.
// (c) Gästens sida med en telefonlänk (`&s=tel`): en h1 och inget fält alls (0.200.0: förut fältet Ditt telefonnummer), utan sidled, och Öppna postar exakt { id, nyckel }.
// ── Märket och huvudet är lika på gästens sida och de två delade sidorna (0.204.0, CP 2026-11-08: "Alla delningar. Kolla loggans storlek och kolla så att det ser samma ut med alla
// delningar och gästvy. VI måste ha enhetlighet.") ──
// Före 0.204.0 ritade bara gästens sida märket; delningarna tog appens `huvud`, och appens fyrkantiga loggor med luft i en ruta på 32 px blev ett pyttelitet märke. Mätt per sida, i 390 och 1280 px:
// märkets ruta och den målade, synliga bilden (samma mätning som gästens märke i `gastGrupp`), att märket är en länk i ny flik med samma namn, huvudets höjd och spaltens bredd, och språkväljarens
// och temaknappens storlek. Kravet är att alla tre är lika (inom en halv pixel) och att märket är 32 px högt (0.215.1, CP 2026-11-11: "Logotypen är liten...", förut 24). Golv: tre sidor med en laddad bild var.
async function publikMarken() {
  const SIDOR = ["gast", "delad", "dh"];
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `publika märket ${vp.width}`;
    /** @type {Record<string, any>} */
    const per = {};
    for (const sida of SIDOR) {
      const { page, context } = await oppna(`publikmarke-${sida}`, vp);
      try {
        await page.waitForSelector(`header [data-${sida}-marke] img`, { timeout: 4000 }).catch(() => {});
        await page.waitForFunction(() => [...document.querySelectorAll("header [data-publik-marke] img")].some((b) => /** @type {HTMLImageElement} */ (b).complete && /** @type {HTMLImageElement} */ (b).naturalWidth > 0), null, { timeout: 4000 }).catch(() => {});
        per[sida] = await page.evaluate((s) => {
          const ruta = document.querySelector(`header [data-${s}-huvud] [data-${s}-marke]`);
          const huvud = document.querySelector("header");
          const inre = huvud ? huvud.firstElementChild : null;
          const val = document.querySelector(`header [data-${s}-huvud-val]`);
          const bilder = ruta ? [...ruta.querySelectorAll("img")].filter((b) => getComputedStyle(b).display !== "none") : [];
          const knappar = val ? [...val.querySelectorAll("button")].map((k) => { const r = k.getBoundingClientRect(); return `${r.width.toFixed(1)}x${r.height.toFixed(1)}`; }) : [];
          const bas = { huvudH: huvud ? huvud.getBoundingClientRect().height : 0, spalt: inre ? inre.getBoundingClientRect().width : 0, knappar, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
          if (!ruta || bilder.length !== 1 || !/** @type {HTMLImageElement} */ (bilder[0]).complete || !/** @type {HTMLImageElement} */ (bilder[0]).naturalWidth) return { golv: false, antal: bilder.length, ...bas };
          const b = /** @type {HTMLImageElement} */ (bilder[0]);
          const r = b.getBoundingClientRect();
          const cs = getComputedStyle(b);
          const skala = cs.objectFit === "contain" ? Math.min(r.width / b.naturalWidth, r.height / b.naturalHeight) : null;
          const w = skala === null ? r.width : b.naturalWidth * skala;
          const h = skala === null ? r.height : b.naturalHeight * skala;
          const rr = ruta.getBoundingClientRect();
          return { golv: true, ...bas, ruta: { w: rr.width, h: rr.height }, malad: { w, h }, tagg: ruta.tagName, href: ruta.getAttribute("href"), target: ruta.getAttribute("target"), etikett: ruta.getAttribute("aria-label") };
        }, sida);
      } finally {
        await context.close();
      }
    }
    const f = (/** @type {any} */ m) => (m.golv ? `ruta ${m.ruta.w.toFixed(0)}x${m.ruta.h.toFixed(0)}, märket ${m.malad.w.toFixed(0)}x${m.malad.h.toFixed(0)}, huvud ${m.huvudH.toFixed(0)} px, spalt ${m.spalt.toFixed(0)} px, knappar ${m.knappar.join("/")}` : `inget märke (${m.antal} bilder)`);
    matt.push(`${namn}: ${SIDOR.map((s) => `${s} ${f(per[s])}`).join("; ")}`);
    for (const s of SIDOR) {
      const m = per[s];
      krav(m.golv, `${namn} (golv): ${s} har ${m.antal} synliga, laddade bilder i märket, väntat 1. Då mättes inte märket.`);
      krav(!m.overflow, `${namn}: ${s} flödar över i sidled.`);
      if (!m.golv) continue;
      krav(Math.abs(m.malad.h - 32) <= 0.5 && m.malad.w >= 120 && m.malad.w <= 140, `${namn}: märket på ${s} är ${m.malad.w.toFixed(0)}x${m.malad.h.toFixed(0)} px, väntat märket i 4:1, 32 px högt (0.215.1).`);
      krav(m.tagg === "A" && m.href === "https://life-hub.app" && m.target === "_blank" && m.etikett === "Om LifeHub, öppnas i en ny flik", `${namn}: märket på ${s} är ${m.tagg} ${JSON.stringify({ href: m.href, target: m.target, etikett: m.etikett })}, väntat en länk i ny flik med namnet "Om LifeHub, öppnas i en ny flik".`);
    }
    const g = per.gast;
    if (g.golv) {
      for (const s of ["delad", "dh"]) {
        const m = per[s];
        if (!m.golv) continue;
        const lika = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= 0.5;
        krav(lika(m.ruta.w, g.ruta.w) && lika(m.ruta.h, g.ruta.h) && lika(m.malad.w, g.malad.w) && lika(m.malad.h, g.malad.h), `${namn}: märket på ${s} (${f(m)}) är inte lika stort som på gästens sida (${f(g)}).`);
        krav(lika(m.huvudH, g.huvudH) && lika(m.spalt, g.spalt) && JSON.stringify(m.knappar) === JSON.stringify(g.knappar), `${namn}: huvudet på ${s} (höjd ${m.huvudH.toFixed(1)}, spalt ${m.spalt.toFixed(1)}, knappar ${m.knappar.join("/")}) är inte som gästens (höjd ${g.huvudH.toFixed(1)}, spalt ${g.spalt.toFixed(1)}, knappar ${g.knappar.join("/")}).`);
      }
    }
  }
}

async function gastTelefon() {
  const DELA = "window.__delat = null; Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => { window.__delat = d; } });";
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const w = vp.width;
    const namn = `gäst med telefon ${w}`;
    {
      const { page, context } = await oppna("gastgrupp-telefon", vp, standardtema, 1, null, 0, { init: DELA });
      try {
        lista: {
        // ⛔ Ett brott och inte ett kast: en version som inte känner en gäst med telefonnummer kastar i listan, och det ska stå som ett brott bland de andra.
        const ritad = await page.waitForSelector("[data-gastlista]").then(() => true, () => false);
        krav(ritad, `${namn}: listan med en gäst med telefonnummer ritades inte (en person med telefon och epost null ska gå att visa).`);
        if (!ritad) break lista;
        // (b) raden för gästen med telefon. (0.204.0) Kortet är sammanfällt från början och fälls ut först.
        // Ett kort som saknas eller inte går att fälla ut blir ett brott nedan (`rad` och knapparna), inte ett kast.
        await page.locator(`[data-gast-person="g_${"4".repeat(40)}"] [data-gast-vaxla]`).click({ timeout: 5000 }).catch(() => {});
        const rad = await page.evaluate(() => {
          const r = document.querySelector(`[data-gast-person="g_${"4".repeat(40)}"]`);
          if (!r) return null;
          const knappar = [...r.querySelectorAll("button")].map((b) => (b.textContent || "").trim());
          return { nummer: (r.querySelector("[data-gast-telefon]")?.textContent || "").trim(), knappar };
        });
        krav(rad !== null, `${namn} (b): telefongästens rad ritades inte. Då mättes inte raden.`);
        if (rad) {
          krav(rad.nummer === "+46701234567", `${namn} (b): raden visar numret ${JSON.stringify(rad.nummer)}, väntat +46701234567.`);
          krav(rad.knappar.includes("Ny länk") && !rad.knappar.includes("Skicka igen"), `${namn} (b): radens knappar är ${JSON.stringify(rad.knappar)}, väntat Ny länk och inte Skicka igen.`);
        }
        // (a) valet och formuläret
        const flik = page.getByRole("tab", { name: "Telefon" });
        const finns = (await flik.count()) === 1;
        krav(finns, `${namn} (a): valet Telefon finns inte i formuläret.`);
        if (finns) {
          await flik.click();
          const falt = await page.evaluate(() => ({ tel: document.querySelectorAll('[data-gastlista-form] input[type="tel"]').length, epost: document.querySelectorAll('[data-gastlista-form] input[type="email"]').length }));
          krav(falt.tel === 1 && falt.epost === 0, `${namn} (a): med Telefon vald har formuläret ${falt.tel} telefonfält och ${falt.epost} e-postfält, väntat 1 och 0.`);
          if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gast-telefon-form-${w}.png`), fullPage: true });
          await page.locator('[data-gastlista-form] input[type="tel"]').fill("070-123 45 67");
          await page.getByRole("button", { name: "Bjud in gäst till hela gruppen" }).click();
          await page.waitForSelector('[role="dialog"]');
          const d = await page.evaluate(() => ({ titel: (document.querySelector('[role="dialog"] h2')?.textContent || "").trim(), anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop) }));
          krav(d.titel === "Bjud in +46701234567 till hela gruppen?", `${namn} (a): bekräftelsens rubrik är ${JSON.stringify(d.titel)}, väntat numret i normaliserad form.`);
          krav(d.anrop === "[]", `${namn} (a): ett anrop gick före bekräftelsen (${d.anrop}).`);
          await page.locator('[role="dialog"]').getByRole("button", { name: "Bjud in", exact: true }).click();
          await page.waitForSelector("[data-gastlista-telefonlank]");
          const l = await page.evaluate(() => {
            const ruta = /** @type {HTMLElement} */ (document.querySelector("[data-gastlista-telefonlank]"));
            const r = ruta.getBoundingClientRect();
            const knapp = (/** @type {string} */ t) => [...ruta.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === t);
            const k = knapp("Kopiera");
            const dl = knapp("Dela");
            return {
              anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop),
              url: /** @type {HTMLInputElement | null} */ (ruta.querySelector("input"))?.value ?? "",
              inom: r.left >= -0.5 && r.right <= innerWidth + 0.5,
              overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
              kopiera: k ? k.getBoundingClientRect().height : null,
              dela: dl ? dl.getBoundingClientRect().height : null,
            };
          });
          matt.push(`${namn}: länken ${l.inom ? "inom skärmen" : "utanför"}, Kopiera ${l.kopiera === null ? "saknas" : l.kopiera.toFixed(0) + " px"}, Dela ${l.dela === null ? "saknas" : l.dela.toFixed(0) + " px"}`);
          // (0.203.0, lifehub.app#691) Telefonvägen skickar kryssrutans val, av som förval.
          krav(l.anrop === JSON.stringify([["bjudGrupp", { telefon: "+46701234567", namn: "", laddaNed: false }], ["kopieraLank", { id: "a".repeat(64) }]]), `${namn} (a): anropen blev ${l.anrop}, väntat bjudGrupp med numret och sedan kopieraLank med inbjudans id.`);
          krav(l.url.endsWith("&s=tel"), `${namn} (a): länken i fältet är ${JSON.stringify(l.url)}, väntat telefonlänken.`);
          krav(l.inom && !l.overflow, `${namn} (a): länken ligger inte inom skärmen (inom ${l.inom}, sidled ${l.overflow}).`);
          krav(l.kopiera !== null && l.kopiera >= 32 && l.dela !== null && l.dela >= 32, `${namn} (a): Kopiera ${l.kopiera} px och Dela ${l.dela} px, väntat båda minst 32 px.`);
          if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gast-telefon-lank-${w}.png`), fullPage: true });
          if (l.dela !== null) {
            await page.locator("[data-gastlista-telefonlank]").getByRole("button", { name: "Dela" }).click();
            const delat = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__delat));
            krav(delat === JSON.stringify({ title: "Inbjudan till Källan", text: "Öppna länken. Du behöver inget konto.", url: l.url }), `${namn} (a): Dela gav ${delat}.`);
          }
        }
        }
      } finally {
        await context.close();
      }
    }
    // (c) gästens sida med en telefonlänk
    {
      const { page, context } = await oppna("gastsida-telefon", vp, standardtema, 1, null, 0, { kontext: { locale: "sv-SE" } });
      try {
        await page.waitForSelector("[data-gast-valkommen]");
        const g = await page.evaluate(() => ({
          h1: document.querySelectorAll("h1").length,
          falt: document.querySelectorAll("main input, main textarea, main select").length,
          oppna: [...document.querySelectorAll("[data-gast-valkommen] button")].some((b) => (b.textContent || "").trim() === "Öppna"),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        }));
        krav(g.h1 === 1 && g.falt === 0 && g.oppna, `${namn} (c): gästens välkomst har ${g.h1} h1, ${g.falt} fält och Öppna ${g.oppna}, väntat 1, 0 och Öppna.`);
        krav(!g.overflow, `${namn} (c): gästens välkomst flödar över i sidled.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gast-telefon-sida-${w}.png`), fullPage: true });
        if (g.oppna) {
          await page.getByRole("button", { name: "Öppna" }).click();
          await page.waitForTimeout(150);
          const los = await page.evaluate(() => JSON.stringify((/** @type {any} */ (window).__gastanrop || []).find((x) => x[0] === "los") ?? null));
          krav(los === JSON.stringify(["los", { id: "a".repeat(64), nyckel: "K".repeat(43) }]), `${namn} (c): Öppna postade ${los}, väntat exakt { id, nyckel }.`);
        }
      } finally {
        await context.close();
      }
    }
  }
}

async function gastArenden() {
  const SV_WEBBLASARE = { kontext: { locale: "sv-SE" } };
  const vyer = [{ width: 390, height: 844 }, { width: 1280, height: 900 }];
  for (const vp of vyer) {
    const w = vp.width;
    const namn = `gäster ärenden ${w}`;
    // ── Gästens flik Ärenden ──
    {
      const { page, context } = await oppna("gastgrupp-arenden", vp, standardtema, 1, null, 0, SV_WEBBLASARE);
      try {
        await page.waitForSelector("[data-gast-grupp]");
        // ⛔ 0.190.0 (del B): under 768 px är flikarna bottenraden, med fyra platser när gästen har ärenden; från 768 px flikraden.
        const telefon = w < 768;
        const platser = telefon ? "nav[data-ops-bottenrad] a" : '[role="tab"]';
        // Fliken finns först när svaret på arenden kommit (hämtas vid start).
        const arendeflik = telefon ? page.locator("nav[data-ops-bottenrad] a", { hasText: "Ärenden" }) : page.getByRole("tab", { name: "Ärenden" });
        await arendeflik.waitFor({ timeout: 4000 });
        const a = await page.evaluate((sel) => ({
          flikar: [...document.querySelectorAll(sel)].map((f) => ({ text: (f.querySelector(".truncate")?.textContent || f.textContent || "").trim(), h: f.getBoundingClientRect().height, b: f.getBoundingClientRect().width })),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop.map((x) => x[0])),
        }), platser);
        matt.push(`${namn}: ${telefon ? "bottenrad" : "flikar"} ${a.flikar.map((f) => `${f.text} ${f.b.toFixed(0)}x${f.h.toFixed(0)}`).join(", ")} px`);
        krav(JSON.stringify(a.flikar.map((f) => f.text)) === JSON.stringify(["Översikt", "Chatt", "Kalender", "Bibliotek", "Ärenden"]), `${namn} (a, golv): ${telefon ? "bottenradens platser" : "flikarna"} är ${JSON.stringify(a.flikar.map((f) => f.text))}, väntat Översikt, Chatt, Kalender, Bibliotek, Ärenden (gästen har ärenden).`);
        krav(a.flikar.every((f) => f.h >= 44 && f.b >= 44) && !a.overflow, `${namn} (a): en flik är under 44 x 44 px (${a.flikar.map((f) => `${f.b.toFixed(0)}x${f.h.toFixed(0)}`).join("/")}) eller sidan flödar över i sidled (${a.overflow}).`);
        krav(a.anrop.includes('"arenden"'), `${namn} (a): anropen ${a.anrop}. Väntat att arenden hämtats vid start.`);

        if (telefon) await arendeflik.click();
        else {
          await arendeflik.dispatchEvent("mousedown");
          await page.evaluate(() => window.scrollTo(0, 0));
        }
        await page.waitForSelector("[data-gast-arenden]");
        // ⛔ 0.190.0 (del A): att gästen bara ser sina egna ärenden stod i gruppens ingress, som nu är bakom (i). Det står överst i fliken.
        const ingress = await page.evaluate(() => (document.querySelector("[data-gast-arenden-ingress]")?.textContent || "").trim());
        krav(/bara de ärenden som gruppen har gett dig/.test(ingress), `${namn} (a): ärendeflikens ingress ${JSON.stringify(ingress)}, väntat att den säger att gästen bara ser sina egna.`);
        const b = await page.evaluate(() => {
          const kort = [...document.querySelectorAll("[data-gast-arende]")];
          const ut = (/** @type {Element} */ e) => e.scrollWidth > e.clientWidth + 1;
          return {
            kort: kort.map((k) => ({ id: k.getAttribute("data-gast-arende"), status: k.getAttribute("data-status"), utanfor: [...k.querySelectorAll("h3,[data-gast-arende-text],[data-gast-arende-kommentar]")].filter(ut).length, klar: !!k.querySelector("[data-gast-arende-klar] button"), textareor: k.querySelectorAll("textarea").length, ruta: k.getBoundingClientRect().right <= innerWidth + 0.5 })),
            markningar: [...document.querySelectorAll("[data-gast-arende-kommentar] [data-gast-markning]")].map((e) => (e.textContent || "").trim()),
            du: [...document.querySelectorAll("[data-gast-arende-kommentar]")].filter((k) => (k.querySelector("span > span")?.textContent || "").trim() === "Du").length,
            statusar: [...document.querySelectorAll("[data-gast-arende-status]")].map((e) => (e.textContent || "").trim()),
            forfaller: (document.querySelector("[data-gast-arende-forfaller]")?.textContent || "").trim(),
            knappar: [...document.querySelectorAll("[data-gast-arende-klar] button")].map((k) => k.getBoundingClientRect().height),
            lankar: document.querySelectorAll("[data-gast-arenden] a[href]").length,
            filfalt: document.querySelectorAll("[data-gast-arenden] input[type=file]").length,
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            sidtext: document.body.innerText || "",
          };
        });
        krav(b.kort.length === 3 && b.kort.every((k) => k.ruta && k.utanfor === 0 && k.textareor === 1), `${namn} (b, golv): ${b.kort.length} kort (väntat 3), varje kort inom skärmen utan text som sticker ut och med ett skrivfält: ${JSON.stringify(b.kort)}.`);
        krav(JSON.stringify(b.statusar) === JSON.stringify(["Öppet", "Öppet", "Klart"]) && b.forfaller === "Förfaller 2026-11-20", `${namn} (b): statusarna ${JSON.stringify(b.statusar)} och förfallodagen ${JSON.stringify(b.forfaller)}, väntat Öppet, Öppet, Klart och Förfaller 2026-11-20.`);
        krav(JSON.stringify(b.markningar) === JSON.stringify(["Gäst", "Gäst"]) && b.du === 1, `${namn} (b): märkena på kommentarerna är ${JSON.stringify(b.markningar)} och "Du" står på ${b.du} (väntat två Gäst och en Du).`);
        krav(b.kort.filter((k) => k.klar).map((k) => k.id).join() === "a-1,a-2" && b.knappar.every((h) => h >= 44), `${namn} (b): Markera klar finns på ${b.kort.filter((k) => k.klar).map((k) => k.id).join()} (väntat bara de öppna a-1,a-2) och knapparna är ${b.knappar.map((h) => h.toFixed(0)).join("/")} px.`);
        krav(b.lankar === 0 && b.filfalt === 0 && !b.overflow && !/github|Inställningar|Ekonomi/i.test(b.sidtext), `${namn} (b): ${b.lankar} länkar, ${b.filfalt} filfält, sidled ${b.overflow}, eller ett ord ur appens skal.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-arenden-fliken-${w}.png`), fullPage: true });

        // (c) kommentaren
        await page.evaluate(() => { /** @type {any} */ (window).__gastgruppanrop.length = 0; });
        const forsta = page.locator('[data-gast-arende="a-1"]');
        await forsta.locator("textarea").fill("Jag köper tejpen i morgon");
        await forsta.getByRole("button", { name: "Skicka" }).click();
        await forsta.locator("[data-gast-arende-kommentar]").nth(3).waitFor();
        const c = await page.evaluate(() => ({
          anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop),
          sista: (document.querySelectorAll('[data-gast-arende="a-1"] [data-gast-arende-kommentar]')[3]?.textContent || ""),
          tomt: /** @type {HTMLTextAreaElement} */ (document.querySelector('[data-gast-arende="a-1"] textarea')).value === "",
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        }));
        krav(c.anrop === JSON.stringify([["kommenteraArende", { arendeId: "a-1", text: "Jag köper tejpen i morgon" }]]) && /Jag köper tejpen i morgon/.test(c.sista) && /Du/.test(c.sista) && c.tomt && !c.overflow, `${namn} (c): efter Skicka blev anropen ${c.anrop}, den nya kommentaren ${JSON.stringify(c.sista)}, fältet tomt ${c.tomt}, sidled ${c.overflow}.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-arenden-kommentar-${w}.png`), fullPage: true });

        // (d) Markera klar frågar först, och först efter Ja går anropet
        await page.evaluate(() => { /** @type {any} */ (window).__gastgruppanrop.length = 0; });
        const andra = page.locator('[data-gast-arende="a-2"]');
        await andra.getByRole("button", { name: "Markera klar" }).click();
        const fraga = await page.evaluate(() => ({ text: (document.querySelector('[data-gast-arende="a-2"] [role="group"]')?.textContent || "").replace(/\s+/g, " "), anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop), knappar: [...document.querySelectorAll('[data-gast-arende="a-2"] [role="group"] button')].map((k) => ({ t: (k.textContent || "").trim(), h: k.getBoundingClientRect().height })), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
        krav(/Du kan inte öppna det igen/.test(fraga.text) && fraga.anrop === "[]" && fraga.knappar.length === 2 && fraga.knappar.every((k) => k.h >= 44) && !fraga.overflow, `${namn} (d): frågan ${JSON.stringify(fraga.text)}, anrop före Ja ${fraga.anrop}, knappar ${JSON.stringify(fraga.knappar)}, sidled ${fraga.overflow}.`);
        if (bildmapp) await andra.locator('[role="group"]').screenshot({ path: path.join(bildmapp, `gaster-arenden-klar-fraga-${w}.png`) });
        // Klicket går direkt efter mätningen. En helsidesbild däremellan har stängt frågan vid 1280 px innan knappen hunnit träffas.
        const jaKlar = await page.evaluate(() => {
          const knappar = [...document.querySelectorAll('[data-gast-arende="a-2"] button')].map((b) => (b.textContent || "").replace(/\s+/g, " ").trim());
          const knapp = [...document.querySelectorAll('[data-gast-arende="a-2"] button')].find((b) => (b.textContent || "").includes("Ja, markera klart"));
          if (!knapp) return { ok: false, knappar };
          /** @type {HTMLElement} */ (knapp).click();
          return { ok: true, knappar };
        });
        krav(jaKlar.ok, `${namn} (d): knappen Ja, markera klart saknas i ärende a-2 (${JSON.stringify(jaKlar.knappar)}).`);
        await page.waitForSelector('[data-gast-arende="a-2"][data-status="hanterad"]');
        const klar = await page.evaluate(() => ({ anrop: JSON.stringify(/** @type {any} */ (window).__gastgruppanrop.map((x) => x[0])), knappKvar: !!document.querySelector('[data-gast-arende="a-2"] [data-gast-arende-klar]'), status: (document.querySelector('[data-gast-arende="a-2"] [data-gast-arende-status]')?.textContent || "").trim() }));
        krav(klar.anrop === JSON.stringify(["markeraArendeKlart", "arenden"]) && !klar.knappKvar && klar.status === "Klart", `${namn} (d): efter Ja blev anropen ${klar.anrop} (väntat markeraArendeKlart och därefter en ny hämtning), knappen kvar ${klar.knappKvar}, status ${JSON.stringify(klar.status)}.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-arenden-klar-${w}.png`), fullPage: true });
      } catch (err) {
        krav(false, `${namn} fliken: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n").slice(0, 4).join(" | ")}).`);
      }
      await context.close();
    }

    // ── Medlemmens sida: väljaren för ansvarig och märket ──
    {
      const { page, context } = await oppna("gastgrupp-mottagare", vp);
      try {
        await page.waitForSelector("[data-mottagare-valjare]");
        const m = await page.evaluate(() => {
          const rader = [...document.querySelectorAll('[data-mottagare-valjare] [role="radio"]')];
          return {
            rader: rader.map((r) => ({ namn: (r.querySelector(".truncate")?.textContent || "").trim(), markning: (r.querySelector("[data-gast-markning]")?.textContent || "").trim(), h: r.getBoundingClientRect().height, inom: r.getBoundingClientRect().right <= innerWidth + 0.5, avkortad: (r.querySelector(".truncate")?.scrollWidth ?? 0) > (r.querySelector(".truncate")?.clientWidth ?? 0) + 1 })),
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            markeringar: [...document.querySelectorAll("[data-mottagare-rad]")].map((r) => ({ id: r.getAttribute("data-mottagare-rad"), text: (r.querySelector("[data-gast-mottagare]")?.textContent || "").replace(/\s+/g, " ").trim(), aterkallad: r.querySelector("[data-gast-mottagare]")?.getAttribute("data-aterkallad"), inom: r.getBoundingClientRect().right <= innerWidth + 0.5 })),
          };
        });
        matt.push(`${namn} medlemssidan: ${m.rader.length} val, ${m.markeringar.length} märken`);
        krav(m.rader.length === 5 && m.rader.slice(3).every((r) => r.markning === "Gäst") && m.rader.slice(0, 3).every((r) => r.markning === ""), `${namn} medlemssidan (e, golv): valen ${JSON.stringify(m.rader.map((r) => `${r.namn}${r.markning ? ` [${r.markning}]` : ""}`))}, väntat Gruppen, två medlemmar och två gäster med märket Gäst.`);
        krav(m.rader.every((r) => r.h >= 44 && r.inom) && !m.overflow, `${namn} medlemssidan (e): ett val är under 44 px (${m.rader.map((r) => r.h.toFixed(0)).join("/")}), ligger utanför skärmen, eller sidan flödar över i sidled (${m.overflow}).`);
        krav(JSON.stringify(m.markeringar.map((r) => [r.id, r.text, r.aterkallad])) === JSON.stringify([["r1", "AnnaGäst", "false"], ["r2", "Bo Bengtsson-Karlsson-Andersson-LindqvistGäst (inbjudan återkallad)", "true"], ["r3", "AnnaGäst", "okand"]]) && m.markeringar.every((r) => r.inom), `${namn} medlemssidan (f): märkena är ${JSON.stringify(m.markeringar)}, väntat levande Gäst, återkallad "Gäst (inbjudan återkallad)" och okänd bara Gäst.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gaster-arenden-mottagare-${w}.png`), fullPage: true });
        await page.getByRole("radio", { name: /^Anna/ }).click();
        const vald = await page.evaluate(() => ({ vald: (document.querySelector("[data-mottagare-vald]")?.textContent || ""), checked: [...document.querySelectorAll('[data-mottagare-valjare] [role="radio"][aria-checked="true"]')].length }));
        krav(vald.vald === JSON.stringify({ slag: "gast", gastId: "g_" + "1".repeat(40), namn: "Anna" }) && vald.checked === 1, `${namn} medlemssidan (e): valet gav ${vald.vald} med ${vald.checked} markerade val, väntat { slag: "gast", gastId, namn: "Anna" } och ett val.`);
      } catch (err) {
        krav(false, `${namn} medlemssidan: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}

/**
 * Avsnitt 60 (0.159.0): ETT HTML-DOKUMENT I HELA FÖNSTRET OCH BIBLIOTEKETS LÄNKAR DIT, vid 390 och 1280 px i riktig CSS (CP 2026-10-30: "de skulle gå att öppna direkt i ett fönster. Inte ladda ner så.").
 * jsdom kör ingen CSS och ingen layout, så proven i `htmldokument-helfonster.test.jsx` mäter beteendet och det här hur vyn LIGGER. Scenerna är `bibliotekhtmlvy` (och `-fel`, `-tom`) och `bibliotekhtmloppna` (och `-detalj`). Krav:
 *   (a) Vyn fyller fönstret: roten är lika bred och lika hög som fönstret, sidan flödar inte över, och ingenting skrollar i sidled.
 *   (b) Raden överst ligger inom fönstret, bär namnet (klippt med punkter om det är långt, aldrig utanför), uppladdaren, Spara som PDF och Stäng med träffyta på minst 44 px under 768 och 32 från, och meningen om att innehållet
 *       kommer från filen och inte från appen syns hel (inte klippt). Golv: två knappar och två textrader mättes.
 *   (c) Rutan (`iframe`, `sandbox="allow-scripts allow-modals"`, inget `src`) börjar där raden slutar, fyller resten av fönstrets höjd och hela dess bredd, och dokumentets innehåll syns i den (bilden tas, och rutans yta är dokumentets egen färg).
 *   (d) Stäng anropar `onStang` en gång. Fel och tomt dokument skriver ut det, utan ruta, och raden med Stäng står kvar och ligger inom fönstret.
 *   (e) Biblioteket med `oppnaHtml`: kortet är en länk med `target="_blank"` som täcker kortet och är minst 44 px hög (ett vanligt tryck öppnar detaljen sedan 0.192.0, men länken står kvar för mellanklick och långtryck); i detaljen
 *       ligger Öppna i eget fönster (i rutans verktygsrad sedan 0.192.0) och Ladda ned inom fönstret, båda minst 44 px höga under 768, och sidan flödar inte över.
 */
async function bibliotekHtmlVy() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `html-vy ${vp.width}`;
    const knapp = vp.width < 768 ? 44 : 32;
    const over = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    {
      const { page, context } = await oppna("bibliotekhtmlvy", vp);
      try {
        await page.waitForSelector("[data-html-vy]");
        krav(!(await page.$('[data-saknas="OpsHtmlVy"]')), `${namn}: OpsHtmlVy saknas i den byggda versionen.`);
        await page.waitForSelector("[data-html-vy-ruta]");
        await page.waitForTimeout(300);
        const m = await page.evaluate(() => {
          const rot = /** @type {HTMLElement} */ (document.querySelector("[data-html-vy]"));
          const rad = /** @type {HTMLElement} */ (document.querySelector("[data-html-vy-rad]"));
          const ruta = /** @type {HTMLIFrameElement} */ (document.querySelector("[data-html-vy-ruta]"));
          const rr = rot.getBoundingClientRect();
          const radR = rad.getBoundingClientRect();
          const ur = ruta.getBoundingClientRect();
          const namnEl = /** @type {HTMLElement} */ (document.querySelector("[data-html-vy-namn]"));
          const skydd = /** @type {HTMLElement} */ (document.querySelector("[data-html-vy-skydd]"));
          const nr = namnEl.getBoundingClientRect();
          const sr = skydd.getBoundingClientRect();
          const av = /** @type {HTMLElement} */ (document.querySelector("[data-html-vy-av]"));
          return {
            fonsterB: window.innerWidth, fonsterH: window.innerHeight,
            rot: { l: rr.left, r: rr.right, t: rr.top, b: rr.bottom, w: rr.width, h: rr.height },
            rad: { l: radR.left, r: radR.right, t: radR.top, b: radR.bottom },
            ruta: { l: ur.left, r: ur.right, t: ur.top, b: ur.bottom, w: ur.width, h: ur.height, sandbox: ruta.getAttribute("sandbox"), src: ruta.hasAttribute("src"), srcdoc: (ruta.getAttribute("srcdoc") || "").includes("Kvartalsrapport") },
            namn: { text: (namnEl.textContent || "").trim(), r: nr.right, l: nr.left, klippt: namnEl.scrollWidth > namnEl.clientWidth + 1, punkter: getComputedStyle(namnEl).textOverflow },
            av: (av.textContent || "").trim(),
            skydd: { t: sr.top, b: sr.bottom, l: sr.left, r: sr.right, klippt: skydd.scrollHeight > skydd.clientHeight + 1 || skydd.scrollWidth > skydd.clientWidth + 1, text: (skydd.textContent || "").trim() },
            knappar: [...rad.querySelectorAll("button")].filter((b) => !b.closest("[data-html-zoom]")).map((b) => ({ text: (b.textContent || "").trim(), h: b.getBoundingClientRect().height, l: b.getBoundingClientRect().left, r: b.getBoundingClientRect().right, t: b.getBoundingClientRect().top, b: b.getBoundingClientRect().bottom })),
            over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        matt.push(`${namn} (a-c): roten ${m.rot.w.toFixed(0)}x${m.rot.h.toFixed(0)} i ${m.fonsterB}x${m.fonsterH}, raden ${m.rad.t.toFixed(0)}-${m.rad.b.toFixed(0)}, rutan ${m.ruta.t.toFixed(0)}-${m.ruta.b.toFixed(0)} (${m.ruta.w.toFixed(0)} bred), knappar ${JSON.stringify(m.knappar.map((k) => Math.round(k.h)))}`);
        // (a)
        krav(Math.abs(m.rot.w - m.fonsterB) <= 1 && Math.abs(m.rot.h - m.fonsterH) <= 1 && m.rot.t >= -0.5 && m.rot.l >= -0.5, `${namn} (a): vyn är ${m.rot.w.toFixed(0)}x${m.rot.h.toFixed(0)} från ${m.rot.l.toFixed(0)},${m.rot.t.toFixed(0)} i ett fönster på ${m.fonsterB}x${m.fonsterH}, väntat hela fönstret.`);
        krav(m.over <= 0, `${namn} (a): sidan flödar över ${m.over} px i sidled.`);
        // (b)
        krav(m.knappar.length === 2 && m.knappar.map((k) => k.text).join("|") === "Spara som PDF|Till Biblioteket", `${namn} (b): knapparna är ${JSON.stringify(m.knappar.map((k) => k.text))}, väntat Spara som PDF och Till Biblioteket (golv: två).`);
        krav(m.knappar.every((k) => k.h >= knapp - 0.6 && k.l >= -0.5 && k.r <= m.fonsterB + 0.5 && k.t >= m.rad.t - 0.5 && k.b <= m.rad.b + 0.5), `${namn} (b): knapparna ${JSON.stringify(m.knappar.map((k) => `${k.text} ${Math.round(k.h)}`))}, väntat minst ${knapp} px höga och inom raden och fönstret.`);
        krav(m.rad.l >= -0.5 && m.rad.r <= m.fonsterB + 0.5 && m.namn.l >= -0.5 && m.namn.r <= m.fonsterB + 0.5, `${namn} (b): raden ${m.rad.l.toFixed(0)}-${m.rad.r.toFixed(0)} och namnet ${m.namn.l.toFixed(0)}-${m.namn.r.toFixed(0)} ska ligga inom fönstret på ${m.fonsterB}.`);
        krav(m.namn.text.length > 30 && m.namn.punkter === "ellipsis", `${namn} (b): namnet "${m.namn.text}" har textOverflow "${m.namn.punkter}", väntat ellipsis (det är långt med flit).`);
        krav(/Uppladdat av Anna Berg-Lindström via Byggagent/.test(m.av), `${namn} (b): uppladdaren säger ${JSON.stringify(m.av)}.`);
        krav(!m.skydd.klippt && /avskilt från appen/.test(m.skydd.text) && /lösenord/.test(m.skydd.text) && m.skydd.l >= -0.5 && m.skydd.r <= m.fonsterB + 0.5 && m.skydd.b <= m.rad.b + 0.5, `${namn} (b): meningen om var innehållet kommer ifrån är ${m.skydd.klippt ? "klippt" : "hel"} (${m.skydd.l.toFixed(0)}-${m.skydd.r.toFixed(0)}, slutar ${m.skydd.b.toFixed(0)} i en rad som slutar ${m.rad.b.toFixed(0)}).`);
        // (c)
        krav(m.ruta.sandbox === "allow-scripts allow-modals" && !m.ruta.src && m.ruta.srcdoc, `${namn} (c): rutan har sandbox "${m.ruta.sandbox}", src ${m.ruta.src}, dokumentet i srcdoc ${m.ruta.srcdoc}, väntat "allow-scripts allow-modals", inget src och dokumentet.`);
        krav(Math.abs(m.ruta.t - m.rad.b) <= 1 && Math.abs(m.ruta.b - m.fonsterH) <= 1 && Math.abs(m.ruta.w - m.fonsterB) <= 1 && m.ruta.h >= 300, `${namn} (c): rutan ligger ${m.ruta.t.toFixed(0)}-${m.ruta.b.toFixed(0)} (${m.ruta.w.toFixed(0)} bred) under en rad som slutar ${m.rad.b.toFixed(0)} i ett fönster på ${m.fonsterB}x${m.fonsterH}, väntat från radens slut till fönstrets botten och hela bredden.`);
        // Dokumentets egen bakgrund (#eef3ff) syns i rutan: pixeln mitt i rutans nedre del är inte appens yta.
        const png = await page.screenshot({ clip: { x: Math.floor(m.fonsterB / 2), y: Math.floor((m.ruta.t + m.ruta.b) / 2) + 40, width: 1, height: 1 } });
        const dok = await page.evaluate(async (b64) => {
          const bild = new Image();
          bild.src = `data:image/png;base64,${b64}`;
          await bild.decode();
          const c = document.createElement("canvas");
          c.width = 1;
          c.height = 1;
          const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
          g.drawImage(bild, 0, 0);
          return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
        }, png.toString("base64"));
        matt.push(`${namn} (c): pixeln i rutan ${JSON.stringify(dok)}`);
        krav(Math.abs(dok[0] - 0xee) <= 2 && Math.abs(dok[1] - 0xf3) <= 2 && Math.abs(dok[2] - 0xff) <= 2, `${namn} (c): pixeln mitt i rutan är rgb(${dok.join(",")}), väntat dokumentets bakgrund rgb(238,243,255): dokumentet ritades inte i rutan.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `html-vy-${vp.width}.png`) });
        // (d)
        await page.getByRole("button", { name: "Till Biblioteket" }).click();
        const stang = await page.evaluate(() => /** @type {any} */ (window).__vyStang);
        krav(stang === 1, `${namn} (d): Stäng anropade onStang ${stang} gånger, väntat 1.`);
        krav((await over(page)) <= 0, `${namn} (d): sidan flödar över efter trycket.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    for (const [scen, text, fil] of /** @type {const} */ ([["bibliotekhtmlvy-fel", /Dokumentet gick inte att visa\. Nätet föll\./, "fel"], ["bibliotekhtmlvy-tom", /Dokumentet är tomt\./, "tom"]])) {
      const { page, context } = await oppna(scen, vp);
      try {
        await page.waitForSelector("[data-html-vy-lage]");
        const m = await page.evaluate(() => {
          const lage = /** @type {HTMLElement} */ (document.querySelector("[data-html-vy-lage]"));
          const stang = [...document.querySelectorAll("[data-html-vy-rad] button")].find((b) => (b.textContent || "").trim() === "Till Biblioteket");
          const pdf = [...document.querySelectorAll("[data-html-vy-rad] button")].find((b) => (b.textContent || "").trim() === "Spara som PDF");
          const lr = lage.getBoundingClientRect();
          const sr = stang ? stang.getBoundingClientRect() : null;
          return { text: (lage.textContent || "").trim(), l: lr.left, r: lr.right, ruta: !!document.querySelector("iframe"), stang: sr ? { h: sr.height, r: sr.right, l: sr.left } : null, pdfSparrad: pdf ? /** @type {HTMLButtonElement} */ (pdf).disabled : null, fonsterB: window.innerWidth, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        matt.push(`${namn} (d, ${fil}): "${m.text}", ruta ${m.ruta}, Stäng ${JSON.stringify(m.stang)}`);
        krav(text.test(m.text) || (fil === "tom" && text.test(m.text)), `${namn} (d, ${fil}): texten är ${JSON.stringify(m.text)}.`);
        krav(!m.ruta && m.pdfSparrad === true, `${namn} (d, ${fil}): rutan ${m.ruta ? "ritades" : "saknas"} och Spara som PDF är ${m.pdfSparrad === true ? "spärrad" : "inte spärrad"}, väntat ingen ruta och en spärrad knapp.`);
        krav(!!m.stang && m.stang.h >= knapp - 0.6 && m.stang.l >= -0.5 && m.stang.r <= m.fonsterB + 0.5 && m.l >= -0.5 && m.r <= m.fonsterB + 0.5 && m.over <= 0, `${namn} (d, ${fil}): Stäng ${JSON.stringify(m.stang)} och texten ${m.l.toFixed(0)}-${m.r.toFixed(0)} ska ligga inom fönstret på ${m.fonsterB}, och sidan flödar över ${m.over} px.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `html-vy-${fil}-${vp.width}.png`) });
      } catch (e) {
        krav(false, `${namn} (${fil}): provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    // (e) Biblioteket: kortet är en länk, och detaljen har filnamnet som länk och Ladda ned som eget val.
    {
      const { page, context } = await oppna("bibliotekhtmloppna", vp);
      try {
        await page.waitForSelector("[data-bibliotek-oppna-html]");
        const m = await page.evaluate(() => {
          const lank = /** @type {HTMLAnchorElement} */ (document.querySelector("[data-bibliotek-oppna-html]"));
          const kort = /** @type {HTMLElement} */ (lank.closest("[data-bibliotek-kort]"));
          const lr = lank.getBoundingClientRect();
          const kr = kort.getBoundingClientRect();
          return { href: lank.getAttribute("href"), target: lank.getAttribute("target"), rel: lank.getAttribute("rel"), download: lank.hasAttribute("download"), l: lr, k: { l: kr.left, r: kr.right, t: kr.top, b: kr.bottom }, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, fonsterB: window.innerWidth };
        });
        const lr = m.l;
        matt.push(`${namn} (e, lista): länken ${lr.width.toFixed(0)}x${lr.height.toFixed(0)}, kortet ${(m.k.r - m.k.l).toFixed(0)} brett`);
        krav(m.href === "/bibliotek/visa/p1?plats=cps-ab" && m.target === "_blank" && m.rel === "noopener noreferrer" && !m.download, `${namn} (e, lista): länken är ${JSON.stringify({ href: m.href, target: m.target, rel: m.rel, download: m.download })}.`);
        krav(lr.height >= 44 && Math.abs(lr.left - m.k.l) <= 1 && Math.abs(lr.right - m.k.r) <= 1 && Math.abs(lr.top - m.k.t) <= 1 && Math.abs(lr.bottom - m.k.b) <= 1, `${namn} (e, lista): länken ${lr.width.toFixed(0)}x${lr.height.toFixed(0)} täcker inte kortet (${(m.k.r - m.k.l).toFixed(0)}x${(m.k.b - m.k.t).toFixed(0)}) eller är lägre än 44 px.`);
        krav(m.over <= 0, `${namn} (e, lista): sidan flödar över ${m.over} px.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `html-oppna-lista-${vp.width}.png`) });
      } catch (e) {
        krav(false, `${namn} (e, lista): provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
    {
      const { page, context } = await oppna("bibliotekhtmloppna-detalj", vp);
      try {
        await page.waitForSelector("[data-bibliotek-ladda-ned]");
        await page.waitForSelector("[data-html-dokument-ruta]");
        await page.waitForTimeout(200);
        const m = await page.evaluate(() => {
          // 0.192.0 (#529): med rutan står Öppna i eget fönster i rutans verktygsrad, och filnamnet är text bredvid Ladda ned. Sedan 0.196.0 en ikonknapp (`DokumentKnapp`): namnet står i aria-label.
          const oppna = /** @type {HTMLElement} */ (document.querySelector("[data-html-dokument-fonster] a"));
          // ⛔ (0.228.0, cllp/lifehub.app#765) Ladda ned är en knapp som sparar byten, inte lagringens länk: ingen `href` och ingen `download`.
          const ladda = /** @type {HTMLElement} */ (document.querySelector("[data-bibliotek-ladda-ned]"));
          const filnamn = (document.querySelector("[data-bibliotek-filnamn]")?.textContent || "").trim();
          const or = oppna.getBoundingClientRect();
          const lr = ladda.getBoundingClientRect();
          return { o: { l: or.left, r: or.right, h: or.height, t: or.top, b: or.bottom, text: (oppna.getAttribute("aria-label") || oppna.textContent || "").replace(/\s+/g, " ").trim(), href: oppna.getAttribute("href"), target: oppna.getAttribute("target"), filnamn }, l: { l: lr.left, r: lr.right, h: lr.height, t: lr.top, b: lr.bottom, text: (ladda.textContent || "").trim(), tag: ladda.tagName, download: ladda.hasAttribute("download"), href: ladda.getAttribute("href") }, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, fonsterB: window.innerWidth, ruta: document.querySelectorAll("[data-html-dokument-ruta]").length };
        });
        matt.push(`${namn} (e, detalj): Öppna i eget fönster ${m.o.l.toFixed(0)}-${m.o.r.toFixed(0)}x${m.o.h.toFixed(0)}, Ladda ned ${m.l.l.toFixed(0)}-${m.l.r.toFixed(0)}x${m.l.h.toFixed(0)}`);
        krav(m.o.href === "/bibliotek/visa/p1?plats=cps-ab" && m.o.target === "_blank" && /Öppna i eget fönster/.test(m.o.text) && /kvartalsrapport-med-ett-langt-namn\.html/.test(m.o.filnamn) && m.l.text === "Ladda ned" && m.l.tag === "BUTTON" && !m.l.download && m.l.href === null && m.ruta === 1, `${namn} (e, detalj): Öppna i eget fönster ${JSON.stringify(m.o)} och Ladda ned ${JSON.stringify(m.l)}, rutor ${m.ruta}.`);
        krav(m.o.h >= knapp - 0.6 && m.l.h >= knapp - 0.6, `${namn} (e, detalj): träffytorna är ${Math.round(m.o.h)} och ${Math.round(m.l.h)} px, väntat minst ${knapp}.`);
        krav(m.o.l >= -0.5 && m.o.r <= m.fonsterB + 0.5 && m.l.l >= -0.5 && m.l.r <= m.fonsterB + 0.5 && m.over <= 0, `${namn} (e, detalj): Öppna i eget fönster ${m.o.l.toFixed(0)}-${m.o.r.toFixed(0)} och Ladda ned ${m.l.l.toFixed(0)}-${m.l.r.toFixed(0)} ska ligga inom fönstret på ${m.fonsterB}, och sidan flödar över ${m.over} px.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `html-oppna-detalj-${vp.width}.png`), fullPage: true });
      } catch (e) {
        krav(false, `${namn} (e, detalj): provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}

/**
 * Avsnitt 62 (0.192.0, cllp/ops-framework#529): ZOOMEN I HTML-RUTAN, vid 390 och 1280 px, i detaljen (`bibliotekhtmlzoom`) och i helfönstret (`bibliotekhtmlvy-bred`). CP 2026-11-06: "HTML-sidan är ofta för stor
 * och man behöver scrolla i vyn." och "Zoomen måste finnas med i förhandstitt." Dokumentet är 1800 px brett. jsdom kör ingen layout, så proven i `htmldokument-zoom.test.jsx` mäter beteendet och det här hur det LIGGER. Krav:
 *   (a) I förvalet (Anpassa till bredd) rullar rutan inte i sidled: dokumentets `scrollWidth` är högst dess `clientWidth`, mätt inne i rutan, och tabellens sista cell slutar inom rutan. Sidan flödar inte över.
 *   (b) Verktygsradens knappar (−, procenten, +, Spara som PDF, och i detaljen Öppna i eget fönster) är minst 44 px höga under 768 och 32 från, och ligger inom fönstret. Golv: fyra knappar i helfönstret, fem i detaljen.
 *   (c) Ctrl+hjul över rutan UTAN fokus ändrar inte procenten. Efter ett klick i dokumentet har rutan ramen (`data-html-fokus`), och Ctrl+hjul ändrar procenten.
 *   (d) Två fingrar i dokumentet (en `touchmove` i rutan, samma väg som telefonens nypning) ändrar procenten. Sandlådan är densamma.
 */
async function bibliotekHtmlZoom() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const knapp = vp.width < 768 ? 44 : 32;
    for (const [scen, var_, golv] of /** @type {const} */ ([["bibliotekhtmlzoom", "detalj", 5], ["bibliotekhtmlvy-bred", "helfönster", 4]])) {
      const namn = `html-zoom ${var_} ${vp.width}`;
      const { page, context } = await oppna(scen, vp);
      try {
        const rutaSel = var_ === "detalj" ? "[data-html-dokument-ruta]" : "[data-html-vy-ruta]";
        await page.waitForSelector(rutaSel);
        await page.waitForSelector("[data-html-zoom-procent]");
        // Måttet kommer när dokumentet laddats: vänta tills procenten lämnat 100.
        await page.waitForFunction(() => !/^100\s?%$/.test((document.querySelector("[data-html-zoom-procent]")?.textContent || "").replace(/\u00a0/g, " ").trim()), null, { timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(300);
        const handtag = await page.$(rutaSel);
        const ram = await handtag?.contentFrame();
        if (!ram) throw new Error("rutans ram gick inte att nå");
        const inne = await ram.evaluate(() => {
          const r = document.documentElement;
          const cell = /** @type {HTMLElement} */ (document.querySelector("[data-sista]"));
          return { sw: r.scrollWidth, cw: r.clientWidth, zoom: r.style.zoom, cellH: cell ? cell.getBoundingClientRect().right : -1, iw: window.innerWidth };
        });
        const ute = await page.evaluate((sel) => {
          const ruta = /** @type {HTMLElement} */ (document.querySelector(sel));
          const rr = ruta.getBoundingClientRect();
          const procent = (document.querySelector("[data-html-zoom-procent]")?.textContent || "").replace(/\u00a0/g, " ").trim();
          const knappar = [...document.querySelectorAll("[data-html-zoom] button, [data-html-dokument-verktyg] button, [data-html-dokument-verktyg] a, [data-html-vy-rad] button")].filter((b, i, a) => a.indexOf(b) === i && /** @type {HTMLElement} */ (b).offsetParent !== null);
          return { rutaB: rr.width, procent, anpassad: Boolean(document.querySelector("[data-html-zoom-anpassad]")), knappar: knappar.map((b) => { const r = b.getBoundingClientRect(); return { text: (b.getAttribute("aria-label") || b.textContent || "").replace(/\s+/g, " ").trim(), h: r.height, l: r.left, r: r.right }; }), over: document.documentElement.scrollWidth - document.documentElement.clientWidth, fonsterB: window.innerWidth };
        }, rutaSel);
        matt.push(`${namn}: rutan ${ute.rutaB.toFixed(0)} px, procent ${ute.procent}, zoom ${inne.zoom}, inne scrollWidth ${inne.sw} clientWidth ${inne.cw}, sista cellen slutar ${inne.cellH.toFixed(0)}, knappar ${ute.knappar.map((k) => `${k.text.slice(0, 18)} ${Math.round(k.h)}`).join(", ")}`);
        krav(ute.anpassad && inne.sw <= inne.cw + 1, `${namn} (a): rutan rullar i sidled i förvalet: scrollWidth ${inne.sw}, clientWidth ${inne.cw}, zoom ${inne.zoom}, procent ${ute.procent}, anpassad ${ute.anpassad}.`);
        krav(inne.cellH > 0 && inne.cellH <= inne.iw + 1, `${namn} (a): tabellens sista cell slutar ${inne.cellH.toFixed(0)}, rutans bredd inne ${inne.iw}.`);
        krav(ute.over <= 0, `${namn} (a): sidan flödar över ${ute.over} px.`);
        krav(ute.knappar.length >= golv, `${namn} (b): ${ute.knappar.length} knappar i verktygsraden, väntat minst ${golv}.`);
        for (const k of ute.knappar) krav(k.h >= knapp - 0.6 && k.l >= -0.5 && k.r <= ute.fonsterB + 0.5, `${namn} (b): "${k.text}" är ${Math.round(k.h)} px hög (väntat minst ${knapp}) och ligger ${k.l.toFixed(0)}-${k.r.toFixed(0)} i fönstret på ${ute.fonsterB}.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `html-zoom-${var_ === "detalj" ? "detalj" : "vy"}-${vp.width}.png`), fullPage: var_ === "detalj" });
        // (c) Ctrl+hjul utan fokus, sedan med.
        const box = await handtag?.boundingBox();
        if (!box) throw new Error("rutan har ingen yta");
        const procentNu = () => page.evaluate(() => (document.querySelector("[data-html-zoom-procent]")?.textContent || "").replace(/\u00a0/g, " ").trim());
        await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 120));
        const fore = await procentNu();
        await page.keyboard.down("Control");
        await page.mouse.wheel(0, -100);
        await page.keyboard.up("Control");
        await page.waitForTimeout(250);
        const utan = await procentNu();
        const ramUtan = await page.evaluate((sel) => document.querySelector(sel)?.hasAttribute("data-html-fokus"), rutaSel);
        await page.mouse.click(box.x + box.width / 2, box.y + Math.min(box.height / 2, 120));
        await page.waitForTimeout(250);
        const ramMed = await page.evaluate((sel) => document.querySelector(sel)?.hasAttribute("data-html-fokus"), rutaSel);
        await page.keyboard.down("Control");
        await page.mouse.wheel(0, -100);
        await page.keyboard.up("Control");
        await page.waitForTimeout(250);
        const med = await procentNu();
        matt.push(`${namn} (c): procent ${fore}, efter Ctrl+hjul utan fokus ${utan} (ram ${ramUtan ? "ja" : "nej"}), med fokus ${med} (ram ${ramMed ? "ja" : "nej"})`);
        krav(utan === fore && !ramUtan, `${namn} (c): Ctrl+hjul utan fokus ändrade procenten från ${fore} till ${utan}, eller ramen stod redan (${ramUtan}).`);
        krav(ramMed && med !== utan, `${namn} (c): efter ett klick i dokumentet: ram ${ramMed}, procenten ${utan} blev ${med} efter Ctrl+hjul.`);
        // (d) Nypning med två fingrar, i den ruta som faktiskt ritades. jsdom kan inte lägga ut det här. Sandlådan läses om, så en ändring av den syns här också.
        const nyp = await ram.evaluate(() => {
          const mal = document.body || document.documentElement;
          const peka = (/** @type {number} */ id, /** @type {number} */ x) => new Touch({ identifier: id, target: mal, clientX: x, clientY: 30, pageX: x, pageY: 30, screenX: x, screenY: 30, radiusX: 1, radiusY: 1, rotationAngle: 0, force: 1 });
          const skicka = (/** @type {string} */ typ, /** @type {number} */ x1, /** @type {number} */ x2) => {
            const touches = [peka(1, x1), peka(2, x2)];
            const ev = new TouchEvent(typ, { bubbles: true, cancelable: true, touches, targetTouches: touches, changedTouches: touches });
            window.dispatchEvent(ev);
            return ev.defaultPrevented;
          };
          skicka("touchstart", 20, 140);
          return skicka("touchmove", 20, 154);
        });
        await page.waitForTimeout(100);
        const efterNyp = await procentNu();
        const sand = await page.evaluate((sel) => document.querySelector(sel)?.getAttribute("sandbox") ?? "", rutaSel);
        matt.push(`${namn} (d): nypning stoppade händelsen ${nyp ? "ja" : "nej"}, procent ${med} blev ${efterNyp}, sandbox ${sand}`);
        krav(nyp && efterNyp !== med && sand === "allow-scripts allow-modals", `${namn} (d): två fingrar från ${med} till ${efterNyp}, händelsen stoppad ${nyp}, sandbox "${sand}". Väntat en annan procent, stoppad nypning och sandbox allow-scripts allow-modals.`);
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}

/**
 * Avsnitt 59 (0.158.0): VERSIONSRADEN FÖR ETT HTML-DOKUMENT I BIBLIOTEKETS DETALJ, vid 390 och 1280 px i riktig CSS. Scenen `bibliotekhtmlversioner` (skalyta-entry.jsx) är ett HTML-dokument på
 * version 3 med stubbar som svarar som `createHtmlDokumentService`. jsdom kör ingen CSS, så proven i `htmldokument-versioner.test.jsx` mäter beteendet och det här hur raden LIGGER. Krav:
 *   (a) Raden "Versioner" ligger inom fönstret med en träffyta på minst 44 px, och säger "Version 3" utan att listan är hämtad (inget anrop än).
 *   (b) Utfälld: tre rader, varje inom raden och fönstret, med knapparna Öppna och Återställ på version 2 och 1 (fyra knappar, 44 px under 768 och 32 från), ingen på den nuvarande.
 *       Texten ("Kim, ...") är inte klippt. Golv: tre rader och fyra knappar.
 *   (c) Öppna version 2: den avspärrade rutan (`sandbox="allow-scripts allow-modals"`) fyller kolumnen i bredd, är minst 200 px hög, och sidan flödar inte över i sidled.
 *   (d) Återställ medan anropet väntar: knappen upptagen (`aria-busy`) med snurra och "Återställer…", inte smalare än före (verbet är längre än etiketten) och inom fönstret, den andra Återställ spärrad; när det släpps står "återställd" och knappen är fri.
 *   (e) En konflikt: meningen och Läs om ligger inom fönstret, knappen är minst så hög som övriga, och sidan flödar inte över.
 *   (f) Uppladdningsraden "Ladda upp ny version" ligger inom fönstret.
 *   (g) (0.159.0) Raden hämtas först när detaljen ritas. Medan koden kommer står en tom ruta, och den är lika bred, lika hög och på samma ställe som den hopfällda raden (högst 0,5 px), så att innehållet
 *       under inte hoppar. Golv: rutan måste ha setts. Röd mot 0.158.0:s statiska import (ingen ruta), grön med den lata.
 */
/**
 * 61 (0.191.0, cllp/lifehub.app#663): tråden på en post i Biblioteket, 390 och 1280 px.
 * (a) tråden ligger under innehållet, inom fönstret, och sidan flödar inte över i sidled;
 * (b) varje kommentar ligger inom tråden och är inte klippt, också den med en lång adress utan blanksteg (golv: tre rader);
 * (c) fältet och knappen Kommentera ligger inom tråden, och knappen har en träffyta på minst 44 px på telefon och 32 på dator;
 * (d) tråden står efter innehållet och taggarna, inte före.
 */
async function bibliotekKommentarer() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `kommentarer ${vp.width}`;
    const knapp = vp.width < 768 ? 44 : 32;
    const { page, context } = await oppna("bibliotekkommentarer", vp);
    try {
      await page.waitForSelector("[data-bibliotek-kommentarer], [data-saknas]");
      krav(!(await page.$("[data-saknas]")), `${namn}: BibliotekKommentarer saknas i den byggda versionen.`);
      await page.waitForSelector("[data-bibliotek-kommentar]");
      const m = await page.evaluate(() => {
        const t = /** @type {HTMLElement} */ (document.querySelector("[data-bibliotek-kommentarer]"));
        const tr = t.getBoundingClientRect();
        const innehall = /** @type {HTMLElement | null} */ (document.querySelector("[data-bibliotek-detalj]"));
        const knappen = [...t.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Kommentera");
        const falt = t.querySelector("textarea");
        const lasning = document.querySelector("[data-bibliotek-detalj] .text-etikett, [data-bibliotek-detalj] article, [data-bibliotek-detalj] p");
        return {
          sektion: { l: tr.left, r: tr.right, top: tr.top },
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          rader: [...t.querySelectorAll("[data-bibliotek-kommentar]")].map((li) => {
            const r = li.getBoundingClientRect();
            return { id: li.getAttribute("data-bibliotek-kommentar"), l: r.left, r: r.right, klippt: li.scrollWidth > li.clientWidth + 1 };
          }),
          knapp: knappen ? { h: knappen.getBoundingClientRect().height, l: knappen.getBoundingClientRect().left, r: knappen.getBoundingClientRect().right } : null,
          falt: falt ? { l: falt.getBoundingClientRect().left, r: falt.getBoundingClientRect().right } : null,
          efterInnehall: Boolean(innehall && lasning && lasning.getBoundingClientRect().top < tr.top),
          fonsterB: window.innerWidth,
        };
      });
      matt.push(`${namn}: tråden ${m.sektion.l.toFixed(0)}-${m.sektion.r.toFixed(0)}, ${m.rader.length} rader, knappen ${m.knapp ? m.knapp.h.toFixed(0) : "saknas"} px, överflöd ${m.over}`);
      // (a)
      krav(m.sektion.l >= -0.5 && m.sektion.r <= m.fonsterB + 0.5 && m.over <= 0, `${namn} (a): tråden ligger ${m.sektion.l.toFixed(0)}-${m.sektion.r.toFixed(0)} i ett fönster på ${m.fonsterB}, och sidan flödar över ${m.over} px; väntat inom fönstret och inget överflöd.`);
      // (b)
      krav(m.rader.length === 3, `${namn} (b): ${m.rader.length} kommentarer, väntat 3 (golv).`);
      krav(m.rader.every((r) => r.l >= m.sektion.l - 0.5 && r.r <= m.sektion.r + 0.5 && !r.klippt), `${namn} (b): raderna ${JSON.stringify(m.rader)}, väntat inom tråden och inte klippta.`);
      // (c)
      krav(!!m.knapp && !!m.falt, `${namn} (c): knappen Kommentera eller fältet saknas.`);
      if (m.knapp && m.falt) {
        krav(m.knapp.h >= knapp - 0.6 && m.knapp.l >= m.sektion.l - 0.5 && m.knapp.r <= m.sektion.r + 0.5, `${namn} (c): knappen är ${m.knapp.h.toFixed(0)} px hög vid ${m.knapp.l.toFixed(0)}-${m.knapp.r.toFixed(0)}, väntat minst ${knapp} och inom tråden.`);
        krav(m.falt.l >= m.sektion.l - 0.5 && m.falt.r <= m.sektion.r + 0.5, `${namn} (c): fältet ligger ${m.falt.l.toFixed(0)}-${m.falt.r.toFixed(0)}, väntat inom tråden.`);
      }
      // (d)
      krav(m.efterInnehall, `${namn} (d): tråden står inte efter postens innehåll.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kommentarer-${vp.width}.png`), fullPage: true });
    } finally {
      await context.close();
    }
  }
}

async function bibliotekHtmlVersioner() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `html-versioner ${vp.width}`;
    const knapp = vp.width < 768 ? 44 : 32;
    const over = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    // (g): raden hämtas först när detaljen ritas (0.159.0), och medan koden kommer står en tom ruta. En iakttagare skriver ner rutans mått i samma stund den hamnar i sidan, före raden.
    const { page, context } = await oppna("bibliotekhtmlversioner", vp, standardtema, 1, null, 0, { init: HTMLVERSIONER_VANTAR_INIT });
    try {
      await page.waitForSelector("[data-html-versioner]");
      krav(!(await page.$('[data-saknas="OpsBibliotek"]')), `${namn}: OpsBibliotek saknas i den byggda versionen.`);
      // (a)
      const a = await page.evaluate(() => {
        const rad = /** @type {HTMLElement} */ (document.querySelector("[data-html-versioner]"));
        const sum = /** @type {HTMLElement} */ (rad.querySelector("summary"));
        const r = rad.getBoundingClientRect();
        return { l: r.left, r: r.right, h: sum.getBoundingClientRect().height, nu: (rad.querySelector("[data-html-versioner-nu]")?.textContent || "").trim(), anrop: /** @type {any} */ (window).__versionsAnrop.length, fonsterB: window.innerWidth };
      });
      matt.push(`${namn} (a): raden ${a.l.toFixed(0)}-${a.r.toFixed(0)}, träffyta ${a.h.toFixed(0)}, "${a.nu}", anrop ${a.anrop}`);
      krav(a.l >= -0.5 && a.r <= a.fonsterB + 0.5 && a.h >= 44, `${namn} (a): raden ligger ${a.l.toFixed(0)}-${a.r.toFixed(0)} i ett fönster på ${a.fonsterB} med träffytan ${a.h.toFixed(0)} px, väntat inom fönstret och minst 44.`);
      krav(a.nu === "Version 3" && a.anrop === 0, `${namn} (a): raden säger "${a.nu}" efter ${a.anrop} anrop, väntat "Version 3" och inget anrop innan den fälls ut.`);
      // (g)
      const g = await page.evaluate(() => {
        const rad = /** @type {HTMLElement} */ (document.querySelector("[data-html-versioner]"));
        const r = rad.getBoundingClientRect();
        return { vantan: /** @type {any} */ (window).__versionerVantan, rad: { h: r.height, w: r.width, l: r.left, antalVantar: document.querySelectorAll("[data-html-versioner-vantar]").length } };
      });
      matt.push(`${namn} (g): väntrutan ${g.vantan ? `${g.vantan.w.toFixed(1)}x${g.vantan.h.toFixed(1)}` : "sågs inte"}, raden ${g.rad.w.toFixed(1)}x${g.rad.h.toFixed(1)}`);
      krav(!!g.vantan, `${namn} (g): väntrutan sågs aldrig (golv: iakttagaren såg ingenting, så "lika hög" är inte mätt). Importen kan ha blivit statisk igen.`);
      krav(!!g.vantan && Math.abs(g.vantan.h - g.rad.h) <= 0.5 && Math.abs(g.vantan.w - g.rad.w) <= 0.5 && Math.abs(g.vantan.l - g.rad.l) <= 0.5, `${namn} (g): väntrutan är ${g.vantan ? `${g.vantan.w.toFixed(1)}x${g.vantan.h.toFixed(1)} vid ${g.vantan.l.toFixed(1)}` : "okänd"} och den hopfällda raden ${g.rad.w.toFixed(1)}x${g.rad.h.toFixed(1)} vid ${g.rad.l.toFixed(1)}, väntat samma mått (högst 0,5 px): annars hoppar innehållet under när raden kommer.`);
      krav(g.rad.antalVantar === 0, `${namn} (g): ${g.rad.antalVantar} väntrutor kvar när raden är ritad, väntat 0.`);
      await page.click("[data-html-versioner] summary");
      await page.waitForSelector("[data-html-versioner-lista]");
      // (b)
      const b = await page.evaluate(() => {
        const rad = /** @type {HTMLElement} */ (document.querySelector("[data-html-versioner]"));
        const rr = rad.getBoundingClientRect();
        return [...rad.querySelectorAll("[data-html-version]")].map((li) => {
          const lr = li.getBoundingClientRect();
          return {
            nr: li.getAttribute("data-html-version"),
            inom: lr.left >= rr.left - 0.5 && lr.right <= rr.right + 0.5 && lr.right <= window.innerWidth + 0.5,
            klippt: li.scrollWidth > li.clientWidth + 1,
            text: (li.textContent || "").replace(/\s+/g, " ").trim(),
            knappar: [...li.querySelectorAll("button")].map((x) => ({ namn: x.getAttribute("aria-label"), h: x.getBoundingClientRect().height, r: x.getBoundingClientRect().right, l: x.getBoundingClientRect().left })),
          };
        });
      });
      const knappar = b.flatMap((x) => x.knappar);
      matt.push(`${namn} (b): ${JSON.stringify(b.map((x) => ({ nr: x.nr, knappar: x.knappar.map((k) => Math.round(k.h)) })))}`);
      krav(b.length === 3 && knappar.length === 4, `${namn} (b): ${b.length} rader och ${knappar.length} knappar, väntat 3 och 4 (golv).`);
      krav(b.every((x) => x.inom && !x.klippt), `${namn} (b): raderna ${b.map((x) => `${x.nr}:${x.inom ? "inom" : "utanför"}${x.klippt ? " klippt" : ""}`).join(" ")}, väntat inom raden och fönstret och inte klippta.`);
      krav(knappar.every((k) => k.h >= knapp - 0.6 && k.l >= -0.5 && k.r <= vp.width + 0.5), `${namn} (b): knapparna ${JSON.stringify(knappar.map((k) => `${k.namn} ${Math.round(k.h)}`))}, väntat minst ${knapp} px höga och inom fönstret.`);
      krav(b[0] && b[0].knappar.length === 0 && /Nuvarande/.test(b[0].text) && /Anna Berg via Byggagent/.test(b[0].text), `${namn} (b): version 3 säger ${JSON.stringify(b[0] && b[0].text)}, väntat märket Nuvarande, "Anna Berg via Byggagent" och inga knappar.`);
      krav((await over(page)) <= 0, `${namn} (b): sidan flödar över i sidled med listan utfälld.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `html-versioner-lista-${vp.width}.png`), fullPage: true });
      // (c)
      await page.click('button[aria-label="Öppna version 2"]');
      await page.waitForSelector("[data-html-versioner-oppen] iframe");
      await page.waitForTimeout(200);
      const c = await page.evaluate(() => {
        const ruta = /** @type {HTMLElement} */ (document.querySelector("[data-html-versioner-oppen] iframe"));
        const kol = /** @type {HTMLElement} */ (document.querySelector("[data-html-versioner-oppen]"));
        const rr = ruta.getBoundingClientRect();
        const kr = kol.getBoundingClientRect();
        return { w: rr.width, h: rr.height, kw: kr.width, l: rr.left, r: rr.right, sandbox: ruta.getAttribute("sandbox"), kr: kr.right, rubrik: (kol.querySelector("p")?.textContent || "").trim() };
      });
      matt.push(`${namn} (c): rutan ${c.w.toFixed(0)}x${c.h.toFixed(0)} i en kolumn på ${c.kw.toFixed(0)}, sandbox "${c.sandbox}"`);
      krav(c.sandbox === "allow-scripts allow-modals", `${namn} (c): sandbox är "${c.sandbox}", väntat "allow-scripts allow-modals".`);
      krav(Math.abs(c.w - c.kw) <= 1 && c.r <= vp.width + 0.5 && c.h >= 200, `${namn} (c): rutan är ${c.w.toFixed(0)}x${c.h.toFixed(0)} i en kolumn på ${c.kw.toFixed(0)}, väntat full bredd inom fönstret och minst 200 px hög.`);
      krav(c.rubrik === "Du tittar på version 2, inte den nuvarande.", `${namn} (c): rubriken säger ${JSON.stringify(c.rubrik)}.`);
      krav((await over(page)) <= 0, `${namn} (c): sidan flödar över i sidled med en äldre version öppen.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `html-versioner-oppen-${vp.width}.png`), fullPage: true });
      // (d)
      await page.evaluate(() => { /** @type {any} */ (window).__versionsHall = true; });
      const fore = await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('button[aria-label="Återställ version 1"]')).getBoundingClientRect().width);
      await page.click('button[aria-label="Återställ version 1"]');
      await page.waitForSelector('button[aria-label="Återställ version 1"][aria-busy="true"]', { timeout: 3000 });
      const d = await page.evaluate(() => {
        const k = /** @type {HTMLButtonElement} */ (document.querySelector('button[aria-label="Återställ version 1"]'));
        const andra = /** @type {HTMLButtonElement} */ (document.querySelector('button[aria-label="Återställ version 2"]'));
        return { busy: k.getAttribute("aria-busy") === "true", snurra: !!k.querySelector("svg"), text: (k.textContent || "").trim(), bredd: k.getBoundingClientRect().width, hoger: k.getBoundingClientRect().right, andraSparrad: andra.disabled };
      });
      matt.push(`${namn} (d): ${JSON.stringify(d)}, före ${fore.toFixed(1)}`);
      krav(d.busy && d.snurra && /Återställer…/.test(d.text) && d.andraSparrad, `${namn} (d): upptagen ${d.busy}, snurra ${d.snurra}, text ${JSON.stringify(d.text)}, den andra spärrad ${d.andraSparrad}, väntat sant, sant, "Återställer…" och sant.`);
      // ⛔ Verbet i pågående form ("Återställer…") är längre än etiketten ("Återställ"), och OpsButton gör knappen lika bred som den bredaste av dem (0.141.0): den växer EN gång när den börjar vänta, inte flera. Krävs: inte smalare än före, och inom fönstret.
      krav(d.bredd >= fore - 0.5 && d.bredd <= fore + 80 && d.hoger <= vp.width + 0.5, `${namn} (d): knappen är ${d.bredd.toFixed(1)} px bred medan den väntar och var ${fore.toFixed(1)} före och slutar ${d.hoger.toFixed(0)}, väntat inte smalare, högst 80 px bredare och inom fönstret.`);
      await page.evaluate(() => /** @type {any} */ (window).__versionsSlapp());
      await page.waitForSelector("[data-html-versioner-besked]");
      const d2 = await page.evaluate(() => ({ besked: (document.querySelector("[data-html-versioner-besked]")?.textContent || "").trim(), busy: !!document.querySelector('[data-html-versioner] button[aria-busy="true"]'), anrop: /** @type {any} */ (window).__versionsAnrop.filter((/** @type {string} */ x) => x.startsWith("aterstall")) }));
      krav(d2.besked === "Version 1 är återställd som version 4." && !d2.busy && d2.anrop.length === 1 && d2.anrop[0] === "aterstall:1:3", `${namn} (d): efter släppet ${JSON.stringify(d2)}, väntat beskedet "Version 1 är återställd som version 4.", ingen upptagen knapp och ett anrop aterstall:1:3.`);
      // (e)
      await page.evaluate(() => { /** @type {any} */ (window).__versionsHall = false; /** @type {any} */ (window).__versionsKonflikt = true; });
      await page.click('button[aria-label="Återställ version 2"]');
      await page.waitForSelector("[data-html-versioner-konflikt]");
      const e = await page.evaluate(() => {
        const k = /** @type {HTMLElement} */ (document.querySelector("[data-html-versioner-konflikt]"));
        const kn = /** @type {HTMLElement} */ (k.querySelector("button"));
        const kr = k.getBoundingClientRect();
        const nr = kn.getBoundingClientRect();
        return { text: (k.querySelector("p")?.textContent || "").trim(), l: kr.left, r: kr.right, knappH: nr.height, knappText: (kn.textContent || "").trim(), knappR: nr.right };
      });
      matt.push(`${namn} (e): konflikt ${e.l.toFixed(0)}-${e.r.toFixed(0)}, knapp ${e.knappH.toFixed(0)}`);
      krav(/^Någon annan hann före/.test(e.text) && e.knappText === "Läs om", `${namn} (e): meningen säger ${JSON.stringify(e.text)} och knappen ${JSON.stringify(e.knappText)}.`);
      krav(e.l >= -0.5 && e.r <= vp.width + 0.5 && e.knappR <= vp.width + 0.5 && e.knappH >= knapp - 0.6, `${namn} (e): konflikten ligger ${e.l.toFixed(0)}-${e.r.toFixed(0)} och knappen ${e.knappH.toFixed(0)} px hög, väntat inom fönstret och minst ${knapp}.`);
      krav((await over(page)) <= 0, `${namn} (e): sidan flödar över i sidled med konflikten synlig.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `html-versioner-konflikt-${vp.width}.png`), fullPage: true });
      // (f)
      const f = await page.evaluate(() => {
        const ny = /** @type {HTMLElement} */ (document.querySelector("[data-html-versioner-ny]"));
        const k = /** @type {HTMLElement} */ (ny.querySelector("button"));
        const r = k.getBoundingClientRect();
        return { text: (k.textContent || "").trim(), l: r.left, r: r.right, h: r.height };
      });
      krav(f.text === "Ladda upp ny version" && f.l >= -0.5 && f.r <= vp.width + 0.5 && f.h >= knapp - 0.6, `${namn} (f): uppladdningsknappen ${JSON.stringify(f)}, väntat "Ladda upp ny version" inom fönstret och minst ${knapp} px hög.`);
    } catch (err) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}

/**
 * Avsnitt 58 (0.154.0, cllp/lifehub.app#485): DELA EN EGEN KALENDER, BARA LÄSNING, vid 390 och 1280 px i riktig CSS. Scenerna `kalenderdelning` (ägarens Hantera kalendrar
 * med `delning`) och `kalenderdelning-mottagare` (Bos kalender med Annas delade Barnveckor). Krav, varje del för sig:
 *   (a) Varje egen kalender har fem knappar (Flytta upp, Flytta ned, Dela, Redigera, Arkivera) på 44 px under 768 och 32 från, inom kortet, och namnet får minst
 *       64 px (golv: två rader). Raden för Barnveckor säger "Förvald · Delas med 1".
 *   (b) Dela öppnar dialogen "Dela Barnveckor" helt inom fönstret: listan "Delas med" med Bo Lind och Sluta dela (44 px under 768), Dela med Familjen, väljaren och
 *       Dela (avstängd utan val).
 *   (c) Dela med Familjen medan anropet väntar: knappen upptagen (`aria-busy`), med snurra och "Delar…"; när det släpps står Familjen i listan och knappen är borta.
 *   (d) Dela med Cecilia Holm: tre rader, och raden i Hantera kalendrar säger "Delas med 3".
 *   (e) Sluta dela med Bo Lind: två rader kvar, Bo står inte längre i listan.
 *   (f) Ingen sidled-överflödning, med dialogen stängd och öppen.
 *   (g) Mottagaren: listan Kalendrar har sektionen "Delade med mig" med Barnveckor och märket "Delad av Anna Berg. Bara läsning"; växeln är på; att slå av den
 *       ändrar dagen 2026-10-12 och att slå på den igen ger tillbaka samma dag. Ingen överflödning.
 */
async function kalenderdelning() {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const namn = `kalenderdelning ${vp.width}`;
    const telefon = vp.width < 768;
    const knapp = telefon ? 44 : 32;
    const over = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const { page, context } = await oppna("kalenderdelning", vp);
    try {
      await page.waitForSelector('[data-kalendersektion="mina"]');
      krav(!(await page.$('[data-saknas="KalenderDelning"]')), `${namn}: KalenderDelning saknas i den byggda versionen.`);
      // (a)
      const a = await page.evaluate(() => {
        const kort = /** @type {HTMLElement} */ (document.querySelector('[data-kalendersektion="mina"]'));
        const kr = kort.getBoundingClientRect();
        return [...kort.querySelectorAll("li[data-kalenderrad]")].map((rad) => {
          const rr = rad.getBoundingClientRect();
          const namnEl = /** @type {HTMLElement | null} */ (rad.querySelector(".truncate"));
          return {
            id: rad.getAttribute("data-kalenderrad"),
            namnBredd: namnEl ? namnEl.getBoundingClientRect().width : 0,
            marke: (rad.querySelector("[data-kalenderrad-marke]")?.textContent || "").trim(),
            knappar: [...rad.querySelectorAll("button")].map((b) => ({ namn: b.getAttribute("aria-label"), h: b.getBoundingClientRect().height, hoger: b.getBoundingClientRect().right })),
            inom: rr.right <= kr.right + 0.5 && rr.left >= kr.left - 0.5,
          };
        });
      });
      matt.push(`${namn} (a): rader ${JSON.stringify(a.map((r) => ({ id: r.id, namn: Math.round(r.namnBredd), marke: r.marke, knappar: r.knappar.map((k) => Math.round(k.h)) })))}`);
      krav(a.length >= 2, `${namn} (a): ${a.length} egna kalendrar i kortet, väntat minst 2 (golv).`);
      krav(a.every((r) => r.knappar.length === 5 && r.knappar.some((k) => /^Dela /.test(k.namn || "")) && r.knappar.every((k) => Math.abs(k.h - knapp) < 0.6)), `${namn} (a): knapparna ${JSON.stringify(a.map((r) => r.knappar.map((k) => `${k.namn} ${Math.round(k.h)}`)))}, väntat fem per rad med Dela, ${knapp} px.`);
      krav(a.every((r) => r.inom && r.namnBredd >= 64), `${namn} (a): namnen får ${JSON.stringify(a.map((r) => Math.round(r.namnBredd)))} px och raderna ${a.every((r) => r.inom) ? "ligger" : "ligger inte"} inom kortet, väntat minst 64 px och inom.`);
      krav(a[0] && a[0].marke === "Förvald · Delas med 1", `${namn} (a): Barnveckor säger ${JSON.stringify(a[0] && a[0].marke)}, väntat "Förvald · Delas med 1".`);
      krav((await over(page)) <= 0, `${namn} (f): sidan flödar över i sidled med dialogen stängd.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalenderdelning-hantera-${vp.width}.png`), fullPage: true });

      // (b)
      await page.getByRole("button", { name: "Dela Barnveckor" }).click();
      const dialog = page.getByRole("dialog", { name: "Dela Barnveckor" });
      await dialog.waitFor();
      await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null))), new Promise((r) => setTimeout(r, 1000))]));
      const lasDialog = () =>
        page.evaluate(() => {
          const d = /** @type {HTMLElement} */ (document.querySelector('[role="dialog"]'));
          const r = d.getBoundingClientRect();
          const knappar = [...d.querySelectorAll("button")];
          const slutaDela = knappar.filter((b) => (b.textContent || "").trim() === "Sluta dela").map((b) => b.getBoundingClientRect().height);
          const dela = knappar.find((b) => (b.textContent || "").trim() === "Dela");
          return {
            inom: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5,
            bredd: Math.round(r.width),
            rader: [...d.querySelectorAll("[data-kalenderdelning-rad]")].map((x) => (x.querySelector(".truncate")?.textContent || "").trim()),
            slutaDela,
            gruppknapp: knappar.map((b) => (b.textContent || "").trim()).find((t) => /^Dela med /.test(t)) || null,
            delaAv: dela ? /** @type {HTMLButtonElement} */ (dela).disabled : null,
            valjare: !!d.querySelector('[role="combobox"]'),
            over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
      const b = await lasDialog();
      matt.push(`${namn} (b): ${JSON.stringify(b)}`);
      krav(b.inom && b.over <= 0, `${namn} (b, f): dialogen ${b.inom ? "är" : "är inte"} inom fönstret (bredd ${b.bredd}), överflödning ${b.over} px.`);
      krav(JSON.stringify(b.rader) === JSON.stringify(["Bo Lind"]) && b.slutaDela.length === 1 && b.slutaDela.every((h) => h >= knapp - 0.6), `${namn} (b): listan ${JSON.stringify(b.rader)}, Sluta dela ${JSON.stringify(b.slutaDela)} px, väntat Bo Lind och en Sluta dela på minst ${knapp} px.`);
      krav(b.gruppknapp === "Dela med Familjen" && b.valjare && b.delaAv === true, `${namn} (b): gruppknappen ${JSON.stringify(b.gruppknapp)}, väljaren ${b.valjare}, Dela avstängd ${b.delaAv}. Väntat "Dela med Familjen", en väljare och Dela avstängd utan val.`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalenderdelning-dialog-${vp.width}.png`) });

      // (c) väntan på Dela med Familjen
      await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        w.__delat.length = 0;
        w.__delaHall = true;
      });
      await dialog.getByRole("button", { name: "Dela med Familjen" }).click();
      await page.waitForSelector('[role="dialog"] button[aria-busy="true"]', { timeout: 3000 });
      const c = await page.evaluate(() => {
        const knapp_ = [...document.querySelectorAll('[role="dialog"] button')].find((x) => x.getAttribute("aria-busy") === "true");
        return { text: knapp_ ? (knapp_.textContent || "").trim() : null, snurra: !!(knapp_ && knapp_.querySelector("svg")), spard: !!(knapp_ && /** @type {HTMLButtonElement} */ (knapp_).disabled) };
      });
      await page.evaluate(() => /** @type {any} */ (window).__delaSlapp());
      await page.waitForFunction(() => document.querySelectorAll("[data-kalenderdelning-rad]").length === 2, null, { timeout: 3000 });
      const c2 = await lasDialog();
      const anrop = await page.evaluate(() => JSON.stringify(/** @type {any} */ (window).__delat));
      matt.push(`${namn} (c): medan anropet väntar ${JSON.stringify(c)}, efter ${JSON.stringify(c2.rader)}, anrop ${anrop}`);
      krav(c.snurra && c.spard && /Delar…/.test(c.text || ""), `${namn} (c): knappen medan anropet väntar ${JSON.stringify(c)}, väntat snurra, spärrad och "Delar…".`);
      krav(anrop === JSON.stringify([{ slag: "dela", kalenderId: "barnveckor", mottagare: { grupp: "familjen" } }]) && c2.rader[0] === "Familjen" && c2.gruppknapp === null, `${namn} (c): anropen ${anrop}, listan ${JSON.stringify(c2.rader)}, gruppknappen ${JSON.stringify(c2.gruppknapp)}. Väntat ett anrop med gruppen, Familjen först och ingen gruppknapp.`);

      // (d) en person till
      await dialog.getByRole("combobox").click();
      await page.getByRole("option", { name: "Cecilia Holm" }).click();
      await dialog.getByRole("button", { name: "Dela", exact: true }).click();
      await page.waitForFunction(() => document.querySelectorAll("[data-kalenderdelning-rad]").length === 3, null, { timeout: 3000 });
      const d = await lasDialog();
      const marke = await page.evaluate(() => (document.querySelector('li[data-kalenderrad="barnveckor"] [data-kalenderrad-marke]')?.textContent || "").trim());
      matt.push(`${namn} (d): ${JSON.stringify(d.rader)}, raden "${marke}"`);
      krav(JSON.stringify(d.rader) === JSON.stringify(["Familjen", "Bo Lind", "Cecilia Holm"]) && marke === "Förvald · Delas med 3" && d.over <= 0, `${namn} (d): listan ${JSON.stringify(d.rader)}, raden ${JSON.stringify(marke)}, överflödning ${d.over}. Väntat Familjen, Bo Lind, Cecilia Holm och "Förvald · Delas med 3".`);
      if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `kalenderdelning-dialog-delad-${vp.width}.png`) });

      // (e) sluta dela med Bo
      await dialog.getByRole("button", { name: "Sluta dela med Bo Lind" }).click();
      await page.waitForFunction(() => document.querySelectorAll("[data-kalenderdelning-rad]").length === 2, null, { timeout: 3000 });
      const e = await lasDialog();
      krav(JSON.stringify(e.rader) === JSON.stringify(["Familjen", "Cecilia Holm"]), `${namn} (e): efter Sluta dela med Bo Lind står ${JSON.stringify(e.rader)}, väntat Familjen och Cecilia Holm.`);
    } catch (err) {
      krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
    }
    await context.close();

    // (g) mottagaren
    const m = await oppna("kalenderdelning-mottagare", vp);
    let steg = "start";
    try {
      krav(!(await m.page.$("[data-saknas]")), `${namn} mottagaren: deladeKalendrar saknas i den byggda versionen.`);
      const dag = () => m.page.evaluate(() => document.querySelector('[data-cal-day="2026-10-12"]')?.getAttribute("aria-label") || "");
      const fore = await dag();
      steg = "öppna listan";
      await m.page.getByRole("button", { name: /^Kalendrar: / }).click();
      const lista = m.page.getByRole("dialog", { name: "Kalendrar" });
      await lista.waitFor();
      steg = "läsa sektionen";
      const g = await m.page.evaluate(() => {
        const sek = document.querySelector('[data-kalendersektion="Delade med mig"]');
        // ⛔ RADEN ÄR EN RUTA SEDAN 0.325.0 (`role="checkbox"`, `aria-checked`), 0.225.0 till 0.322.0 en valrad med bock (`aria-pressed`).
        const vaxel = sek ? sek.querySelector('[data-kalenderrad] [role="checkbox"]') : null;
        return { finns: !!sek, text: sek ? (sek.textContent || "").replace(/\s+/g, " ").trim() : "", pa: vaxel ? vaxel.getAttribute("aria-checked") === "true" : null, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      if (bildmapp) await m.page.screenshot({ path: path.join(bildmapp, `kalenderdelning-mottagare-lista-${vp.width}.png`) });
      steg = "slå av";
      // Ett tryck på radens namn, som en person gör: namnet står i radens knapp (en ruta sedan 0.325.0, `ValRad` från 0.225.0).
      await lista.getByText("Barnveckor", { exact: true }).click();
      await m.page.waitForFunction(() => document.querySelector('[data-kalendersektion="Delade med mig"] [data-kalenderrad] [role="checkbox"]')?.getAttribute("aria-checked") === "false", null, { timeout: 3000 });
      const dold = await dag();
      steg = "slå på";
      // Ett tryck på radens namn, som en person gör: namnet står i radens knapp (en ruta sedan 0.325.0, `ValRad` från 0.225.0).
      await lista.getByText("Barnveckor", { exact: true }).click();
      await m.page.waitForFunction(() => document.querySelector('[data-kalendersektion="Delade med mig"] [data-kalenderrad] [role="checkbox"]')?.getAttribute("aria-checked") === "true", null, { timeout: 3000 });
      const igen = await dag();
      matt.push(`${namn} (g): ${JSON.stringify(g)}, dagen före ${JSON.stringify(fore)}, dold ${JSON.stringify(dold)}, igen ${JSON.stringify(igen)}`);
      krav(g.finns && /Barnveckor/.test(g.text) && /Delad av Anna Berg\. Bara läsning/.test(g.text) && g.pa === true, `${namn} (g): sektionen ${g.finns ? JSON.stringify(g.text) : "saknas"}, växeln ${g.pa}. Väntat Barnveckor med "Delad av Anna Berg. Bara läsning" och växeln på.`);
      krav(fore !== "" && dold !== fore && igen === fore, `${namn} (g): dagen 2026-10-12 ${JSON.stringify(fore)}, dold ${JSON.stringify(dold)}, på igen ${JSON.stringify(igen)}. Väntat att den ändras när kalendern döljs och kommer tillbaka.`);
      krav(g.over <= 0, `${namn} (g): sidan flödar över i sidled med listan öppen.`);
    } catch (err) {
      krav(false, `${namn} mottagaren: provet avbröts vid "${steg}" (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
    }
    await m.context.close();
  }
}

await apparArkHylla();
await apparArkOrdning();
await verktygsnamn(verktyg0106);
await textfaltMedTal();
await talkValOchForslag();
await chattepiken0106(verktyg0106);
await chattISidled(verktyg0106);
await nyttAlternativFalt(verktyg0106);
await vantraden(verktyg0106);
await profilKonto(verktyg0106);
await hubbarnasPlats(verktyg0106);
await merISamtalen(verktyg0106);
await hemSomFlik(verktyg0106);
await talkPaneler(verktyg0106);
await gruppanelen(verktyg0106);
await kalenderEtiketter();
await kalenderBandkontrast();
await kalenderForbi(verktyg0106);
await kalenderPreliminar();
await nyHandelseTillagg();
await bibliotekVideo();
await bibliotekKarta();
await verktygMeny();
await kalenderRader();
await gruppVantar();
await kategoriFormular();
await gastVyer();
await gastGrupp();
await publikMarken();
await gastArenden();
await gastTelefon();
await kalenderdelning();
await bibliotekHtmlVersioner();
await bibliotekHtmlVy();
await bibliotekHtmlZoom();
await bibliotekKommentarer();

await browser.close();
avsluta();
