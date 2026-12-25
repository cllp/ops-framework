#!/usr/bin/env node
/**
 * Jämförelsebilder av ett tryck på en dag i årsvyn (cllp/lifehub.app#1502), 390 och 1280 px, ljust och mörkt, mot en byggd dist.
 *
 * Kör: npm run build && node scripts/arsdag-montage.mjs --ut docs/jamforelser/1502/efter
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { startaWebblasare } from "./lib/matVyport.mjs";
import { byggYta } from "./lib/byggYta.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const i = process.argv.indexOf("--ut");
const ut = path.resolve(i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : path.join(rot, "docs", "jamforelser", "1502", "efter"));
fs.mkdirSync(ut, { recursive: true });

const { sida, stada } = await byggYta({ rot, yta: "scripts/lib/arsdag-yta.jsx", namn: "arsdag-montage" });
const { browser, varifran } = await startaWebblasare();
console.log(`webbläsare: ${varifran}`);

/** @type {Array<[number, number, "light" | "dark"]>} */
const LAGEN = [
  [390, 844, "light"],
  [390, 844, "dark"],
  [1280, 900, "light"],
  [1280, 900, "dark"],
];
for (const [bredd, hojd, tema] of LAGEN) {
  const context = await browser.newContext({ viewport: { width: bredd, height: hojd }, deviceScaleFactor: 1, colorScheme: tema, hasTouch: bredd < 768 });
  try {
    const page = await context.newPage();
    const fel = [];
    page.on("pageerror", (e) => fel.push(String(e)));
    await page.setContent(sida);
    await page.click("[data-kalender-arsvy]");
    await page.waitForSelector('[data-arsvy-dag="2027-06-18"]');
    // Juni överst, så att den valda dagen syns ovanför arket på telefonen.
    await page.evaluate(() => document.querySelector('[data-arsvy-manad="2027-06"]')?.scrollIntoView({ block: "start" }));
    await page.screenshot({ path: path.join(ut, `aret-${bredd}-${tema}.png`) });
    await page.click('[data-arsvy-dag="2027-06-18"]');
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(ut, `tryck-${bredd}-${tema}.png`) });
    const matt = await page.evaluate(() => {
      const d = document.querySelector("[data-ops-modal]");
      if (!d) return null;
      const r = d.getBoundingClientRect();
      const x = r.left + r.width / 2;
      return { topp: r.top, botten: r.bottom, bredd: r.width, iYtan: Boolean(d.closest("[data-kalender-arsvy-yta]")), overst: d.contains(document.elementFromPoint(x, r.top + 40)), helskarm: Boolean(document.fullscreenElement), fokus: document.activeElement?.getAttribute("aria-label") };
    });
    console.log(bredd, tema, JSON.stringify(matt), fel.join("; "));
    if (matt) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      console.log("efter Escape:", JSON.stringify(await page.evaluate(() => ({ ruta: Boolean(document.querySelector("[data-ops-modal]")), aret: Boolean(document.querySelector("[data-ops-arsvy]")), fokus: document.activeElement?.getAttribute("data-arsvy-dag"), helskarm: Boolean(document.fullscreenElement) }))));
    }
  } finally {
    await context.close();
  }
}
await browser.close();
stada();
