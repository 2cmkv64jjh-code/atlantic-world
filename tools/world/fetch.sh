#!/bin/sh
# Downloads the public sources of the world build (all reachable through GitHub).
set -e; D=${1:-/home/claude/world/src}; mkdir -p "$D"; cd "$D"
for y in 1700 1715 1783 1800 1815 1880 1900 1914 1920 1930 1938 1945 1960 1994 2000 2010; do
  curl -sSL -o world_$y.geojson "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_$y.geojson"; done
for n in ne_50m_land ne_50m_admin_0_countries ne_50m_lakes ne_50m_glaciated_areas ne_10m_rivers_lake_centerlines; do
  curl -sSL -o $n.geojson "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/$n.geojson"; done
[ -d topo ] || git clone -q --depth 1 https://github.com/fatiando-data/earth-topography-10arcmin topo
[ -d kg ] || git clone -q --depth 1 https://github.com/twei55/koeppen-geiger kg
unzip -o -q kg/data/koeppen-geiger.zip -d kgd
