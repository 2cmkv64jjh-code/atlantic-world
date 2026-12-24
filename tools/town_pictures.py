# One small opening picture of every town in a list: PORT=8765 python3 tools/town_pictures.py LIST.json OUT   (LIST.json: [["Paris", 1890], ...])
# Then look at them in sheets of 24 with tools/town_sheet.py: the quickest way to find what looks wrong.
import asyncio, sys, os, time, json
from playwright.async_api import async_playwright
L=json.load(open(sys.argv[1])); OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']; W,H=768,448
async def main():
    async with async_playwright() as p:
        i=0; t00=time.time()
        while i<len(L):
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A); pg=await b.new_page(viewport={'width':W,'height':H}); pg.set_default_timeout(120000); pg.on('pageerror',lambda e:print('PAGEERR',str(e)[:200],flush=True))
            await pg.add_init_script("window.__raf=window.requestAnimationFrame.bind(window);window.__hold=false;window.__q=[];window.__caf=window.cancelAnimationFrame.bind(window);window.cancelAnimationFrame=i=>{if(window.__hold)window.__q.length=0;else window.__caf(i)};window.requestAnimationFrame=f=>window.__hold?(window.__q.push(f),0):window.__raf(f)")
            await pg.goto('http://localhost:'+os.environ.get('PORT','8765')+'/index.html'); await pg.wait_for_function("typeof CITIES!=='undefined' && CITIES.length>600 && window.CityView && window.V3 && V3.active")
            await pg.evaluate("enterExplore(1700)"); await pg.add_style_tag(content='.cv-card,.cv-notes,.cv-bar,.cv-walk{display:none!important}')
            await pg.evaluate("window.__hold=true;window.__step=(n=1)=>{for(let i=0;i<n;i++){const q=window.__q.splice(0);const t=performance.now();q.forEach(f=>f(t))}}")
            for k in range(60):
                if i>=len(L): break
                n,y=L[i]; i+=1; f=f"{OUT}/{i:03d}_{n.replace(' ','').replace('/','')}_{y}.jpg"
                if os.path.exists(f): continue
                try:
                    await pg.evaluate("([n,y])=>{if(CityView.active)CityView.close();return CityView.open(CITIES.find(c=>c.n===n),y)}",[n,y])
                    await pg.evaluate("()=>{const D=CityView._dbg(),{camera,controls}=D,V=CityView._built().view;D.unwalk();camera.position.set(V[0],V[1],V[2]);controls.target.set(V[3],V[4],V[5]);D.time(D.hour());D.still();window.__step(2)}")
                    await pg.screenshot(path=f,type='jpeg',quality=82)
                except Exception as e: print('FAIL',n,y,str(e)[:200],flush=True)
            await b.close(); print(i,int(time.time()-t00),'s',flush=True)
        print('DONE',flush=True)
asyncio.run(main())
