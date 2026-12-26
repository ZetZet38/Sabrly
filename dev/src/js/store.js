/* ---------- Speicher und Anmeldung (Firebase) ----------
   Lokal liegt je Konto eine Kopie im localStorage, Firestore hält sie auf allen Geräten gleich. Jede Änderung zählt rev[Dokument] hoch,
   saved[Dokument] zieht erst nach, wenn der Server sie bestätigt hat. Wie beides zusammenkommt, steht in abgleich.js. */
const LSK_BASE='sabrly-v1:',LAST_KEY='sabrly-last';
let auth=null,fs=null,USER=null,MODE='guest',ADOPT=false,unsub=null;
let SYNC='local',cloudReady=false,flushT=null,outstanding=0,hadErr=false;
const rev={},saved={};
const localPending=k=>rev[k]!==undefined&&rev[k]!==saved[k],pendingKeys=()=>Object.keys(rev).filter(localPending);
const lsKey=()=>LSK_BASE+(USER?USER.uid:'guest');
const getLast=()=>{try{return localStorage.getItem(LAST_KEY)}catch(e){return null}};
const setLast=v=>{try{if(v)localStorage.setItem(LAST_KEY,v);else localStorage.removeItem(LAST_KEY)}catch(e){}};
/* Hauptkopie {S, LOGS, o:1}; o heißt: geschrieben von einer Fassung, die offene Änderungen einzeln merkt (offenLaden). Wird der Platz knapp, bleiben mit Konto nur die letzten Monate
   auf dem Gerät: Ältere hat der Server, sie kommen beim Öffnen zurück. Offenes ist nie dabei, was wegfällt. */
let lsT=0,lsEng=0,lsWarn=false,lokalDa=false,altStand=false; // lokalDa: auf diesem Gerät liegt ein Stand von state · altStand: geschrieben von einer Fassung ohne o:1
function saveLocal(eng){clearTimeout(lsT);lsT=0;if(USER&&!lokalDa)return true;const ks=Object.keys(LOGS).sort(),N=USER?[1e4,6,2]:[1e4];if(eng&&USER)lsEng=Math.min(lsEng+1,N.length-1);
  for(;;){const n=N[Math.min(lsEng,N.length-1)];
    try{localStorage.setItem(lsKey(),JSON.stringify({S,LOGS:n>=ks.length?LOGS:Object.fromEntries(ks.filter((k,i)=>i>=ks.length-n||localPending(k)).map(k=>[k,LOGS[k]])),o:1}));break}
    catch(e){if(lsEng>=N.length-1){lsVoll();return false}lsEng++}}
  for(const k of [...OFFEN])if(!localPending(k))offenWeg(k);return true}
function lsVoll(){if(lsWarn)return;lsWarn=true;toast(USER?'Der Speicher auf diesem Gerät ist voll. Mit Internet sichert Sabrly alles in deinem Konto.':'Der Speicher auf diesem Gerät ist voll. Mit einem Konto ist wieder Platz.')}
// Nach dem Abhaken reicht zuerst der kurze Eintrag für das eine Dokument, die ganze Kopie folgt etwas später oder beim Schließen
function sichernBald(){if(document.hidden){saveLocal();return}clearTimeout(lsT);lsT=setTimeout(()=>saveLocal(),2000)}
// Profilbild (siehe foto.js): eigenes Dokument und eigener lokaler Eintrag, angezeigt über eine Stilregel, damit es beim Neuzeichnen nicht flackert
let PIC='';
function setPic(u,keep){PIC=picOk(u);let st=document.getElementById('picst');if(!st){st=document.createElement('style');st.id='picst';document.head.append(st)}
  st.textContent=PIC?`.avatar.pic{background-image:url(${PIC})}`:'';if(!keep)try{if(PIC)localStorage.setItem(lsKey()+':pic',PIC);else localStorage.removeItem(lsKey()+':pic')}catch(e){}}
