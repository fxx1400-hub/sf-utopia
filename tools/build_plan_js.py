"""Build twin/data/plan.js (window.PLAN and companions) from the plan files.

Usage (from the repo root):
  python -I tools/build_plan_js.py <exports_dir> twin/data/plan.js

Reads, does not type in any number:
  data/konzept_zahlen_plan.geojson   districts (100 m cells), cleared land, projects
  data/konzept_zahlen.json           checks + "At a glance" numbers
  data/plan_balance.json             today vs plan per hazard (check_city / save_shapes + read_sites)
  data/sf-boundary.geojson           city boundary (ref 1300ada288c22594)
  twin/data/buildings.js             building order, to mark which buildings the plan replaces
  <exports>/railways_e44ba23d.geojson          (export_features 09280b262dec4755)  transit band
  <exports>/buildings_539cac13.geojson         (export_features d1842d2b6d7c2d81)  Ferry Building footprint
  <exports>/grid_100m_3f421a52.tif             (export_grid 0142b4843f63cc58)       landslide, liquefaction, wildfire
  <exports>/grid_100m_8fb0553d.tif             (export_grid bc307c3712cc0f6a)       flood_coast, flood_river
  <exports>/grid_20m_8a612021.tif              (export_grid 2e405853ac9f0788)       wildfire at 20 m (as the twin uses)
"""
import json, os, re, sys
import numpy as np, shapely, tifffile
from shapely.geometry import shape, mapping, Point
from shapely import STRtree

EXP, OUT = sys.argv[1], sys.argv[2]
J = lambda p: json.load(open(p, encoding='utf-8'))
plan = J('data/konzept_zahlen_plan.geojson')
KZ = J('data/konzept_zahlen.json')
PB = J('data/plan_balance.json')
CITY = shapely.union_all([shape(f['geometry']) for f in J('data/sf-boundary.geojson')['features']])

# --- local metres (same projection as tools/konzept_zahlen.py) ---
R = 6371008.8; LAT0 = 37.77
kx = np.radians(1) * R * np.cos(np.radians(LAT0)); ky = np.radians(1) * R
fwd = lambda c: np.column_stack(((c[:, 0] + 122.45) * kx, (c[:, 1] - LAT0) * ky))
inv = lambda c: np.column_stack((c[:, 0] / kx - 122.45, c[:, 1] / ky + LAT0))
to_m = lambda g: shapely.transform(g, fwd)
to_deg = lambda g: shapely.transform(g, inv)

def rnd(c, n=6):
    return [rnd(x, n) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], n), round(c[1], n)]
def geo(g, n=6):
    m = mapping(g); return {'type': m['type'], 'coordinates': rnd(m['coordinates'], n)}

# --- grids ---
def read(f):
    p = tifffile.TiffFile(os.path.join(EXP, f)).pages[0]
    arr = p.asarray()
    if arr.ndim == 2: arr = arr[:, :, None]
    names = dict((int(s), n) for s, n in re.findall(r'<Item name="DESCRIPTION" sample="(\d+)" role="description">([^<]+)</Item>', p.tags['GDAL_METADATA'].value))
    sc = p.tags['ModelPixelScaleTag'].value; tp = p.tags['ModelTiepointTag'].value
    return {names[i]: arr[:, :, i].astype('float64') for i in range(arr.shape[2])}, (tp[3], sc[0], tp[4], sc[1])
G, g100 = read('grid_100m_3f421a52.tif')
F, f100 = read('grid_100m_8fb0553d.tif')
W20, g20 = read('grid_20m_8a612021.tif')
assert g100 == f100
n0 = np.nan_to_num
Z100 = {'l': n0(G['landslide:in_zone']), 'q': n0(G['liquefaction:in_zone']), 'w': n0(G['wildfire:in_zone']),
        'c': n0(F['flood_coast']), 'r': n0(F['flood_river:in_zone'])}
w20 = n0(W20['wildfire:in_zone'])

