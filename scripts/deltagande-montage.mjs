#!/usr/bin/env node
/**
 * Skärmbilder av "Vilka var med?" (0.285.0, cllp/lifehub.app#1067 skiva 1): händelsepanelen med knappen, dialogen och "Genomförd, ...", på 390 och
 * 1280 px, ljust och mörkt. Byggd mot dist (Playwright, aldrig jsdom). Ingen förebild i SessionStudio: bilden visar ytan för granskningen.
 *
 * Kör: npm run build && node scripts/deltagande-montage.mjs [utmapp]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ut = process.argv[2] ? path.resolve(process.argv[2]) : path.join(rot, "docs", "jamforelser", "deltagande-1067");
fs.mkdirSync(ut, { recursive: true });

const { sida, stada } = await byggYta({ rot, yta: path.join("scripts", "lib", "deltagande-yta.jsx"), namn: "deltagande" });
try {
  const { browser } = await startaWebblasare();
  for (const bredd of [390, 1280]) {
    for (const tema of /** @type {const} */ (["light", "dark"])) {
      for (const lage of ["knapp", "dialog", "genomford"]) {
        const context = await browser.newContext({ viewport: { width: bredd, height: bredd < 768 ? 844 : 800 }, deviceScaleFactor: 2, colorScheme: tema });
        const page = await context.newPage();
        // Läget skrivs in i sidan före ytans skript: `setContent` är ingen navigering, så ett init-skript hade inte körts.
        await page.setContent(sida.replace('<div id="root">', `<script>window.__deltagandeLage = "${lage === "genomford" ? "genomford" : "knapp"}";</script><div id="root">`), { waitUntil: "load" });
        await page.locator("[data-ops-deltagande]").waitFor();
        if (lage === "dialog") {
          await page.getByRole("button", { name: "Vilka var med?" }).click();
          await page.getByRole("dialog").waitFor();
          await page.locator("[data-deltagande-rad='uid-eva']").click();
        } else {
          await page.locator("[data-ops-deltagande]").scrollIntoViewIfNeeded();
        }
        await page.mouse.move(0, 0);
        await page.waitForTimeout(300);
        const fil = path.join(ut, `deltagande-${lage}-${tema === "light" ? "ljus" : "mork"}-${bredd}.png`);
        await page.screenshot({ path: fil });
        console.log(fil);
        await context.close();
      }
    }
  }
  await browser.close();
} finally {
  stada();
}
