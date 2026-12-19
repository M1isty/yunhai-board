{
// 山海騎旅：機車路線、規劃（A→B、環島、挑戰）、景點、收藏／打卡／車庫保養
// 資料：routes-data.js（路線）、routes-qiyu.js（從騎遇定期加入的路線）、ride-spots.js（景點）、model.js（雲海景點與預報公式）、cams.js（攝影機）
// 個人資料（收藏、打卡、行程、車庫、設定）只存在這台裝置的瀏覽器（localStorage，前綴 ride.）
const VER = '1.0.0';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('ride.' + k)); return v ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem('ride.' + k, JSON.stringify(v)); } catch (e) {} };
let toastT; const toast = m => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2200); };
const hav = (a, b, c, d) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

// ---------- 語言 ----------
const I18N = {
  zh: { brand: '山海騎旅・台灣路線', toBoard: '出景看板', explore: '探索路線', plan: '規劃', spots: '騎乘景點', fav: '收藏', tabExplore: '探索', tabPlan: '規劃', tabSpots: '景點', tabFav: '收藏',
    searchRoute: '搜尋路線、地名、公路或 #08', searchSpot: '搜尋景點或地名', goLoop: '⇄ 1–7 日環島', goChallenge: '⚑ 經典挑戰', goAB: '⇄ 規劃自己的 A → B',
    area: '地區', all: '全部', N: '北部', C: '中部', S: '南部', E: '東部', depart: '出發', now: '現在出發', h2: '2 小時後', h4: '4 小時後', tmr: '明天早上 7 點',
    near: '離我最近', dry: '只看無雨', time: '騎乘時間', dist: '騎乘距離', any: '不限', cloudOnly: '經過雲海景點', noImg: '無圖', small: '小圖', large: '大圖',
    rainFree: '近期無雨', of: '／', routesUnit: '條', spotsUnit: '個', match: n => `符合 ${n} 條／全部 ${ROUTES.length} 條`, matchSpot: n => `符合 ${n} 個／全部 ${ALLSPOTS.length} 個`,
    dry0: '目前無雨', rain: '可能下雨', km: '公里', about: '約', hr: '小時', min: '分鐘', fromYou: '距你', loop: '環線', ridden: '已騎過', cloudSpots: '雲海景點',
    nav: 'Google 導航', cams: '沿線即時影像', gas: '附近加油站', favAdd: '收藏', favDel: '取消收藏', checkin: '打卡：我騎過了', note: '注意', roads: '公路', pts: '經過',
    wxAlong: '沿線天氣', close: '關閉', type: '類型', locErr: '拿不到你的位置，請允許定位。', loading: '載入中…', wxErr: '天氣暫時抓不到', setFrom: '設為起點', setTo: '設為終點',
    favs: '我的收藏', none: '還沒有', rides: '騎乘紀錄（打卡）', plans: '自訂行程', garage: '車庫保養', settings: '外觀、版面與語言', backup: '本機資料備份與還原',
    backupNote: '所有收藏、騎乘打卡、車庫保養與自訂行程都只存在這台裝置的瀏覽器。換手機或清除瀏覽資料前，先匯出備份檔留存。', exp: '匯出備份檔', imp: '匯入還原',
    light: '淺色調', dark: '暗色調', auto: '跟隨系統', layout: '版面', theme: '顏色', lang: '語言', imported: '已還原，重新整理中…', badFile: '這不是有效的備份檔',
    nextSlot: '下一個時段', sea: '雲海', fire: '火燒雲', morning: '明早', evening: '今晚', today: '今早' },
  en: { brand: 'Mountain & Sea Rides · Taiwan', toBoard: 'Cloud board', explore: 'Explore routes', plan: 'Plan', spots: 'Riding spots', fav: 'Saved', tabExplore: 'Explore', tabPlan: 'Plan', tabSpots: 'Spots', tabFav: 'Saved',
    searchRoute: 'Search route, place, road or #08', searchSpot: 'Search spots or places', goLoop: '⇄ 1–7 day island loop', goChallenge: '⚑ Classic challenges', goAB: '⇄ Plan my own A → B',
    area: 'Region', all: 'All', N: 'North', C: 'Central', S: 'South', E: 'East', depart: 'Depart', now: 'Leave now', h2: 'In 2 h', h4: 'In 4 h', tmr: 'Tomorrow 7 am',
    near: 'Nearest', dry: 'Dry only', time: 'Ride time', dist: 'Distance', any: 'Any', cloudOnly: 'Passes cloud-sea spots', noImg: 'No map', small: 'Small', large: 'Large',
    rainFree: 'Dry soon', of: ' / ', routesUnit: 'routes', spotsUnit: 'spots', match: n => `${n} of ${ROUTES.length} routes`, matchSpot: n => `${n} of ${ALLSPOTS.length} spots`,
    dry0: 'No rain now', rain: 'Rain likely', km: 'km', about: '~', hr: 'h', min: 'min', fromYou: 'from you', loop: 'Loop', ridden: 'Ridden', cloudSpots: 'cloud-sea spots',
    nav: 'Google Maps', cams: 'Live cams', gas: 'Gas nearby', favAdd: 'Save', favDel: 'Unsave', checkin: 'Check in: I rode it', note: 'Note', roads: 'Roads', pts: 'Via',
    wxAlong: 'Weather along the way', close: 'Close', type: 'Type', locErr: 'Location unavailable. Please allow location access.', loading: 'Loading…', wxErr: 'Weather unavailable', setFrom: 'Set as start', setTo: 'Set as end',
    favs: 'Saved', none: 'Nothing yet', rides: 'Ride log (check-ins)', plans: 'Saved plans', garage: 'Garage & maintenance', settings: 'Look, layout & language', backup: 'Backup & restore',
    backupNote: 'Saved items, check-ins, maintenance logs and plans live only in this browser. Export a backup before switching phones or clearing data.', exp: 'Export backup', imp: 'Import backup',
    light: 'Light', dark: 'Dark', auto: 'System', layout: 'Layout', theme: 'Theme', lang: 'Language', imported: 'Restored, reloading…', badFile: 'Not a valid backup file',
    nextSlot: 'Next window', sea: 'Cloud sea', fire: 'Burning clouds', morning: 'Tomorrow am', evening: 'Tonight', today: 'This am' },
};
const P = Object.assign({ layout: 'small', theme: 'auto', lang: 'zh' }, load('prefs', {}));
const t = k => (I18N[P.lang] || I18N.zh)[k] ?? I18N.zh[k] ?? k;
const fmtMin = m => { if (m == null) return '–'; const h = Math.floor(m / 60), mm = m % 60; return P.lang === 'en' ? `${h ? h + ' h ' : ''}${mm} min` : `${h ? h + ' 小時 ' : ''}${mm} 分鐘`; };
const areaName = a => t(a);

// ---------- 資料 ----------
const ROUTES = [...(window.ROUTES || []), ...(window.ROUTES_QIYU || [])].map((r, i) => ({ ...r, no: String(i + 1).padStart(2, '0') }));
const CLOUD = (typeof SPOTS !== 'undefined' ? SPOTS : []).map(s => ({ id: 'c:' + s[0], sid: s[0], name: s[1], area: s[5], type: 'cloud', lat: s[2], lon: s[3], alt: s[4] }));
const ALLSPOTS = [...(window.RIDE_SPOTS || []), ...CLOUD];
const spotById = id => ALLSPOTS.find(s => s.id === id);
// 照片：景點照片來自 Wikimedia Commons（spot-photos.js），雲海、火燒雲是我們鏡頭最近一次拍到的（best-shots.js，只有公開看板上有）
const PHOTOS = window.SPOT_PHOTOS || {}, BEST = window.BEST_SHOTS || {};
const md = d => d.slice(5).replace(/^0/, '').replace('-0', '/').replace('-', '/');
function photoGallery(s) {
  const en = P.lang === 'en', ph = PHOTOS[s.id], b = s.type === 'cloud' && BEST[s.sid] || {}, out = [];
  if (ph) out.push(`<figure><a href="${esc(ph.src)}" target="_blank" rel="noopener"><img src="${esc(ph.u)}" alt="${esc(s.name)}" loading="lazy" referrerpolicy="no-referrer"></a><figcaption>${en ? 'Photo' : '照片'}：${esc(ph.by)}／${esc(ph.lic)}（Wikimedia Commons）</figcaption></figure>`);
  for (const k of ['sea', 'fire']) { const x = b[k]; if (x) out.push(`<figure><img src="${esc(x.u)}" alt="${esc(s.name)}" loading="lazy"><figcaption>${en ? (k === 'sea' ? 'Latest sea of clouds' : 'Latest fire clouds') : '最近一次拍到的' + (k === 'sea' ? '雲海' : '火燒雲')}：${md(x.date)} ${en ? (x.slot === 'am' ? 'sunrise' : 'sunset') : (x.slot === 'am' ? '清晨' : '傍晚')}・${esc(x.cam)}</figcaption></figure>`); }
  return out.length ? `<div class="phs">${out.join('')}</div>` : '';
}
const cardPhoto = s => { const ph = PHOTOS[s.id], b = s.type === 'cloud' && BEST[s.sid], u = ph ? ph.u : b && (b.sea || b.fire) ? (b.sea || b.fire).u : null; return u ? `<img class="ph" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''; };
const routeById = id => ROUTES.find(r => r.id === id);
const TYPES = { cloud: ['☁', '雲海', 'Cloud sea'], pass: ['⛰', '埡口高山', 'Mountain pass'], light: ['🗼', '燈塔極點', 'Lighthouse'], coast: ['🌊', '海岸', 'Coast'], view: ['👀', '觀景', 'Viewpoint'], town: ['🏮', '老街小鎮', 'Old street'], forest: ['🌲', '森林遊樂區', 'Forest park'], lake: ['💧', '湖泊水庫', 'Lake'], station: ['🚉', '車站', 'Station'], spring: ['♨', '溫泉', 'Hot spring'] };
const typeName = k => (TYPES[k] || ['', k, k])[P.lang === 'en' ? 2 : 1];
const mid = r => r.shape[Math.floor(r.shape.length / 2)];

// ---------- 個人資料 ----------
const FAV = Object.assign({ routes: [], spots: [] }, load('favs', {}));
let RIDES = load('rides', []);      // [{kind, id, date, note}]
let PLANS = load('plans', []);      // [{name, from, to, via, km, min, date}]
let GARAGE = load('garage', []);    // [{id, name, odo, logs:[{date, km, item, cost, note}]}]
const isFav = (k, id) => FAV[k].includes(id);
const toggleFav = (k, id) => { const a = FAV[k]; const i = a.indexOf(id); if (i < 0) a.push(id); else a.splice(i, 1); save('favs', FAV); toast(i < 0 ? '♥ ' + t('favAdd') : t('favDel')); };
const ridden = (kind, id) => RIDES.some(r => r.kind === kind && r.id === id);

// ---------- 外觀 ----------
function applyPrefs() {
  document.documentElement.lang = P.lang === 'en' ? 'en' : 'zh-Hant';
  if (P.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = P.theme;
  document.body.dataset.layout = P.layout;
  document.querySelectorAll('[data-i18n]').forEach(e => e.textContent = t(e.dataset.i18n));
  document.querySelectorAll('[data-i18n-ph]').forEach(e => e.placeholder = t(e.dataset.i18nPh));
  $('btnLang').textContent = P.lang === 'en' ? '中' : 'EN';
  $('btnTheme').textContent = P.theme === 'dark' ? '☀' : '☾';
  $('btnLayout').textContent = { none: '≡', small: '▤', large: '▦' }[P.layout];
  $('btnLayout').title = t(P.layout === 'none' ? 'noImg' : P.layout);
  save('prefs', P);
}

// ---------- 天氣（Open-Meteo：現在氣溫、未來降雨機率） ----------
let WX = {};   // key -> {temp, pp:[...]}；pp[0] = 現在這一小時
let wxAt = 0;
const wxKey = (la, lo) => la.toFixed(2) + ',' + lo.toFixed(2);
async function fetchWx(points) {
  const need = points.filter(([la, lo]) => !WX[wxKey(la, lo)]);
  for (let i = 0; i < need.length; i += 80) {
    const part = need.slice(i, i + 80);
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${part.map(p => p[0].toFixed(3)).join(',')}&longitude=${part.map(p => p[1].toFixed(3)).join(',')}&current=temperature_2m&hourly=precipitation_probability&forecast_hours=36&timezone=Asia%2FTaipei`;
    const j = await (await fetch(u)).json();
    (Array.isArray(j) ? j : [j]).forEach((d, k) => { WX[wxKey(part[k][0], part[k][1])] = { temp: d.current ? d.current.temperature_2m : null, pp: (d.hourly && d.hourly.precipitation_probability) || [] }; });
  }
  wxAt = Date.now();
}
const OFFS = { now: 0, h2: 2, h4: 4, tmr: null };
function offH() { const o = ST.depart; if (o !== 'tmr') return OFFS[o]; const n = new Date(Date.now() + 8 * 3600e3); return 24 - n.getUTCHours() + 7; }
// 出發後 3 小時內最大降雨機率
function rainAt(la, lo) { const w = WX[wxKey(la, lo)]; if (!w || !w.pp.length) return null; const h = offH(); const s = w.pp.slice(h, h + 3); return s.length ? Math.max(...s) : null; }
function wxChip(la, lo) {
  const w = WX[wxKey(la, lo)], p = rainAt(la, lo);
  if (!w || p == null) return `<span class="wx na">☁ ${t('loading')}</span>`;
  const temp = w.temp != null && ST.depart === 'now' ? `・${Math.round(w.temp)}°C` : '';
  return p >= 40 ? `<span class="wx rain">☂ ${t('rain')} ${p}%${temp}</span>` : `<span class="wx">☀ ${t('dry0')} ${p}%${temp}</span>`;
}

