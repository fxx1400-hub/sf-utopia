# Extracts San Francisco County (GEOID 06075) from the US Census Bureau
# cartographic boundary file cb_2023_us_county_500k and writes its geometry.
# Source file: https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_county_500k.zip
# Usage: python extract_boundary.py cb_2023_us_county_500k.shp sf_raw.json
# Then keep 2 of the 6 parts (mainland, Treasure/Yerba Buena Island);
# drop Farallon Islands, Alcatraz, a small bay area and a sliver of Angel Island.
import sys, json, math, shapefile
from shapely.geometry import shape, mapping, MultiPolygon
from shapely.ops import transform
src, out = sys.argv[1], sys.argv[2]
r = shapefile.Reader(src)
for sr in r.iterShapeRecords():
    if sr.record['GEOID'] == '06075':
        g = shape(sr.shape.__geo_interface__)
        print('ALAND km2', sr.record['ALAND']/1e6, 'AWATER', sr.record['AWATER']/1e6)
        break
polys = list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
def km2(p):
    lat = p.centroid.y; k = 111.32**2*math.cos(math.radians(lat))
    return p.area*k
for i,p in enumerate(polys):
    print(i, round(km2(p),3), round(p.centroid.x,4), round(p.centroid.y,4), len(p.exterior.coords), len(p.interiors))
json.dump(mapping(g), open(out,'w'))
