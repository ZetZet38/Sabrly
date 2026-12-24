/* ---------- Einstellungen: eine kurze Liste, jede Zeile führt genau eine Sache ---------- */
var NST=null; // Status-Dokument „notif“ aus Scriptable: {at: zuletzt geplant, until: letzte geplante Mitteilung, n}
const NUD=()=>{const n=S.settings.nudge;if(!n||typeof n!=='object')S.settings.nudge={on:true,at:1200};else if(!(n.at>=0&&n.at<1440))n.at=1200;return S.settings.nudge};
const notifOn=()=>!!((PS().on&&PS().notify)||NUD().on||S.settings.weekNotify!==false);
const notifAge=()=>{const t=NST&&Date.parse(NST.at||'');return t?(NOW()-t)/3600e3:null}; // Stunden seit der letzten Planung
// Warnen, wenn Scriptable seit über zwei Tagen nichts mehr geplant hat – sonst verstummen Mitteilungen unbemerkt
const notifWarn=()=>notifOn()&&notifAge()!=null&&notifAge()>48;
const topbar=(t,r)=>`<div class="ptopbar"><button type="button" class="hbtn glass" data-a="back" aria-label="Zurück">${ICO.left}</button><h2>${t}</h2><span class="r">${r||''}</span></div>`;
const swBtn=(on,a,l)=>`<button type="button" class="switch${on?' on':''}" data-a="${a}" role="switch" aria-checked="${!!on}" aria-label="${l}"></button>`;
const srow=(i,c,t,v,a,sub)=>`<button type="button" class="srow" ${a}><span class="si" style="--c:${c}">${ICO[i]}</span><span class="sx">${t}${sub?`<small>${sub}</small>`:''}</span><span class="sv">${v}</span>${ICO.right}</button>`;
// Darstellung liegt nur auf dem Gerät (localStorage), nicht im Konto: '' = wie das Handy
const themeOf=()=>{try{const v=localStorage.getItem('sabrly-theme');return v==='light'||v==='dark'?v:''}catch(e){return ''}};
function pMehr(){const P=PS(),th=themeOf(),pn=Object.values(S.plan.days||{}).reduce((a,b)=>a+b.length,0);
  return `${topbar('Einstellungen')}
  <div class="phero me"><button type="button" class="avatar big${PIC?' pic':''}" data-a="foto" aria-label="${PIC?'Profilbild ändern':'Profilbild hinzufügen'}">${PIC?'':initial()||ICO.user}<i class="cam">${cam}</i></button>${PIC?'':'<span class="muted">Tippe für ein Profilbild</span>'}</div>
  <div class="list set"><label class="srow" for="s-name"><span class="si" style="--c:var(--i-n)">${ICO.user}</span><span class="sx">Name</span><input class="tinput" id="s-name" data-set="userName" value="${esc(S.settings.userName)}" placeholder="Dein Vorname" maxlength="30" autocomplete="off" enterkeyhint="done"></label></div>
  <div class="list set">
    ${srow('mosque','var(--i-g)','Gebet',P.on?(P.city?esc(P.city.name):'Stadt wählen'):'Aus','data-a="spage" data-v="sgebet"')}
    ${srow('bell','var(--i-r)','Mitteilungen',notifWarn()?'<span style="color:var(--amber)">Pausiert</span>':notifOn()?(notifAge()==null?'Einrichten':'An'):'Aus','data-a="spage" data-v="snotif"')}
    ${srow('kachel','var(--i-b)','Widgets',WID?'Verbunden':'','data-a="spage" data-v="swidget"')}
    ${srow('book','var(--i-y)','Sätze und Verse',S.quotes.length||'Keine','data-a="spage" data-v="squote"')}
    ${srow('bowl','color-mix(in srgb,var(--i-y) 70%,var(--i-o))','Ernährung',ernOn()?'An':'Aus','data-a="spage" data-v="sessen"')}
    ${srow('cal','#07747C','Kalender',kOn()?'An':'Aus','data-a="spage" data-v="skal"','Schichtplan, Urlaub, Termine')}
    ${TR()?srow('gym','var(--i-o)','Training','','data-a="tset"'):''}
    ${S.plan.text||pn?srow('cal','var(--i-b)','Tagesplan',pn+(pn===1?' Eintrag':' Einträge'),'data-a="spage" data-v="splan"'):''}
  </div>
  <div class="list set" id="s-theme"><div class="srow"><span class="si" style="--c:var(--i-t)">${ICO.sun}</span><span class="sx">Darstellung<small>${th?'Gilt nur auf diesem Gerät.':'Hell oder dunkel, wie dein Handy.'}</small></span></div>
    <div class="segrow"><div class="seg">${[['','Automatisch'],['light','Hell'],['dark','Dunkel']].map(([v,n])=>`<button type="button" class="${th===v?'on':''}" data-a="theme" data-v="${v}" aria-pressed="${th===v}">${n}</button>`).join('')}</div></div>
    <div class="srow"><span class="si" style="--c:var(--i-b)">${ICO.play}</span><span class="sx">Animationen<small>${motionSub()}</small></span>${swBtn(!RM(),'motion','Animationen')}</div>
    ${srow('leiste','var(--i-g)','Leiste unten','','data-a="spage" data-v="sleiste"','Reihenfolge der Reiter')}</div>
  <div class="list set"><div class="srow"><span class="si" style="--c:var(--i-p)">${ICO.moon}</span><span class="sx">Tagesbeginn<small>${S.settings.dayStart?`Bis ${pad(S.settings.dayStart)}:00 zählt alles noch zum Vortag.`:'Bei Spätschicht später stellen.'}</small></span><div class="stepper" style="gap:6px"><button type="button" class="cbtn" data-a="ds" data-dir="-1" aria-label="Früher">−</button><b style="font-size:20px;min-width:46px">${pad(S.settings.dayStart)}:00</b><button type="button" class="cbtn" data-a="ds" data-dir="1" aria-label="Später">+</button></div></div></div>
  <div class="list set">${srow('sync','var(--i-n)','Konto und Backup','','data-a="spage" data-v="skonto"',USER?esc(USER.email||''):'Ohne Konto')}</div>`}
