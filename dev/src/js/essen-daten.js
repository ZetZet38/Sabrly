/* ---------- Ernährung: Daten und Rechnen ----------
   Eigene Dokumente, damit Habits, Aufgaben und Training unberührt bleiben:
     ern         {on: ±Zeit des Schalters, z: Ziele, g: Wasser-Einstellung, p: {id: Lebensmittel}}         eigene, gemerkte und korrigierte Lebensmittel, Rezepte, Favoriten
     e-JJJJ-MM   {days: {Tag: {ok, e: {id: Eintrag}, w: {id: Glas}}}}         was gegessen und getrunken wurde; ok = ±Zeit, von Hand: positiv = „Tag fertig“, negativ = wieder offen, 0 = endet von selbst (eHand, eFertig)
   In Firestore steht jedes Lebensmittel und jeder Eintrag als kurzer JSON-Text unter seiner Kennung und wird mit merge geschrieben.
   Damit kommt jeder Eintrag genau einmal an, auch wenn er offline entstand oder zwei Geräte gleichzeitig schreiben. Gelöschtes bleibt
   als {x:1} stehen; bei gleicher Kennung gewinnt der spätere Zeitstempel t. Bei Lebensmitteln zählt für die Werte ein eigener Stand tv:
   Wer ein Produkt nur einträgt, überschreibt damit nie die Korrektur von einem anderen Gerät. Geschrieben wird nur, was der Server noch nicht hat.

   Nährwerte v: Liste [kcal, Protein, Kohlenhydrate, Zucker, Fett, gesättigt, Ballaststoffe, Salz], null = unbekannt (nie 0).
   Bezug: je 100 g (u 'g'), je 100 ml (u 'ml') oder je Stück ohne Gewicht (u 'x').
   Lebensmittel {t,tv,n,br,u,v,st:[[Stück,Gramm]],src:'off'|'own'|'bls'|'tr'|'rez',ok,fav,c,h: geholt am,lu,la:[Menge,Stück|'',Einheit],z,w}; ok = von Hand bestätigt, wird nie überschrieben;
     c = geschätzt („ca.“); Rezept: z Zutaten, w Gesamtgewicht gekocht (null = nur Anteil am Topf)
   Eintrag {t,a: angelegt,m: Mahlzeit,n,r: Kennung des Lebensmittels,q: Menge in g/ml/Stück,u,v,s:[Anzahl,Stück,Gramm]|null,c}
   Glas {t,a: getrunken um,q: ml}; Wasser-Einstellung g {t,on,ml: Glasgröße,z: Tagesziel in ml|null}. Seite und Fenster dazu: wasser.js */
const N_K=0,N_P=1,N_C=2,N_Z=3,N_F=4,N_S=5,N_B=6,N_N=7;
const NNAME=['Energie','Protein','Kohlenhydrate','davon Zucker','Fett','davon gesättigt','Ballaststoffe','Salz'];
const LABEL=[N_F,N_S,N_C,N_Z,N_B,N_P,N_N]; // Reihenfolge wie auf dem Etikett
const MEALS=[['f','Frühstück'],['m','Mittagessen'],['a','Abendessen'],['s','Snacks']],MEALN=Object.fromEntries(MEALS);
const KJ=4.184;
const ernLeer=()=>({on:0,z:null,g:null,p:{}});
let ERN=ernLeer(),ELOG={},eClock=0;
const ernOn=()=>ERN.on>0;
const eSchalt=x=>x===true?1:typeof x==='number'&&isFinite(x)?x:0; // ein Schalter merkt sich, wann er zuletzt umgelegt wurde: ±Zeit
const isE=k=>k==='ern'||/^e-\d{4}-\d\d$/.test(k);
const ekey=d=>'e-'+d.slice(0,7);
const eNum=x=>{if(x===null||x===undefined||x==='')return null;const n=typeof x==='number'?x:parseFloat(String(x).replace(/\s/g,'').replace(',','.'));return isFinite(n)&&n>=0?n:null};
const eVals=v=>Array.from({length:8},(_,i)=>eNum(Array.isArray(v)?v[i]:null));
const eObj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};

/* --- prüfen und aufräumen: Daten kommen auch aus Backups und von anderen Geräten --- */
const eStk=st=>(Array.isArray(st)?st:[]).filter(x=>Array.isArray(x)&&String(x[0]||'').trim()&&eNum(x[1])>0).slice(0,8).map(x=>[String(x[0]).slice(0,30),eNum(x[1])]);
const eKenn=k=>/^[\w-]{1,60}$/.test(k)?k:''; // Kennungen landen in HTML und Adressen: nur Buchstaben, Ziffern, _ und -
// letzte Menge: gilt nur, solange Einheit und Stück noch zum Lebensmittel passen
const eLa=(la,o)=>{if(!Array.isArray(la)||!(eNum(la[0])>0))return null;const q=eNum(la[0]),s=String(la[1]||'').slice(0,30);if(s==='Topf')return o.src==='rez'?[q,s,o.u]:null;
  return (la[2]&&la[2]!==o.u)||(s&&!o.st.some(x=>x[0]===s))?null:[q,s,o.u]};
function normFood(f){f=eObj(f);if(f.x)return {t:+f.t||0,x:1};
  const o={t:+f.t||0,tv:+f.tv||0,n:String(f.n||'').slice(0,90)||'Lebensmittel',br:String(f.br||'').slice(0,60),u:f.u==='ml'||f.u==='x'?f.u:'g',v:eVals(f.v),st:eStk(f.st),src:['off','own','bls','tr','rez'].includes(f.src)?f.src:'own',
    ok:f.ok?1:0,fav:f.fav?1:0,c:f.c?1:0,h:+f.h||0,lu:+f.lu||0,la:null};o.la=eLa(f.la,o);
  if(o.src==='rez'){o.z=(Array.isArray(f.z)?f.z:[]).map(eObj).map(z=>({n:String(z.n||'').slice(0,90),r:eKenn(z.r),q:eNum(z.q)||0,u:z.u==='ml'||z.u==='x'?z.u:'g',v:eVals(z.v),s:eTeil(z.s),c:z.c?1:0})).slice(0,60);o.w=eNum(f.w)||null}
  return o}
