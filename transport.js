// ===================== TRANSPORT NETWORKS =====================
// Real railways, roads, air routes and sea lanes with the years they opened. The 3D map routes each one over the hex grid,
// draws it, and runs trains, wagons, cars, trucks, ships and aircraft of the right age along it.
// Years are when the through connection between the two cities opened (to within a few years where it opened in stages).

// [from, to, year opened, 'hsr' for high-speed]
const RAIL_LINES = [
  // Britain and Ireland
  ['Liverpool', 'Manchester', 1830], ['Liverpool', 'Birmingham', 1837], ['London', 'Birmingham', 1838], ['London', 'Leeds', 1840], ['Manchester', 'Leeds', 1841],
  ['Glasgow', 'Edinburgh', 1842], ['Leeds', 'Edinburgh', 1848], ['Manchester', 'Glasgow', 1848], ['Dublin', 'Belfast', 1855],
  // France, the Low Countries, Germany
  ['Brussels', 'Antwerp', 1835], ['Leipzig', 'Dresden', 1839], ['Berlin', 'Leipzig', 1841], ['Brussels', 'Cologne', 1843], ['Paris', 'Lille', 1846], ['Lille', 'Brussels', 1846],
  ['Berlin', 'Hamburg', 1846], ['Amsterdam', 'Rotterdam', 1847], ['Cologne', 'Ruhr (Essen)', 1847], ['Berlin', 'Gdansk', 1852], ['Paris', 'Bordeaux', 1853], ['Munich', 'Stuttgart', 1854],
  ['Lyon', 'Marseille', 1855], ['Antwerp', 'Rotterdam', 1855], ['Paris', 'Lyon', 1856], ['Bordeaux', 'Toulouse', 1856], ['Ruhr (Essen)', 'Amsterdam', 1856], ['Toulouse', 'Marseille', 1858],
  ['Lyon', 'Geneva', 1858], ['Cologne', 'Frankfurt', 1859], ['Frankfurt', 'Stuttgart', 1859], ['Frankfurt', 'Munich', 1854], ['Hamburg', 'Copenhagen', 1864],
  // Central Europe, the Alps, Italy
  ['Vienna', 'Prague', 1845], ['Vienna', 'Krakow', 1848], ['Vienna', 'Budapest', 1850], ['Dresden', 'Prague', 1851], ['Turin', 'Genoa', 1853], ['Milan', 'Venice', 1857],
  ['Turin', 'Milan', 1859], ['Munich', 'Vienna', 1860], ['Zurich', 'Geneva', 1862], ['Rome', 'Naples', 1863], ['Milan', 'Florence', 1864], ['Florence', 'Rome', 1866],
  ['Munich', 'Venice', 1867], ['Zurich', 'Milan', 1882], ['Krakow', 'Warsaw', 1848], ['Berlin', 'Warsaw', 1870],
  // Iberia
  ['Madrid', 'Valencia', 1859], ['Madrid', 'Bilbao', 1863], ['Lisbon', 'Porto', 1864], ['Bilbao', 'Bordeaux', 1864], ['Madrid', 'Barcelona', 1865], ['Madrid', 'Seville', 1866],
  ['Madrid', 'Lisbon', 1866], ['Barcelona', 'Marseille', 1878],
  // Scandinavia, Russia, the Balkans and the Ottoman lands
  ['Copenhagen', 'Stockholm', 1864], ['Stockholm', 'Gothenburg', 1862], ['Stockholm', 'Oslo', 1871], ['Helsinki', 'St. Petersburg', 1870], ['Moscow', 'St. Petersburg', 1851],
  ['Moscow', 'Nizhny Novgorod', 1862], ['St. Petersburg', 'Warsaw', 1862], ['Vilnius', 'Riga', 1861], ['Tallinn', 'St. Petersburg', 1870], ['Moscow', 'Kharkiv', 1869], ['Moscow', 'Kyiv', 1870],
  ['Kyiv', 'Odesa', 1870], ['Moscow', 'Minsk', 1871], ['Minsk', 'Warsaw', 1871], ['Moscow', 'Volgograd', 1871], ['Moscow', 'Kazan', 1894], ['Moscow', 'Arkhangelsk', 1898],
  ['Moscow', 'Murmansk', 1916], ['Baku', 'Tbilisi', 1883], ['Budapest', 'Belgrade', 1884], ['Budapest', 'Bucharest', 1879], ['Belgrade', 'Sofia', 1888], ['Sofia', 'Istanbul', 1888],
  ['Belgrade', 'Thessaloniki', 1888], ['Thessaloniki', 'Athens', 1916], ['Istanbul', 'Ankara', 1892], ['Cairo', 'Alexandria', 1856],
  // United States
  ['Boston', 'Providence', 1835], ['Baltimore', 'Washington', 1835], ['Philadelphia', 'Baltimore', 1838], ['New York', 'Philadelphia', 1839], ['Hartford', 'New Haven', 1839],
  ['Boston', 'Albany', 1841], ['Albany', 'Rochester', 1842], ['Rochester', 'Buffalo', 1842], ['Atlanta', 'Charleston', 1845], ['Atlanta', 'Savannah', 1846], ['New Haven', 'New York', 1848],
  ['New York', 'Albany', 1851], ['Boston', 'Montreal', 1851], ['Cleveland', 'Columbus', 1851], ['Columbus', 'Cincinnati', 1850], ['Pittsburgh', 'Philadelphia', 1852], ['Buffalo', 'Cleveland', 1852],
  ['Cleveland', 'Chicago', 1852], ['Detroit', 'Chicago', 1852], ['Indianapolis', 'Chicago', 1853], ['Nashville', 'Atlanta', 1854], ['Chicago', 'Milwaukee', 1855], ['Baltimore', 'Cincinnati', 1857],
  ['Cincinnati', 'St. Louis', 1857], ['Chicago', 'St. Louis', 1857], ['Pittsburgh', 'Chicago', 1858], ['Louisville', 'Nashville', 1859], ['Kansas City', 'St. Louis', 1865], ['Chicago', 'Omaha', 1867],
  ['Chicago', 'Minneapolis', 1867], ['Omaha', 'Salt Lake City', 1869], ['Salt Lake City', 'Sacramento', 1869], ['Sacramento', 'San Francisco', 1869], ['Kansas City', 'Denver', 1870],
  ['Mobile', 'New Orleans', 1870], ['Houston', 'Dallas', 1872], ['Richmond', 'Washington', 1872], ['Washington', 'Charlotte', 1873], ['Charlotte', 'Atlanta', 1873], ['Memphis', 'New Orleans', 1873],
  ['Los Angeles', 'San Francisco', 1876], ['Houston', 'San Antonio', 1877], ['Kansas City', 'Albuquerque', 1880], ['Los Angeles', 'Tucson', 1880], ['Tucson', 'Ciudad Juárez', 1881],
  ['Kansas City', 'Dallas', 1881], ['San Antonio', 'Ciudad Juárez', 1883], ['Denver', 'Salt Lake City', 1883], ['Minneapolis', 'Portland', 1883], ['Albuquerque', 'Santa Fe', 1880],
  ['Portland', 'Seattle', 1884], ['Albuquerque', 'Los Angeles', 1885], ['Los Angeles', 'San Diego', 1885], ['Tampa', 'Jacksonville', 1884], ['San Francisco', 'Portland', 1887],
  ['Tucson', 'Phoenix', 1887], ['Kansas City', 'Oklahoma City', 1887], ['Jacksonville', 'Savannah', 1893], ['Minneapolis', 'Seattle', 1893], ['Jacksonville', 'Miami', 1896],
  ['Los Angeles', 'Las Vegas', 1905], ['Las Vegas', 'Salt Lake City', 1905], ['Richmond', 'Norfolk', 1858], ['Memphis', 'Nashville', 1859],
  // Canada
  ['Montreal', 'Quebec City', 1854], ['Detroit', 'Hamilton', 1854], ['Buffalo', 'Hamilton', 1854], ['Hamilton', 'Toronto', 1855], ['Montreal', 'Toronto', 1856], ['Montreal', 'Halifax', 1876],
  ['Ottawa', 'Montreal', 1877], ['Winnipeg', 'Regina', 1882], ['Regina', 'Calgary', 1883], ['Montreal', 'Winnipeg', 1885], ['Calgary', 'Vancouver', 1886], ['Calgary', 'Edmonton', 1891],
  ['Winnipeg', 'Edmonton', 1905], ['Edmonton', 'Vancouver', 1915], ['Minneapolis', 'Winnipeg', 1879],
  // Mexico and the Caribbean
  ['Mexico City', 'Puebla', 1869], ['Mexico City', 'Veracruz', 1873], ['Mexico City', 'Querétaro', 1882], ['Querétaro', 'León', 1882], ['Chihuahua', 'Ciudad Juárez', 1882],
  ['Tucson', 'Hermosillo', 1882], ['León', 'Zacatecas', 1884], ['Zacatecas', 'Chihuahua', 1884], ['Monterrey', 'San Antonio', 1883], ['Mexico City', 'San Luis Potosí', 1888],
  ['San Luis Potosí', 'Monterrey', 1888], ['León', 'Guadalajara', 1888], ['Tampico', 'San Luis Potosí', 1890], ['Puebla', 'Oaxaca', 1892], ['Havana', 'Santiago de Cuba', 1902],
  // more of the real network: London's termini, the Channel ports, and lines between cities added later
  ['London', 'Southampton', 1840], ['London', 'Bristol', 1841], ['London', 'Dover', 1844], ['Bristol', 'Plymouth', 1849], ['Birmingham', 'Bristol', 1844], ['Leeds', 'Newcastle', 1847],
  ['Newcastle', 'Edinburgh', 1850], ['London', 'Cardiff', 1850], ['Sheffield', 'Leeds', 1840], ['Nottingham', 'Sheffield', 1840], ['London', 'Nottingham', 1857], ['Glasgow', 'Aberdeen', 1850],
  ['Dublin', 'Cork', 1849], ['Paris', 'Rouen', 1843], ['Rouen', 'Le Havre', 1847], ['Paris', 'Strasbourg', 1852], ['Paris', 'Nantes', 1851], ['Marseille', 'Nice', 1864], ['Montpellier', 'Marseille', 1845],
  ['Strasbourg', 'Basel', 1844], ['Basel', 'Zurich', 1858], ['Bern', 'Basel', 1858], ['Hanover', 'Berlin', 1847], ['Hanover', 'Cologne', 1847], ['Bremen', 'Hanover', 1847], ['Hamburg', 'Hanover', 1847],
  ['Nuremberg', 'Munich', 1849], ['Leipzig', 'Nuremberg', 1851], ['Berlin', 'Wrocław', 1846], ['Wrocław', 'Krakow', 1847], ['Berlin', 'Szczecin', 1843], ['Berlin', 'Poznań', 1870],
  ['Vienna', 'Graz', 1844], ['Graz', 'Trieste', 1857], ['Vienna', 'Salzburg', 1860], ['Salzburg', 'Munich', 1860], ['Ljubljana', 'Trieste', 1857], ['Zagreb', 'Ljubljana', 1862], ['Vienna', 'Bratislava', 1848],
  ['Amsterdam', 'Utrecht', 1843], ['Rotterdam', 'The Hague', 1847], ['Brussels', 'Ghent', 1837], ['Brussels', 'Liège', 1842], ['Liège', 'Cologne', 1843],
  ['Bologna', 'Florence', 1864], ['Milan', 'Bologna', 1859], ['Bologna', 'Bari', 1865], ['Naples', 'Bari', 1870], ['Madrid', 'Zaragoza', 1864], ['Zaragoza', 'Barcelona', 1861], ['Seville', 'Cádiz', 1861], ['Madrid', 'Málaga', 1866],
  ['Copenhagen', 'Aarhus', 1862], ['Malmö', 'Stockholm', 1864], ['Oslo', 'Trondheim', 1877], ['Oslo', 'Bergen', 1909], ['Helsinki', 'Turku', 1899], ['Moscow', 'Yaroslavl', 1870], ['Moscow', 'Voronezh', 1868], ['Voronezh', 'Rostov-on-Don', 1871],
  ['Moscow', 'Samara', 1877], ['Kharkiv', 'Rostov-on-Don', 1869], ['Kyiv', 'Lviv', 1871], ['Lviv', 'Krakow', 1861], ['Warsaw', 'Łódź', 1866],
  ['New York', 'Washington', 1873], ['Boston', 'Hartford', 1844], ['Philadelphia', 'Harrisburg', 1838], ['Syracuse', 'Albany', 1843], ['Syracuse', 'Rochester', 1853], ['Toledo', 'Chicago', 1852], ['Detroit', 'Toledo', 1858],
  ['Columbus', 'Indianapolis', 1853], ['Louisville', 'Cincinnati', 1869], ['Atlanta', 'Montgomery', 1851], ['Montgomery', 'Mobile', 1861], ['Atlanta', 'Chattanooga', 1850], ['Chattanooga', 'Nashville', 1854], ['Knoxville', 'Chattanooga', 1858],
  ['Raleigh', 'Richmond', 1840], ['Charlotte', 'Greensboro', 1856], ['Greensboro', 'Raleigh', 1856], ['New Orleans', 'Houston', 1880], ['Dallas', 'San Antonio', 1881], ['Dallas', 'El Paso', 1881], ['El Paso', 'Tucson', 1881],
  ['Memphis', 'Little Rock', 1871], ['Little Rock', 'Dallas', 1873], ['Omaha', 'Denver', 1882], ['Denver', 'Colorado Springs', 1871], ['Kansas City', 'Wichita', 1872], ['Wichita', 'Oklahoma City', 1887], ['Oklahoma City', 'Dallas', 1887],
  ['St. Louis', 'Memphis', 1882], ['Minneapolis', 'Fargo', 1872], ['Duluth', 'Minneapolis', 1870], ['Milwaukee', 'Madison', 1854], ['Sacramento', 'Reno', 1868], ['Seattle', 'Spokane', 1883], ['Spokane', 'Boise', 1884],
  ['Los Angeles', 'Riverside', 1883], ['San Francisco', 'Fresno', 1872], ['Fresno', 'Bakersfield', 1874], ['Jacksonville', 'Orlando', 1880], ['Orlando', 'Tampa', 1884],
  ['Toronto', 'Kitchener', 1856], ['Montreal', 'Saint John', 1889], ['Winnipeg', 'Saskatoon', 1890], ['Saskatoon', 'Edmonton', 1905], ['Thunder Bay', 'Winnipeg', 1885], ['Sudbury', 'Thunder Bay', 1885], ['Toronto', 'Sudbury', 1908],
  ['Mexico City', 'Toluca', 1882], ['Mexico City', 'Cuernavaca', 1897], ['Guadalajara', 'Mazatlán', 1909], ['Monterrey', 'Saltillo', 1883], ['Saltillo', 'Torreón', 1888], ['Torreón', 'Chihuahua', 1884], ['Monterrey', 'Nuevo Laredo', 1882],
  ['Paris', 'Strasbourg', 2007, 'hsr'], ['Paris', 'Nantes', 1989, 'hsr'], ['London', 'Dover', 2007, 'hsr'], ['Hanover', 'Berlin', 1998, 'hsr'], ['Cologne', 'Brussels', 2002, 'hsr'], ['Madrid', 'Málaga', 2007, 'hsr'],
  ['Madrid', 'Zaragoza', 2003, 'hsr'], ['Bologna', 'Florence', 2009, 'hsr'], ['Milan', 'Bologna', 2008, 'hsr'], ['Nuremberg', 'Munich', 2006, 'hsr'], ['Copenhagen', 'Malmö', 2000],
  // high-speed lines
  ['Florence', 'Rome', 1977, 'hsr'], ['Paris', 'Lyon', 1981, 'hsr'], ['Madrid', 'Seville', 1992, 'hsr'], ['Paris', 'Lille', 1993, 'hsr'], ['Lille', 'London', 1994, 'hsr'],
  ['Lille', 'Brussels', 1997, 'hsr'], ['Boston', 'New York', 2000, 'hsr'], ['New York', 'Philadelphia', 2000, 'hsr'], ['Philadelphia', 'Washington', 2000, 'hsr'], ['Lyon', 'Marseille', 2001, 'hsr'],
  ['Cologne', 'Frankfurt', 2002, 'hsr'], ['Rome', 'Naples', 2005, 'hsr'], ['Madrid', 'Barcelona', 2008, 'hsr'], ['Milan', 'Florence', 2009, 'hsr'], ['Turin', 'Milan', 2009, 'hsr'],
  ['Moscow', 'St. Petersburg', 2009, 'hsr'], ['Brussels', 'Amsterdam', 2009, 'hsr'], ['Barcelona', 'Lyon', 2013, 'hsr'], ['Istanbul', 'Ankara', 2014, 'hsr'], ['Paris', 'Bordeaux', 2017, 'hsr'],
  ['Berlin', 'Munich', 2017, 'hsr'], ['Madrid', 'Valencia', 2010, 'hsr'], ['London', 'Birmingham', 2033, 'hsr'], ['Los Angeles', 'San Francisco', 2040, 'hsr'],
];

