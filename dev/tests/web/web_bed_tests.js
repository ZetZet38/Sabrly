/* Bedienung: doppelt getippt, Blatt und getippter Text beim Abgleich, anderswo Gelöschtes, Training im Sonderfall */
(async function(){
const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i!==''&&!c?' :: '+(typeof i==='string'?i:JSON.stringify(i)):''));
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw new Error('missing '+s);swallowUntil=0;el.click()};
const step=async(name,fn)=>{try{await fn()}catch(e){R.push('FAIL '+name+' :: EXCEPTION '+e.message+' '+String(e.stack).split('\n')[1])}};
// echter Tipp (detail 1) an einer Stelle; was gerade dort steht, bestimmt der Test
const tipp=(s,x=195,y=600)=>{const el=q(s);if(!el)throw new Error('missing '+s);swallowUntil=0;el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1,clientX:x,clientY:y}))};
const seite=(tab,p=null)=>{UI.tab=tab;UI.page=p;UI.stack=[];UI.sel=null;render()},undo=()=>click('#toast [data-a="undo"]'),txt=s=>(q(s)?.textContent||'').trim();
await wait(500);const T=today(),A=addDays(T,-3);
S.training=normTraining({days:[{id:'d1',name:'Push',blocks:[{k:'ex',id:'b1',e:'dips',p:[{k:0,r:9},{k:0,r:8}],lo:8,hi:12,rest:60},{k:'ex',id:'b2',e:'brustpresse',p:[{k:50,r:10}],lo:8,hi:12,rest:90},{k:'emom',id:'b3',v:60,n:5,it:[{e:'dips',r:6,k:0}]}]}]});
dayEnsure(A).tr=[{id:'st-1',day:'d1',n:'Push',st:pdate(A).getTime()+6e7,en:pdate(A).getTime()+6e7+18e5,feel:2,x:[{b:'b1',e:'dips',s:[{k:10,r:8},{k:12.5,r:7}]},{b:'b2',e:'brustpresse',s:[{k:50,r:10}]}]}];touch('state');touch(mkey(A));render();await wait(300);

await step('doppelt getippt',async()=>{S.todos=[normTodo({id:'t-a',title:'Miete',due:T})];seite('aufgaben');tipp('.swipe-front [data-a="tedit"]');tipp('[data-a="tdelq"]');
  ok('Aufgabe öffnen: der zweite Tipp löscht sie nicht',S.todos.length===1&&UI.page?.t==='tform',S.todos.length);await wait(420);if(q('[data-a="tdelq"]'))tipp('[data-a="tdelq"]');ok('ein bewusster Tipp danach schon',!S.todos.length);
  await wait(420);dayEnsure(T).run=[{id:'r-1',t:'easy',dur:1800,km:5}];seite('training',{t:'run',od:T,r:runDraft(T,'easy',runsOf(T)[0])});tipp('[data-a="rundel"]');tipp('[data-a="rundel"]');
  ok('„Wirklich löschen?“ braucht einen zweiten bewussten Tipp',runsOf(T).length===1);await wait(420);if(q('[data-a="rundel"]'))tipp('[data-a="rundel"]');ok('danach gelöscht',!runsOf(T).length);
  const h=S.habits.find(x=>x.freq==='daily'&&!x.labels.length);await wait(420);h.target=3;seite('heute');const z=()=>hv(h,T);const v=z();tipp(`[data-a="inc"][data-h="${h.id}"]`);tipp(`[data-a="inc"][data-h="${h.id}"]`);ok('derselbe Knopf zweimal zählt zweimal',z()===v+2,[v,z()]);h.target=1});

