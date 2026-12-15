"""Download each BBBike city extract, build real blocks for the matching game city, delete the download."""
import json, os, subprocess, sys, time
GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MAP = {  # game city -> BBBike extract name
 'New York': 'NewYork', 'Philadelphia': 'Philadelphia', 'Washington': 'WashingtonDC', 'Chicago': 'Chicago', 'Miami': 'Miami', 'Dallas': 'Dallas',
 'Denver': 'Denver', 'Los Angeles': 'LosAngeles', 'San Francisco': 'SanFrancisco', 'San Jose': 'SanJose', 'Seattle': 'Seattle', 'Portland': 'Portland',
 'New Orleans': 'NewOrleans', 'Montreal': 'Montreal', 'Toronto': 'Toronto', 'Vancouver': 'Vancouver', 'Calgary': 'Calgary', 'Ottawa': 'Ottawa',
 'Halifax': 'Halifax', 'Mexico City': 'MexicoCity',
 'London': 'London', 'Manchester': 'Manchester', 'Liverpool': 'Liverpool', 'Birmingham': 'Birmingham', 'Leeds': 'Leeds', 'Glasgow': 'Glasgow',
 'Edinburgh': 'Edinburgh', 'Dublin': 'Dublin', 'Paris': 'Paris', 'Lyon': 'Lyon', 'Marseille': 'Marseille', 'Bordeaux': 'Bordeaux', 'Toulouse': 'Toulouse',
 'Brussels': 'Bruessel', 'Antwerp': 'Antwerpen', 'Amsterdam': 'Amsterdam', 'Rotterdam': 'Rotterdam', 'Berlin': 'Berlin', 'Hamburg': 'Hamburg',
 'Munich': 'Muenchen', 'Cologne': 'Koeln', 'Frankfurt': 'Frankfurt', 'Stuttgart': 'Stuttgart', 'Leipzig': 'Leipzig', 'Dresden': 'Dresden',
 'Vienna': 'Wien', 'Prague': 'Prag', 'Budapest': 'Budapest', 'Warsaw': 'Warsaw', 'Krakow': 'Cracow', 'Gdansk': 'Gdansk', 'Zurich': 'Zuerich',
 'Geneva': 'Genf', 'Madrid': 'Madrid', 'Barcelona': 'Barcelona', 'Lisbon': 'Lisbon', 'Porto': 'Porto', 'Turin': 'Turin', 'Copenhagen': 'Copenhagen',
 'Stockholm': 'Stockholm', 'Gothenburg': 'Goeteborg', 'Oslo': 'Oslo', 'Helsinki': 'Helsinki', 'Moscow': 'Moscow', 'St. Petersburg': 'SanktPetersburg',
 'Kyiv': 'Kiew', 'Minsk': 'Minsk', 'Riga': 'Riga', 'Tallinn': 'Tallinn', 'Sofia': 'Sofia', 'Istanbul': 'Istanbul', 'Cairo': 'Cairo',
 'Alexandria': 'Alexandria', 'Baghdad': 'Baghdad', 'Damascus': 'Damaskus', 'Tehran': 'Tehran', 'Baku': 'Baku',
 # world build and other cities BBBike has ready extracts for
 'Tokyo': 'Tokyo', 'Delhi': 'NewDelhi', 'Beijing': 'Beijing', 'Mumbai': 'Bombay', 'Buenos Aires': 'BuenosAires', 'Rio de Janeiro': 'RiodeJaneiro', 'Lima': 'Lima', 'Bogotá': 'Bogota', 'Bangkok': 'Bangkok', 'Seoul': 'Seoul', 'Ho Chi Minh City': 'Saigon', 'Santiago': 'Santiago', 'Johannesburg': 'Johannesburg', 'Singapore': 'Singapore', 'Melbourne': 'Melbourne', 'Sydney': 'Sydney', 'Cape Town': 'CapeTown', 'Porto Alegre': 'PortoAlegre', 'Curitiba': 'Curitiba', 'Brisbane': 'Brisbane', 'Beirut': 'Beirut', 'Perth': 'Perth', 'Adelaide': 'Adelaide', 'Auckland': 'Auckland', 'Montevideo': 'Montevideo', 'La Paz (Bolivia)': 'LaPaz', 'Jerusalem': 'Jerusalem', 'Phnom Penh': 'PhnomPenh', 'Ulaanbaatar': 'UlanBator', 'Canberra': 'Canberra', 'Zagreb': 'Zagreb', 'Sarajevo': 'Sarajewo', 'Ljubljana': 'Ljubljana', 'Cusco': 'Cusco', 'Austin': 'Austin', 'Memphis': 'Memphis', 'Sacramento': 'Sacramento', 'Orlando': 'Orlando', 'Tucson': 'Tucson', 'Albuquerque': 'Albuquerque', 'Providence': 'Providence', 'Bristol': 'Bristol', 'Sheffield': 'Sheffield', 'Hanover': 'Hannover', 'Nuremberg': 'Nuernberg', 'Bremen': 'Bremen', 'Düsseldorf': 'Duesseldorf', 'Poznań': 'Poznan', 'Wrocław': 'Wroclaw', 'Łódź': 'Lodz', 'Szczecin': 'Szczecin', 'Graz': 'Graz', 'Malmö': 'Malmoe', 'Trondheim': 'Trondheim', 'Utrecht': 'Utrecht', 'The Hague': 'DenHaag', 'Basel': 'Basel', 'Bern': 'Bern', 'Strasbourg': 'Strassburg', 'Montpellier': 'Montpellier', 'Cork': 'Cork', 'Victoria': 'Victoria', 'Madison': 'Madison', 'Huntsville': 'Huntsville', 'Salzburg': 'Salzburg', 'Magdeburg': 'Magdeburg', 'Kiel': 'Kiel', 'Rostock': 'Rostock', 'Mannheim': 'Mannheim', 'Karlsruhe': 'Karlsruhe', 'Aachen': 'Aachen', 'Ghent': 'Gent', 'Aarhus': 'Aarhus', 'Erfurt': 'Erfurt', 'Chemnitz': 'Chemnitz', 'Kassel': 'Kassel', 'Münster': 'Muenster', 'Freiburg': 'Freiburg', 'Augsburg': 'Augsburg', 'Halle': 'Halle', 'Lübeck': 'Luebeck', 'Wuppertal': 'Wuppertal', 'Bielefeld': 'Bielefeld', 'Saarbrücken': 'Saarbruecken', 'Mainz': 'Mainz', 'Würzburg': 'Wuerzburg'}
