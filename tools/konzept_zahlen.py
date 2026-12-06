"""konzept_zahlen.py - rechnet alle Zahlen fuer Smart und Sustainable aus den PangeAI-Exporten nach (computes all Smart and Sustainable numbers from the PangeAI exports).

Aufruf:  python -I konzept_zahlen.py <pfad/zu/exports>  [ausgabe.json]  [stadtgrenze.geojson]
Stadtgrenze: ref 1300ada288c22594 (save_shapes 14b31253187638bf), Standard ../data/sf-boundary.geojson
Braucht / needs: numpy, shapely, tifffile. Run: python -I tools/konzept_zahlen.py data/exports data/konzept_zahlen.json data/sf-boundary.geojson

Quellen / sources (call_ids, see data/README.md; files in data/exports/):
  0142b4843f63cc58  grid_100m_3f421a52.tif  Gefahren, population, built_surface, land_cover
  bc307c3712cc0f6a  grid_100m_8fb0553d.tif  flood_coast, flood_river:in_zone
  dd21d19ef6c0875b  grid_100m_0df77938.tif  solar_pvout, wind_power_100m, cooling_degree_days, biomass
  09280b262dec4755  railways   d5a7c75a859c2084 substations   48de9f86a1ad906b protected_areas
  1edff7e1ba091604  roads      62342ea5a7acf8e3, d1842d2b6d7c2d81, 6f0d350095c10313, 0fadbafeb0b5de58 buildings
Annahmen sind im Block ANNAHMEN gesammelt und gehen so ins JSON.
"""
import sys, re, json, glob, os
import numpy as np, tifffile, shapely
from shapely.geometry import shape
from shapely import STRtree

D = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'konzept_zahlen.json'
BND = sys.argv[3] if len(sys.argv) > 3 else os.path.join(D, '..', 'data', 'sf-boundary.geojson')

ANNAHMEN = {
    'm2_bgf_pro_person': 53,          # Annahme (Experten-Input, keine SF-Quelle), wie docs/04
    'ueberbauung': 0.40,              # Annahme, wie docs/04
    'geschosse_neue_viertel': 5,      # Annahme (max. ca. 6 wegen Verschattung, Experten-Input)
    'bahn_radius_m': 800,             # ca. 10 Min. zu Fuss
    'schutzraum_radius_m': 500,
    'schutzraum_min_grundflaeche_m2': 1000,
    'schutzraum_m2_pro_person': 3.5,  # Sphere Handbook 2018, Standard 3
    'dach_anteil_nutzbar': 0.26,      # NREL Gagnon et al. 2016: 26 % der Dachflaeche kleiner Gebaeude geeignet
    'dach_kw_pro_m2': 5000 / 45000,   # Sunset Reservoir SF: 5 MW auf 45.000 m2 Dach
    'marsch_solar_anteil': 0.5,       # Annahme: Haelfte der Top-Solar-Marsch mit Paneelen, Rest offene Marsch
    'solarpark_m2_pro_mw': 8.3 * 4046.86,  # NREL Ong et al. 2013: 8,3 acres/MW (PV 1-20 MW, Gesamtflaeche)
    'wind_abstand_wohnen_m': 500,     # Annahme
    'wind_abstand_anlagen_m': 500,    # Annahme
    'wind_anlagen': 8,                # Annahme
    'wind_rotor_d_m': 100,            # Annahme
    'wind_nutzungsgrad': 0.35,        # Annahme (physikalische Grenze 0,593 nach Betz)
    'kronendach_ziel': 0.30,          # 3-30-300-Regel, Konijnendijk 2023
    'wald_t_c_pro_ha_jahr': 2.7,      # Project Drawdown, temperate forest restoration (IPCC-Spanne 1,5-4,5)
    'marsch_t_c_pro_ha_jahr': 0.79,   # Callaway et al. 2012, Tidal Wetlands SF Bay: 79 g C/m2/Jahr
    'cleanpowersf_gwh': 3000,         # CPUC-Filing CleanPowerSF: ca. 3.000 GWh/Jahr
    'ohne_verfluessigungsdaten_raeumen': False,  # Entscheidung Felix: 978 Zellen ohne Verfluessigungsdaten vorsorglich raeumen?
}
A_ = ANNAHMEN

