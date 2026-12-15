#!/usr/bin/env node
/**
 * Vakt: den flytande bottenraden ligger OVANPÅ sidan och panelerna, och glaset håller kontrasten (cllp/lifehub.app#1351).
 *
 * CP 2026-12-15, två skärmbilder: "Se hur panelen huggs av vid bubblorna. Meningen är att menyn med raden längst ner skall kännas flytande
 * och ligga ovanpå. Man skall alltså scrolla hela vägen ner bakom. Och den skall vara lite glasifierad transparent så att man faktiskt ser
 * att den ligger ovanpå." jsdom kör ingen CSS (`tokens.css` räknar kanterna, `.ops-glas` ritar glaset), så det mäts här, i Chromium, vid
 * 390 och 1280 px i ljust och mörkt tema, mot sidan `scripts/lib/glas-yta.jsx`:
 *
 *   (1) IDAG GÅR ÄNDA NED (390 px): rullytan slutar vid fönstrets underkant och inte vid kapselns överkant, och rullad till botten står den
 *       sista raden ovanför kapslarna och plusset. Dokumentet rullar inte ovanpå ytans egen rullning (högst plussets höjd). Ingen
 *       `data-panelkant` någonstans.
 *   (2) PANELEN GÅR ÄNDA NED (390 px): en rad öppnar panelen, panelen slutar vid fönstrets underkant, och kapseln ligger OVANPÅ den
 *       (`elementFromPoint` mitt i kapseln träffar raden). Rullad till botten står panelens sista rad och knappraden ovanför kapslarna.
 *   (3) NYTT ÄRENDE (390 px): skapa-panelen går ända ned, och knappraden står ovanför kapslarna.
 *   (4) GLASET: kapseln, mikrofonen och plusset är halvgenomskinliga (alfa mellan 0,4 och 0,9), suddar det bakom (`backdrop-filter`) och
 *       har den ljusa kanten innanför (`inset`-skugga), alla tre med samma oskärpa. Med "minska genomskinlighet" är de täckande.
 *   (5) KONTRASTEN PÅ GLASET: tät text och accentytor (`data-glas-tatt`) rullas in bakom kapslarna. Kapselns innehåll göms, bakgrunden
 *       fotograferas och läses pixel för pixel i en duk, och varje ikon och etikett mäts mot det som faktiskt ritas bakom den: den tionde
 *       percentilen av kontrasten ska nå 3:1 (WCAG 1.4.11, ikoner och kontroller). Golv: minst fyra mätta element per kapsel.
 *   (7) TOPPRADEN ÄR INGET BAND (390 och 1280 px, en sida som rullar dokumentet): huvudet har ingen bakgrund, klungan till höger och
 *       gruppknappen är glas, och toningen bakom huvudet syns inte i startläget men gör det när sidan har rullats, 18 px under huvudet.
 *   (8) GRUPPANELEN är ett eget glasark: luft mot skärmens kant och under gruppknappen, rundat runt om, och ovanför bottenraden.
 *   (9) DEN VALDA FLIKEN har en yta bakom ikon och text, i sidans färg i mörkt tema och en ton mörkare i ljust. Ytan följer fliken.
 *   (10) VERKTYG-KORTET flyter ovanför raden med samma luft mot raden som mellan raden och skärmens kant, har luft mot sidorna och rundade
 *       hörn, inget kryss, och raden går att trycka på medan det är öppet. Ett nytt tryck på Verktyg, Escape och ett tryck på Kalender stänger.
 *   (11) cllp/lifehub.app#1352: ett finger rullar Kalenderns lista och Idag 1 px i taget, nedåt och uppåt förbi toppen, i listan och över det
 *       fasta elementet ovanför (verktygsraden, rubriken). Dokumentet rullar aldrig, det fasta står still och första synliga raden följer rullningen.
 *   (12) TONINGEN NEDTILL: med tät text bakom raden är remsan vid radens överkant och under kapseln sidans färg, och texten syns ovanför.
 *   (13) TONINGEN UNDER DET FASTA: Idag med en fast rad (Idag/Kommande och filtret) rullad: listan börjar under raden, och direkt under den
 *       är allt sidans färg. En sida utan fasta element rullad: inget syns mellan toppradens kapslar, och toningen börjar under toppraden.
 *   (14) cllp/lifehub.app#1360: vid 1024, 1280 och 1440 px träffar ett tryck mitt på Skicka i samtalet och på Skicka in i Nytt ärende knappen
 *       och inte mikrofonen nere till höger (`elementFromPoint`), och i Idag går sista raden att rulla fram ovanför mikrofonen utan att
 *       dokumentet rullar.
 *   (6) VID 1280 PX: ingen bottenrad, mikrofonen nere till höger är glas och håller kontrasten, rullytan slutar vid fönstrets kant som förut
 *       och dokumentet rullar inte ovanpå den.
 *
 * Kör:  npm run build && node scripts/check-glas.mjs [--bilder <mapp>]
 *       node scripts/check-glas.mjs --dist <fil> --tokens <fil>   mät en annan byggd version (rött-beviset mot basgrenen)
 * ⛔ FAIL-CLOSED när webbläsaren saknas, som `check-skalyta`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const bildI = argv.indexOf("--bilder");
const bildmapp = bildI >= 0 ? path.resolve(argv[bildI + 1]) : null;
if (bildmapp) fs.mkdirSync(bildmapp, { recursive: true });

const TELEFON = { width: 390, height: 844 };
const DATOR = { width: 1280, height: 800 };
const GOLV_KONTRAST = 3;
/** Största skillnad mot sidans färg som räknas som tonat bort: kapslarnas skugga, aldrig text (en rad text ger 150 och uppåt). */
const TONAT = 24;

/** @type {string[]} */
const brott = [];
/** @type {string[]} */
const matt = [];
let kontroller = 0;
/** @param {boolean} ok @param {string} text */
function krav(ok, text) {
  kontroller += 1;
  if (!ok) brott.push(text);
}

const distI = argv.indexOf("--dist");
const tokI = argv.indexOf("--tokens");
const app = await byggYta({ rot, yta: "scripts/lib/glas-yta.jsx", namn: "glas", dist: distI >= 0 ? path.resolve(argv[distI + 1]) : undefined, tokens: tokI >= 0 ? path.resolve(argv[tokI + 1]) : undefined });
const { browser, varifran } = await startaWebblasare();

