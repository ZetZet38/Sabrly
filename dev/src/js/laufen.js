/* ---------- Laufen ---------- */
const IVP={'4x4':{n:4,len:4,u:'min',pz:'3 min traben'},'3x8':{n:3,len:8,u:'min',pz:'2 min traben'},'6x400':{n:6,len:400,u:'m',pz:'200 m traben'},'8x200':{n:8,len:200,u:'m',pz:'200 m gehen'}};
const ivName=P=>`${P.n} × ${P.len} ${P.u}`;
function ivPace(P,v){const s=clockSec(v);if(!s)return 0;return P.u==='m'?s/(P.len/1000):s} // Sek. pro km
function runLine(r){const p=r.km>0&&r.dur?hmsx(r.dur/r.km):'';return r.t==='iv'&&r.iv?`${ivName(r.iv)}${r.km?' · '+fk(r.km)+' km':''}${r.hr?' · Ø '+r.hr:''}`:`${fk(r.km)} km${p?' · '+p+' /km':''}${r.hr?' · Ø '+r.hr:''}`}
function runDraft(d,k,r){if(r)return {d,id:r.id,t:r.t,dur:hmsx(r.dur),km:fk(r.km),hr:r.hr||'',max:r.max||'',g:r.g?clone(r.g):null,iv:r.iv?clone(r.iv):r.g&&r.g.ivx?clone(r.g.ivx):{...IVP['3x8'],p:'3x8',r:[{v:'',h:''},{v:'',h:''},{v:'',h:''}]}};
  return {d,id:null,t:k==='iv'?'iv':'easy',dur:'',km:'',hr:'',max:'',iv:{...IVP['3x8'],p:'3x8',r:Array.from({length:3},()=>({v:'',h:''}))}}}
function pRun(){const f=UI.page,R=f.r,iv=R.t==='iv',T=TR(),sec=clockSec(R.dur),km=pnum(R.km),pace=sec&&km?sec/km:0,hr=+R.hr||0;
  let h=`<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>${R.id?'Lauf ändern':'Lauf eintragen'}</h2><button type="button" class="r txtbtn pri" data-a="runsave">Sichern</button></div>
  ${gTop(R,sec,km)}
  <div class="seg">${[['easy','Locker / Lang'],['iv','Intervalle']].map(([k,t])=>`<button type="button" class="${R.t===k?'on':''}" data-a="rtype" data-v="${k}">${t}</button>`).join('')}</div>
  ${gRunCard(R)}
  <div class="card glass stack" style="gap:12px"><div class="fgroup"><label class="label" for="rn-d">Datum</label><input class="tinput" type="date" id="rn-d" data-rf="d" value="${esc(R.d)}" max="${today()}"></div>
    <div class="tfgrid"><div class="fgroup"><label class="label" for="rn-dur">Dauer${iv?' gesamt':''}</label><input class="tinput num" id="rn-dur" data-rf="dur" value="${esc(R.dur)}" placeholder="h:mm:ss" inputmode="numeric" autocomplete="off"></div>
    <div class="fgroup"><label class="label" for="rn-km">Distanz${iv?' gesamt':''} (km)</label><input class="tinput num" id="rn-km" data-rf="km" value="${esc(R.km)}" placeholder="0,0" inputmode="decimal" autocomplete="off"></div>
    <div class="fgroup"><label class="label" for="rn-hr">Ø-Puls</label><input class="tinput num" id="rn-hr" data-rf="hr" value="${esc(R.hr)}" placeholder="–" inputmode="numeric" autocomplete="off"></div>
    <div class="fgroup"><label class="label" for="rn-mx">Max-Puls</label><input class="tinput num" id="rn-mx" data-rf="max" value="${esc(R.max)}" placeholder="–" inputmode="numeric" autocomplete="off"></div></div>
    <div class="tpace"><b class="num" id="rn-pace">${pace?hmsx(pace):'–'}</b><span class="hint">min/km${iv?' inkl. Ein- und Auslaufen':''}</span><span style="flex:1"></span>${iv?'':`<span id="rn-hrok" class="pill" style="color:${hr?(hr<T.hr?'var(--ok-t)':'var(--amber)'):'var(--muted)'}">${hr?(hr<T.hr?'Puls unter '+T.hr:'Puls über '+T.hr):'Puls unter '+T.hr+'?'}</span>`}</div>
    <span class="hint">Die Dauer kannst du ohne Doppelpunkt tippen: 10130 wird 1:01:30.</span></div>`;
  if(iv){const P=R.iv,dist=P.u==='m';
    h+=`<div class="card glass stack" style="gap:12px"><span class="label">Was bist du gelaufen?</span>
    <div class="tivp">${Object.keys(IVP).map(k=>`<button type="button" class="${P.p===k?'on':''}" data-a="ivp" data-v="${k}">${ivName(IVP[k])}</button>`).join('')}<button type="button" class="${P.p==='own'?'on':''}" data-a="ivp" data-v="own">Eigene</button></div>
    ${P.p==='own'?`<div class="tivcus"><label class="tmini"><input data-io="n" value="${esc(P.n)}" inputmode="numeric" aria-label="Anzahl"><span>×</span></label><label class="tmini"><input data-io="len" value="${esc(P.len)}" inputmode="numeric" aria-label="Länge"><span>${esc(P.u)}</span></label>
      <div class="seg"><button type="button" class="${P.u==='min'?'on':''}" data-a="ivu" data-v="min">min</button><button type="button" class="${P.u==='m'?'on':''}" data-a="ivu" data-v="m">m</button></div></div>
      <label class="tmini wide"><input data-io="pz" value="${esc(P.pz||'')}" placeholder="z. B. 2 min traben" aria-label="Pause dazwischen"><span>Pause</span></label>`:`<span class="hint">Dazwischen: ${esc(P.pz||'')}</span>`}
    <div class="tivrow hd"><span>Intervall</span><span>${dist?'Zeit':'Pace'}</span><span>Ø-Puls</span></div>
    <div class="tivz" id="iv-z">${P.r.map((v,i)=>ivZeile(P,i)).join('')}</div>
    <span class="hint">Die Werte stehen in den Runden deiner Uhr. Ein Tempolauf ist „Eigene“ mit 1 × 20 min.</span></div>`}
  if(R.id)h+=`<button type="button" class="btn" data-a="copyrun" data-d="${esc(f.od)}" data-id="${esc(R.id)}">${ICO.copy}Für Claude kopieren</button><button type="button" class="btn danger" data-a="rundel" data-d="${esc(f.od)}" data-id="${esc(R.id)}">Lauf löschen</button>`;
  return h}
