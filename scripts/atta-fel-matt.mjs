#!/usr/bin/env node
/**
 * Vakt: fyra av de åtta felen i cllp/lifehub.app#1366, mätta i en riktig webbläsare mot en byggd dist (0.329.0).
 *
 * Kör:  npm run build && node scripts/atta-fel-matt.mjs
 *       node scripts/atta-fel-matt.mjs --dist <fil>      mät en annan byggd version (röd-beviset mot origin/main, regel 4)
 *       node scripts/atta-fel-matt.mjs --bilder <mapp>   skriver skärmbilderna dit (ljust och mörkt)
 *
 * ══ VAD DEN MÄTER ══════════════════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   PUNKT 2, KALENDERNS FILTER (390 px, 600 och 844 px höga, tolv kalendrar): rullgardinerna "Kalendrar" och "Typ och status" ligger UNDER sin knapp (överkanten
 *     högst 12 px under knappens underkant), håller 8 px till fönstrets sidor och slutar ovanför bottenradens översta kontroll. Till 0.328.0 var rutan `max-h-[70vh]`
 *     oavsett utrymmet, Radix räknar bara fönstrets kanter, och bottenraden ligger ovanpå sidan: rutan växte ned under den, och låg mot fönstrets vänsterkant.
 *   PUNKT 3, LÅNGTRYCK I IDAG (390 x 844, pekskärm): rutan Öppna/Dela för en rad ligger vid raden som hölls in: aldrig över den, högst 12 px från dess över- eller
 *     underkant, inom fönstret och ovanför bottenraden. Förankrad vid fingrets punkt började rutan på fingret och täckte radens undre halva, och för en rad långt ned
 *     vändes den uppåt med underkanten på fingret och täckte radens övre halva och raden ovanför.
 *   PUNKT 7, KALENDERNS VERKTYGSRAD (320 x 568): kalenderväljaren är minst 44 px bred, ingen kontroll ligger över en annan eller utanför marginalen och sidan rullar inte i sidled.
 *   PUNKT 8, LIGGANDE TELEFON (844 x 390 och 667 x 375): bottenraden och knapparna tar högst en femtedel av höjden, varje kontroll är minst 44 x 44 px, flikarnas
 *     etiketter syns hela, och mikrofon och plus ligger inte över varandra. Från 768 px finns den flytande plusknappen inte: plusset står i toppkapseln
 *     (0.329.0, cllp/lifehub.app#1343), och det mäts att det finns där. Och OFÖRÄNDRAT: stående telefon (390 x 844, kapseln 60,5 px) och dator (1280 x 800,
 *     mikrofonen 56 px, plusset i toppkapseln och ingen flytande plusknapp).
 *
 * ⛔ GOLV: varje mätning kräver att det den mäter FANNS (båda rullgardinerna, tre menyer, alla kontroller). Utan det är den röd (regel 4, "tomt underlag").
 * ⛔ FAIL-CLOSED när webbläsaren saknas (`startaWebblasare`).
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";
import { TEXTSKALA_EN } from "../src/lib/textstorlek.js";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const flagga = (/** @type {string} */ n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : undefined;
};
const distArg = flagga("--dist");
const bilder = flagga("--bilder") ? path.resolve(/** @type {string} */ (flagga("--bilder"))) : null;
if (bilder) fs.mkdirSync(bilder, { recursive: true });

/** @type {string[]} */
const brott = [];
const krav = (/** @type {boolean} */ ok, /** @type {string} */ text) => void (ok || brott.push(text));
const rund = (/** @type {number} */ n) => Math.round(n * 10) / 10;
const temaNamn = (/** @type {string} */ t) => (t === "light" ? "ljust" : "mörkt");
const temaFil = (/** @type {string} */ t) => (t === "light" ? "ljus" : "mork");

// ⛔ I läget med faktorn 1 (cllp/lifehub.app#1350, 0.329.0), som check-skalyta: måtten ovan (kapseln 60,5 och 44,5 px, 44 px kontroller) är
// mätta vid faktorn 1, och förvalet Mellan är med avsikt större. Att Mellan och Stor inte bryter bottenraden mer än Liten mäter `textstorlek-montage --vakt`.
const app = await byggYta({ rot, yta: "scripts/lib/atta-fel-yta.jsx", namn: "atta-fel", dist: distArg ? path.resolve(distArg) : undefined, textstorlek: TEXTSKALA_EN });
const { browser, varifran } = await startaWebblasare();
console.log(`webbläsare: ${varifran}${distArg ? `, dist: ${distArg}` : ""}`);

