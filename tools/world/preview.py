"""Draws quick PNG previews of the world grid: terrain, and borders for one year. python3 preview.py outdir [year]"""
import sys, json, numpy as np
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
    s = g['years'].index(int(sys.argv[2])); a = g['polity'][s]; pol = np.empty(N, int); k = 0
    for i in range(0, len(a), 2): pol[k:k + a[i + 1]] = a[i]; k += a[i + 1]
    rng = np.random.RandomState(7); pal = rng.randint(60, 235, (len(g['pnames']) + 1, 3)).astype(np.uint8)
    col = np.where((pol >= 0)[:, None], pal[pol], np.where((T >= 3)[:, None], np.array([70, 70, 70], np.uint8), rgb[T])); draw(col.astype(np.uint8), OUT + f'/polity_{sys.argv[2]}.png')
