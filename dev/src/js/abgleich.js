/* ---------- Abgleich mit dem Konto: drei Stände je Dokument ----------
   Für state, m-JJJJ-MM, kal und pic kennt Sabrly drei Stände:
     lokal   was auf diesem Gerät gilt (S, LOGS, KAL, PIC). Beim Start zählt immer der, nie der Zwischenspeicher von Firestore: Der füllt nur Lücken.
     SRV     der letzte Stand, den der Server kennt, als JSON-Text
     offen   solange der Server etwas noch nicht hat, liegt im localStorage ein eigener Eintrag „<Konto>:o:<Dokument>“ = {b: SRV, l: lokal, u?: abgeschickt, Antwort fehlt}. Er entsteht mit jeder Änderung
             sofort, übersteht Neustart und Abmelden und verschwindet erst, wenn der Server alles bestätigt hat und es in der Hauptkopie steht (saveLocal).
   Treffen lokal und Server aufeinander, führt m3() beide mit SRV als gemeinsamem Vorfahren zusammen: Es zählt, wer was geändert hat. Nur wenn beide dasselbe Feld geändert haben, gewinnt dieses Gerät.
   Geschrieben wird nur mit Netz und in einer Transaktion (lesen, zusammenführen, schreiben). So überschreibt kein Gerät, was ein anderes inzwischen gesichert hat, und in der
   Warteschlange von Firestore liegt nie ein ganzes altes Dokument. Ernährung (ern, e-…) führt je Eintrag zusammen: siehe essen-daten.js. */
const dSyn=k=>k==='state'||k==='kal'||k==='pic'||/^m-\d{4}-\d\d$/.test(k);
const istO=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const picOk=u=>typeof u==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u)?u:'';
// gleicher Inhalt, egal in welcher Reihenfolge die Felder stehen; undefined zählt wie nicht da
function gleich(a,b){if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  if(Array.isArray(a))return a.length===b.length&&a.every((x,i)=>gleich(x,b[i]));
  const K=Object.keys(a).filter(k=>a[k]!==undefined);return K.length===Object.keys(b).filter(k=>b[k]!==undefined).length&&K.every(k=>gleich(a[k],b[k]))}

/* --- Zusammenführen: b = gemeinsamer Vorfahr, l = dieses Gerät, s = Server --- */
// Listen aus Objekten mit eigener Kennung (Habits, Aufgaben, Notizen, Einheiten, Kurzwahl …) werden je Kennung zusammengeführt
const m3Id=x=>x.id??x.i??x.ab,m3Mit=L=>L.every(x=>istO(x)&&m3Id(x)!=null&&m3Id(x)!=='')&&new Set(L.map(m3Id)).size===L.length;
// w: was an dieser Stelle steht, als Wegweiser hinein ('*' = jeder Schlüssel). 'h' = Werte der Habits (Zähler oder Liste erledigter Teile), 'p' = Uhrzeiten der Gebete,
// 'g' = gelöschte Garmin-Einheiten, 'u' = unteilbar (Schichtplan: Aus zwei Plänen würde sonst ein gemischter)
const M3W=k=>k==='state'?{plan:'u'}:k==='kal'?{p:'u'}:k[0]==='m'?{days:{'*':{h:'h',pt:'p',pe:'p',pm:'p',gdel:'g'}}}:'';
function m3(b,l,s,w=''){
  if(gleich(l,s))return l;if(gleich(b,l))return s;if(gleich(b,s))return l; // höchstens eine Seite hat etwas geändert
  const L=Array.isArray(l),R=Array.isArray(s);
  if((w==='h'||w==='g')&&(L||R)&&(L||l===undefined)&&(R||s===undefined)){const B=Array.isArray(b)?b:[],l1=l||[],s1=s||[];return [...new Set([...s1,...l1])].filter(x=>!B.includes(x)||(l1.includes(x)&&s1.includes(x))).sort((p,q)=>p-q||0)} // Haken einzeln
  if(w==='p'&&istO(b)&&(istO(l)||istO(s))){l=l||{};s=s||{}}
  // Leere Listen speichert Sabrly nicht: Fehlt eine auf einer Seite, wurde dort gelöscht, was es vorher gab. Was die andere Seite ergänzt oder geändert hat, bleibt.
  if((l===undefined)!==(s===undefined)&&Array.isArray(b)&&b.length&&m3Mit(b)&&Array.isArray(l??s)&&m3Mit(l??s)){const z=m3Liste(b,l||[],s||[]);return z.length?z:undefined}
  if(l===undefined)return s;if(s===undefined||w==='u')return l; // geändert schlägt gelöscht
  if(istO(l)&&istO(s)){const o={},B=istO(b)?b:{};for(const k of new Set([...Object.keys(s),...Object.keys(l)])){const v=m3(B[k],l[k],s[k],istO(w)?w[k]||w['*']||'':w);if(v!==undefined)o[k]=v}return o}
  if(L&&R&&l.length+s.length&&m3Mit(l)&&m3Mit(s))return m3Liste(Array.isArray(b)&&m3Mit(b)?b:[],l,s);
  if(w==='h'&&typeof l==='number'&&typeof s==='number')return Math.max(l,s); // beide haben weitergezählt
  return l}
