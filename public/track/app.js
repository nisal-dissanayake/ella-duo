const $ = id => document.getElementById(id), body = document.body;
const store = { get(k) { try { return JSON.parse(localStorage.getItem('ella-' + k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('ella-' + k) : localStorage.setItem('ella-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const BAG = { arch: { name: 'ARCH', c: '#ff9d5c' }, peak: { name: 'PEAK', c: '#8fe0ab' } }, IDS = ['arch', 'peak'];
const SVG = 'http://www.w3.org/2000/svg';
const dist = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
const put = (id, v, unit) => { const e = $(id); e.textContent = v; if (unit) { const s = document.createElement('small'); s.textContent = unit; e.append(s); } };

let map, towns = [], mode = 'demo', bag = 'peak', follow = true, tilt = true, rate = 20, playing = true, picking = false;
// One state per bag and mode: where it is, its trail, and what the owner switched on.
const fresh = () => ({ pos: null, trail: [], speed: null, alt: null, course: 0, battery: null, ts: null, dist: 0, guard: null, zone: null, alert: null, source: 'phone', problem: '' });
const S = { demo: { arch: fresh(), peak: fresh() }, live: { arch: fresh(), peak: fresh() } };
const logs = { demo: [], live: [] };
const cur = () => S[mode][bag];
let conn = store.get('conn');           // { url, pin } on this device only
let net = conn ? 'connecting' : 'off';  // off, connecting, ok, or a reason

/* ---------- demo journeys: real routes and heights, simulated movement ---------- */
const J = {
  peak: { day: 'Sat', start: 6 * 60 + 10, at: .4, stops: [['Ella railway station', 81.04749, 6.87597, 0], ['Nine Arch Bridge', 81.0608, 6.8768, 90], ["Little Adam's Peak", 81.0631, 6.8651, 0]] },
  arch: { day: 'Mon', start: 7 * 60 + 40, at: .3, stops: [['Fort railway station', 79.85025, 6.93348, 0], ['Galle Face Green', 79.845, 6.92378, 60], ['Kollupitiya', 79.8482, 6.9112, 60], ['Viharamahadevi Park', 79.8606, 6.9112, 0]] }
};
function plan(id, r) {
  const j = J[id], p = decode(r.pts, 1e6), n = p.length;
  Object.assign(j, { p, alt: r.alt, d: [0], t: [0], held: 0, end: 0, wait: 0 });
  j.idx = j.stops.map(s => p.reduce((b, q, i) => metres(q, [s[1], s[2]]) < metres(p[b], [s[1], s[2]]) ? i : b, 0));
  for (let i = 1; i < n; i++) {
    const d = metres(p[i - 1], p[i]), up = (r.alt[i] - r.alt[i - 1]) / Math.max(d, 1);
    const v = id === 'peak' ? Math.max(.45, 1.25 * Math.exp(-3 * Math.abs(up + .05))) : 5.2 + 2.4 * Math.sin(i / 9) + Math.sin(i / 3.1);
    const k = j.idx.indexOf(i - 1); j.d.push(j.d[i - 1] + d); j.t.push(j.t[i - 1] + d / v + (k > 0 ? j.stops[k][3] : 0));
  }
  j.total = j.t[n - 1]; j.now = j.at * j.total;
}
function demoAt(id) {
  const j = J[id]; let a = 0, b = j.t.length - 1; while (b - a > 1) { const m = a + b >> 1; j.t[m] <= j.now ? a = m : b = m; }
  const k = j.idx.indexOf(a), rest = k > 0 ? j.stops[k][3] : 0, span = j.t[b] - j.t[a] - rest, f = Math.min(1, Math.max(0, (j.now - j.t[a] - rest) / span));
  const s = S.demo[id], x = j.p[a], y = j.p[b], mix = (u, v) => u + (v - u) * f, still = s.guard && s.guard.held || f === 0 && rest || j.now >= j.total;
  s.pos = [mix(x[0], y[0]), mix(x[1], y[1])]; s.alt = mix(j.alt[a], j.alt[b]); s.dist = mix(j.d[a], j.d[b]);
  s.speed = still ? 0 : (j.d[b] - j.d[a]) / span; s.course = bearing(j.p[Math.max(0, a - 2)], j.p[Math.min(j.p.length - 1, b + 2)]);
  s.battery = 96 - 22 * j.now / j.total; s.trail = [...j.p.slice(0, a + 1), s.pos]; s.ts = Date.now(); j.a = a;
}
const demoClock = id => { const j = J[id], m = Math.floor(j.start + j.now / 60) % 1440; return `${j.day} ${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

/* ---------- safety: guard and safe zone, the same rules for demo and live ---------- */
const GUARD_M = 50;
function say(id, text, bad) {
  const t = mode === 'demo' ? demoClock(id).slice(4) : new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  logs[mode].unshift({ t, text: `${BAG[id].name} ${text}`, bad }); logs[mode].length = Math.min(30, logs[mode].length); drawLog();
}
function check(id) {
  const s = S[mode][id]; if (!s.pos) return;
  if (s.guard && metres(s.guard.at, s.pos) > Math.max(GUARD_M, s.acc || 0) && s.alert !== 'guard') raise(id, 'guard', 'is moving without you', `It is ${dist(metres(s.guard.at, s.pos))} from where you put it down.`);
  if (s.zone) {
    const out = metres(s.zone.at, s.pos) > s.zone.r + (s.acc || 0);
    if (out && !s.zone.out) { s.zone.out = true; if (!s.alert) raise(id, 'zone', 'left the safe zone', `Now ${near(s.pos)}.`); }
    else if (!out && s.zone.out && metres(s.zone.at, s.pos) < s.zone.r) { s.zone.out = false; say(id, 'is back in the safe zone'); if (s.alert === 'zone') s.alert = null; }
  }
}
function raise(id, kind, head, more) {
  const s = S[mode][id]; s.alert = kind; s.words = [`${BAG[id].name} ${head}`, more]; say(id, head, true); beep();
  if (id !== bag) pick(id);
}
let audio;
function beep() {
  try { audio ||= new AudioContext(); if (audio.state !== 'running') return; for (let i = 0; i < 3; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .28; o.frequency.value = 880; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .24); } } catch { /* no sound here */ }
}
addEventListener('pointerdown', () => { try { audio ||= new AudioContext(); audio.resume(); } catch { /* no sound here */ } }, { once: true });

/* ---------- words ---------- */
function nearest(p) {
  let b = null; for (const [n, x, y, z] of PLACES) if (z > 0) { const d = metres(p, [x, y]); if (!b || d < b[1]) b = [n, d]; }
  if (b && b[1] < 2500) return b;
  b = null; for (const [n, x, y] of towns) { const d = metres(p, [x, y]); if (!b || d < b[1]) b = [n, d]; }
  return b && b[1] < 40000 ? b : null;
}
const near = p => { const n = nearest(p); return !n ? 'on the map' : n[1] < 60 ? `at ${n[0]}` : `${dist(n[1])} from ${n[0]}`; };
const ago = ts => { const s = Math.max(0, (Date.now() - ts) / 1000); return s < 60 ? `${Math.round(s)} s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} days ago`; };
const REASON = { off: 'Connect a phone or a GPS tracker to see a real bag here.', connecting: 'Connecting to the server.', wrong_pin: 'The owner PIN is not right.', offline: 'No answer from the server. Trying again.', not_set_up: 'The server has no PIN yet. Run setup in Apps Script.', token_refused: 'The tracker service refused the access token.', no_token: 'Enter the access token.', bad_device: 'The device ID must be a number.', bad_server: 'The server address must start with https://', other_source: 'This bag is set to use a GPS tracker. Start sharing again to switch.', bad_url: 'That is not a Google Apps Script web app address.' };
const why = r => REASON[r] || `Something went wrong (${r}).`;

/* ---------- drawing ---------- */
const pins = {}; let anim = {};
function setup(b) {
  map = b.map; towns = b.towns; for (const id of IDS) { plan(id, b.routes[id]); demoAt(id); }
  const add = (id, paint, extra) => { if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: fc([]) }); map.addLayer({ id: extra?.id || id, source: id, type: extra?.type || 'line', paint, layout: extra?.type ? {} : { 'line-cap': 'round', 'line-join': 'round' } }); };
  add('zone', { 'fill-color': '#fff', 'fill-opacity': .13 }, { type: 'fill' }); add('zone', { 'line-color': '#fff', 'line-width': 2, 'line-dasharray': [2, 2] }, { id: 'zone-l', type: 'line' });
  add('plan', { 'line-color': '#fff', 'line-opacity': .75, 'line-width': 3, 'line-dasharray': [.1, 2] });
  for (const id of IDS) { add('trail-' + id, { 'line-color': '#0b2219', 'line-width': 9, 'line-opacity': .5 }); add('trail-' + id, { 'line-color': BAG[id].c, 'line-width': 5 }, { id: 'trail-in-' + id, type: 'line' }); }
  for (const l of ['ella-bld', 'cmb-bld']) map.moveLayer(l); // 3D buildings last: the flat layers can then be drawn on the hills once and kept
  for (const id of IDS) {
    const el = document.createElement('div'); el.className = 'pin'; el.style.setProperty('--c', BAG[id].c); el.innerHTML = `<em></em><i></i><img src="img/${id}.webp" alt="${BAG[id].name}">`; el.addEventListener('click', () => pick(id));
    pins[id] = marker({ element: el }).setLngLat(S.demo[id].pos).addTo(map);
    const c = document.createElement('button'); c.className = 'glass'; c.dataset.b = id; c.innerHTML = `<b>${BAG[id].name}</b><span></span><img src="img/${id}.webp" alt="">`; c.addEventListener('click', () => pick(id)); $('bags').append(c);
  }
  for (const e of ['dragstart', 'wheel', 'touchmove']) map.on(e, ev => { if (e === 'dragstart' || e === 'touchmove' && ev.points.length > 1) setFollow(false); });
  logs.demo = [{ t: '06:10', text: 'PEAK left Ella railway station' }, { t: '07:40', text: 'ARCH left Fort railway station' }];
  for (const id of IDS) J[id].seen = J[id].idx.filter(i => i <= J[id].a).length;
}
function circle(at, r) { const o = []; for (let i = 0; i <= 64; i++) { const a = i / 32 * Math.PI; o.push([at[0] + r * Math.cos(a) / (111195 * Math.cos(at[1] * RAD)), at[1] + r * Math.sin(a) / 111195]); } return o; }
let lastPaint = 0;
function paint(now, force) {
  for (const id of IDS) {
    const s = S[mode][id], m = pins[id], el = m.getElement(); el.style.display = s.pos ? '' : 'none'; if (!s.pos) continue;
    let p = s.pos; const a = anim[id]; if (mode === 'live' && a) { const f = Math.min(1, (now - a.t) / 1200); p = [a.p[0] + (s.pos[0] - a.p[0]) * f, a.p[1] + (s.pos[1] - a.p[1]) * f]; }
    m.setLngLat(p); s.show = p; el.style.setProperty('--r', `${s.course - map.getBearing()}deg`);
    el.classList.toggle('still', !(s.speed > .3)); el.classList.toggle('bad', !!s.alert); el.classList.toggle('old', mode === 'live' && Date.now() - s.ts > 120000); el.style.zIndex = id === bag ? 3 : 2;
  }
  const s = cur(); if (follow && s.pos && !map.isEasing()) map.setCenter(s.show);
  if (!force && now - lastPaint < 400) return; lastPaint = now;
  for (const id of IDS) map.getSource('trail-' + id).setData(fc(S[mode][id].trail.length > 1 ? [line(S[mode][id].trail)] : []));
  map.getSource('plan').setData(fc(mode === 'demo' ? [line([s.pos, ...J[bag].p.slice(J[bag].a + 1)])] : []));
  map.getSource('zone').setData(fc(s.zone ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [circle(s.zone.at, s.zone.r)] } }] : []));
  panel();
}
function panel() {
  const s = cur(), j = J[bag], demo = mode === 'demo';
  for (const c of $('bags').children) {
    const t = S[mode][c.dataset.b], on = t.pos && Date.now() - t.ts < 60000; c.setAttribute('aria-pressed', c.dataset.b === bag); c.classList.toggle('on', !!on); c.classList.toggle('bad', !!t.alert);
    c.querySelector('span').textContent = t.alert ? 'Alert' : !t.pos ? 'No signal' : !on ? `Seen ${ago(t.ts)}` : t.guard ? 'Guarded' : t.speed > .3 ? 'Moving' : 'Stopped';
  }
  const has = !!s.pos; for (const i of ['stats', 'gmap']) $(i).hidden = !has; $('stops').hidden = !demo; $('more').hidden = demo;
  $('guard').disabled = $('zone').disabled = !has; $('guard').checked = !!s.guard; $('zone').checked = !!s.zone; $('rad').hidden = !s.zone; if (s.zone) { $('radr').value = s.zone.r; $('radv').textContent = dist(s.zone.r); }
  $('theft').hidden = !(demo && s.guard && s.guard.held);
  $('alarm').hidden = !s.alert; $('ribbon').hidden = !!s.alert; if (s.alert) { const [a, b] = $('alarm').querySelectorAll('b,span'); a.textContent = s.words[0]; b.textContent = s.words[1]; }
  const rib = demo ? ['Prototype demo', 'simulated movement on a real map'] : net === 'ok' ? ['Live', 'private to people with the owner PIN'] : ['Live', net === 'off' ? 'nothing connected yet' : net === 'connecting' ? 'connecting' : 'not connected'];
  if ($('ribbon').dataset.k !== rib.join()) { $('ribbon').dataset.k = rib.join(); $('ribbon').replaceChildren(Object.assign(document.createElement('b'), { textContent: rib[0] }), `: ${rib[1]}`); }
  if (!has) { $('place').textContent = net === 'ok' ? `Waiting for ${BAG[bag].name}` : 'No live bag yet'; $('when').textContent = s.problem ? why(s.problem) : net === 'ok' ? 'No position has arrived yet. Start sharing from the phone in this bag, or connect its GPS tracker.' : why(net); $('climb').hidden = true; return; }
  const n = near(s.pos); $('place').textContent = n[0].toUpperCase() + n.slice(1);
  $('when').textContent = demo ? (j.now >= j.total ? 'Journey finished' : s.guard && s.guard.held ? 'Put down and guarded' : `${demoClock(bag)}, demo journey`) : net !== 'ok' ? why(net) : `Position from ${ago(s.ts)}${s.acc ? `, within ${dist(Math.max(10, s.acc))}` : ''}${s.problem ? `. ${why(s.problem)}` : ''}`;
  put('s-speed', s.speed == null ? '–' : (s.speed * 3.6).toFixed(s.speed * 3.6 < 10 ? 1 : 0), 'km/h'); put('s-alt', s.alt == null ? '–' : Math.round(s.alt), 'm'); put('s-dist', (s.dist / 1000).toFixed(1), 'km'); put('s-bat', s.battery == null ? '–' : Math.round(s.battery), '%');
  $('gmap').href = `https://www.google.com/maps/search/?api=1&query=${s.pos[1].toFixed(6)},${s.pos[0].toFixed(6)}`;
  climb(s, demo && j);
  if (demo) {
    const k = `${bag}${j.a >= j.idx.at(-1) - 1}${j.idx.filter(i => i <= j.a).length}`; if ($('stops').dataset.k !== k) { $('stops').dataset.k = k; $('stops').replaceChildren(...j.stops.map((t, i) => Object.assign(document.createElement('li'), { textContent: t[0], className: hit(j, i) ? 'hit' : '' }))); }
    $('clock').textContent = demoClock(bag); if (!picking) $('scrub').value = j.now / j.total * 1000;
  }
}
const hit = (j, i) => j.idx[i] <= j.a || j.now >= j.total;
function climb(s, j) {
  // Demo: the whole route's height with the bag's place on it. Live: the heights the tracker has sent so far.
  const alt = j ? j.alt : s.alts || [], d = j ? j.d : s.ds || [], lo = Math.min(...alt), hi = Math.max(...alt), box = $('climb'); box.hidden = alt.length < 3 || hi - lo < 30; if (box.hidden) return;
  const svg = box.querySelector('svg'), W = svg.clientWidth || 290, H = 76, X = v => v / d.at(-1) * W, Y = v => H - 4 - (v - lo) / (hi - lo) * (H - 16), pts = alt.map((v, i) => `${X(d[i]).toFixed(1)} ${Y(v).toFixed(1)}`), x = X(j ? s.dist : d.at(-1));
  box.querySelector('figcaption').textContent = `Hills on the way: ${Math.round(lo)} to ${Math.round(hi)} m above the sea`; svg.setAttribute('aria-label', `Now at ${Math.round(s.alt)} metres`);
  if (svg.dataset.k !== bag + mode + W + alt.length) {
    svg.dataset.k = bag + mode + W + alt.length; svg.replaceChildren(); const mk = (t, a) => { const e = document.createElementNS(SVG, t); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
    const area = `M0 ${H}L${pts.join('L')}L${W} ${H}Z`; mk('path', { d: area, fill: 'rgb(255 255 255/.17)' }); const cp = document.createElementNS(SVG, 'clipPath'); cp.id = 'cp'; const r = document.createElementNS(SVG, 'rect'); r.setAttribute('height', H + 10); r.setAttribute('y', -10); cp.append(r); svg.append(cp);
    mk('path', { d: area, fill: 'var(--bag)', 'clip-path': 'url(#cp)', opacity: .8 }); mk('circle', { r: 6, fill: '#fff', stroke: '#0b2219', 'stroke-width': 2 });
  }
  svg.querySelector('rect').setAttribute('width', x); const c = svg.querySelector('circle'); c.setAttribute('cx', Math.min(W - 6, Math.max(6, x))); c.setAttribute('cy', Y(s.alt));
}
function drawLog() {
  const l = logs[mode]; $('log').replaceChildren(...(l.length ? l : [{ t: '', text: 'Nothing yet. Alerts and arrivals show here.' }]).map(e => { const li = document.createElement('li'), t = document.createElement('time'), p = document.createElement('span'); t.textContent = e.t; p.textContent = e.text; if (e.bad) li.className = 'bad'; li.append(t, p); return li; }));
}

/* ---------- controls ---------- */
function setFollow(v) { follow = v; $('follow').setAttribute('aria-pressed', v); }
function fly(z) { const s = cur(); if (s.pos) map.flyTo({ center: s.pos, zoom: z || (bag === 'peak' && mode === 'demo' ? 14.7 : 15), pitch: tilt ? 60 : 0, bearing: tilt ? (bag === 'peak' ? 30 : -15) : 0, padding: pad(), duration: calm ? 0 : 2200 }); }
const pad = () => { const p = innerWidth <= 1080; return { top: p ? 130 : 80, left: p ? (innerWidth > 800 ? 360 : 0) : 330, right: p ? 0 : 300, bottom: p && innerWidth <= 800 ? innerHeight * .42 : 40 }; };
function pick(id) { bag = id; body.dataset.bag = id; setFollow(true); paint(performance.now(), true); fly(); }
function setMode(m) {
  mode = m; body.dataset.mode = m; for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.m === m); drawLog();
  if (m === 'live' && !cur().pos) { const o = IDS.find(i => S.live[i].pos); if (o) bag = o; } pick(bag); if (m === 'live') { if (conn) poll(); else openDlg(); }
}
$('modes').addEventListener('click', e => e.target.dataset.m && setMode(e.target.dataset.m));
$('tabs').addEventListener('click', e => e.target.dataset.t && tab(e.target.dataset.t));
function tab(t) { const same = body.dataset.tab === t && innerWidth <= 1080 && !tourOn; body.dataset.tab = same ? '' : t; for (const b of $('tabs').children) b.setAttribute('aria-pressed', !same && b.dataset.t === t); }
$('z-in').onclick = () => map.zoomIn(); $('z-out').onclick = () => map.zoomOut();
$('follow').onclick = () => { setFollow(!follow); if (follow) fly(); };
$('tilt').onclick = () => { tilt = !tilt; $('tilt').setAttribute('aria-pressed', tilt); map.easeTo({ pitch: tilt ? 60 : 0, bearing: tilt ? 30 : 0, duration: calm ? 0 : 900 }); };
$('island').onclick = () => { setFollow(false); if (innerWidth <= 1080 && body.dataset.tab) tab(body.dataset.tab); map.fitBounds([[79.5, 5.9], [81.95, 9.9]], { pitch: 0, bearing: 0, padding: 40, duration: calm ? 0 : 2200 }); };
$('play').onclick = () => { const j = J[bag]; if (j.now >= j.total) { restart(bag); playing = true; } else playing = !playing; showPlay(); };
const showPlay = () => { $('play').classList.toggle('off', !playing); $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play'); $('rate').textContent = `${rate}×`; };
const restart = id => { const j = J[id]; j.now = 0; j.wait = 0; j.seen = 1; Object.assign(S.demo[id], { guard: null, zone: null, alert: null }); };
$('rate').onclick = () => { rate = { 1: 20, 20: 60, 60: 1 }[rate]; showPlay(); };
$('scrub').oninput = () => { picking = true; const j = J[bag]; Object.assign(S.demo[bag], { guard: null, alert: null }); j.now = $('scrub').value / 1000 * j.total; j.wait = 0; demoAt(bag); j.seen = j.idx.filter(i => i <= j.a).length; };
$('scrub').onchange = () => { picking = false; };
$('guard').onchange = e => { const s = cur(); s.guard = e.target.checked ? { at: [...s.pos], held: mode === 'demo' } : null; if (!s.guard && s.alert === 'guard') s.alert = null; say(bag, s.guard ? 'guard is on' : 'guard is off'); panel(); };
$('theft').onclick = () => { cur().guard.held = false; playing = true; showPlay(); if (J[bag].now > J[bag].total * .97) J[bag].now = J[bag].total * .5; demoAt(bag); cur().guard.at = [...cur().pos]; panel(); };
$('zone').onchange = e => { const s = cur(); s.zone = e.target.checked ? { at: [...s.pos], r: 300, out: false } : null; if (!s.zone && s.alert === 'zone') s.alert = null; say(bag, s.zone ? 'safe zone is on' : 'safe zone is off'); paint(performance.now(), true); };
$('radr').oninput = e => { cur().zone.r = +e.target.value; check(bag); paint(performance.now(), true); };
$('calm').onclick = () => { const s = cur(); if (s.alert === 'guard') s.guard = null; if (s.alert === 'zone') s.zone = null; s.alert = null; say(bag, 'is with you again'); paint(performance.now(), true); };

/* ---------- server ---------- */
async function ask(o, c = conn) {
  const r = await fetch(c.url, { method: 'POST', body: JSON.stringify({ ...o, pin: c.pin }), redirect: 'follow' }); if (!r.ok) throw new Error('offline'); return r.json();
}
let polling = null, fails = 0;
async function poll() {
  clearTimeout(polling); if (!conn || mode !== 'live') return; const c = conn;
  try { const r = await ask({ action: 'read' }); if (c !== conn) return; if (r.ok) { net = 'ok'; fails = 0; r.bags.forEach(take); } else net = r.reason; } catch { fails++; if (net !== 'ok' || fails > 2) net = 'offline'; }
  if (net !== 'wrong_pin') polling = setTimeout(poll, document.hidden ? 30000 : 4000 * Math.min(4, 1 + fails)); panel();
}
function take(b) {
  const s = S.live[b.id]; if (!s) return; s.source = b.source; s.problem = b.problem; const l = b.last;
  if (!l) { if (s.pos) Object.assign(s, fresh()); return; }
  if (l.ts === s.ts) return; const first = !s.pos;
  anim[b.id] = { p: s.show && !first ? s.show : [l.lon, l.lat], t: performance.now() };
  const tr = b.trail.filter(q => q[3] <= l.ts), ds = [0]; for (let i = 1; i < tr.length; i++) ds.push(ds[i - 1] + metres(tr[i - 1], tr[i]));
  const hs = tr.map((q, i) => [q[2], ds[i]]).filter(q => q[0] !== null);
  Object.assign(s, { pos: [l.lon, l.lat], trail: tr.map(q => [q[0], q[1]]), dist: ds.at(-1) || 0, alts: hs.map(q => q[0]), ds: hs.map(q => q[1]), alt: l.alt, speed: l.speed, acc: l.acc, battery: l.battery, ts: l.ts });
  if (l.course !== null) s.course = l.course; else if (tr.length > 1) s.course = bearing(tr.at(-2), tr.at(-1));
  if (first && mode === 'live') { say(b.id, 'sent its first position'); if (!cur().pos || b.id === bag) pick(b.id); } if (mode === 'live') check(b.id);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'live') poll(); if (!document.hidden && watch !== null) lockScreen(); });

/* ---------- connect window ---------- */
const dlg = $('dlg');
function part(p) { for (const b of $('dtabs').children) b.setAttribute('aria-pressed', b.dataset.d === p); for (const f of dlg.querySelectorAll('[data-p]')) f.hidden = f.dataset.p !== p; }
function openDlg(p) { part(p || (net === 'ok' ? 'phone' : 'server')); if (!dlg.open) dlg.showModal(); $('forget').hidden = !conn; }
$('connect').onclick = $('more').onclick = () => openDlg(); $('dtabs').addEventListener('click', e => e.target.dataset.d && part(e.target.dataset.d));
const msg = (f, t, bad) => { const m = f.querySelector('.msg'); m.textContent = t; m.classList.toggle('bad', !!bad); };
$('url').value = conn?.url || SERVER_URL; if (SERVER_URL) $('url').parentElement.hidden = true;
$('f-server').onsubmit = async e => {
  e.preventDefault(); const f = e.target, c = { url: $('url').value.trim(), pin: $('pin').value.trim() };
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.url) && !/^http:\/\/localhost[:/]/.test(c.url)) return msg(f, why('bad_url'), true);
  msg(f, why('connecting'));
  try { const r = await ask({ action: 'read' }, c); if (!r.ok) return msg(f, why(r.reason), true); conn = c; store.set('conn', c); net = 'ok'; $('pin').value = ''; r.bags.forEach(take); msg(f, 'Connected. Now choose Phone in bag, or GPS tracker.'); $('forget').hidden = false; if (mode !== 'live') setMode('live'); else poll(); }
  catch { msg(f, location.hostname.includes('claude') ? 'This preview cannot reach the server. It works once the app is on your website.' : why('offline'), true); }
};
$('forget').onclick = () => { stopShare(); conn = null; store.set('conn', null); net = 'off'; S.live = { arch: fresh(), peak: fresh() }; msg($('f-server'), 'This device is disconnected.'); $('forget').hidden = true; panel(); };

let watch = null, wake = null, sentAt = 0, busy = false, battery = null;
navigator.getBattery?.().then(b => { battery = b; }).catch(() => {});
async function lockScreen() { try { wake = await navigator.wakeLock?.request('screen'); } catch { wake = null; } }
function stopShare() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; wake?.release?.(); wake = null; $('share').textContent = 'Start sharing from this phone'; $('p-bag').disabled = false; }
$('f-phone').onsubmit = async e => {
  e.preventDefault(); const f = e.target, id = $('p-bag').value; if (watch !== null) { stopShare(); return msg(f, 'Sharing stopped.'); }
  if (!conn) return msg(f, 'First connect to the server, in the Server tab.', true);
  if (!navigator.geolocation) return msg(f, 'This browser cannot read its location.', true);
  try { const r = await ask({ action: 'connect', bag: id, source: 'phone' }); if (!r.ok) return msg(f, why(r.reason), true); } catch { return msg(f, why('offline'), true); }
  lockScreen(); $('share').textContent = 'Stop sharing'; $('p-bag').disabled = true; msg(f, 'Finding this phone. Allow location if asked.');
  watch = navigator.geolocation.watchPosition(async g => {
    if (busy || Date.now() - sentAt < 5000) return; busy = true; sentAt = Date.now(); const c = g.coords;
    try { const r = await ask({ action: 'send', bag: id, lat: c.latitude, lon: c.longitude, alt: c.altitude, speed: c.speed, course: Number.isFinite(c.heading) ? c.heading : null, acc: c.accuracy, battery: battery ? battery.level * 100 : null, ts: g.timestamp }); if (watch !== null) msg(f, r.ok ? `Sharing ${BAG[id].name}. Last sent ${new Date().toLocaleTimeString('en-GB')}. You can put the phone in the bag.` : why(r.reason), !r.ok); }
    catch { msg(f, 'No internet right now. Still trying.', true); } busy = false;
  }, err => { const no = err.code === 1; msg(f, no ? 'Location is not allowed for this page. Allow it in the phone’s browser settings.' : 'No GPS signal yet. Try near a window or outside.', true); if (no) stopShare(); }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 });
};
$('g-src').onchange = () => { $('g-srvl').hidden = $('g-src').value !== 'traccar'; };
$('f-gps').onsubmit = async e => {
  e.preventDefault(); const f = e.target; if (!conn) return msg(f, 'First connect to the server, in the Server tab.', true); msg(f, 'Asking the tracker service.');
  try { const r = await ask({ action: 'connect', bag: $('g-bag').value, source: $('g-src').value, server: $('g-srv').value, device: $('g-dev').value, token: $('g-tok').value }); $('g-tok').value = ''; msg(f, !r.ok ? why(r.reason) : r.position ? 'Connected. The tracker’s position is on the map.' : 'Saved. The service knows this tracker, but it has not sent a position yet. Take it outside.', !r.ok); if (r.ok) { bag = $('g-bag').value; setMode('live'); } }
  catch { msg(f, why('offline'), true); }
};