/**
 * @param {import("playwright").Browser} b
 * @param {{ w: number, h: number, start: string, tema: "light" | "dark", kalendrar?: number, touch?: boolean }} v
 */
async function oppna(b, { w, h, start, tema, kalendrar = 2, touch = false }) {
  const context = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, deviceScaleFactor: 1, colorScheme: tema });
  const page = await context.newPage();
  /** @type {string[]} */
  const fel = [];
  page.on("pageerror", (e) => fel.push(e.message));
  await page.setContent(app.sida.replace("<head>", `<head><script>window.__atta=${JSON.stringify({ start, kalendrar })}</script>`), { waitUntil: "load" });
  await page.locator("[data-provvy]").waitFor({ timeout: 8000 }).catch((e) => {
    throw new Error(fel.join("; ") || e.message);
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  return { context, page, fel };
}

/** Bottenradens översta kontroll i fönstrets koordinater (samma mått som `bottenReservPx`), eller fönstrets höjd när raden inte syns. @param {import("playwright").Page} page */
const barTop = (page) =>
  page.evaluate(() => {
    const nav = document.querySelector("[data-ops-bottenrad]");
    if (!nav || getComputedStyle(nav).display === "none") return innerHeight;
    let topp = nav.getBoundingClientRect().top;
    for (const el of nav.querySelectorAll("a, button")) {
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.top < topp) topp = r.top;
    }
    return topp;
  });

/** Rutan som Radix har lagt ut, i fönstrets koordinater. @param {import("playwright").Page} page */
const rutan = (page) =>
  page.evaluate(() => {
    const c = document.querySelector("[data-radix-popper-content-wrapper]");
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, vw: innerWidth, vh: innerHeight };
  });

// ═══ PUNKT 2: kalenderns rullgardiner ═══════════════════════════════════════════════════════════════════════════════
for (const h of [600, 844]) {
  for (const [namn, knapp] of /** @type {const} */ ([["Kalendrar", /^Kalendrar:/], ["Typ och status", /Typ och status/]])) {
    const tema = h === 600 ? "light" : "dark";
    const { context, page, fel } = await oppna(browser, { w: 390, h, start: "/kalender", tema, kalendrar: 12 });
    const trigger = page.getByRole("button", { name: knapp });
    const tb = await trigger.boundingBox();
    await trigger.click();
    await page.waitForTimeout(400);
    const rm = await rutan(page);
    const topp = await barTop(page);
    const id = `punkt 2, ${namn}, 390 x ${h} ${temaNamn(tema)}`;
    krav(!!rm && !!tb, `${id}: rullgardinen eller knapp hittades inte (golv).`);
    if (rm && tb) {
      const under = rm.top - (tb.y + tb.height);
      krav(under >= -0.5 && under <= 12, `${id}: överkanten ligger ${rund(under)} px från knappens underkant, väntat 0 till 12 (den ska ligga UNDER knappen, inte över verktygsraden).`);
      krav(rm.left >= 7.5 && rm.right <= rm.vw - 7.5, `${id}: sidorna ${rund(rm.left)} till ${rund(rm.right)} av ${rm.vw}, väntat minst 8 px från varje kant.`);
      krav(rm.bottom <= topp + 0.5, `${id}: underkanten ${rund(rm.bottom)} ligger under bottenradens överkant ${rund(topp)} (rutan klipps av bottenraden).`);
      krav(rm.top >= 0 && rm.bottom <= rm.vh, `${id}: rutan ligger utanför fönstret (${rund(rm.top)} till ${rund(rm.bottom)} av ${rm.vh}).`);
    }
    krav(fel.length === 0, `${id}: sidfel ${fel.join("; ")}`);
    if (bilder) await page.screenshot({ path: path.join(bilder, `filter-${namn === "Kalendrar" ? "kalendrar" : "typ"}-${temaFil(tema)}-390x${h}.png`) });
    await context.close();
  }
}

