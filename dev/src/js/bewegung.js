/* ---------- Bewegung: Schalter, App-Start, Abhaken, „Alles geschafft“ ----------
   An oder aus steht in html[data-motion] (setMotion im Kopf von shell.html): wie das Handy, außer in den Einstellungen steht etwas anderes. */
const RM=()=>document.documentElement.dataset.motion==='aus';
const motionSys=()=>{try{return !matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return true}}; // true = das Handy erlaubt Bewegung
function motionSub(){const sys=motionSys();return RM()?(sys?'Gilt nur auf diesem Gerät.':'Aus, weil „Bewegung reduzieren“ an ist.'):sys?'Beim Start, Wechseln und Abhaken.':'Laufen trotz „Bewegung reduzieren“.'}

/* Aufzug: Der Schirm ist ganz farbig, in der Mitte steht die Rose. Dann steigt das Blatt auf, die Farbe bleibt als Kopf stehen und die Rose
   wird zum Tagesring oben rechts. Läuft beim App-Start und am Ende von „Alles geschafft“.
   html.start = Farbfläche füllt den Schirm, html.zu = Inhalt noch verborgen. t0 = Beginn, null = wartet noch */
const AUFZ=540;let AUFZUG=null;
function aufzugBild(){ // nach jedem Zeichnen: Bewegung auf den neuen Elementen an derselben Stelle fortsetzen
  if(!AUFZUG){auftakt();return}
  const Z=AUFZUG;if(Z.t0==null)return;const el=performance.now()-Z.t0,v=$('#view'),A=(n,k,o)=>{if(!n||!n.animate)return;const a=n.animate(k,{fill:'both',...o});a.currentTime=el;Z.A.push(a)};
  const b=v.querySelector('.blatt'),r=v.querySelector('.dring svg'),y=b?b.getBoundingClientRect().top:0,ro=Z.rose&&!Z.flug?Z.rose.getBoundingClientRect():null,zi=r&&window.scrollY<40?r.getBoundingClientRect():null;
  if(ro){Z.flug=true;const e='cubic-bezier(.55,0,.2,1)';
    if(zi)A(Z.rose,[{transform:'none',opacity:1},{opacity:1,offset:.72},{transform:`translate(${zi.left+zi.width/2-ro.left-ro.width/2}px,${zi.top+zi.height/2-ro.top-ro.height/2}px) rotate(72deg) scale(${zi.width/ro.width})`,opacity:0}],{duration:AUFZ,easing:e});
    else A(Z.rose,[{transform:'none',opacity:1},{transform:'scale(.7)',opacity:0}],{duration:260,easing:'ease-in'})}
  A(b,[{transform:`translateY(${Math.max(80,innerHeight-y)}px)`},{transform:'none'}],{duration:AUFZ,easing:'cubic-bezier(.3,.55,.15,1)'});
  A($('#tabbar'),[{transform:'translateY(calc(100% + 30px))'},{transform:'none'}],{duration:380,delay:140,easing:'cubic-bezier(.2,.8,.25,1)'});
  A($('#wbar'),[{transform:'translateY(calc(100% + 110px))'},{transform:'none'}],{duration:380,delay:140,easing:'cubic-bezier(.2,.8,.25,1)'});
  A(v.querySelector('.eact'),[{transform:'translateY(calc(100% + 80px))'},{transform:'none'}],{duration:380,delay:140,easing:'cubic-bezier(.2,.8,.25,1)'});quoteAnim();
  v.querySelectorAll('.top>:not(.quote),.phero>*,.ptopbar>*').forEach((n,i)=>A(n,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:320,delay:120+i*50,easing:'ease-out'}));
  for(const k in RINGP)delete RINGP[k];ringsAnim('enter',360-el)}
function aufzugLos(){const Z=AUFZUG;if(!Z||Z.t0!=null)return;Z.t0=performance.now();document.documentElement.classList.remove('zu');aufzugBild();setTimeout(()=>{if(AUFZUG===Z)aufzugEnde()},AUFZ+30)}
function aufzugEnde(){const Z=AUFZUG;AUFZUG=null;document.documentElement.classList.remove('start','zu');if(!Z)return;Z.A.forEach(a=>a.cancel());Z.el.remove();roseAnim();
  const k=$('#kappe');if(k)k.replaceWith(k.cloneNode())} // iOS liest die Farbe der Statusleiste neu
const tippWeg=()=>{swallowUntil=Date.now()+400}; // der Tipp zum Überspringen soll darunter nichts auslösen
// App-Start: Die Rose hat sich ab dem ersten Bild gezeichnet (CSS, siehe shell.html), hier geht sie auf, sobald die App steht
function auftakt(){const s=$('#start');if(!s){aufzugEnde();return}
  AUFZUG={el:s,rose:s.firstElementChild,t0:null,A:[]};const Z=AUFZUG;s.addEventListener('pointerdown',()=>{tippWeg();if(AUFZUG===Z)aufzugEnde()},{once:true});
  const los=()=>{if(AUFZUG!==Z||Z.t0!=null)return;if(!document.documentElement.classList.contains('start')){aufzugEnde();return}
    const t=window.START0;if(!t){requestAnimationFrame(los);return}const w=400-(performance.now()-t);if(w>0){setTimeout(los,w);return}aufzugLos()};los()}

