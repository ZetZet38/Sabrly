/* ---------- Training: Datenmodell ----------
   S.training: {days:[{id,name,sub,col,blocks}], ex:{eigene Übungen}, weeks:{Montag:{d:{0..6:[ids]},s:{0..6:'F'|'S'|'N'}}}, habit, rhabit, hr}
   Baustein: {k:'ex',id,e,p:[{k,r}],lo,hi,rest,note,ss?} (ss = Supersatz-Kennung, gilt nur für direkt aufeinanderfolgende Bausteine) oder {k:'emom',id,v(Sek.),n(Runden),it:[{e,r,k}],note} (id „kx:…“ = Komplex, siehe komplexe.js)
   Pro Tag in LOGS: tr:[{id,day,n,st,en,feel,wu?:{m?,t:[…]},x:[{b,e,s:[{k,r,q?}],ws?:[{k,r}],nq?:[Index],n?:Text,ss?,pa?,lo?,hi?} | {b,em:{v,n,it,ok}}]}]  (ws = Aufwärmsätze, zählen nirgends mit; wu = Aufwärmen: Minuten bis zum 1. Arbeitssatz + was gemacht wurde; nq/n = Notiz zur Übung; pa = geplante Pause, lo/hi = Bereich, wenn die Übung nicht im Plan des Tages steht), run:[{id,t,dur,km,hr,max,iv,g}]
   Garmin (vom Widget): run[].g = Werte der Uhr (km-Splits, Zonen …), ga:[{id,k:'str'|'oth',n,st,ts,dur,hr,max,kcal,te,z}], gdel:[gelöschte Garmin-IDs]
   Firestore kennt keine Arrays in Arrays – darum überall Objekte in Listen. */
const TCOL={g:'var(--c-g)',b:'var(--c-b)',o:'var(--c-o)',p:'var(--c-p)',r:'var(--c-r)',y:'var(--c-y)'};
const RUNK={'@L':{n:'Lauf locker',s:'Lauf',col:'b'},'@I':{n:'Intervalle',s:'Int.',col:'o'}};
const clampI=(v,a,b,d)=>{v=Math.round(+v);return Number.isFinite(v)?Math.max(a,Math.min(b,v)):d};
const fk=v=>v==null||v===''?'':String(Math.round(+v*100)/100).replace('.',',');
const pnum=v=>{const n=parseFloat(String(v??'').replace(',','.'));return Number.isFinite(n)?n:null};
const msx=s=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+':'+pad(s%60)};
const hmsx=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600);return h?h+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60):msx(s)};
const TR=()=>S.training;
const EXD=id=>(TR()&&TR().ex&&TR().ex[id])||LIB[id]||{n:'Übung',t:'kg',m:{},i:2.5,tp:[],er:'',al:[]};
const TDAY=id=>(TR()&&TR().days.find(x=>x.id===id))||null;
const ICTR=ICO.gym;
function normBlock(b,i){b=b&&typeof b==='object'?b:{};
  if(b.k==='emom'){const it=(Array.isArray(b.it)?b.it:[]).filter(x=>x&&x.e).slice(0,6).map(x=>({e:String(x.e),r:clampI(x.r,1,200,6),k:pnum(x.k)||0}));
    return {k:'emom',id:String(b.id||ohneId('b-',i)),v:clampI(b.v,10,900,60),n:clampI(b.n,1,60,10),it:it.length?it:[{e:'chinup',r:6,k:0}],note:String(b.note||'').slice(0,140)}}
  const p=(Array.isArray(b.p)?b.p:[]).filter(x=>x&&typeof x==='object').slice(0,12).map(x=>({k:x.k==null||x.k===''?null:pnum(x.k),r:clampI(x.r,0,999,8)}));
  const lo=clampI(b.lo,1,999,8);
  return {k:'ex',id:String(b.id||ohneId('b-',i)),e:String(b.e||'bank'),p:p.length?p:[{k:null,r:lo},{k:null,r:lo},{k:null,r:lo}],lo,hi:Math.max(lo,clampI(b.hi,1,999,12)),rest:clampI(b.rest,0,1800,90),note:String(b.note||'').slice(0,140),...(b.ss?{ss:String(b.ss).slice(0,24)}:{})}}
function normCustom(v,id){const m={};if(v.m&&typeof v.m==='object'){for(const k of MUS)if(+v.m[k]>0)m[k]=Math.min(1,+v.m[k]);if(+v.m.Arme>0&&!m.Bizeps&&!m.Trizeps){m.Bizeps=m.Trizeps=Math.min(1,+v.m.Arme)}}
  return {n:String(v.n||'Übung').slice(0,40),t:['kg','bw','time'].includes(v.t)?v.t:'kg',sd:v.sd?1:0,du:v.du?1:0,m,i:pnum(v.i)||2.5,tp:(Array.isArray(v.tp)?v.tp:[]).map(String).filter(Boolean).slice(0,6),er:String(v.er||'').slice(0,200),vid:String(v.vid||'').slice(0,300),al:(Array.isArray(v.al)?v.al:[]).map(String).slice(0,6),own:1,id,...(v.weg?{weg:1}:{})}}
// kommt die Übung in einem gespeicherten Training vor, auch als Runde?
const exBenutzt=id=>Object.values(LOGS).some(M=>Object.values(M?.days||{}).some(e=>(Array.isArray(e?.tr)?e.tr:[]).some(s=>(s.x||[]).some(x=>x.e===id||(x.em?.it||[]).some(t=>t.e===id)))));
function normTraining(t){if(!t||typeof t!=='object')return null;
  const days=(Array.isArray(t.days)?t.days:[]).filter(d=>d&&typeof d==='object').slice(0,14).map((d,i)=>({id:String(d.id||ohneId('d-',i)),name:String(d.name||'Training').slice(0,24),sub:String(d.sub||'').slice(0,30),col:TCOL[d.col]?d.col:'g',blocks:ssClean((Array.isArray(d.blocks)?d.blocks:[]).slice(0,24).map(normBlock))}));
  const ex={};if(t.ex&&typeof t.ex==='object')for(const [k,v] of Object.entries(t.ex))if(v&&typeof v==='object'&&v.n)ex[k]=normCustom(v,k);
  const weeks={},old=addDays(weekStart(iso(new Date(NOW()))),-7*20);
  if(t.weeks&&typeof t.weeks==='object')for(const [k,v] of Object.entries(t.weeks)){if(!/^\d{4}-\d\d-\d\d$/.test(k)||k<old||!v||typeof v!=='object')continue;
    const d={},s={};for(let i=0;i<7;i++){const a=v.d&&v.d[i];if(Array.isArray(a)&&a.length)d[i]=a.map(String).slice(0,4);const sh=v.s&&v.s[i];if(['F','S','N'].includes(sh))s[i]=sh}
    weeks[k]={d,s}}
  return {days,ex,weeks,habit:String(t.habit||''),rhabit:String(t.rhabit||''),hr:clampI(t.hr,100,200,150),snd:t.snd!==false,wake:t.wake!==false,rem:t.rem!==false,laut:!!t.laut,pm:!!t.pm}}

/* ---------- Vorlagen ---------- */
const TB=(e,p,lo,hi,rest,note)=>({k:'ex',e,p,lo,hi,rest,note:note||''});
const TP=(n,k,r)=>Array.from({length:n},()=>({k,r}));
const TPLS=[
 {id:'ppc',n:'Push · Pull · Tag C',d:'Funktional: Kraft, Core und Laufen zusammen. 3 Krafttage.',days:[
   {name:'Push',col:'g',blocks:[TB('dips',[{k:27.5,r:8},{k:25,r:10},{k:22.5,r:11}],8,12,120,'Satz 1 Stopp bei 8 · Satz 2–3 bis RIR 1'),TB('landmine',TP(3,12.5,10),10,12,90),TB('brustpresse',TP(3,105,10),8,12,90),TB('swings',TP(5,28,8),8,10,60,'Explosiv – Kraft vor Wiederholungen'),TB('carry',TP(3,24,40),40,50,60,'Sekunden je Seite'),TB('katana',TP(3,50,10),10,12,60)]},
   {name:'Pull',col:'b',blocks:[TB('klimmzug',[{k:25,r:8},{k:22.5,r:8},{k:20,r:8}],6,10,150,'Satz 1 = 8 anstreben'),TB('tbar',TP(3,60,10),8,10,120),TB('stepups',TP(3,16,6),6,8,90,'RIR 2–3 · geht es locker → 2 × 20 kg'),TB('lrot',TP(4,10,5),5,5,60,'+5 kg, wenn du jede Wdh. sauber abbremst'),TB('facepull',TP(4,32.5,15),12,15,60,'RIR 2 · Gewicht 30–35 kg'),TB('curls',TP(3,65,10),10,12,60)]},
   {name:'Tag C',sub:'Oberkörper',col:'o',blocks:[{k:'emom',v:60,n:10,it:[{e:'chinup',r:6,k:0},{e:'dips',r:6,k:0}],note:'Im Wechsel, Körpergewicht'},TB('brustpresse',TP(3,95,10),10,12,90),TB('kelso',TP(3,60,10),10,12,90),TB('kcurls',TP(3,60,10),10,12,60,'2–3 Sätze'),TB('katanag',TP(3,45,10),10,12,60),TB('facepull',TP(3,32.5,15),12,15,60,'Gewicht 30–35 kg')]}]},
 {id:'ppl',n:'Push · Pull · Beine',d:'Klassischer Split, 3 Tage, für Muskelaufbau.',days:[
   {name:'Push',col:'g',blocks:[TB('bank',TP(4,null,8),6,10,150),TB('schraeg',TP(3,null,10),8,12,90),TB('schulterkh',TP(3,null,10),8,12,90),TB('seitheben',TP(3,null,12),12,15,60),TB('trizeps',TP(3,null,12),10,15,60)]},
   {name:'Pull',col:'b',blocks:[TB('latzug',TP(3,null,10),8,12,120),TB('tbar',TP(3,null,10),8,12,120),TB('kabelrudern',TP(3,null,10),10,12,90),TB('facepull',TP(3,null,15),12,15,60),TB('szcurls',TP(3,null,10),10,12,60),TB('hammer',TP(2,null,10),10,12,60)]},
   {name:'Beine',col:'p',blocks:[TB('squat',TP(4,null,8),6,10,180),TB('rdl',TP(3,null,8),8,10,150),TB('beinpresse',TP(3,null,10),10,12,120),TB('beinbeuger',TP(3,null,10),10,12,90),TB('waden',TP(3,null,12),12,15,60),TB('plank',TP(3,0,45),45,60,60)]}]},
 {id:'ou',n:'Oberkörper · Unterkörper',d:'2 Tage im Wechsel, gut für 2–4 Einheiten pro Woche.',days:[
   {name:'Oberkörper',col:'g',blocks:[TB('bank',TP(4,null,8),6,10,150),TB('kabelrudern',TP(4,null,10),8,12,120),TB('schulterkh',TP(3,null,10),8,12,90),TB('latzug',TP(3,null,10),8,12,90),TB('trizeps',TP(2,null,12),10,15,60),TB('szcurls',TP(2,null,10),10,12,60)]},
   {name:'Unterkörper',col:'p',blocks:[TB('squat',TP(4,null,8),6,10,180),TB('rdl',TP(3,null,8),8,10,150),TB('bulgarian',TP(3,null,10),8,12,90),TB('beinbeuger',TP(3,null,10),10,12,90),TB('waden',TP(3,null,12),12,15,60),TB('pallof',TP(3,null,10),10,12,60)]}]},
 {id:'gk',n:'Ganzkörper A · B',d:'Alles an einem Tag, 2 Varianten im Wechsel.',days:[
   {name:'Ganzkörper A',col:'g',blocks:[TB('squat',TP(3,null,8),6,10,150),TB('bank',TP(3,null,8),6,10,150),TB('kabelrudern',TP(3,null,10),8,12,90),TB('seitheben',TP(2,null,12),12,15,60),TB('plank',TP(3,0,45),45,60,60)]},
   {name:'Ganzkörper B',col:'b',blocks:[TB('kreuzheben',TP(3,null,6),5,8,180),TB('schulterkh',TP(3,null,10),8,12,90),TB('latzug',TP(3,null,10),8,12,90),TB('ausfall',TP(2,null,10),8,12,90),TB('carry',TP(3,null,40),40,50,60)]}]},
 {id:'leer',n:'Leer',d:'Du stellst deine Tage selbst zusammen.',days:[]}];
function tplDays(t){return clone(t.days).map(d=>({...d,id:'d-'+newId(),blocks:d.blocks.map(b=>({...b,id:'b-'+newId()}))}))}

/* ---------- Abfragen ---------- */
const wkOf=ws=>(TR()&&TR().weeks[ws])||null;
const planDay=(ws,i)=>{const w=wkOf(ws),a=w&&w.d[i];return Array.isArray(a)?a.filter(x=>RUNK[x]||TDAY(x)):[]};
const hasPlan=ws=>{const w=wkOf(ws);return !!w&&Object.values(w.d).some(a=>a&&a.length)};
const sessOf=d=>{const a=dayGet(d)?.tr;return Array.isArray(a)?a:[]};
const runsOf=d=>{const a=dayGet(d)?.run;return Array.isArray(a)?a:[]};
/* ---------- Garmin: Werte von der Uhr (das Sabrly-Widget in Scriptable übernimmt sie) ---------- */
var GST=null; // Status-Dokument „garmin“: {at,err,n,last}
const gaOf=d=>{const a=dayGet(d)?.ga;return Array.isArray(a)?a.filter(x=>x&&typeof x==='object'&&x.id):[]};
// Garmin-Krafttraining den Sabrly-Sessions zuordnen: nächste Startzeit (≤ 3 h). Bei einem nachgetragenen Training ist die Uhrzeit geschätzt: Gibt es je eins, gehören sie zusammen.
function gaPair(d){const ses=sessOf(d).slice().sort((a,b)=>(a.st||0)-(b.st||0)),G=gaOf(d).filter(x=>x.k==='str'),m=new Map(),used=new Set(),one=ses.length===1&&G.length===1;
  for(const s of ses){let best=null,bd=Infinity;for(const g of G){if(used.has(g.id))continue;const dd=g.ts&&s.st?Math.abs(g.ts-s.st):0;if(dd<bd){bd=dd;best=g}}
    if(best&&(bd<=3*3600e3||(one&&s.lt))){m.set(s.id,best);used.add(best.id)}}
  return {bySess:m,free:gaOf(d).filter(x=>!used.has(x.id))}}