const loadPic=key=>{let u='';try{u=localStorage.getItem((key||lsKey())+':pic')||''}catch(e){}setPic(u,true)};
function loadLocal(key){loadPic(key);ernLoadLocal(key);kalLaden(key);let r=null;try{r=JSON.parse(localStorage.getItem(key||lsKey())||'null')}catch(e){}
  const da=!!(r&&r.S);if(da){S=normalize(r.S);LOGS={};for(const [k,x] of Object.entries(istO(r.LOGS)?r.LOGS:{}))if(/^m-\d{4}-\d\d$/.test(k)&&istO(x))LOGS[k]={...x,days:tagRein(x.days)}}
  if(USER&&!key){for(const k of ['state','kal','pic',...Object.keys(LOGS).filter(dSyn)])dMerken(k);offenLaden(!da||!!r.o,da);altStand=da&&!r.o;lokalDa=da||OFFEN.has('state')}}
function resetRev(){for(const k of Object.keys(rev))delete rev[k];for(const k of Object.keys(saved))delete saved[k];outstanding=0;hadErr=false;SRV={};GES={};WEG={};LAUF={};UNT={};OFFEN.clear();lokalDa=altStand=false;SITZ={};dVers=0;dRuhe=0;clearTimeout(dT);lsEng=0;lsWarn=false}
function touch(k,delay=450){if(!isE(k)&&!dSyn(k))return;rev[k]=(rev[k]||0)+1;
  if(isE(k)){if(USER)eOffen.add(k);ernSaveLocal()}
  else{if(k==='kal')kalLokal();if(USER&&offenMerken(k))sichernBald();else if(USER||k!=='kal')saveLocal()}
  if(!USER)return;wBald();if(!isE(k)&&k!=='pic')pnBald();clearTimeout(flushT);flushT=setTimeout(flush,delay)}
const dataCol=()=>fs.collection('users').doc(USER.uid).collection('data');
const flushBald=(ms=450)=>{if(!flushT)flushT=setTimeout(flush,ms)};
function flush(){clearTimeout(flushT);flushT=null;if(!USER||!fs)return;
  const ks=pendingKeys(),E=cloudReady?ks.filter(k=>isE(k)&&(eSrv[k]||!HP.has(k))):[],D=gesehen?ks.filter(k=>dSyn(k)&&!LAUF[k]&&!HP.has(k)):[];if(!E.length&&!D.length)return;
  hadErr=false;setSync(navigator.onLine===false?'offline':'saving');const sitz=SITZ;
  // Ernährung wird zusammengeführt (merge): So überschreibt kein Gerät die Einträge eines anderen. Ohne Netz wartet sie in Firestores Warteschlange.
  for(const k of E){const body=ernSenden(k);saved[k]=rev[k];if(!body){ernDa(k);continue}outstanding++;
    dataCol().doc(k).set(clone(body),{merge:true}).then(()=>{if(sitz!==SITZ)return;outstanding--;ernDa(k,1);dFertig()}).catch(e=>{if(sitz!==SITZ)return;outstanding--;ernNein(k);fail(e)})}
  for(const k of D)dSenden(k); // alles andere: abgleich.js
  dFertig()}
function fail(e,still){hadErr=true;setSync('err');const c=e&&e.code;if(still)return;
  toast(c==='resource-exhausted'?'Tageslimit des kostenlosen Speichers erreicht. Lokal ist alles gesichert.':c==='permission-denied'?'Keine Berechtigung. Melde dich bitte neu an.':'Speichern hat nicht geklappt. Deine Einträge sind auf diesem Gerät gesichert.')}
function setSync(s){SYNC=s;const el=document.getElementById('syncline');if(el)el.outerHTML=syncHTML()}
function syncHTML(){const m={cloud:['ok','Synchronisiert · auf all deinen Geräten'],saving:['busy','Speichert …'],loading:['busy','Lädt deine Daten …'],
  slow:['busy','Server antwortet noch nicht. Einträge sind lokal gesichert.'],offline:['busy','Offline · wird synchronisiert, sobald du online bist'],
  err:['err','Speichern fehlgeschlagen. Lokal gesichert.'],local:['','Ohne Konto · nur auf diesem Gerät gespeichert']}[SYNC]||['',''];
  return `<span class="sync ${m[0]}" id="syncline"><i></i>${m[1]}</span>`}
