import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p = await br.new_page(); await p.goto(f'http://localhost:{__import__("os").environ.get("PORT", "8765")}/index.html'); await p.wait_for_function("typeof CITIES!=='undefined' && typeof newGame==='function'", timeout=120000)
        r = await p.evaluate("""(()=>{ const Y=[1700,1750,1800,1850,1900,1950,2000,2025,2060], jumps=[], drops=[], sea=[], cty=[], dup=[];
          for (const c of CITIES) { const v=c.p;
            for (let k=1;k<v.length;k++){ const a=v[k-1], b=v[k];
              if (a>=5 && b/a>40) jumps.push(`${c.n} ${Y[k-1]}→${Y[k]}: ${a}→${b}`);
              if (a>=20 && b/a<0.45 && !(Y[k]>2025)) drops.push(`${c.n} ${Y[k-1]}→${Y[k]}: ${a}→${b}`);
              if (k>=7 && a>0 && b/a>1.9) jumps.push(`${c.n} ${Y[k-1]}→${Y[k]} (projection): ${a}→${b}`);
              if (k>=7 && a>50 && b/a<0.55) drops.push(`${c.n} ${Y[k-1]}→${Y[k]} (projection): ${a}→${b}`); }
            if (!isLand(c.h)) sea.push(c.n);
          }
          const seen={}; for (const c of CITIES){ if(seen[c.h]) dup.push(seen[c.h]+'/'+c.n); else seen[c.h]=c.n; }
          // owner at 2025 vs the country the city data says
          for (const c of CITIES){ const o=CTAB[CTY[c.h]]; if (c.c && o && o!==c.c) cty.push(c.n+':'+c.c+'→'+o); }
          return {jumps, drops, sea, dup, cty}; })()""")
        for k,v in r.items(): print(k, len(v)); [print('  ',x) for x in v[:40]]
        await br.close()
asyncio.run(main())