const GTEL={RECOVERY:'Erholung',BASE:'Grundlage',AEROBIC_BASE:'Grundlage',TEMPO:'Tempo',LACTATE_THRESHOLD:'Laktatschwelle',THRESHOLD:'Schwelle',VO2MAX:'VO2max',ANAEROBIC_CAPACITY:'anaerobe Kapazität',SPEED:'Schnelligkeit',SPRINT:'Sprint',NO_BENEFIT:'kein Effekt'};
const gLbl=l=>l?(GTEL[l]||String(l).toLowerCase().replace(/_/g,' ')):'';
const ZC=['var(--faint)','var(--c-b)','var(--c-g)','var(--c-o)','var(--c-r)'];
const zRange=(zb,i)=>zb&&zb[i]!=null&&zb[i+1]!=null?`${+zb[i]+1}–${+zb[i+1]}`:'';
function zoneBar(z,zb){if(!Array.isArray(z))return '';const tot=z.reduce((a,b)=>a+(+b||0),0);if(!tot)return '';
  return `<div class="gz" role="img" aria-label="Zeit in Pulszonen">${z.map((v,i)=>+v?`<i style="flex:${+v};background:${ZC[i]}"></i>`:'').join('')}</div><div class="gzl">${z.map((v,i)=>`<span><b style="color:${ZC[i]}">Z${i+1}</b> ${Math.round((+v||0)/60)} min${zRange(zb,i)?`<small>${zRange(zb,i)}</small>`:''}</span>`).join('')}</div>`}
const gaMeta=x=>[x.dur?hmsx(x.dur):'',x.km?fk(x.km)+' km':'',x.hr?'Ø '+x.hr+(x.max?' / max '+x.max:''):'',x.kcal?x.kcal+' kcal':''].filter(Boolean).join(' · ');
const gaName=x=>x.k==='str'?'Krafttraining':(x.n||'Training');
function gaHero(d,x,lbl){const str=x.k==='str';
  return `<div class="thero gah" style="--c:${str?TCOL.g:TCOL.p}"><span class="label">${esc(lbl)} · Garmin${x.st?' · '+esc(x.st):''}</span><h3>${esc(gaName(x))}</h3><span class="meta">${esc(gaMeta(x))}${x.te!=null?' · TE '+fk(x.te):''}</span>${zoneBar(x.z)}
    <div class="btns">${str&&d<=today()?`<button type="button" class="btn" data-a="wfree" data-d="${d}">Sätze nachtragen</button>`:''}<button type="button" class="btn" data-a="gahide" data-d="${d}" data-id="${esc(x.id)}">Ausblenden</button></div></div>`}
// Ein-/Auslaufen und Hauptteil aus den Lauf/Geh-Abschnitten (p: 'e' Einlaufen, 'a' Auslaufen)
const SEGN={r:'Laufen',w:'Gehen',j:'Traben'};
// Laufen und Traben zählen als Bewegung, Gehen getrennt
const segSum=L=>{const R=L.filter(x=>x.k!=='w'),W=L.filter(x=>x.k==='w'),t=R.reduce((a,x)=>a+x.t,0),m=R.reduce((a,x)=>a+x.m,0);
  return {t,m,h:t?Math.round(R.reduce((a,x)=>a+(x.h||0)*x.t,0)/t):0,w:W.reduce((a,x)=>a+x.t,0)}};
function segParts(g){const S=Array.isArray(g&&g.seg)?g.seg:[];return {E:S.filter(x=>x.p==='e'),M:S.filter(x=>!x.p),A:S.filter(x=>x.p==='a')}}
const segLine=(lb,L)=>{const s=segSum(L);return `${lb} ${msx(s.t)} · ${s.m} m${s.m&&s.t?' · '+msx(s.t/(s.m/1000))+' /km':''}${s.h?' · Ø '+s.h:''}${s.w?` · dazu ${msx(s.w)} gehen`:''}`};
// Übersicht ganz oben: das Wichtigste auf einen Blick
function gTop(R,sec,km){const g=R.g;if(!g)return '';const d=pdate(R.d),hr=+R.hr||0;
  return `<div class="card glass gtop"><div class="gtd"><span>${DL[wd(R.d)]}, ${d.getDate()}. ${MS[d.getMonth()]}${g.st?' · '+esc(g.st)+' Uhr':''}</span><b>${esc(g.n||'Lauf')}</b></div>
    <div class="gbig"><b class="num">${km?fk(km):'–'}</b><span>km</span></div>
    <div class="gq"><div><b class="num">${hr||'–'}<small> bpm</small></b><span>Ø Herzfrequenz</span></div><div><b class="num">${sec&&km?hmsx(sec/km):'–'}<small> /km</small></b><span>Ø Pace</span></div>
      <div><b class="num">${sec?hmsx(sec):'–'}</b><span>Gesamtzeit</span></div><div><b class="num">${esc(g.kcal||'–')}</b><span>Kalorien</span></div></div></div>`}
// Lauf-Seite: alles, was die Uhr gemessen hat
function gRunCard(r){const g=r.g;if(!g)return '';
  const k=(v,l)=>v||v===0?`<div><b class="num">${esc(v)}</b><span>${l}</span></div>`:'';
  let h=`<div class="card glass stack gcard" style="gap:12px"><span class="label">Von deiner Uhr</span>
    <div class="gk">${k(g.cad||'','Schritte/min')}${k(g.asc?g.asc+' m':'','Höhenmeter')}${k(g.te!=null?fk(g.te):'','Trainingseffekt')}${k(g.load||'','Belastung')}</div>
    ${g.lbl?`<span class="hint">Wirkung laut Garmin: ${esc(gLbl(g.lbl))}${g.ate?' · anaerob '+fk(g.ate):''}</span>`:''}`;
  if(g.z)h+=`<span class="label">Pulszonen</span>${zoneBar(g.z,g.zb)}`;
  if(g.km&&g.km.length){const P=g.km.map(x=>x.m?x.t*1000/x.m:x.t),full=P.filter((p,i)=>!g.km[i].m),mx=Math.max(...full,1),mn=Math.min(...full,mx);
    h+=`<span class="label">Kilometer</span><div class="gkm"><div class="hd"><span>km</span><span></span><span>Pace</span><span>Puls</span></div>${g.km.map((x,i)=>{const p=P[i],w=x.m?20:mx===mn?100:40+(mx-p)/(mx-mn)*60;
      return `<div><span class="num">${x.m?fk(Math.round(x.m/10)/100):i+1}</span><i style="width:${w.toFixed(0)}%"></i><b class="num">${msx(p)}</b><small class="num">${esc(x.h||'–')}</small></div>`}).join('')}</div>`}
  const W=(g.seg||[]).filter(x=>x.k==='w');
  if(g.seg&&g.seg.length&&r.t!=='iv'){if(W.length)h+=`<span class="hint">${W.length} kurze Gehpause${W.length>1?'n':''}, zusammen ${msx(W.reduce((a,x)=>a+x.t,0))} – bei lockeren Läufen zählt der Lauf als Ganzes.</span>`}
  else if(g.seg&&g.seg.length){const {E,M,A}=segParts(g);
    h+=`<span class="label">${M.some(x=>x.k==='j')?'Intervalle und Traben':'Laufen und Gehen'}</span>${E.length?`<div class="gside"><b>Einlaufen</b><span>${esc(segLine('',E).trim())}</span></div>`:''}
      <div class="gseg"><div class="hd"><span></span><span>Zeit</span><span>Strecke</span><span>Pace</span><span>Puls</span></div>${M.map(x=>`<div class="${x.k==='r'?'r':'w'}"><span>${SEGN[x.k]||'Laufen'}</span><span class="num">${msx(x.t)}</span><span class="num">${esc(x.m)} m</span><span class="num">${x.m&&x.t?msx(x.t/(x.m/1000)):''}</span><span class="num">${esc(x.h||'')}</span></div>`).join('')}</div>
      ${A.length?`<div class="gside"><b>Auslaufen</b><span>${esc(segLine('',A).trim())}</span></div>`:''}
      <span class="hint">Pace in min/km, Puls in bpm. ${M.some(x=>x.k==='j')?'Schnelle Abschnitte und Traben erkennt Sabrly am Tempo.':'Die Uhr erkennt selbst, wann du gehst.'}${g.ivx?` Erkannt: ${esc(ivName(g.ivx))}${g.ivx.pz?', dazwischen '+esc(g.ivx.pz):''}${E.length||A.length?' – Ein- und Auslaufen stehen getrennt':''}.`:''}</span>`}
  if(g.lap&&g.lap.length>1){const LI={1:'Pause',2:'Einlaufen',3:'Auslaufen',4:'Erholung'};
    h+=`<details class="glap"><summary>Runden der Uhr (${g.lap.length})</summary><div class="hd"><span></span><span>Strecke</span><span>Zeit</span><span>Pace</span><span>Puls</span></div>${g.lap.map((x,i)=>`<div${LI[x.i]?' class="w"':''}><span>${LI[x.i]?LI[x.i]:i+1+'.'}</span><span class="num">${fk(Math.round(x.m/10)/100)} km</span><span class="num">${msx(x.t)}</span><span class="num">${x.m?msx(x.t/(x.m/1000)):''}</span><span class="num">${esc(x.h||'')}</span></div>`).join('')}</details>`}
  return h+'</div>'}
function allSess(kind){const out=[];for(const k of Object.keys(LOGS).sort().reverse()){const days=LOGS[k]?.days||{};
  for(const d of Object.keys(days).sort().reverse()){const a=days[d]&&days[d][kind];if(Array.isArray(a))for(let i=a.length-1;i>=0;i--)if(a[i])out.push({d,s:a[i]})}}return out}
const itemName=id=>RUNK[id]?RUNK[id].n:(TDAY(id)?.name||'Training');
const itemCol=id=>TCOL[RUNK[id]?RUNK[id].col:(TDAY(id)?.col||'g')];
const shortName=n=>n.length>6?n.slice(0,5)+'.':n;
function dayMin(D){let s=0;D.blocks.forEach((b,i)=>{const r=ssRun(D.blocks,i),mid=r&&i!==r[r.length-1];const K=kxVon(b);s+=(K?K.rd*(kxSek(K.it)+K.rest):b.k==='emom'?b.n*b.v:b.p.length*((mid?15:b.rest)+60))+(r&&i!==r[0]?30:120)});return Math.max(5,Math.round(s/300)*5)}
const ICLINK=ICO.link.replace('class="ic"','class="ic iclink"');
/* ---------- Supersätze: direkt aufeinanderfolgende Übungen mit gleichem ss ---------- */
// Indizes des Supersatzes, zu dem L[i] gehört (mindestens 2 hintereinander), sonst null – für Bausteine, Trainingsmodus und gespeicherte Einheiten
function ssRun(L,i){const x=L[i];if(!x||!x.ss||x.k==='emom'||x.em)return null;let a=i,b=i;while(a>0&&L[a-1]&&L[a-1].ss===x.ss)a--;while(b<L.length-1&&L[b+1]&&L[b+1].ss===x.ss)b++;return b>a?Array.from({length:b-a+1},(_,k)=>a+k):null}
function ssClean(L){L.forEach((x,i)=>{if(x&&x.ss&&!ssRun(L,i))delete x.ss});return L}
// letztes Mal, dass diese Übung gemacht wurde – egal an welchem Trainingstag (b bleibt für Aufrufer, zählt nicht): {d,x,f}
// innerhalb eines Tages: jüngste Einheit zuerst (allSess), in einer Einheit der letzte Eintrag der Übung
function lastFor(b,e,skip){for(const {d,s} of allSess('tr')){if(skip&&s.id===skip)continue;const L=s.x||[];
  for(let i=L.length-1;i>=0;i--){const x=L[i];if(x&&x.e===e&&Array.isArray(x.s)&&x.s.length)return {d,x,f:s.feel}}}return null}
// bef: nur Einheiten vor {d,st} (für Bestwerte einer gespeicherten Einheit)
function histFor(e,b,bef){const L=[];for(const {d,s} of allSess('tr')){if(bef&&!(d<bef.d||(d===bef.d&&(s.st||0)<(bef.st||0))))continue;for(const x of s.x||[])if(x.e===e&&(!b||x.b===b)&&Array.isArray(x.s)&&x.s.length)L.push({d,s:x.s,f:s.feel,n:TDAY(s.day)?.name||s.n||''})}return L}
/* ---------- Stand einer Übung: überall derselbe, egal an welchem Tag sie steht ----------
   Gewicht und Wdh. = letztes Mal (lastFor). Pause, Bereich, Satzzahl und Plan-Notiz = Baustein, nach dem sie zuletzt gemacht wurde, sonst ein anderer Tag mit ihr,
   sonst was die letzte Einheit selbst gespeichert hat (pa/lo/hi: „nur für heute“ hinzugefügt oder getauscht). Im Supersatz zählt die Pause der Runde, darum kommt sie nie von dort. */
const exStd=e=>{const t=EXD(e).t==='time';return {p:TP(3,t?0:null,t?40:10),lo:t?40:8,hi:t?60:12,rest:90,note:''}};
// noch auf den Vorgaben, also nie eingestellt
function exRoh(b){const d=exStd(b.e);return b.rest===d.rest&&b.lo===d.lo&&b.hi===d.hi&&!b.note&&b.p.length===3&&b.p.every(x=>x.k===d.p[0].k&&x.r===d.p[0].r)}
// {p,lo,hi,rest,note,d,ref}, null = nie gemacht und nirgends eingestellt. bid = dieser Baustein zählt nicht als Quelle
function exStand(e,bid){const P=[],H=[];TR().days.forEach(D=>D.blocks.forEach((b,i)=>{if(b.k==='ex'&&b.e===e&&b.id!==bid&&!exRoh(b))P.push({b,ss:!!ssRun(D.blocks,i)})}));
  for(const {s} of allSess('tr'))for(const x of (s.x||[]).slice().reverse())if(x&&x.e===e&&x.b!==bid&&Array.isArray(x.s)&&x.s.length)H.push(x);
  const L=lastFor('',e),solo=P.filter(q=>!q.ss),q=H.map(x=>solo.find(q=>q.b.id===x.b)).find(Boolean)||solo[0],hx=q?null:H.find(x=>x.pa!=null),R=q?q.b:P.length?P[0].b:null;if(!L&&!R)return null;
  const s=exStd(e),lo=R?R.lo:hx&&hx.lo||s.lo,l=L?L.x.s:null;
  return {p:l?Array.from({length:Math.min(12,R?R.p.length:l.length)},(_,j)=>{const z=l[j]||l[l.length-1];return {k:z.k,r:z.r}}):clone(R.p),lo,hi:Math.max(lo,R?R.hi:hx&&hx.hi||s.hi),rest:q?q.b.rest:hx?hx.pa:s.rest,note:R?R.note:'',d:L?L.d:null,ref:!!(R||hx)}}