// Leiste unten: Reihenfolge der Reiter, liegt im Konto (settings.tabs). Die echte Leiste bleibt auf dieser Seite sichtbar.
function pSLeiste(){return `${topbar('Leiste unten')}
  <span class="hint">Zieh am Griff rechts. Oben in der Liste steht unten links.</span>
  <div class="hsortl" id="tabsl">${tabOrder().map(t=>`<div class="hsrow glass" data-t="${t}"><span class="tbi">${TABIC[t]}</span><span class="hname">${TABN[t]}</span><span class="hgrip" aria-label="${TABN[t]} verschieben">${GRIP}</span></div>`).join('')}</div>
  ${tabOrder().join()===tabStd().join()?'':'<button type="button" class="link quiet mid" data-a="tabstd">Standard wiederherstellen</button>'}`}
function tabMove(from,to){const L=tabOrder(),[m]=L.splice(from,1),A=S.settings.tabs||[];L.splice(to,0,m);for(const x of ['essen','kalender'])if(!L.includes(x)&&A.includes(x))L.splice(A.indexOf(x),0,x); // ausgeschaltete Reiter behalten ihren Platz
  S.settings.tabs=L;touch('state',300)}
function pSKonto(){return `${topbar('Konto und Backup')}
  <div class="card glass stack" style="gap:14px">${USER?`<div><span class="label">Angemeldet als</span><div class="pval">${esc(USER.email||'…')}</div></div>${syncHTML()}<button type="button" class="btn danger" data-a="alogout">Abmelden</button>`
    :auth?`<span class="hint">Mit Konto sind deine Daten gesichert und auf allen Geräten gleich. Deine bisherigen Einträge nimmst du mit.</span>${syncHTML()}<button type="button" class="btn pri" data-a="alogin">Konto erstellen oder anmelden</button>`
    :`<span class="hint">Der Server ist noch nicht eingerichtet. Deine Einträge werden auf diesem Gerät gespeichert.</span>${syncHTML()}`}</div>
  <section class="sec"><h2>Backup</h2><div class="card glass stack" style="gap:12px"><span class="hint">Alle Daten als Text, zum Beispiel für deine Notizen.</span>
    <div class="btns"><button type="button" class="btn" data-a="copy">Kopieren</button><button type="button" class="btn" data-a="impopen">Einfügen</button></div><div id="impbox"></div></div></section>`}
