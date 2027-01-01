/* ---------- Wochenleiste: sauberes Wechseln von Woche und Tag ---------- */
const EASE='cubic-bezier(.2,.8,.2,1)';
// neue Ansicht weich hereinschieben: die Tagesleiste (Woche) bzw. nur den Inhalt darunter (Tag)
function slideIn(dir,week){const v=$('#view');if(!v||!v.animate)return;
  const L=[...v.querySelectorAll('.blatt>*')];
  if(RM()){L.forEach(c=>c.animate([{opacity:.35},{opacity:1}],{duration:200,easing:'ease-out'}));return}
  if(week){const ns=v.querySelector('.weekbar .days');if(ns)ns.animate([{transform:`translateX(${dir*44}px)`,opacity:0},{transform:'none',opacity:1}],{duration:260,easing:EASE})}
  const qt=v.querySelector('.weekbar .quote');if(qt)qt.animate([{opacity:0},{opacity:1}],{duration:300,easing:EASE});
  L.forEach(c=>c.animate([{opacity:.2,transform:`translateX(${dir*12}px)`},{opacity:1,transform:'none'}],{duration:240,easing:EASE}))}
function weekSlide(dir,st){
  const go=()=>{const n=addDays(curSel(),7*dir);UI.sel=n===today()?null:n;render();slideIn(dir,true)};
  if(st&&st.animate&&!RM()){const from=st.style.transform||'none',op=+(st.style.opacity||1);st.style.transition='';
    const a=st.animate([{transform:from,opacity:op},{transform:`translateX(${-dir*70}px)`,opacity:0}],{duration:130,easing:'ease-in',fill:'forwards'});a.onfinish=go;a.oncancel=go}
  else go()}

/* ---------- swipe (habit + task rows, week strip) ---------- */
let sw=null,openSw=null,swallowUntil=0;
const actW=row=>row.querySelector('.swipe-actions').offsetWidth+8;
function closeSwipe(row){if(!row)return;row.classList.remove('open');const f=row.querySelector('.swipe-front'),a=row.querySelector('.swipe-actions');f.style.transition='';f.style.transform='';a.style.opacity='';if(openSw===row)openSw=null;if(pendingRender&&!openSw&&!sw)setTimeout(nachholen,360)}
function openSwipe(row){if(openSw&&openSw!==row)closeSwipe(openSw);const w=actW(row);row.style.setProperty('--sw',w+'px');row.classList.add('open');const f=row.querySelector('.swipe-front'),a=row.querySelector('.swipe-actions');f.style.transition='';f.style.transform='';a.style.opacity='';openSw=row}
document.addEventListener('pointerdown',e=>{
  if(openSw&&!openSw.contains(e.target)){closeSwipe(openSw);swallowUntil=Date.now()+250}
  const row=e.target.closest('[data-swipe]'),wk=e.target.closest('[data-wswipe],[data-kswipe]');
  if(row&&!e.target.closest('.swipe-actions'))sw={kind:'row',row,front:row.querySelector('.swipe-front'),act:row.querySelector('.swipe-actions'),x0:e.clientX,y0:e.clientY,base:row.classList.contains('open')?-actW(row):0,dx:0,lock:null,id:e.pointerId};
  else if(wk)sw={kind:'week',mon:wk.matches('[data-kswipe]'),x0:e.clientX,y0:e.clientY,lock:null,id:e.pointerId};
  else sw=null;
});
document.addEventListener('pointermove',e=>{if(!sw||e.pointerId!==sw.id)return;const dx=e.clientX-sw.x0,dy=e.clientY-sw.y0;
  if(!sw.lock){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;sw.lock=Math.abs(dx)>Math.abs(dy)*1.2?'x':'y';
    if(sw.lock==='x'&&sw.kind==='row'){sw.front.style.transition='none';sw.w=actW(sw.row)}}
  if(sw.lock==='x'&&sw.kind==='week'){if(!sw.strip)sw.strip=document.querySelector(sw.mon?'.kmsec .kmon':'.weekbar .days');
    if(sw.strip){sw.strip.style.transition='none';sw.strip.style.transform=`translateX(${(dx*0.6).toFixed(1)}px)`;sw.strip.style.opacity=Math.max(.3,1-Math.abs(dx)/300).toFixed(2)}return}
  if(sw.lock!=='x'||sw.kind!=='row')return;
  let x=Math.min(0,sw.base+dx);if(x<-sw.w)x=-sw.w+(x+sw.w)*0.35;if(sw.base===0&&dx>0)x=dx*0.15;
  sw.dx=x;sw.front.style.transform=`translateX(${x}px)`;sw.act.style.opacity=Math.min(1,-x/sw.w).toFixed(2);
});
function endSwipe(e){if(!sw||e.pointerId!==sw.id)return;const s=sw;sw=null;if(s.lock!=='x')return;swallowUntil=Date.now()+300;
  if(s.kind==='week'){const dx=e.clientX-s.x0,st=s.strip;
    if(Math.abs(dx)>45)(s.mon?kBlaettern:weekSlide)(dx<0?1:-1,st);
    else if(st){st.style.transition='transform .28s var(--spring),opacity .2s';st.style.transform='';st.style.opacity=''}
    return}
  if(s.dx<-s.w*0.38){openSwipe(s.row);haptic()}else closeSwipe(s.row)}
