/**
 * Taket för appikonerna i toppraden mot en byggd dist (0.177.0): MÄTNING.
 *
 * Kör: npm run build && node scripts/huvudmeny-matt.mjs [--bevisa]   (`npm run check:huvudmeny` kör båda, i `check:all`)
 *
 * ⛔ HÄNDELSEN: CP 2026-11-02 20:58, med en skärmbild från telefonen. Sju appar hade "Visa i huvudmenyn" och toppraden klippte den sista ikonen. CP:s beslut ("4, kör"):
 * man får välja fyra (`HUVUDMENY_MAX`, src/lib/modulinstallningar.js), och hur många som SYNS följer bredden. Båda tal ska mätas, inte antas.
 *
 *   1. KAPACITET: största antal appikoner som ryms i toppraden vid 320, 360, 390, 768, 1024 och 1280 px, tillsammans med hemikon, gruppmärke, Inkorg som åtgärd och
 *      avatar (scenen `kapacitet` i scripts/lib/huvudmeny-yta.jsx, där ikonerna INTE bär `kvarIHuvudet` så skalet inte kan dölja eller kapa dem). "Ryms" är samma mått
 *      som hemikon-montage.mjs: raden rullar inte i sidled, ingen kontroll sticker ut eller ligger över en annan, och klungan tränger inte in i radens högerpadding.
 *      Tabellen i `HUVUDMENY_MAX` (1 vid 320, 2 vid 360, 3 vid 390 och 768, fler än 4 från 1024) är det här utfallet, och dold-klasserna i `HUVUDMENY_BREDDSTEG` är byggda på den.
 *   2. TAKET I BRUK, med fyra och med sju fästa appar (CP:s har sju), vid 15 bredder runt varje brytpunkt (320, 340, 359, 360, 375, 389, 390, 414, 600, 767, 768, 1000, 1023, 1024, 1280):
 *      a. Toppraden ska rymmas: ingen rullning, ingen klippning, inget överlapp (RÖTT annars, utom 320 px, se nedan).
 *      b. ⛔ VARJE APP STÅR PÅ EXAKT ETT STÄLLE: som synlig ikon i toppraden eller som synlig ikon bakom « (0.247.0, cllp/lifehub.app#909, CP: "fälla ut med en <<
 *         som visar fler i sidled"). Aldrig på båda och aldrig på inget, och ALDRIG som en rad i Meny (bottenradens ark under 768 px, huvudets meny från 768 px), där appen låg
 *         till och med 0.246. Det är det som gör att en dold ikon inte försvinner.
 *      c. Med sju: de efter de första fyra står bakom « på alla bredder.
 *      d. ⛔ INGEN SYNLIG RUBRIK ÖVER DOLDA RADER (granskningen av 360f0ed): en avdelning i Meny som syns och har länkar ska ha minst en synlig länk. Mäts också utan Sök och
 *         Fråga (`utanSok`, som en app utan flyttade åtgärder), för annars är avdelningen "Appen" aldrig tom: de flyttas dit som rader som alltid syns. Fyra, tre och två
 *         fästa appar, och sju, vid alla bredder. Gäller bottenradens Meny (under 768 px) och "Fler appar" i huvudets meny (från 768 px).
 *      e. Synliga ikoner får aldrig vara fler än kapaciteten vid bredden. Är de färre skrivs en varning (en tom plats är ett val, inget brott).
 *      f. ⛔ LIFEHUBS TOPPRAD, MED TEMAKNAPPEN (cllp/lifehub.app#909, CP 2026-11-24 22.22 i iPhone-appen: ingen «, men raden rullade några pixlar). LifeHub har
 *         temaknappen OCH Inkorg som åtgärder, och temaknappen är ingen `OpsIconLink` och flyttas aldrig. Banden (`HUVUDMENY_BAND`) mättes med EN åtgärd och
 *         räknar bara appikonerna, så vid 390 px sade de "tre ryms": raden rullade 8 px (5 px vid 393), och klungan låg 34 px in i högerpaddingen. Skalets
 *         `useToppradRyms` mäter raden och flyttar ikoner bakom « tills den ryms. Scenen `tema` med tre, fyra och sju appar vid alla bredder:
 *         raden rullar aldrig, inget sticker ut och varje app står på exakt ett ställe. Kroken måste ha satt ett tak i minst sex mätpunkter (golv), och den får
 *         ALDRIG sätta ett tak i scenerna utan tema, för där är raden exakt den banden mättes på och ett tak betyder att banden är fel.
 *         ⛔ KÄND SKULD MED TEMA, MED TAK (`SKULD_TAK`, får bara sjunka): vid 320 px tränger klungan 12 px in i paddingen fast ingen appikon står kvar att
 *         flytta (hem, gruppmärke, tema, Inkorg, « och avatar är 306 px), och vid 768 och 1024 px överlappar flikarna gruppväxlaren och temaknappen. Raden rullar
 *         inte i något av fallen, och de fanns före 0.260.0. De är inte #909 och rättas inte här.
 *   3. BREDDEN ÄNDRAS: samma sida med LifeHubs rad vid 390, 430, 390, 360, 1280 och 393 px (telefonen vrids). Raden rullar aldrig, och vid 430 och 1280 px står alla
 *      tre apparna i toppraden igen utan «. Krokens tak gäller bredden det mättes vid.
 *
 * 320 px: tabellen säger 1, och dold-klasserna visar 1 där också. Klungan tränger in 0 px. Mäts som alla andra bredder.
 *
 * ⛔ GOLV: minst 54 kapacitets- och 90 bruksmätpunkter måste ha hittat huvudet och minst en kontroll i det.
 * ⛔ BEVISET ÅT MOTSATT HÅLL (`--bevisa`), fyra gånger: (1) dold-klassen på ikon 1 sätts ur spel vid 320 px, och mätaren MÅSTE bli röd (raden klipps, appen står på två ställen).
 *    (2) den omvända klassen tas bort ur ikon 1 bakom « vid 400 px, och mätaren MÅSTE bli röd (appen står på två ställen). (3) « döljs vid 400 px, och mätaren MÅSTE bli röd (de
 *    dolda apparna står ingenstans). (4) LifeHubs rad vid 390 px med krokens tak upphävt (ikonerna den gömt tas fram, « döljs), och mätaren MÅSTE bli
 *    röd (raden rullar). Och utan kroken, mot dist från 0.259.0: scenen `tema` gav 25 röda mätpunkter, bland dem raden som rullar 8 px vid 390 px.
 *    En mätare som aldrig sett ett fel är ingen vakt (regel 4).
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startaWebblasare } from "./lib/matVyport.mjs";
import { byggYta } from "./lib/byggYta.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bevisa = process.argv.includes("--bevisa");

const { sida: grundsida, stada } = await byggYta({ rot, yta: "scripts/lib/huvudmeny-yta.jsx", namn: "huvudmeny" });
const sida = (/** @type {Record<string, unknown>} */ v) => grundsida.replace('<div id="root"></div>', `<div id="root"></div><script>${Object.entries(v).map(([k, x]) => `window.__${k}=${JSON.stringify(x)};`).join("")}</script>`);
const { browser, varifran } = await startaWebblasare();
console.log(`webbläsare: ${varifran}`);

