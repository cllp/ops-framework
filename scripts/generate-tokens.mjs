#!/usr/bin/env node
/**
 * Skriver de delar av tokens/tokens.css som tokens/sessionstudio-profil.json
 * ÄGER, mellan namngivna markörer.
 *
 * ⛔ #167: "SessionStudios hela utseende som EN fixtur i ramverket, med vakt."
 * Fixturen är källan. Den här filen är den enda som får skriva mellan
 * markörerna. Allt annat i tokens.css, identitetstoner, slag, provenienstoner,
 * z-index, säkra ytor, är ramverkets egna beslut och ligger UTANFÖR dem.
 *
 * ⛔ FYRA MARKÖRPAR, INTE ETT. SessionStudios ljusa värden hör hemma i
 * `@theme static` (Tailwind-namnrymder: --color-*, --radius-*, --text-*).
 * De mörka råvärdena (--dark-*) hör hemma i det fristående `:root`-blocket
 * enligt filens egen regel: en `--dark-*` är aldrig en Tailwind-namnrymd och
 * ska inte stå i `@theme`. Ett tredje litet par bär `.lucide`-regeln, som
 * inte är ett tokenblock alls utan en @layer-regel, och ett fjärde (0.94.0) de
 * publika rollernas storlekar per brytpunkt, som inte kan stå i `@theme` eftersom
 * en `@theme`-token inte kan ha en `@media`.
 *
 * Aliasblocken (`:root:not([data-theme="light"])` och `:root[data-theme="dark"]`)
 * rörs INTE av den här generatorn. De innehåller bara pekare
 * (`--color-x: var(--dark-x);`), aldrig ett värde, och växer med en rad per
 * nytt tokennamn, inte med varje ändrat SessionStudio-tal. Den raden läggs för
 * hand när ett nytt namn tillkommer (samma sätt som alla andra alias-rader i
 * filen skrevs), och `tokens/check-tokens.mjs` regel 3/6/7 vaktar att
 * paren ändå aldrig glider isär.
 *
 * Kör:  node scripts/generate-tokens.mjs           skriver om tokens.css
 *       node scripts/generate-tokens.mjs --kontrollera   avslutar rött om filen INTE redan matchar
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { lasTokens } from "./check-kontrast.mjs";
import { PAR } from "../src/lib/kontrastpar.js";
import { FORVALD_TEXTSTORLEK, TEXTSKALOR, TEXTSTORLEK_ATTRIBUT } from "../src/lib/textstorlek.js";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixturVag = path.join(rot, "tokens", "sessionstudio-profil.json");
const tokenVag = path.join(rot, "tokens", "tokens.css");
/* ⛔ 0.218.0 (cllp/lifehub.app#786): förvalets fyra färger per läge, som JS för `src/lib/palett.js`. Hubbens färgval börjar
 * från dem och granskningen prövar dem. EN KÄLLA: samma fixtur som tokens.css, aldrig avskrivna för hand. */
const standardpalettVag = path.join(rot, "src", "lib", "standardpalett.generated.js");

export const MARKORER = /** @type {const} */ ({
  theme: {
    start: "  /* ── GENERERAT UR sessionstudio-profil.json, RÖR INTE (@theme) ── */",
    slut: "  /* ── SLUT GENERERAT (@theme) ── */",
  },
  dark: {
    start: "  /* ── GENERERAT UR sessionstudio-profil.json, RÖR INTE (:root mörkt) ── */",
    slut: "  /* ── SLUT GENERERAT (:root mörkt) ── */",
  },
  ikonlager: {
    start: "/* ── GENERERAT UR sessionstudio-profil.json, RÖR INTE (@layer base) ── */",
    slut: "/* ── SLUT GENERERAT (@layer base) ── */",
  },
  // 0.94.0: de publika rollernas storlekar per brytpunkt. En `@theme`-token kan inte ha en `@media`, så grundstorleken
  // (under `sm`) står i `@theme` och stegen här, i basskiktet, där de vinner över temaskiktet.
  publikSteg: {
    start: "/* ── GENERERAT UR sessionstudio-profil.json, RÖR INTE (@layer base, publika roller) ── */",
    slut: "/* ── SLUT GENERERAT (@layer base, publika roller) ── */",
  },
  // cllp/lifehub.app#873: textstorleken. Faktorerna ur `src/lib/textstorlek.js`, fältens golv på en pekskärm och brödtexten
  // utan klass. Se `byggTextstorlek`.
  textstorlek: {
    start: "/* ── GENERERAT UR src/lib/textstorlek.js, RÖR INTE (textstorlek) ── */",
    slut: "/* ── SLUT GENERERAT (textstorlek) ── */",
  },
});

