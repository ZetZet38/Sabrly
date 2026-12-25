/* ---------- Mitteilungen direkt aus Sabrly (Web Push) ----------
   Sabrly rechnet selbst aus, wann welche Mitteilung kommt (pnPlan), verschlüsselt die Texte auf diesem Gerät (pnChiff) und legt den Plan beim kleinen Dienst ab
   (window.PUSH_URL, Code in server/mitteilungen.js). Der kennt nur Zeitpunkte und undurchsichtige Kennungen und schickt zur richtigen Zeit weiter.
   Ändert sich etwas (Haken, Training beendet, neue Aufgabe), ersetzt pnSync() den Plan. Damit ist jede überflüssige Erinnerung sofort weg.
     Dokument „push“  {x: geheimer Schlüssel für die Kennungen, d:{Gerät:{e Adresse, p, a Schlüssel des Geräts, n Name, t} | 0 = abgemeldet}, sc: 0 = Scriptable plant nichts mehr, w: zuletzt alle Claude-Widgets getrennt, seitdem gilt ein neuer Zugang zum Stummschalten}
     lokal :mit       {h:{Prüfwert: Zeit}, z: zuletzt abgelegt, bis, n, k: Zugang zum Stummschalten, g:{Eingangs-Kennung: Gruppe}, am: Stand beim Dienst, st: 1 = seitdem stummgeschaltet}
   Ohne PUSH_URL bleibt alles beim Weg über Scriptable. */
let PND=null,PNL=null,pnT=0,pnRun=null,pnNoch=false,pnVers=0,pnXK=null,pnErr='',pnNr=1,pnOk=0,pnAb=0,pnTakt=4e3; // pnNr zählt Änderungen, pnOk: so weit kennt sie der Dienst. Gleich = seitdem ist nur Zeit vergangen. pnAb: letzter Plan abgeschickt, pnTakt: frühestens so lange danach der nächste
const PNTIPP='sabrly-mit-tipp',PNTAGE=[0,1,2,3,4,5,6,9,14,21]; // tägliche Erinnerung bis 21 Tage voraus
const pnUrl=()=>String(window.PUSH_URL||'').replace(/\/+$/,'');
const pnGeht=()=>!!(pnUrl()&&window.crypto&&crypto.subtle&&typeof fetch==='function');
const pnKann=()=>pnGeht()&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const pnIos=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const pnHome=()=>navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
const pnDarf=()=>'Notification' in window?Notification.permission:'default';
const pnDev=()=>{const L=Object.entries((PND&&PND.d)||{}).filter(([k,v])=>/^[\w-]{1,32}$/.test(k)&&v&&v.e&&v.p&&v.a);return L.length>8?L.sort((a,b)=>(b[1].t||0)-(a[1].t||0)).slice(0,8):L}; // mehr nimmt der Dienst nicht: die zuletzt angemeldeten
const pnKonto=()=>pnGeht()&&!!USER&&pnDev().length>0;                                  // irgendein Gerät bekommt Mitteilungen
const pnHier=()=>pnKonto()&&pnDev().some(([k])=>k===wGer())&&pnDarf()==='granted';     // dieses hier
const pnLok=v=>{try{if(v===undefined){const j=JSON.parse(localStorage.getItem(lsKey()+':mit')||'null');return j&&j.h?j:{h:{}}}if(v)localStorage.setItem(lsKey()+':mit',JSON.stringify(v));else localStorage.removeItem(lsKey()+':mit')}catch(e){}return {h:{}}};
const pnL=()=>PNL||(PNL=pnLok());
const pnB64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const pnAus=s=>Uint8Array.from(atob(String(s).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));

/* --- Was kommt wann? Gleiche Regeln und Texte wie buildPlan() im Scriptable-Skript, nur ohne dessen Obergrenze ---
   Eintrag {id, at: Zeit, title, body, g: Gruppe, l: wohin ein Tipp führt, ttl: so lange lohnt sich das Zustellen, in Minuten} */
const pnAt=(d,m)=>{const x=pdate(d);return new Date(x.getFullYear(),x.getMonth(),x.getDate(),0,Math.round(m)).getTime()}; // über die Wanduhr, stimmt auch bei Zeitumstellung
const pnDat=d=>{const x=pdate(d);return x.getDate()+'. '+MN[x.getMonth()]},pnUhr=v=>/^\d\d:\d\d$/.test(v||'')?+v.slice(0,2)*60+ +v.slice(3):null;
const pnListe=L=>L.slice(0,3).join(', ')+(L.length>3?` und ${L.length-3} weitere`:'');
// Was ist am Tag d offen? Künftige Tage: als käme bis dahin nichts dazu. Wochenziele erst, wenn es knapp wird.
function pnOffen(d){const t=today(),px=PS().on?prayerHabit():null,out=[];
  for(const h of S.habits){if(h.archived||h.created>d||h===px||(d<=t&&isDone(h,d)))continue;
    if(h.freq==='daily'){if(!scheduled(h,d))continue;const m=missedRun(h,d);out.push({h,n:m.n,last:m.last,w:m.n})}
    else{const c=weekCount(h,weekStart(d),d),need=h.target-c;if(need>6-wd(d))out.push({h,c,need,wk:1,n:0,w:1.2})}}
  return out.sort((a,b)=>b.w-a.w)}
