/* ---------- Kalender: Schichtplan, Urlaub, Termine (Daten und Rechnen) ----------
   Eigenes Dokument „kal“, state bleibt unberührt:
     {on, l, a:{Kennung:{n,k,c,v,b}}, o:[Reihenfolge], p:[{ab,m,n}], d:{Tag:{s?,u?}}, e:{Kennung:{n,d,z?,v?,b?,r?,w?,c}}, k:[{i,n,c,v?,b?}]}
   l = Bundesland für Feiertage ('' = nur die bundesweiten, '-' = keine)
   a = Schichten: Name, Kürzel, Farbe, von, bis · p = Schichtplan: m ist ein Durchlauf des Musters und beginnt am Tag ab, danach von vorn.
     Es gilt immer nur ein Plan: Ein neuer ersetzt den alten ganz. Mehrere Abschnitte gibt es nur, wenn jemand „Ab einem Tag“ wechselt, dann bleibt der alte bis dahin. m leer = ab da kein festes Muster.
   d = nur Abweichungen vom Plan: s = Schicht an diesem Tag ('' = frei), u = 'u' Urlaub, 'k' krank
   e = Termine und Eigenes: z = letzter Tag, v/b = Uhrzeit, r = 'w' jede Woche, 'm' jeden Monat, 'j' jedes Jahr, w = Erinnerung in Minuten vorher
   k = eigene Kurzwahlen: Vorlagen, die ein Tipp als Termin auf einen Tag setzt
   Im Jahr entstehen so nur die Abweichungen, nie 365 Einträge. */
const KCOLS=['y','o','n','b','t','g','p','r'],KABW={u:'Urlaub',k:'Krank'};
const KSTD={F:{n:'Früh',k:'F',c:'y',v:'06:00',b:'14:00'},S:{n:'Spät',k:'S',c:'r',v:'14:00',b:'22:00'},N:{n:'Nacht',k:'N',c:'b',v:'22:00',b:'06:00'},T:{n:'Tag',k:'T',c:'o',v:'06:00',b:'18:00'},X:{n:'Nacht 12 h',k:'N',c:'n',v:'18:00',b:'06:00'},D:{n:'24 Stunden',k:'24',c:'t',v:'07:00',b:'07:00'}};
// Bekannte Schichtsysteme, ein Durchlauf je Zeile („-“ = frei). w: beginnt am Montag.
// Die ersten beiden sind Schichtkalender 2027 mit festen Schichten (Belegschaftsgruppen, in der App „Schicht 1“ bis „Schicht 5“): an = erster Tag des Durchlaufs, gr = um wie viele Tage diese Schicht später dran ist,
// ab = ab wann der Kalender gilt. Abgelesen aus dem PDF „28-Tage-Rotation“ (jede Zelle) und dem gedruckten Kalender mit fünf Belegschaftsgruppen (Januar bis Juni).
const KSYS=[
  {g:'Schichtkalender 2027',n:'4 Schichten, 28 Tage',m:'NNN----FFFSSS-SSSNNNN---FFFF',w:1,an:'2027-01-04',ab:'2027-01-01',l:'NW',gr:[['Wie im Kalender 2027',0],['Eine Woche später',7],['Zwei Wochen später',14],['Drei Wochen später',21]]},
  {g:'Schichtkalender 2027',n:'5 Schichten, 35 Tage',m:'FFFSSS-NNNN------FFFFSSS-NNN-------',w:1,an:'2027-01-04',ab:'2027-01-01',l:'NW',gr:[['Schicht 1',0],['Schicht 2',14],['Schicht 3',28],['Schicht 4',7],['Schicht 5',21]]},
  {g:'Im Wochenwechsel',n:'Früh und Spät',m:'FFFFF--SSSSS--',w:1},
  {g:'Im Wochenwechsel',n:'Früh, Spät, Nacht',m:'FFFFF--SSSSS--NNNNN--',w:1},
  {g:'Im Wochenwechsel',n:'Früh, Nacht, Spät',m:'FFFFF--NNNNN--SSSSS--',w:1},
  {g:'Im Wochenwechsel',n:'Jede Woche gleich',m:'FFFFF--',w:1},
  {g:'Rund um die Uhr',n:'2 Früh, 2 Spät, 2 Nacht, 4 frei',m:'FFSSNN----'},
  {g:'Rund um die Uhr',n:'2 Früh, 2 Spät, 2 Nacht, 3 frei',m:'FFSSNN---'},
  {g:'Rund um die Uhr',n:'2 Früh, 2 Spät, 2 Nacht, 2 frei',m:'FFSSNN--'},
  {g:'Rund um die Uhr',n:'Konti mit 2 und 3 Schichten',m:'FFSSNNN--FFSSSNN--FFFSSNN---',w:1},
  {g:'Rund um die Uhr',n:'Konti mit 7 Schichten am Stück',m:'FFFFFFF--SSSSSSS--NNNNNNN---'},
  {g:'12 und 24 Stunden',n:'Tag, Nacht, 2 frei',m:'TX--'},
  {g:'12 und 24 Stunden',n:'2 Tag, 2 Nacht, 4 frei',m:'TTXX----'},
  {g:'12 und 24 Stunden',n:'2-2-3, Tag und Nacht',m:'TT--TTT--TT---XX--XXX--XX---',w:1},
  {g:'12 und 24 Stunden',n:'24 Stunden Dienst, 48 frei',m:'D--'},
  {g:'12 und 24 Stunden',n:'24 Stunden Dienst, 72 frei',m:'D---'}].map(s=>({...s,m:[...s.m].map(c=>c==='-'?'':c)}));
