{
// 出景看板：讀 data.json（雲端每次拍完自動產生），顯示每個景點有沒有出景、預報準不準
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const st = { kind: 'sea', slot: null, date: null };
try { Object.assign(st, JSON.parse(localStorage.getItem('boardSt') || '{}'), { date: null, slot: null }); } catch (e) {}
let D = null, OBS = null;
const TAG = { am: { sea: 'amSea', fire: 'amFire' }, pm: { sea: 'pmSea', fire: 'pmFire' } };
const WHEN = { amFire: '日出前', amSea: '日出前後', pmSea: '日落前後', pmFire: '日落後' };
const wk = d => '日一二三四五六'[new Date(d + 'T12:00:00+08:00').getDay()];
const dayStr = d => `${+d.slice(5, 7)}/${+d.slice(8)}（${wk(d)}）`;
const spotName = id => (D.spots.find(s => s[0] === id) || [, id])[1];
const fcOf = (c, lead) => { const f = D.fc[`${c.date}|${c.spot}|${c.slot}`]; return f && f[lead] && f[lead][c.kind] != null ? f[lead] : null; };
const called = (f, c) => Observe.called(f, c.kind);
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';

function setStatus(kind, text) {
  const c = { ok: '#5fd38a', err: 'var(--fire)' }[kind];
  $('status').innerHTML = `<span class="dot" style="background:${c}"></span>${text}`;
}

function render() {
  document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', st[b.dataset.k] === b.dataset.v));
  try { localStorage.setItem('boardSt', JSON.stringify({ kind: st.kind })); } catch (e) {}
  const caps = Object.entries(D.caps);
  const dates = [...new Set(caps.map(([, c]) => c.date))].sort().reverse();
  if (!st.date || !dates.includes(st.date)) st.date = dates[0] || null;
  $('days').innerHTML = dates.map(d => `<button data-day="${d}" aria-pressed="${d === st.date}">${esc(dayStr(d))}</button>`).join('');

  // 近 30 天命中率
  const kindName = st.kind === 'sea' ? '雲海' : '火燒雲';
  const score = lead => { let n = 0, hit = 0, yes = 0, got = 0, maybe = 0; for (const [k, c] of caps) { if (c.kind !== st.kind) continue; const ob = OBS.observed(k, c), o = ob.o; if (ob.maybe) maybe++; if (o == null) continue; const f = fcOf(c, lead); if (!f) continue; n++; const y = called(f, c); if (y === o) hit++; if (o) { yes++; if (y) got++; } } return { n, hit, yes, got, maybe }; };
  const a = score('prev'), b = score('latest');
  $('sum').innerHTML = `<h2>${kindName}：近 30 天預報準不準</h2>
    <div class="kpis"><div><span>有預報可比對</span><strong>${b.n} 次</strong></div><div><span>實際出景</span><strong>${b.yes} 次</strong></div><div><span>出景有報到（最新預報）</span><strong>${b.got}／${b.yes}</strong></div>
    <div><span>命中率（前一天預報）</span><strong>${pct(a.hit, a.n)}</strong></div><div><span>命中率（最新預報）</span><strong>${pct(b.hit, b.n)}</strong></div></div>
    <p class="note">沒出景的日子本來就多，只看命中率會偏樂觀，要一起看「出景有報到」。${a.maybe ? `另有 ${a.maybe} 筆「疑似雲海」還沒確認，不算進來。` : ''}12/3 換了新的預報公式，之前的是舊公式報的。</p>`;

  // 選定日期的清單
  const day = caps.filter(([, c]) => c.date === st.date && c.kind === st.kind);
  if (!st.slot || !day.some(([, c]) => c.slot === st.slot)) st.slot = day.some(([, c]) => c.slot === 'pm') ? 'pm' : 'am';
  document.querySelectorAll('[data-k="slot"]').forEach(b => b.setAttribute('aria-pressed', st.slot === b.dataset.v));
  const rows = day.filter(([, c]) => c.slot === st.slot).map(([k, c]) => ({ k, c, ob: OBS.observed(k, c), p: fcOf(c, 'latest'), pv: fcOf(c, 'prev') }));
  const ord = r => r.ob.o === true ? 3 : r.ob.maybe ? 2 : r.ob.o === false ? 1 : 0;
  rows.sort((x, y) => (ord(y) - ord(x)) || ((y.p ? y.p[y.c.kind] : -1) - (x.p ? x.p[x.c.kind] : -1)));
  const tag = TAG[st.slot][st.kind];
  const yes = rows.filter(r => r.ob.o === true).length, known = rows.filter(r => r.ob.o != null).length, maybe = rows.filter(r => r.ob.maybe).length;
  $('listTitle').textContent = st.date ? `${dayStr(st.date)} ${WHEN[tag]}${kindName}：${known ? `${yes}／${known} 個景點有出景` : maybe ? '' : '還沒有判定結果'}${maybe ? `${known ? '，另有 ' : ''}${maybe} 個疑似待確認` : ''}` : '';
  $('list').innerHTML = rows.length ? rows.map(recHtml).join('') : `<div class="empty">${st.date ? '這個時段還沒有畫面。時段過後 1～3 小時內會自動補上。' : '還沒有拍照紀錄。'}</div>`;
  const no = D.spots.filter(s => !OBS.canSee(s[0], st.kind, st.slot)).map(s => esc(s[1]));
  $('nocam').innerHTML = no.length ? `<b>沒有鏡頭可以確認${kindName}的景點（${no.length} 個）：</b>${no.join('、')}。附近沒有${st.kind === 'sea' ? '拍得到山谷' : '拍得到天空'}的直播鏡頭，所以不判定。` : '';
}

function recHtml({ k, c, ob, p, pv }) {
  const pn = p ? p[c.kind] : null, vn = pv ? pv[c.kind] : null;
  const chip = ob.maybe ? '<span class="chip maybe">疑似雲海，待確認</span>' : ob.o == null ? `<span class="chip">無法判定${ob.why ? '：' + esc(ob.why) : ''}</span>` : `<span class="chip ${ob.o ? 'yes' : 'no'}">${ob.o ? '有出景' : '沒有'}${ob.src === '自動' ? '' : '（看過畫面確認）'}${ob.why ? '（' + esc(ob.why) + '）' : ''}</span>`;
  const hit = ob.o == null || !p ? '' : (called(p, c) === ob.o ? '<span class="chip hit">預報命中</span>' : '<span class="chip miss">預報沒中</span>');
  const hhmm = iso => new Date(iso).toLocaleTimeString('zh-TW', { hour12: false, hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Taipei' });
  const shots = c.imgs.filter(im => !OBS.skip(im.cam, c)).map(im => {
    const bad = OBS.bad(im), sc = OBS.score(im, c.kind);
    const pic = im.ok && im.auto && im.auto.still ? '<div class="noimg">公告圖或斷訊，不判定</div>' : im.shot ? `<a href="${esc(im.shot)}" target="_blank" rel="noopener"><img src="${esc(im.shot)}" alt="${esc(im.name)}" loading="lazy"></a>` : `<div class="noimg">${im.ok ? '照片已過期' : '抓不到畫面'}</div>`;
    return `<figure class="sh${bad ? ' ex' : ''}">${pic}<span class="sc">${esc(sc)}</span><figcaption><a href="${esc(Observe.camUrl(im.cam))}" target="_blank" rel="noopener">${esc(im.name)}</a>${im.t ? `｜${hhmm(im.t)} 的畫面` : ''}</figcaption></figure>`;
  }).join('');
  return `<div class="rec${ob.o ? ' yes' : ''}"><div class="rec-h"><b>${esc(spotName(c.spot))}</b>${chip}${hit}
    <span class="fc">預報：最新 <strong>${pn == null ? '–' : pn + '%'}</strong>｜前一天 ${vn == null ? '–' : vn + '%'}</span>
    <span class="note">${c.slot === 'am' ? '日出' : '日落'} ${esc(c.sunT)}</span></div>
    <div class="shots">${shots}</div></div>`;
}

async function load() {
  try {
    const r = await fetch('data.json?t=' + Date.now()); if (!r.ok) throw new Error('HTTP ' + r.status);
    D = await r.json();
  } catch (e) { setStatus('err', '讀不到資料，稍後再重新整理看看。'); return; }
  OBS = Observe.makeObserver({ caps: D.caps, labels: D.labels, cams: D.cams });
  const t = new Date(D.built).toLocaleString('zh-TW', { hour12: false, timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  setStatus('ok', `更新於 ${t}｜${D.spots.length} 個景點｜近 30 天共 ${Object.keys(D.caps).length} 筆紀錄`);
  $('ver').textContent = `v${D.version}`;
  render();
}

document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { st[b.dataset.k] = b.dataset.v; render(); }));
$('days').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (b) { st.date = b.dataset.day; st.slot = null; render(); } });
load();
setInterval(load, 10 * 60e3);
}