def cells_inside(poly, grid, shp):
    x0, dx, y0, dy = grid
    minx, miny, maxx, maxy = poly.bounds
    c0, c1 = int((minx - x0) / dx), int((maxx - x0) / dx) + 1
    r0, r1 = int((y0 - maxy) / dy), int((y0 - miny) / dy) + 1
    c0, r0 = max(c0, 0), max(r0, 0); c1, r1 = min(c1, shp[1] - 1), min(r1, shp[0] - 1)
    rr, cc = np.mgrid[r0:r1 + 1, c0:c1 + 1]
    lon = x0 + dx * (cc + 0.5); lat = y0 - dy * (rr + 0.5)
    m = shapely.contains_xy(poly, lon, lat)
    return rr[m], cc[m]

def zones_of(poly):
    z = ''
    rr, cc = cells_inside(poly, g100, Z100['l'].shape)
    for k in 'lqwcr':
        if len(rr) and (Z100[k][rr, cc] > 0).any(): z += k
    rr, cc = cells_inside(poly, g20, w20.shape)
    if 'w' not in z and len(rr) and (w20[rr, cc] > 0).any(): z += 'w'
    return z

# --- features ---
S = KZ['strom']; N = KZ['sustainable']; SR = KZ['schutzraeume']; A = KZ['annahmen']
src = plan['features']
out = []
CLEARED = {'Marsch': ('A', 'Tidal marsh', 'nature', '#1de9b6', 'marsch'),
           'Waldkrone': ('C', 'Forest canopy', 'nature', '#1b5e20', 'wald'),
           'Brandrand-Mosaik': ('B', 'Fire-edge mosaic', 'nature', '#9ccc65', 'brandrand')}
districts, dist_flagged = [], 0
for f in src:
    p = f['properties']; k = p['kind']
    if k == 'district':
        poly = shape(f['geometry'])
        z = zones_of(poly)
        dist_flagged += bool(z)
        q = {'kind': 'district', 'layer': 'district', 'project': p['project'],
             'residents': p['residents'], 'floors': p['floors'], 'built_m2': p['built_m2'],
             'height_m': round(p['floors'] * 3.2, 1), 'zones': z, 'source': p['source']}
        out.append({'type': 'Feature', 'properties': q, 'geometry': f['geometry']})
        districts.append((poly, p['project'], z, p['floors']))
        # the twin draws the real buildings of the cell (see PLAN_HEIGHT below), not a block
    elif k == 'cleared':
        proj, name, layer, color, key = CLEARED[p['name']]
        assert p['project'] == proj
        assert p['area_km2'] == N['flaechen_km2'][key] and p['new_nature_ha'] == N['neue_natur_ha'][key] \
            and p['residents_today'] == N['einwohner_heute'][key], p
        out.append({'type': 'Feature', 'properties': {'kind': 'cleared', 'layer': 'nature', 'project': proj, 'name': name,
                    'residents_today': p['residents_today'], 'area_km2': p['area_km2'], 'new_nature_ha': p['new_nature_ha'],
                    'color': color, 'list': 1, 'source': 'data/konzept_zahlen.json (tools/konzept_zahlen.py)'},
                    'geometry': f['geometry']})
    elif p['project'] == 'Sonnenmarsch':
        assert (p['mw'], p['gwh_year'], p['area_km2']) == (S['marsch_mw'], S['marsch_gwh_jahr'], S['marsch_top_solar_km2']), p
        out.append({'type': 'Feature', 'properties': {'kind': 'project', 'layer': 'solar', 'project': 'Energy', 'name': 'Solar marsh',
                    'MW': p['mw'], 'GWh_per_year': p['gwh_year'], 'area_km2': p['area_km2'], 'call_id': p['call_id'], 'list': 1},
                    'geometry': f['geometry']})
    elif p['project'] == 'Windmuehlen-Tor':
        n = int(p['name'].split()[-1]); x, y = f['geometry']['coordinates']
        assert [x, y, p['wind_power_w_m2']] == S['wind_standorte'][n - 1], (p, S['wind_standorte'][n - 1])
        mast = to_deg(to_m(Point(x, y)).buffer(5, quad_segs=4))
        out.append({'type': 'Feature', 'properties': {'kind': 'project', 'layer': 'wind', 'project': 'Energy',
                    'name': f'Windmill Gate · turbine {n}', 'wind_power_W_m2': p['wind_power_w_m2'], 'height_m': 100, 'hub_height_m': 100,  # hub height = height of the wind data (wind_power_100m), own choice, log
                    'call_id': p['call_id'], 'list': 1 if n == 1 else 0}, 'geometry': geo(mast, 7)})
    elif p['project'] == 'Sicherer Hafen':
        assert abs(p['places_3_5m2'] - p['footprint_m2'] / A['schutzraum_m2_pro_person']) < 1, p  # footprint is rounded in the file
        out.append({'type': 'Feature', 'properties': {'kind': 'project', 'layer': 'harbour', 'project': 'Safe harbour',
                    'footprint_m2': p['footprint_m2'], 'places_at_3_5_m2': p['places_3_5m2']}, 'geometry': f['geometry']})
    elif p['project'] == 'Umspannwerk sicher':
        out.append({'type': 'Feature', 'properties': {'kind': 'project', 'layer': 'substation', 'project': 'Energy',
                    'name_short': 'Substation on safe ground', 'call_id': p['call_id']}, 'geometry': f['geometry']})
    else:
        raise SystemExit('unknown feature ' + json.dumps(p))

