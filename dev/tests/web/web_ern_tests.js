/* Ernährung: Rechnen mit festen Beispielen, Produktdaten, Eintragen, Rezepte, Tag/Woche, Schicht, Zeitumstellung, Offline, zwei Geräte, Export.
   Open Food Facts wird hier nachgebaut (window.__off), die Lebensmittelliste ist die echte aus essen/. Läuft mit Zeitzone Europe/Berlin. */
(async function(){
const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i!==''&&!c?' :: '+(typeof i==='string'?i:JSON.stringify(i)):''));
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw new Error('missing '+s);swallowUntil=0;el.click()};
const tip=(s,v,ch=true)=>{const el=q(s);if(!el)throw new Error('missing '+s);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));if(ch)el.dispatchEvent(new Event('change',{bubbles:true}))};
const cloud=k=>__store.get('users/u1/data/'+k),nah=(a,b,e=.05)=>Math.abs(a-b)<=e,frei=()=>{eLetzt={k:'',t:0}},pg=()=>UI.page&&UI.page.t;
const step=async(name,fn)=>{try{await fn()}catch(e){R.push('FAIL '+name+' :: EXCEPTION '+e.message+' '+String(e.stack).split('\n')[1])}frei()};
const start=(tab='essen')=>{UI.page=null;UI.stack=[];UI.tab=tab;UI.ed=null;UI.em=null;sheet('');render()};
// Nachbau von Open Food Facts; __off[Nummer] = Produkt, 'busy', 'weg' (kein Netz) oder fehlt
const echt=window.fetch.bind(window);window.__off={};window.__abfragen=[];
window.fetch=async(u,o)=>{u=String(u);if(!/openfoodfacts/.test(u))return echt(u,o);__abfragen.push(u);const J=(s,b)=>new Response(JSON.stringify(b),{status:s});
  if(/\/search\?/.test(u)){const f=[...new URL(u).searchParams.keys()].filter(k=>!['q','langs','page_size','fields'].includes(k));if(f.length||__off.suche==='422')return J(422,{detail:f})} // so streng wie das Original
  if(/\/search\?/.test(u))return J(200,{hits:[{code:'4008400402222',product_name:'Nutella',brands:['Ferrero'],nutriments:{'energy-kcal_100g':539}},{code:'4008400402222',product_name:'Nutella doppelt'}]});
  const c=u.match(/product\/(\d+)/)[1],p=__off[c];if(p==='weg')throw new TypeError('Load failed');if(p==='busy')return J(503,{});if(!p)return J(404,{status:'failure',result:{id:'product_not_found'}});return J(200,{status:'success',product:p})};
const N=(o,per='100g',src='packaging')=>({aggregated_set:{per,preparation:'as_sold',nutrients:Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v,source:src}]))},input_sets:[]});
const SKYR={code:'4006381333931',product_name:'Skyr Natur',brands:'Testmarke,Zwei',product_quantity:450,product_quantity_unit:'g',nutrition:N({'energy-kj':264,'energy-kcal':63,proteins:11,carbohydrates:4,sugars:4,fat:.2,'saturated-fat':.1,salt:.13})};
await wait(400);
const t=today(),y=addDays(t,-1),vorher=JSON.stringify(cloud('state')),monat=JSON.stringify(cloud(mkey(t)));