/** Mäter huvudet. Allt mäts i sidan, så att samma mätare används överallt. */
function mat() {
  const dok = document.documentElement;
  const rad = document.querySelector("header > div");
  const syns = [...document.querySelectorAll("header a, header button")].filter((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
  });
  const poster = syns.map((el) => {
    const r = el.getBoundingClientRect();
    return { namn: (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30), x: r.x, r: r.right, y: r.y, b: r.bottom };
  });
  const par = [];
  for (let i = 0; i < poster.length; i++) for (let j = i + 1; j < poster.length; j++) {
    const dx = Math.min(poster[i].r, poster[j].r) - Math.max(poster[i].x, poster[j].x);
    const dy = Math.min(poster[i].b, poster[j].b) - Math.max(poster[i].y, poster[j].y);
    if (dx > 0.5 && dy > 0.5) par.push(`${poster[i].namn} x ${poster[j].namn}`);
  }
  const APPAR = ["Bibliotek", "Meddelanden", "Ekonomi", "Recept", "Agenter", "Foton", "Planering", "Resor", "Kalendrar", "Budget"];
  return {
    sida: dok.scrollWidth - dok.clientWidth,
    rad: rad ? rad.scrollWidth - rad.clientWidth : null,
    langstUt: Math.max(0, ...poster.map((p) => p.r)),
    inneKant: rad ? rad.getBoundingClientRect().right - parseFloat(getComputedStyle(rad).paddingRight) : null,
    antal: poster.length,
    par,
    max: /** @type {any} */ (window).__max,
    apparIHuvudet: APPAR.filter((n) => poster.some((p) => p.namn === n)),
  };
}