const eTeil=s=>Array.isArray(s)&&eNum(s[0])>0&&s[1]?[eNum(s[0]),String(s[1]).slice(0,30),eNum(s[2])]:null;
function normEintrag(e){e=eObj(e);if(e.x)return {t:+e.t||0,x:1};
  return {t:+e.t||0,a:+e.a||+e.t||0,m:MEALN[e.m]?e.m:'s',n:String(e.n||'Eintrag').slice(0,90),r:eKenn(e.r),q:eNum(e.q)||0,u:e.u==='ml'||e.u==='x'?e.u:'g',v:eVals(e.v),s:eTeil(e.s),c:e.c?1:0}}
function normZiele(z){z=eObj(z);if(!z.t)return null;const g=o=>{o=eObj(o);const r={};for(const k of ['k','p','c','f'])r[k]=eNum(o[k])||null;return r};
  return {t:+z.t,...g(z),tr:z.tr?g(z.tr):null}}
function normGlas(w){w=eObj(w);if(w.x)return {t:+w.t||0,x:1};const q=Math.round(eNum(w.q)||0);return q>0?{t:+w.t||0,a:+w.a||+w.t||0,q:Math.min(5000,q)}:null}
function normWasser(g){g=eObj(g);if(!g.t)return null;const ml=Math.round(eNum(g.ml)||0),z=Math.round(eNum(g.z)||0);return {t:+g.t,on:g.on===0?0:1,ml:ml>=20&&ml<=2000?ml:250,z:z>=100&&z<=20000?z:null}}
const eParse=x=>{if(typeof x!=='string')return x;try{return JSON.parse(x)}catch(e){return null}};
const eMap=(o,f)=>{const r={};for(const [k,x] of Object.entries(eObj(o))){const y=f(x,k);if(y)r[k]=y}return r};
const normErn=d=>{d=eObj(d);return {on:eSchalt(d.on),z:normZiele(eParse(d.z)),g:normWasser(eParse(d.g)),p:eMap(d.p,(x,k)=>{x=eParse(x);return x&&eKenn(k)&&normFood(x)})}};
const normMonat=d=>({days:eMap(eObj(d).days,(x,d)=>{x=eObj(x);return /^\d{4}-\d\d-\d\d$/.test(d)&&{ok:eSchalt(x.ok),e:eMap(x.e,(y,k)=>{y=eParse(y);return y&&eKenn(k)&&normEintrag(y)}),w:eMap(x.w,(y,k)=>{y=eParse(y);return y&&eKenn(k)&&normGlas(y)})}})});
const normLog=o=>eMap(o,(m,k)=>k!=='ern'&&isE(k)&&normMonat(m)); // {e-JJJJ-MM: Monat}

/* --- Abgleich mit Firestore und Handy (wird aus store.js aufgerufen) --- */
// eSrv = Stand, den der Server kennt (oder der schon zu ihm unterwegs ist), eFlug = Schreibvorgänge ohne Antwort
let eSrv={},eFlug={};
const eText=(k,x)=>{const J=y=>JSON.stringify(y);return k==='ern'?{on:x.on||0,z:x.z?J(x.z):null,g:x.g?J(x.g):null,p:eMap(x.p,J)}:{days:eMap(x.days,d=>({ok:d.ok||0,e:eMap(d.e,J),w:eMap(d.w,J)}))}};
// Was dem Server fehlt, oder null. Nur geänderte Kennungen: Ein Gerät, das lange ohne Netz war, holt so nichts Gelöschtes zurück.
// Leere Listen bleiben weg, denn {} würde beim Zusammenführen in Firestore die ganze Liste ersetzen.
function ernBody(k){if(k!=='ern'&&!ELOG[k])return null;const n=eText(k,k==='ern'?ERN:ELOG[k]),a=eSrv[k]||{},b={},voll=o=>Object.keys(o).length>0,neu=(x,y)=>Object.fromEntries(Object.entries(x).filter(([i,v])=>v!==(y||{})[i]));
  if(k==='ern'){if(n.on!==(a.on||0))b.on=n.on;if(n.z!==(a.z||null))b.z=n.z;if(n.g!==(a.g||null))b.g=n.g;const p=neu(n.p,a.p);if(voll(p))b.p=p;if(voll(b))b.v=1}
  else{const D={};for(const [d,x] of Object.entries(n.days)){const y=(a.days&&a.days[d])||{},q={},e=neu(x.e,y.e),w=neu(x.w,y.w);if(x.ok!==(y.ok||0))q.ok=x.ok;if(voll(e))q.e=e;if(voll(w))q.w=w;if(voll(q))D[d]=q}if(voll(D))b.days=D}
  return voll(b)?b:null}
function ernSenden(k){const b=ernBody(k);if(b){eSrv[k]=eText(k,k==='ern'?ERN:ELOG[k]);eFlug[k]=(eFlug[k]||0)+1}return b}
function ernDa(k,b){if(b)eFlug[k]--;if(!eFlug[k]&&!localPending(k)&&eOffen.delete(k))ernSaveLocal()} // alles bestätigt
function ernNein(k){eFlug[k]--;delete eSrv[k];eStop=Date.now();eLuecke.add(k);ernNach()} // abgelehnt: beim nächsten Mal alles schicken
// Dokumente, denen auf dem Server etwas fehlt: sofort nachreichen, nach einem abgelehnten Schreibversuch erst eine Minute später
const eLuecke=new Set();let eLueckeT=0;
function ernNach(){clearTimeout(eLueckeT);if(!eLuecke.size)return;const ms=eStop+6e4-Date.now();if(ms>0){eLueckeT=setTimeout(ernNach,ms+50);return}
  for(const k of eLuecke)if(!localPending(k))rev[k]=(rev[k]||0)+1;eLuecke.clear();if(cloudReady)flushBald()}