function applyDoc(k,raw){if(dSyn(k))return dKommt(k,raw);const data=clone(raw);if(!data)return false;
  if(k==='garmin'){if(JSON.stringify(data)===JSON.stringify(GST))return false;GST=data;return true}
  if(k==='notif'){if(JSON.stringify(data)===JSON.stringify(NST))return false;NST=data;return true}
  if(k==='lauf'){const neu=!LST||LST.st!==data.st;LST=data;if(neu)pnBald();return false}
  if(k==='push')return pnDocStand(data);
  if(k==='wid')return wDocStand(data);
  if(isE(k))return ernApply(k,data);
  return false}
function stopCloud(){if(unsub){try{unsub()}catch(e){}}unsub=null;cloudReady=gesehen=false;HP=new Set();clearTimeout(flushT);flushT=null;clearTimeout(hoerT);hoerN=0;GST=null;NST=null;LST=null;lstAb=0;wLeeren();pnLeeren()}
let hoerT=0,hoerN=0;
function startCloud(){stopCloud();SYNC='loading';horchen()}
// Zuhören, was der Server hat. Bricht das ab (Tageslimit, Anmeldung abgelaufen), versucht es Sabrly nach einer Weile wieder.
function horchen(){clearTimeout(hoerT);if(unsub){try{unsub()}catch(e){}unsub=null}
  let first=true,war=true;const uid=USER.uid; // war: letzter Stand kam aus Firestores Zwischenspeicher
  const timer=setTimeout(()=>{if(SYNC==='loading')setSync(navigator.onLine===false?'offline':'slow')},10000);
  const meins=unsub=dataCol().onSnapshot({includeMetadataChanges:true},snap=>{
    try{
      if(!USER||USER.uid!==uid||(unsub&&unsub!==meins))return;
      const cache=snap.metadata.fromCache,wartet=d=>!!(d.metadata&&d.metadata.hasPendingWrites); // wartet: eigenes Schreiben, noch ohne Antwort
      HP=new Set(snap.docs.filter(wartet).map(d=>d.id));gesehen=true;
      if(first&&cache){ // Zwischenspeicher: füllt nur, was auf diesem Gerät fehlt
        let neu=false;for(const doc of snap.docs){const k=doc.id,da=dSyn(k)&&dHat(k);if(da?!altStand:!dSyn(k)&&wartet(doc))continue;if((da?dAlt:applyDoc)(k,doc.data()))neu=true;if(k==='state')lokalDa=true}
        altStand=false;if(neu)renderIdle();if(pendingKeys().length)flushBald();return}
      if(first){let neu=altStand||!lokalDa||OFFEN.size>0;first=altStand=false;lokalDa=true;WEG={};clearTimeout(timer);hoerN=0;const da=new Set(snap.docs.map(d=>d.id));
        for(const doc of snap.docs)if(!wartet(doc)&&applyDoc(doc.id,doc.data()))neu=true;
        if(!da.has('wid')&&wDocStand(null))neu=true;if(!da.has('push')&&pnDocStand(null))neu=true;
        if(!da.has('state')&&(S.todos.length||S.plan.text||Object.keys(LOGS).length||localPending('state')))dNeu('state');
        for(const k of Object.keys(LOGS))if(!da.has(k)&&dSyn(k))dNeu(k);
        for(const k of ernKeys())if(!da.has(k)){delete eSrv[k];rev[k]=(rev[k]||0)+1}
        if(kDa()&&!da.has('kal'))dNeu('kal');if(PIC&&!da.has('pic'))dNeu('pic');
        war=false;cloudReady=true;setSync('cloud');if(eSichOffen())ernSichern();if(neu){saveLocal();renderIdle()}if(pendingKeys().length)flush();wBald(600);pnBald(900);wAltKasten();return}
      // danach nur noch, was sich geändert hat. Nach einer Lücke im Netz einmal alles: Dann meldet Firestore es nicht einzeln.
      let changed=!cache&&!snap.docs.some(d=>d.id==='wid')&&!HP.has('wid')&&wDocStand(null);
      const L=war||cache||!snap.docChanges?snap.docs:snap.docChanges({includeMetadataChanges:true}).filter(c=>c.type!=='removed').map(c=>c.doc);war=cache;
      for(const doc of L){const k=doc.id;if(wartet(doc)||(cache&&dSyn(k)))continue;if(applyDoc(k,doc.data()))changed=true}
      if(changed){sichernBald();renderIdle();wBald(wEin?2500:300);pnBald()}if(!cache)ernNach();
      if(pendingKeys().length){if(Date.now()>=dRuhe)flushBald()}else if(!cache&&(SYNC==='offline'||SYNC==='slow'))setSync(outstanding?'saving':'cloud');
    }catch(err){console.error(err)}finally{eMerkJetzt()}
  },()=>{clearTimeout(timer);if(!USER||USER.uid!==uid||(unsub&&unsub!==meins))return;unsub=null;cloudReady=false;setSync('err');hoerT=setTimeout(horchen,[3e4,12e4,6e5][Math.min(hoerN++,2)])});
}
const dHat=k=>k==='state'?lokalDa:OFFEN.has(k)||!!(k==='kal'?kDa():k==='pic'?PIC:LOGS[k]); // liegt schon auf diesem Gerät
function enterAccount(u){
  const gleiches=!!USER&&USER.uid===u.uid; // schon beim Öffnen gezeigt: nichts neu laden, sonst ginge verloren, was seitdem getippt wurde
  const guest=ADOPT&&!USER?{S:clone(S),LOGS:clone(LOGS),PIC,ERN,ELOG,KAL}:null;ADOPT=false;
  const pz=pzWar;stopCloud();USER={uid:u.uid,email:u.email||''};setLast(u.uid);MODE='cloud';
  if(gleiches){startCloud();pzWar=pz; // „Pause vorbei“ liegt vielleicht noch beim Dienst
    if(UI.page)renderIdle();return} // nur Unterseiten zeigen das Konto selbst
  resetRev();S=defaultState();LOGS={};if(!guest)UI.w=UI.rest=UI.wTried=null;loadLocal(); // läuft beim Gast ein Training, bleibt es bei ihm liegen
  if(guest){S=normalize(guest.S);LOGS=guest.LOGS||{};lokalDa=true;if(guest.PIC)setPic(guest.PIC);KAL=guest.KAL;if(kDa())kalLokal();ERN=guest.ERN;ELOG=guest.ELOG;for(const k of ernKeys()){rev[k]=1;eOffen.add(k)}ernSaveLocal();
    for(const k of ['state',...Object.keys(LOGS).filter(dSyn),...(guest.PIC?['pic']:[]),...(kDa()?['kal']:[])]){dNeu(k);offenMerken(k)}
    const weg=()=>{try{const G=LSK_BASE+'guest',w=localStorage.getItem(G+':wo');for(const x of ['',':pic',':ern',':kal',':wo',':vor-ernaehrung'])localStorage.removeItem(G+x);if(w)localStorage.setItem(lsKey()+':wo',w)}catch(e){}}; // ein laufendes Training zieht mit um
    if(saveLocal())weg();else{weg();saveLocal()}} // erst sichern, dann beim Gast löschen
  UI.auth=null;UI.fromGuest=false;startCloud();UI.page=null;UI.stack=[];render('enter')}
