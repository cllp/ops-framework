/**
 * Före- och efterbilder av de sista avdelarna (cllp/lifehub.app#1312), 390 och 1280 px, ljust och mörkt. Ritar KÄLLAN (inte dist), så att
 * samma montage kan köras mot en kopia av main och mot arbetsträdet. Scenerna kommer ur `scripts/lib/skalyta-entry.jsx` (samma ytor som
 * `check:skalyta` mäter) och `scripts/lib/avdelare-yta.jsx` (delarna skalytan inte ritar).
 *
 * Kör: node scripts/avdelare-montage.mjs <mapp med main-kopian, innehåller src/ och tokens/>
 * Bilderna (före till vänster, efter till höger) och matt.json hamnar i docs/qa/avdelare-1312/resten. Montaget mäter också att ingen
 * tryckyta blivit lägre eller smalare än före.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const foreRot = path.resolve(process.argv[2] ?? "");
if (!process.argv[2] || !fs.existsSync(path.join(foreRot, "src", "index.js"))) throw new Error("Ange mappen med main-kopian (src/ och tokens/).");
const bara = process.argv[3] ? process.argv[3].split(",") : null;
const ut = path.join(rot, "docs", "qa", "avdelare-1312", "resten");
fs.mkdirSync(ut, { recursive: true });

const font = (p) => fs.readFileSync(path.join(rot, p)).toString("base64");
const jakarta = `@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;font-display:block;src:url(data:font/woff2;base64,${font("scripts/lib/typsnitt/plus-jakarta-sans/plus-jakarta-sans-latin-wght.woff2")}) format('woff2');}`;

/** Bygger en sida ur en yta mot en källa. */
async function byggSida(kalla, yta, ersatt) {
  const mapp = fs.mkdtempSync(path.join(rot, ".ops-avd-bygg-"));
  try {
    const entryFil = path.join(mapp, "entry.jsx");
    fs.writeFileSync(entryFil, fs.readFileSync(path.join(rot, "scripts", "lib", yta), "utf8").replaceAll(ersatt[0], ersatt[1](kalla)));
    const js = await build({ entryPoints: [entryFil], bundle: true, write: false, format: "iife", jsx: "automatic", platform: "browser", target: ["es2022"], define: { "process.env.NODE_ENV": '"production"' }, loader: { ".css": "empty" }, logLevel: "error", nodePaths: [path.join(rot, "node_modules")] });
    const css = (await postcss([tailwind()]).process(`@import "tailwindcss" source(none);\n@import "${path.join(kalla, "tokens", "tokens.css")}";\n@source "${path.join(kalla, "src")}";\n@source "${entryFil}";\n`, { from: path.join(mapp, "app.css") })).css;
    const medMarke = css.replace(/url\(["']?[^)"']*glacial-indifference-400\.woff2["']?\)/g, `url(data:font/woff2;base64,${font("fonts/glacial-indifference/glacial-indifference-400.woff2")})`);
    return { css: medMarke + "\n" + jakarta + "\n" + fs.readFileSync(path.join(rot, "node_modules/maplibre-gl/dist/maplibre-gl.css"), "utf8"), js: js.outputFiles[0].text.replace(/<\/script>/g, "<\\/script>") };
  } finally {
    fs.rmSync(mapp, { recursive: true, force: true });
  }
}

const byggen = {};
for (const [lage, kalla] of [["fore", foreRot], ["efter", rot]]) {
  byggen[lage] = {
    skal: await byggSida(kalla, "skalyta-entry.jsx", ["OPS_DIST", (k) => path.join(k, "src", "index.js")]),
    spel: await byggSida(kalla, "spelrad-yta.jsx", ["OPS_DIST", (k) => path.join(k, "src", "index.js")]),
    egen: await byggSida(kalla, "avdelare-yta.jsx", ["OPS_SRC", (k) => path.join(k, "src")]),
  };
}

const sidHtml = (b, scen, aktiv) =>
  `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${b.css}</style></head><body class="bg-canvas text-ink font-sans"><div id="root"></div><script>window.__skal=${JSON.stringify(scen)};window.__aktiv=${JSON.stringify(aktiv ?? null)};window.__manga=0;</script><script>window.__start=function(){${b.js}};Promise.all([document.fonts.load('400 16px "Plus Jakarta Sans"'),document.fonts.load('400 16px "Glacial Indifference"')]).then(function(){window.__start()},function(){window.__start()});</script></body></html>`;

const klicka = (sel) => async (page) => { await page.locator(sel).first().click(); };
const knapp = (namn) => async (page) => { await page.getByRole("button", { name: namn }).first().click(); };