const kalLeer=()=>({on:0,l:'',a:{},o:[],p:[],d:{},e:{},k:[]});
let KAL=kalLeer();
const kOn=()=>!!KAL.on;
const kId=x=>typeof x==='string'&&/^[A-Za-z0-9-]{1,24}$/.test(x)&&!/^(constructor|prototype|__proto__)$/.test(x),kDat=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&iso(pdate(s))===s;
const normArt=a=>({n:String(a.n||'Schicht').trim().slice(0,20)||'Schicht',k:String(a.k||a.n||'?').trim().slice(0,2)||'?',c:KCOLS.includes(a.c)?a.c:'t',v:validTime(a.v),b:validTime(a.b)});
function normEv(e){if(!e||typeof e!=='object'||!kDat(e.d))return null;const n=String(e.n||'').trim().slice(0,80);if(!n)return null;const o={n,d:e.d,c:KCOLS.includes(e.c)?e.c:'t'};
  if(kDat(e.z)&&e.z>e.d)o.z=e.z;if(validTime(e.v)){o.v=e.v;if(validTime(e.b))o.b=e.b}if(['w','m','j'].includes(e.r))o.r=e.r;if(e.w!=null&&Number.isFinite(+e.w))o.w=Math.max(0,Math.min(20160,Math.round(+e.w)));return o}
function normKw(x){if(!x||typeof x!=='object'||!kId(x.i))return null;const n=String(x.n||'').trim().slice(0,40);if(!n)return null;const o={i:x.i,n,c:KCOLS.includes(x.c)?x.c:'t'};if(validTime(x.v)){o.v=x.v;if(validTime(x.b))o.b=x.b}return o}
function normKal(r){r=clone(r)||{};const o=kalLeer(),ob=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};o.on=r.on?1:0;o.l=LAND[r.l]||r.l==='-'?r.l:'';
  for(const [k,v] of Object.entries(ob(r.a)).sort((a,b)=>a[0]<b[0]?-1:1).slice(0,20))if(kId(k)&&v&&typeof v==='object')o.a[k]=normArt(v);
  o.o=[...new Set([...(Array.isArray(r.o)?r.o:[]).filter(k=>o.a[k]),...Object.keys(o.a)])];
  o.p=(Array.isArray(r.p)?r.p:[]).filter(p=>p&&kDat(p.ab)&&Array.isArray(p.m)).map(p=>({ab:p.ab,m:p.m.slice(0,366).map(x=>o.a[x]?x:''),n:String(p.n||'').slice(0,60)})).sort((a,b)=>a.ab<b.ab?-1:1);
  for(const [d,v] of Object.entries(ob(r.d)).sort((a,b)=>a[0]<b[0]?-1:1)){if(!kDat(d)||!v||typeof v!=='object')continue;const x={};if(v.s===''||o.a[v.s])x.s=v.s;if(KABW[v.u])x.u=v.u;if(Object.keys(x).length)o.d[d]=x}
  for(const [k,v] of Object.entries(ob(r.e)).sort((a,b)=>a[0]<b[0]?-1:1)){const e=kId(k)&&normEv(v);if(e)o.e[k]=e}
  o.k=(Array.isArray(r.k)?r.k:[]).map(normKw).filter(Boolean).slice(0,24);
  return o}