await step('Rechnen',async()=>{
  // 37 g eines Produkts mit 412 kcal, 23,5 g Protein, 51 g KH, 12,4 g Fett je 100 g
  const f=normFood({n:'Riegel',u:'g',v:[412,23.5,51,30,12.4,4,6,.5],st:[['Stück',37]]}),x=eEintrag(f,'u1',37,'');
  ok('37 g: 152,44 kcal',nah(ePart(x,0),152.44,.001),ePart(x,0));ok('37 g: 8,695 g Protein',nah(ePart(x,N_P),8.695,.001));ok('37 g: 18,87 g KH, 4,588 g Fett',nah(ePart(x,N_C),18.87,.001)&&nah(ePart(x,N_F),4.588,.001));
  const s=eEintrag(f,'u1',1,'Stück');ok('1 Stück = dieselben 37 g',s.q===37&&ePart(s,0)===ePart(x,0)&&fMenge(s)==='1 Stück (37 g)',fMenge(s));
  // Rezept mit vier Zutaten: 200 g Reis roh (351), 300 g Hähnchen roh (109), 15 g Öl (899), 100 g Zwiebel (30) = 702+327+134,85+30
  const z=[['Reis',200,351,7],['Hähnchen',300,109,24],['Öl',15,899,0],['Zwiebel',100,30,1.2]].map(([n,g,k,p])=>normEintrag({n,q:g,u:'g',v:[k,p,0,0,0,0,0,0]})),T=eSum(z);
  ok('Rezept: 1193,85 kcal im Topf',nah(T.s[0],1193.85,.001),T.s[0]);ok('Rezept: 87,2 g Protein',nah(T.s[N_P],87.2,.001),T.s[N_P]);ok('Rezept: 615 g roh',rezRoh(z)===615);
  const v=rezVals(z,850);ok('gekocht 850 g: 140,45 kcal je 100 g',nah(v[0],140.453,.001),v[0]);
  const r=normFood({n:'Topf',src:'rez',u:'g',v,z,w:850});ok('350 g davon: 491,59 kcal',nah(ePart(eEintrag(r,'r1',350,''),0),491.585,.01));ok('ein Viertel vom Topf = 212,5 g',eEintrag(r,'r1',.25,'Topf').q===212.5&&nah(ePart(eEintrag(r,'r1',.25,'Topf'),0),298.4625,.001));
  const o=normFood({n:'Topf',src:'rez',u:'x',v:rezVals(z,null),z,w:null}),h=eEintrag(o,'r2',.5,'Topf');ok('ohne Gewicht: halber Topf = 596,9 kcal',h.u==='x'&&nah(ePart(h,0),596.925,.001)&&fMenge(h)==='½ vom Topf',fMenge(h));
  ok('unbekannt ist nicht 0',eVals(['','x',null,undefined,0,'0,5'])[0]===null&&eVals([0])[0]===0&&eVals(['0,5'])[0]===.5);
  const u=eSum([x,normEintrag({n:'?',q:100,v:[50,null,1,1,1,1,1,1]})]);ok('fehlender Wert wird gezählt, nicht als 0 behauptet',u.unk[N_P]===1&&u.unk[0]===0&&nah(u.s[N_P],8.695,.001));
  ok('Rezept mit unbekanntem Wert bleibt unbekannt',rezVals([normEintrag({q:100,v:[50,null]})],100)[N_P]===null);
  ok('negative und kaputte Zahlen fallen weg',eNum('-5')===null&&eNum('abc')===null&&eNum('1.234,5')!==1234.5&&eNum(' 12,5 ')===12.5);
});
await step('Prüfen der Werte',async()=>{
  ok('stimmiges Etikett: kein Hinweis',eCheck([539,6.3,57.5,56.3,30.9,10.6,null,.107],'g',2252).length===0);
  ok('kJ als kcal eingetragen',eCheck([2252,6.3,57.5,56.3,30.9,10.6,null,.1],'g').includes('kj'));ok('kJ statt kcal unter 900 fällt an den Makros auf',eCheck([264,11,4,4,.2,.1,null,.1],'g').includes('makro'));
  ok('kcal und kJ widersprechen sich',eCheck([63,11,4,4,.2,.1,0,.1],'g',520).includes('kjk'));ok('mehr als 100 g Nährstoffe',eCheck([500,60,50,1,10,1,0,0],'g').includes('sum'));
  ok('Zucker über KH, gesättigt über Fett',eCheck([100,1,5,9,2,8,0,0],'g').join().includes('zucker,fett'));ok('Butter und Öl sind in Ordnung',!eCheck([899,0,0,0,99.9,14,0,0],'g').length&&!eCheck([741,.7,.6,.6,83.2,50,0,0],'g').length);
  ok('fehlende Makros: keine Behauptung',!eCheck([350,null,70,null,1,null,null,null],'g').length);
});
await step('Barcode-Nummern',async()=>{
  ok('EAN-13 und EAN-8 gültig',['4008400402222','20724696','5449000000996','4061458004688','96385074'].every(eanOk));ok('Zahlendreher fällt auf',!eanOk('4008400402212')&&!eanOk('4080400402222')&&!eanOk('20724697'));
  ok('falsche Länge',!eanOk('123')&&!eanOk('123456789')&&!eanOk(''));ok('Leerzeichen und UPC',eanNorm('4 008400 402222')==='4008400402222'&&eanNorm('036000291452')==='0036000291452'&&eanOk('0036000291452'));
});
await step('Produktdaten lesen',async()=>{
  const {f,kj}=offFood(SKYR);ok('Werte übernommen',f.v[0]===63&&f.v[N_P]===11&&f.v[N_S]===.1&&f.v[N_N]===.13&&kj===264,f.v);ok('Ballaststoffe fehlen: unbekannt',f.v[N_B]===null);ok('Name, Marke, Packung',f.n==='Skyr Natur'&&f.br==='Testmarke'&&f.st[0][0]==='Packung'&&f.st[0][1]===450);
  ok('nur kJ angegeben: umgerechnet',offFood({product_name:'a',nutrition:N({'energy-kj':1000})}).f.v[0]===239);ok('Getränk in ml',offFood({product_name:'Cola',product_quantity:1000,product_quantity_unit:'ml',serving_quantity:330,serving_quantity_unit:'ml',nutrition:N({'energy-kcal':42})}).f.u==='ml');
  ok('geschätzte Werte zählen nicht',offFood({product_name:'a',nutrition:N({'energy-kcal':100,fiber:3},'100g','estimate')}).f.v[N_B]===null);ok('ohne Nährwerte: alles unbekannt',offFood({product_name:'a'}).f.v.every(x=>x===null));ok('ohne Namen',offFood({brands:'',nutrition:N({})}).f.n==='Produkt ohne Namen');
});
await step('zuerst aus',async()=>{
  ok('kein Reiter, keine Zeile, keine Daten',!q('#tab-essen')&&!q('#h-essen')&&qa('.tab').length===4&&!cloud('ern')&&!ernOn());ok('nichts geladen, nichts abgefragt',EDB===null&&!window.ZXingWASM&&!__abfragen.length);
  click('[data-a="settings"]');const z=q('[data-a="spage"][data-v="sessen"]');ok('Zeile in den Einstellungen: Aus',z&&z.textContent.includes('Ernährung')&&z.textContent.includes('Aus'));click(z);
  ok('Seite: nur der Schalter',qa('.switch').length===1&&!q('[data-a="eziele"]')&&!q('[data-a="ecsv"]'));click('[data-a="eon"]');for(let i=0;i<60&&(!(cloud('ern')?.on>0)||eSichOffen());i++)await wait(50);
  ok('an: fünf Reiter',ernOn()&&qa('.tab').length===5&&!!q('#tab-essen'));ok('Schalter im Konto',cloud('ern')?.on>0);
  ok('vorher gesichert',JSON.stringify(__store.get('users/u1/backup/vor-ernaehrung-state'))===JSON.stringify(clone(S))&&!!__store.get('users/u1/backup/vor-ernaehrung-'+mkey(t)));
});
await step('Ziele',async()=>{
  click('#tab-essen');ok('fragt nach den Zielen, schlägt nichts vor',q('.ezf')&&/Ziele/.test(q('.ezf').textContent)&&!/\d/.test(q('.ezf').textContent)&&!ERN.z);ok('Ton der Seite',document.documentElement.dataset.tone==='safran');
  click('[data-a="eziele"]');ok('alle Felder leer',qa('[data-ez]').length===4&&qa('[data-ez]').every(e=>!e.value));tip('#z-ak','2300');tip('#z-ap','160');tip('#z-ac','230');tip('#z-af','75');ok('Summe der Makros steht dabei',/2\.235/.test(q('#zs-a').textContent),q('#zs-a').textContent);
  click('[data-a="ezsave"]');for(let i=0;i<60&&!(cloud('ern')&&cloud('ern').z);i++)await wait(50);ok('gesichert',ERN.z.k===2300&&ERN.z.f===75&&JSON.parse(cloud('ern').z).p===160&&!q('.ezf'));ok('Anzeige mit Ziel',q('.ek').textContent.includes('kcal von 2.300'));
});
await step('neues Produkt über die Nummer',async()=>{
  __off['4006381333931']=SKYR;start();click('.eact .es');await wait(60);ok('Scanner-Seite mit Ersatzwegen',pg()==='escan'&&!!q('#sc-nr')&&!!q('#sc-foto'));
  tip('#sc-nr','4006381333932');click('[data-a="scnr"]');ok('Tippfehler wird erkannt',pg()==='escan'&&/Ziffer/.test(q('#sc-nre').textContent),q('#sc-nre').textContent);tip('#sc-nr','40063');click('[data-a="scnr"]');ok('zu kurz',/5 Ziffern/.test(q('#sc-nre').textContent));
  tip('#sc-nr','4006381333931');click('[data-a="scnr"]');await wait(120);ok('Produkt da',pg()==='emenge'&&q('.ehd h2').textContent==='Skyr Natur'&&q('.ehd .muted').textContent==='Testmarke · 63 kcal je 100 g',q('#view').textContent.slice(0,80));
  ok('Abfrage nennt die App und nichts über dich',__abfragen.length===1&&/app_name=Sabrly/.test(__abfragen[0])&&!/z@x|u1\b/.test(__abfragen[0]));
  if(UI.page.s)click('[data-a="eeinh"][data-s=""]');tip('#em-q','150');ok('Vorschau: 95 kcal, 17 g Protein',/^95/.test(q('.evk b').textContent)&&q('.evm .em-p b').textContent.startsWith('17'),q('#em-v').textContent);
  frei();click('[data-a="esave"]');await wait(900);const L=eList(t);ok('eingetragen',L.length===1&&L[0].q===150&&L[0].r==='b4006381333931'&&UI.tab==='essen'&&!UI.page);
  const c=Object.values(cloud('e-'+t.slice(0,7)).days[t].e);ok('im Konto genau einmal, als Text',c.length===1&&typeof c[0]==='string'&&JSON.parse(c[0]).n==='Skyr Natur');ok('Produkt gemerkt',JSON.parse(cloud('ern').p['b4006381333931']).la[0]===150);
  ok('Kopf zeigt 95',q('.ek b').textContent==='95',q('.ek b').textContent);
});
await step('bekanntes Produkt',async()=>{
  start();click('.eact .ee');await wait(40);ok('steht unter Zuletzt mit letzter Menge',q('#e-list .ef b').textContent==='Skyr Natur'&&/150 g, 95 kcal/.test(q('#e-list .ef small').textContent),q('#e-list').textContent);
  const p=q('#e-list [data-a="eplus"]');click(p);click(p);click(p);await wait(30);ok('dreimal schnell getippt: einmal eingetragen',eList(t).length===2,eList(t).length);ok('man bleibt auf der Liste',pg()==='ein');
  click('#toast .undo');await wait(30);ok('rückgängig',eList(t).length===1);frei();
  eCode('4006381333931',UI.page);await wait(60);ok('zweiter Scan fragt nicht mehr im Netz',pg()==='emenge'&&__abfragen.length===1);ok('letzte Menge vorgeschlagen',UI.page.q==='150'&&UI.page.s==='');
  // doppelt auf Sichern
  const b=q('[data-a="esave"]');click(b);if(b.isConnected)click(b);ACT.esave&&pg()==='emenge'&&ACT.esave();await wait(30);ok('doppelt Sichern: einmal eingetragen',eList(t).length===2,eList(t).length);
});
await step('Etikett korrigieren',async()=>{
  const id='b4006381333931';start();ACT.ein({dataset:{}});click('#e-list [data-a="enimm"]');click('[data-a="efood"]');ok('Formular mit den Werten',pg()==='efood'&&q('#ef-0').value==='63'&&q('#ef-6').value==='');
  tip('#ef-1','12,5');tip('#ef-0','280');ok('Hinweis: kJ oder kcal',/kcal passen nicht/.test(q('#ef-w').textContent));click('[data-a="efen"][data-v="kj"]');ok('Umschalten rechnet um',q('#ef-0').value==='1172');tip('#ef-0','285');click(q('.ptopbar [data-a="efsave"]'));await wait(40);
  ok('korrigiert: 285 kJ = 68 kcal',eFood(id).v[0]===68&&eFood(id).v[N_P]===12.5&&eFood(id).ok===1,eFood(id).v);ok('zurück bei der Menge mit neuen Werten',pg()==='emenge'&&UI.page.f.v[0]===68);
  ok('frühere Einträge bleiben, wie sie waren',eList(t)[0].v[0]===63);
  ERN.p[id].t=1;start();ACT.ein({dataset:{}});const n=__abfragen.length;eCode('4006381333931',UI.page);await wait(80);ok('eigene Werte werden nie überschrieben',eFood(id).v[0]===68&&__abfragen.length===n);
  // unkorrigiertes Produkt wird nach 90 Tagen im Hintergrund aufgefrischt
  ERN.p['b20724696']=normFood({t:1,n:'Alt',v:[1],src:'off',fav:1,la:[30,'']});__off['20724696']={product_name:'Mandeln',nutrition:N({'energy-kcal':621,proteins:24,carbohydrates:5,fat:53})};UI.page={t:'ein',d:t,m:'f',q:'',tab:'z'};eCode('20724696',UI.page);await wait(80);ok('altes Produkt aufgefrischt, Favorit und Menge bleiben',eFood('b20724696').v[0]===621&&eFood('b20724696').fav===1&&eFood('b20724696').la[0]===30);
});
await step('Produkt fehlt, Netz weg, Datenbank voll',async()=>{
  start();ACT.ein({dataset:{m:'a'}});eCode('4000417025005',UI.page);await wait(80);ok('fehlt: Weg zum Abtippen',pg()==='esuch'&&/fehlt noch/.test(q('#view').textContent)&&!!q('[data-a="efneu"]'));
  click('[data-a="efneu"]');tip('#ef-n','Eigenes Müsli');tip('#ef-0','375');tip('#ef-4','6');tip('#ef-2','62');tip('#ef-1','11');tip('#ef-p1','45');frei();click('.ptopbar [data-a="efsave"]');await wait(40);
  const f=eFood('b4000417025005');ok('von Hand angelegt',f&&f.ok===1&&f.v[0]===375&&f.v[N_Z]===null&&f.st[0][1]===45&&pg()==='emenge'&&UI.page.s==='Portion',f);frei();click('[data-a="esave"]');await wait(30);const L=eList(t,'a').filter(x=>x.r==='b4000417025005');ok('1 Portion = 45 g, beim Abendessen',L.length===1&&L[0].q===45&&L[0].s[1]==='Portion');
  __off['4061458004688']='weg';ACT.ein({dataset:{}});eCode('4061458004688',UI.page);await wait(60);ok('Fehler verständlich',pg()==='esuch'&&/Keine Antwort|Kein Internet/.test(q('#view').textContent));__off['4061458004688']='busy';click('[data-a="ecode"]');await wait(60);ok('ausgelastet',/ausgelastet/.test(q('#view').textContent));
  start();ACT.ein({dataset:{}});eCode('2012345678900',UI.page);await wait(60);ok('Waagen-Etikett: Hinweis auf Suche nach Namen',/Waage/.test(q('#view').textContent));
  offT.p=Array(12).fill(Date.now());const n=__abfragen.length;ok('höchstens 12 Abfragen je Minute',(await offGet('5449000000996')).st==='busy'&&__abfragen.length===n);offT.p=[];
});
await step('Suche',async()=>{
  await edbLoad();ok('Lebensmittelliste geladen',Object.keys(EDB.byId).length>6000&&EDB.L.length<3000&&/Max Rubner-Institut/.test(EDB.q));const S1=x=>eSuche(x).db[0]?.n||'';
  for(const [a,b] of [['reis','Reis'],['Ei','Ei'],['apfel','Apfel'],['lahmacun','Lahmacun'],['mercimek','Mercimek çorbası'],['hähnchenbrust','Hähnchenbrust'],['simit','Simit'],['milch','Milch, 3,5 %']])ok('Suche „'+a+'“',S1(a)===b,S1(a));
  ok('auch ohne Umlaute',eSuche('haehnchendoener').db.length>0&&eSuche('kase').db.length>3);ok('Börek',/b[öo]re/.test(S1('borek')),S1('borek'));ok('Döner im Brot dabei',eSuche('döner').db.some(x=>/^Döner im Brot/.test(x.n)));const n=__abfragen.length;start();click('.eact .ee');tip('#e-q','reis',false);await wait(30);ok('beim Tippen keine Abfrage im Netz',__abfragen.length===n&&qa('#e-list .ef').length>3&&q('#e-tabs').hidden);
  click('[data-a="eoff"]');await wait(60);ok('Fertigprodukte erst auf Tipp, ohne Doppelte',__abfragen.length===n+1&&qa('#e-list [data-a="ecode"]').length===1);__off.suche='422';const f422=await offSuche('x');delete __off.suche;ok('abgelehnte Suche ist ein Fehler, nicht „nichts gefunden“',f422.st==='err');
  const r=EDB.L.find(x=>x.n==='Reis');click(`[data-a="edb"][data-id="${r.zs[0].id}"]`);ok('roh oder gekocht muss man wählen',pg()==='emenge'&&UI.page.wahl===true&&/Roh gewogen oder schon zubereitet/.test(q('#view').textContent)&&!eMengeE(UI.page));
  const tf=EDB.L.find(x=>x.n==='Thunfisch, Dose');ACT.ein({dataset:{}});UI.page.q='thunfisch dose';render();ACT.edb({dataset:{id:tf.zs[0].id}});ok('Sorte statt „gewogen“, wenn es nicht ums Kochen geht',/Welche Sorte war es/.test(q('#view').textContent)&&!/gewogen/i.test(q('#view').textContent));ACT.ein({dataset:{}});UI.page.q='reis';render();click(`[data-a="edb"][data-id="${r.zs[0].id}"]`);
  const S=/schwein(?!eohr)|(?<!ohne )speck|schinken|salami|bacon|gelatine|blutwurst|pferd|eisbein|kassel|fleischk[äa]s|mettw/i;const NN=Object.values(EDB.byId).map(x=>zName(x.it,x.z)),da=(R,ohne)=>NN.filter(n=>R.test(n)&&!ohne.test(n)),s1=da(S,/Rind|Geflügel|Pute|vega|soja/i);ok('kein Schwein und nichts Ähnliches in der Liste',!s1.length,s1.slice(0,8));
  const s2=da(/kaninchen|hirsch|\breh|\bhasen?\b|hasen(braten|pfeffer|ragout)|fasan|wildente|rentier/i,/Wiener Boden|Sandmasse|Hirschhornsalz/),s3=da(/^(Pils|Bier |Alt|Kölsch|(Weiß|Rot|Rose)wein [a-z]|Weißwein-Schorle|Sekt|Whisk|Wodka|Rum |Cocktail,|Eierlikör$|Glühwein|Radler)|\(Getränk\) mit Alkohol/,/alkoholfrei|0,0/);ok('kein Wild',!s2.length,s2.slice(0,8));ok('keine alkoholischen Getränke',!s3.length,s3.slice(0,8));ok('Tiramisu und Meeresfrüchte bleiben',NN.some(n=>/Tiramisu.*Likör/.test(n))&&NN.some(n=>/^Garnele/.test(n))&&NN.some(n=>/Bier.*alkoholfrei/.test(n)));
  ok('auch nicht bei Fertigprodukten aus dem Netz',!offOk('Brötchen mit Fleischkäse')&&!offOk('Schinken Pizza')&&offOk('Putenschinken')&&offOk('Vegane Salami')&&offOk('Helal Sucuk')&&offOk('Vollkornbrot'));ok('auch kein Wild und kein Alkohol, aber Osterhase und Weinessig',['Hirschgulasch','Rehrücken','Rotwein trocken','Weizenbier','Wodka','Pils 0,5 l','Bier'].every(n=>!offOk(n))&&['Goldhase Schokolade','Weinessig','Pils alkoholfrei','Rum Trauben Nuss Schokolade','Weinblätter','Ginger Ale','Biersauce'].every(offOk),['Hirschgulasch','Rehrücken','Rotwein trocken','Weizenbier','Wodka','Pils 0,5 l','Bier','Goldhase Schokolade','Weinessig','Pils alkoholfrei','Rum Trauben Nuss Schokolade','Weinblätter','Ginger Ale','Biersauce'].map(n=>n+':'+offOk(n)).join(' '));
  frei();click('.ptopbar [data-a="esave"]');ok('ohne Wahl wird nichts eingetragen',pg()==='emenge');const g=r.zs.find(z=>z.l==='gekocht');click(`[data-a="ezust"][data-id="${g.id}"]`);tip('#em-q','200');ok('200 g gekocht ≠ 200 g roh',nah(ePart(eMengeE(UI.page),0),g.v[0]*2)&&g.v[0]<r.zs[0].v[0]/2);frei();click('.ptopbar [data-a="esave"]');await wait(30);ok('steht mit Zustand da',eList(t).some(x=>x.n==='Reis, gekocht'&&x.q===200));
  ACT.ein({dataset:{}});UI.page.q='reis';render();ok('beim nächsten Mal steht es oben, die Sorte nicht doppelt',q('#e-list .ef .en').dataset.id===g.id&&!q(`[data-a="edb"][data-id="${r.zs[0].id}"]`));click('#e-list .ef .en');ok('beim nächsten Mal ist gekocht vorgewählt',UI.page.id===g.id&&!UI.page.wahl&&UI.page.q==='200'&&!!q(`[data-a="ezust"][data-id="${r.zs[0].id}"]`));
  start();ACT.ein({dataset:{m:'m'}});UI.page.q='lahmacun';render();click('#e-list [data-a="edb"]');ok('Gericht: geschätzt, mit Größen',UI.page.f.c===1&&UI.page.f.st.length>=2&&/ca\./.test(q('.evk').textContent)&&/Öl und Butter/.test(q('#view').textContent));frei();click('.ptopbar [data-a="esave"]');await wait(30);ok('Summe mit „ca.“',/ca\./.test(q('.ek b').textContent));
});
await step('Stück zählen ohne Obergrenze',async()=>{
  const n=eList(t).length,mit=()=>q('[data-a="eqpm"][data-v="1"]'),weg=()=>q('[data-a="eqpm"][data-v="-1"]'),z=()=>UI.page.q;start();ACT.ein({dataset:{m:'f'}});UI.page.q='ei';render();click('#e-list [data-a="edb"]');const k=qa('[data-a="ezust"]').find(b=>b.textContent==='gekocht');if(k)click(k);
  ok('Ei: 1 bis 6 zum Antippen, dazu weniger und mehr',UI.page.s==='Größe M'&&z()==='1'&&qa('.eqs button').map(b=>b.textContent).join('')==='123456'&&!!mit()&&!!weg(),[UI.page.s,z(),qa('.eqs button').length]);
  click('.eqs [data-q="6"]');for(let i=0;i<2;i++)click(mit());ok('8 Eier',z()==='8'&&q('#em-q').value==='8'&&eMengeE(UI.page).q===416,z());click(q('[data-a="eeinh"][data-s="Größe L"]'));ok('andere Größe, gleiche Zahl',z()==='8'&&eMengeE(UI.page).q===480,z());
  tip('#em-q','1,5');click(weg());ok('1,5 − 1 = ein halbes, tiefer geht es nicht',z()==='0,5',z());click(weg());ok('bleibt beim halben',z()==='0,5');click(mit());ok('vom halben zum ganzen',z()==='1');tip('#em-q','');click(mit());ok('leeres Feld: eins',z()==='1');
  for(let i=0;i<6;i++)click(mit());frei();click('.ptopbar [data-a="esave"]');await wait(30);const x=eList(t,'f').find(x=>/^Ei/.test(x.n));ok('7 Eier eingetragen',eList(t).length===n+1&&x&&x.q===420&&x.s[0]===7,x);eWeg([{d:t,id:x.id}]);render();
  start();ACT.ein({dataset:{m:'f'}});ACT.enimm({dataset:{id:x.r}});ok('beim nächsten Mal wieder 7',z()==='7');click('[data-a="eeinh"][data-s=""]');ok('Gramm ohne − und +',z()==='420'&&!mit()&&qa('.eqs button')[0].textContent==='50',z());start()});
