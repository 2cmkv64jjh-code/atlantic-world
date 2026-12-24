"""Draws quick PNG previews of the world grid: terrain, and borders for one year. python3 preview.py outdir [year]"""
import sys, os, json, numpy as np
from PIL import Image
OUT = sys.argv[1]; g = json.load(open(OUT + '/grid.json')); C, Rw = g['cols'], g['rows']; N = C * Rw
COL = ['#16314f','#24597e','#3a7db0','#a2ad5c','#bdb764','#4f7a3a','#3d5f42','#2f6b35','#d8c38a','#a7a991','#e6edf2','#8f8a58','#8a8072','#617b5b']
rgb = np.array([[int(h[i:i+2], 16) for i in (1, 3, 5)] for h in COL], np.uint8)
T = np.array([ord(ch) - 97 for ch in g['terrain']]); S = 3
def draw(colors, name):
    im = np.zeros((int(Rw * S * 0.87) + S, C * S + S, 3), np.uint8); im[:] = (10, 20, 34)
    r, c = np.divmod(np.arange(N), C); y = (r * S * 0.87).astype(int); x = (c * S + (r & 1) * S // 2).astype(int)
    for dy in range(S):
        for dx in range(S): im[y + dy, x + dx] = colors
    Image.fromarray(im).save(name)
draw(rgb[T], OUT + '/terrain.png')
if len(sys.argv) > 2:
    b = json.load(open(OUT + '/borders.json')); y = int(sys.argv[2]); own = np.repeat(b['first'][0::2], b['first'][1::2])
    for k, d in zip(b['years'][1:], b['diff']):
        if k > y: break
        at = 0
        for i in range(0, len(d), 3): at += d[i]; own[at:at + d[i + 1]] = d[i + 2]; at += d[i + 1]
    pol = np.full(N, -1); pol[np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'borders/base.npz'))['land']] = own   # (the game turns four coast tiles with a city into land)
    rng = np.random.RandomState(7); pal = rng.randint(60, 235, (len(b['names']) + 1, 3)).astype(np.uint8)
    col = np.where((pol >= 0)[:, None], pal[pol], np.where((T >= 3)[:, None], np.array([70, 70, 70], np.uint8), rgb[T])); draw(col.astype(np.uint8), OUT + f'/polity_{sys.argv[2]}.png')
