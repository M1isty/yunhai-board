// 實際有沒有出景：把一筆紀錄（多支鏡頭的判定分數）合成一個結果
// 看板（board.js）、驗證頁（verify.js）、後台報表（report.js）、雲端拍照（core.js）共用這一份
(function (root) {
  const TH = { sea: 30, fire: 50 }; // 雲海疑似、火燒雲成立
  // 預報幾 % 以上算「報會出現」：公式第 2 版起機率最高 50%，門檻跟著換；舊紀錄照舊門檻 55%
  const CALL = { 2: { sea: 25, fire: 40 }, 1: { sea: 55, fire: 55 } };
  const called = (rec, kind) => rec[kind] >= CALL[rec.v >= 2 ? 2 : 1][kind];

  // 哪些鏡頭真的看得到：s = 山谷（可判雲海）、f = 天空（可判火燒雲，清晨、傍晚都判）
  //   a = 只判清晨火燒雲、p = 只判傍晚火燒雲：鏡頭背對那一側的太陽，看到的是港口燈光、灰色的天，
  //   會被當成火燒雲（2026/12/4～12/9 看過 125 張自動判「有」的畫面，錯的 26 張有 24 張是這種）
  // 2026/12/3 逐支看過真實畫面決定。沒列的不判定：水底、停車場、寺廟、鐵路、遊樂設施、全天域星空、維護中、湖面海面（會被當雲海）
  const VIEW = {
    taoyuanbaling: 'sf', taoyuansangui: 'sf', tpsjsyx2: 'sf', twshidingqiandaolake: 'sf', taiping: 'sf', shizhao: 'sf', xiaoliyuanshan: 'sf', indigoalishan: 'sf',
    shenglifarm: 'sf', eryanping: 'sf', lulin: 's', xlyelgjtjsyx: 'sf', sciyakou: 'sf', gxmlpdpytj: 'sa', hllsssjsyx: 'sf', sunmoonlakejinlongmountain: 'sf',
    balingmalunfort: 'f', tpsjsyx: 'f', twdatunmountainrange: 'f', dtzrgy: 'f', jfkcd: 'p', gmsdjsyx: 'f', C03Itx8iSC0: 'a', oceanviewtower: 'f', KkDSzZcqQTQ: 'f', chihshang: 'a',
    ymswyttbpd: 'a', xyktcc: 'f', gysjsyx: 'p', balileftbank: 'a', huayuan: 'a', sunmoonlakecienpagoda: 'f',
    // 七星潭北埔安檢所：清晨、傍晚都是灰色海灘帶一點粉紅，6 天判「有」6 次、只有 1 次是真的，不判
  };
  // 鏡頭離景點太遠就不能代表：雲海很局部，火燒雲看的是同一片天空
  const MAX_M = { sea: 6000, fire: 15000 };

  // 攝影機的原始頁面
  const camUrl = id => id === 'lulin' ? 'https://airtw.moenv.gov.tw/CHT/EnvMonitoring/Central/SitePhoto.aspx?Site=' + encodeURIComponent('鹿林山') : 'https://tw.live/cam/?id=' + encodeURIComponent(id);

  function makeObserver({ caps, labels, cams, th }) {
    const T = Object.assign({}, TH, th || {});
    labels = labels || {}; const human = labels.human || {}, excluded = labels.excluded || {};
    const dist = {}; for (const [sp, l] of Object.entries(cams || {})) for (const c of l) dist[sp + '|' + c[0]] = c[2];
    // 這支鏡頭為什麼不拿來判這一筆（空字串 = 會判）
    function skip(cam, cap) {
      if (cam in excluded) return excluded[cam] ? '已排除' : '';
      const v = VIEW[cam]; if (!v) return '拍不到山谷或天空';
      if (cap.kind === 'sea') { if (!v.includes('s')) return '看不到山谷'; }
      else if (!/[fap]/.test(v)) return '看不到天空';
      else if (cap.slot && !v.includes('f') && !v.includes(cap.slot === 'am' ? 'a' : 'p')) return cap.slot === 'am' ? '鏡頭朝西，清晨不判' : '鏡頭朝東，傍晚不判';
      const d = dist[cap.spot + '|' + cam]; if (d > MAX_M[cap.kind]) return `離景點 ${(d / 1000).toFixed(0)} km，太遠`;
      return '';
    }
    // 畫面本身不能用
    function bad(im) {
      if (!im.ok) return '沒有畫面';
      const a = im.auto; if (!a || a.v < 5) return '沒有即時畫面';
      return a.still ? '不是即時畫面' : a.few ? '即時畫面太少' : a.dark ? '太暗' : '';
    }
    function observed(key, cap) {
      const hu = human[key];
      if (hu !== undefined && hu !== null) return typeof hu === 'object' ? { o: hu.o, src: hu.src || '人工' } : { o: hu, src: '人工' };
      const use = (cap.imgs || []).filter(i => !skip(i.cam, cap));
      if (!use.length) { const d = (cap.imgs || []).map(i => skip(i.cam, cap)).find(w => /朝/.test(w)); return { o: null, why: d || '附近沒有看得到的鏡頭' }; }
      const rs = use.filter(i => !bad(i)).map(i => i.auto);
      if (!rs.length) return { o: null, why: bad(use[0]) };
      if (cap.kind === 'fire') return { o: rs.some(r => r.fire >= T.fire), src: '自動', why: rs.every(r => r.fog) ? '起霧' : '' };
      if (rs.some(r => r.sea >= T.sea && !r.fog)) return labels.unsure && labels.unsure[key] ? { o: null, why: '看過畫面，分不出來' } : { o: null, maybe: true, why: '疑似雲海，待確認' };
      return { o: false, src: '自動', why: rs.some(r => r.fog) ? '起霧' : '' };
    }
    // 有幾支鏡頭能判這個景點
    const canSee = (spot, kind, slot) => ((cams || {})[spot] || []).some(c => /ytimg|AirSitePic/.test(c[3]) && !skip(c[0], { spot, kind, slot }));
    const score = (im, kind) => { const b = bad(im); if (b) return b; const a = im.auto; return (kind === 'sea' ? `雲海 ${a.sea}` : `火燒雲 ${a.fire}`) + (a.fog ? '｜起霧' : ''); };
    return { TH: T, observed, bad, skip, score, canSee };
  }

  const api = { TH, CALL, VIEW, MAX_M, called, camUrl, makeObserver };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Observe = api;
})(typeof window !== 'undefined' ? window : globalThis);
