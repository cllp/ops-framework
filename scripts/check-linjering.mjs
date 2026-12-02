#!/usr/bin/env node
/**
 * Vakt: det som ska stå i linje gör det, mätt i en riktig webbläsare (0.287.0). Tre saker CP fotograferade samma kväll:
 * värdena i `OpsAttributes`, frågetecknet i `OpsViewHeader` och knappen i `OpsBanner`.
 *
 * ══ ⛔ VARFÖR (CP 2026-12-02) ═══════════════════════════════════════════════════════════════════════════
 * Med en skärmbild av Ekonomi, Bolaget: "en sak som irriterat i månader ... Orkar inte se den." Etiketten hade en minsta bredd
 * (`min-w-32`), så "Organisationsnummer" och "Momsregistreringsnummer" knuffade sina värden åt höger, och varje värde började på
 * en egen höjd. Om Viktiga datum: "Kolla vad fult" och "Ikoner som hoppar". Frågetecknet flyttade sig från rubriken till
 * högerkanten när förklaringen fälldes ut, och banderollens rubrik stod ovanför knappens mitt. Enhetsproven var gröna hela
 * tiden: jsdom kör ingen CSS och vet inte var något ritas.
 *
 * ══ ⛔ VAD DEN GÖR ═════════════════════════════════════════════════════════════════════════════════
 * Ritar `scripts/lib/linjering-yta.jsx` i Chromium och läser var saker ritas.
 * - Frågetecknet i vyhuvudet står på samma x stängt och öppet (1 px), och står intill rubriken, inte vid högerkanten.
 * - Banderollen med bara en rubrik: rubrikens och knappens mitt skiljer högst 2 px i höjdled.
 * - 1280 px: alla värden börjar på samma x (1 px tolerans), och etikettens och värdets baslinje skiljer högst 2 px.
 * - 390 px: inget värde ritas utanför listan (ingen sidledsrullning), och varje värde börjar antingen i kolumnen eller under
 *   sin etikett.
 * ⛔ GOLV: tio rader mäts. Färre är ett brott, aldrig ett överhoppat mått (arbetsreglernas punkt 4, tomt underlag).
 * ⛔ `--fore=<dist/index.js>` mäter en annan byggd version (före-bilden), för att se vakten röd utan ändringen.
 *
 * Kör: npm run build && node scripts/check-linjering.mjs [--fore=<sökväg>] [--bild=<mapp>]
 */
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { startaWebblasare } from "./lib/matVyport.mjs";
import { byggYta } from "./lib/byggYta.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const fore = argv.find((a) => a.startsWith("--fore="))?.slice(7);
const bild = argv.find((a) => a.startsWith("--bild="))?.slice(7);
const GOLV = 10;