function pnTaeglich(d){const L=pnOffen(d),T=S.todos.filter(x=>!x.done&&x.due&&x.due<=d&&!(x.due===d&&pnUhr(x.time)===NUD().at)),t=today();if(!L.length&&!T.length)return null;
  const o=L[0],more=L.slice(1).map(m=>m.h.name+(m.n>=2?` (${m.n}${m.h.days.length<7?'×':' Tage'})`:'')),a=[];let title;
  if(!o){title=T.length===1?'Eine Aufgabe ist noch offen':`${T.length} Aufgaben sind noch offen`;a.push(pnListe(T.map(x=>x.title))+'.')}
  else{if(o.wk){title=`${o.h.name}: ${o.c} von ${o.h.target} diese Woche`;a.push(`Noch ${o.need}× bis Sonntag.`)}
    else if(o.n>=2){title=o.h.days.length<7?`${o.h.name}: ${o.n}× in Folge ausgelassen`:`${o.h.name} fehlt seit ${o.n} Tagen`;a.push((o.last?`Zuletzt am ${pnDat(o.last)}. `:'')+'Heute zählt auch die kleinste Version.')}
    else if(o.n===1){title=`${o.h.name} nicht zweimal auslassen`;a.push(`${o.h.days.length<7?'Beim letzten Mal':'Gestern'} fehlte es, heute ist es noch offen.`)}
    else{title='Heute noch offen';more.unshift(o.h.name)}
    if(more.length)a.push((o.n||o.wk?'Auch offen: ':'')+pnListe(more)+'.');
    if(T.length)a.push(T.length===1?`Aufgabe: ${T[0].title}.`:`${T.length} Aufgaben sind fällig.`)}
  if(d>=addDays(t,2))a.push(`Stand vom ${pnDat(t)}: Öffne Sabrly, dann sind deine Mitteilungen wieder aktuell.`);
  return {title,body:a.join(' ')}}
function pnWoche(){const t=today(),ws=weekStart(t),nws=addDays(ws,7),T=TR(),plan=Object.values((T&&T.weeks&&T.weeks[nws]&&T.weeks[nws].d)||{}).some(a=>Array.isArray(a)&&a.length);if(S.settings.weekNotify===false||plan||!(S.habits.length||T))return null;
  const R=weekReview(ws),a=[],n=R.days.reduce((s,d)=>s+sessOf(d).length,0),l=R.days.reduce((s,d)=>s+runsOf(d).length,0),schwach=R.weak.slice(0,2).map(o=>o.x.name);
  if(R.hp!=null)a.push(`Habits ${R.hp} %`+(R.hpPrev!=null?` (Vorwoche ${R.hpPrev} %)`:''));if(T)a.push(`Training ${n}`+(l?` · Läufe ${l} · ${String(R.km).replace('.',',')} km`:''));if(R.mood)a.push('Stimmung '+MOODS[Math.round(R.mood)-1]);
  return {id:'week-'+ws,at:pnAt(addDays(ws,6),1080),g:'w',l:'heute',ttl:360,title:'Deine Woche',body:a.join(' · ')+(schwach.length?'\nAusbaufähig: '+schwach.join(', '):R.per.length&&R.good.length===R.per.length?'\nAlle Habits geschafft.':'')+'\nPlane jetzt in Sabrly die nächste Woche.'}}
