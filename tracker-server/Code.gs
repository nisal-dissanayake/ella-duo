/**
 * Ceylon Ella Co. live tracker: server.
 * Lives in its own Google Apps Script project (not the emergency QR one).
 * 1. Run setup() once. The owner PIN appears in the Execution log.
 * 2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * Every request needs the owner PIN, so opening the address shows nothing.
 */
const BAGS = ['arch', 'peak'];
const TRAIL_MAX = 500;            // points kept per bag
const TRAIL_SECONDS = 21600;      // the trail is forgotten after 6 hours without new points
const PULL_SECONDS = 5;           // ask the tracker service at most this often
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Run once. Running it again shows the same PIN. */
function setup() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('pin')) p.setProperty('pin', newPin_());
  console.log('Owner PIN: ' + p.getProperty('pin'));
}

/** Run this if somebody else learned the PIN. */
function changePin() {
  PropertiesService.getScriptProperties().setProperty('pin', newPin_());
  setup();
}

function newPin_() {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid());
  let s = '';
  for (let i = 0; i < 10; i++) s += LETTERS[(bytes[i] + 256) % 256 % LETTERS.length] + (i === 4 ? '-' : '');
  return s;
}

/** Opening the address in a browser only says that the server is on. */
function doGet() { return json_({ ok: true, service: 'ella-tracker' }); }

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, reason: 'bad_request' }); }
  if (!d || typeof d !== 'object') return json_({ ok: false, reason: 'bad_request' });
  const pin = PropertiesService.getScriptProperties().getProperty('pin');
  if (!pin) return json_({ ok: false, reason: 'not_set_up' });
  if (clean_(d.pin) !== clean_(pin)) return json_({ ok: false, reason: 'wrong_pin' });
  if (d.action === 'read') return json_({ ok: true, now: Date.now(), bags: BAGS.map(read_) });
  if (BAGS.indexOf(d.bag) < 0) return json_({ ok: false, reason: 'bad_request' });
  if (d.action === 'send') return json_(send_(d));
  if (d.action === 'connect') return json_(connect_(d));
  if (d.action === 'erase') return json_(erase_(d.bag));
  return json_({ ok: false, reason: 'bad_request' });
}

function clean_(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

/** Position from the phone inside the bag. */
function send_(d) {
  if (config_(d.bag).source !== 'phone') return { ok: false, reason: 'other_source' };
  const point = point_(d);
  if (!point) return { ok: false, reason: 'bad_point' };
  store_(d.bag, point);
  return { ok: true };
}

/** Choose where a bag's position comes from. A token is saved here and never sent back to any page. */
function connect_(d) {
  const old = config_(d.bag);
  if (d.source === 'phone') { saveConfig_(d.bag, { source: 'phone' }); return { ok: true }; }
  if (d.source !== 'flespi' && d.source !== 'traccar') return { ok: false, reason: 'bad_request' };
  const c = { source: d.source, device: String(d.device || '').trim(), token: String(d.token || '').trim() || old.token || '' };
  if (!/^\d{1,12}$/.test(c.device)) return { ok: false, reason: 'bad_device' };
  if (!c.token) return { ok: false, reason: 'no_token' };
  if (c.source === 'traccar') {
    c.server = String(d.server || '').trim().replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(c.server)) return { ok: false, reason: 'bad_server' };
    if (!d.token && old.server !== c.server) return { ok: false, reason: 'no_token' };   // never send a saved token to a new server
  } else if (!d.token && old.source !== 'flespi') return { ok: false, reason: 'no_token' };
  let point;
  try { point = pull_(c); } catch (err) { return { ok: false, reason: String(err.message || err).slice(0, 80) }; }
  saveConfig_(d.bag, c);
  if (point) store_(d.bag, point);
  return { ok: true, position: !!point };
}

function erase_(bag) {
  PropertiesService.getScriptProperties().deleteProperty('last-' + bag);
  CacheService.getScriptCache().remove('trail-' + bag);
  return { ok: true };
}

