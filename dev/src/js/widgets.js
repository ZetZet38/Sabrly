/* ---------- Claude-Widgets: Auszug senden, Haken übernehmen ----------
   Ein Widget kennt kein Passwort und sieht das Sabrly-Konto nicht. Dafür gibt es ein eigenes Hilfskonto (w-…@widget.sabrly.invalid), das Sabrly anlegt:
     users/<Hilfskonto>/data/auszug  {j: Auszug als JSON-Text, at}   schreibt nur Sabrly
     users/<Hilfskonto>/data/ein     {o: {Kennung: JSON-Text}}       Eingang: schreibt das Widget, Sabrly übernimmt und leert ihn
   Seine Zugangsdaten liegen im eigenen Dokument „wid“ {u,e,p,t}. Alle Widgets teilen sich ein Hilfskonto. Trennen = Hilfskonto löschen.
   Verbinden: Das Widget legt einen Briefkasten an (k-<Code>@widget.sabrly.invalid) und zeigt den Code. Sabrly legt den Schlüssel zum Hilfskonto hinein,
   das Widget nimmt ihn heraus und löscht den Briefkasten. Die Regeln in firestore.rules bleiben dabei, wie sie sind. */
let WID=null,WT=null,wT=0,wRun=null,wNoch=false,wEin=false,wKasten=null,wFehl=0; // wFehl: Fehlversuche in Folge, WT: Anmeldung am Hilfskonto, wEin: Eingang seit dem Öffnen schon übernommen, wKasten: offener Briefkasten {code,tok,uid,bis}
const WDOM='@widget.sabrly.invalid',WPRE=c=>'Sabrly-'+c,WABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const wCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
const wKonf=()=>{const c=window.FIREBASE_CONFIG;return USER&&c&&c.apiKey&&c.projectId?c:null};
const wRnd=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>WABC[b%WABC.length]).join('').toLowerCase();
const wPend=()=>{try{return JSON.parse(localStorage.getItem(lsKey()+':wkasten')||'null')}catch(e){return null}},wPendSet=v=>{try{if(v)localStorage.setItem(lsKey()+':wkasten',JSON.stringify(v));else localStorage.removeItem(lsKey()+':wkasten')}catch(e){}};
const wLok=(x,v)=>{const k=lsKey()+x;try{if(v===undefined)return localStorage.getItem(k)||'';if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}catch(e){}return ''};
// wStand: zuletzt gesendeter Auszug · wSchon: {Kennung: Text}, was vom Eingang schon übernommen, aber dort noch nicht gelöscht ist
const wStand=v=>wLok(':wid',v),wSchon=v=>{if(v)return wLok(':wein',Object.keys(v).length?JSON.stringify(v):'');try{return JSON.parse(wLok(':wein'))||{}}catch(e){return {}}};
async function wPost(u,b,tok,ende){const s=JSON.stringify(b),r=await fetch(u,{method:'POST',keepalive:!!ende&&s.length<6e4,headers:{'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:s});
  let j=null;try{j=await r.json()}catch(e){}if(r.ok)return j;const x=(Array.isArray(j)?j[0]:j)?.error||{},e=new Error(x.message||'HTTP '+r.status);e.st=x.status||'';throw e}
const wAuth=(was,b)=>wPost(`https://identitytoolkit.googleapis.com/v1/accounts:${was}?key=${wKonf().apiKey}`,b);
const wBase=()=>`projects/${wKonf().projectId}/databases/(default)/documents`,wDoc=(uid,id)=>`${wBase()}/users/${uid}/data/${id}`;
const wCommit=(tok,writes,ende)=>wPost(`https://firestore.googleapis.com/v1/${wBase()}:commit`,{writes},tok,ende);
const wGet=(tok,uid,ids)=>wPost(`https://firestore.googleapis.com/v1/${wBase()}:batchGet`,{documents:ids.map(id=>wDoc(uid,id))},tok).then(a=>ids.map(id=>(Array.isArray(a)?a:[]).find(x=>x&&x.found&&x.found.name.endsWith('/'+id))?.found||null));
const wWeg=e=>/EMAIL_NOT_FOUND|INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|USER_NOT_FOUND|USER_DISABLED/.test(e&&e.message);
async function wTok(){if(WT&&WT.uid===WID.u&&WT.exp>Date.now())return WT;const j=await wAuth('signInWithPassword',{email:WID.e,password:WID.p,returnSecureToken:true});
  return WT={uid:j.localId,id:j.idToken,ref:j.refreshToken,exp:Date.now()+(+(j.expiresIn||3600)-120)*1000}}

/* --- Auszug: nur, was ein Widget zeigt --- */
const wTeile=x=>x.freq==='daily'&&x.labels.length>0;
// Wert eines Habits in der Form, die zu ihm passt: Teile als Liste, sonst eine Zahl. Nach dem Umstellen steht an früheren Tagen noch die andere
const wWert=(x,r)=>wTeile(x)===Array.isArray(r)?r:Array.isArray(r)?r.length:isPrayerH(x)?[]:x.labels.map((_,i)=>i).slice(0,+r||0);
// Die Widgets kennen nur das heutige Ziel: Werte aus der Zeit eines anderen kommen umgerechnet an, damit Geschafftes geschafft bleibt
const wAlt=(x,d,v)=>{const T=tgt(x),z=x.freq==='daily'&&hzu(x,d);if(!z||Array.isArray(v)&&!isDone(x,d))return v;return Array.isArray(v)?x.labels.map((_,i)=>i):isDone(x,d)?T:Math.min(T-1,Math.round(frac(x,d)*T))};
function wAuszug(){const t=today(),P=PS(),ws=weekStart(t),px=P.on?prayerHabit():null,von=[t.slice(0,8)+'01',addDays(t,-8),addDays(ws,-7)].sort()[0],c=k=>(/--c-(\w)/.exec(k)||[])[1]||'g';
  const o={v:1,ds:S.settings.dayStart||0,h:S.habits.filter(x=>!x.archived).slice(0,40).map(x=>({i:x.id,n:x.name.slice(0,40),e:x.emoji,c:c(hcol(x)),w:x.freq==='weekly'?x.target:0,g:tgt(x),l:wTeile(x)?x.labels.map(l=>String(l).slice(0,20)):undefined,d:x.days.length<7?x.days:undefined,s:x.created})),d:{},t:[],w:{},q:{}};
  for(let d=von;d<=kalTag();d=addDays(d,1)){const e=dayGet(d); // bis zum Kalendertag: Fajr vor dem Tagesbeginn gehört dazu
    if(!e)continue;const D={},h={};for(const x of S.habits)if(!x.archived&&hraw(x,d)!==undefined)h[x.id]=wAlt(x,d,wWert(x,hraw(x,d)));if(Object.keys(h).length)D.h=h;
    if(d>=addDays(t,-8)){if(e.pt&&Object.keys(e.pt).length)D.pt=e.pt;if(e.pm&&Object.keys(e.pm).length)D.pm=e.pm}
    const k=sessOf(d).length,l=runsOf(d).length;if(k||l)D.tr=[k,l];if(Object.keys(D).length)o.d[d]=D}
  if(px&&P.since){const z={};for(let i=-8;i<=40;i++){const d=addDays(t,i),e=dayGet(d),s=(i<=0&&e&&e.pz)||timesFor(d)?.s;if(s&&pzParse(s))z[d]=s}
    if(z[kalTag()])o.p={h:px.id,b:P.buf,s:P.since,l:[0,1,2,3,4].map(i=>pLabel(i).slice(0,14)),c:(cityFor(t)||{}).name||'',z}} // ohne Stadt keine Zeiten: Dann ist Beten auch im Widget ein Habit wie jeder andere
  o.t=S.todos.filter(x=>!x.done).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:(a.due||'9')>(b.due||'9')?1:'hnl'.indexOf(a.prio)-'hnl'.indexOf(b.prio)).slice(0,30).map(x=>({i:x.id,n:x.title.slice(0,80),p:x.prio,d:x.due||undefined,u:x.time||undefined}));
  if(TR()||kHat())for(const w of [ws,addDays(ws,7)]){const W={d:{},s:{}};for(let i=0;i<7;i++){const s=schichtKl(addDays(w,i));if(s)W.s[i]=s;const L=(TR()?planDay(w,i):[]).map(id=>RUNK[id]?{n:RUNK[id].n,c:RUNK[id].col,r:1}:{n:TDAY(id).name.slice(0,30),c:TDAY(id).col});if(L.length)W.d[i]=L}o.w[w]=W}
  // Kalender, sechs Wochen: je Tag die Schicht ('' frei, '-u' Urlaub, '-k' krank) und Termine, dazu die benutzten Schichten mit Zeiten.
  // Kennt er einen Tag nicht, zählt wie in Sabrly die Trainingswoche ('~F', '~S', '~N', ohne Zeiten). Vor dem ersten Plan sonst '~': Ein fehlender Tag hieß in den Widgets bis Dezember 2026 „Frei“
  if(kHat()||(kOn()&&Object.keys(KAL.e).length)){const K={a:{},d:{},e:{}};for(let d=addDays(ws,-1);d<=addDays(t,42);d=addDays(d,1)){const T=kTag(d),E=kTermine(d),s=schichtKl(d);if(kHat()&&(T.u||T.s!==null)){K.d[d]=T.u?'-'+T.u:T.s;if(T.s&&!T.u&&!K.a[T.s]){const a=kArt(T.s);K.a[T.s]={n:a.n,k:a.k,c:a.c,v:a.v||undefined,b:a.b||undefined}}}
      else if(s){K.d[d]='~'+s;K.a['~'+s]={n:KSTD[s].n,k:s,c:KSTD[s].c,y:'FSN'.indexOf(s)}}else if(Object.keys(wkOf(weekStart(d))?.s||{}).length)K.d[d]='';else if(kHat()&&KAL.p[0]?.ab>d){K.d[d]='~';K.a['~']={n:'Kein Plan',k:'?',c:'t'}}
      if(E.length)K.e[d]=E.slice(0,4).map(e=>({n:e.n.slice(0,40),v:e.d===d||e.r?e.v:undefined}))}o.k=K}
  for(let i=0;i<14;i++){const d=addDays(t,i),q=pickQuote(d);if(q)o.q[d]={t:q.t.slice(0,240),s:q.src||undefined}}if(S.settings.qaus)o.qa=1; // ausgeblendet: Das Widget sagt dann, wo man sie wieder einschaltet
  if(ernOn()){const T=eSum(eList(t)),zz=d=>{const Z=eZiel(d)||{};return [Z.k??null,Z.p??null,Z.c??null,Z.f??null]};o.e={d:t,z:zz(t),s:[N_K,N_P,N_C,N_F].map(i=>{const v=T.n?eGes(T,i):0;return v===null?null:Math.round(v)}),m:[N_K,N_P,N_C,N_F].map(i=>T.unk[i]?1:0)};
    if(ERN.z?.tr)o.e.f=Object.fromEntries(Array.from({length:13},(_,i)=>[addDays(t,i+1),zz(addDays(t,i+1))])); // eigene Ziele an Trainingstagen: auch die der nächsten Tage, falls Sabrly so lange zu bleibt
    // Wasser: Stand, Ziel, Glasgröße. i = Gläser vom Widget, die schon drin sind (0 = wieder gelöscht), damit das Widget sie nicht doppelt zählt
    if(wasserOn()){const E=eWEin();o.u={d:t,ml:Math.round(eMl(t)),z:E.z,g:E.ml,i:Object.fromEntries(Object.entries(eDay(t)?.w||{}).filter(([k])=>k[0]==='g').map(([k,x])=>[k,x.x?0:x.q]))}}}
  // Haken im Widget: damit schaltet es die Erinnerungen dafür sofort stumm (Dienst, Zugang, Eingangs-Kennung → Gruppe)
  const M=pnKonto()&&pnL();if(M&&M.k)o.m={u:pnUrl(),k:M.k,g:Object.fromEntries(Object.entries(M.g||{}).filter(([k])=>k[0]==='t'||k.slice(2,12)<=addDays(t,k[0]==='h'?2:1)))};
  return JSON.stringify(o)}

/* --- Eingang: Haken aus dem Widget. Jeder darf mehrfach kommen, ohne etwas zu ändern. ---
   p_<Tag>_<0–4> {v:1|0,m: Minute des Abhakens} · h_<Tag>_<Habit>[#Teil] {v: neuer Wert, b: vorher} · t_<Aufgabe> {v:1|0} ·
   g_<Tag>_<Kennung> {q: ml,a: getrunken um} = ein Glas Wasser, {x:1} = doch nicht */
const wSpaeter=k=>{const m=/^[phg]_(\d{4}-\d\d-\d\d)_/.exec(k),t=m&&k[0]==='p'?kalTag():today();return !!m&&m[1]>t&&m[1]<=addDays(kalTag(),1)}; // gilt hier noch nicht (Tagesbeginn, andere Zeitzone): im Eingang lassen
// Aufgabe oder Habit, die es hier (noch) nicht gibt
const wFremd=k=>{const m=/^(?:t_|h_\d{4}-\d\d-\d\d_)([^#]+)/.exec(k);return !!m&&!(k[0]==='t'?S.todos.some(x=>x.id===m[1]):H(m[1]))};
// So weit zurück zählt der Eingang: 62 Tage vor dem Tag, an dem dieses Gerät ihn zuletzt ganz gelesen hat (:wam). Noch nie gelesen: 400 Tage
const wEinAb=()=>{const t=today(),z=wLok(':wam');return kDat(z)?addDays(z<t?z:t,-62):addDays(t,-400)};
function wNimm(o){const t=today(),alt=wEinAb(),keys=new Set(),tage=(x,bis=t)=>kDat(x)&&x>=alt&&x<=bis;let st=false;
  for(const [k,raw] of Object.entries(o)){let a;try{a=JSON.parse(raw)}catch(e){continue}if(!a||typeof a!=='object')continue;let m;
    if(m=/^p_(\d{4}-\d\d-\d\d)_([0-4])$/.exec(k)){const d=m[1],i=+m[2],x=prayerHabit(),P=PS();if(!x||!P.on||!P.since||d<P.since||!tage(d,kalTag())||!Number.isInteger(a.m)||a.m<0||a.m>2880)continue;const on=labelsOf(hraw(x,d)).slice(),z=pzFor(d),ab=z?pWin(z,i,P.buf)[0]:0,um=a.m<ab&&a.m>=ab-60?ab:a.m; // Stadt gewechselt, seit das Widget seine Zeiten bekam: gilt ab Beginn
      if(a.v){if(on.includes(i)||um<ab)continue;const e=dayEnsure(d);if(!e.h||typeof e.h!=='object')e.h={};const neu=[...on,i].sort((p,q)=>p-q);e.h[x.id]=neu;prayerSync(d,on,neu,um)}
      else{const e=dayGet(d);if(!on.includes(i)||!e||!e.pt||e.pt[i]!==um)continue;const neu=on.filter(q=>q!==i);if(neu.length)e.h[x.id]=neu;else delete e.h[x.id];prayerSync(d,on,neu)} // zurückgenommen wird nur, was das Widget selbst eingetragen hat
      keys.add(mkey(d))}
    else if(m=/^h_(\d{4}-\d\d-\d\d)_([^#]+)(?:#(\d+))?$/.exec(k)){const d=m[1],x=H(m[2]);if(!x||x.archived||!tage(d)||d<x.created||(isPrayerH(x)&&pzFor(d)))continue;const r=hraw(x,d);let neu;
      if(wTeile(x)){const i=+m[3],on=labelsOf(r);if(m[3]===undefined||i>=x.labels.length||on.includes(i)===!!a.v)continue;neu=a.v?[...on,i].sort((p,q)=>p-q):on.filter(q=>q!==i)}
      else{const v=Math.min(tgt(x,d),Math.max(0,Math.round(+a.v)||0)),b=Math.round(+a.b)||0,ist=hv(x,d);if(m[3]!==undefined||v===ist||(v>b&&ist>=v)||(v<b&&ist!==b))continue;neu=v}
      if(!a.v&&d<addDays(t,-14))continue; // zurücknehmen geht im Widget nur kurz, Älteres bleibt
      const e=dayEnsure(d);if(!e.h||typeof e.h!=='object')e.h={};if(!neu||(Array.isArray(neu)&&!neu.length))delete e.h[x.id];else e.h[x.id]=neu;keys.add(mkey(d))}
    else if(m=/^g_(\d{4}-\d\d-\d\d)_([a-z0-9]{4,16})$/.exec(k)){const d=m[1],id='g'+m[2];if(!ernOn()||!tage(d))continue;const da=eDay(d)?.w?.[id]; // Wasser: die Kennung zählt nur einmal
      if(a.x){if(!da||da.x)continue;eDayEnsure(d).w[id]={t:eNow(),x:1}}else{const z=Math.min(Date.now(),+a.a||0),x=!da&&z>0&&normGlas({t:z,a:z,q:a.q});if(!x||Object.keys(eDay(d)?.w||{}).length>=60)continue;eDayEnsure(d).w[id]=x}
      keys.add(ekey(d))}
    else if(m=/^t_(.+)$/.exec(k)){const x=S.todos.find(q=>q.id===m[1]);if(!x||x.done===!!a.v)continue;x.done=!!a.v;x.doneAt=x.done?t:null;st=true}}
  for(const k of keys)touch(k,150);if(st)touch('state',150);if(keys.size||st)renderIdle();return keys.size>0||st}

/* --- Abgleich: erst Eingang lesen und übernehmen, dann neuen Auszug schreiben und genau das Gelesene löschen --- */
function wBald(ms=2500){if(!WID||!wKonf())return;clearTimeout(wT);wT=setTimeout(()=>{wT=0;wSync()},ms)}
// Ohne geladene Gebetszeiten noch nichts senden: sobald sie da sind, meldet sich loadCity
const wFehlt=()=>{const c=PS().on&&PS().since&&cityFor(today());return !!c&&!PT[c.id]};
function wSync(ende){if(!WID||!cloudReady||!wKonf()||navigator.onLine===false||wFehlt())return Promise.resolve(false);if(wRun){wNoch=true;return wRun}
  const uid=USER.uid,wach=!wEin||!!ende,was=wEin?['ein']:['ein','auszug'];return wRun=(async()=>{try{for(let n=0;n<4;n++){const T=await wTok(),[ein,aus]=await wGet(T.id,T.uid,was);if(!USER||USER.uid!==uid||!WID)return false;
      // wach: gerade aufgewacht oder schon am Schließen. Da fehlt hier vielleicht noch, was ein anderes Gerät eben angelegt hat: Haken dafür bleiben liegen, bis der Stand vom Server da ist (store.js ruft dann wBald), höchstens 20 Sekunden
      const o={};let fremd=false;for(const [k,v] of Object.entries(ein?.fields?.o?.mapValue?.fields||{}))if(wSpaeter(k))continue;else if(wach&&wFremd(k))fremd=true;else o[k]=v.stringValue||'';
      // Schon übernommen, nur das Löschen klappte nicht: zählt kein zweites Mal, sonst käme zurück, was inzwischen in Sabrly entfernt wurde
      const da=Object.keys(o),alt=wSchon(),neu=da.filter(k=>alt[k]!==o[k]);if(neu.length)wNimm(Object.fromEntries(neu.map(k=>[k,o[k]])));wEin=true;
      const fest=!da.length||!lsWarn||await allesOben(8e3);if(!USER||USER.uid!==uid||!WID)return false; // Gerät voll: Der Eingang bleibt stehen, bis die Haken im Konto sind
      wSchon(fest?o:{});if(fremd)wBald(2e4);
      // ueber: Ein anderes Gerät hat ihn überschrieben, vielleicht mit einem alten Stand. Gleich noch einmal senden, wenn hier alles vom Server da ist
      const j=wAuszug(),W=[],ueber=!!was[1]&&j===wStand()&&aus?.fields?.j?.stringValue!==j;if(j!==wStand())W.push({update:{name:wDoc(T.uid,'auszug'),fields:{j:{stringValue:j},at:{integerValue:String(Date.now())}}}});
      if(da.length&&fest)W.push({update:{name:wDoc(T.uid,'ein'),fields:{}},updateMask:{fieldPaths:da.map(k=>'o.`'+k.replace(/[\\`]/g,'\\$&')+'`')},currentDocument:{updateTime:ein.updateTime}});
      if(W.length)try{await wCommit(T.id,W,ende)}catch(e){if(e.st!=='FAILED_PRECONDITION')throw e;continue} // inzwischen kam ein neuer Haken: noch einmal lesen
      if(!USER||USER.uid!==uid||WID?.u!==T.uid)return false; // inzwischen abgemeldet oder woanders getrennt: hier nichts mehr merken
      wStand(ueber?'':j);if(ueber)wBald(4e3);if(fest){wSchon({});if(!fremd)wLok(':wam',today())}wFehl=0;return true}
    return false}catch(e){WT=null;if(++wFehl<=4)wBald([5e3,3e4,12e4,6e5][wFehl-1]);return false}finally{wRun=null;if(wNoch){wNoch=false;wBald(400)}}})()}

/* --- Verbinden und Trennen --- */
async function wVerbinden(roh){const code=wCode(roh),bad=m=>{const e=new Error(m);e.txt=1;throw e};if(code.length<8)bad('Der Code hat 8 Zeichen.');if(!wKonf()||!cloudReady)bad('Sabrly ist gerade nicht mit deinem Konto verbunden. Probier es gleich nochmal.');
  let k;try{k=await wAuth('signInWithPassword',{email:'k-'+code.toLowerCase()+WDOM,password:WPRE(code),returnSecureToken:true})}catch(e){if(wWeg(e))bad('Diesen Code gibt es nicht. Schau noch einmal aufs Widget.');throw e}
  if(WID)try{WT=null;await wTok()}catch(e){if(!wWeg(e))throw e;await wNeuZ();WID=null} // Hilfskonto gibt es nicht mehr: neu anlegen
  if(!WID){const e='w-'+wRnd(20)+WDOM,p=wRnd(40),j=await wAuth('signUp',{email:e,password:p,returnSecureToken:true}),d={u:j.localId,e,p,t:Date.now()};await dataCol().doc('wid').set(d);WID=d;wStand('');wSchon({})}
  wStand('');await wSync();const T=await wTok();
  await wCommit(k.idToken,[{update:{name:wDoc(k.localId,'brief'),fields:{r:{stringValue:T.ref},u:{stringValue:T.uid}}}}]);
  wKasten={code,tok:k.idToken,uid:k.localId,bis:Date.now()+15*6e4};wPendSet({code,bis:wKasten.bis});wWarte()}
// Der Briefkasten verschwindet, sobald das Widget den Schlüssel genommen hat. Holt es ihn nicht in 15 Minuten, räumt Sabrly ihn weg.
let wWT=0;function wWarte(){clearTimeout(wWT);if(!wKasten)return;wWT=setTimeout(async()=>{const K=wKasten;if(!K)return;let weg=false;try{const j=await wAuth('lookup',{idToken:K.tok});weg=!(j&&j.users&&j.users.length)}catch(e){weg=/USER_NOT_FOUND|INVALID_ID_TOKEN|TOKEN_EXPIRED/.test(e.message)}
    if(wKasten!==K)return;if(weg){wKasten=null;wPendSet(null);toast('Widget verbunden');if(UI.page?.t==='swidget'){UI.page.v='';render()}return}
    if(Date.now()>K.bis){await wRaus(K);if(wKasten===K)wKasten=null;if(UI.page?.t==='swidget')render();return}wWarte()},3500)}
async function wRaus(K){try{await wCommit(K.tok,[{delete:wDoc(K.uid,'brief')}]);await wAuth('delete',{idToken:K.tok});wPendSet(null)}catch(e){}}
// liegen gebliebener Briefkasten vom letzten Mal (App beendet, bevor das Widget ihn geleert hat)
async function wAltKasten(){const p=wPend();if(!p||wKasten||!wKonf())return;try{const k=await wAuth('signInWithPassword',{email:'k-'+wCode(p.code).toLowerCase()+WDOM,password:WPRE(wCode(p.code)),returnSecureToken:true});wKasten={code:wCode(p.code),tok:k.idToken,uid:k.localId,bis:p.bis||0};if(wKasten.bis<Date.now()){const K=wKasten;wKasten=null;await wRaus(K)}else wWarte()}catch(e){if(wWeg(e))wPendSet(null)}}
// Neuer Zugang zum Stummschalten (w im Dokument „push“, siehe mitteilungen.js). Steigt immer, auch wenn die Uhr einmal vorging
async function wNeuZ(){if(!PND||!PND.x)return;const w=Math.max(Date.now(),(PND.w||0)+1);await dataCol().doc('push').set({w},{merge:true});if(PND){PND={...PND,w};pnBald(0)}}
async function wTrennen(){if(!WID)return;while(wRun)await wRun;await wSync(); // was noch im Eingang liegt, kommt vorher an
  let frei;wRun=new Promise(r=>frei=r); // solange kein Abgleich: Er legte sonst einen neuen Auszug an, den niemand mehr löscht
  try{try{const T=await wTok();await wCommit(T.id,[{delete:wDoc(T.uid,'auszug')},{delete:wDoc(T.uid,'ein')}]);await wAuth('delete',{idToken:T.id})}catch(e){if(!wWeg(e))throw e}
    await wNeuZ();await dataCol().doc('wid').delete();WID=null; // „wid“ zuletzt: Scheitert etwas, holt der nächste Versuch alles nach
    WT=null;wStand('');wSchon({});wLok(':wam','');clearTimeout(wT);wT=0}finally{wRun=null;frei(false)}}
// Dokument „wid“ vom Server: auch ein anderes Gerät kann verbinden oder trennen
function wDocStand(d){const n=d&&d.e&&d.p&&d.u?d:null;if(JSON.stringify(n)===JSON.stringify(WID))return false;const war=WID&&WID.u;WID=n;if((n&&n.u)!==war){WT=null;if(war||!n){wStand('');wSchon({})}} // beim Öffnen (war leer) gilt noch, was zuletzt gesendet und übernommen wurde
  if(n)wBald(600);return true}
function wLeeren(){WID=null;wEin=false;WT=null;wFehl=0;wKasten=null;clearTimeout(wT);wT=0;clearTimeout(wWT)}

function pSWidget(){const P=UI.page,K=wKasten,feld=`<label class="fgroup"><span class="label">Code vom Widget</span><input class="tinput wcode" id="w-code" value="${esc(P.v||'')}" placeholder="XXXX XXXX" maxlength="9" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done"></label>
    ${P.err?`<div class="nudge crit" id="w-err">${esc(P.err)}</div>`:''}<button type="button" class="btn pri" data-a="wverb" ${P.busy?'disabled':''}>${P.busy?'Einen Moment …':'Verbinden'}</button>`;
  return `${topbar('Widgets')}
  ${!USER?`<div class="card glass stack"><b>Dafür brauchst du ein Konto</b><span class="hint">Die Widgets holen sich deine Gebete, Habits und Aufgaben über dein Sabrly-Konto.</span></div>`:
  K?`<div class="card glass stack" id="w-warte"><b>Fast fertig</b><span class="hint">Geh zum Widget und bestätige dort den Code. Danach ist es verbunden.</span><button type="button" class="btn" data-a="wneu">Anderen Code eingeben</button></div>`:
  WID?`<div class="nudge" id="w-an" style="--c:var(--ok-t)"><span style="color:var(--c)">${ICO.check}</span><span class="tx"><b>Verbunden</b>Haken aus dem Widget übernimmt Sabrly, sobald du es öffnest.</span></div>
    <section class="sec"><h2>Noch ein Widget</h2><div class="card glass stack" style="gap:14px"><span class="hint">Tippe im neuen Widget auf „Verbinden“ und gib den Code hier ein.</span>${feld}</div></section>
    <button type="button" class="btn danger" data-a="wtrenn" ${P.busy?'disabled':''}>${P.sure?'Wirklich alle trennen?':'Alle Widgets trennen'}</button>`:
  `<div class="card glass stack" style="gap:14px"><span class="hint">Mit den Sabrly-Widgets für die Claude-App siehst du deinen Tag auf dem Home-Bildschirm und hakst direkt dort ab.</span>
    <ol class="steps"><li>Sabrly-Widget in der Claude-App auf den Home-Bildschirm legen.</li><li>Im Widget auf „Verbinden“ tippen, es zeigt einen Code.</li><li>Den Code hier eingeben.</li></ol>${feld}</div>
  <span class="hint">Das Widget bekommt nur einen Auszug und darf nur abhaken. Dein Passwort sieht es nie. Gib nur Codes ein, die dein eigenes Widget zeigt.</span>`}`}
Object.assign(PAGES,{swidget:pSWidget});
Object.assign(ACT,{
  wverb:async()=>{const P=UI.page;if(!P||P.busy)return;P.v=$('#w-code')?.value||'';P.err='';P.busy=true;render();
    try{await wVerbinden(P.v);P.v=''}catch(e){P.err=e.txt?e.message:navigator.onLine===false?'Keine Internetverbindung.':'Das hat nicht geklappt. Probier es gleich nochmal.'}P.busy=false;if(UI.page===P)render()},
  wneu:async()=>{const K=wKasten;wKasten=null;clearTimeout(wWT);render();if(K)await wRaus(K)},
  wtrenn:async()=>{const P=UI.page;if(!P.sure){P.sure=1;render();return}P.busy=true;render();try{await wTrennen();toast('Widgets getrennt')}catch(e){toast('Das hat nicht geklappt. Probier es gleich nochmal.')}P.busy=false;P.sure=0;if(UI.page===P)render()}});
