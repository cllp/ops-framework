import {parse} from '@babel/parser';

// Kandidater för avdelande streck. Fälts och knappars vanliga hela ramar
// (border, border-line) räknas inte. En träff är ett granskningsbehov, inte
// bevis för vad användaren ser. Det senare mäts mot den byggda ytan.
const KLASS = /(?:^|[\s:])((?:border-[tblr]|divide-[xy])(?:-[^\s"'`]+)?)(?=$|\s)/g;
const CSS = /\b(border-(?:top|bottom|left|right))\s*:\s*(?!0(?:px|rem|em)?\s*(?:;|$)|none\b)/g;
const TOKEN = /(?:var\(\s*|\[)(--(?:color-)?(?:line(?:-strong)?|divider))\b/g;

/** @param {Record<string,string>} filer @param {{tak:number,golv?:number}} val */
export function granskaAvdelare(filer,{tak,golv=1}) {
 const fynd=[],undantag=[],fel=[];
 for(const [fil,kalla] of Object.entries(filer)) {
  let ast;
  try {ast=parse(kalla,{sourceType:'unambiguous',plugins:['jsx']})}
  catch(e){fel.push(`${fil}: kunde inte läsa syntaxen: ${e.message}`);continue}
  const motiv=new Map();
  for(const c of ast.comments??[]) {
   const m=c.value.trim().match(/^streck-ok:\s*(.*)$/);
   if(!m)continue;
   if(m[1].trim().length<8||c.loc.start.line!==c.loc.end.line)fel.push(`${fil}:${c.loc.start.line}: streck-ok behöver ett skäl på samma rad`);
   else motiv.set(c.loc.start.line,{skal:m[1].trim(),anvant:false});
  }
  function lagg(n,token,offset=0) {
   const rad=n.loc.start.line+offset;
   const m=motiv.get(rad);
   if(m){m.anvant=true;undantag.push({fil,rad,token,skal:m.skal})}
   else fynd.push({fil,rad,token});
  }
  function strang(n,value){
   // En genomskinlig reserverad kant ritar inget streck. Färg i något
   // tillstånd gör däremot träffen relevant, till exempel hover:border-line.
   const klasser=value.split(/\s+/);
   const kanter=klasser.filter(k=>k.includes('border-'));
   const osynlig=kanter.includes('border-transparent')&&kanter.every(k=>k==='border-transparent'||/^border-[tblr](?:-\d+)?$/.test(k));
   for(const re of [KLASS,TOKEN,CSS]){re.lastIndex=0;for(const m of value.matchAll(re)){
    const token=m[1];if(/^(?:border-[tblr]|divide-[xy])-0$/.test(token))continue;
    if(re===KLASS&&osynlig&&token.startsWith('border-'))continue;
    lagg(n,token,value.slice(0,m.index).split('\n').length-1);
   }}
  }
  function besok(n){
   if(!n||typeof n!=='object')return;
   if(n.type==='ObjectProperty'){
    const key=n.key.name??n.key.value;
    if(/^border(?:Top|Bottom|Left|Right)(?:Width)?$/.test(key??'')&&!['0','0px','none'].includes(String(n.value?.value)))lagg(n,'style:'+key);
   }
   if(n.type==='StringLiteral')strang(n,n.value);
   if(n.type==='TemplateElement')strang(n,n.value.raw);
   if(n.type==='JSXOpeningElement'){
    const namn=n.name.type==='JSXIdentifier'?n.name.name:n.name.property?.name;
    if(namn==='hr'||namn?.endsWith('Separator'))lagg(n,namn);
   }
   if(n.type==='JSXAttribute'&&n.name.name==='role'&&n.value?.value==='separator')lagg(n,'role=separator');
   for(const [k,v]of Object.entries(n)){
    if(['loc','extra','comments','leadingComments','trailingComments','innerComments','tokens'].includes(k))continue;
    if(Array.isArray(v))for(const child of v)besok(child);else if(v&&typeof v==='object')besok(v);
   }
  }
  besok(ast.program);
  for(const [rad,m]of motiv)if(!m.anvant)fel.push(`${fil}:${rad}: streck-ok saknar en träff och ska tas bort`);
 }
 const antal=Object.keys(filer).length;
 if(antal<golv)fel.push(`Underlaget har ${antal} filer, under golvet ${golv}`);
 if(fynd.length>tak)fel.push(`${fynd.length} avdelare överskrider taket ${tak}`);
 if(fynd.length<tak)fel.push(`Sänk taket från ${tak} till ${fynd.length}. Det får bara sjunka.`);
 return {fynd,undantag,fel,filer:antal};
}
