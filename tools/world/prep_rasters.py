"""Turns the raw elevation and climate sources into numpy grids for build_grid.py.
  elevation: ETOPO1 at 10 arc-minutes (fatiando-data/earth-topography-10arcmin, raw/etopo1.gdf.xz)
  climate:   Koeppen-Geiger observed 1976-2000 shapefile (Rubel & Kottek 2010, mirrored in twei55/koeppen-geiger)
Usage: python3 prep_rasters.py /home/claude/world/src /home/claude/world/work"""
import sys, lzma, numpy as np, shapefile, glob, os
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
vals = []
with lzma.open(SRC + '/topo/raw/etopo1.gdf.xz', 'rt') as f:
    for line in f:
        if line.startswith('end_of_head'): break
    a = np.loadtxt(f, usecols=2, dtype=np.float32)
a = a.reshape(1081, 2161)  # rows from 90N down, cols from 180W
np.save(OUT + '/elev.npy', a.astype(np.int16)); print('elev', a.shape, a.min(), a.max())
shp = glob.glob(SRC + '/kgd/koeppen-geiger/observed_1976_2000/*.shp')[0]
r = shapefile.Reader(shp); print(r.fields, len(r))
kg = np.zeros((360, 720), np.uint8)  # 0.5 degree cells, row 0 = 90N..89.5N
for sr in r.iterShapeRecords():
    code = int(sr.record['GRIDCODE'])  # 11 Af 12 Am 13 As 14 Aw 21 BWk 22 BWh 26 BSk 27 BSh 31-33 Cf 34-36 Cs 37-39 Cw 41-44 Df 45-48 Ds 49-52 Dw 61 EF 62 ET
    pts = sr.shape.points; parts = list(sr.shape.parts) + [len(pts)]
    for k in range(len(parts) - 1):
        ring = np.array(pts[parts[k]:parts[k + 1]])
        x0, x1, y0, y1 = ring[:, 0].min(), ring[:, 0].max(), ring[:, 1].min(), ring[:, 1].max()
        # polygons are unions of half-degree cells: fill by even-odd test at cell centres
        cs = np.arange(int(np.floor((x0 + 180) * 2)), int(np.ceil((x1 + 180) * 2)))
        rs = np.arange(int(np.floor((90 - y1) * 2)), int(np.ceil((90 - y0) * 2)))
        if not len(cs) or not len(rs): continue
        cx, cy = np.meshgrid(-180 + (cs + 0.5) / 2, 90 - (rs + 0.5) / 2)
        inside = np.zeros(cx.shape, bool); xs, ys = ring[:, 0], ring[:, 1]
        for i in range(len(xs) - 1):
            xa, ya, xb, yb = xs[i], ys[i], xs[i + 1], ys[i + 1]
            if ya == yb: continue
            cond = ((ya > cy) != (yb > cy)) & (cx < (xb - xa) * (cy - ya) / (yb - ya) + xa)
            inside ^= cond
        sub = kg[np.ix_(rs.clip(0, 359), cs.clip(0, 719))]; sub[inside] = code; kg[np.ix_(rs.clip(0, 359), cs.clip(0, 719))] = sub
np.save(OUT + '/koppen.npy', kg); print('koppen codes', np.unique(kg, return_counts=True))
