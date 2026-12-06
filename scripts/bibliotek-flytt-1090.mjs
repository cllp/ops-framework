/* global window */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";
const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ut = process.argv[2];
if (!ut) throw new Error("Ange bildmapp och eventuellt en annan distfil som tredje argument");
fs.mkdirSync(ut,{recursive:true});
const app = await byggYta({rot,yta:"scripts/lib/bibliotek-flytt-1090-yta.jsx",namn:"bibliotek-flytt-1090",...(process.argv[3]?{dist:path.resolve(process.argv[3])}:{})});
const { browser } = await startaWebblasare();
const fel=[];
try {
 for (const width of [390,1280]) {
  for (const svar of ["neka","kvittera"]) {
   const context=await browser.newContext({viewport:{width,height:900},colorScheme:"light"});const p=await context.newPage();p.setDefaultTimeout(10000);
   try {
    await p.setContent(app.sida);await p.locator('[data-bibliotek-kort]').first().waitFor();
    if(width>=1024) {
     const grepp=p.locator('[data-bibliotek-grepp="p1"]');const a=await grepp.boundingBox();const b=await p.locator('[data-platspanel-plats]').filter({hasText:"Protokoll"}).boundingBox();
     if(!a||!b)throw new Error("Grepp eller mål saknas");
     await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(a.x+a.width/2+12,a.y+a.height/2,{steps:2});await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});await p.mouse.up();
    } else {
     await p.getByRole("button",{name:"Åtgärder för Anteckning att flytta",exact:true}).click();
     await p.getByRole("menuitem",{name:"Flytta eller kopiera",exact:true}).click();
     await p.getByRole("button",{name:"Flytta",exact:true}).click();
    }
    await p.waitForFunction(()=>Boolean(window.__flyttProv));
    const rader=await p.locator('[data-bibliotek-kort]').count();const antal=await p.locator('[role="tab"]').filter({hasText:/^Allt/}).innerText();
    if(rader!==5||!/^Allt\s*5$/.test(antal))fel.push(`${width}/${svar}: väntar men ${antal} och ${rader} rader`);
    if(await p.locator('[data-bibliotek-flyttad]').count())fel.push(`${width}/${svar}: Flyttad visas före serverns svar`);
    if(width>=1024&&await p.locator('[data-bibliotek-kort][aria-busy="true"]').count()!==1)fel.push(`${width}/${svar}: raden visar inte väntan`);
    if(width>=1024 && await p.locator('[data-bibliotek-kort][aria-busy="true"]').count()===1) await p.locator('[data-bibliotek-kort] [data-ops-vantar="syns"]').waitFor();
    await p.screenshot({path:path.join(ut,`vantar-${svar}-${width}.png`),animations:"disabled"});
    await p.evaluate(s=>window.__flyttProv[s](),svar);
    if(svar==="neka") {
     await p.getByText("Flytten nekades av servern",{exact:true}).waitFor();
     if(await p.locator('[data-bibliotek-kort]').count()!==5)fel.push(`${width}/neka: raden eller antalet ställdes inte tillbaka`);
    } else {
     await p.getByText("Anteckning att flytta",{exact:true}).waitFor({state:"detached"});
     if(await p.locator('[data-bibliotek-kort]').count()!==4)fel.push(`${width}/kvittera: fel antal rader efter kvittens`);
     if(!/^Allt\s*4$/.test(await p.locator('[role="tab"]').filter({hasText:/^Allt/}).innerText()))fel.push(`${width}/kvittera: fel räknare efter kvittens`);
    }
    await p.screenshot({path:path.join(ut,`${svar}-${width}.png`),animations:"disabled"});
   }catch(e){fel.push(`${width}/${svar}: ${e.message}`);await p.screenshot({path:path.join(ut,`fel-${svar}-${width}.png`)});}
   finally{await context.close();}
  }
 }
}finally{await browser.close();app.stada();}
for(const f of fel)console.log(`RÖD ${f}`);
console.log(`4 fall, ${fel.length} fel`);process.exitCode=fel.length?1:0;