// ═══ PUNKT 3: långtryck i Idag ═══════════════════════════════════════════════════════════════════════════════════════
for (const tema of /** @type {const} */ (["light", "dark"])) {
  const { context, page, fel } = await oppna(browser, { w: 390, h: 844, start: "/idag", tema, touch: true });
  const cdp = await context.newCDPSession(page);
  // Raden är `[data-rak-post]`: ett `<li>` före listraden i 0.323.0 (#746), omslaget runt `RadGester` i `OpsListradLista` efter.
  const rader = page.locator("[data-rak-post]");
  krav((await rader.count()) >= 5, `punkt 3: färre än fem rader i Idag (golv).`);
  for (const nr of [0, 3, 4]) {
    const rad = rader.nth(nr);
    const b = await rad.boundingBox();
    if (!b) {
      krav(false, `punkt 3, rad ${nr + 1}: raden hittades inte (golv).`);
      continue;
    }
    // Trycket mitt i radens synliga del (raden kan skjuta in under bottenraden).
    const topp = await barTop(page);
    const synligBotten = Math.min(b.y + b.height, topp);
    const punkt = { x: b.x + 100, y: (b.y + synligBotten) / 2 };
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [punkt] });
    await page.waitForTimeout(800);
    const rm = await rutan(page);
    const id = `punkt 3, rad ${nr + 1}, ${temaNamn(tema)}`;
    krav(!!rm, `${id}: långtrycket öppnade ingen meny (golv).`);
    if (rm) {
      const radTopp = b.y;
      const radBotten = b.y + b.height;
      const overlapp = Math.min(rm.bottom, radBotten) - Math.max(rm.top, radTopp);
      krav(overlapp <= 0.5, `${id}: rutan (${rund(rm.top)} till ${rund(rm.bottom)}) täcker raden som hölls in (${rund(radTopp)} till ${rund(radBotten)}) med ${rund(overlapp)} px.`);
      const gap = rm.top >= radBotten - 0.5 ? rm.top - radBotten : radTopp - rm.bottom;
      krav(gap >= -0.5 && gap <= 12, `${id}: rutan ligger ${rund(gap)} px från raden, väntat 0 till 12 (vid raden, under eller över den).`);
      krav(rm.left >= 0 && rm.right <= rm.vw && rm.top >= 0 && rm.bottom <= topp + 0.5, `${id}: rutan ligger utanför fönstret eller under bottenraden (${rund(rm.top)} till ${rund(rm.bottom)}, raden börjar ${rund(topp)}).`);
      if (bilder && nr === 4) await page.screenshot({ path: path.join(bilder, `langtryck-${temaFil(tema)}-390x844.png`) });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(450);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  }
  krav(fel.length === 0, `punkt 3: sidfel ${fel.join("; ")}`);
  await context.close();
}

// ═══ PUNKT 8: liggande telefon ═══════════════════════════════════════════════════════════════════════════════════════
/** @param {import("playwright").Page} page */
const matKnappar = (page) =>
  page.evaluate(() => {
    const ruta = (/** @type {Element} */ e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right };
    };
    const synliga = (/** @type {string} */ sel) => [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== "hidden");
    const flikar = synliga("[data-flytande-kapsel] a").map((a) => {
      const etikett = /** @type {HTMLElement | null} */ (a.querySelector("span:last-child"));
      const ar = a.getBoundingClientRect();
      const er = etikett ? etikett.getBoundingClientRect() : null;
      return { ...ruta(a), text: (a.textContent || "").trim(), etikettSyns: !!er && !!etikett && er.width > 0 && er.top >= ar.top - 0.5 && er.bottom <= ar.bottom + 0.5 && etikett.scrollWidth <= etikett.clientWidth + 1, px: etikett ? parseFloat(getComputedStyle(etikett).fontSize) : 0 };
    });
    const mic = synliga("[data-talk-knapp]").map(ruta);
    const skapa = synliga("[data-ops-flytande-skapa]").map(ruta);
    const kapsel = synliga("[data-flytande-kapsel]").map(ruta);
    // Plusset i toppkapseln (från 768 px, #1343), med samma väljare som check-skalyta: huvudets knapp med skalets ord "Skapa".
    const huvudPlus = synliga('header button[aria-label="Skapa"]').map(ruta);
    const toppar = [...flikar, ...mic, ...skapa].map((k) => k.y);
    return { flikar, mic, skapa, kapsel, huvudPlus, vw: innerWidth, vh: innerHeight, fotavtryck: toppar.length ? innerHeight - Math.min(...toppar) : 0 };
  });