/** [namn, källa, scen, aktiv, steg(page, mobil)] */
const SCENER = [
  ["listor", "egen", "listor", null, async (p) => { await p.getByRole("button", { name: /Lokal/ }).last().click(); }],
  ["filter", "egen", "filter", null, async (p) => { await p.getByRole("button", { name: /Filtrera/ }).click(); }],
  ["taggar", "egen", "taggar", null, klicka("[data-bibliotek-taggfilter]")],
  ["skapa-i", "egen", "skapai", null, null],
  ["panel", "egen", "panel", null, knapp("Öppna panelen")],
  ["publik", "egen", "publik", null, null],
  ["skelett", "egen", "skelett", null, null],
  ["vaxlare", "egen", "vaxlare", null, null],
  ["karta-info", "egen", "karta", null, null],
  ["chatt-grupp-fasta", "skal", "chattnatt", "grupp", async (p) => { await p.locator("[data-fasta-knapp]").click(); }],
  ["chatt-sok", "skal", "chattnatt", "grupp", async (p, mobil) => { await p.locator(mobil ? '[data-ops-detaljrad] [data-ops-detalj-atgard][aria-label="Sök i samtalet"]' : "[data-sok-samtal]").first().click(); }],
  ["chatt-agent", "skal", "chattnatt", "agent", null],
  ["chatt-trad", "skal", "meddelanden", null, async (p) => { await p.locator('[data-samtalsrad="grupp"]').click(); await p.locator('[data-tradmarke="finns"]').click(); }],
  ["spelrad", "spel", null, null, async (p) => { await p.getByRole("button", { name: "Spela Idé om bolaget" }).click(); await p.locator("[data-ops-spelrad]").waitFor(); }],
  ["chattinfo", "skal", "chattinfo", null, async (p, mobil) => { await p.locator(mobil ? '[data-ops-detalj-atgard][aria-label*="info" i], [aria-label*="hattinfo"]' : '[aria-label*="hattinfo"]').first().click(); }],
  ["gastlista", "skal", "gastgrupp-lista", null, klicka("button[aria-controls][aria-expanded=\"false\"]:not([aria-haspopup])")],
  ["gastsida", "skal", "gastgrupp-sida", null, null],
  ["html-versioner", "skal", "bibliotekhtmlversioner", null, async (p) => { await p.locator("[data-html-versioner] summary").click(); await p.locator("[data-html-versioner-lista]").scrollIntoViewIfNeeded(); }],
  ["html-vy", "skal", "bibliotekhtmlvy", null, null],
  ["kalender-filter", "skal", "kalender", null, async (p) => { await p.getByRole("button", { name: /^Typ och status/ }).first().click(); }],
  ["aktivitet", "skal", "aktivitet", null, knapp(/Hämtade transaktioner/)],
  ["kalendrar", "skal", "kalendrar", null, async (p) => { await p.getByRole("button", { name: /^(Redigera|Ny kalender|Ändra)/ }).first().click(); }],
];

const { browser, varifran } = await startaWebblasare();
console.log(`webbläsare: ${varifran}`);
const matt = [];
const fel = [];
const limmare = await browser.newPage();
try {
  for (const [namn, kalla, scen, aktiv, steg] of SCENER) {
    if (bara && !bara.includes(namn)) continue;
    for (const width of [390, 1280]) for (const tema of ["light", "dark"]) {
      const bild = {};
      const ytor = {};
      for (const lage of ["fore", "efter"]) {
        const context = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 1, colorScheme: tema, locale: "sv-SE" });
        const page = await context.newPage();
        page.setDefaultTimeout(6000);
        const sidfel = [];
        page.on("pageerror", (e) => sidfel.push(e.message));
        await page.clock.setFixedTime(new Date("2026-10-20T12:00:00+02:00"));
        await page.setContent(sidHtml(byggen[lage][kalla], scen, aktiv), { waitUntil: "load", timeout: 30000 });
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
        await page.waitForTimeout(700);
        try {
          if (steg) await steg(page, width < 768);
        } catch (e) {
          fel.push(`${namn} ${width} ${tema} ${lage}: steget gick inte: ${String(e.message).split("\n")[0]}`);
        }
        await page.mouse.move(0, 0);
        await page.waitForTimeout(700);
        ytor[lage] = await page.evaluate(() => [...document.querySelectorAll("button, a[href], input, [role=tab], summary")].map((e) => { const r = e.getBoundingClientRect(); return { n: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 40), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }).filter((r) => r.w > 1 && r.h > 1));
        bild[lage] = await page.screenshot();
        if (sidfel.length) fel.push(`${namn} ${width} ${tema} ${lage}: ${sidfel[0]}`);
        await context.close();
      }
      const krymp = [];
      if (ytor.fore.length !== ytor.efter.length) krymp.push(`antal ${ytor.fore.length} blev ${ytor.efter.length}`);
      else ytor.fore.forEach((f, i) => { const e = ytor.efter[i]; if (e.w < f.w - 0.5 || e.h < f.h - 0.5) krymp.push(`${f.n}: ${f.w}x${f.h} blev ${e.w}x${e.h}`); });
      matt.push({ namn, width, tema, tryckytor: ytor.efter.length, andrat: !bild.fore.equals(bild.efter), krympta: krymp });
      const img = (b, t) => `<figure style="margin:0"><figcaption style="font:600 14px sans-serif;padding:4px 0">${t}</figcaption><img style="display:block;outline:2px solid #e0218a" src="data:image/png;base64,${b.toString("base64")}"></figure>`;
      await limmare.setViewportSize({ width: width * 2 + 32, height: 876 });
      await limmare.setContent(`<body style="margin:0;padding:8px;background:#fff;display:flex;gap:16px">${img(bild.fore, "FÖRE")}${img(bild.efter, "EFTER")}</body>`, { waitUntil: "load" });
      await limmare.screenshot({ path: path.join(ut, `${namn}-${width}-${tema}.png`) });
      console.log(`${namn} ${width} ${tema}: ${ytor.efter.length} tryckytor, ${krymp.length} avvikelser`);
    }
  }
} finally {
  await browser.close();
}
const mattfil = path.join(ut, "matt.json");
// En körning med bara några scener byter bara ut de scenernas rader.
const tidigare = bara && fs.existsSync(mattfil) ? JSON.parse(fs.readFileSync(mattfil, "utf8")) : { matt: [], fel: [] };
fs.writeFileSync(mattfil, JSON.stringify({ matt: [...tidigare.matt.filter((m) => !bara?.includes(m.namn)), ...matt], fel: [...tidigare.fel.filter((f) => !bara?.includes(f.split(" ")[0])), ...fel] }, null, 1));
console.log(fel.join("\n") || "inga fel");
for (const m of matt.filter((m) => m.krympta.length)) console.log(m.namn, m.width, m.tema, m.krympta.slice(0, 6));
