/* Kaaba-Kompass: Seiten „kaaba“ (Kompass), „kaabas“ (mit der Sonne) und „kaabak“ (Straßenkarte). Gerechnet wird in kompass-daten.js.
   Grundsatz: nie überzeugt falsch. Gezeigt wird nur, was der Sensor als gültig meldet, immer mit seiner Genauigkeit; darüber hinaus eine Warnung und was hilft.
   iPhone: webkitCompassHeading zeigt magnetisch Nord (darum + missweisung), webkitCompassAccuracy −1 heißt ungültig. Andere Handys: deviceorientationabsolute, ohne Angabe der Genauigkeit. */
const KAFREI=20,KANAH=50; // so viel Grad Abweichung sind beim Gebet erlaubt; näher als so viele km an der Kaaba reicht die Stadt als Standort nicht
// erl: '' | frage | ja | nein | ohne · hd = wohin die obere Kante zeigt (geografisch, geglättet), roh = zuletzt gemessen, g = Genauigkeit, ung = Sensor meldet sich als ungültig, kipp = Neigung, z = letzte Meldung
const KO={erl:'',hd:null,roh:0,g:null,ung:0,kipp:0,z:0,seit:0,an:0,takt:0,l:'',raf:0,dt:0,re:1,o:null};

/* --- Ort: die eingestellte Stadt (unterwegs die dortige). Ihre Lage steht in orte.json und bleibt danach auf dem Gerät, damit der Kompass ohne Netz rechnet --- */
const kaMerk=(id,v)=>{try{if(v)localStorage.setItem('sabrly-ort:'+id,JSON.stringify(v));else{const p=JSON.parse(localStorage.getItem('sabrly-ort:'+id)||'null');return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)?p:null}}catch(e){}return null};
function kaOrt(){const c=cityFor(today());if(!c)return null;const x=ORTE&&ORTE.neu&&ORTE.find(o=>o.id===+c.id&&o.lat!=null),p=x?[x.lat,x.lon]:kaMerk(c.id);if(!p)return {id:c.id,n:c.name,la:null};
  return {id:c.id,n:c.name,la:p[0],lo:p[1],q:kaabaVon(...p),km:Math.round(km(...p,...KAABA)),d:p[0]>47.2&&p[0]<55.1&&p[1]>5.8&&p[1]<15.1}} // d = in Deutschland, nur dort gibt es die Straßenkarte
const kaGeholt=new Set();
function kaHolen(neu){const P=PS();if(!P.on)return;const L=[P.city,P.travel].filter(c=>c&&!kaMerk(c.id)&&(neu||!kaGeholt.has(c.id)));if(!L.length)return;for(const c of L)kaGeholt.add(c.id);
  loadOrte(1).then(()=>{if(!ORTE.neu)throw 0;for(const c of L){const o=ORTE.find(o=>o.id===+c.id);if(o&&o.lat!=null)kaMerk(c.id,[o.lat,o.lon])}KO.o=null;kaMalen()}).catch(()=>{for(const c of L)kaGeholt.delete(c.id);if(neu)toast('Das hat nicht geklappt. Bist du online?')})}
const kaAn=()=>!!(PS().on&&prayerHabit()&&cityFor(today()));

/* --- Sensor --- */
// iOS fragt nur direkt im Tipp und bei jedem Start der App neu; nach „Nicht erlauben“ erst wieder, wenn Sabrly ganz geschlossen war
function kaFragen(){if(KO.erl==='ja'||KO.erl==='frage')return;const D=window.DeviceOrientationEvent;if(!D){KO.erl='ohne';return}
  if(typeof D.requestPermission!=='function'){KO.erl='ja';return}
  KO.erl='frage';let p;try{p=D.requestPermission()}catch(e){p=Promise.reject(e)}
  Promise.resolve(p).then(r=>{KO.erl=r==='granted'?'ja':'nein'},()=>{KO.erl=''}).then(kaHoeren)}