def read(f):
    t = tifffile.TiffFile(os.path.join(D, f)); p = t.pages[0]
    arr = p.asarray()
    if arr.ndim == 2: arr = arr[:, :, None]
    meta = p.tags['GDAL_METADATA'].value
    names = dict((int(s), n) for s, n in re.findall(r'<Item name="DESCRIPTION" sample="(\d+)" role="description">([^<]+)</Item>', meta))
    sc = p.tags['ModelPixelScaleTag'].value; tp = p.tags['ModelTiepointTag'].value
    return {names[i]: arr[:, :, i].astype('float64') for i in range(arr.shape[2])}, (tp[3], sc[0], tp[4], sc[1])

G, (x0, dx, y0, dy) = read('grid_100m_3f421a52.tif')
F, _ = read('grid_100m_8fb0553d.tif')
S, _ = read('grid_100m_0df77938.tif')
ny, nx = G['population'].shape
inside = ~np.isnan(G['population'])
n0 = lambda a: np.nan_to_num(a)
pop = n0(G['population']); built = n0(G['built_surface'])
lc = lambda k: n0(G['land_cover:' + k])
Z = {'landslide': n0(G['landslide:in_zone']), 'liquefaction': n0(G['liquefaction:in_zone']),
     'wildfire': n0(G['wildfire:in_zone']), 'coast': n0(F['flood_coast']), 'river': n0(F['flood_river:in_zone'])}
anyz = np.zeros((ny, nx), bool)
for v in Z.values(): anyz |= v > 0
nodata_q = inside & np.isnan(G['liquefaction:in_zone'])
if A_['ohne_verfluessigungsdaten_raeumen']: anyz = anyz | nodata_q
safe = inside & ~anyz; cleared = inside & anyz

# Zellflaeche und lokale Meter-Koordinaten (gleichabstandstreu um 37,77 N; Fehler < 0,1 % ueber 15 km)
R = 6371008.8
lat = y0 - dy * (np.arange(ny) + 0.5); lon = x0 + dx * (np.arange(nx) + 0.5)
LON, LAT = np.meshgrid(lon, lat)
A = (np.radians(dx) * R * np.cos(np.radians(LAT))) * (np.radians(dy) * R)
CITY = shapely.union_all([shape(f['geometry']) for f in json.load(open(BND))['features']])
center_in = shapely.contains_xy(CITY, LON, LAT)   # Zellmitte innerhalb der Stadtgrenze
LAT0 = 37.77; kx = np.radians(1) * R * np.cos(np.radians(LAT0)); ky = np.radians(1) * R
xy = lambda lo, la: ((np.asarray(lo) - (-122.45)) * kx, (np.asarray(la) - LAT0) * ky)
X, Y = xy(LON, LAT)
def projg(g): return shapely.transform(g, lambda c: np.column_stack(xy(c[:, 0], c[:, 1])))
def nearest(points_xy, targets_xy):
    t = STRtree(shapely.points(*targets_xy)); _, d = t.query_nearest(shapely.points(*points_xy), return_distance=True, all_matches=False); return d
def cell(lo, la): return ((y0 - np.asarray(la)) / dy).astype(int), ((np.asarray(lo) - x0) / dx).astype(int)

R_ = {}
R_['kontrolle'] = {'einwohner': round(pop.sum()), 'zellen_ohne_verfluessigungsdaten': int(nodata_q.sum()), 'einw_ohne_verfluessigungsdaten': round(pop[nodata_q].sum()), 'davon_auf_sicherem_boden': round(pop[nodata_q & safe].sum()), 'zonen_einwohner': {k: round((pop * v).sum()) for k, v in Z.items()},
                   'sicher_einwohner': round(pop[safe].sum()), 'umzug': round(pop[cleared].sum()),
                   'sicher_flaeche_km2': round(A[safe].sum() / 1e6, 2), 'sicher_bebaut_km2': round((A * lc('built-up'))[safe].sum() / 1e6, 2)}