await step('Suche: eine Zeile je Sorte',async()=>{
  const li=['gruen','petrol','pflaume','blau','rot','safran'].map(x=>{const e=document.createElement('i');e.dataset.tone=x;document.body.append(e);const L=['--l1','--l2'].map(k=>getComputedStyle(e).getPropertyValue(k));e.remove();return x+L.map(l=>l&&+l.match(/at (-?[\d.]+)%/)[1]<50?' links':'').join('')});ok('das Licht im Verlauf sitzt auf jeder Seite rechts',!li.some(x=>/links/.test(x)),li);
  const Z=()=>qa('#e-list .en b').map(e=>e.textContent),such=x=>{ACT.ein({dataset:{m:'f'}});UI.page.q=x;render()};start();such('brötchen');ok('erst acht Treffer, Alltag zuerst',Z().length===8&&Z()[0]==='Weizenbrötchen'&&new Set(Z()).size===8&&!Z().some(n=>/ mit (Sesam|Mohn|Quark)/.test(n)),Z());ok('zeigt, dass es Sorten gibt',/^\d+ Sorten$/.test(q('#e-list .en small').textContent));
  click('[data-a="eganz"]');ok('der Rest auf Tipp',Z().length>15&&!q('[data-a="eganz"]'));tip('#e-q','brot',false);ok('neue Suche wieder kurz',Z().length===8&&!!q('[data-a="eganz"]'));
  const w=EDB.L.find(x=>x.n==='Weizenbrötchen');such('brötchen');click(`[data-a="edb"][data-id="${w.zs[0].id}"]`);const C=()=>qa('[data-a="ezust"]').map(b=>b.textContent);ok('ohne Zusatz ist vorgewählt, nichts zu beantworten',!UI.page.wahl&&q('[data-a="ezust"].on').textContent==='normal'&&UI.page.s==='Stück');ok('übliche Sorten zur Wahl',C().length>=6&&C().length<w.zs.length&&C().includes('mit Sesam'),C());click('[data-a="ezalle"]');ok('und alle auf Tipp',C().length===w.zs.length);
  const s=w.zs.find(z=>z.l==='mit Sesam');click(`[data-a="ezust"][data-id="${s.id}"]`);ok('Stück bleibt',UI.page.s==='Stück'&&nah(ePart(eMengeE(UI.page),0),s.v[0]/2));frei();click('.ptopbar [data-a="esave"]');await wait(30);ok('steht mit vollem Namen da',eList(t,'f').some(x=>x.n==='Weizenbrötchen mit Sesam'));
  for(const x of ['roggenbrötchen mohn','mohn roggenbrötchen']){such(x);ok('Sorte direkt gesucht: '+x,Z()[0]==='Roggenbrötchen mit Mohn',Z());click('#e-list [data-a="edb"]');ok('und gleich gewählt',q('[data-a="ezust"].on').textContent==='mit Mohn'&&!UI.page.wahl)}
  ok('zusammengeschrieben geht auch',eSuche('sesambrötchen').db.some(x=>x.n==='Roggenbrötchen mit Sesam'));{let n=0;const alt=eSuche1;eSuche1=(...a)=>{n++;return alt(...a)};const R=eSuche('schokoladenpuddingpulverxyz');eSuche1=alt;ok('Unbekanntes wird nicht zwanzigmal gesucht',!R.db.length&&!R.own.length&&n<=2,n)}such('brötchen');ok('Gegessenes ganz oben',Z()[0]==='Weizenbrötchen mit Sesam'&&!Z().includes('Weizenbrötchen'),Z());
  const br=EDB.L.find(x=>x.n==='Birne'),td=br.zs.find(z=>/getrocknet/.test(z.l));ok('Stückgewicht nur, wo es passt',edbFood(br.zs[0].id).st.length>0&&!edbFood(td.id).st.length);
  ok('jede Fassung hat Namen und Beschriftung',Object.values(EDB.byId).every(({it,z})=>zName(it,z).trim()&&!/undefined|¦|@/.test(zName(it,z)+z.l)&&(z.l||it.zs[0]===z)),Object.values(EDB.byId).filter(({it,z})=>!z.l&&it.zs[0]!==z).slice(0,5).map(({it,z})=>zName(it,z)));
  ok('in keiner Sorte zweimal dieselbe Beschriftung',!EDB.L.filter(it=>new Set(it.zs.map(z=>z.l)).size<it.zs.length).length,EDB.L.filter(it=>new Set(it.zs.map(z=>z.l)).size<it.zs.length).slice(0,12).map(it=>it.n+': '+it.zs.map(z=>z.l).filter((l,i,A)=>A.indexOf(l)<i)));
  for(const x of eList(t,'f'))if(/Sesam/.test(x.n))eWeg([{d:t,id:x.id}]);UI.page=null;UI.stack=[];render()});