// zusammenführen: je Kennung gewinnt der spätere Stand; fehlt dem Server etwas, wird es nachgereicht
function eMerge(loc,rem,wahl){const out={...rem};let push=false;for(const id of Object.keys(rem))eClock=Math.max(eClock,rem[id].t);for(const [id,x] of Object.entries(loc)){const y=out[id],n=!y?x:wahl?wahl(x,y):x.t>y.t?x:y;if(n!==y){out[id]=n;push=true}}return [out,push]}
// zwei Stände eines Lebensmittels: Werte vom späteren tv, Favorit und letzte Menge vom späteren t
function eBeide(a,b){const n=a.t>b.t?a:b;if(a.x||b.x||a.tv===b.tv)return n;const w=a.tv>b.tv?a:b;if(w===n)return n;const m=normFood({...w,t:n.t,fav:n.fav,lu:n.lu,la:n.la});return JSON.stringify(m)===JSON.stringify(b)?b:m}
const eJung=(a,b)=>Math.abs(a||0)>Math.abs(b||0)?a:b||0;
const eRoh={}; // zuletzt übernommenes Dokument als Text
let eMerkT=false;const eMerkJetzt=()=>{if(eMerkT){eMerkT=false;ernSaveLocal()}}; // nach einem Schwung Dokumente nur einmal sichern
function ernApply(k,raw){const pend=localPending(k),roh=JSON.stringify(raw);if(roh===eRoh[k]&&eSrv[k]&&!pend&&!eFlug[k])return false;eRoh[k]=roh; // unverändert: nichts zu rechnen
  let push=false,alt,neu;
  if(k==='ern'){const r=normErn(raw),[p,x]=eMerge(ERN.p,r.p,eBeide);eSrv[k]=eText(k,r);alt=ERN;neu={on:eJung(ERN.on,r.on),z:ERN.z&&(!r.z||ERN.z.t>r.z.t)?ERN.z:r.z,g:ERN.g&&(!r.g||ERN.g.t>r.g.t)?ERN.g:r.g,p};push=x||neu.on!==r.on||neu.z!==r.z||neu.g!==r.g;ERN=neu}
  else{const r=normMonat(raw),L=ELOG[k]||{days:{}},days={...r.days};eSrv[k]=eText(k,r);alt=ELOG[k];
    for(const [d,x] of Object.entries(L.days)){const y=days[d]||{ok:0,e:{},w:{}},[e,m]=eMerge(x.e,y.e),[w,n]=eMerge(x.w||{},y.w),ok=eJung(x.ok,y.ok),mehr=m||n||ok!==y.ok;if(mehr)push=true;if(mehr||days[d])days[d]={ok,e,w}}
    neu=ELOG[k]={days}}
  if(push&&!pend){eLuecke.add(k);ernNach()}
  const ch=JSON.stringify(alt)!==JSON.stringify(neu);if(ch)eMerkT=true;return ch}
const ernKeys=()=>[...(ERN.on||ERN.z||ERN.g||Object.keys(ERN.p).length?['ern']:[]),...Object.keys(ELOG)];
// Auf dem Handy liegen mit Konto die letzten vier Monate und alles, was der Server noch nicht bestätigt hat (D), ohne Konto alles.
// D übersteht einen Neustart: So geht ein Eintrag ohne Internet nicht verloren, auch wenn die App dazwischen geschlossen wird.
const eOffen=new Set();let eStop=0; // eStop: letzter abgelehnter Schreibversuch
function ernSaveLocal(){const ks=Object.keys(ELOG).sort(),D=[...eOffen],pack=n=>JSON.stringify({ERN,D,ELOG:Object.fromEntries(ks.filter((k,i)=>!n||i>=ks.length-n||eOffen.has(k)).map(k=>[k,ELOG[k]]))});
  if(!ernKeys().length){try{localStorage.removeItem(lsKey()+':ern')}catch(e){}return}
  for(const n of USER?[4,1,1]:[0])try{localStorage.setItem(lsKey()+':ern',pack(n));return}catch(e){if(n===1)saveLocal(true)} // voll: auch alte Monate vom Gerät nehmen
  lsVoll()}
function ernLoadLocal(key){ernLeeren();try{const r=JSON.parse(localStorage.getItem((key||lsKey())+':ern')||'null');if(r){ERN=normErn(r.ERN);ELOG=normLog(r.ELOG);
  if(USER)for(const k of Array.isArray(r.D)?r.D:[])if(k==='ern'||ELOG[k]){eOffen.add(k);rev[k]=(rev[k]||0)+1}}}catch(e){}}
function ernLeeren(){ERN=ernLeer();ELOG={};eOffen.clear();eLuecke.clear();clearTimeout(eLueckeT);eSrv={};eFlug={}}
// Bevor Ernährung zum ersten Mal angeht, legt Sabrly eine Kopie aller bisherigen Daten ab (users/{uid}/backup, wird nie überschrieben)
// Auf einem neuen Gerät liegt vor dem ersten Abgleich noch nichts Echtes: dann erst danach sichern (Merker :ernsich, siehe store.js)
const eSichOffen=()=>{try{return localStorage.getItem(lsKey()+':ernsich')==='1'}catch(e){return false}},eSichMerk=an=>{try{if(an)localStorage.setItem(lsKey()+':ernsich','1');else localStorage.removeItem(lsKey()+':ernsich')}catch(e){}};let eSichLauf=false;
async function ernSichern(){
  if(!USER||!fs){try{const k=lsKey()+':vor-ernaehrung';if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({S,LOGS}))}catch(e){}return}
  eSichMerk(true);if(!cloudReady||eSichLauf)return;eSichLauf=true;const uid=USER.uid,D=clone({state:S,...LOGS}),c=fs.collection('users').doc(uid).collection('backup');
  try{const da=await c.doc('vor-ernaehrung-state').get();if(!da.exists)await Promise.all(Object.entries(D).map(([k,x])=>c.doc('vor-ernaehrung-'+k).set(x)));if(USER&&USER.uid===uid)eSichMerk(false)}catch(e){}finally{eSichLauf=false}}