const kSichern=(ms=300)=>touch('kal',ms);
function kalLokal(){try{localStorage.setItem(lsKey()+':kal',JSON.stringify(KAL))}catch(e){}}
function kalLaden(key){try{KAL=normKal(JSON.parse(localStorage.getItem((key||lsKey())+':kal')||'null'))}catch(e){KAL=kalLeer()}}
const kDa=()=>!gleich(KAL,kalLeer()); // etwas eingetragen

/* --- Feiertage --- */
const LAND={BW:'Baden-Württemberg',BY:'Bayern',BE:'Berlin',BB:'Brandenburg',HB:'Bremen',HH:'Hamburg',HE:'Hessen',MV:'Mecklenburg-Vorpommern',NI:'Niedersachsen',NW:'Nordrhein-Westfalen',RP:'Rheinland-Pfalz',SL:'Saarland',SN:'Sachsen',ST:'Sachsen-Anhalt',SH:'Schleswig-Holstein',TH:'Thüringen'};
const FTAGE={};
function feiertage(y,l){const k=y+l;if(FTAGE[k])return FTAGE[k];const F={},j=(t,n,L)=>{if(!L||l&&L.includes(l))F[y+'-'+t]=n};
  const a=y%19,b=Math.floor(y/100),c=y%100,h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,q=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,m=Math.floor((a+11*h+22*q)/451),z=h+q-7*m+114,o=`${y}-${pad(Math.floor(z/31))}-${pad(z%31+1)}`,O=(n,t,L)=>{if(!L||l&&L.includes(l))F[addDays(o,n)]=t};
  j('01-01','Neujahr');j('01-06','Heilige Drei Könige','BW BY ST');j('03-08','Frauentag','BE MV');O(-2,'Karfreitag');O(1,'Ostermontag');j('05-01','Tag der Arbeit');O(39,'Christi Himmelfahrt');O(50,'Pfingstmontag');O(60,'Fronleichnam','BW BY HE NW RP SL');
  j('08-15','Mariä Himmelfahrt','SL');j('09-20','Weltkindertag','TH');j('10-03','Tag der Deutschen Einheit');j('10-31','Reformationstag','BB HB HH MV NI SH SN ST TH');j('11-01','Allerheiligen','BW BY NW RP SL');if(l==='SN')F[addDays(`${y}-11-22`,-((wd(`${y}-11-22`)+5)%7))]='Buß- und Bettag';
  j('12-25','1. Weihnachtstag');j('12-26','2. Weihnachtstag');return FTAGE[k]=F}
const feiertag=d=>KAL.l==='-'?'':feiertage(+d.slice(0,4),KAL.l)[d]||'';
// Im Monat ist je Tag wenig Platz
const FKURZ={'Heilige Drei Könige':'3 Könige','Ostermontag':'Ostern','Tag der Arbeit':'1. Mai','Christi Himmelfahrt':'Himmelf.','Pfingstmontag':'Pfingsten','Fronleichnam':'Fronleich.','Mariä Himmelfahrt':'Mariä H.','Weltkindertag':'Kindertag','Tag der Deutschen Einheit':'Einheit','Allerheiligen':'Allerheil.','Reformationstag':'Reform.','Buß- und Bettag':'Bußtag','1. Weihnachtstag':'Weihn.','2. Weihnachtstag':'Weihn.'};

