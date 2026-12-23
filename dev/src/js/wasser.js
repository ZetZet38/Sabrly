/* ---------- Wasser ----------
   Gehört zur Ernährung: ein Glas auf Heute und eine schmale Zeile auf der Essen-Seite. Plus = ein Glas, langer Druck oder Tipp auf die Zeile = Fenster mit anderen Mengen.
   Daten in essen-daten.js: Gläser liegen als w neben den Einträgen des Tages, Getränke aus der Essensliste zählen von selbst mit (eTrunk). Ton wie beim Essen: neutral, kein Vorschlag, keine Mahnung. */
const fL=ml=>nf2.format(Math.round(ml/10)/100),wMenge=q=>q>=1000||q%500===0?fL(q)+' l':nf0.format(q)+' ml';
const GLS={o:7,u:43}; // Wasserstand voll und leer
// Ohne Ziel steigt das Glas mit jedem Schluck, wird aber nie ganz voll
const gStand=(ml,z)=>ml<=0?0:z?Math.min(1,ml/z):ml/(ml+1000);
function glas(p,id){const y=GLS.u-(GLS.u-GLS.o)*p;
  return `<svg class="glas" viewBox="0 0 40 48" aria-hidden="true"><defs><clipPath id="gl-${id}"><path d="M4 3l4 38.4q.4 3.6 4 3.6h16q3.6 0 4-3.6L36 3z"/></clipPath></defs><g clip-path="url(#gl-${id})"><path class="g" d="M0 0h40v48H0z"/>${p>0?`<g class="f" data-y="${y.toFixed(1)}"><path d="M-4 ${y.toFixed(1)}q6 -2.2 12 0t12 0t12 0t12 0V72H-4z"/></g>`:''}</g><path class="r" d="M4 3l4 38.4q.4 3.6 4 3.6h16q3.6 0 4-3.6L36 3"/></svg>`}
let GLV=null; // zuletzt gezeigter Stand, damit das Wasser von dort weitersteigt
function glasAnim(){const g=document.querySelector('#view .glas');if(!g)return;const f=g.querySelector('.f'),d=g.closest('[data-wd]').dataset.wd,y=f?+f.dataset.y:GLS.u,v=GLV&&GLV.d===d?GLV.y:y;GLV={d,y};
  if(!f||!f.animate||RM()||Math.abs(v-y)<.3)return;f.animate([{transform:`translateY(${(v-y).toFixed(1)}px)`},{transform:`translateY(${((y-v)*.08).toFixed(1)}px)`,offset:.62},{transform:'none'}],{duration:720,easing:'cubic-bezier(.3,.7,.2,1)'})}
const wPlus=d=>`<button type="button" class="mini wp" data-a="wasplus" data-lang="wasser" data-d="${d}" aria-label="${wMenge(eWEin().ml)} Wasser eintragen">${ICO.plus}</button>`;
// schmale Zeile auf der Essen-Seite
function wasserZeile(d){if(!wasserOn()||d>today())return '';const ml=eMl(d),z=eWEin().z;
  return `<section class="list ewz" id="e-wasser" data-wd="${d}"><button type="button" class="ewb" data-a="wasser" data-d="${d}" aria-label="Wasser, ${fL(ml)}${z?' von '+fL(z):''} Liter. Andere Mengen">${glas(gStand(ml,z),'e')}<b>Wasser</b><span class="num">${fL(ml)}<small>${z?' / '+fL(z):''} l</small></span></button>${wPlus(d)}</section>`}
// Karte auf Heute, unter der Schale
function wasserHeute(d){if(!wasserOn()||d>today())return '';const ml=eMl(d),z=eWEin().z,r=z?z-ml:0;
  return `<div class="hrow ehr" id="h-wasser" data-wd="${d}"><div class="top-r"><button type="button" class="ehb" data-a="wasser" data-d="${d}" aria-label="Wasser, andere Mengen"><span class="glb">${glas(gStand(ml,z),'h')}</span><span class="hname">${fL(ml)}${z?' von '+fL(z):''} l Wasser<small>${z?r>0?`noch ${fL(r)} l`:'Ziel erreicht':ml?'heute getrunken'.replace('heute',d===today()?'heute':'an dem Tag'):'Noch nichts eingetragen'}</small></span></button>${wPlus(d)}</div></div>`}

/* --- eintragen und zurücknehmen --- */
function wasAdd(d,q){const t=eNow(),id='w'+newId();eDayEnsure(d).w[id]=normGlas({t,a:t,q});touch(ekey(d));return id}
function wasWeg(d,id){const W=eDayEnsure(d).w,x=W[id];if(!x||x.x)return null;W[id]={t:eNow(),x:1};touch(ekey(d));return x}
function wasNeu(d,q){const id=wasAdd(d,q);render();toast(`${wMenge(q)} Wasser${d===today()?'':', '+eTagName(d)}`,()=>{wasWeg(d,id);render()})}

