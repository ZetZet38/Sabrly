/* ---------- Kalender: Seiten und Aktionen (Daten und Rechnen: kalender-daten.js) ----------
   vKalender = Reiter „Kalender“ · kplan = Tage eintippen, Muster erkennen · ksys = Schichtsystem wählen · kheute = Gruppe wählen oder antippen, wo man heute steht
   kev = Termin · kzeit = Urlaub, krank oder Schicht für mehrere Tage · karts/kart = Schichten und Zeiten · skal = Einstellungen
   Überall dieselbe Bildsprache: Farbe = Schicht, Höhe = Tageszeit (Früh oben, Spät in der Mitte, Nacht unten), gleiche Tage hängen zusammen. */
const KLV={F:0,S:1,N:2},kLang=a=>{if(!a.v||!a.b)return 0;const n=kMin(a.b)-kMin(a.v);return n>0?n:n+1440},kHoehe=a=>kLang(a)>=1200?'v':KLV[kKl(a)];
const kTagName=(d,j)=>`${DL[wd(d)]}, ${pdate(d).getDate()}. ${MN[pdate(d).getMonth()]}${j&&d.slice(0,4)!==today().slice(0,4)?' '+d.slice(0,4):''}`,kKurz=d=>`${pdate(d).getDate()}. ${MN[pdate(d).getMonth()]}`;
// Ein Tag als Band: k = womit er zusammenhängt, null = frei oder unbekannt
function kBand(T){if(T.u)return {k:'u'+T.u,c:'ku-'+T.u,l:1};if(!T.s)return null;const a=kArt(T.s);return {k:T.s+(T.x?'!':''),c:'kc-'+a.c+(T.x?' kx':''),l:kHoehe(a)}}
const kSagt=T=>T.u?KABW[T.u]:T.s?kName(kArt(T.s)):T.s===''?'frei':'';
// Raster aus ganzen Wochen: fn(Tag) → {z: Band oder null, c: Klassen der Zelle, b: unter der Zahl, a: Attribute, s: Vorlesetext, leer}
function kRaster(von,n,fn){const X=[];for(let i=-1;i<=n*7;i++)X.push(fn(addDays(von,i)));let h='';
  for(let i=0;i<n*7;i++){const d=addDays(von,i),x=X[i+1],z=x.z,an=z&&X[i].z&&X[i].z.k===z.k,en=z&&X[i+2].z&&X[i+2].z.k===z.k;
    h+=x.leer?'<span class="kd leer"></span>':`<button type="button" class="kd${x.c?' '+x.c:''}" ${x.a} aria-label="${esc(fmtLong(d)+(x.s?', '+x.s:''))}"><span class="kb${z?` ${z.c} l${z.l}`:''}${an?' ka':''}${en?' ke':''}"><b>${+d.slice(8)}</b>${x.b||''}</span></button>`}
  return `<div class="kmon">${DN.map(d=>`<span class="wd">${d}</span>`).join('')}${h}</div>`}
const kPunkte=E=>E.length?`<i class="kpt">${E.slice(0,3).map(e=>`<i class="kc-${e.c}"></i>`).join('')}</i>`:'';
// Muster als schmaler Streifen; b = Buchstaben zeigen
const kStreif=(m,b)=>`<span class="kstreif${b?' bu':''}" aria-hidden="true">${m.map(x=>{const a=x&&kArt(x);return a?`<i class="kc-${a.c} l${kHoehe(a)}">${b?esc(a.k):''}</i>`:'<i></i>'}).join('')}</span>`;

/* --- Reiter --- */
const kMon=()=>UI.kM||today().slice(0,7),kSel=()=>UI.kd||today();
// Kopf: die nächsten zwei Wochen als Welle, Arbeit farbig in ihrer Tageszeit, frei als Punkte
function kWelle(t){const N=14,x=i=>13+i*24,Y={0:9,1:25,2:41,v:25},P=Array.from({length:N},(_,i)=>{const d=addDays(t,i),T=kTag(d);return {d,z:kArbeit(d)?kBand(T):null}});let a='',b='',c='';
  P.forEach((p,i)=>{const q=P[i+1];if(p.z){const y=Y[p.z.l],da=q&&q.z&&q.z.k===p.z.k,vor=i&&P[i-1].z&&P[i-1].z.k===p.z.k;
      if(!vor){let e=i;while(P[e+1]&&P[e+1].z&&P[e+1].z.k===p.z.k)e++;b+=`<path class="${p.z.c}" d="M${x(i)-6} ${y}H${x(e)+6}" stroke-width="${p.z.l==='v'?30:11}"/>`}
      if(!da&&q&&q.z){const y2=Y[q.z.l];a+=`<path d="M${x(i)+6} ${y}C${x(i)+14} ${y} ${x(i)+10} ${y2} ${x(i+1)-6} ${y2}"/>`}}
    else c+=`<circle cx="${x(i)}" cy="25" r="2.2"/>`;
    c+=`<text x="${x(i)}" y="66"${i?'':' class="h"'}>${DN[wd(p.d)]}</text>`});
  return `<svg class="kwelle" viewBox="0 0 338 70" aria-hidden="true"><g class="v">${a}</g><g class="s">${b}</g>${c}</svg>`}