/* --- Ramadan und islamische Feiertage (immer an, aus mit S.settings.islaus) ---
   Der islamische Monat beginnt mit der neuen Mondsichel. HMON sagt ab dem 1. Muharram HVON je Monat, ob er 30 (1) oder 29 (0) Tage hat: bis 2035 die amtlichen Termine von Diyanet,
   danach nach derselben Regel gerechnet (dev/kalender/hidschra.py). Ein Eintrag: n Name, k kurz für den Monat, u was darunter steht, b = Band über mehrere Tage, t = Tag darin */
const HVON=[1446,'2024-07-07'],HMON='011101100100101101110010010101110101001010110110100101010110110010101010111001010011011010101010101011010101010011011010100101011101010010101110101001001110110100100110110110010101010110101010101010110101010010111010101001011011010100101011011010010101011101001001101101101000110101110010101001110101';
let HAB=null; // erster Tag jedes Monats als Tagesnummer
function hidschra(d){const n=kNr(d);if(!HAB){let t=kNr(HVON[1]);HAB=[t];for(const c of HMON)HAB.push(t+=29+ +c)}
  if(!(n>=HAB[0]&&n<HAB[HMON.length]))return null;let i=Math.floor((n-HAB[0])/29.6);while(HAB[i+1]<=n)i++;return {y:HVON[0]+Math.floor(i/12),m:i%12+1,d:n-HAB[i]+1,n:HAB[i+1]-HAB[i]}}
const ABEND='Beginnt am Abend',ISL={'1-1':['Islamisches Neujahr','Neujahr'],'1-10':['Aschura','Aschura','10. Muharram'],'3-11':['Mevlid-Nacht','Mevlid',ABEND],'7-1':['Beginn der drei Monate','Radschab','1. Radschab'],'7-26':['Miradsch-Nacht','Miradsch',ABEND],
  '8-14':['Berat-Nacht','Berat',ABEND],'9-26':['Kadir-Nacht','Kadir',ABEND],'12-9':['Arafat-Tag','Arafat','Vortag des Opferfests']};
function islTage(d){const h=S.settings.islaus?null:hidschra(d);if(!h)return [];const L=[],x=ISL[h.m+'-'+h.d],band=(n,k,t,g)=>{if(t>0&&t<=g)L.push({n,k,u:`Tag ${t} von ${g}`,b:'isl'+h.m,t})};
  if(wd(d)===3){const f=hidschra(addDays(d,1));if(f&&f.m===7&&f.d<=7)L.push({n:'Regaib-Nacht',k:'Regaib',u:ABEND})} // vor dem ersten Freitag im Radschab, auch wenn das noch der Monat davor ist
  if(x)L.push({n:x[0],k:x[1],u:x[2]||`1. Muharram ${h.y}`});
  if(h.m===9)band('Ramadan','Ramadan',h.d,h.n);if(h.m===10)band('Ramadanfest','Bayram',h.d,3);if(h.m===12)band('Opferfest','Opferfest',h.d-9,4);return L}