/** @param {Awaited<ReturnType<typeof mat>>} m @param {number} bredd @returns {string[]} */
function brott(m, bredd) {
  /** @type {string[]} */
  const fil = [];
  if (m.antal < 2) fil.push(`bara ${m.antal} kontroller i huvudet, väntat minst 2`);
  if (m.sida > 0) fil.push(`sidan rullar i sidled (${m.sida})`);
  if (m.rad !== null && m.rad > 0) fil.push(`raden rullar i sidled (${m.rad})`);
  if (m.langstUt > bredd + 0.5) fil.push(`en kontroll sticker ut till ${m.langstUt.toFixed(0)} av ${bredd}`);
  if (m.inneKant !== null && m.langstUt > m.inneKant + 0.5) fil.push(`klungan tränger in i högerpaddingen: ${m.langstUt.toFixed(0)} mot innekant ${m.inneKant.toFixed(0)}`);
  if (m.par.length) fil.push(`överlapp: ${m.par.join("; ")}`);
  return fil;
}

/** @param {number} bredd @param {Record<string, unknown>} v */
async function rita(bredd, v) {
  const context = await browser.newContext({ viewport: { width: bredd, height: 844 }, deviceScaleFactor: 1, colorScheme: "light" });
  const page = await context.newPage();
  /** @type {string[]} */
  const sidfel = [];
  page.on("pageerror", (e) => sidfel.push(e.message));
  await page.setContent(sida(v), { waitUntil: "load" });
  await page.waitForSelector("[data-huvudmeny-yta]", { state: "attached", timeout: 8000 }).catch(() => {
    throw new Error(`${JSON.stringify(v)} ${bredd}: skalet ritades inte. ${sidfel.join("\n")}`);
  });
  await page.waitForTimeout(120);
  return { page, context, sidfel };
}

const APPNAMN = ["Bibliotek", "Meddelanden", "Ekonomi", "Recept", "Agenter", "Foton", "Planering"];

/**
 * Öppnar Meny på bredden (bottenradens ark under 768 px, huvudets meny från 768 px) och ger namnen på de rader som SYNS, samt de avdelningar som syns med länkar men utan en enda synlig länk.
 * @param {import("playwright").Page} page @param {number} bredd @returns {Promise<{ rader: string[], tomma: string[] }>}
 */
async function synligaMenyrader(page, bredd) {
  try {
    if (bredd < 768) {
      await page.getByRole("navigation", { name: "Snabbnavigering" }).getByRole("button", { name: "Meny" }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 4000 });
      return await page.evaluate(() => {
        const syns = (/** @type {Element} */ e) => e.getBoundingClientRect().height > 0;
        const dialog = document.querySelector('[role="dialog"]');
        const rader = [...(dialog?.querySelectorAll("a") ?? [])].filter(syns).map((a) => (a.getAttribute("aria-label") || a.textContent || "").trim());
        const tomma = [...(dialog?.querySelectorAll("[data-meny-avdelning]") ?? [])]
          .filter((d) => syns(d) && d.querySelector("a") && ![...d.querySelectorAll("a")].some(syns))
          .map((d) => d.getAttribute("data-meny-avdelning") ?? "?");
        return { rader, tomma };
      });
    }
    await page.locator("header").getByRole("button", { name: /fler åtgärder/ }).click();
    await page.waitForSelector('[role="dialog"], [data-radix-popper-content-wrapper]', { timeout: 4000 });
    // Överskottet bor i en egen navigering; saknas den finns inga rader, och det är inget fel för en grupp inom taket.
    return await page.evaluate(() => {
      const syns = (/** @type {Element} */ e) => e.getBoundingClientRect().height > 0;
      const nav = document.querySelector("[data-huvudmeny-overskott]");
      const lankar = [...(nav?.querySelectorAll("a") ?? [])];
      return { rader: lankar.filter(syns).map((a) => (a.textContent || "").trim()), tomma: nav && syns(nav) && lankar.length > 0 && !lankar.some(syns) ? ["huvudmeny-overskott"] : [] };
    });
  } catch {
    return { rader: [], tomma: [] };
  }
}