function kKopf(){const t=today(),T=kTag(t),n=KAL.p.find(p=>p.ab>t&&p.m.length),E=kNaechster(t);
  if(kHat()&&T.s!==null){const s=kWieLange(t),a=T.s&&!T.u&&kArt(T.s);return `<div class="day-line kkopf"><span class="ql">Heute ${esc(kSagt(T))}${a&&a.v?`, ${kZeit(a)}`:''}</span><span class="big">${esc(s||(kArbeit(t)?kSagt(T):'Heute frei'))}</span>${kWelle(t)}</div>`}
  if(n)return `<div class="day-line kkopf"><span class="ql">Dein Schichtplan</span><span class="big">Ab ${kKurz(n.ab)} geht es los</span>${kWelle(n.ab)}</div>`;
  return `<div class="day-line kkopf leer"><span class="ql">${E?dayTitle(E.d)+(E.e.v?', '+E.e.v+' Uhr':''):kKurz(t)}</span><span class="big">${E?esc(E.e.n):'Freie Sicht'}</span></div>`}
function kNaechster(t){for(let i=0;i<60;i++){const d=addDays(t,i),e=kTermine(d)[0];if(e)return {d,e}}return null}
const kOhne=()=>KAL.p.length>0; // ein Eintrag ohne Muster heißt: Frage ist beantwortet
function kSumme(M){const n=new Date(+M.slice(0,4),+M.slice(5),0).getDate(),Z={};let frei=0;for(let i=1;i<=n;i++){const T=kTag(`${M}-${pad(i)}`);if(T.u)Z['u'+T.u]=(Z['u'+T.u]||0)+1;else if(T.s)Z[T.s]=(Z[T.s]||0)+1;else if(T.s==='')frei++}
  const R=[...KAL.o.filter(k=>Z[k]).map(k=>[`kc-${KAL.a[k].c}`,KAL.a[k].n,Z[k]]),...['u','k'].filter(k=>Z['u'+k]).map(k=>['ku-'+k,KABW[k],Z['u'+k]]),...(frei?[['kfrei','Frei',frei]]:[])];
  return R.length?`<div class="ksum">${R.map(([c,n,v])=>`<span><i class="${c}"></i>${esc(n)}<b class="num">${v}</b></span>`).join('')}</div>`:''}
function kMonat(){const M=kMon(),t=today(),sel=kSel(),first=M+'-01',von=weekStart(first),l=addDays(shiftMonth(M,1)+'-01',-1),n=Math.ceil((wd(first)+ +l.slice(8))/7);
  return kRaster(von,n,d=>{const T=kTag(d),z=kBand(T);if(d.slice(0,7)!==M)return {z,leer:1};const E=kTermine(d),f=feiertag(d),was=T.x==='Frei genommen'&&!T.u?'kweg kc-'+kArt(T.p).c:'';
    return {z,c:[d===t?'heute':'',d===sel?'sel':'',f||wd(d)===6?'ft':'',was].filter(Boolean).join(' '),b:kPunkte(E),a:`data-a="kday" data-d="${d}"${d===sel?' aria-current="date"':''}`,s:[f,kSagt(T),T.x,...E.map(e=>e.n)].filter(Boolean).join(', ')}})}
function vKalender(){const t=today(),M=kMon(),[y,m]=M.split('-').map(Number),d=kSel();
  return `<header class="top"><div class="head"><h1>Kalender</h1><div class="acts"><button type="button" class="iconbtn" data-a="spage" data-v="skal" aria-label="Schichtplan und Einstellungen">${ICO.gear}</button><button type="button" class="iconbtn pri" data-a="kevneu" data-d="${d}" aria-label="Neuer Termin">${ICO.plus}</button></div></div>${kKopf()}</header>
  ${kHat()||kOhne()?'':`<section class="sec"><h2>Dein Schichtplan</h2><div class="list" style="--li:16px">${kWege()}<button type="button" class="opt2" data-a="kohne"><span class="tx"><b>Ich arbeite nicht in Schichten</b></span></button></div></section>`}
  <section class="sec kmsec" data-kswipe><div class="sec-h"><h2>${MN[m-1]}${y===+t.slice(0,4)?'':' '+y}</h2><div class="right">${M===t.slice(0,7)&&d===t?'':'<button type="button" class="txtbtn sec2" data-a="khe">Heute</button>'}<button type="button" class="rbtn" data-a="kmon" data-dir="-1" aria-label="Vorheriger Monat">${ICO.left}</button><button type="button" class="rbtn" data-a="kmon" data-dir="1" aria-label="Nächster Monat">${ICO.right}</button></div></div>${kMonat()}${kSumme(M)}</section>
  ${kTagKarte(d)}`}