const kaQuer=()=>{const w=typeof window.orientation==='number'?window.orientation:screen.orientation?screen.orientation.angle:0;return w!==0};
function kaEv(e){let h,g=null;if(typeof e.webkitCompassHeading==='number'){h=e.webkitCompassHeading;g=e.webkitCompassAccuracy;if(!(h>=0&&g>=0))h=null}
  else if((e.type==='deviceorientationabsolute'||e.absolute===true)&&typeof e.alpha==='number')h=360-e.alpha;else return;
  KO.z=Date.now();KO.kipp=Math.max(Math.abs(e.beta||0),Math.abs(e.gamma||0));const o=KO.o||(KO.o=kaOrt());if(!o||o.la==null)return;
  if(h==null){KO.ung=1;KO.hd=null;kaMalen();return}
  KO.ung=0;KO.g=g==null?null:Math.max(5,g);KO.roh=gUm(h+missweisung(o.la,o.lo,NOW())); // unter 5° ist kein Handy
  if(KO.hd==null||RM()){KO.hd=KO.roh;kaMalen()}else if(!KO.raf){KO.dt=performance.now();KO.raf=requestAnimationFrame(kaLauf)}}
function kaLauf(t){KO.raf=0;if(KO.hd==null||!KO.an)return;const r=gAb(KO.roh,KO.hd);if(Math.abs(r)<.05)KO.hd=KO.roh;else{KO.hd=gUm(KO.hd+r*(1-Math.exp(-Math.min(64,Math.max(1,t-KO.dt))/70)));KO.raf=requestAnimationFrame(kaLauf)}KO.dt=t;kaMalen()}
// läuft nur, solange die Seite offen und zu sehen ist. render() ruft das nach jedem Zeichnen auf
function kaHoeren(){const p=MODE!=='auth'&&UI.page?UI.page.t:'',hier=(p==='kaaba'||p==='kaabas')&&!document.hidden,an=hier&&p==='kaaba'&&KO.erl==='ja';
  if(an!==!!KO.an){KO.an=an?1:0;for(const t of ['deviceorientation','deviceorientationabsolute'])window[an?'addEventListener':'removeEventListener'](t,kaEv);KO.hd=null;KO.ung=0;KO.l='';KO.seit=Date.now();if(!an&&KO.raf){cancelAnimationFrame(KO.raf);KO.raf=0}}
  if(hier!==!!KO.takt){if(hier)KO.takt=setInterval(kaTakt,700);else{clearInterval(KO.takt);KO.takt=0}}
  KO.o=null;if(hier)kaMalen();if(p==='kaabak')kkAn();else kkAus()}
function kaTakt(){if(KO.an&&KO.hd!=null&&Date.now()-KO.z>3000){KO.hd=null;KO.seit=Date.now()}KO.o=null;kaMalen()} // schweigt der Sensor, gilt seine letzte Richtung nicht weiter
document.addEventListener('visibilitychange',kaHoeren);window.addEventListener('resize',()=>{const K=$('#kaa');if(K){K._r=0;kaMalen();kkMalen()}});
function kaLage(o){if(!o||o.la==null)return 'ort';if(o.km<KANAH)return 'nah';if(!KO.erl)return 'frag';if(KO.erl==='nein'||KO.erl==='ohne')return KO.erl;
  if(KO.hd==null)return KO.ung?'warn':KO.erl==='ja'&&Date.now()-KO.seit>2500?'ohne':'start';
  if(kaQuer())return 'quer';if(KO.kipp>(KO.l==='flach'?40:50))return 'flach';if(KO.g>(KO.l==='warn'?KAFREI-2:KAFREI))return 'warn';
  return Math.abs(gAb(o.q,KO.hd))<=(KO.l==='da'?5:3)?'da':'sucht'}