function pnPlan(now){const t=today(),P=PS(),N=NUD(),L=[],zu=new Set(),alle=pAlle(),add=o=>{if(o&&o.at>now-90e3)L.push(o)},frueh=m=>m<(S.settings.dayStart||0)*60?m+1440:m; // frueh: eine Uhrzeit vor dem Tagesbeginn gehört in die Nacht danach
  // zu: Gruppen, die erledigt sind (gezeigte Mitteilungen verschwinden)
  add(pnWoche());
  const T=TR(),lz=T&&T.rem!==false&&LST&&+LST.st>0?+LST.st:0;
  if(lz)for(let m=WAB;m<=240;m+=WALLE)add({id:'l-'+m,at:lz+m*6e4,g:'l',l:'training',ttl:WALLE,title:`${String(LST.n||'Training').slice(0,60)} läuft seit ${dur(m)}`,body:'Fertig? Dann beende das Training in Sabrly.'});else zu.add('l');
  if(N.on){
    for(const n of PNTAGE){const d=addDays(t,n),x=pnTaeglich(d);if(x)add({id:'n-'+d,at:pnAt(d,frueh(N.at)),g:'n',l:'heute',ttl:240,...x});else if(!n)zu.add('n')}
    const px=P.on?prayerHabit():null;
    for(let n=0;n<=2;n++){const d=addDays(t,n);for(const h of S.habits){const mi=pnUhr(h.time);if(h.archived||h===px||mi===null||h.created>d||!scheduled(h,d))continue;const g=`h_${d}_${h.id}`,wk=h.freq==='weekly',c=wk?weekCount(h,weekStart(d),d):0;
      if((n===0&&isDone(h,d))||(wk&&c>=h.target)){zu.add(g);continue}if(mi===N.at&&(!wk||h.target-c>6-wd(d)))continue; // steht schon in der täglichen
      const m=wk?{n:0}:missedRun(h,d);
      add({id:`h-${h.id}-${d}`,at:pnAt(d,frueh(mi)),g,l:'heute',ttl:120,title:h.name,body:m.n>=2&&m.last?`Zuletzt am ${pnDat(m.last)}. Heute wieder?`:wk?`${c} von ${h.target} diese Woche.`:'Jetzt ist deine Zeit dafür.'})}}
    for(const x of S.todos){const mi=pnUhr(x.time),g='t_'+x.id;if(x.done){if(mi!==null)zu.add(g);continue}if(!x.due||mi===null||x.due>addDays(t,30))continue;add({id:'t-'+x.id,at:pnAt(x.due,x.created===x.due?frueh(mi):mi),g,l:'aufgaben',ttl:240,title:x.title,body:`Aufgabe für ${x.time} Uhr.`})}}
  if(KAL.on)for(const [id,e] of Object.entries(KAL.e||{})){if(!e.n||!Number.isFinite(e.w)||e.w<0)continue;for(let n=0;n<=35;n++){const d=addDays(t,n);if(!kBeginnt(e,d))continue;
    const v=pnUhr(e.v),m=(v===null?480:v)-e.w,k=Math.floor(m/1440),tag=k===0?'Heute':k===-1?'Morgen':'Am '+pnDat(d);add({id:`e-${id}-${d}`,at:pnAt(addDays(d,k),m-k*1440),g:`e-${id}-${d}`,l:'kalender',ttl:Math.max(60,e.w),title:String(e.n),body:v===null?tag+'.':e.w?`${tag} um ${e.v} Uhr.`:`Jetzt, ${e.v} Uhr.`})}}
  if(P.on&&P.notify&&prayerHabit())for(let n=-1;n<=10;n++){const d=addDays(t,n),pd=prayerDay(d);if(!pd)continue;const z=pd.z,N2=z.M+(z.F2-z.M)/2;
    for(const it of pd.items){const i=it.i,g=`p_${d}_${i}`;if(it.tk){zu.add(g);continue}const nm=pLabel(i),end=i===0?z.S:i===4?N2:it.end,o={g,l:'heute'}; // erinnert wird heute und morgen, bei Fajr bis Sonnenaufgang, bei Isha bis Mitternacht
      add({id:`p-${d}-${i}`,at:pnAt(d,it.s),ttl:Math.min(180,end-it.s),title:`${nm} · ${hm(it.s)}`,body:i===0?`Am besten ${hm(z.S-40)}–${hm(z.S-10)} · Sonnenaufgang ${hm(z.S)}`:i===4?`Am besten bis Mitternacht (${hm(N2)})`:`Zeit bis ${hm(it.end)}`,...o});
      if(n<2)for(let k=1,m=it.s+alle;end-m>=5;k++,m+=alle)add({id:`p-${d}-${i}-r${k}`,at:pnAt(d,m),ttl:Math.min(14,alle-1),title:`${nm} · noch ${dur(end-m)}`,body:`Noch nicht abgehakt · ${i===0?'Sonnenaufgang ':i===4?'Mitternacht ':'Zeit bis '}${hm(end)}`,...o})}}
  return {L:L.sort((a,b)=>a.at-b.at).slice(0,450),zu}}
// Beginnt der Termin am Tag d? kEvAm meldet bei mehrtägigen auch die Folgetage
const kBeginnt=(e,d)=>kEvAm(e.z?{...e,z:undefined}:e,d);

/* --- Verschlüsseln für genau ein Gerät (RFC 8291, aes128gcm). Lesen kann es nur dieses Gerät. --- */
async function pnChiff(G,txt){const E=new TextEncoder(),ua=pnAus(G.p),au=pnAus(G.a),C=crypto.subtle,zus=(...L)=>{const o=new Uint8Array(L.reduce((n,x)=>n+x.length,0));let i=0;for(const x of L){o.set(x,i);i+=x.length}return o};
  const kp=await C.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),as=new Uint8Array(await C.exportKey('raw',kp.publicKey)),uk=await C.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const hk=async(salt,ikm,info,n)=>new Uint8Array(await C.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await C.importKey('raw',ikm,'HKDF',false,['deriveBits']),n*8));
  const sh=new Uint8Array(await C.deriveBits({name:'ECDH',public:uk},kp.privateKey,256)),ikm=await hk(au,sh,zus(E.encode('WebPush: info\0'),ua,as),32),salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hk(salt,ikm,E.encode('Content-Encoding: aes128gcm\0'),16),iv=await hk(salt,ikm,E.encode('Content-Encoding: nonce\0'),12),m=E.encode(txt),voll=new Uint8Array(Math.ceil((m.length+1)/64)*64);voll.set(m);voll[m.length]=2; // aufgefüllt, damit die Länge nichts verrät
  const ct=new Uint8Array(await C.encrypt({name:'AES-GCM',iv},await C.importKey('raw',cek,'AES-GCM',false,['encrypt']),voll));return pnB64(zus(salt,new Uint8Array([0,0,16,0,65]),as,ct))}
