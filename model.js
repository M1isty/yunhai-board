// 預報模型：景點、日出日落、雲海／火燒雲機率公式
// 網頁（index.html）和本機伺服器（server.js）共用這一份
// [id,name,lat,lon,alt,area,雲海人]
const SPOTS=[
['lala','桃園-拉拉山',24.70,121.43,1600,'N'],['yulao','新竹-宇老觀景台',24.6675,121.282,1450,'N'],['shanshang','新竹-山上人家',24.6045,121.089,1200,'N'],
['taiping','宜蘭-太平山',24.50,121.53,1950,'N'],['datun','台北-大屯山',25.18,121.52,1092,'N',1],['chahu','新北-無耳茶壺山',25.10,121.86,600,'N'],
['erge','新北-二格山',24.9672,121.6196,678,'N'],['quepo','苗栗-鵲婆山',24.47,120.88,680,'C'],['xianshan','苗栗-仙山',24.53,120.97,967,'C'],
['yundong','苗栗-大湖雲洞山莊',24.3887,120.822,865,'C',1],['wuling','台中-武陵農場',24.3506,121.3091,2140,'C'],['gaomei','台中-高美濕地',24.31,120.55,5,'C'],
['dongshi','台中-東勢林場',24.23,120.84,600,'C'],['hehuan','南投-合歡山武嶺',24.1371,121.2761,3275,'C',1],['qingjing','南投-清境',24.06,121.16,1750,'C'],
['songbo','南投-松柏嶺',23.8348,120.6347,400,'C'],['huashan','雲林-古坑華山',23.5951,120.5959,500,'C'],['mei36','嘉義-梅山36彎',23.5413,120.6335,700,'C',1],
['taiping2','嘉義-梅山太平雲梯',23.5579,120.5977,1050,'C'],['zhushan','嘉義-阿里山祝山',23.5104,120.8237,2451,'C',1],['dingshi','嘉義-頂石棹',23.4755,120.6971,1300,'C',1],
['xiding','嘉義-隙頂',23.47,120.66,1050,'C',1],['tataka','嘉義-塔塔加夫妻樹',23.47,120.89,2610,'C'],['yanping','嘉義-二延平步道',23.421,120.65,1180,'S'],
['penghu','澎湖-西嶼',23.57,119.58,20,'S'],['erliao','台南-二寮',22.9928,120.4097,300,'S'],['xiziwan','高雄-西子灣',22.63,120.26,10,'S'],
['yakou','高雄-南橫埡口',23.27,120.98,2722,'S'],['dawu','屏東-北大武山',22.63,120.75,2100,'S'],['longpan','屏東-龍磐公園',21.95,120.85,60,'S'],
['qixing','花蓮-七星潭',24.03,121.63,10,'E'],['luye','台東-鹿野高台',22.92,121.13,350,'E'],['guanshan','台東-關山親水公園',23.04,121.17,270,'E'],
['sanxian','台東-三仙台',23.12,121.41,10,'E'],['qishan','台北-七星山',25.17,121.55,1120,'N'],['jinmian','新北-五分山',25.07,121.78,757,'N'],
['beiyi','宜蘭-太平山見晴',24.5024,121.5253,1900,'N'],['sixty','花蓮-六十石山',23.2191,121.3176,800,'E'],
// 2026/12/01 新增的景點。座標以 OpenStreetMap 為準，金針山是約略位置
['jinlong','南投-魚池金龍山',23.9038,120.9064,820,'C'],['chaowu','南投-日月潭朝霧碼頭',23.8682,120.9162,750,'C'],['jiangma','苗栗-大湖薑麻園',24.389,120.8227,850,'C'],
['buyan','新北-九份不厭亭',25.0894,121.8478,530,'N'],['yinghan','新北-觀音山硬漢嶺',25.1359,121.4267,615,'N'],['jinzhen','台東-太麻里金針山',22.63,120.94,1340,'E'],
['chike','花蓮-玉里赤科山',23.3882,121.3878,900,'E']
];
const LV=[975,950,925,900,850,800,700];
const HF=['cloud_cover_low','cloud_cover_mid','cloud_cover_high','relative_humidity_2m','wind_speed_10m',...LV.map(l=>'cloud_cover_'+l+'hPa'),...LV.map(l=>'geopotential_height_'+l+'hPa'),...LV.map(l=>'relative_humidity_'+l+'hPa')];
const API='https://api.open-meteo.com/v1/forecast?latitude='+SPOTS.map(s=>s[2]).join(',')+'&longitude='+SPOTS.map(s=>s[3]).join(',')+'&elevation='+SPOTS.map(s=>s[4]).join(',')+'&hourly='+HF.join(',')+'&wind_speed_unit=ms&timezone=Asia%2FTaipei&forecast_days=5';
// 火燒雲看 4 個氣象模式的平均雲量，比只看一個準
const API2='https://api.open-meteo.com/v1/forecast?latitude='+SPOTS.map(s=>s[2]).join(',')+'&longitude='+SPOTS.map(s=>s[3]).join(',')+'&elevation='+SPOTS.map(s=>s[4]).join(',')+'&hourly=cloud_cover_low,cloud_cover_mid,cloud_cover_high&models=best_match,ecmwf_ifs025,gfs_seamless,icon_seamless&timezone=Asia%2FTaipei&forecast_days=5';
function sunMin(lat,lon,dateStr,rise){
  const d=new Date(dateStr+'T12:00:00Z');const N=Math.floor((d-Date.UTC(d.getUTCFullYear(),0,0))/864e5);const g=2*Math.PI/365*(N-1);
  const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  const dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  const r=Math.PI/180,ha=Math.acos(Math.cos(90.833*r)/(Math.cos(lat*r)*Math.cos(dec))-Math.tan(lat*r)*Math.tan(dec))/r;
  return 720-4*(lon+(rise?ha:-ha))-eq+480;
}
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.round(m%60)).padStart(2,'0');
// 機率公式第 2 版（2026/12/3）。用 11/22～12/2 的真實直播畫面校準，逐日留出驗證：
//   火燒雲 549 筆（118 筆真的有燒）：Brier 0.210 → 0.149；報 40～50% 的實際 44%、報 0～10% 的實際 3%
//   雲海   211 筆（只有 20 筆真的有）：Brier 0.146 → 0.082。樣本少，之後資料多了要再校準
// 單靠雲量預報就只有這個把握度，所以最高只會到 50%，不硬報 90%
const FV=2;                       // 公式版本，跟著預報紀錄一起存
const MODELS=['best_match','ecmwf_ifs025','gfs_seamless','icon_seamless'];
// 低雲擋光（越多越差）× 中雲遮住（實際上中雲多反而不燒）× 高雲當畫布（萬里無雲只剩 45%）
function fireP(low,mid,high){
  return Math.round(50*(1-low/100)*(1-.8*mid/100)*(.45+.55*(1-Math.exp(-high/15))));
}
// 景點腳下有雲層 × 高出雲頂 × 風小；景點本身濕度 ≥90% 開始扣，接近 100% 是人在雲裡（起霧）
function seaP(low,rh,wind,top,alt){
  const gap=alt-top;const altF=gap<=30?.12:Math.min(1,.4+gap/500);
  const rhF=Math.min(1,Math.max(0,(rh-55)/38));const wF=Math.min(1,Math.max(.2,1-(wind-1.5)/7));
  const fog=rh>=90?1-(rh-90)*.07:1;
  return Math.round(50*(.15+.85*low/100)*(.35+.65*rhF)*wF*altF*fog);
}
// 由各氣壓層找低於景點的雲層：回傳 {cover, top}
function deck(h,i,alt){
  let cover=0,top=0;
  for(const l of LV){const z=h['geopotential_height_'+l+'hPa'][i],c=h['cloud_cover_'+l+'hPa'][i],q=h['relative_humidity_'+l+'hPa'][i];
    if(z==null)continue;if(z>alt+50)break;
    const wet=(q??0)>=80||(c??0)>=40;
    if(wet){cover=Math.max(cover,c>=40?c:Math.min(100,55+((q??80)-80)*4));top=z+150}else if(top)break}
  return{cover:Math.round(cover),top:top||Math.max(0,alt-600)};
}
// 兩份一起抓；第二份（多模式）失敗就只用第一份
async function fetchAll(opt){
  const [a,b]=await Promise.all([fetch(API,opt&&opt()),fetch(API2,opt&&opt()).then(r=>r.ok?r.json():null).catch(()=>null)]);
  if(!a.ok)throw new Error('HTTP '+a.status);return compute(await a.json(),b);
}
function compute(json,multi){
  const arr=Array.isArray(json)?json:[json],mul=multi?(Array.isArray(multi)?multi:[multi]):[];const res={};let days=[];
  arr.forEach((loc,k)=>{const s=SPOTS[k];if(!s)return;const h=loc.hourly;res[s[0]]={};
    const dates=[...new Set(h.time.map(t=>t.slice(0,10)))];if(!days.length)days=dates;
    dates.forEach(d=>{res[s[0]][d]={};
      for(const slot of['am','pm']){const m=sunMin(s[2],s[3],d,slot==='am');const want=d+'T'+String(Math.round(m/60)).padStart(2,'0');
        const i=h.time.findIndex(t=>t.startsWith(want));if(i<0)continue;
        const mh=mul[k]&&mul[k].hourly,mi=mh?mh.time.indexOf(h.time[i]):-1;
        const cc=v=>{const a=mi<0?[]:MODELS.map(n=>mh[v+'_'+n]&&mh[v+'_'+n][mi]).filter(x=>x!=null);return a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):h[v][i]};
        const low=cc('cloud_cover_low'),mid=cc('cloud_cover_mid'),high=cc('cloud_cover_high'),rh=h.relative_humidity_2m[i],w=h.wind_speed_10m[i];
        const dk=deck(h,i,s[4]);
        res[s[0]][d][slot]={sea:seaP(dk.cover,rh,w,dk.top,s[4]),fire:fireP(low,mid,high),low,mid,high,rh:Math.round(rh),w:+w.toFixed(1),top:Math.round(dk.top),cover:dk.cover,t:hm(m)}}
    })});
  return{days,res};
}
if(typeof module!=="undefined")module.exports={SPOTS,LV,HF,API,API2,FV,fetchAll,sunMin,hm,fireP,seaP,deck,compute};
