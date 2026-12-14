import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const [webArg,utArg,lage='efter']=process.argv.slice(2);
if(!webArg||!utArg)throw new Error('Ange byggd webbmiljö och bildmapp');
const web=path.resolve(webArg),ut=path.resolve(utArg);fs.mkdirSync(ut,{recursive:true});
const require=createRequire(path.join(web,'package.json'));
const {preview}=await import(require.resolve('vite'));const {chromium}=require('playwright');
const server=await preview({root:web,build:{outDir:'dist-matning'},preview:{host:'127.0.0.1',port:0}});
const base=server.resolvedUrls.local[0];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const results=[],fel=[];
const beforeFile=path.join(ut,'fore.json');const before=lage==='efter'?JSON.parse(fs.readFileSync(beforeFile,'utf8')):[];
try{for(const width of [390,1280])for(const theme of ['dark','light']){
 const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date('2026-12-13T12:00:00+01:00'));
 await page.goto(base+'kalender');await page.locator('[data-ops-kalender]').waitFor();await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.evaluate(()=>document.fonts.ready);
 const neutral=page.locator('[data-cal-day="2026-12-14"]');await neutral.waitFor();
 const edges=await page.evaluate(()=>{
  const painted=(q,side)=>{const el=document.querySelector(q);if(!el||!el.getBoundingClientRect().width)return null;const s=getComputedStyle(el),color=s['border'+side+'Color'];const alpha=color==='transparent'?0:color.startsWith('rgba(')?Number(color.slice(5,-1).split(',').at(-1)):1;return {color,width:parseFloat(s['border'+side+'Width']),painted:parseFloat(s['border'+side+'Width'])>0&&alpha>0&&s['border'+side+'Style']!=='none'}};
  return {top:painted('header.sticky','Bottom'),bottom:painted('[data-ops-bottenrad]','Top'),cell:painted('[data-cal-day="2026-12-14"]','Top')};
 });
 await page.locator('[data-cal-day="2026-12-13"]').click();await page.locator('[data-postbubbla]').first().waitFor();await page.waitForTimeout(700);
 const bubbles=await page.evaluate(()=>{
  const snap=q=>{const el=document.querySelector(q);if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {x:r.x,y:r.y,w:r.width,h:r.height,background:s.backgroundColor,radius:s.borderRadius,color:s.color}};
  return {dates:snap('[data-datumpiller-rad]'),posts:snap('[data-postbubbla]'),count:snap('[data-dagantal]'),create:snap('[data-dagpanel] button[aria-label^="Skapa"]'),layers:snap('[data-lagerbubbla]')};
 });
 assert(bubbles.posts&&bubbles.count&&bubbles.create&&bubbles.dates,'en befintlig bubbla saknas');
 await page.screenshot({path:path.join(ut,width+'-'+theme+'-kalender-'+lage+'.png')});
 const panel=page.locator('[data-dagpanel]').first();
 const pills=page.locator('[data-datumpiller]');
 await pills.first().getByRole('button').click();await page.locator('[data-datumpiller]').first().waitFor({state:'detached'});assert.equal(await page.locator('[data-datumpiller]').count(),0,'datumkrysset tog inte bort dagen');
 await page.locator('[data-cal-day="2026-12-13"]').click();await page.locator('[data-postbubbla]').first().waitFor();
 await panel.getByRole('button',{name:/^Skapa/}).click();
 await page.locator('[data-skapa-panel]').waitFor();
 await page.locator('[data-skapa-panel]').getByRole('button',{name:'Avbryt',exact:true}).click();
 await page.locator('[data-skapa-panel]').waitFor({state:'detached'});
 const menu=width===390?page.locator('[data-ops-bottenrad]').getByRole('button',{name:'Meny',exact:true}):page.getByRole('button',{name:/^Meny,/}).filter({visible:true}).first();
 await menu.click();await page.locator('[data-meny-avdelning]').first().waitFor();
 const menuEdges=await page.locator('[data-meny-avdelning]').evaluateAll(els=>els.filter(e=>e.getBoundingClientRect().width).map(e=>{const s=getComputedStyle(e);return {width:parseFloat(s.borderTopWidth),color:s.borderTopColor}}));
 await page.screenshot({path:path.join(ut,width+'-'+theme+'-meny-'+lage+'.png')});await page.keyboard.press('Escape');
 const entry={width,theme,edges,bubbles,menuEdges,errors};results.push(entry);
 for(const [key,e]of Object.entries(edges))if(e?.painted)fel.push(width+' '+theme+': synligt streck i '+key);
 for(const e of menuEdges)if(e.width>0&&e.color!=='rgba(0, 0, 0, 0)'&&e.color!=='transparent')fel.push(width+' '+theme+': menyavdelare');
 if(lage==='efter'){
 const ref=before.find(r=>r.width===width&&r.theme===theme);assert(ref,'föremätningen saknas');
 for(const [key,r]of Object.entries(ref.bubbles)){const now=bubbles[key];if(!r&&!now)continue;assert(r&&now,key+' saknas');for(const k of ['x','y','w','h'])assert(Math.abs(now[k]-r[k])<=1,key+' flyttades eller ändrade storlek');for(const k of ['background','radius','color'])assert.equal(now[k],r[k],key+' ändrade utseende');}
 }
 assert.deepEqual(errors,[]);await page.close();
}fs.writeFileSync(path.join(ut,lage+'.json'),JSON.stringify(results,null,2));if(fel.length){console.error(fel.join('\n'));process.exitCode=1}else console.log('Fyra byggda fall gröna: inga avdelare i mätta ytor, befintliga kalenderbubblor intakta och deras datumkryss och Skapa fungerar.');}finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
