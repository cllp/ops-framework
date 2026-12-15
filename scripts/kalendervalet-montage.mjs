#!/usr/bin/env node
/**
 * Skärmbilder och mätning av kalendervalet (0.325.0, cllp/lifehub.app#1342), 390 och 1280 px, ljust och mörkt. Kör `npm run build` först.
 * Valfri första parameter: mappen bilderna hamnar i (förval `docs/skiss/kalendervalet`).
 *
 * Bilderna: filterbladet med listan (`blad-*`), radens meny efter ett långtryck på telefonen och efter ⋮ på datorn (`meny-*`), kalenderns väljare (`kalender-*`)
 * och skissen bredvid bladet på telefonen (`montage-*`). Mätningen: inget i listan flödar över i sidled, varje kalenderrad är minst 44 px hög, ingen sektion står
 * i versaler, ⋮ syns från 768 px och inte under, menyn har Visa bara den här och visningen, och den ligger inom fönstret. Ett brott ger en röd utgång.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ut = process.argv[2] ? path.resolve(process.argv[2]) : path.join(rot, "docs", "skiss", "kalendervalet");
fs.mkdirSync(ut, { recursive: true });
const skiss = path.join(rot, "docs", "skiss", "kalendervalet", "kalendrar.png");

/** @type {string[]} */
const brott = [];
/** @type {string[]} */
const matt = [];
const krav = (/** @type {boolean} */ ok, /** @type {string} */ text) => void (ok || brott.push(text));

/** Mäter listan i bladet. @param {import("playwright").Page} page */
const matListan = (page) =>
  page.evaluate(() => {
    const lista = document.querySelector("[data-filterblad] [data-kalenderlista]") || document.querySelector("[data-radix-popper-content-wrapper] [data-kalenderlista]");
    if (!lista) return null;
    const r = lista.getBoundingClientRect();
    const rader = [...lista.querySelectorAll("[data-kalenderrad]")].map((x) => {
      const b = x.getBoundingClientRect();
      const meny = /** @type {HTMLElement} */ (x.querySelector("[data-kalenderrad-meny]"));
      const m = meny.getBoundingClientRect();
      return { id: x.getAttribute("data-kalenderrad"), h: Math.round(b.height), hoger: Math.round(b.right), menySyns: m.width > 2 && m.height > 2 };
    });
    const versaler = [...lista.querySelectorAll("[data-kalendersektion] > p, [data-kalenderlista-rubrik] h3")].filter((p) => getComputedStyle(p).textTransform === "uppercase").length;
    const ruta = lista.querySelector("[data-kalenderrad-ruta]")?.getBoundingClientRect();
    return { bredd: Math.round(r.width), hoger: Math.round(r.right), vw: innerWidth, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, rader, versaler, ruta: ruta ? Math.round(ruta.width) : 0, tips: (/** @type {HTMLElement | null} */ (lista.querySelector("[data-kalenderlista-tips]"))?.innerText || "").trim() };
  });