document.addEventListener('pointerup',endSwipe);
document.addEventListener('pointercancel',e=>{if(sw&&sw.lock==='x')endSwipe(e);else sw=null});

/* ---------- events ---------- */
// Doppelt getippt: Der zweite Tipp an derselben Stelle zählt nur, wenn dort noch derselbe Knopf steht. Sonst träfe er, was inzwischen dort erschienen ist, etwa „Löschen“ auf der neuen Seite.
// EINMAL: Hier löst auch derselbe Knopf nicht sofort noch einmal aus (Löschen nach Stelle in der Liste, „Nochmal tippen“, Runde abhaken).
const EINMAL=new Set(['impdo','alogout','wtrenn','kpende','kartdel','tresetup','wdel','wcancel','cexdel','daydel','rundel','pdel','bidel','erzdel','kxdel','kxok','kxdot']);
let TIPP=null;
function doppelt(el,e){if(!e.detail)return false;const n=Date.now(),a=el.dataset.a,s=[a,el.dataset.id,el.dataset.h].join('|'),T=TIPP;
  if(T&&n-T.t<400&&Math.hypot(e.clientX-T.x,e.clientY-T.y)<24&&(T.s!==s||EINMAL.has(a))){T.t=n;return true} // auch der dritte und vierte schnelle Tipp zählen nicht
  TIPP={t:n,x:e.clientX,y:e.clientY,s};return false}
