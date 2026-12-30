// The map: real roads, paths, buildings and hills, drawn in the brand's colours. Works without internet.
const RAD = Math.PI / 180;
const metres = (a, b) => { const x = (b[0] - a[0]) * RAD * Math.cos((a[1] + b[1]) / 2 * RAD), y = (b[1] - a[1]) * RAD; return Math.hypot(x, y) * 6371000; };
const bearing = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos(a[1] * RAD), b[1] - a[1]) / RAD + 360) % 360;
const decode = (d, s = 1e5) => { const o = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) o.push([(x += d[i]) / s, (y += d[i + 1]) / s]); return o; };
const getJson = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });

const PLACES = [ // name, lon, lat, smallest zoom that shows the label (0 = never)
  ['Ella railway station', 81.04749, 6.87597, 12.5], ['Nine Arch Bridge', 81.0608, 6.8768, 12], ["Little Adam's Peak", 81.0631, 6.8651, 12], ['98 Acres Resort', 81.06241, 6.87113, 14.6], ['Ella town', 81.0466, 6.8710, 13],
  ['Kithalella station', 81.04331, 6.86279, 13.5], ['Demodara station', 81.06271, 6.90253, 12],
  ['Fort railway station', 79.85025, 6.93348, 12.5], ['Galle Face Green', 79.845, 6.92378, 12.5], ['Kollupitiya station', 79.84822, 6.91123, 13], ['Viharamahadevi Park', 79.8606, 6.9135, 12.5], ['Lotus Tower', 79.85838, 6.92699, 13], ['Gangaramaya Temple', 79.8563, 6.9166, 14],
  ['Colombo', 79.861, 6.927, -10], ['Kandy', 80.636, 7.293, -10.5], ['Galle', 80.217, 6.054, -10.5], ['Jaffna', 80.01, 9.665, -10.5], ['Trincomalee', 81.233, 8.577, -10.5], ['Anuradhapura', 80.41, 8.335, -10.5], ['Batticaloa', 81.7, 7.717, -10.5], ['Ella', 81.0466, 6.8721, -11], ['Hambantota', 81.12, 6.124, -10.5]
]; // a negative number is the largest zoom that shows it

const BOX = { ella: [81.02, 6.845, 81.09, 6.90], cmb: [79.835, 6.885, 79.885, 6.945] };
const inBox = (p, b) => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3];

// Hill data ships with the app. Where a detailed tile is missing, it is cut from the wider one above it.
const demCache = new Map();
function demTile(z, x, y) {
  const k = `${z}-${x}-${y}`;
  if (!demCache.has(k)) {
    if (demCache.size > 160) demCache.delete(demCache.keys().next().value);
    demCache.set(k, loadDem(z, x, y).catch(e => { demCache.delete(k); throw e; }));
  }
  return demCache.get(k);
}
const DEM_HAVE = (z, x, y) => {
  const at = (lon, lat) => { const n = 2 ** z; return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2 * n)]; };
  const b = z <= 9 && z >= 6 ? [79.4, 5.7, 82.1, 10] : z >= 10 && z <= 13 ? BOX.ella : null;
  if (!b) return false;
  const a = at(b[0], b[3]), c = at(b[2], b[1]); return x >= a[0] && x <= c[0] && y >= a[1] && y <= c[1];
};
async function loadDem(z, x, y) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true });
  if (DEM_HAVE(z, x, y)) { const b = await createImageBitmap(await (await fetch(`dem/${z}-${x}-${y}.png`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); g.drawImage(b, 0, 0); }
  else if (z <= 6) { g.fillStyle = 'rgb(128,0,0)'; g.fillRect(0, 0, 256, 256); }
  else {
    const p = (await demTile(z - 1, x >> 1, y >> 1)).getContext('2d').getImageData(0, 0, 256, 256).data, o = g.createImageData(256, 256);
    const h = (i, j) => { const k = (Math.min(255, Math.max(0, j)) * 256 + Math.min(255, Math.max(0, i))) * 4; return p[k] * 256 + p[k + 1] + p[k + 2] / 256; };
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
      const u = (x & 1) * 128 + (i + .5) / 2 - .5, v = (y & 1) * 128 + (j + .5) / 2 - .5, a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b;
      const e = h(a, b) * (1 - s) * (1 - t) + h(a + 1, b) * s * (1 - t) + h(a, b + 1) * (1 - s) * t + h(a + 1, b + 1) * s * t, k = (j * 256 + i) * 4;
      o.data[k] = e >> 8; o.data[k + 1] = e & 255; o.data[k + 2] = (e % 1) * 256; o.data[k + 3] = 255;
    }
    g.putImageData(o, 0, 0);
  }
  return c;
}
maplibregl.addProtocol('dem', async ({ url }) => {
  const [z, x, y] = url.slice(6).split('/').map(Number), c = await demTile(z, x, y);
  return { data: await (await new Promise(r => c.toBlob(r))).arrayBuffer() };
});