/* --- Bild --- */
const KAABAB=(b,s)=>`<path d="M-10.5 -7.500L0 -11.5 10.5 -7.500V8L0 12.5-10.5 8Z" fill="#14110C"/><path d="M-10.5 -3.600L0 -.2 10.5 -3.600V-.6L0 2.9-10.5 -.6Z" fill="${b}"/>${s?'<path d="M0 -4.200V12.5" stroke="#fff" stroke-opacity=".16" stroke-width=".9"/>':''}`;
const kaKopf=(t,r)=>`<div class="kaa-h"><button type="button" data-a="back" aria-label="Zurück">${ICO.left}</button><h1>${t}</h1>${r||'<span></span>'}</div>`;
const kaZeile=(i,b,s,a)=>`<${a?`button type="button" data-a="${a}"`:'div'} class="kaa-z">${ICO[i]}<div><b>${b}</b><span>${s}</span></div>${a?ICO.right:''}</${a?'button':'div'}>`;
const kaKnopf=(a,i,t)=>`<button type="button" class="kaa-b" data-a="${a}">${i?ICO[i]:''}${t}</button>`;
// Zifferblatt: Land, Ring und Linie drehen sich als Ganzes, Buchstaben, Sonne und Kaaba bleiben dabei aufrecht
const kaScheibe=()=>`<div class="kaa-s" role="img" aria-label="Kompass"><i class="kaa-zg"></i><div class="kaa-dr"><svg class="kaa-la" viewBox="-150 -150 300 300"></svg><svg class="kaa-ri" viewBox="-150 -150 300 300"></svg></div>
  ${[['N',0],['O',90],['S',180],['W',270]].map(([n,w])=>`<b class="kaa-m${w?'':' n'}" data-w="${w}">${n}</b>`).join('')}
  <span class="kaa-m kaa-so" hidden><svg viewBox="-17 -17 34 34">${Array.from({length:8},(_,i)=>`<path d="M0 -10.500V-14" transform="rotate(${i*45})" stroke="#FFF2B8" stroke-width="2.2" stroke-linecap="round"/>`).join('')}<circle r="7.5" fill="#FFF2B8"/></svg></span>
  <span class="kaa-m kaa-ka"><svg viewBox="-21 -21 42 42">${KAABAB('var(--kg)',1)}</svg></span></div>`;
function kaLand(o){return `<defs><clipPath id="kaC"><circle r="107"/></clipPath><radialGradient id="kaM"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#001A10" stop-opacity=".34"/></radialGradient></defs>
  <circle r="107" fill="url(#kaM)"/><g clip-path="url(#kaC)"><path d="${landBild(o.la,o.lo)}" transform="scale(1.07)" fill="#fff" fill-opacity=".17" stroke="#fff" stroke-opacity=".3" stroke-width=".5"/></g>`}
// x = {q, da, matt, keil (halbe Breite in Grad), frei (erlaubten Bereich zeigen), linie}
function kaRing(x){const P=(r,a)=>(r*Math.sin(a*GRAD)).toFixed(2)+' '+(-r*Math.cos(a*GRAD)).toFixed(2),gold=x.matt?'#FFC98E':'#FFD566',q=x.q;let t='';
  for(let a=0;a<360;a+=5){if(a%90<=5||a%90>=85)continue;const l=a%30===0?9:a%10===0?6:3.5;t+=`<path d="M${P(130,a)}L${P(130-l,a)}" stroke="#fff" stroke-opacity="${a%30===0?.9:.45}" stroke-width="${a%30===0?1.8:1}"/>`}
  const [ex,ey]=P(109,q).split(' '),keil=(r,w)=>`M0 0L${P(r,q-w)}A${r} ${r} 0 ${w>90?1:0} 1 ${P(r,q+w)}Z`;
  return `<defs><linearGradient id="kaL" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${ex}" y2="${ey}"><stop stop-color="${gold}" stop-opacity=".35"/><stop offset="1" stop-color="${gold}"/></linearGradient></defs>
  <circle r="130" fill="none" stroke="${x.da?gold:'#fff'}" stroke-opacity="${x.da?1:.32}" stroke-width="${x.da?5:1.2}" stroke-dasharray="180.2 24" stroke-dashoffset="-12"/>${t}
  ${x.frei&&!x.da?`<path d="M${P(130,q-KAFREI)}A130 130 0 0 1 ${P(130,q+KAFREI)}" fill="none" stroke="${gold}" stroke-opacity=".62" stroke-width="4.5" stroke-linecap="round"/>`:''}
  ${x.keil?`<path d="${keil(107,Math.min(170,x.keil))}" fill="${gold}" fill-opacity="${x.matt?.3:.2}"${x.matt?` stroke="${gold}" stroke-opacity=".75" stroke-width="1.2" stroke-dasharray="4 4"`:''}/>`:''}
  ${x.linie?`<path d="M0 0L${ex} ${ey}" stroke="url(#kaL)" stroke-width="${x.da?5:3.2}" stroke-linecap="round"/>`:''}<circle r="5.5" fill="#fff"/><circle r="2.6" fill="#0F5C3B"/>`}
