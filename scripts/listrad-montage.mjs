#!/usr/bin/env node
/**
 * Montage: listraden och detaljpanelen (0.327.0, cllp/lifehub.app#1346), för PR-texten (arbetsreglernas regel 12).
 *
 * Idag (`OpsEventList rader tidsrubriker`), en inkorg byggd av `OpsListrad` och detaljpanelen för en faktumrad, vid 390 och 1280 px, i mörkt och ljust.
 * Raderna och panelen är skissens (skiss-lista/rita.py, skiss-detalj/rita.py). Bilderna skrivs till `docs/bilder/0.327.0-listrad/`.
 *
 * Kör:  npm run build && node scripts/listrad-montage.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { startaWebblasare } from "./lib/matVyport.mjs";
import { distUtanKommentarer } from "./lib/dist-text.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(rot, "dist", "index.js");
const tokensFil = path.join(rot, "tokens", "tokens.css");
const ut = path.join(rot, "docs", "bilder", "0.327.0-listrad");
fs.mkdirSync(ut, { recursive: true });
if (!fs.existsSync(dist)) {
  console.error("listrad-montage: dist/index.js saknas. Kör npm run build först.");
  process.exit(1);
}

const arbetsmapp = fs.mkdtempSync(path.join(rot, "node_modules", ".ops-listrad-"));
const entry = fs.readFileSync(path.join(rot, "scripts", "lib", "listrad-yta.jsx"), "utf8").replace("OPS_DIST", dist.replace(/\\/g, "/"));
const entryFil = path.join(arbetsmapp, "entry.jsx");
fs.writeFileSync(entryFil, entry);
const js = await build({ entryPoints: [entryFil], bundle: true, loader: { ".css": "empty" }, write: false, format: "iife", jsx: "automatic", platform: "browser", target: ["es2022"], define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
const distSkannad = path.join(arbetsmapp, "dist-skannad.js");
fs.writeFileSync(distSkannad, distUtanKommentarer(dist));
const cssRatt = (
  await postcss([tailwind()]).process(
    `@import "tailwindcss" source(none);\n@import "${tokensFil.replace(/\\/g, "/")}";\n@source "${distSkannad.replace(/\\/g, "/")}";\n@source "${entryFil.replace(/\\/g, "/")}";\n`,
    { from: path.join(arbetsmapp, "app.css") },
  )
).css;
const fontData = fs.readFileSync(path.join(rot, "fonts", "glacial-indifference", "glacial-indifference-400.woff2")).toString("base64");
const css = cssRatt.replace(/url\(["']?[^)"']*glacial-indifference-400\.woff2["']?\)/g, `url(data:font/woff2;base64,${fontData})`);
const sida = (lage) =>
  `<!doctype html><html lang="sv" data-theme="${lage.tema}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body class="bg-canvas text-ink font-sans"><div id="root"></div><script>window.__listrad=${JSON.stringify(lage.yta)};</script><script>${js.outputFiles[0].text.replace(/<\/script>/g, "<\\/script>")}</script></body></html>`;

const { browser, varifran } = await startaWebblasare();
console.log(`webbläsare: ${varifran}`);

/** Varje bild: namn, vilken yta, vad som görs efter att den ritats. */
const BILDER = [
  ["idag", "idag", async (/** @type {any} */ page) => {
    await page.getByRole("button", { name: "Visa detaljer för Godkänn och skicka faktura 1001 till Provkunden" }).click();
  }],
  ["inkorg", "inkorg", async () => {}],
  ["detalj", "idag", async (/** @type {any} */ page) => {
    await page.getByRole("button", { name: "Gruppförsäkring (AB) förfaller", exact: true }).click();
    await page.locator("[data-handelsepanel]").waitFor();
  }],
];

let brott = 0;
for (const [namn, yta, efterAtt] of BILDER) {
  for (const tema of ["dark", "light"]) {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme: tema });
      const page = await context.newPage();
      /** @type {string[]} */
      const fel = [];
      page.on("pageerror", (e) => fel.push(e.message));
      await page.setContent(sida({ yta, tema }), { waitUntil: "load" });
      await page.waitForSelector("[data-listrad]", { timeout: 8000 }).catch((e) => {
        throw new Error(`${namn}: ytan ritades inte. ${fel.join("\n") || e.message}`);
      });
      await efterAtt(page);
      await page.mouse.move(0, 0);
      await page.waitForTimeout(400);
      if (fel.length) {
        brott += 1;
        console.error(`listrad-montage: ${namn} ${tema} ${viewport.width}: ${fel.join("\n")}`);
      }
      const sidled = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      if (sidled) {
        brott += 1;
        console.error(`listrad-montage: ${namn} ${tema} ${viewport.width}: sidan rullar i sidled.`);
      }
      const fil = path.join(ut, `${namn}-${tema === "dark" ? "mork" : "ljus"}-${viewport.width}.png`);
      await page.screenshot({ path: fil, fullPage: namn !== "detalj" });
      console.log(fil);
      await context.close();
    }
  }
}
await browser.close();
fs.rmSync(arbetsmapp, { recursive: true, force: true });
if (brott) process.exitCode = 1;