/** @param {{ width: number, height: number }} vp @param {"light" | "dark"} tema @param {string} innehall @param {object} [kontext] */
async function oppna(vp, tema, innehall, kontext = {}) {
  const context = await browser.newContext({ viewport: vp, colorScheme: tema, ...kontext });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const fel = /** @type {string[]} */ ([]);
  page.on("pageerror", (e) => fel.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setContent(app.sida.replace("<head>", `<head><script>window.__glas=${JSON.stringify({ innehall })}</script>`));
  await page.locator({ skapa: "[data-skapa-panel]", kalender: "[data-kalender-rulle]", sida: "[data-glas-sida]", chatt: "form[data-skrivfalt]" }[innehall] ?? 'ul[aria-label="Idag"] li').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  if (fel.length) throw new Error(`sidan kastade: ${fel[0]}`);
  return { page, context };
}

/** Kapselns, mikrofonens och plussets rutor, i fönstrets koordinater. @param {import("playwright").Page} page */
const kapslar = (page) =>
  page.evaluate(() => {
    const ruta = (/** @type {Element | null} */ el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null;
    };
    const nav = document.querySelector("nav[data-flytande-navigering]");
    return {
      kapsel: ruta(document.querySelector("[data-flytande-kapsel]")),
      mikrofon: ruta(nav?.querySelector("[data-talk-knapp]") ?? null),
      plus: ruta(document.querySelector("[data-ops-flytande-skapa]")),
      dator: ruta(document.querySelector("[data-ops-flytande-talk] [data-talk-knapp]")),
      panelkant: document.querySelectorAll("[data-panelkant]").length,
      hojd: innerHeight,
    };
  });

/** Glasets stil på ett element. @param {import("playwright").Page} page @param {string} valjare */
const glasStil = (page, valjare) =>
  page.evaluate((v) => {
    const el = document.querySelector(v);
    if (!el) return null;
    const st = getComputedStyle(el);
    const bg = st.backgroundColor;
    // `color-mix(... transparent)` blir `color(srgb r g b / a)` eller `rgba(...)`: alfa är sista talet efter `/` eller fjärde talet.
    const m = /\/\s*([\d.]+)\s*\)$/.exec(bg) || /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$/.exec(bg);
    return { bg, alfa: m ? Number(m[1]) : 1, oskarpa: st.backdropFilter || st.webkitBackdropFilter || "", skugga: st.boxShadow, kant: parseFloat(st.borderTopWidth) > 0 && st.borderTopStyle !== "none" ? `${st.borderTopWidth} ${st.borderTopStyle}` : "" };
  }, valjare);

/** Relativ luminans och kontrast (WCAG). */
const lin = (/** @type {number} */ c) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const lum = (/** @type {number[]} */ [r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const kontrast = (/** @type {number[]} */ a, /** @type {number[]} */ b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/**
 * Kontrasten för varje ikon och etikett i ett glaselement mot det som faktiskt ritas bakom den.
 * Innehållet göms (`visibility: hidden`), glaset med det suddade bakom fotograferas, och duken läser pixlarna under varje element.
 * @param {import("playwright").Page} page @param {string} valjare
 */
async function glasKontrast(page, valjare) {
  const delar = await page.evaluate((v) => {
    const glas = /** @type {HTMLElement} */ (document.querySelector(v));
    const g = glas.getBoundingClientRect();
    /** @param {string} c */
    const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const el = [...glas.querySelectorAll("svg, span")].filter((e) => {
      const r = e.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return false;
      if (e.tagName === "SPAN" && (e.querySelector("svg") || !(e.textContent || "").trim())) return false;
      return getComputedStyle(e).visibility !== "hidden" && !e.closest("[class*=sr-only]");
    });
    const ut = el.map((e) => {
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      const farg = e.tagName === "svg" ? cs.stroke !== "none" ? cs.stroke : cs.color : cs.color;
      return { namn: e.tagName === "svg" ? "ikon" : (e.textContent || "").trim(), farg: rgb(farg), x: r.left - g.left, y: r.top - g.top, w: r.width, h: r.height };
    });
    for (const b of glas.children) /** @type {HTMLElement} */ (b).style.visibility = "hidden";
    return { ruta: { x: g.left, y: g.top, width: g.width, height: g.height }, ut };
  }, valjare);
  const bild = await page.screenshot({ clip: delar.ruta });
  await page.evaluate((v) => {
    for (const b of /** @type {HTMLElement} */ (document.querySelector(v)).children) /** @type {HTMLElement} */ (b).style.visibility = "";
  }, valjare);
  const pixlar = await page.evaluate(async ({ data, delar: d }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const duk = document.createElement("canvas");
    duk.width = img.width;
    duk.height = img.height;
    const ctx = /** @type {CanvasRenderingContext2D} */ (duk.getContext("2d"));
    ctx.drawImage(img, 0, 0);
    const skala = img.width / d.ruta.width;
    return d.ut.map((e) => {
      const x = Math.max(0, Math.floor(e.x * skala));
      const y = Math.max(0, Math.floor(e.y * skala));
      const w = Math.max(1, Math.min(img.width - x, Math.ceil(e.w * skala)));
      const h = Math.max(1, Math.min(img.height - y, Math.ceil(e.h * skala)));
      const px = ctx.getImageData(x, y, w, h).data;
      /** @type {number[][]} */
      const ut = [];
      for (let i = 0; i < px.length; i += 4 * 3) ut.push([px[i], px[i + 1], px[i + 2]]);
      return ut;
    });
  }, { data: bild.toString("base64"), delar });
  return delar.ut.map((e, i) => {
    const varden = pixlar[i].map((p) => kontrast(e.farg, p)).sort((a, b) => a - b);
    const p10 = varden[Math.floor(varden.length * 0.1)] ?? 0;
    return { namn: e.namn, p10, min: varden[0] ?? 0 };
  });
}

/**
 * Hur mycket en vågrät remsa av skärmen skiljer sig från sidans färg: den största skillnaden i någon kanal, över alla pixlar i remsan.
 * 0 till 3 är sidans färg (tonat bort helt), en rad text ger 60 och uppåt. Kapslarnas skugga (`--shadow-lg`) ger upp till cirka 15 alldeles
 * intill en kapsel, därför är taket för "tonat bort" `TONAT` och inte 0.
 * @param {import("playwright").Page} page @param {number} y @param {number} [h] @param {number} [x0] @param {number} [x1]
 */
async function skillnadMotSidan(page, y, h = 2, x0 = 0, x1 = 0) {
  const bredd = await page.evaluate(() => innerWidth);
  const clip = { x: x0, y: Math.round(y), width: (x1 || bredd) - x0, height: h };
  const bild = await page.screenshot({ clip });
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const duk = document.createElement("canvas");
    duk.width = img.width;
    duk.height = img.height;
    const ctx = /** @type {CanvasRenderingContext2D} */ (duk.getContext("2d"));
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    const sida = [...ctx.getImageData(0, 0, 1, 1).data];
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, img.width, img.height).data;
    let max = 0;
    for (let i = 0; i < px.length; i += 4) max = Math.max(max, Math.abs(px[i] - sida[0]), Math.abs(px[i + 1] - sida[1]), Math.abs(px[i + 2] - sida[2]));
    return max;
  }, bild.toString("base64"));
}

/** Rulla Idags rullyta så att den täta texten ligger bakom kapslarna. @param {import("playwright").Page} page */
async function tattBakomKapslarna(page) {
  await page.evaluate(() => {
    const tatt = /** @type {HTMLElement} */ (document.querySelector("[data-glas-tatt]"));
    const yta = /** @type {HTMLElement} */ (tatt.closest(".overflow-y-auto"));
    const kapsel = document.querySelector("[data-flytande-kapsel]") ?? document.querySelector("[data-ops-flytande-talk]");
    const mal = /** @type {Element} */ (kapsel).getBoundingClientRect();
    const rader = tatt.querySelectorAll("p");
    const rad = /** @type {HTMLElement} */ (rader[3]);
    yta.scrollTop += rad.getBoundingClientRect().top - (mal.top - 6);
  });
  await page.waitForTimeout(150);
}

