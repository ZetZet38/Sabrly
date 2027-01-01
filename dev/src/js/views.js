/* ---------- render ---------- */
let pendingRender=false;
function editing(){if(FEN)return true;const a=document.activeElement;return a&&$('#view').contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)}
// Neu zeichnen, sobald es niemanden stört: nicht beim Tippen, Wischen, Ziehen, Scannen, nicht, solange ein Blatt von unten offen ist oder eben Abgehaktes noch steht (abZu zeichnet dann)
function renderIdle(){if(editing()||$('#sheet').innerHTML||sw||openSw||HS||ZUG||scLive()||ABW.some(x=>x.isConnected)){pendingRender=true;return}render()}
const nachholen=()=>{if(pendingRender)renderIdle()};
document.addEventListener('focusout',()=>setTimeout(nachholen,0));
// Farbton der Seite: Habits pflaume, Training rot, Aufgaben blau, Essen safran, Kalender petrol, alles andere grün. Unterseiten erben ihn von ihrem Bereich.
const TONE={gruen:'#14673F',pflaume:'#6C2476',rot:'#BA2B45',blau:'#1853C4',safran:'#B23C0A',petrol:'#066C7A'},TRP=['work','wdone','wsum','exl','exd','pick','cex','days','dayed','blk','plan','tset','run','runs','thist','kxs','kxe','kxd'],ESP=['ein','escan','esuch','emenge','efood','efrei','erez','ewoche','eziele','emeine','sessen'],KAP=['kplan','ksys','kheute','karts','skal'];
function toneOf(){if(MODE==='auth')return 'gruen';const p=UI.page&&UI.page.t;return p?(TRP.includes(p)?'rot':ESP.includes(p)?'safran':KAP.includes(p)?'petrol':p==='tform'?'blau':p==='habit'||p==='hform'?'pflaume':'gruen'):UI.tab==='training'?'rot':UI.tab==='aufgaben'?'blau':UI.tab==='essen'?'safran':UI.tab==='kalender'?'petrol':UI.tab==='habits'?'pflaume':'gruen'}
function setTone(){const t=toneOf(),h=document.documentElement,o=h.dataset.tone;if(o===t)return;h.dataset.tone=t;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=TONE[t];if(o)farbwelle(o)}
// Farbwechsel: die neue Farbe steigt vom angetippten Punkt aus auf, darunter liegt bis dahin eine Kopie in der alten Farbe.
// Dass dabei feste Elemente dazukommen und gehen, bringt iOS auch dazu, die Farbe der Statusleiste neu zu lesen.
let TIP=[0,0];document.addEventListener('pointerdown',e=>{TIP=[e.clientX,e.clientY]},{capture:true,passive:true});
function farbwelle(alt){document.querySelectorAll('.alt').forEach(e=>e.remove());const w=innerWidth,[x,y]=TIP[1]?TIP:[w/2,innerHeight],R=Math.hypot(Math.max(x,w-x),y)+20,r0=Math.max(0,y-430),P=r=>`circle(${Math.round(r)}px at ${Math.round(x)}px ${Math.round(y)}px)`;
  for(const e of document.querySelectorAll('.bgfx,.kante,.kappe')){if(!e.animate||RM()){e.replaceWith(e.cloneNode());continue}
    const c=e.cloneNode();c.removeAttribute('id');c.classList.add('alt');c.dataset.tone=alt;e.before(c);
    const a=e.animate([{clipPath:P(r0)},{clipPath:P(R)}],{duration:560,easing:'cubic-bezier(.3,.1,.2,1)'});a.onfinish=a.oncancel=()=>c.remove()}}
// alles unter dem Kopf kommt in ein Blatt, das beim Scrollen über den stehenden Kopf gleitet. Die Knopfleiste (.eact) bleibt draußen: im bewegten Blatt käme sie erst mit ihm an ihren Platz
function blatt(view){const K=[...view.children],b=document.createElement('div');b.className='blatt';b.append(...K.filter(e=>!e.matches('.top,.ptopbar,.phero,.eact,.kaa')));view.append(b,...K.filter(e=>e.matches('.eact,.kaa')))}
// Diese Felder stehen nur auf der Seite: Was darin getippt, aber noch nicht gesichert ist, übersteht das Neuzeichnen
const LOSE='#f-quick,#f-note,#f-plan,#w-code,#f-imp',loseK=e=>e.dataset.quick||e.dataset.d||'',getippt=e=>e.value!==e.defaultValue;
// Lässt sich eine Seite nicht zeichnen, bleibt der Rest von Sabrly bedienbar. Der Fehler selbst geht nicht unter: render() meldet ihn der Konsole.
const nichtDa=()=>`${UI.page?topbar(''):`<header class="top"><div class="head"><h1>${TABN[UI.tab]||''}</h1></div></header>`}<div class="card glass stack"><b>Diese Seite lässt sich gerade nicht anzeigen</b><span class="hint">Deine Einträge sind gesichert. Schließ Sabrly ganz und öffne es neu. Hilft das nicht, kannst du in den Einstellungen unter „Konto und Backup“ alles kopieren.</span>${UI.page&&UI.page.t==='mehr'?'':'<button type="button" class="btn" data-a="settings">Einstellungen</button>'}</div>`;
function render(anim){if(anim&&FEN)fenZu(1);const zu=document.documentElement.classList.contains('start');if(zu)anim=null; // App-Start läuft: siehe bewegung.js
  pendingRender=false;setTone();openSw=null;if(MODE!=='auth'&&S.settings.prayer&&S.settings.prayer.on)loadPrayerCities();
  document.body.classList.toggle('authmode',MODE==='auth');sheet('');
  if(SC&&(MODE==='auth'||!UI.page||UI.page.t!=='escan'))scStop(); // Kamera nie über die Scan-Seite hinaus
  if(MODE==='auth'){const view=$('#view');view.innerHTML=vAuth();blatt(view);view.classList.remove('enter','push');if(anim){void view.offsetWidth;view.classList.add('enter')}document.body.classList.remove('paged');wbar();zugHoeren();kaHoeren();return}
  UI.gez=tagJetzt();if((UI.tab==='essen'&&!ernOn())||(UI.tab==='kalender'&&!kOn()))UI.tab='heute';
  const v=UI.page&&PAGES[UI.page.t]?PAGES[UI.page.t]:({heute:vHeute,habits:vHabits,training:vTraining,aufgaben:vAufgaben,essen:vEssen,kalender:vKalender}[UI.tab]||vHeute);
  if(UI.page&&!PAGES[UI.page.t])UI.page=null;tabsRender();
  const view=$('#view'),L=[...view.querySelectorAll(LOSE)].filter(getippt);let h;try{h=v()}catch(e){setTimeout(()=>{throw e});h=nichtDa()}view.innerHTML=h;blatt(view);decorateHaptics(view);
  for(const a of L){const e=view.querySelector('#'+a.id);if(e&&getippt(a)&&loseK(e)===loseK(a))e.value=a.value}
  view.classList.remove('enter','push'); // ohne Seitenwechsel (z. B. beim Abhaken) bewegt sich nichts
  if(anim){void view.offsetWidth;view.classList.add(anim==='push'?'push':'enter')}
  document.body.classList.toggle('paged',!!UI.page);document.body.classList.toggle('kkurz',!!UI.kk&&!UI.page&&UI.tab==='kalender');restbar();zugHoeren();kaHoeren();if(zu)aufzugBild();else{ringsAnim(anim);roseAnim();schaleAnim();glasAnim();quoteAnim();himmelAnim(anim);if(SC)scPaint()}
  const kr=$('.kkr');if(kr){kr.scrollLeft=UI.kkx||0;kr.onscroll=()=>{UI.kkx=kr.scrollLeft}}
  document.querySelectorAll('.tab').forEach(t=>{t.classList.toggle('on',t.dataset.t===UI.tab);t.setAttribute('aria-current',t.dataset.t===UI.tab?'page':'false')});
}
const tic=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const TABIC={kalender:tic('<rect x="3.6" y="5" width="16.8" height="15.4" rx="4"/><path d="M8 3v3.6M16 3v3.6"/><path d="M7.4 11.4h4M12.6 15.6h4" stroke-width="2.7"/>'),
  heute:tic('<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4"/>'),
  habits:tic('<path d="M3.5 6.5l1.7 1.7L8.5 5M3.5 16.5l1.7 1.7L8.5 15M12.5 7h8M12.5 17h8"/>'),
  essen:tic('<path d="M3.2 11.2h17.6a8.8 8.8 0 0 1-5.5 8.1v1.5H8.7v-1.5a8.8 8.8 0 0 1-5.5-8.1zM9 7.6c0-1.5 1.5-1.5 1.5-3.2M13.5 7.6c0-1.5 1.5-1.5 1.5-3.2"/>'),
  training:tic('<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>'),
  aufgaben:tic('<rect x="3.7" y="3.7" width="16.6" height="16.6" rx="5"/><path d="M8.2 12.2l2.7 2.7L16 9.2"/>')};
