/** Byggd testapp för #1090. Inga konton, Firebase eller externa anrop. */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ut = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), "ops-profil-1090-"));
fs.mkdirSync(ut, { recursive: true });
const app = await byggYta({rot,yta:"scripts/lib/profil-text-1090-yta.jsx",namn:"profil-text-1090"});
const { browser } = await startaWebblasare();
const fel = [];
try {
 for (const width of [390,480,1280]) {
  const p = await browser.newPage({viewport:{width,height:900}});
  try {
   await p.setContent(app.sida);
   const e = p.locator("p").filter({hasText:"ett.mycket.langt.namn.for.ett.separat.provkonto@exempel.invalid"});
   await e.waitFor();
   const matt = await e.evaluate(el => ({client:el.clientWidth,scroll:el.scrollWidth}));
   if (matt.client < 80) throw new Error("Adressens yta saknas eller är orimligt smal");
   const nr = await p.locator("p").filter({hasText:/^Provperson$/}).boundingBox();
   const vr = await p.locator("[data-profil-sprak]").boundingBox();
   if (!nr || !vr || vr.x < nr.x || vr.y >= nr.y + nr.height || vr.y + vr.height <= nr.y) fel.push(`${width}: språkvalet ligger inte till höger på namnraden`);
   if (matt.scroll > matt.client + 1) fel.push(`${width}: e-posten klipps, ${matt.client} px för ${matt.scroll} px text`);
   // ⛔ Under 768 px är länken upp till Verktyg dold sedan 0.322.1 (lifehub.app#1337): bottenraden är vägen ut. Ingen svensk rest får synas där heller.
   if (width >= 768 && await p.getByRole("link",{name:"Back to Tools",exact:true}).count() !== 1) fel.push(`${width}: tillbaka-länken är inte helt engelsk`);
   if (width < 768 && await p.getByRole("link",{name:/Tillbaka|Back to/}).count() !== 0) fel.push(`${width}: tillbaka-länken syns på telefonen, väntat dold (0.322.1)`);
   if (await p.getByRole("heading",{name:"Files on GitHub",exact:true}).count() !== 1) fel.push(`${width}: GitHub-delens rubrik är inte begriplig`);
   await p.screenshot({path:path.join(ut,`${width}.png`),fullPage:true,animations:"disabled"});
  } catch (e) { fel.push(`${width}: ${e.message}`); }
  finally { await p.close(); }
 }
} finally { await browser.close();app.stada();if (!process.argv[2]) fs.rmSync(ut, {recursive:true,force:true}); }
for (const f of fel) console.log(`RÖD ${f}`);
console.log(`3 fall, ${fel.length} fel`);
process.exitCode = fel.length ? 1 : 0;
