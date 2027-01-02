/* ---------- Ernährung: Seiten ----------
   Reiter „Essen“ (nur wenn eingeschaltet), Unterseiten ein = Eintragen, escan = Scanner, esuch = Produkt nachschlagen, emenge = Menge,
   efood = Werte vom Etikett, erez = Rezept, ewoche = Woche, eziele = Ziele, emeine = eigene Lebensmittel, sessen = Einstellungen.
   Ton: neutral. Kein Rot, keine Serien, keine Warnung beim Überschreiten eines Ziels. */
const eTag=()=>UI.ed||today();
const eKal=()=>iso(new Date(NOW())); // Kalendertag ohne Tagesbeginn
const eNacht=()=>new Date(NOW()).getHours()<Math.max(6,S.settings.dayStart||0);
// Mahlzeit nach Uhrzeit; wer gerade etwas eingetragen hat, bleibt für 45 Minuten bei derselben
function eMahl(){if(UI.em&&NOW()-UI.em.at<27e5)return UI.em.m;const h=new Date(NOW()).getHours();return h>=4&&h<11?'f':h>=11&&h<16?'m':h>=17&&h<23?'a':'s'}
const eTagName=d=>{const t=today();return d===t?'Heute':d===addDays(t,-1)?'Gestern':d===addDays(t,1)?'Morgen':fmtShort(d)};
// doppeltes Tippen: dieselbe Aktion zählt erst nach einer knappen Sekunde wieder
let eLetzt={k:'',t:0};const eDoppelt=k=>{const n=Date.now(),x=eLetzt.k===k&&n-eLetzt.t<900;if(!x)eLetzt={k,t:n};return x};
// wechselt die Seite unter dem Finger, darf der zweite Tipp dort nichts auslösen
const eRuhe=()=>{swallowUntil=Date.now()+350};
const ersetze=p=>{eRuhe();UI.page=p;render('push');window.scrollTo(0,0)},eZur=()=>{eRuhe();back()};
function eBis(t){eRuhe();while(UI.page&&UI.page.t!==t)UI.page=UI.stack.pop()||null;render('enter')}

/* --- eintragen, ändern, löschen --- */
const eTeilG=(f,s)=>{const x=f.st.find(x=>x[0]===s);return x?x[1]:null};
// Menge in einen Eintrag übersetzen: g/ml direkt, Stück × Gewicht, Anteil am Topf × Gesamtgewicht
function eEintrag(f,id,q,s){const e={n:f.n,r:id||'',v:f.v,c:f.c,u:f.u,q,s:null};
  if(s==='Topf'&&f.src==='rez'){if(f.w){e.q=q*f.w;e.s=[q,'Topf',f.w]}else{e.u='x';e.s=[q,'Topf',null]}}
  else if(s){const g=eTeilG(f,s);if(g){e.q=q*g;e.s=[q,s,g]}}
  return e}
const eAngabe=x=>x.s?[x.s[0],x.s[1]]:[x.q,''];
function eMerken(id,f,q,s){if(!id)return null;const alt=ERN.p[id]||null;eKeep(id,{...(eFood(id)||f),lu:Date.now(),la:[q,s||'',f.u]},700);return {id,alt}}
function eAdd(d,m,E,merk){const t=eNow(),id='e'+newId();eDayEnsure(d).e[id]=normEintrag({...E,m,t,a:E.a||t});touch(ekey(d));UI.em={m,at:NOW()};return {d,id,merk}}
function eWeg(L){const alt=L.map(({d,id,merk})=>{const D=eDayEnsure(d),x=D.e[id];D.e[id]={t:eNow(),x:1};touch(ekey(d));
    const f=merk&&eFood(merk.id),a=merk&&merk.alt;if(f){if(a&&!a.x)ERN.p[merk.id]=normFood({...f,lu:a.lu,la:a.la,t:eNow()});else ERN.p[merk.id]={t:eNow(),x:1};touch('ern')}return [d,id,x]});return alt}
const eZurueck=alt=>{for(const [d,id,x] of alt){eDayEnsure(d).e[id]={...x,t:eNow()};touch(ekey(d))}render()};
const eKurz=L=>{const s=eSum(L);return `${eKz(s)} kcal`};
function eGemeldet(L,d,m,txt){const X=L.map(a=>eDay(a.d).e[a.id]);toast(`${txt||(d===today()?MEALN[m]:eTagName(d)+', '+MEALN[m])}: ${eKurz(X)}`,()=>{eWeg(L);render()})}
function eKopie(L,d,m){return L.map(x=>eAdd(d,m,{...x,m,a:0}))}

/* --- Kopf: die Schale füllt sich mit dem Tag. Unten Protein, darüber Kohlenhydrate, oben Fett – nach Anteil an den Kalorien. --- */
const EMAC=[['p','Protein',N_P,4],['c','Kohlenhydrate',N_C,4],['f','Fett',N_F,9]];
const SCH={r:30,h:84,a:94}; // Rand, Tiefe, halbe Breite
// Höhe, bis zu der ein Anteil der Fläche die Schale füllt (sie ist unten schmaler)
function schY(p){p=Math.max(0,Math.min(1,p));let a=0,b=1;for(let i=0;i<24;i++){const t=(a+b)/2;if(1-2/Math.PI*(t*Math.sqrt(1-t*t)+Math.asin(t))>p)a=t;else b=t}return SCH.r+SCH.h*a}
let SCHV=null; // zuletzt gezeigter Stand, damit sie sich weiterfüllt
function schale(p,T,mini){const G=EMAC.map(([,,i,k])=>Math.max(0,T.s[i])*k),g=G.reduce((a,b)=>a+b,0),fl=Math.min(1,p),f=n=>n.toFixed(1),W=y=>`M-8 ${f(y)}${'q13.5 -3.6 27 0t27 0'.repeat(4)}V126H-8Z`;let cum=0,L='';
  if(fl>0){const Y=G.map(x=>{cum+=g?x/g:1/3;return schY(fl*cum)});for(let i=2;i>=0;i--)L+=`<path class="l${EMAC[i][0]}" d="${W(Y[i])}"/>`}
  const D=`M${100-SCH.a} ${SCH.r}A${SCH.a} ${SCH.h} 0 0 0 ${100+SCH.a} ${SCH.r}Z`,hp=p>1?Math.min(26,8+(p-1)*50):0,id=mini?'m':'';
  return `<svg class="schale${mini?' kl':''}" viewBox="0 0 200 128" aria-hidden="true"><defs><clipPath id="scl${id}"><path d="${D}"/></clipPath></defs>${hp?`<path class="lc" d="M34 ${SCH.r}Q100 ${f(SCH.r-hp*2)} 166 ${SCH.r}Z"/>`:''}<path class="g" d="${D}"/><g clip-path="url(#scl${id})"><g class="f" data-y="${f(schY(fl))}">${L}</g></g><path class="r" d="M4 ${SCH.r}h192M76 122h48"/></svg>`}
function schaleAnim(){const g=document.querySelector('.top .schale .f');if(!g){return}const y=+g.dataset.y,d=eTag(),v=SCHV&&SCHV.d===d?SCHV.y:SCH.r+SCH.h;SCHV={d,y};if(Math.abs(v-y)<.5||!g.animate||RM())return;
  g.animate([{transform:`translateY(${v-y}px)`},{transform:`translateY(${(y-v)*.05}px)`,offset:.7},{transform:'none'}],{duration:760,easing:'cubic-bezier(.3,.7,.2,1)'})}
// Anteil am Ziel; ohne Ziel zeigt die Schale nur die Zusammensetzung
const eFuell=(T,Z)=>!T.n||!(T.s[0]>0)?0:Z&&Z.k?T.s[0]/Z.k:.62;
function eKopf(d){const T=eSum(eList(d)),Z=eZiel(d),k=eGes(T,0),r=Z&&Z.k&&k!==null?Z.k-k:null,v=eBrand(d);
  return `<div class="ekopf">${schale(eFuell(T,Z),T)}<div class="ek"><b class="num">${eCa(T)?`<small>${eCa(T).trim()}</small> `:''}${fKc(k)}</b><span>${Z&&Z.k?`kcal von ${fKc(Z.k)}`:'kcal gegessen'}</span>${r!==null&&T.n?`<em>${Math.round(r)>0?`noch ${fKc(r)}`:Math.round(r)<0?`${fKc(-r)} darüber`:'genau am Ziel'}</em>`:''}${v?`<span class="ekv">${ICO.flame}<span>${fKc(v)} verbrannt</span></span>`:''}</div></div>
  <div class="emac">${EMAC.map(([c,n,i])=>{const z=Z&&Z[c],s=T.s[i],g=eGes(T,i);return `<div class="em-${c}"><span>${n}</span><b class="num">${g!==null&&T.unk[i]?'<i>≥</i>':''}${fG(g)}<small>${z?' / '+fG(z):''} g</small></b><i class="bar"><i style="width:${z?Math.min(100,s/z*100).toFixed(1):T.n&&g!==null?100:0}%"></i></i></div>`}).join('')}</div>`}

/* --- Reiter Essen --- */
function eZeile(d,x){const k=ePart(x,0);
  return swipeRow(`<button type="button" class="en" data-a="eedit" data-d="${d}" data-id="${esc(x.id)}"><span class="nx2"><b>${esc(x.n)}</b><small>${fMenge(x)}</small></span><span class="num kc">${x.c?'<i>ca.</i> ':''}${fKc(k)}</span></button>`,
    sa('sa-del','edel',`data-d="${d}" data-id="${esc(x.id)}"`,IC.del,'Löschen')+sa('sa-edit','eedit',`data-d="${d}" data-id="${esc(x.id)}"`,IC.edit,'Ändern'))}
