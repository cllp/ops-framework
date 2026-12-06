/** #1090: mobilblad använder skärmens bredd oavsett dialogstorlek. */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {fileURLToPath} from "node:url";
import {byggYta} from "./lib/byggYta.mjs";
import {startaWebblasare} from "./lib/matVyport.mjs";
const rot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const ut=process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(),"ops-modal-1090-"));fs.mkdirSync(ut,{recursive:true});
const app=await byggYta({rot,yta:"scripts/lib/modal-bredd-1090-yta.jsx",namn:"modal-bredd-1090",...(process.argv[3]?{dist:path.resolve(process.argv[3])}:{})});
const {browser}=await startaWebblasare();const fel=[];
try {
 for(const width of [390,500,1280]) {
  const p=await browser.newPage({viewport:{width,height:900}});
  try {
   await p.setContent(app.sida);
   const d=p.getByRole("dialog",{name:"Ta bort posten?",exact:true});await d.waitFor();
   const r=await d.boundingBox();if(!r)throw new Error("Dialogen saknar mått");
   // Samma referens som check-skalyta: dokumentets ruta utesluter den
   // reserverade scrollbar-gutter. clientWidth på roten är en annan specialregel.
   const vy=await p.evaluate(()=>{const r=document.documentElement.getBoundingClientRect();return{x:r.x,w:r.width,inner:innerWidth,client:document.documentElement.clientWidth};});
   if(vy.w<=0||vy.w>vy.inner||vy.inner!==width)throw new Error("Dokumentets mätunderlag har fel bredd");
   console.log(`MÄTT ${width}: dokument=${vy.w}, client=${vy.client}, inner=${vy.inner}, x=${r.x}, bredd=${r.width}`);
   if(width<768&&(Math.abs(r.x-vy.x)>1||Math.abs(r.width-vy.w)>1))fel.push(`${width}: mobilbladet fyller inte bredden`);
   if(width>=768&&(Math.abs(r.width-448)>1||Math.abs(r.x+r.width/2-(vy.x+vy.w/2))>1))fel.push(`${width}: datorrutan har fel bredd eller centrum`);
   await p.screenshot({path:path.join(ut,`${width}.png`),fullPage:true});
  }catch(e){fel.push(`${width}: ${e.message}`);}finally{await p.close();}
 }
}finally{await browser.close();app.stada();if(!process.argv[2])fs.rmSync(ut,{recursive:true,force:true});}
for(const f of fel)console.log(`RÖD ${f}`);console.log(`3 fall, ${fel.length} fel`);process.exitCode=fel.length?1:0;