/* --- kleine Fenster --- */
const WMENG=[200,330,500,750];
function pWasser(){const f=FEN,E=eWEin(),d=f.d,L=eTrinken(d),ml=eMl(d),zeit=a=>iso(new Date(a))===d?`${pad(new Date(a).getHours())}:${pad(new Date(a).getMinutes())}`:'';
  return `${fenKopf('Wasser',`${d===today()?'':eTagName(d)+': '}${fL(ml)}${E.z?' von '+fL(E.z):''} l`)}
  <div class="wmen">${[...new Set([E.ml,...WMENG])].sort((a,b)=>a-b).map(q=>`<button type="button" class="${q===E.ml?'on':''}" data-a="wasq" data-q="${q}"><b class="num">${nf0.format(q)}</b><small>${q===E.ml?'dein Glas':'ml'}</small></button>`).join('')}</div>
  <div class="fel"><div class="fer"><label for="wa-q">Andere Menge</label><input class="fei wml" id="wa-q" data-ff="q" value="${esc(f.q||'')}" inputmode="numeric" placeholder="ml" maxlength="4" autocomplete="off" enterkeyhint="done"><button type="button" class="mini" data-a="wasq" aria-label="Menge eintragen">${ICO.plus}</button></div></div>
  ${L.length?`<div class="fel wli">${L.slice().reverse().map(x=>`<div class="fer"><span>${x.id?'Wasser':esc(x.n)}<small>${[zeit(x.a),x.id?'':'aus dem Essen'].filter(Boolean).join(', ')}</small></span><b class="num">${wMenge(Math.round(x.q))}</b>${x.id?`<button type="button" class="wdl" data-a="wasdel" data-id="${esc(x.id)}" aria-label="${wMenge(x.q)} löschen">${ICO.trash}</button>`:'<i class="wdl"></i>'}</div>`).join('')}</div>`:''}
  <button type="button" class="link quiet mid" data-a="wasset">Glas und Ziel ändern</button>`}
function pWSet(){const f=FEN;return `${fenKopf('Wasser','Getränke aus deiner Essensliste, zum Beispiel Kaffee oder Tee, zählen von selbst mit.')}
  <div class="fel"><div class="fer"><span>Wasser anzeigen</span>${swBtn(f.on,'wason','Wasser anzeigen')}</div>
  ${f.on?`<div class="fer"><label for="wa-g">Dein Glas</label><input class="fei wml" id="wa-g" data-ff="ml" value="${esc(f.ml)}" inputmode="numeric" maxlength="4" autocomplete="off" enterkeyhint="done"><em>ml</em></div>
  <div class="fer"><label for="wa-z">Ziel am Tag</label><input class="fei wml" id="wa-z" data-ff="z" value="${esc(f.z)}" inputmode="decimal" placeholder="keins" maxlength="5" autocomplete="off" enterkeyhint="done"><em>Liter</em></div>`:''}</div>
  ${fenFuss('wassave')}`}
Object.assign(ACT,{
  wasplus:el=>wasNeu(el.dataset.d,eWEin().ml),
  wasser:el=>fenster({t:'wasser',d:el.dataset.d,q:''}),
  wasq:el=>{const f=FEN;if(!f)return;const q=Math.round(eNum(el.dataset.q||f.q)||0);if(!q){$('#wa-q')?.focus();return}if(q>5000){toast('Höchstens 5 Liter auf einmal.');return}fenZu();wasNeu(f.d,q)},
  wasdel:el=>{const {d}=FEN,id=el.dataset.id,x=wasWeg(d,id);if(!x)return;fenBild();render();toast(`${wMenge(x.q)} gelöscht`,()=>{eDayEnsure(d).w[id]={...x,t:eNow()};touch(ekey(d));if(FEN&&FEN.t==='wasser')fenBild();render()})},
  wasset:()=>{const E=eWEin();fenster({t:'wset',on:E.on,ml:String(E.ml),z:E.z?fIn(E.z/1000):''})},
  wason:()=>{FEN.on=FEN.on?0:1;fenBild()},
  wassave:()=>{const f=FEN,ml=eNum(f.ml),r=eNum(f.z),z=r?r<50?r*1000:r:null;if(f.on&&!(ml>=20&&ml<=2000)){toast('Das Glas fasst zwischen 20 und 2000 ml.');return}if(f.on&&z&&(z<100||z>20000)){toast('Gib das Ziel in Litern ein, zum Beispiel 2,5.');return}
    ERN.g=normWasser({t:eNow(),on:f.on?1:0,ml:ml||250,z});touch('ern');fenZu();render();toast('Gesichert')}});
Object.assign(FENS,{wasser:pWasser,wset:pWSet});
for(const a of ['wasplus','wasq','wason'])HAPTIC.add(a);
