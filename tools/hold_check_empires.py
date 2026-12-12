import asyncio
from playwright.async_api import async_playwright
CASES=[('GBR','Revolt in the Thirteen Colonies',1775,1800,['Boston','New York','Philadelphia','Charleston','Quebec City','London','Pittsburgh','Chicago']),
       ('ESP','Loss of the American Empire',1821,1850,['Mexico City','Guadalajara','Guatemala City','Havana','San Antonio','Los Angeles','Madrid']),
       ('FRA','Algerian Independence',1962,1990,['Algiers','Oran','Constantine','Tunis','Paris'])]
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
