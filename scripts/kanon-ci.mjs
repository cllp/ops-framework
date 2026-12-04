#!/usr/bin/env node
/**
 * Skriver ramverkets CI-skript (`scripts/ci/*.sh`) till konsumentens `scripts/ci/` och vaktar att kopian är i takt (0.292.0).
 *
 * ══ ⛔ VARFÖR (cllp/ops-framework#617, cllp/lifehub.identity#210) ═══════════════════════════════════════════════════
 *
 * Alla repons runners står på samma Mac. Två saker får inte ske samtidigt där: två Firestore-emulatorer på port 8080, och
 * två tunga sviter (arbetsreglernas regel 14). `las.sh` är låset och `emulatorn-ensam.sh` stänger en emulator som blivit kvar.
 * Båda kom till 2026-11-18, och de skrevs för hand i två repon. Mätt 2026-12-04: de två kopiorna av `emulatorn-ensam.sh`
 * hade redan glidit isär. Appens hade rättelsen för macOS (`pgrep -f` och `ps` i stället för `pgrep -af`), ramverkets inte.
 * `las.sh` fanns bara i appen, så Identitys prov körde utan lås, och det röda i lifehub.identity#210 följde belastningen.
 *
 * Arbetsreglernas regel 2: ETT hem plus en GENERERAD kopia med vakt. Hemmet är ramverkets `scripts/ci/`. Kopian kan inte vara
 * en sökväg in i `node_modules`, eftersom ett jobb anropar skriptet innan något är installerat och appens rot inte har
 * ramverket som beroende.
 *
 * ══ ⛔ VAD DEN GÖR ═══════════════════════════════════════════════════════════════════════════════════
 *
 *   node node_modules/ops-framework/scripts/kanon-ci.mjs            kontrollerar (exit 1 vid avvikelse)
 *   node node_modules/ops-framework/scripts/kanon-ci.mjs --skriv    skriver om kopian ur paketet
 *
 *   --rot=<katalog>     konsumentens rot (förval: nuvarande katalog). Kopian hamnar i <rot>/scripts/ci/.
 *   --kalla=<katalog>   katalogen att läsa ur (förval: paketets egen `scripts/ci/`).
 *
 * Alla `*.sh` i källan följer med. En kopia får en rad direkt efter `#!`-raden som säger vad den är och varifrån. Raden är
 * det som skiljer en kopia från ett handskrivet skript med samma namn, och det som gör att ett skript som tagits bort ur
 * ramverket hittas och fälls. Konsumentens egna skript i `scripts/ci/` (utan raden) rörs aldrig.
 *
 * ══ ⛔ VAD VAKTEN FÄLLER ═════════════════════════════════════════════════════════════════════════════
 *
 *   - en kopia som saknas, eller som skiljer sig från originalet,
 *   - en kopia som inte går att köra (saknar exekveringsbiten),
 *   - en genererad kopia av ett skript som ramverket tagit bort (föräldralös),
 *   - ett handskrivet skript med samma namn som ramverkets (det skrivs aldrig över; ta bort det och kör --skriv).
 *
 * ⛔ GOLV: minst ett skript måste finnas i källan. En vakt som läst noll skript är grön av att inte ha läst något.
 *
 * Exit 0 grönt, 1 avvikelse med fil och åtgärd.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const HAR = path.dirname(fileURLToPath(import.meta.url));

export const MARKOR = "GENERERAD ur ops-framework";

/**
 * Skriptet som det ska se ut hos konsumenten: markören direkt efter `#!`-raden, annars först.
 * @param {string} fil @param {string} text
 */
export function medMarkor(fil, text) {
  const rad = `# ${MARKOR} scripts/ci/${fil}. Rätta aldrig här: ändra i ramverket och kör kanon-ci med --skriv.`;
  if (text.startsWith("#!")) {
    const slut = text.indexOf("\n");
    return slut === -1 ? `${text}\n${rad}\n` : `${text.slice(0, slut + 1)}${rad}\n${text.slice(slut + 1)}`;
  }
  return `${rad}\n${text}`;
}

/** @param {string} abs @returns {boolean} */
const kanKoras = (abs) => (fs.statSync(abs).mode & 0o111) !== 0;

/**
 * @param {{ kalla: string, rot: string, skriv: boolean }} val
 * @returns {{ avvikelser: string[], skrivna: string[], antal: number }}
 */
