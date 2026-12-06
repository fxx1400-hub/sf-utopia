// Plan layer for the digital twin, shared by index.html and live.html.
// Uses the page's globals (map, buildings, HZ, active, mode, plan, cleared, update, fmt, esc, S, bitOf, flagsList, RED,
// TOTAL_RESIDENTS, rasterOf, animKey in live.html) and data/plan.js (built by tools/build_plan_js.py):
//   PLAN          GeoJSON. layer: district (residents, floors, built_m2, height_m = floors x 3.2 m, zones), roof, nature,
//                 solar, wind, harbour, substation, dike
//   PLAN_TRANSIT  800 m band around metro and light rail      PLAN_BALANCE  today vs plan per hazard
//   PLAN_META     refs and counts                              PLAN_GLANCE   "At a glance" lines (data/konzept_zahlen.json)
//   PLAN_HIDE     one digit per building: 0 outside every plan shape, 1 on cleared land, 2 in a new district (D) cell,
//                 3 in a kept district cell, 4 on cleared land in the tidal marsh (traced by memory posts)
//   PLAN_FLAIR, PLAN_FLAIR_META  boardwalks, fire-edge mosaic, sensors (concept), brake points, warning-chain example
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
    dBlock: DARK ? '#dfe4ea' : '#d4d8de', roofRim: '#d4a017', roofPanel: '#2f343b', raised: DARK ? '#4a515c' : '#3a3f47',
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
  buildings.features.forEach((b, i) => { const m = okHide ? +H.mask[i] : 0; b.properties.pm = m; cleared[i] = m === 1 || m === 4 ? 1 : 0; });
  // new-district (D) buildings: plan height = max(height_m, cell floors x 3.2 m) from PLAN_HEIGHT; "up" = taller than today
  const PH = window.PLAN_HEIGHT;
  if (okHide && PH) {
    let k = 0;
    buildings.features.forEach((b) => { if (b.properties.pm !== 2) return; const v = PH.h[k++]; b.properties.ph = v; if (b.properties.h === undefined || v > b.properties.h) b.properties.up = 1; });
    if (k !== PH.n) console.error('PLAN_HEIGHT count does not match the D buildings');
  }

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
  const KEY = (window.PLAN_META && window.PLAN_META.key) || null;
  const pc = (v) => (v * 100).toFixed(1) + ' %';
  box.innerHTML = `${KEY ? `<div id="walk-line" class="plan-note" style="font-size:12.5px;opacity:.9;margin:2px 0 8px"><b>${pc(KEY.rail_800m_plan)}</b> live within a 10-minute walk of rail · <b>${pc(KEY.shelter_500m_plan)}</b> within ${fmt(KEY.shelter_radius_m)} m of a shelter <span style="opacity:.7">(call log ${KEY.log.rail}, ${KEY.log.shelter})</span></div>` : ''}<h2>Smart &amp; Sustainable</h2><div id="smart"></div>
    <h2>Today vs plan, per hazard</h2><div id="balance"></div>
    <h2>At a glance</h2><div id="glance"></div>
    <div class="plan-note">Plan numbers: data/konzept_zahlen.json (tools/konzept_zahlen.py) and data/plan_balance.json. Receipts: data/call-log.csv. Why each new element is there: docs/06-new-elements.md.</div>`;
  document.getElementById('stats').after(box);
  const legend = document.querySelector('.legend');
  if (legend) {
    [...legend.children].filter((d) => /Plan:/.test(d.textContent)).forEach((d) => d.remove());
    const sw = (bg, extra = '') => `<span class="${legend.querySelector('.dot') ? 'dot' : 'sw'}" style="background:${bg};border:0;${extra}"></span>`;
    legend.insertAdjacentHTML('beforeend', [
      [sw(C.raised, `box-shadow:inset 0 0 0 2px ${C.roofRim}`), 'Plan: new district (D), Cool Blocks: 5–6-storey perimeter ring around a green courtyard; elsewhere today\'s footprint at ≥ 5 storeys (illustrative massing)'],
      [sw('#7cc47a'), 'Plan: Cool Block courtyard with trees'],
      [sw(C.kept), 'Plan: building unchanged (kept district, or already tall enough); district cells as faint outlines'],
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
    { key: 'transit', label: '10-minute walk to rail', detail: '800 m around metro and light rail', color: C.transit, layers: ['plan-transit', 'plan-transit-line', 'plan-transit-label'] },
    { key: 'harbour', label: 'Safe harbours', detail: '1,507 large buildings on safe ground, 3.5 m² a person', color: C.harbour, layers: ['plan-harbours', 'plan-harbour-rings'] },
    { key: 'energy', label: 'Energy', detail: 'Solar marsh, Windmill Gate, substations on safe ground', color: C.solar, layers: ['plan-solar', 'plan-solar-posts', 'plan-solar-panels', 'plan-wind', 'plan-nacelle', 'plan-substations'] },
    { key: 'nature', label: 'Nature', detail: 'Tidal marsh with boardwalks and memory posts, forest canopy, fire-edge mosaic', color: NATURE['Tidal marsh'],
      layers: ['plan-nature', 'plan-marsh-tex', 'plan-marsh-glint', 'plan-forest-tex', 'flair-mosaic', 'flair-goats', 'flair-walk-shadow', 'flair-walk', 'flair-memory', 'flair-posts'] },
  ];
  const FM = window.PLAN_FLAIR_META;
  if (FM) SMART.push({ key: 'warn', label: 'Warning chain (concept)', detail: `${fmt(FM.warn.sensors)} sensors in the marsh and on the slopes; every alert names a safe harbour`,
    color: '#ff9100', layers: ['flair-sensors'] });
  const ALWAYS = ['plan-kept-cells', 'plan-cell-outline', 'plan-cb-court', 'plan-cb-path', 'plan-cb-ring', 'plan-cb-rim', 'plan-cb-roof', 'plan-cb-trees', 'plan-raised-rim', 'plan-raised-roof', 'plan-dike'];
  // roof panel of each raised building: its footprint shrunk towards the centre by about 1.2 m (drawing only)
  function raisedRoofs() {
    const feats = [];
    for (const b of buildings.features) {
      if (b.properties.up !== 1) continue;
      const g = b.geometry, rings = g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((p) => p[0]);
      for (const r of rings) {
        let x = 0, y = 0; const n = r.length - 1 || 1; for (let i = 0; i < n; i++) { x += r[i][0]; y += r[i][1]; } x /= n; y /= n;
        const kx = Math.cos(y * Math.PI / 180) * 111320, ky = 110540;
        let rad = 0; for (let i = 0; i < n; i++) rad += Math.hypot((r[i][0] - x) * kx, (r[i][1] - y) * ky); rad /= n;
        const f = rad > 3 ? (rad - 1.2) / rad : 0.6;
        feats.push({ type: 'Feature', properties: { ph: b.properties.ph }, geometry: { type: 'Polygon', coordinates: [r.map(([a, c]) => [x + (a - x) * f, y + (c - y) * f])] } });
      }
    }
    return { type: 'FeatureCollection', features: feats };
  }
  const smartOn = new Set(SMART.map((g) => g.key));
  const CLICK = ['plan-cb-ring', 'plan-cb-court', 'plan-solar', 'plan-wind', 'plan-dike', 'plan-substations', 'plan-harbours', 'plan-kept-cells', 'plan-nature', 'plan-transit'];
  const SOLID_CLICK = CLICK.filter((l) => !['plan-kept-cells', 'plan-nature', 'plan-transit'].includes(l)).concat(['plan-raised-roof']);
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
    `</table><div class="plan-note">Today: check_city ${esc(META.today_call_id)}. Plan: read_sites on our ${fmt(META.shapes)} saved shapes: 367 read on the earlier ref b5004541117ea9ef (identical geometry), plan-D-191/192 on the final ref ${esc(META.final_ref)} (` +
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
    const add = (l, before) => map.addLayer(Object.assign({}, l, { layout: Object.assign({ visibility: 'none' }, l.layout) }), before);
    add({ id: 'plan-nature', type: 'fill', source: 'plan', filter: ['==', ['get', 'layer'], 'nature'],
      paint: { 'fill-color': ['match', ['get', 'name'], ...Object.entries(NATURE).flat(), '#2e7d32'], 'fill-opacity': 0.6 } }, below);
    // marsh: water patches and reed strokes, with a slow glint; forest: tree crowns (drawing only)
    pattern('pat-marsh', '#3fbf9a', (g) => {
      g.fillStyle = 'rgba(40,120,170,.55)'; for (const [x, y, w, h] of [[2, 3, 12, 6], [18, 14, 11, 5], [6, 22, 9, 6], [24, 26, 7, 4]]) { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = 'rgba(30,90,50,.7)'; g.lineWidth = 1; g.beginPath();
      for (const [x, y] of [[16, 4], [19, 6], [28, 3], [3, 15], [7, 13], [12, 17], [27, 20], [17, 27], [21, 29], [30, 12]]) { g.moveTo(x, y + 4); g.lineTo(x - 1, y); g.moveTo(x + 1, y + 4); g.lineTo(x + 2, y + 0.5); }
      g.stroke();
    });
    pattern('pat-glint', 'rgba(0,0,0,0)', (g) => { g.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y] of [[6, 5], [22, 16], [10, 25], [27, 28]]) g.fillRect(x, y, 3, 1); });
    pattern('pat-forest', '#1d4d24', (g) => { for (const [x, y, r] of [[6, 6, 5], [18, 5, 6], [28, 10, 4], [11, 17, 6], [24, 21, 6], [5, 27, 5], [17, 28, 4], [30, 29, 3]]) { dot(g, x, y, r, '#2a6b31'); dot(g, x - 1.2, y - 1.2, r * 0.5, '#3a8a40'); } });
    add({ id: 'plan-marsh-tex', type: 'fill', source: 'plan', filter: ['all', ['==', ['get', 'layer'], 'nature'], ['==', ['get', 'name'], 'Tidal marsh']],
      paint: { 'fill-pattern': 'pat-marsh', 'fill-opacity': 0.9 } }, below);
    add({ id: 'plan-marsh-glint', type: 'fill', source: 'plan', filter: ['all', ['==', ['get', 'layer'], 'nature'], ['==', ['get', 'name'], 'Tidal marsh']],
      paint: { 'fill-pattern': 'pat-glint', 'fill-opacity': 0.5 } }, below);
    add({ id: 'plan-forest-tex', type: 'fill', source: 'plan', filter: ['all', ['==', ['get', 'layer'], 'nature'], ['==', ['get', 'name'], 'Forest canopy']],
      paint: { 'fill-pattern': 'pat-forest', 'fill-opacity': 0.9 } }, below);
    add({ id: 'plan-transit', type: 'fill', source: 'transit', paint: { 'fill-color': C.transit, 'fill-opacity': DARK ? 0.12 : 0.07 } });
    add({ id: 'plan-transit-line', type: 'line', source: 'transit', paint: { 'line-color': C.transit, 'line-width': 1.4, 'line-opacity': 0.6, 'line-dasharray': [3, 2] } });
    add({ id: 'plan-transit-label', type: 'symbol', source: 'transit',
      layout: { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-field': '10 min walk to rail', 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-letter-spacing': 0.05 },
      paint: { 'text-color': DARK ? '#e1f5fe' : '#0a5bd8', 'text-halo-color': DARK ? '#0a0f1a' : '#ffffff', 'text-halo-width': 1.6 } });
    // 500 m around each safe harbour (from zoom 14)
    const hr = (window.PLAN_META && window.PLAN_META.key && window.PLAN_META.key.shelter_radius_m) || 500;
    map.addSource('harbour-rings', { type: 'geojson', data: { type: 'FeatureCollection', features: window.PLAN.features.filter((f) => f.properties.layer === 'harbour').map((f) => {
      const g0 = f.geometry; let x, y;
      if (g0.type === 'Point') [x, y] = g0.coordinates;
      else { const r = g0.type === 'Polygon' ? g0.coordinates[0] : g0.coordinates[0][0]; x = 0; y = 0; for (let i = 0; i < r.length - 1; i++) { x += r[i][0]; y += r[i][1]; } x /= (r.length - 1); y /= (r.length - 1); }
      const kx = hr / (111320 * Math.cos(y * Math.PI / 180)), ky = hr / 110540, ring = [];
      for (let i = 0; i <= 32; i++) { const a = i / 32 * 2 * Math.PI; ring.push([x + Math.cos(a) * kx, y + Math.sin(a) * ky]); }
      return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring } };
    }) } });
    add({ id: 'plan-harbour-rings', type: 'line', source: 'harbour-rings', minzoom: 14, paint: { 'line-color': C.harbour, 'line-width': 1, 'line-opacity': 0.35, 'line-dasharray': [2, 2] } });
    // district cells (the saved shapes): flat, faint outline only (an invisible fill keeps them clickable); streets stay free
    add({ id: 'plan-kept-cells', type: 'fill', source: 'plan', filter: ['==', ['get', 'layer'], 'district'],
      paint: { 'fill-color': '#000', 'fill-opacity': 0 } });
    add({ id: 'plan-cell-outline', type: 'line', source: 'plan', filter: ['==', ['get', 'layer'], 'district'],
      paint: { 'line-color': ['match', ['get', 'project'], 'D', C.roofRim, C.keptCell], 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.3, 16, 1.2], 'line-opacity': 0.45 } });
    // solar marsh: the marsh stays visible; panel rows on posts above the 2.83 m worst-case water level (drawing only)
    add({ id: 'plan-solar', type: 'fill', source: 'plan', filter: ['==', ['get', 'layer'], 'solar'], paint: { 'fill-color': C.solar, 'fill-opacity': 0.08 } });
    add({ id: 'plan-solar-posts', type: 'fill-extrusion', source: 'plan', minzoom: 14, filter: ['==', ['get', 'layer'], 'solar_post'],
      paint: { 'fill-extrusion-color': '#9e9e9e', 'fill-extrusion-height': 3.0, 'fill-extrusion-opacity': 1 } });
    add({ id: 'plan-solar-panels', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'solar_panel'],
      paint: { 'fill-extrusion-color': '#1f3f8a', 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], 'fill-extrusion-opacity': 1 } });
    // Cool Blocks (D cells, illustrative massing): green courtyard with trees, perimeter ring with gold roof edge
    add({ id: 'plan-cb-court', type: 'fill', source: 'plan', filter: ['==', ['get', 'layer'], 'cb_court'], paint: { 'fill-color': '#7cc47a', 'fill-opacity': 0.95 } });
    add({ id: 'plan-cb-path', type: 'fill', source: 'plan', filter: ['==', ['get', 'layer'], 'cb_path'], paint: { 'fill-color': '#f4efe3', 'fill-opacity': 0.95 } });
    add({ id: 'plan-cb-ring', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'cb_ring'],
      paint: { 'fill-extrusion-color': C.raised, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': true } });
    add({ id: 'plan-cb-rim', type: 'fill-extrusion', source: 'plan', minzoom: 14, filter: ['==', ['get', 'layer'], 'cb_ring'],
      paint: { 'fill-extrusion-color': C.roofRim, 'fill-extrusion-base': ['get', 'height_m'], 'fill-extrusion-height': ['+', ['get', 'height_m'], 0.4], 'fill-extrusion-opacity': 1 } });
    add({ id: 'plan-cb-roof', type: 'fill-extrusion', source: 'plan', minzoom: 14, filter: ['==', ['get', 'layer'], 'cb_roof'],
      paint: { 'fill-extrusion-color': C.roofPanel, 'fill-extrusion-base': ['get', 'height_m'], 'fill-extrusion-height': ['+', ['get', 'height_m'], 0.5], 'fill-extrusion-opacity': 1 } });
    add({ id: 'plan-cb-trees', type: 'circle', source: 'plan', minzoom: 14.5, filter: ['==', ['get', 'layer'], 'cb_trees'],
      paint: { 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 14.5, 1.2, 18, 7], 'circle-color': '#2e7d32', 'circle-stroke-color': '#a5d6a7', 'circle-stroke-width': 1, 'circle-pitch-alignment': 'map' } });
    // raised D buildings: gold roof edge = a thin gold cap on the full footprint, with a slightly smaller anthracite roof on top
    add({ id: 'plan-raised-rim', type: 'fill-extrusion', source: 'buildings', minzoom: 14.5, filter: ['==', ['get', 'up'], 1],
      paint: { 'fill-extrusion-color': C.roofRim, 'fill-extrusion-base': ['get', 'ph'], 'fill-extrusion-height': ['+', ['get', 'ph'], 0.4], 'fill-extrusion-opacity': 1 } });
    map.addSource('plan-roofs', { type: 'geojson', data: raisedRoofs(), maxzoom: 15, buffer: 32 });
    add({ id: 'plan-raised-roof', type: 'fill-extrusion', source: 'plan-roofs', minzoom: 14.5,
      paint: { 'fill-extrusion-color': C.roofPanel, 'fill-extrusion-base': ['get', 'ph'], 'fill-extrusion-height': ['+', ['get', 'ph'], 0.5], 'fill-extrusion-opacity': 1 } });
    add({ id: 'plan-dike', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'dike'],
      paint: { 'fill-extrusion-color': C.dike, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': 0.95 } });
    add({ id: 'plan-wind', type: 'fill-extrusion', source: 'plan', filter: ['==', ['get', 'layer'], 'wind'],
      paint: { 'fill-extrusion-color': C.wind, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': 0.95 } });
    // wind turbines: tower (plan-wind), nacelle box at the hub, rotor drawn on a 2D canvas (rotor diameter from annahmen: 100 m)
    const turb = window.PLAN.features.filter((f) => f.properties.layer === 'wind').map((f) => {
      const r = f.geometry.coordinates[0]; let x = 0, y = 0; for (let i = 0; i < r.length - 1; i++) { x += r[i][0]; y += r[i][1]; }
      return { c: [x / (r.length - 1), y / (r.length - 1)], hub: f.properties.hub_height_m };
    });
    window.__turbines = turb;
    map.addSource('plan-nacelle', { type: 'geojson', data: { type: 'FeatureCollection', features: turb.map((t) => {
      const kx = 1 / (111320 * Math.cos(t.c[1] * Math.PI / 180)), ky = 1 / 110540, [x, y] = t.c;
      return { type: 'Feature', properties: { base: t.hub - 2, top: t.hub + 2.5 }, geometry: { type: 'Polygon', coordinates: [[[x - 7 * kx, y - 2.2 * ky], [x + 4 * kx, y - 2.2 * ky], [x + 4 * kx, y + 2.2 * ky], [x - 7 * kx, y + 2.2 * ky], [x - 7 * kx, y - 2.2 * ky]]] } };
    }) } });
    add({ id: 'plan-nacelle', type: 'fill-extrusion', source: 'plan-nacelle',
      paint: { 'fill-extrusion-color': '#f5f5f5', 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], 'fill-extrusion-opacity': 1 } });
    rotorCanvas(turb);
    if (window.PLAN_FLAIR) flairLayers(add, below);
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
      map.on('click', l, (e) => { if (l === 'plan-nature' || l === 'plan-transit' || l === 'plan-kept-cells' ? !hitSolid(e) && !hitBuilding(e) : true) popup(e.features[0], e.lngLat); });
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
  const hitBuilding = (e) => map.queryRenderedFeatures(e.point, { layers: ['bld-3d', 'bld-flat'].filter((l) => map.getLayer(l)) }).length > 0;
  const hitSolid = (e) => map.queryRenderedFeatures(e.point, { layers: SOLID_CLICK.filter((l) => map.getLayer(l)) }).length > 0;
  // the page's building popup asks this first, so a click on a plan element shows the element
  const CB = (window.PLAN_HEIGHT && window.PLAN_HEIGHT.cool_blocks) || {};
  window.planClickHit = (e) => {
    if (mode !== 'plan') return false;
    if (hitSolid(e)) return true;
    // a raised building (variant A) explains itself
    const f = map.queryRenderedFeatures(e.point, { layers: ['bld-3d'] }).find((x) => x.properties.up === 1);
    if (!f) return false;
    const q = f.properties;
    new maplibregl.Popup({ maxWidth: '300px' }).setLngLat(e.lngLat).setHTML(`<b>New 5-storey concrete building replacing today's low-rise (same footprint)</b>` +
      `<table><tr><td>Height today (m)</td><td><b>${q.h !== undefined ? fmt(q.h) : 'no data'}</b></td></tr><tr><td>Height in the plan (m)</td><td><b>${fmt(q.ph)}</b></td></tr></table>` +
      `<div class="plan-note">Illustrative massing; scored numbers come from the submitted shapes.</div>`).addTo(map);
    return true;
  };

  // --- popups: only the numbers the element carries in data/plan.js ---
  const LABELS = { residents: 'Residents', built_m2: 'Built footprint (m²)', floors: 'Floors', residents_today: 'Residents today',
    area_km2: 'Area (km²)', new_nature_ha: 'New nature (ha)', MW: 'Capacity (MW)', GWh_per_year: 'Yield (GWh/year)',
    wind_power_W_m2: 'Wind power at 100 m (W/m²)', height_m: 'Height (m)', hub_height_m: 'Hub height (m, = height of the wind data)', footprint_m2: 'Footprint (m²)', places_at_3_5_m2: 'Places at 3.5 m²',
    radius_m: 'Radius (m)', residents_within_today: 'Residents within, today', residents_within_plan: 'Residents within, plan',
    panel_low_m: 'Panel lower edge (m): above the 2.83 m worst-case water level (check_city 61215bd196d80e46); drawing', call_id: 'Receipt (call_id)', source: 'Source / step' };
  const FIELDS = { district: ['residents', 'floors', 'built_m2', 'source'], nature: ['residents_today', 'area_km2', 'new_nature_ha', 'source'],
    solar: ['MW', 'GWh_per_year', 'panel_low_m', 'call_id'], wind: ['wind_power_W_m2', 'hub_height_m', 'call_id'], harbour: ['footprint_m2', 'places_at_3_5_m2'],
    substation: ['call_id'], dike: ['height_m', 'residents', 'source'], transit: ['radius_m', 'residents_within_today', 'residents_within_plan', 'source'] };
  const fmtv = (k, v) => typeof v !== 'number' ? esc(v) : k.startsWith('residents_within') ? (v * 100).toFixed(1) + ' %' : fmt(v);
  const inRing = (pt, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const inCell = (ll, g) => { const pt = [ll.lng !== undefined ? ll.lng : ll[0], ll.lat !== undefined ? ll.lat : ll[1]]; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; return polys.some((p) => inRing(pt, p[0])); };
  const COOL = 'Cool Blocks: perimeter blocks of 5 storeys around green courtyards (model: Barcelona superblocks). Towers stay. Illustrative massing; scored numbers come from the submitted shapes.';
  function popup(f, lngLat) {
    let p = f.properties;
    if (p.layer === 'cb_ring' || p.layer === 'cb_court') {
      const fl = p.floors ? `<table><tr><td>Floors (drawing)</td><td><b>${p.floors}</b></td></tr></table>` : '';
      new maplibregl.Popup({ maxWidth: '320px' }).setLngLat(lngLat).setHTML(`<b>Cool Block</b>${fl}<div class="plan-note">${esc(COOL)} Floor area of the drawn buildings ÷ ${fmt(CB.gfa_per_person_m2)} m² ≥ residents of the cell (docs/06).</div>`).addTo(map);
      return;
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
    posts();
    if (!p) for (const l of ['flair-route-casing', 'flair-route', 'flair-glow']) vis(l, false);
    // Plan view: buildings on cleared land (1, 4 = tidal marsh) are gone; buildings in district cells stay, D buildings at plan height
    const hidden = ['in', ['get', 'pm'], ['literal', [1, 4, 5]]]; // 5 = low building in a Cool Block, replaced by the perimeter ring
    const tall = ['any', ['has', 'h'], ['has', 'ph']];
    map.setFilter('bld-3d', p ? ['all', tall, ['!', hidden]] : ['has', 'h']);
    map.setFilter('bld-flat', p ? ['all', ['!', tall], ['!', hidden]] : ['!', ['has', 'h']]);
    if (p) map.setPaintProperty('bld-3d', 'fill-extrusion-height', ['coalesce', ['get', 'ph'], ['get', 'h']]);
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
    const OUT = ['match', ['get', 'project'], 'D', C.roofRim, C.keptCell];
    map.setPaintProperty('plan-cell-outline', 'line-color', cellHit ? ['case', cellHit, RED, OUT] : OUT);
    // district buildings take the district's colour (the cell is the scored shape): raised = anthracite, unchanged = neutral
    for (const [l, prop] of [['bld-3d', 'fill-extrusion-color'], ['bld-flat', 'fill-color']]) {
      const cur = map.getPaintProperty(l, prop);
      map.setPaintProperty(l, prop, ['case', ['==', ['get', 'up'], 1], C.raised, ['in', ['get', 'pm'], ['literal', [2, 3]]], C.kept, cur]);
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
  // ======================= Flair (docs/06-new-elements.md) =======================
  // PLAN_FLAIR: boardwalks (roads in the marsh), fire-edge mosaic cells, sensors (concept), brake points on metro / light rail,
  // the metro lines. PLAN_FLAIR_META: the counts and the warning-chain example, all computed in tools/build_plan_js.py.
  // Illustrative only: pattern drawings (trees, orchard rows, goats), post height, animation timing.
  const SRC = {
    thieken: 'Thieken et al. 2023, NHESS 23, 973–990, https://nhess.copernicus.org/articles/23/973/2023/',
    eew8: 'USGS 2018, https://www.usgs.gov/news/earthquake-early-warning-new-study-examines-safety-potentials-and-limits',
    shake: 'USGS 2022, https://www.usgs.gov/news/featured-story/earthquake-detected-heres-how-you-can-prepare',
    bart: 'BART, https://www.bart.gov/node/34141', usgs1906: 'USGS, https://earthquake.usgs.gov/earthquakes/events/1906calif/18april/casualties.php',
    gmf: 'Green Municipal Fund, https://greenmunicipalfund.ca/resources/factsheet-managing-wildfire-hazards-while-growing-community-canopies',
    ifas: 'UF/IFAS FR249, https://edis.ifas.ufl.edu/publication/FR249',
  };
  const link = (s) => { const i = s.indexOf('http'); return i < 0 ? esc(s) : `${esc(s.slice(0, i))}<a href="${esc(s.slice(i))}" target="_blank" rel="noopener">source</a>`; };
  function pattern(id, bg, draw, size = 32) {
    if (map.hasImage(id)) return;
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, size, size); draw(g, size);
    map.addImage(id, g.getImageData(0, 0, size, size), { pixelRatio: 2 });
  }
  function icon(id, draw, size = 40) {
    if (map.hasImage(id)) return;
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
    map.addImage(id, g.getImageData(0, 0, size, size), { pixelRatio: 2 });
  }
  const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  // rotors: three blades per turbine in a fixed vertical plane facing west (into the sea wind), drawn on a 2D canvas.
  // Each 3D point (metres east, north, up) is projected with the map's local scale vectors, so the rotor is seen
  // edge-on from the north or south and face-on from the west or east (illustrative; 100 m rotor = annahmen.wind_rotor_d_m).
  function rotorCanvas(turb) {
    const cv = document.createElement('canvas'); cv.id = 'rotor-fx';
    cv.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2';
    map.getCanvasContainer().appendChild(cv);
    const g = cv.getContext('2d'), D = (window.PLAN_META && window.PLAN_META.rotor_d_m) || 100;
    const HUB_FWD = -8;                        // hub 8 m west of the tower axis, at the front of the nacelle
    let ang = 0, last = performance.now(), drawn = false;
    const frame = (now) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const w = map.getCanvas().clientWidth, h = map.getCanvas().clientHeight;
      const vis = ready && mode === 'plan' && smartOn.has('energy') && turb.some((t) => { const q = map.project(t.c); return q.x > -300 && q.x < w + 300 && q.y > -600 && q.y < h + 300; });
      if (!vis) { if (drawn) { g.clearRect(0, 0, cv.width, cv.height); drawn = false; } return; }
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      g.clearRect(0, 0, w, h); drawn = true;
      ang += dt * 0.7;                           // slow turn
      const sinP = Math.sin(map.getPitch() * Math.PI / 180);
      const items = [];
      for (const t of turb) {
        const p0 = map.project(t.c); if (p0.x < -300 || p0.y < -600 || p0.x > w + 300 || p0.y > h + 300) continue;
        const mx = 1 / (111320 * Math.cos(t.c[1] * Math.PI / 180)), my = 1 / 110540;
        const pe = map.project([t.c[0] + 10 * mx, t.c[1]]), pn = map.project([t.c[0], t.c[1] + 10 * my]);
        const E = [(pe.x - p0.x) / 10, (pe.y - p0.y) / 10], N = [(pn.x - p0.x) / 10, (pn.y - p0.y) / 10];
        // px per metre across the view = largest singular value of [E N]; vertical metres shrink with sin(pitch)
        const a2 = E[0] * E[0] + E[1] * E[1] + N[0] * N[0] + N[1] * N[1], det = E[0] * N[1] - E[1] * N[0];
        const k = Math.sqrt((a2 + Math.sqrt(Math.max(0, a2 * a2 - 4 * det * det))) / 2);
        if (k < 0.01) continue;
        const P = (x, y, z) => [p0.x + E[0] * x + N[0] * y, p0.y + E[1] * x + N[1] * y - k * sinP * z];
        const hub = P(HUB_FWD, 0, t.hub), L = D / 2;
        const blades = [0, 1, 2].map((i) => {
          const phi = ang + i * 2 * Math.PI / 3, c = Math.cos(phi), s_ = Math.sin(phi);
          // blade along (north, up) in the rotor plane; root wide, tip narrow
          const tip = P(HUB_FWD, c * L, t.hub + s_ * L), r1 = P(HUB_FWD, c * 3 - s_ * 1.6, t.hub + s_ * 3 + c * 1.6), r2 = P(HUB_FWD, c * 3 + s_ * 1.6, t.hub + s_ * 3 - c * 1.6);
          const m1 = P(HUB_FWD, c * L * 0.35 - s_ * 1.4, t.hub + s_ * L * 0.35 + c * 1.4);
          return [r1, m1, tip, r2];
        });
        items.push({ depth: p0.y, hub, blades, k });
      }
      items.sort((x, y) => x.depth - y.depth);   // far turbines first
      for (const it of items) {
        for (const bl of it.blades) {
          g.beginPath(); g.moveTo(bl[0][0], bl[0][1]); for (let i = 1; i < bl.length; i++) g.lineTo(bl[i][0], bl[i][1]); g.closePath();
          g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = 'rgba(70,70,70,.6)'; g.lineWidth = 1; g.stroke();
        }
        g.beginPath(); g.arc(it.hub[0], it.hub[1], Math.max(1.5, 2.2 * it.k), 0, Math.PI * 2); g.fillStyle = '#f2f2f2'; g.fill(); g.strokeStyle = '#666'; g.stroke();
      }
    };
    requestAnimationFrame(frame);
  }
  function flairLayers(add, below) {
    // patterns: broadleaf canopy (dark green), orchard (trees in rows), grazed meadow (light green, goats as symbols)
    pattern('pat-broadleaf', '#24572b', (g) => { for (const [x, y, r] of [[7, 8, 6], [22, 6, 5], [15, 20, 7], [29, 22, 5], [5, 27, 5]]) { dot(g, x, y, r, '#2f7a37'); dot(g, x - 1.5, y - 1.5, r * 0.45, '#3d9445'); } });
    pattern('pat-orchard', '#b9dc8c', (g) => { for (let y = 4; y < 32; y += 8) for (let x = 4; x < 32; x += 8) dot(g, x, y, 2.3, '#4b7a2a'); });
    pattern('pat-meadow', '#cfe8a6', (g) => { g.fillStyle = 'rgba(120,160,70,.35)'; for (let i = 0; i < 9; i++) g.fillRect((i * 11) % 32, (i * 7) % 32, 2, 1); });
    icon('ic-goat', (g) => {
      g.fillStyle = '#ffffff'; g.strokeStyle = '#555'; g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(18, 22, 9, 5.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();               // body
      g.beginPath(); g.ellipse(29, 15, 4, 3.2, -0.5, 0, Math.PI * 2); g.fill(); g.stroke();            // head
      g.beginPath(); g.moveTo(28, 12); g.lineTo(26, 7); g.moveTo(31, 12); g.lineTo(31, 7); g.stroke();  // horns
      g.beginPath(); for (const x of [12, 16, 21, 24]) { g.moveTo(x, 26); g.lineTo(x, 32); } g.stroke(); // legs
    });
    icon('ic-brake', (g, s) => {
      g.fillStyle = '#ffffff'; g.strokeStyle = '#d500f9'; g.lineWidth = 3;
      g.beginPath(); g.roundRect(3, 3, s - 6, s - 6, 8); g.fill(); g.stroke();
      g.fillStyle = '#d500f9'; g.fillRect(12, 11, 6, 18); g.fillRect(22, 11, 6, 18);                   // "pause" = trains slow
    });
    icon('ic-power', (g, s) => {
      g.fillStyle = '#ffc400'; g.strokeStyle = '#222'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#222'; g.beginPath(); g.moveTo(22, 7); g.lineTo(12, 22); g.lineTo(19, 22); g.lineTo(16, 33); g.lineTo(28, 17); g.lineTo(21, 17); g.closePath(); g.fill();
    });
    map.addSource('flair', { type: 'geojson', data: window.PLAN_FLAIR, maxzoom: 16, buffer: 32 });
    const L = (k) => ['==', ['get', 'layer'], k];
    add({ id: 'flair-mosaic', type: 'fill', source: 'flair', filter: L('mosaic'),
      paint: { 'fill-pattern': ['match', ['get', 'cover'], 'broadleaf', 'pat-broadleaf', 'orchard', 'pat-orchard', 'pat-meadow'], 'fill-opacity': 0.95 } }, below);
    add({ id: 'flair-walk-shadow', type: 'line', source: 'flair', filter: L('boardwalk'), minzoom: 12.5,
      paint: { 'line-color': '#000', 'line-opacity': 0.25, 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 13, 1, 18, 9], 'line-translate': [1.5, 2] } }, below);
    add({ id: 'flair-walk', type: 'line', source: 'flair', filter: L('boardwalk'), minzoom: 12.5,
      paint: { 'line-color': '#b07a45', 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 13, 0.8, 18, 8] } }, below);
    add({ id: 'flair-memory', type: 'line', source: 'buildings', minzoom: 14, filter: ['==', ['get', 'pm'], 4],
      paint: { 'line-color': '#f5efe2', 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 0.5, 18, 1.6], 'line-dasharray': [2, 1.5] } }, below);
    map.addSource('flair-posts', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    add({ id: 'flair-posts', type: 'fill-extrusion', source: 'flair-posts', minzoom: 15,
      paint: { 'fill-extrusion-color': '#8a5a2b', 'fill-extrusion-height': 1.5, 'fill-extrusion-opacity': 1 } });
    add({ id: 'flair-sensors', type: 'circle', source: 'flair', filter: L('sensor'),
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 2, 16, 5], 'circle-color': '#ff9100', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1, 'circle-opacity': 0.9 } });
    add({ id: 'flair-goats', type: 'symbol', source: 'flair', minzoom: 14.5, filter: ['all', L('mosaic'), ['==', ['get', 'cover'], 'meadow']],
      layout: { 'icon-image': 'ic-goat', 'icon-size': ['interpolate', ['linear'], ['zoom'], 14.5, 0.55, 18, 1], 'icon-allow-overlap': true, 'symbol-placement': 'point' } });
    // quake automation (Earthquake scenario, Today and Plan): metro / light rail, brake points, safe substations
    add({ id: 'flair-metro', type: 'line', source: 'flair', filter: L('metro'), paint: { 'line-color': '#d500f9', 'line-width': 3, 'line-opacity': 0.85 } });
    add({ id: 'flair-brakes', type: 'symbol', source: 'flair', filter: L('brake'),
      layout: { 'icon-image': 'ic-brake', 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.45, 15, 0.8], 'icon-allow-overlap': true } });
    add({ id: 'flair-power', type: 'symbol', source: 'plan', filter: ['==', ['get', 'layer'], 'substation'],
      layout: { 'icon-image': 'ic-power', 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.45, 15, 0.8], 'icon-allow-overlap': true } });
    // warning chain: route line and harbour glow
    map.addSource('flair-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    add({ id: 'flair-route-casing', type: 'line', source: 'flair-route', filter: ['==', ['geometry-type'], 'LineString'],
      layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 11, 'line-opacity': 0.9 } });
    add({ id: 'flair-route', type: 'line', source: 'flair-route', filter: ['==', ['geometry-type'], 'LineString'],
      layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ff6d00', 'line-width': 6 } });
    add({ id: 'flair-glow', type: 'circle', source: 'flair-route', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': ['get', 'r'], 'circle-color': ['get', 'c'], 'circle-opacity': ['get', 'o'], 'circle-blur': 0.4, 'circle-stroke-color': '#fff', 'circle-stroke-width': ['get', 'sw'] } });
    for (const l of ['flair-mosaic', 'flair-walk', 'flair-sensors', 'flair-memory', 'flair-posts']) {
      map.on('click', l, (e) => { if (!hitSolid(e)) flairPopup(l, e.lngLat); });
      map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
    }
    map.on('moveend', posts);
  }
  // memory posts at the corners of removed marsh buildings: only near the camera (zoom >= 15), at most 6,000 posts
  let postsKey = '';
  function posts() {
    if (!map.getSource('flair-posts')) return;
    const on = mode === 'plan' && smartOn.has('nature') && map.getZoom() >= 15;
    const b = map.getBounds(), key = on ? [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((v) => v.toFixed(4)).join() : '';
    if (key === postsKey) return; postsKey = key;
    const feats = [];
    if (on) {
      const w = b.getWest(), e = b.getEast(), s = b.getSouth(), n = b.getNorth(), d = 0.0000035, dx = d / Math.cos(b.getCenter().lat * Math.PI / 180);
      for (const f of buildings.features) {
        if (f.properties.pm !== 4) continue;
        const g = f.geometry, r = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0];
        const [x0, y0] = r[0]; if (x0 < w || x0 > e || y0 < s || y0 > n) continue;
        const m = r.length - 1, step = Math.max(1, Math.ceil(m / 8));
        for (let k = 0; k < m; k += step) {
          const [x, y] = r[k];
          feats.push({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[x - dx, y - d], [x + dx, y - d], [x + dx, y + d], [x - dx, y + d], [x - dx, y - d]]] } });
        }
        if (feats.length > 6000) break;
      }
    }
    map.getSource('flair-posts').setData({ type: 'FeatureCollection', features: feats });
  }
  function flairPopup(l, lngLat) {
    let html = '';
    if (l === 'flair-mosaic') {
      const c = FM.mosaic_cells;
      html = `<b>Fire-edge mosaic</b><table><tr><td>Area (km²)</td><td><b>${FM.fire_edge_km2}</b></td></tr><tr><td>New nature (ha)</td><td><b>${fmt(FM.fire_edge_ha_new_nature)}</b></td></tr>` +
        `<tr><td>100 m cells: broadleaf / orchard / grazed meadow</td><td><b>${fmt(c.broadleaf)} / ${fmt(c.orchard)} / ${fmt(c.meadow)}</b></td></tr></table>` +
        `<div class="plan-note">Broadleaf trees hold more moisture and burn less readily than conifers (${link(SRC.gmf)}). Grazed fields work as fire breaks (${link(SRC.ifas)}). No clearing: the zone stays green. ` +
        `The wildfire zone stays fixed, so the mosaic does not lower the scored number. Area: data/konzept_zahlen.json. Which cover goes where is fixed per 300 m patch (drawing only).</div>`;
    } else if (l === 'flair-walk' || l === 'flair-memory' || l === 'flair-posts') {
      html = `<b>Boardwalks and memory posts</b><table><tr><td>Old streets in the marsh, now boardwalks (km)</td><td><b>${fmt(FM.boardwalk_km)}</b></td></tr>` +
        `<tr><td>Removed buildings traced by posts</td><td><b>${fmt(FM.memory_buildings)}</b></td></tr></table>` +
        `<div class="plan-note">The old streets become boardwalks; posts trace the blocks that once stood here. The city remembers where it moved from. ` +
        `Length: data/konzept_zahlen.json (roads_f8fece2d.geojson, export_features 1edff7e1ba091604). Buildings: data/buildings.js with their centre in the tidal marsh. Post height 1.5 m is a drawing only.</div>`;
    } else if (l === 'flair-sensors') {
      html = `<b>Sensor (concept)</b><div class="plan-note">${fmt(FM.warn.sensors)} sensors on a 500 m grid (${fmt(FM.warn.sensors_marsh)} in the marsh, the rest on the slopes). Concept: no sensor network is modelled; the grid spacing is our drawing choice. Press "Play warning chain".</div>`;
    }
    if (html) new maplibregl.Popup({ maxWidth: '340px' }).setLngLat(lngLat).setHTML(html).addTo(map);
  }

  // --- warning chain: sensors pulse -> alert card -> route to the nearest safe harbour -> harbour lights up (~10 s) ---
  let warnRun = 0;
  function warnCard(html) {
    let el = document.getElementById('warn-card');
    if (!el) {
      el = document.createElement('div'); el.id = 'warn-card';
      el.style.cssText = 'position:absolute;right:24px;top:90px;z-index:30;width:250px;padding:14px 16px;border-radius:22px;background:#14161c;color:#fff;' +
        'border:6px solid #2a2d36;box-shadow:0 10px 40px rgba(0,0,0,.45);font:14px/1.4 system-ui,sans-serif;transition:opacity .4s,transform .4s;opacity:0;transform:translateY(-10px)';
      document.body.appendChild(el);
    }
    el.innerHTML = html; requestAnimationFrame(() => { el.style.opacity = html ? 1 : 0; el.style.transform = html ? 'none' : 'translateY(-10px)'; });
  }
  window.playWarningChain = () => {
    if (!ready || !FM) return;
    const W = FM.warn, me = ++warnRun;
    if (mode !== 'plan') setMode('plan');
    smartOn.add('warn'); const cb = document.getElementById('s-warn'); if (cb) { cb.checked = true; cb.closest('.row').classList.add('on'); }
    layerVis(); for (const l of ['flair-route-casing', 'flair-route', 'flair-glow']) vis(l, true);
    map.flyTo({ center: [(W.from[0] + W.to[0]) / 2, (W.from[1] + W.to[1]) / 2], zoom: 15.4, pitch: 55, bearing: map.getBearing() + 15, duration: 1800 });
    const src = map.getSource('flair-route'), t0 = performance.now(), T = 10000;
    const pt = (c, r, col, o, sw = 0) => ({ type: 'Feature', properties: { r, c: col, o, sw }, geometry: { type: 'Point', coordinates: c } });
    let shown = false;
    const frame = (now) => {
      if (me !== warnRun) return;
      const t = (now - t0) / T, feats = [];
      // 0-25 %: the marsh sensors pulse
      const pulse = 0.5 + 0.5 * Math.sin(now / 140);
      map.setPaintProperty('flair-sensors', 'circle-radius', t < 0.3 ? 4 + 6 * pulse : ['interpolate', ['linear'], ['zoom'], 11, 2, 16, 5]);
      if (t < 0.3) feats.push(pt(W.from, 10 + 16 * pulse, '#ff9100', 0.35));
      // 25 %: the alert card appears (own design, not an official alert)
      if (t >= 0.25 && !shown) {
        shown = true;
        warnCard(`<div style="font-size:11px;letter-spacing:.12em;opacity:.7">RSI CITY ALERT · CONCEPT</div>` +
          `<div style="font-weight:700;font-size:16px;margin:6px 0">Water rising at the shore sensors</div>` +
          `<div>Go to: <b>Safe harbour #${W.harbour_no}</b>, ${fmt(W.dist_m)} m</div>` +
          `<div style="font-size:11px;opacity:.6;margin-top:8px">Distance: ${esc(W.measure)}. Example start: the marsh cell with the most residents today (${fmt(W.from_residents_today)}).</div>`);
      }
      // 40-80 %: the route grows from the example place to the harbour
      const g = Math.max(0, Math.min(1, (t - 0.4) / 0.4));
      if (g > 0) {
        const c = [W.from[0] + (W.to[0] - W.from[0]) * g, W.from[1] + (W.to[1] - W.from[1]) * g];
        feats.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [W.from, c] } }, pt(c, 7, '#ffffff', 1, 2));
      }
      feats.push(pt(W.from, 6, '#ff9100', 1, 2));
      // 80-100 %: the harbour lights up
      if (t >= 0.8) feats.push(pt(W.to, 12 + 22 * (0.5 + 0.5 * Math.sin(now / 160)), '#00e676', 0.55, 0), pt(W.to, 8, '#00e676', 1, 2));
      src.setData({ type: 'FeatureCollection', features: feats });
      if (t < 1) return requestAnimationFrame(frame);
      new maplibregl.Popup({ maxWidth: '360px' }).setLngLat(W.to).setHTML(`<b>Warning chain (concept)</b>` +
        `<table><tr><td>Safe harbour</td><td><b>#${W.harbour_no}</b> (${fmt(W.harbour_footprint_m2)} m²)</td></tr><tr><td>Distance (straight line)</td><td><b>${fmt(W.dist_m)} m</b></td></tr></table>` +
        `<div class="plan-note">The 2021 Ahr valley flood: warnings existed, but 29 % of the people surveyed in Rhineland-Palatinate (35 % in North Rhine-Westphalia) said they got none (${link(SRC.thieken)}). ` +
        `The gap was the last mile. Every alert here comes with a destination.</div>`).addTo(map);
      setTimeout(() => { if (me === warnRun) { warnCard(''); src.setData({ type: 'FeatureCollection', features: [pt(W.from, 6, '#ff9100', 1, 2), { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [W.from, W.to] } }, pt(W.to, 8, '#00e676', 1, 2)] }); } }, 4000);
    };
    requestAnimationFrame(frame);
  };
  if (FM) {
    const b = document.createElement('button'); b.id = 'warn-play'; b.textContent = '▶ Play warning chain';
    b.style.cssText = 'width:100%;margin:8px 0 2px;padding:9px;border-radius:8px;border:1px solid #ff9100;background:rgba(255,145,0,.12);color:inherit;font-weight:700;cursor:pointer';
    b.onclick = () => window.playWarningChain();
    document.getElementById('smart').after(b);
  }

  // --- quake automation: shown while the Earthquake + liquefaction scenario plays (live.js sends twin:scenario) ---
  function quakeAuto(on) {
    if (!map.getLayer('flair-brakes')) return;
    for (const l of ['flair-metro', 'flair-brakes', 'flair-power']) vis(l, on);
    let el = document.getElementById('quake-auto');
    if (!el) {
      el = document.createElement('div'); el.id = 'quake-auto';
      el.style.cssText = 'position:absolute;left:50%;top:70px;transform:translateX(-50%);z-index:30;max-width:560px;padding:12px 18px;border-radius:12px;' +
        'background:rgba(20,10,30,.88);color:#fff;border:1px solid #d500f9;font:14px/1.45 system-ui,sans-serif;box-shadow:0 6px 30px rgba(0,0,0,.4);transition:opacity .4s';
      el.innerHTML = `<div style="font-weight:800;font-size:17px;color:#ea80fc">Early warning → valves close, trains brake</div>` +
        `<div>Seconds are too short to evacuate, long enough for machines: valves shut, trains brake. After 1906 most of the damage came from fire.</div>` +
        `<div style="font-size:11px;opacity:.75;margin-top:6px">In San Francisco only about 8 s of warning are possible before very strong shaking (${link(SRC.eew8)}). ` +
        `Alerts can trigger automatic actions such as slowing trains and closing valves (${link(SRC.shake)}). BART trains slow automatically to 27 mph (${link(SRC.bart)}). ` +
        `1906: $400 million damage from earthquake and fire, $80 million from the earthquake alone (${link(SRC.usgs1906)}). ` +
        `Icons: ${fmt(FM.brake_icons)} points every 1 km on metro and light rail (railways_e44ba23d.geojson), ${fmt(FM.safe_substations)} substations on safe ground.</div>`;
      document.body.appendChild(el);
    }
    el.style.display = on ? '' : 'none';
  }
  window.addEventListener('twin:scenario', (e) => quakeAuto(e.detail.key === 'q' && e.detail.phase === 'start'));
  // ======================= Highlights: fly to a place, switch the view on, show a card =======================
  // Camera points as in MORGEN.md; every number on a card comes from data/plan.js (PLAN_META.key, PLAN_FLAIR_META, features).
  if (KEY) {
    const css2 = document.createElement('style');
    css2.textContent = `#hl-box { margin: 8px 0 6px; } #hl-box h2 { margin-bottom: 6px; }
      #hl-box .hl { display: inline-block; margin: 0 6px 6px 0; padding: 6px 10px; border-radius: 999px; border: 1px solid rgba(128,128,128,.35);
        background: rgba(128,128,128,.08); color: inherit; font: 600 12px system-ui, sans-serif; cursor: pointer; }
      #hl-box .hl:hover { border-color: #00c853; }
      #hl-card { position: absolute; left: 50%; bottom: 34px; transform: translateX(-50%); z-index: 25; max-width: 560px; padding: 14px 18px 12px; border-radius: 14px;
        background: rgba(12,16,26,.9); color: #fff; font: 14px/1.45 system-ui, sans-serif; box-shadow: 0 8px 30px rgba(0,0,0,.35); display: none; }
      #hl-card b.t { display: block; font-size: 16px; margin-bottom: 4px; } #hl-card .n { color: #69f0ae; font-weight: 700; }
      #hl-card small { display: block; opacity: .6; margin-top: 6px; font-size: 11px; } #hl-card .x { position: absolute; right: 10px; top: 6px; cursor: pointer; opacity: .7; }
      #hl-card ul { margin: 4px 0 0 18px; padding: 0; }`;
    document.head.appendChild(css2);
    const FM2 = window.PLAN_FLAIR_META || {}, CBM = (window.PLAN_HEIGHT && window.PLAN_HEIGHT.cool_blocks) || {}, SH = CBM.showcases || [];
    const solarF = window.PLAN.features.find((f) => f.properties.layer === 'solar'), solarP = solarF ? solarF.properties : {};
    const T0 = (window.PLAN.features.find((f) => f.properties.layer === 'wind') || {}).geometry;
    const tc = T0 ? T0.coordinates[0][0] : [-122.5046, 37.788];
    const n = (v) => `<span class="n">${v}</span>`;
    const cool = 'Cool Blocks: perimeter blocks of 5 storeys around green courtyards (model: Barcelona superblocks). Towers stay. Illustrative massing; scored numbers come from the submitted shapes.';
    const HL = [];
    SH.forEach((c, i) => HL.push({ id: 'cool' + i, label: 'Cool Blocks ' + ['Mission', 'SoMa', 'Sunset'][i], cam: { center: [c.lon, c.lat], zoom: 16.3, pitch: 58, bearing: 25 },
      title: 'Cool Blocks · ' + ['Mission', 'SoMa', 'Sunset'][i], text: `${cool} ${n(pc(KEY.rail_800m_plan))} of residents live within a 10-minute walk of rail.`, src: `call log ${KEY.log.rail}, ${KEY.log.walk_wording}; docs/06` }));
    HL.push({ id: 'solar', label: 'Solar marsh', on: ['energy', 'nature'], cam: { center: [-122.3880, 37.7252], zoom: 17.4, pitch: 66, bearing: 80 },
      title: 'Solar marsh, boardwalks and memory posts', text: `Panels on posts with their lower edge at ${solarP.panel_low_m} m, above the 2.83 m worst-case water: ${n(solarP.MW + ' MW')}, ${n(solarP.GWh_per_year + ' GWh/yr')}. The old streets in the marsh become ${n(fmt(FM2.boardwalk_km) + ' km')} of boardwalks.`, src: 'call log L137-L138, L283, L272' });
    HL.push({ id: 'wind', label: 'Windmill Gate', on: ['energy'], cam: { center: [tc[0] + 0.004, tc[1] - 0.004], zoom: 15.6, pitch: 72, bearing: -30 },
      title: 'Windmill Gate', text: `8 turbines where the wind blows strongest: mean ${n(KEY.wind_mean_w_m2 + ' W/m²')} at 100 m, ${n(KEY.wind_gwh + ' GWh/yr')}. On cleared land, with nobody living there.`, src: `call log ${KEY.log.wind}` });
    HL.push({ id: 'nature', label: 'Forest + fire-edge mosaic', on: ['nature'], cam: { center: [-122.4997, 37.7655], zoom: 15.0, pitch: 55, bearing: 20 },
      title: 'Forest canopy and fire-edge mosaic', text: `Slopes become forest, the fire edge a mosaic of broadleaf trees, orchards and grazed meadow: ${n(fmt(KEY.new_nature_ha) + ' ha')} of new nature, ${n(fmt(KEY.green_built_ha) + ' ha')} of green land built over.`, src: `call log ${KEY.log.nature}, ${KEY.log.green}` });
    HL.push({ id: 'warn', label: 'Warning chain', on: ['warn'], run: () => window.playWarningChain && window.playWarningChain(),
      title: 'Warning chain (concept)', text: `Every alert names a destination: ${n(pc(KEY.shelter_500m_plan))} of residents live within ${fmt(KEY.shelter_radius_m)} m of a safe harbour.`, src: `call log ${KEY.log.shelter}; docs/06` });
    HL.push({ id: 'towers', label: 'Downtown: towers stay', cam: { center: [-122.3985, 37.7905], zoom: 15.6, pitch: 65, bearing: -35 },
      title: 'Towers stay', text: 'No building gets lower and the streets stay free. New homes go up 5–6 storeys on today\'s footprints (illustrative massing; the scored numbers come from the saved shapes).', src: 'docs/06, call log L282' });
    HL.push({ id: 'live', label: 'Why it stays liveable', cam: { center: [-122.44, 37.762], zoom: 12.4, pitch: 50, bearing: -15 },
      title: 'Why RSI City stays liveable', text: `<ul><li>${n(pc(KEY.rail_800m_plan))} within a 10-minute walk of rail (today ${pc(KEY.rail_800m_today)})</li><li>${n(pc(KEY.shelter_500m_plan))} within ${fmt(KEY.shelter_radius_m)} m of a shelter; from cleared land, safe ground is a median ${n(fmt(KEY.escape_median_m) + ' m')} away</li><li>Cool Blocks with green courtyards (Barcelona superblocks)</li><li>${n(fmt(KEY.canopy_needed_ha) + ' ha')} of new tree canopy to reach 30 % in the new districts (assumption: 3-30-300)</li><li>${n(fmt(KEY.green_built_ha) + ' ha')} of green built over, ${n(fmt(KEY.new_nature_ha) + ' ha')} of new nature</li><li>Towers and streets stay; 5–6 storeys instead of high-rises, so streets stay bright (design choice)</li><li>Every warning comes with a destination</li></ul>`,
      src: `call log ${KEY.log.rail}, ${KEY.log.shelter}, ${KEY.log.escape}, ${KEY.log.canopy}, ${KEY.log.green}, ${KEY.log.nature}; README "Why RSI City stays liveable"` });
    const hb = document.createElement('div'); hb.id = 'hl-box';
    hb.innerHTML = '<h2>Highlights</h2>' + HL.map((h) => `<button class="hl" data-id="${h.id}">${esc(h.label)}</button>`).join('');
    stays.after(hb);
    const card = document.createElement('div'); card.id = 'hl-card'; document.body.appendChild(card);
    const showCard = (h) => { card.innerHTML = `<span class="x">✕</span><b class="t">${esc(h.title)}</b>${h.text}<small>${esc(h.src)}</small>`; card.style.display = 'block'; card.querySelector('.x').onclick = () => { card.style.display = 'none'; }; };
    hb.addEventListener('click', (e) => {
      const b = e.target.closest('.hl'); if (!b) return;
      const h = HL.find((x) => x.id === b.dataset.id); if (!h) return;
      document.querySelectorAll('.maplibregl-popup').forEach((e) => e.remove());
      if (h.id !== 'warn') { warnRun++; warnCard(''); if (map.getSource('flair-route')) map.getSource('flair-route').setData({ type: 'FeatureCollection', features: [] }); }
      if (mode !== 'plan') setMode('plan');
      for (const k of h.on || []) { smartOn.add(k); const cb = document.getElementById('s-' + k); if (cb) { cb.checked = true; cb.closest('.row').classList.add('on'); } }
      layerVis(); posts();
      if (h.run) h.run(); else if (h.cam) map.flyTo(Object.assign({ duration: 3500, essential: true, curve: 1.3 }, h.cam));
      showCard(h);
    });
  }
  window.planRefresh = refresh;
  window.markCleared = () => {}; // live.js calls this after a scenario; buildings are filtered by their plan role instead
  // the solar marsh shimmers in Plan view
  let t = 0;
  setInterval(() => {
    if (!ready || mode !== 'plan' || !smartOn.has('energy')) return;
    t += 0.25;
    map.setPaintProperty('plan-solar-panels', 'fill-extrusion-color', `hsl(${220 + 5 * Math.sin(t)}, 62%, ${32 + 6 * Math.sin(t * 1.3)}%)`);
    if (map.getLayer('plan-marsh-glint')) map.setPaintProperty('plan-marsh-glint', 'fill-opacity', 0.35 + 0.35 * Math.sin(t * 0.9));
  }, 250);
  if (map.loaded()) addLayers(); else map.on('load', addLayers);
})();
