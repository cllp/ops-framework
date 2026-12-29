/**
 * Bilder av den enda kartan (cllp/lifehub.app#1842): Thailand med de tre statusarna, Gotland ur Kartor och en rutt som GeoJSON. 390 och 1280 px, ljust och mörkt, två
 * bildpunkter per pixel, med riktiga rutor från OpenFreeMap och Mapterhorn. Ritar KÄLLAN.
 *
 * Kör: node scripts/karta-montage.mjs [scen,scen] [utmapp]
 * Bilderna hamnar i docs/jamforelser/en-karta-1842.
 *
 * ⛔ DEN MÄTER OCKSÅ: ingen lapp ligger på en annan lapp, en nål, en knapp eller panelen, och krediten täcks aldrig. En bild som ser bra ut i en bredd säger inget om den andra.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kartasida } from "./lib/kartasida.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bara = process.argv[2] ? process.argv[2].split(",") : null;
const ut = path.resolve(process.argv[3] ?? path.join(rot, "docs", "jamforelser", "en-karta-1842"));
fs.mkdirSync(ut, { recursive: true });
const las = (/** @type {string} */ n) => JSON.parse(fs.readFileSync(path.join(rot, "scripts", "lib", "kartscener", `${n}.json`), "utf8"));
const [thailand, gotland, rutt] = ["thailand", "gotland", "rutt"].map(las);

