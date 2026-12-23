/**
 * Sidan ligger still när ett sökfält högst upp får fokus (cllp/lifehub.app#1315), mätt i Chromium mot byggt ramverk på 390 px.
 *
 * ⛔ CHROMIUM ÄR INTE EN IPHONE, OCH DET HÄR ÄR EN MODELL AV DEN. WebKits rullning till fältet (`WKWebView _zoomToFocusRect`) finns inte här. Den räknas därför om ur
 * WebKits källa: målet är fältets läge minus halva den synliga ytan, utan gräns vid 0, och uteblir med `preventScroll`. Det som mäts på riktigt är vad vår
 * kod gör: vilket val `focus` får, var fältet och toppraden står, och att skalet lägger tillbaka sidan.
 *
 * Kör: npm run build && npm run check:sokfokus [-- --bilder=<mapp>]
 * Rött bevis mot en äldre version: --dist=<dist/index.js>
 */
/* global document, window, Event, HTMLElement, innerHeight, scrollY */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (/** @type {string} */ namn) => process.argv.find((x) => x.startsWith(`--${namn}=`))?.slice(namn.length + 3);
const bilder = arg("bilder");
if (bilder) fs.mkdirSync(bilder, { recursive: true });
const HOJD = 844;
const TANGENTBORD = 336;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 LifeHubSkal/1";

/** WebKits val, enligt källan: ett textfält som får fokus utan `preventScroll` läggs mitt i ytan ovanför tangentbordet. */
const webkit = (/** @type {number} */ tangentbord) => {
  const riktig = HTMLElement.prototype.focus;
  /** @type {any} */ (window).__fokus = [];
  HTMLElement.prototype.focus = function (val) {
    riktig.call(this, val);
    if (!this.matches("input,textarea")) return;
    const r = this.getBoundingClientRect();
    const mal = scrollY + r.top - (innerHeight - tangentbord - r.height) / 2;
    /** @type {any} */ (window).__fokus.push({ namn: this.getAttribute("aria-label"), stilla: val?.preventScroll === true });
    if (!val?.preventScroll && mal < 0) document.documentElement.style.marginTop = `${Math.round(-mal)}px`;
  };
};

const yta = await byggYta({ rot, yta: "scripts/lib/sokfokus-yta.jsx", namn: "sokfokus", dist: arg("dist") });
const { browser } = await startaWebblasare();
/** @type {string[]} */
const fel = [];
const krav = (/** @type {boolean} */ v, /** @type {string} */ t) => {
  if (!v) fel.push(t);
};
try {
  for (const tema of /** @type {const} */ (["dark", "light"])) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: HOJD }, colorScheme: tema, hasTouch: true, isMobile: true, userAgent: IPHONE });
    const p = await ctx.newPage();
    p.setDefaultTimeout(8000);
    try {
      const cdp = await ctx.newCDPSession(p);
      await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 47, bottom: 34 } });
      await p.setContent(yta.sida, { waitUntil: "load" });
      await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
      await p.evaluate(webkit, TANGENTBORD);
      await p.locator("[data-kalender-rulle]").waitFor();
      const las = () => p.evaluate(() => {
        const topp = (/** @type {string} */ v) => Math.round(document.querySelector(v)?.getBoundingClientRect().top ?? -1);
        return { huvud: topp("[data-ops-topprad]"), falt: topp("[data-kalender-sok] input"), y: Math.round(scrollY) };
      });

      // 1. Kalenderns sök: fältet öppnas med ett tryck, tangentbordet kommer och skalet krymper webbvyn.
      await p.getByRole("button", { name: /^Sök/ }).first().tap();
      await p.locator("[data-kalender-sok] input").waitFor();
      await p.evaluate((h) => { window.dispatchEvent(Object.assign(new Event("keyboardWillShow"), { keyboardHeight: h })); }, TANGENTBORD);
      await p.setViewportSize({ width: 390, height: HOJD - TANGENTBORD });
      await p.waitForTimeout(400);
      const sok = await las();
      const fokus = await p.evaluate(() => /** @type {any} */ (window).__fokus);
      console.log(`${tema} Sök i kalendern: toppraden ${sok.huvud}, fältet ${sok.falt}, fokus ${JSON.stringify(fokus)}`);
      if (bilder) await p.screenshot({ path: path.join(bilder, `kalender-sok-390-${tema}.png`) });
      krav(fokus.length === 1 && fokus[0].stilla, `${tema}: Sök i kalendern får fokus utan preventScroll (${JSON.stringify(fokus)})`);
      krav(sok.huvud === 0, `${tema}: toppraden står ${sok.huvud} px ned när Sök i kalendern får fokus`);
      krav(sok.falt > 0 && sok.falt + 36 < HOJD - TANGENTBORD, `${tema}: fältet syns inte ovanför tangentbordet (${sok.falt})`);

      // 2. Ett fält personen trycker i, på en sida som går att rulla: flyttas sidan medan tangentbordet kommer läggs den tillbaka.
      await p.setViewportSize({ width: 390, height: HOJD });
      await p.evaluate(() => {
        /** @type {HTMLElement} */ (document.activeElement).blur();
        document.documentElement.style.marginTop = "";
        document.body.append(Object.assign(document.createElement("div"), { style: "height:1200px" }));
      });
      await p.locator("[data-kalender-sok] input").tap();
      await p.evaluate(() => window.scrollTo(0, 140));
      await p.waitForTimeout(200);
      const tryck = await las();
      console.log(`${tema} tryck i fältet, sidan flyttad 140: står på ${tryck.y}`);
      krav(tryck.y === 0, `${tema}: sidan låg kvar ${tryck.y} px fel efter trycket i fältet`);

      // 3. Personens egen rullning efteråt gäller.
      await p.evaluate(() => { document.body.dispatchEvent(new Event("touchstart", { bubbles: true })); window.scrollTo(0, 140); });
      await p.waitForTimeout(200);
      const egen = await las();
      krav(egen.y === 140, `${tema}: personens egen rullning lades tillbaka (${egen.y})`);
    } catch (e) {
      krav(false, `${tema}: mätningen avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]})`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  yta.stada();
}
if (fel.length) {
  console.error(fel.map((f) => `✗ ${f}`).join("\n"));
  process.exitCode = 1;
} else console.log("✓ check-sokfokus: toppraden står still");
