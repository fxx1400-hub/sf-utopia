// Plan layer for the digital twin, shared by index.html and live.html.
// Uses the page's globals (map, buildings, HZ, active, mode, plan, cleared, update, fmt, esc, S, bitOf, flagsList, RED,
// TOTAL_RESIDENTS, rasterOf, animKey in live.html) and data/plan.js (built by tools/build_plan_js.py):
//   PLAN          GeoJSON. layer: district (residents, floors, built_m2, height_m = floors x 3.2 m, zones), roof, nature,
//                 solar, wind, harbour, substation, dike
//   PLAN_TRANSIT  800 m band around metro and light rail      PLAN_BALANCE  today vs plan per hazard
//   PLAN_META     refs and counts                              PLAN_GLANCE   "At a glance" lines (data/konzept_zahlen.json)
//   PLAN_HIDE     one digit per building: 0 outside every plan shape, 1 on cleared land, 2 in a new district (D) cell,
//                 3 in a kept district cell
// Nothing here adds a number that is not in data/plan.js.
// Loading hint: the map is ready before the 162,801 buildings are cut into tiles and drawn; keep a hint until they are.
(function () {
  const el = document.createElement('div');
  el.id = 'bld-loading';
  el.textContent = `Loading ${fmt(S.total)} buildings…`;
  el.style.cssText = 'position:absolute;left:50%;bottom:28px;transform:translateX(-50%);z-index:20;padding:8px 16px;border-radius:999px;' +
    'font:600 13px system-ui,sans-serif;letter-spacing:.04em;background:rgba(10,16,30,.82);color:#fff;box-shadow:0 2px 12px rgba(0,0,0,.3);pointer-events:none';
  document.body.appendChild(el);
  const t0 = performance.now();
  const check = () => {
    if (map.getSource('buildings') && map.isSourceLoaded('buildings') && map.queryRenderedFeatures({ layers: ['bld-3d'] }).length) {
      el.remove(); map.off('idle', check); window.TWIN_BUILDINGS_MS = Math.round(performance.now() - t0);
    }
  };
  map.on('idle', check);
  // missing sprite images of the base style (e.g. "wood-pattern"): add an empty image instead of a console warning
  map.on('styleimagemissing', (e) => { if (!map.hasImage(e.id)) map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) }); });
})();