/** Raderna bär ikonens initial före namnet (scenens OpsIdentity) och ibland räknaren efter, så namnet söks inuti. Appnamnen är inte delar av varandra. @param {string[]} rader @param {string} namn */
const harRad = (rader, namn) => rader.some((r) => r.includes(namn));

/**
 * Öppnar « om den syns och ger namnen på apparna som SYNS i raden bakom den (0.247.0, #909). Stänger raden igen, så att Meny kan öppnas efteråt.
 * @param {import("playwright").Page} page @returns {Promise<{ knapp: boolean, appar: string[] }>}
 */
async function bakomFler(page) {
  const knapp = page.locator("header [data-huvudmeny-fler-knapp]");
  if (!(await knapp.count()) || !(await knapp.isVisible())) return { knapp: false, appar: [] };
  await knapp.click();
  await page.waitForSelector("[data-huvudmeny-fler-rad]", { timeout: 4000 });
  const appar = await page.$$eval("[data-huvudmeny-fler-rad] a", (as) => as.filter((a) => a.getBoundingClientRect().width > 0).map((a) => (a.getAttribute("aria-label") || a.textContent || "").trim()));
  await page.keyboard.press("Escape");
  await page.waitForSelector("[data-huvudmeny-fler-rad]", { state: "detached", timeout: 4000 }).catch(() => {});
  return { knapp: true, appar };
}

/**
 * Mäter en bredd med `antal` fästa appar: raden, och var varje app står.
 * @param {number} bredd @param {number} antal @param {((page: import("playwright").Page) => Promise<void>) | undefined} [forandra] Ändrar sidan före mätningen (bara beviset). @param {boolean} [utanSok] Ingen Sök och Fråga: inga flyttade åtgärder i Meny.
 * @param {boolean} [tema] Temaknappen först i `actions`, som i LifeHub: en åtgärd till i raden, som banden inte räknar (#909, 2026-11-24).
 */
async function matBruk(bredd, antal, forandra, utanSok = false, tema = false) {
  const { page, context, sidfel } = await rita(bredd, { lage: "tak", antal, utanSok, tema });
  if (forandra) await forandra(page);
  const m = await page.evaluate(mat);
  const tak = await page.evaluate(() => document.querySelector("header > div")?.getAttribute("data-topprad-tak") ?? null);
  const fler = await bakomFler(page);
  const { rader, tomma } = await synligaMenyrader(page, bredd);
  await context.close();
  /** @type {string[]} */
  const f = [];
  if (sidfel.length) f.push(`sidfel: ${sidfel.join("; ")}`);
  f.push(...brott(m, bredd));
  /** @type {string[]} */
  const placering = [];
  for (const namn of APPNAMN.slice(0, antal)) {
    const iHuvud = m.apparIHuvudet.includes(namn);
    const bakom = fler.appar.includes(namn);
    const iMeny = harRad(rader, namn);
    placering.push(`${namn}:${iHuvud ? "H" : ""}${bakom ? "F" : ""}${iMeny ? "M" : ""}`);
    if (iHuvud && bakom) f.push(`${namn} står på TVÅ ställen (toppraden och bakom «)`);
    if (!iHuvud && !bakom) f.push(`${namn} står INGENSTANS (varken i toppraden eller bakom «)`);
    if (iMeny) f.push(`${namn} står som en rad i Meny, och apparna ska ligga bakom « (#909)`);
  }
  if (fler.knapp && fler.appar.length === 0) f.push("« syns men har inga appar bakom sig");
  // Med fler än taket ska de efter de första `max` stå bakom «.
  for (const namn of APPNAMN.slice(m.max, antal)) if (!fler.appar.includes(namn)) f.push(`${namn} (efter de första ${m.max}) saknas bakom «`);
  if (m.apparIHuvudet.length > m.max) f.push(`${m.apparIHuvudet.length} appikoner i toppraden, taket är ${m.max}`);
  for (const d of tomma) f.push(`avdelningen "${d}" i Meny syns med sin rubrik men utan en enda synlig rad`);
  return { m, f, placering, rader, fler, tak };
}

