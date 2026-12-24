**Play it (no account needed):** https://2cmkv64jjh-code.github.io/atlantic-world/

# Ages of the World 1700–2060

(Formerly "The Atlantic World". The repository keeps its old name so existing links still work.)

A Civilization-style strategy game of the whole world, built from real public data:
borders, population, GDP and life expectancy follow real history from 1700, then UN projections to 2060.
Your choices bend that timeline.

## Play

It is a static web page with no build step. Serve the folder and open `index.html`:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

Opening `index.html` straight from disk won't work, because the game loads its data with `fetch`.
It runs in desktop and phone browsers; without WebGL it falls back to painted flat maps.

## What's in it

| File | What it does |
| --- | --- |
| `index.html` | Page, styles and HUD |
| `content.js`, `world.js`, `worldcontent.js` | Nations, cities, technologies, civics, wonders, events, City Works, rulers, great people, railways and lanes |
| `turningpoints.js` | 133 more dated events, so that every playable nation meets the turning points of its own history |
| `relations.js` | How the states stood to each other, by date: where the attitudes in the Diplomacy panel come from |
| `history.js`, `battles1.js`, `battles2.js`, `worldbattles.js` | 55 battles and 64 canals |
| `engine.js` | Data loading, hex map, city population, polity stats |
| `campaign.js` | Turns, research, events, new-age cards, City Works, scoring |
| `diplomacy.js` | War, land purchase, trade, alliances, rival AI |
| `view3d.js` | 3D map view (three.js) |
| `cityview.js` | 3D city view: real geography, real street plans (`PLANS`), era styling |
| `grid.json`, `series.json` | Hex grid and the historical/projected data series |
| `borders.json` | Who held every land tile in every year from 1700 to 2026 (made by `tools/world/borders`) |
| `people.json` | How many people lived in a country and in which of its regions, where censuses tell (made by `tools/world/people`) |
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

The ▶ Time-lapse button in Then & Now renders the city every 5–25 years between the two years, all in
the later year's projection, and plays them as a crossfading film with a scrubber and a caption of what
was built between frames.

## Street level

The 🚶 street view stands at eye level on a real main street near the centre. It skips motorways,
streets over water (bridges) and spots where a ray test finds a building in the way. Along the streets:

- lamp posts by lighting era (oil lanterns, gas lamps, electric globes, modern steel poles)
- market stalls, pumps and barrels before about 1860
- post boxes where the colours are documented: British pillar boxes from 1853 (green 1859–74, red after),
  Irish green after 1922, Canadian red, and US boxes from 1858 (green, olive drab after WWI,
  red-white-blue 1955–71, blue after)
