/* ---------- Seiten: Übungen ---------- */
const vidUrl=v=>!v||/^https?:\/\//i.test(v)?v||'':'https://'+v; // ohne https:// eingetragen: ergänzen, damit der Link ins Netz führt und nirgends sonst
function infoSheet(e){const D=EXD(e),url=vidUrl(D.vid)||'https://www.youtube.com/results?search_query='+encodeURIComponent(D.n+' richtige Ausführung');
  sheet(`<h3>${esc(D.n)}</h3>${D.tp&&D.tp.length?`<span class="label">So geht's</span><ul>${D.tp.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
    ${D.er?`<span class="label">Typischer Fehler</span><span style="font-size:14.5px">${esc(D.er)}</span>`:''}
    <span class="label">Muskeln</span><span class="hint" style="font-size:14px">${Object.keys(D.m||{}).join(', ')||'–'}</span>
    <a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${ICO.play}Video ansehen</a>`)}
function pExl(){const T=TR(),own=Object.entries(T.ex).filter(([,D])=>!D.weg);
  let h=`<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>Übungen</h2><button type="button" class="r txtbtn sec2" data-a="tpick" data-m="view">Suchen</button></div>`;
  for(const D of T.days){const ex=D.blocks.filter(b=>b.k==='ex');if(!ex.length)continue;
    h+=`<section class="sec"><div class="sec-h"><h2>${esc(D.name)}</h2></div><div class="list" style="--li:16px">${ex.map(b=>{const L=lastFor(b.id,b.e);
      return `<button type="button" class="tlrow" data-a="exd" data-e="${esc(b.e)}"><span><b>${esc(EXD(b.e).n)}</b><small>${L?fmtShort(L.d)+' · '+esc(setsTxt(L.x.s,b.e)):'noch keine Einheit'}</small></span>${ICO.right}</button>`}).join('')}</div></section>`}
  h+=`<section class="sec"><div class="sec-h"><h2>Komplexe</h2><button type="button" class="link" data-a="kxneu">Anlegen</button></div>${KX().length?`<div class="list" style="--li:98px">${KX().map(K=>kxReihe(K,'kxd')).join('')}</div>`:'<span class="hint">Mehrere Kettlebell-Übungen am Stück sind eine Runde.</span>'}</section>`;
  h+=`<section class="sec"><div class="sec-h"><h2>Eigene Übungen</h2><button type="button" class="link" data-a="cexnew">Anlegen</button></div>${own.length?`<div class="list" style="--li:16px">${own.map(([id,D])=>`<button type="button" class="tlrow" data-a="exd" data-e="${esc(id)}"><span><b>${esc(D.n)}</b><small>${esc(Object.keys(D.m).join(', ')||'eigene Übung')}</small></span>${ICO.right}</button>`).join('')}</div>`:'<span class="hint">Fehlt dir eine Übung? Leg sie selbst an.</span>'}</section>`;
  return h}
function pExd(){const e=UI.page.e,D=EXD(e),H=histFor(e).slice(0,12);
  let h=`<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>${esc(D.n)}</h2><button type="button" class="r tib big" data-a="exinfo" data-e="${esc(e)}" aria-label="Ausführung">${ICO.info}</button></div>`;
  if(!H.length)h+=`<div class="card glass empty"><b>Noch keine Einheit</b><span class="muted">Sobald du die Übung trainierst, siehst du hier Verlauf und Bestwert.</span></div>`;
  else{let best=null;for(const x of H){const b=topOf(x.s);if(!best||b.k>best.k||(b.k===best.k&&b.r>best.r))best={...b,d:x.d}}
    const pts=H.slice().reverse().map(x=>topOf(x.s).k),mx=Math.max(...pts),mn=Math.min(...pts),n=pts.length;
    const P=pts.map((v,i)=>[n>1?12+i*(296/(n-1)):160,mx===mn?60:100-(v-mn)/(mx-mn)*80]);
    const ld=pdate(H[0].d);h+=`<div class="card glass"><div class="kpis"><div class="kpi"><b>${D.t==='bw'?'+':''}${fk(best.k)}<small> kg</small></b><span>Bestwert × ${best.r}${D.t==='time'?' s':''}</span></div><div class="kpi"><b>${H.length}${H.length>=12?'+':''}</b><span>Einheiten</span></div><div class="kpi"><b>${ld.getDate()}.${pad(ld.getMonth()+1)}.</b><span>Zuletzt</span></div></div></div>`;
    if(n>1)h+=`<div class="card glass stack" style="gap:8px"><span class="label">Schwerster Satz · letzte ${n} Einheiten</span><svg class="tchart" viewBox="0 0 320 112"><polyline fill="none" style="stroke:${TCOL.g}" stroke-width="2.5" stroke-linejoin="round" points="${P.map(p=>p.map(q=>q.toFixed(1)).join(',')).join(' ')}"/>${P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" style="fill:${TCOL.g}"/>`).join('')}</svg><span class="hint">${fk(pts[0])} → ${fk(pts[n-1])} kg</span></div>`;
    h+=`<div class="card glass stack" style="gap:2px"><span class="label" style="margin-bottom:6px">Letzte Einheiten</span>${H.slice(0,8).map(x=>`<div class="row between tlh"><span>${fmtShort(x.d)}${x.n?`<small>${esc(x.n)}</small>`:''}</span><span class="num">${esc(setsTxt(x.s,e))}</span></div>`).join('')}</div>`}
  if(D.own)h+=`<button type="button" class="btn" data-a="cexedit" data-e="${esc(e)}">Eigene Übung bearbeiten</button>`;
  return h}
// Auswahl aus Bibliothek + eigenen Übungen. m: view | add | blkex | blkemom | swap | wadd | kxit (Übung im Komplex)
// „EMOM“ und „Komplex“ stehen beim Hinzufügen ganz oben und sind über die Suche zu finden
const EMQ=['emom','every minute on the minute','jede minute','zirkel','takt'],KXQ=['komplex','complex','kettlebell','zirkel','runden'];
function pickHTML(f){const T=TR(),q=pnorm(f.q||'').trim(),mu=f.mu||'';
  const all=[...Object.entries(T.ex).filter(([,D])=>!D.weg).map(([id,D])=>({id,D})),...Object.entries(LIB).map(([id,D])=>({id,D}))];
  const L=all.filter(({D})=>(!mu||(D.m&&D.m[mu]>=1))&&(!q||pnorm(D.n).includes(q))).sort((a,b)=>(!!b.D.own-!!a.D.own)||a.D.n.localeCompare(b.D.n,'de'));
  const neu=f.m==='add'||f.m==='wadd',e1=neu&&(q?EMQ.some(t=>t.includes(q)):!mu),k1=neu&&(q?KXQ.some(t=>t.includes(q)):!mu),em=e1||k1,li=h=>`<div class="list" style="--li:16px">${h}</div>`;
  const emh=(e1?`<button type="button" class="trow emopt" data-a="pkemom"><span class="si">${ICO.timer}</span><span class="tt"><b>EMOM</b><span>Jede Minute eine Runde, eine oder mehrere Übungen</span></span>${ICO.right}</button>`:'')+(k1?`<button type="button" class="trow emopt kx" data-a="pkkx"><span class="si">${ICO.kb}</span><span class="tt"><b>Komplex</b><span>Mehrere Kettlebell-Übungen am Stück, das ist eine Runde</span></span>${ICO.right}</button>`:'');
  if(f.m==='kxit'&&!q&&!mu){const G=[['Kettlebell',L.filter(x=>x.D.kb).sort((a,b)=>(a.D.t==='time')-(b.D.t==='time'))],['Körpergewicht',L.filter(x=>x.D.t==='bw')],['Alle anderen',L.filter(x=>!x.D.kb&&x.D.t!=='bw')]];return G.filter(([,X])=>X.length).map(([n,X])=>`<div class="gh">${n}</div>${li(pickList(X))}`).join('')}
  if(!neu)return li(pickList(L));
  // beim Hinzufügen: was du zuletzt gemacht hast, steht mit Stand ganz oben
  const Z=pickStand(),da=new Set(f.m==='wadd'&&UI.w?UI.w.it.filter(x=>x.k==='ex').map(x=>x.e):[]),R=L.filter(x=>Z.has(x.id)&&!da.has(x.id)).sort((a,b)=>Z.get(a.id).i-Z.get(b.id).i);
  if(q||mu){const S2=new Set(R);return li(emh+pickList([...R,...L.filter(x=>!S2.has(x))],em,Z,da))}
  if(!R.length)return li(emh+pickList(L,em,null,da));
  return `${li(emh)}<div class="gh">Zuletzt gemacht</div>${li(pickList(R.slice(0,8),false,Z,da))}<div class="gh">Alle Übungen</div>${li(pickList(L,em,null,da))}`}
// {Übung → {i Reihenfolge, t „40 kg × 10 · 21. Dez.“}}, jüngste zuerst
function pickStand(){const M=new Map();for(const {d,s} of allSess('tr'))for(const x of (s.x||[]).slice().reverse())if(x&&x.e&&!M.has(x.e)&&Array.isArray(x.s)&&x.s.length){const D=EXD(x.e),t=topOf(x.s),z=pdate(d),R=D.t==='time'?' s':'';
  M.set(x.e,{i:M.size,t:`${t.k?`${D.t==='bw'?'+':''}${fk(t.k)} kg × ${t.r}${R}`:`${t.r}${R||' Wdh.'}`} · ${z.getDate()}. ${MS[z.getMonth()]}`})}return M}
function pPick(){const f=UI.page,mu=f.mu||'';
  const title={view:'Alle Übungen',add:'Hinzufügen',blkex:'Übung wählen',blkemom:'Übung für EMOM',swap:'Übung tauschen',kxit:f.i!=null?'Übung tauschen':'Übung im Komplex',wadd:!wFrei(UI.w)?'Für heute':UI.w.it.length?'Nächste Übung':'Erste Übung'}[f.m]||'Übungen';
  return `<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>${title}</h2><button type="button" class="r txtbtn sec2" data-a="cexnew">Eigene</button></div>
  <input class="tinput" id="pk-q" data-pk="q" value="${esc(f.q||'')}" placeholder="${f.m==='add'||f.m==='wadd'?'Suchen, z. B. Rudern oder EMOM':f.m==='kxit'?'Suchen, z. B. Clean':'Suchen, z. B. Rudern'}" aria-label="Übung suchen" autocomplete="off" enterkeyhint="search">
  <div class="tchips">${['',...MUS].map(m=>`<button type="button" class="${mu===m?'on':''}" data-a="pkmu" data-v="${m}">${m||'Alle'}</button>`).join('')}</div>
  <div id="pk-list">${pickHTML(f)}</div>`}
function pickList(L,em,Z,da){return L.length?L.map(({id,D})=>`<button type="button" class="tlrow" data-a="pkset" data-e="${esc(id)}"><span><b>${esc(D.n)}${D.own?' <em class="town">eigene</em>':''}</b><small>${da&&da.has(id)?'<em class="town">schon dabei</em> ':''}${esc(Z&&Z.has(id)?Z.get(id).t:[Object.keys(D.m||{}).filter(k=>D.m[k]>=1).join(', '),D.t==='bw'?'Körpergewicht':D.t==='time'?'auf Zeit':'',D.sd?'je Seite':''].filter(Boolean).join(' · '))}</small></span>${ICO.right}</button>`).join(''):em?'':'<span class="hint" style="display:block;padding:16px">Nichts gefunden. Über „Eigene“ legst du die Übung selbst an.</span>'}
// neuer EMOM: Vorgabe ist der zuletzt eingerichtete, sonst Klimmzüge und Dips
function newEmom(){for(const D of (TR().days||[]).slice().reverse())for(const b of D.blocks.slice().reverse())if(b.k==='emom'&&!kxKenn(b.id))return normBlock({k:'emom',v:b.v,n:b.n,it:clone(b.it)});
  return normBlock({k:'emom',v:60,n:10,it:[{e:'chinup',r:6,k:0},{e:'dips',r:6,k:0}]})}
function pickEmom(){const f=UI.page;if(f.m!=='add'&&f.m!=='wadd')return;back();go({t:'blk',day:f.m==='add'?f.day:null,i:null,wnew:f.m==='wadd',b:newEmom()})}
function pickApply(e){const f=UI.page,m=f.m;
  if(m==='view'){go({t:'exd',e});return}
  back();const P=UI.page;
  if(m==='add'){const D=TDAY(f.day);if(!D)return;D.blocks.push(exNeu(e));touch('state');render();toast(exDaTxt(e,'hinzugefügt'));return}
  if(m==='blkex'&&P&&P.t==='blk'){const s=exArt(e)!==exArt(P.b.e)?exStd(e):null,z=e!==P.b.e&&(exStand(e,P.b.id)||s&&{...s,p:P.b.p.map(()=>({...s.p[0]})),rest:P.b.rest});P.b.e=e;if(z){Object.assign(P.b,{p:z.p,lo:z.lo,hi:z.hi,note:z.note,...(P.b.ss?{}:{rest:z.rest})});P.per=null}render();return}
  if(m==='blkemom'&&P&&P.t==='blk'){if(f.i!=null&&P.b.it[f.i]){P.b.it[f.i].e=e;render();return}if(P.b.it.length>=6){toast('Höchstens 6 Übungen pro EMOM.');return}P.b.it.push({e,r:6,k:0});render();return}
  if(m==='kxit'&&P&&P.t==='kxe'){kxUebung(e,f.i);return}
  if(m==='swap'&&UI.w){const x=UI.w.it[f.i];if(!x)return;swapTo(x,e,f.perm);render();return}
  if(m==='wadd'&&UI.w){UI.w.it.push(wItemFromBlock(exNeu(e,{id:'w-'+newId()})));wPersist();render();wZeig(UI.w.it.length-1);if(!wFrei(UI.w))toast(exDaTxt(e,'für heute hinzugefügt'))}}
const exDaTxt=(e,t)=>{const L=lastFor('',e);return L?`${EXD(e).n} ${t} · Stand vom ${pdate(L.d).getDate()}. ${MS[pdate(L.d).getMonth()]}`:`${EXD(e).n} ${t}`};
// Übung tauschen: Sätze, Pause und Bereich kommen vom Stand der neuen Übung, beim Zurücktauschen wieder aus dem Baustein
// Andere Übung an dieser Stelle. Im laufenden Training mit frischen Sätzen, „Rückgängig“ holt schon Abgehaktes zurück. Beim Bearbeiten eines gespeicherten Trainings bleiben die Sätze, wie sie eingetragen sind
function swapTo(x,e,perm){const W=UI.w,L=lastFor(x.b,e),b=blockOf(W.day,x.b),z=b&&b.e===e?b:exStand(e,x.b)||(exArt(e)!==exArt(x.e)?{...exStd(e),rest:x.rest}:null),alt=!W.edit&&x.sets.some(s=>s.done)?clone(x):null,altB=alt&&perm&&b?clone(b):null;if(!W.edit)x.sets=x.sets.filter(s=>!s.w);x.ln=L?noteTxt(L.x.nq,L.x.n):'';x.e=e;x.sw=e!==x.orig;x.last=L?L.x.s:null;x.lf=L?L.f:null;x.plat='';
  if(z){x.lo=z.lo;x.hi=z.hi;x.note=z.note||'';if(!x.ss)x.rest=z.rest}else x.note='';
  const P=x.sets.filter(s=>!s.w).map((s,j)=>{const src=L?(L.x.s[j]||L.x.s[L.x.s.length-1]):z&&z.p?(z.p[j]||z.p[z.p.length-1]):null;return {k:src?src.k:null,r:src?src.r:x.lo}});
  if(!W.edit)x.sets.forEach((s,j)=>{s.done=false;delete s.q;Object.assign(s,P[j])});
  if(perm&&b){b.e=e;b.note=x.note;b.lo=x.lo;b.hi=x.hi;if(!x.ss)b.rest=x.rest;b.p=P;x.orig=e;x.sw=false;touch('state')}else if(wFrei(W)){x.orig=e;x.sw=false}wPersist();
  toast(perm&&b?'Im Plan dauerhaft ersetzt':wFrei(W)||W.edit?'Getauscht':'Für heute getauscht',alt?()=>{const i=UI.w===W?W.it.indexOf(x):-1;if(i<0)return;W.it[i]=alt;const B=altB&&blockOf(W.day,alt.b);if(B){Object.assign(B,altB);touch('state')}wPersist();render()}:null)}
// eigene Übung anlegen/bearbeiten
function pCex(){const f=UI.page,d=f.x;
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>${f.id?'Übung bearbeiten':'Eigene Übung'}</h2><button type="button" class="r txtbtn pri" data-a="cexsave">Sichern</button></div>
  <div class="fgroup"><label class="label" for="cx-n">Name</label><input class="tinput" id="cx-n" data-cx="n" value="${esc(d.n)}" placeholder="z. B. Sandbag Clean" maxlength="40" autocomplete="off" enterkeyhint="done"></div>
  <div class="fgroup"><span class="label">Art</span><div class="seg">${[['kg','Gewicht × Wdh.'],['bw','Körpergewicht'],['time','Auf Zeit']].map(([k,t])=>`<button type="button" class="${d.t===k?'on':''}" data-a="cxt" data-v="${k}">${t}</button>`).join('')}</div>
    <span class="hint">${d.t==='bw'?'Du trägst Zusatzgewicht ein (0 = nur Körpergewicht) und Wiederholungen.':d.t==='time'?'Du trägst Gewicht und Sekunden ein, z. B. für Carries oder Planks.':'Du trägst Gewicht und Wiederholungen ein.'}</span></div>
  <div class="row between"><span>Je Seite (einarmig/einbeinig)</span><button type="button" class="switch${d.sd?' on':''}" data-a="cxsd" role="switch" aria-checked="${!!d.sd}" aria-label="Je Seite"></button></div>
  <div class="row between"><span>Zwei Hanteln (Gewicht je Hand)</span><button type="button" class="switch${d.du?' on':''}" data-a="cxdu" role="switch" aria-checked="${!!d.du}" aria-label="Zwei Hanteln"></button></div>
  <div class="fgroup"><span class="label">Muskeln (Hauptmuskeln antippen)</span><div class="tchips">${MUS.map(m=>`<button type="button" class="${d.m[m]?'on':''}" data-a="cxm" data-v="${m}" aria-pressed="${!!d.m[m]}">${m}</button>`).join('')}</div></div>
  <div class="fgroup"><label class="label" for="cx-i">Steigerung in kg</label><input class="tinput" id="cx-i" data-cx="i" value="${fk(d.i)}" inputmode="decimal" autocomplete="off"><span class="hint">Um so viel schlägt Sabrly vor zu steigern, z. B. 2,5 an der Langhantel oder 5 an Maschinen.</span></div>
  <div class="fgroup"><label class="label" for="cx-tp">Tipps zur Ausführung (optional, je Zeile einer)</label><textarea class="area" style="font-family:inherit;min-height:100px" id="cx-tp" data-cx="tp" maxlength="600">${esc(d.tp)}</textarea></div>
  <div class="fgroup"><label class="label" for="cx-v">Video-Link (optional)</label><input class="tinput" id="cx-v" data-cx="vid" value="${esc(d.vid)}" placeholder="https://…" inputmode="url" autocapitalize="off" autocomplete="off"></div>
  <button type="button" class="btn pri" data-a="cexsave">Sichern</button>${f.id?`<button type="button" class="btn danger" data-a="cexdel">Übung löschen</button>`:''}`}

/* ---------- Seiten: Trainingstage ---------- */
function pDays(){const T=TR();
  return `<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>Trainingstage</h2><button type="button" class="r txtbtn pri" data-a="daynew">Neuer Tag</button></div>
  ${T.days.length?'<div class="list">'+T.days.map(D=>`<button type="button" class="tdaycard" data-a="dayed" data-id="${esc(D.id)}" style="--c:${TCOL[D.col]}"><span class="si">${ICO.gym}</span><span class="tx"><b>${esc(D.name)}${D.sub?` <small>· ${esc(D.sub)}</small>`:''}</b><span>${D.blocks.length} Übungen · ca. ${dayMin(D)} min</span><small>${esc(D.blocks.map(b=>{const K=kxVon(b);return K?K.n:b.k==='emom'?'EMOM':EXD(b.e).n}).join(' · '))}</small></span>${ICO.right}</button>`).join('')+'</div>'
    :`<div class="card glass empty">${ICO.gym}<b>Noch keine Trainingstage</b><span class="muted">Ein Tag ist eine Vorlage, zum Beispiel Push oder Oberkörper.</span></div>`}
  <button type="button" class="link quiet" data-a="tresetup" style="align-self:center">Andere Vorlage wählen</button>`}
function pDayEd(){const D=TDAY(UI.page.id);if(!D){UI.page=null;UI.stack=[];return vTraining()}
  return `<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>${esc(D.name)}</h2><span></span></div>
  <div class="card glass stack" style="gap:14px"><div class="tfgrid"><div class="fgroup"><label class="label" for="dy-n">Name</label><input class="tinput" id="dy-n" data-dy="name" value="${esc(D.name)}" maxlength="24" autocomplete="off" enterkeyhint="done" style="font-size:17px"></div>
  <div class="fgroup"><label class="label" for="dy-s">Zusatz</label><input class="tinput" id="dy-s" data-dy="sub" value="${esc(D.sub)}" placeholder="Optional" maxlength="30" autocomplete="off" enterkeyhint="done" style="font-size:17px"></div></div>
  <div class="tcols" role="group" aria-label="Farbe">${Object.entries(TCOL).map(([k,c])=>`<button type="button" class="${D.col===k?'on':''}" style="--c:${c}" data-a="daycol" data-v="${k}" aria-label="Farbe ${k}"></button>`).join('')}</div></div>
  <section class="sec"><div class="sec-h"><h2>Übungen</h2><span class="cnt">ca. ${dayMin(D)} min</span></div>
  ${D.blocks.length?D.blocks.map((b,i)=>{const K=kxVon(b);return `<div class="tbrow glass">${K?`<button type="button" class="tt kxt" data-a="blked" data-i="${i}"><i>${kxKbs(K,38)}</i><span><b>${esc(K.n)}</b><small>${kxR(K.rd)} · Pause ${msx(K.rest)}</small></span></button>`:`<button type="button" class="tt" data-a="blked" data-i="${i}"><b>${esc(b.k==='emom'?'EMOM · '+b.it.map(x=>EXD(x.e).n).join(' / '):EXD(b.e).n)}</b><span>${b.k==='emom'?`Alle ${msx(b.v)} · ${b.n} Runden`:`${b.p.length} × ${b.lo}${b.hi>b.lo?'–'+b.hi:''}${EXD(b.e).t==='time'?' s':''} · Pause ${msx(b.rest)}`}${b.note?' · '+esc(b.note):''}</span></button>`}
    <span class="tmv"><button type="button" data-a="blkmv" data-i="${i}" data-dir="-1" aria-label="Nach oben" ${i?'':'disabled'}>${ICO.up}</button><button type="button" data-a="blkmv" data-i="${i}" data-dir="1" aria-label="Nach unten" ${i<D.blocks.length-1?'':'disabled'}>${ICO.down}</button></span></div>${ssLink(D.blocks,i)}`}).join(''):`<div class="card glass empty">${ICO.gym}<b>Noch leer</b><span class="muted">Füge Übungen, einen EMOM oder einen Komplex hinzu.</span></div>`}
  ${D.blocks.filter(b=>b.k==='ex').length>1?'<span class="hint">Die Kette verbindet zwei Übungen zum Supersatz: abwechselnd, Pause erst nach beiden.</span>':''}
  <button type="button" class="btn pri" data-a="tpick" data-m="add">${ICO.plus}Übung</button><div class="btns"><button type="button" class="btn" data-a="blkemomnew">${ICO.timer}EMOM</button><button type="button" class="btn" data-a="blkkxnew">${ICO.kb}Komplex</button></div></section>
  <button type="button" class="btn danger" data-a="daydel">Tag löschen</button>`}
// Verbinder zwischen Baustein i und i+1 (nur zwei normale Übungen)
function ssLink(B,i){const a=B[i],b=B[i+1];if(!a||!b||a.k==='emom'||b.k==='emom')return '';const on=!!a.ss&&a.ss===b.ss;
  return `<div class="tlinkw"><button type="button" class="tlink${on?' on':''}" data-a="blkss" data-i="${i}" aria-pressed="${on}" aria-label="${on?'Supersatz trennen':'Als Supersatz verbinden'}: ${esc(EXD(a.e).n)} und ${esc(EXD(b.e).n)}">${ICLINK}${on?' Supersatz':''}</button></div>`}
// Sekunden oder Wiederholungen: Wechselt das, passen Bereich und Werte der alten Übung nicht mehr
const exArt=e=>EXD(e).t==='time';
// Baustein bearbeiten (Kopie in UI.page.b, gesichert mit „Sichern“)
function pBlk(){const f=UI.page,b=f.b,em=b.k==='emom',X=em?null:EXD(b.e),tm=X&&X.t==='time';
  if(!em&&f.per==null)f.per=!b.p.every(x=>x.k===b.p[0].k&&x.r===b.p[0].r);const per=!em&&f.per;
  let h=`<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>${em?'EMOM':esc(X.n)}</h2><button type="button" class="r txtbtn pri" data-a="blksave">Sichern</button></div>`;
  if(em){h+=`<div class="card glass stack" style="gap:14px">
    <div class="row between"><span>Takt (eine Runde)</span>${twheel(b.v,'data-tw="bv"','big')}</div>
    <div class="row between"><span>Runden</span><select class="tinput tsel" data-bk="n">${Array.from({length:40},(_,k)=>`<option value="${k+1}"${b.n===k+1?' selected':''}>${k+1}</option>`).join('')}</select></div>
    <span class="hint">${f.wi!=null&&UI.w&&UI.w.edit?'Gilt nur für dieses Training. ':''}Dauert ${msx(b.v*b.n)} min. Was nach den Wiederholungen von der Runde übrig bleibt, ist Pause.</span></div>
    <section class="sec"><div class="sec-h"><h2>Übungen im Wechsel</h2></div>
    ${b.it.map((x,i)=>`<div class="tbrow glass"><span class="tt"><button type="button" class="link" data-a="tpick" data-m="blkemom" data-i="${i}" style="font-size:16px;color:var(--fg);align-self:flex-start" aria-label="${esc(EXD(x.e).n)} tauschen">${i+1}. ${esc(EXD(x.e).n)} ${ICO.swap.replace('class="ic"','class="ic" style="width:15px;height:15px;color:var(--muted)"')}</button><span class="row" style="gap:8px;margin-top:6px"><label class="tmini"><input inputmode="numeric" value="${x.r}" data-bi="r" data-i="${i}" aria-label="Wiederholungen"><span>Wdh.</span></label><label class="tmini"><input inputmode="decimal" value="${fk(x.k)}" placeholder="0" data-bi="k" data-i="${i}" aria-label="Zusatzgewicht"><span>kg</span></label></span></span>
      <span class="tmv">${b.it.length>1?`<button type="button" data-a="bidel" data-i="${i}" aria-label="Entfernen">${ICO.x}</button>`:''}</span></div>`).join('')}
    <button type="button" class="btn" data-a="tpick" data-m="blkemom">${ICO.plus}Übung im Wechsel</button>
    <span class="hint">Bei mehreren Übungen wechseln sich die Runden ab.</span></section>`}
  else h+=`<div class="card glass stack" style="gap:14px">
    <div class="row between"><div style="min-width:0"><span class="label">Übung</span><div style="font-weight:650;margin-top:2px">${esc(X.n)}</div></div><button type="button" class="btn" data-a="tpick" data-m="blkex">Ändern</button></div>
    <div class="row between"><span>Sätze</span><div class="stepper"><button type="button" class="cbtn" data-a="bksets" data-dir="-1" aria-label="Weniger">−</button><b>${b.p.length}</b><button type="button" class="cbtn" data-a="bksets" data-dir="1" aria-label="Mehr">+</button></div></div>
    <div class="row between"><span>${tm?'Sekunden':'Wiederholungen'} von – bis</span><span class="row" style="gap:6px"><label class="tmini"><input inputmode="numeric" value="${b.lo}" data-bk="lo" aria-label="von"></label>–<label class="tmini"><input inputmode="numeric" value="${b.hi}" data-bk="hi" aria-label="bis"></label></span></div>
    ${per?`<div class="stack" style="gap:8px"><div class="row between"><span>Start pro Satz</span><button type="button" class="link" data-a="bkper" data-v="0">Alle gleich</button></div>
      ${b.p.map((x,j)=>`<div class="row between"><span class="muted">Satz ${j+1}</span><span class="row" style="gap:6px"><label class="tmini"><input inputmode="decimal" value="${fk(x.k)}" placeholder="–" data-bp="k" data-j="${j}" aria-label="Gewicht Satz ${j+1}"><span>kg</span></label><label class="tmini"><input inputmode="numeric" value="${x.r??''}" placeholder="–" data-bp="r" data-j="${j}" aria-label="${tm?'Sekunden':'Wiederholungen'} Satz ${j+1}"><span>${tm?'s':'Wdh.'}</span></label></span></div>`).join('')}</div>`
    :`<div class="row between"><div style="min-width:0"><span>Startgewicht</span><div><button type="button" class="link" data-a="bkper" data-v="1" style="font-size:13.5px">Pro Satz einzeln</button></div></div><label class="tmini"><input inputmode="decimal" value="${fk(b.p[0]&&b.p[0].k)}" placeholder="–" data-bk="k" aria-label="Startgewicht"><span>kg</span></label></div>`}
    <div class="row between"><span>Pause nach jedem Satz</span>${twheel(b.rest,'data-tw="brest"','big')}</div>
    <span class="hint">Erst steigen die Wiederholungen bis zum oberen Wert, dann das Gewicht. Nach dem ersten Training zählen die Werte vom letzten Mal.</span></div>`;
  h+=`<div class="fgroup"><label class="label" for="bk-note">Notiz, optional</label><input class="tinput" id="bk-note" data-bk="note" value="${esc(b.note)}" placeholder="z. B. Satz 1 Stopp bei 8" maxlength="140" autocomplete="off" enterkeyhint="done"></div>
  <button type="button" class="btn pri" data-a="blksave">Sichern</button>${f.i!=null?`<button type="button" class="btn danger" data-a="blkdel">Aus dem Tag entfernen</button>`:''}`;
  return h}

/* ---------- Seite: Woche planen ---------- */
function wkEnsure(ws){const T=TR();if(!T.weeks[ws])T.weeks[ws]={d:{},s:{}};return T.weeks[ws]}
function pPlan(){const ws=UI.page.ws,t=today(),tw=weekStart(t),w=wkOf(ws)||{d:{},s:{}},hard=id=>!!TDAY(id)||id==='@I',kal=kHat(),kc=d=>(kBand(kTag(d))||{c:''}).c,kn=d=>{const T=kTag(d);return T.u?KABW[T.u]:T.s?kArt(T.s).n:'frei'};
  const legDay=id=>{const D=TDAY(id);return !!D&&D.blocks.some(b=>b.k==='ex'?(EXD(b.e).m?.Beine||0)>=1:(kxVon(b)?.it||[]).some(t=>(EXD(t.e).m?.Beine||0)>=1))};
  let h=`<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>Woche planen</h2><span></span></div>
  <div class="seg">${[tw,addDays(tw,7)].map((x,i)=>`<button type="button" class="${ws===x?'on':''}" data-a="pws" data-v="${x}">${i?'Nächste':'Diese'} · KW ${kw(x)}</button>`).join('')}</div>
  <div class="btns"><button type="button" class="btn" data-a="tplancopy" data-ws="${ws}">Wie Vorwoche</button><button type="button" class="btn" data-a="pclear">Leeren</button></div><div class="list" style="--li:16px">`;
  for(let i=0;i<7;i++){const d=addDays(ws,i),L=planDay(ws,i),sh=kal?schichtKl(d):w.s[i]||'',prev=i?planDay(ws,i-1):[];
    h+=`<div class="tprow${d===t?' t':''}"><div class="ph"><b>${DN[i]} ${pdate(d).getDate()}.</b>${kal?`<button type="button" class="tshift k ${kc(d)}" data-a="kzuk" data-d="${d}">${esc(kn(d))}</button>`:`<button type="button" class="tshift ${sh}" data-a="pshift" data-i="${i}">${sh==='F'?'Früh':sh==='S'?'Spät':sh==='N'?'Nacht':'frei'}</button>`}</div>
      <div class="tchips2">${L.map((id,j)=>`<button type="button" class="tpchip" style="--c:${itemCol(id)}" data-a="pdel" data-i="${i}" data-j="${j}" aria-label="${esc(itemName(id))} entfernen">${esc(itemName(id))}${ICO.x}</button>`).join('')}<button type="button" class="tpadd" data-a="padd" data-i="${i}">+ Training</button></div>
      ${L.filter(hard).length>1?'<span class="twarn">Zwei harte Einheiten an einem Tag</span>':''}${L.includes('@I')&&prev.some(legDay)?'<span class="twarn">Intervalle direkt nach einem Beintag – die Beine sind evtl. noch müde</span>':''}${sh==='N'&&L.filter(hard).length?'<span class="twarn">Harte Einheit am Nachtschicht-Tag</span>':''}</div>`}
  return h+'</div>'+(kal?'<span class="hint">Deine Schichten kommen aus dem Kalender.</span>':'<span class="hint">Tippe auf „frei“, um deine Schicht einzutragen: Früh, Spät oder Nacht.</span>')}

/* ---------- Seite: Einstellungen Training ---------- */
function pTSet(){const T=TR(),hs=S.habits.filter(h=>!h.archived),ah=trHabit('tr'),ar=trHabit('run');
  const opt=(cur,auto)=>`<option value=""${!cur?' selected':''}>Automatisch</option><option value="-"${cur==='-'?' selected':''}>Keiner</option>${hs.map(h=>`<option value="${esc(h.id)}"${cur===h.id?' selected':''}>${esc(h.name)}</option>`).join('')}`;
  return `${topbar('Training')}
  <section class="sec"><h2>Automatisch abhaken</h2><div class="list set flat">
    <label class="srow" for="ts-h"><span class="sx">Nach Kraft${!T.habit?`<small>${ah?esc(ah.name):'Kein passender Habit'}</small>`:''}</span><select class="tinput" id="ts-h" data-ts="habit">${opt(T.habit,T.habit?null:ah)}</select></label>
    <label class="srow" for="ts-r"><span class="sx">Nach Laufen${!T.rhabit?`<small>${ar?esc(ar.name):'Kein passender Habit'}</small>`:''}</span><select class="tinput" id="ts-r" data-ts="rhabit">${opt(T.rhabit,T.rhabit?null:ar)}</select></label></div></section>
  <section class="sec"><h2>Im Training</h2><div class="list set flat">
    <div class="srow"><span class="sx">Ton am Pausenende<small><button type="button" class="link" data-a="tsndtest" style="font-size:13px">Testen</button></small></span>${swBtn(T.snd!==false,'tsnd','Ton am Ende der Pause')}</div>
    ${T.snd!==false&&navigator.audioSession?`<div class="srow"><span class="sx">Auch bei stummem iPhone<small>Musik setzt dafür kurz aus</small></span>${swBtn(T.laut,'tlaut','Ton auch bei stummem iPhone')}</div>`:''}
    ${pzZeile()}
    <div class="srow"><span class="sx">Bildschirm anlassen<small>Damit Timer und Ton weiterlaufen</small></span>${swBtn(T.wake!==false,'twake','Bildschirm anlassen')}</div>
    <div class="srow"><span class="sx">Ans Beenden erinnern<small>Ab 60 Minuten, dann alle 15</small></span>${swBtn(T.rem!==false,'trem','Ans Beenden erinnern')}</div>
    <div class="srow"><span class="sx">Pulsgrenze locker<small>Für die Pace-Auswertung</small></span><div class="stepper" style="gap:6px"><button type="button" class="cbtn" data-a="thr" data-dir="-1" aria-label="Weniger">−</button><b style="font-size:20px;min-width:40px">${T.hr}</b><button type="button" class="cbtn" data-a="thr" data-dir="1" aria-label="Mehr">+</button></div></div></div></section>
  ${gSetCard()}`}
function gAgo(iso){const t=Date.parse(iso||'');if(!t)return '';const m=Math.round((NOW()-t)/60000);return m<2?'gerade eben':m<60?`vor ${m} min`:m<60*24?`vor ${Math.round(m/60)} h`:`vor ${Math.round(m/1440)} Tagen`}
function gSetCard(){const G=GST,how='In Scriptable Sabrly öffnen, dann „Garmin“';if(!G)return '';
  if(G.err==='key')return `<section class="sec"><h2>Garmin</h2><div class="card glass stack" style="gap:6px"><b style="color:var(--crit)">Schlüssel abgelaufen</b><span class="hint">In Garmin Connect einen neuen erstellen. ${how} und „Schlüssel ersetzen“.</span></div></section>`;
  if(G.err==='net')return `<section class="sec"><h2>Garmin</h2><div class="card glass stack" style="gap:6px"><b>Garmin antwortet nicht</b><span class="hint">Zuletzt abgerufen ${esc(gAgo(G.at))}. Sobald es wieder geht, kommt alles nach.</span></div></section>`;
  return `<section class="sec"><h2>Garmin</h2><div class="card glass stack" style="gap:8px"><b>Verbunden${G.at?' · geprüft '+esc(gAgo(G.at)):''}</b>${Array.isArray(G.last)&&G.last.length?`<div class="glast">${G.last.slice(0,4).map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}<span class="hint">${G.err==='teil'?'Noch nicht alles übernommen, der nächste Abruf versucht es wieder.':'Neue Läufe und Trainings kommen von selbst.'} Sofort abrufen: ${how}.</span></div></section>`}