await step('nur Kalorien',async()=>{
  start();ACT.ein({dataset:{m:'a'}});tip('#e-q','Hochzeit',false);click('[data-a="efrei"]');ok('Name übernommen',q('#er-n').value==='Hochzeit');frei();click('.ptopbar [data-a="efrs"]');ok('ohne kcal kein Eintrag',pg()==='efrei');tip('#er-0','900');frei();click('.ptopbar [data-a="efrs"]');await wait(30);
  const x=eList(t,'a').find(x=>x.n==='Hochzeit');ok('900 kcal, geschätzt, Protein unbekannt',x&&ePart(x,0)===900&&x.c===1&&ePart(x,N_P)===null);ok('Kopf sagt, dass Protein mindestens so hoch ist',/≥/.test(q('.emac .em-p b').textContent));
  click(`[data-a="eedit"][data-id="${x.id}"]`);ok('bearbeiten öffnet dieselbe Seite',pg()==='efrei'&&q('#er-0').value==='900');tip('#er-0','1100');frei();click('.ptopbar [data-a="efrs"]');await wait(30);ok('geändert, nicht doppelt',eList(t,'a').filter(x=>x.n==='Hochzeit').length===1&&ePart(eDay(t).e[x.id],0)===1100);click('#toast .undo');ok('Änderung zurück',ePart(eDay(t).e[x.id],0)===900);
});
await step('ändern, verschieben, löschen',async()=>{
  start();const x=eList(t).find(x=>x.n==='Skyr Natur'),n=eList(t).length;click(`.en[data-id="${x.id}"]`);ok('eigener Wert des Eintrags',pg()==='emenge'&&UI.page.f.v[0]===63&&UI.page.q==='150');tip('#em-q','200');click(`[data-a="emw"][data-m="s"]`);frei();click('.ptopbar [data-a="esave"]');await wait(30);ok('Menge und Mahlzeit geändert',eDay(t).e[x.id].q===200&&eDay(t).e[x.id].m==='s'&&eList(t).length===n);
  click(`.en[data-id="${x.id}"]`);tip('[data-etag]',y);frei();click('.ptopbar [data-a="esave"]');await wait(30);ok('auf gestern verschoben',eList(t).length===n-1&&eList(y).length===1&&UI.ed===y,[eList(t).length,eList(y).length]);click('#toast .undo');await wait(30);ok('Verschieben zurück',eList(t).length===n&&eList(y).length===0);
  start();click(`.en[data-id="${x.id}"]`);frei();click('.btn.danger[data-a="edel"]');await wait(30);ok('gelöscht',eList(t).length===n-1&&eDay(t).e[x.id].x===1&&!UI.page);click('#toast .undo');ok('Löschen zurück',eList(t).length===n&&eDay(t).e[x.id].q===200);
});
await step('wie gestern, Mahlzeit kopieren',async()=>{
  eAdd(y,'f',eEintrag(normFood({n:'Brot',v:[250,8,45]}),'',60,''));eAdd(y,'f',eEintrag(normFood({n:'Käse',v:[350,25,0]}),'',30,''));for(const x of eList(t,'f'))eWeg([{d:t,id:x.id}]);start();
  const w=q('[data-a="egestern"][data-m="f"]');ok('leere Mahlzeit bietet gestern an',w&&/Wie gestern/.test(w.textContent)&&/Brot, Käse/.test(w.textContent));click(w);const w2=q('[data-a="egestern"][data-m="f"]');if(w2)click(w2);await wait(30);ok('übernommen, einmal',eList(t,'f').length===2&&eList(y,'f').length===2);
  click('[data-a="emahl"][data-m="f"]');ok('Blatt der Mahlzeit',/Brot, Käse/.test(q('#sheet').textContent));const z=addDays(t,1);click(`[data-a="emnach"][data-z="${z}"]`);await wait(30);ok('auf morgen kopiert',eList(z,'f').length===2&&UI.ed===z);click('#toast .undo');ok('Kopie zurück',eList(z).length===0&&eList(t,'f').length===2);
  start();ACT.ein({dataset:{m:'a'}});click('[data-a="etab"][data-v="m"]');ok('Mahlzeiten der letzten Wochen',/Brot, Käse/.test(q('#e-list').textContent));
});
await step('Rezept',async()=>{
  start();ACT.ein({dataset:{m:'m'}});click('[data-a="etab"][data-v="r"]');click('[data-a="erneu"]');tip('#rz-n','Mercimek von Anne');frei();click('.ptopbar [data-a="ersave"]');ok('ohne Zutat nicht',pg()==='erez');
  const zu=async(s,zust,g)=>{click('[data-a="erzadd"]');ok('Zutatensuche ohne Tag und Mahlzeit',!q('.emw')&&!q('[data-a="etagw"]')&&!q('[data-etag]'));UI.page.q=s;render();click('#e-list [data-a="edb"]');{const b=zust&&qa('[data-a="ezust"]').find(b=>b.textContent===zust);if(b)click(b)}if(UI.page.s)click('[data-a="eeinh"][data-s=""]');tip('#em-q',String(g));frei();click('.ptopbar [data-a="esave"]');await wait(20)};
  await zu('linsen rot','roh',250);await zu('zwiebel','roh',100);await zu('butter',null,30);await zu('tomatenmark',null,40);ok('vier Zutaten, Name bleibt',pg()==='erez'&&UI.page.z.length===4&&q('#rz-n').value==='Mercimek von Anne',UI.page.z);
  const soll=eSum(UI.page.z).s[0];ok('ganzer Topf stimmt mit Handrechnung überein',nah(soll,UI.page.z.reduce((a,z)=>a+z.v[0]*z.q/100,0),1e-6)&&/im ganzen Topf/.test(q('#rz-v').textContent));tip('#rz-w','1400');ok('je 100 g gekocht',/je 100 g gekocht/.test(q('#rz-v').textContent));
  frei();click('.btn.pri[data-a="ersave"]');await wait(30);ok('gleich eintragen: ein Viertel',pg()==='emenge'&&UI.page.s==='Topf'&&UI.page.q==='0,25'&&nah(ePart(eMengeE(UI.page),0),soll/4));click('[data-a="eeinh"][data-s=""]');tip('#em-q','350');ok('oder nach Gewicht, dieselbe Menge',nah(ePart(eMengeE(UI.page),0),soll/4));
  frei();click('.ptopbar [data-a="esave"]');await wait(30);const id=eFoods().find(f=>f.src==='rez').id;ok('Eintrag',eList(t,'m').some(x=>x.r===id&&x.q===350));
  // zweites Mal essen: neu gewogen, der alte Eintrag bleibt
  ACT.erez({dataset:{id}});tip('#rz-w','1000');frei();click('.ptopbar [data-a="ersave"]');ok('neues Gewicht ändert nur Künftiges',eFood(id).w===1000&&nah(eFood(id).v[0],soll/10)&&nah(ePart(eList(t,'m').find(x=>x.r===id),0),soll/4));
  start();click('[data-a="emahl"][data-m="f"]');click('[data-a="emrez"]');ok('Mahlzeit als Rezept',pg()==='erez'&&UI.page.z.length===2&&UI.page.z[0].n==='Brot');
});
await step('Favoriten',async()=>{
  start();ACT.ein({dataset:{}});eCode('4006381333931',UI.page);await wait(30);click('[data-a="efav"]');ok('Stern gesetzt',eFood('b4006381333931').fav===1&&q('.stern.on'));back();click('[data-a="etab"][data-v="f"]');ok('steht unter Favoriten',/Skyr Natur/.test(q('#e-list').textContent));
});
await step('Tag fertig und Woche',async()=>{
  start();click('[data-a="efertig"]');ok('Tag fertig',eDay(t).ok>0);const W0=eWoche('2026-03-02');ok('leere Woche ohne Schnitt',W0.avg===null);
  const m='2026-03-02',E=(d,k,p)=>eAdd(d,'m',{n:'x',r:'',q:100,u:'g',v:[k,p,0,0,0,0,0,0],s:null,c:0});E(m,2000,100);E(addDays(m,1),3000,200);E(addDays(m,2),500,10);eDayEnsure(addDays(m,2)).ok=-eNow();eDayEnsure(m).ok=eNow();eDayEnsure(addDays(m,1)).ok=eNow();
  const W=eWoche(m);ok('Schnitt nur aus fertigen Tagen',W.F.length===2&&W.avg.s[0]===2500&&W.avg.s[N_P]===150,W.avg);eDayEnsure(addDays(m,3)).ok=eNow();ok('fertig ohne Einträge zählt nicht als 0',eWoche(m).avg.s[0]===2500);
  ACT.ewoche({dataset:{ws:m}});ok('Wochenseite',pg()==='ewoche'&&/2\.500/.test(q('.kpi1').textContent)&&qa('.eb').length===7&&qa('.eb.ok').length>=2);ok('Ton neutral: kein Rot in der Übersicht',!/crit|zu viel|überschritten|Achtung/i.test(q('#view').innerHTML));
  ok('Text für Claude enthält den Schnitt',/Ernährung: Ø 2\.500 kcal, 150 g Protein/.test(weekText(m)),weekText(m));
});
await step('Tag endet um 6 Uhr von selbst',async()=>{
  const d='2026-03-10',um=(tag,h,m=0)=>{const x=pdate(tag),z=new Date(x.getFullYear(),x.getMonth(),x.getDate(),h,m).getTime();window.__now=()=>z},alt=window.__now,ds=S.settings.dayStart;S.settings.dayStart=0;
  um(d,21);const E=eAdd(d,'a',{n:'Suppe',r:'',q:100,u:'g',v:[300,10,0,0,0,0,0,0],s:null,c:0});ok('am selben Tag noch offen',!eFertig(d));um(addDays(d,1),5,59);ok('um 5:59 noch offen',!eFertig(d));um(addDays(d,1),6);ok('um 6 Uhr fertig, ohne etwas zu speichern',eFertig(d)&&!eDay(d).ok&&eWoche(weekStart(d)).F.length===1);
  UI.page=null;UI.ed=d;UI.tab='essen';render();ok('steht auf der Seite',/Um 6 Uhr von selbst beendet/.test(q('#view').textContent)&&q('[data-a="efertig"]').classList.contains('on'));click('[data-a="efertig"]');ok('von Hand wieder geöffnet bleibt offen',!eFertig(d)&&eDay(d).ok<0);um(addDays(d,3),12);ok('auch später',!eFertig(d));click('[data-a="efertig"]');ok('und wieder fertig',eFertig(d)&&eDay(d).ok>0);
  const an=eDay(d);an.ok=-(eEnde(d)-9*36e5);ok('am Abend an und wieder aus: endet trotzdem um 6',eFertig(d)&&eHand(d)===0);render();ok('und so steht es da',/Um 6 Uhr von selbst beendet/.test(q('#view').textContent));um(addDays(d,1),5);ok('vor 6 Uhr noch offen',!eFertig(d));um(addDays(d,3),12);
  ernImport(JSON.parse(JSON.stringify({l:Object.fromEntries(Object.entries(ELOG).map(([k,x])=>[k,eText(k,x)]))})));ok('auch nach dem Einspielen eines Backups',eFertig(d));eDay(d).ok=eNow();
  ok('leerer Tag wird nicht fertig',!eFertig(addDays(d,1)));S.settings.dayStart=8;const d2=addDays(d,5);um(d2,20);eAdd(d2,'a',{n:'Suppe',r:'',q:100,u:'g',v:[300,10,0,0,0,0,0,0],s:null,c:0});um(addDays(d2,1),7);ok('beginnt dein Tag später, wartet Sabrly darauf',!eFertig(d2));um(addDays(d2,1),8);ok('dann ist er fertig',eFertig(d2));S.settings.dayStart=ds;window.__now=alt;UI.ed=null});