const exNeu=(e,o)=>{const n=exStand(e)||exStd(e);return normBlock({k:'ex',e,p:n.p,lo:n.lo,hi:n.hi,rest:n.rest,note:n.note,...o})};
// Bausteine, die noch auf den Vorgaben stehen, bekommen den Stand der Übung
function exFrisch(D){let n=0;D.blocks.forEach((b,i)=>{if(b.k!=='ex'||!exRoh(b))return;const z=exStand(b.e,b.id);if(!z||!z.ref)return;b.p=z.p;b.lo=z.lo;b.hi=z.hi;b.note=z.note;if(!ssRun(D.blocks,i))b.rest=z.rest;n++});if(n)touch('state');return n}
// Pause geändert: gilt an jedem Tag mit dieser Übung (nicht im Supersatz). Liefert die Zahl der anderen Tage
function exPause(e,v,dayId){let n=0;TR().days.forEach(D=>{if(D.id===dayId)return;let c=0;D.blocks.forEach((b,i)=>{if(b.k==='ex'&&b.e===e&&b.rest!==v&&!ssRun(D.blocks,i)){b.rest=v;c=1}});n+=c});if(n)touch('state');return n}
const exPauseTxt=(e,v)=>`${EXD(e).n}: ${msx(v)} Pause gilt jetzt an jedem Tag`;
function setsTxt(sets,e){const D=EXD(e);if(!sets||!sets.length)return '';const ks=sets.map(s=>+s.k||0),rs=sets.map(s=>s.r),same=ks.every(k=>k===ks[0]);
  const kt=D.t==='bw'&&!ks.some(Boolean)?'KG':same?(sets.length>1?sets.length+' × ':'')+(D.t==='bw'?'+':'')+fk(ks[0])+' kg':ks.map(fk).join(' · ')+' kg';
  return kt+' × '+rs.join(' · ')+(D.t==='time'?' s':'')+(D.sd?' je Seite':'')}
const topOf=sets=>{let b=null;for(const s of sets||[]){const k=+s.k||0;if(!b||k>b.k||(k===b.k&&s.r>b.r))b={k,r:+s.r||0}}return b};
// doppelte Progression: erst Wiederholungen bis zum oberen Ende, dann Gewicht. „Hart“ hält das Gewicht.
// RIR (Wiederholungen in Reserve, q 0–4; 4 = „4+“): RIR 0 → halten, überall Luft (≥ 3) → mehr steigern.
const rirOf=sets=>(sets||[]).filter(s=>s.q!=null).map(s=>+s.q);
function suggest(lo,hi,e,sets,feel){const D=EXD(e);if(!sets||!sets.length)return '';const top=Math.max(...sets.map(s=>+s.k||0)),inc=D.i||2.5,q=rirOf(sets),zero=q.includes(0),air=q.length>0&&Math.min(...q)>=3,big=q.length>0&&Math.min(...q)>=4;
  if(sets.every(s=>s.r>=hi)){if(feel===2)return `${fk(top)} kg halten – letztes Mal war es hart`;if(zero)return `${fk(top)} kg halten – letztes Mal ohne Reserve (RIR 0)`;
    const st=big?inc*2:inc;return D.t==='bw'&&!top?`Ziel erreicht → ${fk(st)} kg Zusatzgewicht`:`${fk(top+st)} kg${D.t==='bw'?' Zusatz':''}${big?' (viel Luft)':''} · wieder ab ${lo}${D.t==='time'?' s':''}`}
  if(sets.some(s=>s.r<lo))return `${fk(top)} kg halten · Ziel ${lo}–${hi}${D.t==='time'?' s':' Wdh.'}`;
  if(zero)return `${fk(top)} kg · Wdh. halten (RIR 0)`;
  if(air)return D.t==='time'?`${fk(top)} kg · +10 s (viel Luft)`:`${fk(top)} kg · +2 Wdh. (viel Luft)`;
  return D.t==='time'?`${fk(top)} kg · +5 s`:`${fk(top)} kg · +1 Wdh.`}
// „Wie schwer war's?“ aus RIR: Ø ≤ 1 → hart, Ø ≥ 3 → leicht, sonst okay (null ohne RIR)
function feelFromRir(W){const q=[];for(const x of W.it)if(x.k==='ex')for(const s of x.sets)if(wDone(s)&&s.q!=null)q.push(+s.q);if(!q.length)return null;const a=q.reduce((u,v)=>u+v,0)/q.length;return a<=1?2:a>=3?0:1}
// Plateau: mindestens 5 Einheiten, die letzten 5 ohne Fortschritt
function plateau(b,e){const H=histFor(e).slice(0,5);if(H.length<5)return '';const sc=H.map(h=>{const t=topOf(h.s);return t.k*1000+h.s.filter(s=>(+s.k||0)===t.k).reduce((a,s)=>a+(+s.r||0),0)});
  if(Math.max(...sc.slice(0,4))>sc[4])return '';const t=topOf(H[0].s);
  return `Seit 5 Einheiten kein Fortschritt (${fk(t.k)} kg × ${t.r}). Tipp: eine Woche etwa 10 % leichter (Deload) oder über das Pfeil-Symbol eine Variante.`}
function trHabit(kind){const T=TR();if(!T)return null;const hs=S.habits.filter(h=>!h.archived);
  if(kind==='run'){if(T.rhabit==='-')return null;const r=hs.find(h=>h.id===T.rhabit)||(!T.rhabit?hs.find(h=>/lauf|laufen|joggen|running/i.test(h.name)):null);if(r)return r}
  if(T.habit==='-')return null;return hs.find(h=>h.id===T.habit)||(!T.habit?hs.find(h=>/training|gym|sport|workout|fitness|kraft/i.test(h.name)):null)||null}
function tickHabit(d,kind){const x=trHabit(kind);if(!x||d>today()||isDone(x,d))return null;const e=dayEnsure(d);if(!e.h||typeof e.h!=='object')e.h={};
  e.h[x.id]=stepVal(x,d);cAb(x,d,true);return x}
// Sätze pro Muskelgruppe einer Woche: erledigt und geplant
function muscleWeek(ws){const done={},plan={};MUS.forEach(m=>{done[m]=0;plan[m]=0});
  const add=(o,e,n)=>{for(const [m,f] of Object.entries(EXD(e).m||{}))if(o[m]!=null)o[m]+=n*f};
  for(let i=0;i<7;i++){const d=addDays(ws,i);
    for(const s of sessOf(d))for(const x of s.x||[]){const K=kxEin(x);if(K)K.it.forEach(t=>add(done,t.e,K.ok));else if(x.em){x.em.ok.forEach((ok,k)=>{if(ok&&x.em.it.length)add(done,x.em.it[k%x.em.it.length].e,1)})}else add(done,x.e,(x.s||[]).length)}
    for(const id of planDay(ws,i)){const D=TDAY(id);if(!D)continue;for(const b of D.blocks){const K=kxVon(b);if(K)K.it.forEach(t=>add(plan,t.e,K.rd));else if(b.k==='emom')b.it.forEach((t,k)=>add(plan,t.e,Math.ceil((b.n-k)/b.it.length)));else add(plan,b.e,b.p.length)}}}
  return {done,plan}}
const MRANGE={Brust:[10,20],Rücken:[10,20],Schultern:[8,16],Bizeps:[6,14],Trizeps:[6,14],Beine:[10,20],Core:[6,12]};

/* ---------- Zeitrad: iOS-Zeitauswahl als Minuten | Sekunden ---------- */
function twheel(sec,attrs,cls){sec=Math.max(0,Math.round(sec||0));const m=Math.min(23,Math.floor(sec/60)),s=sec%60;
  return `<span class="tw ${cls||''}"><b class="num">${m}:${pad(s)}</b><input type="time" class="tw-in" value="${pad(m)}:${pad(s)}" ${attrs} aria-label="Dauer wählen, Minuten und Sekunden"></span>`}
const twVal=v=>{const m=/^(\d{1,2}):(\d{2})/.exec(v||'');return m?+m[1]*60+ +m[2]:null};
// Dauer wie von der Uhr: 10130 → 1:01:30, 536 → 5:36
function fmtClock(v){v=String(v||'').replace(/[^\d:.,]/g,'');if(!v)return '';let p;
  if(/^\d+$/.test(v)){const s=v.slice(-2),m=v.slice(-4,-2),h=v.slice(0,-4);p=[+h||0,+m||0,+s||0]}
  else{const a=v.split(/[:.,]/).map(x=>+x||0);p=a.length>=3?a.slice(-3):[0,a[0]||0,a[1]||0]}
  let [h,m,s]=p;m+=Math.floor(s/60);s%=60;h+=Math.floor(m/60);m%=60;return h?`${h}:${pad(m)}:${pad(s)}`:`${m}:${pad(s)}`}
const clockSec=v=>{const a=String(v||'').split(':').map(x=>+x||0);return a.length===3?a[0]*3600+a[1]*60+a[2]:a.length===2?a[0]*60+a[1]:+a[0]||0};

/* ---------- Training: Ansichten ---------- */
const itemKey=id=>RUNK[id]?RUNK[id].col:(TDAY(id)?.col||'g');
function tagHTML(id,done){const k=itemKey(id);return `<span class="ttag${done?' ok':''}" style="--c:${TCOL[k]}">${esc(RUNK[id]?RUNK[id].s:shortName(itemName(id)))}</span>`}
const doneItem=(d,id)=>RUNK[id]?runsOf(d).some(r=>(r.t==='iv')===(id==='@I')):sessOf(d).some(s=>s.day===id);
function weekCounts(ws){let kp=0,kd=0,lp=0,ld=0;for(let i=0;i<7;i++){const d=addDays(ws,i);for(const id of planDay(ws,i)){if(RUNK[id])lp++;else kp++}kd+=sessOf(d).length;ld+=runsOf(d).length}return {kp,kd,lp,ld}}
function vTSetup(){
  return `<header class="top"><div class="head"><div><h1>Wie trainierst du?</h1><span class="sub">Wähle eine Vorlage. Ändern kannst du später alles.</span></div></div></header>
  ${TPLS.map(t=>`<button type="button" class="tpl-big glass press" data-a="tsetup" data-v="${t.id}"><b>${esc(t.n)}</b><span>${esc(t.d)}</span>${t.days.length?`<span class="ttags">${t.days.map(d=>`<span class="ttag" style="--c:${TCOL[d.col]}">${esc(d.name)}</span>`).join('')}</span>`:''}</button>`).join('')}`}
function vTraining(){const T=TR();if(!T)return vTSetup();wRestore();
  const t=today(),sel=UI.tsel||t,ws=weekStart(sel),de=pdate(addDays(ws,6)),dsd=pdate(ws);
  let days='';for(let i=0;i<7;i++){const d=addDays(ws,i),L=planDay(ws,i),extra=sessOf(d).filter(s=>!L.includes(s.day)).length+runsOf(d).filter(r=>!L.includes(r.t==='iv'?'@I':'@L')).length+gaPair(d).free.length;
    days+=`<button type="button" class="twd${d===t?' t':''}${d===sel?' sel':''}" data-a="tsel" data-d="${d}" aria-label="${fmtLong(d)}"><small>${DN[i]}</small><b class="num">${pdate(d).getDate()}</b>${L.length?L.map(id=>tagHTML(id,doneItem(d,id))).join(''):extra?'<span class="ttag ok">+1</span>':'<span class="ttag rest">–</span>'}</button>`}
  const C=weekCounts(ws);let mn=0,km=0;for(let i=0;i<7;i++){const d=addDays(ws,i);for(const s of sessOf(d)){const m=s.en&&s.st?(s.en-s.st)/60000:0;if(m>0&&m<400)mn+=m}for(const r of runsOf(d)){mn+=(+r.dur||0)/60;km+=+r.km||0}for(const x of gaPair(d).free)mn+=(+x.dur||0)/60}
  const st=(v,g,n)=>`<div><b>${v}${g?`<small>/${g}</small>`:''}</b><span>${n}</span></div>`;
  let h=`<header class="top"><div class="head"><div><h1>Training</h1><span class="sub">KW ${kw(ws)} · ${dsd.getDate()}. ${MS[dsd.getMonth()]} – ${de.getDate()}. ${MS[de.getMonth()]}</span></div><div class="acts"><button type="button" class="iconbtn" data-a="tweek" data-dir="-1" aria-label="Vorherige Woche">${ICO.left}</button><button type="button" class="iconbtn" data-a="tweek" data-dir="1" aria-label="Nächste Woche">${ICO.right}</button></div></div>
    <div class="wst">${st(C.kd,C.kp,'Kraft')}${st(C.ld,C.lp,'Laufen')}${st(Math.round(mn),0,'Minuten')}${km?st(fk(Math.round(km*10)/10),0,'Kilometer'):''}</div><div class="twk">${days}</div></header>`;
  if(!hasPlan(ws)){const pv=hasPlan(addDays(ws,-7));
    h+=`<div class="card glass stack" style="gap:10px"><b style="font-size:17px">${ws===weekStart(t)?'Diese Woche':'KW '+kw(ws)} ist noch nicht geplant</b><span class="hint" style="font-size:14px">Verteil deine Trainings rund um deine Schichten.</span>
      <div class="btns"><button type="button" class="btn pri" data-a="tplan" data-ws="${ws}">Woche planen</button>${pv?`<button type="button" class="btn" data-a="tplancopy" data-ws="${ws}">Wie Vorwoche</button>`:''}</div></div>`}
  h+=dayCards(sel);
  // Sätze pro Muskelgruppe (erledigt / geplant)
  const M=muscleWeek(ws);if(MUS.some(m=>M.done[m]||M.plan[m])){const mx=Math.max(22,...MUS.map(m=>Math.max(M.done[m],M.plan[m])));
    h+=`<section class="sec"><h2>Sätze pro Muskel</h2><div class="card glass stack" style="gap:16px"><div class="mbars">${MUS.map(m=>{const [a,b]=MRANGE[m],v=M.done[m],p=M.plan[m];
      return `<div class="mbar${p&&p<a?' lo':''}"><span>${m}</span><div class="tr"><u style="left:${a/mx*100}%;width:${(b-a)/mx*100}%"></u><s style="width:${Math.min(100,p/mx*100)}%"></s><i style="width:${Math.min(100,v/mx*100)}%"></i></div><b class="num">${Math.round(v)}<small>/${Math.round(p)}</small></b></div>`}).join('')}</div>
      <span class="hint">Kräftig: erledigt, blass: geplant. Der Rahmen zeigt, wie viel für Muskelaufbau sinnvoll ist.${MUS.filter(m=>M.plan[m]&&M.plan[m]<MRANGE[m][0]).length?' Darunter: '+MUS.filter(m=>M.plan[m]&&M.plan[m]<MRANGE[m][0]).join(', ')+'.':''}</span></div></section>`}
  h+=`<section class="sec"><h2>Planen und auswerten</h2><div class="list set">${srow('cal','var(--i-b)','Woche planen','','data-a="tplan" data-ws="'+ws+'"')}${srow('list','var(--i-r)','Trainingstage',T.days.length,'data-a="tdays"')}${srow('run','var(--i-o)','Laufen','','data-a="truns"')}${srow('trophy','var(--i-y)','Übungen und Bestwerte','','data-a="texl"')}${srow('copy','var(--i-n)','Woche für Claude kopieren','','data-a="copyweek" data-ws="'+ws+'"')}</div></section>`;
  // ganz unten: die letzten Einheiten, der ganze Verlauf eine Seite weiter
  const L=histAll();
  if(L.length)h+=`<section class="sec" id="tlast"><h2>Letzte Trainings</h2><div class="list">${L.slice(0,5).map(histRow).join('')}</div>${L.length>5?`<button type="button" class="btn" data-a="thist">Ganzer Verlauf (${L.length})</button>`:''}</section>`;
  return h}