/* --- rechnen --- */
const ePart=(x,i)=>x.v[i]===null?null:x.v[i]*(x.u==='x'?x.q:x.q/100);
// Summe je Nährwert; unk = wie viele Einträge diesen Wert nicht kennen
function eSum(L){const s=Array(8).fill(0),unk=Array(8).fill(0);for(const x of L)for(let i=0;i<8;i++){const p=ePart(x,i);if(p===null)unk[i]++;else s[i]+=p}return {s,unk,n:L.length,c:L.some(x=>x.c)}}
const eDay=d=>ELOG[ekey(d)]?.days?.[d]||null;
const eList=(d,m)=>Object.entries(eDay(d)?.e||{}).filter(([,x])=>!x.x&&(!m||x.m===m)).map(([id,x])=>({id,...x})).sort((a,b)=>a.a-b.a||(a.id<b.id?-1:1));
function eDayEnsure(d){const k=ekey(d);if(!ELOG[k])ELOG[k]={days:{}};const D=ELOG[k].days[d]||(ELOG[k].days[d]={ok:0,e:{},w:{}});if(!D.w)D.w={};return D}
const eNow=()=>(eClock=Math.max(eClock+1,Date.now())); // immer steigend, auch wenn die Uhr zurückgestellt wird
/* Wasser: was über das Glas eingetragen ist und jedes Getränk aus der Essensliste (Kaffee, Tee, Saft, Milch …). Nur Getränke, die noch welche sind: kein Pulver, Sirup oder Öl.
   In ml angegeben ist fast nur Flüssiges; Getränke aus dem BLS stehen in g, dort reicht 1 g = 1 ml. */
const KEINTRUNK=/pulver|konzentrat|dicksaft|sirup|öl(?![a-zäöüß])|so(ß|ss)e|sauce|dressing|marinade|essig|sahne|kondens|dick-?milch|sauermilch|suppe|brühe|eis(?![a-zäöüß])|kokosmilch|eiscreme|pudding|ketchup|senf|honig(?!melone)|kapsel|bohnen|joghurt(?!getränk|drink)/i,
  TRUNK=/(saft|nektar|schorle|getränk|drink|shake|smoothie|kefir|molke|limonade|ayran|tee|kaffee|cappuccino|espresso|macchiato|kakao|wasser)(?![a-zäöüß])|^(\S*[-/])?(voll|roh|vorzugs|schaf|ziegen|butter|bananen|erdbeer)?milch(?![a-zäöüß/-])|^trinkjoghurt/i;
function eTrunk(x){if(x.u==='x'||!(x.q>0)||x.v[0]>150)return 0; // über 150 kcal je 100 ml trinkt man nicht: Eis, Soße, Öl
  const n=String(x.n);if(/^bN\d/.test(x.r||''))return /pulver/i.test(n.split(' aus ')[0])?0:x.q;const k=n.split(/,| mit | in | im /)[0];
  return KEINTRUNK.test(/^trinkjoghurt/i.test(n)?'':k.replace(/(mit |und )s(?=ahne)/gi,'$1'))?0:x.u==='ml'||(TRUNK.test(k)&&!/ in \S*(saft|milch)|käse/i.test(n))?x.q:0}
const eGlaeser=d=>Object.entries(eDay(d)?.w||{}).filter(([,x])=>!x.x).map(([id,x])=>({id,...x}));
// alles Getrunkene eines Tages nach Uhrzeit; id fehlt bei Getränken aus der Essensliste
const eTrinken=d=>[...eGlaeser(d),...eList(d).map(x=>({n:x.n,a:x.a,q:eTrunk(x)})).filter(x=>x.q)].sort((a,b)=>a.a-b.a);
const eMl=d=>eTrinken(d).reduce((a,x)=>a+x.q,0);
const eWEin=()=>ERN.g||{on:1,ml:250,z:null},wasserOn=()=>ernOn()&&eWEin().on>0;
// Rezept: Werte je 100 g gekocht, ohne Gesamtgewicht je ganzem Topf
function rezVals(z,w){const S8=eSum(z);return Array.from({length:8},(_,i)=>!z.length||S8.unk[i]?null:w?S8.s[i]/w*100:S8.s[i])}
const rezRoh=z=>z.reduce((a,x)=>a+(x.u==='x'?0:x.q),0);
// kcal aus den Nährwerten (EU-Faktoren): Protein und Kohlenhydrate 4, Fett 9, Ballaststoffe 2
const eAtw=v=>v[N_P]===null||v[N_C]===null||v[N_F]===null?null:4*v[N_P]+4*v[N_C]+9*v[N_F]+2*(v[N_B]||0);
// Was am Etikett nicht stimmen kann. Leere Liste = unauffällig.
function eCheck(v,u,kj){const w=[],k=v[N_K],per=u==='x'?null:100;
  if(per&&k!==null&&k>905)w.push('kj');
  else if(kj!==null&&kj!==undefined&&k!==null&&Math.abs(kj/KJ-k)>Math.max(12,k*.1))w.push('kjk');
  if(per&&v[N_P]!==null&&v[N_C]!==null&&v[N_F]!==null&&v[N_P]+v[N_C]+v[N_F]>(u==='ml'?140:101.5))w.push('sum');
  if(v[N_Z]!==null&&v[N_C]!==null&&v[N_Z]>v[N_C]+.6)w.push('zucker');
  if(v[N_S]!==null&&v[N_F]!==null&&v[N_S]>v[N_F]+.6)w.push('fett');
  const a=eAtw(v);if(!w.includes('kj')&&k!==null&&a!==null&&Math.abs(a-k)>Math.max(per?22:60,k*.2))w.push('makro');
  return w}
const EWARN={kj:'Über 900 kcal je 100 g gibt es nicht. Das ist vermutlich der kJ-Wert.',kjk:'kcal und kJ passen nicht zusammen.',sum:'Protein, Kohlenhydrate und Fett ergeben mehr als 100 g.',zucker:'Zucker ist höher als die Kohlenhydrate.',fett:'Gesättigtes Fett ist höher als das Fett.',makro:'Die kcal passen nicht zu Protein, Kohlenhydraten und Fett.'};

