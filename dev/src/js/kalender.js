/* ---------- Kalender: Seiten und Aktionen (Daten und Rechnen: kalender-daten.js) ----------
   vKalender = Reiter „Kalender“ · kplan = Tage eintippen, Muster erkennen · ksys = Schichtsystem wählen · kheute = Schicht wählen oder antippen, wo man heute steht
   karts = Schichten und Zeiten · skal = Einstellungen. Alles Kleine öffnet als Fenster über dem Kalender (FENS): kwahl = ein Tag, kzeit = mehrere Tage, kev = Termin, kart = Schicht oder Kurzwahl
   Bildsprache: Farbe = Schicht, gleiche Tage hängen zusammen, alle Zahlen einer Woche stehen auf einer Linie. Die Uhrzeit einer Schicht zeigt nur der Kopf, als Stück des Sonnenlaufs. */
const kLang=a=>{if(!a.v||!a.b)return 0;const n=kMin(a.b)-kMin(a.v);return n>0?n:n+1440};
const kTagName=(d,j)=>`${DL[wd(d)]}, ${pdate(d).getDate()}. ${MN[pdate(d).getMonth()]}${j&&d.slice(0,4)!==today().slice(0,4)?' '+d.slice(0,4):''}`,kKurz=d=>`${pdate(d).getDate()}. ${MN[pdate(d).getMonth()]}`;
// Ein Tag als Band: k = womit er zusammenhängt, null = frei oder unbekannt
function kBand(T){if(T.u)return {k:'u'+T.u,c:'ku-'+T.u};if(!T.s)return null;const a=kArt(T.s);return {k:T.s+(T.x?'!':''),c:'kc-'+a.c+(T.x?' kx':'')}}
const kSagt=T=>T.u?KABW[T.u]:T.s?kName(kArt(T.s)):T.s===''?'frei':'';
// Raster aus ganzen Wochen: fn(Tag) → {z: Band oder null, c: Klassen der Zelle, b: neben der Zahl, e: unter dem Band, a: Attribute, s: Vorlesetext, leer}
function kRaster(von,n,fn,kl){const X=[];for(let i=-1;i<=n*7;i++)X.push(fn(addDays(von,i)));let h='';
  for(let i=0;i<n*7;i++){const d=addDays(von,i),x=X[i+1],z=x.z,an=z&&X[i].z&&X[i].z.k===z.k,en=z&&X[i+2].z&&X[i+2].z.k===z.k;
    h+=x.leer?'<span class="kd leer"></span>':`<button type="button" class="kd${x.c?' '+x.c:''}" ${x.a} aria-label="${esc(fmtLong(d)+(x.s?', '+x.s:''))}"><span class="kb${z?' '+z.c:''}${an?' ka':''}${en?' ke':''}"><b>${+d.slice(8)}</b>${x.b||''}</span>${x.e||''}</button>`}
  return `<div class="kmon${kl?' '+kl:''}">${DN.map(d=>`<span class="wd">${d}</span>`).join('')}${h}</div>`}
// Was außer der Schicht ansteht, mit Namen: Termine, geplantes Training, fällige Aufgaben
function kEintraege(d){const L=kTermine(d).map(e=>({id:e.id,n:e.n,c:'kc-'+e.c,z:e.z}));if(TR())for(const x of planDay(weekStart(d),wd(d)))L.push({n:itemName(x),c:'ktr'});for(const x of S.todos)if(x.due===d&&!x.done)L.push({n:x.title,c:'kau'});return L}
const kIsl=d=>islTage(d).sort((a,b)=>!a.b-!b.b).map(x=>x.b?{id:x.b,n:x.n,k:x.k,c:'kis',z:1,f:1}:{n:x.k,c:'kis kie',f:1});
// Eine Woche in Zeilen legen: Mehrtägiges zuerst und durchgehend auf derselben Zeile, der Rest füllt auf
function kZeilen(L){const B=L.map(()=>[]);
  L.forEach((E,i)=>{for(const e of E){if(!e.z||(i&&L[i-1].some(x=>x.id===e.id)))continue;let n=1,z=0;while(i+n<L.length&&L[i+n].some(x=>x.id===e.id))n++;while(B.slice(i,i+n).some(b=>b[z]))z++;for(let j=0;j<n;j++)B[i+j][z]={...e,j,m:n}}});
  L.forEach((E,i)=>{for(const e of E)if(!e.z){let z=0;while(B[i][z])z++;B[i][z]=e}});return B}
const KZ=3; // so viele Zeilen hat ein Tag höchstens, danach „+2“. Das Band von Ramadan und Festen zählt nicht mit, es soll einen Monat lang niemandem Termine verstecken
function kNamen(b){if(!b.length)return '';const n=b.filter(Boolean).length,Z=KZ+(b.some(e=>e&&e.c==='kis')?1:0),voll=b.length>Z,h=[];for(let i=0;i<(voll?Z-1:b.length);i++){const e=b[i];h.push(e?`<span class="kn1 ${e.c}${e.m>1?(e.j?' ka':'')+(e.j<e.m-1?' ke':''):''}"${e.m>1&&!e.j?` style="--n:${e.m}"`:''}>${e.j?'':`<i>${esc(e.m===1&&e.k||e.n)}</i>`}</span>`:'<span class="kn1 kln"></span>')}
  if(voll)h.push(`<span class="kn1 kmehr">+${n-h.filter(x=>!x.includes('kln')).length}</span>`);return h.join('')}
// Muster als schmaler Streifen; b = Buchstaben zeigen
const kStreif=(m,b)=>`<span class="kstreif${b?' bu':''}" aria-hidden="true">${m.map(x=>{const a=x&&kArt(x);return a?`<i class="kc-${a.c}">${b?esc(a.k):''}</i>`:'<i></i>'}).join('')}</span>`;

/* --- Reiter --- */
const kMon=()=>UI.kM||today().slice(0,7),kSel=()=>UI.kd||today();
/* Kopf: der Lauf der Sonne über die nächsten zwei Wochen, zum Weiterschieben. Jeder Tag ist ein Bogen, dazwischen liegt die Nacht. Schichten leuchten zu ihrer echten Uhrzeit:
   Früh steigt mit der Sonne auf, Spät sinkt mit ihr, Nacht liegt unter dem Horizont. Die Sonne (nachts der Mond) steht auf jetzt, Termine sind goldene Rauten auf dem Weg. */
const KN=14,KTB=76,KH=KTB/24,KB=KN*KTB,KV=4,KL=Math.round(KV*KH), // KV: so viele Stunden davor beginnt der Lauf (KL in px), sonst wäre der Mond nach Mitternacht am Rand abgeschnitten
  KHY=58,kSonne=h=>KHY-29*Math.cos((h-13)/12*Math.PI),kHell=h=>kSonne(h)<KHY;