// Kraft, Läufe und Garmin-Einheiten ohne eigenen Eintrag gemischt, neueste zuerst
function histAll(){const L=[...allSess('tr').map(x=>({...x,k:'tr'})),...allSess('run').map(x=>({...x,k:'run'}))];
  for(const k of Object.keys(LOGS))for(const d of Object.keys(LOGS[k]?.days||{}))if(gaOf(d).length)for(const x of gaPair(d).free)L.push({d,s:x,k:'ga'});
  const at=x=>+x.s.st||0;return L.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:at(b)-at(a))}
const histRow=({d,s,k})=>k==='run'?runRow(d,s):k==='tr'?sessRow(d,s):`<div class="trow"><span class="si" style="--c:${TCOL[s.k==='str'?'g':'p']}">${ICO.watch}</span><span class="tt"><b>${esc(gaName(s))}</b><span>${fmtShort(d)}${gaMeta(s)?' · '+esc(gaMeta(s)):''}</span></span></div>`;
// Seite „Verlauf“: alle Einheiten nach Monaten, mit Filter. Erst sechs Monate, sonst dauert das Zeichnen nach ein paar Jahren spürbar.
function pTHist(){const f=UI.page.f||'',A=histAll(),L=A.filter(x=>!f||(f==='run'?x.k==='run':x.k==='tr'||(x.k==='ga'&&x.s.k==='str'))),M=new Map();for(const x of L){const m=x.d.slice(0,7);if(!M.has(m))M.set(m,[]);M.get(m).push(x)}
  let h=topbar('Verlauf')+`<div class="seg">${[['','Alle'],['tr','Kraft'],['run','Laufen']].map(([v,n])=>`<button type="button" class="${f===v?'on':''}" data-a="thistf" data-v="${v}" aria-pressed="${f===v}">${n}</button>`).join('')}</div>`;
  if(!L.length)return h+`<div class="card glass empty">${ICO.gym}<b>Noch nichts eingetragen</b><span class="muted">Jede Einheit, die du speicherst, erscheint hier.</span></div>`;
  const zeig=6+(UI.page.n||0);for(const [m,X] of [...M].slice(0,zeig)){const km=X.reduce((s,x)=>s+(x.k==='run'?+x.s.km||0:0),0);
    h+=`<section class="sec thist" data-m="${m}" style="gap:9px"><div class="gh">${MN[+m.slice(5)-1]} ${m.slice(0,4)}<span>${X.length} ${X.length===1?'Einheit':'Einheiten'}${km?' · '+fk(Math.round(km*10)/10)+' km':''}</span></div><div class="list">${X.map(histRow).join('')}</div></section>`}
  return h+(M.size>zeig?`<button type="button" class="btn" data-a="thistn">Ältere anzeigen</button>`:'')}
function runRow(d,r){const T=TR();
  return swipeRow(`<button type="button" class="trow" data-a="runedit" data-d="${d}" data-id="${esc(r.id)}"><span class="si" style="--c:${TCOL[r.t==='iv'?'o':'b']}">${ICO.run}</span><span class="tt"><b>${r.t==='iv'?'Intervalle':'Lauf'}${r.t!=='iv'&&r.hr&&T&&r.hr<T.hr?' · locker':''}</b><span>${fmtShort(d)} · ${esc(runLine(r))}</span></span>${ICO.right}</button>`,
    sa('sa-del','rundelq',`data-d="${d}" data-id="${esc(r.id)}"`,IC.del,'Löschen')+sa('sa-edit','runedit',`data-d="${d}" data-id="${esc(r.id)}"`,IC.edit,'Ändern'))}
function sessRow(d,s){const D=TDAY(s.day),KK=(s.x||[]).map(kxEin).filter(Boolean),sets=(s.x||[]).reduce((n,x)=>n+(kxEin(x)?0:x.em?x.em.ok.filter(Boolean).length:(x.s||[]).length),0),mins=s.en&&s.st?Math.round((s.en-s.st)/60000):0,gx=gaPair(d).bySess.get(s.id);
  return swipeRow(`<button type="button" class="trow" data-a="wview" data-d="${d}" data-id="${esc(s.id)}"><span class="si" style="--c:${TCOL[D?.col||'g']}">${ICO.gym}</span><span class="tt"><b>${esc(s.n||D?.name||'Training')}</b><span>${fmtShort(d)}${sets||!KK.length?` · ${sets} ${sets===1?'Satz':'Sätze'}`:''}${KK.length?` · ${KK.length===1?kxG(KK[0])+' · ':''}${kxR(KK.reduce((n,k)=>n+k.ok,0))}`:''}${mins>0&&mins<400&&!KK.length?' · '+mins+' min':''}${gx&&gx.hr&&!KK.length?' · Ø '+esc(gx.hr):''}</span></span>${ICO.right}</button>`,
    sa('sa-del','wdel',`data-d="${d}" data-id="${esc(s.id)}"`,IC.del,'Löschen')+sa('sa-edit','wedit',`data-d="${d}" data-id="${esc(s.id)}"`,IC.edit,'Ändern'))}
function dayCards(sel){const t=today(),ws=weekStart(sel),L=planDay(ws,wd(sel)),lbl=sel===t?'Heute':dayTitle(sel);let h='';
  const ses=sessOf(sel),runs=runsOf(sel),usedS=new Set(),usedR=new Set(),GP=gaPair(sel),gm=s=>{const x=s&&GP.bySess.get(s.id);return x?`<span class="meta gmeta">Garmin: ${esc(gaMeta(x))}${x.te!=null?' · TE '+fk(x.te):''}</span>`:''};
  for(const id of L){if(RUNK[id]){const iv=id==='@I',r=runs.find(x=>(x.t==='iv')===iv&&!usedR.has(x.id));if(r)usedR.add(r.id);const T=TR();
      h+=`<div class="thero run" style="--c:${itemCol(id)}"><span class="label">${esc(lbl)}</span><h3>${esc(RUNK[id].n)}</h3><span class="meta">${r?esc(runLine(r)):iv?'Intervalle, z. B. 4 × 4 min oder 3 × 8 min':'Puls unter '+T.hr}</span>
        ${r?`<button type="button" class="btn" data-a="runedit" data-d="${sel}" data-id="${esc(r.id)}">Lauf ansehen</button>`:sel<=t?`<button type="button" class="btn pri" data-a="runnew" data-d="${sel}" data-k="${iv?'iv':'easy'}">Lauf eintragen</button>`:'<span class="pill">geplant</span>'}</div>`;continue}
    const D=TDAY(id),s=ses.find(x=>x.day===id&&!usedS.has(x.id));if(s)usedS.add(s.id);const run=UI.w&&!UI.w.edit&&UI.w.d===sel&&UI.w.day===id;
    h+=`<div class="thero tap" style="--c:${TCOL[D.col]}" data-a="dayed" data-id="${esc(id)}" role="button" tabindex="0" aria-label="${esc(D.name)} bearbeiten"><span class="label">${esc(lbl)}</span><h3>${esc(D.name)}${D.sub?` <small>· ${esc(D.sub)}</small>`:''}</h3><span class="meta">${D.blocks.length} Übungen · ca. ${dayMin(D)} min</span>
      <div class="exl">${D.blocks.map(b=>{const K=kxVon(b);return `<span>${esc(K?K.n:b.k==='emom'?'EMOM '+b.it.map(x=>EXD(x.e).n).join(' / '):EXD(b.e).n)}<small>${K?`${kxG(K)} · ${kxR(K.rd)}`:b.k==='emom'?b.n+' Runden':`${b.p.length} × ${b.lo}${b.hi>b.lo?'–'+b.hi:''}`}</small></span>`}).join('')}</div>${gm(s)}
      ${run?`<button type="button" class="btn pri" data-a="wresume">Fortsetzen</button>`:s?`<button type="button" class="btn" data-a="wview" data-d="${sel}" data-id="${esc(s.id)}">Zusammenfassung ansehen</button>`:sel<=t?`<button type="button" class="btn pri" data-a="wstart" data-day="${esc(id)}" data-d="${sel}">${sel===t?'Training starten':'Nachtragen'}</button>`:'<span class="pill">geplant</span>'}</div>`}
  for(const s of ses)if(!usedS.has(s.id))h+=`<div class="thero${TDAY(s.day)?' tap':''}" style="--c:${TCOL[TDAY(s.day)?.col||'g']}"${TDAY(s.day)?` data-a="dayed" data-id="${esc(s.day)}" role="button" tabindex="0"`:''}><span class="label">${esc(lbl)}${L.length?' · zusätzlich':''}</span><h3>${esc(s.n)}</h3>${gm(s)}<button type="button" class="btn" data-a="wview" data-d="${sel}" data-id="${esc(s.id)}">Zusammenfassung ansehen</button></div>`;
  for(const r of runs)if(!usedR.has(r.id))h+=`<div class="thero run" style="--c:${TCOL[r.t==='iv'?'o':'b']}"><span class="label">${esc(lbl)}${L.length?' · zusätzlich':''}</span><h3>${r.t==='iv'?'Intervalle':'Lauf'}</h3><span class="meta">${esc(runLine(r))}</span><button type="button" class="btn" data-a="runedit" data-d="${sel}" data-id="${esc(r.id)}">Lauf ansehen</button></div>`;
  for(const x of GP.free)h+=gaHero(sel,x,lbl);
  if(!L.length&&!ses.length&&!runs.length&&!GP.free.length)h+=`<div class="thero rest"><span class="label">${esc(lbl)}</span><h3>${hasPlan(ws)?'Ruhetag':'Nichts geplant'}</h3><span class="meta">${hasPlan(ws)?'Erholung gehört dazu.':'Starte einfach oder plane die Woche.'}</span>${sel<=t?`<div class="btns"><button type="button" class="btn" data-a="wfree" data-d="${sel}">Training starten</button><button type="button" class="btn" data-a="runnew" data-d="${sel}" data-k="easy">Lauf eintragen</button></div>`:''}</div>`;
  else if(sel<=t){ // an einem Tag darf es mehr geben als geplant: zweites Training, Lauf danach
    const live=UI.w&&!UI.w.edit,rOffen=L.filter(id=>RUNK[id]).length>usedR.size,n=ses.length||GP.free.length;
    const B=[live?'':`<button type="button" class="btn" data-a="wfree" data-d="${sel}">${sel<t?'Training nachtragen':n?'Weiteres Training':'Anderes Training'}</button>`,rOffen?'':`<button type="button" class="btn" data-a="runnew" data-d="${sel}" data-k="easy">${runs.length?'Weiterer Lauf':'Lauf eintragen'}</button>`].filter(Boolean);
    if(B.length)h+=`<div class="btns" id="tmehr">${B.join('')}</div>`}
  return h}
// Abschnitt auf der Heute-Seite
function heuteTraining(sel){if(!TR())return '';wRestore();const t=today(),fut=sel>t,L=planDay(weekStart(sel),wd(sel)),ses=sessOf(sel),runs=runsOf(sel),rows=[],usedS=new Set(),usedR=new Set();
  const run=UI.w&&!UI.w.edit&&UI.w.d===sel;
  const row=(cls,col,ic,name,meta,btn)=>`<div class="tday${cls}" style="--c:${col}"><span class="ic">${ic}</span><span class="tx"><b>${esc(name)}</b><span>${esc(meta)}</span></span>${btn}</div>`;
  for(const id of L){if(RUNK[id]){const iv=id==='@I',r=runs.find(x=>(x.t==='iv')===iv&&!usedR.has(x.id));if(r)usedR.add(r.id);
      rows.push(row(r?' ok':'',itemCol(id),ICO.run,RUNK[id].n,r?runLine(r):iv?'Intervalle':'Puls unter '+TR().hr,r?`<button type="button" class="go" data-a="runedit" data-d="${sel}" data-id="${esc(r.id)}" aria-label="Lauf ansehen">${CHECK}</button>`:fut?'<span class="pill">geplant</span>':`<button type="button" class="go" data-a="runnew" data-d="${sel}" data-k="${iv?'iv':'easy'}">Eintragen</button>`));continue}
    const D=TDAY(id),s=ses.find(x=>x.day===id&&!usedS.has(x.id));if(s)usedS.add(s.id);const live=run&&UI.w.day===id;
    rows.push(row(s?' ok':'',TCOL[D.col],ICTR,D.name+(D.sub?' · '+D.sub:''),s?'Erledigt':`${D.blocks.length} Übungen · ca. ${dayMin(D)} min`,
      live?`<button type="button" class="go" data-a="wresume">Weiter</button>`:s?`<button type="button" class="go" data-a="wview" data-d="${sel}" data-id="${esc(s.id)}" aria-label="Zusammenfassung ansehen">${CHECK}</button>`:fut?'<span class="pill">geplant</span>':`<button type="button" class="go" data-a="wstart" data-day="${esc(id)}" data-d="${sel}">${sel===t?'Starten':'Nachtragen'}</button>`))}
  for(const s of ses)if(!usedS.has(s.id))rows.push(row(' ok',TCOL[TDAY(s.day)?.col||'g'],ICTR,s.n,'Erledigt',`<button type="button" class="go" data-a="wview" data-d="${sel}" data-id="${esc(s.id)}" aria-label="Zusammenfassung ansehen">${CHECK}</button>`));
  for(const x of gaPair(sel).free)rows.push(row(' ok',x.k==='str'?TCOL.g:TCOL.p,ICO.watch,gaName(x),gaMeta(x),'<span class="pill">Garmin</span>'));
  for(const r of runs)if(!usedR.has(r.id))rows.push(row(' ok',TCOL[r.t==='iv'?'o':'b'],ICO.run,r.t==='iv'?'Intervalle':'Lauf',runLine(r),`<button type="button" class="go" data-a="runedit" data-d="${sel}" data-id="${esc(r.id)}" aria-label="Lauf ansehen">${CHECK}</button>`));
  if(run&&!rows.some(r=>r.includes('data-a="wresume"')))rows.unshift(row('',TCOL.g,ICTR,UI.w.n,'läuft gerade','<button type="button" class="go" data-a="wresume">Weiter</button>'));
  if(!rows.length)return '';
  return `<section class="sec hl"><div class="sec-h"><h2>Training</h2><button type="button" class="link quiet" data-a="tab" data-t="training">Alle${ICO.right}</button></div><div class="list">${rows.join('')}</div></section>`}

