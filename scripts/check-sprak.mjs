#!/usr/bin/env node
/**
 * Vakt: ramverkets komponenter bär inte sina etiketter som svenska förval i parameterlistan (0.46.0, cllp/bolag-ops#528).
 *
 * ══ ⛔ HÄNDELSEN ═════════════════════════════════════════════════════════
 *
 * CP 2026-10-01: "byta språk i profil byter inte språk". Mätt: profilen sparade valet, men varje komponent hade sina etiketter som
 * svenska förval (`menuLabel = "Meny"`), och ingenting läste språket. 0.46.0 flyttade de mest synliga ytornas förval till en ordbok
 * per komponent (`src/lib/ord.js`, `ORD_*`) och lade språket i `OpsSprakProvider`.
 *
 * ══ ⛔ ETT TAK SOM BARA FÅR SJUNKA, INTE NOLL ════════════════════════════
 *
 * Arbetsreglernas punkt 4: vaktar man en skuld sätter man ett tak, inte noll. 183 förval före 0.46.0, 118 efter, 112 i 0.63.0 (OpsNyttMeddelande och skalets skickaEtikett borttagna, #263). Noll hade gjort varje
 * kvarvarande komponent röd på en gång, och då hade vakten stängts av. Taket sänks i samma PR som flyttar fler förval till en ordbok;
 * det höjs aldrig. En ny komponent med ett svenskt förval gör vakten röd, och svaret är en ordbok, inte ett högre tak.
 *
 * ══ ⛔ VAD SOM RÄKNAS ════════════════════════════════════════════════════
 *
 * En parameter vars namn slutar på Label, Etikett, Text, Rubrik, Titel eller Beskrivning och som har en icke-tom sträng som förval.
 * Namnet avgör och inte värdets form: "nya" och "nu" är svenska etiketter fast de är gemena enstaka ord, och ett mönster på värdet
 * släppte igenom dem. Ett förval som pekar på en ordbok (`= ORD_X.y.sv`) räknas inte, för det är ingen litteral.
 *
 * GOLV: minst 90 komponentfiler lästa. En vakt som blir grön av att inget lästes mäter ingenting.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { traffarIFil } from "./lib-sprak-texter.mjs";
import { MED_SKAL } from "./sprak-med-skal.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Taket. ⛔ FÅR BARA SJUNKA. */
export const TAK = 1;
const GOLV_FILER = 90;

/*
 * ══ ⛔ OCH INGET SVENSKT FÖRVAL UTAN ENGELSKA, OAVSETT VAD DET HETER (cllp/lifehub.app#1769) ═════════
 *
 * Ett förval (` = "…"`, `?? "…"`, `|| "…"`) med å, ä eller ö är svenska, vad parametern än heter, och en engelsk app får det på skärmen.
 * Noll, inget tak: ordet hör hemma i en ordbok på båda språken (`forvalda(ORD_X, useOpsSprak())`).
 */
