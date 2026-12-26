#!/usr/bin/env node
/**
 * Vakt: inga utvecklarord i det användaren ser (0.69.0, #274).
 *
 * ══ ⛔ HÄNDELSEN ═════════════════════════════════════════════════════════
 *
 * CP 2026-10-06 20:12, med en skärmbild av Inställningar i LifeHub: "hela inställnings-panelen är superrörig." Mellan korten
 * stod "Slagen är inte seedade än", "Samlingen är tom, så appen ritar repots standardvärden" och "står däremot i koden
 * (SLAGBETEENDEN)". Varje mening var sann och skriven med omsorg, men för någon som arbetar i koden. För den som öppnar
 * Inställningar säger de bara att något är halvfärdigt, och de gör sidan rörig att läsa.
 *
 * ══ ⛔ VAD SOM RÄKNAS SOM ANVÄNDARTEXT ═════════════════════════════════════
 *
 * Vakten läser inte varje sträng: ett `throw new Error("...samlingen...")` är skrivet för en utvecklare och ska få säga
 * samlingen. Den läser det som ritas:
 *
 *   - JSX-text, alltså det som står mellan två taggar (`<p>Samlingen är tom</p>`);
 *   - en sträng eller mall som ensam står som barn i JSX (`{"..."}`, `{`...`}`);
 *   - båda grenarna i en ternär i ett attribut, en egenskap eller som barn (`title={tom ? "..." : "..."}`);
 *   - ordböckernas `sv:` och `en:` (`ORD_X = { rubrik: { sv: "...", en: "..." } }`), som är så ramverket skriver sina texter;
 *   - värdet på en egenskap eller ett attribut vars namn är en användartext: `title`, `description`, `label`, `placeholder`,
 *     `hint`, `aria-label`, `alt`, `rubrik`, `titel`, `beskrivning`, `hjalp`, `etikett`, och namn som slutar på `Text`,
 *     `Etikett`, `Label`, `Rubrik`, `Titel` eller `Beskrivning`. Både `title="..."` och `title: "..."` räknas, eftersom
 *     ordböcker och texttabeller (`TEXTER = { rubrik: "..." }`) är användartext lika mycket som JSX. ⛔ Ett ensamt `text` räknas
 *     inte: det är namnet på en loggrads meddelande lika ofta som på något som ritas (`{ niva: "info", text: "katalog: ..." }`),
 *     och en vakt som larmar på loggar blir avstängd. Ritas texten hamnar den ändå i JSX, och där läses den.
 *
 * Kommentarer räknas bort (`utanKommentarer`), så ett filhuvud som berättar om seedningen får göra det.
 *
 * Textfunktioner med ett direkt stränguttryck efter pilen läses också, till exempel taggBlir: (tagg) => en malltext.
 * Projektets `taggBlir` och `infoTagg` är användartexter (#1090), inte kodmetadata. Block med `return` analyseras fortfarande inte.
 *
 * ══ ⛔ VAD VAKTEN INTE LÄSER ════════════════════════════════════════════════
 *
 * Mönstren är reguljära uttryck, inte en parser. Följande ritas ändå för användaren men läses INTE, och ett utvecklarord där
 * går igenom grönt (skrivet efter granskningen av PR 278, så att ingen tror att vakten täcker mer än den gör):
 *
 *   - en ternär i flera led (`x ? "a" : y ? "b" : "c"`): mönstret kräver en sträng direkt i båda grenarna, så hela uttrycket
 *     missas, också dess första gren;
 *   - en ternär där ena grenen inte är en sträng (`x ? "a" : null`, `x ? <b>a</b> : "c"`, `x ? t("a") : "b"`): ingen av grenarna läses;
 *   - `&&` (`{tom && "Samlingen är tom"}`), varken som barn eller i ett attribut. Mätt 0.71.1: ingen förekomst som barn i
 *     ramverkets src, så ett mönster hade inte kunnat få ett golv här;
 *   - strängar inuti `${}` i en mall (`${tom ? "a" : "b"}`): allt mellan `${` och `}` räknas som kod och tas bort före läsningen;
 *   - `text:` i ett objekt (`{ niva: "info", text: "..." }`), som är bortvalt med flit, se ovan, och `children=` som prop, som inte
 *     förekommer i ramverket. ⛔ `text=` som JSX-attribut läses sedan 0.282.0, se "TEXT= PÅ EN TAGG" nedan;
 *   - text som byggs någon annanstans och skickas vidare i en variabel, och text som kommer ur en ordbok utan `sv:`/`en:`;
 *   - JSX-text som börjar med `;` direkt efter en tagg (`<b>Anna</b>; samlingen saknas`, eventuellt med `)` före): se "Kod efter ett JSX-uttryck" nedan. Det är priset för att kod inte ska läsas som text. Mätt i ramverkets src 2026-10-29: 96 av 483 JSX-läsningar började med `;`, och alla 96 var kod (`; return (`, `); const klass = ...`).
 *
 * ══ ⛔ KOD EFTER ETT JSX-UTTRYCK ÄR INTE TEXT (0.155.0, #466) ═════════════════════════════════════════════════
 *
 * Mätt i cllp/lifehub.app#487 (2026-10-29): `return <OpsTom />;` följt av `const samlingen = hamta(rader);` slog larm i Kostnader. JSX-textmönstret läser allt mellan en
 * taggs `>` och nästa `<` eller `{`, och efter ett JSX-uttryck som är en hel sats (`return <X />;`) är det som följer kod: `;`, ett nytt uttryck, ett variabelnamn. Appen fick formulera
 * om vyn för att vakten skulle bli grön. Det är fel riktning: vakten mäter användartext och ska inte styra hur koden formas (samma fel hade appens `check-apptext` med `tom ? (`).
 *
 * Rotorsaken är att mönstret inte vet var ett JSX-uttryck slutar. Det vet den inte heller nu (det är ingen parser), men en text som BÖRJAR med `;` (efter noll eller flera `)` och blanksteg) är
 * slutet på en sats och aldrig början på en mening: `return <X />;`, `return (<X />);`, `items.map((i) => <Row key={i} />);`. Hela den läsningen släpps, eftersom allt fram till nästa `<` eller `{`
 * då är kod. Ett `)` utan `;` släpps INTE (`(se <a>länken</a>) samlingen saknas` är en mening), och inte heller `,` eller `.` efter taggen, av samma skäl.
 *
 * Ett nytt mönster läggs till när ett av fallen har hänt i en app, med ett prov i test-guards som är rött utan mönstret.
 *
 * ══ ⛔ TEXT= PÅ EN TAGG ÄR ANVÄNDARTEXT (0.282.0) ════════════════════════════════════════════════
 *
 * CP 2026-12-01 22.55, med en skärmbild från telefonen: "Hämtar gruppens moduler". Texten stod i lifehub.apps `HubView.jsx` som
 * `<OpsVantar text="Hämtar gruppens moduler" />`, och `text` lästes inte alls, så ett nytt ord på listan hade inte fångat den.
 * Skälet att `text` var bortvalt gäller objekt (`{ niva: "info", text: "katalog: ..." }`), inte taggar: `text="..."` på en tagg ritas.
 * Mönstret `textattribut` läser därför bara `text=` utan blanksteg runt `=`, som är hur ett JSX-attribut skrivs. En tilldelning
 * (`const text = "..."`, `text = "..."`) har blanksteg och läses inte, och inte heller `text:`.
 *
 * ══ ⛔ ORDEN ═══════════════════════════════════════════════════════════════
 *
 * seedad, seedade, seedning (och böjningar), samlingen, samlingens, samlingar, samlingarna, samlingarnas, standardvärden, standardvärdena, driftsättning (och
 * driftsätta, driftsätts), repots, Firestore, och ett kodnamn i versaler: ett ord som slutar på BETEENDEN eller RUTTER
 * (`SLAGBETEENDEN`, `SORTRUTTER`) eller två versalord ihop med understreck (`MODUL_TYPER`). Listan är kort med flit: varje ord
 * på den har stått i en app och lästs av en användare. Ett nytt ord läggs till när det har hänt, med sin händelse.
 *
 * ⛔ MODUL, MODULEN, MODULER (0.282.0). CP 2026-12-01 22.55, med en skärmbild från telefonen där det stod "Hämtar gruppens
 * moduler": "Vi har döpt det till verktyg. Viktigt att det är rätt benämningar överallt." Bottenraden har hetat Verktyg sedan 0.227.0
 * (CP 2026-11-14: "Kör på Verktyg"), men tomtexter, rubriker och väntetexter i ramverket och i appen sade fortfarande modul. Koden får
 * heta modul, för det är mekanik (`OpsModulTyper`, `modulerPa`), men det användaren läser heter verktyg, på engelska tools.
 * Därför står modul i alla böjningar och engelskans module och modules på listan. Ett sammansatt ord (`modulval`) fälls inte: `\b`
 * kräver att ordet slutar där, och inget sådant ord har stått i en text.
 *
 * ══ ⛔ GOLV ═══════════════════════════════════════════════════════════════
 *
 * Utan argument läses ramverkets `src` (utom proven) och kräver minst 150 filer. Med argument, en apps källkatalog, är golvet
 * 5 filer. Båda kan sättas med `--golv=N`. Dessutom krävs minst 400 användartexter i ramverket och 10 i en app, och i ramverket ett eget golv per mönster (se MONSTER): läses filerna men
 * hittas inga texter har mönstren slutat matcha. En vakt som blir grön av att ingenting lästes mäter ingenting (regel 4).
 *
 * Kör:  node scripts/check-utvecklarord.mjs                          ramverket
 *       node node_modules/ops-framework/scripts/check-utvecklarord.mjs web/src   en app
 * Exit: 0 grönt, 1 brott med fil, rad och ordet.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { utanKommentarer } from "./lib/kallkod.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Orden. ⛔ Ett nytt ord läggs till med sin händelse, se filhuvudet. */
