'use strict';
// World content that extends tables defined in campaign.js and rulers.js, so this file loads after them.
// ---------- each new nation's own what-if goals ----------
const WORLD_NAT_AMB = {
  CHN: [{ n: 'No century of humiliation', d: 'An economy 25% above history in 1900', y: 1900, k: 'gdp', x: 1.25 }, { n: 'The Middle Kingdom restored', d: 'The largest economy of all the nations in 1950', y: 1950, k: 'largest' }],
  JPN: [{ n: 'Open on your own terms', d: 'An economy 15% above history in 1870', y: 1870, k: 'gdp', x: 1.15 }, { n: 'Rise without ruin', d: 'An economy 20% above history in 1950', y: 1950, k: 'gdp', x: 1.2 }],
  MUG: [{ n: 'The empire holds', d: 'Hold more land than history in 1760', y: 1760, k: 'land', x: 1.15 }, { n: 'No company raj', d: 'Still hold land in 1860, when history left the Mughals none', y: 1860, k: 'land', x: 1 }],
  IRN: [{ n: 'Isfahan endures', d: 'Hold more land than history in 1730', y: 1730, k: 'land', x: 1.1 }, { n: 'Oil for the nation', d: 'An economy 20% above history in 1960', y: 1960, k: 'gdp', x: 1.2 }],
  KOR: [{ n: 'Keep the kingdom', d: 'An economy 20% above history in 1915', y: 1915, k: 'gdp', x: 1.2 }, { n: 'One Korea', d: 'Hold more land than history in 1960', y: 1960, k: 'land', x: 1.5 }],
  THA: [{ n: 'Ayutthaya stands', d: 'Hold more land than history in 1770', y: 1770, k: 'land', x: 1.1 }, { n: 'Tiger economy', d: 'An economy 25% above history in 2000', y: 2000, k: 'gdp', x: 1.25 }],
  ETH: [{ n: 'Adwa and beyond', d: 'Hold more land than history in 1900', y: 1900, k: 'land', x: 1.1 }, { n: 'Never occupied', d: 'An economy 15% above history in 1945', y: 1945, k: 'gdp', x: 1.15 }],
  EGY: [{ n: 'Muhammad Ali\'s empire', d: 'Hold more land than history in 1845', y: 1845, k: 'land', x: 1.15 }, { n: 'Keep the canal', d: 'An economy 15% above history in 1900', y: 1900, k: 'gdp', x: 1.15 }],
  BRA: [{ n: 'Order and progress', d: 'An economy 15% above history in 1900', y: 1900, k: 'gdp', x: 1.15 }, { n: 'Country of the future, now', d: 'Richer per person than Argentina in 1980', y: 1980, k: 'pcvs', vs: 'ARG' }],
  ARG: [{ n: 'Conquer the desert early', d: 'Hold more land than history in 1860', y: 1860, k: 'land', x: 1.15 }, { n: 'Stay rich', d: 'Richer per person than France in 1960', y: 1960, k: 'pcvs', vs: 'FRA' }],
  AUS: [{ n: 'Populate or perish', d: 'A population 15% above history in 1950', y: 1950, k: 'pop', x: 1.15 }, { n: 'The lucky country', d: 'Richer per person than the United States in 2000', y: 2000, k: 'pcvs', vs: 'USA' }],
};
if (typeof NAT_AMB !== 'undefined') for (const k in WORLD_NAT_AMB) if (!NAT_AMB[k]) NAT_AMB[k] = WORLD_NAT_AMB[k];