if (bevisa) {
  const forsta = await rita(360, { lage: "kapacitet", antal: 0 });
  const max = (await forsta.page.evaluate(mat)).max;
  await forsta.context.close();
  /** @type {string[]} */
  const falsk = [];
  // (1) Dold-klassen av ikon 1 biter inte vid 320 px: två ikoner där bara en ryms.
  // ⛔ FELET MÅSTE STÅ KVAR (cllp/lifehub.app#1736). Förut togs klassen bort ur elementet, och det felet LAGAR skalet: ikonen byter storlek, `useToppradRyms`
  // mäter om och gömmer den igen i nästa bildruta (mätt: bruten 0 ms, taket 0 satt och ikonen borta 14 till 21 ms senare). Hann bildrutan före mätningen
  // var raden hel och beviset grönt: 15 av 100 utan last, 180 av 250 med tre lastprocesser. Nu är det en CSS-regel som kroken inte rår på, som ett band
  // som ritas fel, och två bildrutor får gå innan det mäts. Skälen krävs vid namn, så att ett annat fel inte räknas som beviset.
  const ett = await matBruk(320, max, (page) => page.evaluate(async () => {
    if (!document.querySelector('[data-huvudmeny-plats="1"]')) throw new Error("ikon 1 saknar omslag");
    const stil = document.createElement("style");
    stil.textContent = '[data-huvudmeny-plats="1"] { display: contents !important; }';
    document.head.append(stil);
    for (let i = 0; i < 2; i += 1) await new Promise((klar) => requestAnimationFrame(klar));
  }));
  const klipps = ett.f.some((x) => x.includes("rullar i sidled") || x.includes("högerpaddingen"));
  const tva = ett.f.some((x) => x.includes("TVÅ ställen"));
  console.log(`bevis 1: dold-klassen satt ur spel på ikon 1 vid 320 px: ${klipps && tva ? `RÖTT som väntat (${ett.f.join(" | ")})` : `GRÖNT, och det är fel (${ett.f.join(" | ") || "inga brott"})`}`);
  if (!klipps || !tva) falsk.push("bevis 1");
  // (2) Den omvända klassen borttagen ur ikon 1 bakom « vid 400 px: Meddelanden står i toppraden och bakom «.
  {
    const { page, context } = await rita(400, { lage: "tak", antal: max });
    const m = await page.evaluate(mat);
    await page.locator("header [data-huvudmeny-fler-knapp]").click();
    await page.waitForSelector("[data-huvudmeny-fler-rad]", { timeout: 4000 });
    await page.evaluate(() => {
      const el = document.querySelector('[data-huvudmeny-fler-rad] [data-huvudmeny-fler-plats="1"]');
      if (el) el.className = el.className.replace("min-[390px]:max-lg:hidden", "");
      else throw new Error("ikon 1 saknar omslag bakom «");
    });
    const bakom = await page.$$eval("[data-huvudmeny-fler-rad] a", (as) => as.filter((a) => a.getBoundingClientRect().width > 0).map((a) => (a.getAttribute("aria-label") || a.textContent || "").trim()));
    await context.close();
    const dubbel = m.apparIHuvudet.includes("Meddelanden") && bakom.includes("Meddelanden");
    console.log(`bevis 2: den omvända klassen borttagen ur ikon 1 bakom « vid 400 px: ${dubbel ? "RÖTT som väntat (Meddelanden står på TVÅ ställen)" : "GRÖNT, och det är fel"}`);
    if (!dubbel) falsk.push("bevis 2");
  }
  // (3) « dold vid 400 px: de appar som inte ryms står ingenstans.
  {
    const tre = await matBruk(400, max, (page) => page.evaluate(() => {
      const el = document.querySelector("header [data-huvudmeny-fler]");
      if (el) el.className = `${el.className} hidden`;
      else throw new Error("« saknas vid 400 px");
    }));
    const ingenstans = tre.f.some((x) => x.includes("INGENSTANS"));
    console.log(`bevis 3: « dold vid 400 px: ${ingenstans ? `RÖTT som väntat (${tre.f.join(" | ")})` : "GRÖNT, och det är fel"}`);
    if (!ingenstans) falsk.push("bevis 3");
  }
  // (4) LifeHubs topprad (tema och Inkorg, tre appar) vid 390 px, där banden säger att tre ryms och de inte gör det (#909, 2026-11-24). Kroken har flyttat
  // ikoner bakom «. Den sista ikonen som kroken gömt tas fram igen, som utan kroken, och mätaren MÅSTE bli röd (raden rullar).
  {
    const fyra = await matBruk(390, 3, (page) => page.evaluate(() => {
      const rad = document.querySelector("header > div");
      if (!rad?.getAttribute("data-topprad-tak")) throw new Error("kroken satte inget tak vid 390 px med tema, och då finns inget att bevisa");
      const gomda = [...document.querySelectorAll("header [data-huvudmeny-plats]")].filter((el) => el.classList.contains("hidden"));
      for (const el of gomda) el.classList.remove("hidden");
      const fler = document.querySelector("header [data-huvudmeny-fler]");
      if (fler) fler.classList.add("hidden");
    }), false, true);
    const rullar = fyra.f.some((x) => x.includes("rullar i sidled"));
    console.log(`bevis 4: krokens tak upphävt vid 390 px med tema: ${rullar ? `RÖTT som väntat (${fyra.f.join(" | ")})` : "GRÖNT, och det är fel"}`);
    if (!rullar) falsk.push("bevis 4");
  }
  await browser.close();
  stada();
  if (falsk.length) {
    console.error(`huvudmeny-matt --bevisa: mätaren blev inte röd i ${falsk.join(", ")}. Den mäter då inte att ikonerna klipps eller dubbleras.`);
    process.exit(1);
  }
  process.exit(0);
}