cnt = lambda l: sum(1 for f in out if f['properties']['layer'] == l)
hb = [f for f in out if f['properties']['layer'] == 'harbour']
assert len(hb) == SR['kandidaten_gebaeude'] and 0 <= SR['kandidaten_grundflaeche_m2'] - sum(f['properties']['footprint_m2'] for f in hb) < len(hb)  # per-building footprint is cut to whole m2 in the file
assert cnt('substation') == S['umspannwerke_sicher'] and cnt('wind') == A['wind_anlagen']
res = sum(f['properties'].get('residents', 0) for f in out)
assert res == KZ['plan']['einwohner'] == PB['plan']['residents_total'] == PB['today']['residents_total'], res

# --- Ferry Building dike: ring around the Overture footprint (no name attribute in the export) ---
FERRY_ID = '68b6339c-54c7-4736-a228-01345e78bcdd'
fb = next(f for f in J(os.path.join(EXP, 'buildings_539cac13.geojson'))['features'] if f['properties']['id'] == FERRY_ID)
fbm = to_m(shape(fb['geometry']))
ring = fbm.buffer(16, join_style='mitre').difference(fbm.buffer(12, join_style='mitre'))
ferry_area = round(fbm.area)
cc = PB['today']
out.append({'type': 'Feature', 'properties': {'kind': 'project', 'layer': 'dike', 'project': 'Safe harbour', 'name': 'Ferry Building dike',
            'height_m': 3.5, 'residents': 0,
            'note': 'Higher than the 2.83 m worst-case water level (storm tide 1.80 m + sea level 1.03 m, check_city 61215bd196d80e46). Does not change the scored zone.',
            'source': f'ring 12-16 m around Overture building {FERRY_ID} ({ferry_area} m2, buildings_539cac13.geojson, export_features d1842d2b6d7c2d81). No homes.',
            'list': 1}, 'geometry': geo(to_deg(ring), 7)})
ferry_in = zones_of(to_deg(fbm))

# --- transit band: 800 m around subway + light rail, clipped to the city ---
rail = J(os.path.join(EXP, 'railways_e44ba23d.geojson'))['features']
metro = shapely.union_all([to_m(shape(f['geometry'])) for f in rail if f['properties'].get('class') in ('subway', 'light_rail')])
band = to_deg(metro.buffer(A['bahn_radius_m'], quad_segs=8)).intersection(CITY).simplify(0.00005)
TRANSIT = {'type': 'Feature', 'properties': {'kind': 'project', 'layer': 'transit', 'name': 'Transit band',
           'radius_m': A['bahn_radius_m'], 'rail_classes': 'subway, light_rail',
           'residents_within_today': KZ['verkehr']['heute_800m_ubahn_stadtbahn'],
           'residents_within_plan': KZ['verkehr']['plan_800m_ubahn_stadtbahn'],
           'source': 'railways_e44ba23d.geojson (export_features 09280b262dec4755), clipped to the city boundary'},
           'geometry': geo(band, 5)}