function pSPlan(){const pd=S.plan.days||{},n=Object.values(pd).reduce((a,b)=>a+b.length,0);
  return `${topbar('Tagesplan')}
  <div class="card glass stack" style="gap:12px"><span class="hint">Pro Tag eine Überschrift, darunter die Punkte. Erscheint jede Woche am jeweiligen Tag auf Heute.<br><code>Mo: 18:00 Unterricht; 21:00 Lesen</code></span>
    <textarea class="area" id="f-plan" placeholder="Mo: …" aria-label="Tagesplan">${esc(S.plan.text||'')}</textarea>
    <div class="btns"><button type="button" class="btn pri" data-a="planapply">Übernehmen</button>${n?'<button type="button" class="btn danger" data-a="planclear">Leeren</button>':''}</div></div>
  ${n?`<div class="card glass">${[0,1,2,3,4,5,6].filter(i=>pd[i]?.length).map(i=>`<div class="pday"><b>${DN[i]}</b><ul>${pd[i].map(it=>`<li>${it.t?`<span class="num">${esc(it.t)}</span>`:''}${esc(it.x)}</li>`).join('')}</ul></div>`).join('')}</div>`:''}`}
function pSQuote(){const Q=S.quotes,isV=UI.qType==='vers',dr=UI.qDraft,sugs=QSUG.filter(x=>!Q.some(q=>q.t===x));
  return `${topbar('Sätze und Verse')}
  ${Q.length?`<div class="card glass" style="padding:6px 16px"><ul class="qlist">${Q.map(q=>`<li><span class="qbody">${esc(q.t)}${q.src?`<small>${esc(q.src)}</small>`:''}</span><button type="button" class="nx" data-a="qdel" data-id="${esc(q.id)}" aria-label="Löschen">${ICO.x}</button></li>`).join('')}</ul></div>`:`<span class="hint" style="text-align:center">Jeden Tag steht einer davon auf Heute.</span>`}
  <div class="card glass stack" style="gap:12px"><div class="seg"><button type="button" class="${isV?'':'on'}" data-a="qtype" data-v="satz">Satz</button><button type="button" class="${isV?'on':''}" data-a="qtype" data-v="vers">Vers</button></div>
    <input class="tinput" id="q-text" data-qd="t" value="${esc(dr.t)}" placeholder="${isV?'Vers eingeben':'Dein Satz'}" aria-label="${isV?'Vers':'Satz'}" maxlength="400" autocomplete="off" enterkeyhint="done">
    ${isV?`<input class="tinput" id="q-src" data-qd="src" value="${esc(dr.src)}" placeholder="Quelle, z. B. Sure 94:5–6" aria-label="Quelle" maxlength="60" autocomplete="off" enterkeyhint="done">`:''}
    <button type="button" class="btn pri" data-a="qadd">${isV?'Vers hinzufügen':'Satz hinzufügen'}</button></div>
  ${sugs.length?`<section class="sec"><h2>Vorschläge</h2><div class="card glass" style="padding:4px 16px"><div class="sugs">${sugs.map(x=>`<button type="button" class="sug" data-a="qsug" data-i="${QSUG.indexOf(x)}"><span>${esc(x)}</span><b>${ICO.plus}</b></button>`).join('')}</div></div></section>`:''}`}