/* --- Lebensmittel merken --- */
const eFood=id=>{const f=ERN.p[id];return f&&!f.x?f:null};
// wie: 'hand' = Werte von Hand gesetzt, 'auto' = Werte automatisch geholt, sonst nur benutzt. Automatisches liegt nur knapp über dem
// vorigen Stand, damit eine Korrektur auf einem anderen Gerät immer gewinnt.
function eKeep(id,f,delay,wie){const o=ERN.p[id],vor=o?(o.x?o.t:o.tv):0,t=eNow();ERN.p[id]=normFood({...f,t,tv:wie==='hand'?t:wie==='auto'||!o||o.x?vor+1:vor});touch('ern',delay)}
const eFoods=()=>Object.entries(ERN.p).filter(([,f])=>!f.x).map(([id,f])=>({id,...f}));

/* --- Barcodes --- */
const eanOk=c=>{if(!/^\d{8}$|^\d{12,14}$/.test(c))return false;const d=[...c].map(Number),p=d.pop();return (10-d.reverse().reduce((s,x,i)=>s+x*(i%2?1:3),0)%10)%10===p};
const eanNorm=c=>{c=String(c||'').replace(/\D/g,'');if(c.length===12)c='0'+c;if(c.length===14&&c[0]==='0')c=c.slice(1);return c};

/* --- Open Food Facts: Nachschlagen nach Nummer (API v3) und Suche nach Namen ---
   Regeln: höchstens 15 Abfragen und 10 Suchen je Minute, keine Suche beim Tippen, Quelle nennen, App angeben. */
const OFF='https://world.openfoodfacts.org',OFFS='https://search.openfoodfacts.org',OFFID='app_name=Sabrly&app_version=1',offT={p:[],s:[]};
function offFrei(k,max){const n=Date.now();offT[k]=offT[k].filter(t=>n-t<60000);if(offT[k].length>=max)return false;offT[k].push(n);return true}
async function offJson(url){const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);
  try{const r=await fetch(url,{signal:c.signal,headers:{Accept:'application/json'}});if(r.status===429||r.status>=500)return {st:'busy'};if(!r.ok&&r.status!==404)return {st:'err'};let j=null;try{j=await r.json()}catch(e){}return j?{st:'ok',j}:{st:r.status===404?'none':'err'}}
  catch(e){return {st:navigator.onLine===false?'offline':e&&e.name==='AbortError'?'busy':'err'}}finally{clearTimeout(t)}}
// ein Produkt aus der Schnittstelle in ein Lebensmittel übersetzen
function offFood(p){if(!p)return null;const set=(p.nutrition&&p.nutrition.aggregated_set)||{},N=set.nutrients||{},sets=(p.nutrition&&p.nutrition.input_sets||[]).filter(s=>s&&s.source!=='estimate');
  // nur echte Angaben: aus Zutaten geschätzte Werte gelten als unbekannt
  const val=k=>{const x=N[k];return !x||x.source==='estimate'?null:eNum(x.value)};
  const g1=(k,f)=>{const x=val(k);return x===null?null:Math.round(x*f)/f},un=String(p.product_quantity_unit||'').toLowerCase(),su=String(p.serving_quantity_unit||'').toLowerCase();
  const u=set.per==='100ml'||sets.some(s=>s.per==='100ml')||un==='ml'||un==='l'||un==='cl'||(!un&&su==='ml')?'ml':'g';
  const kj=val('energy-kj');let k=val('energy-kcal');if(k===null&&kj!==null)k=kj/KJ;
  const v=[k===null?null:Math.round(k),g1('proteins',100),g1('carbohydrates',100),g1('sugars',100),g1('fat',100),g1('saturated-fat',100),g1('fiber',100),g1('salt',1000)];
  const st=[],sq=eNum(p.serving_quantity),pq=eNum(p.product_quantity);
  if(sq>0&&sq!==100&&(!su||su===u))st.push(['Portion',Math.round(sq*10)/10]);
  if(pq>0&&pq<=2000&&(!un||un===u)&&pq!==sq)st.push(['Packung',Math.round(pq)]);
  const prep=set.preparation==='prepared',txt=String(p.product_name_de||p.product_name||'').trim().replace(/\s+/g,' '),br=String(Array.isArray(p.brands)?p.brands[0]:p.brands||'').split(',')[0].replace(/^xx:/,'').trim();
  const f=normFood({n:(txt||br||'Produkt ohne Namen')+(prep?' (zubereitet)':''),br:txt?br:'',u,v,st,src:'off'});return {f,kj}}
async function offGet(code){if(navigator.onLine===false)return {st:'offline'};if(!offFrei('p',12))return {st:'busy'};
  const r=await offJson(`${OFF}/api/v3.6/product/${code}.json?fields=code,product_name,product_name_de,brands,product_quantity,product_quantity_unit,serving_quantity,serving_quantity_unit,nutrition&${OFFID}`);
  if(r.st!=='ok')return r;if(!r.j.product)return {st:/not_found/.test(JSON.stringify(r.j.result||''))?'none':'err'};const x=offFood(r.j.product);return x?{st:'ok',...x}:{st:'none'}}
// Fertigprodukte mit Schwein oder Gelatine im Namen zeigt die Suche nicht (die eigene Liste ist schon beim Bauen ohne, siehe dev/essen/halal.py)
const HARAM=/schwein(?!eohr)|domuz|\bpork\b|gelatine|blutwurst|eisbein|kassel|prosciutto|serrano|guanciale|pancetta|jambon|\bham\b/i,WURSTIG=/speck|bacon|schinken|salami|chorizo|leberk[äa]s|fleischk[äa]s|mett(wurst|brötchen|enden)|wiener würst|bockwurst|bratwurst|currywurst/i,
  HALAL=/halal|helal|vegan|vegetar|pflanzlich|sucuk|ohne (schwein|speck|gelatine)/i,TIERE=/pute|geflügel|hähnchen|huhn|truthahn|rind|kalb|lamm|beef|turkey/i;