// Kennungen, aus denen der Dienst nichts ablesen kann
async function pnKenn(s){const x=PND.x;if(!pnXK||pnXK.x!==x)pnXK={x,k:await crypto.subtle.importKey('raw',new TextEncoder().encode(x),{name:'HMAC',hash:'SHA-256'},false,['sign'])};return pnB64((await crypto.subtle.sign('HMAC',pnXK.k,new TextEncoder().encode(s))).slice(0,15))}
// Format „Declarative Web Push“: iOS kann die Mitteilung damit notfalls auch ohne sw.js zeigen
const pnText=o=>JSON.stringify({web_push:8030,mutable:true,notification:{title:o.title,body:o.body,navigate:new URL('./',location.href).href.split('#')[0]+'#'+o.l,lang:'de',silent:false,data:{g:o.g}}});

async function pnRuf(pfad,b,ende){const u=auth&&auth.currentUser;if(!u)throw new Error('anmeldung');
  for(let i=0;;i++){const tok=await u.getIdToken(i>0),s=JSON.stringify(b),r=await fetch(pnUrl()+pfad,{method:'POST',keepalive:(!!ende||document.hidden)&&s.length<6e4,signal:AbortSignal.timeout?.(2e4),headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:s});let j=null;try{j=await r.json()}catch(e){}
    if(r.status===401&&!i)continue;return {st:r.status,j:j||{}}}}
// neu=0: Es hat sich nichts geändert, nur Zeit ist vergangen (aufgewacht, zweiter Versuch)
// Eine einzelne Änderung geht sofort, eine Serie gebündelt (pnTakt)
function pnBald(ms=700,neu=1){if(!pnGeht())return;if(neu)pnNr++;clearTimeout(pnT);pnT=setTimeout(()=>{pnT=0;pnSync()},Math.max(ms,Math.min(pnTakt,pnAb+pnTakt-Date.now())))}
// App geht zu: Erledigtes sofort stummschalten. Klein und ohne Anmeldung, das kommt auch durch, wenn der ganze Plan es nicht mehr schafft
function pnStill(){const L=pnL(),i=pnGeht()&&USER&&L.k&&L.g?[...new Set([...pnPlan(NOW()).zu].map(g=>L.g[g]).filter(Boolean))].slice(0,100):[];if(!i.length)return;L.st=1;pnLok(PNL=L);
  fetch(pnUrl()+'/still',{method:'POST',keepalive:true,body:JSON.stringify({k:L.k,i,a:1})}).catch(()=>{})}
// Abgleich: neuen Plan ablegen, falls sich etwas geändert hat. Texte gehen nur mit, wenn der Dienst sie noch nicht hat.
function pnSync(ende){if(!pnKonto()||!cloudReady||!PND.x||navigator.onLine===false||(PS().on&&wFehlt()))return Promise.resolve(false);if(pnRun){pnNoch=true;return pnRun}
  const uid=USER.uid;return pnRun=(async()=>{try{
    if(WID&&!wEin&&!ende)await Promise.race([wRun||wSync(),new Promise(r=>setTimeout(r,5000))]); // erst die Haken aus dem Claude-Widget übernehmen, sonst kämen Erinnerungen dafür wieder dazu
    const ohne=WID&&!wEin?{w:1}:{},nr=pnNr,now=NOW(),{L,zu}=pnPlan(now),D=pnDev(),alt=pnL().h,ger=D.map(([k,v])=>k+v.p).join('|'),B=[],g={};
    for(const o of L){const h=await pnKenn(['h',o.id,o.at,o.ttl,o.title,o.body,o.l,ger].join('\n'));if(o.at<=now&&!alt[h])continue; // schon vorbei zählt nur, wenn es bereits geplant war
      const gr=await pnKenn('g'+o.g);if(/^[pht]_/.test(o.g))g[o.g]=gr;B.push({o,h,i:await pnKenn('i'+o.id),t:o.at,l:Math.round(o.ttl*60),g:gr})}
    pnZu(zu);const s=await pnKenn('still'+(PND?.w||'')),neuK=!!pnL().k&&(pnL().s||pnL().k.split('.').pop())!==s,da=new Set(B.map(x=>x.h));if(!neuK&&B.every(x=>alt[x.h])&&!Object.entries(alt).some(([h,t])=>t>now&&!da.has(h))&&now-(pnL().z||0)<432e5&&!pnL().st){pnOk=nr;return true}
    let mit=new Set(B.filter(x=>!alt[x.h]).map(x=>x.h));
    for(let n=0;n<3;n++){const p=[];for(const x of B){const e={h:x.h,i:x.i,t:x.t,l:x.l,o:x.g};if(mit.has(x.h)){const txt=pnText(x.o);x.c||(x.c=Object.fromEntries(await Promise.all(D.map(async([k,v])=>[k,await pnChiff(v,txt)]))));e.c=x.c}p.push(e)}
      if(!USER||USER.uid!==uid||(pnNoch&&document.hidden))return false;pnAb=Date.now();const r=await pnRuf('/plan',{g:Object.fromEntries(D.map(([k,v])=>[k,v.e])),s,sn:PND?.w||0,p,...ohne,v:pnL().am,neu:nr===pnOk?0:1},ende);if(!USER||USER.uid!==uid)return false;
      if(r.st===409&&r.j.fehlt){mit=new Set([...mit,...r.j.fehlt]);continue}if(r.st!==200)throw new Error('HTTP '+r.st);if(r.j.alt)return true; // ein anderes Gerät hat inzwischen geplant, hier ist nichts Neues
      const war=JSON.stringify([pnL().k,pnL().g]);PNL={h:Object.fromEntries(B.map(x=>[x.h,x.t])),z:now,bis:B.length?B[B.length-1].t:0,n:B.length,k:r.j.k,s,g,am:r.j.am};pnOk=nr;pnLok(PNL);pnErr='';pnVers=0;if(war!==JSON.stringify([PNL.k,PNL.g]))wBald(300);
      const tot=[...(r.j.tot||[]),...(r.j.fremd||[])].filter(k=>D.some(([q])=>q===k));if(tot.length)await pnGeraet(Object.fromEntries(tot.map(k=>[k,0])));if((r.j.tot||[]).includes(wGer()))pnPruefen(1);return true}
    throw new Error('plan')
  }catch(e){pnErr=String(e&&e.message||e);if(++pnVers<=4)pnBald([5e3,3e4,12e4,6e5][pnVers-1],0);return false}finally{pnRun=null;if(pnNoch){pnNoch=false;if(document.hidden)pnSync(true);else pnBald(300,0)}}})()}
