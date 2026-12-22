/** #1508: medlemsrader med samma linjering och meny, mätt mot byggt ramverk. */
/* global document */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = process.argv.find((x) => x.startsWith("--dist="))?.slice(7);
const yta = await byggYta({ rot, yta: "scripts/lib/gruppmedlemmar-yta.jsx", namn: "gruppmedlemmar", ...(dist ? { dist } : {}) });
const { browser } = await startaWebblasare();
const bilder = path.join(rot, "docs/jamforelser/1508", dist ? "fore" : "efter");
fs.mkdirSync(bilder, { recursive: true });
const fel = [];
try {
  for (const width of [390, 1280]) for (const colorScheme of ["dark", "light"]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    try {
      await page.setContent(yta.sida, { waitUntil: "load" });
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, colorScheme);
      await page.getByRole("heading", { name: "Medlemmar inklusive AI (5)" }).waitFor();
      const matt = await page.locator("[data-medlemsrad-form]").evaluateAll((rader) => rader.map((r) => ({ x: r.getBoundingClientRect().left, namn: r.querySelector(".text-etikett")?.getBoundingClientRect().left })));
      if (matt.length !== 5 || Math.max(...matt.map((x) => x.x)) - Math.min(...matt.map((x) => x.x)) > 1 || Math.max(...matt.map((x) => x.namn)) - Math.min(...matt.map((x) => x.namn)) > 1) throw new Error(`Raderna linjerar inte: ${JSON.stringify(matt)}`);
      if (await page.locator('[data-pill="ai"]').count() !== 3 || await page.locator('[data-pill="konto"]').count() !== 1) throw new Error("AI- eller kontomärken saknas");
      await page.getByRole("button", { name: "Åtgärder för Gruppens assistent" }).click();
      await page.getByRole("menuitem", { name: "Skriv till Gruppens assistent" }).click();
      await page.getByRole("status").filter({ hasText: "assistent" }).waitFor();
      await page.getByRole("button", { name: "Åtgärder för Egen agent" }).click();
      await page.getByRole("menuitem", { name: "Ta bort ur gruppen" }).click();
      await page.getByRole("status").filter({ hasText: "Borttagning vald" }).waitFor();
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) throw new Error("Sidan rullar i sidled");
      console.log(`GRÖNT ${width} ${colorScheme}: fem linjerade rader, korrekta märken och verkliga menyval`);
    } catch (e) { fel.push(`${width} ${colorScheme}: ${e.message}`); }
    finally { await page.screenshot({ path: path.join(bilder, `${width}-${colorScheme}.png`), fullPage: true }); await ctx.close(); }
  }
} finally { await browser.close(); yta.stada(); }
if (fel.length) { console.error(fel.join("\n")); process.exitCode = 1; }
