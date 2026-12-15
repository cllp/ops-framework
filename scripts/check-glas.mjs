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
  await page.locator(innehall === "skapa" ? "[data-skapa-panel]" : 'ul[aria-label="Idag"] li').first().waitFor();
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
        for (const [vad, valjare, golv] of /** @type {const} */ ([["kapseln", "[data-flytande-kapsel]", 4], ["mikrofonen", "nav[data-flytande-navigering] [data-talk-knapp]", 1], ["plusset", "[data-ops-flytande-skapa]", 1]])) {
          const res = await glasKontrast(page, valjare);
          matt.push(`glas (5) ${vad} 390 ${tema}: ${res.map((r) => `${r.namn} ${r.p10.toFixed(2)} (min ${r.min.toFixed(2)})`).join(", ")}`);
          krav(res.length >= golv, `glas (5) ${vad} 390 ${tema}: ${res.length} mätta element, väntade minst ${golv} (golv).`);
          for (const r of res) krav(r.p10 >= GOLV_KONTRAST, `glas (5) ${vad} 390 ${tema}: "${r.namn}" har kontrasten ${r.p10.toFixed(2)}:1 mot glaset över tät text (tionde percentilen), under ${GOLV_KONTRAST}:1.`);
        }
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
