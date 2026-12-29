#!/usr/bin/env node
/**
 * Mätning och bilder: listradens plats till höger, `varde` och `hoger` (cllp/lifehub.app#1840), vid 320 och 390 px, i mörkt och ljust, på svenska och engelska.
 *
 * jsdom lägger ingen CSS, så det här är det enda som kan svara på om ett belopp får plats bredvid ett långt namn. Krav på varje rad:
 *   1. Värdet syns helt, på en rad, inom skärmen. Det är namnet som kortas.
 *   2. Namnet har kvar minst 48 px (fyra bokstäver och ellipsen) i det trängsta fallet: 320 px, "SEK 12,400", ⋮ och pil. Mätt 51 px där.
 *   3. Värdet, knappen och pilen ligger inte på varandra och inte på namnet, och pilen ligger sist.
 *   4. Pilen, ⋮ och den lilla knappen är minst 44 px höga i sin tryckyta, och ett tryck på dem når dem.
 *   5. Raden är inte högre än samma rad utan plats till höger, och sidan rullar inte i sidled.
 * `--bevisa` tar bort skyddet (värdet får krympa) och kräver att mätningen då blir röd.
 *
 * Kör:  npm run build && npm run check:listrad-hoger (med `--bilder` skrivs `docs/bilder/listradens-hoger-1840/`)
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
const ut = path.join(rot, "docs", "bilder", "listradens-hoger-1840");
if (!fs.existsSync(dist)) {
  console.error("listrad-hoger-matt: dist/index.js saknas. Kör npm run build först.");
  process.exit(1);
}

const arbetsmapp = fs.mkdtempSync(path.join(rot, "node_modules", ".ops-listrad-hoger-"));
const entry = fs.readFileSync(path.join(rot, "scripts", "lib", "listrad-hoger-yta.jsx"), "utf8").replace("OPS_DIST", dist.replace(/\\/g, "/"));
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
  `<!doctype html><html lang="${lage.sprak}" data-theme="${lage.tema}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body class="bg-canvas text-ink font-sans"><div id="root"></div><script>window.__lage=${JSON.stringify(lage)};</script><script>${js.outputFiles[0].text.replace(/<\/script>/g, "<\\/script>")}</script></body></html>`;

const { browser, varifran } = await startaWebblasare();
console.log(`webbläsare: ${varifran}`);

const bilder = process.argv.includes("--bilder");
const bevisa = process.argv.includes("--bevisa");

/** Mäter raderna på sidan och svarar med det som bröt mot kraven. */
const mat = () => {
  /** @type {string[]} */
  const brott = [];
  const bredd = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > bredd) brott.push("sidan rullar i sidled");
  const mattet = (/** @type {Element} */ e) => e.getBoundingClientRect();
  const sasom = mattet(/** @type {Element} */ (document.querySelector('[data-prov="utan"]'))).height;
  for (const rad of document.querySelectorAll("[data-prov]")) {
    const id = rad.getAttribute("data-prov");
    const titel = rad.querySelector("[data-titel]");
    const varde = rad.querySelector("[data-listrad-varde]");
    const hoger = rad.querySelector("[data-listrad-hoger] button");
    const pil = rad.querySelector("[data-listrad-pil]");
    if (!titel) {
      brott.push(`${id}: ingen titel`);
      continue;
    }
    const t = mattet(titel);
    // Bredden namnet har att visas på, om det kortas. Det är inte alltid `[data-titel]` självt som kortar.
    const kortas = [titel, ...titel.querySelectorAll("*"), titel.parentElement].some((e) => e && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "visible");
    if (kortas && t.width < 48) brott.push(`${id}: namnet har bara ${Math.round(t.width)} px`);
    let kant = t.right;
    for (const [namn, del] of /** @type {[string, Element | null][]} */ ([["värdet", varde], ["knappen", hoger], ["pilen", pil]])) {
      if (!del) continue;
      const r = mattet(del);
      if (r.left < kant - 0.5) brott.push(`${id}: ${namn} ligger ${Math.round(kant - r.left)} px in på det som står före`);
      if (r.right > bredd + 0.5) brott.push(`${id}: ${namn} går utanför skärmen`);
      kant = r.right;
      if (namn === "värdet") {
        if (del.scrollWidth > del.clientWidth + 1 && getComputedStyle(del).display !== "inline") brott.push(`${id}: värdet är kapat`);
        const text = document.createRange();
        text.selectNodeContents(del);
        const synlig = text.getBoundingClientRect();
        if (synlig.right > r.right + 1 || synlig.left < r.left - 1) brott.push(`${id}: värdet är kapat`);
        if (text.getClientRects().length > 1) brott.push(`${id}: värdet bryts`);
        continue;
      }
      if (r.height < 44 && namn === "pilen") brott.push(`${id}: ${namn} är ${r.height} px hög`);
      del.scrollIntoView({ block: "center" });
      const n = mattet(del);
      for (const dy of [-21, 0, 21]) {
        const traff = document.elementFromPoint(n.left + n.width / 2, n.top + n.height / 2 + dy);
        if (!traff || !del.contains(traff)) brott.push(`${id}: ett tryck på ${namn} (${dy} px från mitten) når ${traff?.outerHTML.slice(0, 80) ?? "inget"}`);
      }
    }
    if (id !== "kort" && mattet(rad).height > sasom + 0.5) brott.push(`${id}: raden är ${mattet(rad).height} px hög, utan plats till höger ${sasom}`);
  }
  window.scrollTo(0, 0);
  return brott;
};

