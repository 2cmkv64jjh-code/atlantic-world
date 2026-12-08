# The Atlantic World 1700–2060

A Civilization-style strategy game of North America and Europe, built from real public data:
borders, population, GDP and life expectancy follow real history from 1700, then UN projections to 2060.
Your choices bend that timeline.

## Play

It is a static web page with no build step. Serve the folder and open `index.html`:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

Opening `index.html` straight from disk won't work, because the game loads its data with `fetch`.
It is tuned for desktop browsers for now.

## What's in it

| File | What it does |
| --- | --- |
| `index.html` | Page, styles and HUD |
| `content.js` | Nations, technologies, civics, wonders, events, City Works |
| `engine.js` | Data loading, hex map, city population, polity stats |
| `campaign.js` | Turns, research, events, new-age cards, City Works, scoring |
| `diplomacy.js` | War, land purchase, trade, alliances, rival AI |
| `view3d.js` | 3D map view (three.js) |
| `cityview.js` | 3D city view: real geography, real street plans (`PLANS`), era styling |
| `grid.json`, `series.json` | Hex grid and the historical/projected data series |
| `geo/*.json` | Real coastlines, rivers, lakes, built-up area and roads for 145 cities |
| `geo/streets/*.json` | Real city blocks, parks, main streets and building heights for 144 cities, from OpenStreetMap |
| `vendor/` | three.js (MIT licence in `vendor/THREE_LICENSE.txt`) |
| `tools/` | Street-data builder (`build_streets.py`, `batch.py`) and headless play-test scripts |

## Real city plans

35 cities have hand-entered plans in `cityview.js` (`PLANS`): parks, boulevards, canals, rings and walls,
each with the year it appeared (`since`) and, where relevant, disappeared (`until`).
Coordinates are entered by hand from the real street plans, so they are approximate.
Buildings themselves are generated from population, era and region, not surveyed.

## Real streets

144 of the 145 cities are drawn on today's real street plan (Atlanta's extract fails at BBBike). `tools/build_streets.py` reads a city's OpenStreetMap
extract, finds the blocks enclosed by streets, flags parks, and stores each block as a rotated rectangle
(metres from the city centre). The city view maps them through its fisheye projection, uses small blocks
where they are big enough to draw and the enclosing main-street block where they are not, and places its
generated buildings on them. If a city's real blocks would cover far less ground than the generated grid, the view falls back to the grid. In earlier years the plan is trimmed to the city's size that year.

```sh
pip install osmium shapely
python3 tools/batch.py              # every covered city (downloads BBBike extracts, ~20 s each)
python3 tools/batch.py "Paris,Rome" # just these
# cities BBBike has no ready file for: request custom extracts (email 'nobody'), then build them
cd tools && python3 bbrun.py rome,milan   # slugs from geo/index.json
python3 fixup.py venice --foot           # rebuild one city; --foot counts footpaths as streets (Venice)
```

From 1995 on, cities with enough mapped heights also get their real skyline: OSM `height` and
`building:levels` give each block its typical height, and blocks whose tallest building is 90 m or more
get a tower at that building's real height, appearing only from its completion year where that is
tagged. Towers, masts, chimneys, monuments and religious buildings are left out (the game draws its own
landmarks), and no real tower is drawn where a world wonder already stands. Before 1995 the generated
skyline is kept, but real towers whose completion year is known (from 1885 on) join it once built, so
New York in 1930 or Moscow in 1960 shows its real early skyscrapers. Real towers finished before 1960
are drawn in the masonry setback style.

## Then & Now

The ⇆ button in the city view shows the same city in two years side by side with a draggable divider
(default: the city's first year against the current one). Both pictures use the later year's projection,
so streets and the river line up and the city's growth shows as spread. Esc closes it.

## Phones

On narrow or touch screens the city view switches to a lighter mode: smaller render resolution, no
antialiasing or glow, smaller shadow map, and a compact toolbar where the city card (ⓘ) and settings (⚙)
open on demand. On desktop the toolbar labels collapse to icons below 1350 px.

Street data © OpenStreetMap contributors, available under the Open Database License (ODbL);
extracts from BBBike. The files in `geo/streets/` are a derived database under the ODbL.

## Tests

With the game served on port 8765:

```sh
python3 tools/playtest.py http://localhost:8765/index.html GBR out/   # full campaign, screenshots, error report
python3 tools/citycheck.py "Lisbon,Milan" 1750,1900,2020 out/ shots    # open cities in given years
python3 tools/endcheck.py                                              # final-turn and turn-counter check
python3 tools/notes.py "New York:1930,Moscow:1960" out/sky             # skyline notes (+ screenshots)
python3 tools/cmptest.py                                               # Then & Now comparison
python3 tools/phone.py                                                 # phone layout at 390×844
```

## Still to come

- The Python scripts that built `grid.json`, `series.json` and `geo/`
- Real streets for Atlanta
