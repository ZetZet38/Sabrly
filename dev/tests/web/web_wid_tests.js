/* Claude-Widgets: Verbinden über Code, Auszug, Haken übernehmen, Trennen. Firebase-REST ist nachgebaut (fbrest.js). Zeitzone Europe/Berlin. */
(async function(){
const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i!==''&&!c?' :: '+(typeof i==='string'?i:JSON.stringify(i)):''));
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],bis=async(f,ms=6000)=>{for(let i=0;i<ms/40;i++){if(await f())return true;await wait(40)}return false};
const click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw new Error('missing '+s);swallowUntil=0;el.click()};
const cloud=k=>__store.get('users/u1/data/'+k),X=__rest;
const step=async(name,fn)=>{try{await fn()}catch(e){R.push('FAIL '+name+' :: EXCEPTION '+e.message+' '+String(e.stack).split('\n')[1])}};
const post=(u,b,t)=>__restFetch(u,{method:'POST',headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:JSON.stringify(b)}).then(r=>r.json());
const A=(w,b)=>post('https://identitytoolkit.googleapis.com/v1/accounts:'+w+'?key=k',b),FSU='https://firestore.googleapis.com/v1/projects/test/databases/(default)/documents';
const pfad=(u,id)=>`projects/test/databases/(default)/documents/users/${u}/data/${id}`;
// das Widget, auf das Nötigste verkürzt: Briefkasten anlegen, Schlüssel nehmen, Haken einwerfen
const kasten=async code=>A('signUp',{email:'k-'+code.toLowerCase()+'@widget.sabrly.invalid',password:'Sabrly-'+code,returnSecureToken:true});
const nimm=async k=>{const b=(await post(FSU+':batchGet',{documents:[pfad(k.localId,'brief')]},k.idToken))[0].found;if(!b)return null;const f=b.fields;await post(FSU+':commit',{writes:[{delete:pfad(k.localId,'brief')}]},k.idToken);await A('delete',{idToken:k.idToken});
  const r=await __restFetch('https://securetoken.googleapis.com/v1/token?key=k',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+f.r.stringValue}).then(r=>r.json());return {uid:f.u.stringValue,id:r.id_token}};
let W=null;const wirf=(o,w=W)=>post(FSU+':commit',{writes:[{update:{name:pfad(w.uid,'ein'),fields:{o:{mapValue:{fields:Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{stringValue:typeof v==='string'?v:JSON.stringify(v)}]))}}}},updateMask:{fieldPaths:Object.keys(o).map(k=>'o.`'+k+'`')}}]},w.id);
const ein=()=>X.D.get(pfad(W.uid,'ein'))?.f?.o?.mapValue?.fields||{},auszug=()=>{const f=X.D.get(pfad(W.uid,'auszug'))?.f;return f&&JSON.parse(f.j.stringValue)};
await wait(500);
const t=today(),y=addDays(t,-1);S.settings.dayStart=0;
S.settings.prayer={...PDEF,on:true,since:addDays(t,-20),city:{id:10248,name:'Testort'},buf:30};
PT[10248]={days:Object.fromEntries(Array.from({length:80},(_,i)=>[addDays(t,i-20),'060007301200143016301800']))};PTL[10248]=1;
S.habits.push(normHabit({id:'h-wasser_1',name:'Wasser',emoji:'💧',freq:'daily',target:3,created:addDays(t,-20)}),normHabit({id:'h-teile',name:'Teile',emoji:'✅',freq:'daily',labels:['A','B'],created:addDays(t,-20)}),normHabit({id:'h-weg',name:'Weg',archived:true,created:addDays(t,-20)}));
S.todos.push(normTodo({id:'t-heute',title:'Heute <b>fällig</b>',due:t,prio:'h'}));S.quotes=[{id:'q-1',type:'satz',t:'Erst machen.',src:''}];
S.training=normTraining({days:[{id:'d1',name:'Push',col:'r',blocks:[]}],weeks:{[weekStart(t)]:{d:{0:['d1'],2:['@L']},s:{0:'F',1:'N'}}}});
window.__now=()=>pdate(t).getTime()+13*3600e3;touch('state');render();await wait(700);