const kaHilfe=()=>`<ul>${[['magnet','Hülle mit Magnet abnehmen'],['auto','Weg von Metall, Auto, Lautsprecher'],['acht','iPhone langsam in einer Acht bewegen']].map(([i,t])=>`<li>${ICO[i]}${t}</li>`).join('')}</ul>`;
const kaUhr=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
// was unter dem Zifferblatt und am unteren Rand steht
function kaWorte(l,o,s){const grad=o&&o.q!=null?Math.round(o.q)%360:0,ort=o&&o.q!=null?`${esc(o.n)} · Kaaba bei ${grad}° · ${o.km.toLocaleString('de-DE')} km`:'',T=(t,u,v,r='')=>`<span class="t">${t}</span>${u?`<span class="u">${u}</span>`:''}${v?`<span class="v">${v}</span>`:''}${r}`,nord=`Auf der Karte ist Norden oben, die Kaaba liegt bei ${grad}°.`;
  const zeile=s.da?kaZeile('sun','Mit der Sonne gegenprüfen','Steht sie auf dem Ring dort, wo sie wirklich steht?','kasonne'):kaZeile('sun','Mit der Sonne gegenprüfen',s.wende?`Geht wieder ab ${kaUhr(s.wende)} Uhr`:'Geht, sobald sie wieder scheint','kasonne');
  const knopf=s.da?kaKnopf('kasonne','sun','Mit der Sonne finden'):o&&o.d?kaKnopf('kakarte','karte','Auf der Straßenkarte finden'):zeile,G=KO.g==null?0:Math.round(KO.g),a=o&&o.q!=null&&KO.hd!=null?gAb(o.q,KO.hd):0,b=Math.round(Math.abs(a));
  if(b<170)KO.re=a<0?-1:1;
  switch(l){
    case 'ort':return [T('Wo liegt deine Stadt?','',`Sabrly muss einmal nachsehen, wo ${esc(o?o.n:'sie')} liegt. Dafür braucht es kurz Netz, danach nie wieder.`),kaKnopf('kaneu','','Nochmal versuchen')];
    case 'nah':return [T('Du bist in Mekka','','So nah an der Kaaba kommt es darauf an, wo genau du stehst, und das weiß Sabrly nicht.'),''];
    case 'frag':return [T('Kompass einschalten','',`Das iPhone fragt gleich, ob Sabrly die Ausrichtung nutzen darf. ${nord}`),kaKnopf('kafrag','','Einschalten')];
    case 'nein':return [T('Der Kompass ist aus','',`<span class="g">Das iPhone darf Sabrly die Ausrichtung nicht geben. Schließ Sabrly ganz, öffne es neu und tippe auf „Erlauben“.</span>${nord}`),knopf];
    case 'ohne':return [T('Kein Kompass','',`<span class="g">Dieses Gerät sagt Sabrly nicht, wohin es zeigt.</span>${nord}`),knopf];
    case 'start':return [T('Einen Moment','',ort),zeile];
    case 'quer':return [T('Hochkant halten','Nur dann stimmt die Richtung',ort),zeile];
    case 'flach':return [T('Flach halten','Nur dann stimmt die Richtung',ort),zeile];
    case 'warn':return [T('Kompass ungenau',KO.hd==null?'Zeigt gerade keine verlässliche Richtung':`Kann um ${G}° falsch sein`,KO.hd==null?`Norden ist oben, die Kaaba bei ${grad}°`:'',kaHilfe()),knopf];
    case 'da':return [T('Hier ist die Richtung',G?`auf etwa ${G}° genau`:'Wie genau, sagt dein Handy nicht',ort),zeile];
    case 'sucht':return [`<span class="z">${b}°</span><span class="u">nach ${KO.re<0?'links':'rechts'} drehen</span><span class="v e">${!G?'Wie genau, sagt dein Handy nicht':b+G<=KAFREI?'<b>Schon im erlaubten Bereich</b>':`Auf etwa ${G}° genau`}</span><span class="v">${ort}</span>`,zeile];
    case 'sonne':return [T('Obere Kante zur Sonne',Math.abs(gAb(s.az,o.q))<4?'Genau dort liegt gerade auch die Kaaba':'Dann zeigt die goldene Linie zur Kaaba','iPhone flach halten, Stift an die obere Kante stellen: Sein Schatten muss gerade nach unten über das Display fallen.'),
      kaZeile('clock',`Sonnenstand ${kaUhr(NOW())} Uhr, ${esc(o.n)}`,`${s.wende?`Untergang ${kaUhr(s.wende)} Uhr. `:''}Braucht weder Sensor noch Netz.`)];
    case 'hoch':return [T('Die Sonne steht zu hoch','','So steil fällt kaum ein Schatten. Versuch es in ein, zwei Stunden noch einmal.'),''];
    default:return [T('Die Sonne ist weg','',s.wende?`Ab ${kaUhr(s.wende)} Uhr zeigt sie dir wieder die Richtung.`:'Sobald sie wieder scheint, zeigt sie dir die Richtung.'),o&&o.d?kaKnopf('kakarte','karte','Auf der Straßenkarte finden'):'']}}