# --- Plan-Verteilung: Bestand auf sicherem Boden bleibt; Umziehende in freie Kapazitaet <= 800 m U-Bahn/Stadtbahn
rail = json.load(open(os.path.join(D, 'railways_e44ba23d.geojson')))['features']
metro = shapely.union_all([projg(shape(f['geometry'])) for f in rail if f['properties'].get('class') in ('subway', 'light_rail')])
allr = shapely.union_all([projg(shape(f['geometry'])) for f in rail if f['properties'].get('class') in ('subway', 'light_rail', 'tram', 'standard_gauge')])
P = shapely.points(X.ravel(), Y.ravel())
dM = shapely.distance(P, metro).reshape(ny, nx); dAll = shapely.distance(P, allr).reshape(ny, nx)
cap = A * lc('built-up') * A_['ueberbauung'] * A_['geschosse_neue_viertel'] / A_['m2_bgf_pro_person']
free = np.where(safe, np.clip(cap - pop, 0, None), 0)
near = safe & (dM <= A_['bahn_radius_m'])
need = pop[cleared].sum()
plan = np.where(safe, pop, 0.0) + np.where(near, free * need / free[near].sum(), 0)
recv = safe & (plan > pop + 0.5)
fl = plan * A_['m2_bgf_pro_person'] / (A * lc('built-up') * A_['ueberbauung'] + 1e-9)
R_['plan'] = {'einwohner': round(plan.sum()), 'in_zonen': {k: round((plan * v).sum()) for k, v in Z.items()},
              'aufnahme_zellen': int(recv.sum()), 'aufnahme_flaeche_km2': round(A[recv].sum() / 1e6, 2),
              'fuellgrad_freie_kapazitaet_bahnnah': round(need / free[near].sum(), 3),
              'geschosse_aufnahmezellen_median': round(float(np.median(fl[recv])), 2), 'geschosse_aufnahmezellen_max': round(float(fl[recv].max()), 2)}

# --- Verkehr
sh = lambda m, w: round(float(w[m].sum() / w.sum()), 4)
R_['verkehr'] = {'heute_800m_ubahn_stadtbahn': sh(dM <= 800, pop), 'plan_800m_ubahn_stadtbahn': sh(dM <= 800, plan),
                 'heute_800m_alle_bahn': sh(dAll <= 800, pop), 'plan_800m_alle_bahn': sh(dAll <= 800, plan),
                 'heute_400m_ubahn_stadtbahn': sh(dM <= 400, pop), 'plan_400m_ubahn_stadtbahn': sh(dM <= 400, plan),
                 'umziehende_800m_ubahn_stadtbahn': 1.0}
roads = json.load(open(os.path.join(D, 'roads_f8fece2d.geojson')))['features']
marsh = inside & ((Z['liquefaction'] > 0) | (Z['coast'] > 0)); forest = inside & (Z['landslide'] > 0) & ~marsh; fire = cleared & ~marsh & ~forest
L = {'sicher': 0.0, 'marsch': 0.0, 'wald': 0.0, 'brandrand': 0.0, 'ausserhalb': 0.0}
for f in roads:
    g = shape(f['geometry']); m = g.interpolate(0.5, normalized=True); i, j = cell(m.x, m.y); ln = projg(g).length
    if not (0 <= i < ny and 0 <= j < nx) or not inside[i, j]: L['ausserhalb'] += ln; continue
    L['sicher' if safe[i, j] else 'marsch' if marsh[i, j] else 'wald' if forest[i, j] else 'brandrand'] += ln
R_['verkehr']['strassen_wege_km'] = {k: round(v / 1000) for k, v in L.items()}

