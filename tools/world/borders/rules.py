# All the rule files in their order, then a few clean-ups that hold everywhere. import rules -> lib.Q is the finished yearly map.
from lib import *
import asia_south, asia_west, asia_central, asia_east, asia_southeast, africa, europe, americas, oceania, peoples, tiles, states, wars
a = Q[:1922 - Y0]; a[a == nm('SOV')] = nm('RUS')          # Soviet Russia until the Union of 1922