document.addEventListener('click',e=>{
  if(Date.now()<swallowUntil&&!e.target.closest('.swipe-actions')){e.preventDefault();e.stopPropagation();return}
  const el=e.target.closest('[data-a]');if(!el||el.disabled)return;
  if(el.dataset.a==='shclose'&&e.target!==el)return;
  const row=el.closest('[data-swipe]');
  if(row&&row.classList.contains('open')&&!el.closest('.swipe-actions')){closeSwipe(row);return}
  const fn=ACT[el.dataset.a];if(!fn)return;
  e.preventDefault();e.stopPropagation();if(doppelt(el,e))return;
  if(row&&el.closest('.swipe-actions'))closeSwipe(row);
  if(HAPTIC.has(el.dataset.a))haptic();
  try{const v=tickVor(el),voll=tagVoll();fn(el,e);tickNach(v);if(!voll&&tagVoll())setTimeout(feier,RM()?0:340)}catch(err){console.error(err);toast('Da ist etwas schiefgelaufen. Bitte nochmal versuchen.')}});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if($('#sheet')?.innerHTML){sheetZu();return}if(FEN){fenZu();return}if(UI.page)back()}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role="button"][data-a]')){e.preventDefault();e.target.click()}
  if(e.key==='Enter'&&e.target.matches('#a-mail')){e.preventDefault();$('#a-pw')?.focus();return}
  if(e.key==='Enter'&&e.target.matches('#a-pw')){e.preventDefault();e.target.blur();ACT.asubmit();return}
  if(e.key==='Enter'&&e.target.matches('#q-text,#q-src')){e.preventDefault();UI.qDraft.t=$('#q-text')?.value||'';if($('#q-src'))UI.qDraft.src=$('#q-src').value;ACT.qadd();return}
  if(e.key==='Enter'&&e.target.matches('#f-quick')){e.preventDefault();if(e.target.value.trim())haptic();addQuick();return}
  if(e.key==='Enter'&&e.target.matches('input[data-note]')){e.preventDefault();if(e.target.value.trim())haptic();addNote(e.target.dataset.d,e.target);return}
  if(e.key==='Enter'&&e.target.matches('#w-code')){e.preventDefault();e.target.blur();ACT.wverb();return}
  if(e.key==='Enter'&&e.target.matches('#sc-nr')){e.preventDefault();e.target.blur();scNr();return}
  if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();e.target.blur()}});

// text fields on Heute: kept in memory on every keystroke, saved for good when you leave the field
function commitField(el){const f=el.dataset.f,d=el.dataset.d;if(!f||!d)return null;
  const e=dayEnsure(d),v=el.value;
  if(f==='okay'){if(v)e.okay=v;else delete e.okay;const a=$('#note-add');if(a)a.hidden=!v&&!(Array.isArray(e.n)&&e.n.length)}
  else return null;
  return mkey(d)}