const eNamen=L=>L.map(x=>x.n.split(',')[0]);
function vEssen(){const d=eTag(),t=today(),Z=ERN.z,all=eList(d),y=addDays(d,-1),fertig=eFertig(d),hand=eHand(d);
  let h=`<header class="top"><div class="head"><div><h1>Essen</h1><span class="sub">${eTagName(d)}${Math.abs(pdate(d)-pdate(t))<1.5*864e5?', '+fmtShort(d):''}${eTrain(d)?' · Training':''}</span></div><div class="acts">${d!==t?`<button type="button" class="txtbtn" data-a="etag" data-d="${t}">Heute</button>`:''}<button type="button" class="iconbtn" data-a="etag" data-d="${addDays(d,-1)}" aria-label="Tag davor">${ICO.left}</button><button type="button" class="iconbtn" data-a="etag" data-d="${addDays(d,1)}" aria-label="Tag danach">${ICO.right}</button></div></div>${eKopf(d)}</header>`;
  if(!Z)h+=`<div class="card glass stack ezf"><h2>Was sind deine Ziele?</h2><span class="hint">Kalorien, Protein, Kohlenhydrate und Fett am Tag. Sabrly schlägt nichts vor, die Zahlen kommen von dir. Du kannst jedes Feld leer lassen und alles später ändern.</span><div class="btns"><button type="button" class="btn pri" data-a="eziele">Ziele eintragen</button><button type="button" class="btn" data-a="eohne">Ohne Ziele</button></div></div>`;
  h+=`<div class="emeals">${wasserZeile(d)}`;
  for(const [m,n] of MEALS){const L=eList(d,m),G=L.length||d>t?[]:eList(y,m),s=eSum(L);
    h+=`<section class="list" style="--li:16px"><div class="mh"><button type="button" class="mt" data-a="${L.length?'emahl':'ein'}" data-m="${m}" aria-label="${n}${L.length?', kopieren oder als Rezept sichern':', eintragen'}"><h2>${n}</h2>${L.length?ICO.more:''}</button>${L.length?`<span class="num">${eKz(s)}<small> kcal</small></span>`:''}<button type="button" class="mini" data-a="ein" data-m="${m}" aria-label="Zu ${n} eintragen">${ICO.plus}</button></div>${L.map(x=>eZeile(d,x)).join('')}
      ${G.length?`<button type="button" class="en wie" data-a="egestern" data-m="${m}"><span class="nx2"><small>${d===t?'Wie gestern':'Wie am Tag davor'}</small><b>${esc(eNamen(G).join(', '))}</b></span><span class="num kc">${eKz(eSum(G))}</span>${ICO.plus}</button>`:''}</section>`}
  h+='</div>';
  if(all.length&&d<=t)h+=`<div class="list set flat"><div class="srow"><span class="sx">Tag fertig<small>${fertig?(hand?'Zählt für deinen Wochenschnitt':'Um 6 Uhr von selbst beendet'):hand?'Wieder offen, zählt nicht für den Schnitt':d===t?'Endet sonst morgen um 6 Uhr von selbst':'Endet um 6 Uhr von selbst'}</small></span>${swBtn(fertig,'efertig','Tag fertig eingetragen')}</div></div>`;
  h+=eWochenkarte(weekStart(d));
  return h+`<div class="eact"><button type="button" class="es" data-a="escan">${ICO.scan}Scannen</button><button type="button" class="ee" data-a="ein">${ICO.plus}Eintragen</button></div>`}
function eBalken(W,gross){const Zk=W.D.map(x=>{const z=eZiel(x.d);return z&&z.k||0}),max=Math.max(1,...Zk,...W.D.map(x=>x.sum.s[0]))*1.06,t=today();
  return `<div class="ebar${gross?' gross':''}">${W.D.map((x,i)=>{const k=x.sum.s[0],p=k/max*100,z=Zk[i]/max*100;return `<${gross?`button type="button" data-a="eoeffne" data-d="${x.d}"`:'div'} class="eb${x.ok?' ok':''}${x.d===t?' heute':''}" aria-label="${fmtShort(x.d)}: ${x.L.length?eKurz(x.L)+(x.ok?'':', noch nicht fertig'):'nichts eingetragen'}">${gross?`<span class="num">${x.L.length?fKc(eGes(x.sum,0)):''}</span>`:''}<i class="bz">${Zk[i]?`<i class="zi" style="bottom:${z.toFixed(1)}%"></i>`:''}${x.L.length?`<i class="fu" style="height:${Math.max(3,p).toFixed(1)}%"></i>`:''}</i><small>${DN[i]}</small>${gross&&W.D.some(x=>x.tr)?`<i class="tr">${x.tr?ICO.gym:''}</i>`:''}</${gross?'button':'div'}>`}).join('')}</div>`}
const eOca=(A,i)=>eGes(A,i)!==null&&A.unk[i]?'mind. ':''; // im Schnitt steht nur, ob etwas fehlt
function eWochenkarte(ws){const W=eWoche(ws);if(!W.D.some(x=>x.L.length)&&!ELOG['e-'+addDays(ws,-7).slice(0,7)])return '';
  return `<button type="button" class="card glass ewk press" data-a="ewoche" data-ws="${ws}"><span class="sec-h"><h2>${ws===weekStart(today())?'Diese Woche':'KW '+kw(ws)}</h2>${ICO.right}</span>${eBalken(W)}<span class="hint">${W.avg?`Im Schnitt ${eOca(W.avg,0)}<b class="num">${fKc(eGes(W.avg,0))}</b> kcal${eGes(W.avg,N_P)===null?'':` und ${eOca(W.avg,N_P)}<b class="num">${fG(W.avg.s[N_P])}</b> g Protein`} an ${W.F.length===1?'einem fertigen Tag':W.F.length+' fertigen Tagen'}`:'Der Schnitt erscheint, sobald ein Tag fertig ist.'}</span></button>`}
function pEWoche(){const P=UI.page,W=eWoche(P.ws),Z=ERN.z,zeile=(n,i,z)=>`<div class="srow"><span class="sx">${n}</span><span class="sv">${!W.avg?'–':eGes(W.avg,i)===null?'unbekannt':`${eOca(W.avg,i)}<b class="num">${i===0?fKc(W.avg.s[i]):fG(W.avg.s[i])}</b> ${i===0?'kcal':'g'}`}${z&&W.avg&&eGes(W.avg,i)!==null?`<small> von ${i===0?fKc(z):fG(z)}</small>`:''}</span></div>`,
    zz=c=>{if(!Z||!W.F.length)return null;const L=W.F.map(x=>eZiel(x.d)[c]).filter(Boolean);return L.length===W.F.length?L.reduce((a,b)=>a+b,0)/L.length:null},cmp=(n,k,A)=>`<div><span>${n}</span><b class="num">${fKc(eGes(A,0))}<small> kcal</small></b><em>${eGes(A,N_P)===null?'':`${eOca(A,N_P)}${fG(A.s[N_P])} g Protein, `}${k===1?'1 Tag':k+' Tage'}</em></div>`;
  return `${topbar('KW '+kw(P.ws),`<span class="row" style="gap:7px"><button type="button" class="hbtn" data-a="ewk" data-w="-7" aria-label="Woche davor">${ICO.left}</button><button type="button" class="hbtn" data-a="ewk" data-w="7" aria-label="Woche danach"${addDays(P.ws,7)>today()?' disabled':''}>${ICO.right}</button></span>`)}
  <div class="phero"><div class="kpi1"><b class="num">${W.avg?fKc(eGes(W.avg,0)):'–'}</b><span>${W.avg?`kcal im Schnitt, aus ${W.F.length===1?'einem fertigen Tag':W.F.length+' fertigen Tagen'}`:'noch kein fertiger Tag in dieser Woche'}</span></div></div>
  <div class="card glass">${eBalken(W,true)}<div class="eleg"><span><i class="q ok"></i>fertig</span><span><i class="q"></i>noch offen</span>${Z&&Z.k?'<span><i class="z"></i>Ziel</span>':''}${TR()?`<span>${ICO.gym}Training</span>`:''}</div></div>
  <section class="sec"><h2>Schnitt am Tag</h2><div class="list set flat">${zeile('Kalorien',0,zz('k'))}${EMAC.map(([c,n,i])=>zeile(n,i,zz(c))).join('')}${zeile('Ballaststoffe',N_B)}${zeile('Salz',N_N)}${W.w?`<div class="srow"><span class="sx">Wasser</span><span class="sv"><b class="num">${fL(W.w)}</b> l${eWEin().z?`<small> von ${fL(eWEin().z)}</small>`:''}</span></div>`:''}</div></section>
  ${TR()&&W.tr&&W.rest?`<section class="sec"><h2>Mit und ohne Training</h2><div class="card glass ecmp">${cmp('Trainingstage',W.ntr,W.tr)}${cmp('Andere Tage',W.F.length-W.ntr,W.rest)}</div></section>`:''}
  <span class="hint">Der Schnitt nimmt nur fertige Tage. Jeder Tag endet am nächsten Morgen um 6 Uhr von selbst.${TR()?' Verbrannte Kalorien aus dem Training rechnet Sabrly nicht dazu.':''}</span>`}

/* --- Zeile auf Heute --- */
function heuteEssen(d){if(!ernOn()||d>today())return '';const T=eSum(eList(d)),Z=eZiel(d);
  return `<section class="sec" id="h-essen"><div class="sec-h"><h2>Essen</h2><button type="button" class="link quiet" data-a="etag" data-d="${d}">Alles${ICO.right}</button></div><div class="hrow ehr"><div class="top-r"><button type="button" class="ehb" data-a="etag" data-d="${d}">${schale(eFuell(T,Z),T,1)}<span class="hname">${T.n?`${eKz(T)}${Z&&Z.k?' von '+fKc(Z.k):''} kcal`:'Noch nichts eingetragen'}<small>${T.n?eGes(T,N_P)===null?'Protein unbekannt':`${eGz(T,N_P)}${Z&&Z.p?' von '+fG(Z.p):''} g Protein`:Z&&Z.k?`Ziel ${fKc(Z.k)} kcal`:'Scannen oder suchen'}</small></span></button><button type="button" class="cbtn" data-a="escan" data-d="${d}" aria-label="Barcode scannen">${ICO.scan}</button><button type="button" class="mini" data-a="ein" data-d="${d}" aria-label="Essen eintragen">${ICO.plus}</button></div></div>${wasserHeute(d)}</section>`}

/* --- Eintragen: Suche, zuletzt, Favoriten, Rezepte, Mahlzeiten --- */
const eCtx=P=>({d:P.d,m:P.m,ziel:P.ziel});
// Nach Mitternacht fragt Sabrly immer nach dem Tag, sonst steht er klein daneben
function eTagWahl(P){if(P.ziel)return '';const k=eKal(),n=eNacht(),pill=t=>`<label class="pill etp">${t}${ICO.down}<input type="date" data-etag="1" value="${P.d}" aria-label="Tag wählen"></label>`;if(n){const L=[...new Set([addDays(k,-1),k,P.d])].sort();return `<div class="fgroup"><div class="row between"><span class="label">Nach Mitternacht: für welchen Tag?</span>${pill('Anderer')}</div><div class="seg">${L.map(d=>`<button type="button" class="${P.d===d?'on':''}" data-a="etagw" data-d="${d}" aria-pressed="${P.d===d}">${fmtShort(d)}</button>`).join('')}</div></div>`}
  return `<div class="row between"><span class="label">Tag</span>${pill(eTagName(P.d))}</div>`}
