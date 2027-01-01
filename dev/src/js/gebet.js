/* ---------- Gebet: Zeiten (Diyanet), Wertung nach Uhrzeit, goldener Ring ---------- */
const PN=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
// Moschee: e.pm = {Index:true}; kleines Kuppel-Symbol; in der Moschee gebetet = immer 100 %
const MOSQ='<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M7.6 0h.8v1.5h-.8zM8 1.6c0 1.3 4 2.2 4 5.9H4c0-3.7 4-4.6 4-5.9zM3.2 8h9.6v3.4H3.2zM.5 3.4l1-1.9 1 1.9v8H.5zM13.5 3.4l1-1.9 1 1.9v8h-2z"/></svg>';
const PDEF={on:false,habit:'',city:null,travel:null,buf:30,notify:true,since:''};
const PALLE=[10,15,20,30,45,60],pAlle=()=>{const n=+PS().alle;return PALLE.includes(n)?n:15}; // Abstand der Erinnerungen, bis abgehakt ist. Nicht in PDEF, damit sich „state“ nicht von selbst ändert (gleich im Skript: pEvery)
function PS(){const p=S.settings.prayer;if(!p||typeof p!=='object'){S.settings.prayer={...PDEF};return S.settings.prayer}
  for(const k of Object.keys(PDEF))if(!(k in p))p[k]=PDEF[k];return p}
const labelsOf=v=>Array.isArray(v)?v:[];
// Gebets-Habit: eingestellt oder automatisch ein Habit mit 5 Teilen namens Beten/Gebet/Namaz/Salah
function prayerHabit(){const P=PS(),L=S.habits.filter(x=>!x.archived&&x.freq==='daily'&&x.labels&&x.labels.length===5);
  return L.find(x=>x.id===P.habit)||(!S.habits.some(x=>x.id===P.habit)?L.find(x=>/bet|gebet|namaz|salah|salat/i.test(x.name)):null)||null}
const isPrayerH=x=>!!x&&PS().on&&prayerHabit()===x;
const pLabel=i=>{const x=prayerHabit();return (x&&x.labels[i])||PN[i]};
const hm=m=>{m=((Math.round(m)%1440)+1440)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)};
const dur=m=>{m=Math.max(0,Math.round(m));return m<60?m+' Min.':Math.floor(m/60)+':'+pad(m%60)+' h'};
const nowMin=d=>{const n=new Date(NOW()),x=pdate(d);return Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-x)/864e5)*1440+n.getHours()*60+n.getMinutes()}; // nach der Uhr, stimmt auch bei Zeitumstellung
// Zeiten pro Stadt (Ortszeit), aus gebetszeiten/z/<id>.json, offline aus dem Speicher
const PT={},PTL={};
function loadCity(id){if(!id)return;id=+id;
  if(!PT[id]){try{const c=JSON.parse(localStorage.getItem('sabrly-pt:'+id)||'null');if(c&&c.days)PT[id]=c}catch(e){}}
  if(PTL[id])return;PTL[id]=1;
  fetch('gebetszeiten/z/'+id+'.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{
    if(!j||!j.days)return;const same=PT[id]&&JSON.stringify(PT[id].days)===JSON.stringify(j.days);PT[id]=j;
    try{localStorage.setItem('sabrly-pt:'+id,JSON.stringify(j))}catch(e){}
    pzWechsel();if(!same){renderIdle();wBald(600);pnBald(600)}}).catch(()=>{}).finally(()=>{const da=!!PT[id];ptN=da?0:Math.min(ptN+1,8);setTimeout(()=>{PTL[id]=0;if(!da)loadPrayerCities()},da?3600e3:3e4*2**(ptN-1))})} // fehlen sie noch, kommt der nächste Versuch bald: nach 30 Sekunden, dann immer später
let ptN=0;const ptNeu=()=>{if(!S.settings.prayer?.on)return;for(const k in PTL)if(!PT[k])PTL[k]=0;ptN=0;loadPrayerCities()}; // Netz wieder da oder App zurück im Vordergrund
function loadPrayerCities(){const P=PS();if(!P.on)return;if(P.city)loadCity(P.city.id);if(P.travel)loadCity(P.travel.id);kaHolen()}
function cityFor(d){const P=PS(),t=P.travel;return t&&t.from<=d&&d<=t.until?t:P.city}
function timesFor(d){const c=cityFor(d);if(!c)return null;const z=PT[c.id];if(!z)return null;const a=z.days[d];if(!a)return null;
  const b=z.days[addDays(d,1)]||a;return {s:a+'|'+b.slice(0,4),c:c.id}}
// Andere Stadt am selben Tag: Was schon begonnen hat, behält seine Zeiten und damit seine Wertung, alles Weitere gilt nach der neuen. Fehlen deren Zeiten noch, holt loadCity das nach
let pzAn=false;function pzWechsel(neu){if(neu)pzAn=true;if(!pzAn)return;let fehlt=false;
  for(const d of new Set([today(),kalTag()])){const e=dayGet(d),c=cityFor(d);if(!e||!e.pz||!c||e.pc===c.id)continue;const t=timesFor(d);if(!t){fehlt=true;continue}
    const a=pzParse(e.pz),b=pzParse(t.s);if(!a||!b)continue;const nm=nowMin(d),L=[];for(const k of ['F','S','D','A','M','I','F2']){const v=a[k]<=nm?a[k]:b[k];L.push(L.length?Math.max(v,L[L.length-1]+1):v)}
    const z=L.map((m,i)=>hm(m).replace(':',''));e.pz=z.slice(0,6).join('')+'|'+z[6];e.pc=t.c;touch(mkey(d))}
  if(!fehlt)pzAn=false}
function pzParse(s){if(!s||!/^\d{24}\|\d{4}$/.test(s))return null;const m=i=>+s.slice(i*4,i*4+2)*60+ +s.slice(i*4+2,i*4+4);
  return {F:m(0),S:m(1),D:m(2),A:m(3),M:m(4),I:m(5),F2:1440+ +s.slice(25,27)*60+ +s.slice(27,29)}}
function pzFor(d){const e=dayGet(d);if(e&&e.pz)return pzParse(e.pz);const t=timesFor(d);return t?pzParse(t.s):null}
// Zeitfenster: [Beginn, Ende]. Asr endet für die Wertung „buf“ Minuten vor Maghrib, Isha bei Fajr
function pWin(z,i,buf){return [[z.F,z.S],[z.D,z.A],[z.A,z.M-buf],[z.M,z.I],[z.I,z.F2]][i]}
const lin=(x,x0,x1,y0,y1)=>x1<=x0?y1:y0+(y1-y0)*Math.min(1,Math.max(0,(x-x0)/(x1-x0)));
// Wertung 0–100 für ein Gebet zur Minute m (ab Mitternacht des Tages); null = noch nicht begonnen
function pScore(z,i,m,buf){
  if(i===0){if(m<z.F)return null;if(m>=z.S)return 10;const B1=z.S-40,B2=z.S-10;
    if(m<B1)return Math.round(lin(m,z.F,B1,50,100));if(m<B2)return 100;return Math.round(lin(m,B2,z.S,100,20))}
  if(i===4){if(m<z.I)return null;const N=z.M+(z.F2-z.M)/2,L=z.M+2*(z.F2-z.M)/3;
    if(m<N)return Math.round(lin(m,z.I,N,100,20));if(m<L)return 20;return 10}
  const [s,e]=pWin(z,i,buf);if(m<s)return null;if(m>=e)return 10;return Math.round(lin(m,s,e,100,20))}