// [from, to, opened, superseded (0 = still in use), kind]: 'trail' wagon road or trail, 'road' paved highway, 'motorway' limited-access motorway
const ROADS = [
  // the Americas before the railway
  ['Mexico City', 'Querétaro', 1700, 0, 'trail'], ['Querétaro', 'Zacatecas', 1700, 0, 'trail'], ['Zacatecas', 'Chihuahua', 1700, 0, 'trail'], ['Chihuahua', 'Ciudad Juárez', 1709, 0, 'trail'],
  ['Ciudad Juárez', 'Santa Fe', 1700, 1880, 'trail'], ['Mexico City', 'Veracruz', 1700, 0, 'trail'], ['Mexico City', 'Acapulco', 1700, 0, 'trail'], ['Mexico City', 'Guadalajara', 1700, 0, 'trail'],
  ['Puebla', 'Oaxaca', 1700, 0, 'trail'], ['San Diego', 'Los Angeles', 1769, 0, 'trail'], ['Los Angeles', 'San Francisco', 1776, 0, 'trail'],
  ['New York', 'Boston', 1700, 0, 'trail'], ['New York', 'Philadelphia', 1700, 0, 'trail'], ['Philadelphia', 'Baltimore', 1735, 0, 'trail'], ['Baltimore', 'Richmond', 1735, 0, 'trail'],
  ['Richmond', 'Charleston', 1735, 0, 'trail'], ['Charleston', 'Savannah', 1750, 0, 'trail'], ['Philadelphia', 'Charlotte', 1750, 1860, 'trail'], ['Richmond', 'Louisville', 1775, 1860, 'trail'],
  ['Quebec City', 'Montreal', 1737, 0, 'trail'], ['Nashville', 'New Orleans', 1801, 1840, 'trail'], ['Montreal', 'Toronto', 1817, 0, 'trail'], ['Baltimore', 'Pittsburgh', 1818, 0, 'trail'],
  ['Kansas City', 'Santa Fe', 1821, 1880, 'trail'], ['Pittsburgh', 'Columbus', 1833, 0, 'trail'], ['Columbus', 'Indianapolis', 1840, 0, 'trail'], ['Kansas City', 'Portland', 1843, 1869, 'trail'],
  ['Omaha', 'Salt Lake City', 1847, 1869, 'trail'], ['Salt Lake City', 'Sacramento', 1849, 1869, 'trail'],
  // Europe's post roads
  ['Paris', 'Lyon', 1700, 0, 'trail'], ['Lyon', 'Marseille', 1700, 0, 'trail'], ['Paris', 'Bordeaux', 1700, 0, 'trail'], ['Paris', 'Brussels', 1700, 0, 'trail'], ['London', 'Edinburgh', 1700, 0, 'trail'],
  ['London', 'Manchester', 1700, 0, 'trail'], ['Vienna', 'Prague', 1700, 0, 'trail'], ['Madrid', 'Seville', 1700, 0, 'trail'], ['Madrid', 'Barcelona', 1700, 0, 'trail'], ['Rome', 'Naples', 1700, 0, 'trail'],
  ['Istanbul', 'Belgrade', 1700, 0, 'trail'], ['Berlin', 'Hamburg', 1700, 0, 'trail'], ['Moscow', 'St. Petersburg', 1746, 0, 'trail'], ['Milan', 'Zurich', 1830, 0, 'trail'],
  // the first highways
  ['New York', 'Pittsburgh', 1913, 0, 'road'], ['Pittsburgh', 'Chicago', 1913, 0, 'road'], ['Chicago', 'Omaha', 1913, 0, 'road'], ['Omaha', 'Salt Lake City', 1913, 0, 'road'],
  ['Salt Lake City', 'San Francisco', 1913, 0, 'road'], ['Chicago', 'Nashville', 1915, 0, 'road'], ['Nashville', 'Atlanta', 1915, 0, 'road'], ['Atlanta', 'Miami', 1915, 0, 'road'],
  ['Chicago', 'St. Louis', 1926, 0, 'road'], ['St. Louis', 'Oklahoma City', 1926, 0, 'road'], ['Oklahoma City', 'Albuquerque', 1926, 0, 'road'], ['Albuquerque', 'Los Angeles', 1926, 0, 'road'],
  ['Monterrey', 'Mexico City', 1936, 0, 'road'], ['Moscow', 'Minsk', 1936, 0, 'road'], ['Edmonton', 'Anchorage', 1942, 0, 'road'], ['Halifax', 'Vancouver', 1962, 0, 'road'],
  // motorways
  ['Turin', 'Milan', 1932, 0, 'motorway'], ['Genoa', 'Milan', 1935, 0, 'motorway'], ['Frankfurt', 'Stuttgart', 1937, 0, 'motorway'], ['Berlin', 'Leipzig', 1938, 0, 'motorway'],
  ['Munich', 'Stuttgart', 1938, 0, 'motorway'], ['Cologne', 'Frankfurt', 1939, 0, 'motorway'], ['Cologne', 'Ruhr (Essen)', 1937, 0, 'motorway'], ['Toronto', 'Hamilton', 1939, 0, 'motorway'],
  ['Leipzig', 'Munich', 1941, 0, 'motorway'], ['Pittsburgh', 'Philadelphia', 1950, 0, 'motorway'], ['New York', 'Philadelphia', 1951, 0, 'motorway'], ['Pittsburgh', 'Cleveland', 1955, 0, 'motorway'],
  ['New York', 'Buffalo', 1956, 0, 'motorway'], ['Cleveland', 'Chicago', 1956, 0, 'motorway'], ['Boston', 'Albany', 1957, 0, 'motorway'], ['Mexico City', 'Querétaro', 1958, 0, 'motorway'],
  ['Detroit', 'Chicago', 1960, 0, 'motorway'], ['Phoenix', 'Tucson', 1961, 0, 'motorway'], ['Mexico City', 'Puebla', 1962, 0, 'motorway'], ['Baltimore', 'Washington', 1962, 0, 'motorway'],
  ['Washington', 'Richmond', 1964, 0, 'motorway'], ['Milan', 'Florence', 1964, 0, 'motorway'], ['Florence', 'Rome', 1964, 0, 'motorway'], ['Rome', 'Naples', 1964, 0, 'motorway'],
  ['Toronto', 'Montreal', 1964, 0, 'motorway'], ['Kansas City', 'St. Louis', 1965, 0, 'motorway'], ['Seattle', 'Portland', 1966, 0, 'motorway'], ['Paris', 'Lille', 1967, 0, 'motorway'],
  ['Munich', 'Vienna', 1967, 0, 'motorway'], ['London', 'Leeds', 1968, 0, 'motorway'], ['Houston', 'San Antonio', 1968, 0, 'motorway'], ['Chicago', 'Milwaukee', 1963, 0, 'motorway'],
  ['Paris', 'Lyon', 1970, 0, 'motorway'], ['Kansas City', 'Denver', 1970, 0, 'motorway'], ['Indianapolis', 'Chicago', 1970, 0, 'motorway'], ['Atlanta', 'Charlotte', 1970, 0, 'motorway'],
  ['Birmingham', 'Glasgow', 1971, 0, 'motorway'], ['Houston', 'Dallas', 1971, 0, 'motorway'], ['Minneapolis', 'Kansas City', 1972, 0, 'motorway'], ['Kansas City', 'Dallas', 1972, 0, 'motorway'],
  ['Dallas', 'San Antonio', 1972, 0, 'motorway'], ['Lyon', 'Marseille', 1974, 0, 'motorway'], ['Atlanta', 'Tampa', 1975, 0, 'motorway'], ['Liverpool', 'Leeds', 1976, 0, 'motorway'],
  ['Chicago', 'Omaha', 1974, 0, 'motorway'], ['Atlanta', 'Dallas', 1976, 0, 'motorway'], ['Jacksonville', 'Miami', 1977, 0, 'motorway'], ['Los Angeles', 'Las Vegas', 1975, 0, 'motorway'],
  ['Las Vegas', 'Salt Lake City', 1979, 0, 'motorway'], ['Portland', 'Sacramento', 1979, 0, 'motorway'], ['Sacramento', 'Los Angeles', 1979, 0, 'motorway'], ['Los Angeles', 'San Diego', 1965, 0, 'motorway'],
  ['Los Angeles', 'Phoenix', 1980, 0, 'motorway'], ['Oklahoma City', 'Albuquerque', 1980, 0, 'motorway'], ['Albuquerque', 'Los Angeles', 1984, 0, 'motorway'], ['Paris', 'Bordeaux', 1981, 0, 'motorway'],
  ['Berlin', 'Hamburg', 1982, 0, 'motorway'], ['Omaha', 'Salt Lake City', 1986, 0, 'motorway'], ['Salt Lake City', 'San Francisco', 1986, 0, 'motorway'], ['Houston', 'New Orleans', 1980, 0, 'motorway'],
  ['Istanbul', 'Ankara', 1991, 0, 'motorway'], ['Madrid', 'Barcelona', 1992, 0, 'motorway'], ['Madrid', 'Seville', 1992, 0, 'motorway'], ['Madrid', 'Valencia', 1992, 0, 'motorway'],
  ['Mexico City', 'Acapulco', 1993, 0, 'motorway'], ['Querétaro', 'Monterrey', 1995, 0, 'motorway'], ['Amsterdam', 'Rotterdam', 1965, 0, 'motorway'], ['Antwerp', 'Brussels', 1958, 0, 'motorway'],
  ['New York', 'Boston', 1964, 0, 'motorway'], ['Moscow', 'St. Petersburg', 2019, 0, 'motorway'], ['Nashville', 'Atlanta', 1970, 0, 'motorway'], ['Louisville', 'Nashville', 1969, 0, 'motorway'],
];