const eMahlWahl=P=>P.ziel?'':`<div class="seg emw">${MEALS.map(([m,n])=>`<button type="button" class="${P.m===m?'on':''}" data-a="emw" data-m="${m}" aria-pressed="${P.m===m}">${{f:'Früh',m:'Mittag',a:'Abend',s:'Snack'}[m]}</button>`).join('')}</div>`;
const eJe=(v,u)=>v[0]===null?'kcal unbekannt':`${fKc(v[0])} kcal ${u==='x'?'je Portion':'je 100 '+u}`;
function eFZeile(f){const la=f.la||null,E=la&&eEintrag(f,f.id,la[0],la[1]);
  return `<div class="ef"><button type="button" class="en" data-a="enimm" data-id="${esc(f.id)}"><span class="nx2"><b>${esc(f.n)}</b><small>${E?`${fMenge(E)}, ${f.c?'ca. ':''}${fKc(ePart(E,0))} kcal`:esc([f.br,eJe(f.v,f.src==='rez'&&!f.w?'x':f.u).replace('je Portion',f.src==='rez'?'im Topf':'je Portion')].filter(Boolean).join(' · '))}</small></span></button>${E?`<button type="button" class="mini" data-a="eplus" data-id="${esc(f.id)}" aria-label="${esc(f.n)}, ${fMenge(E)} eintragen">${ICO.plus}</button>`:`<span class="pf">${ICO.right}</span>`}</div>`}
// „roh 109 · gebraten 137 kcal je 100 g“
const eFasK=(Z,u)=>Z.map(z=>`${z.l}${/%$/.test(z.l)?':':''}\u00a0${fKc(z.v[0])}`).join(' · ')+`\u00a0kcal je\u00a0100\u00a0${u}`;
// Eine Zeile je Sorte. Roh und gekocht unterscheiden sich stark, darum stehen dort beide Werte; sonst zählt die einfache Fassung und daneben, wie viele es gibt
const eDZeile=({n,it,z})=>{const Z=it.zs,f=v=>fKc(v.v[0]),K=Z.slice(0,Math.min(it.k,3)),N=Z.length,wahl=!z&&K.length>1&&K[0].l&&K.map(x=>x.l).join('').length<34,
    W=Z.map(x=>x.v[0]).filter(x=>x!==null),a=Math.min(...W),b=Math.max(...W),kc=z||!Z[0].l||!W.length||b-a<=.1*a?f(z||Z[0]):`${fKc(a)}–${fKc(b)}`;
  return `<div class="ef"><button type="button" class="en" data-a="edb" data-id="${esc((z||Z[0]).id)}"${z?' data-z="1"':''}><span class="nx2"><b>${esc(n)}${it.g===2?' <em class="town">ca.</em>':''}</b><small>${it.g===2&&it.de?esc(it.de):wahl?esc(eFasK(K,it.u)):N>1&&!z?N+' Sorten':''}</small></span>${wahl?'':`<span class="num kc je">${kc}<small>je 100 ${it.u}</small></span>`}</button><span class="pf">${ICO.right}</span></div>`};
const EZEIG=8; // so viele Treffer stehen zuerst da
const eLeer=t=>`<span class="hint leer">${t}</span>`;
function eMahlzeiten(P){const out=[],seen=new Set();for(let i=1;i<=21&&out.length<14;i++){const d=addDays(P.d,-i);for(const [m,n] of MEALS){const L=eList(d,m);if(L.length<2)continue;const key=L.map(x=>x.n+x.q).sort().join('|');if(seen.has(key))continue;seen.add(key);
      out.push(`<div class="ef"><button type="button" class="en" data-a="emkop" data-d="${d}" data-m="${m}"><span class="nx2"><b>${esc(eNamen(L).join(', '))}</b><small>${eTagName(d)}, ${n} · ${eKurz(L)}</small></span></button><button type="button" class="mini" data-a="emkop" data-d="${d}" data-m="${m}" aria-label="Ganze Mahlzeit eintragen">${ICO.plus}</button></div>`)}}return out.join('')}
function eListe(P){const q=P.q.trim(),L=(A,t)=>A.length?`<div class="list" style="--li:16px">${A.join('')}</div>`:t;
  if(!q){const F=eFoods(),tab=P.tab;
    if(tab==='m')return L([eMahlzeiten(P)].filter(Boolean),eLeer('Hier stehen Mahlzeiten mit mehreren Lebensmitteln aus den letzten drei Wochen. Ein Tipp trägt sie komplett ein.'));
    const A=F.filter(f=>(tab==='z'?f.lu&&f.la:tab==='f'?f.fav:f.src==='rez')&&!(P.ziel&&f.src==='rez')).sort((a,b)=>tab==='z'?b.lu-a.lu:a.n.localeCompare(b.n,'de')).slice(0,tab==='z'?25:200).map(eFZeile);
    return (tab==='r'?`<button type="button" class="addrow glass press" data-a="erneu">${ICO.plus}Neues Rezept</button>`:'')+L(A,eLeer({z:'Hier steht bald, was du zuletzt gegessen hast. Dann reicht ein Tipp.',f:'Tippe bei einem Lebensmittel auf den Stern, dann steht es hier.',r:'Einmal kochen, zweimal essen: Zutaten eintragen, Topf wiegen, fertig.'}[tab]))}
  const num=q.replace(/\s/g,'');if(/^\d{6,14}$/.test(num))return eanOk(eanNorm(num))?`<button type="button" class="addrow glass press" data-a="ecode" data-c="${eanNorm(num)}">${ICO.scan}Barcode ${eanNorm(num)} nachschlagen</button>`:eLeer('Diese Barcode-Nummer stimmt noch nicht. Sie hat 8 oder 13 Ziffern.');
  const R=eSuche(q),O=P.off,E=R.own.filter(f=>!(P.ziel&&f.src==='rez')),ganz=P.ganz===q||E.length+R.db.length<=EZEIG+1,e=ganz?E.length:Math.max(5,EZEIG-R.db.length); // Eigenes und oft Gegessenes zuerst
  const A=[...E.slice(0,e).map(eFZeile),...R.db.map(eDZeile)];let h=L(ganz?A:A.slice(0,EZEIG),eLeer(EDB?'Nichts Passendes in der Liste.':P.edb==='err'?'Die Lebensmittelliste braucht einmal Internet.':'Die Lebensmittelliste lädt …'));
  if(!ganz)h+=`<button type="button" class="link quiet mid" data-a="eganz">Mehr anzeigen${ICO.down}</button>`;
  if(O&&O.q===q)h+=`<section class="sec"><h2>Fertigprodukte</h2>${O.st==='lädt'?eLeer('Sucht bei Open Food Facts …'):O.st==='ok'?L(O.L.map(x=>`<div class="ef"><button type="button" class="en" data-a="ecode" data-c="${x.code}"><span class="nx2"><b>${esc(x.n)}</b><small>${esc([x.br,x.k===null?'':fKc(x.k)+' kcal je 100 g'].filter(Boolean).join(' · '))}</small></span></button><span class="pf">${ICO.right}</span></div>`),eLeer('Kein Produkt mit diesem Namen gefunden.')):eLeer(OFFTXT[O.st]||OFFTXT.err)}</section>`;
  else h+=`<button type="button" class="addrow glass press" data-a="eoff">${ICO.box}Fertigprodukte mit „${esc(q)}“ suchen</button>`;
  return h+`<button type="button" class="addrow glass press" data-a="efrei">${ICO.pen}„${esc(q)}“ selbst eintragen</button>`}
const OFFTXT={offline:'Kein Internet. Sobald du wieder online bist, klappt die Suche.',busy:'Die Datenbank ist gerade ausgelastet. Versuch es in einer Minute nochmal.',err:'Die Datenbank antwortet nicht. Versuch es gleich nochmal.'};
function pEin(){const P=UI.page;if(!EDB&&P.edb!=='err')edbLoad().then(()=>{P.edb='ok';eListeNeu(P)},()=>{P.edb='err';eListeNeu(P)});
  return `${topbar(P.ziel?'Zutat':'Eintragen')}
  ${P.ziel?'':`<div class="stack" style="gap:12px">${eTagWahl(P)}${eMahlWahl(P)}</div>`}
  <div class="row esr" style="gap:9px"><input class="tinput" id="e-q" data-eq="1" value="${esc(P.q)}" placeholder="${P.ziel?'Zutat suchen, z. B. Zwiebel':'Suchen, z. B. Reis oder Lahmacun'}" aria-label="Lebensmittel suchen" autocomplete="off" autocorrect="off" enterkeyhint="search"><button type="button" class="iconbtn esb" data-a="escan" aria-label="Barcode scannen">${ICO.scan}</button></div>
  <div class="seg" id="e-tabs"${P.q.trim()?' hidden':''}>${[['z','Zuletzt'],['f','Favoriten'],...(P.ziel?[]:[['r','Rezepte'],['m','Mahlzeiten']])].map(([k,n])=>`<button type="button" class="${P.tab===k?'on':''}" data-a="etab" data-v="${k}" aria-pressed="${P.tab===k}">${n}</button>`).join('')}</div>
  <div class="stack" id="e-list" style="gap:14px">${eListe(P)}</div>
  ${P.ziel?'':`<div class="btns" id="e-frei"${P.q.trim()?' hidden':''}><button type="button" class="btn" data-a="efrei">Nur Kalorien</button><button type="button" class="btn" data-a="efneu">Neues Produkt</button></div>`}`}
function eListeNeu(P){if(UI.page!==P)return;const l=$('#e-list');if(!l)return;l.innerHTML=eListe(P);decorateHaptics(l);const q=!!P.q.trim();for(const i of ['#e-tabs','#e-frei']){const e=$(i);if(e)e.hidden=q}}