function prayerDay(d){const P=PS();if(!P.on||!P.since||d<P.since)return null;const x=prayerHabit();if(!x||x.created>d||!scheduled(x,d))return null;
  const z=pzFor(d);if(!z)return null;const e=dayGet(d)||{},on=labelsOf(hraw(x,d)),pt=e.pt||{},pe=e.pe||{},pm=e.pm||{},nm=nowMin(d);
  const items=[0,1,2,3,4].map(i=>{const [s,end]=pWin(z,i,P.buf),tk=on.includes(i);let sc=null,st;
    if(tk){const m=pt[i];sc=pm[i]?100:m==null?10:(pScore(z,i,m,P.buf)??10);st='done'}else if(nm<s)st='wait';else if(nm<end)st='now';else{sc=0;st='miss'}
    return {i,s,end,sc,st,tk,m:pt[i],ed:!!pe[i],pm:tk&&!!pm[i]}});
  const sc=items.filter(it=>it.sc!=null);return {x,z,items,avg:sc.length?sc.reduce((a,b)=>a+b.sc,0)/sc.length/100:null}}
// Kopf der Gebetskarte: was jetzt zählt {n: Name, s: Zusatz, l: Beschriftung rechts, v: Restzeit}
function prayerHead(d){const pd=prayerDay(d);if(!pd)return null;const nm=nowMin(d),z=pd.z,cur=pd.items.find(it=>it.st==='now');
  if(cur){const i=cur.i,n=pLabel(i),left=(to,s)=>({n,s,l:'noch',v:dur(to-nm),now:1});
    if(i===0){const B1=z.S-40,B2=z.S-10,auf=(innerWidth<388?'Bis ':'Sonnenaufgang ')+hm(z.S);return nm<B1?{n,s:auf,l:'beste Zeit ab',v:hm(B1),now:1}:nm<B2?left(B2,'Jetzt ist die beste Zeit'):left(z.S,auf)} // auf schmalen iPhones fehlt für das lange Wort der Platz
    if(i===4){const N=z.M+(z.F2-z.M)/2,T=z.M+2*(z.F2-z.M)/3;return nm<N?left(N,`Am besten bis ${hm(N)}`):nm<T?left(T,`Noch bis ${hm(T)}`):{n,s:'Letztes Drittel der Nacht',l:'Fajr',v:hm(z.F2),now:1}}
    return left(cur.end,`Bis ${hm(cur.end)}`)}
  const nx=pd.items.find(it=>it.st==='wait');if(nx)return {n:pLabel(nx.i),s:`Beginnt um ${hm(nx.s)}`,l:'in',v:dur(nx.s-nm)};
  const n=pd.items.filter(it=>it.tk).length;return n===5?{n:'Alle verrichtet',s:d===today()?`Fajr um ${hm(z.F2)}`:'',l:'pünktlich',v:Math.round((pd.avg||0)*100)+' %'}:{n:`${n} von 5 Gebeten`,s:'',l:'pünktlich',v:Math.round((pd.avg||0)*100)+' %'}}
// Tagesbogen: die fünf Gebete sitzen selbst auf der flachen Sonnenbahn, dazwischen wandert die Sonne bzw. der Mond
const PY=[8,1,2,5,10]; // Höhe der Kreise (30 px) je Gebet, von oben
function sunPath(pd,d){const R=15,Y=PY.map(y=>y+R),P=[[0,Y[0]+4],...Y.map((y,i)=>[10+20*i,y]),[100,Y[4]+3]],sl=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];return (b[1]-a[1])/(b[0]-a[0])});
  const seg=i=>{const [x0,y0]=P[i],[x1,y1]=P[i+1],h=(x1-x0)/3;return [y0,y0+sl[i]*h,y1-sl[i+1]*h,y1]};
  let path=`M0 ${P[0][1]}`;for(let i=0;i<P.length-1;i++){const [,a,b,y1]=seg(i),[x0]=P[i],[x1]=P[i+1],h=(x1-x0)/3;path+=`C${(x0+h).toFixed(2)} ${a.toFixed(2)} ${(x1-h).toFixed(2)} ${b.toFixed(2)} ${x1} ${y1}`}
  const nm=nowMin(d),T=pd.items.map(it=>it.s),z=pd.z;let u=0; // u = Stand auf der Bahn in %
  if(nm>=T[4])u=90+10*Math.min(1,(nm-T[4])/Math.max(1,z.F2-T[4]));else if(nm>=T[0]){let i=0;while(i<3&&nm>=T[i+1])i++;u=10+20*(i+(nm-T[i])/(T[i+1]-T[i]))}
  const k=P.findIndex((p,i)=>i<P.length-1&&u<=P[i+1][0]),[y0,a,b,y1]=seg(Math.max(0,k)),x0=P[Math.max(0,k)][0],t=(u-x0)/(P[Math.max(0,k)+1][0]-x0),q=1-t,y=q*q*q*y0+3*q*q*t*a+3*q*t*t*b+t*t*t*y1,night=nm>=z.M||nm<z.S;
  return `<svg class="arc" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true"><clipPath id="pcl"><rect width="${u.toFixed(2)}" height="42"/></clipPath><path d="${path}" />${u?`<path d="${path}" clip-path="url(#pcl)"/>`:''}</svg>${u&&u<100&&d===today()?`<i class="sun${night?' moon':''}" style="left:${u.toFixed(2)}%;top:${y.toFixed(1)}px"></i>`:''}`}