for (const tema of /** @type {const} */ (["light", "dark"])) {
  for (const [w, h] of [[844, 390], [667, 375]]) {
    const { context, page, fel } = await oppna(browser, { w, h, start: "/idag", tema });
    const m = await matKnappar(page);
    const id = `punkt 8, ${w} x ${h} ${temaNamn(tema)}`;
    const bred = w >= 768;
    // Från 768 px står plusset i toppkapseln och den flytande knappen finns inte (#1343); under 768 px är det den flytande knappen.
    krav(m.mic.length === 1 && (bred ? m.skapa.length === 0 && m.huvudPlus.length === 1 : m.skapa.length === 1) && (bred ? m.flikar.length === 0 : m.flikar.length === 3), `${id}: hittade ${m.flikar.length} flikar, ${m.mic.length} mikrofon, ${m.skapa.length} flytande plus och ${m.huvudPlus.length} plus i toppkapseln (golv).`);
    krav(m.fotavtryck > 0 && m.fotavtryck / m.vh <= 0.2, `${id}: bottenraden och knapparna tar ${rund(m.fotavtryck)} av ${m.vh} px (${rund((100 * m.fotavtryck) / m.vh)} %), väntat högst 20 %.`);
    const alla = [...m.flikar, ...m.mic, ...m.skapa];
    krav(alla.every((k) => k.w >= 43.5 && k.h >= 43.5), `${id}: en kontroll är mindre än 44 px (${alla.map((k) => `${rund(k.w)}x${rund(k.h)}`).join(" ")}).`);
    krav(alla.every((k) => k.x >= -0.5 && k.r <= m.vw + 0.5 && k.y >= -0.5 && k.b <= m.vh + 0.5), `${id}: en kontroll ligger utanför fönstret.`);
    if (m.mic[0] && m.skapa[0]) {
      const a = m.mic[0];
      const c = m.skapa[0];
      krav(a.r <= c.x + 0.5 || c.r <= a.x + 0.5 || a.b <= c.y + 0.5 || c.b <= a.y + 0.5, `${id}: mikrofonen och plusset ligger över varandra.`);
    }
    if (!bred) {
      krav(m.flikar.every((f) => f.etikettSyns && f.px >= 9.5), `${id}: en fliketikett syns inte hel eller är under 10 px (${m.flikar.map((f) => `${f.text} ${f.etikettSyns} ${f.px}`).join(", ")}).`);
      krav(m.kapsel.length === 1 && m.kapsel[0].h <= 46, `${id}: kapseln är ${m.kapsel[0] ? rund(m.kapsel[0].h) : "?"} px hög, väntat högst 46 på en låg skärm.`);
    }
    krav(fel.length === 0, `${id}: sidfel ${fel.join("; ")}`);
    if (bilder) await page.screenshot({ path: path.join(bilder, `liggande-${temaFil(tema)}-${w}x${h}.png`) });
    await context.close();
  }
}