function m3Liste(b,l,s){const M=X=>new Map(X.map(x=>[m3Id(x),x])),B=M(b),L=M(l),R=M(s),out=new Map();
  for(const id of new Set([...L.keys(),...R.keys()])){const v=m3(B.get(id),L.get(id),R.get(id));if(v!==undefined)out.set(id,v)}
  // Reihenfolge: die dieses Geräts, wenn hier umsortiert wurde, sonst die vom Server. Was nur der andere hat, kommt hinter seinen Vorgänger, ganz ohne Nachbarn ans Ende.
  const folge=X=>X.map(m3Id).filter(id=>B.has(id)&&L.has(id)&&R.has(id)).join('\n'),[v,z]=folge(l)!==folge(b)?[l,s]:[s,l],r=v.map(m3Id).filter(id=>out.has(id)),da=new Set(r);
  z.map(m3Id).forEach((id,i,Z)=>{if(!out.has(id)||da.has(id))return;let j=i-1;while(j>=0&&!da.has(Z[j]))j--;const n=j<0?Z.slice(i+1).find(x=>da.has(x)):undefined;
    r.splice(j>=0?r.indexOf(Z[j])+1:n===undefined?r.length:r.indexOf(n),0,id);da.add(id)});
  return r.map(id=>out.get(id))}

/* --- die drei Stände --- */
let SRV={},GES={},WEG={},LAUF={},UNT={},HP=new Set(),gesehen=false; // GES: zuletzt vom Server gemeldet · WEG: Stände, deren Meldung wir schon überholt haben, zuletzt unser eigener · LAUF: gerade unterwegs · HP: noch in Firestores eigener Warteschlange
const OFFEN=new Set(),OKEY=k=>lsKey()+':o:'+k;
const dJetzt=k=>k==='state'?S:k==='kal'?KAL:k==='pic'?{img:PIC}:LOGS[k];
// Tage, wie die Ansicht sie braucht: nur echte Daten als Schlüssel, in Listen nur Einträge. Kaputtes, z. B. aus einem von Hand bearbeiteten Backup, darf Sabrly nie aufhalten.
// Felder von x, die Listen aus Einträgen sind: Was kein Eintrag ist, fällt weg. Heiles bleibt genau, wie es ist.
const listRein=(x,F)=>{for(const f of F){const L=x[f];if(L!==undefined&&!(Array.isArray(L)&&L.every(istO)))x[f]=Array.isArray(L)?L.filter(istO):[]}};
// Dasselbe in Einheiten: Übungen mit Sätzen (tr), Läufe mit Intervallen und Werten der Uhr (run). Die Ansichten gehen diese Listen Eintrag für Eintrag durch
function einheitRein(f,x){
  if(f==='tr'){listRein(x,['x']);if(!x.x)return;if(x.x.some(y=>y.em&&!istO(y.em)))x.x=x.x.filter(y=>!y.em||istO(y.em));
    for(const y of x.x){listRein(y,['s','ws']);if(y.kx&&!istO(y.kx))delete y.kx;const E=y.em;if(!E)continue;for(const k of ['it','ok'])if(!Array.isArray(E[k]))E[k]=[];listRein(E,['it']);if(!(E.n>=0&&E.n<=60))E.n=E.ok.length}}
  else{const g=istO(x.g)?x.g:{};listRein(g,['km','seg','lap']);for(const [o,k] of [[x,'iv'],[g,'ivx']])if(o[k]&&!istO(o[k]))delete o[k];else if(o[k]){o[k].r??=[];listRein(o[k],['r'])}}}