// [from, to, first scheduled service]
const AIR_ROUTES = [
  ['London', 'Paris', 1919], ['Toulouse', 'Casablanca', 1919], ['London', 'Amsterdam', 1920], ['Paris', 'Brussels', 1920], ['Amsterdam', 'Berlin', 1923], ['Berlin', 'Munich', 1926],
  ['Boston', 'New York', 1926], ['Berlin', 'Vienna', 1927], ['Chicago', 'San Francisco', 1927], ['New York', 'Chicago', 1927], ['Miami', 'Havana', 1927], ['Mexico City', 'Monterrey', 1929],
  ['New York', 'Los Angeles', 1930], ['New York', 'Washington', 1930], ['Paris', 'Marseille', 1930], ['Chicago', 'Dallas', 1934], ['Paris', 'Algiers', 1935], ['Seattle', 'Anchorage', 1935],
  ['Montreal', 'Toronto', 1938], ['Montreal', 'Vancouver', 1939], ['New York', 'Lisbon', 1939], ['Atlanta', 'Chicago', 1945], ['Atlanta', 'Miami', 1945],
  ['New York', 'London', 1946], ['New York', 'Paris', 1946], ['New York', 'Amsterdam', 1946], ['New York', 'San Juan', 1946], ['New York', 'Copenhagen', 1946], ['London', 'Stockholm', 1946],
  ['Reykjavik', 'Copenhagen', 1946], ['Montreal', 'London', 1947], ['Zurich', 'New York', 1947], ['Reykjavik', 'New York', 1948], ['Madrid', 'Havana', 1948], ['Mexico City', 'New York', 1946],
  ['Montreal', 'Paris', 1950], ['Los Angeles', 'San Francisco', 1950], ['Madrid', 'New York', 1954], ['Copenhagen', 'Los Angeles', 1954], ['Frankfurt', 'New York', 1955],
  ['Mexico City', 'Los Angeles', 1957], ['Los Angeles', 'London', 1957], ['Dallas', 'Houston', 1950], ['Chicago', 'Denver', 1950], ['Denver', 'Los Angeles', 1950], ['Los Angeles', 'Las Vegas', 1955],
  ['Dublin', 'New York', 1958], ['London', 'Edinburgh', 1950], ['London', 'Dublin', 1947], ['Paris', 'Madrid', 1950], ['Milan', 'Rome', 1950], ['Frankfurt', 'Berlin', 1955], ['Moscow', 'St. Petersburg', 1956],
  ['Moscow', 'Kyiv', 1956], ['Istanbul', 'Frankfurt', 1960], ['Athens', 'London', 1960], ['Lisbon', 'London', 1950], ['Stockholm', 'Oslo', 1948], ['Copenhagen', 'Stockholm', 1948],
  ['Vienna', 'Frankfurt', 1958], ['Seattle', 'San Francisco', 1950], ['Phoenix', 'Los Angeles', 1955], ['Minneapolis', 'Chicago', 1950], ['Detroit', 'New York', 1950], ['Boston', 'London', 1958],
  ['Chicago', 'London', 1958], ['Madrid', 'Barcelona', 1974], ['Houston', 'London', 1977], ['Atlanta', 'London', 1978], ['Miami', 'London', 1979], ['Dallas', 'London', 1982], ['Atlanta', 'Mexico City', 1980],
  ['Toronto', 'Vancouver', 1960], ['Calgary', 'Toronto', 1965], ['Orlando', 'London', 1990], ['Charlotte', 'London', 1995],
];

