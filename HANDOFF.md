# Ages of the World 1700–2060 — handoff (24 Dec 2026): finished, all graphic art redrawn, borders true to history for every year

Start here in a fresh session. This file is the short version; `README.md` has the full history and the build notes.

## What it is

A Civilization-style strategy game of the whole world, 1700–2060, built from real public data (borders, population, GDP, life expectancy, UN projections). Formerly "The Atlantic World"; the repo and tester URL keep the old name.

## Where everything lives

| Thing | Location |
|---|---|
| Repo (public) | `2cmkv64jjh-code/atlantic-world`, branch `main`, at the latest commit |
| Live artifact | https://claude.ai/artifact/MpQkXEPydjtGr2E8GQ48x1 (slug `a8955df8-7c1c-40e5-992e-234b8a6f6afa`), version `1798104374-c623`, 426 of 512 files, about 147 of 256 MiB |
| Tester page (no account needed) | https://2cmkv64jjh-code.github.io/atlantic-world/ — refresh with `sh tools/publish_pages.sh` from `main` (it stamps script and data URLs with content hashes via `tools/stamp_build.py`, so returning players get changes at once) |
| Trailer (Motion artifact) | https://claude.ai/artifact/UyqNaQNhVk4uiTAx1fWci5 (slug `e296348a-cd84-4428-92ee-8e6614e16e62`); content is in its database (`modules/*`, `assets/*`) |
| Long handoff log | Claude Doc `CwThKCEjgde1yhYRGx2UKK` (append-only log of every round) |
| Feedback email (public, in the game) | Forehandg@icloud.com |

A fresh session has no local files: clone the repo first (`add_repo` with push access, then clone to a working folder). The scratch folders from earlier sessions (`/home/claude/gamew`, `/home/claude/world`, `/tmp/*`) will be gone; the map source data can be fetched again with `tools/world/fetch.sh` and Natural Earth 10 m from GitHub.

## Standing way of working

On "continue": pick the next useful improvement, build it, test it, then
1. commit and push `main` (trailer lines: `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` and the session link),
2. `sh tools/publish_pages.sh`,
3. publish changed files to the artifact with `publish_files` (mode `patch`, `base_version` = the latest version),
4. add a dated section to `README.md` and to the long handoff doc.

The owner uses a phone: keep replies short, lead with the result, and say plainly what was not checked.

## Current state