await step('ohne Verbindung',async()=>{ok('nichts angelegt, nichts gesendet',!WID&&!cloud('wid')&&!X.log.length);
  UI.page=null;UI.stack=[];UI.tab='heute';render();click('[data-a="settings"]');const z=q('[data-v="swidget"]');ok('Zeile in den Einstellungen',/Widgets/.test(z.textContent)&&!/Verbunden/.test(z.textContent));click(z);
  ok('Seite erklärt drei Schritte',qa('.steps li').length===3&&!!q('#w-code'));q('#w-code').value='abc';click('[data-a="wverb"]');await bis(()=>q('#w-err'));ok('zu kurzer Code',/8 Zeichen/.test(q('#w-err')?.textContent)&&!X.log.length);
  q('#w-code').value='ABCD EFGH';click('[data-a="wverb"]');await bis(()=>/gibt es nicht/.test(q('#w-err')?.textContent));ok('unbekannter Code: kein Hilfskonto angelegt',/gibt es nicht/.test(q('#w-err')?.textContent)&&!cloud('wid')&&!Object.keys(X.U).length,q('#w-err')?.textContent);
  X.aus=true;click('[data-a="wverb"]');await bis(()=>/nicht geklappt/.test(q('#w-err')?.textContent));ok('kein Netz: verständlicher Satz',/nicht geklappt/.test(q('#w-err')?.textContent));X.aus=false});
await step('verbinden',async()=>{
  const k=await kasten('K7PM4QXR');q('#w-code').value='k7pm 4qxr';q('#w-code').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));ok('wartet auf das Widget',await bis(()=>q('#w-warte')));
  ok('Hilfskonto im eigenen Dokument',!!cloud('wid')?.u&&/^w-[a-z2-9]{20}@widget\.sabrly\.invalid$/.test(cloud('wid').e)&&cloud('wid').p.length===40);ok('Auszug liegt schon da',!!X.D.get(pfad(cloud('wid').u,'auszug')));
  ok('offener Briefkasten gemerkt',wPend()?.code==='K7PM4QXR');W=await nimm(k);ok('Widget hat den Schlüssel, kein Passwort',!!W&&W.uid===cloud('wid').u&&!JSON.stringify([...X.D.values()]).includes(cloud('wid').p));
  ok('Sabrly merkt, dass es geklappt hat',await bis(()=>q('#w-an'),9000));ok('Briefkasten weg',!Object.keys(X.U).some(e=>e.startsWith('k-'))&&!wPend());ok('in den Einstellungen',(click('[data-a="back"]'),/Verbunden/.test(q('[data-v="swidget"]').textContent)));
  const f=await post(FSU+':batchGet',{documents:[pfad(W.uid,'auszug')]},(await kasten('FREMD234')).idToken);ok('fremdes Konto sieht nichts',f.error?.status==='PERMISSION_DENIED')});
await step('Auszug',async()=>{const a=auszug();ok('Habits ohne archivierte',a.h.map(x=>x.i).join()==='h-beten,h-lesen,h-wasser_1,h-teile'&&a.h[2].g===3&&a.h[3].l.length===2,a.h);
  ok('Gebet: Zeiten für Wochen, Namen, Stadt',a.p.h==='h-beten'&&a.p.l[1]==='Dhuhr'&&a.p.c==='Testort'&&a.p.z[t]==='060007301200143016301800|0600'&&!!a.p.z[addDays(t,40)]&&!!a.p.z[addDays(t,-8)]);
  ok('Aufgaben: nur offene, fällige zuerst',a.t.map(x=>x.i).join()==='t-heute,t-old'&&a.t[0].d===t);ok('Woche: Plan und Schicht',a.w[weekStart(t)].d[0][0].n==='Push'&&a.w[weekStart(t)].d[2][0].r===1&&a.w[weekStart(t)].s[1]==='N');ok('Spruch für die nächsten Tage',a.q[t].t==='Erst machen.'&&!!a.q[addDays(t,13)]);
  ok('nichts Privates darüber hinaus',!/z@x|Gestern-Aufgabe|okay|"mood"|userName/.test(JSON.stringify(a)));ok('ohne Ernährung keine Werte',!a.e);ok('klein genug für ein Widget',JSON.stringify(a).length<2e4,JSON.stringify(a).length)});