/**
 * ⛔ TEXTSTORLEKEN (cllp/lifehub.app#873, CP 2026-11-17). Appens roller räknas som `calc(<storlek> * var(--textskala))`, och
 * radhöjder i rem likadant, så att en rad vid Stor inte står med 16 px radhöjd för 16,1 px text. En enhetslös radhöjd
 * (`var(--leading-tight)`, `1`) följer storleken av sig själv och rörs inte. De publika sidornas roller (`publik-*`) skalas
 * inte: de har egna steg per brytpunkt och läses av den som inte är inloggad, alltså av någon som aldrig gjort valet.
 * @param {string} varde
 */
function skalad(varde) {
  return /^-?\d*\.?\d+rem$/.test(varde) ? `calc(${varde} * var(--textskala))` : varde;
}

/**
 * Textstorlekens block: `--textskala` per läge, fältens golv på en pekskärm, och `body`.
 *
 * ⛔ FÄLTENS GOLV: iOS Safari zoomar in sidan när ett fält under 16 px får fokus. Fälten skriver `text-brod
 * md:pointer-fine:text-etikett` (`faltKlass`), alltså 16 px på en pekskärm, och vid ett läge under 1 (Liten var 0,9 till cllp/lifehub.app#1350) hade det blivit 14,4. Golvet gäller
 * en grov pekare (`pointer: coarse`), i alla tre lägen, och är `max(1rem, brödtexten)`: vid Stor växer fältet med texten.
 * Ligger i `ops-ramverk`, som vinner över verktygsklasserna, eftersom det ska gälla också ett fält med en egen roll.
 *
 * ⛔ `body` FÅR STORLEKEN, i basskiktet: text utan klass ärver bodyns 16 px, och den ska följa valet som rollerna gör. Vid
 * Liten (faktorn 1) är det 1rem, alltså samma som webbläsarens förval; vid Mellan, förvalet, 1,15rem.
 * @returns {string}
 */
export function byggTextstorlek() {
  // ⛔ cllp/lifehub.app#1350: förvalet är inte 1 längre (Mellan är 1,15). `:root` får förvalets faktor, så att den gäller
  // också utan attribut, och VARJE annat läge får en egen väljare, också det som råkar vara 1. Inget antas om vilket läge
  // som är 1: faktorerna läses ur `TEXTSKALOR` och ingenting annat.
  const lagen = Object.entries(TEXTSKALOR).filter(([namn]) => namn !== FORVALD_TEXTSTORLEK);
  return [
    "@layer ops-ramverk {",
    "  :root {",
    `    --textskala: ${TEXTSKALOR[FORVALD_TEXTSTORLEK]};`,
    "  }",
    ...lagen.flatMap(([namn, faktor]) => [`  :root[${TEXTSTORLEK_ATTRIBUT}="${namn}"] {`, `    --textskala: ${faktor};`, "  }"]),
    "  @media (pointer: coarse) {",
    '    :is(input:not([type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"], [type="hidden"]), textarea, select, [contenteditable]:not([contenteditable="false"])) {',
    "      font-size: max(1rem, var(--text-brod));",
    "    }",
    "  }",
    "}",
    "@layer base {",
    "  body {",
    "    font-size: calc(1rem * var(--textskala));",
    "  }",
    "}",
  ].join("\n");
}

