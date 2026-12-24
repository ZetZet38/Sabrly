/* ---------- storage + login (Firebase) ----------
   Local copy per account in localStorage; Firestore keeps it in sync across devices.
   Every local change bumps rev[key]. A key is only replaced from the server when nothing local is waiting. */
const LSK_BASE='sabrly-v1:',LAST_KEY='sabrly-last';
let auth=null,fs=null,USER=null,MODE='guest',ADOPT=false,unsub=null;
let SYNC='local',cloudReady=false,flushT=null,outstanding=0,hadErr=false;
const rev={},saved={};
const pendingKeys=()=>Object.keys(rev).filter(k=>rev[k]!==saved[k]);
const localPending=k=>rev[k]!==undefined&&rev[k]!==saved[k];
const lsKey=()=>LSK_BASE+(USER?USER.uid:'guest');
const getLast=()=>{try{return localStorage.getItem(LAST_KEY)}catch(e){return null}};
const setLast=v=>{try{if(v)localStorage.setItem(LAST_KEY,v);else localStorage.removeItem(LAST_KEY)}catch(e){}};
function saveLocal(){try{localStorage.setItem(lsKey(),JSON.stringify({S,LOGS}))}catch(e){}}
// Profilbild (siehe foto.js): eigenes Dokument und eigener lokaler Eintrag, angezeigt über eine Stilregel, damit es beim Neuzeichnen nicht flackert
let PIC='';
function setPic(u,keep){PIC=typeof u==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u)?u:'';let st=document.getElementById('picst');if(!st){st=document.createElement('style');st.id='picst';document.head.append(st)}
  st.textContent=PIC?`.avatar.pic{background-image:url(${PIC})}`:'';if(!keep)try{if(PIC)localStorage.setItem(lsKey()+':pic',PIC);else localStorage.removeItem(lsKey()+':pic')}catch(e){}}
const loadPic=key=>{let u='';try{u=localStorage.getItem((key||lsKey())+':pic')||''}catch(e){}setPic(u,true)};
function loadLocal(key){loadPic(key);ernLoadLocal(key);kalLaden(key);try{const r=JSON.parse(localStorage.getItem(key||lsKey())||'null');if(r&&r.S){S=normalize(r.S);LOGS=r.LOGS&&typeof r.LOGS==='object'?r.LOGS:{};return true}}catch(e){}return false}
function resetRev(){for(const k of Object.keys(rev))delete rev[k];for(const k of Object.keys(saved))delete saved[k];outstanding=0;hadErr=false}
function touch(k,delay=450){rev[k]=(rev[k]||0)+1;if(isE(k)){if(USER)eOffen.add(k);ernSaveLocal()}else if(k==='kal')kalLokal();else saveLocal();if(!USER)return;wBald();if(!isE(k)&&k!=='pic')pnBald();clearTimeout(flushT);flushT=setTimeout(flush,delay)}
const dataCol=()=>fs.collection('users').doc(USER.uid).collection('data');
function flush(){
  if(!USER||!fs||!cloudReady)return;
  const ks=pendingKeys();if(!ks.length)return;
  hadErr=false;setSync(navigator.onLine===false?'offline':'saving');
  const uid=USER.uid;
  for(const k of ks){const r=rev[k],E=isE(k),body=k==='state'?S:k==='pic'?{img:PIC}:k==='kal'?KAL:E?ernSenden(k):LOGS[k];saved[k]=r;if(!body){if(E)ernDa(k);continue}
    outstanding++;
    // Firestore queues the write offline and sends it as soon as there is a connection
    // Ernährung wird zusammengeführt (merge): So überschreibt kein Gerät die Einträge eines anderen
    const ref=dataCol().doc(k);(E?ref.set(clone(body),{merge:true}):ref.set(clone(body))).then(()=>{outstanding--;if(E&&USER&&USER.uid===uid)ernDa(k,1);if(USER&&USER.uid===uid&&!outstanding&&!hadErr&&!pendingKeys().length)setSync('cloud')})
      .catch(e=>{outstanding--;if(USER&&USER.uid===uid){if(E)ernNein(k);fail(e)}})}}
function fail(e){hadErr=true;setSync('err');const c=e&&e.code;
  toast(c==='resource-exhausted'?'Tageslimit des kostenlosen Speichers erreicht. Lokal ist alles gesichert.':c==='permission-denied'?'Keine Berechtigung. Melde dich bitte neu an.':'Speichern hat nicht geklappt. Deine Einträge sind auf diesem Gerät gesichert.')}