if (bilder) fs.mkdirSync(ut, { recursive: true });
let brott = 0;
for (const bredd of [320, 390]) {
  for (const tema of ["dark", "light"]) {
    for (const sprak of ["sv", "en"]) {
      const context = await browser.newContext({ viewport: { width: bredd, height: 844 }, deviceScaleFactor: 2, colorScheme: tema, hasTouch: true, isMobile: true });
      const page = await context.newPage();
      /** @type {string[]} */
      const fel = [];
      page.on("pageerror", (e) => fel.push(e.message));
      await page.setContent(sida({ tema, sprak }), { waitUntil: "load" });
      await page.waitForSelector("[data-listrad]", { timeout: 8000 }).catch((e) => fel.push(e.message));
      if (bevisa) await page.addStyleTag({ content: "[data-listrad-varde]{width:20px;overflow:hidden}" });
      fel.push(...(await page.evaluate(mat)));

      // Knappen gör sin egen sak, med finger och tangentbord, och raden står kvar hopfälld. Värdet är raden: ett tryck där fäller ut den.
      const rad = page.locator('[data-prov="knapp-pil"]');
      const knapp = rad.locator("[data-listrad-hoger] button");
      await knapp.tap();
      if (!(await page.evaluate(() => Boolean(/** @type {any} */ (window).__knapp)))) fel.push("knapp-pil: trycket nådde inte knappen");
      await knapp.focus();
      await page.keyboard.press("Enter");
      if (await rad.evaluate((e) => e.hasAttribute("data-oppen"))) fel.push("knapp-pil: ett tryck på knappen fällde ut raden");
      await page.keyboard.press("Tab");
      if (!(await rad.locator("[data-listrad-pil]").evaluate((e) => e === document.activeElement))) fel.push("knapp-pil: Tab går inte från knappen till pilen");
      const med = page.locator('[data-prov="varde-pil"]');
      await med.locator("[data-listrad-varde]").tap({ force: true });
      if (!(await med.evaluate((e) => e.hasAttribute("data-oppen")))) fel.push("varde-pil: ett tryck på värdet fällde inte ut raden");

      if (!bevisa) for (const f of fel) console.error(`listrad-hoger-matt: ${bredd} ${tema} ${sprak}: ${f}`);
      brott += fel.length;
      if (bilder && (sprak === "sv" || tema === "dark")) {
        await page.evaluate(() => /** @type {HTMLElement | null} */ (document.activeElement)?.blur());
        await page.waitForTimeout(300);
        const fil = path.join(ut, `${sprak === "en" ? "engelska-" : ""}${tema === "dark" ? "mork" : "ljus"}-${bredd}.png`);
        await page.screenshot({ path: fil, fullPage: true });
        console.log(fil);
      }
      await context.close();
    }
  }
}
await browser.close();
fs.rmSync(arbetsmapp, { recursive: true, force: true });
if (bevisa) {
  console.log(brott ? `listrad-hoger-matt: utan skyddet ${brott} fel, som det ska.` : "listrad-hoger-matt: ⛔ mätningen såg inte att skyddet var borta.");
  process.exitCode = brott ? 0 : 1;
} else {
  console.log(brott ? `listrad-hoger-matt: ${brott} fel.` : "listrad-hoger-matt: inga fel vid 320 och 390 px, mörkt och ljust, svenska och engelska.");
  process.exitCode = brott ? 1 : 0;
}