/**
 * Radhöjderna och typografirollerna (#173) som tokens: `--leading-*` och
 * `--text-<roll>` med sina `--text-<roll>--line-height`, `--font-weight` och
 * `--letter-spacing` (Tailwinds sammansatta form, som gör `text-sektion` till
 * storlek, radhöjd, vikt och spärrning i ett svep).
 * @param {any} typografi
 * @returns {string[]}
 */
export function byggTypografiroller(typografi) {
  const rader = Object.entries(typografi.radhojd)
    .filter(([namn]) => !namn.startsWith("_"))
    .map(([namn, varde]) => `  --leading-${namn}: ${varde};`);
  for (const [namn, roll] of Object.entries(typografi.roller)) {
    if (namn.startsWith("_")) continue;
    rader.push(...rollRader(typografi, namn, /** @type {any} */ (roll)));
  }
  // 0.94.0: publika sidors roller, `--text-publik-<namn>`. Grundstorleken (under `sm`) står här; stegen uppåt i `byggPublikSteg`.
  for (const [namn, roll] of Object.entries(typografi.publik?.roller ?? {})) {
    if (namn.startsWith("_")) continue;
    rader.push(...rollRader(typografi, `publik-${namn}`, /** @type {any} */ (roll)));
  }
  if (typografi.publik?.las?.bredd) rader.push(``, `  --container-las: ${typografi.publik.las.bredd};`);
  return rader;
}

/**
 * En roll som Tailwinds sammansatta `--text-<namn>`: storlek, radhöjd, vikt och (valfritt) spärrning.
 * @param {any} typografi @param {string} namn @param {any} r
 * @returns {string[]}
 */
function rollRader(typografi, namn, r) {
  // ⛔ cllp/lifehub.app#873: appens roller följer textstorleken (`skalad`), de publika gör det inte.
  const s = namn.startsWith("publik-") ? (/** @type {string} */ v) => v : skalad;
  const rader = [``, `  --text-${namn}: ${s(r.storlek)};`, `  --text-${namn}--line-height: ${r.radhojd in typografi.radhojd ? `var(--leading-${r.radhojd})` : s(r.radhojd)};`, `  --text-${namn}--font-weight: ${r.vikt};`];
  if (r.sparrning) rader.push(`  --text-${namn}--letter-spacing: ${r.sparrning};`);
  return rader;
}

/**
 * De publika rollernas storlekar per brytpunkt (0.94.0). En roll med `steg: { sm, lg }` växer vid brytpunkterna i
 * `typografi.publik.brytpunkter`, så `text-publik-rubrik` är EN klass med tre storlekar och inte tre klasser som
 * en komponent måste minnas att para ihop (`text-titel sm:text-sida` är den formen app-rollerna har och som kostat
 * ett par felparningar). Skrivs som `:root`-variabler i basskiktet, som vinner över temaskiktet där grundstorleken står.
 * @param {any} typografi
 * @returns {string}
 */
export function byggPublikSteg(typografi) {
  const publik = typografi.publik;
  if (!publik) return "@layer base {\n}";
  const bp = publik.brytpunkter;
  const delar = ["@layer base {"];
  for (const namn of ["sm", "lg"]) {
    const rader = Object.entries(publik.roller)
      .filter(([n, r]) => !n.startsWith("_") && /** @type {any} */ (r).steg?.[namn])
      .map(([n, r]) => `      --text-publik-${n}: ${/** @type {any} */ (r).steg[namn]};`);
    if (rader.length === 0) continue;
    delar.push(`  @media (min-width: ${bp[namn]}) {`, "    :root {", ...rader, "    }", "  }");
  }
  delar.push("}");
  return delar.join("\n");
}

/**
 * Accentens genomskinliga toner (`accent-subtle`, `accent-faint`) HÄRLEDS ur accentens hex i stället för att
 * skrivas som egna rgba-tal (0.31.0). Före det stod de som literaler i tokens.css, och när accenten byttes
 * från oliv till SessionStudios bruna fick de stå kvar olivgröna: två sanningar om samma färg. Alfa 0,12 och
 * 0,06 är oförändrade sedan #167 (SS `--color-gold-overlay-subtle` och `-faint`).
 * @param {string} hex `#rrggbb` @param {number} alfa
 */