// more sea lanes [from, to, first year, last year, ships]
const SEA_LANES = [
  ['New York', 'Boston', 1700, 2060, 2], ['New York', 'Charleston', 1700, 1900, 2], ['Boston', 'Halifax', 1750, 2060, 1], ['New York', 'New Orleans', 1820, 2060, 2], ['Charleston', 'Liverpool', 1700, 1760, 1],
  ['Havana', 'Veracruz', 1700, 2060, 2], ['Havana', 'New Orleans', 1800, 2060, 1], ['Miami', 'Havana', 1900, 1961, 2], ['Miami', 'Nassau', 1920, 2060, 2], ['New York', 'San Juan', 1900, 2060, 2],
  ['Seville', 'Santo Domingo', 1700, 1820, 1], ['London', 'Kingston', 1700, 2060, 2], ['Bordeaux', 'Cap-Haïtien', 1711, 1804, 2], ['New York', 'Panama City', 1849, 2060, 2],
  ['Panama City', 'San Francisco', 1855, 2060, 2], ['San Francisco', 'Seattle', 1860, 2060, 2], ['San Francisco', 'Los Angeles', 1870, 2060, 2], ['Vancouver', 'Seattle', 1890, 2060, 1],
  ['Anchorage', 'Seattle', 1915, 2060, 1], ['New York', 'San Francisco', 1914, 2060, 2], ['Buffalo', 'Cleveland', 1825, 2060, 1], ['Buffalo', 'Detroit', 1825, 2060, 1], ['Detroit', 'Chicago', 1835, 2060, 2],
  ['Chicago', 'Milwaukee', 1840, 2060, 1], ['London', 'Hamburg', 1700, 2060, 2], ['London', 'Rotterdam', 1700, 2060, 2], ['Stockholm', 'Helsinki', 1700, 2060, 2], ['Stockholm', 'St. Petersburg', 1720, 2060, 1],
  ['Riga', 'London', 1700, 2060, 1], ['Gdansk', 'Amsterdam', 1700, 2060, 2], ['Arkhangelsk', 'Amsterdam', 1700, 1800, 2], ['Barcelona', 'Genoa', 1700, 2060, 1], ['Marseille', 'Algiers', 1830, 2060, 2],
  ['Marseille', 'Tunis', 1830, 2060, 1], ['Naples', 'Palermo', 1700, 2060, 1], ['Venice', 'Istanbul', 1700, 1900, 1], ['Istanbul', 'Alexandria', 1700, 2060, 2], ['Istanbul', 'Izmir', 1700, 2060, 2],
  ['Athens', 'Istanbul', 1835, 2060, 1], ['Bilbao', 'London', 1870, 1980, 2], ['Glasgow', 'Belfast', 1800, 2060, 1], ['Liverpool', 'Dublin', 1700, 2060, 2], ['Oslo', 'Copenhagen', 1700, 2060, 1],
  ['Gothenburg', 'London', 1750, 2060, 1], ['Reykjavik', 'Copenhagen', 1700, 2060, 1], ['Antwerp', 'New York', 1873, 1934, 2], ['Genoa', 'New York', 1880, 1960, 2], ['Rotterdam', 'Houston', 1970, 2060, 2],
  ['Antwerp', 'Savannah', 1980, 2060, 2], ['Rotterdam', 'Norfolk', 1970, 2060, 2], ['Barcelona', 'New York', 1970, 2060, 1], ['Hamburg', 'Montreal', 1970, 2060, 1], ['Algiers', 'Marseille', 1962, 2060, 1],
];
