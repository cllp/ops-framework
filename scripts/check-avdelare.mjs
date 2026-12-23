import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {granskaAvdelare} from './lib/avdelare.mjs';

// Första uppmätta skulden i #1312. Taket får bara sjunka, aldrig höjas för ny kod.
// 0.329.0 (cllp/lifehub.app#1348): 73 till 69, skapa-panelens streck under huvudet och ovanför knappraden och gruppformulärets streck och ram.
// 0.329.0, omgången med fem pull requests på glaslagren: 69 till 63 (main hade 67 före #747:s fyra).
// 0.330.1, årsvyns rubrik utan streck (cllp/lifehub.app#1314): 63 till 62.
// 0.330.1, chattens skrivfält utan streck ovanför, och inte heller Svarar på eller bilagan (CP 2026-12-16): 62 till 59.
// #1492: läget nytt har ingen egen rubrikrad med streck på telefon, skalets detaljrad bär den: 59 till 58.
// #1312, resten: listor, tabeller, menyer, blad, chattens huvuden och paneler. Kvar är bara motiverade linjer: 58 till 0.
export const TAK=0;
const rot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../src/components');
const filer={};
function las(dir){for(const d of fs.readdirSync(dir,{withFileTypes:true})){
 if(d.name==='__tests__'||d.name==='node_modules')continue;
 const p=path.join(dir,d.name);
 if(d.isDirectory())las(p);
 else if(/\.(jsx|js)$/.test(d.name)&&!d.name.includes('.test.'))filer[path.relative(rot,p)]=fs.readFileSync(p,'utf8');
}}
las(rot);
const r=granskaAvdelare(filer,{tak:TAK,golv:150});
console.log(`check-avdelare: ${r.filer} komponentfiler, ${r.fynd.length} träffar, ${r.undantag.length} motiverade träffar, tak ${TAK}.`);
for(const f of r.fel)console.error(`check-avdelare: ${f}`);
if(r.fel.length){for(const f of r.fynd)console.error(`${f.fil}:${f.rad} ${f.token}`);process.exitCode=1}
else console.log('check-avdelare: grönt. Nya streck får inte tillkomma, äldre städas med sjunkande tak.');