const TABN={heute:'Heute',habits:'Habits',essen:'Essen',training:'Training',aufgaben:'Aufgaben',kalender:'Kalender'};
// Reihenfolge der Leiste: settings.tabs (Einstellungen → Leiste unten), sonst der Standard. Neue Reiter kommen ans Ende.
const tabStd=()=>{const L=ernOn()?['heute','habits','aufgaben','training','essen']:['heute','habits','training','aufgaben'];if(kOn())L.splice(1,0,'kalender');return L};
function tabOrder(){const D=tabStd(),L=(S.settings.tabs||[]).filter(t=>D.includes(t));return L.length?[...L,...D.filter(t=>!L.includes(t))]:D}
function tabsRender(){const nav=$('#tabbar'),T=tabOrder(),k=T.join();if(!nav||nav.dataset.k===k)return;const X={};if(!RM())nav.querySelectorAll('.tab').forEach(b=>X[b.dataset.t]=b.getBoundingClientRect().left);
  nav.dataset.k=k;nav.style.setProperty('--tabs',T.length);
  nav.innerHTML=T.map(t=>`<button class="tab" data-a="tab" data-t="${t}" id="tab-${t}">${TABIC[t]}${TABN[t]}</button>`).join('');
  nav.querySelectorAll('.tab').forEach(b=>{const dx=(X[b.dataset.t]||0)-b.getBoundingClientRect().left;if(X[b.dataset.t]&&Math.abs(dx)>1&&b.animate)b.animate([{transform:`translateX(${dx}px)`},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.25,1)'})})} // Reiter gleiten an ihren neuen Platz
/* Fensterrose „Dein Tag“: jedes Feld ist eine Sache von heute. Innen der Stern der fünf Gebete (gold), außen die Habits (grün,
   je nach Anzahl mehrere Felder pro Habit, damit das Fenster immer voll ist), der Rahmen ist das Training der Woche (rot).
   H = Anteil je Habit 0–1, P = fünf Gebete true/false oder null, T = [erledigt, geplant] oder null */
const RINGP={}; // zuletzt gezeichneter Stand des Tagesrings, damit er sich weich weiterdreht
function rose(H,P,T,pc,label){const f=n=>n.toFixed(2),PI=Math.PI,N=H.length,m=N?Math.max(1,Math.ceil(10/N)):0,n=N*m;let s='',i=0;
  const add=(deg,d,k,on)=>{s+=`<g transform="rotate(${f(deg)})"><path class="${k}" d="${d}"/>${on?`<path class="${k} on" d="${d}" style="--i:${i++}"/>`:''}</g>`};
  if(P){const x=15*Math.sin(PI/5),y=15*Math.cos(PI/5)+1.5,d=`M0 -2.6L${f(x)} ${f(-y)}L0 -30L${f(-x)} ${f(-y)}Z`;P.forEach((on,j)=>add(j*72,d,'p',on))}
  if(n){const a=PI/n,W=r=>f(r*Math.tan(a)-1.5/Math.cos(a)),d=`M0 -32.5L${W(39.5)} -39.5L${W(53)} -53L0 -64L-${W(53)} -53L-${W(39.5)} -39.5Z`;
    H.forEach((p,j)=>{const k=p>0?Math.max(1,Math.floor(p*m+1e-9)):0;for(let q=0;q<m;q++)add((j*m+q)*360/n,d,'h',q<k&&(m>1||p>=1))})}
  if(T){const g=Math.max(1,T[1]),C=2*PI*68.5,gap=g>1?6:0,seg=C/g-gap;for(let j=0;j<g;j++)s+=`<circle class="t${j<T[0]?' on':''}" r="68.5" stroke-dasharray="${f(seg)} ${f(C)}" transform="rotate(${f(-90+(gap/2)/C*360+j*360/g)})"${j<T[0]?` style="--i:${i++}"`:''}/>`}
  return `<div class="rose${pc>=100?' voll':''}"><svg viewBox="-71 -71 142 142" role="img" aria-label="${label}"><defs><radialGradient id="ro-p" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="30"><stop offset=".1"/><stop offset="1"/></radialGradient><radialGradient id="ro-h" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="64"><stop offset=".5"/><stop offset="1"/></radialGradient></defs>${s}</svg>${P?'':`<b class="num">${pc}<small>%</small></b>`}</div>`}
// Die Felder gehen auf, sobald die Rose ins Bild kommt, jedes Mal wieder. Bleibt sie im Bild und es kommt etwas dazu, blüht nur das Neue. ROSE = was gerade offen ist.
// Hinter der schwarzen Leiste zählt sie noch nicht als sichtbar, sonst liefe die Animation ungesehen ab
let ROSE=null,roseIO=null;
function roseAnim(){const r=document.querySelector('.rose');if(roseIO){roseIO.disconnect();roseIO=null}if(!r)ROSE=null;if(!r||RM()||!window.IntersectionObserver)return;
  const day=curSel(),on=[...r.querySelectorAll('.on')],key=e=>e.classList[0]+[...r.querySelectorAll('g,circle')].indexOf(e.closest('g')||e),old=ROSE&&ROSE.day===day?ROSE.k:[],alle=on.map(key),zu=L=>{r.classList.remove('auf');on.forEach(e=>e.classList.remove('neu'));L.forEach((e,j)=>{e.classList.add('neu');e.style.setProperty('--i',j)})};
  let offen=old.length>0;zu(on.filter(e=>!old.includes(key(e))));if(offen)ROSE={day,k:old};
  roseIO=new IntersectionObserver(E=>{const q=E[E.length-1].intersectionRatio;if(q>=.55){if(!r.classList.contains('auf'))r.classList.add('auf');offen=true;ROSE={day,k:alle}}else if(q<=0&&offen){offen=false;ROSE={day,k:[]};zu(on)}},{threshold:[0,.55],rootMargin:`0px 0px -${Math.round($('.tabbar')?.offsetHeight||0)}px 0px`});roseIO.observe(r)}
function ringsAnim(anim,delay=0){document.querySelectorAll('[data-rg]').forEach(el=>{const k=el.dataset.rg,p=+el.dataset.p,from=anim==='enter'&&RINGP[k]==null?0:RINGP[k]??0;RINGP[k]=p;if(from===p||!el.animate||RM())return;
    const C=+el.getAttribute('stroke-dasharray');el.animate([{strokeDashoffset:C*(1-from)},{strokeDashoffset:C*(1-p)}],{duration:700,delay,fill:'backwards',easing:'cubic-bezier(.2,.8,.2,1)'})})}
function swipeRow(front,actions){return `<div class="swipe" data-swipe><div class="swipe-actions">${actions}</div><div class="swipe-front">${front}</div></div>`}
const sa=(cls,a,attrs,icon,label)=>`<button type="button" class="sa ${cls}" data-a="${a}" ${attrs}><i>${icon}</i>${label}</button>`;
function dayTitle(d){const t=today();return d===t?'Heute':d===addDays(t,1)?'Morgen':d===addDays(t,-1)?'Gestern':fmtShort(d)}
// weit weg oder lange her: mit Jahr, sonst liest man „5. Januar“ falsch
const dayJahr=d=>{const t=today();return d>addDays(t,300)||d<addDays(t,-300)?' '+d.slice(0,4):''};
const daysLabel=h=>h.freq==='weekly'||!h.days||h.days.length>=7?'':h.days.length===5&&[0,1,2,3,4].every(i=>h.days.includes(i))?'Mo–Fr':h.days.map(i=>DN[i]).join(', ');

/* --- Heute --- */
const curSel=()=>UI.sel||today();
// Kopf der Heute-Seite: Gruß und Datum, die Woche als Ringe, darunter der Spruch als Überschrift
function heuteTop(sel){const t=today(),ws=weekStart(sel),f0=sel>t,un=S.settings.userName,warn=notifWarn(),hr=new Date(NOW()).getHours(),gr=hr>=5&&hr<11?'Guten Morgen':hr>=17&&hr<23?'Guten Abend':'Hallo',C=2*Math.PI*18;let h='';
  for(let i=0;i<7;i++){const d=addDays(ws,i),f=d>t,p=f||!hasHabits(d)?0:dayScore(d);
    h+=`<button type="button" class="day${d===t?' today':''}${d===sel?' sel':''}${f?' fut':''}${p>=1?' full':''}" data-a="sel" data-d="${d}" aria-label="${fmtLong(d)}${f?'':', '+Math.round(p*100)+' Prozent'}"${d===sel?' aria-current="date"':''}><span class="dn">${DN[i]}</span><span class="dc"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/>${p>0?`<circle cx="20" cy="20" r="18" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-Math.min(1,p))).toFixed(1)}"/>`:''}</svg><b class="dd">${pdate(d).getDate()}</b></span></button>`}
  const nm=sel===t?(un?`${gr}, ${esc(un)}`:gr):sel===addDays(t,-1)?'Gestern':sel===addDays(t,1)?'Morgen':DL[wd(sel)],q=pickQuote(sel);
  return `<header class="top weekbar" data-wswipe><div class="titlebar"><button type="button" class="avatar${PIC?' pic':''}" data-a="settings" aria-label="Einstellungen${warn?', Hinweis zu Mitteilungen':''}">${PIC?'':initial()||ICO.gear}${warn?'<i class="dot"></i>':''}</button>
    <div class="tb-l"><h1>${nm}</h1><span class="sub">${sel===t?fmtMid(sel):`${Math.abs(pdate(sel)-pdate(t))<1.5*864e5?DN[wd(sel)]+', ':''}${pdate(sel).getDate()}. ${MN[pdate(sel).getMonth()]}${sel.slice(0,4)===t.slice(0,4)?'':' '+sel.slice(0,4)}`}${kUnter(sel)?`<br><b class="ksch">${esc(kUnter(sel).replace(/^f/,'F'))}</b>`:''}</span></div><div class="acts">${sel!==t?`<button type="button" class="txtbtn" data-a="sel" data-d="${t}">Heute</button>`:''}${dayRing(f0||!hasHabits(sel)?0:dayScore(sel),f0?null:prayerDay(sel)?.avg??null,f0)}</div></div>
    <div class="days">${h}</div>${q?quoteHTML(q,sel):''}</header>`}
// kleiner Tagesring: außen alles erledigt (weiß), innen Gebet pünktlich (gelb)
function dayRing(p,g,fut){const C=2*Math.PI*23.5,c=2*Math.PI*17,pc=Math.round(p*100),arc=(k,r,L,v,st,w)=>v>0?`<circle data-rg="${k}" data-p="${v}" cx="27" cy="27" r="${r}" stroke="${st}" stroke-width="${w}" stroke-dasharray="${L.toFixed(2)}" stroke-dashoffset="${(L*(1-Math.min(1,v))).toFixed(2)}" transform="rotate(-90 27 27)"/>`:'';
  return `<button type="button" class="dring" data-a="recap" ${fut?'disabled ':''}aria-label="${fut?'Noch nichts erledigt':`Dein Tag: ${pc} Prozent${g==null?'':`, Gebet ${Math.round(g*100)} Prozent pünktlich`}`}"><svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="23.5" stroke="rgba(255,255,255,.28)" stroke-width="5"/>${arc('d',23.5,C,p,'#fff',5)}${g==null?'':`<circle cx="27" cy="27" r="17" stroke="rgba(255,213,102,.3)" stroke-width="3"/>${arc('g',17,c,g,'#FFD566',3)}`}</svg><b>${fut?'–':pc}</b></button>`}
// Fensterrose mit Zahlen: Habits und Gebet des Tages, Training der Woche
const RIC={h:'<path d="M8 1.2L13 4.8v6.4L8 14.8 3 11.2V4.8z"/>',p:'<path d="M8 .8l2.1 4.7 5.1.5-3.8 3.4 1.1 5L8 11.8l-4.5 2.6 1.1-5L.8 6l5.1-.5z"/>',t:'<path d="M2.2 11.5a7 7 0 0 1 11.6 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'};
function ringRows(sel){const t=today(),pd=prayerDay(sel),rows=[];let H=[],P=null,T=null;
  const hs=active(sel).filter(x=>x.freq==='daily'&&!(pd&&x===pd.x)),all=active(sel).filter(x=>x.freq==='daily');
  if(hs.length){const dn=hs.filter(x=>isDone(x,sel)).length;H=hs.map(x=>Math.min(1,frac(x,sel)));rows.push(['h','Habits',sel===t?(dn===hs.length?'alle erledigt':(hs.length-dn)+' offen'):'erledigt',dn,hs.length,'data-a="tab" data-t="habits"'])}
  if(pd){const n=pd.items.filter(i=>i.tk).length;P=pd.items.map(i=>!!i.tk);rows.push(['p','Gebet',pd.avg==null?'noch nichts fällig':Math.round(pd.avg*100)+' % pünktlich',n,5,'data-a="gstat"'])}
  if(TR()){const C=weekCounts(weekStart(sel)),k=C.kd+C.ld,g=C.kp+C.lp;if(g||k){T=[k,g||k];rows.push(['t','Training','diese Woche',k,g||k,'data-a="tab" data-t="training"'])}}
  if(!rows.length)return '';
  const cheer=sel===t&&all.length&&all.every(x=>isDone(x,t))?`<div class="cheer" data-sit="done">${ICO.star}<span><b>Alles geschafft.</b>${S.settings.sit.on?' '+esc(sitText('done')):''}</span></div>`:'';
  return `<div class="hero">${rose(H,P,T,Math.round(dayScore(sel)*100),rows.map(r=>`${r[1]} ${r[3]} von ${r[4]}`).join(', '))}<div class="hstats">${rows.map(([c,n,sub,v,T,a])=>`<button type="button" class="r-${c}" ${a}><svg viewBox="0 0 16 16" aria-hidden="true">${RIC[c]}</svg><span class="lb">${n}<small>${sub}</small></span><span class="v num">${v}<small>/${T}</small></span></button>`).join('')}</div>${cheer}</div>`}
function vHeute(){
  const t=today(),sel=curSel(),fut=sel>t,e=dayGet(sel)||{};
  let h=heuteTop(sel);
  if(fut)h+=`<div class="futnote">Hier planst du voraus. Abhaken geht ${sel===addDays(t,1)?'ab morgen':'an diesem Tag'}.</div>`;
  if(sel===t)h+=weekCardHeute(t)+pnTipp();
  // Habits: das Herzstück, das Gebet als Erstes mit eigener Karte
  const pc=prayerCard(sel,fut),pd=pc?prayerDay(sel):null,all=active(sel),hs=all.filter(x=>!(pd&&x===pd.x)),op=all.filter(x=>x.freq==='daily'?!isDone(x,sel):sel===t&&!!missOf(x,t)).length; // Wochen-Habits zählen erst, wenn es knapp wird
  const pill=!all.length?'':fut?`<span class="pill">${all.length} geplant</span>`:op?`<span class="pill">${op} offen</span>`:`<span class="pill ok">${ICO.check}erledigt</span>`;
  h+=`<section class="sec main" id="habits"><div class="sec-h"><div class="row"><h2>Habits</h2>${pill}</div><div class="right">${all.length?`<button type="button" class="mini" data-a="hnew" aria-label="Neuer Habit">${ICO.plus}</button>`:''}<button type="button" class="link quiet" data-a="tab" data-t="habits">Alle${ICO.right}</button></div></div>${pc}`;
  if(hs.length)h+=`<div class="hlist">${hs.map(x=>habitRow(x,sel,fut)).join('')}</div>`;
  else if(!S.habits.some(x=>!x.archived))h+=`<button type="button" class="addrow glass press" data-a="hnew">${ICO.plus}Ersten Habit anlegen</button>`;
  h+='</section>'+heuteEssen(sel)+heuteTraining(sel);
  h+=heuteKal(sel);
  // Aufgaben
  const td=dayTodos(sel),openTd=td.filter(x=>!x.done).length;
  h+=`<section class="sec"><div class="sec-h"><div class="row"><h2>Aufgaben</h2>${openTd?`<span class="pill">${openTd} offen</span>`:''}</div><button type="button" class="link quiet" data-a="tab" data-t="aufgaben">Alle${ICO.right}</button></div><div class="list" style="--li:50px">${td.map(x=>todoRow(x,fut,1)).join('')}${quickAdd(sel===t?'':sel)}</div></section>`;
  // eingetragener Wochenplan
  const tl=timeline(sel);
  if(tl.length)h+=`<section class="sec"><h2>Tagesplan</h2><div class="list" style="--li:75px">${tl.map(it=>tlItem(it,sel,fut)).join('')}</div></section>`;
  // Abschluss des Tages: Ringe, Stimmung, ein Satz
  if(!fut){const notes=Array.isArray(e.n)?e.n:[];
    h+=`<section class="sec" id="recap"><div class="sec-h"><h2>${sel===t?'Dein Tag':'Der Tag'}</h2><span class="saved" data-saved="okay"></span></div><div class="card glass daycard" id="moodcard">${ringRows(sel)}
      <div class="moodbox"><span class="label">Wie war ${sel===t?'dein':'der'} Tag?</span><div class="mood${e.mood?' set':''}">${MOODS.map((m,i)=>`<button type="button" class="${e.mood===i+1?'on':''}" style="--mc:${MOODC[i]}" data-a="mood" data-d="${sel}" data-v="${i+1}" aria-label="Stimmung ${i+1} von 5" aria-pressed="${e.mood===i+1}">${moodIc(i+1)}</button>`).join('')}</div></div>
      <div class="jr"><input class="field" id="f-okay" data-f="okay" data-d="${sel}" value="${esc(e.okay||'')}" placeholder="Ein Satz zum Tag" aria-label="Ein Satz zum Tag" autocomplete="off" enterkeyhint="done"></div>
      <ul class="nlist" id="nlist">${notes.map(n=>noteLi(n,sel)).join('')}</ul>
      <div class="jr" id="note-add"${e.okay||notes.length?'':' hidden'}><input class="field" id="f-note" data-note="1" data-d="${sel}" placeholder="Weitere Notiz" aria-label="Notiz hinzufügen" autocomplete="off" enterkeyhint="enter" maxlength="300"></div></div></section>`}
  return h}
const noteLi=(n,d)=>`<li data-nid="${esc(n.id)}"><span class="nt">${esc(n.t)}</span><button type="button" class="nx" data-a="ndel" data-d="${d}" data-id="${esc(n.id)}" aria-label="Notiz löschen">${ICO.x}</button></li>`;
function addNote(d,input){const v=(input.value||'').trim();if(!v)return;const e=dayEnsure(d);if(!Array.isArray(e.n))e.n=[];const n={id:'n-'+newId(),t:v.slice(0,300)};e.n.push(n);touch(mkey(d),300);
  input.value='';const ul=$('#nlist');if(ul)ul.insertAdjacentHTML('beforeend',noteLi(n,d));}
function dayHash(d){let h=0;for(const c of d)h=(h*31+c.charCodeAt(0))>>>0;return h}
function quoteHTML(q,d){const v=q.type==='vers',L=q.t.length;
  return `<button type="button" class="quote${v?' vers':''}" data-a="qnext" data-d="${d}" data-k="${esc(q.id)+d}" aria-label="${v?'Vers':'Satz'} des Tages, antippen für den nächsten: ${esc(q.t)}"><span class="ql" aria-hidden="true"><i></i><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 .8 15.3 4H20v4.7L23.2 12 20 15.3V20h-4.7L12 23.2 8.7 20H4v-4.7L.8 12 4 8.7V4h4.7zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/></svg><i></i></span><span class="qt${L>150?' l':L>64?' m':''}">${q.t.trim().split(/\s+/).map(w=>`<span>${esc(w)}</span>`).join(' ')}</span>${q.src?`<span class="qs">${esc(q.src)}</span>`:''}</button>`}
// Ein neuer Spruch schreibt sich Wort für Wort: einmal nach dem App-Start, an einem neuen Tag oder beim Weitertippen. Zeichnet die Seite dabei neu, läuft es an derselben Stelle weiter.
let QA=null;
function quoteAnim(){const q=document.querySelector('.quote');if(!q)return;const k=q.dataset.k,W=[...q.querySelectorAll('.qt span')],dt=Math.min(62,1100/W.length),t=performance.now();if(!QA||QA.k!==k)QA={k,t0:t};const el=t-QA.t0;if(RM()||!q.animate||el>2400)return;
  const A=(n,f,o)=>{if(!n)return;const a=n.animate(f,{fill:'backwards',easing:'cubic-bezier(.2,.7,.2,1)',...o});a.currentTime=el},L=q.querySelectorAll('.ql i');
  L.forEach(i=>A(i,[{transform:'scaleX(0)'},{transform:'none'}],{duration:800,delay:120}));A(q.querySelector('.ql svg'),[{opacity:0,transform:'rotate(-90deg) scale(.4)'},{opacity:1,transform:'none'}],{duration:700,delay:60});
  W.forEach((w,i)=>A(w,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:560,delay:300+i*dt}));A(q.querySelector('.qs'),[{opacity:0},{opacity:1}],{duration:500,delay:420+W.length*dt})}
// ausgeblendet (settings.qaus) heißt überall: Heute und Widgets fragen nur hier. In Mitteilungen stehen keine
function pickQuote(d){const n=S.quotes.length;if(!n||S.settings.qaus)return null;return S.quotes[(dayHash(d)+(UI.qOff[d]||0))%n]}
// Wie viele geplante Tage in Folge fehlt ein täglicher Habit (bis gestern)? last = zuletzt erledigt
function missedRun(x,t){let n=0,d=addDays(t,-1);for(let i=0;i<400&&d>=x.created;i++,d=addDays(d,-1)){if(!scheduled(x,d))continue;if(isDone(x,d))return {n,last:d};n++}return {n,last:null}}
// Was ist liegen geblieben? Steht direkt am Habit und zählt weiter, bis er abgehakt ist – auch am 3., 10. oder 40. Tag.
// {c: 1 = einmal, 2 = öfter, t: Text, n: Anzahl}; Wochen-Habits, sobald das Wochenziel knapp wird
function missOf(x,t){if(x.archived||x.created>=t||isDone(x,t))return null;
  if(x.freq==='daily'){if(!scheduled(x,t))return null;const n=missedRun(x,t).n;return !n?null:{c:n>1?2:1,n,t:x.days?.length<7?`zuletzt ${n}× ausgelassen`:n===1?'gestern ausgelassen':`seit ${n} Tagen offen`}}
  const c=weekCount(x,weekStart(t),t),need=x.target-c,left=6-wd(t);return need>0&&need>left?{c:1,n:need,w:1,t:need>left+1?`${c} von ${x.target}, Woche fast vorbei`:`${c} von ${x.target}, noch ${need}× bis Sonntag`}:null}
function dayTodos(sel){const t=today();
  const L=sel===t?S.todos.filter(x=>(!x.done&&(!x.due||x.due<=t))||(x.done&&x.doneAt===t&&(!x.due||x.due<=t))):S.todos.filter(x=>x.due===sel);
  return L.sort(todoSort)}
// eingetragener Wochenplan des Tages, dazu Aufgaben mit Uhrzeit stehen bereits unter „Aufgaben“
function timeline(d){return (S.plan.days?.[wd(d)]||[]).map((it,i)=>({time:validTime(it.t?.slice(0,5))||'',label:it.t||'',x:it.x,i})).sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'))}
function tlItem(it,d,fut){const dn=(dayGet(d)?.p||[]).includes(it.i);return `<div class="tl-item${dn?' done':''}"><span class="t num">${esc(it.label||'–')}</span><span class="x2">${esc(it.x)}</span><button type="button" class="check${dn?' on':''}" data-a="ptick" data-d="${d}" data-i="${it.i}" aria-label="Erledigt" ${fut?'disabled':''}>${dn?CHECK:''}</button></div>`}

// Farbe je Habit: passend zum Symbol, sonst fest aus der Kennung
const HCOL={'🤲':'g','📖':'g','🥗':'g','✅':'g','💧':'b','📝':'b','🏋️':'r','🎯':'r','💊':'r','🤍':'r','🏃':'o','📚':'o','🚶':'t','🧘':'t','🧪':'t','⏰':'y','🌙':'p','📵':'p'};
const hcol=x=>`var(--c-${HCOL[x.emoji]||'gbortyp'[dayHash(String(x.id))%7]})`;
function habitRow(x,d,locked){
  const v=hv(x,d),T=tgt(x,d),dn=v>=T,raw=hraw(x,d),dis=locked?'disabled':'',st=locked||d!==today()?0:streak(x);
  const ms=!locked&&d===today()?missOf(x,d):null,bits=[];if(ms)bits.push(`<span class="miss" data-n="${ms.n}">${ms.t}</span>`);if(x.time)bits.push(esc(x.time));
  if(x.freq==='weekly'&&!ms){const c=weekCount(x,weekStart(d),d),W=wziel(x,weekStart(d));bits.push(c>=W?'<span style="color:var(--ok-t)">Wochenziel geschafft</span>':st>=3?`${c} von ${W}`:`${c} von ${W} diese Woche`)};
  if(st>=3)bits.push(`<span class="fl">${ICO.flame}${st} ${x.freq==='weekly'?'Wochen':'Tage'}${dn&&st===bestStreak(x)?', Bestserie':''}</span>`);
  const sub=bits.join('<i style="opacity:.5;font-style:normal">·</i>');
  let ctrl='',below='';
  const cring=(a,lbl)=>{const C=131.95;return `<button type="button" class="cring${dn?' on':''}" ${a} data-h="${esc(x.id)}" data-d="${d}" aria-label="${lbl}" ${dis}><svg class="r" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="21"/><circle cx="23" cy="23" r="21" stroke-dasharray="${C}" stroke-dashoffset="${(C*(1-Math.min(1,v/T))).toFixed(1)}"${v?'':' stroke="none" style="stroke:none"'}/></svg>${dn?ICO.check:v?v:ICO.plus}</button>`};
  if(x.freq==='daily'&&x.labels?.length){const on=Array.isArray(raw)?raw:[],isP=isPrayerH(x);
    below=`<div class="chips">${x.labels.map((l,i)=>`<button type="button" class="chip${on.includes(i)?' on':''}" data-a="lab" data-h="${esc(x.id)}" data-d="${d}" data-i="${i}" aria-pressed="${on.includes(i)}" ${dis}>${esc(l)}</button>`).join('')}</div>`;
    if(isP&&!PS().city)below+=`<button type="button" class="link" style="margin-left:47px;align-self:flex-start" data-a="pcity" data-m="home">Stadt für Gebetszeiten wählen</button>`;
    ctrl=`<span class="cnt num" style="font-size:18px;color:var(--muted)">${v}/${T}</span>`}
  else if(x.freq==='daily'&&T>1)ctrl=`${v?`<button type="button" class="cmin" data-a="dec" data-h="${esc(x.id)}" data-d="${d}" aria-label="Weniger" ${dis}>${ICO.minus}</button>`:''}${cring('data-a="inc"',`${esc(x.name)}: ${v} von ${T}, eins mehr`)}`;
  else ctrl=`<button type="button" class="circle${dn?' on':''}" data-a="tog" data-h="${esc(x.id)}" data-d="${d}" aria-label="${esc(x.name)} abhaken" aria-pressed="${dn}" ${dis}>${dn?CHECK:''}</button>`;
  return `<div class="hrow${dn?' done':''}${locked?' locked':''}${ms?' m'+ms.c:''}" style="--c:${hcol(x)}"><div class="top-r"><span class="emo" style="--c:inherit">${esc(x.emoji||'•')}</span><button type="button" class="hname" data-a="hopen" data-h="${esc(x.id)}">${esc(x.name)}${sub?`<small>${sub}</small>`:''}</button>${ctrl}</div>${below}</div>`}

/* --- Habits: Woche, Liste, Monat, Gebet --- */
function weekPanel(){const t=today(),ws=UI.statW||weekStart(t),cur=ws===weekStart(t),dsd=pdate(ws),de=pdate(addDays(ws,6));
  const avgOf=w=>{let s=0,n=0;for(let i=0;i<7;i++){const d=addDays(w,i);if(d>t)break;if(!hasHabits(d))continue;s+=dayScore(d);n++}return n?Math.round(s/n*100):null};
  const A=avgOf(ws),B=avgOf(addDays(ws,-7)),df=A!=null&&B!=null?A-B:null;let bars='';
  for(let i=0;i<7;i++){const d=addDays(ws,i),f=d>t,p=f?0:Math.round(dayScore(d)*100);
    bars+=`<button type="button" class="bcol${d===t?' today':''}${f?' fut':''}" data-a="openday" data-d="${d}" aria-label="${fmtLong(d)}: ${f?'noch offen':p+' Prozent'}"><span class="btrack"><i style="height:${p}%"></i></span><span class="bl">${DN[i]}</span></button>`}
  return `<div class="wkp"><div class="row between" style="align-items:flex-end"><div><span class="label">${cur?'Diese Woche':`${dsd.getDate()}. ${MS[dsd.getMonth()]} – ${de.getDate()}. ${MS[de.getMonth()]}`}</span><div class="row" style="align-items:baseline;gap:12px;margin-top:6px"><div class="bigpct">${A==null?'–':A}<small>%</small></div>${df!=null?`<span class="trend ${df>=0?'up':'dn'}">${df>0?'+':df<0?'−':'±'}${Math.abs(df)} zur Vorwoche</span>`:''}</div></div><div class="wknav"><button type="button" class="rbtn" data-a="statw" data-dir="-1" aria-label="Vorherige Woche">${ICO.left}</button><button type="button" class="rbtn" data-a="statw" data-dir="1" aria-label="Nächste Woche"${cur?' disabled':''}>${ICO.right}</button></div></div><div class="bars">${bars}</div></div>`}
function monthPanel(){const t=today(),M=UI.statM||t.slice(0,7),[yy,mm]=M.split('-').map(Number),dim=new Date(yy,mm,0).getDate();
  let n=0,sum=0,full=0,act=0;for(let i=1;i<=dim;i++){const d=`${M}-${pad(i)}`;if(d>t||!hasHabits(d))continue;const sc=dayScore(d);n++;sum+=sc;if(sc>=1)full++;if(sc>0)act++}
  return `<section class="sec"><h2>Monat</h2><div class="card glass stack" style="gap:18px">${monthNav(M,'statm')}${dayCal(M)}
    <div class="kpis"><div class="kpi"><b>${n?Math.round(sum/n*100):0}<small>%</small></b><span>im Schnitt</span></div><div class="kpi"><b>${full}</b><span>volle Tage</span></div><div class="kpi"><b>${act}</b><span>aktive Tage</span></div></div></div></section>`}
function habitCard(x){const t=today(),wk=x.freq==='weekly',ws=weekStart(t),s=streak(x),meta=[wk?`${weekCount(x,ws,t)} von ${x.target} diese Woche`:tgt(x)>1&&!x.labels.length?`${x.target}× täglich`:daysLabel(x)||'Täglich',x.time].filter(Boolean).join(' · ');
  const wk7=DN.map((n,i)=>{const d=addDays(ws,i);return d>t?'<i class="fut"></i>':d<x.created||(!wk&&!scheduled(x,d))?'<i class="off"></i>':`<i style="--p:${Math.round(frac(x,d)*100)}"></i>`}).join('');
  return swipeRow(`<div class="hcard" data-a="hopen" data-h="${esc(x.id)}" role="button" tabindex="0" aria-label="${esc(x.name)} öffnen" style="--c:${hcol(x)}"><span class="emo" style="--c:inherit">${esc(x.emoji||'•')}</span><span class="hname">${esc(x.name)}<small>${esc(meta)}</small></span><span class="rt"><span class="flame${s?'':' zero'}" aria-label="Serie ${s}">${ICO.flame}${s}</span><span class="wd7" aria-hidden="true">${wk7}</span></span></div>`,
    sa('sa-del','hdelq',`data-h="${esc(x.id)}"`,IC.del,'Löschen')+sa('sa-arch','harchq',`data-h="${esc(x.id)}"`,IC.arch,'Archivieren')+sa('sa-edit','heditq',`data-h="${esc(x.id)}"`,IC.edit,'Ändern'))}
function vHabits(){const list=S.habits.filter(x=>!x.archived),arch=S.habits.filter(x=>x.archived),sort=UI.hsort&&list.length>1;
  const W=list.length&&!sort?weekPanel():'';
  let h=`<header class="top"><div class="head"><div><h1>Habits</h1>${sort?'<span class="sub">Am Griff ziehen, gilt auch auf Heute</span>':''}</div><div class="acts">${sort?`<button type="button" class="txtbtn pri" data-a="hsort">Fertig</button>`:`${list.length>1?`<button type="button" class="iconbtn" data-a="hsort" aria-label="Reihenfolge ändern">${SORTIC}</button>`:''}<button type="button" class="iconbtn pri" data-a="hnew" aria-label="Neuer Habit">${ICO.plus}</button>`}</div></div>${W}</header>`;
  if(sort)return h+vHabitSort(list);
  if(!list.length)h+=`<div class="card glass empty">${ICO.star}<b>Womit fängst du an?</b><span class="muted">Ein kleiner Habit, jeden Tag, reicht für den Anfang.</span><button type="button" class="btn pri" data-a="hnew" style="margin-top:8px">Habit anlegen</button></div>`;
  else h+=`<div class="list">${list.map(habitCard).join('')}</div>`+monthPanel()+vPStats();
  if(arch.length){h+=`<section class="sec"><button type="button" class="link quiet" data-a="togarch" style="align-self:flex-start">Archiv (${arch.length})${UI.showArch?ICO.up:ICO.down}</button>`;
    if(UI.showArch)h+=`<div class="list">${arch.map(x=>swipeRow(`<div class="todo" data-a="hopen" data-h="${esc(x.id)}" role="button" tabindex="0"><span class="emo">${esc(x.emoji)}</span><span class="tt"><b>${esc(x.name)}</b></span></div>`,
      sa('sa-del','hdelq',`data-h="${esc(x.id)}"`,IC.del,'Löschen')+sa('sa-ok','harchq',`data-h="${esc(x.id)}"`,IC.undo,'Zurückholen'))).join('')}</div>`;h+='</section>'}
  return h}

/* --- calendars --- */
function monthNav(M,a){const [yy,mm]=M.split('-').map(Number);return `<div class="row between"><button type="button" class="rbtn" data-a="${a}" data-dir="-1" aria-label="Vorheriger Monat">${ICO.left}</button><b style="font-size:16.5px;font-weight:650">${MN[mm-1]} ${yy}</b><button type="button" class="rbtn" data-a="${a}" data-dir="1" aria-label="Nächster Monat"${M>=today().slice(0,7)?' disabled':''}>${ICO.right}</button></div>`}
function calCells(M,fn){const [yy,mm]=M.split('-').map(Number),first=`${M}-01`,dim=new Date(yy,mm,0).getDate();
  let cells=DN.map(d=>`<span class="wd">${d}</span>`).join('');
  for(let i=0;i<wd(first);i++)cells+=`<span class="mcell blank"></span>`;
  for(let i=1;i<=dim;i++)cells+=fn(`${M}-${pad(i)}`,i);
  return `<div class="cal">${cells}</div>`}
function habitCal(x,M){const t=today();return calCells(M,(d,i)=>{
  let cls='mcell',p=Math.round(frac(x,d)*100);const td=d===t?' today':'';
  if(d>t)return `<span class="${cls} fut${td}"><span>${i}</span></span>`;
  if(!scheduled(x,d))return `<span class="${cls} off${td}"><span>${i}</span></span>`;
  if(p>=100)cls+=' full';
  return `<button type="button" class="${cls}${td}" style="--p:${p}" data-a="calday" data-h="${esc(x.id)}" data-d="${d}" aria-label="${fmtLong(d)}"><span>${i}</span></button>`})}
function dayCal(M){const t=today();return calCells(M,(d,i)=>{
  const f=d>t,p=f?0:Math.round(dayScore(d)*100),td=d===t?' today':'';let cls='mcell'+(f?' fut':'')+(p>=100&&hasHabits(d)?' full':'');
  return `<button type="button" class="${cls}${td}" style="--p:${p}" data-a="openday" data-d="${d}" aria-label="${fmtLong(d)} öffnen"><span>${i}</span></button>`})}

/* --- habit detail page --- */
function pHabit(){const x=S.habits.find(q=>q.id===UI.page.id);if(!x){UI.page=null;UI.stack=[];return vHabits()}
  const M=UI.calM||today().slice(0,7),mr=monthRate(x,M),wk=x.freq==='weekly',meta=[wk?`${x.target}× pro Woche`:(tgt(x)>1&&!x.labels.length?`${tgt(x)}× täglich`:'')||daysLabel(x)||'Täglich',x.time?x.time+' Uhr':''].filter(Boolean).join(' · ');
  return `<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><span></span><button type="button" class="r txtbtn sec2" data-a="heditq" data-h="${esc(x.id)}">Bearbeiten</button></div>
  <div class="phero"><span class="emo">${esc(x.emoji)}</span><h1>${esc(x.name)}</h1><span class="muted">${esc(meta)}</span></div>
  <div class="card glass"><div class="kpis"><div class="kpi"><b>${ICO.flame}${streak(x)}</b><span>${wk?'Wochen':'Tage'} Serie</span></div><div class="kpi"><b>${bestStreak(x)}</b><span>Beste Serie</span></div><div class="kpi"><b>${mr==null?'–':mr+'<small>%</small>'}</b><span>${MN[+M.slice(5)-1]}</span></div></div></div>
  <div class="card glass stack" style="gap:16px">${monthNav(M,'calm')}${habitCal(x,M)}<span class="hint" style="text-align:center">${isPrayerH(x)?'Tippe auf einen Tag, um ihn zu öffnen.':'Tippe auf einen Tag, um ihn nachzutragen.'}</span></div>
  <div class="list set flat"><button type="button" class="srow" data-a="harchq" data-h="${esc(x.id)}"><span class="sx">${x.archived?'Aus dem Archiv zurückholen':'Archivieren'}</span></button><button type="button" class="srow" data-a="hdelq" data-h="${esc(x.id)}" style="color:var(--crit)"><span class="sx">Habit löschen</span></button></div>`}

/* --- habit form page --- */
const TPL=[
  {name:'Beten',emoji:'🤲',freq:'daily',target:5,labels:['Fajr','Dhuhr','Asr','Maghrib','Isha']},
  {name:'Quran lesen',emoji:'📖',freq:'daily',target:1},
  {name:'1 Seite lesen',emoji:'📚',freq:'daily',target:1},
  {name:'Training',emoji:'🏋️',freq:'weekly',target:3},
  {name:'Laufen',emoji:'🏃',freq:'weekly',target:2},
  {name:'Spazieren gehen',emoji:'🚶',freq:'daily',target:1},
  {name:'Wasser trinken',emoji:'💧',freq:'daily',target:6},
  {name:'Gesund essen',emoji:'🥗',freq:'daily',target:1},
  {name:'Handy weg vom Bett',emoji:'📵',freq:'daily',target:1},
  {name:'Früh schlafen',emoji:'🌙',freq:'daily',target:1},
  {name:'Supplements',emoji:'💊',freq:'daily',target:1},
  {name:'Lernen',emoji:'🧪',freq:'daily',target:1}];
const EMO=['✅','🤲','📖','📚','🏋️','🏃','🚶','💧','🥗','📵','🌙','⏰','💊','🧪','🧘','📝','🎯','🤍'];
function lastGrapheme(v){v=String(v||'').trim();if(!v)return '';try{if(Intl.Segmenter){const g=[...new Intl.Segmenter('de',{granularity:'grapheme'}).segment(v)];return g[g.length-1].segment}}catch(e){}const a=Array.from(v);return a[a.length-1]}
const labelList=s=>String(s||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,12);
function pHForm(){const f=UI.page,isNew=!f.id,hasLab=f.freq==='daily'&&labelList(f.labels).length>0;
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>${isNew?'Neuer Habit':'Bearbeiten'}</h2><button type="button" class="r txtbtn pri" data-a="hsave">${isNew?'Anlegen':'Sichern'}</button></div>
  ${isNew?`<div class="tpls">${TPL.map((t,i)=>`<button type="button" class="tpl press" data-a="tpl" data-i="${i}"><span>${t.emoji}</span>${esc(t.name)}</button>`).join('')}</div>`:''}
  <div class="row" style="gap:12px"><span class="emo" id="emo-prev" style="width:54px;height:54px;font-size:28px">${esc(f.emoji)}</span><input class="tinput" id="h-name" data-ff="name" value="${esc(f.name)}" placeholder="Name, z. B. Quran lesen" aria-label="Name" maxlength="40" autocomplete="off" enterkeyhint="done" style="min-height:56px;font-size:18px;font-weight:600"></div>
  <div class="fgroup"><div class="emojis">${EMO.map(e=>`<button type="button" class="${f.emoji===e?'on':''}" data-a="emo" data-e="${e}">${e}</button>`).join('')}<input class="tinput emoinput" id="h-emo" data-emo="1" value="${EMO.includes(f.emoji)?'':esc(f.emoji)}" placeholder="…" autocomplete="off" aria-label="Eigenes Emoji eintippen" style="width:auto"></div></div>
  <div class="fgroup"><span class="label">Wann</span><div class="seg"><button type="button" class="${f.freq==='daily'?'on':''}" data-a="freq" data-v="daily">An festen Tagen</button><button type="button" class="${f.freq==='weekly'?'on':''}" data-a="freq" data-v="weekly">X-mal pro Woche</button></div>
  ${f.freq==='daily'?`<div class="daypick" style="margin-top:6px">${DN.map((n,i)=>`<button type="button" class="${f.days.includes(i)?'on':''}" data-a="hday" data-i="${i}" aria-pressed="${f.days.includes(i)}">${n}</button>`).join('')}</div>`:''}</div>
  <div class="list set flat"><div class="srow" id="tgtbox" ${hasLab?'hidden':''}><span class="sx">${f.freq==='daily'?'Mal am Tag':'Tage pro Woche'}</span><div class="stepper"><button type="button" class="cbtn" data-a="tgt" data-dir="-1" aria-label="Weniger">−</button><b id="tgtval">${f.target}</b><button type="button" class="cbtn" data-a="tgt" data-dir="1" aria-label="Mehr">+</button></div></div>
    <label class="srow" for="h-time"><span class="sx">Erinnerung um<small>Optional. Kommt nur, wenn noch offen.</small></span><input class="tinput" type="time" id="h-time" data-ff="time" value="${esc(f.time||'')}" style="width:auto;min-width:74px"><button type="button" class="nx" data-a="clr" data-t="h-time" aria-label="Uhrzeit entfernen">${ICO.x}</button></label></div>
  ${f.freq==='daily'?`<div class="fgroup"><label class="label" for="h-labels">Einzelne Schritte, optional</label><input class="tinput" id="h-labels" data-ff="labels" value="${esc(f.labels)}" placeholder="z. B. Morgens, Mittags, Abends" autocomplete="off" enterkeyhint="done"></div>`:''}`}

/* --- Aufgaben --- */
const PR={h:'Hoch',n:'Normal',l:'Niedrig'},PW={h:0,n:1,l:2};
function todoSort(a,b){const da=a.due||'9999-99-99',dbb=b.due||'9999-99-99';if(da!==dbb)return da<dbb?-1:1;const ta=a.time||'99:99',tb=b.time||'99:99';if(ta!==tb)return ta<tb?-1:1;return PW[a.prio||'n']-PW[b.prio||'n']}
// page = Zeile auf der Seite „Aufgaben“: Datum steht rechts, die Farbe des Kästchens zeigt die Priorität
function todoRow(x,locked,noDate,page){const t=today(),m=[],p=x.prio||'n',late=!x.done&&x.due&&x.due<t;let r='';
  if(page){if(x.due&&!(noDate&&x.due===t))r=late?fmtShort(x.due).slice(4)+dayJahr(x.due):x.due===t?'Heute':dayTitle(x.due)+dayJahr(x.due);if(x.time)r+=(r?', ':'')+x.time}
  else{if(late)m.push('Überfällig seit '+fmtShort(x.due)+dayJahr(x.due));else if(x.due&&(!noDate||x.due>t))m.push(x.due===t?'Heute':dayTitle(x.due)+dayJahr(x.due));if(x.time)m.push(x.time+' Uhr')}
  return swipeRow(`<div class="todo${x.done?' done':''}"><button type="button" class="check p-${p}${x.done?' on':''}" data-a="tdone" data-id="${esc(x.id)}" aria-label="${esc(x.title)} erledigt, Priorität ${PR[p]}" aria-pressed="${x.done}" ${locked?'disabled':''}>${x.done?CHECK:''}</button><button type="button" class="tt" data-a="tedit" data-id="${esc(x.id)}"><b>${esc(x.title)}</b>${m.length?`<span class="${late?'over':''}">${esc(m.join(' · '))}</span>`:''}</button>${r?`<span class="td${late?' over':''}">${esc(r)}</span>`:''}${!page&&!x.done&&p==='h'?`<span class="flag" title="Wichtig">${ICO.flag}</span>`:''}</div>`,
    sa('sa-del','tdelq',`data-id="${esc(x.id)}"`,IC.del,'Löschen')+sa('sa-edit','tedit',`data-id="${esc(x.id)}"`,IC.edit,'Ändern'))}
// Aufgabe tippen, Enter – fertig. Auf Heute landet sie im gezeigten Tag, unter „Aufgaben“ entscheidet die Auswahl.
const quickAdd=d=>`<div class="qadd"><button type="button" class="plus" data-a="qtodo" aria-label="Aufgabe hinzufügen">${ICO.plus}</button><input class="field" id="f-quick" data-quick="${d==null?'page':d||'heute'}" placeholder="Neue Aufgabe" aria-label="Neue Aufgabe" maxlength="120" autocomplete="off" enterkeyhint="done"></div>`;
function addQuick(){const i=$('#f-quick');if(!i)return;const v=(i.value||'').trim();if(!v){i.focus();return}const m=i.dataset.quick,q=UI.qa,t=today();if(UI.prio&&UI.prio!==(m==='page'&&q.imp?'h':'n'))UI.prio=''; // sonst wäre die neue Aufgabe durch den Filter versteckt
  const due=m==='page'?(q.due===''?null:addDays(t,+q.due)):m==='heute'?t:m;
  S.todos.push(normTodo({id:'t-'+newId(),title:v.slice(0,120),prio:m==='page'&&q.imp?'h':'n',due,done:false,created:t}));if(m==='page')q.imp=false;
  touch('state',200);i.value='';i.blur();render()}
// Ein Satz statt einer Tabelle: was heute noch ansteht
const ZW=['','eine','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'];
const taskLine=(left,open)=>left===1?'Noch eine Sache':left?`Noch ${ZW[left]||left} Dinge`:open?'Heute ist frei':S.todos.length?'Alles erledigt':'Kopf frei';
// flacher Bogen, der sich mit jeder erledigten Aufgabe füllt
function taskBow(p){const R=300,A=Math.asin(140/R),L=2*R*A,a=-A+2*A*p,x=150+R*Math.sin(a),y=6+R-R*Math.cos(a),d='M10 40.7A300 300 0 0 1 290 40.7';
  return `<svg class="bow" viewBox="0 0 300 48" aria-hidden="true"><path d="${d}"/>${p>0?`<path d="${d}" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${(L*(1-p)).toFixed(1)}"/>`:''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8.5"/></svg>`}
function vAufgaben(){const t=today(),open=S.todos.filter(x=>!x.done).sort(todoSort),q=UI.qa,wk=addDays(t,7),F=UI.prio,pr=x=>x.prio||'n',show=F?open.filter(x=>pr(x)===F):open;
  const over=open.filter(x=>x.due&&x.due<t).length,due=open.filter(x=>x.due===t).length,dt=S.todos.filter(x=>x.done&&x.doneAt===t).length,all=dt+over+due;
  const G=[['Überfällig',show.filter(x=>x.due&&x.due<t),'over'],['Heute',show.filter(x=>x.due===t)],['Nächste 7 Tage',show.filter(x=>x.due&&x.due>t&&x.due<=wk)],['Später',show.filter(x=>x.due&&x.due>wk)],['Ohne Datum',show.filter(x=>!x.due)]].filter(g=>g[1].length);
  let h=`<header class="top"><div class="head"><h1>Aufgaben</h1><div class="acts"><button type="button" class="iconbtn pri" data-a="tnew" aria-label="Neue Aufgabe">${ICO.plus}</button></div></div>
    <div class="day-line${all?'':' leer'}"><span class="ql">Für heute</span><span class="big">${taskLine(over+due,open.length)}</span>${all?taskBow(dt/all):''}<span class="sum">${all?`${dt} von ${all} erledigt`:open.length?`${open.length} ${open.length===1?'Aufgabe':'Aufgaben'} ohne Eile`:'Genieß die Ruhe'}${over?`<em> · ${over} überfällig</em>`:''}</span></div></header>
  <div class="prios">${['h','n','l'].map(p=>`<button type="button" class="prio p-${p}${F===p?' on':''}" data-a="pfilter" data-p="${p}" aria-pressed="${F===p}"><span>${PR[p]}</span><b class="num">${open.filter(x=>pr(x)===p).length}</b></button>`).join('')}</div>
  <div class="card glass qbox">${quickAdd(null)}<div class="qchips">${[['0','Heute'],['1','Morgen']].map(([v,n])=>`<button type="button" class="${q.due===v?'on':''}" data-a="qdue" data-v="${v}" aria-pressed="${q.due===v}">${n}</button>`).join('')}<button type="button" class="imp${q.imp?' on':''}" data-a="qimp" aria-pressed="${q.imp}">${ICO.flag}Wichtig</button><button type="button" data-a="tnew" aria-label="Datum und Uhrzeit wählen" title="Datum und Uhrzeit">${ICO.cal}</button></div></div>`;
  if(F)h+=`<div class="sec-h"><h2>Priorität ${PR[F].toLowerCase()}</h2><button type="button" class="link quiet" data-a="pfilter" data-p="">Alle zeigen</button></div>`;
  if(!G.length)h+=`<div class="card glass empty">${ICO.check}<span class="muted">${F?'In dieser Priorität ist nichts mehr zu tun.':S.todos.length?'Nichts mehr offen.':'Schreib auf, was du nicht vergessen willst.'}</span></div>`;
  for(const [n,L,c] of G)h+=`<section class="sec" style="gap:9px"><div class="gh ${c||''}">${n}<span>${L.length}</span></div><div class="list" style="--li:50px">${L.map(x=>todoRow(x,false,n==='Heute',1)).join('')}</div></section>`;
  // Erledigtes nur aus dieser Woche oder diesem Monat, älteres bleibt gespeichert, steht aber nicht mehr hier
  const seit={w:weekStart(t),m:t.slice(0,8)+'01'},dn=k=>S.todos.filter(x=>x.done&&(x.doneAt||'')>=seit[k]).sort((a,b)=>b.doneAt.localeCompare(a.doneAt)),W=dn('w'),M=dn('m'),z=UI.doneM?M:W;
  if(W.length||M.length)h+=`<section class="sec" id="tdone" style="gap:10px"><button type="button" class="link quiet" data-a="togdone" aria-expanded="${!!UI.showDone}" style="align-self:flex-start">Erledigt (${z.length})${UI.showDone?ICO.up:ICO.down}</button>${UI.showDone?`<div class="seg">${[['','Diese Woche'],['1',MN[pdate(t).getMonth()]]].map(([v,n])=>`<button type="button" class="${(UI.doneM||'')===v?'on':''}" data-a="donem" data-v="${v}" aria-pressed="${(UI.doneM||'')===v}">${n}</button>`).join('')}</div>${z.length?`<div class="list" style="--li:50px">${z.slice(0,60).map(x=>todoRow(x,false,1,1)).join('')}</div>`:'<span class="hint">Diese Woche noch nichts.</span>'}`:''}</section>`;
  return h}
function pTForm(){const f=UI.page,isNew=!f.id,t=today();
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>${isNew?'Neue Aufgabe':'Aufgabe'}</h2><button type="button" class="r txtbtn pri" data-a="tsave">Sichern</button></div>
  <input class="tinput" id="t-title" data-ff="title" value="${esc(f.title)}" placeholder="Was ist zu tun?" aria-label="Aufgabe" maxlength="120" autocomplete="off" enterkeyhint="done" style="min-height:56px;font-size:18px;font-weight:600">
  <div class="fgroup"><div class="qchips">${[['0','Heute',t],['1','Morgen',addDays(t,1)],['7','In einer Woche',addDays(t,7)],['','Ohne Datum','']].map(([v,n,d])=>`<button type="button" class="${(f.due||'')===d?'on':''}" data-a="tdue" data-v="${v}">${n}</button>`).join('')}</div></div>
  <div class="list set flat"><label class="srow" for="t-due"><span class="sx">Datum</span><input class="tinput" type="date" id="t-due" data-ff="due" value="${esc(f.due||'')}" style="width:auto;min-width:120px"></label>
    <label class="srow" for="t-time"><span class="sx">Uhrzeit<small>Mit Datum erinnert Sabrly dich</small></span><input class="tinput" type="time" id="t-time" data-ff="time" value="${esc(f.time||'')}" style="width:auto;min-width:74px"><button type="button" class="nx" data-a="clr" data-t="t-time" aria-label="Uhrzeit entfernen">${ICO.x}</button></label></div>
  <div class="fgroup"><span class="label">Priorität</span><div class="seg">${['h','n','l'].map(p=>`<button type="button" class="${(f.prio||'n')===p?'on':''}" data-a="tprio" data-p="${p}" aria-pressed="${(f.prio||'n')===p}"><i class="pdot p-${p}"></i>${PR[p]}</button>`).join('')}</div></div>
  ${isNew?'':`<button type="button" class="btn danger" data-a="tdelq" data-id="${esc(f.id)}">Aufgabe löschen</button>`}`}

/* --- Tagesplan aus Text --- */
const DAYMAP={mo:0,montag:0,di:1,dienstag:1,mi:2,mittwoch:2,do:3,donnerstag:3,fr:4,freitag:4,sa:5,samstag:5,so:6,sonntag:6};
function parsePlan(text){const days={};let cur=null;
  for(let raw of String(text).split(/\r?\n/)){let line=raw.replace(/\*\*|__|^#+\s*/g,'').trim();if(!line)continue;
    const m=line.match(/^([A-Za-zÄÖÜäöü]+)\.?\s*(?:([:\-–(|])\s*)?(.*)$/);
    if(m&&DAYMAP[m[1].toLowerCase()]!==undefined&&(m[2]||!m[3])){cur=DAYMAP[m[1].toLowerCase()];days[cur]??=[];line=(m[2]==='('?'(':'')+(m[3]||'');if(!line.trim())continue}
    if(cur===null)continue;
    for(let part of line.split(/\s*;\s*/)){part=part.replace(/^[-•*]\s*/,'').trim();if(!part)continue;
      const tm=part.match(/^(\d{1,2})[:.](\d{2})(?:\s*[-–]\s*(\d{1,2})[:.](\d{2}))?\s*(?:Uhr)?\s*[:\-–]?\s*(.*)$/);
      if(tm)days[cur].push({t:pad(tm[1])+':'+tm[2]+(tm[3]?'–'+pad(tm[3])+':'+tm[4]:''),x:tm[5]||''});else days[cur].push({t:'',x:part})}}
  for(const k of Object.keys(days))if(!days[k].length)delete days[k];return days}
const PAGES={habit:pHabit,hform:pHForm,tform:pTForm,ptime:pPTime,pcity:pCity};

/* ---------- navigation ---------- */
// Der Trainingsmodus und die Seite, von der man kam, behalten ihre Stelle (UI.wy, UI.uy), alle anderen beginnen oben
function go(page){const y=window.scrollY;if(UI.page){if(UI.page.t==='work')UI.wy=y;UI.stack.push(UI.page)}if(page.t==='work')UI.uy=y;UI.page=page;render('push');window.scrollTo(0,page.t==='work'&&UI.wy||0)}
function back(){const ab=!!UI.page&&UI.page.t==='work';if(ab)UI.wy=window.scrollY;UI.page=UI.stack.pop()||null;render('enter');window.scrollTo(0,(UI.page&&UI.page.t==='work'?UI.wy:ab?UI.uy:0)||0)}
function home(){UI.page=null;UI.stack=[];render('enter')}
function openDay(d){UI.tab='heute';UI.page=null;UI.stack=[];UI.sel=d===today()?null:d;render('enter');window.scrollTo(0,0)}

/* ---------- actions ---------- */
function lockedMsg(d,x){if(d>(x&&isPrayerH(x)?kalTag():today())){toast('Abhaken geht erst an diesem Tag.');return true}return false}
// Nachgetragen vor dem Anlegen: Beginn vorziehen, beim Zurücknehmen wieder auf den ersten Tag mit Haken, höchstens das alte Datum
function cAb(x,d,an){if(an){if(d<x.created){x.c0=x.c0||x.created;x.created=d;touch('state')}return}
  if(!x.c0||d!==x.created)return;let e=addDays(d,1);while(e<x.c0&&!hv(x,e))e=addDays(e,1);x.created=e;if(e===x.c0)delete x.c0;touch('state')}
function setH(x,d,val){if(!x||lockedMsg(d,x))return;
  const pb=isPrayerH(x)?labelsOf(hraw(x,d)).slice():null;
  if(pb){const lk=labelsOf(val).filter(i=>!pb.includes(i)).map(i=>prayerLock(d,i)).find(Boolean);if(lk){toast(lk);return}}
  const e=dayEnsure(d);if(!e.h||typeof e.h!=='object')e.h={};
  if(!val||(Array.isArray(val)&&!val.length))delete e.h[x.id];else e.h[x.id]=val;
  if(pb)prayerSync(d,pb,labelsOf(val));
  cAb(x,d,hv(x,d)>0);touch(mkey(d));render()}
const H=id=>S.habits.find(x=>x.id===id);