/* --- rechnen --- */
const kNr=s=>{const [y,m,d]=s.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5)},kMod=(a,n)=>((a%n)+n)%n;
const kDreh=(m,n)=>m.map((_,i)=>m[kMod(i+n,m.length)]); // Muster so drehen, dass es n Tage später beginnt
// Schicht laut Plan: Kennung, '' = frei, null = kein Plan für diesen Tag
function kPlan(d){let p=null;for(const x of KAL.p)if(x.ab<=d)p=x;return p&&p.m.length?p.m[kMod(kNr(d)-kNr(p.ab),p.m.length)]:null}
// Ein Tag: p = laut Plan, s = tatsächlich, u = Urlaub oder krank, x = wie er abweicht
function kTag(d){const v=KAL.d[d]||{},p=kPlan(d),s=v.s!==undefined?v.s:p;return {p,s,u:v.u||'',x:v.s===undefined||v.s===p||p===null?'':!p?'Zusatzschicht':s?'Getauscht':'Frei genommen'}}
const kArt=id=>KAL.a[id]||KSTD[id]||null,kArbeit=d=>{const T=kTag(d);return !!T.s&&!T.u};
const kHat=()=>kOn()&&(KAL.p.some(p=>p.m.length)||Object.values(KAL.d).some(x=>x.s));
const kMin=t=>+t.slice(0,2)*60+ +t.slice(3);
// Einordnung für Training und Widgets: F = Schicht am Vormittag, S = am Nachmittag, N = über Nacht
const kKl=a=>{if(!a||!a.v)return 'F';const v=kMin(a.v);return v>=240&&v<660?'F':v>=660&&v<1080?'S':'N'};
// Schicht eines Tages für Training und Widgets. Kennt der Kalender den Tag nicht, zählt, was früher im Wochenplan stand
const schichtKl=d=>{if(kHat()){const T=kTag(d);if(T.u)return '';if(T.s!==null)return T.s?kKl(kArt(T.s)):''}const ws=weekStart(d),w=wkOf(ws);return w&&w.s&&w.s[wd(d)]||''};
const kName=a=>/^(Früh|Spät|Nacht|Tag)$/.test(a.n)?a.n+'schicht':a.n;
const kZeit=x=>x.v?x.v+(x.b?' bis '+x.b:''):'';
// Termine eines Tages: mehrtägige zählen an jedem Tag, wiederholte ab ihrem ersten
function kEvAm(e,d){if(d<e.d)return false;const n=e.z?kNr(e.z)-kNr(e.d):0,t=kNr(d)-kNr(e.d);if(!e.r)return t<=n;if(e.r==='w')return t%7<=n;
  for(let i=0;i<=n;i++){const s=addDays(d,-i);if(s<e.d)break;const a=e.d.slice(8),b=s.slice(8),l=new Date(+s.slice(0,4),+s.slice(5,7),0).getDate();if((a===b||(+a>l&&+b===l))&&(e.r==='m'||s.slice(5,7)===e.d.slice(5,7)))return true}return false}
const kTermine=d=>Object.entries(KAL.e).filter(([,e])=>kEvAm(e,d)).map(([id,e])=>({id,...e})).sort((a,b)=>(a.v||'')<(b.v||'')?-1:(a.v||'')>(b.v||'')?1:a.n.localeCompare(b.n,'de'));
// Ein Satz: bis wann gearbeitet wird oder frei ist, und was danach kommt
function kWieLange(t){if(!kHat()||kTag(t).s===null)return '';const w=kArbeit(t);let n=1;while(n<60&&kArbeit(addDays(t,n))===w)n++;const e=addDays(t,n);if(n>=60||kTag(e).s===null)return '';
  const l=addDays(e,-1),bis=n===2?'Bis morgen':n<=7?'Bis '+DL[wd(l)]:`Bis ${pdate(l).getDate()}. ${MN[pdate(l).getMonth()]}`;
  if(!w){const a=kName(kArt(kTag(e).s));return n===1?`Morgen ${a}`:`${bis} frei, dann ${a}`}
  let f=1;while(f<30&&!kArbeit(addDays(e,f))&&kTag(addDays(e,f)).s!==null)f++;const g=f>=30?'frei':f===1?'ein Tag frei':`${ZW[f]||f} Tage frei`;return n>1?`${bis} Schicht, dann ${g}`:f===1?'Morgen frei':`Ab morgen ${g}`}

