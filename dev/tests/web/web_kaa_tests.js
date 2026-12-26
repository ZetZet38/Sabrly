/* Kaaba-Kompass: Symbol, Erlaubnis, Sensor, Warnungen, Sonne, ohne Netz, unterwegs, Straßenkarte. Zeitzone Europe/Berlin. */
(async function(){
const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i!==''&&!c?' :: '+(typeof i==='string'?i:JSON.stringify(i)):''));
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),bis=async(f,ms=4000)=>{for(let i=0;i<ms/30;i++){if(await f())return true;await wait(30)}return false},txt=s=>(q(s)?.textContent||'').replace(/\s+/g,' ').trim();
const click=s=>{const el=q(s);if(!el)throw new Error('missing '+s);swallowUntil=0;el.click()},step=async(name,fn)=>{try{await fn()}catch(e){R.push('FAIL '+name+' :: EXCEPTION '+e.message+' '+String(e.stack).split('\n')[1])}};
const uhr=t=>{const z=new Date(t).getTime();window.__now=()=>z;const K=q('#kaa');if(K)K._w=null},ort=n=>{const o=ORTE.find(o=>o.name===n);return {id:o.id,name:o.name}},seite=t=>{UI.page=t?{t}:null;UI.stack=[];UI.tab='heute';UI.sel=null;render()};
// Nachbau des iPhones: fragt nur auf Zuruf um Erlaubnis, meldet magnetisch Nord mit Genauigkeit
let antwort='granted',gefragt=0;const DO=window.DeviceOrientationEvent=function(){};DO.requestPermission=()=>{gefragt++;return antwort==='wurf'?Promise.reject(new Error('NotAllowedError')):Promise.resolve(antwort)};
const ev=(h,g=8,x={})=>{const e=new Event(x.art||'deviceorientation');Object.assign(e,x.art||x.alpha!=null?{alpha:x.alpha,absolute:!!x.abs}:{webkitCompassHeading:h,webkitCompassAccuracy:g},{beta:x.b??3,gamma:x.c??2});window.dispatchEvent(e)};
const netz=()=>performance.getEntriesByType('resource').filter(e=>/geodatenzentrum/.test(e.name)).length+KK.bild.size,dreh=()=>+(/rotate\((-?[\d.]+)deg/.exec(q('.kaa-dr').style.transform)||[])[1];
await wait(500);ok('keine Aktion, keine Seite, kein Symbol doppelt vergeben',!__dopp.length,__dopp);document.documentElement.dataset.motion='aus';await loadOrte();const B=ort('Berlin'),bq=kaabaVon(...(({lat,lon})=>[lat,lon])(ORTE.find(o=>o.id===B.id)));
S.settings.dayStart=0;S.settings.recapOff=1;S.habits=S.habits.slice(0,2);S.habits[0].freq='daily';S.habits[0].labels=['Fajr','Dhuhr','Asr','Maghrib','Isha'];S.habits[0].target=5;
uhr('2026-12-23T12:30');S.habits[0].created='2026-12-01';S.settings.prayer={...PDEF,on:true,since:'2026-12-01',habit:S.habits[0].id,city:B};touch('state',10);loadPrayerCities();await bis(()=>PT[B.id]);const mw=missweisung(52.52,13.405,NOW());

await step('Symbol',async()=>{seite();ok('steht bei den Gebeten',!!q('#pray [data-a="kaaba"]')&&q('#pray [data-a="kaaba"]').getAttribute('aria-label')==='Kaaba-Kompass');
  S.settings.prayer.on=false;render();ok('Gebet aus: kein Symbol',!q('[data-a="kaaba"]'));seite('kaaba');ok('und keine Seite',!q('#kaa')&&!UI.page);S.settings.prayer.on=true;
  const h=S.habits[0].id;S.settings.prayer.habit='weg';render();ok('kein Gebets-Habit: kein Symbol',!q('[data-a="kaaba"]'));S.settings.prayer.habit=h;seite();
  const r=q('.pray-h .kn').getBoundingClientRect(),b=getComputedStyle(q('.pray-h .kn'),'::before');ok('Tippfläche groß genug',r.width-2*parseFloat(b.left)>=40,[r.width,b.left])});

await step('Erlaubnis',async()=>{click('[data-a="kaaba"]');ok('fragt direkt im Tipp',gefragt===1&&UI.page.t==='kaaba');ok('bis zur Antwort keine Richtung',txt('.kaa-t .t')==='Einen Moment');await bis(()=>KO.an);
  ev(bq-mw-30);ok('erlaubt: zeigt sofort',txt('.kaa-t .z')==='30°'&&/nach rechts drehen/.test(txt('.kaa-t')),txt('.kaa-t'));back();ok('zurück: Sensor aus',!KO.an&&!KO.takt);
  click('[data-a="kaaba"]');ok('fragt danach nicht noch einmal',gefragt===1&&!!KO.an);back();
  KO.erl='';antwort='denied';click('[data-a="kaaba"]');await bis(()=>KO.erl==='nein');ok('abgelehnt: sagt es und was hilft',/Der Kompass ist aus/.test(txt('.kaa-t'))&&/Schließ Sabrly ganz/.test(txt('.kaa-t'))&&!!q('.kaa-f [data-a="kasonne"]')&&!q('.kaa-t .z'));ok('… Norden oben',dreh()===0&&!q('.kaa.da'));back();
  KO.erl='';antwort='wurf';click('[data-a="kaaba"]');await bis(()=>!KO.erl);ok('Frage nicht möglich: Knopf zum Einschalten',!!q('[data-a="kafrag"]'));antwort='granted';click('[data-a="kafrag"]');await bis(()=>KO.an);ok('Knopf schaltet ein',KO.erl==='ja'&&!q('[data-a="kafrag"]'))});

await step('Richtung',async()=>{seite('kaaba');ev(bq-mw);ok('geografisch Nord: Missweisung ist eingerechnet',Math.abs(gAb(KO.hd,bq))<.01&&mw>4.8&&mw<5.7,[KO.hd,bq,mw]);ok('getroffen',txt('.kaa-t .t')==='Hier ist die Richtung'&&/auf etwa 8° genau/.test(txt('.kaa-t'))&&!!q('.kaa.da'));
  ok('ohne Missweisung wäre es daneben',(ev(bq),txt('.kaa-t .z')==='5°'&&/nach links/.test(txt('.kaa-t'))),txt('.kaa-t'));ok('Scheibe dreht mit',Math.abs(gAb(-dreh(),KO.hd))<.02,[dreh(),KO.hd]);
  ev(bq-mw+4);ok('knapp daneben bleibt nicht „hier“, wenn es das nicht war',txt('.kaa-t .z')==='4°');ev(bq-mw+2);ev(bq-mw+4);ok('war es getroffen, bleibt es bis 5°',!!q('.kaa.da'));ev(bq-mw+6);ok('darüber nicht mehr',!q('.kaa.da'));
  ev(bq-mw+179);const l=txt('.kaa-t .z');ev(bq-mw-90);ok('kürzester Weg',l==='179°'&&/nach rechts/.test(txt('.kaa-t'))&&txt('.kaa-t .z')==='90°');ev(5);ok('über Nord hinweg',+txt('.kaa-t .z').slice(0,-1)<=180);
  ok('Ort und Entfernung stehen da',/Berlin · Kaaba bei 137° · 4\.1\d\d km/.test(txt('.kaa-t')),txt('.kaa-t'));ok('Genauigkeit nie besser als 5°',(ev(bq-mw,1),/auf etwa 5° genau/.test(txt('.kaa-t'))))});

await step('Erlaubter Bereich ±20°',async()=>{ev(bq-mw-10,8);ok('sicher darin: sagt es',/10°/.test(txt('.kaa-t .z'))&&/Schon im erlaubten Bereich/.test(txt('.kaa-t')));ev(bq-mw-10,12);ok('mit der Ungenauigkeit vielleicht draußen: sagt es nicht',!/erlaubten/.test(txt('.kaa-t'))&&/Auf etwa 12° genau/.test(txt('.kaa-t')));
  ev(bq-mw-25,5);ok('draußen',!/erlaubten/.test(txt('.kaa-t')))});

await step('Nie überzeugt falsch',async()=>{ev(bq-mw,35);ok('ungenau: Warnung statt Richtung',txt('.kaa-t .t')==='Kompass ungenau'&&/Kann um 35° falsch sein/.test(txt('.kaa-t'))&&document.querySelectorAll('.kaa-t li').length===3&&!q('.kaa.da')&&!q('.kaa-t .z'));
  ev(bq-mw,19);ok('bleibt bis 18° bei der Warnung',!!q('.kaa.warn'));ev(bq-mw,18);ok('dann wieder Richtung',!!q('.kaa.da'));ev(bq-mw,20);ok('20° ist noch erlaubt',!q('.kaa.warn'));ev(bq-mw,21);ok('21° nicht',!!q('.kaa.warn'));
  ev(bq-mw,8);ev(-1,-1);ok('Sensor meldet ungültig',/keine verlässliche Richtung/.test(txt('.kaa-t'))&&KO.hd==null&&dreh()===0);ev(200,-1);ok('Genauigkeit −1 heißt ungültig',KO.hd==null);
  ev(bq-mw,8,{b:60});ok('steil gehalten',txt('.kaa-t .t')==='Flach halten'&&!q('.kaa.da'));ev(bq-mw,8,{b:45});ok('erst unter 40° wieder gut',!!q('.kaa.flach'));ev(bq-mw,8,{b:20});ok('flach: wieder da',!!q('.kaa.da'));
  const O=Object.getOwnPropertyDescriptor(window,'orientation');Object.defineProperty(window,'orientation',{value:90,configurable:true});ev(bq-mw);ok('Querformat',txt('.kaa-t .t')==='Hochkant halten');if(O)Object.defineProperty(window,'orientation',O);else delete window.orientation;ev(bq-mw);
  KO.z=Date.now()-3500;kaTakt();ok('Sensor schweigt: alte Richtung gilt nicht weiter',KO.hd==null&&!q('.kaa.da')&&txt('.kaa-t .t')==='Einen Moment');KO.seit=Date.now()-2600;kaTakt();ok('kommt nichts: kein Kompass',txt('.kaa-t .t')==='Kein Kompass'&&!!q('.kaa-f button'));ev(bq-mw);ok('kommt doch etwas: geht weiter',!!q('.kaa.da'))});

await step('Andere Handys',async()=>{seite();seite('kaaba');ev(0,0,{alpha:360-(bq-mw)});ok('Lage ohne Bezug zu Norden zählt nicht',KO.hd==null);ev(0,0,{art:'deviceorientationabsolute',alpha:360-(bq-mw)});ok('absolute Lage zählt',!!q('.kaa.da')&&Math.abs(gAb(KO.hd,bq))<.01,KO.hd);ok('sagt, dass die Genauigkeit fehlt',/Wie genau, sagt dein Handy nicht/.test(txt('.kaa-t')));
  KO.erl='';window.DeviceOrientationEvent=undefined;click('[data-a="back"]');seite();click('[data-a="kaaba"]');ok('ganz ohne Sensor',KO.erl==='ohne'&&txt('.kaa-t .t')==='Kein Kompass');window.DeviceOrientationEvent=DO;KO.erl='ja'});

await step('Weich drehen',async()=>{document.documentElement.dataset.motion='an';seite();seite('kaaba');ev(10);const a=KO.hd;ev(60);ok('springt nicht',KO.hd===a);ok('kommt an',await bis(()=>KO.hd===KO.roh,3000));ev(355);await wait(60);ok('kürzester Weg über Nord',KO.hd>300||KO.hd<=66,KO.hd);document.documentElement.dataset.motion='aus';ev(10)});

await step('Sonne',async()=>{seite('kaaba');ev(bq-mw-30);ok('steht tags auf dem Ring',!q('.kaa-so').hidden);click('[data-a="kasonne"]');ok('eigene Seite, Sensor aus',UI.page.t==='kaabas'&&!KO.an&&!!KO.takt&&txt('.kaa-t .t')==='Obere Kante zur Sonne');
  const s=sonneBei(NOW(),52.52,13.405);ok('Sonne oben, Kaaba im richtigen Winkel dazu',Math.abs(gAb(-dreh(),s.az))<.1&&Math.abs(gAb(+/rotate\((-?[\d.]+)deg/.exec(q('.kaa-ka').style.transform)[1],bq-s.az))<.2,[dreh(),s.az]);ok('nennt Untergang',/Untergang 15:5\d Uhr/.test(txt('.kaa-f')),txt('.kaa-f'));
  uhr('2026-12-23T18:00');kaMalen();ok('nachts: sagt, ab wann',/Die Sonne ist weg/.test(txt('.kaa-t'))&&/Ab 08:1\d Uhr/.test(txt('.kaa-t'))&&q('.kaa-so').hidden,txt('.kaa-t'));back();ok('nachts kein Knopf zur Sonne bei Warnung',(KO.erl='nein',render(),!!q('.kaa-f [data-a="kakarte"]')&&!q('.kaa-f [data-a="kasonne"]')));KO.erl='ja';
  uhr('2026-12-23T12:30');render();ok('nach dem Zurück läuft der Sensor wieder',!!KO.an)});

await step('Ohne Netz und unterwegs',async()=>{const M=JSON.parse(localStorage.getItem('sabrly-ort:'+B.id)),O=ORTE,F=window.fetch;ok('Lage der Stadt liegt auf dem Gerät',M&&Math.abs(M[0]-52.52)<.1);let geholt=0;window.fetch=(u,...a)=>/orte\.json/.test(String(u))?(geholt++,Promise.reject(new TypeError('offline'))):F(u,...a);
  ORTE=null;ORTEP=null;seite('kaaba');ev(bq-mw);ok('rechnet ohne Ortsliste',!!q('.kaa.da')&&/Berlin/.test(txt('.kaa-t')));
  localStorage.removeItem('sabrly-ort:'+B.id);seite();seite('kaaba');ok('nie geladen: sagt es',/Wo liegt deine Stadt/.test(txt('.kaa-t'))&&q('.kaa-s').classList.contains('leer')&&!!q('[data-a="kaneu"]'));ev(100);ok('… und zeigt nichts',!q('.kaa-t .z'));click('[data-a="kaneu"]');await wait(120);ok('Versuch ohne Netz',geholt>0&&!localStorage.getItem('sabrly-ort:'+B.id));
  localStorage.setItem('sabrly-ort:'+B.id,'kaputt');render();ok('kaputter Merker stört nicht',!!q('[data-a="kaneu"]'));localStorage.removeItem('sabrly-ort:'+B.id);
  await wait(80);window.fetch=F;ptNeu();await bis(()=>localStorage.getItem('sabrly-ort:'+B.id));ok('mit Netz geht es von selbst weiter',!q('[data-a="kaneu"]')&&/Kaaba|Moment/.test(txt('.kaa-t')),[localStorage.getItem('sabrly-ort:'+B.id),txt('.kaa-t'),KO.erl]);ORTE=ORTE||O;
  S.settings.prayer.travel={...ort('Ankara'),from:today(),until:addDays(today(),2)};loadPrayerCities();seite();seite('kaaba');ev(0);ok('unterwegs zählt die Stadt dort',/Ankara · Kaaba bei 160°/.test(txt('.kaa-t')),txt('.kaa-t'));ok('keine deutsche Straßenkarte',!q('[data-a="kakarte"]'));
  S.settings.prayer.travel={...ort('Mekke'),from:today(),until:addDays(today(),2)};seite();seite('kaaba');ok('in Mekka: keine falsche Richtung',txt('.kaa-t .t')==='Du bist in Mekka'&&q('.kaa-s').classList.contains('leer'));S.settings.prayer.travel=null});

await step('Straßenkarte',async()=>{seite('kaaba');ok('lädt nichts von selbst',netz()===0);click('[data-a="kakarte"]');ok('fragt erst und sagt, was der Dienst sieht',/basemap\.de/.test(txt('#sheet'))&&/IP-Adresse/.test(txt('#sheet'))&&/Stadtmitte von Berlin/.test(txt('#sheet'))&&netz()===0);click('#sheet .btn:not(.pri)');await wait(60);ok('„Lieber nicht“: nichts geladen',UI.page.t==='kaaba'&&netz()===0&&!wLok(':karte'));
  seite('kaabak');ok('ohne Ja auch nicht über Umwege',UI.page.t==='kaaba'&&netz()===0);click('[data-a="kakarte"]');click('[data-a="kkja"]');await bis(()=>KK.da>3);ok('nach dem Ja lädt sie',UI.page.t==='kaabak'&&KK.bild.size>5&&!KK.weg,KK);
  const I=[...KK.bild.values()];ok('ohne Herkunft und ohne Ursprung',I.every(i=>i.referrerPolicy==='no-referrer'&&i.crossOrigin===null));const n=2**17,x=Math.floor((13.405/360+.5)*n);ok('Mitte ist die Stadtmitte',I.some(i=>i._k[0]===17&&Math.abs(i._k[1]-x)<12),I[0]?._k);
  ok('Quelle steht da',/© GeoBasis-DE \/ BKG 2026 · CC BY 4\.0/.test(txt('.kaa-q'))&&q('.kaa-q a').href==='https://www.bkg.bund.de/');const p=q('.kaa-kl path').getAttribute('d').match(/L(-?[\d.]+) (-?[\d.]+)/),w=gUm(Math.atan2(+p[1],-p[2])/GRAD);ok('Linie unter der echten Richtung',Math.abs(gAb(w,bq))<.1,[w,bq]);
  const X=KK.x,e=q('#kkarte'),pe=(t,x,y,id=1)=>e.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true}));pe('pointerdown',200,300);pe('pointermove',100,300);pe('pointerup',100,300);const s=(KK.x-X)*256*2**KK.z;ok('Schieben folgt dem Finger',Math.abs(s-100)<1,s);
  const z=KK.z,[cx,cy]=kkMitte(e),r=e.getBoundingClientRect();const M0=[KK.x,KK.y];pe('pointerdown',cx-50+r.left,cy+r.top,1);pe('pointerdown',cx+50+r.left,cy+r.top,2);pe('pointermove',cx-100+r.left,cy+r.top,1);pe('pointermove',cx+100+r.left,cy+r.top,2);pe('pointerup',0,0,1);pe('pointerup',0,0,2);ok('zwei Finger zoomen um die Mitte',Math.abs(KK.z-z-1)<.01&&Math.abs(KK.x-M0[0])<1e-9&&Math.abs(KK.y-M0[1])<1e-9,[KK.z,z]);
  click('[data-a="kkzoom"][data-v="-1"]');ok('Knöpfe',Math.abs(KK.z-z)<.01);for(let i=0;i<20;i++)ACT.kkzoom({dataset:{v:'-1'}});ok('nicht endlos hinaus',KK.z===6);for(let i=0;i<20;i++)ACT.kkzoom({dataset:{v:'1'}});ok('nicht endlos hinein',KK.z===18.7);
  const K=[KK.x,KK.y];back();ok('zu: nichts bleibt',!KK.bild.size&&UI.page.t==='kaaba');click('[data-a="kakarte"]');ok('fragt nicht noch einmal, dieselbe Stelle',UI.page.t==='kaabak'&&KK.x===K[0]);ok('Stelle wird nicht gespeichert',!Object.keys(localStorage).some(k=>String(localStorage.getItem(k)).includes(String(K[0]).slice(0,9)))&&!JSON.stringify(S).includes('karte'));
  KK.da=0;KK.weg=3;kkMelden();ok('ohne Netz: sagt es',/lädt gerade nicht/.test(txt('#kktext'))&&!!q('[data-a="kkwieder"]'));click('[data-a="kkwieder"]');ok('neuer Versuch',!/lädt gerade nicht/.test(txt('#kktext')),[KK.da,KK.weg,txt('#kktext')]);
  S.settings.prayer.on=false;render();ok('Gebet aus auf einem anderen Gerät: Seite schließt',!q('#kaa')&&!UI.page&&!KK.bild.size);S.settings.prayer.on=true;seite()});

const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\n');document.body.append(pre)})();
