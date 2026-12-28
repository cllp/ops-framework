/**
 * Det gemensamma för de tre vakterna mot att samma sak byggs en gång till (cllp/lifehub.app#1840): hopsatta delar, fasta ord och serverns prövning.
 *
 * Varje regel räknar förekomster mot ett tak som bara får sjunka. Rött över taket, och rött när taket står högre än antalet: ett för högt tak går att fylla utan
 * att någon märker det. Källan läses som syntax (`@babel/parser`), så en kommentar eller en sträng som nämner en sak räknas inte.
 */
import fs from "node:fs";
import path from "node:path";
import { parse } from "@babel/parser";

const KALLOR = /\.(jsx?|mjs|cjs)$/;

/** @param {string} katalog @returns {Record<string, string>} */
export function lasKallor(katalog) {
  /** @type {Record<string, string>} */
  const ut = {};
  const ga = (/** @type {string} */ dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === "node_modules" || e.name === "__tests__" || e.name === "dist" || e.name.startsWith(".")) continue;
        ga(full);
      } else if (e.isFile() && KALLOR.test(e.name) && !/\.test\.[a-z]+$/.test(e.name)) {
        ut[path.relative(katalog, full).split(path.sep).join("/")] = fs.readFileSync(full, "utf8");
      }
    }
  };
  ga(katalog);
  return ut;
}

/** @param {any} nod @param {(n: any) => void} besok */
function ga(nod, besok) {
  if (Array.isArray(nod)) return void nod.forEach((n) => ga(n, besok));
  if (!nod || typeof nod !== "object" || typeof nod.type !== "string") return;
  besok(nod);
  for (const [k, v] of Object.entries(nod)) if (k !== "leadingComments" && k !== "trailingComments" && k !== "innerComments" && v && typeof v === "object") ga(v, besok);
}

/** @typedef {{ namn: string, text: string, traffar: (nod: any, fil: string) => boolean }} Regel */

/**
 * @param {Record<string, string>} filer @param {readonly Regel[]} regler
 * @returns {Record<string, string[]>} regelns namn till "fil:rad".
 */
export function rakna(filer, regler) {
  /** @type {Record<string, string[]>} */
  const ut = Object.fromEntries(regler.map((r) => [r.namn, []]));
  for (const [fil, kalla] of Object.entries(filer)) {
    const trad = parse(kalla, { sourceType: "module", plugins: ["jsx"], errorRecovery: true });
    ga(trad.program, (nod) => {
      for (const r of regler) if (r.traffar(nod, fil)) ut[r.namn].push(`${fil}:${nod.loc?.start.line ?? 0}`);
    });
  }
  return ut;
}

/**
 * Kommandoraden, samma form som `check-vantar`: utan katalog läser vakten ramverket med ramverkets tak, med katalog en apps källor med appens tak.
 *
 *   node check-<namn>.mjs [katalog] [--tak-<regel>=N ...] [--golv-filer=N]
 *
 * @param {{ namn: string, rot: string, egenKatalog: string, egnaTak: Record<string, number>, egetGolv: number, regler: readonly Regel[] }} p
 */
export function kor({ namn, rot, egenKatalog, egnaTak, egetGolv, regler }) {
  const stopp = (/** @type {string} */ t) => {
    console.error(`${namn}: ${t}`);
    process.exit(1);
  };
  /** @type {string[]} */
  const kataloger = [];
  /** @type {Record<string, number>} */
  const tak = {};
  let golv;
  for (const a of process.argv.slice(2)) {
    if (!a.startsWith("--")) {
      kataloger.push(a);
      continue;
    }
    const [flagga, varde] = a.split("=");
    const regel = regler.find((r) => flagga === `--tak-${r.namn}`);
    if (!regel && flagga !== "--golv-filer") stopp(`okänd flagga "${a}". Giltiga: ${[...regler.map((r) => `--tak-${r.namn}=N`), "--golv-filer=N"].join(", ")}.`);
    if (varde === undefined || !/^\d+$/.test(varde)) stopp(`${flagga} kräver ett heltal (${flagga}=N), fick "${a}".`);
    if (regel) tak[regel.namn] = Number(varde);
    else golv = Number(varde);
  }
  if (kataloger.length > 1) stopp(`en katalog åt gången, fick ${kataloger.join(", ")}.`);
  const appen = kataloger.length === 1;
  if (!appen && (Object.keys(tak).length > 0 || golv !== undefined)) stopp("--tak-* och --golv-filer gäller en apps katalog. Utan katalog gäller ramverkets mått.");
  const katalog = appen ? path.resolve(process.cwd(), kataloger[0]) : path.join(rot, egenKatalog);
  if (!fs.existsSync(katalog) || !fs.statSync(katalog).isDirectory()) stopp(`katalogen finns inte (${katalog}).`);
  const filer = lasKallor(katalog);
  const minst = appen ? (golv ?? 1) : egetGolv;
  const antalFiler = Object.keys(filer).length;
  if (antalFiler < minst) stopp(`läste ${antalFiler} filer, golvet är ${minst}. En vakt som inget läste mäter ingenting.`);
  const traffar = rakna(filer, regler);
  const gallande = appen ? Object.fromEntries(regler.map((r) => [r.namn, tak[r.namn] ?? 0])) : egnaTak;

  console.log(`${namn}: läste ${appen ? kataloger[0] : egenKatalog}: ${antalFiler} filer. ${regler.map((r) => `${r.namn} ${traffar[r.namn].length} (tak ${gallande[r.namn]})`).join(", ")}.`);
  let brott = 0;
  for (const r of regler) {
    const antal = traffar[r.namn].length;
    const max = gallande[r.namn];
    if (antal > max) {
      brott += 1;
      console.error(`${namn}: ${r.namn}: ${antal} förekomster, taket är ${max}. ${r.text}`);
      for (const t of traffar[r.namn]) console.error(`  ${t}`);
    } else if (antal < max) {
      brott += 1;
      console.error(`${namn}: ${r.namn}: taket är ${max} men bara ${antal} finns: sänk det till ${antal}.`);
    }
  }
  if (brott > 0) process.exit(1);
  console.log(`${namn}: grönt.`);
}