/* --- Muster beschreiben: „2 Früh, 2 Spät, 2 Nacht, 4 frei“ --- */
function kText(m){if(!m.length)return 'Kein festes Muster';const nm=x=>x?(kArt(x)||{n:'?'}).n:'frei',L=m.length;let s=0;while(s<L&&!(m[s]&&!m[kMod(s-1,L)]))s++;if(s===L)for(s=0;s<L&&m[s]===m[kMod(s-1,L)];)s++;if(s===L)return `Immer ${nm(m[0])}`;
  const R=[];for(const x of kDreh(m,s)){const z=R[R.length-1];if(z&&z[0]===x)z[1]++;else R.push([x,1])}
  if(L%7===0&&R.length>1&&R.every(([x,n],i)=>i%2?!x&&n===2:x&&n===5)){const w=R.filter(r=>r[0]).map(r=>nm(r[0]));return w.length===1?`Jede Woche ${w[0]}`:`${w.join(', ')} im Wochenwechsel`}
  return R.length>6?`Wiederholt sich alle ${L%7?L+' Tage':L/7+' Wochen'}`:R.map(([x,n])=>`${n>1?n+' ':''}${nm(x)}`).join(', ')}

/* --- Muster erkennen ---
   seq: eingetragene Tage der Reihe nach (Kennung, '' = frei, null = nicht eingetragen), mo: Wochentag des ersten (0 = Montag).
   Liefert Vorschläge {m: Durchlauf ab dem ersten Tag, n: Name, sicher, ab?: Tage, die nicht passen}. Zuerst, was sich wirklich wiederholt,
   dann bekannte Schichtsysteme, die zu allem Eingetragenen passen. Bei langen Listen dürfen einzelne Tage abweichen (Tausch, Zusatzschicht). */
function kErkenne(seq,mo){const L=seq.length,K=seq.filter(x=>x!==null).length,out=[],da=new Set(),rein=c=>{const k=Array.from({length:84},(_,i)=>c.m[i%c.m.length]).join();if(!da.has(k)){da.add(k);out.push(c)}};
  if(K<4||new Set(seq.filter(x=>x!==null)).size<2)return out;
  const falte=p=>{const m=Array(p).fill(null);let n=0;for(let i=0;i<L;i++){const x=seq[i];if(x===null)continue;if(m[i%p]===null)m[i%p]=x;else if(m[i%p]!==x)return null;else n++}return m.includes(null)||n<Math.max(3,Math.ceil(p/4))?null:m};
  for(let p=2;p<L;p++){const m=falte(p);if(m){rein({m,n:kText(m),sicher:true});break}}
  const zwoelf=!seq.includes('X')&&seq.includes('N'); // wer „Nacht“ eintippt, meint auch bei 12-Stunden-Systemen seine Nacht
  for(const s of KSYS.map(s=>zwoelf&&s.m.includes('X')?{...s,m:s.m.map(x=>x==='X'?'N':x)}:s))for(let k=0;k<s.m.length;k++){if(s.w&&k%7!==mo)continue;if(seq.every((x,i)=>x===null||x===s.m[(k+i)%s.m.length]))rein({m:kDreh(s.m,k),n:s.n,sys:1})}
  if(!out.length&&L>=21){let b=null;for(let p=4;p<=L/2;p++){const m=[],ab=[];for(let j=0;j<p;j++){const z={};for(let i=j;i<L;i+=p)if(seq[i]!==null)z[seq[i]]=(z[seq[i]]||0)+1;const e=Object.entries(z).sort((a,c)=>c[1]-a[1]);if(!e.length||(e[1]&&e[1][1]===e[0][1])){m.length=0;break}m.push(e[0][0])}
      if(m.length<p)continue;for(let i=0;i<L;i++)if(seq[i]!==null&&seq[i]!==m[i%p])ab.push(i);if(ab.length<=Math.max(1,Math.floor(K*.07))&&new Set(m).size>1&&(!b||ab.length<b.ab.length))b={m,n:kText(m),sicher:true,ab}}
    if(b)rein(b)}
  return out}