const ivText=(P,i)=>`${i+1}. · ${esc(P.len)} ${esc(P.u)}`,ivPs=(P,i)=>{const ps=P.u==='m'&&P.r[i].v?ivPace(P,fmtClock(P.r[i].v)):0;return ps?'= '+msx(ps)+' /km':''};
function ivZeile(P,i){const v=P.r[i],dist=P.u==='m';return `<div class="tivrow"><span class="lb"><b>${ivText(P,i)}</b>${dist?`<small id="ivp-${i}">${ivPs(P,i)}</small>`:''}</span>
      <label class="tmini"><input data-iv="${i}" data-f="v" value="${esc(v.v)}" placeholder="m:ss" inputmode="numeric" aria-label="${dist?'Zeit':'Pace'} Intervall ${i+1}"><span>${dist?'min':'/km'}</span></label>
      <label class="tmini"><input data-iv="${i}" data-f="h" value="${esc(v.h)}" placeholder="–" inputmode="numeric" aria-label="Ø-Puls Intervall ${i+1}"><span>bpm</span></label></div>`}
// Anzahl oder Länge geändert: nur die Zeilen anpassen. Ein neues Zeichnen der Seite schluckte den Tipp auf „Sichern“ oder das nächste Feld
function ivNeu(P){const z=$('#iv-z');if(!z)return;while(z.children.length>P.r.length)z.lastElementChild.remove();
  [...z.children].forEach((r,i)=>{r.querySelector('.lb b').innerHTML=ivText(P,i);const s=r.querySelector('.lb small');if(s)s.textContent=ivPs(P,i)});
  for(let i=z.children.length;i<P.r.length;i++)z.insertAdjacentHTML('beforeend',ivZeile(P,i))}