/* ---------- Trainingsmodus ---------- */
function blockOf(dayId,bid){const D=TDAY(dayId);return D?D.blocks.find(b=>b.id===bid)||null:null}
const NQ=['Pause verlängert','links/rechts ungleich','Technik unsauber'];
const WUK={rad:'Rad',band:'Laufband',mob:'Mobility',sets:'Aufwärmsätze'};
const noteTxt=(q,t)=>[...(Array.isArray(q)?q:[]).map(i=>NQ[i]).filter(Boolean),String(t||'').trim()].filter(Boolean).join(' · ');
const wuTxt=(m,t)=>[m>0?m+' min':'',...(Array.isArray(t)?t:[]).map(k=>WUK[k]).filter(Boolean)].filter(Boolean).join(' · ');
const wDone=s=>s.done&&!s.w;                    // abgehakter Arbeitssatz (Aufwärmsätze zählen nicht)
const wNo=(x,j)=>x.sets.slice(0,j).filter(s=>!s.w).length;   // Index unter den Arbeitssätzen
// Zeit bis zum ersten abgehakten Arbeitssatz (oder EMOM-Start) = Aufwärmzeit
const emBegun=x=>x.k==='emom'&&(x.run||x.r>0||x.left!=null||x.ok.some(Boolean));
function wFs(W){if(W.edit)return;const any=W.it.some(x=>x.k==='ex'?x.sets.some(wDone):emBegun(x));if(any&&!W.fs)W.fs=NOW();else if(!any)W.fs=null}
function wItemFromBlock(b,skip){const K=kxVon(b);if(K)return kxItem(K,b.id);if(b.k==='emom')return {k:'emom',b:b.id,v:b.v,n:b.n,its:clone(b.it),ok:Array(b.n).fill(false),r:0,run:false,end:0,left:null,note:b.note};
  const L=lastFor(b.id,b.e,skip),src=j=>(L?(L.x.s[j]||L.x.s[L.x.s.length-1]):null)||b.p[j]||b.p[b.p.length-1]||{k:null,r:b.lo};
  return {k:'ex',b:b.id,e:b.e,orig:b.e,sets:b.p.map((_,j)=>({k:src(j).k,r:src(j).r,done:false})),rest:b.rest,lo:b.lo,hi:b.hi,note:b.note,last:L?L.x.s:null,lf:L?L.f:null,plat:plateau(b.id,b.e),nq:[],nt:'',ln:L?noteTxt(L.x.nq,L.x.n):'',...(b.ss?{ss:b.ss}:{})}}
function wStart(dayId,d){const D=TDAY(dayId);if(!D)return;if(!D.blocks.length){toast('Dieser Tag hat noch keine Übungen.');go({t:'dayed',id:dayId});return}
  exFrisch(D);UI.w={d,day:dayId,n:D.name+(D.sub?' · '+D.sub:''),st:NOW(),edit:null,lt:d<today()?1:0,feel:null,wt:[],wm:null,fs:null,it:ssClean(D.blocks.map(b=>wItemFromBlock(b)))};UI.rest=null;UI.wy=0;wPersist();acUnlock();wakeOn();go({t:'work'})}
/* ---------- Freies Training: kein Trainingstag, Übung für Übung ausgesucht ----------
   day ist leer (''), jede Übung kommt mit ihrem Stand dazu. Gespeichert heißt es nach den Muskeln („Rücken & Bizeps“). */
const wFrei=W=>!!W&&W.day==='';
function wStartFrei(d){UI.w={d,day:'',n:'Freies Training',st:NOW(),edit:null,lt:d<today()?1:0,feel:null,wt:[],wm:null,fs:null,it:[]};UI.rest=null;UI.wy=0;wPersist();acUnlock();wakeOn();go({t:'work'});ACT.waddex()}
function wName(W){if(!wFrei(W))return W.n;const k0=W.it.length?W.it[0].kx:null;if(k0&&W.it.every(x=>x.kx&&x.kx.id===k0.id))return k0.n;const S2={};for(const x of W.it)for(const [e,n] of x.kx?x.its.map(t=>[t.e,x.ok.filter(Boolean).length]):x.k==='emom'?x.its.map((t,k)=>[t.e,x.ok.filter((o,r)=>o&&r%x.its.length===k).length]):[[x.e,x.sets.filter(wDone).length]])for(const [m,v] of Object.entries(EXD(e).m||{}))if(v>=1)S2[m]=(S2[m]||0)+n; // nur Hauptmuskeln
  const L=MUS.filter(m=>S2[m]>0).sort((a,b)=>S2[b]-S2[a]),K=MUS.filter(m=>L.length&&S2[m]>=S2[L[0]]*.4);if(!K.length)return 'Freies Training';
  if(K.length>2&&K.includes('Beine'))return 'Ganzkörper';if(K.length>3)return 'Oberkörper';return K.length<2?K[0]:K.slice(0,-1).join(', ')+' & '+K[K.length-1]}
// eine Übung im Training unter die Kopfzeile holen
function wZeig(i){const c=document.querySelector(`.wrap [data-a="wmore"][data-i="${i}"]`)?.closest('.tss,.texc'),k=$('.wrap>.ptopbar');if(c)window.scrollTo(0,Math.max(0,window.scrollY+c.getBoundingClientRect().top-(k?k.offsetHeight+(parseFloat(getComputedStyle(k).top)||0):0)-14))}
// gespeichertes Training als Arbeitszustand (zum Ändern und für die Zusammenfassung); t = Sekunden seit Start
function wFromSess(d,s,edit){return {d,day:s.day,n:s.n,id:s.id,st:s.st||NOW(),en:s.en||null,edit:edit?s.id:null,lt:s.lt?1:0,feel:s.feel??null,wt:s.wu&&Array.isArray(s.wu.t)?s.wu.t.slice():[],wm:s.wu&&s.wu.m!=null?s.wu.m:null,fs:null,it:ssClean((s.x||[]).map(x=>{const b0=blockOf(s.day,x.b),b=b0&&(b0.k==='emom'||b0.e===x.e||x.lo==null)?b0:null;
    const K=kxEin(x);if(K){const o={k:'emom',b:x.b||'kx:'+K.id,kx:{id:K.id,n:K.n,kb:K.kb,kg:K.kg,rest:K.rest},v:60,n:x.em.n,its:clone(K.it),ok:Array.from({length:x.em.n},(_,k)=>!!x.em.ok[k]),tt:K.t.slice(),run:false,end:0,left:null,note:'',last:null};o.r=kxOffen(o);return o}
    if(x.em)return {k:'emom',b:x.b,v:x.em.v,n:x.em.n,its:clone(x.em.it),ok:x.em.ok.slice(),r:x.em.n,run:false,end:0,left:null,note:''};
    return {k:'ex',b:x.b,e:x.e,orig:x.e,sets:[...(x.ws||[]).map(q=>({k:q.k,r:q.r,done:true,w:1})),...(x.s||[]).map(q=>({k:q.k,r:q.r,done:true,...(q.q!=null?{q:q.q}:{}),...(q.t!=null?{t:q.t}:{})}))],rest:x.pa!=null?x.pa:b?b.rest:90,nb:!b&&x.pa==null,...(x.pa==null?{np:1}:{}),lo:b?b.lo:x.lo||8,hi:b?b.hi:x.hi||12,note:'',last:null,nq:Array.isArray(x.nq)?x.nq.slice():[],nt:x.n||'',ln:'',...(x.ss?{ss:x.ss}:{})}}))}}
function wEdit(d,id){const s=sessOf(d).find(x=>x.id===id);if(!s)return;UI.w=wFromSess(d,s,true);UI.rest=null;UI.wy=0;go({t:'work'})}
const WKEY=()=>lsKey()+':wo';
function wPersist(){if(!UI.w||UI.w.edit){try{localStorage.removeItem(WKEY())}catch(e){}return}const j=JSON.stringify({...UI.w,rs:UI.rest||null});
  for(let n=0;n<2;n++)try{localStorage.setItem(WKEY(),j);return}catch(e){if(n)lsVoll();else saveLocal(true)}} // voll: erst alte Monate vom Gerät nehmen
// Nachgetragenes zählt ab dem Tag, an dem du es begonnen hast, nicht ab dem, für den es gilt
function wRestore(){if(UI.w||UI.wTried===lsKey())return;UI.wTried=lsKey();try{const w=JSON.parse(localStorage.getItem(WKEY())||'null');const da=w&&(w.lt&&w.st?iso(new Date(w.st)):w.d);if(w&&w.it&&(da>=addDays(today(),-1)||(da>=addDays(today(),-14)&&w.it.some(x=>x.k==='ex'?x.sets.some(wDone):x.ok.some(Boolean))))){if(!Array.isArray(w.wt))w.wt=[];w.it.forEach(x=>{if(x.k==='ex'&&!Array.isArray(x.nq)){x.nq=[];x.nt=x.nt||''}if(x.k==='emom'&&x.run){x.left=Math.max(1,Math.ceil((x.end-NOW())/1000));x.run=false}});if(w.rs&&w.rs.end>NOW())UI.rest=w.rs;delete w.rs;UI.w=w}}catch(e){}}
function wClear(){if(UI.w&&!UI.w.edit&&pnHier())pnZu(new Set(['r']));UI.w=null;UI.rest=null;try{localStorage.removeItem(WKEY())}catch(e){}restbar();wakeOff()}
// Notizfeld wächst mit dem Text (kein Scrollen nach rechts); Zeilen grob vorab, genau per noteFit
const noteRows=t=>Math.max(2,Math.min(7,Math.ceil(String(t||'').length/30)));
function noteFit(el){if(!el||el.tagName!=='TEXTAREA')return;el.style.height='auto';el.style.height=Math.max(el.scrollHeight+2,64)+'px'}
function notePanel(x,i){const t=noteTxt(x.nq,x.nt),open=UI.wno===i;
  if(open)return `<div class="tnp" role="group" aria-label="Notiz zur Übung"><div class="twc">${NQ.map((q,k)=>`<button type="button" class="chip${(x.nq||[]).includes(k)?' on':''}" data-a="wnq" data-i="${i}" data-k="${k}" aria-pressed="${(x.nq||[]).includes(k)}">${q}</button>`).join('')}</div>
    <textarea class="tinput tnta" rows="${noteRows(x.nt)}" placeholder="Eigene Notiz …" maxlength="200" autocomplete="off" enterkeyhint="done" data-wn="1" data-i="${i}" aria-label="Notiz">${esc(x.nt||'')}</textarea><button type="button" class="link" data-a="wnote" data-i="${i}" style="align-self:flex-start;font-size:13.5px">Notiz schließen</button></div>`;
  return t?`<button type="button" class="tnl" data-a="wnote" data-i="${i}" aria-label="Notiz bearbeiten">${ICO.note}<span>${esc(t)}</span></button>`:''}
function warmCard(W){const ed=!!W.edit,retro=!!W.lt,t=Array.isArray(W.wt)?W.wt:[];
  const tm=ed?(W.wm>0?W.wm+' min':''):retro?'':msx(((W.fs||NOW())-W.st)/1000);
  return `<div class="card glass stack twu" style="gap:10px"><div class="row between"><span class="label">Aufwärmen</span>${tm?`<span class="num tclock" id="wwu">${tm}</span>`:''}</div>
    <div class="twc">${Object.entries(WUK).map(([k,v])=>`<button type="button" class="chip${t.includes(k)?' on':''}" data-a="wwu" data-k="${k}" aria-pressed="${t.includes(k)}">${v}</button>`).join('')}</div>
    ${ed||retro?'':`<span class="hint">${W.fs?'Aufwärmzeit gemessen.':'Läuft bis zu deinem ersten Arbeitssatz.'}</span>`}</div>`}
