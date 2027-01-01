(async function(){
const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i?' :: '+i:''));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw new Error('missing '+s);el.click()};
const typeIn=(s,v)=>{const el=typeof s==='string'?q(s):s;if(!el)throw new Error('missing '+s);el.focus();el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.blur()};
const cloud=k=>__store.get('users/u1/data/'+k);
const step=async(name,fn)=>{try{await fn()}catch(e){R.push('FAIL '+name+' :: EXCEPTION '+e.message+' '+(e.stack||'').split('\n')[1])}};
await wait(400);
const t=today(),mk=mkey(t),ti=wd(t),ws=weekStart(t);
// Habit „Training“ zum automatischen Abhaken
S.habits.push(normHabit({id:'h-train',name:'Training',emoji:'🏋️',freq:'weekly',target:3,created:addDays(t,-30)}));touch('state');render();

await step('habit sort',async()=>{
  click('#tab-habits');const before=S.habits.filter(x=>!x.archived).map(x=>x.id);ok('sort button',!!q('[data-a="hsort"]'));
  click('[data-a="hsort"]');ok('sort mode rows',qa('.hsrow').length===before.length&&!!q('[data-a="hsort"]').textContent.includes('Fertig'));
  const g=q('.hsrow .hgrip'),r=g.getBoundingClientRect(),step=qa('.hsrow')[1].getBoundingClientRect().top-qa('.hsrow')[0].getBoundingClientRect().top;
  const pe=(t,y,el)=>(el||document).dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,clientX:r.left+10,clientY:y,pointerType:'touch'}));
  pe('pointerdown',r.top+10,g);pe('pointermove',r.top+10+step*0.6);pe('pointermove',r.top+10+step*(before.length-1)+4);
  ok('neighbours shift while dragging',qa('.hsrow')[1].style.transform.includes('translateY(-'));pe('pointerup',r.top+10+step*(before.length-1)+4);
  const after=S.habits.filter(x=>!x.archived).map(x=>x.id);ok('first moved to last',after.join()===[...before.slice(1),before[0]].join(),after.join());
  await wait(800);ok('order in cloud',cloud('state').habits.filter(x=>!x.archived).map(x=>x.id).join()===after.join());
  click('[data-a="hsort"]');ok('done leaves sort mode',!q('.hsrow')&&!!q('.hcard'));
  click('#tab-heute');ok('Heute follows order',qa('#view .hrow .hname').map(x=>x.firstChild.textContent).join('|')===after.map(id=>H(id).name).join('|'),qa('#view .hrow .hname').map(x=>x.firstChild.textContent).join('|'));
});
await step('tabs',async()=>{
  ok('4 tabs',qa('#tabbar .tab').map(b=>b.dataset.t).join()==='heute,habits,training,aufgaben',qa('#tabbar .tab').map(b=>b.dataset.t).join());
  click('#tab-training');ok('setup shown',qa('[data-a="tsetup"]').length===5&&!S.training);
});
await step('setup ppc',async()=>{
  click('[data-a="tsetup"][data-v="ppc"]');await wait(700);
  ok('3 days',S.training&&S.training.days.map(d=>d.name).join()==='Push,Pull,Tag C');
  ok('cloud has training',cloud('state')?.training?.days?.length===3);
  ok('push first block dips 27.5',S.training.days[0].blocks[0].e==='dips'&&S.training.days[0].blocks[0].p[0].k===27.5);
  ok('tag C has emom',S.training.days[2].blocks[0].k==='emom'&&S.training.days[2].blocks[0].it.length===2);
  ok('unplanned card',!!qa('#view b').find(b=>/noch nicht geplant/.test(b.textContent)));
});
const P=()=>S.training.days[0],PU=()=>S.training.days[1],C=()=>S.training.days[2];
await step('plan week',async()=>{
  click('[data-a="tplan"]');ok('plan page',UI.page?.t==='plan'&&UI.page.ws===ws);
  click(`[data-a="padd"][data-i="${ti}"]`);ok('sheet opened',!!q('#sheet .tsheet'));
  click(`#sheet [data-a="paddk"][data-k="${P().id}"]`);await wait(50);
  ok('push planned today',planDay(ws,ti)[0]===P().id&&!q('#sheet .tsheet'));
  click(`[data-a="padd"][data-i="${ti}"]`);click(`#sheet [data-a="paddk"][data-k="@L"]`);
  const j=(ti+2)%7;click(`[data-a="padd"][data-i="${j}"]`);click(`#sheet [data-a="paddk"][data-k="${C().id}"]`);
  click(`[data-a="pshift"][data-i="${ti}"]`);click(`[data-a="pshift"][data-i="${ti}"]`);
  ok('shift spät',wkOf(ws).s[ti]==='S');
  ok('two hard warning absent (push+lauf ok)',!q('.twarn')||![...qa('.twarn')].some(w=>/Zwei harte/.test(w.textContent)));
  click(`[data-a="padd"][data-i="${ti}"]`);click(`#sheet [data-a="paddk"][data-k="${PU().id}"]`);
  ok('two hard warning',qa('.twarn').some(w=>/Zwei harte/.test(w.textContent)));
  click(`[data-a="pdel"][data-i="${ti}"][data-j="2"]`);ok('removed pull',planDay(ws,ti).join()===P().id+',@L',planDay(ws,ti).join());
  await wait(900);ok('weeks in cloud (no nested arrays)',JSON.stringify(cloud('state')?.training?.weeks?.[ws]?.d?.[ti])===JSON.stringify([P().id,'@L']),JSON.stringify(cloud('state')?.training?.weeks));
  click('[data-a="pws"]:not(.on)');ok('next week tab',UI.page.ws===addDays(ws,7));
  click('[data-a="tplancopy"]');ok('copied to next week',planDay(addDays(ws,7),ti).join()===P().id+',@L');
  click('[data-a="back"]');
});
await step('training view',async()=>{
  ok('week strip 7 days',qa('.twd').length===7);
  ok('today tags',qa('.twd.t .ttag').map(x=>x.textContent).join()==='Push,Lauf',qa('.twd.t .ttag').map(x=>x.textContent).join());
  ok('hero push + run',qa('.thero h3').map(h=>h.textContent).join('|').startsWith('Push|Lauf locker'),qa('.thero h3').map(h=>h.textContent).join('|'));
  ok('muscle bars incl. Bizeps/Trizeps',qa('.mbar span').map(x=>x.textContent).join()==='Brust,Rücken,Schultern,Bizeps,Trizeps,Beine,Core');
  ok('planned tags tinted',getComputedStyle(q('.twd.t .ttag')).backgroundColor!=='rgba(0, 0, 0, 0)'&&getComputedStyle(q('.twd.t .ttag')).boxShadow==='none');
  q('.thero.tap h3').click();ok('tap card opens day editor',UI.page&&UI.page.t==='dayed'&&UI.page.id===P().id);click('[data-a="back"]');
  ok('plan and evaluate: five rows',['tplan','tdays','truns','texl','copyweek'].every(a=>!!q(`.set [data-a="${a}"]`)));
});
await step('heute section',async()=>{
  click('#tab-heute');const secs=qa('#view > .blatt > .sec').map(x=>x.querySelector('h2')?.textContent);
  ok('order: Habits, Training, Aufgaben',secs.indexOf('Training')===secs.indexOf('Habits')+1&&secs.indexOf('Aufgaben')===secs.indexOf('Training')+1,secs.join(','));
  ok('two rows',qa('.tday').length===2);ok('start button',!!q('.tday [data-a="wstart"]'));
});
let x0;
await step('workout push',async()=>{
  click('.tday [data-a="wstart"]');ok('work page',UI.page?.t==='work'&&UI.w&&UI.w.day===P().id);
  ok('6 cards',qa('.texc').length===6);
  ok('prefilled from plan',q('[data-ws="k"][data-i="0"][data-j="0"]').value==='27,5'&&q('[data-ws="r"][data-i="0"][data-j="0"]').value==='8');
  ok('note shown',q('.tnote').textContent.includes('Satz 1 Stopp bei 8'));
  ok('no last yet',q('.tlast').textContent.includes('Startwerte'));
  click('[data-a="wset"][data-i="0"][data-j="0"]');await wait(50);
  ok('set done',UI.w.it[0].sets[0].done&&q('.tsrow.done'));
  ok('rest bar 2:00',q('#restbar .rt')?.textContent==='2:00',q('#restbar .rt')?.textContent);
  click('#restbar [data-a="restm"]');ok('rest -10',q('#restbar .rt').textContent==='1:50');
  click('#restbar [data-a="restp"]');click('#restbar [data-a="restp"]');ok('rest +20',q('#restbar .rt').textContent==='2:10');
  click('#restbar [data-a="restskip"]');ok('rest skipped',!q('#restbar .trest'));
  const tw=q('.tw-in[data-tw="rest"][data-i="0"]');ok('time wheel input',tw&&tw.type==='time'&&tw.value==='02:00');
  typeIn(tw,'01:30');await wait(50);ok('rest 1:30 item+template',UI.w.it[0].rest===90&&P().blocks[0].rest===90);
  typeIn('[data-ws="k"][data-i="0"][data-j="1"]','30');ok('kg typed',UI.w.it[0].sets[1].k===30);
  typeIn('[data-ws="r"][data-i="0"][data-j="1"]','9');ok('reps typed',UI.w.it[0].sets[1].r===9);
  click('[data-a="wset"][data-i="0"][data-j="1"]');ok('rest 1:30 now',q('#restbar .rt')?.textContent==='1:30',q('#restbar .rt')?.textContent);
  click('[data-a="waddset"][data-i="0"]');ok('4 sets',UI.w.it[0].sets.length===4);{const b=q('.texf [data-a="wdelset"][data-i="0"]'),r=b.closest('.texf');ok('Satz weniger, mehr und Notiz in einer Zeile',!!r.querySelector('[data-a="waddset"]')&&!!r.querySelector('[data-a="wnote"]'));click(b);ok('3 sets',UI.w.it[0].sets.length===3);
    click('[data-a="wmore"][data-i="0"]');ok('nicht mehr hinter den drei Punkten',!q('#sheet [data-a="wdelset"]')&&!!q('#sheet .tsheet'));sheet('');
    const x=UI.w.it[0],L=clone(x.sets);x.sets[2].done=true;x.sets[2].k=77;click('.texf [data-a="wdelset"][data-i="0"]');ok('auch ein geschaffter Satz, mit Rückgängig',x.sets.length===2&&/Satz 3 entfernt/.test(q('#toast').textContent));click('#toast [data-a="undo"]');ok('zurück mit Gewicht und Haken',x.sets.length===3&&x.sets[2].k===77&&x.sets[2].done===true);x.sets=L;
    x.sets=[{k:10,r:8,done:false,w:1},{k:20,r:8,done:false}];render();ok('ein Arbeitssatz bleibt immer, Aufwärmen zählt nicht',q('.texf [data-a="wdelset"][data-i="0"]').disabled);ACT.wdelset(q('.texf [data-a="wdelset"][data-i="0"]'));ok('auch ohne Umweg',x.sets.length===2);x.sets=L;wPersist();render()}
  ok('persisted locally',!!localStorage.getItem(lsKey()+':wo'));
});
await step('info + swap',async()=>{
  click('[data-a="exinfo"][data-e="dips"]');ok('info sheet',q('#sheet h3')?.textContent==='Dips'&&qa('#sheet li').length===3&&!!q('#sheet a.btn[href*="youtube"]'));
  q('#sheet h3').click();ok('inner tap keeps sheet',!!q('#sheet .tsheet'));
  q('#sheet .tovl').click();await wait(320);ok('overlay tap closes',!q('#sheet .tsheet'));
  click('[data-a="wswap"][data-i="2"]');ok('swap sheet alts',qa('#sheet [data-a="swapto"]').length===3);
  click('#sheet [data-a="swapto"][data-e="khbank"]');ok('swapped today',UI.w.it[2].e==='khbank'&&UI.w.it[2].sw&&P().blocks[2].e==='brustpresse');
  ok('card shows swap',qa('.texc')[2].textContent.includes('Kurzhantel-Bankdrücken')&&qa('.texc')[2].textContent.includes('heute getauscht'));
  click('[data-a="wswap"][data-i="2"]');click('#sheet [data-a="swapto"][data-e="brustpresse"]');ok('swapped back',UI.w.it[2].e==='brustpresse'&&!UI.w.it[2].sw);
  click('[data-a="wswap"][data-i="5"]');click('#swperm');click('#sheet [data-a="swapto"][data-e="trizeps"]');ok('perm swap changes plan',P().blocks[5].e==='trizeps'&&!UI.w.it[5].sw);
  click('[data-a="wswap"][data-i="5"]');click('#sheet [data-a="swapsearch"]');ok('picker in swap mode',UI.page.t==='pick'&&UI.page.m==='swap');
  typeIn('#pk-q','katana e');ok('search filters',qa('#pk-list .tlrow').length>=1&&qa('#pk-list .tlrow b').every(b=>/katana/i.test(b.textContent)));
  click('#pk-list [data-a="pkset"][data-e="katana"]');ok('back on work, swapped',UI.page.t==='work'&&UI.w.it[5].e==='katana');
  click('.texc [data-a="exd"]');ok('exercise detail from work',UI.page.t==='exd');click('[data-a="back"]');ok('back to work',UI.page.t==='work'&&UI.w.it[0].sets[0].done);
});
await step('finish + save',async()=>{
  for(let k=0;k<60;k++){const b=qa('[data-a="wset"]').find(b=>!b.closest('.tsrow').classList.contains('done'));if(!b)break;b.click();await wait(2)}
  click('.ptopbar [data-a="wfinish"]');ok('done page',UI.page.t==='wdone'&&qa('.kpi').length===3);
  ok('suggestions',qa('.tsg div').length===6);ok('habit hint',q('#view').textContent.includes('„Training“ wird beim Speichern abgehakt'));
  click('[data-a="wfeel"][data-v="1"]');ok('feel okay',UI.w.feel===1);
  click('.ptopbar [data-a="wsave"]');await wait(800);
  const ss=sessOf(t);ok('session saved',ss.length===1&&ss[0].day===P().id&&ss[0].x.length===6&&ss[0].feel===1);
  ok('sets objects',ss[0].x[0].s.length===3&&ss[0].x[0].s[1].k===30&&ss[0].x[0].s[1].r===9,JSON.stringify(ss[0].x[0].s));
  ok('cloud month has tr',cloud(mk)?.days?.[t]?.tr?.length===1);
  ok('habit ticked',isDone(H('h-train'),t)||hv(H('h-train'),t)>=1);
  ok('workout cleared',!UI.w&&!localStorage.getItem(lsKey()+':wo')&&!UI.page);
});
await step('history + edit',async()=>{
  click('#tab-training');ok('hero done',qa('.thero .btn').some(b=>/Zusammenfassung ansehen/.test(b.textContent))&&!qa('.thero .btn').some(b=>/Training starten/.test(b.textContent)));
  {const T=qa('.twd.t .ttag'),d=T.find(x=>x.classList.contains('ok')),o=T.find(x=>!x.classList.contains('ok'));ok('strip: done tag is filled, open one is tinted',!!d&&!!o&&d.textContent==='Push'&&getComputedStyle(d).backgroundColor!==getComputedStyle(o).backgroundColor)}
  ok('last trainings',qa('.swipe .trow[data-a="wview"]').length===1);
  ok('swipe still has edit',!!q('.swipe-actions [data-a="wedit"]'));
  click('.swipe .trow[data-a="wview"]');ok('tap opens summary',UI.page.t==='wsum'&&qa('.kpi').length===3&&!!q('.ptopbar [data-a="wedit"]')&&q('#view').textContent.includes('Übungen')&&q('#view').textContent.includes('Dips'),q('#view').textContent.slice(0,200));
  click('.ptopbar [data-a="wedit"]');ok('edit page',UI.page.t==='work'&&UI.w.edit===sessOf(t)[0].id&&qa('.tsrow.done').length===sessOf(t)[0].x.reduce((n,x)=>n+x.s.length,0));
  ok('no rest wheel in edit',!q('.tw-in[data-tw="rest"]'));
  typeIn('[data-ws="r"][data-i="0"][data-j="0"]','9');click('.ptopbar [data-a="wsave"]');await wait(300);
  ok('edited',sessOf(t).length===1&&sessOf(t)[0].x[0].s[0].r===9);ok('save returns to summary',UI.page.t==='wsum');click('.ptopbar [data-a="back"]');
  const id=sessOf(t)[0].id;q(`.swipe-actions [data-a="wdel"]`).click();await wait(50);ok('deleted',sessOf(t).length===0);
  click('[data-a="undo"]');ok('undo',sessOf(t).length===1&&sessOf(t)[0].id===id);
  click('.thero [data-a="wview"]');ok('hero opens summary',UI.page.t==='wsum');click('.ptopbar [data-a="wedit"]');click('[data-a="wcancel"]');ok('cancel edit returns to summary',!UI.w&&UI.page.t==='wsum');
  click('.ptopbar [data-a="back"]');ok('back to training',!UI.page);
  // Läufe stehen mit in „Letzte Trainings“, neueste zuerst
  const yd=addDays(t,-1),ey=dayEnsure(yd);ey.run=[{id:'r-lt1',t:'easy',dur:1800,km:5,hr:140}];touch(mkey(yd));render();
  const LT=[...qa('.sec')].find(x=>x.querySelector('h2')&&x.querySelector('h2').textContent==='Letzte Trainings'),LR=LT?[...LT.querySelectorAll('.swipe .trow')]:[];
  ok('last trainings include runs',LR.length===2&&LR[0].dataset.a==='wview'&&LR[1].dataset.a==='runedit'&&LR[1].textContent.includes('Lauf')&&LR[1].textContent.includes('5 km'),LR.map(b=>b.textContent).join('|'));
  ok('last trainings stand at the very end',!!LT&&[...qa('#view > .blatt > *')].pop()===LT);
  {ok('no history button while everything is visible',!q('[data-a="thist"]'));for(let i=2;i<8;i++){const dd=addDays(t,-i*9);dayEnsure(dd).run=[{id:'r-h'+i,t:'easy',dur:1800,km:5,hr:140}]}render();ok('five newest on the page',qa('#tlast .trow').length===5);
   click('[data-a="thist"]');const n=allSess('tr').length+allSess('run').length,rows=()=>qa('.thist .trow').length;ok('full history: all sessions, grouped by month',UI.page.t==='thist'&&rows()===n&&qa('.thist').every(x=>/^\d{4}-\d{2}$/.test(x.dataset.m)&&/Einheit/.test(x.querySelector('.gh span').textContent)),rows()+' '+n);
   click('[data-a="thistf"][data-v="run"]');ok('history: only runs',rows()===allSess('run').length&&qa('.thist .trow').every(b=>b.dataset.a==='runedit'));
   click('[data-a="thistf"][data-v="tr"]');ok('history: only strength',rows()===allSess('tr').length);
   {const alt=[];click('[data-a="thistf"][data-v=""]');for(let i=1;i<=9;i++){const dd=addDays(t,-31*i-60);alt.push(dd);dayEnsure(dd).run=[{id:'r-alt'+i,t:'easy',dur:1800,km:5}]}render();const alle=allSess('tr').length+allSess('run').length,mo=new Set([...allSess('tr'),...allSess('run')].map(x=>x.d.slice(0,7))).size;ok('Verlauf: erst die letzten sechs Monate',qa('.thist').length===6&&mo>10&&rows()<alle,[qa('.thist').length,mo]);
    for(let i=0;i<3&&q('[data-a="thistn"]');i++)click('[data-a="thistn"]');ok('ältere Monate kommen auf Wunsch dazu',rows()===alle&&qa('.thist').length===mo&&!q('[data-a="thistn"]'),[rows(),alle]);for(const d of alt)delete dayGet(d).run;UI.page.n=0;click('[data-a="thistf"][data-v="tr"]')}
   click('.thist .trow[data-a="wview"]');ok('history opens the summary',UI.page.t==='wsum');click('.ptopbar [data-a="back"]');ok('back to the history, filter kept',UI.page.t==='thist'&&UI.page.f==='tr');click('.ptopbar [data-a="back"]');for(let i=2;i<8;i++)delete dayGet(addDays(t,-i*9)).run;render()}
  ok('run row has delete',!!LT.querySelector('.swipe-actions [data-a="rundelq"][data-id="r-lt1"]'));
  click('#tlast .trow[data-id="r-lt1"]');await wait(20);ok('run row opens run',UI.page&&UI.page.t==='run'&&UI.page.r.id==='r-lt1');click('.ptopbar [data-a="back"]');
  ACT.rundelq({dataset:{d:yd,id:'r-lt1'}});await wait(20);ok('run row delete',!runsOf(yd).length&&qa('.swipe .trow[data-a="runedit"]').length===0);
});
await step('second workout uses history',async()=>{
  ACT.wstart({dataset:{day:P().id,d:t}});
  ok('last shown',qa('.tlast')[0].textContent.includes('Letztes Mal')&&qa('.tlast')[0].textContent.includes('27,5 · 30 · 22,5 kg'),qa('.tlast')[0].textContent);
  ok('prefill from last',q('[data-ws="k"][data-i="0"][data-j="1"]').value==='30');
  ok('suggestion for the next weight or reps',/kg|Wdh/.test(q('.tsug').textContent)&&!!q('.tsug svg'),q('.tsug').textContent);
  click('[data-a="wcancel"]');ok('cancel without sets',!UI.w);
});
await step('rir per set',async()=>{
  // Progression mit RIR (reine Logik): dips = bw, 2,5-kg-Schritte bei Maschinen
  const S3=(r,q)=>[0,1,2].map(i=>({k:20,r,...(q&&q[i]!=null?{q:q[i]}:{})}));
  ok('suggest without rir unchanged',suggest(8,12,'brustpresse',S3(12))==='25 kg · wieder ab 8',suggest(8,12,'brustpresse',S3(12)));ok('big step doubles',suggest(8,12,'brustpresse',S3(12,[4,4,4]))==='30 kg (viel Luft) · wieder ab 8',suggest(8,12,'brustpresse',S3(12,[4,4,4])));
  ok('rir 0 at top → hold',/halten/.test(suggest(8,12,'brustpresse',S3(12,[2,1,0])))&&/RIR 0/.test(suggest(8,12,'brustpresse',S3(12,[2,1,0]))),suggest(8,12,'brustpresse',S3(12,[2,1,0])));
  ok('lots of air → bigger step',suggest(8,12,'brustpresse',S3(12,[4,4,4]))!==suggest(8,12,'brustpresse',S3(12,[2,2,2]))&&/viel Luft/.test(suggest(8,12,'brustpresse',S3(12,[4,4,4]))),suggest(8,12,'brustpresse',S3(12,[4,4,4])));
  ok('mid rir normal step',suggest(8,12,'brustpresse',S3(12,[2,2,2]))===suggest(8,12,'brustpresse',S3(12)));
  ok('reps not at top + air → +2',/\+2 Wdh/.test(suggest(8,12,'brustpresse',S3(10,[3,3,4]))),suggest(8,12,'brustpresse',S3(10,[3,3,4])));
  ok('reps not at top + rir 0 → hold reps',/halten/.test(suggest(8,12,'brustpresse',S3(10,[1,1,0]))),suggest(8,12,'brustpresse',S3(10,[1,1,0])));
  ok('reps not at top normal +1',/\+1 Wdh/.test(suggest(8,12,'brustpresse',S3(10,[2,2,2]))));
  ok('hard feel still holds',/hart/.test(suggest(8,12,'brustpresse',S3(12,[4,4,4]),2)));
  // Training: RIR-Reihe erscheint erst nach dem Abhaken
  const d0=t;ACT.wstart({dataset:{day:PU().id,d:d0}});
  ok('no rir row before done',!q('.trir'));
  click('[data-a="wset"][data-i="0"][data-j="0"]');
  ok('rir row after done',qa('.trir').length===1&&qa('.trir button').length===5&&qa('.trir button')[4].textContent==='4+');
  ok('no preselect without history',UI.w.it[0].sets[0].q==null&&!q('.trir button.on'));
  click('.trir [data-a="wrir"][data-v="2"]');ok('rir 2 set',UI.w.it[0].sets[0].q===2&&q('.trir button.on').textContent==='2'&&q('.trir button.on').getAttribute('aria-pressed')==='true');
  click('[data-a="wset"][data-i="0"][data-j="1"]');ok('next set preselected with last value',UI.w.it[0].sets[1].q===2);
  click(qa('.trir [data-a="wrir"][data-v="1"]')[1]);ok('rir changed on set 2',UI.w.it[0].sets[1].q===1&&UI.w.it[0].sets[0].q===2);
  click(qa('.trir [data-a="wrir"][data-v="1"]')[1]);ok('tap again clears',UI.w.it[0].sets[1].q==null);
  click(qa('.trir [data-a="wrir"][data-v="4"]')[1]);ok('4+ stored as 4',UI.w.it[0].sets[1].q===4);
  click('[data-a="wset"][data-i="0"][data-j="1"]');ok('undone clears rir',UI.w.it[0].sets[1].q===undefined&&qa('.trir').length===1);
  ok('rir persisted locally',JSON.parse(localStorage.getItem(lsKey()+':wo')).it[0].sets[0].q===2);
  click('[data-a="wset"][data-i="0"][data-j="1"]');click('[data-a="wset"][data-i="0"][data-j="2"]');
  ok('third preselected from set 2',UI.w.it[0].sets[2].q===2);
  // Gefühl aus RIR vorschlagen: alle RIR 0 → hart
  for(const x of UI.w.it)for(const st of x.sets)if(st.done)st.q=0;
  click('.ptopbar [data-a="wfinish"]');ok('feel suggested hard',UI.w.feel===2&&UI.w.feelAuto&&q('#view').textContent.includes('Vorschlag aus deiner Reserve'));
  ok('hard button on',q('[data-a="wfeel"][data-v="2"]').classList.contains('on'));
  ok('next-time suggestion holds',/halten/.test(qa('.tsg div b')[0].textContent),qa('.tsg div b')[0].textContent);
  click('[data-a="wfeel"][data-v="0"]');ok('manual feel overrides',UI.w.feel===0&&!UI.w.feelAuto);
  click('.ptopbar [data-a="back"]');for(const st of UI.w.it[0].sets)st.q=4;click('.ptopbar [data-a="wfinish"]');
  ok('manual feel kept on re-finish',UI.w.feel===0);
  click('[data-a="wfeel"][data-v="0"]');ok('feel cleared',UI.w.feel===null);click('.ptopbar [data-a="back"]');click('.ptopbar [data-a="wfinish"]');
  ok('avg rir 4 → easy suggested',UI.w.feel===0&&UI.w.feelAuto);
  click('.ptopbar [data-a="wsave"]');await wait(600);
  const sv=sessOf(d0).find(x=>x.day===PU().id);
  ok('saved with q',sv&&sv.x[0].s.every(z=>z.q===4)&&sv.feel===0&&!('feelAuto' in sv),JSON.stringify(sv&&sv.x[0].s));
  ok('sets without rir have no q key',sv.x.slice(1).every(o=>o.s.every(z=>!('q' in z))));
  ok('no undefined in cloud',!JSON.stringify(cloud(mk)).includes('undefined'));
  ok('claude text has RIR',/RIR 4\+/.test(sessText(d0,sv)),sessText(d0,sv));
  // nächstes Mal: Letzter Wert vorbelegt, Bearbeiten zeigt RIR
  ACT.wstart({dataset:{day:PU().id,d:d0}});click('[data-a="wset"][data-i="0"][data-j="0"]');
  ok('preselect from last session',UI.w.it[0].sets[0].q===4&&q('.trir button.on').textContent==='4+');
  click('[data-a="wcancel"]');click('[data-a="wcancel"]');
  ACT.wedit({dataset:{d:d0,id:sv.id}});ok('edit shows rir rows',qa('.trir').length===sv.x[0].s.length&&UI.w.it[0].sets[0].q===4);
  click(qa('.trir [data-a="wrir"][data-v="0"]')[0]);click('.ptopbar [data-a="wsave"]');await wait(400);
  ok('edit changes rir',sessOf(d0).find(x=>x.id===sv.id).x[0].s[0].q===0);
  // Aufräumen: Test-Einheit entfernen
  const e0=dayEnsure(d0);e0.tr=e0.tr.filter(z=>z.id!==sv.id);touch(mkey(d0));UI.page=null;UI.stack=[];render();
});
await step('times + summary',async()=>{
  const base=Date.now();let off=0;window.__now=()=>base+off*1000;
  ACT.wstart({dataset:{day:PU().id,d:t}});ok('live workout is not late',UI.w.lt===0&&UI.w.it[0].sets.length>=3&&UI.w.it[1].k==='ex');
  const done=(i,j,sec)=>{off=sec;click(`[data-a="wset"][data-i="${i}"][data-j="${j}"]`)};
  done(0,0,240);done(0,1,330);done(0,2,470);done(1,0,560);
  ok('t = seconds since start',UI.w.it[0].sets.slice(0,3).map(s=>s.t).join()==='240,330,470'&&UI.w.it[1].sets[0].t===560,JSON.stringify(UI.w.it.slice(0,2).map(x=>x.sets.map(s=>s.t))));
  click('[data-a="wset"][data-i="0"][data-j="2"]');ok('undo removes t',!('t' in UI.w.it[0].sets[2]));done(0,2,500);
  const T=wTimes(UI.w),X0=UI.w.it[0],sd=(x,j)=>setDur(x,x.sets[j]);
  ok('set duration estimate',setDur({e:X0.e},{r:10})===(EXD(X0.e).t==='time'?10:30)*(EXD(X0.e).sd?2:1)+5&&setDur({e:X0.e},{r:0})===5);
  const eR=Math.round(((90-sd(X0,1))+(170-sd(X0,2)))/2),eL=240-sd(X0,0),eW=60-sd(UI.w.it[1],0);
  ok('lead minus set',T.lead===eL,T.lead);ok('rest avg minus set',T.rest===eR&&eR<130,T.rest);ok('change avg minus set',T.wech===eW&&eW<60,T.wech);ok('exercise time',T.by.get(0).dur===260&&T.by.get(0).rest===eR&&T.by.get(1).n===1&&T.span===320,JSON.stringify([...T.by]));
  ok('plan rest known',T.by.get(0).plan>0);
  off=620;click('.ptopbar [data-a="wfinish"]');ok('done page shows times',q('#view').textContent.includes('Bis zum ersten Satz')&&q('#view').textContent.includes(msx(eL))&&q('#view').textContent.includes('Pause zwischen Sätzen Ø')&&q('#view').textContent.includes(msx(eR))&&q('#view').textContent.includes('geschätzte Satzdauer'),q('#view').textContent.slice(0,500));
  click('.ptopbar [data-a="wsave"]');await wait(600);
  const sv=sessOf(t).slice(-1)[0];
  ok('t saved in sets',sv.x[0].s.map(z=>z.t).join()==='240,330,500'&&sv.x[1].s[0].t===560&&!('lt' in sv),JSON.stringify(sv.x[0].s));
  ok('no undefined in cloud',!JSON.stringify(cloud(mk)).includes('undefined'));
  const tx=sessText(t,sv);ok('claude text has times',tx.includes('Zeiten: bis erster Satz '+msx(eL)+' · erster bis letzter Satz 5:20')&&tx.includes('Pause Ø '+msx(eR))&&tx.includes('Wechsel Ø '+msx(eW))&&tx.includes('Zeit 4:20, Pause Ø '+msx(eR))&&tx.includes('ohne geschätzte Satzdauer'),tx);
  ok('history before excludes itself',histFor(sv.x[0].e,null,{d:t,st:sv.st}).length<histFor(sv.x[0].e).length);
  // Zusammenfassung ansehen
  ACT.wview({dataset:{d:t,id:sv.id}});
  ok('summary page',UI.page.t==='wsum'&&qa('.kpi').length===3&&q('#view').textContent.includes('Bis zum ersten Satz')&&q('#view').textContent.includes('Vorschlag fürs nächste Mal')&&!!q('[data-a="copysess"]')&&!q('.kpi span').textContent.includes('geschätzt'),q('#view').textContent.slice(0,300));
  ok('summary lists exercises with sets',qa('.tnxt.tex div').some(d=>d.textContent.includes(EXD(sv.x[0].e).n)));
  click('.ptopbar [data-a="wedit"]');ok('edit from summary',UI.page.t==='work'&&UI.w.edit===sv.id&&UI.w.it[0].sets[0].t===240);
  click('[data-a="wset"][data-i="0"][data-j="2"]');click('[data-a="wset"][data-i="0"][data-j="2"]');ok('edit: re-checked set has no time',UI.w.it[0].sets[2].t===undefined);
  typeIn('[data-ws="r"][data-i="0"][data-j="0"]','7');click('.ptopbar [data-a="wsave"]');await wait(400);
  ok('save in edit returns to summary',UI.page&&UI.page.t==='wsum'&&UI.page.id===sv.id&&UI.stack.length===0,JSON.stringify(UI.page));
  const sv2=sessOf(t).find(x=>x.id===sv.id);ok('edit keeps times',sv2.x[0].s[0].r===7&&sv2.x[0].s[0].t===240&&sv2.x[0].s[1].t===330&&!('t' in sv2.x[0].s[2]),JSON.stringify(sv2.x[0].s));
  click('.ptopbar [data-a="back"]');ok('back from summary',!UI.page);
  // Nachtragen: keine Zeiten, Minuten geschätzt
  const dl=addDays(t,-2);ACT.wstart({dataset:{day:PU().id,d:dl}});ok('late flag',UI.w.lt===1);
  click('[data-a="wset"][data-i="0"][data-j="0"]');click('[data-a="wset"][data-i="0"][data-j="1"]');ok('late sets have no t',UI.w.it[0].sets.every(s=>!('t' in s)));
  click('.ptopbar [data-a="wfinish"]');click('.ptopbar [data-a="wsave"]');await wait(400);
  const lv=sessOf(dl).slice(-1)[0];ok('late saved with lt',lv&&lv.lt===1&&lv.x[0].s.every(z=>!('t' in z)),JSON.stringify(lv));
  ACT.wview({dataset:{d:dl,id:lv.id}});ok('late summary: estimated, no times card',q('.kpi span').textContent.includes('geschätzt')&&!q('#view').textContent.includes('Bis zum ersten Satz'));
  click('.ptopbar [data-a="wedit"]');click('.ptopbar [data-a="wsave"]');await wait(300);ok('lt survives edit',sessOf(dl).find(x=>x.id===lv.id).lt===1);
  ACT.wview({dataset:{d:'2000-01-01',id:'nope'}});ok('missing session does not crash',!!q('#view'));
  // Aufräumen
  window.__now=null;for(const [d,id] of [[t,sv.id],[dl,lv.id]]){const e=dayEnsure(d);e.tr=e.tr.filter(z=>z.id!==id);if(!e.tr.length)delete e.tr;touch(mkey(d))}UI.page=null;UI.stack=[];render();
});
await step('notiz + aufwärmen',async()=>{
  const d0=t,base=Date.now();window.__now=()=>base;
  ACT.wstart({dataset:{day:PU().id,d:d0}});
  ok('warm card with 4 chips',!!q('.twu')&&qa('.twu .chip').length===4&&!!q('#wwu'));
  ok('note link per exercise',qa('[data-a="wnote"]').length===UI.w.it.filter(x=>x.k==='ex').length&&!q('.tnp'));
  click('[data-a="wwarm"][data-i="0"][data-j="0"]');
  ok('set 1 is warm',UI.w.it[0].sets[0].w===1&&q('[data-a="wwarm"][data-i="0"][data-j="0"]').textContent==='A'&&q('[data-a="wwarm"][data-i="0"][data-j="1"]').textContent==='1'&&UI.w.wt.includes('sets'));
  click('[data-a="wset"][data-i="0"][data-j="0"]');
  ok('warm done: no RIR row, clock still running',!q('.trir')&&!UI.w.fs&&UI.w.it[0].sets[0].done);
  ok('warm set does not count',wStats(UI.w).sets===0);
  window.__now=()=>base+8*60000+20000;
  click('[data-a="wset"][data-i="0"][data-j="1"]');
  ok('first working set stops warmup clock',UI.w.fs===base+8*60000+20000&&q('#wwu').textContent==='8:20');
  window.__now=()=>base+20*60000;await wait(700);ok('clock stays',q('#wwu').textContent==='8:20');
  ok('rir row only for working set',qa('.trir').length===1);
  ok('stats count working only',wStats(UI.w).sets===1);
  click('[data-a="wwu"][data-k="rad"]');click('[data-a="wwu"][data-k="mob"]');click('[data-a="wwu"][data-k="mob"]');
  ok('chips toggle',UI.w.wt.join()==='sets,rad'&&qa('.twu .chip.on').length===2);
  click('[data-a="wmore"][data-i="1"]');click('#sheet [data-a="waddwu"]');const w1=UI.w.it[1].sets;
  ok('added warm set at front',w1[0].w===1&&!w1[1].w&&(w1[0].k==null||w1[0].k<=(+w1[1].k||0)),JSON.stringify(w1[0])+JSON.stringify(w1[1]));
  click('[data-a="wnote"][data-i="1"]');ok('panel open',!!q('.tnp')&&qa('.tnp .chip').length===3);
  click('[data-a="wnote"][data-i="1"]');ok('panel closed again',!q('.tnp'));
  click('[data-a="wnote"][data-i="0"]');
  click('.tnp [data-a="wnq"][data-k="1"]');click('.tnp [data-a="wnq"][data-k="2"]');click('.tnp [data-a="wnq"][data-k="2"]');
  ok('chip on/off',UI.w.it[0].nq.join()==='1'&&qa('.tnp .chip.on').length===1&&qa('.tnp .chip.on')[0].textContent==='links/rechts ungleich');
  typeIn('[data-wn]','Griff nass');ok('free text stored',UI.w.it[0].nt==='Griff nass');
  click('[data-a="wnote"][data-i="0"]');ok('closed shows note line',q('.tnl')&&q('.tnl').textContent.includes('links/rechts ungleich · Griff nass')&&!q('.tnp'));
  await wait(500);
  ok('note + warm persisted locally',(()=>{const w=JSON.parse(localStorage.getItem(WKEY()));return w.it[0].nt==='Griff nass'&&w.wt.includes('rad')&&w.fs>0})());
  window.__now=()=>base+9*60000+20000;click('[data-a="wset"][data-i="0"][data-j="2"]');
  ok('times ignore warm set: lead = first working set',wTimes(UI.w)&&wTimes(UI.w).lead===500-setDur(UI.w.it[0],UI.w.it[0].sets.filter(z=>!z.w).find(z=>z.t===500))&&wTimes(UI.w).by.get(0).n===2,JSON.stringify(wTimes(UI.w)&&wTimes(UI.w).lead));
  click('.ptopbar [data-a="wfinish"]');const txt=q('#view').textContent;
  ok('summary shows warmup + notes',txt.includes('Aufwärmen')&&txt.includes('8 min')&&txt.includes('Rad')&&txt.includes('Notizen')&&txt.includes('Griff nass'),txt.slice(0,300));
  ok('kpi sets = working sets',+qa('.kpi b')[1].textContent===2);
  click('.ptopbar [data-a="wsave"]');await wait(600);
  const sv=sessOf(d0).find(x=>x.day===PU().id);
  ok('saved wu',sv&&sv.wu&&sv.wu.m===8&&sv.wu.t.join()==='sets,rad',JSON.stringify(sv&&sv.wu));
  ok('saved working sets separate from warm',sv.x[0].s.length===2&&sv.x[0].ws.length===1&&!('w' in sv.x[0].s[0]),JSON.stringify(sv.x[0]));
  ok('saved note',sv.x[0].nq.join()==='1'&&sv.x[0].n==='Griff nass');
  ok('no undefined in cloud',!JSON.stringify(cloud(mk)).includes('undefined'));
  const T=sessText(d0,sv);
  ok('claude text warmup',/Aufwärmen: 8 min · Aufwärmsätze · Rad/.test(T),T);
  ok('claude text warm sets + note',/Aufwärmsätze: .*kg × \d+/.test(T)&&/Notiz: links\/rechts ungleich · Griff nass/.test(T),T);
  const L=lastFor(sv.x[0].b,sv.x[0].e);ok('progression history ignores warm sets',L&&L.x.s.length===2);
  ACT.wview({dataset:{d:d0,id:sv.id}});const sm=q('#view').textContent;
  ok('saved summary shows warmup, notes, warm sets',sm.includes('Aufwärmen')&&sm.includes('8 min')&&sm.includes('Rad')&&sm.includes('Griff nass')&&sm.includes('Bis zum ersten Satz')&&/Aufwärmen: .*kg/.test(sm),sm.slice(0,400));
  ok('claude text keeps times without warm sets',T.includes('Zeiten: bis erster Satz '+msx(wTimes(wFromSess(d0,sv)).lead))&&wTimes(wFromSess(d0,sv)).lead===500-setDur(sv.x[0],sv.x[0].s.find(z=>z.t===500)),T);
  click('.ptopbar [data-a="back"]');
  window.__now=()=>base+30*60000;
  ACT.wstart({dataset:{day:PU().id,d:d0}});ok('note from last time shown',q('#view').textContent.includes('Notiz letztes Mal: links/rechts ungleich · Griff nass'));
  click('[data-a="wcancel"]');
  ACT.wedit({dataset:{d:d0,id:sv.id}});
  ok('edit restores warm/notes',UI.w.it[0].sets[0].w===1&&UI.w.it[0].sets[0].done&&UI.w.it[0].nt==='Griff nass'&&UI.w.wm===8&&UI.w.wt.join()==='sets,rad'&&q('#wwu').textContent==='8 min'&&qa('.tnl').length===1);
  ok('edit: working numbering',q('[data-a="wwarm"][data-i="0"][data-j="1"]').textContent==='1');
  click('.ptopbar [data-a="wsave"]');await wait(500);
  const s2=sessOf(d0).find(x=>x.id===sv.id);
  ok('edit keeps everything',s2.wu.m===8&&s2.x[0].ws.length===1&&s2.x[0].s.length===2&&s2.x[0].n==='Griff nass'&&s2.x[0].nq.join()==='1',JSON.stringify(s2.x[0]));
  ACT.wedit({dataset:{d:d0,id:sv.id}});click('[data-a="wwarm"][data-i="0"][data-j="0"]');ok('warm → working',!UI.w.it[0].sets[0].w);click('[data-a="wcancel"]');
  window.__now=null;const e0=dayEnsure(d0);e0.tr=e0.tr.filter(z=>z.id!==sv.id);touch(mkey(d0));UI.page=null;UI.stack=[];render();
  ACT.wstart({dataset:{day:PU().id,d:d0}});click('[data-a="wset"][data-i="0"][data-j="0"]');click('.ptopbar [data-a="wfinish"]');click('.ptopbar [data-a="wsave"]');await wait(500);
  const s3=sessOf(d0).find(x=>x.day===PU().id);
  ok('plain session without extras',s3&&!('ws' in s3.x[0])&&!('nq' in s3.x[0])&&!('n' in s3.x[0]),JSON.stringify(s3&&s3.x[0]));
  const e1=dayEnsure(d0);e1.tr=e1.tr.filter(z=>z.id!==s3.id);touch(mkey(d0));UI.page=null;UI.stack=[];render();
});
await step('supersatz + entfernen + notizfeld',async()=>{
  const d0=t,base=Date.now();window.__now=()=>base;
  ACT.wstart({dataset:{day:P().id,d:d0}});const nm=i=>EXD(UI.w.it[i].e).n,SW=EXD('swings').n,CA=EXD('carry').n;
  ok('ss: start order',UI.w.it[3].e==='swings'&&UI.w.it[4].e==='carry'&&!q('.tss'));
  ok('ss: more button per card',qa('[data-a="wmore"]').length===UI.w.it.length);
  click('[data-a="wmore"][data-i="3"]');ok('ss: sheet offers others + remove',qa('#sheet [data-a="wsson"]').length===5&&!!q('#sheet [data-a="wdelex"]')&&!!q('#sheet [data-a="ssperm"]'));
  click('#sheet [data-a="ssperm"]');click('#sheet [data-a="wsson"][data-j="4"]');await wait(30);
  ok('ss: linked in workout',UI.w.it[3].ss&&UI.w.it[3].ss===UI.w.it[4].ss&&qa('.tss').length===1&&qa('.tss .texc').length===2&&!q('#sheet .tsheet'));
  ok('ss: linked in plan',P().blocks[3].ss&&P().blocks[3].ss===P().blocks[4].ss);
  ok('ss: one pause wheel for the pair',qa('.tss [data-tw="rest"]').length===1&&q('.tss .trctl').textContent.includes('Pause je Runde'));
  ok('ss: head shows round',q('.tssh').textContent.includes('Runde 1 von 5'),q('.tssh').textContent);
  for(let i=0;i<3;i++)for(let j=0;j<UI.w.it[i].sets.length;j++)UI.w.it[i].sets[j].done=true;render();
  ok('ss: cur = first of pair',q('.tss .texc.cur [data-a="wmore"]')?.dataset.i==='3');
  window.__now=()=>base+60000;click('[data-a="wset"][data-i="3"][data-j="0"]');
  ok('ss: no rest after first exercise',UI.rest===null,JSON.stringify(UI.rest));
  ok('ss: cur moves to partner',q('.tss .texc.cur [data-a="wmore"]')?.dataset.i==='4'&&q('.tssh').textContent.includes('jetzt '+CA),q('.tssh').textContent);
  window.__now=()=>base+120000;click('[data-a="wset"][data-i="4"][data-j="0"]');
  ok('ss: rest after the round (pair pause)',UI.rest&&UI.rest.total===UI.w.it[4].rest,JSON.stringify(UI.rest));
  ok('ss: round 2',q('.tssh').textContent.includes('Runde 2')&&q('.tss .texc.cur [data-a="wmore"]')?.dataset.i==='3');
  window.__now=()=>base+200000;click('[data-a="wset"][data-i="3"][data-j="1"]');ok('ss: rest cleared when going on',UI.rest===null);
  window.__now=()=>base+250000;click('[data-a="wset"][data-i="4"][data-j="1"]');ok('ss: rest again',!!UI.rest);
  const TM=wTimes(UI.w);ok('ss: times – return to first = pause, switch inside not counted',TM&&TM.by.get(3).rest===80-setDur(UI.w.it[3],UI.w.it[3].sets.filter(z=>!z.w)[1])&&TM.by.get(3).plan===UI.w.it[4].rest,JSON.stringify(TM&&[...TM.by]));
  // Entfernen + Rückgängig
  click('[data-a="wmore"][data-i="0"]');click('#sheet [data-a="wdelex"]');await wait(30);
  ok('del: removed dips',UI.w.it.length===5&&UI.w.it[0].e!=='dips'&&!q('#sheet .tsheet')&&q('#toast').textContent.includes('entfernt'));
  ok('del: pair keeps link',UI.w.it[2].ss&&UI.w.it[2].ss===UI.w.it[3].ss&&qa('.tss').length===1);
  click('#toast [data-a="undo"]');ok('del: undo restores',UI.w.it.length===6&&UI.w.it[0].e==='dips'&&UI.w.it[0].sets.every(s=>s.done));
  click('[data-a="wmore"][data-i="4"]');ok('del: pair member sheet has unlink',!!q('#sheet [data-a="wssoff"]')&&!q('#sheet [data-a="wsson"]'));
  click('#sheet [data-a="wdelex"]');ok('del: removing partner dissolves pair',UI.w.it.length===5&&!UI.w.it[3].ss&&!q('.tss'));
  click('#toast [data-a="undo"]');ok('del: undo brings pair back',qa('.tss').length===1&&UI.w.it[4].e==='carry');
  // EMOM-freier Tag: Notizfeld
  click('[data-a="wnote"][data-i="3"]');const ta=q('textarea[data-wn]');
  ok('note: textarea',!!ta&&ta.tagName==='TEXTAREA'&&ta.rows>=2);
  const long='Griff wurde gegen Ende nass, nächstes Mal Kreide mitnehmen und Hüfte mehr strecken';
  typeIn('textarea[data-wn]',long+'\nzweite Zeile');ok('note: newline becomes space, full text kept',UI.w.it[3].nt===long+' zweite Zeile',UI.w.it[3].nt);
  ok('note: field grows (no horizontal scroll)',q('textarea[data-wn]').scrollWidth<=q('textarea[data-wn]').clientWidth+1&&q('textarea[data-wn]').offsetHeight>=64,q('textarea[data-wn]').offsetHeight);
  click('[data-a="wnote"][data-i="3"]');ok('note: closed line shows whole text',q('.tnl').textContent.includes('Kreide mitnehmen'));
  click('.ptopbar [data-a="wfinish"]');click('.ptopbar [data-a="wsave"]');await wait(600);
  const sv=sessOf(d0).filter(x=>x.day===P().id).pop();
  ok('ss: saved on both',sv&&sv.x[3].ss&&sv.x[3].ss===sv.x[4].ss&&sv.x[3].e==='swings'&&!sv.x[0].ss,JSON.stringify(sv&&sv.x.map(x=>x.ss||'')));
  ok('ss: cloud ok',!JSON.stringify(cloud(mk)).includes('undefined')&&cloud(mk).days[d0].tr.some(z=>z.id===sv.id&&z.x[3].ss));
  const TX=sessText(d0,sv);ok('ss: claude text',TX.includes(`Supersatz (abwechselnd, Pause erst nach der Runde): ${SW} + ${CA}`)&&TX.includes(`    ${SW}: `),TX);
  ACT.wview({dataset:{d:d0,id:sv.id}});ok('ss: summary marks pair',qa('.tssm').length===2&&q('.tssm').textContent.includes('Supersatz mit '+CA));
  click('.ptopbar [data-a="wedit"]');ok('ss: edit keeps pair',qa('.tss').length===1&&UI.w.it[3].ss===sv.x[3].ss);click('[data-a="wcancel"]');
  UI.page=null;UI.stack=[];render();
  // nächstes Training: Supersatz kommt aus dem Plan
  window.__now=()=>base+3600e3;ACT.wstart({dataset:{day:P().id,d:d0}});
  ok('ss: next workout linked from plan',qa('.tss').length===1&&UI.w.it[3].ss===UI.w.it[4].ss);
  click('[data-a="wmore"][data-i="3"]');click('#sheet [data-a="ssperm"]');click('#sheet [data-a="wssoff"]');
  ok('ss: unlink today + plan',!q('.tss')&&!UI.w.it[3].ss&&!P().blocks[3].ss&&!P().blocks[4].ss);
  click('[data-a="wcancel"]');if(UI.w)click('[data-a="wcancel"]');
  // Trainingstag: Verbinder
  go({t:'dayed',id:P().id});const nEx=P().blocks.filter(b=>b.k==='ex').length;
  ok('day: link buttons between exercises',qa('[data-a="blkss"]').length===nEx-1&&!q('.tlink.on'));
  click('[data-a="blkss"][data-i="1"]');ok('day: linked',P().blocks[1].ss&&P().blocks[1].ss===P().blocks[2].ss&&qa('.tlink.on').length===1);
  ok('day: superset shortens estimate',dayMin(P())<=dayMin({blocks:P().blocks.map(b=>({...b,ss:undefined}))}));
  click('[data-a="blkmv"][data-i="2"][data-dir="1"]');ok('day: moving apart dissolves',!P().blocks.some(b=>b.ss)&&!q('.tlink.on'));
  click('[data-a="blkmv"][data-i="3"][data-dir="-1"]');click('[data-a="blkss"][data-i="1"]');click('[data-a="blkss"][data-i="1"]');ok('day: unlink again',!P().blocks.some(b=>b.ss));
  await wait(900);ok('day: cloud training ok',!JSON.stringify(cloud('state').training).includes('undefined')&&!cloud('state').training.days[0].blocks.some(b=>b.ss));
  click('[data-a="back"]');
  window.__now=null;const e0=dayEnsure(d0);e0.tr=e0.tr.filter(z=>z.id!==sv.id);if(!e0.tr.length)delete e0.tr;touch(mkey(d0));UI.page=null;UI.stack=[];render();
});
await step('emom tag C',async()=>{
  ACT.wstart({dataset:{day:C().id,d:t}});ok('emom card',!!q('.temom')&&qa('.tdots button').length===10);
  click('[data-a="wemset"][data-i="0"]');ok('blk page emom',UI.page.t==='blk'&&UI.page.b.k==='emom');
  const sel=q('select[data-bk="n"]');sel.value='8';sel.dispatchEvent(new Event('change',{bubbles:true}));
  typeIn('.tw-in[data-tw="bv"]','01:30');ok('emom draft',UI.page.b.n===8&&UI.page.b.v===90);
  click('[data-a="bidel"][data-i="1"]');ok('only chin-ups',UI.page.b.it.length===1);
  click('[data-a="tpick"][data-m="blkemom"]:not([data-i])');click('#pk-list [data-a="pkset"][data-e="dips"]');ok('dips added again',UI.page.t==='blk'&&UI.page.b.it.length===2&&UI.page.b.it[1].e==='dips');
  typeIn('[data-bi="r"][data-i="1"]','5');click('.ptopbar [data-a="blksave"]');
  ok('template updated',C().blocks[0].n===8&&C().blocks[0].v===90&&C().blocks[0].it[1].r===5);
  ok('workout item updated',UI.page.t==='work'&&UI.w.it[0].n===8&&UI.w.it[0].v===90&&qa('.tdots button').length===8);
  ok('warmup clock runs before emom',!UI.w.fs);
  click('[data-a="wemgo"]');ok('emom start stops warmup clock',UI.w.it[0].run&&UI.w.fs>0&&q('.twu .hint').textContent.includes('gemessen'));
  click('[data-a="wemgo"]');ok('emom pause keeps warmup stopped',!UI.w.it[0].run&&UI.w.fs>0);
  click('[data-a="wemreset"]');ok('emom reset restarts warmup clock',!UI.w.fs);
  click('[data-a="wemdot"][data-k="0"]');click('[data-a="wemdot"][data-k="1"]');ok('manual rounds',UI.w.it[0].ok.filter(Boolean).length===2&&UI.w.it[0].r===2);
  ok('emom round stops warmup clock',UI.w.fs>0);
  click('[data-a="wemgo"]');ok('running',UI.w.it[0].run);const base=Date.now();window.__now=()=>base+92000;await wait(800);
  ok('round advanced by timer',UI.w.it[0].r===3&&UI.w.it[0].ok[2],JSON.stringify({r:UI.w.it[0].r,ok:UI.w.it[0].ok}));
  click('[data-a="wemgo"]');ok('paused',!UI.w.it[0].run);window.__now=null;
  click('.ptopbar [data-a="wfinish"]');click('.ptopbar [data-a="wsave"]');await wait(500);
  const s=sessOf(t).find(x=>x.day===C().id);ok('emom saved',s&&s.x[0].em&&s.x[0].em.ok.filter(Boolean).length===3&&s.x[0].em.it.length===2);
});
await step('EMOM hinzufügen: Trainingstag, laufendes Training, neuer Plan',async()=>{
  // 1) in einen Trainingstag, der noch keinen EMOM hat
  const D=P(),n0=D.blocks.length;UI.page=null;UI.stack=[];click('#tab-training');click('[data-a="tdays"]');click(`.tdaycard[data-id="${D.id}"]`);
  click('[data-a="tpick"][data-m="add"]');ok('emom: first entry when adding',q('#pk-list [data-a]').dataset.a==='pkemom'&&q('#pk-list [data-a]').textContent.includes('EMOM'));
  typeIn('#pk-q','emo');ok('emom: found by search',!!q('#pk-list [data-a="pkemom"]')&&!q('#pk-list').textContent.includes('Nichts gefunden'));
  typeIn('#pk-q','rudern');ok('emom: not in the way of other searches',!q('#pk-list [data-a="pkemom"]')&&qa('#pk-list .tlrow').length>0);
  typeIn('#pk-q','');click('#pk-list [data-a="pkemom"]');
  ok('emom: opens the form with sensible values',UI.page.t==='blk'&&UI.page.b.k==='emom'&&UI.page.b.it.length>=1&&UI.page.b.v>0&&q('.ptopbar h2').textContent==='EMOM');
  ok('emom: nothing saved before Sichern',D.blocks.length===n0);
  typeIn('.tw-in[data-tw="bv"]','02:00');{const x=q('select[data-bk="n"]');x.value='6';x.dispatchEvent(new Event('change',{bubbles:true}))}
  while(UI.page.b.it.length>1)click('[data-a="bidel"][data-i="1"]');
  click('[data-a="tpick"][data-m="blkemom"][data-i="0"]');click('#pk-list [data-a="pkset"][data-e="khbank"]');
  ok('emom: exercise can be changed',UI.page.t==='blk'&&UI.page.b.it[0].e==='khbank',UI.page.b.it[0].e);
  typeIn('[data-bi="r"][data-i="0"]','8');click('.ptopbar [data-a="blksave"]');await wait(700);
  const b=D.blocks[n0];ok('emom: at the end of the day',UI.page.t==='dayed'&&D.blocks.length===n0+1&&b.k==='emom'&&b.v===120&&b.n===6&&b.it[0].e==='khbank'&&b.it[0].r===8,JSON.stringify(b));
  ok('emom: in the cloud',cloud('state').training.days[0].blocks[n0]?.k==='emom');
  ok('emom: row in the day',qa('.tbrow')[n0].textContent.includes('EMOM'));
  click(`[data-a="blked"][data-i="${n0}"]`);ok('emom: can be opened again',UI.page.b.k==='emom'&&UI.page.i===n0);click('.ptopbar [data-a="back"]');
  // 2) startet mit im Training
  ACT.wstart({dataset:{day:D.id,d:t}});ok('emom: part of the workout',UI.w.it[n0].k==='emom'&&qa('.temom').length===1);
  // 3) nur für heute dazu
  click('[data-a="waddex"]');ok('emom: offered in a running workout',!!q('#pk-list [data-a="pkemom"]'));click('#pk-list [data-a="pkemom"]');click('.ptopbar [data-a="blksave"]');
  ok('emom: added for today only',UI.page.t==='work'&&UI.w.it.length===n0+2&&UI.w.it[n0+1].k==='emom'&&D.blocks.length===n0+1&&qa('.temom').length===2);
  const dots=qa('.tdots')[1].querySelectorAll('button');dots[0].click();ok('emom: round can be ticked',UI.w.it[n0+1].ok[0]===true);
  click('[data-a="wswap"][data-i="0"]');click('#sheet [data-a="swapsearch"]');ok('emom: not offered when swapping an exercise',!q('#pk-list [data-a="pkemom"]'));click('.ptopbar [data-a="back"]');
  UI.w=null;wClear();UI.page=null;UI.stack=[];D.blocks.splice(n0,1);touch('state');render();
  // 4) ganz neuer Plan mit leerem Tag
  const keep=clone(S.training);ACT.daynew();click('#sheet [data-a="daynew2"][data-v=""]');await wait(20);ok('emom: new day is empty and offers adding',UI.page.t==='dayed'&&TDAY(UI.page.id).blocks.length===0&&!!q('[data-a="tpick"][data-m="add"]'));
  const nid=UI.page.id;click('[data-a="tpick"][data-m="add"]');click('#pk-list [data-a="pkemom"]');click('.ptopbar [data-a="blksave"]');
  ok('emom: first block of a new day',UI.page.t==='dayed'&&TDAY(nid).blocks.length===1&&TDAY(nid).blocks[0].k==='emom');
  S.training=keep;UI.page=null;UI.stack=[];touch('state');render();
});
await step('letztes Mal: über alle Trainingstage',async()=>{
  const cb=C().blocks.find(b=>b.e==='facepull'),pb=PU().blocks.find(b=>b.e==='facepull'),d1=addDays(t,-6),d2=addDays(t,-3);
  const mk2=(d,id,day,b,k)=>{const e=dayEnsure(d);(e.tr||(e.tr=[])).push({id,day,n:'x',st:1,en:2,feel:null,x:[{b,e:'facepull',s:[{k,r:15}]}]});touch(mkey(d))};
  mk2(d1,'lf-c',C().id,cb.id,30);mk2(d2,'lf-p',PU().id,pb.id,35);
  const L=lastFor(cb.id,'facepull');
  ok('tag C uses newer pull session',L&&L.d===d2&&L.x.s[0].k===35,JSON.stringify(L&&{d:L.d,k:L.x.s[0].k}));
  ok('pull also sees it',lastFor(pb.id,'facepull').d===d2);
  ok('skip excludes session',lastFor(cb.id,'facepull','lf-p').d===d1);
  for(const [d,id] of [[d1,'lf-c'],[d2,'lf-p']]){const e=dayEnsure(d);e.tr=e.tr.filter(z=>z.id!==id);if(!e.tr.length)delete e.tr;touch(mkey(d))}
});
await step('day editor + picker + custom',async()=>{
  click('#tab-training');click('[data-a="tdays"]');ok('days page',UI.page.t==='days'&&qa('.tdaycard').length===3);
  click(`.tdaycard[data-id="${P().id}"]`);ok('day editor',UI.page.t==='dayed'&&qa('.tbrow').length===6);
  typeIn('#dy-n','Push A');ok('renamed',P().name==='Push A');
  click('[data-a="daycol"][data-v="p"]');ok('color',P().col==='p');click('[data-a="back"]');ok('days list dot follows color',q(`.tdaycard[data-id="${P().id}"]`).style.getPropertyValue('--c').trim()===TCOL.p);click(`.tdaycard[data-id="${P().id}"]`);
  click('[data-a="tpick"][data-m="add"]');click('[data-a="pkmu"][data-v="Beine"]');ok('muscle filter',qa('#pk-list .tlrow').length>5&&!qa('#pk-list b').some(b=>/Bankdrücken/.test(b.textContent)));
  click('#pk-list [data-a="pkset"][data-e="kreuzheben"]');ok('added',UI.page.t==='dayed'&&P().blocks.length===7&&P().blocks[6].e==='kreuzheben');
  click('[data-a="blkmv"][data-i="6"][data-dir="-1"]');ok('moved up',P().blocks[5].e==='kreuzheben');
  click('[data-a="blked"][data-i="5"]');ok('blk ex page',UI.page.t==='blk'&&!!q('.tw-in[data-tw="brest"]'));
  click('[data-a="bksets"][data-dir="1"]');typeIn('[data-bk="k"]','100');typeIn('[data-bk="lo"]','5');typeIn('[data-bk="hi"]','8');typeIn('#bk-note','Technik vor Gewicht');
  click('.ptopbar [data-a="blksave"]');const b=P().blocks[5];ok('block saved',b.p.length===4&&b.p.every(x=>x.k===100)&&b.lo===5&&b.hi===8&&b.note==='Technik vor Gewicht',JSON.stringify(b));
  click('[data-a="blked"][data-i="0"]');ok('dips: per-set start auto',UI.page.per===true&&qa('[data-bp="k"]').length===3);
  typeIn('[data-bp="k"][data-j="1"]','26');typeIn('[data-bp="r"][data-j="2"]','12');click('.ptopbar [data-a="blksave"]');
  ok('per-set saved',P().blocks[0].p[1].k===26&&P().blocks[0].p[2].r===12&&P().blocks[0].p[0].k===27.5,JSON.stringify(P().blocks[0].p));
  click('[data-a="blked"][data-i="2"]');ok('brustpresse: single start',UI.page.per===false&&!!q('[data-bk="k"]')&&!q('[data-bp="k"]'));
  click('[data-a="bkper"][data-v="1"]');ok('switch to per set',qa('[data-bp="k"]').length===3&&q('[data-bp="k"][data-j="2"]').value==='105');
  typeIn('[data-bp="k"][data-j="2"]','95');click('[data-a="bkper"][data-v="0"]');ok('back to equal uses set 1',UI.page.b.p.every(x=>x.k===105));
  click('[data-a="bkper"][data-v="1"]');typeIn('[data-bp="k"][data-j="2"]','95');click('.ptopbar [data-a="blksave"]');ok('drop set saved',P().blocks[2].p.map(x=>x.k).join()==='105,105,95');
  click('[data-a="tpick"][data-m="add"]');click('.ptopbar [data-a="cexnew"]');ok('custom form',UI.page.t==='cex');
  typeIn('#cx-n','Sandbag Clean');click('[data-a="cxm"][data-v="Beine"]');click('[data-a="cxm"][data-v="Rücken"]');click('[data-a="cxsd"]');
  typeIn('#cx-tp','Explosiv aus der Hüfte\nSack nah am Körper');click('.ptopbar [data-a="cexsave"]');
  const ce=Object.values(S.training.ex)[0];ok('custom saved',ce&&ce.n==='Sandbag Clean'&&ce.sd===1&&ce.tp.length===2&&ce.m.Beine===1);
  ok('back on picker with search',UI.page.t==='pick'&&qa('#pk-list b')[0]?.textContent.includes('Sandbag'));
  click('#pk-list .tlrow');ok('custom in day',P().blocks.length===8&&EXD(P().blocks[7].e).n==='Sandbag Clean');
  click('[data-a="back"]');click('[data-a="back"]');ok('back to training',!UI.page);
  click('[data-a="texl"]');ok('exercise list with own',q('#view').textContent.includes('Eigene Übungen')&&q('#view').textContent.includes('Sandbag Clean'));
  click('[data-a="exd"][data-e="dips"]');ok('detail kpis',qa('.kpi').length===3);click('[data-a="back"]');click('[data-a="back"]');
});
await step('training über mitternacht',async()=>{const nw=window.__now;window.__now=()=>pnAt(t,1420);ACT.wstart({dataset:{day:PU().id,d:t}});window.__now=()=>pnAt(t,1445);render();
  ok('Aufwärmuhr läuft nach Mitternacht weiter',UI.w.d===t&&q('#wwu')?.textContent==='25:00',UI.w.d+' '+q('#wwu')?.textContent);wClear();UI.page=null;UI.stack=[];window.__now=nw;render();
  const tr=S.training.habit,d=addDays(t,-3);S.habits.push(normHabit({id:'h-tr9',name:'Kraft',created:t}));S.training.habit='h-tr9';tickHabit(d,'tr');const x=H('h-tr9'),vor=x.created;setH(x,d,0);ok('nachgetragenes Training zieht das Anlegedatum nur vorübergehend vor',vor===d&&x.created===t,[vor,x.created]);
  S.habits=S.habits.filter(h=>h!==x);S.training.habit=tr;const e=dayGet(d);if(e?.h)delete e.h['h-tr9'];touch(mkey(d));touch('state');render()});