/* ---------- Start here ---------- */
const TOUR = [
  [null, 'Welcome to your bag’s tracker', 'See where ARCH and PEAK are, and get a warning if one leaves without you. This guide takes about a minute.'],
  ['bags', 'Choose a bag', 'ARCH is on a Monday trip through Colombo. PEAK is on a Saturday hike in Ella. Tap one to jump to it.'],
  ['now', 'Read its journey', 'See the nearest place, speed, height and battery. The hill picture shows how far up the route the bag is.', 'bag'],
  ['tools', 'Move the map', 'Zoom, keep the bag in the middle, switch to 3D, or see all of Sri Lanka. You can also drag the map.'],
  ['safe', 'Keep it safe', 'Turn on Guard when you put your bag down. Then press “Act out a theft” to see the alarm. Safe zone draws a circle around the bag.', 'safety'],
  ['modes', 'Demo or Live', 'Demo shows simulated trips on a real map. Live shows a real bag, from a phone inside it or a GPS tracker.'],
  [null, 'Ready for a real bag?', 'You can try it with a spare phone today, and add the GPS tracker when you buy one. Everything else stays the same.', 'bag', 'Connect a bag']
];
let step = 0, tourOn = false, back;
function tour(i) {
  tourOn = i >= 0 && i < TOUR.length; $('tour').hidden = !tourOn; for (const e of body.children) if (e.id !== 'tour' && e.tagName !== 'SCRIPT') e.inert = tourOn;
  if (!tourOn) { store.set('seen', 1); if (body.dataset.tab !== 'bag') tab('bag'); back?.focus(); return; } step = i;
  const [id, h, p, t, go] = TOUR[i]; if (t) tab(t); $('t-n').textContent = `Start here, ${i + 1} of ${TOUR.length}`; $('t-h').textContent = h; $('t-p').textContent = p; $('t-b').hidden = !i; $('t-f').textContent = go || (i ? 'Next' : 'Show me'); place(); $('t-f').focus();
}
function place() {
  if (!tourOn) return; const id = TOUR[step][0], H = $('hole').style, C = $('card'), W = innerWidth, V = innerHeight, cw = C.offsetWidth, ch = C.offsetHeight; let x = (W - cw) / 2, y = (V - ch) / 2;
  if (!id) { Object.assign(H, { left: W / 2 + 'px', top: V / 2 + 'px', width: 0, height: 0, opacity: 0 }); H.opacity = 1; $('hole').style.outline = 'none'; }
  else {
    const r = $(id).getBoundingClientRect(), g = 6; Object.assign(H, { left: r.left - g + 'px', top: r.top - g + 'px', width: r.width + 2 * g + 'px', height: r.height + 2 * g + 'px' });
    if (r.right + cw + 24 < W) { x = r.right + 18; y = r.top; } else if (r.left - cw - 24 > 0) { x = r.left - cw - 18; y = r.top; } else if (r.bottom + ch + 24 < V) y = r.bottom + 18; else y = r.top - ch - 18;
    x = Math.min(W - cw - 12, Math.max(12, x)); y = Math.min(V - ch - 12, Math.max(12, y));
  }
  C.style.left = x + 'px'; C.style.top = y + 'px';
}
$('start').onclick = () => { back = $('start'); if (mode !== 'demo') setMode('demo'); tour(0); };
$('t-f').onclick = () => { if (step === TOUR.length - 1) { tour(-1); openDlg('server'); } else tour(step + 1); }; $('t-b').onclick = () => tour(step - 1); $('t-x').onclick = () => tour(-1);
addEventListener('keydown', e => { if (tourOn) { if (e.key === 'Escape') tour(-1); if (e.key === 'ArrowRight') $('t-f').click(); if (e.key === 'ArrowLeft' && step) tour(step - 1); } });
addEventListener('resize', () => { place(); if (map) map.setPadding(pad()); });

