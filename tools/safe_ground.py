# Safe-ground and capacity analysis for San Francisco.
# Input: PangeAI export_grid at 100 m (call_id 0142b4843f63cc58), file grid_100m_3f421a52.tif
# Bands used: landslide:in_zone, liquefaction:in_zone, wildfire:in_zone, population, built_surface,
#             slope, land_cover:built-up, land_cover:tree cover, land_cover:grassland
# Usage: python safe_ground.py grid_100m_3f421a52.tif
import sys, numpy as np, rasterio

with rasterio.open(sys.argv[1]) as r:
    d = {r.descriptions[i]: r.read(i + 1).astype(float) for i in range(r.count)}
    tr, H = r.transform, r.height

inb = ~np.isnan(d['population'])
z = lambda k: np.nan_to_num(d[k + ':in_zone'])
ls, lq, wf = z('landslide'), z('liquefaction'), z('wildfire')
pop = np.nan_to_num(d['population'])
bs = np.nan_to_num(d['built_surface'])
slope = np.nan_to_num(d['slope'])
built = np.nan_to_num(d['land_cover:built-up'])
green = np.nan_to_num(d['land_cover:tree cover']) + np.nan_to_num(d['land_cover:grassland'])

# Cell area: EPSG:4326 grid, 0.000898 deg; area depends on latitude
lat = np.array([(tr * (0, i + 0.5))[1] for i in range(H)])
res = tr.a
cell = (res * 111320) * (res * 111320 * np.cos(np.radians(lat)))
A = np.repeat(cell[:, None], pop.shape[1], axis=1)

# Check: residents in zone must match check_city (61215bd196d80e46)
for n, a in [('landslide', ls), ('liquefaction', lq), ('wildfire', wf)]:
    print(n, 'residents in zone %.0f' % (pop * a).sum(), 'footprint m2 %.0f' % (bs * a).sum())

# Safe ground = cells with no share in any of the 3 scored zones, slope < 15 deg
full = (ls == 0) & (lq == 0) & (wf == 0) & inb
ok = full & (slope < 15)
print('safe ground km2 %.1f' % ((A * full).sum() / 1e6))
print('residents on safe ground today %.0f' % pop[full].sum())
print('residents in cells touched by any zone %.0f' % (pop.sum() - pop[full].sum()))
print('safe built-up land km2 %.1f; green on safe ground km2 %.1f' % ((A * built * ok).sum() / 1e6, (A * green * ok).sum() / 1e6))
area_bu = (A * built * ok).sum()
print('all residents on safe built-up land: %.0f persons per ha' % (pop.sum() / (area_bu / 1e4)))

# Capacity: 53 m2 gross floor area per person (expert input), site coverage 40 %
for floors in (4, 5, 6):
    dens = 1e4 * 0.4 * floors / 53
    print('coverage 0.4, %d floors: %.0f persons/ha, capacity on safe built-up land %.0f' % (floors, dens, (dens * A * built / 1e4)[ok].sum()))