const varden = [{ id: "roma", varde: "4,2 °C", rader: [{ namn: "Temperatur", text: "4,2 °C" }, { namn: "Luftfuktighet", text: "81 %" }], nar: "Mätt kl. 10.42" }, { id: "slite", varde: "3,8 °C", tyst: "2 tim", rader: [{ namn: "Temperatur", text: "3,8 °C" }], nar: "Mätt kl. 08.40" }];
const tryck = (/** @type {string} */ sel) => async (/** @type {any} */ p) => {
  await p.locator(sel).first().click();
  await p.waitForTimeout(1600);
};
const tidsraden = (/** @type {any} */ p) => p.waitForSelector("[data-karta-grader], [data-karta-vaderlage=utanfor]", { timeout: 25000 });
/** Slår på vädret och väntar på prognosen. @param {any} p */
const vader = async (p) => {
  await p.locator("[data-karta-vader-knapp]").click();
  await tidsraden(p);
};
/** Drar tiden till ett klockslag på platsen. @param {any} p @param {string} kl */
const klockan = async (p, kl) => {
  const nu = await p.locator("[data-karta-klocka]").innerText();
  const min = (/** @type {string} */ t) => { const [h, m] = t.slice(-5).split(":").map(Number); return h * 60 + m; };
  await p.locator("[data-karta-tid]").evaluate((/** @type {HTMLInputElement} */ el, /** @type {number} */ v) => {
    /** @type {any} */ (Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")).set.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, (min(kl) - min(nu) + 1440) % 1440);
  await p.waitForTimeout(3500);
};
/** [namn, scenen, steget] */
const SCENER = /** @type {[string, any, null | ((p: any, mobil: boolean) => Promise<void>)][]} */ ([
  ["thailand", { lage: "fyll", data: thailand, props: { fraga: true } }, null],
  ["gotland", { lage: "fyll", data: gotland, props: { varden, andra: true, fraga: true } }, null],
  ["rutt", { lage: "fyll", data: rutt }, null],
  ["paneler-dolda", { lage: "fyll", data: gotland }, async (p, mobil) => tryck(mobil ? "[data-karta-dolj-paneler]" : "[data-karta-info-dolj] button")(p)],
  ["listan", { lage: "fyll", data: thailand, props: { fraga: true } }, async (p, mobil) => { if (mobil) await tryck("[data-karta-info-handtag]")(p); }],
  ["filter-oppet", { lage: "fyll", data: thailand }, async (p, mobil) => { if (mobil) await tryck("[data-karta-info-handtag]")(p); await tryck('role=tab[name="Platser"]')(p); await tryck('[data-karta-brickor="status"] button:nth-child(2)')(p); }],
  ["kort", { lage: "fyll", data: gotland, props: { varden, andra: true } }, tryck('[data-karta-marke="roma"]')],
  ["ruta", { lage: "ruta", data: thailand }, null],
  ["helskarm", { lage: "ruta", data: gotland }, async (p) => { await tryck('[data-karta-helskarm-knapp="oppna"]')(p); await p.waitForTimeout(2500); }],
  // Vädret (steg 2). Klockan ställs på platsens tid, så att dag, kväll och natt blir samma bild vilken tid på dygnet montaget än körs.
  ["vader-dag", { lage: "fyll", data: gotland }, async (p) => { await vader(p); await klockan(p, "11:30"); }],
  ["vader-kvall", { lage: "fyll", data: gotland }, async (p) => { await vader(p); await klockan(p, "14:55"); }],
  ["vader-natt", { lage: "fyll", data: gotland }, async (p) => { await vader(p); await klockan(p, "23:00"); }],
  ["vind-nara", { lage: "fyll", data: { ...gotland, lager: { vind: true } } }, async (p) => { await tidsraden(p); await tryck('[data-karta-marke="roma"]')(p); await p.waitForTimeout(2500); }],
  ["vader-panelen-dold", { lage: "fyll", data: gotland }, async (p, mobil) => { await vader(p); await tryck(mobil ? "[data-karta-dolj-paneler]" : "[data-karta-info-dolj] button")(p); await p.waitForTimeout(2500); }],
  ["vader-utanfor", { lage: "fyll", data: thailand }, async (p) => { await tryck("[data-karta-vader-knapp]")(p); await tidsraden(p); await klockan(p, "19:30"); }],
  ["lager", { lage: "fyll", data: { ...gotland, lager: { vind: true, buss: true, reservat: true, farjor: true } } }, async (p) => { await tryck('[data-karta-panelknapp="lager"]')(p); await tidsraden(p); await tryck('[data-karta-lagergrupp="natur"] button')(p); }],
  ["landmarken", { lage: "fyll", data: { ...gotland, start: { center: [18.2965, 57.6385], zoom: 14.6 }, lager: { buss: true, sevardheter: true, apotek: true, skolor: true, bibliotek: true, badplatser: true } } }, null],
  // Planen, rundturen och 3D (steg 3).
  ["plan-rad", { lage: "fyll", data: thailand }, async (p, mobil) => { if (mobil) await tryck("[data-karta-info-handtag]")(p); await tryck('[data-karta-planrad="4"]')(p); }],
  ["rundtur", { lage: "fyll", data: gotland }, async (p, mobil) => { if (mobil) await tryck("[data-karta-info-handtag]")(p); await tryck("[data-karta-tur-starta] button")(p); await p.waitForTimeout(7000); await tryck('[data-karta-tur-knapp="paus"] button')(p); }],
  ["tre-d", { lage: "fyll", data: { ...gotland, vy: "3d", start: { center: [18.2985, 57.6418], zoom: 15.4, pitch: 60, bearing: 100 } } }, async (p) => { await p.waitForTimeout(9000); }],
  ["tre-d-natt", { lage: "fyll", data: { ...gotland, vy: "3d", start: { center: [18.2985, 57.6418], zoom: 15.4, pitch: 60, bearing: 100 } } }, async (p) => { await vader(p); await klockan(p, "23:00"); await p.waitForTimeout(9000); }],
]);

const sida = await kartasida({ rot });
const { browser, varifran } = await startaWebblasare();
console.log(`webbläsare: ${varifran}`);
/** @type {string[]} */
const fel = [];
try {
  for (const [namn, scen, steg] of SCENER) {
    if (bara && !bara.includes(namn)) continue;
    for (const width of [390, 1280]) {
      const mobil = width < 768;
      const context = await browser.newContext({ viewport: { width, height: mobil ? 844 : 800 }, deviceScaleFactor: 2, colorScheme: "light", locale: "sv-SE", hasTouch: mobil, isMobile: mobil });
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      page.on("pageerror", (/** @type {Error} */ e) => fel.push(`${namn} ${width}: ${e.message}`));
      await page.addInitScript((/** @type {any} */ x) => { /** @type {any} */ (window).__scen = x; }, scen);
      await page.goto(sida.adress);
      await page.waitForSelector("[data-karta-marke]");
      await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => fel.push(`${namn} ${width}: rutorna blev inte klara på 20 s`));
      if (steg) await steg(page, mobil);
      await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
      await page.mouse.move(0, 0);
      for (const tema of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: /** @type {any} */ (tema) });
        await page.evaluate((/** @type {string} */ t) => { document.documentElement.dataset.theme = t; }, tema);
        await page.waitForTimeout(900);
        await page.screenshot({ path: path.join(ut, `${namn}-${width}-${tema === "light" ? "ljust" : "morkt"}.jpg`), type: "jpeg", quality: 82 });
      }
      const m = await page.evaluate(() => {
        const r = (/** @type {Element} */ e) => { const b = e.getBoundingClientRect(); return { n: (e.getAttribute("data-karta-marke") ?? e.textContent ?? "").trim().slice(0, 30) || e.getAttribute("aria-label") || e.tagName, x: b.left, y: b.top, r: b.right, b: b.bottom }; };
        const alla = (/** @type {string} */ s) => [...document.querySelectorAll(s)].map(r).filter((x) => x.r > x.x);
        return { lappar: alla("[data-karta-lapp]"), nalar: alla("[data-karta-marke]"), ytor: alla("[data-karta-undvik]"), kredit: alla(".maplibregl-ctrl-attrib") };
      });
      const pa = (/** @type {any} */ a, /** @type {any} */ b) => a.x < b.r - 0.5 && a.r > b.x + 0.5 && a.y < b.b - 0.5 && a.b > b.y + 0.5;
      const krockar = [];
      m.lappar.forEach((l, i) => {
        for (const o of [...m.lappar.slice(i + 1), ...m.nalar, ...m.ytor, ...m.kredit]) if (pa(l, o)) krockar.push(`${l.n} / ${o.n}`);
      });
      m.ytor.forEach((y, i) => { for (const o of [...m.ytor.slice(i + 1), ...m.kredit]) if (pa(y, o)) krockar.push(`yta ${y.n} / ${o.n}`); });
      console.log(`${namn} ${width}: ${m.nalar.length} nålar, ${m.lappar.length} lappar, ${krockar.length} krockar`);
      fel.push(...krockar.map((k) => `${namn} ${width}: ${k}`));
      await context.close();
    }
  }
} finally {
  await browser.close();
  sida.stang();
}
console.log(fel.join("\n") || "inga fel");
process.exit(fel.length ? 1 : 0);
