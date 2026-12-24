# Land where no state ruled was not empty. Every hex the other files leave without an owner gets the name of the people who lived there,
# from the nearest of these anchors (lon, lat, name or timeline). Nothing here overrides a state.
from lib import *
ANCH = []   # every name used here, for build.py
def P(w, anchors):
    k = np.nonzero(w & (Q < 0).any(0))[0]
    if not len(k): return
    x = np.array([a[0] for a in anchors]); y = np.array([a[1] for a in anchors]); cs = np.cos(np.radians(PY[k]))
    best = (((PX[k][:, None] - x[None]) * cs[:, None]) ** 2 + (PY[k][:, None] - y[None]) ** 2).argmin(1)
    for j, a in enumerate(anchors):
        h = k[best == j]
        if not len(h): print('  people without a hex:', a[2][:60]); continue
        e = [(' '.join(q.split()[:-1]), int(q.split()[-1])) if '|' in a[2] else (a[2], Y0) for q in (s.strip() for s in a[2].split('|'))]
        for i, (o, y0) in enumerate(e):
            y1 = e[i + 1][1] if i + 1 < len(e) else Y1 + 1; s = Q[y0 - Y0:y1 - Y0][:, h]; s[s < 0] = nm(o); Q[y0 - Y0:y1 - Y0][:, h] = s
            RULES.append((o, y0, y1, len(h))); ANCH.append((o,))