function kLauf(a,b,f){let p='';const n=Math.max(1,Math.ceil((b-a)/.75));for(let i=0;i<=n;i++){const h=a+(b-a)*i/n;p+=(i?'L':'')+(h*KH).toFixed(1)+' '+(f?f(kSonne(h),KHY):kSonne(h)).toFixed(1)}return p}
function kHimmel(t){const jetzt=t===today()?nowMin(t)/60:-1,S0=[],farb=new Set();
  for(let i=-1;i<KN;i++){const T=kTag(addDays(t,i));if(!T.s||T.u)continue;const a=kArt(T.s),v=a.v?kMin(a.v)/60:6;S0.push({a:i*24+v,b:i*24+v+(a.v?(kLang(a)||480)/60:16),c:a.c,n:a.n,i});farb.add(a.c)}
  const bahn=(x,kl)=>`<path class="${kl}" d="M${kLauf(x.a,x.b)}"/>`;
  let g='',nam='',st='',nacht='';for(const x of S0){const vor=jetzt>x.a?Math.min(jetzt,x.b):x.a;g+=`<g class="kc-${x.c}"><path fill="url(#kv-${x.c})" d="M${(x.a*KH).toFixed(1)} ${KHY}L${kLauf(x.a,x.b)}L${(x.b*KH).toFixed(1)} ${KHY}z"/>${bahn(x,'gl')}${vor>x.a?bahn({a:x.a,b:vor},'ba alt0'):''}${vor<x.b?bahn({a:vor,b:x.b},'ba'):''}</g>`}
  // jede Schichtfolge einmal beim Namen nennen: am Tag über den Bögen, nachts darunter
  for(let i=0;i<S0.length;){let e=i;while(S0[e+1]&&S0[e+1].n===S0[i].n&&S0[e+1].i===S0[e].i+1)e++;const L=S0.slice(i,e+1).filter(x=>x.b>6);if(L.length){const x=(L[0].a+L[L.length-1].b)/2*KH;nam+=`<text class="kc-${L[0].c}" x="${Math.max(26,Math.min(KB-26,x)).toFixed(0)}" y="${kHell((L[0].a+L[0].b)/2)?14:108}">${esc(L[0].n)}</text>`}i=e+1}
  for(let i=0;i<KN;i++){const x=(i*24+1)*KH;nacht+=`<circle cx="${(x-9+i*5%7).toFixed(1)}" cy="${65+i*3%5}" r="1"/><circle cx="${(x+4+i*3%6).toFixed(1)}" cy="${71-i*2%5}" r=".8"/><circle cx="${(x-2+i*7%5).toFixed(1)}" cy="${77-i%4}" r=".7"/>`;
    for(const e of kTermine(addDays(t,i)).slice(0,4))if(e.v&&(!e.z||e.d===addDays(t,i))){const h=i*24+kMin(e.v)/60;st+=`<rect class="st" x="-4.2" y="-4.2" width="8.4" height="8.4" rx="1.6" transform="translate(${(h*KH).toFixed(1)} ${kSonne(h).toFixed(1)}) rotate(45)"/>`}}
  const sonne=jetzt<0?'':`<g class="jt" transform="translate(${(jetzt*KH).toFixed(1)} ${kSonne(jetzt).toFixed(1)})"><circle r="16" class="h2"/><circle r="11.5" class="h1"/>${kHell(jetzt)?'<circle r="7.5"/>':'<path d="M3.4-7A7.8 7.8 0 1 0 7.4 2.6 6.4 6.4 0 0 1 3.4-7z"/>'}</g>`;
  return `<div class="khim"><div class="khr" style="width:${KB+KL}px"><svg width="${KB+KL}" height="112" viewBox="${-KL} 0 ${KB+KL} 112" aria-hidden="true">${[...farb].map(c=>`<g class="kc-${c}"><linearGradient id="kv-${c}" gradientUnits="userSpaceOnUse" x1="0" y1="${KHY-29}" x2="0" y2="${KHY+29}"><stop offset="0" stop-opacity=".62"/><stop offset=".5" stop-opacity=".06"/><stop offset="1" stop-opacity=".62"/></linearGradient></g>`).join('')}<path class="hoch" d="M${-KL} ${KHY}L${kLauf(-KV,KN*24,Math.min)}L${KB} ${KHY}z"/><path class="tief" d="M${-KL} ${KHY}L${kLauf(-KV,KN*24,Math.max)}L${KB} ${KHY}z"/><g class="nst">${nacht}</g><path class="hor" d="M${-KL} ${KHY}H${KB}"/><path class="weg" d="M${kLauf(-KV,KN*24)}"/>${g}${nam}${st}${sonne}</svg>
    <div class="ktage" style="padding-left:${KL}px">${Array.from({length:KN},(_,i)=>{const d=addDays(t,i),T=kTag(d);return `<button type="button" class="${d===today()?'heute':''}${kArbeit(d)?'':' frei'}" data-a="kday" data-d="${d}" aria-label="${esc(fmtLong(d)+(kSagt(T)?', '+kSagt(T):''))}"><small>${DN[wd(d)]}</small><b class="num">${+d.slice(8)}</b></button>`}).join('')}</div></div></div>`}
// Der Weg zeichnet sich beim Öffnen von links nach rechts
function himmelAnim(anim){const k=document.querySelector('.khim');if(!k)return;if(anim)UI.khx=0;k.scrollLeft=UI.khx||0;k.onscroll=()=>{UI.khx=k.scrollLeft};const s=k.querySelector('svg');if(!anim||RM()||!s.animate)return;s.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 55% 0 0)'}],{duration:1000,delay:120,fill:'backwards',easing:'cubic-bezier(.35,.1,.2,1)'})}
// Schicht, die gestern Abend begann und gerade noch läuft
const kNoch=()=>{const t=kalTag(),g=addDays(t,-1),a=kArbeit(g)&&kArt(kTag(g).s);return a&&a.v&&a.b&&kMin(a.b)<=kMin(a.v)&&nowMin(t)<kMin(a.b)?`${kName(a)} bis ${a.b}`:''};
function kKopf(){const t=today(),T=kTag(t),n=KAL.p.find(p=>p.ab>t&&p.m.length),E=kNaechster(t),bild=(ql,big,ab)=>`<div class="head kkopf"><div><span class="ql">${ql}</span><h1 class="big">${big}</h1></div><div class="acts"><button type="button" class="iconbtn" data-a="spage" data-v="skal" aria-label="Schichtplan und Einstellungen">${ICO.gear}</button></div></div>${kHimmel(ab)}`;
  if(kHat()&&T.s!==null){const s=kWieLange(t),a=T.s&&!T.u&&kArt(T.s);return bild(esc(kNoch()||`Heute ${kSagt(T)}${a&&a.v?`, ${kZeit(a)}`:''}`),esc(s||(kArbeit(t)?kSagt(T):'Heute frei')),t)}
  if(n)return bild('Dein Schichtplan',`Ab ${kKurz(n.ab)} geht es los`,n.ab);
  return bild(E?dayTitle(E.d)+(E.e.v?', '+E.e.v+' Uhr':''):kKurz(t),E?esc(E.e.n):'Freie Sicht',t)}
// heute nur, was noch läuft oder kommt (ohne Ende zählt der Beginn)
function kNaechster(t){for(let i=0;i<60;i++){const d=addDays(t,i),e=kTermine(d).find(e=>i||!e.v||e.z||(e.b?e.b>e.v?kMin(e.b):1440:kMin(e.v))>=nowMin(t));if(e)return {d,e}}return null}
const kOhne=()=>KAL.p.length>0; // ein Eintrag ohne Muster heißt: Frage ist beantwortet
function kSumme(M){const n=new Date(+M.slice(0,4),+M.slice(5),0).getDate(),Z={};let frei=0;for(let i=1;i<=n;i++){const T=kTag(`${M}-${pad(i)}`);if(T.u)Z['u'+T.u]=(Z['u'+T.u]||0)+1;else if(T.s)Z[T.s]=(Z[T.s]||0)+1;else if(T.s==='')frei++}
  const R=[...KAL.o.filter(k=>Z[k]).map(k=>[`kc-${KAL.a[k].c}`,KAL.a[k].n,Z[k]]),...['u','k'].filter(k=>Z['u'+k]).map(k=>['ku-'+k,KABW[k],Z['u'+k]]),...(frei?[['kfrei','Frei',frei]]:[])];
  return R.length?`<div class="ksum">${R.map(([c,n,v])=>`<span><i class="${c}"></i>${esc(n)}<b class="num">${v}</b></span>`).join('')}</div>`:''}
function kMonat(){const M=kMon(),t=today(),sel=kSel(),first=M+'-01',von=weekStart(first),l=addDays(shiftMonth(M,1)+'-01',-1),n=Math.ceil((wd(first)+ +l.slice(8))/7),B=[];
  for(let w=0;w<n;w++)B.push(...kZeilen(Array.from({length:7},(_,i)=>{const d=addDays(von,w*7+i),f=feiertag(d);return d.slice(0,7)===M?[...kIsl(d),...(f?[{n:FKURZ[f]||f,c:'kft',f:1}]:[]),...kEintraege(d)]:[]})));
  return kRaster(von,n,d=>{const T=kTag(d),z=kBand(T);if(d.slice(0,7)!==M)return {z,leer:1};const b=B[kNr(d)-kNr(von)],f=feiertag(d),was=T.x==='Frei genommen'&&!T.u?'kweg kc-'+kArt(T.p).c:'';
    return {z,c:[d===t?'heute':'',d===sel&&!UI.kk?'sel':'',f||wd(d)===6?'ft':'',was].filter(Boolean).join(' '),e:kNamen(b),a:`data-a="kday" data-d="${d}"${d===sel&&!UI.kk?' aria-current="date"':''}`,s:[f,...islTage(d).map(x=>x.n),kSagt(T),T.x,...b.filter(e=>e&&!e.f).map(e=>e.n)].filter(Boolean).join(', ')}},'kvoll')}