// Vor dem eingestellten Tagesbeginn kann schon das Fajr des nächsten Tages laufen: Es gehört auf die Karte von heute
function fajrFrueh(d){const n=addDays(d,1);if(d!==today()||n>kalTag())return null;const pn=prayerDay(n);return pn&&nowMin(n)>=pn.z.F?{n,tk:pn.items[0].tk,it:pn.items[0]}:null}
function prayerCard(d,fut){const pd=prayerDay(d);if(!pd)return '';fut=fut&&d>kalTag();const nf=fajrFrueh(d),h=prayerHead(nf?nf.n:d),c=cityFor(d),py=d===today()?prayerDay(addDays(d,-1)):null;
  const ring=sc=>{const C=2*Math.PI*15.5;return `<svg class="pr" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15.5"/><circle cx="17" cy="17" r="15.5" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-sc/100)).toFixed(1)}"/></svg>`};
  return `<div class="pray" id="pray" data-d="${d}"><div class="pray-h"><div class="l"><b>${esc(fut?'Gebetszeiten':h.n)}</b><span>${esc([fut?'':h.s,c&&(fut||!h.s||c!==PS().city)?c.name:''].filter(Boolean).join(' · '))}</span></div>${fut?'':`<div class="r"><span>${h.l}</span><b>${h.v.replace(/ (Min\.|h|%)$/,' <small>$1</small>')}</b></div>`}${d===today()?`<button type="button" class="kn" data-a="kaaba" aria-label="Kaaba-Kompass">${ICO.kompass}</button>`:''}</div>
    <div class="pcols">${sunPath(pd,d)}${pd.items.map(x=>{const neu=nf&&x.i===0,it=neu?nf.it:x,dt=neu?nf.n:d,i=it.i,l=pLabel(i),wait=it.st==='wait'&&!it.tk; // läuft schon das nächste Fajr, meint der Kreis dieses
      return `<button type="button" class="chip${it.tk?' on':''}${wait?' plock':''}${it.st==='miss'?' pmiss':''}${it.st==='now'?' now':''}" data-a="${it.tk?'pdone':'lab'}" data-h="${esc(pd.x.id)}" data-d="${dt}" data-i="${i}" data-p="1"${wait?` data-from="${it.s}"`:''} aria-pressed="${it.tk}" aria-label="${esc(l)} ${hm(it.s)}${it.tk?', verrichtet, '+it.sc+' %':it.st==='miss'?', verpasst':''}${it.pm?', in der Moschee':''}" ${fut||wait?'disabled':''}><span class="pc" style="top:${PY[i]}px">${it.tk?ring(it.sc)+CHECK.replace('<svg','<svg class="ck"')+(it.pm?MOSQ.replace('<svg','<svg class="pm"'):'')+(it.ed?'<i class="pe">✎</i>':''):''}</span><span class="pn">${esc(l)}</span><span class="pt">${hm(it.s)}</span></button>`}).join('')}</div>
    ${py&&py.items[4].st==='now'?`<button type="button" class="link pyest" data-a="lab" data-h="${esc(pd.x.id)}" data-d="${addDays(d,-1)}" data-i="4">${ICO.check}${esc(pLabel(4))} von gestern abhaken</button>`:''}
    ${nf&&!nf.tk?`<button type="button" class="link pyest" data-a="lab" data-h="${esc(pd.x.id)}" data-d="${nf.n}" data-i="0">${ICO.check}${esc(pLabel(0))} abhaken</button>`:''}</div>`}
// Gebete zählen nach Kalendertag: Vor dem Tagesbeginn ist das laufende Fajr schon „Heute“
const gTitel=d=>d===kalTag()?'Heute':dayTitle(d);
// abgehaktes Gebet antippen: nur ansehen. Entfernen geht bewusst über das Blatt und lässt sich samt Uhrzeit zurückholen.
function prayerSheet(d,i){const pd=prayerDay(d),it=pd&&pd.items[i];if(!it||!it.tk)return;const L=pLabel(i),A=`data-d="${d}" data-i="${i}"`;
  sheet(`<div class="psh"><h3>${esc(L)}</h3><span class="muted">${[gTitel(d),it.m!=null?`um ${hm(it.m)} gebetet`:'',it.pm?'in der Moschee':''].filter(Boolean).join(' · ')}</span></div>
    <div class="pshv"><b class="num">${it.sc}<small>%</small></b><span>${it.pm?'In der Moschee zählt immer voll':'pünktlich'}</span></div>
    <button type="button" class="opt" data-a="ptedit" ${A}><span class="tx"><b>Uhrzeit oder Moschee ändern</b></span>${ICO.right}</button>
    <button type="button" class="btn danger" data-a="premove" ${A}>Haken entfernen</button>`)}
function prayerRemove(d,i){const x=prayerHabit();if(!x||!labelsOf(hraw(x,d)).includes(i))return;const e=dayEnsure(d),old={};for(const k of ['pt','pe','pm'])if(e[k]&&e[k][i]!=null)old[k]=e[k][i];
  setH(x,d,labelsOf(hraw(x,d)).filter(q=>q!==i));
  toast(`${pLabel(i)}: Haken entfernt`,()=>{const e2=dayEnsure(d),on=labelsOf(hraw(x,d)).slice();if(!on.includes(i))on.push(i);if(!e2.h||typeof e2.h!=='object')e2.h={};e2.h[x.id]=on.sort((p,q)=>p-q);
    for(const k of ['pt','pe','pm']){if(e2[k])delete e2[k][i];if(old[k]!=null)(e2[k]??={})[i]=old[k];if(e2[k]&&!Object.keys(e2[k]).length)delete e2[k]}touch(mkey(d));render()})}
// beim Abhaken: Uhrzeit merken (Minuten ab Mitternacht des Tages, nach Mitternacht > 1440) und Zeiten des Tages festhalten
function prayerSync(d,before,after,nm=nowMin(d)){const e=dayEnsure(d);e.pt=e.pt&&typeof e.pt==='object'?e.pt:{};
  for(const i of after)if(!before.includes(i)){e.pt[i]=nm;if(e.pe)delete e.pe[i]}
  for(const i of before)if(!after.includes(i)){delete e.pt[i];if(e.pe)delete e.pe[i];if(e.pm)delete e.pm[i]}
  if(!Object.keys(e.pt).length)delete e.pt;if(e.pe&&!Object.keys(e.pe).length)delete e.pe;if(e.pm&&!Object.keys(e.pm).length)delete e.pm;
  if(!e.pz){const t=timesFor(d);if(t){e.pz=t.s;e.pc=t.c}}}
// vor Beginn gesperrt (gilt für jeden Tag: Minuten seit Mitternacht des Tages)
function prayerLock(d,i){const P=PS();if(!P.on||!P.since||d<P.since)return '';const z=pzFor(d);if(!z)return '';const s=pWin(z,i,P.buf)[0];
  return nowMin(d)<s?`${pLabel(i)} beginnt um ${hm(s)}.`:''}
// Liste aller Orte (gebetszeiten/orte.json)
let ORTE=null,ORTEP=null;
// ORTE.neu: Liste mit den geprüften Lagen ("lage":2). Die alte aus dem Zwischenspeicher reicht zum Suchen, aber nicht für den Kompass; mit neu wird dann noch einmal geladen
const DEUTSCH={Mekke:'Mekka',Medine:'Medina',Tokyo:'Tokio'}; // so schreibt Diyanet sie
function loadOrte(neu){if(ORTE&&(ORTE.neu||!neu))return Promise.resolve(ORTE);if(ORTEP)return ORTEP;
  ORTEP=fetch('gebetszeiten/orte.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{const L=[];
    for(const c of j.countries)for(const s of c.states)for(const x of s.cities){const n=DEUTSCH[x[1]]||x[1];L.push({id:x[0],name:n,state:s.name,country:c.name,lat:x[2],lon:x[3],n:pnorm(n===x[1]?n:n+' '+x[1])})}
    L.neu=j.lage>=2;ORTE=L;ORTEP=null;return L}).catch(e=>{ORTEP=null;throw e});return ORTEP}
