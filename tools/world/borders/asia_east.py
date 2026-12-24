# China, Korea, Japan, Taiwan, Hong Kong.
from lib import *
cn = c('CHN') & ~u('CN-XJ', 'CN-XZ', 'CN-QH') & ~(u('CN-SC') & lon(0, 101.4)) & ~(u('CN-YN') & lat(27.4) & lon(0, 100.0))
T(cn, 'CHN 1700')
manch = u('CN-HL', 'CN-JL', 'CN-LN') | (u('CN-NM') & lon(117.5) & lat(42.0))
R('JPN', 1932, 1945, manch); R('JPN', 1933, 1945, u('CN-NM') & lon(117.5) & lat(41.0)); R('JPN', 1933, 1945, u('CN-HE') & lat(40.4) & lon(116.5))                               # Manchukuo and Jehol, Japan's puppet state
dal = u('CN-LN') & lat(0, 39.6) & lon(121.0, 123.0)
R('RUS', 1898, 1905, dal); R('JPN', 1905, 1932, dal); R('SOV', 1945, 1955, dal)                                       # Port Arthur and Dalian
if 'Qingdao' in CITY: R('DEU', 1898, 1914, city('Qingdao')); R('JPN', 1914, 1922, city('Qingdao'))
# the war of 1937-45: what Japan held
def occupied(y0, y1, w): R('JPN', y0, y1, w & c('CHN'), only=['CHN'])
# by the end of 1937 the north to Taiyuan and Jinan, Shanghai, Nanjing and Hangzhou; 1938 Shandong, Kaifeng, Wuhan, Canton, Amoy; 1939 Nanchang and Hainan; 1940 Yichang; 1941 Ningbo; 1944 the road to Indochina
occupied(1937, 1945, u('CN-HE', 'CN-BJ', 'CN-TJ') | (u('CN-SD') & lat(36.5) & lon(0, 118.5)) | (u('CN-SX') & lat(37.0)) | (u('CN-NM') & lon(109.3, 117.5) & lat(40.0)))
occupied(1937, 1945, u('CN-SH') | (u('CN-JS') & lat(0, 32.7)) | (u('CN-ZJ') & lat(30.1)) | (u('CN-AH') & lat(0, 32.0) & lon(118.0)))
occupied(1938, 1945, u('CN-SD', 'CN-SX', 'CN-JS') | (u('CN-AH') & lat(0, 33.0) & lon(117.0)) | (u('CN-HA') & lon(114.0) & lat(34.2)) | (u('CN-HB') & lon(112.8) & lat(0, 31.5)) | (u('CN-JX') & lat(29.3) & lon(0, 116.5)))
occupied(1938, 1945, (u('CN-GD') & box(112.6, 22.4, 114.3, 23.8)) | city('Xiamen', 'Hefei', 'Shenzhen')); occupied(1939, 1945, (u('CN-JX') & lat(28.5) & lon(0, 116.5)) | u('CN-HI')); occupied(1939, 1940, city('Nanning'))
occupied(1940, 1945, u('CN-HB') & box(111.2, 30.2, 112.9, 31.3)); occupied(1941, 1945, city('Ningbo'))
occupied(1944, 1945, (u('CN-HA') & lon(112.0)) | (u('CN-HN') & lon(111.8)) | (u('CN-GX') & lat(0, 25.5)) | (u('CN-GD') & lon(0, 113.8)) | city('Fuzhou', 'Wenzhou'))
T(c('TWN'), 'CHN 1700|JPN 1895|CHN 1945|Taiwan 1949')
T(c('HKG'), 'CHN 1700|GBR 1842|JPN 1942|GBR 1945|CHN 1997')
T(c('KOR'), 'KOR 1700|JPN 1910|KOR 1945')
T(c('PRK'), 'KOR 1700|JPN 1910|PRK 1945')
jp = c('JPN')
T(jp, 'JPN 1700')
T(u('JP-01'), 'Ainu 1700|JPN 1799'); T(u('JP-01') & lat(0, 42.3) & lon(0, 141.3), 'JPN 1700')
T(u('JP-47'), 'Ryukyu Kingdom 1700|JPN 1879|USA 1945|JPN 1972')
T(u('TW-HUA', 'TW-TTT'), 'Formosan peoples 1700|CHN 1875|JPN 1895|CHN 1945|Taiwan 1949')   # the east coast and the mountains, outside Qing rule until 1875