try {
  for (const tema of /** @type {const} */ (["light", "dark"])) {
    // ── (1) Idag går ända ned ─────────────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const namn = `glas (1) idag 390 ${tema}`;
      const { page, context } = await oppna(TELEFON, tema, "rader");
      try {
        const k = await kapslar(page);
        krav(k.kapsel !== null && k.mikrofon !== null, `${namn}: kapseln (${JSON.stringify(k.kapsel)}) eller mikrofonen syns inte.`);
        krav(k.plus !== null, `${namn}: det flytande plusset syns inte (golv: mätningen ska ha plusset med).`);
        krav(k.panelkant === 0, `${namn}: ${k.panelkant} element med data-panelkant, väntade inga.`);
        const yta = await page.evaluate(() => {
          const y = /** @type {HTMLElement} */ (document.querySelector("[data-glas-tatt]")?.closest(".overflow-y-auto"));
          y.scrollTop = y.scrollHeight;
          return { botten: y.getBoundingClientRect().bottom };
        });
        await page.waitForTimeout(100);
        const sista = await page.evaluate(() => {
          const r = /** @type {Element} */ (document.querySelector("[data-sista-idag]")).getBoundingClientRect();
          return { bottom: r.bottom, over: document.documentElement.scrollHeight - innerHeight };
        });
        const tak = Math.min(k.kapsel?.top ?? 0, k.mikrofon?.top ?? 0, k.plus?.top ?? Infinity);
        matt.push(`${namn}: ytan slutar ${yta.botten} av ${k.hojd}, kapseln ${k.kapsel?.top} till ${k.kapsel?.bottom}, plusset ${k.plus?.top}, sista raden slutar ${sista.bottom}, dokumentet rullar ${sista.over} px`);
        krav(Math.abs(yta.botten - k.hojd) <= 1, `${namn}: rullytan slutar vid ${yta.botten}, inte vid fönstrets underkant (${k.hojd}). Innehållet rullar inte bakom kapslarna.`);
        krav(sista.bottom <= tak + 0.5, `${namn}: sista raden slutar vid ${sista.bottom}, under kapslarnas eller plussets överkant (${tak}).`);
        // ⛔ cllp/lifehub.app#1352: dokumentet rullade 72 px (plussets höjd) ovanpå ytans egen rullning, och sidan hoppade. Högst 1 px.
        krav(sista.over <= 1, `${namn}: dokumentet rullar ${sista.over} px ovanpå rullytans egen rullning.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `idag-390-${tema}-botten.png`) });
        // Mitt i listan: rader under både toppraden och kapslarna.
        await page.evaluate(() => {
          const y = /** @type {HTMLElement} */ (document.querySelector("[data-glas-tatt]")?.closest(".overflow-y-auto"));
          y.scrollTop = Math.round(y.scrollHeight * 0.35);
        });
        await page.waitForTimeout(100);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `idag-390-${tema}-rullad.png`) });

        // ── (4) glaset ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
        const stilar = {
          kapsel: await glasStil(page, "[data-flytande-kapsel]"),
          mikrofon: await glasStil(page, "nav[data-flytande-navigering] [data-talk-knapp]"),
          plus: await glasStil(page, "[data-ops-flytande-skapa]"),
        };
        for (const [vad, s] of Object.entries(stilar)) {
          matt.push(`glas (4) ${vad} 390 ${tema}: ${s?.bg}, ${s?.oskarpa}, ${s?.skugga}`);
          krav(s !== null && s.alfa > 0.4 && s.alfa < 0.9, `glas (4) ${vad} 390 ${tema}: ytan är inte halvgenomskinlig (${s?.bg}).`);
          krav(s !== null && /blur\(20px\)/.test(s.oskarpa), `glas (4) ${vad} 390 ${tema}: ingen oskärpa på 20 px bakom (${s?.oskarpa}).`);
          krav(s !== null && /inset/.test(s.skugga), `glas (4) ${vad} 390 ${tema}: den ljusa kanten innanför saknas (${s?.skugga}).`);
          krav(s !== null && s.kant === "", `glas (4) ${vad} 390 ${tema}: glaset har en border (${s?.kant}), inte en inset-kant.`);
        }
        const cdp = await context.newCDPSession(page);
        await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
        const tackt = await glasStil(page, "[data-flytande-kapsel]");
        krav(tackt !== null && tackt.alfa === 1 && !/blur/.test(tackt.oskarpa), `glas (4) kapsel 390 ${tema}: med mindre genomskinlighet är kapseln inte täckande (${tackt?.bg}, ${tackt?.oskarpa}).`);
        await cdp.send("Emulation.setEmulatedMedia", { features: [] });

        // ── (5) kontrasten på glaset ──────────────────────────────────────────────────────────────────────────────────────────────────
        await tattBakomKapslarna(page);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `idag-390-${tema}-tatt-bakom.png`) });
        // (12) TONINGEN NEDTILL: med tät text bakom raden är remsan vid radens överkant (där kapseln inte når) och remsan under kapseln sidans
        // färg, och 40 till 60 px ovanför raden syns texten.
        {
          const rad = await page.evaluate(() => {
            const nav = /** @type {Element} */ (document.querySelector("nav[data-flytande-navigering]")).getBoundingClientRect();
            const kapsel = /** @type {Element} */ (document.querySelector("[data-flytande-kapsel]")).getBoundingClientRect();
            return { topp: nav.top, kapselTopp: kapsel.top, kapselBotten: kapsel.bottom, hojd: innerHeight };
          });
          const vidOverkanten = await skillnadMotSidan(page, rad.topp + 1, Math.max(1, Math.floor(rad.kapselTopp - rad.topp) - 2));
          const underKapseln = rad.hojd - rad.kapselBotten >= 2 ? await skillnadMotSidan(page, rad.kapselBotten + 1, 1) : 0;
          const ovanfor = await skillnadMotSidan(page, rad.topp - 60, 20);
          matt.push(`glas (12) toningen nedtill 390 ${tema}: vid radens överkant ${vidOverkanten}, under kapseln ${underKapseln}, 40 till 60 px ovanför ${ovanfor} (skillnad mot sidans färg)`);
          krav(vidOverkanten <= TONAT, `glas (12) toningen nedtill 390 ${tema}: texten vid bottenradens överkant är inte tonad bort (skillnad ${vidOverkanten} mot sidans färg).`);
          krav(underKapseln <= TONAT, `glas (12) toningen nedtill 390 ${tema}: texten syns under kapseln vid skärmens kant (skillnad ${underKapseln}).`);
          krav(ovanfor >= 40, `glas (12) toningen nedtill 390 ${tema}: ingen text ovanför raden att tona (skillnad ${ovanfor}, golv).`);
        }
        for (const [vad, valjare, golv] of /** @type {const} */ ([["kapseln", "[data-flytande-kapsel]", 4], ["mikrofonen", "nav[data-flytande-navigering] [data-talk-knapp]", 1], ["plusset", "[data-ops-flytande-skapa]", 1]])) {
          const res = await glasKontrast(page, valjare);
          matt.push(`glas (5) ${vad} 390 ${tema}: ${res.map((r) => `${r.namn} ${r.p10.toFixed(2)} (min ${r.min.toFixed(2)})`).join(", ")}`);
          krav(res.length >= golv, `glas (5) ${vad} 390 ${tema}: ${res.length} mätta element, väntade minst ${golv} (golv).`);
          for (const r of res) krav(r.p10 >= GOLV_KONTRAST, `glas (5) ${vad} 390 ${tema}: "${r.namn}" har kontrasten ${r.p10.toFixed(2)}:1 mot glaset över tät text (tionde percentilen), under ${GOLV_KONTRAST}:1.`);
        }
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (2) panelen går ända ned ────────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const namn = `glas (2) panelen 390 ${tema}`;
      const { page, context } = await oppna(TELEFON, tema, "rader");
      try {
        await page.getByRole("button", { name: /Ljudkoll inför spelningen 1\b/ }).first().click();
        await page.locator("[data-radpanel]").waitFor();
        await page.waitForTimeout(250);
        const k = await kapslar(page);
        const p = await page.evaluate(() => {
          const panel = /** @type {HTMLElement} */ (document.querySelector("[data-radpanel]"));
          const r = panel.getBoundingClientRect();
          const kapsel = /** @type {Element} */ (document.querySelector("[data-flytande-kapsel]")).getBoundingClientRect();
          const traff = document.elementFromPoint(kapsel.left + kapsel.width / 2, kapsel.top + kapsel.height / 2);
          return { bottom: r.bottom, kapselOvanpa: Boolean(traff?.closest("nav[data-flytande-navigering]")), traff: traff?.tagName ?? null };
        });
        matt.push(`${namn}: panelen slutar ${p.bottom} av ${k.hojd}, kapseln överst: ${p.kapselOvanpa} (${p.traff})`);
        krav(Math.abs(p.bottom - k.hojd) <= 1, `${namn}: panelen slutar vid ${p.bottom}, inte vid fönstrets underkant (${k.hojd}).`);
        krav(p.kapselOvanpa, `${namn}: kapseln ligger inte ovanpå panelen (mitt i kapseln: ${p.traff}).`);
        krav(k.panelkant === 0, `${namn}: ${k.panelkant} element med data-panelkant, väntade inga.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `panel-390-${tema}-overst.png`) });
        await page.evaluate(() => {
          const panel = /** @type {HTMLElement} */ (document.querySelector("[data-radpanel]"));
          panel.scrollTop = panel.scrollHeight;
        });
        await page.waitForTimeout(150);
        const slut = await page.evaluate(() => ({
          sista: /** @type {Element} */ (document.querySelector("[data-radpanel] [data-sista-raden]")).getBoundingClientRect().bottom,
          knapprad: document.querySelector("[data-radpanel] [data-knapprad]")?.getBoundingClientRect().bottom ?? null,
        }));
        const tak = Math.min(k.kapsel?.top ?? 0, k.mikrofon?.top ?? 0);
        matt.push(`${namn}: rullad till botten slutar sista raden ${slut.sista}, knappraden ${slut.knapprad}, kapslarna börjar ${tak}`);
        krav(slut.knapprad !== null, `${namn}: panelen har ingen knapprad (golv).`);
        krav(slut.sista <= tak + 0.5, `${namn}: panelens sista rad slutar vid ${slut.sista}, under kapslarnas överkant (${tak}).`);
        krav(slut.knapprad !== null && slut.knapprad <= tak + 0.5, `${namn}: knappraden slutar vid ${slut.knapprad}, under kapslarnas överkant (${tak}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `panel-390-${tema}-botten.png`) });
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (3) Nytt ärende ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const namn = `glas (3) skapa 390 ${tema}`;
      const { page, context } = await oppna(TELEFON, tema, "skapa");
      try {
        await page.locator("[data-skapa-panel]").waitFor();
        const k = await kapslar(page);
        const s = await page.evaluate(() => ({
          panel: /** @type {Element} */ (document.querySelector("[data-skapa-panel]")).getBoundingClientRect().bottom,
          knappar: /** @type {Element} */ (document.querySelector("[data-skapa-knappar]")).getBoundingClientRect().bottom,
        }));
        const tak = Math.min(k.kapsel?.top ?? 0, k.mikrofon?.top ?? 0);
        matt.push(`${namn}: panelen slutar ${s.panel} av ${k.hojd}, knappraden ${s.knappar}, kapslarna börjar ${tak}`);
        krav(Math.abs(s.panel - k.hojd) <= 1, `${namn}: skapa-panelen slutar vid ${s.panel}, inte vid fönstrets underkant (${k.hojd}).`);
        krav(s.knappar <= tak + 0.5, `${namn}: knappraden slutar vid ${s.knappar}, under kapslarnas överkant (${tak}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `skapa-390-${tema}.png`) });
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (7) toppraden utan band, och toningen bara när sidan har rullats ───────────────────────────────────────────────────────────────
    for (const vp of [TELEFON, DATOR]) {
      const namn = `glas (7) toppraden ${vp.width} ${tema}`;
      const { page, context } = await oppna(vp, tema, "sida");
      try {
        const las = () =>
          page.evaluate(() => {
            const h = /** @type {HTMLElement} */ (document.querySelector("header[data-ops-topprad]"));
            const ton = document.querySelector("[data-ops-toppton]");
            const kapsel = document.querySelector("[data-ops-toppkapsel]");
            const grupp = document.querySelector("header [data-gruppvaxlare]")?.parentElement;
            const synlig = (/** @type {Element | null | undefined} */ e) => Boolean(e && e.getBoundingClientRect().width > 0);
            return {
              bg: getComputedStyle(h).backgroundColor,
              linje: getComputedStyle(h).borderBottomWidth,
              ton: ton ? Number(getComputedStyle(ton).opacity) : null,
              tonBotten: ton ? ton.getBoundingClientRect().bottom - h.getBoundingClientRect().bottom : null,
              kapselGlas: kapsel ? /ops-glas/.test(kapsel.className) : false,
              gruppGlas: synlig(grupp) ? /ops-glas/.test(/** @type {Element} */ (grupp).className) : null,
              rullat: scrollY,
            };
          });
        const start = await las();
        await page.evaluate(() => scrollTo(0, 400));
        await page.waitForTimeout(250);
        const rullad = await las();
        matt.push(`${namn}: huvudet ${start.bg}, toningen ${start.ton} i startläget och ${rullad.ton} rullad ${rullad.rullat} px, ${rullad.tonBotten} px under huvudet, kapseln glas ${start.kapselGlas}, gruppknappen glas ${start.gruppGlas}`);
        krav(/rgba\(0, 0, 0, 0\)|transparent/.test(start.bg), `${namn}: toppraden har en bakgrund (${start.bg}), väntade inget band.`);
        krav(start.ton === 0, `${namn}: toningen syns i startläget (opacitet ${start.ton}).`);
        krav(rullad.rullat > 0 && rullad.ton === 1, `${namn}: toningen syns inte när sidan har rullats (opacitet ${rullad.ton}, rullat ${rullad.rullat}).`);
        krav(rullad.tonBotten !== null && Math.abs(rullad.tonBotten - 18) <= 1, `${namn}: toningen går ${rullad.tonBotten} px under huvudet, väntade 18.`);
        krav(start.kapselGlas, `${namn}: klungan till höger är inte glas.`);
        if (vp.width < 768) krav(start.gruppGlas === true, `${namn}: gruppknappen är inte en egen glasruta (${start.gruppGlas}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `sida-${vp.width}-${tema}-rullad.png`) });
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (8) gruppanelen är ett eget glasark under gruppknappen ──────────────────────────────────────────────────────────────────────────
    {
      const namn = `glas (8) gruppanelen 390 ${tema}`;
      const { page, context } = await oppna(TELEFON, tema, "rader");
      try {
        await page.evaluate(() => {
          const y = /** @type {HTMLElement} */ (document.querySelector("[data-ops-rullyta]"));
          y.scrollTop = 300;
        });
        await page.locator("header [data-gruppvaxlare]").click();
        await page.locator("[data-gruppanel-glas]").waitFor();
        await page.waitForTimeout(250);
        const ark = await page.evaluate(() => {
          const p = /** @type {HTMLElement} */ (document.querySelector("[data-gruppanel-glas]"));
          const r = p.getBoundingClientRect();
          const knapp = /** @type {Element} */ (document.querySelector("header [data-gruppvaxlare]")).getBoundingClientRect();
          const st = getComputedStyle(p);
          const kapsel = document.querySelector("[data-flytande-kapsel]")?.getBoundingClientRect();
          return { left: r.left, top: r.top, bottom: r.bottom, knappBotten: knapp.bottom, radie: [st.borderTopLeftRadius, st.borderTopRightRadius, st.borderBottomLeftRadius, st.borderBottomRightRadius].map(parseFloat), glas: /ops-glas/.test(p.className), oskarpa: st.backdropFilter, kapselTopp: kapsel?.top ?? null };
        });
        matt.push(`${namn}: arket x ${ark.left}, y ${ark.top} till ${ark.bottom}, gruppknappen slutar ${ark.knappBotten}, hörn ${ark.radie.join("/")}, ${ark.oskarpa}`);
        krav(ark.glas && /blur/.test(ark.oskarpa), `${namn}: arket är inte glas (${ark.oskarpa}).`);
        krav(ark.left >= 8, `${namn}: arket står mot skärmens kant (x ${ark.left}), väntade luft.`);
        krav(ark.top > ark.knappBotten + 2, `${namn}: arket börjar vid ${ark.top}, inte med luft under gruppknappen (${ark.knappBotten}).`);
        krav(ark.radie.every((x) => x >= 12), `${namn}: arket är inte rundat runt om (${ark.radie.join("/")}).`);
        krav(ark.kapselTopp === null || ark.bottom <= ark.kapselTopp, `${namn}: arket går ned över bottenraden (${ark.bottom} mot ${ark.kapselTopp}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gruppanelen-390-${tema}.png`) });
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (9) den valda flikens yta, och (10) Verktyg-kortet ──────────────────────────────────────────────────────────────────────────────
    {
      const namn = `glas (9) vald flik 390 ${tema}`;
      const { page, context } = await oppna(TELEFON, tema, "rader");
      try {
        const markering = () =>
          page.evaluate(() => {
            const m = document.querySelector("[data-flik-markering]");
            const vald = document.querySelector('[data-flytande-kapsel] [aria-current="page"]');
            if (!m || !vald) return null;
            const r = m.getBoundingClientRect();
            const v = vald.getBoundingClientRect();
            const canvas = getComputedStyle(document.body).backgroundColor;
            // Färgerna som sRGB, oavsett hur webbläsaren skriver dem (`oklab(...)` för en `color-mix`): en pixel i en duk.
            const duk = document.createElement("canvas");
            duk.width = duk.height = 1;
            const ctx = /** @type {CanvasRenderingContext2D} */ (duk.getContext("2d"));
            const srgb = (/** @type {string} */ c) => {
              ctx.clearRect(0, 0, 1, 1);
              ctx.fillStyle = c;
              ctx.fillRect(0, 0, 1, 1);
              return `rgb(${[...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).join(", ")})`;
            };
            return { mitt: r.left + r.width / 2, valdMitt: v.left + v.width / 2, farg: srgb(getComputedStyle(m).backgroundColor), canvas: srgb(canvas), namn: (vald.textContent || "").trim(), ikon: getComputedStyle(/** @type {Element} */ (vald.querySelector("svg"))).color, accent: getComputedStyle(document.documentElement).getPropertyValue("--color-accent") };
          });
        const forst = await markering();
        matt.push(`${namn}: ytan bakom ${forst?.namn} vid ${forst?.mitt} (fliken ${forst?.valdMitt}), ${forst?.farg} mot sidan ${forst?.canvas}`);
        krav(forst !== null && Math.abs(forst.mitt - forst.valdMitt) <= 1, `${namn}: ytan står inte bakom den valda fliken (${JSON.stringify(forst)}).`);
        if (forst) {
          const rgb = (/** @type {string} */ c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
          const [a, b] = [lum(rgb(forst.farg)), lum(rgb(forst.canvas))];
          if (tema === "dark") krav(Math.abs(a - b) < 0.002, `${namn}: ytan har inte sidans färg i mörkt tema (${forst.farg} mot ${forst.canvas}).`);
          else krav(a < b && a / b > 0.7 && a / b < 0.92, `${namn}: ytan är inte en ton mörkare än sidan i ljust tema (${forst.farg} mot ${forst.canvas}).`);
        }
        // (10) Verktyg-kortet.
        const knamn = `glas (10) verktygskortet 390 ${tema}`;
        await page.locator("nav[data-flytande-navigering] [data-ops-appar-knapp]").click();
        await page.locator("[data-appar-kort]").waitFor();
        await page.waitForTimeout(450);
        const glid = await markering();
        krav(glid !== null && glid.namn.includes("Verktyg") && Math.abs(glid.mitt - glid.valdMitt) <= 1, `${namn}: ytan gled inte till Verktyg när kortet öppnades (${JSON.stringify(glid)}).`);
        const kort = await page.evaluate(() => {
          const k = /** @type {HTMLElement} */ (document.querySelector("[data-appar-kort]"));
          const r = k.getBoundingClientRect();
          const kapsel = /** @type {Element} */ (document.querySelector("[data-flytande-kapsel]")).getBoundingClientRect();
          const st = getComputedStyle(k);
          const idag = /** @type {Element} */ ([...document.querySelectorAll("[data-flytande-kapsel] a")].find((a) => (a.textContent || "").includes("Idag")));
          const ir = idag.getBoundingClientRect();
          const traff = document.elementFromPoint(ir.left + ir.width / 2, ir.top + ir.height / 2);
          return { left: r.left - kapsel.left, right: kapsel.right - r.right, bottom: r.bottom, kapselTopp: kapsel.top, kapselBotten: kapsel.bottom, hojd: innerHeight, radie: [st.borderTopLeftRadius, st.borderTopRightRadius, st.borderBottomLeftRadius, st.borderBottomRightRadius].map(parseFloat), radenNas: Boolean(traff?.closest("nav[data-flytande-navigering]")), kryss: k.querySelectorAll('[aria-label="Stäng"]').length, anpassa: [...k.querySelectorAll("button")].some((b) => (b.textContent || "").trim() === "Anpassa"), handtag: k.querySelector("[data-ark-handtag]") !== null };
        });
        const luftRad = kort.kapselTopp - kort.bottom;
        const luftKant = kort.hojd - kort.kapselBotten;
        matt.push(`${knamn}: kortet ${kort.left} px från kapselns vänsterkant, ${luftRad} px över kapseln (kapseln ${luftKant} px över kanten), hörn ${kort.radie.join("/")}, raden går att trycka på: ${kort.radenNas}`);
        krav(Math.abs(luftRad - luftKant) <= 1, `${knamn}: luften mot raden (${luftRad}) är inte densamma som mellan raden och skärmens kant (${luftKant}).`);
        // Samma luft mot sidorna som raden: kortets kanter står i linje med kapselns vänsterkant och radens högerkant (mikrofonen).
        krav(Math.abs(kort.left) <= 1, `${knamn}: kortets vänsterkant står ${kort.left} px från kapselns, väntade samma luft mot sidan som raden.`);
        krav(kort.radie.every((x) => x >= 12), `${knamn}: kortet är inte rundat runt om (${kort.radie.join("/")}).`);
        krav(kort.radenNas, `${knamn}: bottenraden går inte att trycka på medan kortet är öppet.`);
        krav(kort.kryss === 0, `${knamn}: kortet har ett kryss.`);
        krav(kort.anpassa && kort.handtag, `${knamn}: kortet saknar handtaget (${kort.handtag}) eller Anpassa (${kort.anpassa}).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `verktyg-390-${tema}.png`) });
        // Ett nytt tryck på Verktyg stänger.
        await page.locator("nav[data-flytande-navigering] [data-ops-appar-knapp]").click();
        await page.waitForTimeout(500);
        krav((await page.locator("[data-appar-kort]").count()) === 0, `${knamn}: ett nytt tryck på Verktyg stängde inte kortet.`);
        // Escape stänger.
        await page.locator("nav[data-flytande-navigering] [data-ops-appar-knapp]").click();
        await page.locator("[data-appar-kort]").waitFor();
        await page.keyboard.press("Escape");
        await page.waitForTimeout(500);
        krav((await page.locator("[data-appar-kort]").count()) === 0, `${knamn}: Escape stängde inte kortet.`);
        // Ett tryck på Kalender går dit och stänger.
        await page.locator("nav[data-flytande-navigering] [data-ops-appar-knapp]").click();
        await page.locator("[data-appar-kort]").waitFor();
        await page.waitForTimeout(400);
        await page.locator("nav[data-flytande-navigering] a", { hasText: "Kalender" }).click();
        await page.waitForTimeout(500);
        const efter = await page.evaluate(() => ({ kort: document.querySelectorAll("[data-appar-kort]").length, kalender: document.querySelector("[data-kalender-rulle]") !== null }));
        krav(efter.kort === 0 && efter.kalender, `${knamn}: ett tryck på Kalender stängde inte kortet eller gick inte dit (${JSON.stringify(efter)}).`);
        const slut = await markering();
        krav(slut !== null && slut.namn.includes("Kalender") && Math.abs(slut.mitt - slut.valdMitt) <= 1, `${namn}: ytan står inte bakom Kalender efter navigeringen (${JSON.stringify(slut)}).`);
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (11) cllp/lifehub.app#1352: en pixel i taget, och inget hoppar ──────────────────────────────────────────────────────────────────
    for (const [vy, rullyta, fast] of /** @type {const} */ ([["kalender", "[data-kalender-rulle]", "[data-kalender-verktyg]"], ["rader", "[data-ops-rullyta]", "[data-glas-fast]"]])) {
      const namn = `glas (11) ${vy} en pixel i taget 390 ${tema}`;
      const { page, context } = await oppna(TELEFON, tema, vy, { hasTouch: true, isMobile: true });
      try {
        const lage = () =>
          page.evaluate(({ rullyta: rv, fast: fv }) => {
            const y = /** @type {HTMLElement} */ (document.querySelector(rv));
            const yr = y.getBoundingClientRect();
            // Första synliga raden: det första barnbarnet vars underkant ligger under ytans överkant.
            // Det som står fast inne i ytan (kalenderns veckodagsrad, `sticky`) räknas inte: det ska stå still.
            const fastIYtan = (/** @type {Element} */ e) => { for (let p = e; p && p !== y; p = /** @type {Element} */ (p.parentElement)) if (getComputedStyle(p).position === "sticky") return true; return false; };
            // Samma rad följs så länge den syns: dess läge i ytan (överkant plus rullning) ska vara detsamma i varje steg. När den har
            // rullat ut väljs nästa första synliga rad, och dess läge blir det nya utgångsläget.
            const w = /** @type {any} */ (window);
            const synlig = (/** @type {Element} */ e) => e.isConnected && e.getBoundingClientRect().bottom > yr.top + 1 && e.getBoundingClientRect().top < yr.bottom - 1;
            if (!w.__foljd || !synlig(w.__foljd)) {
              w.__foljd = [...y.querySelectorAll("li, [data-dag], h2, h3, p, button")].find((e) => synlig(e) && e.getBoundingClientRect().height > 0 && !fastIYtan(e)) ?? null;
              w.__foljdBas = w.__foljd ? w.__foljd.getBoundingClientRect().top + y.scrollTop : null;
            }
            const avvikelse = w.__foljd ? w.__foljd.getBoundingClientRect().top + y.scrollTop - w.__foljdBas : null;
            return { fast: /** @type {Element} */ (document.querySelector(fv)).getBoundingClientRect().top, dok: scrollY, topp: y.scrollTop, avvikelse };
          }, { rullyta, fast });
        const cdp = await context.newCDPSession(page);
        const mitt = await page.evaluate((rv) => {
          const r = /** @type {Element} */ (document.querySelector(rv)).getBoundingClientRect();
          return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + 120) };
        }, rullyta);
        const start = await lage();
        let hopp = 0;
        let dokMax = 0;
        let fastFlytt = 0;
        let steg = 0;
        // Rulla 1 px i taget nedåt och sedan uppåt förbi toppen, med riktiga fingrar (touch) i listan och över det fasta elementet ovanför den.
        for (const [riktning, antal, over] of /** @type {const} */ ([[1, 90, "lista"], [-1, 110, "lista"], [1, 30, "fast"], [-1, 40, "fast"]])) {
          const punkt = over === "lista" ? mitt : await page.evaluate((fv) => {
            const r = /** @type {Element} */ (document.querySelector(fv)).getBoundingClientRect();
            return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
          }, fast);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [punkt] });
          for (let i = 1; i <= antal; i += 1) {
            await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: punkt.x, y: punkt.y - riktning * i }] });
            const nu = await lage();
            steg += 1;
            dokMax = Math.max(dokMax, Math.abs(nu.dok));
            fastFlytt = Math.max(fastFlytt, Math.abs(nu.fast - start.fast));
            if (nu.avvikelse !== null && Math.abs(nu.avvikelse) > 1) hopp += 1;
          }
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          await page.waitForTimeout(80);
        }
        matt.push(`${namn}: ${steg} steg, dokumentet rullade högst ${dokMax} px, det fasta elementet flyttade sig högst ${fastFlytt} px, ${hopp} steg där första raden inte följde rullningen`);
        krav(steg >= 250, `${namn}: bara ${steg} steg mätta (golv 250).`);
        krav(dokMax <= 1, `${namn}: dokumentet rullade ${dokMax} px ovanpå listan, och sidan hoppar.`);
        krav(fastFlytt <= 1, `${namn}: det fasta elementet ovanför listan flyttade sig ${fastFlytt} px.`);
        krav(hopp === 0, `${namn}: i ${hopp} steg stod första synliga raden inte still mot listans rullning.`);
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (13) toningen börjar under det nedersta fasta elementet, och utan fasta element under toppraden ─────────────────────────────────
    {
      const namn = `glas (13) med fast rad 390 ${tema}`;
      const { page, context } = await oppna(TELEFON, tema, "rader");
      try {
        await page.evaluate(() => {
          const y = /** @type {HTMLElement} */ (document.querySelector("[data-ops-rullyta]"));
          y.scrollTop = 260;
          y.dispatchEvent(new Event("scroll"));
        });
        await page.waitForTimeout(200);
        const r = await page.evaluate(() => {
          const fast = /** @type {Element} */ (document.querySelector("[data-glas-fast]")).getBoundingClientRect();
          const yta = /** @type {Element} */ (document.querySelector("[data-ops-rullyta]")).getBoundingClientRect();
          const huvud = /** @type {Element} */ (document.querySelector("header[data-ops-topprad]")).getBoundingClientRect();
          return { fastTopp: fast.top, fastBotten: fast.bottom, ytaTopp: yta.top, huvudBotten: huvud.bottom, dok: scrollY };
        });
        const direktUnder = await skillnadMotSidan(page, r.ytaTopp + 1, 2);
        const efterToningen = await skillnadMotSidan(page, r.ytaTopp + 24, 40);
        // ⛔ Samma remsa utan toningen (0.328.0 efter 0.327.0, cllp/lifehub.app#1346 och #1351). Remsan ligger 1 till 2 px under ytans överkant, där
        // masken släpper igenom högst 2/18 av innehållet (`--toning-langd` 18 px). Med glasets äldre rader låg ett mellanrum där vid 260 px, och då
        // räckte TONAT; listraden från 1346 lägger en textrad precis i kanten, och den ger 28 med fungerande toning. Kravet mäter därför toningen mot
        // vad som faktiskt står där: tonat är högst TONAT, eller högst 15 procent av samma remsa utan mask (en toning som inte börjar vid kanten ger 100).
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `fast-rad-390-${tema}-rullad.png`) });
        const utanToning = await page.evaluate(() => {
          const y = /** @type {HTMLElement} */ (document.querySelector("[data-ops-rullyta]"));
          y.style.setProperty("mask-image", "none");
          y.style.setProperty("-webkit-mask-image", "none");
        }).then(() => skillnadMotSidan(page, r.ytaTopp + 1, 2));
        matt.push(`${namn}: den fasta raden ${r.fastTopp} till ${r.fastBotten}, listan börjar ${r.ytaTopp}, direkt under raden ${direktUnder} (utan toningen ${utanToning}), efter toningen ${efterToningen}, dokumentet rullat ${r.dok}`);
        krav(r.ytaTopp >= r.fastBotten - 0.5, `${namn}: listan börjar vid ${r.ytaTopp}, ovanför den fasta radens underkant (${r.fastBotten}): innehåll syns bakom den.`);
        krav(r.dok === 0 && r.fastTopp >= r.huvudBotten - 0.5, `${namn}: den fasta raden står inte fast under toppraden (rullat ${r.dok}, raden ${r.fastTopp}, huvudet ${r.huvudBotten}).`);
        krav(direktUnder <= TONAT || direktUnder <= utanToning * 0.15, `${namn}: innehållet syns direkt under den fasta raden (skillnad ${direktUnder}, utan toningen ${utanToning}), toningen börjar inte vid dess underkant.`);
        krav(efterToningen >= 40, `${namn}: inget innehåll syns efter toningen (skillnad ${efterToningen}, golv).`);
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }
    {
      const namn = `glas (13) utan fasta element 390 ${tema}`;
      const { page, context } = await oppna(TELEFON, tema, "sida");
      try {
        await page.evaluate(() => scrollTo(0, 400));
        await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const huvud = /** @type {Element} */ (document.querySelector("header[data-ops-topprad]")).getBoundingClientRect();
          const grupp = /** @type {Element} */ (document.querySelector("header [data-gruppvaxlare]")).getBoundingClientRect();
          const kapsel = /** @type {Element} */ (document.querySelector("[data-ops-toppkapsel]")).getBoundingClientRect();
          return { huvudBotten: huvud.bottom, mellanFran: grupp.right + 4, mellanTill: kapsel.left - 4, mitt: (huvud.top + huvud.bottom) / 2 };
        });
        const mellan = await skillnadMotSidan(page, r.mitt, 2, Math.round(r.mellanFran), Math.round(r.mellanTill));
        const direktUnder = await skillnadMotSidan(page, r.huvudBotten + 1, 2);
        const efterToningen = await skillnadMotSidan(page, r.huvudBotten + 24, 80);
        matt.push(`${namn}: mellan kapslarna ${mellan}, direkt under toppraden ${direktUnder}, efter toningen ${efterToningen}`);
        krav(mellan <= TONAT, `${namn}: innehåll syns mellan toppradens kapslar (skillnad ${mellan}).`);
        krav(direktUnder <= TONAT, `${namn}: innehållet syns direkt under toppraden (skillnad ${direktUnder}), toningen börjar inte där.`);
        krav(efterToningen >= 40, `${namn}: inget innehåll syns efter toningen (skillnad ${efterToningen}, golv).`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `utan-fast-390-${tema}-rullad.png`) });
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (14) cllp/lifehub.app#1360: Skicka och panelens knapp hamnar aldrig under mikrofonen på datorn ────────────────────────────────────
    for (const bredd of [1024, 1280, 1440]) {
      const vp = { width: bredd, height: bredd === 1024 ? 768 : 900 };
      for (const [fall, innehall, valjare] of /** @type {const} */ ([
        ["Skicka i samtalet", "chatt", "form[data-skrivfalt] button[type=submit]"],
        ["Skicka in i Nytt ärende", "skapa", "[data-skapa-knappar] button[type=submit]"],
      ])) {
        const namn = `glas (14) ${fall} ${bredd} ${tema}`;
        const { page, context } = await oppna(vp, tema, innehall);
        try {
          await page.waitForTimeout(250);
          // Skicka är avstängd med tomt fält: en bokstav gör den tryckbar, så att det är den riktiga knappen som prövas.
          if (innehall === "chatt") await page.locator("form[data-skrivfalt] textarea").fill("Hej");
          const r = await page.evaluate((v) => {
            const knapp = /** @type {HTMLElement | null} */ (document.querySelector(v));
            const mik = document.querySelector("[data-ops-flytande-talk] [data-talk-knapp]");
            if (!knapp || !mik) return { saknas: !knapp ? "knappen" : "mikrofonen" };
            const k = knapp.getBoundingClientRect();
            const m = mik.getBoundingClientRect();
            const traff = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2);
            return { saknas: null, traffar: Boolean(traff && knapp.contains(traff)), iMikrofonen: Boolean(traff?.closest("[data-ops-flytande-talk]")), k: { left: k.left, right: k.right, top: k.top, bottom: k.bottom }, m: { left: m.left, top: m.top } };
          }, valjare);
          if (r.saknas) {
            krav(false, `${namn}: ${r.saknas} saknas (golv).`);
          } else {
            matt.push(`${namn}: knappen ${Math.round(r.k.left)} till ${Math.round(r.k.right)}, ${Math.round(r.k.top)} till ${Math.round(r.k.bottom)}; mikrofonen från x ${Math.round(r.m.left)}, y ${Math.round(r.m.top)}; mitten träffar knappen: ${r.traffar}`);
            krav(r.traffar && !r.iMikrofonen, `${namn}: ett tryck mitt på knappen träffar ${r.iMikrofonen ? "mikrofonen" : "något annat"}, inte knappen.`);
          }
          if (bildmapp && bredd !== 1440) await page.screenshot({ path: path.join(bildmapp, `mikrofon-${innehall}-${bredd}-${tema}.png`) });
        } catch (fel) {
          krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
        } finally {
          await context.close();
        }
      }
    }
    // Idag på datorn: sista raden går att rulla fram ovanför mikrofonen (rullytans luft, `--talk-reserv-botten`).
    for (const bredd of [1024, 1280]) {
      const namn = `glas (14) Idag sista raden ${bredd} ${tema}`;
      const { page, context } = await oppna({ width: bredd, height: 800 }, tema, "rader");
      try {
        await page.evaluate(() => {
          const y = /** @type {HTMLElement} */ (document.querySelector("[data-ops-rullyta]"));
          y.scrollTop = y.scrollHeight;
        });
        await page.waitForTimeout(150);
        const r = await page.evaluate(() => ({
          sista: /** @type {Element} */ (document.querySelector("[data-sista-idag]")).getBoundingClientRect().bottom,
          mik: /** @type {Element} */ (document.querySelector("[data-ops-flytande-talk] [data-talk-knapp]")).getBoundingClientRect().top,
          dok: document.documentElement.scrollHeight - innerHeight,
        }));
        matt.push(`${namn}: sista raden slutar ${r.sista}, mikrofonen börjar ${r.mik}, dokumentet rullar ${r.dok} px`);
        krav(r.sista <= r.mik, `${namn}: sista raden slutar vid ${r.sista}, under mikrofonens överkant (${r.mik}).`);
        krav(r.dok <= 1, `${namn}: dokumentet rullar ${r.dok} px ovanpå rullytan.`);
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }

    // ── (6) 1280 px ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const namn = `glas (6) dator 1280 ${tema}`;
      const { page, context } = await oppna(DATOR, tema, "rader");
      try {
        const k = await kapslar(page);
        krav(k.kapsel === null, `${namn}: bottenradens kapsel syns på datorn.`);
        krav(k.dator !== null, `${namn}: mikrofonen nere till höger syns inte.`);
        const s = await glasStil(page, "[data-ops-flytande-talk] [data-talk-knapp]");
        krav(s !== null && s.alfa > 0.4 && s.alfa < 0.9 && /blur/.test(s.oskarpa) && /inset/.test(s.skugga), `${namn}: mikrofonen är inte glas (${s?.bg}, ${s?.oskarpa}).`);
        const ytan = await page.evaluate(() => {
          const y = /** @type {HTMLElement} */ (document.querySelector("[data-glas-tatt]")?.closest(".overflow-y-auto"));
          y.scrollTop = y.scrollHeight;
          return { under: y.style.getPropertyValue("--fullhojd-under"), over: document.documentElement.scrollHeight - innerHeight };
        });
        await page.waitForTimeout(100);
        matt.push(`${namn}: mikrofonen ${k.dator?.top} till ${k.dator?.bottom}, ytan går in under en rad: ${ytan.under}, dokumentet rullar ${ytan.over} px`);
        // Ingen bottenrad på datorn: ytan slutar vid fönstrets kant som förut och går inte in under något (golvet för (1)).
        krav(ytan.under === "0px", `${namn}: rullytan räknar med en rad som inte finns på datorn (--fullhojd-under ${ytan.under}).`);
        krav(ytan.over <= 1, `${namn}: dokumentet rullar ${ytan.over} px ovanpå rullytan på datorn.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `idag-1280-${tema}-botten.png`) });
        await tattBakomKapslarna(page);
        const res = await glasKontrast(page, "[data-ops-flytande-talk] [data-talk-knapp]");
        matt.push(`glas (5) mikrofonen 1280 ${tema}: ${res.map((r) => `${r.namn} ${r.p10.toFixed(2)}`).join(", ")}`);
        krav(res.length >= 1, `glas (5) mikrofonen 1280 ${tema}: inget mätt element (golv).`);
        for (const r of res) krav(r.p10 >= GOLV_KONTRAST, `glas (5) mikrofonen 1280 ${tema}: "${r.namn}" har kontrasten ${r.p10.toFixed(2)}:1, under ${GOLV_KONTRAST}:1.`);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `idag-1280-${tema}-tatt-bakom.png`) });
        await page.getByRole("button", { name: /Ljudkoll inför spelningen 1\b/ }).first().click();
        await page.locator("[data-radpanel]").waitFor();
        await page.waitForTimeout(250);
        await page.evaluate(() => {
          const panel = /** @type {HTMLElement} */ (document.querySelector("[data-radpanel]"));
          panel.scrollTop = panel.scrollHeight;
        });
        await page.waitForTimeout(100);
        if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `panel-1280-${tema}-botten.png`) });
      } catch (fel) {
        krav(false, `${namn}: ${String(/** @type {Error} */ (fel).message).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  app.stada();
}

for (const rad of matt) console.log(`  mätt: ${rad}`);
if (brott.length) {
  console.error(`\ncheck-glas: ${brott.length} brott av ${kontroller} kontroller (${varifran})\n`);
  for (const b of brott) console.error(`  ${b}`);
  process.exit(1);
}
console.log(`\ncheck-glas: ${kontroller} kontroller, inga brott (${varifran})`);