# --- Schatten
cdd = n0(S['cooling_degree_days']); tc = lc('tree cover'); hot = cdd == cdd.max()
R_['schatten'] = {'kuehlgradtage_max': round(float(cdd.max()), 1), 'kuehlgradtage_einw_gewichtet_heute': round(float((pop * cdd).sum() / pop.sum()), 1),
                  'kuehlgradtage_einw_gewichtet_plan': round(float((plan * cdd).sum() / plan.sum()), 1),
                  'einw_heisseste_stufe_heute': round(pop[hot].sum()), 'einw_heisseste_stufe_plan': round(plan[hot].sum()),
                  'baumanteil_stadt': round(float((A * tc)[inside].sum() / A[inside].sum()), 4), 'baumanteil_sicher': round(float((A * tc)[safe].sum() / A[safe].sum()), 4),
                  'baumanteil_aufnahmezellen': round(float((A * tc)[recv].sum() / A[recv].sum()), 4),
                  'plan_einw_heiss_und_baum_unter_5pct': round(plan[safe & hot & (tc < 0.05)].sum()),
                  'neue_baumkrone_bis_30pct_aufnahmezellen_ha': round(np.where(recv, np.clip(A_['kronendach_ziel'] * A - A * tc, 0, None), 0).sum() / 1e4)}

# --- Schutzraeume und Fluchtwege
geoms = []
for fn in sorted(glob.glob(os.path.join(D, 'buildings_*.geojson'))):
    geoms += [shape(ft['geometry']) for ft in json.load(open(fn))['features']]
geoms = np.array(geoms, dtype=object); rp = shapely.point_on_surface(geoms)
bx, by = shapely.get_x(rp), shapely.get_y(rp); bi, bj = cell(bx, by)
ok = (bi >= 0) & (bi < ny) & (bj >= 0) & (bj < nx)
bsafe = ok & safe[np.clip(bi, 0, ny - 1), np.clip(bj, 0, nx - 1)]
area = shapely.area(projg(geoms))
c = bsafe & (area >= A_['schutzraum_min_grundflaeche_m2'])
m = plan > 0; d = nearest((X[m], Y[m]), xy(bx[c], by[c])); w = plan[m]
far = d > A_['schutzraum_radius_m']
dcl = nearest((X[cleared], Y[cleared]), (X[safe], Y[safe]))
R_['schutzraeume'] = {'kandidaten_gebaeude': int(c.sum()), 'kandidaten_grundflaeche_m2': round(area[c].sum()),
                      'bedarf_m2_bei_3_5': round(plan.sum() * A_['schutzraum_m2_pro_person']),
                      'plan_einw_500m_anteil': round(float(w[~far].sum() / w.sum()), 4),
                      'plan_einw_ueber_500m': round(w[far].sum()), 'davon_in_neuen_vierteln': round(w[far & recv[m]].sum()),
                      'flucht_geraeumt_zu_sicher_m': {'median': round(float(np.median(dcl))), 'p95': round(float(np.percentile(dcl, 95))), 'max': round(float(dcl.max()))}}

# --- Strom
pv = S['solar_pvout']; wp = S['wind_power_100m']
roof = np.where(recv, np.maximum(built, A_['ueberbauung'] * A * lc('built-up')), np.where(safe, built, 0))
kwp_dach = roof.sum() * A_['dach_anteil_nutzbar'] * A_['dach_kw_pro_m2']
gwh_dach = (roof * A_['dach_anteil_nutzbar'] * A_['dach_kw_pro_m2'] * n0(pv)).sum() * 365 / 1e6
p90 = np.nanpercentile(pv[inside], 90); ms = marsh & center_in & (pv >= p90)
mw_marsch = A[ms].sum() * A_['marsch_solar_anteil'] / A_['solarpark_m2_pro_mw']
gwh_marsch = (A * ms * n0(pv)).sum() * A_['marsch_solar_anteil'] / A_['solarpark_m2_pro_mw'] * 1000 * 365 / 1e6
pa = json.load(open(os.path.join(D, 'protected_areas_3a0702ed.geojson')))['features']
pam = np.zeros((ny, nx), bool)
for f in pa: pam |= shapely.contains_xy(shape(f['geometry']), LON, LAT)
dres = nearest((X.ravel(), Y.ravel()), (X[plan > 0], Y[plan > 0])).reshape(ny, nx)
w90 = np.nanpercentile(wp[inside], 90)
cand = cleared & center_in & (wp >= w90) & ~pam & (dres >= A_['wind_abstand_wohnen_m'])
idx = np.argwhere(cand); order = np.lexsort((idx[:, 1], idx[:, 0], -wp[cand])); sites = []
for k in order:
    i, j = idx[k]
    if all((X[i, j] - X[a, b]) ** 2 + (Y[i, j] - Y[a, b]) ** 2 >= A_['wind_abstand_anlagen_m'] ** 2 for a, b in sites): sites.append((i, j))