function vKalender(){const t=today(),M=kMon(),[y,m]=M.split('-').map(Number),d=kSel(),kk=UI.kk;
  return `<header class="top">${kk?`<div class="head kkh"><div><h1>Kurzwahl</h1><span class="sub">Auswählen, dann Tage antippen</span></div><button type="button" class="txtbtn pri" data-a="kkzu">Fertig</button></div>`:kKopf()}</header>
  ${kk||kHat()||kOhne()?'':`<section class="sec"><h2>Dein Schichtplan</h2><div class="list" style="--li:16px">${kWege()}<button type="button" class="opt2" data-a="kohne"><span class="tx"><b>Ich arbeite nicht in Schichten</b></span></button></div></section>`}
  <section class="sec kmsec" data-kswipe><div class="sec-h"><h2>${MN[m-1]}${y===+t.slice(0,4)?'':' '+y}</h2><div class="right">${M===t.slice(0,7)&&d===t?'':'<button type="button" class="txtbtn sec2" data-a="khe">Heute</button>'}<button type="button" class="rbtn" data-a="kmon" data-dir="-1" aria-label="Vorheriger Monat">${ICO.left}</button><button type="button" class="rbtn" data-a="kmon" data-dir="1" aria-label="Nächster Monat">${ICO.right}</button></div></div>${kMonat()}${kSumme(M)}</section>
  ${kk?kPalette():kTagKarte(d)+`<div class="eact"><button type="button" class="es" data-a="kkauf">${ICO.pen}Kurzwahl</button><button type="button" class="ee" data-a="kevneu" data-d="${d}">${ICO.plus}Termin</button></div>`}`}

/* --- Kurzwahl: unten Schicht oder eigenen Eintrag wählen, dann die Tage antippen. Noch ein Tipp nimmt es zurück ---
   UI.kk = {v: gewählt, alt: Stand davor}. v = Schicht, '' = frei, '-u' Urlaub, '-k' krank, '=…' = eigene Kurzwahl aus KAL.k (trägt einen Termin ein) */
const kkW=v=>v[0]==='='?KAL.k.find(x=>'='+x.i===v):null;
const kkListe=()=>[...(kHat()||!kOhne()?KAL.o:[]).map(k=>({v:k,n:KAL.a[k].n,c:'kc-'+KAL.a[k].c,z:kZeit(KAL.a[k])})),...KAL.k.map(x=>({v:'='+x.i,n:x.n,c:'kc-'+x.c+' kke',z:kZeit(x)})),...(kHat()||!kOhne()?[{v:'',n:'Frei',c:'kfrei'}]:[]),{v:'-u',n:'Urlaub',c:'ku-u'},{v:'-k',n:'Krank',c:'ku-k'}];
function kPalette(){const L=kkListe(),a=L.find(x=>x.v===UI.kk.v)||L[0];UI.kk.v=a.v;
  return `<div class="eact fuss kkp"><div class="kkt"><b>${esc(a.n)}</b><span>${a.z||''}</span>${/^$|^-/.test(a.v)?'':'<button type="button" data-a="kkaend">Ändern</button>'}</div><div class="kkr">${L.map(x=>`<button type="button" class="${x.c}${x===a?' on':''}" data-a="kkw" data-v="${x.v}" aria-pressed="${x===a}">${esc(x.n)}</button>`).join('')}<button type="button" class="kn" data-a="kkneu" aria-label="Neue Kurzwahl">${ICO.plus}</button></div></div>`}
function kkTag(d){const v=UI.kk.v,w=kkW(v);
  if(w){const id=Object.keys(KAL.e).find(id=>{const e=KAL.e[id];return e.d===d&&!e.r&&!e.z&&e.n===w.n&&(e.v||'')===(w.v||'')});if(id)delete KAL.e[id];else KAL.e['e-'+newId()]=normEv({n:w.n,c:w.c,v:w.v,b:w.b,d})}
  else if(kTagAkt(d)!==v)kSetzeTag(d,v);
  else if(v==='-u'||v==='-k')kOhneU(d);
  else{const T=kTag(d);kSetzeTag(d,T.x||T.p===null?'p':'')}
  kSichern(900);render();const e=$(`.kd[data-d="${d}"]`);if(e&&e.animate&&!RM())e.querySelector(w?'.kn1:last-child':'.kb')?.animate([{transform:'scale(.82)'},{transform:'scale(1.05)',offset:.6},{transform:'none'}],{duration:280,easing:'ease-out'})}
const kOhneU=d=>kWeg(d,'u');
const kWege=()=>`<button type="button" class="opt2" data-a="spage" data-v="ksys"><span class="tx"><b>Schichtplan auswählen</b><small>Schichtkalender 2027 und bekannte Schichtsysteme</small></span>${ICO.right}</button><button type="button" class="opt2" data-a="kneu"><span class="tx"><b>Ein paar Tage eintippen</b><small>Sabrly erkennt dein Muster und füllt das ganze Jahr</small></span>${ICO.right}</button>`;
const kEvText=(e,d)=>[e.z?`${kKurz(e.d)} bis ${kKurz(e.z)}`:e.b?'bis '+e.b:'',{w:'jede Woche',m:'jeden Monat',j:'jedes Jahr'}[e.r]||''].filter(Boolean).join(' · ');
const kEvZeile=(e,d)=>swipeRow(`<button type="button" class="srow kez" data-a="kev" data-id="${e.id}"><i class="kc-${e.c}"></i><span class="sx">${esc(e.n)}${kEvText(e,d)?`<small>${kEvText(e,d)}</small>`:''}</span><span class="sv${e.v?' num':''}">${e.v||''}</span></button>`,sa('sa-del','kevdel',`data-id="${e.id}"`,IC.del,'Löschen')+sa('sa-edit','kev',`data-id="${e.id}"`,IC.edit,'Ändern'));
const kIslZeilen=d=>islTage(d).map(x=>`<div class="srow kisz"><span class="kma">${ICO.moon}</span><span class="sx">${x.n}<small>${x.u}</small></span></div>`).join('');
// Alles, was an diesem Tag ist: Schicht, Termine, Training, fällige Aufgaben
function kTagKarte(d){const t=today(),T=kTag(d),a=T.s&&!T.u?kArt(T.s):null,E=kTermine(d),f=feiertag(d),tr=TR()?planDay(weekStart(d),wd(d)):[],td=S.todos.filter(x=>x.due===d&&!x.done),z=kBand(T);
  const sub=T.u?(T.s?`statt ${kName(kArt(T.s))}`:''):[a?kZeit(a):'',T.x&&T.p?`${T.x}, geplant war ${kName(kArt(T.p))}`:T.x].filter(Boolean).join(' · ');
  return `<section class="sec" id="ktag"><div class="sec-h"><h2>${kTagName(d,1)}</h2>${f?`<span class="pill">${f}</span>`:''}</div><div class="list" style="--li:16px">
    ${swipeRow(`<button type="button" class="srow kz" data-a="kwahl" data-d="${d}"><span class="kma ${z?z.c:'kfrei'}">${a?esc(a.k):T.u?ICO[T.u==='u'?'sun':'heart']:''}</span><span class="sx">${T.s===null&&!T.u?'Keine Schicht':T.u?KABW[T.u]:a?esc(kName(a)):'Frei'}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="link">Ändern</span></button>`,(T.s||T.u?sa('sa-del','kzdel',`data-d="${d}"`,IC.del,'Entfernen'):'')+(KAL.d[d]&&T.p!==null?sa('sa-ok','kzplan',`data-d="${d}"`,IC.undo,'Zurück zum Plan'):'')+sa('sa-edit','kwahl',`data-d="${d}"`,IC.edit,'Ändern'))}
    ${kIslZeilen(d)}
    ${E.map(e=>kEvZeile(e,d)).join('')}
    ${tr.map((id,j)=>swipeRow(`<button type="button" class="srow kez" data-a="tplan" data-ws="${weekStart(d)}"><i class="tr"></i><span class="sx">${esc(itemName(id))}<small>Training</small></span></button>`,sa('sa-del','ktrdel',`data-d="${d}" data-id="${esc(id)}"`,IC.del,'Entfernen')+sa('sa-edit','tplan',`data-ws="${weekStart(d)}"`,IC.edit,'Ändern'))).join('')}
    ${td.map(x=>todoRow(x,d>t,1)).join('')}</div></section>`}

/* --- ein Tag: Schicht, Urlaub, krank --- */
function kWahlHTML(akt,P){return `<div class="kwahl">${KAL.o.map(k=>[k,KAL.a[k]]).map(([k,a])=>`<button type="button" class="kc-${a.c}${akt===k?' on':''}" data-a="${P}" data-v="${k}" aria-pressed="${akt===k}"><b>${esc(a.n)}</b><small>${a.v||''}</small></button>`).join('')}<button type="button" class="kfrei${akt===''?' on':''}" data-a="${P}" data-v="" aria-pressed="${akt===''}"><b>Frei</b></button>${['u','k'].map(u=>`<button type="button" class="ku-${u}${akt==='-'+u?' on':''}" data-a="${P}" data-v="-${u}" aria-pressed="${akt==='-'+u}"><b>${KABW[u]}</b></button>`).join('')}</div>`}
function kArtenDa(){if(!KAL.o.length)for(const k of ['F','S','N'])kArtDa(k)}
function kSetzeTag(d,v){const T=kTag(d),x={...KAL.d[d]};if(v==='-u'||v==='-k')x.u=v[1];else{delete x.u;if(v==='p'||v===T.p)delete x.s;else x.s=v}if(Object.keys(x).length)KAL.d[d]=x;else delete KAL.d[d]}
// Rückgängig nimmt nur die eine Änderung zurück: Was inzwischen von einem anderen Gerät kam, bleibt
const kZurueck=alt=>{const nach=clone(KAL);return ()=>{KAL=dMisch('kal',nach,normKal(alt),KAL);kSichern();render()}};
function kMerken(fn,text){const alt=clone(KAL);fn();kSichern();render();if(text)toast(text,kZurueck(alt))}
const kTagAkt=d=>{const T=kTag(d);return T.u?'-'+T.u:T.s===null?null:T.s};

