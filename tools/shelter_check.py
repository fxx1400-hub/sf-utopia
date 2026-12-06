# Shelter check: does the straight line from a plan cell to its nearest shelter candidate cross coastal-flood ground?
#
# Same data and same definitions as tools/konzept_zahlen.py: this script runs that file up to its
# "# --- Strom" marker (grids, safe ground, plan distribution, shelter candidates) and writes nothing.
#   plan cell          100 m cell with plan residents > 0, point = cell centre
#   shelter candidate  building on safe ground with a footprint >= 1,000 m2, point = point on its surface
#   nearest            straight-line distance in the local metre grid of konzept_zahlen.py
#   coastal-flood cell 100 m cell of grid_100m_8fb0553d.tif (call_id bc307c3712cc0f6a) with flood_coast share > 0
# A line counts as crossing if it intersects (touching included) the rectangle of any coastal-flood cell.
#
# Usage: python shelter_check.py <exports dir> [boundary geojson]
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
D = sys.argv[1] if len(sys.argv) > 1 else '.'
BND = sys.argv[2] if len(sys.argv) > 2 else os.path.join(D, '..', 'sf-boundary.geojson')
src = open(os.path.join(HERE, 'konzept_zahlen.py'), encoding='utf-8').read()
assert '# --- Strom' in src
ns = {'__name__': 'konzept_zahlen_head'}
sys.argv = ['konzept_zahlen.py', D, os.devnull, BND]
exec(compile(src.split('# --- Strom')[0], 'konzept_zahlen.py', 'exec'), ns)

np, shapely, STRtree = ns['np'], ns['shapely'], ns['STRtree']
X, Y, m, c, plan, Z, xy, inside = ns['X'], ns['Y'], ns['m'], ns['c'], ns['plan'], ns['Z'], ns['xy'], ns['inside']
x0, dx, y0, dy, ny, nx, A_ = ns['x0'], ns['dx'], ns['y0'], ns['dy'], ns['ny'], ns['nx'], ns['A_']

# nearest candidate per plan cell (index and distance); the distance must equal the one konzept_zahlen.py uses
cx, cy = xy(ns['bx'][c], ns['by'][c])
px, py = X[m], Y[m]; w = plan[m]
ii, dist = STRtree(shapely.points(cx, cy)).query_nearest(shapely.points(px, py), return_distance=True, all_matches=False)
assert (ii[0] == np.arange(len(px))).all() and np.allclose(dist, ns['d'])
t = ii[1]
lines = shapely.linestrings(np.stack([np.column_stack([px, py]), np.column_stack([cx[t], cy[t]])], axis=1))

def cells_union(mask):
    i, j = np.nonzero(mask)
    xa, ya = xy(x0 + dx * j, y0 - dy * (i + 1)); xb, yb = xy(x0 + dx * (j + 1), y0 - dy * i)
    u = shapely.union_all(shapely.box(xa, ya, xb, yb)); shapely.prepare(u); return u

coast = Z['coast'] > 0
hit = shapely.intersects(lines, cells_union(coast))
hit_city = shapely.intersects(lines, cells_union(coast & inside))
near = dist <= A_['schutzraum_radius_m']
out = {
    'plan_cells_with_residents': int(m.sum()), 'plan_residents': round(float(w.sum())),
    'shelter_candidates': int(c.sum()),
    'share_within_500m': round(float(w[near].sum() / w.sum()), 4),
    'coastal_flood_cells_share_gt_0': int(coast.sum()), 'of_which_inside_city_grid': int((coast & inside).sum()),
    'cells_whose_line_crosses_coastal_flood': int(hit.sum()),
    'residents_whose_line_crosses_coastal_flood': round(float(w[hit].sum())),
    'of_which_within_500m': round(float(w[hit & near].sum())),
    'of_which_over_500m': round(float(w[hit & ~near].sum())),
    'residents_crossing_city_cells_only': round(float(w[hit_city].sum())),
    'longest_line_m': round(float(dist.max())),
    'longest_crossing_line_m': round(float(dist[hit].max())) if hit.any() else None,
}
print(json.dumps(out, indent=1))