AF = c('DZA', 'COD', 'MRT', 'LBY', 'TCD', 'NAM', 'ZAF', 'TZA', 'SDN', 'NER', 'MLI', 'AGO', 'CAF', 'MOZ', 'SDS', 'KEN', 'CMR', 'BWA', 'ETH', 'NGA', 'CIV', 'ZMB', 'GAB', 'SOM', 'COG', 'MAR', 'SOL', 'GIN', 'UGA', 'BFA', 'GHA', 'LBR', 'SAH', 'SLE', 'BEN', 'TGO', 'ERI', 'LSO', 'TUN', 'GNQ', 'SWZ', 'SEN', 'EGY', 'ZWE', 'MWI', 'RWA', 'BDI', 'GMB', 'GNB', 'DJI')
P(AF, [
  # the Sahara
  (-15.2, 17.3, 'Trarza'), (-12.9, 17.3, 'Brakna'), (-13.0, 20.6, 'Adrar'), (-10.8, 18.2, 'Idaw Aish'), (-8.0, 17.2, 'Awlad Mubarak'), (-12.0, 24.5, 'Reguibat'), (-8.0, 23.5, 'Reguibat'), (-14.8, 23.5, 'Awlad Delim'), (-10.5, 27.8, 'Tekna'), (-6.5, 27.0, 'Reguibat'),
  (-5.5, 20.0, 'Berabish'), (-3.0, 22.5, 'Berabish'), (-1.0, 20.0, 'Kunta'), (1.5, 19.5, 'Tuareg'), (3.0, 16.5, 'Tuareg'), (3.5, 21.5, 'Tuareg'), (5.5, 24.0, 'Tuareg'), (8.8, 25.5, 'Tuareg'), (6.5, 19.0, 'Tuareg'), (7.5, 16.0, 'Tuareg'),
  (-1.5, 27.0, 'Tuat oases'), (1.5, 27.3, 'Tuat oases'), (-2.5, 30.3, 'Dawi Mani'), (2.7, 30.8, 'Chaamba'), (5.5, 30.5, 'Chaamba'), (7.0, 32.5, 'Chaamba'), (0.5, 32.3, 'Awlad Sidi Shaykh'), (-5.0, 29.8, 'Ait Atta'),
  (13.5, 23.5, 'Toubou'), (16.0, 21.5, 'Toubou'), (12.5, 19.5, 'Toubou'), (18.5, 19.0, 'Toubou'), (21.5, 18.0, 'Toubou'), (16.0, 16.5, 'Toubou'), (22.5, 24.2, 'Toubou 1700|Zuwayya 1840'), (12.0, 28.8, 'Tuareg'), (16.5, 29.0, 'Awlad Sulayman'), (20.5, 29.3, 'Zuwayya'), (24.0, 29.5, 'Awlad Ali'), (24.5, 27.0, 'Awlad Ali'),
  # the Nile
  (24.3, 16.5, 'Zaghawa'), (28.5, 17.0, 'Kababish'), (30.5, 19.5, 'Kababish'), (32.0, 18.6, 'Shaigiya'), (35.0, 19.5, 'Beja'), (34.5, 21.5, 'Beja'), (36.8, 16.0, 'Beni Amer'), (30.3, 11.6, 'Nuba'), (28.0, 11.3, 'Baggara'), (25.2, 9.6, 'Kresh'), (27.0, 8.5, 'Dinka'), (29.5, 8.0, 'Dinka'), (31.7, 7.2, 'Dinka'), (32.6, 11.5, 'Dinka'), (31.0, 8.9, 'Nuer'), (32.6, 8.4, 'Nuer'), (31.8, 10.0, 'Shilluk Kingdom'),
  (31.7, 4.8, 'Bari'), (33.4, 6.3, 'Murle'), (33.8, 4.9, 'Toposa'), (34.3, 8.0, 'Anuak'), (28.5, 6.0, 'Jur and Bongo'),
  # Ethiopia, the Horn
  (35.0, 11.0, 'Gumuz'), (34.6, 9.8, 'Berta'), (36.3, 5.6, 'Omo peoples'), (37.8, 6.7, 'Wolayta'), (38.6, 6.4, 'Sidama'), (38.6, 4.7, 'Oromo states'), (41.0, 10.6, 'Afar'), (41.5, 4.8, 'Somali clans'), (44.0, 6.8, 'Somali clans'), (46.0, 7.5, 'Somali clans'), (44.0, 3.5, 'Somali clans'), (47.0, 5.5, 'Somali clans'), (42.0, 1.0, 'Somali clans'), (48.0, 8.0, 'Somali clans'),
  (44.0, 10.2, 'Somali clans 1700|Isaaq Sultanate 1749'), (46.0, 9.8, 'Somali clans 1700|Isaaq Sultanate 1749'), (48.3, 10.6, 'Warsangali Sultanate'),
  # Kenya, Uganda, Tanzania
  (40.2, 1.8, 'Somali clans'), (39.6, 0.2, 'Orma'), (38.3, 3.0, 'Borana'), (37.3, 1.7, 'Samburu'), (35.6, 3.4, 'Turkana'), (35.4, 0.6, 'Kalenjin'), (34.5, -0.6, 'Luo'), (34.6, 0.6, 'Wanga Kingdom'), (37.0, -0.6, 'Kikuyu'), (38.2, -1.4, 'Kamba'), (36.3, -1.2, 'Maasai'), (36.8, -2.6, 'Maasai'), (36.2, -4.5, 'Maasai'), (39.3, -3.3, 'Mijikenda'), (38.4, -3.5, 'Taita'),
  (32.3, 3.0, 'Acholi and Lango'), (34.2, 2.8, 'Karamojong'), (33.8, 1.6, 'Teso'), (33.4, 0.8, 'Busoga'), (31.1, 2.9, 'Alur'),
  (33.2, -2.9, 'Sukuma'), (37.4, -3.2, 'Chagga'), (38.4, -4.8, 'Shambaa Kingdom'), (38.2, -6.2, 'Zigua and Zaramo'), (35.8, -6.0, 'Gogo'), (35.3, -7.9, 'Hehe'), (33.2, -7.3, 'Kimbu'), (31.4, -7.4, 'Fipa'), (30.6, -4.4, 'Ha'), (33.7, -9.0, 'Nyakyusa'), (34.8, -9.4, 'Bena'), (36.7, -8.9, 'Pogoro'), (38.8, -8.8, 'Ngindo'), (35.7, -10.6, 'Matengo 1700|Ngoni 1845'), (37.8, -10.8, 'Yao'), (39.5, -10.7, 'Makonde'), (34.6, -4.4, 'Nyaturu'), (34.3, -1.8, 'Kuria'),
  # the Congo basin
  (30.3, 1.8, 'Lendu and Hema'), (28.6, 1.4, 'Mbuti'), (27.6, 3.0, 'Mangbetu'), (29.3, 0.1, 'Nande'), (28.7, -2.4, 'Shi'), (27.6, -2.7, 'Lega'), (28.4, -4.2, 'Bembe'), (27.2, -5.6, 'Hemba'), (29.4, -7.6, 'Tabwa'), (25.8, 0.8, 'Bua'), (24.2, 3.3, 'Bua'), (24.0, 0.6, 'Topoke'), (24.5, -2.8, 'Tetela'), (25.2, -5.3, 'Songye'), (22.8, 2.5, 'Budja'), (20.3, 3.8, 'Ngbaka'), (22.0, 4.2, 'Ngbandi'), (18.7, 1.8, 'Bangala'), (19.8, 0.2, 'Mongo'), (21.8, -0.6, 'Mongo'), (20.8, -2.2, 'Mongo'), (22.8, -2.4, 'Mongo'), (18.3, -2.3, 'Sakata and Boma'), (17.2, -1.0, 'Bobangi'), (19.4, -4.6, 'Mbala and Pende'), (20.8, -6.4, 'Pende'), (22.4, -6.2, 'Luluwa'), (23.4, -7.4, 'Kanyok'), (27.0, -10.2, 'Sanga'), (28.4, -12.6, 'Lamba'), (28.5, -9.5, 'Lamba'),
  (16.5, 1.6, 'Aka and Baka'), (14.6, 2.3, 'Aka and Baka'), (15.8, -0.6, 'Mbochi'), (13.6, 0.4, 'Kota'), (12.7, -1.9, 'Nzebi'), (11.0, -2.3, 'Punu'), (11.2, 1.2, 'Fang'), (10.3, 0.2, 'Mpongwe'), (9.5, -1.0, 'Orungu'), (12.3, 2.0, 'Fang'), (13.3, -3.3, 'Yombe and Punu'),
  # Cameroon, Central Africa, Chad
  (9.8, 4.1, 'Duala'), (8.7, 3.5, 'Bubi'), (10.2, 5.3, 'Bamileke'), (10.9, 5.8, 'Bamum Kingdom'), (9.9, 6.2, 'Tikar'), (11.8, 3.8, 'Beti'), (13.6, 3.8, 'Maka'), (14.3, 5.8, 'Gbaya'), (16.0, 6.2, 'Gbaya'), (13.8, 7.6, 'Mbum'), (12.3, 7.6, 'Chamba'), (14.0, 10.6, 'Mafa and Kapsiki'), (13.4, 9.2, 'Mafa and Kapsiki'), (15.2, 10.2, 'Musgum and Massa'), (16.0, 8.6, 'Sara'), (18.3, 8.6, 'Sara'), (20.0, 9.3, 'Sara'), (18.0, 4.8, 'Ngbaka'), (20.2, 5.8, 'Banda'), (22.0, 6.8, 'Banda'), (23.8, 7.0, 'Banda'), (24.5, 5.8, 'Azande'), (22.4, 9.2, 'Banda'),
  # West Africa
  (8.9, 7.1, 'Tiv'), (10.4, 8.0, 'Jukun'), (8.0, 5.1, 'Ibibio and Efik'), (9.0, 9.7, 'Jos Plateau peoples'), (7.9, 7.4, 'Idoma and Igala'), (6.9, 9.4, 'Gwari'), (7.2, 6.2, 'Igbo'), (11.8, 9.3, 'Bachama'), (4.0, 10.8, 'Kambari'), (5.3, 11.0, 'Kambari'),
  (0.9, 6.5, 'Ewe'), (1.2, 8.3, 'Atakpame Ewe'), (1.0, 9.6, 'Kabye'), (1.5, 10.5, 'Somba'), (0.4, 9.4, 'Konkomba'), (0.6, 11.7, 'Gurma'), (-0.6, 10.8, 'Frafra'), (-1.6, 11.4, 'Gurunsi'), (-2.4, 9.8, 'Gonja'), (-3.2, 10.4, 'Lobi'), (-4.2, 11.8, 'Bobo'), (-2.6, 12.8, 'Samo'), (0.0, 14.2, 'Fulani of Liptako'),
  (-3.0, 7.9, 'Gyaman'), (-3.4, 6.2, 'Anyi'), (-5.0, 7.3, 'Mande and Kru 1700|Baule 1740'), (-4.2, 5.7, 'Lagoon peoples'), (-5.8, 9.4, 'Senufo'), (-5.6, 11.2, 'Senufo'), (-6.6, 5.9, 'Bété and Kru'), (-7.6, 7.2, 'Dan and Guro'), (-7.4, 9.2, 'Malinke'), (-8.7, 5.4, 'Kru'), (-9.4, 6.8, 'Kpelle'), (-10.8, 7.0, 'Gola and Vai'), (-11.0, 7.9, 'Mende'), (-12.6, 8.7, 'Temne'), (-11.5, 9.5, 'Limba'), (-13.4, 10.1, 'Susu'), (-9.4, 10.4, 'Malinke'), (-9.8, 8.7, 'Kissi and Loma'), (-14.4, 10.9, 'Baga'), (-15.2, 12.1, 'Balanta'), (-16.3, 12.8, 'Jola'),
  (-9.0, 13.0, 'Malinke'), (-5.0, 13.6, 'Bambara'), (-3.4, 14.5, 'Dogon'), (-4.6, 15.0, 'Fulani of Masina'), (0.0, 16.3, 'Songhai'), (2.2, 14.0, 'Zarma'), (-12.5, 14.8, 'Soninke'),
  # southern Africa
  (16.2, -17.4, 'Ovambo'), (15.0, -16.0, 'Nyaneka and Humbe'), (13.0, -16.6, 'Herero'), (13.4, -18.6, 'Herero'), (16.2, -20.8, 'Herero'), (18.5, -21.6, 'Herero'), (14.8, -20.6, 'Damara'), (15.2, -22.7, 'Damara'), (17.0, -25.0, 'Nama'), (17.3, -27.7, 'Nama'), (19.7, -18.1, 'Kavango'), (20.5, -20.3, 'San'), (20.0, -24.4, 'San'), (22.8, -22.6, 'San'), (24.5, -20.8, 'San'), (23.0, -19.4, 'San 1700|Tawana 1795'), (21.5, -25.8, 'San'), (26.8, -20.8, 'Kalanga'),
  (18.5, -14.3, 'Nganguela'), (20.6, -13.8, 'Mbunda'), (19.8, -10.6, 'Chokwe'), (16.2, -9.4, 'Kimbundu'), (15.2, -8.0, 'Kimbundu'), (17.6, -8.2, 'Imbangala'), (14.0, -13.8, 'Ovimbundu'), (21.6, -17.0, 'Mbukushu'),
  (18.0, -30.5, 'Nama'), (18.7, -32.4, 'Khoikhoi'), (20.5, -34.0, 'Khoikhoi'), (23.0, -33.8, 'Khoikhoi'), (25.0, -33.3, 'Khoikhoi'), (20.5, -30.8, 'San'), (22.5, -31.5, 'San'), (24.5, -31.4, 'San'), (21.5, -28.6, 'San'), (23.8, -29.6, 'Korana'), (26.0, -29.6, 'San'), (28.0, -28.7, 'Sotho'), (27.0, -27.4, 'Sotho'), (28.2, -29.6, 'Sotho'), (26.2, -26.2, 'Tswana'), (29.8, -26.0, 'Ndebele and Swazi clans'), (31.2, -26.6, 'Ndebele and Swazi clans'), (31.0, -24.2, 'Tsonga'), (33.0, -23.5, 'Tsonga'), (32.8, -25.2, 'Tsonga'), (34.6, -24.4, 'Chopi'), (34.0, -21.0, 'Ndau'), (35.0, -17.8, 'Sena'), (33.4, -18.8, 'Manyika'),
  (27.0, -16.8, 'Tonga of the Zambezi'), (26.6, -15.6, 'Ila'), (28.4, -14.8, 'Lenje'), (25.3, -13.2, 'Kaonde'), (23.3, -13.2, 'Luvale'), (31.0, -14.0, 'Nsenga'), (31.0, -12.2, 'Bisa'), (33.5, -11.2, 'Tumbuka'), (33.0, -9.8, 'Nyiha'), (36.2, -13.0, 'Yao'), (38.6, -14.6, 'Makua'), (39.4, -12.6, 'Makonde'), (37.0, -16.0, 'Lomwe'), (39.0, -16.0, 'Makua'), (34.8, -14.5, 'Chewa'), (32.0, -15.5, 'Nsenga'),
])
P(c('SAU', 'JOR', 'IRQ', 'SYR', 'YEM', 'OMN', 'ARE', 'KWT', 'QAT', 'IRN', 'ISR', 'LBN'), [
  (39.2, 32.0, 'Anizah'), (40.5, 34.0, 'Anizah'), (38.5, 28.5, 'Anizah'), (41.0, 30.0, 'Anizah'), (36.2, 30.0, 'Huwaytat'), (42.0, 27.7, 'Shammar'), (43.5, 30.0, 'Shammar 1700|Anizah 1791'), (43.0, 32.5, 'Shammar 1700|Anizah 1791'), (45.5, 30.8, 'Muntafiq'), (45.5, 28.5, 'Dhafir'), (46.6, 27.2, 'Mutayr'),
  (40.8, 25.0, 'Harb'), (42.8, 24.2, 'Utaybah'), (46.4, 24.8, 'Nejd towns'), (45.3, 26.0, 'Nejd towns'), (46.7, 22.3, 'Nejd towns'), (42.3, 21.5, 'Utaybah'), (42.5, 19.3, 'Qahtan and Asir'), (44.5, 20.8, 'Qahtan and Asir'), (44.3, 17.6, 'Yam of Najran'), (45.5, 19.3, 'Dawasir'), (45.0, 15.5, 'Yam of Najran'),
  (48.8, 24.0, 'Al Murrah'), (49.5, 21.0, 'Al Murrah'), (48.0, 18.6, 'Al Murrah'), (52.0, 21.0, 'Al Murrah'), (52.0, 18.5, 'Manahil'), (54.0, 22.8, 'Bani Yas'), (54.8, 24.0, 'Bani Yas'), (55.5, 20.3, 'Duru'), (57.3, 20.2, 'Janaba')])
