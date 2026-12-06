/** #1090: mobilblad använder skärmens bredd oavsett dialogstorlek. */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {fileURLToPath} from "node:url";
import {byggYta} from "./lib/byggYta.mjs";
import {startaWebblasare} from "./lib/matVyport.mjs";
const rot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const ut=process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(),"ops-modal-1090-"));fs.mkdirSync(ut,{recursive:true});
const app=await byggYta({rot,yta:"scripts/lib/modal-bredd-1090-yta.jsx",namn:"modal-bredd-1090"});
const {browser}=await startaWebblasare();const fel=[];
try {
 for(const width of [390,500,1280]) {
  const p=await browser.newPage({viewport:{width,height:900}});
  try {
   await p.setContent(app.sida);
   const d=p.getByRole("dialog",{name:"Ta bort posten?",exact:true});await d.waitFor();
   const r=await d.boundingBox();if(!r)throw new Error("Dialogen saknar mått");
   console.log(`MÄTT ${width}: x=${r.x}, bredd=${r.width}`);
   if(width<768&&(Math.abs(r.x)>1||Math.abs(r.width-width)>1))fel.push(`${width}: mobilbladet fyller inte bredden`);
   if(width>=768&&(Math.abs(r.width-448)>1||Math.abs(r.x+r.width/2-width/2)>1))fel.push(`${width}: datorrutan har fel bredd eller centrum`);
   await p.screenshot({path:path.join(ut,`${width}.png`),fullPage:true});
  }catch(e){fel.push(`${width}: ${e.message}`);}finally{await p.close();}
 }
}finally{await browser.close();app.stada();if(!process.argv[2])fs.rmSync(ut,{recursive:true,force:true});}
for(const f of fel)console.log(`RÖD ${f}`);console.log(`3 fall, ${fel.length} fel`);process.exitCode=fel.length?1:0;
