(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i?' :: '+i:''));
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const type=(s,v)=>{const el=q(s);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
try{
await w(300);
ok('auth screen first',MODE==='auth'&&!!q('#a-mail')&&document.body.classList.contains('authmode'));
ok('tabbar hidden',getComputedStyle(q('.tabbar')).display==='none');
type('#a-mail','z@x.de');type('#a-pw','falsch');q('[data-a="asubmit"]').click();await w(150);
ok('wrong password message',q('#a-err')?.textContent==='E-Mail oder Passwort stimmt nicht.',q('#a-err')?.textContent);
ok('email kept after error',q('#a-mail').value==='z@x.de');
q('[data-a="amode"][data-v="signup"]').click();ok('signup mode keeps email',q('#a-mail').value==='z@x.de'&&q('#a-pw').autocomplete==='new-password');
type('#a-mail','neu@x.de');type('#a-pw','123');q('[data-a="asubmit"]').click();await w(150);ok('weak password',q('#a-err')?.textContent.includes('6 Zeichen'));
type('#a-mail','z@x.de');type('#a-pw','123456');q('[data-a="asubmit"]').click();await w(150);ok('existing email',q('#a-err')?.textContent.includes('schon ein Konto'));
q('[data-a="amode"][data-v="login"]').click();q('[data-a="areset"]').click();await w(100);ok('reset mail',window.__reset==='z@x.de'&&!!q('#a-info'));
// guest
q('[data-a="aguest"]').click();await w(50);
ok('guest mode app visible',MODE==='guest'&&!!q('#tab-heute')&&getComputedStyle(q('.tabbar')).display!=='none'&&getLast()==='guest');
q('#tab-habits').click();q('[data-a="hnew"]').click();type('#h-name','Gast Habit');q('.ptopbar [data-a="hsave"]').click();await w(100);
ok('guest habit stored on device',(localStorage.getItem('sabrly-v1:guest')||'').includes('Gast Habit'));
q('#tab-heute').click();q('[data-a="settings"]').click();ok('guest: settings say no account',q('#view').textContent.includes('Ohne Konto'));q('[data-v="skonto"]').click();ok('guest sees account offer',!!q('[data-a="alogin"]')&&q('#syncline').textContent.includes('Ohne Konto'));
// picture as guest: choose, crop, save; stays on the device
const mkPic=(w,h)=>new Promise(r=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#c00';x.fillRect(0,0,w,h);x.fillStyle='#00c';x.fillRect(w/2,0,w/2,h);c.toBlob(b=>r(new File([b],'x.png',{type:'image/png'})),'image/png')});
UI.page={t:'mehr'};UI.stack=[];render();ok('picture button in settings',!!q('.phero.me [data-a="foto"]')&&!q('.avatar.pic'));
fotoLoad(await mkPic(600,300));await w(120);ok('crop page',UI.page.t==='foto'&&!!q('#foto-img')&&q('#foto-img').style.width==='200%'&&q('#foto-img').style.left==='-50%',q('#foto-img')?.style.cssText);
UI.page.x=9;fotoPlace();ok('picture always fills the circle',q('#foto-img').style.left==='0%',q('#foto-img').style.left);
q('[data-a="fotosave"]').click();await w(250);const GPIC=PIC;ok('picture saved small, back in settings',/^data:image\/jpeg;base64,/.test(PIC)&&PIC.length<60000&&UI.page.t==='mehr'&&!!q('.avatar.pic')&&localStorage.getItem('sabrly-v1:guest:pic')===PIC,PIC.length);
{const im=new Image();im.src=PIC;await im.decode();const c=document.createElement('canvas');c.width=c.height=320;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(160,160,1,1).data;ok('saved crop is the chosen part, 320 px',im.naturalWidth===320&&im.naturalHeight===320&&d[0]>180&&d[2]<40,[...d].join())}
q('[data-v="skonto"]').click();
// laufendes Training als Gast: zieht mit ins neue Konto
const TRN={days:[{id:'d1',name:'Push',blocks:[{k:'ex',id:'b1',e:'dips',p:[{k:0,r:9}],lo:8,hi:12,rest:60}]}]},WO=u=>localStorage.getItem('sabrly-v1:'+u+':wo');
S.training=normTraining(TRN);UI.tab='training';UI.page=null;UI.stack=[];render();wStart('d1',today());UI.w.it[0].sets[0].done=true;wPersist();ok('Gast: laufendes Training liegt auf dem Gerät',!!WO('guest'));localStorage.setItem('sabrly-v1:guest:vor-ernaehrung','{}');UI.tab='heute';UI.page={t:'skonto'};UI.stack=[{t:'mehr'}];render();
// signup from guest adopts data
q('[data-a="alogin"]').click();ok('signup screen',MODE==='auth'&&q('[data-a="amode"][data-v="signup"]').classList.contains('on'));
type('#a-mail','freund@x.de');type('#a-pw','sport123');q('[data-a="asubmit"]').click();await w(700);
ok('signed in as new user',MODE==='cloud'&&USER&&USER.email==='freund@x.de');
const st=__store.get('users/'+USER.uid+'/data/state');ok('guest habit uploaded',!!st&&st.habits.some(h=>h.name==='Gast Habit'),JSON.stringify(st&&st.habits.map(h=>h.name)));
ok('guest store cleared',!localStorage.getItem('sabrly-v1:guest'));
ok('laufendes Training geht im Konto weiter',UI.w&&UI.w.it[0].sets[0].done&&(wPersist(),!!WO(USER.uid)));ok('beim Gast bleibt nichts zurück',!Object.keys(localStorage).some(k=>k.startsWith('sabrly-v1:guest')),Object.keys(localStorage).filter(k=>k.startsWith('sabrly-v1:guest')).join());wClear();
ok('sync ok',SYNC==='cloud',SYNC);
// tick + persists
q('#tab-heute').click();const b=q('[data-a="tog"][data-h="h-lesen"]');b.click();await w(500);
const mk=mkey(today());ok('guest picture moved into the account',PIC===GPIC&&__store.get('users/'+USER.uid+'/data/pic')?.img===GPIC&&localStorage.getItem('sabrly-v1:'+USER.uid+':pic')===GPIC);
ok('tick saved to cloud',__store.get('users/'+USER.uid+'/data/'+mk)?.days?.[today()]?.h?.['h-lesen']===1);
const uid2=USER.uid;
// logout
q('[data-a="settings"]').click();q('[data-v="skonto"]').click();q('[data-a="alogout"]').click();ok('logout needs confirm',MODE==='cloud');
const SP=[];fs.terminate=async()=>{SP.push('zu')};fs.clearPersistence=async()=>{SP.push('leer')};if(typeof neuStart==='function')neuStart=()=>{SP.push('neu')};q('[data-a="alogout"]').click();await w(100);
ok('logged out → auth screen',MODE==='auth'&&!USER&&!!q('#a-mail'));
ok('Abmelden räumt das Gerät auf: auch der Zwischenspeicher der Datenbank geht, dann Neustart',SP.join()==='zu,leer,neu',SP.join());ok('kein Eintrag des Kontos mehr da',!Object.keys(localStorage).some(k=>k.includes(uid2)),Object.keys(localStorage).join());
ok('local cache removed',!localStorage.getItem('sabrly-v1:'+uid2)&&getLast()===null);
ok('picture gone after logout',!PIC&&!localStorage.getItem('sabrly-v1:'+uid2+':pic')&&!localStorage.getItem('sabrly-v1:guest:pic'));
// login other user: no leak
type('#a-mail','z@x.de');type('#a-pw','geheim1');q('[data-a="asubmit"]').click();await w(700);
ok('login u1',MODE==='cloud'&&USER.uid==='u1'&&SYNC==='cloud',SYNC);
ok('no picture leak from other account',!PIC&&!__store.has('users/u1/data/pic'));
ok('u1 data loaded',S.todos.some(x=>x.id==='t-old'));
ok('no data leak from other account',!S.habits.some(h=>h.name==='Gast Habit')&&!(LOGS[mk]?.days?.[today()]?.h?.['h-lesen']));
ok('u1 cloud untouched by guest',!__store.get('users/u1/data/state').habits.some(h=>h.name==='Gast Habit'));
// write error shows
window.__denyWrites=true;q('#tab-heute').click();q('[data-a="mood"][data-v="5"]').click();await w(600);
ok('write error visible',SYNC==='err'&&!q('#toast').hidden,SYNC);window.__denyWrites=false;
// Anmelden in ein bestehendes Konto: Das laufende Training des Gasts bleibt beim Gast, das eigene des Kontos kommt zurück
S.training=normTraining(TRN);touch('state');UI.tab='training';UI.page=null;UI.stack=[];render();wStart('d1',today());UI.w.it[0].sets[0].r='7';wPersist();await w(600);UI.tab='heute';UI.page={t:'skonto'};UI.stack=[{t:'mehr'}];render();q('[data-a="alogout"]').click();q('[data-a="alogout"]').click();await w(500);
ok('laufendes Training übersteht das Abmelden',MODE==='auth'&&!UI.w&&/"r":"7"/.test(WO('u1')||''));q('[data-a="aguest"]').click();await w(50);ok('beim Gast läuft keins',!UI.w);S.training=normTraining(TRN);UI.tab='training';render();wStart('d1',today());UI.w.it[0].sets[0].r='3';wPersist();UI.tab='heute';UI.page={t:'skonto'};UI.stack=[{t:'mehr'}];render();
q('[data-a="alogin"]').click();q('[data-a="amode"][data-v="login"]').click();type('#a-mail','z@x.de');type('#a-pw','geheim1');q('[data-a="asubmit"]').click();await w(700);UI.tab='training';UI.page=null;render();await w(50);
ok('im Konto geht das eigene Training weiter, nicht das vom Gast',MODE==='cloud'&&UI.w&&UI.w.it[0].sets[0].r==='7',UI.w&&UI.w.it[0].sets[0].r);ok('das vom Gast liegt noch beim Gast',/"r":"3"/.test(WO('guest')||''));ok('sagt, dass die Einträge ohne Konto noch da sind',/ohne Konto/.test(q('#toast').textContent)&&!q('#toast').hidden,q('#toast').textContent);wClear();
ok('no JS errors',__errors.length===0,__errors.join(' | '));
}catch(e){R.push('FAIL EXCEPTION '+e.message+' '+e.stack)}
const p=document.createElement('pre');p.id='results';p.textContent=R.join('\n')+'\nTOTAL '+R.length+' FAIL '+R.filter(x=>x.startsWith('FAIL')).length;document.body.appendChild(p)})()