let wpT=null;const wPersistSoon=()=>{clearTimeout(wpT);wpT=setTimeout(wJetzt,400)},wJetzt=()=>{if(!wpT)return;clearTimeout(wpT);wpT=null;wPersist()}; // wJetzt: sofort sichern, wenn Sabrly in den Hintergrund geht
function trInput(el,commit){const P=UI.page;
  if(el.dataset.wn&&UI.w){const x=UI.w.it[+el.dataset.i];if(/\n/.test(el.value))el.value=el.value.replace(/\s*\n\s*/g,' ');if(x)x.nt=String(el.value).slice(0,200);noteFit(el);wPersistSoon();return true}
  if(el.dataset.ws&&UI.w){const x=UI.w.it[+el.dataset.i],q=x&&x.sets[+el.dataset.j];if(q){const v=String(el.value).trim();q[el.dataset.ws]=v===''?null:el.dataset.ws==='k'?pnum(v):clampI(v,0,9999,null)}wPersistSoon();return true}
  if(el.dataset.tw){const v=twVal(el.value);if(v==null)return true;const b=el.parentElement.querySelector('b');if(b)b.textContent=msx(v);const k=el.dataset.tw;
    if(k==='rest'&&UI.w){const x=UI.w.it[+el.dataset.i];if(x){x.rest=v;wPersistSoon();if(commit){const bl=blockOf(UI.w.day,x.b);if(bl&&bl.e===x.e&&bl.rest!==v){bl.rest=v;touch('state')}if(!ssRun(UI.w.it,+el.dataset.i)&&exPause(x.e,v,UI.w.day))toast(exPauseTxt(x.e,v))}}}
    else if(k==='bv'&&P&&P.b)P.b.v=Math.max(10,v);else if(k==='brest'&&P&&P.b)P.b.rest=v;else if(k==='kxrest'&&P&&P.t==='kxe')P.x.rest=v;return true}
  if(el.dataset.kx)return kxInput(el,commit);
  if(el.dataset.bk&&P&&P.b){const k=el.dataset.bk,v=el.value,b=P.b;if(k==='n'){b.n=clampI(v,1,60,10);if(commit)render()}else if(k==='note')b.note=v;else if(k==='k'){const n=pnum(v);b.p.forEach(x=>x.k=n)}else b[k]=clampI(v,1,999,b[k]);return true}
  if(el.dataset.bp&&P&&P.b&&P.b.p){const x=P.b.p[+el.dataset.j];if(x){const v=String(el.value).trim();x[el.dataset.bp]=el.dataset.bp==='k'?(v===''?null:pnum(v)):clampI(v,0,999,x.r)}return true}
  if(el.dataset.bi&&P&&P.b){const x=P.b.it[+el.dataset.i];if(x)x[el.dataset.bi]=el.dataset.bi==='k'?(pnum(el.value)||0):clampI(el.value,1,200,6);return true}
  if(el.dataset.rf&&P&&P.t==='run'){const R=P.r,k=el.dataset.rf;R[k]=el.value;if(commit&&k==='dur'){R.dur=fmtClock(el.value);el.value=R.dur}
    const sec=clockSec(fmtClock(R.dur)),km=pnum(R.km),pe=$('#rn-pace');if(pe)pe.textContent=sec&&km?hmsx(sec/km):'–';
    const ok=$('#rn-hrok'),hr=+R.hr||0,T=TR();if(ok){ok.textContent=hr?(hr<T.hr?'Puls unter '+T.hr:'Puls über '+T.hr):'Puls unter '+T.hr+'?';ok.style.color=hr?(hr<T.hr?'var(--accent-t)':'var(--amber)'):'var(--muted)'}return true}
  if(el.dataset.iv&&P&&P.t==='run'){const I=P.r.iv,i=+el.dataset.iv,x=I.r[i];if(!x)return true;x[el.dataset.f]=el.value;if(commit&&el.dataset.f==='v'){x.v=fmtClock(el.value);el.value=x.v}
    const sm=document.getElementById('ivp-'+i);if(sm&&el.dataset.f==='v'){const ps=ivPace(I,fmtClock(x.v));sm.textContent=ps?'= '+msx(ps)+' /km':''}return true}
  if(el.dataset.io&&P&&P.t==='run'){const I=P.r.iv,k=el.dataset.io;if(k==='pz')I.pz=el.value;else{I[k]=clampI(el.value,1,k==='n'?30:50000,I[k]);if(commit){el.value=I[k];if(k==='n')I.r=Array.from({length:I.n},(_,i)=>I.r[i]||{v:'',h:''});ivNeu(I)}}return true}
  if(el.dataset.cx&&P&&P.x){P.x[el.dataset.cx]=el.dataset.cx==='i'?(pnum(el.value)||2.5):el.value;return true}
  if(el.dataset.dy&&P&&P.t==='dayed'){const D=TDAY(P.id);if(D){D[el.dataset.dy]=el.value.slice(0,el.dataset.dy==='name'?24:30);touch('state',900);if(commit&&el.dataset.dy==='name'&&!D.name.trim()){D.name='Training';el.value=D.name}}return true}
  if(el.dataset.ts&&TR()){TR()[el.dataset.ts]=el.value;touch('state',200);if(commit)render();return true}
  if(el.dataset.pk&&P&&P.t==='pick'){if(commit&&P.q===el.value)return true;P.q=el.value; /* beim Verlassen des Feldes nicht neu zeichnen, sonst geht der Tipp auf einen Treffer verloren */ const l=$('#pk-list');if(l)l.innerHTML=pickHTML(P);return true}
  return false}
