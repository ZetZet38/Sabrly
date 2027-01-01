/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o)); // server data arrives frozen: always work on a copy
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pdate=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=pdate(s);d.setDate(d.getDate()+n);return iso(d)};
const wd=s=>(pdate(s).getDay()+6)%7;
const weekStart=s=>addDays(s,-wd(s));
const mkey=s=>'m-'+s.slice(0,7);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const newId=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-5);
const validTime=s=>/^\d{2}:\d{2}$/.test(s||'')?s:'';
const DN=['Mo','Di','Mi','Do','Fr','Sa','So'];
const DL=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const MN=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const MS=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const MOODS=['😞','😕','😐','🙂','😄'];
const fmtShort=s=>{const d=pdate(s);return DN[wd(s)]+', '+d.getDate()+'. '+MS[d.getMonth()]};
const fmtMid=s=>{const d=pdate(s);return DL[wd(s)]+', '+d.getDate()+'. '+MN[d.getMonth()]};
const fmtLong=s=>{const d=pdate(s);return DL[wd(s)]+', '+d.getDate()+'. '+MN[d.getMonth()]+' '+d.getFullYear()};
function kw(s){const d=pdate(s);d.setDate(d.getDate()+3-((d.getDay()+6)%7));const w1=new Date(d.getFullYear(),0,4);return 1+Math.round(((d-w1)/864e5-3+((w1.getDay()+6)%7))/7)}
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5.2 12.4l4.4 4.4 9.2-9.6"/></svg>';
const IC={
  del:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/></svg>',
  arch:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M4.5 10.5h15V18a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z"/><rect x="9" y="12.5" width="6" height="2" rx="1" fill="#C47B52"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  undo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2"/></svg>'};

/* ---------- state ---------- */
const ALLDAYS=[0,1,2,3,4,5,6];
function defaultState(){const t=iso(new Date());return{v:3,
  habits:[
    {id:'h-beten',name:'Beten',emoji:'🤲',freq:'daily',target:5,labels:['Fajr','Dhuhr','Asr','Maghrib','Isha'],days:ALLDAYS.slice(),time:'',created:t,archived:false},
    {id:'h-lesen',name:'1 Seite lesen',emoji:'📚',freq:'daily',target:1,labels:[],days:ALLDAYS.slice(),time:'',created:t,archived:false}],
  todos:[],quotes:[],plan:{text:'',days:{}},training:null,settings:{dayStart:0,v2:true,userName:'',trackerName:'',nudge:{on:true,at:1200},sit:{on:true,txt:{}},prayer:{on:false,habit:'',city:null,travel:null,buf:30,notify:true,since:''}}}}
const nurText=v=>typeof v==='string'?v:'';
const kennung=v=>typeof v==='string'||typeof v==='number'?String(v):'';
const ohneId=(v,i)=>v+(i>=0?'x'+i:newId()); // fehlt in gespeicherten Daten eine Kennung: feste nach Platz in der Liste, damit zweimal Normalisieren dasselbe ergibt
function normHabit(h,i){h=h||{};const days=Array.isArray(h.days)&&h.days.length?[...new Set(h.days.map(Number).filter(n=>n>=0&&n<7))].sort():ALLDAYS.slice();
  return{id:kennung(h.id)||ohneId('h-',i),name:String(h.name||'Habit'),emoji:h.emoji||'✅',freq:h.freq==='weekly'?'weekly':'daily',target:Math.max(1,+h.target||1),
    labels:Array.isArray(h.labels)?h.labels.map(String):[],days,time:validTime(h.time),created:nurText(h.created)||iso(new Date()),...(h.c0?{c0:String(h.c0)}:{}),archived:!!h.archived}}
function normTodo(x,i){x=x||{};return{id:kennung(x.id)||ohneId('t-',i),title:String(x.title||''),prio:['h','n','l'].includes(x.prio)?x.prio:'n',due:nurText(x.due)||null,time:validTime(x.time),done:!!x.done,doneAt:x.doneAt||null,created:x.created||null}}
// Tagesplan: {0–6: [{t: Uhrzeit, x: Text}]}
function planRein(D){const o={};if(D&&typeof D==='object')for(const [k,L] of Object.entries(D))if(Array.isArray(L)){const M=L.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map(x=>x.t==null||typeof x.t==='string'?x:{...x,t:''});if(M.length)o[k]=M}return o}
function normalize(s){s=clone(s)||{};const d=defaultState();
  const out={v:3,habits:Array.isArray(s.habits)?s.habits.map(normHabit):d.habits,todos:Array.isArray(s.todos)?s.todos.map(normTodo):[],
    plan:{text:String(s.plan?.text||''),days:planRein(s.plan?.days)},training:normTraining(s.training),settings:{...d.settings,...(s.settings||{})}};
  if(!s.settings||!s.settings.v2){out.settings.dayStart=0;out.settings.v2=true}
  const tb=out.settings.tabs;if(Array.isArray(tb))out.settings.tabs=tb.filter((t,i)=>typeof t==='string'&&/^[a-z]{1,20}$/.test(t)&&tb.indexOf(t)===i);else delete out.settings.tabs;
  out.settings.dayStart=Math.max(0,Math.min(6,+out.settings.dayStart||0));
  out.settings.userName=String(out.settings.userName||'').slice(0,30);out.settings.trackerName=String(out.settings.trackerName||'').slice(0,30);
  const si=out.settings.sit&&typeof out.settings.sit==='object'?out.settings.sit:{};const tx={};
  if(si.txt&&typeof si.txt==='object')for(const k of Object.keys(SIT_DEF))if(typeof si.txt[k]==='string'&&si.txt[k].trim())tx[k]=si.txt[k].slice(0,200);
  out.settings.sit={on:si.on!==false,txt:tx};
  const hz=normHz(out.settings.hz);if(Object.keys(hz).length)out.settings.hz=hz;else delete out.settings.hz;
  const kx=normKx(out.settings.kx);if(kx.length)out.settings.kx=kx;else delete out.settings.kx; // Komplexe
  if(out.settings.qaus!==true)delete out.settings.qaus; // Sätze und Verse ausgeblendet; fehlt es, sind sie an
  out.quotes=Array.isArray(s.quotes)?s.quotes.filter(q=>q&&String(q.t||'').trim()).map((q,i)=>({id:kennung(q.id)||ohneId('q-',i),type:q.type==='vers'?'vers':'satz',t:String(q.t).slice(0,400),src:String(q.src||'').slice(0,60)})):[];
  return out}
// kurzer Satz, wenn alles geschafft ist (eigene Texte von früher bleiben gültig)
const SIT_DEF={missed1:{def:''},missed2:{def:''},morning:{def:''},evening:{def:''},done:{def:'Alhamdulillah.'},best:{def:''}};
const sitText=k=>(S.settings.sit.txt[k]||'').trim()||SIT_DEF[k].def;
const QSUG=['Um die Dinge zu kriegen, die ich nie hatte, muss ich Dinge tun, die ich noch nie getan habe.','Allah ist der beste Planer.','Die kleinste ehrliche Version zählt.','Erst machen. Das Gefühl kommt danach.','Disziplin heißt, ein Versprechen an mich selbst zu halten.','Nicht perfekt sein. Nur nicht zweimal auslassen.','Wer jeden Tag ein bisschen macht, überholt den, der auf Motivation wartet.'];
let S=defaultState(),LOGS={};
const UI={qOff:{},qType:'satz',qDraft:{t:'',src:''},qa:{due:'',imp:false},tab:'heute',sel:null,showDone:false,showArch:false,statW:null,statM:null,calM:null,page:null,stack:[]};

const NOW=()=>window.__now?window.__now():Date.now(); // __now: nur für Tests
const today=()=>{const n=new Date(NOW());return iso(new Date(n.getFullYear(),n.getMonth(),n.getDate()-(n.getHours()<(S.settings.dayStart||0)?1:0)))}; // über die Wanduhr, stimmt auch bei Zeitumstellung
const kalTag=()=>iso(new Date(NOW())); // Kalendertag: Gebete richten sich nach der Uhr, nicht nach dem Tagesbeginn
const dayGet=d=>LOGS[mkey(d)]?.days?.[d]||null;
function dayEnsure(d){const k=mkey(d);if(!LOGS[k]||typeof LOGS[k]!=='object')LOGS[k]={days:{}};if(!LOGS[k].days)LOGS[k].days={};if(!LOGS[k].days[d])LOGS[k].days[d]={};return LOGS[k].days[d]}
/* Ein neues Ziel gilt ab heute. Der Habit selbst trägt immer das heutige, was vorher galt, steht in S.settings.hz: {Habit: {'JJJJ-MM-TT': {f: Art, t: Ziel, d: Wochentage}}}, gültig für alle Tage VOR dem Datum.
   Ohne das bewertete ein höheres Ziel auch die Vergangenheit neu: Serie weg, „seit 92 Tagen offen“. In settings, weil eine noch offene alte App unbekannte Felder am Habit löscht, dort aber nicht. Das Scriptable-Skript rechnet gleich */
function hzu(h,d){const Z=d&&S.settings.hz?.[h.id];if(!Z)return null;let k='';for(const b in Z)if(b>d&&(!k||b<k))k=b;return k?Z[k]:null}
const hzJetzt=h=>({f:h.freq,t:h.freq==='weekly'?h.target:tgt(h),...(h.freq==='daily'&&h.days.length<7?{d:h.days.join('')}:{})});
function hzMerken(h,neu){const t=today(),a=hzJetzt(h),n=hzJetzt({...h,...neu}),Z=S.settings.hz||{},H={...Z[h.id]},g=(x,y)=>x.f===y.f&&x.t===y.t&&(x.d||'')===(y.d||'');if(h.created>=t||g(a,n))return false;
  if(!H[t])H[t]=a;else if(g(H[t],n))delete H[t];const K=Object.keys(H).sort().slice(-20);S.settings.hz={...Z,[h.id]:Object.fromEntries(K.map(k=>[k,H[k]]))};if(!K.length)delete S.settings.hz[h.id];return !!H[t]}
function normHz(z){const o={};for(const [id,H] of Object.entries(z&&typeof z==='object'&&!Array.isArray(z)?z:{})){const r={};for(const [b,x] of Object.entries(H&&typeof H==='object'?H:{}))if(/^\d{4}-\d\d-\d\d$/.test(b)&&x&&['daily','weekly'].includes(x.f)&&+x.t>0)r[b]={f:x.f,t:Math.round(+x.t)||1,...(/^[0-6]{1,6}$/.test(x.d)?{d:x.d}:{})};if(Object.keys(r).length)o[id]=r}return o}
// war er früher ein Wochen-Habit, war kein einzelner Tag ein Muss: Es zählt nur, was erledigt ist
const scheduled=(h,d)=>{if(h.freq==='weekly')return true;const z=hzu(h,d);return z?z.f==='weekly'?hv(h,d)>0:!z.d||z.d.includes(wd(d)):!h.days||h.days.length>=7||h.days.includes(wd(d))};
const active=d=>S.habits.filter(h=>!h.archived&&h.created<=d&&scheduled(h,d));
// Ziel am Tag d, ohne d das heutige; wziel: Wochenziel der Woche ab ws
const tgt=(h,d)=>{const z=hzu(h,d);return z?z.f==='daily'?z.t:1:h.freq==='daily'?Math.max(1,h.labels?.length||h.target||1):1};
const wziel=(h,ws)=>{const z=hzu(h,addDays(ws,6));return z&&z.f==='weekly'?z.t:h.target};
const hraw=(h,d)=>dayGet(d)?.h?.[h.id];
function hv(h,d){const v=hraw(h,d);return Array.isArray(v)?v.length:(+v||0)}
const isDone=(h,d)=>hv(h,d)>=tgt(h,d);
const frac=(h,d)=>Math.min(1,hv(h,d)/tgt(h,d));
function weekCount(h,ws,until){let c=0;for(let i=0;i<7;i++){const d=addDays(ws,i);if(until&&d>until)break;if(isDone(h,d))c++}return c}
function streak(h){const t=today();
  if(h.freq==='daily'){let d=t,n=0;if(scheduled(h,t)&&!isDone(h,t))d=addDays(t,-1);
    for(let i=0;i<3700&&d>=h.created;i++){if(!scheduled(h,d)){d=addDays(d,-1);continue}if(!isDone(h,d))break;n++;d=addDays(d,-1)}return n}
  let ws=weekStart(t);if(weekCount(h,ws,t)<h.target)ws=addDays(ws,-7);let n=0;
  for(let i=0;i<530&&addDays(ws,6)>=h.created&&weekCount(h,ws,t)>=wziel(h,ws);i++){n++;ws=addDays(ws,-7)}return n}
function bestStreak(h){const t=today();let best=0,cur=0;
  if(h.freq==='daily'){for(let d=h.created,i=0;d<=t&&i<3700;d=addDays(d,1),i++){if(!scheduled(h,d))continue;if(isDone(h,d)){cur++;best=Math.max(best,cur)}else if(d<t)cur=0}return best}
  for(let ws=weekStart(h.created),i=0;ws<=t&&i<530;ws=addDays(ws,7),i++){if(weekCount(h,ws,t)>=wziel(h,ws)){cur++;best=Math.max(best,cur)}else if(addDays(ws,6)<t)cur=0}return best}
function dayScore(d){const a=active(d);const dl=a.filter(h=>h.freq==='daily');const L=dl.length?dl:a;if(!L.length)return 0;return L.reduce((s,h)=>s+frac(h,d),0)/L.length}
const hasHabits=d=>active(d).length>0;
// Anteil in Prozent, null = noch nichts zu bewerten. Der heutige Tag zählt erst, wenn er erledigt ist
function monthRate(h,M){const t=today(),[y,m]=M.split('-').map(Number),dim=new Date(y,m,0).getDate();let el=0,hit=0;
  // Wochen-Habit: Anteil am Wochenziel. Eine Woche gehört zu dem Monat, in dem ihr Donnerstag liegt, die laufende zählt erst, wenn sie geschafft ist
  if(h.freq==='weekly'){for(let ws=weekStart(M+'-01');ws<=t&&addDays(ws,3).slice(0,7)<=M;ws=addDays(ws,7)){if(addDays(ws,3).slice(0,7)<M||addDays(ws,6)<h.created)continue;const T=wziel(h,ws),c=Math.min(weekCount(h,ws,t),T);if(addDays(ws,6)>=t&&c<T)continue;el+=T;hit+=c}return el?Math.round(hit/el*100):null}
  for(let i=1;i<=dim;i++){const d=`${M}-${pad(i)}`;if(d>t||d<h.created||!scheduled(h,d)||(d===t&&!isDone(h,d)))continue;el++;if(isDone(h,d))hit++}return el?Math.round(hit/el*100):null}

