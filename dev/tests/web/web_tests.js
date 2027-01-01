(async function(){
const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i?' :: '+i:''));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const txt=s=>q(s)?.textContent||'',undo=()=>click('#toast [data-a="undo"]');
const click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw new Error('missing '+s);el.click()};
const typeIn=(s,v)=>{const el=q(s);if(!el)throw new Error('missing '+s);el.focus();el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.blur()};
const cloud=k=>__store.get('users/u1/data/'+k);
const setg=v=>{UI.page=null;UI.stack=[];render();if(UI.tab!=='heute')click('#tab-heute');click('[data-a="settings"]');if(v)click(`[data-a="spage"][data-v="${v}"]`)};
const step=async(name,fn)=>{try{await fn()}catch(e){R.push('FAIL '+name+' :: EXCEPTION '+e.message)}};
await wait(400);
const t=today(),y=addDays(t,-1),tm=addDays(t,1),mk=mkey(t);

await step('boot',async()=>{
  ok('sync cloud',SYNC==='cloud',SYNC);
  ok('migration dayStart 0',S.settings.dayStart===0);
  ok('habits from cloud',S.habits.length===2);
  ok('state is mutable (not frozen)',!Object.isFrozen(S.habits)&&!Object.isFrozen(S.habits[0]));
  ok('day entry mutable',!Object.isFrozen(dayGet(t)));
  ok('title Heute: greeting and date',/^(Guten Morgen|Guten Abend|Hallo)/.test(q('h1').textContent)&&q('.titlebar .sub').textContent===fmtMid(t),q('.titlebar').textContent);
  ok('no mood X button',!q('[data-a="moodhide"]'));
});
await step('mood',async()=>{
  click('[data-a="mood"][data-v="4"]');await wait(350);
  ok('mood 4 local',dayGet(t).mood===4);
  ok('mood 4 DOM',q('[data-a="mood"][data-v="4"]').classList.contains('on'));
  ok('mood 4 cloud',cloud(mk)?.days?.[t]?.mood===4);
  click('[data-a="mood"][data-v="2"]');await wait(350);
  ok('mood change to 2',dayGet(t).mood===2&&cloud(mk)?.days?.[t]?.mood===2);
});
await step('tagesaufgabe entfernt',async()=>{
  ok('no Tagesaufgabe section',!q('#f-task')&&!qa('#view h2').some(h=>h.textContent==='Tagesaufgabe'));
  ok('old task data kept',dayGet(y)?.task?.text==='Gestern-Aufgabe');
});
await step('rueckblick',async()=>{
  {const card=q('#moodcard');ok('mood, sentence and notes in one card at the end',card&&card.closest('.sec').querySelector('h2').textContent==='Dein Tag'&&!!card.querySelector('.hero svg')&&card.querySelectorAll('.mood button').length===5&&card.contains(q('#f-okay'))&&card.contains(q('#f-note'))&&qa('#moodcard').length===1);
   const secs=qa('#view > .blatt > .sec').map(x=>x.querySelector('h2')?.textContent).filter(Boolean);ok('order on Heute: Habits, Aufgaben, Tag',secs.indexOf('Habits')<secs.indexOf('Aufgaben')&&secs.indexOf('Aufgaben')<secs.indexOf('Dein Tag')&&secs[secs.length-1]==='Dein Tag'&&secs[0]==='Habits',secs.join(','))}
  ok('note field only after the sentence',q('#note-add').hidden);
  typeIn('#f-okay','Training war gut');await wait(400);ok('note field appears',!q('#note-add').hidden);
  {const w=q('.weekbar');ok('calendar bar: 7 days with ring, day ring',q('#view').firstElementChild===w&&w.querySelectorAll('.day .dc svg').length===7&&w.querySelector('.dring b').textContent===String(Math.round(dayScore(t)*100))&&w.querySelector('.day.sel').dataset.d===t,w&&w.textContent);
   ok('body is no scroll container (sticky headers on iPhone)',getComputedStyle(document.body).overflowX==='visible'&&getComputedStyle(document.documentElement).overflowX==='clip');
   ok('ring button jumps to the day card',(click('.dring'),true)&&!!q('#recap .hstats'))}
  ok('okay local+cloud',dayGet(t).okay==='Training war gut'&&cloud(mk)?.days?.[t]?.okay==='Training war gut');
});
await step('habit chips + toggle',async()=>{
  click('[data-a="lab"][data-h="h-beten"][data-i="1"]');await wait(50);
  click('[data-a="lab"][data-h="h-beten"][data-i="2"]');await wait(700);
  ok('beten 3 steps',hv(H('h-beten'),t)===3,JSON.stringify(hraw(H('h-beten'),t)));
  ok('beten cloud',(cloud(mk)?.days?.[t]?.h?.['h-beten']||[]).length===3);
  click('[data-a="lab"][data-h="h-beten"][data-i="0"]');await wait(300);
  ok('beten untoggle',hv(H('h-beten'),t)===2);
  click('[data-a="tog"][data-h="h-lesen"]');await wait(700);
  ok('lesen done',isDone(H('h-lesen'),t)&&cloud(mk)?.days?.[t]?.h?.['h-lesen']===1);
});
let newH;
await step('habit anlegen',async()=>{
  click('#tab-habits');click('[data-a="hnew"]');
  ok('form open',UI.page?.t==='hform'&&!!q('#h-name'));
  typeIn('#h-name','Training Test');
  for(const i of [1,3,5,6])click(`[data-a="hday"][data-i="${i}"]`);
  ok('days picked',JSON.stringify(UI.page.days)==='[0,2,4]',JSON.stringify(UI.page.days));
  ok('name survives rerender',q('#h-name').value==='Training Test');
  typeIn('#h-time','18:00');
  click('.ptopbar [data-a="hsave"]');await wait(400);
  newH=S.habits.find(x=>x.name==='Training Test');
  ok('habit created',!!newH);
  ok('habit days/time',newH&&JSON.stringify(newH.days)==='[0,2,4]'&&newH.time==='18:00');
  ok('habit in cloud',!!cloud('state').habits.find(x=>x.name==='Training Test'));
  ok('back to list',UI.page===null&&UI.tab==='habits');
  click('[data-a="hnew"]');click('[data-a="tpl"][data-i="1"]');click('.ptopbar [data-a="hsave"]');await wait(350);
  ok('template habit',!!S.habits.find(x=>x.name==='Quran lesen'));
  // validation
  click('[data-a="hnew"]');click('.ptopbar [data-a="hsave"]');
  ok('empty name blocked',UI.page?.t==='hform'&&!q('#toast').hidden);
  click('[data-a="back"]');
});
await step('habit bearbeiten',async()=>{
  click(`[data-a="heditq"][data-h="${newH.id}"]`);
  ok('edit form',UI.page?.id===newH.id&&q('#h-name').value==='Training Test');
  typeIn('#h-name','Training');click('.ptopbar [data-a="hsave"]');await wait(350);
  ok('renamed',H(newH.id).name==='Training'&&cloud('state').habits.find(x=>x.id===newH.id)?.name==='Training');
});
await step('archiv + undo, löschen + undo',async()=>{
  click(`[data-a="harchq"][data-h="${newH.id}"]`);await wait(700);
  ok('archived',H(newH.id).archived===true&&cloud('state').habits.find(x=>x.id===newH.id)?.archived===true);
  click('#toast [data-a="undo"]');await wait(300);
  ok('unarchived',H(newH.id).archived===false);
  const n=S.habits.length;
  click(`[data-a="hdelq"][data-h="${newH.id}"]`);await wait(700);
  ok('deleted',!H(newH.id)&&S.habits.length===n-1&&!cloud('state').habits.find(x=>x.id===newH.id));
  click('#toast [data-a="undo"]');await wait(700);
  ok('restored',!!H(newH.id)&&!!cloud('state').habits.find(x=>x.id===newH.id));
});
await step('habit detail + kalender',async()=>{
  click(`[data-a="hopen"][data-h="h-lesen"]`);
  ok('detail page',UI.page?.t==='habit'&&qa('[data-a="calday"]').length>0);
  if(y.slice(0,7)!==t.slice(0,7)){UI.calM=y.slice(0,7);render()} // am Monatsersten liegt gestern im anderen Monat
  click(`[data-a="calday"][data-h="h-lesen"][data-d="${y}"]`);await wait(350);
  ok('yesterday marked',isDone(H('h-lesen'),y));
  ok('streak 2',streak(H('h-lesen'))===2,String(streak(H('h-lesen'))));
  ok('future not tappable',!q(`[data-a="calday"][data-d="${tm}"]`));
  click('[data-a="back"]');ok('back',UI.page===null);
});
let todoId;
await step('aufgaben',async()=>{
  click('#tab-aufgaben');
  // schnell: tippen, Enter
  const quick=async v=>{const i=q('#f-quick');i.focus();i.value=v;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(30)};
  await quick('Brot kaufen');let a=S.todos.find(x=>x.title==='Brot kaufen');ok('quick add: no date by default',!!a&&a.due===null&&a.prio==='n'&&q('#f-quick').value==='');
  click('[data-a="qdue"][data-v="1"]');click('[data-a="qimp"]');await quick('Müll raus');a=S.todos.find(x=>x.title==='Müll raus');
  ok('quick add: Morgen + Wichtig',!!a&&a.due===tm&&a.prio==='h'&&UI.qa.imp===false&&UI.qa.due==='1');
  ok('groups by date, own cards with priority',qa('.gh').map(x=>x.firstChild.textContent).includes('Nächste 7 Tage')&&!!qa('.list .todo').find(r=>r.textContent.includes('Müll raus')).querySelector('.check.p-h'));
  {const O=S.todos.filter(x=>!x.done),ov=O.filter(x=>x.due&&x.due<t).length,du=O.filter(x=>x.due===t).length,dt=S.todos.filter(x=>x.done&&x.doneAt===t).length,sum=q('.day-line .sum').textContent,pn=k=>O.filter(x=>(x.prio||'n')===k).length;
   ok('overview: sentence and counts',q('.day-line .big').textContent===taskLine(ov+du,O.length)&&(!ov||sum.includes(ov+' überfällig'))&&(!(dt+ov+du)||sum.startsWith(`${dt} von ${dt+ov+du} erledigt`)&&!!q('.bow')),sum);
   ok('overview: words',taskLine(1,1)==='Noch eine Sache'&&taskLine(3,3)==='Noch drei Dinge'&&taskLine(14,14)==='Noch 14 Dinge'&&taskLine(0,2)==='Heute ist frei');
   ok('priority tiles count',qa('.prio b').map(b=>+b.textContent).join()===['h','n','l'].map(pn).join());
   click('.prio.p-h');ok('tile filters the list',UI.prio==='h'&&qa('.list .todo').length===pn('h')&&qa('.list .check').every(d=>d.classList.contains('p-h'))&&q('.prio.p-h').getAttribute('aria-pressed')==='true');
   await quick('Ohne Filter');ok('new task never hidden by the filter',UI.prio===''&&qa('.list .todo').some(r=>r.textContent.includes('Ohne Filter')));
   click('.prio.p-l');click('.prio.p-l');ok('tile again = all',!UI.prio);S.todos=S.todos.filter(x=>x.title!=='Ohne Filter');touch('state')}
  {const n=S.todos.length;await quick('   ');ok('empty quick add blocked',S.todos.length===n)}
  click('[data-a="qdue"][data-v="1"]');ok('chip again = no date',UI.qa.due==='');
  for(const n of ['Brot kaufen','Müll raus'])S.todos=S.todos.filter(x=>x.title!==n);touch('state');render();
  q('#f-quick').value='Reifen ab';click('[data-a="tnew"]');ok('form takes over the typed text',q('#t-title').value==='Reifen ab');
  typeIn('#t-title','Reifen abholen');click('[data-a="tdue"][data-v="0"]');
  ok('due set + title kept',UI.page.due===t&&q('#t-title').value==='Reifen abholen');
  typeIn('#t-time','17:30');ok('form: three priorities, normal first choice',qa('[data-a="tprio"]').length===3&&q('[data-a="tprio"].on').dataset.p==='n');click('[data-a="tprio"][data-p="h"]');
  ok('time kept after prio',q('#t-time').value==='17:30');
  click('.ptopbar [data-a="tsave"]');await wait(350);
  const x=S.todos.find(q=>q.title==='Reifen abholen');todoId=x&&x.id;
  ok('todo created',!!x&&x.due===t&&x.time==='17:30'&&x.prio==='h');
  ok('todo cloud',!!cloud('state').todos.find(q=>q.title==='Reifen abholen'));
  click(`[data-a="tdone"][data-id="${todoId}"]`);await wait(700);
  ok('todo done',S.todos.find(q=>q.id===todoId).done===true&&cloud('state').todos.find(q=>q.id===todoId).done===true);
  click(`[data-a="tdone"][data-id="t-old"]`);await wait(300);
  ok('old frozen todo tickable',S.todos.find(q=>q.id==='t-old').done===true);
  ACT.tdone({dataset:{id:'t-old'}});await wait(300);ok('old todo reopened',S.todos.find(q=>q.id==='t-old').done===false);
  click(`[data-a="tdelq"][data-id="t-old"]`);await wait(300);
  ok('todo deleted',!S.todos.find(q=>q.id==='t-old'));
  click('#toast [data-a="undo"]');await wait(300);ok('todo restored',!!S.todos.find(q=>q.id==='t-old'));
  click(`[data-a="tedit"][data-id="t-old"]`);typeIn('#t-title','Alte Aufgabe neu');click('.ptopbar [data-a="tsave"]');await wait(300);
  ok('todo edited',S.todos.find(q=>q.id==='t-old').title==='Alte Aufgabe neu');
});
await step('zukunft',async()=>{
  click('#tab-heute');ACT.sel({dataset:{d:tm}});render(); // tomorrow may be in next week's strip (Sunday)
  ok('tomorrow selected',curSel()===tm&&q('h1').textContent==='Morgen');
  ok('future note',!!q('.futnote'));
  ok('no mood in future',!q('[data-a="mood"]'));
  ok('habit controls disabled',qa('.hrow button:not(.hname)').every(b=>b.disabled));
  ACT.tog({dataset:{h:'h-lesen',d:tm}});await wait(200);
  ok('future tick blocked',!isDone(H('h-lesen'),tm));
  {const i=q('#f-quick');i.focus();i.value='Arzt anrufen';click('[data-a="qtodo"]');await wait(300)}
  ok('quick add on tomorrow lands on tomorrow',curSel()===tm&&S.todos.find(x=>x.title==='Arzt anrufen')?.due===tm);
  const row=qa('.todo').find(r=>r.textContent.includes('Arzt anrufen'));
  ok('future todo shown, check disabled',!!row&&row.querySelector('[data-a="tdone"]').disabled);
  weekSlide(1,null);ok('week forward',curSel()===addDays(tm,7));
  weekSlide(1,null);ok('two weeks forward',curSel()===addDays(tm,14));
  click('.titlebar .txtbtn[data-a="sel"]');ok('back to today',curSel()===t&&UI.sel===null&&!q('.titlebar .txtbtn[data-a="sel"]'));
});
await step('vergangenheit',async()=>{
  weekSlide(-1,null);ok('week back',curSel()===addDays(t,-7));
  ACT.sel({dataset:{d:y}});
  ok('yesterday shows its sentence',q('#f-okay').value==='War okay'&&q('h1').textContent==='Gestern');
  click(`[data-a="mood"][data-v="5"]`);await wait(300);
  ok('past mood set',dayGet(y).mood===5&&cloud(mkey(y))?.days?.[y]?.mood===5);
  ok('past task text kept',dayGet(y).task.text==='Gestern-Aufgabe');
  ACT.sel({dataset:{d:t}});
});
await step('tagesablauf + plan',async()=>{
  const dn=DN[wd(t)];setg();ok('Tagesplan only offered when one exists',!q('[data-v="splan"]'));go({t:'splan'});
  typeIn('#f-plan',`${dn}: 06:00 Fajr in der Moschee; 21:00 Lesen\n${DN[(wd(t)+1)%7]}\n- 16:30 Unterricht`);
  click('[data-a="planapply"]');await wait(300);
  ok('plan parsed',(S.plan.days[wd(t)]||[]).length===2&&(S.plan.days[(wd(t)+1)%7]||[]).length===1);
  ok('plan cloud',(cloud('state').plan.days[wd(t)]||[]).length===2);
  UI.page=null;UI.stack=[];click('#tab-heute');const items=qa('.tl-item');
  ok('Tagesplan on Heute, sorted by time',items.map(i=>i.querySelector('.t').textContent).join(',')==='06:00,21:00',items.map(i=>i.querySelector('.t').textContent).join(','));
  click('.tl-item [data-a="ptick"][data-i="0"]');await wait(700);
  ok('plan tick',(dayGet(t).p||[]).includes(0)&&(cloud(mk).days[t].p||[]).includes(0));
  setg();ok('Tagesplan listed in settings',q('[data-v="splan"]')?.textContent.includes('3 Einträge'));click('[data-a="back"]');
  H(newH.id).days=[wd(t)];touch('state');render();
  ok('timed habit shows its time in the row',qa('.hrow').some(i=>i.textContent.includes('Training')&&i.textContent.includes('18:00')));
});
await step('wochentage-logik',async()=>{
  const x=H(newH.id);x.days=[(wd(t)+1)%7];x.created=addDays(t,-30);
  ok('not scheduled today',!active(t).includes(x)&&active(tm).includes(x));
  const prev=addDays(tm,-7);dayEnsure(prev).h??={};dayEnsure(prev).h[x.id]=1;
  ok('streak skips off days',streak(x)===1,String(streak(x)));
});
await step('statistik',async()=>{
  click('#tab-habits');
  ok('7 bars',qa('.bcol').length===7);
  ok('calendar days',qa('.mcell[data-a="openday"]').length>=28);
  const bar=qa('.bcol').find(b=>b.dataset.d===t);ok('today bar has height',parseFloat(bar.querySelector('i').style.height)>0);
  click('[data-a="statw"][data-dir="-1"]');ok('week back in stats',UI.statW===addDays(weekStart(t),-7));
  click('[data-a="statw"][data-dir="1"]');
  ok('no empty future weeks/months',q('[data-a="statw"][data-dir="1"]').disabled&&q('[data-a="statm"][data-dir="1"]').disabled);
  click('[data-a="statm"][data-dir="-1"]');ok('last month',UI.statM<t.slice(0,7));click('[data-a="statm"][data-dir="1"]');
  if(!q(`.bcol[data-a="openday"][data-d="${y}"], .mcell[data-a="openday"][data-d="${y}"]`))click('[data-a="statm"][data-dir="-1"]'); // am Monatsersten liegt gestern im letzten Monat
  click(`.bcol[data-a="openday"][data-d="${y}"], .mcell[data-a="openday"][data-d="${y}"]`);
  ok('calendar opens day',UI.tab==='heute'&&curSel()===y&&q('#f-okay').value==='War okay');
  click(`[data-a="sel"][data-d="${t}"]`);
});
await step('anderes gerät',async()=>{
  await wait(900);ok('idle before remote',pendingKeys().length===0,pendingKeys().join(','));
  const st=JSON.parse(JSON.stringify(cloud('state')));st.todos.push({id:'t-remote',title:'Vom iPad',prio:'l',due:null,done:false});
  __store.set('users/u1/data/state',st);__emit({fromCache:false,hasPendingWrites:false});await wait(100);
  ok('remote change applied',!!S.todos.find(x=>x.id==='t-remote'));
  click('#tab-aufgaben');click('[data-a="tdone"][data-id="t-remote"]');await wait(700);
  ok('remote todo tickable',S.todos.find(x=>x.id==='t-remote').done===true&&cloud('state').todos.find(x=>x.id==='t-remote').done===true);
});
await step('swipe',async()=>{
  click('#tab-habits');const row=q('.swipe'),front=row.querySelector('.swipe-front');const r=front.getBoundingClientRect(),yy=r.top+r.height/2;
  const pe=(type,x)=>front.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:7,clientX:x,clientY:yy,pointerType:'touch'}));
  pe('pointerdown',r.right-20);pe('pointermove',r.right-60);pe('pointermove',r.right-200);pe('pointerup',r.right-200);
  ok('swipe opens actions',row.classList.contains('open'));
  await wait(350);document.querySelector('h1').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:8,clientX:10,clientY:10}));
  ok('tap outside closes',!row.classList.contains('open'));
  await wait(300);
  pe('pointerdown',r.right-20);pe('pointermove',r.right-200);pe('pointerup',r.right-200);
  front.firstElementChild.click();await wait(10);ok('click right after swipe swallowed',UI.page===null&&row.classList.contains('open'));
  await wait(350);
  click(row.querySelector('[data-a="heditq"]'));ok('swipe action edit opens form',UI.page?.t==='hform');click('[data-a="back"]');
  // tap on card (no swipe) opens detail
  await wait(350);click(q('.hcard'));ok('tap card opens detail',UI.page?.t==='habit');click('[data-a="back"]');
});
await step('Leiste unten: Reihenfolge',async()=>{
  const zieh=async(von,nach,halt)=>{const R=qa('#tabsl .hsrow'),g=R[von].querySelector('.hgrip'),r=g.getBoundingClientRect(),st=R[1].getBoundingClientRect().top-R[0].getBoundingClientRect().top,x=r.left+20,y=r.top+20,pe=(t,yy,el)=>(el||document).dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:9,clientX:x,clientY:yy,pointerType:'touch'}));
    pe('pointerdown',y,g);pe('pointermove',y+st*(nach-von)*.5);pe('pointermove',y+st*(nach-von));if(halt)halt();pe('pointerup',y+st*(nach-von));await wait(50)},leiste=()=>qa('#tabbar .tab').map(x=>x.dataset.t).join(),liste=()=>qa('#tabsl .hsrow').map(x=>x.dataset.t).join();
  setg();ok('row in the settings',/Reihenfolge der Reiter/.test(q('[data-v="sleiste"]').textContent)&&getComputedStyle(q('#tabbar')).display==='none');click('[data-v="sleiste"]');
  ok('list = bar, bar stays visible',liste()==='heute,habits,training,aufgaben'&&leiste()===liste()&&getComputedStyle(q('#tabbar')).display==='grid');ok('standard: nothing to reset',!q('[data-a="tabstd"]')&&!S.settings.tabs);
  await zieh(3,1,()=>{const row=q('#tabsl .drag');renderIdle();ok('sync does not interrupt dragging',!!row&&row.isConnected&&pendingRender)});ok('dragged: list and bar follow',liste()==='heute,aufgaben,habits,training'&&leiste()===liste(),leiste());
  await wait(500);ok('order in the account',cloud('state').settings.tabs.join()==='heute,aufgaben,habits,training');ok('order survives loading',normalize(clone(S)).settings.tabs.join()===S.settings.tabs.join());
  click('#tab-aufgaben');ok('moved tab works and is marked',UI.tab==='aufgaben'&&!UI.page&&q('#tab-aufgaben').classList.contains('on')&&qa('.tab.on').length===1);
  await zieh2();async function zieh2(){setg('sleiste');await zieh(0,0);ok('dropped at the same place: nothing changes',liste()==='heute,aufgaben,habits,training')}
  const nt=v=>{const k=S.settings.tabs;S.settings.tabs=normalize({settings:{v2:true,tabs:v}}).settings.tabs;const r=tabOrder().join();S.settings.tabs=k;return r};
  ok('broken values: every tab exactly once',nt(['aufgaben','aufgaben','quatsch','<b>',null,5])==='aufgaben,heute,habits,training'&&nt('x')==='heute,habits,training,aufgaben'&&nt([])==='heute,habits,training,aufgaben'&&nt({a:1})==='heute,habits,training,aufgaben');
  ok('no tab of Ernährung while it is off',nt(['essen','training'])==='training,heute,habits,aufgaben');
  click('[data-a="tabstd"]');await wait(500);ok('reset to standard',leiste()==='heute,habits,training,aufgaben'&&!q('[data-a="tabstd"]')&&!('tabs' in cloud('state').settings));
});
await step('einstellungen',async()=>{
  setg();ok('settings reachable from Heute',UI.page?.t==='mehr'&&q('.ptopbar h2').textContent==='Einstellungen');
  ok('4 tabs, no Mehr tab',qa('.tab').map(x=>x.dataset.t).join()==='heute,habits,training,aufgaben');
  click('[data-a="ds"][data-dir="1"]');await wait(250);ok('daystart 1',S.settings.dayStart===1);
  click('[data-a="ds"][data-dir="-1"]');ok('daystart 0',S.settings.dayStart===0);
  setg('skonto');click('[data-a="copy"]');await wait(200);ok('backup action ok',!!q('#f-bk')&&q('#f-bk').value.includes('"app":"sabrly"'));
  // Mitteilungen
  setg('snotif');ok('notifications: setup hint while nothing ran yet',q('.nudge').dataset.st==='neu'&&qa('.steps li').length===4&&['sync','WhatsApp','Beim Ausführen öffnen'].every(x=>q('.steps').textContent.includes(x)));
  typeIn('#n-at','21:30');await wait(400);ok('nudge time saved',S.settings.nudge.at===1290&&cloud('state').settings.nudge.at===1290);
  render();ok('nudge time shown again',q('#n-at').value==='21:30');
  click('[data-a="nudge"]');await wait(300);ok('nudge off saved, time hidden',S.settings.nudge.on===false&&cloud('state').settings.nudge.on===false&&!q('#n-at'));click('[data-a="nudge"]');
  const st=(h,u)=>{__store.set('users/u1/data/notif',{at:new Date(NOW()-h*3600e3).toISOString(),until:u?new Date(NOW()+u*3600e3).toISOString():'',n:40});__emit({fromCache:false,hasPendingWrites:false})};
  st(2,72);await wait(60);render();ok('status from Scriptable: running',q('.nudge').dataset.st==='ok'&&q('.nudge').textContent.includes('vor 2 h')&&q('.nudge').textContent.includes('Geplant bis'),q('.nudge').textContent);
  st(80,0);await wait(60);render();ok('status old → warning',q('.nudge').dataset.st==='alt'&&q('.nudge').textContent.includes('Seit 3 Tagen'),q('.nudge').textContent);
  UI.page=null;UI.stack=[];click('#tab-heute');ok('warning dot on Heute',!!q('.avatar .dot'));
  st(1,48);await wait(60);render();ok('dot gone after a new run',!q('.avatar .dot'));
  ok('status is never written back',!__writes.some(w=>JSON.stringify(w).includes('data/notif')));
});
await step('v5 neu',async()=>{
  click('#tab-heute');const t=today(),mk=mkey(t);
  // mood toggle off
  const cur=dayGet(t).mood;click(`[data-a="mood"][data-v="${cur}"]`);await wait(700);
  ok('mood deselect',!dayGet(t).mood&&!cloud(mk).days[t].mood);
  click('[data-a="mood"][data-v="3"]');await wait(300);ok('mood reselect',dayGet(t).mood===3);
  // notes
  const ni=q('#f-note');ok('notes field exists',!!ni);
  ni.focus();ni.value='Erster Punkt';ni.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  ok('note added via enter, field cleared, still focused',q('#f-note').value===''&&document.activeElement===q('#f-note')&&qa('#nlist li').length===1);
  ni.value='Zweiter Punkt';ni.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(700);
  ok('two notes local+cloud',(dayGet(t).n||[]).length===2&&(cloud(mk).days[t].n||[]).length===2);
  render();ok('notes persist after render',qa('#nlist li').length===2&&q('#nlist').textContent.includes('Zweiter Punkt'));
  const nid=dayGet(t).n[0].id;click(`[data-a="ndel"][data-id="${nid}"]`);await wait(700);
  ok('note deleted',(dayGet(t).n||[]).length===1&&cloud(mk).days[t].n.length===1);
  click('#toast [data-a="undo"]');await wait(700);ok('note restored',(dayGet(t).n||[]).length===2&&dayGet(t).n[0].id===nid);
  ACT.sel({dataset:{d:tm}});ok('no diary for a day that has not happened',!q('#f-note')&&!q('#f-okay'));ACT.sel({dataset:{d:t}});
  // custom emoji
  click('#tab-habits');click('[data-a="hnew"]');typeIn('#h-name','Eigenes Emoji');
  const ei=q('#h-emo');ei.focus();ei.value='🦁';ei.dispatchEvent(new Event('input',{bubbles:true}));
  ok('custom emoji set',UI.page.emoji==='🦁'&&q('#emo-prev').textContent==='🦁');
  ei.value='🦁🐺';ei.dispatchEvent(new Event('input',{bubbles:true}));ok('last emoji wins',UI.page.emoji==='🐺'&&ei.value==='🐺');
  ei.value='👨‍👩‍👧';ei.dispatchEvent(new Event('input',{bubbles:true}));ok('zwj emoji kept whole',UI.page.emoji==='👨‍👩‍👧',UI.page.emoji);
  click('[data-a="freq"][data-v="weekly"]');ok('emoji survives rerender',UI.page.emoji==='👨‍👩‍👧'&&q('#emo-prev').textContent==='👨‍👩‍👧');
  click('.ptopbar [data-a="hsave"]');await wait(400);
  ok('habit with custom emoji saved',S.habits.find(x=>x.name==='Eigenes Emoji')?.emoji==='👨‍👩‍👧');
  // names
  setg();typeIn('#s-name','Zeynel');await wait(500);
  ok('name saved',S.settings.userName==='Zeynel'&&cloud('state').settings.userName==='Zeynel');
  click('[data-a="back"]');ok('initial on Heute',q('.avatar').textContent==='Z');
  // toast duration
  const t0=Date.now();toast('x',()=>{});await wait(3300);ok('undo toast hides after ~3s',q('#toast').hidden);
});
await step('v6 neu',async()=>{
  click('#tab-heute');const cs=el=>parseFloat(getComputedStyle(el).fontSize);
  ok('all inputs >=16px (no zoom)',qa('#view input').length>=3&&qa('#view input').every(i=>cs(i)>=16),qa('#view input').map(cs).join(','));
  ok('habit names readable',cs(q('.hrow .hname'))>=16,String(cs(q('.hrow .hname'))));
  ok('tap targets at least 40 px high',(()=>{const hit=(el)=>{const b=el.getBoundingClientRect(),e=getComputedStyle(el,'::before'),x=e.content!=='none'&&e.position==='absolute'?-parseFloat(e.top)*2:0;return b.height+Math.max(0,x||0)};const bad=qa('#view .circle,#view .chip,#view .check,#view .mood button,#view .hrow .hname,#view .todo .tt,#view .plus').filter(b=>hit(b)<36);return !bad.length||(ok('zu klein',false,bad.map(b=>b.className+hit(b)).join()),false)})());
  ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollWidth+'/'+innerWidth);
  let n=0;const orig=window.haptic;window.haptic=()=>{n++};
  click('[data-a="mood"][data-v="2"]');click(`[data-a="tog"][data-h="h-lesen"]`);await wait(50);
  ok('haptic fires on taps',n>=2,String(n));window.haptic=orig;
  haptic();ok('haptic runs without error',__errors.length===0);
});
await step('v7 sätze & situationen',async()=>{
  click('#tab-heute');const t=today();
  ok('no quote without entries',S.quotes.length===0&&!q('.quote'));
  // liegen geblieben steht direkt am Habit, kein eigener Kasten
  ok('missed habits marked in their own card, no extra box',!q('#view .nudge')&&qa('.hrow .miss').length>0&&qa('.hrow').every(r=>!!r.querySelector('.miss')===(r.classList.contains('m1')||r.classList.contains('m2'))));
  setg('squote');
  click('[data-a="qsug"][data-i="1"]');await wait(500);
  ok('suggestion added',S.quotes.length===1&&S.quotes[0].t==='Allah ist der beste Planer.'&&cloud('state').quotes.length===1);
  ok('suggestion gone from list',!q('[data-a="qsug"][data-i="1"]'));
  typeIn('#q-text','Erst die Gebete, dann der Rest.');click('[data-a="qadd"]');await wait(300);
  ok('own satz added',S.quotes.some(x=>x.t==='Erst die Gebete, dann der Rest.'&&x.type==='satz'));
  click('[data-a="qtype"][data-v="vers"]');ok('vers mode shows source',!!q('#q-src'));
  typeIn('#q-text','Wahrlich, mit der Erschwernis kommt Erleichterung.');typeIn('#q-src','Sure 94:6');
  click('[data-a="qtype"][data-v="vers"]');ok('draft survives rerender',q('#q-text').value.startsWith('Wahrlich')&&q('#q-src').value==='Sure 94:6');
  const qt=q('#q-text');qt.focus();qt.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(400);
  const v=S.quotes.find(x=>x.type==='vers');ok('vers added via enter with source',!!v&&v.src==='Sure 94:6'&&cloud('state').quotes.length===3);
  ok('empty add blocked',(()=>{const n=S.quotes.length;ACT.qadd();return S.quotes.length===n})());
  // Heute shows quote
  UI.page=null;UI.stack=[];click('#tab-heute');const qb=q('.quote');ok('quote shown on Heute',!!qb&&S.quotes.some(x=>qb.textContent.includes(x.t)));
  const first=qb.querySelector('.qt').textContent;click('.quote');const second=q('.quote .qt').textContent;
  ok('tap shows next',first!==second);click('.quote');click('.quote');ok('cycles back',q('.quote .qt').textContent===first);
  ok('vers shows its source, a Satz none',(()=>{for(let i=0;i<S.quotes.length;i++){const x=S.quotes.find(x=>x.t===q('.quote .qt').textContent);if((q('.quote .qs')?.textContent||'')!==(x.src||''))return false;click('.quote')}return true})());
  ok('same quote for same day',pickQuote('2026-12-01')===pickQuote('2026-12-01'));
  // delete + undo
  setg('squote');const did=S.quotes[0].id;click(`[data-a="qdel"][data-id="${did}"]`);await wait(500);
  ok('quote deleted',!S.quotes.find(x=>x.id===did)&&!cloud('state').quotes.find(x=>x.id===did));
  click('#toast [data-a="undo"]');await wait(500);ok('quote restored',!!S.quotes.find(x=>x.id===did));
  // ein Schalter blendet Sätze und Verse überall aus, gespeichert bleiben sie
  UI.page={t:'mehr'};render();const sqz=()=>q('[data-v="squote"] .sv').textContent;ok('Einstellungen zeigen die Zahl der Sprüche',sqz()===String(S.quotes.length));
  setg('squote');const sch=()=>q('[data-a="qan"]');ok('Schalter ist von Anfang an an',!!sch()&&sch().getAttribute('aria-checked')==='true'&&!('qaus' in S.settings));
  const vorher=JSON.stringify(S.quotes);sch().click();await wait(400);
  ok('Schalter aus: im Konto, die Liste bleibt',sch().getAttribute('aria-checked')==='false'&&cloud('state').settings.qaus===true&&JSON.stringify(cloud('state').quotes)===vorher&&qa('.qlist li').length===S.quotes.length);
  UI.page={t:'mehr'};render();ok('Einstellungen zeigen „Aus“',sqz()==='Aus');
  UI.page=null;UI.stack=[];click('#tab-heute');ok('Heute ohne Spruch',!q('.quote')&&pickQuote(t)===null);
  ok('Auszug für die Widgets ohne Spruch, mit Kennzeichen',(()=>{const o=JSON.parse(wAuszug());return !Object.keys(o.q).length&&o.qa===1})());
  ok('eine andere Fassung lässt den Schalter stehen',normalize(cloud('state')).settings.qaus===true&&!('qaus' in normalize({settings:{qaus:0}}).settings));
  setg('squote');sch().click();await wait(400);ok('wieder an: wie vorher',!('qaus' in cloud('state').settings)&&!!pickQuote(t)&&!('qa' in JSON.parse(wAuszug())));
  // liegen geblieben: der Hinweis zählt weiter und verschwindet erst nach dem Abhaken
  UI.page=null;UI.stack=[];click('#tab-heute');
  const keep=clone(S.habits),lk=clone(LOGS),X=normHabit({id:'h-x',name:'Dehnen',freq:'daily',target:1,created:addDays(t,-60)});
  const ms=()=>q('.hrow .miss');
  for(const n of [1,2,3,4,10,40]){S.habits=[X];LOGS={};const e=dayEnsure(addDays(t,-n-1));e.h={'h-x':1};render();
    ok('day '+(n+1)+' without the habit is shown',!!ms()&&+ms().dataset.n===n&&ms().textContent===(n===1?'gestern ausgelassen':`seit ${n} Tagen offen`)&&ms().closest('.hrow').classList.contains(n===1?'m1':'m2'),ms()&&ms().textContent)}
  click('.hrow [data-a="tog"]');ok('tick → mark gone',isDone(X,t)&&!ms());
  {const w=wd(t);S.habits=[normHabit({id:'h-x',name:'Dehnen',freq:'daily',target:1,created:addDays(t,-60),days:[w]})];LOGS={};const e=dayEnsure(addDays(t,-21));e.h={'h-x':1};render();ok('habit once a week: counts its days, not calendar days',ms()&&ms().dataset.n==='2'&&ms().textContent==='zuletzt 2× ausgelassen',ms()&&ms().textContent)}
  {const left=7-wd(t);S.habits=[normHabit({id:'h-x',name:'Dehnen',freq:'weekly',target:left,created:addDays(t,-60)})];LOGS={};render();ok('week getting tight: target only reachable with every remaining day',left<2||(ms()&&ms().textContent===`0 von ${left}, noch ${left}× bis Sonntag`),ms()&&ms().textContent);
   if(wd(t)<6){S.habits=[normHabit({id:'h-x',name:'Dehnen',freq:'weekly',target:1,created:addDays(t,-60)})];render();ok('week with room: no mark',!ms())}}
  S.habits=keep;LOGS=lk;render();
  // all done → done or best (green)
  for(const x of active(t))if(x.freq==='daily'){const e=dayEnsure(t);e.h??={};e.h[x.id]=fullVal(x);touch(mkey(t))}render();
  const g=q('.cheer');ok('all done → praise in the hero card',!!g&&g.dataset.sit==='done'&&g.textContent.includes('Alles geschafft')&&g.closest('#recap')&&!q('.miss')&&q('.pill.ok')?.textContent==='erledigt',g&&g.textContent);
  // force best streak: 4-day streak on a fresh habit
  const hb=normHabit({id:'h-bs',name:'Serie',freq:'daily',target:1,created:addDays(t,-3)});S.habits.push(hb);for(let i=0;i<4;i++){const e=dayEnsure(addDays(t,-i));e.h??={};e.h['h-bs']=1;touch(mkey(addDays(t,-i)))}touch('state');render();
  {const row=qa('.hrow').find(r=>r.textContent.includes('Serie'));ok('best streak in the habit card',/4 Tage, Bestserie/.test(row.textContent),row.textContent)}
  S.habits=S.habits.filter(x=>x.id!=='h-bs');touch('state');render();
  ok('one praise line',qa('.cheer').length===1);
  const cs=el=>parseFloat(getComputedStyle(el).fontSize);
  ok('all inputs >=16px in every settings page',['mehr','sgebet','snotif','squote','splan','skonto'].every(p=>{UI.page={t:p};render();return qa('#view input,#view textarea,#view select').every(i=>cs(i)>=16)}));UI.page=null;render();
});
await step('altes Tageswerk-Backup',async()=>{
  setg('skonto');click('[data-a="impopen"]');
  const old={app:'tageswerk',v:3,state:{...clone(S),todos:[...clone(S.todos),{id:'t-imp',title:'Aus altem Backup',prio:'n',due:null,done:false}]},logs:clone(LOGS)};
  q('#f-imp').value=JSON.stringify(old);click('[data-a="impdo"]');click('[data-a="impdo"]');await wait(600);
  ok('old Tageswerk backup imports',S.todos.some(x=>x.id==='t-imp')&&cloud('state').todos.some(x=>x.id==='t-imp'));
  q('#f-imp')&&(q('#f-imp').value='{"app":"andere","state":{}}');
});

