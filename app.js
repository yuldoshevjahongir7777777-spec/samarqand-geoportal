{
/* Samarqand viloyati geoportali — mijoz qismi (MapLibre GL JS) */
const T0 = performance.now();
const GP = window.GP = { t: {}, bytes: {}, loaded: {}, errors: [] };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (x, d = 0) => (x == null || isNaN(x)) ? '—' : Number(x).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d }).replace(',', ',');

const TUR = { meros: 'Tarixiy-madaniy meros', mehmonxona: 'Mehmonxona', ovqatlanish: 'Ovqatlanish joyi', axborot: 'Turistik axborot', ibodat: 'Ibodat joyi', maktab: 'Maktab', bogcha: 'Bog‘cha', shifoxona: 'Shifoxona', poliklinika: 'Poliklinika', dorixona: 'Dorixona', oliy: 'Oliy/o‘rta maxsus ta’lim', bank: 'Bank', bozor: 'Bozor', madaniyat: 'Teatr/kino' };
const LUC = { turar: ['#e7d9c4', 'Turar-joy hududlari'], qx: ['#dfe9b8', 'Qishloq xo‘jaligi yerlari'], bog: ['#b9d98c', 'Bog‘lar, uzumzorlar'], sanoat: ['#d7c6d9', 'Sanoat va tijorat'], qabriston: ['#c9d3c1', 'Qabristonlar'], orman: ['#9fc79a', 'O‘rmon, butazor'], yashil: ['#bfe3b0', 'Park va yashil hududlar'], suv: ['#a9d3ee', 'Suv obyektlari'], harbiy: ['#e6c7c7', 'Maxsus hududlar'] };
const IND = {
  zich: { t: 'Aholi zichligi, kishi/km²', d: 0, c: ['#eff6ff', '#bfdbfe', '#60a5fa', '#2563eb', '#1e3a8a'] },
  yz: { t: 'Yo‘l zichligi, km/km²', d: 2, c: ['#f0fdfa', '#99f6e4', '#2dd4bf', '#0d9488', '#134e4a'] },
  markaz_med: { t: 'Shahar/shaharchagacha mediana masofa, km', d: 1, c: ['#fefce8', '#fde68a', '#f59e0b', '#c2410c', '#7c2d12'] },
  tib_gt5: { t: 'Tibbiy muassasadan >5 km aholi punktlari, %', d: 1, c: ['#fff1f2', '#fecdd3', '#fb7185', '#e11d48', '#881337'] },
  b1000: { t: '1000 kishiga to‘g‘ri keladigan binolar (OSM)', d: 1, c: ['#faf5ff', '#e9d5ff', '#c084fc', '#9333ea', '#581c87'] }
};

const map = GP.map = new maplibregl.Map({
  container: 'map',
  style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#f3efe6' } }] },
  center: [66.6, 39.85], zoom: 7.6, minZoom: 6, maxZoom: 19, attributionControl: false, hash: false
});
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');
map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: '© OpenStreetMap hissadorlari, ODbL · Samarqand viloyati statistika boshqarmasi' }));

/* ---------- ma'lumotlarni yuklash ---------- */
let pending = 0, done = 0;
const bar = $('load');
function prog() { bar.style.transform = `scaleX(${pending ? done / pending : 1})`; if (done >= pending) setTimeout(() => bar.style.transform = 'scaleX(0)', 400); }
async function getJSON(name) {
  if (GP.loaded[name]) return GP.loaded[name];
  pending++; prog();
  const t = performance.now();
  const r = await fetch('data/' + name + '.json');
  if (!r.ok) { GP.errors.push(name + ' ' + r.status); throw new Error(name); }
  const txt = await r.text();
  GP.bytes[name] = txt.length;
  const j = JSON.parse(txt);
  GP.loaded[name] = j; GP.t['load_' + name] = performance.now() - t;
  done++; prog();
  return j;
}
function src(id, data) { if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data, promoteId: undefined }); else map.getSource(id).setData(data); }
const vis = (id, on) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');

