# Governments that ruled for years without ever being recognised, and one union of states. Who governed a place is what the map shows, so they belong on it.
# (Not drawn: civil wars without a lasting line, and the secessions after 1945 that hardly anyone recognised, such as Katanga and Biafra.)
from lib import *
from tiles import hx
# ---- Vermont, a republic of its own until it joined the Union
R('Vermont Republic', 1777, 1791, u('US-VT'), only=['USA'])
# ---- the Confederate States, spring 1861 to spring 1865: Virginia without its west, and what the Union armies took year by year
C = 'Confederate States'
csa = u('US-VA', 'US-NC', 'US-SC', 'US-GA', 'US-FL', 'US-AL', 'US-MS', 'US-LA', 'US-TX', 'US-AR', 'US-TN') & ~city('Washington')
tn, la, ms, ar, ga = u('US-TN'), u('US-LA'), u('US-MS'), u('US-AR'), u('US-GA')
R(C, 1861, 1862, csa, only=['USA'])
out62 = (tn & lon(-181, -86.0)) | (la & lon(-91.6) & lat(0, 31.0)) | (u('US-TX') & lon(-181, -104.5)) | city('Norfolk') | hx((-76.3, 35.64))   # Nashville and Memphis, New Orleans, El Paso, Norfolk, New Bern
R(C, 1862, 1864, csa & ~out62, only=['USA'])
out64 = out62 | tn | (ar & lat(34.4)) | (ms & (lon(-181, -90.4) | lat(34.2))) | (la & lon(-91.6)) | city('Huntsville')                       # Chattanooga and Knoxville, Little Rock, Vicksburg and the great river
R(C, 1864, 1865, csa & ~out64, only=['USA'])
# ---- the Heavenly Kingdom of the Taiping: Nanjing its capital 1853-64, the upper river until 1861, Suzhou from 1860, Hangzhou in 1862-63
P = 'Taiping Heavenly Kingdom'; cn = c('CHN')
R(P, 1853, 1864, cn & box(117.7, 30.7, 119.3, 32.3)); R(P, 1853, 1862, cn & box(116.3, 29.9, 117.7, 31.2)); R(P, 1854, 1858, cn & box(115.6, 29.0, 116.7, 29.9))
R(P, 1860, 1864, cn & box(119.3, 30.8, 121.1, 32.0) & ~city('Shanghai')); R(P, 1862, 1864, cn & box(118.8, 29.2, 121.0, 30.8))
# ---- Du Wenxiu's sultanate at Dali, 1856-72; the Republic of the Rif, 1921-26
R('Dali Sultanate', 1857, 1873, cn & box(98.6, 24.4, 101.2, 27.2)); R('Rif Republic', 1921, 1926, hx((-3.5, 35.2), (-4.9, 35.2)))
# ---- the United Arab Republic: Syria governed from Cairo
R('EGY', 1958, 1961, c('SYR'), only=['Syria'])