function setSync(s){SYNC=s;const el=document.getElementById('syncline');if(el)el.outerHTML=syncHTML()}
function syncHTML(){const m={cloud:['ok','Synchronisiert · auf all deinen Geräten'],saving:['busy','Speichert …'],loading:['busy','Lädt deine Daten …'],
  slow:['busy','Server antwortet noch nicht. Einträge sind lokal gesichert.'],offline:['busy','Offline · wird synchronisiert, sobald du online bist'],
  err:['err','Speichern fehlgeschlagen. Lokal gesichert.'],local:['','Ohne Konto · nur auf diesem Gerät gespeichert']}[SYNC]||['',''];
  return `<span class="sync ${m[0]}" id="syncline"><i></i>${m[1]}</span>`}
function applyDoc(k,raw){const data=clone(raw);if(!data)return false;
  if(k==='garmin'){if(JSON.stringify(data)===JSON.stringify(GST))return false;GST=data;return true}
  if(k==='notif'){if(JSON.stringify(data)===JSON.stringify(NST))return false;NST=data;return true}
  if(k==='lauf'){const neu=!LST||LST.st!==data.st;LST=data;if(neu)pnBald();return false}
  if(k==='push')return pnDocStand(data);
  if(k==='pic'){if((data.img||'')===PIC)return false;setPic(data.img);return true}
  if(k==='state'){const n=normalize(data);if(JSON.stringify(n)===JSON.stringify(S))return false;S=n;return true}
  if(k==='wid')return wDocStand(data);
  if(k==='kal'){const n=normKal(data);if(JSON.stringify(n)===JSON.stringify(normKal(KAL)))return false;KAL=n;kalLokal();return true}
  if(isE(k))return ernApply(k,data);
  if(k.startsWith('m-')){const n=data.days?data:{days:{}};if(JSON.stringify(n)===JSON.stringify(LOGS[k]))return false;LOGS[k]=n;return true}
  return false}
function stopCloud(){if(unsub){try{unsub()}catch(e){}}unsub=null;cloudReady=false;clearTimeout(flushT);GST=null;NST=null;LST=null;lstAb=0;wLeeren();pnLeeren()}
function startCloud(){
  stopCloud();SYNC='loading';let first=true;const uid=USER.uid;
  const timer=setTimeout(()=>{if(SYNC==='loading')setSync(navigator.onLine===false?'offline':'slow')},10000);
  unsub=dataCol().onSnapshot({includeMetadataChanges:true},snap=>{
    try{
      if(!USER||USER.uid!==uid)return;
      if(snap.metadata.hasPendingWrites)return; // echo of our own write
      if(first&&snap.metadata.fromCache){
        for(const doc of snap.docs){if(isE(doc.id)||!localPending(doc.id))applyDoc(doc.id,doc.data())}
        renderIdle();return}
      if(first){first=false;clearTimeout(timer);
        const cloudKeys=new Set();
        for(const doc of snap.docs){const k=doc.id,data=clone(doc.data());cloudKeys.add(k);
          if(k==='state'){if(!localPending('state')||!ADOPTED){S=normalize(data);saved.state=rev.state}}
          else if(k==='garmin')GST=data;
          else if(k==='notif')NST=data;
          else if(k==='lauf')LST=data;
          else if(k==='wid')wDocStand(data);
          else if(k==='push')pnDocStand(data);
          else if(k==='pic'){if(!localPending('pic'))setPic(data.img)}
          else if(k==='kal'){if(!localPending('kal'))applyDoc(k,data)}
          else if(isE(k))ernApply(k,data);
          else if(k.startsWith('m-')){const local=LOGS[k],merged={days:{...((data&&data.days)||{})}};
            if(localPending(k)&&local?.days)for(const[d,e]of Object.entries(local.days))merged.days[d]={...(merged.days[d]||{}),...clone(e)};
            LOGS[k]=merged}}
        if(!cloudKeys.has('wid'))wDocStand(null);if(!cloudKeys.has('push'))pnDocStand(null);
        if(!cloudKeys.has('state')&&(S.todos.length||S.plan.text||Object.keys(LOGS).length||localPending('state')))rev.state=(rev.state||0)+1;
        for(const k of Object.keys(LOGS))if(!cloudKeys.has(k))rev[k]=(rev[k]||0)+1;
        for(const k of ernKeys())if(!cloudKeys.has(k)){delete eSrv[k];rev[k]=(rev[k]||0)+1}
        if(kDa()&&!cloudKeys.has('kal'))rev.kal=(rev.kal||0)+1;
        if(PIC&&!cloudKeys.has('pic'))rev.pic=(rev.pic||0)+1;
        ADOPTED=false;cloudReady=true;SYNC='cloud';saveLocal();if(eSichOffen())ernSichern();renderIdle();if(pendingKeys().length)flush();wBald(600);pnBald(900);wAltKasten();return}
      let changed=!snap.metadata.fromCache&&!snap.docs.some(d=>d.id==='wid')&&wDocStand(null);
      for(const doc of snap.docs){const k=doc.id;if(localPending(k)&&!isE(k))continue;if(applyDoc(k,doc.data()))changed=true}
      if(changed){saveLocal();renderIdle();pnBald()}if(pendingKeys().some(isE)){clearTimeout(flushT);flushT=setTimeout(flush,450)}
    }catch(err){console.error(err)}
  },err=>{clearTimeout(timer);setSync('err');cloudReady=false});
}
let ADOPTED=false;
function enterAccount(u){
  const guest=ADOPT&&!USER?{S:clone(S),LOGS:clone(LOGS),PIC,ERN,ELOG,KAL}:null;ADOPT=false;
  stopCloud();USER={uid:u.uid,email:u.email||''};setLast(u.uid);MODE='cloud';resetRev();
  S=defaultState();LOGS={};loadLocal();
  if(guest){S=normalize(guest.S);LOGS=guest.LOGS||{};rev.state=1;for(const k of Object.keys(LOGS))rev[k]=1;ADOPTED=true;
    if(guest.PIC){setPic(guest.PIC);rev.pic=1}
    KAL=guest.KAL;if(kDa()){rev.kal=1;kalLokal()}
    ERN=guest.ERN;ELOG=guest.ELOG;for(const k of ernKeys()){rev[k]=1;eOffen.add(k)}ernSaveLocal();
    try{for(const x of ['',':pic',':ern',':kal'])localStorage.removeItem(LSK_BASE+'guest'+x)}catch(e){};saveLocal()}
  UI.auth=null;UI.fromGuest=false;startCloud();UI.page=null;UI.stack=[];render('enter')}