await step('Trainingstage',async()=>{
  if(!TR())ACT.tron?ACT.tron({dataset:{}}):0;const T=TR();if(!T){S.training=normTraining({days:[]});}
  const ds=addDays('2026-03-02',1),k=mkey(ds);LOGS[k]=LOGS[k]||{days:{}};LOGS[k].days[ds]={...(LOGS[k].days[ds]||{}),tr:[{id:'s1',day:'x',n:'Test',st:1,en:2,x:[]}]};
  ok('Training erkannt',eTrain(ds)===true&&eTrain('2026-03-02')===false);ERN.z=normZiele({...ERN.z,t:eNow(),tr:{k:2700,p:170,c:'',f:''}});ok('eigene Ziele am Trainingstag',eZiel(ds).k===2700&&eZiel('2026-03-02').k===2300);
  const W=eWoche('2026-03-02');ok('Vergleich mit und ohne Training',W.tr.s[0]===3000&&W.rest.s[0]===2000&&W.ntr===1);ok('verbrannte Kalorien ändern weder Summe noch Ziel',eSum(eList(ds)).s[0]===3000);
  delete LOGS[k];rev[k]=0;S.training=JSON.parse(vorher).training||null;
});
await step('Verbrannt: nur eine Anmerkung',async()=>{
  const alt=S.training,Zv=JSON.stringify(ERN.z),d='2026-03-04',k=mkey(d),lv=JSON.stringify(LOGS[k]??null);S.training=normTraining({days:[]});
  const setz=o=>{LOGS[k]=LOGS[k]||{days:{}};LOGS[k].days[d]={...o};UI.page=null;UI.ed=d;UI.tab='essen';render()},kopf=()=>q('.ekopf').textContent.replace(/\s+/g,' '),v=()=>q('.ekv');
  setz({});ok('ohne Training keine Zeile',!v());
  const ga=[{id:'1',k:'str',n:'Kraft',kcal:412},{id:'2',k:'oth',n:'Radfahren',kcal:300}],run=[{id:'r-1',t:'easy',dur:1800,km:5,g:{id:'3',kcal:388}}];
  // derselbe Trainingstag, einmal ohne kcal von der Uhr: eigene Ziele für Trainingstage gelten in beiden Fällen
  const leer=x=>JSON.parse(JSON.stringify(x),(k,w)=>k==='kcal'?undefined:w);setz({ga:leer(ga.slice(0,1))});ok('ohne kcal von der Uhr keine Zeile',!v());const ohne=q('.ekopf').innerHTML,z0=JSON.stringify(eZiel(d)),s0=JSON.stringify(eSum(eList(d))),rest=()=>q('.ek em')?.textContent,r0=rest(),b0=q('.ek>b').textContent,n0=q('.ek>span').textContent;
  setz({ga:ga.slice(0,1)});ok('Krafttraining von der Uhr steht im Kopf',!!v()&&/412/.test(v().textContent)&&/verbrannt/.test(v().textContent),kopf());
  ok('sonst ist im Kopf nichts anders',(()=>{const c=q('.ekopf').cloneNode(true);c.querySelector('.ekv')?.remove();return c.innerHTML===ohne})());
  setz({ga,run});ok('Kraft, Lauf und Radfahren zusammen',/1\.100/.test(v()?.textContent),v()?.textContent);
  ok('Ziel, Summe und Rest bleiben gleich',JSON.stringify(eZiel(d))===z0&&JSON.stringify(eSum(eList(d)))===s0&&!!rest()&&rest()===r0&&q('.ek>b').textContent===b0&&q('.ek>span').textContent===n0,[rest(),r0]);
  setz({ga:[ga[0],{...ga[0]}],run:[{id:'r-1',t:'easy',dur:1800,km:5,g:{id:'1',kcal:412}}]});ok('dieselbe Einheit zählt nur einmal',/412/.test(v()?.textContent),v()?.textContent);
  setz({ga:[{id:'9',k:'str',n:'x',kcal:'<b>7</b>'},{id:'8',k:'str'},null,5],run:[{id:'r-2',t:'easy',dur:60,km:1},{id:'r-3',g:{id:'7',kcal:-50}}]});ok('fehlende oder kaputte Werte: keine Zeile',!v());
  setz({ga});gaHide(d,'1');UI.tab='essen';render();ok('ausgeblendete Einheit zählt nicht mehr',/300/.test(v()?.textContent),v()?.textContent);
  S.training=null;render();ok('Training aus: keine Zeile',!v());
  const lw=JSON.parse(lv);if(lw)LOGS[k]=lw;else delete LOGS[k];rev[k]=0;S.training=alt;UI.ed=null;ok('Ziele unverändert',JSON.stringify(ERN.z)===Zv)});