// Plan übernehmen: m beginnt am Tag d. gilt = ab wann (der erste Plan füllt auch den laufenden Monat davor), ganz = der bisherige verschwindet, sonst bleibt er bis dahin
function kSetzen(m,d,gilt,n,ganz){const von=gilt||[d,today()].sort()[0].slice(0,8)+'01';KAL.p=ganz?[]:KAL.p.filter(p=>p.ab<von);KAL.p.push({ab:von,m:m.length?kDreh(m,kNr(von)-kNr(d)):[],n:n||''})}
function kArtDa(id){if(KAL.a[id]||!KSTD[id])return;KAL.a[id]={...KSTD[id]};KAL.o.push(id)}
/* --- welcher Plan gilt --- */
const kMitP=()=>KAL.p.some(p=>p.m.length);
// Abschnitte mit Muster, bis = letzter Tag ('' = offen)
const kAbschn=()=>KAL.p.map((p,i)=>({...p,bis:KAL.p[i+1]?addDays(KAL.p[i+1].ab,-1):''})).filter(p=>p.m.length);
// Der Abschnitt, der heute gilt, sonst der nächste. Nichts = kein Plan oder nur noch ein beendeter
const kJetzt=()=>kAbschn().find(p=>!p.bis||p.bis>=today());
const kStart=(s,k)=>s.gr?addDays(s.an,s.gr[k][1]):addDays(today(),-k); // Tag, an dem der Durchlauf beginnt
const kAn=(s,k,d)=>s.m[kMod(kNr(d)-kNr(kStart(s,k)),s.m.length)];
// Welches System und welche Schicht darin: Es zählt das Muster, nicht der gespeicherte Name (dort steht bei älteren Plänen noch „Gruppe 3“).
// i = Stelle in KSYS (-1 = eigenes Muster), k = Schicht oder Tag im Durchlauf, an dem heute steht, t = Name, u = was darunter steht
function kWer(p){for(let i=0;i<KSYS.length;i++){const s=KSYS[i],L=s.m.length;if(p.m.length!==L)continue;
    for(let k=0;k<(s.gr?s.gr.length:L);k++)if(p.m.every((x,j)=>x===kAn(s,k,addDays(p.ab,j)))){const g=s.gr?s.gr[k][0]:'';return /^Schicht/.test(g)?{i,k,t:g,u:s.n}:{i,k,t:s.n,u:g}}}
  return {i:-1,k:null,t:p.n.replace(/^5 Gruppen/,'5 Schichten').replace(/Gruppe (\d)/,'Schicht $1')||kText(p.m),u:''}}
// Ab wann der neue Plan gilt. Der erste füllt den laufenden Monat, feste Kalender beginnen nicht vor ihrem ersten Tag. Danach tritt der neue ganz an die Stelle des alten;
// nur mit „Ab einem Tag“ (f.wie) bleibt der bis dahin stehen. f.ab = von Hand gewählt, a = erster eingetippter Tag
function kGilt(f,s,a){if(kDat(f.ab))return f.ab;const t=today(),A=kAbschn(),min=s&&!A.some(p=>KSYS[kWer(p).i]===s)&&s.ab||'';if(!A.length)return [t.slice(0,8)+'01',min].sort()[1];return f.wie?[a||t,min].sort()[1]:[A[0].ab,a||A[0].ab].sort()[0]}
// Einzeln eingetragene Schichten ab von, die vom neuen Plan abweichen (neu: Tag → Schicht, '' = frei, null = kein Plan)
const kEinzeln=(neu,von)=>Object.keys(KAL.d).filter(d=>{const s=KAL.d[d].s;return s!==undefined&&d>=von&&s!==neu(d)});
const kWeg=(d,k)=>{const x={...KAL.d[d]};delete x[k];if(Object.keys(x).length)KAL.d[d]=x;else delete KAL.d[d]};
// Plan beenden: ab heute oder ganz, samt einzeln eingetragenen Schichten. Urlaub, Krank und Termine bleiben
function kEnde(ganz){const t=today();KAL.p=ganz?[]:[...KAL.p.filter(p=>p.ab<t),{ab:t,m:[],n:''}];for(const d of Object.keys(KAL.d))if(ganz||d>=t)kWeg(d,'s')}