// ---------- 位置 ----------
let ME = null;
function locate() { return new Promise((ok, no) => { if (ME) return ok(ME); if (!navigator.geolocation) return no(); navigator.geolocation.getCurrentPosition(p => { ME = [p.coords.latitude, p.coords.longitude]; ok(ME); }, no, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }); }); }
const routeDist = r => ME ? Math.min(...r.shape.map(([a, b]) => hav(ME[0], ME[1], a, b))) : null;

// ---------- 地圖（SVG） ----------
const COAST = [[121.51, 25.29], [121.6, 25.25], [121.75, 25.15], [121.92, 25.13], [122, 25.01], [121.88, 24.85], [121.83, 24.62], [121.86, 24.45], [121.75, 24.2], [121.62, 24], [121.58, 23.75], [121.5, 23.45], [121.42, 23.15], [121.3, 22.88], [121.17, 22.7], [120.95, 22.45], [120.9, 22.2], [120.88, 21.95], [120.83, 21.9], [120.72, 21.95], [120.7, 22.1], [120.6, 22.3], [120.45, 22.48], [120.28, 22.62], [120.18, 22.85], [120.1, 23.05], [120.12, 23.3], [120.15, 23.55], [120.25, 23.8], [120.4, 24.1], [120.55, 24.35], [120.7, 24.6], [120.88, 24.8], [121, 24.98], [121.15, 25.08], [121.38, 25.16]];
// shape：[[緯, 經], ...]；pts：標記點 [[名, 緯, 經], ...]
function svgMap(shape, pts, { W = 320, H = 140, island = false } = {}) {
  let la0, la1, lo0, lo1;
  if (island) { la0 = 21.85; la1 = 25.35; lo0 = 119.95; lo1 = 122.05; }
  else { const la = shape.map(p => p[0]), lo = shape.map(p => p[1]); la0 = Math.min(...la); la1 = Math.max(...la); lo0 = Math.min(...lo); lo1 = Math.max(...lo); }
  const k = Math.cos((la0 + la1) / 2 * Math.PI / 180), pad = island ? 14 : 24; // 留空間給起終點名稱
  const sx = (W - 2 * pad) / Math.max(1e-6, (lo1 - lo0) * k), sy = (H - 2 * pad) / Math.max(1e-6, la1 - la0), s = Math.min(sx, sy);
  const ox = (W - (lo1 - lo0) * k * s) / 2, oy = (H - (la1 - la0) * s) / 2;
  const X = lo => (ox + (lo - lo0) * k * s).toFixed(1), Y = la => (oy + (la1 - la) * s).toFixed(1);
  const coast = island ? `<polygon points="${COAST.map(([lo, la]) => X(lo) + ',' + Y(la)).join(' ')}" fill="var(--card)" stroke="var(--line)"/>` : '';
  const line = `<polyline points="${shape.map(([la, lo]) => X(lo) + ',' + Y(la)).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="${island ? 2.5 : 3.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const dots = (pts || []).map(([n, la, lo], i, a) => `<circle cx="${X(lo)}" cy="${Y(la)}" r="${i === 0 || i === a.length - 1 ? 4.5 : 3}" fill="${i === 0 ? 'var(--acc)' : 'var(--card)'}" stroke="var(--acc)" stroke-width="2"/>`).join('');
  const label = island ? '' : (pts || []).filter((p, i, a) => i === 0 || i === a.length - 1).map(([n, la, lo]) => `<text x="${X(lo)}" y="${+Y(la) - 8}" font-size="11" text-anchor="middle" fill="var(--ink)" stroke="var(--soft)" stroke-width="3" paint-order="stroke">${esc(n)}</text>`).join('');
  return `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="路線圖">${coast}${line}${dots}${label}</svg>`;
}

// ---------- 測速照相（警政署開放資料，speedcams.js） ----------
const SC = (window.SPEEDCAMS && window.SPEEDCAMS.list) || [];
// 點到折線的最短距離（公里，平面近似）
function distToLine(la, lo, shape) {
  const k = Math.cos(la * Math.PI / 180) * 111.32, K = 110.57; let best = 1e9;
  for (let i = 0; i < shape.length - 1; i++) {
    const ax = shape[i][1] * k, ay = shape[i][0] * K, bx = shape[i + 1][1] * k, by = shape[i + 1][0] * K, px = lo * k, py = la * K;
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; let u = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; u = Math.max(0, Math.min(1, u));
    const d = Math.hypot(px - (ax + u * dx), py - (ay + u * dy)); if (d < best) best = d;
  }
  return shape.length === 1 ? hav(la, lo, shape[0][0], shape[0][1]) : best;
}
const scCache = new Map();
// 沿線測速點：離路線 250 公尺內（路線形狀是簡化過的，所以放寬一點）
function camsAlong(shape, key) {
  if (key && scCache.has(key)) return scCache.get(key);
  const la = shape.map(p => p[0]), lo = shape.map(p => p[1]);
  const a0 = Math.min(...la) - .01, a1 = Math.max(...la) + .01, o0 = Math.min(...lo) - .01, o1 = Math.max(...lo) + .01;
  const out = SC.filter(c => c[0] > a0 && c[0] < a1 && c[1] > o0 && c[1] < o1 && distToLine(c[0], c[1], shape) < .25);
  if (key) scCache.set(key, out);
  return out;
}
function camsList(list) {
  if (!SC.length) return '';
  const L = P.lang === 'en';
  return `<h3>📷 ${L ? 'Speed cameras along the way' : '沿線測速照相'}（${list.length}）</h3>
    ${list.length ? `<div class="list">${list.slice(0, 40).map(c => `<div class="li"><b>${c[2] ? c[2] + ' km/h' : '–'}</b><span class="grow">${esc(c[4])}<br><span class="note">${esc(c[5])}｜${esc(c[3])}</span></span><a class="ib" href="${gmapTo(c[0], c[1])}" target="_blank" rel="noopener" aria-label="地圖">📍</a></div>`).join('')}</div>${list.length > 40 ? `<p class="note">${L ? 'Showing first 40.' : '只列前 40 筆。'}</p>` : ''}` : `<p class="note">${L ? 'No fixed speed cameras found along this route.' : '這條路線沿線沒有找到固定式測速點。'}</p>`}
    <p class="note">${L ? 'Fixed speed enforcement points from the National Police Agency open data' : '資料：警政署「測速執法設置點」開放資料'}（${esc(window.SPEEDCAMS.updated)}）${L ? '. Mobile speed traps are not included. Always follow the posted limits.' : '。不含移動式測速；部分點位是闖紅燈照相。請依速限騎乘。'}</p>`;
}

// ---------- 測速提醒（騎乘中開著畫面） ----------
const RD = { on: false, watch: null, lock: null, ctx: null, last: null, prev: new Map(), told: new Map(), voice: load('radarVoice', true) };
function beep(times) {
  try { const c = RD.ctx; if (!c) return; for (let i = 0; i < times; i++) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1180; o.connect(g); g.connect(c.destination); const t0 = c.currentTime + i * .28; g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.4, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + .22); o.start(t0); o.stop(t0 + .24); } } catch (e) {}
}
function say(text) { if (!RD.voice || !window.speechSynthesis) return; try { const u = new SpeechSynthesisUtterance(text); u.lang = P.lang === 'en' ? 'en-US' : 'zh-TW'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
function radarBanner(spd, cam, d, warn) {
  const L = P.lang === 'en', b = $('radar'); b.hidden = false; b.classList.toggle('warn', !!warn);
  b.innerHTML = `<span class="spd">${spd == null ? '–' : Math.round(spd)}<small> km/h</small></span>
    <span class="msg">${cam ? `📷 ${L ? 'Camera in' : '前方'} ${Math.round(d * 1000)} m｜${L ? 'limit' : '速限'} ${cam[2] || '–'}<small>${esc(cam[4])}</small>` : `${L ? 'Watching for speed cameras' : '測速提醒中'}<small>${L ? 'Keep this page open while riding' : '騎乘時保持這個畫面開著'}</small>`}</span>
    <button type="button" id="radarVoice">${RD.voice ? '🔊' : '🔇'}</button><button type="button" id="radarStop">${L ? 'Stop' : '停止'}</button>`;
}
function onPos(p) {
  const la = p.coords.latitude, lo = p.coords.longitude, now = Date.now();
  let spd = p.coords.speed != null && !isNaN(p.coords.speed) ? p.coords.speed * 3.6 : null;
  if (spd == null && RD.last) { const dt = (now - RD.last.t) / 3600e3; if (dt > 0) spd = hav(RD.last.la, RD.last.lo, la, lo) / dt; }
  RD.last = { la, lo, t: now };
  // 1 公里內的測速點，取正在接近的最近一支
  const near = SC.map(c => [c, hav(la, lo, c[0], c[1])]).filter(x => x[1] < 1).sort((a, b) => a[1] - b[1]);
  let show = null;
  for (const [c, d] of near) {
    const k = c[0] + ',' + c[1], pd = RD.prev.get(k); RD.prev.set(k, d);
    if (pd != null && d >= pd) continue; // 沒有在接近（已經過了或在後面）
    show = [c, d];
    const told = RD.told.get(k) || 0, L = P.lang === 'en';
    if (d < .5 && told < 1) { RD.told.set(k, 1); navigator.vibrate && navigator.vibrate([200, 100, 200]); beep(2); say(L ? `Speed camera in ${Math.round(d * 10) * 100} meters, limit ${c[2] || ''}` : `前方 ${Math.round(d * 10) * 100} 公尺 測速照相，速限 ${c[2] || ''}`); }
    if (d < .2 && told < 2) { RD.told.set(k, 2); navigator.vibrate && navigator.vibrate([400]); beep(3); if (spd != null && c[2] && spd > c[2]) say(L ? 'Slow down' : '請減速'); }
    break;
  }
  for (const k of [...RD.told.keys()]) if ((RD.prev.get(k) ?? 9) > 1.2) RD.told.delete(k); // 遠離後重置，下次經過會再提醒
  radarBanner(spd, show && show[0], show && show[1], show && show[0][2] && spd != null && spd > show[0][2]);
}
async function radarStart() {
  if (!SC.length) return toast(P.lang === 'en' ? 'Speed camera data unavailable' : '沒有測速資料');
  if (!navigator.geolocation) return toast(t('locErr'));
  try { RD.ctx = RD.ctx || new (window.AudioContext || window.webkitAudioContext)(); RD.ctx.resume && RD.ctx.resume(); } catch (e) {}
  try { RD.lock = await navigator.wakeLock.request('screen'); } catch (e) {}
  RD.watch = navigator.geolocation.watchPosition(onPos, () => toast(t('locErr')), { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });
  RD.on = true; radarBanner(null, null, 0, false); $('btnRadar').classList.add('on');
  say(P.lang === 'en' ? 'Speed camera alerts on' : '測速提醒開始');
}
function radarStop() {
  if (RD.watch != null) navigator.geolocation.clearWatch(RD.watch);
  try { RD.lock && RD.lock.release(); } catch (e) {}
  Object.assign(RD, { on: false, watch: null, lock: null, last: null }); RD.prev.clear(); RD.told.clear();
  $('radar').hidden = true; $('btnRadar').classList.remove('on');
}
document.addEventListener('visibilitychange', async () => { if (RD.on && document.visibilityState === 'visible') { try { RD.lock = await navigator.wakeLock.request('screen'); } catch (e) {} } });

// ---------- 連結 ----------
const gmapDir = pts => { const o = pts[0], d = pts[pts.length - 1], w = pts.slice(1, -1).slice(0, 8); return `https://www.google.com/maps/dir/?api=1&origin=${o[1]},${o[2]}&destination=${d[1]},${d[2]}${w.length ? '&waypoints=' + w.map(p => p[1] + ',' + p[2]).join('%7C') : ''}&travelmode=driving`; };
const gmapTo = (la, lo) => `https://www.google.com/maps/dir/?api=1&destination=${la},${lo}&travelmode=driving`;
const twlive = (la, lo) => `https://tw.live/nearby/?lat=${la.toFixed(4)}&lon=${lo.toFixed(4)}`;
const gas = (la, lo) => `https://www.google.com/maps/search/%E5%8A%A0%E6%B2%B9%E7%AB%99/@${la},${lo},13z`;

// ================= 探索 =================
const ST = Object.assign({ area: 'all', depart: 'now', near: false, dry: false, time: 'any', dist: 'any', cloud: false, road: 'all', q: '' }, load('explore', {}), { near: false });
const TIMES = { any: [0, 1e9], t1: [0, 60], t2: [60, 120], t4: [120, 240], t5: [240, 1e9] };
const DISTS = { any: [0, 1e9], d30: [0, 30], d60: [30, 60], d120: [60, 120], d999: [120, 1e9] };
function routeFilters() {
  const sel = (k, opts, label) => `<label class="chip">${label}<select data-f="${k}">${opts.map(([v, n]) => `<option value="${v}"${ST[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  $('routeFilters').innerHTML = [
    sel('area', [['all', `📍 ${t('area')}：${t('all')}`], ['N', t('N')], ['C', t('C')], ['S', t('S')], ['E', t('E')]], ''),
    sel('depart', [['now', `🕑 ${t('now')}`], ['h2', t('h2')], ['h4', t('h4')], ['tmr', t('tmr')]], ''),
    `<button class="chip" data-t="near" aria-pressed="${ST.near}" type="button">➤ ${t('near')}</button>`,
    `<button class="chip" data-t="dry" aria-pressed="${ST.dry}" type="button">☀ ${t('dry')}</button>`,
    `<button class="chip" data-t="cloud" aria-pressed="${ST.cloud}" type="button">☁ ${t('cloudOnly')}</button>`,
    sel('time', [['any', `⏱ ${t('time')}：${t('any')}`], ['t1', '< 1 ' + t('hr')], ['t2', '1–2 ' + t('hr')], ['t4', '2–4 ' + t('hr')], ['t5', '> 4 ' + t('hr')]], ''),
    sel('road', [['all', `🛣 ${P.lang === 'en' ? 'Road: all' : '道路：全部'}`], ['road', P.lang === 'en' ? 'Ordinary roads' : '一般道路'], ['fwy', P.lang === 'en' ? 'Expressways' : '快速道路']], ''),
    sel('dist', [['any', `📏 ${t('dist')}：${t('any')}`], ['d30', '< 30 ' + t('km')], ['d60', '30–60 ' + t('km')], ['d120', '60–120 ' + t('km')], ['d999', '> 120 ' + t('km')]], ''),
  ].join('');
}
function routeMatch(r) {
  if (ST.area !== 'all' && r.area !== ST.area) return false;
  const [a, b] = TIMES[ST.time]; if (r.min != null && (r.min < a || r.min >= b)) return false;
  const [c, d] = DISTS[ST.dist]; if (r.km < c || r.km >= d) return false;
  if (ST.cloud && !r.spots.length) return false;
  if (ST.road === 'fwy' && !r.fwy) return false;
  if (ST.road === 'road' && r.fwy) return false;
  if (ST.dry) { const m = mid(r), p = rainAt(m[0], m[1]); if (p == null || p >= 40) return false; }
  const q = ST.q.trim().toLowerCase();
  if (q) { const hay = ['#' + r.no, r.name, r.roads, r.note, ...r.pts.map(p => p[0])].join(' ').toLowerCase(); if (!hay.includes(q.replace(/^#0?/, '#').replace(/^#(\d)$/, '#0$1')) && !hay.includes(q)) return false; }
  return true;
}
function routeCard(r) {
  const m = mid(r), d = routeDist(r);
  return `<article class="card" tabindex="0" data-route="${r.id}">
    <div class="row"><span class="no">#${r.no}</span><span class="area">${areaName(r.area)}</span>${r.loop ? `<span class="tag">${t('loop')}</span>` : ''}${r.fwy ? `<span class="tag" style="border-color:var(--warn);color:var(--warn)">${P.lang === 'en' ? 'Expressway' : '快速道路'}</span>` : ''}${ridden('route', r.id) ? `<span class="tag acc">✓ ${t('ridden')}</span>` : ''}<button class="fav${isFav('routes', r.id) ? ' on' : ''}" data-fav="routes:${r.id}" type="button" aria-label="${t('favAdd')}">${isFav('routes', r.id) ? '♥' : '♡'}</button></div>
    <div class="name">${esc(r.name)}</div>
    <div class="sub">${esc(r.roads)}・${esc(r.pts[0][0])} → ${esc(r.pts[r.pts.length - 1][0])}</div>
    ${svgMap(r.shape, r.pts)}
    <div class="row">${wxChip(m[0], m[1])}${r.spots.length ? `<span class="tag acc">☁ ${r.spots.length} ${t('cloudSpots')}</span>` : ''}${SC.length ? `<span class="tag">📷 ${camsAlong(r.shape, r.id).length}</span>` : ''}</div>
    <div class="meta"><span>${t('about')} <b>${r.km}</b> ${t('km')}</span><span>${t('about')} ${fmtMin(r.min)}</span>${d != null ? `<span class="note">${t('fromYou')} ${Math.round(d)} ${t('km')}</span>` : ''}</div>
  </article>`;
}
function renderRoutes() {
  let rows = ROUTES.filter(routeMatch);
  if (ST.near && ME) rows = rows.map(r => [r, routeDist(r)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  $('routeCount').textContent = t('match')(rows.length);
  $('routeList').innerHTML = rows.length ? rows.map(routeCard).join('') : `<div class="empty">${P.lang === 'en' ? 'No routes match.' : '沒有符合條件的路線，放寬篩選看看。'}</div>`;
  const dry = ROUTES.filter(r => { const m = mid(r), p = rainAt(m[0], m[1]); return p != null && p < 40; }).length;
  $('rainPill').textContent = wxAt ? `${t('rainFree')} ${dry}${t('of')}${ROUTES.length} ${t('routesUnit')}` : t('loading');
  save('explore', { ...ST, near: false });
}

function routeSheet(id) {
  const r = routeById(id); if (!r) return;
  const m = mid(r);
  const along = [r.pts[0], [r.pts[Math.floor(r.pts.length / 2)][0], m[0], m[1]], r.pts[r.pts.length - 1]];
  fetchWx(along.map(p => [p[1], p[2]])).then(() => { const e = $('alongWx'); if (e) e.innerHTML = along.map(p => `<div><span>${esc(p[0])}</span>${wxChip(p[1], p[2])}</div>`).join(''); }).catch(() => {});
  const cloud = r.spots.map(sid => CLOUD.find(c => c.sid === sid)).filter(Boolean);
  openSheet(`<button class="ib close" data-close type="button">✕ ${t('close')}</button>
    <div class="row"><span class="no">#${r.no}</span><span class="area">${areaName(r.area)}</span></div>
    <h2 style="margin-top:4px">${esc(r.name)}</h2>
    <div class="note">${t('roads')}：${esc(r.roads)}</div>
    ${svgMap(r.shape, r.pts, { W: 640, H: 300 })}
    <div class="kv"><div><span>${t('dist')}</span><strong>${t('about')} ${r.km} ${t('km')}</strong></div><div><span>${t('time')}</span><strong>${fmtMin(r.min)}</strong></div><div><span>${t('pts')}</span><strong style="font-size:14px">${r.pts.map(p => esc(p[0])).join(' → ')}</strong></div></div>
    <h3>${t('wxAlong')}</h3><div class="kv" id="alongWx">${along.map(p => `<div><span>${esc(p[0])}</span>${wxChip(p[1], p[2])}</div>`).join('')}</div>
    ${r.note ? `<p><b>${t('note')}：</b>${esc(r.note)}</p>` : ''}
    ${cloud.length ? `<h3>☁ ${t('cloudSpots')}</h3><div class="chips">${cloud.map(c => `<button class="chip" data-spot="${c.id}" type="button">${esc(c.name)}</button>`).join('')}</div>` : ''}
    ${camsList(camsAlong(r.shape, r.id))}
    <div class="btns">
      <a class="btn" href="${gmapDir(r.pts)}" target="_blank" rel="noopener">🧭 ${t('nav')}</a>
      <a class="btn ghost" href="${twlive(m[0], m[1])}" target="_blank" rel="noopener">📹 ${t('cams')}</a>
      <a class="btn ghost" href="${gas(m[0], m[1])}" target="_blank" rel="noopener">⛽ ${t('gas')}</a>
      <button class="btn ghost" data-fav="routes:${r.id}" type="button">${isFav('routes', r.id) ? '♥ ' + t('favDel') : '♡ ' + t('favAdd')}</button>
      <button class="btn ghost" data-checkin="route:${r.id}" type="button">✓ ${t('checkin')}</button>
      <button class="btn ghost" data-abroute="${r.id}" type="button">⇄ A → B</button>
      <button class="btn ghost" data-share="route=${encodeURIComponent(r.id)}" data-title="${esc(r.name)}" type="button">🔗 ${P.lang === 'en' ? 'Share' : '分享'}</button>
    </div>
    <p class="note">${P.lang === 'en' ? 'Distance and time are estimates from OpenStreetMap routing. Motorcycles may not use national freeways.' : '距離、時間是用 OpenStreetMap 路網估算，僅供參考；機車不可上國道，部分快速道路也有限制。'}</p>`);
}

// ================= 景點 =================
const SS = Object.assign({ area: 'all', type: 'all', near: false, dry: false, q: '' }, load('spotsF', {}), { near: false });
let CF = null; // 雲海預報結果（model.js compute）
async function loadCloudForecast() {
  if (CF || typeof API === 'undefined') return;
  try { CF = await fetchAll(); } catch (e) { CF = null; }
}
function cloudNext(sid) {
  if (!CF) return null;
  const now = new Date(Date.now() + 8 * 3600e3), d = today(), h = now.getUTCHours() + now.getUTCMinutes() / 60;
  const tmr = new Date(Date.now() + 32 * 3600e3).toISOString().slice(0, 10);
  let day = d, slot = 'pm', lab = t('evening');
  if (h < 6) { slot = 'am'; lab = t('today'); } else if (h >= 18.5) { day = tmr; slot = 'am'; lab = t('morning'); }
  const v = CF.res[sid] && CF.res[sid][day] && CF.res[sid][day][slot];
  return v ? { lab, sea: v.sea, fire: v.fire } : null;
}
function spotFilters() {
  const opt = (v, n, cur) => `<option value="${v}"${cur === v ? ' selected' : ''}>${n}</option>`;
  $('spotFilters').innerHTML = `<label class="chip"><select data-sf="area">${opt('all', `📍 ${t('area')}：${t('all')}`, SS.area)}${['N', 'C', 'S', 'E'].map(a => opt(a, t(a), SS.area)).join('')}</select></label>
    <label class="chip"><select data-sf="type">${opt('all', `🏷 ${t('type')}：${t('all')}`, SS.type)}${Object.keys(TYPES).map(k => opt(k, TYPES[k][0] + ' ' + typeName(k), SS.type)).join('')}</select></label>
    <button class="chip" data-st="near" aria-pressed="${SS.near}" type="button">➤ ${t('near')}</button>
    <button class="chip" data-st="dry" aria-pressed="${SS.dry}" type="button">☀ ${t('dry')}</button>`;
}
function spotCard(s) {
  const d = ME ? hav(ME[0], ME[1], s.lat, s.lon) : null, cn = s.type === 'cloud' ? cloudNext(s.sid) : null;
  const k = s.type === 'cloud' ? 'spots' : 'spots';
  return `<article class="card" tabindex="0" data-spot="${s.id}">${cardPhoto(s)}
    <div class="row"><span class="no">${TYPES[s.type][0]} ${typeName(s.type)}</span><span class="area">${areaName(s.area)}</span>${ridden('spot', s.id) ? `<span class="tag acc">✓ ${t('ridden')}</span>` : ''}<button class="fav${isFav(k, s.id) ? ' on' : ''}" data-fav="spots:${s.id}" type="button" aria-label="${t('favAdd')}">${isFav(k, s.id) ? '♥' : '♡'}</button></div>
    <div class="name">${esc(s.name)}</div>
    ${s.alt ? `<div class="sub">${P.lang === 'en' ? 'Altitude' : '海拔'} ${s.alt} m</div>` : ''}
    <div class="row">${wxChip(s.lat, s.lon)}${cn ? `<span class="tag acc">${cn.lab} ${t('sea')} ${cn.sea}%｜${t('fire')} ${cn.fire}%</span>` : ''}</div>
    ${d != null ? `<div class="meta"><span>${t('fromYou')} <b>${Math.round(d)}</b> ${t('km')}</span></div>` : ''}
  </article>`;
}
function renderSpots() {
  const q = SS.q.trim().toLowerCase();
  let rows = ALLSPOTS.filter(s => (SS.area === 'all' || s.area === SS.area) && (SS.type === 'all' || s.type === SS.type) && (!q || s.name.toLowerCase().includes(q)) && (!SS.dry || ((p) => p != null && p < 40)(rainAt(s.lat, s.lon))));
  if (SS.near && ME) rows.sort((a, b) => hav(ME[0], ME[1], a.lat, a.lon) - hav(ME[0], ME[1], b.lat, b.lon));
  $('spotCount').textContent = t('matchSpot')(rows.length);
  $('spotList').innerHTML = rows.length ? rows.map(spotCard).join('') : `<div class="empty">${P.lang === 'en' ? 'No spots match.' : '沒有符合條件的景點。'}</div>`;
  const dry = ALLSPOTS.filter(s => { const p = rainAt(s.lat, s.lon); return p != null && p < 40; }).length;
  $('spotPill').textContent = wxAt ? `${t('rainFree')} ${dry}${t('of')}${ALLSPOTS.length} ${t('spotsUnit')}` : t('loading');
  save('spotsF', { ...SS, near: false });
}
function spotSheet(id) {
  const s = spotById(id); if (!s) return;
  const cn = s.type === 'cloud' ? cloudNext(s.sid) : null;
  const near = ROUTES.filter(r => r.spots.includes(s.sid) || r.shape.some(([a, b]) => hav(a, b, s.lat, s.lon) < 4)).slice(0, 8);
  const cams = (s.type === 'cloud' && window.CAMS && CAMS[s.sid]) || [];
  openSheet(`<button class="ib close" data-close type="button">✕ ${t('close')}</button>
    <div class="row"><span class="no">${TYPES[s.type][0]} ${typeName(s.type)}</span><span class="area">${areaName(s.area)}</span></div>
    <h2 style="margin-top:4px">${esc(s.name)}</h2>
    ${photoGallery(s)}
    ${svgMap([[s.lat, s.lon]], [[s.name, s.lat, s.lon]], { W: 640, H: 260, island: true })}
    <div class="kv"><div><span>${P.lang === 'en' ? 'Weather' : '天氣'}</span>${wxChip(s.lat, s.lon)}</div>${s.alt ? `<div><span>${P.lang === 'en' ? 'Altitude' : '海拔'}</span><strong>${s.alt} m</strong></div>` : ''}${cn ? `<div><span>${cn.lab} ${t('sea')}</span><strong>${cn.sea}%</strong></div><div><span>${cn.lab} ${t('fire')}</span><strong>${cn.fire}%</strong></div>` : ''}${ME ? `<div><span>${t('fromYou')}</span><strong>${Math.round(hav(ME[0], ME[1], s.lat, s.lon))} ${t('km')}</strong></div>` : ''}</div>
    ${cams.length ? `<h3>📹 ${t('cams')}</h3><div class="chips">${cams.map(c => `<a class="chip" href="https://tw.live/cam/?id=${encodeURIComponent(c[0])}" target="_blank" rel="noopener">${esc(c[1])}</a>`).join('')}</div>` : ''}
    ${near.length ? `<h3>${P.lang === 'en' ? 'Routes nearby' : '經過或靠近的路線'}</h3><div class="chips">${near.map(r => `<button class="chip" data-route="${r.id}" type="button">#${r.no} ${esc(r.name)}</button>`).join('')}</div>` : ''}
    <div class="btns">
      <a class="btn" href="${gmapTo(s.lat, s.lon)}" target="_blank" rel="noopener">🧭 ${t('nav')}</a>
      <a class="btn ghost" href="${twlive(s.lat, s.lon)}" target="_blank" rel="noopener">📹 ${t('cams')}</a>
      <a class="btn ghost" href="${gas(s.lat, s.lon)}" target="_blank" rel="noopener">⛽ ${t('gas')}</a>
      <button class="btn ghost" data-fav="spots:${s.id}" type="button">${isFav('spots', s.id) ? '♥ ' + t('favDel') : '♡ ' + t('favAdd')}</button>
      <button class="btn ghost" data-checkin="spot:${s.id}" type="button">✓ ${t('checkin')}</button>
      <button class="btn ghost" data-setab="from:${s.id}" type="button">${t('setFrom')}</button>
      <button class="btn ghost" data-setab="to:${s.id}" type="button">${t('setTo')}</button>
      <button class="btn ghost" data-share="spot=${encodeURIComponent(s.id)}" data-title="${esc(s.name)}" type="button">🔗 ${P.lang === 'en' ? 'Share' : '分享'}</button>
    </div>`);
}

// ================= 規劃 =================
// 地點輸入：景點名稱、路線經過點名稱、「我的位置」，或任意地名（OpenStreetMap 查詢）
const PLACES = (() => { const m = new Map(); ALLSPOTS.forEach(s => m.set(s.name, [s.lat, s.lon])); ROUTES.forEach(r => r.pts.forEach(p => { if (!m.has(p[0])) m.set(p[0], [p[1], p[2]]); })); return m; })();
// ---------- 分享連結 ----------
// 內建路線、景點：#route=ID、#spot=ID；自訂路線：#share=（JSON：名稱與經過點）
const shareLink = frag => location.origin + location.pathname + '#' + frag;
const encPlan = (name, pts) => 'share=' + encodeURIComponent(JSON.stringify({ n: name, p: pts.map(([n, la, lo]) => [n, +(+la).toFixed(5), +(+lo).toFixed(5)]) }));
async function doShare(title, url) {
  try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast(P.lang === 'en' ? 'Link copied' : '已複製分享連結'); }
  catch (e) { prompt(P.lang === 'en' ? 'Copy this link' : '複製這個連結', url); }
}
function decPlan(str) {
  try { const o = JSON.parse(decodeURIComponent(str)); if (!o || !Array.isArray(o.p) || o.p.length < 2 || o.p.length > 30) return null;
    const p = o.p.map(x => [String(x[0]).slice(0, 40), +x[1], +x[2]]).filter(x => x[1] > 21 && x[1] < 26.5 && x[2] > 118 && x[2] < 123);
    return p.length >= 2 ? { n: String(o.n || '').slice(0, 80), p } : null; } catch (e) { return null; }
}
async function showShared(o) {
  const L = P.lang === 'en';
  openSheet(`<button class="ib close" data-close type="button">✕ ${t('close')}</button><div class="eyebrow">${L ? 'Shared route' : '朋友分享的路線'}</div><h2>${esc(o.n || o.p.map(x => x[0]).join(' → '))}</h2>
    <div id="shMap">${svgMap(o.p.map(x => [x[1], x[2]]), o.p, { W: 640, H: 280 })}</div><div class="kv" id="shKv"><div><span>${t('pts')}</span><strong style="font-size:14px">${o.p.map(x => esc(x[0])).join(' → ')}</strong></div></div>
    <div class="btns"><button class="btn" id="shAdd" type="button">＋ ${L ? 'Add to my plans' : '加入我的自訂行程'}</button><button class="btn ghost" id="shAB" type="button">⇄ A → B</button><a class="btn ghost" href="${gmapDir(o.p)}" target="_blank" rel="noopener">🧭 ${t('nav')}</a></div>`);
  window.__shared = { ...o, km: null, min: null };
  try { const r = await route(o.p, true); window.__shared.km = r.km; window.__shared.min = r.min;
    const m = $('shMap'); if (m) m.innerHTML = svgMap(r.shape, o.p, { W: 640, H: 280 }) + camsList(camsAlong(r.shape));
    const k = $('shKv'); if (k) k.insertAdjacentHTML('afterbegin', `<div><span>${t('dist')}</span><strong>${t('about')} ${r.km} ${t('km')}</strong></div><div><span>${t('time')}</span><strong>${fmtMin(r.min)}</strong></div>`); } catch (e) {}
}
// Google 地圖路線網址 → 經過點
function parseGmaps(u) {
  u = u.trim(); const L = P.lang === 'en';
  if (/maps\.app\.goo\.gl|goo\.gl\/maps/.test(u)) throw new Error(L ? 'Short link: open it first, then copy the full address.' : '這是短網址，請先打開，再複製開好後網址列的完整網址。');
  let url; try { url = new URL(u); } catch (e) { throw new Error(L ? 'Not a valid link' : '不是有效的網址'); }
  if (!/google\./.test(url.hostname) || !/\/maps/.test(url.pathname + url.search)) throw new Error(L ? 'Not a Google Maps link' : '不是 Google 地圖的網址');
  const sp = url.searchParams; let names = [];
  if (sp.get('destination')) names = [sp.get('origin') || (L ? 'My location' : '我的位置'), ...(sp.get('waypoints') || '').split('|').filter(Boolean), sp.get('destination')];
  else {
    const seg = url.pathname.split('/').filter(Boolean); const i = seg.indexOf('dir');
    if (i >= 0) { for (const x of seg.slice(i + 1)) { if (x.startsWith('@') || x.startsWith('data=')) break; names.push(decodeURIComponent(x.replace(/\+/g, ' '))); } }
    const pi = seg.indexOf('place'); if (pi >= 0 && seg[pi + 1]) names = [L ? 'My location' : '我的位置', decodeURIComponent(seg[pi + 1].replace(/\+/g, ' '))];
  }
  names = names.map(n => n.trim()).filter(Boolean);
  if (names.length < 2) throw new Error(L ? 'Could not find start and end in this link' : '這個網址讀不到起點和終點');
  // data= 裡依序有每個地點的座標（!1d經度!2d緯度），對得上就直接用，不用再查地名
  const co = [...decodeURIComponent(u).matchAll(/!1d(-?\d+\.\d+)!2d(-?\d+\.\d+)/g)].map(m => [+m[2], +m[1]]);
  const named = names.filter(n => !/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(n));
  if (co.length === named.length) { let k = 0; names.forEach(n => { if (!/^-?\d+\.\d+,/.test(n)) PLACES.set(n, co[k++]); }); }
  return names;
}

const AB = Object.assign({ from: '', to: '', via: '', noFwy: true }, load('ab', {}));
async function geocode(name) {
  name = name.trim(); if (!name) return null;
  if (/^(我的位置|my location)$/i.test(name)) { const p = await locate(); return [P.lang === 'en' ? 'My location' : '我的位置', p[0], p[1]]; }
  if (PLACES.has(name)) { const p = PLACES.get(name); return [name, p[0], p[1]]; }
  const ll = name.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/); if (ll) return [name, +ll[1], +ll[2]];
  const j = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=tw&accept-language=zh-TW&q=' + encodeURIComponent(name))).json();
  return j[0] ? [name, +j[0].lat, +j[0].lon] : null;
}
// OSRM 路網（不走國道）；pts：[[名, 緯, 經], ...]
async function route(pts, noFwy = true) {
  const c = pts.map(p => `${p[2]},${p[1]}`).join(';');
  const go = async ex => { const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${c}?overview=simplified&geometries=geojson${ex ? '&exclude=motorway' : ''}`); return r.json(); };
  let j = await go(noFwy); if (j.code !== 'Ok' && noFwy) j = await go(false);
  if (j.code !== 'Ok') throw new Error(j.message || j.code);
  const rt = j.routes[0];
  return { km: Math.round(rt.distance / 1000), min: Math.round(rt.duration / 60 * 1.1), legs: rt.legs.map(l => ({ km: l.distance / 1000, min: l.duration / 60 * 1.1 })), shape: rt.geometry.coordinates.map(([lo, la]) => [la, lo]) };
}
function renderAB(result) {
  $('p-ab').innerHTML = `<h2 id="ab">⇄ ${P.lang === 'en' ? 'Plan my own A → B' : '規劃自己的 A → B'}</h2>
    <datalist id="placeList">${[P.lang === 'en' ? 'My location' : '我的位置', ...PLACES.keys()].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="form">
      <label class="f">${P.lang === 'en' ? 'Start' : '起點'}<input class="t" id="abFrom" list="placeList" value="${esc(AB.from)}" placeholder="${P.lang === 'en' ? 'Place, spot or My location' : '地名、景點或「我的位置」'}"></label>
      <label class="f">${P.lang === 'en' ? 'Via (optional, use 、)' : '經過（可不填，用「、」分隔）'}<input class="t" id="abVia" list="placeList" value="${esc(AB.via)}"></label>
      <label class="f">${P.lang === 'en' ? 'End' : '終點'}<input class="t" id="abTo" list="placeList" value="${esc(AB.to)}"></label>
    </div>
    <label class="note" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="abNoFwy"${AB.noFwy ? ' checked' : ''}> ${P.lang === 'en' ? 'Avoid freeways (motorcycles cannot use them)' : '避開國道（機車不能上國道）'}</label>
    <div class="btns"><button class="btn" id="abGo" type="button">${P.lang === 'en' ? 'Plan route' : '規劃路線'}</button><button class="btn ghost" id="abSwap" type="button">⇅ ${P.lang === 'en' ? 'Swap' : '起終點對調'}</button></div>
    <details style="margin-top:12px"><summary class="note" style="cursor:pointer">🗺 ${P.lang === 'en' ? 'Import a Google Maps route link' : '貼上 Google 地圖路線連結'}</summary>
      <div class="form" style="margin-top:8px"><label class="f">${P.lang === 'en' ? 'Google Maps directions URL' : 'Google 地圖「路線」的網址'}<input class="t" id="gmUrl" placeholder="https://www.google.com/maps/dir/..."></label></div>
      <div class="btns"><button class="btn ghost" id="gmGo" type="button">${P.lang === 'en' ? 'Read route' : '讀取路線'}</button></div>
      <p class="note">${P.lang === 'en' ? 'In Google Maps, plan the route, then copy the full address from the browser. Short links (maps.app.goo.gl) must be opened first, then copy the full address.' : '在 Google 地圖排好路線後，複製瀏覽器網址列的完整網址貼上。分享出來的短網址（maps.app.goo.gl）要先打開，再複製開好後的完整網址。'}</p></details>
    <div id="abOut">${result || ''}</div>`;
}
async function runAB() {
  AB.from = $('abFrom').value; AB.to = $('abTo').value; AB.via = $('abVia').value; AB.noFwy = $('abNoFwy').checked; save('ab', AB);
  $('abOut').innerHTML = `<p class="note">${t('loading')}</p>`;
  try {
    const names = [AB.from, ...AB.via.split(/[、,，]/).map(s => s.trim()).filter(Boolean), AB.to];
    const pts = []; for (const n of names) { const g = await geocode(n); if (!g) throw new Error((P.lang === 'en' ? 'Place not found: ' : '找不到地點：') + n); pts.push(g); }
    const r = await route(pts, AB.noFwy);
    const samp = [0, .25, .5, .75, 1].map(f => r.shape[Math.min(r.shape.length - 1, Math.floor(f * (r.shape.length - 1)))]);
    await fetchWx(samp).catch(() => {});
    window.__lastPlan = { name: pts.map(p => p[0]).join(' → '), pts, km: r.km, min: r.min, shape: r.shape };
    $('abOut').innerHTML = `${svgMap(r.shape, pts, { W: 640, H: 280 })}
      <div class="kv"><div><span>${t('dist')}</span><strong>${t('about')} ${r.km} ${t('km')}</strong></div><div><span>${t('time')}</span><strong>${fmtMin(r.min)}</strong></div></div>
      <h3>${t('wxAlong')}</h3><div class="kv">${samp.map((p, i) => `<div><span>${['0%', '25%', '50%', '75%', '100%'][i]}</span>${wxChip(p[0], p[1])}</div>`).join('')}</div>
      ${camsList(camsAlong(r.shape))}
      <div class="btns"><a class="btn" href="${gmapDir(pts)}" target="_blank" rel="noopener">🧭 ${t('nav')}</a><button class="btn ghost" id="abShare" type="button">🔗 ${P.lang === 'en' ? 'Share' : '分享路線'}</button><button class="btn ghost" id="abSave" type="button">💾 ${P.lang === 'en' ? 'Save plan' : '存成自訂行程'}</button></div>
      <p class="note">${P.lang === 'en' ? 'Route from OpenStreetMap (OSRM); motorcycle time is car time × 1.1.' : '路線由 OpenStreetMap（OSRM）計算，機車時間抓汽車的 1.1 倍；實際請以導航為準。'}</p>`;
  } catch (e) { $('abOut').innerHTML = `<div class="empty">${esc(e.message || e)}</div>`; }
}

// 環島：順時鐘＝台北 → 宜蘭 → 花蓮 → 台東 → 屏東 → 高雄 → 台中 → 台北
const ISLAND = [['台北', 25.0478, 121.5170], ['基隆', 25.1310, 121.7410], ['頭城', 24.8590, 121.8230], ['羅東', 24.6770, 121.7660], ['蘇澳', 24.5950, 121.8510], ['花蓮', 23.9870, 121.6010], ['光復', 23.6690, 121.4250], ['玉里', 23.3360, 121.3150], ['池上', 23.1250, 121.2190], ['台東', 22.7560, 121.1440], ['太麻里', 22.6150, 121.0060], ['大武', 22.3400, 120.8930], ['楓港', 22.1990, 120.6830], ['恆春', 22.0010, 120.7450], ['枋寮', 22.3650, 120.5940], ['東港', 22.4660, 120.4480], ['高雄', 22.6273, 120.3014], ['台南', 22.9970, 120.2130], ['嘉義', 23.4800, 120.4490], ['斗六', 23.7090, 120.5430], ['彰化', 24.0790, 120.5430], ['台中', 24.1440, 120.6840], ['苗栗', 24.5600, 120.8210], ['新竹', 24.8020, 120.9720], ['桃園', 24.9930, 121.3010]];
const LOOP = Object.assign({ days: 5, dir: 'cw', start: '台北' }, load('loop', {}));
function renderLoop(out) {
  $('p-loop').innerHTML = `<h2 id="loop">⇄ ${P.lang === 'en' ? '1–7 day island loop' : '1–7 日環島'}</h2>
    <div class="form">
      <label class="f">${P.lang === 'en' ? 'Days' : '天數'}<select class="t" id="lpDays">${[1, 2, 3, 4, 5, 6, 7].map(d => `<option${LOOP.days == d ? ' selected' : ''}>${d}</option>`).join('')}</select></label>
      <label class="f">${P.lang === 'en' ? 'Direction' : '方向'}<select class="t" id="lpDir"><option value="cw"${LOOP.dir === 'cw' ? ' selected' : ''}>${P.lang === 'en' ? 'Clockwise (east coast first)' : '順時鐘（先走東部）'}</option><option value="ccw"${LOOP.dir === 'ccw' ? ' selected' : ''}>${P.lang === 'en' ? 'Counter-clockwise (west first)' : '逆時鐘（先走西部）'}</option></select></label>
      <label class="f">${P.lang === 'en' ? 'Start from' : '出發城市'}<select class="t" id="lpStart">${ISLAND.map(p => `<option${LOOP.start === p[0] ? ' selected' : ''}>${p[0]}</option>`).join('')}</select></label>
    </div>
    <div class="btns"><button class="btn" id="lpGo" type="button">${P.lang === 'en' ? 'Make itinerary' : '排出行程'}</button></div>
    <div id="lpOut">${out || ''}</div>`;
}
async function runLoop() {
  LOOP.days = +$('lpDays').value; LOOP.dir = $('lpDir').value; LOOP.start = $('lpStart').value; save('loop', LOOP);
  $('lpOut').innerHTML = `<p class="note">${t('loading')}</p>`;
  try {
    let ring = LOOP.dir === 'cw' ? ISLAND.slice() : [ISLAND[0], ...ISLAND.slice(1).reverse()];
    const i0 = ring.findIndex(p => p[0] === LOOP.start); ring = [...ring.slice(i0), ...ring.slice(0, i0)]; ring.push(ring[0]);
    const r = await route(ring, true);
    const total = r.km, per = total / LOOP.days;
    // 依累積里程切天數，在最接近每日目標的城市過夜
    const cum = [0]; r.legs.forEach(l => cum.push(cum[cum.length - 1] + l.km));
    const cuts = [0]; for (let d = 1; d < LOOP.days; d++) { const target = per * d; let best = cuts[cuts.length - 1] + 1, bd = 1e9; for (let i = cuts[cuts.length - 1] + 1; i < ring.length - 1; i++) { const dd = Math.abs(cum[i] - target); if (dd < bd) { bd = dd; best = i; } } cuts.push(best); }
    cuts.push(ring.length - 1);
    const days = []; for (let d = 0; d < LOOP.days; d++) { const a = cuts[d], b = cuts[d + 1]; if (b <= a) continue; const km = cum[b] - cum[a], min = r.legs.slice(a, b).reduce((s, l) => s + l.min, 0); days.push({ pts: ring.slice(a, b + 1), km: Math.round(km), min: Math.round(min) }); }
    const warn = per > 400 ? `<p class="note" style="color:var(--warn)">⚠ ${P.lang === 'en' ? 'Over 400 km a day is very demanding. Plan rest stops and avoid night riding.' : '每天超過 400 公里非常吃力，記得排休息、避免夜騎。'}</p>` : '';
    $('lpOut').innerHTML = `${svgMap(r.shape, ring, { W: 640, H: 520, island: true })}
      <div class="kv"><div><span>${P.lang === 'en' ? 'Total' : '總里程'}</span><strong>${t('about')} ${total} ${t('km')}</strong></div><div><span>${P.lang === 'en' ? 'Per day' : '每天平均'}</span><strong>${t('about')} ${Math.round(per)} ${t('km')}</strong></div></div>${warn}
      <div class="list">${days.map((d, i) => `<div class="li"><b>Day ${i + 1}</b><span class="grow">${esc(d.pts[0][0])} → ${esc(d.pts[d.pts.length - 1][0])}<br><span class="note">${d.pts.slice(1, -1).map(p => esc(p[0])).join('・')}</span></span><span>${d.km} ${t('km')}<br><span class="note">${fmtMin(d.min)}</span></span><a class="btn ghost" href="${gmapDir(d.pts)}" target="_blank" rel="noopener">🧭</a></div>`).join('')}</div>
      <p class="note">${P.lang === 'en' ? 'Avoids freeways. Time excludes stops.' : '已避開國道；時間不含休息與景點停留。'}</p>`;
  } catch (e) { $('lpOut').innerHTML = `<div class="empty">${esc(e.message || e)}</div>`; }
}

// 經典挑戰：用打卡紀錄算進度
const spotByName = n => ALLSPOTS.find(s => s.name === n);
const CHALLENGES = [
  { id: 'wuling', name: ['一日武嶺', 'Wuling in a day'], desc: ['一天內騎上台灣公路最高點武嶺（3275 m）再平安回家。', 'Ride to Wuling (3,275 m), the highest road point in Taiwan, and back in one day.'], items: [['route', 'wuling1day'], ['spot', () => (spotByName('武嶺') || {}).id]] },
  { id: 'tai3', name: ['一日台3線', 'Route 3 in a day'], desc: ['沿台3線從桃園大溪騎到屏東，串起客家山城與南部淺山。', 'Follow Provincial Highway 3 from Daxi to Pingtung in one day.'], items: [['route', 'shimen'], ['route', 'beipu'], ['route', 'miaoli3'], ['route', 'dapu'], ['route', 'yujing']], plan: [['大溪', 24.8830, 121.2870], ['竹東', 24.7370, 121.0900], ['大湖', 24.4230, 120.8640], ['東勢', 24.2590, 120.8280], ['草屯', 23.9760, 120.6800], ['竹山', 23.7570, 120.6860], ['斗六', 23.7090, 120.5430], ['中埔', 23.4250, 120.5220], ['玉井', 23.1240, 120.4600], ['旗山', 22.8880, 120.4830], ['屏東', 22.6700, 120.4880]] },
  { id: 'sanheng', name: ['三橫', 'Three cross-island highways'], desc: ['北橫、中橫（霧社支線上武嶺）、南橫，三條橫貫公路都騎過。', 'Ride the North, Central (via Wushe) and South Cross-Island Highways.'], items: [['route', 'northcross'], ['route', 'wuling1day'], ['route', 'southcross']] },
  { id: 'four', name: ['台灣四極點', 'Four extreme points'], desc: ['極北富貴角、極東三貂角、極南鵝鑾鼻、極西國聖燈塔。', 'North: Fuguijiao, East: Sandiaojiao, South: Eluanbi, West: Guosheng lighthouse.'], items: [['spot', () => (spotByName('富貴角燈塔') || {}).id], ['spot', () => (spotByName('三貂角燈塔') || {}).id], ['spot', () => (spotByName('鵝鑾鼻燈塔') || {}).id], ['spot', () => (spotByName('國聖燈塔') || {}).id]] },
  { id: 'huadong', name: ['花東雙線', 'Hualien–Taitung double'], desc: ['台9 花東縱谷和台11 花東海岸都騎過一次。', 'Ride both the Rift Valley (Hwy 9) and the East Coast (Hwy 11).'], items: [['route', 'rift9'], ['route', 'coast11']] },
  { id: 'cloud', name: ['雲海五大名所', 'Five cloud-sea classics'], desc: ['合歡山、阿里山祝山、太平山、拉拉山、二寮，都去看過一次雲海或日出。', 'Hehuanshan, Alishan Zhushan, Taipingshan, Lalashan and Erliao.'], items: [['spot', 'c:hehuan'], ['spot', 'c:zhushan'], ['spot', 'c:taiping'], ['spot', 'c:lala'], ['spot', 'c:erliao']] },
];
function renderChallenges() {
  const L = P.lang === 'en' ? 1 : 0;
  $('p-challenge').innerHTML = `<h2 id="challenge">⚑ ${P.lang === 'en' ? 'Classic challenges' : '經典挑戰'}</h2><div class="grid">${CHALLENGES.map(c => {
    const items = c.items.map(([k, v]) => { const id = typeof v === 'function' ? v() : v; const o = k === 'route' ? routeById(id) : spotById(id); return o ? { k, id, name: k === 'route' ? '#' + o.no + ' ' + o.name : o.name, done: ridden(k, id) } : null; }).filter(Boolean);
    const n = items.filter(i => i.done).length;
    return `<div class="card" style="cursor:default"><div class="row"><span class="name">${c.name[L]}</span><span class="tag acc" style="margin-left:auto">${n}/${items.length}</span></div><p class="note" style="margin:0">${c.desc[L]}</p><div class="bar"><span style="width:${items.length ? n / items.length * 100 : 0}%"></span></div>
      <div class="list">${items.map(i => `<div class="li"><span class="check">${i.done ? '✅' : '⬜'}</span><button class="grow ib" style="justify-content:flex-start" data-${i.k}="${i.id}" type="button">${esc(i.name)}</button></div>`).join('')}</div>
      ${c.plan ? `<div class="btns"><button class="btn ghost" data-chplan="${c.id}" type="button">⇄ ${P.lang === 'en' ? 'Plan this ride' : '排出這趟路線'}</button></div>` : ''}</div>`;
  }).join('')}</div><p class="note">${P.lang === 'en' ? 'Progress counts your check-ins (route or spot pages → Check in).' : '進度看你的打卡紀錄：在路線或景點頁按「打卡：我騎過了」。'}</p>`;
}

// ================= 收藏與我的 =================
const ITEMS = ['機油', '齒輪油', '空氣濾清器', '火星塞', '煞車皮', '輪胎', '皮帶', '電瓶', '定期保養', '其他'];
const ITEMS_EN = ['Engine oil', 'Gear oil', 'Air filter', 'Spark plug', 'Brake pads', 'Tires', 'Drive belt', 'Battery', 'Service', 'Other'];
const EVERY = { '機油': [1000, 90], '齒輪油': [3000, 180], '空氣濾清器': [5000, 365], '火星塞': [8000, 365], '煞車皮': [8000, 365], '輪胎': [12000, 1095], '皮帶': [15000, 730], '電瓶': [null, 730], '定期保養': [3000, 180] };
const itemName = it => P.lang === 'en' ? (ITEMS_EN[ITEMS.indexOf(it)] || it) : it;
function renderFav() {
  const fr = FAV.routes.map(routeById).filter(Boolean), fs = FAV.spots.map(spotById).filter(Boolean);
  $('p-favs').innerHTML = `<h2>♥ ${t('favs')}</h2>${fr.length + fs.length ? `<div class="grid">${fr.map(routeCard).join('')}${fs.map(spotCard).join('')}</div>` : `<div class="empty">${t('none')}</div>`}`;
  const rideName = r => { const o = r.kind === 'route' ? routeById(r.id) : spotById(r.id); return o ? (r.kind === 'route' ? '#' + o.no + ' ' : '') + o.name : r.id; };
  $('p-rides').innerHTML = `<h2>✓ ${t('rides')}（${RIDES.length}）</h2>${RIDES.length ? `<div class="list">${RIDES.slice().reverse().map((r, i) => `<div class="li"><span>${esc(r.date)}</span><button class="grow ib" style="justify-content:flex-start" data-${r.kind}="${r.id}" type="button">${esc(rideName(r))}</button>${r.note ? `<span class="note">${esc(r.note)}</span>` : ''}<button class="ib" data-delride="${RIDES.length - 1 - i}" type="button" aria-label="刪除">🗑</button></div>`).join('')}</div>` : `<div class="empty">${t('none')}</div>`}`;
  $('p-plans').innerHTML = `<h2>💾 ${t('plans')}</h2>${PLANS.length ? `<div class="list">${PLANS.map((p, i) => `<div class="li"><span class="grow"><b>${esc(p.name)}</b><br><span class="note">${esc(p.date)}｜${t('about')} ${p.km} ${t('km')}｜${fmtMin(p.min)}</span></span><button class="ib" data-shareplan="${i}" type="button" aria-label="分享">🔗</button><a class="btn ghost" href="${gmapDir(p.pts)}" target="_blank" rel="noopener">🧭</a><button class="ib" data-loadplan="${i}" type="button">↺</button><button class="ib" data-delplan="${i}" type="button" aria-label="刪除">🗑</button></div>`).join('')}</div>` : `<div class="empty">${t('none')}</div>`}`;
  renderGarage(); renderSettings();
  $('about').textContent = `v${VER}｜${P.lang === 'en' ? 'Routes, spots and descriptions are compiled by this site; distances from OpenStreetMap; weather from Open-Meteo; live cams via tw.live.' : '路線、景點與說明為本站自行整理；距離來自 OpenStreetMap 路網估算；天氣來自 Open-Meteo；即時影像連到 tw.live。'}`;
}
function renderGarage() {
  const L = P.lang === 'en';
  const due = v => {
    const out = [];
    for (const it of Object.keys(EVERY)) {
      const last = v.logs.filter(l => l.item === it).sort((a, b) => b.date.localeCompare(a.date))[0]; if (!last) continue;
      const [km, days] = EVERY[it]; const parts = [];
      if (km && last.km != null) { const left = last.km + km - v.odo; parts.push(left <= 0 ? (L ? 'due now' : '已到期') : (L ? `${left} km left` : `剩 ${left} km`)); }
      if (days) { const left = Math.round((Date.parse(last.date) + days * 864e5 - Date.parse(today())) / 864e5); parts.push(left <= 0 ? (L ? 'overdue' : '已過期') : (L ? `${left} days` : `${left} 天`)); }
      out.push(`<span class="tag${parts.some(p => /到期|過期|due|overdue/.test(p)) ? '' : ' acc'}">${itemName(it)}：${parts.join('／')}</span>`);
    }
    return out.join(' ');
  };
  $('p-garage').innerHTML = `<h2>🔧 ${t('garage')}</h2>
    ${GARAGE.length ? GARAGE.map((v, vi) => `<div class="panel" style="margin:8px 0;background:var(--bg)"><div class="row"><b style="font-size:17px">${esc(v.name)}</b><span class="note">${L ? 'Odometer' : '里程'} ${v.odo} km</span><button class="ib" data-delcar="${vi}" type="button" style="margin-left:auto" aria-label="刪除">🗑</button></div>
      <div class="row" style="margin:6px 0">${due(v) || `<span class="note">${L ? 'Log a service to get reminders.' : '記一筆保養，就會出現下次提醒。'}</span>`}</div>
      <div class="form"><label class="f">${L ? 'Date' : '日期'}<input class="t" type="date" id="lgDate${vi}" value="${today()}"></label><label class="f">${L ? 'Odometer (km)' : '當時里程 km'}<input class="t" type="number" id="lgKm${vi}" value="${v.odo}" min="0"></label>
      <label class="f">${L ? 'Item' : '項目'}<select class="t" id="lgItem${vi}">${ITEMS.map(i => `<option value="${i}">${itemName(i)}</option>`).join('')}</select></label><label class="f">${L ? 'Cost / note' : '金額或備註'}<input class="t" id="lgNote${vi}" maxlength="60"></label></div>
      <div class="btns"><button class="btn" data-addlog="${vi}" type="button">＋ ${L ? 'Add record' : '新增保養紀錄'}</button></div>
      ${v.logs.length ? `<div class="list" style="margin-top:8px">${v.logs.slice().sort((a, b) => b.date.localeCompare(a.date)).map(l => `<div class="li"><span>${esc(l.date)}</span><span class="grow">${esc(itemName(l.item))}${l.note ? '｜' + esc(l.note) : ''}</span><span class="note">${l.km ?? '–'} km</span></div>`).join('')}</div>` : ''}</div>`).join('') : `<div class="empty">${L ? 'No vehicles yet.' : '還沒有車輛。'}</div>`}
    <div class="form" style="margin-top:8px"><label class="f">${L ? 'Vehicle name' : '車名（例如 Force 155）'}<input class="t" id="carName" maxlength="30"></label><label class="f">${L ? 'Odometer (km)' : '目前里程 km'}<input class="t" id="carOdo" type="number" min="0" value="0"></label></div>
    <div class="btns"><button class="btn ghost" id="addCar" type="button">＋ ${L ? 'Add vehicle' : '新增車輛'}</button></div>
    <p class="note">${L ? 'Default intervals: oil 1,000 km / 90 days, gear oil 3,000 km, air filter 5,000 km … adjust to your manual.' : '預設提醒：機油 1000 km 或 90 天、齒輪油 3000 km、空濾 5000 km、火星塞與煞車皮 8000 km、輪胎 12000 km；請依你的車主手冊調整保養習慣。'}</p>`;
}
function renderSettings() {
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, n]) => `<button data-pref="${k}:${v}" aria-pressed="${P[k] === v}" type="button">${n}</button>`).join('')}</div>`;
  $('p-settings').innerHTML = `<h2>⚙ ${t('settings')}</h2><div class="chips">
    ${seg('layout', [['none', '≡ ' + t('noImg')], ['small', '▤ ' + t('small')], ['large', '▦ ' + t('large')]])}
    ${seg('theme', [['light', '☀ ' + t('light')], ['dark', '☾ ' + t('dark')], ['auto', t('auto')]])}
    ${seg('lang', [['zh', '繁體中文'], ['en', 'English']])}</div>
    ${P.lang === 'en' ? '<p class="note">Route and place names stay in Chinese.</p>' : ''}`;
  $('p-backup').innerHTML = `<h2>💾 ${t('backup')}</h2><p class="note">${t('backupNote')}</p>
    <div class="btns"><button class="btn ghost" id="expBk" type="button">⬇ ${t('exp')}</button><label class="btn ghost" style="cursor:pointer">⬆ ${t('imp')}<input type="file" id="impBk" accept="application/json,.json" hidden></label></div>`;
}
function exportBackup() {
  const data = { app: 'shanhai-rides', ver: VER, at: new Date().toISOString(), data: {} };
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('ride.')) data.data[k] = localStorage.getItem(k); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  a.download = `山海騎旅備份_${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importBackup(file) {
  const rd = new FileReader();
  rd.onload = () => { try { const j = JSON.parse(rd.result); if (j.app !== 'shanhai-rides' || !j.data) throw 0; Object.entries(j.data).forEach(([k, v]) => { if (k.startsWith('ride.') && typeof v === 'string') localStorage.setItem(k, v); }); toast(t('imported')); setTimeout(() => location.reload(), 800); } catch (e) { toast(t('badFile')); } };
  rd.readAsText(file);
}

// ---------- 詳細頁 ----------
let lastFocus = null;
function openSheet(html) { lastFocus = document.activeElement; $('sheetBox').innerHTML = html; $('sheet').hidden = false; $('sheetBox').querySelector('[data-close]')?.focus(); }
function closeSheet() { $('sheet').hidden = true; $('sheetBox').innerHTML = ''; lastFocus && lastFocus.focus && lastFocus.focus(); }

// ---------- 分頁 ----------
function show(tab, anchor) {
  ['explore', 'plan', 'spots', 'fav'].forEach(k => { $('v-' + k).hidden = k !== tab; });
  document.querySelectorAll('.tab').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === tab) || (b.dataset.tab === tab && b.setAttribute('aria-current', 'page')));
  document.querySelectorAll('.tab').forEach(b => { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (tab === 'plan') { renderAB(); renderLoop(); renderChallenges(); }
  if (tab === 'spots') { spotFilters(); renderSpots(); loadCloudForecast().then(renderSpots); }
  if (tab === 'fav') renderFav();
  if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  if (anchor) setTimeout(() => { const e = $(anchor); e && e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); else window.scrollTo(0, 0);
}
const current = () => ['explore', 'plan', 'spots', 'fav'].find(k => !$('v-' + k).hidden);
function rerender() { applyPrefs(); routeFilters(); renderRoutes(); const c = current(); if (c !== 'explore') show(c); }

// ---------- 事件 ----------
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-fav],[data-route],[data-spot],[data-close],[data-checkin],[data-tab],[data-go],[data-t],[data-st],[data-pref],[data-delride],[data-delplan],[data-loadplan],[data-addlog],[data-delcar],[data-setab],[data-abroute],[data-chplan]');
  if (!el) { if (e.target === $('sheet')) closeSheet(); return; }
  const d = el.dataset;
  if (d.fav) { e.stopPropagation(); const [k, id] = d.fav.split(':'); toggleFav(k, id.includes(':') ? d.fav.slice(k.length + 1) : id); const c = current(); if (c === 'explore') renderRoutes(); else show(c); if (!$('sheet').hidden) { const sid = d.fav.slice(k.length + 1); k === 'routes' ? routeSheet(sid) : spotSheet(sid); } return; }
  if (d.close !== undefined) return closeSheet();
  if (d.route) return routeSheet(d.route);
  if (d.spot) return spotSheet(d.spot);
  if (d.checkin) { const i = d.checkin.indexOf(':'); RIDES.push({ kind: d.checkin.slice(0, i), id: d.checkin.slice(i + 1), date: today(), note: '' }); save('rides', RIDES); toast('✓ ' + (P.lang === 'en' ? 'Checked in' : '已打卡')); return; }
  if (d.tab) return show(d.tab);
  if (d.go) return show('plan', d.go);
  if (d.t) { if (d.t === 'near' && !ST.near) { try { await locate(); } catch (er) { return toast(t('locErr')); } } ST[d.t] = !ST[d.t]; routeFilters(); return renderRoutes(); }
  if (d.st) { if (d.st === 'near' && !SS.near) { try { await locate(); } catch (er) { return toast(t('locErr')); } } SS[d.st] = !SS[d.st]; spotFilters(); return renderSpots(); }
  if (d.pref) { const [k, v] = d.pref.split(':'); P[k] = v; return rerender(); }
  if (d.delride) { RIDES.splice(+d.delride, 1); save('rides', RIDES); return renderFav(); }
  if (d.delplan) { PLANS.splice(+d.delplan, 1); save('plans', PLANS); return renderFav(); }
  if (d.loadplan) { const p = PLANS[+d.loadplan]; AB.from = p.pts[0][0]; AB.to = p.pts[p.pts.length - 1][0]; AB.via = p.pts.slice(1, -1).map(x => x[0]).join('、'); save('ab', AB); show('plan', 'ab'); return runAB(); }
  if (d.addlog) { const vi = +d.addlog, v = GARAGE[vi]; const km = +$('lgKm' + vi).value || null; v.logs.push({ date: $('lgDate' + vi).value || today(), km, item: $('lgItem' + vi).value, note: $('lgNote' + vi).value.trim() }); if (km && km > v.odo) v.odo = km; save('garage', GARAGE); return renderGarage(); }
  if (d.delcar) { if (confirm(P.lang === 'en' ? 'Delete this vehicle and its records?' : '刪除這台車和它的保養紀錄？')) { GARAGE.splice(+d.delcar, 1); save('garage', GARAGE); renderGarage(); } return; }
  if (d.setab) { const [k, id] = [d.setab.slice(0, d.setab.indexOf(':')), d.setab.slice(d.setab.indexOf(':') + 1)]; const s = spotById(id); AB[k] = s.name; save('ab', AB); closeSheet(); show('plan', 'ab'); return; }
  if (d.abroute) { const r = routeById(d.abroute); AB.from = r.pts[0][0]; AB.to = r.pts[r.pts.length - 1][0]; AB.via = r.pts.slice(1, -1).map(p => p[0]).join('、'); save('ab', AB); closeSheet(); show('plan', 'ab'); return runAB(); }
  if (d.chplan) { const c = CHALLENGES.find(x => x.id === d.chplan); AB.from = c.plan[0][0]; AB.to = c.plan[c.plan.length - 1][0]; AB.via = c.plan.slice(1, -1).map(p => p[0]).join('、'); c.plan.forEach(p => PLACES.set(p[0], [p[1], p[2]])); save('ab', AB); show('plan', 'ab'); return runAB(); }
});
document.addEventListener('click', e => {
  if (e.target.id === 'abGo') runAB();
  if (e.target.id === 'abSwap') { const a = $('abFrom').value; $('abFrom').value = $('abTo').value; $('abTo').value = a; }
  if (e.target.id === 'abSave' && window.__lastPlan) { PLANS.push({ ...window.__lastPlan, shape: undefined, date: today() }); save('plans', PLANS); toast('💾 ' + (P.lang === 'en' ? 'Saved' : '已存成自訂行程')); }
  if (e.target.id === 'lpGo') runLoop();
  if (e.target.id === 'abShare' && window.__lastPlan) doShare(window.__lastPlan.name, shareLink(encPlan(window.__lastPlan.name, window.__lastPlan.pts)));
  if (e.target.id === 'shAdd' && window.__shared) { const o = window.__shared; PLANS.push({ name: o.n || o.p.map(x => x[0]).join(' → '), pts: o.p, km: o.km, min: o.min, date: today() }); save('plans', PLANS); toast('💾 ' + (P.lang === 'en' ? 'Added to my plans' : '已加入自訂行程')); }
  if (e.target.id === 'shAB' && window.__shared) { const o = window.__shared; o.p.forEach(x => PLACES.set(x[0], [x[1], x[2]])); AB.from = o.p[0][0]; AB.to = o.p[o.p.length - 1][0]; AB.via = o.p.slice(1, -1).map(x => x[0]).join('、'); save('ab', AB); closeSheet(); show('plan', 'ab'); runAB(); }
  if (e.target.id === 'gmGo') { try { const n = parseGmaps($('gmUrl').value); AB.from = n[0]; AB.to = n[n.length - 1]; AB.via = n.slice(1, -1).join('、'); save('ab', AB); $('abFrom').value = AB.from; $('abTo').value = AB.to; $('abVia').value = AB.via; runAB(); } catch (er) { toast(er.message); } }
  const sh = e.target.closest('[data-share]'); if (sh) doShare(sh.dataset.title, shareLink(sh.dataset.share));
  const sp = e.target.closest('[data-shareplan]'); if (sp) { const p = PLANS[+sp.dataset.shareplan]; doShare(p.name, shareLink(encPlan(p.name, p.pts))); }
  if (e.target.id === 'addCar') { const n = $('carName').value.trim(); if (!n) return toast(P.lang === 'en' ? 'Enter a vehicle name' : '請輸入車名'); GARAGE.push({ id: Date.now().toString(36), name: n, odo: +$('carOdo').value || 0, logs: [] }); save('garage', GARAGE); renderGarage(); }
  if (e.target.id === 'expBk') exportBackup();
  if (e.target.id === 'radarStop') radarStop();
  if (e.target.id === 'radarVoice') { RD.voice = !RD.voice; save('radarVoice', RD.voice); e.target.textContent = RD.voice ? '🔊' : '🔇'; }
});
document.addEventListener('change', e => {
  if (e.target.dataset.f) { ST[e.target.dataset.f] = e.target.value; renderRoutes(); }
  if (e.target.dataset.sf) { SS[e.target.dataset.sf] = e.target.value; renderSpots(); }
  if (e.target.id === 'impBk' && e.target.files[0]) importBackup(e.target.files[0]);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('sheet').hidden) closeSheet();
  if (e.key === 'Enter' && e.target.matches('.card[data-route],.card[data-spot]')) e.target.click();
  if (e.key === 'Enter' && ['abFrom', 'abTo', 'abVia'].includes(e.target.id)) runAB();
});
$('q').value = ST.q; $('q').addEventListener('input', () => { ST.q = $('q').value; renderRoutes(); });
$('sq').value = SS.q; $('sq').addEventListener('input', () => { SS.q = $('sq').value; renderSpots(); });
$('btnLang').addEventListener('click', () => { P.lang = P.lang === 'en' ? 'zh' : 'en'; rerender(); });
$('btnTheme').addEventListener('click', () => { const dark = P.theme === 'dark' || (P.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); P.theme = dark ? 'light' : 'dark'; rerender(); });
$('btnLayout').addEventListener('click', () => { P.layout = { none: 'small', small: 'large', large: 'none' }[P.layout]; applyPrefs(); });
$('btnRefresh').addEventListener('click', () => { WX = {}; refreshWx(); });
$('btnRadar').addEventListener('click', () => {
  if (RD.on) return radarStop();
  const L = P.lang === 'en';
  openSheet(`<button class="ib close" data-close type="button">✕ ${t('close')}</button><h2>📷 ${L ? 'Speed camera alerts' : '測速照相提醒'}</h2>
    <p>${L ? `Uses your GPS to warn you before ${SC.length} fixed speed cameras (National Police Agency open data, updated ${esc(window.SPEEDCAMS && SPEEDCAMS.updated)}): vibration and beep at 500 m and 200 m, plus a voice prompt.` : `用手機定位，在全台 ${SC.length} 個固定式測速點（警政署開放資料，${esc(window.SPEEDCAMS && SPEEDCAMS.updated)} 更新）前 500 公尺、200 公尺各提醒一次：震動、嗶聲，加上語音。`}</p>
    <ul class="note"><li>${L ? 'Keep this page open on screen; the screen will stay on.' : '騎乘時要讓這個頁面留在畫面上，會自動保持螢幕常亮。'}</li><li>${L ? 'Mobile speed traps are not included; only some average-speed zones are.' : '不含警察臨時架設的移動式測速；區間測速只有部分路段。'}</li><li>${L ? 'Set up your phone before riding. Do not operate it while moving.' : '出發前設定好，騎車時不要操作手機。'}</li><li>${L ? 'Shenzhun and Haojiang are separate apps without a public interface, so they cannot be linked here.' : '神盾、豪將是另外的 App，沒有公開介面可以串接；這裡用的是警政署官方資料。'}</li></ul>
    <div class="btns"><button class="btn" id="radarGo" type="button">▶ ${L ? 'Start alerts' : '開始提醒'}</button></div>`);
});
document.addEventListener('click', e => { if (e.target.id === 'radarGo') { closeSheet(); radarStart(); } });
function openFromHash() {
  const h = location.hash.slice(1);
  if (h.startsWith('route=')) { show('explore'); routeSheet(decodeURIComponent(h.slice(6))); return true; }
  if (h.startsWith('spot=')) { show('spots'); spotSheet(decodeURIComponent(h.slice(5))); return true; }
  if (h.startsWith('share=')) { const o = decPlan(h.slice(6)); show('plan'); if (o) showShared(o); else toast(P.lang === 'en' ? 'This share link is broken' : '這個分享連結壞掉了'); return true; }
  return false;
}
window.addEventListener('hashchange', () => { if (openFromHash()) return; const h = location.hash.slice(1); if (['explore', 'plan', 'spots', 'fav'].includes(h) && h !== current()) show(h); });

async function refreshWx() {
  $('rainPill').textContent = t('loading');
  try { await fetchWx([...ROUTES.map(mid), ...ALLSPOTS.map(s => [s.lat, s.lon])]); }
  catch (e) { $('rainPill').textContent = t('wxErr'); }
  renderRoutes(); if (current() === 'spots') renderSpots();
}

// ---------- 開始 ----------
applyPrefs(); routeFilters(); renderRoutes();
const h0 = location.hash.slice(1); if (!openFromHash()) show(['explore', 'plan', 'spots', 'fav'].includes(h0) ? h0 : 'explore');
refreshWx();
setInterval(refreshWx, 30 * 60e3);
}
