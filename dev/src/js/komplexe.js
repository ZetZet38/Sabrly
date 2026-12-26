/* ---------- Komplexe: mehrere Übungen am Stück mit derselben Kettlebell, einmal durch = eine Runde ----------
   Bibliothek: S.settings.kx=[{id,n,kb 1|2,kg je Kettlebell,rd Runden,rest Pause in Sek.,it:[{i,e,r,s?}]}] (s:1 = je Seite). Ein Komplex steht nur dort, Ändern gilt darum in jedem Trainingstag.
   Er liegt bei den Einstellungen und nicht in S.training, weil eine ältere App dort nur wegwirft, was sie nicht kennt, und die Einstellungen heil lässt.
   Im Trainingstag und in der gespeicherten Einheit hat er die Form eines EMOM, damit eine ältere App ihn zeigt und behält:
   Baustein {k:'emom',id:'kx:<Komplex>:<Zufall>',v:60,n,it (höchstens 6),note} ist nur Verweis und Kopie, es zählt die Bibliothek (kxVon). kxSichern hält die Kopien frisch.
   Einheit {b:'kx:…',em:{v:60,n,it:[{e,r,k,s?}],ok},kx:{id,n,kb,kg,rest,t?}} behält Gewicht, Übungen und Runden von damals (kxEin). t = Sekunden seit Beginn je Runde.
   Bearbeitet eine ältere App die Einheit, bleiben davon nur b und em ohne s. Darum steht in b noch einmal, wie viele Kettlebells es waren und welche Übungen je Seite zählten (kxSpur): 'kx:<Komplex>:<Zufall>~2.1.4'. */
const KXKG=[4,6,8,10,12,14,16,18,20,22,24,26,28,30,32,36,40,44,48],KXU=12,KXRD=30;
// Farben der Wettkampf-Kettlebells, andere Gewichte in Eisen
const KXF={8:'#E0569B',12:'#2377D1',16:'#F0B51E',20:'#7A55C7',24:'#23905A',28:'#E56A1C',32:'#CC2F45'},kxFarbe=g=>KXF[g]||'#59635E';
function normKx(L){const ids=new Set();return (Array.isArray(L)?L:[]).filter(x=>istO(x)).slice(0,60).map((x,i)=>{const us=new Set();
  return {...x,id:String(x.id||'').replace(/[^\w-]/g,'').slice(0,24)||ohneId('k-',i),n:String(x.n||'Komplex').slice(0,24),kb:+x.kb===1?1:2,kg:Math.max(1,Math.min(200,Math.round((pnum(x.kg)||16)*4)/4)),rd:clampI(x.rd,1,KXRD,5),rest:clampI(x.rest,0,1800,90),
    it:(Array.isArray(x.it)?x.it:[]).filter(t=>istO(t)&&t.e).slice(0,KXU).map((t,j)=>{let u=String(t.i||'')||ohneId('u-',j);if(us.has(u))u=ohneId(u,j);us.add(u);const o={...t,i:u,e:String(t.e),r:clampI(t.r,1,999,5)};if(t.s)o.s=1;else delete o.s;return o})}})
  .filter(k=>!ids.has(k.id)&&ids.add(k.id))}
const KX=()=>S.settings.kx||[],kxLib=id=>KX().find(k=>k.id===id)||null;
const kxKenn=v=>{const m=/^kx:([\w-]+)/.exec(String(v||''));return m?m[1]:null};
// Komplex zu einem Baustein oder einer Übung im laufenden Training, sonst null. Fehlt er in der Bibliothek, zählt die Kopie
function kxVon(b){if(!b||b.k!=='emom')return null;if(b.kx)return {...b.kx,rd:b.n,it:b.its};const id=kxKenn(b.id);if(!id)return null;const K=kxLib(id);if(K)return K;
  const it=(b.it||[]).map(t=>({e:t.e,r:t.r})),z=String(b.note||'');return normKx([{id,n:(/„(.+?)“/.exec(z)||[])[1],kb:/ 2 × /.test(z)?2:1,kg:Math.max(0,...(b.it||[]).map(t=>+t.k||0)),rd:b.n,it}])[0]}
