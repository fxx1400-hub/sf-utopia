// RSI City – Live Twin: scenario playback with a live feed.
// Uses the globals of live.html (map, buildings, HZ, active, update, fmt, S, bitOf, animKey, plan, markCleared).
// Zones, building counts and totals are data. The ORDER in which buildings light up, the camera and the timing are
// illustrative only: PangeAI zones are static maps, not simulations of how an event unfolds.
(() => {
  'use strict';
  const DUR = 15000;                       // ms per scenario
  const FLASH_MS = 380;
  const STYLE = 'https://tiles.openfreemap.org/styles/positron';
  const CLOSE_ZOOM = 17.6, TRACK_MS = 2600;
  const hzOf = Object.fromEntries(HZ.map((h) => [h.key, h]));

  const SCN = [
    { key: 'q', name: 'Earthquake + liquefaction', icon: '≋', color: '#d500f9', order: 'wave', zoom: 12.4,
      lines: [
        [0.00, 'Scenario start: 475-year shaking on rock (GEM 2023, 10% chance in 50 years).', 'src'],
        [0.04, `Shaking ≥ 0.1 g covers the whole city: ${fmt(831816)} residents (check_city).`, 'warn'],
        [0.08, 'Liquefaction check: susceptibility class 4–5 where shaking ≥ 0.1 g.', ''],
        [0.10, 'Wave on screen is illustrative and starts at the map centre; no epicentre is modelled.', 'src'],
        [0.13, 'Early warning: in San Francisco only about 8 s before very strong shaking (USGS 2018). Too short to evacuate, long enough for machines.', 'warn'],
        [0.16, 'Automatic actions: trains slow (BART: automatically to 27 mph), valves close (USGS ShakeAlert). After 1906 most of the damage came from fire (USGS: $80 million of $400 million from the earthquake alone).', 'src'],
      ] },
    { key: 'l', name: 'Landslide', icon: '⛰', color: '#c6ff00', order: 'cells', zoom: 12.9,
      lines: [
        [0.00, 'Scenario start: NASA landslide susceptibility, moderate or higher (classes 3–5).', 'src'],
        [0.06, 'Source cells are 1 km wide, so whole blocks switch together.', ''],
        [0.10, 'Order in which cells light up is illustrative.', 'src'],
      ] },
    { key: 'w', name: 'Wildfire', icon: '🔥', color: '#ff6d00', order: 'spread', zoom: 13.6,
      lines: [
        [0.00, 'Scenario start: wildland–urban interface 2020 + burned area 2017–2024 (MODIS).', 'src'],
        [0.06, 'Spread starts at the densest wildfire cell (computed from the data).', ''],
        [0.10, 'Spread pattern and speed are illustrative, not a fire model.', 'src'],
      ] },
  ];

  // ---------- precompute per building ----------
  const F = buildings.features, N = F.length;
  const cx = new Float64Array(N), cy = new Float64Array(N);
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  F.forEach((f, i) => {
    const g = f.geometry, ring = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0];
    let x = 0, y = 0; const n = ring.length - 1 || 1;
    for (let k = 0; k < n; k++) { x += ring[k][0]; y += ring[k][1]; }
    cx[i] = x / n; cy[i] = y / n;
    minX = Math.min(minX, cx[i]); maxX = Math.max(maxX, cx[i]); minY = Math.min(minY, cy[i]); maxY = Math.max(maxY, cy[i]);
  });
  const center = [(minX + maxX) / 2, (minY + maxY) / 2];
  const KX = Math.cos(center[1] * Math.PI / 180);           // lon -> distance correction
  const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };

  function hotspot(idx) {                                   // densest ~400 m cell of these buildings
    const cell = 0.004, cnt = new Map();
    let best = null, bestN = 0;
    for (const i of idx) {
      const k = Math.floor(cx[i] / cell) + ':' + Math.floor(cy[i] / cell);
      const n = (cnt.get(k) || 0) + 1; cnt.set(k, n);
      if (n > bestN) { bestN = n; best = k; }
    }
    const [a, b] = best.split(':').map(Number);
    return { lngLat: [(a + 0.5) * cell, (b + 0.5) * cell], n: bestN };
  }

  for (const s of SCN) {
    const bit = bitOf[s.key];
    const idx = [];
    for (let i = 0; i < N; i++) if (window.BUILDINGS_PACKED.records[i][2] & bit) idx.push(i);
    s.hot = hotspot(idx);
    const o = new Float64Array(idx.length);
    if (s.order === 'wave' || s.order === 'spread') {
      const c = s.order === 'wave' ? center : s.hot.lngLat;
      let m = 0;
      idx.forEach((i, j) => { const dx = (cx[i] - c[0]) * KX, dy = cy[i] - c[1]; o[j] = Math.hypot(dx, dy); m = Math.max(m, o[j]); });
      idx.forEach((i, j) => { o[j] = o[j] / m + (s.order === 'spread' ? hash(i) * 0.05 : 0); });
      s.maxDeg = m;
    } else {
      idx.forEach((i, j) => {
        const k = Math.floor(cx[i] / 0.009) * 7919 + Math.floor(cy[i] / 0.009) * 104729;
        o[j] = hash(k) * 0.94 + hash(i) * 0.06;
      });
    }
    const order = idx.map((i, j) => j).sort((a, b) => o[a] - o[b]);
    s.list = order.map((j) => idx[j]);
    s.ord = order.map((j) => o[j]);
    const top = s.ord[s.ord.length - 1] || 1;
    s.ord = s.ord.map((v) => v / top);
    s.total = idx.length;                                   // equals BUILDING_STATS[key]
  }

  // ---------- scenario cards ----------
  const box = document.getElementById('scenarios');
  for (const s of SCN) {
    const h = hzOf[s.key];
    const b = document.createElement('button');
    b.className = 'scn'; b.id = 'scn-' + s.key; b.style.setProperty('--c', s.color);
    b.innerHTML = `<span class="ic">${s.icon}</span><span class="tx"><b>${s.name}</b>
      <small>${fmt(h.residents)} people · ${fmt(s.total)} buildings in zone</small></span><span class="pl">▶</span>`;
    b.onclick = () => { stopSequence(); play(s); };
    box.appendChild(b);
  }

  // ---------- feed DOM ----------
  const $ = (id) => document.getElementById(id);
  const feed = $('feed'), logEl = $('f-log'), spark = $('f-spark'), sctx = spark.getContext('2d');
  const clock = (ms) => { const s = Math.max(0, ms) / 1000; return `T+${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
  function log(ms, text, cls = '') {
    const li = document.createElement('li'); li.className = cls;
    li.innerHTML = `<time>${clock(ms).slice(2)}</time><span>${text}</span>`;
    logEl.prepend(li);
  }
  function drawSpark(samples, total, color, planHomes) {
    const W = spark.width, H = spark.height;
    sctx.clearRect(0, 0, W, H);
    sctx.strokeStyle = 'rgba(255,255,255,.08)'; sctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) { sctx.beginPath(); sctx.moveTo(0, H * k / 4); sctx.lineTo(W, H * k / 4); sctx.stroke(); }
    if (samples.length < 2) return;
    const X = (t) => t / DUR * W, Y = (n) => H - 4 - (n / total) * (H - 10);
    const g = sctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color + 'aa'); g.addColorStop(1, color + '00');
    sctx.beginPath(); sctx.moveTo(X(samples[0][0]), H);
    for (const [t, n] of samples) sctx.lineTo(X(t), Y(n));
    sctx.lineTo(X(samples[samples.length - 1][0]), H); sctx.closePath(); sctx.fillStyle = g; sctx.fill();
    sctx.beginPath(); samples.forEach(([t, n], k) => (k ? sctx.lineTo(X(t), Y(n)) : sctx.moveTo(X(t), Y(n))));
    if (planHomes === undefined) { sctx.strokeStyle = color; sctx.lineWidth = 3; sctx.shadowColor = color; sctx.shadowBlur = 10; sctx.stroke(); sctx.shadowBlur = 0; return; }
    sctx.strokeStyle = 'rgba(120,120,120,.75)'; sctx.lineWidth = 2; sctx.setLineDash([6, 5]); sctx.stroke(); sctx.setLineDash([]);
    const xe = X(samples[samples.length - 1][0]), yp = Math.min(Y(planHomes), H - 8);
    sctx.beginPath(); sctx.moveTo(X(samples[0][0]), yp); sctx.lineTo(xe, yp);
    sctx.strokeStyle = '#00a84f'; sctx.lineWidth = 4; sctx.shadowColor = '#00a84f'; sctx.shadowBlur = 10; sctx.stroke(); sctx.shadowBlur = 0;
  }

  // ---------- drone camera (second map, buildings near the hotspot only) ----------
  // Destruction effects are illustrative: earthquake = collapse + dust, wildfire = burn + flames + smoke,
  // landslide = slide away + dust. Which buildings are affected is data (zone flags); how it looks is not.
  // Speed: particles are drawn on a 2D canvas over the map (no GeoJSON updates per frame); sliding blocks
  // move with a layer-wide translate (no re-tiling); the drone renders at pixel ratio 1 without labels.
  let drone = null, droneReady = null, droneIds = new Set(), droneSpin = 0;
  let dq = [];                 // running destructions in the drone view
  let parts = [];              // particles: fire, smoke, dust (canvas)
  const SLOTS = 6;             // at most this many 1 km landslide cells get a slide layer
  let slideCells = new Map(), lastSub = null;
  const DUST = '#c9b89b', CHAR = '#2a2321', GROUND = '#e9e3d8';
  const num = (k) => ['coalesce', ['feature-state', k], 0];
  const fxCanvas = document.getElementById('drone-fx'), fx = fxCanvas.getContext('2d');
  function droneColor() {
    const keys = [...active].filter((k) => bitOf[k] !== undefined);
    const z = keys.length ? ['any', ...keys.map((k) => ['==', ['get', k], 1])] : false;
    const fl = ['boolean', ['feature-state', 'flash'], false], hit = ['boolean', ['feature-state', 'hit'], false];
    return ['case',
      ['>', num('gone'), 0], GROUND,
      ['>', num('burn'), 0], ['interpolate', ['linear'], num('burn'), 0, '#ffb020', 0.3, '#ff5a1f', 0.62, '#7a2e18', 1, CHAR],
      ['>', num('dust'), 0], ['interpolate', ['linear'], num('dust'), 0, RED, 1, DUST],
      fl, FLASH, hit, RED, ...(z ? [z, RED] : []), GREY];
  }
  function ensureDrone() {
    if (droneReady) return droneReady;
    drone = new maplibregl.Map({ container: 'drone', style: STYLE, interactive: false, attributionControl: false,
      center: center, zoom: CLOSE_ZOOM, pitch: 60, bearing: 0, fadeDuration: 0, pixelRatio: 1, antialias: false });
    droneReady = new Promise((res) => drone.on('load', () => {
      appleLook(drone);
      for (const l of drone.getStyle().layers) if (l.type === 'symbol') drone.setLayoutProperty(l.id, 'visibility', 'none');
      drone.setLight({ anchor: 'map', color: '#fff7ea', intensity: 0.55, position: [1.4, 135, 40] });
      const empty = { type: 'FeatureCollection', features: [] };
      drone.addSource('b', { type: 'geojson', data: empty, promoteId: 'id', buffer: 16 });
      drone.addLayer({ id: 'bf', type: 'fill', source: 'b', filter: ['!', ['has', 'h']], paint: { 'fill-color': FLAT } });
      drone.addLayer({ id: 'b3', type: 'fill-extrusion', source: 'b', filter: ['has', 'h'],
        paint: { 'fill-extrusion-color': GREY, 'fill-extrusion-height': ['*', ['get', 'h'], ['-', 1, num('down')]],
                 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': true } });
      res();
    }));
    let frame = 0;
    const spin = () => {
      if (feed.classList.contains('open') && drone) {
        if (!drone.isEasing()) drone.setBearing(drone.getBearing() + 0.05);   // slow, calm orbit
        const now = performance.now();
        if (dq.length && (frame++ & 1) === 0) droneFx(now);      // building states at ~30 Hz
        moveSlides(now);
        drawParticles(now);
      }
      droneSpin = requestAnimationFrame(spin);
    };
    spin();
    return droneReady;
  }
  async function droneTo(s) {
    await ensureDrone();
    const [hx, hy] = s.hot.lngLat, rx = 0.0055, ry = 0.0042;     // ~480 x 470 m around the hotspot
    const sub = [], subIdx = [];
    const inPlan = mode === 'plan' && plan;                     // Plan view: buildings on cleared land are gone
    for (let i = 0; i < N && sub.length < 4000; i++) if (Math.abs(cx[i] - hx) < rx && Math.abs(cy[i] - hy) < ry && !(inPlan && cleared[i])) { sub.push(F[i]); subIdx.push(i); }
    droneIds = new Set(sub.map((f) => f.properties.id));
    dq = []; parts = []; clearSlides();
    drone.removeFeatureState({ source: 'b' });
    drone.getSource('b').setData({ type: 'FeatureCollection', features: sub });
    lastSub = [s, subIdx];
    buildSlideCells(s, subIdx);
    drone.resize();
    // calm close-up of a few houses at the hotspot (closer for wildfire); the camera stays there for the whole scenario
    drone.jumpTo({ center: s.hot.lngLat, zoom: s.key === 'w' ? CLOSE_ZOOM + 0.7 : CLOSE_ZOOM + 0.3, pitch: 62 });
    refreshDronePaint();
    $('cam-pos').textContent = `${hy.toFixed(4)}°N ${Math.abs(hx).toFixed(4)}°W · hotspot ${fmt(s.hot.n)} bldg` + (inPlan ? ' today · plan view' : '');
  }
  function refreshDronePaint() {
    if (!drone || !drone.getLayer('b3')) return;
    const c = droneColor();
    drone.setPaintProperty('b3', 'fill-extrusion-color', c);
    drone.setPaintProperty('bf', 'fill-color', ['case', ...c.slice(1, -1), FLAT]);
  }

  // --- destruction in the drone view ---
  const DUR_FX = { q: 1500, w: 4200, l: 2400 };
  const M = 1 / 111320;                                         // metres -> degrees latitude
  function droneHit(i, kind, now) {
    if (!drone || !drone.getLayer('b3')) return;
    const c = drone.getCenter();
    const near = Math.abs(cx[i] - c.lng) < 0.003 && Math.abs(cy[i] - c.lat) < 0.0022;
    const id = F[i].properties.id;
    if (kind === 'l') {                                         // the whole 1 km block slides at once
      const cell = Math.floor(cx[i] / 0.009) * 13 + Math.floor(cy[i] / 0.009) * 7;
      if (!startSlide(cell, now)) drone.setFeatureState({ source: 'b', id }, { gone: 1, down: 0.98 });
      return;
    }
    if (!near || dq.length > 160) {                            // far from the camera: jump to the end look
      drone.setFeatureState({ source: 'b', id }, kind === 'w' ? { burn: 1, down: 0.5 } : kind === 'q' ? { dust: 1, down: 0.85 } : { gone: 1, down: 0.98 });
      return;
    }
    const d = { i, id, kind, t0: now + Math.random() * 250, h: F[i].properties.h || 4 };
    dq.push(d);
  }
  function spawn(k, i, h, extra) { parts.push(Object.assign({ k, x: cx[i], y: cy[i], h, t0: performance.now() }, extra)); }

  // slides: one layer per 1 km landslide cell in view, loaded when the scenario starts (hidden via feature-state).
  // When the first building of a cell is hit, the whole block slides at once with a layer-wide translate.
  function buildSlideCells(s, subIdx) {
    clearSlides();
    if (s.key !== 'l' || !drone) return;
    const groups = new Map();
    for (const i of subIdx) {
      if (!(window.BUILDINGS_PACKED.records[i][2] & bitOf.l)) continue;
      const cell = Math.floor(cx[i] / 0.009) * 13 + Math.floor(cy[i] / 0.009) * 7;
      if (!groups.has(cell)) groups.set(cell, []);
      groups.get(cell).push(i);
    }
    let k = 0;
    for (const [cell, list] of groups) {
      if (k >= SLOTS) break;
      const id = 'slc' + k;
      drone.addSource(id, { type: 'geojson', promoteId: 'id', buffer: 16, data: { type: 'FeatureCollection',
        features: list.map((i) => ({ type: 'Feature', properties: { id: F[i].properties.id, h: (F[i].properties.h || 4) * 0.9 }, geometry: F[i].geometry })) } });
      drone.addLayer({ id, type: 'fill-extrusion', source: id,
        paint: { 'fill-extrusion-color': '#a07a52', 'fill-extrusion-height': ['*', ['get', 'h'], num('show')], 'fill-extrusion-opacity': 1,
                 'fill-extrusion-vertical-gradient': true, 'fill-extrusion-translate-anchor': 'map', 'fill-extrusion-translate': [0, 0] } });
      slideCells.set(cell, { id, list, ang: hash(cell) * Math.PI * 2, t0: null });
      k++;
    }
  }
  function startSlide(cell, now) {
    const g = slideCells.get(cell);
    if (!g || g.t0 !== null) return !!g;
    g.t0 = now;
    for (const i of g.list) {
      const id = F[i].properties.id;
      drone.setFeatureState({ source: 'b', id }, { gone: 1, down: 0.98 });
      drone.setFeatureState({ source: g.id, id }, { show: 1 });
    }
    return true;
  }
  function moveSlides(now) {
    if (!slideCells.size || !drone) return;
    const mpp = 156543.03 * Math.cos(center[1] * Math.PI / 180) / Math.pow(2, drone.getZoom()); // metres per pixel
    for (const g of slideCells.values()) {
      if (g.t0 === null || g.done) continue;
      const v = Math.min(1, (now - g.t0) / DUR_FX.l), e = v * v, m = e * 70, px = m / mpp;   // up to ~70 m
      drone.setPaintProperty(g.id, 'fill-extrusion-translate', [Math.cos(g.ang) * px, -Math.sin(g.ang) * px]);
      if (v > 0.7) drone.setPaintProperty(g.id, 'fill-extrusion-opacity', Math.max(0, 1 - (v - 0.7) / 0.3));
      if (v < 0.9 && (!g.ns || now > g.ns)) {                  // dust trail behind the moving block
        g.ns = now + 160;
        for (let n = 0; n < 8; n++) {
          const i = g.list[Math.floor(Math.random() * g.list.length)];
          parts.push({ k: 'dust', x: cx[i] + Math.cos(g.ang) * m * M / KX, y: cy[i] + Math.sin(g.ang) * m * M, h: 1, t0: now,
            life: 1700, r0: 8, r1: 30, a0: 0.6, j: Math.random() * 2 });
        }
      }
      if (v >= 1) { g.done = true; drone.setLayoutProperty(g.id, 'visibility', 'none'); }
    }
  }
  function clearSlides() {
    if (drone) for (const g of slideCells.values()) { if (drone.getLayer(g.id)) drone.removeLayer(g.id); if (drone.getSource(g.id)) drone.removeSource(g.id); }
    slideCells = new Map();
  }

  function droneFx(now) {
    if (!drone || !drone.getLayer('b3')) return;
    const keep = [];
    for (const d of dq) {
      const u = (now - d.t0) / DUR_FX[d.kind];
      if (u < 0) { keep.push(d); continue; }
      const v = Math.min(1, u);
      if (d.kind === 'q') {                                     // collapse
        const fall = v < 0.25 ? 0 : Math.min(1, ((v - 0.25) / 0.75) ** 2);
        drone.setFeatureState({ source: 'b', id: d.id }, { dust: v, down: fall * 0.85 });
        if (!d.puff && v > 0.3) { d.puff = 1; for (let n = 0; n < 3; n++) spawn('dust', d.i, d.h * 0.3, { life: 3000, r0: 10 + d.h * 0.4, r1: 38 + d.h * 1.1, a0: 0.9, j: n }); }
      } else if (d.kind === 'w') {                              // burn
        drone.setFeatureState({ source: 'b', id: d.id }, { burn: v, down: Math.max(0, (v - 0.55) / 0.45) * 0.5 });
        d.ns = d.ns || 0;
        if (v < 0.85 && now > d.ns) { d.ns = now + 240 + Math.random() * 160;
          spawn('fire', d.i, d.h, { life: 650, r0: 6 + d.h * 0.2, r1: 2, a0: 1, j: Math.random() });
          if (Math.random() < 0.55) spawn('smoke', d.i, d.h, { life: 3200, r0: 6 + d.h * 0.15, r1: 32 + d.h * 0.5, a0: 0.5, j: Math.random() });
        }
      }
      if (u < 1.05) keep.push(d);
    }
    dq = keep;
  }

  // particles on a 2D canvas, projected with the drone camera
  function drawParticles(now) {
    const W = fxCanvas.clientWidth, H = fxCanvas.clientHeight;
    if (fxCanvas.width !== W || fxCanvas.height !== H) { fxCanvas.width = W; fxCanvas.height = H; }
    fx.clearRect(0, 0, W, H);
    if (!parts.length || !drone) return;
    parts = parts.filter((p) => now - p.t0 < p.life).slice(-500);
    const mpp = 156543.03 * Math.cos(center[1] * Math.PI / 180) / Math.pow(2, drone.getZoom());
    const lift = Math.sin(drone.getPitch() * Math.PI / 180) / mpp;   // screen px per metre of height
    const zs = Math.pow(2, drone.getZoom() - 17);
    // smoke and dust first (normal blending), fire on top (additive)
    for (const pass of ['soft', 'fire']) {
      fx.globalCompositeOperation = pass === 'fire' ? 'lighter' : 'source-over';
      for (const p of parts) {
        if ((p.k === 'fire') !== (pass === 'fire')) continue;
        const a = (now - p.t0) / p.life;
        const s = drone.project([p.x, p.y]);
        let y = s.y - p.h * 1.0 * lift, x = s.x;
        if (p.k === 'smoke') { y -= a * 120 * zs; x += Math.sin(p.j * 6 + a * 3) * 10 * zs + a * 18 * zs; }
        if (p.k === 'fire') { y -= a * 14 * zs; x += Math.sin(now / 55 + p.j * 9) * 2.5; }
        if (p.k === 'dust') { x += (p.j - 1) * 22 * a * zs; y -= a * 10 * zs; }
        const r = Math.max(1, (p.r0 + (p.r1 - p.r0) * a) * zs);
        if (x < -r || y < -r || x > W + r || y > H + r) continue;
        const al = p.k === 'fire' ? p.a0 * (1 - a) * (0.75 + 0.25 * Math.random()) : p.a0 * (1 - a) * Math.min(1, a * 4 + 0.2);
        const g = fx.createRadialGradient(x, y, 0, x, y, r);
        if (p.k === 'fire') {
          g.addColorStop(0, `rgba(255,245,200,${al})`); g.addColorStop(0.35, `rgba(255,170,40,${al * 0.8})`); g.addColorStop(1, 'rgba(255,60,0,0)');
        } else if (p.k === 'smoke') {
          const c = Math.round(60 + 80 * a);
          g.addColorStop(0, `rgba(${c},${c - 4},${c - 8},${al})`); g.addColorStop(1, `rgba(${c},${c},${c},0)`);
        } else {
          g.addColorStop(0, `rgba(201,184,155,${al})`); g.addColorStop(1, 'rgba(201,184,155,0)');
        }
        fx.fillStyle = g; fx.beginPath(); fx.arc(x, y, r, 0, Math.PI * 2); fx.fill();
      }
    }
    fx.globalCompositeOperation = 'source-over';
  }

  // ---------- effects on the main map ----------
  function ensureFx() {
    if (map.getSource('fx-rings')) return;
    map.addSource('fx-rings', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'fx-rings-glow', type: 'line', source: 'fx-rings',
      paint: { 'line-color': '#e040fb', 'line-width': 14, 'line-blur': 12, 'line-opacity': ['get', 'a'] } });
    map.addLayer({ id: 'fx-rings', type: 'line', source: 'fx-rings',
      paint: { 'line-color': '#f3b6ff', 'line-width': 1.6, 'line-opacity': ['get', 'a'] } });
    map.addSource('fx-fire', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'fx-fire', type: 'heatmap', source: 'fx-fire',
      paint: { 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 11, 6, 15, 26], 'heatmap-intensity': 0.9, 'heatmap-opacity': 0.85,
        'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.15, 'rgba(255,60,0,.35)',
          0.45, 'rgba(255,110,0,.75)', 0.75, 'rgba(255,190,40,.9)', 1, 'rgba(255,250,210,1)'] } });
  }
  function ring(c, r, a) {
    const pts = [];
    for (let k = 0; k <= 72; k++) { const t = k / 72 * 2 * Math.PI; pts.push([c[0] + Math.cos(t) * r / KX, c[1] + Math.sin(t) * r]); }
    return { type: 'Feature', properties: { a }, geometry: { type: 'LineString', coordinates: pts } };
  }
  const clearFx = () => {
    if (!map.getSource('fx-rings')) return;
    map.getSource('fx-rings').setData({ type: 'FeatureCollection', features: [] });
    map.getSource('fx-fire').setData({ type: 'FeatureCollection', features: [] });
    document.body.classList.remove('shake');
  };

  // ---------- playback ----------
  // Plan view: the KPI cards compare plan and status quo. Homes: plan districts (the saved home shapes) whose cell has a
  // share in the zone (their `zones` property; 0 for every scored zone) vs all zone buildings today (own count).
  // District buildings are judged by their cell, the scored shape, as in the Plan view's colours (plan-layer.js);
  // the zone test at one point per building can fall into the neighbouring zone cell at a cell edge.
  // Old buildings outside every plan shape (plan role 0, nobody lives there) are still hit and shown red.
  // People and footprint: PLAN_BALANCE (read_sites on the final ref) vs check_city.
  // Plan view: two rows. Row 1 = status quo (today), exactly as in Today view; row 2 = the plan (a second card, Plan view only).
  const kLab = (id) => $(id).parentElement.querySelector('label');
  const KDEF = { 'k-bld': ['Buildings hit', 'Today · buildings hit'], 'k-res': ['People in zone today', 'Today · people in zone'],
    'k-m2': ['Footprint m² today', 'Today · footprint m²'] };
  function planCard() {
    let c = $('kpis-plan');
    if (!c) {
      const first = document.querySelector('.card.kpis');
      c = first.cloneNode(true); c.id = 'kpis-plan';
      c.querySelectorAll('[id]').forEach((e) => { e.id = 'p' + e.id; });  // pk-bld, pk-bld-of, pk-res, pk-m2
      c.style.borderColor = 'rgba(0,168,79,.55)';
      first.after(c);
      const L = c.querySelectorAll('label');
      L[0].textContent = 'Plan · homes hit'; L[1].textContent = 'Plan · people in zone'; L[2].textContent = 'Plan · footprint m²';
      c.querySelectorAll('small')[1].textContent = 'read_sites'; c.querySelectorAll('small')[2].textContent = 'read_sites';
      c.querySelectorAll('b').forEach((b) => { b.style.color = '#00a84f'; });
    }
    return c;
  }
  function kpiMode(st) {
    for (const id in KDEF) kLab(id).textContent = KDEF[id][st.P ? 1 : 0];
    for (const id of ['k-res', 'k-m2']) $(id).parentElement.querySelector('small').textContent = 'check_city';
    const c = planCard(); c.style.display = st.P ? '' : 'none';
    if (st.P) {
      $('pk-bld').textContent = fmt(st.homes); $('pk-bld-of').textContent = `of ${fmt(st.nDist)} home districts`;
      for (const id of ['pk-res', 'pk-m2']) { $(id).textContent = '—'; $(id).classList.remove('reveal'); $(id).parentElement.querySelector('small').textContent = 'read_sites'; }
    }
  }
  function kpiFinal(st) {
    const h = hzOf[st.s.key], b = st.B;
    $('k-bld').textContent = fmt(st.s.total);
    $('k-res').textContent = fmt(h.residents); $('k-m2').textContent = fmt(h.built);
    if (st.P && b) {
      $('pk-res').textContent = fmt(b.residents); $('pk-m2').textContent = fmt(b.built_m2);
      $('pk-res').classList.add('reveal'); $('pk-m2').classList.add('reveal');
    }
  }

  // Plan view: a note on the drone picture and in the log that nobody lives in the zone any more (PLAN_BALANCE residents = 0)
  function planNote(st) {
    let el = $('cam-plan');
    const empty = st.P && st.B && st.B.residents === 0;
    if (!empty) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'cam-plan';
      el.style.cssText = 'position:absolute;left:50%;top:27%;transform:translateX(-50%);z-index:3;display:block;width:max-content;max-width:86%;padding:8px 14px;border-radius:10px;' +
        'background:rgba(0,150,70,.88);color:#fff;font:700 13px system-ui,sans-serif;text-align:center;line-height:1.35;box-shadow:0 2px 14px rgba(0,0,0,.35);pointer-events:none';
      document.querySelector('.cam-ui').appendChild(el);
    }
    el.innerHTML = `<div>PLAN · nobody lives here any more<div style="font-weight:500;font-size:11px;opacity:.9;margin-top:2px">0 residents in the ${st.s.name.toLowerCase()} zone (today ${fmt(hzOf[st.s.key].residents)}); old buildings left here are empty</div></div>`;
    el.style.display = '';
  }

  let cur = null;          // running scenario state
  let seq = null;          // running sequence

  function setStatus(t) { $('status').textContent = t; }

  function play(s) {
    if (!map.getSource('buildings')) return Promise.resolve();
    if (cur) finish(true);
    ensureFx();
    return new Promise((resolve) => {
      const P = !!(mode === 'plan' && plan), B = (window.PLAN_BALANCE || {})[s.key];
      const dist = P ? window.PLAN.features.filter((f) => f.properties.layer === 'district') : [];
      const homes = dist.filter((f) => (f.properties.zones || []).includes(s.key)).length;
      let pTotal = s.total; if (P) { pTotal = 0; for (const i of s.list) if (F[i].properties.pm === 0) pTotal++; }
      const st = { s, P, B, pTotal, homes, nDist: dist.length, pHit: 0, t0: performance.now(), ptr: 0, flashes: [], samples: [[0, 0]], lineIdx: 0, ms: [0.25, 0.5, 0.75], fire: [], tick: 0, resolve, raf: 0 };
      cur = st;
      animKey = s.key; active.delete(s.key);
      update(); setStatus('SCENARIO · ' + s.name.toUpperCase());
      document.body.classList.add('playing');
      document.querySelectorAll('.scn').forEach((b) => b.classList.toggle('playing', b.id === 'scn-' + s.key));
      window.dispatchEvent(new CustomEvent('twin:scenario', { detail: { key: s.key, phase: 'start' } })); // plan-layer.js: quake automation

      // feed
      feed.style.setProperty('--fc', s.color);
      $('f-title').textContent = s.name;
      kpiMode(st); planNote(st);
      document.querySelector('.card.spark label').innerHTML = P ? 'Over playback: <b style="color:#00a84f">plan · homes hit</b> vs <span style="opacity:.7">status quo today · buildings hit (dashed)</span>' : 'Buildings hit over playback';
      $('k-bld').textContent = '0'; $('k-bld-of').textContent = 'of ' + fmt(s.total);
      for (const id of ['k-res', 'k-m2']) { $(id).textContent = '—'; $(id).classList.remove('reveal'); }
      logEl.innerHTML = '';
      if (P && B && B.residents === 0) log(0, `Plan view: nobody lives in this zone any more (0 residents, read_sites on the final ref; today ${fmt(hzOf[s.key].residents)}).`, 'ok');
      feed.classList.add('open');
      droneTo(s);
      const h = hzOf[s.key];
      const items = [`${s.name.toUpperCase()}`, `${fmt(s.total)} buildings in the zone (own count)`,
        `${fmt(h.residents)} people in the zone (PangeAI check_city)`, `${fmt(h.built)} m² built footprint`,
        `hotspot: ${fmt(s.hot.n)} buildings in one ~400 m cell`, 'scenario playback of hazard maps, not real news'];
      if (P) items.splice(1, 0, `PLAN VS STATUS QUO: ${fmt(homes)} of ${fmt(dist.length)} home districts vs ${fmt(s.total)} buildings in the zone`,
        ...(B ? [`${fmt(B.residents)} vs ${fmt(h.residents)} people in the zone`] : []));
      const line = items.join('   ●   ') + '   ●   ';
      $('tick-text').textContent = line + line;
      $('breaking-text').textContent = P && B && B.residents === 0 ? `${s.name} · plan: nobody lives here any more` : s.name;
      const bk = $('breaking'); bk.classList.remove('show'); void bk.offsetWidth; bk.classList.add('show');

      // camera
      const target = s.order === 'wave' ? center : s.hot.lngLat;
      map.flyTo({ center: target, zoom: s.zoom, pitch: 62, bearing: map.getBearing() - 20, duration: 2200, essential: true });
      // no continuous rotation during playback: the main map then only redraws when buildings change
      map.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));

      st.raf = requestAnimationFrame(() => step(st));
    });
  }

  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function hitBuilding(i, now, st, flash) {
    if (st.P && F[i].properties.pm !== 0) return;          // Plan view: only old buildings outside every plan shape stand in the zone
    const id = F[i].properties.id;
    map.setFeatureState({ source: 'buildings', id }, flash ? { hit: true, flash: true } : { hit: true });
    if (drone && droneIds.has(id)) { drone.setFeatureState({ source: 'b', id }, flash ? { hit: true, flash: true } : { hit: true }); droneHit(i, st.s.key, now); st.lastDrone = i; }
    st.pHit++;
    if (flash) st.flashes.push([id, now]);
    if (st.s.key === 'w') st.fire.push(i);
  }

  function step(st) {
    if (cur !== st) return;
    const s = st.s, now = performance.now(), el = now - st.t0, t = Math.min(1, el / DUR);
    const p = t < 0.12 ? 0 : ease(Math.min(1, (t - 0.12) / 0.83));

    // hit buildings up to progress p (at most ~2500 per frame to keep frames smooth)
    // at the end of the playback time, everything left is hit at once so slow machines still finish on time
    let budget = t >= 1 ? Infinity : (now - (st.lastHit || 0) < 50 ? 0 : 6000);   // main map updates at ~20 Hz
    if (budget) st.lastHit = now;
    const big = s.total > 30000;
    while (st.ptr < s.total && (t >= 1 || s.ord[st.ptr] <= p) && budget-- > 0) {
      const i = s.list[st.ptr++];
      hitBuilding(i, now, st, t < 1 && (!big || hash(i * 31 + 7) < 0.35));
    }
    // un-flash
    while (st.flashes.length && now - st.flashes[0][1] > FLASH_MS) {
      const [id] = st.flashes.shift();
      map.setFeatureState({ source: 'buildings', id }, { flash: false });
      if (drone && droneIds.has(id)) drone.setFeatureState({ source: 'b', id }, { flash: false });
    }

    // effects
    st.tick++;
    if (s.key === 'q') {
      const R = s.maxDeg * 1.02, feats = [];
      for (const [d, a] of [[0, 0.9], [0.07, 0.5], [0.14, 0.25]]) if (p - d > 0 && p - d < 1) feats.push(ring(center, (p - d) * R, a * (1 - (p - d) * 0.6)));
      map.getSource('fx-rings').setData({ type: 'FeatureCollection', features: feats });
      const amp = t < 0.12 ? 0 : Math.max(0, 7 * (1 - (t - 0.12) / 0.5));
      document.body.classList.toggle('shake', amp > 0.4);
      document.querySelector('.cam').classList.toggle('quake', amp > 0.4);
      document.body.style.setProperty('--sx', amp.toFixed(1) + 'px');
    } else if (s.key === 'l') {
      if (map.getLayer('hz-l')) map.setPaintProperty('hz-l', 'raster-opacity', 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(el / 260)));
    } else if (s.key === 'w') {
      if (st.tick % 6 === 0) {
        map.getSource('fx-fire').setData({ type: 'FeatureCollection',
          features: st.fire.map((i) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [cx[i], cy[i]] } })) });
      }
      map.setPaintProperty('fx-fire', 'heatmap-intensity', 0.75 + 0.35 * Math.random());
    }

    // drone: no tracking; it holds the close-up of the hotspot set in droneTo (calm picture)

    // feed
    $('f-clock').textContent = clock(el); $('cam-clock').textContent = clock(el);
    $('f-bar').style.width = (t * 100).toFixed(1) + '%';
    $('k-bld').textContent = fmt(st.ptr);
    if (st.tick % 4 === 0) { st.samples.push([el, st.ptr]); drawSpark(st.samples, s.total, st.P ? '#9e9e9e' : s.color, st.P ? st.homes : undefined); }
    while (st.lineIdx < s.lines.length && s.lines[st.lineIdx][0] <= t) { const [, txt, c] = s.lines[st.lineIdx++]; log(el, txt, c); }
    while (st.ms.length && st.ptr >= st.ms[0] * s.total) {
      const pc = Math.round(st.ms.shift() * 100);
      log(el, st.P ? `${pc}% of the zone reached: ${fmt(st.ptr)} buildings hit today; in the plan ${fmt(st.homes)} homes, ${fmt(st.pHit)} empty old buildings.`
                   : `${pc}% of zone buildings lit: ${fmt(st.ptr)} of ${fmt(s.total)}.`, '');
    }
    if (t >= 1 && st.ptr >= s.total && !st.flashes.length) return complete(st);
    st.raf = requestAnimationFrame(() => step(st));
  }

  function complete(st) {
    const s = st.s, h = hzOf[s.key], el = performance.now() - st.t0;
    st.samples.push([Math.min(el, DUR), s.total]); drawSpark(st.samples, s.total, st.P ? '#9e9e9e' : s.color, st.P ? st.homes : undefined);
    kpiFinal(st);
    $('k-res').classList.add('reveal'); $('k-m2').classList.add('reveal');
    log(el, `Zone complete: ${fmt(s.total)} buildings with their centre in the zone (own count).`, 'warn');
    log(el, `${fmt(h.residents)} people and ${fmt(h.built)} m² built footprint in the zone (check_city, call_id ${CC}).`, 'warn');
    if (st.P) log(el, `Plan vs status quo: ${fmt(st.homes)} of ${fmt(st.nDist)} plan districts (homes) in the zone vs ${fmt(s.total)} buildings today. ` +
      `${fmt(st.pTotal)} old buildings outside every plan shape still stand in the zone (red); nobody lives in them` +
      (st.B ? `; ${fmt(st.B.residents)} vs ${fmt(h.residents)} people (read_sites on the final ref vs check_city).` : '.'), 'ok');
    log(el, `Hotspot cell (~400 m): ${fmt(s.hot.n)} zone buildings at ${s.hot.lngLat[1].toFixed(4)}°N ${Math.abs(s.hot.lngLat[0]).toFixed(4)}°W.`, 'ok');
    finish(false);
  }

  function finish(aborted) {
    const st = cur; if (!st) return;
    cancelAnimationFrame(st.raf);
    cur = null;
    animKey = null;
    window.dispatchEvent(new CustomEvent('twin:scenario', { detail: { key: st.s.key, phase: 'end' } }));
    active.add(st.s.key);
    map.removeFeatureState({ source: 'buildings' });
    if (plan) markCleared();
    if (map.getLayer('hz-l')) map.setPaintProperty('hz-l', 'raster-opacity', 0.3);
    for (const [id] of st.flashes) if (drone && droneIds.has(id)) drone.setFeatureState({ source: 'b', id }, { flash: false });
    document.querySelector('.cam').classList.remove('quake');
    clearFx(); map.stop(); map.setPixelRatio(window.devicePixelRatio || 1);
    document.body.classList.remove('playing');
    document.querySelectorAll('.scn').forEach((b) => b.classList.remove('playing'));
    update(); refreshDronePaint();
    $('f-bar').style.width = '100%';
    if (aborted) {
      const h = hzOf[st.s.key];
      kpiFinal(st);
      log(performance.now() - st.t0, `Skipped to the end: ${fmt(st.s.total)} buildings, ${fmt(h.residents)} people in the zone (check_city).`, 'warn');
    }
    st.resolve();
  }

  // preload the drone map once the buildings are drawn, so it is ready when the first scenario starts
  (function preload() {
    if (document.getElementById('bld-loading') || !map.getSource('buildings')) { setTimeout(preload, 500); return; }
    ensureDrone().then(() => { const s0 = SCN[0]; if (s0 && s0.hot) drone.jumpTo({ center: s0.hot.lngLat, zoom: CLOSE_ZOOM + 0.3, pitch: 62 }); });
  })();

  // test hook (used by the screenshot checks in ../tools)
  window.__twinDebug = { droneHit, getDrone: () => drone, cx, cy, F, droneIds: () => droneIds,
    reset: () => { dq = []; parts = []; if (drone) drone.removeFeatureState({ source: 'b' }); if (lastSub) buildSlideCells(...lastSub); } };

  // ---------- end card of the sequence: every hazard on (not the numbers of the last scenario) ----------
  // Today: buildings in at least one zone (own count, = twin/README "all switched on"); residents in cells touching a
  // scored zone (PLAN_GLANCE, L43; zones overlap, so per-hazard residents do not add up). Plan: home districts in any zone,
  // residents and m² in every scored zone (PLAN_BALANCE), old buildings outside every plan shape (nobody lives there).
  function worstCards() {
    const P = !!(mode === 'plan' && plan), keys = HZ.map((h) => h.key).filter((k) => bitOf[k] !== undefined);
    let m = 0; for (const k of keys) m |= bitOf[k];
    let nAll = 0, nOld = 0;
    flagsList.forEach((f, i) => { if (f & m) { nAll++; if (F[i].properties.pm === 0) nOld++; } });
    const g = (window.PLAN_GLANCE || []).find((r) => /cells touching a scored hazard zone/.test(r[0]));
    const cells = g ? g[1].split(' ')[0] : '—';
    const sm = (id) => $(id).parentElement.querySelector('small');
    for (const id of ['k-res', 'k-m2']) $(id).classList.add('reveal');
    $('k-bld').textContent = fmt(nAll); $('k-bld-of').textContent = 'in any zone';
    kLab('k-res').textContent = P ? 'Today · people' : 'People today';
    $('k-res').textContent = cells; sm('k-res').textContent = 'in hazard cells';
    kLab('k-m2').textContent = P ? 'Today · hazards on' : 'Hazards on';
    $('k-m2').textContent = `${HZ.filter((h) => active.has(h.key)).length} of ${HZ.length}`; sm('k-m2').textContent = 'at their worst';
    let line = `Every hazard on: today ${fmt(nAll)} buildings stand in at least one zone (own count) and ${cells} residents live in cells touching a scored zone.`;
    if (P) {
      const dist = window.PLAN.features.filter((f) => f.properties.layer === 'district');
      const homes = dist.filter((f) => keys.some((k) => (f.properties.zones || '').includes(k))).length;
      const Bb = window.PLAN_BALANCE || {}, sc = ['l', 'q', 'w', 'c', 'r'].filter((k) => Bb[k]);
      const res = sc.reduce((a, k) => a + Bb[k].residents, 0), m2 = sc.reduce((a, k) => a + Bb[k].built_m2, 0);
      $('pk-bld').textContent = fmt(homes); $('pk-bld-of').textContent = `of ${fmt(dist.length)} districts`;
      $('pk-res').textContent = fmt(res); $('pk-m2').textContent = fmt(m2);
      $('pk-res').parentElement.querySelector('small').textContent = `${sc.length} scored zones`;
      $('pk-m2').parentElement.querySelector('small').textContent = `${sc.length} scored zones`;
      line += ` Plan: ${fmt(homes)} of ${fmt(dist.length)} home districts in a zone, ${fmt(res)} people and ${fmt(m2)} m² in the ${sc.length} scored zones; ${fmt(nOld)} old buildings outside every plan shape stand in a zone, nobody lives in them.`;
      const note = $('cam-plan');
      if (note && res === 0) { note.innerHTML = `<div>PLAN · nobody lives in any scored zone<div style="font-weight:500;font-size:11px;opacity:.9;margin-top:2px">0 residents in all ${sc.length} scored zones (today ${cells} in cells touching one)</div></div>`; note.style.display = ''; }
    }
    log(DUR, line, 'ok');
  }

  // ---------- sequence: the three big worst cases, then every hazard ----------
  function stopSequence() { if (seq) seq.stop = true; }
  window.playSequence = async () => {
    stopSequence();
    const me = { stop: false }; seq = me;
    active.clear(); update();
    for (const s of SCN) {
      if (me.stop) return;
      await play(s);
      if (me.stop) return;
      await new Promise((r) => setTimeout(r, 1600));
    }
    if (me.stop) return;
    HZ.forEach((h) => active.add(h.key));
    update(); refreshDronePaint();
    $('f-title').textContent = 'Worst case: every hazard on';
    log(DUR, 'All six hazards switched on: river flood, storm tide + sea level 2100, heat, earthquake + liquefaction, landslide, wildfire.', 'warn');
    worstCards();
    map.flyTo({ center: [-122.435, 37.765], zoom: 12.6, pitch: 60, bearing: -20, duration: 2500 });
    seq = null;
  };

  $('f-skip').onclick = () => { stopSequence(); if (cur) finish(true); if (seq === null) { /* nothing */ } };
  $('f-close').onclick = () => { stopSequence(); if (cur) finish(true); feed.classList.remove('open'); };
  document.getElementById('reset').addEventListener('click', () => { stopSequence(); if (cur) finish(true); active.clear(); update(); refreshDronePaint(); });
  // keep the drone colours in step with the switches
  document.getElementById('toggles').addEventListener('change', () => setTimeout(refreshDronePaint, 0));
})();