/** @type {string[]} */
const fel = [];
let punkter = 0;

// ── 1. KAPACITET ─────────────────────────────────────────────────────────────────────────────────────────
const KAP_BREDDER = [320, 360, 390, 768, 1024, 1280];
/** @type {Record<number, number>} */
const kapacitet = {};
let max = NaN;
for (const bredd of KAP_BREDDER) {
  let storst = -1;
  const rad = [];
  for (let n = 0; n <= 8; n++) {
    const { page, context, sidfel } = await rita(bredd, { lage: "kapacitet", antal: n });
    const m = await page.evaluate(mat);
    await context.close();
    max = m.max;
    if (sidfel.length) fel.push(`kapacitet ${bredd}/${n}: sidfel ${sidfel.join("; ")}`);
    if (m.antal >= 2) punkter++;
    const ryms = brott(m, bredd).length === 0;
    rad.push(`${n}${ryms ? "+" : "-"}`);
    if (ryms) storst = n;
  }
  kapacitet[bredd] = storst;
  console.log(`kapacitet ${String(bredd).padStart(4)} px: ryms ${storst} appikoner (${rad.join(" ")}, + ryms, - klipps)`);
}
if (!Number.isInteger(max) || max < 1) fel.push(`HUVUDMENY_MAX lästes som ${max}. Ett tak ska vara ett heltal från 1.`);
console.log(`HUVUDMENY_MAX = ${max}`);

