/** Layoutregression #1504: ett källfel får inte täcka TALK:s val, också på låg skärm. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { byggYta } from './lib/byggYta.mjs';
import { startaWebblasare } from './lib/matVyport.mjs';

const rot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const fil=process.argv.find(a=>a.startsWith('--html='))?.slice(7);
const yta=fil?{sida:fs.readFileSync(fil,'utf8'),stada:()=>{}}:await byggYta({rot,yta:'scripts/lib/talk-kallfel-yta.jsx',namn:'talk-kallfel'});
const {browser}=await startaWebblasare();
const fel=[];
const skarmar=path.join(rot,'docs','jamforelser','1504',fil?'fore':'efter');
fs.mkdirSync(skarmar,{recursive:true});
try {
 for(const colorScheme of ['dark','light']) for(const viewport of [{width:390,height:667},{width:390,height:400},{width:1280,height:800}]) {
  const context=await browser.newContext({viewport,colorScheme});
  const page=await context.newPage(); page.setDefaultTimeout(5000);
  try {
   await page.setContent(yta.sida,{waitUntil:'load'});
   await page.getByRole('button',{name:'Visa källfel',exact:true}).click();
   await page.locator(viewport.width<768?'[data-talk-knapp]':'[data-talk-huvud]').click();
   await page.getByRole('button',{name:'Klar, spara inspelningen',exact:true}).click();
   await page.locator('[data-talk-val]').waitFor();
   await page.locator('[data-toast-kompakt]').waitFor();
   const mått=await page.evaluate(()=>{
    const talk=document.querySelector('[data-ops-talk]'),toast=document.querySelector('[data-toast-kompakt]');
    const t=talk.getBoundingClientRect(),v=toast.getBoundingClientRect();
    return {top:t.top,bottom:t.bottom,scrollHeight:talk.scrollHeight,clientHeight:talk.clientHeight,overflow:getComputedStyle(talk).overflowY,överlapp:Math.max(0,Math.min(t.bottom,v.bottom)-Math.max(t.top,v.top)),höjd:innerHeight};
   });
   if(mått.överlapp>0)throw new Error(`varningen täcker ${mått.överlapp}px av TALK`);
   if(mått.top<0||mått.bottom>mått.höjd)throw new Error('arket ligger utanför skärmen');
   if(mått.scrollHeight>mått.clientHeight&&!['auto','scroll'].includes(mått.overflow))throw new Error('för högt innehåll kan inte rulla');
   for(const button of await page.locator('[data-ops-talk] button').all()) {
    await button.scrollIntoViewIfNeeded();
    const nåbar=await button.evaluate(e=>{const r=e.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===e||e.contains(hit);});
    if(!nåbar)throw new Error(`knappen ${await button.getAttribute('aria-label')||await button.textContent()} är täckt`);
   }
   console.log(`GRÖNT ${viewport.width}x${viewport.height} ${colorScheme}: ${JSON.stringify(mått)}`);
  }catch(e){fel.push(`${viewport.width}x${viewport.height} ${colorScheme}: ${e.message}`);}
  finally{await page.screenshot({path:path.join(skarmar,`${viewport.width}x${viewport.height}-${colorScheme}.png`)});await context.close();}
 }
}finally{await browser.close();yta.stada();}
if(fel.length){console.error(fel.join('\n'));process.exitCode=1;}