/* Abhaken: Nur was gerade angetippt wurde, bewegt sich. Der Rand schließt sich nach innen, dann zeichnet sich der Haken; Zähler drehen weiter. */
const TICKA=new Set(['tog','inc','dec','lab','tdone','ptick','wset']),anQ=e=>e.classList.contains('on')||(e.classList.contains('ck')&&!!e.closest('.done'));
function tickVor(el){if(!TICKA.has(el.dataset.a)||RM())return null;const c=el.closest('.hrow')?.querySelector('.cring circle+circle');
  return {kl:el.dataset.a==='dec'?'cring':['circle','cring','check','ck','chip'].find(k=>el.classList.contains(k)),an:anQ(el),off:c?+c.getAttribute('stroke-dashoffset'):null,
    q:'#view '+['h','d','i','j','id'].filter(k=>el.dataset[k]!=null).map(k=>`[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('')}}
function tickNach(v){if(!v||!v.kl)return;const n=[...document.querySelectorAll(v.q)].find(e=>e.classList.contains(v.kl));if(!n)return;
  if(anQ(n)&&!v.an){n.classList.add('frisch');n.closest('.todo')?.classList.add('neu-ab');return}
  const c=v.off!=null&&n.querySelector('circle+circle');if(c&&c.animate)c.animate([{strokeDashoffset:v.off},{strokeDashoffset:+c.getAttribute('stroke-dashoffset')}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'})}
// Aufgaben-Seite: Erledigtes verschwindet erst, wenn der Haken zu sehen war. Wer zügig weiter abhakt, dem rutscht nichts unter dem Finger weg: Dann klappen alle zusammen ein.
let ABW=[],abA=[],abT=0;
function abWeg(el){const li=el.closest&&(el.closest('.swipe')||el.closest('.todo')),td=el.closest&&el.closest('.todo');if(RM()||!li||!li.animate)return false;
  el.innerHTML=CHECK;el.classList.add('on','frisch');td.classList.add('done','neu-ab');
  abA.forEach(a=>{a.onfinish=null;a.cancel()});abA=[];ABW=ABW.filter(x=>x!==li&&x.isConnected);ABW.push(li);clearTimeout(abT);abT=setTimeout(abZu,ABW.length>1?900:430);return true}
function abZu(){const L=ABW.filter(x=>x.isConnected);if(!L.length){ABW=[];return}
  for(const n of new Set(L.map(x=>[...x.parentElement.children].every(c=>L.includes(c))&&x.closest('section.sec')||x))){n.style.overflow='hidden'; // die letzte einer Gruppe nimmt die Überschrift mit
    abA.push(n.animate([{height:n.offsetHeight+'px',opacity:1,marginBottom:'0px'},{height:'0px',opacity:0,marginBottom:n.matches('section')?'-26px':'0px'}],{duration:250,easing:'ease-in-out',fill:'forwards'}))}
  abA[0].onfinish=()=>{ABW=[];abA=[];if(L.some(x=>x.isConnected))renderIdle()}}

/* „Alles geschafft“: einmal am Tag, wenn der letzte tägliche Habit abgehakt ist. Die Farbe wächst aus dem Haken, eine goldene Welle läuft durch die Rose,
   dann steigt die Seite wieder auf. Ein Tipp überspringt es. */
const tagVoll=()=>{if(MODE==='auth')return false;const t=today(),a=active(t).filter(x=>x.freq==='daily');return a.length>0&&a.every(x=>isDone(x,t))};
let FEIER=null;
function feier(){const t=today();if(RM()||UI.page||AUFZUG||FEIER||!document.body.animate)return;
  try{if(localStorage.getItem('sabrly-voll')===t)return;localStorage.setItem('sabrly-voll',t)}catch(e){}
  const f=document.createElement('div'),[x,y]=TIP[1]?TIP:[innerWidth/2,innerHeight/2],R=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+10,P=r=>`circle(${r}px at ${Math.round(x)}px ${Math.round(y)}px)`;
  f.className='feier';f.dataset.tone='gruen';f.setAttribute('role','status');f.innerHTML=`<div class="fg"></div><div class="fi">${roseLin()}<div class="ft"><b>Alles geschafft</b><span>${fmtMid(t)}</span></div></div>`;document.body.append(f);
  const F=FEIER={el:f,weg:false},g=f.firstElementChild;g.animate([{clipPath:P(0)},{clipPath:P(R)}],{duration:460,easing:'cubic-bezier(.35,0,.2,1)',fill:'both'});
  F.ende=()=>{if(F.weg)return;F.weg=true;const rose=f.querySelector('.rl');f.querySelector('.ft').animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'});
    if(document.documentElement.dataset.tone==='gruen'&&!UI.page){document.documentElement.classList.add('start');g.remove();FEIER=null;AUFZUG={el:f,rose,t0:null,A:[]};aufzugLos();return}
    f.lastElementChild.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});g.animate([{clipPath:P(R)},{clipPath:P(0)}],{duration:420,easing:'cubic-bezier(.5,0,.3,1)',fill:'forwards'}).onfinish=()=>{f.remove();FEIER=null}};
  f.addEventListener('pointerdown',()=>{tippWeg();if(!F.weg)F.ende();else if(AUFZUG&&AUFZUG.el===f)aufzugEnde()});
  setTimeout(F.ende,2150)}