/* ---------- run ---------- */
let prev = 0;
function frame(now) {
  const dt = Math.min(.25, (now - prev) / 1000); prev = now;
  if (mode === 'demo') for (const id of IDS) {
    const j = J[id], s = S.demo[id];
    if (playing && !picking && !(s.guard && s.guard.held)) {
      if (j.now < j.total) j.now = Math.min(j.total, j.now + dt * rate); else if ((j.wait += dt) > 10) restart(id);
    }
    demoAt(id); const seen = j.now >= j.total ? j.idx.length : j.idx.filter(i => i <= j.a).length; if (seen > j.seen) say(id, `reached ${j.stops[seen - 1][0]}`); j.seen = seen; check(id);
  }
  paint(now); requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => ({ bag, mode, rate, now: IDS.map(i => J[i].now) }));
buildMap(f => { $('waitp').textContent = `Loading the hills of Ella, ${Math.round(f * 100)}%`; }).then(b => {
  setup(b); const go = d => {
    if (d?.now) { d.now.forEach((n, i) => { J[IDS[i]].now = n; }); rate = d.rate; }
    tab('bag'); showPlay(); map.setPadding(pad()); body.dataset.bag = bag; paint(performance.now(), true); drawLog(); map.jumpTo({ center: cur().pos, zoom: 14.7, pitch: 60, bearing: 30 }); if (d?.bag && d.bag !== bag) pick(d.bag); if (d?.mode === 'live') setMode('live');
    $('wait').classList.add('off'); requestAnimationFrame(t => { prev = t; frame(t); }); if (!store.get('seen')) tour(0);
  };
  window.claude?.hot?.ready ? window.claude.hot.ready(go) : go();
}).catch(e => { console.error(e); $('waitp').textContent = /webgl/i.test(e.message) ? 'This browser cannot draw the 3D map. Try Chrome or Safari.' : 'The map did not load. Check the internet and open the page again.'; });
