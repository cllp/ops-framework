/* global document, innerHeight, window -- mätningarna körs i webbläsaren. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { FALSKT_VV } from "./lib/skalyta0106.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ut = process.env.UT || fs.mkdtempSync(path.join(os.tmpdir(), "meddelanden-1318-"));
fs.mkdirSync(ut, { recursive: true });
const { sida, stada } = await byggYta({ rot, yta: "scripts/lib/meddelanden-ram-yta.jsx", namn: "meddelanden-ram", dist: process.env.DIST, tokens: process.env.TOKENS });
const { browser } = await startaWebblasare();
const resultat = [], fel = [];
const box = async el => el.evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });
try {
 for (const width of [360, 390, 1280]) for (const theme of ["dark", "light"]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 3 });
  page.setDefaultTimeout(5000);
  const errors = []; page.on("pageerror", e => { errors.push(e.message); console.error("sidfel",width,theme,e.message); });
  try {
   await page.addInitScript(FALSKT_VV);
   await page.route('https://mattest.invalid/**', route => route.fulfill({contentType:'text/html',body:sida}));
   await page.goto('https://mattest.invalid/meddelanden');
   assert.deepEqual(errors,[]);
   await page.locator('[data-ops-meddelanden]').waitFor();
   await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
   await page.evaluate(() => document.fonts.ready);
   await page.waitForTimeout(300);
   const head = () => page.locator('[data-vyhuvud]').filter({ visible: true }).first();
   const title = () => head().locator('h1,h2').first();
   const gear = page.locator('[data-modul-lage-knapp="installningar"]').filter({ visible: true });
   const before = await box(title()), beforeAction = await box(gear);
   await page.screenshot({ path: path.join(ut, `${width}-${theme}-lista.png`) });
   await gear.click(); const klar = page.getByRole('link', { name: 'Klar', exact: true }); await klar.waitFor();
   const after = await box(title()), afterAction = await box(klar);
   await page.screenshot({ path: path.join(ut, `${width}-${theme}-installningar.png`) });
   assert(Math.abs(after.x-before.x)<=1&&Math.abs(after.y-before.y)<=1, 'rubriken hoppar: '+JSON.stringify({before,after}));
   assert(Math.abs(afterAction.right-beforeAction.right)<=1&&Math.abs((afterAction.y+afterAction.h/2)-(beforeAction.y+beforeAction.h/2))<=1, 'åtgärdens ankare hoppar');
   await klar.click(); await gear.waitFor(); await page.waitForTimeout(300); const back = await box(title());
   assert(Math.abs(back.x-before.x)<=1&&Math.abs(back.y-before.y)<=1, 'rubriken återställs inte');
   const area = await box(page.locator('[data-ops-meddelanden]'));
   const bottom = width<768?(await box(page.locator('[data-ops-bottenrad]'))).y:900;
   assert(Math.abs(area.bottom-bottom)<=1, 'chattens egen höjd ska nå bottenraden utan att gå under den: '+JSON.stringify({area,bottom,stil:await page.locator('[data-ops-meddelanden]').evaluate(e=>({h:getComputedStyle(e).height,t:getComputedStyle(e).getPropertyValue('--fullhojd-topp'),b:getComputedStyle(e).getPropertyValue('--fullhojd-botten'),tangentbord:getComputedStyle(e).getPropertyValue('--tangentbord'),nav:getComputedStyle(e).getPropertyValue('--bottom-nav-h'),safe:getComputedStyle(e).getPropertyValue('--safe-bottom')}))}));
   assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1), 'dokumentet får inte rulla ovanpå chattens egna rullytor');
   await page.locator('[data-samtalsrad="grupp"]').click();
   const falt = page.locator('[data-skrivfalt] textarea'); await falt.waitFor();
   await falt.fill('Ett oskickat provutkast');
   // ⛔ VÄNTA TILLS DETALJLÄGET SATT SIG (cllp/lifehub.app#1473). Detaljläget registreras i en effekt efter att samtalet ritats, så bottenraden står kvar en kort stund
   // och skrivfältet ligger då ovanför den. Mätt i CI 2026-12-19: skrivfältets underkant 742 i stället för cirka 900, en gång av flera. Provet väntar därför på läget
   // det ska mäta (ingen bottenrad, skrivfältet nere) innan det mäter, och faller fortfarande om läget aldrig kommer.
   if (width<768) await page.waitForFunction(() => !document.querySelector('[data-ops-bottenrad]') && (document.querySelector('[data-skrivfalt]')?.getBoundingClientRect().bottom ?? 0) >= innerHeight-40, null, { timeout: 5000 }).catch(() => {});
   const skriv = await box(page.locator('[data-skrivfalt]'));
   // (cllp/lifehub.app#1468) På telefon är ett öppet samtal ett detaljläge utan bottenrad: skrivfältet ligger längst ned i fönstret (högst 900 px, den säkra ytan är 0 här) och
   // det ska inte finnas någon bottenrad. På dator och i listan gäller bottenraden/fönstret som förut.
   if (width<768) {
    assert.equal(await page.locator('[data-ops-bottenrad]').count(),0,'detaljläget ska inte rita någon bottenrad');
    assert(skriv.bottom<=900+1&&skriv.bottom>=900-40,'skrivfältet ska ligga längst ned i fönstret utan bottenrad: '+JSON.stringify(skriv));
   } else assert(skriv.bottom<=bottom+1, 'skrivfältet får inte ligga under bottenraden');
   if(width<768) {
    await falt.focus();
    for(const [lage,android,offset] of [['ios',false,0],['android',true,0],['ios-forskjutet',false,100]]) {
     await page.evaluate(({android,offset})=>window.__tangentbord(300,android,offset),{android,offset});
     await page.waitForTimeout(300);
     const tang=await box(page.locator('[data-skrivfalt]'));
     const kant=await page.evaluate(()=>window.visualViewport.height+window.visualViewport.offsetTop);
     assert(tang.bottom<=kant+1&&tang.bottom>=kant-40,'skrivfältet ska följa tangentbordet '+lage+': '+JSON.stringify({tang,kant}));
    }
    await page.evaluate(()=>window.__tangentbord(0,false,0)); await falt.blur(); await page.waitForTimeout(300);
    assert.equal(await page.locator('[data-vyhuvud]').filter({visible:true}).count(),0,'samtalet ska använda sitt eget mobilhuvud');
    await page.getByRole('button',{name:'Tillbaka',exact:true}).click();
    await gear.waitFor(); await page.waitForTimeout(300);
   } else {
    assert(await page.locator('[data-samtalslista]').isVisible(),'datorn ska behålla båda kolumnerna');
   }
   assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'samtalet får inte skapa yttre rullning: '+JSON.stringify(await page.evaluate(()=>({h:document.documentElement.scrollHeight,y:window.scrollY,area:document.querySelector('[data-ops-meddelanden]').getBoundingClientRect().toJSON()}))));
   assert.deepEqual(errors, []);
   resultat.push({width,theme,before,after,beforeAction,afterAction,back,area});
  } catch(e) { const status=await page.evaluate(()=>({prov:window.__qa,text:document.body.innerText.slice(0,800)})); fel.push(`${width} ${theme}: ${e.message} ${JSON.stringify(status)}`); }
  await page.close();
 }
 fs.writeFileSync(path.join(ut, "matningar.json"), JSON.stringify(resultat,null,2));
 assert.equal(fel.length,0,fel.join('\n'));
 console.log('Sex byggda chattbyten gröna: rubrik, åtgärd, återgång och egen helhöjd.');
} finally { await browser.close(); stada(); }
