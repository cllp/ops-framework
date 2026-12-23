/**
 * Agentens märke på riktigt i Chromium (cllp/lifehub.app#1633): samma yttermått som människans avatar, antennen oklippt, tryckytorna i väljaren
 * och att de 24 ikonerna ligger i en egen bit.
 *
 * ⛔ JSDOM HAR INGEN LAYOUT. Antennen sticker ut ovanför märket, och en förälder med `overflow: hidden` klipper den utan att något prov ser det.
 *
 * Kör: npm run build && npm run check:agentmarke [-- --bilder=<mapp>]
 * Rött bevis: `node scripts/check-agentmarke.mjs --bevisa` klipper varje märkes förälder och kräver att mätningen blir röd.
 */
/* global document, window, getComputedStyle */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bilder = process.argv.find((x) => x.startsWith("--bilder="))?.slice(9);
const bevisa = process.argv.includes("--bevisa");
if (bilder) fs.mkdirSync(bilder, { recursive: true });

/** @type {string[]} */
const fel = [];
const krav = (/** @type {boolean} */ v, /** @type {string} */ t) => {
  if (!v) fel.push(t);
};

// Den lata biten: katalogen med de 24 ikonerna får inte hamna i ingångens bit, inte heller genom en statisk import någonstans på vägen.
const delning = await build({
  entryPoints: [path.join(rot, "dist", "index.js")],
  bundle: true,
  splitting: true,
  format: "esm",
  write: false,
  outdir: path.join(rot, ".ops-delning"),
  metafile: true,
  packages: "external",
  loader: { ".css": "empty" },
  logLevel: "error",
});
const bitar = Object.values(delning.metafile.outputs);
const harKatalogen = (/** @type {typeof bitar[number]} */ b) => Object.keys(b.inputs).some((f) => f.endsWith("components/agentikonkatalog.js"));
const ingang = bitar.filter((b) => b.entryPoint?.endsWith("dist/index.js"));
krav(ingang.length === 1 && bitar.some(harKatalogen), "bitarna: hittade inte ingången eller katalogen, mätningen har inget underlag");
// En bit ingången importerar statiskt räknas som ingångens.
const statiska = new Set();
const folj = (/** @type {typeof bitar[number]} */ b) => {
  for (const i of b.imports) {
    const nasta = delning.metafile.outputs[i.path];
    if (i.kind === "import-statement" && nasta && !statiska.has(nasta)) {
      statiska.add(nasta);
      folj(nasta);
    }
  }
};
ingang.forEach((b) => (statiska.add(b), folj(b)));
krav(![...statiska].some(harKatalogen), "bitarna: de 24 ikonerna laddas tillsammans med ingången");

const yta = await byggYta({ rot, yta: "scripts/lib/agentmarke-yta.jsx", namn: "agentmarke" });
const { browser } = await startaWebblasare();