/* ---------- qatlamlar ---------- */
function addBase(lu, vil, tum, suv, ya) {
  src('lu', lu); src('vil', vil); src('tum', tum); src('suv', suv); src('ya', ya);
  map.addLayer({ id: 'vil-fill', type: 'fill', source: 'vil', paint: { 'fill-color': '#f8f5ee' } });
  map.addLayer({ id: 'lu', type: 'fill', source: 'lu', paint: { 'fill-color': ['match', ['get', 'c'], ...Object.entries(LUC).flatMap(([k, v]) => [k, v[0]]), '#e5e5e5'], 'fill-opacity': 0.85 } });
  map.addLayer({ id: 'tum-ch', type: 'fill', source: 'tum', layout: { visibility: 'none' }, paint: { 'fill-color': '#ccc', 'fill-opacity': 0.72 } });
  map.addLayer({ id: 'suv', type: 'line', source: 'suv', paint: { 'line-color': '#6fb1de', 'line-width': ['match', ['get', 't'], 'river', 2.2, 1] } });
  map.addLayer({ id: 'ya', type: 'line', source: 'ya', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'k'], 1, '#e8a23a', 2, '#f1c06a', 3, '#ffffff', '#ffffff'], 'line-width': ['interpolate', ['linear'], ['zoom'], 7, ['match', ['get', 'k'], 1, 1.6, 2, 1.1, 0.5], 13, ['match', ['get', 'k'], 1, 6, 2, 5, 3, 3.5, 2.5]] } });
  map.addLayer({ id: 'tum-line', type: 'line', source: 'tum', paint: { 'line-color': '#7b6a8f', 'line-width': 1.1, 'line-dasharray': [3, 2] } });
  map.addLayer({ id: 'vil-line', type: 'line', source: 'vil', paint: { 'line-color': '#4b3b60', 'line-width': 2.2 } });
}
function addLocalRoads(ym) {
  src('ym', ym);
  map.addLayer({ id: 'ym', type: 'line', source: 'ym', minzoom: 11, paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.4, 16, ['match', ['get', 'k'], 5, 4, 2]] } }, 'ya');
}
function addPoi(poi, ap, rt, rs) {
  src('poi', poi); src('ap', ap); src('rt', rt); src('rs', rs);
  map.addLayer({ id: 'heat', type: 'heatmap', source: 'poi', filter: ['in', ['get', 'tur'], ['literal', ['meros', 'mehmonxona', 'ovqatlanish', 'axborot']]], layout: { visibility: 'none' }, paint: { 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 7, 8, 14, 40], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 7, 0.6, 14, 2], 'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.15, '#fde68a', 0.5, '#f97316', 1, '#9f1239'], 'heatmap-opacity': 0.8 } });
  map.addLayer({ id: 'acc', type: 'circle', source: 'ap', layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 2.5, 12, 6], 'circle-color': ['step', ['get', 'km_tibbiy'], '#16a34a', 2, '#facc15', 5, '#f97316', 10, '#dc2626'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 0.6 } });
  const cat = (id, list, color, r = 4.5) => map.addLayer({ id, type: 'circle', source: 'poi', filter: ['in', ['get', 'tur'], ['literal', list]], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, r * 0.55, 14, r * 1.5], 'circle-color': color, 'circle-stroke-color': '#fff', 'circle-stroke-width': 1 } });
  cat('ovqatlanish', ['ovqatlanish'], '#e39a2d', 3.6);
  cat('mehmonxona', ['mehmonxona'], '#1f6fa8', 4.2);
  cat('meros', ['meros'], '#b4462b', 5);
  cat('maktab', ['maktab'], '#2563eb', 4);
  cat('tibbiy', ['shifoxona', 'poliklinika'], '#059669', 4);
  map.addLayer({ id: 'rt', type: 'line', source: 'rt', layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#22a39a', 'line-width': 5, 'line-opacity': 0.9 } });
  map.addLayer({ id: 'rs', type: 'circle', source: 'rs', layout: { visibility: 'none' }, paint: { 'circle-radius': 9, 'circle-color': '#0f5132', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
  for (const id of ['maktab', 'tibbiy']) vis(id, false);
  vis('ovqatlanish', false);
}

/* ---------- binolar (dangasa yuklash) ---------- */
const BFILES = [['binolar_samarqand_sh', [66.86, 39.59, 67.08, 39.73]], ['binolar_samarqand_t', [66.7, 39.5, 67.2, 39.85]], ['binolar_kattaqorgon', [66.2, 39.86, 66.32, 39.94]], ['binolar_boshqa', [65.4, 39.2, 68.2, 40.6]]];
let bdata = { type: 'FeatureCollection', features: [] }, bset = new Set(), bOn = true;
function addBuildLayer() {
  src('bino', bdata);
  map.addLayer({ id: 'bino', type: 'fill', source: 'bino', minzoom: 13, paint: { 'fill-color': ['step', ['get', 'm'], '#fdba74', 100, '#fb923c', 300, '#ea580c', 1000, '#c2410c', 5000, '#7c2d12'], 'fill-opacity': 0.85, 'fill-outline-color': '#7c2d12' } });
  map.addLayer({ id: 'bino-sel', type: 'line', source: 'bino', minzoom: 13, filter: ['==', ['id'], -1], paint: { 'line-color': '#111', 'line-width': 2.5 } });
}
async function needBuildings() {
  if (!bOn || mode !== 'kad' || map.getZoom() < 12.5) return;
  const b = map.getBounds(); const v = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
  for (const [f, bb] of BFILES) {
    if (bset.has(f)) continue;
    if (bb[0] > v[2] || bb[2] < v[0] || bb[1] > v[3] || bb[3] < v[1]) continue;
    if (f === 'binolar_boshqa' && map.getZoom() < 13) continue;
    bset.add(f);
    const j = await getJSON(f);
    bdata.features = bdata.features.concat(j.features.map((x, i) => (x.id = bdata.features.length + i, x)));
    map.getSource('bino').setData(bdata);
    GP.t['bino_' + f] = performance.now() - T0;
  }
}

/* ---------- yorliqlar (HTML) ---------- */
const labels = [];
function addLabels(tum, ap) {
  for (const f of tum.features) {
    const c = centroid(f.geometry);
    const el = document.createElement('div'); el.className = 'lbl'; el.textContent = f.properties.nom.replace(' tumani', '').replace(' shahri', ' sh.');
    labels.push({ m: new maplibregl.Marker({ element: el }).setLngLat(c).addTo(map), z: [6, 11.5], el });
  }
  for (const f of ap.features.filter(f => f.properties.place === 'city' || f.properties.place === 'town')) {
    const el = document.createElement('div'); el.className = 'lbl'; el.style.fontWeight = 500; el.style.fontSize = '11px'; el.textContent = f.properties.nom || '';
    labels.push({ m: new maplibregl.Marker({ element: el, offset: [0, -10] }).setLngLat(f.geometry.coordinates).addTo(map), z: [9.5, 14], el });
  }
  const upd = () => { const z = map.getZoom(); for (const l of labels) l.el.style.display = (z >= l.z[0] && z < l.z[1]) ? '' : 'none'; };
  map.on('zoom', upd); upd();
}
function bbox(fc) { const b = new maplibregl.LngLatBounds(); const walk = c => typeof c[0] === 'number' ? b.extend(c) : c.forEach(walk); fc.features.forEach(f => walk(f.geometry.coordinates)); return b; }
function centroid(g) {
  const ring = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates.reduce((a, p) => p[0].length > a.length ? p[0] : a, []);
  let x = 0, y = 0; for (const p of ring) { x += p[0]; y += p[1]; } return [x / ring.length, y / ring.length];
}

/* ---------- modullar ---------- */
let mode = 'tur';
const MOD = {
  tur: { on: ['meros', 'mehmonxona'], off: ['bino', 'tum-ch', 'acc', 'maktab', 'tibbiy'] },
  kad: { on: ['bino', 'lu'], off: ['meros', 'mehmonxona', 'ovqatlanish', 'heat', 'acc', 'maktab', 'tibbiy', 'rt', 'rs', 'tum-ch'] },
  urb: { on: ['tum-ch', 'acc'], off: ['meros', 'mehmonxona', 'ovqatlanish', 'heat', 'bino', 'rt', 'rs'] }
};
function setMode(m) {
  mode = m;
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-pressed', b.dataset.m === m);
  for (const p of document.querySelectorAll('.pane')) p.classList.toggle('on', p.id === 'p-' + m);
  for (const id of MOD[m].off) vis(id, false);
  document.querySelectorAll(`#p-${m} input[data-l]`).forEach(i => applyLayer(i));
  if (m === 'urb') { choro($('ind').value); if (map.getZoom() > 9.5) map.fitBounds(bbox(GP.loaded.viloyat), { padding: 20 }); }
  if (m === 'kad') { if (map.getZoom() < 13) map.flyTo({ center: [66.975, 39.655], zoom: 14.2 }); needBuildings(); }
  legend();
}
function applyLayer(i) {
  const l = i.dataset.l, on = i.checked;
  if (l === 'bino') { bOn = on; vis('bino', on); vis('bino-sel', on); if (on) needBuildings(); }
  else if (l === 'yer') vis('lu', on);
  else if (l === 'sifat') { if (on) { choro('b1000'); } else if (mode === 'kad') vis('tum-ch', false); }
  else vis(l, on);
  legend();
}
document.querySelectorAll('input[data-l]').forEach(i => i.addEventListener('change', () => applyLayer(i)));
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m)));

/* ---------- xoroplet va diagramma ---------- */
function breaks(vals, n = 5) { const s = vals.filter(v => v != null).sort((a, b) => a - b); return Array.from({ length: n - 1 }, (_, i) => s[Math.floor((i + 1) * s.length / n)]); }
let curInd = 'zich';
function choro(k) {
  curInd = k; const I = IND[k], tum = GP.loaded.tumanlar; if (!tum) return;
  const vals = tum.features.map(f => f.properties[k]); const br = breaks(vals);
  const expr = ['step', ['coalesce', ['get', k], 0], I.c[0]]; br.forEach((b, i) => expr.push(b + 1e-9 * i, I.c[i + 1]));
  map.setPaintProperty('tum-ch', 'fill-color', expr); vis('tum-ch', true);
  GP.br = br;
  if (k !== 'b1000') {
    const rows = tum.features.map(f => [f.properties.nom.replace(' tumani', '').replace(' shahri', ' sh.'), f.properties[k]]).sort((a, b) => b[1] - a[1]);
    const mx = Math.max(...rows.map(r => r[1] || 0));
    $('bars').innerHTML = `<p class="note">${esc(I.t)}</p>` + rows.map(r => `<div class="bar"><span>${esc(r[0])}</span><i style="width:${(100 * (r[1] || 0) / mx).toFixed(1)}%"></i><b>${fmt(r[1], I.d)}</b></div>`).join('');
  }
  legend();
}
$('ind').addEventListener('change', e => choro(e.target.value));

/* ---------- legenda ---------- */
function legend() {
  const L = []; const sw = (c, t, circ) => `<div><span class="sw${circ ? ' c' : ''}" style="background:${c}"></span>${esc(t)}</div>`;
  if (mode === 'tur') { L.push('<b>Turizm</b>', sw('#b4462b', 'Meros obyektlari', 1), sw('#1f6fa8', 'Mehmonxonalar', 1), sw('#e39a2d', 'Ovqatlanish', 1), sw('#22a39a', 'Optimal marshrut')); }
  if (mode === 'kad') { L.push('<b>Bino maydoni, m²</b>', ...[['#fdba74', '< 100'], ['#fb923c', '100–300'], ['#ea580c', '300–1000'], ['#c2410c', '1000–5000'], ['#7c2d12', '> 5000']].map(x => sw(x[0], x[1]))); L.push('<b>Yer foydalanish</b>', ...Object.values(LUC).slice(0, 7).map(v => sw(v[0], v[1]))); }
  if (mode === 'urb' || (mode === 'kad' && map.getLayoutProperty('tum-ch', 'visibility') === 'visible')) {
    const I = IND[curInd], br = GP.br || [];
    if (br.length) { L.push(`<b>${esc(I.t)}</b>`); const ed = [null, ...br, null]; for (let i = 0; i < 5; i++) L.push(sw(I.c[i], ed[i] == null ? `< ${fmt(ed[i + 1], I.d)}` : ed[i + 1] == null ? `≥ ${fmt(ed[i], I.d)}` : `${fmt(ed[i], I.d)} – ${fmt(ed[i + 1], I.d)}`)); }
    if (mode === 'urb') L.push('<b>Tibbiy muassasagacha</b>', sw('#16a34a', '< 2 km', 1), sw('#facc15', '2–5 km', 1), sw('#f97316', '5–10 km', 1), sw('#dc2626', '> 10 km', 1));
  }
  $('leg').innerHTML = L.join('');
}

/* ---------- popuplar ---------- */
const pop = new maplibregl.Popup({ closeButton: true, maxWidth: '280px' });
function popup(ll, html) { pop.setLngLat(ll).setHTML(html).addTo(map); }
map.on('click', e => {
  if (measuring) return;
  const L = ['rs', 'meros', 'mehmonxona', 'ovqatlanish', 'maktab', 'tibbiy', 'acc', 'bino', 'tum-ch'].filter(l => map.getLayer(l) && map.getLayoutProperty(l, 'visibility') !== 'none');
  const f = map.queryRenderedFeatures(e.point, { layers: L })[0];
  if (!f) return;
  const p = f.properties;
  if (f.layer.id === 'bino') { map.setFilter('bino-sel', ['==', ['id'], f.id]); popup(e.lngLat, `<h3>Bino</h3><div class="kv"><span>Asos maydoni</span><b>${fmt(p.m)} m²</b><span>Qavatlar soni</span><b>${p.q ? fmt(p.q) : 'kiritilmagan'}</b><span>Turi (OSM)</span><b>${esc(p.building || 'yes')}</b></div>`); return; }
  if (f.layer.id === 'acc') { popup(e.lngLat, `<h3>${esc(p.nom || 'Aholi punkti')}</h3><div class="kv"><span>Tuman</span><b>${esc(p.tuman || '')}</b><span>Eng yaqin tibbiy muassasa</span><b>${fmt(p.km_tibbiy, 1)} km</b><span>Eng yaqin shahar/shaharcha</span><b>${fmt(p.km_markaz, 1)} km</b></div>`); return; }
  if (f.layer.id === 'tum-ch') { distInfo(p, e.lngLat); return; }
  if (f.layer.id === 'rs') { popup(e.lngLat, `<h3>${esc(p.tartib)}. ${esc(p.nom)}</h3>`); return; }
  popup(e.lngLat, `<h3>${esc(p.nom || TUR[p.tur])}</h3><div class="kv"><span>Turi</span><b>${esc(TUR[p.tur] || p.tur)}</b><span>Tuman</span><b>${esc(p.tuman || '')}</b></div>`);
});
function distInfo(p, ll) {
  popup(ll, `<h3>${esc(p.nom)}</h3><div class="kv"><span>Aholi (01.01.2026)</span><b>${fmt(p.aholi, 1)} ming</b><span>Maydoni</span><b>${fmt(p.km2, 0)} km²</b><span>Zichlik</span><b>${fmt(p.zich)} kishi/km²</b><span>Binolar (OSM)</span><b>${fmt(p.bino)}</b><span>Yo‘llar uzunligi</span><b>${fmt(p.yol_km)} km</b><span>Meros obyektlari (OSM)</span><b>${fmt(p.meros)}</b><span>Mehmonxonalar (OSM)</span><b>${fmt(p.mehmonxona)}</b><span>Markazgacha mediana</span><b>${fmt(p.markaz_med, 1)} km</b></div>`);
}
for (const l of ['meros', 'mehmonxona', 'ovqatlanish', 'maktab', 'tibbiy', 'acc', 'bino', 'tum-ch', 'rs']) { map.on('mouseenter', l, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', l, () => map.getCanvas().style.cursor = ''); }

/* ---------- marshrut ---------- */
$('rbtn').addEventListener('click', () => {
  const on = map.getLayoutProperty('rt', 'visibility') !== 'visible';
  vis('rt', on); vis('rs', on); $('rbtn').textContent = on ? 'Marshrutni yashirish' : 'Marshrutni ko‘rsatish';
  if (on) {
    const r = GP.loaded.marshrut.features[0], st = GP.loaded.marshrut_nuqtalar.features.slice().sort((a, b) => a.properties.tartib - b.properties.tartib);
    const km = r.properties.km;
    $('rinfo').innerHTML = `<div class="kv" style="margin-top:8px"><span>Uzunligi</span><b>${fmt(km, 2)} km</b><span>Piyoda (4,5 km/soat)</span><b>${fmt(km / 4.5 * 60)} daqiqa</b></div><ol class="st">${st.map(s => `<li>${esc(s.properties.nom)}</li>`).join('')}</ol>`;
    const cs = r.geometry.coordinates; const b = cs.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(cs[0], cs[0]));
    map.fitBounds(b, { padding: 50 });
  } else $('rinfo').innerHTML = '';
});

/* ---------- qidiruv ---------- */
let IDX = [];
function buildIndex() {
  const add = (fc, kind) => fc.features.forEach(f => { const n = f.properties.nom; if (n) IDX.push({ n, l: n.toLowerCase(), kind, f }); });
  add(GP.loaded.tumanlar, 'Tuman'); add(GP.loaded.aholi_punktlari, 'Aholi punkti'); add(GP.loaded.poi, 'Obyekt');
}
const norm = s => s.toLowerCase().replace(/[‘’ʻʼ'`]/g, '');
$('q').addEventListener('input', e => {
  const q = norm(e.target.value.trim()); const ul = $('res');
  if (q.length < 2) { ul.innerHTML = ''; return; }
  const hits = IDX.filter(x => norm(x.n).includes(q)).slice(0, 25);
  ul.innerHTML = hits.map((h, i) => `<li tabindex="0" data-i="${i}">${esc(h.n)} <small>· ${esc(h.kind === 'Obyekt' ? (TUR[h.f.properties.tur] || '') : h.kind)}${h.f.properties.tuman ? ' · ' + esc(h.f.properties.tuman) : ''}</small></li>`).join('') || '<li>Topilmadi</li>';
  ul.querySelectorAll('li[data-i]').forEach(li => { const go = () => goTo(hits[+li.dataset.i]); li.addEventListener('click', go); li.addEventListener('keydown', ev => ev.key === 'Enter' && go()); });
});
function goTo(h) {
  const g = h.f.geometry;
  if (g.type === 'Point') { map.flyTo({ center: g.coordinates, zoom: 16 }); popup(g.coordinates, `<h3>${esc(h.n)}</h3><div class="kv"><span>Turi</span><b>${esc(h.kind === 'Obyekt' ? TUR[h.f.properties.tur] : h.kind)}</b>${h.f.properties.km_tibbiy != null ? `<span>Tibbiy muassasagacha</span><b>${fmt(h.f.properties.km_tibbiy, 1)} km</b>` : ''}</div>`); }
  else { const c = centroid(g); map.flyTo({ center: c, zoom: 9.5 }); distInfo(h.f.properties, c); }
}

/* ---------- o'lchash (sfera ustida) ---------- */
const R = 6371008.8, RA = 6371007.2, rad = Math.PI / 180;
function hav(a, b) { const dl = (b[0] - a[0]) * rad, p1 = a[1] * rad, p2 = b[1] * rad; const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function sarea(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += (b[0] - a[0]) * rad * (2 + Math.sin(a[1] * rad) + Math.sin(b[1] * rad)); } return Math.abs(s * RA * RA / 2); }
let measuring = null, mpts = [];
function mdraw() {
  const fc = { type: 'FeatureCollection', features: [] };
  if (mpts.length > 1) fc.features.push({ type: 'Feature', geometry: measuring === 'A' && mpts.length > 2 ? { type: 'Polygon', coordinates: [[...mpts, mpts[0]]] } : { type: 'LineString', coordinates: mpts } });
  mpts.forEach(p => fc.features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: p } }));
  src('meas', fc);
  if (!map.getLayer('meas-f')) {
    map.addLayer({ id: 'meas-f', type: 'fill', source: 'meas', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#1f6fa8', 'fill-opacity': 0.2 } });
    map.addLayer({ id: 'meas-l', type: 'line', source: 'meas', paint: { 'line-color': '#1f6fa8', 'line-width': 2.5, 'line-dasharray': [2, 1] } });
    map.addLayer({ id: 'meas-p', type: 'circle', source: 'meas', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 4, 'circle-color': '#fff', 'circle-stroke-color': '#1f6fa8', 'circle-stroke-width': 2 } });
  }
  let t = 'Xaritada nuqtalarni bosing';
  if (measuring === 'L' && mpts.length > 1) { let d = 0; for (let i = 1; i < mpts.length; i++) d += hav(mpts[i - 1], mpts[i]); t = `Masofa: ${d < 1000 ? fmt(d, 1) + ' m' : fmt(d / 1000, 3) + ' km'}`; GP.lastMeasure = d; }
  if (measuring === 'A' && mpts.length > 2) { const a = sarea(mpts); t = `Maydon: ${a < 1e4 ? fmt(a, 1) + ' m²' : fmt(a / 1e4, 3) + ' ga'}`; GP.lastMeasure = a; }
  $('mtxt').textContent = t; $('kinfo').innerHTML = `<p class="note">${esc(t)}</p>`;
}
function mstart(k) { measuring = k; mpts = []; $('meas').hidden = false; map.getCanvas().style.cursor = 'crosshair'; mdraw(); }
function mstop() { measuring = null; $('meas').hidden = true; map.getCanvas().style.cursor = ''; }
$('mL').addEventListener('click', () => mstart('L')); $('mA').addEventListener('click', () => mstart('A'));
$('mX').addEventListener('click', mstop); $('mC').addEventListener('click', () => { mpts = []; mstop(); mdraw(); $('kinfo').innerHTML = ''; });
map.on('click', e => { if (!measuring) return; mpts.push([e.lngLat.lng, e.lngLat.lat]); mdraw(); });
GP.measure = { hav, sarea };

map.on('mousemove', e => { $('coord').textContent = `${e.lngLat.lat.toFixed(5)}° sh.k., ${e.lngLat.lng.toFixed(5)}° sh.u. · z ${map.getZoom().toFixed(1)}`; });

/* ---------- ishga tushirish ---------- */
map.on('load', async () => {
  GP.t.map_load = performance.now() - T0;
  try {
    const [lu, vil, tum, suv, ya] = await Promise.all(['yer_foydalanish', 'viloyat', 'tumanlar', 'suv', 'yollar_asosiy'].map(getJSON));
    addBase(lu, vil, tum, suv, ya);
    map.fitBounds(bbox(vil), { padding: 20, duration: 0 });
    const [poi, ap, rt, rs] = await Promise.all(['poi', 'aholi_punktlari', 'marshrut', 'marshrut_nuqtalar'].map(getJSON));
    addPoi(poi, ap, rt, rs); addBuildLayer(); addLabels(tum, ap); buildIndex();
    GP.t.base_data = performance.now() - T0;
    map.once('idle', () => { GP.t.first_idle = performance.now() - T0; GP.ready = true; });
    setMode('tur');
    getJSON('yollar_mahalliy').then(addLocalRoads).then(() => GP.t.local_roads = performance.now() - T0);
  } catch (err) { GP.errors.push(String(err)); }
});
map.on('moveend', needBuildings);
}