await step('gebet',async()=>{
  const at=(h,m,off=0)=>()=>pnAt(addDays(t,off),h*60+m);
  // Beten-Habit mit 5 Teilen, Testzeiten für gestern, heute, morgen
  let x=S.habits.find(h=>h.labels&&h.labels.length===5);
  if(!x){x={id:'h-bet',name:'Beten',emoji:'🤲',freq:'daily',target:5,labels:['Fajr','Dhuhr','Asr','Maghrib','Isha'],days:[0,1,2,3,4,5,6],time:'',created:addDays(t,-5),archived:false,order:-1};S.habits.unshift(x);touch('state')}
  const T0='050007001200143017001830';
  PT[99999]={id:99999,name:'Teststadt',days:{[addDays(t,-1)]:T0,[t]:T0,[addDays(t,1)]:'050107011200142917001829'}};
  const P=PS();P.on=true;P.since=addDays(t,-2);P.city={id:99999,name:'Teststadt'};P.travel=null;P.buf=30;touch('state');
  for(const d of [addDays(t,-1),t,addDays(t,1)]){const e=dayEnsure(d);if(e.h)delete e.h[x.id];delete e.pt;delete e.pe;delete e.pz;delete e.pc;touch(mkey(d))}
  if(!scheduled(x,t)||x.created>addDays(t,-1)){x.days=[0,1,2,3,4,5,6];x.created=addDays(t,-5);touch('state')}
  // Kurven
  const z=pzParse(T0+'|0501');
  ok('pz parse',z.F===300&&z.S===420&&z.D===720&&z.A===870&&z.M===1020&&z.I===1110&&z.F2===1741,JSON.stringify(z));
  const sc=(i,m)=>pScore(z,i,m,30);
  ok('Fajr: start 50, best window 100, last 10 min down to 20, after 10',sc(0,299)===null&&sc(0,300)===50&&sc(0,340)===75&&sc(0,380)===100&&sc(0,409)===100&&sc(0,415)===60&&sc(0,420)===10,[sc(0,300),sc(0,340),sc(0,380),sc(0,415),sc(0,420)].join());
  ok('Dhuhr 100 → 20, then 10',sc(1,719)===null&&sc(1,720)===100&&sc(1,795)===60&&sc(1,869)===21&&sc(1,870)===10);
  ok('Asr ends 30 min before Maghrib',sc(2,870)===100&&sc(2,930)===60&&sc(2,989)===21&&sc(2,990)===10&&sc(2,1030)===10);
  ok('Maghrib 100 → 20',sc(3,1020)===100&&sc(3,1065)===60&&sc(3,1110)===10);
  ok('Isha → 20 at midnight, 20 until last third, then 10',sc(4,1110)===100&&sc(4,1380)===20&&sc(4,1400)===20&&sc(4,1500)===20&&sc(4,1501)===10&&sc(4,1745)===10,[sc(4,1380),sc(4,1500),sc(4,1501)].join());
  // gesperrt vor Beginn
  window.__now=at(4,0);click('#tab-heute');render();
  const chip=i=>q(`.chip[data-h="${x.id}"][data-d="${t}"][data-i="${i}"]`);
  ok('chips locked before start',chip(0).disabled&&chip(0).classList.contains('plock')&&chip(4).disabled,chip(0)&&chip(0).outerHTML.slice(0,140));
  const HD=()=>q('.pray-h .l b').textContent+'|'+q('.pray-h .l span').textContent+'|'+q('.pray-h .r').textContent;
  const ringOf=c=>{const r=c.querySelectorAll('.pr circle')[1];return r?Math.round((1-r.getAttribute('stroke-dashoffset')/r.getAttribute('stroke-dasharray'))*100):null};
  ok('prayer has its own card, not a second row',qa('#pray').length===1&&!q(`.hrow [data-h="${x.id}"]`)&&!!q('#pray svg.arc'));
  ok('card before Fajr',HD()==='Fajr|Beginnt um 05:00|in1:00 h',HD());
  ACT.lab(chip(0));ok('locked tick blocked',!labelsOf(hraw(x,t)).includes(0)&&q('#toast').textContent.includes('beginnt um 05:00'));
  // abhaken mit Uhrzeit
  window.__now=at(5,40);render();
  ok('card: best time',HD()==='Fajr|Sonnenaufgang 07:00|beste Zeit ab06:20',HD());
  click(chip(0));await wait(800);
  ok('Fajr ticked with time',labelsOf(hraw(x,t)).includes(0)&&dayGet(t).pt[0]===340&&dayGet(t).pz===T0+'|0501'&&dayGet(t).pc===99999,JSON.stringify(dayGet(t)));
  ok('time saved to cloud',cloud(mk).days[t].pt[0]===340&&cloud(mk).days[t].pz===T0+'|0501');
  ok('chip score ring 75',ringOf(chip(0))===75,String(ringOf(chip(0))));
  ok('rose: one golden field per prayer + punctuality',qa('.rose .p:not(.on)').length===5&&qa('.rose .p.on').length===1&&q('.hstats [data-a="gstat"]').textContent==='Gebet75 % pünktlich1/5',q('.hstats [data-a="gstat"]').textContent);
  window.__now=at(13,0);render();
  ok('card: Dhuhr countdown',HD()==='Dhuhr|Bis 14:30|noch1:30 h',HD());
  ok('avg ignores running prayer',Math.round(prayerDay(t).avg*100)===75);
  window.__now=at(15,0);render();
  ok('missed Dhuhr counts 0, chip marked',Math.round(prayerDay(t).avg*100)===38&&chip(1).classList.contains('pmiss'),String(prayerDay(t).avg));
  click(chip(1));await wait(300);ok('late Dhuhr = 10',dayGet(t).pt[1]===900&&prayerDay(t).items[1].sc===10);
  const rm=async i=>{click(chip(i));click('#sheet [data-a="premove"]');await wait(300)};
  click(chip(1));await wait(100);ok('tap on a ticked prayer only opens a sheet',labelsOf(hraw(x,t)).includes(1)&&dayGet(t).pt[1]===900&&q('#sheet h3')?.textContent==='Dhuhr'&&q('#sheet .pshv b').textContent==='10%'&&q('#sheet').textContent.includes('um 15:00 gebetet'),q('#sheet').textContent);
  click('#sheet [data-a="ptedit"]');ok('sheet leads to time and mosque',UI.page?.t==='ptime'&&UI.page.i===1&&!q('#sheet h3'));click('[data-a="back"]');
  await rm(1);ok('removing on purpose clears tick and time',!labelsOf(hraw(x,t)).includes(1)&&!(dayGet(t).pt&&1 in dayGet(t).pt)&&!q('#sheet h3'));
  // Uhrzeit ändern (lange drücken)
  const c1=chip(1);c1.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5}));await wait(650);
  ok('long press opens time page',UI.page&&UI.page.t==='ptime'&&UI.page.i===1,JSON.stringify(UI.page));
  c1.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));c1.click();ok('click after long press swallowed',UI.page&&UI.page.t==='ptime');await wait(450);
  typeIn('#pt-time','12:10');ok('preview',q('#pt-prev').textContent==='95 %',q('#pt-prev').textContent);
  typeIn('#pt-time','11:50');click('[data-a="ptsave"]');ok('before start refused',UI.page&&UI.page.t==='ptime'&&q('#toast').textContent.includes('beginnt erst'));
  typeIn('#pt-time','16:00');click('[data-a="ptsave"]');ok('future refused',UI.page&&q('#toast').textContent.includes('Zukunft'));
  typeIn('#pt-time','12:10');click('[data-a="ptsave"]');await wait(800);
  ok('edited time saved + marked',!UI.page&&dayGet(t).pt[1]===730&&dayGet(t).pe[1]===true&&labelsOf(hraw(x,t)).includes(1)&&cloud(mk).days[t].pe[1]===true);
  ok('edit mark on chip',!!chip(1).querySelector('.pe'));
  window.__now=at(15,20);await rm(1);ok('removing clears edit mark',!(dayGet(t).pe&&dayGet(t).pe[1]));
  click('#toast [data-a="undo"]');await wait(800);ok('undo brings back tick, time and mark exactly',labelsOf(hraw(x,t)).join()==='0,1'&&dayGet(t).pt[1]===730&&dayGet(t).pe[1]===true&&cloud(mk).days[t].pt[1]===730,JSON.stringify(dayGet(t)));
  await rm(0);click('#toast [data-a="undo"]');await wait(300);ok('undo sets no edit mark of its own',dayGet(t).pt[0]===340&&!(dayGet(t).pe&&dayGet(t).pe[0])&&!chip(0).querySelector('.pe'),JSON.stringify(dayGet(t)));
  ACT.calday({dataset:{h:x.id,d:t}});await wait(100);ok('calendar of the prayer habit never deletes a day',labelsOf(hraw(x,t)).length===2&&curSel()===t);UI.page=null;UI.stack=[];click('#tab-heute');await rm(1);window.__now=at(15,0);render();
  // In der Moschee (lange drücken → Schalter)
  const lpress=async c=>{c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5}));await wait(650);c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));await wait(450)};
  await lpress(chip(0));ok('mosque switch on time page, off',UI.page&&UI.page.t==='ptime'&&!!q('#pt-mosq')&&!q('#pt-mosq').classList.contains('on'));
  const pv0=q('#pt-prev').textContent;click('#pt-mosq');ok('mosque switch toggles, preview 100 %',UI.page.pm===true&&q('#pt-mosq').classList.contains('on')&&pv0==='75 %'&&q('#pt-prev').textContent==='100 %',pv0+' '+q('#pt-prev').textContent);
  click('[data-a="ptsave"]');await wait(800);
  ok('Fajr mosque saved, time untouched',!UI.page&&dayGet(t).pm[0]===true&&dayGet(t).pt[0]===340&&!(dayGet(t).pe&&dayGet(t).pe[0])&&cloud(mk).days[t].pm[0]===true,JSON.stringify(dayGet(t)));
  ok('mosque icon on chip',!!chip(0).querySelector('.pm')&&chip(0).getAttribute('aria-label').includes('Moschee')&&!chip(1).querySelector('.pm'));
  ok('mosque = 100 %',prayerDay(t).items[0].sc===100&&prayerDay(t).items[0].pm===true&&ringOf(chip(0))===100);
  await lpress(chip(2));ok('Asr page, switch off',UI.page&&UI.page.i===2&&!UI.page.pm);
  click('#pt-mosq');click('[data-a="ptsave"]');await wait(800);
  ok('Asr ticked now in mosque, no edit mark',labelsOf(hraw(x,t)).includes(2)&&dayGet(t).pt[2]===900&&dayGet(t).pm[2]===true&&!(dayGet(t).pe&&dayGet(t).pe[2]),JSON.stringify(dayGet(t)));
  ok('week review counts mosque',weekReview(weekStart(t)).mq===2&&weekText(weekStart(t)).includes('2× in der Moschee'));
  click('#tab-habits');
  ok('stats: mosque line + per prayer',!!q('.pmstat')&&q('.pmstat').textContent==='2×Moschee in 30 Tagen'&&qa('.ptimes .pmq').length===2,q('.pmstat')&&q('.pmstat').textContent);
  click('#tab-heute');
  await lpress(chip(0));click('#pt-mosq');click('[data-a="ptsave"]');await wait(300);
  ok('mosque removed again, score back',!dayGet(t).pm[0]&&dayGet(t).pm[2]===true&&!chip(0).querySelector('.pm')&&prayerDay(t).items[0].sc===75&&prayerDay(t).items[2].sc===100);
  await rm(2);ok('removing clears mosque',!dayGet(t).pm,JSON.stringify(dayGet(t)));
  click('#toast [data-a="undo"]');await wait(300);ok('undo brings back the mosque',dayGet(t).pm?.[2]===true&&!!chip(2).querySelector('.pm'));
  click(chip(2));click('#sheet [data-a="ptedit"]');click('[data-a="ptdel"]');await wait(300);ok('time page: remove works, with undo',!labelsOf(hraw(x,t)).includes(2)&&!UI.page&&!!q('#toast [data-a="undo"]'));
  // Isha nach Mitternacht: am nächsten Tag vor Fajr für gestern abhaken
  window.__now=at(0,30,1);
  const d1=addDays(t,1);UI.sel=null;render();ok('clock moved to next day',today()===d1&&curSel()===d1&&q('.titlebar .sub').textContent===fmtMid(d1));
  const yl=q(`.link.pyest[data-d="${t}"][data-i="4"]`);ok('Isha von gestern link',!!yl,qa('.pyest').map(b=>b.outerHTML).join());
  if(yl){click(yl);await wait(300)}
  ok('Isha after midnight = 20',dayGet(t).pt[4]===1470&&prayerDay(t).items[4].sc===20,JSON.stringify(dayGet(t).pt));
  ok('today Fajr still locked',q(`.chip[data-d="${d1}"][data-i="0"]`).disabled);
  UI.sel=null;window.__now=at(13,0);render();ok('clock back',today()===t);
  // Unterwegs + Einstellungen
  setg('sgebet');ok('Gebet settings show times',q('.ptimes')&&q('.ptimes').textContent.includes('05:00')&&q('.ptimes').textContent.includes('18:30'),q('.ptimes')&&q('.ptimes').textContent);
  click('[data-a="pbuf"][data-dir="5"]');ok('Asr buffer +5',PS().buf===35);click('[data-a="pbuf"][data-dir="-5"]');
  ORTE=[{id:10977,name:'Dresden',state:'Sachsen',country:'Deutschland',lat:51.05,lon:13.74,n:'dresden'},{id:11019,name:'Koln',state:'Nordrhein-Westfalen',country:'Deutschland',lat:50.93,lon:6.95,n:'koln'},{id:14833,name:'Tokyo',state:'Japonya',country:'Japan',lat:35.68,lon:139.69,n:'tokyo'}];
  click('[data-a="pcity"][data-m="travel"]');ok('travel page',UI.page&&UI.page.t==='pcity'&&!!q('#pc-until'));
  typeIn('#pc-q','köl');ok('search with umlaut',q('#pc-list').textContent.includes('Koln')&&!q('#pc-list').textContent.includes('Dresden'),q('#pc-list').textContent);
  typeIn('#pc-until',addDays(t,2));click('[data-a="pcset"][data-id="11019"]');await wait(800);
  ok('travel set',PS().travel&&PS().travel.id===11019&&PS().travel.until===addDays(t,2)&&UI.page?.t==='sgebet'&&cloud('state').settings.prayer.travel.id===11019);
  ok('travel used for its days',cityFor(addDays(t,1)).id===11019&&cityFor(addDays(t,3)).id===99999);ok('today: what has begun keeps its time, the rest follows the new city',pzFor(t).F===300&&pzFor(t).D===720&&dayGet(t).pc===(timesFor(t)?11019:99999),JSON.stringify([dayGet(t).pz,dayGet(t).pc]));
  click('[data-a="ptend"]');ok('travel ended',!PS().travel);
  // aus: alles wie vorher
  setg('sgebet');click('[data-a="pon"]');ok('off: no lock',!PS().on&&!prayerDay(t)&&prayerLock(t,0)===''&&!q('[data-a="pbuf"]'));UI.page=null;UI.stack=[];click('#tab-heute');
  ok('off: no golden fields, no card, prayer back in the habit list',!!q('.rose')&&!q('.rose .p')&&!!q('.rose b')&&!q('#pray')&&!!q(`.hrow .chip[data-h="${x.id}"]`));
  setg('sgebet');click('[data-a="pon"]');ok('on again keeps since',PS().on&&PS().since===addDays(t,-2)&&!!q('[data-a="pbuf"]'));
  UI.page=null;UI.stack=[];click('#tab-habits');ok('stats card',qa('#view .sec h2').some(h=>h.textContent==='Gebet')&&!!q('.pbars'));
  window.__now=at(13,0);UI.sel=null;click('#tab-heute');click('.hstats [data-a="gstat"]');ok('tap on Gebet opens the prayer statistics',UI.tab==='habits'&&!!q('#pstat'));
  window.__now=null;click('#tab-heute');
});
await step('Monatsquote eines Wochen-Habits',async()=>{const m=shiftMonth(t.slice(0,7),-1),ws0=addDays(weekStart(m+'-01'),-7),x=normHabit({id:'h-w3',name:'Dreimal',freq:'weekly',target:3,created:ws0}),L=[];S.habits.push(x);
  for(let ws=ws0;ws<weekStart(t);ws=addDays(ws,7))for(const i of [0,2,4]){const d=addDays(ws,i),e=dayEnsure(d);e.h=e.h||{};e.h['h-w3']=1;L.push(d)}
  ok('dreimal die Woche immer geschafft: 100 %',monthRate(x,m)===100,monthRate(x,m));L.forEach((d,i)=>{if(i%3===2)delete dayGet(d).h['h-w3']});ok('zwei von drei: 67 %',monthRate(x,m)===67,monthRate(x,m));
  L.forEach(d=>delete dayGet(d).h['h-w3']);S.habits=S.habits.filter(h=>h!==x)});