export function synka({ kalla, rot, skriv }) {
  const skript = fs
    .readdirSync(kalla, { withFileTypes: true })
    .filter((p) => p.isFile() && p.name.endsWith(".sh"))
    .map((p) => p.name)
    .sort();
  /** @type {string[]} */
  const avvikelser = [];
  /** @type {string[]} */
  const skrivna = [];
  const mal = path.join(rot, "scripts", "ci");
  const atgard = "Kör: node node_modules/ops-framework/scripts/kanon-ci.mjs --skriv";

  for (const fil of skript) {
    const abs = path.join(mal, fil);
    const ska = medMarkor(fil, fs.readFileSync(path.join(kalla, fil), "utf8"));
    const finns = fs.existsSync(abs);
    const nu = finns ? fs.readFileSync(abs, "utf8") : "";
    // Ett handskrivet skript med samma namn: det skulle skrivas över, och det är aldrig vakten som får välja bort någons arbete.
    if (finns && !nu.includes(MARKOR)) {
      avvikelser.push(`${path.relative(rot, abs)}: ett handskrivet skript med samma namn som ramverkets. Ta bort det (eller byt namn) och kör med --skriv. Det skrivs inte över.`);
      continue;
    }
    const lika = finns && nu === ska;
    if (lika && kanKoras(abs)) continue;
    if (skriv) {
      fs.mkdirSync(mal, { recursive: true });
      fs.writeFileSync(abs, ska);
      fs.chmodSync(abs, 0o755);
      skrivna.push(path.relative(rot, abs));
    } else if (!finns) avvikelser.push(`${path.relative(rot, abs)}: saknas. ${atgard}`);
    else if (!lika) avvikelser.push(`${path.relative(rot, abs)}: ligger efter originalet i ramverket. ${atgard}`);
    else avvikelser.push(`${path.relative(rot, abs)}: går inte att köra (exekveringsbiten saknas). ${atgard}`);
  }

  // Föräldralösa kopior: ett genererat skript som ramverket inte längre har.
  if (fs.existsSync(mal)) {
    const namnen = new Set(skript);
    for (const post of fs.readdirSync(mal, { withFileTypes: true })) {
      if (!post.isFile() || namnen.has(post.name)) continue;
      const abs = path.join(mal, post.name);
      if (!fs.readFileSync(abs, "utf8").includes(MARKOR)) continue;
      if (skriv) {
        fs.rmSync(abs, { force: true });
        skrivna.push(`${path.relative(rot, abs)} (föräldralös, borttagen)`);
      } else avvikelser.push(`${path.relative(rot, abs)}: en genererad kopia av ett skript som ramverket inte längre har. Kör med --skriv.`);
    }
  }
  return { avvikelser, skrivna, antal: skript.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const flagga = (/** @type {string} */ n) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const rot = path.resolve(flagga("rot") ?? process.cwd());
  const kalla = path.resolve(flagga("kalla") ?? path.join(HAR, "ci"));
  const skriv = argv.includes("--skriv");
  if (!fs.existsSync(kalla)) {
    console.error(`kanon-ci: ${kalla} finns inte. Fel sökväg, inte ett godkänt utfall.`);
    process.exit(1);
  }
  const { avvikelser, skrivna, antal } = synka({ kalla, rot, skriv });
  if (antal < 1) {
    console.error(`kanon-ci: inget skript (*.sh) i ${kalla}. En vakt som läst noll skript är grön av att inte ha läst något.`);
    process.exit(1);
  }
  if (avvikelser.length > 0) {
    console.error(`kanon-ci: ${avvikelser.length} avvikelse(r) i ${path.join(rot, "scripts", "ci")}.\n  ⛔ RÄTTA ALDRIG KOPIAN FÖR HAND. Ändringen hör hemma i ramverket.\n${avvikelser.map((a) => `  - ${a}`).join("\n")}`);
    process.exit(1);
  }
  console.log(
    skriv
      ? `kanon-ci: ${skrivna.length === 0 ? "inget att skriva, kopian var redan i takt" : `skrev ${skrivna.length} fil(er):\n  ${skrivna.join("\n  ")}`} (${antal} skript).`
      : `kanon-ci: ${antal} skript i takt med ramverket (scripts/ci/).`,
  );
}