- **Map:** Equal Earth projection, 569 × 286 hexes of 61 km. 37 playable nations, 691 cities, 430 events, 146 great people, 55 battle scenes.
- **Borders (24 Dec; README "Borders for every year"):** a map of its own for every year 1700–2012 (280 different ones) in `borders.json`, made by `python3 tools/world/borders/build.py` from dated rules, one file for each part of the world. To correct a border: change or add a line there (`T(place, 'owner year|owner year…')`, single tiles in `tiles.py`, rebels and short-lived states in `states.py`), run `build.py`, look at `tools/border_audit.py` and `tools/flicker_scan.py`, run `tools/hold_check.py`, then release. Names through time: `STATE_ERA_NAMES` in `world.js`. Land a nation keeps although rebels or occupiers hold it: `rebels` in `NATIONS`, `LAND_OF_YEAR` in `engine.js`. After 2012 borders are held.
- **Graphic art (21–23 Dec, all of it made in code; README section "Graphic art of the whole game" has the file-by-file notes):** 3D map with wandering shores and frontiers, real woods, fields, lakes and a sea with waves; flat map painted by one WebGL 2 shader (`mapgl.js`, fallback `mapart.js`); names of the nations written across their land on both (`names.js`); 80 wonder models; cities at their true size for their year with real rivers, canals, islands, bridges by opening date and landmarks in place (`waters.js`), old quarters in each country's own plaster, brick, roofs and gables, villages, lanes, woods and fields around them (`country.js`), the real hills and mountains out to 165 km (`relief.js`, data `geo/relief/`, made by `tools/world/build_relief.py`), famous sights at their true places in their own years in 314 cities (`marks.js`, `marks2.js`, `marks3.js`, parts in `markkit.js`: tables `SIGHTS*`, models `SIGHT*`, stages `STAGE*`), towers and housing estates by country and decade (`buildTower`, `ESTATE` in cityview.js), walking people dressed for country and year (`folk.js`), the vehicles, beasts and taxis of each country (`streetlife.js`), travellers on the open road, herds, ploughs and tractors in the fields (`fieldAt`), lamps by night, 120 town walls by year (`townwalls.js`), paddle steamers and barges (`ships.js`), the railway on embankments and iron bridges; the old town in the middle of every map (`TOWN`), sea and river at their real distance and width (`SHORE`, `BANK`, `WIDTH`); fifty towns in the manner of the country they belonged to in that year (`AS`), towns that moved (`EARLY`: old Batavia), flat roofs from the Maghreb to Tibet (`flatLand`), farmland instead of sand (`STEPPE`), harbour stores by country; before a town was founded the open country with a camp or village of the people who lived there (`founded.js`: 226 real founding years, `campKind`; `camp` in cityview.js); American, Australian and South African towns of wooden houses in gardens round a small brick centre, with their real high buildings (`NW9`, `FRAME`, `tops9`, `PREWAR`); building heights after 1945 by country (`RISE`); every wonder only in its own town (`nearestTown`); canals and covered streams through 22 towns by year (`TOWNCANALS` in `waters.js`); the trees of each land, cacti and dry bushes (`TREES`, `STREETTREE`, `brush`), forest and tundra towns of the far north without fields (`TAIGA`); tight outskirts of the south (`TIGHT`); high buildings in the style of the year they were built; the best-known sight of every town also on the 3D world map (sizes from `tools/mark_sizes.mjs`); animals, vehicles, ships and aircraft modelled anew; a 3D picture for every event, panel and battle (`stage.js`, kept pictures in `art/`, made by `tools/art.py`); battles as a model of the field (`battle3d.js`); own fonts in `fonts/`.
- **Cities:** all 691 (names change with the era for 106 of them, e.g. Bombay, Leningrad, Edo, Lemberg, Nanking) have real coast, rivers and outline, and all 691 have real streets and real centre buildings.
- **City screen (23 Dec):** the notes show the seven most telling lines, the rest on demand (`hudNotes`, `NRANK`); the eye button or the key H leaves the picture alone (`.cv.bare`); while a city loads the map flies towards it under its name (`veil`), and `geo/core` is only fetched for years from 2000 on; the world map stands still while a city is open (`CityView.active` in `frame`, view3d.js).
- **City view styles:** regional palettes and places of worship (`site.reg`, `site.faith` in `cityview.js`): Mediterranean, northern, North American, Latin American, Islamic, Orthodox, East Asian, South Asian, African; regional palace and playhouse landmarks before about 1870 in East Asia, South Asia and the Islamic world. Every wonder has its own model. The flat battle maps place unit and place names clear of each other and inside the map (`placeLabel`, `unitLabel` in battleview.js); the 3D battle models have a switch back to them. Without WebGL the game runs on its painted 2D map and flat battle maps (`HAS_GL` in view3d.js; 3D button greyed, city walk explains).
- **Real plans:** 145 cities with hand or OSM-traced plans in `PLANS`, plus 276 with dated parks and squares from Wikidata in `geo/plans.json` (sizes approximate). The other 270 have no dated entries on Wikidata.
- **World map:** towns are laid out by region and age (`TSTY` and `updateCities` in view3d.js). The "Capital" tag ends with the state it served (`GOV_END` in view3d.js).
- **Balance (21 Dec):** `python3 tools/balance.py [NATS] [passive,casual,builder,warrior]` plays whole campaigns and prints grade, victories and leftovers; run it after any change to costs, bonuses or legacy. Target on Standard: passive D–C, casual C–B, builder B–S for every nation. Prices follow `plainProd()`; difficulty is `DIFF`, cultural works `CULT`, the first-turn guide `COACH` (all campaign.js). One save per nation. `tools/coach_check.py` plays the guide with real taps.
- **Release check, 16 Dec (all passed, no page errors):** `tools/playtest.py` to 1937 ERRS []; `tools/techpace.py` clean to 2060 for all 37 nations; all 37 nations start and play a turn; all 55 battle scenes open; 24 random cities open across 1720–2050; `tools/anach.mjs` clean; phone first turns (`tools/first_turns_phone.py`) clean. Nations, battles and cities: `PORT=<port> python3 tools/release_check.py` (about 25 minutes, run nothing heavy beside it).
- **Checked again 24 Dec on the final version:** `release_check.py` clean (37 nations, 55 battles, 24 cities, 0 errors); `tools/city_sweep.py` opened all 691 cities, one year each, 0 errors and no faulty line in the panels; 208 dated foundings opened before and after their year; about 700 opening pictures of towns looked at; the guided flight looked at in 38 pictures (`tools/tour_film.py`); `tools/first_turns_phone.py` and `tools/coach_check.py` (phone and computer layout) clean. Run each of these alone: beside another job their clicks run out of time.
- **After the borders (24 Dec):** `release_check.py` clean (37 nations, 55 battles, 24 cities, 0 errors); all seven land choices keep their towns (`hold_check.py`, `hold_check_empires.py`); `tools/balance.py` within its targets for all 37 nations; phone first turns and the first-turn guide clean; a game saved by the version before opens and plays on; the testers' page itself loaded and played for four turns without an error or a missing file. Not repeated: the sweep through all 691 city views (their code did not change).
- **Tools for the pictures:** `tools/city_shots.py` (single views of a city in any year), `tools/town_pictures.py` with `tools/town_sheet.py` (one small picture of many towns, looked at in sheets of 24), `tools/city_sweep.py` (page errors in all cities), `tools/tour_film.py` (the guided flight as pictures).