// ═══ PUNKT 7: kalenderns verktygsrad på 320 px ══════════════════════════════════════════════════
// Raden har fem ikonknappar (44 px), kalenderväljaren och appens kugghjul. På 320 px är raden 288 px bred, och sju kontroller på 44 px är 308. Väljaren hade
// `min-w-0` och gav efter: 30 px bred, en ikon klämd mot kugghjulet (cllp/lifehub.app#1366 punkt 7).
for (const tema of /** @type {const} */ (["light", "dark"])) {
  const { context, page, fel } = await oppna(browser, { w: 320, h: 568, start: "/kalender", tema, touch: true });
  const m = await page.evaluate(() => {
    const rad = document.querySelector("[data-kalender-verktyg]");
    if (!rad) return null;
    const kon = [...rad.querySelectorAll("button, [data-kalenderval]")].filter((e) => e.getBoundingClientRect().width > 0 && !e.closest("[data-radix-popper-content-wrapper]"));
    const rum = kon.map((e) => {
      const r = e.getBoundingClientRect();
      return { namn: e.getAttribute("aria-label") || e.textContent || "?", l: r.left, r: r.right, w: r.width, h: r.height };
    });
    return { rum, radR: rad.getBoundingClientRect().right, bredd: innerWidth, rullar: document.documentElement.scrollWidth > innerWidth };
  });
  const id = `punkt 7, 320 x 568 ${temaNamn(tema)}`;
  krav(!!m && m.rum.length >= 6, `${id}: verktygsraden eller dess kontroller hittades inte (golv).`);
  if (m) {
    const val = m.rum.find((k) => /^Kalendrar:/.test(k.namn));
    krav(!!val, `${id}: kalenderväljaren hittades inte (golv).`);
    if (val) krav(val.w >= 44 - 0.5, `${id}: kalenderväljaren är ${rund(val.w)} px bred, väntat minst 44 (den klämdes ihop till en ikon mot kugghjulet).`);
    for (const k of m.rum) krav(k.w >= 36 - 0.5 && k.h >= 44 - 0.5, `${id}: "${k.namn}" är ${rund(k.w)} x ${rund(k.h)} px, väntat minst 36 x 44.`);
    const sorterade = [...m.rum].sort((a, b) => a.l - b.l);
    for (let i = 1; i < sorterade.length; i += 1) krav(sorterade[i].l >= sorterade[i - 1].r - 0.5, `${id}: "${sorterade[i].namn}" ligger över "${sorterade[i - 1].namn}" (${rund(sorterade[i].l)} mot ${rund(sorterade[i - 1].r)}).`);
    krav(sorterade[sorterade.length - 1].r <= m.bredd - 8 + 0.5 && sorterade[0].l >= 8 - 0.5, `${id}: kontrollerna går utanför fönstrets marginal (${rund(sorterade[0].l)} till ${rund(sorterade[sorterade.length - 1].r)} av ${m.bredd}).`);
    krav(!m.rullar, `${id}: sidan rullar i sidled.`);
  }
  krav(fel.length === 0, `${id}: sidfel ${fel.join("; ")}`);
  if (bilder) await page.screenshot({ path: path.join(bilder, `kalender-verktyg-${temaFil(tema)}-320x568.png`) });
  await context.close();
}

// Oförändrat: stående telefon och dator.
{
  const { context, page } = await oppna(browser, { w: 390, h: 844, start: "/idag", tema: "light" });
  const m = await matKnappar(page);
  krav(m.kapsel.length === 1 && Math.abs(m.kapsel[0].h - 60.5) <= 1, `oförändrat, stående 390 x 844: kapseln är ${m.kapsel[0] ? rund(m.kapsel[0].h) : "?"} px hög, väntat 60,5.`);
  krav(m.skapa.length === 1 && Math.abs(m.skapa[0].w - 56) <= 0.5, `oförändrat, stående 390 x 844: plusset är ${m.skapa[0] ? rund(m.skapa[0].w) : "?"} px, väntat 56.`);
  if (bilder) await page.screenshot({ path: path.join(bilder, "staende-ljus-390x844.png") });
  await context.close();
}
{
  const { context, page } = await oppna(browser, { w: 1280, h: 800, start: "/idag", tema: "light" });
  const m = await matKnappar(page);
  krav(m.mic.length === 1 && Math.abs(m.mic[0].w - 56) <= 0.5, `oförändrat, dator 1280 x 800: mikrofonen är ${m.mic[0] ? rund(m.mic[0].w) : "?"} px, väntat 56.`);
  krav(m.skapa.length === 0 && m.huvudPlus.length === 1, `dator 1280 x 800: hittade ${m.skapa.length} flytande plus och ${m.huvudPlus.length} plus i toppkapseln, väntat 0 och 1 (#1343).`);
  await context.close();
}

await browser.close();
app.stada();
if (brott.length) {
  console.error(`atta-fel-matt: ${brott.length} brott`);
  for (const t of brott) console.error(` - ${t}`);
  process.exit(1);
}
console.log("atta-fel-matt: punkt 2, 3, 7 och 8 gröna.");