// Abgemeldet: Auf dem Gerät bleibt nichts, außer was das Konto noch nicht hat (Offenes und ein laufendes Training). Das kommt dazu, sobald man sich wieder anmeldet.
function leaveAccount(){const old=USER,rest=new Set(pendingKeys()),eRest=eOffen.size>0;stopCloud();pnLeeren(1);
  if(old){for(const k of [...OFFEN])if(!rest.has(k))offenWeg(k);try{for(const x of ['',':pic',...(eRest?[]:[':ern']),':kal',':ernsich',':wid',':wein',':wam',':wkasten',':mit',':karte'])localStorage.removeItem(LSK_BASE+old.uid+x)}catch(e){}
    lokalDa=false;for(const k of rest)if(dSyn(k))offenMerken(k)} // jetzt ist Platz: Offenes ganz aufschreiben, die Hauptkopie gibt es nicht mehr
  clearTimeout(lsT);USER=null;resetRev();S=defaultState();LOGS={};ernLeeren();KAL=kalLeer();setPic('',true);setLast(null);SYNC='local'}
// Auch der Zwischenspeicher der Datenbank verlässt das Gerät. Das geht nur mit einem Neustart; ein Hinweis auf der Anmeldeseite übersteht ihn.
let neuStart=()=>location.reload();
async function spurWeg(){if(!fs||!fs.terminate)return;try{await Promise.race([fs.terminate().then(()=>fs.clearPersistence()),sleep(4000)])}catch(e){}
  try{if(UI.auth&&UI.auth.info)sessionStorage.setItem('sabrly-info',JSON.stringify({email:UI.auth.email,info:UI.auth.info}))}catch(e){}neuStart()}
