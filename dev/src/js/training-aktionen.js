/* ---------- Bottom-Sheet ---------- */
// laufendes Training verwerfen, mit „Rückgängig“
function wVerwerfen(){const W=UI.w;wClear();UI.page=null;UI.stack=[];render('enter');window.scrollTo(0,0);toast('Training verworfen',()=>{if(UI.w)return;UI.w=W;wPersist();wakeOn();render()})}
function sheet(h){const el=$('#sheet');if(!el)return;el.innerHTML=h?`<div class="tovl" data-a="shclose"><div class="tsheet" role="dialog" aria-modal="true"><div class="grab"></div>${h}</div></div>`:'';if(h)decorateHaptics(el);else if(pendingRender)setTimeout(nachholen,0)}
// läuft schon etwas (Sätze, Aufwärmen, Notiz, selbst ausgesuchte Übungen)? Dann dorthin statt neu zu beginnen
function wBelegt(day,d){const W=UI.w;if(!W||W.edit||!((W.day===day&&W.d===d)||W.wt.length||(wFrei(W)&&W.it.length)||W.it.some(x=>x.k==='ex'?x.sets.some(s=>s.done)||noteTxt(x.nq,x.nt):emBegun(x))))return false;
  toast('Es läuft schon ein Training.');wAuf();return true}