// Komplex in einer gespeicherten Einheit: so, wie er damals war
function kxEin(x){if(!x||!x.em)return null;const q=x.kx||null,id=q?q.id:kxKenn(x.b);if(!q&&!id)return null;const K=kxLib(id)||{},it=x.em.it||[];
  const m=q?null:/~([12])((?:\.\d+)*)$/.exec(x.b),se=m?m[2].split('.').slice(1).map(Number):[];
  return {id,n:String(q&&q.n||K.n||'Komplex'),kb:+(m?m[1]:(q||K).kb)===2?2:1,kg:+(q&&q.kg)||Math.max(0,...it.map(t=>+t.k||0))||K.kg||0,rest:clampI((q||K).rest,0,1800,90),it:se.length?it.map((t,j)=>se.includes(j)?{...t,s:1}:t):it,rd:+x.em.n||0,ok:x.em.ok.filter(Boolean).length,t:q&&Array.isArray(q.t)?q.t:[]}}
const kxSpur=x=>`${String(x.b||'kx:'+x.kx.id).replace(/~[\d.]*$/,'')}~${[x.kx.kb===2?2:1,...x.its.flatMap((t,j)=>t.s?[j]:[])].join('.')}`;
const kxIts=K=>K.it.map(t=>({e:t.e,r:t.r,k:EXD(t.e).t==='bw'?0:K.kg,...(t.s?{s:1}:{})}));
const kxBau=(K,id)=>({k:'emom',id:id||`kx:${K.id}:${newId()}`,v:60,n:K.rd,it:kxIts(K).slice(0,6).map(t=>({e:t.e,r:Math.min(200,t.r),k:t.k})),note:kxGlatt(`Komplex „${K.n}“ mit ${kxG(K)}: alle Übungen nacheinander sind eine Runde`)});
function kxItem(K,b){const L=kxHist(K.id)[0];return {k:'emom',b:b||`kx:${K.id}:w-${newId()}`,kx:{id:K.id,n:K.n,kb:K.kb,kg:K.kg,rest:K.rest},v:60,n:K.rd,its:kxIts(K),ok:Array(K.rd).fill(false),tt:[],r:0,run:false,end:0,left:null,note:'',last:L?{kb:L.kb,kg:L.kg,ok:L.ok}:null}}
// geänderter Komplex im laufenden Training: gilt für alle Runden (rd = wie viele es jetzt sind), was schon abgehakt ist, bleibt
function kxAuf(x,K,rd){x.kx={...x.kx,n:K.n,kb:K.kb,kg:K.kg,rest:K.rest};x.its=kxIts(K);x.n=Math.max(rd,x.ok.lastIndexOf(true)+1);x.ok=Array.from({length:x.n},(_,k)=>!!x.ok[k]);x.r=kxOffen(x)}
// … oder erst für die offenen: Die geschafften behalten Gewicht und Übungen, der Rest steht als eigene Karte darunter
function kxTeilen(i,K,rd){const x=UI.w.it[i],F=x.ok.flatMap((o,k)=>o?[k]:[]),rest=rd-F.length;x.kx.n=K.n;x.tt=F.map(k=>x.tt&&x.tt[k]!=null?x.tt[k]:null);x.ok=F.map(()=>true);x.n=x.r=F.length;
  if(rest>0){const y=kxItem(K);y.n=rest;y.ok=Array(rest).fill(false);UI.w.it.splice(i+1,0,y)}}
const kxAnders=(x,K)=>x.kx.kb!==K.kb||x.kx.kg!==K.kg||!gleich(x.its,kxIts(K));
const kxOffen=x=>{const k=x.ok.findIndex(o=>!o);return k<0?x.n:k}; // erste offene Runde
function kxSichern(K){const L=KX().slice(),i=L.findIndex(k=>k.id===K.id);if(i<0)L.push(K);else L[i]=K;S.settings.kx=L;TR()?.days.forEach(D=>D.blocks.forEach((b,j)=>{if(kxKenn(b.id)===K.id)D.blocks[j]=kxBau(K,b.id)}));touch('state')}
// alle Einheiten mit diesem Komplex, neueste zuerst. Wurde mittendrin das Gewicht gewechselt, steht eine zweimal da
function kxHist(id){const L=[];for(const {d,s} of allSess('tr'))for(const x of (s.x||[]).slice().reverse()){const k=x.em&&(x.kx||x.b)?kxEin(x):null;if(k&&k.id===id&&k.ok)L.push({d,s:s.id,...k})}return L}