// Dazu Wild und alkoholische Getränke; „alkoholfrei“, Weinessig, Biersoße oder ein Schokohase bleiben
const WILD=/kaninchen|hirsch(?!horn)|\breh(fleisch|keule|rücken|gulasch|ragout|braten)?\b|hasen(braten|keule|pfeffer|ragout|fleisch)|wild(schwein|fleisch|gulasch|ragout|braten|salami|bratwurst)/i,
  ALKFREI=/alkoholfrei|root ?beer|ginger ?beer|alcohol ?free|sans alcool|0[.,]0|malzbier|malztrunk/i,ALKO=/(^|[\s,-])((weiz|hefeweiz|weiß|alt|lager|export|schwarz|bock|pils|kelle|zwickl)\w*[- ]?bier|bier|beer|pils(ner|ener)?|hefeweizen|kölsch|radler|(rot|weiß|rosé|glüh|apfel|schaum|port)?wein|prosecco|sekt|champagner|wodka|vodka|whisk(e)?y|gin|rum|likör|schnaps|rak[ıi]|cognac|tequila|aperol|ouzo|jägermeister|baileys|desperados|korn(brand)|weinbrand)(?=$|[\s,.\d])/i,SPEISE=/schoko|kuchen|torte|eis\b|soße|sauce|essig|creme|praline|suppe|käse|traube|teig|gebäck|chips|senf/i;
const offOk=n=>(HALAL.test(n)||(!HARAM.test(n)&&(!WURSTIG.test(n)||TIERE.test(n))))&&!WILD.test(n)&&(ALKFREI.test(n)||SPEISE.test(n)||!ALKO.test(n));
async function offSuche(q){if(navigator.onLine===false)return {st:'offline'};if(!offFrei('s',8))return {st:'busy'};
  const r=await offJson(`${OFFS}/search?q=${encodeURIComponent(q)}&langs=de&page_size=24&fields=code,product_name,product_name_de,brands,nutriments`); // die Suche lehnt unbekannte Angaben ab, auch app_name (422)
  if(r.st!=='ok')return r;const seen=new Set();
  return {st:'ok',L:(r.j.hits||[]).map(h=>({code:eanNorm(h.code),n:String(h.product_name_de||h.product_name||'').trim(),br:String((h.brands||[])[0]||'').replace(/^xx:/,''),k:eNum(h.nutriments&&h.nutriments['energy-kcal_100g'])}))
    .filter(h=>h.n&&h.code&&offOk(h.n)&&!seen.has(h.code)&&seen.add(h.code))}}

/* --- Liste der Lebensmittel ohne Barcode (essen/lebensmittel-….json, gebaut von dev/essen/bauen.py) --- */
const EFILE='essen/lebensmittel-3.json';let EDB=null,edbP=null;
const enorm=s=>String(s).toLowerCase().replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/\s+/g,' ').trim();
function edbLoad(){if(EDB)return Promise.resolve(EDB);if(!edbP)edbP=fetch(EFILE).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>EDB=edbMake(j)).catch(e=>{edbP=null;throw e});return edbP}
function edbMake(j){const byId={},L=[];
  // Alltagsliste: ein Eintrag je Lebensmittel mit seinen Zuständen (roh, gekocht …)
  for(const [n,syn,u,zs,st] of j.a){const it={n,u,st,zs:zs.map(([l,c,v])=>({l,id:'b'+c,v,q:enorm(n+' '+l)})),q:enorm(n),y:enorm(syn),g:1,k:zs.length};L.push(it);for(const z of it.zs)byId[z.id]={it,z}}
  for(const [id,n,de,syn,v,st,u] of j.t){const it={n,de,u:u||'g',st,zs:[{l:'',id:'t'+id,v,q:''}],q:enorm(n),y:enorm(de+' '+syn),g:2,k:1};L.push(it);byId['t'+id]={it,z:it.zs[0]}}
  // der ganze BLS, zu Sorten zusammengefasst (Format: dev/essen/bauen.py). zs = Fassungen, k = so viele davon gehören zur ersten Auswahl
  let it=null;for(const z of j.b.split('\n')){const p=z.split('|'),id='b'+p[0],t=p[1].split('¦'),r=t.length>1?t.pop():'',s=t.pop();
    if(s!==undefined&&(p[1][0]!=='¦'))it=t[0]?L[+t[0].slice(1)]:(it={n:s,u:'g',st:[],zs:[],q:enorm(s),y:'',g:3,k:0},L.push(it),it);if(s)it.b=s;
    const f={l:eFass(r),r,id,v:eVals(p.slice(2)),q:enorm(it.b+r)};if(it.g!==3&&!f.l)f.l=/ tiefgefroren$/.test(it.b)?'tiefgefroren':'natur',f.r=', '+f.l;it.zs.push(f);if(it.g===3)it.k++;byId[id]={it,z:f}}
  // zweimal dieselbe Beschriftung („gekocht“ und „gekocht“ mit Salz): der Unterschied steht in den Werten
  for(const it of L){const M={};for(const z of it.zs){const o=M[z.l];if(o){const w=[o,z].find(x=>/ohne Fett/.test(x.r||''));if(w){delete M[w.l];w.l=w.r.replace(/^[, ]+/,'');M[w===o?z.l:o.l]=w===o?z:o}else{const m=z.v[4]-o.v[4]>.5?', mit Fett':z.v[7]>o.v[7]?', mit Salz':', zubereitet';z.l+=m;z.r+=m}}M[z.l]=z}}
  return {L,byId,q:j.q}}