const kWege=()=>`<button type="button" class="opt2" data-a="spage" data-v="ksys"><span class="tx"><b>Schichtplan auswählen</b><small>Schichtkalender mit Gruppen und bekannte Schichtsysteme</small></span>${ICO.right}</button><button type="button" class="opt2" data-a="kneu"><span class="tx"><b>Ein paar Tage eintippen</b><small>Sabrly erkennt dein Muster und füllt das ganze Jahr</small></span>${ICO.right}</button>`;
const kEvText=(e,d)=>[e.z?`${kKurz(e.d)} bis ${kKurz(e.z)}`:e.b?'bis '+e.b:'',{w:'jede Woche',m:'jeden Monat',j:'jedes Jahr'}[e.r]||''].filter(Boolean).join(' · ');
const kEvZeile=(e,d)=>`<button type="button" class="srow kez" data-a="kev" data-id="${e.id}"><i class="kc-${e.c}"></i><span class="sx">${esc(e.n)}${kEvText(e,d)?`<small>${kEvText(e,d)}</small>`:''}</span><span class="sv${e.v?' num':''}">${e.v||''}</span></button>`;
// Alles, was an diesem Tag ist: Schicht, Termine, Training, fällige Aufgaben
function kTagKarte(d){const t=today(),T=kTag(d),a=T.s&&!T.u?kArt(T.s):null,E=kTermine(d),f=feiertag(d),tr=TR()?planDay(weekStart(d),wd(d)):[],td=S.todos.filter(x=>x.due===d&&!x.done),z=kBand(T);
  const sub=T.u?(T.s?`statt ${kName(kArt(T.s))}`:''):[a?kZeit(a):'',T.x&&T.p?`${T.x}, geplant war ${kName(kArt(T.p))}`:T.x].filter(Boolean).join(' · ');
  return `<section class="sec" id="ktag"><div class="sec-h"><h2>${kTagName(d,1)}</h2>${f?`<span class="pill">${f}</span>`:''}</div><div class="list" style="--li:16px">
    <button type="button" class="srow kz" data-a="kwahl" data-d="${d}"><span class="kma ${z?z.c:'kfrei'}">${a?esc(a.k):T.u?ICO[T.u==='u'?'sun':'heart']:''}</span><span class="sx">${T.s===null&&!T.u?'Keine Schicht':T.u?KABW[T.u]:a?esc(kName(a)):'Frei'}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="link">Ändern</span></button>
    ${E.map(e=>kEvZeile(e,d)).join('')}
    ${tr.map(id=>`<button type="button" class="srow kez" data-a="tplan" data-ws="${weekStart(d)}"><i class="tr"></i><span class="sx">${esc(itemName(id))}<small>Training</small></span></button>`).join('')}
    ${td.map(x=>todoRow(x,d>t,1)).join('')}
    <button type="button" class="addrow" data-a="kevneu" data-d="${d}">${ICO.plus}Termin</button></div></section>`}