(function () {
  if (!window.PLAN) return; // no plan file: the page stays a "Today" twin
  const DARK = !!window.TWIN_DARK;
  const C = {
    dBlock: DARK ? '#dfe4ea' : '#d4d8de', roofRim: '#d4a017', roofPanel: '#2f343b',
    kept: DARK ? '#a9b4c2' : '#c4c9d1', keptCell: DARK ? '#8f99a6' : '#9aa3ae', keptBlock: DARK ? '#9aa6b4' : '#b9bfc8',
    solar: '#3d7bd9', wind: '#ffffff', dike: DARK ? '#cfd8dc' : '#90a4ae', harbour: '#00e676', substation: '#ffc400',
    transit: DARK ? '#e1f5fe' : '#0a84ff',
  };
  const NATURE = { 'Tidal marsh': '#1de9b6', 'Forest canopy': '#1b5e20', 'Fire-edge mosaic': '#9ccc65' };
  const META = window.PLAN_META || {};
  const DISTC = ['match', ['get', 'project'], 'D', C.dBlock, C.keptBlock];

  // --- buildings: tag each with its plan role (pm), used to filter them in Plan view ---
  const H = window.PLAN_HIDE, n = buildings.features.length;
  const okHide = H && H.count === n && H.mask.length === n && buildings.features[0].properties.id === H.first &&
    buildings.features[n - 1].properties.id === H.last;
  if (!okHide) console.error('PLAN_HIDE does not match data/buildings.js; Plan view keeps all buildings');
  buildings.features.forEach((b, i) => { const m = okHide ? +H.mask[i] : 0; b.properties.pm = m; cleared[i] = m ? 1 : 0; });

  // --- styles for the plan panel (both pages) ---
  const css = document.createElement('style');
  css.textContent = `
    #stays { margin: 10px 0 4px; padding: 9px 12px; border-radius: 8px; font-weight: 700; letter-spacing: .02em;
      border: 1px solid rgba(0,200,83,.55); background: rgba(0,200,83,.10); }
    #stays.bad { border-color: #ff375f; background: rgba(255,55,95,.1); }
    #plan-box table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
    #plan-box th, #plan-box td { text-align: right; padding: 3px 3px; border-bottom: 1px solid rgba(128,128,128,.25); }
    #plan-box th:first-child, #plan-box td:first-child { text-align: left; }
    #plan-box td.zero { color: #00a84f; font-weight: 700; }
    #glance div { display: flex; justify-content: space-between; gap: 10px; padding: 4px 0; border-bottom: 1px solid rgba(128,128,128,.25); font-size: 13px; }
    #glance div span:last-child { text-align: right; font-weight: 600; }
    .plan-note { font-size: 11px; opacity: .75; line-height: 1.45; margin-top: 6px; }`;
  document.head.appendChild(css);

  // --- panel ---
  const hint = document.getElementById('mode-hint');
  const stays = document.createElement('div'); stays.id = 'stays'; stays.style.display = 'none';
  hint.after(stays);
  const box = document.createElement('div'); box.id = 'plan-box'; box.style.display = 'none';
  box.innerHTML = `<h2>Smart &amp; Sustainable</h2><div id="smart"></div>
    <h2>Today vs plan, per hazard</h2><div id="balance"></div>
    <h2>At a glance</h2><div id="glance"></div>
    <div class="plan-note">Plan numbers: data/konzept_zahlen.json (tools/konzept_zahlen.py) and data/plan_balance.json. Receipts: data/call-log.csv. Why each new element is there: docs/06-new-elements.md.</div>`;
  document.getElementById('stats').after(box);
  const legend = document.querySelector('.legend');
  if (legend) {
    [...legend.children].filter((d) => /Plan:/.test(d.textContent)).forEach((d) => d.remove());
    const sw = (bg, extra = '') => `<span class="${legend.querySelector('.dot') ? 'dot' : 'sw'}" style="background:${bg};border:0;${extra}"></span>`;
    legend.insertAdjacentHTML('beforeend', [
      [sw(C.dBlock, `box-shadow:inset 0 0 0 2px ${C.roofRim}`), 'Plan: new district (D), solar roof (anthracite, gold rim); height = floors × 3.2 m'],
      [sw(C.keptBlock), 'Plan: kept district on safe ground; height = floors × 3.2 m (blocks stand 8 m inside their cell)'],
      [sw(NATURE['Tidal marsh']), 'Plan: tidal marsh (A)'], [sw(NATURE['Forest canopy']), 'Plan: forest canopy (C)'],
      [sw(NATURE['Fire-edge mosaic']), 'Plan: fire-edge mosaic (B)'], [sw(C.solar), 'Plan: solar marsh'],
      [sw(C.wind, 'outline:1px solid #999'), 'Plan: Windmill Gate, 8 turbines, hub height 100 m'],
      [sw(C.harbour, 'border-radius:50%'), 'Plan: safe harbour (from zoom 14; stays visible in the worst case)'],
      [sw(C.substation, 'border-radius:50%'), 'Plan: substation on safe ground'], [sw(C.dike), 'Plan: Ferry Building dike, 3.5 m'],
      [sw('transparent', `outline:1px dashed ${C.transit}`), 'Plan: transit band, 800 m around metro and light rail'],
      [sw('transparent', 'outline:2px solid #888;background:repeating-linear-gradient(45deg,#888 0 2px,transparent 2px 5px)'), 'Plan view: switched-on hazard zones drawn on top as outline + hatching'],
    ].map(([s, t]) => `<div>${s} ${t}</div>`).join(''));
  }

  const SMART = [
    { key: 'transit', label: 'Transit band', detail: '800 m around metro and light rail', color: C.transit, layers: ['plan-transit', 'plan-transit-line'] },
    { key: 'harbour', label: 'Safe harbours', detail: '1,507 large buildings on safe ground, 3.5 m² a person', color: C.harbour, layers: ['plan-harbours'] },
    { key: 'energy', label: 'Energy', detail: 'Solar marsh, Windmill Gate, substations on safe ground', color: C.solar, layers: ['plan-solar', 'plan-wind', 'plan-substations'] },
    { key: 'nature', label: 'Nature', detail: 'Tidal marsh, forest canopy, fire-edge mosaic on cleared land', color: NATURE['Tidal marsh'], layers: ['plan-nature'] },
  ];
  const ALWAYS = ['plan-kept-cells', 'plan-districts', 'plan-roof-rim', 'plan-roof', 'plan-dike'];
  const smartOn = new Set(SMART.map((g) => g.key));
  const CLICK = ['plan-districts', 'plan-roof', 'plan-roof-rim', 'plan-solar', 'plan-wind', 'plan-dike', 'plan-substations', 'plan-harbours', 'plan-kept-cells', 'plan-nature', 'plan-transit'];
  const SOLID_CLICK = CLICK.filter((l) => !['plan-kept-cells', 'plan-nature', 'plan-transit'].includes(l));
  const smartBox = document.getElementById('smart');
  for (const g of SMART) {
    const row = document.createElement('div');
    row.className = 'row on'; row.id = 'srow-' + g.key; row.style.setProperty('--c', g.color);
    row.innerHTML = `<input type="checkbox" id="s-${g.key}" checked><span class="${document.querySelector('#toggles .dot') ? 'dot' : 'sw'}" style="background:${g.color}"></span>
      <label for="s-${g.key}">${g.label}<small>${g.detail}</small></label>`;
    const input = row.querySelector('input');
    input.addEventListener('change', () => { input.checked ? smartOn.add(g.key) : smartOn.delete(g.key); row.classList.toggle('on', input.checked); layerVis(); });
    row.addEventListener('click', (e) => { if (e.target.closest('label') || e.target === input) return; input.checked = !input.checked; input.dispatchEvent(new Event('change', { bubbles: true })); });
    smartBox.appendChild(row);
  }

  // today vs plan table and "At a glance"
  const B = window.PLAN_BALANCE || {};
  const z = (v) => `<td class="${v === 0 ? 'zero' : ''}">${fmt(v)}</td>`;
  document.getElementById('balance').innerHTML =
    `<table><tr><th>Hazard</th><th>People today</th><th>People plan</th><th>m² today</th><th>m² plan</th></tr>` +
    HZ.filter((h) => B[h.key]).map((h) => `<tr><td>${h.label}</td><td>${fmt(B[h.key].today_residents)}</td>${z(B[h.key].residents)}<td>${fmt(B[h.key].today_built_m2)}</td>${z(B[h.key].built_m2)}</tr>`).join('') +
    `</table><div class="plan-note">Today: check_city ${esc(META.today_call_id)}. Plan: read_sites on our ${fmt(META.shapes)} saved shapes (final ref ${esc(META.final_ref)}; ` +
    `${META.save_shapes_calls} save_shapes and ${META.read_sites_calls} read_sites calls, all in data/call-log.csv). People plan = our residents × share of the shape in the zone; m² = built footprint. ` +
    (B.quake ? `Earthquake shaking (≥ 0.1 g) covers the whole city today and in the plan (${fmt(B.quake.residents)} residents); it is scored through liquefaction. ` : '') +
    (B.q && B.q.not_modelled ? `Liquefaction: ${B.q.not_modelled} shapes have no liquefaction data, so their 0 is a lower bound.` : '') + `</div>`;
  document.getElementById('glance').innerHTML = (window.PLAN_GLANCE || []).map(([k, v]) => `<div><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('');

  // --- hazard zones as outline + hatching, drawn on top in Plan view ---
  function hatch(R, color) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = img.width, h = img.height, f = Math.max(1, Math.round(1900 / Math.max(w, h)));
        const src = document.createElement('canvas'); src.width = w; src.height = h;
        const sc = src.getContext('2d'); sc.drawImage(img, 0, 0);
        const a = sc.getImageData(0, 0, w, h).data;
        const W = w * f, Hh = h * f, out = document.createElement('canvas'); out.width = W; out.height = Hh;
        const oc = out.getContext('2d'), od = oc.createImageData(W, Hh), o = od.data;
        const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
        const zone = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0;
        const P = Math.max(8, Math.round(W / 170)), e = Math.max(2, Math.round(f / 4));
        for (let Y = 0; Y < Hh; Y++) for (let X = 0; X < W; X++) {
          const x = (X / f) | 0, y = (Y / f) | 0;
          if (!zone(x, y)) continue;
          const lx = X - x * f, ly = Y - y * f;
          const edge = (lx < e && !zone(x - 1, y)) || (lx >= f - e && !zone(x + 1, y)) || (ly < e && !zone(x, y - 1)) || (ly >= f - e && !zone(x, y + 1));
          const stripe = (X + Y) % P < Math.max(2, P / 4);
          if (!edge && !stripe) continue;
          const k = (Y * W + X) * 4; o[k] = rgb[0]; o[k + 1] = rgb[1]; o[k + 2] = rgb[2]; o[k + 3] = edge ? 255 : 150;
        }
        oc.putImageData(od, 0, 0);
        resolve(out.toDataURL('image/png'));
      };
      img.src = R.image;
    });
  }

  let ready = false;
  function addLayers() {
    const firstRaster = HZ.find((h) => h.raster && map.getLayer('hz-' + h.key));
    map.addSource('plan', { type: 'geojson', data: window.PLAN });
    map.addSource('transit', { type: 'geojson', data: window.PLAN_TRANSIT || { type: 'FeatureCollection', features: [] } });
    const below = firstRaster ? 'hz-' + firstRaster.key : undefined;
    const add = (l, before) => map.addLayer(Object.assign({ layout: { visibility: 'none' } }, l), before);
    add({ id: 'plan-nature', type: 'fill', source: 'plan', filter: ['==', ['get', 'layer'], 'nature'],
      paint: { 'fill-color': ['match', ['get', 'name'], ...Object.entries(NATURE).flat(), '#2e7d32'], 'fill-opacity': 0.6 } }, below);
    add({ id: 'plan-transit', type: 'fill', source: 'transit', paint: { 'fill-color': C.transit, 'fill-opacity': DARK ? 0.12 : 0.07 } });
    add({ id: 'plan-transit-line', type: 'line', source: 'transit', paint: { 'line-color': C.transit, 'line-width': 1.4, 'line-opacity': 0.6, 'line-dasharray': [3, 2] } });
    // district cells (the saved shapes) as a light ground fill; the 3D blocks stand 8 m inside them
    add({ id: 'plan-kept-cells', type: 'fill', source: 'plan', filter: ['==', ['get', 'layer'], 'district'],
      paint: { 'fill-color': C.keptCell, 'fill-opacity': 0.18 } });
    add({ id: 'plan-solar', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'solar'],
      paint: { 'fill-extrusion-color': C.solar, 'fill-extrusion-base': 0.5, 'fill-extrusion-height': 2, 'fill-extrusion-opacity': 0.85 } });
    add({ id: 'plan-districts', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'block'],
      paint: { 'fill-extrusion-color': DISTC, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': 0.95, 'fill-extrusion-vertical-gradient': true } });
    add({ id: 'plan-roof-rim', type: 'fill-extrusion', source: 'plan', filter: ['all', ['==', ['get', 'layer'], 'block'], ['==', ['get', 'project'], 'D']],
      paint: { 'fill-extrusion-color': C.roofRim, 'fill-extrusion-base': ['get', 'height_m'], 'fill-extrusion-height': ['+', ['get', 'height_m'], 0.4], 'fill-extrusion-opacity': 0.95 } });
    add({ id: 'plan-roof', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'roof'],
      paint: { 'fill-extrusion-color': C.roofPanel, 'fill-extrusion-base': ['+', ['get', 'height_m'], 0.4], 'fill-extrusion-height': ['+', ['get', 'height_m'], 0.9], 'fill-extrusion-opacity': 0.95 } });
    add({ id: 'plan-dike', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'dike'],
      paint: { 'fill-extrusion-color': C.dike, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': 0.95 } });
    add({ id: 'plan-wind', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'wind'],
      paint: { 'fill-extrusion-color': C.wind, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': 0.95 } });
    ready = true;
    // hatched hazard zones on top of all plan layers, points above them
    Promise.all(HZ.filter((h) => h.raster).map((h) => hatch(rasterOf[h.raster], h.color).then((url) => {
      map.addSource('hzp-' + h.key, { type: 'image', url, coordinates: rasterOf[h.raster].coordinates });
      add({ id: 'hzp-' + h.key, type: 'raster', source: 'hzp-' + h.key, paint: { 'raster-opacity': 0.95, 'raster-fade-duration': 0 } });
    }))).then(() => {
      add({ id: 'plan-substations', type: 'circle', source: 'plan', filter: ['==', ['get', 'layer'], 'substation'],
        paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3, 15, 6], 'circle-color': C.substation, 'circle-stroke-color': '#222', 'circle-stroke-width': 1 } });
      add({ id: 'plan-harbours', type: 'circle', source: 'plan', minzoom: 14, filter: ['==', ['get', 'layer'], 'harbour'],
        paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 2.5, 17, 6], 'circle-color': C.harbour,
                 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1, 'circle-blur': 0.1 } });
      refresh();
    });
    for (const l of CLICK) {
      map.on('click', l, (e) => { if (l === 'plan-nature' || l === 'plan-transit' || l === 'plan-kept-cells' ? !hitSolid(e) : true) popup(e.features[0], e.lngLat); });
      map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
    }
    const btn = document.getElementById('m-plan');
    btn.disabled = false; btn.title = '';
    plan = window.PLAN;
    if (mode === 'today') hint.textContent = "Today's city. Switch on the hazards to see who is in harm's way, or open Plan.";
    projects();
    refresh();
  }
  const hitSolid = (e) => map.queryRenderedFeatures(e.point, { layers: SOLID_CLICK.filter((l) => map.getLayer(l)) }).length > 0;
  // the page's building popup asks this first, so a click on a plan element shows the element
  window.planClickHit = (e) => mode === 'plan' && hitSolid(e);

  // --- popups: only the numbers the element carries in data/plan.js ---
  const LABELS = { residents: 'Residents', built_m2: 'Built footprint (m²)', floors: 'Floors', residents_today: 'Residents today',
    area_km2: 'Area (km²)', new_nature_ha: 'New nature (ha)', MW: 'Capacity (MW)', GWh_per_year: 'Yield (GWh/year)',
    wind_power_W_m2: 'Wind power at 100 m (W/m²)', height_m: 'Height (m)', hub_height_m: 'Hub height (m, = height of the wind data)', footprint_m2: 'Footprint (m²)', places_at_3_5_m2: 'Places at 3.5 m²',
    radius_m: 'Radius (m)', residents_within_today: 'Residents within, today', residents_within_plan: 'Residents within, plan',
    call_id: 'Receipt (call_id)', source: 'Source / step' };
  const FIELDS = { district: ['residents', 'floors', 'built_m2', 'source'], roof: [], block: [], nature: ['residents_today', 'area_km2', 'new_nature_ha', 'source'],
    solar: ['MW', 'GWh_per_year', 'call_id'], wind: ['wind_power_W_m2', 'hub_height_m', 'call_id'], harbour: ['footprint_m2', 'places_at_3_5_m2'],
    substation: ['call_id'], dike: ['height_m', 'residents', 'source'], transit: ['radius_m', 'residents_within_today', 'residents_within_plan', 'source'] };
  const fmtv = (k, v) => typeof v !== 'number' ? esc(v) : k.startsWith('residents_within') ? (v * 100).toFixed(1) + ' %' : fmt(v);
  const inRing = (pt, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const inCell = (ll, g) => { const pt = [ll.lng !== undefined ? ll.lng : ll[0], ll.lat !== undefined ? ll.lat : ll[1]]; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; return polys.some((p) => inRing(pt, p[0])); };
  function popup(f, lngLat) {
    let p = f.properties;
    if (['roof', 'block'].includes(p.layer)) {
      // blocks and roofs are drawing only: show the district cell (the saved shape) under the click
      const d = window.PLAN.features.find((x) => x.properties.layer === 'district' && inCell(lngLat, x.geometry));
      if (d) p = d.properties; else return;
    }
    const keys = FIELDS[p.layer] || [];
    const rows = keys.filter((k) => p[k] !== undefined && p[k] !== null)
      .map((k) => `<tr><td>${esc(LABELS[k] || k)}</td><td>${k === 'source' ? `<small>${esc(p[k])}</small>` : `<b>${fmtv(k, p[k])}</b>`}</td></tr>`).join('');
    const zones = p.layer === 'district' ? `<div class="plan-note">Hazard zones touched (own check, 100 m and 20 m grids): ${p.zones ? esc(p.zones) : 'none'}</div>` : '';
    const title = p.name || { district: p.project === 'D' ? 'New district (D)' : 'Kept district', harbour: 'Safe harbour', substation: 'Substation on safe ground' }[p.layer] || 'Plan';
    new maplibregl.Popup().setLngLat(lngLat).setHTML(`<b>${esc(title)}</b>${p.note ? `<div class="plan-note">${esc(p.note)}</div>` : ''}<table>${rows}</table>${zones}`).addTo(map);
  }
  function projects() {
    const list = document.getElementById('projects'); if (!list) return;
    list.innerHTML = '';
    for (const f of window.PLAN.features.filter((x) => x.properties.list)) {
      const d = document.createElement('div');
      d.textContent = f.properties.name.replace(' · turbine 1', ' (8 turbines)');
      d.onclick = () => {
        setMode('plan');
        const g = f.geometry, cs = g.type === 'Point' ? [g.coordinates] : (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flatMap((p) => p[0]);
        const xs = cs.map((c) => c[0]), ys = cs.map((c) => c[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
        map.flyTo({ center: c, zoom: ['nature', 'solar'].includes(f.properties.layer) ? 13.2 : 15.5, pitch: 60, duration: 1500 });
        map.once('moveend', () => popup(f, c));
      };
      list.appendChild(d);
    }
    document.getElementById('projects-box').style.display = '';
  }

  // --- Today / Plan and redraw (called by the page's setMode and update) ---
  const vis = (l, on) => { if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', on ? 'visible' : 'none'); };
  function layerVis() {
    const p = ready && mode === 'plan';
    for (const l of ALWAYS) vis(l, p);
    for (const g of SMART) for (const l of g.layers) vis(l, p && smartOn.has(g.key));
  }
  // called after the page's update(), which has just set the building colours again
  function refresh() {
    if (!ready) return;
    const p = mode === 'plan';
    stays.style.display = box.style.display = p ? '' : 'none';
    layerVis();
    const hidden = ['in', ['get', 'pm'], ['literal', [1, 2, 3]]]; // cleared land, new and kept district cells: the plan draws these
    map.setFilter('bld-3d', p ? ['all', ['has', 'h'], ['!', hidden]] : ['has', 'h']);
    map.setFilter('bld-flat', p ? ['all', ['!', ['has', 'h']], ['!', hidden]] : ['!', ['has', 'h']]);
    const on = (k) => active.has(k) || (typeof animKey !== 'undefined' && animKey === k);
    for (const h of HZ.filter((x) => x.raster)) {
      // Plan view: zones as outline + hatching on top; the filled raster underneath is hidden
      vis('hzp-' + h.key, p && on(h.key));
      if (p) vis('hz-' + h.key, false);
    }
    scenarioCards(p);
    if (!p) return;
    // kept districts: their buildings stand for the district; they take its colour (the district cell is the scored shape)
    const keys = [...active].filter((k) => 'lqwcr'.includes(k));
    const cellHit = keys.length ? ['any', ...keys.map((k) => ['in', k, ['get', 'zones']])] : false;
    map.setPaintProperty('plan-districts', 'fill-extrusion-color', cellHit ? ['case', cellHit, RED, DISTC] : DISTC);
    for (const [l, prop] of [['bld-3d', 'fill-extrusion-color'], ['bld-flat', 'fill-color']]) {
      const cur = map.getPaintProperty(l, prop);
      map.setPaintProperty(l, prop, ['case', ['==', ['get', 'pm'], 3], C.kept, cur]);
    }
    // count: districts in a switched-on zone, old buildings outside every plan shape that turn red
    const dist = window.PLAN.features.filter((f) => f.properties.layer === 'district');
    const distRed = keys.length ? dist.filter((f) => keys.some((k) => f.properties.zones.includes(k))).length : 0;
    let mask = 0; for (const k of keys) mask |= bitOf[k];
    let red = 0; if (mask) flagsList.forEach((fl, i) => { if ((fl & mask) && buildings.features[i].properties.pm === 0) red++; });
    const big = document.querySelector('#stats .big');
    if (big) big.innerHTML = `<b>${fmt(distRed)}</b><span>of ${fmt(dist.length)} plan districts (homes)<br>in switched-on zones</span>`;
    if (keys.length && big) big.insertAdjacentHTML('afterend', `<div class="plan-note">Old buildings shown red: ${fmt(red)}. They stand outside every plan shape, where nobody lives in the plan. With all zones on: ${fmt(META.buildings_left_red_outside_plan)}, of which ${fmt(META.of_these_outside_city)} have their centre outside the city boundary (piers, the county line).</div>`);
    const housed = window.PLAN.features.reduce((s, f) => s + (typeof f.properties.residents === 'number' ? f.properties.residents : 0), 0);
    stays.classList.toggle('bad', housed !== TOTAL_RESIDENTS);
    stays.textContent = `Everyone stays: ${fmt(housed)} of ${fmt(TOTAL_RESIDENTS)}`;
  }
  // live.html: the scenario cards show the plan's numbers in Plan view (data/plan_balance.json via PLAN_BALANCE)
  function scenarioCards(p) {
    for (const el of document.querySelectorAll('.scn[id^="scn-"] small')) {
      const k = el.closest('.scn').id.slice(4), b = B[k];
      if (!b) continue;
      if (el.dataset.today === undefined) el.dataset.today = el.innerHTML;
      el.innerHTML = p ? `${fmt(b.residents)} people · ${fmt(b.built_m2)} m² in zone (plan)<br><span style="opacity:.65">today: ${fmt(b.today_residents)} people · ${fmt(b.today_built_m2)} m²</span>`
                       : el.dataset.today;
    }
  }
  window.planRefresh = refresh;
  window.markCleared = () => {}; // live.js calls this after a scenario; buildings are filtered by their plan role instead
  // the solar marsh shimmers in Plan view
  let t = 0;
  setInterval(() => {
    if (!ready || mode !== 'plan' || !smartOn.has('energy')) return;
    t += 0.25;
    map.setPaintProperty('plan-solar', 'fill-extrusion-color', `hsl(${214 + 6 * Math.sin(t)}, 70%, ${50 + 8 * Math.sin(t * 1.3)}%)`);
  }, 250);
  if (map.loaded()) addLayers(); else map.on('load', addLayers);
})();