// Erledigtes aus der Mitteilungszentrale nehmen (klappt nicht auf jedem iOS)
async function pnZu(zu){try{const r=pnDarf()==='granted'&&await pnReg();if(r)for(const n of await r.getNotifications())if(n.data&&zu.has(n.data.g))n.close()}catch(e){}}

/* --- Pause im Training vorbei (Schalter TR().pm) ---
   Eigener kurzer Weg zum Dienst (/pause), damit nicht nach jedem Satz der ganze Plan geht. Dort liegt höchstens eine, nur für dieses Gerät; eine neue Pause ersetzt sie, „Weiter“ löscht sie.
   pzMelden() läuft mit der Leiste (wbar) zweimal je Sekunde mit und bei jedem Neuzeichnen, geschickt wird nur, was sich geändert hat. */
let pzWar=null,pzT=0,pzLauf=false,pzAb=0; // {k, at} zuletzt abgelegt
const pzZeile=()=>pnGeht()&&TR()?`<div class="srow"><span class="sx">Mitteilung am Pausenende<small>${TR().pm&&!pnHier()?'Schalte dafür zuerst Mitteilungen ein':'Auch bei gesperrtem Handy'}</small></span>${swBtn(TR().pm,'tpm','Mitteilung am Ende der Pause')}</div>`:'';
function pzSoll(){const R=UI.rest,W=UI.w;if(!R||!W||W.edit||!TR()||!TR().pm||!pnHier()||R.end<=NOW()||(wCur(W)<0&&!wFrei(W)))return null;const I=wbInfo(),body=wCur(W)<0?I.s:`${I.n} · ${I.s}`;return {k:R.end+body,at:R.end,body}}
function pzMelden(ende){if(!USER||!cloudReady){pzWar=USER?pzWar||(UI.rest&&UI.w&&TR()&&TR().pm?{k:'?',at:UI.rest.end}:null):null;return} // Neustart mitten in der Pause: beim Dienst liegt noch eine
  if(!pzWar&&!UI.rest)return;const s=pzSoll();
  if((s?s.k:'')===(pzWar?pzWar.k:'')){clearTimeout(pzT);pzT=0;return}if(!s&&(pzWar.at<=NOW()+300||!pnHier())){pzWar=null;return} // schon gekommen
  if(pzLauf||NOW()<pzAb)return;if(!ende){if(!pzT)pzT=setTimeout(()=>{pzT=0;pzSend()},350);return}clearTimeout(pzT);pzT=0;pzSend(true)}
async function pzSend(ende){const s=pzSoll(),g=wGer(),G=PND&&PND.d&&PND.d[g],uid=USER&&USER.uid;if(pzLauf||!G||!uid||(!s&&!pzWar))return;pzLauf=true;
  try{const p=[];if(s){const o={title:'Pause vorbei',body:s.body,g:'r',l:'training'};p.push({h:await pnKenn('r'+s.k),i:await pnKenn('ir'),t:s.at,l:180,o:await pnKenn('gr'),c:{[g]:await pnChiff(G,pnText(o))}})}
    pnZu(new Set(['r']));const r=await pnRuf('/pause',{g:{[g]:G.e},p},ende);if(r.st!==200)throw new Error('HTTP '+r.st);if(USER&&USER.uid===uid)pzWar=s?{k:s.k,at:s.at}:null}
  catch(e){pzAb=NOW()+(/HTTP 4/.test(e.message)?6e5:4e3)}finally{pzLauf=false;if(document.hidden)pzMelden(true)}}