const SVENSKT_FORVAL = /(?:\s=|\?\?|\|\|)\s*(["'`])(?:(?!\1)[^\n])*?[åäöÅÄÖ](?:(?!\1)[^\n])*?\1/g;

/** @param {string} kod @returns {string[]} */
export function svenskaForval(kod) {
  const utanKommentarer = kod.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
  return [...utanKommentarer.matchAll(SVENSKT_FORVAL)].map((m) => m[0].trim());
}
/*
 * ══ ⛔ OCH INGEN TEXT ALLS UTANFÖR EN ORDBOK (cllp/lifehub.app#1769) ════════════════════════════════
 *
 * Händelsen: förvalen var rättade och vakten grön, men appens vakt hittade 91 texter i komponenterna som ritades direkt (JSX-text, tooltips,
 * skärmläsarnamn, felbesked i ljudspelaren). Nu läses varje fil i `src/components` och `src/auth` med tolken (`lib-sprak-texter.mjs`). Taket är
 * noll; det som ska stå kvar har en rad med skäl i `sprak-med-skal.mjs`.
 */

/**
 * @param {string} bas Repots rot (eller en kopia av den i vaktens prov).
 * @param {{ fil: string, text: string, antal?: number, skal: string }[]} [skal]
 * @returns {{ filer: number, kvar: string[], overflodiga: string[] }}
 */
export function texterUtanOrdbok(bas, skal = MED_SKAL) {
  const lediga = new Map(skal.map((s) => [`${s.fil}\n${s.text}`, s.antal ?? 1]));
  /** @type {string[]} */
  const kvar = [];
  let filer = 0;
  for (const mapp of ["components", "auth"]) {
    const full = path.join(bas, "src", mapp);
    if (!fs.existsSync(full)) continue;
    for (const f of fs.readdirSync(full).filter((x) => /\.jsx?$/.test(x)).sort()) {
      filer += 1;
      for (const t of traffarIFil(fs.readFileSync(path.join(full, f), "utf8"))) {
        const nyckel = `${mapp}/${f}\n${t.text}`;
        const n = lediga.get(nyckel) ?? 0;
        if (n > 0) lediga.set(nyckel, n - 1);
        else kvar.push(`src/${mapp}/${f}:${t.rad}: ${JSON.stringify(t.text)}`);
      }
    }
  }
  const overflodiga = [...lediga].filter(([, n]) => n > 0).map(([k]) => k.replace("\n", ": "));
  return { filer, kvar, overflodiga };
}

const MONSTER = /(?:^|[\s({,])([a-zA-Z]*(?:[Ll]abel|[Ee]tikett|[Tt]ext|[Rr]ubrik|[Tt]itel|[Bb]eskrivning)) = "([^"]+)"/g;

/** @param {string} kod */
export function rakna(kod) {
  const utanKommentarer = kod.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
  return [...utanKommentarer.matchAll(MONSTER)].map((m) => `${m[1]} = "${m[2]}"`);
}

function main() {
  const bas = process.argv[2] ? path.resolve(process.argv[2]) : rot;
  const katalog = path.join(bas, "src", "components");
  const filer = fs.readdirSync(katalog).filter((f) => f.endsWith(".jsx"));
  if (filer.length < GOLV_FILER) {
    console.error(`check-sprak: RÖTT. Bara ${filer.length} komponentfiler lästes, golvet är ${GOLV_FILER}. En vakt utan underlag mäter ingenting.`);
    process.exit(1);
  }
  /** @type {Array<[string, string[]]>} */
  const per = filer.map((f) => [f, rakna(fs.readFileSync(path.join(katalog, f), "utf8"))]);
  const antal = per.reduce((n, [, t]) => n + t.length, 0);
  if (antal > TAK) {
    console.error(`check-sprak: RÖTT. ${antal} svenska förval i komponenternas parametrar, taket är ${TAK}.`);
    console.error("  Lägg etiketterna i en ordbok (src/lib/ord.js, mönstret i OpsAppShell) i stället för att höja taket.");
    for (const [f, t] of per.filter(([, t]) => t.length).sort((a, b) => b[1].length - a[1].length).slice(0, 10)) console.error(`  ${f}: ${t.length}`);
    process.exit(1);
  }
  const inloggning = path.join(bas, "src", "auth", "auth.jsx");
  const svenska = [...filer.map((f) => path.join(katalog, f)), inloggning].flatMap((f) => svenskaForval(fs.readFileSync(f, "utf8")).map((t) => `${path.basename(f)}: ${t}`));
  if (svenska.length > 0) {
    console.error(`check-sprak: RÖTT. ${svenska.length} svenska förval utan engelska. Lägg texten i en ordbok med sv och en, och läs den på appens språk.`);
    for (const t of svenska) console.error(`  ${t}`);
    process.exit(1);
  }
  const { filer: lasta, kvar, overflodiga } = texterUtanOrdbok(bas);
  if (kvar.length > 0) {
    console.error(`check-sprak: RÖTT. ${kvar.length} texter utan ordbok (taket är 0). Lägg texten i en ordbok { sv, en } och läs den på appens språk, eller skriv skälet i scripts/sprak-med-skal.mjs.`);
    for (const t of kvar) console.error(`  ${t}`);
    process.exit(1);
  }
  if (overflodiga.length > 0) {
    console.error(`check-sprak: RÖTT. ${overflodiga.length} skäl i sprak-med-skal.mjs behövs inte längre. Ta bort dem.`);
    for (const t of overflodiga) console.error(`  ${t}`);
    process.exit(1);
  }
  const marginal = TAK - antal;
  console.log(`check-sprak: ${filer.length} komponentfiler, ${antal} svenska förval kvar (tak ${TAK}), ${lasta} filer utan text utanför ordbok (${MED_SKAL.length} med skäl)${marginal > 0 ? `. ⛔ ${marginal} under taket: sänk TAK till ${antal} i samma PR` : ""}.`);
  if (marginal > 0) process.exit(1);
}

/** Samma realpath-skäl som check-utvecklarord.mjs: temp-kopior på macOS. */
function arHuvudmodul() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(path.resolve(process.argv[1]));
  } catch {
    return fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
  }
}
if (arHuvudmodul()) main();
