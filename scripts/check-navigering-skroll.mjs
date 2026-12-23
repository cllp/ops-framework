/**
 * Raderna som glider undan i kalenderns månad (cllp/lifehub.app#1472), mätt i Chromium mot byggt ramverk med riktiga fingerdrag.
 *
 * ⛔ VARFÖR EN MÄTNING OCH INTE BARA PROVEN I jsdom. Den första versionen hade 15 gröna prov, och i den byggda appen gömdes raderna utan att kalendern
 * blev högre. jsdom har ingen layout. Här mäts det personen ser: hur hög rullytan är, om det står en tom remsa där raderna satt, också medan de rör
 * sig, och hur många gånger de byter läge under en gest.
 *
 * Kör: npm run build && node scripts/check-navigering-skroll.mjs [--bilder=<mapp>]
 * Mot en äldre version (rött bevis): --dist=<dist/index.js> --tokens=<tokens.css>
 */
/* global document, window, performance, requestAnimationFrame, getComputedStyle, innerHeight */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (namn) => process.argv.find((x) => x.startsWith(`--${namn}=`))?.slice(namn.length + 3);
const bilder = arg("bilder");
if (bilder) fs.mkdirSync(bilder, { recursive: true });
const SAKER = { top: 47, bottom: 34 };

const yta = await byggYta({ rot, yta: "scripts/lib/navigering-skroll-yta.jsx", namn: "navigering-skroll", dist: arg("dist"), tokens: arg("tokens") });
const { browser } = await startaWebblasare();
/** @type {string[]} */
const fel = [];
let antal = 0;

const rigg = () => {
  const ruta = (v) => {
    const e = document.querySelector(v);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { topp: r.top, botten: r.bottom, syns: getComputedStyle(e).visibility === "visible" && r.height > 0 && r.bottom > 0 && r.top < innerHeight };
  };
  window.__lage = () => {
    const rulle = document.querySelector("[data-kalender-rulle]");
    const r = rulle.getBoundingClientRect();
    const spelrad = ruta("[data-ops-spelrad]");
    return {
      dold: document.querySelector("[data-ops-skroll-dold]") !== null,
      huvud: ruta("[data-ops-topprad]"),
      rad: ruta("nav[data-ops-bottenrad]"),
      spelrad,
      topp: Math.round(r.top),
      inre: rulle.clientHeight,
      // Den tomma remsan: från rullytans slut till det som tar vid. Den flytande raden ligger ovanpå ytan, den klassiska och spelraden tar vid.
      remsa: Math.round(Math.min(innerHeight, spelrad?.topp ?? innerHeight, document.querySelector("[data-flytande-navigering]") ? innerHeight : document.querySelector("nav[data-ops-bottenrad]").getBoundingClientRect().top) - r.bottom),
      dokument: document.documentElement.scrollHeight - innerHeight,
    };
  };
  window.__spela = () => {
    const rad = [];
    let pa = true;
    const ram = () => {
      if (!pa) return;
      rad.push(window.__lage());
      requestAnimationFrame(ram);
    };
    requestAnimationFrame(ram);
    window.__stopp = () => {
      pa = false;
      return rad;
    };
  };
};