# --- which buildings the plan replaces (0 keep, 1 on cleared land, 2 in a district cell) ---
txt = open('twin/data/buildings.js', encoding='utf-8').read()
BP = json.loads(txt[txt.index('=') + 1: txt.index(';\nwindow.BUILDING_STATS')]); bx, by = BP['base']
areas = [shape(f['geometry']) for f in out if f['properties']['kind'] == 'cleared'] + [d[0] for d in districts]
codes = [1] * 3 + [2 if d[1] == 'D' else 3 for d in districts]
assert all(d[2] == '' for d in districts), 'a district cell touches a zone'
tree = STRtree(areas)
pts, flags = [], []
for _id, h, fl, polys in BP['records']:
    r = polys[0][0]; x = y = 0; xs = ys = 0.0
    for i in range(0, len(r), 2):
        if i == 0: x, y = r[0], r[1]
        else: x += r[i]; y += r[i + 1]
        xs += x; ys += y
    m = len(r) // 2
    pts.append((bx + xs / m / 1e6, by + ys / m / 1e6)); flags.append(fl)
P = shapely.points(np.array(pts))
pi, ai = tree.query(P, predicate='intersects')
mask = np.zeros(len(pts), np.int8); cellof = np.full(len(pts), -1)
for b, a in zip(pi[::-1], ai[::-1]):  # first hit wins (areas do not overlap)
    mask[b] = codes[a]; cellof[b] = a
# --- plan height of buildings in new-district (D) cells: max(height_m, floors of the cell x 3.2 m); never lower than today.
# Buildings without height_m in a D cell get floors x 3.2 m. Kept-district buildings keep height_m (or stay flat).
plan_h = []
for b in np.where(mask == 2)[0]:
    h0 = BP['records'][b][1]; fh = round(districts[cellof[b] - 3][3] * 3.2, 1)
    plan_h.append(max(h0, fh) if h0 else fh)
raised = sum(1 for b, v in zip(np.where(mask == 2)[0], plan_h) if not BP['records'][b][1] or v > BP['records'][b][1])
flags = np.array(flags)
left_red = (mask == 0) & ((flags & 31) > 0)
left_red_outside = int((left_red & ~shapely.contains(CITY, P)).sum())
# --- Flair (docs/06): marsh boardwalks + memory posts, fire-edge mosaic, warning chain, quake automation ---
# Marsh / forest / fire-edge cells exactly as in tools/konzept_zahlen.py (100 m grid, same masks)
x0, dx, y0, dy = g100
pop = n0(G['population']); inside = ~np.isnan(G['population'])
anyz = (Z100['l'] > 0) | (Z100['q'] > 0) | (Z100['w'] > 0) | (Z100['c'] > 0) | (Z100['r'] > 0)
cleared_m = inside & anyz; safe_m = inside & ~anyz
marsh_m = inside & ((Z100['q'] > 0) | (Z100['c'] > 0)); forest_m = inside & (Z100['l'] > 0) & ~marsh_m
fire_m = cleared_m & ~marsh_m & ~forest_m
ny_, nx_ = pop.shape
cellpoly = lambda i, j: shapely.box(x0 + dx * j, y0 - dy * (i + 1), x0 + dx * (j + 1), y0 - dy * i)
NAT = {f['properties']['name']: shape(f['geometry']) for f in out if f['properties']['layer'] == 'nature'}
MARSH, FOREST, FIRE = NAT['Tidal marsh'], NAT['Forest canopy'], NAT['Fire-edge mosaic']