os.makedirs('dl', exist_ok=True)
idx = json.load(open(f'{GAME}/geo/index.json'))
done = set(json.load(open(f'{GAME}/geo/streets/index.json'))) if os.path.exists(f'{GAME}/geo/streets/index.json') else set()
only = sys.argv[1].split(',') if len(sys.argv) > 1 else None
for city, bb in MAP.items():
    slug = idx.get(city)
    if not slug: print('NO GAME CITY', city, flush=True); continue
    if only and city not in only: continue
    if slug in done and not only: continue
    pbf = f'dl/{bb}.osm.pbf'; t0 = time.time()
    r = subprocess.run(['curl', '-sS', '-m', '900', '-o', pbf, f'https://download.bbbike.org/osm/bbbike/{bb}/{bb}.osm.pbf'], capture_output=True, text=True)
    if r.returncode or not os.path.exists(pbf): print('DOWNLOAD FAILED', city, r.stderr[-200:], flush=True); continue
    mb = os.path.getsize(pbf) / 1e6
    r = subprocess.run(['python3', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_streets.py'), pbf, f'{GAME}/geo/{slug}.json', f'{GAME}/geo/streets/{slug}.json'], capture_output=True, text=True)
    os.remove(pbf)
    if r.returncode: print('BUILD FAILED', city, r.stderr[-400:], flush=True); continue
    print(f'{mb:.0f} MB, {time.time()-t0:.0f}s |', r.stdout.strip(), flush=True)
    done.add(slug); json.dump(sorted(done), open(f'{GAME}/geo/streets/index.json', 'w'))
print('ALL DONE', len(done), flush=True)