/* --- Dieses Gerät an- und abmelden --- */
const pnReg=async()=>{if(!('serviceWorker' in navigator))return null;return await navigator.serviceWorker.getRegistration()||null};
const pnGeraet=d=>{const n={d,...(PND&&PND.x?{}:{x:pnB64(crypto.getRandomValues(new Uint8Array(24)))})};PND={...PND,...n,d:{...(PND&&PND.d),...d}};return dataCol().doc('push').set(clone(n),{merge:true})};
async function pnAbo(neu){const r=await fetch(pnUrl()+'/'),k=(await r.json()).k,reg=await pnReg()||await navigator.serviceWorker.register('sw.js');if(!k)throw new Error('schlüssel');if(!reg.active)await Promise.race([navigator.serviceWorker.ready,new Promise((a,b)=>setTimeout(()=>b(new Error('sw')),8000))]);
  let s=await reg.pushManager.getSubscription();if(s&&(neu||(s.options&&s.options.applicationServerKey&&pnB64(s.options.applicationServerKey)!==k))){await s.unsubscribe();s=null}
  if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pnAus(k)});const j=s.toJSON();return {e:j.endpoint,p:j.keys.p256dh,a:j.keys.auth,n:pnName(),t:NOW()}}
const pnName=()=>{const u=navigator.userAgent;return /iPhone/.test(u)?'iPhone':/iPad/.test(u)||(pnIos()&&!/iPhone/.test(u))?'iPad':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Windows/.test(u)?'PC':'Gerät'};
async function pnEin(){const p=await Notification.requestPermission();if(p!=='granted')return false;if(!cloudReady)throw new Error('sync');const G=await pnAbo();await pnGeraet({[wGer()]:G});await pnSync();if(!pnHier())throw new Error('fremd');return true}
async function pnWeg(){const g=wGer(),reg=await pnReg().catch(()=>null);try{const s=reg&&await reg.pushManager.getSubscription();if(s)await s.unsubscribe()}catch(e){}
  if(!PND||!PND.d||!PND.d[g])return;const letzte=pnDev().every(([k])=>k===g);if(letzte)PND.sc=1;const w=pnGeraet({[g]:0});if(letzte)dataCol().doc('push').set({sc:1},{merge:true}).catch(()=>{});await w;PNL=null;pnLok(null);if(letzte)await pnRuf('/aus',{});else await pnSync()}
// Beim Öffnen: Hat iOS das Abo erneuert oder die Erlaubnis entzogen? Dann still nachziehen.
let pnGep=false;async function pnPruefen(neu){if(!pnKann()||!USER||!PND||!PND.d||!PND.d[wGer()]&&!neu||(pnGep&&!neu))return;pnGep=true;const uid=USER.uid;
  try{if(pnDarf()!=='granted'){await pnGeraet({[wGer()]:0});renderIdle();return}
    const G=await pnAbo(neu),A=PND.d[wGer()];if(!USER||USER.uid!==uid)return;if(!A||A.e!==G.e||A.p!==G.p){await pnGeraet({[wGer()]:G});pnBald(200)}}catch(e){pnGep=false}}
// Dokument „push“ vom Server
function pnDocStand(d){const n=d&&d.d?d:null;if(JSON.stringify(n)===JSON.stringify(PND))return false;PND=n;if(n){pnPruefen();pnBald()}return true}
function pnLeeren(ab){pzWar=null;pzAb=0;PND=null;PNL=null;pnXK=null;pnGep=false;pnErr='';pnVers=pnOk=pnAb=0;clearTimeout(pnT);pnT=0;if(ab&&pnKann())pnReg().then(r=>r&&r.pushManager.getSubscription()).then(s=>s&&s.unsubscribe()).catch(()=>{})}
async function pnProbe(){const D=pnDev().filter(([k])=>k===wGer()),o={title:'Sabrly',body:'Mitteilungen sind an.',g:'probe',l:'heute'},txt=pnText(o),c={};for(const [k,v] of D)c[k]=await pnChiff(v,txt);
  const r=await pnRuf('/jetzt',{g:Object.fromEntries(D.map(([k,v])=>[k,v.e])),p:[{h:await pnKenn('probe'+NOW()),i:'probe',t:0,l:300,c}]}),st=r.j.r&&r.j.r[wGer()];if(st===404||st===410){await pnGeraet({[wGer()]:0});await pnPruefen(1);return false}return st>=200&&st<300}
// Tipp auf eine Mitteilung: sw.js legt das Ziel ab, weil iOS es beim Öffnen manchmal verliert
async function pnLink(){if(neuDa===2)return;try{const c=await caches.open('sabrly-link'),r=await c.match('link');if(!r)return;const j=await r.json();await c.delete('link');if(Date.now()-j.t<12e4&&/^[a-z]{1,20}$/.test(j.l||'')){LINK=j.l;runLink()}}catch(e){}}