// Kurzer Name einer Fassung für die Auswahl: „ gebraten ohne Fett (Pfanne)“ → „gebraten (Pfanne)“
const eFass=r=>r.replace(/^[, ]+/,'').replace(/(geschmort|gebraten|geröstet) ohne Fett/g,'$1').replace(/(Konserve|Präserve|gesäuert), abgetropft/g,'$1').replace(/\b(mind|max)\. (?=\d)/g,'').replace(/^\(([^()]*)\)$/,'$1').replace(/^\(([^()]*)\) /,'$1, ');
const zName=(it,z)=>z.r!==undefined?it.n+z.r:z.l?`${it.n}, ${z.l}`:it.n;
// Stücke, die zu diesem Zustand passen: „Filet roh“ zeigt sich nur bei roh, und dann ohne den Zusatz
function zStk(it,z){if(it.g===1&&z.r&&!/^ (mit|\(|\d|gefüllt|ungefüllt|glutenfrei)|^,? ?Type/.test(z.r))return []; // eine getrocknete Birne wiegt keine 180 g
  const ls=it.zs.map(x=>x.l).filter(Boolean),r=[];for(const [l,g] of it.st){const h=ls.filter(x=>l.endsWith(' '+x)||l.endsWith('('+x+')')).sort((a,b)=>b.length-a.length)[0];if(h&&h!==z.l)continue;r.push([h?l.slice(0,-h.length).trim():l,g])}return r}
function edbFood(id){const x=EDB&&EDB.byId[id];if(!x)return null;const {it,z}=x;return normFood({n:zName(it,z),br:it.de||'',u:it.u,v:z.v,st:zStk(it,z),src:it.g===2?'tr':'bls',c:it.g===2})}
const eAny=id=>eFood(id)||edbFood(id);
/* Suche: alle Wörter müssen vorkommen, je Sorte höchstens eine Zeile. Steht das Gesuchte nur im Namen einer Fassung („brötchen sesam“), kommt die Sorte mit dieser Fassung (z).
   Rang eines Treffers (kleiner = besser), null = kein Treffer: ganzes Wort vor Wortanfang vor Wortende („Roggenbrötchen“) vor Suchwort vor Wortteil */
const eN=s=>' '+s.replace(/[,()]/g,'').replace(/\//g,' ')+' ',eY=s=>' '+(s||'').replace(/,/g,' ')+' '; // so stehen Namen und Suchwörter zum Vergleich da
function eRang(q,ws,name,syn){let r=0;const N=eN(name),Y=eY(syn);
  for(const w of ws){const i=N.indexOf(' '+w);if(i>=0)r+=(i?1.6:0)+(N.includes(' '+w+' ')?0:.8);else if(w.length>2&&(w==='eis'?/[^r]eis /.test(N):N.includes(w+' ')))r+=.9;else if(Y.includes(' '+w+' '))r+=1;else if(Y.includes(' '+w))r+=2.2;else if(w.length>2&&(N.includes(w)||Y.includes(w)))r+=5;else return null}
  return name===q?r-3:N.startsWith(' '+q+' ')?r-1:r}
// Nichts gefunden: „haehnchen“ als Hähnchen lesen, dann ein langes Wort trennen („Sesambrötchen“ → Sesam, Brötchen). Gesucht wird nur, wenn beide Teile überhaupt irgendwo vorkommen.
function eSuche(q,max=80){const n=enorm(q),da=R=>R.own.length||R.db.length;let R=eSuche1(n,max);if(da(R)||n.length<4)return R;if(/[aou]e/.test(n)){R=eSuche1(n.replace(/([aou])e/g,'$1'),max);if(da(R))return R}
  if(EDB&&!n.includes(' ')){const L=EDB.T||(EDB.T=EDB.L.map(it=>eN(it.q)+eY(it.y)+it.zs.map(x=>x.q?eN(x.q):'').join('')).join('|')),E=eFoods().map(f=>eN(enorm(f.n))+eY(enorm(f.br+' '+f.id.slice(1)))).join('|'),gibt=w=>L.includes(w)||E.includes(w);
    for(let i=4;i<=n.length-4;i++){const a=n.slice(0,i),b=n.slice(i);if(!gibt(a)||!gibt(b))continue;const T=eSuche1(a+' '+b,max);if(da(T))return T}}return R}
// Wie oft in den letzten sechs Wochen eingetragen: Kennung → Anzahl
function eOft(){const Z={};for(let i=0;i<42;i++)for(const x of eList(addDays(today(),-i)))if(x.r)Z[x.r]=(Z[x.r]||0)+1;return Z}
function eSuche1(q,max){const ws=q.split(' ').filter(Boolean);if(!ws.length)return {own:[],db:[]};const own=[],db=[],hab=new Set(),oft=eOft();
  for(const f of eFoods()){const r=eRang(q,ws,enorm(f.n),enorm(f.br+' '+f.id.slice(1)));if(r!==null)own.push([r-(f.fav?1:0)-(f.lu?.5:0)-Math.min(2,.25*(oft[f.id]||0)),f])}
  own.sort((a,b)=>a[0]-b[0]||b[1].lu-a[1].lu);own.forEach(x=>hab.add(x[1].id));
  if(EDB)for(const it of EDB.L){let r=eRang(q,ws,it.q,it.y),z=null;
    if(r===null)for(const x of it.zs){const y=x.q&&eRang(q,ws,x.q,it.y);if(typeof y==='number'&&(r===null||y+.6<r)){r=y+.6;z=x}}
    if(r===null||(z?hab.has(z.id):it.zs.some(x=>hab.has(x.id))))continue; // steht schon oben, die übrigen Fassungen gibt es dort auf der Mengenseite
    // Alltag zuerst, dann Gerichte, in denen es vorkommt, dann der große Rest
    db.push([r+(it.g===3?4.5+it.n.length/60-Math.min(1,it.zs.length/6):z&&z.r!==undefined?3.5:it.g===2&&eRang(q,ws,it.q,'')===null?1:0),{n:z?zName(it,z):it.n,it,z}])}
  db.sort((a,b)=>a[0]-b[0]||a[1].n.length-b[1].n.length);return {own:own.map(x=>x[1]),db:db.slice(0,max).map(x=>x[1])}}

/* --- Training des Tages: gemacht, oder heute und später geplant. Verbrannte Kalorien werden nie dazugerechnet. --- */
function eTrain(d){if(!TR())return false;return sessOf(d).length>0||runsOf(d).length>0||gaPair(d).free.length>0||(d>=today()&&planDay(weekStart(d),wd(d)).length>0)}
// Verbrannt laut Uhr: Läufe plus Kraft und Sonstiges, jede Einheit einmal. Nur eine Anmerkung im Kopf, geht in keine Rechnung ein
const eBrand=d=>{if(!TR())return 0;const m=new Map();for(const x of [...runsOf(d).map(r=>r&&r.g),...gaOf(d)])if(x&&+x.kcal>0)m.set(String(x.id),+x.kcal);return Math.round([...m.values()].reduce((a,b)=>a+b,0))};
const eZiel=d=>{const z=ERN.z;return !z?null:z.tr&&eTrain(d)?z.tr:z};
// „Tag fertig“: von Hand oder von selbst am nächsten Morgen um 6 Uhr, sobald etwas eingetragen ist. Wird nur berechnet, nicht gespeichert: so gilt es auf jedem Gerät, auch wenn Sabrly zu war.
// Wieder offen bleibt ein Tag nur, wenn man ihn danach öffnet (eHand -1). Vorher heißt an und wieder aus nur „noch nicht“, er endet trotzdem um 6
const EENDE=6,eEnde=d=>{const m=pdate(addDays(d,1));m.setHours(Math.max(EENDE,S.settings.dayStart||0),0,0,0);return m.getTime()},eVorbei=d=>NOW()>=eEnde(d);
const eHand=(d,o=eDay(d)?.ok||0)=>{return o>0?1:o<0&&-o>=eEnde(d)?-1:0};
const eFertig=d=>{const x=eDay(d);return !!x&&(eHand(d)>0||(!eHand(d)&&eList(d).length>0&&eVorbei(d)))};
// Woche: Schnitt nur aus fertigen Tagen
function eWoche(ws){const D=[];for(let i=0;i<7;i++){const d=addDays(ws,i),L=eList(d);D.push({d,ok:eFertig(d),L,sum:eSum(L),tr:eTrain(d)})}
  const F=D.filter(x=>x.ok&&x.L.length),avg=A=>{if(!A.length)return null;const T=eSum(A.flatMap(x=>x.L));return {...T,s:T.s.map(x=>x/A.length)}}; // s je Tag; unk und n über alle Einträge
  const w=wasserOn()?D.filter(x=>x.d<today()).map(x=>eMl(x.d)).filter(Boolean):[]; // Wasser: Schnitt über vergangene Tage, an denen etwas eingetragen ist
  return {D,F,w:w.length?w.reduce((a,b)=>a+b,0)/w.length:null,avg:avg(F),tr:avg(F.filter(x=>x.tr)),rest:avg(F.filter(x=>!x.tr)),ntr:F.filter(x=>x.tr).length}}

/* --- Ausgabe --- */
const nf0=new Intl.NumberFormat('de-DE',{maximumFractionDigits:0}),nf1=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}),nf2=new Intl.NumberFormat('de-DE',{maximumFractionDigits:2});
const fKc=x=>x===null?'?':nf0.format(x),fG=x=>x===null?'?':x>=10||x===0?nf0.format(x):nf1.format(x),fIn=x=>x===null||x===undefined?'':String(Math.round(x*1e4)/1e4).replace('.',','); // für Eingabefelder, auch ⅛ bleibt genau
// Summe als Text: gar nichts bekannt = „?“, Lücken = „mind.“
const eGes=(T,i)=>T.n&&T.unk[i]===T.n?null:T.s[i],eCa=(T,i=0)=>eGes(T,i)===null?'':T.unk[i]?'mind. ':T.c&&!i?'ca. ':'',eKz=T=>eCa(T)+fKc(eGes(T,0)),eGz=(T,i)=>eCa(T,i)+fG(eGes(T,i));
const fVal=(x,i)=>x===null?'unbekannt':i===N_K?nf0.format(x)+' kcal':(i===N_N?nf2:nf1).format(x)+' g';
const BR=[[.125,'⅛'],[.25,'¼'],[1/3,'⅓'],[.5,'½'],[2/3,'⅔'],[.75,'¾'],[1,'1']];
const fTopf=q=>{const b=BR.find(x=>Math.abs(x[0]-q)<.005);return q===1?'ganzer Topf':(b?b[1]:nf2.format(q))+' vom Topf'};
// Menge als Text: „150 g“, „2 Stück (240 g)“, „¼ vom Topf“
function fMenge(x){const g=nf0.format(x.q)+' '+(x.u==='ml'?'ml':'g');
  if(x.u==='x')return x.s?(x.s[1]==='Topf'?fTopf(x.s[0]):`${nf2.format(x.s[0])} ${esc(x.s[1])}`):x.q===1?'1 Portion':nf2.format(x.q)+' Portionen';
  if(!x.s)return x.q<10?nf1.format(x.q)+' '+(x.u==='ml'?'ml':'g'):g;return x.s[1]==='Topf'?`${fTopf(x.s[0])} (${g})`:`${nf2.format(x.s[0])} ${esc(x.s[1])} (${g})`}