# 1) boardwalks: roads whose midpoint cell is marsh (same rule as konzept_zahlen.py, verkehr.strassen_wege_km.marsch)
walks, walk_m = [], 0.0
for f in J(os.path.join(EXP, 'roads_f8fece2d.geojson'))['features']:
    g = shape(f['geometry']); m = g.interpolate(0.5, normalized=True)
    i, j = int((y0 - m.y) / dy), int((m.x - x0) / dx)
    if not (0 <= i < ny_ and 0 <= j < nx_) or not inside[i, j] or safe_m[i, j] or not marsh_m[i, j]: continue
    walk_m += to_m(g).length; walks.append(g)
assert round(walk_m / 1000) == KZ['verkehr']['strassen_wege_km']['marsch'], (walk_m, KZ['verkehr']['strassen_wege_km'])
WALKS = {'type': 'Feature', 'properties': {'layer': 'boardwalk', 'length_km': KZ['verkehr']['strassen_wege_km']['marsch']},
         'geometry': geo(shapely.union_all(walks).simplify(0.00002), 6)}
# 2) memory posts: removed buildings (mask 1) whose centre lies in the tidal marsh get code 4
in_marsh = shapely.contains(MARSH, P)
mask[(mask == 1) & in_marsh] = 4
posts_n = int((mask == 4).sum())
# 3) fire-edge mosaic: each 100 m fire-edge cell gets one of three covers; fixed by 300 m patch (i//3, j//3), no randomness
COVERS = ['broadleaf', 'orchard', 'meadow']
mosaic, cover_n = [], {c: 0 for c in COVERS}
for i, j in zip(*np.where(fire_m)):
    c = COVERS[((i // 3) * 7 + (j // 3) * 3) % 3]
    g = cellpoly(i, j).intersection(FIRE)
    if g.is_empty or g.area == 0: continue
    cover_n[c] += 1
    mosaic.append({'type': 'Feature', 'properties': {'layer': 'mosaic', 'cover': c}, 'geometry': geo(g, 6)})
# 4) warning chain: sensors (concept) on a 500 m lattice in marsh and forest; example = the marsh cell with most residents today
sens = []
for poly, kind in ((MARSH, 'marsh'), (FOREST, 'slope')):
    mp = to_m(poly); bx0, by0, bx1, by1 = mp.bounds
    xs_ = np.arange(np.floor(bx0 / 500) * 500 + 250, bx1, 500); ys_ = np.arange(np.floor(by0 / 500) * 500 + 250, by1, 500)
    XX, YY = np.meshgrid(xs_, ys_); ok = shapely.contains_xy(mp, XX, YY)
    for x, y in zip(XX[ok], YY[ok]):
        c = to_deg(Point(x, y)); sens.append({'type': 'Feature', 'properties': {'layer': 'sensor', 'where': kind},
                                             'geometry': {'type': 'Point', 'coordinates': rnd([c.x, c.y], 6)}})
lat_c = y0 - dy * (np.arange(ny_) + 0.5); lon_c = x0 + dx * (np.arange(nx_) + 0.5)
LONc, LATc = np.meshgrid(lon_c, lat_c)
cand = marsh_m & shapely.contains_xy(MARSH, LONc, LATc)
wi, wj = np.unravel_index(np.argmax(np.where(cand, pop, -1)), pop.shape)
start = Point(float(LONc[wi, wj]), float(LATc[wi, wj]))
hbc = [to_m(shape(f['geometry'])).centroid for f in hb]
dists = [to_m(start).distance(c) for c in hbc]
hk = int(np.argmin(dists)); goal = to_deg(hbc[hk])
WARN = {'from': rnd([start.x, start.y], 6), 'from_residents_today': int(round(pop[wi, wj])),
        'to': rnd([goal.x, goal.y], 6), 'harbour_no': hk + 1, 'harbour_footprint_m2': hb[hk]['properties']['footprint_m2'],
        'dist_m': int(round(dists[hk])), 'measure': 'straight line, cell centre to the centre of the nearest safe harbour',
        'sensors': len(sens), 'sensors_marsh': sum(1 for s in sens if s['properties']['where'] == 'marsh')}
# 5) quake automation: brake icons every 1 km along subway + light rail (inside the city)
metro_c = to_m(CITY).intersection(metro)
brakes = []
for ln in getattr(metro_c, 'geoms', [metro_c]):
    if ln.geom_type != 'LineString': continue
    for d in np.arange(500, ln.length, 1000):
        c = to_deg(ln.interpolate(d)); brakes.append({'type': 'Feature', 'properties': {'layer': 'brake'},
                                                      'geometry': {'type': 'Point', 'coordinates': rnd([c.x, c.y], 6)}})
FLAIR = {'type': 'FeatureCollection', 'features': [WALKS] + mosaic + sens + brakes +
         [{'type': 'Feature', 'properties': {'layer': 'metro'}, 'geometry': geo(to_deg(metro_c).simplify(0.00002), 6)}]}
FLAIR_META = {'boardwalk_km': KZ['verkehr']['strassen_wege_km']['marsch'], 'boardwalk_segments': len(walks), 'memory_buildings': posts_n,
              'mosaic_cells': cover_n, 'fire_edge_km2': N['flaechen_km2']['brandrand'], 'fire_edge_ha_new_nature': N['neue_natur_ha']['brandrand'],
              'warn': WARN, 'brake_icons': len(brakes), 'safe_substations': S['umspannwerke_sicher']}
hide = ''.join(map(str, mask.tolist()))

# --- no new element may overlap a home (district cell) ---
DU = to_m(shapely.union_all([d[0] for d in districts]))
overlap = {l: round(to_m(shapely.union_all([shape(f['geometry']) for f in out if f['properties']['layer'] == l])).intersection(DU).area)
           for l in ('nature', 'solar', 'wind', 'dike')}
assert not any(overlap.values()), overlap

# --- balance and glance ---
HK = {'r': 'flood_river', 'c': 'flood_coast', 'q': 'liquefaction', 'l': 'landslide', 'w': 'wildfire'}
balance = {k: {'residents': PB['plan']['hazards'][v]['residents'], 'built_m2': PB['plan']['hazards'][v]['built_m2'],
               'not_modelled': PB['plan']['hazards'][v]['shapes_not_modelled'],
               'today_residents': PB['today']['hazards'][v]['residents'], 'today_built_m2': PB['today']['hazards'][v]['built_m2'],
               'call_id': 'read_sites on ref ' + PB['plan']['final_ref']} for k, v in HK.items()}
balance['heat'] = {'residents': PB['plan']['hazards']['hot_days']['residents'], 'built_m2': PB['plan']['hazards']['hot_days']['built_m2'],
                   'today_residents': PB['today']['hazards']['hot_days']['residents'], 'today_built_m2': PB['today']['hazards']['hot_days']['built_m2']}
balance['quake'] = {'residents': PB['plan']['hazards']['quake_pga']['residents'], 'built_m2': PB['plan']['hazards']['quake_pga']['built_m2'],
                    'today_residents': PB['today']['hazards']['quake_pga']['residents'], 'today_built_m2': PB['today']['hazards']['quake_pga']['built_m2']}
meta = {'today_call_id': PB['today']['call_id'], 'final_ref': PB['plan']['final_ref'], 'shapes': PB['plan']['shapes'],
        'read_sites_calls': len(PB['plan']['read_sites_call_ids']), 'save_shapes_calls': len(PB['plan']['save_shapes_calls']),
        'residents_total': PB['plan']['residents_total'], 'notes': PB['plan']['notes'],
        'district_cells': len(districts), 'district_cells_touching_a_zone': dist_flagged,
        'buildings_left_red_outside_plan': int(left_red.sum()), 'of_these_outside_city': left_red_outside,
        'overlap_with_districts_m2': overlap}
pct = lambda v: f'{v * 100:.1f} %'
n = lambda v: f'{v:,}'
glance = [
    ['Residents in a scored hazard zone', f"{n(KZ['kontrolle']['umzug'])} move → {n(sum(KZ['plan']['in_zonen'].values()))} in a zone"],
    ['New homes near rail', f"{n(KZ['plan']['aufnahme_zellen'])} cells, ≤ {A['bahn_radius_m']} m from metro / light rail, median {KZ['plan']['geschosse_aufnahmezellen_median']} floors"],
    ['Within 800 m of metro / light rail', f"{pct(KZ['verkehr']['heute_800m_ubahn_stadtbahn'])} today → {pct(KZ['verkehr']['plan_800m_ubahn_stadtbahn'])}"],
    ['Within 500 m of a safe harbour', f"{pct(SR['plan_einw_500m_anteil'])} ({n(SR['kandidaten_gebaeude'])} buildings, {n(SR['kandidaten_grundflaeche_m2'])} m²)"],
    ['Within 1 km of a safe substation', f"{pct(S['heute_einw_1km_sicheres_umspannwerk'])} today → {pct(S['plan_einw_1km_sicheres_umspannwerk'])}"],
    ['Rooftop + marsh solar + wind', f"{n(S['solar_wind_gwh_summe'])} GWh/yr = {pct(S['anteil_cleanpowersf'])} of CleanPowerSF"],
    ['New nature', f"{n(N['neue_natur_summe_ha'])} ha (forest {n(N['neue_natur_ha']['wald'])}, marsh {n(N['neue_natur_ha']['marsch'])}, fire edge {n(N['neue_natur_ha']['brandrand'])})"],
    ['Carbon taken up by new nature', f"{n(N['neue_bindung_t_co2_jahr'])} t CO₂/yr"],
]

js = ('// Generated by tools/build_plan_js.py from data/konzept_zahlen_plan.geojson, data/konzept_zahlen.json and\n'
      '// data/plan_balance.json. Do not edit by hand.\n'
      'window.PLAN = ' + json.dumps({'type': 'FeatureCollection', 'features': out}, separators=(',', ':'), ensure_ascii=False) + ';\n'
      'window.PLAN_TRANSIT = ' + json.dumps(TRANSIT, separators=(',', ':')) + ';\n'
      'window.PLAN_BALANCE = ' + json.dumps(balance, separators=(',', ':')) + ';\n'
      'window.PLAN_META = ' + json.dumps(meta, separators=(',', ':'), ensure_ascii=False) + ';\n'
      'window.PLAN_GLANCE = ' + json.dumps(glance, separators=(',', ':'), ensure_ascii=False) + ';\n'
      'window.PLAN_FLAIR = ' + json.dumps(FLAIR, separators=(',', ':')) + ';\n'
      'window.PLAN_FLAIR_META = ' + json.dumps(FLAIR_META, separators=(',', ':'), ensure_ascii=False) + ';\n'
      'window.PLAN_HEIGHT = ' + json.dumps({'note': 'one height (m) per building with mask 2, in data/buildings.js order: max(height_m, cell floors x 3.2)',
                                            'n': len(plan_h), 'raised': raised, 'h': plan_h}, separators=(',', ':')) + ';\n'
      f'window.PLAN_HIDE = {{"count":{len(hide)},"first":"{BP["records"][0][0]}","last":"{BP["records"][-1][0]}","mask":"{hide}"}};\n')
open(OUT, 'w', encoding='utf-8', newline='\n').write(js)
print('features', len(out), {l: cnt(l) for l in ('district', 'block', 'roof', 'nature', 'solar', 'wind', 'harbour', 'substation', 'dike')},
      'residents', res, 'district cells touching a zone', dist_flagged,
      'mask', {c: int((mask == c).sum()) for c in (1, 2, 3, 4)}, 'flair', FLAIR_META, 'D buildings', len(plan_h), 'raised', raised, 'left red outside plan', int(left_red.sum()),
      'of these outside city', left_red_outside, 'ferry footprint zones', ferry_in or 'none', 'ferry m2', ferry_area,
      'bytes', len(js))

if os.environ.get('PLAN_DEBUG'):
    ids = [r[0] for r in BP['records']]
    fi = ids.index(FERRY_ID); print('ferry mask', mask[fi])
    inside_red = np.where(left_red & shapely.contains(CITY, P))[0]
    for i in inside_red: print('left red inside city', ids[i], pts[i], flags[i])