await step('Blatt bleibt beim Abgleich offen',async()=>{seite('training');wStart('d1',T);click('[data-a="wmore"]');renderIdle();ok('⋯ bleibt offen',!!q('#sheet .tsheet'));sheetZu();await wait(420);ok('danach wird nachgezeichnet',!q('#sheet .tsheet')&&!pendingRender);
  const i=UI.w.it.findIndex(x=>x.k==='emom');click(`[data-a="wemgo"][data-i="${i}"]`);click('[data-a="wmore"]');UI.w.it[i].end=NOW()-1;await wait(700);ok('auch wenn eine EMOM-Runde endet',UI.w.it[i].r===1&&!!q('#sheet .tsheet'),UI.w.it[i].r);sheet('');wClear()});

await step('Getipptes geht nicht verloren',async()=>{const e=dayEnsure(T);e.okay='Gut';delete e.n;seite('heute');q('#f-note').value='Knie zwickt';q('#f-note').dispatchEvent(new Event('change',{bubbles:true}));click('[data-a="mood"][data-v="4"]');ok('Notiz ist gesichert',(dayGet(T).n||[]).map(n=>n.t).join()==='Knie zwickt'&&/Knie zwickt/.test(txt('#nlist')),dayGet(T).n);ok('und das Feld wieder leer',q('#f-note').value==='');
  q('#f-quick').value='Einkaufen';render();ok('halb getippte Aufgabe übersteht das Neuzeichnen',q('#f-quick').value==='Einkaufen');const n=S.todos.length;click('[data-a="qtodo"]');ok('nach dem Hinzufügen leer',S.todos.length===n+1&&q('#f-quick').value==='');q('#f-quick').value='Nur heute';UI.sel=addDays(T,1);render();ok('steht aber nicht plötzlich bei einem anderen Tag',q('#f-quick').value==='');UI.sel=null;render();
  S.plan={text:'Mo\n- 7:00 Alt',days:parsePlan('Mo\n- 7:00 Alt')};seite('heute',{t:'splan'});q('#f-plan').value='Mo\n- 8:00 Neu';renderIdle();ok('eingefügter Wochenplan bleibt stehen',/Neu/.test(q('#f-plan').value),q('#f-plan').value);if(q('[data-a="planclear"]')){click('[data-a="planclear"]');ok('„Plan leeren“ leert auch das Feld',!q('#f-plan')||q('#f-plan').value==='',q('#f-plan')?.value)}});

await step('auf einem anderen Gerät gelöscht',async()=>{S.todos=[normTodo({id:'t-b',title:'Alt'})];ACT.tedit({dataset:{id:'t-b'}});q('#t-title').value='Neu geschrieben';S.todos=[];click('[data-a="tsave"]');ok('Aufgabe: Gesichert heißt gesichert',S.todos.length===1&&S.todos[0].id==='t-b'&&S.todos[0].title==='Neu geschrieben',S.todos);
  const h=normHabit({id:'h-x',name:'Lesen',created:addDays(T,-40)});S.habits.push(h);seite('habits');go(habitForm(h));q('#h-name').value='Zwei Seiten';S.habits=S.habits.filter(x=>x!==h);click('[data-a="hsave"]');ok('Habit ebenso, mit seinem alten Anlegedatum',H('h-x')?.name==='Zwei Seiten'&&H('h-x').created===addDays(T,-40),H('h-x'));S.habits=S.habits.filter(x=>x.id!=='h-x');
  const alt=clone(S.training);seite('training',{t:'dayed',id:'d1'});click('[data-a="blked"][data-i="0"]');q('[data-bk="note"]').value='Neu';q('[data-bk="note"]').dispatchEvent(new Event('input',{bubbles:true}));TDAY('d1').blocks.shift();click('[data-a="blksave"]');ok('Übung im Trainingstag ebenso',TDAY('d1').blocks.map(b=>b.id).join()==='b1,b2,b3'&&TDAY('d1').blocks[0].note==='Neu',TDAY('d1').blocks.map(b=>b.id));
  S.training=normTraining(clone(alt));seite('training',{t:'dayed',id:'d1'});click('[data-a="blked"][data-i="0"]');{const B=TDAY('d1').blocks;B.unshift(B.pop())}click('[data-a="blkdel"]');ok('anders sortiert: gelöscht wird die geöffnete Übung',TDAY('d1').blocks.map(b=>b.id).join()==='b3,b2',TDAY('d1').blocks.map(b=>b.id));S.training=normTraining(clone(alt))});

