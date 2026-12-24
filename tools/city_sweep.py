# Opens every city in one year (a different one from town to town) and prints page errors at once, landmarks that stand in the water, and words like "undefined" in the panels.
# Serve the repo first: PORT=8765 python3 tools/city_sweep.py 0 691   (about 25 minutes; SH=0,3 looks at two years a city)
import asyncio, sys, time, os
from playwright.async_api import async_playwright
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']; off=int(sys.argv[1]); N=int(sys.argv[2]); per=90; Y=[1700,1790,1860,1910,1960,2020,2050]; js=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'city_sweep.js')).read(); SH=[int(v) for v in os.environ.get('SH','0').split(',')]
async def main():
    async with async_playwright() as p:
        i=off; end=off+N; tot=0; E=[]
        while i<end:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A); pg=await b.new_page(viewport={'width':1000,'height':600}); pg.set_default_timeout(120000); cur=['']; pg.on('pageerror',lambda e:E.append((cur[0],str(e)[:300])))
            await pg.add_init_script("window.__raf=window.requestAnimationFrame.bind(window);window.__hold=false;window.__q=[];window.requestAnimationFrame=f=>window.__hold?(window.__q.push(f),0):window.__raf(f)")
            await pg.goto('http://localhost:'+os.environ.get('PORT','8765')+'/index.html'); await pg.wait_for_function("typeof CITIES!=='undefined' && CITIES.length>600 && window.CityView && window.V3 && V3.active"); await pg.evaluate("enterExplore(1700)"); await pg.evaluate("window.__hold=true"); await pg.evaluate("js=>{window.__Q=new Function('b','return '+js.trim())}",js)
            for k in range(per):
                if i>=end: break
                for sh in SH:
                    y=Y[(i*3+sh)%7]; cur[0]=f'{i}:{y}'
                    try: r=await pg.evaluate("([i,y])=>{if(i>=CITIES.length)return null;if(CityView.active)CityView.close();return CityView.open(CITIES[i],y).then(()=>[CITIES[i].n,window.__Q(CityView._built())])}",[i,y])
                    except Exception as e: E.append((cur[0],'FAIL '+str(e)[:600])); r=['?','']; print('ERR',cur[0],str(e)[:600],flush=True)
                    if r is None: break
                    if r[1]: print(r[0]+':'+str(y),r[1],flush=True)
                if r is None: i=end; break
                i+=1; tot+=1
            await b.close(); print('to',i,'errors',len(E),flush=True)
        print('DONE',tot,'errors',len(E),E[:12])
asyncio.run(main())