function pSGebet(){const P=PS(),x=prayerHabit(),t=today(),L=S.habits.filter(h=>!h.archived&&h.freq==='daily'&&h.labels&&h.labels.length===5);
  const tr=P.travel&&P.travel.until>=t?P.travel:null,tz=P.on?timesFor(t):null,z=tz&&pzParse(tz.s);
  return `${topbar('Gebet')}
  <div class="list set flat"><div class="srow"><span class="sx">Gebetszeiten nutzen</span>${swBtn(P.on,'pon','Gebetszeiten nutzen')}</div>
  ${P.on?`<button type="button" class="srow" data-a="pcity" data-m="home"><span class="sx">Stadt</span><span class="sv">${P.city?esc(P.city.name):'Wählen'}</span>${ICO.right}</button>
    ${tr?`<div class="srow"><span class="sx">Unterwegs<small>${esc(tr.name)} bis ${fmtShort(tr.until)}</small></span><button type="button" class="txtbtn sec2" data-a="ptend">Beenden</button></div>`:`<button type="button" class="srow" data-a="pcity" data-m="travel"><span class="sx">Unterwegs</span><span class="sv">Andere Stadt</span>${ICO.right}</button>`}
    <div class="srow"><span class="sx">Asr endet vor Maghrib</span><div class="stepper" style="gap:6px"><button type="button" class="cbtn" data-a="pbuf" data-dir="-5" aria-label="Weniger">−</button><b style="font-size:20px;min-width:62px">${P.buf} min</b><button type="button" class="cbtn" data-a="pbuf" data-dir="5" aria-label="Mehr">+</button></div></div>
    ${L.length>1?`<label class="srow" for="p-hab"><span class="sx">Gebets-Habit</span><select class="tinput" id="p-hab" data-pset="habit">${L.map(h=>`<option value="${h.id}"${x===h?' selected':''}>${esc(h.name)}</option>`).join('')}</select></label>`:''}`:''}</div>
  ${P.on&&!x?`<div class="card glass stack"><b>Es fehlt noch ein Gebets-Habit</b><span class="hint">Leg den Habit „Beten“ mit den fünf Gebeten an, dann erscheint die Gebetskarte auf Heute.</span><button type="button" class="btn pri" data-a="pmk">Beten anlegen</button></div>`:''}
  ${z?`<div class="card glass"><div class="ptimes">${[['Fajr',z.F],['Sonne',z.S],['Dhuhr',z.D],['Asr',z.A],['Maghrib',z.M],['Isha',z.I]].map(([n,m])=>`<span><small>${n}</small><b class="num">${hm(m)}</b></span>`).join('')}</div></div>`:P.on&&P.city?'<span class="hint">Zeiten werden geladen …</span>':''}
  ${P.on?`<span class="hint">Je früher du im Zeitfenster abhakst, desto mehr Prozent. Bei Fajr zählen die letzten 40 Minuten vor Sonnenaufgang am meisten. Halte ein Gebet gedrückt, um die Uhrzeit zu ändern oder „In der Moschee“ einzutragen. Offizielle Diyanet-Zeiten.</span>`:''}`}
