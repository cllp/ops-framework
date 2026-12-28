#!/usr/bin/env node
/**
 * Vakt: varje del ramverket lämnar ut ur `src/components` står i `KOMPONENTER.md`, eller i undantagslistan med skäl (cllp/lifehub.app#1840).
 *
 * En del som inte står i listan hittas inte, och då byggs den en gång till. Vakten är röd åt båda håll: en exporterad del som saknas,
 * och ett `Ops`-namn i listan som inte längre lämnas ut.
 *
 *   node scripts/check-komponenter.mjs [--rot=<katalog med src/index.js och KOMPONENTER.md>]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Exporter som inte är något man bygger med. Skälet krävs, och raden ska bort när namnet inte längre lämnas ut. */
const UNDANTAG = {
  SkapaPanelArKlarKontext: "intern kontext; en app använder useSkapaPanelKlar och DoljNarKlar",
};

const flagga = process.argv.slice(2).find((a) => a.startsWith("--rot="));
const okand = process.argv.slice(2).find((a) => !a.startsWith("--rot="));
if (okand) {
  console.error(`check-komponenter: okänd flagga "${okand}". Giltig: --rot=<katalog>.`);
  process.exit(1);
}
const rot = flagga ? path.resolve(flagga.slice("--rot=".length)) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const index = fs.readFileSync(path.join(rot, "src", "index.js"), "utf8");
const lista = fs.readFileSync(path.join(rot, "KOMPONENTER.md"), "utf8");

/** @param {string} klammer */
const namnen = (klammer) => klammer.split(",").map((n) => n.trim().split(/\s+as\s+/).pop() ?? "").filter(Boolean);
const delar = [...index.matchAll(/export\s*\{([^}]*)\}\s*from\s*"\.\/components\/[^"]+"/g)].flatMap((m) => namnen(m[1])).filter((n) => /^([A-ZÅÄÖ][a-zåäö]|use[A-Z])/.test(n));
const alla = new Set([...index.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => namnen(m[1])));

// Ett namn räknas som nämnt när det står i kod: mellan backticks eller i ett kodblock.
const kod = [...lista.matchAll(/```[\s\S]*?```|`[^`\n]*`/g)].map((m) => m[0]);
const namnda = new Set(kod.flatMap((k) => k.match(/[A-Za-z_ÅÄÖåäö][\wÅÄÖåäö]*/g) ?? []));

const brott = [];
for (const n of delar) if (!namnda.has(n) && !(n in UNDANTAG)) brott.push(`${n} lämnas ut men står inte i KOMPONENTER.md. Skriv in den under det behov den löser, eller i UNDANTAG med skäl.`);
for (const n of Object.keys(UNDANTAG)) if (!delar.includes(n)) brott.push(`${n} står i UNDANTAG men lämnas inte längre ut. Ta bort raden.`);
for (const n of namnda) if (/^Ops[A-Z]/.test(n) && !alla.has(n)) brott.push(`${n} står i KOMPONENTER.md men lämnas inte ut ur ramverket.`);
// Tomt underlag: en vakt som inget läste mäter ingenting.
if (delar.length === 0) brott.push("hittade inga delar i src/index.js. Vakten läser fel fil eller fel form.");

if (brott.length > 0) {
  for (const b of brott) console.error(`check-komponenter: ${b}`);
  console.error(`\ncheck-komponenter: ${brott.length} brott.`);
  process.exit(1);
}
console.log(`check-komponenter: ${delar.length} delar ur src/components, alla i KOMPONENTER.md (${Object.keys(UNDANTAG).length} undantag).`);