await step('Übung tauschen',async()=>{seite('training');ACT.wedit({dataset:{d:A,id:'st-1'}});click('[data-a="wswap"][data-i="0"]');click('#sheet [data-a="swapto"]');const e=UI.w.it[0].e;click('[data-a="wsave"]');const x=sessOf(A)[0].x[0];ok('gespeichertes Training: Sätze bleiben',e!=='dips'&&x.e===e&&JSON.stringify(x.s.map(s=>[s.k,s.r]))==='[[10,8],[12.5,7]]',sessOf(A)[0].x);
  seite('training');wStart('d1',T);click('[data-a="wset"][data-i="0"][data-j="0"]');click('[data-a="wswap"][data-i="0"]');click('#sheet [data-a="swapto"]');ok('im Training: andere Übung, neue Sätze',UI.w.it[0].e!=='dips'&&!UI.w.it[0].sets.some(s=>s.done));ok('mit Rückgängig',!!q('#toast [data-a="undo"]'));if(q('#toast [data-a="undo"]'))undo();ok('holt den abgehakten Satz zurück',UI.w.it[0].e==='dips'&&UI.w.it[0].sets[0].done===true,UI.w.it[0].e);
  const vor=JSON.stringify(TDAY('d1').blocks[0]);click('[data-a="wswap"][data-i="0"]');click('#swperm');click('#sheet [data-a="swapto"]');ok('dauerhaft getauscht',TDAY('d1').blocks[0].e===UI.w.it[0].e&&UI.w.it[0].e!=='dips');undo();ok('„Rückgängig“ holt auch den Plan zurück',JSON.stringify(TDAY('d1').blocks[0])===vor&&UI.w.it[0].sets[0].done===true,TDAY('d1').blocks[0]);wClear()});

await step('Übung entfernen, weitertrainieren, rückgängig',async()=>{seite('training');wStart('d1',T);click('[data-a="wmore"][data-i="0"]');click('#sheet [data-a="wdelex"]');click('[data-a="wset"][data-i="0"][data-j="0"]');undo();ok('Übung ist wieder da, der Haken bleibt',UI.w.it.map(x=>x.b).join()==='b1,b2,b3'&&UI.w.it[1].sets[0].done===true,UI.w.it.map(x=>[x.b,x.sets&&x.sets[0].done]));wClear()});

await step('Verkleinern und gleich weitertippen',async()=>{const m=document.documentElement.dataset.motion;document.documentElement.dataset.motion='an';seite('training');wStart('d1',T);click('[data-a="wset"][data-i="0"][data-j="0"]');wAb(0);await wait(60);click('[data-a="wfinish"]');await wait(500);ok('die Seite zum Beenden bleibt offen',UI.page?.t==='wdone',UI.page?.t);wClear();document.documentElement.dataset.motion=m;seite('heute')});

await step('Konto ohne Training, kaputter Link',async()=>{wStart('d1',T);const alt=S.training;S.training=null;let f='';try{wErinnern()}catch(e){f=e.message}ok('laufendes Training ohne Trainingsplan wirft keinen Fehler',!f,f);S.training=alt;wClear();
  const u=location.pathname;history.replaceState(null,'',u+'#%');f='';try{ok('kaputter Link zählt als keiner',parseLink()===null)}catch(e){f=e.message;ok('kaputter Link zählt als keiner',false,f)}history.replaceState(null,'',u)});

ok('no JS errors',__errors.length===0,__errors.slice(0,3));
const el=document.createElement('pre');el.id='results';el.textContent=R.join('\n');document.body.appendChild(el);
})();