function runSave(){const f=UI.page,R=f.r;const dur=clockSec(fmtClock(R.dur)),km=Math.max(0,pnum(R.km)||0);
  if(!dur&&!km){toast('Trag mindestens Dauer oder Distanz ein.');return}
  if(!R.d||R.d>today()){toast('Bitte ein Datum bis heute wählen.');return}
  const run={id:R.id||'r-'+newId(),t:R.t,dur:dur||0,km:km||0,hr:clampI(R.hr,0,250,0),max:clampI(R.max,0,250,0)};if(R.g)run.g=R.g;
  if(R.t==='iv'){const P=R.iv;run.iv={p:P.p,n:clampI(P.n,1,30,1),len:clampI(P.len,1,50000,1),u:P.u==='m'?'m':'min',pz:String(P.pz||'').slice(0,40),r:P.r.slice(0,30).map(x=>({v:fmtClock(x.v),h:clampI(x.h,0,250,0)}))}}
  if(f.od&&f.od!==R.d){const o=dayGet(f.od);if(o&&Array.isArray(o.run)){o.run=o.run.filter(x=>x.id!==run.id);if(!o.run.length)delete o.run;touch(mkey(f.od))}}
  const e=dayEnsure(R.d);if(!Array.isArray(e.run))e.run=[];const k=e.run.findIndex(x=>x.id===run.id);if(k>=0)e.run[k]=run;else e.run.push(run);
  const hb=R.id?null:tickHabit(R.d,'run');touch(mkey(R.d));back();toast(R.id?'Lauf geändert':hb?`Lauf gespeichert · „${hb.name}“ abgehakt`:'Lauf gespeichert')}
function gTomb(e,id,on){const L=(Array.isArray(e.gdel)?e.gdel:[]).map(String).filter(x=>x!==String(id));if(on)L.push(String(id));if(L.length)e.gdel=L.slice(-60);else delete e.gdel}
function runDel(d,id){const e=dayGet(d);if(!e||!Array.isArray(e.run))return;const i=e.run.findIndex(x=>x.id===id);if(i<0)return;const [r]=e.run.splice(i,1);if(!e.run.length)delete e.run;if(r.g)gTomb(e,r.g.id,true);touch(mkey(d));
  if(UI.page&&UI.page.t==='run')back();else render();
  toast('Lauf gelöscht',()=>{const e2=dayEnsure(d);if(!Array.isArray(e2.run))e2.run=[];e2.run.splice(Math.min(i,e2.run.length),0,r);if(r.g)gTomb(e2,r.g.id,false);touch(mkey(d));render()})}
function gaHide(d,id){const e=dayGet(d);if(!e||!Array.isArray(e.ga))return;const i=e.ga.findIndex(x=>x&&String(x.id)===String(id));if(i<0)return;const [x]=e.ga.splice(i,1);if(!e.ga.length)delete e.ga;gTomb(e,id,true);touch(mkey(d));render();
  toast(gaName(x)+' ausgeblendet',()=>{const e2=dayEnsure(d);if(!Array.isArray(e2.ga))e2.ga=[];e2.ga.splice(Math.min(i,e2.ga.length),0,x);gTomb(e2,id,false);touch(mkey(d));render()})}
