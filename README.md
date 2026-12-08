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
| `vendor/` | three.js (MIT licence in `vendor/THREE_LICENSE.txt`) |
| `tools/` | Headless play-test scripts (Playwright + Chrome) |

## Real city plans

35 cities have hand-entered plans in `cityview.js` (`PLANS`): parks, boulevards, canals, rings and walls,
each with the year it appeared (`since`) and, where relevant, disappeared (`until`).
Coordinates are entered by hand from the real street plans, so they are approximate.
Buildings themselves are generated from population, era and region, not surveyed.

## Tests

With the game served on port 8765:

```sh
python3 tools/playtest.py http://localhost:8765/index.html GBR out/   # full campaign, screenshots, error report
python3 tools/citycheck.py "Lisbon,Milan" 1750,1900,2020 out/ shots    # open cities in given years
python3 tools/endcheck.py                                              # final-turn and turn-counter check
```

## Still to come

- The Python scripts that built `grid.json`, `series.json` and `geo/`
- Real streets from OpenStreetMap, once the map-data sites are reachable
- A lighter mode for phones