await step('Neues Ziel gilt ab heute',async()=>{const t=today(),alt={h:S.habits.slice(),L:clone(LOGS),s:clone(S.settings)},v=(x,i,n)=>{const e=dayEnsure(addDays(t,-i));e.h=e.h||{};if(n==null)delete e.h[x.id];else e.h[x.id]=n},neu=o=>{const x=normHabit({created:addDays(t,-60),...o});S.habits=[x];UI.page=null;UI.stack=[];UI.sel=null;render();return x},form=(x,f)=>{go(habitForm(x));f(UI.page);render();click('[data-a="hsave"]')};
  let x=neu({id:'h-z1',name:'Lesen',target:1});for(let i=1;i<=60;i++)v(x,i,1);ok('vorher 60 Tage',streak(x)===60);form(x,()=>{for(let k=0;k<4;k++)click('[data-a="tgt"][data-dir="1"]')});
  ok('Ziel 1 → 5: Serie bleibt',x.target===5&&streak(x)===60&&bestStreak(x)===60&&missOf(x,t)===null,[x.target,streak(x),bestStreak(x),missOf(x,t)]);ok('sagt, ab wann es gilt',/ab heute/.test(txt('#toast')),txt('#toast'));ok('gestern voll, heute noch offen',frac(x,addDays(t,-1))===1&&!isDone(x,t)&&tgt(x,t)===5&&dayScore(addDays(t,-3))===1);
  ok('früheren Tag ansehen und nachtragen: das Ziel von damals',stepVal(x,addDays(t,-1))===0&&fullVal(x,addDays(t,-1))===1&&fullVal(x,t)===5&&(()=>{const e=document.createElement('div');UI.sel=addDays(t,-1);render();const r=q(`.circle[data-h="h-z1"]`);const a=!!r&&r.classList.contains('on');UI.sel=null;render();return a})());
  v(x,0,3);ok('3 von 5 heute',frac(x,t)===.6&&!isDone(x,t));form(x,()=>click('[data-a="tgt"][data-dir="-1"]'));ok('am selben Tag noch einmal geändert: davor gilt weiter das alte',Object.keys(S.settings.hz['h-z1']).length===1&&tgt(x,addDays(t,-1))===1&&tgt(x)===4);
  form(x,f=>{f.target=1});ok('zurück zum alten Ziel: nichts zu merken',!S.settings.hz?.['h-z1'],S.settings.hz);
  const n=window.__now;form(x,f=>{f.target=2});v(x,0,2);{const m=pnAt(addDays(t,1),720);window.__now=()=>m}form(x,f=>{f.target=3});ok('zwei Änderungen: jeder Tag hat sein Ziel',tgt(x,addDays(t,-1))===1&&tgt(x,t)===2&&tgt(x,addDays(t,1))===3&&streak(x)===61,[tgt(x,t),streak(x)]);window.__now=n;
  S=normalize(clone(S));ok('übersteht Speichern und Laden',tgt(H('h-z1'),addDays(t,-1))===1&&tgt(H('h-z1'),t)===2,S.settings.hz);S.settings.hz={a:5,'h-q':{x:1,'2027-01-01':{f:'daily',t:'x'},'2027-01-02':{f:'daily',t:3,d:'012'}},b:{}};S=normalize(clone(S));ok('Kaputtes fällt weg',JSON.stringify(S.settings.hz)==='{"h-q":{"2027-01-02":{"f":"daily","t":3,"d":"012"}}}',S.settings.hz);
  x=neu({id:'h-z2',name:'Lernen',days:[wd(addDays(t,-1)),wd(addDays(t,-2)),wd(addDays(t,-3))]});for(let i=1;i<=60;i++)if(scheduled(x,addDays(t,-i)))v(x,i,1);const s0=streak(x);form(x,f=>{f.days=ALLDAYS.slice()});ok('nun jeden Tag: Serie bleibt, nichts gilt als ausgelassen',streak(x)===s0&&missOf(x,t)===null&&s0>20,[streak(x),s0,missOf(x,t)]);
  x=neu({id:'h-z3',name:'Sport',freq:'weekly',target:2,created:addDays(weekStart(t),-70)});for(let w=1;w<=10;w++){const a=addDays(weekStart(t),-7*w);for(const i of [0,3]){const e=dayEnsure(addDays(a,i));e.h=e.h||{};e.h['h-z3']=1}}const m=shiftMonth(t.slice(0,7),-1);ok('zehn Wochen',streak(x)===10);form(x,f=>{f.target=4});ok('Wochenziel 2 → 4: Serie bleibt',x.target===4&&streak(x)===10&&bestStreak(x)===10&&monthRate(x,m)===100,[streak(x),monthRate(x,m)]);ok('Rückblick auf die letzte Woche: 2 von 2',weekReview(addDays(weekStart(t),-7)).per[0].T===2);
  form(x,f=>{f.freq='daily';f.target=1});ok('erst wöchentlich, nun täglich: keine „seit … Tagen offen“',missOf(x,t)===null,missOf(x,t));
  {const B={habits:[],settings:{dayStart:0}},z=(a,d)=>({habits:[],settings:{dayStart:0,hz:{[a]:{[d]:{f:'daily',t:1}}}}}),r=m3(B,z('h-a','2027-01-01'),z('h-b','2027-01-02'),M3W('state')).settings.hz;ok('zwei Geräte ändern Ziele: beide bleiben',!!r['h-a']&&!!r['h-b'],r)}
  x=neu({id:'h-z4',name:'Vokabeln',target:1});for(let i=1;i<=9;i++)v(x,i,1);form(x,f=>{f.target=5});const A=JSON.parse(wAuszug());ok('Claude-Widgets: Vergangenes bleibt erfüllt',A.h[0].g===5&&A.d[addDays(t,-1)].h['h-z4']===5,A.d[addDays(t,-1)]);click('#tab-habits');const el=q('.hcard')||q('[data-a="hopen"]');ACT.hdelq({dataset:{h:'h-z4'}});ok('gelöscht: auch die alten Ziele',!S.settings.hz?.['h-z4']);undo();ok('und mit „Rückgängig“ wieder da',tgt(H('h-z4'),addDays(t,-1))===1);
  S.habits=alt.h;LOGS=alt.L;S.settings=alt.s;UI.page=null;UI.stack=[];click('#tab-heute');touch('state');touch(mkey(t))});