export const UTVECKLARORD = [
  // #1090, CP:s testsvep: orden beskrev koden i stället för vad personen kan göra.
  /\bProgramåtkomst\b/iu,
  /\bGitHub-kopplingen\b/iu,
  /\b(?:I repot|In the repo)\b/iu,
  /\b(?:projektets adress|project's address)\b/iu,
  /\bBack to Verktyg\b/iu,
  /\b(?:hubbens drift|hub's operations)\b/iu,
  /^["\x27\x60]?\s*(?:Event stream|Händelseström)\s*["\x27\x60]?$/iu,
  /\bseed(?:ad|ade|as|at|ning|ningen|ningar)?\b/i,
  /\bsamling(?:en|ens|ar|arna|arnas)\b/i,
  /\bstandardvärden(?:a)?\b/i,
  /\bdriftsätt\p{L}*/iu,
  /\brepots\b/i,
  /\bFirestore\b/i,
  // ⛔ Verktyg, inte modul (0.282.0, CP 2026-12-01: "Vi har döpt det till verktyg. Viktigt att det är rätt benämningar överallt."). Se filhuvudet.
  /\bmodul(?:en|ens|er|erna|ernas)?\b/i,
  /\bmodules?\b/i,
  /\b[A-ZÅÄÖ]{2,}(?:BETEENDEN|RUTTER)\b/,
  /\b[A-ZÅÄÖ]{2,}_[A-ZÅÄÖ_]{2,}\b/,
];

const NYCKEL = String.raw`(?:title|description|label|placeholder|hint|aria-label|alt|rubrik|titel|beskrivning|hjalp|etikett|taggBlir|infoTagg|[A-Za-z]+(?:Text|Etikett|Label|Rubrik|Titel|Beskrivning|Hint))`;
const LITTERAL = String.raw`("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\x60(?:[^\x60\\]|\\.)*\x60)`;

/**
 * Mönstren, var och ett med sitt eget golv. ⛔ Ett gemensamt golv räckte inte: slutar ETT mönster matcha håller de andra
 * summan uppe, och hålet syns aldrig (granskningen av PR 278, där barnmönstret aldrig hade setts falla). Golven gäller
 * ramverket, där underlaget är känt. I en app är bara summan ett krav, eftersom en app kan sakna t.ex. ternärer helt.
 * Mätt 2026-10-06: attribut 268, ordbok 250, ternar 32, barn 13, jsxtext 112, summa 675. Golven sattes på ungefär hälften, så att en halvering larmar men en vanlig omskrivning inte gör det.
 */
export const MONSTER = [
  {
    namn: "attribut",
    golv: 130,
    // title="...", title={"..."}, title={`...`}, rubrik: "...", hint="...".
    // #1090: även en textfunktion som taggBlir: (tagg) => `...` är användartext.
    re: new RegExp(String.raw`(?:^|[\s{(,])${NYCKEL}\s*(?:=\s*\{?\s*|:\s*(?:(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*)?)${LITTERAL}`, "g"),
  },
  {
    namn: "ordbok",
    golv: 125,
    // ⛔ ORD_X = { rubrik: { sv: "...", en: "..." } }. Det är så ramverkets texter skrivs, och de lästes inte före granskningen.
    re: new RegExp(String.raw`(?:^|[\s{(,])(?:sv|en)\s*:\s*${LITTERAL}`, "g"),
  },
  {
    namn: "ternar",
    golv: 15,
    // title={x ? "..." : "..."}, rubrik: x ? "..." : "...", >{x ? "..." : "..."}. Båda grenarna läses.
    re: new RegExp(String.raw`(?:${NYCKEL}\s*(?:=\s*\{|:)|>\s*\{)[^{}"'\x60;<>]*?\?\s*${LITTERAL}\s*:\s*${LITTERAL}`, "g"),
  },
  {
    namn: "barn",
    golv: 6,
    // En sträng eller mall som ensam barn i JSX: >{"..."}< eller >{`...`}<.
    re: new RegExp(String.raw`>\s*\{\s*${LITTERAL}\s*\}`, "g"),
  },
  {
    namn: "jsxtext",
    golv: 55,
    // JSX-text mellan två taggar. ⛔ `>` måste sluta en tagg: direkt efter ett namn, ett citattecken, `}` eller `/`. Med
    // blanksteg före är det en jämförelse (`text.length > MAX_TEXT`), och efter `=` en pil.
    re: /(?<=[\p{L}\p{N}"'}\/])>([^<>{}]*\p{L}[^<>{}]*)(?=<|\{)/gu,
  },
  {
    namn: "textattribut",
    // ⛔ ETT EGET PROV I STÄLLET FÖR ETT GOLV (cllp/lifehub.app#1769): ramverkets sista `text="…"` flyttades in i ordböcker, så antalet i src är
    // noll och ska vara det. Att mönstret fortfarande läser visas på provraden.
    golv: 0,
    prov: '<OpsVantar text="Hämtar listan" />',
    // ⛔ <OpsVantar text="..." />, text={"..."}, text={`...`} (0.282.0, se "TEXT= PÅ EN TAGG" i filhuvudet). Inget blanksteg runt `=`:
    // det skiljer ett attribut från en tilldelning. Mätt 2026-12-01: 6 i ramverkets src, golvet på hälften som de andra.
    re: new RegExp(String.raw`(?<=\s)text=\{?\s*${LITTERAL}`, "g"),
  },
];

/** En JSX-text som börjar där en sats slutar: `;`, eventuellt efter `)` (`return (<X />);`). Allt fram till nästa `<` eller `{` är då kod. */
const JSX_SATSSLUT = /^\s*\)*\s*;/;

/**
 * Användartexterna i en källfil, med radnummer.
 * @param {string} kallkod
 * @returns {{ rad: number, text: string, monster: string }[]}
 */
export function anvandartexter(kallkod) {
  const kod = utanKommentarer(kallkod);
  /** @type {{ rad: number, text: string, monster: string }[]} */
  const ut = [];
  for (const { namn, re } of MONSTER) {
    for (const traff of kod.matchAll(re)) {
      const rad = kod.slice(0, traff.index).split("\n").length;
      // En ternär har två grenar, alltså två grupper. De andra mönstren har en.
      for (const grupp of traff.slice(1)) {
        // ⛔ KOD EFTER ETT JSX-UTTRYCK (0.155.0, #466): en JSX-text som börjar med `;` (efter noll eller flera `)`) är slutet på en sats, se filhuvudet.
        if (namn === "jsxtext" && JSX_SATSSLUT.test(grupp ?? "")) continue;
        // ⛔ En mall: `${...}` är kod, inte text. Annars blir `${OPS_FRAMEWORK_VERSION}` ett utvecklarord i menyns versionsrad.
        const text = (grupp ?? "").replace(/\$\{[^}]*\}/g, " ");
        if (!text.trim()) continue;
        ut.push({ rad, text, monster: namn });
      }
    }
  }
  return ut;
}

/**
 * Brotten i en källfil.
 * @param {string} kallkod
 * @returns {{ rad: number, ord: string, text: string }[]}
 */
export function utvecklarord(kallkod) {
  /** @type {{ rad: number, ord: string, text: string }[]} */
  const brott = [];
  for (const { rad, text } of anvandartexter(kallkod)) {
    for (const ord of UTVECKLARORD) {
      const m = text.match(ord);
      if (m) brott.push({ rad, ord: m[0], text: text.replace(/\s+/g, " ").trim().slice(0, 100) });
    }
  }
  return brott;
}

/** @param {string} katalog @returns {string[]} */
function kallfiler(katalog) {
  /** @type {string[]} */
  const ut = [];
  for (const namn of fs.readdirSync(katalog, { withFileTypes: true })) {
    const p = path.join(katalog, namn.name);
    if (namn.isDirectory()) {
      if (namn.name === "node_modules" || namn.name === "__tests__" || namn.name.startsWith(".")) continue;
      ut.push(...kallfiler(p));
    } else if (/\.(jsx?|mjs|tsx?)$/.test(namn.name) && !/\.(test|spec)\.[jt]sx?$/.test(namn.name)) {
      ut.push(p);
    }
  }
  return ut;
}

function main() {
  const argv = process.argv.slice(2);
  const golvArg = argv.find((a) => a.startsWith("--golv="));
  const mal = argv.find((a) => !a.startsWith("--"));
  const katalog = mal ? path.resolve(mal) : path.join(rot, "src");
  const golvText = golvArg ? golvArg.slice("--golv=".length) : null;
  // ⛔ `--golv=abc` gav NaN, och `filer.length < NaN` är alltid falskt: ett felstavat golv stängde av golvet utan ett ord.
  if (golvText !== null && !/^\d+$/.test(golvText)) {
    console.error(`check-utvecklarord: RÖTT. --golv=${golvText} är inte ett heltal.`);
    process.exit(1);
  }
  const golv = golvText !== null ? Number(golvText) : mal ? 5 : 150;
  if (!fs.existsSync(katalog)) {
    console.error(`check-utvecklarord: RÖTT. ${katalog} finns inte.`);
    process.exit(1);
  }
  const filer = kallfiler(katalog);
  if (filer.length < golv) {
    console.error(`check-utvecklarord: RÖTT. ${filer.length} källfiler lästa i ${katalog}, väntat minst ${golv}. En vakt utan underlag mäter ingenting.`);
    process.exit(1);
  }
  let texter = 0;
  /** @type {Record<string, number>} */
  const perMonster = Object.fromEntries(MONSTER.map((m) => [m.namn, 0]));
  // ⛔ ETT ANDRA GOLV, PÅ TEXTERNA: slutar mönstren matcha blir filerna lästa men inga texter funna, och vakten grön av tomhet.
  const golvTexter = mal ? 10 : 400;
  /** @type {string[]} */
  const rader = [];
  for (const fil of filer) {
    const kod = fs.readFileSync(fil, "utf8");
    for (const t of anvandartexter(kod)) {
      texter += 1;
      perMonster[t.monster] += 1;
    }
    for (const b of utvecklarord(kod)) rader.push(`  ${path.relative(process.cwd(), fil)}:${b.rad}: "${b.ord}" i "${b.text}"`);
  }
  if (texter < golvTexter) {
    console.error(`check-utvecklarord: RÖTT. Bara ${texter} användartexter hittades i ${filer.length} filer, väntat minst ${golvTexter}. Mönstren läser inte längre det som ritas.`);
    process.exit(1);
  }
  if (!mal) {
    const tunna = MONSTER.filter((m) => perMonster[m.namn] < m.golv || (m.prov !== undefined && !new RegExp(m.re.source, m.re.flags).test(m.prov)));
    if (tunna.length > 0) {
      for (const m of tunna) console.error(`check-utvecklarord: RÖTT. Mönstret "${m.namn}" hittade ${perMonster[m.namn]} texter i ramverket, väntat minst ${m.golv}. Det läser inte längre det det ska.`);
      process.exit(1);
    }
  }
  if (rader.length > 0) {
    console.error(`check-utvecklarord: RÖTT. ${rader.length} utvecklarord i användartext. Skriv om texten för den som använder appen, eller ta bort den:`);
    for (const r of rader) console.error(r);
    process.exit(1);
  }
  const fordelning = MONSTER.map((m) => `${m.namn} ${perMonster[m.namn]}`).join(", ");
  console.log(`check-utvecklarord: ${filer.length} källfiler, ${texter} användartexter lästa (${fordelning}), inga utvecklarord.`);
}

/*
 * ⛔ MAIN VIA REALPATH (0.92.0). test-guards kopierar vakten till os.tmpdir().
 * På macOS är det /var/folders → /private/var/folders. Då skiljer sig
 * import.meta.url och process.argv[1] utan realpath, main() körs aldrig,
 * exit blir 0, och golvet per mönster ser grönt ut trots att det inte mättes.
 */
function arHuvudmodul() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(path.resolve(process.argv[1]));
  } catch {
    return fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
  }
}
if (arHuvudmodul()) main();