/* --- ein Tag: Schicht, Urlaub, krank --- */
function kWahlHTML(akt,P){return `<div class="kwahl">${KAL.o.map(k=>[k,KAL.a[k]]).map(([k,a])=>`<button type="button" class="kc-${a.c}${akt===k?' on':''}" data-a="${P}" data-v="${k}" aria-pressed="${akt===k}"><b>${esc(a.n)}</b><small>${a.v||''}</small></button>`).join('')}<button type="button" class="kfrei${akt===''?' on':''}" data-a="${P}" data-v="" aria-pressed="${akt===''}"><b>Frei</b></button>${['u','k'].map(u=>`<button type="button" class="ku-${u}${akt==='-'+u?' on':''}" data-a="${P}" data-v="-${u}" aria-pressed="${akt==='-'+u}"><b>${KABW[u]}</b></button>`).join('')}</div>`}
function kArtenDa(){if(!KAL.o.length)for(const k of ['F','S','N'])kArtDa(k)}
function kSetzeTag(d,v){const T=kTag(d),x={...KAL.d[d]};if(v==='-u'||v==='-k')x.u=v[1];else{delete x.u;if(v==='p'||v===T.p)delete x.s;else x.s=v}if(Object.keys(x).length)KAL.d[d]=x;else delete KAL.d[d]}
function kMerken(fn,text){const alt=clone(KAL);fn();kSichern();render();if(text)toast(text,()=>{KAL=normKal(alt);kSichern();render()})}
const kTagAkt=d=>{const T=kTag(d);return T.u?'-'+T.u:T.s===null?null:T.s};
const pKZeit=()=>{const f=UI.page,ds=kSpanne(f);return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>Mehrere Tage</h2><button type="button" class="r txtbtn pri" data-a="kzsave">Sichern</button></div>
  ${kWahlHTML(f.w,'kzw')}
  <div class="list set flat"><label class="srow" for="k-von"><span class="sx">Von</span><input class="tinput" type="date" id="k-von" data-kz="d" value="${esc(f.d)}"></label><label class="srow" for="k-bis"><span class="sx">Bis</span><input class="tinput" type="date" id="k-bis" data-kz="z" value="${esc(f.z)}"></label></div>
  <span class="hint" id="k-n">${kZaehl(ds)}</span>`};
const kSpanne=f=>{const L=[];if(kDat(f.d)&&kDat(f.z))for(let d=f.d;d<=f.z&&L.length<370;d=addDays(d,1))L.push(d);return L};
const kZaehl=L=>{if(!L.length)return 'Das Ende liegt vor dem Anfang.';const n=L.filter(d=>kTag(d).s).length;return `${L.length===1?'1 Tag':L.length+' Tage'}${kHat()?`, darin ${n===1?'1 Schicht':n+' Schichten'}`:''}`};

/* --- Termin --- */
const KERI={v:[['','Keine'],['0','Zur Uhrzeit'],['60','1 Stunde vorher'],['1440','Am Tag vorher']],g:[['','Keine'],['0','Am selben Tag, 8 Uhr'],['840','Am Abend vorher']]};
const kEriOpt=f=>KERI[f.v?'v':'g'].map(([v,n])=>`<option value="${v}"${String(f.w??'')===v?' selected':''}>${n}</option>`).join('');
function kEriFit(f){const w=String(f.w??''),ok=KERI[f.v?'v':'g'].some(([v])=>v===w);f.w=ok?w:f.v?'1440':w==='1440'?'840':'0'}
function pKEv(){const f=UI.page,neu=!f.id;return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>${neu?'Neuer Termin':'Termin'}</h2><button type="button" class="r txtbtn pri" data-a="kevsave">Sichern</button></div>
  <input class="tinput" id="k-n" data-ff="n" value="${esc(f.n)}" placeholder="Was steht an?" aria-label="Termin" maxlength="80" autocomplete="off" enterkeyhint="done" style="min-height:56px;font-size:18px;font-weight:600">
  <div class="list set flat"><label class="srow" for="k-d"><span class="sx">Datum</span><input class="tinput" type="date" id="k-d" data-ff="d" value="${esc(f.d)}"></label>
    <label class="srow" for="k-z"><span class="sx">Bis<small>Nur bei mehreren Tagen</small></span><input class="tinput" type="date" id="k-z" data-ff="z" value="${esc(f.z||'')}"><button type="button" class="nx" data-a="kclr" data-k="z" aria-label="Ende entfernen">${ICO.x}</button></label></div>
  <div class="list set flat"><label class="srow" for="k-v"><span class="sx">Beginn<small>Leer heißt ganztägig</small></span><input class="tinput" type="time" id="k-v" data-kt="v" value="${esc(f.v||'')}"><button type="button" class="nx" data-a="kclr" data-k="v" aria-label="Uhrzeit entfernen">${ICO.x}</button></label>
    <label class="srow" for="k-b"><span class="sx">Ende</span><input class="tinput" type="time" id="k-b" data-kt="b" value="${esc(f.b||'')}"><button type="button" class="nx" data-a="kclr" data-k="b" aria-label="Ende entfernen">${ICO.x}</button></label></div>
  <div class="fgroup"><span class="label">Wiederholen</span><div class="seg">${[['','Nie'],['w','Woche'],['m','Monat'],['j','Jahr']].map(([v,n])=>`<button type="button" class="${(f.r||'')===v?'on':''}" data-a="kset" data-k="r" data-v="${v}" aria-pressed="${(f.r||'')===v}">${n}</button>`).join('')}</div></div>
  <div class="list set flat"><label class="srow" for="k-w"><span class="sx">Erinnerung</span><select class="tinput" id="k-w" data-ff="w">${kEriOpt(f)}</select></label></div>
  <div class="fgroup"><span class="label">Farbe</span>${kFarben(f.c)}</div>
  ${neu?'':'<button type="button" class="btn danger" data-a="kevdel">Termin löschen</button>'}`}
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
  ${w&&KAL.p.some(p=>p.m.length)?`<div class="list set flat"><label class="srow" for="k-ab"><span class="sx">Gilt ab<small>Davor bleibt dein bisheriger Plan</small></span><input class="tinput" type="date" id="k-ab" data-ff="ab" value="${esc(f.ab||q.a)}"></label></div>`:''}
  ${!w&&K>=3&&!q.s.includes(null)&&new Set(q.s).size>1?`<button type="button" class="link quiet mid" data-a="kpganz">Das war ein ganzer Durchlauf, ab hier von vorn</button>`:''}${!w&&K?`<button type="button" class="link quiet mid" data-a="kpohne">Nur diese Tage sichern, ohne Muster</button>`:''}
  <div class="eact fuss kpal">${pal.map(k=>`<button type="button" class="kc-${kArt(k).c}" data-a="kpset" data-v="${k}">${esc(kArt(k).n)}</button>`).join('')}<button type="button" class="kfrei" data-a="kpset" data-v="">Frei</button><button type="button" class="kn" data-a="kpmehr" aria-label="Andere Schicht">${ICO.plus}</button><button type="button" class="kn" data-a="kpback" aria-label="Letzten Tag löschen"${K?'':' disabled'}>${ICO.left}</button></div>`}
// Plan übernehmen: m beginnt am Tag a, q = eingetippte Tage (was nicht passt, bleibt als Abweichung stehen)
function kUebernehmen(m,a,q,gilt,n){for(const k of new Set([...m,...Object.values(q||{})]))if(k)kArtDa(k);KAL.on=1;if(m.length)kSetzen(m,a,gilt,n);
  for(const [d,s] of Object.entries(q||{})){const x={...KAL.d[d]};delete x.s;if(kPlan(d)!==s)x.s=s;if(Object.keys(x).length)KAL.d[d]=x;else delete KAL.d[d]}}
function kFertig(fn){const alt=clone(KAL);fn();kSichern();UI.page=null;UI.stack=[];UI.tab='kalender';UI.kM=UI.kd=null;const n=KAL.p.find(p=>p.ab>today()&&p.m.length);if(n&&kTag(today()).s===null){UI.kM=n.ab.slice(0,7);UI.kd=n.ab}render('enter');window.scrollTo(0,0);toast('Dein Schichtplan steht.',()=>{KAL=normKal(alt);kSichern();render()})}

/* --- Schichtsystem auswählen --- */
function pKSys(){let g='',h=topbar('Schichtplan');KSYS.forEach((s,i)=>{if(s.g!==g){h+=(g?'</div></section>':'')+`<section class="sec"><h2>${s.g}</h2><div class="list" style="--li:16px">`;g=s.g}
    h+=`<button type="button" class="ksr" data-a="ksys1" data-i="${i}"><span class="tx"><b>${s.n}</b>${s.gr?`<small>${s.gr.length===5?'Mit Belegschaftsgruppe 1 bis 5':'Vier Schichten im Wechsel'}</small>`:''}</span>${kStreif(s.m)}${ICO.right}</button>`});
  return h+`</div></section><div class="card glass stack"><b>Deiner ist nicht dabei?</b><span class="hint">Tippe ein paar Tage ein, dann erkennt Sabrly dein Muster.</span><button type="button" class="btn" data-a="kneu">Tage eintippen</button></div>`}
const kStart=(s,k)=>s.gr?addDays(s.an,s.gr[k][1]):addDays(today(),-k); // Tag, an dem der Durchlauf beginnt
const kAn=(s,k,d)=>s.m[kMod(kNr(d)-kNr(kStart(s,k)),s.m.length)];
function pKHeute(){const f=UI.page,s=KSYS[f.i],t=today(),k=f.k,L=s.m.length,ok=k!==null,ab=f.ab||kGilt(s),z=ab>t?ab:t;
  const reihe=(k,n,sub)=>`<button type="button" class="kgr${f.k===k?' on':''}" data-a="kgr" data-v="${k}" aria-pressed="${f.k===k}"><span class="tx"><b>${n}</b>${sub?`<small>${sub}</small>`:''}</span>${kStreif(Array.from({length:14},(_,i)=>kAn(s,k,addDays(z,i))),1)}</button>`;
  const wahl=s.gr?s.gr.map(([n],i)=>reihe(i,n)).join(''):s.w?Array.from({length:L/7},(_,w)=>reihe(w*7+wd(t),`${w+1}. Woche`)).join(''):'';
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Zurück</button><h2>${s.gr||s.n.length>16?'Schichtplan':s.n}</h2><button type="button" class="r txtbtn pri" data-a="khsave"${ok?'':' disabled'}>Sichern</button></div>
  <section class="sec"><h2>${s.gr?'Zu welcher Schicht gehörst du?':s.w?'Welche Woche hast du?':'Wo stehst du heute?'}</h2>${wahl?`<span class="hint">${z===t?'Von heute an':'Ab '+kTagName(z,1)}, zwei Wochen lang:</span><div class="list" style="--li:16px">${wahl}</div>`
    :`<span class="hint">Tippe den Tag an, der heute dran ist.</span><div class="kzyk">${s.m.map((x,i)=>{const a=x&&kArt(x);return `<button type="button" class="${a?'kc-'+a.c:'kfrei'}${k===i?' on':''}" data-a="kgr" data-v="${i}" aria-pressed="${k===i}"><b>${a?esc(a.k):'–'}</b><small>${a?esc(a.n.replace(/ .*/,'')):'Frei'}</small></button>`}).join('')}</div>`}</section>
  ${ok?`<section class="sec"><h2>So sieht es aus</h2>${kRaster(weekStart(z),4,d=>({z:kBand({s:d<ab&&s.gr?'':kAn(s,k,d)}),c:d===t?'heute':'',b:+d.slice(8)===1?`<i class="mo">${MS[pdate(d).getMonth()]}</i>`:'',a:'disabled',s:''}))}</section>
  <div class="list set flat"><label class="srow" for="k-ab"><span class="sx">Gilt ab<small>${KAL.p.some(p=>p.m.length)?'Davor bleibt dein bisheriger Plan':'Davor bleibt der Kalender leer'}</small></span><input class="tinput" type="date" id="k-ab" data-kab="1" value="${esc(ab)}"></label></div>`:''}`}