/* --- Produkt nachschlagen --- */
const eKonto=()=>USER?USER.uid:'';
async function eCode(code,C){const U=eKonto(),ctx=eCtx(C),id='b'+code,f=eFood(id),zu=p=>C.t==='escan'||C.t==='esuch'?ersetze(p):go(p);
  if(f){zu(eMenge(id,f,ctx));if(f.src==='off'&&!f.ok&&Date.now()-f.h>90*864e5)offGet(code).then(r=>{const n=eFood(id);if(r.st==='ok'&&eKonto()===U&&n&&!n.ok&&n.src==='off')eKeep(id,{...r.f,h:Date.now(),fav:n.fav,lu:n.lu,la:n.la},undefined,'auto')});return}
  const P={t:'esuch',code,...ctx,st:'lädt'};zu(P);const r=await offGet(code);
  if(eKonto()!==U)return;if(r.st==='ok'&&!eFood(id))eKeep(id,{...r.f,h:Date.now()},undefined,'auto'); // gemerkt, auch wenn die Seite schon verlassen ist
  if(UI.page!==P)return;if(r.st==='ok')ersetze({...eMenge(id,eFood(id),ctx),kj:r.kj});else{P.st=r.st;render()}}
function pESuch(){const P=UI.page,wa=/^2\d{12}$/.test(P.code),T={none:[wa?'Etikett von der Waage':'Dieses Produkt fehlt noch',wa?'Nummern mit einer 2 vorn vergibt der Laden selbst, oft für jede Packung neu. Such das Lebensmittel lieber nach Namen.':'Tipp die Werte einmal vom Etikett ab. Danach kennt Sabrly das Produkt.'],offline:['Kein Internet','Neue Produkte schlägt Sabrly online nach. Du kannst die Werte auch gleich vom Etikett abtippen.'],busy:['Die Datenbank ist ausgelastet','Warte kurz und versuch es nochmal.'],err:['Keine Antwort von der Datenbank','Versuch es gleich nochmal.']}[P.st];
  return `${topbar('Produkt')}<div class="card glass stack esk"><div class="strich${P.st==='lädt'?' an':''}" aria-hidden="true">${'<i></i>'.repeat(17)}</div><b class="num">${P.code}</b>${T?`<h2>${T[0]}</h2><span class="hint">${T[1]}</span>`:'<span class="hint" role="status">Schlägt das Produkt nach …</span>'}</div>
  ${T?`${P.st==='none'?'':`<button type="button" class="btn pri" data-a="ecode" data-c="${P.code}">Nochmal versuchen</button>`}${wa&&P.st==='none'?`<button type="button" class="btn pri" data-a="back">Nach Namen suchen</button>`:''}<button type="button" class="btn${P.st==='none'&&!wa?' pri':''}" data-a="efneu" data-c="${P.code}">Vom Etikett abtippen</button>`:''}`}

/* --- Menge --- */
// P.s = '' (g/ml), Name eines Stücks oder 'Topf'
function eMenge(id,f,ctx,o){const la=f.la,topf=f.src==='rez',p={t:'emenge',id,f,...ctx,q:'',s:''};
  if(la&&(!la[1]||la[1]==='Topf'||eTeilG(f,la[1]))){p.q=fIn(la[0]);p.s=la[1]}
  else if(topf){p.s='Topf';p.q='0,25'}
  else if(f.u==='x')p.q='1';else if(f.st.length){const s=f.st.find(x=>/normal|mittel|Portion|Stück/.test(x[0]))||f.st[0];p.s=s[0];p.q='1'}else p.q='100';
  return {...p,...o}}
const eMengeE=P=>{const q=eNum(P.q);return q>0&&!P.wahl?eEintrag(P.f,P.id,q,P.s):null};
const EQ=[50,100,150,200,250,300],EQS=[1,2,3,4,5,6],eZaehl=P=>P.s!=='Topf'&&(!!P.s||P.f.u==='x'),eU=P=>P.f.u==='x'?(P.f.src==='rez'?'':'Portionen'):P.f.u;
// Ein Lebensmittel in mehreren Fassungen: roh und gekocht wiegen verschieden viel, bei allem anderen ist es einfach eine Sorte. [Frage, Überschrift, Hinweis]
const eZart=zs=>zs.some(z=>/(^|, )(roh|trocken)$/.test(z.l))?['Roh gewogen oder schon zubereitet?','Gewogen','Beim Kochen und Braten ändert sich das Gewicht. Wähle, was auf deiner Waage lag.']:zs.every(z=>/^(gekocht|gebraten|gegrillt|gebacken|gedünstet|frittiert|Ofen|Backofen|Dose)\b/.test(z.l))?['Wie war es zubereitet?','Zubereitet','Wähle oben aus, wie es zubereitet war.']:['Welche Sorte war es?','Sorte','Wähle oben die Sorte aus.'];
// Fassungen auf der Mengenseite: zuerst nur die üblichen (und die gewählte), der Rest hinter „Alle Sorten“
const eZst=P=>{const x=EDB&&P.id?EDB.byId[P.id]:null;if(!x||x.it.zs.length<2)return null;const Z=x.it.zs,n=x.it.k>1?Math.min(x.it.k,8):6;return P.alle||Z.length<=n+1?Z:Z.filter((z,i)=>i<n||z.id===P.id)};
function eVorschau(P){const E=eMengeE(P);if(!E)return `<span class="hint">${P.wahl&&eZst(P)?eZart(eZst(P))[2]:'Gib eine Menge ein.'}</span>`;const v=i=>ePart(E,i),g=E.u!=='x'&&P.s?`<span class="hint">${nf0.format(E.q)} ${E.u}</span>`:'';
  return `<div class="evk"><b class="num">${E.c?'<small>ca.</small> ':''}${fKc(v(0))}<small> kcal</small></b>${g}</div><div class="evm">${EMAC.map(([c,n,i])=>`<div class="em-${c}"><b class="num">${fG(v(i))}<small>${v(i)===null?'':' g'}</small></b><span>${n}</span></div>`).join('')}</div>${P.mehr?`<div class="evl">${[N_Z,N_S,N_B,N_N].map(i=>`<div><span>${NNAME[i].replace('davon ','').replace(/^./,c=>c.toUpperCase())}</span><b>${fVal(v(i),i)}</b></div>`).join('')}</div>`:''}`}
function pEMenge(){const P=UI.page,f=P.f,x=EDB&&P.id?EDB.byId[P.id]:null,zs=eZst(P),U=[...(f.u==='x'?[]:[['',f.u==='ml'?'Milliliter':'Gramm']]),...f.st.map(s=>[s[0],`${s[0]} · ${nf0.format(s[1])} ${f.u}`]),...(f.src==='rez'?[['Topf','Anteil vom Topf']]:[])],
    W=f.src==='bls'||f.src==='tr'||f.src==='rez'?[]:eCheck(f.v,f.u,P.kj),luecke=f.src==='off'&&!f.ok&&[N_K,N_P,N_C,N_F].some(i=>f.v[i]===null),qs=P.s==='Topf'?BR.map(b=>[b[0],b[1]==='1'?'ganz':b[1]]):P.s||f.u==='x'?EQS.map(q=>[q,q]):EQ.map(q=>[q,q]),cur=eNum(P.q);
  return `${topbar(P.eid?'Ändern':P.ziel?'Zutat':'Menge',`<button type="button" class="txtbtn pri" data-a="esave">Sichern</button>`)}
  <div class="ehd"><div><h2>${esc(zs?x.it.n:f.n)}</h2><span class="muted">${esc([f.br,P.wahl?(zs.length<4?eFasK(zs,f.u):''):f.src==='rez'&&!f.w?'':eJe(f.v,f.u)].filter(Boolean).join(' · '))}</span></div>${P.id?`<button type="button" class="stern${(eFood(P.id)||f).fav?' on':''}" data-a="efav" aria-label="Favorit" aria-pressed="${!!(eFood(P.id)||f).fav}">${ICO.star}</button>`:''}</div>
  ${zs?`<div class="fgroup"><div class="eszk"><span class="label">${eZart(zs)[P.wahl?0:1]}</span>${zs.length<x.it.zs.length?`<button type="button" class="link" data-a="ezalle">Alle ${x.it.zs.length} zeigen</button>`:''}</div><div class="${zs.length<4&&zs.map(z=>z.l).join('').length<32?'seg':'qchips esort'}">${zs.map(z=>`<button type="button" class="${z.id===P.id&&!P.wahl?'on':''}" data-a="ezust" data-id="${esc(z.id)}" aria-pressed="${z.id===P.id&&!P.wahl}">${esc(z.l||'normal')}</button>`).join('')}</div></div>`:''}
  <div class="card glass eqk"><div class="eqi${eZaehl(P)?' stk':''}">${eZaehl(P)?`<button type="button" class="eqb" data-a="eqpm" data-v="-1" aria-label="Eins weniger">${ICO.minus}</button>`:''}<input class="num" id="em-q" data-emq="1" value="${esc(P.q)}" inputmode="decimal" aria-label="Menge" autocomplete="off" maxlength="7" enterkeyhint="done"><span>${P.s==='Topf'?'vom Topf':P.s?esc(P.s):eU(P)||'Portionen'}</span>${eZaehl(P)?`<button type="button" class="eqb" data-a="eqpm" data-v="1" aria-label="Eins mehr">${ICO.plus}</button>`:''}</div>
    ${U.length>1?`<div class="qchips">${U.map(([s,n])=>`<button type="button" class="${P.s===s?'on':''}" data-a="eeinh" data-s="${esc(s)}" aria-pressed="${P.s===s}">${esc(n)}</button>`).join('')}</div>`:''}
    <div class="eqs">${qs.map(([q,n])=>`<button type="button" class="num${cur!==null&&Math.abs(cur-q)<.004?' on':''}" data-a="eq" data-q="${q}">${n}</button>`).join('')}</div></div>
  <div class="card glass evs"><div id="em-v" aria-live="polite">${eVorschau(P)}</div><button type="button" class="link quiet" data-a="emehrw">${P.mehr?'Weniger':'Alle Werte'}${P.mehr?ICO.up:ICO.down}</button></div>
  ${W.length||luecke?`<div class="nudge ehin"><span style="color:var(--c)">${ICO.info}</span><span class="tx"><b>${W.length?'Schau kurz aufs Etikett':'Hier fehlen Angaben'}</b>${W.length?W.map(w=>EWARN[w]).join(' '):'Was fehlt, zählt als unbekannt und nicht als 0.'}</span></div>`:''}
  ${P.ziel?'':`<div class="stack" style="gap:12px">${eTagWahl(P)}${eMahlWahl(P)}</div>`}
  ${P.eid?`<button type="button" class="btn danger" data-a="edel" data-d="${P.d0}" data-id="${esc(P.eid)}">Löschen</button>`:''}
  ${f.src==='rez'?`<button type="button" class="link quiet mid" data-a="erez" data-id="${esc(P.id)}">${f.w?`Topf wiegt ${nf0.format(f.w)} g`:'Topf noch nicht gewogen'}, Rezept ändern</button>`:P.id?`<button type="button" class="link quiet mid" data-a="efood" data-id="${esc(P.id)}">Werte korrigieren</button>`:''}
  ${eQuelle(P.id,f)}${eFuss('esave',P)}`}