function tagRein(D){const o={};for(const [d,e] of Object.entries(istO(D)?D:{})){if(!istO(e)||!/^\d{4}-\d\d-\d\d$/.test(d))continue;for(const f of ['n','tr','run','ga'])if(Array.isArray(e[f])){if(!e[f].every(istO))e[f]=e[f].filter(istO);if(f==='tr'||f==='run')for(const x of e[f])einheitRein(f,x)}o[d]=e}return o}
const dNorm=(k,x)=>{if(k==='state')return normalize(x);if(k==='kal')return normKal(x);x=clone(x)||{};return k==='pic'?{img:picOk(x.img)}:{...x,days:tagRein(x.days)}};
function dSetzen(k,x){if(k==='state')S=x;else if(k==='kal'){KAL=x;kalLokal()}else if(k==='pic')setPic(x.img);else LOGS[k]=x}
const dBasis=k=>SRV[k]?JSON.parse(SRV[k]):undefined;
const dMerken=k=>{SRV[k]=JSON.stringify(dJetzt(k))}; // gilt als abgeglichen
// Gelöschte Einheiten der Uhr (gdel) bleiben gelöscht, auch wenn das Skript sie im selben Moment neu ausgewertet hat
function ohneGdel(x){for(const e of Object.values(x.days||{}))if(istO(e)&&Array.isArray(e.gdel)&&e.gdel.length){const G=new Set(e.gdel.map(String)),raus=(f,id)=>{if(!Array.isArray(e[f]))return;e[f]=e[f].filter(r=>!G.has(String(id(r))));if(!e[f].length)delete e[f]};raus('run',r=>r?.g?.id);raus('ga',r=>r?.id)}return x}
const dMisch=(k,b,l,s)=>{const z=m3(b,l,s,M3W(k)),n=dNorm(k,z===undefined?l:z);return k[0]==='m'?ohneGdel(n):n};
/* UNT: abgeschickt, aber ohne Antwort (Netz weg, App beendet) = {l: was hier galt, n: was geschrieben werden sollte, v: was vorher auf dem Server stand}, alles als Text.
   Kam es doch an, ist l der gemeinsame Vorfahr. Sonst sähe es aus, als hätte ein anderes Gerät den Haken gesetzt, und Zurückgenommenes käme wieder. */
const dAnkam=(k,s,u)=>!!u&&gleich(dMisch(k,u.v?JSON.parse(u.v):undefined,JSON.parse(u.n),s),s);
const untText=(k,l)=>{const u=UNT[k];return u?`,"u":{"l":${u.l===l?0:u.l}${u.n===u.l?'':',"n":'+u.n}${u.v===SRV[k]?'':',"v":'+(u.v||'null')}}`:''};
// Offene Änderung festhalten. false = kein Platz mehr auf dem Gerät.
function offenMerken(k){if(!dJetzt(k))return false;const l=JSON.stringify(dJetzt(k)),j=`{"b":${SRV[k]||'null'},"l":${l}`,u=untText(k,l);
  for(let n=0;n<(u?4:3);n++)try{localStorage.setItem(OKEY(k),j+(n<3?u:'')+'}');OFFEN.add(k);return true}catch(e){if(n<2)saveLocal(true)} // voll: erst alte Monate vom Gerät nehmen, dann noch mehr
  return offenKurz(k)}
// Kein Platz für zwei Fassungen: Die Hauptkopie trägt die Änderung, der Eintrag {l:0} sagt nur, dass hier etwas offen ist. Ein älterer langer Eintrag überschriebe sie beim nächsten Start.
const inHaupt=k=>k==='state'||k[0]==='m';
function offenKurz(k){if(!inHaupt(k)||!lokalDa)return false;let alt=null;
  try{alt=localStorage.getItem(OKEY(k));localStorage.setItem(OKEY(k),'{"l":0}');OFFEN.add(k);if(saveLocal())return true}catch(e){}
  offenWeg(k);if(alt)try{localStorage.setItem(OKEY(k),alt);OFFEN.add(k)}catch(e){}return false}
