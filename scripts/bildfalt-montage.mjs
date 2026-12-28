/**
 * Skärmbilder av bildfältet (cllp/lifehub.app#1840) mot en byggd dist: fältet tomt, ifyllt och med flera bilder, bladet, ett fel, ett tomt Bibliotek, en
 * uppladdning som pågår och gruppens bild. 390 och 1280, ljust och mörkt.
 *
 * Kör: npm run build && node scripts/bildfalt-montage.mjs <katalog>
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ut = path.resolve(process.argv[2] ?? path.join(rot, "docs", "bilder", "1840-bildfalt"));
fs.mkdirSync(ut, { recursive: true });
const PNG = { name: "ny.png", mimeType: "image/png", buffer: Buffer.from([137, 80, 78, 71]) };
const SVG = { name: "logga.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg/>") };

/** @type {Record<string, (page: import("playwright").Page) => Promise<unknown>>} */
const LAGEN = {
  falt: async () => {},
  blad: (page) => page.locator("[data-prov=en]").getByRole("button", { name: "Byt" }).click(),
  "blad-flera": (page) => page.locator("[data-prov=flera]").getByRole("button", { name: "Välj ur Biblioteket" }).click(),
  tomt: (page) => page.locator("[data-prov=tomt-bibliotek]").getByRole("button", { name: "Välj ur Biblioteket" }).click(),
  fel: (page) => page.locator("[data-prov=tom] input[type=file]").setInputFiles(SVG),
  laddar: (page) => page.locator("[data-prov=tom] input[type=file]").setInputFiles(PNG),
  grupp: (page) => page.locator("[data-gruppidentitet] > button").click(),
};

const { sida, stada } = await byggYta({ rot, yta: path.join("scripts", "lib", "bildfalt-yta.jsx"), namn: "bildfalt" });
const { browser } = await startaWebblasare();
try {
  for (const [tema, colorScheme] of /** @type {const} */ ([["ljus", "light"], ["mork", "dark"]])) {
    for (const [width, height] of [[390, 844], [1280, 900]]) {
      for (const [namn, steg] of Object.entries(LAGEN)) {
        const context = await browser.newContext({ viewport: { width, height }, colorScheme });
        const page = await context.newPage();
        page.on("pageerror", (e) => { throw e; });
        await page.setContent(namn === "grupp" ? sida.replace("<body", '<body data-scen="grupp"') : sida, { waitUntil: "load" });
        await steg(page);
        await page.waitForTimeout(500);
        // Tryckytan på telefon: varje knapp i fältet och i bladet är minst 44 px hög.
        if (width === 390) {
          const laga = await page.locator("[data-ops-bildfalt] button, [data-ops-modal] button").evaluateAll((el) => el.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent));
          if (laga.length) throw new Error(`${namn}: under 44 px: ${laga.join(", ")}`);
        }
        const fil = path.join(ut, `${namn}-${width}-${tema}.png`);
        await page.screenshot({ path: fil, fullPage: namn === "falt" });
        console.log(fil);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  stada();
}
