import asyncio
from playwright.async_api import async_playwright
CASES=[('MEX','Texas Revolution',1836,1860,['San Antonio','Houston','Dallas','Austin','El Paso','Monterrey','Santa Fe','Oklahoma City','Amarillo','Lubbock']),
       ('NLD','The Belgian Revolution',1830,1850,['Brussels','Antwerp','Liège','Ghent','Lille','Amsterdam']),
       ('DNK','Treaty of Kiel',1814,1830,['Oslo','Bergen','Trondheim','Gothenburg','Copenhagen']),
       ('SWE','Norway Leaves the Union',1905,1920,['Oslo','Bergen','Tromsø','Stockholm','Gothenburg','Kiruna'])]
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000); await p.wait_for_timeout(2000)
        for nat,ev,y,later,cities in CASES:
            r = await p.evaluate(f"""(()=>{{localStorage.clear(); newGame('{nat}'); state.year={y}; const k=EVENTS.findIndex(e=>e.t==={ev!r}); state.queue=[k];
              const before=effHexes({later}).length; chooseEvent(k, EVENTS[k].c.findIndex(c=>c.hold)); const S=new Set(effHexes({later}));
              return [before, S.size, {cities!r}.map(n=>{{const c=CITIES.find(x=>x.n===n); return c? n+':'+(S.has(c.h)?'yes':'no') : n+':?'}}).join(' ')]}})()""")
            print(nat, ev, r)
        print(errs); await br.close()
asyncio.run(main())