// Hauptknopf unten im schwarzen Sockel, bleibt beim Scrollen stehen
const eFuss=(a,P)=>`<div class="eact fuss"><button type="button" class="ee" data-a="${a}">${P.eid||P.ziel?ICO.check+'Sichern':ICO.plus+'Eintragen'}</button></div>`;
function eQuelle(id,f){const t=f.ok&&f.src!=='rez'?'Von dir geprüfte Werte':f.src==='off'&&/^b\d+$/.test(id)?`Werte: <a href="https://de.openfoodfacts.org/produkt/${id.slice(1)}" target="_blank" rel="noopener">Open Food Facts</a>`:f.src==='bls'?'Werte: Bundeslebensmittelschlüssel 4.0':f.src==='tr'?'Geschätzt aus üblichen Zutaten, mit etwas mehr Öl und Butter als im Rezept':'';return t?`<span class="hint mid">${t}</span>`:''}
// Zutat ins Rezept legen; P.rz = die Zutat, die gerade geändert wird
function eZutat(P,E){eBis('erez');const R=UI.page;if(!R)return;const z={n:E.n,r:E.r,q:E.q,u:E.u,v:E.v,s:E.s,c:E.c},i=P.rz?R.z.indexOf(P.rz):-1;if(i>=0)R.z[i]=z;else R.z.push(z);render()}
function eSichern(){const P=UI.page,E=eMengeE(P);if(!E){toast(P.wahl&&eZst(P)?eZart(eZst(P))[2]:'Gib eine Menge ein.');return}if(eDoppelt('save'))return;const q=eNum(P.q);
  if(P.ziel){if(P.id&&!P.rz)eMerken(P.id,P.f,q,P.s);eZutat(P,E);return}
  eRuhe();const D=P.eid&&eDay(P.d0),x=D&&D.e[P.eid];
  if(x&&!x.x){const alt=[[P.d0,P.eid,x]],neu={...x,...E,m:P.m,t:eNow()};
    if(P.d===P.d0){D.e[P.eid]=normEintrag(neu);touch(ekey(P.d0))}else{eWeg([{d:P.d0,id:P.eid}]);const n=eAdd(P.d,P.m,{...E,a:x.a});alt.neu=n}
    UI.ed=P.d===today()?null:P.d;UI.page=null;UI.stack=[];render('enter');toast('Geändert',()=>{if(alt.neu)eWeg([alt.neu]);eZurueck(alt)});return}
  const merk=eMerken(P.id,P.f,q,P.s),n=eAdd(P.d,P.m,E,merk);UI.tab='essen';UI.ed=P.d===today()?null:P.d;UI.page=null;UI.stack=[];render('enter');window.scrollTo(0,0);eGemeldet([n],P.d,P.m)}

/* --- Werte vom Etikett: neu anlegen oder korrigieren --- */
const eForm=(o,ctx)=>({t:'efood',n:'',br:'',u:'g',en:'kcal',v:Array(8).fill(''),p1:'',p2:'',...ctx,...o});
function eFormAus(id,f,ctx){const g=n=>fIn(eTeilG(f,n)),v=f.v.map(fIn);return eForm({id,n:f.n,br:f.br,u:f.u,v,p1:g('Portion'),p2:g('Stück'),rest:f.st.filter(s=>s[0]!=='Portion'&&s[0]!=='Stück'),off:f.src==='off'&&f.ok},ctx)}
const eFormV=P=>{const v=P.v.map(eNum);if(P.en==='kj'&&v[0]!==null)v[0]=Math.round(v[0]/KJ);return v};
function eFormW(P){const W=eCheck(eFormV(P),P.u);return W.length?`<div class="nudge ehin"><span style="color:var(--c)">${ICO.info}</span><span class="tx"><b>Stimmt das so?</b>${W.map(w=>EWARN[w]).join(' ')}</span></div>`:''}
function pEFood(){const P=UI.page,feld=(i,l)=>`<label class="srow${/davon/.test(NNAME[i])?' sub':''}" for="ef-${i}"><span class="sx">${l||NNAME[i]}</span><input class="tinput num" id="ef-${i}" data-efv="${i}" value="${esc(P.v[i])}" inputmode="decimal" placeholder="–" autocomplete="off" maxlength="7" enterkeyhint="next"><span class="eh">${i?'g':''}</span></label>`,ei=(k,n)=>`<label class="srow" for="ef-${k}"><span class="sx">${n}</span><input class="tinput num" id="ef-${k}" data-efp="${k}" value="${esc(P[k])}" inputmode="decimal" placeholder="–" autocomplete="off" maxlength="6" enterkeyhint="done"><span class="eh">${P.u}</span></label>`;
  return `${topbar(P.id?'Werte korrigieren':'Neues Produkt',`<button type="button" class="txtbtn pri" data-a="efsave">Sichern</button>`)}
  ${P.code?`<span class="hint mid">Barcode <b class="num">${P.code}</b></span>`:''}
  <div class="fgroup"><label class="label" for="ef-n">Name</label><input class="tinput" id="ef-n" data-eff="n" value="${esc(P.n)}" placeholder="z. B. Joghurt natur" maxlength="90" autocomplete="off" enterkeyhint="done"></div>
  <div class="fgroup"><label class="label" for="ef-br">Marke</label><input class="tinput" id="ef-br" data-eff="br" value="${esc(P.br)}" placeholder="Kann leer bleiben" maxlength="60" autocomplete="off" enterkeyhint="done"></div>
  <div class="fgroup"><span class="label">Die Werte gelten für</span><div class="seg">${[['g','100 g'],['ml','100 ml'],['x','1 Portion']].map(([u,n])=>`<button type="button" class="${P.u===u?'on':''}" data-a="efu" data-u="${u}" aria-pressed="${P.u===u}">${n}</button>`).join('')}</div></div>
  <div class="list set flat efl"><div class="srow"><label class="sx" for="ef-0">Energie</label><input class="tinput num" id="ef-0" data-efv="0" value="${esc(P.v[0])}" inputmode="decimal" placeholder="–" autocomplete="off" maxlength="7" enterkeyhint="next"><div class="seg klein">${['kcal','kj'].map(e=>`<button type="button" class="${P.en===e?'on':''}" data-a="efen" data-v="${e}" aria-pressed="${P.en===e}">${e==='kj'?'kJ':e}</button>`).join('')}</div></div>${LABEL.map(i=>feld(i)).join('')}</div>
  <div id="ef-w">${eFormW(P)}</div>
  <span class="hint">Reihenfolge wie auf dem Etikett. Was dort nicht steht, lässt du leer: Es zählt dann als unbekannt.</span>
  ${P.u==='x'?'':`<section class="sec"><h2>Gewicht</h2><div class="list set flat efl">${ei('p1','Eine Portion')}${ei('p2','Ein Stück')}</div></section>`}
  <button type="button" class="btn pri" data-a="efsave">Sichern</button>
  ${P.off?`<button type="button" class="btn" data-a="efoff">Wieder Werte aus Open Food Facts</button>`:''}
  ${P.id&&eFood(P.id)&&!P.id.startsWith('r')?`<button type="button" class="btn danger" data-a="efdel" data-id="${esc(P.id)}">${/^[bt][A-Za-z]/.test(P.id)?'Auf die Liste zurücksetzen':'Produkt vergessen'}</button>`:''}`}
// liegt darunter noch die Seite „Menge“ mit diesem Lebensmittel, bekommt sie die neuen Werte
function eNeuWert(id){const V=UI.stack[UI.stack.length-1],f=eFood(id);if(!V||V.t!=='emenge'||V.id!==id)return false;const u=V.f.u;V.f=f;V.kj=null;if(u!==f.u||(V.s&&V.s!=='Topf'&&!eTeilG(f,V.s))){V.s='';V.q=f.u==='x'?'1':'100'}return true}
function eFSichern(){const P=UI.page;P.n=P.n.trim();if(!P.n){toast('Gib dem Produkt einen Namen.');$('#ef-n')?.focus();return}if(eDoppelt('efs'))return;
  const id=P.id||(P.code?'b'+P.code:'u'+newId()),old=eFood(id)||(P.id&&edbFood(P.id))||{},st=[...(P.u==='x'?[]:[['Portion',eNum(P.p1)],['Stück',eNum(P.p2)]].filter(x=>x[1]>0)),...(P.u==='x'?[]:P.rest||[])];
  eKeep(id,{...old,n:P.n,br:P.br.trim(),u:P.u,v:eFormV(P),st,src:old.src||'own',ok:1,c:old.src==='tr'?1:0},undefined,'hand');const f=eFood(id);
  if(eNeuWert(id)){eZur();toast('Gemerkt. Gilt ab jetzt immer.');return}
  if(P.liste){eZur();toast('Gesichert');return}ersetze(eMenge(id,f,eCtx(P)))}