top = sites[:A_['wind_anlagen']]
rot = np.pi * (A_['wind_rotor_d_m'] / 2) ** 2
gwh_wind = sum(wp[i, j] for i, j in top) * rot * A_['wind_nutzungsgrad'] * 8760 / 1e9
sub = json.load(open(os.path.join(D, 'substations_8a8a5cc2.geojson')))['features']
sp = [shape(f['geometry']).representative_point() for f in sub]
si, sj = cell([p.x for p in sp], [p.y for p in sp]); ssafe = np.array([safe[a, b] for a, b in zip(si, sj)])
dsp = nearest((X[m], Y[m]), xy(np.array([p.x for p in sp])[ssafe], np.array([p.y for p in sp])[ssafe]))
dsh = nearest((X[pop > 0], Y[pop > 0]), xy(np.array([p.x for p in sp])[ssafe], np.array([p.y for p in sp])[ssafe]))
R_['strom'] = {'pvout_min_max': [round(float(np.nanmin(pv[inside])), 3), round(float(np.nanmax(pv[inside])), 3)], 'pvout_top10_schwelle': round(float(p90), 3),
               'dach_grundflaeche_plan_km2': round(roof.sum() / 1e6, 2), 'dach_mw': round(kwp_dach / 1000), 'dach_gwh_jahr': round(gwh_dach),
               'marsch_top_solar_km2': round(A[ms].sum() / 1e6, 2), 'marsch_top_solar_pvout_mittel': round(float(np.nanmean(pv[ms])), 3),
               'marsch_mw': round(mw_marsch, 1), 'marsch_gwh_jahr': round(gwh_marsch),
               'top_solar_zellen': int((inside & (pv >= p90)).sum()), 'davon_marsch': int(ms.sum()), 'davon_sicher': int((safe & (pv >= p90)).sum()),
               'wind_top10_schwelle_w_m2': round(float(w90)), 'wind_stadt_median_w_m2': round(float(np.nanmedian(wp[inside]))),
               'wind_standorte': [[round(float(LON[i, j]), 5), round(float(LAT[i, j]), 5), round(float(wp[i, j]))] for i, j in top],
               'wind_mittel_w_m2': round(float(np.mean([wp[i, j] for i, j in top]))), 'wind_gwh_jahr_annahme': round(gwh_wind),
               'solar_wind_gwh_summe': round(gwh_dach + gwh_marsch + gwh_wind),
               'anteil_cleanpowersf': round((gwh_dach + gwh_marsch + gwh_wind) / A_['cleanpowersf_gwh'], 3),
               'umspannwerke': len(sub), 'umspannwerke_sicher': int(ssafe.sum()), 'umspannwerke_in_zonenzellen': int((~ssafe).sum()),
               'plan_einw_1km_sicheres_umspannwerk': round(float(w[dsp <= 1000].sum() / w.sum()), 4),
               'heute_einw_1km_sicheres_umspannwerk': round(float(pop[pop > 0][dsh <= 1000].sum() / pop.sum()), 4)}