function offenWeg(k){OFFEN.delete(k);try{localStorage.removeItem(OKEY(k))}catch(e){}}
// Beim Start: Was noch offen ist, gilt vor dem übrigen Speicher. gilt = false: Dazwischen lief eine Fassung von Sabrly, die diese Einträge nicht kennt; dann kommt nur dazu, was ihr fehlt.
function offenLaden(gilt,haupt){OFFEN.clear();const p=OKEY(''),L=[];try{for(let i=0;i<localStorage.length;i++){const q=localStorage.key(i);if(q&&q.startsWith(p))L.push(q.slice(p.length))}}catch(e){}
  for(const k of L){let r=null;try{r=JSON.parse(localStorage.getItem(OKEY(k)))}catch(e){}
    if(r&&r.l===0&&haupt&&inHaupt(k)&&dJetzt(k)){delete SRV[k];OFFEN.add(k);rev[k]=(rev[k]||0)+1;continue}
    if(!dSyn(k)||!r||!istO(r.l)){offenWeg(k);continue}
    const l=dNorm(k,r.l),b=r.b?dNorm(k,r.b):undefined,da=dJetzt(k);OFFEN.add(k);if(!gilt&&da){const n=dMisch(k,b,dNorm(k,da),l);if(gleich(n,dNorm(k,da)))offenWeg(k);else{dSetzen(k,n);rev[k]=(rev[k]||0)+1;offenMerken(k)}continue}
    dSetzen(k,l);if(b)SRV[k]=JSON.stringify(b);else delete SRV[k];if(istO(r.u)){const x=r.u.l?JSON.stringify(r.u.l):JSON.stringify(r.l);UNT[k]={l:x,n:r.u.n?JSON.stringify(r.u.n):x,v:'v' in r.u?(r.u.v?JSON.stringify(r.u.v):undefined):SRV[k]}}if(!b||UNT[k]||!gleich(b,l))rev[k]=(rev[k]||0)+1}}
/* Zweiter Tab mit demselben Konto: Beide teilen sich die Einträge. Was der andere geändert hat, gilt hier gleich mit, sonst überschriebe ohne Netz einer den anderen. */
addEventListener('storage',e=>{const p=OKEY(''),k=(e.key||'').slice(p.length);if(!USER||!lokalDa||!e.newValue||!e.key.startsWith(p)||!dSyn(k))return;let r=null;try{r=JSON.parse(e.newValue)}catch(x){}if(!r||!istO(r.l))return;
  const l=dNorm(k,dJetzt(k)),n=dMisch(k,r.b?dNorm(k,r.b):undefined,l,dNorm(k,r.l));if(gleich(n,l))return;dSetzen(k,n);rev[k]=(rev[k]||0)+1;offenMerken(k);renderIdle();flushBald()});

/* --- Empfangen: Stand vom Server übernehmen. true = auf diesem Gerät hat sich etwas geändert --- */
function dKommt(k,raw){const s=dNorm(k,raw),W=WEG[k]||[],i=W.findIndex(x=>gleich(x,s));GES[k]=JSON.stringify(s);
  if(i>=0&&i<W.length-1&&Date.now()<W.bis){W.splice(0,i+1);return false} // unterwegs überholt: Inzwischen haben wir Neueres geschrieben
  delete WEG[k];const war=localPending(k),l=dNorm(k,dJetzt(k)),da=dAnkam(k,s,UNT[k]),n=war?dMisch(k,da?JSON.parse(UNT[k].l):dBasis(k),l,s):s,neu=!gleich(n,l);if(da)delete UNT[k];
  SRV[k]=GES[k];if(neu||!dJetzt(k))dSetzen(k,n);if(war){if(gleich(n,s))saved[k]=rev[k];offenMerken(k)}return neu}
// Dokument, das der Server noch gar nicht hat
const dNeu=k=>{delete SRV[k];if(!localPending(k))rev[k]=(rev[k]||0)+1};
/* Einmal nach dem Update auf diese Fassung: Früher merkte sich Sabrly nicht, was ohne Netz dazukam. Steht auf dem Gerät mehr als im Zwischenspeicher von Firestore, wird es nachgereicht.
   Nur Zugewinn: Was hier fehlt, gilt nie als gelöscht. */
function dAlt(k,raw){const c=dNorm(k,raw),l=dNorm(k,dJetzt(k)),b=dBasis(k)||l,n=dMisch(k,b,l,dMisch(k,undefined,b,c)),neu=!gleich(n,l);SRV[k]=JSON.stringify(c);if(neu)dSetzen(k,n);if(!gleich(n,c)){rev[k]=(rev[k]||0)+1;offenMerken(k)}return neu}