await step('zweite einheit am tag',async()=>{
  // Wunsch vom 24.12.2026: nach einem Training muss am selben Tag noch eins und ein Lauf gehen
  const k=mkey(t),alt=clone(LOGS[k]||null),altW=clone(S.training.weeks),ws=weekStart(t),w=wkEnsure(ws),e=dayEnsure(t);
  const zu=()=>{wClear();UI.page=null;UI.stack=[];sheet('');UI.tsel=null;click('#tab-training')},m=()=>q('#tmehr'),txt=()=>m()?.textContent||'';
  delete e.tr;delete e.run;delete e.ga;touch(k);w.d[wd(t)]=[P().id];zu();
  ok('mehr: geplant, noch nichts gemacht',txt()==='Anderes TrainingLauf eintragen',txt());
  const bisWolke=async f=>{for(let i=0;i<60&&!f();i++)await wait(50)},mach=async()=>{click('[data-a="wset"][data-i="0"][data-j="0"]');click('.ptopbar [data-a="wfinish"]');click('.ptopbar [data-a="wsave"]');await wait(200)};
  click('.thero [data-a="wstart"]');wAb(0);await wait(500);ok('mehr: läuft ein Training, kein zweiter Start',!UI.page&&!q('#tmehr [data-a="wfree"]')&&!!q('#tmehr [data-a="runnew"]'));wAuf();await wait(400);
  await mach();zu();ok('mehr: nach dem Training',sessOf(t).length===1&&txt()==='Weiteres TrainingLauf eintragen',txt());
  click('#tmehr [data-a="wfree"]');ok('mehr: Auswahl aller Tage',qa('.opt[data-a="wfree2"]').length===S.training.days.length);
  click(`.opt[data-a="wfree2"][data-day="${P().id}"]`);ok('mehr: derselbe Tag noch einmal, Werte von vorhin',UI.page.t==='work'&&UI.w.day===P().id&&!!UI.w.it[0].last);
  await mach();await bisWolke(()=>cloud(k)?.days?.[t]?.tr?.length===2);ok('mehr: beide gespeichert',sessOf(t).length===2&&new Set(sessOf(t).map(s=>s.id)).size===2&&cloud(k)?.days?.[t]?.tr?.length===2);
  zu();ok('mehr: zweites steht als zusätzlich da',qa('.thero').filter(x=>x.textContent.includes('zusätzlich')).length===1&&qa('.thero [data-a="wview"]').length===2);
  ok('mehr: Woche zählt beide',weekCounts(ws).kd>=2);
  click('#tmehr [data-a="runnew"]');typeIn('#rn-dur','3000');typeIn('#rn-km','5');click('.ptopbar [data-a="runsave"]');await wait(200);
  zu();ok('mehr: Lauf am selben Tag',runsOf(t).length===1&&sessOf(t).length===2&&txt()==='Weiteres TrainingWeiterer Lauf',txt());
  w.d[wd(t)]=['@L','@I'];render();ok('mehr: offener Lauf im Plan, kein doppelter Knopf',!q('#tmehr [data-a="runnew"]')&&!!q('.thero.run [data-a="runnew"]'));
  UI.tsel=addDays(t,1);w.d={0:[P().id],1:[P().id],2:[P().id],3:[P().id],4:[P().id],5:[P().id],6:[P().id]};wkEnsure(weekStart(UI.tsel)).d[wd(UI.tsel)]=[P().id];render();ok('mehr: morgen noch nicht',!m());
  S.training.weeks=altW;if(alt)LOGS[k]=alt;else delete LOGS[k];touch('state');touch(k);zu();await wait(300);
});
await step('freies training',async()=>{
  // Wunsch vom 24.12.2026: spontan trainieren und eine Übung nach der anderen aussuchen, ohne Trainingstag
  const k=mkey(t),alt=clone(LOGS[k]||null),altW=clone(S.training.weeks),altD=S.training.days,ws=weekStart(t),e=dayEnsure(t);
  const zu=()=>{wClear();UI.page=null;UI.stack=[];sheet('');UI.tsel=null;click('#tab-training')},knopf=()=>q('[data-a="waddex"]')?.textContent.trim(),titel=()=>q('.ptopbar h2')?.textContent;
  const fd=addDays(t,-45),fk2=mkey(fd),altF=clone(LOGS[fk2]||null);dayEnsure(fd).tr=[{id:'s-frei',day:'d-weg',n:'Alt',st:pdate(fd).getTime()+36e6,en:pdate(fd).getTime()+39e6,feel:1,x:[['bank',80],['dips',0],['squat',100],['latzug',70],['khbank',30],['chinup',10],['curls',35],['trizeps',30],['beinpresse',160],['plank',0]].map(([e,k],i)=>({b:'f'+i,e,pa:120,lo:6,hi:9,s:[{k,r:8},{k,r:7}]}))}];
  delete e.tr;delete e.run;delete e.ga;wkEnsure(ws).d={};zu();const vor=JSON.stringify(S.training.days),alle=allSess('tr').length;
  click('.thero.rest [data-a="wfree"]');ok('frei: steht oben in der Auswahl',q('#sheet .opt')?.dataset.a==='wfrei'&&qa('#sheet .opt[data-a="wfree2"]').length===S.training.days.length);
  click('#sheet [data-a="wfrei"]');await wait(30);ok('frei: gleich zur Auswahl',UI.page.t==='pick'&&UI.page.m==='wadd'&&titel()==='Erste Übung'&&UI.w.day===''&&UI.w.n==='Freies Training'&&!UI.w.it.length&&!q('#sheet .tsheet'));
  ok('frei: EMOM oben, dann zuletzt Gemachtes mit Stand',q('#pk-list [data-a]')?.dataset.a==='pkemom'&&qa('#pk-list .gh').map(x=>x.textContent).join()==='Zuletzt gemacht,Alle Übungen'&&/^\d.* · \d+\. /.test(q('#pk-list .tlrow small')?.textContent||''),q('#pk-list .tlrow small')?.textContent);
  const zl=qa('#pk-list .list')[1].querySelectorAll('.tlrow').length;ok('frei: höchstens acht',zl>0&&zl<=8,zl);
  click('.ptopbar [data-a="back"]');ok('frei: ohne Übung kein Beenden',UI.page.t==='work'&&knopf()==='Übung aussuchen'&&q('.blatt [data-a="wfinish"]').hidden&&q('#view').textContent.includes('Such dir die erste Übung aus'));
  ACT.wmin();await wait(500);ok('frei: Leiste sagt, was fehlt',q('.wb')?.textContent.includes('Freies Training')&&q('.wb').textContent.includes('Erste Übung aussuchen'),q('.wb')?.textContent);wAuf();await wait(500);
  click('[data-a="waddex"]');typeIn('#pk-q','latz');ok('frei: Suche',qa('#pk-list .list').length===1&&q('#pk-list b').textContent.startsWith('Latz'));click('#pk-list .tlrow');await wait(30);
  const x=UI.w.it[0],st=exStand('latzug')||exStd('latzug');ok('frei: Übung bringt ihren Stand mit',UI.page.t==='work'&&x.e==='latzug'&&x.rest===st.rest&&x.lo===st.lo&&x.sets.length===st.p.length&&knopf()==='Nächste Übung'&&!q('.blatt [data-a="wfinish"]').hidden);
  ok('frei: kein „für heute“',!qa('.btn').some(b=>/für heute/.test(b.textContent)));
  ACT.wstart({dataset:{day:P().id,d:t}});ok('frei: wird nicht ersetzt',UI.w.day===''&&UI.w.it.length===1&&UI.page.t==='work');
  wPersist();{const w0=UI.w;UI.w=null;UI.wTried=null;UI.rest=null;wRestore();ok('frei: übersteht einen Neustart',UI.w&&UI.w!==w0&&UI.w.day===''&&UI.w.it[0].e==='latzug');render()}
  x.sets.forEach((_,j)=>click(`[data-a="wset"][data-i="0"][data-j="${j}"]`));ok('frei: Pause läuft',!!UI.rest&&!!q('.trest'));
  click('[data-a="waddex"]');restbar();ok('frei: Pause auch beim Aussuchen sichtbar',titel()==='Nächste Übung'&&!!q('.trest'));
  ok('frei: schon dabei',![...qa('#pk-list .list')[1].querySelectorAll('.tlrow')].some(b=>b.dataset.e==='latzug')&&q('#pk-list .tlrow[data-e="latzug"]').textContent.includes('schon dabei'));
  click('[data-a="pkmu"][data-v="Bizeps"]');ok('frei: nach Muskel, ohne Zwischentitel',!q('#pk-list .gh')&&!q('#pk-list [data-a="pkemom"]')&&qa('#pk-list .tlrow').length>1);
  pickApply('curls');await wait(30);ok('frei: neue Übung ist im Bild',UI.w.it.length===2&&(()=>{const c=q('[data-a="wmore"][data-i="1"]').closest('.texc').getBoundingClientRect(),h=q('.ptopbar').getBoundingClientRect().bottom;return c.top>=h-1&&c.top<innerHeight*.6})());
  click('[data-a="wswap"][data-i="1"]');ok('frei: kein Plan, kein „dauerhaft ersetzen“',!q('#swperm')&&!!q('#sheet [data-a="swapto"]'));click('#sheet [data-a="swapto"]');ok('frei: getauscht ohne Hinweis',!UI.w.it[1].sw&&UI.w.it[1].e!=='curls'&&!q('#view').textContent.includes('heute getauscht'));
  const e2=UI.w.it[1].e;UI.w.it[1].sets.forEach((_,j)=>click(`[data-a="wset"][data-i="1"][data-j="${j}"]`));
  UI.rest={end:NOW()-10,total:90};q('#toast').textContent='';restbar();ok('frei: nach der letzten Pause kein „nächster Satz“',q('#toast').textContent==='Pause vorbei',q('#toast').textContent);
  click('.ptopbar [data-a="wfinish"]');ok('frei: heißt nach den Muskeln',titel()==='Rücken & Bizeps',titel());click('.ptopbar [data-a="wsave"]');await wait(30);
  for(let i=0;i<60&&cloud(k)?.days?.[t]?.tr?.length!==1;i++)await wait(50);const c=cloud(k).days[t].tr[0];
  ok('frei: gespeichert mit Pause und Bereich',c.day===''&&c.n==='Rücken & Bizeps'&&c.x.length===2&&c.x[0].pa===st.rest&&c.x[0].lo===st.lo&&c.x[1].e===e2,JSON.stringify(c));
  ok('frei: Trainingstage unverändert',JSON.stringify(S.training.days)===vor&&allSess('tr').length===alle+1);
  zu();const h=qa('.thero').find(b=>b.textContent.includes('Rücken & Bizeps'));ok('frei: Karte am Tag, nicht „zusätzlich“',!!h&&!h.textContent.includes('zusätzlich')&&!h.dataset.a);
  ok('frei: zählt als letztes Mal',lastFor('','latzug').d===t);
  const s=sessOf(t)[0];ACT.wedit({dataset:{d:t,id:s.id}});ok('frei: Bearbeiten',titel()==='Rücken & Bizeps'&&knopf()==='Übung, EMOM oder Komplex');click('[data-a="wmore"][data-i="1"]');click('#sheet [data-a="wdelex"]');click('.ptopbar [data-a="wsave"]');await wait(30);ok('frei: Name zieht mit',sessOf(t).length===1&&sessOf(t)[0].n==='Rücken'&&sessOf(t)[0].day==='');
  // Namen
  const W=L=>wName({day:'',n:'x',it:L.map(e=>({k:'ex',e,sets:[{done:true},{done:true}]}))});
  ok('frei: Namen',W(['bank'])==='Brust'&&W(['bank','squat','latzug'])==='Ganzkörper'&&W([])==='Freies Training'&&wName({day:'',it:[{k:'emom',n:4,ok:[true,true,true,true],its:[{e:'chinup'},{e:'dips'}]}]}).includes('Rücken')&&wName({day:'d',n:'Push',it:[]})==='Push',[W(['bank']),W(['bank','squat','latzug'])].join('|'));
  // nachtragen und ganz ohne Trainingstage
  const g=addDays(t,-1),kg=mkey(g),altG=clone(LOGS[kg]||null);if(dayGet(g))delete dayGet(g).tr;ACT.wfrei({dataset:{d:g}});ok('frei: nachtragen',UI.w.lt===1&&UI.w.d===g);pickApply('latzug');click('[data-a="wset"][data-i="0"][data-j="0"]');const m1=wMins(UI.w);click('[data-a="wset"][data-i="0"][data-j="1"]');ok('frei: geschätzte Minuten aus den Sätzen',m1>=5&&wMins(UI.w)>=m1&&wMins(UI.w)<30,m1+' '+wMins(UI.w));
  zu();S.training.days=[];ACT.wfree({dataset:{d:t}});ok('frei: geht ganz ohne Trainingstage',qa('#sheet .opt').length===1&&!!q('#sheet [data-a="wfrei"]'));click('#sheet [data-a="wfrei"]');ok('frei: startet ohne Trainingstage',UI.page.t==='pick'&&UI.w.day==='');
  S.training.days=altD;S.training.weeks=altW;if(altF)LOGS[fk2]=altF;else delete LOGS[fk2];if(alt)LOGS[k]=alt;else delete LOGS[k];if(kg!==k){if(altG)LOGS[kg]=altG;else delete LOGS[kg]}touch('state');touch(k);zu();await wait(300);
});
await step('runs',async()=>{
  click('#tab-training');ok('big header',q('.head h1')?.textContent==='Training'&&parseFloat(getComputedStyle(q('.head h1')).fontSize)>=30);click('.thero [data-a="runnew"]');ok('run page easy',UI.page.t==='run'&&UI.page.r.t==='easy');
  await wait(400);{const di=q('#rn-d'),card=di.closest('.card');ok('date field inside card',di.getBoundingClientRect().right<=card.getBoundingClientRect().right+0.5,di.getBoundingClientRect().right+' '+card.getBoundingClientRect().right)}
  ok('format placeholders',q('#rn-dur').placeholder==='h:mm:ss'&&q('#rn-hr').placeholder==='–');
  typeIn('#rn-dur','10130');ok('auto clock',q('#rn-dur').value==='1:01:30');
  typeIn('#rn-km','8,1');typeIn('#rn-hr','146');ok('pace live',q('#rn-pace').textContent==='7:36',q('#rn-pace').textContent);
  ok('hr ok',q('#rn-hrok').textContent.includes('unter 150'));
  click('.ptopbar [data-a="runsave"]');await wait(300);const r=runsOf(t)[0];ok('run saved',r&&r.dur===3690&&r.km===8.1&&r.hr===146&&r.t==='easy',JSON.stringify(r));
  ok('hero run done',qa('.thero.run').some(m=>m.textContent.includes('8,1 km')&&m.textContent.includes('Lauf ansehen')),qa('.thero.run').map(m=>m.textContent).join('|'));
  click('[data-a="truns"]');ok('runs page',UI.page.t==='runs'&&qa('.tkm .pbcol small').length===8&&q('.tkm .pbcol small').textContent.startsWith('KW '));
  click('.ptopbar [data-a="runnew"]');click('[data-a="rtype"][data-v="iv"]');click('[data-a="ivp"][data-v="6x400"]');
  ok('6 rows, time column',qa('.tivrow:not(.hd)').length===6&&q('.tivrow.hd').textContent.includes('Zeit'));
  typeIn('[data-iv="0"][data-f="v"]','152');ok('interval time formatted + pace',q('[data-iv="0"][data-f="v"]').value==='1:52'&&q('#ivp-0').textContent==='= 4:40 /km',q('#ivp-0').textContent);
  typeIn('[data-iv="0"][data-f="h"]','165');
  click('[data-a="ivp"][data-v="own"]');typeIn('[data-io="n"]','2');ok('own 2 rows',qa('.tivrow:not(.hd)').length===2);
  click('[data-a="ivu"][data-v="min"]');typeIn('[data-io="len"]','20');ok('own 20 min pace column',q('.tivrow.hd').textContent.includes('Pace')&&q('.tivrow .lb b').textContent.includes('20 min'));
  typeIn('[data-iv="0"][data-f="v"]','455');typeIn('#rn-dur','4600');typeIn('#rn-km','8,4');typeIn('[data-io="pz"]','3 min gehen');
  click('.ptopbar [data-a="runsave"]');await wait(300);const iv=runsOf(t).find(x=>x.t==='iv');
  ok('interval saved',iv&&iv.iv.n===2&&iv.iv.len===20&&iv.iv.u==='min'&&iv.iv.r[0].v==='4:55'&&iv.iv.pz==='3 min gehen',JSON.stringify(iv&&iv.iv));
  ok('back on runs page',UI.page.t==='runs');
  await wait(600);ok('runs in cloud',cloud(mk)?.days?.[t]?.run?.length===2);
  click('.swipe .trow[data-a="runedit"]');ok('edit run',UI.page.t==='run'&&!!UI.page.r.id);typeIn('#rn-hr','150');click('.ptopbar [data-a="runsave"]');
  q('.swipe-actions [data-a="rundelq"]').click();await wait(50);ok('run deleted',runsOf(t).length===1);click('[data-a="undo"]');ok('run undo',runsOf(t).length===2);
  click('[data-a="back"]');
});
await step('settings + statistik tab',async()=>{
  UI.page=null;UI.stack=[];click('#tab-heute');click('[data-a="settings"]');click('[data-a="tset"]');ok('settings page',UI.page.t==='tset'&&!!q('#ts-h'));
  click('[data-a="thr"][data-dir="-1"]');ok('hr 149',S.training.hr===149);click('[data-a="thr"][data-dir="1"]');
  const sel=q('#ts-h');sel.value='-';sel.dispatchEvent(new Event('change',{bubbles:true}));ok('habit none',S.training.habit==='-'&&trHabit('tr')===null);
  sel.value='';sel.dispatchEvent(new Event('change',{bubbles:true}));click('[data-a="back"]');
  UI.page=null;UI.stack=[];click('#tab-habits');ok('statistics are part of Habits',q('h1').textContent==='Habits'&&!!q('.bars')&&!!q('.cal'));
});
await step('restore running workout',async()=>{
  click('#tab-training');ACT.wstart({dataset:{day:PU().id,d:t}});click('[data-a="wset"][data-i="0"][data-j="0"]');
  const saved=localStorage.getItem(lsKey()+':wo');UI.w=null;UI.wTried=null;UI.page=null;UI.stack=[];render();
  ok('bar after restore',!!q('#wbar .wb')&&UI.w&&UI.w.day===PU().id&&!!saved);
  click('#wbar .wb');ok('resumed with set done',UI.page.t==='work'&&UI.w.it[0].sets[0].done);
  click('[data-a="wcancel"]');ok('arm first',UI.w&&q('[data-a="wcancel"]').classList.contains('arm'));
  click('[data-a="wcancel"]');ok('discarded',!UI.w&&!localStorage.getItem(lsKey()+':wo'));
});
// Stand einer Übung: egal an welchem Tag sie dazukommt, es gilt das letzte Mal
await step('stand der übung',async()=>{
  const keep=clone(S.training),d1=addDays(t,-40),k1=mkey(d1),bp=()=>P().blocks.find(b=>b.e==='brustpresse'),cp=()=>C().blocks.find(b=>b.e==='brustpresse');
  UI.page=null;UI.stack=[];click('#tab-training');for(const d of Object.values(LOGS))for(const x of Object.values(d.days||{}))if(Array.isArray(x.tr))for(const q of x.tr)q.x=(q.x||[]).filter(z=>!['brustpresse','bank','goblet'].includes(z.e));
  if(!bp())P().blocks.push(normBlock({k:'ex',e:'brustpresse',p:TP(3,105,10),lo:8,hi:12,rest:90}));Object.assign(bp(),{rest:150,lo:6,hi:9,note:'Sitz auf 4'});delete bp().ss;
  const e1=dayEnsure(d1);e1.tr=[{id:'st-1',day:P().id,n:'Push',st:pdate(d1).getTime(),en:pdate(d1).getTime()+3e6,feel:1,x:[{b:bp().id,e:'brustpresse',s:[{k:110,r:9},{k:110,r:8},{k:107.5,r:8}],nq:[],n:'Griff eng'}]}];
  // neuer Trainingstag
  S.training.days.push({id:'d-neu',name:'Neu',sub:'',col:'b',blocks:[]});const N=()=>TDAY('d-neu');
  go({t:'dayed',id:'d-neu'});click('[data-a="tpick"][data-m="add"]');pickApply('brustpresse');const b=N().blocks[0];
  ok('stand: added to a day with weight, pause, range and note',b.rest===150&&b.lo===6&&b.hi===9&&b.note==='Sitz auf 4'&&b.p.map(x=>x.k+'×'+x.r).join()==='110×9,110×8,107.5×8',JSON.stringify(b));
  ok('stand: says from when',$('#toast').textContent.includes('Stand vom '+pdate(d1).getDate()+'.'),$('#toast').textContent);
  // Übung ohne Verlauf: wie bisher
  click('[data-a="tpick"][data-m="add"]');pickApply('goblet');ok('stand: unknown exercise keeps defaults',exRoh(N().blocks[1])&&N().blocks[1].rest===90&&!$('#toast').textContent.includes('Stand'),JSON.stringify(N().blocks[1]));
  // früher angelegter Baustein mit Vorgaben zieht nach, ein eingestellter bleibt
  N().blocks=[normBlock({k:'ex',id:'b-roh',e:'brustpresse',p:TP(3,null,10),lo:8,hi:12,rest:90}),normBlock({k:'ex',id:'b-fest',e:'bank',p:TP(4,60,5),lo:5,hi:5,rest:180})];
  UI.page=null;UI.stack=[];ACT.wstart({dataset:{day:'d-neu',d:t}});
  ok('stand: untouched block follows when the training starts',UI.w.it[0].rest===150&&UI.w.it[0].lo===6&&UI.w.it[0].sets[0].k===110&&TDAY('d-neu').blocks[0].rest===150,JSON.stringify(UI.w.it[0]));
  ok('stand: configured block stays',UI.w.it[1].rest===180&&UI.w.it[1].sets.length===4&&cp().rest===90);wClear();UI.page=null;UI.stack=[];
  // im laufenden Training hinzugefügt
  ACT.wstart({dataset:{day:PU().id,d:t}});click('[data-a="waddex"]');pickApply('brustpresse');const x=UI.w.it[UI.w.it.length-1];
  ok('stand: added while training',x.e==='brustpresse'&&x.rest===150&&x.lo===6&&x.hi===9&&x.sets.map(s=>s.k+'×'+s.r+s.done).join()==='110×9false,110×8false,107.5×8false'&&x.ln==='Griff eng'&&x.lf===1&&x.note==='Sitz auf 4'&&x.b.startsWith('w-'),JSON.stringify(x));
  const kart=qa('.texc').at(-1);ok('stand: card shows last time and suggestion',kart.textContent.includes('Letztes Mal: 110 · 110 · 107,5 kg × 9 · 8 · 8')&&!!kart.querySelector('.tsug svg'),kart.textContent.slice(0,200));
  // Pause geändert: gilt an jedem Tag, im Supersatz nicht
  const i=UI.w.it.length-1;C().blocks.push(normBlock({k:'ex',id:'b-s1',e:'brustpresse',p:TP(2,50,10),lo:8,hi:12,rest:30,ss:'q'}),normBlock({k:'ex',id:'b-s2',e:'curls',p:TP(2,50,10),lo:8,hi:12,rest:45,ss:'q'}));
  typeIn(`.tw-in[data-tw="rest"][data-i="${i}"]`,'02:10');await wait(30);
  ok('stand: pause changed on every day',x.rest===130&&bp().rest===130&&cp().rest===130&&N().blocks[0].rest===130&&blockOf(C().id,'b-s1').rest===30,[x.rest,bp().rest,cp().rest,N().blocks[0].rest,blockOf(C().id,'b-s1').rest].join());
  ok('stand: tells that it applies everywhere',$('#toast').textContent==='Brustpresse: 2:10 Pause gilt jetzt an jedem Tag',$('#toast').textContent);
  // getauscht: Pause und Bereich der neuen Übung, der Baustein der alten bleibt unberührt
  const o=clone(PU().blocks[1]);swapTo(UI.w.it[1],'brustpresse',false);const y=UI.w.it[1];ok('stand: swapped exercise brings its own pause',y.rest===130&&y.lo===6&&y.sets[0].k===110&&y.sw,JSON.stringify(y));
  render();typeIn('.tw-in[data-tw="rest"][data-i="1"]','02:20');await wait(20);ok('stand: pause of a swapped exercise never lands on the old one',PU().blocks[1].rest===o.rest&&bp().rest===140,PU().blocks[1].rest+' '+bp().rest);
  swapTo(y,o.e,false);ok('stand: swapped back = block again',y.rest===o.rest&&y.lo===o.lo&&y.hi===o.hi&&!y.sw,JSON.stringify(y));
  // nur für heute gemacht: Pause und Bereich merkt sich die Einheit
  UI.w.it=[];render();click('[data-a="waddex"]');TDAY('d-neu').blocks=[];pickApply('bank');const z=UI.w.it[0];z.rest=200;z.lo=3;z.hi=5;z.sets.forEach((s,j)=>{s.k=80;s.r=5-j});render();
  for(const c of qa('[data-a="wset"]'))q(`[data-a="wset"][data-i="0"][data-j="${c.dataset.j}"]`).click();
  const sv=wSave();ok('stand: session remembers pause and range',sv.x[0].pa===200&&sv.x[0].lo===3&&sv.x[0].hi===5&&!JSON.stringify(sv).includes('undefined'),JSON.stringify(sv.x[0]));
  const n=exNeu('bank');ok('stand: next time from that session',n.rest===200&&n.lo===3&&n.hi===5&&n.p.map(s=>s.k+'×'+s.r).join()==='80×5,80×4,80×3',JSON.stringify(n));
  ok('stand: summary shows the pause of that day',wFromSess(t,sv).it[0].rest===200&&wFromSess(t,sv).it[0].hi===5);
  // Baustein: Übung wechseln, Pause ändern
  go({t:'dayed',id:C().id});const ci=C().blocks.findIndex(b=>b.id==='b-s2'),cb=C().blocks.findIndex(b=>b.k==='ex'&&!b.ss);ACT.blked({dataset:{i:cb}});click('[data-a="tpick"][data-m="blkex"]');pickApply('bank');
  ok('stand: block editor takes it over',UI.page.t==='blk'&&UI.page.b.rest===200&&UI.page.b.hi===5&&UI.page.b.p[0].k===80,JSON.stringify(UI.page.b));click('[data-a="back"]');
  UI.page=null;UI.stack=[];go({t:'dayed',id:P().id});ACT.blked({dataset:{i:P().blocks.indexOf(bp())}});UI.page.b.rest=175;click('[data-a="blksave"]');ok('stand: pause from the plan reaches the other days',bp().rest===175&&C().blocks.filter(b=>b.e==='brustpresse'&&!b.ss).every(b=>b.rest===175)&&$('#toast').textContent.includes('2:55 Pause gilt jetzt an jedem Tag'),$('#toast').textContent);
  const e2=dayGet(t);e2.tr=(e2.tr||[]).filter(s=>s.id!==sv.id);if(!e2.tr.length)delete e2.tr;delete e1.tr;S.training=normTraining(keep);touch('state');touch(mk);touch(k1);UI.page=null;UI.stack=[];click('#tab-training');
});
// Training verkleinern: überall hin, ohne dass es endet
await step('training verkleinern',async()=>{
  UI.page=null;UI.stack=[];click('#tab-training');document.querySelector('.wrap').style.minHeight='3000px';window.scrollTo(0,220);ACT.wstart({dataset:{day:P().id,d:t}});
  ok('mini: no way to discard in the header',!q('.ptopbar [data-a="wcancel"]')&&!!q('.ptopbar [data-a="wmin"]')&&!!q('.blatt>.btn.danger[data-a="wcancel"]')&&!q('#wbar .wb'));
  click('[data-a="wset"][data-i="0"][data-j="0"]');const it=JSON.stringify(UI.w.it);window.scrollTo(0,300);await wait(30);
  click('[data-a="wmin"]');click('[data-a="wmin"]');await wait(420);
  ok('mini: back on the page before, training goes on',!UI.page&&UI.tab==='training'&&JSON.stringify(UI.w.it)===it&&!!localStorage.getItem(lsKey()+':wo')&&ZUG===null,JSON.stringify(UI.page));
  const wb=()=>q('#wbar .wb');ok('mini: bar shows exercise, set and pause',wb()&&wb().querySelector('.tx b').textContent===EXD(UI.w.it[0].e).n&&/^Satz 2 von 3 · .* × \d+$/.test(wb().querySelector('.tx span').textContent)&&wb().querySelector('small').textContent==='Pause'&&/^\d:\d\d$/.test(wb().querySelector('.num').textContent),wb()&&wb().textContent);
  ok('mini: bar sits on the tab bar',Math.abs(q('#wbar').getBoundingClientRect().bottom-q('.tabbar').getBoundingClientRect().top)<=2,q('#wbar').getBoundingClientRect().bottom+' '+q('.tabbar').getBoundingClientRect().top);
  for(const n of tabOrder()){click('#tab-'+n);if(!wb()){ok('mini: bar on '+n,false)}}
  for(const p of [{t:'thist',f:''},{t:'exl'},{t:'days'},{t:'dayed',id:P().id},{t:'runs'},{t:'mehr'}]){UI.page=null;UI.stack=[];go(p);if(!wb()||q('.blatt').getBoundingClientRect().bottom<innerHeight-1)ok('mini: bar on '+p.t,false)}
  ok('mini: bar on every tab and page',!!wb());
  UI.page=null;UI.stack=[];go({t:'exl'});go({t:'exd',e:'brustpresse'});click('#wbar .wb');await wait(30);
  ok('mini: tap returns to the same place',UI.page.t==='work'&&Math.abs(scrollY-300)<3&&!wb()&&JSON.stringify(UI.w.it)===it,UI.page.t+' '+scrollY);
  await wait(450);click('[data-a="wmin"]');await wait(420);ok('mini: leads back to the page being compared',UI.page&&UI.page.t==='exd'&&UI.stack.length===1&&UI.stack[0].t==='exl',JSON.stringify([UI.page,UI.stack]));
  // aus dem Training heraus geöffnet: Leiste führt zurück, ohne Seiten zu stapeln
  click('#wbar .wb');await wait(20);const n0=UI.stack.length;go({t:'exd',e:'dips'});ok('mini: pause visible on history opened from the training',!!wb());click('#wbar .wb');await wait(20);ok('mini: no pile of pages',UI.page.t==='work'&&UI.stack.length===n0,UI.stack.length+' '+n0);
  click('[data-a="waddex"]');ok('mini: hidden while choosing an exercise',UI.page.t==='pick'&&!wb());click('[data-a="back"]');ok('mini: back keeps the place',UI.page.t==='work'&&Math.abs(scrollY-300)<3,scrollY);
  // Pausenende woanders
  click('[data-a="wmin"]');await wait(420);document.body.classList.remove('tflash');UI.rest={end:Date.now()-5,total:90};await wait(600);
  ok('mini: end of the pause is heard elsewhere',!UI.rest&&document.body.classList.contains('tflash')&&$('#toast').textContent.startsWith('Pause vorbei – weiter mit '),$('#toast').textContent);
  ok('mini: then shows how long you train',wb().querySelector('small').textContent==='Dauer');
  // Neustart der App: Training und Pause sind noch da
  UI.rest={end:Date.now()+60000,total:90};wPersist();UI.w=null;UI.rest=null;UI.wTried=null;UI.page=null;UI.stack=[];UI.tab='heute';render();ok('mini: survives a restart with its pause',!!wb()&&!!UI.w&&!UI.w.rs&&UI.rest&&UI.rest.total===90);
  // Vergleichen ja, altes Training ändern nein
  const alt=allSess('tr')[0];if(alt){ACT.wview({dataset:{d:alt.d,id:alt.s.id}});ok('mini: summaries open',UI.page.t==='wsum'&&!!wb());const w=UI.w;click('.ptopbar [data-a="wedit"]');ok('mini: running workout is safe from editing',UI.w===w&&UI.page.t==='wsum')}
  ACT.wstart({dataset:{day:PU().id,d:t}});ok('mini: a second start leads to the running one',UI.page.t==='work'&&UI.w.day===P().id);
  // Verwerfen: zweimal tippen, mit Rückgängig
  click('[data-a="wcancel"]');ok('mini: discard asks',!!UI.w&&q('[data-a="wcancel"]').textContent==='Wirklich verwerfen?');const W=UI.w;click('[data-a="wcancel"]');ok('mini: bar gone after discarding',!UI.w&&!wb()&&!document.body.classList.contains('wlauf'));
  click('#toast [data-a="undo"]');ok('mini: discarding can be undone',UI.w===W&&!!wb()&&!!localStorage.getItem(lsKey()+':wo'));wClear();
  // noch nichts gemacht: ein anderes Training darf es ablösen
  ACT.wstart({dataset:{day:P().id,d:t}});ACT.wstart({dataset:{day:PU().id,d:t}});ok('mini: untouched training gives way',UI.w.day===PU().id);wClear();UI.page=null;UI.stack=[];document.querySelector('.wrap').style.minHeight='';click('#tab-training');
});
await step('training vergessen',async()=>{
  const mittag=pdate(t).getTime()+432e5-Date.now(),now0=()=>mittag+Date.now(),um=m=>{const z=UI.w.st+m*60000,r=Date.now();window.__now=()=>z+(Date.now()-r)},T=()=>$('#toast').hidden?'':$('#toast').textContent,lauf=()=>cloud('lauf');
  const los=async()=>{window.__now=now0;UI.page=null;UI.stack=[];click('#tab-heute');ACT.wstart({dataset:{day:P().id,d:t}});await wait(40)},satz=j=>click(`[data-a="wset"][data-i="0"][data-j="${j}"]`);
  await los();ok('lauf: cloud knows about the running workout',lauf()&&lauf().st===UI.w.st&&lauf().n===UI.w.n&&!!lauf().g&&Object.keys(lauf()).length===3,JSON.stringify(lauf()));
  satz(0);um(58);satz(1);UI.rest=null;$('#toast').hidden=true;await wait(600);ok('forgotten: quiet before 60 minutes',!T()&&!FEN&&UI.w.er==null);
  um(60.1);await wait(600);ok('forgotten: short note at 60 while training',T()==='Dein Training läuft seit 60 Min.'&&!FEN&&UI.w.er===0,T());
  $('#toast').hidden=true;await wait(600);ok('forgotten: only once',!T());
  um(76);satz(2);UI.rest=null;await wait(600);ok('forgotten: again after 15 minutes',T()==='Dein Training läuft seit 76 Min.',T());
  // nichts passiert: Fenster, auch auf einer anderen Seite
  click('[data-a="wmin"]');await wait(420);um(92);await wait(600);const F=()=>q('#fenster .fen');
  ok('forgotten: asks when nothing happened for 15 minutes',F()&&F().dataset.tone==='rot'&&F().textContent.includes('läuft seit 92 Min. Dein letzter Satz war um '+uhrz(UI.w.st+76*60000)),F()&&F().textContent);
  click('#fenster .btn:not(.pri)');await wait(250);ok('forgotten: go on',!FEN&&!!UI.w&&UI.w.er===2);await wait(600);ok('forgotten: rests until the next quarter',!FEN);
  um(135);await wait(600);ok('forgotten: hours from 100 minutes on',F()&&F().textContent.includes('läuft seit 2:15 h. Dein'),F()&&F().textContent);
  click('#fenster .btn.pri');await wait(60);ok('forgotten: end counts up to the last set',UI.page&&UI.page.t==='wdone'&&!FEN&&q('.kpi b').textContent==='76'&&q('.wbis').textContent.includes('bis zum letzten Satz um '+uhrz(UI.w.st+76*60000)),q('.kpis').textContent);
  click('[data-a="wbis"]');ok('forgotten: can count until now',q('.kpi b').textContent==='135'&&q('.wbis').textContent.startsWith('Gezählt bis jetzt'),q('.kpis').textContent);click('[data-a="wbis"]');
  um(151);await wait(600);ok('forgotten: also asks when only saving is left',F()&&q('#fenster .btn.pri').textContent==='Training speichern',F()&&F().textContent);
  const st0=UI.w.st;click('#fenster .btn.pri');await wait(60);const x=sessOf(t).find(z=>z.st===st0);ok('forgotten: saved with the real length',x&&x.en-x.st===76*60000&&!UI.w&&lauf().st===0,JSON.stringify([x&&(x.en-x.st)/60000,lauf()]));
  if(x){const e=dayGet(t);e.tr=e.tr.filter(z=>z!==x);touch(mkey(t))}
  // gleich nach dem letzten Satz: Zeit bis jetzt, keine Frage
  await los();satz(0);UI.rest=null;um(9);UI.rest=null;ACT.wfinish();ok('finish soon after the last set: until now',!q('.wbis')&&q('.kpi b').textContent==='9',q('.kpis').textContent);back();
  // ohne Satz gestartet und vergessen
  wClear();await los();um(61);await wait(600);ok('forgotten without a set: offers to discard',F()&&F().textContent.includes('noch keinen Satz abgehakt')&&q('#fenster .btn.pri').textContent==='Training verwerfen');
  click('#fenster .btn.pri');await wait(40);ok('forgotten: discarded, with undo, cloud knows',!UI.w&&!FEN&&T().startsWith('Training verworfen')&&lauf().st===0);
  click('#toast [data-a="undo"]');await wait(40);ok('undo tells the cloud again',!!UI.w&&lauf().st===UI.w.st);
  // Schalter aus
  UI.w.er=null;ACT.trem();um(80);await wait(600);ok('switch off: no reminder, nothing in the cloud',!FEN&&UI.w.er==null&&lauf().st===0&&S.training.rem===false&&normTraining(clone(S.training)).rem===false&&normTraining({days:[]}).rem===true);
  ACT.trem();fenZu(true);UI.w.er=99;
  // erst Tage später wieder geöffnet: Sätze sind noch da
  ACT.wresume();satz(0);const w=clone(UI.w);w.d=addDays(t,-3);w.st=NOW()-3*864e5;w.er=null;w.it[0].sets[0].t=1800;w.la=0;wClear();await wait(20);window.__now=now0;localStorage.setItem(lsKey()+':wo',JSON.stringify(w));UI.wTried=null;UI.page=null;UI.stack=[];click('#tab-heute');await wait(700);
  ok('forgotten for days: nothing is lost',!!UI.w&&F()&&F().textContent.includes('vom '+fmtShort(w.d)+' läuft noch')&&wMins(UI.w)===30,F()&&F().textContent);fenZu(true);
  w.it.forEach(z=>z.sets&&z.sets.forEach(q=>q.done=false));wClear();localStorage.setItem(lsKey()+':wo',JSON.stringify(w));UI.wTried=null;render();ok('old workout without a set is dropped',!UI.w);
  // ein anderes Gerät trainiert: nicht anfassen
  __store.set('users/u1/data/lauf',{st:NOW()-6e5,n:'Pull',g:'anderes'});__emit({fromCache:false,hasPendingWrites:false});await wait(60);render();await wait(30);ok('another device is training: hands off',lauf().g==='anderes'&&lauf().st>0&&!UI.w);
  __store.delete('users/u1/data/lauf');LST=null;wClear();window.__now=null;UI.page=null;UI.stack=[];ACT.tset();ok('switch in the settings',!!q('[data-a="trem"][aria-checked="true"],[data-a="trem"].on'),q('[data-a="trem"]')&&q('[data-a="trem"]').outerHTML);UI.page=null;UI.stack=[];click('#tab-training');
});
await step('ios details',async()=>{
  click('#tab-training');ACT.wstart({dataset:{day:P().id,d:t}});
  const cs=el=>parseFloat(getComputedStyle(el).fontSize);await wait(450);
  ok('all inputs >=16px in workout',qa('#view input').every(i=>cs(i)>=16),qa('#view input').filter(i=>cs(i)<16).map(i=>i.className+i.dataset.ws).join());
  ok('no horizontal scroll',document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollWidth+' '+qa('#view *').filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,4).map(e=>e.tagName+'.'+e.className+':'+Math.round(e.getBoundingClientRect().right)).join(', '));
  click('[data-a="wcancel"]');
  for(const p of ['runs','exl','days','tset']){ACT['t'+(p==='runs'?'runs':p==='exl'?'exl':p==='days'?'days':'set')]();await wait(450);ok('no overflow '+p,document.documentElement.scrollWidth<=innerWidth&&qa('#view input').every(i=>cs(i)>=16),qa('body *').filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,4).map(e=>e.tagName+'.'+e.className+':'+Math.round(e.getBoundingClientRect().right)).join(', '));click('[data-a="back"]')}
});
click('#tab-aufgaben');await wait(300);ok('short page still scrollable (bounce)',document.documentElement.scrollHeight>innerHeight,document.documentElement.scrollHeight+' '+innerHeight);
await step('rest signal + settings',async()=>{
  click('#tab-training');ACT.wstart({dataset:{day:P().id,d:t}});click('[data-a="wset"][data-i="0"][data-j="0"]');
  ok('rest running',!!UI.rest);UI.rest.end=Date.now()-10;restbar();ok('flash at rest end',document.body.classList.contains('tflash')&&!UI.rest);
  click('[data-a="wcancel"]');click('[data-a="wcancel"]');
  ACT.tset();ok('sound + wake switches',!!q('[data-a="tsnd"].on')&&!!q('[data-a="twake"].on'));click('[data-a="tsnd"]');ok('sound off',S.training.snd===false&&!q('[data-a="tsnd"].on'));click('[data-a="tsnd"]');ok('sound on',S.training.snd===true);
  click('[data-a="tsndtest"]');click('[data-a="back"]');
  // Ton: nachgebauter AudioContext, damit man sieht, was wann klingt
  const echt=window.AudioContext,log=[],art=[];let zust='suspended';class A{constructor(){this.state=zust;this.currentTime=1;this.destination={};log.push('neu')}resume(){log.push('resume');this.state='running';return Promise.resolve()}close(){log.push('zu');this.state='closed';return Promise.resolve()}
    createBuffer(){return {}}createBufferSource(){return {connect(){},start(){}}}createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}createOscillator(){return {frequency:{},connect(){},start:t=>log.push('ton'+t.toFixed(2)),stop(){}}}}
  window.AudioContext=A;Object.defineProperty(navigator,'audioSession',{value:{set type(v){art.push(v)}},configurable:true});AC=null;const toene=()=>log.filter(x=>/^ton/.test(x)).length;
  acUnlock();beep();await wait(20);ok('sound: three tones, mixes with music',toene()===3&&art.join()==='transient'&&!log.includes('zu'),log+' '+art);AC.state='interrupted';log.length=0;beep();await wait(20);ok('sound: wakes an interrupted context',log[0]==='resume'&&toene()===3,log.join());
  AC.resume=()=>new Promise(r=>setTimeout(r,1700));AC.state='interrupted';log.length=0;beep();await wait(1900);ok('sound: too late means silent',toene()===0,log.join());
  ACT.tset();ok('switch for a muted iPhone, off at first',q('[data-a="tlaut"]').getAttribute('aria-checked')==='false'&&/Musik setzt dafür kurz aus/.test(q('#view').textContent));AC=null;log.length=art.length=0;click('[data-a="tlaut"]');await wait(120);ok('switching on plays it at once, louder kind',S.training.laut===true&&normTraining(S.training).laut===true&&toene()===3&&art.join()==='transient,playback',log+' '+art);
  await wait(1800);ok('afterwards everything closed, music may go on',log[log.length-1]==='zu'&&art[art.length-1]==='transient'&&AC===null,log+' '+art);click('[data-a="tsnd"]');ok('no second switch without sound',!q('[data-a="tlaut"]'));click('[data-a="tsnd"]');click('[data-a="tlaut"]');
  window.AudioContext=echt;delete navigator.audioSession;AC=null;render();ok('elsewhere no such switch',!q('[data-a="tlaut"]'));click('[data-a="back"]');
});
await step('copy for Claude',async()=>{
  let got=null;const orig=navigator.clipboard&&navigator.clipboard.writeText;try{Object.defineProperty(navigator,'clipboard',{value:{writeText:txt=>{got=txt;return Promise.resolve()}},configurable:true})}catch(e){}
  click('#tab-training');click('[data-a="copyweek"]');await wait(50);
  ok('week text',got&&got.startsWith('Sabrly – Woche KW')&&got.includes('Habits:')&&got.includes('Dips:')&&got.includes('EMOM alle')&&got.includes('Intervalle')&&got.includes('Ø-Puls'),String(got).slice(0,400));
  ok('toast after copy',q('#toast').textContent.includes('Kopiert'));
  got=null;click('.swipe .trow[data-a="wview"]');click('[data-a="copysess"]');await wait(30);ok('session text',got&&/^\S+ \d+\.\d+\. – /.test(got)&&(got.includes('kg ×')||got.includes('EMOM alle')),String(got).slice(0,200));click('.ptopbar [data-a="back"]');
  got=null;ACT.wstart({dataset:{day:P().id,d:t}});click('[data-a="wset"][data-i="1"][data-j="0"]');click('.ptopbar [data-a="wfinish"]');click('[data-a="wsavecopy"]');await wait(50);
  ok('save + copy',got&&got.includes('Landmine Press')&&!UI.w,String(got).slice(0,160));
  got=null;click('[data-a="truns"]');click('.swipe .trow[data-a="runedit"]');click('[data-a="copyrun"]');await wait(30);ok('run text',got&&/km/.test(got),String(got));click('[data-a="back"]');click('[data-a="back"]');
});
await step('week review card',async()=>{
  const sun=addDays(ws,6),real=Date.now();window.__now=()=>pdate(sun).getTime()+12*3600e3+(Date.now()-real);UI.sel=null;click('#tab-heute');await wait(50);
  ok('review card on Sunday',!!q('.wrev')&&q('.wrev h3').textContent==='Deine Woche'&&q('.wrev [data-a="copyweek"]').dataset.ws===ws&&qa('.wrk>div').length===4,q('.wrev')?.textContent.slice(0,200));
  ok('plan button only if next week unplanned',!!q('.wrev [data-a="tplan"][data-ws="'+addDays(ws,7)+'"]')===!hasPlan(addDays(ws,7)));
  {const old=clone(S.training.weeks[addDays(ws,7)]);delete S.training.weeks[addDays(ws,7)];render();ok('plan next week button',!!q('.wrev [data-a="tplan"][data-ws="'+addDays(ws,7)+'"]'));S.training.weeks[addDays(ws,7)]=old;render()}
  click('.wrev [data-a="revhide"]');await wait(30);ok('hidden for this week',!q('.wrev')&&S.settings.revSeen===ws);
  window.__now=()=>pdate(addDays(ws,7)).getTime()+9*3600e3;S.settings.revSeen='';render();ok('Monday shows last week',!!q('.wrev')&&q('.wrev h3').textContent==='Letzte Woche'&&q('.wrev [data-a="copyweek"]').dataset.ws===ws);
  window.__now=null;render();ok('no card on Tuesday',!q('.wrev')||wd(today())===6||wd(today())===0);
  UI.page=null;UI.stack=[];click('#tab-heute');click('[data-a="settings"]');click('[data-v="snotif"]');ok('reminder switch on',!!q('[data-a="weeknotify"].on'));click('[data-a="weeknotify"]');ok('reminder off',S.settings.weekNotify===false);click('[data-a="weeknotify"]');
});
await step('garmin',async()=>{
  let got=null;try{Object.defineProperty(navigator,'clipboard',{value:{writeText:txt=>{got=txt;return Promise.resolve()}},configurable:true})}catch(e){}
  window.__now=null;
  // ein Tag ohne Einträge (das Widget schreibt dorthin)
  let d1=null;for(let i=1;i<20;i++){const d=addDays(t,-i),e=dayGet(d);if(!e||(!(e.tr||[]).length&&!(e.run||[]).length)){d1=d;break}}
  const k1=mkey(d1),ts0=pdate(d1).getTime()+15*3600e3+19*60e3;
  const runG={id:'g-777',t:'easy',dur:2035,km:5.05,hr:164,max:181,g:{id:'777',n:'Musterstadt Laufen',typ:'running',st:'11:58',ts:ts0-3*3600e3,kcal:427,te:3.8,ate:0,load:90,lbl:'LACTATE_THRESHOLD',z:[0,205,401,1261,168],cad:175,asc:19,stl:85,
    km:[{t:419,h:155},{t:354,h:171},{t:432,h:164},{t:432,h:162},{t:376,h:170},{t:21,h:166,m:55}],seg:[{k:'r',t:223,m:544,h:148,p:'e'},{k:'w',t:65,m:98,h:152,p:'e'},{k:'r',t:492,m:1391,h:171},{k:'w',t:133,m:217,h:144,d:28},{k:'r',t:495,m:1289,h:172}],cv:{s:60,p:[419,354,0],h:[150,170,160],c:[170,172,118],a:[44,45,45]},
    lap:[{t:622,m:1609,h:159,x:181,i:5,tr:2},{t:664,m:1609,h:166,x:177,i:5,tr:2}],zb:[99,118,138,158,177,197],mhr:197,rhr:78,ivx:{p:'own',n:3,u:'min',len:8,pz:'2 min gehen',r:[{v:'5:54',h:171},{v:'6:24',h:172},{v:'6:15',h:170}]}}};
  const gaS={id:'888',k:'str',n:'Krafttraining',typ:'strength_training',st:'15:19',ts:ts0,dur:3604,hr:115,max:168,kcal:394,te:2.1,ate:1.4,load:31,z:[1564,1048,369,38,0]};
  const gaO={id:'999',k:'oth',n:'Indoor-Radfahren',typ:'indoor_cycling',st:'09:43',ts:ts0-6*3600e3,dur:2403,hr:132,max:149,km:21.5,te:3};
  for(let i=0;i<50&&pendingKeys().length;i++)await wait(100);
  const doc=clone(LOGS[k1]||{days:{}});doc.days=doc.days||{};doc.days[d1]=Object.assign(doc.days[d1]||{},{run:[runG],ga:[gaO,gaS]});
  __store.set('users/u1/data/'+k1,doc);__store.set('users/u1/data/garmin',{at:new Date(Date.now()-5*60e3).toISOString(),err:'',n:3,last:['Mo 9.11. · Lauf 5,05 km · 33:55']});
  __emit({fromCache:false,hasPendingWrites:false});await wait(80);
  ok('garmin: widget data arrives in app',runsOf(d1).some(r=>r.id==='g-777')&&gaOf(d1).length===2&&GST&&GST.n===3,JSON.stringify({d1,k1,pend:localPending(k1),keys:pendingKeys(),gst:!!GST,ga:gaOf(d1).length,runs:runsOf(d1).length,deny:!!window.__denyWrites}));
  click('#tab-training');UI.tsel=d1;render();await wait(30);
  ok('garmin: two Garmin cards (strength + other)',qa('.thero.gah').length===2&&q('#view').textContent.includes('Indoor-Radfahren')&&qa('.thero.gah h3').some(h=>h.textContent==='Krafttraining'),qa('.thero.gah h3').map(h=>h.textContent).join());
  ok('garmin: strength card offers to add sets',!!q('.thero.gah [data-a="wfree"]'));
  ok('garmin: zone bar on strength card',qa('.thero.gah .gz i').length===4);
  ok('garmin: run card with distance and pulse',qa('.thero.run .meta').some(m=>m.textContent.includes('5,05 km')&&m.textContent.includes('164')),qa('.thero.run .meta').map(m=>m.textContent).join('|'));
  // Lauf-Seite
  ACT.runedit({dataset:{d:d1,id:'g-777'}});await wait(20);
  ok('garmin: run page shows Garmin card',!!q('.gcard')&&!!q('.gtop')&&q('.gtop .gtd').textContent.includes('11:58')&&q('.gtop .gtd b').textContent==='Musterstadt Laufen');
  ok('garmin: overview on top',q('#view .gtop')===q('#view .card')&&q('.gtop .gbig b').textContent==='5,05'&&['164','6:43','33:55','427'].every(v=>q('.gtop .gq').textContent.includes(v)),q('.gtop')&&q('.gtop').textContent);
  ok('garmin: km rows',qa('.gkm>div:not(.hd)').length===6&&qa('.gkm>div:not(.hd) b')[1].textContent==='5:54',qa('.gkm>div:not(.hd) b').map(b=>b.textContent).join());
  ok('garmin: last partial km',qa('.gkm>div:not(.hd)')[5].firstElementChild.textContent==='0,06'&&qa('.gkm>div:not(.hd) b')[5].textContent==='6:22',qa('.gkm>div:not(.hd)')[5].textContent);
  ok('garmin: easy run shows no run/walk table, only a hint',!q('.gseg')&&q('.gcard').textContent.includes('2 kurze Gehpausen, zusammen 3:18'),q('.gcard').textContent.slice(-300));
  click('[data-a="rtype"][data-v="iv"]');await wait(10);
  ok('garmin: run/walk table has headers',qa('.gseg>div.hd span').map(x=>x.textContent).join('|')==='|Zeit|Strecke|Pace|Puls');
  ok('garmin: warm-up shown as side info, not in table',qa('.gseg>div:not(.hd)').length===3&&qa('.gseg>div.w').length===1&&q('.gside')&&q('.gside').textContent.includes('Einlaufen')&&q('.gside').textContent.includes('3:43 · 544 m · 6:50 /km · Ø 148 · dazu 1:05 gehen'),q('.gside')&&q('.gside').textContent);
  ok('garmin: kpis',q('.gcard .gk').textContent.includes('175')&&q('.gcard .gk').textContent.includes('3,8')&&q('.gcard .gk').textContent.includes('90'),q('.gcard .gk').textContent);
  ok('garmin: TE label german',q('.gcard').textContent.includes('Laktatschwelle'));
  ok('garmin: zones with ranges',qa('.gcard .gz i').length===4&&q('.gcard .gzl').textContent.includes('159–177'),q('.gcard .gzl').textContent);
  ok('garmin: watch laps collapsible',!!q('.gcard details.glap')&&q('.gcard details.glap summary').textContent.includes('(2)'));
  got=null;click('[data-a="copyrun"]');await wait(30);
  ok('garmin: easy run text: only short walk note',!!got&&got.includes('Lauf locker/lang')&&got.includes('Kurze Gehpausen: 1:05, 2:13 (zusammen 3:18)')&&!got.includes('Hauptteil')&&got.includes('Garmin: Start 11:58')&&got.includes('km-Splits (Pace, Ø-Puls): km 1 6:59 (155) · km 2 5:54 (171)')&&got.includes('Verlauf je 1 min'),String(got));
  // Typ auf Intervalle: Vorschlag aus den Lauf/Geh-Abschnitten
  click('[data-a="rtype"][data-v="iv"]');await wait(10);
  ok('garmin: switching to intervals prefills from watch',qa('.tivrow:not(.hd)').length===3&&qa('[data-iv="0"][data-f="v"]')[0].value==='5:54'&&q('#view').textContent.includes('2 min gehen'),qa('.tivrow').length);
  click('[data-a="runsave"]');await wait(600);
  const r2=runsOf(d1).find(r=>r.id==='g-777');ok('garmin: saving keeps watch data',r2&&r2.t==='iv'&&r2.g&&r2.g.km.length===6&&r2.iv.n===3&&cloud(k1).days[d1].run.find(r=>r.id==='g-777').g.seg.length===5&&r2.g.seg[0].p==='e',JSON.stringify(r2).slice(0,200));
  got=null;ACT.copyrun({dataset:{d:d1,id:'g-777'}});await wait(30);
  ok('garmin: interval run text for Claude',!!got&&got.includes('Garmin: Start 11:58')&&got.includes('km-Splits (Pace, Ø-Puls): km 1 6:59 (155) · km 2 5:54 (171)')&&got.includes('Einlaufen: 3:43 · 544 m · 6:50 /km · Ø 148 · dazu 1:05 gehen')&&got.includes('Hauptteil Laufen/Gehen')&&got.includes('Gehen 2:13/217 m (144, Puls −28 nach 60 s)')&&got.includes('Verlauf je 1 min (Minute: Pace/Puls/Kadenz/Höhe m):\n   1′ 6:59/150/170/44 · 2′ 5:54/170/172/45 · 3′ –/160/118/45')&&got.includes('Effizienz: 0,91 m/min je Herzschlag')&&!got.includes('Laufen 3:43')&&got.includes('Pulszonen: Z1 (100–118) 0:00 · Z2 (119–138) 3:25')&&got.includes('Ruhepuls 78')&&got.includes('Laktatschwelle')&&!got.includes('Runden:'),String(got));
  // Löschen merkt sich die Garmin-ID, Rückgängig nimmt sie wieder raus
  runDel(d1,'g-777');await wait(500);ok('garmin: delete remembers id',(dayGet(d1).gdel||[]).includes('777')&&(cloud(k1).days[d1].gdel||[]).includes('777')&&!runsOf(d1).some(r=>r.id==='g-777'));
  click('#toast [data-a="undo"]');await wait(500);ok('garmin: undo restores and forgets id',runsOf(d1).some(r=>r.id==='g-777'&&r.g)&&!(dayGet(d1).gdel||[]).length&&!cloud(k1).days[d1].gdel,JSON.stringify(dayGet(d1).gdel));
  // Woche als Text
  got=null;ACT.copyweek({dataset:{ws:weekStart(d1)}});await wait(30);
  ok('garmin: week text lists Garmin-only units',!!got&&got.includes('Indoor-Radfahren\n  Garmin ab 09:43: 40:03 · 21,5 km · Ø-Puls 132')&&got.includes('Krafttraining (nur Garmin, keine Sätze in Sabrly)'),String(got).slice(-700));
  // Sätze in Sabrly → Garmin-Kraft wird der Session zugeordnet
  const e1=dayEnsure(d1);e1.tr=[{id:'s-g1',day:P().id,n:'Push',st:ts0+2*60e3,en:ts0+60*60e3,feel:1,x:[{b:P().blocks[0].id,e:P().blocks[0].e,s:[{k:20,r:8}]}]}];touch(k1);UI.page=null;UI.stack=[];UI.tsel=d1;click('#tab-training');render();await wait(30);
  ok('garmin: strength attached to session',qa('.thero.gah').length===1&&q('.thero.gah h3').textContent==='Indoor-Radfahren'&&qa('.gmeta').some(m=>m.textContent.includes('Ø 115 / max 168')),qa('.gmeta').map(m=>m.textContent).join('|'));
  got=null;ACT.copysess({dataset:{d:d1,id:'s-g1'}});await wait(30);
  ok('garmin: session text has Garmin line',!!got&&got.includes('Garmin ab 15:19: 1:00:04 · Ø-Puls 115 · max 168 · 394 kcal · Trainingseffekt 2,1 / anaerob 1,4')&&got.includes('Zonen Z1 26:04'),String(got));
  ok('garmin: last trainings row shows watch pulse',sessRow(d1,sessOf(d1)[0]).includes('Ø 115'));
  // Ausblenden
  click('.thero.gah [data-a="gahide"]');await wait(500);ok('garmin: hide other unit',!gaOf(d1).some(x=>x.id==='999')&&(cloud(k1).days[d1].gdel||[]).includes('999')&&!q('.thero.gah'));
  // Heute-Seite für diesen Tag
  UI.sel=d1;click('#tab-heute');UI.sel=d1;render();await wait(30);ok('garmin: heute row run',!!qa('.tday').find(r=>r.textContent.includes('Lauf')||r.textContent.includes('Intervalle')));
  // Einstellungen: Status
  UI.page=null;UI.stack=[];click('#tab-heute');click('[data-a="settings"]');click('[data-a="tset"]');await wait(20);
  ok('garmin: settings show connected',q('#view').textContent.includes('Verbunden · geprüft vor 5 min')&&q('#view').textContent.includes('Lauf 5,05 km'),q('#view').textContent.slice(-400));
  __store.set('users/u1/data/garmin',{at:new Date().toISOString(),err:'key',n:3,last:[]});__emit({fromCache:false,hasPendingWrites:false});await wait(80);
  ok('garmin: settings show expired key',q('#view').textContent.includes('Schlüssel abgelaufen'));
  GST={at:new Date(NOW()-2*864e5).toISOString(),err:'net',n:3,last:[]};render();ok('garmin: antwortet seit einem Tag nicht → Hinweis statt „Verbunden“',/Garmin antwortet nicht/.test(q('#view').textContent)&&/vor 2 Tagen/.test(q('#view').textContent)&&!/Verbunden/.test(q('#view').textContent),q('#view').textContent.slice(-300));
  GST={at:new Date(NOW()).toISOString(),err:'teil',n:3,last:['Mo 9.11. · Lauf 5,05 km · 33:55']};render();ok('garmin: eine Einheit klemmt → steht dabei',/Verbunden/.test(q('#view').textContent)&&/noch nicht alles/i.test(q('#view').textContent),q('#view').textContent.slice(-300));
  {const d=addDays(today(),-3),M=LOGS[mkey(d)]||(LOGS[mkey(d)]={days:{}}),alt=M.days[d],at=(h,m)=>new Date(...d.split('-').map((x,i)=>i===1?x-1:+x),h,m||0).getTime(),s=(id,h,x)=>({id,day:'',n:id,st:at(h),en:at(h+1),x:[],...x}),g=(id,h)=>({id,k:'str',n:id,ts:at(h,3),dur:3600}),paar=(tr,ga)=>{M.days[d]={tr,ga};const P=gaPair(d);return [...P.bySess].map(([k,v])=>k+v.id).join()+'|'+P.free.map(x=>x.id).join()};
    const w=[paar([s('A',8)],[g('a',8)]),paar([s('A',21,{lt:1})],[g('a',8)]),paar([s('A',8)],[g('b',19)]),paar([s('A',8),s('B',18)],[g('a',8),g('b',18)])];ok('garmin: zwei Trainings am Tag bleiben zwei, nachgetragen zählt zur Uhr',w.join(' ')==='Aa| Aa| |b Aa,Bb|',w);if(alt)M.days[d]=alt;else delete M.days[d]}
  click('[data-a="back"]');UI.sel=null;UI.tsel=null;
});
// Fehlersuche vom 01.01.2027
{const TA=clone(S.training),LA=clone(LOGS),neu=b=>{wClear();UI.page=null;UI.stack=[];UI.tab='training';sheet('');S.training=normTraining({days:[{id:'d1',name:'Push',blocks:b}]});render()},feld=(s,v)=>{const e=q(s);e.focus();e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));return e},weg=e=>e.dispatchEvent(new Event('change',{bubbles:true})),dips={k:'ex',id:'b1',e:'dips',p:[{k:0,r:9},{k:0,r:9}],lo:8,hi:12,rest:60};
await step('Erster Tipp zählt',async()=>{neu([dips]);wStart('d1',t);click('[data-a="waddex"]');const f=feld('#pk-q,[data-pk]','kreuz'),b=q('#pk-list [data-a="pk"],#pk-list button');weg(f);ok('Übungssuche: der Treffer bleibt beim Verlassen des Feldes stehen',b&&b.isConnected);
  neu([dips]);go({t:'run',od:null,r:runDraft(t,'iv')});click('[data-a="ivp"][data-v="own"]');const P=UI.page,zu=q('.ptopbar .pri'),e=feld('[data-io="n"]','6');const alt=feld('[data-iv="0"][data-f="v"]','145');weg(e);ok('Intervalle: Anzahl ändert die Zeilen, ohne die Seite neu zu zeichnen',zu.isConnected&&alt.isConnected&&qa('[data-iv][data-f="v"]').length===6&&P.r.iv.r.length===6,[zu.isConnected,alt.isConnected,qa('[data-iv][data-f="v"]').length].join());
  weg(feld('[data-io="n"]','3'));ok('weniger geht auch, Getipptes bleibt',qa('[data-iv][data-f="v"]').length===3&&q('[data-iv="0"][data-f="v"]').value.replace(':','')==='145',q('[data-iv="0"][data-f="v"]').value);weg(feld('[data-io="len"]','350'));ok('Länge steht in jeder Zeile',qa('.tivrow .lb b').every(x=>/350/.test(x.textContent)),q('.tivrow .lb b').textContent);weg(feld('[data-io="n"]','0'));ok('Unsinn wird gleich richtiggestellt',q('[data-io="n"]').value===String(P.r.iv.n)&&P.r.iv.n>=1,q('[data-io="n"]').value)});