function read_(bag) {
  const c = config_(bag);
  let problem = '';
  if (c.source !== 'phone') {
    const cache = CacheService.getScriptCache(), key = 'pulled-' + bag;
    const before = cache.get(key);
    if (before === null) {
      cache.put(key, '', PULL_SECONDS);
      try { const point = pull_(c); if (point) store_(bag, point); }
      catch (err) { problem = String(err.message || err).slice(0, 80); cache.put(key, problem, PULL_SECONDS); }
    } else problem = before;
  }
  const last = PropertiesService.getScriptProperties().getProperty('last-' + bag);
  const trail = CacheService.getScriptCache().get('trail-' + bag);
  return { id: bag, source: c.source, last: last ? JSON.parse(last) : null, trail: trail ? JSON.parse(trail) : [], problem: problem };
}

/** Asks the tracker service for the newest position. */
function pull_(c) {
  if (c.source === 'flespi') {
    const r = get_('https://flespi.io/gw/devices/' + c.device + '/telemetry/all', 'FlespiToken ' + c.token);
    const t = r.result && r.result[0] && r.result[0].telemetry;
    if (!t || !t['position.latitude']) return null;
    const v = function (k) { return t[k] ? t[k].value : null; };
    const speed = v('position.speed');
    return point_({ lat: v('position.latitude'), lon: v('position.longitude'), alt: v('position.altitude'), speed: speed === null ? null : speed / 3.6,
      course: v('position.direction'), battery: v('battery.level'), sats: v('position.satellites'), ts: t['position.latitude'].ts * 1000 });
  }
  const list = get_(c.server + '/api/positions?deviceId=' + c.device, 'Bearer ' + c.token);
  const p = Array.isArray(list) && list[0];
  if (!p) return null;
  const a = p.attributes || {};
  return point_({ lat: p.latitude, lon: p.longitude, alt: p.altitude, speed: p.speed * 0.514444, course: p.course, acc: p.accuracy || null,
    battery: a.batteryLevel, sats: a.sat, ts: new Date(p.fixTime).getTime() });
}

function get_(url, auth) {
  const r = UrlFetchApp.fetch(url, { headers: { Authorization: auth, Accept: 'application/json' }, muteHttpExceptions: true, followRedirects: false });
  const code = r.getResponseCode();
  if (code === 401 || code === 403) throw new Error('token_refused');
  if (code !== 200) throw new Error('service_' + code);
  return JSON.parse(r.getContentText());
}

/** Checks a position and keeps only the fields we use. */
function point_(d) {
  const n = function (v, lo, hi) { return typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : null; };
  const lat = n(d.lat, -90, 90), lon = n(d.lon, -180, 180), ts = n(d.ts, 1.6e12, Date.now() + 120000);
  if (lat === null || lon === null || ts === null || (lat === 0 && lon === 0)) return null;
  return { lat: lat, lon: lon, ts: ts, alt: n(d.alt, -500, 9000), speed: n(d.speed, 0, 400), course: n(d.course, 0, 360),
    acc: n(d.acc, 0, 1e5), battery: n(d.battery, 0, 100), sats: n(d.sats, 0, 99) };
}

function store_(bag, point) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return;
  try {
    const p = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache();
    const last = JSON.parse(p.getProperty('last-' + bag) || 'null');
    if (last && last.ts >= point.ts) return;
    p.setProperty('last-' + bag, JSON.stringify(point));
    const trail = JSON.parse(cache.get('trail-' + bag) || '[]');
    trail.push([+point.lon.toFixed(6), +point.lat.toFixed(6), point.alt === null ? null : Math.round(point.alt), point.ts]);
    cache.put('trail-' + bag, JSON.stringify(trail.slice(-TRAIL_MAX)), TRAIL_SECONDS);
  } finally { lock.releaseLock(); }
}

function config_(bag) { return JSON.parse(PropertiesService.getScriptProperties().getProperty('config-' + bag) || '{"source":"phone"}'); }
function saveConfig_(bag, c) {
  if (config_(bag).source !== c.source || config_(bag).device !== c.device) erase_(bag);
  PropertiesService.getScriptProperties().setProperty('config-' + bag, JSON.stringify(c));
  CacheService.getScriptCache().remove('pulled-' + bag);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