/** @param {string} namn @param {object} val @param {(v: any) => Promise<void>} kor */
async function fall(namn, { bredd = 390, hojd = 844, tema = "light", rorelse = true, sida = {} }, kor) {
  antal += 1;
  const telefon = bredd < 768;
  const ctx = await browser.newContext({ viewport: { width: bredd, height: hojd }, colorScheme: tema, hasTouch: telefon, isMobile: telefon, reducedMotion: rorelse ? "no-preference" : "reduce" });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  const krav = (/** @type {boolean} */ v, /** @type {string} */ t) => {
    if (!v) fel.push(`${namn}: ${t}`);
  };
  p.on("pageerror", (e) => krav(false, `sidfel ${e.message}`));
  try {
    const cdp = await ctx.newCDPSession(p);
    if (telefon) await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: SAKER });
    await p.setContent(yta.sida.replace("<script>", `<script>window.__val=${JSON.stringify(sida)};</script><script>`), { waitUntil: "load" });
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
    await p.locator("[data-kalender-rulle]").waitFor();
    if (sida.spelrad) {
      await p.getByRole("button", { name: /Inspelning/ }).first().click();
      await p.locator("[data-ops-spelrad]").waitFor();
    }
    await p.waitForTimeout(500);
    await p.evaluate(rigg);
    const lage = () => p.evaluate(() => window.__lage());
    /** Ett riktigt fingerdrag. `dy` över noll rullar nedåt. Svarar med varje bildruta under gesten. */
    const drag = async (dy, { steg = 20, paus = 16, efter = 700 } = {}) => {
      const x = 60;
      const y = dy > 0 ? 620 : 300;
      await p.evaluate(() => window.__spela());
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let i = 1; i <= steg; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - (dy * i) / steg }] });
        await p.waitForTimeout(paus);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await p.waitForTimeout(efter);
      const rutor = await p.evaluate(() => window.__stopp());
      return { byten: rutor.filter((r, i) => i > 0 && r.dold !== rutor[i - 1].dold).length, remsa: Math.max(...rutor.map((r) => r.remsa)) };
    };
    const bild = (steg) => (bilder ? p.screenshot({ path: path.join(bilder, `${namn.replace(/\W+/g, "-")}-${steg}.png`) }) : null);
    await kor({ p, krav, lage, drag, bild });
  } catch (e) {
    krav(false, /** @type {Error} */ (e).message.split("\n")[0]);
  } finally {
    await ctx.close();
  }
  console.log(`${fel.some((f) => f.startsWith(`${namn}:`)) ? "RÖTT " : "GRÖNT"} ${namn}`);
}

/** Ned och upp igen: ytan får toppradens plats, ingen remsa, ett lägesbyte per gest, och allt är som förut efteråt. */
const nedOchUpp = (/** @type {object} */ hur, vinst = 56) => async ({ krav, lage, drag, bild }) => {
  const fore = await lage();
  krav(!fore.dold && fore.huvud.syns && fore.rad.syns, "raderna syns inte från början");
  await bild("1-fore");
  const ned = await drag(300, hur);
  const under = await lage();
  await bild("2-ned");
  krav(under.dold && !under.huvud.syns && !under.rad.syns, "raderna gick inte undan vid rullning ned");
  krav(ned.byten === 1, `raderna bytte läge ${ned.byten} gånger under en gest nedåt`);
  krav(under.inre - fore.inre === vinst, `rullytan gick från ${fore.inre} till ${under.inre} px, väntat ${vinst} px mer`);
  krav(ned.remsa <= 1, `en tom remsa på ${ned.remsa} px under ytan`);
  krav(under.dokument === 0, `sidan rullar ${under.dokument} px bakom ytan`);
  const upp = await drag(-200, hur);
  const efter = await lage();
  await bild("3-upp");
  krav(!efter.dold && efter.huvud.syns && efter.rad.syns, "raderna kom inte tillbaka vid rullning upp");
  krav(upp.remsa <= 1, `en tom remsa på ${upp.remsa} px när raderna kom tillbaka`);
  krav(upp.byten === 1, `raderna bytte läge ${upp.byten} gånger under en gest uppåt`);
  krav(efter.inre === fore.inre && efter.topp === fore.topp && efter.dokument === 0, `ytan återställdes inte: ${fore.inre} px från ${fore.topp}, nu ${efter.inre} från ${efter.topp}`);
};

