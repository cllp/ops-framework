#!/usr/bin/env node
/**
 * Lägger skissramverkets webbläsarpaket i ramverket: `src/vendor/skiss-webb.js` (cllp/lifehub.app#989, steg 2).
 *
 * ══ ⛔ VARFÖR EN KOPIA OCH INTE ETT BEROENDE ═══════════════════════════════════════════════════════════════════════════
 *
 * En ritning i Biblioteket ritas med samma kod som skissramverkets renderare gör PNG och PDF med (`cllp/skissramverk` PR 8), så att det man ser
 * är det som skrivs ut. Ett beroende på `github:cllp/skissramverk` hade följt med paketet ut till varje app och hämtats från GitHub vid varje
 * `npm ci` där. En kopia av den byggda filen, låst till en commit, gör ingen ny väg in. ⛔ Ändra aldrig kopian för hand: kör det här skriptet.
 *
 * Paketet sätter `Skiss` på `self`. Kopian lindas så att det i stället blir en export, utan något globalt namn.
 *
 * Användning: node scripts/vendor-skissramverk.mjs <commit> [sökväg till en klon av cllp/skissramverk]
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [commit, klon = path.resolve(rot, "..", "skissramverk")] = process.argv.slice(2);
if (!commit || !/^[0-9a-f]{7,40}$/.test(commit)) {
  console.error("Ange commit i cllp/skissramverk, till exempel: node scripts/vendor-skissramverk.mjs e38150a");
  process.exit(2);
}
const full = execFileSync("git", ["-C", klon, "rev-parse", commit], { encoding: "utf8" }).trim();
const kalla = execFileSync("git", ["-C", klon, "show", `${full}:dist/skiss-webb.js`], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
const SLUT = "})(typeof self!=='undefined'?self:this);";
if (!kalla.trimEnd().endsWith(SLUT)) {
  console.error("skiss-webb.js slutar inte som väntat. Har paketets form ändrats? Läs filen innan kopian görs om.");
  process.exit(1);
}
const summa = createHash("sha256").update(kalla).digest("hex");
const ut = `// @ts-nocheck
/* KOPIA av dist/skiss-webb.js i cllp/skissramverk, commit ${full}, sha256 ${summa}.
   Gjord av scripts/vendor-skissramverk.mjs. Ändra aldrig här: kör skriptet med en ny commit. */
const MAL = {};
${kalla.trimEnd().slice(0, -SLUT.length)}})(MAL);
export const Skiss = MAL.Skiss;
export const SKISSRAMVERK_COMMIT = ${JSON.stringify(full)};
`;
fs.writeFileSync(path.join(rot, "src/vendor/skiss-webb.js"), ut);
console.log(`src/vendor/skiss-webb.js: skissramverket ${full.slice(0, 7)}, ${Math.round(ut.length / 1024)} kB`);