const kaSetz=(e,h)=>{if(e&&e._h!==h){e._h=h;e.innerHTML=h}};
function kaMalen(){const K=$('#kaa');if(!K||!UI.page||UI.page.t==='kaabak')return;const nurSonne=UI.page.t==='kaabas',o=KO.o||(KO.o=kaOrt()),da=!!o&&o.la!=null,ms=NOW(),s=da?sonneBei(ms,o.la,o.lo):{h:-9,az:0};
  s.da=s.h>RAND;if(da&&(K._w==null||ms>=K._w||Math.abs(ms-K._m)>9e5)){K._w=sonneWende(ms,o.la,o.lo)||Infinity;K._m=ms}s.wende=K._w===Infinity?0:K._w;
  let l=kaLage(o);if(nurSonne&&l!=='ort'&&l!=='nah')l=!s.da?'nacht':s.h>75?'hoch':'sonne';KO.l=l;
  const [t,f]=kaWorte(l,o,s),lebt=['sucht','da','warn','quer','flach'].includes(l)&&KO.hd!=null,hd=l==='sonne'?s.az:lebt?KO.hd:0,matt=l==='warn',ohne=l==='ort'||l==='nah';
  const kl='kaa '+l+(matt&&!lebt?' fest':'');if(K.className!==kl)K.className=kl;const E=c=>K.querySelector('.kaa-'+c);kaSetz(E('t'),t);kaSetz(E('f'),f);if(K._l!==l){K._l=l;E('t').setAttribute('aria-live',l==='sucht'?'off':'polite')}
  const D=E('s');D.classList.toggle('leer',ohne);D.setAttribute('aria-label',da?`Die Kaaba liegt von ${o.n} aus bei ${Math.round(o.q)%360}°`:'Kompass');if(!da)return;
  const L=E('la'),ok=o.la+','+o.lo;if(L._o!==ok){L._o=ok;L.innerHTML=kaLand(o)}
  const x={q:+o.q.toFixed(1),da:l==='da',matt,keil:lebt&&l!=='quer'&&l!=='flach'?Math.round(KO.g||15):0,frei:l==='sucht',linie:!(matt&&KO.hd!=null)},xs=Object.values(x).join();if(K._x!==xs){K._x=xs;E('ri').innerHTML=kaRing(x)}
  const r=K._r||(K._r=D.offsetWidth*130/300),setz=(e,w)=>{e.style.transform=`rotate(${(w-hd).toFixed(2)}deg) translateY(${-r.toFixed(1)}px) rotate(${(hd-w).toFixed(2)}deg)`};E('dr').style.transform=`rotate(${(-hd).toFixed(2)}deg)`;
  const so=E('so');so.hidden=!s.da;setz(so,s.az);setz(E('ka'),o.q);
  K.querySelectorAll('[data-w]').forEach(e=>{const w=+e.dataset.w;e.hidden=Math.abs(gAb(w,o.q))<15||s.da&&Math.abs(gAb(w,s.az))<13;setz(e,w)})}