/* --- Texte und Zahlen --- */
// mit festen Leerzeichen, damit eine Zahl nie allein am Zeilenende steht. Für Texte zum Kopieren: kxGlatt
const kxG=K=>`${K.kb===2?'2\u00a0×\u00a0':''}${fk(K.kg)}\u00a0kg`,kxR=n=>`${n}\u00a0${n===1?'Runde':'Runden'}`,kxGlatt=t=>t.replace(/\u00a0/g,' ');
const kxN=e=>EXD(e).kn||EXD(e).n.replace(/^Kettlebell /,'');
const kxZu=t=>{const D=EXD(t.e),L=[D.t==='bw'?'Körpergewicht':'',D.t==='time'?'Sekunden':'',t.s?'je Seite':''].filter(Boolean);return L.join(' · ')};
const kxListe=(it,bw)=>it.map(t=>{const D=EXD(t.e);return `${t.r}${D.t==='time'?'\u00a0s':''}\u00a0${kxN(t.e)}${[bw&&D.t==='bw'?'Körpergewicht':'',t.s?'je Seite':''].filter(Boolean).map((z,i,A)=>(i?'':' (')+z+(i<A.length-1?', ':')')).join('')}`});
const kxWdh=it=>it.reduce((n,t)=>n+(EXD(t.e).t==='time'?0:t.r*(t.s?2:1)),0);
const kxSek=it=>it.reduce((n,t)=>n+(EXD(t.e).t==='time'?t.r:t.r*2.5)*(t.s?2:1)+2,0); // geschätzte Dauer einer Runde
const kxVol=(it,kb)=>it.reduce((n,t)=>n+(EXD(t.e).t==='time'?0:(+t.k||0)*kb*t.r*(t.s?2:1)),0);
// „je Seite“ als Vorgabe: einarmige Übungen nur mit einer Kettlebell
const kxSeite=(e,kb)=>{const D=EXD(e);return !!D.sd&&!(kb===2&&D.ea)};
function kxKb(g,h){const t=fk(g);return `<svg width="${(h*.84).toFixed(1)}" height="${h}" viewBox="0 0 42 50" aria-hidden="true"><path d="M11.5 21C7 10 11 4.5 21 4.5S35 10 30.5 21" fill="none" stroke="${kxFarbe(g)}" stroke-width="6"/><path d="M21 13.5a18 18 0 0 1 13.5 30.2c-1.3 1.6-2.7 2.3-4.7 2.3H12.2c-2 0-3.400-.7-4.700-2.300A18 18 0 0 1 21 13.500z" fill="${kxFarbe(g)}"/><text x="21" y="${t.length>2?36.3:37.3}" font-size="${t.length>3?11:t.length>2?14:18}" fill="${+g===16?'#2A2000':'#fff'}">${t}</text></svg>`}
const kxKbs=(K,h)=>`<span class="kbs">${kxKb(K.kg,h).repeat(K.kb)}</span>`;

/* --- im laufenden Training --- */
function kxKarte(x,i,cur,ed){const K=x.kx,n=x.ok.filter(Boolean).length,L=x.last,fin=x.r>=x.n;
  return `<div class="texc glass kxc${cur?' cur':''}"><div class="texh"><button type="button" class="nm" data-a="kxd" data-id="${esc(K.id)}">${esc(K.n)}</button><button type="button" class="tib" data-a="kxset" data-i="${i}" aria-label="Komplex ändern">${ICO.pen}</button><button type="button" class="tib" data-a="wmore" data-i="${i}" aria-label="Mehr: Verlauf, Entfernen">${ICO.more}</button></div>
    <div class="kxh">${kxKbs(K,62)}<div><div class="g">${K.kb===2?'2 × ':''}${fk(K.kg)} <small>kg</small></div>${ed?'':`<span class="tlast">${L?`Zuletzt ${kxG(L)} · ${kxR(L.ok)}`:'Noch nie gemacht'}</span>`}</div></div>
    <div class="kxl">${x.its.map(t=>`<button type="button" data-a="exinfo" data-e="${esc(t.e)}" aria-label="${esc(kxGlatt(kxListe([t],1)[0]))}, Ausführung zeigen"><b>${+t.r}</b><span>${esc(kxN(t.e))}</span><small>${kxZu(t)}</small></button>`).join('')}</div>
    <div class="kxr" role="group" aria-label="Runden">${Array.from({length:x.n},(_,k)=>`<button type="button" class="${x.ok[k]?'on':k===x.r&&!ed?'jetzt':''}" data-a="kxdot" data-i="${i}" data-k="${k}" aria-pressed="${!!x.ok[k]}" aria-label="Runde ${k+1}">${x.ok[k]?CHECK:k+1}</button>`).join('')}${x.n<60?`<button type="button" class="plus" data-a="kxplus" data-i="${i}" aria-label="Runde anhängen">${ICO.plus}</button>`:''}</div>
    ${ed?`<span class="hint">${n} von ${kxR(x.n)} · antippen zum Ändern</span>`:fin?`<span class="hint">${kxR(n)} geschafft. Mit + kommt eine dazu.</span>`:`<button type="button" class="btn pri kxgo" data-a="kxok" data-i="${i}">${ICO.check}Runde ${x.r+1} geschafft</button>`}</div>`}