function exCard(x,i,cur,ed,ss){const D=EXD(x.e),R=D.t==='time'?'s':'Wdh.',ssLast=!ss||i===ss[ss.length-1];
  let h=`<div class="texc glass${cur?' cur':''}"><div class="texh"><button type="button" class="nm" data-a="exd" data-e="${esc(x.e)}">${esc(D.n)}${x.sw?' <small>· heute getauscht</small>':''}</button><button type="button" class="tib" data-a="exinfo" data-e="${esc(x.e)}" aria-label="Ausführung und Tipps">${ICO.info}</button><button type="button" class="tib" data-a="wswap" data-i="${i}" aria-label="Alternative">${ICO.swap}</button><button type="button" class="tib" data-a="wmore" data-i="${i}" aria-label="Mehr: Supersatz, Entfernen">${ICO.more}</button></div>`;
  if(!ed){if(x.last)h+=`<span class="tlast">Letztes Mal: ${esc(setsTxt(x.last,x.e))}</span>`;else h+=`<span class="tlast">${x.sw||!blockOf(UI.w&&UI.w.day,x.b)?'Neu für dich – noch keine Werte':'Noch keine Einheit – Startwerte aus dem Plan'}</span>`;
    const sg=x.last?suggest(x.lo,x.hi,x.e,x.last,x.lf):'';if(sg)h+=`<span class="tsug">${ICO.right}${esc(sg)}</span>`;else if(!x.last)h+=`<span class="tsug">${ICO.right}Ziel ${x.lo}${x.hi>x.lo?'–'+x.hi:''} ${R}${D.sd?' je Seite':''}</span>`;
    if(x.ln)h+=`<span class="tlast">Notiz letztes Mal: ${esc(x.ln)}</span>`;if(x.note)h+=`<span class="tnote">${esc(x.note)}</span>`;if(x.plat&&!x.sw)h+=`<div class="tplat">${esc(x.plat)}</div>`}
  h+=`<div class="tsets">${x.sets.map((s,j)=>`<div class="tsrow${s.done?' done':''}${s.w?' warm':''}"><button type="button" class="no num" data-a="wwarm" data-i="${i}" data-j="${j}" aria-pressed="${!!s.w}" aria-label="${s.w?'Aufwärmsatz':'Satz '+(wNo(x,j)+1)} – antippen: Aufwärmsatz ein oder aus">${s.w?'A':wNo(x,j)+1}</button>
    <label>${D.t==='bw'?'<span>+</span>':''}<input inputmode="decimal" value="${fk(s.k)}" placeholder="0" data-ws="k" data-i="${i}" data-j="${j}" aria-label="Gewicht ${s.w?'Aufwärmsatz':'Satz '+(wNo(x,j)+1)}" enterkeyhint="done"><span>kg${D.du?' ×2':''}</span></label>
    <label><input inputmode="numeric" value="${esc(s.r??'')}" placeholder="0" data-ws="r" data-i="${i}" data-j="${j}" aria-label="${R} ${s.w?'Aufwärmsatz':'Satz '+(wNo(x,j)+1)}" enterkeyhint="done"><span>${R}${D.sd?' / Seite':''}</span></label>
    <button type="button" class="ck" data-a="wset" data-i="${i}" data-j="${j}" aria-label="${s.w?'Aufwärmsatz':'Satz '+(wNo(x,j)+1)} erledigt" aria-pressed="${!!s.done}">${CHECK}</button></div>${s.done&&!s.w?`<div class="trir" role="group" aria-label="Reserve Satz ${wNo(x,j)+1}"><span>Reserve</span>${[0,1,2,3,4].map(v=>`<button type="button" class="${s.q===v?'on':''}" data-a="wrir" data-i="${i}" data-j="${j}" data-v="${v}" aria-pressed="${s.q===v}" aria-label="${v>=4?'4 oder mehr':v} Wiederholungen übrig">${v>=4?'4+':v}</button>`).join('')}</div>`:''}`).join('')}</div>
    ${notePanel(x,i)}
    <div class="texf"><span class="row" style="gap:16px"><span class="stz" role="group" aria-label="Sätze"><button type="button" data-a="wdelset" data-i="${i}" aria-label="Letzten Satz entfernen"${x.sets.filter(s=>!s.w).length>1?'':' disabled'}>${ICO.minus}</button>Satz<button type="button" data-a="waddset" data-i="${i}" aria-label="Satz hinzufügen">${ICO.plus}</button></span>${!noteTxt(x.nq,x.nt)&&UI.wno!==i?`<button type="button" class="link" data-a="wnote" data-i="${i}">+ Notiz</button>`:''}</span>${ed||!ssLast?'':`<span class="trctl">${ss?'Pause je Runde':'Pause'} ${twheel(x.rest,`data-tw="rest" data-i="${i}"`)}</span>`}</div></div>`;
  return h}
function emomCard(x,i,cur,ed){if(x.kx)return kxKarte(x,i,cur,ed);const done=x.ok.filter(Boolean).length,fin=x.r>=x.n,its=x.its,ci=its.length?its[Math.min(x.r,x.n-1)%its.length]:null;
  const left=x.run?Math.max(0,Math.ceil((x.end-NOW())/1000)):(x.left??x.v),names=its.map(t=>EXD(t.e).n).join(' / ');
  let h=`<div class="texc glass${cur?' cur':''}"><div class="texh"><span class="nm">EMOM <small>${esc(names)}</small></span><button type="button" class="tib" data-a="wemset" data-i="${i}" aria-label="EMOM einstellen">${ICO.pen}</button><button type="button" class="tib" data-a="wmore" data-i="${i}" aria-label="Mehr: Entfernen">${ICO.more}</button></div>
    <span class="tlast">Alle ${msx(x.v)} min · ${+x.n} Runden · ${its.map(t=>`${esc(t.r)} ${esc(EXD(t.e).n)}${t.k?' +'+fk(t.k)+' kg':''}`).join(' / ')}</span>${x.note&&!ed?`<span class="tnote">${esc(x.note)}</span>`:''}`;
  if(!ed)h+=`<div class="temom"><span class="rnd">${fin?'Fertig':`Runde ${x.r+1} von ${+x.n}`}</span><span class="big num" id="em-${i}">${fin?done+'/'+ +x.n:msx(left)}</span>${fin?'':`<span class="cur">${ci?esc(EXD(ci.e).n)+' · '+esc(ci.r)+' Wdh.':''}</span>`}</div>`;
  h+=`<div class="tdots">${Array.from({length:x.n},(_,k)=>`<button type="button" class="${x.ok[k]?'on':k<x.r?'miss':''}" data-a="wemdot" data-i="${i}" data-k="${k}" aria-label="Runde ${k+1}${x.ok[k]?' geschafft':''}">${k+1}</button>`).join('')}</div>`;
  if(!ed)h+=fin?`<span class="hint" style="text-align:center">${done} von ${+x.n} Runden geschafft. Runde antippen, um sie zu korrigieren.</span>`
    :`<div class="btns"><button type="button" class="btn${x.run?'':' pri'}" data-a="wemgo" data-i="${i}">${x.run?'Pause':x.r||x.left!=null?'Weiter':'EMOM starten'}</button>${(x.r||x.left!=null)&&!x.run?`<button type="button" class="btn" data-a="wemreset" data-i="${i}">Neu starten</button>`:''}</div><span class="hint" style="text-align:center">Ohne Timer: Runden einfach antippen.</span>`;
  else h+=`<span class="hint" style="text-align:center">${done} von ${+x.n} Runden · antippen zum Ändern</span>`;
  return h+'</div>'}
function pWork(){const W=UI.w;if(!W){UI.page=null;UI.stack=[];return vTraining()}
  const ed=!!W.edit;
  let h=`<div class="ptopbar${ed?'':W.n.length>10?' zieh lang':' zieh'}">${ed?'<button type="button" class="txtbtn sec2" data-a="wcancel">Abbrechen</button>':`<button type="button" class="hbtn glass" data-a="wmin" aria-label="Verkleinern, das Training läuft weiter">${ICO.down}</button>`}${ed?`<h2>${esc(W.n)}</h2>`:`<h2 class="wh"><span class="wn">${esc(W.n)}</span> <span>·</span> <span class="num tclock" id="wtime">${msx((NOW()-W.st)/1000)}</span></h2>`}<button type="button" class="r txtbtn pri" data-a="${ed?'wsave':'wfinish'}">${ed?'Sichern':'Fertig'}</button></div>${ed?'':'<i class="wgriff" aria-hidden="true"></i>'}`;
  if(ed)h+=`<span class="hint" style="text-align:center;margin-top:-10px">${fmtLong(W.d)} · nachträglich ändern</span><button type="button" class="btn" data-a="copysess" data-d="${W.d}" data-id="${esc(W.edit)}">${ICO.copy}Für Claude kopieren</button>`;
  h+=warmCard(W);
  const cur=ed?-1:wCur(W);
  for(let i=0;i<W.it.length;i++){const x=W.it[i],r=ssRun(W.it,i);
    if(r){h+=`<div class="tss" role="group" aria-label="Supersatz">${ssHead(W,r,cur,ed)}${r.map(j=>exCard(W.it[j],j,j===cur,ed,r)).join('')}</div>`;i=r[r.length-1];continue}
    h+=x.k==='ex'?exCard(x,i,i===cur,ed):emomCard(x,i,i===cur,ed)}
  const fr=wFrei(W);if(!W.it.length)h+=`<span class="hint" style="text-align:center">${fr?'Such dir die erste Übung aus.':'Keine Übungen mehr. Füge eine für heute hinzu.'}</span>`;
  h+=`<button type="button" class="btn${fr&&!ed?' pri':''}" data-a="waddex">${ICO.plus}${!fr||ed?'Übung, EMOM oder Komplex':W.it.length?'Nächste Übung':'Übung aussuchen'}</button>`;
  h+=ed?`<button type="button" class="btn danger" data-a="wdel" data-d="${W.d}" data-id="${esc(W.edit)}">Training löschen</button>`:`<button type="button" class="btn${fr?'':' pri'}" data-a="wfinish"${fr&&!W.it.length?' hidden':''}>Training beenden</button><button type="button" class="btn danger" data-a="wcancel">Training verwerfen</button>`;
  return h}
/* ---------- Supersatz im Trainingsmodus ---------- */
const wN=x=>x.sets.filter(wDone).length;
const wOpen=x=>x.sets.some(s=>!s.done);
// aktuelle Übung: erste offene; im Supersatz die mit den wenigsten erledigten Arbeitssätzen (abwechselnd)
function wCur(W){const i=W.it.findIndex(x=>x.k==='ex'?wOpen(x):x.r<x.n);if(i<0)return -1;const r=ssRun(W.it,i);if(!r)return i;
  let best=i,bn=Infinity;for(const j of r){const y=W.it[j];if(!wOpen(y))continue;const n=wN(y);if(n<bn){bn=n;best=j}}return best}
// Pause nach einem abgehakten Satz: im Supersatz erst, wenn alle Übungen der Runde dran waren (Pause der letzten Übung)
function wRestAfter(W,i,s){const x=W.it[i],r=ssRun(W.it,i);if(!r||s.w)return x.rest;const n=wN(x);
  return r.some(j=>j!==i&&wN(W.it[j])<n&&W.it[j].sets.some(t=>!t.done&&!t.w))?0:W.it[r[r.length-1]].rest}
function ssHead(W,r,cur,ed){const X=r.map(j=>W.it[j]),max=Math.max(...X.map(x=>x.sets.filter(s=>!s.w).length)),rd=Math.min(max,Math.min(...X.map(wN))+1),done=X.every(x=>!wOpen(x));
  return `<div class="tssh"><b>${ICLINK} Supersatz</b><span>${ed?'abwechselnd':done?'fertig':`Runde ${rd} von ${max}${r.includes(cur)?' · jetzt '+esc(EXD(W.it[cur].e).n):''}`}</span></div>`}
// Supersatz auch im Trainingstag speichern (verbinden: Bausteine nebeneinander; id null = trennen)
function ssPlan(W,X,id){const D=TDAY(W.day);if(!D)return false;const B=X.map(x=>D.blocks.find(b=>b.id===x.b)).filter(Boolean);if(B.length!==X.length)return false;
  if(id){for(const b of B.slice(1)){const k=D.blocks.indexOf(b);D.blocks.splice(k,1)}D.blocks.splice(D.blocks.indexOf(B[0])+1,0,...B.slice(1));B.forEach(b=>b.ss=id)}
  else B.forEach(b=>delete b.ss);ssClean(D.blocks);touch('state');return true}
/* ---------- Zeiten: Zeitstempel je abgehaktem Satz (t = Sekunden seit Start) ---------- */
const TCAP=900; // Lücken über 15 min (Anruf, Kaffee …) zählen nicht in die Pausen-/Wechsel-Schnitte
const avgS=L=>L.length?Math.round(L.reduce((a,b)=>a+b,0)/L.length):null;
// Haken = Ende des Satzes → Lücke zwischen zwei Haken = Pause + Dauer des nächsten Satzes. Die Satzdauer wird geschätzt und abgezogen:
// ca. 3 s je Wdh. (bei „auf Zeit“ die eingetragenen Sekunden), je Seite doppelt, plus 5 s zum Ansetzen.
const SREP=3,SSET=5;
function setDur(x,s){const D=EXD(x.e),r=Math.max(0,+s.r||0);return Math.round((D.t==='time'?r:r*SREP)*(D.sd?2:1)+SSET)}
// {lead,span,rest,wech,long,by:Map(Übung→{n,dur,rest,plan})} – null, wenn weniger als 2 Sätze eine Zeit haben.
// lead/rest/wech = ohne Satzdauer (geschätzt), span/dur = echte Zeit zwischen den Haken
function wTimes(W){const L=[];W.it.forEach((x,i)=>{if(x.kx)(x.tt||[]).forEach((t,k)=>{if(t!=null&&x.ok[k]&&Number.isFinite(+t))L.push({i,t:+t,sd:Math.round(kxSek(x.its))})});if(x.k!=='ex')return;for(const s of x.sets)if(wDone(s)&&s.t!=null&&Number.isFinite(+s.t))L.push({i,t:+s.t,sd:setDur(x,s)})});
  if(L.length<2)return null;L.sort((a,b)=>a.t-b.t);
  const by=new Map(),P=[],C=[];let long=0;const net=(g,c)=>Math.max(0,g-c.sd);
  L.forEach((c,k)=>{let o=by.get(c.i);const r=ssRun(W.it,c.i);if(!o){const x=W.it[c.i];o={n:0,dur:0,rest:[],plan:x.nb?null:x.kx?x.kx.rest:r?W.it[r[r.length-1]].rest:x.rest};by.set(c.i,o)}o.n++;if(!k)return;const g=c.t-L[k-1].t,pi=L[k-1].i;o.dur+=g;
    if(g>TCAP){long++;return}if(pi===c.i||(W.it[pi].kx&&W.it[c.i].kx&&W.it[pi].kx.id===W.it[c.i].kx.id)||(r&&r.includes(pi)&&r.indexOf(c.i)<r.indexOf(pi))){o.rest.push(net(g,c));P.push(net(g,c))}else if(r&&r.includes(pi)){/* Wechsel im Supersatz */}else C.push(net(g,c))});
  for(const o of by.values())o.rest=avgS(o.rest);
  return {lead:net(L[0].t,L[0]),span:L[L.length-1].t-L[0].t,rest:avgS(P),wech:avgS(C),long,by}}
function timesCard(W){const T=wTimes(W);if(!T)return '';const rd=[...T.by.keys()].every(i=>W.it[i].kx);
  const rows=[[rd?'Bis zur ersten Runde':'Bis zum ersten Satz',msx(T.lead)],...(T.rest!=null?[[rd?'Pause zwischen Runden Ø':'Pause zwischen Sätzen Ø',msx(T.rest)]]:[]),...(T.wech!=null?[['Wechsel zur nächsten Übung Ø',msx(T.wech)]]:[]),[rd?'Erste bis letzte Runde':'Erster bis letzter Satz',msx(T.span)]];
  const nm=x=>x.kx?x.kx.n+(W.it.filter(y=>y.kx&&y.kx.id===x.kx.id).length>1?' · '+kxG(x.kx):''):EXD(x.e).n,ex=[...T.by].map(([i,o])=>`<div><span>${esc(nm(W.it[i]))}</span><b>${msx(o.dur)}</b>${o.rest!=null?`<em>Pause Ø ${msx(o.rest)}${o.plan?' · geplant '+msx(o.plan):''}</em>`:''}</div>`).join('');
  return `<div class="card glass stack" style="gap:10px"><span class="label">Zeiten</span><div class="tnxt">${rows.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>${ex?`<div class="tnxt tex tsep">${ex}</div>`:''}
    <span class="hint">Gemessen beim Abhaken, die geschätzte ${rd?'Rundendauer':'Satzdauer'} ist abgezogen.${T.long?` ${T.long} Lücke${T.long>1?'n':''} über 15 min ${T.long>1?'zählen':'zählt'} nicht mit.`:''}</span></div>`}