// ── 2. TAKET I BRUK ──────────────────────────────────────────────────────────────────────────────────────
const BRUKS_BREDDER = [320, 340, 359, 360, 375, 389, 390, 393, 402, 414, 430, 600, 767, 768, 1000, 1023, 1024, 1280];
/** Kapaciteten vid en bredd: den närmaste uppmätta bredden under eller på den. @param {number} bredd */
const kapVid = (bredd) => kapacitet[[...KAP_BREDDER].reverse().find((b) => b <= bredd) ?? 320];
/** Fyra, tre och två fästa appar och sju, med och utan Sök/Fråga (flyttade åtgärder i Meny). */
/** ⛔ Och LifeHubs topprad (#909, CP 2026-11-24 i iPhone-appen): temaknappen och Inkorg, med tre, fyra och sju appar. Banden räknar bara appikonerna och mättes med EN åtgärd. */
const BRUK = /** @type {Array<[number, boolean, boolean?]>} */ ([[Math.min(4, max), false], [7, false], [4, true], [3, true], [2, true], [7, true], [3, true, true], [4, true, true], [7, false, true]]);
let krokTak = 0;
/** @type {string[]} */
const skuld = [];
for (const [antal, utanSok, tema = false] of BRUK) {
  for (const bredd of BRUKS_BREDDER) {
    const { m, f, placering, fler, tak } = await matBruk(bredd, antal, undefined, utanSok, tema);
    if (tak !== null) krokTak++;
    // ⛔ BANDEN SKA STÄMMA FÖR SCENEN DE MÄTTES PÅ. Utan tema är raden exakt den kapaciteten mättes med, och behöver kroken gripa in där är banden fel.
    if (!tema && tak !== null) f.push(`kroken satte tak ${tak}: banden i HUVUDMENY_BAND stämmer inte med scenen de mättes på`);
    if (m.antal >= 2) punkter++;
    const synliga = m.apparIHuvudet.length;
    const cap = kapVid(bredd);
    // ⛔ « TAR EN PLATS (0.247.0, #909): ryms inte alla syns cap - 1 ikoner och «.
    const platser = synliga + (fler.knapp ? 1 : 0);
    if (platser > cap) f.push(`${synliga} synliga appikoner${fler.knapp ? " och «" : ""} men bara ${cap} platser vid ${bredd} px`);
    const vantat = antal <= Math.min(cap, max) ? antal : Math.min(cap - 1, max);
    // Med tema är kapaciteten (mätt med EN åtgärd) inte raden som ritas, så "hade rymts" vore en gissning. Där avgör kroken, och utfallet står i loggen.
    const varning = !tema && synliga < vantat ? `  VARNING: ${synliga} syns men ${vantat} hade rymts${antal > vantat ? " bredvid «" : ""}` : "";
    // ⛔ KÄND SKULD MED TEMA, INTE #909 (se filhuvudet, punkt f): klungan i högerpaddingen vid 320 px när ingen appikon finns kvar att flytta, och
    // överlapp mellan flikarna och klungan vid 768 och 1024 px. Raden rullar inte i något av fallen. Räknas mot `SKULD_TAK`, som bara får sjunka.
    const arSkuld = (/** @type {string} */ x) => tema && (x.includes("tränger in i högerpaddingen") || x.startsWith("överlapp:"));
    const roda = f.filter((x) => !arSkuld(x));
    const kanda = f.filter(arSkuld);
    console.log(`bruk ${String(antal).padStart(1)} appar${utanSok ? " utan sök" : ""}${tema ? " med tema" : ""} ${String(bredd).padStart(4)} px: ${synliga} i toppraden${fler.knapp ? ` och « med ${fler.appar.length}` : ""} (ryms ${cap}${tak !== null ? `, kroken satte tak ${tak}` : ""}), längst ut ${m.langstUt.toFixed(0)} av ${m.inneKant === null ? "?" : m.inneKant.toFixed(0)}${roda.length ? `  ROTT: ${roda.join(" | ")}` : ""}${kanda.length ? `  SKULD: ${kanda.join(" | ")}` : ""}${varning}`);
    if (antal === 7 && !utanSok && (bredd === 360 || bredd === 768)) console.log(`   ${placering.join(" ")}   (H toppraden, F bakom «, M Meny)`);
    const namn = `bruk ${antal} appar${utanSok ? " utan sök" : ""}${tema ? " med tema" : ""} ${bredd}`;
    for (const x of roda) fel.push(`${namn}: ${x}`);
    for (const x of kanda) skuld.push(`${namn}: ${x}`);
  }
}