const fc = f => ({ type: 'FeatureCollection', features: f });
const line = c => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } });
function toGeo(d) {
  const f = [];
  for (const k in d) if (k !== 'town') for (const v of d[k]) {
    const poly = ['water', 'green', 'forest', 'land'].includes(k), b = k === 'bld';
    f.push({ type: 'Feature', properties: { k }, geometry: poly ? { type: 'Polygon', coordinates: v.map(r => decode(r)) } : b ? { type: 'Polygon', coordinates: [decode(v)] } : { type: 'LineString', coordinates: decode(v) } });
  }
  return fc(f);
}
const w = (...s) => ['interpolate', ['exponential', 1.6], ['zoom'], ...s];
const COL = { road: '#e9dcc0', minor: '#a9bba6', path: '#ffc49a', rail: '#ffffff', bld: '#4d7a65' };

function detailLayers(src, z) {
  const L = (id, k, type, paint, extra = {}) => ({ id: `${src}-${id}`, source: src, type, minzoom: z, filter: ['==', ['get', 'k'], k], paint, ...extra });
  const round = { layout: { 'line-cap': 'round', 'line-join': 'round' } };
  return [
    L('green', 'green', 'fill', { 'fill-color': '#2f6a4c', 'fill-opacity': .55 }), L('forest', 'forest', 'fill', { 'fill-color': '#1c5039', 'fill-opacity': .55 }),
    L('c1', 'contour', 'line', { 'line-color': '#cfe8d3', 'line-opacity': .13, 'line-width': .8 }), L('c2', 'contour2', 'line', { 'line-color': '#dff2df', 'line-opacity': .27, 'line-width': 1.1 }),
    L('water', 'water', 'fill', { 'fill-color': '#0f4350' }), L('stream', 'stream', 'line', { 'line-color': '#3f8791', 'line-width': 1.6 }, round),
    L('minor', 'minor', 'line', { 'line-color': COL.minor, 'line-opacity': .75, 'line-width': w(12, .5, 15, 2.2, 18, 9) }, { ...round, minzoom: 12.5 }),
    L('path', 'path', 'line', { 'line-color': COL.path, 'line-opacity': .75, 'line-width': w(12, .7, 16, 2.4), 'line-dasharray': [1.6, 1.4] }, { minzoom: 12.5 }),
    L('mid', 'mid', 'line', { 'line-color': COL.road, 'line-opacity': .85, 'line-width': w(11, .8, 15, 3.6, 18, 14) }, round),
    L('major', 'major', 'line', { 'line-color': '#f6e7c4', 'line-width': w(10, 1, 15, 5, 18, 18) }, round),
    L('rail1', 'rail', 'line', { 'line-color': '#10291f', 'line-width': w(11, 1.6, 16, 5) }), L('rail2', 'rail', 'line', { 'line-color': COL.rail, 'line-width': w(11, .8, 16, 3), 'line-dasharray': [3, 2] }),
    L('bld', 'bld', 'fill-extrusion', { 'fill-extrusion-color': COL.bld, 'fill-extrusion-height': src === 'cmb' ? 12 : 5, 'fill-extrusion-opacity': .82 }, { minzoom: 14 })
  ];
}

// MapLibre reads the screen back many times a second to see if a hill hides a marker. That is slow on laptops, and ours always show.
const marker = o => Object.assign(new maplibregl.Marker(o), { _updateOpacity() {} });