function kxHaken(i,k){const W=UI.w,x=W&&W.it[i];if(!x||!x.kx||k>=x.n)return;const an=!x.ok[k],echt=an&&!W.edit&&!W.lt;x.ok[k]=an;x.tt=Array.from({length:x.n},(_,j)=>x.tt&&x.tt[j]!=null?x.tt[j]:null);x.tt[k]=echt?Math.max(0,Math.round((NOW()-W.st)/1000)):null;x.r=kxOffen(x);
  if(an&&!W.edit){W.la=NOW();delete W.bj;acUnlock();wakeOn()}UI.rest=echt&&x.kx.rest>0?{end:NOW()+x.kx.rest*1000,total:x.kx.rest}:null;const fs=W.fs;wFs(W);if(echt&&!fs&&W.fs)W.fs=Math.max(W.st,Math.round(W.fs-kxSek(x.its)*1000));wPersist();render();if(echt)kxSicht(i)} // Aufwärmen endet mit dem Beginn der ersten Runde
// die Pausenleiste soll den Knopf für die nächste Runde nicht verdecken
function kxSicht(i){const b=document.querySelector(`[data-a="kxok"][data-i="${i}"]`),r=$('#restbar .trest');if(!b||!r)return;const d=b.getBoundingClientRect().bottom+14-r.getBoundingClientRect().top;if(d>0)window.scrollBy({top:d,behavior:RM()?'auto':'smooth'})}

/* --- Seiten --- */
const kxReihe=(K,a,at='')=>{const L=kxHist(K.id)[0];return `<button type="button" class="tlrow kxw" data-a="${a}" data-id="${esc(K.id)}"${at}><i class="kbw">${kxKbs(K,38)}</i><span><b>${esc(K.n)}</b><small>${K.it.length} ${K.it.length===1?'Übung':'Übungen'} · ${kxR(K.rd)}</small><small>${L?'Zuletzt '+fmtShort(L.d):'Noch nie gemacht'}</small></span>${ICO.right}</button>`};
function pKxs(){const L=KX();
  return `<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>Komplex</h2><button type="button" class="r txtbtn sec2" data-a="kxneu">Neu</button></div>
  ${L.length?`<div class="list" style="--li:98px">${L.map(K=>kxReihe(K,'kxnimm')).join('')}</div><span class="hint">Ein Komplex gehört dir einmal. Änderst du ihn, gilt das in jedem Trainingstag. Alte Trainings bleiben, wie sie waren.</span>`
    :`<div class="card glass empty">${ICO.kb}<b>Noch kein Komplex</b><span class="muted">Mehrere Kettlebell-Übungen am Stück sind eine Runde.</span></div><button type="button" class="btn pri" data-a="kxneu">Komplex anlegen</button>`}`}