function pSNotif(){const P=PS(),N=NUD(),age=notifAge(),old=age!=null&&age>48,u=NST&&NST.until?new Date(NST.until):null,ago=age==null?'':age<1?'gerade eben':age<48?`vor ${Math.round(age)} h`:`vor ${Math.round(age/24)} Tagen`;
  const auto=hm(N.at-15);
  return `${topbar('Mitteilungen')}
  <div class="nudge" style="--c:${age==null?'var(--faint)':old?'var(--amber)':'var(--ok-t)'}" data-st="${age==null?'neu':old?'alt':'ok'}"><span style="color:${age==null?'var(--muted)':'var(--c)'}">${ICO.bell}</span><span class="tx"><b>${age==null?'Noch nicht eingerichtet':old?`Seit ${Math.round(age/24)} Tagen nicht erneuert`:'Mitteilungen laufen'}</b>${age==null?'Mitteilungen schickt die App Scriptable für Sabrly.':`Zuletzt erneuert ${ago}.${u?` Geplant bis ${fmtShort(iso(u))}.`:''}`}</span></div>
  <div class="list set flat">
    ${P.on?`<div class="srow"><span class="sx">Gebete<small>Zum Beginn, dann alle 15 Min., bis du abhakst</small></span>${swBtn(P.notify,'pnotify','Gebets-Mitteilungen')}</div>`:''}
    <div class="srow"><span class="sx">Habits und Aufgaben<small>Täglich, solange etwas offen ist, und zu deinen Uhrzeiten</small></span>${swBtn(N.on,'nudge','Erinnerung an Habits und Aufgaben')}</div>
    ${N.on?`<label class="srow" for="n-at"><span class="sx">Tägliche Erinnerung um</span><input class="tinput" type="time" id="n-at" data-nat="1" value="${hm(N.at)}" style="width:auto"></label>`:''}
    ${TR()?`<div class="srow"><span class="sx">Laufendes Training<small>Ab 60 Minuten alle 15, falls du das Beenden vergisst</small></span>${swBtn(TR().rem!==false,'trem','Ans Beenden des Trainings erinnern')}</div>`:''}
    <div class="srow"><span class="sx">Woche planen<small>Sonntag um 18 Uhr mit kurzem Rückblick</small></span>${swBtn(S.settings.weekNotify!==false,'weeknotify','Sonntags-Erinnerung')}</div></div>
  <section class="sec"><h2>So bleiben sie zuverlässig</h2><div class="card glass stack" style="gap:12px"><span class="hint">Eine Automation erneuert die Mitteilungen jeden Tag im Hintergrund. Einmal einrichten, danach nie wieder daran denken.</span>
    <ol class="steps"><li>App „Kurzbefehle“ öffnen, unten „Automation“, dann „+“.</li><li>„Tageszeit“ wählen, ${auto} Uhr, täglich, „Sofort ausführen“.</li><li>„Neue leere Automation“, Aktion „Run Script“ von Scriptable hinzufügen.</li><li>Als Skript „Sabrly“ wählen, „Run In App“ ausschalten, bei „Parameter“ den Text <code>sync</code> eintragen.</li></ol>
    ${P.on&&P.notify?'<span class="hint">Tipp für die Gebete: Leg eine zweite Automation an, die bei „App“ startet, zum Beispiel wenn du WhatsApp öffnest. So verschwinden Erinnerungen bald, nachdem du in Sabrly abgehakt hast.</span>':''}
    ${TR()&&TR().rem!==false?'<span class="hint">Fürs Training: Leg dieselbe Automation noch einmal an, mit „Verlassen“ und der Adresse deines Gyms. Läuft das Training dann noch, erinnert dich dein iPhone auch gesperrt. In Sabrly selbst kommt die Erinnerung immer.</span>':''}</div></section>`}
Object.assign(PAGES,{mehr:pMehr,sgebet:pSGebet,snotif:pSNotif,squote:pSQuote,splan:pSPlan,skonto:pSKonto,sleiste:pSLeiste});
Object.assign(ACT,{
  settings:()=>go({t:'mehr'}),
  spage:el=>go({t:el.dataset.v}),
  motion:()=>{const an=RM();try{if(an===motionSys())localStorage.removeItem('sabrly-motion');else localStorage.setItem('sabrly-motion',an?'an':'aus')}catch(e){}if(window.setMotion)setMotion();render()},
  theme:el=>{const v=el.dataset.v;try{if(v)localStorage.setItem('sabrly-theme',v);else localStorage.removeItem('sabrly-theme')}catch(e){}if(window.setTheme)setTheme();render()},
  tabstd:()=>{delete S.settings.tabs;touch('state',300);render()},
  nudge:()=>{const n=NUD();n.on=!n.on;touch('state',200);render()},
  pmk:()=>{const t=TPL[0];S.habits.unshift(normHabit({...clone(t),id:'h-'+newId(),created:today()}));touch('state',200);render();toast('Beten angelegt')},
  gstat:()=>{UI.tab='habits';UI.page=null;UI.stack=[];UI.sel=null;render('enter');const g=$('#pstat');if(g)g.scrollIntoView({block:'start'});else window.scrollTo(0,0)}});
HAPTIC.add('nudge');
