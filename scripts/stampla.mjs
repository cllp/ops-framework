#!/usr/bin/env node
/** #754: grenarna lämnar fragment, utgivaren sätter en gemensam version. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import process from 'node:process';

const rot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const semver=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export function stampla(katalog,version){
 if(!semver.test(version||''))throw Error('Ange nästa version som X.Y.Z.');
 const pkgPath=path.join(katalog,'package.json'),lockPath=path.join(katalog,'package-lock.json'),loggPath=path.join(katalog,'CHANGELOG.md');
 const gamla=new Map([pkgPath,lockPath,loggPath].map(p=>[p,fs.readFileSync(p,'utf8')]));
 const pkg=JSON.parse(gamla.get(pkgPath)),lock=JSON.parse(gamla.get(lockPath));
 if(!semver.test(pkg.version)||lock.version!==pkg.version||lock.packages?.['']?.version!==pkg.version)throw Error('Versionerna måste stämma före stämpling. Kör check:lasversion.');
 const a=version.split('.').map(BigInt),b=pkg.version.split('.').map(BigInt);
 const skillnad=a.findIndex((v,i)=>v!==b[i]);
 if(skillnad<0||a[skillnad]<b[skillnad])throw Error('Nästa version måste vara högre än den nuvarande.');
 const logg=gamla.get(loggPath);
 if(new RegExp('^## \\[?'+version.replaceAll('.','\\.')+'\\]?\\s*$','m').test(logg))throw Error('Versionen finns redan i ändringsloggen.');
 const mapp=path.join(katalog,'changelog/kommande');
 const filer=fs.readdirSync(mapp,{withFileTypes:true}).filter(f=>f.isFile()&&f.name.endsWith('.md')).map(f=>path.join(mapp,f.name)).sort();
 if(!filer.length)throw Error('Inga kommande ändringar att publicera.');
 const fragment=new Map(filer.map(p=>[p,fs.readFileSync(p,'utf8')]));
 for(const [p,text] of fragment)if(!text.trim())throw Error('Tomt ändringsfragment: '+path.basename(p));
 const start=logg.search(/^## \[?\d+\.\d+\.\d+/m);
 if(start<0)throw Error('Ändringsloggen saknar versionsrubriker.');
 const avsnitt='## '+version+'\n\n'+[...fragment.values()].map(s=>s.trim()).join('\n\n')+'\n\n';
 pkg.version=version;lock.version=version;lock.packages[''].version=version;
 const nya=new Map([[pkgPath,JSON.stringify(pkg,null,2)+'\n'],[lockPath,JSON.stringify(lock,null,2)+'\n'],[loggPath,logg.slice(0,start)+avsnitt+logg.slice(start)]]);
 // All validering sker före första skrivningen. Ett skrivfel återställer även fragmenten.
 try{
  for(const [p,text] of nya)fs.writeFileSync(p,text);
  for(const p of filer)fs.unlinkSync(p);
 }catch(fel){
  for(const [p,text] of gamla)fs.writeFileSync(p,text);
  for(const [p,text] of fragment)fs.writeFileSync(p,text);
  throw fel;
 }
 return {version,fragment:filer.map(p=>path.basename(p))};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(stampla(rot,process.argv[2])));}catch(fel){console.error('stampla: '+fel.message);process.exitCode=1;}
}