## How the game loads city data (matters for publishing)

The artifact holds at most 512 files, so per-city build files are packed. After changing any city file run `python3 tools/world/pack_geo.py` from the repo root, then publish the packs.

Every pack is `{"gz": base64 of gzipped JSON}`, unpacked by `fetchGzJson` in `cityview.js` (the artifact holds at most 256 MiB and serves no `.gz` files). The per-city files stay in the repo as sources only.
- `geo/<slug>.json` → packed into `geo/pack.json` (all 691).
- `geo/core/<slug>.json` → 16 packs `geo/core/p0..p15.json`; bucket = sum of the slug's character codes mod 16.
- `geo/streets/<slug>.json` → all 691 cities go into 80 packs `geo/streets/q0..q79.json` with `geo/streets/packidx.json`. Packing is stable: a city keeps its pack, a new city goes to the lightest one, so adding a city changes one pack. No single street files are published.
- Indexes: `geo/index.json` (city name → slug), `geo/streets/index.json`, `geo/core/index.json` (lists of slugs).

New street cities need no new artifact slots: add the slug to `geo/streets/index.json`, repack, then publish only the files `git diff --name-only` shows under `geo/` (usually one `q` pack, `packidx.json`, the indexes and one core pack).

## Status: finished

Every planned item is done. What is left is optional:

1. **Trailer:** all 12 stills retaken on 23 Dec with the final art by `tools/trailer_capture5.py`, the six maps again on 24 Dec with the new borders; the two Paris pictures by `tools/city_shots.py`, whose first lines give the views (upload with `upload_asset`, then write the new `ref`, `w`, `h` into `assets/<name>.webp` of its database). Played through on 23 Dec with the new pictures (`artifact-emulator` skill, with its database exported to a `--db` file and its pictures fetched as uploads): all 7 scenes, 36 s.
2. **Known approximations:** a tile is 61 km wide, so a border can lie that far off; the front lines of 1941–43 are traced at a few dates; the lands of peoples without a state are drawn from few sources and stand still between their dated moves; Wikidata park and square sizes are approximate. Cities have era names (`HISTNAMES` in engine.js); add more there.
3. **Speed:** measured on 23 Dec on the owner's Mac (Apple M5) through the built-in browser of the Claude app, on the testers' page: at 3024 × 1964 pixels the map takes 15–20 ms a picture, a city 19 ms; a city opens in 0.6–1.8 s once its files are there (about 1.2 MB a city, 2.4 MB from 2000 on, and 1 MB once for the first city). Never measured on a real phone. The browser pane runs hidden pages at one picture a second: catch `requestAnimationFrame`, step the frames by hand and end with `readPixels` (README, "First look on a real graphics card"). If a phone is slow: the flat map lowers its resolution by itself while moving, battles fall back to the flat map, `mapart.js` is the plain fallback.
4. **If testers report something,** fix it, then rerun the release check (`tools/release_check.py`, `tools/playtest.py`, `tools/first_turns_phone.py`) and republish. The gallery picture is `thumb.jpg`; retake it after big visual changes.

## Testing recipe

Serve the repo folder (`python3 -m http.server 8766`), then drive it with Playwright and `/usr/bin/google-chrome` using `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. Tools take `PORT`. Long runs (playtest about 20 minutes, techpace 2–5 minutes a nation) go in the background and are polled. Useful page calls: `enterExplore(year)`, `newGame('JPN')`, `CityView.open(CITIES.find(c => c.n === 'Tokyo'), 2020)`, `setYear(y)`, `V3.glide(x, z, dist, ms)` with `projectLL(lon, lat)`.

## Things that tripped earlier sessions

- A commit hook sometimes refuses long shell heredocs as "credentials"; write such content with the file tools instead. It also refuses force-moving branches.
- `publish_files` takes at most 256 files and 64 MiB a call; split large publishes. The artifact as a whole is capped at 256 MiB and refuses `.gz` and other unlisted file types.
- Newer shapely refuses `linemerge` on a single line; `build_streets.py` now handles it.
- `tools/bbrun.py` must match finished extracts by name (fixed); do not go back to matching by computed file name.
- Fragment-shader text in `terrain3d.js` is built when the module loads, before the grid is known: use tokens (`COLS_N`) and replace them in `onBeforeCompile`, not `${COLS}`.
- Cities: what stands far away is drawn in few faces (`flock(hi, lo, …)`, `lite(geometry, cell)`, `THREE.LOD` for bridges) — keep it so when adding things that come in hundreds. `infill`, `footOf`, `WSPOT`, `OLDW`/`OLDR`/`PLOT`/`STOREYS` in cityview.js decide how the middle of a town is filled and coloured.
- Mesh instance limits in `view3d.js` were once sized for the smaller map; if something stops drawing after adding content, check the `InstancedMesh` capacities first.