function wStats(W){let sets=0,vol=0;const M=W.it.filter(x=>x.k==='ex'?x.sets.some(wDone):x.ok.some(Boolean)),nur=M.length>0&&M.every(x=>x.kx);for(const x of W.it){if(x.k==='emom'){const n=x.ok.filter(Boolean).length;sets+=n;if(x.kx)vol+=n*kxVol(x.its,x.kx.kb);continue}for(const s of x.sets)if(wDone(s)){sets++;vol+=(+s.k||0)*(EXD(x.e).t==='time'?0:(+s.r||0))*(EXD(x.e).du?2:1)}}return {sets,vol,txt:nur?(sets===1?'Runde':'Runden'):'Sätze'}}
function wPRs(W,bef){const out=[];for(const x of W.it){if(x.k!=='ex')continue;const D=EXD(x.e),S2=x.sets.filter(wDone);if(!S2.length||D.t==='time')continue;const t=topOf(S2);if(!t||!t.k)continue;
    const H=histFor(x.e,null,bef);if(!H.length)continue;let best=null;for(const h of H){const b=topOf(h.s);if(!best||b.k>best.k||(b.k===best.k&&b.r>best.r))best=b}
    if(t.k>best.k||(t.k===best.k&&t.r>best.r))out.push(`${D.n} ${fk(t.k)} kg × ${t.r}`)}return out}
const wNext=W=>W.it.filter(x=>x.k==='ex'&&x.sets.some(wDone)).map(x=>[EXD(x.e).n,suggest(x.lo,x.hi,x.e,x.sets.filter(wDone),W.feel)]);
const wNotes=W=>W.it.filter(x=>x.k==='ex'&&noteTxt(x.nq,x.nt)&&x.sets.some(wDone)).map(x=>[EXD(x.e).n,noteTxt(x.nq,x.nt)]);
function wMins(W){const D=TDAY(W.day);return W.lt?(D?dayMin(D):wFrei(W)?dayMin({blocks:W.it.map(x=>x.k==='emom'?x:{...x,p:x.sets.filter(wDone)})}):60):Math.max(1,Math.round((wEnde(W)-W.st)/60000))}
const prCard=(L,t)=>L.length?`<div class="prs">${ICO.trophy}<div><b>${t}</b>${L.map(p=>`<span>${esc(p)}</span>`).join('')}</div></div>`:'';
function pWDone(){const W=UI.w;if(!W){UI.page=null;UI.stack=[];return vTraining()}
  const st=wStats(W),mins=wMins(W),pr=wPRs(W),hb=trHabit('tr');
  const N=wNext(W),NT=wNotes(W),wu=wuTxt(W.edit||W.lt?0:Math.round(((W.fs||NOW())-W.st)/60000),W.wt);
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Zurück</button><h2>${esc(wName(W))}</h2><button type="button" class="r txtbtn pri" data-a="wsave">Speichern</button></div>
   <div class="card glass"><div class="kpis"><div class="kpi"><b>${mins}</b><span>${W.lt?'Minuten, geschätzt':'Minuten'}</span></div><div class="kpi"><b>${st.sets}</b><span>${st.txt}</span></div><div class="kpi"><b>${fk(Math.round(st.vol/100)/10)}</b><span>Tonnen</span></div></div>${wRuhe(W)?`<div class="wbis"><span>${W.bj?'Gezählt bis jetzt':`Gezählt bis zum letzten Satz um ${uhrz(wLetzt(W))}`}</span><button type="button" class="link" data-a="wbis">${W.bj?'Bis zum letzten Satz':'Bis jetzt zählen'}</button></div>`:''}</div>
   ${prCard(pr,pr.length>1?'Neue Bestwerte':'Neuer Bestwert')}
   ${timesCard(W)}
   <div class="card glass stack" style="gap:10px"><span class="label">Wie schwer war's?</span><div class="seg">${['Leicht','Okay','Hart'].map((t,i)=>`<button type="button" class="${W.feel===i?'on':''}" data-a="wfeel" data-v="${i}">${t}</button>`).join('')}</div>
   <span class="hint">${W.feelAuto?'Vorschlag aus deiner Reserve. ':''}Bei „Hart“ bleibt das Gewicht nächstes Mal gleich.</span></div>
   ${wu?`<div class="card glass stack" style="gap:6px"><span class="label">Aufwärmen</span><span style="font-size:14.5px">${esc(wu)}</span></div>`:''}
   ${NT.length?`<div class="card glass stack" style="gap:10px"><span class="label">Notizen</span><div class="tnxt">${NT.map(([n,v])=>`<div><span>${esc(n)}</span><b>${esc(v)}</b></div>`).join('')}</div></div>`:''}
   ${N.length?`<div class="card glass stack" style="gap:10px"><span class="label">Vorschlag fürs nächste Mal</span><div class="tnxt tsg">${N.map(([n,v])=>`<div><span>${esc(n)}</span><b>${esc(v)}</b></div>`).join('')}</div></div>`:''}
   <span class="hint">${hb?`Dein Habit „${esc(hb.name)}“ wird beim Speichern abgehakt.`:'Tipp: Leg einen Habit „Training“ an, dann wird er nach jedem Training automatisch abgehakt.'}</span>
   <button type="button" class="btn pri" data-a="wsave">Training speichern</button><button type="button" class="btn" data-a="wsavecopy">${ICO.copy}Speichern und für Claude kopieren</button>`}
function pWSum(){const f=UI.page,s=sessOf(f.d).find(x=>x.id===f.id);if(!s){UI.page=null;UI.stack=[];return vTraining()}
  const W=wFromSess(f.d,s),st=wStats(W),mins=s.en&&s.st?Math.round((s.en-s.st)/60000):0,pr=wPRs(W,{d:f.d,st:s.st}),N=wNext(W),gx=gaPair(f.d).bySess.get(s.id);
  const wu=s.wu?wuTxt(s.wu.m,s.wu.t):'';
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Zurück</button><h2>${esc(s.n||'Training')}</h2><button type="button" class="r txtbtn pri" data-a="wedit" data-d="${f.d}" data-id="${esc(s.id)}">Bearbeiten</button></div>
   <span class="hint" style="text-align:center;margin-top:-10px">${fmtLong(f.d)}${s.feel!=null?' · Gefühl: '+['leicht','okay','hart'][s.feel]:''}</span>
   <div class="card glass"><div class="kpis"><div class="kpi"><b>${mins>0&&mins<400?mins:'–'}</b><span>${s.lt?'Minuten, geschätzt':'Minuten'}</span></div><div class="kpi"><b>${st.sets}</b><span>${st.txt}</span></div><div class="kpi"><b>${fk(Math.round(st.vol/100)/10)}</b><span>Tonnen</span></div></div></div>
   ${prCard(pr,pr.length>1?'Bestwerte':'Bestwert')}
   ${timesCard(W)}
   ${wu?`<div class="card glass stack" style="gap:6px"><span class="label">Aufwärmen</span><span style="font-size:14.5px">${esc(wu)}</span></div>`:''}
   <div class="card glass stack" style="gap:10px"><span class="label">Übungen</span><div class="tnxt tex">${(s.x||[]).map((x,xi)=>{const K=kxEin(x);return K?`<div><span>${esc(K.n)}</span><b>${kxG(K)} · ${kxR(K.ok)}</b><em>${esc(kxListe(K.it).join('\u00a0· '))}</em></div>`:x.em?`<div><span>EMOM ${esc(x.em.it.map(t=>EXD(t.e).n).join(' / '))}</span><b>${x.em.ok.filter(Boolean).length}/${+x.em.n} Runden</b></div>`:`<div><span>${esc(EXD(x.e).n)}</span><b>${esc(setsTxt(x.s,x.e))}</b>${Array.isArray(x.ws)&&x.ws.length?`<em>Aufwärmen: ${esc(setsTxt(x.ws,x.e))}</em>`:''}${noteTxt(x.nq,x.n)?`<em>Notiz: ${esc(noteTxt(x.nq,x.n))}</em>`:''}${ssRun(s.x,xi)?`<em class="tssm">${ICLINK} Supersatz mit ${esc(ssRun(s.x,xi).filter(j=>j!==xi).map(j=>EXD(s.x[j].e).n).join(' + '))}</em>`:''}</div>`}).join('')}</div></div>
   ${gx?`<div class="card glass stack" style="gap:10px"><span class="label">Garmin${gx.st?' · '+esc(gx.st):''}</span><span>${esc(gaMeta(gx))}${gx.te!=null?' · TE '+fk(gx.te):''}</span>${zoneBar(gx.z)}</div>`:''}
   ${N.length?`<div class="card glass stack" style="gap:10px"><span class="label">Vorschlag fürs nächste Mal</span><div class="tnxt tsg">${N.map(([n,v])=>`<div><span>${esc(n)}</span><b>${esc(v)}</b></div>`).join('')}</div></div>`:''}
   <button type="button" class="btn" data-a="copysess" data-d="${f.d}" data-id="${esc(s.id)}">${ICO.copy}Für Claude kopieren</button>`}
function wSave(){const W=UI.w;if(!W)return;
  const x=W.it.map(it=>it.k==='ex'?{b:it.b,e:it.e,s:it.sets.filter(wDone).map(s=>({k:pnum(s.k)||0,r:clampI(s.r,0,9999,0),...(s.q!=null?{q:clampI(s.q,0,4,0)}:{}),...(s.t!=null?{t:clampI(s.t,0,86400,0)}:{})})),
      ...(it.sets.some(s=>s.done&&s.w)?{ws:it.sets.filter(s=>s.done&&s.w).map(s=>({k:pnum(s.k)||0,r:clampI(s.r,0,9999,0)}))}:{}),
      ...((it.nq&&it.nq.length)||String(it.nt||'').trim()?{nq:(it.nq||[]).filter(i=>NQ[i]),n:String(it.nt||'').trim().slice(0,200)}:{}),...(it.ss?{ss:it.ss}:it.np?{}:{pa:clampI(it.rest,0,1800,90)}),...(blockOf(W.day,it.b)?.e===it.e||it.np?{}:{lo:it.lo,hi:it.hi})}
    :{b:it.kx?kxSpur(it):it.b,em:{v:it.v,n:it.n,it:it.its.map(t=>({e:t.e,r:t.r,k:+t.k||0,...(it.kx&&t.s?{s:1}:{})})),ok:Array.from({length:it.n},(_,k)=>!!it.ok[k])},...(it.kx?{kx:{...it.kx,...((it.tt||[]).some(t=>t!=null)?{t:Array.from({length:it.n},(_,k)=>it.ok[k]&&it.tt[k]!=null?it.tt[k]:null)}:{})}}:{})}).filter(o=>o.em?o.em.ok.some(Boolean):o.s.length);ssClean(x);
  if(!x.length){toast('Hake mindestens einen Satz ab.');return false}
  const wm=W.edit?W.wm:(W.fs&&!W.lt?Math.max(0,Math.round((W.fs-W.st)/60000)):null),wt=(W.wt||[]).filter(k=>WUK[k]);
  const sess={id:W.edit||'s-'+newId(),day:W.day,n:wName(W),st:W.st,en:W.edit?(W.en||W.st):W.st+wMins(W)*60000,...(W.lt?{lt:1}:{}),feel:W.feel??null,...(wm!=null||wt.length?{wu:{...(wm!=null?{m:wm}:{}),t:wt}}:{}),x};
  const e=dayEnsure(W.d);if(!Array.isArray(e.tr))e.tr=[];const k=e.tr.findIndex(s=>s.id===sess.id);if(k>=0)e.tr[k]=sess;else e.tr.push(sess);
  const hb=W.edit?null:tickHabit(W.d,'tr');touch(mkey(W.d));const ed=!!W.edit,si=ed?UI.stack.map(p=>p&&p.t==='wsum'&&p.id===sess.id).lastIndexOf(true):-1;wClear();
  if(si>=0){const pg=UI.stack[si];UI.stack=UI.stack.slice(0,si);UI.page=pg}else{UI.page=null;UI.stack=[]}render('enter');window.scrollTo(0,0);
  toast(ed?'Training geändert':hb?`Training gespeichert · „${hb.name}“ abgehakt`:'Training gespeichert');return sess}
function restbar(){wbar();const b=$('#restbar');if(!b)return;const R=UI.rest,onW=!!UI.page&&(UI.page.t==='work'||(UI.page.t==='pick'&&UI.stack.some(p=>p&&p.t==='work'))),left=R?Math.max(0,Math.ceil((R.end-NOW())/1000)):0;
  if(R&&left<=0&&UI.w&&!UI.w.edit){UI.rest=null;b.innerHTML='';wPersist();wbar();if(NOW()-R.end<4000)beep();tflash();try{if(navigator.vibrate)navigator.vibrate([60,60,60])}catch(e){}const c=wCur(UI.w),x=UI.w.it[c];if(!$('#toast')._undo)toast(!x?'Pause vorbei':x.kx?'Pause vorbei – nächste Runde':onW||x.k!=='ex'?'Pause vorbei – nächster Satz':`Pause vorbei – weiter mit ${EXD(x.e).n}`);return}
  if(!R||!UI.w||UI.w.edit||!onW){if(b.innerHTML)b.innerHTML='';return}
  const html=`<div class="trest"><span class="rt num">${msx(left)}</span><div class="rb"><i style="width:${Math.min(100,left/R.total*100)}%"></i></div><button type="button" data-a="restm" aria-label="10 Sekunden weniger">−10</button><button type="button" data-a="restp" aria-label="10 Sekunden mehr">+10</button><button type="button" data-a="restskip">Weiter</button></div>`;
  const rt=b.querySelector('.rt');if(rt&&b.querySelector('.trest')){rt.textContent=msx(left);b.querySelector('.rb i').style.width=Math.min(100,left/R.total*100)+'%'}else{b.innerHTML=html;decorateHaptics(b)}}