await step('Monatsquote',async()=>{const alt={h:S.habits.slice(),L:clone(LOGS),n:window.__now},x=normHabit({id:'h-q1',name:'Lesen',created:'2026-12-01'});S.habits=[x];const um=(d,h)=>{const m=pnAt(d,h*60);window.__now=()=>m},zeig=()=>{UI.page=null;UI.stack=[];UI.calM=null;go({t:'habit',id:'h-q1'});return q('.kpis .kpi:nth-child(3) b').textContent};
  um('2027-01-01',8);ok('Neujahr morgens: noch nichts zu bewerten',monthRate(x,'2027-01')===null&&zeig()==='–',zeig());dayEnsure('2027-01-01').h={'h-q1':1};ok('abgehakt: 100 %',zeig()==='100%',zeig());um('2027-01-02',8);ok('der offene Tag heute zählt noch nicht als verpasst',zeig()==='100%',zeig());um('2027-01-03',8);ok('der verpasste von gestern schon',zeig()==='50%',zeig());
  S.habits=alt.h;LOGS=alt.L;window.__now=alt.n;UI.page=null;UI.stack=[];click('#tab-heute')});
await step('Habits am Wochen- und Monatswechsel',async()=>{const alt=window.__now,um=(d,h)=>{const m=pnAt(d,h*60);window.__now=()=>m},vis=h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))};um('2027-01-31',20);UI.page=null;UI.stack=[];UI.statW=UI.statM=UI.calM=null;click('#tab-habits');
  click('[data-a="statw"][data-dir="-1"]');click('[data-a="statw"][data-dir="1"]');click('[data-a="statm"][data-dir="-1"]');click('[data-a="statm"][data-dir="1"]');ok('zurück auf jetzt ist keine feste Wahl',UI.statW===null&&UI.statM===null,[UI.statW,UI.statM]);click('[data-a="statm"][data-dir="-1"]');vis(true);um('2027-02-01',7);vis(false);ok('am nächsten Tag: diese Woche, dieser Monat',!UI.statW&&!UI.statM&&/Februar/.test(txt('#view')),[UI.statW,UI.statM]);delete document.hidden;window.__now=alt;click('#tab-heute')});