const mat = () => {
  const marken = [...document.querySelectorAll("[data-agentmarke]")].filter((el) => el.getClientRects().length > 0);
  const klippta = [];
  for (const m of marken) {
    const a = m.querySelector("[data-agentantenn]");
    if (!a) {
      klippta.push(`${m.getAttribute("aria-label")}: ingen antenn`);
      continue;
    }
    // Antennens ritade delar, inte svg-rutan: kulan och spröten går utanför den.
    const delar = [...a.children].map((c) => c.getBoundingClientRect());
    const r = { left: Math.min(...delar.map((d) => d.left)), right: Math.max(...delar.map((d) => d.right)), top: Math.min(...delar.map((d) => d.top)), bottom: Math.max(...delar.map((d) => d.bottom)) };
    if (r.top >= m.getBoundingClientRect().top) klippta.push(`${m.getAttribute("aria-label")}: antennen sticker inte upp ovanför märket`);
    for (let f = m.parentElement; f && f !== document.documentElement; f = f.parentElement) {
      const s = getComputedStyle(f);
      const x = s.overflowX !== "visible";
      const y = s.overflowY !== "visible";
      if (!x && !y && s.clipPath === "none") continue;
      const fr = f.getBoundingClientRect();
      // En rullande yta klipper bara det som ligger utanför rutan där den står nu.
      if ((x && (r.left < fr.left - 0.5 || r.right > fr.right + 0.5)) || (y && (r.top < fr.top - 0.5 || r.bottom > fr.bottom + 0.5))) {
        klippta.push(`${m.getAttribute("aria-label")}: klippt av <${f.tagName.toLowerCase()} class="${f.getAttribute("class")}">`);
        break;
      }
    }
  }
  return {
    antal: marken.length,
    klippta,
    matt: marken.map((m) => ({ namn: m.getAttribute("aria-label"), b: m.getBoundingClientRect().width, h: m.getBoundingClientRect().height })),
    sidled: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
};

try {
  for (const tema of /** @type {const} */ (["dark", "light"])) {
    for (const bredd of [390, 1280]) {
      const telefon = bredd < 768;
      const ctx = await browser.newContext({ viewport: { width: bredd, height: 844 }, colorScheme: tema, hasTouch: telefon, isMobile: telefon });
      for (const vad of /** @type {const} */ (["lista", "chatt", "valj", "rutnat"])) {
        const namn = `${vad} ${bredd} ${tema}`;
        const p = await ctx.newPage();
        p.setDefaultTimeout(8000);
        try {
          await p.setContent(yta.sida.replace('<div id="root">', `<script>window.__yta="${vad}"</script><div id="root">`), { waitUntil: "load" });
          await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
          if (vad === "chatt") await p.getByText("Klart, tre kvitton saknas.").filter({ visible: true }).first().waitFor();
          await p.locator("[data-agentmarke]").first().waitFor();
          await p.waitForFunction(() => Boolean(document.querySelector("[data-agent-ikon]:not([data-agent-ikon='bot'])")));
          if (bevisa) await p.evaluate(() => document.querySelectorAll("[data-agentmarke]").forEach((m) => { /** @type {HTMLElement} */ (m.parentElement).style.overflow = "hidden"; }));
          const m = await p.evaluate(mat);
          krav(m.antal >= (vad === "valj" ? 1 : 2), `${namn}: bara ${m.antal} märken`);
          krav(m.klippta.length === 0, `${namn}: ${m.klippta.join("; ")}`);
          krav(m.sidled <= 0, `${namn}: sidan rullar ${m.sidled} px i sidled`);
          if (vad === "lista") {
            const rader = await p.evaluate(() =>
              [...document.querySelectorAll("[data-medlemsrad-form]")].map((rad) => {
                const el = /** @type {Element} */ (rad.firstElementChild?.firstElementChild);
                const r = el.getBoundingClientRect();
                return { agent: el.hasAttribute("data-agentmarke"), b: r.width, h: r.height, v: r.left };
              }),
            );
            const person = rader.find((x) => !x.agent);
            const agenter = rader.filter((x) => x.agent);
            krav(Boolean(person) && agenter.length === 4 && agenter.every((a) => a.b === person?.b && a.h === person?.h && a.v === person?.v), `${namn}: märket har inte människans yttermått och plats (${JSON.stringify(rader)})`);
            console.log(`${namn}: människa ${person?.b} x ${person?.h}, agent ${agenter[0]?.b} x ${agenter[0]?.h} px`);
          }
          if (vad === "valj") {
            const ytor = await p.evaluate(() => [...document.querySelectorAll("[data-agentutseende] input")].map((i) => { const r = /** @type {Element} */ (i.parentElement).getBoundingClientRect(); return { b: r.width, h: r.height }; }));
            krav(ytor.length === 32, `${namn}: ${ytor.length} val, väntat 32`);
            const minst = ytor.reduce((a, y) => ({ b: Math.min(a.b, y.b), h: Math.min(a.h, y.h) }), { b: Infinity, h: Infinity });
            krav(minst.b >= 44 && minst.h >= 44, `${namn}: minsta tryckytan är ${minst.b} x ${minst.h} px`);
            // Ett tryck på ikonen och på färgen når förhandsvisningen.
            await p.locator('[data-agentikonval="cat"]').click();
            await p.locator('[data-agentfargval="rosa"]').click();
            const visad = await p.locator("[data-agentutseende-visning] [data-agentmarke]").evaluate((e) => `${e.getAttribute("data-agent-ikon")} ${e.getAttribute("data-agent-farg")}`);
            krav(visad === "cat rosa", `${namn}: förhandsvisningen visar ${visad}`);
            console.log(`${namn}: minsta tryckytan ${minst.b.toFixed(1)} x ${minst.h.toFixed(1)} px`);
          }
          console.log(`${namn}: ${m.antal} märken, mått ${[...new Set(m.matt.map((x) => x.b))].join("/")} px`);
          if (bilder) await p.screenshot({ path: path.join(bilder, `${vad}-${bredd}-${tema}.png`), fullPage: vad !== "chatt" });
        } catch (e) {
          krav(false, `${namn}: mätningen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]})`);
        }
        await p.close();
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  yta.stada();
}
if (bevisa) {
  const rott = fel.some((f) => f.includes("klippt av"));
  console.log(rott ? "✓ check-agentmarke --bevisa: en klippande förälder gör mätningen röd" : "✗ check-agentmarke --bevisa: mätningen var grön fast antennen klipptes");
  process.exitCode = rott ? 0 : 1;
} else if (fel.length) {
  console.error(fel.map((f) => `✗ ${f}`).join("\n"));
  process.exitCode = 1;
} else console.log("✓ check-agentmarke: mått, antenn, tryckytor och den lata biten stämmer");