setInterval(()=>{if(!UI.w||UI.w.edit)return;const onW=UI.page&&UI.page.t==='work';
  if(onW){const t=$('#wtime');if(t)t.textContent=msx((NOW()-UI.w.st)/1000);const wu=$('#wwu');if(wu&&!UI.w.fs)wu.textContent=msx((NOW()-UI.w.st)/1000)}restbar();
  let ch=false;UI.w.it.forEach((x,i)=>{if(x.k!=='emom'||!x.run)return;
    while(x.run&&NOW()>=x.end){UI.w.la=Math.max(UI.w.la||0,x.end);x.ok[x.r]=true;x.r++;ch=true;if(x.r>=x.n){x.run=false;x.left=null;break}x.end+=x.v*1000}
    if(!ch&&onW){const el=document.getElementById('em-'+i);if(el)el.textContent=msx(Math.ceil((x.end-NOW())/1000))}});
  if(ch){wPersist();try{if(navigator.vibrate)navigator.vibrate(40)}catch(e){}if(onW)renderIdle()}
  wErinnern()},500);

/* ---------- Training verkleinern: woanders nachsehen, ohne dass es endet ----------
   Das Blatt lässt sich herunterziehen: am Kopf immer, sonst ganz oben auf der Seite. Dann steht das Training als rote Leiste (#wbar) im schwarzen Sockel,
   auf jeder Seite, mit Übung, Satz und Pause. Tipp oder nach oben wischen = zurück an dieselbe Stelle (UI.wy); UI.uy = Stelle auf der Seite darunter. */
const wLaeuft=()=>MODE!=='auth'&&!!UI.w&&!UI.w.edit;
const wOffen=()=>wLaeuft()&&!!UI.page&&UI.page.t==='work';
function wbAn(){if(!wLaeuft())return false;const p=UI.page&&UI.page.t;if(!p)return !(UI.kk&&UI.tab==='kalender');
  return !['work','wdone','sleiste'].includes(p)&&!(['pick','cex','blk','kxs','kxe'].includes(p)&&UI.stack.some(q=>q&&q.t==='work'))}
// {n,s,z,l,p}: Übung, Satz, Zeit, was die Zeit ist, verstrichener Anteil der Pause (wird von rechts dunkel)
function wbInfo(){const W=UI.w,x=W.it[wCur(W)],R=UI.rest;let n=W.n,s=wFrei(W)?(W.it.length?'Nächste Übung aussuchen':'Erste Übung aussuchen'):W.it.length?'Alle Sätze erledigt':'',z=msx((NOW()-W.st)/1000),l='Dauer',p=0;
  if(x&&x.kx){n=x.kx.n;s=`Runde ${x.r+1} von ${x.n} · ${kxG(x.kx)}`}
  else if(x&&x.k==='emom'){n='EMOM';s=`Runde ${Math.min(x.n,x.r+1)} von ${x.n}`;if(x.run){z=msx(Math.max(0,Math.ceil((x.end-NOW())/1000)));l='Runde'}}
  else if(x){const D=EXD(x.e),j=x.sets.findIndex(q=>!q.done),q=x.sets[j],kg=q.k?(D.t==='bw'?'+':'')+fk(q.k)+' kg × ':'';n=D.n;
    s=(q.w?'Aufwärmsatz':`Satz ${wNo(x,j)+1} von ${x.sets.filter(t=>!t.w).length}`)+(q.r?` · ${kg}${q.r}${D.t==='time'?' s':kg?'':' Wdh.'}`:'')}
  if(R){const left=Math.max(0,(R.end-NOW())/1000);z=msx(Math.ceil(left));l='Pause';p=Math.max(0,1-left/R.total)}
  return {n,s,z,l,p}}
function wbar(){const el=$('#wbar');if(!el)return;if(!UI.w&&MODE!=='auth'&&TR())wRestore();wMelden();pzMelden();
  const an=wbAn();document.body.classList.toggle('wlauf',an);if(!an){if(el.innerHTML)el.innerHTML='';return}
  const I=wbInfo();
  if(!el.firstChild)el.innerHTML=`<button type="button" class="wb" data-a="wresume" data-tone="rot"><i></i>${ICO.up}<span class="tx"><b></b><span></span></span><span class="zt"><b class="num"></b><small></small></span></button>`;
  const B=el.firstChild,set=(q,t)=>{const e=B.querySelector(q);if(e.textContent!==t)e.textContent=t};
  set('.tx b',I.n);set('.tx span',I.s);set('.zt b',I.z);set('.zt small',I.l);B.querySelector('i').style.transform=`scaleX(${I.p.toFixed(3)})`;
  B.setAttribute('aria-label',`Zurück zum Training: ${I.n}${I.s?', '+I.s:''}`)}
// Das Blatt gleitet als Ganzes: Was beim Scrollen unter dem Kopf verschwunden ist, bleibt dabei verdeckt
function wSchnitt(b){const k=$('.wrap>.ptopbar'),t=k?k.getBoundingClientRect().bottom-b.getBoundingClientRect().top:0;return t>1?`inset(${Math.round(t)}px calc(50% - 50vw) -100vh round 26px 26px 0 0)`:'none'}
const wTief=()=>{const k=$('.wrap>.ptopbar');return Math.max(200,innerHeight-(k?k.getBoundingClientRect().bottom:0))};
function wAuf(){if(wOffen())return;let i=UI.stack.length-1;while(i>=0&&!(UI.stack[i]&&UI.stack[i].t==='work'))i--;
  if(i>=0){UI.page=UI.stack[i];UI.stack=UI.stack.slice(0,i)}else{UI.uy=window.scrollY;if(UI.page)UI.stack.push(UI.page);UI.page={t:'work'}}
  render(RM()?'enter':null);window.scrollTo(0,UI.wy||0);const b=$('.wrap>.blatt');if(RM()||!b||!b.animate)return;
  const c=wSchnitt(b);b.animate([{transform:`translateY(${wTief()}px)`,clipPath:c},{transform:'none',clipPath:c}],{duration:440,easing:'cubic-bezier(.2,.8,.2,1)'})}
let ZUG=null,zugHoert=false; // {x,y,sy,dy,ab,L,b} während das Blatt gezogen wird
function wAb(y,v){const b=$('.wrap>.blatt');if(!wOffen()||(ZUG&&ZUG.zu))return;const weg=()=>{if(!ZUG||ZUG.fertig)return;ZUG.fertig=true;ZUG=null;if(wOffen())back()};
  if(!ZUG)ZUG={zu:true};ZUG.zu=true;if(RM()||!b||!b.animate){weg();return}
  const h=wTief(),c=wSchnitt0(b,y),ms=Math.round(Math.max(150,Math.min(280,(h-y)/Math.max(1.6,v||0)*.6)));
  b.animate([{transform:`translateY(${y}px)`,clipPath:c},{transform:`translateY(${h+30}px)`,clipPath:c}],{duration:ms,easing:y?'cubic-bezier(.3,.6,.6,1)':'cubic-bezier(.5,0,.75,.6)',fill:'forwards'});setTimeout(weg,ms)}
const wSchnitt0=(b,y)=>{if(!y)return wSchnitt(b);return b.style.clipPath||'none'};
function zugStart(e){if(ZUG&&ZUG.zu)return;ZUG=null;const t=e.touches[0],k=e.target.closest&&e.target.closest('.ptopbar');
  if(e.touches.length>1||!wOffen()||editing()||$('#sheet').innerHTML||!(k||window.scrollY<=0))return;
  ZUG={x:t.clientX,y:t.clientY,dy:0,ab:k?6:e.target.closest('button,input,textarea,label')?8:2,L:[],b:null}}
function zugMove(e){const Z=ZUG;if(!Z||Z.zu)return;const t=e.touches[0],dx=t.clientX-Z.x,dy=t.clientY-Z.y;
  if(!Z.b){if(dy<0||Math.abs(dx)>Math.max(4,dy)){zugWeg();return}if(dy<Z.ab)return;
    Z.b=$('.wrap>.blatt');Z.clip=wSchnitt(Z.b);Z.b.style.clipPath=Z.clip;Z.b.style.willChange='transform';Z.y+=Z.ab;Z.t=document.createElement('div');Z.t.className='wzug';Z.t.textContent='Training läuft weiter';$('#view').append(Z.t)}
  if(e.cancelable)e.preventDefault();Z.dy=Math.max(0,t.clientY-Z.y);Z.L.push([e.timeStamp,t.clientY]);if(Z.L.length>6)Z.L.shift();
  Z.b.style.transform=`translateY(${Z.dy.toFixed(1)}px)`;Z.t.style.opacity=Math.max(0,Math.min(1,(Z.dy-30)/70)).toFixed(2)}
function zugWeg(){const Z=ZUG;ZUG=null;if(Z&&Z.b){Z.b.style.transform=Z.b.style.clipPath=Z.b.style.willChange='';Z.t.remove()}if(pendingRender)setTimeout(nachholen,300)}
function zugEnde(e){const Z=ZUG;if(!Z||Z.zu)return;if(!Z.b){zugWeg();return}swallowUntil=Date.now()+350;
  const L=Z.L,a=L[0],z=L[L.length-1],v=L.length>1?(z[1]-a[1])/Math.max(8,z[0]-a[0]):0;
  if(e.type!=='touchcancel'&&(Z.dy>130||(Z.dy>36&&v>.45))&&v>-.2){haptic();wAb(Z.dy,v);return}
  const b=Z.b,y=Z.dy,c=Z.clip;zugWeg();if(!RM()&&b.animate)b.animate([{transform:`translateY(${y}px)`,clipPath:c},{transform:'none',clipPath:c}],{duration:320,easing:'cubic-bezier(.2,.9,.25,1)'})}
// nur auf der Trainingsseite: ein touchmove, das scrollen verhindern darf, bremst sonst alle Seiten
function zugHoeren(){const an=wOffen(),v=$('#view');if(an===zugHoert||!v)return;zugHoert=an;const f=an?'addEventListener':'removeEventListener';
  v[f]('touchstart',zugStart,{passive:true});v[f]('touchmove',zugMove,{passive:false});v[f]('touchend',zugEnde);v[f]('touchcancel',zugEnde)}
// Leiste nach oben wischen
let WBZ=null;document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.wb');WBZ=b?{b,y:e.clientY}:null});
document.addEventListener('pointermove',e=>{if(!WBZ)return;const dy=e.clientY-WBZ.y;if(dy<-26){WBZ=null;swallowUntil=Date.now()+350;ACT.wresume()}else WBZ.b.style.translate=`0 ${Math.max(-26,Math.min(0,dy))}px`});
for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{if(WBZ)WBZ.b.style.translate='';WBZ=null});

/* ---------- Vergessen zu beenden? ----------
   Ab 60 Minuten alle 15 Minuten (Schalter TR().rem): Wer gerade Sätze abhakt, bekommt nur eine kurze Meldung. Ist seit 15 Minuten nichts passiert, fragt ein Fenster,
   auf jeder Seite und auch beim nächsten Öffnen. Beendet wird dann zur Zeit des letzten Satzes (wEnde), nicht zur jetzigen.
   Auf dem Sperrbildschirm kommt die Erinnerung über mitteilungen.js bzw. das Scriptable-Skript: Beide lesen das Dokument „lauf“ {st Beginn, 0 = keins · n Name · g Gerät}, das wMelden() aktuell hält. */
const WAB=60,WALLE=15,uhrz=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
// wann zuletzt etwas abgehakt wurde (0 = noch nichts)
const wLetzt=W=>Math.max(W.la||0,...W.it.flatMap(x=>x.k==='ex'?x.sets.filter(s=>s.done&&s.t!=null).map(s=>W.st+s.t*1000):[]));
const wRuhe=W=>!W.lt&&!W.edit&&wLetzt(W)>0&&NOW()-wLetzt(W)>=WALLE*60000;
const wEnde=W=>wRuhe(W)&&!W.bj?wLetzt(W):NOW();
const wSeit=W=>{const m=Math.floor((NOW()-W.st)/60000);return m<100?m+' Min.':`${Math.floor(m/60)}:${pad(m%60)} h`};
function wErinnern(){const W=UI.w;if(!wLaeuft()||W.lt||!TR()||TR().rem===false||document.hidden)return;const k=Math.floor(((NOW()-W.st)/60000-WAB)/WALLE);if(k<0||(W.er!=null&&k<=W.er))return;
  const sh=$('#sheet');if(FEN||editing()||ZUG||(sh&&sh.innerHTML)||$('#toast')._undo||document.documentElement.classList.contains('start'))return;
  W.er=k;wPersist();beep(false,[[0,587],[.26,880]]);
  if(wLetzt(W)&&!wRuhe(W))toast(`Dein Training läuft seit ${wSeit(W)}`);else fenster({t:'wlang',ton:'rot'})}
function pWLang(){const W=UI.w;if(!W)return '';const l=wLetzt(W),fertig=UI.page&&UI.page.t==='wdone';
  return `${fenKopf('Noch am Trainieren?')}<p class="fent">${W.d===today()?`${esc(W.n)} läuft seit ${wSeit(W).replace(/\.$/,'')}.`:`${esc(W.n)} vom ${fmtShort(W.d)} läuft noch.`} ${l?`Dein letzter Satz war um ${uhrz(l)}, bis dahin zählt die Zeit.`:'Du hast noch keinen Satz abgehakt.'}</p>
  <button type="button" class="btn pri" data-a="${l?'wlend':'wlweg'}">${!l?'Training verwerfen':fertig?'Training speichern':'Training beenden'}</button><button type="button" class="btn" data-a="fenzu">Ich trainiere noch</button>`}
let LST=null,lstAb=0; // Stand von „lauf“ auf dem Server, Ruhe nach einem abgelehnten Schreiben
const wGer=()=>{try{let g=localStorage.getItem('sabrly-ger');if(!g){g=newId();localStorage.setItem('sabrly-ger',g)}return g}catch(e){return ''}};
function wMelden(){if(!USER||!fs||!cloudReady||NOW()<lstAb)return;const g=wGer(),an=wLaeuft()&&!UI.w.lt&&!!TR()&&TR().rem!==false,L=LST||{st:0,g:''},n=an?{st:UI.w.st,n:UI.w.n,g}:{st:0,n:'',g};
  if(L.st===n.st||(!an&&L.g!==g))return; // ein anderes Gerät trainiert: nicht anfassen
  LST=n;pnBald(200);const u=USER.uid;dataCol().doc('lauf').set(n).catch(()=>{if(USER&&USER.uid===u){LST=L;lstAb=NOW()+60000}})}
