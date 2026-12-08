"""Ask BBBike (extract.bbbike.org) for a custom OSM extract around a game city (email 'nobody'; results appear on download.bbbike.org/osm/extract/)."""
import json, math, re, subprocess, sys, urllib.parse
GAME = __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..')
def box(slug):
    g = json.load(open(f'{GAME}/geo/{slug}.json'))
    rc = min(g['W'] * 0.95, g['R'] * 1.6) * 1.03
    kx, ky = math.cos(math.radians(g['lat'])) * 111320, 110540
    return g['lon'] - rc / kx, g['lat'] - rc / ky, g['lon'] + rc / kx, g['lat'] + rc / ky, (2 * rc / 1000) ** 2
def submit(slug):
    w, s, e, n, km2 = box(slug)
    q = dict(sw_lng=round(w, 4), sw_lat=round(s, 4), ne_lng=round(e, 4), ne_lat=round(n, 4), format='osm.pbf', city=f'AtlanticWorld-{slug}',
             email='nobody', pg=0, coords='', oi=0, layers='', lang='en', submit='extract')
    q['as'] = round(km2)
    r = subprocess.run(['curl', '-sS', '-m', '60', 'https://extract.bbbike.org/?' + urllib.parse.urlencode(q)], capture_output=True, text=True)
    t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', r.stdout))
    return t
if __name__ == '__main__':
    for slug in sys.argv[1].split(','):
        t = submit(slug); i = t.find('Map data'); print(slug, '|', t[t.find('-->') + 3:i][:500].strip(), flush=True)

def fname(slug):
    w, s, e, n, _ = box(slug)
    return f'planet_{w:.3f},{s:.3f}_{e:.3f},{n:.3f}.osm.pbf'
def ready():
    r = subprocess.run(['curl', '-sS', '-m', '60', 'https://download2.bbbike.org/osm/extract/'], capture_output=True, text=True)
    return set(re.findall(r'/osm/extract/(planet_[^"]+\.osm\.pbf)', r.stdout))

def ready_by_name():
    """extract name -> newest download path, read from the status table rows"""
    r = subprocess.run(['curl', '-sS', '-m', '60', 'https://download2.bbbike.org/osm/extract/'], capture_output=True, text=True)
    out = {}
    for row in r.stdout.split('<tr>'):
        m = re.search(r'title="(AtlanticWorld-[^"]+)"', row); h = re.search(r'href="(/osm/extract/[^"]+\.osm\.pbf)"', row)
        if m and h and m.group(1) not in out: out[m.group(1)] = h.group(1)
    return out
