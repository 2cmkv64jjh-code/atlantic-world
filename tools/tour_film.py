# The guided flight on a clock of its own, two pictures a stop: OUT=folder PORT=8765 python3 tools/tour_film.py (about 6 minutes)
import asyncio, sys, os, time
from playwright.async_api import async_playwright
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
OUT=os.environ.get('OUT','tourfilm')
V='''(()=>{const q=[],to=[];let id=1e6;const v=window.__v={on:false,t:0};const pn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),st=window.setTimeout.bind(window),ct=window.clearTimeout.bind(window);
performance.now=()=>v.on?v.t:pn();window.requestAnimationFrame=f=>v.on?(q.push(f),++id):raf(f);window.setTimeout=(f,ms,...a)=>v.on&&typeof f==='function'?(to.push({at:v.t+(ms||0),f,a,id:++id}),id):st(f,ms,...a);window.clearTimeout=i=>{const k=to.findIndex(o=>o.id===i);if(k>=0)to.splice(k,1);else ct(i)};
window.__von=()=>{v.t=pn();v.on=true};window.__tick=ms=>{v.t+=ms;const due=to.filter(o=>o.at<=v.t);for(const o of due){to.splice(to.indexOf(o),1);o.f(...o.a)}const w=q.splice(0);for(const f of w)f(v.t);return w.length}})()'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A); pg=await b.new_page(viewport={'width':960,'height':540}); pg.set_default_timeout(240000); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
        await pg.add_init_script(V); await pg.goto('http://localhost:'+os.environ.get('PORT','8765')+'/index.html'); await pg.wait_for_function("typeof CITIES!=='undefined' && CITIES.length>600 && window.CityView && window.V3 && V3.active")
        await pg.evaluate("enterExplore(1700)"); await pg.wait_for_timeout(1500); await pg.evaluate("window.V3_KEEP=true;__von()"); await pg.wait_for_timeout(300)
        await pg.evaluate("void startTour()"); t0=time.time(); vt=0; k=0; step=1000; shots=0
        # stop k: move 4200 (first 2500), rest 2600
        marks=[]; t=0
        for i in range(19):
            mv=4200 if i else 2500; marks+= [(t+mv*.45,i,'w'),(t+mv+1500,i,'s')]; t+=mv+2600
        end=t
        while vt<end+600:
            await pg.evaluate(f"__tick({step})"); vt+=step
            while marks and marks[0][0]<=vt:
                m=marks.pop(0); await pg.wait_for_timeout(120); await pg.screenshot(path=f'{OUT}/{m[1]:02d}{m[2]}.jpg',type='jpeg',quality=82); shots+=1
        print('shots',shots,'virtual s',round(vt/1000),'real s',round(time.time()-t0),'touring',await pg.evaluate("document.body.classList.contains('touring')"),'errors',errs); await b.close()
os.makedirs(OUT,exist_ok=True); asyncio.run(main())
