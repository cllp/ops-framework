import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {stampla} from './stampla.mjs';
import {granskaGren} from './check-utgivningsgren.mjs';

function fixtur(t){
 const r=fs.mkdtempSync(path.join(os.tmpdir(),'stampla-754-'));t.after(()=>fs.rmSync(r,{recursive:true,force:true}));
 fs.mkdirSync(path.join(r,'changelog/kommande'),{recursive:true});
 fs.writeFileSync(path.join(r,'package.json'),JSON.stringify({name:'prov',version:'1.0.0'}));
 fs.writeFileSync(path.join(r,'package-lock.json'),JSON.stringify({version:'1.0.0',packages:{'':{version:'1.0.0'}}}));
 fs.writeFileSync(path.join(r,'CHANGELOG.md'),'# Ändringslogg\n\n'+Array.from({length:10},(_,i)=>`## 1.0.${i}\n\nUtgivet.\n`).join('\n'));
 const git=(...args)=>execFileSync('git',args,{cwd:r,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 git('init','-b','main');git('config','user.name','Prov');git('config','user.email','qa@example.invalid');git('add','.');git('commit','-m','Bas');
 return {r,git,skriv:(p,s)=>{fs.mkdirSync(path.dirname(path.join(r,p)),{recursive:true});fs.writeFileSync(path.join(r,p),s);}};
}
test('två gamla versionsgrenar krockar, två fragmentgrenar mergas utan omtag och stämplas tillsammans',t=>{
 const {r,git,skriv}=fixtur(t);
 const bas=git('rev-parse','HEAD');
 for(const [gren,v] of [['gammal-a','1.1.0'],['gammal-b','1.2.0']]){
  git('checkout','-b',gren,bas);skriv('package.json',JSON.stringify({name:'prov',version:v}));git('add','.');git('commit','-m',gren);
 }
 git('checkout','gammal-a');
 const gammalt=spawnSync('git',['merge','--no-edit','gammal-b'],{cwd:r,encoding:'utf8'});
 assert.notEqual(gammalt.status,0,'Den gamla samtidiga versionsskrivningen ska verkligen krocka.');git('merge','--abort');
 for(const gren of ['fragment-a','fragment-b']){
  git('checkout','-b',gren,bas);skriv(`changelog/kommande/${gren}.md`,`${gren}: Rättat.\n`);git('add','.');git('commit','-m',gren);
 }
 git('checkout','main');git('merge','--no-edit','fragment-a');git('merge','--no-edit','fragment-b');
 assert.equal(JSON.parse(fs.readFileSync(path.join(r,'package.json'))).version,'1.0.0');
 const resultat=stampla(r,'1.3.0');assert.equal(resultat.fragment.length,2);
 const logg=fs.readFileSync(path.join(r,'CHANGELOG.md'),'utf8');
 assert.equal(logg.match(/^## 1\.3\.0$/gm).length,1);assert(logg.includes('fragment-a: Rättat.'));assert(logg.includes('fragment-b: Rättat.'));
 assert.equal(fs.readdirSync(path.join(r,'changelog/kommande')).length,0);
 const las=spawnSync(process.execPath,['scripts/check-lasversion.mjs',path.join(r,'package.json'),path.join(r,'package-lock.json')],{encoding:'utf8'});
 assert.equal(las.status,0,las.stderr);
 skriv('taggar.txt',Array.from({length:10},(_,i)=>`v1.0.${i}`).join('\n'));
 const taggar=spawnSync(process.execPath,['scripts/check-changelog-taggar.mjs',path.join(r,'CHANGELOG.md'),'--taggar',path.join(r,'taggar.txt')],{encoding:'utf8'});
 assert.equal(taggar.status,0,taggar.stderr);
});
test('grenvakten stoppar direkt version och ändringslogg men tillåter ett eget fragment',t=>{
 const {r,git,skriv}=fixtur(t),bas=git('rev-parse','HEAD');
 skriv('changelog/kommande/ny.md','Nytt.\n');assert.deepEqual(granskaGren(r,bas),[]);
 skriv('package.json',JSON.stringify({name:'prov',version:'1.1.0'}));
 assert(granskaGren(r,bas).some(s=>s.includes('package.json')));
 skriv('package-lock.json',JSON.stringify({version:'1.1.0',packages:{'':{version:'1.1.0'}}}));
 assert.equal(granskaGren(r,bas).length,3);
 fs.appendFileSync(path.join(r,'CHANGELOG.md'),'\nDirekt ändring.\n');assert.equal(granskaGren(r,bas).length,4);
});
test('ogiltig stämpel lämnar alla filer orörda',t=>{
 const {r,skriv}=fixtur(t);skriv('changelog/kommande/ett.md','En rättning.\n');
 const snapshot=()=>['package.json','package-lock.json','CHANGELOG.md','changelog/kommande/ett.md'].map(p=>fs.readFileSync(path.join(r,p),'utf8'));
 const fore=snapshot();
 for(const v of ['1.0.0','0.9.0','01.1.0','1.2','1.0.2']){assert.throws(()=>stampla(r,v));assert.deepEqual(snapshot(),fore);}
 skriv('changelog/kommande/ett.md','  \n');assert.throws(()=>stampla(r,'2.0.0'),/Tomt/);
});
test('ett fel när fragment tas bort återställer version, logg och fragment',t=>{
 const {r,skriv}=fixtur(t);skriv('changelog/kommande/ett.md','En rättning.\n');
 const filer=['package.json','package-lock.json','CHANGELOG.md','changelog/kommande/ett.md'];
 const fore=filer.map(p=>fs.readFileSync(path.join(r,p),'utf8'));
 const mock=t.mock.method(fs,'unlinkSync',()=>{throw Error('Planterat skrivfel');});
 assert.throws(()=>stampla(r,'2.0.0'),/Planterat/);mock.mock.restore();
 assert.deepEqual(filer.map(p=>fs.readFileSync(path.join(r,p),'utf8')),fore);
});

test('grenvakten läser också den verkliga ändringsloggens storlek över standardbufferten',t=>{
 const {r,git}=fixtur(t);fs.appendFileSync(path.join(r,'CHANGELOG.md'),'x'.repeat(2*1024*1024));
 git('add','.');git('commit','-m','Stor logg');const bas=git('rev-parse','HEAD');
 assert.deepEqual(granskaGren(r,bas),[]);
 fs.appendFileSync(path.join(r,'CHANGELOG.md'),'En ändring');assert.equal(granskaGren(r,bas).length,1);
});