if (punkter < 54 + 90) {
  console.error(`huvudmeny-matt: bara ${punkter} mätpunkter, väntat ${54 + 90}. En vakt som mäter färre är grön av att ingenting lästes.`);
  process.exit(1);
}
// ── 3. BREDDEN ÄNDRAS (telefonen vrids) ──────────────────────────────────────────────────────────────────────
// ⛔ Krokens tak gäller bredden det mättes vid. Första versionen mätte inte om när den kom tillbaka till 390 px från 430, och raden rullade 8 px igen.
// LifeHubs rad med tre appar: 390, 430, 390, 360, 1280, 393. Raden får aldrig rulla, och vid 430 och 1280 ska alla tre synas igen, utan «.
{
  const { page, context, sidfel } = await rita(390, { lage: "tak", antal: 3, utanSok: true, tema: true });
  for (const bredd of [390, 430, 390, 360, 1280, 393]) {
    await page.setViewportSize({ width: bredd, height: 844 });
    await page.waitForTimeout(150);
    const m = await page.evaluate(mat);
    const fler = await page.locator("header [data-huvudmeny-fler-knapp]").isVisible().catch(() => false);
    const f = brott(m, bredd);
    if ((bredd === 430 || bredd === 1280) && (m.apparIHuvudet.length !== 3 || fler)) f.push(`${m.apparIHuvudet.length} appikoner${fler ? " och «" : ""}, väntat alla tre utan «`);
    if (m.antal >= 2) punkter++;
    console.log(`bredden ändras till ${String(bredd).padStart(4)} px: ${m.apparIHuvudet.length} i toppraden${fler ? " och «" : ""}, raden ${m.rad}${f.length ? `  ROTT: ${f.join(" | ")}` : ""}`);
    for (const x of f) fel.push(`bredden ändras till ${bredd}: ${x}`);
  }
  if (sidfel.length) fel.push(`bredden ändras: sidfel ${sidfel.join("; ")}`);
  await context.close();
}

await browser.close();
stada();

// 0.312.0 (#727): sänkt 7 till 3. Huset flyttade från vänstercellen (gap 8 px) till högerklungan (gap 2 px), och surfplattan tar en åtgärd
// mindre med huset (`ATGARDER_SURF_HEM`): fyra av de kända överlappen vid 768 och 1024 px försvann.
const SKULD_TAK = 3;
if (skuld.length > SKULD_TAK) fel.push(`${skuld.length} kända skulder med tema, taket är ${SKULD_TAK} och får bara sjunka`);
else if (skuld.length < SKULD_TAK) fel.push(`skulden med tema har sjunkit till ${skuld.length}: sänk SKULD_TAK till ${skuld.length}, annars kan den växa tillbaka utan att något blir rött`);
// ⛔ GOLV FÖR KROKEN: med tema vid 390 och 393 px rullar raden utan den (8 och 5 px, mätt 2026-11-24). Satte den inget tak där mättes den inte.
if (krokTak < 6) fel.push(`kroken satte tak i ${krokTak} mätpunkter med tema, väntat minst 6 (390 och 393 px med tre, fyra och sju appar)`);
console.log(`kroken (useToppradRyms) satte tak i ${krokTak} mätpunkter`);
if (fel.length) {
  console.error(`\nhuvudmeny-matt: ${fel.length} brott.\n${fel.map((x) => `  - ${x}`).join("\n")}`);
  process.exit(1);
}
console.log(`huvudmeny-matt: ${punkter} mätpunkter, inga brott.`);
process.exit(0);
