/**
 * Processen på riktigt i Chromium (cllp/lifehub.app#1630): lodrätt på telefon, vågrätt på dator, och dragningen med finger och mus.
 *
 * ⛔ JSDOM HAR INGEN LAYOUT. Där går det att se att klasserna står, inte att stegen ligger i en rad, att linjen når nästa steg eller att fingret
 * flyttar steget i stället för att rulla sidan. Det mäts här.
 *
 * Kör: npm run build && npm run check:process [-- --bilder=<mapp>]
 * Rött bevis: `node scripts/check-process.mjs --bevisa` stänger av komponentens egen bredd och kräver att mätningen blir röd.
 */
/* global document, window */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bilder = process.argv.find((x) => x.startsWith("--bilder="))?.slice(9);
const bevisa = process.argv.includes("--bevisa");
if (bilder) fs.mkdirSync(bilder, { recursive: true });

const yta = await byggYta({ rot, yta: "scripts/lib/process-yta.jsx", namn: "process" });
const { browser } = await startaWebblasare();
/** @type {string[]} */
const fel = [];
const krav = (/** @type {boolean} */ v, /** @type {string} */ t) => {
  if (!v) fel.push(t);
};
const mat = () => {
  const ruta = (/** @type {Element | null | undefined} */ el) => {
    const r = el?.getBoundingClientRect();
    return r ? { v: Math.round(r.left), t: Math.round(r.top), h: Math.round(r.right), b: Math.round(r.bottom) } : null;
  };
  return {
    steg: [...document.querySelectorAll("[data-process-steg]")].map((el) => ({
      id: el.getAttribute("data-process-steg"),
      marke: ruta(el.querySelector("[data-process-marke]")),
      linje: ruta(el.querySelector("[data-process-linje]")),
    })),
    sidled: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
};
const ordning = () => [...document.querySelectorAll("[data-process-steg]")].map((el) => el.getAttribute("data-process-steg")).join(" ");

try {
  for (const tema of /** @type {const} */ (["dark", "light"])) {
    for (const bredd of [390, 430, 1280]) {
      const telefon = bredd < 768;
      const ctx = await browser.newContext({ viewport: { width: bredd, height: 844 }, colorScheme: tema, hasTouch: telefon, isMobile: telefon });
      const p = await ctx.newPage();
      p.setDefaultTimeout(8000);
      const oppna = async (/** @type {boolean | "utan"} */ andra) => {
        await p.goto("about:blank");
        await p.evaluate((a) => { /** @type {any} */ (window).__andra = a; }, andra);
        await p.setContent(yta.sida.replace('<div id="root">', `<script>window.__andra=${JSON.stringify(andra)}</script><div id="root">`), { waitUntil: "load" });
        await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
        if (bevisa) await p.addStyleTag({ content: ".\\@container{container-type:normal!important}" });
        await p.locator("[data-ops-process]").waitFor();
      };
      const namn = `${bredd} ${tema}`;
      try {
        await oppna(false);
        const m = await p.evaluate(mat);
        const marken = m.steg.map((s) => /** @type {any} */ (s.marke));
        const lodratt = marken.every((r, i) => i === 0 || (r.v === marken[0].v && r.t > marken[i - 1].b));
        const vagratt = marken.every((r, i) => i === 0 || (r.t === marken[0].t && r.v > marken[i - 1].h));
        krav(telefon ? lodratt : vagratt, `${namn}: stegen ligger inte ${telefon ? "lodrätt" : "vågrätt"} (${JSON.stringify(marken)})`);
        m.steg.forEach((s, i) => {
          const nasta = marken[i + 1];
          if (!nasta) return krav(s.linje === null, `${namn}: en linje efter det sista steget`);
          const l = /** @type {any} */ (s.linje);
          const nar = l && (telefon ? l.h - l.v === 2 && Math.abs(l.b - nasta.t) <= 1 : l.b - l.t === 2 && Math.abs(l.h - nasta.v) <= 1);
          return krav(Boolean(nar), `${namn}: linjen efter ${s.id} når inte nästa steg (${JSON.stringify(l)} mot ${JSON.stringify(nasta)})`);
        });
        krav(m.sidled <= 0, `${namn}: sidan rullar ${m.sidled} px i sidled`);
        // Trycket träffar steget också på bilden och texten, och det som står under steget har sitt eget.
        const text = /** @type {any} */ (await p.locator('[data-process-steg="oklart"] [data-process-text]').boundingBox());
        await p.mouse.click(text.x + 8, text.y + 8);
        krav((await p.locator("#oppnat").textContent()) === "oklart", `${namn}: ett tryck på stegets text öppnade inte steget`);
        krav(await p.evaluate(() => {
          const r = /** @type {Element} */ (document.querySelector("#eget")).getBoundingClientRect();
          return document.elementFromPoint(r.left + 4, r.top + 4)?.id === "eget";
        }), `${namn}: stegets knapp täcker innehållet under det`);
        if (bilder) await p.screenshot({ path: path.join(bilder, `visa-${bredd}-${tema}.png`) });

        // cllp/lifehub.app#1856: utan plus mellan stegen når linjen fortfarande nästa steg, och bara den sista knappen lägger till.
        await oppna("utan");
        const u = (await p.evaluate(mat)).steg;
        krav((await p.locator("[data-process-lagg-till]").count()) === 1, `${namn}: utanMellanplus lämnar ett plus mellan stegen`);
        u.slice(0, -1).forEach((s, i) => {
          const [l, r, nasta] = /** @type {any[]} */ ([s.linje, s.marke, u[i + 1].marke]);
          krav(l.b - l.t >= 20 && l.t - r.b <= 1 && nasta.t - l.b <= 9, `${namn}: utan plus syns inte linjen efter ${s.id} (${JSON.stringify([r, l, nasta])})`);
        });
        if (bilder) await p.screenshot({ path: path.join(bilder, `utan-plus-${bredd}-${tema}.png`) });

        await oppna(true);
        const a = (await p.evaluate(mat)).steg.map((s) => /** @type {any} */ (s.marke));
        krav(a.every((r, i) => i === 0 || (r.v === a[0].v && r.t > a[i - 1].b)), `${namn}: ändra-läget ligger inte lodrätt`);
        const grepp = /** @type {any} */ (await p.locator('[data-process-grepp="kvitton"]').boundingBox());
        const mal = /** @type {any} */ (await p.locator('[data-drag-kort="oklart"]').boundingBox());
        krav(grepp.width >= 44 && grepp.height >= 44, `${namn}: greppet är ${grepp.width} x ${grepp.height} px`);
        const [x, y, y2] = [grepp.x + grepp.width / 2, grepp.y + grepp.height / 2, mal.y + mal.height - 4];
        const bild = async () => { if (bilder) await p.screenshot({ path: path.join(bilder, `drar-${bredd}-${tema}.png`) }); };
        if (telefon) {
          const cdp = await ctx.newCDPSession(p);
          const peka = (/** @type {"touchStart" | "touchMove" | "touchEnd"} */ type, /** @type {number} */ py) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: py }] });
          await peka("touchStart", y);
          for (let i = 1; i <= 6; i += 1) await peka("touchMove", y + ((y2 - y) * i) / 6);
          await p.locator("[data-process-mal]").waitFor();
          await bild();
          await peka("touchEnd", y2);
        } else {
          await p.mouse.move(x, y);
          await p.mouse.down();
          await p.mouse.move(x, y2, { steps: 6 });
          await p.locator("[data-process-mal]").waitFor();
          await bild();
          await p.mouse.up();
        }
        await p.waitForTimeout(50);
        krav((await p.evaluate(ordning)) === "bokforing oklart kvitton avstamning godkann", `${namn}: dragningen gav ${await p.evaluate(ordning)}`);
        krav((await p.evaluate(() => window.scrollY)) === 0, `${namn}: sidan rullade under dragningen`);
        if (bilder) await p.screenshot({ path: path.join(bilder, `andra-${bredd}-${tema}.png`) });
        console.log(`${namn}: ${telefon ? "lodrätt" : "vågrätt"}, dragningen flyttade steget`);
      } catch (e) {
        krav(false, `${namn}: mätningen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]})`);
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  yta.stada();
}
if (bevisa) {
  const rott = fel.some((f) => f.includes("vågrätt"));
  console.log(rott ? "✓ check-process --bevisa: utan komponentens egen bredd blir mätningen röd" : "✗ check-process --bevisa: mätningen var grön fast bredden var avstängd");
  process.exitCode = rott ? 0 : 1;
} else if (fel.length) {
  console.error(fel.map((f) => `✗ ${f}`).join("\n"));
  process.exitCode = 1;
} else console.log("✓ check-process: båda bredderna och dragningen stämmer");
