import {afterEach,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {useRef} from 'react';
import {OpsAppShell} from '../components/OpsAppShell.jsx';
import * as api from '../index.js';
const useOpsNavigeringVidSkroll=api.useOpsNavigeringVidSkroll??(()=>{});
afterEach(()=>vi.unstubAllGlobals());
function Vy({pa=true}){const ref=useRef(null);useOpsNavigeringVidSkroll(ref,pa);return <div ref={ref} data-testid="rulle"><button>Val</button></div>;}
function Skal({pa=true}){return <OpsAppShell brand="Prov" nav={[]} activeHref="/kalender"><Vy pa={pa}/></OpsAppShell>;}
function rulle(){const el=screen.getByTestId('rulle');Object.defineProperties(el,{scrollHeight:{value:2000,configurable:true},clientHeight:{value:500,configurable:true},scrollTop:{value:100,writable:true,configurable:true}});return el;}
function mobil(pa=true){vi.stubGlobal('matchMedia',q=>({matches:pa&&q.includes('max-width'),addEventListener(){},removeEventListener(){}}));}
it('telefonens egna rulle döljer nedåt och visar uppåt, resize-scroll styr inte',async()=>{mobil();render(<Skal/>);const el=rulle();fireEvent.wheel(el,{deltaY:40});await waitFor(()=>expect(document.querySelector('[data-ops-skroll-dold]')).not.toBeNull());el.scrollTop=20;fireEvent.scroll(el);expect(document.querySelector('[data-ops-skroll-dold]')).not.toBeNull();fireEvent.wheel(el,{deltaY:-40});await waitFor(()=>expect(document.querySelector('[data-ops-skroll-dold]')).toBeNull());});
it('dator och vy utan opt-in ändrar inte skalet',()=>{mobil(false);const {rerender}=render(<Skal/>);fireEvent.wheel(rulle(),{deltaY:40});expect(document.querySelector('[data-ops-skroll-dold]')).toBeNull();mobil();rerender(<Skal pa={false}/>);fireEvent.wheel(rulle(),{deltaY:40});expect(document.querySelector('[data-ops-skroll-dold]')).toBeNull();});
it('fokus och borttaget opt-in återställer navigeringen',async()=>{mobil();const {rerender}=render(<Skal/>);fireEvent.wheel(rulle(),{deltaY:40});await waitFor(()=>expect(document.querySelector('[data-ops-skroll-dold]')).not.toBeNull());fireEvent.focusIn(screen.getByText('Val'));await waitFor(()=>expect(document.querySelector('[data-ops-skroll-dold]')).toBeNull());fireEvent.wheel(rulle(),{deltaY:40});rerender(<Skal pa={false}/>);await waitFor(()=>expect(document.querySelector('[data-ops-skroll-dold]')).toBeNull());});