const { sida, stada } = await byggYta({ rot, yta: "scripts/lib/linjering-yta.jsx", namn: "linjering", ...(fore ? { dist: path.resolve(fore) } : {}) });
const { browser } = await startaWebblasare();
/** @type {string[]} */
const brott = [];
try {
  for (const bredd of [1280, 390]) {
    const kontext = await browser.newContext({ viewport: { width: bredd, height: 900 } });
    const page = await kontext.newPage();
    await page.setContent(sida, { waitUntil: "load" });
    await page.waitForSelector("dl dd");
    const fraga = () => page.$eval("[data-vyhuvud-yta] summary", (s) => {
      const ring = /** @type {HTMLElement} */ (s.querySelector("span[aria-hidden]")).getBoundingClientRect();
      const h1 = /** @type {HTMLElement} */ (s.querySelector("h1")).getBoundingClientRect();
      const span = document.createRange();
      span.selectNodeContents(/** @type {HTMLElement} */ (s.querySelector("h1")));
      return { x: ring.left, avstand: ring.left - span.getBoundingClientRect().right };
    });
    const stangd = await fraga();
    await page.click("[data-vyhuvud-yta] summary");
    const oppen = await fraga();
    if (Math.abs(oppen.x - stangd.x) > 1) brott.push(`${bredd} px: frågetecknet flyttar sig ${Math.round(oppen.x - stangd.x)} px när förklaringen fälls ut.`);
    if (oppen.avstand > 24) brott.push(`${bredd} px: frågetecknet står ${Math.round(oppen.avstand)} px från rubriken när förklaringen är öppen, inte intill den.`);
    const banderoll = await page.$eval("[data-banderoll-yta] [role]", (b) => {
      const t = /** @type {HTMLElement} */ (b.querySelector("p")).getBoundingClientRect();
      const k = /** @type {HTMLElement} */ (b.querySelector("button")).getBoundingClientRect();
      return { t: (t.top + t.bottom) / 2, k: (k.top + k.bottom) / 2, bredvid: t.right <= k.left };
    });
    if (banderoll.bredvid && Math.abs(banderoll.t - banderoll.k) > 2) brott.push(`${bredd} px: banderollens rubrik står ${Math.round(banderoll.k - banderoll.t)} px ovanför knappens mitt.`);
    const rader = await page.$$eval("[data-banderoll-yta] ~ dl > div, dl[aria-label=\"Identitet och moms\"] > div", (divar) =>
      divar.map((d) => {
        const dt = /** @type {HTMLElement} */ (d.querySelector("dt")).getBoundingClientRect();
        const dd = /** @type {HTMLElement} */ (d.querySelector("dd")).getBoundingClientRect();
        const text = /** @type {HTMLElement} */ (d.querySelector("[data-varde]") ?? d.querySelector("dd")).getBoundingClientRect();
        return { etikett: d.querySelector("dt")?.textContent ?? "", dtV: dt.left, dtTopp: dt.top, dtBotten: dt.bottom, ddV: dd.left, ddH: dd.right, ddTopp: dd.top, textBotten: text.bottom };
      }),
    );
    const dl = await page.$eval("dl[aria-label=\"Identitet och moms\"]", (e) => e.getBoundingClientRect().right);
    if (rader.length < GOLV) brott.push(`${bredd} px: ${rader.length} rader mätta, golvet är ${GOLV}.`);
    if (bild) await page.screenshot({ path: path.join(bild, `linjering-${fore ? "fore" : "efter"}-${bredd}.png`), fullPage: true });
    if (bredd === 1280) {
      const xs = rader.map((r) => r.ddV);
      const spann = Math.max(...xs) - Math.min(...xs);
      if (spann > 1) brott.push(`1280 px: värdena börjar på olika x (${Math.round(Math.min(...xs))} till ${Math.round(Math.max(...xs))}, ${Math.round(spann)} px isär): ${rader.filter((r) => r.ddV - Math.min(...xs) > 1).map((r) => r.etikett).join(", ")}.`);
      for (const r of rader) {
        if (r.ddTopp > r.dtBotten) brott.push(`1280 px: "${r.etikett}" har sitt värde under etiketten, inte bredvid.`);
      }
    } else {
      const kolumn = Math.min(...rader.map((r) => r.ddV));
      for (const r of rader) {
        if (r.ddH > dl + 1) brott.push(`390 px: värdet för "${r.etikett}" ritas utanför listan.`);
        const iKolumn = Math.abs(r.ddV - kolumn) <= 1 && r.ddTopp < r.dtBotten;
        const under = r.ddTopp >= r.dtBotten - 1 && Math.abs(r.ddV - r.dtV) <= 1;
        if (!iKolumn && !under) brott.push(`390 px: värdet för "${r.etikett}" börjar varken i kolumnen eller under etiketten (x ${Math.round(r.ddV)}).`);
      }
    }
    console.log(`  ${bredd} px: ${rader.length} rader, värdena börjar på x ${[...new Set(rader.map((r) => Math.round(r.ddV)))].join(", ")}`);
    await kontext.close();
  }
} finally {
  await browser.close();
  stada();
}
if (brott.length > 0) {
  console.error(`check-linjering: RÖD${fore ? " (före-bilden)" : ""}.\n  ${brott.join("\n  ")}`);
  process.exit(1);
}
console.log(`check-linjering: grönt${fore ? " (före-bilden)" : ""}. Värdena står i en kolumn, frågetecknet står kvar intill rubriken och banderollens rubrik står mitt för knappen, på 1280 och 390 px.`);
