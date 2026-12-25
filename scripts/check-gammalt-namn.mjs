#!/usr/bin/env node
/**
 * check-gammalt-namn: det gamla paketnamnet kommer inte tillbaka (0.68.0, cllp/ops-framework#270, klarkriterium 2).
 *
 * ⛔ HÄNDELSEN: 0.67.0 bytte paketnamnet från det scopade namnet till `ops-framework` (CP 2026-10-06: release-artefakterna
 * ska inte bära "staiger" i namnet). Bytet gjordes för hand i hela repot, och granskningen av PR 271 fann att ingenting
 * hindrade det gamla namnet från att komma tillbaka: en kopierad kodrad, ett exempel ur en äldre README, en kommentar.
 * Det gamla namnet i en import fungerar dessutom tyst i en app som har den gamla nyckeln kvar i `package.json` (mätt i
 * 0.67.0), så ett fel här syns inte förrän någon jämför.
 *
 * Vakten läser varje fil i repot (`git ls-files`, annars en genomgång av katalogen) och är röd på det scopade namnet och
 * på tarbollens gamla filnamn. Undantag, och skälet för vart och ett:
 *   - `CHANGELOG.md`: de äldre avsnitten beskriver vad som var sant när de gavs ut, och deras release-URL:er är de
 *     filnamn som faktiskt ligger på de releaserna;
 *   - `create-ops-app/`: mallens eget paket ges inte ut och har ett eget namn (`@staiger/create-ops-app`, se 0.67.0);
 *   - `README.md` med ett TAK (2 träffar, stycket om tarbollens namn före 0.67.0). Taket får bara sjunka (regel 4), och
 *     vakten är röd också när träffarna är FÄRRE än taket: då ska taket sänkas, annars får en ny träff plats under det
 *     gamla taket utan att någon ser den (omgranskningen av PR 268, A4).
 * Mönstren byggs av delar i den här filen och i `test-guards`, så att ingen av dem är ett undantag.
 *
 * ⛔ GOLV: minst 2091 lästa filer (2202 mätt 2026-12-15 för 0.329.0, där 1806 låg mer än 20 procent under: fem pull requests i en version, med glaslagrens,
 * textstorlekens och åtta-felens skärmbilder och prov). Tidigare 1806 (1902 mätt 2026-12-06 för 0.296.0, där 1583 låg mer än 20 procent under: profilens textprov och modalens breddbilder). Tidigare 1583 lästa filer i repot (1667 mätt 2026-11-18 på grenen efter 0.237.1, där 1387 låg mer än 20 procent under: färgväljaren överallt, cllp/lifehub.app#882, lade till montaget, dess yta och kalenderkulörens prov). Tidigare 1387 (1460 mätt 2026-11-06 på 0.192.0, där 1211 låg mer än 20 procent under: Cursors översikt och /guest plus adaptern, felraden och proven för #673 och #675). Tidigare 1211 (1275 mätt 2026-10-25 på 0.145.0, där 1058 låg mer än 20 procent under: 1256 filer i main plus montaget och proven för "en rad, en panel"). Tidigare 1058 (1114 mätt 2026-10-20 på 0.132.0, där 928 låg mer än 20 procent under: 1113 filer i main
 * plus beslutsdokumentet 0012; main stod redan på kanten, 928 gånger 1,2 är 1113,6). Tidigare 928 (977 mätt 2026-10-14 på 0.106.0, där 814 låg mer än 20 procent under: 929 filer
 * i main plus 48 från chattens skivor, bilderna och proven). Före det 713 (751 mätt 2026-10-08, när 0.84.0 mergades in i
 * 0.85.0 och 618 låg mer än 20 procent under: 731 filer på grenen plus 20 från 0.84.0). En vakt som läste noll filer hade varit grön (regel 4).
 * Golvet FÖLJER MED (omgranskningen av PR 268, A4): läser vakten mer än 20 procent över golvet är den röd och säger vilket
 * golv som ska stå. Ett golv långt under det som faktiskt läses vaktar inte längre mot ett halvtomt underlag, till exempel en
 * `git ls-files` som bara ser en del av repot. Den som höjer det skriver det nya talet här och i konstanten.
 *
 *   node scripts/check-gammalt-namn.mjs                       repots rot
 *   node scripts/check-gammalt-namn.mjs --rot <mapp> --golv N  för de planterade fallen i test-guards
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const flagga = (/** @type {string} */ n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : undefined;
};
const rot = path.resolve(flagga("--rot") ?? path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
// 2402: höjt 2026-12-25 när grenen för cllp/lifehub.app#1340 och #1739 (bilder och prov) tog antalet lästa filer till 2529.
const GOLV = 2402;
const golv = Number(flagga("--golv") ?? GOLV);
const GOLV_MARGINAL = 1.2;

const SCOPE = "@" + "staiger/";
const MONSTER = [SCOPE + "ops-framework", "staiger" + "-ops-framework"];
const UNDANTAG_FIL = new Set(["CHANGELOG.md"]);
const UNDANTAG_MAPP = ["create-ops-app/"];
/** @type {Record<string, number>} */
const TAK = { "README.md": 2 };

/** @returns {string[]} */
function filer() {
  if (fs.existsSync(path.join(rot, ".git"))) {
    const g = spawnSync("git", ["-C", rot, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" });
    if (g.status !== 0) {
      console.error(`check-gammalt-namn: git ls-files föll i ${rot}: ${g.stderr}`);
      process.exit(1);
    }
    return g.stdout.split("\0").filter(Boolean);
  }
  /** @type {string[]} */
  const ut = [];
  const ga = (/** @type {string} */ rel) => {
    for (const e of fs.readdirSync(path.join(rot, rel), { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git" || e.name === "dist") continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) ga(r);
      else if (e.isFile()) ut.push(r);
    }
  };
  ga("");
  return ut;
}

const lista = filer();
/** @type {string[]} */
const brott = [];
let lasta = 0;
for (const rel of lista) {
  const fil = path.join(rot, rel);
  if (!fs.existsSync(fil)) continue;
  const buf = fs.readFileSync(fil);
  lasta += 1;
  if (buf.includes(0)) continue;
  if (UNDANTAG_FIL.has(rel) || UNDANTAG_MAPP.some((m) => rel.startsWith(m))) continue;
  const rader = buf.toString("utf8").split("\n");
  /** @type {string[]} */
  const traffar = [];
  rader.forEach((r, i) => {
    if (MONSTER.some((m) => r.includes(m))) traffar.push(`${rel}:${i + 1}: ${r.trim().slice(0, 140)}`);
  });
  const tak = TAK[rel] ?? 0;
  if (traffar.length > tak) brott.push(...(tak ? [`${rel}: ${traffar.length} träffar, taket är ${tak}.`] : []), ...traffar);
  else if (traffar.length < tak) brott.push(`${rel}: ${traffar.length} träffar, taket är ${tak}. Sänk taket till ${traffar.length}, annars får en ny träff plats under det.`);
}
// Ett tak för en fil som inte lästes är också ett tak som ska sänkas (till 0, alltså bort).
for (const [rel, tak] of Object.entries(TAK)) {
  if (!lista.includes(rel)) brott.push(`${rel}: filen finns inte, taket är ${tak}. Ta bort taket.`);
}

if (lasta < golv) {
  console.error(`check-gammalt-namn: läste ${lasta} filer i ${rot}, golvet är ${golv}. Fel rot eller tomt underlag, inte ett godkänt utfall.`);
  process.exit(1);
}
if (lasta > golv * GOLV_MARGINAL) {
  console.error(`check-gammalt-namn: läste ${lasta} filer, golvet ${golv} står mer än 20 procent under. Höj golvet till ${Math.floor(lasta * 0.95)} (GOLV i scripts/check-gammalt-namn.mjs), så att det vaktar mot ett halvtomt underlag igen.`);
  process.exit(1);
}
if (brott.length) {
  console.error(`check-gammalt-namn: det gamla paketnamnet är tillbaka (${brott.length}). Paketet heter ops-framework sedan 0.67.0:\n  ${brott.join("\n  ")}`);
  process.exit(1);
}
console.log(`check-gammalt-namn: ${lasta} filer lästa, inget gammalt paketnamn utanför undantagen.`);