await step('Änderung in Sabrly kommt an',async()=>{const n=X.log.length;setH(H('h-lesen'),t,1);ok('nach kurzer Zeit im Auszug',await bis(()=>auszug().d[t]?.h?.['h-lesen']===1));await wait(3200);const m=X.log.length;await wSync();await wSync();ok('ohne Änderung wird nichts geschrieben',X.log.slice(m).every(x=>x!=='documents:commit'),X.log.slice(n))});
await step('Haken aus dem Widget',async()=>{
  const e0=JSON.stringify(dayGet(t).h['h-beten']);await wirf({['p_'+t+'_1']:{v:1,m:745},['p_'+t+'_2']:{v:1,m:780},['h_'+t+'_h-wasser_1']:{v:1,b:0},['h_'+t+'_h-teile#1']:{v:1},t_theute:{v:1},'t_t-heute':{v:1}});await wSync();
  const e=dayGet(t);ok('Dhuhr mit der Minute vom Widget',e0==='[0]'&&JSON.stringify(e.h['h-beten'])==='[0,1]'&&e.pt[1]===745,e);ok('Asr vor Beginn wird nicht angenommen',e.pt[2]===undefined);ok('Zeiten des Tages festgehalten',e.pz==='060007301200143016301800|0600');
  ok('Zähler, Teil und Aufgabe',e.h['h-wasser_1']===1&&JSON.stringify(e.h['h-teile'])==='[1]'&&S.todos.find(x=>x.id==='t-heute').done);ok('Eingang geleert',!Object.keys(ein()).length,ein());ok('neuer Auszug enthält alles',JSON.stringify(auszug().d[t].h['h-beten'])==='[0,1]'&&auszug().d[t].pt[1]===745&&!auszug().t.some(x=>x.i==='t-heute'));
  await wait(600);ok('im Sabrly-Konto gespeichert',cloud(mkey(t)).days[t].pt[1]===745&&cloud('state').todos.find(x=>x.id==='t-heute').done);
  ok('Haken zählt für die Pünktlichkeit',prayerDay(t).items[1].sc===pScore(pzFor(t),1,745,30))});
await step('derselbe Haken zweimal, zurücknehmen',async()=>{
  await wirf({['p_'+t+'_1']:{v:1,m:790},['h_'+t+'_h-wasser_1']:{v:1,b:0}});await wSync();ok('doppelt ändert nichts',dayGet(t).pt[1]===745&&dayGet(t).h['h-wasser_1']===1);
  await wirf({['p_'+t+'_1']:{v:0,m:790}});await wSync();ok('fremde Minute: bleibt',dayGet(t).pt[1]===745);await wirf({['p_'+t+'_1']:{v:0,m:745},['h_'+t+'_h-wasser_1']:{v:0,b:1},['h_'+t+'_h-teile#1']:{v:0},'t_t-heute':{v:0}});await wSync();
  ok('zurückgenommen, samt Uhrzeit',JSON.stringify(dayGet(t).h['h-beten'])==='[0]'&&!dayGet(t).pt&&!('h-wasser_1' in dayGet(t).h)&&!('h-teile' in dayGet(t).h)&&!S.todos.find(x=>x.id==='t-heute').done);
  setH(H('h-wasser_1'),t,2);await wirf({['h_'+t+'_h-wasser_1']:{v:1,b:0}});await wSync();ok('älterer Zähler vom Widget senkt nichts',dayGet(t).h['h-wasser_1']===2);await wirf({['h_'+t+'_h-wasser_1']:{v:0,b:1}});await wSync();ok('Zurücknehmen senkt nur den eigenen Schritt',dayGet(t).h['h-wasser_1']===2)});