try {
  await fall("ljust", {}, nedOchUpp({}));
  await fall("mörkt", { tema: "dark" }, nedOchUpp({}));
  await fall("långsamt", {}, nedOchUpp({ steg: 60, paus: 30 }));
  await fall("snabbt", {}, nedOchUpp({ steg: 5, paus: 10, efter: 1400 }));
  await fall("reducerad rörelse", { rorelse: false }, nedOchUpp({}));
  // Den klassiska raden är täckande, så ytan vinner också den och den säkra zonen.
  await fall("klassisk rad", { sida: { klassisk: true } }, async (v) => {
    const fore = await v.lage();
    await nedOchUpp({}, Math.round(fore.huvud.botten - SAKER.top) + Math.round(844 - fore.rad.topp))(v);
  });
  await fall("spelrad", { sida: { spelrad: true } }, async (v) => {
    const { p, krav, lage, drag, bild } = v;
    const fore = await lage();
    const ned = await drag(300);
    const under = await lage();
    await bild("2-ned");
    krav(under.dold && under.spelrad.syns, "spelraden ska vara kvar när raderna går undan");
    krav(under.spelrad.topp > fore.spelrad.topp, "spelraden följde inte med ned: en tom yta där bottenraden satt");
    krav(under.remsa === 0 && under.dokument === 0, `remsa ${under.remsa} px, dokumentet rullar ${under.dokument} px`);
    krav(ned.byten === 1, `${ned.byten} lägesbyten`);
    const plus = await p.locator("[data-ops-flytande-skapa]").boundingBox();
    krav(plus !== null && plus.y + plus.height <= under.spelrad.topp, "plusset ligger på spelraden");
    await drag(-200);
    const efter = await lage();
    krav(!efter.dold && efter.inre === fore.inre && efter.dokument === 0, `ytan återställdes inte: ${fore.inre} nu ${efter.inre}`);
  });
  await fall("listans slut", {}, async ({ p, krav, lage, drag, bild }) => {
    await p.evaluate(() => { const e = document.querySelector("[data-kalender-rulle]"); e.scrollTop = e.scrollHeight - e.clientHeight - 120; });
    await p.waitForTimeout(300);
    const in_ = await drag(400);
    krav(in_.byten === 1 && in_.remsa <= 1, `in i slutet: ${in_.byten} lägesbyten, remsa ${in_.remsa} px`);
    const mer = await drag(300);
    krav(mer.byten === 0, `mer rullning vid slutet: ${mer.byten} lägesbyten`);
    await bild("slut");
    const sista = await p.evaluate(() => [...document.querySelectorAll("[data-cal-day]")].at(-1).getBoundingClientRect().bottom - document.querySelector("[data-ops-flytande-skapa]").getBoundingClientRect().top);
    krav(sista <= 0, `sista dagen ligger ${Math.round(sista)} px under plusset`);
    const upp = await drag(-150);
    krav(upp.byten === 1 && !(await lage()).dold, "raderna kom inte tillbaka från slutet");
    await p.evaluate(() => { const e = document.querySelector("[data-kalender-rulle]"); e.scrollTop = e.scrollHeight; });
    await p.waitForTimeout(300);
    krav((await drag(300)).byten === 0, "raderna gick undan fast det inte fanns mer att läsa");
  });
  await fall("fält, meny och tryck", {}, async ({ p, krav, lage, drag }) => {
    const undan = async () => {
      await drag(200);
      krav((await lage()).dold, "raderna gick inte undan");
    };
    await undan();
    await p.getByLabel("Fält").focus();
    await p.waitForTimeout(300);
    krav(!(await lage()).dold, "ett fält i fokus visade inte raderna");
    await drag(200);
    krav(!(await lage()).dold, "raderna gick undan medan ett fält hade fokus");
    await p.evaluate(() => /** @type {HTMLElement} */ (document.activeElement).blur());
    await undan();
    await p.locator("[data-ops-flytande-skapa]").tap();
    await p.waitForTimeout(400);
    krav(!(await lage()).dold, "en öppen meny visade inte raderna");
    await p.keyboard.press("Escape");
    await p.waitForTimeout(400);
    await undan();
    // Ett långsamt musklick i ett smalt fönster: flyttar sig vyn medan musknappen är nere hamnar klicket bredvid.
    const knapp = p.getByRole("button", { name: "Växla valet" });
    const r = await knapp.boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await p.mouse.down();
    await p.waitForTimeout(350);
    await p.mouse.up();
    await p.waitForTimeout(400);
    krav(!(await lage()).dold, "valet slogs av men raderna kom inte tillbaka (klicket hamnade bredvid)");
    await drag(200);
    krav(!(await lage()).dold, "raderna gick undan i en vy som inte har valt det");
    await knapp.tap();
    // Toppradens knapp har kvar fokus efter att menyn stängts. Det får inte låsa raderna.
    await p.locator("[data-ops-topprad] button").first().tap();
    await p.waitForTimeout(400);
    await p.touchscreen.tap(330, 600);
    await p.waitForTimeout(500);
    await undan();
  });
  for (const bredd of [768, 1280]) await fall(`dator ${bredd}`, { bredd, hojd: 900 }, async ({ p, krav, lage, bild }) => {
    const fore = await lage();
    await p.mouse.move(bredd / 2, 500);
    await p.mouse.wheel(0, 500);
    await p.waitForTimeout(500);
    const efter = await lage();
    await bild("rullad");
    krav(!efter.dold && efter.huvud.syns && efter.inre === fore.inre && efter.topp === fore.topp, "datorn ändrades");
  });
} finally {
  await browser.close();
  yta.stada();
}
for (const f of fel) console.error(`  ${f}`);
console.log(`${antal} fall, ${fel.length} fel`);
if (fel.length) process.exitCode = 1;