/* --- Seite „Mitteilungen“ --- */
const pnTippWeg=v=>{try{if(v)localStorage.setItem(PNTIPP,'1');return localStorage.getItem(PNTIPP)}catch(e){return 1}};
// Hinweis auf Heute, bis man sich einmal entschieden hat
const pnTipp=()=>pnKann()&&USER&&pnDarf()==='default'&&!pnTippWeg()?`<div class="nudge mitt" id="mitt"><span style="color:var(--c)">${ICO.bell}</span><button type="button" class="tx" data-a="spage" data-v="snotif"><b>Mitteilungen einschalten</b>Direkt von Sabrly, auch bei gesperrtem Handy.</button><button type="button" class="nx" data-a="pntippweg" aria-label="Hinweis ausblenden">${ICO.x}</button></div>`:'';
const pnWert=()=>!notifOn()?'Aus':pnGeht()&&USER?(pnHier()?'An':pnKonto()||notifAge()!=null?'An':'Einrichten'):notifWarn()?'<span style="color:var(--amber)">Pausiert</span>':notifAge()==null?'Einrichten':'An';
const pnVor=z=>{const h=(NOW()-z)/36e5;return h<1?'gerade eben':h<48?`vor ${Math.round(h)} h`:`vor ${Math.round(h/24)} Tagen`};
function pnKopf(){const P=UI.page,L=pnL(),err=P.err?`<div class="nudge crit" id="mit-err">${esc(P.err)}</div>`:'';
  if(!USER)return `<div class="card glass stack" id="mit" data-st="konto"><b>Dafür brauchst du ein Konto</b><span class="hint">Damit Mitteilungen auch kommen, wenn Sabrly zu ist.</span></div>`;
  if(pnHier()){const alt=L.z&&NOW()-L.z>1728e5,w=pnDev().filter(([k])=>k!==wGer()).map(([,v])=>v.n||'Gerät');
    return `<div class="nudge" id="mit" data-st="an" style="--c:${alt?'var(--amber)':'var(--ok-t)'}"><span style="color:var(--c)">${ICO.bell}</span><span class="tx"><b>Mitteilungen sind an</b>${L.z?`Aktualisiert ${pnVor(L.z)}${L.bis?`, geplant bis ${pnDat(iso(new Date(L.bis)))}`:''}.`:pnErr?'Noch nicht abgeglichen, Sabrly versucht es gleich noch einmal.':'Wird eingerichtet …'}${w.length?` Auch an: ${esc([...new Set(w)].join(', '))}.`:''}</span></div>${err}
    <div class="btns"><button type="button" class="btn" data-a="pnprobe" ${P.busy?'disabled':''}>${P.busy?'Einen Moment …':'Probe senden'}</button><button type="button" class="btn" data-a="pnaus" ${P.busy?'disabled':''}>Hier ausschalten</button></div>`}
  if(!pnKann())return pnIos()&&!pnHome()?`<div class="card glass stack" id="mit" data-st="home" style="gap:12px"><b>Leg Sabrly auf den Home-Bildschirm</b><span class="hint">Nur von dort darf Sabrly dir Mitteilungen schicken.</span><ol class="steps"><li>In Safari auf „Teilen“ tippen.</li><li>„Zum Home-Bildschirm“ wählen.</li><li>Sabrly von dort öffnen und hierher zurückkommen.</li></ol></div>`
    :`<div class="card glass stack" id="mit" data-st="nein"><b>Dieses Gerät kann das nicht</b><span class="hint">Auf dem iPhone brauchst du iOS 16.4 oder neuer.</span></div>`;
  if(pnDarf()==='denied')return `<div class="card glass stack" id="mit" data-st="zu" style="gap:12px"><b>Im ${pnIos()?'iPhone':'Browser'} ausgeschaltet</b><span class="hint">${pnIos()?'Öffne die iPhone-Einstellungen, dann „Mitteilungen“, „Sabrly“ und schalte „Mitteilungen erlauben“ ein.':'Erlaube Mitteilungen für diese Seite in den Einstellungen deines Browsers.'} Danach Sabrly neu öffnen.</span></div>`;
  return `<div class="card glass stack mitan" id="mit" data-st="neu"><span class="mitic">${ICO.bell}</span><b>Direkt von Sabrly</b><span class="hint">Auch bei gesperrtem Handy. Sobald du etwas abhakst, hören die Erinnerungen dafür auf.</span>${err}<button type="button" class="btn pri" data-a="pnein" ${P.busy?'disabled':''}>${P.busy?'Einen Moment …':'Mitteilungen erlauben'}</button></div>`}