await step('Schicht und Mitternacht',async()=>{
  const at=(d,h,mi)=>()=>new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8),h,mi).getTime(),dS=S.settings.dayStart;
  S.settings.dayStart=0;window.__now=at('2026-11-10',0,30);start();ok('nach Mitternacht beginnt ein neuer Tag',today()==='2026-11-10');ACT.ein({dataset:{}});const B=qa('[data-a="etagw"]');ok('Sabrly fragt nach dem Tag',B.length===2&&/Mitternacht/.test(q('#view').textContent)&&B[0].dataset.d==='2026-11-09');
  click(B[0]);UI.page.q='';ok('gestern gewählt',UI.page.d==='2026-11-09');const f=normFood({n:'Nachtessen',v:[500]});UI.page={...eMenge('',f,eCtx(UI.page)),q:'100',s:''};render();ok('Tag steht auch bei der Menge',q('[data-a="etagw"].on')?.dataset.d==='2026-11-09');frei();click('.ptopbar [data-a="esave"]');ok('zählt zu gestern',eList('2026-11-09').length===1&&!eList('2026-11-10').length&&UI.ed==='2026-11-09');
  S.settings.dayStart=4;start();ok('mit Tagesbeginn 4 Uhr ist noch gestern',eTag()==='2026-11-09');ACT.ein({dataset:{}});ok('auch dann kann man den neuen Tag wählen',qa('[data-a="etagw"]').map(b=>b.dataset.d).join()==='2026-11-09,2026-11-10');
  window.__now=at('2026-11-10',12,30);start();ACT.ein({dataset:{}});ok('mittags keine Rückfrage, Mittagessen vorgewählt',!q('[data-a="etagw"]')&&UI.page.m==='m');
  S.settings.dayStart=dS;window.__now=null;
});
await step('Zeitumstellung',async()=>{
  for(const [ws,n] of [['2026-10-19','Herbst'],['2026-03-23','Frühling']]){const D=eWoche(ws).D.map(x=>x.d);ok(n+': sieben verschiedene Tage',new Set(D).size===7&&D[6]===(n==='Herbst'?'2026-10-25':'2026-03-29'),D.join())}
  ok('Tag vor und nach der Umstellung',addDays('2026-10-25',1)==='2026-10-26'&&addDays('2026-10-26',-1)==='2026-10-25'&&addDays('2026-03-29',1)==='2026-03-30'&&addDays('2026-03-30',-1)==='2026-03-29');
  // 25.10.2026: 2:30 Uhr gibt es zweimal. Beide Einträge landen am selben Tag, in der richtigen Reihenfolge.
  const u=Date.UTC(2026,9,25,0,30);const dS=S.settings.dayStart;S.settings.dayStart=0;for(const x of [0,1]){window.__now=()=>u+x*3600e3;eAdd(today(),'s',{n:'Snack '+x,r:'',q:100,u:'g',v:[100],s:null,c:0})}window.__now=null;S.settings.dayStart=dS;
  const L=eList('2026-10-25');ok('doppelte Stunde: zwei Einträge, ein Tag',L.length===2&&L[0].n==='Snack 0',L.map(x=>x.n));
  const c=eClock;ok('Uhr zurückgestellt: Reihenfolge bleibt steigend',eNow()>c&&eNow()>c+1);
});
await step('Heute-Seite',async()=>{
  start('heute');ok('eine Zeile mit kcal und Protein',q('#h-essen')&&/kcal/.test(q('#h-essen').textContent)&&/Protein/.test(q('#h-essen').textContent)&&qa('#h-essen .hrow:not(#h-wasser)').length===1);click('#h-essen [data-a="ein"]');ok('Plus öffnet Eintragen für heute',pg()==='ein'&&UI.page.d===t);
});
await step('Scanner',async()=>{
  // Barcode selbst zeichnen und lesen lassen
  const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'],P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'],inv=c=>c.replace(/./g,x=>x==='0'?'1':'0'),G=c=>[...inv(c)].reverse().join('');
  const bits=c=>c.length===8?'101'+[...c.slice(0,4)].map(x=>L[x]).join('')+'01010'+[...c.slice(4)].map(x=>inv(L[x])).join('')+'101':'101'+[...c.slice(1,7)].map((x,i)=>P[c[0]][i]==='L'?L[x]:G(L[x])).join('')+'01010'+[...c.slice(7)].map(x=>inv(L[x])).join('')+'101';
  const mal=(c,m=3,rot=0,falsch)=>{const k=document.createElement('canvas');k.width=900;k.height=620;const g=k.getContext('2d');g.fillStyle='#b98f68';g.fillRect(0,0,900,620);g.translate(450,310);g.rotate(rot*Math.PI/180);const b=bits(c),w=(b.length+22)*m;g.fillStyle='#fff';g.fillRect(-w/2,-80,w,160);g.fillStyle='#111';[...b].forEach((x,i)=>x==='1'&&g.fillRect(-w/2+(i+11)*m,-64,m,128));return k};
  const lies=k=>zxRead(k.getContext('2d').getImageData(0,0,900,620));
  ok('EAN-13 gelesen',await lies(mal('4008400402222'))==='4008400402222');ok('EAN-8 gelesen',await lies(mal('20724696'))==='20724696');for(const r of [7,-12,90,180])ok('gedreht um '+r+' Grad',await lies(mal('4000417025005',3,r))==='4000417025005');ok('ohne Barcode: nichts',await lies((()=>{const k=mal('20724696');k.getContext('2d').resetTransform();k.getContext('2d').fillRect(0,0,900,620);return k})())===null);
  // Kamera: Start erst auf Tipp, nach dem Treffer aus
  __off['4008400402222']={product_name:'Nutella',brands:'Ferrero',nutrition:N({'energy-kcal':539,'energy-kj':2252,proteins:6.3,carbohydrates:57.5,fat:30.9})};
  const md=navigator.mediaDevices,g0=md.getUserMedia;let rufe=0,spur=null,k=mal('4008400402222',4,3);const mal2=setInterval(()=>{const g=k.getContext('2d');g.save();g.resetTransform();g.fillRect(0,0,1,1);g.restore()},60);
  md.getUserMedia=async()=>{rufe++;const s=k.captureStream(15);spur=s.getVideoTracks()[0];return s};
  start();ok('Kamera startet nicht von selbst',rufe===0);ACT.escan({dataset:{}});for(let i=0;i<80&&pg()!=='emenge';i++)await wait(50);
  ok('Treffer führt zum Produkt',pg()==='emenge'&&UI.page.id==='b4008400402222'&&UI.page.f.n==='Nutella',UI.page);ok('Kamera ist danach aus',spur&&spur.readyState==='ended'&&!scLive()&&!q('video')&&rufe===1);
  k=mal('20724696',.2);UI.page=null;UI.stack=[];ACT.escan({dataset:{}});await wait(500);ok('läuft auf der Seite',scLive()&&!!q('#sc video'));render();ok('Neuzeichnen unterbricht das Bild nicht',scLive()&&!!q('#sc video')&&spur.readyState==='live');back();ok('Zurück schaltet sie aus',!scLive()&&spur.readyState==='ended');
  ACT.escan({dataset:{}});await wait(300);window.dispatchEvent(new Event('pagehide'));ok('App verlassen schaltet sie aus',!scLive()&&spur.readyState==='ended'&&/Kamera starten/.test(q('#sc').textContent));clearInterval(mal2);
  for(const [e,t] of [['NotAllowedError',/darf die Kamera noch nicht nutzen/],['NotFoundError',/Keine Kamera/],['NotReadableError',/startet gerade nicht/]]){md.getUserMedia=async()=>{throw new DOMException('x',e)};ACT.scgo();await wait(40);ok('Hilfe bei '+e,t.test(q('#sc').textContent)&&!!q('#sc-nr')&&!!q('#sc-foto'),q('#sc').textContent)}
  // Kamera kommt erst, wenn man schon weg ist: sofort wieder aus
  md.getUserMedia=async()=>{await wait(120);const s=k.captureStream(5);spur=s.getVideoTracks()[0];return s};ACT.scgo();await wait(20);back();await wait(250);ok('zu späte Kamera bleibt nicht an',spur.readyState==='ended'&&!scLive());
  UI.page={t:'escan',d:t,m:'f',nr:'',st:''};render();ACT.scgo();await wait(20);Object.defineProperty(document,'hidden',{value:true,configurable:true});await wait(250);ok('App im Hintergrund: Kamera geht nicht erst dort an',spur.readyState==='ended'&&!scLive()&&UI.page.st==='pause');delete document.hidden;
  md.getUserMedia=async()=>{const s=k.captureStream(5);spur=s.getVideoTracks()[0];return s};ACT.scgo();await wait(60);const M0=MODE;MODE='auth';render();ok('abgemeldet: Kamera aus',spur.readyState==='ended'&&!scLive());MODE=M0;
  md.getUserMedia=g0;start();
});
await step('Fehler aus der Prüfung',async()=>{
  const F0=o=>normFood({n:'Keks',src:'off',v:[500,6,60,30,25,10,2,.5],st:[['Portion',25]],...o});await wait(700);
  // 1. Wer nur einträgt, überschreibt keine Korrektur von einem anderen Gerät
  const alt=F0({t:10,tv:1}),korr=F0({t:20,tv:20,ok:1,v:[480,6,60,30,25,10,2,.5]}),nutz=normFood({...alt,t:30,lu:30,la:[2,'Portion']});let m=eBeide(nutz,korr);
  ok('Korrektur bleibt, letzte Menge kommt dazu',m.ok===1&&m.v[0]===480&&m.t===30&&m.la[0]===2,m);ok('andersherum gleich',JSON.stringify(eBeide(korr,nutz))===JSON.stringify(m));ok('danach Ruhe',eBeide(m,m)===m&&eMerge({a:m},{a:normFood(m)},eBeide)[1]===false);
  ERN.p.b99={...korr,t:eNow(),tv:eNow()};const tvk=ERN.p.b99.tv;eMerken('b99',eFood('b99'),1,'Portion');ok('Eintragen lässt den Stand der Werte stehen',ERN.p.b99.tv===tvk&&ERN.p.b99.t>tvk);
  delete ERN.p.b98;eKeep('b98',F0(),undefined,'auto');ok('automatisch geholt zählt weniger als jede Korrektur',ERN.p.b98.tv===1);
  // 4. geänderte Einheit: keine alte Menge
  ERN.p.b98=F0({la:[150,''],lu:1});ok('letzte Menge gilt',eFood('b98').la[0]===150);eKeep('b98',{...eFood('b98'),u:'x',st:[]},undefined,'hand');ok('andere Einheit: letzte Menge weg',eFood('b98').la===null);
  eKeep('b98',F0({la:[2,'Portion']}));eKeep('b98',{...eFood('b98'),st:[]});ok('Stück gibt es nicht mehr: letzte Menge weg',eFood('b98').la===null);
  // 2. späte Antwort überschreibt nichts Gesichertes
  __off['20724696']={product_name:'Keks',nutrition:N({'energy-kcal':999})};start();ERN.p['b20724696']=F0({ok:1,t:1,tv:1});go(eFormAus('b20724696',eFood('b20724696'),{d:t,m:'f',liste:true}));const fe=window.fetch;window.fetch=async(...a)=>{await wait(150);return fe(...a)};offT.p=[];click('[data-a="efoff"]');ok('Knopf zeigt, dass er arbeitet',q('[data-a="efoff"]').disabled&&/Holt/.test(q('[data-a="efoff"]').textContent));
  tip('#ef-0','123');frei();ACT.efsave();await wait(300);ok('Korrektur gilt trotz später Antwort',eFood('b20724696').v[0]===123&&eFood('b20724696').ok===1,eFood('b20724696'));window.fetch=fe;
  // 3. unbekannt ist nie 0, auch nicht im Schnitt
  const ws='2026-05-04';eAdd(ws,'a',{n:'Hochzeit',r:'',q:1,u:'x',v:[900],s:null,c:1});eDayEnsure(ws).ok=eNow();let W=eWoche(ws);ok('Schnitt: Protein unbekannt',W.avg.s[0]===900&&eGes(W.avg,N_P)===null);
  UI.page={t:'ewoche',ws};render();ok('Wochenseite: unbekannt statt 0 g',/Proteinunbekannt/.test(q('#view').textContent)&&!/\b0 g/.test(q('#view').textContent),q('#view').textContent.slice(0,300));ok('Text für Claude ohne erfundene Null',/Ø 900 kcal an 1 fertig/.test(weekText(ws)),weekText(ws));
  eAdd(ws,'a',{n:'Skyr',r:'',q:100,u:'g',v:[60,11,4,4,.2,.1,0,.1],s:null,c:0});W=eWoche(ws);ok('teils bekannt: mind.',eGz(W.avg,N_P)==='mind. 11'&&/mind\. 11 g Protein/.test(weekText(ws)));UI.page=null;UI.ed=ws;UI.tab='essen';render();ok('Tag: ≥ beim Protein',/≥/.test(q('.emac').textContent));ok('Woche: mind.',/mind\. 11 g Protein/.test(q('.ewk').textContent),q('.ewk').textContent);UI.ed=null;
  // 5. Zutat selbst eintragen
  start();ACT.erneu();UI.page.n='Test';ACT.erzadd();UI.page.q='omas soße';render();click('[data-a="efrei"]');ok('Zutat ohne Tag und Mahlzeit',pg()==='efrei'&&!q('.emw')&&!q('.etp'));tip('#er-0','200');frei();ACT.efrs();ok('landet im Rezept',pg()==='erez'&&UI.page.z.length===1&&UI.page.z[0].v[0]===200);
  click('[data-a="erz"]');ok('wieder zum Ändern offen',pg()==='efrei'&&q('#er-0').value==='200');tip('#er-0','250');frei();ACT.efrs();ok('geändert, nicht doppelt',UI.page.z.length===1&&UI.page.z[0].v[0]===250);
  // 13. Zutat gelöscht und zurückgeholt, während eine andere offen ist
  UI.page.z=['A','B','C'].map(n=>({n,r:'',q:100,u:'g',v:eVals([100]),s:null,c:0}));render();const R=UI.page,B=R.z[1];R.z.splice(0,1);render();ACT.erz({dataset:{i:0}});R.z.splice(0,0,{n:'A',r:'',q:100,u:'g',v:eVals([100]),s:null,c:0});UI.page.q='50';frei();ACT.esave();ok('ändert die richtige Zutat',R.z.map(z=>z.n+z.q).join()==='A100,B50,C100'&&!R.z.includes(B),R.z.map(z=>z.n+z.q).join());
  // 8. ungewogener Topf als Zutat, Rezept später gewogen
  ERN.p.rtopf=normFood({n:'Suppe',src:'rez',u:'g',w:1200,v:[166.7],z:[{n:'x',q:1200,u:'g',v:[166.7]}]});R.z=[{n:'Suppe',r:'rtopf',q:.25,u:'x',v:eVals([2000]),s:[.25,'Topf',null],c:0}];render();ACT.erz({dataset:{i:0}});ok('Topf als Zutat: 500 kcal',Math.round(ePart(eMengeE(UI.page),0))===500,eMengeE(UI.page));ok('kein Stück „Topf“',!UI.page.f.st.length);
  // 11. Achtel
  start();const a8=eAdd(t,'m',{n:'Suppe',r:'rtopf',q:.125,u:'x',v:[2000],s:[.125,'Topf',null],c:0});eEdit(t,a8.id);ok('⅛ bleibt genau',UI.page.q==='0,125'&&Math.round(ePart(eMengeE(UI.page),0))===250,UI.page.q);
  // altes Stückgewicht im Eintrag bleibt
  ERN.p.b97=F0({st:[['Portion',40]]});const a9=eAdd(t,'m',{n:'Keks',r:'b97',q:60,u:'g',v:[500],s:[2,'Portion',30],c:0});start();eEdit(t,a9.id);ok('Eintrag behält sein Stückgewicht',eMengeE(UI.page).q===60,eMengeE(UI.page));
  // anderswo gelöscht, hier noch geändert: nichts geht verloren
  eDay(t).e[a9.id]={t:eNow(),x:1};UI.page.q='3';frei();ACT.esave();ok('Änderung bleibt als Eintrag',eList(t,'m').some(x=>x.r==='b97'&&x.q===90));
  // 12. kJ statt kcal getippt
  go(eForm({},{d:t,m:'f'}));tip('#ef-0','2252');ACT.efen({dataset:{v:'kj'}});ok('Hinweis auf kJ: umschalten ohne umzurechnen',UI.page.v[0]==='2252'&&eFormV(UI.page)[0]===538);ACT.efen({dataset:{v:'kcal'}});ok('sonst wird umgerechnet',UI.page.v[0]==='538');
  // 7. zweiter Tipp trifft nicht die nächste Seite
  UI.page.n='Doppelt';UI.page.id='';render();const n0=eList(t).length;swallowUntil=0;frei();click('.ptopbar [data-a="efsave"]');ok('weiter zur Menge',pg()==='emenge');q('.ptopbar [data-a="esave"]').click();ok('zweiter Tipp trägt nichts ein',pg()==='emenge'&&eList(t).length===n0);
  // 6. fremde Kennungen
  const bös='"><img src=x onerror=alert(1)>',M=normMonat({days:{[t]:{e:{[bös]:{n:'x',v:[1]},gut:{n:bös,r:bös,v:[1],s:[1,bös,10]}}},[bös]:{e:{}}}});ok('Kennungen aus einem Backup geprüft',Object.keys(M.days).join()===t&&Object.keys(M.days[t].e).join()==='gut'&&M.days[t].e.gut.r==='');ok('auch bei Lebensmitteln',!Object.keys(normErn({p:{[bös]:{n:'x'}}}).p).length&&!Object.keys(normLog({[bös]:{days:{}},ern:{}})).length);
  ELOG['e-'+t.slice(0,7)].days[t].e.gut=M.days[t].e.gut;start();ok('Namen werden nur als Text gezeigt',!q('#view img'));delete ELOG['e-'+t.slice(0,7)].days[t].e.gut;
  // 14. geschrieben wird nur, was fehlt
  swallowUntil=0;for(const k of ['b97','b98','b99','rtopf'])delete ERN.p[k];const k=ekey(t);touch('ern');touch(k);for(const x of Object.keys(ELOG))touch(x);await wait(900);ok('alles bestätigt',!eOffen.size&&!pendingKeys().length,[...eOffen,...pendingKeys()].join());ok('nichts Neues: nichts zu schreiben',ernBody(k)===null&&ernBody('ern')===null);const w0=__writes.length;touch(k);await wait(700);ok('leere Änderung schreibt nichts und bleibt nicht offen',__writes.length===w0&&!eOffen.size);
  const a=eAdd(t,'s',{n:'Nuss',r:'',q:10,u:'g',v:[600],s:null,c:0}),b=ernBody(k);ok('nur der neue Eintrag',Object.keys(b.days).join()===t&&Object.keys(b.days[t].e).join()===a.id&&b.days[t].ok===undefined,b);await wait(700);
  // Gerät ohne Netz hält einen alten Stand: Gelöschtes bleibt gelöscht
  const D=__store.get('users/u1/data/'+k);D.days[t].e[a.id]=JSON.stringify({t:eNow(),x:1});eAdd(t,'s',{n:'Dattel',r:'',q:10,u:'g',v:[280],s:null,c:0});await wait(900);ok('Gelöschtes vom anderen Gerät kommt nicht zurück',JSON.parse(cloud(k).days[t].e[a.id]).x===1&&!eList(t).some(x=>x.id===a.id));
  // 10. Sicherung: nie überschreiben, nie vor dem ersten Abgleich
  const bk='users/u1/backup/vor-ernaehrung-state',v0=JSON.stringify(__store.get(bk));S.todos.push({id:'t-neu',title:'Neu',prio:'n',due:null,done:false});await ernSichern();ok('vorhandene Sicherung bleibt',JSON.stringify(__store.get(bk))===v0&&!eSichOffen());S.todos.pop();
  __store.delete(bk);cloudReady=false;await ernSichern();ok('vor dem ersten Abgleich nur vorgemerkt',!__store.has(bk)&&eSichOffen());cloudReady=true;await ernSichern();ok('danach gesichert',__store.has(bk)&&!eSichOffen());
  start();
});
await step('ohne Netz',async()=>{
  await wait(1200);const k=ekey(t);__denyWrites=true;const n0=Object.keys(cloud(k).days[t].e).length;const {id}=eAdd(t,'s',{n:'Offline-Apfel',r:'',q:150,u:'g',v:[52],s:null,c:0});await wait(1300);
  const roh=JSON.parse(localStorage.getItem(lsKey()+':ern'));ok('nicht bestätigt: als offen auf dem Handy gemerkt',roh.D.includes(k)&&!cloud(k).days[t].e[id]&&!!roh.ELOG[k].days[t].e[id]);
  // App geschlossen und ohne Netz neu geöffnet: alles nur noch aus dem Speicher
  ernLeeren();resetRev();ernLoadLocal();ok('nach dem Neustart noch da',!!eDay(t).e[id]&&eOffen.has(k));
  __denyWrites=false;__emit({fromCache:false,hasPendingWrites:false});await wait(1500);const e=cloud(k).days[t].e;ok('wieder online: genau einmal übertragen',Object.keys(e).length===n0+1&&Object.values(e).filter(x=>/Offline-Apfel/.test(x)).length===1,[n0,Object.keys(e).length]);
  await wait(300);const w=__writes.length;await wait(900);ok('danach Ruhe, keine Schleife',__writes.length===w&&!eOffen.size&&!localPending(k),[__writes.length-w,[...eOffen]]);
});
await step('zwei Geräte',async()=>{
  const k=ekey(t),D=JSON.parse(JSON.stringify(cloud(k))),ix=eList(t)[0].id;D.days[t].e['ezweit']=JSON.stringify(normEintrag({t:eNow(),m:'s',n:'Vom iPad',q:100,v:[111]}));__store.set('users/u1/data/'+k,D);
  const a=eAdd(t,'s',{n:'Vom iPhone',r:'',q:100,u:'g',v:[222],s:null,c:0});__emit({fromCache:false,hasPendingWrites:false});await wait(1300);const e=cloud(k).days[t].e;ok('gleichzeitig eingetragen: beides da',!!e.ezweit&&!!e[a.id]&&eList(t).some(x=>x.n==='Vom iPad')&&eList(t).some(x=>x.n==='Vom iPhone'));
  const D2=JSON.parse(JSON.stringify(cloud(k)));D2.days[t].e[ix]=JSON.stringify({t:eNow()+5,x:1});__store.set('users/u1/data/'+k,D2);__emit({fromCache:false,hasPendingWrites:false});await wait(120);ok('auf dem anderen Gerät gelöscht: hier auch weg',!eList(t).some(x=>x.id===ix));
  const D3=JSON.parse(JSON.stringify(cloud(k)));delete D3.days[t].e[a.id];__store.set('users/u1/data/'+k,D3);const w0=__writes.length;__emit({fromCache:false,hasPendingWrites:false});await wait(700);ok('kurz nach einem abgelehnten Schreiben keine Dauerversuche',__writes.length===w0);eStop=0;__emit({fromCache:false,hasPendingWrites:false});await wait(1300);ok('fehlt dem Server etwas, wird es nachgereicht',!!cloud(k).days[t].e[a.id]);
  ERN.p['uheil']=normFood({n:'kaputt',v:'quatsch',st:[['x',-1],null],la:['a']});ok('kaputte Daten werden aufgeräumt',ERN.p.uheil.v.every(x=>x===null)&&!ERN.p.uheil.st.length&&ERN.p.uheil.la===null&&Object.keys(normMonat({days:{[t]:{e:{a:'{kaputt',b:null}}}}).days[t].e).length===0);delete ERN.p.uheil;
});
await step('Wasser',async()=>{
  const P=(n,u,q=200,r='',v=[10,0,0,0,0,0,0,0])=>eTrunk({n,u,q,r,v}),zeile=()=>q('#e-wasser'),n0=eMl(t),kc=eSum(eList(t)).s[0],fz=eFertig(t),anz=eList(t).length;
  ok('Kaffee, Tee, Saft, Milch, Ayran, Schorle zählen',[['Kaffee','ml'],['Tee, mit Zucker','ml'],['Orangensaft','ml'],['Milch, 3,5 % Fett','ml'],['Ayran','ml'],['Apfelschorle','ml'],['Şalgam','ml'],['Karottensaft','g'],['Grüntee (Getränk)','g','bN610100'],['Kakao','g'],['Bananenmilch mit Milch 3,5 % Fett','g'],['Honigmelonensaft','g'],['Trinkjoghurt, mit Frucht','g']].every(([n,u,r])=>P(n,u,200,r)===200));
  const nicht=[['Sojasoße','ml'],['Olivenöl','ml'],['Balsamico-Essig','ml'],['Kochsahne','ml'],['Tomatensuppe','ml'],['Kokosmilch','ml'],['Vanilleeis','ml'],['Ahornsirup','ml'],['Kakaopulver','g'],['Instantkaffeepulver','g','bN420900'],['Milchreis','g'],['Vollmilchschokolade','g'],['Teegebäck','g'],['Wassermelone','g'],['Birne in Fruchtsaft, Konserve','g'],['Milchbrötchen','g'],['Reis','g'],['Zitronensaft Konzentrat','g'],['Joghurt natur','g'],['Hartkäse aus Kuhmilch','g']].filter(([n,u,r])=>P(n,u,200,r));ok('Soße, Öl, Suppe, Pulver, Schokolade zählen nicht',!nicht.length,nicht);
  ok('fast nur Zucker oder Fett ist kein Getränk',P('Cocktailmix','ml',100,'',[320])===0);ok('ganze Portion ohne Menge zählt nicht',P('Kaffee','x',1)===0);
  start();ok('eine schmale Zeile über dem Frühstück, die Schale bleibt',zeile()&&zeile().nextElementSibling.querySelector('.mh')&&!!q('.top .schale')&&!q('.top .glas')&&zeile().offsetHeight<=60,zeile()?.offsetHeight);ok('ohne Ziel nur der Stand, kein Vorschlag',!/von|noch|\//.test(zeile().querySelector('.num').textContent)&&ERN.g===null);
  click('#e-wasser .wp');ok('Plus trägt ein Glas ein',eMl(t)===n0+250&&eGlaeser(t).length===1&&/0,25|\d/.test(zeile().textContent)&&zeile().querySelector('.glas .f'));ok('Hinweis mit Rückgängig',/250 ml Wasser/.test(q('#toast').textContent));click('#toast button');ok('zurückgenommen',eMl(t)===n0&&!eGlaeser(t).length);
  click('#e-wasser .wp');click('#e-wasser .wp');ok('zweimal tippen = zwei Gläser',eMl(t)===n0+500);ok('zählt nicht als Essen',eSum(eList(t)).s[0]===kc&&eList(t).length===anz&&eFertig(t)===fz);await wait(1200);const c=Object.values(cloud(ekey(t)).days[t].w);ok('im Konto als Text neben den Einträgen',c.length===3&&c.every(x=>typeof x==='string')&&JSON.parse(c.find(x=>/"q"/.test(x))).q===250,c);
  eAdd(t,'f',{n:'Kaffee, schwarz',r:'bN410100',q:200,u:'ml',v:[2,0,0,0,0,0,0,0],s:null,c:0});start();ok('Kaffee aus der Essensliste zählt mit',eMl(t)===n0+700);
  click('#e-wasser .ewb');ok('Tipp auf die Zeile öffnet das kleine Fenster',FEN?.t==='wasser'&&/Kaffee, schwarz/.test(q('#fenster').textContent)&&/aus dem Essen/.test(q('#fenster').textContent));ok('Kaffee ist dort nicht löschbar',qa('#fenster [data-a="wasdel"]').length===2);
  click('#fenster [data-a="wasq"][data-q="500"]');ok('andere Menge',!FEN&&eMl(t)===n0+1200);ACT.wasser({dataset:{d:t}});tip('#wa-q','1,5');click('#fenster .fer [data-a="wasq"]');ok('eigene Menge wird gerundet',eGlaeser(t).some(x=>x.q===2));ACT.wasser({dataset:{d:t}});tip('#wa-q','99999');click('#fenster .fer [data-a="wasq"]');ok('Unsinn wird nicht eingetragen',!!FEN&&!eGlaeser(t).some(x=>x.q>5000));
  const vor=eMl(t);click('#fenster [data-a="wasdel"]');ok('löschen im Fenster',!!FEN&&eMl(t)<vor);click('#toast button');ok('und wieder zurück',eMl(t)===vor);
  click('#fenster [data-a="wasset"]');ok('Glas und Ziel: kein Ziel vorgeschlagen',FEN.t==='wset'&&q('#wa-z').value===''&&q('#wa-g').value==='250');tip('#wa-g','5');click('#fenster [data-a="wassave"]');ok('zu kleines Glas',FEN?.t==='wset');tip('#wa-g','300');tip('#wa-z','2,5');click('#fenster [data-a="wassave"]');ok('gesichert, Ziel in Litern',!FEN&&eWEin().ml===300&&eWEin().z===2500&&/2,5 l/.test(zeile().textContent));click('#e-wasser .wp');ok('Plus nimmt die eigene Glasgröße',eMl(t)===vor+300);
  const E=eWEin();ERN.g=normWasser({...E,z:'2500',t:eNow()});await wait(1000);ok('Einstellung im Konto',JSON.parse(cloud('ern').g).z===2500);const D=JSON.parse(JSON.stringify(cloud('ern')));D.g=JSON.stringify({t:eNow()+9,on:1,ml:200,z:3000});__store.set('users/u1/data/ern',D);__emit({fromCache:false,hasPendingWrites:false});await wait(120);ok('neuere Einstellung vom anderen Gerät gewinnt',eWEin().ml===200&&eWEin().z===3000);
  const k=ekey(t),M=JSON.parse(JSON.stringify(cloud(k)));M.days[t].w.wzweit=JSON.stringify({t:eNow(),a:eNow(),q:330});__store.set('users/u1/data/'+k,M);const id=wasAdd(t,250);__emit({fromCache:false,hasPendingWrites:false});await wait(1300);const w=cloud(k).days[t].w;ok('zwei Geräte: beide Gläser da',!!w.wzweit&&!!w[id]&&eGlaeser(t).some(x=>x.id==='wzweit'));
  UI.tab='heute';render();const h=q('#h-wasser');ok('Glas auf Heute unter der Schale',!!h&&h.previousElementSibling.matches('.ehr')&&/ von 3 l Wasser/.test(h.textContent)&&!!h.querySelector('.glas'));const b=h.querySelector('.wp'),r=b.getBoundingClientRect(),n1=eMl(t);b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+9,clientY:r.top+9}));await wait(640);document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));b.click();ok('langer Druck öffnet die Mengen und trägt nichts ein',FEN?.t==='wasser'&&eMl(t)===n1);fenZu();
  const z=eWEin().z;ERN.g.z=500;render();ok('über dem Ziel: ruhig, kein Alarm',/Ziel erreicht/.test(q('#h-wasser').textContent)&&!/zu viel|!/.test(q('#h-wasser').textContent));ERN.g.z=z;
  const d='2026-02-10';wasAdd(d,1000);wasAdd(addDays(d,1),2000);const X=eWoche(weekStart(d));ok('Schnitt der Woche nur aus Tagen mit Wasser',X.w===1500&&X.avg===null&&!eFertig(d),X.w);UI.page={t:'ewoche',ws:weekStart(d)};render();
  eAdd(d,'m',{n:'x',r:'',q:100,u:'g',v:[2000,100,0,0,0,0,0,0],s:null,c:0});render();ok('steht im Text für Claude',/Getränke: Ø 1,5 l \(Ziel 3 l\)/.test(weekText(weekStart(d))),weekText(weekStart(d)));ok('steht in der Wochenübersicht',/Wasser1,5 l/.test(q('#view').textContent.replace(/\s+/g,' ')),q('#view').textContent.slice(0,400));
  ACT.spage({dataset:{v:'sessen'}});click('[data-a="wasset"]');click('[data-a="wason"]');click('[data-a="wassave"]');start();ok('abschaltbar, Daten bleiben',!q('#e-wasser')&&eGlaeser(t).length>1&&ernOn());UI.tab='heute';render();ok('auch auf Heute weg',!q('#h-wasser')&&!!q('#h-essen'));ACT.wasset();ACT.wason();ACT.wassave();start();ok('wieder an',!!q('#e-wasser')&&eWEin().z===3000);
  const bö=normMonat({days:{[t]:{w:{'"><b>':{t:1,q:2},gut:{t:1,a:1,q:'250'},leer:{t:1,q:-5},viel:{t:1,q:1e9},weg:{t:2,x:1}}}}}).days[t].w;ok('Daten aus einem Backup geprüft',Object.keys(bö).join()==='gut,viel,weg'&&bö.gut.q===250&&bö.viel.q===5000,bö);await wait(900);
});
await step('Export und Backup',async()=>{
  const c=eCsv(),Z=c.replace(/^\ufeff/,'').trim().split(/\r\n/);ok('CSV: Kopf und eine Zeile je Eintrag',c.startsWith('\ufeff')&&/^Datum;/.test(Z[0])&&Z.length===1+Object.values(ELOG).reduce((a,m)=>a+Object.values(m.days).reduce((b,d)=>b+[...Object.values(d.e),...Object.values(d.w||{})].filter(x=>!x.x).length,0),0)&&Z.some(l=>/;Wasser;Wasser;250;ml;/.test(l)),Z.slice(0,3));
  ok('CSV: Komma als Dezimalzeichen, unbekannt bleibt leer',Z.some(l=>/Hochzeit/.test(l)&&/;;/.test(l))&&Z.some(l=>/\d,\d/.test(l))&&!/undefined|NaN|null/.test(c));
  const x=eAdd(t,'s',{n:'=HYPERLINK("a";"b")',r:'',q:1,u:'x',v:[1],s:null,c:0});ok('CSV: Text kann keine Formel werden',!/(^|;)"?=HYPER/m.test(eCsv()));eWeg([x]);
  start('heute');const n=eList(t).length,gl=eMl(t),z=ERN.z.k,b=JSON.parse(JSON.stringify({p:ERN,l:ELOG}));eAdd(t,'s',{n:'nach dem Backup',r:'',q:1,u:'x',v:[1],s:null,c:0});ERN.z={...ERN.z,k:1};wasAdd(t,777);ernImport(b);ok('Backup stellt auch das Wasser her',eMl(t)===gl&&eWEin().z===3000);ok('Backup stellt den Stand her',eList(t).length===n&&ERN.z.k===z&&!eList(t).some(x=>x.n==='nach dem Backup'));ernImport(undefined);ernImport({});ok('altes Backup ohne Ernährung ändert nichts',ernOn());
});
await step('ausschalten',async()=>{
  const n=Object.keys(ELOG).length;start();click('[data-a="tab"][data-t="heute"]');click('[data-a="settings"]');click('[data-a="spage"][data-v="sessen"]');click('[data-a="eon"]');await wait(700);ok('aus: Reiter und Zeile weg, Daten bleiben',!ernOn()&&qa('.tab').length===4&&Object.keys(ELOG).length===n&&cloud('ern').on<0);start('essen');ok('kein Weg auf die Seite',UI.tab==='heute'&&!q('#h-essen'));
  ACT.spage({dataset:{v:'sessen'}});ok('Export geht auch danach',!!q('[data-a="ecsv"]'));click('[data-a="eon"]');await wait(50);ok('wieder an: alles da',ernOn()&&eList(t).length>0);
});
await step('Bestand unberührt',async()=>{
  start('heute');await wait(900);ok('Habits, Aufgaben, Training im Konto Zeichen für Zeichen gleich',JSON.stringify(cloud('state'))===vorher);ok('Tage im Konto Zeichen für Zeichen gleich',JSON.stringify(cloud(mkey(t)))===monat);
  ok('nur eigene Dokumente geschrieben',new Set(__writes.map(w=>w.replace('users/u1/',''))).size>0&&__writes.every(w=>/^users\/u1\/(data\/(ern|e-\d{4}-\d\d)|backup\/vor-ernaehrung-[\w-]+)$/.test(w)),[...new Set(__writes)].join());
});
await step('Leiste unten mit Essen',async()=>{
  const zieh=async(von,nach,halt)=>{const R=qa('#tabsl .hsrow'),g=R[von].querySelector('.hgrip'),r=g.getBoundingClientRect(),st=R[1].getBoundingClientRect().top-R[0].getBoundingClientRect().top,x=r.left+20,y=r.top+20,pe=(t,yy,el)=>(el||document).dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:9,clientX:x,clientY:yy,pointerType:'touch'}));
    pe('pointerdown',y,g);pe('pointermove',y+st*(nach-von)*.5);pe('pointermove',y+st*(nach-von));if(halt)halt();pe('pointerup',y+st*(nach-von));await wait(50)},leiste=()=>qa('#tabbar .tab').map(x=>x.dataset.t).join(),liste=()=>qa('#tabsl .hsrow').map(x=>x.dataset.t).join();
  const auf=()=>{UI.page={t:'sleiste'};UI.stack=[];render()},alt=JSON.stringify(S);auf();ok('Aufgaben steht vor Training, Essen ganz rechts',leiste()==='heute,habits,aufgaben,training,essen'&&liste()===leiste(),leiste());
  await zieh(4,1);ok('Essen auf Platz 2',leiste()==='heute,essen,habits,aufgaben,training'&&liste()===leiste(),leiste());click('#tab-essen');ok('Reiter Essen geht',UI.tab==='essen'&&!!q('.schale, .ezf'));
  const on=ERN.on;ERN.on=-eNow();auf();ok('Ernährung aus: vier Reiter in der eigenen Reihenfolge',leiste()==='heute,habits,aufgaben,training');await zieh(3,0);ok('verschoben, während Essen aus ist',leiste()==='training,heute,habits,aufgaben',leiste());
  ERN.on=on;auf();ok('wieder an: Essen steht noch auf Platz 2',leiste()==='training,essen,heute,habits,aufgaben',leiste());
  click('[data-a="tabstd"]');await wait(600);ok('Standard wieder da, sonst nichts verändert',leiste()==='heute,habits,aufgaben,training,essen'&&JSON.stringify(S)===alt&&JSON.stringify(cloud('state'))===alt);UI.page=null;render();
});
await step('Suche: erster Tipp zählt',async()=>{start();click('.eact .ee');tip('#e-q','reis',false);const b=q('#e-list .ef button');q('#e-q').dispatchEvent(new Event('change',{bubbles:true}));ok('der Treffer bleibt beim Verlassen des Feldes stehen',!!b&&b.isConnected);start()});
await step('Über Nacht offen',async()=>{const alt=window.__now,weg=f=>{Object.defineProperty(document,'hidden',{get:()=>f,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},um=(d,h,m=0)=>{const x=pdate(d);x.setHours(h,m);window.__now=()=>x.getTime()};
  try{const H='2027-02-10',M='2027-02-11';um(H,22,30);start();click('.eact .ee');ok('abends geöffnet',UI.page.d===H&&UI.page.m==='a',[UI.page.d,UI.page.m]);weg(true);um(M,7,30);weg(false);ok('morgens: heute, Frühstück',UI.page.t==='ein'&&UI.page.d===M&&UI.page.m==='f',[UI.page.d,UI.page.m]);
    start();UI.ed=addDays(M,-3);render();click('.eact .ee');const g=UI.page.d;weg(true);um(M,7,50);weg(false);ok('am selben Tag bleibt die Auswahl',UI.page.d===g&&g===addDays(M,-3),UI.page.d);
    um(H,22,30);start();UI.ed=addDays(H,-3);render();click('.eact .ee');weg(true);um(M,7,30);weg(false);ok('von Hand gewählter Tag bleibt',UI.page.d===addDays(H,-3),UI.page.d);
    um(H,22,30);start();fenster({t:'wasser',d:H,q:''});weg(true);um(M,7,30);weg(false);ok('Wasser: auch das Fenster',FEN&&FEN.d===M,FEN&&FEN.d);fenZu(1);fenster({t:'wasser',d:addDays(M,-3),q:''});weg(true);um(addDays(M,1),9);weg(false);ok('Wasser für einen gewählten Tag bleibt',FEN&&FEN.d===addDays(M,-3),FEN&&FEN.d);fenZu(1)}finally{delete document.hidden;window.__now=alt;start()}});
await step('Was ist ein Getränk',async()=>{const g=(n,r='b123',u='g',k=40)=>eTrunk({n,r,u,q:150,v:[k,0,0,0,0,0,0,0]});for(const n of ['Thunfisch im eigenen Saft','Makrele im eigenen Saft, Konserve','Hähnchenbrustfilet in eigenem Saft'])ok('kein Getränk: '+n,g(n)===0,g(n));ok('löslicher Kaffee zählt',g('Kaffee aus Instantpulver','bN612300','g',2)===150&&g('Apfelsaft')===150);ok('das Pulver selbst nicht',g('Kaffeepulver, löslich','bN612400','g',90)===0)});
await step('Werte korrigieren nach „Vergessen“',async()=>{start();const f={n:'Testriegel',br:'',u:'g',v:[400,20,40,10,15,5,5,.5],st:[],src:'eigen'};go(eMenge('u-weg',normFood?normFood(f):f,{d:today(),m:'f'}));const b=q('[data-a="efood"]');ok('Knopf ist da',!!b);if(b){click(b);ok('und öffnet die Werte',pg()==='efood'&&UI.page.n==='Testriegel',pg())}start()});
await step('Abmelden',async()=>{const k=lsKey()+':ern';ok('liegt auf dem Handy',!!localStorage.getItem(k));ernLeeren();ok('Speicher leer',!ernOn()&&!Object.keys(ELOG).length);ernLoadLocal();ok('Speicher lesbar',ernOn())});
await wait(300);ok('nichts offen',pendingKeys().length===0,pendingKeys().join());ok('keine Fehler',__errors.length===0,__errors.join(' | '));
const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\n')+'\nTOTAL '+R.length+' FAIL '+R.filter(x=>x.startsWith('FAIL')).length;document.body.appendChild(pre);
})();