/* --- Senden --- */
let dVers=0,dRuhe=0,dT=0,SITZ={}; // Fehlversuche in Folge, Pause bis, Wecker für den nächsten; SITZ wechselt mit dem Konto
const dFrist=(p,ms)=>{let t;return Promise.race([p,new Promise((a,b)=>{t=setTimeout(()=>b({code:'deadline-exceeded'}),ms)})]).finally(()=>clearTimeout(t))};
async function dSenden(k){const sitz=SITZ,lauf=LAUF,r=rev[k],lok=dNorm(k,dJetzt(k)),bas=dBasis(k),unt=UNT[k];
  if(!dJetzt(k)){saved[k]=r;return}
  const ref=dataCol().doc(k),raus={code:'cancelled'};let alt,neu,gilt=true;lauf[k]=1;outstanding++;
  try{const u=auth&&auth.currentUser;if(u&&u.getIdToken)await dFrist(u.getIdToken(),15e3); // abgelaufene Anmeldung ohne Netz: In einer Transaktion bliebe das SDK sonst für immer hängen
    if(sitz!==SITZ)return;
    await dFrist(fs.runTransaction(async t=>{if(!gilt)throw raus;const d=await t.get(ref);if(!gilt)throw raus; // nach der Frist darf ein hängender Versuch nichts mehr schreiben
      const roh=d.exists?clone(d.data()):undefined;alt=roh&&dNorm(k,roh);const an=alt&&dAnkam(k,alt,unt);neu=dMisch(k,an?JSON.parse(unt.l):bas,lok,alt);
      if(!roh||!gleich(roh,neu)){t.set(ref,clone(neu));if(sitz===SITZ){if(an)SRV[k]=unt.l;UNT[k]={l:JSON.stringify(lok),n:JSON.stringify(neu),v:alt&&JSON.stringify(alt)};offenMerken(k)}}}),45e3);
    if(sitz!==SITZ)return;delete UNT[k];
    const W=WEG[k]||(WEG[k]=[]),ges=GES[k]&&JSON.parse(GES[k]);if(alt&&!gleich(alt,ges)&&!W.some(x=>gleich(x,alt)))W.push(alt);if(!gleich(neu,ges))W.push(neu);W.bis=Date.now()+1e4;if(!W.length)delete WEG[k];
    // was inzwischen dazukam, bleibt obenauf
    const jetzt=dNorm(k,dJetzt(k)),zu=gleich(jetzt,lok)?neu:dMisch(k,lok,jetzt,neu),da=!gleich(jetzt,zu);SRV[k]=JSON.stringify(neu);
    if(da)dSetzen(k,zu);if(gleich(zu,neu))saved[k]=rev[k];offenMerken(k); // b = l heißt: bestätigt, aber noch nicht in der Hauptkopie
    dVers=0;dRuhe=0;sichernBald();if(da){renderIdle();pnBald();wBald()}}
  catch(e){if(sitz===SITZ)dNein(e)}
  finally{gilt=false;lauf[k]=0;if(sitz===SITZ){outstanding--;if(localPending(k)&&!dRuhe)flushBald();dFertig()}}}
// Nicht angekommen: bleibt offen und wird immer seltener von selbst neu versucht. Netz, Öffnen und jede neue Änderung versuchen es sofort.
function dNein(e){const c=String(e&&e.code||''),off=navigator.onLine===false,netz=off||/unavailable|deadline|aborted|cancelled|internal|unknown|network|precondition/.test(c);
  if(!c)console.error(e);if(netz)setSync(off?'offline':'slow');else fail(e,dVers>0);
  const ms=(netz?[5e3,15e3,6e4,3e5]:[6e4,3e5,9e5])[Math.min(dVers++,netz?3:2)];dRuhe=Date.now()+ms;clearTimeout(dT);dT=setTimeout(()=>{dRuhe=0;flush()},ms)}
const dFertig=()=>{if(!outstanding&&!hadErr&&!dRuhe&&!pendingKeys().length)setSync(cloudReady?'cloud':'loading')};
// Alles ins Konto bringen, höchstens ms lang. true = nichts mehr offen
async function allesOben(ms){const bis=Date.now()+ms,offen=()=>outstanding>0||pendingKeys().length>0||eOffen.size>0;if(offen())flush();while(offen()&&Date.now()<bis&&navigator.onLine!==false)await sleep(80);return !offen()}