P(c('IND', 'MMR', 'BGD', 'CHN', 'BTN'), [(93.6, 27.9, 'Nyishi and Adi'), (96.0, 28.2, 'Mishmi'), (92.1, 27.6, 'Monpa'), (95.0, 25.8, 'Naga'), (94.6, 27.0, 'Naga'), (92.7, 22.9, 'Mizo'), (92.7, 24.8, 'Mizo'), (95.4, 27.6, 'Singpho'), (97.4, 27.0, 'Kachin'), (98.5, 23.0, 'Wa')])
P(c('VNM', 'LAO', 'KHM'), [(108.2, 13.5, 'Central Highlands peoples')])
P(c('PHL'), [(121.0, 17.2, 'Igorot'), (125.0, 7.8, 'Lumad')])
P(c('IDN', 'PNG', 'TLS', 'MYS', 'SLB', 'VUT') if 'SLB' in CTAB and 'VUT' in CTAB else c('IDN', 'PNG', 'TLS', 'MYS'), [
  (119.9, -9.8, 'Sumba'), (121.2, -8.6, 'Flores kingdoms'), (122.8, -8.5, 'Flores kingdoms'), (118.2, -8.6, 'Sumbawa kingdoms'), (124.8, -8.4, 'Alor and Solor'), (120.2, -2.0, 'Toraja'), (121.6, -3.4, 'Mekongga'), (120.6, 0.4, 'Tomini and Toli-Toli'), (122.6, 0.6, 'Gorontalo'), (122.0, -1.2, 'Banggai'), (125.0, 1.2, 'Minahasa'),
  (130.5, -2.0, 'Papuans'), (134.0, -2.0, 'Papuans'), (138.0, -4.5, 'Papuans'), (141.0, -6.0, 'Papuans'), (145.0, -6.0, 'Papuans'), (148.0, -9.0, 'Papuans'), (150.8, -5.5, 'Bismarck islanders'), (152.0, -4.0, 'Bismarck islanders'), (150.5, -10.6, 'Massim'), (155.3, -6.5, 'Bougainville islanders')])