- advertising columns (Berlin from 1855, Paris's Morris columns from 1868, other countries later)
- London's red K2 phone kiosks from 1926, phone booths elsewhere 1950–2010
- newspaper kiosks (1860–1990), bus shelters (from 1950), bike-share docks (from 2010, large cities),
  café terraces (France, Italy, Spain and others, from 1880) and benches (from 1850)

## More real plans

All 145 cities have real plans: named parks, squares, boulevards and canals that appear in the
year they were made.

- 35 were entered by hand, and 10 more (Prague, Warsaw, Munich, Hamburg, Cairo, Oslo, Helsinki, Ottawa,
  Vancouver, Kyiv) take their shapes from OpenStreetMap by name (`tools/plan_from_osm.py`) and their
  years from published histories.
- The other 98 come from a pipeline in `tools/plans/`:
  1. `wdq.py` / `wdq2.py` ask Wikidata for parks, gardens, squares, streets and canals within 6–8 km of
     each centre that carry a founding or opening date.
  2. `wdrun2.py` + `geom_wd.py` find each item in the city's OSM extract by its `wikidata` tag (or exact
     name) and turn it into a park outline or a street centreline.
  3. `wd_assemble.py` keeps up to 9 per city, most-linked first, drops zoos, museums, bridges and the like,
     and applies `fixes.json` (Wikidata dates that record a renaming, e.g. Bordeaux's boulevards in 1987).
  4. `hand.py` adds researched features for cities Wikidata covers thinly (e.g. Buffalo's 1804 Ellicott
     plan and Olmsted's Delaware Park, Kadriorg 1718, Al-Rashid Street 1916); `ca: 1` marks years known
     only roughly. `final_plans.py` merges both.
- Alexandria uses a wider OSM search (the Corniche is tagged "Al Geish Road"); Port-au-Prince was
  recentred on its real downtown (the old centre sat 6 km inland) and shows the Champ de Mars squares.
  Atlanta's two parks are placed from coordinates, as its OSM extract is empty.
- `node tools/plan_sanity.mjs` flags oversized parks, features outside the city and future years.

## Real buildings in city centres

From 2000 on, the centre of 143 cities (up to 1 km, or 40% of the city radius) shows today's real
buildings instead of generated ones: 280,000 OpenStreetMap footprints, about 40% at their mapped height
(`height`, `building:levels`, or the tallest `building:part`); the rest take the centre's median height.
Churches and mosques are drawn in stone, offices and anything over 50 m in glass, other buildings in the
region's wall colours with its roof colours (zinc in Paris and Brussels). Footprints on water, on landmark
or district sites, near world wonders or in open squares are left out. Built by `tools/build_core.py`
(`tools/core_run.py` for all cities) into `geo/core/<city>.json`; each city loads only its own file
(13 MB in all). Atlanta has none: BBBike returns an empty extract for it, and Geofabrik refuses the
connection from the build machine.

## Research pace

Each technology costs the science the leading nation produced between its real date and the previous
tech's, so the frontier nation reaches techs on their real dates. Followers get a catch-up discount for
every year a tech has existed: 4.5% a year for techs before 1900, rising to 25% a year for techs from
2000 on (modern inventions spread fast). Researching ahead of history costs 8% more per year early.
`python3 tools/techpace.py FRA,USA,MEX` plays fast campaigns and prints when key techs arrive; with
this tuning the USA gets the web in 1991 and smartphones in 2006, France and Britain trail by 5–8 years,
and Mexico and the Ottoman Empire/Turkey trail by more, as they did historically.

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
python3 tools/lapsetest.py Chicago 2020 1850 out/lapse                 # time-lapse: frames, scrub, back
python3 tools/look.py "Paris:1890,London:1950" out/look                # aerial + street-level screenshots
```

## Still to come

- The Python scripts that built `grid.json`, `series.json` and `geo/`
- Real streets for Atlanta

## History audit (December 2026)
Every technology, wonder and event date was checked against its prerequisites (`tools/anach` scan: nothing may need a technology invented after it).
- The Encyclopédie (1751) no longer needs the marine chronometer (1761); the Crystal Palace (1851) needs railways, not the Bessemer process (1856).
- STEP (2040) and the Lunar Base Camp (2045) now need solid-state batteries and robotics, which exist by then, instead of fusion (2050) and orbital industry (2055).
- Mobile telephony moved from 1983 to 1981 (Tokyo 1979, Nordic NMT 1981, US AMPS 1983).
- The 1973 EEC card now says what happened that year: Britain, Denmark and Ireland joined on 1 January.
- 20 new national turning points, so every nation gets its own history, not just the great powers: Poltava (Sweden, 1709), the First Partition of Poland (1772), the Batavian Republic (1795), Brazil's independence (Portugal, 1822), the Belgian Revolution (1830), the Tanzimat (1839), the French Intervention in Mexico (1862), the Turkish Republic (1923), the Statute of Westminster (1931), Mexico's oil expropriation (1938), the Cuban Missile Crisis and Algerian independence (1962), the Civil Rights Act (1964), May 1968, the Carnation Revolution (1974), Franco's death (1975), Solidarity (1980), the Quebec referendum (1995), the euro (1999) and September 11 (2001). They are appended to the event list so saved games keep working; the game now orders events by year wherever it shows them.
- 20 new wonders, so every nation has landmarks of its own (49 in all; culture victory needs 8): the Winter Palace (1762), Royal Palace of Madrid (1764), Mexico City's Metropolitan Cathedral (1813), Göta Canal (1832), Dolmabahçe Palace (1856), Vienna State Opera (1869), Maria Pia Bridge (1877), Cologne Cathedral (1880), Canadian Pacific Railway (1885), Trans-Siberian Railway (1916), Afsluitdijk (1932), Palacio de Bellas Artes (1934), Moscow Metro (1935), St. Lawrence Seaway (1959), 25 de Abril Bridge (1966), Bosphorus Bridge (1973), CN Tower (1976), Guggenheim Bilbao and the Delta Works (1997) and the Øresund Bridge (2000). Each one that stands in a city has its own 3D model there. ITER now follows its 2024 schedule: research operations in 2034, deuterium–tritium fusion from 2039.
- Technology diffusion: a technology the world has known for more than 8 years gets 15% cheaper each further year. Before this, smaller nations fell ever further behind (Portugal reached the web in 2055); now followers trail the leaders by roughly 10–20 years, as Sweden, Mexico and Portugal did.

## Real rulers
`rulers.js` lists every real head of state, and the head of government where that office held real power, for all 13 playable nations from 1700 (or their founding) to 2026: 15 British monarchs and every Prime Minister since Walpole, the French kings, emperors and presidents, the Spanish, Portuguese, Swedish, Dutch and Prussian monarchs, the Habsburgs, the tsars and Soviet leaders, the Ottoman sultans and Turkish presidents, every US and Mexican president and every Canadian Prime Minister. Changes late in a year count from the next year (start years may be fractional). Click a country on the map to see who governed it that year; in a campaign, the nation panel shows who ruled your country in real history. Periods with no single leader (the stadtholderless Dutch Republic, Austria between the wars, Mexico's 1830s–50s turmoil, shown as Santa Anna's era) are named or left blank rather than guessed.

## Two new nations: Savoy → Italy and Denmark–Norway (15 playable)
- **Savoy → Italy** (from 1700, Hard): the Alpine duchy becomes the Kingdom of Sardinia (1720) and unites Italy (1861). Its borders follow the Kingdom of Italy from 1861. Sicily is removed from pre-1861 Savoy because the source map wrongly gives it to Savoy.
- **Denmark–Norway** (from 1700, Normal): it loses Norway in 1814 and Schleswig-Holstein in 1864. Copenhagen's coarse map hex had been given to Sweden; it is now Danish. Switzerland, missing from the source map's 1994–2010 snapshots, keeps its 1960 borders there.
- 12 new events: King of Sardinia (1720), Denmark's peasants freed (1788), the bombardment of Copenhagen (1807), the Treaty of Kiel (1814), the June Constitution (1849), the war with Austria (1859), the Kingdom of Italy (1861), the Second Schleswig War (1864), Rome becomes the capital (1870), the March on Rome (1922), the German invasion (1940) and the 1946 referendum.
- 5 new wonders with city models: Amalienborg (1760), Galleria Vittorio Emanuele II (1877), Mole Antonelliana (1889), the Vittoriano (1911) and the Great Belt Fixed Link (1998).
- Real rulers for both: the Savoy kings, Italian presidents and prime ministers (Cavour, Mussolini, and every post-war PM), the Danish kings and Danish prime ministers since 1924. The Italian and Danish prime ministers and presidents were cross-checked with Wikidata (`tools/rulers_check2.js`): no differences.

## Great people, event art and a cleaner screen (Dec 2026)
- **77 great people** arrive in your nation in the year of their best-known work: Newton (1704), Linnaeus (1735), Mozart (1786), Lavoisier (1789), Ørsted (1820), Darwin (1859), Mendeleev (1869), Edison (1879), Curie (1903), Einstein (1915), Banting (1922), Kahlo (1939), Salk (1955) and many more, 3 to 9 per nation. Each is a scientist, artist, engineer, healer or thinker, and you choose how to use them (fund their research or found an academy, celebrate the work or commission a national piece, and so on). They appear on a gold medal card with their initials and their field's emblem (no portraits), and the nation panel lists the ones you have met. Each one gets a bronze statue on the government square of your capital in the 3D city view. Data in `greatpeople.js`.
- **Event cards** carry an ornament coloured by kind: red for conflict, orange for disaster, blue for social change, green for diplomacy, gold for other turning points.
- **The Crystal Palace** now moves from Hyde Park to Sydenham in 1854 and disappears after the 1936 fire (wonders can have `site` moves and an `until` year).
- **Screen fixes:** a dark gradient behind the top bar keeps the stats readable; on the 3D map, city names no longer sit under the stat chips; the side panel no longer covers the right-hand buttons; discoveries made in the same moment share one notice; on phones the city card's header no longer collides with its open/close hint.

## Ambitions and the chronicle
- **Seven ambitions** every nation can chase, each worth +40 legacy: harness steam (Watt engine by 1780), outgrow history (economy 10% above the real one in 1900), a healthier nation (life expectancy 3 years above history in 1950), a steady hand (stability 50+ every turn 1900–1950), monument builder (three wonders), ahead of its time (ten inventions early) and patron of genius (welcome all your nation's great people). The nation panel tracks them: ○ open, ✓ met, ✗ missed.
- **Your chronicle**: a timeline strip from your start year to 2060 with a lane each for ambitions met, choices that diverged from history, wars, great people, wonders and pioneer inventions, over shaded eras. Hover a mark for the detail. It is in the nation panel during play and on the end screen.
- **Your nation's own ambitions** (+60 legacy each): two historical what-ifs per nation, judged in their year. Examples: keep the American colonies (Britain, 1790), Napoleon's empire holds (France, 1820), outlast 1918 (Austria), half Britain's income per head by 1913 (Russia), keep Norway (Denmark, 1820), keep the north (Mexico, 1855), unite Italy early (Savoy, 1850), il sorpasso over Britain (Italy, 1987), richer than the United States (Sweden 1970, Canada 1950). Each was checked against real history so none is met by simply following it: the closest calls are Italy's sorpasso (99% of Britain in 1987) and Portugal overtaking Spain in 1950 (96%).

## Ships on the 3D map
Ships of the age sail 20 real trade and emigrant routes across the 3D map: London, Liverpool, Amsterdam, Hamburg, Glasgow and Rotterdam to New York; Liverpool to Charleston (cotton, 1760–1870), New Orleans and Montreal; Seville to Havana and Veracruz (the Spanish fleets, until 1825); Bordeaux to Saint-Domingue (sugar, until 1804); Naples to New York (emigration, 1880–1960); the Baltic, Mediterranean and Black Sea lanes. Sailing ships until 1860, steamers until 1965, then container ships. Routes are found over open sea between the ports; where the hex map closes a narrow strait (Gibraltar, the Dardanelles, the Danish sounds) the route may cross a short neck of coast. All 21 routes connect, including Cunard's Liverpool–Halifax–Boston line (1840).

## Railways and airliners on the 3D map
- 21 historic railway lines appear in the year they opened and carry trains: Liverpool–Manchester (1830), Baltimore–Washington and Brussels–Antwerp (1835), London–Birmingham (1838), Leipzig–Dresden (1839), Berlin–Hamburg and Paris–Brussels (1846), Moscow–St Petersburg (1851), New York–Chicago (1853), Paris–Lyon (1856), Montreal–Toronto (1856), the first transcontinental (1869), Mexico City–Veracruz (1873), the Canadian Pacific (1886), the Orient Express route Paris–Istanbul (1889) and more. Trains are dark steam trains until 1950, red until 1981, then white high-speed sets.
- Jet airliners fly arcs over the ocean from 1958 (the first transatlantic jet service, London–New York), then Paris, Amsterdam, Rome and Frankfurt to America, New York–Los Angeles (1959), Madrid–Mexico City and Moscow–New York (1968).

## Map polish inspired by Civ-style data maps (Dec 2026)
- **City banners**: each city on the 3D map has a banner with its population in a pill of its owner's colour, its name, its growth over the last 10 years (% a year, green or red) and, for the 30 biggest in view, a tag for what it is known for that year (Finance capital, Port city, Industrial city, Tech city, Holy city, University city…), read from its real districts.
- **Map layers**: a panel of toggles for Railways, Sea lanes and Air routes, each with a count for the year. Active routes glow, with pulses of light running along them; turning a layer off hides its lines and vehicles. Remembered between visits.
- **Lenses**: three new lenses (economic growth, population growth, economic density) for nine in all, perceptual palettes (inferno for population, gold for prosperity, viridis for life expectancy, cividis for literacy, red–green for growth), and a legend card with an icon, unit, gradient, scale and the data source.
- **City card**: a coloured badge for the city's speciality and a citizens pictogram showing how many of the nation's people live there (Paris 2020: 1 in 6 of France's people).
- **Opening shot**: on first load the camera drops from high above through clouds to the map while the title fades in (skipped if the device asks for reduced motion).
- On phones, layer buttons sit under the right-hand buttons and the keyboard hint is hidden.

## Sound and music (sound.js)
Everything is synthesized live with the Web Audio API; there are no audio files. Each age has its own generative score: harpsichord minuets for the Enlightenment, Romantic piano and strings for Industry, brass and timpani for Empires & Wars, electric piano for the Modern era and ambient bells for the projected future. Each age crossfades into the next. Effects mark turns, discoveries, each kind of event, great people, ambitions, wonders, wars and city visits. Sound starts on the first tap or click. 🔊 in the side column (desktop) mutes everything, and the ☰ menu has separate Music and Sound effects toggles. Settings are saved in localStorage `aw-sound`.

## Turn report
After End Turn, one card sums up the five years: GDP, people, legacy and stability with their changes, then the turn's news. The discoveries are merged into one line, with ★ marking pioneer inventions. Click the card to dismiss it.

## Real mines, oil, wind, solar and farmland (3D)
`SITES` in view3d.js lists 69 real places, each shown from the year it opened until the year it closed: coalfields (South Wales until 2008, Ruhr 1840–2018…), iron ranges (Mesabi, Kiruna, Lorraine), oilfields (Drake Well 1859, Spindletop, Permian, Athabasca, Bakken), offshore platforms (Gulf of Mexico 1947, Ekofisk, Brent, Hibernia), wind farms (Altamont 1981, Vindeby 1991, Horns Rev, Dogger Bank) and solar plants (Andasol, Ivanpah). Click a tile to see its site and dates. Farmland spreads around each city in the style of its age: patchwork fields and turning windmills in pre-1920 Europe, barns and silos in North America from 1880, centre-pivot circles on the Great Plains from 1960. Windmill sails and turbine blades turn.

## Resources that matter
Each working tile of a real site inside your borders adds production: coal 0.8%, iron 0.6%, onshore oil 0.8%, offshore oil 1%, wind 0.4–0.5% and solar 0.4%, with the total capped at 20%. Offshore fields count for the country that really holds them (Ekofisk for Norway, Forties for Britain). Basins on a border stay in their own country. The turn report announces when production begins, when the last mine closes and when a site passes to another power, as the Ruhr did when it left Britain's occupation zone. The nation panel lists your resources, and the 2D map shows them as badges. Dates were checked against sources (Parkside 1993, Bizkaia 1993, Asturias 2018, Prince Mine 2001, Terres Rouges 1997, Knob Lake 1954).

## Your choices move the real dates
- **Early opening:** each kind of site is tied to an invention (offshore oil to the computer, onshore wind to the PC, iron ranges to the Bessemer process). If you discover it before history did, sites in your territory open up to 15 years early. Example: Forties in 1960 instead of 1975.
- **Closing-year decision:** when a coalfield, iron mine, oilfield or wind farm in your territory reaches its real closing year, a card asks what to do. You can close it as history did (★), subsidise or drill on for 20 more years, retrain the workers (from 1960), or repower an old wind farm. `siteSpan()` gives each site's dates in your timeline, and the 3D and 2D maps follow it.

## Resources at stake in diplomacy
Each neighbour card in Diplomacy lists the working sites a war could take and any for sale with the purchase land. Victory, defeat and purchase messages name the sites that change hands. The campaign advisor points out a winnable war that would bring a coalfield or oilfield (`regionSites(hx)`).

## Belgium border fix
The source map leaves Belgium Austrian from 1815 to 1878. engine.js now makes it French in the 1800 snapshot (1795–1814) and Dutch in the 1815 snapshot, and inserts an 1831 snapshot with Belgium independent.

## Border corrections (engine.js, at load)
*(History: since 24 December 2026 the borders come from `borders.json`, see "Borders for every year" at the end. This section and the later ones about border fixes tell how the old snapshots were mended.)*

The source border maps are decades apart and miss real changes. Fixes edit a snapshot, or add one in the year the change happened; each fix carries forward into the snapshots added after it:
- New France in 1700 and 1715 (the St Lawrence valley and lower Louisiana).
- 1763 Treaty of Paris: Canada and Florida to Britain, western Louisiana and New Orleans to Spain.
- Spanish Floridas 1783–1821; Montreal British.
- 1800: French Louisiana and New Orleans, and France on the left bank of the Rhine.
- 1803 Louisiana Purchase; 1809 Finland to Russia.
- 1821 Mexico independent; 1832 Greece; 1836 Republic of Texas; Texas joins the USA in 1845 (1846 snapshot); 1848 Mexican Cession.
- 1861 Kingdom of Italy, without Venetia and Rome; 1867 Alaska, the Canadian Confederation and Venetia; 1871 German Empire and Rome.
- 1898–1902 US occupation of Cuba, then Cuba independent; 1905 Norway.
- 1991: the Soviet Union dissolved and Germany reunited; Czechoslovakia kept until 1993.

`tools/border_audit.py` prints who rules about 50 cities in key years.

## Night view (3D, 🌙 layer)
A night scene with moonlight, dimmed borders and city lights. Each light's brightness is real city population × a lighting factor: oil lamps and gas before 1880, then electric light spreading with the country's income per person. The colour follows the lamps: warm gas, orange sodium from the 1950s, white LED from the 2010s. Big cities spread suburb glow around them. This is an estimate from the game's data, not a satellite record. `applyNight`, `updateNight` and `litFactor` are in view3d.js.

More border fixes: French Algiers from 1830 and the whole Regency by 1847, Serbia's self-governing principality from 1830, and Romania's United Principalities from 1859 (both under Ottoman overlordship until 1878).

## Playtest round
- `tools/playtest.py` plays Canada for 14 turns through the real interface, making varied choices and screenshotting the cards and panels.
- It found that visiting a city from an era card dropped the rest of the turn's events. Closing the city view now resumes the queue (`cityview-close`). The city view also opens on the game's exact year instead of rounding to 5.
- 35 real events now fill the quiet decades (1873–1914, 1947–73, 1973–99), including the Congress of Berlin, the Berlin Conference, Bismarck's social insurance, the Dreyfus Affair, Adwa, the Entente Cordiale, 1905 in Russia and Norway, the Portuguese Republic, the Balkan Wars, NATO, Suez, Chernobyl and Maastricht, plus seven for Canada. There are 129 events in all.
- Newfoundland and Labrador are British until 1949 (the source map had them Canadian from 1867 and British again in the 1920s).

## Events: 185 in all
53 more real events fill the 1700s and mid-1800s gaps. Examples: the Peace of Utrecht, Prussia's Soldier King, the Pragmatic Sanction, the Nueva Planta decrees, the Tulip Era, Sweden's Age of Liberty and Gustav III's coup, Brazilian gold and Mafra, Pombal, Struensee, Küçük Kaynarca, the Fourth Anglo-Dutch War, the Liberal and Carlist wars, the end of Dutch slavery, the Seven Weeks' War, the Austro-Hungarian Compromise, the Boer War, neutrality in the Great War and Spain's 1959 Stabilisation Plan. `tools/event_check.py` renders every event card and reports errors.

## The Americas fill in (Dec 2026)
- **135 more cities** (`EXTRA_CITIES` in content.js; there are 281 cities in all). The Americas go from 48 cities in 1700 to 173 in 1900 and 190 today. They include colonial towns (Santa Fe, St. Augustine, Newport, Louisbourg, Guanajuato, Zacatecas), the 20th-century boom (the Sun Belt, oil towns, aerospace) and the atomic cities of 1943 (Oak Ridge, Los Alamos, Richland). Populations are census counts and, from 1950, urban areas; colonial Latin American figures are estimates.
- **Founding years** (`FOUNDED`): boomtowns appear in their real year and grow fast (Gary 1906, Las Vegas 1905, Cancún 1970, Dawson City 1896). A gold "New city" tag marks them on the map for 15 years, and the campaign turn report announces new cities in your territory.
- **Colonial borders:** the seaboard colonies between the coast and the Appalachians are British in the 1700 and 1715 maps.

## Railways, roads and traffic (transport.js)
- **Railways:** 198 real lines with opening years, from Liverpool–Manchester (1830) through the transcontinentals, the Canadian Pacific, the Mexican Central and the Orient Express route, plus high-speed lines (TGV 1981, AVE, Eurostar, ICE, Acela, Sapsan; HS2 and California projected).
- **Roads:** 122, in three kinds:
  - trails and post roads: El Camino Real, the Boston Post Road, the King's Highway, the National Road, the Oregon, Santa Fe, Mormon and California trails, Europe's post roads
  - highways: the Lincoln Highway, Route 66, the Dixie and Alaska highways, the Trans-Canada
  - motorways: the Autobahn, the autostrade, the Interstates, the 401, the autoroutes, Spain's autovías
- **Air:** 76 routes from London–Paris in 1919.
- **Sea:** 50 more sea lanes: coastal, Great Lakes, Caribbean, Panama, Pacific, Baltic and Mediterranean, plus container routes.
- **Routing:** routes run over the cheapest terrain (`routePath`) and are smoothed (Chaikin). Rails and roads lie on the ground as ribbons, and the 2D map draws them as lines.
- **Traffic changes with the era:**
  - trains: steam, then diesel and electric liveries, then white high-speed trains
  - roads: wagons, then cars and lorries
  - air: biplanes and propeller airliners, then jets
  - sea: more ships each era
- **Numbers:** about 2,000 moving vehicles in 2020 for about 1.3 ms per frame. Road traffic is drawn only when zoomed in, and aircraft and ships shrink as you zoom in.

## Smoother zoom
- The 3D wheel zoom eases toward the point under the cursor.
- The shadow map moves in whole texels and steps its size, so shadows no longer crawl.
- The near and far planes follow the zoom to stop flickering surfaces.
- The number of city labels changes gradually, and labels already showing keep their place.
- The 2D wheel zoom eases too.

## Networks in your timeline, and more of Europe
- **Inventions open routes early:** each kind of route waits on an invention (railways: railway, high-speed: PC, highways: automobile, motorways: assembly line, air: flight / jet). If you are ahead of history, routes touching your cities open early, by as many years as you are ahead, up to 25 (`netOpen`). The 3D map and the 2D lines follow these dates.
- **Production:** working routes in your territory add production (railway 0.25%, high-speed 0.5%, motorway 0.3%, highway 0.15%, air 0.1–0.2%; total capped at 12%).
- **Where it shows:** the nation panel has a Transport network section, and the turn report lists the new railways, motorways and air routes, including how many years early they opened.
- **71 more European cities** (there are 354 in all):
  - historic ports and capitals, such as Bristol, Nantes, Cádiz, Königsberg, Trieste, Bergen and Valletta
  - industrial boomtowns: Łódź, Donetsk, Dnipro and Rostov
  - planned towns of the 20th century: Wolfsburg, Eisenhüttenstadt, Milton Keynes, Almere, Togliatti and Severodvinsk

## Build your own lines
The Build panel has a "Railways & motorways" section. It suggests the most useful links between your cities that aren't connected yet, weighing population against distance:
- railways after the railway is invented
- motorways after the assembly line
- high-speed lines after the PC, between cities of at least 500k

A line costs about a turn's production or more, depending on its length. Once built, it adds production like the real network, and trains or traffic run on it in 3D and 2D (`state.customNet`, `lineOptions`, `buildLine`). The chronicle and log record each one.

There are 14 more events (199 in all), and boomtowns now grow more gradually after their founding (Gary 8k in 1910, 35k in 1920).

## Watch history (tour.js)
A 90-second guided flight from 1700 to 2060. It starts from the start screen or the menu outside a campaign.
- **Scenes:** 15 shots (`TOUR`), from the Atlantic of sail, New France, coal and steam, independence and 1789, through the first railway, the transcontinental, the great migration, the Great War and recovery, to the jet age, the Sun Belt, Europe's night lights, today and 2060.
- **Motion:** the camera glides between them (`V3.glide`: eased target, distance and heading, with a lift on long moves) while the years run. Cities, borders, networks and traffic grow on their own, and night lights switch on for the last shots.
- **Screen:** captions appear over a dark gradient and the map's own controls hide. Stop, Escape or a tap ends the tour, and the 2D map pans and zooms on phones.

## Round: real railways in the city view
- The 3D city view now lays one track per real line leaving the city that year (RAIL_LINES plus your own built lines), each pointing toward the city it goes to, with trains running out and back. High-speed lines get white high-speed trainsets from the 1980s.
- The "What you're seeing" panel names the lines and their opening years, e.g. Chicago 1900: Cleveland and Detroit (1852), Indianapolis, Milwaukee, St. Louis.
- Google Fonts now load without blocking the page (desktop ready 3.6 s → 3.1 s).

## Round: a fuller rail network
- About 130 more real lines with their opening years: London's lines to Bristol, Southampton, Dover and Cardiff; the Rhine, Alpine and Austrian lines; Italy's Adriatic line; the American South and Texas; the Canadian prairies and northern Ontario; northern Mexico. Plus more high-speed lines: LGV Est, LGV Atlantique, HS1, Hanover–Berlin, Cologne–Brussels, Madrid–Málaga and Madrid–Zaragoza, Milan–Bologna–Florence, Nuremberg–Munich. 331 lines in total.
- New cities: Southampton and Dover.
- Tracks in the city view have a wide ballast bed, so they can be seen from the overview camera. The city view can show up to 6 lines, listed by opening year.
- Fix: a town that first appears in the data used to reach only 30% of its first recorded size and then jump; it now grows smoothly to it. Cities founded 1800–1850 now grow from their real founding year (Chicago 1833, Atlanta 1837, Houston 1836…), so Chicago's 1850–1900 growth reads 5,566% instead of 18,778%.
- Fix: the city view crashed for port cities without river data (Dover).

## Round: ride along
- 🎥 **Ride along** (bottom of the layer buttons on the 3D map) follows a real train near the centre of the view, with a pulsing gold ring on it. A bar at the top names the vehicle and route ("Steam train · Liverpool – Birmingham · line opened 1837"), and its buttons switch to a plane (✈️) or ship (🚢). Pressing the same button again moves on to the next nearest vehicle. Esc or ✕ stops.
- Vehicle types follow the year: steam, express and high-speed trains; propeller airliners, then jets; sailing ships, steamships, container ships. If none of the chosen kind runs that year (planes in 1900), you get a short notice instead.
- Rail route audit: every line's routed path is within 1.8× of the straight-line distance except Guadalajara–Mazatlán (1.76×, which matches the real winding line). Brussels–Antwerp is not drawn because both cities share a map tile.
- `V3.ride(kind, next)`, `V3.riding`, `V3._ride()` for tests.

## Round: a fuller road network, ride a car
- 182 more roads, 315 in total:
  - **US:** the Interstate system segment by segment, with the year each was largely open (I-5, 10, 15, 20, 25, 35, 40, 55, 65, 70, 71, 75, 80, 85, 90, 94, 95…), the 1926 US Highways and the Turner Turnpike.
  - **Canada:** Highway 401, the Montreal–Quebec and Ottawa autoroutes, and the Trans-Canada and Yellowhead highways.
  - **Mexico:** the Mexico City–Cuernavaca autopista (1952), the 1990s toll autopistas, and the federal highways.
  - **Europe:** the 1930s Reichsautobahnen, the Benelux and French autoroutes, the British M1/M4/M5/M6/M8, the Italian autostrade, Spanish and Portuguese motorways, Øresund, the Polish A2 and Highway of Brotherhood and Unity.
- Ride along has a 🚗 car: it follows the first car on the nearest motorway, or a stagecoach before motor traffic. The caption names the road the local way (Interstate, Turnpike, Autobahn, Autoroute, Autostrada, Autopista, Motorway, US Highway, Post road).
- Traffic caps raised: 3,200 cars and 1,400 lorries. Frame time is 1.1 ms with about 2,500 cars on screen in 2020.
- Balance: the network bonus rises 2–4 points after 1980 for FRA/GBR/MEX/CAN; USA was already at the 12% cap. USA and France techpace to 2060 clean.

## Round: your own airline
- Once you have Flight, the build panel ("Railways, motorways & air routes") offers air routes from one of your big cities (100k+) to any big city (300k+), at home or abroad. Each adds production like the real network, and an airliner flies it on the 3D map.
- Range follows the era (one tile ≈ 60 km): short hops before 1935 (Mexico City–Guadalajara), about 2,500 km from 1935 (Mexico City–Havana, St. Louis), US and Europe-wide from 1946, anywhere in the jet age (1958, or 1952 if you have the jet engine early). Transatlantic routes wait for the post-war airliners.
- Ride along names your own routes and lines ("your airline", "your line"). The 3D map drops a previous game's player-built lines when a new game starts.

## Round: play-through fixes
A UI-driven play-through as the USA (1776–1866, 18 turns) turned up:
- **Secession now changes the map.** "Let them go" in the Civil War used to cost 28% of the population while the South stayed in your colours. Now the eleven Confederate states (without West Virginia, Kentucky, Maryland or the western territories) leave as the Confederate States, with Richmond, New Orleans, Charleston, Atlanta and Nashville. That is 727 tiles: population falls 29.8M → 21M and GDP $132B → $94B through the lost land itself, so the old flat penalty is gone. The choice says so on the card. A general `cede` choice key and `CEDE_REGIONS` make this reusable for other events.
- A chart error: sparklines drew the "projection" band with a negative width when the chart ended before 2025.
- The nation panel's transport section showed +12% railways and +0.85% roads under a +12% total. It now says when the network is at its cap, and the build panel tells you when new lines only add to the map.

## Round: winning the South back
- If you let the South go, the Confederate States appear in Diplomacy as a hostile neighbour (relations 15), with population, GDP and strength measured from the land they hold (1861: 8.7M people, $39B, strength 64; the real figure was about 9.1M).
- A war against a breakaway state is fought for whole regions: each victory takes at least a third of its land, and it is annexed outright once it is down to about 260 tiles and you are stronger. In the test, four victories reunited the country (1,755 → 2,482 tiles, 21M → 29.8M people). Defeats still cost tiles, as in any war.
- Buying land back needs relations of 40 or more, as with any neighbour.

## Round: phone check
- `tools/phone_panels.py` opens every main panel at 390×844 (Research, Civics, Build, Diplomacy, Nation, World, Cities, Advisors, Help, a city, Start, Nation pick). It saves screenshots to /tmp/ph and reports elements that spill past the screen edge.
- Only the wide tables needed a fix (World powers, Explorer): on phones their first column stays pinned while the numbers scroll sideways, with tighter type. All other panels fit.

## Round: keeping what history took away
Choices can now keep a region on the map for the rest of the game, through a `hold` key, the reverse of `cede`:
- **Mexico 1836:** "Grant Texas self-rule within Mexico" keeps Texas, bounded by the Rio Grande, the New Mexico line, the Red River and the panhandle: San Antonio, Houston, Dallas, Austin, El Paso, Amarillo and Lubbock.
- **Netherlands 1830:** "Grant the south self-rule" keeps Brussels, Antwerp and Liège.
- **Denmark 1814:** "Back a Norwegian rising" keeps Norway.
- **Sweden 1905:** "Mobilise the army" keeps the union with Norway (the data shows Norway as its own state, so this takes Norway's tiles).
Borders are taken from the year before the event, since the map's snapshot for that year already shows the loss. The event card says the region stays. `tools/hold_check.py` tests all four.

## Round: keeping an empire
- **Britain 1775:** "Offer self-government within the Empire" keeps British North America (the Thirteen Colonies as they stood in 1774, Florida and Canada). Boston, New York, Philadelphia and Charleston stay British for the rest of the game, and grow as the real cities did.
- **Spain 1821:** "Send expeditions to reconquer" keeps New Spain: Mexico, Central America and the borderlands, from Guatemala City to Los Angeles and San Antonio.
- **France 1962:** "Fight on" keeps Algeria.
- Border fix: Algeria showed as independent in the 1900 snapshot and in the one covering 1961. It is now French from 1848 to 1961, with an added 1962 snapshot for independence after the Évian Accords.
- `tools/hold_check_empires.py` tests all three.

## Round: border flicker scan
`tools/flicker_scan.py` scans every tile for an owner that changes for a single snapshot and then changes back (A → B → A). Real cases stay (British Florida 1763–83, the Anschluss, the Sudetenland, Vienna Award, the 1920 border wars). Data errors are fixed at load in engine.js:
- Canada shown as French in 1800 → British.
- New Orleans shown as Spanish in 1815 → American.
- Alaska shown as Russian in 1878 → American.
- Egypt shown as Ottoman in 1878 → the Khedivate; and British in 1930/1945 → independent from 1922.
- Iceland shown as Danish in 1938 → the Kingdom of Iceland.
- Izmir shown as Greek in 1938 → Turkish.
- The Soviet Union, Ukraine and Belarus included, shown as "Russia" in 1930 → Soviet Union.
- Bulgaria (1878) and Thessaly (1881) reverting to Ottoman in 1900 → kept.
- Spanish Morocco reverting to Morocco 1920–49 → the Spanish protectorate until 1956.
- Strasbourg shown as French in 1905 → German 1871–1918.

## Round: city data scan
`tools/city_scan.py` checks every city for implausible population jumps and drops, cities at sea, cities sharing a tile, and cities on a tile of the wrong country. Fixes:
- Eleven border cities sat on the neighbouring country's tile and changed owner with it: Buffalo (Canada), El Paso (Mexico), Ciudad Juárez, Tijuana, Reynosa and Nuevo Laredo (USA), Victoria (USA), Geneva and Basel (France), Ghent (Netherlands), Malmö (Denmark). At load, a city now moves to the nearest free tile of its own country, where the country data and today's border agree. Labels stay at the real coordinates.
- Brussels and Antwerp shared a tile. Antwerp now has its own, so the Brussels–Antwerp railway (1836) is drawn.
- The Geneva canton was French or unowned in several snapshots. Switzerland's tiles are now Swiss from 1815.
- Sofia: the source had 46k in 1800 and 20k in 1850. It now has about 20k throughout.
- Checked and left as they are: the fast growth of Chicago, Las Vegas and Togliatti, and the 2025 jumps of fast-growing metros (Austin, Charlotte, Cancún, Antalya).

## Round: the 21st century
Counting events per nation and era showed 2000–2060 was nearly empty (one or two per nation, none for Mexico). Added 26 events (225 in total):
- **History, 2000–2025:**
  - Mexico: the end of one-party rule; the Drug War.
  - North America: renegotiating NAFTA (USA/MEX/CAN); Hurricane Katrina; the Affordable Care Act; the Fort McMurray fire.
  - Britain: the Scottish referendum; the London Olympics.
  - France: the Yellow Vests; Notre-Dame burns.
  - Southern Europe: the euro debt crisis; the Catalan referendum; Portugal's great fires; the Apennine earthquakes.
  - Germany: the Energiewende.
  - Europe and Turkey: the refugee crisis; rearmament after 2022.
  - Turkey: the coup attempt; the Kahramanmaraş earthquake.
  - Russia: the Crimea crisis; sanctions.
  - Netherlands: the nitrogen ruling.
- **Projected:** fast trains for North America (2035), the Colorado runs dry (2038), rising seas (2048), fusion power (2055).
Each historical event has the real choice and an alternative. Events are appended, so saved games keep working. All 225 cards render without errors.

## Round: filling the thin stretches
30 more events (255 in total), each with the historical choice and an alternative:
- **Denmark:** plague in Copenhagen and Stockholm (1711), the Treaty of Frederiksborg (1720), the Copenhagen fire (1728).
- **Ottomans and Russia:** the Russo-Turkish War (1768), Pugachev's Rebellion (1773), the annexation of the Crimea (1783), Napoleon in Egypt (1798).
- **USA:** the Whiskey Rebellion (1794), abolishing the slave trade (1807, also Britain), the War of 1812, the Erie Canal (1825), the Indian Removal Act (1830), the California Gold Rush (1848).
- **Britain:** Union with Ireland (1801), the Great Reform Act (1832), the Rebellions in the Canadas (1837), the Province of Canada (1841), Repeal of the Corn Laws (1846).
- **Mexico:** the Federal Constitution (1824), the Spanish landing at Tampico (1829), the Pastry War (1838).
- **Sardinia:** the Restoration (1814), the Piedmontese Revolution (1821), the Statuto Albertino and the war of 1848.
- **Sweden:** the State Railways (1856), the Riksdag reform (1866), the Scandinavian Monetary Union (1873, also Denmark).
- **Portugal:** the Regeneration (1851), the Porto revolt (1891), the state bankruptcy (1892).

## Round: transport ambitions
- **Iron horse:** lay five railways or motorways of your own by 1900 (+40 legacy).
- **Flag carrier:** open three international air routes by 1970 (+40 legacy).
- The nation-specific land ambitions can now be met through the "keep it" choices: Keep the colonies (Britain 1790), Keep Belgium (Netherlands 1840), Keep Norway (Denmark 1820), Keep the north (Mexico 1855).

## Round: turn speed and label clutter
- Turn speed: end-of-turn logic takes 15–85 ms in the 1780s and 35–140 ms in the 1990s, so turns are fast. Slow headless tests come from software rendering, not the game.
- City labels on the 3D map no longer draw over the interface. Labels that would fall under a layer button, a lens button, the timeline, the top bar, the side rail, the ride bar or an open panel are skipped. The interface boxes are measured at most every 300 ms, so frame time is unchanged (0.44 ms).
- Switched-off layer buttons (e.g. Night) and the lens buttons now have solid backgrounds. Only their contents are faded, so the map no longer shows through them.

## Round: a cleaner 2D map
- City dots are drawn first and names after, so no dot covers a name ("CHICA○ 5.00M" before).
- Names never sit under the interface (title, timeline, lens buttons, side rail, zoom buttons), the same rule as the 3D map (`uiBoxes()`).
- Name boxes are more opaque (0.92), and dots shrink when zoomed out (×0.55 below scale 0.07, ×0.72 below 0.12), so a zoomed-out map, especially on a phone, is no longer a wall of dots.
- `tools/look2d.py` takes desktop and phone screenshots of three 2D views.

## Round: Help, 1776, and where people lived
*(History: since 24 December 2026 every tile has its own number of people, see "How many people, and where they lived; who could read; what they earned" at the end. The shares by area and by city population, `POP_FIX` and `SHARE_RULE` in this section and the later ones are gone, and so are `tools/share_tune.py`, `poland_owners.py` and `prussia_breakdown.py`.)*
- **Help** now covers railways, roads and air routes (and building your own), Ride along, and the choices that keep or give up land. Its data sources list 356 cities with founding years, the transport data, and the border corrections.
- **The United States in 1776:** a new snapshot gives the thirteen seaboard states (to the Appalachians, without Florida) to the USA. Before, the map drew them as British until 1783, while a USA game started with the whole 1783 territory to the Mississippi.
- **Population follows settlement:** when a nation holds only part of a modern country, its share of that country's people and GDP is now 45% by land area and 55% by where that year's city population lived (it was area only). A whole country still adds up exactly. Error against known populations fell by more than half (tools/share_tune.py):
  | | before | now | real |
  |---|---|---|---|
  | USA 1776 | 0.3M | 2.3M | 2.5M |
  | USA 1800 | 1.7M | 4.2M | 5.3M |
  | Sardinia 1850 | 5.5M | 4.5M | 4.9M |
  | Britain 1950 | 73M | 53.5M | 50.6M + colonies |
  | Prussia 1850 | 14.6M | 22M | 16.3M (still high: Prussia held the Rhineland and Ruhr cities) |
- **Germany 1949:** the 1945 occupation zones lasted until the next snapshot, so Britain held 41% of Germany in 1950. West and East Germany now start in 1949.

## Round: 20th-century new towns
16 more cities (372 in total), most appearing on their founding date with the "New city" tag:
- **North America:** Port St. Lucie (1961), Ciudad Obregón (1927), Los Mochis (1903), Poza Rica (1951 oil town), Lázaro Cárdenas (1970 port and steelworks), Yellowknife (1934), Timmins (1912), Whitehorse (1898).
- **Europe:** Stevenage (first British new town, grows from 1946), Telford (1968), Salzgitter (1942), Lelystad (1967, on land reclaimed from the sea), Gdańsk, Gdynia (1926), Latina (1932), Naberezhnye Chelny (the KAMAZ truck city).
- Suburbs inside metros already on the map (Reston, Irvine, Mississauga, Cergy-Pontoise…) are left out so people are not counted twice.
- Fix: Wolfsburg and Salzgitter sat on East German tiles 1949–89. A `SIDE` rule now places them on a tile that was West German during the Cold War.

## Round: saves and the Ruhr
- Saved games checked against the mid-list city inserts: city works and built lines are keyed by city name, land by tile, events by append-only index. Nothing depends on a city's position in the list, so old saves are safe.
- The "Ruhr (Essen)" urban area had 400k people in 1850. Its towns totalled about 100k before the industrial boom, so it is now 110k. Prussia's 1850 population falls from 22M to 20.7M (real 16.3M). The remaining gap reflects Prussia holding Germany's largest cities and, around 1800, Warsaw.

## Round: a headline for the place in view
The line under the year used to name the latest event anywhere (over America in 1950 it showed Turkey's first free election). It now picks a recent event for the nation you are looking at (your own in a campaign; in explore mode, whoever holds the middle of the view, 2D or 3D), then a world event, and otherwise stays blank. It updates as the camera moves (every 1.5 s). Examples:
- America 1950 → "Fund Europe's Recovery?"
- Turkey 1950 → "The First Free Election"
- France 1950 → "NATO"
- Britain 2016 → "The EU Referendum"
- Canada 2016 → "The Fort McMurray Fire"
- Spain 2010 → "The Euro Debt Crisis"
- Mexico 1950 → blank (it used to show NATO)

## Round: tap the headline
When the year box shows an event (dotted underline), tapping it opens a card: the year and nations, the event's description, **What happened** (the ★ historical choice) and **The other road** (the alternatives). Outside a campaign it adds "Start a campaign to make this choice yourself".

## Round: events on the timeline
In explore mode the timeline carries a small mark for every event of the nation in view (gold) and every world event (grey); 42 for the United States. The marks change as you move the camera. Hover shows the year and title. Tapping one stops playback, jumps to that year and opens the event card. Each mark has a wider invisible touch area for phones.

## Round: story playback
Pressing ▶ in explore mode now holds for 2.2 seconds on each event of the nation in view. The year box glows gold and shows the event's title, and a tap opens its card. Between events the years run at the usual pace. The hold is time-based, so slow devices don't stall on it.

## Round: a French play-through
- UI play-through as France, 1700–1770 (14 turns): no errors. The Seven Years' War and the 1763 treaty play out (Britain takes Canada, Spain takes Louisiana). `tools/playtest_fra.py`.
- City labels on both maps now also avoid the turn report and other notices (`#toasts`), unless those are hidden.
- Story playback rings a soft bell on each pause, if sound effects are on.

## Round: fly to a nation
Explore mode's timeline bar has a **🌍 Fly to…** menu listing the 15 playable nations. Choosing one glides the camera (or pans the flat map) to that nation's largest city in the year on screen. The headline, the timeline marks and story playback then follow it, e.g. Mexico 1850 → "Mexican–American War" (30 marks), Sweden 1905 → "Norway Leaves the Union", USA 1790 → "The Constitution". A nation that doesn't exist yet in that year gets a short notice.

## Round: new towns in the city view
- All 12 recently added cities (Lelystad, Gdynia, Gdańsk, Telford, Naberezhnye Chelny, Yellowknife, Whitehorse, Poza Rica, Port St. Lucie, Latina, Salzgitter, Southampton) open in the 3D city view in 1950 and 2020 without errors.
- North America: no generic railway station after 1960 unless a real line serves the city (Port St. Lucie had one). Trains there are described as diesel from 1940 ("Diesel trains and a central station: lines to Cleveland and Detroit (1852)…" for Chicago).

## Round: airports
- Every city with an open air route gets an airport on a land tile beside it: two crossing runways and an apron in light concrete. The tile is picked from the city's name, so it is the same every time.
- Airliners fly airport to airport. They take off, climb over the first stretch (≈4 tiles for propeller planes, 6 for jets), cruise, and descend to land. The air-route lines follow the same climb and descent, so the routes fan out from each airport.
- Airports appear and disappear with the Air routes layer and with the years their routes open.
- Frame time 0.9 ms with 138 planes (2020 Chicago view).

## Round: real airports
- 79 cities now have their airport at its real location (`AIRPORTS` in transport.js, the main jet-age airport): Heathrow, Charles de Gaulle, JFK, O'Hare, LAX, Schiphol, Frankfurt, Barajas, Fiumicino, Sheremetyevo, Mexico City, Pearson and more. Other cities keep the automatic tile beside them.
- Airport heights are recomputed once the terrain is built, so runways never sit at sea level on high ground.

## Round: airports by era
- 37 cities now move to the airport that was really their main one in each period: Paris (Le Bourget → Orly 1952 → Charles de Gaulle 1974), London (Croydon → Heathrow 1946), New York (Newark → LaGuardia 1939 → Idlewild 1948, renamed JFK), Chicago (Midway → O'Hare 1962), Berlin (Tempelhof → Tegel 1975 → BER 2020), Munich (Riem → new airport 1992), Denver (Stapleton → DIA 1995), Montreal (Dorval, Mirabel 1975–97), Istanbul, Athens, Oslo, Milan, Dallas, Houston and more (`AIRPORT_ERAS` in transport.js).
- Every one of the 79 real airports now has its name (`AIRPORT_NAMES`); `airportAt(city, year)` returns the airport of that year.
- Runways, airliners and air-route lines rebuild when an airport moves. The ride-along bar names both airports ("London (Heathrow) – New York (JFK)"), and the city 3D notes name the city's airport.
- Test: `tools/airport_era_check.py`.

## Round: Germany's population and German towns
- Germany's population series (Maddison) counts the German Empire of 1913 before 1945: Posen, Silesia, East and West Prussia, Pomerania beyond the Oder and Alsace-Lorraine. Those lands are present-day Poland, Russia and France on this map, which carry their own people, so they were counted twice. engine.js now scales the series to today's borders: ×0.73 to 1870, 0.79 in 1913, 0.86 in 1938, 1.0 from 1946.
- Gdańsk was in the city list twice (the old "Gdansk" and the newer "Gdańsk"); the duplicate is gone.
- 21 German cities added: Düsseldorf, Wuppertal, Aachen, Magdeburg, Halle, Kassel, Mainz, Mannheim, Karlsruhe (founded 1715), Augsburg, Brunswick, Lübeck, Kiel, Chemnitz, Münster, Rostock, Erfurt, Saarbrücken, Würzburg, Freiburg, Bielefeld. Before this, Berlin held a third of all German townspeople.
- Result: Prussia 1850 is 17.0M (real 16.3; was 20.7). share_tune error 1.70 → 1.40. Prussia in 1800 is still high (13.1M vs 9.8), from the Polish partition lands.
- Tools: `tools/prussia_breakdown.py` (Prussia's people by present-day country).


## Public link (GitHub Pages)
- The game is served free by GitHub Pages from the `gh-pages` branch: https://2cmkv64jjh-code.github.io/atlantic-world/
- That branch holds only the game files plus `.nojekyll`. After each round, refresh it from main with `sh tools/publish_pages.sh`.

## Round: the Partitions of Poland and Napoleonic Prussia
- The source map has no snapshots between 1715 and 1783, or between 1783 and 1800, and leaves Prussia in Warsaw until 1815. engine.js now adds:
  - 1742: Silesia (Breslau) to Prussia; the source had it Austrian, then ownerless in 1783.
  - 1783: Greater Poland (Poznań) stays Polish until 1793; Cologne, Aachen and Düsseldorf aren't Prussian until 1815; Ravensberg (Bielefeld) and Halle are Prussian.
  - 1793: the Second Partition ("South Prussia": Poznań, Łódź, Częstochowa).
  - 1795–1809: Kraków, Radom and Lublin are Austrian ("West Galicia"), not Prussian.
  - 1807: the Duchy of Warsaw and the Kingdom of Westphalia (new polities, appended to pnames). Białystok goes to Russia.
  - 1809: West Galicia, Kraków included, joins the Duchy.
  - 1864/1866: Schleswig-Holstein, then Hanover, Hesse-Kassel, Nassau and Frankfurt annexed by Prussia.
- Before 1772, a player Prussia no longer gets West Prussia; before 1742, no Silesia.
- City weighting is capped: a region's city share counts for at most 15× its land share. Königsberg alone was getting a tenth of all Russia's people in 1740.
- New events (appended): Second Partition (1793), Third Partition (1795), Treaties of Tilsit (1807).
- Prussia's population now follows history in shape: 1800 12.0M (real 9.8), 1810 7.5 (4.9), 1816 12.3 (10.3), 1850 17.1 (16.3), 1870 27.4 (24.6). The Duchy of Warsaw has 4.8M (real ~4.3). share_tune error 1.32.
- Tools: `prussia_pop_check.py`, `poland_owners.py`.

## Round: first-time player pass
- Went through the title screen, nation picker and first turns on desktop and phone, as a tester would.
- Nation baselines (`nationShares`/`nationReal`) now use land AND cities, the same measure as the player's own stats. Before, the picker showed the USA in 1776 with 328K people (land only) while the game itself had 2.3M. Rival tables, the turn-by-turn "history" comparison and science scaling all used the land-only number. Results are cached per nation and snapshot.
- 3D and 2D city labels no longer draw over the title screen (`#start > * > *` added to the label exclusion boxes).
- The "new age" cards no longer promise railways in 1780 or skyscrapers in 1870: the Industrial Revolution and Steel & Electricity texts now say what arrives first and what comes later.
- Checks: techpace USA, GBR, SAR clean to 2060; a new game starts in ~1.1 s (was ~1.0 s). Tool: `tools/first_turns_phone.py`.

## Round: Send feedback (for playtesters)
- "💬 Send feedback" is on the title screen and in the ☰ menu. Testers pick tags (Bug / History looks wrong / Confusing / Idea / Loved it) and write a note.
- "Email it" opens their own email app (`mailto:`, no address, no server) with the subject and body filled in; they add the address of whoever sent them the game. "Copy" puts the same text on the clipboard.
- Game details are added automatically: nation, year and turn (or what they're viewing), 2D/3D, phone/desktop and screen size, browser, build date (`BUILD` in campaign.js), and the last few JavaScript errors.
- Test: `tools/feedback_check.py`.

## Round: Savoy-Sardinia, Nice and Corsica; a floor for rural regions
- Sardinia (the island) belongs to Savoy from 1720, the Treaty of The Hague; the source had it Austrian until 1783 and ownerless in 1783. The Kingdom of Sardinia now includes Sardinia.
- Savoy and the County of Nice are Savoyard until 1792 and 1815–1860, French 1792–1814 and from 1860 (Treaty of Turin). The source had Nice French throughout. New snapshots at 1720 and 1860.
- Geneva is no longer Savoy's before 1815; it goes to the Swiss owner of that year.
- Corsica is French in the 1914 snapshot (the source briefly had it Italian).
- Population shares: a region's city share now counts for at least 0.6× its land share (and at most 15×). Lands without big towns (Savoy, rural provinces) were getting less than half their share of people.
- share_tune error 1.02 (was 1.32; 1.70 before the Germany round). Savoy: 1700 1.3M, 1776 3.5M (real 3.0), 1850 5.6M (real 4.9).
- Checks: techpace SAR, FRA, AUT clean; flicker_scan shows only known real changes. Tool: `tools/savoy_owners.py`.

## Round: Britain's early population; load size
- Population series corrections are now one table, `POP_FIX` in engine.js: [year, factor] points, linear between them, applied once at load.
  - DEU: German Empire borders before 1945.
  - GBR (new): before 1800 the series ran well above the estimates for Great Britain and Northern Ireland. It was 9.8M in 1700 against a real 6.9M; now 6.9M, 7.9M in 1750 and 11.3M in 1800, matching from 1850.
- Great Britain as a player starts at 8.7M (GB, Ireland and colonies; real GB and Ireland ~8.9M), down from 11.7M.
- First load of the public site was checked: 0.68 MB compressed, playable in ~1.6 s. 3D city detail (geo/) loads only when a city is opened.
- Tools: `country_series.py` (each country's series by year), `load_size_check.py` (what the public site downloads).

## Round: the Czech lands, Naples and Sicily
- `POP_FIX` CZE: the series was a smooth line. It now follows the censuses of the Czech lands: 2.5M (1700), 3.1M (1754), 4.6M (1800), 7.6M (1869), 9.4M (1900), 10.7M (1930), 11.1M (1940), then 8.9M after the expulsions (1950).
- Naples and Sicily are Spanish in 1700 (the source had Naples Austrian and Sicily Savoyard). Sicily goes to Austria in 1720 (the swap for Sardinia). Both go to the Bourbon Kingdom of the Two Sicilies in 1735 (new snapshot); the source kept Naples Austrian until 1783.
- The Spanish Netherlands (Brussels) are Spain's in 1700 (the source labelled them "Luxembourg").
- Habsburg Austria: 6.7M in 1700, 17.8M in 1750 (real ~18M with the Netherlands and Lombardy), 23.7M in 1800.
- Checks: techpace AUT and ESP clean; share_tune 1.02; no new flicker before 1850. Tools: `italy_owners.py`, `austria_pop_check.py`.

## Round: ideas from SunCalc, Open Infrastructure Map and Overpass Turbo
- **Real sunlight (SunCalc's method).** `sunPos`/`sunDir` in transport.js work out the sun's altitude and azimuth from latitude, day of year and solar hour. The city view's sun now follows them instead of a fixed arc: low and long in a London winter, nearly overhead in a Mexico City summer, midnight sun in the far north. A season picker (Today's date / Midwinter / Spring / Midsummer / Autumn) sits in the city toolbar. The world map keeps its northwest light on purpose: cartographic hillshading, so mountains don't look inverted.
- **Power layer (⚡).** `power.js` (built by `tools/build_power.py`): 1,149 stations from the WRI Global Power Plant Database v1.3 (CC BY 4.0, 500 MW and up, on the map) plus 27 hand-checked landmarks with real opening/closing years (Godalming 1881, Pearl Street 1882, Holborn Viaduct, Deptford, Adams/Niagara 1895, Battersea, Hoover Dam 1936, Grand Coulee 1942, Obninsk 1954, Calder Hall 1956, Shippingport, Chernobyl, Ratcliffe 2024…). Closures that are fact: British coal by 2024, German nuclear 2023 (German coal 2038 by law). Cooling towers, twin towers and a dome for nuclear, stacks, dams, wind turbines and solar panels, each on a glowing ring and sized by capacity. Animated links to the nearest city of 50,000+ are schematic, not surveyed routes. Known gap: the WRI list holds plants running around 2019, so closed plants are missing unless they are landmarks.
- **Battles layer (⚔).** `history.js`: 43 battles from Blenheim 1704 to Berlin 1945, each appearing in its year with a label and a ring that pulses for the first years. 24 positions come from OpenStreetMap (historic=battlefield, via the Overpass API: Hougoumont at Waterloo, Lochnagar Crater on the Somme, Omaha Beach…); the rest are compiled.
- **Canals.** 23 major canals through their real waypoints (Canal du Midi, Erie 1825, Rideau, Suez 1869, Kiel 1895, Panama 1914, St. Lawrence Seaway 1959, Main–Danube 1992…), shown with the sea lanes from their opening year, and closed ones (Ohio & Erie 1913, I&M 1933, C&O 1924) disappear.
- Credits for WRI, OpenStreetmap (ODbL) and SunCalc are on the sources page.
- Fixed: the city view toolbar could push "Back to map" off-screen at 1024–1440 px; it now wraps onto a second row when needed.
- Tools: `build_power.py`, `history_battles.py`, `power_layer_check.py`, `battles_layer_check.py`, `sun_math_check.py`, `cityview_toolbar_check.py`.

## Round: Austria-Hungary — Bosnia, Transylvania, Ukraine
- Bosnia-Herzegovina is Austria-Hungary's from 1878 (run by Vienna from the Congress of Berlin, annexed 1908); the source drew it as its own state until 1914.
- Transylvania is Habsburg from 1699 to 1918, its border on the Carpathian crest. The source had Brașov and Sibiu Ottoman, then Romanian. The Banat (Timișoara) is Habsburg from 1718.
- `POP_FIX` UKR: the series ran below the estimates for the lands of present-day Ukraine. Now about 28M in 1897, 35.2M in 1913 and 40.5M in 1939 (with the western regions), then the wartime fall.
- 13 cities added: Cluj-Napoca, Timișoara, Brașov, Oradea, Arad, Sibiu, Chernivtsi, Uzhhorod, Rijeka, Split, Mykolaiv (1789), Kherson (1778), Vinnytsia. The Habsburg lands of Transylvania, Bukovina and the Adriatic had no towns on the map.
- Austria(-Hungary): 1850 35.2M (real 36), 1900 44.4M (45.2), 1910 48.0M (51.4); was 43.1M in 1910.
- Checks: techpace AUT, TUR, RUS clean; city_scan sea 0, dup 0, cty 0; flicker only the 1938 Anschluss; share_tune 1.02. Tool: `danube_owners.py`.

## Round: the American frontier; Schleswig-Holstein; nation sweep
- New tool `tools/nation_pop_sweep.py`: every playable nation's population against standard figures at checkpoints.
- `SHARE_RULE` in engine.js: inside the present-day USA, a region's share leans more on its towns (weight 0.62, floor 0.1× land), because the country filled in from east to west. Before, French Louisiana (1800) took 1.9M and Mexico's northern territories (1830) 2.8M by land area alone.
- Schleswig-Holstein (Kiel) is no longer Danish after 1864 in later snapshots (Prussian, then German from 1871).
- Results: share_tune error 0.90 (was 1.02). USA 1776 2.6M (real 2.5), 1800 4.6 (5.3), 1850 23.2 (23.2). Mexico 1830 8.5M (was 9.7; real ~7 with the north). Denmark 1900 2.6M (was 3.2; real 2.5).
- The remaining sweep gaps are mostly the benchmark being narrower than the polity: Spain 1700 includes its Italian lands and the Netherlands; Sweden 1900 includes Norway; the Ottomans include Egypt and North Africa.
- Checks: techpace USA, MEX, DNK clean.

## Round: audit of the recent rounds, and art/design pass
Problems found in the earlier work and fixed:
- **Battle labels were world-sized 3D sprites**: huge up close, unreadable smudges from afar, drawn over city names in a different typeface. They are now part of the map's own label system (small red banners, newest battles first, placed above/below the marker so they never cover a city name; tap one for its note). Markers are smaller.
- **Phones never saw the new layers.** Phones start on the flat map, which had no canals, power stations or battlefields and no layer buttons. The flat map now draws all three and shows the layer buttons (railways, canals, roads, power, battles).
- **The title screen showed the interface and city labels through the dimmer.** `body.mode-start` was styled in CSS but never set by any code. It is now set while the title is up; labels, bars and the panel edge are hidden, the overlay is lighter, and the 3D map turns slowly behind the title.
- Power: "0 GW" before 1 GW (now MW); Ironbridge listed as 1,000 MW from 1932 (now A 200 MW 1932–69 and B 1,000 MW 1969–2015); 30 early and since-closed stations added (Waterside, Fisk Street, Lots Road, Keokuk, Zschornewitz, Ardnacrusha, Barking, Tilbury, Berkeley, Bradwell, Ferrybridge C, Didcot A, Longannet…), so 1930 has 29 stations/10.5 GW and 1960 has 82/67 GW. Station rings are thinner.
- Sources page said "356 urban areas" (now the live count); `BUILD` date bumped.
New art:
- Steam rises from cooling towers (coal and nuclear) when zoomed in; a battle in its year smokes and flashes with cannon fire.
Checks: playtest.py to 1937 clean, techpace FRA/USA clean, phone first turns clean, 0.17 ms per frame of traffic. Tools: `visual_audit.py`, `flat_layers_check.py`.

## Battle scenes, street walks and a new trailer (13 Dec 2026)

- **Battle scenes.** Every one of the 43 battles (Blenheim 1704 to Berlin 1945) opens as a scene: a parchment field map with the real terrain (rivers, ridges, towns, woods, forts), unit blocks for infantry, cavalry, artillery, ships, tanks and aircraft, and the battle replayed phase by phase with arrows, smoke where the lines meet, routs and a victor's banner. A side panel lists the two sides and their strength, **who was instrumental** (and what each did), **what decided it**, and the outcome. Open one by tapping a battlefield label (3D or flat map), from Menu → ⚔ Battles, or from the turn report.
  - Data: `battles1.js`, `battles2.js` (`BATTLE_INFO`, `BATTLE_NATS`); view: `battleview.js` (`openBattle(name)`, `battleList()`). The 3D map pauses while a scene is open.
- **Battles in the campaign.** When a battle falls in your turn, the turn report names it with a link to its scene; a nation that fought it gains or loses 2 stability.
- **Street walks.** City view → Street now walks you along a real street at eye height: walk/stop, look left/right, turn round, hop to another street, back up (arrow keys/WASD/Esc, or drag to look). The walker turns round at water, dead ends and obstacles. Starting points now prefer streets with houses on both sides and never face a landmark's blank wall.
- **Street-level facades.** The facade shader adds shop signs with lettering, shop doors, window sills, curtains, a plinth and sky reflected in the glass by day; shopfronts glow at night.
- **Trailer remade** (36 s, Motion artifact): new scene for battle scenes, street-level inset, fresh screenshots and counts. Capture scripts: `tools/trailer_capture.py`, `tools/trailer_capture2.py`.
- Checks: `playtest.py` to 1937 ERRS []; battle data validated (43 battles, positions in bounds); phone battle list and turn-report link tested.

## The whole world (branch `world`, December 2026)

The map now covers the whole world, and the game has 37 playable nations.

- **Map.** Equal Earth projection (central meridian 11° E, cut at the Bering Strait), 569 × 286 hexes of 61 km, the same size as before, so every hex is the same real area. Terrain comes from Köppen-Geiger climate classes with ETOPO1 heights and relief; coasts, lakes, glaciers, rivers and today's countries from Natural Earth; borders from the same 16 historical snapshots. Build it with `tools/world/` (see its README).
- **Countries.** `series.json` holds 191 countries. New ones use Gapminder for population, income and life expectancy and Maddison 2020 for income levels (`tools/world/build_series.py`). World population in the data: 0.65 bn in 1700, 1.62 bn in 1900, 7.86 bn in 2020.
- **Cities.** 287 more cities (`world.js`), 691 in all, each with populations from 1700 to 2060 and its districts.
- **Nations.** Added: Qing China, Japan, the Mughal Empire → India, Persia, Korea, Siam, Vietnam, Burma, Afghanistan, Ethiopia, Egypt, Saudi Arabia, South Africa, Brazil, Argentina, Chile, Gran Colombia → Colombia, Peru, Indonesia, Pakistan, Australia, New Zealand. Each has its rulers, two goals, real turning points (430 events in all), great people (146) and wonders (71).
- **Borders beyond the source maps** (`worldBorders()` in `world.js`): Latin American independence 1818–31, Brazil 1822, Australia 1901, New Zealand 1907, South Africa 1910, India and Pakistan 1947, Afghanistan 1747, Saudi Arabia 1932, Qing Taiwan and Manchuria, and a table of colonial rule with its handovers.
- **Home and overseas.** A nation's people, income per person, life expectancy and literacy are those of its home territory (the land joined to its capital, one sea tile allowed). Colonies are counted apart and add half their output to production.
- **Layers.** 219 more railway links, 70 roads, 68 air routes, 64 sea lanes (ships cross the map edge in the Pacific and pass Suez and Panama), 1,944 power stations, 12 more battle scenes (55 in all).
- **Checks on the world build:** `playtest.py` to 1937 ERRS []; `event_check.py` BAD []; `city_scan.py` sea 0, dup 0, cty 0; `flicker_scan.py` only real changes; research pacing clean to 2060 for Britain, China and Spain. Run the tools with `PORT=8766` against a server in the world copy.
- **Watch history** now flies the whole world in 19 stops (Mughal India 1707, Qing China 1750, the Americas 1825, Suez 1869, Africa 1900, Japan 1905, the end of empire 1947, China's coast 1985, and on to 2060).
- **HUD.** The population chip reads "Home · +N overseas" when a nation holds colonies.
- **Sea.** Faint meridians, parallels, the tropics and the map edge are drawn on the 3D sea.
- Final checks before release: `playtest.py` to 1937 ERRS [] on the finished build; all 37 nations start and play three turns; all 55 battle scenes open; tour and phone HUD checked.

## Renamed, and the Axis high tide of 1942 (13 Dec 2026)

- The game is now called **Ages of the World** (start screen, title plate, menu, page title, feedback email subject, trailer).
- **1942 snapshot** (`worldBorders()` in `world.js`): occupied land is drawn under the occupier from 1942 until the 1945 map. Europe: Poland, the Czech lands, Denmark, Norway, the Low Countries, northern and western France (Vichy keeps the south), the Baltic states, Belarus, Ukraine and Russia up to the late-1942 front (Leningrad, Moscow and the lower Volga stay Soviet); Slovakia and Croatia as their own states; Italian Albania and most of Greece; Romanian and Bulgarian zones. Asia: the Philippines, Malaya, Singapore, Hong Kong, the Dutch East Indies, Burma, northern New Guinea, the Solomons and occupied eastern China under Japan. Thailand and French-run Indochina keep their colours. Front lines are approximate.
- Checks after this change: all 37 nations start and play three turns, ERRS []; all 55 battle scenes open, no errors.

## Real coasts for every city, real streets for 230 (13 Dec 2026)

- **Base geometry for all 691 cities.** `tools/world/build_geo.py` builds a city's coastline, lakes, rivers, built-up outline and main roads from Natural Earth 10 m, in the format of the first 145 `geo/<city>.json` files (checked against them: Paris, London, Cairo, New York and Istanbul give the same radius). 546 cities gained a file. The game loads all 691 from one pack, `geo/pack.json` (rebuild it after changing any `geo/<city>.json`); the per-city files stay for the build tools. The artifact holds at most 512 files and is now at 504, so new per-city files there need packing first.
- **Real streets and centre buildings for 86 more cities** (230 in all, 229 with real centre buildings), from BBBike's ready OpenStreetMap extracts: Tokyo, Delhi, Beijing, Mumbai, Seoul, Bangkok, Ho Chi Minh City, Singapore, Phnom Penh, Ulaanbaatar, Sydney, Melbourne, Brisbane, Perth, Adelaide, Canberra, Auckland, Buenos Aires, Rio de Janeiro, Lima, Bogotá, Santiago, Montevideo, La Paz, Cusco, Curitiba, Porto Alegre, Johannesburg, Cape Town, Beirut, Jerusalem and 55 more in Europe and North America. `tools/batch.py` (streets) and `tools/world/core_batch.py` (buildings).
- Cities without a ready extract (Shanghai, Lagos, Cairo's neighbours and so on) keep generated streets on their real coast and rivers.
- **Regional building styles.** East Asia: grey tile roofs, timber and whitewash, temple halls with pagodas. South and South-East Asia: sandstone temples with stepped towers. Mosques for 30 more Muslim-majority countries, with green country and pitched roofs in the humid ones. Australia, New Zealand and South Africa use the North American palette.
- Checks: `playtest.py` to 1937 ERRS [] (run after the 1942 snapshot); city views opened without errors for Tokyo 1850/2020, Sydney, Seoul, Mumbai, Delhi 1900, Bangkok, Jakarta, Shanghai, Lagos, Kabul, Tampa and Paris.

## 30 more great cities on real streets; palace landmarks (13 Dec 2026)

- **Custom extracts** (`tools/bbrun.py`, then `tools/world/core_custom.py` for centre buildings): Shanghai, São Paulo, Osaka, Nagoya, Guangzhou, Shenzhen, Tianjin, Nanjing, Wuhan, Chengdu, Xi'an, Hangzhou, Suzhou, Shenyang, Harbin, Hong Kong, Taipei, Manila, Jakarta, Dhaka, Kolkata, Chennai, Bengaluru, Hyderabad, Surat, Lahore, Riyadh, Lagos, Kinshasa and Khartoum. 260 cities now have real streets, 259 real centre buildings. BBBike timed out on Chongqing, Karachi, Luanda and Ahmedabad; ten more of the 40 asked for were still queued when the run was stopped.
- **Centre buildings are packed** into 16 files, `geo/core/p0.json` … `p15.json` (`python3 tools/world/pack_geo.py` rebuilds them and `geo/pack.json`). The per-city files remain as build inputs. This freed 213 of the artifact's 512 file slots.
- **Landmarks.** Before about 1870, East Asian capitals show a palace hall on a stone terrace with a double-eaved roof (yellow tiles in China) and a tiled playhouse; South Asian ones a red sandstone fort-palace with a marble dome, in place of the domed capitol and opera house.
- **Research pacing** clean to 2060 for eight more nations: Persia, Korea, Siam, Ethiopia, Egypt, Argentina, Australia, Indonesia (14 of 37 checked).

## 387 cities on real streets (14 Dec 2026)

- **128 more cities** from BBBike custom extracts: all the largest cities of China, India, Pakistan, Indonesia, Japan, Brazil, Nigeria, the Gulf and East and West Africa that were still on generated streets, among them Chongqing, Karachi, Kuala Lumpur, Nairobi, Addis Ababa, Hanoi, Yangon, Kabul, Dubai, Caracas, Quito and La Paz (Bolivia). 387 cities have real streets, 386 real centre buildings; about 300 smaller ones remain.
- **Fix:** `tools/bbrun.py` matched finished extracts by a file name it worked out itself; the server rounds the box differently, so some never matched and timed out. It now also matches by extract name, and builds centre buildings from the same download.
- **Fix:** the Bolivian street extract had been applied to La Paz in Mexico (an empty file). Removed; La Paz (Bolivia) now has its own.
- **Sub-Saharan Africa palette** (`africa`): ochre and earth walls, thatch, tin and rust roofs.
- **Research pacing** clean to 2060 for 29 of 37 nations.

## 472 cities on real streets; every skyline on the map (14 Dec 2026, later)

- **85 more cities** on real streets (472 of 691; 471 with real centre buildings). Their street plans share 40 files, `geo/streets/q0.json` … `q39.json`, listed in `geo/streets/packidx.json`; `geo/streets/packed.json` names the cities packed this way and `tools/world/pack_geo.py` rebuilds the files. The first 387 keep one file each. The map service stopped answering after 85 of the 303 asked for; rerun `tools/bbrun.py` with the remaining slugs.
- **Fix: city skylines on the world map.** The tower and base-plate meshes were sized for the Atlantic build (1,600 towers, 200 plates), so most cities added since drew nothing. Now 8,000 and 900; cities above 8 million get up to five extra towers.
- **Fix: home territory.** A nation's home now includes every hex of the capital's own present-day country, so Indonesia's outer islands, Hawaii and Alaska count as home, not overseas (Indonesia 2020: 260 million at home, was 177).
- **Research pacing** has now run clean to 2060 for all 37 nations. `playtest.py` to 1937 ERRS [] after the engine change.

## Every city on real streets (15 Dec 2026)

- **The last 218 cities** now have real streets and centre buildings from BBBike extracts: 690 of 691 on real streets, 689 with real centre buildings. The one left is La Paz in Mexico (BBBike's `LaPaz` is Bolivia). All 303 cities added since the first 387 are packed in `geo/streets/q0.json` … `q39.json`, so the artifact needed no new file slots.
- **Packs are now compressed.** Uncompressed, the street packs would have taken the artifact past its 256 MiB limit (it serves no `.gz` files). Each `q<k>.json` is now `{"gz": base64 of gzipped JSON}` (45 MB → 21 MB); `fetchGzJson` in `cityview.js` unpacks it with `DecompressionStream`, which needs Safari 16.4 or later on iPhone. The artifact now holds about 243 of 256 MiB, so further large additions need the same treatment for the individual street files or the core packs.
- The map service allowed about 85 requests before asking for a 15-minute pause; `tools/bbrun.py` waited it out and retried on its own.
- **Fix:** `tools/build_streets.py` crashed when a city had only one main road of a class (Irkutsk); newer shapely refuses to line-merge a single line. It now skips the merge in that case.
- Checked in the city view (1800/1850 and 2020, no errors): A Coruña, Aberdeen, Akron, Irkutsk, Kanazawa, Acapulco, Louisbourg, Spokane, Vinnytsia, Rochester, Kandy, Bologna. The other 206 new cities were not opened one by one.

## All city data compressed (16 Dec 2026)

- **Every city file the game loads is now a compressed pack** (`{"gz": base64 of gzipped JSON}`, unpacked by `fetchGzJson` in `cityview.js`): `geo/pack.json`, the 16 centre-building packs `geo/core/p*.json` and street plans for all 690 cities in 80 packs `geo/streets/q0..q79.json`. The 387 single street files are no longer published; `geo/streets/packed.json` is gone (every city in `geo/streets/index.json` is packed).
- **Artifact:** 489 → 142 files, about 243 → 130 MiB of the 256 MiB limit. A street pack is 2.7–4.1 MB unpacked, about 1.3 MB to download.
- Checked in the city view (1850 and 2020, no errors): Guangzhou (largest street file), London, New York, Tokyo, Irkutsk, Kandy. The published files were compared with the local ones by checksum. Not opened in the live artifact itself.

## Trailer fact fixed, Indonesia rerun (16 Dec 2026)

- **Trailer:** the city scene said "Walk 145 real cities"; it now says "Walk 690 real cities" (scene text and its description in `modules/scenes.json`). The other figures in it still match the game: 37 nations, 691 cities, 55 battles, 430 events, 146 great people, seven map layers, 360 years. Its frames could not be rendered here (the Motion player is too large to fetch into this workspace), so the stills are still unviewed: scrub it on its page.
- **Research pacing for Indonesia** rerun after the home-territory fix: clean to 2060, every tech reached, no page errors.

## Every city on real streets, stable packs (16 Dec 2026)

- **La Paz (Mexico)** now has real streets and centre buildings (custom BBBike extract by its own box via `tools/bbrun.py la-paz`; the old name clash was only in `tools/batch.py`). All 691 cities now have real streets and real centre buildings.
- **`pack_geo.py` packs are now stable:** a city keeps the street pack listed for it in `geo/streets/packidx.json`, and only new cities go to the lightest pack. Adding La Paz changed one pack (`q40`) instead of reshuffling 75 (about 94 MB of re-upload).
- Checked in the city view (2020, no errors): La Paz (Mexico) on its bay, La Paz (Bolivia) unchanged, Miami (same pack).

## Gallery picture, era-right industry label (16 Dec 2026)

- **Gallery picture:** `thumb.jpg` (1200×630, Europe in 1900 on the 3D map), linked from `index.html` with `<link rel="artifact-thumbnail">`. Retake with a 1200×630 screenshot after `enterExplore(1900)` and `V3.glide` to `projectLL(10, 47)` at distance 5200.
- **Map label:** a city with a pharma district was called "Biotech city" in every year (Lyon in 1900). `cityTag` in `view3d.js` now says "Chemical city" before 1950, "Pharma city" to 1980, then "Biotech city".
- Checked: label values for six such cities in 1900, 1960 and 2000; Lyon reads "Chemical city" on the 1900 map; no page errors. Seen but left: at the widest European view London's label covers Paris's (it shows when zoomed in).

## Big cities keep their map label (16 Dec 2026)

- A city of 500 thousand or more whose label spot is taken now tries just below, just above, then left and right of its spot before it is left out (`updateLabels` in `view3d.js`). Paris now shows beside London at the wide Europe view in 1900 and 2020. Smaller cities still give way.
- `thumb.jpg` retaken with Paris labelled.
- Checked: Europe 1900 and 2020, India 1950, the United States 1960, no page errors.

## Finished: last content items and release check (16 Dec 2026)

- **Named parks and squares for 276 more cities.** Dated parks, gardens and squares within 5 km of each centre come from Wikidata (`tools/plans/wdpts.py`, with coordinates and founding or opening years); up to 4 parks and 3 squares per city, most-linked first. They live in `geo/plans.json` (compressed) and are added to `PLANS` when the first city opens. Sizes are approximate (a square 60 m, a park 150–220 m across), and the city view says so. The other 270 newer cities have no dated entries on Wikidata, so they show no named plan rather than invented dates. Source list: `tools/plans/wdpt_plans.json`.
- **Islamic world before 1870.** Government Plaza is a palace behind crenellated walls with a tiled gateway, an arcaded audience hall and a dome (turquoise in Persia and Central Asia, green tile in the Maghreb, lead grey in the Ottoman lands); Theater Square is a garden pavilion (talar) facing a long pool instead of a European theatre.
- **17 wonders that were drawn as a placeholder obelisk now have their own models:** Tōdai-ji, Chehel Sotoun, the Castles of Gondar, Jantar Mantar, Yuanmingyuan, the Grand Palace of Bangkok, Hwaseong, the Mosque of Muhammad Ali, Teatro Amazonas, Teatro Colón, Christ the Redeemer, the Sydney Harbour Bridge, the Sydney Opera House, the Aswan, Itaipu and Three Gorges dams, and Tokyo Skytree. Canals and railways listed as wonders no longer drop an obelisk into city views.
- **Regional city models on the world map.** Before the steel age the small city models take their region's colours and roofs (`STY` in `updateCities`, region from `window.cityStyle` in `cityview.js`): red-tiled gables around the Mediterranean, dark gables in the north, domes in the Islamic world and South Asia, tiered roofs in East Asia, thatch in Africa, a green dome on Orthodox cities. They fade to modern colours by 1960. Roof meshes have `frustumCulled = false` (they start empty).
- **Release check (all passed, no page errors):** all 37 nations start and play a turn; all 55 battle scenes open; 24 random cities open in the city view across 1720–2050; `tools/anach.mjs` finds no anachronisms; Isfahan, Istanbul, Cairo, Bangkok, Beijing, Kyoto, Rio, Sydney and Tokyo checked by eye. `tools/plan_sanity.mjs` flags only two known, intended cases: Lake Texcoco listed twice (it shrinks in 1850) and the Englischer Garten, which really runs about 5 km along the Isar.

## Historical city names, 1942 front, small islands, Africa before 1880 (16 Dec 2026)

- Cities carry the name they had in the year shown: Bombay before 1995, Constantinople before 1930, Edo before 1868, Petrograd and Leningrad, Stalingrad, Gorky, Kuybyshev, Keijō, Danzig, Königsberg and about 40 more (`HISTNAMES` and `cityName()` in engine.js). Map labels, the city panel and the 3D city view all use it.
- The 1942 eastern front now follows a traced line of mid-November 1942 positions (Leningrad siege ring, Rzhev salient, Voronezh, Stalingrad, the Caucasus front with the Black Sea coast still Soviet), and Finland holds East Karelia.
- Small inhabited islands that the source maps left blank now go to whoever holds most of that country (Indonesia's islands, Japan's outer islands, Hawaii and others).
- Africa between the 1830 and 1878 source maps: Egyptian Sudan from 1821 (Darfur from 1874) until the Mahdi, Old Oyo gone after 1836, Liberia from 1847, the Transvaal from 1852 and the Orange Free State from 1854; the Sokoto Caliphate has one name throughout.
- Checks: release check (37 nations, 55 battles, 24 cities, 0 errors). The live claude.ai page and the trailer were not checked in a real browser: the built-in browser needs a claude.ai sign-in that only the owner can do.

## Returning players get new versions at once; era names in the last places (16 Dec 2026)

- The GitHub Pages copy is now cache-proof: `tools/publish_pages.sh` runs `tools/stamp_build.py`, which adds `?v=<content hash>` to every script in `index.html` and a `<meta name="build">` hash over the data files. `vq()` in engine.js adds that stamp to data fetches (grid, series, geo packs). A browser fetches a file again exactly when it changed. The claude.ai artifact is served under a new address on each publish and is not stamped (`vq()` does nothing there).
- Era city names now also show in the city view's Citizens row, the "Your cities" list, the "Visit your capital" button on new-age cards, and the message when a work is built.
- Checks: release check 0 errors; phone first turns clean; a Japan game in 1700 lists Edo. The tester page was opened in the owner's real browser after publishing: era names (Constantinople, Smyrna, Danzig, Kiev, Tiflis) show in 1700.

## More era city names (16 Dec 2026, evening)

- `HISTNAMES` now covers 106 cities (was 53). New: Habsburg-era names in Central Europe (Laibach, Agram, Fiume, Temesvár, Kolozsvár/Cluj, Nagyvárad, Hermannstadt, Kronstadt and Orașul Stalin, Ungvár, Czernowitz, Posen, Litzmannstadt 1940–45); Helsingfors and Åbo before 1917; Chinese names in the older English spelling before 1949 (Nanking, Chungking, Sian, Tientsin, Tsingtao, Amoy, Foochow, Soochow, Hangchow), Hankow before Wuhan (1927), Mukden, Dalny/Dairen, Tihwa; Japanese-era Heijō, Fusan, Taikyū, Takao; Soviet and Russian names (Novonikolayevsk, Aleksandrovsk/Zaporozhye, Kishinev, Vinnitsa, Stavropol before Togliatti, Brezhnev 1982–88, Molotovsk, Erivan, Akmolinsk/Tselinograd/Akmola/Nur-Sultan, Poltoratsk/Ashkhabad), Karl-Marx-Stadt, Angora, Trebizond, Philippopolis, Küstendje, Tananarive, Kutaraja, Tourane, Cap-Français, Ciudad Trujillo, Berlin (Ontario) before 1916 and Fort William before Thunder Bay.
- Fixes: Kinshasa is Kinshasa before Léopoldville was founded (1881); Lviv is Lwów before 1772 and Lvov 1945–91; Vilnius is Wilno before 1795.
- Checks: release check 0 errors; phone first turns clean (rerun alone after a pop-up timing hiccup); `tools/anach.mjs` none; Central Europe 1900 shows Lemberg, Kolozsvár, Agram, Vilna, Kishinev, Vinnitsa, Salonica.

## Capitals that ended, Jaffa and Rawalpindi (16 Dec 2026, night)

- The "Capital" tag on the world map now ends when the state it served ended: `GOV_END` in view3d.js (Kokand 1876, Jodhpur 1949, Karlsruhe 1945, Hermannstadt/Sibiu 1867, Kassel 1945, Brunswick 1946, Kandy 1815, Gondar 1855, Murshidabad 1772, Ayutthaya 1767, Mandalay 1885, Hue 1945, Sokoto 1903, Benin City 1897, Kumasi 1902, Mysore 1947). The tag still means any seat of government (state and provincial capitals keep it).
- Tel Aviv is Jaffa before 1909, and Islamabad is Rawalpindi before 1961 (the series before then is the twin city's).
- Audit of founding years: every other city with people before its modern founding stands on an older town (old Stevenage, Shenzhen market town, Kinshasa village, Baotou, Honolulu), so those stay.
- Checks: release check 0 errors; phone first turns clean; playtest to 1937 ERRS [].

## Battle maps: names placed clear of each other; trailer stills retaken (21 Dec 2026)

- Battle maps (`battleview.js`) now place labels instead of stamping them: every unit flag and label drawn in a frame is recorded, place names (towns, ridges, woods, rivers, seas) go after the flags and step off any flag that would hide them, and each unit's name tries below, above, right and left of its flag and takes the first spot that covers nothing. Before, Waterloo showed "Uxbridge" over "Grand battery" and HOUGOUMONT under a flag; Gettysburg hid Cemetery Ridge and Little Round Top; Normandy hid Pointe du Hoc and Sainte-Mère-Église.
- The trailer was viewed for the first time, rendered in the real viewer with its own database and pictures: all seven scenes play, 36 seconds. Its map stills were from before the era names, so `tools/trailer_capture4.py` retook them (Constantinople, Edo, Peking, Canton, Madras, Calcutta, Bombay, Bangalore, Saigon now show), along with the two Waterloo stills with the new label placement; the new pictures replaced the old ones in the trailer.
- Checks: release check 0 errors; every phase of all 55 battles steps without errors.
- The live claude.ai game (all 144 published files, fingerprints matching the repo) was opened in the real artifact viewer: the title screen and 3D map draw with no errors. The viewer revealed the page itself rather than on the game's own ready signal, so there may be a short wait before it appears.

## Works without WebGL; battle place names stay on the map (21 Dec 2026)

- Some browsers have WebGL switched off (blocked graphics drivers, older devices). The game used to throw at startup there and again on the 3D button or a city walk. Now view3d.js checks for WebGL first (`HAS_GL`): without it the game stays on its 2D map, the 3D button is greyed out with a tooltip, and opening a city says that walking the city needs WebGL instead of failing. Tested with WebGL off in Chrome: atlas, 3D button, city, Waterloo, a new France game and the history flight (2D) all run with no errors.
- Battle place names are kept inside the map's edges (Sainte-Mère-Église ran off the left side on a phone). Checked on a 390-pixel phone screen for Waterloo, Gettysburg and Normandy.
- Checks: release check 0 errors; phone first turns clean.

## Review: balance, first turns, difficulty, saves (21 Dec 2026, night)

The first review of the game as a game. `tools/balance.py` plays whole campaigns (1700–2060) with simple players (passive, casual, builder, warrior) for every nation; before this round a player who bought the cheapest thing each turn built 35–62 wonders, hit the ×3 economy cap and got an S by +180–280% with the great powers.

- **Prices.** Everything is priced from `plainProd()`, the economy's output before focus, policies, wonders and stability, so production bonuses really buy more (they used to raise prices by the same amount). Wonders cost 2–12 turns of plain output by how grand they are, +12% for each you own; before, 0.1 turns for Britain in 1900 and up to 2,209 for Sweden.
- **Culture** pays for repeatable cultural works (`CULT`: World's Fair, Academy, Cultural Mission, Golden Age of the Arts) once policy slots are full; thousands used to pile up unused.
- **Ambitions** are worth 2.5% of the legacy the nation would earn by following history (its own what-ifs 4%) instead of a flat 40/60; New Zealand used to get an A for only pressing End Turn.
- **Victories:** Science needs every technology and 25 of them before history; Culture needs 20 wonders and cultural works. Targets and grades scale with the length of the nation's game (`gameLen`). Progress shows in the nation panel.
- **Difficulty:** Relaxed, Standard, Demanding (`DIFF`): prices, growth, how often hostile powers act.
- **First-turn guide** (`COACH`): five short steps that point at the real buttons, once per browser, replacing the page-long help panel; the menu restarts it.
- **Saves:** one game per nation (`slotOf`), a Saved games screen, and a question before starting over. Old saves load as before.
- Phone: End Turn on one line, production shown with decimals for small economies, projects listed before wonders. The help text's old numbers were corrected.
- **Bug:** leaving a city while it was still loading reopened it over the map (`openSeq` in cityview.js).
- Result over all 37 nations on Standard: only End Turn gives C or D, building well gives B to S; constant war does worse than building. `tools/coach_check.py` plays the guide with real taps on a phone and a desktop screen.
- Checks: release check 0 errors on the final code (37 nations, 55 battles, 24 cities); playtest to 1937 ERRS []; phone first turns and anachronism scan clean; a save from the older version loads.

## Graphic art of the whole game (21–22 Dec 2026)

Everything one sees was drawn again; rules, numbers and data are unchanged. All of it is geometry and shaders made in code: no outside pictures or models.

**World map in 3D** (`terrain3d.js`, `view3d.js`, `mapkit.js`)
- One sculpted landscape instead of hex prisms: relief from real elevation, snow lines, forests with real trees, farmland whose style follows region and age (`tillage` in mapart.js), rivers with bends, lakes, a sea with waves and sun glint, surf and beaches drawn by the slope of the ground.
- **Shores wander.** `MapGL.shore(x, z)` (mapgl.js) gives the drift near a shore; the ground at a spot is taken from where the drift carries it (`drift` in `buildTerrain`). Hexes a shore runs through, hills and mountains are built finely (`LV` = `FINE`), the rest as plain fans of six; `T.heightAt` is the same sum the mesh is built from. Rivers, roads, railways and sea lanes are bent back with `MapGL.unshore`, so they keep to their side.
- **Frontiers, woods and deserts wander** in the terrain's shader (`wander`, `bioAt`), as they do on the flat map; frontiers settle onto the hexes as the eye comes near. The player's land is lined in gold by the same shader (`paintHighlight`).
- Towns of nine regions laid out street by street, harbours, mines and power works, trains, cars, ships and aircraft of each age, 80 wonder models (`wonders3d.js`).

- **Woods in three depths** (`treeFar`): the ground's own colour far away, standing trees near by; only what the eye sees is drawn, trains, ships and aircraft only where one looks. A quarter of the triangles for the same picture.
- **Slow cards**: `lighter(ms)` in `view3d.js` measures the frames and lowers first the sharpness (2 → 1.5 → 1.2 → 1), then the shadow map, never the models. `window.V3_KEEP = 1` switches that off (used by the picture tools).

**Flat map** (`mapgl.js`, `mapart.js`, `towns2d.js`)
- Painted by one WebGL 2 shader at the full sharpness of the screen at every zoom; `mapart.js` stays as the fallback (`window.NO_MAPGL = 1` forces it, `HAS_GL` is false without WebGL). Resolution drops while the map moves on slow cards. Towns are pictures of small 3D models by region, age and size (`townPicture`, also used in lists through `townTag`).

**Names of the nations** (`names.js`): written across the land each holds, bent along its longest way, short name where the full title would be too small (`SHORT`). The flat map writes them letter by letter, the 3D map lays them on the ground (`updateNames`). Town labels step aside for the letters. No two names cross: the greater land writes first, a lesser one takes another line, its deepest spot or a smaller size, and where it has no room the greater one moves (`crosses`, `settle` in `layout`).

**Cities** (`cityview.js`, `citykit.js`, `ao.js`): regional houses and landmarks, lit shop fronts, painted streets, real skies, bridges that reach both banks, trees, cars and people in detail only near the camera, soft contact shadows.
- **The streets of each country** (`streetlife.js`; `traffic` and `parkedCars` in `cityview.js`): beside carts, coaches, cars, buses and trams go what the country really had on its roads in that year – sedan chairs in Paris before 1810 and in Beijing until 1915, kago chairs in Edo, palanquins, ox carts, elephants with a howdah and cows in India, laden camels in Cairo, Isfahan and old Beijing, donkeys round the Mediterranean, llamas in Cusco and La Paz, covered wagons in the American West and at the Cape, hansom cabs and horse buses in Victorian London, rickshaws from 1870, cycle rickshaws, three-wheelers, jeepneys, bicycles (a river of them in Beijing in 1975), scooters, taxis in their colours (yellow in New York and Kolkata, black in London), buses and trams in the paint of the country, old Chevrolets in Havana. `localLife(cc, y, city, popK)` holds the table (shares of the traffic with the years they came and went), `lifeGeo(kind, level, cc, y, seed)` builds each at three depths with people in the dress of the country. Everyone drives on the side of the road that was the rule there and then (`keepsLeft`) and keeps behind the one ahead (`flow`); round the walker the street fills up (`gather`). Cars stand along the kerb: in America since the twenties, in Europe since the fifties, elsewhere since the sixties. Dev sheet: `_sl.html`.
- **On the open road** (`wayfarers` in `cityview.js`): riders, coaches, ox carts, people on foot with their bundles and camel trains on the country roads and lanes of the older ages, cars and lorries on four lanes of the motorways from the fifties. By night (`vehicleLamps`) coaches carry lanterns, cars white lamps in front and red ones behind with their light on the road, and trams and buses are lit.
- **Fields and herds** (`fieldAt`, `pastoral`, `groves` in `cityview.js`; `pastures` in `streetlife.js`): the ground shader and `fieldAt()` reckon the same field at every place, so people stand where they belong. Sheep, goats, cattle in the coats of their country, horses, camels and llamas graze on the pastures with herders and dogs; ploughs with horses, oxen or a water buffalo go up and down the brown fields, and tractors from the year they came to each country (`TRACTOR`); mowers cut the standing corn and leave sheaves; rice is planted in fields that stand under water and mirror the sky (`riceLand`), olives grow in their rows round the Mediterranean (`groveLand`), vines where wine is made (`vineLand`). In the snow all of them stay at home.
- **Woods close by** (`thicket`): within some ninety metres of the eye the clumps of crowns step aside for single trees with trunks, boughs and leaves, on a floor of fallen leaves; woods keep off roads and lanes.
- **Dry and open countries** (`LANDS` / `landOf` in `cityview.js`): prairie, meseta, steppe, highveld, Anatolia, the Punjab and so on have fewer woods and a ground that turns to straw in summer; the snow line of the mountains follows the latitude.
- **Set right by year** (`cityview.js`, `citykit.js`): steam mills with chimneys only from the year the country had them (`STEAMY`), glass fronts only from 1953, towns whose law kept the houses low (Los Angeles until 1957, Washington, Boston), masts and slips of the pen in the open map that stood there as office towers (`TALLFIX`), palaces and medersas of the Maghreb with green pyramid roofs instead of onion domes (`dar`, `medersa`).
- **Sky and walls** (`cityview.js`): heaped clouds from soft layers of noise, bent by a wider one and lit from the side of the sun; retaining walls on the terraces in rough courses of stone (`masonry`). `ao.js` reads the depth in the middle of full-size pixels, so level ground shows no dark bands.
- **People** (`folk.js`): dressed by the wardrobe of `stage.js` (`dress`) for the country and the year; countries without one borrow a neighbour's (`LIKE`). They really walk: every point of a figure knows its part (`aSw`: leg, knee, arm, dye) and the shader turns hip, knee and shoulder with the ground that is covered, so no foot slides. Every person has a main colour of their own (`folkHue`). Three depths of detail plus one with a face within 10 m, built only when somebody comes that near (`star` in `flock`). At street level the crowd keeps up with the walker (`seek` in `traffic`); guests sit at café tables, others stand in talk.
- **Fronts by region and year**: `uLand` in the facade shader draws paper lattice, lacquer and studs (China and its neighbours), slats and hanging cloth (Japan), turned-wood screens and plank doors (Islamic lands, South Asia, Africa, colonial Latin America); shares fall as western fashion arrives. Small panes before 1836 elsewhere.
- **Ground**: `built.gy(x, z)` is the height of pavement, lawn, square, street or bare earth at any spot (raster of all plates, plus the motorway bank); people, vehicles, furniture and lamps stand on it.
- **Trees**: the nearest 38 (phone: 12), those ahead first, are drawn leaf by leaf (`treeFine`), the next 150 carry sprays, the rest are simple; `F.skip` hides the simple tree meanwhile.
- **Quays** (`quays`): wherever a town stands on water, the edge of the water mask is walked (marching squares) and gets a dressed stone wall with coping and a parapet or an iron railing; bridges keep their openings.
- **Street life**: carts, coaches and rickshaws have drivers (`driven`), horses step, pigeons sit on the squares and fly up (`pigeons`), lamps glow at the lamp head itself.
- **Where a walk begins** (`streetSpots`): 24–40 places are tried with short rays over the raster of houses (`built.solid`), in old towns every street corner after that; the best have open space, a long view, a landmark, water or a square ahead and no tree, wall or cart in the way, and one stands on the crown of a bridge looking along the river. Walkers climb bridges (`roadY`).
- **Old towns at their true size** (`geoSetup`): how far a town reached in its year comes from its people and the density of the time (`Dn`, 235 to the hectare in 1700, 42 in 2060), so Amsterdam in 1700 is 1.5 km across, not today's 11. The fisheye is gentle for small towns and strong for big ones (`r0`); *Then & Now* keeps the later year's projection (`LOCK`).
- **Water where it really runs** (`waters.js`): courses, widths, islands, lakes and shores of about sixty great cities (`WATERS`), the places of their palaces, cathedrals, theatres, universities and ports (`PLACES`) and their great bridges with the year each opened (`BRIDGES`; before 1975 only these cross wide water). Everywhere else the coarse world coast is moved to the harbour by itself and drawn soft. Canals of Amsterdam and Venice follow their real courses; where the picture is squeezed, a canal with no room for houses beside it is left out.
- **The middle of the town** (`infill`): ground that no block, street, square or landmark uses is filled with rows of houses, the widest gaps first, each set along the nearest street or canal. Streets that would run closer together than a row of houses is deep are left out (`realLines(…, thin)`). Landmarks reserve the ground they cover (`footOf`), wonders take their true places before anything else (`WSPOT`).
- **Old quarters keep their face**: `fabric(1914)` says how far the town of 1914 reaches in this year's picture; inside it walls, roofs, plots and storeys are the country's own (`OLDW`, `OLDR`, `PLOT`, `STOREYS`), with stepped and neck gables in the Netherlands, Belgium and the Hansa towns (`DUTCH`), brownstones in North America, mansards in France.
- **The old town in the middle** (`TOWN` in `cityview.js`): the map points of the world data often lie in a modern suburb (Conakry 20 km, Muscat 18, Bogotá 12, Khartoum 12, Quito 6 from the old town). 459 cities now have the middle of their old town as the centre of the view: main square, cathedral or first harbour; the hills were read again from there (`tools/world/build_relief.py`).
- **Sea and river on the right side** (`waters.js`): `SHORE` says for 103 harbour towns how far and in which direction the water lies, `BANK` the same for the river of 82 towns; the coarse coast or river of the world data is moved as a whole until it passes there (`toShore`, `toBank`). Drawn from their real outline: Port Jackson, Havana Bay, San Juan's islet, Valletta between its two harbours, the Golden Horn of Vladivostok, Bergen, St. John's, Mombasa Island, Lagos Island, Cartagena; new rivers for Saigon, Hue, Pyongyang, Brisbane, Melbourne, Bern, Lübeck, Salzburg, Hiroshima and others. A city with `WATERS` takes no shift unless it says `pull: 1`. `WIDTH` gives the great rivers of 99 towns their real width in metres (Mississippi, Volga, Danube, Hooghly, Mekong, Niger…), and `BRIDGES` now holds 147 towns: before the first bridge named there neither road, railway nor country lane crosses the great river (St. Louis has no bridge before 1874, Memphis none before 1892).
- **Town walls** (`townwalls.js`; `K.wallLine` in `cityview.js`; models `rampart bastion cityPortal exciseWall tollGate mudWall mudTower mudGate` in `citykit.js`): the walls of 120 towns on their real line with the year they came down: stone walls with towers, ramparts with bastions, ditches and guns, low customs walls with toll houses (Berlin, Paris, Madrid), walls of earth, Chinese and Korean walls with gate halls. They climb the hills, stop at the water, leave a gate where a high road passes, and palaces and railways keep off them. Then & Now names the wall that has gone.
- **Ships of their time** (`ships.js`: `sternwheeler sideWheeler steamFerry lighter`; `boats` in `cityview.js`): Mississippi sternwheelers with two chimneys and a red wheel, paddle steamers with sails before 1870, white excursion steamers on Volga, Rhine, Nile and Ganges, ferries and launches of the steam age, tarred barges with sacks, timber or hatch boards. Towns far from the sea see no ocean ships unless `DEEP` says they reach them; masts and high funnels turn back before a bridge. The modern ferry comes from 1962, the container ship from 1970.
- **The railway climbs to its bridges** (`q.lift`, `q.up` in `K.railway`): embankments up to 4.8 m, iron trusses on stone piers, trains that tilt with the slope; before the first bridge of the great river (`noBridge`) the line ends at the bank.
- **Smoke** (`smoke`): puffs leave the chimney small and thick, widen and thin out; hearths blue-grey, engines white, ships and works dark; there from the first picture on.
- **How high they built** (`TOP2`): before the lift no more than five or six floors, in America ten by 1900 and twelve to fourteen by 1930, elsewhere five to nine. **The whole footprint on dry ground** (`dry`): palaces, churches and campuses move aside instead of standing with one wing in the river. Real streets end where the houses end.
- **Where land and water meet**: `shoreField` (relief.js) measures every place's distance to the water once; hills come down to it on a finer net (`patch`) and end where the water begins, no longer in steps; paving is cut along the shore (`shorePlates`); quays lie across the water on the town's own bank (`K.port`), ships keep clear of moles and sights (`near` in `boats`); sights that belong to the water's edge stand there with their true share of water under them (`EDGE`). Beyond the drawn map the sea is water too (`farWet`): no village stands in it. Before 1930 no long bridge crosses open salt water (`strait`).
- **Harbour stores of each country** (`quay` in `citykit.js`, `st`): brick in the north, ochre with hipped tiles on the Mediterranean, stone khans, long godowns with a veranda, Chinese hongs between stepped fire walls, Japanese kura, timber sheds in Norway and young America.
- **Flat roofs** (`flatLand`): the Maghreb, Egypt, the Levant, Mesopotamia, Persia, Turkestan, inner Anatolia, Tibet and Malta; Tel Aviv is white and flat, Lhasa has its Jokhang (`gompa`), Kashgar a mosque instead of a pagoda. `STEPPE` lists the towns of the Islamic world that lie in ploughed land or savanna, not in sand (Casablanca, Fez, Jerusalem, Lahore, Bamako).
- **Towns look like the country they belonged to** (`AS`, `styled` in `cityview.js`; `cityStyle(c, year)` for both maps): Königsberg is a Prussian brick town until 1945 (with the Kneiphof and its seven bridges), Lviv and Transylvania Central European, Sofia, Belgrade and Thessaloniki Ottoman towns until they left the empire, Yerevan a Persian one until 1828, Harbin Russian, Qingdao German; Los Angeles, San Antonio and Santa Fe Mexican, New Orleans Creole until 1862, Kingston and Georgetown of white boards. With `1` only the buildings change, people and carts stay those of the land. New manners of building: Ukrainian and Romanian `khata`, Mongolian felt tents in their yards (`ger`), red brick in Antananarivo, white baroque churches in Brazil.
- **Batavia** (`EARLY`): until 1808 Jakarta is the walled Dutch town at the river mouth with its canals; other towns that moved can be added there.
- **Before the town** (`founded.js`: `FOUNDED`, `campKind`; `camp` in `cityview.js`): a town that is not founded yet shows the open country with its real hills and a camp or village of the people who lived there, 19 kinds of house: tipis, Iroquois longhouses inside a palisade, bark wigwams, earth lodges, Wichita grass houses, cedar plank houses, chickees, thatched daub houses, Zulu and Maasai homesteads round the cattle fold, great houses of Brazil, whare, gunyahs, toldos, black tents, yurts, skin tents, with fires, people, beasts, fences and canoes. 226 real founding years: between the founding and the first population figure a small place is drawn.
- **American and Australian towns** (`NW9`, `FRAME`, `subAt`, `midK`): timber houses with porches, gardens and picket fences round a small brick centre (before 1870 almost the whole town), business blocks with parapets instead of brown lids, streets of beaten earth until about 1922 in the smaller towns, wooden churches with a steeple, small courthouses.
- **High buildings of American towns** (`tops9`): they stand where they really stand and as high as they are; an unknown year is estimated, `PREWAR` says how many stood by 1932. Provo has none, Tulsa six by 1930.
- **How high a country built after 1945** (`RISE`): six floors in China before 1982, low towns in India, Africa and the Gulf before the boom, towers later. New towns (`NEWT`: Milton Keynes, Almere, Los Alamos and others) are garden suburbs with a modern church.
- **Every wonder in its own town** (`nearestTown`): St Paul's no longer stood in Stevenage too, Cologne Cathedral in Wuppertal, the Vittoriano in Latina. A wonder more than 24 km away stands outside the houses on its real side; the Hoover Dam only on the world map.
- **Small stations** (`depot`) in towns below about 70,000 people: a low house, two platforms, a canopy, a water tower. Soviet new towns have a palace of culture (`dkHall`) instead of a cathedral.
- **The white cliffs of Dover** (`chalk`), Shuri Castle and red roofs in Naha, the red brick government house in Sapporo, one bridge at most in a small town of old, no ocean ships on lakes or in small harbours.
- **Memory**: data files hold several cities each; `packOf` keeps the last four files, `trim` the last few cities, so a long game with many visits stays near 380 MB of heap instead of growing by 10–20 MB with every town.
- **False heights**: the elevation tiles hold a few towers that are not there (444 m in the middle of Reykjavik, 298 m in the Pearl River at Guangzhou); `MEND` in `tools/world/build_relief.py` takes them out in 14 cities.
- **Iceland and the high Andes** are bare of woods; Reykjavik has white houses under coloured iron roofs, a white church and no towers before 2003; old Quebec is built of grey stone; Jerusalem has flat roofs of stone until the 1920s. The first look into a city no longer stands behind trees.
- **Flat roofs** (`flatTop`) of the south and east carry a parapet, a stair hut, water tanks, washing and dishes; solar panels spread by year and region (`solarP`), glass fronts too (`glassP`). Round the palace of Beijing the courtyard lanes are kept, and the Great Hall stands beside it.
- **Streets**: carriageways run on through the crossings, squares are paved in stone; the chief streets cross the railway on the level between gates (`levelCrossings`), the others end at the fence; no street runs through a palace or a church (`l.wet`). Container ports lie outside the old town, all in one place, and only at open water.
- **Few faces far away**: `flock(hi, lo, …)` draws what is near in full and the rest simply, `lite(geometry, cell)` makes the simple version of any model by itself, bridges are `THREE.LOD` in groups, boxes only have the sides one can see (`boxOf`). Paris 2020 from the air fell from 1.65 to about 0.7 million triangles.
- **Roofs** (`roofKit`): gable, hip, mansard, stepped and necked, with eaves, dormers, chimneys and pantiles, slates or thatch drawn by the shader.
- **The lie of the land** (`relief.js`, data `geo/relief/h0–15.json`, 5 MB in all, one pack per city opened): the real hills and mountains round all 691 cities out to 165 km, from public elevation tiles. `tools/world/build_relief.py` keeps two sheets per city in rings that widen with the distance (400 m–30 km, 30–165 km), in metres above the floor the town stands on (gentle rises and tablelands count as level), and removes the false towers the source holds (`clean`; 32 km at Albany). `lieOfLand(G, …)` turns them into the ground of the city view: small hills are drawn steeper than large ones (`grow`), far ranges are raised so that they stand above the horizon as they do from the street (`tall`); then `tame` lowers a lone mountain as a whole and eases its sides until no slope is much steeper than it is in life. The middle of a town is level ground, but a hill too steep to be built over stays a hill (Namsan, Lycabettus, Arthur's Seat, the Gellért Hill). Plain, woods and mountains fade into one haze (`uHz`). `h(x, z)` is the height anywhere, `level`/`along` flatten the ground under palaces, harbours and the railway, `block`/`terrace` set blocks of houses on terraces with a wall under them (too steep: woods), roads are draped over the slopes (`G.drape`), railways and motorways go through them (`mouths`). The slopes share `groundMat` (`#ifdef HILL`): woods up to the tree line of the latitude (`treeLine`), meadow, rock by the true slope, snow. `bestSide` opens a city with the mountains behind it, `LOOK` holds the famous views (Naples to Vesuvius, Tokyo to Fuji) as compass bearings. Beyond the town the fisheye ends and coasts, rivers and mountains keep their shape. Heights: Terrain Tiles on AWS (SRTM, GMTED2010, ETOPO1, EU-DEM and national models; full credits in the help panel).
- **The sights** (`marks.js`, `marks2.js`, `marks3.js`, parts in `markkit.js`): 479 models of what everyone looks for first in 314 cities – Colosseum, Acropolis, pyramids, Taj Mahal, Hagia Sophia, St Basil's, Potala, the great minsters, castles on their rocks, pagodas, gates, television towers, the skyscrapers of New York, Chicago and Shanghai. `SIGHTS`, `SIGHTS2` and `SIGHTS3` give each its true place, its years (the Twin Towers 1973–2001, the Porcelain Tower of Nanjing until 1856, the Frauenkirche of Dresden without 1945–2005), the bearing of its front and its scale; `tall` ones stand at their real height in metres, `top` on the hilltop, `sea` in the water, `span` across the river (Tower Bridge). One with a district in the eighth column (`'FAITH'`, `'GOV'`) stands for that district's own building. `STAGE*` hold the ages of one that changed (Sagrada Família, Reichstag, the dome of Hiroshima). On the 3D world map the best-known sight of a town with no more than one wonder stands beside it when one comes near (`tickMarks` in view3d.js; built one at a time, let go again far away; `SIZE` keeps its place, made by `node tools/mark_sizes.mjs`). They take their ground before the ordinary landmarks do and have a button under the city (`focus('S:…')`).
- **Towers and estates**: masonry towers up to 1957 come in four forms (slab, shaft on a base, wedding cake, stepped spire; `buildTower`), pale with a spire in the Soviet lands and China; the taller of two neighbours keeps its place and gets the broader foot (`gapOf`), so that none becomes a needle. From the 1950s the outer blocks fill with the country's own kind of flats (`ESTATE`: first year, share, slabs or towers, colours). A town with a famous television tower gets a broadcasting house without one (`TVT`).
- **The opening view** steps back until the tops of the towers, sights and wonders are in the picture (`built.tops`).
- **The land around** (`country.js`): lanes, villages, farms and fields up to the horizon, woods crown by crown (`woodland`; few in the Netherlands, `WOODS`), windmills, whole outer quarters (`suburbs`), river valleys that are greener. Slow parts are drawn only where one looks.
- **Boats** by region and age: gondolas, sampans, punts, tjalks, sloops, sailing barges, steamers, ferries; Venice has the campanile and the doge's palace, Chinese towns their brick walls and gate towers.
- **Light**: the hour of the opening view is the one that lights the city's front from the side (`bestHour`); edges are smoothed in the last step (`ao.js`).
- **Shopping centres and pools** (`malls`, `built.lot`): from 1958 American and Australian suburbs get shopping centres with rows of parked cars, and swimming pools in the gardens.
- **Outskirts of the south** (`TIGHT`, `tightCol`): in South Asia, the Islamic world, Africa and Latin America the outer quarters are small houses built wall to wall on bare ground, not garden suburbs. Before 1885 African towns have an open meeting house (`palaver`) instead of a town hall.
- **Canals through the towns** (`TOWNCANALS` in `waters.js`): the Erie Canal in Syracuse and Rochester, the Miami and Erie Canal in Cincinnati and Dayton, the Washington City Canal, the Lachine Canal, Regent's Canal, the Canal Saint-Martin, the Senne in Brussels, the Khalig in Cairo and others, each from its first year until it was filled in. `LINEW`: wonders that are lines on the land (canals, railways, tunnels) no longer keep an empty square free in the middle of a town.
- **Trees of each land** (`TREES`, `PARKTREES`, `STREETTREE`; models in `citykit.js`): saguaros in the Sonoran desert, tree yuccas in the Mojave and Chihuahua, gum trees in Australia, baobabs in the savanna, poplars and planes in Persia and Central Asia, acacias in the Sahel, and drifts of dry bushes (`brush`) in dry country. Dry hills are nearly bare (`sere`).
- **The far north** (`TAIGA`): towns such as Yellowknife, Timmins or Yakutsk lie in forest or tundra without ploughed fields; the land round Sudbury is bare while its smelters smoked (1902 to 1984).
- **Deserts the world grid does not know** (`DESERT9`): Lima, Trujillo, Arequipa, Las Vegas, Tucson and Ashgabat; flat roofs in Peru, white stone in Arequipa.
- **Style of high buildings**: by the year they were built, not the year shown. Stepped stone towers until about 1951, glass and concrete boxes after that, no twisting towers before 2003.
- **Tools for the pictures**: `tools/city_shots.py` draws single views of any city in any year, `tools/town_pictures.py` one small opening picture of many towns and `tools/town_sheet.py` puts them on labelled sheets; `tools/city_sweep.py` opens all 691 cities and prints page errors.
- **First look on a real graphics card** (23 Dec, a Mac with an Apple M5, in the browser pane of the Claude app): at 3024 × 1964 pixels the world map takes 15 to 20 ms a picture and a city 19 ms (New York 2020); a city opens in 0.6 to 1.8 seconds once its files are there. Two faults only showed there. The world map was still drawn behind an open city and took half of the time (37 ms a picture before): its loop in `view3d.js` now waits while `CityView.active`. And when the hour was moved by hand, the town glowed white for over a second, because the light of the surroundings was renewed only every 1.5 seconds: it now follows the sun (`envDir` in `sunUpdate`). The city canvas has no `antialias` of its own any more: the edges are smoothed in the composer's target.
- **While a city loads** (`veil`, `.cv-load`): the world stays in sight, the map flies towards the town and its name stands over it, with a way back; before this the screen was dark and empty, for half a minute on a slow line. The true outlines of the centre (`geo/core`, about 1 MB a city) are only fetched when a year from 2000 on is shown (`setYear`), so an older city needs half of the data.
- **Room for the picture**: on wide screens the notes of a city show the seven most telling lines, sights first (`NRANK`, `hudNotes`), and the rest opens on demand; the bar stays on one line; an eye button or the key H hides all panels (`.cv.bare`), on phones under the gear; thin golden scroll bars everywhere. Keys pressed in a city or at a battle no longer reach the game behind (Enter used to end the turn there).

**Pictures on the cards** (`stage.js` with `flags.js`, `ships.js`, `trains.js`, `machines.js`, `beasts.js`, `loft.js`, `planes.js`, `armour.js`, `motors.js`): every event, panel, great person, wonder and battle has a 3D scene built from its nation, year and place. The pictures needed at once (title, nations, guided flight, inventions, policies, wonders) are kept in `art/` as WebP. Make them again after changing the models: `python3 tools/art.py title|nations|tour|wonders|techs [name …]` with the game served on 8765; what each shows is in `tools/art_list.py`, `tools/tech_scenes.js`, `tools/wonder_scenes.js`.

**Battles** (`battle3d.js`, `battleview.js`): a model of the field on a table — relief, rivers, seas, woods, villages and the armies in miniature, in the dress of nation and year — with a switch back to the flat map. It falls back to the flat map by itself after repeated slow frames.

**Panels**: drawn icons (`icons.js`; emoji in the texts are replaced by them), period flags, painted banners, a medal in laurels at the end of the game (`gradeMedal`), a chronicle one can tap through (`chronicleSVG`). The fonts Cinzel and Inter are kept in `fonts/` (SIL Open Font License), so nothing is loaded from another site.

**Pictures of the game itself**: `OUT=folder python3 tools/trailer_capture5.py s1 s2 …` takes the stills of the trailer, `OUT=thumb.jpg AT=lon,lat,dist,year python3 tools/thumb.py` the gallery picture.

**Notes for tests**: in the workspace Chrome runs without a graphics card, so frames take seconds; `window.BV_FORCE3 = 1` keeps the battle model on regardless. `V3.stats()` gives the build time of the land, draw calls and triangles. Measured on one real graphics card (see "First look on a real graphics card"), never on a real phone.

## Borders for every year (24 Dec 2026)

The owner asked for the borders to be true to history. Until now the game drew 16 source maps, up to 68 years apart (1715, then 1783), with corrections for 71 more years laid over them at load. Whatever no correction had touched stood still until the next source map, so states that had ended lived on: Tibet was a country of its own until 1993, the Maratha Confederacy until 1878. That is gone. **The game now has its own map for every year from 1700 to 2026**, 286 different ones, made from dated rules.

**Where it is**
- `tools/world/borders/` holds the rules, one file for each part of the world (`asia_south.py`, `asia_west.py`, `asia_central.py`, `asia_east.py`, `asia_southeast.py`, `africa.py`, `europe.py`, `americas.py`, `oceania.py`, `peoples.py`), `tiles.py`, the places where an old border ran through a modern province, `states.py`, governments that ruled for years without being recognised, and `wars.py`, land held only by armies (read last, so it lies on top). A rule names a place (a modern province, a town, a box, a polygon or single tiles) and its owners with their years: `T(u('IN-PB'), 'MUG 1700|Sikh Misls 1763|Sikh Empire 1799|GBR 1849|IND 1947')`.
- `python3 tools/world/borders/build.py` (20 seconds) turns them into `borders.json` (208 KB): the map of 1700, then for every year what changed. It reads the file back and compares it with the rules, year by year.
- `loadBorders()` in `engine.js` reads it. The map of a year is unrolled when it is first asked for (0.4 ms); `POL[snapIndex(year)]` works as before. The old corrections at load (`worldBorders()` and its kin) are removed; `grid.json` no longer carries the snapshots (1.2 MB → 0.66 MB). Old saved games open: the numbers of the old states are unchanged.
- `STATE_ERA_NAMES` in `world.js` gives states their names through time (Upper Volta → Burkina Faso, Batavian Republic → Kingdom of Holland → Netherlands). States without a colour of their own get one that differs from every neighbour's (`colours.py`).

**How the map decides**
- A tile belongs to whoever governed it. A protectorate counts as the protecting power's (Tunisia is French from 1881, Bukhara Russian from 1873, Korea Japanese from 1910). India's princely states keep their names until 1858; after that the subcontinent is British.
- Norway from 1814 to 1905 is part of "Sweden–Norway". Egypt keeps its name and colour from 1805 on, because it can be played.
- Both World Wars are drawn with their occupations and fronts: Germany in the west and east with the lines of 1914–17 and of 1941, 1942 and 1943, Austria-Hungary, Italy, the Ottoman east, Japan in China year by year from 1937, and their allies. So are the front lines of the Russian civil war (1918–22), the Spanish one (1936–38) and the American one, Russia's occupation of East Prussia 1758–62 and of Finland 1714–21, and Kuwait in 1990. The zones of 1945–49 in Germany are drawn, those in Austria are not.
- Conquests that most states do not recognise are named as such: "Russian-occupied Ukraine" (2014, 2022, 2025 and 2026 lines), "Moroccan-held Western Sahara", "Israeli-occupied West Bank".
- States that fought for their independence are on the map while they lasted: Vermont 1777–91, the Confederacy 1861–65 with the ground the Union armies took each year, the Taiping 1853–64, Texas, Serbia 1807–13, the Rif 1921–26. A playable nation does not lose the land to its rebels (`rebels` in the list of nations): the campaign asks about it in its own events. Not drawn: civil wars without a lasting line and secessions after 1945 that hardly anyone recognised (Katanga, Biafra).
- Land without a state carries the name of its people: 1,201 states and peoples in all, from the Yolŋu to the Comanche, in a light wash. "Nobody" is left only where nobody lived.
- After 2026 the borders are held as they are now.

**How it was checked**
- All 691 towns of the game were read through their whole line of owners, then some 600 places between them, then every tile of Europe.
- Every tile was compared by program with two scholarly sets of borders: **CShapes 2.0** (Schvitz et al., 1886–2012) and **Cliopatria** (Seshat, CC BY 4.0, 1700–1885). What still differs is a deliberate choice (Tibet's extent, Egypt, wartime occupations), a disputed desert or a tile that lies on the line itself. Neither set is part of the game.
- `python3 tools/flicker_scan.py` lists land that changes hands and comes straight back within three years; every case on the list is a real event. `tools/border_audit.py` prints fifty towns in key years.
- Sources for the places: Natural Earth provinces (public domain); the names of the peoples of 1700 from historical-basemaps.

**What followed from it in the game**
- Land goals and choices that keep land ("Texas", "Belgium", "Norway", "the Thirteen Colonies", "New Spain", "Algeria") were fitted to the new maps and pass `tools/hold_check.py` and `tools/hold_check_empires.py`. The Mughals become British India in 1858 and India in 1947.
- The balance was played through again for all 37 nations (passive, casual, builder): every grade is within its target.
- When the end of an empire brings three or more border cards in one turn (France in 1960: 17), the card has a third button that accepts them all.
- Fixed on the way: crisis and decision cards after 2025 could stop with an error (`sceneKind` in `scenes.js`).

## Facts, missing turning points, fronts and attitudes (24 Dec 2026, second part)

The order was "Make it accurate according to history". After the borders came everything else in the game that claims to be history.

**Texts.** Every event, battle, wonder, great person, ruler, invention, railway, sea lane and tour text was read for wrong dates and facts, and some sixty lines were corrected. Examples: until 1707 the first nation is called "England and Scotland" (it said "Kingdom of England" over all of Scotland); the Holy Roman Empire ends after Austerlitz (not Jena); Italy and the United States no longer get the card of August 1914, they join when they joined; the Royal Constitutions of Savoy are of 1723; Spain's treasure fleet sails from Cádiz; Bosphorus Bridge, Empire State Building and Tōdai-ji have their right superlatives; the scenarios after 2026 are marked as projections. Office-holders are those of December 2026.

**133 more events** (`turningpoints.js`, 564 in all). Many turning points were missing, above all outside Europe and in the 20th century: the Forty-Five, the Terror, Barbarossa, Pearl Harbor, the Anschluss, the Dzungar War, Tiananmen, Gwangju, the Bengal Famine, Bangladesh, Mosaddegh, the Six-Day War, Soweto, the Trial of the Juntas, Mabo … Crimes are named as what they were (the Armenians in 1915, the terror of 1937, the murder of the Jews), with the number of dead where historians agree on one. The ★ choice is what happened; taking it changes nothing in the data beyond what the data already contain. New events are only ever added at the end, because saved games remember events by their number. `tools/event_check.py` lists events without a ★, with unknown nations or without a picture.

**Fronts and occupations** (`tools/world/borders/wars.py`), see "Borders for every year". What an army holds for a few years does not make people compatriots: `LAND_OF_YEAR` in `engine.js` names years in which a nation is measured by the land of another year (France in 1940–44 keeps France), `HOME_OF_YEAR` years in which land held by arms counts as "abroad" (Germany 1914–18 and 1939–45, France in Germany 1945–49).

**Names.** 97 more towns change their name with the time (Strassburg, Hsinking, Charles Town, Yerba Buena, Syonan-to …; `HISTNAMES`), and so do more states (`ERA_NAMES`, `STATE_ERA_NAMES`): the Congo Free State, the Swiss Confederacy and the Helvetic Republic, the kingdoms and republics of Greece, Mataram split in 1755. New flags for the governments that are now on the map (`flags.js`).

**Mines, oilfields and canals.** The map shows 196 coalfields, iron mines, oil and gas fields and wind farms in all parts of the world, each from its opening year (Raniganj 1774, Baku 1871, Masjed Soleyman 1908, Ghawar 1951, Daqing 1960), and 64 canals instead of 23 (`history.js`): the Grand Canal of China, whose northern half is given up in 1901, the Ganges Canal, the Eider Canal before the Kiel Canal, the Ludwig Canal before the Main–Danube Canal.

**How states stood to each other** (`relations.js`). The attitude of each neighbour in the Diplomacy panel used to be a number made from its name, always the same. It now comes from a dated list for 459 pairs of states: in 1700 Sweden meets a hostile Russia and Denmark, in 1756 Austria and France become friends, in 1904 France and Britain. From turn to turn it moves as it did in history (`baseRel` in `diplomacy.js`); the player's wars, pacts and gifts are added on top and fade by three points a turn. Only a neighbour at war in history, or one you have wronged, invades (below 25), and a small country never loses more than its share of land in one blow (`few`); an ally that calls you to arms is attacked by its own worst enemy. Land that is occupied or run jointly is no partner in the panel (`NO_STATE`). Pairs without an entry are neutral.

**How it was checked.** `tools/event_check.py`: 564 events, none without a ★, with an unknown nation or without a picture; all 133 new pictures were looked at. Every town of the game whose owner, name or flag had changed was read again through all its years, and the new fronts were looked at on the map (1914–18, Russia 1918–21, Spain 1936–39, China 1937–44, Ukraine 2014–26). `tools/hold_check.py` and `tools/hold_check_empires.py`: the choices that keep land keep their towns. `tools/balance.py`: all 37 nations within the targets, grades as before (its players take no part in diplomacy). `tools/release_check.py`: 37 nations, 55 battles, 24 cities, 0 errors. First turns on a phone and the first-turn guide with real taps: no errors. A game saved by the version before opens and plays on. One whole game for each nation with every demand and offer of its neighbours answered ran without an error; the neighbours now act as in history more often than not: Russia attacks Sweden before 1721, Britain the Ottoman Empire in 1915, the United States Mexico in 1916.

## How many people, and where they lived; who could read; what they earned (24 Dec 2026, third part)

The population of a state used to be the sum of its parts of present-day countries, each part counted half by its land and half by its towns. Russia had 22 million people in 1700 that way (about 14.5 in truth), Mexico 8.5 million in 1830 (6.9), and on the Population lens every country was one flat colour, Siberia as full as Moscow.

**Now every land tile has its own number of people in every year** (`peopleOf` in `engine.js`, block "where the people lived"), and everything else is a sum over tiles: a state, a nation's home and its lands overseas, land bought, lost or conquered, the Population, Economic density and Population growth lenses.
- **How many people a country had.** `series.json` (Gapminder, UN) stands, except for 68 countries where it runs away from censuses and standard estimates: `tools/world/people/totals.py`, millions by year, entered by hand (Russia and its neighbours by the revisions from 1719 and the censuses of 1897, 1926 and 1939; China, Japan, India, Burma, Egypt, Ethiopia, the Danube lands, the Americas before 1850). With them come losses that a smooth series does not show: both World Wars, the Russian civil war and the famine of 1932–33, Ireland after 1845, Paraguay after its war of 1864–70, Algeria to 1872, Turkey and Syria to 1923, Iceland after Laki, Estonia after the plague of 1710. Serbia and Kosovo, and the two parts of Cyprus, had been counted twice.
- **In which part of the country they lived.** `tools/world/people/regions.py`: 280 regions of 62 countries with their people by year, from national censuses and, before them, standard estimates: the American South and West, Siberia, Congress Poland, Prussia's provinces, Piedmont, Manchuria, Java, Hausaland, Upper Burma … Only the proportions count.
- **Where within a region.** The towns of the game stand on their own tiles with their people of the year. The country people are spread by soil and climate and by the towns within reach (`RURAL`, a few numbers fitted to 109 known shares, such as Scotland in Britain in 1700, the South in the United States in 1860 or Siberia in Russia in 1897). So the Sahara, Amazonia, the Tibetan plateau and the American West before 1850 are all but empty.
- `python3 tools/world/people/build.py` writes `people.json` (72 KB) and names every corrected total that does not meet the series at its end.

**How it was checked.** `python3 tools/nation_pop_sweep.py` holds a table of the 37 nations at 170 dates and lists what is more than a fifth off; `… states 1700,1914 40` prints the largest states of a year, `… of Poland:1922,1938` one state through the years with the countries it is made of. The world adds up to 611 million in 1700, 945 in 1800, 1,590 in 1900, 2,498 in 1950 and 7,851 in 2020.

**Literacy** (`tools/world/literacy.py`). The old series came from a table that begins for many countries after 1970 and was held flat before that: 99% of Hungary and Ukraine could read in 1700, 79% of Portugal, 71% of Arabia. Now 185 countries have their own table by year, entered by hand from national censuses, UNESCO's surveys of 1953 and 1957, the Russian census of 1897 and the Soviet ones, Cipolla for about 1850 and signatures and church books before that (Hungary 6% in 1700, 36% in 1870, 85% in 1920; Russia 3%, 16%, 43%; Prussia's Germany 35%, 88%, 98%). After 2020 the gap to 100 closes by 2.2% a year. In the same script: eighteen single years of catastrophe in the life expectancy series that fell below 20 (Turkey 1915: 7 years, Fiji 1875: 1) are averaged over the five years of a turn.

**Income per person** (`tools/world/incomes.py`, run once). The base stays the Maddison Project Database 2020. Mended is what had been carried back before a country's first figure there: Qatar with 28,000 dollars a head in 1700 (it had been carried back from the oil years), Luxembourg with 10,400, and some forty countries below what a human being needs to live (about 650 dollars). Russia follows Broadberry & Korchmina (Journal of Economic History 2024), who find it as poor in the 1690s as in the 1880s with a peak in the 1760s (the values between are drawn through what the paper says in words, its table of decades was not at hand); Romania follows Maddison's own estimates of 2010, because the database of 2020 has it at half of bare subsistence.

**Peoples without a state** are not in any of these series. The Prosperity, Growth, Economic density, Life expectancy and Literacy lenses leave their land grey (`hexC`), and the panel of such a people shows only an estimated number of people. Before, the Cherokee of 1776 had the income and the schooling of the United States.

**Checked in the game.** `tools/balance.py`: 108 of 111 grades within the targets; France and Denmark with a casual player stay at D as before (+4%, +1%), Afghanistan is one step above (A instead of B). `tools/event_check.py`, `hold_check.py`, `hold_check_empires.py`, `first_turns_phone.py`, `coach_check.py`: no errors. `tools/release_check.py`: 37 nations, 55 battles, 24 cities, 0 errors. A game saved by the version before opens and plays on. The lenses were looked at on the flat and on the 3D map. Not repeated: the sweep through all 691 city views.

**Small things.** The "Capital" tag on the 3D map follows the dates of Dhaka, Vientiane, Bratislava, Zagreb, Ljubljana and Uzhhorod (`GOV_END` may now hold [ended, began again]).

**What stays uncertain.** The figures in `totals.py`, `regions.py` and `literacy.py` were entered by Claude from knowledge of the censuses and standard works, not looked up one by one: treat a single number as good to a few per cent at best, and correct it there if a source says otherwise. Before the first census every figure is an estimate; for Africa before 1900, for Persia, Siam, Burma and the peoples without a state the literature itself differs by a third and more. Regions before their first census keep its pattern unless something else is known. Income per person is still one figure for a whole present-day country.