const authNeu=()=>{let r=null;try{r=JSON.parse(sessionStorage.getItem('sabrly-info')||'null');sessionStorage.removeItem('sabrly-info')}catch(e){}return {mode:'login',email:'',pw:'',err:'',info:'',busy:false,...(r||{})}};
/* Start: sofort zeigen, was auf dem Gerät liegt. Die Firebase-Skripte (defer), die Anmeldung und das Netz kommen danach und dürfen dauern. */
const fbDa=()=>!!(window.FIREBASE_CONFIG&&window.firebase&&firebase.auth&&firebase.firestore);
async function boot(){const last=getLast();
  if(last&&last!=='guest'){MODE='cloud';USER={uid:last,email:''};loadLocal();SYNC='loading'}
  else if(last==='guest'||!window.FIREBASE_CONFIG){MODE='guest';SYNC='local';loadLocal(LSK_BASE+'guest')}
  else MODE='auth';
  render(true);if(!USER&&!window.FIREBASE_CONFIG)return;
  if(!fbDa()&&document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));
  fbNach()}
// Fehlen die Skripte (kein Netz und nicht im Speicher), arbeitet Sabrly mit dem weiter, was auf dem Gerät liegt, und lädt sie nach, sobald es geht
let fbLauf=false;
async function fbNach(){if(fbLauf||auth)return;if(fbDa()){fbStart();return}fbLauf=true;if(USER)setSync('offline');
  const fehlt=x=>/app-compat/.test(x)?!window.firebase:/auth-compat/.test(x)?!window.firebase.auth:/firestore-compat/.test(x)?!window.firebase.firestore:!window.FIREBASE_CONFIG;
  try{for(const x of [...document.querySelectorAll('script[src*="/firebasejs/"],script[src="config.js"]')].map(s=>s.getAttribute('src')))if(fehlt(x))await new Promise((ok,nein)=>{const s=document.createElement('script');s.src=x;s.onload=ok;s.onerror=()=>{s.remove();nein()};document.head.append(s)})}catch(e){}
  fbLauf=false;if(fbDa())fbStart();else setTimeout(fbNach,3e4)}