function pSNotif(){const P=PS(),N=NUD(),neu=pnGeht(),age=notifAge(),old=age!=null&&age>48,u=NST&&NST.until?new Date(NST.until):null,ago=age==null?'':age<1?'gerade eben':age<48?`vor ${Math.round(age)} h`:`vor ${Math.round(age/24)} Tagen`;
  return `${topbar('Mitteilungen')}
  ${neu?pnKopf():`<div class="nudge" style="--c:${age==null?'var(--faint)':old?'var(--amber)':'var(--ok-t)'}" data-st="${age==null?'neu':old?'alt':'ok'}"><span style="color:${age==null?'var(--muted)':'var(--c)'}">${ICO.bell}</span><span class="tx"><b>${age==null?'Noch nicht eingerichtet':old?`Seit ${Math.round(age/24)} Tagen nicht erneuert`:'Mitteilungen laufen'}</b>${age==null?'Mitteilungen schickt die App Scriptable für Sabrly.':`Zuletzt erneuert ${ago}.${u?` Geplant bis ${fmtShort(iso(u))}.`:''}`}</span></div>`}
  <div class="list set flat">
    ${P.on?`<div class="srow"><span class="sx">Gebete<small>Zum Beginn, dann bis du abhakst</small></span>${swBtn(P.notify,'pnotify','Gebets-Mitteilungen')}</div>${P.notify?`<label class="srow" for="p-alle"><span class="sx">Ans Gebet erinnern</span><select class="tinput" id="p-alle" data-pset="alle">${PALLE.map(n=>`<option value="${n}"${n===pAlle()?' selected':''}>alle ${n} Min.</option>`).join('')}</select></label>`:''}`:''}
    <div class="srow"><span class="sx">Habits und Aufgaben<small>Täglich, solange etwas offen ist, und zu deinen Uhrzeiten</small></span>${swBtn(N.on,'nudge','Erinnerung an Habits und Aufgaben')}</div>
    ${N.on?`<label class="srow" for="n-at"><span class="sx">Tägliche Erinnerung um</span><input class="tinput" type="time" id="n-at" data-nat="1" value="${hm(N.at)}" style="width:auto"></label>`:''}
    ${TR()?`<div class="srow"><span class="sx">Laufendes Training<small>Ab 60 Minuten alle 15, falls du das Beenden vergisst</small></span>${swBtn(TR().rem!==false,'trem','Ans Beenden des Trainings erinnern')}</div>${pzZeile()}`:''}
    <div class="srow"><span class="sx">Woche planen<small>Sonntag um 18 Uhr mit kurzem Rückblick</small></span>${swBtn(S.settings.weekNotify!==false,'weeknotify','Sonntags-Erinnerung')}</div></div>
  ${neu&&NST&&pnKonto()?`<div class="list set flat"><div class="srow"><span class="sx">Zusätzlich über Scriptable<small>${PND.sc===0?'Aus. Scriptable plant beim nächsten Lauf nichts mehr.':'Schalte das aus, sobald die neuen zuverlässig kommen. Bis dahin kommt alles doppelt.'}</small></span>${swBtn(PND.sc!==0,'pnsc','Mitteilungen zusätzlich über Scriptable')}</div></div>`:''}
  ${neu?'':`<section class="sec"><h2>So bleiben sie zuverlässig</h2><div class="card glass stack" style="gap:12px"><span class="hint">Eine Automation erneuert die Mitteilungen im Hintergrund, sobald du zum Beispiel WhatsApp öffnest. So weiß dein iPhone, was du schon abgehakt hast${TR()?' und ob ein Training läuft':''}. Einmal einrichten genügt.</span>
    <ol class="steps"><li>App „Kurzbefehle“ öffnen, unten „Automation“, dann „+“ und „App“.</li><li>Apps wählen, die du jeden Tag öffnest, zum Beispiel WhatsApp. Dazu „Geöffnet“ und „Sofort ausführen“, falls danach gefragt wird.</li><li>Unter „Suchen“ Scriptable eingeben, „Run Script“ hinzufügen und als Skript „Sabrly“ wählen.</li><li>Mit dem kleinen Pfeil aufklappen, als Text <code>sync</code> eintragen, „Beim Ausführen öffnen“ und „Beim Ausführen anzeigen“ ausschalten.</li></ol>
    <span class="hint">In älteren Versionen heißen die Felder „Parameter“ und „Run In App“.</span>
    ${TR()&&TR().rem!==false?'<span class="hint">Fürs Training: Öffne währenddessen einmal eine dieser Apps, dann erinnert dich dein iPhone auch gesperrt. In Sabrly selbst kommt die Erinnerung immer.</span>':''}</div></section>`}`}
Object.assign(PAGES,{snotif:pSNotif});
const pnTu=async(f,fehler)=>{const P=UI.page;if(!P||P.busy)return;P.busy=1;P.err='';render();try{await f(P)}catch(e){console.warn(e);P.err=navigator.onLine===false?'Keine Internetverbindung.':e.message==='fremd'?'Mit diesem Browser geht das leider nicht.':fehler}P.busy=0;if(UI.page===P)render()};
Object.assign(ACT,{
  pnein:()=>pnTu(async()=>{if(await pnEin()){pnTippWeg(1);await pnProbe()}},'Das hat nicht geklappt. Probier es gleich nochmal.'),
  pnprobe:()=>pnTu(async P=>{if(!await pnProbe())P.err='Die Probe kam nicht durch. Probier es gleich nochmal.';else toast('Probe ist unterwegs')},'Die Probe kam nicht durch. Probier es gleich nochmal.'),
  pnaus:()=>pnTu(async()=>{await pnWeg();toast('Mitteilungen sind hier aus')},'Das hat nicht geklappt. Probier es gleich nochmal.'),
  pnsc:()=>{const sc=PND.sc===0?1:0;PND.sc=sc;dataCol().doc('push').set({sc},{merge:true}).catch(fail);render()},
  pntippweg:()=>{pnTippWeg(1);render()}});
HAPTIC.add('pnsc');
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.sabrly==='link')pnLink()});
setInterval(()=>{if(!document.hidden)pnBald(700,0)},18e5);