await step('Aufgabe in einem anderen Jahr',async()=>{const alt=S.todos.slice(),n=window.__now,m=pnAt('2027-01-01',600);window.__now=()=>m;S.todos=[['TÜV','2028-01-05'],['Steuer','2027-05-31'],['Alt','2025-12-30'],['Neulich','2026-12-30']].map(([a,d],i)=>normTodo({id:'t-j'+i,title:a,due:d}));const z=p=>S.todos.map(x=>{const e=document.createElement('div');e.innerHTML=todoRow(x,false,false,p);return e.textContent}).map(s=>/20\d\d/.test(s)?1:0).join('');ok('Jahr steht dabei, wenn es sonst falsch verstanden wird',z(1)==='1010'&&z(0)==='1010',z(1)+' '+z(0));S.todos=alt;window.__now=n});
await step('Andere Stadt am selben Tag',async()=>{const alt={P:clone(S.settings.prayer),h:S.habits.slice(),L:clone(LOGS),n:window.__now,O:ORTE,z:S.settings.dayStart},d='2027-01-08',um=h=>{const m=pnAt(d,h*60);window.__now=()=>m},A='061508001220140016301800',B='064008351245141516301815',T=(id,s)=>{PT[id]={id,name:'Stadt'+id,days:Object.fromEntries([-1,0,1,2].map(n=>[addDays(d,n),s]))};PTL[id]=1};T(99991,A);T(99992,B);S.settings.dayStart=0;const x=normHabit({id:'h-st',name:'Beten',labels:['Fajr','Dhuhr','Asr','Maghrib','Isha'],created:addDays(d,-5)});S.habits=[x];
  Object.assign(PS(),{on:true,habit:'h-st',since:addDays(d,-3),city:{id:99991,name:'Stadt99991'},travel:null});um(7);click('#tab-heute');UI.sel=null;render();click('#pray .chip[data-i="0"]');ok('Fajr in der ersten Stadt',dayGet(d).pc===99991);const s0=prayerDay(d).items[0].sc;um(13);ORTE=[{id:99992,name:'Stadt99992',state:'',country:'Deutschland',n:'stadt99992'}];go({t:'pcity',mode:'travel',q:'',until:addDays(d,2)});setCity(ORTE[0]);
  const z=pzFor(d);ok('ab jetzt gelten die Zeiten der neuen Stadt',hm(z.A)==='14:15'&&hm(z.I)==='18:15'&&dayGet(d).pc===99992,[hm(z.A),hm(z.I)]);ok('was schon war, bleibt: Fajr behält seine Wertung',hm(z.F)==='06:15'&&prayerDay(d).items[0].sc===s0&&s0>10,[hm(z.F),s0]);um(15);ACT.ptend();ok('wieder zu Hause: die Zeiten von dort',hm(pzFor(d).I)==='18:00'&&hm(pzFor(d).A)==='14:15',[hm(pzFor(d).I),hm(pzFor(d).A)]);
  S.settings.prayer=alt.P;S.habits=alt.h;LOGS=alt.L;ORTE=alt.O;window.__now=alt.n;S.settings.dayStart=alt.z;UI.page=null;UI.stack=[];touch('state');click('#tab-heute')});