function fbStart(){
  try{if(!(firebase.apps&&firebase.apps.length))firebase.initializeApp(window.FIREBASE_CONFIG);const a=firebase.auth(),f=firebase.firestore();
    try{f.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){} // alles Weitere reiht Firestore von selbst dahinter ein
    auth=a;fs=f}
  catch(e){console.error(e);if(USER)setSync('offline');setTimeout(fbNach,3e4);return}
  auth.onAuthStateChanged(u=>{
    try{
      if(u){if(USER&&USER.uid===u.uid&&unsub){USER.email=u.email||'';return}enterAccount(u);return}
      if(USER)leaveAccount();
      if(MODE!=='guest'){UI.w=UI.rest=UI.wTried=null;MODE='auth';UI.page=null;UI.stack=[];render('enter')}
    }catch(e){console.error(e)}
  })}
// wieder Netz oder wieder geöffnet: Offenes sofort nachreichen
function wiederDa(){ptNeu();if(!auth){fbNach();return}if(!USER)return;dRuhe=0;dVers=0;if(fs&&!unsub&&auth.currentUser)horchen();if(pendingKeys().length)flush()}
const AUTH_ERR={'auth/invalid-email':'Diese E-Mail-Adresse ist ungültig.','auth/user-not-found':'E-Mail oder Passwort stimmt nicht.','auth/wrong-password':'E-Mail oder Passwort stimmt nicht.',
  'auth/invalid-credential':'E-Mail oder Passwort stimmt nicht.','auth/invalid-login-credentials':'E-Mail oder Passwort stimmt nicht.','auth/email-already-in-use':'Für diese E-Mail gibt es schon ein Konto. Melde dich an.',
  'auth/weak-password':'Das Passwort braucht mindestens 6 Zeichen.','auth/too-many-requests':'Zu viele Versuche. Warte kurz und probier es dann nochmal.',
  'auth/network-request-failed':'Keine Internetverbindung.','auth/missing-password':'Gib dein Passwort ein.','auth/operation-not-allowed':'E-Mail-Anmeldung ist im Firebase-Projekt noch nicht eingeschaltet.'};
const authMsg=e=>AUTH_ERR[e&&e.code]||('Das hat nicht geklappt'+(e&&e.code?' ('+e.code+')':'')+'.');
function vAuth(){const f=UI.auth||(UI.auth=authNeu()),su=f.mode==='signup';
  return `<header class="top authtop">
    <img class="auth-ic" src="icon-192.png" alt="" onerror="this.remove()">
    <h1>Sabrly</h1>
    <p class="lead">${su?'Erstelle ein Konto. Dann sind deine Daten auf all deinen Geräten gleich.':'Melde dich an, um deine Daten zu laden.'}</p></header>
  <div class="auth">
    <div class="seg"><button type="button" class="${su?'':'on'}" data-a="amode" data-v="login">Anmelden</button><button type="button" class="${su?'on':''}" data-a="amode" data-v="signup">Konto erstellen</button></div>
    <div class="fgroup"><label class="label" for="a-mail">E-Mail</label><input class="tinput" id="a-mail" data-af="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" value="${esc(f.email)}" enterkeyhint="next"></div>
    <div class="fgroup"><label class="label" for="a-pw">Passwort</label><input class="tinput" id="a-pw" data-af="pw" type="password" autocomplete="${su?'new-password':'current-password'}" value="${esc(f.pw)}" enterkeyhint="go">${su?'<span class="hint" style="text-align:left">Mindestens 6 Zeichen.</span>':''}</div>
    ${f.err?`<div class="nudge crit" id="a-err">${esc(f.err)}</div>`:''}${f.info?`<div class="banner good" id="a-info">${esc(f.info)}</div>`:''}
    <button type="button" class="btn pri" data-a="asubmit" ${f.busy?'disabled':''}>${f.busy?'Einen Moment …':su?'Konto erstellen':'Anmelden'}</button>
    ${su?'':'<button type="button" class="link" data-a="areset">Passwort vergessen?</button>'}
    <div class="auth-sep"></div>
    <button type="button" class="link" data-a="aguest">Ohne Konto nutzen</button>
    <span class="hint">Dann bleiben deine Daten nur auf diesem Gerät. Du kannst später ein Konto erstellen und sie mitnehmen.</span>
  </div>`}