document.addEventListener('click',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('tw-in')&&t.showPicker){try{t.showPicker()}catch(err){}}},true);
document.addEventListener('input',e=>{const el=e.target;
  if(trInput(el,false)||eInput(el,false)||kInput(el,false))return;
  if(el.dataset.af){if(!UI.auth)readAuth();UI.auth[el.dataset.af]=el.value;return}
  if(el.dataset.emo&&UI.page){const g=lastGrapheme(el.value);if(g){el.value=g;UI.page.emoji=g;const pv=$('#emo-prev');if(pv)pv.textContent=g;document.querySelectorAll('.emojis button').forEach(b=>b.classList.toggle('on',b.dataset.e===g))}return}
  if(el.dataset.set){S.settings[el.dataset.set]=el.value.slice(0,30);touch('state',900);return}
  if(el.dataset.qd){UI.qDraft[el.dataset.qd]=el.value;return}
  if(el.dataset.pt&&UI.page&&UI.page.t==='ptime'){UI.page.v=el.value;const b=$('#pt-prev');if(b)b.textContent=ptPreview();return}
  if(el.dataset.pq&&UI.page&&UI.page.t==='pcity'){UI.page.q=el.value;const l=$('#pc-list');if(l)l.innerHTML=cityListHTML();return}
  if(el.dataset.pcu&&UI.page){UI.page.until=el.value;return}
  if(el.dataset.ff&&kF()){kF()[el.dataset.ff]=el.value;
    if(el.dataset.ff==='labels'){const box=$('#tgtbox');if(box)box.hidden=labelList(el.value).length>0}return}
  const k=commitField(el);if(k)touch(k,1200)});
document.addEventListener('change',e=>{const el=e.target;
  if(trInput(el,true)||eInput(el,true)||kInput(el,true))return;
  if(el.dataset.set){S.settings[el.dataset.set]=el.value.slice(0,30).trim();touch('state',150);flashSaved('set');return}
  if(el.dataset.qd)return;
  if(el.dataset.pset){PS()[el.dataset.pset]=el.dataset.pset==='alle'?+el.value:el.value;touch('state',150);render();return}
  if(el.dataset.pt&&UI.page&&UI.page.t==='ptime'){UI.page.v=el.value;const b=$('#pt-prev');if(b)b.textContent=ptPreview();return}
  if(el.dataset.pcu&&UI.page){UI.page.until=el.value;return}
  if(el.dataset.nat){const m=/^(\d\d):(\d\d)$/.exec(el.value);if(m){NUD().at=+m[1]*60+ +m[2];touch('state',150);render()}return}
  if(el.dataset.ff&&kF()){kF()[el.dataset.ff]=el.value;return}
  if(el.dataset.note){addNote(el.dataset.d,el);return}
  if(!el.dataset.f)return;const k=commitField(el);if(k){touch(k,100);flashSaved(el.dataset.f)}});

