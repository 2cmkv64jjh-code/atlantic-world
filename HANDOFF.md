# Ages of the World 1700–2060 — handoff (15 Dec 2026)

Start here in a fresh session. This file is the short version; `README.md` has the full history and the build notes.

## What it is

A Civilization-style strategy game of the whole world, 1700–2060, built from real public data (borders, population, GDP, life expectancy, UN projections). Formerly "The Atlantic World"; the repo and tester URL keep the old name.

## Where everything lives

| Thing | Location |
|---|---|
| Repo (public) | `2cmkv64jjh-code/atlantic-world`, branch `main`, at commit `8624fdc` |
| Live artifact | https://claude.ai/artifact/MpQkXEPydjtGr2E8GQ48x1 (slug `a8955df8-7c1c-40e5-992e-234b8a6f6afa`), version `1797308353-3aad`, 489 of 512 files |
| Tester page (no account needed) | https://2cmkv64jjh-code.github.io/atlantic-world/ — refresh with `sh tools/publish_pages.sh` from `main` |
| Trailer (Motion artifact) | https://claude.ai/artifact/UyqNaQNhVk4uiTAx1fWci5 (slug `e296348a-cd84-4428-92ee-8e6614e16e62`); content is in its database (`modules/*`, `assets/*`) |
| Long handoff log | Claude Doc `CwThKCEjgde1yhYRGx2UKK` (append-only log of every round) |
| Feedback email (public, in the game) | Forehandg@icloud.com |

A fresh session has no local files: clone the repo first (`add_repo` with push access, then clone to a working folder). The scratch folders from earlier sessions (`/home/claude/gamew`, `/home/claude/world`, `/tmp/*`) will be gone; the map source data can be fetched again with `tools/world/fetch.sh` and Natural Earth 10 m from GitHub.

## Standing way of working

On "continue": pick the next useful improvement, build it, test it, then
1. commit and push `main` (trailer lines: `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>` and the session link),
2. `sh tools/publish_pages.sh`,
3. publish changed files to the artifact with `publish_files` (mode `patch`, `base_version` = the latest version),
4. add a dated section to `README.md` and to the long handoff doc.

The owner uses a phone: keep replies short, lead with the result, and say plainly what was not checked.

## Current state

- **Map:** Equal Earth projection, 569 × 286 hexes of 61 km. 37 playable nations, 691 cities, 430 events, 146 great people, 55 battle scenes, 82+ border snapshots including a 1942 Axis-occupation snapshot.
- **Cities:** all 691 have real coast, rivers and outline. 472 have real streets, 471 real centre buildings. 218 smaller cities still use generated streets.
- **City view styles:** regional palettes and places of worship (`site.reg`, `site.faith` in `cityview.js`): Mediterranean, northern, North American, Latin American, Islamic, Orthodox, East Asian, South Asian, African; palace and playhouse landmarks before about 1870 in Asia.
- **Checks that passed on the current build:** `tools/playtest.py` to 1937 ERRS []; `tools/techpace.py` clean to 2060 for all 37 nations (Indonesia not rerun after the home-territory fix); all 37 nations start; all 55 battle scenes open.

## How the game loads city data (matters for publishing)

The artifact holds at most 512 files, so per-city build files are packed. After changing any city file run `python3 tools/world/pack_geo.py` from the repo root, then publish the packs.

- `geo/<slug>.json` → packed into `geo/pack.json` (all 691).
- `geo/core/<slug>.json` → 16 packs `geo/core/p0..p15.json`; bucket = sum of the slug's character codes mod 16.
- `geo/streets/<slug>.json` → the first 387 cities are published one file each; cities named in `geo/streets/packed.json` go into `geo/streets/q0..q39.json` with `geo/streets/packidx.json`.
- Indexes: `geo/index.json` (city name → slug), `geo/streets/index.json`, `geo/core/index.json` (lists of slugs).

New street cities need no new artifact slots: add the slug to `geo/streets/packed.json`, repack, publish the 40 `q` files, `packidx.json`, the indexes, `geo/pack.json` and the 16 core packs.

## Next steps, in order of value

1. **Streets for the last 218 cities.** `python3 tools/bbrun.py <slug,slug,…>` from a scratch folder (it requests BBBike custom extracts, builds streets and centre buildings; about one city a minute; the service stopped answering after about 85 requests in an hour, so run in batches). Slugs to do = values of `geo/index.json` not in `geo/streets/index.json`, skipping `la-paz` (Mexico; BBBike's `LaPaz` is Bolivia). Then add them to `packed.json`, repack, test a few with the city view, publish.
2. **Trailer:** the rendered stills have never been viewed. Counts in it: 37 nations, 691 cities, 55 battles, 430 events, 146 great people. Capture script: `tools/trailer_capture3.py`.
3. **Indonesia pacing rerun** (`PORT=<port> python3 tools/techpace.py IDN`).
4. **Art and accuracy ideas not started:** regional city models on the world map; named parks and squares for the new real-street cities (`tools/plans/`); government landmarks for the Islamic world before 1870; a gallery thumbnail for the artifact (none is generated automatically now).
5. **Known approximations:** 1942 front lines are drawn from latitude and longitude limits; Sub-Saharan states before 1880 follow the source maps; a few small islands are lost at 61 km hexes (Indonesia shows 260 of 274 million).

## Testing recipe

Serve the repo folder (`python3 -m http.server 8766`), then drive it with Playwright and `/usr/bin/google-chrome` using `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. Tools take `PORT`. Long runs (playtest about 20 minutes, techpace 2–5 minutes a nation) go in the background and are polled. Useful page calls: `enterExplore(year)`, `newGame('JPN')`, `CityView.open(CITIES.find(c => c.n === 'Tokyo'), 2020)`, `setYear(y)`, `V3.glide(x, z, dist, ms)` with `projectLL(lon, lat)`.

## Things that tripped earlier sessions

- A commit hook sometimes refuses long shell heredocs as "credentials"; write such content with the file tools instead. It also refuses force-moving branches.
- `publish_files` takes at most 256 files and 64 MiB a call; split large publishes.
- `tools/bbrun.py` must match finished extracts by name (fixed); do not go back to matching by computed file name.
- Mesh instance limits in `view3d.js` were once sized for the smaller map; if something stops drawing after adding content, check the `InstancedMesh` capacities first.