const pnorm=s=>String(s||'').toLowerCase().replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const fullVal=(x,d)=>x.freq==='daily'&&x.labels?.length?Array.from({length:Math.max(x.labels.length,tgt(x,d))},(_,i)=>i):tgt(x,d);
function stepVal(x,d){
  if(x.freq==='daily'&&x.labels?.length){const r=hraw(x,d),a=Array.isArray(r)?[...r]:[];const nx=x.labels.findIndex((_,i)=>!a.includes(i));return nx<0?[]:[...a,nx].sort((p,q)=>p-q)}
  if(x.freq==='daily'&&tgt(x,d)>1){const v=hv(x,d);return v>=tgt(x,d)?0:v+1}
  return hv(x,d)>=1?0:1}
function flashSaved(name){const el=document.querySelector(`[data-saved="${name}"]`);if(!el)return;el.textContent='✓ Gespeichert';el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),1600)}
function habitForm(x){return x?{t:'hform',id:x.id,seit:x.created,name:x.name,emoji:x.emoji,freq:x.freq,target:x.freq==='daily'&&x.labels?.length?1:x.target,labels:(x.labels||[]).join(', '),days:(x.days||ALLDAYS).slice(),time:x.time||''}
  :{t:'hform',id:null,name:'',emoji:'✅',freq:'daily',target:1,labels:'',days:ALLDAYS.slice(),time:''}}