function leaveAccount(){const old=USER;stopCloud();pnLeeren(1);USER=null;resetRev();S=defaultState();LOGS={};ernLeeren();KAL=kalLeer();setPic('',true);
  if(old){try{for(const x of ['',':pic',':ern',':kal',':ernsich',':wid',':wkasten',':mit'])localStorage.removeItem(LSK_BASE+old.uid+x)}catch(e){}}setLast(null);SYNC='local'}
async function boot(){
  const hasFb=!!(window.firebase&&window.FIREBASE_CONFIG);
  const last=getLast();
  if(!hasFb){MODE='guest';SYNC='local';loadLocal(LSK_BASE+'guest');render(true);return}
  try{firebase.initializeApp(window.FIREBASE_CONFIG);auth=firebase.auth();fs=firebase.firestore();
    try{await fs.enablePersistence({synchronizeTabs:true})}catch(e){}}catch(e){console.error(e);MODE='guest';loadLocal(LSK_BASE+'guest');render(true);return}
  // show the last state right away, the login check follows a moment later
  if(last==='guest'){MODE='guest';SYNC='local';loadLocal(LSK_BASE+'guest')}
  else if(last){MODE='cloud';USER={uid:last,email:''};loadLocal();SYNC='loading'}
  else MODE='auth';
  render(true);
  auth.onAuthStateChanged(u=>{
    try{
      if(u){if(USER&&USER.uid===u.uid&&unsub){USER.email=u.email||'';return}enterAccount(u);return}
      if(USER)leaveAccount();
      if(MODE!=='guest'){UI.w=UI.rest=UI.wTried=null;MODE='auth';UI.page=null;UI.stack=[];render('enter')}
    }catch(e){console.error(e)}
  });
}
const AUTH_ERR={'auth/invalid-email':'Diese E-Mail-Adresse ist ungültig.','auth/user-not-found':'E-Mail oder Passwort stimmt nicht.','auth/wrong-password':'E-Mail oder Passwort stimmt nicht.',
  'auth/invalid-credential':'E-Mail oder Passwort stimmt nicht.','auth/invalid-login-credentials':'E-Mail oder Passwort stimmt nicht.','auth/email-already-in-use':'Für diese E-Mail gibt es schon ein Konto. Melde dich an.',
  'auth/weak-password':'Das Passwort braucht mindestens 6 Zeichen.','auth/too-many-requests':'Zu viele Versuche. Warte kurz und probier es dann nochmal.',
  'auth/network-request-failed':'Keine Internetverbindung.','auth/missing-password':'Gib dein Passwort ein.','auth/operation-not-allowed':'E-Mail-Anmeldung ist im Firebase-Projekt noch nicht eingeschaltet.'};
const authMsg=e=>AUTH_ERR[e&&e.code]||('Das hat nicht geklappt'+(e&&e.code?' ('+e.code+')':'')+'.');
function vAuth(){const f=UI.auth||(UI.auth={mode:'login',email:'',pw:'',err:'',info:'',busy:false}),su=f.mode==='signup';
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