/* Blatt von unten herunterwischen: am Kopf immer, sonst wenn es ganz oben steht oder nichts zu scrollen hat. Die Seite dahinter bleibt stehen. */
let BLZ=null; // {o Schleier, s Blatt, x,y, dy, L letzte Punkte, an wird gezogen, frei Finger gehört dem Scrollen}
function sheetZu(y,v){const o=$('#sheet>.tovl'),s=o&&o.firstElementChild;if(!s||o.dataset.zu)return;if(RM()||!s.animate){sheet('');return}
  o.dataset.zu=1;const h=s.offsetHeight,ms=Math.round(Math.max(140,Math.min(240,(h-(y||0))/Math.max(1.8,v||0)*.7)));
  s.animate([{transform:`translateY(${y||0}px)`},{transform:`translateY(${h+20}px)`}],{duration:ms,easing:y?'cubic-bezier(.3,.6,.6,1)':'cubic-bezier(.5,0,.75,.6)',fill:'forwards'});
  o.animate([{backgroundColor:getComputedStyle(o).backgroundColor},{backgroundColor:'rgba(6,12,9,0)'}],{duration:ms,fill:'forwards'});setTimeout(()=>{if(o.isConnected)sheet('')},ms)}
{const el=$('#sheet');
el.addEventListener('touchstart',e=>{BLZ=null;const o=e.target.closest('.tovl'),s=o&&o.firstElementChild,t=e.touches[0];if(!s||o.dataset.zu||e.touches.length>1)return;
  const in_=s.contains(e.target),lang=s.scrollHeight>s.clientHeight+1;
  BLZ={o,s,x:t.clientX,y:t.clientY,dy:0,L:[],an:false,lang,in_,frei:!!e.target.closest('textarea,select,input:not([type=checkbox])'),kopf:t.clientY-s.getBoundingClientRect().top<72}},{passive:true});
el.addEventListener('touchmove',e=>{const B=BLZ;if(!B||B.frei)return;const t=e.touches[0],dx=t.clientX-B.x,dy=t.clientY-B.y,halt=()=>{if(e.cancelable)e.preventDefault()};
  if(!B.in_){halt();return}
  if(!B.an){if(Math.abs(dx)>Math.max(4,Math.abs(dy))){B.frei=true;return}
    if(B.lang&&(dy<0||!(B.kopf||B.s.scrollTop<=0))){B.frei=true;return}
    halt();if(dy<4)return;B.an=true;B.y+=4;B.s.style.animation='none';B.s.style.willChange='transform'}
  halt();B.dy=Math.max(0,t.clientY-B.y);B.L.push([e.timeStamp,t.clientY]);if(B.L.length>6)B.L.shift();
  B.s.style.transform=`translateY(${B.dy.toFixed(1)}px)`;B.o.style.background=`rgba(6,12,9,${(.5*Math.max(0,1-B.dy/B.s.offsetHeight)).toFixed(3)})`},{passive:false});
const los=e=>{const B=BLZ;BLZ=null;if(!B||!B.an)return;swallowUntil=Date.now()+350;
  const L=B.L,a=L[0],z=L[L.length-1],v=L.length>1?(z[1]-a[1])/Math.max(8,z[0]-a[0]):0,y=B.dy;
  if(e.type!=='touchcancel'&&(y>Math.min(120,B.s.offsetHeight*.35)||(y>24&&v>.4))&&v>-.2){haptic();sheetZu(y,v);return}
  B.s.style.transform=B.s.style.willChange=B.o.style.background='';if(!RM()&&B.s.animate)B.s.animate([{transform:`translateY(${y}px)`},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.9,.25,1)'})};
el.addEventListener('touchend',los);el.addEventListener('touchcancel',los)}

/* ---------- Training: Aktionen ---------- */
Object.assign(PAGES,{work:pWork,wdone:pWDone,wsum:pWSum,exl:pExl,exd:pExd,pick:pPick,cex:pCex,days:pDays,dayed:pDayEd,blk:pBlk,plan:pPlan,tset:pTSet,run:pRun,runs:pRuns,thist:pTHist});
const curW=el=>UI.w&&UI.w.it[+el.dataset.i];
// Neu zeichnen, ohne dass der angetippte Knopf unter dem Finger wegrutscht (ein Satz mehr oder weniger verschiebt alles darunter)
function wStill(el,fn){const s=`.wrap [data-a="${el.dataset.a}"][data-i="${el.dataset.i}"]`,y=el.getBoundingClientRect().top;fn();const n=document.querySelector(s);if(n)window.scrollBy(0,n.getBoundingClientRect().top-y)}
Object.assign(ACT,{
  shclose:(el,e)=>{if(!e||e.target===el)sheetZu()},
  tsetup:el=>{const tp=TPLS.find(x=>x.id===el.dataset.v);if(!tp)return;const old=S.training;S.training=normTraining({...(old||{}),days:tplDays(tp),weeks:old?old.weeks:{}});touch('state');UI.page=null;UI.stack=[];render('enter');window.scrollTo(0,0);
    toast(tp.days.length?`${tp.n} übernommen – alles ist änderbar`:'Leg jetzt deine Tage an',old?()=>{S.training=old;touch('state');render()}:null);if(!tp.days.length)go({t:'days'})},
  tresetup:el=>{if(!el.classList.contains('arm')){el.classList.add('arm','danger');el.textContent='Ersetzt deine Tage. Nochmal tippen';return}
    sheet(`<h3>Vorlage wählen</h3><span class="hint">Deine bisherigen Trainingstage werden ersetzt. Erledigte Trainings und Läufe bleiben.</span>${TPLS.map(t=>`<button type="button" class="tpl-big" data-a="tsetup2" data-v="${t.id}"><b>${esc(t.n)}</b><span>${esc(t.d)}</span></button>`).join('')}`)},
  tsetup2:el=>{sheet('');ACT.tsetup(el)},
  thist:el=>go({t:'thist',f:el.dataset.v||''}),
  thistf:el=>{UI.page.f=el.dataset.v;UI.page.n=0;render()},
  thistn:()=>{UI.page.n=(UI.page.n||0)+12;render()},
  tsel:el=>{UI.tsel=el.dataset.d===today()?null:el.dataset.d;render()},
  tweek:el=>{UI.tsel=addDays(UI.tsel||today(),7*+el.dataset.dir);if(UI.tsel===today())UI.tsel=null;render();slideIn(+el.dataset.dir,false)},
  tset:()=>go({t:'tset'}),
  tdays:()=>go({t:'days'}),
  texl:()=>go({t:'exl'}),
  truns:()=>go({t:'runs'}),
  tplan:el=>go({t:'plan',ws:el.dataset.ws||weekStart(today())}),
  tplancopy:el=>{const ws=el.dataset.ws,pv=wkOf(addDays(ws,-7));if(!pv){toast('Die Vorwoche ist nicht geplant.');return}const old=wkOf(ws)?clone(wkOf(ws)):null;TR().weeks[ws]=clone(pv);touch('state');render();
    toast('Wie Vorwoche übernommen',()=>{if(old)TR().weeks[ws]=old;else delete TR().weeks[ws];touch('state');render()})},
  pws:el=>{UI.page.ws=el.dataset.v;render()},
  pclear:()=>{const ws=UI.page.ws,old=wkOf(ws);if(!old)return;const c=clone(old);old.d={};touch('state');render();toast('Woche geleert',()=>{TR().weeks[ws]=c;touch('state');render()})},
  pshift:el=>{const w=wkEnsure(UI.page.ws),i=el.dataset.i,o=['','F','S','N'],n=o[(o.indexOf(w.s[i]||'')+1)%4];if(n)w.s[i]=n;else delete w.s[i];touch('state',600);render()},
  pdel:el=>{const w=wkEnsure(UI.page.ws),i=el.dataset.i,id=planDay(UI.page.ws,+i)[+el.dataset.j],a=(w.d[i]||[]).slice(),k=a.indexOf(id);if(k<0)return;a.splice(k,1);if(a.length)w.d[i]=a;else delete w.d[i];touch('state',600);render()},
  padd:el=>{const i=+el.dataset.i,T=TR(),d=addDays(UI.page.ws,i);
    sheet(`<h3>${DL[i]}, ${pdate(d).getDate()}. ${MS[pdate(d).getMonth()]}</h3>${T.days.map(D=>`<button type="button" class="opt" data-a="paddk" data-i="${i}" data-k="${esc(D.id)}"><span class="tdot" style="--c:${TCOL[D.col]}"></span><span class="tx"><b>${esc(D.name)}</b><small>${D.blocks.length} Übungen · ca. ${dayMin(D)} min</small></span></button>`).join('')}
      ${Object.entries(RUNK).map(([k,v])=>`<button type="button" class="opt" data-a="paddk" data-i="${i}" data-k="${k}"><span class="tdot" style="--c:${TCOL[v.col]}"></span><span class="tx"><b>${v.n}</b><small>${k==='@I'?'z. B. 4 × 4 min oder 3 × 8 min':'Puls unter '+T.hr}</small></span></button>`).join('')}
      ${T.days.length?'':'<span class="hint">Leg zuerst unter „Trainingstage“ deine Tage an.</span>'}`)},
  paddk:el=>{const w=wkEnsure(UI.page.ws),i=el.dataset.i,a=(w.d[i]||[]).slice();if(a.length>=4){toast('Höchstens 4 Einheiten pro Tag.');return}a.push(el.dataset.k);w.d[i]=a;touch('state',600);sheet('');render()},
  // ein Training, in dem noch nichts passiert ist, weicht einem anderen
  wstart:el=>{const d=el.dataset.d||today();if(!wBelegt(el.dataset.day,d))wStart(el.dataset.day,d)},
  wfrei:el=>{const d=el.dataset.d||today();sheet('');if(!wBelegt('',d))wStartFrei(d)},
  wfree:el=>{const d=el.dataset.d||today(),T=TR();if(wBelegt(null,d))return;
    sheet(`<h3>Welches Training?</h3><button type="button" class="opt" data-a="wfrei" data-d="${d}"><span class="tdot frei"></span><span class="tx"><b>Freies Training</b><small>Eine Übung nach der anderen aussuchen</small></span></button>${T.days.map(D=>`<button type="button" class="opt" data-a="wfree2" data-day="${esc(D.id)}" data-d="${d}"><span class="tdot" style="--c:${TCOL[D.col]}"></span><span class="tx"><b>${esc(D.name)}</b><small>${D.blocks.length} Übungen · ca. ${dayMin(D)} min</small></span></button>`).join('')}`)},
  wfree2:el=>{sheet('');ACT.wstart(el)},
  wresume:()=>{wRestore();if(UI.w){acUnlock();wakeOn();wAuf()}},
  wmin:()=>wAb(0),
  wbis:()=>{const W=UI.w;if(!W)return;if(W.bj)delete W.bj;else W.bj=1;wPersist();render()},
  wlend:()=>{const s=UI.page&&UI.page.t==='wdone';fenZu(true);if(s)wSave();else ACT.wfinish()},
  wlweg:()=>{fenZu(true);wVerwerfen()},
  wview:el=>go({t:'wsum',d:el.dataset.d,id:el.dataset.id}),
  wedit:el=>{if(UI.w&&!UI.w.edit){toast('Beende zuerst das laufende Training.');return}wEdit(el.dataset.d,el.dataset.id)},
  wdel:el=>{const d=el.dataset.d,id=el.dataset.id,e=dayGet(d);if(!e||!Array.isArray(e.tr))return;
    if(el.classList.contains('btn')&&!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Wirklich löschen?';return}
    const i=e.tr.findIndex(s=>s.id===id);if(i<0)return;const [s]=e.tr.splice(i,1);if(!e.tr.length)delete e.tr;touch(mkey(d));if(UI.w&&UI.w.edit===id)wClear();
    if(UI.page&&UI.page.t==='work'){UI.page=null;UI.stack=[];render('enter')}else render();
    toast('Training gelöscht',()=>{const e2=dayEnsure(d);if(!Array.isArray(e2.tr))e2.tr=[];e2.tr.splice(Math.min(i,e2.tr.length),0,s);touch(mkey(d));render()})},
  wcancel:el=>{if(UI.w&&UI.w.edit){wClear();back();return}
    if(UI.w&&UI.w.it.some(x=>x.k==='ex'?x.sets.some(s=>s.done):x.ok.some(Boolean))&&!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Wirklich verwerfen?';return}
    wVerwerfen()},
  wfinish:()=>{if(!UI.w)return;if(!UI.w.it.some(x=>x.k==='ex'?x.sets.some(wDone):x.ok.some(Boolean))){toast('Hake mindestens einen Satz ab.');return}UI.rest=null;restbar();if(UI.w.feel==null||UI.w.feelAuto){const f=feelFromRir(UI.w);if(f!=null){UI.w.feel=f;UI.w.feelAuto=true}else if(UI.w.feelAuto){UI.w.feel=null;UI.w.feelAuto=false}}wPersist();go({t:'wdone'})},
  wfeel:el=>{UI.w.feel=UI.w.feel===+el.dataset.v?null:+el.dataset.v;UI.w.feelAuto=false;wPersist();render()},
  wrir:el=>{const x=curW(el);if(!x)return;const s=x.sets[+el.dataset.j];if(!s||!s.done)return;const v=+el.dataset.v;s.q=s.q===v?null:v;wPersist();render()},
  wsave:()=>{wSave()},
  wset:el=>{const x=curW(el);if(!x)return;const s=x.sets[+el.dataset.j];if(!s)return;s.done=!s.done;if(s.done&&!UI.w.edit&&!UI.w.lt){s.t=Math.max(0,Math.round((NOW()-UI.w.st)/1000));delete UI.w.bj}if(s.done&&!s.w){if(s.q==null){const j=+el.dataset.j,pv=x.sets.slice(0,j).reverse().find(t=>t.done&&t.q!=null),ls=x.last&&!x.sw?(x.last[wNo(x,j)]||x.last[x.last.length-1]):null,q0=pv?pv.q:ls&&ls.q!=null?ls.q:null;if(q0!=null)s.q=q0}}else{delete s.q;if(!s.done)delete s.t}wFs(UI.w);if(s.done&&!UI.w.edit){acUnlock();wakeOn()}
    const rs=s.done&&!UI.w.edit&&!UI.w.lt?wRestAfter(UI.w,+el.dataset.i,s):0;if(rs>0)UI.rest={end:NOW()+rs*1000,total:rs};else if(!s.done||ssRun(UI.w.it,+el.dataset.i))UI.rest=null;wPersist();render()},
  wwarm:el=>{const x=curW(el);if(!x)return;const s=x.sets[+el.dataset.j];if(!s)return;
    if(s.w){delete s.w}else{s.w=1;delete s.q;if(!(UI.w.wt||(UI.w.wt=[])).includes('sets'))UI.w.wt.push('sets')}wFs(UI.w);wPersist();render()},
  waddwu:el=>{const x=curW(el);if(!x)return;const D=EXD(x.e),f=x.sets.find(s=>!s.w),st=D.i||2.5,k=f&&+f.k>0?Math.max(st,Math.round(f.k*.5/st)*st):null;
    x.sets.splice(x.sets.filter(s=>s.w).length,0,{k:D.t==='time'?0:k,r:D.t==='time'?20:8,done:false,w:1});if(!(UI.w.wt||(UI.w.wt=[])).includes('sets'))UI.w.wt.push('sets');sheet('');wPersist();render()},
  wwu:el=>{const W=UI.w;if(!W)return;const t=W.wt||(W.wt=[]),k=el.dataset.k,i=t.indexOf(k);if(i>=0)t.splice(i,1);else t.push(k);wPersist();render()},
  wnote:el=>{const i=+el.dataset.i;UI.wno=UI.wno===i?null:i;render();if(UI.wno===i){const f=document.querySelector('[data-wn]');noteFit(f);if(f&&!noteTxt(UI.w.it[i].nq,UI.w.it[i].nt))try{f.focus({preventScroll:true})}catch(e){}}},
  wnq:el=>{const x=curW(el);if(!x)return;const k=+el.dataset.k,q=x.nq||(x.nq=[]),j=q.indexOf(k);if(j>=0)q.splice(j,1);else q.push(k);q.sort((a,b)=>a-b);wPersist();render()},
  waddset:el=>{const x=curW(el);if(!x)return;const l=x.sets[x.sets.length-1];x.sets.push({k:l?l.k:null,r:l?l.r:x.lo,done:false});wPersist();wStill(el,render)},
  // weg kommt der letzte Arbeitssatz, einer bleibt immer
  wdelset:el=>{const W=UI.w,x=curW(el),n=x?x.sets.filter(s=>!s.w).length:0;if(n<2)return;const j=x.sets.map(s=>!s.w).lastIndexOf(true),fs=W.fs,[s]=x.sets.splice(j,1);wFs(W);wPersist();wStill(el,render);
    toast(`Satz ${n} entfernt`,()=>{if(UI.w!==W||!W.it.includes(x))return;x.sets.splice(Math.min(j,x.sets.length),0,s);W.fs=fs;wPersist();render()})},
  restp:()=>{if(UI.rest){UI.rest.end+=10000;UI.rest.total+=10}wPersist();restbar()},
  restm:()=>{if(UI.rest)UI.rest.end-=10000;wPersist();restbar()},
  restskip:()=>{UI.rest=null;wPersist();restbar()},
  wemgo:el=>{const x=curW(el);if(!x)return;if(x.run){x.left=Math.max(1,Math.ceil((x.end-NOW())/1000));x.run=false}else{x.end=NOW()+(x.left??x.v)*1000;x.left=null;x.run=true}wFs(UI.w);wPersist();render()},
  wemreset:el=>{const x=curW(el);if(!x)return;x.r=0;x.ok=Array(x.n).fill(false);x.run=false;x.left=null;wFs(UI.w);wPersist();render()},
  wemdot:el=>{const x=curW(el);if(!x)return;const k=+el.dataset.k;x.ok[k]=!x.ok[k];if(x.ok[k]&&!UI.w.edit){UI.w.la=NOW();delete UI.w.bj}if(x.ok[k]&&k>=x.r&&!x.run)x.r=Math.min(x.n,k+1);wFs(UI.w);wPersist();render()},
  wemset:el=>{const i=+el.dataset.i,x=UI.w.it[i],b=UI.w.edit?null:blockOf(UI.w.day,x.b);go({t:'blk',day:b?UI.w.day:null,i:b?TDAY(UI.w.day).blocks.indexOf(b):null,wi:i,b:clone(b||{k:'emom',id:x.b,v:x.v,n:x.n,it:x.its,note:x.note})})},
  waddex:()=>go({t:'pick',m:'wadd',q:'',mu:''}),
  // ⋯ auf einer Übung: Supersatz verbinden/trennen, Übung entfernen
  wmore:el=>{const W=UI.w,i=+el.dataset.i,x=W&&W.it[i];if(!x)return;UI.ssPerm=false;const r=ssRun(W.it,i),ex=x.k==='ex';
    const C=ex&&!r?W.it.map((y,j)=>({y,j})).filter(({y,j})=>j!==i&&y.k==='ex'&&!ssRun(W.it,j)):[],inPlan=ex&&!!blockOf(W.day,x.b);
    sheet(`<h3>${esc(ex?EXD(x.e).n:x.kx?x.kx.n:'EMOM')}</h3>
      ${x.kx?`<button type="button" class="opt" data-a="kxd" data-id="${esc(x.kx.id)}"><span class="tx"><b>Verlauf</b><small>Gewicht und Runden der letzten Einheiten</small></span>${ICO.right}</button>${x.n>1&&!x.ok[x.n-1]?`<button type="button" class="opt" data-a="kxminus" data-i="${i}"><span class="tx"><b>Letzte Runde entfernen</b></span>${ICO.minus}</button>`:''}`:''}
      ${ex?`<button type="button" class="opt" data-a="waddwu" data-i="${i}"><span class="tx"><b>Aufwärmsatz davor</b><small>Zählt nicht zu deinen Arbeitssätzen</small></span>${ICO.plus}</button>`:''}
      ${r?`<button type="button" class="opt" data-a="wssoff" data-i="${i}"><span class="tx"><b>Supersatz trennen</b><small>${esc(r.map(j=>EXD(W.it[j].e).n).join(' + '))} wieder einzeln, jede mit eigener Pause</small></span>${ICO.right}</button>`:''}
      ${C.length?`<span class="label">Als Supersatz verbinden mit</span>${C.map(({y,j})=>`<button type="button" class="opt" data-a="wsson" data-i="${i}" data-j="${j}"><span class="tx"><b>${esc(EXD(y.e).n)}</b><small>${Math.abs(j-i)===1?(j>i?'nächste Übung':'vorige Übung'):'wird direkt daneben gestellt'}</small></span>${ICO.right}</button>`).join('')}`:''}
      ${(r||C.length)&&inPlan?`<div class="row between"><span>Auch im Trainingstag speichern</span><button type="button" class="switch" data-a="ssperm" role="switch" aria-checked="false" aria-label="Auch im Trainingstag speichern"></button></div>`:''}
      ${r||C.length?'<span class="hint">Supersatz: abwechselnd je ein Satz, die Pause startet erst, wenn beide Übungen dran waren.</span>':''}
      <button type="button" class="btn danger" data-a="wdelex" data-i="${i}">${W.edit?'Aus diesem Training entfernen':(x.kx?'Komplex':x.k==='emom'?'EMOM':'Übung')+(wFrei(W)?' entfernen':' für heute entfernen')}</button>`)},
  ssperm:el=>{UI.ssPerm=!UI.ssPerm;el.classList.toggle('on',UI.ssPerm);el.setAttribute('aria-checked',UI.ssPerm)},
  wsson:el=>{const W=UI.w,i=+el.dataset.i,j=+el.dataset.j;if(!W||!W.it[i]||!W.it[j])return;const a=Math.min(i,j),b=Math.max(i,j),id='ss-'+newId();
    const [y]=W.it.splice(b,1);W.it.splice(a+1,0,y);W.it[a].ss=id;W.it[a+1].ss=id;ssClean(W.it);UI.wno=null;
    const pl=UI.ssPerm&&ssPlan(W,[W.it[a],W.it[a+1]],id);sheet('');wPersist();render();
    toast(`Supersatz: ${EXD(W.it[a].e).n} + ${EXD(W.it[a+1].e).n}${pl?' · auch im Trainingstag':''}`)},
  wssoff:el=>{const W=UI.w,i=+el.dataset.i,r=W&&ssRun(W.it,i);if(!r)return;const X=r.map(j=>W.it[j]);
    const pl=UI.ssPerm&&ssPlan(W,X,null);X.forEach(x=>delete x.ss);sheet('');wPersist();render();toast(pl?'Supersatz getrennt · auch im Trainingstag':'Supersatz getrennt')},
  wdelex:el=>{const W=UI.w,i=+el.dataset.i;if(!W||!W.it[i])return;const ss=W.it.map(y=>[y,y.ss]),fs=W.fs,[x]=W.it.splice(i,1);ssClean(W.it);UI.wno=null;wFs(W);sheet('');wPersist();render();
    toast(`${x.k==='ex'?EXD(x.e).n:x.kx?x.kx.n:'EMOM'} entfernt`,()=>{if(UI.w!==W)return;W.it.splice(Math.min(i,W.it.length),0,x);for(const [y,v] of ss)if(v)y.ss=v;ssClean(W.it);if(fs!=null)W.fs=fs;wPersist();render()})},
  wswap:el=>{const i=+el.dataset.i,x=UI.w.it[i],inPlan=!!blockOf(UI.w.day,x.b),D=EXD(x.orig),al=(D.al||[]).filter(id=>LIB[id]||TR().ex[id]&&!TR().ex[id].weg);UI.swapPerm=false;
    sheet(`<h3>Alternative zu ${esc(D.n)}</h3><span class="hint">Gleiches Bewegungsmuster, gleiche Muskeln.</span>
      ${al.map(id=>`<button type="button" class="opt" data-a="swapto" data-i="${i}" data-e="${esc(id)}"><span class="tx"><b>${esc(EXD(id).n)}</b><small>${esc(Object.keys(EXD(id).m||{}).join(', '))}</small></span>${ICO.right}</button>`).join('')}
      <button type="button" class="opt" data-a="swapsearch" data-i="${i}"><span class="tx"><b>Andere Übung suchen …</b></span>${ICO.right}</button>
      ${inPlan?`<div class="row between"><span>Dauerhaft im Plan ersetzen</span><button type="button" class="switch" id="swperm" data-a="swperm" role="switch" aria-checked="false" aria-label="Dauerhaft ersetzen"></button></div>`:''}
      ${x.sw?`<button type="button" class="btn" data-a="swapto" data-i="${i}" data-e="${esc(x.orig)}">Zurück zu ${esc(D.n)}</button>`:''}`)},
  swperm:el=>{UI.swapPerm=!UI.swapPerm;el.classList.toggle('on',UI.swapPerm);el.setAttribute('aria-checked',UI.swapPerm)},
  swapto:el=>{const x=curW(el);if(!x)return;swapTo(x,el.dataset.e,UI.swapPerm);sheet('');render()},
  swapsearch:el=>{const i=+el.dataset.i;sheet('');go({t:'pick',m:'swap',i,perm:UI.swapPerm,q:'',mu:''})},
  exinfo:el=>infoSheet(el.dataset.e),
  exd:el=>go({t:'exd',e:el.dataset.e}),
  tpick:el=>{const P=UI.page;go({t:'pick',m:el.dataset.m,i:el.dataset.i!=null?+el.dataset.i:null,day:P&&(P.t==='dayed'?P.id:P.day),q:'',mu:''})},
  pkemom:()=>pickEmom(),
  pkmu:el=>{UI.page.mu=el.dataset.v;render()},
  pkset:el=>pickApply(el.dataset.e),
  cexnew:()=>{const q=UI.page&&UI.page.t==='pick'?UI.page.q:'';go({t:'cex',id:null,x:{n:q||'',t:'kg',sd:0,du:0,m:{},i:2.5,tp:'',vid:''}})},
  cexedit:el=>{const D=TR().ex[el.dataset.e];if(D)go({t:'cex',id:el.dataset.e,x:{n:D.n,t:D.t,sd:D.sd,du:D.du,m:{...D.m},i:D.i,tp:(D.tp||[]).join('\n'),vid:D.vid||''}})},
  cxt:el=>{UI.page.x.t=el.dataset.v;render()},
  cxsd:()=>{UI.page.x.sd=UI.page.x.sd?0:1;render()},
  cxdu:()=>{UI.page.x.du=UI.page.x.du?0:1;render()},
  cxm:el=>{const m=UI.page.x.m,k=el.dataset.v;if(m[k])delete m[k];else m[k]=1;render()},
  cexsave:()=>{const f=UI.page,x=f.x,n=(x.n||'').trim();if(!n){toast('Gib der Übung einen Namen.');$('#cx-n')?.focus();return}
    const id=f.id||'x-'+newId();TR().ex[id]=normCustom({...x,n,tp:String(x.tp||'').split('\n').map(s=>s.trim()).filter(Boolean)},id);touch('state');back();
    if(UI.page&&UI.page.t==='pick'){UI.page.q=n;render()}toast(f.id?'Übung gesichert':`„${n}“ angelegt`)},
  cexdel:el=>{const id=UI.page.id,used=TR().days.some(D=>D.blocks.some(b=>b.e===id||(b.it||[]).some(t=>t.e===id)));
    if(used){toast('Die Übung steckt noch in einem Trainingstag. Nimm sie dort zuerst raus.');return}
    if(KX().some(K=>K.it.some(t=>t.e===id))){toast('Die Übung steckt noch in einem Komplex. Nimm sie dort zuerst raus.');return}
    if(!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Wirklich löschen?';return}
    // Steckt sie in gespeicherten Trainings, bleibt ihr Name für die Anzeige dort stehen (weg: 1), nur aus den Listen verschwindet sie
    const old=TR().ex[id],alt=exBenutzt(id);if(alt)TR().ex[id]={...old,weg:1};else delete TR().ex[id];touch('state');UI.stack=UI.stack.filter(p=>!(p.t==='exd'&&p.e===id));back();toast(alt?'Übung gelöscht. In alten Trainings bleibt sie stehen.':'Übung gelöscht',()=>{TR().ex[id]=old;touch('state');render()})},
  daynew:()=>{const T=TR();if(T.days.length>=14){toast('Höchstens 14 Trainingstage.');return}
    sheet(`<h3>Neuer Trainingstag</h3><button type="button" class="opt" data-a="daynew2" data-v=""><span class="tx"><b>Leer</b><small>Übungen selbst auswählen</small></span>${ICO.right}</button>
      ${TPLS.flatMap(t=>t.days.map((d,j)=>`<button type="button" class="opt" data-a="daynew2" data-v="${t.id}:${j}"><span class="tdot" style="--c:${TCOL[d.col]}"></span><span class="tx"><b>${esc(d.name)}</b><small>aus ${esc(t.n)} · ${d.blocks.length} Übungen</small></span>${ICO.right}</button>`)).join('')}`)},
  daynew2:el=>{sheet('');const [tid,j]=String(el.dataset.v).split(':'),tp=TPLS.find(x=>x.id===tid),T=TR(),cols=Object.keys(TCOL);
    const D=tp?tplDays({days:[tp.days[+j]]})[0]:{id:'d-'+newId(),name:'Neuer Tag',sub:'',col:cols[T.days.length%cols.length],blocks:[]};
    const N=normTraining({days:[D]}).days[0];N.blocks.forEach((b,i)=>{const z=b.k==='ex'&&!ssRun(N.blocks,i)?exStand(b.e):null;if(z&&z.ref)b.rest=z.rest});T.days.push(N);touch('state');go({t:'dayed',id:T.days[T.days.length-1].id})},
  dayed:el=>{const D=TDAY(el.dataset.id);if(D)exFrisch(D);go({t:'dayed',id:el.dataset.id})},
  daycol:el=>{const D=TDAY(UI.page.id);if(!D)return;D.col=el.dataset.v;touch('state');render()},
  daydel:el=>{const T=TR(),i=T.days.findIndex(x=>x.id===UI.page.id);if(i<0)return;
    if(!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Wirklich löschen?';return}
    const [D]=T.days.splice(i,1);touch('state');back();toast(`„${D.name}“ gelöscht`,()=>{const L=TR().days;L.splice(Math.min(i,L.length),0,D);touch('state');render()})},
  blked:el=>{const D=TDAY(UI.page.id),i=+el.dataset.i,K=kxVon(D.blocks[i]);if(K){go({t:'kxe',id:K.id,day:D.id,bid:D.blocks[i].id,b:kxLib(K.id)&&clone(K),x:clone(K)});return}go({t:'blk',day:D.id,i,b:clone(D.blocks[i])})},
  blkemomnew:()=>{const D=TDAY(UI.page.id);go({t:'blk',day:D.id,i:null,b:newEmom()})},
  blkkxnew:()=>{const o={m:'add',day:UI.page.id};go(KX().length?{t:'kxs',...o}:{t:'kxe',id:null,x:kxNeu(),...o})},
  blkmv:el=>{const D=TDAY(UI.page.id),i=+el.dataset.i,j=i+ +el.dataset.dir;if(!D||j<0||j>=D.blocks.length)return;[D.blocks[i],D.blocks[j]]=[D.blocks[j],D.blocks[i]];ssClean(D.blocks);touch('state');render()},
  blkss:el=>{const D=TDAY(UI.page.id),i=+el.dataset.i,a=D&&D.blocks[i],b=D&&D.blocks[i+1];if(!a||!b||a.k==='emom'||b.k==='emom')return;
    if(a.ss&&a.ss===b.ss){const id='ss-'+newId();for(let k=i+1;k<D.blocks.length&&D.blocks[k].ss===a.ss;k++)D.blocks[k].ss=id;ssClean(D.blocks);toast('Supersatz getrennt')}
    else{const id=a.ss||b.ss||'ss-'+newId();a.ss=id;if(b.ss&&b.ss!==id)for(let k=i+1;k<D.blocks.length&&D.blocks[k].ss===b.ss;k++)D.blocks[k].ss=id;b.ss=id;toast(`Supersatz: ${EXD(a.e).n} + ${EXD(b.e).n}`)}
    touch('state');render()},
  bksets:el=>{const b=UI.page.b,n=Math.max(1,Math.min(12,b.p.length+ +el.dataset.dir));while(b.p.length<n)b.p.push({...b.p[b.p.length-1]});b.p.length=n;render()},
  bidel:el=>{UI.page.b.it.splice(+el.dataset.i,1);render()},
  bkper:el=>{const f=UI.page;f.per=el.dataset.v==='1';if(!f.per){const k=f.b.p[0]?f.b.p[0].k:null,r=f.b.p[0]?f.b.p[0].r:f.b.lo;f.b.p.forEach(x=>{x.k=k;x.r=r})}render()},
  blksave:()=>{const f=UI.page,D=TDAY(f.day);if(f.day&&!D&&f.wi==null){back();toast('Diesen Trainingstag gibt es nicht mehr.');return}let b=normBlock(f.b),pt='';
    {const o=f.i!=null&&D&&D.blocks.find(x=>x.id===b.id);if(b.k==='ex'&&!f.per&&!(o&&o.lo===b.lo&&o.hi===b.hi))for(const s of b.p)if(s.r!=null)s.r=Math.max(b.lo,Math.min(b.hi,s.r))} // neuer Bereich: Der Startwert liegt darin
    if(D){const o=D.blocks.find(x=>x.id===b.id),z=b.k==='ex'?(o&&o.e===b.e?o:exStand(b.e,b.id)):null;if(z&&z.rest!==b.rest&&!ssRun(D.blocks,D.blocks.indexOf(o))&&exPause(b.e,b.rest,D.id))pt=exPauseTxt(b.e,b.rest);
      if(f.i!=null&&D.blocks[f.i]&&D.blocks[f.i].id===b.id)D.blocks[f.i]=b;else if(f.i==null&&!D.blocks.some(x=>x.id===b.id))D.blocks.push(b);else{const k=D.blocks.findIndex(x=>x.id===b.id);if(k>=0)D.blocks[k]=b;else D.blocks.splice(Math.min(f.i,D.blocks.length),0,b)}touch('state')}
    if(f.wi!=null&&UI.w){const x=UI.w.it[f.wi];if(x&&x.k==='emom'){const ok=x.ok;Object.assign(x,{v:b.v,n:b.n,its:clone(b.it),note:b.note,ok:Array.from({length:b.n},(_,k)=>!!ok[k])});x.r=Math.min(x.r,x.n);if(x.run){x.run=false;x.left=null}wPersist()}}
    if(f.wnew&&UI.w){UI.w.it.push({k:'emom',b:'w-'+newId(),v:b.v,n:b.n,its:clone(b.it),ok:Array(b.n).fill(false),r:0,run:false,end:0,left:null,note:b.note});wPersist();back();wZeig(UI.w.it.length-1);if(!wFrei(UI.w))toast('EMOM für heute hinzugefügt');return}
    back();toast(pt||(D&&f.i==null?'EMOM hinzugefügt':'Gesichert'))},
  blkdel:()=>{const f=UI.page,D=TDAY(f.day);const i=D&&f.i!=null?D.blocks.findIndex(b=>b.id===f.b.id):-1;if(i<0){back();return}const [b]=D.blocks.splice(i,1);ssClean(D.blocks);touch('state');back();toast('Entfernt',()=>{const L=TDAY(D.id)?.blocks;if(!L)return;L.splice(Math.min(i,L.length),0,b);touch('state');render()})},
  thr:el=>{const T=TR();T.hr=Math.max(100,Math.min(200,T.hr+ +el.dataset.dir));touch('state',600);render()},
  runnew:el=>go({t:'run',od:null,r:runDraft(el.dataset.d||today(),el.dataset.k)}),
  runedit:el=>{const d=el.dataset.d,r=runsOf(d).find(x=>x.id===el.dataset.id);if(r)go({t:'run',od:d,r:runDraft(d,r.t,r)})},
  rtype:el=>{UI.page.r.t=el.dataset.v;render()},
  ivp:el=>{const P=UI.page.r.iv,k=el.dataset.v,old=P.r;if(k==='own'){P.p='own';P.pz=P.pz||'2 min traben'}else Object.assign(P,{...IVP[k],p:k});
    P.r=Array.from({length:clampI(P.n,1,30,1)},(_,i)=>old[i]||{v:'',h:''});render()},
  ivu:el=>{const P=UI.page.r.iv;P.u=el.dataset.v;P.len=P.u==='m'?1000:5;P.r=P.r.map(x=>({v:'',h:x.h}));render()},
  runsave:()=>runSave(),
  rundel:el=>{if(!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Wirklich löschen?';return}runDel(el.dataset.d,el.dataset.id)},
  rundelq:el=>runDel(el.dataset.d,el.dataset.id)});
// nur kleine Abhak-Elemente und Schalter – auf Zeilen/Karten würde der Schalter das Scrollen blockieren
['wset','wsave','wfinish','wrir','wwarm','wwu','wnq','wemdot','restp','restm','restskip','cexsave','blksave','runsave','thr'].forEach(a=>HAPTIC.add(a));

document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t&&t.dataset&&t.dataset.wn){e.preventDefault();t.blur()}});

/* ---------- Habits und Reiter sortieren: am Griff ziehen ---------- */
const GRIP='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>';
const SORTIC='<svg viewBox="0 0 24 24" style="width:18px;height:18px" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4v15M4.5 7.5 8 4l3.5 3.5M16 20V5M12.5 16.5 16 20l3.5-3.5"/></svg>';
function vHabitSort(list){return `<div class="hsortl" id="hsortl">${list.map(x=>`<div class="hsrow glass" data-id="${esc(x.id)}" style="--c:${hcol(x)}"><span class="emo" style="--c:inherit">${esc(x.emoji||'•')}</span><span class="hname">${esc(x.name)}</span><span class="hgrip" aria-label="${esc(x.name)} verschieben">${GRIP}</span></div>`).join('')}</div>`}
let HS=null;
document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('.hgrip');if(!g)return;const row=g.closest('.hsrow'),rows=[...row.parentElement.children];if(rows.length<2)return;
  e.preventDefault();const r0=rows[0].getBoundingClientRect(),r1=rows[1].getBoundingClientRect();
  HS={row,rows,from:rows.indexOf(row),to:rows.indexOf(row),y0:e.clientY,step:r1.top-r0.top};row.classList.add('drag');try{g.setPointerCapture(e.pointerId)}catch(err){}
  try{if(navigator.vibrate)navigator.vibrate(10)}catch(err){}});
document.addEventListener('pointermove',e=>{if(!HS)return;e.preventDefault();const dy=e.clientY-HS.y0,n=HS.rows.length;
  HS.row.style.transform=`translateY(${dy}px) scale(1.02)`;const to=Math.max(0,Math.min(n-1,HS.from+Math.round(dy/HS.step)));
  if(to!==HS.to){HS.to=to;try{if(navigator.vibrate)navigator.vibrate(6)}catch(err){}}
  HS.rows.forEach((r,i)=>{if(r===HS.row)return;const sh=HS.from<i&&i<=to?-HS.step:to<=i&&i<HS.from?HS.step:0;r.style.transform=sh?`translateY(${sh}px)`:''})},{passive:false});
function hsEnd(){if(!HS)return;const {from,to,row}=HS;HS=null;
  if(from!==to&&row.closest('#tabsl'))tabMove(from,to);
  else if(from!==to){const act=S.habits.filter(x=>!x.archived),arc=S.habits.filter(x=>x.archived),[m]=act.splice(from,1);act.splice(to,0,m);S.habits=[...act,...arc];touch('state')}
  render()}
document.addEventListener('pointerup',hsEnd);document.addEventListener('pointercancel',hsEnd);
ACT.hsort=()=>{UI.hsort=!UI.hsort;render()};