await step('EMOM im alten Training',async()=>{neu([{k:'emom',id:'em1',v:60,n:10,it:[{e:'dips',r:6,k:0}]}]);const d=addDays(t,-2);dayEnsure(d).tr=[{id:'se1',day:'d1',n:'Push',st:pdate(d).getTime()+36e6,en:pdate(d).getTime()+39e6,x:[{b:'em1',em:{v:60,n:10,it:[{e:'dips',r:5,k:0}],ok:Array(10).fill(true)}}]}];
  TDAY('d1').blocks[0].n=12;wEdit(d,'se1');click('[data-a="wemset"]');ok('zeigt die Werte von damals',UI.page.b.n===10&&UI.page.b.it[0].r===5,[UI.page.b.n,UI.page.b.it[0].r].join());ok('sagt, dass es nur hier gilt',/nur für dieses Training/.test(q('#view').textContent));UI.page.b.n=8;click('[data-a="blksave"]');ok('der Trainingstag bleibt',TDAY('d1').blocks[0].n===12&&UI.w.it[0].n===8,[TDAY('d1').blocks[0].n,UI.w.it[0].n].join())});
await step('Nachtragen',async()=>{neu([dips]);wStart('d1',addDays(t,-20));click('[data-a="wset"][data-i="0"][data-j="0"]');ok('keine Pause beim Nachtragen',!UI.rest);wPersist();UI.w=null;UI.wTried=null;wRestore();ok('20 Tage zurück: übersteht einen Neustart',!!UI.w&&UI.w.d===addDays(t,-20)&&UI.w.it[0].sets[0].done);
  if(UI.w){UI.w.st=NOW()-20*864e5;wPersist();UI.w=null;UI.wTried=null;wRestore();ok('vor drei Wochen angefangen: verfällt',!UI.w)}neu([dips]);wStart('d1',t);click('[data-a="wset"][data-i="0"][data-j="0"]');ok('im echten Training läuft die Pause',!!UI.rest)});