const kaSeite=(t,r)=>`<div class="kaa start" id="kaa">${kaKopf(t,r)}${kaScheibe()}<div class="kaa-t"></div><div class="kaa-f"></div></div>`;
const kaWeg=()=>{UI.page=null;UI.stack=[];return ({habits:vHabits}[UI.tab]||vHeute)()};
function pKaaba(){if(!kaAn())return kaWeg();const o=kaOrt();return kaSeite('Kaaba',o.d?`<button type="button" data-a="kakarte" aria-label="Straßenkarte">${ICO.karte}</button>`:'')}
function pKaabaS(){return kaAn()?kaSeite('Mit der Sonne'):kaWeg()}

/* --- Straßenkarte: basemap.de, Dienst von Bund und Ländern. Kostenlos, ohne Schlüssel, nur Deutschland, Quellenvermerk ist Pflicht (CC BY 4.0).
   Geladen wird erst nach dem Ja (je Konto und Gerät) und ohne Herkunft (no-referrer; kein crossOrigin, sonst schickt der Browser die Adresse der App als Origin mit; Cookies für fremde Seiten sperrt Safari von sich aus). Der Dienst sieht die IP-Adresse und den Ausschnitt; ein Standort vom Handy wird nie abgefragt.
   Wohin die Karte geschoben wurde, bleibt nur bis zum Schließen der App im Speicher. --- */
const KKURL=(z,x,y)=>`https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/${z}/${y}/${x}.png`;
const KK={id:0,x:0,y:0,z:16.5,F:new Map(),bild:new Map(),da:0,weg:0,ab:null}; // x, y = Mitte der Welt von 0 bis 1 (Web Mercator), z = Zoom, F = Finger
const kkX=lo=>lo/360+.5,kkY=la=>.5-Math.asinh(Math.tan(la*GRAD))/2/Math.PI,kkLa=y=>Math.atan(Math.sinh((.5-y)*2*Math.PI))/GRAD,kkLo=x=>(x-.5)*360;
function pKaabaK(){const o=kaAn()&&kaOrt();if(!o||!o.d||!wLok(':karte')){UI.page={t:'kaaba'};return pKaaba()}
  if(KK.id!==o.id){Object.assign(KK,{id:o.id,x:kkX(o.lo),y:kkY(o.la),z:16.5})}KK.da=KK.weg=0;
  return `<div class="kaa karte" id="kaa"><div class="kaa-k" id="kkarte"><div class="kaa-kb"></div><svg class="kaa-kl" aria-hidden="true"></svg></div>${kaKopf('',`<div class="kaa-zo"><button type="button" data-a="kkzoom" data-v="1" aria-label="Näher">${ICO.plus}</button><button type="button" data-a="kkzoom" data-v="-1" aria-label="Weiter weg">${ICO.minus}</button></div>`)}
    <div class="kaa-f"><span class="kaa-q">© GeoBasis-DE / <a href="https://www.bkg.bund.de" target="_blank" rel="noopener noreferrer">BKG</a> ${new Date(NOW()).getFullYear()} · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></span><div id="kktext">${kaZeile('karte','Schieb dein Zuhause unter das Kreuz','Die Linie zeigt, über welche Straßen es zur Kaaba geht. Funktioniert ohne Kompass.')}</div></div></div>`}