# --- Sustainable: Gruen und Kohlenstoff
green = tc + lc('shrubland') + lc('grassland') + lc('wetland') + lc('cropland')
bio = n0(S['biomass']); bu = A * lc('built-up')
neu = {'wald': bu[forest].sum() / 1e4, 'marsch': bu[marsh].sum() / 1e4, 'brandrand': bu[fire].sum() / 1e4}
tc_yr = neu['wald'] * A_['wald_t_c_pro_ha_jahr'] + neu['marsch'] * A_['marsch_t_c_pro_ha_jahr'] + neu['brandrand'] * A_['wald_t_c_pro_ha_jahr']
R_['sustainable'] = {'gruen_heute_ha': round((A * green)[inside].sum() / 1e4), 'gruen_in_aufnahmezellen_ha': round((A * green)[recv].sum() / 1e4),
                     'gruen_bebaut_im_plan_ha': 0, 'neue_natur_ha': {k: round(v) for k, v in neu.items()}, 'neue_natur_summe_ha': round(sum(neu.values())),
                     'biomasse_heute_t_c': round(bio.sum()), 'biomasse_in_geraeumten_zonen_t_c': round(bio[cleared].sum()),
                     'neue_bindung_t_c_jahr': round(tc_yr), 'neue_bindung_t_co2_jahr': round(tc_yr * 44 / 12),
                     'aufnahmezellen_in_schutzgebieten': int((recv & pam).sum()),
                     'flaechen_km2': {'marsch': round(A[marsh].sum() / 1e6, 2), 'wald': round(A[forest].sum() / 1e6, 2), 'brandrand': round(A[fire].sum() / 1e6, 2)},
                     'einwohner_heute': {'marsch': round(pop[marsh].sum()), 'wald': round(pop[forest].sum()), 'brandrand': round(pop[fire].sum())}}

R_['annahmen'] = ANNAHMEN
json.dump(R_, open(OUT, 'w'), indent=1, ensure_ascii=False)

# --- GeoJSON fuer save_shapes und Zwilling (gleiche Zellen wie die Zahlen oben)
def cellpoly(i, j):
    w_, e_ = x0 + dx * j, x0 + dx * (j + 1); n_, s_ = y0 - dy * i, y0 - dy * (i + 1)
    return [[[round(w_, 7), round(s_, 7)], [round(e_, 7), round(s_, 7)], [round(e_, 7), round(n_, 7)], [round(w_, 7), round(n_, 7)], [round(w_, 7), round(s_, 7)]]]
ii, jj = np.where(safe & (plan > 0)); vals = plan[ii, jj]
res = np.floor(vals).astype(int); rest = int(round(plan.sum())) - res.sum()
res[np.argsort(-(vals - np.floor(vals)))[:rest]] += 1          # Rundung, Summe bleibt exakt
feats = []
for (i, j), r in zip(zip(ii, jj), res):
    if r <= 0: continue
    fa = r * A_['m2_bgf_pro_person']
    gcl = shapely.intersection(shapely.Polygon(cellpoly(i, j)[0]), CITY)
    if gcl.is_empty: continue
    feats.append({'type': 'Feature', 'geometry': shapely.geometry.mapping(gcl),
                  'properties': {'kind': 'district', 'project': 'D' if recv[i, j] else 'bestand',
                                 'residents': int(r), 'residents_today': int(round(pop[i, j])),
                                 'built_m2': int(round(roof[i, j])), 'floor_area_m2': int(fa),
                                 'floors': round(float(fa / max(roof[i, j], 1)), 1),
                                 'source': 'konzept_zahlen.py, call_ids 0142b4843f63cc58 bc307c3712cc0f6a 09280b262dec4755'}})
for nm, msk, pr in [('Marsch', marsh, 'A'), ('Waldkrone', forest, 'C'), ('Brandrand-Mosaik', fire, 'B')]:
    polys = [shapely.Polygon(cellpoly(i, j)[0]) for i, j in zip(*np.where(msk))]
    u = shapely.intersection(shapely.union_all(polys), CITY)
    feats.append({'type': 'Feature', 'geometry': shapely.geometry.mapping(u),
                  'properties': {'kind': 'cleared', 'project': pr, 'name': nm, 'residents_today': round(pop[msk].sum()),
                                 'area_km2': round(A[msk].sum() / 1e6, 2), 'new_nature_ha': round(bu[msk].sum() / 1e4)}})