await step('Stadt suchen',async()=>{const alt=ORTE;ORTE=null;ORTEP=null;const L=await loadOrte();const f=s=>{go({t:'pcity',mode:'home',q:s});const r=qa('#pc-list .pcity b').map(b=>b.textContent);back();return r};ok('deutsche Namen werden gefunden',f('mekka')[0]==='Mekka'&&f('medina')[0]==='Medina'&&f('tokio')[0]==='Tokio'&&f('tokyo')[0]==='Tokio',[f('mekka'),f('tokyo')]);go({t:'pcity',mode:'home',q:''});ok('der Hinweis verspricht nichts, was fehlt',!/Izmir/.test(q('#view').textContent)||L.some(o=>/izmir/.test(o.n)));back();ORTE=alt});
await step('Gebets-Habit gelöscht und neu angelegt',async()=>{const alt={P:clone(S.settings.prayer),h:S.habits.slice()},l=['Fajr','Dhuhr','Asr','Maghrib','Isha'];PS().habit='h-weg';S.habits=[normHabit({id:'h-da',name:'Beten',labels:l})];ok('der neue wird erkannt',prayerHabit()===S.habits[0]);S.habits.unshift(normHabit({id:'h-weg',name:'Gebet',labels:l,archived:true}));ok('ist der gewählte nur archiviert, springt kein anderer ein',prayerHabit()===null);S.settings.prayer=alt.P;S.habits=alt.h});
await step('Erster Montag nach dem Anmelden',async()=>{const alt={h:S.habits.slice(),T:S.training,L:LOGS,r:S.settings.revSeen,n:window.__now,t:S.todos};const m=pnAt('2027-01-04',600);window.__now=()=>m;LOGS={};S.todos=[];S.training=null;S.settings.revSeen='';S.habits=[normHabit({id:'h-x1',name:'Neu',created:'2027-01-04'})];ok('keine leere Karte „Letzte Woche“',weekCardHeute(today())==='');S.habits[0].created='2026-12-30';ok('sonst steht sie da',/Letzte Woche/.test(weekCardHeute(today())));S.habits=alt.h;S.training=alt.T;LOGS=alt.L;S.settings.revSeen=alt.r;window.__now=alt.n;S.todos=alt.t});
await step('Tageswechsel und Tagesbeginn',async()=>{
  const t=today(),m=addDays(t,1),alt={ds:S.settings.dayStart,P:clone(S.settings.prayer),n:window.__now,h:S.habits.slice()},vis=h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))},um=(d,mi)=>{window.__now=()=>pnAt(d,mi)};
  S.settings.dayStart=0;PS().on=false;const x=normHabit({id:'h-neu1',name:'Probe',created:t});S.habits=[x];const wer=()=>q('[data-h="h-neu1"][data-d]')?.dataset.d;
  // App kurz vor Mitternacht geöffnet und offen gelassen
  um(t,1439);UI.sel=null;click('#tab-heute');render();ok('vor Mitternacht der alte Tag',wer()===t);um(m,1);if(typeof tagPruefen==='function')tagPruefen();ok('nach Mitternacht zeigt die offene App den neuen Tag',wer()===m,wer());
  // „Morgen“ angetippt, zwei Tage später aus dem Hintergrund
  um(t,1300);UI.sel=m;render();vis(true);um(addDays(t,2),480);vis(false);ok('aus dem Hintergrund am neuen Tag: wieder Heute',!UI.sel&&wer()===addDays(t,2),wer());delete document.hidden;um(t,720);
  // Anlegedatum: vorziehen beim Nachtragen, zurück beim Zurücknehmen
  const a=addDays(t,-20),b=addDays(t,-9);setH(x,a,1);ok('nachgetragen: zählt ab da',x.created===a);setH(x,a,0);ok('zurückgenommen: wieder das alte Anlegedatum',x.created===t,x.created);setH(x,b,1);setH(x,a,1);setH(x,a,0);ok('bleibt beim nächsten nachgetragenen Tag',x.created===b&&normHabit(clone(x)).c0===t,x.created);setH(x,b,0);
  // Tagesbeginn 6 Uhr, Fajr läuft seit 5: gehört zum neuen Kalendertag
  const g=normHabit({id:'h-neu2',name:'Beten',labels:['Fajr','Dhuhr','Asr','Maghrib','Isha'],created:addDays(t,-3)}),T0='050007001200143017001830';S.habits=[g];PT[99998]={id:99998,name:'Nachtstadt',days:Object.fromEntries([-1,0,1,2].map(n=>[addDays(t,n),T0]))};PTL[99998]=1;Object.assign(PS(),{on:true,since:addDays(t,-1),city:{id:99998,name:'Nachtstadt'},travel:null});
  S.settings.dayStart=6;um(m,330);UI.sel=null;render();const l=q('#pray .pyest[data-i="0"]');ok('Fajr vor dem Tagesbeginn steht auf der Karte',today()===t&&l?.dataset.d===m&&q('.pray-h .l b').textContent==='Fajr',q('#pray')?.innerText.replace(/\n/g,'|'));
  const kr=()=>q('#pray .chip[data-i="0"]'),zuvor=JSON.stringify(dayGet(t));ok('der Kreis „Fajr“ meint dasselbe, nicht das von gestern',kr().dataset.d===m&&kr().classList.contains('now')&&!kr().classList.contains('on'),kr().outerHTML.slice(0,240));
  click(kr());ok('ein Tipp darauf hakt das laufende ab',JSON.stringify(dayGet(m)?.h?.['h-neu2'])==='[0]'&&JSON.stringify(dayGet(t))===zuvor&&kr().classList.contains('on'),[dayGet(m),dayGet(t)]);click(kr());ok('das Blatt dazu sagt „Heute“',/Fajr\s*Heute · um 05:30/.test(q('#sheet')?.textContent||''),q('#sheet')?.textContent.slice(0,60));sheet('');openPTime(m,0);ok('die Seite für die Uhrzeit auch',/Heute · /.test(q('#view').textContent)&&!/Morgen/.test(q('#view').textContent),q('#view').textContent.slice(0,120));UI.page=null;UI.stack=[];render();setH(H('h-neu2'),m,[]);{const e=dayGet(m);if(e&&e.pt)delete e.pt[0]}render();
  if(l)click(q('#pray .pyest[data-i="0"]')||l);ok('… und zählt mit seiner Uhrzeit',JSON.stringify(dayGet(m)?.h?.['h-neu2'])==='[0]'&&dayGet(m).pt[0]===330,dayGet(m)&&JSON.stringify(dayGet(m)));
  ok('… danach steht das nächste Gebet da',/Dhuhr/.test(q('.pray-h').textContent)&&!q('#pray .pyest[data-i="0"]'),q('.pray-h').textContent);
  setH(H('h-neu2'),addDays(t,2),[0]);ok('übermorgen bleibt gesperrt',!dayGet(addDays(t,2))?.h?.['h-neu2']);
  for(const d of [t,m,a,b]){const e=dayGet(d);if(e?.h){delete e.h['h-neu1'];delete e.h['h-neu2']}if(d===m&&e){delete e.pt;delete e.pz;delete e.pc}touch(mkey(d))}S.habits=alt.h;S.settings.dayStart=alt.ds;S.settings.prayer=alt.P;window.__now=alt.n;touch('state');UI.sel=null;render();await wait(300)});