function readForm(){if(!UI.page)return;document.querySelectorAll('#view [data-ff]').forEach(el=>{UI.page[el.dataset.ff]=el.value})}
const monWahl=(m,el)=>{const j=today().slice(0,7),n=shiftMonth(m||j,+el.dataset.dir);return n===j?null:n};
const ACT={
  tab:el=>{UI.ed=null;UI.kM=UI.kd=UI.kk=null;const changed=UI.tab!==el.dataset.t||!!UI.page;UI.page=null;UI.stack=[];UI.tab=el.dataset.t;if(UI.tab!=='heute')UI.sel=null;render(changed?'enter':null);window.scrollTo(0,0)},
  sel:el=>{const from=curSel(),to=el.dataset.d;UI.sel=to===today()?null:to;render();if(to!==from)slideIn(to>from?1:-1,false)},
  pon:()=>{const P=PS();P.on=!P.on;if(P.on&&!P.since)P.since=today();touch('state');loadPrayerCities();if(P.on&&!P.city)go({t:'pcity',mode:'home',q:''});else render()},
  pcity:el=>go({t:'pcity',mode:el.dataset.m||'home',q:'',until:addDays(today(),3)}),
  pcset:el=>{const o=ORTE&&ORTE.find(c=>c.id===+el.dataset.id);setCity(o)},
  ploc:()=>{if(!navigator.geolocation){toast('Standort ist hier nicht verfügbar. Such die Stadt einfach.');return}
    toast('Suche deinen Standort …');
    navigator.geolocation.getCurrentPosition(pos=>{loadOrte().then(L=>{const {latitude:a,longitude:b}=pos.coords;let best=null,bd=1e9;
      for(const o of L)if(o.lat!=null){const k=km(a,b,o.lat,o.lon);if(k<bd){bd=k;best=o}}
      if(!best||bd>150){toast('Keine Stadt in deiner Nähe gefunden. Such sie bitte.');return}setCity(best)}).catch(()=>toast('Die Liste konnte nicht geladen werden.'))},
      ()=>toast('Standort nicht freigegeben. Such die Stadt einfach.'),{timeout:12000,maximumAge:600000})},
  ptend:()=>{PS().travel=null;touch('state');pzWechsel(1);render();toast('Wieder zu Hause')},
  pbuf:el=>{const P=PS();P.buf=Math.max(10,Math.min(60,P.buf+ +el.dataset.dir));touch('state');render()},
  pnotify:()=>{const P=PS();P.notify=!P.notify;touch('state');render()},
  ptsave:()=>{const f=UI.page,d=f.d,i=f.i,x=prayerHabit(),pd=prayerDay(d),m=ptMin();if(!x||!pd||lockedMsg(d,x))return;
    if(m==null){toast('Bitte eine Uhrzeit eingeben.');return}
    if(pScore(pd.z,i,m,PS().buf)==null){toast(`${pLabel(i)} beginnt erst um ${hm(pWin(pd.z,i,PS().buf)[0])}.`);return}
    if(m>nowMin(d)){toast('Diese Uhrzeit liegt in der Zukunft.');return}
    const it=pd.items[i],same=f.v===f.v0,e=dayEnsure(d);if(!e.h||typeof e.h!=='object')e.h={};const on=labelsOf(e.h[x.id]).slice();if(!on.includes(i))on.push(i);e.h[x.id]=on.sort((p,q)=>p-q);
    // Uhrzeit nur ändern (✎), wenn sie geändert wurde; neu abgehakt zur jetzigen Zeit = normal abgehakt
    e.pt=e.pt&&typeof e.pt==='object'?e.pt:{};
    if(!(it.tk&&same)){e.pt[i]=m;e.pe=e.pe&&typeof e.pe==='object'?e.pe:{};if(!it.tk&&same&&it.st==='now'){e.pt[i]=nowMin(d);delete e.pe[i]}else e.pe[i]=true;if(!Object.keys(e.pe).length)delete e.pe}
    e.pm=e.pm&&typeof e.pm==='object'?e.pm:{};if(f.pm)e.pm[i]=true;else delete e.pm[i];if(!Object.keys(e.pm).length)delete e.pm;
    if(!e.pz){const tz=timesFor(d);if(tz){e.pz=tz.s;e.pc=tz.c}}
    cAb(x,d,true);touch(mkey(d));back();
    toast(it.tk&&same?(f.pm!==it.pm?(f.pm?`${pLabel(i)} in der Moschee eingetragen`:`${pLabel(i)}: Moschee entfernt`):'Gespeichert'):`${pLabel(i)} um ${hm(e.pt[i])}${f.pm?' in der Moschee':''} eingetragen`)},
  ptmosq:()=>{const f=UI.page;if(!f||f.t!=='ptime')return;f.pm=!f.pm;const b=$('#pt-mosq');if(b){b.classList.toggle('on',f.pm);b.setAttribute('aria-checked',f.pm)}const p=$('#pt-prev');if(p)p.textContent=ptPreview();haptic()},
  ptdel:()=>{const f=UI.page;if(!prayerHabit())return;back();prayerRemove(f.d,f.i)},
  pdone:el=>prayerSheet(el.dataset.d,+el.dataset.i),
  ptedit:el=>{sheet('');openPTime(el.dataset.d,+el.dataset.i)},
  premove:el=>{sheet('');prayerRemove(el.dataset.d,+el.dataset.i)},
  recap:()=>{const c=$('#recap');if(c)c.scrollIntoView({behavior:RM()?'auto':'smooth',block:'center'})},
  pfilter:el=>{UI.prio=UI.prio===el.dataset.p?'':el.dataset.p||'';render()},
  openday:el=>openDay(el.dataset.d),
  qnext:el=>{const d=el.dataset.d;UI.qOff[d]=(UI.qOff[d]||0)+1;const q=pickQuote(d),b=document.querySelector('.quote');if(q&&b)b.outerHTML=quoteHTML(q,d)},
  qtype:el=>{UI.qType=el.dataset.v;render()},
  qadd:()=>{const t=(UI.qDraft.t||'').trim();if(!t){toast(UI.qType==='vers'?'Gib zuerst den Vers ein.':'Gib zuerst einen Satz ein.');$('#q-text')?.focus();return}
    S.quotes.push({id:'q-'+newId(),type:UI.qType,t:t.slice(0,400),src:UI.qType==='vers'?(UI.qDraft.src||'').trim().slice(0,60):''});UI.qDraft={t:'',src:''};touch('state',200);render();toast(UI.qType==='vers'?'Vers hinzugefügt':'Satz hinzugefügt')},
  qsug:el=>{const t=QSUG[+el.dataset.i];if(!t||S.quotes.some(q=>q.t===t))return;S.quotes.push({id:'q-'+newId(),type:'satz',t,src:''});touch('state',200);render()},
  qan:()=>{if(S.settings.qaus)delete S.settings.qaus;else S.settings.qaus=true;touch('state',200);render()},
  qdel:el=>{const i=S.quotes.findIndex(q=>q.id===el.dataset.id);if(i<0)return;const [q]=S.quotes.splice(i,1);touch('state');render();
    toast('Gelöscht',()=>{S.quotes.splice(Math.min(i,S.quotes.length),0,q);touch('state');render()})},
  ndel:el=>{const d=el.dataset.d,e=dayEnsure(d);if(!Array.isArray(e.n))return;const idx=e.n.findIndex(x=>x.id===el.dataset.id);if(idx<0)return;const [n]=e.n.splice(idx,1);if(!e.n.length)delete e.n;touch(mkey(d));render();
    toast('Notiz gelöscht',()=>{const e2=dayEnsure(d);if(!Array.isArray(e2.n))e2.n=[];e2.n.splice(Math.min(idx,e2.n.length),0,n);touch(mkey(d));render()})},
  mood:el=>{const d=el.dataset.d;if(d>today())return;const e=dayEnsure(d),v=+el.dataset.v;if(e.mood===v)delete e.mood;else e.mood=v;touch(mkey(d),200);render()},
  ptick:el=>{const d=el.dataset.d;if(lockedMsg(d))return;const i=+el.dataset.i,e=dayEnsure(d);const p=Array.isArray(e.p)?e.p:[];e.p=p.includes(i)?p.filter(x=>x!==i):[...p,i];touch(mkey(d));render()},
  tog:el=>{const x=H(el.dataset.h),d=el.dataset.d;setH(x,d,hv(x,d)>=1?0:1)},
  inc:el=>{const x=H(el.dataset.h),d=el.dataset.d;setH(x,d,Math.min(99,hv(x,d)+1))},
  dec:el=>{const x=H(el.dataset.h),d=el.dataset.d;setH(x,d,Math.max(0,hv(x,d)-1))},
  lab:el=>{const x=H(el.dataset.h),d=el.dataset.d,i=+el.dataset.i,r=hraw(x,d);if(isPrayerH(x)&&labelsOf(r).includes(i)){prayerRemove(d,i);return}let a=Array.isArray(r)?[...r]:[];a=a.includes(i)?a.filter(q=>q!==i):[...a,i].sort((p,q)=>p-q);setH(x,d,a)},
  calday:el=>{const x=H(el.dataset.h),d=el.dataset.d;if(isPrayerH(x)){openDay(d);return}if(x)setH(x,d,isDone(x,d)?0:fullVal(x,d))},
  hopen:el=>{UI.calM=null;go({t:'habit',id:el.dataset.h})},
  hnew:()=>go(habitForm(null)),
  heditq:el=>{const x=H(el.dataset.h);if(x)go(habitForm(x))},
  harchq:el=>{const x=H(el.dataset.h);if(!x)return;x.archived=!x.archived;touch('state');
    if(UI.page)home();else render();
    toast(x.archived?`„${x.name}“ archiviert`:`„${x.name}“ wiederhergestellt`,()=>{const y=H(x.id);if(!y)return;y.archived=!y.archived;touch('state');render()})},
  hdelq:el=>{const i=S.habits.findIndex(q=>q.id===el.dataset.h);if(i<0)return;const [x]=S.habits.splice(i,1),z=S.settings.hz?.[x.id];if(z)delete S.settings.hz[x.id];touch('state');
    if(UI.page)home();else render();
    toast(`„${x.name}“ gelöscht`,()=>{S.habits.splice(Math.min(i,S.habits.length),0,x);if(z)S.settings.hz={...S.settings.hz,[x.id]:z};touch('state');render()})},
  tpl:el=>{const t=TPL[+el.dataset.i];Object.assign(UI.page,{name:t.name,emoji:t.emoji,freq:t.freq,target:t.labels?1:t.target,labels:(t.labels||[]).join(', '),days:ALLDAYS.slice()});render()},
  emo:el=>{readForm();UI.page.emoji=el.dataset.e;const i=$('#h-emo');if(i)i.value='';render()},
  freq:el=>{readForm();UI.page.freq=el.dataset.v;UI.page.target=Math.min(UI.page.target,UI.page.freq==='weekly'?7:20);render()},
  hday:el=>{readForm();const i=+el.dataset.i,f=UI.page;f.days=f.days.includes(i)?f.days.filter(x=>x!==i):[...f.days,i].sort();render()},
  tgt:el=>{const f=UI.page;f.target=Math.max(1,Math.min(f.freq==='weekly'?7:20,f.target+ +el.dataset.dir));const b=$('#tgtval');if(b)b.textContent=f.target},
  clr:el=>{const i=document.getElementById(el.dataset.t);if(i)i.value='';readForm()},
  hsave:()=>{readForm();const f=UI.page,name=(f.name||'').trim();
    if(!name){toast('Gib dem Habit einen Namen.');$('#h-name')?.focus();return}
    if(f.freq==='daily'&&!f.days.length){toast('Wähle mindestens einen Tag.');return}
    const labels=f.freq==='daily'?labelList(f.labels):[];
    const data={name,emoji:f.emoji||'✅',freq:f.freq,target:labels.length||f.target,labels,days:f.freq==='daily'?f.days.slice().sort():ALLDAYS.slice(),time:validTime(f.time)};
    const x=f.id&&H(f.id);let ab=false;if(x){ab=hzMerken(x,data);Object.assign(x,data)}else S.habits.push(normHabit({id:f.id||'h-'+newId(),...data,created:f.seit||today(),archived:false})); // inzwischen auf einem anderen Gerät gelöscht: Sichern legt ihn wieder an
    touch('state',200);back();toast(ab?'Gesichert. Das neue Ziel gilt ab heute.':f.id?'Gesichert':`„${name}“ angelegt`)},
  tnew:()=>go({t:'tform',id:null,title:($('#f-quick')?.value||'').trim(),prio:UI.qa.imp?'h':UI.prio||'n',due:UI.qa.due===''?'':addDays(today(),+UI.qa.due),time:''}),
  tedit:el=>{const x=S.todos.find(q=>q.id===el.dataset.id);if(x)go({t:'tform',id:x.id,title:x.title,prio:x.prio||'n',due:x.due||'',time:x.time||''})},
  tprio:el=>{readForm();UI.page.prio=el.dataset.p;render()},
  qtodo:()=>addQuick(),
  qdue:el=>{const v=$('#f-quick')?.value;UI.qa.due=UI.qa.due===el.dataset.v?'':el.dataset.v;render();if(v)$('#f-quick').value=v},
  qimp:()=>{const v=$('#f-quick')?.value;UI.qa.imp=!UI.qa.imp;render();if(v)$('#f-quick').value=v},
  tdue:el=>{readForm();UI.page.due=el.dataset.v===''?'':addDays(today(),+el.dataset.v);render()},
  tsave:()=>{readForm();const f=UI.page,title=(f.title||'').trim();if(!title){toast('Schreib kurz auf, was zu tun ist.');$('#t-title')?.focus();return}
    const data={title,prio:f.prio,due:f.due||null,time:validTime(f.time)};
    const x=f.id&&S.todos.find(q=>q.id===f.id);if(x)Object.assign(x,data);else S.todos.push(normTodo({id:f.id||'t-'+newId(),...data,done:false,created:today()}));
    touch('state',200);back();toast(f.id?'Gesichert':'Aufgabe hinzugefügt')},
  tdelq:el=>{const i=S.todos.findIndex(q=>q.id===el.dataset.id);if(i<0)return;const [x]=S.todos.splice(i,1);touch('state');
    if(UI.page)back();else render();
    toast('Aufgabe gelöscht',()=>{S.todos.splice(Math.min(i,S.todos.length),0,x);touch('state');render()})},
  tdone:el=>{const x=S.todos.find(q=>q.id===el.dataset.id);if(!x)return;if(!x.done&&x.due&&x.due>today()&&UI.tab==='heute'&&UI.sel&&UI.sel>today()){lockedMsg(UI.sel);return}
    x.done=!x.done;x.doneAt=x.done?today():null;touch('state');if(x.done&&UI.tab==='aufgaben'&&!UI.page&&abWeg(el))return;render()},
  togdone:()=>{UI.showDone=!UI.showDone;render()},donem:el=>{UI.doneM=el.dataset.v;render()},
  togarch:()=>{UI.showArch=!UI.showArch;render()},
  // zurück auf jetzt: keine feste Wahl, sonst steht am nächsten Tag noch die alte Woche da
  statw:el=>{const j=weekStart(today()),w=addDays(UI.statW||j,7*+el.dataset.dir);UI.statW=w===j?null:w;render()},
  statm:el=>{UI.statM=monWahl(UI.statM,el);render()},
  calm:el=>{UI.calM=monWahl(UI.calM,el);render()},
  planapply:()=>{const txt=$('#f-plan').value;S.plan={text:txt,days:parsePlan(txt)};touch('state',200);const n=Object.values(S.plan.days).reduce((a,b)=>a+b.length,0);
    toast(n?`Plan übernommen: ${n} Einträge an ${Object.keys(S.plan.days).length} Tagen.`:'Keine Tage erkannt. Beginne jede Zeile oder Überschrift mit Mo, Di, Mi …');render()},
  planclear:()=>{const old=S.plan,f=$('#f-plan');if(f)f.value=f.defaultValue;S.plan={text:'',days:{}};touch('state');render();toast('Plan geleert',()=>{S.plan=old;touch('state');render()})},
  ds:el=>{S.settings.dayStart=Math.max(0,Math.min(6,S.settings.dayStart+ +el.dataset.dir));touch('state');render()},
  copy:()=>{const txt=JSON.stringify({app:'sabrly',v:3,state:S,logs:LOGS,...(ernKeys().length?{ern:{p:ERN,l:ELOG}}:{}),...(kDa()?{kal:KAL}:{})});
    $('#impbox').innerHTML=`<textarea class="area" id="f-bk" readonly>${esc(txt)}</textarea><span class="hint" id="bk-hint">Falls das Kopieren nicht klappt: Text markieren und selbst kopieren.</span>`;
    const manual=()=>{const a=$('#f-bk');if(a){a.focus();a.select()}};
    try{navigator.clipboard.writeText(txt).then(()=>toast('Backup kopiert.'),manual)}catch(e){manual()}},
  impopen:()=>{UI.page.imp=1;render()},
  impdo:el=>{let r;try{r=JSON.parse($('#f-imp').value)}catch(e){toast('Das ist kein gültiges Backup.');return}
    if(!r||!['sabrly','tageswerk'].includes(r.app)||!r.state){toast('Das ist kein Sabrly-Backup.');return}
    if(!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Sicher? Tippe nochmal zum Ersetzen';return}
    S=normalize(r.state);touch('state');for(const [k,x] of Object.entries(istO(r.logs)?r.logs:{}))if(/^m-\d{4}-\d\d$/.test(k)&&istO(x)){LOGS[k]=dNorm(k,x);touch(k)}ernImport(r.ern);if(r.kal){KAL=normKal(r.kal);touch('kal')}toast('Backup geladen.');if(UI.page)UI.page.imp=0;render()},
  back:()=>back(),
  amode:el=>{readAuth();UI.auth.mode=el.dataset.v;UI.auth.err='';UI.auth.info='';render()},
  asubmit:async()=>{readAuth();const f=UI.auth,email=f.email.trim();f.err='';f.info='';
    if(!email){f.err='Gib deine E-Mail-Adresse ein.';render();return}if(!f.pw){f.err='Gib dein Passwort ein.';render();return}
    f.busy=true;render();
    try{if(!auth)throw {code:'auth/network-request-failed'};if(f.mode==='signup'){ADOPT=hasGuestData();await auth.createUserWithEmailAndPassword(email,f.pw)}else{const gast=hasGuestData();ADOPT=false;await auth.signInWithEmailAndPassword(email,f.pw);if(gast)toast('Was du ohne Konto eingetragen hast, bleibt auf diesem Gerät.')}}
    catch(e){ADOPT=false;if(UI.auth){UI.auth.busy=false;UI.auth.err=authMsg(e)}if(MODE==='auth')render()}},
  areset:async()=>{readAuth();const f=UI.auth,email=f.email.trim();f.err='';f.info='';
    if(!email){f.err='Gib oben deine E-Mail-Adresse ein, dann schicke ich dir den Link.';render();return}
    try{if(!auth)throw {code:'auth/network-request-failed'};await auth.sendPasswordResetEmail(email);f.info='E-Mail zum Zurücksetzen ist unterwegs. Schau auch im Spam-Ordner.'}catch(e){f.err=authMsg(e)}render()},
  aguest:()=>{MODE='guest';SYNC='local';setLast('guest');USER=null;resetRev();S=defaultState();LOGS={};loadLocal(LSK_BASE+'guest');UI.auth=null;UI.fromGuest=false;UI.tab='heute';render('enter')},
  alogin:()=>{UI.fromGuest=MODE==='guest';MODE='auth';UI.auth={mode:'signup',email:'',pw:'',err:'',info:'',busy:false};UI.page=null;UI.stack=[];render('enter');window.scrollTo(0,0)},
  alogout:async el=>{if(!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Wirklich abmelden?';return}
    if(!auth){toast('Dafür brauchst du kurz Internet.');return}el.disabled=true;el.textContent='Einen Moment …';
    const alles=await allesOben(5000);if(pnDev().some(([k])=>k===wGer()))await Promise.race([pnWeg().catch(()=>{}),sleep(3000)]);
    if(!alles)UI.auth={mode:'login',email:USER?USER.email:'',pw:'',err:'',info:'Ein Teil deiner letzten Einträge ist noch nicht in deinem Konto. Er bleibt auf diesem Gerät und kommt dazu, sobald du dich hier wieder anmeldest.',busy:false};
    try{await auth.signOut()}catch(e){UI.auth=null;toast(authMsg(e));render();return}await spurWeg()},
  undo:()=>{const t=$('#toast');const fn=t._undo;t.hidden=true;t._undo=null;if(fn)fn()},
};
/* Haptik: Android über vibrate. iPhone: iOS spielt den Tick nur, wenn der Finger direkt einen nativen
   Schalter (<input type=checkbox switch>) trifft – per Skript geht es seit iOS 26.5 nicht mehr. Darum liegt in
   jedem Knopf mit Haptik ein unsichtbarer Schalter; der Tipp trifft ihn, der Klick läuft normal zum Knopf weiter. */
function haptic(){try{if(navigator.vibrate)navigator.vibrate(8)}catch(e){}}
const HAPTIC_SKIP=new Set(['asubmit']);
function decorateHaptics(root){if(!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)||!('ontouchend' in document))return;const L=[]; // erst alles messen, dann alles ändern: sonst rechnet der Browser das Layout für jeden Knopf neu
  (root||document).querySelectorAll('[data-a]').forEach(el=>{const a=el.dataset.a;if(!HAPTIC.has(a)||HAPTIC_SKIP.has(a)||el.disabled||el.querySelector(':scope > .hsw'))return;
    const r=el.getBoundingClientRect();if(!r.width||r.width>120||(r.height>64&&!el.dataset.p))return; // Gebete: Schalter liegt nur über dem Kreis
    L.push([el,getComputedStyle(el).position==='static'])});
  for(const [el,frei] of L){if(frei)el.classList.add('hsw-host');
    const i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');i.className='hsw';i.tabIndex=-1;i.setAttribute('aria-hidden','true');el.appendChild(i)}}
const HAPTIC=new Set(['asubmit','qdel','qan','mood','ptick','tog','inc','dec','lab','hsave','tsave','tdone','ndel','hdelq','tdelq','harchq','undo','premove']);
function readAuth(){if(!UI.auth)UI.auth={mode:'login',email:'',pw:'',err:'',info:'',busy:false};document.querySelectorAll('#view [data-af]').forEach(el=>{UI.auth[el.dataset.af]=el.value})}
function hasGuestData(){return (MODE==='guest'||UI.fromGuest)&&(S.todos.length>0||Object.keys(LOGS).length>0||S.quotes.length>0||!!S.plan.text||S.habits.some(h=>!['h-beten','h-lesen'].includes(h.id))||!!S.training||ernKeys().length>0||!!kDa())}
const shiftMonth=(M,dir)=>{const[y,m]=M.split('-').map(Number),d=new Date(y,m-1+dir,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};

/* --- Gebet: Seiten (Uhrzeit ändern, Stadt wählen) --- */
function openPTime(d,i){const pd=prayerDay(d);if(!pd){toast('Für diesen Tag gibt es keine Gebetszeiten.');return}
  const it=pd.items[i],v=it.m!=null?hm(it.m):hm(Math.min(nowMin(d),it.end-1));go({t:'ptime',d,i,v,v0:v,pm:it.pm})}
function ptMin(){const f=UI.page,pd=f&&prayerDay(f.d),v=String(f&&f.v||'');if(!pd||!/^\d\d:\d\d$/.test(v))return null;
  let m=+v.slice(0,2)*60+ +v.slice(3,5);if(f.i===4&&m<pd.z.I-120)m+=1440;return m}
function ptPreview(){const f=UI.page,pd=prayerDay(f.d),m=ptMin();if(m==null||!pd)return '–';const s=pScore(pd.z,f.i,m,PS().buf);return s==null?'vor Beginn':(f.pm?100:s)+' %'}
function pPTime(){const f=UI.page,d=f.d,i=f.i,pd=prayerDay(d),L=pLabel(i);
  const top=`<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>${esc(L)}</h2><button type="button" class="r txtbtn pri" data-a="ptsave"${pd?'':' disabled'}>Sichern</button></div>`;
  if(!pd)return top+`<span class="hint">Für diesen Tag gibt es keine Gebetszeiten.</span>`;
  const z=pd.z,P=PS(),it=pd.items[i],[s,e]=pWin(z,i,P.buf);
  const win=i===0?`${hm(z.F)} – ${hm(z.S)}, am besten ${hm(z.S-40)} – ${hm(z.S-10)}`:i===4?`${hm(z.I)} – ${hm(z.F2)}, bis Mitternacht (${hm(z.M+(z.F2-z.M)/2)}) am besten`:i===2?`${hm(s)} – ${hm(e)}, danach bis Maghrib nur noch 10 %`:`${hm(s)} – ${hm(e)}`;
  return top+`<div class="card glass stack" style="gap:12px">
    <span class="label">${esc(gTitel(d))} · ${fmtMid(d)}</span>
    <span class="hint">Zeitfenster: ${win}</span>
    <div class="pmrow"><span>${MOSQ} In der Moschee</span><button type="button" class="switch${f.pm?' on':''}" id="pt-mosq" data-a="ptmosq" role="switch" aria-checked="${!!f.pm}" aria-label="In der Moschee gebetet"></button></div>
    <div class="fgroup"><label class="label" for="pt-time">Wann hast du gebetet?</label><input class="tinput" type="time" id="pt-time" data-pt="1" value="${esc(f.v)}"></div>
    <div class="pprev">Wertung <b id="pt-prev">${ptPreview()}</b></div>
    ${it.tk?`<button type="button" class="btn danger" data-a="ptdel">Haken entfernen</button>`:''}</div>`}
function pCity(){const f=UI.page,tr=f.mode==='travel';
  return `<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>${tr?'Unterwegs':'Stadt'}</h2><span></span></div>
  <div class="card glass stack" style="gap:12px">
    ${tr?`<div class="fgroup"><label class="label" for="pc-until">Bis einschließlich</label><input class="tinput" type="date" id="pc-until" data-pcu="1" value="${esc(f.until)}" min="${today()}"></div>`:''}
    <button type="button" class="btn" data-a="ploc">Standort verwenden</button>
    <input class="tinput" id="pc-q" data-pq="1" value="${esc(f.q||'')}" placeholder="Stadt suchen, z. B. Köln" autocomplete="off" enterkeyhint="search">
    <div id="pc-list" class="plist">${cityListHTML()}</div>
    <span class="hint">Offizielle Diyanet-Zeiten. Ganz Deutschland, im Ausland erst wenige Städte.</span>
  </div>`}
function cityListHTML(){
  if(!ORTE){loadOrte().then(()=>{const l=$('#pc-list');if(l)l.innerHTML=cityListHTML()}).catch(()=>{const l=$('#pc-list');if(l)l.innerHTML='<span class="hint">Die Liste konnte nicht geladen werden. Bist du online?</span>'});return '<span class="hint">Lädt …</span>'}
  const q=pnorm(UI.page&&UI.page.q||'');let L;
  if(q.length<2){const P=PS(),fav=[P.city&&ORTE.find(o=>o.id===P.city.id),ORTE.find(o=>o.id===10977)].filter(Boolean);L=[...new Set(fav.concat(ORTE.filter(o=>o.country!=='Deutschland')))]}
  else L=ORTE.filter(o=>o.n.includes(q)).sort((a,b)=>(b.n.startsWith(q)-a.n.startsWith(q))||a.name.localeCompare(b.name,'de')).slice(0,40);
  if(!L.length)return '<span class="hint">Keine Stadt gefunden.</span>';
  return L.map(o=>`<button type="button" class="pcity" data-a="pcset" data-id="${o.id}"><b>${esc(o.name)}</b><span>${esc(o.state)}${o.country!=='Deutschland'?' · '+esc(o.country):''}</span></button>`).join('')}
function setCity(o){const P=PS(),f=UI.page,t=today();if(!o)return;
  if(f&&f.mode==='travel'){const u=f.until&&f.until>=t?f.until:addDays(t,3);P.travel={id:o.id,name:o.name,from:t,until:u};toast(`Unterwegs in ${o.name} bis ${fmtShort(u)}`)}
  else{P.city={id:o.id,name:o.name};toast(`Gebetszeiten für ${o.name}`)}
  touch('state');pzWechsel(1);loadCity(o.id);back()}

/* --- Gebet: Statistik --- */
function vPStats(){const P=PS(),t=today();if(!P.on||!prayerHabit())return '';
  const days=[];for(let k=0;k<30;k++){const d=addDays(t,-k),pd=prayerDay(d);if(pd&&pd.avg!=null)days.push({d,pd})}
  if(!days.length)return '';
  const avg=L=>L.length?Math.round(L.reduce((a,b)=>a+b,0)/L.length):null;
  const a7=avg(days.filter(x=>x.d>addDays(t,-7)).map(x=>x.pd.avg*100)),a30=avg(days.map(x=>x.pd.avg*100));
  const per=[0,1,2,3,4].map(i=>avg(days.map(x=>x.pd.items[i].sc).filter(v=>v!=null)));
  const mq=[0,1,2,3,4].map(i=>days.filter(x=>x.pd.items[i].pm).length),mq30=mq.reduce((a,b)=>a+b,0);
  let bars='';for(let k=6;k>=0;k--){const d=addDays(t,-k),pd=prayerDay(d),v=pd&&pd.avg!=null?Math.round(pd.avg*100):null;
    bars+=`<div class="pbcol"><div class="pbt"><i style="height:${v??0}%"></i></div><small>${DN[wd(d)]}</small></div>`}
  return `<section class="sec" id="pstat"><h2>Gebet</h2><div class="card glass stack" style="gap:20px">
    <div class="kpis"><div class="kpi"><b style="color:var(--gold-2)">${a7??'–'}<small>%</small></b><span>pünktlich in 7 Tagen</span></div><div class="kpi"><b>${a30??'–'}<small>%</small></b><span>pünktlich in 30 Tagen</span></div><div class="kpi pmstat"><b>${mq30}<small>×</small></b><span>Moschee in 30 Tagen</span></div></div>
    <div class="pbars">${bars}</div>
    <div class="ptimes">${per.map((v,i)=>`<span><small>${esc(pLabel(i))}</small><b class="num">${v??'–'}${v==null?'':' %'}</b>${mq[i]?`<i class="pmq" title="in der Moschee">${MOSQ}${mq[i]}</i>`:''}</span>`).join('')}</div></div></section>`}

/* --- lange drücken auf ein Gebet: Uhrzeit ändern --- */
let lp=null,lpFired=false;
document.addEventListener('pointerdown',e=>{const c=e.target.closest&&e.target.closest('.chip[data-p],[data-lang]');if(!c||c.disabled)return;
  lp={x:e.clientX,y:e.clientY,t:setTimeout(()=>{lp=null;lpFired=true;swallowUntil=Date.now()+400;haptic();if(c.dataset.lang)ACT[c.dataset.lang](c);else openPTime(c.dataset.d,+c.dataset.i)},550)}},{passive:true});
document.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>8){clearTimeout(lp.t);lp=null}},{passive:true});
// nach dem langen Druck den Klick beim Loslassen schlucken
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,()=>{if(lp){clearTimeout(lp.t);lp=null}if(lpFired){lpFired=false;swallowUntil=Date.now()+350}},{passive:true}));
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('.chip[data-p],[data-lang]'))e.preventDefault()});
// Restzeit, Sonnenstand und Freigabe der nächsten Gebete laufen mit
setInterval(()=>{if(UI.page||UI.tab!=='heute'||document.hidden||lp)return;const c=$('#pray');if(!c)return;const n=prayerCard(c.dataset.d,c.dataset.d>today());if(!n)return;
  const t=document.createElement('template');t.innerHTML=n;const nx=t.content.firstChild;if(nx.outerHTML!==c.dataset.h){const dh=nx.outerHTML;c.replaceWith(nx);nx.dataset.h=dh;decorateHaptics(nx)}},20000);