u = shapely.intersection(shapely.union_all([shapely.Polygon(cellpoly(i, j)[0]) for i, j in zip(*np.where(ms))]), CITY)
feats.append({'type': 'Feature', 'geometry': shapely.geometry.mapping(u),
              'properties': {'kind': 'project', 'project': 'Sonnenmarsch', 'area_km2': R_['strom']['marsch_top_solar_km2'],
                             'mw': R_['strom']['marsch_mw'], 'gwh_year': R_['strom']['marsch_gwh_jahr'], 'call_id': 'dd21d19ef6c0875b'}})
for n, (lo, la, v) in enumerate(R_['strom']['wind_standorte']):
    feats.append({'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [lo, la]},
                  'properties': {'kind': 'project', 'project': 'Windmuehlen-Tor', 'name': f'Windrad {n+1}', 'wind_power_w_m2': v, 'call_id': 'dd21d19ef6c0875b'}})
for x_, y_, a_ in zip(bx[c], by[c], area[c]):
    feats.append({'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [round(float(x_), 6), round(float(y_), 6)]},
                  'properties': {'kind': 'project', 'project': 'Sicherer Hafen', 'footprint_m2': int(a_), 'places_3_5m2': int(a_ // 3.5)}})
for p, s_ in zip(sp, ssafe):
    if s_: feats.append({'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [round(p.x, 6), round(p.y, 6)]},
                         'properties': {'kind': 'project', 'project': 'Umspannwerk sicher', 'call_id': 'd5a7c75a859c2084'}})

# --- Zusammengefasste Wohnflächen für save_shapes (2-km-Kacheln, ganze Zellen je Kachel nach Zellmitte)
TILE = 0.02
dist = [f for f in feats if f['properties']['kind'] == 'district']
groups = {}
for f in dist:
    gm = shape(f['geometry']); cpt = gm.centroid
    key = (int((cpt.x - x0) // TILE), int((y0 - cpt.y) // TILE))
    groups.setdefault(key, []).append((gm, f['properties']))
save = []
for n, (key, items) in enumerate(sorted(groups.items())):
    u = shapely.union_all([g for g, _ in items]).simplify(0)
    res_ = sum(p['residents'] for _, p in items); b_ = sum(p['built_m2'] for _, p in items); fa_ = sum(p['floor_area_m2'] for _, p in items)
    save.append({'type': 'Feature', 'geometry': shapely.geometry.mapping(shapely.set_precision(u, 1e-7)),
                 'properties': {'id': f'plan_{n+1:03d}', 'residents': int(res_), 'built_m2': int(b_), 'floor_area_m2': int(fa_),
                                'floors': round(fa_ / max(b_, 1), 1), 'residents_today': int(sum(p['residents_today'] for _, p in items)),
                                'cells': len(items)}})
sv = os.path.splitext(OUT)[0] + '_save_shapes.geojson'
json.dump({'type': 'FeatureCollection', 'features': save}, open(sv, 'w'))
nverts = sum(shapely.get_num_coordinates(shape(f['geometry'])) for f in save)
print('save_shapes features:', len(save), 'vertices:', nverts, 'residents:', sum(f['properties']['residents'] for f in save), '->', sv)

gj = os.path.splitext(OUT)[0] + '_plan.geojson'
json.dump({'type': 'FeatureCollection', 'features': feats}, open(gj, 'w'))
print(json.dumps(R_, indent=1, ensure_ascii=False))
print('district features:', sum(1 for f in feats if f['properties']['kind'] == 'district'),
      'residents sum:', sum(f['properties'].get('residents', 0) for f in feats if f['properties']['kind'] == 'district'), '->', gj)