/* --- kleines Fenster über der Seite: der Kalender bleibt dahinter stehen. FEN = offenes Fenster {t, Felder}, fenster(f) öffnet, fenBild() zeichnet neu --- */
let FEN=null;
const kF=()=>FEN||UI.page;
function fenster(f){sheet('');const [x,y]=TIP[1]?TIP:[innerWidth/2,innerHeight/2],vorher=!!FEN;FEN=f;f.t0=JSON.stringify(f);fenBild();const w=$('#fenster .fen');if(!w)return;
  if(!vorher&&w.animate&&!RM()){const r=w.getBoundingClientRect();w.style.transformOrigin=`${x-r.left}px ${y-r.top}px`;w.animate([{opacity:0,transform:'scale(.72)'},{opacity:1,transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.85,.25,1)'});w.parentNode.animate([{backgroundColor:'transparent'},{}],{duration:220})}
  if(f.fokus)w.querySelector('input')?.focus({preventScroll:true})}
function fenBild(){const el=$('#fenster');el.innerHTML=FEN?`<div class="fovl" data-a="fenaus"><div class="fen" role="dialog" aria-modal="true"${FEN.ton?` data-tone="${FEN.ton}"`:''}>${FENS[FEN.t]()}</div></div>`:'';if(FEN)decorateHaptics(el)}
function fenZu(sofort){const w=$('#fenster .fen');FEN=null;if(document.activeElement&&w&&w.contains(document.activeElement))document.activeElement.blur();
  if(w&&w.animate&&!RM()&&!sofort){const o=w.parentNode;o.style.pointerEvents='none';o.animate([{opacity:1},{opacity:0}],{duration:150,fill:'forwards'}).onfinish=()=>{if(!FEN&&o.isConnected)o.remove()}}else fenBild();
  if(pendingRender)setTimeout(nachholen,170)}
const fenKopf=(t,sub)=>`<div class="feh"><h3>${t}</h3><button type="button" class="rbtn" data-a="fenzu" aria-label="Schließen">${ICO.x}</button></div>${sub?`<span class="hint">${sub}</span>`:''}`;
const fenFuss=(a,del)=>`<div class="fef">${del?`<button type="button" class="btn danger" data-a="${del[0]}" aria-label="${del[1]}">${ICO.trash}</button>`:''}<button type="button" class="btn pri" data-a="${a}">Sichern</button></div>`;
const fDat=(id,k,v,l)=>`<input class="fei" type="date" id="${id}" ${k} value="${esc(v||'')}" aria-label="${l}">`,fUhr=(id,k,v,l)=>`<input class="fei" type="time" id="${id}" ${k} value="${esc(v||'')}" aria-label="${l}">`;
const fWahl=(id,k,L,v)=>`<span class="fes"><select id="${id}" ${k}>${L}</select>${ICO.right}</span>`;
const pKWahl=()=>{const d=FEN.d,T=kTag(d);return `${fenKopf(kTagName(d,1))}${kWahlHTML(kTagAkt(d),'kdset')}${KAL.d[d]?`<button type="button" class="btn" data-a="kdset" data-v="p">${T.p===null?'Eintrag löschen':'Zurück zum Plan'}</button>`:''}<button type="button" class="btn" data-a="kmehr" data-d="${d}">Für mehrere Tage</button>`};
const pKZeit=()=>{const f=FEN;return `${fenKopf('Mehrere Tage')}${kWahlHTML(f.w,'kzw')}
  <div class="fel"><div class="fer"><span>Von</span>${fDat('k-von','data-kz="d"',f.d,'Von')}</div><div class="fer"><span>Bis</span>${fDat('k-bis','data-kz="z"',f.z,'Bis')}</div></div><span class="hint" id="k-n">${kZaehl(kSpanne(f))}</span>${fenFuss('kzsave')}`};
const kSpanne=f=>{const L=[];if(kDat(f.d)&&kDat(f.z))for(let d=f.d;d<=f.z&&L.length<370;d=addDays(d,1))L.push(d);return L};
const kZaehl=L=>{if(!L.length)return 'Das Ende liegt vor dem Anfang.';const n=L.filter(d=>kTag(d).s).length;return `${L.length===1?'1 Tag':L.length+' Tage'}${kHat()?`, darin ${n===1?'1 Schicht':n+' Schichten'}`:''}`};

/* --- Termin --- */
const KERI={v:[['','Keine'],['0','Zur Uhrzeit'],['60','1 Stunde vorher'],['1440','Am Tag vorher']],g:[['','Keine'],['0','Am selben Tag, 8 Uhr'],['840','Am Abend vorher']]};
const kEriOpt=f=>KERI[f.v?'v':'g'].map(([v,n])=>`<option value="${v}"${String(f.w??'')===v?' selected':''}>${n}</option>`).join('');
function kEriFit(f){const w=String(f.w??''),ok=KERI[f.v?'v':'g'].some(([v])=>v===w);f.w=ok?w:f.v?'1440':w==='1440'?'840':'0'}
// Termin: d/z = erster und letzter Tag, v/b = Uhrzeit (leer = ganztägig). z steht im Fenster immer da, gesichert wird es nur, wenn es nach d liegt
function pKEv(){const f=FEN,neu=!f.id;return `${fenKopf(neu?'Neuer Termin':'Termin')}
  <input class="tinput fen-n" id="k-n" data-ff="n" value="${esc(f.n)}" placeholder="Was steht an?" aria-label="Termin" maxlength="80" autocomplete="off" enterkeyhint="done">
  <div class="fel"><div class="fer"><span>Ganztägig</span>${swBtn(!f.v,'kganz','Ganztägig')}</div>
    <div class="fer"><span>Beginn</span>${fDat('k-d','data-kt="d"',f.d,'Tag')}${f.v?fUhr('k-v','data-kt="v"',f.v,'Beginn'):''}</div>
    <div class="fer"><span>Ende</span>${fDat('k-z','data-kt="z"',f.z,'Letzter Tag')}${f.v?fUhr('k-b','data-kt="b"',f.b,'Ende'):''}</div></div>
  <div class="fel"><label class="fer" for="k-r"><span>Wiederholen</span>${fWahl('k-r','data-ff="r"',[['','Nie'],['w','Jede Woche'],['m','Jeden Monat'],['j','Jedes Jahr']].map(([v,n])=>`<option value="${v}"${(f.r||'')===v?' selected':''}>${n}</option>`).join(''))}</label>
    <label class="fer" for="k-w"><span>Erinnerung</span>${fWahl('k-w','data-ff="w"',kEriOpt(f))}</label></div>
  ${kFarben(f.c)}${fenFuss('kevsave',neu?null:['kevdel','Termin löschen'])}`}
const kFarben=c=>`<div class="kfarb">${KCOLS.map(k=>`<button type="button" class="kc-${k}${c===k?' on':''}" data-a="kset" data-k="c" data-v="${k}" aria-label="Farbe ${{y:'Gelb',o:'Orange',n:'Nachtblau',b:'Blau',t:'Türkis',g:'Grün',p:'Violett',r:'Rot'}[k]}" aria-pressed="${c===k}">${c===k?ICO.check:''}</button>`).join('')}</div>`;

/* --- Schichtplan eintippen: Sabrly erkennt das Muster --- */
function kpSeq(f){const D=Object.keys(f.q).sort();if(!D.length)return null;const a=D[0],n=kNr(D[D.length-1])-kNr(a)+1;return {a,n:D.length,s:Array.from({length:n},(_,i)=>f.q[addDays(a,i)]??null)}}
const kSchl=m=>Array.from({length:84},(_,i)=>m[i%m.length]).join();
// Vorschläge und was davon gewählt ist: eindeutig Erkanntes von selbst, sonst, was angetippt wurde
function kpWahl(f){const q=kpSeq(f);if(!q)return {q,C:[],w:null};if(f.ganz&&!q.s.includes(null)){const m=q.s;return {q,C:[],w:{m,n:kText(m),ganz:1}}}
  const C=kErkenne(q.s,wd(q.a)),w=C.find(c=>kSchl(c.m)===f.w)||(C.length&&(C[0].sicher||C.length===1)?C[0]:null);return {q,C,w}}
const kDauer=n=>n%7?`${n} Tage`:n===7?'jede Woche':`${n/7} Wochen`;
function pKPlan(){const f=UI.page,{q,C,w}=kpWahl(f),t=today(),L=Math.max(5,Math.ceil((kNr(f.cur)-kNr(f.von)+1)/7)+1),K=q?q.n:0;
  const ist=d=>f.q[d]!==undefined?f.q[d]:w?w.m[kMod(kNr(d)-kNr(q.a),w.m.length)]:null,pal=[...new Set([...(KAL.o.length?KAL.o:['F','S','N']),...Object.values(f.q).filter(Boolean)])];
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>Eintippen</h2><button type="button" class="r txtbtn pri" data-a="kpsave"${w?'':' disabled'}>Sichern</button></div>
  <div class="kstand${w?' ja':''}" role="status">${w?`<b>${esc(w.n)}</b><span>${w.ganz?'Dein Durchlauf':'Erkannt'}: beginnt alle ${kDauer(w.m.length).replace('jede Woche','7 Tage')} von vorn.${w.ab?` ${w.ab.length===1?'Ein Tag weicht':w.ab.length+' Tage weichen'} ab und ${w.ab.length===1?'bleibt':'bleiben'} so.`:''}</span>`
    :C.length?`<b>Welches ist deins?</b><span>Oder tippe weiter, dann klärt es sich von selbst.</span>`:K>=10?`<b>Noch kein Muster</b><span>Tippe weiter, bis dein Plan von vorn beginnt.</span>`:`<b>${K?'Weiter so':'Was hast du '+(f.cur===t?'heute':'am '+kKurz(f.cur))+'?'}</b><span>${K?'Ein paar Tage noch, dann erkennt Sabrly dein Muster.':'Tippe unten deine Schichten der Reihe nach an.'}</span>`}
    ${C.length>1?`<div class="qchips">${C.slice(0,6).map(c=>`<button type="button" class="${w&&kSchl(w.m)===kSchl(c.m)?'on':''}" data-a="kpw" data-v="${kSchl(c.m)}">${esc(c.n)}</button>`).join('')}</div>`:''}</div>
  ${kRaster(f.von,L,d=>{const s=ist(d),ein=f.q[d]!==undefined;return {z:s?{...kBand({s}),k:s+(ein?'':'?')}:null,c:[d===f.cur?'cur':'',d===t?'heute':'',ein?'ein':'vor',+d.slice(8)===1?'m1':''].filter(Boolean).join(' '),b:+d.slice(8)===1?`<i class="mo">${MS[pdate(d).getMonth()]}</i>`:'',a:`data-a="kpcur" data-d="${d}"`,s:ein?kSagt({s}):''}})}
  ${w&&kMitP()?kGiltTeil(f,kGilt(f,null,q.a),d=>w.m[kMod(kNr(d)-kNr(q.a),w.m.length)]):''}
  ${!w&&K>=3&&!q.s.includes(null)&&new Set(q.s).size>1?`<button type="button" class="link quiet mid" data-a="kpganz">Das war ein ganzer Durchlauf, ab hier von vorn</button>`:''}${!w&&K?`<button type="button" class="link quiet mid" data-a="kpohne">Nur diese Tage sichern, ohne Muster</button>`:''}
  <div class="eact fuss kpal">${pal.map(k=>`<button type="button" class="kc-${kArt(k).c}" data-a="kpset" data-v="${k}">${esc(kArt(k).n)}</button>`).join('')}<button type="button" class="kfrei" data-a="kpset" data-v="">Frei</button><button type="button" class="kn" data-a="kpmehr" aria-label="Andere Schicht">${ICO.plus}</button><button type="button" class="kn" data-a="kpback" aria-label="Letzten Tag löschen"${K?'':' disabled'}>${ICO.left}</button></div>`}
// Unten auf beiden Seiten: ab wann der neue Plan gilt und was aus dem alten wird. neu: Tag → Schicht nach dem neuen Plan
function kGiltTeil(f,ab,neu){const da=kMitP(),n=kEinzeln(d=>d<ab?null:neu(d),f.wie?ab:'').filter(d=>!f.q||f.q[d]===undefined).length,alt=da&&f.wie&&kAbschn().filter(p=>p.ab<ab).pop();
  return `${da?`<div class="seg">${[['','Ganz ersetzen'],['ab','Ab einem Tag']].map(([v,l])=>`<button type="button" class="${(f.wie||'')===v?'on':''}" data-a="kpwie" data-v="${v}" aria-pressed="${(f.wie||'')===v}">${l}</button>`).join('')}</div>`:''}
  <div class="list set flat"><label class="srow" for="k-ab"><span class="sx">Gilt ab<small>${da&&!f.wie?'Dein bisheriger Plan verschwindet':alt&&(!alt.bis||alt.bis>=addDays(ab,-1))?`Bis dahin bleibt ${esc(kWer(alt).t)}`:'Davor bleibt der Kalender leer'}</small></span><input class="tinput" type="date" id="k-ab" data-kab="1" value="${esc(ab)}"></label>
    ${n?`<div class="srow"><span class="sx">Einzelne Änderungen behalten<small>${n===1?'1 Tag':n+' Tage'}, von Hand eingetragen</small></span>${swBtn(!f.weg,'kpbeh','Einzelne Änderungen behalten')}</div>`:''}</div>`}
// Plan übernehmen: m beginnt am Tag a, q = eingetippte Tage (was nicht passt, bleibt als Abweichung stehen), f = Seite mit wie und weg
function kUebernehmen(m,a,q,gilt,n,f={}){for(const k of new Set([...m,...Object.values(q||{})]))if(k)kArtDa(k);KAL.on=1;
  if(m.length){const ganz=!f.wie;kSetzen(m,a,gilt,n,ganz);const von=ganz?'':KAL.p[KAL.p.length-1].ab;for(const d of Object.keys(KAL.d))if(d>=von&&KAL.d[d].s!==undefined&&(f.weg||KAL.d[d].s===kPlan(d)))kWeg(d,'s')}
  for(const [d,s] of Object.entries(q||{})){const x={...KAL.d[d]};delete x.s;if(kPlan(d)!==s)x.s=s;if(Object.keys(x).length)KAL.d[d]=x;else delete KAL.d[d]}}
function kFertig(fn,text){const alt=clone(KAL),neu=!kMitP();fn();kSichern();UI.page=null;UI.stack=[];UI.tab='kalender';UI.kM=UI.kd=null;const n=KAL.p.find(p=>p.ab>today()&&p.m.length);if(n&&kTag(today()).s===null){UI.kM=n.ab.slice(0,7);UI.kd=n.ab}render('enter');window.scrollTo(0,0);const p=kAbschn().pop();toast(text||(neu||!p?'Dein Schichtplan steht.':'Geändert: '+kWer(p).t),kZurueck(alt))}

/* --- Schichtsystem auswählen --- */
function pKSys(){const j=kJetzt(),jw=j?kWer(j).i:-1;let g='',h=topbar(kMitP()?'System ändern':'Schichtplan');KSYS.forEach((s,i)=>{if(s.g!==g){h+=(g?'</div></section>':'')+`<section class="sec"><h2>${s.g}</h2><div class="list" style="--li:16px">`;g=s.g}
    h+=`<button type="button" class="ksr" data-a="ksys1" data-i="${i}"><span class="tx"><b>${s.n}</b>${i===jw?'<small class="jz">Dein jetziges System</small>':s.gr?`<small>${s.gr.length===5?'Schicht 1 bis 5':'Vier Schichten im Wechsel'}</small>`:''}</span>${kStreif(s.m)}${ICO.right}</button>`});
  return h+`</div></section><div class="card glass stack"><b>Deiner ist nicht dabei?</b><span class="hint">Tippe ein paar Tage ein, dann erkennt Sabrly dein Muster.</span><button type="button" class="btn" data-a="kneu">Tage eintippen</button></div>`}
function pKHeute(){const f=UI.page,s=KSYS[f.i],t=today(),k=f.k,L=s.m.length,ok=k!==null,ab=kGilt(f,s),z=ab>t?ab:t,j=kJetzt(),jw=j?kWer(j):{},da=jw.i===f.i?jw.k:null;
  const reihe=(k,n,sub)=>`<button type="button" class="kgr${f.k===k?' on':''}" data-a="kgr" data-v="${k}" aria-pressed="${f.k===k}"><span class="tx"><b>${n}</b>${sub?`<small>${sub}</small>`:''}</span>${kStreif(Array.from({length:14},(_,i)=>kAn(s,k,addDays(z,i))),1)}</button>`;
  const wahl=s.gr?s.gr.map(([n],i)=>reihe(i,n,i===da?'jetzt':'')).join(''):s.w?Array.from({length:L/7},(_,w)=>reihe(w*7+wd(t),`${w+1}. Woche`,w*7+wd(t)===da?'jetzt':'')).join(''):'';
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Zurück</button><h2>${da!==null&&s.gr?'Schicht ändern':s.gr||s.n.length>16?'Schichtplan':s.n}</h2><button type="button" class="r txtbtn pri" data-a="khsave"${ok?'':' disabled'}>Sichern</button></div>
  <section class="sec"><h2>${s.gr?'Zu welcher Schicht gehörst du?':s.w?'Welche Woche hast du?':'Wo stehst du heute?'}</h2>${wahl?`<span class="hint">${z===t?'Von heute an':'Ab '+kTagName(z,1)}, zwei Wochen lang:</span><div class="list" style="--li:16px">${wahl}</div>`
    :`<span class="hint">Tippe den Tag an, der heute dran ist.</span><div class="kzyk">${s.m.map((x,i)=>{const a=x&&kArt(x);return `<button type="button" class="${a?'kc-'+a.c:'kfrei'}${k===i?' on':''}" data-a="kgr" data-v="${i}" aria-pressed="${k===i}"><b>${a?esc(a.k):'–'}</b><small>${a?esc(a.n.replace(/ .*/,'')):'Frei'}</small></button>`}).join('')}</div>`}</section>
  ${ok?`<section class="sec"><h2>So sieht es aus</h2>${kRaster(weekStart(z),4,d=>({z:kBand({s:d<ab&&s.gr?'':kAn(s,k,d)}),c:d===t?'heute':'',b:+d.slice(8)===1?`<i class="mo">${MS[pdate(d).getMonth()]}</i>`:'',a:'disabled',s:''}))}</section>
  ${kGiltTeil(f,ab,d=>kAn(s,k,d))}`:''}`}

/* --- Schichten und Zeiten, Einstellungen --- */
function pKArts(){return `${topbar('Schichten')}<div class="list" style="--li:16px">${KAL.o.map(k=>{const a=KAL.a[k];return `<button type="button" class="srow" data-a="kart" data-id="${k}"><span class="kma kc-${a.c}">${esc(a.k)}</span><span class="sx">${esc(a.n)}</span><span class="sv num">${kZeit(a).replace(' bis ','–')}</span>${ICO.right}</button>`}).join('')}<button type="button" class="addrow" data-a="kart">${ICO.plus}Neue Schicht</button></div>
  <span class="hint">Nach den Uhrzeiten richten sich auch die Trainingswoche und die Widgets.</span>`}
// Schicht oder Kurzwahl. art: 's' = Schicht, 'e' = Eintrag, der neben der Schicht steht (nur in der Kurzwahl)
function pKArt(){const f=FEN,e=f.art==='e';return `${fenKopf(f.id?(e?'Kurzwahl':'Schicht'):f.kk?'Neue Kurzwahl':'Neue Schicht')}
  ${f.kk&&!f.id?`<div class="seg">${[['e','Eintrag'],['s','Schicht']].map(([v,n])=>`<button type="button" class="${f.art===v?'on':''}" data-a="kset" data-k="art" data-v="${v}" aria-pressed="${f.art===v}">${n}</button>`).join('')}</div>`:''}
  <input class="tinput fen-n" id="k-an" data-ff="n" value="${esc(f.n)}" placeholder="${e?'z. B. Laufen':'z. B. Bereitschaft'}" aria-label="Name" maxlength="${e?40:20}" autocomplete="off" enterkeyhint="done">
  <div class="fel"><div class="fer"><span>Ganztägig</span>${swBtn(!f.v,'kganz','Ganztägig')}</div>${f.v?`<div class="fer"><span>Uhrzeit</span>${fUhr('k-av','data-ff="v"',f.v,'Beginn')}<em>bis</em>${fUhr('k-ab2','data-ff="b"',f.b,'Ende')}</div>`:''}
    ${e?'':`<label class="fer" for="k-ak"><span>Kürzel</span><input class="fei kz2" id="k-ak" data-ff="k" value="${esc(f.k)}" placeholder="${esc((f.n||'B').slice(0,1).toUpperCase())}" maxlength="2" autocomplete="off" autocapitalize="characters" enterkeyhint="done"></label>`}</div>
  ${kFarben(f.c)}<span class="hint">${e?'Steht im Kalender neben deiner Schicht.':'Zählt als Arbeit und ersetzt die Schicht an dem Tag.'}</span>${fenFuss('kartsave',f.id?[e?'kwdel':'kartdel',e?'Kurzwahl löschen':'Schicht löschen']:null)}`}
const FENS={wlang:pWLang,kwahl:pKWahl,kzeit:pKZeit,kev:pKEv,kart:pKArt};
// „Dein Schichtplan“: ein Plan, dazu, was sich daran ändern lässt. Hat jemand ab einem Tag gewechselt, stehen alle Abschnitte da, damit nie einer unbemerkt gilt
const kDatum=d=>kKurz(d)+(d.slice(0,4)===today().slice(0,4)?'':' '+d.slice(0,4)),kSpann=(a,b)=>a===b?kDatum(a):b?`${a.slice(0,7)===b.slice(0,7)?pdate(a).getDate()+'.':kDatum(a)} bis ${kDatum(b)}`:'Ab '+kDatum(a);
function kPlanSek(){const t=today(),y=t.slice(0,4),p=kJetzt(),A=kAbschn();
  if(!p){const D=Object.keys(KAL.d).filter(d=>KAL.d[d].s).sort(),a=A.length&&A[0].ab,b=A.length&&A[A.length-1].bis;
    return `<section class="sec"><h2>Dein Schichtplan</h2><div class="list" style="--li:16px">${kWege()}${A.length||D.length?`<button type="button" class="opt2 weg" data-a="kpweg"><span class="tx"><b>Alte Schichten entfernen</b><small>${A.length?`${a===b?'Am':'Vom'} ${kSpann(a,b)} steht noch dein früherer Plan`:D.length===1?'1 Tag, von Hand eingetragen':D.length+' Tage, von Hand eingetragen'}</small></span></button>`:''}</div></section>`}
  const w=kWer(p),s=KSYS[w.i],u=Object.keys(KAL.d).filter(d=>d.startsWith(y)&&KAL.d[d].u==='u'&&kTag(d).s).length;
  return `<section class="sec"><h2>Dein Schichtplan</h2><div class="card glass stack kpk"><div class="kpn"><b>${esc(w.t)}</b>${w.u?`<span>${esc(w.u)}</span>`:''}</div>${kStreif(p.m)}
    ${A.length>1?`<div class="kpa">${A.map(x=>`<div${x.ab===p.ab?' class="on"':''}><span>${kSpann(x.ab,x.bis)}</span><b>${esc(kWer(x).t)}</b></div>`).join('')}</div>`:''}
    ${A.length>1&&!u?'':`<span class="hint">${[A.length>1?'':`${p.ab>t?'Ab':'Seit'} ${kDatum(p.ab)}.`,u?`Urlaub ${y}: ${u===1?'1 Schicht':u+' Schichten'}.`:''].filter(Boolean).join(' ')}</span>`}
    <div class="btns"><button type="button" class="btn" data-a="kpschicht">${!s?'Neu eintippen':s.gr?'Schicht ändern':s.w?'Woche ändern':'Verschieben'}</button><button type="button" class="btn" data-a="spage" data-v="ksys">System ändern</button></div>
    <button type="button" class="btn danger" data-a="kpweg">Plan entfernen</button></div></section>`}
function pSKal(){const on=kOn();
  return `${topbar('Kalender')}
  <div class="list set flat"><div class="srow"><span class="sx">Kalender<small>${on?'Eigener Reiter mit Schichten und Terminen':'Schichtplan, Urlaub und Termine'}</small></span>${swBtn(on,'kon','Kalender')}</div></div>
  ${on?`${kPlanSek()}
  <div class="list set">${srow('clock','#07747C','Schichten und Zeiten','','data-a="karts"')}<label class="srow" for="k-l"><span class="si" style="--c:var(--i-r)">${ICO.flag}</span><span class="sx">Feiertage</span><select class="tinput" id="k-l" data-kl="1">${[['','Bundesweite'],...Object.entries(LAND),['-','Keine']].map(([k,n])=>`<option value="${k}"${KAL.l===k?' selected':''}>${n}</option>`).join('')}</select></label><div class="srow"><span class="si" style="--c:var(--i-g)">${ICO.moon}</span><span class="sx">Islamische Feiertage<small>Mit Ramadan, nach Diyanet</small></span>${swBtn(!S.settings.islaus,'kisl','Islamische Feiertage')}</div></div>
  <span class="hint">Erinnerungen an Termine kommen wie alle Mitteilungen${pnGeht()?'':' über Scriptable'}.</span>`:''}`}

Object.assign(PAGES,{kplan:pKPlan,ksys:pKSys,kheute:pKHeute,karts:pKArts,skal:pSKal});
function kBlaettern(dir){const M=shiftMonth(kMon(),dir),t=today();UI.kM=M;UI.kd=M===t.slice(0,7)?null:M+'-01';render();const e=$('.kmsec .kmon');if(!e||!e.animate)return;
  e.animate(RM()?[{opacity:.35},{opacity:1}]:[{opacity:0,transform:`translateX(${dir*40}px)`},{opacity:1,transform:'none'}],{duration:RM()?200:260,easing:'cubic-bezier(.2,.8,.2,1)'})}
const kpNeu=()=>({t:'kplan',von:weekStart(today()),cur:today(),q:{},w:'',ganz:0,ab:'',wie:'',weg:0});
Object.assign(ACT,{
  kday:el=>{if(UI.kk){kkTag(el.dataset.d);return}UI.kd=el.dataset.d===today()?null:el.dataset.d;UI.kM=el.dataset.d.slice(0,7);render();const k=$('#ktag'),b=k&&k.getBoundingClientRect(),u=innerHeight-175;if(b&&b.top+130>u)window.scrollBy({top:b.top+130-u,behavior:RM()?'auto':'smooth'})},
  kmon:el=>kBlaettern(+el.dataset.dir),
  khe:()=>{UI.kM=UI.kd=null;render()},
  kohne:()=>{KAL.p=[{ab:today().slice(0,8)+'01',m:[],n:''}];kSichern();render();toast('Alles klar, nur Termine.')},
  kisl:()=>{if(S.settings.islaus)delete S.settings.islaus;else S.settings.islaus=true;touch('state',300);render()},
  kon:()=>{KAL.on=KAL.on?0:1;if(KAL.on)kArtenDa();kSichern();render()},
  fenzu:()=>fenZu(),
  // neben das Fenster getippt: schließt nur, wenn nichts eingetippt ist, sonst wackelt es kurz
  fenaus:(el,e)=>{if(e&&e.target!==el)return;const {t0,...f}=FEN||{};if(!FEN||JSON.stringify(f)===t0){fenZu();return}const w=$('#fenster .fen');if(w.animate&&!RM())w.animate([{transform:'none'},{transform:'scale(1.02)'},{transform:'none'}],{duration:220,easing:'ease-out'})},
  kganz:()=>{const f=FEN;if(f.v)f.v=f.b='';else{const h=Math.min(22,f.d===today()?new Date(NOW()).getHours()+1:9);f.v=pad(h)+':00';f.b=pad(h+1)+':00'}if(f.t==='kev'&&f.w!=='')kEriFit(f);fenBild()},
  kwahl:el=>{kArtenDa();fenster({t:'kwahl',d:el.dataset.d})},
  kzdel:el=>{const d=el.dataset.d,T=kTag(d);kMerken(()=>{if(T.u)kOhneU(d);else kSetzeTag(d,T.p===null?'p':'')},T.u?KABW[T.u]+' entfernt':kName(kArt(T.s))+' entfernt')},
  kzplan:el=>{const d=el.dataset.d;kMerken(()=>{delete KAL.d[d]},'Zurück zum Plan')},
  ktrdel:el=>{const {d,id}=el.dataset,ws=weekStart(d),i=wd(d),w=wkEnsure(ws),a=(w.d[i]||[]).slice(),k=a.indexOf(id);if(k<0)return;a.splice(k,1);if(a.length)w.d[i]=a;else delete w.d[i];touch('state',300);render();toast('Aus dem Trainingsplan entfernt',()=>{const w=wkEnsure(ws),a=(w.d[i]||[]).slice();a.splice(k,0,id);w.d[i]=a;touch('state',300);render()})},
  kkauf:()=>{kArtenDa();UI.kk={v:UI.kkv||'',alt:clone(KAL)};if(!UI.kkv)UI.kk.v=kkListe()[0].v;UI.kkx=0;render('enter');window.scrollTo(0,0)},
  kkzu:()=>{const alt=UI.kk.alt;UI.kkv=UI.kk.v;UI.kk=null;render('enter');window.scrollTo(0,0);if(JSON.stringify(normKal(alt))!==JSON.stringify(normKal(KAL)))toast('Eingetragen',kZurueck({...alt,k:KAL.k,a:{...KAL.a,...alt.a},o:KAL.o}))},
  kkw:el=>{UI.kk.v=el.dataset.v;render()},
  kkneu:()=>fenster({t:'kart',kk:1,art:'e',id:'',n:'',k:'',c:'t',v:'',b:'',fokus:1}),
  kkaend:()=>{const v=UI.kk.v,w=kkW(v);fenster(w?{t:'kart',kk:1,art:'e',id:w.i,n:w.n,k:'',c:w.c,v:w.v||'',b:w.b||''}:{t:'kart',kk:1,art:'s',id:v,...KAL.a[v]})},
  kwdel:()=>{const i=FEN.id;fenZu();kMerken(()=>{KAL.k=KAL.k.filter(x=>x.i!==i)},'Kurzwahl gelöscht, Einträge bleiben')},
  kdset:el=>{const d=FEN&&FEN.d,v=el.dataset.v;fenZu();if(!kDat(d))return;const alt=JSON.stringify(KAL.d[d]);kMerken(()=>kSetzeTag(d,v),'');if(JSON.stringify(KAL.d[d])!==alt){const T=kTag(d);toast(T.u?KABW[T.u]+' eingetragen':T.x||'Wie im Plan',()=>{if(alt)KAL.d[d]=JSON.parse(alt);else delete KAL.d[d];kSichern();render()})}},
  kmehr:el=>{const d=el.dataset.d;fenster({t:'kzeit',d,z:addDays(d,6),w:'-u'})},
  kzw:el=>{FEN.w=el.dataset.v;fenBild()},
  kzsave:()=>{const f=FEN,L=kSpanne(f);if(!L.length){toast('Das Ende liegt vor dem Anfang.');return}UI.kM=f.d.slice(0,7);UI.kd=f.d===today()?null:f.d;fenZu();kMerken(()=>L.forEach(d=>kSetzeTag(d,f.w)),`${L.length===1?'1 Tag':L.length+' Tage'} eingetragen`)},
  kevneu:el=>{const d=el.dataset.d||kSel();fenster({t:'kev',n:'',d,z:d,v:'',b:'',r:'',w:'',c:'t',fokus:1})},
  kev:el=>{const e=KAL.e[el.dataset.id];if(e)fenster({t:'kev',id:el.dataset.id,n:e.n,d:e.d,z:e.z||e.d,v:e.v||'',b:e.b||'',r:e.r||'',w:e.w==null?'':String(e.w),c:e.c})},
  kset:el=>{FEN[el.dataset.k]=el.dataset.v;fenBild()},
  kevsave:()=>{const f=FEN,e=normEv({...f,w:f.w===''?null:f.w});if(!String(f.n).trim()){toast('Gib dem Termin einen Namen.');return}if(!e){toast('Wähle ein Datum.');return}if(kDat(f.z)&&f.z<f.d){toast('Das Ende liegt vor dem Anfang.');return}
    KAL.e[f.id||'e-'+newId()]=e;KAL.on=1;kSichern();if(UI.tab==='kalender'&&!(e.r&&(f.id||e.d<today()))){UI.kM=e.d.slice(0,7);UI.kd=e.d===today()?null:e.d}fenZu();render()},
  kevdel:el=>{const id=el.dataset.id||FEN.id,e=KAL.e[id];if(!e)return;if(FEN)fenZu();delete KAL.e[id];kSichern();render();toast(e.r?'Termin mit allen Wiederholungen gelöscht':'Termin gelöscht',()=>{KAL.e[id]=e;kSichern();render()})},
  kneu:()=>go(kpNeu()),
  // Schicht im selben System wechseln. Stand davor ein anderes System im Kalender, bleibt das stehen, sonst gilt die neue Schicht für die ganze Zeit
  kpschicht:()=>{const A=kAbschn(),p=kJetzt(),w=kWer(p);if(w.i<0){go(kpNeu());return}let j=A.findIndex(x=>x.ab===p.ab);while(j>0&&kWer(A[j-1]).i===w.i)j--;go({t:'kheute',i:w.i,k:w.k,ab:j?A[j].ab:'',wie:j?'ab':'',weg:0})},
  kpwie:el=>{UI.page.wie=el.dataset.v;UI.page.ab='';render()},
  kpbeh:()=>{UI.page.weg=UI.page.weg?0:1;render()},
  kpweg:()=>{const t=today(),p=kJetzt(),alt=p&&(kAbschn()[0].ab<t||Object.keys(KAL.d).some(d=>d<t&&KAL.d[d].s));
    sheet(`<h3>${p?'Plan entfernen':'Alte Schichten entfernen'}</h3><span class="hint">Urlaub, Krank und Termine bleiben.</span>${[['1',alt?'Ganz entfernen':'Entfernen','Alle Schichten verschwinden'+(alt?', auch die vergangenen':'')],...(alt?[['','Ab heute beenden','Die vergangenen Tage bleiben stehen']]:[])].map(([v,n,x])=>`<button type="button" class="opt" data-a="kpende" data-v="${v}"><span class="tx"><b>${n}</b><small>${x}</small></span></button>`).join('')}`)},
  kpende:el=>{const g=!!el.dataset.v;sheet('');kMerken(()=>kEnde(g),g?'Schichten entfernt':'Ab heute beendet')},
  kpset:el=>{const f=UI.page;f.q[f.cur]=el.dataset.v;f.ganz=0;f.cur=addDays(f.cur,1);sheet('');render();const c=$('.kd.cur'),b=c&&c.getBoundingClientRect(),u=innerHeight-150;if(b&&b.bottom>u)window.scrollBy({top:b.bottom-u,behavior:RM()?'auto':'smooth'})},
  kpback:()=>{const f=UI.page,D=Object.keys(f.q).sort(),v=addDays(f.cur,-1),d=f.q[v]!==undefined?v:D[D.length-1];if(!d)return;delete f.q[d];f.cur=d;f.ganz=0;render()},
  kpcur:el=>{UI.page.cur=el.dataset.d;render()},
  kpw:el=>{UI.page.w=el.dataset.v;render()},
  kpganz:()=>{UI.page.ganz=1;render()},
  kpmehr:()=>{const da=new Set(KAL.o.length?KAL.o:['F','S','N']);sheet(`<h3>Andere Schicht</h3>${Object.keys(KSTD).filter(k=>!da.has(k)).map(k=>`<button type="button" class="opt" data-a="kpset" data-v="${k}"><span class="kma kc-${KSTD[k].c}">${KSTD[k].k}</span><span class="tx"><b>${KSTD[k].n}</b><small>${kZeit(KSTD[k])}</small></span></button>`).join('')}<button type="button" class="opt" data-a="kart"><span class="kma kfrei">${ICO.plus}</span><span class="tx"><b>Eigene Schicht</b><small>Mit Namen, Farbe und Uhrzeit</small></span></button>`)},
  kpsave:()=>{const f=UI.page,{q,w}=kpWahl(f);if(!w)return;kFertig(()=>kUebernehmen(w.m,q.a,f.q,kMitP()?kGilt(f,null,q.a):'','',f))},
  kpohne:()=>{const f=UI.page;kFertig(()=>{if(!KAL.p.length)KAL.p=[{ab:today().slice(0,8)+'01',m:[],n:''}];kUebernehmen([],'',f.q)},'Eingetragen')},
  ksys1:el=>{const i=+el.dataset.i,j=kJetzt(),w=j?kWer(j):{};go({t:'kheute',i,k:w.i===i?w.k:null,ab:'',wie:'',weg:0})},
  kgr:el=>{UI.page.k=+el.dataset.v;render()},
  khsave:()=>{const f=UI.page,s=KSYS[f.i];if(f.k===null)return;const ab=kGilt(f,s);kFertig(()=>{if(s.l&&!KAL.l)KAL.l=s.l;kUebernehmen(s.m,kStart(s,f.k),null,ab,s.gr?`${s.n}${/^Schicht/.test(s.gr[f.k][0])?', '+s.gr[f.k][0]:''}`:s.n,f)})},
  karts:()=>{kArtenDa();go({t:'karts'})},
  kart:el=>{const id=el.dataset.id,a=KAL.a[id]||{n:'',k:'',c:'p',v:'08:00',b:'16:00'};fenster({t:'kart',art:'s',id:id||'',...a})},
  kartsave:()=>{const f=FEN;if(!String(f.n).trim()){toast('Gib einen Namen ein.');return}
    if(f.art==='e'){const w=normKw({...f,i:f.id||'k-'+newId()}),i=KAL.k.findIndex(x=>x.i===w.i);if(i<0)KAL.k.push(w);else KAL.k[i]=w;if(UI.kk)UI.kk.v='='+w.i;UI.kkx=1e4}
    else{const id=f.id||'a-'+newId();KAL.a[id]=normArt(f);if(!KAL.o.includes(id))KAL.o.push(id);if(UI.kk)UI.kk.v=id;const P=UI.page;if(P&&P.t==='kplan'&&!f.id){P.q[P.cur]=id;P.cur=addDays(P.cur,1)}}
    kSichern();fenZu();render()},
  kartdel:el=>{const id=FEN.id,n=KAL.p.some(p=>p.m.includes(id));if(n&&!el.classList.contains('arm')){el.classList.add('arm');toast('Kommt in deinem Plan vor. Zum Löschen noch einmal tippen.');return}
    const alt=clone(KAL);delete KAL.a[id];KAL=normKal(KAL);kSichern();fenZu();render();toast('Schicht gelöscht',kZurueck(alt))}});
for(const a of ['kpset','kpback','kdset','kevsave','khsave','kpsave','kzsave','kartsave','kevdel','kkw'])HAPTIC.add(a);
// Eingaben, die gleich etwas zeigen (ohne neu zu zeichnen, sonst schließt sich das Rad auf dem iPhone)
function kInput(el,fertig){const P=kF();if(el.dataset.kl){KAL.l=LAND[el.value]||el.value==='-'?el.value:'';if(fertig){kSichern();render()}return true}if(!P)return false;
  if(el.dataset.kz){P[el.dataset.kz]=el.value;const n=$('#k-n');if(n)n.textContent=kZaehl(kSpanne(P));return true}
  if(el.dataset.kt){const k=el.dataset.kt,v=el.value,zeig=(i,x)=>{const e=$(i);if(e&&e.value!==x)e.value=x};if(k==='d'&&kDat(v)){ // Ende wandert mit
      const n=kDat(P.d)&&kDat(P.z)?Math.max(0,kNr(P.z)-kNr(P.d)):0;P.z=addDays(v,n);zeig('#k-z',P.z)}
    else if(k==='v'&&validTime(v)&&validTime(P.v)&&validTime(P.b)&&P.b>P.v){P.dau=P.dau||kMin(P.b)-kMin(P.v);const m=Math.min(1439,kMin(v)+P.dau);P.b=pad(Math.floor(m/60))+':'+pad(m%60);zeig('#k-b',P.b)}
    if(k==='b')delete P.dau;
    if(k==='v'&&!v){if(fertig){P.v=P.b='';if(P.w!=='')kEriFit(P);fenBild()}return true} // Uhrzeit im Rad gelöscht: ganztägig
    P[k]=v;return true}
  if(el.dataset.kab){P.ab=el.value;return true}return false}

/* --- auf Heute: die Schicht im Kopf und die Termine des Tages --- */
const kUnter=d=>{if(!kHat())return '';const T=kTag(d);return T.s===null&&!T.u?'':kSagt(T)};
function heuteKal(sel){if(!kOn())return '';const E=kTermine(sel),f=feiertag(sel),i=islTage(sel)[0];if(!E.length&&!f&&!i)return '';
  const P=E.length?f:f?(i?i.n:'Feiertag'):i.u;
  return `<section class="sec" id="kheute"><div class="sec-h"><div class="row"><h2>${!E.length?f||i.n:E.length===1?'Termin':'Termine'}</h2>${P?`<span class="pill">${P}</span>`:''}</div><button type="button" class="link quiet" data-a="kzuk" data-d="${sel}">Kalender${ICO.right}</button></div>${E.length?`<div class="list" style="--li:16px">${kIslZeilen(sel)}${E.map(e=>kEvZeile(e,sel)).join('')}</div>`:''}</section>`}
ACT.kzuk=el=>{const d=el.dataset.d||today();UI.kk=null;UI.page=null;UI.stack=[];UI.tab='kalender';UI.kM=d.slice(0,7);UI.kd=d===today()?null:d;render('enter');window.scrollTo(0,0)};