await step('Isha von gestern, kaputte Einträge',async()=>{const vor=JSON.stringify([S,LOGS]);
  await wirf({kaputt:'{',p_heute_1:{v:1,m:5},['p_'+addDays(t,1)+'_0']:{v:1,m:400},['p_'+addDays(t,-90)+'_0']:{v:1,m:400},['p_'+t+'_3']:{v:1,m:'x'},['p_'+t+'_1']:'null',['h_'+t+'_h-beten']:{v:5,b:0},['h_'+t+'_h-weg']:{v:1,b:0},['h_'+t+'_h-lesen#4']:{v:1},'h___proto__':{v:1},'t_weg`gibt\\es':{v:1}});await wSync();
  ok('Unsinn ändert nichts und bleibt nicht liegen',JSON.stringify([S,LOGS])===vor&&!Object.keys(ein()).length,ein());await wirf({['p_'+y+'_4']:{v:1,m:1500}});await wSync();ok('nach Mitternacht gebetet zählt für gestern',JSON.stringify(dayGet(y).h['h-beten'])==='[4]'&&dayGet(y).pt[4]===1500)});
await step('Haken genau während des Abgleichs',async()=>{setH(H('h-lesen'),t,0);await wirf({['p_'+t+'_1']:{v:1,m:750}});const D=pfad(W.uid,'ein');let mal=0;
  X.vorCommit=()=>{mal++;const d=X.D.get(D),f=JSON.parse(JSON.stringify(d.f));f.o.mapValue.fields['h_'+t+'_h-lesen']={stringValue:JSON.stringify({v:1,b:0})};X.D.set(D,{f,t:'Tneu'})};await wSync();ok('geht nicht verloren',mal===1&&dayGet(t).pt[1]===750&&dayGet(t).h['h-lesen']===1&&!Object.keys(ein()).length,dayGet(t))});
await step('Wasser aus dem Widget',async()=>{const k=ekey(t),G='g_'+t+'_abcd1',um=Date.now()-6e4;
  await wirf({[G]:{q:250,a:um}});await wSync();ok('Ernährung aus: nichts eingetragen, Eingang leer',!eDay(t)&&!Object.keys(ein()).length&&!auszug().u);
  ERN.on=eNow();ERN.g=normWasser({t:eNow(),on:1,ml:300,z:2000});touch('ern');await wSync();ok('Auszug: Stand, Ziel, Glas',JSON.stringify(auszug().u)===JSON.stringify({d:t,ml:0,z:2000,g:300,i:{}}),auszug().u);
  await wirf({[G]:{q:250,a:um}});await wSync();ok('Glas übernommen, mit der Uhrzeit vom Tippen',eMl(t)===250&&eGlaeser(t)[0].id==='gabcd1'&&eGlaeser(t)[0].a===um&&!Object.keys(ein()).length);ok('Auszug sagt, welches Glas schon drin ist',auszug().u.ml===250&&auszug().u.i.gabcd1===250,auszug().u);await wait(700);ok('im Sabrly-Konto gespeichert',JSON.parse(cloud(k).days[t].w.gabcd1).q===250);
  await wirf({[G]:{q:250,a:um}});await wSync();ok('dasselbe Glas zweimal zählt einmal',eMl(t)===250);await wirf({[G]:{x:1}});await wSync();ok('zurückgenommen',eMl(t)===0&&auszug().u.i.gabcd1===0,auszug().u);await wirf({[G]:{q:250,a:um}});await wSync();ok('kommt danach nicht wieder',eMl(t)===0);
  await wirf({['g_'+t+'_wxyz9']:{x:1},['g_'+addDays(t,1)+'_abcd2']:{q:250,a:um},['g_'+addDays(t,-90)+'_abcd3']:{q:250,a:um},['g_'+t+'_abcd4']:{q:'viel',a:um},['g_'+t+'_abcd5']:{q:250},['g_'+t+'_AB<b>']:{q:250,a:um},['g_'+y+'_abcd6']:{q:200,a:um}});await wSync();ok('Unsinn, Zukunft und Uraltes nicht, gestern schon',eMl(t)===0&&eMl(y)===200&&!eDay(addDays(t,1))&&!Object.keys(ein()).length,eDay(t));
  ERN.g=normWasser({...ERN.g,t:eNow(),on:0});touch('ern');await wSync();ok('Wasser aus: fehlt im Auszug, Essen bleibt',!auszug().u&&!!auszug().e);ERN.on=-eNow();touch('ern');await wSync()});
