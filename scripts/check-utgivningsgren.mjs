#!/usr/bin/env node
/** #754: en arbetsgren lämnar ett eget fragment och ändrar aldrig utgivningens gemensamma fält. */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const rot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function granskaGren(katalog,bas){
 const las=p=>JSON.parse(fs.readFileSync(path.join(katalog,p),'utf8'));
 const fore=p=>{
  const objekt=`${bas}:${p}`;
  const storlek=Number(execFileSync('git',['cat-file','-s',objekt],{cwd:katalog,encoding:'utf8'}));
  return execFileSync('git',['show',objekt],{cwd:katalog,encoding:'utf8',maxBuffer:storlek+1024});
 };
 const pkg=las('package.json'),lock=las('package-lock.json');
 const pkgFore=JSON.parse(fore('package.json')),lockFore=JSON.parse(fore('package-lock.json'));
 const fel=[];
 for(const [namn,a,b] of [['package.json',pkg.version,pkgFore.version],['package-lock.json',lock.version,lockFore.version],['lockfilens rotpaket',lock.packages?.['']?.version,lockFore.packages?.['']?.version]])if(a!==b)fel.push(namn+': version ändrad i arbetsgrenen');
 if(fs.readFileSync(path.join(katalog,'CHANGELOG.md'),'utf8')!==fore('CHANGELOG.md'))fel.push('CHANGELOG.md ändrad direkt i arbetsgrenen');
 return fel;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  // Publiceraren stämplar main. Detta undantag gäller inte en PR vars head heter main.
  const pr=process.env.GITHUB_EVENT_NAME==='pull_request';
  const gren=execFileSync('git',['branch','--show-current'],{cwd:rot,encoding:'utf8'}).trim();
  // ⛔ EN TAGG ÄR OCKSÅ UTGIVAREN (2026-12-16): Publish körs på taggen `vX.Y.Z`, där utcheckningen saknar origin/main, och vakten föll med
  // "Not a valid object name origin/main" (Publish för v0.330.0). Taggen sätts på main efter stämplingen, och Publish prövar själv att taggen
  // och package.json är samma version.
  const tagg=/^refs\/tags\/v\d+\.\d+\.\d+$/.test(process.env.GITHUB_REF||'');
  if(!pr&&(process.env.GITHUB_REF==='refs/heads/main'||tagg||(!process.env.GITHUB_ACTIONS&&gren==='main'))){
   console.log(tagg?'check-utgivningsgren: taggen '+process.env.GITHUB_REF.slice(10)+', utgivaren har stämplat.':'check-utgivningsgren: main, utgivaren får stämpla.');
  }else{
   const event=pr?JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')):null;
   const bas=process.argv[2]||event?.pull_request?.base?.sha||execFileSync('git',['merge-base','HEAD','origin/main'],{cwd:rot,encoding:'utf8'}).trim();
   const fel=granskaGren(rot,bas);
   if(fel.length)throw Error(fel.join('; ')+'. Skriv ett eget fragment i changelog/kommande/.');
   console.log('check-utgivningsgren: inga gemensamma utgivningsfält ändrade.');
  }
 }catch(fel){console.error('check-utgivningsgren: '+fel.message);process.exitCode=1;}
}