async function buildMap(progress) {
  let n = 0; const step = p => p.then(v => { progress(++n / 4); return v; });
  const [lk, ella, cmb, routes] = await Promise.all(['lk', 'ella', 'cmb', 'routes'].map(f => step(getJson(`data/${f}.json`))));
  const dem = { type: 'raster-dem', tiles: ['dem://{z}/{x}/{y}'], tileSize: 256, encoding: 'terrarium', minzoom: 6, maxzoom: 13 };
  const L = (id, k, type, paint, extra) => ({ id: 'lk-' + id, source: 'lk', type, filter: ['==', ['get', 'k'], k], paint, ...extra });
  const map = new maplibregl.Map({
    container: 'map', attributionControl: false, center: [81.055, 6.872], zoom: 13.4, pitch: 58, bearing: 20, maxPitch: 72, minZoom: 6, maxZoom: 18.5, pixelRatio: Math.min(devicePixelRatio, 1.5), maxBounds: [[76.5, 3.5], [85, 12]], cooperativeGestures: false,
    style: {
      version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sky: { 'sky-color': '#5f8f86', 'horizon-color': '#c9d9c4', 'fog-color': '#a8c3b2', 'sky-horizon-blend': .7, 'horizon-fog-blend': .7, 'fog-ground-blend': .72, 'atmosphere-blend': 0 },
      terrain: { source: 'hills', exaggeration: 1.35 },
      sources: { hills: dem, shade: { ...dem }, lk: { type: 'geojson', data: toGeo(lk) }, ella: { type: 'geojson', data: toGeo(ella) }, cmb: { type: 'geojson', data: toGeo(cmb) } },
      layers: [
        { id: 'sea', type: 'background', paint: { 'background-color': '#0f4350' } }, L('land', 'land', 'fill', { 'fill-color': '#2a5d46', 'fill-antialias': false }),
        { id: 'shade', type: 'hillshade', source: 'shade', paint: { 'hillshade-shadow-color': '#06231a', 'hillshade-highlight-color': '#cfe6b4', 'hillshade-accent-color': '#123c2c', 'hillshade-exaggeration': .8, 'hillshade-illumination-direction': 70, 'hillshade-illumination-anchor': 'map' } },
        L('region', 'region', 'line', { 'line-color': '#dff2df', 'line-opacity': .22, 'line-dasharray': [3, 2] }, { maxzoom: 11 }),
        L('mid', 'mid', 'line', { 'line-color': COL.road, 'line-opacity': .5, 'line-width': w(6, .4, 12, 2) }, { maxzoom: 12 }), L('major', 'major', 'line', { 'line-color': '#f6e7c4', 'line-opacity': .85, 'line-width': w(6, .7, 12, 3) }, { maxzoom: 12 }),
        L('rail', 'rail', 'line', { 'line-color': '#fff', 'line-opacity': .7, 'line-width': w(6, .6, 12, 2), 'line-dasharray': [3, 2] }, { maxzoom: 12 }),
        ...detailLayers('ella', 11), ...detailLayers('cmb', 11)
      ]
    }
  });
  map.on('error', e => console.warn('map', e.error && e.error.message));
  await new Promise(r => map.once('load', r));
  for (const [name, lon, lat, z] of PLACES) {
    const el = document.createElement('div'); el.className = 'spot'; el.textContent = name;
    let on = false; const mark = marker({ element: el, anchor: 'left' }).setLngLat([lon, lat]);
    const f = () => { const q = map.getZoom(), show = z > 0 ? q >= z : q <= -z; if (show !== on) { on = show; on ? mark.addTo(map) : mark.remove(); } }; map.on('zoom', f); f();
  }
  streets(map);
  return { map, routes, towns: lk.town };
}

// Streets for the rest of the country, when there is internet. Ella and central Colombo never need this.
async function streets(map) {
  let tj; try { tj = await getJson('https://tiles.openfreemap.org/planet'); } catch { return; }
  map.addSource('omt', { type: 'vector', tiles: tj.tiles, minzoom: tj.minzoom, maxzoom: tj.maxzoom });
  const T = (id, cls, paint, minzoom) => ({ id: 'omt-' + id, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom, filter: ['in', ['get', 'class'], ['literal', cls]], paint, layout: { 'line-cap': 'round', 'line-join': 'round' } });
  const ls = [
    { id: 'omt-water', type: 'fill', source: 'omt', 'source-layer': 'water', minzoom: 11, paint: { 'fill-color': '#0f4350' } },
    T('minor', ['minor', 'service'], { 'line-color': COL.minor, 'line-opacity': .75, 'line-width': w(12, .5, 15, 2.2, 18, 9) }, 12.5), T('path', ['path', 'track'], { 'line-color': COL.path, 'line-opacity': .7, 'line-width': w(12, .7, 16, 2.4) }, 13),
    T('mid', ['secondary', 'tertiary'], { 'line-color': COL.road, 'line-opacity': .85, 'line-width': w(11, .8, 15, 3.6, 18, 14) }, 11), T('major', ['motorway', 'trunk', 'primary'], { 'line-color': '#f6e7c4', 'line-width': w(10, 1, 15, 5, 18, 18) }, 11), T('rail', ['rail'], { 'line-color': '#fff', 'line-width': 1.6 }, 11),
    { id: 'omt-bld', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': COL.bld, 'fill-opacity': .8 } },
    { id: 'omt-names', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': 13 }, paint: { 'text-color': '#fff', 'text-halo-color': '#0b2219', 'text-halo-width': 1.6 } }
  ];
  const before = map.getStyle().layers.find(l => l.id.startsWith('ella-')).id; ls.forEach(l => map.addLayer(l, l.type === 'symbol' ? 'ella-bld' : before));
  let shown = true;
  const f = () => { const c = map.getCenter().toArray(), s = !Object.values(BOX).some(b => inBox(c, b)); if (s !== shown) { shown = s; ls.forEach(l => map.setLayoutProperty(l.id, 'visibility', s ? 'visible' : 'none')); } };
  map.on('moveend', f); f();
}