await step('Zeiten noch nicht geladen',async()=>{const alt=PT[10248],a=JSON.stringify(auszug());delete PT[10248];setH(H('h-lesen'),t,0);ok('wartet, statt ohne Gebetszeiten zu senden',await wSync()===false&&JSON.stringify(auszug())===a);PT[10248]=alt;await wSync();ok('danach wieder vollständig',!!auszug().p.z[t]&&!('h-lesen' in (auszug().d[t].h||{})))});
await step('anderes Gerät, offline',async()=>{X.aus=true;setH(H('h-lesen'),t,1);ok('ohne Netz bleibt alles ruhig',await wSync()===false&&!!WID);X.aus=false;WT=null;await wSync();ok('danach nachgeholt',auszug().d[t].h['h-lesen']===1);
  const w=cloud('wid');__store.delete('users/u1/data/wid');__emit({fromCache:false,hasPendingWrites:false});ok('auf einem anderen Gerät getrennt',!WID);__store.set('users/u1/data/wid',w);__emit({fromCache:false,hasPendingWrites:false});ok('wieder verbunden',WID?.u===w.u)});
await step('zweites Widget, Code nicht abgeholt',async()=>{UI.page={t:'swidget'};UI.stack=[];render();const k=await kasten('ZWEI2345'),u=cloud('wid').u;q('#w-code').value='ZWEI2345';click('[data-a="wverb"]');ok('zweites Widget wartet',await bis(()=>q('#w-warte')));ok('dasselbe Hilfskonto',cloud('wid').u===u);
  click('[data-a="wneu"]');ok('anderen Code: Briefkasten samt Schlüssel weg',await bis(()=>!Object.keys(X.U).some(e=>e.startsWith('k-zwei')))&&!X.D.has(pfad(k.localId,'brief')));
  const k3=await kasten('DREI2345');q('#w-code').value='DREI2345';click('[data-a="wverb"]');await bis(()=>q('#w-warte'));wKasten=null;clearTimeout(wWT);wPendSet({code:'DREI2345',bis:Date.now()-5});await wAltKasten();ok('vergessener Briefkasten wird beim nächsten Start geleert',!X.D.has(pfad(k3.localId,'brief'))&&!X.U['k-drei2345@widget.sabrly.invalid']&&!wPend())});
await step('trennen',async()=>{UI.page={t:'swidget'};render();const u=cloud('wid').u;click('[data-a="wtrenn"]');ok('fragt nach',/Wirklich/.test(q('[data-a="wtrenn"]').textContent)&&!!WID);click('[data-a="wtrenn"]');ok('getrennt',await bis(()=>!WID&&!cloud('wid')));
  ok('Hilfskonto und Daten gelöscht',!Object.keys(X.U).some(e=>e.startsWith('w-'))&&![...X.D.keys()].some(p=>p.includes('/'+u+'/')));const n=X.log.length;setH(H('h-lesen'),t,0);await wait(2900);ok('danach kein Kontakt mehr',X.log.length===n)});
await wait(300);ok('nichts offen',pendingKeys().length===0,pendingKeys().join());ok('keine Fehler',__errors.length===0,__errors.join(' | '));
const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\n')+'\nTOTAL '+R.length+' FAIL '+R.filter(x=>x.startsWith('FAIL')).length;document.body.appendChild(pre);
})();