/* --- Export: alle Einträge als CSV für deutsches Excel und Numbers (Semikolon, Komma, BOM) --- */
function eCsv(){const n=x=>x===null?'':String(Math.round(x*100)/100).replace('.',','),t=s=>{s=String(s);if(/^[=+\-@\t]/.test(s))s="'"+s;return /[";\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  const R=[['Datum','Mahlzeit','Lebensmittel','Menge','Einheit','Angabe','kcal','Protein g','Kohlenhydrate g','davon Zucker g','Fett g','davon gesättigt g','Ballaststoffe g','Salz g','geschätzt','Tag fertig']];
  const ds=Object.values(ELOG).flatMap(m=>Object.keys(m.days)).sort();
  for(const d of ds){for(const [m] of MEALS)for(const x of eList(d,m))R.push([d,MEALN[m],t(x.n),n(x.q),x.u==='x'?'Portion':x.u,t(fMenge(x).replace(/&amp;/g,'&')),...Array.from({length:8},(_,i)=>n(ePart(x,i))),x.c?'ja':'',eFertig(d)?'ja':'']);
    for(const x of eGlaeser(d))R.push([d,'Wasser','Wasser',n(x.q),'ml',x.q+' ml',...Array(8).fill(''),'',eFertig(d)?'ja':''])}
  return '\ufeff'+R.map(r=>r.join(';')).join('\r\n')+'\r\n'}