/* --- Nur Kalorien: Hochzeit, Einladung, Kantine --- */
function pEFrei(){const P=UI.page;return `${topbar(P.eid?'Ändern':P.ziel?'Zutat':'Nur Kalorien',`<button type="button" class="txtbtn pri" data-a="efrs">Sichern</button>`)}
  <div class="fgroup"><label class="label" for="er-n">Was war es?</label><input class="tinput" id="er-n" data-eff="n" value="${esc(P.n)}" placeholder="z. B. Hochzeit" maxlength="90" autocomplete="off" enterkeyhint="next"></div>
  <div class="card glass eqk"><div class="eqi"><input class="num" id="er-0" data-efv="0" value="${esc(P.v[0])}" inputmode="decimal" placeholder="0" aria-label="Kalorien" autocomplete="off" maxlength="5" enterkeyhint="done"><span>kcal</span></div></div>
  <div class="list set flat efl">${EMAC.map(([c,n,i])=>`<label class="srow" for="er-${i}"><span class="sx">${n}</span><input class="tinput num" id="er-${i}" data-efv="${i}" value="${esc(P.v[i])}" inputmode="decimal" placeholder="–" autocomplete="off" maxlength="5" enterkeyhint="done"><span class="eh">g</span></label>`).join('')}</div>
  <span class="hint">Grob geschätzt reicht. Der Eintrag steht dann mit „ca.“ da.</span>
  <div class="stack" style="gap:12px">${eTagWahl(P)}${eMahlWahl(P)}</div>
  ${P.eid?`<button type="button" class="btn danger" data-a="edel" data-d="${P.d0}" data-id="${esc(P.eid)}">Löschen</button>`:''}${eFuss('efrs',P)}`}
function eFreiS(){const P=UI.page,v=P.v.map(eNum);if(!(v[0]>=0)||v[0]===null){toast('Gib die Kalorien ein.');$('#er-0')?.focus();return}if(eDoppelt('frei'))return;eRuhe();
  const x=P.eid&&eDay(P.d0)?.e[P.eid],alt=x&&!x.x?x:null,E={n:P.n.trim()||'Ohne Namen',r:'',q:1,u:'x',v,s:null,c:1};let n;if(P.ziel){eZutat(P,E);return}
  if(alt&&P.d===P.d0){eDay(P.d0).e[P.eid]=normEintrag({...alt,...E,m:P.m,t:eNow()});touch(ekey(P.d0))}else{if(alt)eWeg([{d:P.d0,id:P.eid}]);n=eAdd(P.d,P.m,E)}
  UI.tab='essen';UI.ed=P.d===today()?null:P.d;UI.page=null;UI.stack=[];render('enter');window.scrollTo(0,0);if(alt)toast('Geändert',()=>{if(n)eWeg([n]);eZurueck([[P.d0,P.eid,alt]])});else eGemeldet([n],P.d,P.m)}

/* --- Rezept --- */
function pERez(){const P=UI.page,S8=eSum(P.z),w=eNum(P.w),roh=rezRoh(P.z),v=rezVals(P.z,w);
  return `${topbar(P.id?'Rezept':'Neues Rezept',`<button type="button" class="txtbtn pri" data-a="ersave">Sichern</button>`)}
  <input class="tinput" id="rz-n" data-eff="n" value="${esc(P.n)}" placeholder="Name, z. B. Mercimek von Anne" aria-label="Name des Rezepts" maxlength="90" autocomplete="off" enterkeyhint="done" style="min-height:56px;font-size:18px;font-weight:600">
  <section class="sec"><div class="sec-h"><h2>Zutaten</h2>${P.z.length?`<span class="pill">${nf0.format(roh)} g</span>`:''}</div><div class="list" style="--li:16px">${P.z.map((z,i)=>swipeRow(`<button type="button" class="en" data-a="erz" data-i="${i}"><span class="nx2"><b>${esc(z.n)}</b><small>${fMenge(z)}</small></span><span class="num kc">${fKc(ePart(z,0))}</span></button>`,sa('sa-del','erzdel',`data-i="${i}"`,IC.del,'Löschen'))).join('')}<button type="button" class="en add" data-a="erzadd">${ICO.plus}Zutat hinzufügen</button></div></section>
  <section class="sec"><h2>Fertig gekocht</h2><div class="list set flat efl"><label class="srow" for="rz-w"><span class="sx">Gewicht im Topf<small>Ohne den leeren Topf</small></span><input class="tinput num" id="rz-w" data-eff="w" value="${esc(P.w)}" inputmode="decimal" placeholder="–" autocomplete="off" maxlength="6" enterkeyhint="done"><span class="eh">g</span></label></div>
    <span class="hint">Beim Kochen geht Wasser verloren oder kommt dazu. Mit dem Gewicht am Ende stimmt jede Portion, auch am nächsten Tag. Ohne Waage bleibt das Feld leer, dann trägst du einen Anteil ein, zum Beispiel ein Viertel vom Topf.</span></section>
  ${P.z.length?`<div class="card glass evs" id="rz-v">${eRezV(P)}</div>`:''}
  <button type="button" class="btn pri" data-a="ersave" data-weiter="1">Sichern und eintragen</button>
  ${P.id?`<button type="button" class="btn danger" data-a="erdel" data-id="${esc(P.id)}">Rezept löschen</button>`:''}`}
function eRezV(P){const T=eSum(P.z),w=eNum(P.w),v=rezVals(P.z,w);return `<div class="evk"><b class="num">${T.unk[0]?'':eCa(T)}${fKc(w?v[0]:T.unk[0]?null:T.s[0])}<small> kcal</small></b><span class="hint">${w?'je 100 g gekocht':'im ganzen Topf'}</span></div><div class="evm">${EMAC.map(([c,n,i])=>`<div class="em-${c}"><b class="num">${fG(w?v[i]:T.unk[i]?null:T.s[i])}<small> g</small></b><span>${n}</span></div>`).join('')}</div>${w?`<span class="hint">Ganzer Topf: ${eKz(T)} kcal, roh ${nf0.format(rezRoh(P.z))} g, gekocht ${nf0.format(w)} g</span>`:''}`}
function eRSichern(weiter){const P=UI.page,n=P.n.trim();if(!n){toast('Gib dem Rezept einen Namen.');$('#rz-n')?.focus();return}if(!P.z.length){toast('Füge zuerst eine Zutat hinzu.');return}if(eDoppelt('ers'))return;
  const w=eNum(P.w)||null,id=P.id||'r'+newId(),old=eFood(id)||{},neu=!P.id;P.id=id;
  eKeep(id,{...old,n,src:'rez',u:w?'g':'x',v:rezVals(P.z,w),z:P.z,w,ok:1,c:P.z.some(z=>z.c)?1:0,st:[]},undefined,'hand');const f=eFood(id),V=UI.stack[UI.stack.length-1];
  if(V&&V.t==='emenge'&&V.id===id){Object.assign(V,eMenge(id,f,eCtx(V)),{q:f.w||V.s==='Topf'?V.q:'0,25',s:f.w?V.s:'Topf',eid:V.eid,d0:V.d0,rz:V.rz});eZur();return}
  if(weiter){const c={d:P.d||eTag(),m:P.m||eMahl()};ersetze(eMenge(id,f,c));return}eZur();toast(neu?'Rezept gesichert':'Rezept geändert')}

/* --- Ziele --- */
function pEZiele(){const P=UI.page,F=[['k','Kalorien','kcal'],['p','Protein','g'],['c','Kohlenhydrate','g'],['f','Fett','g']],satz=(o,k0)=>`<div class="list set flat efl">${F.map(([k,n,u])=>`<label class="srow" for="z-${k0}${k}"><span class="sx">${n}</span><input class="tinput num" id="z-${k0}${k}" data-ez="${k0}" data-k="${k}" value="${esc(o[k])}" inputmode="decimal" placeholder="–" autocomplete="off" maxlength="6" enterkeyhint="done"><span class="eh">${u}</span></label>`).join('')}</div><span class="hint" id="zs-${k0}">${eZSumme(o)}</span>`;
  return `${topbar('Ziele',`<button type="button" class="txtbtn pri" data-a="ezsave">Sichern</button>`)}
  <section class="sec">${P.tr?'<h2>An normalen Tagen</h2>':''}${satz(P.a,'a')}</section>
  ${TR()?`<div class="list set flat"><div class="srow"><span class="sx">Eigene Ziele an Trainingstagen<small>Laut deinem Trainingsplan oder sobald du trainiert hast</small></span>${swBtn(!!P.tr,'eztr','Eigene Ziele an Trainingstagen')}</div></div>`:''}
  ${P.tr?`<section class="sec"><h2>An Trainingstagen</h2>${satz(P.tr,'t')}</section>`:''}
  <span class="hint">Leere Felder zeigen nur, was du gegessen hast. Verbrannte Kalorien rechnet Sabrly nie dazu.</span>
  <button type="button" class="btn pri" data-a="ezsave">Sichern</button>`}
function eZSumme(o){const [k,p,c,f]=['k','p','c','f'].map(x=>eNum(o[x]));if(p===null||c===null||f===null)return '';const s=4*p+4*c+9*f;return `Protein, Kohlenhydrate und Fett ergeben zusammen ${fKc(s)} kcal${k?Math.abs(s-k)<=k*.03?', das passt.':s>k?`, ${fKc(s-k)} mehr als dein Ziel.`:`, ${fKc(k-s)} weniger als dein Ziel.`:'.'}`}
const eZForm=()=>{const z=ERN.z,g=o=>Object.fromEntries(['k','p','c','f'].map(k=>[k,o?fIn(o[k]):'']));return {t:'eziele',a:g(z),tr:z&&z.tr?g(z.tr):null}};