function pRuns(){const T=TR(),t=today(),tw=weekStart(t),all=allSess('run');
  let h=`<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>Laufen</h2><button type="button" class="r txtbtn pri" data-a="runnew" data-d="${t}" data-k="easy">Eintragen</button></div>`;
  if(!all.length)return h+`<div class="card glass empty">${ICO.run}<b>Noch keine Läufe</b><span class="muted">Hier siehst du, wie sich deine Pace bei gleichem Puls entwickelt.</span></div>`;
  // Pace bei Puls unter Grenze: Wochenmittel (nach km gewichtet), 8 Wochen
  const W=[];for(let k=7;k>=0;k--){const ws=addDays(tw,-7*k);let s=0,m=0;for(const {d,s:r} of all)if(d>=ws&&d<=addDays(ws,6)&&r.t==='easy'&&r.hr&&r.hr<T.hr&&r.km>0&&r.dur>0){s+=r.dur;m+=r.km}W.push({ws,p:m?s/m:null,km:0})}
  const P=W.filter(x=>x.p);
  if(P.length){const mx=Math.max(...P.map(x=>x.p)),mn=Math.min(...P.map(x=>x.p)),pts=W.map((x,i)=>x.p?[12+i*(296/7),mx===mn?60:12+(x.p-mn)/(mx-mn)*86]:null).filter(Boolean);
    const diff=P.length>1?Math.round(P[0].p-P[P.length-1].p):0;
    h+=`<div class="card glass stack" style="gap:8px"><span class="label">Pace bei Puls unter ${T.hr} · 8 Wochen</span><span class="tbig num">${hmsx(P[P.length-1].p)} <small>min/km</small></span>
      ${pts.length>1?`<svg class="tchart" viewBox="0 0 320 112"><polyline fill="none" style="stroke:${TCOL.b}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p=>p.map(q=>q.toFixed(1)).join(',')).join(' ')}"/>${pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" style="fill:${TCOL.b}"/>`).join('')}</svg>`:''}
      <span class="hint"${diff>0?' style="color:var(--ok-t)"':''}>${P.length<2?'Ab zwei Wochen mit lockeren Läufen siehst du hier den Verlauf.':diff>0?`Bei gleichem Puls ${diff} s/km schneller als in KW ${kw(P[0].ws)} – deine Grundlagenausdauer wächst.`:diff<0?`Gerade ${-diff} s/km langsamer als in KW ${kw(P[0].ws)}. Schlaf, Hitze und Müdigkeit spielen mit rein.`:'Pace stabil.'}</span>${pts.length>1?'<span class="hint">Je höher die Linie, desto schneller.</span>':''}</div>`}
  else h+=`<div class="card glass stack" style="gap:6px"><span class="label">Pace bei Puls unter ${T.hr}</span><span class="hint">Trag bei lockeren Läufen den Ø-Puls ein. Läufe unter ${T.hr} zählen hier.</span></div>`;
  // Kilometer pro Woche mit KW
  const KM=[];for(let k=7;k>=0;k--){const ws=addDays(tw,-7*k);let s=0;for(const {d,s:r} of all)if(d>=ws&&d<=addDays(ws,6))s+=+r.km||0;KM.push({ws,v:Math.round(s*10)/10})}const kmx=Math.max(10,...KM.map(x=>x.v));
  h+=`<div class="card glass stack" style="gap:8px"><span class="label">Kilometer pro Woche</span><div class="pbars tkm">${KM.map((x,i)=>`<div class="pbcol"><b class="num">${x.v?fk(x.v):'–'}</b><div class="pbt"><i style="height:${x.v/kmx*100}%${i===7?';opacity:.6':''}"></i></div><small>KW ${kw(x.ws)}</small></div>`).join('')}</div></div>`;
  // Intervalle: Verlauf für die zuletzt gelaufene Form
  const ivs=all.filter(x=>x.s.t==='iv'&&x.s.iv);
  if(ivs.length){const key=r=>ivName(r.iv),k0=key(ivs[0].s),same=ivs.filter(x=>key(x.s)===k0).slice(0,6);
    const avg=r=>{const L=r.iv.r.filter(x=>x.v),p=L.map(x=>ivPace(r.iv,x.v)).filter(Boolean),hh=r.iv.r.map(x=>+x.h).filter(Boolean);return {p:p.length?p.reduce((a,b)=>a+b,0)/p.length:0,h:hh.length?Math.round(hh.reduce((a,b)=>a+b,0)/hh.length):0,last:hh.length?hh[hh.length-1]:0}};
    h+=`<div class="card glass stack" style="gap:8px"><span class="label">Intervalle ${esc(k0)}</span>${same.map(x=>{const a=avg(x.s);return `<div class="row between tlh"><span>${fmtShort(x.d)}</span><span class="num">${a.p?msx(a.p)+' /km':'–'} · Ø ${a.h||'–'}${a.last?' · letztes '+a.last:''}</span></div>`}).join('')}
      ${same.length>1?(()=>{const a=avg(same[0].s),b=avg(same[same.length-1].s);return a.h&&b.h&&a.p&&b.p?`<span class="hint">Ø-Puls ${b.h} → ${a.h} bei ${msx(b.p)} → ${msx(a.p)} /km. ${a.h<b.h&&a.p<=b.p+3?'Gleiche Arbeit, weniger Puls – du wirst fitter.':''}</span>`:''})():''}</div>`}
  h+=`<section class="sec"><div class="sec-h"><h2>Letzte Läufe</h2>${all.length>12?`<button type="button" class="link quiet" data-a="thist" data-v="run">Alle ${all.length}${ICO.right}</button>`:''}</div><div class="list">${all.slice(0,12).map(({d,s:r})=>runRow(d,r)).join('')}</div></section>`;
  return h}