await step('Tausch zwischen Zeit und Wiederholungen',async()=>{neu([{k:'ex',id:'b1',e:'plank',p:[{k:null,r:45},{k:null,r:45}],lo:45,hi:60,rest:60}]);wStart('d1',t);const k=Object.keys(LIB).find(e=>LIB[e].t==='bw'&&!exStand(e)),x=UI.w.it[0];swapTo(x,k,false);ok('Ziel in Wiederholungen',x.lo===8&&x.hi===12&&x.sets.every(s=>s.r===10),JSON.stringify(x.sets));swapTo(x,'plank',false);ok('zurück: wieder der Baustein',x.lo===45&&x.hi===60&&x.sets[0].r===45,JSON.stringify(x));
  neu([dips]);go({t:'blk',day:'d1',i:0,b:clone(TDAY('d1').blocks[0])});go({t:'pick',m:'blkex',q:'',mu:''});pickApply('plank');ok('auch im Trainingstag',UI.page.b.e==='plank'&&UI.page.b.lo===40&&UI.page.b.hi===60&&UI.page.b.p[0].r===40,JSON.stringify(UI.page.b))});
await step('Eigene Übung löschen',async()=>{neu([dips]);TR().ex['x-9']=normCustom({n:'Sandbag Clean',t:'kg',m:{Beine:1}},'x-9');const d=addDays(t,-2);dayEnsure(d).tr=[{id:'se2',day:'d1',n:'Push',st:1,en:2,x:[{b:'q',e:'x-9',s:[{k:50,r:8}]}]}];go({t:'exd',e:'x-9'});click('[data-a="cexedit"]');click('[data-a="cexdel"]');click('[data-a="cexdel"]');
  ok('alte Trainings behalten den Namen',EXD('x-9').n==='Sandbag Clean'&&EXD('x-9').m.Beine===1);S.training=normTraining(clone(S.training));ok('auch nach dem Laden',EXD('x-9').n==='Sandbag Clean');go({t:'exl'});ok('steht nicht mehr unter Übungen',!/Sandbag/.test(q('#view').textContent));go({t:'pick',m:'view',q:'sandb',mu:''});ok('und nicht in der Auswahl',!/Sandbag Clean/.test(q('#pk-list').textContent));back();const u=q('#toast')._undo;u&&u();go({t:'pick',m:'view',q:'sandb',mu:''});ok('„Rückgängig“ holt sie zurück',/Sandbag Clean/.test(q('#pk-list').textContent))});