/* --- Einstellungen, eigene Lebensmittel, Export --- */
function pSEssen(){const on=ernOn(),Z=ERN.z,n=eFoods().filter(f=>f.src==='own'||f.src==='rez'||f.ok).length,dn=Object.values(ELOG).reduce((a,m)=>a+Object.values(m.days).filter(d=>[...Object.values(d.e),...Object.values(d.w||{})].some(x=>!x.x)).length,0);
  return `${topbar('Ernährung')}
  <div class="list set flat"><div class="srow"><span class="sx">Ernährung<small>${on?'Eigener Reiter „Essen“ und eine Zeile auf Heute':'Essen eintragen, Barcodes scannen, Nährwerte sehen'}</small></span>${swBtn(on,'eon','Ernährung')}</div></div>
  ${on?`<div class="list set">${srow('flag','var(--i-o)','Ziele',Z&&Z.k?fKc(Z.k)+' kcal':'Keine','data-a="eziele"')}${srow('glas','var(--i-b)','Wasser',!wasserOn()?'Aus':eWEin().z?fL(eWEin().z)+' l':'Ohne Ziel','data-a="wasset"')}${srow('book','var(--i-y)','Eigene Lebensmittel und Rezepte',n||'','data-a="spage" data-v="emeine"')}</div>`:''}
  ${dn?`<div class="list set">${srow('box','var(--i-n)','Als CSV exportieren',dn===1?'1 Tag':dn+' Tage','data-a="ecsv"','Alle Einträge für Excel oder Numbers')}</div>`:''}
  ${on||dn?`<section class="sec"><h2>Woher die Werte kommen</h2><div class="card glass stack"><span class="hint"><b>Fertigprodukte:</b> <a href="https://de.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, eine freie Datenbank von Freiwilligen (<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a>). Beim Scannen geht nur die Nummer dorthin, nie, wer du bist oder was du isst.</span><span class="hint"><b>Obst, Fleisch, Reis und Co.:</b> Max Rubner-Institut (2025), Bundeslebensmittelschlüssel 4.0, <a href="https://doi.org/10.25826/Data20251217-134202-0" target="_blank" rel="noopener">DOI</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener">CC BY 4.0</a>, gerundet.</span><span class="hint"><b>Türkische Gerichte:</b> von Sabrly aus üblichen Rezepten gerechnet, mit einem Viertel mehr Öl und Butter. Darum steht „ca.“ davor.</span></div></section>`:''}`}
function pEMeine(){const F=eFoods().filter(f=>f.src==='own'||f.src==='rez'||f.ok).sort((a,b)=>a.n.localeCompare(b.n,'de')),G=[['Rezepte',F.filter(f=>f.src==='rez')],['Lebensmittel',F.filter(f=>f.src!=='rez')]];
  return `${topbar('Eigene Lebensmittel')}<div class="btns"><button type="button" class="btn" data-a="erneu">${ICO.plus}Rezept</button><button type="button" class="btn" data-a="efneu" data-liste="1">${ICO.plus}Produkt</button></div>
  ${G.map(([n,L])=>L.length?`<section class="sec"><h2>${n}</h2><div class="list" style="--li:16px">${L.map(f=>`<div class="ef"><button type="button" class="en" data-a="${f.src==='rez'?'erez':'efood'}" data-id="${esc(f.id)}" data-liste="1"><span class="nx2"><b>${esc(f.n)}</b><small>${esc([f.br,eJe(f.v,f.u).replace('je Portion',f.src==='rez'?'im Topf':'je Portion')].filter(Boolean).join(' · '))}</small></span></button><span class="pf">${ICO.right}</span></div>`).join('')}</div></section>`:'').join('')||`<div class="card glass empty">${ICO.bowl}<span class="muted">Hier stehen deine Rezepte und alles, was du selbst angelegt oder korrigiert hast.</span></div>`}`}
async function eExport(){const n=`sabrly-ernaehrung-${eKal()}.csv`,b=new Blob([eCsv()],{type:'text/csv;charset=utf-8'});let f=null;try{f=new File([b],n,{type:'text/csv'})}catch(e){}
  if(f&&navigator.canShare&&navigator.canShare({files:[f]})&&/iPhone|iPad|Android|Macintosh/.test(navigator.userAgent)&&'ontouchend' in document){try{await navigator.share({files:[f]});return}catch(e){if(e&&e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
// Backup einspielen: der Stand aus dem Backup gilt, was es dort nicht gibt, ist danach auch hier weg
function ernImport(b){if(!b||typeof b!=='object'||(!b.p&&!b.l))return;const P=normErn(b.p),L=normLog(b.l),neu=(a,n)=>{const o={};for(const k of Object.keys(a))if(!n[k])o[k]={t:eNow(),x:1};for(const [k,x] of Object.entries(n)){const t=eNow();o[k]=x.tv===undefined?{...x,t}:{...x,t,tv:t}}return o};
  ERN={on:P.on?Math.sign(P.on)*eNow():ERN.on,z:P.z?{...P.z,t:eNow()}:ERN.z,g:P.g?{...P.g,t:eNow()}:ERN.g,p:neu(ERN.p,P.p)};touch('ern');
  for(const k of new Set([...Object.keys(ELOG),...Object.keys(L)])){const A=(ELOG[k]||{days:{}}).days,N=(L[k]||{days:{}}).days,days={};for(const d of new Set([...Object.keys(A),...Object.keys(N)]))days[d]={ok:N[d]?.ok||A[d]?.ok?(eHand(d,N[d]?.ok||0)||(eVorbei(d)?1:-1))*eNow():0,e:neu(A[d]?.e||{},N[d]?.e||{}),w:neu(A[d]?.w||{},N[d]?.w||{})};ELOG[k]={days};touch(k)}}

/* --- Mahlzeit: kopieren oder als Rezept sichern --- */
function eMahlBlatt(d,m){const L=eList(d,m),t=today(),k=eKal();if(!L.length)return;const T=[...new Set([t,addDays(t,1),k])].filter(x=>x!==d).sort();
  sheet(`<h3>${MEALN[m]}</h3><span class="hint">${esc(eNamen(L).join(', '))} · ${eKurz(L)}</span>${T.map(x=>`<button type="button" class="btn" data-a="emnach" data-d="${d}" data-m="${m}" data-z="${x}">${ICO.copy}Nach ${eTagName(x).replace(/^[HMG]/,c=>c.toLowerCase())} kopieren</button>`).join('')}
  <label class="btn etd">${ICO.cal}Auf einen anderen Tag kopieren<input type="date" data-emnach="1" data-d="${d}" data-m="${m}" value="${t}" aria-label="Tag wählen"></label>
  ${L.length>1?`<button type="button" class="btn" data-a="emrez" data-d="${d}" data-m="${m}">${ICO.book}Als Rezept sichern</button>`:''}`)}
function eNach(d,m,z){const L=eList(d,m);if(!L.length||eDoppelt('nach'+z))return;const N=eKopie(L,z,m);sheet('');UI.ed=z===today()?null:z;render('enter');eGemeldet(N,z,m)}

Object.assign(PAGES,{ein:pEin,escan:pEScan,esuch:pESuch,emenge:pEMenge,efood:pEFood,efrei:pEFrei,erez:pERez,ewoche:pEWoche,eziele:pEZiele,emeine:pEMeine,sessen:pSEssen});
const eStart=el=>({d:el.dataset.d||(UI.tab==='essen'?eTag():curSel()>today()?today():curSel()),m:el.dataset.m||eMahl()});
const eHier=el=>{const P=UI.page;return P&&(P.t==='ein'||P.t==='erez')?eCtx(P):eStart(el)};
// Beim Antippen eines Eintrags kommen seine eigenen, gespeicherten Werte, nicht die heutigen des Produkts
function eEdit(d,id){const x=eDay(d)?.e[id];if(!x||x.x)return;const o={eid:id,d0:d,d,m:x.m};if(!x.r&&x.u==='x'&&!x.s){go(eFreiP({...o,n:x.n,v:x.v.map(fIn)}));return}
  go({t:'emenge',id:x.r,...eAus(x),...o})}
// Lebensmittel, wie es im Eintrag steht: seine Werte, sein Stückgewicht, sein Topf
function eAus(x){const b=eAny(x.r),[q,s]=eAngabe(x),f=normFood({...(b||{}),n:x.n,v:x.v,u:x.u,c:x.c,src:b?b.src:s==='Topf'?'rez':'own',st:b?b.st:[]});
  if(s==='Topf'){f.w=x.s[2];f.src='rez'}else if(s)f.st=[[s,x.s[2]],...f.st.filter(y=>y[0]!==s)];return {f,q:fIn(q),s}}
const eFreiP=o=>({t:'efrei',n:'',v:Array(8).fill(''),...o});
Object.assign(ACT,{
  etag:el=>{const d=el.dataset.d,w=UI.tab!=='essen'||UI.page;UI.tab='essen';UI.page=null;UI.stack=[];const v=eTag();UI.ed=d===today()?null:d;render(w?'enter':null);if(w)window.scrollTo(0,0);else if(v!==d)slideIn(d>v?1:-1)},
  eoeffne:el=>ACT.etag(el),
  ein:el=>go({t:'ein',...eStart(el),q:'',tab:'z'}),
  etab:el=>{UI.page.tab=el.dataset.v;render()},emw:el=>{const P=UI.page;P.m=el.dataset.m;UI.em={m:P.m,at:NOW()};render()},etagw:el=>{UI.page.d=el.dataset.d;render()},
  escan:el=>{go({t:'escan',...eHier(el),nr:'',st:''});scStart()},
  ecode:el=>{const P=UI.page;eCode(el.dataset.c,P)},
  eoff:async()=>{const P=UI.page,q=P.q.trim();if(P.off&&P.off.q===q&&P.off.st==='lädt')return;P.off={q,st:'lädt'};eListeNeu(P);const r=await offSuche(q);if(P.off&&P.off.q===q){P.off={q,...r};eListeNeu(P)}},
  enimm:el=>{const id=el.dataset.id,f=eAny(id);if(f)go(eMenge(id,f,eCtx(UI.page)))},
  eganz:()=>{const P=UI.page;P.ganz=P.q.trim();eListeNeu(P)},ezalle:()=>{UI.page.alle=1;render()},
  edb:el=>{const id=el.dataset.id,x=EDB.byId[id];if(!x)return;if(el.dataset.z){go(eMenge(id,eAny(id),eCtx(UI.page)));return} // eine bestimmte Fassung gesucht
    const zu=x.it.zs.map(z=>[z.id,eFood(z.id)]).filter(z=>z[1]&&z[1].lu).sort((a,b)=>b[1].lu-a[1].lu)[0]; // zuletzt benutzter Zustand (roh/gekocht) zuerst
    const i=zu?zu[0]:id,K=x.it.zs.slice(0,x.it.k).map(z=>z.v[0]);go(eMenge(i,eAny(i),eCtx(UI.page),{wahl:!zu&&K.length>1&&!!x.it.zs[0].l&&Math.max(...K)>1.25*Math.min(...K)}))},
  eplus:el=>{const P=UI.page,id=el.dataset.id,f=eAny(id);if(!f||!f.la||eDoppelt('p'+id))return;const [q,s]=f.la,E=eEintrag(f,id,q,s);
    if(P.ziel){eZutat(P,E);return}
    const n=eAdd(P.d,P.m,E,eMerken(id,f,q,s));el.classList.add('ja');el.innerHTML=ICO.check;setTimeout(()=>{if(el.isConnected){el.classList.remove('ja');el.innerHTML=ICO.plus}},1300);eGemeldet([n],P.d,P.m)},
  emkop:el=>{const P=UI.page,L=eList(el.dataset.d,el.dataset.m);if(!L.length||eDoppelt('mk'))return;eRuhe();const N=eKopie(L,P.d,P.m);UI.tab='essen';UI.ed=P.d===today()?null:P.d;UI.page=null;UI.stack=[];render('enter');window.scrollTo(0,0);eGemeldet(N,P.d,P.m)},
  egestern:el=>{const d=eTag(),m=el.dataset.m,L=eList(addDays(d,-1),m);if(!L.length||eDoppelt('g'+m))return;const N=eKopie(L,d,m);render();schaleAnim();eGemeldet(N,d,m)},
  emahl:el=>eMahlBlatt(eTag(),el.dataset.m),emnach:el=>eNach(el.dataset.d,el.dataset.m,el.dataset.z),
  emrez:el=>{const L=eList(el.dataset.d,el.dataset.m);sheet('');go({t:'erez',n:'',w:'',z:L.map(x=>({n:x.n,r:x.r,q:x.q,u:x.u,v:x.v,s:x.s,c:x.c})),d:eTag(),m:el.dataset.m})},
  eedit:el=>eEdit(el.dataset.d,el.dataset.id),
  edel:el=>{const {d,id}=el.dataset;if(eDoppelt('d'+id))return;const x=eDay(d)?.e[id];if(!x||x.x)return;const alt=eWeg([{d,id}]);if(UI.page){UI.page=null;UI.stack=[];render('enter')}else render();toast(`${x.n} gelöscht`,()=>eZurueck(alt))},
  efertig:()=>{const d=eTag(),D=eDayEnsure(d);D.ok=(eFertig(d)?-1:1)*eNow();touch(ekey(d));render()},
  eq:el=>{const P=UI.page;P.q=fIn(+el.dataset.q);render()},
  // Stück für Stück, ohne Obergrenze; unter einem ganzen liegt das halbe
  eqpm:el=>{const P=UI.page,q=eNum(P.q)||0;P.q=fIn(+el.dataset.v>0?(q<1?1:Math.min(q+1,999)):q>1?Math.max(q-1,.5):.5);render()},
  eeinh:el=>{const P=UI.page,s=el.dataset.s;if(P.s===s)return;const E=eMengeE(P);const stk=eZaehl(P)&&eNum(P.q)>0;P.s=s;P.q=s==='Topf'?'0,25':s?(stk?P.q:'1'):E&&E.u!=='x'?fIn(Math.round(E.q)):'100';render()},
  ezust:el=>{const P=UI.page,f=eAny(el.dataset.id);if(!f)return;P.id=el.dataset.id;P.f=f;P.wahl=false;if(P.s&&!eTeilG(f,P.s)){P.s='';P.q='100'}render()},
  emehrw:()=>{UI.page.mehr=!UI.page.mehr;render()},
  efav:()=>{const P=UI.page,f=eAny(P.id)||P.f,an=!f.fav;eKeep(P.id,{...f,fav:an?1:0});if(!P.eid&&!P.rz)P.f=eFood(P.id);render();toast(an?'Zu den Favoriten':'Kein Favorit mehr')},
  esave:()=>eSichern(),
  efood:el=>{const id=el.dataset.id,P=UI.page,f=eAny(id)||(P&&P.t==='emenge'&&P.id===id&&P.f);if(f)go(eFormAus(id,f,{...eCtx(UI.page),liste:!!el.dataset.liste}))},
  efneu:el=>{const P=UI.page,p=eForm({code:el.dataset.c||'',n:P&&P.t==='ein'?P.q.trim():''},{...eCtx(P||{}),liste:!!el.dataset.liste});if(P&&P.t==='esuch')ersetze(p);else go(p)},
  efu:el=>{UI.page.u=el.dataset.u;render()},efen:el=>{const P=UI.page,x=eNum(P.v[0]);if(P.en===el.dataset.v)return;const nur=P.en==='kcal'&&eCheck(eFormV(P),P.u).includes('kj');P.en=el.dataset.v;if(x!==null&&!nur)P.v[0]=String(Math.round(P.en==='kj'?x*KJ:x/KJ));render()},
  efsave:()=>eFSichern(),
  efoff:async el=>{const P=UI.page,id=P.id;if(P.holt)return;P.holt=true;const T=el.textContent;el.textContent='Holt die Werte …';el.disabled=true;const r=await offGet(id.slice(1));P.holt=false;
    if(UI.page!==P)return; // inzwischen gesichert oder verlassen: nichts mehr ändern
    if(r.st!=='ok'){if(el.isConnected){el.textContent=T;el.disabled=false}toast(OFFTXT[r.st]||'Das Produkt ist dort nicht mehr zu finden.');return}
    const o=eFood(id)||{};eKeep(id,{...r.f,h:Date.now(),fav:o.fav,lu:o.lu,la:o.la},undefined,'hand');eNeuWert(id);eZur();toast('Werte aus Open Food Facts')},
  efdel:el=>{const id=el.dataset.id,f=eFood(id);if(!f)return;ERN.p[id]={t:eNow(),x:1};touch('ern');UI.stack=UI.stack.filter(p=>p.id!==id);back();toast(`${f.n} entfernt`,()=>{ERN.p[id]={...f,t:eNow()};touch('ern');render()})},
  efrei:()=>{const P=UI.page;go(eFreiP({...eCtx(P),n:P.q?P.q.trim():''}))},efrs:()=>eFreiS(),
  erneu:()=>{const P=UI.page;go({t:'erez',n:'',w:'',z:[],d:P&&P.d,m:P&&P.m})},
  erez:el=>{const f=eFood(el.dataset.id),P=UI.page;if(!f)return;go({t:'erez',id:el.dataset.id,n:f.n,w:fIn(f.w),z:clone(f.z||[]),d:P&&P.d,m:P&&P.m})},
  erzadd:()=>go({t:'ein',ziel:'rez',q:'',tab:'z'}),
  erz:el=>{const z=UI.page.z[+el.dataset.i];if(!z)return;go(!z.r&&z.u==='x'&&!z.s?eFreiP({n:z.n,v:z.v.map(fIn),ziel:'rez',rz:z}):{t:'emenge',id:z.r,...eAus(z),ziel:'rez',rz:z})},
  erzdel:el=>{const P=UI.page,i=+el.dataset.i,[z]=P.z.splice(i,1);render();toast(`${z.n} entfernt`,()=>{P.z.splice(i,0,z);render()})},
  ersave:el=>eRSichern(!!el.dataset.weiter),
  erdel:el=>{const id=el.dataset.id,f=eFood(id);if(!f)return;ERN.p[id]={t:eNow(),x:1};touch('ern');UI.stack=UI.stack.filter(p=>p.id!==id);back();toast(`${f.n} gelöscht`,()=>{ERN.p[id]={...f,t:eNow()};touch('ern');render()})},
  ewoche:el=>go({t:'ewoche',ws:el.dataset.ws}),ewk:el=>{UI.page.ws=addDays(UI.page.ws,+el.dataset.w);render()},
  eziele:()=>go(eZForm()),eohne:()=>{ERN.z={t:eNow(),k:null,p:null,c:null,f:null,tr:null};touch('ern');render();toast('Ziele findest du später in den Einstellungen.')},
  eztr:()=>{const P=UI.page;P.tr=P.tr?null:{...P.a};render()},
  ezsave:()=>{const P=UI.page;ERN.z=normZiele({t:eNow(),...P.a,tr:P.tr});touch('ern');eZur();toast('Ziele gesichert')},
  ecsv:()=>eExport(),
  eon:()=>{if(!ERN.on)ernSichern();ERN.on=(ernOn()?-1:1)*eNow();touch('ern',200);if(ernOn())eVorladen();else if(UI.tab==='essen')UI.tab='heute';render();toast(ernOn()?'Ernährung ist an. Unten findest du „Essen“.':'Ernährung ist aus. Deine Einträge bleiben gespeichert.')}});
for(const a of ['eplus','esave','efrs','efertig','emkop','egestern','efav','eon','efsave','ersave'])HAPTIC.add(a);
// Scanner und Lebensmittelliste einmal holen, damit beides auch ohne Internet geht (sw.js hebt sie auf)
function eVorladen(){setTimeout(()=>{if(!ernOn())return;edbLoad().catch(()=>{});if(navigator.onLine!==false&&'caches' in window)for(const f of ['scanner/zxing-3.1.9.js','scanner/zxing-3.1.9.wasm'])caches.match(f).then(r=>{if(!r)fetch(f).catch(()=>{})}).catch(()=>{})},2500)}

/* --- Eingaben (aufgerufen aus bedienung.js) --- */
function eInput(el,commit){const P=UI.page,D=el.dataset;if(!P)return false;
  if(D.eq){if(commit&&P.q===el.value)return true;P.q=el.value;eListeNeu(P);return true} // beim Verlassen nicht neu zeichnen, sonst geht der Tipp auf einen Treffer verloren
  if(D.emq){P.q=el.value;const v=$('#em-v');if(v)v.innerHTML=eVorschau(P);document.querySelectorAll('.eqs button').forEach(b=>b.classList.toggle('on',Math.abs((eNum(P.q)||0)-b.dataset.q)<.004));return true}
  if(D.efv){P.v[+D.efv]=el.value;const w=$('#ef-w');if(w)w.innerHTML=eFormW(P);return true}
  if(D.efp){P[D.efp]=el.value;return true}
  if(D.eff){P[D.eff]=el.value;if(D.eff==='w'){const v=$('#rz-v');if(v)v.innerHTML=eRezV(P)}return true}
  if(D.ez){(D.ez==='t'?P.tr:P.a)[D.k]=el.value;const s=$('#zs-'+D.ez);if(s)s.textContent=eZSumme(D.ez==='t'?P.tr:P.a);return true}
  if(D.scnr){P.nr=el.value;const h=$('#sc-nre');if(h)h.textContent='';return true}
  if(D.scfoto){if(commit&&el.files&&el.files[0])scPhoto(el.files[0]);return true}
  if(D.etag){if(commit&&/^\d{4}-\d\d-\d\d$/.test(el.value)){P.d=el.value;render()}return true}
  return false}
document.addEventListener('change',e=>{const D=e.target.dataset;if(D&&D.emnach&&/^\d{4}-\d\d-\d\d$/.test(e.target.value))eNach(D.d,D.m,e.target.value)});
document.addEventListener('focusin',e=>{if(e.target.matches('#em-q'))setTimeout(()=>{try{e.target.select()}catch(x){}},0)});