await step('Farben, hell und dunkel',async()=>{
  const H=document.documentElement,bg=()=>getComputedStyle(q('.grund')).backgroundColor;UI.page=null;UI.stack=[];UI.sel=null;
  for(const [tab,tone] of [['heute','gruen'],['habits','pflaume'],['training','rot'],['aufgaben','blau']]){click('#tab-'+tab);ok('tone '+tab,H.dataset.tone===tone&&document.querySelector('meta[name=theme-color]').content===TONE[tone],H.dataset.tone)}
  go({t:'thist',f:''});ok('training subpage keeps the red tone',H.dataset.tone==='rot');UI.page=null;UI.stack=[];
  localStorage.removeItem('sabrly-theme');setTheme();const auto=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';ok('automatic follows the phone',H.dataset.theme===auto);
  setg();ok('Darstellung: Automatisch is default',q('#s-theme .on').dataset.v==='');
  click('#s-theme [data-v="dark"]');const d=bg();ok('dark by hand',H.dataset.theme==='dark'&&q('#s-theme .on').dataset.v==='dark'&&localStorage.getItem('sabrly-theme')==='dark');
  click('#s-theme [data-v="light"]');ok('light by hand, other background',H.dataset.theme==='light'&&bg()!==d,bg()+' '+d);
  click('#s-theme [data-v=""]');ok('back to automatic',H.dataset.theme===auto&&!localStorage.getItem('sabrly-theme'));
  UI.page=null;UI.stack=[];click('#tab-heute');
  const L=S.settings.quotes;ok('quote stands large in the header',!q('.quote')||(!!q('.top .quote')&&parseFloat(getComputedStyle(q('.quote .qt')||q('.quote')).fontSize)>=26));
});
await step('Fensterrose und Kästchen',async()=>{
  const n=(c)=>qa('.rose '+c).length,mk=(N,P,T)=>{const d=document.createElement('div');d.innerHTML=rose(Array.from({length:N},(_,i)=>i%2?0:1),P,T,50,'x');return [d.querySelectorAll('.h:not(.on)').length,d.querySelectorAll('.h.on').length,d.querySelectorAll('.p:not(.on)').length,d.querySelectorAll('circle').length,/NaN|undefined/.test(d.innerHTML)]};
  for(const N of [0,1,2,3,5,8,12,20]){const [g,on,p,c,bad]=mk(N,[true,false,true,false,false],[1,4]);ok('rose with '+N+' habits',!bad&&p===5&&c===4&&(N?g>=10&&g%N===0&&on===g/N*Math.ceil(N/2):g===0),[g,on,p,c].join())}
  {const [,,p,c,bad]=mk(3,null,null);ok('rose without prayer and training',!bad&&p===0&&c===0)}
  UI.page=null;UI.stack=[];UI.sel=null;click('#tab-heute');const hs=active(today()).filter(x=>x.freq==='daily'&&x!==prayerHabit()),x=hs.find(x=>!isDone(x,today())&&tgt(x)===1)||hs[0],b=n('.h.on'),was=isDone(x,today());
  setH(x,today(),was?0:1);ok('ticking a habit lights its fields',was?n('.h.on')<b:n('.h.on')>b,b+' '+n('.h.on'));setH(x,today(),was?1:0);
  S.todos.push(normTodo({id:'t-gr',title:'Farbe',prio:'n',due:today(),done:false,created:today()}),normTodo({id:'t-gh',title:'Farbe hoch',prio:'h',due:today(),done:false,created:today()}));
  const col=id=>getComputedStyle(q(`.check[data-id="${id}"]`)).borderTopColor,pr=v=>{const i=document.createElement('i');i.style.color=v;document.body.append(i);const c=getComputedStyle(i).color;i.remove();return c};
  render();ok('box on Heute: green, high stays red',col('t-gr')===pr('var(--ok-t)')&&col('t-gh')===pr('var(--c-r)'),col('t-gr'));
  click('#tab-aufgaben');ok('box on the task page: blue',col('t-gr')===pr('var(--c-b)'),col('t-gr'));S.todos=S.todos.filter(x=>x.id!=='t-gr'&&x.id!=='t-gh');click('#tab-heute');
  ok('emoji without tile',!q('.hrow .emo')||getComputedStyle(q('.hrow .emo')).backgroundColor==='rgba(0, 0, 0, 0)');
});
await step('Profilbild',async()=>{
  const px='data:image/jpeg;base64,'+btoa('x'.repeat(300)),D=()=>__store.get('users/'+USER.uid+'/data/pic');
  setPic('javascript:alert(1)');ok('only real pictures are taken',PIC==='');setPic('data:image/png;base64,AA)url(x');ok('no css break-out',PIC==='');
  setPic(px);touch('pic',10);await wait(120);ok('picture in the cloud',D()&&D().img===px);ok('own document, not in state',!JSON.stringify(__store.get('users/'+USER.uid+'/data/state')).includes(px));
  render();ok('avatar shows the picture',!!q('.titlebar .avatar.pic')&&getComputedStyle(q('.titlebar .avatar.pic')).backgroundImage.includes('data:image/jpeg')&&q('.titlebar .avatar').textContent.trim()==='');
  setg();click('.phero.me [data-a="foto"]');ok('sheet with new and remove',!!q('#sheet [data-a="fotopick"]')&&!!q('#sheet [data-a="fotodel"]'));
  click('#sheet [data-a="fotodel"]');await wait(250);ok('removed everywhere',PIC===''&&D().img===''&&!localStorage.getItem(lsKey()+':pic')&&!q('.avatar.pic'));
  click('#toast .undo');await wait(250);ok('undo brings it back',PIC===px&&D().img===px);ok('from another device',applyDoc('pic',{img:''})===true&&PIC==='');
  applyDoc('pic',{img:''});touch('pic',10);await wait(80);UI.page=null;UI.stack=[];click('#tab-heute');
});
await step('Animationen: Schalter',async()=>{
  const H=document.documentElement,css=()=>[...document.styleSheets].flatMap(s=>[...s.cssRules]).some(r=>/reduced-motion/.test(r.conditionText||''));
  ok('motion follows the phone by default',H.dataset.motion===(motionSys()?'an':'aus')&&!RM());ok('no rule bypasses the switch',!css());
  setg();const b=()=>q('[data-a="motion"]');ok('switch in the settings, on',b().getAttribute('aria-checked')==='true');
  b().click();ok('off: stored on this device, nothing moves',H.dataset.motion==='aus'&&RM()&&localStorage.getItem('sabrly-motion')==='aus'&&b().getAttribute('aria-checked')==='false'&&getComputedStyle(q('.switch')).transitionDuration==='0s');
  b().click();ok('on again = like the phone, nothing stored',!RM()&&localStorage.getItem('sabrly-motion')===null);
  const mm=window.matchMedia;window.matchMedia=x=>/reduced-motion/.test(x)?{matches:true}:mm.call(window,x);localStorage.removeItem('sabrly-motion');H.dataset.motion='aus';render();
  ok('phone reduces motion: says why it is off',q('#s-theme').textContent.includes('Bewegung reduzieren'));b().click();ok('own choice wins over the phone',localStorage.getItem('sabrly-motion')==='an'&&H.dataset.motion==='an'&&!RM());
  b().click();ok('off = like the phone again',localStorage.getItem('sabrly-motion')===null&&H.dataset.motion==='aus'===RM());window.matchMedia=mm;setMotion();UI.page=null;UI.stack=[];click('#tab-heute');
});
await step('Abhaken und „Alles geschafft“',async()=>{
  for(let i=0;i<100&&(FEIER||AUFZUG);i++)await wait(50); // eine Feier aus den Schritten davor erst zu Ende
  const t=today(),D=active(t).filter(x=>x.freq==='daily'),keep=JSON.stringify(dayEnsure(t)),x=D.find(x=>!x.labels.length&&tgt(x)===1),fr=()=>qa('.frisch').length,F=()=>q('.feier');UI.sel=null;
  setH(x,t,0);const B=()=>q(`.circle[data-h="${x.id}"]`);const alle=v=>{for(const h of D)if(h!==x)dayEnsure(t).h[h.id]=v?fullVal(h):0;render()};alle(false);
  ok('nothing moves before tapping',fr()===0&&!tagVoll());B().click();ok('only the tapped one draws its tick',fr()===1&&B().classList.contains('frisch'));render();ok('drawn once, not on every redraw',fr()===0);
  B().click();ok('taking a tick away does not celebrate',fr()===0&&!B().classList.contains('on'));alle(true);localStorage.removeItem('sabrly-voll');
  B().click();ok('day complete',tagVoll());await wait(450);ok('celebration grows out of the tick',!!F()&&F().textContent.includes('Alles geschafft')&&F().querySelectorAll('.rl path').length===15);
  await wait(3000);ok('goes away by itself and leaves nothing',!F()&&!FEIER&&!AUFZUG&&!document.documentElement.classList.contains('start')&&q('.blatt').getAnimations().length===0);
  B().click();B().click();await wait(450);ok('only once a day',tagVoll()&&!F());
  localStorage.removeItem('sabrly-voll');B().click();B().click();await wait(500);F().dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await wait(750);ok('a tap skips it',!F()&&!FEIER);await wait(400);
  localStorage.removeItem('sabrly-voll');click('#tab-aufgaben');TIP=[200,400];feier();await wait(300);ok('on another page the colour goes back into the point',!!F());FEIER.ende();await wait(520);ok('… and is gone',!F()&&!FEIER&&!AUFZUG);
  click('#tab-heute');document.documentElement.dataset.motion='aus';localStorage.removeItem('sabrly-voll');B().click();B().click();await wait(100);ok('animations off: no celebration, no drawn tick',!F()&&fr()===0&&tagVoll());setMotion();
  S.todos.push(normTodo({id:'t-weg',title:'Weg damit',prio:'n',due:null,done:false,created:t}));click('#tab-aufgaben');click('[data-a="tdone"][data-id="t-weg"]');const td=q('.check[data-id="t-weg"]');
  ok('task page: tick is seen before the row leaves',S.todos.find(q=>q.id==='t-weg').done&&!!td&&td.classList.contains('frisch'));await wait(1500);ok('then the row is gone',!q('.check[data-id="t-weg"]'));
  {const alt=S.todos,ws=weekStart(t),E=(id,d)=>normTodo({id,title:id,prio:'n',due:null,done:true,doneAt:d,created:d});S.todos=[E('heute',t),E('uralt',addDays(t,-40)),E('vorwoche',addDays(ws,-1)),E('monat',t.slice(0,8)+'01')];UI.showDone=false;UI.doneM='';render();click('[data-a="togdone"]');const da=()=>qa('#tdone .todo').map(e=>e.querySelector('b').textContent),soll=f=>S.todos.filter(x=>x.done&&x.doneAt>=f).map(x=>x.id).sort().join();
    ok('done tasks: this week only',da().sort().join()===soll(ws),da());click('[data-a="donem"][data-v="1"]');ok('or this month, never older',da().sort().join()===soll(t.slice(0,8)+'01')&&!da().includes('uralt'),da());S.todos=alt;UI.showDone=false;UI.doneM='';render()}
  S.todos=S.todos.filter(x=>x.id!=='t-weg');LOGS[mkey(t)].days[t]=JSON.parse(keep);localStorage.removeItem('sabrly-voll');click('#tab-heute');
});
await step('Farbwechsel',async()=>{
  click('#tab-habits');ok('sheet rises on a page change',q('.wrap').classList.contains('enter'));render();ok('no movement when only redrawing',!q('.wrap').classList.contains('enter')&&q('.blatt').getAnimations().length===0);
  click('#tab-training');ok('old colour stays below while the new one rises',qa('.alt').length===3&&qa('.alt').every(e=>e.dataset.tone==='pflaume'));click('#tab-aufgaben');ok('fast switching leaves no leftovers',qa('.alt').length===3);
  await wait(750);ok('copies are gone',qa('.alt').length===0&&qa('.bgfx,.kante,.kappe').length===3&&!!q('#kappe'));click('#tab-heute');await wait(700);
});
await step('Stimmung',async()=>{click('#tab-heute');UI.sel=null;const t=today(),alt=dayGet(t)?.mood;dayEnsure(t).mood=4;render();const b=q('.mood button.on'),f=(s,k)=>getComputedStyle(b.querySelector(s))[k];ok('chosen face keeps eyes and mouth',f('.e','fill')!==f('.f','fill')&&f('.l','stroke')!==f('.f','fill'),f('.e','fill')+' '+f('.f','fill'));dayEnsure(t).mood=alt||0;render()});
await step('Rose',async()=>{const alt=document.documentElement.dataset.motion;document.documentElement.dataset.motion='an';click('#tab-heute');UI.sel=null;const t=today(),o=dayGet(t)&&clone(dayGet(t));dayEnsure(t).h={...(dayEnsure(t).h||{}),[S.habits[0].id]:S.habits[0].labels.length?S.habits[0].labels.map((_,i)=>i):tgt(S.habits[0])};
  window.scrollTo(0,0);render();await wait(120);const r=()=>q('.rose'),on=()=>r().querySelectorAll('.on').length,neu=()=>r().querySelectorAll('.neu').length,zeig=async()=>{r().scrollIntoView({block:'center'});await wait(160)},hoch=async()=>{window.scrollTo(0,0);await wait(160)};
  ok('rose waits below, closed',on()>0&&neu()===on()&&!r().classList.contains('auf')&&r().getBoundingClientRect().top>innerHeight,on()+' '+neu());await zeig();ok('opens when it comes into view',r().classList.contains('auf'));render();await wait(120);ok('staying in view: no second time',neu()===0);
  await hoch();ok('closes unseen',!r().classList.contains('auf')&&neu()===on());await zeig();ok('and opens again every time',r().classList.contains('auf')&&neu()===on());await hoch();render();await wait(120);await zeig();ok('also after redrawing above',r().classList.contains('auf')&&neu()===on());
  document.documentElement.dataset.motion='aus';await hoch();render();await zeig();ok('animations off: simply there',neu()===0);if(o)LOGS[mkey(t)].days[t]=o;document.documentElement.dataset.motion=alt||'';window.scrollTo(0,0);render()});
await wait(1500);
ok('localStorage written',(localStorage.getItem(lsKey())||'').includes('Reifen abholen'));
ok('nothing pending',pendingKeys().length===0,pendingKeys().join(','));
ok('no JS errors',__errors.length===0,__errors.join(' | '));
const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\n')+'\nTOTAL '+R.length+' FAIL '+R.filter(x=>x.startsWith('FAIL')).length;document.body.appendChild(pre);
})();
