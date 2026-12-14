import {describe,it,expect} from 'vitest';
import {granskaAvdelare} from '../../scripts/lib/avdelare.mjs';
const mat=(kalla,tak=0)=>granskaAvdelare({'Prov.jsx':kalla},{tak});
describe('vakt mot avdelare, #1312',()=>{
 it('är grön för luft och vanlig fältram, inte kommentarers klassnamn',()=>{
  expect(mat('// border-t divide-y\nconst X=()=> <div className="gap-4"><input className="border border-line" /></div>;').fel).toEqual([]);
 });
 it('är röd när ett avdelande streck läggs till',()=>{
  const r=mat('const X=()=> <div className="md:border-r border-b divide-y"/>;');
  expect(r.fynd.map(x=>x.token)).toEqual(['border-r','border-b','divide-y']);
  expect(r.fel).toContain('3 avdelare överskrider taket 0');
 });
 it('ser inline-linjetoken, hr och separatorkomponenter',()=>{
  expect(mat('const X=()=> <><hr/><Menu.Separator/><div role="separator"/></>; const css="color: var(--color-line)";').fynd.map(x=>x.token)).toEqual(['hr','Separator','role=separator','--color-line']);
 });
 it('ser inline-kant och CSS i en mallsträng',()=>{
  const r=mat('const css=`border-top: 1px solid black`; const X=()=> <div style={{borderBottom:"1px solid black"}}/>;');
  expect(r.fynd.map(x=>x.token)).toEqual(['border-top','style:borderBottom']);
 });
 it('räknar inte uttryckligen avstängda kanter',()=>{
  expect(mat('const X=()=> <div className="border-t-0 md:divide-y-0"/>;').fel).toEqual([]);
 });
 it('ser skillnaden mellan osynlig geometrikant och en kant som blir synlig',()=>{
  expect(mat('const X=()=> <div className="border-t border-transparent"/>;').fel).toEqual([]);
  expect(mat('const X=()=> <div className="border-t border-transparent hover:border-line"/>;').fynd).toHaveLength(1);
 });
 it('kräver motivering på just träffens rad och upptäcker döda undantag',()=>{
  const ok='const X=()=> <div className="border-l"/>; // streck-ok: Tidslinjens axel visar förloppet.';
  expect(mat(ok).fel).toEqual([]);expect(mat(ok).undantag).toHaveLength(1);
  expect(mat('// streck-ok: Tidslinjens axel visar förloppet.\nconst X=()=> <div className="border-l"/>;').fel.length).toBeGreaterThan(0);
  expect(mat('const X=()=> <div/>; // streck-ok: Tidslinjens axel visar förloppet.').fel.join(' ')).toContain('saknar en träff');
 });
 it('kräver sänkt tak när en avdelare försvinner',()=>{
  expect(mat('const X=()=> <div/>;',1).fel).toContain('Sänk taket från 1 till 0. Det får bara sjunka.');
 });
 it('är röd för tomt underlag och oläsbar syntax',()=>{
  expect(granskaAvdelare({},{tak:0}).fel.join(' ')).toContain('under golvet');
  expect(mat('const X=()=> <div').fel.join(' ')).toContain('kunde inte läsa syntaxen');
 });
});