await step('Eigener Bereich',async()=>{neu([dips]);const b=exNeu('kreuz' in LIB?'kreuz':Object.keys(LIB).find(e=>LIB[e].t==='kg'&&!exStand(e)));TDAY('d1').blocks.push(b);go({t:'blk',day:'d1',i:1,b:clone(b)});weg(feld('[data-bk="lo"]','3'));weg(feld('[data-bk="hi"]','5'));click('[data-a="blksave"]');ok('Startwert liegt im Bereich',TDAY('d1').blocks[1].p.every(p=>p.r===5),JSON.stringify(TDAY('d1').blocks[1].p));
  const c=clone(TDAY('d1').blocks[1]);c.p.forEach(p=>p.r=7);TDAY('d1').blocks[1]=c;go({t:'blk',day:'d1',i:1,b:clone(c)});UI.page.b.note='x';click('[data-a="blksave"]');ok('Bereich nicht geändert: Werte bleiben',TDAY('d1').blocks[1].p.every(p=>p.r===7))});
wClear();S.training=TA;LOGS=LA;UI.page=null;UI.stack=[];render()}
await wait(900);
ok('no JS errors',__errors.length===0,__errors.join(' | '));
ok('state doc size < 100 KB',JSON.stringify(cloud('state')).length<100000,JSON.stringify(cloud('state')).length);
const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\n');document.body.appendChild(pre);
})();