export function rgbaAv(hex, alfa) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`generate-tokens: accenten ${hex} är inte #rrggbb, så en genomskinlig ton kan inte härledas.`);
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alfa})`;
}

/** @param {object} f Fixturen, redan JSON.parse:ad. */
export function byggThemeBlock(f) {
  const { farger, radier, typografi, diagram } = f;
  const rader = [
    `  --color-canvas: ${farger.ljus.canvas.varde};`,
    `  --color-surface: ${farger.ljus.surface.varde};`,
    `  --color-raised: ${farger.ljus.raised.varde};`,
    `  --color-elevated: ${farger.ljus.elevated.varde};`,
    `  --color-hover: ${farger.ljus.hover.varde};`,
    `  --color-sunken: ${farger.ljus.sunken.varde};`,
    ``,
    `  --color-ink: ${farger.ljus.ink.varde};`,
    `  --color-ink-secondary: ${farger.ljus.ink_secondary.varde};`,
    `  --color-ink-muted: ${farger.ljus.ink_muted.varde};`,
    ``,
    `  --color-line: ${farger.ljus.line.varde};`,
    ``,
    `  --color-accent: ${farger.ljus.accent.varde};`,
    `  --color-accent-hover: ${farger.ljus.accent_hover.varde};`,
    `  --color-accent-subtle: ${rgbaAv(farger.ljus.accent.varde, 0.12)};`,
    `  --color-accent-faint: ${rgbaAv(farger.ljus.accent.varde, 0.06)};`,
    ``,
    `  --color-marke-accent: ${f.marke.accent.ljus.varde};`,
    ``,
    `  --radius-base: ${radier.bas};`,
    `  --radius-sm: ${radier.sm};`,
    `  --radius-md: ${radier.md};`,
    `  --radius-lg: ${radier.lg};`,
    `  --radius-xl: ${radier.xl};`,
    `  --radius-card: ${radier.card};`,
    ``,
    `  --text-sm: ${skalad(typografi.skala.sm)};`,
    `  --text-base: ${skalad(typografi.skala.base)};`,
    ``,
    ...byggTypografiroller(typografi),
    ``,
    `  --shadow-sm: ${f.skuggor.ljus.sm.varde};`,
    `  --shadow-md: ${f.skuggor.ljus.md.varde};`,
    `  --shadow-lg: ${f.skuggor.ljus.lg.varde};`,
    ``,
    ...diagram.chart.ljus.map((hex, i) => `  --color-chart-${i + 1}: ${hex};`),
  ];
  return rader.join("\n");
}

/**
 * ⛔ Dark-blocket ligger i det fristående `:root { ... }`, INTE i
 * `@theme static`. `--dark-*` är aldrig en Tailwind-namnrymd (den läses bara
 * via `var(--dark-x)` inne i ett alias), så den ska inte stå bland
 * `--color-*`/`--shadow-*` där Tailwind läser strukturen vid bygget. Samma
 * regel som redan stod skriven för `--duration-*`/`--z-*`/`--safe-*` i
 * filens ursprungliga kommentar.
 * @param {object} f
 */
export function byggDarkBlock(f) {
  const { farger, diagram, skuggor, rorelse, ikoner, topprad, typografi } = f;
  const rader = [
    `  --dark-canvas: ${farger.mork.canvas.varde};`,
    `  --dark-surface: ${farger.mork.surface.varde};`,
    `  --dark-raised: ${farger.mork.raised.varde};`,
    `  --dark-elevated: ${farger.mork.elevated.varde};`,
    `  --dark-hover: ${farger.mork.hover.varde};`,
    `  --dark-sunken: ${farger.mork.sunken.varde};`,
    ``,
    `  --dark-ink: ${farger.mork.ink.varde};`,
    `  --dark-ink-secondary: ${farger.mork.ink_secondary.varde};`,
    `  --dark-ink-muted: ${farger.mork.ink_muted.varde};`,
    ``,
    `  --dark-line: ${farger.mork.line.varde};`,
    ``,
    `  --dark-accent: ${farger.mork.accent.varde};`,
    `  --dark-accent-hover: ${farger.mork.accent_hover.varde};`,
    `  --dark-accent-subtle: ${rgbaAv(farger.mork.accent.varde, 0.12)};`,
    `  --dark-accent-faint: ${rgbaAv(farger.mork.accent.varde, 0.06)};`,
    ``,
    `  --dark-marke-accent: ${f.marke.accent.mork.varde};`,
    ``,
    `  --dark-shadow-sm: ${skuggor.mork.sm.varde};`,
    `  --dark-shadow-md: ${skuggor.mork.md.varde};`,
    `  --dark-shadow-lg: ${skuggor.mork.lg.varde};`,
    ``,
    ...diagram.chart.mork.map((hex, i) => `  --dark-chart-${i + 1}: ${hex};`),
    ``,
    `  --word-spacing-normal: ${typografi.word_spacing_normal.varde};`,
    ``,
    `  --duration-fast: ${rorelse.fast};`,
    `  --duration-base: ${rorelse.normal};`,
    `  --duration-slow: ${rorelse.slow};`,
    ``,
    `  --icon-stroke-width: ${ikoner.strokeWidth};`,
    `  --topbar-height: ${topprad.hojd};`,
  ];
  return rader.join("\n");
}

/** @param {object} f */
export function byggIkonlagerBlock(f) {
  return [
    "@layer base {",
    "  /* SessionStudios tunna linjeikoner (index.css:437-445). Gäller ALLA",
    "   * lucide-ikoner, inte bara ramverkets egna omslag i icons.jsx, så att en",
    "   * apps direkta <Icon/>-import också följer profilen. */",
    "  .lucide {",
    "    stroke-width: var(--icon-stroke-width);",
    "  }",
    "}",
  ].join("\n");
}

/**
 * Förvalets palett ur fixturen: `bakgrund` är canvas, `yta` raised (kortet), `text` ink och `accent` accent, per läge.
 * @param {any} f
 * @param {string} css tokens.css, som den skrivs.
 * @returns {string} Modulens text.
 */
export function byggStandardpalett(f, css) {
  /** @param {any} l */
  const lage = (l) => ({ bakgrund: l.canvas.varde.toLowerCase(), yta: l.raised.varde.toLowerCase(), text: l.ink.varde.toLowerCase(), accent: l.accent.varde.toLowerCase() });
  const palett = { ljus: lage(f.farger.ljus), mork: lage(f.farger.mork) };
  /*
   * ⛔ RAMVERKETS VÄRDEN FÖR VARJE TOKEN ETT KONTRASTPAR NÄMNER (0.218.0, granskningen av lifehub.app#786). En hubbs palett skriver
   * bara sina egna token; statusfärgerna, märket och kontrastfärgerna står kvar på ramverkets. `granskaPalett` prövar dem mot
   * hubbens ytor och behöver därför ramverkets tal, ur tokens.css och inte avskrivna (samma läsning som `check-kontrast`).
   */
  const namn = [...new Set(PAR.flatMap((p) => [p.text, p.yta, p.bas].filter(Boolean)))].sort();
  /** @param {"light" | "dark"} tema */
  const varden = (tema) => {
    const t = lasTokens(css, tema);
    /** @type {Record<string, string>} */
    const ut = {};
    for (const n of namn) {
      if (!t[n]) throw new Error(`generate-tokens: kontrastparet nämner --color-${n}, som inte finns i tokens.css (${tema}).`);
      ut[n] = t[n].trim().toLowerCase();
    }
    return ut;
  };
  const ramverket = { ljus: varden("light"), mork: varden("dark") };
  return [
    "// GENERERAD av scripts/generate-tokens.mjs ur tokens/sessionstudio-profil.json och tokens/tokens.css. Rör inte: kör \"npm run generate:tokens\".",
    "/** Förvalets fyra färger per läge, samma tal som tokens.css. @type {import(\"./palett.js\").Palett} */",
    `export const STANDARDPALETT = Object.freeze(${JSON.stringify(palett)});`,
    "/** Ramverkets värde för varje token ett kontrastpar nämner (`kontrastpar.js`), per tema. @type {{ ljus: Record<string, string>, mork: Record<string, string> }} */",
    `export const RAMVERKETS_PARTOKEN = Object.freeze(${JSON.stringify(ramverket)});`,
    "",
  ].join("\n");
}

/** @returns {{ fixtur: object, block: { theme: string, dark: string, ikonlager: string, publikSteg: string, textstorlek: string } }} */
export function generera() {
  if (!fs.existsSync(fixturVag)) {
    throw new Error(`generate-tokens: hittar inte fixturen ${fixturVag}.`);
  }
  const fixtur = JSON.parse(fs.readFileSync(fixturVag, "utf8"));
  return {
    fixtur,
    block: {
      theme: byggThemeBlock(fixtur),
      dark: byggDarkBlock(fixtur),
      ikonlager: byggIkonlagerBlock(fixtur),
      publikSteg: byggPublikSteg(/** @type {any} */ (fixtur).typografi),
      textstorlek: byggTextstorlek(),
    },
  };
}

/**
 * Ersätter innehållet MELLAN (men inte inklusive) start- och slutmarkören.
 * @param {string} kalla @param {{start:string, slut:string}} par @param {string} nyttInnehall
 */
export function skrivMellanMarkorer(kalla, par, nyttInnehall) {
  const i = kalla.indexOf(par.start);
  const j = kalla.indexOf(par.slut);
  if (i === -1 || j === -1 || j < i) {
    throw new Error(`generate-tokens: hittar inte markörparet "${par.start.trim()}" / "${par.slut.trim()}" i filen. Har någon rört markörraderna för hand?`);
  }
  const fore = kalla.slice(0, i + par.start.length);
  const efter = kalla.slice(j);
  return `${fore}\n${nyttInnehall}\n${efter}`;
}

function main() {
  const { block } = generera();
  let kalla = fs.readFileSync(tokenVag, "utf8");
  kalla = skrivMellanMarkorer(kalla, MARKORER.theme, block.theme);
  kalla = skrivMellanMarkorer(kalla, MARKORER.dark, block.dark);
  kalla = skrivMellanMarkorer(kalla, MARKORER.ikonlager, block.ikonlager);
  kalla = skrivMellanMarkorer(kalla, MARKORER.publikSteg, block.publikSteg);
  kalla = skrivMellanMarkorer(kalla, MARKORER.textstorlek, block.textstorlek);

  const { fixtur } = generera();
  const palett = byggStandardpalett(fixtur, kalla);
  const kontrollera = process.argv.includes("--kontrollera");
  if (kontrollera) {
    const nuPalett = fs.existsSync(standardpalettVag) ? fs.readFileSync(standardpalettVag, "utf8") : "";
    if (nuPalett !== palett) {
      console.error("generate-tokens --kontrollera: src/lib/standardpalett.generated.js matchar INTE fixturen. Kör: node scripts/generate-tokens.mjs");
      process.exit(1);
    }
    const nuvarande = fs.readFileSync(tokenVag, "utf8");
    if (nuvarande !== kalla) {
      console.error(
        "generate-tokens --kontrollera: tokens.css matchar INTE generatorns utfall.\n" +
          "Det generererade blocket har redigerats för hand, eller fixturen har\n" +
          "ändrats utan att generatorn körts om. Kör: node scripts/generate-tokens.mjs",
      );
      process.exit(1);
    }
    console.log("generate-tokens --kontrollera: tokens.css matchar fixturen, byte för byte.");
    return;
  }

  fs.writeFileSync(tokenVag, kalla);
  fs.writeFileSync(standardpalettVag, palett);
  console.log("generate-tokens: tokens/tokens.css uppdaterad ur tokens/sessionstudio-profil.json.");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
