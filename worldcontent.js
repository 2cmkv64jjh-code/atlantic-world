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
