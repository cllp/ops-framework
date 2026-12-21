import {createContext,useContext,useEffect,useMemo,useRef,useState} from 'react';
/** @type {import('react').Context<{registrera:(el:HTMLElement)=>()=>void}|null>} */
export const OpsSkrollNavigeringKontext=createContext(/** @type {{registrera:(el:HTMLElement)=>()=>void}|null} */(null));
/** Vyn registrerar sin verkliga rullyta. Inget skal eller inget opt-in betyder oförändrat beteende.
 * @param {import('react').RefObject<HTMLElement|null>} ref @param {boolean} pa
 */
export function useOpsNavigeringVidSkroll(ref,pa=true){
 const stod=useContext(OpsSkrollNavigeringKontext);
 const [el,setEl]=useState(/** @type {HTMLElement|null} */(null));
 useEffect(()=>{if(ref.current!==el)setEl(ref.current);});
 useEffect(()=>pa&&el&&stod?stod.registrera(el):undefined,[pa,el,stod]);
}
/**
 * #1472, kalenderns månad på telefon, CP 2026-12-18: raderna ska glida undan och ge verklig läsyta.
 * Kalendern rullar internt, inte på window. Skalet ändrar rullens toppläge och useFullHeight räknar då om höjden.
 * Webbläsarens scrollankring kan därmed ändra scrollTop utan att personen rullar åt motsatt håll.
 * Ett beslut enbart från scrollTop-differensen skulle kunna visa raden igen, krympa ytan och sedan gömma den på nytt.
 * Därför kommer riktningen endast från normala wheel- och touchgester. Scroll/resize skapar aldrig ett nytt riktningsbeslut.
 * Headerns uppmätta negativa marginal frigör den verkliga platsen, transformen är bara rörelsen.
 * Fokus, tangentbord och befintligt panelregister håller navigeringen åtkomlig. Dator och detaljläge deltar inte.
 * Skalets enda ägare av navigeringens synlighet.
 * @param {boolean} smal @param {boolean} blockerad
 */
export function useSkrollNavigering(smal,blockerad){
 const [el,setEl]=useState(/** @type {HTMLElement|null} */(null));
 const [dold,setDold]=useState(false);
 const rot=useRef(/** @type {HTMLDivElement|null} */(null));
 const stod=useMemo(()=>({registrera:(/** @type {HTMLElement} */ node)=>{setEl(node);return()=>setEl(nu=>nu===node?null:nu);}}),[]);
 useEffect(()=>{
  const huvud=rot.current?.querySelector('[data-ops-topprad]');
  if(!huvud)return undefined;
  const mat=()=>rot.current?.style.setProperty('--ops-skroll-huvud',`${huvud.getBoundingClientRect().height}px`);
  mat();const observer=typeof ResizeObserver==='function'?new ResizeObserver(mat):null;observer?.observe(huvud);
  return()=>observer?.disconnect();
 },[smal,blockerad]);
 useEffect(()=>{
  setDold(false);
  if(!smal||blockerad||!el)return undefined;
  let y=0,x=0,summa=0;
  const hinder=()=>Boolean(document.querySelector('[role="dialog"][data-state="open"],dialog[open],[data-ops-blad-oppet],[role="menu"]:not([hidden]):not([data-state="closed"]),[role="listbox"]:not([hidden]):not([data-state="closed"])'))||Boolean(document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))||Boolean(rot.current?.querySelector('[data-ops-topprad]')?.contains(document.activeElement));
  const visa=()=>{summa=0;setDold(false);};
  const riktning=(/** @type {number} */ delta)=>{
   if(hinder()){visa();return;}
   if(Math.sign(summa)!==Math.sign(delta))summa=0;
   summa+=delta;if(Math.abs(summa)<16)return;
   if(delta<0||el.scrollTop<=0)visa();
   else if(el.scrollHeight>el.clientHeight+1)setDold(true);
  };
  const hjul=(/** @type {WheelEvent} */ e)=>{if(!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX))riktning(e.deltaY);};
  const start=(/** @type {TouchEvent} */ e)=>{const t=e.touches[0];if(t){y=t.clientY;x=t.clientX;summa=0;}};
  const flytta=(/** @type {TouchEvent} */ e)=>{const t=e.touches[0];if(!t||e.touches.length!==1)return;const dy=y-t.clientY,dx=x-t.clientX;y=t.clientY;x=t.clientX;if(Math.abs(dy)>Math.abs(dx))riktning(dy);};
  const observer=typeof MutationObserver==='function'?new MutationObserver(()=>{if(hinder())visa();}):null;
  observer?.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['data-state','data-ops-blad-oppet']});
  el.addEventListener('wheel',hjul,{passive:true});el.addEventListener('touchstart',start,{passive:true});el.addEventListener('touchmove',flytta,{passive:true});
  document.addEventListener('focusin',visa);document.addEventListener('keydown',visa);
  return()=>{observer?.disconnect();el.removeEventListener('wheel',hjul);el.removeEventListener('touchstart',start);el.removeEventListener('touchmove',flytta);document.removeEventListener('focusin',visa);document.removeEventListener('keydown',visa);};
 },[el,smal,blockerad]);
 return{stod,rot,aktiv:smal&&!blockerad&&el!==null,dold:dold&&smal&&!blockerad&&el!==null};
}