// ab wann ein neuer Plan gilt: der erste füllt den laufenden Monat, ein weiterer löst ab heute ab; feste Kalender nie vor ihrem Beginn
const kGilt=s=>[KAL.p.some(p=>p.m.length)?today():today().slice(0,8)+'01',s.ab||''].sort()[1];

/* --- Schichten und Zeiten, Einstellungen --- */
function pKArts(){return `${topbar('Schichten')}<div class="list" style="--li:16px">${KAL.o.map(k=>{const a=KAL.a[k];return `<button type="button" class="srow" data-a="kart" data-id="${k}"><span class="kma kc-${a.c}">${esc(a.k)}</span><span class="sx">${esc(a.n)}</span><span class="sv num">${kZeit(a).replace(' bis ','–')}</span>${ICO.right}</button>`}).join('')}<button type="button" class="addrow" data-a="kart">${ICO.plus}Neue Schicht</button></div>
  <span class="hint">Nach den Uhrzeiten richten sich auch die Trainingswoche und die Widgets.</span>`}
function pKArt(){const f=UI.page;return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>${f.id?'Schicht':'Neue Schicht'}</h2><button type="button" class="r txtbtn pri" data-a="kartsave">Sichern</button></div>
  <div class="list set flat"><label class="srow" for="k-an"><span class="sx">Name</span><input class="tinput" id="k-an" data-ff="n" value="${esc(f.n)}" placeholder="z. B. Bereitschaft" maxlength="20" autocomplete="off" enterkeyhint="done"></label>
    <label class="srow" for="k-ak"><span class="sx">Kürzel</span><input class="tinput" id="k-ak" data-ff="k" value="${esc(f.k)}" placeholder="B" maxlength="2" autocomplete="off" autocapitalize="characters" enterkeyhint="done"></label></div>
  <div class="list set flat"><label class="srow" for="k-av"><span class="sx">Beginn</span><input class="tinput" type="time" id="k-av" data-ff="v" value="${esc(f.v||'')}"></label><label class="srow" for="k-ab2"><span class="sx">Ende</span><input class="tinput" type="time" id="k-ab2" data-ff="b" value="${esc(f.b||'')}"></label></div>
  <div class="fgroup"><span class="label">Farbe</span>${kFarben(f.c)}</div>${f.id?'<button type="button" class="btn danger" data-a="kartdel">Schicht löschen</button>':''}`}
function pSKal(){const on=kOn(),t=today(),y=t.slice(0,4),p=[...KAL.p].reverse().find(p=>p.ab<=t&&p.m.length)||KAL.p.find(p=>p.m.length),u=Object.keys(KAL.d).filter(d=>d.startsWith(y)&&KAL.d[d].u==='u'&&kTag(d).s).length;
  return `${topbar('Kalender')}
  <div class="list set flat"><div class="srow"><span class="sx">Kalender<small>${on?'Eigener Reiter mit Schichten und Terminen':'Schichtplan, Urlaub und Termine'}</small></span>${swBtn(on,'kon','Kalender')}</div></div>
  ${on?`${p?`<section class="sec"><h2>Dein Schichtplan</h2><div class="card glass stack"><b>${esc(p.n||kText(p.m))}</b>${kStreif(p.m)}<span class="hint">Seit ${kKurz(p.ab)}${p.ab.slice(0,4)===y?'':' '+p.ab.slice(0,4)}, beginnt alle ${kDauer(p.m.length).replace('jede Woche','7 Tage')} von vorn.${u?` Urlaub ${y}: ${u===1?'1 Schicht':u+' Schichten'}.`:''}</span><div class="btns"><button type="button" class="btn" data-a="kpneu">Neuer Plan</button><button type="button" class="btn danger" data-a="kpweg">Plan beenden</button></div></div></section>`
    :`<section class="sec"><h2>Dein Schichtplan</h2><div class="list" style="--li:16px">${kWege()}</div></section>`}
  <div class="list set">${srow('clock','#07747C','Schichten und Zeiten','','data-a="karts"')}<label class="srow" for="k-l"><span class="si" style="--c:var(--i-r)">${ICO.flag}</span><span class="sx">Feiertage</span><select class="tinput" id="k-l" data-kl="1"><option value="">Keine</option>${Object.entries(LAND).map(([k,n])=>`<option value="${k}"${KAL.l===k?' selected':''}>${n}</option>`).join('')}</select></label></div>
  <span class="hint">Erinnerungen an Termine kommen wie alle Mitteilungen über Scriptable.</span>`:''}`}

Object.assign(PAGES,{kplan:pKPlan,ksys:pKSys,kheute:pKHeute,kev:pKEv,kzeit:pKZeit,karts:pKArts,kart:pKArt,skal:pSKal});
function kBlaettern(dir){const M=shiftMonth(kMon(),dir),t=today();UI.kM=M;UI.kd=M===t.slice(0,7)?null:M+'-01';render();const e=$('.kmsec .kmon');if(!e||!e.animate)return;
  e.animate(RM()?[{opacity:.35},{opacity:1}]:[{opacity:0,transform:`translateX(${dir*40}px)`},{opacity:1,transform:'none'}],{duration:RM()?200:260,easing:'cubic-bezier(.2,.8,.2,1)'})}
const kpNeu=()=>({t:'kplan',von:weekStart(today()),cur:today(),q:{},w:'',ganz:0,ab:''});
Object.assign(ACT,{
  kday:el=>{UI.kd=el.dataset.d===today()?null:el.dataset.d;UI.kM=el.dataset.d.slice(0,7);render();const k=$('#ktag'),b=k&&k.getBoundingClientRect(),u=innerHeight-110;if(b&&b.top+130>u)window.scrollBy({top:b.top+130-u,behavior:RM()?'auto':'smooth'})},
  kmon:el=>kBlaettern(+el.dataset.dir),
  khe:()=>{UI.kM=UI.kd=null;render()},
  kohne:()=>{KAL.p=[{ab:today().slice(0,8)+'01',m:[],n:''}];kSichern();render();toast('Alles klar, nur Termine.')},
  kon:()=>{KAL.on=KAL.on?0:1;if(KAL.on)kArtenDa();kSichern();render()},
  kwahl:el=>{const d=el.dataset.d,T=kTag(d);kArtenDa();sheet(`<h3>${kTagName(d,1)}</h3>${kWahlHTML(kTagAkt(d),'kdset')}${KAL.d[d]?`<button type="button" class="btn" data-a="kdset" data-v="p">${T.p===null?'Eintrag löschen':'Zurück zum Plan'}</button>`:''}<button type="button" class="btn" data-a="kmehr" data-d="${d}">Für mehrere Tage</button>`);UI.kw=d},
  kdset:el=>{const d=UI.kw,v=el.dataset.v;sheet('');if(!kDat(d))return;const alt=JSON.stringify(KAL.d[d]);kMerken(()=>kSetzeTag(d,v),'');if(JSON.stringify(KAL.d[d])!==alt){const T=kTag(d);toast(T.x||(T.u?KABW[T.u]:'Geändert')+' eingetragen',()=>{if(alt)KAL.d[d]=JSON.parse(alt);else delete KAL.d[d];kSichern();render()})}},
  kmehr:el=>{sheet('');const d=el.dataset.d;go({t:'kzeit',d,z:addDays(d,6),w:'-u'})},
  kzw:el=>{UI.page.w=el.dataset.v;render()},
  kzsave:()=>{const f=UI.page,L=kSpanne(f);if(!L.length){toast('Das Ende liegt vor dem Anfang.');return}UI.kM=f.d.slice(0,7);UI.kd=f.d===today()?null:f.d;UI.page=UI.stack.pop()||null;kMerken(()=>L.forEach(d=>kSetzeTag(d,f.w)),`${L.length===1?'1 Tag':L.length+' Tage'} eingetragen`)},
  kevneu:el=>go({t:'kev',n:'',d:el.dataset.d||kSel(),z:'',v:'',b:'',r:'',w:'',c:'t'}),
  kev:el=>{const e=KAL.e[el.dataset.id];if(e)go({t:'kev',id:el.dataset.id,n:e.n,d:e.d,z:e.z||'',v:e.v||'',b:e.b||'',r:e.r||'',w:e.w==null?'':String(e.w),c:e.c})},
  kset:el=>{UI.page[el.dataset.k]=el.dataset.v;render()},
  kclr:el=>{UI.page[el.dataset.k]='';if(el.dataset.k==='v'){UI.page.b='';if(UI.page.w!=='')kEriFit(UI.page)}render()},
  kevsave:()=>{const f=UI.page,e=normEv({...f,w:f.w===''?null:f.w});if(!String(f.n).trim()){toast('Gib dem Termin einen Namen.');return}if(!e){toast('Wähle ein Datum.');return}if(kDat(f.z)&&f.z<f.d){toast('Das Ende liegt vor dem Anfang.');return}
    KAL.e[f.id||'e-'+newId()]=e;KAL.on=1;kSichern();UI.kM=e.d.slice(0,7);UI.kd=e.d===today()?null:e.d;back()},
  kevdel:()=>{const id=UI.page.id,e=KAL.e[id];delete KAL.e[id];kSichern();back();toast('Termin gelöscht',()=>{KAL.e[id]=e;kSichern();render()})},
  kneu:()=>go(kpNeu()),
  kpneu:()=>sheet(`<h3>Neuer Schichtplan</h3><span class="hint">Dein bisheriger bleibt für die Zeit davor stehen.</span><div class="list" style="--li:16px">${kWege()}</div>`),
  kpweg:el=>{if(!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Ab heute beenden?';return}const t=today();kMerken(()=>{KAL.p=KAL.p.filter(p=>p.ab<t);KAL.p.push({ab:t,m:[],n:''})},'Schichtplan beendet')},
  kpset:el=>{const f=UI.page;f.q[f.cur]=el.dataset.v;f.ganz=0;f.cur=addDays(f.cur,1);sheet('');render();const c=$('.kd.cur'),b=c&&c.getBoundingClientRect(),u=innerHeight-150;if(b&&b.bottom>u)window.scrollBy({top:b.bottom-u,behavior:RM()?'auto':'smooth'})},
  kpback:()=>{const f=UI.page,D=Object.keys(f.q).sort(),v=addDays(f.cur,-1),d=f.q[v]!==undefined?v:D[D.length-1];if(!d)return;delete f.q[d];f.cur=d;f.ganz=0;render()},
  kpcur:el=>{UI.page.cur=el.dataset.d;render()},
  kpw:el=>{UI.page.w=el.dataset.v;render()},
  kpganz:()=>{UI.page.ganz=1;render()},
  kpmehr:()=>{const da=new Set(KAL.o.length?KAL.o:['F','S','N']);sheet(`<h3>Andere Schicht</h3>${Object.keys(KSTD).filter(k=>!da.has(k)).map(k=>`<button type="button" class="opt" data-a="kpset" data-v="${k}"><span class="kma kc-${KSTD[k].c}">${KSTD[k].k}</span><span class="tx"><b>${KSTD[k].n}</b><small>${kZeit(KSTD[k])}</small></span></button>`).join('')}<button type="button" class="opt" data-a="kart"><span class="kma kfrei">${ICO.plus}</span><span class="tx"><b>Eigene Schicht</b><small>Mit Namen, Farbe und Uhrzeit</small></span></button>`)},
  kpsave:()=>{const f=UI.page,{q,w}=kpWahl(f);if(!w)return;kFertig(()=>kUebernehmen(w.m,q.a,f.q,KAL.p.some(p=>p.m.length)?(kDat(f.ab)?f.ab:q.a):'',''))},
  kpohne:()=>{const f=UI.page;kFertig(()=>{if(!KAL.p.length)KAL.p=[{ab:today().slice(0,8)+'01',m:[],n:''}];kUebernehmen([],'',f.q)})},
  ksys1:el=>go({t:'kheute',i:+el.dataset.i,k:null,ab:''}),
  kgr:el=>{UI.page.k=+el.dataset.v;render()},
  khsave:()=>{const f=UI.page,s=KSYS[f.i];if(f.k===null)return;const ab=kDat(f.ab)?f.ab:kGilt(s);kFertig(()=>{if(s.l&&!KAL.l)KAL.l=s.l;kUebernehmen(s.m,kStart(s,f.k),null,ab,s.gr?`${s.n}${/^Gruppe/.test(s.gr[f.k][0])?', '+s.gr[f.k][0]:''}`:s.n)})},
  karts:()=>{kArtenDa();go({t:'karts'})},
  kart:el=>{sheet('');const id=el.dataset.id,a=KAL.a[id]||{n:'',k:'',c:'p',v:'',b:''};go({t:'kart',id:id||'',...a})},
  kartsave:()=>{const f=UI.page;if(!String(f.n).trim()){toast('Gib der Schicht einen Namen.');return}const id=f.id||'a-'+newId();KAL.a[id]=normArt(f);if(!KAL.o.includes(id))KAL.o.push(id);kSichern();const P=UI.stack[UI.stack.length-1];if(P&&P.t==='kplan'&&!f.id){P.q[P.cur]=id;P.cur=addDays(P.cur,1)}back()},
  kartdel:el=>{const id=UI.page.id,n=KAL.p.some(p=>p.m.includes(id));if(n&&!el.classList.contains('arm')){el.classList.add('arm');el.textContent='Kommt in deinem Plan vor. Trotzdem löschen?';return}
    const alt=clone(KAL);delete KAL.a[id];KAL=normKal(KAL);kSichern();back();toast('Schicht gelöscht',()=>{KAL=normKal(alt);kSichern();render()})}});
for(const a of ['kpset','kpback','kdset','kevsave','khsave','kpsave','kzsave','kartsave','kevdel'])HAPTIC.add(a);
// Eingaben, die gleich etwas zeigen (ohne neu zu zeichnen, sonst schließt sich das Rad auf dem iPhone)
function kInput(el,fertig){const P=UI.page;if(el.dataset.kl){KAL.l=LAND[el.value]?el.value:'';if(fertig){kSichern();render()}return true}if(!P)return false;
  if(el.dataset.kz){P[el.dataset.kz]=el.value;const n=$('#k-n');if(n)n.textContent=kZaehl(kSpanne(P));return true}
  if(el.dataset.kt){const war=!!P.v;P[el.dataset.kt]=el.value;if(el.dataset.kt==='v'&&war!==!!P.v){if(P.w!=='')kEriFit(P);const w=$('#k-w');if(w)w.innerHTML=kEriOpt(P)}return true}
  if(el.dataset.kab){P.ab=el.value;return true}return false}

/* --- auf Heute: die Schicht in der Wochenleiste und die Termine des Tages --- */
const kStrich=d=>{if(!kHat())return '';const z=kBand(kTag(d));return `<i class="kst${z?` ${z.c} l${z.l}`:''}"></i>`};
const kUnter=d=>{if(!kHat())return '';const T=kTag(d);return T.s===null&&!T.u?'':kSagt(T)};
function heuteKal(sel){if(!kOn())return '';const E=kTermine(sel),f=feiertag(sel);if(!E.length&&!f)return '';
  return `<section class="sec" id="kheute"><div class="sec-h"><div class="row"><h2>${E.length===1||!E.length?'Termin':'Termine'}</h2>${f?`<span class="pill">${f}</span>`:''}</div><button type="button" class="link quiet" data-a="kzuk" data-d="${sel}">Kalender${ICO.right}</button></div>${E.length?`<div class="list" style="--li:16px">${E.map(e=>kEvZeile(e,sel)).join('')}</div>`:''}</section>`}
ACT.kzuk=el=>{const d=el.dataset.d||today();UI.page=null;UI.stack=[];UI.tab='kalender';UI.kM=d.slice(0,7);UI.kd=d===today()?null:d;render('enter');window.scrollTo(0,0)};