const { sida, stada } = await byggYta({ rot, yta: path.join("scripts", "lib", "kalendervalet-yta.jsx"), namn: "kalendervalet" });
try {
  const { browser } = await startaWebblasare();
  for (const bredd of [390, 1280]) {
    for (const tema of /** @type {const} */ (["dark", "light"])) {
      const telefon = bredd < 768;
      const namn = `${bredd} ${tema === "light" ? "ljust" : "mörkt"}`;
      const fil = (/** @type {string} */ slag) => path.join(ut, `${slag}-${tema === "light" ? "ljus" : "mork"}-${bredd}.png`);
      const context = await browser.newContext({ viewport: { width: bredd, height: telefon ? 1200 : 900 }, deviceScaleFactor: 2, colorScheme: tema, hasTouch: telefon });
      const page = await context.newPage();
      await page.setContent(sida, { waitUntil: "load" });

      // Filterbladet.
      await page.locator("[data-filterblad-knapp]").click();
      await page.locator("[data-filterblad] [data-kalenderlista]").waitFor();
      await page.waitForTimeout(350);
      const m = await matListan(page);
      matt.push(`${namn} bladet: ${JSON.stringify(m)}`);
      krav(!!m && m.rader.length === 6, `${namn}: ${m ? m.rader.length : 0} kalenderrader i bladet, väntat 6 (golv).`);
      if (m) {
        krav(m.over <= 0 && m.hoger <= m.vw, `${namn}: listan flödar över i sidled (${m.over} px, höger kant ${m.hoger} av ${m.vw}).`);
        krav(m.rader.every((r) => r.h >= 44), `${namn}: en kalenderrad är lägre än 44 px (${m.rader.map((r) => r.h).join("/")}).`);
        krav(m.versaler === 0, `${namn}: ${m.versaler} rubriker i versaler.`);
        krav(m.rader.every((r) => r.menySyns === !telefon), `${namn}: ⋮ ${telefon ? "syns under 768 px" : "syns inte från 768 px"} (${m.rader.map((r) => r.menySyns).join("/")}).`);
        // Det som SYNS (`innerText`): med finger under 768 px, med mus från 768 px.
        krav(telefon ? /^Tryck för att visa eller dölja\. Håll in/.test(m.tips) : /^Klicka för att visa eller dölja\. Högerklicka eller välj ⋮/.test(m.tips), `${namn}: raden längst ned säger "${m.tips}".`);
      }
      const blad = page.locator("[data-filterblad]");
      await blad.screenshot({ path: fil("blad") });
      console.log(fil("blad"));

      // Radens meny: långtryck på telefonen, ⋮ på datorn.
      if (telefon) {
        const yta = page.locator('[data-filterblad] [data-kalenderrad="pappa"] [data-kalenderrad-yta]');
        const b = /** @type {{ x: number, y: number, width: number, height: number }} */ (await yta.boundingBox());
        const cdp = await context.newCDPSession(page);
        const punkt = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [punkt] });
        await page.waitForTimeout(800);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else {
        await page.locator('[data-filterblad] [data-kalenderrad="pappa"] [data-ops-atgard-knapp]').click();
      }
      const meny = page.getByRole("menu", { name: "Barnveckor · Pappa" });
      let menyOk = true;
      await meny.waitFor({ timeout: 3000 }).catch(() => {
        menyOk = false;
      });
      krav(menyOk, `${namn}: radens meny öppnades inte av ${telefon ? "långtrycket" : "⋮"}.`);
      if (menyOk) {
        await page.waitForTimeout(250);
        const mm = await page.evaluate(() => {
          const c = /** @type {HTMLElement} */ (document.querySelector('[data-radix-popper-content-wrapper] [role="menu"]')?.closest("[data-radix-popper-content-wrapper]"));
          const r = c.getBoundingClientRect();
          return {
            inom: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
            text: (c.textContent || "").replace(/\s+/g, " ").trim(),
            ikryssad: document.querySelector('[data-filterblad] [data-kalenderrad="pappa"] [role="checkbox"]')?.getAttribute("aria-checked"),
          };
        });
        matt.push(`${namn} menyn: ${JSON.stringify(mm)}`);
        krav(mm.inom, `${namn}: menyn ligger utanför fönstret.`);
        krav(/Visa bara den här/.test(mm.text) && /Visas som/.test(mm.text) && /Händelser/.test(mm.text) && /Ram/.test(mm.text) && /Båda/.test(mm.text), `${namn}: menyn säger "${mm.text}".`);
        krav(mm.ikryssad === "false", `${namn}: ${telefon ? "långtrycket" : "⋮"} växlade raden (aria-checked ${mm.ikryssad}).`);
        await page.screenshot({ path: fil("meny") });
        console.log(fil("meny"));
        await page.keyboard.press("Escape");
        await page.waitForTimeout(200);
      }
      // Telefonen: efter att menyn stängts ska ⋮ inte ha dykt upp under fingret.
      if (telefon) {
        const syns = await page.evaluate(() => {
          const s = document.querySelector('[data-filterblad] [data-kalenderrad="pappa"] [data-kalenderrad-meny]')?.getBoundingClientRect();
          return !!s && s.width > 2;
        });
        krav(!syns, `${namn}: ⋮ syns på telefonen efter att menyn stängts.`);
      }
      await page.keyboard.press("Escape");
      await page.waitForTimeout(250);

      // Kalenderns väljare.
      await page.getByRole("button", { name: /^Kalendrar:/ }).click();
      await page.locator("[data-radix-popper-content-wrapper] [data-kalenderlista]").waitFor();
      await page.waitForTimeout(300);
      const k = await matListan(page);
      matt.push(`${namn} kalendern: ${JSON.stringify(k)}`);
      krav(!!k && k.rader.length === 6 && k.over <= 0 && k.rader.every((r) => r.h >= 44), `${namn}: kalenderns väljare ${JSON.stringify(k)}.`);
      await page.locator("[data-radix-popper-content-wrapper]").first().screenshot({ path: fil("kalender") });
      console.log(fil("kalender"));
      await context.close();
    }
  }

  // Skissen bredvid bladet på telefonen, mörkt och ljust.
  const ctx = await browser.newContext({ viewport: { width: 1700, height: 1800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const data = (/** @type {string} */ f) => `data:image/png;base64,${fs.readFileSync(f).toString("base64")}`;
  await p.setContent(`<!doctype html><html><body style="margin:0;background:#888;font-family:sans-serif"><div style="display:flex;gap:24px;padding:24px;align-items:flex-start">
    <figure style="margin:0"><figcaption style="color:#fff;padding-bottom:8px">Skissen (mörkt och ljust)</figcaption><img src="${data(skiss)}" style="width:820px"></figure>
    <figure style="margin:0"><figcaption style="color:#fff;padding-bottom:8px">0.325.0, 390 px mörkt</figcaption><img src="${data(path.join(ut, "blad-mork-390.png"))}" style="width:390px"></figure>
    <figure style="margin:0"><figcaption style="color:#fff;padding-bottom:8px">0.325.0, 390 px ljust</figcaption><img src="${data(path.join(ut, "blad-ljus-390.png"))}" style="width:390px"></figure>
  </div></body></html>`);
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(ut, "montage-390.png"), fullPage: true });
  console.log(path.join(ut, "montage-390.png"));
  await browser.close();
} finally {
  stada();
}
for (const r of matt) console.log(`[mätt] ${r}`);
if (brott.length) {
  for (const b of brott) console.error(`kalendervalet: ${b}`);
  process.exitCode = 1;
} else console.log("kalendervalet: grönt.");