// ---------- real heads of state (S) and of government (G), same format as rulers.js ----------
const WORLD_RULERS = {
  CHN: {
    S: [[1700, 'Kangxi Emperor'], [1722, 'Yongzheng Emperor'], [1735, 'Qianlong Emperor'], [1796, 'Jiaqing Emperor'], [1820, 'Daoguang Emperor'], [1850, 'Xianfeng Emperor'], [1861, 'Tongzhi Emperor'], [1875, 'Guangxu Emperor'], [1908, 'Xuantong Emperor (Puyi)'],
      [1912, 'President Yuan Shikai'], [1916, 'President Li Yuanhong'], [1917, 'President Feng Guozhang'], [1918, 'President Xu Shichang'], [1922, 'President Li Yuanhong'], [1923, 'President Cao Kun'], [1924, 'Chief Executive Duan Qirui'], [1926, null],
      [1928, 'Chiang Kai-shek'], [1949, 'Chairman Mao Zedong'], [1976, 'Hua Guofeng'], [1978, 'Deng Xiaoping'], [1989, 'Jiang Zemin'], [2002, 'Hu Jintao'], [2012, 'Xi Jinping']],
    G: [[1700, null], [1861, 'Empress Dowager Cixi'], [1908, null], [1949, 'Zhou Enlai'], [1976, null]], gt: 'Regent or Premier',
  },
  JPN: {
    S: [[1700, 'Emperor Higashiyama'], [1709, 'Emperor Nakamikado'], [1735, 'Emperor Sakuramachi'], [1747, 'Emperor Momozono'], [1762, 'Empress Go-Sakuramachi'], [1771, 'Emperor Go-Momozono'], [1780, 'Emperor Kōkaku'], [1817, 'Emperor Ninkō'], [1846, 'Emperor Kōmei'],
      [1867, 'Emperor Meiji'], [1912, 'Emperor Taishō'], [1926, 'Emperor Shōwa (Hirohito)'], [1989, 'Emperor Akihito'], [2019, 'Emperor Naruhito']],
    G: [[1700, 'Shogun Tokugawa Tsunayoshi'], [1709, 'Shogun Tokugawa Ienobu'], [1713, 'Shogun Tokugawa Ietsugu'], [1716, 'Shogun Tokugawa Yoshimune'], [1745, 'Shogun Tokugawa Ieshige'], [1760, 'Shogun Tokugawa Ieharu'], [1787, 'Shogun Tokugawa Ienari'],
      [1837, 'Shogun Tokugawa Ieyoshi'], [1853, 'Shogun Tokugawa Iesada'], [1858, 'Shogun Tokugawa Iemochi'], [1866, 'Shogun Tokugawa Yoshinobu'], [1868, null], [1885, 'Itō Hirobumi'], [1888, 'Kuroda Kiyotaka'], [1889, 'Yamagata Aritomo'], [1891, 'Matsukata Masayoshi'],
      [1892, 'Itō Hirobumi'], [1896, 'Matsukata Masayoshi'], [1898, 'Yamagata Aritomo'], [1900, 'Itō Hirobumi'], [1901, 'Katsura Tarō'], [1906, 'Saionji Kinmochi'], [1908, 'Katsura Tarō'], [1911, 'Saionji Kinmochi'], [1913, 'Yamamoto Gonnohyōe'], [1914, 'Ōkuma Shigenobu'],
      [1916, 'Terauchi Masatake'], [1918, 'Hara Takashi'], [1921, 'Takahashi Korekiyo'], [1922, 'Katō Tomosaburō'], [1923, 'Yamamoto Gonnohyōe'], [1924, 'Katō Takaaki'], [1926, 'Wakatsuki Reijirō'], [1927, 'Tanaka Giichi'], [1929, 'Hamaguchi Osachi'], [1931, 'Wakatsuki Reijirō'],
      [1931.95, 'Inukai Tsuyoshi'], [1932, 'Saitō Makoto'], [1934, 'Okada Keisuke'], [1936, 'Hirota Kōki'], [1937, 'Konoe Fumimaro'], [1939, 'Hiranuma Kiichirō'], [1940, 'Konoe Fumimaro'], [1941.8, 'Tōjō Hideki'], [1944, 'Koiso Kuniaki'], [1945, 'Suzuki Kantarō'],
      [1945.77, 'Shidehara Kijūrō'], [1946, 'Yoshida Shigeru'], [1947, 'Katayama Tetsu'], [1948, 'Yoshida Shigeru'], [1954.95, 'Hatoyama Ichirō'], [1957, 'Kishi Nobusuke'], [1960, 'Ikeda Hayato'], [1964, 'Satō Eisaku'], [1972, 'Tanaka Kakuei'], [1974.95, 'Miki Takeo'],
      [1976.98, 'Fukuda Takeo'], [1978.95, 'Ōhira Masayoshi'], [1980, 'Suzuki Zenkō'], [1982.9, 'Nakasone Yasuhiro'], [1987.85, 'Takeshita Noboru'], [1989, 'Kaifu Toshiki'], [1991.85, 'Miyazawa Kiichi'], [1993, 'Hosokawa Morihiro'], [1994, 'Murayama Tomiichi'],
      [1996, 'Hashimoto Ryūtarō'], [1998, 'Obuchi Keizō'], [2000, 'Mori Yoshirō'], [2001, 'Koizumi Jun\'ichirō'], [2006, 'Abe Shinzō'], [2007, 'Fukuda Yasuo'], [2008, 'Asō Tarō'], [2009, 'Hatoyama Yukio'], [2010, 'Kan Naoto'], [2011, 'Noda Yoshihiko'], [2012.98, 'Abe Shinzō'],
      [2020, 'Suga Yoshihide'], [2021, 'Kishida Fumio'], [2024, 'Ishiba Shigeru'], [2025, 'Takaichi Sanae']], gt: 'Shogun, then Prime Minister',
  },
  MUG: { S: [[1700, 'Emperor Aurangzeb'], [1707, 'Emperor Bahadur Shah I'], [1712, 'Emperor Jahandar Shah'], [1713, 'Emperor Farrukhsiyar'], [1719, 'Emperor Muhammad Shah'], [1748, 'Emperor Ahmad Shah Bahadur'], [1754, 'Emperor Alamgir II'], [1759, 'Emperor Shah Alam II'],
    [1806, 'Emperor Akbar II'], [1837, 'Emperor Bahadur Shah II'], [1858, null]] },
  IND: {
    S: [[1700, null], [1947, 'Governor-General Lord Mountbatten'], [1948, 'Governor-General C. Rajagopalachari'], [1950, 'President Rajendra Prasad'], [1962, 'President Sarvepalli Radhakrishnan'], [1967, 'President Zakir Husain'], [1969, 'President V. V. Giri'],
      [1974, 'President Fakhruddin Ali Ahmed'], [1977, 'President Neelam Sanjiva Reddy'], [1982, 'President Zail Singh'], [1987, 'President R. Venkataraman'], [1992, 'President Shankar Dayal Sharma'], [1997, 'President K. R. Narayanan'], [2002, 'President A. P. J. Abdul Kalam'],
      [2007, 'President Pratibha Patil'], [2012, 'President Pranab Mukherjee'], [2017, 'President Ram Nath Kovind'], [2022, 'President Droupadi Murmu']],
    G: [[1700, null], [1947, 'Jawaharlal Nehru'], [1964, 'Lal Bahadur Shastri'], [1966, 'Indira Gandhi'], [1977, 'Morarji Desai'], [1979, 'Charan Singh'], [1980, 'Indira Gandhi'], [1984, 'Rajiv Gandhi'], [1989, 'V. P. Singh'], [1990, 'Chandra Shekhar'], [1991, 'P. V. Narasimha Rao'],
      [1996, 'H. D. Deve Gowda'], [1997, 'I. K. Gujral'], [1998, 'Atal Bihari Vajpayee'], [2004, 'Manmohan Singh'], [2014, 'Narendra Modi']], gt: 'Prime Minister',
  },
  IRN: {
    S: [[1700, 'Shah Sultan Husayn'], [1722, 'Mahmud Hotak'], [1725, 'Ashraf Hotak'], [1729, 'Shah Tahmasp II'], [1732, 'Shah Abbas III'], [1736, 'Nader Shah'], [1747, 'Adil Shah'], [1748, 'Shahrokh Shah'], [1751, 'Karim Khan Zand'], [1779, 'Sadiq Khan Zand'], [1781, 'Ali-Morad Khan Zand'],
      [1785, 'Jafar Khan Zand'], [1789, 'Lotf Ali Khan Zand'], [1794, 'Agha Mohammad Khan Qajar'], [1797, 'Fath-Ali Shah'], [1834, 'Mohammad Shah'], [1848, 'Naser al-Din Shah'], [1896, 'Mozaffar ad-Din Shah'], [1907, 'Mohammad Ali Shah'], [1909, 'Ahmad Shah'],
      [1925, 'Reza Shah'], [1941, 'Mohammad Reza Shah'], [1979, 'Ayatollah Ruhollah Khomeini'], [1989, 'Ayatollah Ali Khamenei']],
    G: [[1700, null], [1951, 'Mohammad Mosaddegh'], [1953, null], [1981, 'Ali Khamenei'], [1989, 'Akbar Hashemi Rafsanjani'], [1997, 'Mohammad Khatami'], [2005, 'Mahmoud Ahmadinejad'], [2013, 'Hassan Rouhani'], [2021, 'Ebrahim Raisi'], [2024, 'Masoud Pezeshkian']], gt: 'Prime Minister or President',
  },
  KOR: { S: [[1700, 'King Sukjong'], [1720, 'King Gyeongjong'], [1724, 'King Yeongjo'], [1776, 'King Jeongjo'], [1800, 'King Sunjo'], [1834, 'King Heonjong'], [1849, 'King Cheoljong'], [1864, 'King Gojong'], [1897, 'Emperor Gojong'], [1907, 'Emperor Sunjong'], [1910, null],
    [1948, 'President Syngman Rhee'], [1960, 'President Yun Posun'], [1962, 'Park Chung-hee'], [1979.95, 'President Choi Kyu-hah'], [1980, 'President Chun Doo-hwan'], [1988, 'President Roh Tae-woo'], [1993, 'President Kim Young-sam'], [1998, 'President Kim Dae-jung'],
    [2003, 'President Roh Moo-hyun'], [2008, 'President Lee Myung-bak'], [2013, 'President Park Geun-hye'], [2017, 'President Moon Jae-in'], [2022, 'President Yoon Suk Yeol'], [2025, 'President Lee Jae-myung']] },
  THA: {
    S: [[1700, 'King Phetracha'], [1703, 'King Suriyenthrathibodi'], [1709, 'King Thai Sa'], [1733, 'King Borommakot'], [1758, 'King Ekkathat'], [1767, 'King Taksin'], [1782, 'King Rama I'], [1809, 'King Rama II'], [1824, 'King Rama III'], [1851, 'King Mongkut (Rama IV)'],
      [1868, 'King Chulalongkorn (Rama V)'], [1910, 'King Vajiravudh (Rama VI)'], [1925, 'King Prajadhipok (Rama VII)'], [1935, 'King Ananda Mahidol (Rama VIII)'], [1946, 'King Bhumibol Adulyadej (Rama IX)'], [2016, 'King Vajiralongkorn (Rama X)']],
    G: [[1700, null], [1932, 'Phraya Manopakorn Nitithada'], [1933, 'Phraya Phahon'], [1938, 'Plaek Phibunsongkhram'], [1944, 'Khuang Aphaiwong'], [1946, 'Pridi Banomyong'], [1948, 'Plaek Phibunsongkhram'], [1959, 'Sarit Thanarat'], [1963, 'Thanom Kittikachorn'],
      [1973, 'Sanya Dharmasakti'], [1975, 'Kukrit Pramoj'], [1977, 'Kriangsak Chamanan'], [1980, 'Prem Tinsulanonda'], [1988, 'Chatichai Choonhavan'], [1991, 'Anand Panyarachun'], [1992, 'Chuan Leekpai'], [1995, 'Banharn Silpa-archa'], [1996, 'Chavalit Yongchaiyudh'],
      [1997, 'Chuan Leekpai'], [2001, 'Thaksin Shinawatra'], [2006, 'Surayud Chulanont'], [2008, 'Abhisit Vejjajiva'], [2011, 'Yingluck Shinawatra'], [2014, 'Prayut Chan-o-cha'], [2023, 'Srettha Thavisin'], [2024, 'Paetongtarn Shinawatra'], [2025, 'Anutin Charnvirakul']], gt: 'Prime Minister',
  },
  ETH: { S: [[1700, 'Emperor Iyasu I'], [1706, 'Emperor Tekle Haymanot I'], [1708, 'Emperor Tewoflos'], [1711, 'Emperor Yostos'], [1716, 'Emperor Dawit III'], [1721, 'Emperor Bakaffa'], [1730, 'Emperor Iyasu II'], [1755, 'Emperor Iyoas I'], [1769, 'Emperor Tekle Haymanot II'],
    [1777, 'Era of the Princes (figurehead emperors)'], [1855, 'Emperor Tewodros II'], [1868, 'Emperor Tekle Giyorgis II'], [1872, 'Emperor Yohannes IV'], [1889, 'Emperor Menelik II'], [1913, 'Lij Iyasu'], [1916, 'Empress Zewditu'], [1930, 'Emperor Haile Selassie'],
    [1936, 'Italian occupation (Haile Selassie in exile)'], [1941, 'Emperor Haile Selassie'], [1974, 'The Derg'], [1977, 'Mengistu Haile Mariam'], [1991, 'Meles Zenawi'], [2012, 'Hailemariam Desalegn'], [2018, 'Abiy Ahmed']] },
  EGY: { S: [[1700, null], [1805, 'Muhammad Ali Pasha'], [1848, 'Abbas I'], [1854, 'Said Pasha'], [1863, 'Ismail Pasha'], [1879, 'Khedive Tewfik'], [1892, 'Khedive Abbas II'], [1914, 'Sultan Hussein Kamel'], [1917, 'Sultan Fuad I'], [1922, 'King Fuad I'], [1936, 'King Farouk'],
    [1952.55, 'King Fuad II (regency)'], [1953, 'President Mohamed Naguib'], [1954, 'Gamal Abdel Nasser'], [1970, 'President Anwar Sadat'], [1981, 'President Hosni Mubarak'], [2011, 'Supreme Council of the Armed Forces'], [2012, 'President Mohamed Morsi'],
    [2013, 'Adly Mansour (interim)'], [2014, 'President Abdel Fattah el-Sisi']] },
  BRA: { S: [[1700, null], [1822, 'Emperor Pedro I'], [1831, 'Emperor Pedro II'], [1889, 'Deodoro da Fonseca'], [1891, 'Floriano Peixoto'], [1894, 'Prudente de Morais'], [1898, 'Campos Sales'], [1902, 'Rodrigues Alves'], [1906, 'Afonso Pena'], [1909, 'Nilo Peçanha'], [1910, 'Hermes da Fonseca'],
    [1914, 'Venceslau Brás'], [1918, 'Delfim Moreira'], [1919, 'Epitácio Pessoa'], [1922, 'Artur Bernardes'], [1926, 'Washington Luís'], [1930, 'Getúlio Vargas'], [1945.85, 'José Linhares'], [1946, 'Eurico Gaspar Dutra'], [1951, 'Getúlio Vargas'], [1954, 'Café Filho'],
    [1956, 'Juscelino Kubitschek'], [1961, 'Jânio Quadros'], [1961.7, 'João Goulart'], [1964, 'Humberto Castelo Branco'], [1967, 'Artur da Costa e Silva'], [1969, 'Emílio Médici'], [1974, 'Ernesto Geisel'], [1979, 'João Figueiredo'], [1985, 'José Sarney'], [1990, 'Fernando Collor'],
    [1992.99, 'Itamar Franco'], [1995, 'Fernando Henrique Cardoso'], [2003, 'Luiz Inácio Lula da Silva'], [2011, 'Dilma Rousseff'], [2016, 'Michel Temer'], [2019, 'Jair Bolsonaro'], [2023, 'Luiz Inácio Lula da Silva']] },
  ARG: { S: [[1700, null], [1816, 'Supreme Director Juan Martín de Pueyrredón'], [1819, 'Supreme Director José Rondeau'], [1820, null], [1826, 'President Bernardino Rivadavia'], [1827, null], [1829, 'Juan Manuel de Rosas'], [1832, 'Juan Ramón Balcarce'], [1835, 'Juan Manuel de Rosas'],
    [1852, 'Justo José de Urquiza'], [1860, 'Santiago Derqui'], [1862, 'Bartolomé Mitre'], [1868, 'Domingo Sarmiento'], [1874, 'Nicolás Avellaneda'], [1880, 'Julio Argentino Roca'], [1886, 'Miguel Juárez Celman'], [1890, 'Carlos Pellegrini'], [1892, 'Luis Sáenz Peña'],
    [1895, 'José Evaristo Uriburu'], [1898, 'Julio Argentino Roca'], [1904, 'Manuel Quintana'], [1906, 'José Figueroa Alcorta'], [1910, 'Roque Sáenz Peña'], [1914, 'Victorino de la Plaza'], [1916, 'Hipólito Yrigoyen'], [1922, 'Marcelo T. de Alvear'], [1928, 'Hipólito Yrigoyen'],
    [1930, 'José Félix Uriburu'], [1932, 'Agustín P. Justo'], [1938, 'Roberto Ortiz'], [1942, 'Ramón Castillo'], [1943, 'Pedro Ramírez'], [1944, 'Edelmiro Farrell'], [1946, 'Juan Perón'], [1955, 'Pedro Aramburu'], [1958, 'Arturo Frondizi'], [1962, 'José María Guido'],
    [1963, 'Arturo Illia'], [1966, 'Juan Carlos Onganía'], [1970, 'Roberto Levingston'], [1971, 'Alejandro Lanusse'], [1973, 'Juan Perón'], [1974, 'Isabel Perón'], [1976, 'Jorge Videla'], [1981, 'Roberto Viola'], [1981.97, 'Leopoldo Galtieri'], [1982, 'Reynaldo Bignone'],
    [1983.95, 'Raúl Alfonsín'], [1989, 'Carlos Menem'], [1999.95, 'Fernando de la Rúa'], [2002, 'Eduardo Duhalde'], [2003, 'Néstor Kirchner'], [2007.95, 'Cristina Fernández de Kirchner'], [2015.95, 'Mauricio Macri'], [2019.95, 'Alberto Fernández'], [2023.95, 'Javier Milei']] },
  AUS: {
    S: [[1700, null], [1901, 'King Edward VII'], [1910, 'King George V'], [1936, 'King George VI'], [1952, 'Queen Elizabeth II'], [2022, 'King Charles III']],
    G: [[1700, null], [1901, 'Edmund Barton'], [1903, 'Alfred Deakin'], [1904, 'George Reid'], [1905, 'Alfred Deakin'], [1908, 'Andrew Fisher'], [1909, 'Alfred Deakin'], [1910, 'Andrew Fisher'], [1913, 'Joseph Cook'], [1914, 'Andrew Fisher'], [1915, 'Billy Hughes'], [1923, 'Stanley Bruce'],
      [1929, 'James Scullin'], [1932, 'Joseph Lyons'], [1939, 'Robert Menzies'], [1941, 'John Curtin'], [1945, 'Ben Chifley'], [1949.95, 'Robert Menzies'], [1966, 'Harold Holt'], [1968, 'John Gorton'], [1971, 'William McMahon'], [1972.95, 'Gough Whitlam'], [1975.87, 'Malcolm Fraser'],
      [1983, 'Bob Hawke'], [1991.97, 'Paul Keating'], [1996, 'John Howard'], [2007.92, 'Kevin Rudd'], [2010, 'Julia Gillard'], [2013.7, 'Tony Abbott'], [2015, 'Malcolm Turnbull'], [2018, 'Scott Morrison'], [2022, 'Anthony Albanese']], gt: 'Prime Minister',
  },
};
if (typeof RULERS !== 'undefined') for (const k in WORLD_RULERS) if (!RULERS[k]) RULERS[k] = WORLD_RULERS[k];

