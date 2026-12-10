import asyncio, json
from playwright.async_api import async_playwright
CHECKS = [
 ('Cologne',[1790,1800,1816,1871,1950]),('Nice',[1800,1830,1861,1880]),('Strasbourg',[1800,1872,1919,1941,1946]),
 ('Venice',[1790,1800,1816,1867]),('Rome',[1800,1816,1860,1871]),('Mexico City',[1790,1822,1840]),('San Antonio',[1790,1822,1837,1846,1862,1866]),
 ('San Francisco',[1790,1822,1849]),('Anchorage',[1800,1868]),('Helsinki',[1790,1810,1918]),('Oslo',[1790,1815,1906]),('Athens',[1800,1831]),
 ('Warsaw',[1790,1796,1808,1816,1919,1940,1946]),('Dublin',[1800,1923]),('Reykjavik',[1900,1945]),('Sevastopol',[1780,1784,1992,2015]),
 ('Sarajevo',[1870,1879,1919,1993]),('Bucharest',[1850,1862,1879]),('Belgrade',[1810,1830,1879,1919]),('New Orleans',[1790,1801,1804]),
 ('Miami',[1770,1790,1822]),('Quebec',[1750,1764]),('Havana',[1890,1899,1903]),('Prague',[1900,1919,1940,1946,1993]),('Vienna',[1939,1946,1956]),
 ('Budapest',[1700,1720,1868,1919]),('Lviv',[1780,1919,1940,1946]),('Königsberg',[1900,1946]),('Gdańsk',[1790,1794,1808,1816,1921,1946]),
 ('Tallinn',[1700,1722,1919,1941,1992]),('Riga',[1700,1722,1919,1992]),('Vilnius',[1790,1796,1921,1940,1992]),('Kyiv',[1919,1992]),
 ('Algiers',[1820,1831]),('Montreal',[1750,1764]),('Halifax',[1700,1714]),('Gibraltar',[1700,1705,1714]),('Minorca',[1760,1803]),('Mahón',[1760,1803]),
 ('Corsica',[1760,1770]),('Ajaccio',[1760,1770]),('Trieste',[1900,1921,1955]),('Fiume',[1900,1925]),('Rijeka',[1900,1925,1946]),('Bratislava',[1900,1920,1993]),('Ljubljana',[1900,1920,1992]),('Zagreb',[1900,1920,1992]),('Chisinau',[1800,1813,1919,1941,1992]),
 ('Hamburg',[1800,1812,1816,1872]),('Hanover',[1800,1830,1867]),('Munich',[1800,1872]),('Dresden',[1800,1872,1950]),('Berlin',[1950,1991]),
]
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        p = await br.new_page(); await p.goto('http://localhost:8765/index.html'); await p.wait_for_function("typeof CITIES!=='undefined'", timeout=120000)
        r = await p.evaluate("(C)=>C.map(([n,ys])=>{const c=CITIES.find(x=>x.n===n); if(!c) return n+': (no city)'; return n+': '+ys.map(y=>y+' '+pdisplay(polAt(snapIndex(y),c.h),y)+' [s'+G.years[snapIndex(y)]+']').join(' | ')})", CHECKS)
        print('\n'.join(r)); await br.close()
asyncio.run(main())
