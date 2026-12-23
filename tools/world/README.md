# World build

Rebuilds the map for the whole world. Run in this order:

1. Fetch sources into `/home/claude/world/src` (see `fetch.sh`).
2. `python3 prep_rasters.py /home/claude/world/src /home/claude/world/work` : elevation and climate grids.
3. Keep the last Atlantic `grid.json` and `series.json` as `work/grid_atlantic.json` and `work/series_atlantic.json`
   (they tell the builder how the old map named each polity, and hold the city list).
4. `python3 build_grid.py /home/claude/world/out` : writes `grid.json`, `series.json`, `unmapped_polities.json`.
5. `python3 preview.py /home/claude/world/out 1700` : PNG previews of terrain and borders.

Projection: Equal Earth, sphere R = 6371.0072 km, central meridian 11 E (cut at 169 W, the Bering Strait).
Grid: 569 x 286 hexes, R = 35 km, latitudes 84 N to 56.5 S. `wgeo.py` and `engine.js` (`eeFwd`, `eeInv`) must agree.

## Hills round the cities
`python3 build_relief.py WORK` downloads the elevation tiles of every city (about 1.4 GB, 15 minutes; needs numpy, scipy, Pillow) and
`python3 build_relief.py WORK --pack` writes `geo/relief/h0–15.json`. With city slugs after WORK only those are built again.