let toastT=null;
function toast(m,undo){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>${undo?`<button type="button" class="undo" data-a="undo">Rückgängig</button>`:''}`;t._undo=undo||null;t.hidden=false;
  t.style.animation='none';void t.offsetWidth;t.style.animation='';clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true;t._undo=null},undo?3000:2200)}
// Neuer Tag? (auch um 6 Uhr: dann endet der Essenstag). Verglichen wird mit dem Tag, der gerade auf dem Schirm steht
const tagJetzt=()=>today()+(ernOn()&&eNacht()?'n':'');
function tagPruefen(){if(UI.gez&&UI.gez!==tagJetzt())renderIdle()}
setInterval(tagPruefen,60000);
// Zurück aus dem Hintergrund an einem neuen Tag: eine gestern angetippte Auswahl gilt nicht mehr
// und „Eintragen“, der Scanner und das Wasser-Fenster, die noch auf gestern standen, gehen auf heute
let wegTag=null;const tagFrei=()=>{const g=wegTag,t=today(),P=UI.page;wegTag=null;if(!g||g===t)return;
  if(FEN&&FEN.t==='wasser'&&FEN.d===g){FEN.d=t;fenBild()}
  if(P&&(P.t==='ein'||P.t==='escan')&&P.d===g){P.d=t;P.m=eMahl();if(!FEN&&editing())document.activeElement.blur()}
  if(!editing())UI.sel=UI.tsel=UI.ed=UI.kd=UI.kM=UI.statW=UI.statM=UI.calM=null};
/* Neue Fassung, während Sabrly im Speicher liegt: beim Zurückkommen höchstens einmal je Stunde nachsehen, dabei landet sie schon auf dem Handy.
   Neu geladen wird erst beim nächsten Zurückkommen nach mindestens zehn Minuten, und nur, wenn nichts offen ist. */
const FASSUNG=$('meta[name="fassung"]')?.content;let neuDa=0,neuT=NOW(),wegSeit=0; // neuDa: 1 = liegt bereit, 2 = lädt gerade
async function neuSehen(){if(!FASSUNG||neuDa||NOW()-neuT<36e5)return;neuT=NOW();try{const r=await fetch('./'),m=r.ok&&/<meta name="fassung" content="(\w+)"/.exec(await r.text());if(m&&m[1]!==FASSUNG)neuDa=1}catch(e){}}
const ruht=()=>!UI.w&&!UI.page&&!UI.kk&&!editing()&&!$('#sheet').innerHTML&&!$('#toast')._undo&&MODE!=='auth'&&!(USER&&(pendingKeys().length||outstanding))&&![...document.querySelectorAll(LOSE)].some(getippt);
function neuLaden(){if(neuDa!==1||NOW()-wegSeit<6e5||!ruht())return false;neuDa=2;neuStart();return true}
document.addEventListener('visibilitychange',()=>{if(document.hidden){wegSeit=NOW();wegTag=today();wJetzt();saveLocal();if(pendingKeys().length)flush();if(wT){clearTimeout(wT);wT=0;wSync(true)}if(pnT||pnRun||pnNr!==pnOk){clearTimeout(pnT);pnT=0;pnStill();pnSync(true)}pzMelden(true)}else{if(neuLaden())return;wEin=false;tagFrei();wiederDa();renderIdle();wBald(300);pnBald(900,0);pnLink();neuSehen()}});
window.addEventListener('pagehide',()=>{wJetzt();saveLocal();if(pendingKeys().length)flush()});
window.addEventListener('online',()=>{wiederDa();if(USER&&cloudReady){wBald(800);pnBald(1500,0);if(!pendingKeys().length&&(SYNC==='offline'||SYNC==='slow'))setSync(outstanding?'saving':'cloud')}});
window.addEventListener('offline',()=>{if(USER&&(SYNC==='saving'||SYNC==='cloud')&&(outstanding||pendingKeys().length))setSync('offline')});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
/* ---------- links from the widget's "Sabrly öffnen": #aufgaben, #statistik, #heute, #mood ---------- */
let LINK=null;
function parseLink(){let h='';try{h=decodeURIComponent((location.hash||'').slice(1)).trim()}catch(e){}return h?h.split('=')[0]:null}
function runLink(){
  if(!LINK)return;const k=LINK;LINK=null;
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  UI.page=null;UI.stack=[];UI.sel=null;UI.kk=null;UI.tab=k==='essen'&&ernOn()?'essen':k==='kalender'&&kOn()?'kalender':k==='aufgaben'?'aufgaben':k==='training'?'training':k==='statistik'||k==='habits'?'habits':'heute';
  render('enter');window.scrollTo(0,0);
  if(k==='mood')setTimeout(()=>{const m=document.getElementById('moodcard');if(m)m.scrollIntoView({behavior:'smooth',block:'center'})},80)}
LINK=parseLink();
window.addEventListener('hashchange',()=>{const l=parseLink();if(l){LINK=l;runLink()}});
boot().then(runLink).then(pnLink);
setTimeout(()=>{if(ernOn())eVorladen()},3000); // Lebensmittelliste und Scanner bereithalten