// ---------- railways, roads, air routes and sea lanes of the wider world (same formats as transport.js) ----------
// Railway years are when the through line between the two cities opened.
const WORLD_RAIL = [
  // India, Pakistan, Bangladesh, Sri Lanka
  ['Mumbai', 'Pune', 1863], ['Mumbai', 'Ahmedabad', 1864], ['Kolkata', 'Patna', 1862], ['Patna', 'Varanasi', 1862], ['Varanasi', 'Kanpur', 1865], ['Kanpur', 'Agra', 1866], ['Agra', 'Delhi', 1866],
  ['Lucknow', 'Kanpur', 1867], ['Varanasi', 'Lucknow', 1872], ['Mumbai', 'Nagpur', 1867], ['Nagpur', 'Kolkata', 1900], ['Chennai', 'Bengaluru', 1864], ['Pune', 'Hyderabad', 1874], ['Chennai', 'Pune', 1871],
  ['Delhi', 'Jaipur', 1874], ['Jaipur', 'Ahmedabad', 1881], ['Delhi', 'Amritsar', 1870], ['Amritsar', 'Lahore', 1862], ['Lahore', 'Multan', 1865], ['Multan', 'Karachi', 1878], ['Lahore', 'Islamabad', 1880],
  ['Islamabad', 'Peshawar', 1883], ['Chennai', 'Madurai', 1875], ['Chennai', 'Visakhapatnam', 1893], ['Visakhapatnam', 'Kolkata', 1900], ['Bengaluru', 'Mysore', 1882], ['Chennai', 'Coimbatore', 1862],
  ['Coimbatore', 'Kochi', 1902], ['Kolkata', 'Jamshedpur', 1908], ['Jodhpur', 'Jaipur', 1885], ['Indore', 'Ahmedabad', 1880], ['Dhaka', 'Chittagong', 1895], ['Colombo', 'Kandy', 1867],
  // China
  ['Tianjin', 'Beijing', 1897], ['Beijing', 'Shijiazhuang', 1903], ['Shijiazhuang', 'Zhengzhou', 1905], ['Zhengzhou', 'Wuhan', 1906], ['Wuhan', 'Changsha', 1918], ['Changsha', 'Guangzhou', 1936],
  ['Shanghai', 'Suzhou', 1906], ['Suzhou', 'Nanjing', 1908], ['Shanghai', 'Hangzhou', 1909], ['Hangzhou', 'Ningbo', 1937], ['Tianjin', 'Jinan', 1912], ['Jinan', 'Nanjing', 1912], ['Qingdao', 'Jinan', 1904],
  ['Beijing', 'Shenyang', 1912], ['Harbin', 'Changchun', 1903], ['Changchun', 'Shenyang', 1903], ['Shenyang', 'Dalian', 1903], ['Harbin', 'Vladivostok', 1903], ['Shijiazhuang', 'Taiyuan', 1907],
  ['Guangzhou', 'Hong Kong', 1911], ['Kunming', 'Hanoi', 1910], ['Zhengzhou', "Xi'an", 1934], ["Xi'an", 'Lanzhou', 1952], ['Lanzhou', 'Ürümqi', 1962], ['Chengdu', 'Chongqing', 1952], ['Chengdu', "Xi'an", 1958],
  ['Hangzhou', 'Nanchang', 1937], ['Nanchang', 'Changsha', 1937], ['Nanchang', 'Fuzhou', 1959], ['Fuzhou', 'Xiamen', 1957], ['Guiyang', 'Kunming', 1966], ['Guiyang', 'Changsha', 1972], ['Guiyang', 'Chongqing', 1965],
  ['Nanning', 'Guangzhou', 1955], ['Baotou', 'Beijing', 1923], ['Baotou', 'Lanzhou', 1958], ['Hefei', 'Nanjing', 1936], ['Lanzhou', 'Lhasa', 2006], ['Ürümqi', 'Kashgar', 1999], ['Ürümqi', 'Almaty', 1990],
  ['Beijing', 'Ulaanbaatar', 1956], ['Ulaanbaatar', 'Irkutsk', 1949], ['Kunming', 'Vientiane', 2021],
  ['Beijing', 'Tianjin', 2008, 'hsr'], ['Wuhan', 'Guangzhou', 2009, 'hsr'], ['Shanghai', 'Hangzhou', 2010, 'hsr'], ['Zhengzhou', "Xi'an", 2010, 'hsr'], ['Shanghai', 'Nanjing', 2010, 'hsr'], ['Nanjing', 'Jinan', 2011, 'hsr'],
  ['Jinan', 'Beijing', 2011, 'hsr'], ['Guangzhou', 'Shenzhen', 2011, 'hsr'], ['Beijing', 'Zhengzhou', 2012, 'hsr'], ['Zhengzhou', 'Wuhan', 2012, 'hsr'], ['Harbin', 'Shenyang', 2012, 'hsr'], ['Shenyang', 'Dalian', 2012, 'hsr'],
  ['Lanzhou', 'Ürümqi', 2014, 'hsr'], ['Chengdu', 'Chongqing', 2015, 'hsr'], ["Xi'an", 'Chengdu', 2017, 'hsr'], ['Shenzhen', 'Hong Kong', 2018, 'hsr'], ['Guiyang', 'Guangzhou', 2014, 'hsr'], ['Kunming', 'Guiyang', 2016, 'hsr'],
  ['Taipei', 'Kaohsiung', 1908], ['Taipei', 'Kaohsiung', 2007, 'hsr'],
  // Japan and Korea
  ['Kyoto', 'Osaka', 1877], ['Tokyo', 'Nagoya', 1889], ['Nagoya', 'Kyoto', 1889], ['Osaka', 'Hiroshima', 1894], ['Hiroshima', 'Fukuoka', 1901], ['Tokyo', 'Sendai', 1887], ['Fukuoka', 'Nagasaki', 1898],
  ['Kanazawa', 'Kyoto', 1898], ['Sendai', 'Sapporo', 1988], ['Tokyo', 'Nagoya', 1964, 'hsr'], ['Nagoya', 'Kyoto', 1964, 'hsr'], ['Kyoto', 'Osaka', 1964, 'hsr'], ['Osaka', 'Hiroshima', 1975, 'hsr'],
  ['Hiroshima', 'Fukuoka', 1975, 'hsr'], ['Tokyo', 'Sendai', 1982, 'hsr'], ['Tokyo', 'Kanazawa', 2015, 'hsr'],
  ['Seoul', 'Daegu', 1905], ['Daegu', 'Busan', 1905], ['Seoul', 'Pyongyang', 1906], ['Pyongyang', 'Shenyang', 1911], ['Seoul', 'Daegu', 2004, 'hsr'], ['Daegu', 'Busan', 2010, 'hsr'],
  // South-east Asia
  ['Yangon', 'Mandalay', 1889], ['Bangkok', 'Ayutthaya', 1897], ['Ayutthaya', 'Chiang Mai', 1921], ['Bangkok', 'George Town', 1918], ['George Town', 'Kuala Lumpur', 1903], ['Kuala Lumpur', 'Malacca', 1905],
  ['Kuala Lumpur', 'Singapore', 1923], ['Hue', 'Da Nang', 1906], ['Hanoi', 'Hue', 1927], ['Da Nang', 'Ho Chi Minh City', 1936], ['Jakarta', 'Bandung', 1884], ['Bandung', 'Yogyakarta', 1894],
  ['Yogyakarta', 'Surabaya', 1894], ['Jakarta', 'Semarang', 1912], ['Semarang', 'Surabaya', 1903], ['Jakarta', 'Bandung', 2023, 'hsr'],
  // Siberia and Central Asia
  ['Omsk', 'Novosibirsk', 1896], ['Novosibirsk', 'Krasnoyarsk', 1898], ['Krasnoyarsk', 'Irkutsk', 1898], ['Irkutsk', 'Khabarovsk', 1916], ['Khabarovsk', 'Vladivostok', 1897], ['Irkutsk', 'Harbin', 1903],
  ['Ashgabat', 'Bukhara', 1886], ['Bukhara', 'Samarkand', 1888], ['Samarkand', 'Tashkent', 1899], ['Tashkent', 'Kokand', 1899], ['Tashkent', 'Almaty', 1930], ['Almaty', 'Novosibirsk', 1930],
  ['Almaty', 'Astana', 1953], ['Astana', 'Omsk', 1953], ['Bishkek', 'Almaty', 1924], ['Dushanbe', 'Samarkand', 1929],
  // Middle East
  ['Tehran', 'Abadan', 1938], ['Tehran', 'Mashhad', 1957], ['Tehran', 'Tabriz', 1958], ['Tehran', 'Isfahan', 1971], ['Isfahan', 'Shiraz', 2009], ['Baghdad', 'Basra', 1920], ['Mosul', 'Baghdad', 1940],
  ['Aleppo', 'Mosul', 1940], ['Adana', 'Aleppo', 1918], ['Damascus', 'Aleppo', 1906], ['Damascus', 'Amman', 1903], ['Riyadh', 'Dhahran', 1951], ['Mecca', 'Jeddah', 2018, 'hsr'], ['Jeddah', 'Medina', 2018, 'hsr'],
  ['Tel Aviv', 'Jerusalem', 1892],
  // Africa
  ['Alexandria', 'Cairo', 1856], ['Cairo', 'Port Said', 1904], ['Algiers', 'Oran', 1871], ['Algiers', 'Constantine', 1886], ['Constantine', 'Tunis', 1884], ['Rabat', 'Fez', 1923], ['Casablanca', 'Rabat', 1925],
  ['Tangier', 'Fez', 1927], ['Casablanca', 'Marrakesh', 1928], ['Fez', 'Oran', 1934], ['Casablanca', 'Tangier', 2018, 'hsr'], ['Dakar', 'Bamako', 1924], ['Abidjan', 'Ouagadougou', 1954], ['Accra', 'Kumasi', 1923],
  ['Lagos', 'Ibadan', 1901], ['Ibadan', 'Kano', 1912], ['Mombasa', 'Nairobi', 1899], ['Nairobi', 'Kampala', 1931], ['Cape Town', 'Kimberley', 1885], ['Kimberley', 'Johannesburg', 1892], ['Johannesburg', 'Pretoria', 1893],
  ['Johannesburg', 'Durban', 1895], ['Pretoria', 'Maputo', 1895], ['Kimberley', 'Harare', 1902], ['Harare', 'Lusaka', 1906], ['Lusaka', 'Lubumbashi', 1910], ['Lubumbashi', 'Mbuji-Mayi', 1928], ['Lusaka', 'Dar es Salaam', 1975],
  // South America
  ['Santiago', 'Valparaíso', 1863], ['Santiago', 'Concepción', 1873], ['Rosario', 'Córdoba (Argentina)', 1870], ['Córdoba (Argentina)', 'Tucumán', 1876], ['Buenos Aires', 'Rosario', 1886], ['Buenos Aires', 'Mendoza', 1885],
  ['Mendoza', 'Santiago', 1910], ['Buenos Aires', 'Asunción', 1913], ['São Paulo', 'Rio de Janeiro', 1877], ['Rio de Janeiro', 'Belo Horizonte', 1910], ['São Paulo', 'Curitiba', 1910], ['Curitiba', 'Porto Alegre', 1910],
  ['Porto Alegre', 'Montevideo', 1913], ['Cusco', 'Arequipa', 1908], ['La Paz (Bolivia)', 'Potosí', 1912], ['Quito', 'Guayaquil', 1908], ['Caracas', 'Valencia (Venezuela)', 1894], ['Santa Cruz de la Sierra', 'São Paulo', 1955],
  ['Salvador', 'Recife', 1950],
  // Australia and New Zealand
  ['Sydney', 'Melbourne', 1883], ['Melbourne', 'Adelaide', 1887], ['Sydney', 'Brisbane', 1889], ['Sydney', 'Canberra', 1914], ['Adelaide', 'Perth', 1917], ['Adelaide', 'Darwin', 2004], ['Auckland', 'Wellington', 1908],
];
// [from, to, opened, superseded (0 = still in use), kind]
const WORLD_ROADS = [
  ['Lahore', 'Delhi', 1700, 0, 'trail'], ['Delhi', 'Agra', 1700, 0, 'trail'], ['Agra', 'Varanasi', 1700, 0, 'trail'], ['Varanasi', 'Patna', 1700, 0, 'trail'], ['Patna', 'Kolkata', 1700, 0, 'trail'], ['Peshawar', 'Lahore', 1700, 0, 'trail'],
  ['Kabul', 'Peshawar', 1700, 0, 'trail'], ['Beijing', 'Jinan', 1700, 0, 'trail'], ['Jinan', 'Nanjing', 1700, 0, 'trail'], ['Beijing', "Xi'an", 1700, 0, 'trail'], ["Xi'an", 'Lanzhou', 1700, 0, 'trail'], ['Lanzhou', 'Kashgar', 1700, 0, 'trail'],
  ['Kashgar', 'Samarkand', 1700, 0, 'trail'], ['Samarkand', 'Bukhara', 1700, 0, 'trail'], ['Bukhara', 'Mashhad', 1700, 0, 'trail'], ['Mashhad', 'Tehran', 1700, 0, 'trail'], ['Isfahan', 'Shiraz', 1700, 0, 'trail'], ['Tehran', 'Isfahan', 1700, 0, 'trail'],
  ['Tabriz', 'Tehran', 1700, 0, 'trail'], ['Baghdad', 'Aleppo', 1700, 0, 'trail'], ['Damascus', 'Mecca', 1700, 0, 'trail'], ['Cairo', 'Mecca', 1700, 0, 'trail'], ['Tokyo', 'Kyoto', 1700, 0, 'trail'], ['Kyoto', 'Osaka', 1700, 0, 'trail'],
  ['Seoul', 'Busan', 1700, 0, 'trail'], ['Lima', 'Cusco', 1700, 0, 'trail'], ['Cusco', 'Potosí', 1700, 0, 'trail'], ['Potosí', 'Tucumán', 1700, 0, 'trail'], ['Tucumán', 'Córdoba (Argentina)', 1700, 0, 'trail'], ['Córdoba (Argentina)', 'Buenos Aires', 1700, 0, 'trail'],
  ['Santiago', 'Mendoza', 1700, 0, 'trail'], ['Bogotá', 'Quito', 1700, 0, 'trail'], ['Rio de Janeiro', 'Ouro Preto', 1707, 0, 'trail'], ['São Paulo', 'Rio de Janeiro', 1700, 0, 'trail'], ['Timbuktu', 'Marrakesh', 1700, 1900, 'trail'],
  ['Kano', 'Tripoli', 1700, 1900, 'trail'], ['Gondar', 'Khartoum', 1700, 0, 'trail'], ['Cape Town', 'Kimberley', 1871, 0, 'trail'], ['Sydney', 'Melbourne', 1838, 0, 'trail'],
  ['Beijing', 'Shijiazhuang', 1993, 0, 'motorway'], ['Shanghai', 'Nanjing', 1996, 0, 'motorway'], ['Beijing', 'Tianjin', 1993, 0, 'motorway'], ['Guangzhou', 'Shenzhen', 1994, 0, 'motorway'], ['Shenyang', 'Dalian', 1990, 0, 'motorway'],
  ['Tokyo', 'Nagoya', 1969, 0, 'motorway'], ['Nagoya', 'Osaka', 1965, 0, 'motorway'], ['Seoul', 'Busan', 1970, 0, 'motorway'], ['Delhi', 'Agra', 2012, 0, 'motorway'], ['Mumbai', 'Pune', 2002, 0, 'motorway'], ['Delhi', 'Mumbai', 2023, 0, 'motorway'],
  ['Kuala Lumpur', 'Singapore', 1994, 0, 'motorway'], ['Bangkok', 'Chiang Mai', 1950, 0, 'road'], ['São Paulo', 'Rio de Janeiro', 1951, 0, 'motorway'], ['Brasília', 'Belo Horizonte', 1960, 0, 'road'], ['Brasília', 'Belém', 1960, 0, 'road'],
  ['Buenos Aires', 'Rosario', 1980, 0, 'motorway'], ['Johannesburg', 'Pretoria', 1968, 0, 'motorway'], ['Johannesburg', 'Durban', 1986, 0, 'motorway'], ['Lagos', 'Ibadan', 1978, 0, 'motorway'], ['Cairo', 'Alexandria', 1959, 0, 'road'],
  ['Sydney', 'Canberra', 1994, 0, 'motorway'], ['Sydney', 'Melbourne', 2013, 0, 'motorway'], ['Tehran', 'Isfahan', 1990, 0, 'motorway'], ['Riyadh', 'Dhahran', 1985, 0, 'motorway'], ['Riyadh', 'Mecca', 1985, 0, 'motorway'],
  ['Lima', 'Santiago', 1950, 0, 'road'], ['Bogotá', 'Caracas', 1950, 0, 'road'], ['Nairobi', 'Mombasa', 1968, 0, 'road'], ['Cape Town', 'Johannesburg', 1950, 0, 'road'], ['Kabul', 'Kandahar', 1966, 0, 'road'],
];
// [from, to, first scheduled service]
const WORLD_AIR = [
  ['London', 'Cairo', 1927], ['Cairo', 'Baghdad', 1927], ['Baghdad', 'Karachi', 1929], ['Karachi', 'Delhi', 1929], ['Delhi', 'Kolkata', 1933], ['Kolkata', 'Yangon', 1933], ['Yangon', 'Bangkok', 1933], ['Bangkok', 'Singapore', 1933],
  ['Singapore', 'Darwin', 1934], ['Darwin', 'Brisbane', 1934], ['Brisbane', 'Sydney', 1930], ['Sydney', 'Melbourne', 1930], ['Amsterdam', 'Jakarta', 1930], ['Cairo', 'Khartoum', 1931], ['Khartoum', 'Nairobi', 1931],
  ['Nairobi', 'Johannesburg', 1932], ['Johannesburg', 'Cape Town', 1932], ['Toulouse', 'Dakar', 1925], ['Dakar', 'Recife', 1930], ['Recife', 'Rio de Janeiro', 1930], ['Rio de Janeiro', 'Buenos Aires', 1930], ['Buenos Aires', 'Santiago', 1929],
  ['Miami', 'Rio de Janeiro', 1930], ['San Francisco', 'Honolulu', 1935], ['Honolulu', 'Manila', 1935], ['Manila', 'Hong Kong', 1937], ['Tokyo', 'Osaka', 1929], ['Tokyo', 'Seoul', 1929], ['Seoul', 'Dalian', 1929], ['Shanghai', 'Beijing', 1933],
  ['Shanghai', 'Wuhan', 1929], ['Wuhan', 'Chongqing', 1931], ['Karachi', 'Mumbai', 1932], ['Mumbai', 'Chennai', 1932], ['Tokyo', 'Honolulu', 1954], ['Sydney', 'Auckland', 1940], ['London', 'Johannesburg', 1952], ['London', 'Tokyo', 1953],
  ['Moscow', 'Beijing', 1956], ['London', 'Sydney', 1959], ['Tokyo', 'San Francisco', 1954], ['New York', 'Tokyo', 1960], ['London', 'Hong Kong', 1958], ['Sydney', 'Singapore', 1959], ['Paris', 'Rio de Janeiro', 1960],
  ['London', 'Lagos', 1960], ['New York', 'São Paulo', 1960], ['London', 'Dubai', 1975], ['Dubai', 'Mumbai', 1985], ['Dubai', 'Sydney', 1996], ['Dubai', 'London', 1987], ['Doha', 'London', 1997], ['Singapore', 'London', 1971],
  ['Beijing', 'New York', 1981], ['Shanghai', 'San Francisco', 1981], ['Seoul', 'Los Angeles', 1972], ['Delhi', 'London', 1948], ['Addis Ababa', 'Cairo', 1946], ['Addis Ababa', 'Beijing', 1973], ['Johannesburg', 'Perth', 1957],
  ['Santiago', 'Auckland', 1974], ['Singapore', 'New York', 2004], ['Perth', 'London', 2018], ['Istanbul', 'Tokyo', 1989], ['Nairobi', 'Mumbai', 1950], ['Lima', 'Miami', 1947], ['Bogotá', 'Miami', 1946], ['Mexico City', 'Lima', 1950],
];
// [from, to, first year, last year, ships, 1 = through a ship canal]
const WORLD_SEA = [
  ['Lisbon', 'Salvador', 1700, 2060, 2], ['Lisbon', 'Rio de Janeiro', 1700, 2060, 2], ['Salvador', 'Luanda', 1700, 1850, 2], ['Amsterdam', 'Cape Town', 1700, 1869, 2], ['Cape Town', 'Jakarta', 1700, 1869, 2], ['London', 'Cape Town', 1700, 2060, 2],
  ['Cape Town', 'Kolkata', 1700, 1869, 2], ['Cape Town', 'Mumbai', 1700, 1869, 1], ['Lisbon', 'Luanda', 1700, 1975, 1], ['Guangzhou', 'Jakarta', 1700, 2060, 2], ['Guangzhou', 'Manila', 1700, 2060, 1], ['Manila', 'Acapulco', 1700, 1815, 1],
  ['Nagasaki', 'Jakarta', 1700, 1858, 1], ['Surat', 'Jeddah', 1700, 1900, 1], ['Surat', 'Basra', 1700, 1900, 1], ['Muscat', 'Zanzibar', 1700, 1900, 2], ['Zanzibar', 'Mumbai', 1750, 2060, 1], ['Chennai', 'Malacca', 1700, 1870, 1],
  ['Kolkata', 'Guangzhou', 1780, 1870, 2], ['Kolkata', 'Yangon', 1826, 2060, 1], ['Seville', 'Lima', 1700, 1820, 1], ['Lima', 'Valparaíso', 1700, 2060, 1], ['Buenos Aires', 'Montevideo', 1726, 2060, 2], ['London', 'Buenos Aires', 1810, 2060, 2],
  ['Liverpool', 'Rio de Janeiro', 1808, 2060, 2], ['London', 'Sydney', 1788, 1869, 2], ['Sydney', 'Auckland', 1840, 2060, 1], ['Sydney', 'Melbourne', 1835, 2060, 2], ['Melbourne', 'Perth', 1850, 2060, 1], ['Liverpool', 'Lagos', 1850, 2060, 1],
  ['Singapore', 'Hong Kong', 1842, 2060, 3], ['Hong Kong', 'Shanghai', 1843, 2060, 3], ['Shanghai', 'Nagasaki', 1859, 2060, 2], ['Shanghai', 'Tokyo', 1859, 2060, 3], ['Kolkata', 'Singapore', 1819, 2060, 2], ['Mumbai', 'Aden', 1839, 2060, 2],
  ['San Francisco', 'Tokyo', 1867, 2060, 3], ['San Francisco', 'Honolulu', 1850, 2060, 2], ['Honolulu', 'Sydney', 1870, 2060, 1], ['Vancouver', 'Tokyo', 1887, 2060, 2], ['Los Angeles', 'Shanghai', 1950, 2060, 3], ['Seattle', 'Busan', 1960, 2060, 2],
  ['Valparaíso', 'Sydney', 1850, 2060, 1], ['Tokyo', 'Busan', 1876, 2060, 2], ['Vladivostok', 'Nagasaki', 1870, 2060, 1], ['Dubai', 'Mumbai', 1900, 2060, 2], ['Abadan', 'Mumbai', 1912, 2060, 1], ['Dhahran', 'Tokyo', 1950, 2060, 2],
  ['Singapore', 'Jakarta', 1819, 2060, 2], ['Singapore', 'Bangkok', 1826, 2060, 1], ['Hong Kong', 'Manila', 1842, 2060, 1], ['Durban', 'Mumbai', 1860, 2060, 1], ['Mombasa', 'Mumbai', 1890, 2060, 1], ['Rio de Janeiro', 'Hamburg', 1870, 2060, 1],
  ['London', 'Mumbai', 1869, 2060, 3, 1], ['Marseille', 'Singapore', 1869, 2060, 2, 1], ['London', 'Sydney', 1869, 2060, 2, 1], ['Amsterdam', 'Jakarta', 1869, 2060, 2, 1], ['Rotterdam', 'Shanghai', 1990, 2060, 3, 1], ['Port Said', 'Aden', 1869, 2060, 2, 1],
  ['New York', 'San Francisco', 1914, 2060, 2, 1], ['New York', 'Valparaíso', 1914, 2060, 1, 1], ['Liverpool', 'Lima', 1914, 2060, 1, 1], ['Shanghai', 'New York', 1950, 2060, 2, 1],
];
if (typeof RAIL_LINES !== 'undefined') RAIL_LINES.push(...WORLD_RAIL);
if (typeof ROADS !== 'undefined') ROADS.push(...WORLD_ROADS);
if (typeof AIR_ROUTES !== 'undefined') AIR_ROUTES.push(...WORLD_AIR);
if (typeof SEA_LANES !== 'undefined') SEA_LANES.push(...WORLD_SEA);