// anlegen und ändern. UI.page: x Entwurf, id (null = neu), m 'add'|'wadd' + day = danach dort hinzufügen, bid = geöffnet aus diesem Baustein, wi = aus dem laufenden Training, nur = gilt nur für diese Einheit
function pKxe(){const f=UI.page,x=f.x,n=kxWdh(x.it),stp=(k,v,t)=>`<div class="stepper"><button type="button" class="cbtn" data-a="kxst" data-k="${k}" data-dir="-1" aria-label="${t} weniger">−</button>${v}<button type="button" class="cbtn" data-a="kxst" data-k="${k}" data-dir="1" aria-label="${t} mehr">+</button></div>`,g=fk(x.kg);
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>Komplex</h2><button type="button" class="r txtbtn pri" data-a="kxsave">Sichern</button></div>
  <div class="card glass stack kxe" style="gap:14px">${f.nur?`<b style="font-size:17px">${esc(x.n)}</b>`:`<input class="tinput" id="kx-n" data-kx="n" value="${esc(x.n)}" placeholder="Name, z. B. Ganzkörper" aria-label="Name" maxlength="24" autocomplete="off" enterkeyhint="done" style="font-size:17px">`}
    <div class="kxsegm" role="group" aria-label="Kettlebells">${[1,2].map(k=>`<button type="button" class="${x.kb===k?'on':''}" data-a="kxkb" data-v="${k}" aria-pressed="${x.kb===k}" aria-label="${k===1?'Eine Kettlebell':'Zwei Kettlebells'}">${kxKbs({kb:k,kg:x.kg},58)}</button>`).join('')}</div>
    <div class="row between"><span>Gewicht je Kettlebell</span>${stp('kg',`<b class="kxkg"><input inputmode="decimal" data-kx="kg" value="${g}" style="width:${Math.max(2,g.length)}ch" aria-label="Gewicht je Kettlebell in kg" enterkeyhint="done"><small>kg</small></b>`,'Gewicht')}</div>
    ${f.nur?'':`<div class="row between"><span>Runden</span>${stp('rd',`<b>${x.rd}</b>`,'Runden')}</div>`}
    <div class="row between"><span>Pause nach jeder Runde</span>${twheel(x.rest,'data-tw="kxrest"','big')}</div></div>
  <section class="sec"><div class="sec-h"><h2>Eine Runde</h2>${n?`<span class="cnt">${n} Wdh.</span>`:''}</div>
    ${x.it.length?`<div class="list flat kxu" style="--li:0px">${x.it.map((t,i)=>{const D=EXD(t.e),z=kxZu(t);return `<div class="kxz"><input inputmode="numeric" value="${+t.r}" data-kx="r" data-i="${i}" aria-label="${D.t==='time'?'Sekunden':'Wiederholungen'} ${esc(kxN(t.e))}" enterkeyhint="done"><button type="button" class="n" data-a="kxopt" data-i="${i}" aria-label="${esc(kxN(t.e))} einstellen"><b>${esc(kxN(t.e))}</b><small class="${t.s?'an':''}">${z||'mit Gewicht'}</small></button><span class="tmv"><button type="button" data-a="kxmv" data-i="${i}" data-dir="-1" aria-label="Nach oben" ${i?'':'disabled'}>${ICO.up}</button><button type="button" data-a="kxmv" data-i="${i}" data-dir="1" aria-label="Nach unten" ${i<x.it.length-1?'':'disabled'}>${ICO.down}</button></span></div>`}).join('')}</div>`:''}
    ${x.it.length<KXU?`<button type="button" class="btn${x.it.length?'':' pri'}" data-a="tpick" data-m="kxit">${ICO.plus}Übung</button>`:''}</section>
  ${f.nur?'<span class="hint">Gilt nur für dieses Training.</span>':f.bid||f.id&&kxLib(f.id)?`<div class="stack" style="gap:10px">${f.bid?'<button type="button" class="btn" data-a="kxraus">Aus dem Tag entfernen</button>':''}${kxLib(f.id)?'<button type="button" class="btn danger" data-a="kxdel">Komplex löschen</button>':''}</div>`:''}`}
// ohne render(), damit ein offenes Blatt offen bleibt und ein Tipp auf einen Knopf, der gerade das Feld verlässt, nicht verloren geht: nur die Stellen neu schreiben, die sich geändert haben
function kxFrisch(...Q){const n=document.createElement('template');n.innerHTML=pKxe();for(const q of Q){const a=$('#view '+q),b=n.content.querySelector(q);if(a&&b&&!a.isEqualNode(b))a.replaceWith(b)}}
function kxOpt(i){const x=UI.page.x,t=x.it[i];if(!t)return;UI.page.oi=i;const D=EXD(t.e);
  sheet(`<div class="psh"><h3>${esc(kxN(t.e))}</h3><span class="muted">Übung ${i+1} von ${x.it.length}</span></div><div class="list set flat"><div class="srow"><span class="sx">${D.t==='time'?'Sekunden':'Wiederholungen'} je Seite</span>${swBtn(t.s,'kxseite','Je Seite')}</div></div>
    <button type="button" class="opt" data-a="kxtausch"><span class="tx"><b>Übung tauschen</b></span>${ICO.right}</button><button type="button" class="btn danger" data-a="kxweg">Aus dem Komplex entfernen</button>`)}
// Verlauf: jede Säule eine Einheit, jeder Punkt eine Runde, die Farbe ist das Gewicht
function pKxd(){const id=UI.page.id,H=kxHist(id),nE=new Set(H.map(h=>h.s)).size,K=kxLib(id),n=(K||H[0]||{}).n||'Komplex',C=H.slice(0,8).reverse(),mx=Math.max(1,...C.map(h=>h.ok)),ab=Math.min(25,140/mx),p=Math.max(2,Math.min(21,ab*.84)),beide=new Set(C.map(h=>h.kb)).size>1,ein=h=>beide&&h.kb===1?' ein':'',LG=[...new Map(C.map(h=>[kxG(h),h])).values()].slice(-3);
  let h=`<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>${esc(n)}</h2>${K?`<button type="button" class="r txtbtn sec2" data-a="kxedit" data-id="${esc(id)}">Ändern</button>`:'<span></span>'}</div>`;
  if(!H.length)return h+`<div class="card glass empty">${ICO.kb}<b>Noch nie gemacht</b><span class="muted">Nach dem ersten Training siehst du hier Gewicht und Runden.</span></div>`;
  h+=`<div class="card glass"><div class="kpis kxk"><div class="kpi"><b>${H[0].kb===2?'2 × ':''}${fk(H[0].kg)}<small> kg</small></b><span>Zuletzt</span></div><div class="kpi"><b>${H[0].ok}</b><span>${H[0].ok===1?'Runde':'Runden'}</span></div><div class="kpi"><b>${nE}</b><span>${nE===1?'Einheit':'Einheiten'}</span></div></div></div>`;
  if(C.length>1)h+=`<div class="card glass stack" style="gap:14px"><div class="row between"><span class="label">Runden je Einheit</span><span class="kxle">${LG.map(k=>`<span class="${ein(k)}" style="--kb:${kxFarbe(k.kg)}"><i></i>${kxG(k)}</span>`).join('')}</span></div>
    <div class="kxch" role="img" aria-label="${C.map(k=>`${fmtShort(k.d)}: ${kxG(k)}, ${kxR(k.ok)}`).join('; ')}" style="--p:${p.toFixed(1)}px;--ab:${(ab-p).toFixed(1)}px">${C.map(k=>{const d=pdate(k.d);return `<div class="${ein(k)}" style="--kb:${kxFarbe(k.kg)}"><em>${d.getDate()}.${d.getMonth()+1}.</em>${'<i></i>'.repeat(k.ok)}</div>`}).join('')}</div></div>`;
  return h+`<div class="card glass stack" style="gap:0"><span class="label" style="margin-bottom:4px">Letzte Einheiten</span>${H.slice(0,12).map(k=>`<button type="button" class="kxv" data-a="wview" data-d="${k.d}" data-id="${esc(k.s)}"><span>${fmtShort(k.d)}</span><span class="r">${kxKbs(k,26)}<b>${kxG(k)} · ${kxR(k.ok)}</b></span></button>`).join('')}</div>`}

/* --- Eingaben und Aktionen --- */
function kxInput(el,commit){const P=UI.page,x=P&&P.t==='kxe'&&P.x,k=el.dataset.kx;if(!x)return true;
  if(k==='n')x.n=el.value.slice(0,24);
  else{const t=k==='kg'?x:x.it[+el.dataset.i],f=k==='kg'?'kg':'r',v=pnum(el.value);if(!t)return true;if(el._v==null)el._v=t[f]; // leer oder Unsinn: Es gilt, was vor dem Tippen da stand
    t[f]=!(v>0)?el._v:f==='kg'?Math.max(1,Math.min(200,Math.round(v*4)/4)):clampI(v,1,999,el._v);if(commit){el._v=null;el.value=f==='kg'?fk(x.kg):t.r}if(f==='kg')el.style.width=Math.max(2,el.value.length)+'ch';kxFrisch(f==='kg'?'.kxsegm':'.sec .cnt')}
  return true}
const kxNeu=()=>{const L=KX()[KX().length-1];return {n:'',kb:L?L.kb:2,kg:L?L.kg:16,rd:5,rest:90,it:[]}};
function kxOeffne(){const f=UI.page;if(f.m!=='add'&&f.m!=='wadd')return;back();const o={m:f.m,day:f.m==='add'?f.day:null};go(KX().length?{t:'kxs',...o}:{t:'kxe',id:null,x:kxNeu(),...o})}
// Komplex in den Trainingstag oder ins laufende Training, danach zurück dorthin
function kxDazu(K,f){UI.stack=UI.stack.filter(p=>!(p&&p.t==='kxs'));
  if(f.m==='wadd'){if(!UI.w){back();return}UI.w.it.push(kxItem(K));wPersist();back();wZeig(UI.w.it.length-1);if(!wFrei(UI.w))toast(`„${K.n}“ für heute hinzugefügt`);return}
  const D=TDAY(f.day);if(D){D.blocks.push(kxBau(K));touch('state')}back();toast(D?`„${K.n}“ hinzugefügt`:'Diesen Trainingstag gibt es nicht mehr.')}
function kxUebung(e,i){const x=UI.page.x,D=EXD(e),o=x.it[i],t=o||{i:newId(),r:0},alt=o&&EXD(o.e).t==='time';if(!o&&x.it.length>=KXU)return;
  t.e=e;if(!t.r||alt!==(D.t==='time'))t.r=D.t==='time'?30:5;if(kxSeite(e,x.kb))t.s=1;else delete t.s;if(!o)x.it.push(t);render()}
Object.assign(PAGES,{kxs:pKxs,kxe:pKxe,kxd:pKxd});
Object.assign(ACT,{
  pkkx:()=>kxOeffne(),
  kxok:el=>{const x=curW(el);if(x&&x.kx&&x.r<x.n)kxHaken(+el.dataset.i,x.r)},
  kxdot:el=>kxHaken(+el.dataset.i,+el.dataset.k),
  kxplus:el=>{const x=curW(el);if(!x||x.n>=60)return;x.n++;x.ok.push(false);x.r=kxOffen(x);wPersist();render()},
  kxminus:el=>{const x=curW(el);if(!x||x.n<2||x.ok[x.n-1])return;x.n--;x.ok.pop();if(x.tt)x.tt.length=Math.min(x.tt.length,x.n);x.r=kxOffen(x);sheet('');wPersist();render()},
  // Stift im Training: den Komplex selbst ändern, beim Bearbeiten einer alten Einheit nur diese
  kxset:el=>{const i=+el.dataset.i,x=curW(el);if(!x||!x.kx)return;const K=!UI.w.edit&&kxLib(x.kx.id);go({t:'kxe',id:K?K.id:null,wi:i,nur:K?0:1,b:K?clone(K):null,x:clone(K||normKx([kxVon(x)])[0])})},
  kxd:el=>{sheet('');go({t:'kxd',id:el.dataset.id})},
  kxedit:el=>{const K=kxLib(el.dataset.id);if(K)go({t:'kxe',id:K.id,b:clone(K),x:clone(K)})},
  kxneu:()=>{const f=UI.page;go({t:'kxe',id:null,x:kxNeu(),...(f.t==='kxs'?{m:f.m,day:f.day}:{})})},
  kxnimm:el=>{const K=kxLib(el.dataset.id);if(K)kxDazu(K,UI.page)},
  kxkb:el=>{const x=UI.page.x,n=+el.dataset.v;if(x.kb===n)return;x.it.forEach(t=>{const v=kxSeite(t.e,x.kb),z=kxSeite(t.e,n);if(v!==z&&!!t.s===v){if(z)t.s=1;else delete t.s}});x.kb=n;render()},
  kxst:el=>{const x=UI.page.x,d=+el.dataset.dir;if(el.dataset.k==='rd')x.rd=Math.max(1,Math.min(KXRD,x.rd+d));else x.kg=d>0?KXKG.find(g=>g>x.kg)||Math.min(200,x.kg+4):x.kg>52?x.kg-4:KXKG.slice().reverse().find(g=>g<x.kg)||x.kg;render()},
  kxopt:el=>kxOpt(+el.dataset.i),
  kxseite:el=>{const t=UI.page.x.it[UI.page.oi];if(!t)return;if(t.s)delete t.s;else t.s=1;el.classList.toggle('on',!!t.s);el.setAttribute('aria-checked',!!t.s);kxFrisch(`.kxz:nth-child(${UI.page.oi+1}) small`,'.sec .cnt')},
  kxtausch:()=>{const i=UI.page.oi;sheet('');go({t:'pick',m:'kxit',i,q:'',mu:''})},
  kxweg:()=>{const x=UI.page.x,i=UI.page.oi,[t]=x.it.splice(i,1);sheet('');render();toast(`${kxN(t.e)} entfernt`,()=>{x.it.splice(Math.min(i,x.it.length),0,t);render()})},
  kxmv:el=>{const L=UI.page.x.it,i=+el.dataset.i,j=i+ +el.dataset.dir;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];render()},
  kxsave:el=>{const f=UI.page,n=f.x.n.trim();if(!n&&!f.nur){toast('Gib dem Komplex einen Namen.');$('#kx-n')?.focus();return}if(!f.x.it.length){toast('Füge mindestens eine Übung hinzu.');return}
    if(!f.id&&!f.nur&&KX().length>=60){toast('Mehr als 60 Komplexe gehen nicht.');return}
    let K=normKx([{...f.x,n,id:f.id||f.x.id||'k-'+newId()}])[0];const x=f.wi!=null&&UI.w?UI.w.it[f.wi]:null,L=f.b&&kxLib(K.id),v=el.dataset.v;
    if(L&&!gleich(L,f.b)){const M=normKx([m3(f.b,K,L)])[0];if(M.it.length)K=M} // das andere Gerät hat ihn geändert, während die Seite offen war: beides gilt
    if(x&&x.kx&&x.kx.id===K.id){const F=x.ok.filter(Boolean).length,rd=f.b&&K.rd!==f.b.rd?K.rd:x.n;
      if(!f.nur&&F&&kxAnders(x,K)&&!v){sheet(`<div class="psh"><h3>Ab wann gilt das?</h3><span class="muted">${F===1?'1 Runde ist':F+' Runden sind'} schon geschafft.</span></div><button type="button" class="btn pri" data-a="kxsave" data-v="ab">Ab ${rd>F?'der nächsten Runde':'dem nächsten Training'}</button><button type="button" class="btn" data-a="kxsave" data-v="alle">Auch für die geschafften</button>`);return}
      sheet('');if(v==='ab')kxTeilen(f.wi,K,rd);else kxAuf(x,K,rd);wPersist()}
    if(!f.nur)kxSichern(K);if(f.m)kxDazu(K,f);else{back();if(v==='ab'&&UI.w&&UI.w.it[f.wi+1]?.kx?.id===K.id)wZeig(f.wi+1);toast(f.nur||f.id?'Gesichert':`„${n}“ angelegt`)}},
  kxraus:()=>{const f=UI.page,D=TDAY(f.day),i=D?D.blocks.findIndex(b=>b.id===f.bid):-1;if(i<0){back();return}const [b]=D.blocks.splice(i,1);ssClean(D.blocks);touch('state');back();toast('Entfernt',()=>{const L=TDAY(D.id)?.blocks;if(!L)return;L.splice(Math.min(i,L.length),0,b);touch('state');render()})},
  kxdel:el=>{const id=UI.page.id,i=KX().findIndex(k=>k.id===id);if(i<0){back();return}const inTag=(TR()?.days||[]).filter(D=>D.blocks.some(b=>kxKenn(b.id)===id)).length;
    if(!el.classList.contains('arm')){el.classList.add('arm');el.textContent=inTag?`Steht in ${inTag===1?'einem Trainingstag':inTag+' Trainingstagen'}. Wirklich löschen?`:'Wirklich löschen?';return}
    const L=KX().slice(),[K]=L.splice(i,1),weg=[];if(L.length)S.settings.kx=L;else delete S.settings.kx;
    TR()?.days.forEach(D=>{for(let j=D.blocks.length-1;j>=0;j--)if(kxKenn(D.blocks[j].id)===id)weg.unshift({d:D.id,j,b:D.blocks.splice(j,1)[0]});ssClean(D.blocks)});
    touch('state');UI.stack=UI.stack.filter(p=>!(p&&p.t==='kxd'&&p.id===id));back();
    toast(`„${K.n}“ gelöscht`,()=>{const L=KX().filter(k=>k.id!==id);L.splice(Math.min(i,L.length),0,K);S.settings.kx=L;for(const w of weg){const D=TDAY(w.d);if(D&&!D.blocks.some(b=>b.id===w.b.id))D.blocks.splice(Math.min(w.j,D.blocks.length),0,w.b)}touch('state');render()})}});
['kxok','kxdot'].forEach(a=>HAPTIC.add(a));
