from rules import *
import collections
for y in (1700, 1800, 1850, 1880, 1900, 1914, 1930, 1950, 1980, 2012):
    k = collections.Counter(C3[Q[y - Y0] < 0]); print(y, sum(k.values()), k.most_common(30))
import check; check.save('/tmp/hist/q.npz')