// Mitte des Kreuzes: zwischen Kopf und Hinweis unten
const kkMitte=e=>{const f=$('.kaa-f',e.parentElement),u=f?f.getBoundingClientRect().top-e.getBoundingClientRect().top:e.clientHeight;return [e.clientWidth/2,Math.round((u+90)/2)]};
function kkMalen(){const e=$('#kkarte');if(!e)return;const W=e.clientWidth,H=e.clientHeight,[cx,cy]=kkMitte(e);if(!W)return;
  const zi=Math.max(6,Math.min(19,Math.round(KK.z+.3))),n=2**zi,g=256*2**(KK.z-zi),b=e.firstElementChild,noetig=new Set(),ox=cx-KK.x*n*g,oy=cy-KK.y*n*g; // g = Kante einer Kachel auf dem Schirm, etwas kleiner als 256: schärfer
  for(let y=Math.floor(-oy/g);y<=Math.floor((H-oy)/g);y++)for(let x=Math.floor(-ox/g);x<=Math.floor((W-ox)/g);x++){const k=zi+'/'+x+'/'+y;noetig.add(k);if(KK.bild.has(k))continue;
    const i=new Image();i.alt='';i.draggable=false;i.referrerPolicy='no-referrer';i.decoding='async';i._k=[zi,x,y];
    i.onload=()=>{i._da=1;i.classList.add('da');KK.da++;kkMelden();if(!e._auf)e._auf=setTimeout(()=>{e._auf=0;kkMalen()},RM()?0:240)};i.onerror=()=>{KK.weg++;KK.bild.delete(k);i.remove();kkMelden()};i.src=KKURL(zi,x,y);KK.bild.set(k,i);b.append(i)}
  const fertig=[...noetig].every(k=>KK.bild.get(k)?._da);
  for(const [k,i] of KK.bild){const [z,x,y]=i._k,s=256*2**(KK.z-z),N=2**z,X=cx-KK.x*N*s+x*s,Y=cy-KK.y*N*s+y*s;
    if(!noetig.has(k)&&(z===zi||fertig||!i._da||X>W||Y>H||X+s<0||Y+s<0)){KK.bild.delete(k);i.onload=i.onerror=null;i.removeAttribute('src');i.remove();continue} // andere Stufen bleiben, bis die neue da ist
    i.style.cssText=`width:${(s+.5).toFixed(2)}px;transform:translate(${X.toFixed(2)}px,${Y.toFixed(2)}px);z-index:${z===zi?2:1}`}
  // Linie und Kaaba: Web Mercator ist winkeltreu, darum liegt sie unter der echten Richtung
  const q=kaabaVon(kkLa(KK.y),kkLo(KK.x)),s=Math.sin(q*GRAD),c=-Math.cos(q*GRAD),unten=(cy-45)*2,L=W+H,rand=[s>0?(W-44-cx)/s:s<0?(44-cx)/s:1e9,c>0?(unten-cy-6)/c:c<0?(130-cy)/c:1e9],t=Math.max(60,Math.min(...rand));
  kaSetz(e.lastElementChild,`<g transform="translate(${cx} ${cy})"><path d="M0 0L${(s*L).toFixed(1)} ${(c*L).toFixed(1)}" stroke="#fff" stroke-opacity=".9" stroke-width="10"/><path d="M0 0L${(s*L).toFixed(1)} ${(c*L).toFixed(1)}" stroke="#C98300" stroke-width="5.5"/><path d="M0 -16V-26M16 0H26M0 16V26M-16 0H-26" stroke="#0F5C3B" stroke-width="2.5" stroke-linecap="round"/><circle r="11" fill="#fff" stroke="#0F5C3B" stroke-width="4"/><g transform="translate(${(s*t).toFixed(1)} ${(c*t).toFixed(1)})"><circle r="19" fill="#F2B530"/><g transform="scale(.92)">${KAABAB('#F2B530')}</g></g></g>`)}
function kkMelden(){const e=$('#kktext');if(!e)return;const aus=KK.weg>2&&!KK.da;kaSetz(e,aus?kaZeile('karte','Die Karte lädt gerade nicht','Bist du online? Der Kompass und die Sonne funktionieren auch ohne Netz.','kkwieder'):kaZeile('karte','Schieb dein Zuhause unter das Kreuz','Die Linie zeigt, über welche Straßen es zur Kaaba geht. Funktioniert ohne Kompass.'))}
const kkSetz=(x,y,z)=>{KK.z=Math.max(6,Math.min(18.7,z));KK.x=Math.max(kkX(5.6),Math.min(kkX(15.3),x));KK.y=Math.max(kkY(55.2),Math.min(kkY(47.1),y))};
// Schieben mit einem Finger, Zoomen mit zweien. Die Stelle unter den Fingern bleibt unter den Fingern
function kkAn(){const e=$('#kkarte');if(!e||e._an)return;e._an=1;KK.F.clear();KK.bild.clear();cancelAnimationFrame(KK.ab);KK.ab=0;kkMalen();
  const lage=()=>{const P=[...KK.F.values()],r=e.getBoundingClientRect(),m=[0,1].map(i=>P.reduce((s,p)=>s+p[i],0)/P.length);return {x:m[0]-r.left,y:m[1]-r.top,a:P.length>1?Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1]):0}};
  let v=null,L=null;const bald=()=>{if(!KK.ab)KK.ab=requestAnimationFrame(()=>{KK.ab=0;kkMalen()})};
  e.addEventListener('pointerdown',x=>{if(KK.F.size>1)return;KK.F.set(x.pointerId,[x.clientX,x.clientY]);try{e.setPointerCapture(x.pointerId)}catch(f){}L=lage()});
  e.addEventListener('pointermove',x=>{if(!KK.F.has(x.pointerId)||!L)return;KK.F.set(x.pointerId,[x.clientX,x.clientY]);v=lage();const [cx,cy]=kkMitte(e),A=256*2**KK.z,wx=KK.x+(L.x-cx)/A,wy=KK.y+(L.y-cy)/A,z=Math.max(6,Math.min(18.7,KK.z+(L.a&&v.a?Math.log2(v.a/L.a):0))),B=256*2**z;kkSetz(wx-(v.x-cx)/B,wy-(v.y-cy)/B,z);L=v;bald()});
  const los=x=>{KK.F.delete(x.pointerId);L=KK.F.size?lage():null};e.addEventListener('pointerup',los);e.addEventListener('pointercancel',los);
  e.addEventListener('wheel',x=>{x.preventDefault();kkSetz(KK.x,KK.y,KK.z-Math.sign(x.deltaY)*.25);bald()},{passive:false})}
function kkAus(){if(KK.bild.size&&!$('#kkarte')){KK.bild.clear();KK.F.clear()}}
window.addEventListener('online',()=>{if($('#kkarte')&&KK.weg){KK.weg=0;kkMalen()}});

Object.assign(PAGES,{kaaba:pKaaba,kaabas:pKaabaS,kaabak:pKaabaK});
Object.assign(ACT,{
  kaaba:()=>{kaFragen();kaHolen(1);go({t:'kaaba'})},
  kafrag:()=>{kaFragen();kaHoeren()},
  kaneu:()=>kaHolen(1),
  kasonne:()=>go({t:'kaabas'}),
  kakarte:()=>{const o=kaOrt();if(wLok(':karte')){go({t:'kaabak'});return}
    sheet(`<h3>Straßenkarte laden?</h3><p class="kaa-p">Die Karte kommt kostenlos von basemap.de, dem Kartendienst von Bund und Ländern. Er sieht deine IP-Adresse und welchen Ausschnitt du anschaust. Deinen Standort vom iPhone bekommt er nicht: Die Karte beginnt in der Stadtmitte von ${esc(o.n)}.</p>
      <button type="button" class="btn pri" data-a="kkja">Karte laden</button><button type="button" class="btn" data-a="shclose">Lieber nicht</button>`)},
  kkja:()=>{wLok(':karte','1');sheet('');go({t:'kaabak'})},
  kkzoom:el=>{kkSetz(KK.x,KK.y,KK.z+ +el.dataset.v);kkMalen()},
  kkwieder:()=>{KK.weg=0;KK.da=0;kkMelden();kkMalen()}});
